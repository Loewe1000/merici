// Jahrgang 12/13 · Kapitel 9.3 (Datei a, Teil 1): binform-faktoren-erklaeren, binform-term-aufstellen, binform-berechnen-exakt.
// Siehe scratchpad q/DESIGN-KAP9.md (9.3). Bausteine: util-k12-k9.ts, util-k12-k9a.ts, util-k12-k8.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import {
  type MOpt, type Rat, type WrongFrac,
  bf, blk, choiceOpts, fml, mcqMulti, nf, pick, pm, randInt, rat, R1, until, retry, rEq, rMul, rPow, rSub, shuffle,  tableOf, text, wl, mt,
} from "./util-k12-k8";
import { BANNED_PCT, LIFE, binomCoef, binomPmf, devOf, eventMiss, eventSentence, kNear, kNearOpt, lifeOf } from "./util-k12-k9";
import { cntTex, dText, dTex, fr, frPow, frText, potFm, step } from "./util-k12-k9a";
import { keyless } from "@schule/luecken/src/content/helpers";

/**
 * Bild des Zufallsgeräts, wenn es ein Kreisel (8 gleich große Felder, Trefferfelder blau) oder ein Glücksrad (farbiger Sektor
 * mit dem Winkel aus dem Text, Rest weiß, ohne Winkelangabe im Bild) ist; sonst null. Gelesen aus Einleitungssatz und
 * Trefferwort des Geräts (devOf bzw. Sit). Zählt nicht zum Fingerabdruck.
 */
export function devWheel(dev: { id: string; hitPl: string }, lead: string): Content | null {
  if (dev.id === "kreisel") {
    const hit = (k: number) => (/gerade/.test(dev.hitPl) ? k % 2 === 0 : /Dreien/.test(dev.hitPl) ? k === 3 : /über 6/.test(dev.hitPl) ? k > 6 : false);
    return keyless({ t: "wheel", pointer: true, sectors: [1, 2, 3, 4, 5, 6, 7, 8].map((k) => ({ color: hit(k) ? "blue" : "white", label: String(k) })) });
  }
  if (dev.id === "rad") {
    const m = /einen (blau|rot|grün|gelb)en Sektor mit dem Mittelpunktswinkel (\d+)°/.exec(lead);
    if (!m) return null;
    const color = ({ blau: "blue", rot: "coral", "grün": "green", gelb: "yellow" } as const)[m[1] as "blau" | "rot" | "grün" | "gelb"];
    const deg = Number(m[2]);
    return keyless({ t: "wheel", pointer: true, sectors: [{ color, weight: deg }, { color: "white", weight: 360 - deg }] });
  }
  return null;
}
/** Einleitung mit Gerätebild (falls vorhanden) */
export const withWheel = (intro: Content[], dev: { id: string; hitPl: string }, lead: string): Content[] => {
  const pic = devWheel(dev, lead);
  return pic ? [...intro, pic] : intro;
};

type Draft = ReturnType<BlockDef["generate"]>;
const baseDec = (p: number): string => dTex(p);
const lifeNoBan = LIFE.map((c) => ({ ...c, ps: c.ps.filter((v) => !BANNED_PCT.includes(v)) }));
const tafelOf = (n: number): Content => tableOf([["Treffer k"], ["Anzahl der Folgen"]], Array.from({ length: n + 1 }, (_, k) => [[String(k)], [String(binomCoef(n, k))]]));

// ===========================================================================
// binform-faktoren-erklaeren

