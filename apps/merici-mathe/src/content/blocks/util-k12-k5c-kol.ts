// Jahrgang 12/13 · Kapitel 5.3/5.5 (Datei k12-k5c): vek-kollinear, lage-parallel-identisch, lage-parallele-angeben.
// Siehe scratchpad q/DESIGN-KAP5.md (vek-kollinear, 5.5).

import type { BlockDef, Content, Rng } from "../types";
import {
  N, addV, cl, choiceOf, coin, fm, isCollinear, isZeroV, mt, mulV, mx, pick, pm, randInt, randV, retry, shuffle, step, subV, tn, tp, texVec, vecInput, ptInput, tgap, type V3, type Wrong, randDir, factorOf, dotV,
} from "./util-k12-k5";
import {
  W, ROWN, mergeSteps, lageFormula, mulR, mulVR, rTxt, regIn, rTex, rP, rFrac, rField, fracSlot, lineG, kindOf, parallel, lineAt, affTex, mis, misList, colTxt, yesNo, LAGE_TXT, lageChoice, pairG, type Draft,
} from "./util-k12-k5c";

export const kolBlocks: BlockDef[] = [];
const reg = regIn(kolBlocks);
const ab = (a: V3, b: V3): Content => mt(`\\vec{a}=${texVec(a)},\\quad\\vec{b}=${texVec(b)}`);
const ROWZ = ["I", "II", "III"];
const COMP = ["erste", "zweite", "dritte"];
/** Zahl im Tipp: Negatives in Klammern, sonst Klartext */
const pf = (x: number): string => (x < 0 ? `(${fm(x)})` : fm(x));

/** Zeile i der Probe: r·a_i = b_i? */
function chkRow(r: number, a: V3, b: V3, i: number): string {
  const val = mulR(a[i], r);
  const ok = Math.abs(val - b[i]) < 1e-9;
  return `\\text{${ROWZ[i]}}:\\ ${rP(r)}\\cdot ${tp(a[i])}=${tn(val)}${ok ? `=${tn(b[i])}\\ \\checkmark` : `\\neq ${tn(b[i])}`}`;
}

// ===========================================================================
// 1. vek-kollinear

/** Schritt „Zeile i: r·a_i = ☐“ */
function rowStep(r: number, a: V3, b: V3, i: number, extraMis: ReturnType<typeof pm>[] = []): ReturnType<typeof step> {
  const val = mulR(a[i], r);
  const f = mx().t(`\\text{${ROWZ[i]}}:\\ ${rP(r)}\\cdot ${tp(a[i])}=`).num(val, misList(val, [
    mis(cl(r + a[i]), "Hier wird multipliziert, nicht addiert.", "Multipliziere den Faktor mit der Komponente von a.", 0, "kol.addiert", { why: "Der Faktor r multipliziert die Komponente; addiert wurde er nur zu ihr.", tag: "Addiert statt multipliziert", rule: "b = r · a heißt: Jede Komponente wird mit r multipliziert.", short: `Richtig: ${rTxt(r)}·${fm(a[i])} = ${fm(val)}` }),
    ...(Math.abs(b[i] - val) > 1e-9 ? [mis(b[i], "Das ist die Komponente von b. Gefragt ist, was r · a ergibt.", "Rechne r mal die Komponente von a aus und vergleiche dann mit b.", 0, "kol.b-statt-produkt", { why: `Gesucht ist das Produkt ${rTxt(r)}·${fm(a[i])}; das ist ${fm(val)}, nicht die Komponente ${fm(b[i])} von b.`, tag: "b statt Produkt", rule: "Erst r · a ausrechnen, dann mit b vergleichen.", short: `Richtig: ${rTxt(r)}·${fm(a[i])} = ${fm(val)}` })] : []),
    ...extraMis,
  ]), { width: 3 }).done();
  return step(`Prüfe die ${COMP[i]} Zeile: Was ergibt r mal die ${COMP[i]} Komponente von a?`, [f], `Multipliziere den Faktor mit ${i === 0 ? "der ersten" : i === 1 ? "der zweiten" : "der dritten"} Komponente von a und vergleiche mit b.`, `r · a${["₁", "₂", "₃"][i]} = ${fm(val)}`, [
    W(`Zeile ${ROWZ[i]}`, "Faktor mal Komponente von a, dann mit der Komponente von b vergleichen.", chkRow(r, a, b, i)),
  ]);
}
/** Zeilen II und III in EINEM Schritt (beide unabhängig voneinander aus r und a) */
const rows23 = (r: number, a: V3, b: V3): ReturnType<typeof step> =>
  mergeSteps("Prüfe die zweite und die dritte Zeile: Was ergibt r mal die zweite bzw. dritte Komponente von a?", [rowStep(r, a, b, 1), rowStep(r, a, b, 2)], { inline: true, hint: `Multipliziere dein r mit ${fm(a[1])} und mit ${fm(a[2])}. Vergleiche beide Ergebnisse mit der passenden Komponente von b.`, explanation: [1, 2].map((i) => `r · a${["₁", "₂", "₃"][i]} = ${fm(mulR(a[i], r))}`).join(", ") });
/** Fazit kollinear/nicht kollinear mit Rückmeldung */
function fazitStep(rng: Rng, r: number, a: V3, b: V3, coll: boolean, bad?: number): ReturnType<typeof step> {
  const right = coll ? "kollinear" : "nicht kollinear";
  const wrongTxt = coll ? "nicht kollinear" : "kollinear";
  const msg = coll
    ? `Mit r = ${rTxt(r)} ergibt sich in jeder Zeile die Komponente von b: Man kann b als Vielfaches von a schreiben.`
    : `Eine Zeile passt nicht zu r = ${rTxt(r)}: ${bad !== undefined ? `In Zeile ${ROWZ[bad]} ergibt r · a${["₁", "₂", "₃"][bad]} = ${fm(mulR(a[bad], r))}, aber b${["₁", "₂", "₃"][bad]} = ${fm(b[bad])}.` : ""} Alle drei Zeilen müssen passen.`;
  const f = choiceOf(rng, right, [{ text: wrongTxt, message: msg, next: "Vergleiche in jeder Zeile r · a mit b.", short: coll ? "Alle drei Zeilen passen." : "Eine Zeile passt nicht." }], 0);
  return step("Sind a und b kollinear?", [f], `Vergleiche in Zeile I r · ${pf(a[0])} mit der Komponente von b. Gilt das auch in Zeile II und III?`, right, [
    W("Fazit", coll ? "Der Faktor passt in jeder Zeile: b ist ein Vielfaches von a." : "Der Faktor passt nicht in jeder Zeile: b ist kein Vielfaches von a.", coll ? `\\vec{b}=${rTex(r)}\\cdot\\vec{a}\\ \\Rightarrow\\ \\vec{a}\\text{ und }\\vec{b}\\text{ sind kollinear}` : `\\vec{b}\\neq r\\cdot\\vec{a}\\ \\Rightarrow\\ \\vec{a}\\text{ und }\\vec{b}\\text{ sind nicht kollinear}`),
  ]);
}
/** erste Zeile mit a ≠ 0: Faktor r */
function rFirstStep(r: number, a: V3, b: V3, k: number, frac: boolean, instr?: string): ReturnType<typeof step> {
  const f = mx().t(`${tn(b[k])}=r\\cdot ${tp(a[k])}\\ \\Rightarrow\\ r=`);
  rField(f, r, frac, [
    mis(cl(1 / r), "Das ist der Kehrwert: gesucht ist r mit b = r · a, also b geteilt durch a.", "Teile die Komponente von b durch die von a.", 0, "kol.kehrwert", { why: `b = r · a heißt r = b geteilt durch a: Der Kehrwert ${fm(cl(1 / r))} gehört zu a = (1/r) · b.`, tag: "Kehrwert", rule: "b = r · a nach r umstellen: b durch a teilen.", short: `Richtig: r = ${fm(b[k])} : ${fm(a[k])} = ${rTxt(r)}` }),
    mis(cl(b[k] - a[k]), "Hier wird geteilt, nicht subtrahiert.", "Teile die Komponente von b durch die von a.", 0, "kol.differenz", { why: "Zur Bestimmung von r werden die Komponenten dividiert; die Differenz ist kein Faktor.", tag: "Subtrahiert statt geteilt", rule: "b = r · a heißt r = b : a.", short: `Richtig: r = ${fm(b[k])} : ${fm(a[k])} = ${rTxt(r)}` }),
  ]);
  return {
    ...step(instr ?? `Bestimme den Faktor r aus der ${COMP[k]}n Zeile.`, [f.done()], `In Zeile ${ROWZ[k]} steht ${tn(b[k])} = r · ${pf(a[k])}. Wie löst du das nach r auf?`, `r = ${rTxt(r)}`, [
      W(`Faktor aus Zeile ${ROWZ[k]}`, "Aus b = r · a folgt in dieser Zeile r.", `\\vec{b}=r\\cdot\\vec{a}\\ \\Rightarrow\\ \\text{${ROWZ[k]}}:\\ ${tn(b[k])}=r\\cdot ${tp(a[k])}\\ \\Rightarrow\\ r=\\frac{${tn(b[k])}}{${tn(a[k])}}=${rTex(r)}`),
    ]),
    hintRetry: `In Zeile ${ROWZ[k]} rechnest du r = ${tn(b[k])} : ${pf(a[k])}. Setz deinen Faktor danach in die anderen Zeilen ein.`,
  };
}
const modify = (rng: Rng, b: V3, rows: number[]): { b: V3; bad: number } | null => {
  const k = pick(rng, rows);
  const out = [...b] as V3;
  out[k] = cl(out[k] + pick(rng, [-2, -1, 1, 2]));
  return { b: out, bad: k };
};
const noZeroV = (rng: Rng, lo: number, hi: number): V3 => randV(rng, lo, hi, { noZero: true });

