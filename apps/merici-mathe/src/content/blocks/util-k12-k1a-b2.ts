// Jahrgang 12/13 · Kapitel 1.1 (Teil 2): gauss-lgs-von-hand, gauss-probe, gauss-fehlersuche. Siehe scratchpad q/DESIGN-KAP1.md.

import type { BlockDef, Content, Mistake, Rng, Step } from "../types";
import { m } from "@schule/luecken/src/content/math";
import { NAMES } from "./util-k8-k4";
import { withBackRetry } from "./util-k12-k1a-b1";
import {
  X, ROWN, VX, backSteps, blk, byLevel, classify, coin, comb, elimMath, elimMistakes, elimTrace, fmt, lenChoice, mis, nTex, nn, nonzero, opEqTex, opText, pick,
  pickSol, randInt, retry, gcdN, rowSlots, scaledMath, sel, shuffle, step, sysBackward, und, sysRandom, sysShow, termTex, tx, vnames, wl, cmdTex, type Elim, type Row, type Sys,
} from "./util-k12-k1a";

export const gaussB2: BlockDef[] = [];
/** Zahl für Tipps: negatives Vorzeichen als Bindestrich, damit es zur Anzeige im Aufgabentext passt */
const pnum = (v: number) => fmt(v).replace(/−/g, "-");
/** Faktor im Tipp: negative Werte in Klammern, wie beim Einsetzen */
const pfac = (v: number) => (v < 0 ? `(${pnum(v)})` : pnum(v));
/**
 * Erster Rechenschritt einer eingesetzten Summe: erster Term, dessen Koeffizient und Wert beide ≠ 0 sind.
 * So entsteht nie „· 0“; steht dieser Term nicht am Anfang, heißt es „Rechne zuerst“. Ohne brauchbaren
 * Term (nur ein Produkt) bleibt der Tipp weg, weil er schon die gesuchte Summe wäre.
 */
function sumBegin(a: readonly number[], vals: readonly number[]): string | undefined {
  const terms = a.flatMap((c, i) => (c !== 0 && vals[i] !== 0 ? [{ c, i }] : []));
  if (terms.length < 2) return undefined;
  const tm = terms[0];
  const atStart = a.findIndex((c) => c !== 0) === tm.i;
  return `${atStart ? "Beginne mit" : "Rechne zuerst"} ${pfac(tm.c)} · ${pfac(vals[tm.i])} = ${pnum(tm.c * vals[tm.i])}. Addiere danach die übrigen Glieder.`;
}

/** TeX einer Zeile mit eingesetzten Werten: „2 \cdot 1 + 2 - (-1)“ */
export function substRow(r: Row, sol: readonly number[], vars: readonly string[] = VX): string {
  let out = "";
  r.a.forEach((c, i) => {
    if (c === 0) return;
    const v = sol[i] < 0 ? `(${nTex(sol[i])})` : nTex(sol[i]);
    const mag = Math.abs(c);
    const body = mag === 1 ? v : `${nTex(mag)}\\cdot ${v}`;
    out += out === "" ? (c < 0 ? "-" : "") + body : (c < 0 ? " - " : " + ") + body;
  });
  void vars;
  return out || "0";
}

// ===========================================================================
// 6. gauss-lgs-von-hand

/** ein Eliminationsschritt als Aufgabenschritt: Zeilenbild mit Lücken (Koeffizienten und, auf Stufe 1/2, der Faktor) */
export function elimStep(e: Elim, cur: Sys, level: 1 | 2 | 3): Step {
  const names = ROWN;
  const tn = names[e.t], pn = names[e.p];
  const vlab = ["x", "y", "z"][e.col];
  const slots = rowSlots(e.after, VX, { fixedUpTo: e.col, mist: (c) => elimMistakes(e, c, names) });
  let how: ReturnType<typeof m> | undefined;
  if (level === 3) how = undefined;
  else {
    const fm: Mistake[] = [];
    if (e.fq !== 1) fm.push(mis(1, `Mit Faktor 1 bleibt ${vlab} stehen.`, `Nach dem Verrechnen sind die ${vlab}-Glieder nicht gleich groß.`, `Vergleiche die Zahlen vor ${vlab} in ${tn} und ${pn}.`, 0, `Mit 1 fällt ${vlab} nicht weg.`));
    const sym = e.op === "−" ? "-" : "+";
    how = e.ft === 1 ? m`\cmd{${sym}}{${nn(e.fq, fm)}\cdot\text{${pn}}}` : m`\cmd{}{${nn(e.ft)}\cdot\text{${tn}}${sym}${nn(e.fq)}\cdot\text{${pn}}}`;
  }
  const rows = [
    { l: termTex(cur[e.p].a, VX, true), r: nTex(cur[e.p].c), },
    { l: termTex(e.before.a, VX, true), r: nTex(e.before.c) },
  ];
  const content: Content[] = [lgsShow(rows, [pn, tn], { l: slots.l, r: slots.r, name: `${tn}′`, how })];
  const op = opText(tn, pn, e.ft, e.fq, e.op);
  const instr = level === 3 ? `Eliminiere ${vlab} mit ${op}: Wie lautet die neue Zeile ${tn}?` : `Eliminiere ${vlab} in Zeile ${tn}. Wie lautet die Rechnung, wie die neue Zeile?`;
  const common = Math.abs(e.ft * e.before.a[e.col]);
  return { ...step(instr, content,
    level === 3 ? `Vor ${vlab} stehen in ${tn} die ${pnum(e.before.a[e.col])} und in ${pn} die ${pnum(e.pivotRow.a[e.col])}. Welche Rechnung ergibt dort 0?` : `Vor ${vlab} stehen in ${pn} die ${pnum(e.pivotRow.a[e.col])} und in ${tn} die ${pnum(e.before.a[e.col])}. Welche Faktoren machen beide gleich groß?`,
    `${tn}′: ${termTex(e.after.a, VX, true)} = ${fmt(e.after.c)}`,
    [
      wl("Operation bestimmen", `Vor ${vlab} steht ${fmt(e.pivotRow.a[e.col])} in ${pn} und ${fmt(e.before.a[e.col])} in ${tn}: ${op}.`, opEqTex(tn, pn, e.ft, e.fq, e.op)),
      wl("Zeilen verrechnen", "Alle Zahlen der Zeile, auch die rechte Seite, werden verrechnet.", elimMath(e, names, VX)),
    ],
  ), hintRetry: `Die Zahlen vor ${vlab} sind ${pnum(e.pivotRow.a[e.col])} in ${pn} und ${pnum(e.before.a[e.col])} in ${tn}. Beide Vielfachen werden ${pnum(common)} groß.` };
}

