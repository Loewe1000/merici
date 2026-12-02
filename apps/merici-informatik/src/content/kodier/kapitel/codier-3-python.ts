/**
 * Ein kleiner Python-Auswerter für die Übungen der Einführungsphase, Kapitel 3 Textbasierte Programmierung
 * (codier-3-textprogrammierung.ts). Er versteht genau die Teilsprache, die die Übungen zeigen: Zuweisungen (auch +=),
 * print, for (range, Liste, Zeichenkette), while, if/elif/else, def und return, Zahlen (int, float), Zeichenketten, Wahrheitswerte
 * und einfache Listen. Die Fehlermeldungen entsprechen denen von Python (NameError, TypeError, IndentationError, …), damit
 * Übungen sie zeigen können. Die Tests vergleichen Ausgaben und Fehlerarten mit python3.
 *
 * Der Auswerter wirft nie: `laufe` liefert Ausgabe, Spur und gegebenenfalls den Fehler.
 */

// ---------------------------------------------------------------------------
// Werte

export type Wert =
  | { t: "int"; v: number }
  | { t: "float"; v: number }
  | { t: "str"; v: string }
  | { t: "bool"; v: boolean }
  | { t: "list"; v: Wert[] }
  | { t: "none" };

const NICHTS: Wert = { t: "none" };
const ganz = (v: number): Wert => ({ t: "int", v });
const komma = (v: number): Wert => ({ t: "float", v });
const text = (v: string): Wert => ({ t: "str", v });
const wahr = (v: boolean): Wert => ({ t: "bool", v });

const TYPNAME: Record<Wert["t"], string> = { int: "int", float: "float", str: "str", bool: "bool", list: "list", none: "NoneType" };
export const typName = (w: Wert): string => TYPNAME[w.t];

function zahlText(v: number, istFloat: boolean): string {
  if (!istFloat) return String(v);
  if (Number.isInteger(v) && Math.abs(v) < 1e16) return `${v}.0`;
  return String(v);
}

/** Darstellung wie `repr` (Zeichenketten mit Anführungszeichen, wie in Listen) */
export function reprWert(w: Wert): string {
  switch (w.t) {
    case "int":
      return String(w.v);
    case "float":
      return zahlText(w.v, true);
    case "str":
      return w.v.includes("'") ? `"${w.v}"` : `'${w.v}'`;
    case "bool":
      return w.v ? "True" : "False";
    case "list":
      return `[${w.v.map(reprWert).join(", ")}]`;
    case "none":
      return "None";
  }
}

/** Darstellung wie `print` (Zeichenketten ohne Anführungszeichen) */
export const zeigeWert = (w: Wert): string => (w.t === "str" ? w.v : reprWert(w));

export class PyFehler extends Error {
  constructor(
    public art: string,
    public beschreibung: string,
    public zeile?: number,
  ) {
    super(`${art}: ${beschreibung}`);
  }
  /** „NameError: name 'x' is not defined“ */
  get meldung(): string {
    return `${this.art}: ${this.beschreibung}`;
  }
}

// ---------------------------------------------------------------------------
// Ausdrücke

type E =
  | { k: "zahl"; v: number; f: boolean }
  | { k: "text"; v: string }
  | { k: "lit"; v: Wert }
  | { k: "name"; n: string }
  | { k: "liste"; teile: E[] }
  | { k: "un"; op: "-" | "not"; e: E }
  | { k: "bin"; op: string; l: E; r: E }
  | { k: "vgl"; ops: string[]; es: E[] }
  | { k: "und" | "oder"; l: E; r: E }
  | { k: "aufruf"; f: string; args: E[] }
  | { k: "idx"; e: E; i: E };

const SCHLUESSEL = new Set(["if", "elif", "else", "for", "while", "def", "return", "in", "and", "or", "not", "True", "False", "None", "pass", "import", "class", "break", "continue"]);

