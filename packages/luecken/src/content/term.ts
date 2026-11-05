// Terme: Einlesen (robust: implizites Mal „3x“, „2(x+1)“, Unicode-Minus, · : ² ³), Auswerten, Gleichwertigkeit
// durch Einsetzen mehrerer Zahlen und einfache Formprüfung („ausmultipliziert“, „zusammengefasst“).
// Eingabe-Text (wie getippt): Ziffern, Komma, Kleinbuchstaben, + - · : / ( ) ² ³ – Anzeige mit „−“ und Abständen.

export type TermNode =
  | { type: "num"; value: number }
  | { type: "var"; name: string }
  | { type: "neg"; arg: TermNode }
  | { type: "bin"; op: "+" | "-" | "*" | "/"; left: TermNode; right: TermNode; implicit?: boolean }
  | { type: "pow"; base: TermNode; exp: number }
  | { type: "paren"; arg: TermNode }
  /** Quadratwurzel √(…) bzw. √a (Formeln wie c = √(a² + b²)) */
  | { type: "sqrt"; arg: TermNode }
  /** sin(…), cos(…) (Bogenmaß), ln(…) (nur mit Option ln; Argument ≤ 0 → NaN) */
  | { type: "fn"; name: "sin" | "cos" | "ln"; arg: TermNode }
  /** Konstanten π und (nur mit Option exp) e */
  | { type: "const"; name: "pi" | "e" }
  /** e^(…) mit Term als Exponent (nur mit Option exp) */
  | { type: "exp"; arg: TermNode }
  /** allgemeine Potenz mit Term als Exponent, z. B. 2^(x+1) (nur mit Option exp) */
  | { type: "tpow"; base: TermNode; exp: TermNode };

export type TermParse = { ok: true; node: TermNode } | { ok: false; incomplete: boolean };

/** Optionen des Einlesens: exp = „e“ ist die Eulersche Zahl (Potenzen mit Term-Exponent), ln = „ln(…)“ */
export interface TermOpts { exp?: boolean; ln?: boolean }

type Token = { kind: "num"; value: number } | { kind: "var"; name: string } | { kind: "pi" } | { kind: "e" } | { kind: "fn"; name: "sin" | "cos" | "ln" | "exp" } | { kind: "op"; op: string } | { kind: "open" } | { kind: "close" };

/** Vereinheitlicht Schreibweisen: · × * → *, : ÷ → /, − – → -, ² ³ → ^2 ^3, Komma → Punkt, ohne Leerzeichen. */
export function normalizeTerm(text: string): string {
  return text
    .replace(/[\s   ]/g, "")
    .replace(/[·×*⋅]/g, "*")
    .replace(/[:÷]/g, "/")
    .replace(/[−–]/g, "-")
    // normale Ziffer direkt hinter einem hochgestellten Exponenten (x²3) ist unklar → nicht lesbar
    .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹])(?=\d)/g, "$1#")
    // hochgestellte Exponenten (auch mehrstellig und negativ): a¹² → a^12, a⁻² → a^-2
    .replace(/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (sup) => "^" + [...sup].map((ch) => (ch === "⁻" ? "-" : String(SUPERSCRIPT_DIGITS.indexOf(ch)))).join(""))
    .replace(/½/g, "(1/2)").replace(/⅓/g, "(1/3)").replace(/⅔/g, "(2/3)").replace(/¼/g, "(1/4)").replace(/¾/g, "(3/4)")
    .replace(/,/g, ".");
}

/** hochgestellte Ziffern 0–9 (Exponenten-Taste im Term-Feld) */
export const SUPERSCRIPT_DIGITS = "⁰¹²³⁴⁵⁶⁷⁸⁹";

