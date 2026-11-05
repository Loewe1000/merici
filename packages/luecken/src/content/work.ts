// Zwischenrechnung in Zahlenfeldern („144 + 0 + 25“): Auswertung der getippten Rechnung (+ − · : ², Klammern) und
// die Liste der Felder, die sie annehmen (WeakSet, gesetzt von markWork in lines.ts – verändert weder Aufgabe noch Fingerabdruck).
import type { NumberGap } from "@app/src/content/types";

/** Felder, die eine Rechnung annehmen (zusätzlich zu gap.work === true) */
export const workGaps = new WeakSet<NumberGap>();
export const isWork = (gap: NumberGap) => gap.work === undefined ? workGaps.has(gap) : gap.work;

/** Steht eine Rechnung im Feld (Rechenzeichen oder Klammer; ein Minus vorn ist nur ein Vorzeichen)? Bruchstrich zählt nicht. */
export const isWorkExpr = (text: string) => /[+·*:()²×÷^]/.test(text) || /[\d)²]\s*[-−–]/.test(text);

/**
 * Wert einer Rechnung: Zahlen mit Komma, + − · * × : ÷, Klammern, ² (auch ^2 und ³). Unvollständig oder unlesbar → null.
 * Punkt und Leerzeichen in Zahlen werden wie in parseNumber als Tausendergruppen gelesen.
 */
export function evalWork(text: string): number | null {
  const src = text.replace(/[  ]/g, " ").replace(/[−–]/g, "-").replace(/[×*]/g, "·").replace(/÷/g, ":");
  let pos = 0;
  const skip = () => { while (src[pos] === " ") pos++; };
  const number = (): number | null => {
    skip();
    const match = /^\d+(?:[ .]\d{3})*(?:,\d+)?|^\d*,\d+|^\d+\.\d+/.exec(src.slice(pos));
    if (!match) return null;
    pos += match[0].length;
    const raw = match[0].replace(/[ ]/g, "");
    const clean = raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(?:\.\d{3})+$/.test(raw) ? raw.replace(/\./g, "") : raw;
    const value = Number(clean);
    return Number.isFinite(value) ? value : null;
  };
  const power = (value: number): number | null => {
    for (;;) {
      skip();
      if (src[pos] === "²") { pos++; value = value * value; }
      else if (src[pos] === "³") { pos++; value = value * value * value; }
      else if (src[pos] === "^") {
        const m = /^\^\(?(-?\d+)\)?/.exec(src.slice(pos));
        if (!m) return null;
        pos += m[0].length;
        value = value ** Number(m[1]);
      } else return Number.isFinite(value) ? value : null;
    }
  };
  const atom = (): number | null => {
    skip();
    if (src[pos] === "-") { pos++; const v = atom(); return v === null ? null : -v; }
    if (src[pos] === "+") { pos++; return atom(); }
    if (src[pos] === "(") {
      pos++;
      const inner = sum();
      skip();
      if (inner === null || src[pos] !== ")") return null;
      pos++;
      return power(inner);
    }
    const value = number();
    return value === null ? null : power(value);
  };
  const product = (): number | null => {
    let value = atom();
    for (;;) {
      skip();
      const op = src[pos];
      if (value === null || (op !== "·" && op !== ":")) return value;
      pos++;
      const right = atom();
      if (right === null) return null;
      if (op === ":" && right === 0) return null;
      value = op === "·" ? value * right : value / right;
    }
  };
  function sum(): number | null {
    let value = product();
    for (;;) {
      skip();
      const op = src[pos];
      if (value === null || (op !== "+" && op !== "-")) return value;
      pos++;
      const right = product();
      if (right === null) return null;
      value = op === "+" ? value + right : value - right;
    }
  }
  const result = sum();
  skip();
  return result !== null && pos === src.length && Number.isFinite(result) ? result : null;
}

/** Wert als Eingabetext (deutsches Komma, höchstens 10 Nachkommastellen) – damit ihn die gewöhnliche Zahlprüfung bewertet */
export const workValueText = (value: number) => String(Number(value.toPrecision(12))).replace(".", ",");
