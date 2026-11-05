// Ausdrücke der Aufgaben-Werkstatt (Variablen, Bedingungen, Platzhalter {{…}}): eine kleine, sichere Sprache –
// kein eval, kein Zugriff auf JavaScript. Werte: Zahl, Text, Wahrheitswert, Liste.
//
//   randint(2, 9) · pick(3, 5, 7) · a * b + 1 · round(x / 3, 2) · a != b && b > 2 · ggT(a, b) == 1 ? "ja" : "nein"
//
// Operatoren: + − * / % ^ (auch · ×, − als Minus), Vergleiche == != < <= > >=, && || ! (auch und/oder/nicht),
// Bedingung a ? b : c, Listen [1, 2, 3] mit Zugriff liste[0], Texte "…" oder '…' (+ hängt Texte an).

import { namesOfGroup, type NameGroup } from "@schule/kern/src/content/names";
import type { Rng } from "@app/src/content/types";

const NAME_GROUPS: readonly NameGroup[] = ["f", "m", "u", "adult-f", "adult-m", "surname"];

/** Polynom aus Koeffizienten (höchste Potenz zuerst) als Term: [2, -3, 1] → „2x² − 3x + 1“ (1 und 0 entfallen) */
function polyText(coeffs: number[], v: string, tex: boolean): string {
  const deg = coeffs.length - 1;
  const parts: string[] = [];
  coeffs.forEach((raw, i) => {
    const c = clean(raw);
    const p = deg - i;
    if (c === 0) return;
    const abs = Math.abs(c);
    const n = tex ? mathNum(abs) : textNum(abs);
    const power = p === 0 ? "" : p === 1 ? v : tex ? `${v}^{${p}}` : v + (["", "", "²", "³"][p] ?? `^${p}`);
    const body = p > 0 && abs === 1 ? power : n + (tex && p > 0 ? " " : "") + power;
    const sign = c < 0 ? (tex ? "-" : "−") : "+";
    parts.push(parts.length === 0 ? (c < 0 ? (tex ? "-" : "−") + body : body) : `${sign} ${body}`);
  });
  return parts.length ? parts.join(" ") : "0";
}

export type Value = number | string | boolean | Value[];

export class ExprError extends Error {}

// ---------------------------------------------------------------------------
// Rechen-Budget: eine Aufgabe darf nur begrenzt viel Arbeit machen (Ausdrücke, Listen, $each). Sonst könnte eine kleine
// Vorlage den Server (Prüflauf, Aufgaben für Blätter) oder das Gerät eines Kindes minutenlang blockieren.

/** zu aufwendig – wird nicht durch neue Zufallswerte behoben, sondern bricht ab */
export class BudgetError extends ExprError {}
/** Notbremse der Wandzeit (Rechner überlastet o. Ä.) – nicht die Schuld der Vorlage, darum eigene Meldung und kein „zu aufwendig“ */
export class TimeBudgetError extends BudgetError {}
export const TOO_COSTLY = "Die Vorlage ist zu aufwendig: Für eine Aufgabe wären zu viele Rechenschritte nötig. Verwende kleinere Listen, weniger Wiederholungen ($each) oder weniger strenge Bedingungen.";
export const TIMED_OUT = "Der Prüflauf wurde wegen Zeitüberschreitung abgebrochen – bitte nochmal testen.";
const MAX_LIST = 2000;
const MAX_TEXT = 20_000;
let stepsLeft = Infinity;
let deadline = Infinity;
let sinceClock = 0;
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/**
 * führt fn mit höchstens `steps` Rechenschritten aus (verschachtelt: innen eigenes Budget, außen unverändert). Entscheidend ist
 * die Schrittzahl – sie hängt nicht von der Rechnerlast ab. Die Wandzeit `ms` ist nur eine großzügige Notbremse, falls ein
 * einzelner Schritt viel teurer ist als gedacht; sie meldet eine eigene Zeitüberschreitung (TimeBudgetError).
 */
export function withBudget<T>(steps: number, fn: () => T, ms = 2000): T {
  const before = stepsLeft, beforeDeadline = deadline;
  stepsLeft = steps;
  deadline = now() + ms;
  try { return fn(); } finally { stepsLeft = before; deadline = beforeDeadline; }
}
export function spend(n = 1) {
  stepsLeft -= n;
  if (stepsLeft < 0) throw new BudgetError(TOO_COSTLY);
  sinceClock += n;
  if (sinceClock >= 512) { sinceClock = 0; if (now() > deadline) throw new TimeBudgetError(TIMED_OUT); }
}
/** Rest (immer ≥ 0) auch für Kommazahlen ohne Rundungsrest: 0,3 mod 0,1 = 0 */
function modulo(a: number, d: number): number {
  if (d === 0) throw new ExprError("Rest bei Division durch 0");
  const r = clean(a - d * Math.floor(clean(a / d)));
  return Math.abs(r) < Math.abs(d) * 1e-9 || Math.abs(Math.abs(r) - Math.abs(d)) < Math.abs(d) * 1e-9 ? 0 : r;
}
const snap = (x: number) => (Math.abs(x) < 1e-12 ? 0 : Math.abs(x - Math.round(x)) < 1e-12 ? Math.round(x) : x);
const sized = <T extends Value>(value: T): T => {
  if (Array.isArray(value) && value.length > MAX_LIST) throw new BudgetError(`Liste mit mehr als ${MAX_LIST} Einträgen – zu groß für eine Aufgabe.`);
  if (typeof value === "string" && value.length > MAX_TEXT) throw new BudgetError(`Text mit mehr als ${MAX_TEXT} Zeichen – zu lang für eine Aufgabe.`);
  if (Array.isArray(value) || typeof value === "string") spend(Math.ceil(value.length / 10));
  if (Array.isArray(value)) for (const item of value) if (typeof item === "string" && item.length > MAX_TEXT) throw new BudgetError(`Text mit mehr als ${MAX_TEXT} Zeichen – zu lang für eine Aufgabe.`);
  return value;
};

