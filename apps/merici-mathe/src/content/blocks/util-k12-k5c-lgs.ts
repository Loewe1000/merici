// Jahrgang 12/13 · Kapitel 5.6 (Datei k12-k5c): lage-entscheidungsbaum, lage-lgs-aufstellen, lage-schnittpunkt, lage-windschief.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.6. Rechnung exakt (Parameter als Brüche, Zeilen ganzzahlig).

import type { BlockDef, Content, Rng, WorkedLine } from "../types";
import {
  N, addV, cl, coin, fm, mt, mulV, mx, pick, randInt, shuffle, step, tn, tp, texVec, ptInput, text, type V3, type Wrong,
} from "./util-k12-k5";
import { gcd } from "./util-f7-k3b";
import { keyLike } from "@schule/luecken/src/content/helpers";
import { pairFig, pairTidy } from "./util-k12-k5r3d";
import { Wfig } from "./util-k12-k5s";
import {
  W, ROWN, mergeSteps, regIn, rTex, rP, mulR, rTxt, rFrac, lineG, pairG, kindOf, cross, skewFrom, parallel, affTex, lin2Tex, lgsRows, lgsG, mis, misList, yesNo, twoFixed, lageChoice, LAGE_TXT, lageFormula, fracSlot, permPair, rowEqTex, equate, type Pair, type Cross, type Row, type Draft, type PairKind,
} from "./util-k12-k5c";

export const lgsBlocks: BlockDef[] = [];
const reg = regIn(lgsBlocks);
const ORD = ["ersten", "zweiten", "dritten"];
const ORN = ["erste", "zweite", "dritte"];
type Names = [string, string];

const aligned = (rows: string[]): string => `\\begin{aligned}${rows.map((r) => `&${r}`).join("\\\\")}\\end{aligned}`;
/** Zahl im Text, Negatives in Klammern */
const pf = (x: number): string => (x < 0 ? `(${fm(x)})` : fm(x));
/** Quotient num/den = val: ohne Bruch, wenn der Nenner 1 ist */
const quot = (num: number, den: number, val: number): string => (den === 1 ? rTex(val) : `\\frac{${tn(num)}}{${tp(den)}}=${rTex(val)}`);
const rowT = (i: number, row: Row, nm: Names): string => `\\text{${ROWN[i]}}:\\ ${lin2Tex(row.a, row.b, nm[0], nm[1])}=${tn(row.c)}`;

/** Lösungsweg: r und s aus den Zeilen iA und iB (Elimination bzw. direkt), Probe in der dritten Zeile */
function solveW(rows: Row[], iA: number, iB: number, r: number, s: number, nm: Names): WorkedLine[] {
  const A = rows[iA], B = rows[iB];
  const [rn, sn] = nm;
  const out: WorkedLine[] = [];
  out.push(W("Zwei Zeilen wählen", `Die Zeilen ${ROWN[iA]} und ${ROWN[iB]} liefern ${rn} und ${sn}; die dritte Zeile prüft das Ergebnis.`, aligned([rowT(iA, A, nm), rowT(iB, B, nm)])));
  let sLine: string;
  if (A.a === 0 || B.a === 0) {
    const R = A.a === 0 ? A : B, iR = A.a === 0 ? iA : iB;
    sLine = `\\text{${ROWN[iR]}}:\\ ${lin2Tex(0, R.b, rn, sn)}=${tn(R.c)}\\ \\Rightarrow\\ ${sn}=${quot(R.c, R.b, s)}`;
    out.push(W(`${sn} berechnen`, `In Zeile ${ROWN[iR]} fällt ${rn} weg.`, sLine));
  } else {
    const g = gcd(Math.abs(A.a), Math.abs(B.a));
    let mA = B.a / g, mB = A.a / g;
    if (mA < 0 && mB < 0) { mA = -mA; mB = -mB; }
    const D = cl(mA * A.b - mB * B.b), E = cl(mA * A.c - mB * B.c);
    const mt1 = (m: number, x: string): string => (m === 1 ? x : `${tp(m)}\\cdot ${x}`);
    const op = mB < 0 ? "+" : "-";
    const mBa = Math.abs(mB);
    const rowW = (i: number, m: number) => (m === 1 ? `Zeile ${ROWN[i]}` : `${fm(m)} mal Zeile ${ROWN[i]}`);
    const word = `${rowW(iA, mA)} ${mB < 0 ? "plus" : "minus"} ${rowW(iB, mBa)}`;
    out.push(W(`${rn} eliminieren`, `${word}.`, aligned([
      `${mt1(mA, `\\left(\\text{${ROWN[iA]}}\\right)`)}${op}${mt1(mBa, `\\left(\\text{${ROWN[iB]}}\\right)`)}\\colon`,
      `\\left(${mt1(mA, tp(A.b))}${op}${mt1(mBa, tp(B.b))}\\right)${sn}`,
      `=${mt1(mA, tp(A.c))}${op}${mt1(mBa, tp(B.c))}`,
      `${D === 1 ? "" : D === -1 ? "-" : tn(D)}${sn}=${tn(E)}`,
    ])));
    out.push(W(`${sn} berechnen`, "Durch den Faktor vor dem Parameter teilen.", `${sn}=${quot(E, D, s)}`));
  }
  const R2 = A.a !== 0 ? A : B, i2 = A.a !== 0 ? iA : iB;
  const sub = cl(R2.c - R2.b * s);
  out.push(W(`${rn} berechnen`, `${sn} in Zeile ${ROWN[i2]} einsetzen.`, `\\text{${ROWN[i2]}}:\\ ${R2.a === 1 ? "" : R2.a === -1 ? "-" : tn(R2.a)}${rn}${R2.b === 0 ? "" : `${R2.b < 0 ? "-" : "+"}${Math.abs(R2.b) === 1 ? "" : tn(Math.abs(R2.b)) + "\\cdot "}${rP(s)}`}=${tn(R2.c)}\\ \\Rightarrow\\ ${rn}=${R2.a === 1 ? "" : `\\frac{${tn(sub)}}{${tp(R2.a)}}=`}${rTex(r)}`));
  return out;
}
/** zwei Zeilen iA, iB lösbar (Determinante ≠ 0) */
const det2 = (rows: Row[], i: number, j: number): number => cl(rows[i].a * rows[j].b - rows[j].a * rows[i].b);
/** welche Zeile prüft: k, sodass die beiden anderen eindeutig lösbar sind */
function checkRowOf(rng: Rng, rows: Row[], fixed?: number): { iA: number; iB: number; iC: number } | null {
  const ks = (fixed !== undefined ? [fixed] : shuffle(rng, [0, 1, 2]));
  for (const k of ks) { const [i, j] = [0, 1, 2].filter((x) => x !== k); if (det2(rows, i, j) !== 0) return { iA: i, iB: j, iC: k }; }
  return null;
}

// ===========================================================================
// 1. lage-lgs-aufstellen

const PARNAMES: Names[] = [["r", "s"], ["s", "t"], ["t", "r"]];
function posVec(rng: Rng, lo: number, hi: number): V3 { return [randInt(rng, lo, hi), randInt(rng, lo, hi), randInt(rng, lo, hi)]; }

