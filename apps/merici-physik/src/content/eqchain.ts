// Umformungskette (Klasse 7–9): lineare Gleichung Zeile für Zeile umformen. Reine Logik ohne Oberfläche – die Ansicht
// (ui/content/eqchain.tsx), der Player (Tastenfeld, Enter), check.ts (Prüfung, „Lösung zeigen“) und der MCP-Text rufen
// dieselben Funktionen. Jede Seite ist a·x + b mit exakten Brüchen (exact.ts); die Anzeige bleibt Text wie in den
// Generatoren („3(x − 2)“, „x : 4 + 5“), gesetzt mit plainToTex.
//
// Stufe 1/2 schreibt die App die neue Zeile: + und − verändern nur das passende Glied (die Klammer bleibt stehen),
// · und : kürzen einen Faktor vor bzw. hinter einer Klammer („(x + 5) · 3 = 24 | : 3“ → „x + 5 = 8“), sonst muss die Seite
// erst zusammengefasst sein. Stufe 3 tippt das Kind die Zeile; sie muss Seite für Seite zum Befehl passen.

import { add, div, fromNumber, isZero, mul, ONE, sub, ZERO, eq as ratEq, type Rat } from "@schule/luecken/src/content/exact";
import { plainFracToTex, plainToTex } from "@schule/luecken/src/content/math";
import { formatTerm, hasRealParens, lettersOf, parseEquation, parseTerm, termFormRemark, type TermNode } from "@schule/luecken/src/content/term";
import type { ChainNote, ChainStep, EqChain, GapInput, GapVerdict } from "./types";

export type ChainInput = Extract<GapInput, { kind: "eqchain" }>;

/** a·x + b */
export interface Lin { a: Rat; b: Rat }
export interface ChainSide { text: string; node: TermNode; lin: Lin }
export interface ChainRow { l: ChainSide; r: ChainSide }

/** Befehl „Klammer auflösen / zusammenfassen“ in ChainStep.op */
export const SIMPLIFY = "=";

const neg = (q: Rat): Rat => sub(ZERO, q);
const linAdd = (p: Lin, q: Lin): Lin => ({ a: add(p.a, q.a), b: add(p.b, q.b) });
const linScale = (p: Lin, k: Rat): Lin => ({ a: mul(p.a, k), b: mul(p.b, k) });
const linEq = (p: Lin, q: Lin) => ratEq(p.a, q.a) && ratEq(p.b, q.b);

/** Variable der Kette (erste aus der Startgleichung, sonst x) */
export const chainVar = (node: EqChain): string => lettersOf(node.start)[0] ?? "x";
const decimalsOf = (node: EqChain) => node.decimals ?? node.start.includes(",");

/** Term → a·x + b (null = nicht linear in v oder andere Variable) */
export function linOf(node: TermNode, v: string): Lin | null {
  switch (node.type) {
    case "num": return Number.isFinite(node.value) ? { a: ZERO, b: fromNumber(node.value) } : null;
    case "var": return node.name === v ? { a: ONE, b: ZERO } : null;
    case "neg": { const inner = linOf(node.arg, v); return inner && linScale(inner, neg(ONE)); }
    case "paren": return linOf(node.arg, v);
    case "pow": {
      const base = linOf(node.base, v);
      if (!base || node.exp < 0 || !Number.isInteger(node.exp)) return null;
      if (node.exp === 1) return base;
      if (!isZero(base.a)) return null;
      let value = ONE;
      for (let i = 0; i < node.exp; i++) value = mul(value, base.b);
      return { a: ZERO, b: value };
    }
    case "bin": {
      const l = linOf(node.left, v), r = linOf(node.right, v);
      if (!l || !r) return null;
      if (node.op === "+") return linAdd(l, r);
      if (node.op === "-") return linAdd(l, linScale(r, neg(ONE)));
      if (node.op === "*") return isZero(l.a) ? linScale(r, l.b) : isZero(r.a) ? linScale(l, r.b) : null;
      return isZero(r.a) && !isZero(r.b) ? linScale(l, div(ONE, r.b)) : null;
    }
    default: return null;
  }
}

// ---------------------------------------------------------------------------
// Text der Seiten

/** Bruch als Text: „5/2“ bzw. (decimals, endlicher Dezimalbruch) „2,5“; Minus als „−“ */
export function ratText(q: Rat, decimals: boolean): string {
  const sign = q.n < 0n ? "−" : "";
  const n = q.n < 0n ? -q.n : q.n;
  if (q.d === 1n) return sign + n;
  let d = q.d, twos = 0, fives = 0;
  while (d % 2n === 0n) { d /= 2n; twos++; }
  while (d % 5n === 0n) { d /= 5n; fives++; }
  if (decimals && d === 1n) {
    const places = Math.max(twos, fives);
    const scaled = (n * 10n ** BigInt(places)) / q.d;
    const digits = scaled.toString().padStart(places + 1, "0");
    return `${sign}${digits.slice(0, -places)},${digits.slice(-places)}`;
  }
  return `${sign}${n}/${q.d}`;
}

const numText = (value: number) => String(Math.abs(value)).replace(".", ",");

