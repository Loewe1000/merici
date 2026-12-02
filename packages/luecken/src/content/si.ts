// Größen mit Einheiten (Physik, auch Mathe-Größen): Einheiten lesen, auf SI zurückführen, vergleichen und benennen.
//
//   parseUnit("km/h")          → { f: 1/3.6, d: [1,0,-1,0,0,0,0] }       (Faktor zur SI-Einheit, Dimension)
//   parseQuantity("3,6 km/h")  → { si: 1, unit: { … }, value: 3.6, unitText: "km/h" }
//   sameQuantity("3,6 km/h", "1 m/s")  → true
//   dimName([2,1,-3,0,0,0,0])  → "Leistung"
//
// Schreibweisen, die die Kinder tippen: Mal als „·“, „*“, „⋅“ oder Leerzeichen, geteilt als „/“ (einmal; danach alles im
// Nenner) oder mit Klammer „kg/(m·s²)“, Hochzahlen „²“, „³“, „⁻¹“, „^2“, „^-1“, Ohm als „Ω“ oder „Ohm“, Mikro als „µ“, „μ“
// oder „u“. Zahlen mit Komma, Leerzeichen als Tausender-Trenner, „2,5·10^3“, „2,5 · 10⁻⁴“, „2,5e3“.
// Grad Celsius ist nur als Temperaturdifferenz gleich Kelvin (Δϑ in °C = ΔT in K); absolute Temperaturen umrechnen die
// Aufgaben selbst.

/** Dimension als Hochzahlen der Basisgrößen m, kg, s, A, K, mol, cd */
export type Dim = readonly [number, number, number, number, number, number, number];
/** Einheit: Faktor zur SI-Einheit gleicher Dimension */
export interface Unit { f: number; d: Dim }

const D = (m = 0, kg = 0, s = 0, A = 0, K = 0, mol = 0, cd = 0): Dim => [m, kg, s, A, K, mol, cd];
const NONE = D();

/** Einheiten ohne Vorsatz (Symbol → Einheit); vorsatzfähig = darf mit Vorsatz stehen */
const UNITS: Record<string, { u: Unit; prefix: boolean }> = {
  m: { u: { f: 1, d: D(1) }, prefix: true },
  g: { u: { f: 1e-3, d: D(0, 1) }, prefix: true },
  t: { u: { f: 1e3, d: D(0, 1) }, prefix: false },
  s: { u: { f: 1, d: D(0, 0, 1) }, prefix: true },
  min: { u: { f: 60, d: D(0, 0, 1) }, prefix: false },
  h: { u: { f: 3600, d: D(0, 0, 1) }, prefix: false },
  d: { u: { f: 86400, d: D(0, 0, 1) }, prefix: false },
  a: { u: { f: 365.25 * 86400, d: D(0, 0, 1) }, prefix: false },
  A: { u: { f: 1, d: D(0, 0, 0, 1) }, prefix: true },
  K: { u: { f: 1, d: D(0, 0, 0, 0, 1) }, prefix: true },
  "°C": { u: { f: 1, d: D(0, 0, 0, 0, 1) }, prefix: false },
  mol: { u: { f: 1, d: D(0, 0, 0, 0, 0, 1) }, prefix: true },
  cd: { u: { f: 1, d: D(0, 0, 0, 0, 0, 0, 1) }, prefix: false },
  lx: { u: { f: 1, d: D(-2, 0, 0, 0, 0, 0, 1) }, prefix: true },
  N: { u: { f: 1, d: D(1, 1, -2) }, prefix: true },
  J: { u: { f: 1, d: D(2, 1, -2) }, prefix: true },
  W: { u: { f: 1, d: D(2, 1, -3) }, prefix: true },
  Pa: { u: { f: 1, d: D(-1, 1, -2) }, prefix: true },
  bar: { u: { f: 1e5, d: D(-1, 1, -2) }, prefix: true },
  C: { u: { f: 1, d: D(0, 0, 1, 1) }, prefix: true },
  V: { u: { f: 1, d: D(2, 1, -3, -1) }, prefix: true },
  "Ω": { u: { f: 1, d: D(2, 1, -3, -2) }, prefix: true },
  F: { u: { f: 1, d: D(-2, -1, 4, 2) }, prefix: true },
  H: { u: { f: 1, d: D(2, 1, -2, -2) }, prefix: true },
  T: { u: { f: 1, d: D(0, 1, -2, -1) }, prefix: true },
  Wb: { u: { f: 1, d: D(2, 1, -2, -1) }, prefix: true },
  Hz: { u: { f: 1, d: D(0, 0, -1) }, prefix: true },
  Bq: { u: { f: 1, d: D(0, 0, -1) }, prefix: true },
  Gy: { u: { f: 1, d: D(2, 0, -2) }, prefix: true },
  Sv: { u: { f: 1, d: D(2, 0, -2) }, prefix: true },
  eV: { u: { f: 1.602176634e-19, d: D(2, 1, -2) }, prefix: true },
  l: { u: { f: 1e-3, d: D(3) }, prefix: true },
  L: { u: { f: 1e-3, d: D(3) }, prefix: true },
  cal: { u: { f: 4.1868, d: D(2, 1, -2) }, prefix: true },
  u: { u: { f: 1.66053906660e-27, d: D(0, 1) }, prefix: false },
  "%": { u: { f: 0.01, d: NONE }, prefix: false },
  "°": { u: { f: Math.PI / 180, d: NONE }, prefix: false },
  rad: { u: { f: 1, d: NONE }, prefix: false },
};

