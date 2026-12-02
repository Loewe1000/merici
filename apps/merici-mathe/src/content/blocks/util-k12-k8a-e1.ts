// Jahrgang 12/13 · Kapitel 8.1 (Agent a): erwwert-berechnen, erwwert-deuten, erwwert-faires-spiel.
// Siehe scratchpad q/DESIGN-KAP8.md (8.1). Bausteine: util-k12-k8.ts.

import type { BlockDef, Content, EquationGap, Inline, Rng } from "../types";
import {
  type MOpt, type Rat, type WrongFrac,
  aligned, asc, bf, blk, choiceOpts, compose, dist, E, eurText, eurTex, fml, iText, joinAnd, joinSum, mcqMulti, nTex, nf, pCell, pick, pm, range, rAbs, rDec, rEq, rMul, rNeg, rSub, rSum, rTex, rText, rVal, rat,
  sample, shuffle, step, tabH, tabV, text, until, wheelOf, wl, wrapNeg, rAdd,
} from "./util-k12-k8";
import { multinom } from "./util-f7-k6";

// ===========================================================================
// erwwert-berechnen

const CT1: ((xs: number[]) => string)[] = [
  (xs) => `Ein Glücksrad hat Felder mit den Zahlen ${joinAnd(xs.map(iText))}. X ist die Zahl, auf der der Zeiger stehen bleibt.`,
  (xs) => `Bei einem Spiel gibt es in jeder Runde ${joinAnd(xs.map(iText))} Punkte. X ist die Punktzahl einer Runde.`,
  (xs) => `Bei der Prüfung einer Lieferung wird notiert, wie viele Kisten beschädigt sind (${joinAnd(xs.map(iText))} kommen vor). X ist die Zahl der beschädigten Kisten.`,
];

function berechnenStufe1(rng: Rng): Draft {
  const ctx = pick(rng, CT1);
  const { xs, cs } = until(() => ({ xs: asc(sample(rng, range(1, 8), 3)), cs: compose(rng, 10, 3, 1) }), ({ xs: x, cs: c }) => {
    const s = x.reduce((a, v, i) => a + v * c[i], 0);
    return s % 10 === 0 && Math.max(...c) <= 7 && Math.abs(s / 10 - (x[0] + x[1] + x[2]) / 3) > 1e-9;
  });
  const d = dist(xs, cs.map((c) => rat(c, 10)));
  const mu = E(d);
  const prods = xs.map((x, i) => rMul(rat(x), d.ps[i]));
  const mean = rat(xs[0] + xs[1] + xs[2], 3);
  const fields = prods.map((p, i) => [nf(rVal(p), { mistakes: [
    pm(rVal(d.ps[i]), "Das ist nur die Wahrscheinlichkeit.", "Jeder Wert x wird mit seiner Wahrscheinlichkeit multipliziert.", "Rechne x mal P(X = x)."),
    pm(xs[i], "Das ist nur der Wert x.", "Jeder Wert x wird mit seiner Wahrscheinlichkeit multipliziert.", "Rechne x mal P(X = x)."),
  ] })]);
  const t1 = tabH(d, { xHead: "x", pHead: "P(X = x)", sty: "dec", extra: [{ head: "x · P(X = x)", cells: fields }] });
  const s1 = step(
    "Multipliziere jeden Wert mit seiner Wahrscheinlichkeit.",
    [text(ctx(xs)), t1],
    `Die Spalte x · P(X = x) ist noch leer. Mit welcher Zahl aus der Zeile zu x = ${iText(xs[0])} beginnst du?`,
    `Produkte: ${prods.map((p) => rText(p, "dec")).join("; ")}`,
    [wl("Produkte", "Jeder Wert wird mit seiner Wahrscheinlichkeit multipliziert.", aligned(xs.map((x, i) => `${x}\\cdot ${rTex(d.ps[i], "dec")}&=${rTex(prods[i], "dec")}`)))],
  );
  const tShown = tabH(d, { xHead: "x", pHead: "P(X = x)", sty: "dec", extra: [{ head: "x · P(X = x)", cells: prods.map((p) => pCell(p, "dec")) }] });
  const s2 = step(
    "Bestimme den Erwartungswert μ = E(X).",
    [tShown, fml(["\\mu=E(X)=", nf(rVal(mu), { mistakes: [
      pm(rVal(mean), "Du hast die Werte nur gemittelt.", "Jeder Wert zählt so oft, wie er wahrscheinlich ist: Er wird gewichtet.", "Addiere die Produkte x · P(X = x)."),
      pm(xs.reduce((a, b) => a + b, 0), "Das ist die Summe der Werte.", "Der Erwartungswert ist die Summe der Produkte, nicht der Werte.", "Addiere die Produkte x · P(X = x)."),
    ] })])],
    `Die Produkte der ${xs.length} Zeilen (x = ${iText(xs[0])} bis ${iText(xs[xs.length - 1])}) stehen schon in der letzten Spalte. Was machst du mit ihnen?`,
    `E(X) = ${rText(mu, "dec")}`,
    [wl("Summe der Produkte", "Der Erwartungswert ist die Summe aller Produkte.", `E(X)=\\sum_{i=1}^{n} x_i\\cdot P(X=x_i)`),
      wl("Einsetzen", "Die Produkte werden addiert.", `\\mu=${joinSum(prods.map((p) => rTex(p, "dec")))}=${rTex(mu, "dec")}`)],
  );
  const firstProdSum = rSum(prods.slice(0, 2));
  s2.hintRetry = `In der letzten Spalte stehen ${xs.length} Produkte. Addiere zuerst ${rText(prods[0], "dec")} + ${rText(prods[1], "dec")} = ${rText(firstProdSum, "dec")}; die übrigen kommen danach dazu.`;
  return { steps: [s1, s2], context: "erw 3 werte" };
}

function berechnenStufe2(rng: Rng): Draft {
  const { xs, cs } = until(() => ({ xs: asc(sample(rng, range(-5, 8).filter((v) => v !== 0), 4)), cs: compose(rng, 8, 4, 1) }), ({ xs: x, cs: c }) =>
    x.some((v) => v < 0) && Math.max(...c) <= 4 && x.every((v, i) => (v * c[i]) % 8 !== 0) && x.reduce((a, v, i) => a + v * c[i], 0) % 8 !== 0);
  const d = dist(xs, cs.map((c) => rat(c, 8)));
  const mu = E(d);
  const prods = xs.map((x, i) => rMul(rat(x), d.ps[i]));
  const mean = rat(xs.reduce((a, b) => a + b, 0), 4);
  const intro = text(`Bei einem Spiel kann der Gewinn G (Auszahlung minus Einsatz) die Werte ${joinAnd(xs.map((x) => `${iText(x)} €`))} annehmen.`);
  const xc = xs.map((x) => [`${iText(x)} €`]);
  const cellsP = prods.map((p, i): Inline[] => [bf(p, [
    ...(xs[i] < 0 ? [[rAbs(p), "Prüfe das Vorzeichen."] as WrongFrac] : []),
    [d.ps[i], "Das ist nur die Wahrscheinlichkeit. Multipliziere sie mit dem Wert g."],
  ]), " €"]);
  const t1 = tabH(d, { xHead: "g", pHead: "P(G = g)", sty: "frac", xCells: xc, extra: [{ head: "g · P(G = g)", cells: cellsP }] });
  const s1 = step(
    "Multipliziere jeden Gewinn mit seiner Wahrscheinlichkeit (als Bruch, gekürzt).",
    [intro, t1],
    `Zu g = ${iText(xs[0])} € steht die Wahrscheinlichkeit ${rText(d.ps[0], "frac")}. Setze den negativen Gewinn beim Multiplizieren in Klammern.`,
    `Produkte: ${prods.map((p) => rText(p, "frac") + " €").join("; ")}`,
    [wl("Produkte", "Wahrscheinlichkeit mal Gewinn; negative Gewinne in Klammern.", aligned(xs.map((x, i) => `${rTex(d.ps[i], "frac")}\\cdot ${wrapNeg(eurTex(x))}&=${rTex(prods[i], "frac")}\\,\\text{€}`)))],
  );
  const tShown = tabH(d, { xHead: "g", pHead: "P(G = g)", sty: "frac", xCells: xc, extra: [{ head: "g · P(G = g)", cells: prods.map((p) => [...pCell(p, "frac"), " €"]) }] });
  const s2 = step(
    "Bestimme den Erwartungswert E(G) als Bruch.",
    [tShown, fml(["E(G)=", { fg: mu, wrong: [[rNeg(mu), "Prüfe das Vorzeichen."], ...(rEq(mean, mu) || mean.d === 1 ? [] : [[mean, "Du hast die Werte nur gemittelt. Addiere die Produkte."] as WrongFrac])] }, "\\,\\text{€}"])],
    `Die ${xs.length} Produkte sind Brüche mit dem Nenner ${d.ps[0].d}. Wie addierst du sie?`,
    `E(G) = ${rText(mu, "frac")} €`,
    [
      wl("Produkte einsetzen", "Wahrscheinlichkeit mal Gewinn für jeden Wert, dann addieren.", `E(G)=${joinSum(xs.map((x, i) => `${rTex(d.ps[i], "frac")}\\cdot ${wrapNeg(eurTex(x))}`))}`),
      wl("Gemeinsamer Nenner", "Alle Produkte auf den Nenner 8 bringen.", `E(G)=${joinSum(xs.map((x, i) => `${(x * cs[i]) < 0 ? "-" : ""}\\frac{${Math.abs(x * cs[i])}}{8}\\,\\text{€}`))}`),
      wl("Summe", "Die Zähler werden addiert.", `E(G)=${rTex(mu, "frac")}\\,\\text{€}`),
    ],
  );
  const i0 = Math.max(0, prods.findIndex((p) => p.d !== 8 && !rEq(p, mu)));
  const n0 = xs[i0] * cs[i0];
  s2.hintRetry = `Bringe zuerst das Produkt zu ${iText(xs[i0])} € auf den Nenner 8: ${rText(prods[i0], "frac")} = ${n0 < 0 ? "−" : ""}${Math.abs(n0)}/8. Addiere dann die Zähler.`;
  return { steps: [s1, s2], context: "erw gewinn achtel" };
}

