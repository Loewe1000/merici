// Jahrgang 12/13 · Kapitel 9.4 (Datei b, Teil 2): binkum-rechner, binkum-sachkontext, binkum-reihenfolge-ereignisse.
// Siehe scratchpad q/DESIGN-KAP9.md (9.4). Bausteine: util-k12-k9.ts, util-k12-k9a.ts, util-k12-k9b.ts, util-k12-k8.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { R1, bf, fml, rat, rMul, rPow, rSub, text, wl, retry, type Rat } from "./util-k12-k8";
import { cap } from "./util-k12-k2c";
import { LIFE, binomCdf, binomCoef, binomPmf, binomRange, roundDec } from "./util-k12-k9";
import { step } from "./util-k12-k9a";
import {
  blkSafe, type Draft, F, FB, type Form, aligned, choiceFixed, dt, dx, f4, formOptions, formSet, formText, formTex, formValue, formWords, fx, nf, pick, pm, randInt, repChain, repOf, repSafe, repValue, r4, sameSet, shuffle, t4, tx, umfChoice, pc1, pcx1, edgeDist,
} from "./util-k12-k9b";
import { COMBOS, btwStep, nativeCands } from "./util-k12-k9b-kum1";

const pTxt = (p: number): string => dt(p);

// ===========================================================================
// binkum-rechner

const CONTROL: [number, number, number][] = [[10, 0.5, 5], [8, 0.4, 3], [12, 0.3, 4], [10, 0.6, 6], [12, 0.5, 6], [9, 0.3, 3], [8, 0.5, 4], [10, 0.4, 4]];
const P_GRID = [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9];

function rechnerStufe1(rng: Rng): Draft {
  const { n, p, k } = retry(() => {
    const n0 = randInt(rng, 10, 40);
    const p0 = pick(rng, P_GRID);
    const mu = n0 * p0, sd = Math.sqrt(n0 * p0 * (1 - p0));
    const k0 = Math.round(mu + (rng() * 4 - 2) * sd);
    if (k0 < 1 || k0 >= n0) return null;
    const v = binomCdf(n0, p0, k0);
    if (v < 0.03 || v > 0.97) return null;
    if (edgeDist(v, 3) < 0.05) return null;
    if (roundDec(binomPmf(n0, p0, k0), 3) === roundDec(v, 3) || roundDec(binomCdf(n0, p0, k0 - 1), 3) === roundDec(v, 3)) return null;
    return { n: n0, p: p0, k: k0 };
  });
  const [cn, cp, ck] = pick(rng, CONTROL);
  const v = binomCdf(n, p, k);
  const f = F("le", k);
  const intro = [text(`X ist binomialverteilt mit n = ${n} und p = ${pTxt(p)}. Rechne mit der kumulierten Verteilung deines Rechners (Option „höchstens“). Zur Kontrolle deiner Einstellung: Für n = ${cn}, p = ${pTxt(cp)} und k = ${ck} zeigt der Rechner ${f4(binomCdf(cn, cp, ck))}.`)];
  const mi: Mistake[] = [
    pm(roundDec(binomPmf(n, p, k), 3), `Das ist die Einzelwahrscheinlichkeit P(X = ${k}). Gefragt ist „${formWords(f)}“.`, "Die kumulierte Verteilung addiert alle Werte bis k.", "Wähle am Rechner die Option „höchstens“."),
    pm(roundDec(binomCdf(n, p, k - 1), 3), "Bei „höchstens“ gehört die Grenze selbst dazu.", "Die Grenze ist mit zu zählen.", "Setze k so ein, wie es im Ereignis steht."),
  ];
  const s1 = step("Bestimme die Wahrscheinlichkeit. Runde auf Tausendstel.", [text(`${formText(f)} = `, nf(v, { round: 3, mistakes: mi }))],
    `Der Rechner braucht n, p und k. Welchen Wert setzt du für k ein, wenn das Ereignis „höchstens ${k}“ heißt?`, `${fx(v, 3)}`,
    [wl("Rechner", `Kumulierte Binomialverteilung mit n = ${n}, p = ${pTxt(p)} und k = ${k}.`, repChain(f, n, p, 3))]);
  return { intro, steps: [s1], context: `rech1 ${n},${p}` };
}

function rechnerStufe2(rng: Rng): Draft {
  const { n, p, f } = retry(() => {
    const n0 = randInt(rng, 10, 40);
    const p0 = pick(rng, P_GRID.filter((x) => x <= 0.7));
    const mu = n0 * p0, sd = Math.sqrt(n0 * p0 * (1 - p0));
    const kd = pick(rng, ["ge", "gt"] as const);
    const kk = Math.round(mu + (rng() * 4 - 1.5) * sd);
    if (kk < 3 || kk >= n0 - 1) return null;
    const ff = F(kd, kk);
    const v = formValue(ff, n0, p0);
    if (v < 0.03 || v > 0.97) return null;
    const rep = repOf(ff);
    if (!repSafe(rep, n0, p0, 3)) return null;
    return { n: n0, p: p0, f: ff };
  });
  const rep = repOf(f);
  if (rep.kind !== "compl") throw new Error("rechner2");
  const c = rep.c;
  const v = repValue(rep, n, p);
  const uc = umfChoice(rng, f);
  const intro = [text(`X ist binomialverteilt mit n = ${n} und p = ${pTxt(p)}. Gesucht ist die Wahrscheinlichkeit, dass X ${formWords(f, rng)} beträgt.`)];
  const s1 = step(`Wie führst du $${formTex(f)}$ auf Werte der Form $P(X\\le\\dots)$ zurück?`, [uc.content], `Das Gegenereignis von „${formWords(f)}“ heißt: höchstens …?`, uc.text,
    [wl("Gegenereignis", `Die Trefferzahlen bis ${c} gehören nicht zum Ereignis.`, `${formTex(f)}=${uc.right}`)]);
  s1.hintRetry = `Das Gegenereignis reicht bis ${c}. Welche Umformung zieht diesen Wert von 1 ab?`;
  const cv = binomCdf(n, p, c);
  const s2 = step(`Bestimme $P(X\\le ${c})$. Runde auf Zehntausendstel.`, [text(`P(X ≤ ${c}) = `, nf(cv, { round: 4, mistakes: [
    pm(binomCdf(n, p, c + 1), "Welche Zahl ist die größte, die noch zum Gegenereignis gehört?", "Der Rechner liefert P(X ≤ k) für das k, das du eingibst.", "Gib die Grenze des Gegenereignisses ein."),
    pm(binomCdf(n, p, c - 1), "Das Gegenereignis reicht weiter: Welche Zahl ist die größte, die noch dazugehört?", "Die Grenze ist zu klein.", "Gib die Grenze des Gegenereignisses ein."),
  ] }))], `Gib bei k die Grenze ${c} ein. Welchen Wert zeigt der Rechner für n = ${n} und p = ${pTxt(p)}?`, `${f4(cv)}`, [wl("Rechner", `Kumulierte Verteilung mit n = ${n}, p = ${pTxt(p)}, k = ${c}.`, `P(X\\le ${c})\\approx ${t4(cv)}`)]);
  const mi: Mistake[] = [
    pm(roundDec(1 - binomCdf(n, p, c + 1), 3), "Prüfe die Grenze des Gegenereignisses: Welche Werte gehören zu „weniger als“ der unteren Grenze?", "Das Gegenereignis endet an einer anderen Stelle.", "Schreibe die Trefferzahlen des Gegenereignisses auf."),
    pm(roundDec(1 - binomCdf(n, p, c - 1), 3), "Prüfe die Grenze des Gegenereignisses: Es fehlt eine Trefferzahl.", "Das Gegenereignis endet an einer anderen Stelle.", "Schreibe die Trefferzahlen des Gegenereignisses auf."),
    pm(roundDec(binomCdf(n, p, c), 3), "Das ist die Wahrscheinlichkeit des Gegenereignisses.", "Das Ereignis ist das Gegenteil davon.", "Ziehe den Wert von 1 ab."),
  ];
  const s3 = step("Berechne die gesuchte Wahrscheinlichkeit. Rechne mit dem ungerundeten Wert und runde auf Tausendstel.", [text(`${formText(f)} = `, nf(v, { round: 3, mistakes: mi }))],
    `Beim Rechner mit n = ${n} und p = ${pTxt(p)}: Ziehe den Wert des Gegenereignisses von 1 ab.`, `${fx(v, 3)}`, [wl("Rechnen", "Wahrscheinlichkeit des Gegenereignisses von 1 abziehen.", `${repChain(f, n, p, 3)}`)]);
  s3.hintRetry = `Der kumulierte Wert bei k = ${c} ist ${f4(cv)}. Welcher Anteil bleibt dann übrig?`;
  return { intro, steps: [s1, s2, s3], context: `rech2 ${f.kind}` };
}