function faktorenStufe1(rng: Rng): Draft {
  const dev = devOf(rng);
  const n = randInt(rng, 4, 6);
  const k = randInt(rng, 1, 3);
  const p = dev.p;
  const q = rSub(R1, p);
  const nr = binomCoef(n, k);
  const intro = [text(`${dev.setup(n)} X zählt ${dev.xCount}. Gesucht ist $P(X=${k})$.`)];
  const s1 = step(`Wie viele Folgen mit genau ${k} ${k === 1 ? "Treffer" : "Treffern"} gibt es? Die Tafel zeigt alle Anzahlen für ${n} Durchführungen.`, [tafelOf(n), text("Anzahl der Folgen: ", nf(nr, { mistakes: [{ ...pm(n * k, "Lies die Zeile der Tafel mit der gesuchten Trefferzahl ab.", "Die Tafel nennt die Anzahl der Folgen je Trefferzahl.", "Suche k in der linken Spalte."), tag: "Tafel falsch gelesen", rule: "Die Tafel nennt die Anzahl der Folgen je Trefferzahl." }].filter((m) => m.value !== nr) }))],
    "Welche Zeile der Tafel gehört zu k Treffern?", `${nr} Folgen`,
    [wl("Tafel lesen", `In der Zeile k = ${k} steht die Zahl der Folgen mit ${k} ${k === 1 ? "Treffer" : "Treffern"}.`, `\\binom{${n}}{${k}}=${cntTex(nr, "Folge", "Folgen")}`)]);
  const s2 = step("Wie groß ist die Wahrscheinlichkeit einer einzelnen Folge mit diesen Treffern? Ergänze.", [potFm("P(\\text{eine Folge})=", p, k, n)], "Jede dieser Folgen hat k Treffer und n − k Nieten.", `P = ${frText(p)}^${k} · ${frText(q)}^${n - k}`,
    [wl("Pfadregel", "Jeder Treffer bringt den Faktor p, jede Niete den Faktor 1 − p.", `P(\\text{eine Folge})=${frPow(p, k)}\\cdot ${frPow(q, n - k)}`)]);
  const opts: MOpt[] = [
    { text: "Anzahl der Folgen mal Wahrscheinlichkeit einer Folge", ok: true },
    { text: "Wahrscheinlichkeit einer Folge mal die Trefferzahl k", ok: false, msg: "Mit k multipliziert man nicht: Gefragt ist nach der Zahl der gleichwertigen Folgen." },
    { text: "Anzahl der Folgen plus Wahrscheinlichkeit einer Folge", ok: false, msg: "Die Anzahl der Folgen vervielfacht die Wahrscheinlichkeit. Sie wird nicht addiert." },
    { text: "Wahrscheinlichkeit der Treffer allein, ohne die Nieten", ok: false, msg: "Dann zählt nur eine einzige Reihenfolge. Es gibt aber mehrere." },
  ];
  const s3 = step(`Wie erhält man $P(X=${k})$?`, [choiceOpts(rng, opts)], "Alle diese Folgen haben dieselbe Wahrscheinlichkeit. Wie viele sind es?", "Anzahl der Folgen mal Wahrscheinlichkeit einer Folge",
    [wl("Formel", "Die Wahrscheinlichkeit einer Folge zählt so oft, wie es Folgen gibt.", `P(X=${k})=${nr}\\cdot ${frPow(p, k)}\\cdot ${frPow(q, n - k)}`)]);
  return { intro, steps: [s1, s2, s3], context: `fakt1 ${dev.id} ${n},${k}` };
}

function termTexOf(n: number, k: number, ptex: string, qtex: string): string {
  return `P(X=${k})=\\binom{${n}}{${k}}\\cdot ${ptex}^{${k}}\\cdot ${qtex}^{${n - k}}`;
}

function faktorenStufe2(rng: Rng): Draft {
  const dec = rng() < 0.6;
  let n: number, k: number, ptex: string, qtex: string, ctxText: string, unitWord: string;
  if (dec) {
    const lc = lifeOf(rng, lifeNoBan);
    const c = lc.c;
    n = lc.n;
    k = kNear(rng, n, lc.p / 100, 2, 0.02, n - 2);
    ptex = baseDec(lc.p / 100);
    qtex = baseDec(1 - lc.p / 100);
    unitWord = c.unit;
    ctxText = `${c.rate(`${lc.p} %`)} Man betrachtet ${n} ${c.unit}. Für das Ereignis „${eventSentence(c, n, k).replace(/\.$/, "")}“ wird gerechnet:`;
  } else {
    const dev = devOf(rng);
    n = randInt(rng, 6, 10);
    k = kNear(rng, n, dev.p.n / dev.p.d, 2, 0.03, n - 2);
    ptex = `\\left(${fr(dev.p)}\\right)`;
    qtex = `\\left(${fr(rSub(R1, dev.p))}\\right)`;
    unitWord = dev.trialPl;
    ctxText = `${dev.setup(n)} Gesucht ist die Wahrscheinlichkeit für genau ${k}-mal ${dev.hit}. Man rechnet:`;
  }
  const intro = [text(ctxText), mt(termTexOf(n, k, ptex, qtex))];
  const left = [`$\\binom{${n}}{${k}}$`, `$${ptex}^{${k}}$`, `$${qtex}^{${n - k}}$`];
  const rightTexts = [`Anzahl der Folgen mit ${k} Treffern`, `Wahrscheinlichkeit der ${k} Treffer`, `Wahrscheinlichkeit der ${n - k} Nieten`];
  const order = shuffle(rng, [0, 1, 2]);
  const right = order.map((i) => rightTexts[i]);
  const answer = [0, 1, 2].map((i) => order.indexOf(i));
  const at = (i: number) => order.indexOf(i);
  const s1: Content = {
    t: "match", left, right, answer,
    mistakes: [
      { left: 0, right: at(1), message: "Der Binomialkoeffizient zählt Folgen. Er ist keine Wahrscheinlichkeit." },
      { left: 0, right: at(2), message: "Der Binomialkoeffizient zählt Folgen. Er ist keine Wahrscheinlichkeit." },
      { left: 1, right: at(0), message: "Eine Potenz einer Wahrscheinlichkeit ist selbst eine Wahrscheinlichkeit, keine Anzahl." },
      { left: 2, right: at(0), message: "Eine Potenz einer Wahrscheinlichkeit ist selbst eine Wahrscheinlichkeit, keine Anzahl." },
      { left: 1, right: at(2), message: "Die Basis ohne „1 −“ ist die Wahrscheinlichkeit eines Treffers." },
      { left: 2, right: at(1), message: "Die Basis „1 − p“ gehört zu den Nieten." },
    ],
  };
  const st1 = step("Ordne jedem Faktor seine Bedeutung zu.", [s1], "Was passiert bei den Treffern, was bei den Nieten, was beim Anordnen?", "Binomialkoeffizient: Anzahl, p^k: Treffer, (1 − p)^(n − k): Nieten.",
    [wl("Anzahl der Folgen", `Der Binomialkoeffizient zählt, auf wie viele Arten sich ${k} Treffer auf ${n} Plätze verteilen.`, `\\binom{${n}}{${k}}`), wl("Treffer", `${k} Treffer, jeder mit Wahrscheinlichkeit p.`, `${ptex}^{${k}}`), wl("Nieten", `${n - k} Nieten, jede mit Wahrscheinlichkeit 1 − p.`, `${qtex}^{${n - k}}`)]);
  const st2 = step(`Wie viele der ${n} ${unitWord} sind keine Treffer?`, [text("Nieten: ", nf(n - k, { unit: unitWord, mistakes: [pm(k, "Das ist die Zahl der Treffer.", "Die Hochzahl der ersten Potenz gehört zu den Treffern, die der zweiten zu den Nieten.", "Rechne n minus die Zahl der Treffer.")] }))],
    "Treffer und Nieten ergeben zusammen alle betrachteten Fälle.", `${n - k}`,
    [wl("Nieten", "Alle Fälle abzüglich der Treffer.", `n-k=${n}\\,\\text{${unitWord}}-${k}\\,\\text{${unitWord}}=${n - k}\\,\\text{${unitWord}}`)]);
  return { intro, steps: [st1, st2], context: `fakt2 ${dec} ${n},${k}` };
}

