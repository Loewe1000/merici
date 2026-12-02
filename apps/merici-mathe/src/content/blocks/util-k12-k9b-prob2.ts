// Jahrgang 12/13 · Kapitel 9.5 (Datei b, Teil 2): binprob-p-bestimmen, binprob-k-bestimmen.
// Siehe scratchpad q/DESIGN-KAP9.md (9.5). Bausteine: util-k12-k9.ts, util-k12-k9a.ts, util-k12-k9b.ts, util-k12-k8.ts.

import type { BlockDef, Rng } from "../types";
import { fml, text, wl, retry } from "./util-k12-k8";
import { binomCdf, roundDec } from "./util-k12-k9";
import { step } from "./util-k12-k9a";
import { blkSafe, type Draft, aligned, choiceOpts, dt, dx, f4, nf, nx, pick, pm, randInt, shuffle, t4, tableOf } from "./util-k12-k9b";

const D4 = (v: number): number => Math.round(v * 1e4) / 1e4;
const pctTxt = (v: number): string => `${dt(roundDec(v * 100, 1))} %`;

// ===========================================================================
// binprob-p-bestimmen

type PKind = "ge" | "le" | "lt" | "gt" | "gealpha";
interface PDef {
  kind: PKind;
  /** P(Ereignis) in Abhängigkeit von p */
  f: (n: number, p: number, k: number) => number;
  /** wächst mit p? */
  inc: boolean;
  /** Bedingung gegen die Schranke: f ≥ thr (Standard) oder f ≤ thr */
  upper: boolean;
  /** Ereignis in TeX */
  ev: (k: number) => string;
}
const PKINDS: Record<PKind, PDef> = {
  ge: { kind: "ge", f: (n, p, k) => 1 - binomCdf(n, p, k - 1), inc: true, upper: false, ev: (k) => `P(X\\ge ${k})` },
  le: { kind: "le", f: (n, p, k) => binomCdf(n, p, k), inc: false, upper: false, ev: (k) => `P(X\\le ${k})` },
  lt: { kind: "lt", f: (n, p, k) => binomCdf(n, p, k - 1), inc: false, upper: false, ev: (k) => `P(X<${k})` },
  gt: { kind: "gt", f: (n, p, k) => 1 - binomCdf(n, p, k), inc: true, upper: false, ev: (k) => `P(X>${k})` },
  gealpha: { kind: "gealpha", f: (n, p, k) => 1 - binomCdf(n, p, k - 1), inc: true, upper: true, ev: (k) => `P(X\\ge ${k})` },
};
const evText = (def: PDef, k: number): string => `P(X ${def.kind === "le" ? "≤" : def.kind === "lt" ? "<" : def.kind === "gt" ? ">" : "≥"} ${k})`;
const grid = (i: number): number => i / 100;
interface PWork { def: PDef; n: number; k: number; thr: number; p: number }
/** Grenze für p auf zwei Nachkommastellen: kleinster (wächst) bzw. größter (fällt) Wert mit erfüllter Bedingung */
function pBoundary(def: PDef, n: number, k: number, thr: number): number | null {
  const ok = (p: number) => (def.upper ? def.f(n, p, k) <= thr : def.f(n, p, k) >= thr);
  // erfüllt für p ≥ p* (wächst, ≥) bzw. p ≤ p* (fällt, ≥) bzw. p ≤ p* (wächst, ≤): Richtung der Erfüllung
  const holdsUp = def.inc !== def.upper;
  if (holdsUp) { for (let i = 1; i <= 99; i++) if (ok(grid(i))) return grid(i); return null; }
  let last = -1;
  for (let i = 1; i <= 99; i++) if (ok(grid(i))) last = i; else if (last > 0) break;
  return last > 0 ? grid(last) : null;
}
const holdsUpOf = (def: PDef): boolean => def.inc !== def.upper;
const NSET = [10, 15, 20, 25, 30, 40, 50, 60];
function pSearch(rng: Rng, kinds: PKind[], kRange: [number, number], thrs: number[], pRange: [number, number] = [0.06, 0.8]): PWork {
  return retry(() => {
    const def = PKINDS[pick(rng, kinds)];
    const n = pick(rng, NSET), k = randInt(rng, kRange[0], kRange[1]);
    const thr = pick(rng, thrs);
    if (k >= n) return null;
    const p = pBoundary(def, n, k, thr);
    if (p === null || p < pRange[0] || p > pRange[1]) return null;
    const nb = holdsUpOf(def) ? p - 0.01 : p + 0.01;
    if (nb <= 0 || nb >= 1) return null;
    const m = (q: number) => Math.abs(def.f(n, q, k) - thr);
    return m(p) >= 0.0015 && m(nb) >= 0.0015 ? { def, n, k, thr, p: roundDec(p, 2) } : null;
  });
}
const P_SC: ((n: number) => string)[] = [
  (n) => `Eine Basketballspielerin wirft ${n}-mal auf den Korb; X zählt ihre Treffer, p ist ihre Trefferquote pro Wurf.`,
  (n) => `Ein Sensor wird ${n}-mal ausgelöst; X zählt die Meldungen, p ist die Meldewahrscheinlichkeit pro Auslösung.`,
  (n) => `Ein Quiz hat ${n} Fragen; X zählt die richtigen Antworten, p ist die Wahrscheinlichkeit, eine Frage richtig zu beantworten.`,
  (n) => `Ein Lieferdienst beliefert ${n} Kunden; X zählt die pünktlichen Lieferungen, p ist die Wahrscheinlichkeit einer pünktlichen Lieferung.`,
];
const dirWord = (def: PDef): string => (holdsUpOf(def) ? "kleinste" : "größte");
const evGoal = (w: PWork): string => `${w.def.ev(w.k)}${w.def.upper ? "\\le " : "\\ge "}${dx(w.thr)}`;