function rechnerStufe3(rng: Rng): Draft {
  const { n, p, f } = retry(() => {
    const n0 = randInt(rng, 20, 40);
    const p0 = pick(rng, P_GRID.filter((x) => x >= 0.2 && x <= 0.6));
    const mu = n0 * p0, sd = Math.sqrt(n0 * p0 * (1 - p0));
    const c = pick(rng, COMBOS);
    const lo = Math.round(mu - sd * (0.2 + rng() * 1.4));
    const hi = Math.round(mu + sd * (0.1 + rng() * 1.4));
    if (lo < 2 || hi - lo < 3) return null;
    const ff = FB(c.lo === "ge" ? lo : lo - 1, c.hi === "le" ? hi : hi + 1, c.lo, c.hi);
    const v = formValue(ff, n0, p0);
    if (v < 0.2 || v > 0.9) return null;
    return repSafe(repOf(ff), n0, p0, 1, true) ? { n: n0, p: p0, f: ff } : null;
  });
  const rep = repOf(f);
  if (rep.kind !== "diff") throw new Error("rechner3");
  const v = repValue(rep, n, p);
  const intro = [text(`X ist binomialverteilt mit n = ${n} und p = ${pTxt(p)}. Gesucht ist die Wahrscheinlichkeit, dass X ${formWords(f, rng)} beträgt.`)];
  const s1 = btwStep(f as Extract<Form, { kind: "btw" }>);
  const cu = binomCdf(n, p, rep.u), cl2 = binomCdf(n, p, rep.l);
  const s2 = step("Bestimme die beiden kumulierten Werte. Runde auf Zehntausendstel.", [
    text(`P(X ≤ ${rep.u}) = `, nf(cu, { round: 4 })), text(`P(X ≤ ${rep.l}) = `, nf(cl2, { round: 4 })),
  ], `Bei n = ${n} und p = ${pTxt(p)}: Welchen k-Wert setzt du zuerst ein, welchen danach?`, `${f4(cu)}; ${f4(cl2)}`, [wl("Rechner", `Kumulierte Verteilung mit n = ${n} und p = ${pTxt(p)}.`, aligned([`P(X\\le ${rep.u})&\\approx ${t4(cu)}`, `P(X\\le ${rep.l})&\\approx ${t4(cl2)}`]))]);
  s2.hintRetry = `Setze zuerst k = ${rep.u} ein, danach k = ${rep.l}. Lies beide kumulierten Werte ab.`;
  const a = f.kind === "btw" ? f.a : 0;
  const mi: Mistake[] = [
    pm(v, "Gib das Ergebnis in Prozent an.", "Prozent sind der Wert mal 100.", "Multipliziere mit 100."),
    pm(roundDec((binomCdf(n, p, rep.u) - binomCdf(n, p, rep.l + 1)) * 100, 1), "Prüfe die untere Grenze: Es werden zu wenige Werte abgezogen.", "Die untere Grenze ist falsch verschoben.", "Welche Trefferzahlen gehören nicht mehr zum Ereignis?"),
    pm(roundDec((binomCdf(n, p, rep.u) - binomCdf(n, p, rep.l - 1)) * 100, 1), "Prüfe die untere Grenze: Es wird zu viel abgezogen.", "Die untere Grenze ist falsch verschoben.", "Welche Trefferzahlen gehören nicht mehr zum Ereignis?"),
  ].filter((m) => m.value !== 0 && a >= 0);
  const s3 = step("Berechne die Wahrscheinlichkeit in Prozent. Rechne mit den ungerundeten Werten und runde auf Zehntel Prozent.", [text(`${formText(f)} = `, nf(v * 100, { round: 1, unit: "%", mistakes: mi }))],
    `Beim Rechner mit n = ${n} und p = ${pTxt(p)}: Wie viel Prozent liegen zwischen den beiden kumulierten Werten?`, pc1(v * 100), [wl("Rechnen", "Differenz der beiden kumulierten Werte, in Prozent.", `${repChain(f, n, p, 1, true)}`)]);
  s3.hintRetry = `Die beiden kumulierten Werte sind ${f4(cu)} und ${f4(cl2)}. Wie viel Prozent liegen dazwischen?`;
  return { intro, steps: [s1, s2, s3], context: `rech3 ${f.kind === "btw" ? f.lo + f.hi : ""}` };
}
export const rechnerBlock: BlockDef = blkSafe("binkum-rechner", (level, rng) => (level === 1 ? rechnerStufe1(rng) : level === 2 ? rechnerStufe2(rng) : rechnerStufe3(rng)));

// ===========================================================================
// binkum-sachkontext

const BAD_SIDE = ["led", "rad", "ticket", "paketbox", "bahn", "spam"];
type Side = "hit" | "miss";
const sideP = (pPct: number, side: Side): number => (side === "hit" ? pPct / 100 : roundDec(1 - pPct / 100, 2));
const evSentence = (c: (typeof LIFE)[number], n: number, f: Form, side: Side, _rng?: Rng): string => `${cap(formWords(f))} der ${n} ${c.unit} ${side === "hit" ? c.hitVerb : c.missVerb}.`;
const letterOf = (c: (typeof LIFE)[number], side: Side): string => (side === "hit" ? c.letter : c.letter === "Y" ? "Z" : "Y");
const countOf = (c: (typeof LIFE)[number], side: Side): string => (side === "hit" ? c.xCount : c.yCount);

/** Zeilen mit Parametern n, p, k; genau eine ist richtig */
function paramChoice(rng: Rng, n: number, p: number, k: number): { content: Content; right: string } {
  const line = (nn: number, pp: number, kk: number) => `n = ${nn}, p = ${pTxt(roundDec(pp, 2))}, k = ${kk}`;
  const items = [
    { t: line(n, p, k), ok: true, m: "" },
    { t: line(n, 1 - p, k), ok: false, m: "p gehört zu dem, was die Zufallsgröße zählt." },
    { t: line(k, p, n), ok: false, m: "n ist die Zahl der betrachteten Fälle, k die Trefferzahl im Ereignis." },
    { t: line(n, p, n - k), ok: false, m: "k ist die Trefferzahl, die im Ereignis genannt wird." },
  ];
  const uniq = items.filter((it, i) => items.findIndex((x) => x.t === it.t) === i);
  const all = shuffle(rng, uniq);
  return { content: { t: "choice", options: all.map((o) => o.t), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }, right: items[0].t };
}

