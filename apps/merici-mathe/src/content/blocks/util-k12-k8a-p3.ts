// Jahrgang 12/13 · Kapitel 8.2 (Agent a): pfad-erwartungswert, pfad-gewinnspiel.
// Siehe scratchpad q/DESIGN-KAP8.md (8.2). Bausteine: util-k12-k8.ts.

import type { BlockDef, Content, Inline, Rng } from "../types";
import {
  type Dist, type MOpt, type Rat, type WrongFrac,
  aligned, bf, blk, choiceOpts, dist, E, eurText, eurTex, joinSum, nf, pCell, pick, pm, range, rDec, rIsDec, rMul, rPow, rSub, rSum, rText, rTex, rVal, rat, rEq,
  sample, step, tabH, tabV, text, treeContent, growTree, pathsOf, until, wheelOf, wl, wrapNeg, choose,   prodTex, probPowTex, } from "./util-k12-k8";
import { SCENES, fracIn } from "./util-k12-k8a-p1";

type Draft = ReturnType<BlockDef["generate"]>;

// ===========================================================================
// pfad-erwartungswert

const SIDE3 = ["zugunsten des Veranstalters", "fair", "zugunsten der Spieler"];

function erwStufe1(rng: Rng): Draft {
  const sc = pick(rng, SCENES);
  const p = pick(rng, [rat(1, 2), rat(1, 4), rat(3, 4), rat(1, 5), rat(2, 5), rat(3, 5), rat(4, 5), rat(1, 10), rat(3, 10), rat(7, 10), rat(9, 10)]);
  const q = rSub(rat(1), p);
  const d: Dist = dist([0, 1, 2], [rPow(q, 2), rMul(rat(2), rMul(p, q)), rPow(p, 2)]);
  const mu = E(d);
  const intro = text(...sc.scene(fracIn(p), 2), " X ist die Anzahl der Treffer.");
  const cells: Inline[][] = d.ps.map((v, i) => [bf(v, i === 1 ? [[rMul(p, q), "Zu X = 1 gehören zwei Pfade: Addiere ihre Wahrscheinlichkeiten."]] : [[rMul(p, p), "Prüfe, welche Pfade zu diesem Wert von X gehören."]])]);
  const s1 = step("Bestimme die Wahrscheinlichkeitsverteilung von X (als Brüche).", [intro, tabH(d, { pCells: cells })],
    `Bei 2 Versuchen und ${rText(p, "frac")} Trefferwahrscheinlichkeit: Zu X = 1 gehören zwei Pfade, zu 0 und 2 je einer. Wie bildest du die Wahrscheinlichkeiten?`, `P: ${d.ps.map((v) => rText(v, "frac")).join("; ")}`,
    [wl("Pfade", "Pfadregel; bei X = 1 gehören zwei Pfade dazu.", aligned([
      `P(X=0)&=${rTex(q, "frac")}\\cdot ${rTex(q, "frac")}=${rTex(d.ps[0], "frac")}`,
      `P(X=1)&=2\\cdot ${rTex(p, "frac")}\\cdot ${rTex(q, "frac")}=${rTex(d.ps[1], "frac")}`,
      `P(X=2)&=${rTex(p, "frac")}\\cdot ${rTex(p, "frac")}=${rTex(d.ps[2], "frac")}`,
    ]))]);
  s1.hintRetry = `Für X = 0 gibt es nur den Pfad ohne Treffer. Multipliziere dort die Gegenwahrscheinlichkeit zu ${rText(p, "frac")} mit sich selbst.`;
  const s2 = step("Berechne den Erwartungswert E(X).", [intro, tabH(d, { sty: "frac" }), text("E(X) = ", nf(rVal(mu), { mistakes: [
    pm(rVal(p), "Das ist die Wahrscheinlichkeit eines Treffers, nicht der Erwartungswert.", "X zählt die Treffer in zwei Versuchen.", "Bilde die Summe der Produkte k · P(X = k)."),
    pm(1, "Das ist der mittlere Wert 1 von X, nicht der Erwartungswert.", "Jeder Wert wird mit seiner Wahrscheinlichkeit gewichtet.", "Bilde die Summe der Produkte k · P(X = k)."),
  ] }))],
    `Bei Trefferwahrscheinlichkeit ${rText(p, "frac")}: Welchen Beitrag liefert X = 0 zu E(X)?`, `E(X) = ${rText(mu, "dec")}`,
    [wl("Erwartungswert", "Wert mal Wahrscheinlichkeit, addiert.", `E(X)=0\\cdot ${rTex(d.ps[0], "frac")}+1\\cdot ${rTex(d.ps[1], "frac")}+2\\cdot ${rTex(d.ps[2], "frac")}=${rTex(mu, "dec")}`)]);
  s2.hintRetry = `X = 0 trägt nichts bei. Beginne mit X = 1: ${rText(d.ps[1], "frac")} · 1, dann kommt X = 2 dazu.`;
  const s3 = step("Vergleiche E(X) mit 2 · p. Welche Aussage stimmt?", [intro, choiceOpts(rng, [
    { text: "$E(X)=2\\cdot p$", ok: true },
    ...sample(rng, [
      { text: "$E(X)=p$", ok: false, msg: "X zählt über zwei Versuche: Der Erwartungswert ist größer als die Wahrscheinlichkeit eines einzelnen Versuchs." },
      { text: "$E(X)=p\\cdot p$", ok: false, msg: "p · p ist die Wahrscheinlichkeit für zwei Treffer, nicht der Erwartungswert." },
      { text: "$E(X)=2+p$", ok: false, msg: "2 + p wäre größer als 2, der Höchstwert von X." },
      { text: "$E(X)=p+p^{2}$", ok: false, msg: "Rechne mit deinen Werten nach: Das ergibt nicht E(X)." },
      { text: "$E(X)=2\\cdot p^{2}$", ok: false, msg: "Rechne mit deinen Werten nach: Das ergibt nicht E(X)." },
    ] as MOpt[], 3),
  ])],
    `Bei 2 Versuchen mit Trefferwahrscheinlichkeit ${rText(p, "frac")}: Wie viele Treffer erwartest du im Mittel?`, "E(X) = 2 · p",
    [wl("Vergleich", "Bei zwei Versuchen mit Trefferwahrscheinlichkeit p erwartest du 2 · p Treffer.", `2\\cdot ${rTex(p, "frac")}=${rTex(mu, "dec")}=E(X)`)]);
  return { steps: [s1, s2, s3], context: "n=2" };
}

