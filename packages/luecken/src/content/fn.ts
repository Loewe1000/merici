// Funktionsvorschriften in x für Graphen (coord.graphs): kleiner, sicherer Ausdrucks-Übersetzer ohne eval.
// Erlaubt: Zahlen (Punkt oder Komma), x, pi/π, e, + − * / ^, Klammern, implizites Mal (2x, 3(x+1), (x+1)(x−1)),
// Funktionen sin cos tan sqrt abs exp ln lg log (log = lg). −x^2 = −(x²); ^ ist rechtsassoziativ.

export type Fn = (x: number) => number;

type Tok = { k: "num"; v: number } | { k: "id"; v: string } | { k: "op"; v: string };

const FUNCS: Record<string, (v: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, ln: Math.log, lg: Math.log10, log: Math.log10,
};
const CONSTS: Record<string, number> = { pi: Math.PI, "π": Math.PI, e: Math.E };

function tokenize(src: string): Tok[] | null {
  const out: Tok[] = [];
  let i = 0;
  const text = src.replace(/[−–]/g, "-").replace(/[·×]/g, "*").replace(/²/g, "^2").replace(/³/g, "^3");
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) { i++; continue; }
    const num = /^\d+(?:[.,]\d+)?|^[.,]\d+/.exec(text.slice(i));
    if (num) { out.push({ k: "num", v: Number(num[0].replace(",", ".")) }); i += num[0].length; continue; }
    const id = /^[a-zπ]+/i.exec(text.slice(i));
    if (id) {
      // „2x“, „xsin“: bekannte Namen zuerst, sonst einzelne Buchstaben
      let word = id[0].toLowerCase();
      while (word) {
        const known = [...Object.keys(FUNCS), ...Object.keys(CONSTS), "x"].sort((a, b) => b.length - a.length).find((name) => word.startsWith(name));
        if (!known) return null;
        out.push({ k: "id", v: known });
        word = word.slice(known.length);
      }
      i += id[0].length;
      continue;
    }
    if ("+-*/^()".includes(ch)) { out.push({ k: "op", v: ch }); i++; continue; }
    return null;
  }
  return out;
}

type Node = (x: number) => number;

/** Übersetzt eine Vorschrift in eine Funktion; null = nicht lesbar */
export function compileFn(src: string): Fn | null {
  const tokens = tokenize(src);
  if (!tokens || !tokens.length) return null;
  const toks: Tok[] = tokens;
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v: string) => peek()?.k === "op" && peek()!.v === v;
  const startsAtom = () => { const t = peek(); return !!t && (t.k === "num" || t.k === "id" || (t.k === "op" && t.v === "(")); };

  function expr(): Node | null {
    let left = term();
    if (!left) return null;
    while (isOp("+") || isOp("-")) {
      const op = toks[p++].v;
      const right = term();
      if (!right) return null;
      const a: Node = left, b: Node = right;
      left = op === "+" ? (x: number) => a(x) + b(x) : (x: number) => a(x) - b(x);
    }
    return left;
  }
  function term(): Node | null {
    let left = unary();
    if (!left) return null;
    for (;;) {
      if (isOp("*") || isOp("/")) {
        const op = toks[p++].v;
        const right = unary();
        if (!right) return null;
        const a: Node = left, b: Node = right;
        left = op === "*" ? (x: number) => a(x) * b(x) : (x: number) => a(x) / b(x);
      } else if (startsAtom()) {
        const right = power();
        if (!right) return null;
        const a: Node = left, b: Node = right;
        left = (x: number) => a(x) * b(x);
      } else return left;
    }
  }
  function unary(): Node | null {
    if (isOp("-")) { p++; const inner = unary(); return inner ? (x) => -inner(x) : null; }
    if (isOp("+")) { p++; return unary(); }
    return power();
  }
  function power(): Node | null {
    const base = atom();
    if (!base) return null;
    if (isOp("^")) {
      p++;
      const exp = unary();
      if (!exp) return null;
      return (x) => Math.pow(base(x), exp(x));
    }
    return base;
  }
  function atom(): Node | null {
    const t = peek();
    if (!t) return null;
    if (t.k === "num") { p++; const v = t.v; return () => v; }
    if (t.k === "op" && t.v === "(") {
      p++;
      const inner = expr();
      if (!inner || !isOp(")")) return null;
      p++;
      return inner;
    }
    if (t.k === "id") {
      p++;
      if (t.v === "x") return (x) => x;
      if (t.v in CONSTS) { const v = CONSTS[t.v]; return () => v; }
      const f = FUNCS[t.v];
      if (!f) return null;
      // Funktion: Argument in Klammern oder ein einzelnes Atom („sin x“, „sin 2x“ gilt als sin(2)·x – daher Klammern empfohlen)
      const arg = isOp("(") ? atom() : power();
      return arg ? (x) => f(arg(x)) : null;
    }
    return null;
  }

  const root = expr();
  if (!root || p !== toks.length) return null;
  return root;
}