/** Zeilenbild: feste Zeilen (TeX) und eine letzte Zeile mit Lücken */
export function lgsShow(fixed: { l: string; r: string }[], names: string[], last: { l: ReturnType<typeof m>; r: ReturnType<typeof m>; name: string; how?: ReturnType<typeof m> }): Content {
  return sysShow([...fixed, { l: last.l, r: last.r }], { names: [...names, last.name], hows: [undefined, undefined, last.how] });
}

function vonHandBlock(rng: Rng, level: 1 | 2 | 3) {
  const out = retry(() => {
    let sys: Sys;
    let sol: number[];
    if (level === 1) {
      sol = pickSol(rng, 3, 1, 4, { distinct: false });
      sys = sysBackward(rng, { sol, lead: 1, cmax: 3, dmax: 3, kmax: 2, mZero: true, fset: [1, 2, 3], zero: 0.1, amax: 7 }).sys;
    } else if (level === 2) {
      sol = pickSol(rng, 3, -4, 4, { neg: true });
      sys = sysBackward(rng, { sol, lead: 1, cmax: 3, dmax: 3, kmax: 3, fset: [1, 2, 3, 4], zero: 0.1, amax: 8, dneg: true }).sys;
    } else {
      sol = pickSol(rng, 3, -3, 4, { neg: coin(rng, 0.5) ? true : undefined });
      if (coin(rng, 0.6)) sol[randInt(rng, 0, 2)] = pick(rng, [0.5, -0.5, 1.5]);
      const r = sysRandom(rng, { sol, cmax: 4, mid: 36 });
      sys = r.sys;
    }
    const tr = elimTrace(sys);
    if (!tr) return null;
    if (level === 1 && tr.steps.length !== 2) return null;
    if (level === 2 && (tr.steps.length !== 3 || tr.steps.some((s) => s.ft !== 1))) return null;
    if (level === 3 && (tr.steps.length !== 3 || !tr.steps.some((s) => s.ft > 1) || tr.steps.some((s) => s.ft > 5 || s.fq > 5))) return null;
    if (tr.steps.some((s) => s.fq > 5)) return null;
    const cl = classify(sys);
    if (cl.kind !== "one") return null;
    return { sys, tr, sol: cl.sol };
  });
  const { sys, tr, sol } = out;
  const cur = sys.map((r) => ({ a: [...r.a], c: r.c }));
  const steps: Step[] = [];
  for (const e of tr.steps) {
    steps.push(elimStep(e, cur, level));
    cur[e.t] = e.after;
  }
  steps.push(...withBackRetry(backSteps(tr.tri, sol), tr.tri, sol));
  if (level === 3) {
    const j = randInt(rng, 0, 2);
    const sub = substRow(sys[j], sol);
    const val = sys[j].c;
    const negPi = sys[j].a.findIndex((v, i) => v !== 0 && v * sol[i] < 0);
    const pi = negPi >= 0 ? negPi : sys[j].a.findIndex((v) => v !== 0);
    const begin = sumBegin(sys[j].a, sol);
    steps.push({ ...step(`Probe: Setze die Lösung in Gleichung ${ROWN[j]} ein. Welche Zahl steht links?`, [m`${sub} = ${nn(val, [mis(-val, "Prüfe die Vorzeichen beim Einsetzen.", "Bei einem negativen Wert fehlt die Klammer oder ein Minus wurde übersehen.", "Setze negative Werte in Klammern ein.", 1, "Minus mal Minus ergibt Plus.")])}`],
      (negPi >= 0 ? `In der eingesetzten Summe: Welches Vorzeichen entsteht bei ${pfac(sys[j].a[pi])} · ${pfac(sol[pi])}?` : `Rechne die eingesetzte Summe Summand für Summand: Was ergibt ${pfac(sys[j].a[pi])} · ${pfac(sol[pi])}?`), `${fmt(val)}`,
      [wl("Einsetzen", `Die Werte kommen in Gleichung ${ROWN[j]}.`, `${termTex(sys[j].a, VX)} \\quad\\Rightarrow\\quad ${sub}`), wl("Ausrechnen", `Links entsteht ${fmt(val)}: gleich der rechten Seite.`, `${sub} = ${nTex(val)}`)]), ...(begin ? { hintRetry: begin } : {}) });
  }
  return { intro: [sysShow(sys)], steps, context: `l${level}` };
}
gaussB2.push(blk("gauss-lgs-von-hand", byLevel((_l, r) => vonHandBlock(r, 1), (_l, r) => vonHandBlock(r, 2), (_l, r) => vonHandBlock(r, 3))));

// ===========================================================================
// 7. gauss-probe