// ---------------------------------------------------------------------------
// Zerlegen

type Token = { k: "num"; v: number } | { k: "str"; v: string } | { k: "id"; v: string } | { k: "op"; v: string };

const OPS = ["==", "!=", "<=", ">=", "&&", "||", "+", "-", "*", "/", "%", "^", "<", ">", "!", "?", ":", "(", ")", "[", "]", ","];
const ALIAS: Record<string, string> = { "·": "*", "×": "*", "⋅": "*", "−": "-", "–": "-", "≠": "!=", "≤": "<=", "≥": ">=", "÷": "/" };

function tokenize(src: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(src[i + 1] ?? ""))) {
      const m = /^[0-9]*\.?[0-9]+(?:e[+-]?[0-9]+)?|^[0-9]+\.?/i.exec(src.slice(i))!;
      // gültige Stellen zählen (führende Nullen nicht): 0.000000000000001 ist in Ordnung
      if (m[0].replace(/e.*$/i, "").replace(".", "").replace(/^0+/, "").length > 15) throw new ExprError(`Die Zahl ${m[0]} hat zu viele Stellen (höchstens 15).`);
      if (!Number.isFinite(Number(m[0]))) throw new ExprError(`Die Zahl ${m[0]} ist zu groß.`);
      out.push({ k: "num", v: Number(m[0]) });
      i += m[0].length;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "„" || ch === "“") {
      const close = ch === "„" ? "“" : ch;
      let j = i + 1;
      let text = "";
      while (j < src.length && src[j] !== close) {
        if (src[j] === "\\" && j + 1 < src.length) { text += src[j + 1]; j += 2; continue; }
        text += src[j++];
      }
      if (j >= src.length) throw new ExprError(`Text ohne schließendes Anführungszeichen: ${src.slice(i, i + 20)}`);
      out.push({ k: "str", v: text });
      i = j + 1;
      continue;
    }
    if (/[\p{L}_]/u.test(ch)) {
      const m = /^[\p{L}_][\p{L}\p{N}_]*/u.exec(src.slice(i))!;
      const word = m[0];
      if (word === "und" || word === "and") out.push({ k: "op", v: "&&" });
      else if (word === "oder" || word === "or") out.push({ k: "op", v: "||" });
      else if (word === "nicht" || word === "not") out.push({ k: "op", v: "!" });
      else out.push({ k: "id", v: word });
      i += word.length;
      continue;
    }
    if (ALIAS[ch]) { out.push({ k: "op", v: ALIAS[ch] }); i++; continue; }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (!op && ch === "=") throw new ExprError(`Vergleich mit == schreiben: „${src}“`);
    if (!op) throw new ExprError(`Unbekanntes Zeichen „${ch}“ in „${src}“`);
    out.push({ k: "op", v: op });
    i += op.length;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Baum

type Node =
  | { n: "lit"; v: Value }
  | { n: "var"; name: string }
  | { n: "call"; name: string; args: Node[] }
  | { n: "list"; items: Node[] }
  | { n: "index"; obj: Node; at: Node }
  | { n: "un"; op: string; arg: Node }
  | { n: "bin"; op: string; a: Node; b: Node }
  | { n: "if"; cond: Node; yes: Node; no: Node };