function faktorenStufe3(rng: Rng): Draft {
  const { c, p, n } = lifeOf(rng, lifeNoBan);
  const k = until(() => kNear(rng, n, p / 100, 2, 0.02, n - 2), (x) => x * 2 !== n);
  const pd = p / 100;
  const ptex = baseDec(pd), qtex = baseDec(1 - pd);
  const intro = [text(`${c.rate(`${p} %`)} Man betrachtet ${n} ${c.unit}. Ein Treffer ist ein Fall, auf den der Anteil ${p} % zutrifft. Für eine Wahrscheinlichkeit wird gerechnet:`), mt(`\\binom{${n}}{${k}}\\cdot ${ptex}^{${k}}\\cdot ${qtex}^{${n - k}}`)];
  const pool: { t: string; ok: boolean; msg: string }[] = [
    { t: `Es werden ${n} ${c.unit} betrachtet.`, ok: true, msg: "Diese Aussage stimmt: n steht im Binomialkoeffizienten oben." },
    { t: `Es geht um genau ${k} der ${n} ${c.unit}, bei denen ein Treffer eintritt.`, ok: true, msg: "Diese Aussage stimmt: k steht unten im Binomialkoeffizienten und als Hochzahl bei p." },
    { t: `Die Zahl ${qtex.replace("{,}", ",")} gehört zu den Nicht-Treffern.`, ok: true, msg: "Diese Aussage stimmt: 1 − p ist die Wahrscheinlichkeit eines Nicht-Treffers." },
    { t: `$\\binom{${n}}{${k}}$ ist die Wahrscheinlichkeit, dass genau ${k} der ${n} ${c.unit} Treffer sind.`, ok: false, msg: "(n über k) ist eine Zahl größer als 1: keine Wahrscheinlichkeit." },
    { t: `Die Zahl ${ptex.replace("{,}", ",")} gehört zu den Nicht-Treffern.`, ok: false, msg: "p ist die Wahrscheinlichkeit eines Treffers, nicht eines Nicht-Treffers." },
    { t: `Die Hochzahl ${n - k} steht für die Zahl der Treffer.`, ok: false, msg: "Die Hochzahl bei 1 − p ist die Zahl der Nieten: n − k." },
  ];
  const sel = mcqMulti(rng, pool.filter((x) => x.ok).map((x) => ({ text: x.t, message: x.msg })), pool.filter((x) => !x.ok).map((x) => ({ text: x.t, message: x.msg })), 4, 1, 3)!;
  const rights = pool.filter((x) => x.ok && sel.options.includes(x.t));
  const s1 = step("Welche Aussagen zum Term stimmen? Prüfe jede Aussage Faktor für Faktor.", [sel], "Für jede Aussage: Welcher Faktor steht dahinter, und welche Hochzahl hat er?", rights.length ? `Richtig: ${rights.map((x) => x.t).join(" ")}` : "Keine der Aussagen stimmt.",
    [wl("Term lesen", "Binomialkoeffizient: Anzahl der Möglichkeiten. Erste Potenz: Treffer. Zweite Potenz: Nieten.", `\\binom{${n}}{${k}}\\cdot ${ptex}^{${k}}\\cdot ${qtex}^{${n - k}}`), wl("Auswahl", rights.length ? `Es stimmen: ${rights.map((x) => `„${x.t.replace(/\$/g, "")}“`).join("; ")}` : "Keine Aussage stimmt.")]);
  const s2 = step(`Bei wie vielen der ${n} ${c.unit} tritt kein Treffer ein?`, [text("Nieten: ", nf(n - k, { unit: c.unit, mistakes: [pm(k, "Das ist die Zahl der Treffer.", "Die zweite Potenz gehört zu den Nieten.", "Rechne n minus die Zahl der Treffer.")] }))], "Die Hochzahl der zweiten Potenz sagt es dir.", `${n - k}`,
    [wl("Nieten", "Alle Fälle abzüglich der Treffer.", `n-k=${n}\\,\\text{${c.unit}}-${k}\\,\\text{${c.unit}}=${n - k}\\,\\text{${c.unit}}`)]);
  const right = `Für die Zahl der Möglichkeiten, ${k} der ${n} ${c.unit} als Treffer auszuwählen.`;
  const opts: MOpt[] = [
    { text: right, ok: true },
    { text: `Für die Wahrscheinlichkeit, dass genau ${k} der ${n} ${c.unit} Treffer sind, wenn man alle Möglichkeiten zusammenrechnet.`, ok: false, msg: "(n über k) ist eine Zahl größer als 1: keine Wahrscheinlichkeit." },
    { text: `Für die Zahl der Treffer, die in einer Durchführung höchstens vorkommen können.`, ok: false, msg: `Die Trefferzahl ist k = ${k}, nicht (n über k).` },
    { text: `Für die Wahrscheinlichkeit einer einzelnen Folge mit ${k} Treffern.`, ok: false, msg: "Die Wahrscheinlichkeit einer einzelnen Folge geben die beiden Potenzen an." },
  ];
  const s3 = step(`Wofür steht $\\binom{${n}}{${k}}$ in diesem Term?`, [choiceOpts(rng, opts)], "Wie viele verschiedene Folgen mit k Treffern gibt es?", right,
    [wl("Bedeutung", `Der Binomialkoeffizient zählt die Folgen mit ${k} Treffern.`, `\\binom{${n}}{${k}}=${cntTex(binomCoef(n, k), "Möglichkeit", "Möglichkeiten")}`)]);
  return { intro, steps: [s1, s2, s3], context: `fakt3 ${c.id}` };
}
export const faktorenBlock: BlockDef = blk("binform-faktoren-erklaeren", (level, rng) => (level === 1 ? faktorenStufe1(rng) : level === 2 ? faktorenStufe2(rng) : faktorenStufe3(rng)));