/** Term → Anzeige-Text („3(x − 2)“, „x : 4“, „5/2“) */
export function nodeText(node: TermNode): string {
  const wrap = (n: TermNode) => (n.type === "bin" && (n.op === "+" || n.op === "-") ? `(${nodeText(n)})` : nodeText(n));
  switch (node.type) {
    case "num": return (node.value < 0 ? "−" : "") + numText(node.value);
    case "var": return node.name;
    case "neg": return "−" + wrap(node.arg);
    case "paren": return `(${nodeText(node.arg)})`;
    case "pow": return wrap(node.base) + (node.exp === 2 ? "²" : node.exp === 3 ? "³" : `^${node.exp}`);
    case "bin":
      if (node.op === "+") return `${nodeText(node.left)} + ${nodeText(node.right)}`;
      if (node.op === "-") return `${nodeText(node.left)} − ${wrap(node.right)}`;
      if (node.op === "*") return node.implicit ? wrap(node.left) + wrap(node.right) : `${wrap(node.left)} · ${wrap(node.right)}`;
      return node.left.type === "num" && node.right.type === "num" ? `${nodeText(node.left)}/${nodeText(node.right)}` : `${wrap(node.left)} : ${wrap(node.right)}`;
    default: return "?";
  }
}

/** Glied der obersten Ebene mit Vorzeichen; kind: x = Vielfaches von x, c = Zahl, other = Klammer/Produkt/… */
interface Piece { node: TermNode; sign: 1 | -1; lin: Lin; kind: "x" | "c" | "other" }

function pieces(node: TermNode, v: string, sign: 1 | -1 = 1, out: Piece[] = []): Piece[] | null {
  if (node.type === "bin" && (node.op === "+" || node.op === "-")) {
    if (!pieces(node.left, v, sign, out)) return null;
    return pieces(node.right, v, node.op === "-" ? (-sign as 1 | -1) : sign, out);
  }
  if (node.type === "neg") return pieces(node.arg, v, -sign as 1 | -1, out);
  const lin = linOf(node, v);
  if (!lin) return null;
  const plain = !hasRealParens(node) && termFormRemark(node, "combined", undefined) === null;
  out.push({ node, sign, lin: linScale(lin, sign === 1 ? ONE : neg(ONE)), kind: !plain ? "other" : isZero(lin.a) ? "c" : isZero(lin.b) ? "x" : "other" });
  return out;
}

/** Glieder zu Text: „3x − 6“, „−x“, „0“ */
function joinPieces(list: readonly { text: string; sign: 1 | -1 }[]): string {
  if (!list.length) return "0";
  return list.map((item, i) => (i === 0 ? (item.sign < 0 ? "−" : "") + item.text : (item.sign < 0 ? " − " : " + ") + item.text)).join("");
}

const xText = (c: Rat, v: string, decimals: boolean) => { const abs = c.n < 0n ? neg(c) : c; return ratEq(abs, ONE) ? v : ratText(abs, decimals) + v; };
const cText = (c: Rat, decimals: boolean) => ratText(c.n < 0n ? neg(c) : c, decimals);
const sgn = (c: Rat): 1 | -1 => (c.n < 0n ? -1 : 1);

/** zusammengefasste Seite a·x + b als Text (x-Glied zuerst) */
export function linText(p: Lin, v: string, decimals: boolean): string {
  const list: { text: string; sign: 1 | -1 }[] = [];
  if (!isZero(p.a)) list.push({ text: xText(p.a, v, decimals), sign: sgn(p.a) });
  if (!isZero(p.b)) list.push({ text: cText(p.b, decimals), sign: sgn(p.b) });
  return joinPieces(list);
}

/** Seite aus Text (null = nicht lesbar oder nicht linear) */
export function sideOf(text: string, v: string): ChainSide | null {
  const parsed = parseTerm(text);
  if (!parsed.ok) return null;
  const lin = linOf(parsed.node, v);
  return lin ? { text: text.trim(), node: parsed.node, lin } : null;
}

/** Seite ist fertig zusammengefasst: höchstens ein x-Glied und eine Zahl, keine Klammer */
export function sideSimple(side: ChainSide, v: string): boolean {
  const list = pieces(side.node, v);
  return !!list && list.every((p) => p.kind !== "other") && list.filter((p) => p.kind === "x").length <= 1 && list.filter((p) => p.kind === "c").length <= 1;
}

const rowSimple = (row: ChainRow, v: string) => sideSimple(row.l, v) && sideSimple(row.r, v);

/**
 * Beschriftung des Vereinfachens: „Klammer auflösen“, „Klammern auflösen“, „Zusammenfassen“ oder – wenn danach auch
 * zusammengefasst ist (App-Zeile; next = getippte Zeile) – „Klammer auflösen, zusammenfassen“
 */
export function simplifyLabel(row: ChainRow, v: string, next?: ChainRow): string {
  let count = 0;
  const walk = (n: TermNode) => {
    if (n.type === "paren" && n.arg.type === "bin" && (n.arg.op === "+" || n.arg.op === "-")) count++;
    if (n.type === "bin") { walk(n.left); walk(n.right); } else if (n.type === "neg" || n.type === "paren") walk(n.arg); else if (n.type === "pow") walk(n.base);
  };
  walk(row.l.node);
  walk(row.r.node);
  if (count === 0) return "Zusammenfassen";
  const open = count === 1 ? "Klammer auflösen" : "Klammern auflösen";
  // neben der Klammer stehen weitere Glieder auf derselben Seite → danach wird auch zusammengefasst
  const crowded = [row.l, row.r].some((side) => { const list = pieces(side.node, v); return !!list && list.length > 1 && list.some((p) => p.kind === "other"); });
  return crowded && (!next || rowSimple(next, v)) ? open + ", zusammenfassen" : open;
}