function parse(src: string): Node {
  const tokens = tokenize(src);
  let pos = 0;
  const peek = () => tokens[pos];
  const isOp = (v: string) => peek()?.k === "op" && peek()!.v === v;
  const expect = (v: string) => {
    if (!isOp(v)) throw new ExprError(`„${v}“ erwartet in „${src}“`);
    pos++;
  };
  const expr = (): Node => {
    const cond = or();
    if (isOp("?")) {
      pos++;
      const yes = expr();
      expect(":");
      const no = expr();
      return { n: "if", cond, yes, no };
    }
    return cond;
  };
  const chain = (next: () => Node, ops: string[]) => () => {
    let left = next();
    while (peek()?.k === "op" && ops.includes(String(peek()!.v))) {
      const op = String((tokens[pos++] as { v: string | number }).v);
      left = { n: "bin", op, a: left, b: next() };
    }
    return left;
  };
  const unary = (): Node => {
    if (isOp("-") || isOp("!") || isOp("+")) {
      const op = (tokens[pos++] as { v: string }).v;
      return { n: "un", op, arg: unary() };
    }
    return power();
  };
  const power = (): Node => {
    const base = postfix();
    if (isOp("^")) { pos++; return { n: "bin", op: "^", a: base, b: unary() }; }
    return base;
  };
  const mul = chain(unary, ["*", "/", "%"]);
  const add = chain(mul, ["+", "-"]);
  // Vergleiche nicht verketten: 0 < q < 10 wäre (0 < q) < 10 und damit immer wahr
  const CMP = ["==", "!=", "<", "<=", ">", ">="];
  const cmp = (): Node => {
    const left = add();
    if (peek()?.k !== "op" || !CMP.includes(String(peek()!.v))) return left;
    const op = String((tokens[pos++] as { v: string }).v);
    const right = add();
    if (peek()?.k === "op" && CMP.includes(String(peek()!.v))) throw new ExprError(`Vergleiche nicht verketten – statt „a < b < c“ schreibe „a < b && b < c“ („${src}“)`);
    return { n: "bin", op, a: left, b: right };
  };
  const and = chain(cmp, ["&&"]);
  const or = chain(and, ["||"]);
  const args = (close: string): Node[] => {
    const list: Node[] = [];
    if (isOp(close)) { pos++; return list; }
    for (;;) {
      list.push(expr());
      if (isOp(",")) { pos++; continue; }
      expect(close);
      return list;
    }
  };
  const postfix = (): Node => {
    let node = primary();
    while (isOp("[")) { pos++; const at = expr(); expect("]"); node = { n: "index", obj: node, at }; }
    return node;
  };
  const primary = (): Node => {
    const t = tokens[pos++];
    if (!t) throw new ExprError(src.trim() ? `Die Rechnung „${src}“ ist unvollständig (fehlt eine Zahl oder Klammer?)` : "Hier fehlt noch eine Rechnung.");
    if (t.k === "num") return { n: "lit", v: t.v };
    if (t.k === "str") return { n: "lit", v: t.v };
    if (t.k === "id") {
      if (t.v === "true" || t.v === "wahr") return { n: "lit", v: true };
      if (t.v === "false" || t.v === "falsch") return { n: "lit", v: false };
      if (isOp("(")) { pos++; return { n: "call", name: t.v, args: args(")") }; }
      return { n: "var", name: t.v };
    }
    if (t.v === "(") { const inner = expr(); expect(")"); return inner; }
    if (t.v === "[") return { n: "list", items: args("]") };
    throw new ExprError(`Unerwartet „${t.v}“ in „${src}“`);
  };
  let node: Node;
  try {
    node = expr();
    if (pos < tokens.length) throw new ExprError(`Unerwartet „${(tokens[pos] as { v: unknown }).v}“ in „${src}“`);
  } catch (error) {
    // häufige Schreibfehler verständlich melden: „2a“ (Malzeichen fehlt), „1,5“ (Komma statt Punkt)
    const at = tokens[pos], before = tokens[pos - 1], after = tokens[pos + 1];
    if (before?.k === "num" && at && (at.k === "id" || (at.k === "op" && at.v === "("))) throw new ExprError(`Zwischen „${before.v}“ und „${at.k === "id" ? at.v : "("}“ fehlt das Malzeichen * („${src}“)`);
    if (before?.k === "id" && at?.k === "id") throw new ExprError(`Zwischen „${before.v}“ und „${at.v}“ fehlt das Malzeichen * („${src}“) – Variablen werden nicht einfach nebeneinandergeschrieben wie „2a“ oder „a b“`);
    if (before?.k === "id" && at?.k === "num") throw new ExprError(`Zwischen „${before.v}“ und „${at.v}“ fehlt ein Rechenzeichen („${src}“) – ein Punkt gehört nur in Kommazahlen (3.5), nicht hinter einen Namen`);
    if (before?.k === "num" && at?.k === "num") throw new ExprError(`Zwei Zahlen hintereinander („${before.v}“ und „${at.v}“) in „${src}“ – ein Rechenzeichen fehlt, oder die Zahl hat zwei Punkte (3.5.2 ist keine Zahl)`);
    if (before?.k === "op" && before.v === ")" && at && (at.k === "num" || at.k === "id" || (at.k === "op" && at.v === "("))) throw new ExprError(`Nach „)“ fehlt das Malzeichen * („${src}“)`);
    if (before?.k === "num" && at?.k === "op" && at.v === "," && after?.k === "num") throw new ExprError(`Kommazahlen in Ausdrücken mit Punkt schreiben: ${before.v}.${after.v} („${src}“)`);
    throw error;
  }
  return node;
}

const cache = new Map<string, Node>();
function parsed(src: string): Node {
  let node = cache.get(src);
  if (!node) {
    node = parse(src);
    if (cache.size > 5000) cache.clear();
    cache.set(src, node);
  }
  return node;
}

// ---------------------------------------------------------------------------
// Auswerten

export type Env = Map<string, Value>;

