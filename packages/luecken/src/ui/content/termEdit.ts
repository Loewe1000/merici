// Vorlagen im Term-Feld: Bruch „(Zähler)/(Nenner)“, Wurzel „√( … )“, Exponent „^( … )“ – das Eingabefeld bleibt ein Text mit
// echten Klammern (so liest der Parser Anzeige und Prüfung gleich, alte Eingaben wie „1/2“ oder „√x“ bleiben lesbar).
// Die Vorlage setzt beide Klammern auf einmal und den Cursor in das Feld; „→“ verlässt es (caret.ts: „)/(“ und „√(“ sind
// Cursor-Einheiten). Die Anzeige (TermText) blendet die Klammern des Bruchs aus und zeichnet Bruchstrich bzw. Wurzelstrich.
import { caretAt, collapsed, deleteAt, selEnd, selStart, type Edit, type Sel } from "./caret";

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";

/** passende öffnende Klammer zur schließenden bei close (−1 = keine) */
export function matchOpen(t: string, close: number): number {
  let depth = 0;
  for (let k = close; k >= 0; k--) {
    if (t[k] === ")") depth++;
    else if (t[k] === "(" && --depth === 0) return k;
  }
  return -1;
}

/** passende schließende Klammer zur öffnenden bei open (−1 = fehlt noch) */
export function matchClose(t: string, open: number): number {
  let depth = 0;
  for (let k = open; k < t.length; k++) {
    if (t[k] === "(") depth++;
    else if (t[k] === ")" && --depth === 0) return k;
  }
  return -1;
}

/** Index der innersten noch offenen Klammer in before (−1 = keine) */
function innerOpen(before: string): number {
  const stack: number[] = [];
  for (let k = 0; k < before.length; k++) {
    if (before[k] === "(") stack.push(k);
    else if (before[k] === ")") stack.pop();
  }
  return stack.length ? stack[stack.length - 1] : -1;
}

/** steht der Cursor (nach before) direkt in einem Exponenten-Feld „^( … “? */
export function inExponent(before: string): boolean {
  const open = innerOpen(before);
  return open > 0 && before[open - 1] === "^";
}

/** Anfang des Faktors direkt vor dem Ende von t: Zahl, Variablen, Potenz, Klammerausdruck, Funktion, Wurzel, auch ein ganzer Bruch */
export function factorStart(t: string): number {
  let p = t.length;
  while (p > 0) {
    const c = t[p - 1];
    if (c === ")") {
      const q = matchOpen(t, p - 1);
      if (q < 0) break;
      p = q;
      // Nenner eines Bruchs: der ganze Bruch gehört dazu
      if (q >= 3 && t[q - 1] === "/" && t[q - 2] === ")") { const q2 = matchOpen(t, q - 2); if (q2 >= 0) p = q2; }
      continue;
    }
    if (/[0-9,a-zA-Zπ²³⁰¹⁴⁵⁶⁷⁸⁹⁻√^]/.test(c)) { p--; continue; }
    break;
  }
  return p;
}

function asciiExp(run: string): string {
  return [...run].map((ch) => (ch === "⁻" ? "-" : String(SUP.indexOf(ch)))).join("");
}

export interface TemplateOpts { fraction: boolean; powers: boolean; roots: boolean }

/**
 * Taste mit Vorlage: „/“ (Bruch), „√“ (Wurzel), „(“ „,“ „/“ nach dem Exponenten-Zeichen, „)“ am Ende eines Felds.
 * undefined = normale Tastenlogik (applyTermKey); null = gehört hierher, ändert aber nichts.
 */
