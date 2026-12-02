// Jahrgang 12/13 · Kapitel 9.5 (Datei b, Teil 3): binprob-modellketten, binprob-entscheidung.
// Siehe scratchpad q/DESIGN-KAP9.md (9.5). Bausteine: util-k12-k9.ts, util-k12-k9a.ts, util-k12-k9b.ts, util-k12-k8.ts.

import type { BlockDef, Mistake, Rng } from "../types";
import { text, wl, retry } from "./util-k12-k8";
import { binomCdf, binomPmf, roundDec } from "./util-k12-k9";
import { step } from "./util-k12-k9a";
import { blkSafe, type Draft, aligned, choiceFixed, dt, dx, edgeDist, f4, fx, nf, pick, pm, randInt, shuffle, t4, tx } from "./util-k12-k9b";

const pw = (base: string, e: number): string => (e === 1 ? base : `${base}^{${e}}`);
const pct1 = (v: number): string => `${fx(v * 100, 1)} %`;
const pctN = (v: number): string => `${dt(v)} %`;

// ===========================================================================
// binprob-modellketten

interface Item { none: string; one: string; pl: string; unit: string; box: string }
const ITEMS: Item[] = [
  { none: "kein Ladekabel", one: "ein Ladekabel", pl: "Ladekabel", unit: "Ladekabel", box: "Packung" },
  { none: "keine Leuchtdiode", one: "eine Leuchtdiode", pl: "Leuchtdioden", unit: "Leuchtdioden", box: "Packung" },
  { none: "kein Kopfhörer", one: "ein Kopfhörer", pl: "Kopfhörer", unit: "Kopfhörer", box: "Kiste" },
  { none: "keine Dichtung", one: "eine Dichtung", pl: "Dichtungen", unit: "Dichtungen", box: "Tüte" },
  { none: "kein Akku", one: "ein Akku", pl: "Akkus", unit: "Akkus", box: "Packung" },
];
const Q_PCT = [1.5, 2.5, 4, 5, 6, 8];

function ketteStufe1(rng: Rng): Draft {
  const it = pick(rng, ITEMS);
  const m = randInt(rng, 8, 15);
  const q = pick(rng, Q_PCT);
  const ok = 1 - q / 100;
  const none = rng() < 0.6;
  const p0 = ok ** m;
  const val = none ? p0 : 1 - p0;
  const ev = none ? `${it.none} defekt ist` : `mindestens ${it.one} defekt ist`;
  if (edgeDist(val, 4) < 0.05) return ketteStufe1(rng);
  if (val < 0.12 || val > 0.95) return ketteStufe1(rng);
  const intro = [text(`In einer ${it.box} sind ${m} ${it.pl}. Sie sind jeweils mit ${pctN(q)} defekt, unabhängig voneinander. Gesucht ist die Wahrscheinlichkeit, dass ${ev}.`)];
  const right = none ? `${dx(ok)}^{${m}}` : `1-${dx(ok)}^{${m}}`;
  const opts = [
    { t: right, ok: true, m: "" },
    { t: none ? `1-${dx(ok)}^{${m}}` : `${dx(ok)}^{${m}}`, ok: false, m: none ? "Das ist die Wahrscheinlichkeit des Gegenteils: mindestens ein defektes Teil." : "Das ist die Wahrscheinlichkeit des Gegenteils: kein defektes Teil." },
    { t: none ? `${dx(q / 100)}^{${m}}` : `1-${dx(q / 100)}^{${m}}`, ok: false, m: `Die Wahrscheinlichkeit pro Teil ist ${dt(ok)} für „nicht defekt“, nicht ${dt(q / 100)}.` },
    { t: `${m}\\cdot ${dx(ok)}`, ok: false, m: "Die Teile werden nacheinander betrachtet: Die Wahrscheinlichkeiten werden multipliziert, nicht mit der Anzahl multipliziert." },
  ];
  const all = shuffle(rng, opts);
  const s1 = step("Welche Rechnung gibt die gesuchte Wahrscheinlichkeit?", [{ t: "choice", options: all.map((o) => `$${o.t}$`), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }],
    none ? `Jedes Teil ist mit ${pctN(q)} defekt. Mit welcher Wahrscheinlichkeit ist eines in Ordnung?` : `Das Gegenereignis von „mindestens ein defektes Teil“ ist „kein defektes Teil“. Wie viele der ${m} Teile müssen dafür in Ordnung sein?`, right,
    [wl("Ansatz", none ? `Jedes der ${m} Teile ist mit ${dt(ok)} in Ordnung.` : "Gegenereignis: kein defektes Teil.", none ? `${dx(ok)}^{${m}}` : `1-${dx(ok)}^{${m}}`)]);
  const s2 = step("Berechne die Wahrscheinlichkeit. Runde auf Zehntausendstel.", [text("P = ", nf(val, { round: 4, mistakes: [pm(roundDec(none ? 1 - p0 : p0, 4), none ? "Das ist die Wahrscheinlichkeit für mindestens ein defektes Teil." : "Das ist die Wahrscheinlichkeit für kein defektes Teil.", "Es wurde das Gegenteil berechnet.", "Prüfe, welches Ereignis gefragt ist.")] }))],
    `Rechne mit ${m} Teilen und potenziere die Wahrscheinlichkeit pro Teil.`, f4(val),
    [wl("Rechner", "Potenz mit dem Rechner.", none ? aligned([`P&=${dx(ok)}^{${m}}`, `&\\approx ${t4(val)}`]) : aligned([`P&=1-${dx(ok)}^{${m}}`, `&\\approx 1-${t4(p0)}`, `&\\approx ${t4(val)}`]))]);
  s2.hintRetry = none
    ? `Beginne mit zwei Teilen, denn ${dt(ok)} · ${dt(ok)} = ${f4(ok * ok)}. Führe so alle ${m} Faktoren zusammen.`
    : `Der Anteil ohne defektes Teil ist ${dt(ok)}^${m} ≈ ${f4(p0)}. Ziehe diesen Wert von 1 ab.`;
  return { intro, steps: [s1, s2], context: `mk1 ${none ? "none" : "atleast"}` };
}