const num = (v: Value | undefined, what: string): number => {
  if (v === undefined) throw new ExprError(`${what}: Angabe fehlt (zu wenige Werte in den Klammern?)`);
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  throw new ExprError(`${what}: Zahl erwartet, nicht ${JSON.stringify(v)}`);
};
const list = (v: Value | undefined, what: string): Value[] => {
  if (Array.isArray(v)) return v;
  throw new ExprError(`${what}: Liste erwartet, nicht ${JSON.stringify(v)} – eine Liste schreibt man in eckigen Klammern [1, 2, 3] oder mit range(1, 5)`);
};
const int = (v: Value | undefined, what: string) => {
  const n = num(v, what);
  if (!Number.isInteger(n)) throw new ExprError(`${what}: ganze Zahl erwartet, nicht ${n}`);
  return n;
};
/** Rechenrauschen (0,1 + 0,2) weg: auf 10 gültige Nachkommastellen */
/**
 * Rechenrauschen glätten: Zwischenergebnisse auf 15 gültige Stellen (0,1 + 0,2 = 0,3), damit sich Rundungen nicht aufschaukeln;
 * Ausgaben (Texte, Antworten) zusätzlich auf 12 Stellen und Winziges auf 0 (sin(45)² = 0,5; cos(90) = 0).
 * Ganze Zahlen über 2^53 lassen sich nicht exakt darstellen – dann lieber ein Fehler als falsche letzte Stellen.
 */
export const clean = (x: number) => {
  if (!Number.isFinite(x)) return x;
  if (Number.isInteger(x)) { if (Math.abs(x) > Number.MAX_SAFE_INTEGER) throw new ExprError("Die Zahl ist zu groß zum exakten Rechnen (mehr als 15 Stellen)."); return x; }
  return Number(x.toPrecision(15));
};
export const output = (x: number) => {
  if (!Number.isFinite(x)) throw new ExprError("Ergebnis ist keine Zahl (Division durch 0 oder zu groß?)");
  if (Math.abs(x) < 1e-11) return 0;
  return Number.isInteger(x) ? x : Number(x.toPrecision(12));
};
/** kaufmännisch runden (Hälften vom Nullpunkt weg), ohne Gleitkomma-Artefakte (1,005 → 1,01) */
export const roundTo = (x: number, digits: number) => { if (digits > 10 || digits < -10) throw new ExprError("Runden: höchstens 10 Stellen"); const f = 10 ** digits; return clean((Math.sign(x) * Math.round(clean(Math.abs(x) * f))) / f); };
/** Zahl mit genau `digits` Nachkommastellen als deutscher Text (3,50), Gruppen ab 5 Stellen */
function fixedText(x: number, digits: number): string {
  const r = roundTo(x, digits);
  const [whole, frac = ""] = Math.abs(r).toFixed(Math.max(0, digits)).split(".");
  const grouped = whole.length > 4 ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : whole;
  return (r < 0 ? "−" : "") + grouped + (digits > 0 ? "," + frac : "");
}
const truthy = (v: Value) => (Array.isArray(v) ? v.length > 0 : Boolean(v));
const equal = (a: Value, b: Value): boolean =>
  Array.isArray(a) && Array.isArray(b) ? (spend(a.length), a.length === b.length && a.every((x, i) => equal(x, b[i]))) : typeof a === "number" && typeof b === "number" ? Math.abs(a - b) < 1e-9 : a === b;
const gcd = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const flat = (args: Value[]) => (args.length === 1 && Array.isArray(args[0]) ? args[0] : args);

/** Zahl als Text, wie ein Kind sie liest (Komma, schmale Tausender-Gruppen ab 5 Stellen, echtes Minus) */
export const textNum = (x: number) => numberParts(output(x), " ", ",");
/** Zahl für TeX ({,} als Komma) */
export const mathNum = (x: number) => numberParts(output(x), "\\,", "{,}");

/**
 * Zahl in deutscher Schreibweise OHNE erfundene Stellen: ganze Zahlen bis 15 Stellen exakt (10^14 = 100 000 000 000 000),
 * Winziges (1e-7) als Dezimalzahl 0,0000001 statt „1e-7“. Gruppen ab 5 Stellen vor dem Komma.
 */