function pStufe1(rng: Rng): Draft {
  const w = retry(() => {
    const x = pSearch(rng, ["ge", "le"], [2, 5], [0.7, 0.8, 0.9]);
    const up = holdsUpOf(x.def);
    // Grenze liegt strikt zwischen zwei Tabellenwerten (Schritt 0,05)
    const frac = Math.round((x.p * 100) % 5);
    return frac !== 0 ? { ...x, up } : null;
  });
  const up = w.up;
  const step5 = (v: number) => Math.round(v * 20) / 20;
  const pi = up ? Math.ceil(w.p * 20 - 1e-9) / 20 : Math.floor(w.p * 20 + 1e-9) / 20;
  // Tabellenzeilen: vier Werte, die Grenze liegt zwischen der 2. und 3. oder der 1. und 2. bzw. 3. und 4. Zeile
  const lowerIdx = up ? pi - 0.05 : pi;
  const ps = retry(() => {
    const shift = randInt(rng, 0, 2);
    const first = step5(lowerIdx - shift * 0.05);
    const arr = [0, 1, 2, 3].map((i) => roundDec(first + i * 0.05, 2));
    return arr[0] >= 0.05 && arr[3] <= 0.95 ? arr : null;
  });
  const rows = ps.map((p) => ({ p, v: D4(w.def.f(w.n, p, w.k)) }));
  const intro = [text(`${pick(rng, P_SC)(w.n)} Gesucht ist die ${dirWord(w.def)} Trefferwahrscheinlichkeit p, für die $${evGoal(w)}$ gilt. Die Tabelle zeigt Werte dieser Wahrscheinlichkeit:`),
    tableOf([["p"], [`${evText(w.def, w.k)}`]], rows.map((r) => [[dt(r.p)], [f4(r.v)]]))];
  const good = rows.filter((r) => r.v >= w.thr);
  const bestRow = up ? good[0] : good[good.length - 1];
  const badRow = up ? rows[rows.indexOf(bestRow) - 1] : rows[rows.indexOf(bestRow) + 1];
  const s1 = step(`Welcher Tabellenwert für p ist der ${up ? "kleinste" : "größte"}, bei dem die Bedingung erfüllt ist?`, [text("p = ", nx(bestRow.p, { mistakes: [pm(badRow.p, up ? "Bei diesem Wert wird die Schranke noch nicht erreicht." : "Bei diesem Wert wird die Schranke nicht mehr eingehalten.", "Prüfe die Tabelle: Dort liegt die Wahrscheinlichkeit auf der falschen Seite der Schranke.", "Vergleiche die Tabellenwerte mit der Schranke.")] }))],
    `Wächst die Wahrscheinlichkeit mit p oder sinkt sie? Beginne bei p = ${dt(ps[0])} in der Tabelle.`, dt(bestRow.p),
    [wl("Tabelle", `Die Schranke ist ${dt(w.thr)}.`, aligned(rows.map((r) => `p=${dx(r.p)}:\\quad ${t4(r.v)}${r.v >= w.thr ? `\\ge ${dx(w.thr)}` : `<${dx(w.thr)}`}`)))]);
  if (bestRow.p !== ps[0]) s1.hintRetry = `Bei p = ${dt(ps[0])} ist ${evText(w.def, w.k)} ≈ ${f4(rows[0].v)}. Vergleiche dann die nächsten Zeilen mit ${dt(w.thr)}.`;
  const lo = up ? badRow.p : bestRow.p, hi = up ? bestRow.p : badRow.p;
  const optsAll = [
    { t: `zwischen ${dt(lo)} und ${dt(hi)}`, ok: true, m: "" },
    { t: `genau bei ${dt(bestRow.p)}`, ok: false, m: "Bei diesem Wert ist die Schranke deutlich erfüllt oder überschritten: Die Grenze liegt dazwischen." },
    { t: up ? `zwischen ${dt(roundDec(lo - 0.05, 2))} und ${dt(lo)}` : `zwischen ${dt(roundDec(hi, 2))} und ${dt(roundDec(hi + 0.05, 2))}`, ok: false, m: up ? "In diesem Bereich liegt die Wahrscheinlichkeit noch auf derselben Seite der Schranke wie vorher." : "In diesem Bereich wird die Schranke schon nicht mehr eingehalten." },
    { t: up ? `über ${dt(hi)}` : `unter ${dt(lo)}`, ok: false, m: up ? "Die Schranke wird schon früher erreicht." : "Dort wird die Schranke noch eingehalten: Die Grenze liegt höher." },
  ];
  const all = shuffle(rng, optsAll);
  const s2 = step("Wo liegt die gesuchte Grenze für p?", [{ t: "choice", options: all.map((o) => o.t), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }],
    `Zwischen welchen beiden Werten von ${dt(ps[0])} bis ${dt(ps[3])} wechselt die Seite der Schranke?`, optsAll[0].t,
    [wl("Eingrenzen", "Zwischen zwei benachbarten Tabellenwerten liegt die Grenze.", `${dx(lo)}<p<${dx(hi)}`)]);
  return { intro, steps: [s1, s2], context: `pb1 ${w.def.kind}` };
}

