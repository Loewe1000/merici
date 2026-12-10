// Termwert-Kette („Termwerte berechnen“): Das Kind setzt Zahlen für die Variablen eines Terms ein und rechnet Zeile für Zeile
// weiter, bis nur noch eine Zahl dasteht – eine Umformungskette (eqchain.ts) ohne Gleichung und ohne Rechenbefehl. Reine
// Logik ohne Oberfläche; Ansicht (ui/content/eqchain.tsx), Player, check.ts und die Textausgaben rufen über eqchain.ts diese Funktionen.
//
// Der Knoten ist ein EqChain mit eval: start = Term („y + 2y − 3“), eval.vars = die Zahlen („-1“, „-1/2“), input = "line".
// Eine Zeile ist ein Zahlenterm ohne Buchstaben, z. B. „(−1) + 2 · (−1) − 3“, „−1 − 2 − 3“, „−6“. Jede Zeile muss denselben Wert
// haben wie der Term mit den eingesetzten Zahlen (exakt gerechnet, auch Brüche); die erste darf auch schon das Ergebnis sein.
// Fertig ist die Kette, sobald die letzte Zeile eine einzelne Zahl ist. Falsche Zeilen werden nicht aufgenommen (Rückmeldung am
// Feld, zählt als Fehlversuch), und zwar gezielt: negative Zahl ohne Klammer, Buchstabe nicht ersetzt, Vorzeichenregel,
// Punkt vor Strich, Klammer bei der Potenz.

import { abs, add, div, eq as ratEq, fromNumber, isZero, mul, ONE, parseDecimal, rat, sub, ZERO, type Rat } from "@schule/luecken/src/content/exact";
import { formatTerm, lettersOf, normalizeTerm, parseTerm, termFormRemark, type TermNode } from "@schule/luecken/src/content/term";
import type { ChainNote, ChainStep, EqChain, GapInput, GapVerdict } from "./types";

type ChainInput = Extract<GapInput, { kind: "eqchain" }>;

const neg = (q: Rat): Rat => sub(ZERO, q);

/** Zahl als Text mit Minuszeichen „−“: „−6“, „−1/2“ */
export function numText(q: Rat): string {
  return (q.n < 0n ? "−" : "") + (q.n < 0n ? -q.n : q.n) + (q.d === 1n ? "" : "/" + q.d);
}

/** Dezimalschreibweise („−1,2“), wenn der Bruch endlich ist, sonst „−1/3“ */
export function numShow(q: Rat, decimals: boolean): string {
  if (!decimals || q.d === 1n) return numText(q);
  let d = q.d, twos = 0, fives = 0;
  while (d % 2n === 0n) { d /= 2n; twos++; }
  while (d % 5n === 0n) { d /= 5n; fives++; }
  if (d !== 1n) return numText(q);
  const places = Math.max(twos, fives);
  const abs = q.n < 0n ? -q.n : q.n;
  const digits = ((abs * 10n ** BigInt(places)) / q.d).toString().padStart(places + 1, "0");
  return `${q.n < 0n ? "−" : ""}${digits.slice(0, -places)},${digits.slice(-places)}`;
}

/** Aufgabe mit Dezimalzahlen (eine Zahl in eval.vars hat ein Komma): Ergebnisse und Meldungen ebenso schreiben */
const isDecimal = (node: EqChain) => Object.values(node.eval?.vars ?? {}).some((text) => /[,.]/.test(text)) || /[,.]/.test(node.start);
/** eingesetzte Zahl, so geschrieben wie in der Aufgabe („−4,9“) */
const varShown = (node: EqChain, name: string) => (node.eval?.vars[name] ?? "").replace("-", "−");

/** Zahl aus Text („-1“, „−1/2“, „1,5“); null = nicht lesbar */
export function ratOfText(text: string): Rat | null {
  const [top, bottom, ...rest] = text.replace("−", "-").split("/");
  if (rest.length) return null;
  const n = parseDecimal(top);
  if (!n) return null;
  if (bottom === undefined) return n;
  const d = parseDecimal(bottom);
  return d && !isZero(d) ? div(n, d) : null;
}

/** die eingesetzten Zahlen als exakte Brüche */
export function evalVars(node: EqChain): Record<string, Rat> {
  const out: Record<string, Rat> = {};
  for (const [name, text] of Object.entries(node.eval?.vars ?? {})) { const q = ratOfText(text); if (q) out[name] = q; }
  return out;
}

/** Abweichungen von der Rechenregel, um typische Fehler zu erkennen (Wert des Fehlers mit dem der Zeile vergleichen) */
export type Slip = "powBase" | "signMul" | "signSub" | "signAdd" | "leftToRight";

const SLIP_TEXT: Record<Slip, string> = {
  powBase: "Die Klammer gehört zur Hochzahl: (−2)² heißt (−2) · (−2).",
  signMul: "Minus mal Minus ergibt Plus.",
  signSub: "Minus eine negative Zahl ergibt Plus.",
  signAdd: "Plus eine negative Zahl ergibt Minus.",
  leftToRight: "Punkt vor Strich: Erst malnehmen und teilen, dann plus und minus.",
};
const SLIPS: Slip[] = ["powBase", "signMul", "signSub", "signAdd", "leftToRight"];