function lgsLv1(rng: Rng): Draft | null {
  const a: Pair = { p: posVec(rng, 0, 5), u: posVec(rng, 1, 3), q: posVec(rng, 0, 6), v: posVec(rng, 1, 3) };
  return lgsRowsTask(a, ["r", "s"], false, "lgs1");
}
function lgsLv2(rng: Rng): Draft | null {
  const c = cross(rng, { range: 3, dMax: 3, maxZeros: 1, cap: 8 });
  if (c.u.every((x) => x > 0) && c.v.every((x) => x > 0)) return null;
  return lgsRowsTask(c, ["r", "s"], true, "lgs2");
}
function lgsRowsTask(a: Pair, nm: Names, signed: boolean, ctx: string): Draft {
  const [rn, sn] = nm;
  const lo = signed ? "\\left(" : "", hi = signed ? "\\right)" : "";
  const swapP = "Stützvektor und Richtungsvektor sind vertauscht: Zuerst steht die Zahl ohne Parameter, dann die Zahl vor dem Parameter.";
  const swapU = "Stützvektor und Richtungsvektor sind vertauscht: Vor dem Parameter steht die Zahl aus dem Richtungsvektor.";
  const nextP = "Die Zahl des Stützvektors steht vorn.";
  const nextU = "Der Faktor vor dem Parameter ist die Komponente des Richtungsvektors.";
  const steps = [0, 1, 2].map((i) => {
    const f = mx().t(`\\begin{aligned}\\text{${ROWN[i]}}:\\ &`);
    const okRow = `Richtig: ${fm(a.p[i])} + ${pf(a.u[i])}·${rn} = ${fm(a.q[i])} + ${pf(a.v[i])}·${sn}`;
    f.num(a.p[i], misList(a.p[i], [mis(a.u[i], swapP, nextP, 0, "lgs.vertauscht", { why: `In der Gleichung steht zuerst der Stützwert ${fm(a.p[i])} ohne Parameter; die Zahl aus dem Richtungsvektor gehört zu ${rn}.`, tag: "Stütz- und Richtungsvektor vertauscht", rule: "Stützvektor ohne Parameter, Richtungsvektor hinter dem Parameter.", short: okRow })]), { width: 3 });
    f.t(`+${lo}`).num(a.u[i], misList(a.u[i], [mis(a.p[i], swapU, nextU, 0, "lgs.vertauscht", { why: `Vor ${rn} steht die Komponente des Richtungsvektors (${fm(a.u[i])}); der Stützwert ${fm(a.p[i])} gehört ohne Parameter nach vorn.`, tag: "Stütz- und Richtungsvektor vertauscht", rule: "Stützvektor ohne Parameter, Richtungsvektor hinter dem Parameter.", short: okRow })]), { width: 3 });
    f.t(`${hi}\\cdot ${rn}\\\\&=`);
    f.num(a.q[i], misList(a.q[i], [mis(a.v[i], swapP, nextP, 0, "lgs.vertauscht", { why: `Auf der rechten Seite steht zuerst der Stützwert ${fm(a.q[i])}; die Zahl aus dem Richtungsvektor von h gehört zu ${sn}.`, tag: "Stütz- und Richtungsvektor vertauscht", rule: "Stützvektor ohne Parameter, Richtungsvektor hinter dem Parameter.", short: okRow })]), { width: 3 });
    f.t(`+${lo}`).num(a.v[i], misList(a.v[i], [
      mis(a.q[i], swapU, nextU, 0, "lgs.vertauscht", { why: `Vor ${sn} steht die Komponente des Richtungsvektors von h (${pf(a.v[i])}); der Stützwert ${fm(a.q[i])} gehört ohne Parameter nach vorn.`, tag: "Stütz- und Richtungsvektor vertauscht", rule: "Stützvektor ohne Parameter, Richtungsvektor hinter dem Parameter.", short: okRow }),
      ...(signed && a.v[i] !== 0 ? [mis(-a.v[i], `Das Vorzeichen stimmt nicht: Die Zahl vor ${sn} wird samt Vorzeichen aus dem Richtungsvektor von h übernommen.`, "Übernimm die Zahl samt Vorzeichen aus dem Richtungsvektor.", 0, "lgs.vorzeichen", { why: `Die Komponente des Richtungsvektors von h ist ${pf(a.v[i])}; mit umgekehrtem Vorzeichen steht die Gleichung nicht mehr für dieselbe Zeile.`, tag: "Vorzeichen übernommen", rule: "Die Zahl vor dem Parameter wird samt Vorzeichen übernommen.", short: okRow })] : []),
    ]), { width: 3 });
    f.t(`${hi}\\cdot ${sn}\\end{aligned}`);
    return step(`Setze die ${ORN[i]} Zeile von g und h gleich. Trage die Zahlen ein.`, [f.done()], `In Zeile ${ROWN[i]} stehen bei g und h je ein Stützwert und ein Term mit Parameter. Welche Zahl kommt ohne Parameter nach vorn?`, `${fm(a.p[i])} + ${pf(a.u[i])}·${rn} = ${fm(a.q[i])} + ${pf(a.v[i])}·${sn}`, [
      W("Gleichsetzen", "Die Geraden werden gleichgesetzt; die Gleichung der Zeile entsteht aus den Komponenten.", equate(a, nm)),
      W(`Zeile ${ROWN[i]}`, "Die Komponenten dieser Zeile einsetzen.", `\\text{${ROWN[i]}}:\\ ${tn(a.p[i])}+${tp(a.u[i])}\\cdot ${rn}=${tn(a.q[i])}+${tp(a.v[i])}\\cdot ${sn}`),
    ]);
  });
  const w0 = steps[0].worked ?? [];
  const merged = mergeSteps(`Setze die drei Zeilen von g und h gleich. Trage die Zahlen ein.`, steps, {
    hint: `In Zeile I stehen bei g ${fm(a.p[0])} und bei h ${fm(a.q[0])} ohne Parameter. Welche Zahl gehört jeweils in die erste Lücke?`,
    explanation: steps.map((x) => x.explanation).join("; "),
    worked: [w0[0], ...steps.map((x) => x.worked![1])], rowMap: (i, r) => (r === 0 ? 0 : i + 1),
  });
  return { intro: pairG(a, nm), steps: [merged], context: ctx };
}

function lgsLv3(rng: Rng): Draft | null {
  const c0 = cross(rng, { range: 3, dMax: 3, maxZeros: 1, cap: 8 });
  const a = permPair(rng, c0);
  const nm = pick(rng, PARNAMES);
  const [rn, sn] = nm;
  const rows = lgsRows(a);
  const steps = [0, 1, 2].map((i) => {
    const R = rows[i];
    const okRow = `Richtig: ${lin2Tex(R.a, R.b, rn, sn)} = ${tn(R.c)}`;
    const f = mx().t(`\\text{${ROWN[i]}}:\\ `);
    f.num(R.a, misList(R.a, [mis(-R.a, `Das Vorzeichen stimmt nicht: ${rn} bleibt auf seiner Seite, der Faktor behält sein Vorzeichen.`, "Der Faktor von " + rn + " ist die Komponente des Richtungsvektors von g.", 0, "lgs.vorz-a", { why: `Beim Umstellen bleiben die Glieder mit ${rn} links: Der Faktor ${fm(R.a)} behält sein Vorzeichen.`, tag: "Vorzeichen", rule: "Beim Umstellen wechselt nur das Vorzeichen der verschobenen Glieder.", short: okRow })]), { width: 3 });
    f.t(`\\cdot ${rn}+`);
    f.num(R.b, misList(R.b, [mis(a.v[i], `Beim Umstellen wechselt das Vorzeichen: Aus ${fm(a.q[i])} + ${pf(a.v[i])}·${sn} wird auf der linken Seite ${pf(-a.v[i])}·${sn}.`, `${sn} auf die andere Seite bringen heißt: Vorzeichen wechseln.`, 0, "lgs.umstellen", { why: `Auf der rechten Seite steht + ${pf(a.v[i])}·${sn}; beim Verschieben nach links wird daraus ${pf(-a.v[i])}·${sn}.`, tag: "Vorzeichen beim Umstellen", rule: "Glieder auf die andere Seite bringen heißt: Vorzeichen wechseln.", short: okRow })]), { width: 3 });
    f.t(`\\cdot ${sn}=`);
    f.num(R.c, misList(R.c, [mis(-R.c, `Die Zahlen ohne Parameter gehen auf die rechte Seite: rechts steht die Zahl von h minus die Zahl von g.`, "Rechte Seite: Stützwert von h minus Stützwert von g.", 0, "lgs.rechts", { why: `Die rechte Seite ist ${fm(a.q[i])} − ${pf(a.p[i])} = ${fm(R.c)}: Bei vertauschter Reihenfolge kommt das falsche Vorzeichen heraus.`, tag: "Rechte Seite", rule: "Stützwert von h minus Stützwert von g ergibt die rechte Seite.", short: okRow })]), { width: 3 });
    return step(`Bringe die ${ORN[i]} Gleichung auf die Form ☐ · ${rn} + ☐ · ${sn} = ☐.`, [f.done()], `In Zeile ${ROWN[i]} stehen auf beiden Seiten ein Stützwert und ein Term mit Parameter. Was bringst du zuerst auf die andere Seite?`, `${fm(R.a)}·${rn} + ${fm(R.b)}·${sn} = ${fm(R.c)}`, [
      W(`Zeile ${ROWN[i]}`, "Gleichsetzen und umstellen.", `\\text{${ROWN[i]}}:\\ ${rowEqTex(a, i, nm)}\\ \\Rightarrow\\ ${lin2Tex(R.a, R.b, rn, sn)}=${tn(R.c)}`),
    ]);
  });
  return { intro: pairG(a, nm), steps: [mergeSteps(`Bringe die drei Gleichungen auf die Form ☐ · ${rn} + ☐ · ${sn} = ☐.`, steps, { hint: `In Zeile I stehen auf beiden Seiten ein Stützwert und ein Term mit Parameter. Was gehört auf welche Seite?`, explanation: steps.map((x) => x.explanation).join("; ") })], context: "lgs3" };
}
reg("lage-lgs-aufstellen", lgsLv1, lgsLv2, lgsLv3);

// ===========================================================================
// 2. lage-schnittpunkt und lage-windschief: gemeinsame Schritte