/** Schreibvarianten, die vor dem Lesen ersetzt werden */
const ALIASES: [RegExp, string][] = [
  [/Ohm/g, "Ω"],
  [/Ω/g, "Ω"], // Ohm-Zeichen U+2126 → Omega
  [/μ/g, "µ"],
  [/℃/g, "°C"],
  [/Liter/g, "l"],
  [/Std\.?/g, "h"],
];

const PREFIXES: Record<string, number> = {
  Y: 1e24, Z: 1e21, E: 1e18, P: 1e15, T: 1e12, G: 1e9, M: 1e6, k: 1e3, h: 1e2, da: 1e1,
  d: 1e-1, c: 1e-2, m: 1e-3, "µ": 1e-6, u: 1e-6, n: 1e-9, p: 1e-12, f: 1e-15, a: 1e-18,
};

const SUPERS: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };

const mulDim = (a: Dim, b: Dim, k = 1): Dim => a.map((x, i) => x + k * b[i]!) as unknown as Dim;
const powUnit = (u: Unit, p: number): Unit => ({ f: u.f ** p, d: u.d.map((x) => x * p) as unknown as Dim });
const mulUnit = (a: Unit, b: Unit): Unit => ({ f: a.f * b.f, d: mulDim(a.d, b.d) });
const ONE: Unit = { f: 1, d: NONE };

/** ein einzelnes Symbol mit oder ohne Vorsatz („kW“, „µA“, „min“); null = unbekannt */
function symbol(sym: string): Unit | null {
  const exact = UNITS[sym];
  if (exact) return exact.u;
  // längster Vorsatz zuerst („da“ vor „d“)
  for (const [p, f] of Object.entries(PREFIXES).sort((a, b) => b[0].length - a[0].length)) {
    if (!sym.startsWith(p)) continue;
    const base = UNITS[sym.slice(p.length)];
    if (base?.prefix) return { f: base.u.f * f, d: base.u.d };
  }
  return null;
}

/**
 * zusammengeschriebene Einheiten („kWh“, „Nm“, „As“, „Vs“): erst als ein Symbol, sonst ein Symbol (auch mit Vorsatz) und
 * dahinter eine Einheit OHNE Vorsatz. So wird „mps“ nicht zu „m·ps“ (Pikosekunde) gelesen.
 */
function glued(sym: string): Unit | null {
  const one = symbol(sym);
  if (one) return one;
  for (let i = 1; i < sym.length; i++) {
    const head = symbol(sym.slice(0, i));
    const tail = UNITS[sym.slice(i)]?.u;
    if (head && tail) return mulUnit(head, tail);
  }
  return null;
}

/**
 * Einheit lesen; null bei Unbekanntem oder fehlerhafter Schreibweise. Leerer Text = ohne Einheit (Faktor 1, keine Dimension).
 */