/** Zahlenterm exakt auswerten (slip = fehlerhafte Regel anwenden); null = nicht auswertbar (Variable ohne Wert, Durch-0 …) */
export function evalExact(node: TermNode, env: Readonly<Record<string, Rat>>, slip?: Slip): Rat | null {
  const go = (n: TermNode) => evalExact(n, env, slip);
  switch (node.type) {
    case "num": return Number.isFinite(node.value) ? fromNumber(node.value) : null;
    case "var": return env[node.name] ?? null;
    case "neg": { const a = go(node.arg); return a && neg(a); }
    case "paren": return go(node.arg);
    case "pow": {
      const base = go(node.base);
      if (!base || !Number.isInteger(node.exp) || Math.abs(node.exp) > 100) return null;
      if (node.exp < 0 && isZero(base)) return null;
      let size = ONE;
      for (let i = 0; i < Math.abs(node.exp); i++) size = mul(size, abs(base));
      if (node.exp < 0) size = div(ONE, size);
      // (−2)² = +4; mit dem Fehler „Klammer vergessen“ wird daraus −2² = −4
      const negative = base.n < 0n && (Math.abs(node.exp) % 2 === 1 || (slip === "powBase" && node.base.type === "paren"));
      return negative ? neg(size) : size;
    }
    case "sqrt": {
      // nur exakte Wurzeln (Quadratzahl bzw. Bruch aus Quadratzahlen)
      const a = go(node.arg);
      if (!a || a.n < 0n) return null;
      const root = (x: bigint) => { let r = BigInt(Math.round(Math.sqrt(Number(x)))); for (const c of [r - 1n, r, r + 1n]) if (c >= 0n && c * c === x) return c; return null; };
      const top = root(a.n), bottom = root(a.d);
      return top === null || bottom === null ? null : div(rat(top), rat(bottom));
    }
    case "bin": {
      if (slip === "leftToRight") {
        // alle Rechenzeichen gleichrangig, von links nach rechts (Klammern bleiben Klammern)
        const parts: (TermNode | string)[] = [];
        const flat = (n: TermNode) => { if (n.type === "bin") { flat(n.left); parts.push(n.op); flat(n.right); } else parts.push(n); };
        flat(node);
        let acc = go(parts[0] as TermNode);
        for (let i = 1; i < parts.length && acc; i += 2) {
          const right = go(parts[i + 1] as TermNode);
          if (!right) return null;
          if (parts[i] === "/" && isZero(right)) return null;
          acc = parts[i] === "+" ? add(acc, right) : parts[i] === "-" ? sub(acc, right) : parts[i] === "*" ? mul(acc, right) : div(acc, right);
        }
        return acc;
      }
      const l = go(node.left), r = go(node.right);
      if (!l || !r) return null;
      if (node.op === "+") return slip === "signAdd" && r.n < 0n ? add(l, abs(r)) : add(l, r);
      if (node.op === "-") return slip === "signSub" && r.n < 0n ? sub(l, abs(r)) : sub(l, r);
      if (node.op === "*") return slip === "signMul" && l.n < 0n && r.n < 0n ? neg(mul(l, r)) : mul(l, r);
      if (isZero(r)) return null;
      return slip === "signMul" && l.n < 0n && r.n < 0n ? neg(div(l, r)) : div(l, r);
    }
    default: return null;
  }
}

/** Term des Knotens (null = nicht lesbar) */
function termOf(node: EqChain): TermNode | null {
  const parsed = parseTerm(node.start);
  return parsed.ok ? parsed.node : null;
}

/** Wert des Terms mit den eingesetzten Zahlen */
export function evalValue(node: EqChain): Rat | null {
  const term = termOf(node);
  return term ? evalExact(term, evalVars(node)) : null;
}

/** Buchstaben des Terms (für die Tasten) */
export const evalLetters = (node: EqChain): string[] => lettersOf(node.start);

/**
 * Term mit eingesetzten Zahlen als Text: „y + 2y − 3“ mit y = −1 → „(−1) + 2 · (−1) − 3“. brackets = false: ohne Klammern
 * („−1 + 2 · −1 − 3“) – so, wie es der typische Fehler schreibt. Aus „2y“ wird „2 · …“.
 */
export function substText(show: string, vars: Readonly<Record<string, string>>, brackets = true): string {
  const text = show.replace(/[\s  ]/g, "").replace(/−/g, "-");
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const value = vars[ch];
    if (value === undefined) { out += ch; continue; }
    const q = ratOfText(value);
    const shown = q ? (/[,.]/.test(value) ? value.replace("−", "-") : numText(q).replace("−", "-")) : value;
    const before = out[out.length - 1] ?? "", after = text[i + 1] ?? "";
    const wrap = brackets && !!q && (q.n < 0n || q.d !== 1n);
    out += (/[\d)]/.test(before) || (before !== "" && before in vars) ? "·" : "") + (wrap ? `(${shown})` : shown) + (/[(\p{L}]/u.test(after) ? "·" : "");
  }
  return formatTerm(out);
}

/** reine Zahl (auch Bruch, Dezimalzahl, mit Minus) ohne Rechnung */
export function plainNumber(node: TermNode): boolean {
  while (node.type === "paren") node = node.arg;
  if (node.type === "neg") node = node.arg;
  if (node.type === "num") return true;
  // −3/2 steht als (−3)/2 im Baum: Minus vor dem Zähler (oder Nenner) gehört zur Zahl
  const bare = (n: TermNode) => { while (n.type === "paren") n = n.arg; if (n.type === "neg") n = n.arg; return n.type === "num"; };
  return node.type === "bin" && node.op === "/" && bare(node.left) && bare(node.right) && termFormRemark(node, "combined", undefined) === null;
}

/** Zeile säubern: führendes „=“ (… = −3) weglassen */
const cleanLine = (text: string) => text.trim().replace(/^=\s*/, "").trim();