// ===========================================================================
// binform-term-aufstellen

const P_DEC = [0.1, 0.2, 0.25, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9];

function termStufe1(rng: Rng): Draft {
  const n = randInt(rng, 5, 15);
  const k = until(() => randInt(rng, 2, n - 2), (x) => x * 2 !== n);
  const p = pick(rng, P_DEC);
  const q = Math.round((1 - p) * 100) / 100;
  const read = rng() < 0.5;
  if (read) {
    const intro = [text("Gegeben ist der Term einer Wahrscheinlichkeit:"), mt(termTexOf(n, k, baseDec(p), baseDec(q)))];
    const s1 = step("Lies n ab: Wie viele Durchführungen gehören zum Term?", [text("n = ", nf(n, { mistakes: [pm(k, "n ist die Zahl der Versuche insgesamt, nicht der Treffer.", "n steht oben im Binomialkoeffizienten.", "Lies die obere Zahl ab.")] }))], "n steht oben im Binomialkoeffizienten.", `n = ${n}`, [wl("n ablesen", "Die obere Zahl des Binomialkoeffizienten.", `n=${n}`)]);
    const s2 = step("Wie groß ist die Trefferwahrscheinlichkeit p?", [text("p = ", nf(p, { decimal: true, mistakes: [pm(q, "Das ist die Wahrscheinlichkeit einer Niete.", "p gehört zur Potenz mit der Hochzahl k, 1 − p zur Hochzahl n − k.", "Die Hochzahl k steht auch im Binomialkoeffizienten unten.")] }))], "Die Potenz mit der Hochzahl k gehört zu den Treffern.", `p = ${dText(p)}`, [wl("p ablesen", "Die Basis der Potenz mit der Hochzahl k.", `p=${baseDec(p)}`)]);
    const s3 = step("Wie viele Treffer gehören zum Term?", [text("k = ", nf(k, { mistakes: [pm(n - k, "Das ist die Zahl der Nieten.", "k steht unten im Binomialkoeffizienten und als Hochzahl bei p.", "Lies die untere Zahl ab.")] }))], "Die Zahl der Treffer steht unten im Binomialkoeffizienten.", `k = ${k}`, [wl("k ablesen", "Die untere Zahl des Binomialkoeffizienten.", `k=${k}`)]);
    return { intro, steps: [s1, s2, s3], context: `term1 lesen` };
  }
  const intro = [text(`Für eine Bernoulli-Kette gilt: n = ${n}, p = ${dText(p)}, k = ${k}.`)];
  const sw = (x: number, y: number): Mistake[] => (x === y ? [] : [pm(y, "Welche Zahl gehört zu den Treffern, welche zu den Nieten?", "Die Hochzahl bei p ist die Zahl der Treffer, die bei 1 − p die der Nieten.", "Rechne: Treffer k, Nieten n − k.")]);
  const s1 = step("Ergänze den Binomialkoeffizienten im Term für P(X = k).", [fml([`P(X=${k})=\\binom{`, nf(n, { mistakes: [pm(k, "Oben steht n: die Zahl der Versuche.", "Oben im Binomialkoeffizienten steht n.", "Lies n und k aus dem Text ab.")] }), "}{", nf(k, { mistakes: [pm(n, "Unten steht k: die Zahl der Treffer.", "Unten im Binomialkoeffizienten steht k.", "Lies n und k aus dem Text ab.")] }), "}\\cdot\\,\\ldots"])],
    "Die Zahl der Treffer steht unten im Binomialkoeffizienten, nicht oben.", `(${n} über ${k})`,
    [wl("Binomialkoeffizient", `n = ${n} Durchführungen, k = ${k} Treffer.`, `\\binom{${n}}{${k}}`)]);
  const s2 = step("Ergänze die Hochzahl bei p.", [fml([`P(X=${k})=\\binom{${n}}{${k}}\\cdot ${baseDec(p)}^{`, nf(k, { mistakes: sw(k, n - k) }), "}\\cdot\\,\\ldots"])],
    "Die Hochzahl bei p ist die Zahl der Treffer.", `Hochzahl ${k}`, [wl("Treffer", "Jeder Treffer bringt den Faktor p.", `${baseDec(p)}^{${k}}`)]);
  const s3 = step("Ergänze die Hochzahl bei 1 − p.", [fml([`P(X=${k})=\\binom{${n}}{${k}}\\cdot ${baseDec(p)}^{${k}}\\cdot ${baseDec(q)}^{`, nf(n - k, { mistakes: sw(n - k, k) }), "}"])],
    "Wie viele Nieten gibt es?", `Hochzahl ${n - k}`, [wl("Nieten", `Jede der ${n - k} Nieten bringt den Faktor 1 − p.`, `n-k=${n}-${k}=${cntTex(n - k, "Niete", "Nieten")}`), wl("Term", "Alles zusammen:", termTexOf(n, k, baseDec(p), baseDec(q)))]);
  return { intro, steps: [s1, s2, s3], context: `term1 ergaenzen` };
}