function kolLv1(rng: Rng): Draft | null {
  const a = noZeroV(rng, -4, 5);
  const r = pick(rng, [2, 3, 4]);
  let b = mulVR(a, r);
  const coll = rng() < 0.7;
  let bad: number | undefined;
  if (!coll) { const m = modify(rng, b, [1, 2]); if (!m) return null; b = m.b; bad = m.bad; if (isCollinear(a, b)) return null; }
  if (b.some((x) => Math.abs(x) > 24)) return null;
  const s1 = rFirstStep(r, a, b, 0, false);
  return { intro: [ab(a, b)], steps: [s1, rows23(r, a, b), fazitStep(rng, r, a, b, coll, bad)], context: coll ? "kol1-ja" : "kol1-nein" };
}
function kolLv2(rng: Rng): Draft | null {
  const [n, d] = pick(rng, [[-1, 1], [-2, 1], [-3, 1], [1, 2], [-1, 2], [3, 2], [-3, 2], [1, 3], [-1, 3], [2, 3], [-2, 3]] as [number, number][]);
  const r = cl(n / d);
  const a = mulV(noZeroV(rng, -3, 3), d) as V3;
  let b = mulVR(a, r);
  const coll = rng() < 0.5;
  let bad: number | undefined;
  if (!coll) { const m = modify(rng, b, [1, 2]); if (!m) return null; b = m.b; bad = m.bad; if (isCollinear(a, b)) return null; }
  if (a.some((x) => Math.abs(x) > 9) || b.some((x) => Math.abs(x) > 9)) return null;
  return { intro: [ab(a, b)], steps: [rFirstStep(r, a, b, 0, true), rows23(r, a, b), fazitStep(rng, r, a, b, coll, bad)], context: coll ? "kol2-ja" : "kol2-nein" };
}
function kolLv3(rng: Rng): Draft | null {
  const zeros = pick(rng, [1, 2]);
  const zrows = shuffle(rng, [0, 1, 2]).slice(0, zeros);
  const [n, d] = pick(rng, [[-1, 2], [-1, 1], [2, 1], [3, 1], [1, 2], [-2, 1], [-3, 1], [1, 3], [-1, 3]] as [number, number][]);
  const r = cl(n / d);
  const a = mulV([1, 2, 3].map((_, i) => (zrows.includes(i) ? 0 : pick(rng, [-3, -2, -1, 1, 2, 3]) * 1)) as V3, d) as V3;
  if (isZeroV(a)) return null;
  let b = mulVR(a, r);
  const nonzero = [0, 1, 2].filter((i) => !zrows.includes(i));
  const coll = rng() < 0.55;
  let bad: number | undefined;
  if (!coll) {
    // Fehler in einer Nullzeile (b ≠ 0) oder in einer anderen Zeile
    const inZero = rng() < 0.6;
    const rows = inZero ? zrows : nonzero.slice(1);
    if (!rows.length) return null;
    const m = modify(rng, b, rows);
    if (!m) return null;
    b = m.b; bad = m.bad;
    if (isCollinear(a, b)) return null;
  }
  if (a.some((x) => Math.abs(x) > 9) || b.some((x) => Math.abs(x) > 9)) return null;
  const k0 = nonzero[0];
  const zeroRows = a.map((x, i) => (x === 0 ? i : -1)).filter((i) => i >= 0);
  // S1: Auswahl der Zeile
  let s1: ReturnType<typeof step>;
  const rowOpts = ["Zeile I", "Zeile II", "Zeile III"];
  if (zeros === 1) {
    const z = zeroRows[0];
    s1 = step("In welcher Zeile kannst du den Faktor r nicht aus a und b bestimmen?", [{ t: "choice", options: rowOpts, answer: [z], mistakes: rowOpts.map((_, i) => (i === z ? null : { option: i, message: `In Zeile ${ROWZ[i]} steht bei a keine 0: Dort kannst du r bestimmen.`, next: "Wo steht bei a eine 0? Dort bringt das Teilen nichts.", row: 0, short: "Dort ist a nicht 0." })).filter((m): m is NonNullable<typeof m> => !!m) }], "In welcher Zeile steht bei a eine 0? Dort lässt sich r nicht durch Teilen bestimmen.", rowOpts[z], [
      W("Zeile mit 0", "In dieser Zeile steht bei a eine 0: Man kann nicht durch 0 teilen, die Zeile liefert r nicht.", `\\text{${ROWZ[z]}}:\\ ${tn(b[z])}=r\\cdot 0`),
    ]);
  } else {
    s1 = step("Aus welcher Zeile kannst du den Faktor r bestimmen?", [{ t: "choice", options: rowOpts, answer: [k0], mistakes: rowOpts.map((_, i) => (i === k0 ? null : { option: i, message: `In Zeile ${ROWZ[i]} steht bei a eine 0: Dort kannst du nicht durch a teilen.`, next: "Suche die Zeile, in der a nicht 0 ist.", row: 0, short: "Dort ist a gleich 0." })).filter((m): m is NonNullable<typeof m> => !!m) }], "Nur eine Zeile, in der a nicht 0 ist, liefert r. Welche Zeile hat bei a keine 0?", rowOpts[k0], [
      W("Zeile wählen", "Nur in einer Zeile mit a ≠ 0 ergibt sich r.", `\\text{${ROWZ[k0]}}:\\ ${tn(b[k0])}=r\\cdot ${tp(a[k0])}`),
    ]);
  }
  const s2 = rFirstStep(r, a, b, k0, true, "Bestimme den Faktor r aus der ersten Zeile, in der a nicht 0 ist.");
  let why: string | undefined;
  const z0 = zeroRows[0];
  const wrongTxt = coll ? "nicht kollinear" : "kollinear";
  const right = coll ? "kollinear" : "nicht kollinear";
  let msg: string;
  if (coll) msg = `In der Zeile mit a = 0 gilt ${tn(b[z0])} = ${rTxt(r)} · 0: Das stimmt. Mit r = ${rTxt(r)} passen alle Zeilen.`;
  else if (bad !== undefined && a[bad] === 0) msg = `In Zeile ${ROWZ[bad]} steht ${tn(b[bad])} = r · 0. Das geht für kein r, denn r · 0 ist immer 0.`;
  else msg = `Eine Zeile passt nicht zu r = ${rTxt(r)}: In Zeile ${ROWZ[bad ?? 0]} ergibt r · ${a[bad ?? 0] < 0 ? `(${fm(a[bad ?? 0])})` : fm(a[bad ?? 0])} = ${fm(mulR(a[bad ?? 0], r))}, aber b hat ${fm(b[bad ?? 0])}.`;
  void why;
  const s3 = step("Sind a und b kollinear?", [choiceOf(rng, right, [{ text: wrongTxt, message: msg, next: "Prüfe jede Zeile, auch die mit 0.", short: coll ? "Alle Zeilen passen." : "Eine Zeile passt nicht." }])], "In welchen Zeilen steht bei a eine 0? Prüfe dort, ob auch b 0 ist.", right, [
    ...[0, 1, 2].filter((i) => i !== k0).map((i) => W(`Zeile ${ROWZ[i]}`, a[i] === 0 ? "Hier ist a = 0: b muss ebenfalls 0 sein." : "Faktor mal Komponente von a, dann vergleichen.", a[i] === 0 ? `\\text{${ROWZ[i]}}:\\ ${tn(b[i])}${b[i] === 0 ? "=" : "\\neq "}${rP(r)}\\cdot 0=0${b[i] === 0 ? "\\ \\checkmark" : ""}` : chkRow(r, a, b, i))),
    W("Fazit", coll ? "Alle Zeilen passen: b ist ein Vielfaches von a." : "Eine Zeile passt nicht: b ist kein Vielfaches von a.", coll ? "\\vec{a}\\text{ und }\\vec{b}\\text{ sind kollinear}" : "\\vec{a}\\text{ und }\\vec{b}\\text{ sind nicht kollinear}"),
  ]);
  return { intro: [ab(a, b)], steps: [s1, s2, s3], context: `kol3-${zeros}-${coll ? "ja" : "nein"}` };
}
reg("vek-kollinear", kolLv1, kolLv2, kolLv3);