/** Zeile → Baum und Wert (null = nicht lesbar) */
function readLine(text: string): TermNode | null {
  const parsed = parseTerm(text);
  return parsed.ok ? parsed.node : null;
}

const sameText = (a: string, b: string) => normalizeTerm(a) === normalizeTerm(b);

/** Beschreibung der eingesetzten Zahlen: „y = −1“, „a = 2, b = −3“ */
function varsDesc(node: EqChain): string {
  return Object.keys(evalVars(node)).map((name) => `${name} = ${varShown(node, name)}`).join(", ");
}

/** Klammertext der negativen eingesetzten Zahlen: „(−1)“, „(−2) und (−3)“ */
function negBrackets(node: EqChain): string {
  const list = Object.entries(evalVars(node)).filter(([, q]) => q.n < 0n).map(([name]) => `(${varShown(node, name)})`);
  return list.join(" und ");
}

type LineVerdict = { ok: true } | { ok: false; text: string; slip: boolean; tex?: string };

// ---------------------------------------------------------------------------
// Kopfrechnen in kleinen Schritten (Term ohne Variablen, nur Plus und Minus mit natürlichen Zahlen, z. B. 58 − 26)

/** Teil einer Summe/Differenz: Zahl mit Vorzeichen */
type Part = { plus: boolean; value: number };

/** Summe oder Differenz aus lauter Zahlen („58 − 20 + 6“) als Teile; null = andere Form (Klammer, Malnehmen, Variable …) */
function flatParts(node: TermNode): Part[] | null {
  const n = strip(node);
  if (n.type === "num") return [{ plus: true, value: n.value }];
  if (n.type !== "bin" || (n.op !== "+" && n.op !== "-") || n.right.type !== "num") return null;
  const left = flatParts(n.left);
  return left && [...left, { plus: n.op === "+", value: n.right.value }];
}

const signed = (parts: readonly Part[]) => parts.reduce((sum, part) => sum + (part.plus ? part.value : -part.value), 0);

/** Aufgabe dieser Art (zwei Zahlen mit Plus oder Minus, keine Variable)? Dann gibt es gezielte Meldungen für typische falsche Zeilen. */
function plainTask(node: EqChain): Part[] | null {
  if (Object.keys(node.eval?.vars ?? {}).length) return null;
  const term = termOf(node);
  const parts = term ? flatParts(term) : null;
  return parts && parts.length === 2 && parts.every((part) => Number.isInteger(part.value)) ? parts : null;
}

/** Schreibweise für den Vergleich: Klammern weg, Summanden und Faktoren (bei Plus und Mal) der Größe nach, alles andere genau */
function canon(node: TermNode): string {
  const n = strip(node);
  switch (n.type) {
    case "num": return String(n.value);
    case "var": return n.name;
    case "neg": return `-${canon(n.arg)}`;
    case "pow": return `pow(${canon(n.base)},${n.exp})`;
    case "sqrt": return `sqrt(${canon(n.arg)})`;
    case "bin": {
      if (n.op === "+" || n.op === "*") {
        const items: string[] = [];
        const walk = (x: TermNode) => { const y = strip(x); if (y.type === "bin" && y.op === n.op) { walk(y.left); walk(y.right); } else items.push(canon(y)); };
        walk(n);
        return `${n.op}(${items.sort().join(",")})`;
      }
      return `${n.op}(${canon(n.left)},${canon(n.right)})`;
    }
    default: return "?";
  }
}

/** Aufgabe „a · b“ oder „a : b“ aus zwei natürlichen Zahlen ohne Variable; sonst null */
function opTask(node: EqChain): { op: "*" | "/"; a: number; b: number } | null {
  if (Object.keys(node.eval?.vars ?? {}).length) return null;
  const term = termOf(node);
  const n = term && strip(term);
  if (!n || n.type !== "bin" || (n.op !== "*" && n.op !== "/")) return null;
  const l = strip(n.left), r = strip(n.right);
  if (l.type !== "num" || r.type !== "num" || !Number.isInteger(l.value) || !Number.isInteger(r.value) || l.value < 0 || r.value <= 0) return null;
  return { op: n.op, a: l.value, b: r.value };
}

type SumTerm = { plus: boolean; node: TermNode };

/** Summanden einer Summe/Differenz (Klammern aufgelöst, Vorzeichen mitgenommen) */
function sumTerms(node: TermNode): SumTerm[] {
  const n = strip(node);
  if (n.type !== "bin" || (n.op !== "+" && n.op !== "-")) return [{ plus: true, node: n }];
  const left = sumTerms(n.left), right = sumTerms(n.right).map((t) => (n.op === "+" ? t : { ...t, plus: !t.plus }));
  return [...left, ...right];
}

/** Teilrechnung der Zeile davor, deren Wert die neue Zeile ist (die neue Zeile ist nur eine Zahl oder genau diese Teilrechnung); sonst null */
function partOnly(reference: TermNode, line: TermNode, value: Rat): TermNode | null {
  const subs: TermNode[] = [];
  const walk = (n: TermNode, root: boolean) => {
    const m = strip(n);
    if (m.type === "bin") { if (!root) subs.push(m); walk(m.left, false); walk(m.right, false); }
    else if (m.type === "neg") walk(m.arg, false);
  };
  walk(reference, true);
  for (const sub of subs) {
    const v = evalExact(sub, {});
    if (v && ratEq(v, value) && (plainNumber(line) || same(line, sub))) return sub;
  }
  return null;
}