function probeSteps(sys: Sys, sol: readonly number[], idx: number[], prefix: string): Step[] {
  return idx.map((j) => {
    const val = evalRowN(sys[j], sol);
    const wrongNeg = sys[j].a.reduce((s, c, i) => s + Math.abs(c) * Math.abs(sol[i]), 0);
    const mist: Mistake[] = [];
    if (sol.some((v, i) => v < 0 && sys[j].a[i] !== 0) && Math.abs(wrongNeg - val) > 1e-9) mist.push(mis(wrongNeg, "Prüfe die Vorzeichen: Minus mal Minus ergibt Plus, Minus mal Plus ergibt Minus.", "Du hast mit den Beträgen gerechnet und die Vorzeichen der Werte nicht beachtet.", "Setze negative Werte in Klammern ein und rechne Vorzeichen für Vorzeichen.", 1, "Die Vorzeichen der eingesetzten Werte müssen mitgerechnet werden."));
    const sub = substRow(sys[j], sol);
    const negPi = sys[j].a.findIndex((v, i) => v !== 0 && v * sol[i] < 0);
    const pi = negPi >= 0 ? negPi : sys[j].a.findIndex((v) => v !== 0);
    const begin = sumBegin(sys[j].a, sol);
    return { ...step(`${prefix}Berechne die linke Seite von Gleichung ${ROWN[j]} mit der Lösung.`, [tx(`Gleichung ${ROWN[j]}, linke Seite: $${termTex(sys[j].a, VX)}$`), m`${sub} = ${nn(val, mist)}`],
      (negPi >= 0 ? `In der eingesetzten Summe: Welches Vorzeichen entsteht bei ${pfac(sys[j].a[pi])} · ${pfac(sol[pi])}?` : `Rechne die eingesetzte Summe Summand für Summand: Was ergibt ${pfac(sys[j].a[pi])} · ${pfac(sol[pi])}?`), `${fmt(val)}`,
      [wl("Einsetzen", `Für ${["x", "y", "z"].map((v, i) => `${v} = ${fmt(sol[i])}`).join(", ")} ergibt sich:`, `${termTex(sys[j].a, VX)} = ${sub}`), wl("Ausrechnen", `Links entsteht ${fmt(val)}.`, `${sub} = ${nTex(val)}`)]), ...(begin ? { hintRetry: begin } : {}) };
  });
}
/** Vergleich links (mit der Lösung berechnet) und rechts – erst nach den Rechnungen sichtbar */
const compareTable = (sys: Sys, sol: readonly number[]): Content => ({
  t: "table", head: [["Gleichung"], ["links"], ["rechts"]],
  rows: sys.map((r, i) => [[ROWN[i]], [fmt(evalRowN(r, sol))], [fmt(r.c)]]),
});
const evalRowN = (r: Row, sol: readonly number[]) => r.a.reduce((s, v, i) => s + v * sol[i], 0);
const tripelTex = (sol: readonly number[]) => `(${sol.map(nTex).join(" \\mid ")})`;
const tripelTxt = (sol: readonly number[]) => `(${sol.map(fmt).join(" | ")})`;

function probeL1(rng: Rng) {
  const sol = pickSol(rng, 3, 1, 4, { distinct: false });
  const { sys } = sysRandom(rng, { sol, cmax: 3, mid: 99, leadOne: false });
  const wrong = coin(rng, 0.5);
  const shown = [...sol];
  if (wrong) { const k = randInt(rng, 0, 2); shown[k] = shown[k] + pick(rng, [1, -1]); if (shown[k] === 0 || shown[k] === sol[k]) shown[k] = sol[k] + 1; }
  const holds = sys.map((r) => Math.abs(evalRowN(r, shown) - r.c) < 1e-9);
  const ok = holds.every(Boolean);
  const steps = probeSteps(sys, shown, [0, 1, 2], "");
  const verdict = { ...step("Stimmt die Lösung?", [compareTable(sys, shown), { t: "choice", options: ["Die Lösung stimmt in allen drei Gleichungen.", "Die Lösung stimmt nicht in allen Gleichungen."], answer: [ok ? 0 : 1], mistakes: [{ option: ok ? 1 : 0, message: ok ? "Links und rechts stehen in jeder Gleichung dieselben Zahlen." : "In mindestens einer Gleichung stimmen links und rechts nicht überein.", why: "Vergleiche die berechneten linken Seiten mit den rechten Seiten.", next: "Schau dir jede Gleichung einzeln an: links gleich rechts?", row: 1, short: ok ? "Alle drei Gleichungen sind erfüllt." : "Eine Gleichung ist nicht erfüllt." }] }],
    `In Zeile I stehen links ${pnum(evalRowN(sys[0], shown))} und rechts ${pnum(sys[0].c)}. Vergleiche dann auch II und III.`, ok ? "Die Lösung stimmt." : "Die Lösung stimmt nicht.",
    [wl("Vergleichen", `Links: ${[0, 1, 2].map((j) => fmt(evalRowN(sys[j], shown))).join(", ")}; rechts: ${sys.map((r) => fmt(r.c)).join(", ")}.`), wl("Ergebnis", ok ? "In allen drei Gleichungen stimmen beide Seiten überein." : "Mindestens eine Gleichung ist verletzt: die Lösung stimmt nicht.")]), hintRetry: `In Gleichung II stehen links ${pnum(evalRowN(sys[1], shown))} und rechts ${pnum(sys[1].c)}. Vergleiche diese beiden Zahlen.` };
  return { intro: [tx(`Gegeben sind ein Gleichungssystem mit drei Gleichungen und die Lösung $${tripelTex(shown)}$. Prüfe sie in jeder Gleichung.`), sysShow(sys)], steps: [...steps, verdict], context: ok ? "stimmt" : "falsch" };
}