interface Ctx3 { each?: string; intro: string; unit: string; per: string; periods: string; xs: (n: number) => number[]; noun: string }
const CT3: Ctx3[] = [
  { intro: "In einem Geschäft wurde gezählt, wie viele Kunden pro Stunde kommen. X ist die Anzahl der Kunden in einer Stunde.", unit: "Kunden", noun: "Kunden", per: "Stunde", each: "jeder einzelnen Stunde", periods: "Stunden", xs: (n) => range(0, n - 1) },
  { intro: "Eine Hotline hat die Anrufe pro Stunde gezählt. X ist die Anzahl der Anrufe in einer Stunde.", unit: "Anrufe", noun: "Anrufe", per: "Stunde", periods: "Stunden", xs: (n) => range(0, n - 1) },
  { intro: "In einem Buch wurden die Druckfehler pro Seite gezählt. X ist die Anzahl der Druckfehler auf einer Seite.", unit: "Fehler", noun: "Druckfehler", per: "Seite", periods: "Seiten", xs: (n) => range(0, n - 1) },
  { intro: "Eine Bäckerei hat notiert, wie viele Brötchen ihre Kunden auf einmal kaufen. X ist die Anzahl der Brötchen pro Einkauf.", unit: "Brötchen", noun: "Brötchen", per: "Einkauf", each: "jedem einzelnen Einkauf", periods: "Einkäufe", xs: (n) => range(1, n) },
  { intro: "An einer Kasse wurde gezählt, wie viele Personen in der Schlange stehen. X ist die Anzahl der wartenden Personen.", unit: "Personen", noun: "Personen", per: "Zählung", periods: "Zählungen", xs: (n) => range(0, n - 1) },
];

function berechnenStufe3(rng: Rng): Draft {
  const ctx = pick(rng, CT3);
  const n = pick(rng, [5, 6]);
  const xs = ctx.xs(n);
  const cs = until(() => compose(rng, 20, n, 1), (c) => Math.max(...c) <= 8 && xs.reduce((a, v, i) => a + v * c[i], 0) % 2 === 0);
  const d = dist(xs, cs.map((c) => rat(c, 20)));
  const mu = E(d);
  if (xs.some((x, i) => rEq(rat(x), mu) && cs[i] === Math.max(...cs))) return berechnenStufe3(rng);
  const prods = xs.map((x, i) => rMul(rat(x), d.ps[i]));
  const cellsP = prods.map((p, i) => [nf(rVal(p), { mistakes: [pm(xs[i] * cs[i] * 5, "Rechne die Prozentangabe um: Sie steht für eine Dezimalzahl.", "Du hast mit der Prozentzahl statt mit der Wahrscheinlichkeit multipliziert.", "Schreibe zum Beispiel 30 % als 0,3.")] })]);
  const t1 = tabV(d, { xHead: "k", pHead: "P(X = k)", sty: "pct", extra: [{ head: "k · P(X = k)", cells: cellsP }] });
  const s1 = step(
    "Berechne für jede Zeile das Produkt k · P(X = k).",
    [text(ctx.intro), t1],
    `In der Zeile zu k = ${iText(xs[0])} steht ${rText(d.ps[0], "pct")}. Welche Dezimalzahl gehört dazu?`,
    `Produkte: ${prods.map((p) => rText(p, "dec")).join("; ")}`,
    [wl("Produkte", "Prozentwerte als Dezimalzahl schreiben und mit k multiplizieren.", aligned(xs.map((x, i) => `${x}\\cdot ${rTex(d.ps[i], "dec")}&=${rTex(prods[i], "dec")}`)))],
  );
  s1.hintRetry = `Schreibe ${rText(d.ps[0], "pct")} zuerst als Hundertstel: ${rText(rMul(d.ps[0], rat(100)), "dec")}/100. Multipliziere diesen Bruch dann mit der Zahl aus der ersten Spalte.`;
  const t2 = tabV(d, { xHead: "k", pHead: "P(X = k)", sty: "pct", extra: [{ head: "k · P(X = k)", cells: prods.map((p) => pCell(p, "dec")) }] });
  const meanXs = rat(xs.reduce((a, b) => a + b, 0), n);
  const s2 = step(
    `Bestimme den Erwartungswert E(X) (in ${ctx.unit}).`,
    [t2, text("E(X) = ", nf(rVal(mu), { unit: ctx.unit, mistakes: [
      pm(xs.reduce((a, b) => a + b, 0), "Das ist die Summe der möglichen Werte, nicht der Erwartungswert.", "Der Erwartungswert ist die Summe der Produkte k · P(X = k).", "Addiere die Produkte aus der letzten Spalte."),
      pm(rVal(meanXs), "Du hast die Werte nur gemittelt.", "Jeder Wert zählt so oft, wie er wahrscheinlich ist.", "Addiere die Produkte aus der letzten Spalte."),
    ] }))],
    `In der letzten Spalte stehen ${xs.length} Produkte. Welche Rechnung führt von ihnen zu E(X)?`,
    `E(X) = ${rText(mu, "dec")} ${ctx.unit}`,
    [wl("Summe der Produkte", "Alle Produkte werden addiert.", `E(X)=${joinSum(prods.map((p) => rTex(p, "dec")))}=${rTex(mu, "dec")}\\,\\text{${ctx.unit}}`)],
  );
  const firstProdSum3 = rSum(prods.slice(0, 2));
  s2.hintRetry = `In der letzten Spalte stehen ${xs.length} Produkte. Addiere zuerst ${rText(prods[0], "dec")} + ${rText(prods[1], "dec")} = ${rText(firstProdSum3, "dec")}; die übrigen kommen danach dazu.`;
  const Et = rText(mu, "dec");
  const s3 = step(
    "Was bedeutet dieser Erwartungswert?",
    [choiceOpts(rng, [
      { text: `Auf lange Sicht kommen im Mittel ${Et} ${ctx.noun} pro ${ctx.per}.`, ok: true },
      { text: `In ${ctx.each ?? `jeder einzelnen ${ctx.per}`} kommen genau ${Et} ${ctx.noun}, nicht mehr und nicht weniger.`, ok: false, msg: "Der Erwartungswert muss nicht angenommen werden: Er ist ein Mittelwert auf lange Sicht." },
      { text: `Die wahrscheinlichste Anzahl ${ctx.noun} pro ${ctx.per} ist ${Et}.`, ok: false, msg: "Die wahrscheinlichste Anzahl ist der Wert mit der größten Wahrscheinlichkeit, nicht der Erwartungswert." },
      { text: `Es kommen höchstens ${Et} ${ctx.noun} pro ${ctx.per}, mehr nie.`, ok: false, msg: "Der Erwartungswert ist keine Obergrenze: Auch größere Werte kommen vor." },
    ])],
    `Der Erwartungswert wird aus ${xs.length} Werten berechnet. Sagt er für einen einzelnen Fall etwas Genaues voraus?`,
    "E(X) ist der Mittelwert auf lange Sicht.",
    [wl("Deutung", `Über viele ${ctx.periods} gemittelt ergeben sich ${Et} ${ctx.noun} pro ${ctx.per}; im Einzelfall kann es mehr oder weniger sein.`)],
  );
  return { steps: [s1, s2, s3], context: ctx.unit };
}

