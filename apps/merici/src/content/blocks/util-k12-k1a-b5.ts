// Jahrgang 12/13 · Kapitel 1.2 (Teil 1): loesbar-fall-erkennen, loesbar-fall-bestimmen, loesbar-parameter-loesung, loesbar-loesung-pruefen.
// Siehe scratchpad q/DESIGN-KAP1.md.

import type { BlockDef, Content, Mistake, Rng, Step, TermGap } from "../types";
import { m } from "@schule/luecken/src/content/math";
import { elimStep } from "./util-k12-k1a-b2";
import {
  ANZ, ROWN, VX, blk, byLevel, classify, coin, elimMath, elimTrace, fmt, isStufenform, lenChoice, linStr, linTexT, mis, nTex, nn, nonzero, pick, pickSol, randInt, retry, sample, step,
  sysRandom, sysShow, termTex, tgv, toQ, tx, und, wl, X, type Elim, type Row, type Sys,
} from "./util-k12-k1a";

export const gaussB5: BlockDef[] = [];
const idxOf = (k: "none" | "one" | "inf") => (k === "none" ? 0 : k === "one" ? 1 : 2);

// ===========================================================================
// 1. loesbar-fall-erkennen

type Kind = "none" | "one" | "inf";
interface Shown { rows: { l: string; r: string }[]; kind: Kind; zeroRows: number[]; contra: number; free: number }

/** Stufenform mit Nullzeilen; die Zeilen werden als Anzeige-Texte erzeugt */
function stufeShown(rng: Rng, kind: Kind, level: 1 | 2 | 3): Shown {
  const vars = VX;
  const c = nonzero(rng, 1, 7) * pick(rng, [1, 1, -1]);
  const make = (lead: number, zero: number): { a: number[]; c: number } => {
    const a = [0, 0, 0];
    a[lead] = lead === 0 ? nonzero(rng, 1, 3) : nonzero(rng, -3, 3);
    for (let j = lead + 1; j < 3; j++) a[j] = rng() < zero ? 0 : nonzero(rng, -3, 3);
    return { a, c: randInt(rng, -6, 9) };
  };
  const real = (kind === "one" ? 3 : kind === "none" ? (level === 3 ? pick(rng, [2, 3]) : pick(rng, [2, 3])) : pick(rng, level === 2 ? [1, 2] : [2, 2, 1]));
  const rows: { a: number[]; c: number }[] = [];
  for (let i = 0; i < real; i++) rows.push(make(i, 0.25));
  // bei „genau eine Lösung“ steht unten eine Zeile mit nur einer Variablen
  if (kind === "one") { rows[2] = { a: [0, 0, nonzero(rng, 1, 4)], c: randInt(rng, 1, 9) * 1 }; }
  const zeroRows: number[] = [];
  let contra = -1;
  const zero = (c0: number): { a: number[]; c: number } => ({ a: [0, 0, 0], c: c0 });
  if (kind === "none") {
    if (level === 3) {
      const first = coin(rng);
      if (first) { rows.push(zero(0)); zeroRows.push(rows.length - 1); rows.push(zero(c)); contra = rows.length - 1; }
      else { rows.push(zero(c)); contra = rows.length - 1; rows.push(zero(0)); zeroRows.push(rows.length - 1); }
    }
    else { rows.push(zero(c)); contra = rows.length - 1; }
  } else if (kind === "inf") {
    const nz = level === 2 && real === 1 ? 2 : level === 3 ? 2 : pick(rng, [1, 1, 2]);
    for (let i = 0; i < nz; i++) { rows.push(zero(0)); zeroRows.push(rows.length - 1); }
  } else if (level === 3) { rows.push(zero(0)); zeroRows.push(rows.length - 1); }
  // Anzeige: Stufe 1 „0 = c“, Stufe 2 und 3 mit Nullgliedern „0x + 0y + 0z = c“
  const shown = rows.map((r) => {
    const isZero = r.a.every((v) => v === 0);
    if (isZero) return { l: level === 1 ? "0" : pick(rng, ["0x + 0y + 0z", "0z", "0y + 0z"]), r: nTex(r.c) };
    return { l: termTex(r.a, vars), r: nTex(r.c) };
  });
  const realRows = rows.filter((r) => r.a.some((v) => v !== 0));
  return { rows: shown, kind, zeroRows, contra, free: 3 - realRows.length };
}

