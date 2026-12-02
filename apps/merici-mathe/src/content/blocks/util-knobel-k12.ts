// Helfer für die Knobelaufgaben der Qualifikationsphase (knobel-k12-*.ts). Siehe docs/plan-knobeln/KLASSE-11-13.md.
// Nur vorhandene Formate: Zahlenlücken (auch mit Bedingung accept, distinct, sum), Termlücken, Formel-Bausteine mit
// Lücken (Mx), Vektorfelder mit Regel (vecInput), Auswahl und Tabellen. Keine neuen Prüffunktionen.

import type { BlockDef, Content, Inline, Level, MathContent, NumberGap, Rng, Step, WorkedLine } from "../types";
import { blk, cl, choiceOf, fm, isInt, N, pm, T, tm, tx, txp, ALL, byLevel, coin, fmt, pick, randInt, retry, sample, shuffle, step, text, wl, type Draft } from "./util-k12-k2c";
import { mx, mt, vecInput, ptInput, type Wrong } from "./util-k12-k5";
import { tf } from "./util-k11-k3b";
import { polyInput, polyTex, polyFn } from "./util-k11-poly";

export { blk, cl, choiceOf, fm, isInt, N, pm, T, tm, tx, txp, ALL, byLevel, coin, fmt, pick, randInt, retry, sample, shuffle, text, wl, mx, mt, vecInput, ptInput, tf, polyInput, polyTex, polyFn };
export type { BlockDef, Content, Draft, Level, MathContent, NumberGap, Rng, Wrong };

/** Schritt mit Tipp (hint), zweitem Tipp (hintRetry) und Lösungsweg; die Kurzfassung entsteht aus den Erklärsätzen */
export function S(instruction: string, content: Content[], hint: string, hintRetry: string, worked: WorkedLine[]): Step {
  const explanation = worked.map((w) => w.text).join("; ");
  return { ...step(instruction, content, hint, explanation, worked), hintRetry };
}

/** Beschriftung und Lücke in getrennten Zeilen: je ein text-Inhalt */
export const line = (...parts: Inline[]): Content => text(...parts);

/** Tabelle mit Kopfzeile */
export const tab = (head: (string | Inline[])[], rows: (string | Inline | Inline[])[][]): Content => {
  const cell = (c: string | Inline | Inline[]): Inline[] => (Array.isArray(c) ? c : [c]);
  return { t: "table", head: head.map((h) => (typeof h === "string" ? [h] : h)), rows: rows.map((r) => r.map(cell)) };
};

/** Einfachauswahl: richtige Option plus falsche mit je eigener Rückmeldung (Zeile row im Lösungsweg) */
export function pickOne(rng: Rng, correct: string, wrong: [string, string][], row = 0): Content {
  const right = correct;
  const wr = wrong;
  return choiceOf(rng, right, wr.map(([t, message]) => ({ text: t, message })), row);
}

/** Fehlerwert mit Rückmeldung und Zeile im Lösungsweg (ohne Lösung) */
export const mr = (value: number, message: string, row = 0) => pm(value, message, undefined, undefined, row);

/** Zahlfeld mit Minus- und Komma-Taste, gewünschter Breite */
export const num = (answer: number, mistakes: ReturnType<typeof mr>[] = [], extra: Partial<NumberGap> = {}): NumberGap => N(answer, mistakes, { width: 3, ...extra });

/** Koeffizient vor einer Variablen als TeX: 1 entfällt, −1 als „-“ */
export const coefTex = (c: number): string => (c === 1 ? "" : c === -1 ? "-" : tx(c));

/**
 * Lineare Gleichung als Formel-Baustein: coefs[i] · vars[i] (Nullen entfallen; eine Zahlenlücke steht an ihrer Stelle),
 * rechts eine Zahl oder eine Zahlenlücke.
 */
export function linEq(coefs: (number | NumberGap)[], vars: string[], rhs: number | NumberGap, lead = ""): MathContent {
  const m = mx().t(lead);
  let first = true;
  coefs.forEach((c, i) => {
    if (typeof c === "number") {
      if (c === 0) return;
      const abs = Math.abs(c);
      m.t(first ? (c < 0 ? "-" : "") : c < 0 ? "-" : "+");
      m.t(`${abs === 1 ? "" : tx(abs)}${vars[i]}`);
    } else {
      if (!first) m.t("+");
      m.gap(c).t(vars[i]);
    }
    first = false;
  });
  m.t("=");
  if (typeof rhs === "number") m.t(rhs); else m.gap(rhs);
  return m.done("left");
}

/** lineare Gleichung als TeX */
export function linEqTex(coefs: number[], vars: string[], rhs: number): string {
  let out = "";
  coefs.forEach((c, i) => {
    if (c === 0) return;
    const abs = Math.abs(c);
    out += `${out ? (c < 0 ? "-" : "+") : c < 0 ? "-" : ""}${abs === 1 ? "" : tx(abs)}${vars[i]}`;
  });
  return `${out || "0"}=${tx(rhs)}`;
}

/** lineare Gleichung als Text („2x − y + 3z = 7“) */
export function linEqText(coefs: number[], vars: string[], rhs: number): string {
  let out = "";
  coefs.forEach((c, i) => {
    if (c === 0) return;
    const abs = Math.abs(c);
    out += `${out ? (c < 0 ? " − " : " + ") : c < 0 ? "−" : ""}${abs === 1 ? "" : fm(abs)}${vars[i]}`;
  });
  return `${out || "0"} = ${fm(rhs)}`;
}

/** Ein Gleichungssystem untereinander als Formel (Zeilen mit römischer Nummer) */
export function systemTex(rows: string[]): MathContent {
  const nr = ["\\mathrm{I}", "\\mathrm{II}", "\\mathrm{III}", "\\mathrm{IV}"];
  return mt(`\\begin{aligned}${rows.map((r, i) => `${nr[i]}\\quad ${r.replace("=", "&=")}`).join("\\\\")}\\end{aligned}`);
}

/** Zahl als Text mit Klammern, wenn negativ: (−2) */
export const pt = (x: number): string => (x < 0 ? `(${fm(x)})` : fm(x));