type Para = { r: number; s: number };
/** Zeile: Einsetzen von r und s in Zeile i, beide Seiten */
function probeStep(a: Pair, i: number, para: Para, nm: Names, o: { allowDiff?: boolean } = {}): ReturnType<typeof step> {
  const [rn, sn] = nm;
  const L = cl(mulR(a.u[i], para.r) + a.p[i]);
  const Rr = cl(mulR(a.v[i], para.s) + a.q[i]);
  const f = mx().t(`\\text{${ROWN[i]}}:\\ \\begin{aligned}${tn(a.p[i])}+${tp(a.u[i])}\\cdot ${rP(para.r)}&=`).num(L, misList(L, [mis(cl(L - a.p[i]), "Zur Zahl des Stützvektors kommt noch das Vielfache des Richtungsvektors hinzu.", "Rechne Stützwert plus Faktor mal Parameter.", 0, "probe.stuetz", { why: `Der Stützwert ${fm(a.p[i])} wurde weggelassen: Links steht ${fm(a.p[i])} + ${fm(a.u[i])}·${rTxt(para.r)}.`, tag: "Stützwert fehlt", rule: "Linke Seite: Stützwert plus Parameter mal Richtungskomponente.", short: `Richtig: ${fm(L)}` }), mis(cl(a.p[i] - mulR(a.u[i], para.r)), "Prüfe die Vorzeichen: Stützwert plus Faktor mal Parameter.", "Setze den Wert samt Vorzeichen ein.", 0, "probe.vorzeichen", { why: `Mit dem Wert ${rTxt(para.r)} ergibt sich ${fm(a.p[i])} + ${fm(a.u[i])}·${rTxt(para.r)} = ${fm(L)}.`, tag: "Vorzeichen", rule: "Den Parameter samt Vorzeichen einsetzen.", short: `Richtig: ${fm(L)}` })]), { width: 3 })
    .t(`\\\\ ${tn(a.q[i])}+${tp(a.v[i])}\\cdot ${rP(para.s)}&=`).num(Rr, misList(Rr, [mis(cl(Rr - a.q[i]), "Zur Zahl des Stützvektors kommt noch das Vielfache des Richtungsvektors hinzu.", "Rechne Stützwert plus Faktor mal Parameter.", 0, "probe.stuetz", { why: `Der Stützwert ${fm(a.q[i])} wurde weggelassen: Rechts steht ${fm(a.q[i])} + ${fm(a.v[i])}·${rTxt(para.s)}.`, tag: "Stützwert fehlt", rule: "Rechte Seite: Stützwert plus Parameter mal Richtungskomponente.", short: `Richtig: ${fm(Rr)}` }), mis(cl(a.q[i] - mulR(a.v[i], para.s)), "Prüfe die Vorzeichen: Stützwert plus Faktor mal Parameter.", "Setze den Wert samt Vorzeichen ein.", 0, "probe.vorzeichen", { why: `Mit dem Wert ${rTxt(para.s)} ergibt sich ${fm(a.q[i])} + ${fm(a.v[i])}·${rTxt(para.s)} = ${fm(Rr)}.`, tag: "Vorzeichen", rule: "Den Parameter samt Vorzeichen einsetzen.", short: `Richtig: ${fm(Rr)}` })]), { width: 3 })
    .t("\\end{aligned}").done();
  void o; void rn; void sn;
  return step(`Setze ${rn} und ${sn} in die ${ORN[i]} Zeile von g und h ein. Berechne beide Seiten.`, [f], `Setz deine Werte für ${rn} und ${sn} in die ${ORN[i]} Zeile ein: Was ergibt die linke, was die rechte Seite?`, `${fm(L)} und ${fm(Rr)}`, [
    W(`Zeile ${ROWN[i]}`, "Beide Seiten ausrechnen und vergleichen.", aligned([`\\text{${ROWN[i]}}:\\ ${tn(a.p[i])}+${tp(a.u[i])}\\cdot ${rP(para.r)}=${tn(L)}`, `\\phantom{\\text{${ROWN[i]}}:\\ }${tn(a.q[i])}+${tp(a.v[i])}\\cdot ${rP(para.s)}=${tn(Rr)}`, `\\Rightarrow\\ ${tn(L)}${Math.abs(L - Rr) < 1e-9 ? "=" : "\\neq"}${tn(Rr)}${Math.abs(L - Rr) < 1e-9 ? "\\ \\checkmark" : ""}`])),
  ]);
}
const NFS = (answer: number, mistakes: ReturnType<typeof mis>[]) => N(answer, misList(answer, mistakes), { width: 3 });
/** Feld für einen Parameter: Bruchgruppe oder Zahlfeld */
function paraField(f: ReturnType<typeof mx>, v: number, frac: boolean, wrongs: ReturnType<typeof mis>[]): void {
  if (frac) fracSlot(f, v); else f.gap(NFS(v, wrongs));
}
const paraWrongs = (own: number, other: number, nm: string, otherNm: string): ReturnType<typeof mis>[] => [
  mis(-own, `Das Vorzeichen stimmt nicht. Prüfe das Einsetzen und Umstellen noch einmal.`, "Setze in eine der beiden Zeilen ein und löse nach dem Parameter auf.", 0, "para.vorzeichen", { why: `Setzt man die Werte ein, ergibt sich für ${nm} das positive Ergebnis ${fm(own)}: Beim Umstellen wurde ein Vorzeichen nicht mitgenommen.`, tag: "Vorzeichenfehler", rule: "Beim Umstellen wechselt das Vorzeichen; das Einsetzen prüft es.", short: `Richtig: ${nm} = ${fm(own)}` }),
  mis(other, `Das ist der Wert von ${otherNm}. Gefragt ist ${nm}.`, `Prüfe, welcher Parameter zu welcher Geraden gehört.`, 0, "para.vertauscht", { why: `${nm} gehört zur ersten, ${otherNm} zur zweiten Gleichung: Die Parameter wurden vertauscht.`, tag: "Parameter vertauscht", rule: "r gehört zur Geraden g, s zur Geraden h.", short: `Richtig: ${nm} = ${fm(own)}` }),
];

// ---------------------------------------------------------------------------
// lage-schnittpunkt

function sPunktFinal(a: Cross, para: Para, nm: Names): ReturnType<typeof step> {
  const [rn, sn] = nm;
  const S = a.S;
  return {
    ...step("Berechne den Schnittpunkt S.", [ptInput(S, { name: "S", wrongs: [
      { v: addV(a.q, mulV(a.v, para.r)), message: `Du hast ${rn} in die Gleichung von h eingesetzt. ${rn} gehört zu g.` },
      { v: addV(a.p, mulV(a.u, para.s)), message: `Du hast ${sn} in die Gleichung von g eingesetzt. ${sn} gehört zu h.` },
      { v: a.p, message: "Das ist der Stützpunkt von g. Setze den Wert des Parameters ein." },
    ] })], `Setz dein ${rn} in die erste Zeile von g ein. Welche Koordinate bekommst du?`, `S(${S.map(fm).join(" | ")})`, [
      W("Einsetzen in g", `${rn} in die Gleichung von g einsetzen.`, `\\overrightarrow{OS}=${texVec(a.p)}+${rP(para.r)}\\cdot ${texVec(a.u)}=${texVec(S)}`),
      W("Kontrolle in h", `Mit ${sn} ergibt sich derselbe Punkt.`, `\\overrightarrow{OS}=${texVec(a.q)}+${rP(para.s)}\\cdot ${texVec(a.v)}=${texVec(S)}`),
    ]),
    ...(Number.isInteger(para.r) && !S.some((x) => [para.r, a.p[0], a.u[0]].some((y) => cl(x) === cl(y))) ? { hintRetry: `Ersetze ${rn} durch ${rTxt(para.r)}: In der ersten Zeile von g steht dann ${tn(a.p[0])} + ${rTxt(para.r)} · ${pf(a.u[0])}.` } : {}),
  };
}
function solveIntro(a: Pair, nm: Names, rows: Row[]): Content[] {
  return [...pairG(a, nm), lgsG(rows, { names: nm })];
}
const COORD_ORD = (i: number) => ORD[i];
void COORD_ORD;