// ---------------------------------------------------------------------------
// Rechenbefehle

export type ChainOp =
  | { kind: "add"; amount: Lin; sign: "+" | "−"; text: string }
  | { kind: "mul" | "div"; k: Rat; text: string }
  | { kind: "simplify" };

/** Befehl so, wie er getippt/gewählt wurde → gespeicherte Schreibweise („| − 3x“ → „-3x“, „*(-1)“ → „·(-1)“) */
export function normalizeOp(raw: string): string {
  const t = raw.replace(/[\s  |]/g, "").replace(/[−–]/g, "-").replace(/[*×⋅]/g, "·").replace(/÷/g, ":");
  return t.startsWith("/") ? ":" + t.slice(1) : t;
}

/** Befehl lesen; error = gesperrt/nicht lesbar (Text für die Rückmeldung am Feld) */
export function parseOp(raw: string, v: string): ChainOp | { error: string } {
  const t = normalizeOp(raw);
  if (t === SIMPLIFY) return { kind: "simplify" };
  if (!t) return { error: `Schreib einen Rechenbefehl, z. B. − 3${v} oder : 2.` };
  const head = t[0], rest = t.slice(1);
  if (head !== "+" && head !== "-" && head !== "·" && head !== ":") return { error: "Schreib zuerst das Rechenzeichen: +, −, · oder :." };
  if (!rest) return { error: "Da fehlt noch die Zahl hinter dem Rechenzeichen." };
  const parsed = parseTerm(head === "-" ? t : rest);
  if (!parsed.ok) return { error: parsed.incomplete ? "Der Rechenbefehl ist noch nicht fertig." : "Diesen Rechenbefehl kann ich nicht lesen." };
  const lin = linOf(parsed.node, v);
  if (!lin) return { error: `Rechne nur mit Zahlen und ${v}-Gliedern.` };
  const shown = formatTerm(rest);
  if (head === "+" || head === "-") {
    if (isZero(lin.a) && isZero(lin.b)) return { error: `${head === "+" ? "Plus" : "Minus"} 0 ändert nichts.` };
    return { kind: "add", amount: lin, sign: head === "+" ? "+" : "−", text: shown };
  }
  if (!isZero(lin.a)) return { error: `Multipliziere und teile nur mit Zahlen, nicht mit ${v}.` };
  if (isZero(lin.b)) return { error: head === "·" ? "Mal 0 geht nicht: Danach stünde nur noch 0 = 0 da." : "Durch 0 kann man nicht teilen." };
  return { kind: head === "·" ? "mul" : "div", k: lin.b, text: shown };
}

/** Befehl als Text hinter dem Strich: „| − 3x“, „| : 2“, „| Klammer auflösen“ (rows = Zeile davor und danach, für die Beschriftung) */
export function opText(op: string, rows?: { row: ChainRow; next?: ChainRow; v: string }): string {
  const t = normalizeOp(op);
  if (t === SIMPLIFY) return "| " + (rows ? simplifyLabel(rows.row, rows.v, rows.next) : "Zusammenfassen");
  const head = t[0] === "-" ? "−" : t[0];
  return `| ${head} ${formatTerm(t.slice(1))}`;
}

/** Befehl als TeX (\cmd{op}{x}) */
export function opTex(op: string, rows?: { row: ChainRow; next?: ChainRow; v: string }): string {
  const t = normalizeOp(op);
  if (t === SIMPLIFY) return `\\cmd{}{\\text{${rows ? simplifyLabel(rows.row, rows.v, rows.next) : "Zusammenfassen"}}}`;
  const head = { "+": "+", "-": "-", "·": "\\cdot", ":": ":" }[t[0]] ?? t[0];
  return `\\cmd{${head}}{${plainToTex(formatTerm(t.slice(1)))}}`;
}

/** Faktor vor/hinter einer Klammer kürzen: k(…) : k, (…) · k : k, (…) : k · k → Inhalt der Klammer; sonst null */
function cancelFactor(side: ChainSide, op: Extract<ChainOp, { kind: "mul" | "div" }>, v: string): string | null {
  let n = side.node;
  while (n.type === "paren") n = n.arg;
  if (n.type !== "bin") return null;
  const value = (m: TermNode) => (m.type === "num" || (m.type === "paren" && linOf(m, v) && isZero(linOf(m, v)!.a)) ? linOf(m, v)!.b : null);
  const inner = (m: TermNode) => nodeText(m.type === "paren" ? m.arg : m);
  if (op.kind === "div" && n.op === "*") {
    const kl = value(n.left), kr = value(n.right);
    if (kl && ratEq(kl, op.k) && linOf(n.right, v) && !isZero(linOf(n.right, v)!.a)) return inner(n.right);
    if (kr && ratEq(kr, op.k) && linOf(n.left, v) && !isZero(linOf(n.left, v)!.a)) return inner(n.left);
  }
  if (op.kind === "mul" && n.op === "/") {
    const k = value(n.right);
    if (k && ratEq(k, op.k) && n.left.type === "paren") return inner(n.left);
  }
  return null;
}

