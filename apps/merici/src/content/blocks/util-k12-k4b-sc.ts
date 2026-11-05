// Jahrgang 12/13 · Kapitel 4.4 (Agent B): gemeinsame Aufgabenbausteine für die Scharblöcke.
// Alle Term-Felder eines Blocks haben dieselben Tasten (exp, ln, √, Bruch, Potenz) und vars ["x", L] – die Tasten verraten nichts.

import type { Content, MathContent, MathSlot, NumberGap, Rng, SelectGap, TermGap } from "../types";
import { KEYS_ALL, TG } from "./util-k12-k3c";
import { choiceOf as choiceOfBase, pm as pmBase, tm as tmBase, type Opt } from "./util-k12-k2c";
import { exprInp, exprTex, type Expr, type Fam } from "./util-k12-k4b-schar";

export { KEYS_ALL };

/** Stichwort und Regel zu häufigen Fehlerarten – schlüsselneutral, ergänzt nur die Fehlerkarte */
function mistMeta(why?: string, message?: string): { tag?: string; rule?: string } {
  const t = `${why ?? ""} ${message ?? ""}`;
  if (/Vorzeichen/.test(t)) return { tag: "Vorzeichen", rule: "Achte auf das Vorzeichen: negative Parameter in Klammern setzen und jeden Umformungsschritt prüfen." };
  if (/nur einmal abgeleitet|Ableitung fehlt|zu wenig gebildet|noch einmal ab|Leite .* noch einmal|zweimal ab/i.test(t)) return { tag: "Ableitung fehlt", rule: "Wert, Steigung und Krümmung kommen von f, f′ und f″ – leite so oft ab, wie es die Größe verlangt." };
  if (/vertauscht|Vertausch/.test(t)) return { tag: "vertauscht", rule: "Prüfe, welche Größe zu welcher Achse, Stelle oder Größe gehört." };
  if (/Steigung/.test(t) && /Krümmung|zweite Ableitung/.test(t)) return { tag: "Ableitungsebene", rule: "f liefert Funktionswerte, f′ die Steigung, f″ die Krümmung." };
  if (/Reihenfolge/.test(t)) return { tag: "Reihenfolge", rule: "Die kleinere Stelle steht zuerst: x₁ < x₂." };
  if (/Nullstelle/.test(t) && /Parameter/.test(t)) return { tag: "Parameter in der Nullstelle", rule: "Enthält die Nullstelle den Parameter, ändert sie sich mit ihm; kürzt er sich heraus, bleibt sie fest." };
  return {};
}
/** Fehlerzahl mit Stichwort und Regel zu häufigen Fehlerarten (wie pm) */
export const pm = (value: number, message: string, why: string, next: string, row = 0, short?: string, code?: string): ReturnType<typeof pmBase> =>
  ({ ...pmBase(value, message, why, next, row, short, code), ...mistMeta(why, message) });
/** Fehler-Term mit Stichwort und Regel zu häufigen Fehlerarten (wie tm) */
export const tm = (term: string, message: string, why: string, next: string, row = 0, short?: string): ReturnType<typeof tmBase> =>
  ({ ...tmBase(term, message, why, next, row, short), ...mistMeta(why, message) });
/** Auswahl wie choiceOf, Fehlerkarten zusätzlich mit Stichwort und Regel zu häufigen Fehlerarten */
export const choiceOf = (rng: Rng, right: string, wrong: Opt[], row = 0, shuffleOpts = true): Extract<Content, { t: "choice" }> => {
  const c = choiceOfBase(rng, right, wrong, row, shuffleOpts);
  if (c.mistakes?.length) c.mistakes = c.mistakes.map((m) => ({ ...m, ...mistMeta(m.why, m.message) }));
  return c;
};
export const FN = (L: string): string => `f_{${L}}`;
export const defTex = (fam: Fam): string => `${FN(fam.L)}(x)=${exprTex(fam.f)}`;
/** Term-Feld mit festen Tasten und vars ["x", L] */
export const tf = (answer: string, L: string, mistakes: ReturnType<typeof tm>[] = [], extra: Partial<TermGap> = {}): TermGap => TG(answer, ["x", L], mistakes, KEYS_ALL, { width: 14, ...extra });
export const tfE = (e: Expr, L: string, mistakes: ReturnType<typeof tm>[] = [], extra: Partial<TermGap> = {}): TermGap => tf(exprInp(e), L, mistakes, extra);
/** Formel mit genau einer Lücke: lhs = ☐ */
export const slot1 = (lhs: string, gap: MathSlot, rhs = ""): MathContent => ({ t: "math", tex: `${lhs}\\slot{0}${rhs}`, slots: [gap] });
export const slot2 = (a: string, g0: MathSlot, b: string, g1: MathSlot, c = ""): MathContent => ({ t: "math", tex: `${a}\\slot{0}${b}\\slot{1}${c}`, slots: [g0, g1] });
export const mathC = (tex: string): Content => ({ t: "math", tex });
export const posNote = (fam: Fam): string => (fam.pos ? ` Sei ${fam.L} > 0.` : "");
/** Fehler-Term nur dann, wenn er sich von der Lösung unterscheidet (T() filtert das ebenfalls) */
export const mt = (e: Expr, message: string, why: string, next: string, row = 0, short?: string) => tm(exprInp(e), message, why, next, row, short);
export const ptTex = (name: string, L: string, x: Expr, y: Expr): string => `${name}_{${L}}\\left(${exprTex(x)}\\,|\\,${exprTex(y)}\\right)`;
export const selA = (options: string[], answer: number, mistakes: Record<number, string> = {}): SelectGap => ({
  gap: "select", options, answer,
  ...(Object.keys(mistakes).length ? { mistakes: Object.entries(mistakes).map(([k, message]) => ({ option: Number(k), message, why: message, ...mistMeta(undefined, message) })).filter((x) => x.option !== answer) } : {}),
});
export type { NumberGap, Opt };
