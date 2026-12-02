// Jahrgang 12/13 · Kapitel 8.2 (Agent a): pfad-pfade-zaehlen, pfad-verteilung-aus-baum.
// Siehe scratchpad q/DESIGN-KAP8.md (8.2). Bausteine: util-k12-k8.ts.

import type { BlockDef, Inline, Rng } from "../types";
import {
  type Dist, type MOpt, type WrongFrac,
  aligned, bf, blk, choose, choiceOpts, fml, nTex, nf, pick, pm, range, rMul, rPow, rSub, rText, rTex, rVal, rat,
  sample, step, tabH, tabV, text, treeContent, growTree, pathsOf, wl, until, eurTex, dist,
  prodTex, probPowTex, powTex,
} from "./util-k12-k8";
import { COLOR_PAIRS, SCENES, fracIn } from "./util-k12-k8a-p1";

type Draft = ReturnType<BlockDef["generate"]>;
const EXTRA_PAIRS: [{ w: string; e: string }, { w: string; e: string }][] = [
  [{ w: "rot", e: "rote" }, { w: "grün", e: "grüne" }],
  [{ w: "blau", e: "blaue" }, { w: "gelb", e: "gelbe" }],
  [{ w: "schwarz", e: "schwarze" }, { w: "weiß", e: "weiße" }],
];
const P_SET = [rat(1, 2), rat(1, 3), rat(2, 3), rat(1, 4), rat(3, 4)];

// ===========================================================================
// pfad-pfade-zaehlen

interface EvT { words: string; hits: (k: number) => boolean }
const EVT: EvT[] = [
  { words: "genau ein Treffer", hits: (k) => k === 1 },
  { words: "genau zwei Treffer", hits: (k) => k === 2 },
  { words: "mindestens ein Treffer", hits: (k) => k >= 1 },
  { words: "mindestens zwei Treffer", hits: (k) => k >= 2 },
  { words: "höchstens ein Treffer", hits: (k) => k <= 1 },
  { words: "höchstens zwei Treffer", hits: (k) => k <= 2 },
  { words: "kein Treffer", hits: (k) => k === 0 },
];
const seqOf = (n: number): string[] => range(0, 2 ** n - 1).map((m) => range(0, n - 1).map((i) => ((m >> (n - 1 - i)) & 1 ? "N" : "T")).join(""));
const tCount = (s: string): number => s.split("T").length - 1;