function ketteStufe2(rng: Rng): Draft {
  const w = retry(() => {
    const it = pick(rng, ITEMS);
    const m = randInt(rng, 8, 15);
    const q = pick(rng, Q_PCT);
    const ok = 1 - q / 100;
    const p0 = ok ** m;
    const heil = rng() < 0.6;
    const pSt = heil ? p0 : 1 - p0;
    if (pSt < 0.15 || pSt > 0.92 || edgeDist(pSt, 4) < 0.05) return null;
    const r = randInt(rng, 8, 14);
    const j = heil ? r - randInt(rng, 1, 3) : randInt(rng, 1, 3);
    const exact = binomPmf(r, pSt, j);
    const four = binomPmf(r, roundDec(pSt, 4), j);
    if (exact < 0.04 || edgeDist(exact * 100, 1) < 0.05 || roundDec(exact * 100, 1) !== roundDec(four * 100, 1)) return null;
    return { it, m, q, ok, p0, heil, pSt, r, j, exact };
  });
  const { it, m, q, ok, heil, pSt, r, j, exact } = w;
  const state = heil ? "einwandfrei" : "beanstandet";
  const plBox = it.box === "Packung" ? "Packungen" : it.box === "Kiste" ? "Kisten" : "Tüten";
  const cond = heil ? `${it.box} heißt einwandfrei, wenn ${it.none} defekt ist` : `${it.box} wird beanstandet, wenn mindestens ${it.one} defekt ist`;
  const intro = [text(`In einer ${it.box} sind ${m} ${it.pl}. Sie sind jeweils mit ${pctN(q)} defekt, unabhängig voneinander. Eine ${cond}. Man betrachtet ${r} solche ${plBox}. Gesucht ist die Wahrscheinlichkeit für das Ereignis: „Genau ${j} der ${r} ${plBox} ${j === 1 ? "ist" : "sind"} ${state}.“`)];
  const p0 = ok ** m;
  const s1 = step(`Wie groß ist die Wahrscheinlichkeit, dass eine einzelne ${it.box} ${state} ist? Runde auf Zehntausendstel.`, [text("p = ", nf(pSt, { round: 4, mistakes: [pm(roundDec(heil ? 1 - p0 : p0, 4), heil ? `Das ist die Wahrscheinlichkeit, dass die ${it.box} beanstandet wird.` : `Das ist die Wahrscheinlichkeit, dass die ${it.box} einwandfrei ist.`, "Es wurde das Gegenteil berechnet.", "Prüfe, welcher Zustand gefragt ist.")] }))],
    heil ? `Jedes der ${m} Teile muss in Ordnung sein. Mit welcher Wahrscheinlichkeit ist eines in Ordnung?` : `Das Gegenereignis von „mindestens ein defektes Teil“ ist „kein defektes Teil“. Rechne zuerst mit den ${m} Teilen.`, f4(pSt),
    [wl("Stufe 1", `Die Wahrscheinlichkeit einer einzelnen ${it.box} ist die Trefferwahrscheinlichkeit der nächsten Stufe.`, heil ? aligned([`p&=${dx(ok)}^{${m}}`, `&\\approx ${t4(pSt)}`]) : aligned([`p&=1-${dx(ok)}^{${m}}`, `&\\approx ${t4(pSt)}`]))]);
  s1.hintRetry = heil
    ? `Ein einzelnes Teil ist mit ${dt(ok)} in Ordnung. Beginne mit ${dt(ok)} · ${dt(ok)} = ${f4(ok * ok)} und führe alle ${m} Faktoren zusammen.`
    : `Kein defektes Teil hat die Wahrscheinlichkeit ${dt(ok)}^${m} ≈ ${f4(p0)}. Ziehe diesen Wert von 1 ab.`;
  const p4 = roundDec(pSt, 4);
  const noCoef = roundDec(p4 ** j * (1 - p4) ** (r - j) * 100, 1);
  const swapped = roundDec(binomPmf(r, 1 - p4, j) * 100, 1);
  const mi: Mistake[] = [
    pm(noCoef, `Es gibt mehrere Möglichkeiten, welche der ${plBox} betroffen sind.`, "Der Binomialkoeffizient fehlt.", "Multipliziere mit der Zahl der Möglichkeiten."),
    pm(swapped, `Prüfe, welche Wahrscheinlichkeit zu den betroffenen ${plBox} gehört.`, "p und 1 − p sind vertauscht.", "Die Wahrscheinlichkeit p gehört zu den j betroffenen."),
  ].filter((x) => x.value >= 0.05 && roundDec(x.value, 1) !== roundDec(exact * 100, 1));
  const s2 = step("Berechne die Wahrscheinlichkeit in Prozent. Runde auf Zehntel Prozent.", [text(`P(X = ${j}) = `, nf(exact * 100, { round: 1, unit: "%", mistakes: mi }))],
    `Die Zahl der ${state}en ${plBox} ist binomialverteilt: n = ${r}, p aus dem ersten Schritt.`, pct1(exact),
    [wl("Stufe 2", `Binomialverteilung mit n = ${r}, p = ${f4(p4)} und k = ${j}.`, aligned([`P(X=${j})&=\\binom{${r}}{${j}}\\cdot ${pw(t4(p4), j)}\\cdot ${pw(t4(1 - p4), r - j)}`, `&\\approx ${tx(exact * 100, 1)}\\,\\%`]))]);
  return { intro, steps: [s1, s2], context: `mk2 ${heil ? "heil" : "beanstandet"}` };
}