type Draft = ReturnType<BlockDef["generate"]>;
export const berechnenBlock: BlockDef = blk("erwwert-berechnen", (level, rng) => (level === 1 ? berechnenStufe1(rng) : level === 2 ? berechnenStufe2(rng) : berechnenStufe3(rng)));

// ===========================================================================
// erwwert-deuten

function deutenStufe1(rng: Rng): Draft {
  const xs = pick(rng, [[1, 2, 3], [2, 4, 6], [0, 1, 2], [1, 3, 5], [1, 2, 4], [2, 3, 5]]);
  const n = pick(rng, [50, 100]);
  const cs = until(() => compose(rng, 10, 3, 1), (c) => Math.max(...c) <= 6);
  const d = dist(xs, cs.map((c) => rat(c, 10)));
  const ps = cs.map((c) => c / 10);
  const counts = until(() => multinom(rng, n, ps), (c) => c.every((v) => v > 0) && Math.abs(c.reduce((a, v, i) => a + v * xs[i], 0) / n - rVal(E(d))) > 0.01);
  const rel = counts.map((c) => rat(c, n));
  const xbar = rSum(xs.map((x, i) => rMul(rat(x), rel[i])));
  const mu = E(d);
  const mean = rat(xs[0] + xs[1] + xs[2], 3);
  const tab = tabH(d, { xHead: "x", pHead: "P(X = x)", sty: "dec", extra: [{ head: `relative Häufigkeit (${n} Drehungen)`, cells: rel.map((r) => pCell(r, "dec")) }] });
  const intro = text(`Ein Glücksrad hat drei Felder mit den Zahlen ${joinAnd(xs.map(iText))}. X ist die Zahl, bei der der Zeiger stehen bleibt. Das Rad wurde ${n}-mal gedreht.`);
  const s1 = step(
    "Berechne den Mittelwert x̄ der Versuchsreihe aus den relativen Häufigkeiten.",
    [intro, tab, text("x̄ = ", nf(rVal(xbar), { mistakes: [
      pm(rVal(mean), `Du hast die Werte ${xs.map(iText).join(", ")} einfach gemittelt.`, "Jeder Wert kam unterschiedlich oft vor: Er wird mit seiner relativen Häufigkeit gewichtet.", "Multipliziere jeden Wert mit seiner relativen Häufigkeit und addiere."),
      pm(rVal(mu), "Das ist der Erwartungswert aus den Wahrscheinlichkeiten.", "Hier ist der Mittelwert der Versuchsreihe gefragt, also mit den relativen Häufigkeiten.", "Verwende die Zeile mit den relativen Häufigkeiten."),
    ] }))],
    `In der letzten Spalte stehen die relativen Häufigkeiten aus ${n} Drehungen. Welche Zahl bei x = ${iText(xs[0])} multiplizierst du damit?`,
    `x̄ = ${rText(xbar, "dec")}`,
    [wl("Gewichteter Mittelwert", "Jeder Wert wird mit seiner relativen Häufigkeit multipliziert.", `\\bar{x}=${joinSum(xs.map((x, i) => `${x}\\cdot ${rTex(rel[i], "dec")}`))}=${rTex(xbar, "dec")}`)],
  );
  const prod0 = rMul(rat(xs[0]), rel[0]);
  s1.hintRetry = `Für x = ${iText(xs[0])} rechnest du ${iText(xs[0])} · ${rText(rel[0], "dec")} = ${rText(prod0, "dec")}. Addiere dann die Produkte der anderen Werte.`;
  const s2 = step(
    "Berechne den Erwartungswert E(X) aus den Wahrscheinlichkeiten.",
    [intro, tab, text("E(X) = ", nf(rVal(mu), { mistakes: [
      pm(rVal(xbar), "Das ist der Mittelwert der Versuchsreihe.", "Der Erwartungswert wird aus den Wahrscheinlichkeiten berechnet, nicht aus den gemessenen Häufigkeiten.", "Verwende die Zeile P(X = x)."),
      pm(rVal(mean), "Du hast die Werte nur gemittelt.", "Jeder Wert wird mit seiner Wahrscheinlichkeit gewichtet.", "Multipliziere jeden Wert mit P(X = x) und addiere."),
    ] }))],
    `Für E(X) nimmst du die Spalte P(X = x), nicht die relativen Häufigkeiten. Welchen Wert hat P(X = ${iText(xs[0])})?`,
    `E(X) = ${rText(mu, "dec")}`,
    [wl("Erwartungswert", "Jeder Wert wird mit seiner Wahrscheinlichkeit multipliziert.", `E(X)=${joinSum(xs.map((x, i) => `${x}\\cdot ${rTex(d.ps[i], "dec")}`))}=${rTex(mu, "dec")}`)],
  );
  const prodP1 = rMul(rat(xs[1]), d.ps[1]);
  s2.hintRetry = `Für x = ${iText(xs[1])} rechnest du ${iText(xs[1])} · ${rText(d.ps[1], "dec")} = ${rText(prodP1, "dec")}. Addiere dann die Produkte der anderen Werte.`;
  const s3 = step(
    `x̄ und E(X) sind nicht gleich. Warum?`,
    [choiceOpts(rng, [
      { text: "x̄ stammt aus einer Versuchsreihe und schwankt; E(X) ist der theoretische Wert.", ok: true },
      { text: "Der Erwartungswert wurde falsch berechnet, denn er muss mit dem Mittelwert übereinstimmen.", ok: false, msg: "Der Mittelwert einer Versuchsreihe schwankt, der Erwartungswert ist ein fester Wert." },
      { text: `Bei ${n} Drehungen müssen Mittelwert und Erwartungswert genau übereinstimmen.`, ok: false, msg: "Auch bei vielen Drehungen stimmen beide nur ungefähr überein." },
      { text: "Der Mittelwert wurde mit den falschen Wahrscheinlichkeiten berechnet.", ok: false, msg: "Der Mittelwert x̄ nutzt die relativen Häufigkeiten der Reihe, nicht die Wahrscheinlichkeiten." },
    ])],
    `x̄ stammt aus ${n} Drehungen, E(X) aus den Wahrscheinlichkeiten. Welcher Wert kann sich bei einer neuen Reihe ändern?`,
    "x̄ schwankt, E(X) ist der theoretische Wert.",
    [wl("Unterschied", "x̄ beschreibt, was in dieser Versuchsreihe passiert ist, E(X) beschreibt, was auf lange Sicht zu erwarten ist.", `\\bar{x}=${rTex(xbar, "dec")}\\ne ${rTex(mu, "dec")}=E(X)`)],
  );
  return { steps: [s1, s2, s3], context: "x̄ und E" };
}