export function parseUnit(text: string): Unit | null {
  let s = text.trim();
  for (const [re, to] of ALIASES) s = s.replace(re, to);
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (m) => "^" + [...m].map((c) => SUPERS[c]).join(""));
  if (!s) return ONE;
  let pos = 0;
  const peek = () => s[pos];
  const space = () => { while (s[pos] === " ") pos++; };
  // Faktor: Symbol oder Klammer, dann optional ^Hochzahl
  const factor = (): Unit | null => {
    space();
    let u: Unit | null;
    if (peek() === "(") {
      pos++;
      u = product();
      space();
      if (peek() !== ")") return null;
      pos++;
    } else if (/^1(?!\d)/.test(s.slice(pos))) {
      // „1/s“
      pos++;
      u = ONE;
    } else {
      const m = /^(°C|°|%|[A-Za-zΩµ]+)/.exec(s.slice(pos));
      if (!m) return null;
      pos += m[0].length;
      u = glued(m[0]);
    }
    if (!u) return null;
    space();
    if (peek() === "^") {
      pos++;
      // „^2“ oder „^(-1)“; eine Klammer nur zusammen mit ihrer öffnenden (sonst gehört „)“ zum Nenner: „(m)/(s^2)“)
      const m = /^(?:\((-?\d+)\)|(-?\d+))/.exec(s.slice(pos));
      if (!m) return null;
      pos += m[0].length;
      u = powUnit(u, Number(m[1] ?? m[2]));
    }
    return u;
  };
  // Produkt mit · * ⋅ oder Leerzeichen; „/“ teilt durch den nächsten Faktor und alles danach (Schulschreibweise m/s²)
  const product = (): Unit | null => {
    let u = factor();
    if (!u) return null;
    for (;;) {
      space();
      const c = peek();
      if (c === undefined || c === ")") return u;
      if (c === "/") {
        pos++;
        const rest = product();
        if (!rest) return null;
        return mulUnit(u, powUnit(rest, -1));
      }
      if (c === "·" || c === "*" || c === "⋅") pos++;
      const next = factor();
      if (!next) return null;
      u = mulUnit(u, next);
    }
  };
  const u = product();
  space();
  return u && pos === s.length ? u : null;
}

/** Zahl lesen: Komma oder Punkt, Leerzeichen als Trenner, Zehnerpotenz („2,5·10^3“, „2,5 · 10⁻⁴“, „2,5e3“); null = keine Zahl */
export function parseNumber(text: string): number | null {
  let s = text.trim().replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (m) => "^" + [...m].map((c) => SUPERS[c]).join("")).replace(/−/g, "-");
  const pow = /^(.*?)\s*[·*⋅x×]\s*10\s*\^\s*\(?(-?\d+)\)?$/.exec(s);
  let exp = 0;
  if (pow) { s = pow[1]!; exp = Number(pow[2]); }
  s = s.replace(/\s+/g, "");
  if (/^[-+]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, ""); // 1.500,5 (Tausenderpunkte)
  s = s.replace(",", ".");
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
  return Number(s) * 10 ** exp;
}

export interface Quantity {
  /** Wert in SI-Einheiten */
  si: number;
  /** eingegebene Maßzahl und Einheit */
  value: number;
  unit: Unit;
  unitText: string;
}

/** Größe „3,6 km/h“ oder „2,5·10^3 J“ lesen: Zahl, dann Einheit (Leerzeichen dazwischen ist erlaubt, aber nicht nötig) */
export function parseQuantity(text: string): Quantity | null {
  const t = text.trim();
  // Zahl ist der längste Anfang, der als Zahl lesbar ist und hinter dem eine lesbare Einheit steht
  for (let i = t.length; i > 0; i--) {
    const num = parseNumber(t.slice(0, i));
    if (num === null) continue;
    const unitText = t.slice(i).trim();
    const unit = parseUnit(unitText);
    if (unit) return { si: num * unit.f, value: num, unit, unitText };
  }
  return null;
}

export const sameDim = (a: Dim, b: Dim) => a.every((x, i) => x === b[i]);

/** Wert in eine Zieleinheit umrechnen; null, wenn die Dimension nicht passt */
export function convert(value: number, from: string, to: string): number | null {
  const a = parseUnit(from), b = parseUnit(to);
  if (!a || !b || !sameDim(a.d, b.d)) return null;
  return (value * a.f) / b.f;
}