function erkennenBlock(rng: Rng, level: 1 | 2 | 3) {
  const kind = pick(rng, ["none", "one", "inf"] as Kind[]);
  const sh = stufeShown(rng, kind, level);
  const n = sh.rows.length;
  const s1 = step("Wie viele Lösungen hat das Gleichungssystem?", [sysShow(sh.rows), { t: "choice", options: ANZ, answer: [idxOf(kind)], mistakes: [0, 1, 2].filter((i) => i !== idxOf(kind)).map((i) => ({
    option: i, message: i === 0 ? (kind === "inf" ? "0 = 0 ist immer wahr. Es gibt keinen Widerspruch." : "Jede Variable lässt sich bestimmen, keine Zeile widerspricht sich.") : i === 1 ? (kind === "none" ? "Die Zeile mit 0 = c und c ≠ 0 ist nie erfüllbar." : "Eine Variable bleibt frei oder es ist alles festgelegt – prüfe die Zeilen ohne Variable.") : (kind === "none" ? "0 = c mit c ≠ 0 ist nie wahr: Kein Wert der Variablen rettet das." : "Jede Variable ist durch eine Zeile festgelegt: Es bleibt keine frei."),
    why: "Die Zeilen ohne Variablen entscheiden über die Anzahl der Lösungen.", next: "Lies die Zeile ohne Variablen als Gleichung: Ist sie erfüllbar?", row: 0, short: "Die Zeile ohne Variablen entscheidet." })) }],
  "Was sagt die Zeile, in der keine Variable mehr vorkommt? Kann man sie mit einer Zahl erfüllen?", ANZ[idxOf(kind)],
  [wl("Zeilen ohne Variable lesen", kind === "none" ? "Eine Zeile lautet 0 = c mit c ≠ 0." : kind === "inf" ? "Zeilen ohne Variable lauten 0 = 0." : "Es gibt keine Zeile 0 = c; jede Variable ist festgelegt.", sysShow(sh.rows, {}).tex), wl("Fall", kind === "none" ? "Ein Widerspruch macht das ganze System unlösbar: keine Lösung." : kind === "inf" ? "Weniger Gleichungen als Variablen: eine Variable bleibt frei, unendlich viele Lösungen." : "Jede Variable wird festgelegt: genau eine Lösung.")]);
  // Zusatzfrage: bei „keine“ die Widerspruchszeile, bei „unendlich viele“ die Zahl der freien Variablen
  const cAns = sh.contra >= 0 ? sh.contra : randInt(rng, 0, n - 1);
  const s2none = step("Welche Zeile zeigt, dass es keine Lösung gibt?", [{ t: "choice", options: Array.from({ length: n }, (_, i) => ROWN[i]), answer: [cAns], mistakes: Array.from({ length: n }, (_, i) => i).filter((i) => i !== cAns).map((i) => ({ option: i, message: sh.zeroRows.includes(i) ? "0 = 0 ist immer wahr, das ist kein Widerspruch." : "In dieser Zeile steht noch eine Variable, sie lässt sich erfüllen.", why: "Ein Widerspruch ist eine Zeile 0 = c mit c ≠ 0.", next: "Suche die Zeile, in der keine Variable steht und rechts nicht 0.", row: 0, short: "Hier steht kein Widerspruch." })) }],
    "Sieh auf die Zeile, in der keine Variable mehr vorkommt und rechts nicht 0 steht.", `Zeile ${ROWN[cAns]}`, [wl("Widerspruch suchen", "Eine Zeile lautet 0 = c mit c ≠ 0."), wl("Ergebnis", `Zeile ${ROWN[cAns]} ist der Widerspruch.`)]);
  s2none.showIf = { step: 0, equals: [0] };
  const s2inf = step("Wie viele Variablen bleiben frei wählbar?", [tx("Anzahl: ", nn(sh.free, [mis(sh.free === 1 ? 2 : 1, "Zähle die Zeilen mit Variablen: Die Differenz zu 3 ist die Anzahl der freien Variablen.", "Du hast die Zeilen 0 = 0 mitgezählt oder die Anzahl der Variablen vergessen.", "Drei Variablen minus Zeilen mit Variablen.", 0, "Nur Zeilen mit Variablen zählen.")], { decimal: false }))],
    "Zähle die Zeilen, in denen noch eine Variable vorkommt. Drei Variablen, so viele Gleichungen: Was bleibt übrig?", `${sh.free}`,
    [wl("Gleichungen zählen", `Es bleiben ${3 - sh.free} Gleichungen mit Variablen; Zeilen 0 = 0 geben keine Information.`), wl("Freie Variablen", `3 − ${3 - sh.free} = ${sh.free}.`)]);
  s2inf.showIf = { step: 0, equals: [2] };
  return { steps: [s1, s2none, s2inf], context: `${kind}-${n}z` };
}
gaussB5.push(blk("loesbar-fall-erkennen", byLevel((_l, r) => erkennenBlock(r, 1), (_l, r) => erkennenBlock(r, 2), (_l, r) => erkennenBlock(r, 3))));

// ===========================================================================
// 2. loesbar-fall-bestimmen

function bestimmenL12(rng: Rng, level: 1 | 2) {
  const out = retry(() => {
    const a1 = [1, nonzero(rng, -3, 3), nonzero(rng, -3, 3)];
    const sol = pickSol(rng, 3, -3, 4, { distinct: false });
    const I: Row = { a: a1, c: a1.reduce((s, v, j) => s + v * sol[j], 0) };
    const a2 = [nonzero(rng, -3, 3), nonzero(rng, -3, 3), nonzero(rng, -3, 3)];
    const II: Row = { a: a2, c: a2.reduce((s, v, j) => s + v * sol[j], 0) };
    const al = pick(rng, [1, 1, 2, -1]), be = pick(rng, [1, 1, 2, -1]);
    const delta = (level === 1 ? rng() < 0.55 : rng() < 0.45) ? 0 : pick(rng, [1, 2, 3, -1, -2]);
    const III: Row = { a: I.a.map((v, j) => al * v + be * II.a[j]), c: al * I.c + be * II.c + delta };
    const sys: Sys = [I, II, III];
    if (III.a.some((v) => Math.abs(v) > 9) || III.a.filter((v) => v !== 0).length < 2 || Math.abs(III.c) > 30) return null;
    const tr = elimTrace(sys);
    if (!tr || tr.steps.length !== 3) return null;
    if (tr.steps.some((s) => s.fq > 4 || s.ft > 4)) return null;
    const last = tr.tri[2];
    if (!(last.a.every((v) => v === 0))) return null;
    return { sys, tr, last };
  });
  const { sys, tr, last } = out;
  const cur = sys.map((r) => ({ a: [...r.a], c: r.c }));
  const steps: Step[] = [];
  for (const e of tr.steps) { steps.push(elimStep(e as Elim, cur, 1)); cur[e.t] = e.after; }
  const kind: Kind = last.c === 0 ? "inf" : "none";
  steps.push(step("Wie viele Lösungen hat das System?", [{ t: "choice", options: ANZ, answer: [idxOf(kind)], mistakes: [0, 1, 2].filter((i) => i !== idxOf(kind)).map((i) => ({ option: i, message: kind === "inf" ? (i === 0 ? "In Zeile III steht 0 = 0 – das ist wahr, kein Widerspruch." : "Eine Variable bleibt frei: Es gibt unendlich viele Lösungen.") : (i === 2 ? `Zeile III lautet 0 = ${fmt(last.c)}, das ist nie erfüllt.` : "Mit dem Widerspruch in Zeile III gibt es keine Lösung."), why: "Die letzte Zeile nach dem Umformen entscheidet.", next: "Lies Zeile III als Gleichung ohne Variablen.", row: 0, short: "Die letzte Zeile entscheidet." })) }],
    "Lies die letzte Zeile ohne Variablen als Gleichung. Ist sie wahr, nie wahr oder ist sie 0 = 0?", ANZ[idxOf(kind)],
    [wl("Letzte Zeile lesen", `Zeile III lautet 0 = ${fmt(last.c)}.`, `0x + 0y + 0z = ${nTex(last.c)}`), wl("Fall", kind === "inf" ? "0 = 0 ist immer wahr: unendlich viele Lösungen." : "0 = c mit c ≠ 0 ist nie wahr: keine Lösung.")]));
  return { intro: [sysShow(sys)], steps, context: kind };
}