/** Sätze mit Prozentwert: einer richtig, die anderen nachweislich falsch (Prozent und Ereignis geprüft) */
function sentenceChoice(rng: Rng, c: (typeof LIFE)[number], n: number, f: Form, side: Side, p: number, v: number): { content: Content; right: string } | null {
  const mk = (pct: number, ev: Form) => `Mit etwa ${pc1(pct)} gilt: ${evSentence(c, n, ev, side, rng)}`;
  const right = mk(v * 100, f);
  const items: { t: string; ok: boolean; m: string }[] = [{ t: right, ok: true, m: "" }];
  items.push({ t: mk(100 - roundDec(v * 100, 1), f), ok: false, m: "Das ist die Wahrscheinlichkeit des Gegenereignisses." });
  const k = f.kind === "btw" ? f.a : f.k;
  const alts: Form[] = (["le", "lt", "ge", "gt"] as const).flatMap((kd) => [k - 1, k, k + 1].filter((x) => x >= 2).map((x) => F(kd, x)));
  const ev2 = shuffle(rng, alts).find((a) => Math.abs(formValue(a, n, p) - v) > 0.02 && Math.abs(formValue(a, n, p) - (1 - v)) > 0.02 && a.kind !== f.kind);
  if (!ev2) return null;
  items.push({ t: mk(v * 100, ev2), ok: false, m: "Das Ereignis passt nicht zu dieser Wahrscheinlichkeit." });
  const ev3 = shuffle(rng, alts).find((a) => a.kind !== ev2.kind && Math.abs(formValue(a, n, p) - v) > 0.02 && Math.abs(formValue(a, n, p) - (1 - v)) > 0.02);
  if (!ev3) return null;
  items.push({ t: mk(roundDec(formValue(ev3, n, p) * 100, 1), f), ok: false, m: "Die Wahrscheinlichkeit gehört zu einem anderen Ereignis." });
  void side;
  const uniq = items.filter((it, i) => items.findIndex((x) => x.t === it.t) === i);
  if (uniq.length < 4) return null;
  const all = shuffle(rng, uniq);
  return { content: { t: "choice", options: all.map((o) => o.t), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }, right };
}

interface Sach { c: (typeof LIFE)[number]; pPct: number; n: number; f: Form; side: Side; p: number }
function pickSach(rng: Rng, kinds: ("le" | "lt" | "ge" | "gt")[], nRange: [number, number], sides: Side[], pool = LIFE): Sach {
  return retry(() => {
    const c = pick(rng, pool);
    const pPct = pick(rng, c.ps);
    const n = randInt(rng, Math.max(nRange[0], c.n[0]), Math.min(nRange[1], Math.max(c.n[1], nRange[0] + 6)));
    const side = pick(rng, sides);
    const p = sideP(pPct, side);
    const kd = pick(rng, kinds);
    const mu = n * p, sd = Math.sqrt(n * p * (1 - p));
    const k = Math.round(mu + (rng() * 3 - 1) * sd);
    if (k < (kd === "lt" ? 3 : 2) || k >= n - 1) return null;
    const f = F(kd, k);
    const v = formValue(f, n, p);
    if (v < 0.04 || v > 0.96) return null;
    if (!repSafe(repOf(f), n, p, 1, true)) return null;
    return { c, pPct, n, f, side, p };
  });
}
function sachIntro(s: Sach, rng: Rng): Content[] {
  const L = letterOf(s.c, s.side);
  return [text(`${s.c.rate(`${s.pPct} %`)} Man betrachtet ${s.n} ${s.c.unit}. Die Zufallsgröße ${L} ist ${countOf(s.c, s.side)}. Gesucht ist die Wahrscheinlichkeit für das Ereignis: „${evSentence(s.c, s.n, s.f, s.side, rng)}“`)];
}
/** konkrete Rückmeldung zur verschobenen Grenze: erste Trefferzahl, die sich unterscheidet */
function boundaryFeedback(target: number[], got: number[]): { message: string; why: string } {
  const diff = [...new Set([...target, ...got])].filter((v) => target.includes(v) !== got.includes(v));
  if (!diff.length) return { message: "Die Schreibweise nennt nicht dieselben Trefferzahlen.", why: "Vergleiche die Trefferzahlen der Schreibweise mit dem Ereignis." };
  const first = Math.min(...diff);
  return target.includes(first)
    ? { message: `Die Grenze ist verschoben: Die Trefferzahl ${first} gehört zum Ereignis, in dieser Schreibweise fehlt sie.`, why: "Das Wort legt fest, ob die Grenze selbst noch dazugehört." }
    : { message: `Die Grenze ist verschoben: Die Trefferzahl ${first} gehört nicht zum Ereignis, in dieser Schreibweise ist sie dabei.`, why: "Das Wort legt fest, ob die Grenze selbst noch dazugehört." };
}
function sachSteps(rng: Rng, s: Sach, o: { eventStep: boolean; umfStep: boolean }): ReturnType<typeof step>[] {
  const L = letterOf(s.c, s.side);
  const k = s.f.kind === "btw" ? s.f.a : s.f.k;
  const steps: ReturnType<typeof step>[] = [];
  const pc = paramChoice(rng, s.n, s.p, k);
  steps.push(step("Welche Parameter passen zur Aufgabe?", [pc.content], `Gehört zu ${L} der Anteil ${s.pPct} % oder der übrige Anteil? Welches k steht im Ereignis?`, pc.right,
    [wl("Parameter", `${L} zählt ${countOf(s.c, s.side)}; ${s.side === "hit" ? `p = ${s.pPct} % = ${pTxt(s.p)}.` : `p = 1 − ${pTxt(s.pPct / 100)} = ${pTxt(s.p)}.`}`, `n=${s.n},\\quad p=${dx(s.p)},\\quad k=${k}`)]));
  steps[steps.length - 1].hintRetry = `Hier ist p = ${pTxt(s.p)}. Welches n und welches k stehen im Ereignis?`;
  if (o.eventStep) {
    const fc = retry(() => {
      const r = formOptions(rng, s.f, s.n, nativeCands(k).filter((x) => x.kind !== "btw" && (!sameSet(x, s.f, s.n) || formTex(x) === formTex(s.f))));
      return r;
    });
    const all = shuffle(rng, [{ f: fc.right, ok: true }, ...fc.wrong.map((w) => ({ f: w, ok: false }))]);
    steps.push(step("Welche Schreibweise gehört zum Ereignis?", [{ t: "choice", options: all.map((x) => `$${formTex(x.f, L)}$`), answer: [all.findIndex((x) => x.ok)], mistakes: all.flatMap((x, i) => { if (x.ok) return []; const b = boundaryFeedback(formSet(s.f, s.n), formSet(x.f, s.n)); return [{ option: i, message: b.message, why: b.why, next: "Schreibe die Trefferzahlen des Ereignisses der Reihe nach auf.", tag: "Grenze verschoben" }]; }) }],
      `Gehört die Grenze ${k} selbst noch zum Ereignis?`, formText(fc.right, L), [wl("Schreibweise", `Das Ereignis lautet „${formWords(s.f)}“.`, formTex(fc.right, L))]));
    steps[steps.length - 1].hintRetry = `Die Grenze ${k} gehört ${formSet(s.f, s.n).includes(k) ? "dazu" : "nicht dazu"}. Welche Schreibweise sagt das aus?`;
  }
  void o.umfStep;
  return steps;
}

