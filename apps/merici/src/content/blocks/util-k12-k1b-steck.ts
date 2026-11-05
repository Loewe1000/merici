// Jahrgang 12/13 · Kapitel 1 (1.3): gemeinsamer Aufbau der Steckbrief-Blöcke (Steck, solveSteps, Hinweise, Fehlerterme) für k12-k1b-steckbrief.ts und util-k12-k1b-ea.ts
// Siehe docs/AUFGABEN-LEITFADEN.md, docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP1.md.
// Mehrschrittig: je Schritt eigene Prüfung, eigener Tipp, eigene typische Fehler. Kein Taschenrechner, außer wo der Block es sagt.
// Bausteine: util-k12-k1b.ts (Ansatz, Bedingungen, LGS-Lösungsweg). eA-Blöcke: util-k12-k1b-ea.ts, Mischungsrechnung: util-k12-k1b-gemisch.ts.

import type {
  Content,
  MathContent,
  Mistake,
  Rng,
  Step,
  TermGap,
} from "../types";
import {
  ansatzTexOf,
  ansatzWorked,
  coefFieldsStep,
  condWorked,
  derPair,
  derTex,
  eqAnswer,
  eqGap,
  eqMistakes,
  eqText,
  fmt,
  funcWorked,
  gaussWorked,
  isHalf,
  isInt,
  leftTex,
  mis,
  pick,
  polyAnswer,
  polyOf,
  polyPlain,
  probeWorked,
  r6,
  ROMAN,
  step,
  text,
  tfPoly,
  txf,
  valueOf,
  type Ansatz,
  type Cond,
  type Poly,
  coefRow,
  gaussRows,
} from "./util-k12-k1b";

export const FN = ["f", "g", "h"];
export const fname = (rng: Rng, avoid: string[] = []) => pick(rng, FN.filter((n) => !avoid.includes(n)));
export const sub = (o: number) => ["", "′", "″"][o];
export const prime = (o: number) => "'".repeat(o);
export const rule = (v = "x") => `\\left(${v}^{n}\\right)'=n\\cdot ${v}^{n-1}`;

export const ansatzMath = (name: string, an: Ansatz, v = "x"): MathContent => ({ t: "math", tex: `${name}(${v})=${ansatzTexOf(an, v)}` });
export const derMath = (name: string, an: Ansatz, o: number, v = "x"): MathContent => ({ t: "math", tex: `${name}${prime(o)}(${v})=${derTex(an, o, v)}` });

export const SUPD = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const supOf = (n: number) => String(n).split("").map((d) => SUPD[Number(d)]).join("");
export const ffac = (e: number, o: number) => { let r = 1; for (let i = 0; i < o; i++) r *= e - i; return r; };

/** typische falsche Ableitungen des Ansatzes (Term-Feld) */
export function derMistakes(an: Ansatz, o: number, v = "x"): NonNullable<TermGap["mistakes"]> {
  const live = an.exps.map((e, i) => ({ e, l: an.L[i] })).filter(({ e }) => e - o >= 0 && ffac(e, o) !== 0);
  const pw = (n: number) => (n === 0 ? "" : n === 1 ? v : v + supOf(n));
  const join = (parts: string[]) => parts.map((s, i) => (i && !s.startsWith("-") ? "+" : "") + s).join("");
  const coef = (e: number) => (ffac(e, o) === 1 ? "" : String(ffac(e, o)));
  const examples = derPair(an, o, v);
  const out: NonNullable<TermGap["mistakes"]> = [
    { term: join(live.map(({ e, l }) => (e - o === 0 ? l : `${coef(e)}${l}${pw(e)}`))), message: "Beim Ableiten sinkt die Hochzahl um 1.", why: `${examples}: Die Hochzahl wird um 1 kleiner. Hier ist sie stehen geblieben.`, next: "Leite jeden Summanden einzeln ab: Hochzahl nach vorn, dann um 1 senken.", row: 0, short: "Hochzahl um 1 senken." },
    { term: join(live.map(({ e, l }) => `${l}${pw(e - o)}`)), message: "Die Hochzahl wird beim Ableiten zum Faktor vor dem Buchstaben.", why: `${examples}: Die Hochzahl wird zum Faktor. Hier fehlen die Faktoren.`, next: "Setze die alte Hochzahl als Faktor vor den Summanden.", row: 0, short: "Hochzahl wird zum Faktor." },
    { term: join(live.map(({ e }) => `${coef(e) || "1"}${pw(e - o)}`)), message: `${an.L.slice(0, 3).join(", ")} bleiben als Faktoren stehen.`, why: "Die Buchstaben sind feste Zahlen: Sie werden beim Ableiten weder ersetzt noch weggelassen.", next: `Behalte die Buchstaben in jedem Summanden und leite nur das ${v} ab.`, row: 0, short: "Die Buchstaben bleiben stehen." },
  ];
  return out.filter((x, i, arr) => arr.findIndex((y) => y.term === x.term) === i);
}