function bestimmenL3(rng: Rng) {
  const sol = pickSol(rng, 3, -2, 4, { distinct: true });
  const holds = coin(rng);
  const { sys, steps: elimSteps } = sysRandom(rng, { sol, rows: 3, cmax: 3, mid: 99 });
  const a4 = [nonzero(rng, -3, 3), nonzero(rng, -3, 3), nonzero(rng, -3, 3)];
  const val = a4.reduce((s, v, j) => s + v * sol[j], 0);
  const IV: Row = { a: a4, c: holds ? val : val + pick(rng, [1, 2, -1, -2]) };
  const all: Sys = [...sys, IV];
  const names = ["x", "y", "z"];
  const s1 = step("Löse zunächst das System aus den ersten drei Gleichungen.", [tx("$x =$ ", nn(sol[0]), "   $y =$ ", nn(sol[1]), "   $z =$ ", nn(sol[2]))],
    "Gauß von Hand oder mit dem Rechner. Die vierte Gleichung brauchst du noch nicht.", `(${sol.map(fmt).join(" | ")})`,
    [
      wl("Erste drei Gleichungen", "Die Gleichungen I bis III werden mit dem Gauß-Verfahren gelöst.", sysShow(sys).tex),
      ...elimSteps.map((e, k) => wl(`Eliminieren (${k + 1})`, "Zeilen so verrechnen, dass eine Variable wegfällt.", elimMath(e, ["I", "II", "III"], names))),
      wl("Zurück einsetzen", "Von unten nach oben die Werte bestimmen.", `x = ${nTex(sol[0])},\\;\\; y = ${nTex(sol[1])},\\;\\; z = ${nTex(sol[2])}`),
    ]);
  const subst = IV.a.map((c, j) => (c === 0 ? "" : `${c < 0 ? "-" : "+"} ${Math.abs(c) === 1 ? "" : Math.abs(c) + "\\cdot "}${sol[j] < 0 ? `(${nTex(sol[j])})` : nTex(sol[j])}`)).filter(Boolean).join(" ").replace(/^\+ /, "");
  const s2 = step("Setze die Lösung in die vierte Gleichung ein. Welche Zahl steht links?", [m`${termTex(IV.a, names)} = ${nn(val, [mis(-val, "Prüfe die Vorzeichen beim Einsetzen.", "Beim Einsetzen negativer Werte fehlt eine Klammer.", "Setze negative Werte in Klammern ein.", 1, "Minus mal Minus ergibt Plus.")])}`],
    "Setze x, y und z in die linke Seite von IV ein und rechne aus.", fmt(val),
    [wl("Einsetzen", "Die Werte aus der Lösung der ersten drei Gleichungen kommen in IV.", `${termTex(IV.a, names)} \\;\\Rightarrow\\; ${subst}`), wl("Ausrechnen", `Links entsteht ${fmt(val)}; rechts steht ${fmt(IV.c)}.`, `${subst} = ${nTex(val)}`)]);
  const kind: Kind = holds ? "one" : "none";
  const s3 = step("Wie viele Lösungen hat das System aus allen vier Gleichungen?", [{ t: "choice", options: ANZ, answer: [idxOf(kind)], mistakes: [0, 1, 2].filter((i) => i !== idxOf(kind)).map((i) => ({ option: i, message: holds ? (i === 0 ? "Die vierte Gleichung ist mit der Lösung erfüllt: Es gibt eine Lösung." : "Vier Gleichungen und drei Variablen: Die Lösung ist festgelegt, nicht frei.") : (i === 1 ? "Die vierte Gleichung ist mit dieser Lösung nicht erfüllt." : "Die ersten drei Gleichungen legen die Lösung fest; IV erfüllt sie nicht."), why: "Eine Lösung des Systems muss alle Gleichungen erfüllen.", next: "Vergleiche die linke Seite von IV mit der rechten Seite.", row: 0, short: holds ? "Beide Seiten von IV sind gleich." : "Die Seiten von IV unterscheiden sich." })) }],
    "Mehr Gleichungen als Variablen heißt „überbestimmt“. Erfüllt die Lösung auch die vierte Gleichung?", ANZ[idxOf(kind)],
    [wl("Vergleichen", `Links ${fmt(val)}, rechts ${fmt(IV.c)}.`), wl("Fall", holds ? "Die Lösung erfüllt alle vier Gleichungen: genau eine Lösung." : "Die Lösung der ersten drei Gleichungen erfüllt IV nicht: keine Lösung.")]);
  return { intro: [sysShow(all)], steps: [s1, s2, s3], context: kind };
}
gaussB5.push(blk("loesbar-fall-bestimmen", byLevel((_l, r) => bestimmenL12(r, 1), (_l, r) => bestimmenL12(r, 2), (_l, r) => bestimmenL3(r))));