// ===========================================================================
// 2. lage-parallel-identisch

const nonColl = (rng: Rng, v: V3, rows: number[]): V3 | null => {
  const k = pick(rng, rows);
  const o = [...v] as V3;
  o[k] = cl(o[k] + pick(rng, [-2, -1, 1, 2]));
  return o;
};

function lpLv1(rng: Rng): Draft | null {
  const base = parallel(rng, false, { fs: [[2, 1], [3, 1], [2, 1], [4, 1]], dMax: 3, maxZeros: 0, cap: 12 });
  const g = { p: base.p, u: base.u };
  let v = base.v;
  const par = rng() < 0.7;
  let bad: number | undefined;
  if (!par) { const o = nonColl(rng, v, [1, 2]); if (!o) return null; v = o; bad = v.findIndex((x, i) => x !== cl(base.v[i])); if (isCollinear(g.u, v)) return null; }
  const h = { q: base.q, v };
  const r = base.f;
  if (v.some((x) => Math.abs(x) > 14) || h.q.some((x) => Math.abs(x) > 12)) return null;
  const u = g.u;
  const f1 = mx().t(`${tn(v[0])}=r\\cdot ${tp(u[0])}\\ \\Rightarrow\\ r=`).num(r, misList(r, [mis(cl(1 / r), "Das ist der Kehrwert: Gesucht ist r mit v = r · u, also v geteilt durch u.", "Teile die Komponente von v durch die von u.", 0, "par.kehrwert", { why: `v = r · u heißt r = v : u: Die Komponente von v geteilt durch die von u ergibt ${rTxt(r)}, nicht ${fm(cl(1 / r))}.`, tag: "Kehrwert", rule: "v = r · u nach r umstellen: v durch u teilen.", short: `Richtig: r = ${fm(v[0])} : ${fm(u[0])} = ${rTxt(r)}` }), mis(cl(v[0] - u[0]), "Hier wird geteilt, nicht subtrahiert.", "Teile die Komponente von v durch die von u.", 0, "par.differenz", { why: "r ist der Faktor, mit dem u zu v wird: Er entsteht durch Division, nicht durch Subtraktion.", tag: "Subtrahiert statt geteilt", rule: "v = r · u heißt r = v : u.", short: `Richtig: r = ${fm(v[0])} : ${fm(u[0])} = ${rTxt(r)}` })]), { width: 3 }).done();
  const s1 = {
    ...step("Bestimme den Faktor r aus der ersten Zeile.", [f1], `In Zeile I steht ${tn(v[0])} = r · ${pf(u[0])}. Wie löst du das nach r auf?`, `r = ${rTxt(r)}`, [
      W("Faktor aus Zeile I", "Aus v = r · u folgt in der ersten Zeile r.", `\\vec{v}=r\\cdot\\vec{u}\\ \\Rightarrow\\ \\text{I}:\\ ${tn(v[0])}=r\\cdot ${tp(u[0])}\\ \\Rightarrow\\ r=${rTex(r)}`),
    ]),
    hintRetry: `In Zeile I rechnest du r = ${tn(v[0])} : ${pf(u[0])}. Prüfe deinen Faktor danach in den beiden anderen Zeilen.`,
  };
  const rowS = (i: number) => {
    const val = mulR(u[i], r);
    const f = mx().t(`\\text{${ROWZ[i]}}:\\ ${rP(r)}\\cdot ${tp(u[i])}=`).num(val, misList(val, [mis(cl(r + u[i]), "Hier wird multipliziert, nicht addiert.", "Multipliziere den Faktor mit der Komponente von u.", 0, "par.addiert", { why: "Der Faktor r multipliziert die Komponente; addiert wurde er nur zu ihr.", tag: "Addiert statt multipliziert", rule: "v = r · u: Jede Komponente wird mit r multipliziert.", short: `Richtig: ${rTxt(r)}·${fm(u[i])} = ${fm(val)}` }), ...(Math.abs(v[i] - val) > 1e-9 ? [mis(v[i], "Das ist die Komponente von v. Gefragt ist, was r · u ergibt.", "Rechne r mal die Komponente von u aus und vergleiche dann mit v.", 0, "par.produkt", { why: `Gesucht ist r · u_i = ${fm(val)}; ${fm(v[i])} ist die Komponente von v.`, tag: "v statt Produkt", rule: "Erst r · u ausrechnen, dann mit v vergleichen.", short: `Richtig: ${rTxt(r)}·${fm(u[i])} = ${fm(val)}` })] : [])]), { width: 3 }).done();
    return step(`Prüfe die ${COMP[i]} Zeile: Was ergibt r mal die ${COMP[i]} Komponente von u?`, [f], `Multipliziere r mit der ${COMP[i]}n Komponente von u und vergleiche mit v.`, `${fm(val)}`, [
      W(`Zeile ${ROWZ[i]}`, "Faktor mal Komponente von u, dann mit v vergleichen.", `\\text{${ROWZ[i]}}:\\ ${rP(r)}\\cdot ${tp(u[i])}=${tn(val)}${Math.abs(val - v[i]) < 1e-9 ? `=${tn(v[i])}\\ \\checkmark` : `\\neq ${tn(v[i])}`}`),
    ]);
  };
  const right = par ? "parallel" : "nicht parallel";
  const wrong = par ? "nicht parallel" : "parallel";
  const msg = par ? `Mit r = ${rTxt(r)} ergibt sich in jeder Zeile die Komponente von v: Die Richtungsvektoren sind Vielfache voneinander.` : `Eine Zeile passt nicht zu r = ${rTxt(r)}: In Zeile ${ROWZ[bad ?? 1]} ergibt r · u = ${fm(mulR(u[bad ?? 1], r))}, aber v hat ${fm(v[bad ?? 1])}.`;
  const s4 = step("Sind g und h parallel?", [choiceOf(rng, right, [{ text: wrong, message: msg, next: "Der Faktor muss in allen drei Zeilen passen.", short: par ? "Alle Zeilen passen." : "Eine Zeile passt nicht." }])], `Passt r = ${rTxt(r)} in allen drei Zeilen? Dann sind die Richtungsvektoren Vielfache.`, right, [
    W("Fazit", par ? "Die Richtungsvektoren sind kollinear: g und h sind parallel." : "Die Richtungsvektoren sind nicht kollinear: g und h sind nicht parallel.", par ? "\\vec{v}=" + rTex(r) + "\\cdot\\vec{u}\\ \\Rightarrow\\ g\\parallel h" : "\\vec{v}\\neq r\\cdot\\vec{u}\\ \\Rightarrow\\ g\\not\\parallel h"),
  ]);
  return { intro: [lineG("g", g.p, g.u, "t"), lineG("h", h.q, h.v, "s")], steps: [s1, mergeSteps("Prüfe die zweite und die dritte Zeile: Was ergibt r mal die zweite bzw. dritte Komponente von u?", [rowS(1), rowS(2)], { inline: true, hint: `Multipliziere dein r mit ${fm(u[1])} und mit ${fm(u[2])}. Vergleiche beide Ergebnisse mit v.`, explanation: [1, 2].map((i) => fm(mulR(u[i], r))).join(", ") }), s4], context: par ? "par1-ja" : "par1-nein" };
}