function schnLv1(rng: Rng): Draft | null {
  const c0 = cross(rng, { range: 4, dMax: 2, maxZeros: 1, directR: true, cap: 8 });
  const a = permPair(rng, c0);
  const nm: Names = ["r", "s"];
  const rows = lgsRows(a);
  const iA = rows.findIndex((R) => R.b === 0 && R.a !== 0);
  const iB = [0, 1, 2].filter((i) => i !== iA).find((i) => rows[i].b !== 0);
  if (iA < 0 || iB === undefined) return null;
  const iC = [0, 1, 2].find((i) => i !== iA && i !== iB)!;
  const { r, s } = c0;
  const f1 = mx().t(`\\text{${ROWN[iA]}}:\\ ${lin2Tex(rows[iA].a, 0, "r", "s")}=${tn(rows[iA].c)}\\ \\Rightarrow\\ r=`);
  paraField(f1, r, false, [mis(cl(rows[iA].c - rows[iA].a), "Hier muss geteilt werden: Der Faktor vor r steht mit r als Produkt.", "Teile die rechte Seite durch die Zahl vor r.", 0, "schn.nicht-geteilt", { why: `Die Zeile ergibt ${fm(rows[iA].c)} = ${fm(rows[iA].a)}·r: Also ist r = ${fm(rows[iA].c)} : ${fm(rows[iA].a)}.`, tag: "Nicht geteilt", rule: "Faktor vor r auf die andere Seite bringen heißt teilen.", short: `Richtig: r = ${rTxt(r)}` }), ...paraWrongs(r, s, "r", "s")]);
  const s1 = {
    ...step(`Bestimme r aus der ${ORD[iA]} Zeile.`, [f1.done()], `In Zeile ${ROWN[iA]} steht nur noch $${lin2Tex(rows[iA].a, 0, "r", "s")}=${tn(rows[iA].c)}$. Was musst du mit beiden Seiten tun, damit ${nm[0]} allein steht?`, `r = ${rTxt(r)}`, [
      W(`Zeile ${ROWN[iA]}`, "Hier kommt s nicht vor.", `\\text{${ROWN[iA]}}:\\ ${lin2Tex(rows[iA].a, 0, "r", "s")}=${tn(rows[iA].c)}\\ \\Rightarrow\\ r=${rows[iA].a === 1 ? tn(rows[iA].c) : `\\frac{${tn(rows[iA].c)}}{${tp(rows[iA].a)}}`}=${rTex(r)}`),
    ]),
    ...(cl(r) !== cl(rows[iA].c) && cl(r) !== cl(rows[iA].a) ? { hintRetry: `In Zeile ${ROWN[iA]} rechnest du r = ${tn(rows[iA].c)} : ${pf(rows[iA].a)}. Setz dein r danach in Zeile ${ROWN[iB]} ein.` } : {}),
  };
  const part = affTex(cl(rows[iB].a * r), rows[iB].b, "s");
  const f2 = mx().t(`\\text{${ROWN[iB]}}:\\ ${part}=${tn(rows[iB].c)}\\ \\Rightarrow\\ s=`);
  paraField(f2, s, false, paraWrongs(s, r, "s", "r"));
  const s2 = {
    ...step(`Setze r in die ${ORN[iB]} Zeile ein und bestimme s.`, [f2.done()], `Setz dein ${nm[0]} in Zeile ${ROWN[iB]} ein. Wie bekommst du ${nm[1]} allein?`, `s = ${rTxt(s)}`, [
      W(`Zeile ${ROWN[iB]}`, "r einsetzen, nach s auflösen.", `\\text{${ROWN[iB]}}:\\ ${lin2Tex(rows[iB].a, rows[iB].b, "r", "s")}=${tn(rows[iB].c)}\\ \\Rightarrow\\ ${tn(rows[iB].a)}\\cdot ${rP(r)}${rows[iB].b < 0 ? "-" : "+"}${Math.abs(rows[iB].b) === 1 ? "" : tn(Math.abs(rows[iB].b)) + "\\cdot "}s=${tn(rows[iB].c)}`),
      W("Nach s auflösen", "Zahl auf die rechte Seite bringen, durch den Faktor vor s teilen.", `${lin2Tex(0, rows[iB].b, "r", "s")}=${tn(cl(rows[iB].c - rows[iB].a * r))}\\ \\Rightarrow\\ s=${rTex(s)}`),
    ]),
    ...(Number.isInteger(r) && [rows[iB].a, rows[iB].b, rows[iB].c, r].every((y) => cl(s) !== cl(y)) ? { hintRetry: `In Zeile ${ROWN[iB]} steht dann ${tn(rows[iB].a)} · ${rTxt(r)} + ${pf(rows[iB].b)} · s = ${tn(rows[iB].c)}.` } : {}),
  };
  const s3 = probeStep(a, iC, { r, s }, nm);
  return { intro: solveIntro(a, nm, rows), steps: [s1, s2, s3, sPunktFinal(a, { r, s }, nm)], context: "schn1" };
}

function schnLvX(rng: Rng, fracLevel: boolean): Draft | null {
  const c0 = fracLevel
    ? cross(rng, { range: 3, dMax: 2, maxZeros: 1, rs: [[1, 2], [-1, 2], [3, 2], [-3, 2], [1, 1], [-1, 1], [2, 1], [-2, 1]], ss: [[1, 1], [-1, 1], [2, 1], [-2, 1], [1, 2], [-1, 2], [3, 1]], cap: 9 })
    : cross(rng, { range: 4, dMax: 3, maxZeros: 1, cap: 8 });
  if (fracLevel && Number.isInteger(c0.r) && Number.isInteger(c0.s)) return null;
  if (!fracLevel && !(Number.isInteger(c0.r) && Number.isInteger(c0.s))) return null;
  const a = permPair(rng, c0);
  const nm: Names = ["r", "s"];
  const rows = lgsRows(a);
  const ch = checkRowOf(rng, rows);
  if (!ch) return null;
  const { r, s } = c0;
  const firstR = coin(rng);
  const hintOf = (own: "r" | "s", isFirst: boolean): string => {
    const other = own === "r" ? "s" : "r";
    const ownCoef = (i: number) => (own === "r" ? rows[i].a : rows[i].b);
    const otherCoef = (i: number) => (own === "r" ? rows[i].b : rows[i].a);
    if (!isFirst) {
      const iSub = [ch.iA, ch.iB].find((i) => ownCoef(i) !== 0) ?? ch.iA;
      const known = own === "r" ? s : r;
      return `Setz dein ${other} = ${rTxt(known)} in Zeile ${ROWN[iSub]} ein: Wie bekommst du ${own}?`;
    }
    const iZero = [ch.iA, ch.iB].find((i) => otherCoef(i) === 0);
    if (iZero !== undefined) return `In Zeile ${ROWN[iZero]} steht ${pf(ownCoef(iZero))} vor ${own}. Wie bekommst du ${own} allein?`;
    return `In Zeile ${ROWN[ch.iA]} steht ${pf(otherCoef(ch.iA))} vor ${other}, in Zeile ${ROWN[ch.iB]} ${pf(otherCoef(ch.iB))}. Wie entfernst du ${other}?`;
  };
  const retryOf = (own: "r" | "s", isFirst: boolean): string | undefined => {
    if (!isFirst) return undefined;
    const ownCoef = (i: number) => (own === "r" ? rows[i].a : rows[i].b);
    const otherCoef = (i: number) => (own === "r" ? rows[i].b : rows[i].a);
    const iZero = [ch.iA, ch.iB].find((i) => otherCoef(i) === 0 && ownCoef(i) !== 0);
    if (iZero === undefined) return undefined;
    const ownVal = own === "r" ? r : s;
    const parts = fracLevel ? rFrac(ownVal) : [ownVal];
    if ([rows[iZero].c, ownCoef(iZero)].some((y) => parts.some((x) => cl(x) === cl(y)))) return undefined;
    return `In Zeile ${ROWN[iZero]} rechnest du ${own} = ${tn(rows[iZero].c)} : ${pf(ownCoef(iZero))}.`;
  };
  const mkR = () => {
    const f = mx().t(`r=`);
    paraField(f, r, fracLevel, paraWrongs(r, s, "r", "s"));
    const rt = retryOf("r", firstR);
    return {
      ...step(`Bestimme r. Löse das Gleichungssystem mit den Zeilen ${ROWN[ch.iA]} und ${ROWN[ch.iB]}.`, [f.done()], hintOf("r", firstR), `r = ${rTxt(r)}`, solveW(rows, ch.iA, ch.iB, r, s, nm)),
      ...(rt ? { hintRetry: rt } : {}),
    };
  };
  const mkS = () => {
    const f = mx().t(`s=`);
    paraField(f, s, fracLevel, paraWrongs(s, r, "s", "r"));
    const rt = retryOf("s", !firstR);
    return {
      ...step(`Bestimme s. Löse das Gleichungssystem mit den Zeilen ${ROWN[ch.iA]} und ${ROWN[ch.iB]}.`, [f.done()], hintOf("s", !firstR), `s = ${rTxt(s)}`, solveW(rows, ch.iA, ch.iB, r, s, nm)),
      ...(rt ? { hintRetry: rt } : {}),
    };
  };
  const steps = [...(firstR ? [mkR(), mkS()] : [mkS(), mkR()]), probeStep(a, ch.iC, { r, s }, nm), sPunktFinal(a, { r, s }, nm)];
  return { intro: solveIntro(a, nm, rows), steps, context: fracLevel ? "schn3" : "schn2" };
}
reg("lage-schnittpunkt", schnLv1, (rng) => schnLvX(rng, false), (rng) => schnLvX(rng, true));