const SUPP: { a: string; b: string; unit: string }[] = [
  { a: "Zulieferer A", b: "Zulieferer B", unit: "Leuchtdioden" },
  { a: "Werk A", b: "Werk B", unit: "Platinen" },
  { a: "Maschine A", b: "Maschine B", unit: "Dichtungen" },
  { a: "Hersteller A", b: "Hersteller B", unit: "Akkus" },
];
function ketteStufe3(rng: Rng): Draft {
  const w = retry(() => {
    const n1 = randInt(rng, 10, 20), n2 = randInt(rng, 4, 8);
    const p1 = pick(rng, [0.04, 0.05, 0.06]), p2 = pick(rng, [0.07, 0.08, 0.1]);
    const a = (1 - p1) ** n1 * (1 - p2) ** n2;
    const b = n1 * p1 * (1 - p1) ** (n1 - 1) * (1 - p2) ** n2;
    const c = (1 - p1) ** n1 * n2 * p2 * (1 - p2) ** (n2 - 1);
    const tot = a + b + c;
    const four = roundDec(a, 4) + roundDec(b, 4) + roundDec(c, 4);
    if (tot < 0.45 || tot > 0.92 || edgeDist(tot * 100, 1) < 0.05 || roundDec(tot * 100, 1) !== roundDec(four * 100, 1)) return null;
    if ([a, b, c].some((v) => v < 0.04 || edgeDist(v, 4) < 0.05)) return null;
    return { n1, n2, p1, p2, a, b, c, tot };
  });
  const { n1, n2, p1, p2, a, b, c, tot } = w;
  const sp = pick(rng, SUPP);
  const intro = [text(`Eine Lieferung enthält ${n1} ${sp.unit} von ${sp.a} (${pctN(p1 * 100)} defekt) und ${n2} von ${sp.b} (${pctN(p2 * 100)} defekt). Alle ${sp.unit} sind unabhängig voneinander defekt. Gesucht ist die Wahrscheinlichkeit, dass höchstens ein defektes Teil in der Lieferung ist.`)];
  const opts = [
    { t: `Drei Fälle: kein defektes Teil, genau eines von ${sp.a}, genau eines von ${sp.b}.`, ok: true, m: "" },
    { t: `Zwei Fälle: genau eines von ${sp.a} und keines von ${sp.b}, oder genau eines von ${sp.b} und keines von ${sp.a}.`, ok: false, m: "Auch der Fall ganz ohne defektes Teil gehört zu „höchstens ein“." },
    { t: `Zwei Fälle: höchstens ein defektes Teil von ${sp.a}, und unabhängig davon höchstens eines von ${sp.b}.`, ok: false, m: "Dann könnten insgesamt zwei Teile defekt sein, eines aus jeder Gruppe." },
    { t: `Ein Fall: genau ein defektes Teil in der ganzen Lieferung, gleichgültig von wem.`, ok: false, m: "„Höchstens ein“ schließt auch den Fall ohne defektes Teil ein." },
  ];
  const all = shuffle(rng, opts);
  const s1 = step("Wie zerlegt man das Ereignis in Fälle?", [{ t: "choice", options: all.map((o) => o.t), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }],
    `Bei ${n1} Teilen von ${sp.a} und ${n2} von ${sp.b}: Welche Kombinationen haben höchstens ein defektes Teil?`, opts[0].t, [wl("Fälle", "Drei Fälle, die sich ausschließen.", `P=P_{0}+P_{A}+P_{B}`)]);
  const q1 = dx(1 - p1), q2 = dx(1 - p2);
  const s2 = step("Berechne die Wahrscheinlichkeit der drei Fälle. Runde jeweils auf Zehntausendstel.", [
    text("Kein defektes Teil: ", nf(a, { round: 4 })),
    text(`Eines von ${sp.a}, keines von ${sp.b}: `, nf(b, { round: 4, mistakes: [pm(roundDec((1 - p1) ** (n1 - 1) * p1 * (1 - p2) ** n2, 4), "Es fehlt die Zahl der Möglichkeiten, welches Teil defekt ist.", "Der Binomialkoeffizient fehlt.", "Multipliziere mit der Zahl der Teile dieses Lieferanten.")] })),
    text(`Keines von ${sp.a}, eines von ${sp.b}: `, nf(c, { round: 4, mistakes: [pm(roundDec((1 - p1) ** n1 * p2 * (1 - p2) ** (n2 - 1), 4), "Es fehlt die Zahl der Möglichkeiten, welches Teil defekt ist.", "Der Binomialkoeffizient fehlt.", "Multipliziere mit der Zahl der Teile dieses Lieferanten.")] })),
  ], `Für den Fall ohne defektes Teil sind alle ${n1} von ${sp.a} und alle ${n2} von ${sp.b} in Ordnung. Welche Potenzen multiplizierst du?`, `${f4(a)}; ${f4(b)}; ${f4(c)}`,
  [wl("Fälle", "Binomialwahrscheinlichkeiten je Lieferant, miteinander multipliziert.", aligned([`P_{0}&=${q1}^{${n1}}\\cdot ${q2}^{${n2}}\\approx ${t4(a)}`, `P_{A}&=${n1}\\cdot ${dx(p1)}\\cdot ${q1}^{${n1 - 1}}\\cdot ${q2}^{${n2}}\\approx ${t4(b)}`, `P_{B}&=${q1}^{${n1}}\\cdot ${n2}\\cdot ${dx(p2)}\\cdot ${q2}^{${n2 - 1}}\\approx ${t4(c)}`]))]);
  s2.hintRetry = `Beginne mit ${dt(1 - p1)}^${n1}. Welche Potenz fehlt dann noch?`;
  const mi: Mistake[] = [pm(roundDec(a * 100, 1), "Es sind drei Fälle: Welche Kombinationen enthalten höchstens ein defektes Teil?", "Es fehlen Fälle.", "Addiere die Wahrscheinlichkeiten aller Fälle."), pm(roundDec((a + b) * 100, 1), "Es fehlt ein Fall: Auch der andere Lieferant kann das defekte Teil haben.", "Es fehlt ein Fall.", "Addiere die Wahrscheinlichkeiten aller Fälle.")].filter((x) => roundDec(x.value, 1) !== roundDec(tot * 100, 1));
  const s3 = step("Berechne die Wahrscheinlichkeit in Prozent. Rechne mit den ungerundeten Werten und runde auf Zehntel Prozent.", [text("P = ", nf(tot * 100, { round: 1, unit: "%", mistakes: mi }))],
    `Addiere die drei berechneten Werte für die ${n1} Teile von ${sp.a} und ${n2} von ${sp.b}.`, pct1(tot),
    [wl("Summe", "Die Wahrscheinlichkeiten der drei Fälle werden addiert.", aligned([`P&=P_{0}+P_{A}+P_{B}`, `&\\approx ${t4(a)}+${t4(b)}+${t4(c)}`, `&\\approx ${tx(tot * 100, 1)}\\,\\%`]))]);
  s3.hintRetry = `Addiere zuerst ${f4(a)} + ${f4(b)}. Welcher Fall fehlt dann noch?`;
  return { intro, steps: [s1, s2, s3], context: `mk3 ${sp.unit}` };
}
export const ketteBlock: BlockDef = blkSafe("binprob-modellketten", (level, rng) => (level === 1 ? ketteStufe1(rng) : level === 2 ? ketteStufe2(rng) : ketteStufe3(rng)));

