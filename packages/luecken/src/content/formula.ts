// Klartext-Rechnungen → Formel (TeX → MathML), zentral beim Anzeigen – die Generatoren schreiben weiter Klartext
// („G = 12 dm · 5 dm : 2 = 30 dm²“, „c = √(a² + b²)“, „(p/2)² − q“), Text-Ausgaben (MCP, Aufgaben-Dump) bleiben damit
// unverändert lesbar.
//
// • formulaParts(text, "calc"): Rechenzeile im Lösungsweg (worked.calc). Die ganze Zeile wird zur Formel, wenn sie eine
//   ist; Beschriftungen („Flur:“, „Schritt 1:“) und Nachsätze („, also …“, „– falsch“) bleiben Text. Zählwörter direkt
//   hinter einer Zahl („20 Quadrate“) und Bindewörter zwischen zwei Formelteilen („10 % von 40“, „1 Rest 8“) stehen als
//   \text in der Formel.
// • formulaParts(text, "text"): Fließtext (Tipp, Erklärung, Rückmeldung, Lösungsweg-Satz). Nur eindeutige Formelstellen
//   werden gesetzt: Wurzel, Hochzahl, ^, Buchstabenbruch (a/b, α/360°), Gleichung mit Variablen („x = 3“) und
//   Zahlenketten mit Rechenzeichen und „=“ („12 · 5 : 2 = 30“). Alles andere bleibt Text.
// • Lange Ketten werden vor jedem „=“ (oberste Ebene) in eigene Formel-Stücke geteilt – so darf die Zeile auf schmalen
//   Bildschirmen umbrechen (MathML bricht in Chromium/Safari nicht selbst um).
//
// Einheiten stehen aufrecht mit kleinem Abstand: 30\,\text{dm}^2; Grad als ^\circ, Prozent als \,\%.

/** Ergebnis-Stück: Text (bleibt RichText) oder Formel (TeX-Stücke, zwischen denen umgebrochen werden darf) */
/**
 * Formel-Teil: Abschnitte (getrennt vor „=“, „≈“ der obersten Ebene) aus Gruppen (vor „+“, „−“) aus Stücken (vor „·“, „:“).
 * Umbrochen wird streng in dieser Reihenfolge (formulaText.tsx): passt die Kette nicht in die Zeile, beginnt jeder Abschnitt
 * eine eigene Zeile; ist ein Abschnitt allein zu breit, bricht er vor „+“/„−“, eine Gruppe allein erst vor „·“/„:“.
 */
export type FormulaPart = { text: string } | { tex: string[][][] };

type Kind =
  | "num" | "unit" | "var" | "fn" | "op" | "slash" | "rel" | "open" | "close" | "sup" | "sub" | "caret" | "root"
  | "misc" | "tex" | "bar" | "comma" | "word" | "sep" | "bold";

interface Tok {
  k: Kind;
  raw: string;
  tex: string;
  start: number;
  end: number;
  /** Leerraum davor */
  sp: boolean;
  bold?: boolean;
  /** Wort, das in einer Rechenzeile als \text mitlaufen darf (Zählwort hinter einer Zahl oder Bindewort) */
  glue?: "noun" | "link";
  /** Hochzahl/Wurzel-Index als Zahl/Buchstabe (für ³√) */
  plain?: string;
}

// ---------------------------------------------------------------------------
// Wortlisten

/** Einheiten hinter einer Zahl (aufrecht gesetzt); längere zuerst */
const UNITS = [
  "km/h", "m/s", "€/kg", "€/l", "€/m²", "g/cm³", "kg/m³", "l/m²", "km/l", "l/km", "m/min", "km/min",
  "mm", "cm", "dm", "km", "m", "µm", "nm", "ha", "a", "mℓ", "ml", "cl", "dl", "hl", "ℓ", "l",
  "mg", "kg", "g", "t", "ms", "min", "h", "s", "€", "ct", "Cent", "Euro", "°C", "%", "‰", "°",
  "kWh", "kW", "W", "Wh", "MB", "GB", "kB", "TB", "LE", "FE", "VE", "ME", "GE",
];
/** Einheiten, die auch ohne Zahl davor als Einheit gelten („in cm²“) – nie als Variable */
const UNIT_WORDS = new Set(["mm", "cm", "dm", "km", "ml", "mℓ", "cl", "dl", "hl", "mg", "kg", "ha", "ct", "km/h", "m/s", "min", "kWh", "kW"]);
/** Funktionsnamen */
const FUNCS: Record<string, string> = {
  sin: "\\sin", cos: "\\cos", tan: "\\tan", ln: "\\ln", log: "\\log", lg: "\\lg", exp: "\\exp", lim: "\\lim",
  max: "\\max", min: "\\min", det: "\\det", ggT: "\\operatorname{ggT}", kgV: "\\operatorname{kgV}", Var: "\\operatorname{Var}",
};
/** kurze deutsche Wörter (nie Variablen) */
const SHORT_WORDS = new Set(["zu", "je", "um", "in", "an", "da", "es", "ob", "im", "am", "so", "wo", "du", "er", "ja", "ab", "auf", "aus", "bei", "mit", "von", "vom", "zum", "zur", "und", "oder", "ist", "sind", "die", "der", "das", "den", "dem", "des", "ein", "eine", "also", "dann", "nach", "pro", "mal", "Rest"]);
/** Endungen hinter Ziffern („10er“, „3fach“) – Wort, kein Produkt */
const DIGIT_SUFFIX = /^(?:er|ern|es|fach|mal|te|ten|ter|tes|tel|stel|ste|sten|ster)$/;
/** Bindewörter, die in einer Rechenzeile zwischen zwei Formelteilen stehen dürfen */
const LINK_WORDS = new Set(["von", "Rest", "mal", "pro", "je", "zu"]);

