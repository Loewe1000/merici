// Klasse 11 · Kapitel 5.6 Differenzialrechnung in Sachzusammenhängen (Blöcke sachfkt-alltag-uebersetzen, sachfkt-funktionswert-ableitung,
// sachfkt-extremum-rand, sachfkt-maximale-aenderung, sachfkt-graph-text-zuordnen).
// Sachfunktion g(t) = −t³ + 3a·t² + c (Hochpunkt bei t = 2a, Wendestelle bei t = a); Ergebnisse immer ganz.

import type { BlockDef, Content, Rng, SelectGap } from "../types";
import { polyFn } from "./util-k11-poly";
import { add, at, blk, choice, coin, derive, disp, fmt, fromRoots, graphCoord, lm, nn, pick, polyTex, randInt, retry, shuffle, step, text, trim, wl, type Poly } from "./util-k11-k5";
import { cardsWin, farApart, firstDerivStep, matchBuild, misN, numMist, pinV, polyTextV, selFixed, tv, fxV, type MPair } from "./util-k11-k5b";

export const sachBlocks: BlockDef[] = [];

// ---------------------------------------------------------------------------
// Kontexte (Größe als Funktion der Zeit)

interface Ctx {
  key: string;
  /** Pronomen der Größe (er/sie/es) */
  pr: string;
  /** Funktionsname: h, W, T, B, K, F, m */
  f: string;
  /** „die Höhe der Drohne“ (Nominativ, klein) */
  q: string;
  unit: string;
  /** Zeiteinheit: Singular, Plural, Kurzform */
  t1: string; tn: string; /** Dativ Plural (nach 3 Monaten) */ tnD: string; ts: string;
  rateUnit: string;
  /** erlaubte a (g(t) = −t³ + 3a·t² + c) und c */
  as: number[]; cs: number[];
}
export const CTX: Ctx[] = [
  { key: "drohne", pr: "sie", f: "h", q: "die Höhe der Drohne", unit: "m", t1: "Sekunde", tn: "Sekunden", tnD: "Sekunden", ts: "s", rateUnit: "m pro Sekunde", as: [2], cs: [0] },
  { key: "becken", pr: "er", f: "W", q: "der Wasserstand im Becken", unit: "cm", t1: "Stunde", tn: "Stunden", tnD: "Stunden", ts: "h", rateUnit: "cm pro Stunde", as: [2, 3], cs: [10, 20, 30] },
  { key: "gewaechshaus", pr: "sie", f: "T", q: "die Temperatur im Gewächshaus", unit: "°C", t1: "Stunde", tn: "Stunden", tnD: "Stunden", ts: "h", rateUnit: "°C pro Stunde", as: [2], cs: [4, 6, 8] },
  { key: "freibad", pr: "sie", f: "B", q: "die Zahl der Besucher im Freibad", unit: "Personen", t1: "Stunde", tn: "Stunden", tnD: "Stunden", ts: "h", rateUnit: "Personen pro Stunde", as: [2, 3, 4], cs: [20, 40, 60] },
  { key: "konto", pr: "er", f: "K", q: "der Kontostand", unit: "€", t1: "Monat", tn: "Monate", tnD: "Monaten", ts: "Monaten", rateUnit: "€ pro Monat", as: [2, 3], cs: [50, 100, 150] },
  { key: "tank", pr: "sie", f: "F", q: "die Füllmenge des Tanks", unit: "l", t1: "Minute", tn: "Minuten", tnD: "Minuten", ts: "min", rateUnit: "l pro Minute", as: [2, 3], cs: [10, 20, 30] },
  { key: "wirkstoff", pr: "sie", f: "m", q: "die Wirkstoffmenge im Blut", unit: "mg", t1: "Stunde", tn: "Stunden", tnD: "Stunden", ts: "h", rateUnit: "mg pro Stunde", as: [2, 3], cs: [0] },
];
/** generischen Funktionsbuchstaben f in Hinweisen durch den Buchstaben des Kontexts ersetzen (f′ → h′, f(4) → h(4)) */
const fs = (c: { f: string }, t: string) => t.replace(/(?<![A-Za-zäöüß])f(?=[′″(])/g, c.f).replace("(f)", `(${c.f})`);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** „3 Stunden“ / „1 Stunde“ / „3,5 Stunden“ */
export const tw = (c: Ctx, t: number) => `${fmt(t)} ${t === 1 ? c.t1 : c.tnD}`;
/** Zeit für die Anzeige „t in h“ */
/** Funktionsterm-Zeile „g(t) = …“ */
const fLine = (c: Ctx, p: Poly, frac = true) => disp(fxV(c.f, p, "t", frac));
export const gPoly = (a: number, c: number): Poly => trim([c, 0, 3 * a, -1]);
const intro = (c: Ctx) => `${cap(c.q)} wird beschrieben durch ${c.f}(t) (in ${c.unit}); t ist die Zeit in ${c.t1 === "Monat" ? "Monaten" : c.ts === "s" ? "Sekunden" : c.ts === "min" ? "Minuten" : "Stunden"}.`;
const prime = (f: string, n: number) => f + "′″".charAt(n - 1);
const fn = (c: Ctx, n: number, arg: string) => `${n === 0 ? c.f : prime(c.f, n)}(${arg})`;
const fnTex = (c: Ctx, n: number, arg: string) => `${c.f}${"'".repeat(n)}(${arg})`;
void fnTex;

// ===========================================================================
// 27. sachfkt-alltag-uebersetzen

interface QSet { key: string; ask: string; right: string }
function qs(c: Ctx, t: number, lvl: number, v: number[]): Record<string, QSet> {
  const q = c.q;
  const Q = cap(q);
  return {
    value: { key: "value", ask: [`Wie groß ist ${q} nach ${tw(c, t)}?`, `Welchen Wert hat ${q} nach ${tw(c, t)}?`][v[0]], right: fn(c, 0, String(t)) },
    rate: { key: "rate", ask: [`Wie schnell ändert sich ${q} nach ${tw(c, t)}?`, `Mit welcher Rate ändert sich ${q} nach ${tw(c, t)}?`][v[1]], right: fn(c, 1, String(t)) },
    zero: { key: "zero", ask: [`Wann ist ${q} gleich null?`, `Zu welcher Zeit ist ${q} null?`][v[2]], right: `${c.f}(t) = 0` },
    hit: { key: "hit", ask: [`Wann beträgt ${q} genau ${lvl} ${c.unit}?`, `Zu welcher Zeit hat ${q} den Wert ${lvl} ${c.unit}?`][v[2]], right: `${c.f}(t) = ${lvl}` },
    max: { key: "max", ask: [`Wann ist ${q} am größten?`, `Zu welcher Zeit erreicht ${q} den Höchstwert?`][v[0]], right: `${c.f}′(t) = 0` },
    fast: { key: "fast", ask: [`Wann nimmt ${q} am stärksten zu?`, `Wann wächst ${q} am schnellsten?`][v[1]], right: `${c.f}″(t) = 0` },
    maxval: { key: "maxval", ask: [`Wie groß ist ${q} zum Zeitpunkt des Höchstwerts?`, `Welchen Wert hat ${q} beim Höchstwert?`][v[2]], right: `${c.f}(t*) mit ${c.f}′(t*) = 0` },
    f0: { key: "f0", ask: Q, right: `${c.f}(0)` },
    d0: { key: "d0", ask: Q, right: `${c.f}′(0)` },
  };
}
function altMsg(l: string, r: string): string {
  const EQ = ["zero", "hit"];
  const DEF = "Überlege: Geht es um den Wert der Größe (f), ihre Änderungsrate (f′) oder um die Änderung der Änderungsrate (f″)?";
  if (l === "value") return EQ.includes(r) ? "Hier ist die Zeit gegeben und der Wert gesucht: Die Zeit steht in der Klammer, z. B. f(4)." : r === "rate" ? "Hier wird nach der Größe selbst gefragt, nicht nach ihrer Änderung: Es ist die Funktion selbst gemeint, nicht die Ableitung." : DEF;
  if (EQ.includes(l)) return r === "value" ? "Hier ist der Wert gegeben und die Zeit gesucht: Das ist eine Gleichung für t." : EQ.includes(r) ? (l === "zero" ? "„Gleich null“ heißt: Der Funktionswert ist 0." : "Hier wird ein bestimmter Wert erreicht, nicht 0.") : "Gesucht ist eine Zeit zu einem bestimmten Wert der Größe: Dafür braucht man die Funktion selbst, nicht eine Ableitung.";
  if (l === "rate") return "„Wie schnell“ fragt nach der Änderungsrate, also nach der Ableitung. Die Zeit ist gegeben, gesucht ist der Wert der Ableitung.";
  if (l === "max") return r === "fast" ? "f″(t) = 0 gehört zur größten Änderungsrate, nicht zum größten Wert." : r === "maxval" ? "Hier ist eine Zeit gesucht, kein Wert zu dieser Zeit." : "Der größte Wert liegt dort, wo die Änderungsrate 0 ist, also f′(t) = 0.";
  if (l === "fast") return r === "max" ? "Am schnellsten nimmt die Größe zu, wo die Änderungsrate selbst am größten ist: Dort gilt f″(t) = 0." : r === "maxval" ? "Hier ist eine Zeit gesucht, kein Wert zu dieser Zeit." : "Die stärkste Zunahme betrifft die Änderungsrate der Änderungsrate: Dort gilt f″(t) = 0.";
  if (l === "maxval") return "Der Wert selbst steht in f: Setze die Zeit aus der ersten Frage in f ein.";
  return DEF;
}

function alltagTask(rng: Rng, level: 1 | 2 | 3) {
  const c = pick(rng, CTX);
  const t = randInt(rng, 2, 6);
  const lvl = pick(rng, [10, 20, 30, 40, 50, 60, 80, 100]);
  const Q = qs(c, t, lvl, [randInt(rng, 0, 1), randInt(rng, 0, 1), randInt(rng, 0, 1)]);
  const keys = level === 1 ? ["value", "rate"] : level === 2 ? ["zero", "hit", "rate", "value"] : ["max", "fast", "maxval"];
  const extraKeys = level === 1 ? [pick(rng, ["zero", "max"])] : level === 2 ? [pick(rng, ["max", "d0", "f0"])] : [pick(rng, ["zero", "f0", "d0"])];
  const pairs: MPair[] = keys.map((k) => ({ key: k, left: Q[k].ask, right: Q[k].right }));
  const extras = extraKeys.map((k) => ({ key: k, right: Q[k].right }));
  const m = matchBuild(rng, shuffle(rng, pairs), extras, (l, r) => fs(c, altMsg(l, r)), "k11.sach-notation");
  const hint = level === 1
    ? `Bei „Wie groß“ nach ${tw(c, t)}: Ist der Wert ${fn(c, 0, String(t))} oder die Änderung ${fn(c, 1, String(t))} gefragt?`
    : level === 2
      ? `Welche Frage gibt eine Zeit vor und sucht einen Wert? Welche fragt nach einer Rate?`
      : `Welche Frage braucht ${c.f}′(t) = 0, welche ${c.f}″(t) = 0? Ordne die drei Fragen danach.`;
  const hintF = fs(c, hint);
  const hintRetry = level === 1
    ? undefined
    : level === 2
      ? `Bei zwei Fragen ist die Zeit gegeben, bei zwei ist sie gesucht. Wie schreibst du eine Gleichung, in der t die gesuchte Unbekannte ist?`
      : `Welche der drei Fragen sucht eine Zeit, welche einen Wert?`;
  const s = step(level === 1 ? "Ordne jeder Frage die passende Schreibweise zu. Eine Schreibweise bleibt übrig." : "Ordne jeder Frage die passende Schreibweise zu. Eine Schreibweise bleibt übrig.",
    [text(intro(c)), m.node], hintF, m.node.left.map((l, i) => `${l} → ${m.right[m.answer[i]]}`).join("; ") + ".", m.worked);
  return { context: `alltag${level}-${c.key}`, steps: [hintRetry ? { ...s, hintRetry } : s] };
}
sachBlocks.push(blk("sachfkt-alltag-uebersetzen", (level, rng) => alltagTask(rng, level)));

// ===========================================================================
// 28. sachfkt-funktionswert-ableitung

function deutung(c: Ctx, t: number, _v: number, r: number): { correct: string; wrong: { text: string; msg: string }[] } {
  const Qc = cap(c.q);
  const dir = r >= 0 ? "steigt" : "sinkt";
  const opp = r >= 0 ? "sinkt" : "steigt";
  return {
    correct: `${Qc} ${dir} nach ${tw(c, t)} um ${fmt(Math.abs(r))} ${c.rateUnit}.`,
    wrong: [
      { text: `${Qc} beträgt nach ${tw(c, t)} ${fmt(Math.abs(r))} ${c.unit}.`, msg: "Die Ableitung ist keine Menge, sondern eine Änderungsrate: Sie sagt, um wie viel sich die Größe pro Zeiteinheit ändert." },
      { text: `${Qc} ${opp} nach ${tw(c, t)} um ${fmt(Math.abs(r))} ${c.rateUnit}.`, msg: fs(c, "Das Vorzeichen von f′ entscheidet: Positiv heißt, die Größe nimmt zu; negativ heißt, sie nimmt ab.") },
      { text: `${Qc} ${dir} innerhalb von ${tw(c, t)} insgesamt um ${fmt(Math.abs(r))} ${c.unit}.`, msg: fs(c, "f′ gibt die Änderung pro Zeiteinheit an, nicht die Änderung über den ganzen Zeitraum.") },
    ],
  };
}

function fwaL1(rng: Rng) {
  const c = pick(rng, CTX), a = pick(rng, c.as), cc = pick(rng, c.cs);
  const g = gPoly(a, cc), t0 = randInt(rng, 1, 3 * a - 1);
  const v = at(g, t0), r = at(derive(g), t0);
  const s1 = step(`Berechne ${c.f}(${t0}).`, [text(intro(c)), fLine(c, g), text(`${c.f}(${t0}) = `, nn(v, numMist(v, [[r, `Das ist die Änderungsrate ${c.f}′(${t0}). Gesucht ist der Funktionswert ${c.f}(${t0}).`, `Du hast ${c.f}′ statt ${c.f} verwendet.`, `Setze ${t0} in ${c.f}(t) ein.`, "k11.f-statt-fs"], [at(g, -t0), "Achte beim Einsetzen auf das Vorzeichen bei t³ und t².", "Du hast mit dem Gegenwert der Zeit gerechnet.", "Setze genau die angegebene Zeit ein.", "k11.vz-testwert"]]), { unit: c.unit }))],
    `Bei t = ${t0}: Was ergibt ${t0}³, und was setzt du in ${c.f}(t) noch ein?`, `${c.f}(${t0}) = ${fmt(v)} ${c.unit}.`, [wl("Einsetzen", `In ${c.f}(t) ersetze ich t durch ${t0}.`, undefined, [`${c.f}(${t0}) = ${fmt(v)}`])]);
  const d = deutung(c, t0, v, r);
  const val = `${cap(c.q)} beträgt nach ${tw(c, t0)} ${fmt(v)} ${c.unit}.`;
  const ch = choice(rng, val, [`${cap(c.q)} ${r >= 0 ? "steigt" : "sinkt"} nach ${tw(c, t0)} um ${fmt(v)} ${c.rateUnit}.`, `${cap(c.q)} bleibt ${fmt(v)} ${c.tn} lang konstant.`], {
    [`${cap(c.q)} ${r >= 0 ? "steigt" : "sinkt"} nach ${tw(c, t0)} um ${fmt(v)} ${c.rateUnit}.`]: `${c.f}(${t0}) ist der Wert der Größe selbst, keine Änderungsrate. Die Änderungsrate wäre ${c.f}′.`,
    [`${cap(c.q)} bleibt ${fmt(v)} ${c.tn} lang konstant.`]: "Der Funktionswert gehört zu genau einem Zeitpunkt. Er sagt nichts darüber, wie lange etwas gleich bleibt.",
  });
  void d;
  const s2 = step("Was bedeutet das Ergebnis?", [text(`${c.f}(${t0}) = ${fmt(v)} ${c.unit}.`), ch], `Bei ${c.f}(${t0}) = ${fmt(v)}: Ist das der Wert zu einem Zeitpunkt oder eine Änderung pro Zeiteinheit?`, val, [wl("Bedeutung", `${c.f}(${t0}) ist der Wert der Größe zum Zeitpunkt t = ${t0}.`)]);
  return { context: `fwa1-${c.key}`, steps: [
    { ...s1, hintRetry: `Setze t = ${t0} in ${c.f}(t) = ${polyTextV(g, "t")} ein. Rechne zuerst ${t0}² und dann ${t0}³.` },
    { ...s2, hintRetry: `Der Funktionswert ${c.f}(${t0}) gehört zu genau einem Zeitpunkt. Eine Änderung pro Zeiteinheit wäre ${c.f}′(${t0}).` },
  ] };
}

function fwaL2(rng: Rng) {
  const c = pick(rng, CTX), a = pick(rng, c.as), cc = pick(rng, c.cs);
  const g = gPoly(a, cc), d1 = derive(g), t0 = retry(() => { const t = randInt(rng, 1, 3 * a - 1); return at(d1, t) !== 0 ? t : null; });
  const v = at(g, t0), r = at(d1, t0);
  const s1 = step(`Bilde ${c.f}′.`, [text(intro(c)), fLine(c, g), text(`${c.f}′(t) = `, tv(pinV(d1, "t"), "t", { mistakes: [
    { term: pinV(trim(g.slice(1)), "t"), message: "Der Exponent wird zum Faktor vor t – und der Exponent selbst wird um 1 kleiner.", tag: "Faktor vergessen", code: "k11.ableitung-potenz", why: "Du hast den Exponenten gesenkt, ihn aber nicht als Faktor vor t geschrieben." },
    ...(cc !== 0 ? [{ term: pinV(trim(d1.map((x, i) => (i === 0 ? x + cc : x))), "t"), message: "Der Summand ohne t verschwindet beim Ableiten.", tag: "Konstante bleibt", code: "k11.ableitung-konstante", why: "Eine Zahl ohne t hat die Änderungsrate 0; sie fällt beim Ableiten weg." }] : []),
  ] }))],
    `${c.f}(t) hat Grad ${g.length - 1}. Welcher Exponent wird beim Ableiten zum Faktor?`, `${c.f}′(t) = ${polyTextV(d1, "t")}.`, [wl("Ableiten", "Exponent als Faktor nach vorn, Exponent um 1 kleiner; eine Zahl ohne t fällt weg.", fxV(`${c.f}'`, d1, "t"))]);
  const s2 = step(`Berechne ${c.f}′(${t0}).`, [disp(fxV(`${c.f}'`, d1, "t")), text(`${c.f}′(${t0}) = `, nn(r, numMist(r, [[v, `Das ist der Funktionswert ${c.f}(${t0}). Gesucht ist die Änderungsrate ${c.f}′(${t0}).`, `Du hast ${c.f} statt ${c.f}′ verwendet.`, `Setze ${t0} in ${c.f}′(t) ein.`, "k11.f-statt-fs"], [at(d1, -t0), "Achte beim Einsetzen auf das Vorzeichen.", "Du hast mit dem Gegenwert der Zeit gerechnet.", "Setze genau die angegebene Zeit ein.", "k11.vz-testwert"]]), { unit: c.rateUnit }))],
    `Bei t = ${t0}: Welchen Wert hat ${c.f}′(${t0}) nach dem Einsetzen in ${polyTextV(d1, "t")}?`, `${c.f}′(${t0}) = ${fmt(r)} ${c.rateUnit}.`, [wl("Einsetzen", `In ${c.f}′(t) ersetze ich t durch ${t0}.`, undefined, [`${c.f}′(${t0}) = ${fmt(r)}`])]);
  const d = deutung(c, t0, v, r);
  const mist: Record<string, string> = {};
  d.wrong.forEach((w) => { mist[w.text] = w.msg; });
  const s3 = step("Was bedeutet das Ergebnis?", [text(`${c.f}′(${t0}) = ${fmt(r)} ${c.rateUnit}.`), choice(rng, d.correct, d.wrong.map((w) => w.text), mist)],
    `${c.f}′(${t0}) = ${fmt(r)}: Zunahme oder Abnahme? Und pro Zeiteinheit oder insgesamt?`, d.correct, [wl("Bedeutung", `${c.f}′(${t0}) = ${fmt(r)} ${r >= 0 ? "> 0: Die Größe nimmt zu" : "< 0: Die Größe nimmt ab"}, und zwar um ${fmt(Math.abs(r))} ${c.rateUnit}.`)]);
  return { context: `fwa2-${c.key}`, steps: [
    { ...s1, hintRetry: `${firstDerivStep(g, "t")} ${cc !== 0 ? "Der Summand ohne t fällt beim Ableiten weg." : "Leite die übrigen Summanden genauso ab."}` },
    { ...s2, hintRetry: `Setze t = ${t0} in ${polyTextV(d1, "t")} ein. Rechne zuerst ${t0}² und beachte das Vorzeichen.` },
    { ...s3, hintRetry: `Der Wert ${fmt(r)} ${c.rateUnit} ist die Änderung pro ${c.t1}. Ist er positiv, nimmt ${c.q} zu, sonst ab.` },
  ] };
}

/** Rundung auf Zehntel (wie die Prüfung) */
const r1 = (x: number) => Math.round(x * 10 + 1e-9) / 10;

function fwaL3(rng: Rng) {
  const c = pick(rng, CTX.filter((x) => x.key !== "freibad"));
  const cand = retry(() => {
    const p = pick(rng, [0.02, 0.04, 0.05, 0.1]), q = pick(rng, [-0.6, -0.5, -0.4, -0.3, -0.2]), r = pick(rng, [1.2, 1.5, 2, 2.4, 3]), s = pick(rng, [5, 8, 10, 12, 15]);
    const g: Poly = [s, r, q, p];
    const t0 = pick(rng, [1.5, 2.5, 3.5, 4.5, 5.5]);
    const v = at(g, t0), d = at(derive(g), t0);
    const tie = (x: number) => Math.abs(Math.abs(x * 10 - Math.trunc(x * 10)) - 0.5) < 0.03;
    if (Math.abs(d) < 0.15 || v < 1 || v > 150 || tie(v) || tie(d)) return null;
    for (let t = 0; t <= 8; t += 0.5) if (at(g, t) < 0) return null;
    return { g, t0, v, d };
  });
  const { g, t0, v, d } = cand;
  const d1 = derive(g);
  const s1 = step(`Berechne ${c.f}(${fmt(t0)}) auf Zehntel.`, [text(intro(c)), fLine(c, g, false), text(`${c.f}(${fmt(t0)}) ≈ `, nn(v, numMist(r1(v), [[r1(d), `Das ist die Änderungsrate ${c.f}′(${fmt(t0)}). Gesucht ist der Funktionswert.`, `Du hast ${c.f}′ statt ${c.f} verwendet.`, `Setze ${fmt(t0)} in ${c.f}(t) ein.`, "k11.f-statt-fs"]]), { unit: c.unit, round: 1 }))],
    `Bei t = ${fmt(t0)}: Rechne zuerst die Potenzen in ${c.f}(t). Welchen Wert erhältst du dann?`, `${c.f}(${fmt(t0)}) ≈ ${fmt(r1(v))} ${c.unit}.`, [wl("Einsetzen", `Mit dem Taschenrechner: ${c.f}(${fmt(t0)}) = ${fmt(v)}.`), wl("Runden", `Auf Zehntel: ${fmt(r1(v))}.`)]);
  const s2 = step(`Berechne ${c.f}′(${fmt(t0)}) auf Zehntel.`, [text(intro(c)), fLine(c, g, false), disp(fxV(`${c.f}'`, d1, "t", false)), text(`${c.f}′(${fmt(t0)}) ≈ `, nn(d, numMist(r1(d), [[r1(v), `Das ist der Funktionswert ${c.f}(${fmt(t0)}). Gesucht ist die Änderungsrate.`, `Du hast ${c.f} statt ${c.f}′ verwendet.`, `Setze ${fmt(t0)} in ${c.f}′(t) ein.`, "k11.f-statt-fs"]]), { unit: c.rateUnit, round: 1 }))],
    `Bei t = ${fmt(t0)}: Welchen Wert hat ${c.f}′(t) nach dem Ableiten?`, `${c.f}′(${fmt(t0)}) ≈ ${fmt(r1(d))} ${c.rateUnit}.`, [wl("Einsetzen", `Mit dem Taschenrechner: ${c.f}′(${fmt(t0)}) = ${fmt(d)}.`), wl("Runden", `Auf Zehntel: ${fmt(r1(d))}.`)]);
  const dd = deutung(c, t0, r1(v), r1(d));
  const Qc = cap(c.q), dir = d >= 0 ? "steigt" : "sinkt";
  const correct = `${Qc} beträgt nach ${tw(c, t0)} etwa ${fmt(r1(v))} ${c.unit} und ${dir} dabei um etwa ${fmt(Math.abs(r1(d)))} ${c.rateUnit}.`;
  const w1 = `${Qc} beträgt nach ${tw(c, t0)} etwa ${fmt(Math.abs(r1(d)))} ${c.unit} und ${dir} dabei um etwa ${fmt(r1(v))} ${c.rateUnit}.`;
  const w2 = `${Qc} beträgt nach ${tw(c, t0)} etwa ${fmt(r1(v))} ${c.unit} und ${d >= 0 ? "sinkt" : "steigt"} dabei um etwa ${fmt(Math.abs(r1(d)))} ${c.rateUnit}.`;
  const w3 = `${Qc} beträgt nach ${tw(c, t0)} etwa ${fmt(r1(v))} ${c.unit} und ${dir} innerhalb von ${tw(c, t0)} insgesamt um ${fmt(Math.abs(r1(d)))} ${c.unit}.`;
  void dd;
  const s3 = step("Formuliere das Ergebnis.", [text(`${c.f}(${fmt(t0)}) ≈ ${fmt(r1(v))} ${c.unit}, ${c.f}′(${fmt(t0)}) ≈ ${fmt(r1(d))} ${c.rateUnit}.`), choice(rng, correct, [w1, w2, w3], {
    [w1]: "Der Funktionswert gibt die Größe selbst an, die Ableitung die Änderung pro Zeiteinheit. Die beiden Zahlen sind vertauscht.",
    [w2]: fs(c, "Das Vorzeichen von f′ entscheidet: Positiv heißt, die Größe nimmt zu; negativ heißt, sie nimmt ab."),
    [w3]: fs(c, "f′ gibt die Änderung pro Zeiteinheit an, nicht die Änderung über den ganzen Zeitraum."),
  })], `Die Zahl ${fmt(r1(v))} gehört zur Größe, ${fmt(r1(d))} zur Änderung. Welche Einheit und welches Vorzeichen hat jede?`, correct, [wl("Wert", `${c.f}(${fmt(t0)}) ≈ ${fmt(r1(v))} ${c.unit}.`), wl("Änderung", `${c.f}′(${fmt(t0)}) ≈ ${fmt(r1(d))} ${c.rateUnit}: ${d >= 0 ? "Die Größe nimmt zu" : "Die Größe nimmt ab"}.`)]);
  return { context: `fwa3-${c.key}`, steps: [
    { ...s1, hintRetry: `Setze t = ${fmt(t0)} in ${c.f}(t) ein und rechne zuerst t³ und t². Runde das Ergebnis erst am Schluss auf Zehntel.` },
    { ...s2, hintRetry: `In ${c.f}′(t) = ${polyTextV(d1, "t")} setzt du t = ${fmt(t0)} ein. Runde erst am Schluss auf Zehntel.` },
    { ...s3, hintRetry: `Prüfe zuerst die Einheit: ${fmt(r1(v))} hat ${c.unit}, ${fmt(r1(d))} hat ${c.rateUnit}. Dann entscheidet das Vorzeichen von ${fmt(r1(d))} über zu oder ab.` },
  ] };
}
sachBlocks.push(blk("sachfkt-funktionswert-ableitung", (level, rng) => (level === 1 ? fwaL1(rng) : level === 2 ? fwaL2(rng) : fwaL3(rng))));

// ===========================================================================
// 29. sachfkt-extremum-rand

const DOMAIN_MSG = (t: number, lo: number, hi: number, ts: string) => `t = ${fmt(t)} liegt nicht im Zeitraum ${fmt(lo)} ≤ t ≤ ${fmt(hi)} (${ts}).`;
void DOMAIN_MSG;

function randL1(rng: Rng) {
  const c = pick(rng, CTX), a = pick(rng, c.as), cc = pick(rng, c.cs);
  const g = gPoly(a, cc), d1 = derive(g), lo = pick(rng, [1, 2]), hi = pick(rng, [2 * a + 1, 3 * a]);
  const vmax = at(g, 2 * a);
  const dom = `${lo} ≤ t ≤ ${hi}`;
  const ctxT = [text(intro(c)), fLine(c, g), text(`Betrachtet wird der Zeitraum ${dom}.`)];
  const s1 = step(`Bilde ${c.f}′.`, [...ctxT, text(`${c.f}′(t) = `, tv(pinV(d1, "t"), "t", { mistakes: [{ term: pinV(trim(g.slice(1)), "t"), message: "Der Exponent wird zum Faktor vor t – und der Exponent selbst wird um 1 kleiner.", tag: "Faktor vergessen", code: "k11.ableitung-potenz", why: "Du hast den Exponenten gesenkt, ihn aber nicht als Faktor vor t geschrieben." }] }))],
    `${c.f}(t) hat Grad ${g.length - 1}. Welcher Exponent wird beim Ableiten zum Faktor?`, `${c.f}′(t) = ${polyTextV(d1, "t")}.`, [wl("Ableiten", "Exponent als Faktor, Exponent um 1 kleiner.", fxV(`${c.f}'`, d1, "t"))]);
  const s2 = step(`Löse ${c.f}′(t) = 0 im Zeitraum ${dom}.`, [disp(fxV(`${c.f}'`, d1, "t")), lm([2 * a], { lead: "t =", mistakes: [{ value: 0, message: `t = 0 liegt nicht im Zeitraum ${dom}.`, why: "Du hast eine Lösung eingetragen, die außerhalb des Zeitraums liegt.", next: "Prüfe jede Lösung: Liegt sie im Zeitraum?", code: "k11.def-bereich" }] })],
    `Klammere t in ${c.f}′(t) = ${polyTextV(d1, "t")} aus. Welche der beiden Lösungen liegt zwischen t = ${lo} und t = ${hi}?`, `t = ${fmt(2 * a)}.`, [wl("Ausklammern", "t ausklammern und jeden Faktor gleich 0 setzen.", `${polyTex(d1, { v: "t" })}=0`), wl("Zeitraum", `t = 0 liegt nicht in ${dom}; t = ${fmt(2 * a)} liegt darin.`)]);
  const s3 = step("Bestimme den größten Wert.", [disp(fxV(c.f, g, "t")), text(`Der größte Wert von ${c.f} im Zeitraum ist `, nn(vmax, numMist(vmax, [[at(g, hi), "Das ist ein Randwert. Der größte Wert liegt hier an der Extremstelle im Inneren.", "Du hast den Wert am rechten Rand genommen.", "Setze die Extremstelle in die Funktion ein.", "k11.rand-statt-extrem"], [at(g, lo), "Das ist ein Randwert. Setze die Extremstelle ein.", "Du hast den Wert am linken Rand genommen.", "Setze die Extremstelle in die Funktion ein.", "k11.rand-statt-extrem"], [at(d1, 2 * a), `Das ist ${c.f}′ an der Stelle. Den Wert der Größe gibt ${c.f}.`, `Du hast ${c.f}′ statt ${c.f} verwendet.`, `Setze die Stelle in ${c.f} ein.`, "k11.f-statt-fs"]]), { unit: c.unit }), ".")],
    `An welcher Stelle wird ${c.f}(t) = ${polyTextV(g, "t")} am größten? Setze diese Stelle in den Term ein.`, `${fmt(vmax)} ${c.unit}.`, [wl("Einsetzen", `${c.f}(${fmt(2 * a)}) = ${fmt(vmax)} ${c.unit}.`), wl("Vergleich", `Die Randwerte ${c.f}(${lo}) = ${fmt(at(g, lo))} ${c.unit} und ${c.f}(${hi}) = ${fmt(at(g, hi))} ${c.unit} sind kleiner.`)]);
  return { context: `rand1-${c.key}`, steps: [
    { ...s1, hintRetry: `${firstDerivStep(g, "t")} ${cc !== 0 ? "Der Summand ohne t fällt beim Ableiten weg." : "Leite die übrigen Summanden genauso ab."}` },
    { ...s2, hintRetry: `In ${c.f}′(t) steckt t in jedem Summanden, also ist t = 0 eine Lösung. Prüfe die zweite Lösung mit ${dom}.` },
    { ...s3, hintRetry: `Setze t = ${fmt(2 * a)} in ${c.f}(t) = ${polyTextV(g, "t")} ein. Vergleiche den Wert mit den beiden Randwerten.` },
  ] };
}

/** Kubik mit g′ = k(t − p)(t − q): g = (k/3)t³ − (k/2)(p + q)t² + k·p·q·t + d */
function gK(k: number, p: number, q: number, d: number): Poly { return trim([d, k * p * q, -(k / 2) * (p + q), k / 3]); }

function randL2(rng: Rng) {
  const c = pick(rng, CTX);
  const t = retry(() => {
    const k = pick(rng, [3, -3]);
    const p = pick(rng, [0, 1, 2]), q = p + pick(rng, [2, 4]);
    if ((p + q) % 2 !== 0) return null;
    const lo = p + 1, hi = q + pick(rng, [1, 2]);
    if (lo >= q || hi > 9) return null;
    const base = gK(k, p, q, 0);
    const vals = [lo, q, hi].map((x) => at(base, x));
    const d = 40 - Math.min(...vals) + pick(rng, [0, 10, 20]);
    const g = gK(k, p, q, d);
    const gv = [lo, q, hi].map((x) => at(g, x));
    if (new Set(gv).size < 3 || Math.max(...gv) > 250 || Math.min(...gv) < 5) return null;
    return { k, p, q, lo, hi, g, gv };
  });
  const { k, p, q, lo, hi, g, gv } = t;
  const d1 = derive(g);
  const dom = `${lo} ≤ t ≤ ${hi}`;
  const head: Content[] = [text(intro(c)), fLine(c, g), text(`Betrachtet wird der Zeitraum ${dom}.`)];
  const s1 = step(`Bilde ${c.f}′.`, [...head, text(`${c.f}′(t) = `, tv(pinV(d1, "t"), "t", { mistakes: [{ term: pinV(trim(g.slice(1)), "t"), message: "Der Exponent wird zum Faktor vor t – und der Exponent selbst wird um 1 kleiner.", tag: "Faktor vergessen", code: "k11.ableitung-potenz", why: "Du hast den Exponenten gesenkt, ihn aber nicht als Faktor vor t geschrieben." }] }))],
    `${c.f}(t) hat Grad ${g.length - 1}. Welcher Exponent wird beim Ableiten zum Faktor?`, `${c.f}′(t) = ${polyTextV(d1, "t")}.`, [wl("Ableiten", "Exponent als Faktor, Exponent um 1 kleiner; Zahl ohne t fällt weg.", fxV(`${c.f}'`, d1, "t"))]);
  const s2 = step(`Löse ${c.f}′(t) = 0 im Zeitraum ${dom}.`, [disp(fxV(`${c.f}'`, d1, "t")), lm([q], { lead: "t =", mistakes: [{ value: p, message: `t = ${fmt(p)} liegt nicht im Zeitraum ${dom}.`, why: "Du hast eine Lösung eingetragen, die außerhalb des Zeitraums liegt.", next: "Prüfe jede Lösung: Liegt sie im Zeitraum?", code: "k11.def-bereich" }] })],
    `In ${c.f}′(t) = ${polyTextV(d1, "t")}: Welche Lösung liegt zwischen t = ${lo} und t = ${hi}?`, `t = ${fmt(q)}.`, [wl("Lösen", `${c.f}′(t) = 0 hat die Lösungen t = ${fmt(p)} und t = ${fmt(q)}.`), wl("Zeitraum", `Nur t = ${fmt(q)} liegt in ${dom}.`)]);
  const xs = [lo, q, hi];
  const tab: Content = { t: "table", head: [["Zeit t"], [`${c.f}(t) in ${c.unit}`]], rows: xs.map((x, i) => [[`t = ${fmt(x)}`], [nn(gv[i], numMist(gv[i], [[at(d1, x), `Das ist ${c.f}′(${fmt(x)}). Gesucht ist der Wert ${c.f}(${fmt(x)}).`, `Du hast ${c.f}′ statt ${c.f} verwendet.`, `Setze ${fmt(x)} in ${c.f}(t) ein.`, "k11.f-statt-fs"]]))]]), rowHeads: true };
  const s3 = step("Berechne die Werte am Rand und an der Extremstelle.", [disp(fxV(c.f, g, "t")), text(`Zu prüfen: t = ${fmt(lo)}, t = ${fmt(q)}, t = ${fmt(hi)}.`), tab],
    `Welcher der drei Werte ist am größten? Vergleiche die Tabelle.`, xs.map((x, i) => `${c.f}(${fmt(x)}) = ${fmt(gv[i])}`).join(", ") + ".", xs.map((x, i) => wl(`t = ${fmt(x)}`, `${c.f}(${fmt(x)}) = ${fmt(gv[i])} ${c.unit}.`)));
  const opts = xs.map((x) => `t = ${fmt(x)}`);
  const iMin = gv.indexOf(Math.min(...gv)), iMax = gv.indexOf(Math.max(...gv));
  const sm = (ans: number, what: string) => selFixed(opts, ans, (i) => `Vergleiche die drei Werte: ${c.f}(${fmt(xs[i])}) = ${fmt(gv[i])}. Gesucht ist der ${what}.`, { tag: "falsche Zeit", code: "k11.rand-vergleich" });
  const s4 = step("Lies den kleinsten und den größten Wert ab.", [text("Werte: " + xs.map((x, i) => `${c.f}(${fmt(x)}) = ${fmt(gv[i])}`).join(", ") + "."), text(`Der kleinste Wert liegt bei `, sm(iMin, "kleinste Wert"), `, der größte bei `, sm(iMax, "größte Wert"), ".")],
    `Welcher der drei Werte ist der kleinste, welcher der größte?`, `Kleinster Wert: ${opts[iMin]}; größter Wert: ${opts[iMax]}.`, [wl("Vergleich", `${gv.map(fmt).join(", ")}: klein ${fmt(Math.min(...gv))}, groß ${fmt(Math.max(...gv))}.`)]);
  void k;
  return { context: `rand2-${c.key}`, steps: [
    { ...s1, hintRetry: `${firstDerivStep(g, "t")} Der Summand ohne t fällt beim Ableiten weg.` },
    { ...s2, hintRetry: `Teile ${c.f}′(t) = ${polyTextV(d1, "t")} = 0 durch ${fmt(k)}. Zerlege die quadratische Gleichung danach in zwei Faktoren.` },
    { ...s3, hintRetry: `Rechne die Tabelle Zeile für Zeile: erst t = ${fmt(lo)}, dann t = ${fmt(q)}, dann t = ${fmt(hi)}.` },
    s4,
  ] };
}

function randL3(rng: Rng) {
  const c = pick(rng, CTX), a = pick(rng, c.as), cc = pick(rng, c.cs);
  const inc = coin(rng);
  const g = gPoly(a, cc), d1 = derive(g);
  let lo: number, hi: number;
  if (inc) { lo = 0; hi = randInt(rng, 2, 2 * a - 1); } else { lo = randInt(rng, 2 * a + 1, 3 * a - 1); hi = 3 * a; }
  const dom = `${lo} ≤ t ≤ ${hi}`;
  const cands = inc ? [0] : [];
  const pts = [lo, hi, 2 * a];
  const best = inc ? hi : lo;
  const head: Content[] = [text(intro(c)), fLine(c, g), text(`Betrachtet wird der Zeitraum ${dom}.`)];
  const s1 = step(`Bilde ${c.f}′.`, [...head, text(`${c.f}′(t) = `, tv(pinV(d1, "t"), "t", { mistakes: [{ term: pinV(trim(g.slice(1)), "t"), message: "Der Exponent wird zum Faktor vor t – und der Exponent selbst wird um 1 kleiner.", tag: "Faktor vergessen", code: "k11.ableitung-potenz", why: "Du hast den Exponenten gesenkt, ihn aber nicht als Faktor vor t geschrieben." }] }))],
    `${c.f}(t) hat Grad ${g.length - 1}. Welcher Exponent wird beim Ableiten zum Faktor?`, `${c.f}′(t) = ${polyTextV(d1, "t")}.`, [wl("Ableiten", "Exponent als Faktor, Exponent um 1 kleiner.", fxV(`${c.f}'`, d1, "t"))]);
  const outs = [0, 2 * a].filter((x) => !cands.includes(x));
  const s2 = step(`Löse ${c.f}′(t) = 0 im Zeitraum ${dom}.`, [disp(fxV(`${c.f}'`, d1, "t")), lm(cands, { lead: "t =", mistakes: outs.map((x) => ({ value: x, message: `t = ${fmt(x)} liegt nicht im Zeitraum ${dom}.`, why: "Du hast eine Lösung eingetragen, die außerhalb des Zeitraums liegt.", next: "Prüfe jede Lösung: Liegt sie im Zeitraum?", code: "k11.def-bereich" })) })],
    `In ${c.f}′(t) = ${polyTextV(d1, "t")} steckt t in jedem Summanden. Welche Lösung liegt zwischen t = ${lo} und t = ${hi}?`, cands.length ? `t = ${cands.map(fmt).join(", ")} (Randpunkt).` : "Keine Lösung im Zeitraum.",
    [wl("Lösen", `${c.f}′(t) = 0 hat die Lösungen t = 0 und t = ${fmt(2 * a)}.`), wl("Zeitraum", cands.length ? `t = 0 liegt am linken Rand des Zeitraums; t = ${fmt(2 * a)} liegt außerhalb.` : `Weder t = 0 noch t = ${fmt(2 * a)} liegt in ${dom}.`)]);
  const vlo = at(g, lo), vhi = at(g, hi);
  const s3 = step("Berechne die Randwerte.", [disp(fxV(c.f, g, "t")), text(`${c.f}(${fmt(lo)}) = `, nn(vlo, numMist(vlo, [[at(g, 2 * a), `Die Stelle t = ${fmt(2 * a)} liegt nicht im Zeitraum. Setze den linken Rand ein.`, "Du hast die Stelle außerhalb des Zeitraums eingesetzt.", `Setze t = ${fmt(lo)} ein.`, "k11.def-bereich"]]), { unit: c.unit }), `   ${c.f}(${fmt(hi)}) = `, nn(vhi, numMist(vhi, [[at(g, 2 * a), `Die Stelle t = ${fmt(2 * a)} liegt nicht im Zeitraum. Setze den rechten Rand ein.`, "Du hast die Stelle außerhalb des Zeitraums eingesetzt.", `Setze t = ${fmt(hi)} ein.`, "k11.def-bereich"]]), { unit: c.unit }))],
    `Setze t = ${lo} und t = ${hi} in ${c.f}(t) = ${polyTextV(g, "t")} ein. Welcher Randwert ist größer?`, `${c.f}(${fmt(lo)}) = ${fmt(vlo)}, ${c.f}(${fmt(hi)}) = ${fmt(vhi)}.`, [wl("Linker Rand", `${c.f}(${fmt(lo)}) = ${fmt(vlo)} ${c.unit}.`), wl("Rechter Rand", `${c.f}(${fmt(hi)}) = ${fmt(vhi)} ${c.unit}.`)]);
  const opts = [...new Set(pts)].sort((x, y) => x - y).map((x) => `t = ${fmt(x)}`);
  const ansIdx = opts.indexOf(`t = ${fmt(best)}`);
  const s4 = step("Wo ist der Wert am größten?", [text(`Zeitraum ${dom}; ${c.f}(${fmt(lo)}) = ${fmt(vlo)}, ${c.f}(${fmt(hi)}) = ${fmt(vhi)}.`), text(`Der größte Wert im Zeitraum liegt bei `, selFixed(opts, ansIdx, (i) => i === opts.indexOf(`t = ${fmt(2 * a)}`) ? `t = ${fmt(2 * a)} liegt nicht im Zeitraum ${dom}.` : "Vergleiche die Randwerte: Der größere gehört zum größten Wert.", { tag: "falsche Stelle", code: "k11.rand-vergleich" }), ".")],
    `Vergleiche ${c.f}(${lo}) = ${fmt(vlo)} und ${c.f}(${hi}) = ${fmt(vhi)}. Welcher Wert ist größer?`, `${opts[ansIdx]}.`, [wl("Vergleich", `${c.f}(${fmt(lo)}) = ${fmt(vlo)} und ${c.f}(${fmt(hi)}) = ${fmt(vhi)}: Der größere Wert liegt bei t = ${fmt(best)}.`)]);
  return { context: `rand3-${c.key}`, steps: [
    { ...s1, hintRetry: `${firstDerivStep(g, "t")} Der Summand ohne t fällt beim Ableiten weg.` },
    { ...s2, hintRetry: `In ${c.f}′(t) = ${polyTextV(d1, "t")} steckt t in jedem Summanden. Klammere t aus und prüfe beide Lösungen mit ${dom}.` },
    { ...s3, hintRetry: `Setze t = ${fmt(lo)} in ${c.f}(t) = ${polyTextV(g, "t")} ein und danach t = ${fmt(hi)}. Vergleiche die beiden Werte.` },
    s4,
  ] };
}
sachBlocks.push(blk("sachfkt-extremum-rand", (level, rng) => (level === 1 ? randL1(rng) : level === 2 ? randL2(rng) : randL3(rng))));

// ===========================================================================
// 30. sachfkt-maximale-aenderung

const ZUAB = ["am stärksten zu", "am stärksten ab", "weder zu noch ab"];

/** c(t) = ε(−t³ + 3a·t²) + q·t, Wendestelle bei t = a */
function cPoly(eps: number, a: number, q: number): Poly { return trim([0, q, 3 * a * eps, -eps]); }

function maxChange(rng: Rng, level: 1 | 2 | 3) {
  const c = pick(rng, CTX.filter((x) => x.key !== "gewaechshaus"));
  const a = pick(rng, [2, 3, 4]);
  const eps = pick(rng, [1, -1]);
  const q = level === 3 ? (eps > 0 ? pick(rng, [-6, -3, 6, 9, 12]) : pick(rng, [6, 9, 12, 18, 24])) : pick(rng, [-6, -3, 0, 3, 6]);
  const g0 = cPoly(eps, a, q);
  // Sachgrößen nie negativ: Anfangswert so wählen, dass g im Bereich [0; 2a] nicht unter 0 fällt
  let mn = 0; for (let t = 0; t <= 2 * a + 1e-9; t += 0.05) mn = Math.min(mn, at(g0, t));
  const g = add(g0, [(mn < 0 ? Math.ceil(-mn) + 1 : 0) + pick(rng, [0, 5, 10])]);
  const d1 = derive(g), d2 = derive(g, 2);
  const rate = at(d1, a);
  if (c.key === "drohne" && Math.abs(rate) > 15) return maxChange(rng, level);
  // Bedingung: Wendestelle liefert wirklich die stärkste Zu- bzw. Abnahme: eps > 0 → Maximum von g′ (rate > 0 verlangt), eps < 0 → Minimum (rate < 0 verlangt)
  if (level === 3 && ((eps > 0 && rate <= 0) || (eps < 0 && rate >= 0))) return maxChange(rng, level);
  const word = eps > 0 ? 0 : 1;
  const head: Content[] = [text(intro(c)), fLine(c, g)];
  const qGap = (): SelectGap => selFixed(ZUAB, word, (i) => i === 2 ? fs(c, "Prüfe den berechneten Wert der Änderungsrate: Ist er 0? An der Wendestelle ist f′ am größten oder am kleinsten, nicht 0.") : "Schau auf das Vorzeichen der berechneten Änderungsrate: Positiv heißt, die Größe nimmt zu; negativ heißt, sie nimmt ab.", { tag: "Richtung", code: "k11.zunahme-abnahme", next: fs(c, "Ein positiver Wert von f′ heißt Zunahme, ein negativer Abnahme.") });
  const sentence = (t: number) => [`Bei t = ${fmt(t)} nimmt ${c.q} `, qGap(), "."] as (string | SelectGap)[];
  const rateNum = (t: number) => nn(rate, numMist(rate, [[at(g, t), `Das ist der Funktionswert ${c.f}(${fmt(t)}). Gesucht ist die Änderungsrate ${c.f}′(${fmt(t)}).`, `Du hast ${c.f} statt ${c.f}′ verwendet.`, `Setze ${fmt(t)} in ${c.f}′(t) ein.`, "k11.f-statt-fs"], [at(d2, t), `Das ist ${c.f}″(${fmt(t)}).`, `Du hast ${c.f}″ statt ${c.f}′ verwendet.`, `Setze ${fmt(t)} in ${c.f}′(t) ein.`, "k11.falsche-funktion"]]), { unit: c.rateUnit });
  if (level === 1) {
    const s1 = step(`Berechne ${c.f}′(${a}).`, [...head, text(`Bei t = ${a} ${c.ts === "Monaten" ? "Monaten" : c.ts} ist die Wendestelle (${c.f}″(${a}) = 0).`), disp(fxV(`${c.f}'`, d1, "t")), text(`${c.f}′(${a}) = `, rateNum(a))],
      `In ${c.f}′(t) = ${polyTextV(d1, "t")}: Was ergibt sich bei t = ${a}?`, `${c.f}′(${a}) = ${fmt(rate)} ${c.rateUnit}.`, [wl("Einsetzen", `${c.f}′(${a}) = ${fmt(rate)} ${c.rateUnit}.`)]);
    const s2 = step("Was bedeutet das an der Wendestelle?", [text(`${c.f}″(${a}) = 0, ${c.f}′(${a}) = ${fmt(rate)} ${c.rateUnit}.`), text(...sentence(a))],
      `Die Änderungsrate bei t = ${a} ist am größten oder am kleinsten. Welches Vorzeichen hat ${c.f}′(${a})?`, `Bei t = ${a} nimmt ${c.q} ${ZUAB[word]}.`, [wl("Vorzeichen", `${c.f}′(${a}) = ${fmt(rate)} ${c.rateUnit} ${rate > 0 ? "> 0" : "< 0"}.`), wl("Schluss", `Die Wendestelle ist ${word === 0 ? "das Maximum" : "das Minimum"} von ${c.f}′: ${ZUAB[word]}.`)]);
    return { context: `chg1-${c.key}`, steps: [
      { ...s1, hintRetry: `Setze t = ${a} in ${c.f}′(t) = ${polyTextV(d1, "t")} ein. Rechne zuerst ${a}² und beachte dann die Vorzeichen.` },
      s2,
    ] };
  }
  const s1 = step(`Bilde ${c.f}″.`, [...head, text(`${c.f}″(t) = `, tv(pinV(d2, "t"), "t", { mistakes: [{ term: pinV(d1, "t"), message: "Hier wird noch einmal abgeleitet: Leite das Ergebnis der ersten Ableitung ab.", tag: "zu wenig abgeleitet", code: "k11.zweimal-abgeleitet", why: "Du hast nur einmal abgeleitet." }] }))],
    `${c.f}(t) hat Grad ${g.length - 1}. Welcher Term bleibt nach der ersten Ableitung?`, `${c.f}″(t) = ${polyTextV(d2, "t")}.`, [wl("Erste Ableitung", "", fxV(`${c.f}'`, d1, "t")), wl("Zweite Ableitung", "", fxV(`${c.f}''`, d2, "t"))]);
  const s2 = step(`Löse ${c.f}″(t) = 0.`, [disp(fxV(`${c.f}''`, d2, "t")), lm([a], { lead: "t =", mistakes: [{ value: 2 * a, message: `Das ist die Nullstelle von ${c.f}′, nicht von ${c.f}″.`, why: `Du hast ${c.f}′ gleich null gesetzt.`, next: `Setze ${c.f}″ gleich null.`, code: "k11.f-statt-fs" }, { value: -a, message: "Prüfe das Vorzeichen der Lösung.", why: "Du hast das Vorzeichen vertauscht.", next: `Setze die Lösung in ${c.f}″ ein: Kommt 0 heraus?`, code: "k11.nullfaktor" }] })],
    `Setze ${polyTextV(d2, "t")} gleich 0. Welche Lösung ist positiv?`, `t = ${fmt(a)}.`, [wl("Gleichung", `${c.f}″(t) = 0.`, `${polyTex(d2, { v: "t" })}=0`), wl("Lösen", `t = ${fmt(a)}.`)]);
  if (level === 2) {
    const s3 = step(`Berechne ${c.f}′(${a}).`, [disp(fxV(`${c.f}'`, d1, "t")), text(`${c.f}′(${a}) = `, rateNum(a))], `In ${c.f}′(t) = ${polyTextV(d1, "t")}: Was ergibt sich bei t = ${a}?`, `${c.f}′(${a}) = ${fmt(rate)} ${c.rateUnit}.`, [wl("Einsetzen", `${c.f}′(${a}) = ${fmt(rate)} ${c.rateUnit}.`)]);
    const s4 = step("Was bedeutet das?", [text(`${c.f}″(${a}) = 0, ${c.f}′(${a}) = ${fmt(rate)} ${c.rateUnit}.`), text(...sentence(a))], `Bei t = ${a} ist ${c.f}′(${a}) = ${fmt(rate)}. Nimmt ${c.q} dann zu oder ab?`, `Bei t = ${a} nimmt ${c.q} ${ZUAB[word]}.`, [wl("Schluss", `${c.f}′(${a}) = ${fmt(rate)} ${c.rateUnit}: ${ZUAB[word]}.`)]);
    return { context: `chg2-${c.key}`, steps: [
      { ...s1, hintRetry: `${firstDerivStep(g, "t")} Leite dieses Ergebnis noch einmal ab.` },
      { ...s2, hintRetry: `${c.f}″(t) = ${polyTextV(d2, "t")} = 0 ist linear. Bringe die Zahl ohne t auf die andere Seite und teile durch den Faktor vor t.` },
      { ...s3, hintRetry: `Setze t = ${a} in ${c.f}′(t) = ${polyTextV(d1, "t")} ein. Rechne zuerst ${a}² und beachte dann die Vorzeichen.` },
      s4,
    ] };
  }
  // Stufe 3: Gleichung wählen am Anfang
  const opts = [`${c.f}(t) = 0`, `${c.f}′(t) = 0`, `${c.f}″(t) = 0`];
  const sA = step("Welche Gleichung löst du?", [...head.slice(0, 2), text(`Wann ändert sich ${c.q} am stärksten?`), choice(rng, opts[2], [opts[0], opts[1]], {
    [opts[1]]: `Damit findest du die Hoch- und Tiefpunkte von ${c.f}, nicht die stärkste Änderung.`,
    [opts[0]]: `${c.f}(t) = 0 fragt nach der Zeit, zu der die Größe gleich null ist.` })],
    `${c.f}(t) hat Grad ${g.length - 1}. Wann wird ${c.f}′ am größten?`, `${opts[2]}.`, [wl("Idee", `Die Änderungsrate ${c.f}′ ist selbst am größten bzw. kleinsten, wo ${c.f}″ = 0 gilt.`)]);
  const s3 = step(`Berechne ${c.f}′(${a}).`, [disp(fxV(`${c.f}'`, d1, "t")), text(`${c.f}′(${a}) = `, rateNum(a))], `In ${c.f}′(t) = ${polyTextV(d1, "t")}: Was ergibt sich bei t = ${a}?`, `${c.f}′(${a}) = ${fmt(rate)} ${c.rateUnit}.`, [wl("Einsetzen", `${c.f}′(${a}) = ${fmt(rate)} ${c.rateUnit}.`)]);
  const s4 = step("Was bedeutet das?", [text(`${c.f}″(${a}) = 0, ${c.f}′(${a}) = ${fmt(rate)} ${c.rateUnit}.`), text(...sentence(a))], `Bei t = ${a} ist ${c.f}′(${a}) = ${fmt(rate)}. Nimmt ${c.q} dann zu oder ab?`, `Bei t = ${a} nimmt ${c.q} ${ZUAB[word]}.`, [wl("Schluss", `${c.f}′(${a}) = ${fmt(rate)} ${c.rateUnit}: ${ZUAB[word]}.`)]);
  return { context: `chg3-${c.key}`, steps: [
    sA,
    { ...s2, hintRetry: `${c.f}″(t) = ${polyTextV(d2, "t")} = 0 ist linear. Bringe die Zahl ohne t auf die andere Seite und teile durch den Faktor vor t.` },
    { ...s3, hintRetry: `Setze t = ${a} in ${c.f}′(t) = ${polyTextV(d1, "t")} ein. Rechne zuerst ${a}² und beachte dann die Vorzeichen.` },
    s4,
  ] };
}
sachBlocks.push(blk("sachfkt-maximale-aenderung", (level, rng) => maxChange(rng, level)));

// ===========================================================================
// 31. sachfkt-graph-text-zuordnen

const TIME_WIN = { xMin: 0, xMax: 8, yMin: 0, yMax: 8, xStep: 1, yStep: 1, yLabelEvery: 2 };
const fnGraph = (fnStr: string) => ({ t: "coord" as const, ...TIME_WIN, xLabel: "t", yLabel: "y", xLabelEvery: 2, graphs: [{ fn: fnStr }] });

/** Parabel mit Scheitel (tp | vp) und Öffnung oben/unten als Vorschrift */
const parab = (tp: number, vp: number, up: boolean, w = 0.45) => `${up ? "" : "-"}${w}*(x-${tp})^2+${vp}`;

function textFn(rng: Rng, level: 1 | 2 | 3) {
  const c = pick(rng, CTX);
  const Qc = cap(c.q);
  if (level === 1) {
    const peak = coin(rng);
    const tp = pick(rng, [2, 3, 4, 5]), vp = peak ? pick(rng, [5, 6, 7]) : pick(rng, [1, 2]);
    const txt = peak ? `${Qc} steigt zunächst und erreicht nach ${tw(c, tp)} den Höchstwert. Danach sinkt ${c.pr}.` : `${Qc} sinkt zunächst und erreicht nach ${tw(c, tp)} den Tiefstwert. Danach steigt ${c.pr}.`;
    const txt2 = peak ? txt : txt;
    const correct = parab(tp, vp, !peak);
    const wrongs: { fn: string; msg: string }[] = [
      { fn: parab(tp, peak ? 2 : 6, peak), msg: peak ? "Hier sinkt die Größe zuerst und steigt dann. Im Text steigt sie zuerst." : "Hier steigt die Größe zuerst und sinkt dann. Im Text sinkt sie zuerst." },
      { fn: parab(tp === 4 ? 2 : 6, vp, !peak), msg: `Der Höchst- bzw. Tiefstwert liegt im Text bei ${tw(c, tp)}. Lies die Zeit auf der waagerechten Achse ab.` },
      { fn: peak ? "0.9*x+0.5" : "7-0.9*x", msg: "Dieser Graph ist eine Gerade: Die Größe steigt oder sinkt immer. Im Text ändert sich die Richtung." },
    ];
    const order = shuffle(rng, [{ fn: correct, msg: "" }, ...wrongs]);
    const ci = order.findIndex((o) => o.fn === correct);
    const s = step("Welcher Graph passt zum Text?", [text(txt2), { t: "choice", options: order.map((_, i) => "ABCD"[i]), answer: [ci], cards: order.map((o) => fnGraph(o.fn)), mistakes: order.map((o, i) => ({ option: i, message: o.msg, tag: "passt nicht", code: "k11.graph-text" })).filter((m) => m.message) }],
      `Der Text nennt den ${peak ? "Höchst" : "Tiefst"}wert nach t = ${tp}. Steigt oder sinkt die Größe vorher?`, `Graph ${"ABCD"[ci]}.`, [wl("Verlauf", peak ? "Erst Anstieg, dann Abfall: ein Hochpunkt." : "Erst Abfall, dann Anstieg: ein Tiefpunkt."), wl("Zeit", `Der ${peak ? "Höchst" : "Tief"}wert liegt bei t = ${tp}.`)]);
    return { context: `gt1-${c.key}`, steps: [{ ...s, hintRetry: `Der Scheitel liegt bei t = ${tp}. Ist er dort ein höchster oder ein tiefster Punkt, und wie ist die Parabel dann geöffnet?` }] };
  }
  if (level === 2) {
    const [p, q] = retry(() => { const p = randInt(rng, 1, 3), q = p + pick(rng, [2, 3]); return q <= 6 ? [p, q] : null; });
    const k = pick(rng, [-1, 1]);
    const v0 = 3.5;
    const make = (pp: number, qq: number, kk: number) => {
      const amp = 0.06 * 1; void amp;
      // g′ = kk·s·(x − pp)(x − qq) mit Skalierung, Mitte bei v0
      const sc = 6 / Math.pow(qq - pp, 3);
      const base = (x: string) => `${kk * sc}*(((${x})^3)/3-(${pp + qq})*((${x})^2)/2+${pp * qq}*(${x}))`;
      const mid = (pp + qq) / 2;
      const off = `${v0}-${kk * sc}*((${mid})^3/3-(${pp + qq})*(${mid})^2/2+${pp * qq}*(${mid}))`;
      return `${base("x")}+${off}`;
    };
    // k = −1: f′ = −(x−p)(x−q): g fällt bis p, steigt bis q, fällt danach (Tiefpunkt bei p, Hochpunkt bei q)
    const first = k < 0 ? "sinkt" : "steigt", second = k < 0 ? "steigt" : "sinkt", third = k < 0 ? "sinkt" : "steigt";
    const txt = `${Qc} ${first} zunächst bis zur ${c.t1 === "Monat" ? "Zeit" : "Zeit"} t = ${p}, ${second} dann bis t = ${q} und ${third} danach wieder.`;
    const correct = make(p, q, k), w1 = make(p, q, -k);
    const w2 = make(p === 1 ? 3 : 1, p === 1 ? 6 : 4, -k), w3 = parab(Math.round((p + q) / 2), 6, k > 0 ? true : false);
    // gültige Zuordnung: correct = Verlauf, der zuerst „first“ macht
    const wrongs = [
      { fn: w1, msg: `Hier ist die Reihenfolge vertauscht: Im Text ${first} die Größe zuerst.` },
      { fn: w2, msg: "Die Stellen, an denen sich die Richtung ändert, liegen hier anders als im Text. Lies sie auf der waagerechten Achse ab." },
      { fn: w3, msg: "Dieser Graph ist eine Parabel mit nur einem Richtungswechsel. Im Text wechselt die Richtung zweimal." },
    ];
    const order = shuffle(rng, [{ fn: correct, msg: "" }, ...wrongs]);
    const ci = order.findIndex((o) => o.fn === correct);
    const s = step("Welcher Graph passt zum Text?", [text(txt), { t: "choice", options: order.map((_, i) => "ABCD"[i]), answer: [ci], cards: order.map((o) => fnGraph(o.fn)), mistakes: order.map((o, i) => ({ option: i, message: o.msg, tag: "passt nicht", code: "k11.graph-text" })).filter((m) => m.message) }],
      `Der Text nennt zwei Zeiten: t = ${p} und t = ${q}. Wie oft wechselt dort die Richtung?`, `Graph ${"ABCD"[ci]}.`, [wl("Verlauf", `${first} bis t = ${p}, ${second} bis t = ${q}, dann ${third}.`), wl("Graph", `Nur Graph ${"ABCD"[ci]} hat zwei Richtungswechsel bei t = ${p} und t = ${q} in dieser Reihenfolge.`)]);
    return { context: `gt2-${c.key}`, steps: [{ ...s, hintRetry: `Betrachte zuerst nur den Abschnitt bis t = ${p}: Dort ${first} die Größe. Welcher Graph zeigt das?` }] };
  }
  // Stufe 3: Höchstwert bei P = 2a, stärkste Zunahme (Wendestelle) bei a
  const a = pick(rng, [1, 2, 3]);
  const P = 2 * a;
  const H = pick(rng, [4, 5, 6]);
  const cubicPeak = (pp: number, hh: number) => `${hh}*(3*(x/${pp})^2-2*(x/${pp})^3)`;
  const early = (() => { const z = -2, f0 = 2.5; const cc = (H - f0) / (P * P * (P / 6 - z / 2)); return polyFn(trim([f0, -cc * z * P, (cc * (z + P)) / 2, -cc / 3])); })();
  const correct = cubicPeak(P, H);
  const txt = `${Qc} nimmt nach ${tw(c, a)} am schnellsten zu. Den Höchstwert erreicht ${c.pr} nach ${tw(c, P)}.`;
  const wrongs = [
    { fn: cubicPeak(a === 1 ? 3 : a, H), msg: `Der Höchstwert liegt hier nicht bei t = ${P}. Lies den Hochpunkt auf der waagerechten Achse ab.` },
    { fn: `${H - 2}+0.03*(x-${P})^3+0.4*(x-${P})`, msg: "Dieser Graph hat keinen Höchstwert: Er steigt immer. Im Text steigt die Größe nur bis zum Höchstwert." },
    { fn: early, msg: "Der Höchstwert liegt hier richtig, aber die stärkste Zunahme (das steilste Stück) liegt früher, und der Graph beginnt nicht bei 0. Die stärkste Zunahme liegt an der Wendestelle, genau in der Mitte zwischen Start und Höchstwert." },
  ];
  const order = shuffle(rng, [{ fn: correct, msg: "" }, ...wrongs]);
  const ci = order.findIndex((o) => o.fn === correct);
  const s = step("Welcher Graph passt zum Text?", [text(txt), { t: "choice", options: order.map((_, i) => "ABCD"[i]), answer: [ci], cards: order.map((o) => fnGraph(o.fn)), mistakes: order.map((o, i) => ({ option: i, message: o.msg, tag: "passt nicht", code: "k11.graph-text" })).filter((m) => m.message) }],
    `Woran unterscheiden sich die Graphen zwischen t = ${a} und t = ${P}?`, `Graph ${"ABCD"[ci]}.`,
    [wl("Hochpunkt", `Höchstwert bei t = ${P}.`), wl("Steilstes Stück", `Stärkste Zunahme bei t = ${a}, der Mitte zwischen Start und Hochpunkt.`)]);
  return { context: `gt3-${c.key}`, steps: [{ ...s, hintRetry: `Schau zuerst auf den Hochpunkt: Nur zwei Graphen haben ihn bei t = ${P}. Danach entscheidet die Steigung bei t = ${a}.` }] };
}
sachBlocks.push(blk("sachfkt-graph-text-zuordnen", (level, rng) => textFn(rng, level)));

export { cardsWin, farApart, graphCoord, fromRoots, misN };