function numberParts(x: number, groupSep: string, comma: string): string {
  if (!Number.isFinite(x)) throw new ExprError("Ergebnis ist keine Zahl (Division durch 0 oder zu groß?)");
  const abs = Math.abs(x);
  let text = String(abs);
  const exp = /^(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(text);
  if (exp) {
    // Exponentenschreibweise (1e-7, 1.5e-9, 1e21) ausschreiben
    const digits = exp[1] + (exp[2] ?? ""), e = Number(exp[3]);
    text = e < 0 ? `0.${"0".repeat(-e - 1)}${digits}` : digits.padEnd(e + 1, "0").replace(new RegExp(`^(\\d{${e + 1}})(\\d+)$`), "$1.$2");
  }
  const [int, frac] = text.split(".");
  const grouped = int.length > 4 ? int.replace(/\B(?=(\d{3})+(?!\d))/g, groupSep) : int;
  return (x < 0 ? (comma === "," ? "−" : "-") : "") + grouped + (frac ? comma + frac : "");
}

type Fn = (args: Value[], rng: Rng) => Value;
const FUNCTIONS: Record<string, Fn> = {
  // Zufall
  randint: ([a, b, step = 1], rng) => {
    const lo = num(a, "randint"), hi = num(b, "randint"), s = num(step, "randint");
    if (!(s > 0)) throw new ExprError(`Zufallszahl: Die Schrittweite muss größer als 0 sein.`);
    if (hi < lo) throw new ExprError(`Zufallszahl: Der Bereich „von ${textNum(lo)} bis ${textNum(hi)}“ ist leer – die erste Zahl muss kleiner sein.`);
    const n = Math.floor(clean((hi - lo) / s)) + 1;
    return clean(lo + Math.floor(rng() * n) * s);
  },
  random: (args, rng) => {
    if (args.length === 1) throw new ExprError(`random(${typeof args[0] === "number" ? textNum(args[0]) : "…"}) hat nur eine Grenze – random(von, bis) braucht beide, ohne Klammerwerte random() ist eine Zahl zwischen 0 und 1.`);
    const [a = 0, b = 1] = args;
    return clean(num(a, "random") + rng() * (num(b, "random") - num(a, "random")));
  },
  pick: (args, rng) => { const items = flat(args); if (!items.length) throw new ExprError("pick(): leere Liste"); return items[Math.floor(rng() * items.length)]; },
  shuffle: ([items], rng) => { const copy = [...list(items, "shuffle")]; spend(copy.length); for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; },
  sample: ([items, k], rng) => {
    const n = int(k, "sample"), all = list(items, "sample");
    if (n < 1) throw new ExprError(`sample(liste, ${n}) liefert keine Werte – k muss mindestens 1 sein.`);
    if (n > all.length) throw new ExprError(`sample: ${n} Werte aus einer Liste mit ${all.length} geht nicht.`);
    return (FUNCTIONS.shuffle([items], rng) as Value[]).slice(0, n);
  },
  chance: ([p], rng) => {
    const prob = num(p, "chance");
    if (prob < 0 || prob > 1) throw new ExprError(`chance(${textNum(prob)}): Die Wahrscheinlichkeit liegt zwischen 0 und 1 (chance(0.3) = 30 %) – Prozentwerte durch 100 teilen.`);
    return rng() < prob;
  },
  // Rechnen
  abs: ([x]) => Math.abs(num(x, "abs")),
  round: ([x, d = 0]) => { const digits = int(d, "round"); if (digits > 10 || digits < -10) throw new ExprError(`round(x, ${digits}): der zweite Wert ist die Zahl der Nachkommastellen (höchstens 10). Kommazahlen schreibt man mit Punkt (2.567)`); return roundTo(num(x, "round"), digits); },
  floor: ([x]) => Math.floor(clean(num(x, "floor"))),
  ceil: ([x]) => Math.ceil(clean(num(x, "ceil"))),
  trunc: ([x]) => Math.trunc(clean(num(x, "trunc"))),
  sqrt: ([x]) => Math.sqrt(num(x, "sqrt")),
  root: ([x, n]) => {
    const v = num(x, "root"), k = num(n, "root");
    if (v < 0 && (!Number.isInteger(k) || k % 2 === 0)) throw new ExprError(`root(${textNum(v)}, ${textNum(k)}): gerade Wurzel aus einer negativen Zahl ist nicht definiert.`);
    return Math.sign(v) * Math.abs(v) ** (1 / k);
  },
  exp: ([x]) => Math.exp(num(x, "exp")),
  ln: ([x]) => Math.log(num(x, "ln")),
  log: ([x, b = 10]) => Math.log(num(x, "log")) / Math.log(num(b, "log")),
  // Gradmaß; an „glatten“ Stellen exakt (sin 180° = 0, cos 90° = 0), tan 90° ist nicht definiert
  sin: ([x]) => snap(Math.sin(num(x, "sin") * Math.PI / 180)),
  cos: ([x]) => snap(Math.cos(num(x, "cos") * Math.PI / 180)),
  tan: ([x]) => { const d = num(x, "tan"); if (Math.abs(snap(Math.cos(d * Math.PI / 180))) === 0) throw new ExprError(`tan(${textNum(d)}°) ist nicht definiert.`); return snap(Math.tan(d * Math.PI / 180)); },
  asin: ([x]) => Math.asin(num(x, "asin")) * 180 / Math.PI,
  acos: ([x]) => Math.acos(num(x, "acos")) * 180 / Math.PI,
  atan: ([x]) => Math.atan(num(x, "atan")) * 180 / Math.PI,
  min: (args) => { const all = flat(args); if (!all.length) throw new ExprError("min: keine Werte"); return Math.min(...all.map((v) => num(v, "min"))); },
  max: (args) => { const all = flat(args); if (!all.length) throw new ExprError("max: keine Werte"); return Math.max(...all.map((v) => num(v, "max"))); },
  sum: (args) => clean(flat(args).reduce<number>((s, v) => s + num(v, "sum"), 0)),
  sign: ([x]) => Math.sign(num(x, "sign")),
  gcd: (args) => FUNCTIONS.ggT(args, () => 0),
  lcm: (args) => FUNCTIONS.kgV(args, () => 0),
  ggT: (args) => flat(args).map((v) => int(v, "ggT")).reduce(gcd),
  kgV: (args) => flat(args).map((v) => int(v, "kgV")).reduce((a, b) => Math.abs(a * b) / gcd(a, b)),
  isint: ([x]) => Number.isInteger(output(num(x, "isint"))),
  teilt: ([a, b]) => int(b, "teilt") % int(a, "teilt") === 0,
  isprime: ([x]) => { const n = int(x, "isprime"); if (n < 2) return false; spend(Math.ceil(Math.sqrt(n))); for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; },
  // Listen
  range: ([a, b, step = 1]) => {
    const lo = num(a, "range"), hi = num(b, "range"), st = num(step, "range");
    if (!(st > 0)) throw new ExprError("range: Der Schritt muss größer als 0 sein.");
    if (hi < lo) throw new ExprError(`range(${textNum(lo)}, ${textNum(hi)}) ist leer – die erste Zahl muss die kleinere sein. Meintest du range(${textNum(hi)}, ${textNum(lo)})?`);
    if ((hi - lo) / st > 1000) throw new BudgetError("range liefert höchstens 1001 Zahlen.");
    const out: number[] = [];
    for (let x = lo; x <= hi + 1e-9 && out.length <= 1001; ) {
      out.push(x);
      const next = clean(x + st);
      if (next === x) throw new BudgetError("range: Die Zahlen sind zu groß für diesen Schritt.");
      x = next;
    }
    return sized(out);
  },
  len: ([x]) => (typeof x === "string" ? x.length : list(x, "len").length),
  contains: ([items, x]) => { if (typeof items === "string") { spend(Math.ceil(items.length / 10)); return items.includes(String(x)); } const all = list(items, "contains"); spend(all.length); return all.some((item) => equal(item, x!)); },
  indexOf: ([items, x]) => { const all = list(items, "indexOf"); spend(all.length); return all.findIndex((item) => equal(item, x!)); },
  sort: ([items]) => { const all = list(items, "sort"); spend(all.length * 4); if (new Set(all.map((v) => typeof v)).size > 1) throw new ExprError("sort: nur Zahlen oder nur Texte, nicht gemischt"); return [...list(items, "sort")].sort((a, b) => (typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b)))); },
  distinct: ([items]) => { const all = list(items, "distinct"); spend(Math.ceil((all.length * all.length) / 4)); return all.every((x, i) => all.findIndex((y) => equal(x, y)) === i); },
  map2: ([items, offset]) => list(items, "map2").map((x) => clean(num(x, "map2") + num(offset, "map2"))),
  // Darstellung
  fmt: ([x, d]) => (d === undefined ? textNum(num(x, "fmt")) : textNum(roundTo(num(x, "fmt"), int(d, "fmt")))),
  fix: ([x, d]) => fixedText(num(x, "fix"), int(d, "fix")),
  tex: ([x]) => mathNum(num(x, "tex")),
  signed: ([x]) => { const n = output(num(x, "signed")); return n === 0 ? "0" : (n < 0 ? "−" : "+") + textNum(Math.abs(n)); },
  frac: ([a, b]) => {
    const n = num(a, "frac"), d = num(b, "frac");
    if (d === 0) throw new ExprError("frac: Nenner 0");
    const neg = (n < 0) !== (d < 0) && n !== 0;
    return `${neg ? "-" : ""}\\frac{${mathNum(Math.abs(n))}}{${mathNum(Math.abs(d))}}`;
  },
  join: ([items, sep = ", "]) => list(items, "join").map((v) => (typeof v === "number" ? textNum(v) : String(v))).join(String(sep)),
  str: ([x]) => (typeof x === "number" ? textNum(x) : Array.isArray(x) ? x.map((v) => (typeof v === "number" ? textNum(v) : String(v))).join("; ") : String(x)),
  num: ([x]) => { const n = Number(String(x).replace(",", ".").replace("−", "-")); if (!Number.isFinite(n)) throw new ExprError(`num(): keine Zahl „${x}“`); return n; },
  upper: ([x]) => String(x).toUpperCase(),
  lower: ([x]) => String(x).toLowerCase(),
  mod: ([a, b]) => modulo(num(a, "mod"), num(b, "mod")),
  reverse: ([items]) => [...list(items, "reverse")].reverse(),
  slice: ([items, from, to]) => {
    const all = list(items, "slice"), a = int(from, "slice"), b = to === undefined ? undefined : int(to, "slice");
    const out = all.slice(a, b);
    if (!out.length) throw new ExprError(`slice(liste, ${a}${b === undefined ? "" : `, ${b}`}) ist leer (die Liste hat ${all.length} Einträge, gezählt wird ab 0) – von und bis prüfen.`);
    return out;
  },
  kuerze: ([a, b]) => { const x = int(a, "kuerze"), y = int(b, "kuerze"); if (y === 0) throw new ExprError("kuerze: Nenner 0"); const g = gcd(x, y) * Math.sign(y); return [x / g, y / g]; },
  poly: ([coeffs, v = "x"]) => polyText(list(coeffs, "poly").map((c) => num(c, "poly")), String(v), false),
  polytex: ([coeffs, v = "x"]) => polyText(list(coeffs, "polytex").map((c) => num(c, "polytex")), String(v), true),
  name: ([group = "u"], rng) => {
    const g = String(group);
    if (!NAME_GROUPS.includes(g as NameGroup)) throw new ExprError(`name("${g}"): Gruppe f, m, u, adult-f, adult-m oder surname`);
    const names = namesOfGroup(g as NameGroup);
    return names[Math.floor(rng() * names.length)];
  },
};