function sachStufe1(rng: Rng): Draft {
  const s = pickSach(rng, ["ge"], [8, 20], ["hit"]);
  const L = letterOf(s.c, s.side);
  const intro = sachIntro(s, rng);
  const steps = sachSteps(rng, s, { eventStep: true, umfStep: true });
  const rep = repOf(s.f);
  const uc = umfChoice(rng, s.f, L);
  const v = repValue(rep, s.n, s.p);
  const c = rep.kind === "compl" ? rep.c : 0;
  const kEvent = s.f.kind === "btw" ? s.f.a : s.f.k;
  steps.push(step(`Wie führst du $${formTex(s.f, L)}$ auf Werte der Form $P(${L}\\le\\dots)$ zurück?`, [uc.content], `Bis zu welcher Trefferzahl reicht das Gegenereignis, wenn das Ereignis erst bei ${s.f.kind === "btw" ? s.f.a : s.f.k} beginnt?`, uc.text, [wl("Gegenereignis", "Alle Trefferzahlen bis zur Grenze davor gehören nicht zum Ereignis.", `${formTex(s.f, L)}=${uc.right}`)]));
  steps[steps.length - 1].hintRetry = `Das Gegenereignis reicht bis ${c}. Welche Umformung zieht diesen Wert von 1 ab?`;
  steps.push(step("Berechne die Wahrscheinlichkeit in Prozent. Runde auf Zehntel Prozent.", [text(`${formText(s.f, L)} = `, nf(v * 100, { round: 1, unit: "%", mistakes: [pm(roundDec((1 - v) * 100, 1), "Das ist die Wahrscheinlichkeit des Gegenereignisses. Gefragt ist das Ereignis selbst.", "Das Ereignis ist das Gegenteil davon.", "Ziehe den Wert von 1 ab."), pm(roundDec((1 - binomCdf(s.n, s.p, c + 1)) * 100, 1), "Prüfe die Grenze des Gegenereignisses: Welche Werte gehören zu „weniger als“ der Grenze?", "Das Gegenereignis endet an einer anderen Stelle.", "Schreibe die Trefferzahlen des Gegenereignisses auf.")] }))],
    `Welchen Wert zeigt der Rechner für P(${L} ≤ ${kEvent - 1}) bei n = ${s.n} und p = ${s.pPct} %?`, pc1(v * 100), [wl("Rechnen", "Wert des Gegenereignisses von 1 abziehen.", repChain(s.f, s.n, s.p, 1, true, L))]));
  steps[steps.length - 1].hintRetry = `Der Rechnerwert für P(${L} ≤ ${c}) ist ${f4(binomCdf(s.n, s.p, c))}. Welcher Anteil bleibt dann für das Ereignis?`;
  const sc = retry(() => sentenceChoice(rng, s.c, s.n, s.f, s.side, s.p, v));
  steps.push(step("Welcher Satz beschreibt das Ergebnis richtig?", [sc.content], `Passt in jedem Satz die Prozentzahl zu „${formWords(s.f)}“?`, sc.right, [wl("Antwort", "Das Ergebnis wird im Zusammenhang gesagt.", `${formTex(s.f, L)}\\approx ${pcx1(v * 100)}`)]));
  steps[steps.length - 1].hintRetry = `Der berechnete Prozentwert ist ${pc1(v * 100)}. Welcher Satz verbindet ihn mit dem richtigen Ereignis?`;
  return { intro, steps, context: `sach1 ${s.c.id}` };
}

function sachStufe2(rng: Rng): Draft {
  const s = pickSach(rng, ["le", "lt", "gt", "ge"], [16, 40], ["hit", "hit", "miss"]);
  const L = letterOf(s.c, s.side);
  const intro = sachIntro(s, rng);
  const steps = sachSteps(rng, s, { eventStep: true, umfStep: false });
  const rep = repOf(s.f);
  const v = repValue(rep, s.n, s.p);
  const k = s.f.kind === "btw" ? s.f.a : s.f.k;
  const mi: Mistake[] = [
    pm(roundDec(binomPmf(s.n, s.p, k) * 100, 1), `Das ist die Wahrscheinlichkeit für genau ${k}. Gefragt ist „${formWords(s.f)}“.`, "Die Einzelwahrscheinlichkeit ist nur ein Wert des Ereignisses.", "Nutze die kumulierte Verteilung."),
    pm(roundDec((1 - v) * 100, 1), "Das ist die Wahrscheinlichkeit des Gegenereignisses.", "Das Ereignis ist das Gegenteil davon.", "Prüfe, ob du das Ereignis oder sein Gegenteil berechnest."),
    pm(roundDec(((s.f.kind === "le" || s.f.kind === "lt") ? binomCdf(s.n, s.p, rep.kind === "single" ? rep.c + 1 : 0) : 1 - binomCdf(s.n, s.p, rep.kind === "compl" ? rep.c + 1 : 0)) * 100, 1), "Prüfe die Grenze: Gehört die genannte Zahl zum Ereignis?", "Die Grenze ist falsch verschoben.", "Schreibe die Trefferzahlen des Ereignisses auf."),
    pm(roundDec(((s.f.kind === "le" || s.f.kind === "lt") ? binomCdf(s.n, s.p, rep.kind === "single" ? rep.c - 1 : 0) : 1 - binomCdf(s.n, s.p, rep.kind === "compl" ? rep.c - 1 : 0)) * 100, 1), "Prüfe die Grenze: Gehört die genannte Zahl zum Ereignis?", "Die Grenze ist falsch verschoben.", "Schreibe die Trefferzahlen des Ereignisses auf."),
  ];
  steps.push(step("Berechne die Wahrscheinlichkeit in Prozent. Runde auf Zehntel Prozent.", [text(`${formText(s.f, L)} = `, nf(v * 100, { round: 1, unit: "%", mistakes: mi }))],
    `Führe „${formWords(s.f)}“ auf P(${L} ≤ …) zurück. Welchen Wert zeigt der Rechner bei n = ${s.n}?`, pc1(v * 100), [wl("Rechnen", "Zurückführung auf kumulierte Werte, Werte vom Rechner.", repChain(s.f, s.n, s.p, 1, true, L))]));
  if (rep.kind === "compl") steps[steps.length - 1].hintRetry = `Der Rechnerwert für P(${L} ≤ ${rep.c}) ist ${f4(binomCdf(s.n, s.p, rep.c))}. Welcher Anteil bleibt dann für das Ereignis?`;
  const sc = retry(() => sentenceChoice(rng, s.c, s.n, s.f, s.side, s.p, v));
  steps.push(step("Welcher Satz beschreibt das Ergebnis richtig?", [sc.content], `Passt in jedem Satz die Prozentzahl zu „${formWords(s.f)}“?`, sc.right, [wl("Antwort", "Das Ergebnis wird im Zusammenhang gesagt.", `${formTex(s.f, L)}\\approx ${pcx1(v * 100)}`)]));
  steps[steps.length - 1].hintRetry = `Der berechnete Prozentwert ist ${pc1(v * 100)}. Welcher Satz verbindet ihn mit dem richtigen Ereignis?`;
  return { intro, steps, context: `sach2 ${s.c.id} ${s.f.kind} ${s.side}` };
}

function goodSide(): typeof LIFE {
  return LIFE.filter((c) => BAD_SIDE.includes(c.id) && Math.min(...c.ps) <= 12).map((c) => ({ ...c, ps: c.ps.filter((q) => q <= 12 && q >= 4) })).filter((c) => c.ps.length);
}
const GOOD = goodSide();

function sachStufe3(rng: Rng): Draft {
  return rng() < 0.5 ? sachVergleich(rng) : sachAussage(rng);
}
const okSentence = (c: (typeof LIFE)[number], n: number, k: number, _rng?: Rng, kind: "ge" | "le" = "ge"): string => `${cap(formWords(F(kind, k)))} der ${n} ${c.unit} ${c.missVerb}.`;