// ---------------------------------------------------------------------------
// lage-windschief: Die Richtungsvektoren sind als nicht kollinear vorgegeben; r und s aus zwei Zeilen, Prüfzeile, Fazit

/** Prüfzeile i: stimmt die Gleichung mit r und s? (Auswahl in fester Reihenfolge) */
function checkStepFor(a: Pair, i: number, para: Para, ok: boolean, nm: Names): ReturnType<typeof step> {
  const L = cl(mulR(a.u[i], para.r) + a.p[i]);
  const Rr = cl(mulR(a.v[i], para.s) + a.q[i]);
  const f: Content = twoFixed(["Beide Seiten sind gleich", "Die Seiten sind verschieden"], ok ? 0 : 1, ok ? `Links ${fm(L)}, rechts ${fm(Rr)}: Die Zeile ${ROWN[i]} ist erfüllt.` : `Links ergibt sich ${fm(L)}, rechts ${fm(Rr)}: Das ist ein Widerspruch.`, { next: `Setze ${nm[0]} und ${nm[1]} in die ${ORN[i]} Zeile ein und vergleiche beide Seiten.`, short: ok ? "Beide Seiten gleich." : "Die Seiten sind verschieden.", why: ok ? "Mit den Werten von r und s stimmen beide Seiten überein." : `Mit denselben Werten von ${nm[0]} und ${nm[1]} ergibt die linke Seite ${fm(L)} und die rechte Seite ${fm(Rr)}: Ein Widerspruch genügt für „kein gemeinsamer Punkt“.`, tag: ok ? "Prüfzeile stimmt" : "Widerspruch in der Prüfzeile", rule: "Beide Seiten der nicht zum Lösen benutzten Zeile müssen zum selben Parameterpaar passen." });
  return {
    ...step(`Setze ${nm[0]} und ${nm[1]} in die ${ORN[i]} Zeile ein. Stimmt die Gleichung?`, [f], `Links steht ${tn(a.p[i])} + ${pf(a.u[i])} · ${nm[0]}, rechts ${tn(a.q[i])} + ${pf(a.v[i])} · ${nm[1]}. Stimmen beide Werte überein?`, ok ? "Beide Seiten sind gleich" : "Die Seiten sind verschieden", [
      W(`Zeile ${ROWN[i]}`, "Beide Seiten ausrechnen und vergleichen.", aligned([`\\text{${ROWN[i]}}:\\ ${tn(a.p[i])}+${tp(a.u[i])}\\cdot ${rP(para.r)}=${tn(L)}`, `\\phantom{\\text{${ROWN[i]}}:\\ }${tn(a.q[i])}+${tp(a.v[i])}\\cdot ${rP(para.s)}=${tn(Rr)}`, `\\Rightarrow\\ ${tn(L)}${ok ? "=" : "\\neq"}${tn(Rr)}${ok ? "\\ \\checkmark" : ""}`])),
    ]),
    hintRetry: `Rechne zuerst die linke Seite: ${tn(a.p[i])} + ${pf(a.u[i])} · ${rTxt(para.r)} = ${tn(L)}. Vergleiche dann mit der rechten Seite.`,
  };
}

function windschiefTask(rng: Rng, level: number): Draft | null {
  const frac = level >= 2;
  const skewWanted = rng() < 0.65;
  const nm: Names = ["r", "s"];
  const c0 = frac
    ? cross(rng, { range: 3, dMax: 2, maxZeros: 1, rs: [[1, 2], [-1, 2], [3, 2], [1, 1], [-1, 1], [2, 1], [-2, 1]], ss: [[1, 1], [-1, 1], [2, 1], [-2, 1], [1, 2], [-1, 2], [3, 1]], cap: 9 })
    : cross(rng, { range: 4, dMax: 2, maxZeros: 1, cap: 8 });
  if (frac && Number.isInteger(c0.r) && Number.isInteger(c0.s) && rng() < 0.7) return null;
  const pc = permPair(rng, c0);
  const ch = checkRowOf(rng, lgsRows(pc), level === 1 ? 2 : undefined);
  if (!ch) return null;
  if (level === 1) { const r3 = lgsRows(pc)[2]; if (r3.a === 0 || r3.b === 0) return null; }
  const para: Para = { r: c0.r, s: c0.s };
  let a: Pair = pc;
  if (skewWanted) {
    const sk = skewFrom(rng, pc as Cross, ch.iC);
    if (!sk) return null;
    a = { p: sk.p, u: sk.u, q: sk.q, v: sk.v };
  }
  const rows = lgsRows(a);
  const intro: Content[] = [text("Die Richtungsvektoren von g und h sind nicht kollinear."), ...solveIntro(a, nm, rows)];
  const f1 = mx().t("r=");
  paraField(f1, para.r, frac, paraWrongs(para.r, para.s, "r", "s"));
  const s1 = step(`Bestimme r. Löse das Gleichungssystem mit den Zeilen ${ROWN[ch.iA]} und ${ROWN[ch.iB]}.`, [f1.done()], `In den beiden Zeilen stehen vor s verschiedene Faktoren. Wie bringst du sie auf denselben Wert?`, `r = ${rTxt(para.r)}`, solveW(rows, ch.iA, ch.iB, para.r, para.s, nm));
  const f2 = mx().t("s=");
  paraField(f2, para.s, frac, paraWrongs(para.s, para.r, "s", "r"));
  const iSubW = [ch.iA, ch.iB].find((i) => rows[i].b !== 0);
  const sPartsW = frac ? rFrac(para.s) : [para.s];
  const s2 = {
    ...step(`Bestimme s aus den Zeilen ${ROWN[ch.iA]} und ${ROWN[ch.iB]}.`, [f2.done()], `Mit deinem r aus Schritt 1: Wie bekommst du s aus einer der beiden Zeilen allein?`, `s = ${rTxt(para.s)}`, solveW(rows, ch.iA, ch.iB, para.r, para.s, nm)),
    ...(iSubW === undefined || sPartsW.some((p) => cl(p) === cl(rows[iSubW].b)) ? {} : { hintRetry: `Nimm Zeile ${ROWN[iSubW]}: Dort steht ${pf(rows[iSubW].b)} vor s. Setz dein r dort ein.` }),
  };
  const s3 = checkStepFor(a, ch.iC, para, !skewWanted, nm);
  const kindW: PairKind = skewWanted ? "windschief" : "schneidend";
  const sf = step("Wie liegen g und h zueinander?", [lageChoice(rng, kindW, { kinds: ["schneidend", "windschief", "parallel"] })], `Passt die Prüfzeile zu r = ${rTxt(para.r)} und s = ${rTxt(para.s)}? Wenn ja, gibt es einen Schnittpunkt; wenn nein, sind die Geraden windschief.`, LAGE_TXT[kindW], [
    W("Fazit", skewWanted ? "Nicht kollinear und ein Widerspruch in der Prüfzeile: kein gemeinsamer Punkt." : "Nicht kollinear, alle Zeilen erfüllt: genau ein Schnittpunkt.", skewWanted ? "g\\text{ und }h\\text{ sind windschief}" : "g\\text{ und }h\\text{ schneiden sich}"),
  ]);
  return { intro, steps: [s1, s2, s3, sf], context: `windschief${level}-${skewWanted ? "w" : "s"}` };
}
reg("lage-windschief", (rng) => windschiefTask(rng, 1), (rng) => windschiefTask(rng, 2), (rng) => windschiefL3(rng));