/**
 * Tastet f auf [x0, x1] ab und liefert Linienzüge (in Achsenwerten), unterbrochen an Polstellen, Lücken und dort, wo die
 * Kurve weit aus dem Fenster [y0, y1] läuft. Der Zeichner schneidet am Fensterrand ab.
 */
/** Ein Stück einer Fläche zwischen Graph und Bezugslinie: Umrisspunkte (Achsenwerte) und Lage (neg = unterhalb) */
export interface AreaPiece { points: [number, number][]; neg: boolean; area: number; center: [number, number] }

/**
 * Fläche zwischen fn und g (ohne g: der x-Achse) von from bis to, an Vorzeichenwechseln in Stücke geteilt. Auf das Fenster
 * [x0, x1] × [y0, y1] begrenzt (y-Werte außerhalb werden gekappt). Rückgabe leer bei nicht lesbarer Vorschrift.
 */
export function areaPieces(area: { fn: string; g?: string; from: number; to: number; sign?: "auto" | "pos" | "neg" }, window: [number, number, number, number], samples = 240): AreaPiece[] {
  const f = compileFn(area.fn);
  const g = area.g ? compileFn(area.g) : (() => 0) as Fn;
  if (!f || !g) return [];
  const [wx0, wx1, wy0, wy1] = window;
  const a = Math.max(Math.min(area.from, area.to), wx0), b = Math.min(Math.max(area.from, area.to), wx1);
  if (!(b > a)) return [];
  const h = (x: number) => f(x) - g(x);
  const clampY = (y: number) => Math.min(wy1, Math.max(wy0, y));
  // Stützstellen samt Nullstellen von h (Bisektion), damit die Stücke genau an der Bezugslinie enden
  const xs: number[] = [];
  let prevX = a, prevH = h(a);
  xs.push(a);
  for (let i = 1; i <= samples; i++) {
    const x = a + ((b - a) * i) / samples;
    const hx = h(x);
    if (Number.isFinite(prevH) && Number.isFinite(hx) && prevH * hx < 0) {
      let lo = prevX, hi = x, hlo = prevH;
      for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2, hm = h(mid); if (hm * hlo <= 0) hi = mid; else { lo = mid; hlo = hm; } }
      xs.push((lo + hi) / 2);
    }
    xs.push(x);
    prevX = x; prevH = hx;
  }
  // an Nullstellen trennen
  const pieces: AreaPiece[] = [];
  let run: number[] = [];
  const flush = () => {
    if (run.length > 1) {
      const top = run.map((x) => [x, clampY(f(x))] as [number, number]);
      const bottom = run.map((x) => [x, clampY(g(x))] as [number, number]).reverse();
      const mid = run[Math.floor(run.length / 2)];
      const sum = run.slice(1).reduce((s, x, i) => s + ((h(x) + h(run[i])) / 2) * (x - run[i]), 0);
      const hm = h(mid);
      const neg = area.sign === "neg" ? true : area.sign === "pos" ? false : (Number.isFinite(hm) && Math.abs(hm) > 1e-12 ? hm < 0 : sum < 0);
      if (Math.abs(sum) > 1e-12) pieces.push({ points: [...top, ...bottom], neg, area: Math.abs(sum), center: [mid, clampY((f(mid) + g(mid)) / 2)] });
    }
    run = [];
  };
  for (const x of xs) {
    if (!Number.isFinite(f(x)) || !Number.isFinite(g(x))) { flush(); continue; }
    run.push(x);
    // Nullstelle: Stück beenden, das nächste beginnt dort
    if (Math.abs(h(x)) < 1e-9 && run.length > 1) { flush(); run.push(x); }
  }
  flush();
  return pieces;
}

export function sampleFn(f: Fn, x0: number, x1: number, y0: number, y1: number, samples = 480): [number, number][][] {
  const out: [number, number][][] = [];
  let run: [number, number][] = [];
  const span = y1 - y0;
  const lo = y0 - span * 2, hi = y1 + span * 2;
  let prev: number | null = null;
  for (let i = 0; i <= samples; i++) {
    const x = x0 + ((x1 - x0) * i) / samples;
    const y = f(x);
    const ok = Number.isFinite(y) && y > lo && y < hi;
    // Sprung (Polstelle wie bei 1/x): Linie trennen
    const jump = ok && prev !== null && Math.abs(y - prev) > span * 1.5;
    if (!ok || jump) {
      if (run.length > 1) out.push(run);
      run = [];
      if (!ok) { prev = null; continue; }
    }
    run.push([x, y]);
    prev = y;
  }
  if (run.length > 1) out.push(run);
  return out;
}