/** Zulässige Anzahl Werte je Funktion [min, max] – zu viele Werte werden gemeldet statt still ignoriert (sqrt(2,5) wäre √2) */
const INF = Infinity;
const ARITY: Record<string, [number, number]> = {
  randint: [2, 3], random: [0, 2], pick: [1, INF], shuffle: [1, 1], sample: [2, 2], chance: [1, 1],
  abs: [1, 1], round: [1, 2], floor: [1, 1], ceil: [1, 1], trunc: [1, 1], sqrt: [1, 1], root: [2, 2], exp: [1, 1], ln: [1, 1], log: [1, 2],
  sin: [1, 1], cos: [1, 1], tan: [1, 1], asin: [1, 1], acos: [1, 1], atan: [1, 1],
  min: [1, INF], max: [1, INF], sum: [1, INF], sign: [1, 1], gcd: [1, INF], lcm: [1, INF], ggT: [1, INF], kgV: [1, INF],
  isint: [1, 1], teilt: [2, 2], isprime: [1, 1], range: [2, 3], len: [1, 1], contains: [2, 2], indexOf: [2, 2], sort: [1, 1], distinct: [1, 1], map2: [2, 2],
  fmt: [1, 2], fix: [2, 2], tex: [1, 1], signed: [1, 1], frac: [2, 2], join: [1, 2], str: [1, 1], num: [1, 1], upper: [1, 1], lower: [1, 1],
  mod: [2, 2], reverse: [1, 1], slice: [2, 3], kuerze: [2, 2], poly: [1, 2], polytex: [1, 2], name: [0, 1],
};