/** Benannte Dimensionen (für Rückmeldungen „Das ist eine Energie, gesucht ist eine Leistung“) */
const NAMES: [Dim, string][] = [
  [NONE, "Zahl ohne Einheit"],
  [D(1), "Länge"],
  [D(2), "Fläche"],
  [D(3), "Volumen"],
  [D(0, 1), "Masse"],
  [D(0, 0, 1), "Zeit"],
  [D(0, 0, 0, 1), "Stromstärke"],
  [D(0, 0, 0, 0, 1), "Temperatur"],
  [D(1, 0, -1), "Geschwindigkeit"],
  [D(1, 0, -2), "Beschleunigung"],
  [D(1, 1, -2), "Kraft"],
  [D(2, 1, -2), "Energie"],
  [D(2, 1, -3), "Leistung"],
  [D(-1, 1, -2), "Druck"],
  [D(-3, 1), "Dichte"],
  [D(1, 1, -1), "Impuls"],
  [D(0, 0, -1), "Frequenz"],
  [D(0, 0, 1, 1), "Ladung"],
  [D(2, 1, -3, -1), "Spannung"],
  [D(2, 1, -3, -2), "Widerstand"],
  [D(-2, -1, 4, 2), "Kapazität"],
  [D(2, 1, -2, -2), "Induktivität"],
  [D(0, 1, -2, -1), "magnetische Flussdichte"],
  [D(2, 1, -2, -1), "magnetischer Fluss"],
  [D(1, 1, -3, -1), "elektrische Feldstärke"],
  [D(0, 1, -2), "Federkonstante"],
  [D(1, 0, -2), "Ortsfaktor"],
  [D(2, 0, -2, 0, -1), "spezifische Wärmekapazität"],
  [D(2, 1, -1), "Wirkung (Planck)"],
  [D(0, -1, 1, 1), "spezifische Ladung"],
];

/** Name der Dimension („Leistung“) oder null, wenn sie keinen gebräuchlichen Namen hat. Ortsfaktor und Beschleunigung teilen
 *  sich eine Dimension: der erste Treffer zählt (Beschleunigung). */
export function dimName(d: Dim): string | null {
  return NAMES.find(([n]) => sameDim(n, d))?.[1] ?? null;
}

/** Relative Abweichung |a − b| / |b| (b = 0: absolute Abweichung) */
export const relDiff = (a: number, b: number) => (b === 0 ? Math.abs(a) : Math.abs(a - b) / Math.abs(b));

export type QuantityVerdict =
  | { ok: true }
  | { ok: false; why: "zahl" | "einheit-unbekannt" | "einheit-fehlt" | "dimension" | "zieleinheit" | "wert"; detail?: string };

/**
 * Eingabe gegen erwartete Größe prüfen.
 * expected = SI-Wert und Einheit der Lösung (z. B. { value: 25, unit: "m/s" }); tol = relative Toleranz (Standard 1 %);
 * unit = „exact“ verlangt genau die Einheit der Lösung (Aufgabe „in kWh“), sonst zählt jede Einheit gleicher Dimension.
 */
export function checkQuantity(input: { value: string; unit: string }, expected: { value: number; unit: string }, opts: { tol?: number; unit?: "any" | "exact" } = {}): QuantityVerdict {
  const value = parseNumber(input.value);
  if (value === null) return { ok: false, why: "zahl" };
  const want = parseUnit(expected.unit);
  if (!want) throw new Error(`checkQuantity: Einheit der Lösung unbekannt: ${expected.unit}`);
  const unitText = input.unit.trim();
  if (!unitText && !sameDim(want.d, NONE)) return { ok: false, why: "einheit-fehlt" };
  const got = parseUnit(unitText);
  if (!got) return { ok: false, why: "einheit-unbekannt", detail: unitText };
  if (!sameDim(got.d, want.d)) {
    const name = dimName(got.d);
    return { ok: false, why: "dimension", detail: name ?? undefined };
  }
  // „genau diese Einheit“: gleicher Faktor (km/h, (km)/(h) aus MathLive und km·h⁻¹ sind dieselbe Einheit)
  if (opts.unit === "exact" && relDiff(got.f, want.f) > 1e-9) return { ok: false, why: "zieleinheit", detail: expected.unit };
  if (relDiff(value * got.f, expected.value * want.f) > (opts.tol ?? 0.01)) return { ok: false, why: "wert" };
  return { ok: true };
}