/** Befehl auf eine Seite anwenden (App schreibt die Zeile); string = gesperrt mit Rückmeldung */
function applySide(side: ChainSide, op: Exclude<ChainOp, { kind: "simplify" }>, v: string, decimals: boolean): ChainSide | string {
  const list = pieces(side.node, v);
  if (!list) return "Diese Zeile kann ich nicht umformen.";
  const simple = sideSimple(side, v);
  let text: string;
  if (op.kind === "add") {
    // nur das passende Glied ändert sich; das x-Glied behält seine Schreibweise, wenn es bleibt (x : 4 + 5 | − 5 → x : 4)
    const items = list.map((p) => ({ ...p, text: nodeText(p.node), keep: true }));
    const change = (kind: "x" | "c", delta: Rat) => {
      if (isZero(delta)) return;
      const own = items.filter((p) => p.kind === kind);
      if (own.length === 1) {
        const p = own[0];
        const value = add(kind === "x" ? p.lin.a : p.lin.b, delta);
        if (isZero(value)) { p.keep = false; return; }
        p.text = kind === "x" ? xText(value, v, decimals) : cText(value, decimals);
        p.sign = sgn(value);
        p.lin = kind === "x" ? { a: value, b: ZERO } : { a: ZERO, b: value };
        return;
      }
      items.push({ node: side.node, sign: sgn(delta), lin: kind === "x" ? { a: delta, b: ZERO } : { a: ZERO, b: delta }, kind, text: kind === "x" ? xText(delta, v, decimals) : cText(delta, decimals), keep: true });
    };
    change("x", op.amount.a);
    change("c", op.amount.b);
    const kept = items.filter((p) => p.keep);
    // einfache Seite: x-Glied vor der Zahl (− 3x + 10 statt 10 − 3x)
    if (simple && !kept.some((p) => p.kind === "other")) kept.sort((p, q) => (p.kind === "x" ? 0 : 1) - (q.kind === "x" ? 0 : 1));
    text = joinPieces(kept);
  } else {
    const cancelled = cancelFactor(side, op, v);
    if (cancelled !== null) text = cancelled;
    else if (simple) {
      const k = op.kind === "mul" ? op.k : div(ONE, op.k);
      const lin = linScale(side.lin, k);
      // x : 4 · 4 → x, sonst zusammengefasst
      text = linText(lin, v, decimals);
    } else return hasRealParens(side.node) ? "Löse zuerst die Klammer auf." : "Fasse zuerst zusammen.";
  }
  return sideOf(text, v) ?? "Diese Zeile kann ich nicht umformen.";
}

/** neue Zeile nach dem Befehl (Stufe 1/2); string = gesperrt mit Rückmeldung */
export function applyRow(row: ChainRow, op: ChainOp, v: string, decimals: boolean): ChainRow | string {
  if (op.kind === "simplify") {
    if (rowSimple(row, v)) return "Hier ist nichts mehr zusammenzufassen.";
    const simplify = (side: ChainSide) => (sideSimple(side, v) ? side : sideOf(linText(side.lin, v, decimals), v)!);
    return { l: simplify(row.l), r: simplify(row.r) };
  }
  const l = applySide(row.l, op, v, decimals);
  if (typeof l === "string") return l;
  const r = applySide(row.r, op, v, decimals);
  if (typeof r === "string") return r;
  return { l, r };
}

/** erwartete Seiten (lineare Form) nach dem Befehl – für die getippte Zeile (Stufe 3) */
export function expected(row: ChainRow, op: ChainOp): [Lin, Lin] {
  const f = (p: Lin) => (op.kind === "simplify" ? p : op.kind === "add" ? linAdd(p, op.amount) : linScale(p, op.kind === "mul" ? op.k : div(ONE, op.k)));
  return [f(row.l.lin), f(row.r.lin)];
}

/** Zeile aus Text „3x − 6 = 4“ (null = nicht lesbar/nicht linear) */
export function rowOf(text: string, v: string): ChainRow | null {
  const parts = text.split("=");
  if (parts.length !== 2) return null;
  const l = sideOf(parts[0], v), r = sideOf(parts[1], v);
  return l && r ? { l, r } : null;
}

// ---------------------------------------------------------------------------
// Zustand der Kette

/** reine Zahl (auch Bruch, Dezimalzahl, mit Minus) ohne Rechnung */
function plainNumber(node: TermNode): boolean {
  while (node.type === "paren") node = node.arg;
  if (node.type === "neg") node = node.arg;
  if (node.type === "num") return true;
  // −3/2 steht als (−3)/2 im Baum: Minus vor dem Zähler (oder Nenner) gehört zur Zahl
  const bare = (n: TermNode) => { while (n.type === "paren") n = n.arg; if (n.type === "neg") n = n.arg; return n.type === "num"; };
  return node.type === "bin" && node.op === "/" && bare(node.left) && bare(node.right) && termFormRemark(node, "combined", undefined) === null;
}