function pStufe2(rng: Rng): Draft {
  const w = pSearch(rng, ["ge", "le"], [2, 6], [0.7, 0.8, 0.9]);
  const up = holdsUpOf(w.def);
  const bad = retry(() => { const v = roundDec(up ? w.p - 0.01 * randInt(rng, 2, 4) : w.p + 0.01 * randInt(rng, 2, 4), 2); return v > 0.02 && v < 0.98 ? v : null; });
  const good = retry(() => { const v = roundDec(up ? w.p + 0.01 * randInt(rng, 1, 3) : w.p - 0.01 * randInt(rng, 1, 3), 2); return v > 0.02 && v < 0.98 ? v : null; });
  const order = rng() < 0.5 ? [bad, good] : [good, bad];
  const intro = [text(`${pick(rng, P_SC)(w.n)} Gesucht ist die ${dirWord(w.def)} Trefferwahrscheinlichkeit p mit zwei Nachkommastellen, für die $${evGoal(w)}$ gilt.`)];
  const mk = (pv: number) => {
    const val = w.def.f(w.n, pv, w.k);
    const wrong = w.def.kind === "ge" ? 1 - binomCdf(w.n, pv, w.k) : binomCdf(w.n, pv, w.k - 1);
    const st = step(`Berechne ${evText(w.def, w.k)} für p = ${dt(pv)}. Runde auf Zehntausendstel.`, [text(`${evText(w.def, w.k)} = `, nf(val, { round: 4, mistakes: [pm(roundDec(wrong, 4), "Prüfe die Grenze: Gehört die genannte Trefferzahl zum Ereignis?", "Die Grenze des Ereignisses ist falsch verschoben.", "Schreibe die Trefferzahlen des Ereignisses auf."), pm(roundDec(w.def.kind === "ge" ? binomCdf(w.n, pv, w.k - 1) : 1 - binomCdf(w.n, pv, w.k), 4), "Das ist die Wahrscheinlichkeit des Gegenereignisses.", "Das Ereignis ist das Gegenteil davon.", "Prüfe, ob du das Ereignis berechnest.")] }))],
      `Setze p = ${dt(pv)} in den Rechner ein. Welche kumulierten Werte gehören zum Ereignis?`, f4(val),
      [wl("Rechner", `Kumulierte Verteilung mit n = ${w.n} und p = ${dt(pv)}.`, `${w.def.ev(w.k)}\\approx ${t4(val)}`)]);
    if (w.def.kind === "ge") {
      const part = f4(binomCdf(w.n, pv, w.k - 1));
      if (part !== f4(1 - binomCdf(w.n, pv, w.k - 1))) st.hintRetry = `Bei p = ${dt(pv)} ist P(X ≤ ${w.k - 1}) ≈ ${part}. Ziehe diesen Wert von 1 ab.`;
    }
    return st;
  };
  const neigh = up ? roundDec(w.p - 0.01, 2) : roundDec(w.p + 0.01, 2);
  const s3 = step(`Bestimme den ${up ? "kleinsten" : "größten"} Wert für p mit zwei Nachkommastellen, für den die Bedingung gilt.`, [text("p = ", nx(w.p, { mistakes: [pm(neigh, up ? "Bei diesem Wert wird die Schranke noch nicht erreicht." : "Bei diesem Wert wird die Schranke nicht mehr eingehalten.", up ? "Die Grenze liegt einen Schritt weiter oben." : "Die Grenze liegt einen Schritt weiter unten.", up ? "Prüfe den Wert danach." : "Prüfe den Wert davor."), pm(roundDec(up ? w.p + 0.01 : w.p - 0.01, 2), up ? "Es gibt einen kleineren Wert, der schon genügt: Prüfe den Wert davor." : "Es gibt einen größeren Wert, der noch genügt: Prüfe den Wert danach.", up ? "Die Grenze liegt einen Schritt weiter unten." : "Die Grenze liegt einen Schritt weiter oben.", up ? "Prüfe den Wert davor." : "Prüfe den Wert danach.")] }))],
    `Vergleiche die beiden berechneten Werte mit der Schranke für ${evText(w.def, w.k)}.`, dt(w.p),
    [wl("Probieren", `Bei p = ${dt(neigh)} ist die Bedingung ${up ? "noch nicht" : "nicht mehr"} erfüllt, bei p = ${dt(w.p)} ist sie erfüllt.`, aligned([`p=${dx(neigh)}:&\\quad ${t4(w.def.f(w.n, neigh, w.k))}${up ? "<" : "<"}${dx(w.thr)}`, `p=${dx(w.p)}:&\\quad ${t4(w.def.f(w.n, w.p, w.k))}\\ge ${dx(w.thr)}`]))]);
  s3.hintRetry = `Bei p = ${dt(neigh)} ist ${evText(w.def, w.k)} ≈ ${f4(w.def.f(w.n, neigh, w.k))}, also noch unter ${dt(w.thr)}. Prüfe den benachbarten Hundertstelwert.`;
  return { intro, steps: [mk(order[0]), mk(order[1]), s3], context: `pb2 ${w.def.kind}` };
}