const termText = (node: TermNode): string => {
  const n = strip(node);
  return n.type === "num" ? String(n.value) : n.type === "bin" ? `${termText(n.left)} ${n.op === "*" ? "·" : n.op === "/" ? ":" : n.op === "-" ? "−" : n.op} ${termText(n.right)}` : "?";
};

/**
 * gezielte Meldung zu einer falschen Zeile der Aufgabe „a · b“ bzw. „a : b“, die als Summe oder Differenz zerlegt wurde
 * (3 · 20 + 7 statt 3 · 20 + 3 · 7; 60 : 3 + 27 statt 60 : 3 + 27 : 3); null = keine passende
 */
function opSlip(task: { op: "*" | "/"; a: number; b: number }, line: TermNode, want: Rat): string | null {
  const terms = sumTerms(line);
  if (terms.length < 2) return null;
  const values = terms.map((t) => evalExact(t.node, {}));
  if (values.some((v) => !v)) return null;
  const total = (vals: Rat[], flip = -1) => vals.reduce((acc, v, i) => ((terms[i].plus !== (i === flip)) ? add(acc, v) : sub(acc, v)), ZERO);
  // ein Rechenzeichen vertauscht
  for (let i = 1; i < terms.length; i++) {
    if (ratEq(total(values as Rat[], i), want)) return `Prüfe das Rechenzeichen vor ${termText(terms[i].node)}. Soll es dazukommen oder wegfallen?`;
  }
  const isNum = (n: TermNode): n is Extract<TermNode, { type: "num" }> => n.type === "num";
  const pair = (t: SumTerm) => { const n = strip(t.node); return n.type === "bin" && n.op === task.op && isNum(strip(n.left)) && isNum(strip(n.right)) ? [(strip(n.left) as { value: number }).value, (strip(n.right) as { value: number }).value] : null; };
  const pairs = terms.map(pair);
  if (task.op === "*") {
    // ein Teil nicht mitmultipliziert: 3 · 20 + 7
    if (terms.length === 2) {
      for (const [prodIdx, plainIdx] of [[0, 1], [1, 0]]) {
        const p = pairs[prodIdx], plain = strip(terms[plainIdx].node);
        if (!p || !isNum(plain)) continue;
        for (const x of p) {
          if (x !== task.a && x !== task.b) continue;
          const fixed = terms.map((_t, i) => (i === plainIdx ? mul(values[i] as Rat, rat(BigInt(x))) : (values[i] as Rat)));
          if (ratEq(total(fixed), want)) return `Auch die ${plain.value} muss mal ${x} gerechnet werden.`;
        }
      }
    }
    // alle Teile mit demselben Faktor, aber die Zahlen daneben ergeben nicht die andere Zahl: 3 · 20 + 3 · 6
    for (const x of [task.a, task.b]) {
      const others = pairs.map((p) => (p ? (p[0] === x ? p[1] : p[1] === x ? p[0] : null) : null));
      if (others.some((o) => o === null)) continue;
      const net = terms.reduce((sum, t, i) => sum + (t.plus ? 1 : -1) * (others[i] as number), 0);
      const other = x === task.a ? task.b : task.a;
      if (net !== other) return `Die Teile von ${other} ergeben zusammen ${net}. Sie müssen aber ${other} ergeben.`;
    }
    return null;
  }
  // geteilt: ein Teil nicht mitgeteilt: 60 : 3 + 27
  if (terms.length === 2) {
    for (const [quotIdx, plainIdx] of [[0, 1], [1, 0]]) {
      const p = pairs[quotIdx], plain = strip(terms[plainIdx].node);
      if (!p || p[1] !== task.b || !isNum(plain)) continue;
      const fixed = terms.map((_t, i) => (i === plainIdx ? div(values[i] as Rat, rat(BigInt(task.b))) : (values[i] as Rat)));
      if (ratEq(total(fixed), want)) return `Auch die ${plain.value} muss durch ${task.b} geteilt werden.`;
    }
  }
  // alle Teile durch dieselbe Zahl, aber die Teile ergeben nicht die Zahl der Aufgabe: 60 : 3 + 24 : 3
  if (pairs.every((p) => p && p[1] === task.b)) {
    const net = terms.reduce((sum, t, i) => sum + (t.plus ? 1 : -1) * (pairs[i] as number[])[0], 0);
    if (net !== task.a) return `Die Teile von ${task.a} ergeben zusammen ${net}. Sie müssen aber ${task.a} ergeben.`;
  }
  return null;
}

/** Zeile, die nur die Aufgabe abschreibt (Klammern, Reihenfolge bei Plus und Mal egal) */
function copiesTask(node: EqChain, line: TermNode): boolean {
  const candidates = [termOf(node), readLine(substText(node.start, node.eval?.vars ?? {}))];
  return candidates.some((task) => !!task && canon(line) === canon(task));
}

/** Zwischenzeilen: Rechnungen, die nicht schon die Aufgabe sind und keine einzelne Zahl (das Ergebnis) */
export function evalWorkLines(node: EqChain, lines: readonly string[]): number {
  return lines.filter((text) => {
    const parsed = readLine(text);
    return !!parsed && !plainNumber(parsed) && !copiesTask(node, parsed);
  }).length;
}

/** Fehlt noch eine Zwischenzeile vor dem Ergebnis? (eval.minLines) */
const missingLines = (node: EqChain, lines: readonly string[]) => Math.max(0, (node.eval?.minLines ?? 0) - evalWorkLines(node, lines));