function lpLv2(rng: Rng): Draft | null {
  const same = coin(rng);
  const base = parallel(rng, same, { fs: [[-1, 1], [-2, 1], [-1, 2], [1, 2], [2, 1], [-3, 1], [3, 2]], dMax: 3, maxZeros: 0, cap: 11 });
  const g = { p: base.p, u: base.u }, h = { q: base.q, v: base.v };
  const r = base.f;
  const u = g.u, v = h.v;
  // Prüfzeile (II oder III) für „verschieden“: Abweichung nur in einer Zeile ≥ 1 ist schon durch parallel() garantiert; Zeile I bleibt immer passend
  const t0 = factorOf(u, subV(h.q, g.p));
  if (!same && t0 === null) {
    // t aus Zeile I
  }
  const tI = cl((h.q[0] - g.p[0]) / u[0]);
  if (!Number.isFinite(tI) || Math.abs(tI * 1000 - Math.round(tI * 1000)) > 1e-9) return null;
  if (Math.abs(tI) > 6) return null;
  const f1 = mx().t(`${tn(v[0])}=r\\cdot ${tp(u[0])}\\ \\Rightarrow\\ r=`);
  rField(f1, r, true);
  const s1 = {
    ...step("Bestimme den Faktor r aus der ersten Zeile.", [f1.done()], `In Zeile I steht ${tn(v[0])} = r · ${pf(u[0])}. Wie löst du das nach r auf?`, `r = ${rTxt(r)}`, [
      W("Faktor aus Zeile I", "Aus v = r · u folgt in der ersten Zeile r.", `\\text{I}:\\ ${tn(v[0])}=r\\cdot ${tp(u[0])}\\ \\Rightarrow\\ r=\\frac{${tn(v[0])}}{${tn(u[0])}}=${rTex(r)}`),
      W("Probe", "Der Faktor passt in jeder Zeile: Die Richtungsvektoren sind Vielfache voneinander.", `${rP(r)}\\cdot ${texVec(u)}=${texVec(v)}`),
    ]),
    hintRetry: `In Zeile I rechnest du r = ${tn(v[0])} : ${pf(u[0])}. Prüfe deinen Faktor danach in den beiden anderen Zeilen.`,
  };
  const f2 = mx().t(`\\text{I}:\\ ${affTex(g.p[0], u[0], "t")}=${tn(h.q[0])}\\ \\Rightarrow\\ t=`).num(tI, misList(tI, [mis(cl(h.q[0] - g.p[0]), "Teile noch durch den Faktor vor t.", "Löse die Gleichung nach t.", 0, "par.nicht-geteilt"), mis(-tI, "Prüfe das Vorzeichen beim Umstellen.", "Bringe zuerst den Stützwert auf die andere Seite.", 0, "par.vorzeichen")]), { width: 3 }).done();
  const s2 = {
    ...step("Setze den Stützpunkt von h in g ein. Bestimme t aus der ersten Zeile.", [f2], `In Zeile I steht ${tn(g.p[0])} + ${pf(u[0])} · t = ${tn(h.q[0])}. Wie isolierst du t?`, `t = ${fm(tI)}`, [
      W("Zeile I", "Erste Koordinate von g gleich erste Koordinate des Stützpunkts von h.", `\\text{I}:\\ ${affTex(g.p[0], u[0], "t")}=${tn(h.q[0])}`),
      W("Nach t", "Stützwert abziehen, durch den Faktor vor t teilen.", `t=\\frac{${tn(h.q[0])}-${tp(g.p[0])}}{${tp(u[0])}}=${tn(tI)}`),
    ]),
    hintRetry: `Bringe den Stützwert ${pf(g.p[0])} auf die andere Seite: ${fm(h.q[0])} − ${pf(g.p[0])}.`,
  };
  const rowS = (i: number) => {
    const val = cl(g.p[i] + tI * u[i]);
    const f = mx().t(`\\begin{aligned}\\text{${ROWZ[i]}}:\\ &${affTex(g.p[i], u[i], "t")}\\\\&=${tn(g.p[i])}+${tp(u[i])}\\cdot ${tp(tI)}=`).num(val, misList(val, [mis(cl(h.q[i]), "Das ist die Koordinate des Stützpunkts von h. Gefragt ist, was für t sich bei g ergibt.", "Setze t in die Gleichung von g ein.", 0), mis(cl(g.p[i] + u[i]), "Setze den Wert von t ein, nicht 1.", "Multipliziere u mit dem Wert von t.", 0)]), { width: 3 }).t("\\end{aligned}").done();
    return step(`Setze t in die ${COMP[i]} Zeile von g ein. Was kommt heraus?`, [f], `Rechne ${["x₁", "x₂", "x₃"][i]} von g für diesen Wert von t aus und vergleiche mit dem Stützpunkt von h.`, `${fm(val)}`, [
      W(`Zeile ${ROWZ[i]}`, "t einsetzen und mit der Koordinate des Stützpunkts von h vergleichen.", `\\text{${ROWZ[i]}}:\\ ${tn(g.p[i])}+${tp(u[i])}\\cdot ${tp(tI)}=${tn(val)}${Math.abs(val - h.q[i]) < 1e-9 ? `=${tn(h.q[i])}\\ \\checkmark` : `\\neq ${tn(h.q[i])}`}`),
    ]);
  };
  const right = same ? "identisch (dieselbe Gerade)" : "parallel, aber verschieden";
  const wrong = same ? "parallel, aber verschieden" : "identisch (dieselbe Gerade)";
  const badRow = [1, 2].find((i) => Math.abs(g.p[i] + tI * u[i] - h.q[i]) > 1e-9);
  const msg = same ? "Der Stützpunkt von h erfüllt alle drei Zeilen: Er liegt auf g." : `Der Stützpunkt von h liegt nicht auf g: In Zeile ${ROWZ[badRow ?? 1]} ergibt sich ${fm(g.p[badRow ?? 1] + tI * u[badRow ?? 1])}, nicht ${fm(h.q[badRow ?? 1])}.`;
  const s5 = step("Wie liegen g und h zueinander?", [choiceOf(rng, right, [{ text: wrong, message: msg, next: "Der Stützpunkt muss in allen drei Zeilen passen.", short: same ? "Stützpunkt liegt auf g." : "Stützpunkt liegt nicht auf g." }, { text: "nicht parallel zueinander", message: "Die Richtungsvektoren sind kollinear: Die Geraden sind parallel oder identisch.", next: "Die Punktprobe entscheidet zwischen identisch und verschieden.", short: "Richtungen sind kollinear." }].filter((o) => o.text !== right), 0)], `Liegt der Stützpunkt von h, (${h.q.map(tn).join(" | ")}), auf g? Prüfe dafür alle drei Zeilen.`, right, [
    W("Fazit", same ? "Der Stützpunkt von h liegt auf g und die Richtungen sind kollinear: g und h sind identisch." : "Die Richtungen sind kollinear, aber der Stützpunkt von h liegt nicht auf g: g und h sind parallel und verschieden.", same ? "g=h" : "g\\parallel h,\\ g\\neq h"),
  ]);
  return { intro: [lineG("g", g.p, g.u, "t"), lineG("h", h.q, h.v, "s")], steps: [s1, s2, mergeSteps("Setze t in die zweite und die dritte Zeile von g ein. Was kommt jeweils heraus?", [rowS(1), rowS(2)], { hint: `Setz dein t in Zeile II von g ein: Was ergibt ${tn(g.p[1])} + ${pf(u[1])} · t?`, explanation: [1, 2].map((i) => fm(cl(g.p[i] + tI * u[i]))).join(", ") }), s5], context: same ? "par2-ident" : "par2-versch" };
}