function erwStufe2(rng: Rng): Draft {
  const sc = pick(rng, SCENES);
  const p = pick(rng, [rat(1, 4), rat(3, 4), rat(1, 2), rat(1, 5), rat(2, 5), rat(3, 5), rat(4, 5), rat(1, 10), rat(3, 10), rat(7, 10), rat(9, 10)]);
  const q = rSub(rat(1), p);
  const ks = [0, 1, 2, 3];
  const ps = ks.map((k) => rMul(rat(choose(3, k)), rMul(rPow(p, k), rPow(q, 3 - k))));
  const d = dist(ks, ps);
  const mu = E(d);
  const intro = text(...sc.scene(fracIn(p), 3), " X ist die Anzahl der Treffer.");
  const cells: Inline[][] = ps.map((v, k) => [bf(v, [[rMul(rPow(p, k), rPow(q, 3 - k)), "Das ist die Wahrscheinlichkeit eines einzelnen Pfades. Zähle auch die anderen Pfade mit."]])]);
  const s1 = step("Bestimme die Wahrscheinlichkeitsverteilung von X (als Brüche).", [intro, tabV(d, { pCells: cells })],
    `Bei 3 Versuchen und Trefferwahrscheinlichkeit ${rText(p, "frac")}: Wie viele Pfade gehören zu X = 0 bis 3, und welche Wahrscheinlichkeit hat jeder?`, `P: ${ps.map((v) => rText(v, "frac")).join("; ")}`,
    [wl("Verteilung", "Jeder Pfad mit k Treffern hat dieselbe Wahrscheinlichkeit.", aligned(ks.map((k) => `P(X=${k})&=${prodTex(String(choose(3, k)), probPowTex(p, k, "frac"), probPowTex(q, 3 - k, "frac"))}=${rTex(ps[k], "frac")}`)))]);
  s1.hintRetry = `Für X = 0 gibt es nur den Pfad ohne Treffer. Multipliziere dort ${rText(q, "frac")} dreimal mit sich selbst.`;
  const s2 = step("Berechne den Erwartungswert E(X) als Bruch.", [intro, tabV(d, { sty: "frac" }), text("E(X) = ", bf(mu, [[p, "Das ist p; X zählt die Treffer über drei Versuche."]]))],
    `Bei 3 Versuchen und Trefferwahrscheinlichkeit ${rText(p, "frac")} hat X die Werte 0 bis 3. Multipliziere jeden mit seiner Wahrscheinlichkeit und addiere.`, `E(X) = ${rText(mu, "frac")}`,
    [wl("Produkte", "Wert mal Wahrscheinlichkeit.", `E(X)=${joinSum(ks.map((k) => `${k}\\cdot ${rTex(ps[k], "frac")}`))}`), wl("Summe", "Die Produkte werden addiert.", `E(X)=${rTex(mu, "frac")}`)]);
  s2.hintRetry = `X = 0 trägt nichts bei. Beginne mit X = 1: ${rText(ps[1], "frac")} · 1, dann kommen X = 2 und X = 3 dazu.`;
  const s3 = step("E(X) ist gleich …", [intro, choiceOpts(rng, [
    { text: "$3\\cdot p$", ok: true },
    ...sample(rng, [
      { text: "$p^{3}$", ok: false, msg: "p³ ist die Wahrscheinlichkeit für drei Treffer." },
      { text: "$3+p$", ok: false, msg: "Der Erwartungswert kann nicht größer als der größte Wert von X (3) sein." },
      { text: "$p$", ok: false, msg: "Bei drei Versuchen erwartest du mehr als bei einem einzigen." },
      { text: "$3\\cdot p^{3}$", ok: false, msg: "Rechne mit deinen Werten nach: Das ergibt nicht E(X)." },
      { text: "$p+p^{2}+p^{3}$", ok: false, msg: "Rechne mit deinen Werten nach: Das ergibt nicht E(X)." },
    ] as MOpt[], 3),
  ])],
    `Bei 3 Versuchen mit Trefferwahrscheinlichkeit ${rText(p, "frac")}: Wie viele Treffer erwartest du im Mittel?`, "E(X) = 3 · p",
    [wl("Vergleich", "Drei Versuche, jedes Mal Trefferwahrscheinlichkeit p.", `3\\cdot ${rTex(p, "frac")}=${rTex(mu, "frac")}=E(X)`)]);
  return { steps: [s1, s2, s3], context: "n=3" };
}