/** fertig? solved = x = Zahl (bzw. Zahl = x), none = falsche Aussage ohne x, all = wahre Aussage ohne x */
export function rowStatus(row: ChainRow, v: string): { solved: Rat } | { none: true } | { all: true } | null {
  const isVar = (n: TermNode) => { while (n.type === "paren") n = n.arg; return n.type === "var" && n.name === v; };
  if (isVar(row.l.node) && plainNumber(row.r.node)) return { solved: row.r.lin.b };
  if (isVar(row.r.node) && plainNumber(row.l.node)) return { solved: row.l.lin.b };
  if (plainNumber(row.l.node) && plainNumber(row.r.node)) return ratEq(row.l.lin.b, row.r.lin.b) ? { all: true } : { none: true };
  return null;
}

/** Lösung der Startgleichung: Zahl, „keine“ oder „alle“ */
export function chainAnswer(node: EqChain): { solved: Rat } | { none: true } | { all: true } | null {
  const row = startRow(node);
  if (!row) return null;
  const a = sub(row.l.lin.a, row.r.lin.a), b = sub(row.r.lin.b, row.l.lin.b);
  if (!isZero(a)) return { solved: div(b, a) };
  return isZero(b) ? { all: true } : { none: true };
}

export function startRow(node: EqChain): ChainRow | null {
  return rowOf(node.start, chainVar(node));
}

/**
 * Zeilen der Kette aus den Umformungen nachrechnen (Stufe 1/2: App-Zeilen, Stufe 3: getippte Zeilen, geprüft).
 * Eine ungültige Umformung beendet die Kette dort (valid = false).
 */
export function chainRows(node: EqChain, steps: readonly ChainStep[]): { rows: ChainRow[]; valid: boolean } {
  const v = chainVar(node), decimals = decimalsOf(node);
  const first = startRow(node);
  if (!first) return { rows: [], valid: false };
  const rows = [first];
  for (const s of steps) {
    const prev = rows[rows.length - 1];
    const op = parseOp(s.op, v);
    if ("error" in op || rowStatus(prev, v)) return { rows, valid: false };
    let next: ChainRow | string | null;
    if (s.line !== undefined) {
      next = rowOf(s.line, v);
      if (next && lineVerdict(prev, op, next).status !== "ok") next = null;
    } else next = applyRow(prev, op, v, decimals);
    if (!next || typeof next === "string") return { rows, valid: false };
    rows.push(next);
  }
  return { rows, valid: true };
}

/** Anzahl Glieder ≠ 0 und Nenner (für „macht es nicht einfacher“) */
function measure(row: ChainRow) {
  const all = [row.l.lin.a, row.l.lin.b, row.r.lin.a, row.r.lin.b];
  const xNeg = isZero(row.l.lin.a) !== isZero(row.r.lin.a) && (row.l.lin.a.n < 0n || row.r.lin.a.n < 0n);
  const abs = (q: Rat) => Math.abs(Number(q.n) / Number(q.d));
  return { count: all.filter((q) => !isZero(q)).length, dens: all.reduce((s, q) => s + Number(q.d), 0), max: Math.max(...all.map(abs)), xNeg };
}

/** erlaubt, aber vereinfacht nichts? (leiser Hinweis) */
function useless(before: ChainRow, after: ChainRow, op: ChainOp, v: string): boolean {
  if (op.kind === "simplify" || rowStatus(after, v)) return false;
  const a = measure(before), b = measure(after);
  if (op.kind === "add") return b.count >= a.count;
  // · und : helfen, wenn Brüche verschwinden, Zahlen kleiner werden (ohne neue Brüche), eine Klammer gekürzt wird oder −x zu x wird
  if (b.dens < a.dens || (b.max < a.max && b.dens <= a.dens) || (a.xNeg && !b.xNeg)) return false;
  return !(hasRealParens(before.l.node) || hasRealParens(before.r.node)) || hasRealParens(after.l.node) || hasRealParens(after.r.node);
}

const USELESS = "Richtig umgeformt – aber die Gleichung wird dadurch nicht einfacher. Weiterrechnen geht, oder nimm die Zeile mit „Zeile zurück“ wieder weg.";

