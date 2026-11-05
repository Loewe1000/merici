// Umrechnung zwischen dem Eingabetext der Term-Felder („(1)/(2√(x))“, „x²“, „x^(-0,5)“, „e^(2x)“) und LaTeX für das
// MathLive-Feld. Der Eingabetext bleibt die gespeicherte Form (Prüfung, Protokoll, Fehler-Auswertung) – MathLive ist nur
// der Editor. Brüche werden immer „(Zähler)/(Nenner)“, Wurzeln „√(…)“; einstellige oder ganzzahlige Hochzahlen als
// hochgestellte Ziffern (wie termInputText), alles andere „^(…)“.

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";

/** LaTeX → Eingabetext */
export function latexToPlain(latex: string): string {
  let i = 0;
  const src = latex;

  const skipSpace = () => { while (i < src.length && /\s/.test(src[i])) i++; };
  /** Inhalt einer {…}-Gruppe (Klammern mitgezählt) oder ein einzelnes Zeichen/Befehl als Argument */
  const argument = (): string => {
    skipSpace();
    if (src[i] === "{") {
      let depth = 0;
      const start = i + 1;
      for (; i < src.length; i++) {
        if (src[i] === "\\") { i++; continue; }
        if (src[i] === "{") depth++;
        else if (src[i] === "}" && --depth === 0) { i++; return latexToPlain(src.slice(start, i - 1)); }
      }
      return latexToPlain(src.slice(start));
    }
    if (src[i] === "\\") {
      const name = /^\\([a-zA-Z]+|.)/.exec(src.slice(i))![0];
      i += name.length;
      return latexToPlain(name);
    }
    return src[i++] ?? "";
  };
  const power = (base: string, exp: string): string => {
    if (exp === "") return "";
    if (base.endsWith("e") && /^e$|[^a-zA-Z]e$/.test(base)) return `^(${exp})`;
    const m = /^(-?)(\d+)$/.exec(exp);
    if (m) return (m[1] ? "⁻" : "") + [...m[2]].map((d) => SUP[Number(d)]).join("");
    return `^(${exp})`;
  };

  let out = "";
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === "{") { out += argument(); continue; }
    if (ch === "}") { i++; continue; }
    if (ch === "^") { i++; out += power(out, argument()); continue; }
    if (ch === "_") { i++; argument(); continue; }
    if (ch === "\\") {
      const name = /^\\([a-zA-Z]+|.)/.exec(src.slice(i))![1];
      i += name.length + 1;
      switch (name) {
        case "frac": case "dfrac": case "tfrac": { const num = argument(); const den = argument(); out += `(${num})/(${den})`; break; }
        case "sqrt": { skipSpace(); if (src[i] === "[") { const end = src.indexOf("]", i); i = end < 0 ? src.length : end + 1; } out += `√(${argument()})`; break; }
        case "cdot": case "times": out += "·"; break;
        case "div": out += ":"; break;
        case "pi": out += "π"; break;
        case "sin": case "cos": case "tan": case "ln": case "log": out += name; break;
        case "exponentialE": out += "e"; break;
        case "left": case "right": case "bigl": case "bigr": case "Bigl": case "Bigr": { skipSpace(); const d = src[i]; i++; if (d === "(" || d === ")") out += d; else if (d === "\\") { const n = /^[a-zA-Z]+|./.exec(src.slice(i))![0]; i += n.length; if (n === "lbrace" || n === "{") out += "("; else if (n === "rbrace" || n === "}") out += ")"; } break; }
        case "placeholder": { skipSpace(); if (src[i] === "[") { const end = src.indexOf("]", i); i = end < 0 ? src.length : end + 1; } argument(); break; }
        case "mathsf": case "mathrm": case "mathit": case "mathbf": case "textsf": case "textrm": case "text": case "operatorname": case "mathsfit": case "boldsymbol": case "displaystyle": out += name === "displaystyle" ? "" : argument(); break;
        case "lbrace": out += "("; break;
        case "rbrace": out += ")"; break;
        case "{": out += "("; break;
        case "}": out += ")"; break;
        case ",": case ";": case ":": case "!": case " ": case "quad": case "qquad": break;
        case "lt": out += "<"; break;
        case "gt": out += ">"; break;
        default: break;
      }
      continue;
    }
    if (ch === "*") { out += "·"; i++; continue; }
    if (ch === "−") { out += "-"; i++; continue; }
    if (ch === ".") { out += ","; i++; continue; }
    out += ch;
    i++;
  }
  return out;
}

/** äußere Klammer weglassen, wenn sie das Ganze umschließt („(x+1)“ → „x+1“, aber nicht „(a)(b)“) */
function unwrap(tex: string): string {
  if (!tex.startsWith("(") || !tex.endsWith(")")) return tex;
  let depth = 0;
  for (let k = 0; k < tex.length; k++) {
    if (tex[k] === "(") depth++;
    else if (tex[k] === ")" && --depth === 0 && k < tex.length - 1) return tex;
  }
  return tex.slice(1, -1);
}