const SUP_MAP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+", "ⁿ": "n", "ˣ": "x", "ᵃ": "a", "ᵇ": "b", "ᵏ": "k", "ᵐ": "m", "ᵗ": "t", "⁽": "(", "⁾": ")" };
const SUB_MAP: Record<string, string> = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "₊": "+", "₋": "-", "ₐ": "a", "ₑ": "e", "ₒ": "o", "ₓ": "x", "ₙ": "n", "ₖ": "k", "ᵢ": "i", "ⱼ": "j", "ₘ": "m", "ₛ": "s", "ₜ": "t", "ₚ": "p", "ᵣ": "r", "ₕ": "h", "ₗ": "l" };
const SUP_RE = /^[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿˣᵃᵇᵏᵐᵗ⁽⁾]+/;
const SUB_RE = /^[₀₁₂₃₄₅₆₇₈₉₊₋ₐₑₒₓₙₖᵢⱼₘₛₜₚᵣₕₗ]+/;
const VULGAR: Record<string, string> = { "½": "\\frac{1}{2}", "⅓": "\\frac{1}{3}", "⅔": "\\frac{2}{3}", "¼": "\\frac{1}{4}", "¾": "\\frac{3}{4}", "⅕": "\\frac{1}{5}", "⅙": "\\frac{1}{6}", "⅛": "\\frac{1}{8}" };
const GREEK: Record<string, string> = {
  α: "\\alpha", β: "\\beta", γ: "\\gamma", δ: "\\delta", ε: "\\varepsilon", η: "\\eta", θ: "\\theta", λ: "\\lambda", μ: "\\mu",
  π: "\\pi", ρ: "\\rho", σ: "\\sigma", τ: "\\tau", φ: "\\varphi", ϕ: "\\varphi", ω: "\\omega", Δ: "\\Delta", Σ: "\\Sigma", Ω: "\\Omega", Φ: "\\Phi",
};
const OPS: Record<string, string> = { "+": "+", "−": "-", "-": "-", "·": "\\cdot", "⋅": "\\cdot", "×": "\\times", "*": "\\cdot", ":": "\\mathbin{:}", "±": "\\pm", "∓": "\\mp", "∩": "\\cap", "∪": "\\cup" };
const RELS: Record<string, string> = {
  "=": "=", "≈": "\\approx", "≠": "\\ne", "<": "<", ">": ">", "≤": "\\le", "≥": "\\ge", "≙": "\\mathrel{\\hat{=}}", "→": "\\rightarrow",
  "⇒": "\\Rightarrow", "⇔": "\\Leftrightarrow", "∈": "\\in", "∉": "\\notin", "≡": "\\equiv", "↦": "\\mapsto", "⊥": "\\perp", "∥": "\\parallel",
};
const MISC: Record<string, string> = { "…": "\\ldots", "∞": "\\infty", "∠": "\\angle", "′": "'", "″": "''", "%": "\\%", "°": "^{\\circ}" };