function pStufe3(rng: Rng): Draft {
  const w = pSearch(rng, ["lt", "gt", "gealpha"], [3, 8], [0.8, 0.9, 0.95], [0.05, 0.8]);
  const kd = w.def.kind;
  const up = holdsUpOf(w.def);
  const msg = kd === "lt" ? "Mit größerem p treten mehr Treffer auf; „weniger als k“ wird seltener." : kd === "gt" ? "Mit größerem p treten mehr Treffer auf; „mehr als k“ wird häufiger." : "Mit größerem p treten mehr Treffer auf; „mindestens k“ wird häufiger.";
  const dirs = ["nimmt zu", "nimmt ab", "bleibt gleich"];
  const rightDir = w.def.inc ? 0 : 1;
  const evWord = kd === "lt" ? `weniger als ${w.k}` : kd === "gt" ? `mehr als ${w.k}` : `mindestens ${w.k}`;
  const goal = w.def.upper ? "höchstens" : "mindestens";
  const intro = [text(`${pick(rng, P_SC)(w.n)} Gesucht ist die ${dirWord(w.def)} Trefferwahrscheinlichkeit p mit zwei Nachkommastellen, für die die Wahrscheinlichkeit für „${evWord}“ ${goal} ${pctTxt(w.thr)} beträgt.`)];
  const s1 = step(`Wie verändert sich $${w.def.ev(w.k)}$ mit wachsendem p?`, [choiceOpts(rng, [{ text: dirs[0], ok: rightDir === 0, msg: rightDir === 0 ? "" : msg }, { text: dirs[1], ok: rightDir === 1, msg: rightDir === 1 ? "" : msg }, { text: dirs[2], ok: false, msg: "Die Wahrscheinlichkeit verändert sich mit p." }])],
    `Bei ${w.n} Versuchen: Was passiert mit der Zahl der Treffer, wenn p wächst?`, dirs[rightDir], [wl("Richtung", msg.split(";")[0] + ".")]);
  const shiftAns = kd === "lt" ? w.k - 1 : kd === "gt" ? w.k + 1 : w.k - 1;
  const lhs = kd === "lt" ? `P(X<${w.k})=P(X\\le ` : kd === "gt" ? `P(X>${w.k})=P(X\\ge ` : `P(X\\ge ${w.k})=1-P(X\\le `;
  const shiftWrong = w.k;
  const s2 = step("Ergänze die Umformung.", [fml([lhs, nf(shiftAns, { mistakes: [pm(shiftWrong, "Prüfe, ob die Grenze zum Ereignis gehört.", "Es kommt darauf an, ob die genannte Zahl dazugehört.", "Schreibe die Trefferzahlen des Ereignisses auf.")] }), ")"])],
    `Welche Trefferzahl gehört bei „${evWord}“ noch dazu, welche nicht mehr?`, `${shiftAns}`,
    [wl("Umformung", kd === "lt" ? `Weniger als ${w.k} heißt: höchstens ${w.k - 1}.` : kd === "gt" ? `Mehr als ${w.k} heißt: mindestens ${w.k + 1}.` : `Das Gegenereignis von „mindestens ${w.k}“ ist „höchstens ${w.k - 1}“.`, `${lhs}${shiftAns})`)]);
  s2.hintRetry = kd === "lt"
    ? `Bei „weniger als ${w.k}“ gehört die ${w.k} nicht dazu. Welche Zahl steht dann als Grenze in der Klammer?`
    : kd === "gt" ? `Bei „mehr als ${w.k}“ gehört die ${w.k} nicht dazu. Die nächste Trefferzahl ist die erste, die zählt.`
      : `Bei „mindestens ${w.k}“ gehört die ${w.k} zum Ereignis. Das Gegenereignis endet deshalb eine Trefferzahl tiefer.`;
  const neigh = up ? roundDec(w.p - 0.01, 2) : roundDec(w.p + 0.01, 2);
  const s3 = step(`Bestimme den ${up ? "kleinsten" : "größten"} Wert für p mit zwei Nachkommastellen, für den die Bedingung gilt.`, [text("p = ", nx(w.p, { mistakes: [pm(neigh, up ? "Bei diesem Wert wird die Schranke noch nicht erreicht." : "Bei diesem Wert wird die Schranke nicht mehr eingehalten.", up ? "Die Grenze liegt einen Schritt weiter oben." : "Die Grenze liegt einen Schritt weiter unten.", up ? "Prüfe den Wert danach." : "Prüfe den Wert davor."), pm(roundDec(up ? w.p + 0.01 : w.p - 0.01, 2), up ? "Es gibt einen kleineren Wert, der schon genügt: Prüfe den Wert davor." : "Es gibt einen größeren Wert, der noch genügt: Prüfe den Wert danach.", up ? "Die Grenze liegt einen Schritt weiter unten." : "Die Grenze liegt einen Schritt weiter oben.", up ? "Prüfe den Wert davor." : "Prüfe den Wert danach.")] }))],
    `Probiere p in Schritten eines Hundertstels und vergleiche ${evText(w.def, w.k)} mit ${pctTxt(w.thr)}.`, dt(w.p),
    [wl("Probieren", `Bei p = ${dt(neigh)} ist die Bedingung nicht erfüllt, bei p = ${dt(w.p)} ist sie erfüllt.`, aligned([`p=${dx(neigh)}:&\\quad ${t4(w.def.f(w.n, neigh, w.k))}${w.def.upper ? ">" : "<"}${dx(w.thr)}`, `p=${dx(w.p)}:&\\quad ${t4(w.def.f(w.n, w.p, w.k))}${w.def.upper ? "\\le " : "\\ge "}${dx(w.thr)}`]))]);
  s3.hintRetry = `Bei p = ${dt(neigh)} ist ${evText(w.def, w.k)} ≈ ${f4(w.def.f(w.n, neigh, w.k))}, also noch ${w.def.upper ? "über" : "unter"} ${pctTxt(w.thr)}. Prüfe den benachbarten Hundertstelwert.`;
  return { intro, steps: [s1, s2, s3], context: `pb3 ${kd}` };
}
export const pBlock: BlockDef = blkSafe("binprob-p-bestimmen", (level, rng) => (level === 1 ? pStufe1(rng) : level === 2 ? pStufe2(rng) : pStufe3(rng)));