function probeL2(rng: Rng) {
  const { sys, shown, holds } = retry(() => {
    const sol = pickSol(rng, 3, -3, 4);
    const { sys } = sysRandom(rng, { sol, cmax: 3, mid: 99 });
    const shown = [...sol];
    const k = randInt(rng, 0, 2);
    shown[k] = sol[k] + pick(rng, [1, 2, -1, -2]);
    const holds = sys.map((r) => Math.abs(evalRowN(r, shown) - r.c) < 1e-9);
    const cnt = holds.filter(Boolean).length;
    return cnt >= 1 && cnt <= 2 ? { sys, shown, holds } : null;
  });
  const steps = probeSteps(sys, shown, [0, 1, 2], "");
  const answer = holds.flatMap((h, i) => (h ? [i] : []));
  const bad = holds.flatMap((h, i) => (h ? [] : [i]));
  const sel4 = { ...step("Welche Gleichungen sind erfüllt?", [compareTable(sys, shown), { t: "choice", options: ["I", "II", "III"], answer, multiple: true, mistakes: [
    ...bad.map((i) => ({ option: i, message: "Links und rechts stimmen hier nicht überein.", why: "Du hast eine Gleichung angekreuzt, deren linke Seite nicht der rechten entspricht.", next: "Vergleiche die berechnete linke Seite mit der rechten Seite dieser Gleichung.", row: 1, short: "Links und rechts sind verschieden." })),
    ...answer.map((i) => ({ option: i, message: "Vergleiche noch einmal in jeder Gleichung links und rechts.", why: "Eine erfüllte Gleichung wurde nicht angekreuzt.", next: "Prüfe, ob die berechnete linke Seite genau die rechte Seite ergibt.", row: 1, short: "Hier sind beide Seiten gleich." })),
  ] }],
    `Gehe die 3 Zeilen I, II und III durch: Stimmt die Zahl unter „links“ mit der unter „rechts“ überein?`,
    `Erfüllt: ${answer.map((i) => ROWN[i]).join(", ")}.`,
    [wl("Vergleichen", `Links: ${[0, 1, 2].map((j) => fmt(evalRowN(sys[j], shown))).join(", ")}; rechts: ${sys.map((r) => fmt(r.c)).join(", ")}.`), wl("Ergebnis", `Nur ${answer.length === 1 ? "Gleichung" : "Gleichungen"} ${und(answer.map((i) => ROWN[i]))} ${answer.length === 1 ? "ist" : "sind"} erfüllt; das Tripel ist trotzdem keine Lösung des Systems.`)]), hintRetry: `Für Gleichung I stehen links ${pnum(evalRowN(sys[0], shown))} und rechts ${pnum(sys[0].c)}. Vergleiche diese beiden Zahlen und prüfe dann II und III genauso.` };
  return { intro: [tx(`Gegeben sind ein Gleichungssystem mit drei Gleichungen und das Tripel $${tripelTex(shown)}$.`), sysShow(sys)], steps: [...steps, sel4], context: `${answer.length}erfuellt` };
}

function probeL3(rng: Rng) {
  const { sys, sol, shown, holds, k } = retry(() => {
    const sol = pickSol(rng, 3, -4, 4, { neg: coin(rng) });
    const { sys } = sysRandom(rng, { sol, cmax: 3, mid: 99 });
    const k = randInt(rng, 0, 2);
    if (sol[k] === 0) return null;
    const shown = [...sol];
    shown[k] = -sol[k];
    const holds = sys.map((r) => Math.abs(evalRowN(r, shown) - r.c) < 1e-9);
    return holds.some((h) => !h) ? { sys, sol, shown, holds, k } : null;
  });
  const bad = holds.flatMap((h, i) => (h ? [] : [i]));
  const p1 = probeSteps(sys, shown, [0], "")[0];
  p1.instruction = `Probe mit der berechneten Lösung: ${p1.instruction}`;
  const s2 = { ...step("Welche Gleichungen sind mit der berechneten Lösung verletzt?", [compareTable(sys, shown), { t: "choice", options: ["I", "II", "III"], answer: bad, multiple: true, mistakes: [
    ...[0, 1, 2].filter((i) => !bad.includes(i)).map((i) => ({ option: i, message: "Diese Gleichung ist erfüllt: links und rechts stimmen überein.", why: "Du hast eine Gleichung angekreuzt, die mit dem Tripel stimmt.", next: "Rechne die linke Seite dieser Gleichung mit dem Tripel aus und vergleiche.", row: 1, short: "Hier sind beide Seiten gleich." })),
    ...bad.map((i) => ({ option: i, message: "Prüfe jede Gleichung mit dem Tripel.", why: "Eine verletzte Gleichung wurde nicht angekreuzt.", next: "Setze das Tripel in jede Gleichung ein und vergleiche beide Seiten.", row: 1, short: "Hier sind die Seiten verschieden." })),
  ] }], `Vergleiche Zeile I: links ${pnum(evalRowN(sys[0], shown))}, rechts ${pnum(sys[0].c)}. Wo stimmen die Seiten nicht überein?`, `Verletzt: ${bad.map((i) => ROWN[i]).join(", ")}.`,
    [wl("Alle drei prüfen", `Links: ${[0, 1, 2].map((j) => fmt(evalRowN(sys[j], shown))).join(", ")}; rechts: ${sys.map((r) => fmt(r.c)).join(", ")}.`), wl("Ergebnis", `Verletzt ${bad.length === 1 ? "ist" : "sind"} ${und(bad.map((i) => ROWN[i]))}.`)]), hintRetry: `Für Gleichung I stehen links ${pnum(evalRowN(sys[0], shown))} und rechts ${pnum(sys[0].c)}. Prüfe II und III genauso.` };
  const fix = (idx: number) => { const v = [...shown]; v[idx] = sol[idx]; return v; };
  const misFix = (idx: number): Mistake[] => (shown[idx] !== sol[idx] ? [] : []);
  void fix; void misFix;
  const changed = sol.findIndex((v, i) => v !== shown[i]);
  const row = sys[bad[0]];
  const kk = row.a[k] !== 0 ? k : row.a.findIndex((v) => v !== 0);
  const prodK = row.a[kk] * shown[kk];
  const s3 = { ...step("Genau ein Wert der berechneten Lösung hat ein falsches Vorzeichen. Wie lautet die richtige Lösung?", [m`(${nn(sol[0], sol[0] === shown[0] ? [] : [mis(shown[0], "Dieser Wert ist noch das Vorzeichen-Ergebnis aus der fehlerhaften Rechnung.", "Du hast den falschen Wert übernommen.", "Prüfe mit der verletzten Gleichung, welcher Wert sein Vorzeichen wechseln muss.", 0, "Dieser Wert hat das falsche Vorzeichen.")])} \mid ${nn(sol[1], sol[1] === shown[1] ? [] : [mis(shown[1], "Dieser Wert ist noch das Vorzeichen-Ergebnis aus der fehlerhaften Rechnung.", "Du hast den falschen Wert übernommen.", "Prüfe mit der verletzten Gleichung, welcher Wert sein Vorzeichen wechseln muss.", 0, "Dieser Wert hat das falsche Vorzeichen.")])} \mid ${nn(sol[2], sol[2] === shown[2] ? [] : [mis(shown[2], "Dieser Wert ist noch das Vorzeichen-Ergebnis aus der fehlerhaften Rechnung.", "Du hast den falschen Wert übernommen.", "Prüfe mit der verletzten Gleichung, welcher Wert sein Vorzeichen wechseln muss.", 0, "Dieser Wert hat das falsche Vorzeichen.")])})`],
    `Im Tripel steht vorn ${pnum(shown[0])} und in der Mitte ${pnum(shown[1])}. Welcher Wert muss sein Vorzeichen wechseln?`, tripelTxt(sol),
    [wl("Verletzte Gleichung ansehen", `In ${und(bad.map((i) => ROWN[i]))} stimmt links nicht mit rechts.`, sysShow([sys[bad[0]]], { names: [ROWN[bad[0]]] }).tex), wl("Vorzeichen wechseln", `Der Wert ${["x", "y", "z"][changed]} bekommt das andere Vorzeichen: ${["x", "y", "z"][changed]} = ${fmt(sol[changed])}.`, `${["x", "y", "z"][changed]} = ${nTex(sol[changed])}`)]), hintRetry: `In Gleichung ${ROWN[bad[0]]} ergibt ${pfac(row.a[kk])} · ${pfac(shown[kk])} = ${pnum(prodK)}. Prüfe, welches Vorzeichen dort nicht passt.` };
  const j = bad[0];
  const s4 = probeSteps(sys, sol, [j], "")[0];
  s4.instruction = `Probe mit der korrigierten Lösung: ${s4.instruction}`;
  return { intro: [tx(`Ein Gleichungssystem mit drei Gleichungen wurde gelöst. Berechnete Lösung: $${tripelTex(shown)}$. Ein Wert hat ein falsches Vorzeichen.`), sysShow(sys)], steps: [p1, s2, s3, s4], context: "vorzeichen" };
}
gaussB2.push(blk("gauss-probe", byLevel((_l, r) => probeL1(r), (_l, r) => probeL2(r), (_l, r) => probeL3(r))));