/** Eingabetext → LaTeX (zum Füllen des Felds mit einer gespeicherten Eingabe bzw. zur Anzeige der Lösung) */
export function plainToLatex(plain: string): string {
  const text = plain.replace(/\s/g, "").replace(/[−–]/g, "-").replace(/\*/g, "·");
  let i = 0;

  /** passende schließende Klammer zu text[open] === "(" (−1 = fehlt) */
  const closeOf = (open: number): number => {
    let depth = 0;
    for (let k = open; k < text.length; k++) {
      if (text[k] === "(") depth++;
      else if (text[k] === ")" && --depth === 0) return k;
    }
    return -1;
  };
  /** Klammer-Inhalt ab text[i] === "(" (i danach hinter der Klammer) */
  const group = (): string => {
    const close = closeOf(i);
    const inner = text.slice(i + 1, close < 0 ? text.length : close);
    i = close < 0 ? text.length : close + 1;
    return inner;
  };
  /** ein Faktor als LaTeX (für alte Schreibweise „a/b“ und „√x“): Zahl, Buchstabe, π oder Klammer */
  const atom = (): string => {
    if (text[i] === "(") return plainToLatex(group());
    const num = /^\d+(,\d+)?/.exec(text.slice(i));
    if (num) { i += num[0].length; return num[0].replace(",", "{,}"); }
    const ch = text[i++] ?? "";
    return ch === "π" ? "\\pi " : ch;
  };

  // factor = gehört zu einem Produkt (Zahl, Buchstabe, Wurzel, Klammer, Bruch) – für die alte Schreibweise „2x²/3“:
  // Zähler ist das ganze Produkt vor „/“, wie bisher im Feld
  const parts: { tex: string; factor: boolean }[] = [];
  const push = (tex: string, factor = true) => parts.push({ tex, factor });
  /** Hochzahl hängt am vorigen Stück (x², (x+1)²), nicht als eigenes Stück */
  const attach = (tex: string) => { const last = parts.at(-1); if (last) last.tex += tex; else push(tex); };
  while (i < text.length) {
    const rest = text.slice(i);
    const ch = text[i];
    if (ch === "(") {
      const close = closeOf(i);
      // Bruch „(Zähler)/(Nenner)“
      if (close >= 0 && text[close + 1] === "/" && text[close + 2] === "(") {
        const num = text.slice(i + 1, close);
        i = close + 2;
        push(`\\frac{${plainToLatex(num)}}{${plainToLatex(group())}}`);
        continue;
      }
      // Klammer als Ganzes (Faktor): „(x+1)²“, „(x+1)/2“
      const inner = group();
      push(`(${plainToLatex(inner)}${close >= 0 ? ")" : ""}`);
      continue;
    }
    // alte Schreibweise „a/b“: das Produkt davor geteilt durch den nächsten Faktor
    if (ch === "/") {
      i++;
      let from = parts.length;
      while (from > 0 && parts[from - 1].factor) from--;
      const num = parts.splice(from).map((part) => part.tex).join("");
      push(`\\frac{${unwrap(num)}}{${atom()}}`);
      continue;
    }
    if (rest.startsWith("√(")) { i += 1; push(`\\sqrt{${plainToLatex(group())}}`); continue; }
    if (ch === "√") { i++; push(`\\sqrt{${atom()}}`); continue; }
    if (rest.startsWith("e^(")) { i += 2; push(`\\mathrm{e}^{${plainToLatex(group())}}`); continue; }
    if (rest.startsWith("^(")) { i += 1; attach(`^{${plainToLatex(group())}}`); continue; }
    if (ch === "^") { i++; const exp = /^-?\d+/.exec(text.slice(i))?.[0] ?? ""; i += exp.length; attach(`^{${exp}}`); continue; }
    const sup = /^⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/.exec(rest);
    if (sup) { i += sup[0].length; attach(`^{${[...sup[0]].map((c) => (c === "⁻" ? "-" : String(SUP.indexOf(c)))).join("")}}`); continue; }
    const fn = /^(sin|cos|tan|ln|log)/.exec(rest);
    if (fn) { i += fn[0].length; push(`\\${fn[0]}`, false); continue; }
    const num = /^\d+(,\d+)?/.exec(rest);
    if (num) { i += num[0].length; push(num[0].replace(",", "{,}")); continue; }
    i++;
    if (ch === "·") push("\\cdot ", false);
    else if (ch === ":") push(":", false);
    else if (ch === "π") push("\\pi ");
    else if (ch === ",") push("{,}", false);
    else push(ch, /[a-zA-Z]/.test(ch));
  }
  return parts.map((part) => part.tex).join("");
}