interface DeutCtx { m?: number; intro: string; tr: string; xs: number[]; ps: Rat[]; faces: string; wheel?: Content; allText: string }
function deutCtx(rng: Rng): DeutCtx {
  if (rng() < 0.5) {
    const m = pick(rng, [6, 8, 10, 12]);
    const xs = range(1, m);
    return { m, intro: `Ein fairer ${m}-seitiger Würfel zeigt die Augenzahlen 1 bis ${m}. X ist die gewürfelte Augenzahl.`, tr: "Würfen", xs, ps: xs.map(() => rat(1, m)), faces: "Augenzahl", allText: `Nach ${m} Würfen ist jede Augenzahl genau einmal gefallen.` };
  }
  const set = until(() => ({ xs: asc(sample(rng, range(1, 9), 3)), cs: compose(rng, 4, 3, 1) }), ({ xs: x, cs: c }) => {
    const e = x.reduce((a, v, i) => a + v * c[i], 0) / 4;
    return !x.includes(e) && !Number.isInteger(e);
  });
  return {
    intro: `Ein Glücksrad hat drei Felder mit den Zahlen ${joinAnd(set.xs.map(iText))}. Die Felder sind unterschiedlich groß. X ist die Zahl, auf der der Zeiger stehen bleibt.`,
    tr: "Drehungen", xs: set.xs, ps: set.cs.map((c) => rat(c, 4)), faces: "Zahl",
    wheel: wheelOf(set.cs, set.xs.map(iText)), allText: "Nach drei Drehungen ist jedes Feld genau einmal gefallen.",
  };
}
function deutenStufe2(rng: Rng): Draft {
  const c = deutCtx(rng);
  const d = dist(c.xs, c.ps);
  const mu = E(d);
  const Et = rText(mu, "dec");
  const rights = [
    { text: `Bei sehr vielen ${c.tr} liegt der Mittelwert der Ergebnisse nahe bei E(X).`, message: "Diese Aussage stimmt: Auf lange Sicht pendelt sich der Mittelwert beim Erwartungswert ein." },
    { text: `E(X) muss kein Wert sein, den X tatsächlich annehmen kann.`, message: "Diese Aussage stimmt: Der Erwartungswert ist ein Mittelwert und kein möglicher Ausgang." },
    { text: "E(X) wird mit den Wahrscheinlichkeiten der Werte berechnet.", message: "Diese Aussage stimmt: Jeder Wert wird mit seiner Wahrscheinlichkeit gewichtet." },
  ];
  const wrongs = [
    { text: `X nimmt irgendwann genau den Wert E(X) an.`, message: `X kann nur die Werte ${c.xs.map(iText).join(", ")} annehmen, nie ${Et}.` },
    { text: c.allText, message: "Beim Zufall gibt es keine solche Garantie: Werte können mehrfach oder gar nicht vorkommen." },
    { text: "E(X) ist der Wert, der am häufigsten vorkommt.", message: "Der häufigste Wert heißt Modalwert. Der Erwartungswert ist ein Mittelwert." },
    { text: `Bei jeweils zehn ${c.tr} ist der Mittelwert immer genau E(X).`, message: "Bei wenigen Versuchen schwankt der Mittelwert, erst auf lange Sicht liegt er nahe bei E(X)." },
  ];
  const multi = mcqMulti(rng, rights, wrongs, 4, 1, 3)!;
  const s1 = step(
    "Welche Aussagen über den Erwartungswert sind richtig?",
    [text(c.intro), ...(c.wheel ? [c.wheel] : []), multi],
    `Nimm dir jede der 4 Aussagen einzeln vor. Stimmt sie schon für eine kurze Reihe von ${c.tr}, erst auf lange Sicht oder gar nicht?`,
    "Der Erwartungswert ist der Mittelwert auf lange Sicht.",
    [wl("Erwartungswert", "Er wird mit den Wahrscheinlichkeiten berechnet und beschreibt den Mittelwert auf lange Sicht.", `E(X)=\\sum_{i=1}^{n} x_i\\cdot P(X=x_i)=${rTex(mu, "dec")}`),
      wl("Auswahl", `Richtig sind: ${[...rights].filter((r) => multi.options.includes(r.text)).map((r) => `„${r.text}“`).join(" und ")}.`)],
  );
  const meanSimple = rat(c.xs.reduce((a, b) => a + b, 0), c.xs.length);
  const s2 = step(
    "Berechne E(X) für dieses Zufallsgerät.",
    [text(c.intro), ...(c.wheel ? [c.wheel, tabH(d, { xHead: "x", pHead: "P(X = x)", sty: "frac" })] : []), text("E(X) = ", nf(rVal(mu), { mistakes: [
      pm(rVal(meanSimple), "Du hast die Werte nur gemittelt.", "Jeder Wert wird mit seiner Wahrscheinlichkeit gewichtet.", "Multipliziere jeden Wert mit seiner Wahrscheinlichkeit und addiere."),
      pm(c.xs.reduce((a, b) => a + b, 0), "Das ist die Summe der Werte.", "Der Erwartungswert ist die Summe der Produkte x · P(X = x).", "Multipliziere jeden Wert mit seiner Wahrscheinlichkeit und addiere."),
    ] }))],
    `Für X = ${iText(c.xs[0])} steht die Wahrscheinlichkeit ${rText(c.ps[0], "frac")}. Welchen Beitrag liefert dieser Wert zu E(X)?`,
    `E(X) = ${Et}`,
    [wl("Erwartungswert", "Jeder Wert mal seine Wahrscheinlichkeit.", c.m ? `E(X)=\\frac{1}{${c.m}}\\cdot\\left(1+2+\\ldots+${c.m}\\right)=\\frac{${(c.m * (c.m + 1)) / 2}}{${c.m}}=${rTex(mu, "dec")}` : `E(X)=${joinSum(c.xs.map((x, i) => `${x}\\cdot ${rTex(c.ps[i], "frac")}`))}=${rTex(mu, "dec")}`),
      wl("Deutung", `${Et} kommt als Wert von X gar nicht vor: Der Erwartungswert muss kein möglicher Wert sein.`)],
  );
  const prodD0 = rMul(rat(c.xs[0]), c.ps[0]);
  s2.hintRetry = `Für X = ${iText(c.xs[0])} rechnest du ${iText(c.xs[0])} · ${rText(c.ps[0], "frac")} = ${rText(prodD0, "frac")}. Addiere dann die Produkte aller Werte.`;
  return { steps: [s1, s2], context: c.faces };
}

// --- Stufe 3: zwei Spiele vergleichen ------------------------------------------

const GAMES_A = [
  { txt: "bei einer 6", p: rat(1, 6), vals: [3, 6, 9, 12, 15, 18] },
  { txt: "bei einer 5 oder einer 6", p: rat(1, 3), vals: [3, 6, 9, 12] },
  { txt: "bei einer geraden Zahl", p: rat(1, 2), vals: [2, 3, 4, 5, 6, 8] },
];
const GAMES_B = [
  { txt: "ein Viertel", p: rat(1, 4), vals: [2, 3, 4, 5, 6, 8, 10] },
  { txt: "ein Fünftel", p: rat(1, 5), vals: [2.5, 5, 7.5, 10] },
  { txt: "ein Zehntel", p: rat(1, 10), vals: [5, 10, 15, 20] },
  { txt: "zwei Fünftel", p: rat(2, 5), vals: [2.5, 5, 7.5] },
];
export const SIDES = ["zugunsten des Veranstalters", "fair", "zugunsten der Spieler"];