function sachVergleich(rng: Rng): Draft {
  const w = retry(() => {
    const c = pick(rng, GOOD);
    const pPct = pick(rng, c.ps);
    const p = sideP(pPct, "miss");
    const n1 = randInt(rng, 14, 28), n2 = randInt(rng, 6, 12);
    const k1 = n1 - randInt(rng, 1, 3), k2 = n2 - randInt(rng, 1, 2);
    const fa = F("ge", k1), fb = F("ge", k2);
    const pa = formValue(fa, n1, p), pb = formValue(fb, n2, p);
    if (Math.abs(pa - pb) < 0.03 || pa < 0.06 || pb < 0.06 || pa > 0.97 || pb > 0.97) return null;
    if (!repSafe(repOf(fa), n1, p, 1, true) || !repSafe(repOf(fb), n2, p, 1, true)) return null;
    return { c, pPct, p, n1, n2, k1, k2, pa, pb };
  });
  const swap = rng() < 0.5;
  const A = swap ? { n: w.n2, k: w.k2, v: w.pb } : { n: w.n1, k: w.k1, v: w.pa };
  const B = swap ? { n: w.n1, k: w.k1, v: w.pa } : { n: w.n2, k: w.k2, v: w.pb };
  const c = w.c;
  const rate = c.rate(`${w.pPct} %`);
  const intro = [text(`${rate} Zwei Ereignisse werden verglichen. Ereignis A: „${okSentence(c, A.n, A.k, rng)}“ Ereignis B: „${okSentence(c, B.n, B.k, rng)}“ Die Zufallsgröße G ist ${c.yCount}.`)];
  const val = (x: { n: number; k: number; v: number }, name: string) => {
    const st = step(`Berechne die Wahrscheinlichkeit von Ereignis ${name} in Prozent. Runde auf Zehntel Prozent.`, [text(`P(${name}) = `, nf(x.v * 100, { round: 1, unit: "%", mistakes: [pm(roundDec((1 - x.v) * 100, 1), "Das ist die Wahrscheinlichkeit des Gegenereignisses.", "Das Ereignis ist das Gegenteil davon.", "Prüfe, ob du das Ereignis berechnest."), pm(roundDec((1 - binomCdf(x.n, w.p, x.k)) * 100, 1), "Prüfe die Grenze des Gegenereignisses: Welche Werte gehören zu „weniger als“ der Grenze?", "Das Gegenereignis endet an einer anderen Stelle.", "Schreibe die Trefferzahlen des Gegenereignisses auf.")] }))],
      `Was zählt G bei ${w.pPct} %: Treffer oder Nieten?`, pc1(x.v * 100),
      [wl("Rechnen", `Die Zahl der passenden ${c.unit} ist binomialverteilt mit n = ${x.n} und p = ${pTxt(w.p)}.`, repChain(F("ge", x.k), x.n, w.p, 1, true, "G"))]);
    st.hintRetry = `Mit p = ${pTxt(w.p)}, n = ${x.n} und k = ${x.k - 1} zeigt der Rechner ${f4(binomCdf(x.n, w.p, x.k - 1))}. Welcher Anteil gehört dann zu „mindestens ${x.k}“?`;
    return st;
  };
  const better = A.v > B.v ? "A" : "B";
  const opts = [`Ereignis A ist wahrscheinlicher.`, `Ereignis B ist wahrscheinlicher.`];
  const s3 = step("Welches Ereignis ist wahrscheinlicher?", [choiceFixed(opts, [better === "A" ? 0 : 1], { [better === "A" ? 1 : 0]: "Vergleiche die beiden Prozentwerte." })], `Vergleiche die Prozentwerte für A (${A.n} Versuche) und B (${B.n} Versuche).`, opts[better === "A" ? 0 : 1],
    [wl("Vergleich", `Die größere Wahrscheinlichkeit gehört zu Ereignis ${better}.`, `P(A)\\approx ${pcx1(A.v * 100)}\\quad\\text{und}\\quad P(B)\\approx ${pcx1(B.v * 100)}`)]);
  return { intro, steps: [val(A, "A"), val(B, "B"), s3], context: `sach3a ${c.id}` };
}

function sachAussage(rng: Rng): Draft {
  const sure = rng() < 0.25;
  const target = rng() < 0.65;
  const w = retry(() => {
    const c = pick(rng, GOOD);
    const pPct = pick(rng, c.ps);
    const p = sideP(pPct, "miss");
    const n = randInt(rng, 16, 36);
    const thr = pick(rng, [0.8, 0.9, 0.95]);
    const k = n - randInt(rng, 1, 4);
    const f = F("ge", k);
    const v = formValue(f, n, p);
    if (!repSafe(repOf(f), n, p, 1, true)) return null;
    if (sure) return v > 0.4 && v < 0.99 ? { c, pPct, p, n, k, v, thr } : null;
    return Math.abs(v - thr) > 0.035 && v > 0.3 && v < 0.99 && (v >= thr) === target ? { c, pPct, p, n, k, v, thr } : null;
  });
  const c = w.c, L = "G";
  const claim = sure ? `Es ist sicher: ${cap(formWords(F("ge", w.k)))} der ${w.n} ${c.unit} ${c.missVerb}.` : `Mit mindestens ${pctPlain(w.thr)} Wahrscheinlichkeit gilt: ${cap(formWords(F("ge", w.k)))} der ${w.n} ${c.unit} ${c.missVerb}.`;
  const intro = [text(`${c.rate(`${w.pPct} %`)} Es wird behauptet: „${claim}“ Die Zufallsgröße ${L} ist ${c.yCount}.`)];
  const fcs = retry(() => formOptions(rng, F("ge", w.k), w.n, nativeCands(w.k).filter((x) => x.kind !== "btw" && (!sameSet(x, F("ge", w.k), w.n) || formTex(x) === formTex(F("ge", w.k))))));
  const all = shuffle(rng, [{ f: fcs.right, ok: true }, ...fcs.wrong.map((x) => ({ f: x, ok: false }))]);
  const s1 = step("Mit welchem Ereignis lässt sich die Behauptung prüfen?", [{ t: "choice", options: all.map((x) => `$${formTex(x.f, L)}$`), answer: [all.findIndex((x) => x.ok)], mistakes: all.flatMap((x, i) => { if (x.ok) return []; const b = boundaryFeedback(formSet(F("ge", w.k), w.n), formSet(x.f, w.n)); return [{ option: i, message: b.message, why: b.why, next: "Schreibe die Trefferzahlen des Ereignisses der Reihe nach auf.", tag: "Grenze verschoben" }]; }) }],
    `Gehört die Trefferzahl ${w.k} selbst noch zum Ereignis?`, formText(fcs.right, L), [wl("Ereignis", "Die Behauptung nennt das Ereignis.", formTex(fcs.right, L))]);
  s1.hintRetry = `Die Trefferzahl ${w.k} gehört dazu. Welche Schreibweise sagt das aus?`;
  const f = F("ge", w.k);
  const rep = repOf(f);
  const s2 = step("Berechne die Wahrscheinlichkeit in Prozent. Runde auf Zehntel Prozent.", [text(`${formText(f, L)} = `, nf(w.v * 100, { round: 1, unit: "%", mistakes: [pm(roundDec((1 - w.v) * 100, 1), "Das ist die Wahrscheinlichkeit des Gegenereignisses.", "Das Ereignis ist das Gegenteil davon.", "Prüfe, ob du das Ereignis berechnest."), pm(roundDec((1 - binomCdf(w.n, w.p, rep.kind === "compl" ? rep.c + 1 : 0)) * 100, 1), "Prüfe die Grenze des Gegenereignisses: Welche Werte gehören zu „weniger als“ der Grenze?", "Das Gegenereignis endet an einer anderen Stelle.", "Schreibe die Trefferzahlen des Gegenereignisses auf.")] }))],
    `Führe „mindestens ${w.k}“ auf P(G ≤ …) zurück. Welchen Wert zeigt der Rechner bei n = ${w.n}?`, pc1(w.v * 100), [wl("Rechnen", "Wert des Gegenereignisses von 1 abziehen.", repChain(f, w.n, w.p, 1, true, L))]);
  s2.hintRetry = `Der Rechnerwert für P(G ≤ ${w.k - 1}) ist ${f4(binomCdf(w.n, w.p, w.k - 1))}. Ziehe ihn von 1 ab.`;
  const holds = sure ? false : w.v >= w.thr;
  const o = holds
    ? [`Die Aussage stimmt: ${pc1(w.v * 100)} sind mindestens ${pctPlain(w.thr)}.`, `Die Aussage stimmt nicht: ${pc1(w.v * 100)} sind weniger als ${pctPlain(w.thr)}.`]
    : sure ? [`Die Aussage stimmt: ${pc1(w.v * 100)} sind sehr viel.`, `Die Aussage stimmt nicht: „sicher“ hieße 100 %, hier sind es ${pc1(w.v * 100)}.`]
      : [`Die Aussage stimmt: ${pc1(w.v * 100)} sind mindestens ${pctPlain(w.thr)}.`, `Die Aussage stimmt nicht: ${pc1(w.v * 100)} sind weniger als ${pctPlain(w.thr)}.`];
  const rightIdx = holds ? 0 : 1;
  const s3 = step("Stimmt die Behauptung?", [choiceFixed(o, [rightIdx], { [1 - rightIdx]: sure ? "Auch eine hohe Wahrscheinlichkeit ist nicht „sicher“: Sicher bedeutet 100 %." : "Vergleiche die berechnete Wahrscheinlichkeit mit der genannten Grenze." })],
    sure ? "„Sicher“ bedeutet Wahrscheinlichkeit 1. Ist das hier der Fall?" : `Liegt die berechnete Wahrscheinlichkeit über oder unter ${pctPlain(w.thr)}?`, o[rightIdx], [wl("Urteil", sure ? "Die Wahrscheinlichkeit ist kleiner als 100 %." : holds ? "Die Wahrscheinlichkeit erreicht die genannte Grenze." : "Die Wahrscheinlichkeit liegt unter der genannten Grenze.", `${formTex(f, L)}\\approx ${pcx1(w.v * 100)}`)]);
  s3.hintRetry = `Der berechnete Wert ist ${pc1(w.v * 100)}${sure ? "" : `, die Grenze ist ${pctPlain(w.thr)}`}. Welcher Satz passt dazu?`;
  return { intro, steps: [s1, s2, s3], context: `sach3b ${c.id} ${sure ? "sicher" : "grenze"}` };
}
export const sachBlock: BlockDef = blkSafe("binkum-sachkontext", (level, rng) => (level === 1 ? sachStufe1(rng) : level === 2 ? sachStufe2(rng) : sachStufe3(rng)));
const pctPlain = (v: number): string => `${dt(roundDec(v * 100, 1))} %`;