// ===========================================================================
// binprob-k-bestimmen

interface KWork { n: number; p: number; alpha: number; k: number }
function kSearch(rng: Rng, ns: number[], ps: number[], alphas: number[], gap = 0.002, mode: "ge" | "gt" = "ge"): KWork {
  return retry(() => {
    const n = pick(rng, ns), p = pick(rng, ps), alpha = pick(rng, alphas);
    const risk = (k: number) => (mode === "ge" ? 1 - binomCdf(n, p, k - 1) : 1 - binomCdf(n, p, k));
    let k = -1;
    for (let kk = 0; kk <= n; kk++) if (risk(kk) <= alpha) { k = kk; break; }
    if (k < 3 || k >= n - 1) return null;
    if (alpha - risk(k) < gap || risk(k - 1) - alpha < gap) return null;
    return { n, p, alpha, k };
  });
}

function kStufe1(rng: Rng): Draft {
  const fam = rng() < 0.5 ? "A" : "B";
  const w = retry(() => {
    const n = pick(rng, [15, 18, 20, 24, 25, 30]), p = pick(rng, [0.2, 0.3, 0.4, 0.5]);
    const thr = fam === "A" ? pick(rng, [0.05, 0.1, 0.15, 0.2]) : pick(rng, [0.8, 0.85, 0.9, 0.95]);
    let ans = -1;
    for (let k = 0; k <= n; k++) {
      const v = binomCdf(n, p, k);
      if (fam === "A") { if (v > thr) { ans = k - 1; break; } } else if (v >= thr) { ans = k; break; }
    }
    if (ans < 2 || ans > n - 3) return null;
    const m = (k: number) => Math.abs(binomCdf(n, p, k) - thr);
    if (m(ans) < 0.004 || m(fam === "A" ? ans + 1 : ans - 1) < 0.004) return null;
    return { n, p, thr, ans };
  });
  const lo = Math.max(0, w.ans - randInt(rng, 1, 3));
  const ks = [0, 1, 2, 3, 4].map((i) => lo + i).filter((k) => k <= w.n);
  const rows = ks.map((k) => [[String(k)], [f4(binomCdf(w.n, w.p, k))]]);
  const goal = fam === "A" ? `die größte Zahl k mit $P(X\\le k)\\le ${dx(w.thr)}$` : `die kleinste Zahl k mit $P(X\\le k)\\ge ${dx(w.thr)}$`;
  const intro = [text(`X ist binomialverteilt mit n = ${w.n} und p = ${dt(w.p)}. Die Tabelle zeigt Werte der kumulierten Wahrscheinlichkeit. Gesucht ist ${goal}.`), tableOf([["k"], ["P(X ≤ k)"]], rows)];
  const neighbor = fam === "A" ? w.ans + 1 : w.ans - 1;
  const s1 = step("Bestimme k mit Hilfe der Tabelle.", [text("k = ", nf(w.ans, { mistakes: [pm(fam === "A" ? w.ans - 1 : w.ans + 1, fam === "A" ? "Dieses k erfüllt die Bedingung auch, aber es geht größer: Prüfe den Wert danach." : "Dieses k erfüllt die Bedingung auch, aber es geht kleiner: Prüfe den Wert davor.", "Es gibt einen besseren Wert.", "Vergleiche die Tabellenwerte mit der Schranke."), pm(neighbor, fam === "A" ? `Bei k = ${neighbor} ist die Wahrscheinlichkeit schon über der Schranke.` : `Bei k = ${neighbor} wird die Schranke noch nicht erreicht.`, "Die Grenze liegt einen Wert weiter.", "Vergleiche die Tabellenwerte mit der Schranke.")] }))],
    `Vergleiche die Tabellenwerte zu n = ${w.n} und p = ${dt(w.p)} mit der Schranke: Wo wechselt die Seite?`, `${w.ans}`,
    [wl("Tabelle", `Die Schranke ist ${dt(w.thr)}.`, aligned(ks.map((k) => `P(X\\le ${k})&=${t4(binomCdf(w.n, w.p, k))}${(fam === "A" ? binomCdf(w.n, w.p, k) <= w.thr : binomCdf(w.n, w.p, k) >= w.thr) ? "" : (fam === "A" ? `>${dx(w.thr)}` : `<${dx(w.thr)}`)}`)))]);
  s1.hintRetry = `Für k = ${ks[0]} ist P(X ≤ ${ks[0]}) ≈ ${f4(binomCdf(w.n, w.p, ks[0]))}. Vergleiche die folgenden Zeilen mit der Schranke ${dt(w.thr)}.`;
  return { intro, steps: [s1], context: `kb1 ${fam}` };
}