/** Für die Hilfe im Editor und den KI-Auftrag: Name → kurze Beschreibung. */
export const FUNCTION_HELP: Record<string, string> = {
  randint: "randint(a, b) ganze Zufallszahl a…b; randint(a, b, s) in Schritten s (z. B. randint(0.5, 5, 0.5))",
  random: "random(a, b) Kommazahl zwischen a und b (selten nötig – lieber randint mit Schritt)",
  pick: "pick(x, y, z) oder pick(liste) – eins zufällig",
  shuffle: "shuffle(liste) – gemischte Kopie",
  sample: "sample(liste, k) – k verschiedene zufällig",
  chance: "chance(0.3) – wahr mit Wahrscheinlichkeit 0,3",
  round: "round(x) bzw. round(x, 2) – kaufmännisch runden (der zweite Wert ist die Stellenzahl, nicht Teil einer Kommazahl)",
  "floor/ceil/trunc/abs/sign": "abrunden, aufrunden, abschneiden, Betrag, Vorzeichen",
  "sqrt/root/exp/ln/log": "√x, n-te Wurzel root(x, n), e^x, ln(x), log(x, Basis=10)",
  "sin/cos/tan/asin/acos/atan": "Winkel in Grad",
  "min/max/sum": "von Zahlen oder einer Liste",
  "ggT/kgV": "größter gemeinsamer Teiler, kleinstes gemeinsames Vielfaches",
  "isint/teilt/isprime": "isint(x) ganzzahlig?, teilt(a, b) a teilt b?, isprime(n)",
  "range/len/contains/indexOf/sort/distinct": "range(1, 5) = [1,2,3,4,5]; distinct(liste) = keine doppelten",
  fmt: "fmt(x) Zahl als Text mit Komma; fmt(x, 2) auf 2 Stellen gerundet",
  fix: "fix(x, 2) immer mit 2 Nachkommastellen (Geld: 3,50)",
  tex: "tex(x) Zahl für Formeln ({,} als Komma) – in tex/math-Feldern automatisch",
  signed: "signed(x) mit Vorzeichen: +3 / −3",
  frac: "frac(a, b) Bruch als TeX \\frac{a}{b}",
  "join/str/num/upper/lower": "join(liste, \", \"), Zahl↔Text, Groß-/Kleinbuchstaben",
  "mod/kuerze": "mod(a, b) Rest (bei positivem Teiler ≥ 0); kuerze(a, b) gekürzter Bruch als [Zähler, Nenner]",
  "poly/polytex": "poly([2, -3, 1]) Term „2x² − 3x + 1“ aus Koeffizienten (höchste Potenz zuerst), poly(liste, \"t\"); polytex für Formeln",
  name: "name(\"f\") fiktiver Name (f, m, u = egal, adult-f, adult-m, surname) – nur so greift die Namenssperre",
  "reverse/slice": "reverse(liste) umgedreht; slice(liste, von, bis) Ausschnitt",
};

/** Funktionen mit genau einem Zahlenwert, bei denen zwei feste Zahlen meist eine Kommazahl mit Komma sind (sqrt(2,5)) */
const DECIMAL_ARG = new Set(["sqrt", "abs", "floor", "ceil", "trunc", "exp", "ln", "sign", "sin", "cos", "tan", "asin", "acos", "atan"]);
/** Funktionen mit genau einer Liste: mehrere einzelne Werte gehören in eckige Klammern */
const LIST_ARG = new Set(["shuffle", "sort", "distinct", "reverse", "len"]);