function termStufe2(rng: Rng): Draft {
  const dec = rng() < 0.5;
  if (dec) {
    const { c, p, n } = lifeOf(rng, lifeNoBan);
    const k = kNear(rng, n, p / 100, 2, 0.02, n - 2);
    const pd = p / 100, qd = Math.round((1 - pd) * 1000) / 1000;
    const intro = [text(`${c.rate(`${p} %`)} Man betrachtet ${n} ${c.unit}. Gesucht ist die Wahrscheinlichkeit für das Ereignis „${eventSentence(c, n, k).replace(/\.$/, "")}“.`)];
    const s1 = step("Lege die Parameter fest. Was zählt X, wie viele Durchführungen gibt es?", [text("n = ", nf(n, { mistakes: [pm(k, "n ist die Zahl der betrachteten Fälle.", "k ist die Zahl der Treffer.", "Wie viele Fälle werden betrachtet?")] }), ", k = ", nf(k, { mistakes: [pm(n, "k ist die Zahl der Treffer, nicht der betrachteten Fälle.", "Gefragt ist nach genau k Treffern.", "Wie viele Treffer sollen es sein?")] }), ", p = ", nf(pd, { decimal: true, mistakes: [pm(p, "Eine Wahrscheinlichkeit liegt zwischen 0 und 1.", "Prozent werden zu einer Dezimalzahl umgerechnet.", "Teile den Prozentwert durch 100."), pm(qd, "Das ist die Wahrscheinlichkeit für das Gegenteil.", "Treffer ist der Fall, nach dem gefragt ist.", "Lies noch einmal, was ein Treffer ist.")] }))],
      "Was zählt X, und wie viele Fälle werden betrachtet? Vergleiche die Zahlen mit k und n.", `n = ${n}, k = ${k}, p = ${dText(pd)}`,
      [wl("Parameter", `n = ${n} ${c.unit}, k = ${k} ${c.unit}, p = ${p} % = ${dText(pd)}.`, `n=${n}\\,\\text{${c.unit}},\\quad k=${k}\\,\\text{${c.unit}},\\quad p=${p}\\,\\%=${dTex(pd)}`)]);
    const sw = (x: number, y: number): Mistake[] => (x === y ? [] : [pm(y, "Welche Zahl gehört zu den Treffern, welche zu den Nieten?", "Die Hochzahl bei p ist die Zahl der Treffer.", "Treffer k, Nieten n − k.")]);
    const s2 = step("Ergänze den Term.", [fml([`P(X=${k})=\\binom{`, nf(n), "}{", nf(k), `}\\cdot ${baseDec(pd)}^{`, nf(k, { mistakes: sw(k, n - k) }), `}\\cdot ${baseDec(qd)}^{`, nf(n - k, { mistakes: sw(n - k, k) }), "}"])],
      "Binomialkoeffizient oben n, unten k; Hochzahl bei p ist k.", `P(X=${k}) = (${n} über ${k}) · ${dText(pd)}^${k} · ${dText(qd)}^${n - k}`,
      [wl("Term", `Parameter einsetzen; Nieten: n − k = ${n - k} ${c.unit}.`, `P(X=${k})=\\binom{${n}}{${k}}\\cdot ${baseDec(pd)}^{${k}}\\cdot ${baseDec(qd)}^{${n - k}}`)]);
    return { intro, steps: [s1, s2], context: `term2 life ${c.id}` };
  }
  const dev = devOf(rng);
  const n = randInt(rng, 4, 8);
  const k = kNear(rng, n, dev.p.n / dev.p.d, 2, 0.03, n - 2);
  const p = dev.p, q = rSub(R1, p);
  const intro = [text(`${dev.setup(n)} Gesucht ist die Wahrscheinlichkeit für genau ${k}-mal ${dev.hit}.`)];
  const s1 = step("Lege die Parameter fest.", [text("n = ", nf(n, { mistakes: [pm(k, "n ist die Zahl der Durchführungen.", "k ist die Zahl der Treffer.", "Wie oft wird der Versuch durchgeführt?")] }), ", k = ", nf(k, { mistakes: [pm(n, "k ist die Zahl der Treffer, nicht der Durchführungen.", "Gefragt ist nach genau k Treffern.", "Wie viele Treffer sollen es sein?")] }), ", p = ", bf(p, [[q, "Das ist die Wahrscheinlichkeit für das Gegenteil."], [rat(1, n), "Die Trefferwahrscheinlichkeit gehört zu einer einzelnen Durchführung."]]))],
    "Was zählt X, und wie oft wird durchgeführt? Vergleiche die Zahlen mit k und n.", `n = ${n}, k = ${k}, p = ${frText(p)}`,
    [wl("Parameter", `n = ${n} ${dev.trialPl}, k = ${k}, p = ${frText(p)}.`, `n=${n}\\,\\text{${dev.trialPl}},\\quad k=${k},\\quad p=${fr(p)}`)]);
  const msg = "Welche Zahl gehört zu den Treffern, welche zu den Nieten?";
  const sw = (x: number, y: number): Mistake[] => (x === y ? [] : [pm(y, msg, "Die Hochzahl bei p ist die Zahl der Treffer.", "Treffer k, Nieten n − k.")]);
  const s2 = step("Ergänze den Term.", [fml([`P(X=${k})=\\binom{`, nf(n), "}{", nf(k), "}\\cdot\\left(", { fg: p, wrong: [[q, msg]] }, "\\right)^{", nf(k, { mistakes: sw(k, n - k) }), "}\\cdot\\left(", { fg: q, wrong: [[p, msg]] }, "\\right)^{", nf(n - k, { mistakes: sw(n - k, k) }), "}"])],
    "Binomialkoeffizient oben n, unten k; Hochzahl bei p ist k.", `P(X=${k}) = (${n} über ${k}) · ${frText(p)}^${k} · ${frText(q)}^${n - k}`,
    [wl("Term", `Parameter einsetzen; Nieten: n − k = ${n - k}.`, `P(X=${k})=\\binom{${n}}{${k}}\\cdot ${frPow(p, k)}\\cdot ${frPow(q, n - k)}`)]);
  return { intro, steps: [s1, s2], context: `term2 dev ${dev.id}` };
}