function zaehlenStufe1(rng: Rng): Draft {
  const sc = pick(rng, SCENES);
  const n = pick(rng, [2, 3, 3]);
  const ev = until(() => pick(rng, EVT), (e) => seqOf(n).filter((x) => e.hits(tCount(x))).length < 2 ** n && !(n === 2 && /zwei/.test(e.words) && /höchstens/.test(e.words)));
  const nodes = growTree(n, () => [{ label: "T", p: rat(1, 2) }, { label: "N", p: rat(1, 2) }]);
  const leaves = pathsOf(nodes);
  const hits = leaves.map((pa) => pa.filter((x) => x.label === "T").length);
  const ans = hits.map((h, i) => (ev.hits(h) ? i : -1)).filter((i) => i >= 0);
  const tree = treeContent(nodes, {
    p: () => null,
    pick: ans,
    pickMistakes: hits.map((h, i) => ({ option: i, message: `Auf diesem Pfad gibt es ${h === 0 ? "keinen" : h === 1 ? "einen" : h} Treffer.` })).filter((m) => !ans.includes(m.option)),
  });
  const intro = text(`${sc.neutral(n)} T bedeutet Treffer, N bedeutet kein Treffer.`);
  const s1 = step(`Tippe alle Pfade an, die zu „${ev.words}“ gehören.`, [intro, tree],
    `Der Baum hat ${n} Stufen. Zähle auf jedem Pfad die T: Wie viele müssen es für „${ev.words}“ sein?`, `${ans.length} ${ans.length === 1 ? "Pfad" : "Pfade"}`,
    [wl("Passende Pfade", `Alle Pfade, auf denen die Zahl der T zu „${ev.words}“ passt.`, `\\text{${ans.map((i) => leaves[i].map((x) => x.label).join("")).join(", ")}}`)]);
  s1.hintRetry = `Zähle beim obersten Pfad die T: Es sind ${n === 2 ? "zwei" : "drei"}. Prüfe dann, ob das zu „${ev.words}“ passt.`;
  const s2 = step(`Wie viele Pfade gehören zu „${ev.words}“?`, [intro, treeContent(nodes, { p: () => null }), text("Anzahl: ", nf(ans.length, { mistakes: ans.length > 1 ? [pm(1, "Es gibt mehrere Pfade; wo kann das T stehen?", "Du hast nur einen Pfad gezählt.", "Gehe die Pfade der Reihe nach durch.", 0, "Es gibt mehrere passende Pfade – zähle sie der Reihe nach.")] : [] }))],
    `Der Baum hat ${n} Stufen. Gehe die Pfade der Reihe nach durch und zähle die zu „${ev.words}“ passenden.`, `${ans.length} ${ans.length === 1 ? "Pfad" : "Pfade"}`,
    [wl("Pfade zählen", "Die passenden Pfade der Reihe nach.", `\\text{${ans.length} ${ans.length === 1 ? "Pfad" : "Pfade"}: ${ans.map((i) => leaves[i].map((x) => x.label).join("")).join(", ")}}`)]);
  s2.hintRetry = `Beim obersten Pfad sind es ${n === 2 ? "zwei" : "drei"} T. Prüfe ihn und gehe dann die übrigen Pfade der Reihe nach durch.`;
  return { steps: [s1, s2], context: ev.words };
}

function zaehlenStufe2(rng: Rng): Draft {
  const sc = pick(rng, SCENES);
  const p = pick(rng, P_SET);
  const q = rSub(rat(1), p);
  const k = pick(rng, [1, 2]);
  const patterns = seqOf(3).filter((s) => tCount(s) === k);
  const pat = pick(rng, patterns);
  const path = rMul(rPow(p, k), rPow(q, 3 - k));
  const total = rMul(rat(3), path);
  const intro = text(...sc.scene(fracIn(p), 3), " T bedeutet Treffer, N bedeutet kein Treffer.");
  const wrongP: WrongFrac[] = [[q, "Die Wahrscheinlichkeit eines Treffers ist p, die des Gegenteils 1 − p."]];
  const form = fml([
    `P(\\text{${pat}})=\\left(`, { fg: p, reduce: false, wrong: wrongP }, "\\right)^{", nf(k, { mistakes: [pm(3 - k, "Zähle die T und die N auf dem Pfad.", "Treffer und Nicht-Treffer wurden vertauscht.", "Der Exponent von p ist die Zahl der T.", 0, "Im Exponenten von p steht die Zahl der T auf dem Pfad.")] }),
    "}\\cdot\\left(", { fg: q, reduce: false, wrong: [[p, "Die Wahrscheinlichkeit von N ist 1 − p."]] }, "\\right)^{", nf(3 - k, { mistakes: [pm(k, "Zähle die T und die N auf dem Pfad.", "Treffer und Nicht-Treffer wurden vertauscht.", "Der Exponent von 1 − p ist die Zahl der N.", 0, "Im Exponenten von 1 − p steht die Zahl der N auf dem Pfad.")] }), "}=", { fg: path, wrong: [[total, "Das ist die Wahrscheinlichkeit für alle passenden Pfade zusammen, nicht für einen einzelnen."]] },
  ]);
  const s1 = step(`Berechne die Wahrscheinlichkeit des einen Pfades ${pat}.`, [intro, form],
    `Auf dem Pfad ${pat} steht ${k}-mal T und ${3 - k}-mal N. Welche Wahrscheinlichkeiten gehören dazu?`, `P(${pat}) = ${rText(path, "frac")} – p^k · (1 − p)^(n−k)`,
    [wl("Ein Pfad", `Auf dem Pfad ${pat} steht ${k}-mal T und ${3 - k}-mal N.`, `P(\\text{${pat}})=${prodTex(probPowTex(p, k, "frac"), probPowTex(q, 3 - k, "frac"))}=${rTex(path, "frac")}`)]);
  s1.hintRetry = `Der T-Faktor ist ${rText(p, "frac")} hoch ${k}, also ${rText(rPow(p, k), "frac")}. Multipliziere dann mit dem N-Faktor.`;
  const kW = k === 1 ? "genau ein Treffer" : "genau zwei Treffer";
  const s2 = step(`Wie groß ist die Wahrscheinlichkeit für „${kW}“? Gib sie als Bruch an.`, [intro, text(`P(X = ${k}) = `, bf(total, [[path, "Das ist ein einzelner Pfad. Es gehören mehrere Pfade zu diesem Ereignis."]]))],
    `Zu „${kW}“ gehören 3 Pfade, jeder mit derselben Wahrscheinlichkeit. Wie kommst du auf die Gesamtwahrscheinlichkeit?`, `P(X = ${k}) = ${rText(total, "frac")} – 3 gleich wahrscheinliche Pfade`,
    [wl("Pfade addieren", "3 Pfade mit gleich vielen T: gleiche Wahrscheinlichkeit, also mal 3.", `P(X=${k})=3\\cdot ${rTex(path, "frac")}=${rTex(total, "frac")}`)]);
  s2.hintRetry = `Beginne mit ${k === 1 ? "dem T-Faktor" : "den beiden T-Faktoren"}: ${Array.from({ length: k }, () => rText(p, "frac")).join(" · ")}. Dann kommen die N-Faktoren und die drei Pfade dazu.`;
  return { steps: [s1, s2], context: `n=3 k=${k}` };
}