const MISSING_LINE = "Schreibe zuerst einen Rechenschritt in eine eigene Zeile. Danach kommt das Ergebnis.";
const MISSING_LINES = (n: number) => `Schreibe zuerst ${n} Rechenschritte in eigene Zeilen. Danach kommt das Ergebnis.`;

/** gezielte Meldung zu einer falschen Zeile der Aufgabe „a − b“ bzw. „a + b“; null = keine passende */
function plainSlip(task: readonly Part[], parts: readonly Part[], atStart: boolean): string | null {
  const want = signed(task);
  // ein Rechenzeichen vertauscht (58 − 20 + 6 statt 58 − 20 − 6)
  for (let i = 1; i < parts.length; i++) {
    if (signed(parts.map((part, j) => (j === i ? { ...part, plus: !part.plus } : part))) === want) return `Prüfe das Rechenzeichen vor der ${parts[i].value}. Soll sie dazukommen oder wegfallen?`;
  }
  const [first, second] = task;
  if (parts[0].value === first.value && parts.length > 1) {
    // die Zahl am Anfang stimmt, aber unterm Strich kommt etwas anderes dazu oder weg als in der Aufgabe
    const rest = parts.slice(1);
    const net = signed(rest);
    if (net === 0) return null;
    const how = rest.length === 1 ? "Hier" : "Unterm Strich";
    const done = net < 0 ? `${how} ziehst du ${-net} ab.` : `${how} kommen ${net} dazu.`;
    return `${done} ${second.plus ? `In der Aufgabe kommen ${second.value} dazu.` : `In der Aufgabe werden ${second.value} abgezogen.`}`;
  }
  if (atStart && parts.length === 2 && parts[1].plus === second.plus) {
    // beide Zahlen der Aufgabe verändert, aber nicht passend (nur am Anfang, später geht es von der Zeile davor aus)
    return second.plus ? "Wenn eine Zahl größer wird, muss die andere um genauso viel kleiner werden." : "Bei minus bleibt der Wert nur gleich, wenn beide Zahlen um dasselbe größer oder kleiner werden.";
  }
  return null;
}

/** Term enthält ein negatives Vorzeichen (−3)? */
function hasNegative(node: TermNode): boolean {
  switch (node.type) {
    case "neg": return true;
    case "paren": return hasNegative(node.arg);
    case "pow": return hasNegative(node.base);
    case "sqrt": return hasNegative(node.arg);
    case "bin": return hasNegative(node.left) || hasNegative(node.right);
    default: return false;
  }
}