// ===========================================================================
// Parameter-Familien

/** Lösungskomponenten (a + b·t) je Variable bei freier Variablen f (t = Wert von f); rows enthalten alle Gleichungen */
export function paramComps(rows: Sys, f: number): [number, number][] {
  const val = (t: number) => {
    const red: Sys = rows.map((r) => ({ a: r.a.filter((_, i) => i !== f), c: r.c - r.a[f] * t }));
    const cl = classify(red);
    if (cl.kind !== "one") throw new Error("paramComps");
    const out: number[] = [];
    let k = 0;
    for (let i = 0; i < rows[0].a.length; i++) out.push(i === f ? t : cl.sol[k++]);
    return out;
  };
  const v0 = val(0), v1 = val(1);
  return v0.map((a, i) => [a, v1[i] - a] as [number, number]);
}

const compStr = (c: [number, number], v = "t") => linStr(c[0], c[1], v);
const compTex = (c: [number, number], v = "t") => linTexT(c[0], c[1], v);

/** Fehlerhinweise für eine Komponente a + b·t */
function compMist(c: [number, number], v: string, whyMsg: string): { term: string; message: string }[] {
  const [a, b] = c;
  const out = [{ term: compStr([a, -b], v), message: `Prüfe das Vorzeichen des ${v}-Gliedes: Beim Umstellen wechselt es.` }, { term: compStr([-a, b], v), message: "Prüfe das Vorzeichen der Zahl ohne t: Beim Umstellen wechselt es." }];
  if (b !== 0) out.push({ term: compStr([a, b + 1], v), message: whyMsg });
  const right = compStr(c, v);
  return out.filter((x, i, arr) => x.term !== right && arr.findIndex((y) => y.term === x.term) === i);
}

/** Lösungsmenge L = {(…|…|…) | t ∈ ℝ} mit drei Term-Feldern */
function lForm(comps: [number, number][], v = "t", mist: ((i: number) => { term: string; message: string }[]) | null = null) {
  const g = comps.map((c, i) => tgv(compStr(c, v), [v], mist ? mist(i) : compMist(c, v, "Prüfe, ob du in jeder Komponente die Gleichungen richtig eingesetzt hast.")));
  return m`L = \{(${g[0]} \mid ${g[1]} \mid ${g[2]}) \}`;
}

const NAMEP = ["x", "y", "z"];

/** „x − 2·(1 − 2t) − 3t = 1“: erste Variable plus weitere Glieder (Koeffizient, Ausdruck als TeX) */
export function substSum(lead: string, terms: [number, string][], rhs: string): string {
  let out = lead;
  for (const [c, expr] of terms) {
    if (c === 0) continue;
    const mag = Math.abs(c);
    const compound = /[+\-]/.test(expr);
    const body = compound ? (mag === 1 ? `(${expr})` : `${mag}\\cdot(${expr})`) : (mag === 1 ? expr : `${mag}\\cdot ${expr}`);
    out += ` ${c < 0 ? "-" : "+"} ${body}`;
  }
  return `${out} = ${rhs}`;
}
/** a + b·t mit eingesetztem t: „-1 - 3 \cdot 2“ */
function evalTex(c: [number, number], t0: number): string {
  const tv = t0 < 0 ? `(${nTex(t0)})` : nTex(t0);
  const mag = Math.abs(c[1]);
  const prod = `${mag === 1 ? "" : mag + "\\cdot "}${tv}`;
  return c[1] === 0 ? nTex(c[0]) : c[0] === 0 ? (c[1] < 0 ? "-" : "") + prod : `${nTex(c[0])} ${c[1] < 0 ? "-" : "+"} ${prod}`;
}
const compEq = (i: number, c: [number, number], v = "t") => `${NAMEP[i]} = ${compTex(c, v)}`;

// ===========================================================================
// 3. loesbar-parameter-loesung