// ===========================================================================
// Gemeinsamer Aufbau: Steckbrief lösen (Gleichungen → Koeffizienten → Funktion)

export interface Steck {
  name: string; an: Ansatz; f: Poly; conds: Cond[];
  /** Beschriftung je Bedingung vor dem Gleichungs-Feld */
  labels: string[];
  /** Tipp je Bedingung */
  hints: string[];
  /** Text der Aufgabe (Anzeige über den Schritten) */
  sentence: string;
  /** ein Taschenrechner darf helfen */
  tr?: boolean;
}

export const HINT0 = "Der Punkt liegt auf dem Graphen: Setze x ein, y ist der Funktionswert.";
export const HINT1X = "Ein Extrempunkt hat die Steigung 0: Setze x in die Ableitung ein.";
export const HINT1M = "Die Steigung gehört zur Ableitung: Setze x in f′ ein.";
export const HINT2 = "Im Wendepunkt ist die zweite Ableitung 0: Setze x in f″ ein.";
export const hintOf = (c: Cond, extrem = true) => (c.o === 0 ? HINT0 : c.o === 1 ? (extrem && c.y === 0 ? HINT1X : HINT1M) : HINT2);

/** Koeffizienten-Fehler: Vorzeichen vertauscht, Werte vertauscht */
export function coefMistakes(vals: number[], i: number, row: number): Mistake[] {
  const out: Mistake[] = [];
  const v = vals[i];
  if (v !== 0) out.push(mis(r6(-v), "Setze deinen Wert in eine Gleichung ein und prüfe das Vorzeichen.", "Das Vorzeichen eines Koeffizienten geht beim Umformen leicht verloren.", "Setze deine Werte in eine Gleichung ein: Stimmt sie?", row, "Vorzeichen prüfen."));
  vals.forEach((w, j) => { if (j !== i && w !== v && w !== 0 && out.length < 3) out.push(mis(w, "Prüfe die Zuordnung: Welcher Wert gehört zu welchem Buchstaben?", "Der Wert passt zu einem anderen Koeffizienten.", "Setze deine Werte in eine Gleichung ein: Stimmt sie?", row, "Buchstaben zuordnen.")); });
  return out;
}

/** typische falsche Funktionsterme */
export function fnMistakes(S: Steck, coefs: number[]): NonNullable<TermGap["mistakes"]> {
  const out: NonNullable<TermGap["mistakes"]> = [];
  const seen = new Set<string>([polyAnswer(S.f)]);
  const x0 = S.conds.find((c) => c.o === 0 && c.x !== 0) ?? S.conds[0];
  const add = (p: Poly, message: string, why: string, short: string) => {
    const ans = polyAnswer(p);
    if (seen.has(ans) || out.length >= 3) return;
    seen.add(ans);
    out.push({ term: ans, message, why, next: x0.o === 0 ? `Setze x = ${fmt(x0.x)} in deinen Term ein: Kommt ${fmt(x0.y)} heraus?` : "Setze eine Stelle der Aufgabe in deinen Term ein.", row: 1, short });
  };
  const idx = coefs.map((c, i) => [c, i] as const).filter(([c]) => c !== 0);
  if (idx.length >= 2) {
    const sw = [...coefs]; [sw[0], sw[1]] = [sw[1], sw[0]];
    add(polyOf(S.an, sw), "Die Koeffizienten gehören zu bestimmten Hochzahlen: a zur höchsten, dann der Reihe nach.", "Die Werte stehen bei den falschen Hochzahlen.", "Koeffizienten den Hochzahlen zuordnen.");
  }
  const neg = [...coefs]; const k = coefs.findIndex((c, i) => i > 0 && c !== 0);
  if (k > 0) { neg[k] = -neg[k]; add(polyOf(S.an, neg), "Prüfe die Vorzeichen deiner Koeffizienten mit einer Bedingung der Aufgabe.", "Ein Vorzeichen ist beim Übertragen verloren gegangen.", "Vorzeichen prüfen."); }
  const neg0 = [...coefs]; neg0[0] = -neg0[0]; add(polyOf(S.an, neg0), "Prüfe das Vorzeichen von a mit einer Bedingung der Aufgabe.", "Das Vorzeichen des ersten Koeffizienten bestimmt die Form des Graphen.", "Vorzeichen prüfen.");
  return out;
}

