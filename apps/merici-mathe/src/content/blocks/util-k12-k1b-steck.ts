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
// Zweiter Tipp (hintRetry): erster Rechenschritt mit den Zahlen der Aufgabe

/** Summand als Text: 3ax², −x, 7 */
const mono = (coef: number, l: string, p: number, v = "x") => {
  const sign = coef < 0 ? "−" : "";
  const abs = Math.abs(coef);
  const body = `${l}${p === 0 ? "" : p === 1 ? v : v + supOf(p)}`;
  return `${sign}${abs === 1 && body ? "" : fmt(abs)}${body}`;
};

/** erster Summand der o-ten Ableitung, z. B. „Aus ax³ wird 3ax²“ */
export function derRetryText(an: Ansatz, o: number, v = "x"): string | undefined {
  const live = an.exps.map((e, i) => ({ e, l: an.L[i] })).filter(({ e }) => e - o >= 0 && ffac(e, o) !== 0);
  if (live.length < 2) return undefined;
  const { e, l } = live[0];
  const src = mono(1, l, e, v), dst = mono(ffac(e, o), l, e - o, v);
  const head = o === 2 ? `Beim zweiten Ableiten wird aus ${src} der Summand ${dst}.` : `Aus ${src} wird ${dst}.`;
  return `${head} Den nächsten Summanden leitest du genauso ab.`;
}

/** erster Summand der o-ten Ableitung eines Polynoms, z. B. „Aus x³ wird 6x“ */
export function polyDerRetry(f: Poly, o: number, v = "x"): string | undefined {
  const terms = f.map((c, e) => ({ c, e })).filter(({ c, e }) => c !== 0 && e >= o);
  if (terms.length < 2) return undefined;
  const { c, e } = terms[terms.length - 1];
  const src = mono(c, "", e, v), dst = mono(r6(c * ffac(e, o)), "", e - o, v);
  const head = o === 2 ? `Beim zweiten Ableiten wird aus ${src} der Summand ${dst}.` : `Aus ${src} wird ${dst}.`;
  return `${head} Den nächsten Summanden leitest du genauso ab.`;
}

/** erste Zahl eines Gleichungs-Schritts, z. B. „Rechne zuerst (−2)³ = −8 …“ */
export function eqRetryText(an: Ansatz, c: Cond, v = "x"): string | undefined {
  const live = an.exps.map((e, i) => ({ e, l: an.L[i] })).filter(({ e }) => e - c.o >= 0 && ffac(e, c.o) !== 0);
  if (!live.length) return undefined;
  if (c.x === 0) {
    const hit = live.filter(({ e }) => e === c.o);
    if (hit.length !== 1) return undefined;
    return `Bei x = 0 fallen alle Glieder mit x weg, übrig bleibt ${mono(ffac(c.o, c.o), hit[0].l, 0, v)}. Trage es als Summand ein.`;
  }
  const { e, l } = live[0];
  const fac = ffac(e, c.o), p = e - c.o;
  const xTxt = c.x < 0 ? `(${fmt(c.x)})` : fmt(c.x);
  if (p === 0) {
    return `Das Glied ${mono(fac, l, 0, v)} hängt nicht von x ab. Welcher Summand kommt als nächstes?`;
  }
  if (p === 1) {
    return `Rechne zuerst ${mono(fac, l, 0, v)} · ${xTxt} = ${mono(r6(fac * c.x), l, 0, v)}. Welcher Summand kommt als nächstes?`;
  }
  const val = mono(r6(fac * c.x ** p), l, 0, v);
  return `Rechne zuerst ${xTxt}${supOf(p)} = ${fmt(c.x ** p)}, damit wird aus ${mono(fac, l, 0, v)} · ${xTxt}${supOf(p)} der Summand ${val}. Welcher Summand kommt als nächstes?`;
}

/** LGS: Zeile mit zwei Buchstaben nach einem Buchstaben umgestellt, z. B. „Aus Zeile I folgt b = 2 − a.“ */
export function lgsRetryText(an: Ansatz, rows: { c: number[]; r: number }[]): string | undefined {
  if (!rows.length) return undefined;
  const counts = rows.map((r) => r.c.filter((v) => v !== 0).length);
  const mi = counts.indexOf(Math.min(...counts));
  const idx = rows[mi].c.map((v, j) => (v !== 0 ? j : -1)).filter((j) => j >= 0);
  if (idx.length !== 2) return undefined;
  const j = idx.filter((k) => Math.abs(rows[mi].c[k]) === 1).pop() ?? idx[1];
  const cj = rows[mi].c[j], other = idx.find((k) => k !== j)!;
  const rhs = r6(rows[mi].r / cj), co = r6(-rows[mi].c[other] / cj);
  if ((!isInt(rhs) && !isHalf(rhs)) || (!isInt(co) && !isHalf(co))) return undefined;
  const tail = co === 0 ? "" : ` ${co > 0 ? "+" : "−"} ${Math.abs(co) === 1 ? "" : fmt(Math.abs(co))}${an.L[other]}`;
  return `Aus Zeile ${ROMAN[mi]} folgt ${an.L[j]} = ${fmt(rhs)}${tail}. Setze das in ${mi + 1 < rows.length ? `Zeile ${ROMAN[mi + 1]}` : "die nächste Zeile"} ein.`;
}