function termStufe3(rng: Rng): Draft {
  const { c, p, nn, direct, pHit, k } = retry(() => {
    const lc = lifeOf(rng, lifeNoBan);
    const nn0 = Math.max(lc.n, 12);
    const dir = rng() < 0.5;
    const pd0 = lc.p / 100;
    const ph = dir ? pd0 : Math.round((1 - pd0) * 100) / 100;
    const k0 = kNearOpt(rng, nn0, ph, 3);
    return k0 !== null && k0 * 2 !== nn0 && k0 <= nn0 - 3 ? { c: lc.c, p: lc.p, nn: nn0, direct: dir, pHit: ph, k: k0 } : null;
  });
  const pd = p / 100;
  const qHit = Math.round((1 - pHit) * 100) / 100;
  const pctGiven = p;
  const intro = [text(direct
    ? `${c.rate(`${pctGiven} %`)} Man betrachtet ${nn} ${c.unit}. Gesucht ist die Wahrscheinlichkeit für das Ereignis „${eventSentence(c, nn, k).replace(/\.$/, "")}“.`
    : `${c.rate(`${pctGiven} %`)} Man betrachtet ${nn} ${c.unit}. Gesucht ist die Wahrscheinlichkeit für das Ereignis „${eventMiss(c, nn, k).replace(/\.$/, "")}“.`)];
  const val = (nQ: number, pQ: number, kQ: number) => binomPmf(nQ, pQ, kQ);
  const rightV = val(nn, pHit, k);
  const lines: { t: string; v: number; ok: boolean; msg: string }[] = [
    { t: `n = ${nn}, p = ${dText(pHit)}, k = ${k}`, v: rightV, ok: true, msg: "" },
    { t: `n = ${nn}, p = ${dText(qHit)}, k = ${k}`, v: val(nn, qHit, k), ok: false, msg: "Treffer ist der Fall, nach dem gefragt ist. Prüfe, zu welchem Fall p gehört." },
    { t: `n = ${k}, p = ${dText(pHit)}, k = ${nn}`, v: 0, ok: false, msg: "n ist die Zahl der betrachteten Fälle, k die Zahl der Treffer." },
    { t: `n = ${nn}, p = ${dText(pHit)}, k = ${nn - k}`, v: val(nn, pHit, nn - k), ok: false, msg: "k ist die Zahl der Treffer, die gefragt ist, nicht der Nieten." },
  ];
  const distinct = lines.filter((l) => l.ok || Math.abs(l.v - rightV) > 1e-12 * rightV);
  if (distinct.length < 4) return termStufe3(rng);
  const s1 = step(direct ? "Welche Parameter passen zur Aufgabe?" : "Welche Parameter passen zur Aufgabe? Treffer ist der Fall, nach dem gefragt ist.", [choiceOpts(rng, lines.map((l) => ({ text: l.t, ok: l.ok, msg: l.msg })))], "Treffer ist das, was X zählt. Was zählt X hier?", lines[0].t,
    [wl("Treffer festlegen", direct ? `Treffer: ${c.hitVerb.split(" ")[0] === "sind" ? "der Fall der Aufgabe" : "der gefragte Fall"}, p = ${dText(pHit)}.` : `Gefragt ist nach dem Gegenteil des Falls im Text: p = 1 − ${dText(pd)} = ${dText(pHit)}.`, `p=${direct ? dTex(pHit) : `1-${dTex(pd)}=${dTex(pHit)}`},\\quad n=${nn}\\,\\text{${c.unit}},\\quad k=${k}\\,\\text{${c.unit}}`)]);
  const pp = baseDec(pHit), qq = baseDec(qHit);
  const terms: { t: string; v: number; ok: boolean; msg: string }[] = [
    { t: `$\\binom{${nn}}{${k}}\\cdot ${pp}^{${k}}\\cdot ${qq}^{${nn - k}}$`, v: rightV, ok: true, msg: "" },
    { t: `$\\binom{${nn}}{${k}}\\cdot ${qq}^{${k}}\\cdot ${pp}^{${nn - k}}$`, v: val(nn, qHit, k), ok: false, msg: `Prüfe, welche Basis zu den ${k} Treffern gehört.` },
    { t: `$\\binom{${nn}}{${nn - k}}\\cdot ${pp}^{${nn - k}}\\cdot ${qq}^{${k}}$`, v: val(nn, pHit, nn - k), ok: false, msg: "Die Hochzahl bei p ist die Zahl der Treffer, nicht der Nieten." },
    { t: `$\\binom{${nn}}{${k}}\\cdot (${pp}^{${k}}+${qq}^{${nn - k}})$`, v: binomCoef(nn, k) * (pHit ** k + qHit ** (nn - k)), ok: false, msg: "Die Wahrscheinlichkeiten der Treffer und der Nieten werden multipliziert, nicht addiert." },
    { t: `$${nn}\\cdot ${pp}^{${k}}\\cdot ${qq}^{${nn - k}}$`, v: nn * pHit ** k * qHit ** (nn - k), ok: false, msg: "Die Zahl der Möglichkeiten ist der Binomialkoeffizient, nicht n." },
  ];
  const ok = terms[0];
  const wrongs = shuffle(rng, terms.slice(1).filter((x) => Math.abs(x.v - ok.v) > 1e-12 * ok.v)).slice(0, 3);
  const s2 = step("Welcher Term gehört zur gesuchten Wahrscheinlichkeit?", [choiceOpts(rng, [ok, ...wrongs].map((l) => ({ text: l.t, ok: l.ok, msg: l.msg })))], "Treffer k, Nieten n − k: Welche Basis gehört zu welcher Hochzahl?", `P(X = ${k}) mit n = ${nn}, p = ${dText(pHit)} und k = ${k}`,
    [wl("Term aufstellen", `Treffer: ${k} mit p = ${dText(pHit)}; Nieten: ${nn - k} mit 1 − p = ${dText(qHit)}.`, `P(X=${k})=\\binom{${nn}}{${k}}\\cdot ${pp}^{${k}}\\cdot ${qq}^{${nn - k}}`)]);
  return { intro, steps: [s1, s2], context: `term3 ${c.id} ${direct}` };
}
export const termBlock: BlockDef = blk("binform-term-aufstellen", (level, rng) => (level === 1 ? termStufe1(rng) : level === 2 ? termStufe2(rng) : termStufe3(rng)));