/** Einheitentext vereinheitlichen (Vergleich „genau diese Einheit“): Aliasse, Hochzahlen, Malzeichen */
export function normUnit(text: string): string {
  let s = text.trim();
  for (const [re, to] of ALIASES) s = s.replace(re, to);
  return s.replace(/\^2/g, "²").replace(/\^3/g, "³").replace(/\^-1/g, "⁻¹").replace(/\s*[*⋅]\s*|\s+/g, "·").replace(/·?\/·?/g, "/");
}

// ---------------------------------------------------------------------------
// Einheiten als Formel (MathLive): „m/s²“ wird als Bruch gesetzt, nur in Ausnahmefällen mit Schrägstrich.

const LATEX_SYMBOLS: Record<string, string> = { "Ω": "\\Omega ", "µ": "\\mu ", "°": "^{\\circ}", "%": "\\%" };

/** ein Faktor wie „km“, „s²“, „s^-1“, „Ω“ als LaTeX (aufrecht) */
function factorLatex(f: string): string {
  const m = /^(.*?)(\^\(?(-?\d+)\)?|([⁻]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+))?$/.exec(f.trim())!;
  const base = m[1]!;
  const exp = m[3] ?? (m[4] ? [...m[4]].map((c) => SUPERS[c]).join("") : "");
  const body = base === "1" ? "1" : base === "°C" ? "^{\\circ}\\mathsf{C}" : base === "°" || base === "%" ? LATEX_SYMBOLS[base]! : `\\mathsf{${[...base].map((c) => LATEX_SYMBOLS[c] ?? c).join("")}}`;
  return exp ? `${body}^{${exp}}` : body;
}

/** Faktoren eines Produkts (getrennt durch ·, *, ⋅ oder Leerzeichen; Klammern außen weg) */
const productFactors = (text: string): string[] => text.trim().replace(/^\((.*)\)$/, "$1").split(/\s*[·*⋅]\s*|\s+/).filter(Boolean);

/**
 * Einheit als LaTeX für MathLive (serifenlos, aufrecht): „m/s²“ → \frac{\mathsf{m}}{\mathsf{s}^{2}}, „J/(kg·K)“ →
 * \frac{\mathsf{J}}{\mathsf{kg}\cdot\mathsf{K}}, „kWh“ → \mathsf{kWh}. slash = true setzt den Schrägstrich (Ausnahme, z. B. im Fließtext).
 */
export function unitToLatex(text: string, opts: { slash?: boolean } = {}): string {
  let s = text.trim();
  for (const [re, to] of ALIASES) s = s.replace(re, to);
  if (!s) return "";
  const cut = s.indexOf("/");
  const prod = (part: string) => productFactors(part).map(factorLatex).join("\\cdot ");
  if (cut < 0) return prod(s);
  const num = prod(s.slice(0, cut)) || "1";
  const den = prod(s.slice(cut + 1));
  return opts.slash ? `${num}/${den}` : `\\frac{${num}}{${den}}`;
}

/** LaTeX aus dem MathLive-Feld in Einheitentext für parseUnit: \frac{km}{h} → (km)/(h), \Omega → Ω, ^{2} → ^2 */
export function unitLatexToText(latex: string): string {
  let s = latex
    .replace(/\^\{\\circ\}|\^\\circ|\\degree/g, "°")
    .replace(/\\Omega\s*/g, "Ω").replace(/\\mu\s*/g, "µ").replace(/\\%/g, "%")
    .replace(/\s*\\(?:cdot|times)\s*/g, "·")
    .replace(/\\[,;:! ]|~/g, " ");
  // Hüllen und Hochzahlen von innen nach außen auflösen, dann Brüche (innerste zuerst)
  for (let guard = 0; guard < 20; guard++) {
    const before = s;
    s = s
      .replace(/\\(?:mathrm|text|mathsf|operatorname|mathit)\{([^{}]*)\}/g, "$1")
      .replace(/\^\{([^{}]*)\}/g, "^($1)")
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/, "($1)/($2)");
    if (s === before) break;
  }
  return s.replace(/\^\((-?\d+)\)/g, "^$1").replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
}