// ===========================================================================
// binkum-reihenfolge-ereignisse

const numWord = (k: number, fem = false): string => ["null", fem ? "eine" : "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"][k] ?? String(k);
const ratText = (r: Rat): string => (r.d === 1 ? String(r.n) : `${r.n}/${r.d}`);

interface Pfade { text: string; paths: number; hits: number; nieten: number; n: number; why: string }
const nw = (k: number): string => numWord(k);
function pfadeStufe1(rng: Rng): Draft {
  const pr = pick(rng, [rat(1, 2), rat(1, 3), rat(2, 3)]);
  const n = randInt(rng, 4, 6);
  const q = rSub(R1, pr);
  const kind = pick(rng, ["A", "B", "B", "D", "D", "E"] as const);
  let spec: Pfade;
  if (kind === "A") { const j = randInt(rng, 2, n - 1); spec = { text: `Die ersten ${nw(j)} Versuche sind Treffer, alle übrigen Versuche sind Nieten.`, paths: 1, hits: j, nieten: n - j, n, why: "Das Ereignis legt jeden Versuch fest." }; }
  else if (kind === "B") { const j = randInt(rng, 1, n - 2); const m = n - j; spec = { text: `${j === 1 ? "Der erste Versuch ist ein Treffer" : `Die ersten ${nw(j)} Versuche sind Treffer`}. In den übrigen ${nw(m)} Versuchen gibt es genau einen Treffer.`, paths: m, hits: j + 1, nieten: n - j - 1, n, why: `Der einzelne Treffer kann auf jeden der ${m} freien Plätze fallen.` }; }
  else if (kind === "E") spec = { text: "Der erste und der letzte Versuch sind Treffer. Unter den Versuchen dazwischen gibt es genau eine Niete, alle anderen sind Treffer.", paths: n - 2, hits: n - 1, nieten: 1, n, why: `Die einzelne Niete kann auf jeden der ${n - 2} Plätze zwischen dem ersten und dem letzten Versuch fallen.` };
  else { const j = randInt(rng, 1, n - 2); const m = n - j; spec = { text: `${j === 1 ? "Der letzte Versuch ist eine Niete" : `Die letzten ${nw(j)} Versuche sind Nieten`}. In den übrigen ${nw(m)} Versuchen gibt es genau einen Treffer.`, paths: m, hits: 1, nieten: n - 1, n, why: `Der einzelne Treffer kann auf jeden der ${m} freien Plätze fallen.` }; }
  const pt = (r: Rat) => (r.d === 1 ? String(r.n) : `\\left(\\frac{${r.n}}{${r.d}}\\right)`);
  const pw = (r: Rat, e: number) => (e === 1 ? pt(r) : `${pt(r)}^{${e}}`);
  const val = rMul(rat(spec.paths), rMul(rPow(pr, spec.hits), rPow(q, spec.nieten)));
  const noCoef = rMul(rPow(pr, spec.hits), rPow(q, spec.nieten));
  const intro = [text(`Ein Zufallsexperiment wird ${nw(n)}mal nacheinander durchgeführt. In jedem Versuch ist die Trefferwahrscheinlichkeit ${ratText(pr)}; die Versuche sind unabhängig. Ereignis: ${spec.text}`)];
  const wrongPaths = binomCoef(n, spec.hits);
  const s1 = step("Wie viele Folgen aus Treffern und Nieten gehören zum Ereignis?", [text("Anzahl der Folgen: ", nf(spec.paths, { mistakes: [pm(wrongPaths, "Ein Teil der Versuche ist schon festgelegt: Wie viele Möglichkeiten bleiben noch?", "Nicht jede Anordnung der Treffer passt zum Ereignis.", "Schreibe die Folgen auf, die zum Ereignis passen.")] }))],
    `Bei ${nw(n)} Versuchen mit Trefferwahrscheinlichkeit ${ratText(pr)}: Welche Plätze sind schon festgelegt, welche bleiben frei?`, `${spec.paths}`, [wl("Folgen", spec.why, `\\text{Folgen: }${spec.paths}`)]);
  s1.hintRetry = spec.paths === 1
    ? "Kein Platz ist frei. Wie viele Folgen gibt es dann?"
    : n - spec.paths === spec.paths
      ? "Genauso viele Versuche sind festgelegt wie frei. Wie viele freie Plätze sind es?"
      : `Schon ${n - spec.paths} Versuche sind durch das Ereignis festgelegt. Wie viele Plätze bleiben frei?`;
  const swap = (x: number, y: number): Mistake[] => (x === y ? [] : [pm(y, "Welche Zahl gehört zu den Treffern, welche zu den Nieten?", "Jeder Treffer bringt den Faktor p, jede Niete den Faktor 1 − p.", "Zähle erst die Treffer und die Nieten.")]);
  const s2 = step("Ergänze die Rechnung für die Wahrscheinlichkeit.", [fml(["P=", nf(spec.paths), `\\cdot ${pt(pr)}^{`, nf(spec.hits, { mistakes: swap(spec.hits, spec.nieten) }), `}\\cdot ${pt(q)}^{`, nf(spec.nieten, { mistakes: swap(spec.nieten, spec.hits) }), "}"])],
    `Ein Treffer zählt ${ratText(pr)}, eine Niete ${ratText(q)}. Jede Folge hat dieselbe Wahrscheinlichkeit.`, `${spec.paths} · p^${spec.hits} · (1−p)^${spec.nieten}`.replace("^1 ", " "),
    [wl("Ansatz", "Zahl der Folgen mal Wahrscheinlichkeit einer Folge.", `P=${spec.paths}\\cdot ${pw(pr, spec.hits)}\\cdot ${pw(q, spec.nieten)}`)]);
  const s3 = step("Berechne die Wahrscheinlichkeit als Bruch.", [{ t: "text", parts: ["P = ", bf(val, [[noCoef, "Es fehlt die Zahl der Folgen."]])] }],
    `Setze für einen Treffer ${ratText(pr)} und für eine Niete ${ratText(q)} ein. Wie oft kommt jeder Faktor vor?`, `${val.n}/${val.d}`,
    [wl("Rechnen", "Zähler und Nenner getrennt multiplizieren.", `P=${spec.paths}\\cdot ${pw(pr, spec.hits)}\\cdot ${pw(q, spec.nieten)}=\\frac{${val.n}}{${val.d}}`)]);
  if (spec.paths > 1 && !f4(noCoef.n / noCoef.d).includes(String(val.n)) && !f4(noCoef.n / noCoef.d).includes(String(val.d))) s3.hintRetry = `Eine einzelne Folge hat die Wahrscheinlichkeit ${f4(noCoef.n / noCoef.d)}. Multipliziere diesen Wert mit der Zahl der Folgen.`;
  return { intro, steps: [s1, s2, s3], context: `ord1 ${kind}` };
}