// ===========================================================================
// binprob-entscheidung

interface Venue { intro: (c: number) => string; places: string; guest: string; guestPl: string; res: string; resPl: string; ask: string }
const VENUES: Venue[] = [
  { intro: (c) => `Ein Kino hat ${c} Plätze.`, places: "Plätze", guest: "Gast", guestPl: "Gäste", res: "Reservierung", resPl: "Reservierungen", ask: "mehr Gäste erscheinen, als Plätze da sind" },
  { intro: (c) => `Ein Reisebus hat ${c} Sitzplätze.`, places: "Sitzplätze", guest: "Fahrgast", guestPl: "Fahrgäste", res: "Buchung", resPl: "Buchungen", ask: "mehr Fahrgäste kommen, als Sitzplätze da sind" },
  { intro: (c) => `Ein Seminarraum hat ${c} Plätze.`, places: "Plätze", guest: "Teilnehmende", guestPl: "Teilnehmende", res: "Anmeldung", resPl: "Anmeldungen", ask: "mehr Personen kommen, als Plätze da sind" },
  { intro: (c) => `Eine Konzerthalle hat ${c} Sitzplätze.`, places: "Sitzplätze", guest: "Besucher", guestPl: "Besucher", res: "Reservierung", resPl: "Reservierungen", ask: "mehr Personen erscheinen, als Sitzplätze da sind" },
];
const P_SHOW = [0.78, 0.82, 0.86, 0.88, 0.92, 0.94];
const risk = (n: number, p: number, c: number): number => 1 - binomCdf(n, p, c);