function zaehlenStufe3(rng: Rng): Draft {
  const sc = pick(rng, SCENES);
  const p = pick(rng, P_SET);
  const q = rSub(rat(1), p);
  const n = 4;
  const k = pick(rng, [1, 2, 3]);
  const all = seqOf(n);
  const right = all.filter((s) => tCount(s) === k);
  const wrong = sample(rng, all.filter((s) => tCount(s) !== k), 10 - right.length);
  const cards = [...right, ...wrong].sort();
  const opts: MOpt[] = cards.map((c) => ({ text: c, ok: tCount(c) === k, msg: tCount(c) === k ? "Dieser Pfad hat genau die verlangte Zahl von Treffern." : `Auf diesem Pfad gibt es ${tCount(c)} Treffer, verlangt sind ${k}.` }));
  const kW = k === 1 ? "genau ein Treffer" : k === 2 ? "genau zwei Treffer" : "genau drei Treffer";
  const intro = text(...sc.scene(fracIn(p), n), " T bedeutet Treffer, N bedeutet kein Treffer.");
  const s1 = step(`Wähle alle Pfade mit „${kW}“.`, [intro, choiceOpts(rng, opts, true, true)],
    `Bei ${n} Versuchen suchst du die Pfade mit ${k === 1 ? "genau einem Treffer" : `genau ${k} Treffern`}. Gehe die Stellen der T der Reihe nach durch.`,
    `${right.length} Pfade: ${right.join(", ")}`,
    [wl("Passende Pfade", `Alle Pfade mit ${k} T und ${n - k} N.`, `\\text{${right.join(", ")}}`)]);
  s1.hintRetry = `Beginne mit dem Pfad, bei dem ${k === 1 ? "das T ganz vorne steht" : `alle ${k} T direkt hintereinander am Anfang stehen`}. Prüfe dann die Pfade, bei denen ein T weiter hinten steht.`;
  const count = choose(n, k);
  const s2 = step(`Wie viele Pfade gehören zu „${kW}“?`, [intro, text("Anzahl: ", nf(count, { mistakes: [pm(1, "Es gibt mehrere Pfade.", "Du hast nur einen Pfad gezählt.", "Zähle systematisch, an welchen Stellen die T stehen können.", 0, "Zähle systematisch, an welchen Stellen die T stehen können.")] }))],
    `Bei ${n} Versuchen und ${k} Treffern: Wo kann das erste T stehen, wo dann die weiteren?`, `${count} Pfade`,
    [wl("Anzahl", "Die Zahl der passenden Pfade aus der Liste.", `\\text{${count} Pfade}`)]);
  const firstPos = n - k + 1;
  const firstPosWord = ["", "einer", "zwei", "drei", "vier"][firstPos];
  s2.hintRetry = `Bei vier Versuchen und ${k === 1 ? "einem Treffer" : k === 2 ? "zwei Treffern" : "drei Treffern"} kann das erste T an ${firstPosWord} Stellen stehen. Zähle dann, wie viele Pfade daraus entstehen.`;
  const single = rMul(rPow(p, k), rPow(q, n - k));
  const total = rMul(rat(count), single);
  const s3 = step(`Berechne die Wahrscheinlichkeit für „${kW}“ als Bruch.`, [intro, text(`P(X = ${k}) = `, bf(total, [[single, "Das ist die Wahrscheinlichkeit eines einzelnen Pfades. Auch hier zählen alle Pfade."]]))],
    `Bei ${n} Versuchen mit ${k} Treffern: Wie viele passende Pfade gibt es, und welche Wahrscheinlichkeit hat jeder?`, `P(X = ${k}) = ${rText(total, "frac")}`,
    [wl("Ein Pfad", `${k} Treffer und ${n - k} Nicht-Treffer.`, `P(\\text{ein Pfad})=${prodTex(probPowTex(p, k, "frac"), probPowTex(q, n - k, "frac"))}=${rTex(single, "frac")}`),
      wl("Alle Pfade", `${count} gleich wahrscheinliche Pfade.`, `P(X=${k})=${count}\\cdot ${rTex(single, "frac")}=${rTex(total, "frac")}`)]);
  s3.hintRetry = `Beginne mit ${k === 1 ? "dem T-Faktor" : k === 2 ? "den beiden T-Faktoren" : "den drei T-Faktoren"}: ${Array.from({ length: k }, () => rText(p, "frac")).join(" · ")}. Rechne dann die N-Faktoren und die Pfadzahl dazu.`;
  return { steps: [s1, s2, s3], context: `n=4 k=${k}` };
}