const K_SC: { text: (a: { n: number; p: number; alpha: number }) => string; ask: string }[] = [
  { text: ({ n, alpha }) => `Ein Multiple-Choice-Test hat ${n} Aufgaben mit je vier Antwortmöglichkeiten, genau eine ist richtig. Bestanden hat man bei mindestens k richtigen Antworten. Wer nur rät, soll mit höchstens ${pctTxt(alpha)} Wahrscheinlichkeit bestehen.`, ask: "Gesucht ist die kleinste Bestehensgrenze k." },
  { text: ({ n, p, alpha }) => `Bei einem Gewinnspiel dreht man ${n}-mal an einem Glücksrad; ein Gewinn tritt mit der Wahrscheinlichkeit ${dt(p)} ein. Ab k Gewinnen gibt es einen Preis. Ein Preis soll mit höchstens ${pctTxt(alpha)} Wahrscheinlichkeit vergeben werden.`, ask: "Gesucht ist die kleinste Zahl k, ab der der Preis vergeben wird." },
  { text: ({ n, p, alpha }) => `Eine Lieferung enthält ${n} Teile, jedes ist mit ${pctTxt(p)} defekt, unabhängig von den anderen. Die Lieferung wird ab k defekten Teilen zurückgewiesen. Eine einwandfreie Lieferung soll mit höchstens ${pctTxt(alpha)} Wahrscheinlichkeit zurückgewiesen werden.`, ask: "Gesucht ist die kleinste Zurückweisungsgrenze k." },
];
const kPsFor = (sc: number): number[] => (sc === 0 ? [0.25] : sc === 1 ? [0.1, 0.15, 0.2, 0.25] : [0.04, 0.05, 0.06, 0.08, 0.1]);