export function templateKey(text: string, sel: Sel, key: string, o: TemplateOpts, max: number): Edit | null | undefined {
  const a = selStart(sel), b = selEnd(sel);
  let before = text.slice(0, a);
  const mid = text.slice(a, b), after = text.slice(b);
  const room = (add: number) => text.length - (b - a) + add <= max;

  if (key === ")") {
    // Klammer zu: steht dahinter schon die schließende Klammer des Felds und ist der Text sonst ausgeglichen → darüber hinweg
    if (collapsed(sel) && after[0] === ")") {
      const opens = (text.match(/\(/g) ?? []).length, closes = (text.match(/\)/g) ?? []).length;
      if (opens === closes) return { text, sel: caretAt(a + 1) };
    }
    return undefined;
  }

  // „(“ direkt in ein eben geöffnetes Wurzel-/Exponenten-Feld (Tastatur: sqrt( … ) bzw. ^( … )): die Klammer ist schon da
  if (key === "(" && collapsed(sel) && after[0] === ")" && (before.endsWith("√(") || before.endsWith("^("))) return null;

  // Exponent (xⁿ): Dezimal- und Bruch-Exponenten als Feld „^( … )“
  if (o.powers && collapsed(sel)) {
    const pending = before.endsWith("^");
    const runFull = /⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]*$/.exec(before)![0];
    if (key === "(" && pending) {
      if (!room(2)) return null;
      return { text: before + "()" + after, sel: caretAt(a + 1) };
    }
    if (key === "," && (pending || runFull)) {
      const base = pending ? before.slice(0, -1) : before.slice(0, before.length - runFull.length);
      if (!base) return null;
      let digits = pending ? "" : asciiExp(runFull);
      if (!/\d/.test(digits)) digits += "0";
      if (!room(5 + digits.length)) return null;
      const head = base + "^(" + digits + ",";
      return { text: head + ")" + after, sel: caretAt(head.length) };
    }
    // „/“ hinter −n bzw. ¹ im Exponenten: x⁻¹ / 2 → x^(−1/2), x¹ / 3 → x^(1/3); ²/³ … bleiben Bruch (x²/3)
    if (key === "/" && runFull && (runFull.startsWith("⁻") || runFull === "¹") && /\d/.test(asciiExp(runFull))) {
      const base = before.slice(0, before.length - runFull.length);
      if (base && !base.endsWith("^") && room(5)) {
        const head = base + "^(" + asciiExp(runFull) + "/";
        return { text: head + ")" + after, sel: caretAt(head.length) };
      }
    }
  }

  if (key === "/") {
    // im Exponenten-Feld ist „/“ ein einfacher Schrägstrich (x^(−1/2)), auch ohne Bruch-Taste
    if (inExponent(before)) {
      if (!collapsed(sel) || !/[0-9a-zA-Z)]$/.test(before) || !room(1)) return null;
      return { text: before + "/" + after, sel: caretAt(a + 1) };
    }
    if (!o.fraction) return undefined;
    if (!room(6)) return null;
    if (before.endsWith("^")) before = before.slice(0, -1);
    if (!collapsed(sel)) {
      // Auswahl wird zum Zähler
      const head = before + "(" + mid + ")/(";
      return { text: head + ")" + after, sel: caretAt(head.length) };
    }
    const start = factorStart(before);
    if (start < before.length) {
      const factor = before.slice(start);
      const wrapped = factor.startsWith("(") && matchClose(factor, 0) === factor.length - 1;
      const head = before.slice(0, start) + (wrapped ? factor : "(" + factor + ")") + "/(";
      return { text: head + ")" + after, sel: caretAt(head.length) };
    }
    return { text: before + "()/()" + after, sel: caretAt(before.length + 1) };
  }

  if (key === "√") {
    if (!o.roots) return undefined;
    if (!room(3)) return null;
    if (before.endsWith("^")) return null;
    const head = before + "√(" + mid;
    return { text: head + ")" + after, sel: caretAt(head.length) };
  }
  return undefined;
}

const isDenCloser = (t: string, p: number): boolean => {
  if (t[p] !== ")") return false;
  const q = matchOpen(t, p);
  return q >= 3 && t[q - 1] === "/" && t[q - 2] === ")";
};
const isRootCloser = (t: string, p: number): boolean => {
  if (t[p] !== ")") return false;
  const q = matchOpen(t, p);
  return q >= 1 && t[q - 1] === "√";
};

/** Löschen mit Vorlagen: Rücktaste/Entf springt erst aus dem Feld, leere Vorlagen verschwinden ganz */
export function deleteStructured(text: string, sel: Sel, dir: -1 | 1): Edit | null {
  if (!collapsed(sel)) return deleteAt(text, sel, dir);
  const a = sel.focus;
  const move = (pos: number): Edit => ({ text, sel: caretAt(pos) });
  const cut = (from: number, to: number): Edit => ({ text: text.slice(0, from) + text.slice(to), sel: caretAt(from) });
  if (dir < 0) {
    // Nennerbeginn: hinter „)/(“
    if (a >= 3 && text.slice(a - 3, a) === ")/(") {
      const j = a - 3, n0 = matchOpen(text, j), c = matchClose(text, a - 1);
      if (n0 >= 0 && j === n0 + 1) {
        if (c < 0) return { text: text.slice(0, n0) + text.slice(a), sel: caretAt(n0) };
        if (c === a) return cut(n0, c + 1);
        return { text: text.slice(0, n0) + text.slice(a, c) + text.slice(c + 1), sel: caretAt(n0) };
      }
      return move(j);
    }
    // Zählerbeginn: hinter der „(“ eines Bruchs
    if (a >= 1 && text[a - 1] === "(") {
      const close = matchClose(text, a - 1);
      if (close >= 0 && text.startsWith("/(", close + 1)) {
        if (close !== a) return move(a - 1);
        const dc = matchClose(text, close + 2);
        if (dc < 0) return { text: text.slice(0, a - 1) + text.slice(close + 3), sel: caretAt(a - 1) };
        if (dc === close + 3) return cut(a - 1, dc + 1);
        return { text: text.slice(0, a - 1) + text.slice(close + 3, dc) + text.slice(dc + 1), sel: caretAt(a - 1) };
      }
    }
    // hinter „√(“ bzw. „^(“
    if (a >= 2 && (text.slice(a - 2, a) === "√(" || text.slice(a - 2, a) === "^(")) {
      const c = matchClose(text, a - 1);
      if (c === a) return cut(a - 2, c + 1);
      if (c > a) return move(a - 2);
      return deleteAt(text, sel, -1);
    }
    // hinter dem Ende von Nenner bzw. Wurzel: erst in das Feld zurück
    if (a >= 1 && (isDenCloser(text, a - 1) || isRootCloser(text, a - 1))) return move(a - 1);
    return deleteAt(text, sel, -1);
  }
  if (text.startsWith(")/(", a)) return move(a + 3);
  if (text.startsWith("√(", a)) return move(a + 2);
  if (text[a] === "(" && matchClose(text, a) >= 0 && text.startsWith("/(", matchClose(text, a) + 1)) return move(a + 1);
  if (isDenCloser(text, a) || isRootCloser(text, a)) return move(a + 1);
  return deleteAt(text, sel, 1);
}