function entscheidungStufe1(rng: Rng): Draft {
  const w = retry(() => {
    const v = pick(rng, VENUES);
    const c = randInt(rng, 12, 40), p = pick(rng, P_SHOW);
    const n = c + (rng() < 0.8 ? 1 : 2);
    const rk = risk(n, p, c);
    return rk >= 0.008 && rk <= 0.6 && edgeDist(rk * 100, 1) > 0.05 ? { v, c, p, n, rk } : null;
  });
  const { v, c, p, n, rk } = w;
  const intro = [text(`${v.intro(c)} Es werden ${n} ${v.resPl} angenommen. Jede reservierte Person erscheint mit der Wahrscheinlichkeit ${dt(p)}, unabhängig von den anderen. Gesucht ist die Wahrscheinlichkeit, dass ${v.ask}.`)];
  const opts = [
    { t: `X>${c}`, ok: true, m: "" },
    { t: `X\\ge ${c}`, ok: false, m: `Bei genau ${c} erscheinenden Personen reichen die ${v.places} noch aus.` },
    { t: `X<${c}`, ok: false, m: "Das wäre der Fall, dass Plätze frei bleiben." },
    { t: `X>${n}`, ok: false, m: `Mehr als ${n} Personen können gar nicht erscheinen.` },
  ];
  const all = shuffle(rng, opts);
  const s1 = step(`Welches Ereignis bedeutet, dass ${v.ask}? X zählt die erscheinenden Personen.`, [{ t: "choice", options: all.map((o) => `$${o.t}$`), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }],
    `Es gibt ${c} ${v.places}. Ab wie vielen erscheinenden Personen fehlt der erste Platz?`, `X > ${c}`, [wl("Ereignis", `Mehr als ${c} erscheinende Personen bedeuten Platzmangel.`, `X>${c}`)]);
  const mi: Mistake[] = [pm(roundDec((1 - rk) * 100, 1), "Das ist die Wahrscheinlichkeit des Gegenteils: Es erscheinen höchstens so viele Personen, wie Plätze da sind.", "Es wurde das Gegenteil berechnet.", "Prüfe, welches Ereignis gefragt ist."), pm(roundDec(binomPmf(n, p, c) * 100, 1), `Das ist die Wahrscheinlichkeit für genau ${c} erscheinende Personen. Zu wenig Plätze gibt es erst bei mehr.`, "Die Grenze ist falsch verschoben.", "Schreibe die Trefferzahlen des Ereignisses auf.")].filter((x) => roundDec(x.value, 1) !== roundDec(rk * 100, 1));
  const s2 = step("Berechne die Wahrscheinlichkeit in Prozent. Runde auf Zehntel Prozent.", [text(`P(X > ${c}) = `, nf(rk * 100, { round: 1, unit: "%", mistakes: mi }))],
    n === c + 1 ? `Bei ${n} Reservierungen: Welche einzige Trefferzahl führt zu Platzmangel?` : `Platzmangel gibt es bei mehr als ${c} erscheinenden Personen. Welche Trefferzahlen sind das bei n = ${n}?`, pct1(rk),
    [wl("Rechner", `X ist binomialverteilt mit n = ${n} und p = ${dt(p)}.`, n === c + 1 ? aligned([`P(X>${c})&=P(X=${n})=${dx(p)}^{${n}}`, `&\\approx ${tx(rk * 100, 1)}\\,\\%`]) : aligned([`P(X>${c})&=1-P(X\\le ${c})`, `&\\approx 1-${t4(binomCdf(n, p, c))}`, `&\\approx ${tx(rk * 100, 1)}\\,\\%`]))]);
  if (n !== c + 1) s2.hintRetry = `Bei n = ${n} ist P(X ≤ ${c}) ≈ ${f4(binomCdf(n, p, c))}. Ziehe diesen Wert von 1 ab.`;
  return { intro, steps: [s1, s2], context: `ent1 ${v.guestPl} ${n - c}` };
}