/** Zeile `text` als nächste Zeile prüfen (lines = bisherige Zeilen) */
export function evalLineVerdict(node: EqChain, lines: readonly string[], raw: string): LineVerdict {
  const text = cleanLine(raw);
  const bad = (message: string, slip = true, tex?: string): LineVerdict => ({ ok: false, text: message, slip, ...(tex ? { tex } : {}) });
  if (!text) return bad("Schreib die Zeile.", false);
  if (text.includes("=")) return bad("Lass das „=“ weg, es steht schon vor der Zeile. Schreib in die Zeile die ganze Rechnung weiter, nicht nur eine Teilrechnung.");
  const parsed = parseTerm(text);
  if (!parsed.ok) return bad(parsed.incomplete ? "Die Zeile ist noch nicht fertig." : "Diese Zeile kann ich nicht lesen.", false);
  const env = evalVars(node), want = evalValue(node), term = termOf(node);
  if (!want || !term) return bad("Diese Aufgabe kann ich nicht prüfen.", false);
  const first = lines.length === 0;
  // Buchstabe nicht ersetzt
  const letters = lettersOf(text);
  if (letters.length) {
    const left = letters.find((letter) => env[letter]);
    if (!left) return bad("Rechne nur mit Zahlen.");
    return bad(`Hier steht noch ein ${left}. Setze ${varShown(node, left)} dafür ein${env[left].n < 0n ? `, in Klammern: (${varShown(node, left)})` : ""}.`);
  }
  // negative Zahl ohne Klammer hinter einem Rechenzeichen („2 · −1“, „3 + −2“): beim Einsetzen immer in Klammern
  const brackets = negBrackets(node);
  const unary = /[*/+-]-/.test(normalizeTerm(text));
  // Zahlen ohne Variable und ohne negative Zahl (Klasse 5): keine Klammerpflicht, zwei Rechenzeichen hintereinander gibt es nicht
  const natural = !Object.keys(env).length && !hasNegative(term);
  if (natural && unary) return bad("Zwei Rechenzeichen stehen direkt hintereinander. Schreibe zwischen zwei Zahlen nur eines.", false);
  if (first && unary) return bad(`Setze die negative Zahl in Klammern${brackets ? ": " + brackets : ""}. Dann ist klar, dass das Minus zur Zahl gehört.`);
  const value = evalExact(parsed.node, {});
  if (!value) return bad(/\/\s*(0|\(0\))/.test(normalizeTerm(text)) ? "Durch 0 kann man nicht teilen." : "Diese Zeile kann ich nicht ausrechnen.", false);
  if (ratEq(value, want)) {
    if (!first && sameText(text, lines[lines.length - 1])) return bad("Das ist noch dieselbe Zeile. Rechne einen Schritt weiter.", false);
    // Ergebnis zu früh (eval.minLines): erst die Zwischenzeilen, kein Fehlversuch
    const missing = plainNumber(parsed.node) ? missingLines(node, lines) : 0;
    if (missing) return bad((node.eval?.minLines ?? 0) === 1 ? MISSING_LINE : MISSING_LINES(node.eval?.minLines ?? missing), false);
    return { ok: true };
  }
  // falscher Wert: gezielt melden. Referenz = die richtige Zeile davor bzw. (Zeile 1) der richtig eingesetzte Term
  const reference = first ? readLine(substText(node.start, node.eval?.vars ?? {})) : readLine(lines[lines.length - 1]);
  if (first) {
    // negative Zahl ohne Klammer eingesetzt (−1² statt (−1)², 2 · −1 gelesen als 2 − 1)
    const naive = readLine(substText(node.start, node.eval?.vars ?? {}, false));
    const naiveValue = naive ? evalExact(naive, {}) : null;
    if (naiveValue && ratEq(naiveValue, value) && brackets) return bad(`Setze die negative Zahl in Klammern: ${brackets}. Ohne Klammer gilt das Minus nicht für die ganze Zahl.`);
  }
  // nur ein Teil gerechnet („24“ oder „12 · 2“ statt „24 + 7 · 6“; Rückmeldung Kind 10.12.2026: „kann nicht in Schritten rechnen“)
  const part = reference ? partOnly(reference, parsed.node, value) : null;
  if (part) return bad(`In jede Zeile gehört die ganze Rechnung, nicht nur ein Teil. Ersetze ${termText(part)} durch ${numText(value)} und schreib den Rest der Zeile davor ab.`, false);
  // die kleinste geänderte Stelle genau benennen
  const local = reference ? localFeedback(reference, parsed.node, first, isDecimal(node)) : null;
  if (local) return bad(local.text, true, local.tex);
  // Kopfrechnen ohne Variable: typische Fehler der Zerlegung (Rechenzeichen, zu wenig oder zu viel abgezogen)
  const task = plainTask(node), flat = flatParts(parsed.node), times = opTask(node);
  const special = task && flat ? plainSlip(task, flat, evalWorkLines(node, lines) === 0) : times ? opSlip(times, parsed.node, want) : null;
  if (special) return bad(special);
  const right = reference ? evalExact(reference, {}) : null;
  const hit = reference && right ? SLIPS.find((slip) => { const q = evalExact(reference, {}, slip); return q && !ratEq(q, right) && ratEq(q, value); }) : undefined;
  const sign = ratEq(value, neg(want)) && !isZero(want) ? "Das Vorzeichen stimmt nicht." : "";
  const detail = hit ? SLIP_TEXT[hit] : sign;
  const withVars = Object.keys(env).length > 0;
  if (first) {
    const head = hit ? "Das stimmt noch nicht." : withVars ? `Das passt nicht zum Term für ${varsDesc(node)}.` : "Diese Zeile hat einen anderen Wert als die Aufgabe.";
    return bad(`${head} ${detail || (withVars ? "Prüfe die eingesetzten Zahlen und jede Rechnung." : natural ? "Prüfe jede Zahl und jedes Rechenzeichen." : "Prüfe jede Rechnung.")}`.trim());
  }
  if (natural && (task || times)) return bad(`Diese Zeile hat nicht denselben Wert wie die Zeile davor. Rechne nur einen kleinen Schritt weiter und prüfe die Zahlen. ${detail}`.trim());
  return bad(`Von der Zeile davor zu dieser stimmt etwas nicht. Mach kleinere Schritte: rechne immer nur eine Klammer oder ein Produkt aus. ${detail}`.trim());
}

// ---------------------------------------------------------------------------
// Geänderte Stelle finden: alte und neue Zeile als Bäume von der Wurzel aus vergleichen

const strip = (node: TermNode): TermNode => (node.type === "paren" ? strip(node.arg) : node);
const isLeaf = (node: TermNode) => node.type === "num" || node.type === "var";

/** gleich gebaut (Klammern zählen nicht, Zahlen nach Wert) */
function same(a0: TermNode, b0: TermNode): boolean {
  const a = strip(a0), b = strip(b0);
  if (a.type !== b.type) return false;
  switch (a.type) {
    case "num": return b.type === "num" && Math.abs(a.value - b.value) < 1e-12;
    case "var": return b.type === "var" && a.name === b.name;
    case "neg": return b.type === "neg" && same(a.arg, b.arg);
    case "pow": return b.type === "pow" && a.exp === b.exp && same(a.base, b.base);
    case "sqrt": return b.type === "sqrt" && same(a.arg, b.arg);
    case "bin": return b.type === "bin" && a.op === b.op && same(a.left, b.left) && same(a.right, b.right);
    default: return false;
  }
}

/** kleinstes Paar (alt, neu), das sich unterscheidet: nur hinabsteigen, wenn genau ein Teil anders ist (und es nicht nur zwei Zahlen sind) */
function changedPair(a0: TermNode, b0: TermNode): [TermNode, TermNode] {
  const a = strip(a0), b = strip(b0);
  const into = (x: TermNode, y: TermNode): [TermNode, TermNode] => (isLeaf(strip(x)) && isLeaf(strip(y)) ? [a, b] : changedPair(x, y));
  if (a.type === "bin" && b.type === "bin" && a.op === b.op) {
    const left = !same(a.left, b.left), right = !same(a.right, b.right);
    if (left !== right) return left ? into(a.left, b.left) : into(a.right, b.right);
  } else if (a.type === "neg" && b.type === "neg") return into(a.arg, b.arg);
  else if (a.type === "pow" && b.type === "pow" && a.exp === b.exp) return into(a.base, b.base);
  return [a, b];
}