function deutenStufe3(rng: Rng): Draft {
  const e = pick(rng, [1, 2, 3]);
  const wantABetter = rng() < 0.5;
  const pack = until(() => {
    const ga = pick(rng, GAMES_A), gb = pick(rng, GAMES_B);
    const a = pick(rng, ga.vals), b = pick(rng, gb.vals);
    return { ga, gb, a, b };
  }, ({ ga, gb, a, b }) => {
    const ea = rSub(rMul(ga.p, rDec(a)), rat(e)), eb = rSub(rMul(gb.p, rDec(b)), rat(e));
    return (rVal(ea) > rVal(eb)) === wantABetter && a > e && b > e && rIsDecOk(ea) && rIsDecOk(eb) && Math.abs(rVal(ea) - rVal(eb)) >= 0.25 - 1e-9 && Math.abs(rVal(ea)) >= 0.05 && Math.abs(rVal(eb)) >= 0.05;
  });
  const { ga, gb, a, b } = pack;
  const ea = rSub(rMul(ga.p, rDec(a)), rat(e)), eb = rSub(rMul(gb.p, rDec(b)), rat(e));
  const intro = [
    text(`Spiel A: Du wirfst einen Würfel. ${ga.txt[0].toUpperCase() + ga.txt.slice(1)} erhältst du ${eurText(a)} ausgezahlt, sonst nichts.`),
    text(`Spiel B: Bei einem Glücksrad ist ${gb.txt} der Fläche rot. Zeigt der Zeiger auf Rot, erhältst du ${eurText(b)} ausgezahlt, sonst nichts.`),
    text(`Bei beiden Spielen zahlst du ${eurText(e)} Einsatz. G ist der Gewinn: Auszahlung minus Einsatz.`),
  ];
  const calcLines = (name: string, p: Rat, pay: number, ev: Rat): string[] => {
    const q = rSub(rat(1), p);
    const t1 = rMul(p, rDec(pay - e)), t2 = rMul(q, rat(-e));
    return [
      `E(G_${name})=${rTex(p, "frac")}\\cdot ${eurTex(pay - e)}+${rTex(q, "frac")}\\cdot ${wrapNeg(eurTex(-e))}`,
      `=${rTex(t1, "frac")}\\,\\text{€}${t2.n < 0 ? "-" : "+"}${rTex(rAbs(t2), "frac")}\\,\\text{€}`,
      `=${eurTex(rVal(ev))}`,
    ];
  };
  const fieldFor = (p: Rat, pay: number, ev: Rat) => nf(rVal(ev), { money: true, unit: "€", mistakes: [
    pm(rVal(rMul(p, rDec(pay - e))), "Das ist nur der Gewinnpfad.", "Auch der Verlust des Einsatzes in den übrigen Fällen trägt zu E(G) bei: Alle Möglichkeiten zählen.", "Addiere für beide Fälle Wahrscheinlichkeit mal Gewinn."),
    pm(rVal(rMul(p, rDec(pay))), "Das ist der Erwartungswert der Auszahlung ohne den Einsatz.", "Der Einsatz wird in jedem Spiel gezahlt.", "Rechne mit dem Gewinn: Auszahlung minus Einsatz."),
  ] });
  const s1 = step("Berechne den Erwartungswert E(G_A) des Gewinns bei Spiel A.", [...intro, text("E(G_A) = ", fieldFor(ga.p, a, ea))],
    `Bei Spiel A zahlst du ${eurText(e)} Einsatz und bekommst ${eurText(a)} ${ga.txt}. Welche zwei Gewinne sind möglich?`, `E(G_A) = ${eurText(rVal(ea))}`,
    [wl("Gewinne und Wahrscheinlichkeiten", "Zwei Fälle: Auszahlung oder nicht.", aligned(calcLines("A", ga.p, a, ea).map((l, i) => (i === 0 ? l.replace("=", "&=") : "&" + l))))]);
  const contribA = rMul(ga.p, rDec(a - e));
  s1.hintRetry = `Der erste Fall bringt ${eurText(a - e)} mit Wahrscheinlichkeit ${rText(ga.p, "frac")}; sein Beitrag ist ${rText(ga.p, "frac")} · ${eurText(a - e)} = ${rText(contribA, "auto")} €. Rechne dann den Verlustfall dazu.`;
  const s2 = step("Berechne den Erwartungswert E(G_B) des Gewinns bei Spiel B.", [...intro, text("E(G_B) = ", fieldFor(gb.p, b, eb))],
    `Bei Spiel B bekommst du ${eurText(b)} mit Wahrscheinlichkeit ${rText(gb.p, "frac")}. Welche zwei Gewinne sind möglich?`, `E(G_B) = ${eurText(rVal(eb))}`,
    [wl("Gewinne und Wahrscheinlichkeiten", "Zwei Fälle: Auszahlung oder nicht.", aligned(calcLines("B", gb.p, b, eb).map((l, i) => (i === 0 ? l.replace("=", "&=") : "&" + l))))]);
  const contribB = rMul(gb.p, rDec(b - e));
  s2.hintRetry = `Der erste Fall bringt ${eurText(b - e)} mit Wahrscheinlichkeit ${rText(gb.p, "frac")}; sein Beitrag ist ${rText(gb.p, "frac")} · ${eurText(b - e)} = ${rText(contribB, "auto")} €. Rechne dann den Verlustfall dazu.`;
  const aBetter = rVal(ea) > rVal(eb);
  const s3 = step("Welches Spiel ist auf lange Sicht günstiger für dich?",
    [choiceOpts(rng, [
      { text: "Spiel A", ok: aBetter, msg: "Spiel A hat den kleineren Erwartungswert: Auf lange Sicht ist es ungünstiger." },
      { text: "Spiel B", ok: !aBetter, msg: "Spiel B hat den kleineren Erwartungswert: Auf lange Sicht ist es ungünstiger." },
      { text: "Beide sind gleich günstig.", ok: false, msg: "Die Erwartungswerte sind verschieden." },
    ])],
    `Spiel A zahlt ${eurText(a)}, Spiel B ${eurText(b)} aus. Welches Spiel hat auf lange Sicht den größeren Gewinn?`, `Besser: Spiel ${aBetter ? "A" : "B"}`,
    [wl("Vergleich", "Der größere Erwartungswert ist auf lange Sicht günstiger.", `E(G_A)=${eurTex(rVal(ea))}\;${aBetter ? ">" : "<"}\;${eurTex(rVal(eb))}=E(G_B)`)]);
  const gi = rng() < 0.5 ? 0 : 1;
  const ev = gi === 0 ? ea : eb;
  const gn = gi === 0 ? "A" : "B";
  const x50 = rVal(ev) * 50;
  const falseClaim = rng() < 0.5;
  const opts: MOpt[] = falseClaim
    ? [
      { text: "Ja, bei 50 Spielen ist genau dieser Betrag zu erwarten, und zwar bei jeder Serie von 50 Spielen.", ok: false, msg: "Der Erwartungswert gilt für den Mittelwert auf lange Sicht, nicht für jede einzelne Serie." },
      { text: `Nein, der Betrag schwankt von Serie zu Serie; ${eurText(Math.abs(x50))} ist nur der Wert, um den er sich einpendelt.`, ok: true },
      { text: "Nein, dazu müsste der Erwartungswert des Gewinns 0 € sein; er ist aber nicht 0.", ok: false, msg: "Der Erwartungswert muss dafür nicht 0 € sein; er sagt nur etwas über den Mittelwert aus." },
    ]
    : [
      { text: "Ja, auf lange Sicht pendelt sich der durchschnittliche Gewinn beim Erwartungswert ein.", ok: true },
      { text: "Nein, der durchschnittliche Gewinn pro Spiel ist bei jedem Spiel genau 0 €, egal wie man spielt.", ok: false, msg: "Das wäre nur bei einem fairen Spiel so." },
      { text: "Nein, der durchschnittliche Gewinn ist immer so groß wie der größte mögliche Gewinn.", ok: false, msg: "Der Durchschnitt liegt zwischen dem größten und dem kleinsten Gewinn." },
    ];
  const claim = falseClaim
    ? `„Bei 50 Spielen von Spiel ${gn} ${rVal(ev) < 0 ? "verliere" : "gewinne"} ich genau ${eurText(Math.abs(x50))}.“`
    : `„Wenn ich Spiel ${gn} sehr oft spiele, liegt mein durchschnittlicher Gewinn pro Spiel nahe bei ${eurText(rVal(ev))}.“`;
  const s4 = step("Stimmt diese Aussage?", [text(claim), choiceOpts(rng, opts)],
    `Die Aussage betrifft ${gi === 0 ? "Spiel A" : "Spiel B"} und 50 Spiele. Gilt der Erwartungswert für jede einzelne Serie?`,
    falseClaim ? "Nein: Der Betrag schwankt." : "Ja: Auf lange Sicht stimmt es.",
    [wl("Deutung", falseClaim ? "Der Erwartungswert sagt, wohin sich der Durchschnitt auf lange Sicht entwickelt; eine einzelne Serie von 50 Spielen weicht davon ab." : "Das Gesetz der großen Zahlen: Der durchschnittliche Gewinn nähert sich dem Erwartungswert.")]);
  return { steps: [s1, s2, s3, s4], context: "zwei spiele" };
}
const rIsDecOk = (r: Rat): boolean => { let d = r.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1 && r.d <= 100; };