function erwStufe3(rng: Rng): Draft {
  const { r, b } = until(() => ({ r: pick(rng, [2, 3, 4, 5, 6]), b: pick(rng, [2, 3, 4, 5, 6]) }), (x) => x.r !== x.b && x.r + x.b <= 10);
  const n = r + b;
  const cols = pick(rng, [["rot", "blau"], ["grün", "gelb"], ["schwarz", "weiß"], ["rot", "grün"], ["blau", "gelb"]]);
  const ps = [rat(b * (b - 1), n * (n - 1)), rat(2 * r * b, n * (n - 1)), rat(r * (r - 1), n * (n - 1))];
  const d = dist([0, 1, 2], ps);
  const mu = E(d);
  const withRepl = [rat(b * b, n * n), rat(2 * r * b, n * n), rat(r * r, n * n)];
  const intro = text(`In einer Urne liegen ${r} ${cols[0]}e und ${b} ${cols[1]}e Kugeln. Es werden zwei Kugeln ohne Zurücklegen gezogen. X ist die Anzahl der ${cols[0]}en Kugeln.`.replace("grüne und", "grüne und"));
  const cells: Inline[][] = ps.map((v, i) => [bf(v, [[withRepl[i], "Ohne Zurücklegen ändern sich die Wahrscheinlichkeiten im zweiten Zug."]])]);
  const s1 = step("Bestimme die Wahrscheinlichkeitsverteilung von X (als Brüche).", [intro, tabH(d, { pCells: cells })],
    `Ohne Zurücklegen: Von den ${r} ${cols[0]}en und ${b} ${cols[1]}en Kugeln ist nach dem ersten Zug eine weg. Wie viele bleiben je Farbe?`, `P: ${ps.map((v) => rText(v, "frac")).join("; ")}`,
    [wl("Pfade", "Zweiter Zug mit veränderter Urne.", aligned([
      `P(X=0)&=\\frac{${b}}{${n}}\\cdot\\frac{${b - 1}}{${n - 1}}=${rTex(ps[0], "frac")}`,
      `P(X=1)&=\\frac{${r}}{${n}}\\cdot\\frac{${b}}{${n - 1}}+\\frac{${b}}{${n}}\\cdot\\frac{${r}}{${n - 1}}=${rTex(ps[1], "frac")}`,
      `P(X=2)&=\\frac{${r}}{${n}}\\cdot\\frac{${r - 1}}{${n - 1}}=${rTex(ps[2], "frac")}`,
    ]))]);
  s1.hintRetry = `Für X = 0 ziehst du zweimal ${cols[1]}. Im ersten Zug sind es ${b} Kugeln dieser Farbe, im zweiten eine weniger.`;
  const s2 = step("Berechne den Erwartungswert E(X) als Bruch.", [intro, tabH(d, { sty: "frac" }), text("E(X) = ", bf(mu, [[ps[1], "Das ist die Wahrscheinlichkeit für genau eine Kugel, der häufigste Wert."], [ps[2], "Das ist die Wahrscheinlichkeit für zwei Kugeln."]]))],
    `Bei ${r} ${cols[0]}en und ${b} ${cols[1]}en hat X die Werte 0, 1 und 2. Multipliziere jeden mit seiner Wahrscheinlichkeit und addiere.`, `E(X) = ${rText(mu, "frac")}`,
    [wl("Summe der Produkte", "Wert mal Wahrscheinlichkeit.", `E(X)=0\\cdot ${rTex(ps[0], "frac")}+1\\cdot ${rTex(ps[1], "frac")}+2\\cdot ${rTex(ps[2], "frac")}=${rTex(mu, "frac")}`)]);
  s2.hintRetry = `X = 0 trägt nichts bei. Beginne mit X = 1: ${rText(ps[1], "frac")} · 1, dann kommt X = 2 dazu.`;
  const muR = rMul(rat(2), rat(r, n));
  const s3 = step("Vergleiche mit dem Ziehen mit Zurücklegen. Was ändert sich?", [intro, choiceOpts(rng, [
    { text: "E(X) bleibt gleich, aber die Verteilung ist eine andere, weil sich der zweite Zug ändert.", ok: true },
    { text: "E(X) wird kleiner, weil nach dem ersten Zug weniger Kugeln in der Urne liegen.", ok: false, msg: "Rechne E(X) auch für das Ziehen mit Zurücklegen aus: Der Mittelwert ist derselbe." },
    { text: "E(X) und die Verteilung bleiben gleich, weil in der Urne dieselben Kugeln wie vorher liegen.", ok: false, msg: "Die Wahrscheinlichkeiten im zweiten Zug sind ohne Zurücklegen anders, also auch die Verteilung." },
    { text: "E(X) wird größer, weil sich die Wahrscheinlichkeiten im zweiten Zug ändern.", ok: false, msg: "Die Änderungen gleichen sich im Mittel aus: E(X) bleibt gleich." },
  ])],
    `Mit Zurücklegen bleiben ${r} ${cols[0]}e und ${b} ${cols[1]}e Kugeln im Spiel. Bleibt E(X) gleich?`, "E(X) gleich, Verteilung anders.",
    [wl("Mit Zurücklegen", "Dieselbe Urne, jedes Mal vollständig.", aligned([`P(X=0)&=${rTex(withRepl[0], "frac")},\\quad P(X=1)=${rTex(withRepl[1], "frac")},\\quad P(X=2)=${rTex(withRepl[2], "frac")}`, `E(X)&=2\\cdot\\frac{${r}}{${n}}=${rTex(muR, "frac")}`])),
      wl("Vergleich", "Der Erwartungswert ist gleich, die Verteilungen unterscheiden sich.", `E(X)=${rTex(mu, "frac")}\\ \\text{in beiden Fällen}`)]);
  s3.hintRetry = `Mit Zurücklegen ist P(X = 0) = ${rText(withRepl[0], "frac")}. Rechne P(X = 0) ohne Zurücklegen aus und vergleiche.`;
  return { steps: [s1, s2, s3], context: "ohne zurücklegen" };
}