/** TeX eines Zahlenterms; mark = diese (geklammerfreie) Stelle in Koralle (\err) */
function texOf(node: TermNode, mark?: TermNode): string {
  const wrap = (s: string) => (node === mark ? `\\err{${s}}` : s);
  switch (node.type) {
    case "num": return wrap(String(node.value).replace(".", "{,}"));
    case "var": return wrap(`{${node.name}}`);
    case "neg": return wrap("-" + texOf(node.arg, mark));
    case "paren": return `(${texOf(node.arg, mark)})`;
    case "sqrt": return wrap(`\\sqrt{${texOf(strip(node.arg), mark)}}`);
    case "pow": return wrap(`${texOf(node.base, mark)}^{${node.exp}}`);
    case "bin": {
      const l = texOf(node.left, mark), r = texOf(node.right, mark);
      if (node.op === "/" && strip(node.left).type !== "bin" && strip(node.right).type === "num") return wrap(`\\frac{${texOf(strip(node.left), mark)}}{${texOf(strip(node.right), mark)}}`);
      const op = node.op === "+" ? "+" : node.op === "-" ? "-" : node.op === "*" ? "\\cdot " : ":";
      return wrap(node.op === "*" && node.implicit ? l + r : `${l}${op}${r}`);
    }
    default: return "?";
  }
}
const formula = (node: TermNode) => `$${texOf(node)}$`;
const numFormula = (q: Rat, decimals: boolean) => {
  const shown = numShow(q, decimals);
  const sign = shown.startsWith("−") ? "-" : "";
  const body = shown.replace("−", "");
  return `$${sign}${/\//.test(body) ? `\\frac{${body.split("/")[0]}}{${body.split("/")[1]}}` : body.replace(",", "{,}")}$`;
};

/**
 * Rückmeldung zur kleinsten geänderten Stelle („Aus 4 − 1 hast du 5 gemacht. 4 − 1 ist aber 3.“), mit der Regel, wenn sie dort
 * passt, und der Zeile mit der Stelle in Koralle. null = keine einzelne Stelle (mehrere Änderungen auf einmal).
 * strict (Zeile 1): nur Stellen unterhalb der Wurzel, sonst würde die Rückmeldung das Ergebnis verraten.
 */
function localFeedback(reference: TermNode, line: TermNode, strict: boolean, decimals: boolean): { text: string; tex: string } | null {
  const [oldPart, newPart] = changedPair(reference, line);
  const wholeRoot = oldPart === strip(reference);
  const number = plainNumber(newPart);
  if (wholeRoot && (strict || !number)) return null;
  const oldValue = evalExact(oldPart, {}), newValue = evalExact(newPart, {});
  if (!oldValue || !newValue || ratEq(oldValue, newValue)) return null;
  const tex = texOf(strip(line), newPart);
  const slip = SLIPS.find((candidate) => { const q = evalExact(oldPart, {}, candidate); return q && !ratEq(q, oldValue) && ratEq(q, newValue); });
  const rule = slip ? SLIP_TEXT[slip] : ratEq(newValue, neg(oldValue)) ? "Das Vorzeichen stimmt nicht." : "";
  const head = plainNumber(oldPart)
    ? `Hier muss ${formula(oldPart)} stehen, nicht ${formula(newPart)}.`
    : number
      ? `Aus ${formula(oldPart)} hast du ${formula(newPart)} gemacht. ${formula(oldPart)} ist aber ${numFormula(oldValue, decimals)}.`
      : `Aus ${formula(oldPart)} hast du ${formula(newPart)} gemacht. Das hat einen anderen Wert: ${formula(oldPart)} ist ${numFormula(oldValue, decimals)}, ${formula(newPart)} ist ${numFormula(newValue, decimals)}.`;
  return { text: `${head} ${rule}`.trim(), tex };
}

const noted = (input: ChainInput, text: string, tone: ChainNote["tone"] = "error", tex?: string): ChainInput => ({ ...input, field: "line", note: { tone, text, ...(tex ? { tex } : {}) } });

export const evalEmptyInput = (): ChainInput => ({ kind: "eqchain", steps: [], op: "", line: "", field: "line", note: null, slips: 0 });

const linesOf = (steps: readonly ChainStep[]): string[] => steps.map((s) => s.line ?? "").filter(Boolean);

/** Ist die Kette am Ziel? (letzte Zeile ist eine einzelne Zahl) */
export function evalFinished(input: ChainInput): boolean {
  const last = linesOf(input.steps).pop();
  const parsed = last ? readLine(last) : null;
  return !!parsed && plainNumber(parsed);
}

/** Zeile eintragen (Enter, „Zeile eintragen“): geprüft, falsche Zeilen kommen nicht in die Kette und zählen als Fehlversuch */
export function evalSubmit(node: EqChain, input: ChainInput): ChainInput {
  if (evalFinished(input)) return noted(input, "Fertig: Es steht nur noch eine Zahl da. Prüfe jetzt.", "remark");
  if (!input.line.trim()) return noted(input, "Schreib die Zeile.", "remark");
  const verdict = evalLineVerdict(node, linesOf(input.steps), input.line);
  if (!verdict.ok) return { ...noted(input, verdict.text, "error", verdict.tex), slips: (input.slips ?? 0) + (verdict.slip ? 1 : 0) };
  const line = cleanLine(input.line);
  const parsed = readLine(line)!;
  // Bruch, der sich noch kürzen lässt: Zeile steht, aber die Kette ist noch nicht fertig
  const open = !plainNumber(parsed) && /^\(?-?\d+\)?\/\(?-?\d+\)?$/.test(normalizeTerm(line)) ? (line.includes(":") ? "Rechne die Aufgabe noch aus." : "Der Bruch lässt sich noch kürzen.") : null;
  return { ...input, steps: [...input.steps, { op: "", line }], op: "", line: "", field: "line", note: open ? { tone: "remark", text: open } : null };
}