export const deutenBlock: BlockDef = blk("erwwert-deuten", (level, rng) => (level === 1 ? deutenStufe1(rng) : level === 2 ? deutenStufe2(rng) : deutenStufe3(rng)));

// ===========================================================================
// erwwert-faires-spiel

export const verdict = (s: number, ev: number): number => (Math.abs(s - ev) < 1e-9 ? 1 : s > ev ? 0 : 2);
export const verdictOpts = (s: number, ev: number, unitName = "€"): MOpt[] => {
  const v = verdict(s, ev);
  const fairMsg = `Bei diesem Einsatz ist der Erwartungswert des Gewinns genau 0 ${unitName}: Das Spiel ist fair.`;
  return [
    { text: SIDES[0], ok: v === 0, msg: v === 1 ? fairMsg : "Der Einsatz ist kleiner als der Erwartungswert der Auszahlung: Die Spieler gewinnen im Mittel." },
    { text: SIDES[1], ok: v === 1, msg: `Fair wäre der Einsatz nur, wenn er gleich dem Erwartungswert der Auszahlung wäre; hier ist er ${v === 0 ? "größer" : "kleiner"}.` },
    { text: SIDES[2], ok: v === 2, msg: v === 1 ? fairMsg : "Der Einsatz ist größer als der Erwartungswert der Auszahlung: Die Spieler verlieren im Mittel." },
  ];
};
const fairS1 = (rng: Rng): Draft => {
  const kind = pick(rng, ["würfel", "rad"]);
  let intro: Content[]; let ev: number; let sumPay: number; let nFields: number; let pay0: number;
  if (kind === "würfel") {
    const m = pick(rng, [4, 6, 8, 10, 12]), c = pick(rng, [1, 2]);
    ev = (c * (m + 1)) / 2; sumPay = (c * m * (m + 1)) / 2; nFields = m; pay0 = c;
    intro = [text(`Du wirfst ${m === 6 ? "einen Würfel" : `einen ${m}-seitigen Würfel (Zahlen 1 bis ${m})`} und erhältst ${c === 1 ? "die Augenzahl" : "das Doppelte der Augenzahl"} in Euro ausgezahlt.`)];
  } else {
    const n = pick(rng, [4, 5]);
    const pays = asc(sample(rng, range(0, 9), n));
    ev = pays.reduce((a, b) => a + b, 0) / n; sumPay = pays.reduce((a, b) => a + b, 0); nFields = n; pay0 = pays[0];
    intro = [text(`Ein Glücksrad hat ${n} gleich große Felder mit den Auszahlungen ${joinAnd(pays.map((p) => `${p} €`))}.`), wheelOf(pays.map(() => 1), pays.map((p) => `${p} €`))];
  }
  const s = until(() => ev + pick(rng, [-1, -0.5, 0, 0, 0.5, 1]), (v) => v > 0.4);
  const mean = Math.round(ev);
  const s1 = step("Berechne den Erwartungswert E(A) der Auszahlung A.", [...intro, text("E(A) = ", nf(ev, { money: true, unit: "€", mistakes: [pm(sumPay, "Das ist die Summe aller Auszahlungen.", "Jede Auszahlung tritt nur mit ihrer Wahrscheinlichkeit ein.", "Multipliziere jede Auszahlung mit ihrer Wahrscheinlichkeit und addiere.")] }))],
    `Es gibt ${nFields} gleich große Felder. Welche Wahrscheinlichkeit hat jedes einzelne?`, `E(A) = ${eurText(ev)}`,
    [wl("Erwartungswert der Auszahlung", "Alle Auszahlungen sind gleich wahrscheinlich: Mittelwert aller Auszahlungen.", `E(A)=\\frac{${nTex(sumPay)}\\,\\text{€}}{${nFields}}=${eurTex(ev)}`)]);
  const probField = rat(1, nFields);
  const firstTerm = rMul(rat(pay0), probField);
  s1.hintRetry = `Jedes Feld hat die Wahrscheinlichkeit ${rText(probField, "frac")}; beginne mit ${eurText(pay0)} · ${rText(probField, "frac")} = ${rText(firstTerm, "auto")} €. Addiere dann die übrigen Auszahlungen.`;
  const s2 = step("Wie hoch muss der Einsatz sein, damit das Spiel fair ist?", [...intro, text("Einsatz: ", nf(ev, { money: true, unit: "€", mistakes: [mean !== ev ? pm(mean, "Der Einsatz ist genau E(A), nicht gerundet.", "Bei einem fairen Spiel ist der Einsatz gleich dem Erwartungswert der Auszahlung.", "Verwende den Erwartungswert ohne zu runden.") : pm(sumPay, "Das ist die Summe aller Auszahlungen.", "Der Einsatz ist der Erwartungswert der Auszahlung.", "Verwende E(A) aus der ersten Aufgabe.")] }))],
    `Fair heißt: Der mittlere Gewinn ist 0 €. Welchen Wert muss der Einsatz bei ${nFields} Feldern haben?`, `Einsatz = ${eurText(ev)}`,
    [wl("Fairer Einsatz", "Fair: Der Erwartungswert des Gewinns ist 0, also Einsatz gleich Erwartungswert der Auszahlung.", `\\text{Einsatz}=E(A)=${eurTex(ev)}`)]);
  const s3 = step(`Der Einsatz beträgt ${eurText(s)}. Das Spiel ist …`, [...intro, choiceOpts(rng, verdictOpts(s, ev), false, true)],
    `Der Einsatz beträgt ${eurText(s)}. Ist er größer oder kleiner als der Erwartungswert der Auszahlung?`, SIDES[verdict(s, ev)],
    [wl("Vergleich", "Einsatz gegen Erwartungswert der Auszahlung.", `E(G)=${eurTex(ev)}-${eurTex(s)}=${eurTex(Math.round((ev - s) * 100) / 100)}`)]);
  return { steps: [s1, s2, s3], context: kind };
};

const fairS2 = (rng: Rng): Draft => {
  const Nn = pick(rng, [8, 10]);
  const pack = until(() => ({ w: compose(rng, Nn, 3, 1), a1: pick(rng, range(1, 10).map((v) => v * 20)), a2: pick(rng, range(1, 20).map((v) => v * 10)) }), ({ w, a1, a2 }) => {
    const e = (w[1] * a1 + w[2] * a2) / Nn;
    return Math.max(...w) <= Nn - 2 && a1 !== a2 && Number.isInteger(e) && e > 0 && e !== a1 && e !== a2 && a2 <= 200;
  });
  const { w, a1, a2 } = pack;
  const pays = [0, a1, a2];
  const ev = (w[1] * a1 + w[2] * a2) / Nn;
  const order = shuffle(rng, [0, 1, 2]);
  const wheel = wheelOf(order.map((i) => w[i]), order.map((i) => `${pays[i]} ct`));
  const intro = [text("Bei einem Glücksrad erhältst du die Auszahlung des Feldes, auf dem der Zeiger stehen bleibt (in Cent)."), wheel];
  const meanPay = Math.round((pays[0] + pays[1] + pays[2]) / 3);
  const common = pays[w.indexOf(Math.max(...w))];
  const terms = pays.map((a, i) => `\\frac{${w[i]}}{${Nn}}\\cdot ${a}\\,\\text{ct}`);
  const s1 = step("Berechne den Erwartungswert E(A) der Auszahlung in Cent.", [...intro, text("E(A) = ", nf(ev, { unit: "ct", mistakes: [
    pm(meanPay, "Du hast die drei Auszahlungen nur gemittelt.", "Die Felder sind verschieden groß, also verschieden wahrscheinlich.", "Multipliziere jede Auszahlung mit ihrer Wahrscheinlichkeit."),
  ] }))],
    `Das Rad hat ${Nn} Felder mit verschieden großen Anteilen. Mit welcher Wahrscheinlichkeit kommt die Auszahlung ${a1} ct?`, `E(A) = ${ev} ct`,
    [wl("Erwartungswert", "Jede Auszahlung mit der Wahrscheinlichkeit ihres Feldes.", `E(A)=${terms.join("+")}=${ev}\\,\\text{ct}`)]);
  const term01 = rMul(rat(w[1], Nn), rat(a1));
  s1.hintRetry = `Das Feld mit ${a1} ct hat den Anteil ${w[1]}/${Nn}; sein Beitrag ist ${w[1]}/${Nn} · ${a1} ct = ${rText(term01, "auto")} ct. Rechne dann die übrigen dazu.`;
  const s2 = step("Wie hoch muss der Einsatz sein, damit das Spiel fair ist?", [...intro, text("Einsatz: ", nf(ev, { unit: "ct", mistakes: [
    ...(common !== ev ? [pm(common, "Das ist die häufigste Auszahlung.", "Der Einsatz entspricht dem Erwartungswert der Auszahlung, nicht der häufigsten Auszahlung.", "Verwende E(A).")] : []),
    pm(a2, "Das ist die größte Auszahlung.", "Der Einsatz entspricht dem Erwartungswert der Auszahlung.", "Verwende E(A)."),
  ] }))],
    `Nimm den Erwartungswert E(A) aus der vorigen Aufgabe als Einsatz. Bleibt der mittlere Gewinn dann 0 ct?`, `Einsatz = ${ev} ct`,
    [wl("Fairer Einsatz", "Erwartungswert des Gewinns gleich 0.", `\\text{Einsatz}=E(A)=${ev}\\,\\text{ct}`)]);
  const s = until(() => ev + pick(rng, [-10, -5, 0, 5, 10]), (v) => v > 0);
  const s3 = step(`Der Einsatz beträgt ${s} ct. Das Spiel ist …`, [...intro, choiceOpts(rng, verdictOpts(s, ev, "ct"), false, true)],
    `Der Einsatz beträgt ${s} ct. Liegt er über oder unter dem Erwartungswert der Auszahlung?`, SIDES[verdict(s, ev)],
    [wl("Vergleich", "Einsatz gegen Erwartungswert der Auszahlung.", `E(G)=${ev}\\,\\text{ct}-${s}\\,\\text{ct}=${ev - s}\\,\\text{ct}`)]);
  return { steps: [s1, s2, s3], context: "rad ct" };
};