const TOKEN = /\s*(?:(\d+\.\d+|\d+)|([A-Za-z_][A-Za-z_0-9]*)|("[^"]*"|'[^']*')|(\/\/|\*\*|==|!=|<=|>=|[-+*/%<>()[\],=]))/y;

class AusdruckLeser {
  private toks: { art: "zahl" | "name" | "text" | "op"; s: string }[] = [];
  private p = 0;
  constructor(
    quelle: string,
    private zeile: number,
  ) {
    TOKEN.lastIndex = 0;
    let pos = 0;
    const rest = quelle.trimEnd();
    while (pos < rest.length) {
      TOKEN.lastIndex = pos;
      const m = TOKEN.exec(rest);
      if (!m) throw new PyFehler("SyntaxError", "invalid syntax", zeile);
      pos = TOKEN.lastIndex;
      if (m[1] !== undefined) this.toks.push({ art: "zahl", s: m[1] });
      else if (m[2] !== undefined) this.toks.push({ art: "name", s: m[2] });
      else if (m[3] !== undefined) this.toks.push({ art: "text", s: m[3] });
      else this.toks.push({ art: "op", s: m[4] });
    }
  }
  private peek(): { art: string; s: string } | undefined {
    return this.toks[this.p];
  }
  private ist(s: string): boolean {
    const t = this.peek();
    return !!t && t.art !== "text" && t.s === s;
  }
  private nimm(s: string): void {
    if (!this.ist(s)) throw new PyFehler("SyntaxError", "invalid syntax", this.zeile);
    this.p++;
  }
  ganz(): E {
    const e = this.oder();
    if (this.p < this.toks.length) throw new PyFehler("SyntaxError", "invalid syntax", this.zeile);
    return e;
  }
  /** Argumente einer Liste durch Komma getrennt, ohne Klammern (für print(...) und def f(...)) */
  liste(): E[] {
    const l: E[] = [];
    if (this.p >= this.toks.length) return l;
    l.push(this.oder());
    while (this.ist(",")) {
      this.p++;
      if (this.p >= this.toks.length) break;
      l.push(this.oder());
    }
    if (this.p < this.toks.length) throw new PyFehler("SyntaxError", "invalid syntax", this.zeile);
    return l;
  }
  private oder(): E {
    let l = this.und();
    while (this.ist("or")) {
      this.p++;
      l = { k: "oder", l, r: this.und() };
    }
    return l;
  }
  private und(): E {
    let l = this.nicht();
    while (this.ist("and")) {
      this.p++;
      l = { k: "und", l, r: this.nicht() };
    }
    return l;
  }
  private nicht(): E {
    if (this.ist("not") && !(this.toks[this.p + 1]?.s === "in")) {
      this.p++;
      return { k: "un", op: "not", e: this.nicht() };
    }
    return this.vergleich();
  }
  private vergleich(): E {
    const es = [this.summe()];
    const ops: string[] = [];
    for (;;) {
      const t = this.peek();
      if (!t || t.art === "text") break;
      if (["==", "!=", "<", "<=", ">", ">="].includes(t.s)) {
        ops.push(t.s);
        this.p++;
      } else if (t.s === "in") {
        ops.push("in");
        this.p++;
      } else if (t.s === "not" && this.toks[this.p + 1]?.s === "in") {
        ops.push("not in");
        this.p += 2;
      } else break;
      es.push(this.summe());
    }
    return ops.length ? { k: "vgl", ops, es } : es[0];
  }
  private summe(): E {
    let l = this.produkt();
    for (;;) {
      const t = this.peek();
      if (t && t.art === "op" && (t.s === "+" || t.s === "-")) {
        this.p++;
        l = { k: "bin", op: t.s, l, r: this.produkt() };
      } else return l;
    }
  }
  private produkt(): E {
    let l = this.unaer();
    for (;;) {
      const t = this.peek();
      if (t && t.art === "op" && ["*", "/", "//", "%"].includes(t.s)) {
        this.p++;
        l = { k: "bin", op: t.s, l, r: this.unaer() };
      } else return l;
    }
  }
  private unaer(): E {
    if (this.ist("-")) {
      this.p++;
      return { k: "un", op: "-", e: this.unaer() };
    }
    return this.potenz();
  }
  private potenz(): E {
    const l = this.nachsatz();
    if (this.ist("**")) {
      this.p++;
      return { k: "bin", op: "**", l, r: this.unaer() };
    }
    return l;
  }
  private nachsatz(): E {
    let e = this.atom();
    for (;;) {
      if (this.ist("(")) {
        if (e.k !== "name") throw new PyFehler("SyntaxError", "invalid syntax", this.zeile);
        this.p++;
        const args: E[] = [];
        if (!this.ist(")")) {
          args.push(this.oder());
          while (this.ist(",")) {
            this.p++;
            args.push(this.oder());
          }
        }
        this.nimm(")");
        e = { k: "aufruf", f: e.n, args };
      } else if (this.ist("[")) {
        this.p++;
        const i = this.oder();
        this.nimm("]");
        e = { k: "idx", e, i };
      } else return e;
    }
  }
  private atom(): E {
    const t = this.toks[this.p];
    if (!t) throw new PyFehler("SyntaxError", "invalid syntax", this.zeile);
    this.p++;
    if (t.art === "zahl") return { k: "zahl", v: Number(t.s), f: t.s.includes(".") };
    if (t.art === "text") return { k: "text", v: t.s.slice(1, -1) };
    if (t.art === "name") {
      if (t.s === "True") return { k: "lit", v: wahr(true) };
      if (t.s === "False") return { k: "lit", v: wahr(false) };
      if (t.s === "None") return { k: "lit", v: NICHTS };
      if (SCHLUESSEL.has(t.s)) throw new PyFehler("SyntaxError", "invalid syntax", this.zeile);
      return { k: "name", n: t.s };
    }
    if (t.s === "(") {
      const e = this.oder();
      this.nimm(")");
      return e;
    }
    if (t.s === "[") {
      const teile: E[] = [];
      if (!this.ist("]")) {
        teile.push(this.oder());
        while (this.ist(",")) {
          this.p++;
          teile.push(this.oder());
        }
      }
      this.nimm("]");
      return { k: "liste", teile };
    }
    throw new PyFehler("SyntaxError", "invalid syntax", this.zeile);
  }
}

// ---------------------------------------------------------------------------
// Anweisungen

export type Anw =
  | { k: "zuw"; n: string; e: E; zeile: number; quelle: string }
  | { k: "aug"; n: string; op: string; e: E; zeile: number; quelle: string }
  | { k: "ausdruck"; e: E; zeile: number; quelle: string }
  | { k: "fuer"; v: string; von: E; body: Anw[]; zeile: number; quelle: string }
  | { k: "solange"; c: E; body: Anw[]; zeile: number; quelle: string }
  | { k: "wenn"; zweige: { c: E | null; body: Anw[]; zeile: number; quelle: string }[]; zeile: number }
  | { k: "def"; n: string; params: string[]; body: Anw[]; zeile: number }
  | { k: "zurueck"; e: E | null; zeile: number; quelle: string };

interface Zeile {
  nr: number;
  ein: number;
  s: string;
}

function zeilenVon(quelltext: string): Zeile[] {
  const liste: Zeile[] = [];
  quelltext.split("\n").forEach((roh, i) => {
    const ohneKomm = roh.replace(/\s+$/, "");
    if (!ohneKomm.trim() || ohneKomm.trim().startsWith("#")) return;
    if (/^\t/.test(ohneKomm)) throw new PyFehler("TabError", "inconsistent use of tabs and spaces in indentation", i + 1);
    const ein = ohneKomm.length - ohneKomm.trimStart().length;
    liste.push({ nr: i + 1, ein, s: ohneKomm.trim() });
  });
  return liste;
}

const KOPF_NAME: Record<string, string> = { for: "'for' statement", while: "'while' statement", if: "'if' statement", elif: "'elif' statement", else: "'else' statement", def: "function definition" };

class Leser {
  private i = 0;
  constructor(private z: Zeile[]) {}
  programm(): Anw[] {
    const liste = this.block(0);
    if (this.i < this.z.length) throw new PyFehler("IndentationError", "unindent does not match any outer indentation level", this.z[this.i].nr);
    return liste;
  }
  private block(ein: number): Anw[] {
    const liste: Anw[] = [];
    while (this.i < this.z.length) {
      const zl = this.z[this.i];
      if (zl.ein < ein) break;
      if (zl.ein > ein) throw new PyFehler("IndentationError", "unexpected indent", zl.nr);
      liste.push(this.anweisung(zl));
    }
    return liste;
  }
  private rumpf(kopf: Zeile, art: string): Anw[] {
    const naechste = this.z[this.i];
    if (!naechste || naechste.ein <= kopf.ein)
      throw new PyFehler("IndentationError", `expected an indented block after ${KOPF_NAME[art]} on line ${kopf.nr}`, naechste?.nr ?? kopf.nr + 1);
    return this.block(naechste.ein);
  }
  private anweisung(zl: Zeile): Anw {
    const s = zl.s;
    const nr = zl.nr;
    let m: RegExpExecArray | null;
    if (/^(elif|else)\b/.test(s)) throw new PyFehler("SyntaxError", "invalid syntax", nr);
    if ((m = /^def\s+([A-Za-z_]\w*)\s*\((.*)\)\s*:$/.exec(s))) {
      this.i++;
      const params = m[2].trim() ? m[2].split(",").map((p) => p.trim()) : [];
      return { k: "def", n: m[1], params, body: this.rumpf(zl, "def"), zeile: nr };
    }
    if (/^def\b/.test(s)) throw new PyFehler("SyntaxError", "invalid syntax", nr);
    if ((m = /^for\s+([A-Za-z_]\w*)\s+in\s+(.+?)\s*:$/.exec(s))) {
      const von = new AusdruckLeser(m[2], nr).ganz();
      this.i++;
      return { k: "fuer", v: m[1], von, body: this.rumpf(zl, "for"), zeile: nr, quelle: s };
    }
    if ((m = /^while\s+(.+?)\s*:$/.exec(s))) {
      const c = new AusdruckLeser(m[1], nr).ganz();
      this.i++;
      return { k: "solange", c, body: this.rumpf(zl, "while"), zeile: nr, quelle: s };
    }
    if ((m = /^if\s+(.+?)\s*:$/.exec(s))) {
      const zweige: { c: E | null; body: Anw[]; zeile: number; quelle: string }[] = [];
      const c = new AusdruckLeser(m[1], nr).ganz();
      this.i++;
      zweige.push({ c, body: this.rumpf(zl, "if"), zeile: nr, quelle: s });
      for (;;) {
        const nx = this.z[this.i];
        if (!nx || nx.ein !== zl.ein) break;
        let mm: RegExpExecArray | null;
        if ((mm = /^elif\s+(.+?)\s*:$/.exec(nx.s))) {
          const cc = new AusdruckLeser(mm[1], nx.nr).ganz();
          this.i++;
          zweige.push({ c: cc, body: this.rumpf(nx, "elif"), zeile: nx.nr, quelle: nx.s });
        } else if (/^else\s*:$/.test(nx.s)) {
          this.i++;
          zweige.push({ c: null, body: this.rumpf(nx, "else"), zeile: nx.nr, quelle: nx.s });
          break;
        } else break;
      }
      return { k: "wenn", zweige, zeile: nr };
    }
    if (/^(if|for|while)\b/.test(s)) throw new PyFehler("SyntaxError", s.endsWith(":") ? "invalid syntax" : "expected ':'", nr);
    this.i++;
    if ((m = /^return(?:\s+(.+))?$/.exec(s))) return { k: "zurueck", e: m[1] ? new AusdruckLeser(m[1], nr).ganz() : null, zeile: nr, quelle: s };
    if ((m = /^([A-Za-z_]\w*)\s*(\+|-|\*\*|\*|\/\/|\/|%)?=\s*(.+)$/.exec(s)) && !/^=/.test(m[3]) && !SCHLUESSEL.has(m[1])) {
      const e = new AusdruckLeser(m[3], nr).ganz();
      return m[2] ? { k: "aug", n: m[1], op: m[2], e, zeile: nr, quelle: s } : { k: "zuw", n: m[1], e, zeile: nr, quelle: s };
    }
    if (/^[^=<>!]*[^=<>!]=[^=]/.test(s.replace(/"[^"]*"|'[^']*'/g, '""')) && !/^\w+\(.*\)$/.test(s)) {
      throw new PyFehler("SyntaxError", "cannot assign to expression here. Maybe you meant '==' instead of '='?", nr);
    }
    return { k: "ausdruck", e: new AusdruckLeser(s, nr).ganz(), zeile: nr, quelle: s };
  }
}

/** Programmtext lesen (wirft `PyFehler`, z. B. IndentationError) */
export function lese(quelltext: string): Anw[] {
  return new Leser(zeilenVon(quelltext)).programm();
}

// ---------------------------------------------------------------------------
// Auswerten

interface Def {
  params: string[];
  body: Anw[];
}

export interface SpurEintrag {
  /** `anweisung`: nach einer Zuweisung; `durchlauf`: Ende eines Schleifendurchlaufs (zeile = Kopfzeile der Schleife) */
  art: "anweisung" | "durchlauf";
  zeile: number;
  /** Werte der globalen Variablen (Darstellung wie print) in der Reihenfolge ihrer ersten Zuweisung */
  vars: Record<string, string>;
}

export interface Lauf {
  /** Eine Zeile je print-Aufruf */
  out: string[];
  fehler?: PyFehler;
  spur: SpurEintrag[];
  /** Variablen am Ende (Darstellung wie print) */
  vars: Record<string, string>;
}

const MAX_SCHRITTE = 20000;

class Maschine {
  out: string[] = [];
  spur: SpurEintrag[] = [];
  globals = new Map<string, Wert>();
  funcs = new Map<string, Def>();
  schritte = 0;
  tiefe = 0;

  private schnappschuss(): Record<string, string> {
    const r: Record<string, string> = {};
    for (const [k, v] of this.globals) r[k] = zeigeWert(v);
    return r;
  }
  private tick(zeile: number): void {
    if (++this.schritte > MAX_SCHRITTE) throw new PyFehler("RuntimeError", "zu viele Schritte (Endlosschleife?)", zeile);
  }

  block(liste: Anw[], lokal: Map<string, Wert> | null): { ret: Wert } | undefined {
    for (const a of liste) {
      const r = this.anweisung(a, lokal);
      if (r) return r;
    }
    return undefined;
  }

  private setze(n: string, w: Wert, lokal: Map<string, Wert> | null): void {
    (lokal ?? this.globals).set(n, w);
  }

  private anweisung(a: Anw, lokal: Map<string, Wert> | null): { ret: Wert } | undefined {
    this.tick(a.zeile);
    const spur = (art: SpurEintrag["art"], zeile: number) => {
      if (!lokal) this.spur.push({ art, zeile, vars: this.schnappschuss() });
    };
    switch (a.k) {
      case "zuw":
        this.setze(a.n, this.wert(a.e, lokal, a.zeile), lokal);
        spur("anweisung", a.zeile);
        return undefined;
      case "aug": {
        const alt = this.wert({ k: "name", n: a.n }, lokal, a.zeile);
        this.setze(a.n, rechne(a.op, alt, this.wert(a.e, lokal, a.zeile), a.zeile), lokal);
        spur("anweisung", a.zeile);
        return undefined;
      }
      case "ausdruck":
        this.wert(a.e, lokal, a.zeile);
        return undefined;
      case "fuer": {
        const quelle = this.wert(a.von, lokal, a.zeile);
        const elemente: Wert[] =
          quelle.t === "list" ? [...quelle.v] : quelle.t === "str" ? [...quelle.v].map(text) : fehlerWerfen(new PyFehler("TypeError", `'${typName(quelle)}' object is not iterable`, a.zeile));
        for (const el of elemente) {
          this.setze(a.v, el, lokal);
          const r = this.block(a.body, lokal);
          if (r) return r;
          spur("durchlauf", a.zeile);
          this.tick(a.zeile);
        }
        return undefined;
      }
      case "solange":
        while (wahrheit(this.wert(a.c, lokal, a.zeile))) {
          const r = this.block(a.body, lokal);
          if (r) return r;
          spur("durchlauf", a.zeile);
          this.tick(a.zeile);
        }
        return undefined;
      case "wenn":
        for (const zw of a.zweige) {
          if (zw.c === null || wahrheit(this.wert(zw.c, lokal, zw.zeile))) return this.block(zw.body, lokal);
        }
        return undefined;
      case "def":
        this.funcs.set(a.n, { params: a.params, body: a.body });
        return undefined;
      case "zurueck":
        return { ret: a.e ? this.wert(a.e, lokal, a.zeile) : NICHTS };
    }
  }

  wert(e: E, lokal: Map<string, Wert> | null, zeile: number): Wert {
    switch (e.k) {
      case "zahl":
        return e.f ? komma(e.v) : ganz(e.v);
      case "text":
        return text(e.v);
      case "lit":
        return e.v;
      case "name": {
        const w = lokal?.get(e.n) ?? this.globals.get(e.n);
        if (!w) throw new PyFehler("NameError", `name '${e.n}' is not defined`, zeile);
        return w;
      }
      case "liste":
        return { t: "list", v: e.teile.map((x) => this.wert(x, lokal, zeile)) };
      case "un": {
        const w = this.wert(e.e, lokal, zeile);
        if (e.op === "not") return wahr(!wahrheit(w));
        if (w.t === "int" || w.t === "float") return { t: w.t, v: -w.v };
        throw new PyFehler("TypeError", `bad operand type for unary -: '${typName(w)}'`, zeile);
      }
      case "bin":
        return rechne(e.op, this.wert(e.l, lokal, zeile), this.wert(e.r, lokal, zeile), zeile);
      case "und": {
        const l = this.wert(e.l, lokal, zeile);
        return wahrheit(l) ? this.wert(e.r, lokal, zeile) : l;
      }
      case "oder": {
        const l = this.wert(e.l, lokal, zeile);
        return wahrheit(l) ? l : this.wert(e.r, lokal, zeile);
      }
      case "vgl": {
        let links = this.wert(e.es[0], lokal, zeile);
        for (let i = 0; i < e.ops.length; i++) {
          const rechts = this.wert(e.es[i + 1], lokal, zeile);
          if (!vergleiche(e.ops[i], links, rechts, zeile)) return wahr(false);
          links = rechts;
        }
        return wahr(true);
      }
      case "idx": {
        const q = this.wert(e.e, lokal, zeile);
        const i = this.wert(e.i, lokal, zeile);
        if (i.t !== "int") throw new PyFehler("TypeError", `${q.t === "str" ? "string" : "list"} indices must be integers or slices, not ${typName(i)}`, zeile);
        if (q.t === "str") {
          const k = i.v < 0 ? q.v.length + i.v : i.v;
          if (k < 0 || k >= q.v.length) throw new PyFehler("IndexError", "string index out of range", zeile);
          return text(q.v[k]);
        }
        if (q.t === "list") {
          const k = i.v < 0 ? q.v.length + i.v : i.v;
          if (k < 0 || k >= q.v.length) throw new PyFehler("IndexError", "list index out of range", zeile);
          return q.v[k];
        }
        throw new PyFehler("TypeError", `'${typName(q)}' object is not subscriptable`, zeile);
      }
      case "aufruf":
        return this.aufruf(e.f, e.args.map((x) => this.wert(x, lokal, zeile)), zeile, lokal);
    }
  }

  private aufruf(f: string, args: Wert[], zeile: number, lokal: Map<string, Wert> | null): Wert {
    const eigene = this.funcs.get(f);
    if (eigene) {
      if (args.length < eigene.params.length) {
        const fehlend = eigene.params.slice(args.length).map((p) => `'${p}'`);
        const wort = fehlend.length === 1 ? fehlend[0] : `${fehlend.slice(0, -1).join(", ")} and ${fehlend[fehlend.length - 1]}`;
        throw new PyFehler("TypeError", `${f}() missing ${fehlend.length} required positional argument${fehlend.length === 1 ? "" : "s"}: ${wort}`, zeile);
      }
      if (args.length > eigene.params.length)
        throw new PyFehler(
          "TypeError",
          `${f}() takes ${eigene.params.length} positional argument${eigene.params.length === 1 ? "" : "s"} but ${args.length} ${args.length === 1 ? "was" : "were"} given`,
          zeile,
        );
      if (++this.tiefe > 200) throw new PyFehler("RecursionError", "maximum recursion depth exceeded", zeile);
      const neu = new Map<string, Wert>();
      eigene.params.forEach((p, i) => neu.set(p, args[i]));
      const r = this.block(eigene.body, neu);
      this.tiefe--;
      return r ? r.ret : NICHTS;
    }
    void lokal;
    switch (f) {
      case "print":
        this.out.push(args.map(zeigeWert).join(" "));
        return NICHTS;
      case "range": {
        const zahlen = args.map((a) => (a.t === "int" ? a.v : fehlerWerfen(new PyFehler("TypeError", `'${typName(a)}' object cannot be interpreted as an integer`, zeile))));
        const [von, bis, schritt] = zahlen.length === 1 ? [0, zahlen[0], 1] : [zahlen[0], zahlen[1], zahlen[2] ?? 1];
        if (schritt === 0) throw new PyFehler("ValueError", "range() arg 3 must not be zero", zeile);
        const liste: Wert[] = [];
        for (let x = von; schritt > 0 ? x < bis : x > bis; x += schritt) liste.push(ganz(x));
        return { t: "list", v: liste };
      }
      case "len": {
        const a = args[0];
        if (a?.t === "str") return ganz([...a.v].length);
        if (a?.t === "list") return ganz(a.v.length);
        throw new PyFehler("TypeError", `object of type '${a ? typName(a) : "NoneType"}' has no len()`, zeile);
      }
      case "str":
        return text(args.length ? zeigeWert(args[0]) : "");
      case "int": {
        const a = args[0];
        if (a.t === "int") return a;
        if (a.t === "float") return ganz(Math.trunc(a.v));
        if (a.t === "bool") return ganz(a.v ? 1 : 0);
        if (a.t === "str") {
          if (!/^\s*[-+]?\d+\s*$/.test(a.v)) throw new PyFehler("ValueError", `invalid literal for int() with base 10: '${a.v}'`, zeile);
          return ganz(parseInt(a.v, 10));
        }
        throw new PyFehler("TypeError", `int() argument must be a string, a real number or a bytes-like object, not '${typName(a)}'`, zeile);
      }
      case "float": {
        const a = args[0];
        if (a.t === "int" || a.t === "float") return komma(a.v);
        if (a.t === "str" && /^\s*[-+]?\d+(\.\d+)?\s*$/.test(a.v)) return komma(Number(a.v));
        throw new PyFehler("ValueError", `could not convert string to float: '${a.t === "str" ? a.v : ""}'`, zeile);
      }
      case "abs": {
        const a = args[0];
        if (a.t === "int" || a.t === "float") return { t: a.t, v: Math.abs(a.v) };
        throw new PyFehler("TypeError", `bad operand type for abs(): '${typName(a)}'`, zeile);
      }
      case "max":
      case "min": {
        const liste = args.length === 1 && args[0].t === "list" ? args[0].v : args;
        if (!liste.length) throw new PyFehler("ValueError", `${f}() arg is an empty sequence`, zeile);
        return liste.reduce((best, x) => (vergleiche(f === "max" ? ">" : "<", x, best, zeile) ? x : best));
      }
      case "sum": {
        const liste = args[0]?.t === "list" ? args[0].v : [];
        return liste.reduce((s, x) => rechne("+", s, x, zeile), ganz(0));
      }
      case "round": {
        const a = args[0];
        if (a.t === "int" || a.t === "float") return ganz(Math.round(a.v));
        throw new PyFehler("TypeError", `type ${typName(a)} doesn't define __round__ method`, zeile);
      }
      default:
        throw new PyFehler("NameError", `name '${f}' is not defined`, zeile);
    }
  }
}

function fehlerWerfen(f: PyFehler): never {
  throw f;
}

function wahrheit(w: Wert): boolean {
  switch (w.t) {
    case "int":
    case "float":
      return w.v !== 0;
    case "str":
      return w.v.length > 0;
    case "bool":
      return w.v;
    case "list":
      return w.v.length > 0;
    case "none":
      return false;
  }
}

const istZahl = (w: Wert): w is { t: "int" | "float"; v: number } => w.t === "int" || w.t === "float" || w.t === "bool";
const alsZahl = (w: Wert): number => (w.t === "bool" ? (w.v ? 1 : 0) : (w as { v: number }).v);
const istKomma = (w: Wert): boolean => w.t === "float";

function rechne(op: string, l: Wert, r: Wert, zeile: number): Wert {
  if (op === "+" && l.t === "str" && r.t === "str") return text(l.v + r.v);
  if (op === "+" && l.t === "list" && r.t === "list") return { t: "list", v: [...l.v, ...r.v] };
  if (op === "*" && ((l.t === "str" && r.t === "int") || (l.t === "int" && r.t === "str"))) {
    const s = l.t === "str" ? l.v : (r as { v: string }).v;
    const n = l.t === "int" ? l.v : (r as { v: number }).v;
    return text(s.repeat(Math.max(0, n)));
  }
  if (op === "+" && l.t === "str") throw new PyFehler("TypeError", `can only concatenate str (not "${typName(r)}") to str`, zeile);
  if (op === "*" && (l.t === "str" || r.t === "str") && !(istZahl(l) || istZahl(r)))
    throw new PyFehler("TypeError", `can't multiply sequence by non-int of type '${typName(l.t === "str" ? r : l)}'`, zeile);
  if (op === "*" && (l.t === "str" || r.t === "str") && (istKomma(l) || istKomma(r)))
    throw new PyFehler("TypeError", `can't multiply sequence by non-int of type 'float'`, zeile);
  if (!istZahl(l) || !istZahl(r)) throw new PyFehler("TypeError", `unsupported operand type(s) for ${op}: '${typName(l)}' and '${typName(r)}'`, zeile);
  const a = alsZahl(l);
  const b = alsZahl(r);
  const fl = istKomma(l) || istKomma(r);
  const mk = (v: number): Wert => (fl ? komma(v) : ganz(v));
  switch (op) {
    case "+":
      return mk(a + b);
    case "-":
      return mk(a - b);
    case "*":
      return mk(a * b);
    case "/":
      if (b === 0) throw new PyFehler("ZeroDivisionError", "division by zero", zeile);
      return komma(a / b);
    case "//":
      if (b === 0) throw new PyFehler("ZeroDivisionError", fl ? "float floor division by zero" : "integer division or modulo by zero", zeile);
      return mk(Math.floor(a / b));
    case "%":
      if (b === 0) throw new PyFehler("ZeroDivisionError", fl ? "float modulo by zero" : "integer modulo by zero", zeile);
      return mk(a - b * Math.floor(a / b));
    case "**":
      return !fl && b >= 0 ? ganz(a ** b) : komma(a ** b);
  }
  throw new PyFehler("SyntaxError", "invalid syntax", zeile);
}

function gleich(l: Wert, r: Wert): boolean {
  if (istZahl(l) && istZahl(r)) return alsZahl(l) === alsZahl(r);
  if (l.t !== r.t) return false;
  if (l.t === "str") return l.v === (r as { v: string }).v;
  if (l.t === "none") return true;
  if (l.t === "list") {
    const rv = (r as { v: Wert[] }).v;
    return l.v.length === rv.length && l.v.every((x, i) => gleich(x, rv[i]));
  }
  return false;
}

function vergleiche(op: string, l: Wert, r: Wert, zeile: number): boolean {
  switch (op) {
    case "==":
      return gleich(l, r);
    case "!=":
      return !gleich(l, r);
    case "in":
    case "not in": {
      let drin: boolean;
      if (r.t === "str" && l.t === "str") drin = r.v.includes(l.v);
      else if (r.t === "list") drin = r.v.some((x) => gleich(x, l));
      else throw new PyFehler("TypeError", `argument of type '${typName(r)}' is not iterable`, zeile);
      return op === "in" ? drin : !drin;
    }
  }
  let a: number | string;
  let b: number | string;
  if (istZahl(l) && istZahl(r)) {
    a = alsZahl(l);
    b = alsZahl(r);
  } else if (l.t === "str" && r.t === "str") {
    a = l.v;
    b = r.v;
  } else throw new PyFehler("TypeError", `'${op}' not supported between instances of '${typName(l)}' and '${typName(r)}'`, zeile);
  switch (op) {
    case "<":
      return a < b;
    case "<=":
      return a <= b;
    case ">":
      return a > b;
    default:
      return a >= b;
  }
}

/** Programm ausführen: Ausgabe, Spur und gegebenenfalls Fehler (wirft nie) */
export function laufe(quelltext: string): Lauf {
  const m = new Maschine();
  let fehler: PyFehler | undefined;
  try {
    m.block(lese(quelltext), null);
  } catch (f) {
    if (f instanceof PyFehler) fehler = f;
    else throw f;
  }
  const vars: Record<string, string> = {};
  for (const [k, v] of m.globals) vars[k] = zeigeWert(v);
  return { out: m.out, ...(fehler ? { fehler } : {}), spur: m.spur, vars };
}

/** Wert eines einzelnen Ausdrucks (z. B. `7 / 2`); wirft `PyFehler` */
export function wertVon(ausdruck: string): Wert {
  return new Maschine().wert(new AusdruckLeser(ausdruck, 1).ganz(), null, 1);
}