function entscheidungStufe2(rng: Rng): Draft {
  const w = retry(() => {
    const v = pick(rng, VENUES);
    const c = randInt(rng, 12, 40), p = pick(rng, P_SHOW), alpha = pick(rng, [0.02, 0.05, 0.1]);
    let nAns = c;
    for (let n = c + 1; n < c + 40; n++) { if (risk(n, p, c) <= alpha) nAns = n; else break; }
    if (nAns <= c || nAns > c + 8) return null;
    if (alpha - risk(nAns, p, c) < 0.005 || risk(nAns + 1, p, c) - alpha < 0.005) return null;
    const c1 = nAns - randInt(rng, 0, 2), c2 = nAns + randInt(rng, 1, 2);
    const vals = [c1, c2].map((n) => risk(n, p, c) * 100);
    if (vals.some((x) => edgeDist(x, 1) < 0.05) || c1 <= c) return null;
    return { v, c, p, alpha, nAns, c1, c2 };
  });
  const { v, c, p, alpha, nAns, c1, c2 } = w;
  const intro = [text(`${v.intro(c)} Jede reservierte Person erscheint mit der Wahrscheinlichkeit ${dt(p)}, unabhängig von den anderen. Das Risiko, dass ${v.ask}, soll höchstens ${pctN(alpha * 100)} betragen. Wie viele ${v.resPl} darf man höchstens annehmen?`)];
  const opts = [
    { t: `P(X>${c})\\le ${dx(alpha)}`, ok: true, m: "" },
    { t: `P(X\\ge ${c})\\le ${dx(alpha)}`, ok: false, m: `Bei genau ${c} erscheinenden Personen reichen die ${v.places} noch aus.` },
    { t: `P(X>${c})\\ge ${dx(alpha)}`, ok: false, m: "Das Risiko soll höchstens so groß sein, nicht mindestens." },
    { t: `P(X<${c})\\le ${dx(alpha)}`, ok: false, m: "Das wäre der Fall, dass Plätze frei bleiben." },
  ];
  const all = shuffle(rng, opts);
  const s1 = step("Mit welcher Ungleichung wird die Aufgabe angesetzt? X zählt die erscheinenden Personen bei n Reservierungen.", [{ t: "choice", options: all.map((o) => `$${o.t}$`), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }],
    `Welche Trefferzahl führt bei ${c} Plätzen zu Platzmangel, und welche Schranke ${pctN(alpha * 100)} soll gelten?`, `P(X > ${c}) ≤ ${dt(alpha)}`, [wl("Ansatz", `Platzmangel bei mehr als ${c} erscheinenden Personen.`, `P(X>${c})\\le ${dx(alpha)}`)]);
  const mk2 = (n: number) => text(`n = ${n}: `, nf(risk(n, p, c) * 100, { round: 1, unit: "%", mistakes: [pm(roundDec((1 - risk(n, p, c)) * 100, 1), "Das ist die Wahrscheinlichkeit des Gegenteils.", "Es wurde das Gegenteil berechnet.", "Prüfe, welches Ereignis gefragt ist.")] }));
  const s2 = step(`Berechne das Risiko für zwei Werte von n. Runde auf Zehntel Prozent.`, [mk2(c1), mk2(c2)],
    `Berechne P(X > ${c}) bei n = ${c1} und n = ${c2} als 1 − P(X ≤ ${c}).`, `${fx(risk(c1, p, c) * 100, 1)} %; ${fx(risk(c2, p, c) * 100, 1)} %`,
    [wl("Rechner", `X ist binomialverteilt mit p = ${dt(p)}.`, aligned([c1, c2].map((n) => `n=${n}:&\\quad P(X>${c})=1-P(X\\le ${c})\\approx 1-${t4(binomCdf(n, p, c))}\\approx ${tx(risk(n, p, c) * 100, 1)}\\,\\%`)))]);
  s2.hintRetry = `Bei n = ${c1} ist P(X ≤ ${c}) ≈ ${f4(binomCdf(c1, p, c))}. Ziehe diesen Wert von 1 ab, ebenso für n = ${c2}.`;
  const s3 = step(`Wie viele ${v.resPl} darf man höchstens annehmen?`, [text("n = ", nf(nAns, { mistakes: [pm(nAns + 1, `Bei ${nAns + 1} ${v.resPl} liegt das Risiko bei ${pct1(risk(nAns + 1, p, c))}: Das ist zu hoch.`, "Das Risiko ist bei diesem n schon zu groß.", "Prüfe das Risiko für den nächsten Wert."), pm(nAns - 1, `Mit ${nAns} ${v.resPl} wird die Risikogrenze noch eingehalten.`, "Es kann noch mehr angenommen werden.", "Prüfe das Risiko für den nächsten Wert.")] }))],
    `Mit wachsendem n steigt das Risiko. Prüfe, ab welchem n es über ${pctN(alpha * 100)} liegt.`, `${nAns}`,
    [wl("Ergebnis", `Das Risiko wächst mit n.`, aligned([`n=${nAns}:&\\quad ${tx(risk(nAns, p, c) * 100, 1)}\\,\\%\\le ${dx(alpha * 100)}\\,\\%`, `n=${nAns + 1}:&\\quad ${tx(risk(nAns + 1, p, c) * 100, 1)}\\,\\%>${dx(alpha * 100)}\\,\\%`]))]);
  return { intro, steps: [s1, s2, s3], context: `ent2 ${v.guestPl}` };
}