export const erwartungswertBlock: BlockDef = blk("pfad-erwartungswert", (level, rng) => (level === 1 ? erwStufe1(rng) : level === 2 ? erwStufe2(rng) : erwStufe3(rng)));

// ===========================================================================
// pfad-gewinnspiel

const sgn = (v: number): string => (v < 0 ? "−" : "") + String(Math.abs(v)).replace(".", ",");

function spielStufe1(rng: Rng): Draft {
  const target = pick(rng, [0, 1, 2]);
  const events = [
    { id: "gleich", text: "beide Seiten gleich sind", p: rat(1, 2), pred: (s: string) => s[0] === s[1] },
    { id: "ww", text: "zweimal Wappen fällt", p: rat(1, 4), pred: (s: string) => s === "WW" },
    { id: "w1", text: "mindestens einmal Wappen fällt", p: rat(3, 4), pred: (s: string) => s.includes("W") },
    { id: "genau1", text: "genau einmal Wappen fällt", p: rat(1, 2), pred: (s: string) => s.split("W").length === 2 },
    { id: "z1", text: "mindestens einmal Zahl fällt", p: rat(3, 4), pred: (s: string) => s.includes("Z") },
  ];
  const pack = until(() => ({ ev: pick(rng, events), a: pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5]), e: pick(rng, [0.5, 1, 1.5, 2]) }), ({ ev, a, e }) => {
    const E = rSub(rMul(ev.p, rDec(a)), rDec(e));
    const cls = E.n > 0 ? 2 : E.n === 0 ? 1 : 0;
    return a > e && rIsDec(E, 2) && cls === target;
  });
  const { ev, a, e } = pack;
  const q = rSub(rat(1), ev.p);
  const eg = rSub(rMul(ev.p, rDec(a)), rDec(e));
  const nodes = growTree(2, () => [{ label: "W", p: rat(1, 2) }, { label: "Z", p: rat(1, 2) }]);
  const leaves = pathsOf(nodes);
  const gains = leaves.map((pa) => (ev.pred(pa.map((x) => x.label).join("")) ? a - e : -e));
  const idx = (path: { label: string }[]) => leaves.findIndex((l) => l.every((n, i) => n === path[i]));
  const hitPaths = leaves.filter((pa) => ev.pred(pa.map((x) => x.label).join("")));
  const intro = text(`Eine Münze wird zweimal geworfen. Du zahlst ${eurText(e)} Einsatz und erhältst ${eurText(a)} ausgezahlt, wenn ${ev.text}, sonst nichts. G ist der Gewinn (Auszahlung minus Einsatz).`);
  const tree1 = treeContent(nodes, { sty: "frac", endHead: "Gewinn G", end: (path) => [nf(gains[idx(path)], { unit: "€", mistakes: [pm(a, "Das ist die Auszahlung, nicht der Gewinn.", "Der Einsatz ist weg: Gewinn = Auszahlung − Einsatz.", "Ziehe den Einsatz ab.")].filter((m) => m.value !== gains[idx(path)]) })] });
  const s1 = step("Trage an jedem Pfadende den Gewinn G ein.", [intro, tree1],
    `Du zahlst ${eurText(e)} Einsatz; bei „${ev.text}“ gibt es ${eurText(a)}. Welcher Gewinn gehört zu einem Treffer, welcher zu keinem?`, `G: ${gains.map(sgn).join("; ")}`,
    [wl("Gewinn je Pfad", "Mit Auszahlung: Auszahlung minus Einsatz; ohne Auszahlung: nur der Verlust des Einsatzes.", aligned(leaves.map((pa, i) => `\\text{${pa.map((x) => x.label).join("")}}&:\\ G=${eurTex(gains[i])}`)))]);
  const dg: Dist = { xs: [-e, a - e], ps: [q, ev.p] };
  const cells: Inline[][] = [[bf(q, [[ev.p, "Die Wahrscheinlichkeit des anderen Gewinns."]])], [bf(ev.p, [[q, "Die Wahrscheinlichkeit des anderen Gewinns."]])]];
  const s2 = step("Bestimme die Wahrscheinlichkeitsverteilung von G (als Brüche).", [intro, tabH(dg, { xHead: "g", pHead: "P(G = g)", xCells: dg.xs.map((x) => [`${sgn(x)} €`]), pCells: cells })],
    `Bei „${ev.text}“ gibt es ${eurText(a)} Auszahlung, sonst nichts. Welche Pfade gehören zum Gewinn ${eurText(a - e)} oder ${eurText(-e)}?`, `P(G = ${sgn(a - e)} €) = ${rText(ev.p, "frac")}`,
    [wl("Pfade zusammenfassen", "Jeder Pfad hat die Wahrscheinlichkeit 1/4.", aligned([`P(G=${eurTex(a - e)})&=${rTex(ev.p, "frac")}`, `P(G=${eurTex(-e)})&=${rTex(q, "frac")}`]))]);
  const s3 = step("Berechne den Erwartungswert E(G).", [intro, tabH(dg, { xHead: "g", pHead: "P(G = g)", sty: "frac", xCells: dg.xs.map((x) => [`${sgn(x)} €`]) }), text("E(G) = ", nf(rVal(eg), { money: true, unit: "€", mistakes: [
    pm(rVal(rMul(ev.p, rDec(a - e))), "Du hast nur den positiven Gewinn berücksichtigt.", "Auch die Verluste zählen: Jeder Wert wird mit seiner Wahrscheinlichkeit gewichtet.", "Addiere für beide Gewinne Wert mal Wahrscheinlichkeit."),
    pm(rVal(rMul(ev.p, rDec(a))), "Das ist der Erwartungswert der Auszahlung ohne den Einsatz.", "Der Einsatz wird immer gezahlt.", "Rechne mit den Gewinnen, nicht mit den Auszahlungen."),
  ] }))],
    `Es gibt zwei Gewinne: ${eurText(a - e)} und ${eurText(-e)}. Multipliziere jeden mit seiner Wahrscheinlichkeit und addiere.`, `E(G) = ${eurText(rVal(eg))}`,
    [wl("Erwartungswert", "Beide Gewinne mit ihren Wahrscheinlichkeiten.", `E(G)=${rTex(ev.p, "frac")}\\cdot ${eurTex(a - e)}+${rTex(q, "frac")}\\cdot ${wrapNeg(eurTex(-e))}=${eurTex(rVal(eg))}`)]);
  s2.hintRetry = `Bei „${ev.text}“ ${hitPaths.length === 1 ? "passt einer" : hitPaths.length === 2 ? "passen zwei" : "passen drei"} der vier Pfade, jeder mit derselben Wahrscheinlichkeit. Multipliziere Pfadzahl und Wahrscheinlichkeit eines Pfades.`;
  const cls = eg.n > 0 ? 2 : eg.n === 0 ? 1 : 0;
  const opts: MOpt[] = SIDE3.map((t, i) => ({ text: t, ok: i === cls, msg: cls === 1 ? "Der Erwartungswert des Gewinns ist 0 €: Das Spiel ist fair." : i === 1 ? `E(G) ist ${cls === 2 ? "positiv" : "negativ"}, nicht 0.` : `E(G) ist ${cls === 2 ? "positiv" : "negativ"}: Das spricht für die ${cls === 2 ? "Spieler" : "Veranstalter"}.` }));
  s3.hintRetry = `Beginne mit dem Gewinn ${eurText(a - e)}: ${rText(ev.p, "frac")} · ${eurText(a - e)} = ${eurText(rVal(rMul(ev.p, rDec(a - e))))}. Multipliziere dann den Verlust ${eurText(-e)} mit seiner Wahrscheinlichkeit ${rText(q, "frac")}.`;
  const s4 = step("Das Spiel ist …", [intro, choiceOpts(rng, opts, false, true)],
    `Vergleiche dein E(G) mit 0: Was heißt das für Veranstalter und Spieler?`, SIDE3[cls],
    [wl("Beurteilung", "E(G) > 0: Vorteil für die Spieler; E(G) = 0: fair; E(G) < 0: Vorteil für den Veranstalter.", `E(G)=${eurTex(rVal(eg))}${cls === 1 ? "=0" : cls === 2 ? ">0" : "<0"}`)]);
  return { steps: [s1, s2, s3, s4], context: ev.id };
}