/** Anzahl der Werte prüfen: „sqrt(2,5)“ ist keine Kommazahl, sondern zwei Werte (die zweite würde still ignoriert) */
function checkArity(node: Extract<Node, { n: "call" }>, values: Value[]) {
  const spec = ARITY[node.name];
  if (!spec) return;
  const [min, max] = spec, n = values.length;
  const literal = (a: Node) => a.n === "lit" && typeof a.v === "number" && Number.isInteger(a.v) && a.v >= 0;
  const lit = (a: Node) => (a as { v: number }).v;
  if (n > max) {
    const last = node.args.slice(-2);
    const hint = DECIMAL_ARG.has(node.name) && n === 2 && last.every(literal) ? ` – Kommazahlen mit Punkt schreiben (${lit(last[0])}.${lit(last[1])})?` : LIST_ARG.has(node.name) ? ` – mehrere Werte als Liste in eckigen Klammern schreiben: ${node.name}([…])` : "";
    throw new ExprError(`${node.name} erwartet ${max === min || max === 1 ? (max === 1 ? "1 Wert" : `${max} Werte`) : `höchstens ${max} Werte`}, hier stehen ${n}${hint}`);
  }
  if (n < min) throw new ExprError(`${node.name} erwartet ${min === max ? "" : "mindestens "}${min === 1 ? "1 Wert" : `${min} Werte`}, hier stehen ${n}`);
}

export function evaluate(src: string, env: Env, rng: Rng): Value {
  const run = (node: Node): Value => {
    spend();
    switch (node.n) {
      case "lit": return node.v;
      case "var": {
        if (node.name === "pi") return Math.PI;
        if (node.name === "e" && !env.has("e")) return Math.E;
        const v = env.get(node.name);
        if (v === undefined) throw new ExprError(`Unbekannte Variable „${node.name}“`);
        return v;
      }
      case "list": return node.items.map(run);
      case "index": {
        const obj = run(node.obj);
        const at = int(run(node.at), "Index");
        const items = typeof obj === "string" ? [...obj] : list(obj, "Index");
        const item = items[at < 0 ? items.length + at : at];
        if (item === undefined) throw new ExprError(`Index ${at} gibt es nicht (Länge ${items.length})`);
        return item;
      }
      case "call": {
        // nur eigene Einträge – nie Object.prototype („constructor“, „toString“ …)
        const fn = Object.hasOwn(FUNCTIONS, node.name) ? FUNCTIONS[node.name] : undefined;
        if (!fn) throw new ExprError(`Unbekannte Funktion „${node.name}“`);
        const values = node.args.map(run);
        checkArity(node, values);
        // jedes Ergebnis zählt nach seiner Größe (join, str, poly … könnten sonst riesige Texte bauen)
        const result = sized(fn(values, rng));
        if (typeof result === "number" && !Number.isFinite(result)) throw new ExprError(`${node.name}(…) ist hier nicht definiert (z. B. Wurzel aus einer negativen Zahl, ln von 0, Division durch 0)`);
        return typeof result === "number" ? clean(result) : result;
      }
      case "un": {
        const v = run(node.arg);
        if (node.op === "!") return !truthy(v);
        return node.op === "-" ? -num(v, "Minus") : num(v, "Plus");
      }
      case "if": return truthy(run(node.cond)) ? run(node.yes) : run(node.no);
      case "bin": {
        if (node.op === "&&") return truthy(run(node.a)) && truthy(run(node.b));
        if (node.op === "||") return truthy(run(node.a)) || truthy(run(node.b));
        const a = run(node.a), b = run(node.b);
        switch (node.op) {
          case "+":
            if (typeof a === "string" || typeof b === "string") return sized((typeof a === "number" ? textNum(a) : String(a)) + (typeof b === "number" ? textNum(b) : String(b)));
            if (Array.isArray(a) && Array.isArray(b)) return sized([...a, ...b]);
            return clean(num(a, "+") + num(b, "+"));
          case "-": return clean(num(a, "−") - num(b, "−"));
          case "*": return clean(num(a, "·") * num(b, "·"));
          case "/": { const d = num(b, "/"); if (d === 0) throw new ExprError("Division durch 0"); return clean(num(a, "/") / d); }
          case "%": return modulo(num(a, "%"), num(b, "%"));
          case "^": { const r = num(a, "^") ** num(b, "^"); if (!Number.isFinite(r)) throw new ExprError("Potenz: Ergebnis ist zu groß oder nicht definiert."); return clean(r); }
          case "==": return equal(a, b);
          case "!=": return !equal(a, b);
          case "<": return num(a, "<") < num(b, "<") - 1e-12;
          case "<=": return num(a, "<=") <= num(b, "<=") + 1e-12;
          case ">": return num(a, ">") > num(b, ">") + 1e-12;
          case ">=": return num(a, ">=") >= num(b, ">=") - 1e-12;
        }
        throw new ExprError(`Operator ${node.op}`);
      }
    }
  };
  try {
    return run(parsed(src));
  } catch (error) {
    if (error instanceof ExprError) throw error;
    if (error instanceof RangeError) throw new BudgetError(TOO_COSTLY);
    throw new ExprError(`Der Ausdruck „${src}“ lässt sich nicht berechnen – bitte die Schreibweise prüfen.`);
  }
}

/** Nur prüfen, ob ein Ausdruck lesbar ist (für den Editor). */
export function syntaxError(src: string): string | null {
  try { parsed(src); return null; } catch (error) { return (error as Error).message; }
}

export const isTruthy = truthy;

/** Namen, die keine Variable sein dürfen: level (gesetzt), Konstanten, Funktionsnamen, Wahrheitswerte und Wörter der Sprache */
export const RESERVED_NAMES: ReadonlySet<string> = new Set(["level", "pi", "e", "i", "true", "false", "wahr", "falsch", "und", "oder", "nicht", "and", "or", "not", ...Object.keys(FUNCTIONS)]);