function kWork2(rng: Rng, mode: "ge" | "gt"): { w: KWork; sc: number } {
  return retry(() => {
    const sc = randInt(rng, 0, 2);
    const w = kSearch(rng, sc === 2 ? [30, 40, 50, 60] : [20, 25, 30, 40], kPsFor(sc), [0.01, 0.02, 0.05, 0.1], 0.002, mode);
    return { w, sc };
  });
}
function kStufe2(rng: Rng): Draft {
  const { w, sc } = kWork2(rng, "ge");
  const intro = [text(`${K_SC[sc].text({ n: w.n, p: w.p, alpha: w.alpha })} ${K_SC[sc].ask}`)];
  const kk = w.k - 1;
  const opts = [
    { t: `$P(X\\le k-1)\\ge ${dx(roundDec(1 - w.alpha, 3))}$`, ok: true, m: "" },
    { t: `$P(X\\le k)\\ge ${dx(roundDec(1 - w.alpha, 3))}$`, ok: false, m: "Das Gegenereignis von „mindestens k“ endet bei k − 1." },
    { t: `$P(X\\le k-1)\\le ${dx(roundDec(1 - w.alpha, 3))}$`, ok: false, m: "Wird die Wahrscheinlichkeit des Ereignisses kleiner, muss die des Gegenereignisses größer werden: Das Relationszeichen dreht sich." },
    { t: `$P(X\\le k-1)\\ge ${dx(w.alpha)}$`, ok: false, m: "Das Gegenereignis hat die Wahrscheinlichkeit 1 − α, nicht α." },
  ];
  const all = shuffle(rng, opts);
  const s1 = step(`Forme um: $P(X\\ge k)\\le ${dx(w.alpha)}\\;\\Leftrightarrow\\;\\dots$ Welche Aussage ist gleichwertig?`, [{ t: "choice", options: all.map((o) => o.t), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }],
    `Bei n = ${w.n} und α = ${pctTxt(w.alpha)}: Bis zu welchem k reicht das Gegenereignis?`, `P(X ≥ k) ≤ α ⇔ P(X ≤ k − 1) ≥ 1 − α`, [wl("Umformung", "Ereignis und Gegenereignis ergänzen sich zu 1.", `P(X\\ge k)\\le ${dx(w.alpha)}\\;\\Leftrightarrow\\;1-P(X\\le k-1)\\le ${dx(w.alpha)}\\;\\Leftrightarrow\\;P(X\\le k-1)\\ge ${dx(roundDec(1 - w.alpha, 3))}`)]);
  s1.hintRetry = "Das Gegenereignis hat die Wahrscheinlichkeit 1 − α. Welches Relationszeichen gilt dann?";
  const ms = (rng() < 0.5 ? [kk - 2, kk - 1, kk] : [kk - 1, kk, kk + 1]).filter((m) => m >= 0);
  const s2 = step("Bestimme drei kumulierte Werte. Runde auf Zehntausendstel.", ms.map((m) => text(`P(X ≤ ${m}) = `, nf(binomCdf(w.n, w.p, m), { round: 4 }))),
    `Welche kumulierten Werte brauchst du bei α = ${pctTxt(w.alpha)}?`, ms.map((m) => f4(binomCdf(w.n, w.p, m))).join("; "),
    [wl("Rechner", `Kumulierte Verteilung mit n = ${w.n} und p = ${dt(w.p)}.`, aligned(ms.map((m) => `P(X\\le ${m})&\\approx ${t4(binomCdf(w.n, w.p, m))}`)))]);
  const riskNeighbor = 1 - binomCdf(w.n, w.p, w.k - 2);
  const s3 = step("Bestimme die kleinste Grenze k.", [text("k = ", nf(w.k, { mistakes: [pm(w.k + 1, "Mit diesem k gilt die Bedingung auch, aber es geht kleiner: Prüfe den Wert davor.", "Es gibt ein kleineres k.", "Prüfe den Wert davor."), pm(w.k - 1, `Bei k = ${w.k - 1} liegt das Risiko noch bei ${pctTxt(riskNeighbor)}: Das ist zu hoch.`, "Die Grenze liegt einen Wert weiter.", "Prüfe das Risiko für den nächsten Wert."), pm(kk, "Prüfe die Verschiebung: Die gesuchte Grenze ist k, nicht k − 1.", "Der Tabellenwert gehört zu P(X ≤ k − 1).", "Rechne von k − 1 auf k um.")] }))],
    `Bei n = ${w.n} und α = ${pctTxt(w.alpha)}: Ab welchem k − 1 überschreitet P(X ≤ k − 1) die Schranke?`, `${w.k}`,
    [wl("Ergebnis", `Es gilt P(X ≤ ${kk}) = ${f4(binomCdf(w.n, w.p, kk))} ≥ ${dt(roundDec(1 - w.alpha, 3))} und P(X ≤ ${kk - 1}) = ${f4(binomCdf(w.n, w.p, kk - 1))} < ${dt(roundDec(1 - w.alpha, 3))}.`, `k-1=${kk}\\;\\Rightarrow\\;k=${w.k}`)]);
  s3.hintRetry = `Bei k − 1 = ${kk} ist P(X ≤ ${kk}) ≈ ${f4(binomCdf(w.n, w.p, kk))}, die Schranke ist ${dt(roundDec(1 - w.alpha, 3))}. Welche Grenze k gehört dazu?`;
  return { intro, steps: [s1, s2, s3], context: `kb2 ${sc}` };
}