/** getippte Zeile (Stufe 3) zur vorigen Zeile und dem Befehl prüfen */
function lineVerdict(prev: ChainRow, op: ChainOp, own: ChainRow): { status: "ok" } | { status: "error"; text: string } {
  const [l, r] = expected(prev, op);
  const sameText = (a: ChainRow, b: ChainRow) => (a.l.text + "=" + a.r.text).replace(/[\s  ]/g, "").replace(/−/g, "-") === (b.l.text + "=" + b.r.text).replace(/[\s  ]/g, "").replace(/−/g, "-");
  if (linEq(own.l.lin, l) && linEq(own.r.lin, r)) {
    if (op.kind === "simplify" && sameText(prev, own)) return { status: "error", text: "Das ist noch dieselbe Zeile – fasse zusammen." };
    return { status: "ok" };
  }
  // Seiten getauscht ist auch eine Umformung
  if (linEq(own.l.lin, r) && linEq(own.r.lin, l)) return { status: "ok" };
  const cmd = op.kind === "simplify" ? "" : opText(normalizeOpOf(op));
  if (op.kind !== "simplify") {
    // nur eine Seite umgeformt
    if ((linEq(own.l.lin, l) && linEq(own.r.lin, prev.r.lin)) || (linEq(own.r.lin, r) && linEq(own.l.lin, prev.l.lin))) return { status: "error", text: `Rechne ${cmd} auf beiden Seiten.` };
    // umgekehrtes Rechenzeichen
    const back: ChainOp = op.kind === "add" ? { ...op, amount: linScale(op.amount, neg(ONE)) } : { ...op, kind: op.kind === "mul" ? "div" : "mul" };
    const [bl, br] = expected(prev, back);
    if (linEq(own.l.lin, bl) && linEq(own.r.lin, br)) return { status: "error", text: `Achte auf das Rechenzeichen: ${cmd}.` };
  }
  // dieselbe Lösung, aber nicht dieser Befehl (z. B. zwei Schritte auf einmal)
  const solution = (row: ChainRow) => { const a = sub(row.l.lin.a, row.r.lin.a); return isZero(a) ? null : div(sub(row.r.lin.b, row.l.lin.b), a); };
  const s1 = solution(own), s2 = solution(prev);
  if (s1 && s2 && ratEq(s1, s2)) return { status: "error", text: op.kind === "simplify" ? "Die Zeile stimmt, aber hier wird nur zusammengefasst." : `Die Zeile stimmt, passt aber nicht zu ${cmd}.` };
  if (linEq(own.l.lin, l)) return { status: "error", text: "Links stimmt, rechts nicht." };
  if (linEq(own.r.lin, r)) return { status: "error", text: "Rechts stimmt, links nicht." };
  return { status: "error", text: op.kind === "simplify" ? "Beim Zusammenfassen ist etwas schiefgegangen." : `Diese Zeile passt nicht zu ${cmd}.` };
}

/** gespeicherte Schreibweise eines gelesenen Befehls */
function normalizeOpOf(op: Exclude<ChainOp, { kind: "simplify" }>): string {
  const head = op.kind === "add" ? (op.sign === "+" ? "+" : "-") : op.kind === "mul" ? "·" : ":";
  return head + op.text.replace(/\s/g, "").replace(/−/g, "-");
}

// ---------------------------------------------------------------------------
// Eingabe bearbeiten (Ansicht und Player)

export const emptyChainInput = (): ChainInput => ({ kind: "eqchain", steps: [], op: "", line: "", field: "op", note: null, slips: 0 });

/** nichts umgeformt und nichts getippt */
export const chainEmpty = (input: ChainInput) => input.steps.length === 0 && !input.op.trim() && !input.line.trim();

/** Entwurf vorhanden (Enter/„Umformen“ wendet ihn an) */
export const chainDraft = (input: ChainInput) => !!input.op.trim() || !!input.line.trim();

/** Ist die Kette am Ziel? */
export function chainFinished(node: EqChain, input: ChainInput): boolean {
  const { rows } = chainRows(node, input.steps);
  return rows.length > 0 && !!rowStatus(rows[rows.length - 1], chainVar(node));
}

const noted = (input: ChainInput, text: string, tone: ChainNote["tone"] = "error"): ChainInput => ({ ...input, note: { tone, text } });

/**
 * Befehl anwenden: Stufe 1 (op = gewählter Befehl), Stufe 2 (getippter Befehl) – die App schreibt die Zeile;
 * Stufe 3 – getippter Befehl und getippte Zeile werden geprüft. Rückmeldung in note; eine falsche Zeile zählt als slip.
 */
export function chainSubmit(node: EqChain, input: ChainInput, chosen?: string): ChainInput {
  const v = chainVar(node), decimals = decimalsOf(node);
  const { rows, valid } = chainRows(node, input.steps);
  if (!valid || !rows.length) return noted(input, "Diese Kette kann ich nicht weiterrechnen.");
  const prev = rows[rows.length - 1];
  if (rowStatus(prev, v)) return noted(input, `Fertig: ${v} steht allein. Prüfe jetzt.`, "remark");
  const raw = chosen ?? input.op;
  const op = parseOp(raw, v);
  if ("error" in op) return { ...noted(input, op.error), field: "op" };
  const stored = op.kind === "simplify" ? SIMPLIFY : normalizeOpOf(op);
  if (node.input === "line" && chosen === undefined) {
    if (!input.line.trim()) return { ...noted(input, "Schreib die neue Zeile.", "remark"), field: "line" };
    const parsed = parseEquation(input.line);
    if (!parsed.ok) return { ...noted(input, parsed.noEquals ? "In der Zeile fehlt noch „=“." : parsed.incomplete ? "Die Zeile ist noch nicht fertig." : "Diese Zeile kann ich nicht lesen."), field: "line" };
    const own = rowOf(input.line, v);
    if (!own) return { ...noted(input, `Rechne nur mit Zahlen und ${v}-Gliedern.`), field: "line" };
    const verdict = lineVerdict(prev, op, own);
    if (verdict.status === "error") return { ...noted(input, verdict.text), field: "line", slips: (input.slips ?? 0) + 1 };
    return { ...input, steps: [...input.steps, { op: stored, line: input.line.trim() }], op: "", line: "", field: "op", note: useless(prev, own, op, v) ? { tone: "remark", text: USELESS } : null };
  }
  const next = applyRow(prev, op, v, decimals);
  if (typeof next === "string") return { ...noted(input, next, "remark"), field: "op" };
  return { ...input, steps: [...input.steps, { op: stored }], op: "", line: "", field: "op", note: useless(prev, next, op, v) ? { tone: "remark", text: USELESS } : null };
}