function spielStufe2(rng: Rng): Draft {
  const rad = rng() < 0.6;
  if (rad) {
    const cols = sample(rng, ["rot", "blau", "grün", "gelb", "weiß"], 3);
    const big = rng() < 0.5 ? 0 : pick(rng, [1, 2]);
    const w = [1, 1, 1].map((_, i) => (i === big ? 2 : 1));
    const pr = w.map((x) => rat(x, 4));
    const pays = until(() => [pick(rng, [2, 3, 4, 5, 6]), pick(rng, [4, 8, 12, 16]), pick(rng, [4, 8, 12, 16])], (a) => a.length === 3);
    const pa = [0, 1, 2].map((i) => (i === big ? pays[0] : pays[i === 0 || (big === 0 && i === 1) ? 1 : 2]));
    const pAll = pr.map((x) => rMul(x, x));
    const sonst = rSub(rat(1), rSum(pAll));
    const ev = rSum(pAll.map((x, i) => rMul(x, rDec(pa[i]))));
    const evN = rVal(ev);
    if (!rIsDec(ev, 2)) return spielStufe2(rng);
    const wheel = wheelOf(w, cols);
    const intro = [text(`Ein Glücksrad hat drei Felder: ${cols[big]} (die Hälfte der Fläche), ${cols.filter((_, i) => i !== big).join(" und ")} (je ein Viertel). Es wird zweimal gedreht. Bei zweimal derselben Farbe gibt es eine Auszahlung (${cols.map((c, i) => `${c}: ${eurText(pa[i])}`).join(", ")}), sonst nichts.`), wheel];
    const rows = [0, 1, 2].map((i) => [[`${cols[i]} – ${cols[i]}`], [bf(pAll[i], [[rat(1, 4), "Die Felder sind verschieden groß: Multipliziere die Wahrscheinlichkeiten entlang des Pfades."], [pr[i], "Das ist die Wahrscheinlichkeit für einen Zug. Es sind zwei Züge."]])], [eurText(pa[i])]] as Inline[][]);
    rows.push([["sonst"], [bf(sonst, [[rSub(rat(1), pAll[0]), "Ziehe die Wahrscheinlichkeiten aller Auszahlungspfade zusammen von 1 ab."]])], ["0 €"]]);
    const tab1: Content = { t: "table", head: [["Ergebnis"], ["P(Pfad)"], ["Auszahlung"]], rows };
    const s1 = step("Bestimme die Wahrscheinlichkeit jedes Auszahlungspfades und von „sonst“ (als Bruch).", [...intro, tab1],
      `Das Feld ${cols[big]} hat den Anteil 1/2. Wie groß ist die Wahrscheinlichkeit für zweimal ${cols[big]}?`, `P: ${[...pAll, sonst].map((x) => rText(x, "frac")).join("; ")}`,
      [wl("Pfade", "Zweimal dieselbe Farbe: Wahrscheinlichkeit zweimal multipliziert.", aligned(pAll.map((x, i) => `P(\\text{${cols[i]}, ${cols[i]}})&=${rTex(pr[i], "frac")}\\cdot ${rTex(pr[i], "frac")}=${rTex(x, "frac")}`))),
        wl("Sonst", "Alle übrigen Pfade.", `P(\\text{sonst})=1-\\left(${joinSum(pAll.map((x) => rTex(x, "frac")))}\\right)=${rTex(sonst, "frac")}`)]);
    const meanSimple = (pa[0] + pa[1] + pa[2]) / 4;
    const tab2: Content = { t: "table", head: [["Ergebnis"], ["P(Pfad)"], ["Auszahlung"]], rows: [0, 1, 2].map((i) => [[`${cols[i]} – ${cols[i]}`], pCell(pAll[i], "frac"), [eurText(pa[i])]] as Inline[][]).concat([[["sonst"], pCell(sonst, "frac"), ["0 €"]]]) };
    const s2 = step("Berechne den Erwartungswert E(A) der Auszahlung A.", [...intro, tab2, text("E(A) = ", nf(evN, { money: true, unit: "€", mistakes: [pm(meanSimple, "Du hast die Auszahlungen nur gemittelt.", "Die Pfade sind unterschiedlich wahrscheinlich.", "Multipliziere jede Auszahlung mit der Wahrscheinlichkeit ihres Pfades."), pm(pa.reduce((x, y) => x + y, 0), "Das ist die Summe der Auszahlungen.", "Jede Auszahlung tritt nur mit ihrer Wahrscheinlichkeit ein.", "Multipliziere jede Auszahlung mit der Wahrscheinlichkeit ihres Pfades.")] }))],
      `3 Pfade zahlen etwas aus (${cols.join(", ")}). Welche Produkte gehören in die Summe?`, `E(A) = ${eurText(evN)}`,
      [wl("Erwartungswert", "Nur Pfade mit Auszahlung zählen.", `E(A)=${joinSum(pAll.map((x, i) => `${rTex(x, "frac")}\\cdot ${eurTex(pa[i])}`))}=${eurTex(evN)}`)]);
    s2.hintRetry = `Beginne mit dem Pfad ${cols[0]}, ${cols[0]}: ${rText(pAll[0], "frac")} · ${eurText(pa[0])} = ${eurText(rVal(rMul(pAll[0], rDec(pa[0]))))}. Addiere dann die Beiträge der anderen Pfade.`;
    const s3 = step("Wie hoch muss der Einsatz sein, damit das Spiel fair ist?", [...intro, text("Einsatz: ", nf(evN, { money: true, unit: "€", mistakes: [pm(meanSimple, "Du hast die Auszahlungen nur gemittelt.", "Der Einsatz ist der Erwartungswert der Auszahlung.", "Verwende E(A) aus der letzten Aufgabe.")] }))],
      `Das Rad hat 3 Felder mit Auszahlungen bis ${eurText(Math.max(...pa))}. Fair heißt: Der Einsatz ist so hoch wie E(A).`, `Einsatz = ${eurText(evN)}`,
      [wl("Fairer Einsatz", "Erwartungswert des Gewinns gleich 0.", `\\text{Einsatz}=E(A)=${eurTex(evN)}`)]);
    return { steps: [s1, s2, s3], context: "rad zweimal" };
  }
  // zwei Münzen: Anzahl Wappen
  const a1 = pick(rng, [1, 1.5, 2, 3]);
  const a2 = pick(rng, [4, 5, 6, 8, 10]);
  if (a2 <= a1) return spielStufe2(rng);
  const pa = [0, a1, a2];
  const ps = [rat(1, 4), rat(1, 2), rat(1, 4)];
  const ev = ps.reduce((acc, x, i) => acc + rVal(x) * pa[i], 0);
  if (!rIsDec(rDec(ev), 2)) return spielStufe2(rng);
  const intro = [text(`Zwei Münzen werden geworfen. Die Auszahlung hängt von der Anzahl der Wappen ab: kein Wappen ${eurText(0)}, ein Wappen ${eurText(a1)}, zwei Wappen ${eurText(a2)}.`)];
  const cells = ps.map((x, i) => [bf(x, [[rat(1, 3), "Die drei Anzahlen sind nicht gleich wahrscheinlich: Zähle die Pfade."], ...(i === 1 ? [[rat(1, 4), "Zu „ein Wappen“ gehören zwei Pfade."] as WrongFrac] : [])])]);
  const d3: Dist = { xs: [0, 1, 2], ps };
  const s1 = step("Bestimme die Wahrscheinlichkeit jeder Anzahl von Wappen (als Bruch).", [...intro, tabV(d3, { xHead: "Wappen", pHead: "P", pCells: cells, extra: [{ head: "Auszahlung", cells: pa.map((x) => [eurText(x)]) }] })],
    `Bei den Auszahlungen ${eurText(a1)} und ${eurText(a2)}: Wie viele der 4 Pfade gehören zu 0, 1 und 2 Wappen?`, "1/4; 1/2; 1/4",
    [wl("Pfade", "Vier gleich wahrscheinliche Pfade: WW, WZ, ZW, ZZ.", aligned([`P(0)&=\\frac{1}{4}`, `P(1)&=\\frac{2}{4}=\\frac{1}{2}`, `P(2)&=\\frac{1}{4}`]))]);
  s1.hintRetry = `Für 0 Wappen gibt es genau einen der 4 Pfade. Zähle dann die Pfade für ein und zwei Wappen.`;
  const meanSimple = (a1 + a2) / 3;
  const s2 = step("Berechne den Erwartungswert E(A) der Auszahlung A.", [...intro, tabV(d3, { xHead: "Wappen", pHead: "P", sty: "frac", extra: [{ head: "Auszahlung", cells: pa.map((x) => [eurText(x)]) }] }), text("E(A) = ", nf(ev, { money: true, unit: "€", mistakes: [pm(meanSimple, "Du hast die Auszahlungen nur gemittelt.", "Die Anzahlen sind unterschiedlich wahrscheinlich.", "Multipliziere jede Auszahlung mit ihrer Wahrscheinlichkeit.")] }))],
    `Es gibt drei Anzahlen mit den Auszahlungen ${eurText(0)}, ${eurText(a1)} und ${eurText(a2)}. Welche Wahrscheinlichkeit gehört zu jeder?`, `E(A) = ${eurText(ev)}`,
    [wl("Erwartungswert", "Jede Auszahlung mit ihrer Wahrscheinlichkeit.", `E(A)=\\frac{1}{4}\\cdot ${eurTex(0)}+\\frac{1}{2}\\cdot ${eurTex(a1)}+\\frac{1}{4}\\cdot ${eurTex(a2)}=${eurTex(ev)}`)]);
  s2.hintRetry = `Beginne mit einem Wappen: ${rText(ps[1], "frac")} · ${eurText(a1)} = ${eurText(rVal(rMul(ps[1], rDec(a1))))}. Addiere dann die Beiträge für 0 und 2 Wappen.`;
  const s3 = step("Wie hoch muss der Einsatz sein, damit das Spiel fair ist?", [...intro, text("Einsatz: ", nf(ev, { money: true, unit: "€", mistakes: [pm(meanSimple, "Du hast die Auszahlungen nur gemittelt.", "Der Einsatz ist der Erwartungswert der Auszahlung.", "Verwende E(A) aus der letzten Aufgabe.")] }))],
    `Bei den Auszahlungen bis ${eurText(a2)} ist der faire Einsatz so hoch wie E(A). Welchen Wert hast du gerade berechnet?`, `Einsatz = ${eurText(ev)}`,
    [wl("Fairer Einsatz", "Erwartungswert des Gewinns gleich 0.", `\\text{Einsatz}=E(A)=${eurTex(ev)}`)]);
  return { steps: [s1, s2, s3], context: "zwei münzen" };
}