// ===========================================================================
// binform-berechnen-exakt

const P_EX: Rat[] = [rat(1, 3), rat(2, 3), rat(1, 4), rat(3, 4), rat(1, 5), rat(4, 5)];
function exaktBlockOf(level: 1 | 2 | 3, rng: Rng): Draft {
  const dev = devOf(rng, (d) => (level === 1 ? rEq(d.p, rat(1, 2)) : P_EX.some((x) => rEq(x, d.p))));
  const n = level === 1 ? randInt(rng, 3, 5) : level === 2 ? 4 : 5;
  const k = randInt(rng, 1, n - 1);
  const p = dev.p, q = rSub(R1, p);
  const P = rMul(binomCoefR(n, k), rMul(rPow(p, k), rPow(q, n - k)));
  const core = rMul(rPow(p, k), rPow(q, n - k));
  const intro = withWheel([text(`${dev.setup(n)} X zählt ${dev.xCount}. Gesucht ist $P(X=${k})$ als Bruch.`)], dev, dev.setup(n));
  const nr = binomCoef(n, k);
  const fehlerPruefung = (): ReturnType<typeof step> => {
    const opts: MOpt[] = [
      { text: "Der Binomialkoeffizient $\\binom{n}{k}$", ok: true },
      { text: "Die Trefferwahrscheinlichkeit $p$", ok: false, msg: "Sie steht im Term als Basis der ersten Potenz." },
      { text: "Die Nietenwahrscheinlichkeit $1-p$", ok: false, msg: "Sie steht im Term als Basis der zweiten Potenz." },
      { text: "Die Zahl der Nieten $n-k$", ok: false, msg: "Sie steht als Hochzahl der zweiten Potenz." },
    ];
    return step("Mia rechnet: $P(X=k)=p^{k}\\cdot(1-p)^{n-k}$. Welcher Faktor fehlt in ihrem Ansatz?", [choiceOpts(rng, opts)],
      "Vergleiche mit der Formel von Bernoulli: Wie viele Folgen mit genau k Treffern gibt es?", "Der Binomialkoeffizient",
      [wl("Formel", "Zu jeder Trefferzahl gehören mehrere Folgen: Der Binomialkoeffizient zählt sie.", `P(X=k)=\\binom{${n}}{${k}}\\cdot p^{${k}}\\cdot(1-p)^{${n-k}}`)]);
  };
  const s1 = step(`Wie viele Folgen mit genau ${k} ${k === 1 ? "Treffer" : "Treffern"} gibt es? Bestimme $\\binom{${n}}{${k}}$.`, [text(`(${n} über ${k}) = `, nf(nr, { mistakes: [pm(n * k, "(n über k) ist nicht n · k.", "Der Binomialkoeffizient zählt Möglichkeiten.", "Nutze die Formel mit Zähler und Nenner.")].filter((m) => m.value !== nr) }))],
    level === 3 ? "Wie viele Folgen mit genau k Treffern gibt es? Nutze die Formel mit Zähler und Nenner." : "Schreibe den Binomialkoeffizienten als Bruch mit k Faktoren im Zähler.", `${nr}`,
    [wl("Binomialkoeffizient", "Zähler: k Faktoren von n abwärts, Nenner: k!.", `\\binom{${n}}{${k}}=\\frac{${Array.from({ length: k }, (_, i) => n - i).join("\\cdot ")}}{${k === 1 ? "1!" : Array.from({ length: k }, (_, i) => k - i).join("\\cdot ")}}=${cntTex(nr, "Folge", "Folgen")}`)]);
  const wrong2: WrongFrac[] = [[rMul(rPow(p, n - k), rPow(q, k)), "Welche Zahl gehört zu den Treffern, welche zu den Nieten?"]];
  // „mit 1 Treffern“ → „mit einem Treffer“ (keyInstruction: der Fingerabdruck bleibt der der früheren Fassung)
  const s2Text = (fix: boolean) => `Berechne die Wahrscheinlichkeit einer einzelnen Folge mit ${fix && k === 1 ? "einem Treffer" : `${k} Treffern`} und ${n - k} ${n - k === 1 ? "Niete" : "Nieten"} als Bruch.`;
  const s2 = { ...step(s2Text(true), [text("Eine Folge: ", bf(core, wrong2))], "Potenziere Zähler und Nenner getrennt.", `${frText(core)}`,
    [wl("Eine Folge", "Treffer-Potenz mal Nieten-Potenz.", `${frPow(p, k)}\\cdot ${frPow(q, n - k)}=${fr(core)}`)]), ...(k === 1 ? { keyInstruction: s2Text(false) } : {}) };
  const wrong3: WrongFrac[] = [[core, "Der Binomialkoeffizient fehlt noch: Es gibt mehrere Folgen."]];
  const s3 = step(`Berechne $P(X=${k})$ als Bruch.`, [text(`P(X = ${k}) = `, bf(P, wrong3))], "Multipliziere die Zahl der Folgen mit der Wahrscheinlichkeit einer Folge und kürze.", `P(X = ${k}) = ${frText(P)}`,
    [wl("Formel", "Anzahl der Folgen mal Wahrscheinlichkeit einer Folge.", `P(X=${k})=\\binom{${n}}{${k}}\\cdot ${frPow(p, k)}\\cdot ${frPow(q, n - k)}=${nr}\\cdot ${fr(core)}=${fr(P)}`)]);
  return { intro, steps: level === 3 ? [fehlerPruefung(), s1, s2, s3] : [s1, s2, s3], context: `exakt${level} ${dev.id} ${n},${k}` };
}
function binomCoefR(n: number, k: number): Rat { return rat(binomCoef(n, k), 1); }
export const exaktBlock: BlockDef = blk("binform-berechnen-exakt", (level, rng) => exaktBlockOf(level, rng));