function paramL1(rng: Rng) {
  const f = 2;
  return retry(() => {
    const b = nonzero(rng, -3, 3), c = nonzero(rng, -3, 3), e = nonzero(rng, -3, 3);
    const rows: Sys = [{ a: [1, b, c], c: randInt(rng, -4, 9) }, { a: [0, 1, e], c: randInt(rng, -4, 9) }];
    const comps = paramComps(rows, f);
    if (comps.some((cp) => Math.abs(cp[0]) > 20 || Math.abs(cp[1]) > 9)) return null;
    if (comps[0][1] === 0 || comps[1][1] === 0) return null;
    return { rows, comps, f, b, c, e };
  });
}
function paramBlockStufe(rng: Rng) {
  const { rows, comps } = paramL1(rng);
  const t = "t";
  const y = comps[1], x = comps[0];
  const s1 = step(`Setze z = ${t}. Berechne y in Abhängigkeit von ${t}.`, [sysShow(rows), tx(`$z = ${t}$,  $y =$ `, tgv(compStr(y, t), [t], compMist(y, t, "Setze z = t in die zweite Gleichung ein und löse nach y auf.")))],
    "Löse die zweite Zeile nach y auf; z darfst du durch t ersetzen.", X(`y = ${compTex(y)}`),
    [wl("z durch t ersetzen", "In Zeile II kommen nur y und z vor: z wird t.", `${termTex(rows[1].a, NAMEP)} = ${nTex(rows[1].c)} \\;\\Rightarrow\\; ${substSum("y", [[rows[1].a[2], "t"]], nTex(rows[1].c))}`), wl("Nach y auflösen", "y steht allein, wenn das t-Glied auf die andere Seite wandert.", `y = ${compTex(y)}`)]);
  const s2 = step(`Berechne x in Abhängigkeit von ${t}.`, [tx(`Bekannt: $z = ${t}$, $y = ${compTex(y)}$`), tx(`$x =$ `, tgv(compStr(x, t), [t], compMist(x, t, "Setze y und z in die erste Zeile ein und fasse zusammen.")))],
    "Setze y und z in die erste Zeile ein und löse nach x auf.", X(`x = ${compTex(x)}`),
    [wl("Einsetzen", "y und z kommen in Zeile I.", substSum("x", [[rows[0].a[1], compTex(y)], [rows[0].a[2], "t"]], nTex(rows[0].c))), wl("Zusammenfassen und umstellen", "Gleichartige Glieder zusammenfassen und nach x auflösen.", `x = ${compTex(x)}`)]);
  const s3 = step("Gib die Lösungsmenge an (t ∈ ℝ).", [lForm(comps)], "Schreibe x, y und z in der Reihenfolge als Tripel; für z steht t.", X(`L = {(${compTex(comps[0])} | ${compTex(comps[1])} | t) | t ∈ ℝ}`),
    [wl("Komponenten sammeln", "x, y und z werden zu einem Tripel zusammengefasst.", `x = ${compTex(x)},\\;\\; y = ${compTex(y)},\\;\\; z = t`), wl("Lösungsmenge", "Jedes t ∈ ℝ liefert eine Lösung.", `L = \\{(${compTex(comps[0])} \\mid ${compTex(comps[1])} \\mid t) \\mid t \\in \\mathbb{R}\\}`)]);
  return { steps: [s1, s2, s3], context: "zeile2" };
}

function paramL2(rng: Rng) {
  return retry(() => {
    const b = nonzero(rng, -3, 3), c = nonzero(rng, -3, 3);
    const d = pick(rng, [1, -1]), e = nonzero(rng, -3, 3);
    const k = nonzero(rng, -3, 3);
    const A: Row = { a: [1, b, c], c: randInt(rng, -3, 9) };
    const Bp: Row = { a: [0, d, e], c: randInt(rng, -4, 8) };
    const B: Row = { a: Bp.a.map((v, j) => v + k * A.a[j]), c: Bp.c + k * A.c };
    if (B.a.some((v) => Math.abs(v) > 6) || Math.abs(B.c) > 25) return null;
    const rows: Sys = [A, B];
    const comps = paramComps(rows, 2);
    if (comps.some((cp) => Math.abs(cp[0]) > 20 || Math.abs(cp[1]) > 9 || cp[1] === 0)) return null;
    const tr = elimTrace(rows);
    if (!tr || tr.steps.length !== 1) return null;
    return { rows, comps, tr };
  });
}
function paramBlockElim(rng: Rng) {
  const { rows, comps, tr } = paramL2(rng);
  const t = "t";
  const e = tr.steps[0] as Elim;
  const s1 = elimStep(e, rows.map((r) => ({ a: [...r.a], c: r.c })), 1);
  s1.instruction = `Eliminiere x in Zeile II und setze danach z = ${t}.`;
  const y = comps[1], x = comps[0];
  const s2 = step(`Setze z = ${t}. Berechne y in Abhängigkeit von ${t}.`, [sysShow([e.pivotRow, e.after], { names: ["I", "II′"] }), tx(`$z = ${t}$,  $y =$ `, tgv(compStr(y, t), [t], compMist(y, t, "Löse die neue Zeile II′ nach y auf.")))],
    "Löse die neue Zeile II′ nach y auf; z darfst du durch t ersetzen.", X(`y = ${compTex(y)}`),
    [wl("z durch t ersetzen", "In II′ steht x nicht mehr.", `${termTex(e.after.a, NAMEP)} = ${nTex(e.after.c)}`), wl("Nach y auflösen", "Das t-Glied wandert auf die andere Seite; wenn nötig, durch den Faktor vor y teilen.", `y = ${compTex(y)}`)]);
  const s3 = step(`Berechne x in Abhängigkeit von ${t}.`, [tx(`Bekannt: $z = ${t}$, $y = ${compTex(y)}$`), tx(`$x =$ `, tgv(compStr(x, t), [t], compMist(x, t, "Setze y und z in Zeile I ein.")))],
    "Setze y und z in die erste Zeile ein.", X(`x = ${compTex(x)}`),
    [wl("Einsetzen", "y und z kommen in Zeile I.", substSum("x", [[rows[0].a[1], compTex(y)], [rows[0].a[2], "t"]], nTex(rows[0].c))), wl("Zusammenfassen", "Nach x auflösen.", `x = ${compTex(x)}`)]);
  const s4 = step("Gib die Lösungsmenge an (t ∈ ℝ).", [lForm(comps)], "Schreibe x, y und z als Tripel; für z steht t.", X(`L = {(${compTex(comps[0])} | ${compTex(comps[1])} | t) | t ∈ ℝ}`),
    [wl("Komponenten sammeln", "x, y und z werden zu einem Tripel.", `x = ${compTex(x)},\\;\\; y = ${compTex(y)},\\;\\; z = t`), wl("Lösungsmenge", "Jedes t ∈ ℝ liefert eine Lösung.", `L = \\{(${compTex(comps[0])} \\mid ${compTex(comps[1])} \\mid t) \\mid t \\in \\mathbb{R}\\}`)]);
  return { intro: [sysShow(rows)], steps: [s1, s2, s3, s4], context: "elim" };
}