function spielStufe3(rng: Rng): Draft {
  const n = pick(rng, [2, 3]);
  const margin = pick(rng, [0.05, 0.1, 0.2]);
  const ks = range(0, n);
  const pk = ks.map((k) => rat(choose(n, k), 2 ** n));
  const pack = until(() => {
    const steps = ks.map((k) => (k === 0 ? 0 : pick(rng, [0.5, 1, 1.5, 2])));
    const a: number[] = [];
    steps.reduce((acc, s, i) => { const v = i === 0 ? 0 : acc + s; a.push(v); return v; }, 0);
    return a;
  }, (a) => {
    const ev = rSum(pk.map((x, i) => rMul(x, rDec(a[i]))));
    return rIsDec(ev, 2) && Math.abs(rVal(ev) * 20 - Math.round(rVal(ev) * 20)) < 1e-9 && rVal(ev) > 0.2 && a[n] <= 8;
  });
  const a = pack;
  const ev = rSum(pk.map((x, i) => rMul(x, rDec(a[i]))));
  const evN = rVal(ev);
  const einsatz = Math.round((evN + margin) * 100) / 100;
  const intro = text(`Eine faire Münze wird ${n === 2 ? "zweimal" : "dreimal"} geworfen. Die Auszahlung A hängt von der Anzahl der Wappen ab. Der Anbieter möchte im Mittel ${Math.round(margin * 100)} ct je Spiel behalten.`);
  const tabPay = (cells: Inline[][] | null) => tabV({ xs: ks, ps: pk }, { xHead: "Wappen", pHead: "P(A = a)", pCells: cells ?? undefined, sty: "frac", extra: [{ head: "Auszahlung a", cells: a.map((x) => [eurText(x)]) }] });
  const cells = pk.map((x) => [bf(x, [[rat(1, n + 1), "Die Anzahlen sind nicht gleich wahrscheinlich: Zähle die Pfade."], [rat(1, 2 ** n), "Das ist die Wahrscheinlichkeit eines einzelnen Pfades."]].filter(([w]) => !rEq(w as Rat, x)) as WrongFrac[])]);
  const s1 = step("Bestimme die Wahrscheinlichkeit jeder Auszahlung (als Bruch, gekürzt).", [intro, tabPay(cells)],
    `Bei ${n} Würfen sind alle Pfade gleich wahrscheinlich. Wie viele gehören zu 0 bis ${n} Wappen?`, `P: ${pk.map((x) => rText(x, "frac")).join("; ")}`,
    [wl("Pfade", `${2 ** n} gleich wahrscheinliche Pfade.`, aligned(ks.map((k) => `P(${k}\\text{ Wappen})&=\\frac{${choose(n, k)}}{${2 ** n}}${choose(n, k) === 1 || rat(choose(n, k), 2 ** n).d === 2 ** n ? "" : `=${rTex(pk[k], "frac")}`}`)))]);
  s1.hintRetry = `Von den ${n === 2 ? "vier" : "acht"} Pfaden gehört genau einer zu keinem Wappen und einer zu ${n === 2 ? "zwei" : "drei"} Wappen. Zähle dann die Pfade für die Werte dazwischen.`;
  const meanSimple = a.reduce((x, y) => x + y, 0) / (n + 1);
  const s2 = step("Berechne den Erwartungswert E(A) der Auszahlung.", [intro, tabPay(null), text("E(A) = ", nf(evN, { money: true, unit: "€", mistakes: [pm(meanSimple, "Die Auszahlungen sind nicht gleich wahrscheinlich: Du hast sie nur gemittelt.", "Jede Auszahlung tritt nur mit ihrer Wahrscheinlichkeit ein.", "Multipliziere jede Auszahlung mit ihrer Wahrscheinlichkeit.")] }))],
    `Zu jeder Anzahl von Wappen gehört eine Auszahlung: ${a.map((x) => eurText(x)).join(", ")}. Welche Wahrscheinlichkeit multiplizierst du jeweils?`, `E(A) = ${eurText(evN)}`,
    [wl("Erwartungswert", "Jede Auszahlung mit ihrer Wahrscheinlichkeit.", `E(A)=${joinSum(ks.map((k) => `${rTex(pk[k], "frac")}\\cdot ${eurTex(a[k])}`))}=${eurTex(evN)}`)]);
  s2.hintRetry = `Beginne mit einem Wappen: ${rText(pk[1], "frac")} · ${eurText(a[1])} = ${eurText(rVal(rMul(pk[1], rDec(a[1]))))}. Addiere dann die Beiträge der übrigen Anzahlen.`;
  const s3 = step(`Wie hoch muss der Einsatz sein, damit der Anbieter im Mittel ${Math.round(margin * 100)} ct je Spiel behält?`, [intro, text("Einsatz: ", nf(einsatz, { money: true, unit: "€", mistakes: [pm(Math.round((evN - margin) * 100) / 100, "Der Anbieter soll gewinnen, also muss der Einsatz über E(A) liegen.", "Du hast den Aufschlag abgezogen statt addiert.", "Der Einsatz ist E(A) plus der Gewinn des Anbieters."), pm(evN, "Mit diesem Einsatz ist das Spiel fair, der Anbieter behält nichts.", "Der Anbieter möchte im Mittel etwas behalten.", "Addiere den gewünschten Gewinn zu E(A).")] }))],
    `Der Anbieter behält im Mittel ${Math.round(margin * 100)} ct: Einsatz = E(A) + ${eurText(margin)}.`, `Einsatz = ${eurText(einsatz)}`,
    [wl("Einsatz", "Erwartungswert der Auszahlung plus Aufschlag.", `\\text{Einsatz}=E(A)+${eurTex(margin)}=${eurTex(evN)}+${eurTex(margin)}=${eurTex(einsatz)}`)]);
  return { steps: [s1, s2, s3], context: `n=${n}` };
}

export const gewinnspielBlock: BlockDef = blk("pfad-gewinnspiel", (level, rng) => (level === 1 ? spielStufe1(rng) : level === 2 ? spielStufe2(rng) : spielStufe3(rng)));