function entscheidungStufe3(rng: Rng): Draft {
  const both = rng() < 0.4;
  const w = retry(() => {
    const v = pick(rng, VENUES);
    const c = randInt(rng, 12, 40), p = pick(rng, P_SHOW), alpha = pick(rng, [0.02, 0.05, 0.1]);
    let nOk = c;
    for (let n = c + 1; n < c + 40; n++) { if (risk(n, p, c) <= alpha) nOk = n; else break; }
    if (nOk <= c + 1 || nOk > c + 7) return null;
    // both: beide Pläne halten die Grenze ein (nBig ≤ nOk); sonst hält nur der kleinere ein
    const nSmall = both ? nOk - randInt(rng, 1, 2) : nOk;
    const nBig = both ? nOk : nOk + randInt(rng, 1, 2);
    if (nSmall <= c) return null;
    const rSmall = risk(nSmall, p, c), rBig = risk(nBig, p, c);
    if (alpha - risk(nOk, p, c) < 0.005 || risk(nOk + 1, p, c) - alpha < 0.005 || edgeDist(rSmall * 100, 1) < 0.05 || edgeDist(rBig * 100, 1) < 0.05) return null;
    return { v, c, p, alpha, nSmall, nBig, rSmall, rBig };
  });
  const { v, c, p, alpha, nSmall, nBig, rSmall, rBig } = w;
  const bigIsA = rng() < 0.5;
  const nA = bigIsA ? nBig : nSmall, nB = bigIsA ? nSmall : nBig;
  const rA = bigIsA ? rBig : rSmall, rB = bigIsA ? rSmall : rBig;
  const intro = [text(`${v.intro(c)} Jede reservierte Person erscheint mit der Wahrscheinlichkeit ${dt(p)}, unabhängig von den anderen. Plan A nimmt ${nA} ${v.resPl} an, Plan B nimmt ${nB} ${v.resPl} an. Das Risiko, dass ${v.ask}, soll höchstens ${pctN(alpha * 100)} betragen; unter dieser Bedingung sollen möglichst viele ${v.places} besetzt sein.`)];
  const mkRisk = (name: string, n: number, r: number) => { const st = step(`Berechne das Risiko für Plan ${name} in Prozent. Runde auf Zehntel Prozent.`, [text(`Plan ${name}: `, nf(r * 100, { round: 1, unit: "%", mistakes: [pm(roundDec((1 - r) * 100, 1), "Das ist die Wahrscheinlichkeit des Gegenteils.", "Es wurde das Gegenteil berechnet.", "Prüfe, welches Ereignis gefragt ist."), pm(roundDec((1 - binomCdf(n, p, c + 1)) * 100, 1), "Prüfe die Grenze: Platzmangel gibt es erst bei mehr Personen, als Plätze da sind.", "Die Grenze ist falsch verschoben.", "Schreibe die Trefferzahlen des Ereignisses auf.")].filter((m2) => m2.value >= 0.05) }))],
    `Berechne bei n = ${n} P(X > ${c}) als 1 − P(X ≤ ${c}).`, pct1(r), [wl("Rechner", `X ist binomialverteilt mit n = ${n} und p = ${dt(p)}.`, aligned([`P(X>${c})&=1-P(X\\le ${c})`, `&\\approx 1-${t4(binomCdf(n, p, c))}`, `&\\approx ${tx(r * 100, 1)}\\,\\%`]))]);
    st.hintRetry = `Bei n = ${n} ist P(X ≤ ${c}) ≈ ${f4(binomCdf(n, p, c))}. Ziehe diesen Wert von 1 ab.`;
    return st;
  };
  const nameOf = (big: boolean) => ((big ? bigIsA : !bigIsA) ? "A" : "B");
  const chosenBig = both;
  const chosenName = nameOf(chosenBig), otherName = nameOf(!chosenBig);
  const chosenR = chosenBig ? rBig : rSmall, otherR = chosenBig ? rSmall : rBig;
  const oOk = both ? `Plan ${chosenName}, weil sein Risiko ${pct1(chosenR)} nicht über ${pctN(alpha * 100)} liegt und mehr ${v.places} besetzt werden.` : `Plan ${chosenName}, weil sein Risiko ${pct1(chosenR)} nicht über ${pctN(alpha * 100)} liegt.`;
  const oBad = both ? `Plan ${otherName}, weil sein Risiko ${pct1(otherR)} kleiner ist.` : `Plan ${otherName}, weil mehr Anmeldungen mehr besetzte ${v.places} bringen.`;
  const chosenIsA = chosenName === "A";
  const sel = chosenIsA ? [oOk, oBad] : [oBad, oOk];
  const msg = both ? "Beide Pläne halten die Risikogrenze ein; dann zählt die Besetzung: Wähle den Plan mit mehr Anmeldungen." : `Plan ${otherName} hat mehr Reservierungen, aber das Risiko liegt über der Grenze. Die Besetzung zählt nur, wenn das Risiko eingehalten wird.`;
  const sd = step("Welchen Plan wählst du?", [choiceFixed(sel, [chosenIsA ? 0 : 1], { [chosenIsA ? 1 : 0]: msg })],
    `Vergleiche die Risikowerte aus Schritt 1 und 2 mit der Grenze ${pctN(alpha * 100)}. Welche Bedingung muss ein Plan zuerst erfüllen?`, sel[chosenIsA ? 0 : 1], [wl("Entscheidung", both ? "Beide Pläne halten die Risikogrenze ein; der mit mehr Anmeldungen besetzt mehr Plätze." : "Nur der Plan mit eingehaltener Risikogrenze kommt infrage.", both ? `${tx(rBig * 100, 1)}\\,\\%\\le ${dx(alpha * 100)}\\,\\%` : `${tx(rSmall * 100, 1)}\\,\\%\\le ${dx(alpha * 100)}\\,\\%<${tx(rBig * 100, 1)}\\,\\%`)]);
  const nChosen = chosenBig ? nBig : nSmall, nOther = chosenBig ? nSmall : nBig;
  const mu = roundDec(nChosen * p, 2);
  const s4 = step(`Wie viele ${v.guestPl} erscheinen bei diesem Plan im Mittel? Gib μ an.`, [text("μ = ", nf(mu, { unit: v.guestPl, mistakes: [pm(roundDec(nOther * p, 2), "Das ist der Erwartungswert für den anderen Plan.", "Es wurde der falsche Plan verwendet.", "Nimm den gewählten Plan.")] }))],
    `Wie viele ${v.guestPl} erscheinen bei ${nChosen} ${v.resPl} im Mittel?`, `${dt(mu)}`, [wl("Erwartungswert", `μ = n · p mit n = ${nChosen} ${v.resPl}.`, `\\mu=n\\cdot p=${nChosen}\\cdot ${dx(p)}=${dx(mu)}\\,\\text{${v.guestPl}}`)]);
  return { intro, steps: [mkRisk("A", nA, rA), mkRisk("B", nB, rB), sd, s4], context: `ent3 ${v.guestPl} ${both ? "beide" : "einer"}` };
}
export const entscheidungBlock: BlockDef = blkSafe("binprob-entscheidung", (level, rng) => (level === 1 ? entscheidungStufe1(rng) : level === 2 ? entscheidungStufe2(rng) : entscheidungStufe3(rng)));