/** Funktionsterm: erstes Glied mit der höchsten Hochzahl */
export function fnRetryText(f: Poly, v = "x"): string | undefined {
  const terms = f.map((c, e) => ({ c, e })).filter(({ c }) => c !== 0);
  if (terms.length < 2) return undefined;
  const { c, e } = terms[terms.length - 1];
  return `Beginne beim Glied mit der höchsten Hochzahl: ${mono(c, "", e, v)}. Die übrigen Glieder hängst du mit ihrem Vorzeichen an.`;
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

/** Tipp zu einer Bedingung mit den Zahlen dieser Aufgabe */
export function condHint(name: string, c: Cond, i = 0): string {
  const p = ptT(i === 0 ? "P" : i === 1 ? "Q" : "R", c.x, c.y);
  if (c.o === 0) {
    if (c.x === 0) return `Der y-Achsenabschnitt ist ${fmt(c.y)}. Was bleibt in ${name}(0) übrig?`;
    return `Der Punkt ${p} liegt auf dem Graphen. Setze ${fmt(c.x)} in ${name}(x) ein.`;
  }
  if (c.o === 1) {
    if (c.y === 0) return `An der Stelle ${fmt(c.x)} ist die Steigung 0. Setze ${fmt(c.x)} in ${name}′ ein.`;
    return `An der Stelle ${fmt(c.x)} ist die Steigung ${fmt(c.y)}. Welche Ableitung brauchst du dafür?`;
  }
  return `Was gilt an der Stelle ${fmt(c.x)} für ${name}″? Setze ${fmt(c.x)} in ${name}″(x) ein.`;
}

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
    const eqHint = g.length > 1
      ? `${g.length} Angaben ergeben ${g.length} Gleichungen. Beginne mit der Angabe „${S.labels[g[0]]}“: Setzt du dort f, f′ oder f″ ein, und an welcher Stelle?`
      : condHint(name, conds[g[0]]);
    const eqStep = step(g.length > 1 ? "Stelle die Gleichungen für die Koeffizienten auf." : `Stelle die Gleichung ${ROMAN[g[0]]} auf.`, content, eqHint, g.map((i) => `${ROMAN[i]}: ${eqText(an, conds[i])}`).join("; "), worked);
    const eqRetry = eqRetryText(an, conds[g[0]]);
    steps.push(eqRetry ? { ...eqStep, hintRetry: eqRetry } : eqStep);
  });
  const lgs = chainRows(an, conds.map((c) => ({ c: coefRow(an, c), r: c.y })));
  const gw = gaussWorked(an.L, rows);
  const probe = probeWorked(name, f, conds);
  const lastRow = gw.lines.length;
  const coefMs = an.exps.map((_, i) => coefMistakes(coefs, i, lastRow));
  const nUnk = an.exps.length;
  const counts = rows.map((r) => r.c.filter((v) => v !== 0).length);
  const min = Math.min(...counts);
  const tied = counts.map((v, i) => (v === min ? i : -1)).filter((i) => i >= 0);
  const mi = tied[0];
  const only = an.L.filter((_, j) => rows[mi].c[j] !== 0);
  const autoCoef = only.length === 1
    ? `${nUnk} Gleichungen für ${nUnk} Unbekannte; in Zeile ${ROMAN[mi]} steht nur ${only[0]}. Beginne dort.`
    : tied.length > 1
      ? `${nUnk} Gleichungen für ${nUnk} Unbekannte; Zeile ${tied.map((i) => ROMAN[i]).join(" und ")} haben je ${min} Buchstaben. Welche der Zeilen lässt sich leichter nach einem Buchstaben umstellen?`
      : `${nUnk} Gleichungen für ${nUnk} Unbekannte; in Zeile ${ROMAN[mi]} stehen die wenigsten Buchstaben. Beginne dort.`;
  const sNF = step(S.tr ? "Löse das Gleichungssystem." : "Löse das Gleichungssystem.", [lgs, text(...coefFieldsStep(an, coefs, coefMs))],
    o.coefHint ?? autoCoef, an.L.map((l, i) => `${l} = ${fmt(coefs[i])}`).join(", "), [...gw.lines, probe]);
  const lgsRetry = lgsRetryText(an, rows);
  steps.push(lgsRetry ? { ...sNF, hintRetry: lgsRetry } : sNF);
  const pc = conds.find((c) => c.o === 0 && c.x !== 0) ?? conds[0];
  const sTF = step(`Gib die Funktion ${name} an.`, [{ t: "math", tex: `${name}(x)=${ansatzTexOf(an)}` }, text(`${name}(x) = `, tfPoly(f, { mistakes: fnMistakes(S, coefs) }))],
    `Setze deine Koeffizienten in den Ansatz ein. Prüfe zum Beispiel ${name}(${fmt(pc.x)}) = ${fmt(pc.y)}.`, `${name}(x) = ${polyPlain(f)}`, [funcWorked(name, an, f), probe]);
  const fnRetry = fnRetryText(f);
  steps.push(fnRetry ? { ...sTF, hintRetry: fnRetry } : sTF);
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