function tokenize(text: string, opts: TermOpts = {}): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (/\d|\./.test(ch)) {
      const match = /^\d*\.?\d*/.exec(text.slice(i))![0];
      if (match === "." || (match.match(/\./g) ?? []).length > 1) return null;
      tokens.push({ kind: "num", value: Number(match.endsWith(".") ? match.slice(0, -1) : match) });
      if (match.endsWith(".")) tokens.push({ kind: "op", op: "dangling" });
      i += match.length;
    } else if (ch === "π") {
      tokens.push({ kind: "pi" });
      i++;
    } else if (/^sqrt\(/.test(text.slice(i))) {
      // Tastatur-Schreibweise: sqrt(…) = √(…)
      tokens.push({ kind: "op", op: "√" });
      i += 4;
    } else if (/^pi/.test(text.slice(i))) {
      // „pi“ = π (nie still als Produkt p · i lesen)
      tokens.push({ kind: "pi" });
      i += 2;
    } else if (/^exp\(/.test(text.slice(i))) {
      // exp(…) = e^(…) – die e-Funktion, auch ohne Option exp eindeutig
      tokens.push({ kind: "fn", name: "exp" });
      i += 3;
    } else if (/^(sin|cos)\(/.test(text.slice(i))) {
      tokens.push({ kind: "fn", name: text.slice(i, i + 3) as "sin" | "cos" });
      i += 3;
    } else if (opts.ln && /^ln\(/.test(text.slice(i))) {
      tokens.push({ kind: "fn", name: "ln" });
      i += 2;
    } else if (/^(sin|cos|tan|cot|log|sqrt)/.test(text.slice(i)) || (opts.ln && /^ln/.test(text.slice(i))) || (opts.exp && /^exp/.test(text.slice(i)))) {
      // Funktionsnamen nie still als Produkt einzelner Buchstaben lesen (sin ohne Klammer, nicht unterstützte Funktionen)
      return null;
    } else if (opts.exp && ch === "e") {
      tokens.push({ kind: "e" });
      i++;
    } else if (/[a-zA-Z]/.test(ch)) {
      // Variablen: Klein- und Großbuchstaben (Formeln wie U = 2a + 2b, A = a · b) – a und A sind verschiedene Variablen
      tokens.push({ kind: "var", name: ch });
      i++;
    } else if (ch === "√") {
      tokens.push({ kind: "op", op: "√" });
      i++;
    } else if ("+-*/^".includes(ch)) {
      tokens.push({ kind: "op", op: ch });
      i++;
    } else if (ch === "(") { tokens.push({ kind: "open" }); i++; }
    else if (ch === ")") { tokens.push({ kind: "close" }); i++; }
    else return null;
  }
  return tokens;
}

class Incomplete extends Error {}
class Invalid extends Error {}

/** Liest einen Term. incomplete = hört mitten drin auf (offene Klammer, Rechenzeichen am Ende). */
export function parseTerm(text: string, opts: TermOpts = {}): TermParse {
  const tokens = tokenize(normalizeTerm(text), opts);
  if (!tokens || tokens.length === 0) return { ok: false, incomplete: !!tokens };
  if (tokens.some((token) => token.kind === "op" && token.op === "dangling")) return { ok: false, incomplete: true };
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => {
    const token = tokens[pos++];
    if (!token) throw new Incomplete();
    return token;
  };

  const expr = (): TermNode => {
    let left = product();
    for (;;) {
      const token = peek();
      if (token?.kind === "op" && (token.op === "+" || token.op === "-")) {
        pos++;
        left = { type: "bin", op: token.op, left, right: product() };
      } else return left;
    }
  };
  const product = (): TermNode => {
    let left = unary();
    for (;;) {
      const token = peek();
      if (token?.kind === "op" && (token.op === "*" || token.op === "/")) {
        pos++;
        left = { type: "bin", op: token.op, left, right: unary() };
      } else if (token && (token.kind === "num" || token.kind === "var" || token.kind === "open" || token.kind === "pi" || token.kind === "e" || token.kind === "fn" || (token.kind === "op" && token.op === "√"))) {
        // implizites Mal: 3x, 2(x+1), (x+1)(x-1), xy, (x+1)2, 2√x, 2π, 3sin(x) – aber keine Zahl direkt hinter einer Variablen („x2“ ist unklar)
        const before = tokens[pos - 1];
        if (token.kind === "num" && (before?.kind === "var" || before?.kind === "pi" || before?.kind === "e")) throw new Invalid();
        left = { type: "bin", op: "*", left, right: power(), implicit: true };
      } else return left;
    }
  };
  const unary = (): TermNode => {
    const token = peek();
    if (token?.kind === "op" && token.op === "-") { pos++; return { type: "neg", arg: unary() }; }
    if (token?.kind === "op" && token.op === "+") { pos++; return unary(); }
    return power();
  };
  /** Exponent als Term (nur mit Option exp): „(…)“ in Klammern oder ein einzelnes Atom (x, 2, sin(x)), auch mit Minus davor */
  const termExponent = (): TermNode => {
    if (peek()?.kind === "open") {
      pos++;
      if (peek()?.kind === "close") throw new Invalid();
      const arg = expr();
      if (next().kind !== "close") throw new Invalid();
      return arg;
    }
    if (peek()?.kind === "op" && (peek() as { op: string }).op === "-") { pos++; return { type: "neg", arg: atom() }; }
    return atom();
  };
  const power = (): TermNode => {
    let base = atom();
    const token = peek();
    if (token?.kind === "op" && token.op === "^") {
      pos++;
      if (opts.exp && base.type === "const" && base.name === "e") {
        base = { type: "exp", arg: termExponent() };
        // (e^(−x))² schreibt man mit Hochzahl-Taste: e^(−x)² – Hochzahl hinter der Klammer gehört zur ganzen Potenz
        while (peek()?.kind === "op" && (peek() as { op: string }).op === "^") {
          pos++;
          const exp = next();
          if (exp.kind !== "num" || !Number.isInteger(exp.value) || exp.value > 99) throw new Invalid();
          base = { type: "pow", base, exp: exp.value };
        }
        return base;
      }
      // Exponent: ganze Zahl bis 99, auch negativ (a^-2)
      if (peek()?.kind === "open") {
        // Exponent in Klammern (Hardware-Tastatur): x^(-4), x^(1/2), x^(0,5), x^(-0,5)
        const save = pos;
        pos++;
        let psign = 1;
        if (peek()?.kind === "op" && (peek() as { op: string }).op === "-") { pos++; psign = -1; }
        const numer = next();
        if (numer.kind !== "num") {
          if (opts.exp) { pos = save; return { type: "tpow", base, exp: termExponent() }; }
          throw new Invalid();
        }
        let value = numer.value;
        const slash = peek();
        if (slash?.kind === "op" && slash.op === "/") {
          pos++;
          const denom = next();
          if (denom.kind !== "num" || denom.value === 0) throw new Invalid();
          value = value / denom.value;
        }
        if (peek()?.kind !== "close") {
          if (opts.exp) { pos = save; return { type: "tpow", base, exp: termExponent() }; }
          throw new Invalid();
        }
        next();
        if (Math.abs(value) > 99) throw new Invalid();
        return { type: "pow", base, exp: psign * value };
      }
      // allgemeine Potenz mit Term-Exponent ohne Klammer (2^x, 2^-x): nur mit Option exp
      const save = pos;
      let sign = 1;
      const first = peek();
      if (first?.kind === "op" && first.op === "-") { pos++; sign = -1; }
      const exp = next();
      if (exp.kind !== "num" && opts.exp) { pos = save; return { type: "tpow", base, exp: termExponent() }; }
      if (exp.kind !== "num" || !Number.isInteger(exp.value) || exp.value > 99) throw new Invalid();
      return { type: "pow", base, exp: sign * exp.value };
    }
    return base;
  };
  const atom = (): TermNode => {
    const token = next();
    // √(…) oder √a, √9
    if (token.kind === "op" && token.op === "√") return { type: "sqrt", arg: atom() };
    if (token.kind === "num") return { type: "num", value: token.value };
    if (token.kind === "var") return { type: "var", name: token.name };
    if (token.kind === "pi") return { type: "const", name: "pi" };
    if (token.kind === "e") return { type: "const", name: "e" };
    if (token.kind === "fn") {
      if (next().kind !== "open") throw new Invalid();
      if (peek()?.kind === "close") throw new Invalid();
      const arg = expr();
      if (next().kind !== "close") throw new Invalid();
      return token.name === "exp" ? { type: "exp", arg } : { type: "fn", name: token.name, arg };
    }
    if (token.kind === "open") {
      if (peek()?.kind === "close") throw new Invalid();
      const arg = expr();
      const close = next();
      if (close.kind !== "close") throw new Invalid();
      return { type: "paren", arg };
    }
    throw new Invalid();
  };

  try {
    const node = expr();
    if (pos < tokens.length) return { ok: false, incomplete: false };
    return { ok: true, node };
  } catch (error) {
    if (error instanceof Incomplete) return { ok: false, incomplete: true };
    return { ok: false, incomplete: false };
  }
}

export function evaluateTerm(node: TermNode, env: Readonly<Record<string, number>>): number {
  switch (node.type) {
    case "num": return node.value;
    case "var": return env[node.name] ?? NaN;
    case "neg": return -evaluateTerm(node.arg, env);
    case "paren": return evaluateTerm(node.arg, env);
    case "pow": return evaluateTerm(node.base, env) ** node.exp;
    case "sqrt": return Math.sqrt(evaluateTerm(node.arg, env));
    case "fn": { const v = evaluateTerm(node.arg, env); return node.name === "sin" ? Math.sin(v) : node.name === "cos" ? Math.cos(v) : v > 0 ? Math.log(v) : NaN; }
    case "exp": return Math.exp(evaluateTerm(node.arg, env));
    case "tpow": return evaluateTerm(node.base, env) ** evaluateTerm(node.exp, env);
    case "const": return node.name === "e" ? Math.E : Math.PI;
    case "bin": {
      const a = evaluateTerm(node.left, env);
      const b = evaluateTerm(node.right, env);
      switch (node.op) {
        case "+": return a + b;
        case "-": return a - b;
        case "*": return a * b;
        case "/": return a / b;
      }
    }
  }
}

export function termVariables(node: TermNode, out = new Set<string>()): Set<string> {
  switch (node.type) {
    case "var": out.add(node.name); break;
    case "neg": case "paren": termVariables(node.arg, out); break;
    case "pow": termVariables(node.base, out); break;
    case "sqrt": case "fn": case "exp": termVariables(node.arg, out); break;
    case "tpow": termVariables(node.base, out); termVariables(node.exp, out); break;
    case "bin": termVariables(node.left, out); termVariables(node.right, out); break;
    case "num": case "const": break;
  }
  return out;
}

/** feste „krumme“ Einsetzwerte – so fallen zufällige Gleichheiten praktisch nie auf */
const SAMPLES = [0.7, -1.3, 2.9, -3.7, 1.9, 5.3, -0.45, 3.35];
/**
 * Ersatzwerte, falls an weniger als 3 der SAMPLES beide Terme definiert sind (Definitionsbereich: √(x − 4), ln(x − 6),
 * 1/√(9 − x²)): größere und kleinere Zahlen beiderseits. Nur dann benutzt – sonst bleibt die Prüfung wie bisher.
 */
const EXTRA_SAMPLES = [6.15, 7.35, 9.45, 12.85, 17.3, 25.7, 41.3, 0.23, 0.137, -6.15, -9.45, -17.3, -25.7, -0.23, 1.15, -2.35];

/** Wertesätze für die Variablen: erst die 8 Standard-Sätze, danach (nur bei Bedarf) die Ersatzwerte */
function* sampleEnvs(vars: readonly string[]): Generator<{ env: Record<string, number>; extra: boolean }> {
  for (const [list, extra] of [[SAMPLES, false], [EXTRA_SAMPLES, true]] as const) {
    for (let s = 0; s < list.length; s++) {
      const env: Record<string, number> = {};
      vars.forEach((name, index) => { env[name] = list[(s + index * 3) % list.length] + index * 0.17; });
      yield { env, extra };
    }
  }
}

/** Gleichwertig? Einsetzen von 8 Wertesätzen (je Variable verschoben), Division durch 0 wird übersprungen. */
export function equivalentTerms(a: TermNode, b: TermNode): boolean {
  const vars = [...new Set([...termVariables(a), ...termVariables(b)])].sort();
  let compared = 0;
  for (const { env, extra } of sampleEnvs(vars)) {
    if (extra && compared >= 3) break;
    const x = evaluateTerm(a, env);
    const y = evaluateTerm(b, env);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    compared++;
    if (Math.abs(x - y) > 1e-7 * Math.max(1, Math.abs(x), Math.abs(y))) return false;
  }
  return compared >= 3;
}

/**
 * Gleichwertig bis auf eine additive Konstante (Stammfunktionen)? Die Differenz a − b ist an allen Stichprobenstellen gleich.
 * (Terme mit zwei oder mehr Variablen: Differenz an allen Wertesätzen gleich.)
 */
export function equivalentUpToConstant(a: TermNode, b: TermNode): boolean {
  const vars = [...new Set([...termVariables(a), ...termVariables(b)])].sort();
  let first: number | null = null;
  let compared = 0;
  for (const { env, extra } of sampleEnvs(vars)) {
    if (extra && compared >= 3) break;
    const x = evaluateTerm(a, env);
    const y = evaluateTerm(b, env);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const diff = x - y;
    const scale = Math.max(1, Math.abs(x), Math.abs(y));
    if (first === null) first = diff;
    else if (Math.abs(diff - first) > 1e-7 * scale) return false;
    compared++;
  }
  return compared >= 3;
}

/** „+C“ / „+c“ am Ende (Stammfunktion bis auf Konstante) abschneiden; sonst der Text unverändert */
export function stripConstant(text: string): string {
  return text.replace(/\s*[+＋]\s*[Cc]\s*$/, "");
}

// ---------------------------------------------------------------------------
// Form

/** Klammern, die mehr als eine (ggf. negative) Zahl oder Variable enthalten – „(−3)“ zählt nicht */
export function hasRealParens(node: TermNode): boolean {
  switch (node.type) {
    case "paren": {
      // Klammer um ein einzelnes Glied („(−3)“, „(−4u²)“, „6x + (−3x²)“) ist keine echte Klammer
      if (summands(node.arg).length === 1 && monomial(node.arg)) return false;
      return true;
    }
    case "neg": return hasRealParens(node.arg);
    case "pow": return hasRealParens(node.base);
    case "bin": {
      // Zähler und Nenner eines Bruchs stehen in Klammern „(Zähler)/(Nenner)“ (Bruch-Taste): das sind keine echten Klammern
      const bare = (n: TermNode) => (node.op === "/" && n.type === "paren" ? n.arg : n);
      return hasRealParens(bare(node.left)) || hasRealParens(bare(node.right));
    }
    default: return false;
  }
}

/** Summanden der obersten Ebene (Vorzeichen egal) */
export function summands(node: TermNode): TermNode[] {
  if (node.type === "bin" && (node.op === "+" || node.op === "-")) return [...summands(node.left), ...summands(node.right)];
  return [node];
}

/** Ein Summand als Monom: Anzahl Zahlfaktoren und Variablen-Exponenten; null = kein einfaches Produkt */
function monomial(node: TermNode): { numbers: number; powers: Map<string, number>; repeated: boolean; num: number[]; den: number[] } | null {
  // Zahlfaktoren im Zähler (num) und im Nenner (den) getrennt: „2x/3“, „2/9uv²“, „−2/3xy“ sind je EIN Bruch-Koeffizient
  const result = { numbers: 0, powers: new Map<string, number>(), repeated: false, num: [] as number[], den: [] as number[] };
  let sign = 1;
  const number = (value: number, divide: boolean) => { (divide ? result.den : result.num).push(value); };
  const walk = (n: TermNode, divide: boolean): boolean => {
    switch (n.type) {
      case "sqrt": case "fn": case "exp": case "tpow": return false;
      case "const":
        if (divide) return false;
        result.powers.set(n.name === "e" ? "e" : "π", (result.powers.get(n.name === "e" ? "e" : "π") ?? 0) + 1);
        return true;
      case "num": number(n.value, divide); return true;
      case "var":
        if (divide) return false;
        if (result.powers.has(n.name)) result.repeated = true;
        result.powers.set(n.name, (result.powers.get(n.name) ?? 0) + 1);
        return true;
      case "pow":
        if (n.base.type === "var" && !divide) {
          if (result.powers.has(n.base.name)) result.repeated = true;
          result.powers.set(n.base.name, (result.powers.get(n.base.name) ?? 0) + n.exp);
          return true;
        }
        if (n.base.type === "num") { number(n.base.value ** n.exp, divide); return true; }
        return false;
      case "neg": sign = -sign; return walk(n.arg, divide);
      // Klammer um ein einzelnes Glied (−4u²) zählt wie das Glied selbst; Summen in Klammern sind kein Monom
      case "paren": return summands(n.arg).length === 1 ? walk(n.arg, divide) : false;
      case "bin":
        if (n.op === "*") return walk(n.left, divide) && walk(n.right, divide);
        if (n.op === "/") return walk(n.left, divide) && walk(n.right, !divide);
        return false;
    }
  };
  if (!walk(node, false)) return null;
  result.numbers = result.num.length;
  if (result.num.length) result.num[0] *= sign;
  return result;
}

/** zusammengefasst: höchstens eine Zahl im Zähler und eine im Nenner, und der Bruch ist gekürzt (6a:2 ist noch nicht fertig) */
function monomialCombined(mono: NonNullable<ReturnType<typeof monomial>>): boolean {
  if (mono.repeated || mono.num.length > 1 || mono.den.length > 1) return false;
  if (!mono.den.length) return true;
  const n = Math.abs(mono.num[0] ?? 1), d = Math.abs(mono.den[0]);
  if (!Number.isInteger(n) || !Number.isInteger(d)) return false;
  let x = n, y = d;
  while (y) [x, y] = [y, x % y];
  return d !== 1 && x === 1;
}

/** Potenz einer Klammer mit einem Produkt bzw. einer Zahl ≠ ±1 darin, z. B. (2b)², (−3)², (ab)³ */
function unfinishedPower(node: TermNode): boolean {
  switch (node.type) {
    case "pow": {
      if (node.base.type === "paren") {
        const inner = stripParen(node.base);
        const mono = summands(inner).length === 1 ? monoValue(inner) : null;
        if (mono && (Math.abs(mono.coef) !== 1 || mono.coef === -1 || [...mono.powers.values()].reduce((a, b) => a + b, 0) > 1 || mono.powers.size > 1)) return true;
      }
      return unfinishedPower(node.base);
    }
    case "neg": case "paren": case "sqrt": case "fn": case "exp": return unfinishedPower(node.arg);
    case "bin": return unfinishedPower(node.left) || unfinishedPower(node.right);
    default: return false;
  }
}

/** Formen einer Termlücke (siehe TermGap.form) */
export type TermForm = "expanded" | "combined" | "factored" | "binomial" | "binomial-square" | "vertex" | "linear-factors" | "no-division";

const stripParen = (n: TermNode): TermNode => (n.type === "paren" ? stripParen(n.arg) : n);

/** Faktoren eines Produkts der obersten Ebene (Minus davor zählt als Faktor −1) */
function factorsOf(node: TermNode): TermNode[] {
  if (node.type === "neg") return [{ type: "num", value: -1 }, ...factorsOf(node.arg)];
  if (node.type === "bin" && node.op === "*") return [...factorsOf(node.left), ...factorsOf(node.right)];
  return [node];
}

const isSumParen = (n: TermNode) => n.type === "paren" && summands(stripParen(n.arg)).length > 1;

/** Summand als Monom mit Zahlwert: coef · Π var^exp; null = kein einfaches Produkt */
function monoValue(node: TermNode): { coef: number; powers: Map<string, number> } | null {
  const out = { coef: 1, powers: new Map<string, number>() };
  const walk = (n: TermNode): boolean => {
    switch (n.type) {
      case "sqrt": case "fn": case "exp": case "tpow": return false;
      case "const": { const key = n.name === "e" ? "e" : "π"; out.powers.set(key, (out.powers.get(key) ?? 0) + 1); return true; }
      case "num": out.coef *= n.value; return true;
      case "var": out.powers.set(n.name, (out.powers.get(n.name) ?? 0) + 1); return true;
      case "neg": out.coef *= -1; return walk(n.arg);
      case "pow":
        if (n.base.type === "var") { out.powers.set(n.base.name, (out.powers.get(n.base.name) ?? 0) + n.exp); return true; }
        if (n.base.type === "num") { out.coef *= n.base.value ** n.exp; return true; }
        return false;
      case "paren": { const inner = stripParen(n.arg); return (inner.type === "num" || (inner.type === "neg" && inner.arg.type === "num")) ? walk(inner) : false; }
      case "bin":
        if (n.op === "/" && n.right.type === "num") { if (!walk(n.left)) return false; out.coef /= n.right.value; return true; }
        return n.op === "*" && walk(n.left) && walk(n.right);
    }
  };
  return walk(node) ? out : null;
}

/** Summe in der Klammer: nur Glieder vom Grad ≤ 1 (lineare Klammer wie (x − 3), (2a + b)) */
const isLinearSum = (n: TermNode) => summands(stripParen(n)).every((part) => {
  const mono = monoValue(part);
  return !!mono && [...mono.powers.values()].reduce((a, b) => a + b, 0) <= 1;
});

/** Faktor, der eine Zahl, Variable oder Potenz einer Variablen ist (kein Summenterm) */
const isMonoFactor = (n: TermNode) => !isSumParen(n) && (monoValue(n) !== null || isExpFactor(n));

/** e^(…) bzw. Potenz davon (Faktor einer e-Funktion) */
const isExpFactor = (n: TermNode): boolean => n.type === "exp" || (n.type === "pow" && isExpFactor(n.base)) || (n.type === "paren" && isExpFactor(n.arg));

/** Schreibweise eines Faktors ohne Zahlfaktor (nur zum Erkennen gleichartiger Glieder wie e^x + 2e^x) */
function showNode(n: TermNode): string {
  switch (n.type) {
    case "num": return String(n.value);
    case "var": return n.name;
    case "const": return n.name;
    case "neg": return "-" + showNode(n.arg);
    case "paren": return showNode(n.arg);
    case "pow": return "(" + showNode(n.base) + ")^" + n.exp;
    case "sqrt": return "sqrt(" + showNode(n.arg) + ")";
    case "fn": return n.name + "(" + showNode(n.arg) + ")";
    case "exp": return "exp(" + showNode(n.arg) + ")";
    case "tpow": return "(" + showNode(n.base) + ")^(" + showNode(n.exp) + ")";
    case "bin": return "(" + showNode(n.left) + n.op + showNode(n.right) + ")";
  }
}

/** Koeffizienten in den Summen-Klammern eines Terms (für „ganze Zahlen in der Klammer“) */
function innerCoefficients(node: TermNode): number[] {
  return factorsOf(node).filter(isSumParen).flatMap((sum) => summands(stripParen(sum)).map((part) => monoValue(part)?.coef ?? 1));
}

function factoredRemark(node: TermNode, answer?: TermNode): string | null {
  const factors = factorsOf(node);
  const sums = factors.filter(isSumParen);
  // noch gar kein Produkt (Summe ohne Klammer): anders formulieren als „weiter ausklammern“
  if (summands(node).length > 1 && !hasRealParens(node)) return "Stimmt – schreib den Term noch als Produkt: Klammere einen gemeinsamen Faktor aus.";
  if (!sums.length || factors.some((f) => !isSumParen(f) && !isMonoFactor(f) && !(f.type === "pow" && isSumParen(f.base)))) return "Stimmt – aber klammere noch aus.";
  for (const sum of sums) {
    const monos = summands(stripParen(sum)).map(monoValue);
    if (monos.some((m) => !m)) continue;
    const coefs = monos.map((m) => Math.abs(m!.coef));
    const g = coefs.every(Number.isInteger) ? coefs.reduce((a, b) => { let x = a, y = b; while (y) [x, y] = [y, x % y]; return x; }) : 1;
    const common = [...monos[0]!.powers.keys()].filter((name) => monos.every((m) => (m!.powers.get(name) ?? 0) > 0));
    if (g > 1 || common.length) return "Stimmt – aber klammere noch weiter aus.";
  }
  // Aufgabe mit ganzen Zahlen in der Klammer (Musterlösung), Eingabe mit Brüchen/Dezimalzahlen: 4(4a − 3,5b)
  if (answer && innerCoefficients(answer).every(Number.isInteger) && innerCoefficients(node).some((c) => !Number.isInteger(c))) {
    return "Stimmt – aber in der Klammer sollen ganze Zahlen stehen. Klammere einen passenden Faktor aus.";
  }
  return null;
}

function binomialRemark(node: TermNode): string | null {
  const factors = factorsOf(node);
  const squares = factors.filter((f) => f.type === "pow" && f.exp === 2 && isSumParen(f.base));
  const sums = factors.filter(isSumParen);
  const rest = factors.filter((f) => !squares.includes(f) && !sums.includes(f));
  if ((squares.length === 1 && !sums.length || !squares.length && sums.length === 2) && rest.every(isMonoFactor)) return null;
  return "Stimmt – aber schreib als Produkt (binomische Formel).";
}

function vertexRemark(node: TermNode): string | null {
  const bad = "Stimmt – aber schreib in der Scheitelpunktform a(x − d)² + e.";
  const parts = summands(node);
  const withVars = parts.filter((part) => termVariables(part).size > 0);
  const constants = parts.filter((part) => termVariables(part).size === 0);
  if (withVars.length !== 1 || constants.length > 1) return bad;
  const factors = factorsOf(withVars[0]);
  const squares = factors.filter((f) => f.type === "pow" && f.exp === 2 && (isSumParen(f.base) ? isLinearSum(f.base) : f.base.type === "var"));
  const others = factors.filter((f) => !squares.includes(f));
  return squares.length === 1 && others.every((f) => termVariables(f).size === 0) ? null : bad;
}

function linearFactorsRemark(node: TermNode): string | null {
  const ok = summands(node).length === 1 && factorsOf(node).every((f) => {
    if (termVariables(f).size === 0) return true;
    if (f.type === "var") return true;
    if (f.type === "pow") return f.base.type === "var" || (isSumParen(f.base) && isLinearSum(f.base));
    return isSumParen(f) && isLinearSum(f);
  });
  return ok ? null : "Stimmt – aber schreib als Produkt aus Linearfaktoren.";
}

/** Variable im Nenner (Bruch mit Variable im Divisor oder negative Hochzahl einer Variablen): noch nicht gekürzt */
function divisionByVariable(node: TermNode): boolean {
  switch (node.type) {
    case "bin": return (node.op === "/" && termVariables(node.right).size > 0) || divisionByVariable(node.left) || divisionByVariable(node.right);
    case "pow": return (node.exp < 0 && termVariables(node.base).size > 0) || divisionByVariable(node.base);
    case "neg": case "paren": case "sqrt": case "fn": case "exp": return divisionByVariable(node.arg);
    default: return false;
  }
}

/** null = in Form; sonst die Anmerkung */
export function termFormRemark(node: TermNode, form: TermForm | undefined, maxTerms: number | undefined, answer?: TermNode): string | null {
  if (form === "factored") return factoredRemark(node, answer);
  if (form === "binomial") return binomialRemark(node);
  if (form === "binomial-square") {
    const plain = binomialRemark(node);
    if (plain) return plain;
    // (a + b)(a + b): stimmt, soll aber als Quadrat geschrieben werden
    return factorsOf(node).some((f) => f.type === "pow" && f.exp === 2 && isSumParen(f.base)) ? null : "Stimmt – schreib es als Quadrat, z. B. (a + b)².";
  }
  if (form === "vertex") return vertexRemark(node);
  if (form === "linear-factors") return linearFactorsRemark(node);
  if (form === "no-division") return divisionByVariable(node) ? "Stimmt – aber kürze noch." : null;
  if (form && hasRealParens(node)) return "Stimmt – aber löse die Klammern noch auf.";
  // Potenz eines Produkts in Klammern ((2b)², (−3x)³): noch nicht ausgerechnet
  if ((form === "combined" || form === "expanded") && unfinishedPower(node)) return "Stimmt – aber rechne die Potenz noch aus.";
  const parts = summands(node);
  if (form === "combined") {
    const seen = new Set<string>();
    let constants = 0;
    for (const part of parts) {
      const mono = monomial(part);
      if (!mono) {
        // e-Funktion: e^x · e^x bzw. e^x + 2e^x sind noch nicht zusammengefasst
        const fs = factorsOf(part).filter((f) => !(f.type === "num" || (f.type === "paren" && stripParen(f).type === "num")));
        if (fs.filter(isExpFactor).length > 1) return "Stimmt – aber fasse noch zusammen.";
        if (fs.some(isExpFactor) && !fs.some(isSumParen)) {
          const key = fs.map(showNode).sort().join("*");
          if (seen.has("~" + key)) return "Stimmt – aber fasse noch zusammen.";
          seen.add("~" + key);
        }
        continue;
      }
      if (!monomialCombined(mono)) return "Stimmt – aber fasse noch zusammen.";
      if (mono.powers.size === 0) { constants++; continue; }
      const key = [...mono.powers.entries()].sort().map(([name, exp]) => name + exp).join("");
      if (seen.has(key)) return "Stimmt – aber fasse noch zusammen.";
      seen.add(key);
    }
    if (constants > 1) return "Stimmt – aber fasse noch zusammen.";
  }
  if (maxTerms !== undefined && parts.length > maxTerms) return "Stimmt – aber fasse noch weiter zusammen.";
  return null;
}

// ---------------------------------------------------------------------------
// Anzeige

/** Schreibweise für das Eingabefeld aus einem Term in answer-Schreibweise („3*x^2 - 1.5“ → „3x²-1,5“ nicht nötig: nur Zeichen tauschen) */
export function termInputText(answer: string): string {
  return answer
    .replace(/[\s   ]/g, "")
    .replace(/[*×⋅]/g, "·")
    .replace(/÷/g, ":")
    .replace(/[−–]/g, "-")
    // Tastatur-Schreibweisen wie auf den Tasten: sqrt( → √(, pi → π
    .replace(/sqrt\(/g, "√(")
    .replace(/pi/g, "π")
    .replace(/\^(-?\d+)/g, (_, d: string) => [...d].map((ch) => (ch === "-" ? "⁻" : SUPERSCRIPT_DIGITS[Number(ch)])).join(""))
    .replace(/\./g, ",");
}

/** Deutsche Anzeige: „−“, Abstände um + − (zweistellig), · und :; ³/² bleiben hochgestellt. */
export function formatTerm(text: string): string {
  let out = "";
  let prev = "";
  for (const ch of text.replace(/\s/g, "")) {
    const unary = prev === "" || "+-·:/(=".includes(prev);
    if (ch === "+" || ch === "-") {
      const sign = ch === "-" ? "−" : "+";
      out += unary ? sign : ` ${sign} `;
    } else if (ch === "·" || ch === "*") out += " · ";
    else if (ch === ":") out += " : ";
    else if (ch === "=") out += " = ";
    else out += ch;
    prev = ch === "*" ? "·" : ch;
  }
  return out;
}

/** Variablen, die in einem Term vorkommen (für die Tasten) */
export function lettersOf(text: string, opts: TermOpts = {}): string[] {
  let rest = text.replace(/sin|cos|sqrt|pi|exp/g, "");
  if (opts.ln) rest = rest.replace(/ln/g, "");
  if (opts.exp) rest = rest.replace(/e/g, "");
  return [...new Set(rest.match(/[a-zA-Z]/g) ?? [])].sort();
}

// ---------------------------------------------------------------------------
// Bedingungen für offene Antworten: „2*x < -3“, „x > -2 and x < 0“, „x ≠ 0 oder x = 5“, auch Ketten „-3 < x <= 2“

const COMPARE = /(<=|>=|!=|≤|≥|≠|<|>|=)/;

/** Wertet eine Bedingung für x aus; null = Bedingung nicht lesbar */
export function evaluateCondition(condition: string, x: number, y?: number): boolean | null {
  const ors = condition.split(/\s+(?:or|oder)\s+|\|\|/i);
  let any = false;
  for (const or of ors) {
    let all = true;
    for (const part of or.split(/\s+(?:and|und)\s+|&&/i)) {
      const pieces = part.split(COMPARE).map((piece) => piece.trim());
      if (pieces.length < 3 || pieces.length % 2 === 0) return null;
      const values: number[] = [];
      for (let i = 0; i < pieces.length; i += 2) {
        const parsed = parseTerm(pieces[i]);
        if (!parsed.ok) return null;
        values.push(evaluateTerm(parsed.node, y === undefined ? { x } : { x, y }));
      }
      for (let i = 1; i < pieces.length; i += 2) {
        const a = values[(i - 1) / 2];
        const b = values[(i + 1) / 2];
        const eq = Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
        const op = pieces[i];
        const ok = op === "<" ? a < b && !eq : op === ">" ? a > b && !eq : op === "<=" || op === "≤" ? a < b || eq : op === ">=" || op === "≥" ? a > b || eq : op === "=" ? eq : !eq;
        if (!ok) all = false;
      }
    }
    if (all) any = true;
  }
  return any;
}

// ---------------------------------------------------------------------------
// Gleichungen: „3x + 2 = 11“ – gleiche Lösungsmenge ⇔ (links − rechts) proportional

export type EquationParse = { ok: true; left: TermNode; right: TermNode } | { ok: false; incomplete: boolean; noEquals?: boolean };

export function parseEquation(text: string, opts: TermOpts = {}): EquationParse {
  const parts = text.split("=");
  if (parts.length === 1) return { ok: false, incomplete: true, noEquals: true };
  if (parts.length > 2) return { ok: false, incomplete: false };
  const left = parseTerm(parts[0], opts);
  const right = parseTerm(parts[1], opts);
  if (!left.ok || !right.ok) return { ok: false, incomplete: (!left.ok && left.incomplete) || (!right.ok && right.incomplete) };
  return { ok: true, left: left.node, right: right.node };
}

/** Gleichwertige Gleichungen: links − rechts ist ein konstantes Vielfaches (≠ 0) der anderen */
export function equivalentEquations(a: { left: TermNode; right: TermNode }, b: { left: TermNode; right: TermNode }): boolean {
  const diff = (e: { left: TermNode; right: TermNode }): TermNode => ({ type: "bin", op: "-", left: e.left, right: e.right });
  const da = diff(a), db = diff(b);
  const vars = [...new Set([...termVariables(da), ...termVariables(db)])].sort();
  let ratio: number | null = null;
  let zeroA = true, zeroB = true, compared = 0;
  for (const { env, extra } of sampleEnvs(vars)) {
    if (extra && compared >= 3) break;
    const x = evaluateTerm(da, env), y = evaluateTerm(db, env);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    compared++;
    const smallX = Math.abs(x) < 1e-9, smallY = Math.abs(y) < 1e-9;
    if (!smallX) zeroA = false;
    if (!smallY) zeroB = false;
    if (smallX !== smallY) return false;
    if (smallX) continue;
    const r = y / x;
    if (ratio === null) ratio = r;
    else if (Math.abs(r - ratio) > 1e-7 * Math.max(1, Math.abs(ratio))) return false;
  }
  if (compared < 3) return false;
  return zeroA === zeroB;
}

/** Summanden mit Vorzeichen (a − b → +a, −b) */
function signedSummands(node: TermNode, sign = 1): { node: TermNode; sign: number }[] {
  if (node.type === "bin" && (node.op === "+" || node.op === "-")) return [...signedSummands(node.left, sign), ...signedSummands(node.right, node.op === "-" ? -sign : sign)];
  if (node.type === "paren") return signedSummands(node.arg, sign);
  return [{ node, sign }];
}

/** Normalform x² + px + q = 0 (Leitkoeffizient +1): null = in Form, sonst Anmerkung */
export function equationNormalRemark(e: { left: TermNode; right: TermNode }): string | null {
  const right = stripParen(e.right), left = stripParen(e.left);
  const isZero = (n: TermNode) => n.type === "num" && n.value === 0;
  if (isZero(left) && !isZero(right)) return "Stimmt – schreib die 0 auf die rechte Seite.";
  if (!isZero(right)) return "Stimmt – bring alles auf eine Seite, rechts steht 0.";
  if (hasRealParens(e.left) || termFormRemark(e.left, "combined", undefined)) return "Stimmt – fasse die linke Seite noch zusammen.";
  let degree = 0, lead = 1;
  for (const part of signedSummands(e.left)) {
    const mono = monoValue(part.node);
    if (!mono) return "Stimmt – fasse die linke Seite noch zusammen.";
    const deg = [...mono.powers.values()].reduce((a, b) => a + b, 0);
    if (deg > degree) { degree = deg; lead = part.sign * mono.coef; }
  }
  if (Math.abs(lead + 1) < 1e-9) return "Stimmt – multipliziere noch mit −1: Vor x² steht in der Normalform +1.";
  return Math.abs(lead - 1) > 1e-9 ? "Stimmt – teile noch durch den Faktor vor x²." : null;
}

/** Form „x = Zahl“: null = in Form, sonst Anmerkung */
export function equationFormRemark(e: { left: TermNode; right: TermNode }): string | null {
  const isVar = (n: TermNode) => n.type === "var";
  const noVars = (n: TermNode) => termVariables(n).size === 0;
  if (isVar(e.left) && noVars(e.right)) return null;
  if (isVar(e.right) && noVars(e.left)) return "Stimmt – schreib die Variable nach links.";
  return "Stimmt – stelle noch nach der Variablen um.";
}