export const zaehlenBlock: BlockDef = blk("pfad-pfade-zaehlen", (level, rng) => (level === 1 ? zaehlenStufe1(rng) : level === 2 ? zaehlenStufe2(rng) : zaehlenStufe3(rng)));

// ===========================================================================
// pfad-verteilung-aus-baum

function verteilungStufe1(rng: Rng): Draft {
  const cp = pick(rng, [...COLOR_PAIRS, ...EXTRA_PAIRS]);
  const p = pick(rng, [rat(1, 4), rat(1, 3), rat(1, 2), rat(2, 3), rat(3, 4), rat(1, 5), rat(2, 5)]);
  const q = rSub(rat(1), p);
  const cx = p.n * 2 === p.d ? 0 : pick(rng, [0, 1]);
  const pc = cx === 0 ? p : q, qc = rSub(rat(1), pc);
  const nodes = growTree(2, () => [{ label: cp[0].w, p }, { label: cp[1].w, p: q }]);
  const leaves = pathsOf(nodes);
  const xs = leaves.map((pa) => pa.filter((x) => x.label === cp[cx].w).length);
  const intro = text(`Ein Glücksrad hat die Felder ${cp[0].w} (Wahrscheinlichkeit `, fracIn(p), `) und ${cp[1].w}. Es wird zweimal gedreht. X ist die Anzahl der Drehungen mit ${cp[cx].w}.`);
  const tree1 = treeContent(nodes, { sty: "frac", endHead: "Wert von X", end: (path) => [nf(xs[leaves.findIndex((l) => l.every((n, i) => n === path[i]))])] });
  const s1 = step("Trage an jedem Pfadende den Wert von X ein.", [intro, tree1],
    `Bei 2 Drehungen kommt ${cp[cx].w} auf jedem Pfad null-, ein- oder zweimal vor. Zähle es an jedem Pfadende.`, `X: ${xs.join(", ")}`,
    [wl("Werte von X", `X zählt die Äste ${cp[cx].w} auf dem Pfad.`, aligned(leaves.map((pa, i) => `\\text{${pa.map((x) => x.label).join(" – ")}}&\\to X=${xs[i]}`)))]);
  const d: Dist = { xs: [0, 1, 2], ps: [rPow(qc, 2), rMul(rat(2), rMul(pc, qc)), rPow(pc, 2)] };
  const single = rMul(pc, qc);
  const cells: Inline[][] = d.ps.map((v, i) => [bf(v, i === 1 ? [[single, "Zu X = 1 gehören zwei Pfade: Addiere ihre Wahrscheinlichkeiten."]] : [])]);
  const treeShown = treeContent(nodes, { sty: "frac", endHead: "Wert von X", end: (path) => [String(xs[leaves.findIndex((l) => l.every((n, i) => n === path[i]))])] });
  const s2 = step("Bestimme die Wahrscheinlichkeitsverteilung von X (als Brüche).", [intro, treeShown, tabH(dist(d.xs, d.ps), { pCells: cells })],
    `Bei der Wahrscheinlichkeit ${rText(p, "frac")} für ${cp[0].w}: Welche Pfade ergeben denselben Wert von X? Addiere ihre Wahrscheinlichkeiten.`, `P: ${d.ps.map((v) => rText(v, "frac")).join("; ")}`,
    [wl("Pfade zusammenfassen", "Pfade mit gleichem Wert von X werden addiert.", aligned([
      `P(X=0)&=${rTex(qc, "frac")}\\cdot ${rTex(qc, "frac")}=${rTex(d.ps[0], "frac")}`,
      `P(X=1)&=${rTex(pc, "frac")}\\cdot ${rTex(qc, "frac")}+${rTex(qc, "frac")}\\cdot ${rTex(pc, "frac")}=${rTex(d.ps[1], "frac")}`,
      `P(X=2)&=${rTex(pc, "frac")}\\cdot ${rTex(pc, "frac")}=${rTex(d.ps[2], "frac")}`,
    ]))]);
  s2.hintRetry = `Zu X = 0 gehört nur der Pfad ${cp[1 - cx].w}, ${cp[1 - cx].w}. Multipliziere dort ${rText(qc, "frac")} mit sich selbst.`;
  return { steps: [s1, s2], context: "2 stufen" };
}