function paramL3(rng: Rng) {
  return retry(() => {
    const f = randInt(rng, 0, 2);
    const [u, w] = [0, 1, 2].filter((i) => i !== f);
    const frac = coin(rng, 0.3);
    const au = frac ? pick(rng, [2, -2]) : pick(rng, [1, -1]);
    const bw = pick(rng, [1, -1]);
    const A: Row = { a: [0, 0, 0], c: randInt(rng, -4, 6) };
    A.a[f] = nonzero(rng, 1, 3) * pick(rng, [1, -1]); A.a[u] = au;
    const B: Row = { a: [0, 0, 0], c: randInt(rng, -4, 6) };
    B.a[f] = nonzero(rng, 1, 3) * pick(rng, [1, -1]); B.a[w] = bw;
    const al = pick(rng, [1, 1, 2]), be = pick(rng, [1, 2, 1]);
    const C: Row = { a: A.a.map((v, j) => al * v + be * B.a[j]), c: al * A.c + be * B.c };
    if (C.a.some((v) => Math.abs(v) > 9)) return null;
    const rows: Sys = [A, B, C];
    const comps = paramComps(rows, f);
    if (comps.some((cp) => Math.abs(cp[0]) > 20 || Math.abs(cp[1]) > 9)) return null;
    if (comps[u][1] === 0 || comps[w][1] === 0) return null;
    // ganze Koeffizienten außer in der Bruch-Variante
    if (!frac && comps.some((cp) => !Number.isInteger(cp[0]) || !Number.isInteger(cp[1]))) return null;
    return { rows, comps, f, u, w, al, be };
  });
}
function paramBlockNull(rng: Rng) {
  const { rows, comps, f, u, w, al, be } = paramL3(rng);
  const t = "t";
  const s1 = step("Welche Kombination von I und II ergibt Zeile III? Bilde III − a · I − b · II.", [sysShow(rows), tx(`III − `, nn(al, [mis(1, "Vergleiche eine Variable in III mit den Zahlen in I und II.", "Faktor falsch bestimmt.", "Suche die Variable, die nur in I vorkommt: Dort siehst du den Faktor von I.", 0, "Der Faktor von I steht an der Variablen, die nur dort vorkommt.")]), ` · I − `, nn(be, [mis(1, "Vergleiche eine Variable in III mit den Zahlen in I und II.", "Faktor falsch bestimmt.", "Suche die Variable, die nur in II vorkommt: Dort siehst du den Faktor von II.", 0, "Der Faktor von II steht an der Variablen, die nur dort vorkommt.")]), ` · II ergibt die Zeile 0 = 0.`)],
    "Welche Zahlen stehen in III bei den Variablen, die nur in I bzw. nur in II vorkommen?", `III = ${al}·I + ${be}·II`,
    [wl("Faktoren bestimmen", `III enthält die Variable ${NAMEP[u]} nur über I und ${NAMEP[w]} nur über II.`, `\\text{III} = ${al === 1 ? "" : al + "\\cdot "}\\text{I} + ${be === 1 ? "" : be + "\\cdot "}\\text{II}`), wl("Nullzeile", "III − a·I − b·II ergibt auf beiden Seiten 0: Die Zeile lautet 0 = 0 und liefert keine Information mehr.", "0 = 0")]);
  const s2 = step(`Setze ${NAMEP[f]} = t. Berechne ${NAMEP[u]} in Abhängigkeit von t.`, [tx(`$${NAMEP[f]} = t$,  $${NAMEP[u]} =$ `, tgv(compStr(comps[u], t), [t], compMist(comps[u], t, `Löse die Gleichung, in der ${NAMEP[u]} vorkommt, nach ${NAMEP[u]} auf.`)))],
    `Löse die Zeile, in der ${NAMEP[u]} vorkommt, nach ${NAMEP[u]} auf; ${NAMEP[f]} wird t.`, X(`${NAMEP[u]} = ${compTex(comps[u])}`),
    [wl("Zeile wählen", `${NAMEP[u]} kommt in Zeile I vor.`, `${termTex(rows[0].a, NAMEP)} = ${nTex(rows[0].c)}`), wl("Auflösen", `${NAMEP[f]} wird durch t ersetzt, dann nach ${NAMEP[u]} umgestellt.`, `${NAMEP[u]} = ${compTex(comps[u])}`)]);
  const s3 = step(`Berechne ${NAMEP[w]} in Abhängigkeit von t.`, [tx(`$${NAMEP[w]} =$ `, tgv(compStr(comps[w], t), [t], compMist(comps[w], t, `Löse die Gleichung, in der ${NAMEP[w]} vorkommt, nach ${NAMEP[w]} auf.`)))],
    `Löse die Zeile, in der ${NAMEP[w]} vorkommt, nach ${NAMEP[w]} auf.`, X(`${NAMEP[w]} = ${compTex(comps[w])}`),
    [wl("Zeile wählen", `${NAMEP[w]} kommt in Zeile II vor.`, `${termTex(rows[1].a, NAMEP)} = ${nTex(rows[1].c)}`), wl("Auflösen", `${NAMEP[f]} wird durch t ersetzt, dann nach ${NAMEP[w]} umgestellt.`, `${NAMEP[w]} = ${compTex(comps[w])}`)]);
  const s4 = step("Gib die Lösungsmenge an (t ∈ ℝ).", [lForm(comps)], "Schreibe x, y und z als Tripel; für die freie Variable steht t.", X(`L = {(${comps.map((c) => compTex(c)).join(" | ")}) | t ∈ ℝ}`),
    [wl("Komponenten sammeln", "Alle drei Variablen werden als Tripel geschrieben.", comps.map((c, i) => compEq(i, c)).join(",\\;\\; ")), wl("Lösungsmenge", "Jedes t ∈ ℝ liefert eine Lösung.", `L = \\{(${comps.map((c) => compTex(c)).join(" \\mid ")}) \\mid t \\in \\mathbb{R}\\}`)]);
  return { intro: [sysShow(rows)], steps: [s1, s2, s3, s4], context: `frei-${NAMEP[f]}` };
}
gaussB5.push(blk("loesbar-parameter-loesung", byLevel((_l, r) => paramBlockStufe(r), (_l, r) => paramBlockElim(r), (_l, r) => paramBlockNull(r))));