/** Stufe 3: zwei Paare, die sich nur in einer Zahl unterscheiden */
function windschiefL3(rng: Rng): Draft | null {
  const c0 = cross(rng, { range: 3, dMax: 2, maxZeros: 1, rs: [[1, 2], [-1, 2], [1, 1], [-1, 1], [2, 1], [-2, 1], [3, 2]], ss: [[1, 1], [-1, 1], [2, 1], [-2, 1], [1, 2], [-1, 2]], cap: 9 });
  const pc = permPair(rng, c0);
  const rows0 = lgsRows(pc);
  const ch = checkRowOf(rng, rows0);
  if (!ch) return null;
  const sk = skewFrom(rng, pc as Cross, ch.iC);
  if (!sk) return null;
  const skew: Pair = { p: sk.p, u: sk.u, q: sk.q, v: sk.v };
  const aIsSkew = coin(rng);
  const A = aIsSkew ? skew : pc, B = aIsSkew ? pc : skew;
  const nm: Names = ["r", "s"];
  const rA = lgsRows(A), rB = lgsRows(B);
  const { r, s } = c0;
  const lgsPair = (nmP: string, rows: Row[]) => mt(`\\begin{aligned}\\text{${nmP}}:\\ &\\text{I}:\\ ${lin2Tex(rows[0].a, rows[0].b)}=${tn(rows[0].c)}\\\\&\\text{II}:\\ ${lin2Tex(rows[1].a, rows[1].b)}=${tn(rows[1].c)}\\\\&\\text{III}:\\ ${lin2Tex(rows[2].a, rows[2].b)}=${tn(rows[2].c)}\\end{aligned}`);
  const intro2: Content[] = [lineG("g", pc.p, pc.u, "r"), lineG("h_{A}", A.q, A.v, "s"), lineG("h_{B}", B.q, B.v, "s"), lgsPair("Paar A", rA), lgsPair("Paar B", rB)];
  const f1 = mx().t("r=");
  paraField(f1, r, true, []);
  const s1 = step("Beide Paare haben zwei Zeilen, die übereinstimmen. Bestimme r aus diesen beiden Zeilen.", [f1.done()], "Bei Paar A und Paar B sind 2 Zeilen gleich. Welche beiden liefern r und s?", `r = ${rTxt(r)}`, solveW(rA, ch.iA, ch.iB, r, s, nm));
  const f2 = mx().t("s=");
  paraField(f2, s, true, []);
  const iSubL3 = [ch.iA, ch.iB].find((i) => rA[i].b !== 0);
  const sPartsL3 = rFrac(s);
  const s2 = {
    ...step("Bestimme s aus denselben beiden Zeilen.", [f2.done()], `Setz r = ${rTxt(r)} in eine der gleichen Zeilen ein: Welches s folgt?`, `s = ${rTxt(s)}`, solveW(rA, ch.iA, ch.iB, r, s, nm)),
    ...(iSubL3 === undefined || sPartsL3.some((p) => cl(p) === cl(rA[iSubL3].b)) ? {} : { hintRetry: `Nimm Zeile ${ROWN[iSubL3]}: Dort steht ${pf(rA[iSubL3].b)} vor s. Setz dein r dort ein.` }),
  };
  const L = cl(rows0[ch.iC].a * r + rows0[ch.iC].b * s);
  const f3 = mx().t(`\\begin{aligned}&\\text{${ROWN[ch.iC]}}:\\ ${lin2Tex(rows0[ch.iC].a, rows0[ch.iC].b)}\\\\&=${tp(rows0[ch.iC].a)}\\cdot ${rP(r)}\\\\&\\quad+${tp(rows0[ch.iC].b)}\\cdot ${rP(s)}=`).num(L, misList(L, [mis(rows0[ch.iC].c, "Das ist die rechte Seite von Paar A oder B. Gefragt ist die linke Seite mit den Werten von r und s.", "Setze r und s links ein.", 0, "wind.rechts"), mis(rA[ch.iC].c === L ? rB[ch.iC].c : rA[ch.iC].c, "Das ist die rechte Seite des anderen Paares. Gefragt ist die linke Seite mit den Werten von r und s.", "Setze r und s links ein.", 0, "wind.rechts2")]), { width: 3 }).t("\\end{aligned}").done();
  const s3 = {
    ...step(`Setze r und s in die Zeile ein, in der sich die Paare unterscheiden. Berechne die linke Seite.`, [f3], `Links steht ${pf(rows0[ch.iC].a)} · r + ${pf(rows0[ch.iC].b)} · s. Setz deine Werte ein: Was ergibt das?`, `${fm(L)}`, [
      W("Prüfzeile", "Die linke Seite ist für beide Paare gleich; die rechten Seiten unterscheiden sich.", `\\text{${ROWN[ch.iC]}}:\\ ${tp(rows0[ch.iC].a)}\\cdot ${rP(r)}+${tp(rows0[ch.iC].b)}\\cdot ${rP(s)}=${tn(L)}`),
      W("Vergleich", `Paar A hat rechts ${fm(rA[ch.iC].c)}, Paar B hat rechts ${fm(rB[ch.iC].c)}.`, `${tn(L)}${Math.abs(L - rA[ch.iC].c) < 1e-9 ? "=" : "\\neq"}${tn(rA[ch.iC].c)}\\ \\text{(A)},\\quad ${tn(L)}${Math.abs(L - rB[ch.iC].c) < 1e-9 ? "=" : "\\neq"}${tn(rB[ch.iC].c)}\\ \\text{(B)}`),
    ]),
    ...(rows0[ch.iC].a !== 0 && rows0[ch.iC].b !== 0 && cl(rows0[ch.iC].b * s) !== 0 && Number.isInteger(r) && Number.isInteger(s) && [rows0[ch.iC].a, rows0[ch.iC].b, r, s, cl(rows0[ch.iC].a * r)].every((y) => cl(y) !== cl(L)) ? { hintRetry: `Rechne zuerst ${fm(rows0[ch.iC].a)} · ${rTxt(r)} = ${fm(cl(rows0[ch.iC].a * r))}. Addiere dann ${fm(rows0[ch.iC].b)} · ${rTxt(s)}.` } : {}),
  };
  const opts = ["Paar A", "Paar B", "Beide Paare", "Keines der Paare"];
  const right = aIsSkew ? 0 : 1;
  const s4 = step("Welches Paar ist windschief?", [{ t: "choice", options: opts, answer: [right], mistakes: [0, 1, 2, 3].filter((i) => i !== right).map((i) => ({ option: i, message: i === 2 ? "Bei einem der Paare passt die Prüfzeile: Dort gibt es einen Schnittpunkt." : i === 3 ? "Bei einem der Paare stimmt die Prüfzeile nicht: Dort gibt es keinen gemeinsamen Punkt." : "Bei diesem Paar passt die Prüfzeile zu r und s: Es gibt einen gemeinsamen Punkt.", next: "Vergleiche die linke Seite mit der rechten Seite von Paar A und von Paar B.", row: 1 })) }], `Vergleiche die linke Seite mit den rechten Seiten ${tn(rA[ch.iC].c)} und ${tn(rB[ch.iC].c)}. Welche passt nicht?`, opts[right], [
    W("Fazit", `${aIsSkew ? "Paar A" : "Paar B"}: Die Prüfzeile stimmt nicht, die Richtungsvektoren sind nicht kollinear: windschief.`, "\\text{windschief}"),
  ]);
  return { intro: intro2, steps: [s1, s2, s3, s4], context: "windschief3" };
}

// ===========================================================================
// 3. lage-entscheidungsbaum

const COND: Record<string, string[]> = {
  identisch: ["Richtungsvektoren kollinear, Stützpunkt von h liegt auf g", "Die Richtungsvektoren sind Vielfache voneinander und der Stützpunkt von h erfüllt die Gleichung von g", "kollinear, und die Punktprobe mit dem Stützpunkt geht auf"],
  parallel: ["Richtungsvektoren kollinear, Stützpunkt von h liegt nicht auf g", "Die Richtungsvektoren sind Vielfache voneinander, aber die Punktprobe mit dem Stützpunkt geht nicht auf", "kollinear, und die Punktprobe mit dem Stützpunkt scheitert"],
  schneidend: ["Richtungsvektoren nicht kollinear, das LGS hat genau eine Lösung", "Die Richtungsvektoren sind keine Vielfachen, und alle drei Zeilen passen zu einem r und s", "nicht kollinear, und r und s erfüllen alle drei Zeilen"],
  windschief: ["Richtungsvektoren nicht kollinear, das LGS hat keine Lösung", "Die Richtungsvektoren sind keine Vielfachen, aber eine Zeile widerspricht den Werten von r und s", "nicht kollinear, und es gibt keine Werte für r und s, die alle drei Zeilen erfüllen"],
};
const KINDS4 = ["identisch", "parallel", "schneidend", "windschief"] as const;
const LAGE_SHORT: Record<string, string> = { identisch: "identisch", parallel: "parallel und verschieden", schneidend: "schneidend", windschief: "windschief" };

/**
 * Vier feste Beispiele (F165) für die Lagen identisch, parallel, schneidend, windschief: je ein drehbares Schrägbild mit den
 * Richtungsvektoren als Pfeile, als Bildreihe (am Handy zwei je Zeile). Nur im Tipp bzw. Lösungsweg – in der Aufgabe würden
 * die Bilder die Zuordnung bzw. die Antwort vorwegnehmen.
 */