function verteilungStufe2(rng: Rng): Draft {
  const sc = pick(rng, SCENES);
  const pv = pick(rng, [0.6, 0.3, 0.7, 0.4, 0.2, 0.8, 0.5, 0.1, 0.9]);
  const qv = Math.round((1 - pv) * 10) / 10;
  const p = rat(Math.round(pv * 10), 10), q = rat(Math.round(qv * 10), 10);
  const nodes = growTree(3, () => [{ label: "T", p }, { label: "N", p: q }]);
  const leaves = pathsOf(nodes);
  const fails = rng() < 0.5;
  const cl = fails ? "N" : "T";
  const pc = fails ? q : p, qc = rSub(rat(1), pc);
  const pcv = fails ? qv : pv, qcv = fails ? pv : qv;
  const xs = leaves.map((pa) => pa.filter((x) => x.label === cl).length);
  const idx = (path: { label: string }[]) => leaves.findIndex((l) => l.every((n, i) => n === path[i]));
  const intro = text(...sc.scene(nTex(pv).replace("{,}", ",") as Inline, 3), ` T bedeutet Treffer, N bedeutet kein Treffer. X ist die Anzahl der ${fails ? "Nicht-Treffer (N)" : "Treffer (T)"}.`);
  const tree1 = treeContent(nodes, { sty: "dec", endHead: "Wert von X", end: (path) => [nf(xs[idx(path)])] });
  const s1 = step("Trage an jedem Pfadende den Wert von X ein.", [intro, tree1], `Zähle die ${fails ? "N" : "T"} auf jedem der ${2 ** 3} Pfade. Wie viele sind es höchstens?`, `X: ${xs.join(", ")}`,
    [wl("Werte von X", `X ist die Zahl der ${fails ? "N" : "T"} auf dem Pfad.`, aligned(leaves.map((pa, i) => `\\text{${pa.map((x) => x.label).join("")}}&\\to X=${xs[i]}`)))]);
  const ks = [0, 1, 2, 3];
  const counts = ks.map((k) => choose(3, k));
  const pk = ks.map((k) => rMul(rat(counts[k]), rMul(rPow(pc, k), rPow(qc, 3 - k))));
  const d: Dist = { xs: ks, ps: pk };
  const t2 = tabV(d, {
    xHead: "k", pHead: "Anzahl der Pfade",
    pCells: counts.map((c) => [nf(c)]),
    extra: [{ head: "P(X = k)", cells: pk.map((v, k) => [nf(rVal(v), { mistakes: [pm(rVal(rMul(rPow(pc, k), rPow(qc, 3 - k))), "Das ist die Wahrscheinlichkeit eines einzelnen Pfades.", "Zu jedem Wert von X gehören meist mehrere Pfade.", "Multipliziere mit der Zahl der Pfade."), pm(rVal(rPow(pc, 3)), "Nur der Pfad mit drei gleichen Ausgängen hat diese Wahrscheinlichkeit.", "Jeder Wert von X hat seine eigenen Pfade.", "Rechne p hoch Zahl der Treffer mal (1 − p) hoch Zahl der Nicht-Treffer.")] })]) }],
  });
  const s2 = step("Bestimme zu jedem Wert von X die Zahl der Pfade und die Wahrscheinlichkeit (als Dezimalzahl).", [intro, treeContent(nodes, { sty: "dec", endHead: "Wert von X", end: (path) => [String(xs[idx(path)])] }), t2],
    `Bei der Trefferwahrscheinlichkeit $${nTex(pv)}$ und 3 Stufen: Wie viele Pfade gehören zu X = 0 bis 3, und welche Wahrscheinlichkeit hat jeder?`, `P: ${pk.map((v) => rText(v, "dec")).join("; ")}`,
    [wl("Zahl der Pfade", "Zu jedem Wert von X zählst du die Pfade.", aligned(ks.map((k) => `X=${k}:&\\;${counts[k]}\\text{ ${counts[k] === 1 ? "Pfad" : "Pfade"}}`))),
      wl("Wahrscheinlichkeiten", "Pfadanzahl mal Wahrscheinlichkeit eines Pfades.", aligned(ks.map((k) => `P(X=${k})&=${prodTex(String(counts[k]), powTex(nTex(pcv), k), powTex(nTex(qcv), 3 - k))}=${rTex(pk[k], "dec")}`)))]);
  s2.hintRetry = `Ein Pfad mit genau einem ${cl} hat einen ${cl}-Ast und zwei andere Äste. Multipliziere deren Wahrscheinlichkeiten, dann mit der Zahl der Pfade.`;
  return { steps: [s1, s2], context: "3 stufen" };
}