// ===========================================================================
// 4. loesbar-loesung-pruefen

function pruefenFam(rng: Rng, o: { tPos: number; frac: boolean }) {
  return retry(() => {
    const q = [0, 0, 0].map(() => nonzero(rng, -3, 3));
    q[o.tPos] = o.tPos === 2 ? 1 : nonzero(rng, 1, 3) * pick(rng, [1, -1]);
    const p = [0, 0, 0].map(() => randInt(rng, -3, 5));
    p[o.tPos] = o.tPos === 2 ? 0 : randInt(rng, -3, 5);
    if (q.filter((v) => v === 0).length) return null;
    const comps: [number, number][] = p.map((a, i) => [a, q[i]]);
    return comps;
  });
}
const evalComp = (c: [number, number], t: number) => c[0] + c[1] * t;

function pruefenL1(rng: Rng) {
  const comps = pruefenFam(rng, { tPos: 2, frac: false });
  const t0 = pick(rng, [2, 3, -1, -2, 1]);
  const v = comps.map((c) => evalComp(c, t0));
  const mistFor = (i: number): Mistake[] => (comps[i][1] !== 1 && comps[i][0] + comps[i][1] !== evalComp(comps[i], t0) ? [] : []);
  void mistFor;
  const names = NAMEP;
  const mk = (i: number) => nn(v[i], [mis(comps[i][0] + t0, "Das t wird in jede Komponente eingesetzt und mit seinem Faktor multipliziert.", "Du hast t ohne den Faktor oder gar nicht eingesetzt.", "Multipliziere zuerst den Faktor vor t mit dem Wert von t.", 0, "Der Faktor vor t gehört zur Rechnung.")].filter((x) => x.value !== v[i]));
  const s = step(`Gib die Lösung für t = ${fmt(t0)} an.`, [m`L = \{(${compTex(comps[0])} \mid ${compTex(comps[1])} \mid ${compTex(comps[2])}) \mid t \in \mathbb{R}\}`, m`(${mk(0)} \mid ${mk(1)} \mid ${mk(2)})`],
    "Setze t in jede Komponente ein, nicht nur in die erste.", `(${v.map(fmt).join(" | ")})`,
    [wl("t einsetzen", `In jede Komponente kommt t = ${fmt(t0)}.`, comps.map((c, i) => `${names[i]} = ${evalTex(c, t0)}`).join(",\\;\\; ")), wl("Ausrechnen", "Jede Komponente wird ausgerechnet.", `(${v.map(nTex).join(" \\mid ")})`)]);
  return { steps: [s], context: "konkret" };
}

function pruefenL2(rng: Rng) {
  const comps = pruefenFam(rng, { tPos: 2, frac: false });
  const t0 = pick(rng, [2, 3, -1, -2, 1, 4]);
  const good = coin(rng);
  const v = comps.map((c) => evalComp(c, t0));
  const bad = [...v];
  const k = randInt(rng, 0, 1);
  if (!good) bad[k] = v[k] + pick(rng, [1, -1, 2]);
  const tr = bad;
  const names = NAMEP;
  const s1 = step("Bestimme t aus der dritten Komponente des Tripels.", [m`L = \{(${compTex(comps[0])} \mid ${compTex(comps[1])} \mid t) \mid t \in \mathbb{R}\}`, tx(`Tripel: $(${tr.map(nTex).join(" \\mid ")})$`), tx("$t =$ ", nn(tr[2]))],
    "In der dritten Komponente steht allein t.", `t = ${fmt(tr[2])}`, [wl("Dritte Komponente", "Die dritte Komponente der Lösungsmenge lautet t.", `z = t \\;\\Rightarrow\\; t = ${nTex(tr[2])}`), wl("Ergebnis", `Für das Tripel muss t = ${fmt(tr[2])} sein.`)]);
  const s2 = step(`Setze t = ${fmt(tr[2])} in die erste und zweite Komponente ein.`, [tx("$x =$ ", nn(evalComp(comps[0], tr[2])), "   $y =$ ", nn(evalComp(comps[1], tr[2])))],
    "Rechne die beiden Komponenten mit diesem t aus.", `x = ${fmt(evalComp(comps[0], tr[2]))}, y = ${fmt(evalComp(comps[1], tr[2]))}`,
    [wl("Einsetzen", `t = ${fmt(tr[2])} kommt in beide Komponenten.`, comps.slice(0, 2).map((c, i) => `${names[i]} = ${evalTex(c, tr[2])}`).join(",\\;\\; ")), wl("Ausrechnen", "Beide Werte ausrechnen.", `x = ${nTex(evalComp(comps[0], tr[2]))},\\;\\; y = ${nTex(evalComp(comps[1], tr[2]))}`)]);
  const s3 = step("Gehört das Tripel zur Lösungsmenge?", [{ t: "choice", options: ["Das Tripel gehört dazu.", "Das Tripel gehört nicht dazu."], answer: [good ? 0 : 1], mistakes: [{ option: good ? 1 : 0, message: good ? "x und y aus der Lösungsmenge stimmen mit dem Tripel überein." : `Mit t = ${fmt(tr[2])} ergibt die ${k === 0 ? "erste" : "zweite"} Komponente ${fmt(evalComp(comps[k], tr[2]))}, im Tripel steht aber ${fmt(tr[k])}.`, why: "Alle drei Komponenten müssen mit demselben t zum Tripel passen.", next: "Vergleiche die berechneten Werte mit dem Tripel Komponente für Komponente.", row: 0, short: good ? "Alle Komponenten stimmen." : "Eine Komponente stimmt nicht." }] }],
    "Alle drei Komponenten müssen mit demselben t passen.", good ? "Das Tripel gehört dazu." : "Das Tripel gehört nicht dazu.",
    [wl("Vergleichen", `Berechnet: (${comps.map((c) => fmt(evalComp(c, tr[2]))).join(" | ")}); Tripel: (${tr.map(fmt).join(" | ")}).`), wl("Ergebnis", good ? "Alle Komponenten stimmen überein." : "Mindestens eine Komponente passt nicht.")]);
  return { steps: [s1, s2, s3], context: good ? "gehoert" : "gehoert-nicht" };
}