const LAGE_EX: { kind: (typeof KINDS4)[number]; g: { p: V3; u: V3 }; h: { q: V3; v: V3 }; S?: V3 }[] = [
  { kind: "identisch", g: { p: [0, 1, 2], u: [2, 2, -1] }, h: { q: [2, 3, 1], v: [-2, -2, 1] } },
  { kind: "parallel", g: { p: [3, 0, 1], u: [0, 2, 1] }, h: { q: [0, 1, 3], v: [0, 2, 1] } },
  { kind: "schneidend", g: { p: [0, 3, 1], u: [2, 0, 1] }, h: { q: [2, 1, 3], v: [0, 2, -1] }, S: [2, 3, 2] },
  { kind: "windschief", g: { p: [1, 0, 0], u: [1, 2, 1] }, h: { q: [3, 0, 2], v: [0, 2, -1] } },
];
/** Beispiele für die Bilder (Runde 2): identisch mit getrennten Pfeilen; windschief mit Stücken, die sich im Bild nicht kreuzen (ts) */
const LAGE_EX2: ((typeof LAGE_EX)[number] & { ts?: [number[], number[]] })[] = [
  // Runde 3: Stücke abseits der Achsen; Geradenstück reicht weit über den Pfeil hinaus, damit Geradenname und Pfeilname
  // nicht nebeneinanderstehen
  { kind: "identisch", g: { p: [2, 3, 2], u: [0, 2, 1] }, h: { q: [2, 9, 5], v: [0, -2, -1] }, ts: [[0, 3], [0, 3]] },
  { kind: "parallel", g: { p: [3, 2, 1], u: [0, 2, 1] }, h: { q: [0, 1, 3], v: [0, 2, 1] }, ts: [[0, 2.6], [0, 2.6]] },
  // schneidend: Pfeile nicht beide in S (sonst drängen sich S, u⃗, v⃗, g, h)
  { kind: "schneidend", g: { p: [2, 7, 4], u: [0, 2, 1] }, h: { q: [2, -1, 4], v: [0, -2, 1] }, S: [2, 3, 2], ts: [[-2.6, 1], [-2.6, 1]] },
  { kind: "windschief", g: { p: [4, 0, 2], u: [0, 2, 1] }, h: { q: [0, 2, 4], v: [-2, -2, 1] }, ts: [[-1, 1], [0.2, 0.7]] },
];
function lageRow(): Content | null {
  // Fingerabdruck: wie die bisherigen Bilder (LAGE_EX, bisherige Ansicht)
  const old = LAGE_EX.map((e) => pairFig(e.g, e.h, { arrows: true, S: e.S }));
  const items = LAGE_EX2.map((e, i) => ({ label: LAGE_SHORT[e.kind], fig: pairTidy(e.g, e.h, { arrows: true, S: e.S, ...(e.ts ? { ts: e.ts } : {}) }), old: old[i] }));
  if (items.some((i) => !i.fig || !i.old)) return null;
  return { t: "figrow", cols: 2, items: items.map((i) => ({ label: i.label, content: keyLike(i.fig!, i.old!) })) };
}
const LAGE_ROW_TEXT = "Je ein Beispiel für die vier Lagen; die Pfeile sind die Richtungsvektoren. Dreh die Bilder: Windschiefe Geraden sehen von vorn oft wie sich schneidende aus.";

function ebLv1(rng: Rng): Draft | null {
  const styleOf = Object.fromEntries(KINDS4.map((k) => [k, randInt(rng, 0, 2)])) as Record<(typeof KINDS4)[number], number>;
  const style = KINDS4.map((k) => styleOf[k]).join("");
  const kinds = shuffle(rng, [...KINDS4]);
  const order = shuffle(rng, [...KINDS4]);
  const left = order.map((k) => COND[k][styleOf[k]]);
  const right = kinds.map((k) => LAGE_SHORT[k]);
  const answer = order.map((k) => kinds.indexOf(k));
  const mistakes: { left: number; right: number; message: string }[] = [];
  order.forEach((k, i) => {
    kinds.forEach((kk, j) => {
      if (k === kk) return;
      const noColl = (x: string) => x === "schneidend" || x === "windschief";
      if (noColl(k) && !noColl(kk)) mistakes.push({ left: i, right: j, message: "Sind die Richtungsvektoren nicht kollinear, sind die Geraden nicht parallel und nicht identisch." });
      else if (!noColl(k) && noColl(kk)) mistakes.push({ left: i, right: j, message: "Sind die Richtungsvektoren kollinear, sind die Geraden parallel oder identisch – sie schneiden sich nicht in einem Punkt und sind nicht windschief." });
      else if (k === "identisch" || k === "parallel") mistakes.push({ left: i, right: j, message: "Die Punktprobe mit dem Stützpunkt entscheidet: Liegt er auf g, sind die Geraden identisch, sonst parallel und verschieden." });
      else mistakes.push({ left: i, right: j, message: "Entscheidend ist, ob das Gleichungssystem für r und s eine Lösung hat: Mit Lösung schneiden sich die Geraden, ohne Lösung sind sie windschief." });
    });
  });
  const s = step("Ordne jeder Bedingung die Lage der beiden Geraden zu.", [{ t: "match", left, right, answer, mistakes }], `Bedingung 1: „${left[0]}“. Sind die Richtungsvektoren kollinear, und was sagt der Rest der Bedingung dann über die Lage?`, order.map((k, i) => `${i + 1}: ${LAGE_SHORT[k]}`).join(", "), [
    W("Kollinear", "Bei kollinearen Richtungsvektoren entscheidet die Punktprobe.", "\\vec{v}=r\\cdot\\vec{u}\\ \\Rightarrow\\ \\text{identisch oder parallel}"),
    W("Nicht kollinear", "Bei nicht kollinearen Richtungsvektoren entscheidet das Gleichungssystem für r und s.", "\\vec{v}\\neq r\\cdot\\vec{u}\\ \\Rightarrow\\ \\text{schneidend oder windschief}"),
  ]);
  const row = lageRow();
  if (row) { s.hintShow = [row]; s.worked = [...(s.worked ?? []), Wfig("Die vier Lagen im Bild", LAGE_ROW_TEXT, row)]; }
  return { intro: [], steps: [s], context: `eb1-${style}` };
}

function ebLv2(rng: Rng): Draft | null {
  const kind = pick(rng, ["identisch", "parallel", "schneidend", "windschief", "schneidend", "windschief"] as const);
  const a: Pair = kind === "identisch" || kind === "parallel" ? parallel(rng, kind === "identisch", { dMax: 2, maxZeros: 1, range: 4, cap: 9 }) : (kind === "schneidend" ? cross(rng, { range: 3, dMax: 2, cap: 8 }) : (() => { const c = cross(rng, { range: 3, dMax: 2, cap: 8 }); const sk = skewFrom(rng, c); return sk ? { p: sk.p, u: sk.u, q: sk.q, v: sk.v } : null; })()) as Pair;
  if (!a || kindOf(a) !== kind) return null;
  const coll = kind === "identisch" || kind === "parallel";
  const s1 = step("Sind die Richtungsvektoren von g und h kollinear?", [yesNo(coll, { messageYes: "Die Richtungsvektoren sind Vielfache voneinander.", messageNo: "Die Richtungsvektoren sind keine Vielfachen voneinander.", next: "Prüfe, ob ein Faktor in allen drei Zeilen passt.", short: coll ? "Ein Faktor passt in allen Zeilen." : "Kein Faktor passt." })], "Gibt es einen Faktor r, der v = r · u in allen 3 Zeilen erfüllt?", coll ? "Ja" : "Nein", [W("Richtungsvektoren", coll ? "Es gibt einen Faktor, der in allen Zeilen passt." : "Es gibt keinen Faktor, der in allen Zeilen passt.", coll ? "\\vec{v}=r\\cdot\\vec{u}" : "\\vec{v}\\neq r\\cdot\\vec{u}")]);
  const opts = ["Die Punktprobe mit dem Stützpunkt von h in g", "Das Gleichsetzen und das Gleichungssystem für r und s"];
  const right = coll ? 0 : 1;
  const s2 = step("Welche Rechnung brauchst du jetzt, um die Lage zu bestimmen?", [{ t: "choice", options: opts, answer: [right], mistakes: [{ option: 1 - right, message: coll ? "Bei kollinearen Richtungsvektoren hat das Gleichungssystem keine eindeutige Lösung. Die Punktprobe klärt, ob der Stützpunkt auf g liegt." : "Die Punktprobe gehört zum kollinearen Fall. Bei nicht kollinearen Richtungsvektoren kannst du sie sparen: Das Gleichungssystem entscheidet.", next: "Kollinear: Punktprobe. Nicht kollinear: Gleichungssystem.", row: 0, short: coll ? "Hier genügt die Punktprobe." : "Hier entscheidet das Gleichungssystem." }] }], "Was ergibt Schritt 1: kollinear oder nicht? Was folgt daraus für die Rechnung?", opts[right], [
    W("Rechnung", coll ? "Die Richtungen stimmen überein: Es bleibt die Frage, ob der Stützpunkt von h auf g liegt." : "Die Richtungen sind verschieden: Es bleibt die Frage, ob es Werte für r und s gibt.", coll ? "\\vec{q}\\overset{?}{=}\\vec{p}+t\\cdot\\vec{u}" : "\\vec{p}+r\\cdot\\vec{u}=\\vec{q}+s\\cdot\\vec{v}"),
  ]);
  const ropts = ["identisch oder parallel und verschieden", "schneidend oder windschief"];
  const rr = coll ? 0 : 1;
  const s3 = step("Welche Lagen sind jetzt noch möglich?", [{ t: "choice", options: ropts, answer: [rr], mistakes: [{ option: 1 - rr, message: coll ? "Kollineare Richtungsvektoren bedeuten parallele Geraden: Sie schneiden sich nicht in genau einem Punkt." : "Nicht kollineare Richtungsvektoren bedeuten: Die Geraden sind nicht parallel und nicht identisch.", next: "Wähle nach der Kollinearität.", row: 0, short: coll ? "Kollinear heißt parallel." : "Nicht kollinear heißt nicht parallel." }] }], `Welche der 4 Lagen sind bei ${coll ? "kollinearen" : "nicht kollinearen"} Richtungen möglich?`, ropts[rr], [
    W("Lagen", coll ? "Kollinear: parallel oder identisch." : "Nicht kollinear: schneidend oder windschief.", coll ? "\\text{parallel (verschieden)}\\ \\text{oder}\\ \\text{identisch}" : "\\text{schneidend}\\ \\text{oder}\\ \\text{windschief}"),
  ]);
  const fig = pairTidy({ p: a.p, u: a.u }, { q: a.q, v: a.v }, { arrows: true });
  if (fig) s3.worked = [...(s3.worked ?? []), Wfig("Kontrolle im Bild", `Hier sind g und h ${LAGE_SHORT[kind]}. Die Pfeile sind die Richtungsvektoren – dreh das Bild, um die Lage von allen Seiten zu sehen.`, fig)];
  return { intro: pairG(a, ["t", "s"]), steps: [s1, s2, s3], context: `eb2-${coll ? "kol" : "nicht"}` };
}