/** Drei Geraden: g, h, i; Lage jedes Paares aus classifyPair */
function lpLv3(rng: Rng): Draft | null {
  const caseId = pick(rng, ["gleich-gleich", "gleich-versch", "versch-gleich", "gleich-schneidet", "gleich-windschief"] as const);
  const base = parallel(rng, true, { fs: [[2, 1], [-1, 1], [-2, 1], [1, 2]], dMax: 3, maxZeros: 2, minZeros: 1, cap: 10 });
  const g = { p: base.p, u: base.u };
  const u = g.u;
  const onG = (t: number, f: number) => ({ q: lineAt(g.p, u, t), v: mulV(u, f) as V3 });
  const h = onG(pick(rng, [-2, -1, 1, 2]), pick(rng, [2, -1, 3, -2]));
  let i: { q: V3; v: V3 };
  const shiftOff = (): V3 => retry(() => { const e = randV(rng, -3, 3); return isZeroV(e) || isCollinear(e, u) ? null : e; });
  const pi = lineAt(g.p, u, pick(rng, [-3, 3, 4]));
  if (caseId === "gleich-gleich") i = { q: pi, v: mulV(u, pick(rng, [-1, 2, 3])) as V3 };
  else if (caseId === "gleich-versch" || caseId === "versch-gleich") i = { q: addV(pi, shiftOff()), v: mulV(u, pick(rng, [-1, 2, 3])) as V3 };
  else {
    const w = retry(() => { const d = randDir(rng, 3, { maxZeros: 1 }); return isZeroV(d) || isCollinear(d, u) ? null : d; });
    const base2 = { q: lineAt(g.p, u, pick(rng, [-1, 1, 2])), v: w };
    if (caseId === "gleich-schneidet") i = base2;
    else { const q = [...base2.q] as V3; const k = randInt(rng, 0, 2); q[k] = cl(q[k] + pick(rng, [-2, -1, 1, 2])); i = { q, v: w }; }
  }
  // Fall „versch-gleich“: h verschieden zu g, i gleich g
  let hh = h;
  let ii = i;
  if (caseId === "versch-gleich") { hh = { q: addV(h.q, shiftOff()), v: h.v }; ii = { q: pi, v: mulV(u, pick(rng, [-1, 2, 3])) as V3 }; }
  const kGH = kindOf({ p: g.p, u: g.u, q: hh.q, v: hh.v });
  const kGI = kindOf({ p: g.p, u: g.u, q: ii.q, v: ii.v });
  const kHI = kindOf({ p: hh.q, u: hh.v, q: ii.q, v: ii.v });
  const exp: Record<typeof caseId, [string, string, string]> = {
    "gleich-gleich": ["identisch", "identisch", "identisch"],
    "gleich-versch": ["identisch", "parallel", "parallel"],
    "versch-gleich": ["parallel", "identisch", "parallel"],
    "gleich-schneidet": ["identisch", "schneidend", "schneidend"],
    "gleich-windschief": ["identisch", "windschief", "windschief"],
  };
  if ([kGH, kGI, kHI].join() !== exp[caseId].join()) return null;
  if ([hh.q, hh.v, ii.q, ii.v].some((w) => w.some((x) => Math.abs(x) > 12))) return null;
  const lines: Content[] = [lineG("g", g.p, g.u, "t"), lineG("h", hh.q, hh.v, "s"), lineG("i", ii.q, ii.v, "k")];
  const mk = (a: string, b: string, kind: ReturnType<typeof kindOf>, hintTxt: string, explain: string) => {
    const wrong = lageChoice(rng, kind, { names: [a, b] });
    return step(`Wie liegen ${a} und ${b} zueinander?`, [wrong], hintTxt, LAGE_TXT[kind], [W(`${a} und ${b}`, explain, lageFormula(a, b, kind))]);
  };
  const s1 = mk("g", "h", kGH, "Gibt es einen Faktor r mit v = r · u für alle 3 Komponenten? Erst danach zählt der Stützpunkt.", kGH === "identisch" ? "Richtungsvektoren kollinear und Stützpunkt auf g: dieselbe Gerade." : "Richtungsvektoren kollinear, Stützpunkt nicht auf g: parallel und verschieden.");
  const s2 = mk("g", "i", kGI, "Sind die Richtungsvektoren in allen 3 Komponenten Vielfache? Dann entscheidet die Punktprobe.", kGI === "identisch" ? "Richtungsvektoren kollinear und Stützpunkt auf g: dieselbe Gerade." : kGI === "parallel" ? "Richtungsvektoren kollinear, Stützpunkt nicht auf g: parallel und verschieden." : kGI === "schneidend" ? "Richtungsvektoren nicht kollinear, das LGS hat eine Lösung." : "Richtungsvektoren nicht kollinear, das LGS hat keine Lösung.");
  // Schritt 3: h und i – ohne neue Rechnung aus den ersten beiden
  const s3 = step("Wie liegen h und i zueinander? Du brauchst keine neue Rechnung.", [lageChoice(rng, kHI, { names: ["h", "i"] })], "Ist g dieselbe Gerade wie h oder wie i? Dann überträgt sich deren Lage auf das andere Paar.", LAGE_TXT[kHI], [
    W("Schluss", kGH === "identisch" ? "g und h sind dieselbe Gerade: h liegt zu i wie g zu i." : "g und i sind dieselbe Gerade: i liegt zu h wie g zu h.", `${kGH === "identisch" ? "g=h" : "g=i"}\\ \\Rightarrow\\ h\\text{ und }i\\text{ liegen wie }${kGH === "identisch" ? "g\\text{ und }i" : "g\\text{ und }h"}`),
  ]);
  return { intro: lines, steps: [s1, s2, s3], context: `par3-${caseId}` };
}
reg("lage-parallel-identisch", lpLv1, lpLv2, lpLv3);