// ===========================================================================
// 8. gauss-fehlersuche

/** Zeile mit markierter Stelle (\mk{err}) als TeX: col = Variablenspalte oder a.length für die rechte Seite */
function markedRow(r: Row, vars: readonly string[], col: number): { l: string; r: string } {
  let l = "";
  r.a.forEach((c, i) => {
    if (c === 0) return;
    const mag = Math.abs(c);
    const body = mag === 1 ? vars[i] : `${nTex(mag)}${vars[i]}`;
    const wrapped = i === col ? `\\mk{err}{${body}}` : body;
    l += l === "" ? (c < 0 ? "-" : "") + wrapped : (c < 0 ? " - " : " + ") + wrapped;
  });
  return { l: l || "0", r: col === r.a.length ? `\\mk{err}{${nTex(r.c)}}` : nTex(r.c) };
}

const COLNAME = ["Zahl vor $x$", "Zahl vor $y$", "Zahl vor $z$", "rechte Seite"];

interface Case { P: Row; T: Row; ft: number; fq: number; op: "+" | "−"; right: Row; shown: Row; col: number; kind: string }

function fehlerL1(rng: Rng): Case {
  return retry(() => {
    const sol = pickSol(rng, 3, -3, 4);
    const k = pick(rng, [2, 3, 4]);
    const mk = (lead: number): Row => { const a = [lead, ...[0, 1].map(() => nonzero(rng, -3, 3))]; return { a, c: a.reduce((s, v, j) => s + v * sol[j], 0) }; };
    const P = mk(1), T = mk(k);
    const right: Row = comb(T, 1, P, -k);
    const negCols = [1, 2, 3].filter((j) => (j === 3 ? P.c : P.a[j]) < 0);
    if (!negCols.length || right.a[1] === 0 || right.a[2] === 0 || Math.abs(right.c) > 40) return null;
    const col = pick(rng, negCols);
    const shown: Row = { a: [...right.a], c: right.c };
    const pv = col === 3 ? P.c : P.a[col], tv = col === 3 ? T.c : T.a[col];
    const wrong = tv - k * Math.abs(pv);
    if (col === 3) shown.c = wrong; else shown.a[col] = wrong;
    if (wrong === (col === 3 ? right.c : right.a[col]) || wrong === 0) return null;
    return { P, T, ft: 1, fq: k, op: "−", right, shown, col, kind: "vorzeichen" };
  });
}
function fehlerL2(rng: Rng): Case {
  return retry(() => {
    const sol = pickSol(rng, 3, -3, 4);
    const k = pick(rng, [2, 3, 4]);
    const a = [0, 1, 2].map(() => nonzero(rng, -3, 3));
    const P: Row = { a: [a[0], a[1], a[2]], c: a.reduce((s, v, j) => s + v * sol[j], 0) };
    if (P.c === 0 || Math.abs(P.c * k) > 40) return null;
    const right: Row = { a: P.a.map((v) => k * v), c: k * P.c };
    const col = pick(rng, [3, 3, 0, 1, 2]);
    const shown: Row = { a: [...right.a], c: right.c };
    if (col === 3) shown.c = P.c; else shown.a[col] = P.a[col];
    return { P, T: P, ft: k, fq: 0, op: "+", right, shown, col, kind: "mult" };
  });
}