function verteilungStufe3(rng: Rng): Draft {
  const cp = pick(rng, COLOR_PAIRS);
  const p = pick(rng, [rat(1, 3), rat(1, 2), rat(1, 4), rat(2, 3), rat(3, 4)]);
  const q = rSub(rat(1), p);
  const pays = until(() => range(0, 3).map((i) => (i === 0 ? 0 : pick(rng, range(1, 10)))), (a) => a[1] < a[2] && a[2] < a[3]);
  const e = pick(rng, [1, 2]);
  const gains = pays.map((a) => a - e);
  const ks = [0, 1, 2, 3];
  const pk = ks.map((k) => rMul(rat(choose(3, k)), rMul(rPow(p, k), rPow(q, 3 - k))));
  const intro = text(`Ein Glücksrad hat die Felder ${cp[0].w} (Wahrscheinlichkeit `, fracIn(p), `) und ${cp[1].w}. Es wird dreimal gedreht, der Einsatz beträgt ${e} €. Die Auszahlung hängt von der Anzahl der Drehungen mit ${cp[0].w} ab. Der Gewinn G ist Auszahlung minus Einsatz.`);
  const raw: Dist = { xs: ks, ps: [] };
  const s1 = step("Bestimme den Gewinn G für jede Anzahl.", [intro, tabH(raw, {
    xHead: `Anzahl ${cp[0].w}`, pHead: "Auszahlung", xCells: ks.map((k) => [String(k)]), pCells: pays.map((a) => [`${a} €`]),
    extra: [{ head: "Gewinn G", cells: gains.map((g, i) => [nf(g, { unit: "€", mistakes: [pm(pays[i], "Das ist die Auszahlung. Der Einsatz ist weg.", "Der Gewinn ist die Auszahlung minus den Einsatz.", "Ziehe den Einsatz ab.")].filter((m) => m.value !== g) })]) }],
  })],
    `Der Einsatz beträgt ${e} €. Ziehe ihn von jeder der ${pays.length} Auszahlungen ab.`, `G: ${gains.map((g) => g.toString().replace("-", "−")).join("; ")}`,
    [wl("Gewinn", "Auszahlung minus Einsatz.", aligned(pays.map((a, i) => `G&=${a}\\,\\text{€}-${e}\\,\\text{€}=${eurTex(gains[i])}`)))]);
  const d: Dist = { xs: gains, ps: pk };
  const cells = pk.map((v, i) => [bf(v, [[rMul(rPow(p, i), rPow(q, 3 - i)), "Das ist die Wahrscheinlichkeit eines einzelnen Pfades. Zähle auch die anderen Pfade mit."]])]);
  const s2 = step("Bestimme die Wahrscheinlichkeitsverteilung des Gewinns G (Brüche, gekürzt).", [intro, tabH(d, { xHead: "g", pHead: "P(G = g)", xCells: gains.map((g) => [`${iTextS(g)} €`]), pCells: cells })],
    `Bei 3 Drehungen und einem Einsatz von ${e} €: Welche Pfade ergeben welchen Gewinn?`, `P: ${pk.map((v) => rText(v, "frac")).join("; ")}`,
    [wl("Pfade je Anzahl", "Pfadanzahl mal Wahrscheinlichkeit eines Pfades.", aligned(ks.map((k) => `P(G=${eurTex(gains[k])})&=${prodTex(String(choose(3, k)), probPowTex(p, k, "frac"), probPowTex(q, 3 - k, "frac"))}=${rTex(pk[k], "frac")}`)))]);
  s2.hintRetry = `Für G = ${iTextS(gains[0])} € zählt nur der Pfad, auf dem ${cp[0].w} nie vorkommt. Dort steht die Gegenwahrscheinlichkeit zu ${rText(p, "frac")} dreimal als Faktor.`;
  return { steps: [s1, s2], context: "gewinnverteilung" };
}
const iTextS = (v: number): string => String(v).replace("-", "−");

export const verteilungBlock: BlockDef = blk("pfad-verteilung-aus-baum", (level, rng) => (level === 1 ? verteilungStufe1(rng) : level === 2 ? verteilungStufe2(rng) : verteilungStufe3(rng)));