/** letzte Zeile zurücknehmen; Stufe 2/3: Befehl (und Zeile) wieder ins Feld, zum Verbessern */
export function chainUndo(node: EqChain, input: ChainInput): ChainInput {
  const last = input.steps[input.steps.length - 1];
  if (!last) return input;
  const op = node.input === "choose" ? "" : last.op === SIMPLIFY ? (node.input === "line" ? SIMPLIFY : "") : last.op;
  return { ...input, steps: input.steps.slice(0, -1), op, line: node.input === "line" ? last.line ?? "" : "", field: node.input === "line" && op ? "line" : "op", note: null };
}

/** Kann die aktuelle Zeile zusammengefasst werden? (Knopf „Klammer auflösen“/„Zusammenfassen“) */
export function chainCanSimplify(node: EqChain, input: ChainInput): string | null {
  const { rows } = chainRows(node, input.steps);
  const row = rows[rows.length - 1];
  const v = chainVar(node);
  return row && !rowStatus(row, v) && !rowSimple(row, v) ? simplifyLabel(row, v) : null;
}

/**
 * Knöpfe für Stufe 1: Beträge, die in der aktuellen Zeile vorkommen (verraten nicht, welcher Befehl passt).
 * add: x-Glieder und Zahlen (ohne Vorzeichen); mul: Zahlen vor x, Faktoren vor Klammern, Nenner, −1.
 */
export function chainChips(node: EqChain, input: ChainInput, kind: "add" | "mul"): string[] {
  const v = chainVar(node), decimals = decimalsOf(node);
  const { rows } = chainRows(node, input.steps);
  const row = rows[rows.length - 1];
  if (!row) return [];
  const out: string[] = [];
  const push = (text: string) => { if (text && !out.includes(text)) out.push(text); };
  const list = [...(pieces(row.l.node, v) ?? []), ...(pieces(row.r.node, v) ?? [])];
  if (kind === "add") {
    // x-Glied in seiner Schreibweise („x : 4“), ohne Vorzeichen
    for (const p of list) if (p.kind === "x") push(p.node.type === "bin" && p.node.op === "/" ? nodeText(p.node) : xText(p.lin.a, v, decimals));
    for (const p of list) if (p.kind === "c") push(cText(p.lin.b, decimals));
    return out;
  }
  const num = (q: Rat) => (q.n < 0n ? `(${ratText(q, decimals)})` : ratText(q, decimals));
  const dens: bigint[] = [];
  // Zahl vor x so, wie sie im Glied steht (nur ganze bzw. endliche Dezimalzahl – bei ¼x hilft der Nenner)
  for (const p of list) {
    const a = p.lin.a;
    if (p.kind !== "x" || ratEq(a, ONE) || ratText(a, decimals).includes("/")) continue;
    push(num(a));
    if (a.n < 0n && !ratEq(a, neg(ONE))) push(ratText(neg(a), decimals));
  }
  for (const side of [row.l, row.r]) for (const q of [side.lin.a, side.lin.b]) if (q.d > 1n) dens.push(q.d);
  // Faktoren vor/hinter Klammern und Teiler
  const walk = (n: TermNode) => {
    if (n.type === "bin" && (n.op === "*" || n.op === "/")) for (const m of [n.left, n.right]) if (m.type === "num" && m.value !== 1) push(numText(m.value));
    if (n.type === "bin") { walk(n.left); walk(n.right); } else if (n.type === "neg" || n.type === "paren") walk(n.arg);
  };
  walk(row.l.node);
  walk(row.r.node);
  for (const d of dens) push(String(d));
  if (dens.length > 1) { const lcm = dens.reduce((m, d) => { let a = m, b = d; while (b) [a, b] = [b, a % b]; return (m / a) * d; }); push(String(lcm)); }
  if (list.some((p) => p.lin.a.n < 0n)) push("(−1)");
  return out.filter((text) => text !== "0");
}

// ---------------------------------------------------------------------------
// Prüfen und Musterlösung

/** Bewertung beim „Prüfen“: richtig, sobald die Kette bei der Lösung ankommt */
export function checkChain(node: EqChain, input: GapInput): GapVerdict {
  if (input.kind !== "eqchain") return { status: "error" };
  if (input.steps.length === 0) return { status: "empty" };
  const v = chainVar(node);
  const { rows, valid } = chainRows(node, input.steps);
  const status = valid && rows.length ? rowStatus(rows[rows.length - 1], v) : null;
  if (!status) return { status: "error", message: `Noch nicht fertig: Forme weiter um, bis ${v} allein steht.`, code: "kette.unfertig", tag: "nicht fertig" };
  const want = chainAnswer(node);
  if (!want) return { status: "error" };
  if ("solved" in want ? "solved" in status && ratEq(status.solved, want.solved) : ("all" in want) === ("all" in status)) return { status: "ok" };
  return { status: "error", code: "kette.loesung" };
}