function pfadeStufe2(rng: Rng): Draft {
  const w = retry(() => {
    const n = randInt(rng, 6, 10), L = randInt(rng, 2, 3);
    const p = pick(rng, [0.2, 0.3, 0.4, 0.6, 0.7, 0.8]);
    const block = pick(rng, ["hit", "miss"] as const);
    const paths = n - L + 1;
    const T = block === "hit" ? L : n - L, Ni = block === "hit" ? n - L : L;
    const v = paths * p ** T * (1 - p) ** Ni;
    return v >= 0.01 && v <= 0.45 && edgeDist(v, 3) > 0.05 ? { n, L, p, block, paths, T, Ni, v } : null;
  });
  const { n, L, p, block, paths, T, Ni, v } = w;
  const q = Math.round((1 - p) * 10) / 10;
  const bw = block === "hit" ? "Treffern" : "Nieten";
  const ow = block === "hit" ? "Nieten" : "Treffer";
  const intro = [text(`Ein Zufallsexperiment wird ${nw(n)}mal nacheinander durchgeführt. In jedem Versuch ist die Trefferwahrscheinlichkeit ${pTxt(p)}; die Versuche sind unabhängig. Ereignis: Genau ${numWord(L)} ${bw} stehen unmittelbar hintereinander, alle übrigen Versuche sind ${ow}.`)];
  const s1 = step("Wie viele Folgen aus Treffern und Nieten gehören zum Ereignis?", [text("Anzahl der Folgen: ", nf(paths, { mistakes: [pm(binomCoef(n, L), `Hier müssen die ${block === "hit" ? "Treffer" : "Nieten"} nebeneinander stehen. Nicht jede Anordnung zählt.`, "Nur die Lage des Blocks ist frei.", `Wo kann die Folge aus ${numWord(L)} ${bw} beginnen?`)] }))],
    `Bei Trefferwahrscheinlichkeit ${pTxt(p)}: An wie vielen der ${nw(n)} Stellen kann die Folge aus ${numWord(L)} ${bw} beginnen?`, `${paths}`, [wl("Folgen", `Der Block aus ${numWord(L)} ${bw} kann an den Plätzen 1 bis ${paths} beginnen.`, `${n}-${L}+1=${paths}`)]);
  s1.hintRetry = `Der Block belegt ${L} der ${n} Plätze. Wie viele Startstellen bleiben dann?`;
  const swap = (x: number, y: number): Mistake[] => (x === y ? [] : [pm(y, "Welche Zahl gehört zu den Treffern, welche zu den Nieten?", "Jeder Treffer bringt den Faktor p, jede Niete den Faktor 1 − p.", "Zähle erst die Treffer und die Nieten.")]);
  const s2 = step("Ergänze die Rechnung für die Wahrscheinlichkeit.", [fml(["P=", nf(paths), `\\cdot ${dx(p)}^{`, nf(T, { mistakes: swap(T, Ni) }), `}\\cdot ${dx(q)}^{`, nf(Ni, { mistakes: swap(Ni, T) }), "}"])],
    `Bei ${nw(n)} Versuchen und Trefferwahrscheinlichkeit ${pTxt(p)}: Wie viele Treffer und wie viele Nieten kommen in der Rechnung vor?`, `${paths} · ${dt(p)}^${T} · ${dt(q)}^${Ni}`,
    [wl("Ansatz", "Zahl der Folgen mal Wahrscheinlichkeit einer Folge.", `P=${paths}\\cdot ${dx(p)}^{${T}}\\cdot ${dx(q)}^{${Ni}}`)]);
  const s3 = step("Berechne die Wahrscheinlichkeit. Runde auf Tausendstel.", [text("P = ", nf(v, { round: 3, mistakes: [pm(roundDec(p ** T * q ** Ni, 3), "Es fehlt die Zahl der Folgen.", "Jede Folge hat diese Wahrscheinlichkeit.", "Multipliziere mit der Zahl der Folgen."), pm(roundDec(binomCoef(n, L) * p ** T * q ** Ni, 3), "Hier stehen die Blöcke nebeneinander: Die Zahl der Folgen ist kleiner.", "Es zählen nur Folgen mit nebeneinander stehendem Block.", "Verwende die Zahl der Folgen aus dem ersten Schritt.")].filter((m) => m.value > 0 && m.value < 1) }))],
    `Multipliziere die Zahl der Folgen mit den Potenzen von ${pTxt(p)} und 1 − ${pTxt(p)}.`, fx(v, 3), [wl("Rechnen", "Zahl der Folgen mal die beiden Potenzen.", `P=${paths}\\cdot ${dx(p)}^{${T}}\\cdot ${dx(q)}^{${Ni}}\\approx ${tx(v, 3)}`)]);
  if (!f4(p ** T * q ** Ni).includes(fx(v, 3))) s3.hintRetry = `Eine einzelne Folge hat die Wahrscheinlichkeit ${f4(p ** T * q ** Ni)}. Wie viele Folgen gehören zum Ereignis?`;
  return { intro, steps: [s1, s2, s3], context: `ord2 ${block}` };
}

type SubEv = { kind: "maxMiss" | "minHit" | "exact"; j: number };
const subWords = (e: SubEv, m: number): string => (e.kind === "maxMiss" ? `höchstens ${e.j === 1 ? "eine Niete" : `${numWord(e.j)} Nieten`}` : e.kind === "minHit" ? `mindestens ${e.j === 1 ? "ein Treffer" : `${numWord(e.j)} Treffer`}` : `genau ${numWord(e.j)} ${e.j === 1 ? "Treffer" : "Treffer"}`) + (m < 0 ? "" : "");
const subVal = (e: SubEv, m: number, p: number): number => (e.kind === "maxMiss" ? binomRange(m, p, m - e.j, m) : e.kind === "minHit" ? binomRange(m, p, e.j, m) : binomPmf(m, p, e.j));
const subWrong = (e: SubEv, m: number, p: number): { v: number; msg: string }[] => (e.kind === "maxMiss"
  ? [{ v: binomCdf(m, p, e.j), msg: "Gezählt werden die Nieten, nicht die Treffer: Wie viele Treffer sind dann mindestens dabei?" }, { v: binomRange(m, p, m - e.j + 1, m), msg: "Prüfe die Grenze: Zu „höchstens“ gehört auch die genannte Zahl an Nieten." }]
  : e.kind === "minHit"
    ? [{ v: binomRange(m, p, e.j + 1, m), msg: "Prüfe die Grenze: Zu „mindestens“ gehört die genannte Zahl selbst." }, { v: binomCdf(m, p, e.j), msg: "Das ist die Wahrscheinlichkeit für „höchstens“. Gefragt ist „mindestens“." }]
    : [{ v: p ** e.j * (1 - p) ** (m - e.j), msg: "Es fehlt die Zahl der Möglichkeiten, die Treffer in diesem Block zu verteilen." }, { v: binomCdf(m, p, e.j), msg: "Das ist die Wahrscheinlichkeit für „höchstens“. Gefragt ist „genau“." }]);