/** letzte Zeile zurücknehmen und zum Verbessern wieder ins Feld */
export function evalUndo(input: ChainInput): ChainInput {
  const last = input.steps[input.steps.length - 1];
  if (!last) return input;
  return { ...input, steps: input.steps.slice(0, -1), op: "", line: last.line ?? "", field: "line", note: null };
}

/** Bewertung beim „Prüfen“ */
export function evalCheck(node: EqChain, input: ChainInput): GapVerdict {
  if (input.steps.length === 0) return { status: "empty" };
  if (!evalFinished(input)) return { status: "error", message: "Noch nicht fertig: In der letzten Zeile steht noch eine Rechnung.", next: "Rechne weiter, bis nur noch eine Zahl dasteht.", code: "kette.unfertig", tag: "nicht fertig" };
  if (missingLines(node, linesOf(input.steps))) return { status: "error", message: "Es fehlen noch Rechenschritte. Schreibe sie in eigene Zeilen, bevor das Ergebnis kommt.", next: "Rechne in kleinen Schritten und schreibe jeden Schritt in eine neue Zeile.", code: "kette.unfertig", tag: "Rechenschritt fehlt" };
  const last = readLine(linesOf(input.steps).pop()!);
  const want = evalValue(node);
  const value = last ? evalExact(last, {}) : null;
  return want && value && ratEq(want, value) ? { status: "ok" } : { status: "error", code: "kette.loesung" };
}

/** Musterlösung: die Zeilen aus dem Generator, sonst Einsetzen und Ergebnis */
export function evalSolution(node: EqChain): ChainStep[] {
  const value = evalValue(node);
  const lines = node.eval?.solution?.length ? node.eval.solution : [substText(node.start, node.eval?.vars ?? {}), value ? numShow(value, isDecimal(node)) : "?"];
  return lines.map((line) => ({ op: "", line }));
}

/** Zeile für die Anzeige: „(-1)+2·(-1)-3“ → „(−1) + 2 · (−1) − 3“ */
export const displayLine = (line: string) => formatTerm(line.replace(/^=\s*/, "").replace(/−/g, "-"));

/** Zeilen als Text (MCP, Aufgaben-Dump, Protokoll) */
export function evalPlain(steps: readonly ChainStep[]): string[] {
  return linesOf(steps).map(displayLine);
}

/** Ergebnis als Text */
export function evalAnswerText(node: EqChain): string {
  const value = evalValue(node);
  return value ? numShow(value, isDecimal(node)) : "?";
}

/** Zeilen als ausgerichtete Formel: erste Zeile für sich, die weiteren mit „=“ davor */
export function evalTex(lines: readonly string[], toTex: (text: string) => string): string {
  return `\\begin{aligned}${lines.map((line, i) => `${i === 0 ? "" : "=\\;"} & ${toTex(displayLine(line))}`).join(" \\\\ ")}\\end{aligned}`;
}

/** Formprüfung des Knotens (Selbsttest): Term lesbar, jede Variable hat eine Zahl, Musterzeilen haben den Wert und enden bei einer Zahl; null = in Ordnung */
export function evalProblem(node: EqChain): string | null {
  const term = termOf(node);
  if (!term) return `Term „${node.start}“ nicht lesbar`;
  const env = evalVars(node), letters = lettersOf(node.start);
  for (const letter of letters) if (!env[letter]) return `Variable ${letter} hat keine Zahl in eval.vars`;
  for (const name of Object.keys(node.eval?.vars ?? {})) if (!letters.includes(name)) return `eval.vars nennt ${name}, im Term kommt es nicht vor`;
  const want = evalValue(node);
  if (!want) return "Wert des Terms nicht berechenbar";
  const lines = evalSolution(node).map((s) => s.line ?? "");
  let last: TermNode | null = null;
  for (const line of lines) {
    last = readLine(line);
    const value = last ? evalExact(last, {}) : null;
    if (!last || lettersOf(line).length || !value || !ratEq(value, want)) return `Musterzeile „${line}“ hat nicht den Wert ${numText(want)}`;
  }
  if (!last || !plainNumber(last)) return "Musterlösung endet nicht bei einer Zahl";
  const need = node.eval?.minLines;
  if (need !== undefined && (!Number.isInteger(need) || need < 0)) return "eval.minLines muss eine ganze Zahl ab 0 sein";
  return missingLines(node, lines) ? `Musterlösung hat weniger als ${need} Zwischenzeilen (eval.minLines)` : null;
}

/** Tasten, die das Tastenfeld der Kette zusätzlich braucht: Wurzel, Hochzahl (mehr als ²) */
export function evalKeys(node: EqChain): { roots: boolean; powers: boolean; fraction: boolean; square: boolean } {
  const all = [node.start, ...(node.eval?.solution ?? [])].join(" ");
  // Nur natürliche Zahlen (Ziffern, + − · : und Klammern, keine Variable): weder Bruch noch Hochzahl noch Quadrat auf dem Tastenfeld
  const natural = !Object.keys(node.eval?.vars ?? {}).length && /^[\d\s+\-−·*:()]+$/.test(all) && !/[(]\s*[-−]/.test(all);
  return { roots: /√|sqrt/.test(all), powers: /\^|[⁰¹³⁴⁵⁶⁷⁸⁹⁻]/.test(all), fraction: !natural, square: !natural };
}