// ===========================================================================
// 3. lage-parallele-angeben (offene Antworten werden geprüft)

/** Gleichung name: x = ☐ + par·☐ mit Gruppe „dieselbe Gerade wie of“ (jede gleichwertige Gleichung zählt); muster = Musterlösung */
function lineSame(name: string, par: string, of: { p: V3; u: V3 }, muster: { p: V3; u: V3 }, rest?: { pWrongs?: Wrong[]; uWrongs?: Wrong[] }): Content {
  const f = mx().t(`${name}\\colon\\ \\vec{x}=`);
  const i0 = f.slots.length;
  f.col(muster.p, { wrongs: rest?.pWrongs, width: 3, name: "Stützvektor" });
  f.t(`+${par}\\cdot `);
  const i1 = f.slots.length;
  f.col(muster.u, { wrongs: rest?.uWrongs, width: 3, name: "Richtungsvektor" });
  const out = f.done("left");
  out.groups = [...(out.groups ?? []), { kind: "line", p: [i0, i0 + 1, i0 + 2], u: [i1, i1 + 1, i1 + 2], of: { p: [...of.p], u: [...of.u] } }];
  return out;
}
const ptTex = (name: string, p: readonly (number | string)[]) => `${name}\\left(${p.map((x) => (typeof x === "number" ? tn(x) : x)).join("\\,|\\,")}\\right)`;

function lpaLv1(rng: Rng): Draft | null {
  const g = { p: randV(rng, -3, 5), u: randDir(rng, 3, { maxZeros: 1 }) };
  if (coin(rng)) {
  const muster = { p: [0, 0, 0] as V3, u: g.u };
  const f = lineSame("h", "s", { p: [0, 0, 0], u: g.u }, muster, { pWrongs: [{ v: g.p, message: "Das ist der Stützvektor von g. Die Gerade h soll durch den Ursprung gehen." }] });
  const s = step("Gib eine Gleichung der Geraden h an, die zu g parallel ist und durch den Ursprung O geht.", [lineG("g", g.p, g.u, "t"), f], "h geht durch O(0 | 0 | 0). Welcher Stützvektor gehört dazu, und welche Richtung hat g?", `h: x = ${colTxt([0, 0, 0])} + s · ${colTxt(g.u)}`, [
    W("Stützvektor", "Der Ursprung O hat den Ortsvektor o.", `\\vec{p}_{h}=\\overrightarrow{OO}=${texVec([0, 0, 0])}`),
    W("Gleichung", "Richtungsvektor von g übernehmen.", `h\\colon\\ \\vec{x}=s\\cdot ${texVec(g.u)}`),
  ]);
    return { intro: [], steps: [s], context: "pa1-ursprung" };
  }
  const Q = retry(() => { const q = randV(rng, -3, 6); return !isCollinear(subV(q, g.p), g.u) ? q : null; });
  const muster = { p: Q, u: g.u };
  const f = lineSame("h", "s", muster, muster, { pWrongs: [{ v: g.p, message: "Das ist der Stützvektor von g. Die Gerade h soll durch den Punkt Q gehen." }] });
  const s = step("Gib eine Gleichung der Geraden h an, die zu g parallel ist und durch den Punkt Q geht.", [lineG("g", g.p, g.u, "t"), mt(ptTex("Q", Q)), f], `h geht durch Q(${Q.map(tn).join(" | ")}). Was folgt daraus für den Stützvektor und die Richtung?`, `h: x = ${colTxt(Q)} + s · ${colTxt(g.u)}`, [
    W("Richtungsvektor", "Parallele Geraden haben kollineare Richtungsvektoren: Der von g passt.", `\\vec{u}_{h}=${texVec(g.u)}`),
    W("Stützvektor", "h geht durch Q: Der Ortsvektor von Q ist ein Stützvektor.", `\\vec{p}_{h}=\\overrightarrow{OQ}=${texVec(Q)}`),
    W("Gleichung", "Beides einsetzen.", `h\\colon\\ \\vec{x}=${texVec(Q)}+s\\cdot ${texVec(g.u)}`),
  ]);
  return { intro: [], steps: [s], context: "pa1" };
}