function pruefenL3(rng: Rng) {
  // t steckt in der zweiten Komponente (Faktor ±2), t ist ein Bruch (halbzahlig)
  const comps = retry(() => {
    const q = [nonzero(rng, -3, 3), pick(rng, [2, -2]), nonzero(rng, -3, 3)];
    const p = [randInt(rng, -3, 5), randInt(rng, -3, 5), randInt(rng, -3, 5)];
    return q.some((v, i) => i !== 1 && Math.abs(v) === 2) ? null : ([[p[0], q[0]], [p[1], q[1]], [p[2], q[2]]] as [number, number][]);
  });
  const t0 = pick(rng, [0.5, 1.5, -0.5, 2.5]);
  const good = coin(rng);
  const v = comps.map((c) => evalComp(c, t0));
  const shown = [...v];
  const k = pick(rng, [0, 2]);
  if (!good) shown[k] = v[k] + pick(rng, [1, -1]);
  if (shown.some((x) => Math.abs(x * 2 - Math.round(x * 2)) > 1e-9)) return pruefenL3(rng);
  const names = NAMEP;
  const s1 = step("Bestimme t aus der zweiten Komponente.", [m`L = \{(${compTex(comps[0])} \mid ${compTex(comps[1])} \mid ${compTex(comps[2])}) \mid t \in \mathbb{R}\}`, tx(`Tripel: $(${shown.map(nTex).join(" \\mid ")})$`), tx(`Aus $${compTex(comps[1])} = ${nTex(shown[1])}$ folgt $t =$ `, nn(t0))],
    "Setze die zweite Komponente gleich der zweiten Zahl des Tripels und löse nach t auf.", `t = ${fmt(t0)}`,
    [wl("Gleichung aufstellen", "Die zweite Komponente muss die zweite Zahl des Tripels ergeben.", `${compTex(comps[1])} = ${nTex(shown[1])}`), wl("Nach t auflösen", "Umstellen und teilen.", `t = ${nTex(t0)}`)]);
  const mk = (i: number) => nn(evalComp(comps[i], t0), [mis(comps[i][0] + t0, "t wird mit seinem Faktor multipliziert, nicht nur addiert.", "Du hast den Faktor vor t vergessen.", "Multipliziere zuerst den Faktor mit t.", 0, "Der Faktor vor t gehört zur Rechnung.")].filter((x) => x.value !== evalComp(comps[i], t0)));
  const s2 = step(`Setze t = ${fmt(t0)} in die erste und dritte Komponente ein.`, [tx("$x =$ ", mk(0), "   $z =$ ", mk(2))], "Rechne beide Komponenten mit diesem t aus.", `x = ${fmt(evalComp(comps[0], t0))}, z = ${fmt(evalComp(comps[2], t0))}`,
    [wl("Einsetzen", `t = ${fmt(t0)} kommt in beide Komponenten.`, [0, 2].map((i) => `${names[i]} = ${evalTex(comps[i], t0)}`).join(",\\;\\; ")), wl("Ausrechnen", "Beide Werte ausrechnen.", `x = ${nTex(evalComp(comps[0], t0))},\\;\\; z = ${nTex(evalComp(comps[2], t0))}`)]);
  const s3 = step("Gehört das Tripel zur Lösungsmenge?", [{ t: "choice", options: ["Das Tripel gehört dazu.", "Das Tripel gehört nicht dazu."], answer: [good ? 0 : 1], mistakes: [{ option: good ? 1 : 0, message: good ? "Die erste und dritte Komponente stimmen mit dem Tripel überein." : `Mit t = ${fmt(t0)} ergibt die ${k === 0 ? "erste" : "dritte"} Komponente ${fmt(evalComp(comps[k], t0))}, im Tripel steht ${fmt(shown[k])}.`, why: "Alle drei Komponenten müssen mit demselben t zum Tripel passen.", next: "Vergleiche die berechneten Werte mit dem Tripel.", row: 0, short: good ? "Alle Komponenten stimmen." : "Eine Komponente stimmt nicht." }] }],
    "Alle drei Komponenten müssen mit demselben t passen.", good ? "Das Tripel gehört dazu." : "Das Tripel gehört nicht dazu.",
    [wl("Vergleichen", `Berechnet: (${comps.map((c) => fmt(evalComp(c, t0))).join(" | ")}); Tripel: (${shown.map(fmt).join(" | ")}).`), wl("Ergebnis", good ? "Alle drei Komponenten stimmen überein." : "Eine Komponente passt nicht.")]);
  return { steps: [s1, s2, s3], context: good ? "bruch-gehoert" : "bruch-gehoert-nicht" };
}
gaussB5.push(blk("loesbar-loesung-pruefen", byLevel((_l, r) => pruefenL1(r), (_l, r) => pruefenL2(r), (_l, r) => pruefenL3(r))));
void und; void lenChoice; void toQ; void sample; void isStufenform; void ({} as TermGap); void ({} as Content);