const dotN = (v: number): string => String(Math.round(v * 10000) / 10000);
const fairS3 = (rng: Rng): Draft => {
  const famA = rng() < 0.5;
  const sides = [SIDES[0], SIDES[1], SIDES[2]];
  if (famA) {
    const sets: [Rat, Rat, Rat][] = [[rat(1, 2), rat(1, 3), rat(1, 6)], [rat(1, 2), rat(1, 4), rat(1, 4)], [rat(3, 5), rat(1, 5), rat(1, 5)], [rat(1, 2), rat(3, 8), rat(1, 8)], [rat(1, 3), rat(1, 3), rat(1, 3)]];
    const pack = until(() => ({ pr: pick(rng, sets), c: pick(rng, [1, 1.5, 2, 2.5, 3, 4]), a: pick(rng, [1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12]) }), ({ pr, c, a }) => {
      const e = rVal(rAdd(rMul(pr[1], rDec(c)), rMul(pr[2], rDec(a))));
      return a > c && Math.abs(e * 20 - Math.round(e * 20)) < 1e-9 && e >= 0.5 && e <= 6;
    });
    const { pr, c, a } = pack;
    const k = rMul(pr[1], rDec(c));
    const e = rVal(rAdd(k, rMul(pr[2], rDec(a))));
    const wheel = wheelOf(pr.map(rVal), ["0 €", eurText(c), "a €"]);
    const probTxt: Inline[] = ["Die Wahrscheinlichkeiten der Felder sind ", rFracText(pr[0]), " (Niete), ", rFracText(pr[1]), " und ", rFracText(pr[2]), ". Der Einsatz beträgt ", eurText(e), ". Das Spiel soll fair sein."];
    const answer = `${rAns(pr[1])}*${dotN(c)}+${rAns(pr[2])}*a=${dotN(e)}`;
    const eq: EquationGap = { gap: "equation", answer, vars: ["a"], fraction: true, form: "model", mistakes: [
      { equation: `${dotN(c)}+a=${dotN(e)}`, message: "Jede Auszahlung wird mit der Wahrscheinlichkeit ihres Feldes multipliziert." },
      { equation: `${rAns(pr[1])}*${dotN(c)}+a=${dotN(e)}`, message: "Auch a gehört nur mit der Wahrscheinlichkeit seines Feldes in die Rechnung." },
      { equation: `${rAns(pr[1])}*${dotN(c)}+${rAns(pr[2])}*a=0`, message: "Der Erwartungswert der Auszahlung soll gleich dem Einsatz sein, nicht 0." },
    ] };
    const s1 = step("Stelle die Bedingung „fair“ als Gleichung für a auf (a in Euro).", [text(`Bei einem Glücksrad gibt es drei Felder: Niete (0 €), ${eurText(c)} und a €.`), wheel, text(...probTxt), text("Gleichung: ", eq)],
      `Der Einsatz beträgt ${eurText(e)}, die Niete 0 €. Welche Auszahlungen gehören mit ihren Wahrscheinlichkeiten in die Gleichung?`, "Gleichung: Summe aus Wahrscheinlichkeit mal Auszahlung = Einsatz.",
      [wl("Erwartungswert", "Jede Auszahlung mit der Wahrscheinlichkeit ihres Feldes.", `E(A)=${rTex(pr[0], "frac")}\\cdot 0\\,\\text{€}+${rTex(pr[1], "frac")}\\cdot ${eurTex(c)}+${rTex(pr[2], "frac")}\\cdot a`),
        wl("Fair", "Fair heißt: Erwartungswert gleich Einsatz.", `${eurTex(rVal(k))}+${rTex(pr[2], "frac")}\\cdot a=${eurTex(e)}`)]);
    s1.hintRetry = `Beginne mit ${rText(pr[1], "frac")} · ${eurText(c)} = ${rText(k, "auto")} €. Setze dann den Beitrag des Feldes mit a an.`;
    const s2 = step("Löse die Gleichung: Wie groß ist a?", [text(`Gleichung: ${rText(pr[1], "frac")} · ${fn2(c)} + ${rText(pr[2], "frac")} · a = ${fn2(e)}`), text("a = ", nf(a, { money: true, unit: "€", mistakes: [pm(c, "Das ist die andere Auszahlung.", "Gesucht ist die Auszahlung des dritten Feldes.", "Löse die Gleichung nach a.")] }))],
      `In der Gleichung steht ${rText(pr[1], "frac")} · ${fn2(c)}. Welchen Term bringst du zuerst auf die andere Seite?`, `a = ${eurText(a)}`,
      [wl("Umformen", "Erst den bekannten Teil auf die andere Seite, dann durch die Wahrscheinlichkeit teilen.", aligned([`${eurTex(rVal(k))}+${rTex(pr[2], "frac")}\\cdot a&=${eurTex(e)}`, `${rTex(pr[2], "frac")}\\cdot a&=${eurTex(Math.round((e - rVal(k)) * 100) / 100)}`, `a&=${eurTex(a)}`]))]);
    const rest = rSub(rDec(e), k);
    s2.hintRetry = `Ziehe zuerst ${rText(k, "auto")} € von ${eurText(e)} ab: Es bleiben ${rText(rest, "auto")} €. Was musst du mit den ${rText(rest, "auto")} € noch tun?`;
    const kind = pick(rng, [0, 1, 2, 3]);
    const d1 = pick(rng, [0.2, 0.5, 1]);
    const e2 = kind === 0 ? e + d1 : kind === 1 ? Math.max(0.1, e - d1) : e; const a2 = kind === 2 ? a + pick(rng, [1, 2]) : kind === 3 ? Math.max(c + 0.5, a - pick(rng, [1, 2])) : a;
    const ev2 = rVal(rAdd(k, rMul(pr[2], rDec(a2)))) - e2;
    const v = Math.abs(ev2) < 1e-9 ? 1 : ev2 > 0 ? 2 : 0;
    const what = kind === 0 ? `Der Veranstalter erhöht den Einsatz auf ${eurText(e2)}.` : kind === 1 ? `Der Veranstalter senkt den Einsatz auf ${eurText(e2)}.` : kind === 2 ? `Die Auszahlung a wird auf ${eurText(a2)} erhöht (Einsatz ${eurText(e)}).` : `Die Auszahlung a wird auf ${eurText(a2)} gesenkt (Einsatz ${eurText(e)}).`;
    const s3 = step(`${what} Das Spiel ist dann …`, [choiceOpts(rng, sides.map((t, i) => ({ text: t, ok: i === v, msg: v === 1 ? "Bei der neuen Einstellung ist der Erwartungswert des Gewinns 0 €." : "Vergleiche die neue Auszahlung mit dem neuen Einsatz." })), false, true)],
      `Vergleiche den neuen Wert ${kind <= 1 ? eurText(e2) : eurText(a2)} mit dem alten. Wird das Spiel dadurch günstiger für dich?`, sides[v], [wl("Vergleich", "Erwartungswert der Auszahlung gegen Einsatz.", `E(G)=${eurTex(Math.round(rVal(rAdd(k, rMul(pr[2], rDec(a2)))) * 100) / 100)}-${eurTex(e2)}=${eurTex(Math.round(ev2 * 100) / 100)}`)]);
    const newPayA = rAdd(k, rMul(pr[2], rDec(a2)));
    s3.hintRetry = `Berechne zuerst den Erwartungswert der neuen Auszahlung: ${rText(k, "auto")} € + ${rText(pr[2], "frac")} · ${eurText(a2)} = ${rText(newPayA, "auto")} €. Vergleiche ihn dann mit dem Einsatz ${eurText(e2)}.`;
    return { steps: [s1, s2, s3], context: "gleichung a" };
  }
  // Familie B: unbekannte Wahrscheinlichkeit p
  const pack = until(() => ({ p: pick(rng, [0.2, 0.25, 0.4, 0.5, 0.6, 0.75, 0.8]), u: pick(rng, [2, 3, 4, 5, 6, 8, 10]), v: pick(rng, [0.5, 1, 1.5]) }), ({ p, u, v }) => {
    const e = v + p * (u - v);
    return u > v + 1 && Math.abs(e * 20 - Math.round(e * 20)) < 1e-9 && e > v && e < u && e >= 0.5;
  });
  const { p, u, v } = pack;
  const e = Math.round((v + p * (u - v)) * 100) / 100;
  const wheel = wheelOf([1, 1], [eurText(u), eurText(v)]);
  const eqAns = `p*${dotN(u)}+(1-p)*${dotN(v)}=${dotN(e)}`;
  const eq: EquationGap = { gap: "equation", answer: eqAns, vars: ["p"], fraction: true, form: "model", mistakes: [
    { equation: `p*${dotN(u)}+${dotN(v)}=${dotN(e)}`, message: `Die Auszahlung ${eurText(v)} tritt nur mit der Wahrscheinlichkeit 1 − p ein.` },
    { equation: `p*${dotN(u)}=${dotN(e)}`, message: "Beide Felder tragen zum Erwartungswert bei." },
  ] };
  const s1 = step("Stelle die Bedingung „fair“ als Gleichung für die Wahrscheinlichkeit p auf.", [text(`Ein Glücksrad hat zwei Felder: Das erste (Auszahlung ${eurText(u)}) hat die Wahrscheinlichkeit p, das zweite (Auszahlung ${eurText(v)}) die Wahrscheinlichkeit 1 − p. Der Einsatz beträgt ${eurText(e)}. Das Spiel soll fair sein. Die Skizze ist nicht maßstäblich.`), wheel, text("Gleichung: ", eq)],
    `Der Einsatz beträgt ${eurText(e)}, die Auszahlungen ${eurText(u)} und ${eurText(v)}. Welche Wahrscheinlichkeiten gehören zu den beiden Feldern?`, "Gleichung: p · Auszahlung 1 + (1 − p) · Auszahlung 2 = Einsatz.",
    [wl("Erwartungswert", "Beide Felder gehören zum Erwartungswert.", `E(A)=p\\cdot ${eurTex(u)}+\\left(1-p\\right)\\cdot ${eurTex(v)}`), wl("Fair", "Erwartungswert gleich Einsatz.", `p\\cdot ${eurTex(u)}+\\left(1-p\\right)\\cdot ${eurTex(v)}=${eurTex(e)}`)]);
  s1.hintRetry = `Das erste Feld trägt p · ${eurText(u)} zum Erwartungswert bei. Setze dann den Beitrag des zweiten Feldes an.`;
  const s2 = step("Löse die Gleichung: Wie groß ist p?", [text(`Gleichung: p · ${fn2(u)} + (1 − p) · ${fn2(v)} = ${fn2(e)}`), text("p = ", nf(p, { mistakes: [pm(rVal(rat(Math.round(e * 100), Math.round(u * 100))), "Du hast das zweite Feld vergessen.", "Auch (1 − p) · Auszahlung trägt zum Erwartungswert bei.", "Multipliziere (1 − p) aus und fasse zusammen.")] }))],
    `In der Gleichung steht (1 − p) · ${fn2(v)}. Wie löst du die Klammer auf?`, `p = ${fn2(p)}`,
    [wl("Ausmultiplizieren", "Die Klammer wird aufgelöst, dann werden die Glieder mit p zusammengefasst.", aligned([`p\\cdot ${eurTex(u)}+\\left(1-p\\right)\\cdot ${eurTex(v)}&=${eurTex(e)}`, `${eurTex(v)}+p\\cdot ${eurTex(Math.round((u - v) * 100) / 100)}&=${eurTex(e)}`, `p&=${nTex(p)}`]))]);
  s2.hintRetry = `Löse zuerst die Klammer auf: ${eurText(v)} − p · ${eurText(v)}. Fasse dann die Glieder mit p zusammen.`;
  const kind = pick(rng, [0, 1, 2, 3]);
  const d = pick(rng, [1, 2]);
  const e2 = kind === 0 ? e + pick(rng, [0.2, 0.5, 1]) : kind === 1 ? Math.max(0.1, e - pick(rng, [0.2, 0.5])) : e;
  const u2 = kind === 2 ? u + d : kind === 3 ? Math.max(e + 0.5, u - d) : u;
  const ev2 = p * u2 + (1 - p) * v - e2;
  const vd = Math.abs(ev2) < 1e-9 ? 1 : ev2 > 0 ? 2 : 0;
  const what = kind === 0 ? `Der Veranstalter erhöht den Einsatz auf ${eurText(e2)}.` : kind === 1 ? `Der Veranstalter senkt den Einsatz auf ${eurText(e2)}.` : kind === 2 ? `Die Auszahlung des ersten Feldes wird auf ${eurText(u2)} erhöht (Einsatz ${eurText(e)}).` : `Die Auszahlung des ersten Feldes wird auf ${eurText(u2)} gesenkt (Einsatz ${eurText(e)}).`;
  const s3 = step(`${what} Das Spiel ist dann …`, [choiceOpts(rng, sides.map((t, i) => ({ text: t, ok: i === vd, msg: vd === 1 ? "Bei der neuen Einstellung ist der Erwartungswert des Gewinns 0 €." : "Vergleiche die neue Auszahlung mit dem neuen Einsatz." })), false, true)],
    `Vergleiche den neuen Wert ${kind <= 1 ? eurText(e2) : eurText(u2)} mit dem alten. Wird das Spiel dadurch günstiger für dich?`, sides[vd], [wl("Vergleich", "Erwartungswert der Auszahlung gegen Einsatz.", `E(G)=${eurTex(Math.round((p * u2 + (1 - p) * v) * 100) / 100)}-${eurTex(e2)}=${eurTex(Math.round(ev2 * 100) / 100)}`)]);
  const newPayB = p * u2 + (1 - p) * v;
  s3.hintRetry = `Der neue Erwartungswert der Auszahlung ist ${rText(rDec(newPayB), "auto")} €. Vergleiche ihn dann mit dem neuen Einsatz ${eurText(e2)}.`;
  return { steps: [s1, s2, s3], context: "gleichung p" };
};
const fn2 = (v: number): string => String(Math.round(v * 100) / 100).replace(".", ",");
const rAns = (r: Rat): string => (r.d === 1 ? String(r.n) : `${r.n}/${r.d}`);
const rFracText = (r: Rat): Inline => ({ frac: { num: r.n, den: r.d } });

export const fairesBlock: BlockDef = blk("erwwert-faires-spiel", (level, rng) => (level === 1 ? fairS1(rng) : level === 2 ? fairS2(rng) : fairS3(rng)));