function lpaLv2(rng: Rng): Draft | null {
  if (coin(rng)) {
    // B liegt auf einer Koordinatenachse, AB ∥ g
    const k = pick(rng, [0, 1, 2]);
    const u = retry(() => { const d = randDir(rng, 3, { maxZeros: 1 }); return [0, 1, 2].filter((i) => i !== k).every((i) => d[i] !== 0) ? d : null; });
    const r = pick(rng, [-2, -1, 1, 2, 3]);
    const b = pick(rng, [-4, -3, -2, 2, 3, 4, 5]);
    const A = [0, 1, 2].map((i) => (i === k ? cl(b - r * u[i]) : cl(-r * u[i]))) as V3;
    if (A.some((x) => Math.abs(x) > 10) || A[k] === 0) return null;
    const B = [0, 1, 2].map((i) => (i === k ? b : 0)) as V3;
    const AB = subV(B, A);
    if (!isCollinear(AB, u)) return null;
    const bTerm = A[k] > 0 ? `b-${A[k]}` : `b+${-A[k]}`;
    const bTermTex = A[k] > 0 ? `b-${A[k]}` : `b+${-A[k]}`;
    const Btex = ptTex("B", [0, 1, 2].map((i) => (i === k ? "b" : 0)));
    const intro: Content[] = [mt(`\\begin{aligned}&${ptTex("A", A)},\\ ${Btex}\\\\&\\vec{u}=${texVec(u)}\\end{aligned}`)];
    // S1: Verbindungsvektor mit einem Term-Feld
    const f1 = mx().t("\\overrightarrow{AB}=\\begin{pmatrix}");
    for (let i = 0; i < 3; i++) {
      if (i) f1.t("\\\\");
      if (i === k) { const i0 = f1.slots.length; f1.slots.push(tgap(bTerm, ["b"], [{ term: A[k] > 0 ? `${A[k]}-b` : `-${-A[k]}-b`, message: "Spitze minus Fuß: B minus A, nicht A minus B." }, { term: A[k] > 0 ? `b+${A[k]}` : `b-${-A[k]}`, message: "Das Vorzeichen stimmt nicht: Von b wird die Koordinate von A abgezogen." }])); f1.tex += `\\slot{${i0}}`; }
      else f1.num(AB[i], misList(AB[i], [mis(A[i], "Das ist die Koordinate von A. Der Verbindungsvektor ist Spitze minus Fuß: B minus A.", "Rechne 0 minus die Koordinate von A.", 0, "pa.nur-A"), mis(-AB[i], "Spitze minus Fuß: B minus A, nicht A minus B.", "Rechne B minus A.", 0, "pa.gegenvektor")]), { width: 3 });
    }
    f1.t("\\end{pmatrix}");
    const comp = (i: number) => `${i === k ? "b" : "0"}-${tp(A[i])}`;
    const s1 = step(`Bestimme den Verbindungsvektor AB. Die Koordinate mit b schreibst du als Term.`, [f1.done()], `In der Zeile mit b steht b − ${pf(A[k])}. Was rechnest du in den Zeilen ohne b?`, `(${AB.map((x, i) => (i === k ? bTerm : fm(x))).join(" | ")})ᵀ`, [
      W("Verbindungsvektor", "Spitze minus Fuß, Zeile für Zeile.", `\\overrightarrow{AB}=\\vec{b}-\\vec{a}=\\begin{pmatrix}${[0, 1, 2].map(comp).join("\\\\")}\\end{pmatrix}=\\begin{pmatrix}${[0, 1, 2].map((i) => (i === k ? bTermTex : tn(AB[i]))).join("\\\\")}\\end{pmatrix}`),
    ]);
    const j = [0, 1, 2].find((i) => i !== k)!;
    const f2 = mx().t(`\\begin{aligned}&\\overrightarrow{AB}=r\\cdot\\vec{u}\\\\&\\Rightarrow\\ \\text{${ROWZ[j]}}:\\ ${tn(AB[j])}=r\\cdot ${tp(u[j])}\\ \\Rightarrow\\ r=`).num(r, misList(r, [mis(cl(1 / r), "Das ist der Kehrwert: Gesucht ist r mit AB = r · u.", "Teile die Komponente von AB durch die von u.", 0, "pa.kehrwert"), mis(-r, "Prüfe das Vorzeichen: AB geteilt durch u.", "Teile die Komponente von AB durch die von u.", 0, "pa.vorzeichen")]), { width: 3 }).t("\\end{aligned}").done();
    const s2 = {
      ...step("Bestimme den Faktor r mit AB = r · u. Nimm eine Zeile ohne b.", [f2], "In welcher der 3 Zeilen von AB steht kein b? Nur diese Zeile liefert r.", `r = ${rTxt(r)}`, [
        W(`Zeile ${ROWZ[j]}`, "Eine Zeile ohne b liefert r.", `\\text{${ROWZ[j]}}:\\ ${tn(AB[j])}=r\\cdot ${tp(u[j])}\\ \\Rightarrow\\ r=\\frac{${tn(AB[j])}}{${tp(u[j])}}=${tn(r)}`),
      ]),
      hintRetry: `In Zeile ${ROWZ[j]} rechnest du r = ${tn(AB[j])} : ${pf(u[j])}. Setz deinen Faktor danach in die Zeile mit b ein.`,
    };
    const rhs = mulR(u[k], r);
    const f3 = mx().t(`\\begin{aligned}&\\text{${ROWZ[k]}}:\\ ${bTermTex}=${rP(r)}\\cdot ${tp(u[k])}=${tn(rhs)}\\\\&\\Rightarrow\\ b=`).num(b, misList(b, [mis(rhs, `Das ist r · u in dieser Zeile, also b ${A[k] > 0 ? "−" : "+"} ${fm(Math.abs(A[k]))}. Löse noch nach b auf.`, "Bringe die Koordinate von A auf die andere Seite.", 0, "pa.nicht-aufgeloest"), mis(cl(-rhs - A[k]), "Prüfe die Vorzeichen beim Auflösen.", "Bringe die Koordinate von A auf die andere Seite.", 0, "pa.vorzeichen2"), mis(cl(rhs - A[k]), "Die Koordinate von A wird auf die andere Seite gebracht: Dabei wechselt das Vorzeichen.", "Beachte das Vorzeichen.", 0, "pa.vorzeichen3")]), { width: 3 }).t("\\end{aligned}").done();
    const s3 = {
      ...step(`Bestimme b aus der ${COMP[k]}n Zeile.`, [f3], `In der Zeile mit b steht b − ${pf(A[k])} = r · ${pf(u[k])}. Wie bekommst du b allein?`, `b = ${fm(b)}`, [
        W(`Zeile ${ROWZ[k]}`, "In dieser Zeile steht b.", `\\text{${ROWZ[k]}}:\\ ${bTermTex}=${rP(r)}\\cdot ${tp(u[k])}=${tn(rhs)}`),
        W("Nach b auflösen", "Koordinate von A auf die andere Seite bringen.", `b=${tn(rhs)}${A[k] > 0 ? "+" : "-"}${tn(Math.abs(A[k]))}=${tn(b)}`),
      ]),
      hintRetry: `Rechne zuerst ${rTxt(r)} · ${pf(u[k])} = ${tn(rhs)}. Bringe dann ${pf(A[k])} auf die andere Seite.`,
    };
    return { intro, steps: [s1, s2, s3], context: `pa2-achse${k}` };
  }
  // B liegt in einer Koordinatenebene (eine Koordinate 0), AB ∥ g: zwei Unbekannte b und c
  const k = pick(rng, [0, 1, 2]);
  const [i, j] = [0, 1, 2].filter((x) => x !== k);
  const u = retry(() => { const d = randDir(rng, 3, { maxZeros: 1 }); return d[k] !== 0 && (d[i] !== 0 || d[j] !== 0) ? d : null; });
  const r = pick(rng, [-2, -1, 1, 2, 3]);
  const A: V3 = [0, 0, 0];
  A[k] = cl(-r * u[k]);
  A[i] = randInt(rng, -4, 5);
  A[j] = randInt(rng, -4, 5);
  const B: V3 = [0, 0, 0];
  B[i] = cl(A[i] + r * u[i]);
  B[j] = cl(A[j] + r * u[j]);
  if ([...A, ...B].some((x) => Math.abs(x) > 12)) return null;
  const AB = subV(B, A) as V3;
  if (!isCollinear(AB, u)) return null;
  const sym: (string | number)[] = [0, 0, 0];
  sym[i] = "b"; sym[j] = "c";
  const intro: Content[] = [mt(`\\begin{aligned}&${ptTex("A", A)},\\ ${ptTex("B", sym)}\\\\&\\vec{u}=${texVec(u)}\\end{aligned}`)];
  const termOf = (a0: number, nmv: string) => (a0 > 0 ? `${nmv}-${a0}` : a0 < 0 ? `${nmv}+${-a0}` : nmv);
  const f1 = mx().t("\\overrightarrow{AB}=\\begin{pmatrix}");
  for (let x = 0; x < 3; x++) {
    if (x) f1.t("\\\\");
    if (x === k) f1.num(AB[k], misList(AB[k], [mis(A[k], "Das ist die Koordinate von A. Der Verbindungsvektor ist Spitze minus Fuß: B minus A.", "Rechne 0 minus die Koordinate von A.", 0, "pa.nur-A")]), { width: 3 });
    else { const nmv = x === i ? "b" : "c"; const i0 = f1.slots.length; f1.slots.push(tgap(termOf(A[x], nmv), [nmv], [{ term: `${-A[x]}-${nmv}`, message: "Spitze minus Fuß: B minus A, nicht A minus B." }])); f1.tex += `\\slot{${i0}}`; }
  }
  f1.t("\\end{pmatrix}");
  const s1 = step("Bestimme den Verbindungsvektor AB. Die Koordinaten mit b und c schreibst du als Terme.", [f1.done()], `Rechne A(${A.map(tn).join(" | ")}) von B ab. In welchen Zeilen bleibt b oder c stehen?`, `(${[0, 1, 2].map((x) => (x === k ? fm(AB[k]) : termOf(A[x], x === i ? "b" : "c"))).join(" | ")})ᵀ`, [
    W("Verbindungsvektor", "Spitze minus Fuß, Zeile für Zeile.", `\\overrightarrow{AB}=\\vec{b}-\\vec{a}=\\begin{pmatrix}${[0, 1, 2].map((x) => `${x === k ? "0" : x === i ? "b" : "c"}-${tp(A[x])}`).join("\\\\")}\\end{pmatrix}=\\begin{pmatrix}${[0, 1, 2].map((x) => (x === k ? tn(AB[k]) : termOf(A[x], x === i ? "b" : "c"))).join("\\\\")}\\end{pmatrix}`),
  ]);
  const f2 = mx().t(`\\begin{aligned}&\\overrightarrow{AB}=r\\cdot\\vec{u}\\\\&\\Rightarrow\\ \\text{${ROWZ[k]}}:\\ ${tn(AB[k])}=r\\cdot ${tp(u[k])}\\ \\Rightarrow\\ r=`).num(r, misList(r, [mis(cl(1 / r), "Das ist der Kehrwert: Gesucht ist r mit AB = r · u.", "Teile die Komponente von AB durch die von u.", 0, "pa.kehrwert"), mis(-r, "Prüfe das Vorzeichen: AB geteilt durch u.", "Teile die Komponente von AB durch die von u.", 0, "pa.vorzeichen")]), { width: 3 }).t("\\end{aligned}").done();
  const s2 = step("Bestimme den Faktor r mit AB = r · u. Nimm die Zeile, in der keine Unbekannte steht.", [f2], "Welche der 3 Zeilen enthält weder b noch c? Sie liefert r.", `r = ${fm(r)}`, [
    W(`Zeile ${ROWZ[k]}`, "Die Zeile ohne Unbekannte liefert r.", `\\text{${ROWZ[k]}}:\\ ${tn(AB[k])}=r\\cdot ${tp(u[k])}\\ \\Rightarrow\\ r=\\frac{${tn(AB[k])}}{${tp(u[k])}}=${tn(r)}`),
  ]);
  const rb = cl(r * u[i]), rc = cl(r * u[j]);
  const f3 = mx().t(`\\begin{aligned}&\\text{${ROWZ[i]}}:\\ ${termOf(A[i], "b")}=${rP(r)}\\cdot ${tp(u[i])}=${tn(rb)}\\\\&\\Rightarrow\\ b=`).num(B[i], misList(B[i], [mis(rb, "Das ist r · u in dieser Zeile, also b minus die Koordinate von A. Löse noch nach b auf.", "Bringe die Koordinate von A auf die andere Seite.", 0, "pa.nicht-aufgeloest"), mis(cl(rb - A[i]), "Beim Auflösen wechselt das Vorzeichen der Koordinate von A.", "Beachte das Vorzeichen.", 0, "pa.vz")]), { width: 3 })
    .t(`\\\\&\\text{${ROWZ[j]}}:\\ ${termOf(A[j], "c")}=${rP(r)}\\cdot ${tp(u[j])}=${tn(rc)}\\\\&\\Rightarrow\\ c=`).num(B[j], misList(B[j], [mis(rc, "Das ist r · u in dieser Zeile, also c minus die Koordinate von A. Löse noch nach c auf.", "Bringe die Koordinate von A auf die andere Seite.", 0, "pa.nicht-aufgeloest2"), mis(cl(rc - A[j]), "Beim Auflösen wechselt das Vorzeichen der Koordinate von A.", "Beachte das Vorzeichen.", 0, "pa.vz2")]), { width: 3 }).t("\\end{aligned}").done();
  const s3 = step("Bestimme b und c mit dem Wert von r.", [f3], `In den Zeilen mit b und c steht b − ${pf(A[i])} und c − ${pf(A[j])}. Wie löst du nach b und c auf?`, `b = ${fm(B[i])}, c = ${fm(B[j])}`, [
    W(`Zeile ${ROWZ[i]}`, "In dieser Zeile steht b.", `\\text{${ROWZ[i]}}:\\ ${termOf(A[i], "b")}=${tn(rb)}\\ \\Rightarrow\\ b=${tn(B[i])}`),
    W(`Zeile ${ROWZ[j]}`, "In dieser Zeile steht c.", `\\text{${ROWZ[j]}}:\\ ${termOf(A[j], "c")}=${tn(rc)}\\ \\Rightarrow\\ c=${tn(B[j])}`),
  ]);
  return { intro, steps: [s1, s2, s3], context: `pa2-ebene${k}` };
}