function fehlersucheL12(rng: Rng, level: 1 | 2) {
  const c = level === 1 ? fehlerL1(rng) : fehlerL2(rng);
  const name = pick(rng, NAMES);
  const faulty = markedRow(c.shown, VX, c.col);
  const opText1 = level === 1 ? `\\cmd{-}{${c.fq}\\cdot\\text{I}}` : `\\cmd{}{${c.ft}\\cdot\\text{I}}`;
  const target = level === 1 ? "II" : "I";
  const rows = level === 1
    ? sysShow([c.P, c.T, { l: faulty.l, r: faulty.r }], { names: ["I", "II", "II′"], hows: [undefined, undefined, m`${opText1}`] })
    : sysShow([c.P, { l: faulty.l, r: faulty.r }], { names: ["I", "I′"], hows: [undefined, m`${opText1}`] });
  const opts = level === 1 ? COLNAME.slice(1) : COLNAME;
  const ansIdx = level === 1 ? c.col - 1 : c.col;
  const ok = (i: number) => (level === 1 ? i + 1 : i);
  const messages = opts.map((_, i) => ok(i));
  void messages;
  const mist = opts.flatMap((o, i) => (i === ansIdx ? [] : [{ option: i, message: `${o.charAt(0).toUpperCase() + o.slice(1)} stimmt: ${level === 1 ? "hier wurde richtig gerechnet." : "hier wurde richtig mitmultipliziert."}`, why: "Rechne diese Stelle selbst nach.", next: `Rechne jede Zahl der neuen Zeile einzeln nach.`, row: 0, short: "Diese Zahl ist richtig.", mark: "err" }]));
  const safeCol = (level === 1 ? [1, 2, 3] : [0, 1, 2, 3]).find((j) => j !== c.col)!;
  const valAt = (r: Row, j: number) => (j === 3 ? r.c : r.a[j]);
  const colPhrase = (j: number) => (j === 3 ? "die rechte Seite" : `die Stelle vor ${["x", "y", "z"][j]}`);
  const safeCalc = level === 1 ? `${pnum(valAt(c.T, safeCol))} − ${c.fq} · ${pfac(valAt(c.P, safeCol))}` : `${c.ft} · ${pfac(valAt(c.P, safeCol))}`;
  const safeRes = valAt(c.right, safeCol);
  const s1 = { ...step(`${name} hat umgeformt. Welche Zahl in der neuen Zeile ist falsch?`, [rows, { t: "choice", options: opts, answer: [ansIdx], mistakes: mist }],
    `${level === 1 ? "Rechne die neue Zeile Stelle für Stelle nach. Zum Beispiel " : "Rechne "}${colPhrase(safeCol)}: ${pnum(valAt(c.T, safeCol))} ${level === 1 ? `− ${c.fq} · ${pfac(valAt(c.P, safeCol))}` : `· ${c.ft}`} ergibt welche Zahl?`, `${opts[ansIdx]} ist falsch.`,
    [wl("Nachrechnen", level === 1 ? `Jede Zahl von II minus das ${c.fq}-Fache der Zahl aus I.` : `Jede Zahl von I mit ${c.ft} multiplizieren.`, level === 1 ? elimMath({ t: 1, p: 0, ft: 1, fq: c.fq, op: "−", before: c.T, pivotRow: c.P, after: c.right, col: 0 }, ROWN, VX) : `${termTex(c.P.a, VX, true)} = ${nTex(c.P.c)} \\quad \\Rightarrow \\quad ${termTex(c.right.a, VX, true)} = ${nTex(c.right.c)}`), wl("Vergleichen", `Falsch ist: ${opts[ansIdx]}.`)]), hintRetry: `${safeCalc} = ${pnum(safeRes)} stimmt mit der neuen Zeile überein. Rechne nun die nächste Stelle nach.` };
  const val = c.col === 3 ? c.right.c : c.right.a[c.col];
  const wrongVal = c.col === 3 ? c.shown.c : c.shown.a[c.col];
  const pv = c.col === 3 ? c.P.c : c.P.a[c.col];
  const tv = c.col === 3 ? c.T.c : c.T.a[c.col];
  const newName = level === 1 ? "II′" : "I′";
  const mists: Mistake[] = level === 1
    ? [mis(wrongVal, `Das ist der fehlerhafte Wert aus Zeile ${newName}: Hier steckt der Fehler.`, "Du hast den fehlerhaften Wert übernommen.", "Achte auf das Vorzeichen: Minus mal Minus ergibt Plus.", 0, `${fmt(wrongVal)} ist der Fehler, nicht die Lösung.`), mis(-val, "Prüfe das Vorzeichen deines Ergebnisses.", "Beim Subtrahieren eines negativen Gliedes wird addiert.", "Rechne: Zahl in II minus (Faktor mal Zahl in I).", 0, "Das Vorzeichen ist umgekehrt.")]
    : [mis(wrongVal, `Das ist der fehlerhafte Wert aus Zeile ${newName}: Hier steckt der Fehler.`, "Du hast den fehlerhaften Wert übernommen.", `Multipliziere die Zahl aus I mit ${c.ft}.`, 0, "Dieser Wert wurde nicht mit dem Faktor multipliziert.")];
  const rs = rowSlots(c.right, VX, { ...(level === 1 ? { fixedUpTo: 0 } : {}), mist: (col) => (col === c.col ? mists : []) });
  const fixRows = level === 1 ? sysShow([c.P, c.T, { l: rs.l, r: rs.r }], { names: ["I", "II", "II′"], hows: [undefined, undefined, m`${opText1}`] }) : sysShow([c.P, { l: rs.l, r: rs.r }], { names: ["I", "I′"], hows: [undefined, m`${opText1}`] });
  const rightLine = `${termTex(c.right.a, VX, true)} = ${nTex(c.right.c)}`;
  const s2 = { ...step(`Korrigiere Zeile ${newName}: Rechne jede Zahl der neuen Zeile richtig aus.`, [fixRows],
    level === 1 ? `Korrigiere ${colPhrase(c.col)}: Rechne ${pnum(tv)} ${c.op} ${c.fq} · ${pnum(pv)}. Was muss dort stehen?` : `Vergleiche ${colPhrase(c.col)} in ${newName} mit derselben Stelle in Zeile I: Welcher Zusammenhang gilt?`, X(`${newName}: ${termTex(c.right.a, VX, true)} = ${fmt(c.right.c)}`),
    [wl(`Richtige Zeile ${newName}`, level === 1 ? `Von ${fmt(tv)} wird das ${c.fq}-Fache von ${fmt(pv)} abgezogen; das ergibt ${fmt(val)}.` : `${fmt(pv)} wird mit ${c.ft} multipliziert; das ergibt ${fmt(val)}.`, `\\text{${newName.replace("′", "")}}${newName.endsWith("′") ? "'" : ""}:\\quad ${rightLine}`)]), ...(level === 1 ? { hintRetry: `An dieser Stelle steht in Zeile I die ${pnum(pv)}, also eine negative Zahl. Aus dem Abziehen wird deshalb ${pnum(tv)} + ${c.fq} · ${pnum(-pv)}.` } : {}) };
  void target;
  return { steps: [s1, s2], context: `${level === 1 ? "vz" : "mult"}-${COLNAME[c.col]}` };
}