/** Musterlösung als Umformungen (mit Zeilen, damit sie auf jeder Stufe gilt) */
export function chainSolution(node: EqChain): ChainStep[] {
  const v = chainVar(node), decimals = decimalsOf(node);
  let row = startRow(node);
  const steps: ChainStep[] = [];
  const push = (op: string) => {
    const parsed = parseOp(op, v);
    if (!row || "error" in parsed) return false;
    const next = applyRow(row, parsed, v, decimals);
    if (typeof next === "string") return false;
    steps.push({ op: parsed.kind === "simplify" ? SIMPLIFY : normalizeOpOf(parsed), line: `${next.l.text} = ${next.r.text}` });
    row = next;
    return true;
  };
  const amount = (q: Rat) => ratText(q, decimals).replace("−", "-");
  for (let guard = 0; row && guard < 12 && !rowStatus(row, v); guard++) {
    if (!rowSimple(row, v)) {
      // Rückwärtsrechnen: (x + 5) · 3 = 24 → : 3
      const other = (side: ChainSide) => sideSimple(side, v) && isZero(side.lin.a);
      const factor = (side: ChainSide): string | null => {
        let n = side.node;
        while (n.type === "paren") n = n.arg;
        if (n.type !== "bin") return null;
        if (n.op === "*") for (const m of [n.left, n.right]) if (m.type === "num") return ":" + numText(m.value);
        if (n.op === "/" && n.right.type === "num" && n.left.type === "paren") return "·" + numText(n.right.value);
        return null;
      };
      const f = other(row.r) ? factor(row.l) : other(row.l) ? factor(row.r) : null;
      if (f && push(f)) continue;
      if (!push(SIMPLIFY)) break;
      continue;
    }
    const { a, b } = row.l.lin, { a: c, b: d } = row.r.lin;
    let op: string;
    // x-Glieder auf die Seite mit dem größeren Faktor (dort bleibt er positiv): 80 − x = 4x | + x
    if (!isZero(a) && !isZero(c)) { const m = sub(a, c).n > 0n ? c : a; op = (m.n > 0n ? "-" : "+") + xText(m.n > 0n ? m : neg(m), v, decimals).replace("−", "-"); }
    else if (!isZero(a) && !isZero(b)) op = (b.n > 0n ? "-" : "+") + amount(b.n > 0n ? b : neg(b));
    else if (!isZero(c) && !isZero(d)) op = (d.n > 0n ? "-" : "+") + amount(d.n > 0n ? d : neg(d));
    else {
      const k = isZero(a) ? c : a;
      if (isZero(k)) op = "-" + amount(b);
      else if (k.n === 1n || k.n === -1n) op = "·" + (k.n < 0n ? `(-${k.d})` : String(k.d));
      else op = ":" + (k.n < 0n ? `(${amount(k)})` : amount(k));
    }
    if (!push(op)) break;
  }
  return steps;
}

/** Eingabe „Lösung zeigen“ (für Selbsttest und Lösungsmodus) */
export function chainSolutionInput(node: EqChain): ChainInput {
  return { kind: "eqchain", steps: chainSolution(node).map((s) => (node.input === "line" ? s : { op: s.op })), op: "", line: "", field: "op", note: null, slips: 0 };
}

// ---------------------------------------------------------------------------
// Anzeige: TeX und Text

const sideTex = (side: ChainSide, frac = false) => (frac ? plainFracToTex : plainToTex)(side.text.includes("−") || side.text.includes(" ") ? side.text : formatTerm(side.text));

/** ausgerichtete Kette; der Befehl steht hinter der Zeile, auf die er angewendet wird */
export function chainTex(rows: readonly ChainRow[], steps: readonly ChainStep[], v: string, pending?: string, frac = false): string {
  const lines = rows.map((row, i) => {
    const op = steps[i]?.op ?? (i === rows.length - 1 ? pending : undefined);
    return `${sideTex(row.l, frac)} &= ${sideTex(row.r, frac)} && ${op ? opTex(op, { row, next: rows[i + 1], v }) : ""}`;
  });
  return `\\begin{aligned}${lines.join(" \\\\ ")}\\end{aligned}`;
}

const sideShown = (side: ChainSide) => (side.text.includes("−") || side.text.includes(" ") ? side.text : formatTerm(side.text));

/** Kette als Text (MCP, Aufgaben-Dump, Protokoll): „3x − 6 = x + 4   | − x“ je Zeile */
export function chainPlain(node: EqChain, steps: readonly ChainStep[]): string[] {
  const { rows } = chainRows(node, steps);
  const v = chainVar(node);
  return rows.map((row, i) => `${sideShown(row.l)} = ${sideShown(row.r)}${steps[i] ? "   " + opText(steps[i].op, { row, next: rows[i + 1], v }) : ""}`);
}

/** Lösung als Text: „x = 5“, „L = { }“, „L = ℚ“ */
export function chainAnswerText(node: EqChain): string {
  const want = chainAnswer(node);
  if (!want) return "?";
  return "solved" in want ? `${chainVar(node)} = ${ratText(want.solved, decimalsOf(node))}` : "none" in want ? "L = { }" : "L = ℚ";
}