function lpaLv3(rng: Rng): Draft | null {
  const base = parallel(rng, false, { fs: [[2, 1], [3, 1], [-1, 1], [-2, 1], [1, 2], [2, 1]], dMax: 3, maxZeros: 1, cap: 11 });
  const g = { p: base.p, u: base.u }, h = { q: base.q, v: base.v };
  if (g.p.some((x, i) => (x + h.q[i]) % 2 !== 0)) return null;
  const r = base.f;
  const M = g.p.map((x, i) => (x + h.q[i]) / 2) as V3;
  const f1 = mx().t(`\\vec{v}=r\\cdot\\vec{u}:\\quad r=`);
  rField(f1, r, true);
  const k0 = g.u.findIndex((x) => x !== 0);
  const s1 = {
    ...step("Bestimme den Faktor r mit v = r · u.", [f1.done()], `In Zeile ${ROWZ[k0]} steht ${tn(h.v[k0])} = r · ${pf(g.u[k0])}. Wie bekommst du r?`, `r = ${rTxt(r)}`, [
      W("Faktor", "Aus einer Zeile mit u ≠ 0.", `\\text{${ROWZ[k0]}}:\\ ${tn(h.v[k0])}=r\\cdot ${tp(g.u[k0])}\\ \\Rightarrow\\ r=${rTex(r)}`),
    ]),
    hintRetry: `In Zeile ${ROWZ[k0]} rechnest du r = ${tn(h.v[k0])} : ${pf(g.u[k0])}. Prüfe deinen Faktor danach in den anderen Zeilen.`,
  };
  const mw = (v: readonly number[]) => ({ v, message: "" });
  void mw;
  const sum = addV(g.p, h.q);
  const s2 = {
    ...step("Berechne den Mittelpunkt M der beiden Stützpunkte von g und h.", [ptInput(M, { name: "M", wrongs: [
      { v: addV(g.p, h.q), message: "Du hast die Stützpunkte nur addiert. Für den Mittelpunkt wird die Summe halbiert." },
      { v: addV(g.u, h.v).map((x) => x / 2), message: "Das ist die Mitte der Richtungsvektoren. Gesucht ist die Mitte der beiden Stützpunkte." },
    ] })], `Addiere die beiden Stützpunkte zeilenweise und teile durch 2. Was ergibt das für M?`, `M(${M.map(fm).join(" | ")})`, [
      W("Mittelpunkt", "Die Hälfte der Summe der beiden Stützvektoren.", `\\vec{m}=\\frac{1}{2}\\cdot\\left(${texVec(g.p)}+${texVec(h.q)}\\right)=\\frac{1}{2}\\cdot ${texVec(addV(g.p, h.q))}=${texVec(M)}`),
    ]),
    ...(sum.every((x) => x !== 0) && [...g.p, ...h.q, ...sum].every((x) => !M.some((m) => cl(m) === cl(x))) ? { hintRetry: `Addiere zuerst die Stützpunkte: (${g.p.map(fm).join(" | ")}) + (${h.q.map(fm).join(" | ")}) = (${sum.map(fm).join(" | ")}). Halbiere dann jede Zahl.` } : {}),
  };
  const f3 = lineSame("m", "k", { p: M, u: g.u }, { p: M, u: g.u }, { pWrongs: [{ v: g.p, message: "Das ist der Stützvektor von g. Die Mittelparallele geht durch den Mittelpunkt M." }, { v: h.q, message: "Das ist der Stützvektor von h. Die Mittelparallele geht durch den Mittelpunkt M." }] });
  const s3 = step("Gib eine Gleichung der Mittelparallelen m an. Sie verläuft parallel zu g und h und hat von beiden denselben Abstand.", [f3], `m geht durch M und ist parallel zu g. Welche Richtung übernimmst du dafür?`, `m: x = ${colTxt(M)} + k · ${colTxt(g.u)}`, [
    W("Gleichung", "Stützvektor m, Richtungsvektor wie g.", `m\\colon\\ \\vec{x}=${texVec(M)}+k\\cdot ${texVec(g.u)}`),
  ]);
  return { intro: [lineG("g", g.p, g.u, "t"), lineG("h", h.q, h.v, "s")], steps: [s1, s2, s3], context: "pa3-mitte" };
}
reg("lage-parallele-angeben", lpaLv1, lpaLv2, lpaLv3);
void yesNo; void pairG; void vecInput; void dotV; void randInt; void fracSlot; void rFrac; void ROWN; void N; void LAGE_TXT; void addV;