const G_SC: { text: (a: { n: number; p: number; alpha: number }) => string }[] = [
  { text: ({ n, p, alpha }) => `Bei einem Spiel zieht man ${n}-mal; jeder Zug gewinnt mit der Wahrscheinlichkeit ${dt(p)}. Man gewinnt bei mehr als k Treffern. Die Gewinnwahrscheinlichkeit soll höchstens ${pctTxt(alpha)} betragen. Gesucht ist die kleinste Zahl k, für die das gilt.` },
  { text: ({ n, p, alpha }) => `Bei einem Wettkampf gelingt jeder von ${n} Versuchen mit der Wahrscheinlichkeit ${dt(p)}. Eine Sonderprämie gibt es bei mehr als k gelungenen Versuchen. Die Prämie soll mit höchstens ${pctTxt(alpha)} Wahrscheinlichkeit ausgezahlt werden. Gesucht ist die kleinste Zahl k.` },
  { text: ({ n, p, alpha }) => `Ein Gerät wird ${n}-mal gestartet und fällt jedes Mal mit der Wahrscheinlichkeit ${dt(p)} aus. Es wird ausgetauscht, wenn es mehr als k Ausfälle gibt. Ein fehlerfreies Gerät soll mit höchstens ${pctTxt(alpha)} Wahrscheinlichkeit ausgetauscht werden. Gesucht ist die kleinste Zahl k.` },
];
function kStufe3(rng: Rng): Draft {
  const w = kSearch(rng, [30, 40, 50, 60], [0.1, 0.15, 0.2, 0.25, 0.3], [0.01, 0.02, 0.04, 0.05, 0.1], 0.002, "gt");
  const sc = pick(rng, G_SC);
  const intro = [text(`${sc.text({ n: w.n, p: w.p, alpha: w.alpha })}`)];
  const comp = roundDec(1 - w.alpha, 3);
  const opts = [
    { t: `$P(X\\le k)\\ge ${dx(comp)}$`, ok: true, m: "" },
    { t: `$P(X\\le k-1)\\ge ${dx(comp)}$`, ok: false, m: "Bei „mehr als k“ gehört die Zahl k nicht zum Ereignis, sie gehört zum Gegenereignis." },
    { t: `$P(X\\le k)\\le ${dx(comp)}$`, ok: false, m: "Wird die Wahrscheinlichkeit des Ereignisses kleiner, muss die des Gegenereignisses größer werden: Das Relationszeichen dreht sich." },
    { t: `$P(X\\le k)\\ge ${dx(w.alpha)}$`, ok: false, m: "Das Gegenereignis hat die Wahrscheinlichkeit 1 − α, nicht α." },
  ];
  const all = shuffle(rng, opts);
  const s1 = step(`Forme um: $P(X>k)\\le ${dx(w.alpha)}\\;\\Leftrightarrow\\;\\dots$ Welche Aussage ist gleichwertig?`, [{ t: "choice", options: all.map((o) => o.t), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }],
    `Bei n = ${w.n} und α = ${pctTxt(w.alpha)}: Bis zu welchem k reicht das Gegenereignis?`, "P(X > k) ≤ α ⇔ P(X ≤ k) ≥ 1 − α", [wl("Umformung", "Ereignis und Gegenereignis ergänzen sich zu 1.", `P(X>k)\\le ${dx(w.alpha)}\\;\\Leftrightarrow\\;P(X\\le k)\\ge ${dx(comp)}`)]);
  const ms = rng() < 0.5 ? [w.k - 1, w.k] : [w.k, w.k + 1];
  const s2 = step("Bestimme zwei kumulierte Werte. Runde auf Zehntausendstel.", ms.map((m) => text(`P(X ≤ ${m}) = `, nf(binomCdf(w.n, w.p, m), { round: 4 }))),
    `Welche kumulierten Werte brauchst du bei α = ${pctTxt(w.alpha)}?`, ms.map((m) => f4(binomCdf(w.n, w.p, m))).join("; "),
    [wl("Rechner", `Kumulierte Verteilung mit n = ${w.n} und p = ${dt(w.p)}.`, aligned(ms.map((m) => `P(X\\le ${m})&\\approx ${t4(binomCdf(w.n, w.p, m))}`)))]);
  const risk1 = 1 - binomCdf(w.n, w.p, w.k - 1);
  const s3 = step("Bestimme die kleinste Grenze k.", [text("k = ", nf(w.k, { mistakes: [pm(w.k - 1, `Bei k = ${w.k - 1} liegt die Wahrscheinlichkeit für „mehr als ${w.k - 1}“ bei ${pctTxt(risk1)}: Das ist zu hoch.`, "Die Grenze liegt einen Wert weiter.", "Prüfe die Wahrscheinlichkeit für den nächsten Wert."), pm(w.k + 1, "Es gibt ein kleineres k, das die Bedingung schon erfüllt.", "Die Grenze liegt einen Wert früher.", "Prüfe den Wert davor.")] }))],
    `Vergleiche die kumulierten Werte mit der Schranke zu α = ${pctTxt(w.alpha)}. Ab welchem k wird sie überschritten?`, `${w.k}`,
    [wl("Ergebnis", `Es gilt P(X ≤ ${w.k}) = ${f4(binomCdf(w.n, w.p, w.k))} ≥ ${dt(comp)} und P(X ≤ ${w.k - 1}) = ${f4(binomCdf(w.n, w.p, w.k - 1))} < ${dt(comp)}.`, `k=${w.k}`)]);
  s3.hintRetry = `Bei k = ${w.k - 1} ist P(X ≤ ${w.k - 1}) ≈ ${f4(binomCdf(w.n, w.p, w.k - 1))}, also noch unter ${dt(comp)}. Prüfe die nächste Grenze.`;
  return { intro, steps: [s1, s2, s3], context: `kb3 ${G_SC.indexOf(sc)}` };
}
export const kBlock: BlockDef = blkSafe("binprob-k-bestimmen", (level, rng) => (level === 1 ? kStufe1(rng) : level === 2 ? kStufe2(rng) : kStufe3(rng)));