const escapeText = (text: string) => text.replace(/[\\{}$&#^_%~]/g, (ch) => (ch === "\\" ? "\\backslash " : `\\${ch}`));
const unitTex = (unit: string, bold: boolean) => {
  const t = bold ? "\\textbf" : "\\text";
  if (unit === "%") return "\\,\\%";
  if (unit === "°") return "^{\\circ}";
  if (unit === "°C") return `\\,{}^{\\circ}${t}{C}`;
  const m = unit.match(/^(.*?)([²³])?$/)!;
  return `\\,${t}{${escapeText(m[1])}}${m[2] ? `^{${m[2] === "²" ? 2 : 3}}` : ""}`;
};
const numTex = (raw: string) => {
  // Periodenstrich (U+0305 hinter Ziffern) über zusammenhängende Ziffern
  let out = raw.replace(",", "{,}").replace(/[ \u00A0\u202F\u2009]/g, "\\,");
  out = out.replace(/((?:\d\u0305)+)/g, (run) => `\\overline{${run.replace(/\u0305/g, "")}}`);
  return out;
};

// ---------------------------------------------------------------------------
// Zerlegen

function tokenize(text: string, mode: "calc" | "text"): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  let sp = false;
  let bold = false;
  const push = (k: Kind, raw: string, tex: string, extra: Partial<Tok> = {}) => {
    toks.push({ k, raw, tex, start: i, end: i + raw.length, sp, bold, ...extra });
    i += raw.length;
    sp = false;
  };
  const prev = () => toks[toks.length - 1];
  while (i < text.length) {
    const rest = text.slice(i);
    const ch = rest[0];
    if (/\s/.test(ch)) { if (ch === "\n") { push("sep", ch, ""); continue; } sp = true; i++; continue; }
    if (rest.startsWith("**")) { bold = !bold; push("bold", "**", ""); continue; }
    if (ch === "$") {
      const m = rest.match(/^\$([^$\n]+)\$/);
      if (m && mode === "calc") { push("tex", m[0], `{${m[1]}}`); continue; }
      push("sep", ch, ""); continue;
    }
    // Datum, Uhrzeit, Dezimalpunkt, Tabellen-Zellen: Text
    let m = rest.match(/^\d+(?:[.:]\d+)+\.?/) ?? rest.match(/^[A-Z]{1,3}\d+(?![\d,])/) ?? rest.match(/^\d+-[\p{L}\d²³]+(?:-[\p{L}\d²³]+)*/u);
    if (m) { push("word", m[0], ""); continue; }
    // Ordnungszahl am Anfang („4. die Treffer zählen“)
    if (i === 0 && (m = rest.match(/^\d+\.(?=\s)/))) { push("word", m[0], ""); continue; }
    // gemischte Zahl „2 1/3“ (nicht „12 345“-Gruppen)
    m = rest.match(/^(\d{1,3})[ \u00A0\u202F](\d+)\/(\d+)(?![\d,\/])/);
    if (m && !(prev() && (prev().k === "num" || prev().k === "slash"))) {
      push("num", m[0], `${m[1]}\\frac{${m[2]}}{${m[3]}}`, { plain: "frac" });
      continue;
    }
    m = rest.match(/^(?:\d\u0305?)+(?:[ \u00A0\u202F\u2009]\d{3}(?![\d\/]))*(?:,(?:\d\u0305?)+)?/);
    if (m) {
      const after = text.slice(i + m[0].length);
      const suffix = after.match(/^[a-zäöüß]+/);
      if (suffix && DIGIT_SUFFIX.test(suffix[0])) { push("word", m[0] + suffix[0], ""); continue; }
      push("num", m[0], numTex(m[0]));
      continue;
    }
    if (VULGAR[ch]) { push("num", ch, VULGAR[ch], { plain: "frac" }); continue; }
    // Bruch mit Bruchstrich U+2044 („⁴⁄₃“): eine Zahl, kein Exponent am Zeichen davor
    if ((m = rest.match(/^([⁰¹²³⁴⁵⁶⁷⁸⁹]+)⁄([₀₁₂₃₄₅₆₇₈₉]+)/))) {
      const num = [...m[1]].map((c) => SUP_MAP[c]).join(""), den = [...m[2]].map((c) => "₀₁₂₃₄₅₆₇₈₉".indexOf(c)).join("");
      push("num", m[0], `\\frac{${num}}{${den}}`, { plain: "frac" });
      continue;
    }
    if ((m = rest.match(SUP_RE))) { const body = [...m[0]].map((c) => SUP_MAP[c]).join(""); push("sup", m[0], `^{${body}}`, { plain: body }); continue; }
    if ((m = rest.match(SUB_RE))) { const body = [...m[0]].map((c) => SUB_MAP[c]).join(""); push("sub", m[0], `_{${body}}`); continue; }
    if (ch === "_" && prev() && /^(?:var|close|tex)$/.test(prev().k)) {
      m = rest.match(/^_(?:\{([^{}]+)\}|([A-Za-z0-9]+))/);
      if (m) { const body = m[1] ?? m[2]; push("sub", m[0], `_{${/^[A-Za-zÄÖÜäöüß]{2,}$/.test(body) ? `\\text{${body}}` : body}}`); continue; }
    }
    if (ch === "^") { push("caret", ch, "^"); continue; }
    // Einheit hinter Zahl (mit Leerzeichen; % und ° auch ohne)
    const p = prev();
    if (p && (p.k === "num" || (p.k === "close" && mode === "calc") || (p.k === "bold" && toks[toks.length - 2]?.k === "num"))) {
      const unit = matchUnit(rest);
      if (unit && (sp || unit === "%" || unit === "°" || unit === "‰" || unit === "°C")) { push("unit", unit, unitTex(unit, bold)); continue; }
    }
    // Kleinbuchstabe + Ziffern direkt („u12“) → Index (nur Rechenzeile)
    if (mode === "calc" && (m = rest.match(/^([a-z])(\d+)(?![\d,\p{L}])/u))) { push("var", m[0], `${m[1]}_{${m[2]}}`); continue; }
    // Wörter und Buchstaben
    m = rest.match(/^[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß\u0304\u0305]*/);
    if (m) {
      const word = m[0];
      // Wortverbindung mit Bindestrich („x-Achse“, „Euro-Münze“)
      const hy = rest.match(/^[\p{L}\u0304\u0305]+(?:-[\p{L}\d²³]+)+/u);
      if (hy) { push("word", hy[0], ""); continue; }
      // Abkürzungen „z. B.“, „d. h.“
      const ab = rest.match(/^[a-zA-Z]\.[ \u00A0\u202F]?[a-zA-Z]\./);
      if (ab) { push("word", ab[0], ""); continue; }
      const attached = !!p && !sp && (p.k === "num" || p.k === "close" || p.k === "var");
      const letters = word.replace(/[\u0304\u0305]/g, "");
      // Einheit ohne Zahl („in cm²“, „km/h“)
      const unitWord = rest.match(/^(?:km\/h|m\/s|[a-zA-Zℓ]+)(?:[²³])?/)?.[0] ?? "";
      if (!attached && UNIT_WORDS.has(unitWord.replace(/[²³]$/, ""))) { push("word", unitWord, ""); continue; }
      // „m²“ allein ist eine Einheit („pro m²“) – außer in einer Rechnung („m² + h² = q²“)
      if (!attached && /^m[²³]$/.test(unitWord) && !/^\s*[+−\-·:=<>≈]/.test(text.slice(i + unitWord.length))) { push("word", unitWord, ""); continue; }
      if (FUNCS[letters] && /^\s*[(\dA-Za-zα-ω_₀-₉]/.test(text.slice(i + word.length)) && !(letters === "min" && p?.k === "num")) { push("fn", word, FUNCS[letters] + " "); continue; }
      if (letters.length === 1) {
        // einzelner Buchstabe (mit Querstrich: x\u0304, Ē)
        const bar = word.length > 1;
        let tex = GREEK[letters] ?? letters;
        if (bold) tex = `\\boldsymbol{${tex}}`;
        if (bar) tex = word.includes("\u0304") && /[a-z]/.test(letters) ? `\\bar{${tex}}` : `\\overline{${tex}}`;
        // Vektorpfeil dahinter
        if (text[i + word.length] === "\u20D7") { push("var", word + "\u20D7", `\\vec{${tex}}`); continue; }
        push("var", word, tex);
        continue;
      }
      // Strecke im Fließtext nur mit Hochzahl/Strich oder direkt vor „=“: „SZ² = …“, „AB = 5 cm“
      if (mode === "text" && /^[A-Z]{2}$/.test(letters) && /^(?:[²³′]|\s*[=≈]\s*[\d(√])/.test(text.slice(i + word.length)) && p?.k !== "word") { push("var", word, letters); continue; }
      if (/^[A-Z]{2}$/.test(letters) && text[i + word.length] === "\u20D7") { push("var", word + "\u20D7", `\\overrightarrow{${letters}}`); continue; }
      if (/^[a-z]{2,4}$/.test(letters) && attached && !SHORT_WORDS.has(letters)) { push("var", word, letters); continue; }
      if (mode === "calc" && /^[a-z]{2}$/.test(letters) && !SHORT_WORDS.has(letters)) { push("var", word, letters); continue; }
      // Strecke „AB“, „ZB′“ (Rechenzeile)
      if (mode === "calc" && /^[A-Z]{2}$/.test(letters)) { push("var", word, letters); continue; }
      const link = LINK_WORDS.has(letters) ? "link" : /^[A-ZÄÖÜ][a-zäöüß]{2,}$/.test(letters) && p?.k === "num" && sp ? "noun" : undefined;
      push("word", word, `\\text{${escapeText(word)}}`, link ? { glue: link } : {});
      continue;
    }
    if (GREEK[ch]) { push("var", ch, bold ? `\\boldsymbol{${GREEK[ch]}}` : GREEK[ch]); continue; }
    if (ch === "√" || ch === "∛" || ch === "∜") { push("root", ch, ch === "√" ? "" : ch === "∛" ? "3" : "4"); continue; }
    if (ch === "/") { push("slash", ch, "/"); continue; }
    if (ch === ":") {
      // Doppelpunkt direkt hinter einem Wort/einer Zahl (ohne Leerzeichen davor) = Beschriftung
      if (!sp && p && p.k !== "open") { push("sep", ch, ""); continue; }
      push("op", ch, OPS[ch]); continue;
    }
    if (ch === "–" || ch === "—") { push("sep", ch, ""); continue; }
    if (ch === "-") {
      // Bindestrich zwischen Buchstaben ist Text; als Minus nur mit Leerzeichen oder vor Zahl/Klammer
      if (/^-[\s\d(]/.test(rest) || sp) { push("op", ch, "-"); continue; }
      push("sep", ch, ""); continue;
    }
    if (OPS[ch]) { push("op", ch, OPS[ch]); continue; }
    if (RELS[ch]) { push("rel", ch, RELS[ch]); continue; }
    if (ch === "(" || ch === "[") { push("open", ch, ch); continue; }
    if (ch === ")" || ch === "]") { push("close", ch, ch); continue; }
    if (ch === "{") { push("open", ch, "\\{"); continue; }
    if (ch === "}") { push("close", ch, "\\}"); continue; }
    if (ch === "|") {
      // „ | “ mit Leerzeichen außerhalb von Klammern: Trenner – außer Rechenbefehl „| : π“ in einer Rechenzeile
      const open = (text.slice(0, i).match(/[([{]/g) ?? []).length - (text.slice(0, i).match(/[)\]}]/g) ?? []).length;
      if (sp && /^\|\s/.test(rest) && open <= 0 && !(mode === "calc" && /^\|\s*[+−\-·:]/.test(rest))) { push("sep", ch, ""); continue; }
      push("bar", ch, "|");
      continue;
    }
    if (ch === "," || ch === ";") { push("comma", ch, ch === "," ? ",\\;" : ";\\;"); continue; }
    // „p %“ (Prozentsatz): mit Leerzeichen hinter einer Größe bleibt ein schmaler Abstand, sonst stünde „p%“ da
    if (ch === "%" && sp && p?.k === "var") { push("misc", ch, "\\,\\%"); continue; }
    if (MISC[ch]) { push("misc", ch, MISC[ch]); continue; }
    push("sep", ch, "");
  }
  return toks;
}

function matchUnit(rest: string): string | null {
  for (const unit of UNITS) {
    if (!rest.startsWith(unit)) continue;
    let end = unit.length;
    if (unit === "%" || unit === "°" || unit === "‰") return unit;
    if (/[²³]/.test(rest[end] ?? "")) end++;
    const next = rest[end] ?? "";
    if (/[\p{L}\d\u0305]/u.test(next)) continue;
    if (next === "/" && !unit.includes("/")) {
      // zusammengesetzte Einheit „kg/dm³“
      const after = rest.slice(end + 1);
      const second = UNITS.find((u) => !u.includes("/") && after.startsWith(u) && !/[\p{L}\d]/u.test(after.slice(u.length).replace(/^[²³]/, "")[0] ?? ""));
      if (!second) continue;
      return rest.slice(0, end + 1 + second.length + (/^[²³]/.test(after.slice(second.length)) ? 1 : 0));
    }
    return rest.slice(0, end);
  }
  return null;
}

// ---------------------------------------------------------------------------
// Formel-Abschnitte finden

const FORMULA_KINDS = new Set<Kind>(["num", "unit", "var", "fn", "op", "slash", "rel", "open", "close", "sup", "sub", "caret", "root", "misc", "tex", "bar", "comma", "bold"]);
const OPERAND = new Set<Kind>(["num", "var", "tex", "fn", "close", "root"]);

interface Run { from: number; to: number } // Token-Indizes, to exklusiv

/** maximale Folgen von Formel-Zeichen; Kommas/Semikolons nur innerhalb von Klammern */
function findRuns(toks: Tok[], mode: "calc" | "text", lenient = false): Run[] {
  const runs: Run[] = [];
  let from = -1;
  let depth = 0;
  const close = (to: number) => { if (from >= 0) runs.push({ from, to }); from = -1; depth = 0; };
  for (let n = 0; n < toks.length; n++) {
    const t = toks[n];
    let ok = FORMULA_KINDS.has(t.k);
    if (t.k === "comma" && depth <= 0) ok = false;
    // schließende Klammer ohne öffnende („a) 1415 : 26 = 54“): Aufzählungszeichen, die Rechnung beginnt dahinter
    if (t.k === "close" && depth <= 0 && from >= 0 && lenient) ok = false;
    if (t.k === "word" && (mode === "calc" || lenient) && from >= 0 && t.glue) {
      // Bindewort zwischen zwei Formelteilen / Zählwort hinter einer Zahl
      const next = toks.slice(n + 1).find((x) => x.k !== "bold");
      const prevTok = [...toks.slice(0, n)].reverse().find((x) => x.k !== "bold");
      if (t.glue === "noun" && mode === "calc" && prevTok?.k === "num") ok = true;
      else if (t.glue === "link" && prevTok && FORMULA_KINDS.has(prevTok.k) && prevTok.k !== "comma" && next && (OPERAND.has(next.k) || next.k === "open" || next.k === "op")) ok = true;
      else if (t.glue === "link" && prevTok?.k === "word" && prevTok.glue && next && (OPERAND.has(next.k) || next.k === "open")) ok = true;
    }
    if (!ok) { close(n); continue; }
    if (from < 0) from = n;
    if (t.k === "open") depth++;
    if (t.k === "close") depth--;
  }
  close(toks.length);
  return runs;
}

/** Ränder säubern: keine Rechenzeichen/Relationen am Rand (außer „= …“ am Zeilenanfang einer Rechenzeile) */
function trimRun(toks: Tok[], run: Run, mode: "calc" | "text", lenient = false): Run | null {
  let { from, to } = run;
  const bars = toks.slice(from, to).filter((t) => t.k === "bar").length;
  const edge = (t: Tok) => t.k === "bold" || t.k === "comma" || (t.k === "bar" && bars % 2 === 1) || t.k === "slash" || t.k === "caret" || (t.k === "word") ||
    (t.k === "op" && !(t.raw === "−" || t.raw === "-" || t.raw === "+" || t.raw === "±"));
  while (from < to) {
    const t = toks[from];
    const lineStart = !toks.slice(0, from).some((x) => x.k !== "bold");
    if (t.k === "bold") { from++; continue; }
    if (edge(t) || t.k === "close") { from++; continue; }
    // lenient: „= 27“, „≈ 180 m“ nach Beschriftung oder Formel-Stück („Median = 18“, „$f(2)$ = 1“) bleibt Formel
    const afterLabel = lenient && (from === 0 || toks[from - 1].k === "word" || toks[from - 1].k === "sep");
    if (t.k === "rel" && !((mode === "calc" && lineStart) || afterLabel)) { from++; continue; }
    break;
  }
  while (to > from) {
    const t = toks[to - 1];
    if (t.k === "bold" || t.k === "op" || t.k === "rel" || t.k === "open" || t.k === "comma" || t.k === "slash" || t.k === "caret" || t.k === "root" || (t.k === "word" && t.glue !== "noun")) { to--; continue; }
    break;
  }
  if (from >= to) return null;
  // Klammern müssen aufgehen: an einer offenen Klammer abschneiden („t = √0,49 = 0,7 s (−0,7 passt nicht)“)
  const stack: number[] = [];
  for (let n = from; n < to; n++) {
    if (toks[n].k === "open") stack.push(n);
    if (toks[n].k === "close") { if (!stack.length) return trimRun(toks, { from, to: n }, mode, lenient); stack.pop(); }
  }
  // offene Klammer ohne Ende: am Anfang überspringen („(−2 + (−8), gleiche …“), sonst davor abschneiden
  if (stack.length) return stack[0] === from ? trimRun(toks, { from: from + 1, to }, mode, lenient) : trimRun(toks, { from, to: stack[0] }, mode, lenient);
  return { from, to };
}

/** Lohnt sich die Formel? */
function qualifies(toks: Tok[], run: Run, mode: "calc" | "text", wholeLine: boolean, lenient = false): boolean {
  const list = toks.slice(run.from, run.to).filter((t) => t.k !== "bold");
  const count = (k: Kind) => list.filter((t) => t.k === k).length;
  const operands = list.filter((t) => OPERAND.has(t.k) && t.k !== "close").length;
  const nums = count("num");
  const vars = count("var") + count("fn") + count("tex");
  const rels = count("rel");
  // Vorzeichen am Anfang zählt nicht als Rechnung („+ 9“)
  const ops = list.filter((t, n) => (t.k === "op" && n > 0) || t.k === "slash").length;
  const hasSupOnVarOrClose = list.some((t, n) => (t.k === "sup" || t.k === "caret") && n > 0 && ["var", "close", "num", "tex"].includes(list[n - 1].k));
  const root = count("root") > 0;
  const caret = count("caret") > 0;
  const letterFrac = list.some((t, n) => t.k === "slash" && n > 0 && n < list.length - 1 && (list[n - 1].k === "var" || list[n + 1].k === "var" || list[n - 1].k === "close" || list[n + 1].k === "open"));
  if (mode === "calc") {
    // lenient: eine Zahl/Variable allein in der Zeile („568“, „x“) – die Nachbarzeilen sind Formeln
    if (lenient && wholeLine && operands >= 1 && list.length <= 2 && list.every((t) => OPERAND.has(t.k) || t.k === "unit")) return true;
    if (list.length < 2) return wholeLine && (vars > 0 || nums > 0) && list.length === 1 && list[0].k === "tex";
    if (operands < 1) return false;
    return rels > 0 || ops > 0 || hasSupOnVarOrClose || root || caret || count("bar") > 0 || count("sub") > 0 || (wholeLine && operands >= 1 && list.some((t) => t.k === "num" && t.plain === "frac"));
  }
  // Fließtext: nur eindeutige Formeln
  if (root || caret) return operands >= 1;
  if (hasSupOnVarOrClose && list.some((t, n) => t.k === "sup" && n > 0 && list[n - 1].k !== "num")) return true;
  if (hasSupOnVarOrClose && nums >= 1 && (rels > 0 || ops > 0)) return true; // 5² = 25, 2³ · 2²
  if (letterFrac && !list.every((t) => t.k === "slash" || t.k === "var" || t.k === "unit")) return true;
  if (letterFrac && list.filter((t) => t.k === "var").every((t) => t.raw.length === 1)) return true;
  if (rels > 0 && vars > 0 && operands >= 2) return true;
  if (rels > 0 && ops > 0 && nums >= 3) return true;
  // Größengleichung „1000 cm³ = 1 ℓ“, „1 m = 100 cm“
  if (rels > 0 && count("unit") >= 2 && nums >= 2) return true;
  // lenient: auch kurze Rechnungen („22 + 78“, „+ 8 = 100“, „1 : 25 000“) – im selben Block steht schon eine Formel
  if (lenient && operands >= 2 && (ops > 0 || rels > 0)) return true;
  if (lenient && list[0]?.k === "rel" && operands >= 1) return true;
  return false;
}

// ---------------------------------------------------------------------------
// TeX bauen (Brüche, Wurzeln, Hochzahlen, Rechenbefehl) – Ergebnis: Stücke auf oberster Ebene

interface Item { tex: string; /** Inhalt ohne äußere Klammern (für \frac, \sqrt, ^{…}) */ inner?: string; rel?: boolean; /** Umbruch davor erlaubt (Plus/Minus der obersten Ebene) */ brk?: "major" | "minor"; atom: boolean; glued: boolean }

function build(toks: Tok[], mode: "calc" | "text"): { pieces: string[][][] } {
  let n = 0;
  const peek = () => toks[n];
  const items = parseSeq(null);
  // „dann + 8 = 100“: Plus/Minus mit Leerzeichen dahinter am Anfang ist ein Rechenzeichen (Abstand), kein Vorzeichen
  if (items.length && toks[0]?.k === "op" && /^[+−\-±]$/.test(toks[0].raw) && toks[1]?.sp && toks[0].sp) items[0] = { ...items[0], tex: "{}" + items[0].tex };
  // Umbruchstellen nur auf oberster Ebene (nie in Klammern, Brüchen, Wurzeln), in drei Stufen:
  // Abschnitt vor „=“/„≈“ › Gruppe vor „+“/„−“ › Stück vor „·“/„:“
  const pieces: string[][][] = [];
  let seg: string[][] = [];
  let group: string[] = [];
  let cur = "";
  const flushPiece = () => { if (cur.trim() && cur !== "{}") group.push(cur.trim()); cur = ""; };
  const flushGroup = () => { flushPiece(); if (group.length) seg.push(group); group = []; };
  const flushSeg = () => { flushGroup(); if (seg.length) pieces.push(seg); seg = []; };
  let lhs = true;
  for (const item of items) {
    // kurze linke Seite („G“, „A₁“) bleibt mit dem ersten „=“ zusammen – sonst stünde sie allein in der Zeile
    const keepLhs = lhs && item.rel && !pieces.length && !seg.length && !group.length && cur.length < 24;
    if (item.rel) lhs = false;
    const level = item.rel && !keepLhs ? 3 : item.brk === "major" ? 2 : item.brk === "minor" ? 1 : 0;
    if (level && cur.trim() && cur !== "{}") {
      if (level === 3) flushSeg(); else if (level === 2) flushGroup(); else flushPiece();
      cur = "{}";
    }
    cur += (cur && !cur.endsWith("{}") ? " " : "") + item.tex;
  }
  flushSeg();
  return { pieces };

  /** zweiter Betragsstrich auf derselben Ebene (vor der schließenden Klammer)? */
  function matchingBar(from: number): boolean {
    let depth = 0;
    for (let j = from + 1; j < toks.length; j++) {
      const k = toks[j].k;
      if (k === "open") depth++;
      else if (k === "close") { if (--depth < 0) return false; }
      else if (k === "bar" && depth === 0) return true;
    }
    return false;
  }

  function parseSeq(stop: "paren" | "bar" | null): Item[] {
    const inParen = stop === "paren";
    const out: Item[] = [];
    while (n < toks.length) {
      const t = peek();
      if (t.k === "bold") { n++; continue; }
      if (t.k === "bar" && stop === "bar") return out;
      if (t.k === "misc" && (t.raw === "°" || t.raw === "′" || t.raw === "″") && out.length && out[out.length - 1].atom) {
        n++;
        const last = out.pop()!;
        out.push({ ...last, tex: t.raw === "°" ? `{${last.tex}}^{\\circ}` : `${last.tex}${t.tex}`, inner: undefined });
        continue;
      }
      if (t.k === "close") { if (inParen) return out; n++; out.push({ tex: t.tex, atom: false, glued: !t.sp }); continue; }
      if (t.k === "slash") {
        n++;
        const denTok = peek();
        let den = parseAtom(true);
        // Nenner aus Buchstaben bleibt zusammen („Δy/Δx“, „a/bc“) – „1/4a“ dagegen ist ¼ · a
        while (den && denTok?.k === "var" && peek()?.k === "var" && !peek().sp) { den = { ...den, tex: `${den.tex} ${peek().tex}`, inner: undefined }; n++; }
        // Hochzahl/Index bindet stärker als der Bruchstrich: „1024/x²“ ist 1024 durch x² (nicht (1024/x)²)
        while (den && peek() && !peek().sp && (peek().k === "sub" || peek().k === "caret" || (peek().k === "sup" && toks[n + 1]?.k !== "root"))) {
          const s = peek();
          n++;
          if (s.k === "sub") { den = { ...den, tex: `{${den.tex}}${s.tex}`, inner: undefined }; continue; }
          let exp: string;
          if (s.k === "sup") exp = (s.plain ?? "").replace(/^\((.*)\)$/, "$1");
          else { const a = parseAtom(true, true); exp = a ? (a.inner ?? a.tex) : ""; }
          den = { ...den, tex: `{${den.tex}}^{${exp}}`, inner: undefined };
        }
        // Zähler: zusammenhängende Atome direkt davor („2x/5“, „2π/3“)
        const numParts: Item[] = [];
        while (out.length && out[out.length - 1].atom) {
          const last = out.pop()!;
          numParts.unshift(last);
          if (!last.glued) break;
        }
        if (!numParts.length || !den) { out.push(...numParts, { tex: "/", atom: false, glued: !t.sp }); if (den) out.push(den); continue; }
        const numTexStr = numParts.length === 1 ? (numParts[0].inner ?? numParts[0].tex) : numParts.map((x) => x.tex).join(" ");
        out.push({ tex: `\\frac{${numTexStr}}{${den.inner ?? den.tex}}`, atom: true, glued: numParts[0].glued });
        continue;
      }
      if ((t.k === "sup" || t.k === "caret") && !(t.k === "sup" && toks[n + 1]?.k === "root")) {
        n++;
        let exp: string;
        if (t.k === "sup") exp = (t.plain ?? "").replace(/^\((.*)\)$/, "$1");
        else {
          const a = parseAtom(true, true);
          exp = a ? (a.inner ?? a.tex) : "";
        }
        const last = out.pop();
        const base = last ? last.tex : "{}";
        out.push({ tex: `{${base}}^{${exp}}`, atom: true, glued: last?.glued ?? false });
        continue;
      }
      if (t.k === "sub") {
        n++;
        const last = out.pop();
        out.push({ tex: `{${last ? last.tex : ""}}${t.tex}`, atom: true, glued: last?.glued ?? false });
        continue;
      }
      if (t.k === "bar" && matchingBar(n)) {
        // Betrag |x − 3|
        n++;
        const inner = parseSeq("bar");
        if (peek()?.k === "bar") n++;
        out.push({ tex: `\\lvert ${inner.map((x) => x.tex).join(" ")} \\rvert`, atom: true, glued: !t.sp });
        continue;
      }
      if (t.k === "bar" && !inParen && mode === "calc") {
        // Rechenbefehl „| : π“, „| − 7“
        const next = toks[n + 1];
        if (next && next.k === "op") {
          n += 2;
          const rest = parseSeq(null);
          out.push({ tex: `\\cmd{${next.tex}}{${rest.map((x) => x.tex).join(" ")}}`, atom: false, glued: false });
          continue;
        }
      }
      const atom = parseAtom(false);
      if (atom) { out.push(atom); continue; }
      n++;
      if (t.k === "rel") out.push({ tex: t.tex, rel: !inParen, atom: false, glued: !t.sp });
      else if (t.k === "bar") out.push({ tex: inParen ? "\\mid" : "\\vert", atom: false, glued: !t.sp });
      else if (t.k === "word") out.push({ tex: `\\text{${t.sp ? " " : ""}${escapeText(t.raw)} }`, atom: false, glued: !t.sp });
      else if (t.k === "op" && stop === null && /^[+−\-±·×:]$/.test(t.raw) && out.length && !out[out.length - 1].rel && !out[out.length - 1].brk && !out[out.length - 1].tex.startsWith("\\text{") && !Object.values(OPS).includes(out[out.length - 1].tex)) out.push({ tex: t.tex, brk: /^[+−\-±]$/.test(t.raw) ? "major" : "minor", atom: false, glued: !t.sp });
      else out.push({ tex: t.tex, atom: false, glued: !t.sp });
    }
    return out;
  }

  /** ein Atom: Zahl, Variable, Formel, Klammer, Wurzel, Funktion; withSign: Vorzeichen erlaubt (Hochzahl „^−2“) */
  function parseAtom(forFrac: boolean, withSign = false): Item | null {
    const t = peek();
    if (!t) return null;
    if (withSign && t.k === "op" && (t.raw === "−" || t.raw === "-" || t.raw === "+")) {
      n++;
      const a = parseAtom(forFrac);
      return a ? { tex: `${t.tex}${a.tex}`, atom: true, glued: !t.sp } : { tex: t.tex, atom: false, glued: !t.sp };
    }
    if (t.k === "num" || t.k === "var" || t.k === "tex" || t.k === "misc" && t.raw === "∞") {
      n++;
      let tex = t.bold && t.k === "num" ? `\\mathbf{${t.tex}}` : t.tex;
      // Einheit direkt dahinter gehört (für Brüche) dazu: „360°“
      if (peek()?.k === "unit" && peek().raw === "°") { tex += peek().tex; n++; }
      return { tex, atom: true, glued: !t.sp };
    }
    if (t.k === "unit") { n++; return { tex: t.tex, atom: false, glued: !t.sp }; }
    if (t.k === "open") {
      n++;
      const inner = parseSeq("paren");
      const close = peek()?.k === "close" ? toks[n++] : null;
      const body = inner.map((x) => x.tex).join(" ");
      // Klammern um Brüche wachsen mit
      const tall = /\\frac|\\sqrt/.test(body) && close && t.tex === "(";
      return { tex: tall ? `\\left(${body}\\right)` : `${t.tex}${body}${close ? close.tex : ""}`, inner: body, atom: true, glued: !t.sp };
    }
    if (t.k === "root") {
      n++;
      const arg = parseAtom(true);
      const idx = t.tex ? `[${t.tex}]` : "";
      return { tex: `\\sqrt${idx}{${arg ? arg.inner ?? arg.tex : ""}}`, atom: true, glued: !t.sp };
    }
    if (t.k === "sup" && toks[n + 1]?.k === "root") {
      // ³√8
      n++;
      const r = parseAtom(true);
      return r ? { tex: r.tex.replace(/^\\sqrt/, `\\sqrt[${t.plain}]`), atom: true, glued: !t.sp } : null;
    }
    if (t.k === "fn") {
      n++;
      return { tex: t.tex.trim(), atom: true, glued: !t.sp };
    }
    void forFrac;
    return null;
  }
}

// ---------------------------------------------------------------------------
// öffentliche Funktionen

/**
 * Klartext → Teile (Text/Formel). null = nichts zu setzen (Zeile bleibt, wie sie ist).
 * mode "calc": Rechenzeile (großzügig), "text": Fließtext (nur eindeutige Formeln).
 * lenient: auch kurze Rechnungen („22 + 78“, „+ 8 = 100“) – gilt für einen ganzen Block (Lösungsweg, Rückmeldekarte), in dem
 * schon eine Stelle als Formel gesetzt ist (siehe formulaBlock): innerhalb eines Blocks wird nicht gemischt.
 */
export function formulaParts(text: string, mode: "calc" | "text", lenient = false): FormulaPart[] | null {
  if (!text || !/[\d\p{L}√∛]/u.test(text)) return null;
  if (mode === "text" && !/[=≈<>≤≥√∛^²³⁰¹⁴-⁹ⁿ⁻\/·:+−]/.test(text)) return null;
  // Tabellenformeln („=B2*C2“, „=SUMME(…)“) bleiben Text
  if (/(?:^|\s)=\s*[A-ZÄÖÜ]{2,}\(|(?:^|\s)=\s*[A-Z]+\d/.test(text)) return null;
  const toks = tokenize(text, mode);
  // Was hinter einer abgeschnittenen offenen Klammer übrig bleibt („… = −10 (−2 + (−8), gleiche …“), wird erneut geprüft
  const runs: Run[] = [];
  const queue = findRuns(toks, mode, lenient);
  while (queue.length) {
    const raw = queue.shift()!;
    const run = trimRun(toks, raw, mode, lenient);
    if (!run) continue;
    runs.push(run);
    if (lenient && run.to < raw.to && toks[run.to]?.k === "open") queue.unshift({ from: run.to + 1, to: raw.to });
  }
  const words = toks.filter((t) => t.k === "word" || t.k === "sep").length;
  const chosen = runs.filter((run) => qualifies(toks, run, mode, words === 0 && runs.length === 1, lenient));
  if (!chosen.length) return null;
  // Zeile ohne Wörter (nur Formeln und Trennzeichen „95; 109; 98 → 3“): alle Abschnitte als Formel
  const all = mode === "calc" && !toks.some((t) => t.k === "word") ? runs : chosen;
  const parts: FormulaPart[] = [];
  let pos = 0;
  // fett-Zustand an einer Textstelle (für Text-Stücke, die mitten in **…** beginnen/enden)
  const boldAt = (index: number) => toks.filter((t) => t.k === "bold" && t.start < index).length % 2 === 1;
  const pushText = (from: number, to: number) => {
    if (to <= from) return;
    let slice = text.slice(from, to);
    if (boldAt(from)) slice = "**" + slice;
    if (boldAt(to)) slice = slice + "**";
    // „****“ (leerer Fettdruck) weg
    slice = slice.replace(/\*\*(\s*)\*\*/g, "$1");
    if (slice) parts.push({ text: slice });
  };
  for (const run of all) {
    const start = toks[run.from].start;
    const end = toks[run.to - 1].end;
    pushText(pos, start);
    const { pieces } = build(toks.slice(run.from, run.to), mode);
    if (pieces.length) parts.push({ tex: pieces });
    pos = end;
  }
  pushText(pos, text.length);
  return parts;
}

/** ganze Zeile → TeX (Formelteile verbunden, Textteile als \text) – für Tests und Werkzeuge */
export function formulaToTex(text: string, mode: "calc" | "text" = "calc"): string {
  const parts = formulaParts(text, mode);
  if (!parts) return `\\text{${escapeText(text)}}`;
  return parts.map((part) => ("tex" in part ? part.tex.flat(2).join(" ") : `\\text{${escapeText(part.text)}}`)).join("");
}

/** wird die Rechenzeile (ganz oder teilweise) als Formel gesetzt? */
export const isFormulaLine = (text: string, mode: "calc" | "text" = "calc") => !!formulaParts(text, mode)?.some((part) => "tex" in part);

/**
 * Setzt der Block (Lösungsweg, Rückmeldekarte …) irgendwo eine Formel – streng gezählt oder als $…$? Dann sollen auch die
 * übrigen Rechnungen darin als Formel stehen (lenient), sonst wechseln MathML und Klartext mitten im Lösungsweg.
 */
/** TeX eines einzelnen Namens (Variable, Punkt, Punktgruppe, Funktionsname mit Strich/Index, griechischer Buchstabe) */
export const NAME_TEX = /^(?:(?:[A-Za-z]|\\(?:alpha|beta|gamma|delta|varepsilon|varphi|vartheta|[a-z]+))'*(?:_\{\d+\})?){1,4}$/;

export function formulaBlock(texts: readonly (string | null | undefined | { text: string; mode?: "calc" | "text" })[]): boolean {
  return texts.some((item) => {
    if (!item) return false;
    const { text, mode = "text" } = typeof item === "string" ? { text: item, mode: "text" as const } : item;
    // ein einzelner Name in Matheschrift ($x$, $ABC$, $f'$, $\alpha$ – varmark.ts) ist noch keine Rechnung
    return [...text.matchAll(/\$([^$\n]+)\$/g)].some((m) => !NAME_TEX.test(m[1])) || isFormulaLine(text, mode);
  });
}

/**
 * Wo setzt formulaParts im Fließtext Formeln? Zeichen-Bereiche [von, bis) im Text – für varmark.ts (einzelne Namen dort
 * nicht zusätzlich markieren, sonst zerfällt die Formel). Gleiche Auswahl wie formulaParts(text, "text", lenient).
 */
export function formulaRanges(text: string, lenient = false): [number, number][] {
  if (!text || !/[\d\p{L}√∛]/u.test(text)) return [];
  if (!/[=≈<>≤≥√∛^²³⁰¹⁴-⁹ⁿ⁻\/·:+−]/.test(text)) return [];
  if (/(?:^|\s)=\s*[A-ZÄÖÜ]{2,}\(|(?:^|\s)=\s*[A-Z]+\d/.test(text)) return [];
  const toks = tokenize(text, "text");
  const runs: Run[] = [];
  const queue = findRuns(toks, "text", lenient);
  while (queue.length) {
    const raw = queue.shift()!;
    const run = trimRun(toks, raw, "text", lenient);
    if (!run) continue;
    runs.push(run);
    if (lenient && run.to < raw.to && toks[run.to]?.k === "open") queue.unshift({ from: run.to + 1, to: raw.to });
  }
  const words = toks.filter((t) => t.k === "word" || t.k === "sep").length;
  return runs.filter((run) => qualifies(toks, run, "text", words === 0 && runs.length === 1, lenient)).map((run) => [toks[run.from].start, toks[run.to - 1].end]);
}