/** Stufe 3: Operation „X − Y“ angegeben, aber mit dem falschen Zeichen gerechnet; der erste Fehler steht in Schritt 1, 2 oder 3 */
function fehlersucheL3(rng: Rng) {
  const name = pick(rng, NAMES);
  const errStep = randInt(rng, 0, 2);
  const c = retry(() => {
    const sol = pickSol(rng, 3, -3, 4);
    const r = sysRandom(rng, { sol, cmax: 3, mid: 30, accept: (_s, st) => st.length === 3 && st.every((x) => x.ft === 1 && x.fq <= 3) });
    return r;
  });
  // Lea rechnet der Reihe nach; im Fehlerschritt mit falschem Zeichen (die eliminierte Spalte schreibt sie trotzdem als 0),
  // danach richtig weiter – mit Faktoren, die zu ihrem tatsächlichen Stand passen
  const state = c.sys.map(cloneR);
  const before: Row[][] = [];
  const shown: Row[] = [];
  const steps: Elim[] = [];
  let rightRow: Row = state[0], wrongRow: Row = state[0];
  let broken = false;
  c.steps.forEach((e0, i) => {
    let e = e0;
    if (i > errStep) {
      const ap = state[e0.p].a[e0.col], ar = state[e0.t].a[e0.col];
      if (ap === 0) { broken = true; return; }
      const g = gcdN(Math.abs(ap), Math.abs(ar));
      e = { ...e0, ft: Math.abs(ap) / g, fq: Math.abs(ar) / g, op: ap * ar > 0 ? "−" : "+" };
      if (ar === 0 || e.ft > 5 || e.fq > 5) broken = true;
    }
    steps.push(e);
    before.push(state.map(cloneR));
    const s = e.op === "−" ? -1 : 1;
    const row = comb(state[e.t], e.ft, state[e.p], (i === errStep ? -s : s) * e.fq);
    if (i === errStep) { wrongRow = row; rightRow = comb(state[e.t], e.ft, state[e.p], s * e.fq); rightRow.a[e.col] = 0; row.a[e.col] = 0; }
    if (row.a.some((v) => Math.abs(v) > 60) || Math.abs(row.c) > 80) broken = true;
    state[e.t] = row;
    shown.push(row);
  });
  if (broken || (rightRow.c === wrongRow.c && rightRow.a.every((v, j) => v === wrongRow.a[j]))) return fehlersucheL3(rng);
  const e0 = steps[errStep];
  const seen = new Map<number, number>();
  const nameOf = (t: number) => { const k = (seen.get(t) ?? 0) + 1; seen.set(t, k); return `${ROWN[t]}${k === 1 ? "′" : k === 2 ? "″" : "‴"}`; };
  const stepNames = steps.map((e) => nameOf(e.t));
  const lines = [...c.sys.map((r, i) => ({ l: termTex(r.a, VX, false), r: nTex(r.c), n: ROWN[i], h: undefined as string | undefined })),
    ...shown.map((r, i) => ({ l: i === errStep ? `\\mk{err}{${termTex(r.a, VX, true)}}` : termTex(r.a, VX, true), r: nTex(r.c), n: stepNames[i], h: cmdTex(ROWN[steps[i].t], ROWN[steps[i].p], steps[i].ft, steps[i].fq, steps[i].op) }))];
  const display = sysShow(lines.map((x) => ({ l: x.l, r: x.r })), { names: lines.map((x) => x.n), hows: lines.map((x) => (x.h === undefined ? undefined : m`${x.h}`)) });
  const opts = shown.map((_, i) => `Zeile ${stepNames[i]} (${i + 1}. Schritt)`);
  const s1 = step(`${name} hat dreimal umgeformt. In welchem Schritt steckt der erste Fehler?`, [display, { t: "choice", options: opts, answer: [errStep], mistakes: opts.flatMap((_o, i) => (i === errStep ? [] : [{ option: i, message: i < errStep ? "Dieser Schritt ist richtig gerechnet." : "Dieser Schritt ist aus den Zeilen davor fehlerfrei gebildet.", why: i < errStep ? "Der Schritt folgt der angegebenen Operation." : "Ein Fehler in einem früheren Schritt wirkt auf spätere Zeilen; gesucht ist der erste Fehler.", next: "Rechne die Schritte der Reihe nach nach und höre beim ersten Fehler auf.", row: 0, short: i < errStep ? "Dieser Schritt stimmt." : "Hier ist nur der Folgefehler.", mark: "err" }])) }],
    `Prüfe Schritt 1: Ist dort ${opText(ROWN[steps[0].t], ROWN[steps[0].p], steps[0].ft, steps[0].fq, steps[0].op)} gerechnet? Dann Schritt 2.`, `Der erste Fehler steckt im ${errStep + 1}. Schritt.`,
    [wl("Der Reihe nach prüfen", errStep === 0 ? "Der erste Schritt wird nachgerechnet." : `Die Schritte 1 bis ${errStep + 1} werden nachgerechnet.`), wl("Erster Fehler", `Der ${errStep + 1}. Schritt passt nicht zur angegebenen Operation.`)]);
  const op = e0.op;
  const kinds = [op === "−" ? "Es wurde addiert statt subtrahiert." : "Es wurde subtrahiert statt addiert.", "Die rechte Seite wurde nicht mitgerechnet.", "Die beiden Zeilen wurden vertauscht."];
  const long = [op === "−" ? "Statt zu subtrahieren wurde die Zeile addiert." : "Statt zu addieren wurde die Zeile subtrahiert.", "Die Zahl auf der rechten Seite blieb unverändert.", "Die Pivotzeile und die zu ändernde Zeile sind vertauscht."];
  const why = lenChoice(rng, [kinds[0], long[0]], [
    { texts: [kinds[1], long[1]], message: "Die rechte Seite ist in der Anzeige verrechnet worden; der Fehler liegt woanders.", why: "Vergleiche die ganze Zeile mit dem Ergebnis, das die angegebene Operation liefert.", next: "Rechne eine Stelle mit „+“ und mit „−“ aus und vergleiche." },
    { texts: [kinds[2], long[2]], message: "Die Zeilen sind in der Anzeige richtig zugeordnet.", why: "Vergleiche die Zeile mit dem Ergebnis der angegebenen Operation.", next: "Rechne eine Stelle mit „+“ und mit „−“ aus und vergleiche." },
  ]);
  const jj = [0, 1, 2].find((j) => j !== e0.col && (e0.before.a[j] !== 0 || e0.pivotRow.a[j] !== 0)) ?? (e0.col === 0 ? 1 : 0);
  const corr2 = e0.ft * e0.before.a[jj] + (op === "−" ? -1 : 1) * e0.fq * e0.pivotRow.a[jj];
  const s2 = { ...step(`Was wurde im ${errStep + 1}. Schritt falsch gerechnet?`, [why], `Starte bei ${pnum(e0.before.a[e0.col])}: Rechne einmal mit „${op}“ und einmal mit dem anderen Zeichen. Welche Zahl zeigt ${name}?`, kinds[0],
    [wl("Beide Möglichkeiten rechnen", `Mit „${op}“ entsteht die richtige Zeile, mit dem anderen Zeichen die gezeigte.`), wl("Ergebnis", kinds[0])]), hintRetry: `Die Operation ist ${opText(ROWN[e0.t], ROWN[e0.p], e0.ft, e0.fq, op)}. An der Stelle vor ${["x", "y", "z"][jj]} ergibt sie ${pnum(corr2)}.` };
  const tName = ROWN[e0.t], pName = ROWN[e0.p];
  const rs = rowSlots(rightRow, VX, { fixedUpTo: e0.col, mist: (col) => { const wv = col === 3 ? wrongRow.c : wrongRow.a[col]; const rv = col === 3 ? rightRow.c : rightRow.a[col]; return wv === rv ? [] : [mis(wv, `Das ist der fehlerhafte Wert aus Zeile ${stepNames[errStep]}: Hier steckt der Fehler.`, "Du hast den fehlerhaften Wert übernommen.", `Rechne mit dem Zeichen „${op}“ aus der Anzeige.`, 1, "Mit dem Zeichen der Operation wird der Wert anders.")]; } });
  const fixLines = lines.map((x, i) => (i === c.sys.length + errStep ? { ...x, l: rs.l, r: rs.r } : x));
  const fixDisplay = sysShow(fixLines.map((x) => ({ l: x.l, r: x.r })), { names: fixLines.map((x) => x.n), hows: fixLines.map((x) => (x.h === undefined ? undefined : m`${x.h}`)) });
  const s3 = { ...step(`Korrigiere Zeile ${stepNames[errStep]}: Rechne jede Zahl der Zeile mit der angegebenen Operation richtig aus.`, [fixDisplay],
    `Beginne bei der rechten Seite: ${pnum(e0.before.c)} ${op} ${e0.fq} · ${pnum(steps[errStep].pivotRow.c)}. Was muss dort stehen?`, X(`${stepNames[errStep]}: ${termTex(rightRow.a, VX, true)} = ${fmt(rightRow.c)}`),
    [wl(`Richtige Zeile ${stepNames[errStep]}`, `Mit dem angegebenen Zeichen „${op}“ rechnen: ${opText(tName, pName, e0.ft, e0.fq, op)}.`, `\\text{${stepNames[errStep]}}:\\quad ${termTex(rightRow.a, VX, true)} = ${nTex(rightRow.c)}`)]), hintRetry: `An der Stelle vor ${["x", "y", "z"][e0.col]}: ${pfac(e0.ft * e0.before.a[e0.col])} ${op} ${pfac(e0.fq * e0.pivotRow.a[e0.col])} = 0. Vergleiche mit der Anzeige.` };
  return { steps: [s1, s2, s3], context: `fehler-${errStep + 1}` };
}
const cloneR = (r: Row): Row => ({ a: [...r.a], c: r.c });
gaussB2.push(blk("gauss-fehlersuche", byLevel((_l, r) => fehlersucheL12(r, 1), (_l, r) => fehlersucheL12(r, 2), (_l, r) => fehlersucheL3(r))));
void shuffle; void sel; void vnames; void scaledMath;