const subRep = (e: SubEv, m: number, p: number): { tex: string; v4: number; v: number } => {
  const v = subVal(e, m, p);
  const lo = e.kind === "maxMiss" ? m - e.j : e.kind === "minHit" ? e.j : e.j;
  const tex = e.kind === "exact" ? `P(X=${e.j})\\approx ${t4(v)}` : `P(X\\ge ${lo})=1-P(X\\le ${lo - 1})\\approx ${t4(v)}`;
  return { tex, v4: r4(v), v };
};

function pfadeStufe3(rng: Rng): Draft {
  const w = retry(() => {
    const n = pick(rng, [8, 10, 12]);
    const m1 = randInt(rng, 3, 5), m2 = randInt(rng, 3, 5);
    if (m1 + m2 > n) return null;
    const p = pick(rng, [0.6, 0.7, 0.75, 0.8]);
    const e1: SubEv = { kind: pick(rng, ["maxMiss", "minHit", "exact"] as const), j: 0 };
    const e2: SubEv = { kind: pick(rng, ["maxMiss", "minHit", "exact"] as const), j: 0 };
    if (e1.kind === e2.kind) return null;
    e1.j = e1.kind === "maxMiss" ? randInt(rng, 1, 2) : e1.kind === "minHit" ? randInt(rng, 2, m1 - 1) : randInt(rng, m1 - 2, m1 - 1);
    e2.j = e2.kind === "maxMiss" ? randInt(rng, 1, 2) : e2.kind === "minHit" ? randInt(rng, 2, m2 - 1) : randInt(rng, m2 - 2, m2 - 1);
    const v1 = subVal(e1, m1, p), v2 = subVal(e2, m2, p);
    if (v1 < 0.15 || v2 < 0.15 || v1 > 0.97 || v2 > 0.97) return null;
    const prod = v1 * v2, prod4 = r4(v1) * r4(v2);
    if (prod < 0.08 || edgeDist(prod, 3) < 0.05 || roundDec(prod, 3) !== roundDec(prod4, 3)) return null;
    if (edgeDist(v1, 3) < 0.05 || edgeDist(v2, 3) < 0.05) return null;
    return { n, m1, m2, p, e1, e2, v1, v2 };
  });
  const { n, m1, m2, p, e1, e2, v1, v2 } = w;
  const free = n - m1 - m2;
  const intro = [text(`Ein Zufallsexperiment wird ${nw(n)}mal nacheinander durchgeführt. In jedem Versuch ist die Trefferwahrscheinlichkeit ${pTxt(p)}; die Versuche sind unabhängig. Ereignis: In den ersten ${nw(m1)} Versuchen gibt es ${subWords(e1, m1)}, und in den letzten ${nw(m2)} Versuchen gibt es ${subWords(e2, m2)}.${free > 0 ? ` Für die übrigen ${nw(free)} Versuche gibt es keine Bedingung.` : ""}`)];
  const opts = [
    { t: "Die beiden Teile betreffen verschiedene Versuche: Die Wahrscheinlichkeiten werden multipliziert.", ok: true, m: "" },
    { t: "Die beiden Teile sind Alternativen: Die Wahrscheinlichkeit ist die Summe der beiden Werte.", ok: false, m: "Beide Teilereignisse müssen gleichzeitig eintreten: Es sind Schritte nacheinander, keine Alternativen." },
    { t: `Das Ganze ist ein einziges Binomialereignis: Man rechnet einmal mit allen ${n} Versuchen gemeinsam.`, ok: false, m: "Für die Versuche gelten verschiedene Bedingungen: Die Teile müssen getrennt betrachtet werden." },
    { t: "Nur der unsicherere Teil zählt: Das Ergebnis ist die kleinere der beiden Wahrscheinlichkeiten.", ok: false, m: "Beide Teilereignisse müssen eintreten: Das Ergebnis ist kleiner als jede einzelne Wahrscheinlichkeit." },
  ];
  const all = shuffle(rng, opts);
  const s1 = step("Wie berechnet man die Wahrscheinlichkeit des gesamten Ereignisses?", [{ t: "choice", options: all.map((o) => o.t), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }],
    `Betreffen die ${m1} ersten und die ${m2} letzten Versuche dieselben Stellen?`, opts[0].t, [wl("Zerlegung", "Die Versuche der beiden Teile sind unabhängig voneinander.", `P=P_{1}\\cdot P_{2}`)]);
  const mk1 = (e: SubEv, m: number, val: number, name: string, place: string) => {
    const st = step(`Bestimme die Wahrscheinlichkeit für die ${place} ${m} Versuche. Runde auf Tausendstel.`, [text(`${name} = `, nf(val, { round: 3, mistakes: subWrong(e, m, p).filter((x) => roundDec(x.v, 3) !== roundDec(val, 3) && x.v > 0).map((x) => pm(x.v, x.msg, "Die Bedingung wird anders gelesen.", "Lies die Bedingung noch einmal genau.")) }))],
      `Führe „${subWords(e, m)}“ auf eine Trefferzahl unter den ${m} Versuchen zurück.`, fx(val, 3), [wl("Rechnen", `In ${m} Versuchen: ${subWords(e, m)}.`, subRep(e, m, p).tex)]);
    st.hintRetry = e.kind === "maxMiss"
      ? `„Höchstens ${e.j} Nieten“ heißt mindestens ${m - e.j} Treffer. Rechne mit 1 − P(X ≤ ${m - e.j - 1}).`
      : e.kind === "minHit" ? `„Mindestens ${e.j} Treffer“ heißt: Rechne mit 1 − P(X ≤ ${e.j - 1}).`
        : `„Genau ${e.j} Treffer“ ist die Einzelwahrscheinlichkeit P(X = ${e.j}). Bestimme sie am Rechner.`;
    return st;
  };
  const s2 = mk1(e1, m1, v1, "P₁", "ersten");
  const s3 = mk1(e2, m2, v2, "P₂", "letzten");
  const prod = v1 * v2;
  const s4 = step("Berechne die Wahrscheinlichkeit des gesamten Ereignisses. Rechne mit den ungerundeten Werten und runde auf Tausendstel.", [text("P = ", nf(prod, { round: 3, mistakes: [pm(roundDec(v1 + v2 - 1, 3), "Die Teilereignisse betreffen verschiedene Versuche: Wahrscheinlichkeiten multiplizieren, nicht addieren.", "Es sind zwei Schritte nacheinander.", "Multipliziere die beiden Werte."), pm(roundDec(v1 + v2, 3), "Wahrscheinlichkeiten sind höchstens 1: Die Teilereignisse betreffen verschiedene Versuche, also multiplizieren.", "Es sind zwei Schritte nacheinander.", "Multipliziere die beiden Werte."), pm(roundDec(Math.min(v1, v2), 3), "Beide Teilereignisse müssen eintreten: Das Ergebnis ist kleiner als jeder einzelne Wert.", "Es sind zwei Schritte nacheinander.", "Multipliziere die beiden Werte.")].filter((x) => x.value > 0) }))],
    `Multipliziere die Werte für die ${m1} ersten und die ${m2} letzten Versuche.`, fx(prod, 3),
    [wl("Ergebnis", "Die beiden Teilwahrscheinlichkeiten werden multipliziert.", aligned([`P_{1}&=${tx(v1, 4)}`, `P_{2}&=${tx(v2, 4)}`, `P&=P_{1}\\cdot P_{2}\\approx ${t4(v1)}\\cdot ${t4(v2)}\\approx ${tx(prod, 3)}`]))]);
  s4.hintRetry = `P₁ ≈ ${fx(v1, 3)} und P₂ ≈ ${fx(v2, 3)}. Welche Rechnung verbindet die beiden Werte?`;
  return { intro, steps: [s1, s2, s3, s4], context: `ord3 ${e1.kind}${e2.kind}` };
}
export const reihenfolgeBlock: BlockDef = blkSafe("binkum-reihenfolge-ereignisse", (level, rng) => (level === 1 ? pfadeStufe1(rng) : level === 2 ? pfadeStufe2(rng) : pfadeStufe3(rng)));