function ebLv3(rng: Rng): Draft | null {
  const id = pick(rng, ["a", "b", "c", "d"] as const);
  const stm: Record<typeof id, { text: string; ok: boolean; reasons: [string, string, string]; right: number }> = {
    a: { text: "Sind die Richtungsvektoren nicht kollinear, so sind die Geraden windschief.", ok: false, reasons: ["Nicht kollineare Richtungsvektoren schließen auch Schnittpunkte nicht aus.", "Nicht kollineare Richtungsvektoren machen die Geraden immer parallel.", "Nicht kollineare Richtungsvektoren heißen immer: kein gemeinsamer Punkt."], right: 0 },
    b: { text: "Sind die Richtungsvektoren kollinear, so sind die Geraden parallel (identische Geraden zählen als parallel).", ok: true, reasons: ["Kollineare Richtungsvektoren zeigen in gleiche oder entgegengesetzte Richtung (sie sind Vielfache voneinander): Die Geraden sind parallel oder identisch.", "Kollineare Richtungsvektoren bedeuten, dass sich die Geraden immer in genau einem Punkt schneiden.", "Kollineare Richtungsvektoren bedeuten, dass die Geraden windschief zueinander verlaufen müssen."], right: 0 },
    c: { text: "Haben zwei Geraden keinen gemeinsamen Punkt, so sind sie parallel.", ok: false, reasons: ["Es gibt auch windschiefe Geraden: Sie sind nicht parallel und haben trotzdem keinen gemeinsamen Punkt.", "Geraden ohne gemeinsamen Punkt sind immer identisch.", "Geraden ohne gemeinsamen Punkt gibt es nicht."], right: 0 },
    d: { text: "Haben zwei verschiedene Geraden einen gemeinsamen Punkt, so schneiden sie sich in genau diesem Punkt.", ok: true, reasons: ["Zwei verschiedene Geraden können höchstens einen Punkt gemeinsam haben, sonst wären sie identisch.", "Zwei verschiedene Geraden mit einem gemeinsamen Punkt haben immer noch weitere gemeinsame Punkte.", "Zwei verschiedene Geraden mit einem gemeinsamen Punkt sind zugleich parallel zueinander."], right: 0 },
  };
  const st = stm[id];
  const s1 = step("Ist die Aussage wahr oder falsch?", [text(st.text), twoFixed(["Wahr", "Falsch"], st.ok ? 0 : 1, st.reasons[0], { next: "Gibt es ein Paar von Geraden, für das die Aussage nicht stimmt?", short: st.ok ? "Die Aussage stimmt immer." : "Es gibt ein Gegenbeispiel." })], "Gibt es ein Gegenbeispiel? Prüfe die Aussage an den 4 Lagen.", st.ok ? "Wahr" : "Falsch", [W("Aussage", st.reasons[0], st.ok ? "\\text{wahr}" : "\\text{falsch}")]);
  let s2: ReturnType<typeof step>;
  if (st.ok) {
    const order = shuffle(rng, [0, 1, 2]);
    const opts = order.map((i) => st.reasons[i]);
    s2 = step("Welche Begründung passt?", [{ t: "choice", options: opts, answer: [order.indexOf(0)], mistakes: opts.map((_, i) => (i === order.indexOf(0) ? null : { option: i, message: "Diese Begründung passt nicht zur Lage der Geraden.", next: "Überlege, was kollinear bzw. ein gemeinsamer Punkt für die Lage bedeutet.", row: 0, short: "Passt nicht." })).filter((m): m is NonNullable<typeof m> => !!m) }], "Welche der 4 Lagen meint die Aussage? Was folgt daraus?", st.reasons[0], [W("Begründung", st.reasons[0], "\\text{wahr}")]);
  } else if (id === "a") {
    const c = cross(rng, { range: 3, dMax: 2, cap: 8 });
    s2 = step("Die beiden Geraden haben nicht kollineare Richtungsvektoren. Gib ihren Schnittpunkt an. Er widerlegt die Aussage.", [...pairG(c, ["r", "s"]), ptInput(c.S, { name: "S", wrongs: [{ v: c.p, message: "Das ist der Stützpunkt von g. Setze den Parameterwert ein." }, { v: c.q, message: "Das ist der Stützpunkt von h. Setze den Parameterwert ein." }] })], `Setz dein r in die erste Zeile von g ein. Welchen Punkt erhältst du?`, `S(${c.S.map(fm).join(" | ")})`, [
      W("Schnittpunkt", "Ein Schnittpunkt widerlegt die Aussage.", `\\overrightarrow{OS}=${texVec(c.p)}+${rP(c.r)}\\cdot ${texVec(c.u)}=${texVec(c.S)}`),
    ]);
    const fig = pairTidy({ p: c.p, u: c.u }, { q: c.q, v: c.v }, { S: c.S, arrows: true });
    if (fig) s2.worked = [...(s2.worked ?? []), Wfig("Kontrolle im Bild", "Die Richtungsvektoren (Pfeile) sind nicht kollinear, und trotzdem schneiden sich g und h in S.", fig)];
  } else {
    const c = cross(rng, { range: 3, dMax: 2, cap: 8 });
    const sk = skewFrom(rng, c);
    if (!sk) return null;
    const a: Pair = { p: sk.p, u: sk.u, q: sk.q, v: sk.v };
    s2 = step("Wie liegen diese beiden Geraden zueinander? Sie zeigen, dass die Aussage falsch ist.", [...pairG(a, ["r", "s"]), lageChoice(rng, "windschief")], "Sind die Richtungsvektoren von g und h Vielfache? Wenn nicht, entscheidet das Gleichungssystem.", LAGE_TXT.windschief, [
      W("Lage", "Die Richtungsvektoren sind nicht kollinear, das Gleichungssystem hat keine Lösung.", lageFormula("g", "h", "windschief")),
    ]);
    const fig = pairTidy({ p: a.p, u: a.u }, { q: a.q, v: a.v }, { arrows: true });
    if (fig) s2.worked = [...(s2.worked ?? []), Wfig("Kontrolle im Bild", "g und h haben keinen gemeinsamen Punkt und sind trotzdem nicht parallel: Sie sind windschief. Dreh das Bild, um es zu sehen.", fig)];
  }
  if (st.ok) {
    const row = lageRow();
    if (row) s2.worked = [...(s2.worked ?? []), Wfig("Die vier Lagen im Bild", LAGE_ROW_TEXT, row)];
  }
  return { intro: [], steps: [s1, s2], context: `eb3-${id}` };
}
reg("lage-entscheidungsbaum", ebLv1, ebLv2, ebLv3);

void ({} as Wrong); void ({} as V3);

export { solveW, checkRowOf, checkStepFor, paraWrongs, paraField, aligned, solveIntro, probeStep, ORD, ORN };
export type { Para, Names };