/** Schritte zu einem Steckbrief: Gleichungen (gruppiert), Koeffizienten, Funktion */
export function solveSteps(S: Steck, groups: number[][], o: { coefHint?: string; decimal?: boolean } = {}): Step[] {
  const { name, an, conds, f } = S;
  const steps: Step[] = [];
  const rows = gaussRows(an, conds);
  const coefs = an.exps.map((e) => f[e] ?? 0);
  groups.forEach((g) => {
    const content: Content[] = [ansatzMath(name, an)];
    const needDer = g.some((i) => conds[i].o > 0);
    if (needDer) content.push({ t: "math", tex: [1, 2].filter((k) => g.some((i) => conds[i].o === k)).map((k) => `${name}${prime(k)}(x)=${derTex(an, k)}`).join("\\qquad ") });
    g.forEach((i) => content.push(text(`${ROMAN[i]}: ${S.labels[i]}   `, eqGap(eqAnswer(an, conds[i]), eqMistakes(an, conds[i], name, 1 + g.indexOf(i))))));
    const dmax = Math.max(...g.map((i) => conds[i].o));
    const worked = [ansatzWorked(name, an, dmax), ...g.map((i) => condWorked(name, an, conds[i], `Bedingung ${ROMAN[i]}`, "x", false))];
    // Fehler-Zeile: jede Bedingung hat ihre Zeile (Index 1 + Position)
    steps.push(step(g.length > 1 ? "Stelle die Gleichungen für die Koeffizienten auf." : `Stelle die Gleichung ${ROMAN[g[0]]} auf.`, content, g.length > 1 ? "Jede Angabe liefert eine Gleichung. Setze die Stelle in f, f′ oder f″ ein, wie es die Angabe verlangt." : S.hints[g[0]], g.map((i) => `${ROMAN[i]}: ${eqText(an, conds[i])}`).join("; "), worked));
  });
  const lgs = chainRows(an, conds.map((c) => ({ c: coefRow(an, c), r: c.y })));
  const gw = gaussWorked(an.L, rows);
  const probe = probeWorked(name, f, conds);
  const lastRow = gw.lines.length;
  const coefMs = an.exps.map((_, i) => coefMistakes(coefs, i, lastRow));
  const sNF = step(S.tr ? "Löse das Gleichungssystem." : "Löse das Gleichungssystem.", [lgs, text(...coefFieldsStep(an, coefs, coefMs))],
    o.coefHint ?? "Beginne mit der Gleichung, in der die wenigsten Buchstaben vorkommen, und eliminiere schrittweise.", an.L.map((l, i) => `${l} = ${fmt(coefs[i])}`).join(", "), [...gw.lines, probe]);
  steps.push(sNF);
  const sTF = step(`Gib die Funktion ${name} an.`, [{ t: "math", tex: `${name}(x)=${ansatzTexOf(an)}` }, text(`${name}(x) = `, tfPoly(f, { mistakes: fnMistakes(S, coefs) }))],
    "Setze die Koeffizienten in den Ansatz ein. Prüfe mit einer Bedingung der Aufgabe.", `${name}(x) = ${polyPlain(f)}`, [funcWorked(name, an, f), probe]);
  steps.push(sTF);
  return steps;
}

/** LGS-Anzeige der ganzzahligen Gleichungen */
export function chainRows(an: Ansatz, rows: { c: number[]; r: number }[]): Content {
  const tex = `\\begin{aligned}${rows.map((r, i) => `\\lbl{${ROMAN[i]}} && ${leftTex(r.c, an.L)} &= ${txf(r.r)} &&`).join("\\\\")}\\end{aligned}`;
  return { t: "math", tex };
}

export const ptT = (n: string, x: number, y: number) => `${n}(${fmt(x)} | ${fmt(y)})`;
export const half = (v: number) => isHalf(v);

/** Kubik mit f′ = 3a(x − r1)(x − r2) und f(0) = d */
export function cubicOf(a: number, r1: number, r2: number, d: number): Poly {
  return [d, 3 * a * r1 * r2, (-3 * a * (r1 + r2)) / 2, a].map(r6);
}
export const coefOk = (p: Poly, max = 12, halves = true) => p.every((c) => (halves ? half(c) : isInt(c)) && Math.abs(c) <= max);
export const artOf = (f: Poly, x: number): "Hochpunkt" | "Tiefpunkt" | null => { const s = valueOf(f, 2, x); return s < -1e-9 ? "Hochpunkt" : s > 1e-9 ? "Tiefpunkt" : null; };

