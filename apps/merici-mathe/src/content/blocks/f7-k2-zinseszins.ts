// Klasse 7 · Kapitel 2, Abschnitt Streifzug Zinseszins (siehe f7-k2-prozent.ts).

import type { Content, Inline, Level, Mistake, NumberGap, Rng, Step, WorkedLine } from "../types";
import { pick, randInt, sel, shuffle, text } from "./util-k1b";
import { m } from "./util-k7b";
import { NAMES, egap, eur, eur2, mc, mkStep as step, nf, ngap, pc, powCents, roundDiv } from "./util-f7-k2";
import { Draft, draw, isInt, r6, saver } from "./f7-k2-basis";
import { ROUND_RULE } from "./f7-k2-zins";

// ===========================================================================
// Streifzug: Zinseszins
// ===========================================================================

const SUB = "₀₁₂₃₄₅₆₇₈₉";
const sub = (n: number) => String(n).split("").map((d) => SUB[Number(d)]).join("");
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n: number) => String(n).split("").map((d) => SUP[Number(d)]).join("");
/** Zahlen mit Einheiten in TeX umsetzen (Komma, Leerzeichen, Prozentzeichen) */
const tx = (v: string) => v.replace(/,/g, "{,}").replace(/[\u00a0\u202f ]/g, "\\,").replace(/%/g, "\\%");
/** Geld (Cent) als TeX, ganze Euro ohne Nachkommastellen */
const eT = (c: number) => tx(eur(c));
/** eine Rechenzeile in TeX für `calc` */
const T = (v: string) => `$${v}$`;
/** Geld aus Cent, auch mit mehr als zwei Nachkommastellen (exakter Zwischenwert) */
const eurX = (c: number) => (isInt(c) ? eur(Math.round(c)) : nf(c / 100) + " €");
/** Zinsfaktor in Worten herleiten: Kapital ist 100 %, dazu p %, zusammen (100 + p) % */
const qWords = (p: number, q: number) =>
  `Das Kapital ist 100 %, dazu kommen ${pc(p)} Zinsen. Das sind ${nf(100 + p)} Hundertstel, als Dezimalzahl ${nf(q)}. Diese Zahl heißt Zinsfaktor q.`;
const qCalc = (p: number, q: number): string[] => [
  T(`100\\,\\% + ${tx(pc(p))} = ${tx(pc(100 + p))}`),
  T(`q = ${tx(nf(100 + p))} : 100 = ${tx(nf(q))}`),
];
const qCalcPlain = (p: number, q: number): string[] => [`100 % + ${pc(p)} = ${pc(100 + p)}`, `q = ${nf(100 + p)} : 100 = ${nf(q)}`];

// zinseszins-tabelle ----------------------------------------------------------

export function zzTabelle(level: Level, rng: Rng): Draft {
  const sv = saver(rng, pick(rng, NAMES));
  const N = sv.who;
  const years = level === 1 ? 2 : level === 2 ? 3 : 5;
  const pt = level === 1 ? pick(rng, [50, 100]) : level === 2 ? pick(rng, [20, 30, 40]) : pick(rng, [15, 40, 25, 35, 12]);
  const K = level === 1 ? randInt(rng, 5, 50) * 10000 : level === 2 ? randInt(rng, 10, 100) * 10000 : randInt(rng, 20000, 200000);
  let k = K;
  const yearly: { year: number; start: number; interest: number; end: number; simpleInterest: number; cutInterest: number }[] = [];
  let anyRound = false;
  for (let y = 1; y <= years; y++) {
    const exact = (k * pt) / 1000;
    const z = roundDiv(k * pt, 1000); // Zinsen kaufmännisch auf Cent gerundet
    if (z !== exact) anyRound = true;
    yearly.push({ year: y, start: k, interest: z, end: k + z, simpleInterest: roundDiv(K * pt, 1000), cutInterest: Math.floor(exact) });
    k += z;
  }
  const correctValues = new Set(yearly.flatMap(({ interest, end }) => [interest, end]));
  const unusedWrongValue = (answer: number, preferred: number[]): number | undefined => {
    const candidates = [...preferred];
    for (let offset = 1; offset <= 100; offset++) candidates.push(answer + offset, answer - offset);
    return candidates.find((value) => value >= 0 && value !== answer && !correctValues.has(value));
  };
  const makeMistake = (values: Mistake[], answer: number, value: number, message: string, remark = false) => {
    if (value !== answer && !correctValues.has(value) && !values.some((mistake) => mistake.value === value)) values.push({ ...mc(value, message), ...(remark ? { remark: true } : {}) });
  };
  const rows: Inline[][][] = [[["Beginn"], [""], [eur2(K)]]];
  const p = pt / 10;
  const finalCapital = yearly[yearly.length - 1].end;
  const answerText = `Nach ${years} Jahren sind es ${eur(finalCapital)}.`;
  // höchstens 6 Zeilen: Gegeben und gesucht, je Jahr eine Zeile, Antwort (bei 5 Jahren stehen Jahr 1 und 2 in einer Zeile)
  const yearLines: { y: number; text: string; calc: string[] }[] = [];
  const worked: WorkedLine[] = [{
    title: "Gegeben und gesucht",
    text: `Gegeben: $K_{0}$ = ${eur(K)}, p % = ${pc(p)} pro Jahr. Gesucht: Zinsen Z und Kapital am Ende jedes Jahres. Z sind p % vom Kapital zu Jahresbeginn. Die Zinsen kommen zum Kapital und werden im nächsten Jahr mitverzinst, das nennt man Zinseszins.${anyRound ? " Die Zinsen werden auf Cent gerundet. Ist die dritte Stelle nach dem Komma 5 oder größer, rundest du auf." : ""}`,
  }];
  for (const year of yearly) {
    const { year: y, start, interest: z, end, simpleInterest, cutInterest } = year;
    const interestMistakes: Mistake[] = [];
    if (y > 1 && simpleInterest !== z && !interestMistakes.some((mistake) => mistake.value === simpleInterest)) {
      interestMistakes.push(mc(simpleInterest, "Du hast mit dem Kapital vom Anfang gerechnet. Nimm das Kapital zu Beginn dieses Jahres."));
    }
    if (cutInterest !== z) {
      makeMistake(interestMistakes, z, cutInterest, `Das ist abgeschnitten, nicht gerundet. ${ROUND_RULE}`, true);
    } else if (z !== (start * pt) / 1000) {
      makeMistake(interestMistakes, z, cutInterest + 1, "Das ist aufgerundet. Die dritte Stelle nach dem Komma ist kleiner als 5, also rundest du ab.", true);
    }
    if (!interestMistakes.length && z !== (start * pt) / 1000) {
      const nearbyWrongValue = unusedWrongValue(z, [z + 1, z - 1]);
      if (nearbyWrongValue !== undefined) makeMistake(interestMistakes, z, nearbyWrongValue, "Rechne die Zinsen noch einmal vom Kapital zu Jahresbeginn und runde auf Cent.");
    }
    const capitalMistakes: Mistake[] = [];
    const forgottenAddition = unusedWrongValue(end, [z, start, end - 1, end + 1]);
    if (forgottenAddition !== undefined) {
      const message = forgottenAddition === start
        ? "Du hast nur das Kapital zu Jahresbeginn eingetragen. Die Zinsen des Jahres kommen noch dazu."
        : Math.abs(forgottenAddition - end) === 1
          ? "Dein Ergebnis weicht um 1 Cent ab. Addiere Kapital und Zinsen genau auf den Cent."
          : "Addiere das Kapital zu Jahresbeginn und die Zinsen dieses Jahres.";
      makeMistake(capitalMistakes, end, forgottenAddition, message);
    }
    if (cutInterest !== z) {
      makeMistake(capitalMistakes, end, start + cutInterest, `Du hast die Zinsen abgeschnitten. Runde sie erst auf Cent, dann addierst du sie zum Kapital. ${ROUND_RULE}`, true);
    }
    const at = (list: Mistake[]): Mistake[] => list.map((mistake) => ({ ...mistake, row: y }));
    rows.push([[`${y}. Jahr`], [egap(z, at(interestMistakes))], [egap(end, at(capitalMistakes))]]);
    const exact = (start * pt) / 1000;
    const rounded = exact !== z;
    yearLines.push({
      y,
      text: `Das Kapital zu Beginn des Jahres ist ${eur(start)}.`,
      calc: [
        T(`Z = \\frac{${eT(start)} \\cdot ${tx(nf(p))}}{100} = ${tx(eurX(exact))}`),
        ...(rounded ? [T(`Z \\approx ${eT(z)}`)] : []),
        T(`K_{${y}} = ${eT(start)} + ${eT(z)} = ${eT(end)}`),
      ],
    });
  }
  if (years > 4) {
    const [a, b2, ...rest] = yearLines;
    worked.push({
      title: `${a.y}. Jahr und ${b2.y}. Jahr`,
      text: `Das Kapital zu Beginn ist ${eur(yearly[0].start)}. Im ${b2.y}. Jahr rechnest du vom neuen Kapital ${eur(yearly[1].start)}.`,
      calc: [...a.calc, ...b2.calc],
    });
    for (const l of rest) worked.push({ title: `${l.y}. Jahr`, text: l.text, calc: l.calc });
  } else {
    for (const l of yearLines) worked.push({ title: `${l.y}. Jahr`, text: l.text, calc: l.calc });
  }
  worked.push({ title: "Antwort", text: answerText });
  return {
    context: "zinseszins: " + sv.key,
    intro: [text(`${N} legt ${eur2(K)} zu ${pc(pt / 10)} p. a. (pro Jahr) an. Die Zinsen werden am Jahresende gutgeschrieben und im nächsten Jahr mitverzinst.`)],
    steps: [{ ...step(
      `Fülle die Tabelle aus.${anyRound || level === 3 ? " Runde die Zinsen auf Cent." : ""}`,
      [{ t: "table", head: [["Jahr"], ["Zinsen"], ["Kapital am Jahresende"]], rows }],
      `Jedes Jahr rechnest du die Zinsen vom Kapital zu Jahresbeginn. Wie viel sind im 1. Jahr ${pc(p)} von ${eur(K)}?`,
      `Die Zinsen jedes Jahres sind ${pc(p)} vom Kapital zu Jahresbeginn. Addiere sie zum Kapital. Im nächsten Jahr wird dieser neue Betrag verzinst.${anyRound ? " Die Zinsen werden auf Cent gerundet. Ist die dritte Stelle nach dem Komma 5 oder größer, rundest du auf." : ""}`,
      `Im 2. Jahr rechnest du die Zinsen vom neuen Kapital, nicht vom alten.${anyRound ? " Runde nur die Zinsen auf Cent." : ""}`,
    ), worked }],
  };
}

// zinseszins-faktor -----------------------------------------------------------

export function zzFaktor(level: Level, rng: Rng): Draft {
  const sv = saver(rng, pick(rng, NAMES));
  const N = sv.who;
  const pt = pick(rng, level === 1 ? [10, 20, 30, 50, 15, 25, 40] : [10, 15, 20, 25, 30, 35, 40, 18, 12]);
  const n = randInt(rng, level === 1 ? 2 : 3, level === 3 ? 12 : 10);
  const K = level === 1 ? randInt(rng, 2, 100) * 5000 : randInt(rng, 20, 500) * 1000;
  const q = r6(1 + pt / 1000);
  const p = pt / 10;
  const intro = [text(`${N} legt ${eur(K)} für ${n} Jahre zu ${pc(p)} p. a. (pro Jahr) an. Die Zinsen werden mitverzinst.`)];
  const atWorkedRow = (mistake: Mistake, row: number): Mistake => ({ ...mistake, row });
  const given = `Gegeben: $K_{0}$ = ${eur(K)}, p % = ${pc(p)}, n = ${n} Jahre.`;
  const qMist = [
    atWorkedRow(m(p, "Das ist nur der Prozentsatz, noch nicht der Faktor. Das Kapital ist 100 %, dazu kommen die Zinsen."), 1),
    atWorkedRow(m(p / 100, "Das sind nur die Zinsen als Dezimalzahl. Das Kapital selbst (100 %) kommt noch dazu."), 1),
    atWorkedRow(m(r6(1 + p / 10), `Du musst ${nf(100 + p)} durch 100 teilen.`), 1),
  ];
  if (level === 1) {
    const worked: WorkedLine[] = [
      {
        title: "Gegeben und gesucht",
        text: `${given} Gesucht: der Zinsfaktor q und die Jahre im Exponenten.`,
      },
      {
        title: "Zinsfaktor q herleiten",
        text: qWords(p, q),
        calc: qCalcPlain(p, q),
      },
      {
        title: "Jahre im Exponenten",
        text: `Jedes Jahr wird das Kapital mit q multipliziert, bei ${n} Jahren also ${n}-mal. Das schreibst du als Potenz: Die Basis ist q, der Exponent ${n} zählt die Jahre.`,
        calc: [`K${sub(n)} = ${eur(K)} · ${nf(q)}${sup(n)}`],
      },
    ];
    return {
      context: "faktor: " + sv.key,
      intro,
      steps: [{ ...step(
        "Stelle die Formel für das Endkapital auf.",
        [text(`K${sub(n)} = ${eur(K)} · `, { pow: { base: ngap(q, undefined, qMist), exp: gap1(n) } })],
        `Das Kapital ist 100 %, dazu kommen ${pc(p)} Zinsen. Wie viel Prozent sind das zusammen?`,
        `Das Kapital ist 100 %, dazu kommen ${pc(p)}. Zusammen sind das ${pc(100 + p)}, also q = ${nf(q)}. ${nf(q)}${sup(n)} heißt, dass q ${n}-mal als Faktor vorkommt. Der Exponent ${n} ist die Zahl der Jahre.`,
        `Wie wandelst du ${pc(100 + p)} in eine Dezimalzahl um? Wofür steht der Exponent?`,
      ), worked }],
    };
  }
  const Kn = powCents(K, 1000 + pt, 3, n, "round");
  const annualZ = roundDiv(K * pt, 1000);
  const simple = K + n * annualZ;
  if (level === 2) {
    const KnFloor = powCents(K, 1000 + pt, 3, n, "floor");
    const mistakes = [
      atWorkedRow(mc(simple, "Das ist das Endkapital ohne Zinseszins. Mit Zinseszins werden auch die Zinsen verzinst, du brauchst die Potenz."), 2),
      atWorkedRow(mc(Math.round(K * q * n), `Du hast ${eur(K)} · ${nf(q)} · ${n} gerechnet. Der Exponent ${n} heißt, dass ${nf(q)} ${n}-mal als Faktor vorkommt.`), 2),
      atWorkedRow(mc(powCents(K, 1000 + pt, 3, n - 1, "round"), `Der Exponent zählt alle ${n} Jahre. Bei deinem Ergebnis fehlt ein Jahr.`), 2),
      ...(KnFloor !== Kn ? [atWorkedRow(mc(KnFloor, "Das Endkapital wird kaufmännisch gerundet. Ab 5 wird aufgerundet."), 2)] : []),
    ];
    const worked: WorkedLine[] = [
      {
        title: "Gegeben und gesucht",
        text: `${given} Gesucht: das Endkapital $K_{${n}}$.`,
      },
      {
        title: "Zinsfaktor q verstehen",
        text: `Der Zinsfaktor ist gegeben: ${nf(q)} entspricht ${pc(100 + p)}, also 100 % Kapital und ${pc(p)} Zinsen.`,
      },
      {
        title: "Endkapital berechnen",
        text: `Das Kapital wird ${n}-mal mit q multipliziert, das ist die Potenz q hoch ${n}. Gib die ganze Rechnung in den Taschenrechner ein und runde erst am Ende auf Cent. Ab 5 wird aufgerundet.`,
        calc: [
          `K${sub(n)} = ${eur(K)} · ${nf(q)}${sup(n)}`,
          `K${sub(n)} = ${eur(Kn)}`,
        ],
      },
      {
        title: "Antwort",
        text: `Nach ${n} Jahren sind es ${eur(Kn)}.`,
      },
    ];
    return {
      context: "endkapital: " + sv.key,
      intro,
      steps: [{ ...step(
        "Berechne das Endkapital mit dem Zinsfaktor. Runde auf Cent, ab 5 wird aufgerundet.",
        [text(`K${sub(n)} = ${eur(K)} · `, { pow: { base: q, exp: n } }, " = ", egap(Kn, mistakes))],
        `Der Faktor ${nf(q)} gilt für ein Jahr. Was bedeutet der Exponent ${n} für das Kapital?`,
        `Der Zinsfaktor ${nf(q)} (${pc(100 + p)}) wird ${n}-mal angewendet. Das Endkapital ist ${eur(K)} · ${nf(q)}${sup(n)} ≈ ${eur2(Kn)}.`,
        `Gib die Rechnung ${eur(K)} · ${nf(q)}${sup(n)} in einem Zug in den Taschenrechner ein. Runde erst am Ende.`,
      ), worked }],
    };
  }
  const wrongCompoundValue = [
    powCents(K, 1000 + pt, 3, n - 1, "round"),
    Kn - 1,
    Kn + 1,
  ].find((value) => ![simple, Kn, Kn - simple].includes(value));
  const wrongCompoundMessage = wrongCompoundValue === powCents(K, 1000 + pt, 3, n - 1, "round")
    ? `Du hast ein Jahr zu wenig gerechnet. Der Exponent ist ${n}.`
    : "Dein Ergebnis weicht um 1 Cent ab. Runde das Endkapital kaufmännisch, ab 5 wird aufgerundet.";
  const wrongDifference = [simple - K, simple - K + 1, simple - K - 1, Kn - simple + 1]
    .find((value) => value >= 0 && ![simple, Kn, Kn - simple].includes(value));
  const comparisonWorked: WorkedLine[] = [
    {
      title: "Gegeben und gesucht",
      text: `${given} Gesucht: das Endkapital ohne Zinseszins, das Endkapital mit Zinseszins und ihr Unterschied.`,
    },
    {
      title: "Ohne Zinseszins",
      text: "Z ist der Jahreszins. Er bleibt jedes Jahr gleich, weil er immer vom Anfangskapital berechnet wird. Das Endkapital ist das Anfangskapital plus alle ausgezahlten Zinsen.",
      calc: [
        T(`Z = \\frac{K_{0} \\cdot p}{100} = \\frac{${eT(K)} \\cdot ${tx(nf(p))}}{100} = ${eT(annualZ)}`),
        T(`K_{\\text{ohne}} = K_{0} + ${n} \\cdot Z`),
        T(`K_{\\text{ohne}} = ${eT(K)} + ${n} \\cdot ${eT(annualZ)} = ${eT(simple)}`),
      ],
    },
    {
      title: "Mit Zinseszins",
      text: `${qWords(p, q)} Er gilt für jedes der ${n} Jahre.`,
      calc: [
        ...qCalc(p, q),
        T(`K_{\\text{mit}} = ${eT(K)} \\cdot ${tx(nf(q))}^{${n}} \\approx ${eT(Kn)}`),
      ],
    },
    {
      title: "Unterschied",
      text: `Du ziehst das kleinere Endkapital vom größeren ab. Mit Zinseszins hast du nach ${n} Jahren ${eur(Kn - simple)} mehr.`,
      calc: [T(`${eT(Kn)} - ${eT(simple)} = ${eT(Kn - simple)}`)],
    },
  ];
  const comparisonIntro = [
    text(`${N} legt ${eur(K)} für ${n} Jahre zu ${pc(p)} p. a. (pro Jahr) an.`),
    text("Z ist der Jahreszins ohne Zinseszins. Er wird immer vom Anfangskapital berechnet."),
  ];
  const comparisonMistakes = [
    atWorkedRow(mc(K + annualZ, `Das ist das Kapital nach nur einem Jahr. Ohne Zinseszins kommt der Jahreszins in allen ${n} Jahren dazu.`), 1),
  ];
  const differenceMistakes = wrongDifference === undefined ? [] : [atWorkedRow(
    mc(wrongDifference, wrongDifference === simple - K
      ? "Das sind nur die Zinsen ohne Zinseszins. Gesucht ist der Abstand der beiden Endkapitale."
      : "Ziehe das kleinere Endkapital vom größeren ab."),
    3,
  )];
  return {
    context: "vergleich: " + sv.key,
    intro: comparisonIntro,
    steps: [{ ...step(
      "Vergleiche mit und ohne Zinseszins. Runde das Endkapital mit Zinseszins auf Cent, ab 5 wird aufgerundet.",
      [
        text("Ohne Zinseszins, die Zinsen werden jedes Jahr ausgezahlt"),
        text(`$K_{\\text{ohne}} = K_{0} + ${n} \\cdot Z = $`, egap(simple, comparisonMistakes)),
        text("Mit Zinseszins"),
        text(`$K_{\\text{mit}} = $`, egap(Kn, wrongCompoundValue === undefined ? [] : [atWorkedRow(mc(wrongCompoundValue, wrongCompoundMessage), 2)])),
        text("Unterschied"),
        text(`$K_{\\text{mit}} - K_{\\text{ohne}} = $`, egap(Kn - simple, differenceMistakes)),
      ],
      `Wie berechnest du den Jahreszins Z vom Anfangskapital? Welchen Faktor hat ein Jahr bei ${pc(p)}?`,
      "Ohne Zinseszins gilt $K_{0} + n \\cdot Z$. Mit Zinseszins gilt $K_{0} \\cdot q^{n}$. Für den Unterschied ziehst du das kleinere Endkapital vom größeren ab.",
      `Z sind ${pc(p)} von ${eur(K)}. Wie oft kommt Z ohne Zinseszins dazu?`,
    ), worked: comparisonWorked }],
  };
}

const gap1 = (n: number): NumberGap => ngap(n, undefined, [
  { ...m(n - 1, `Zähle die Jahre in der Aufgabe. Der Faktor q kommt für jedes Jahr einmal vor.`), row: 2 },
  { ...m(n + 1, `Zähle die Jahre in der Aufgabe. Der Faktor q kommt für jedes Jahr einmal vor.`), row: 2 },
], 2);

// zinseszins-verdopplung ------------------------------------------------------

export function zzVerdopplung(level: Level, rng: Rng): Draft {
  const pt = pick(rng, level === 1 ? [100, 200] : level === 2 ? [70, 50, 60] : [30, 25, 35]);
  let Nd = 1;
  while (powCents(1000000, 1000 + pt, 3, Nd, "floor") < 2000000) Nd++;
  // Startkapital so, dass die gerundeten Tabellenwerte die Verdopplung eindeutig zeigen
  const K = draw(() => pick(rng, [100, 200, 250, 400, 500, 800, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 10000]) * 100, (k) => (level !== 3 || k !== 10000) && powCents(k, 1000 + pt, 3, Nd - 1, "round") < 2 * k && powCents(k, 1000 + pt, 3, Nd, "round") >= 2 * k);
  const sv = saver(rng, pick(rng, NAMES));
  // Probierfenster zufällig verschoben; die entscheidenden Jahre Nd − 1 und Nd sind immer Lücken
  const count = level === 1 ? 4 : 5;
  const start = Math.max(1, Nd - 1 - randInt(rng, 0, count - 2));
  const yearsShown = Array.from({ length: count }, (_, i) => start + i);
  const others = shuffle(rng, yearsShown.filter((y) => y !== Nd && y !== Nd - 1));
  const gapsAt = new Set([Nd - 1, Nd, ...others.slice(0, level === 1 ? 1 : level === 2 ? 2 : others.length)]);
  const rows: Inline[][][] = yearsShown.map((y) => {
    const v = powCents(K, 1000 + pt, 3, y, "round");
    return [[`${y}`], gapsAt.has(y) ? [{ ...egap(v), tolerance: 0.01 }] : [eur2(v)]];
  });
  const p = pt / 10;
  const q = r6(1 + pt / 1000);
  // Gegebene Zeile (nur Stufe 1 und 2; in Stufe 3 sind alle Zeilen Lücken)
  const gy = yearsShown.find((y) => !gapsAt.has(y));
  const y0 = yearsShown[0];
  const vK = (y: number) => powCents(K, 1000 + pt, 3, y, "round");
  const tabHint = gy !== undefined
    ? `Die Zeile n = ${gy} ist schon ausgefüllt, damit kannst du kontrollieren. Wie rechnest du die anderen Zeilen?`
    : `Die Formel steht in der Aufgabe. In der ersten Zeile setzt du n = ${y0} ein.`;
  const tabRetry = gy !== undefined
    ? `Setze n in ${eur(K)} · ${nf(q)}ⁿ ein. Die vorgegebene Zeile n = ${gy} kannst du zur Kontrolle nutzen.`
    : `Rechne zuerst ${nf(q)} hoch ${y0} mit dem Taschenrechner.`;
  const gapYears = yearsShown.filter((y) => gapsAt.has(y));
  const tableWorked: WorkedLine[] = [
    {
      title: "Gegeben und gesucht",
      text: `Gegeben: $K_{0}$ = ${eur(K)}, p % = ${pc(p)}. Gesucht: das Kapital $K_{n}$ für die Jahre n in der Tabelle. Du probierst verschiedene Jahre aus, deshalb heißt sie Probiertabelle.`,
    },
    {
      title: "Zinsfaktor q herleiten",
      text: qWords(p, q),
      calc: qCalc(p, q),
    },
    {
      title: "Werte berechnen",
      text: `Nach n Jahren ist das Kapital $K_{0}$ mal q hoch n. Du setzt die Jahre ein und rundest jeden Wert auf Cent, ab 5 wird aufgerundet.`,
      calc: gapYears.map((y) => T(`K_{${y}} = ${eT(K)} \\cdot ${tx(nf(q))}^{${y}} \\approx ${tx(eur2(vK(y)))}`)),
    },
  ];
  const v2 = vK(Nd);
  const v1 = vK(Nd - 1);
  const doubleWorked: WorkedLine[] = [
    {
      title: "Doppeltes Kapital",
      text: "Verdoppelt heißt, dass das Kapital mindestens doppelt so groß ist wie am Anfang.",
      calc: [T(`2 \\cdot ${eT(K)} = ${eT(2 * K)}`)],
    },
    {
      title: "Tabelle vergleichen",
      text: `Nach ${Nd - 1} Jahren ist der Wert noch kleiner als ${eur(2 * K)}. Nach ${Nd} Jahren erreicht er ${eur(2 * K)} zum ersten Mal.`,
      calc: [
        T(`${tx(eur2(v1))} < ${eT(2 * K)}`),
        T(`${tx(eur2(v2))} \\ge ${eT(2 * K)}`),
      ],
    },
    {
      title: "Antwort",
      text: `Das Kapital hat sich nach ${Nd} Jahren zum ersten Mal verdoppelt.`,
    },
  ];
  const ohneZZ = Math.ceil(100 / p);
  const steps: Step[] = [
    { ...step(
      "Probiere verschiedene Jahre n aus und fülle die Tabelle aus. Runde auf Cent, ab 5 wird aufgerundet.",
      [text("Kapital nach $n$ Jahren"), text(`$K_{n} = ${eT(K)} \\cdot ${tx(nf(q))}^{n}$`), { t: "table", head: [["Jahre n"], ["Kapital"]], rows } as Content],
      tabHint,
      `Du rechnest ${eur(K)} · ${nf(q)}ⁿ für jedes n aus. Gerundet auf Cent ist das ${gapYears.map((y) => `${eur2(vK(y))} bei n = ${y}`).join(", ")}.`,
      tabRetry,
    ), worked: tableWorked },
    { ...step(
      "Nach wie vielen Jahren hat sich das Kapital zum ersten Mal verdoppelt?",
      [text("nach ", ngap(Nd, "Jahren", [{ ...m(Nd - 1, `Nach ${Nd - 1} Jahren ist es noch weniger als ${eur(2 * K)}.`), row: 1 }, { ...m(ohneZZ, (Number.isInteger(100 / p) ? `Ohne Zinseszins kommen jedes Jahr ${pc(p)} vom Start dazu, bis 100 % also ${ohneZZ} Jahre. Mit Zinseszins geht es schneller.` : `Ohne Zinseszins kommen jedes Jahr ${pc(p)} vom Start dazu. Bis 100 % dauert das ${nf(Math.round((100 / p) * 10) / 10)} Jahre, also volle ${ohneZZ} Jahre. Mit Zinseszins geht es schneller.`)), row: 2 }], 3))],
      `Wie viel Euro sind das Doppelte von ${eur(K)}? Ab welchem n steht in der Tabelle ein Wert, der mindestens so groß ist?`,
      `Nach ${Nd} Jahren sind es ${eur2(v2)}, das sind mindestens ${eur(2 * K)}. Nach ${Nd - 1} Jahren sind es erst ${eur2(v1)}.`,
      `Das Doppelte sind ${eur(2 * K)}. Suche in der Tabelle den ersten Wert, der ${eur(2 * K)} erreicht oder übersteigt.`,
    ), worked: doubleWorked },
  ];
  if (level === 3) {
    const kind = pick(rng, ["frist", "frist", "kapital", "halb", "start"]);
    // Aussage wahr oder falsch: aus den schon gezogenen Werten abgeleitet (kein zusätzlicher Zufallsverbrauch)
    const flip = (Math.round(K / 100) + sv.who.length) % 2 === 1;
    let claim: string;
    let ok: boolean;
    let why: string;
    let limit = 0;
    // Verdopplungszeit bei doppeltem Zinssatz (nur für die Aussage „halbe Zeit“)
    let Nd2 = 1;
    while (powCents(1000000, 1000 + 2 * pt, 3, Nd2, "floor") < 2000000) Nd2++;
    if (kind === "frist") {
      const Tj = Nd + pick(rng, [-3, -2, -1, 1, 2, 3, 5]);
      ok = Nd < Tj;
      limit = Tj;
      claim = `Bei ${pc(p)} verdoppelt sich ein Kapital mit Zinseszins in weniger als ${Tj} Jahren.`;
      why = `Die Verdopplung dauert ${Nd} Jahre. Das ist ${ok ? "weniger" : "nicht weniger"} als ${Tj}.`;
    } else if (kind === "kapital") {
      ok = flip;
      claim = flip ? "Wer mehr Geld anlegt, hat nach der Verdopplung mehr Zinsen." : "Wer mehr Geld anlegt, verdoppelt es schneller.";
      why = flip
        ? "Verdoppelt heißt, dass die Zinsen so groß sind wie das Startkapital. Mehr Startkapital bedeutet also mehr Zinsen."
        : "Jedes Jahr wird mit demselben Faktor multipliziert. Die Verdopplungszeit hängt nur vom Zinssatz ab, nicht vom Startkapital.";
    } else if (kind === "start") {
      ok = !flip;
      claim = `Auch 100 € verdoppeln sich bei ${pc(p)} nach ${flip ? Nd + 2 : Nd} Jahren.`;
      why = flip
        ? `Auch 100 € verdoppeln sich schon nach ${Nd} Jahren. Die Verdopplungszeit hängt nur vom Zinssatz ab, nicht vom Startkapital.`
        : "Die Verdopplungszeit hängt nur vom Zinssatz ab, nicht vom Startkapital.";
    } else {
      ok = !flip;
      claim = flip
        ? `Bei ${pc(2 * p)} verdoppelt sich das Kapital ungefähr in doppelt so langer Zeit wie bei ${pc(p)}.`
        : `Bei ${pc(2 * p)} verdoppelt sich das Kapital ungefähr in der halben Zeit wie bei ${pc(p)}.`;
      why = `Bei ${pc(p)} dauert es ${Nd} Jahre, bei ${pc(2 * p)} dauert es ${Nd2} Jahre. Das ist ungefähr die Hälfte${flip ? ", nicht das Doppelte" : ""}.`;
    }
    const retryClaim = kind === "frist"
      ? `Die Verdopplungszeit bei ${pc(p)} ist ${Nd} Jahre. Vergleiche sie mit der Zahl in der Aussage.`
      : kind === "kapital"
        ? (flip
          ? `Bei ${eur(K)} Startkapital sind es nach der Verdopplung ${eur(2 * K)}. Wie viel davon sind Zinsen?`
          : `Bei ${pc(p)} dauert die Verdopplung ${Nd} Jahre. Würde sich das mit einem anderen Startkapital ändern?`)
        : kind === "start"
          ? `Bei ${pc(p)} dauert die Verdopplung ${Nd} Jahre. Würde sich das bei 100 € statt ${eur(K)} ändern?`
          : `Bei ${pc(p)} dauert die Verdopplung ${Nd} Jahre. Probiere für ${nf(1 + (2 * p) / 100)} hoch n verschiedene n aus, bis das Ergebnis über 2 liegt.`;
    const claimHint = kind === "frist" ? `Wie lange dauert die Verdopplung bei ${pc(p)}? Ist diese Zahl kleiner als die Jahre in der Aussage?`
      : kind === "halb" ? `Wie lange dauert die Verdopplung bei ${pc(p)}? Probiere mit dem Taschenrechner, wie lange sie bei ${pc(2 * p)} dauert.`
        : kind === "kapital" && flip ? "Wie groß sind die Zinsen, wenn sich ein Kapital verdoppelt hat? Vergleiche sie mit dem Startkapital."
          : "Mit welchem Faktor wird das Kapital jedes Jahr multipliziert? Hängt dieser Faktor vom Startkapital ab?";
    const known: WorkedLine = {
      title: "Verdopplungszeit",
      text: `Aus dem vorigen Schritt: Bei ${pc(p)} verdoppeln sich ${eur(K)} nach ${Nd} Jahren.`,
    };
    const dbl = (c0: number): string[] => {
      const row = (n: number) => {
        const v = powCents(c0, 1000 + pt, 3, n, "round");
        return T(`${eT(c0)} \\cdot ${tx(nf(q))}^{${n}} \\approx ${eT(v)} ${v >= 2 * c0 ? "\\ge" : "<"} ${eT(2 * c0)}`);
      };
      return [row(Nd - 1), row(Nd)];
    };
    let claimLines: WorkedLine[];
    let mistakeRow: number;
    if (kind === "frist") {
      claimLines = [
        known,
        { title: "Vergleich", text: `Du vergleichst ${Nd} Jahre mit ${limit} Jahren.`, calc: [T(`${Nd}\\,\\text{Jahre} ${ok ? "<" : "\\ge"} ${limit}\\,\\text{Jahre}`)] },
        { title: "Antwort", text: `Die Verdopplung dauert ${ok ? "weniger" : "nicht weniger"} als ${limit} Jahre. Die Aussage ${ok ? "stimmt" : "stimmt nicht"}.` },
      ];
      mistakeRow = 1;
    } else if (kind === "halb") {
      const a = (Nd2 - 1);
      const f2 = 1 + (2 * p) / 100;
      const fx = (e: number) => (Math.round(f2 ** e * 100) / 100).toFixed(2).replace(".", "{,}");
      const diff = Math.abs(Nd / 2 - Nd2);
      claimLines = [
        known,
        {
          title: `Verdopplungszeit bei ${pc(2 * p)}`,
          text: `Du probierst ${nf(f2)} hoch n aus. Nach ${a} Jahren ist der Wert noch kleiner als 2, nach ${Nd2} Jahren nicht mehr.`,
          calc: [T(`${tx(nf(f2))}^{${a}} \\approx ${fx(a)}`), T(`${tx(nf(f2))}^{${Nd2}} \\approx ${fx(Nd2)}`)],
        },
        {
          title: "Hälfte vergleichen",
          text: diff === 0
            ? `Die Hälfte von ${Nd} Jahren sind genau ${Nd2} Jahre.`
            : `Die Hälfte von ${Nd} Jahren sind ${nf(Nd / 2)} Jahre. Das ist nur ${diff === 0.5 ? "ein halbes Jahr" : diff === 1 ? "1 Jahr" : `${nf(diff)} Jahre`} von ${Nd2} Jahren entfernt.`,
          calc: [T(`${Nd} : 2 = ${tx(nf(Nd / 2))}`)],
        },
        { title: "Antwort", text: `Bei ${pc(2 * p)} dauert es ${Nd2} Jahre, bei ${pc(p)} ${Nd} Jahre. Das ist ungefähr die Hälfte${flip ? ", nicht das Doppelte" : ""}. Die Aussage ${ok ? "stimmt" : "stimmt nicht"}.` },
      ];
      mistakeRow = 2;
    } else if (kind === "kapital" && flip) {
      claimLines = [
        known,
        {
          title: "Zinsen berechnen",
          text: "Wenn sich das Kapital verdoppelt hat, sind die Zinsen so groß wie das Startkapital. Du rechnest mit zwei Startkapitalen.",
          calc: [T(`2 \\cdot ${eT(10000)} - ${eT(10000)} = ${eT(10000)}`), T(`2 \\cdot ${eT(K)} - ${eT(K)} = ${eT(K)}`)],
        },
        { title: "Antwort", text: "Mehr Startkapital bedeutet mehr Zinsen. Die Aussage stimmt." },
      ];
      mistakeRow = 1;
    } else {
      claimLines = [
        known,
        {
          title: "Nachrechnen",
          text: kind === "start"
            ? `Du rechnest mit 100 € statt ${eur(K)}. Der Faktor q ist derselbe. Du prüfst das Jahr davor und das Jahr der Verdopplung.`
            : "Du rechnest mit zwei verschiedenen Startkapitalen. Der Faktor q ist derselbe. Du prüfst jeweils das Jahr davor und das Jahr der Verdopplung.",
          calc: kind === "start" ? dbl(10000) : [...dbl(10000), ...dbl(K)],
        },
        {
          title: "Antwort",
          text: kind === "start"
            ? (ok ? `Auch 100 € verdoppeln sich nach ${Nd} Jahren. Die Aussage stimmt.` : `100 € verdoppeln sich schon nach ${Nd} Jahren, nicht erst nach ${Nd + 2}. Die Aussage stimmt nicht.`)
            : `Jedes Startkapital verdoppelt sich erst nach ${Nd} Jahren. Mehr Geld ist nicht schneller. Die Aussage stimmt nicht.`,
        },
      ];
      mistakeRow = 1;
    }
    const labels = ["stimmt", "stimmt nicht"];
    const f2w = 1 + (2 * p) / 100;
    const claimWrong = kind === "frist" ? `Vergleiche die Verdopplungszeit ${Nd} Jahre mit den ${limit} Jahren in der Aussage.`
      : kind === "kapital" ? (flip ? `Nach der Verdopplung sind die Zinsen so groß wie das Startkapital. Vergleiche 100 € mit ${eur(K)}.` : `Das Startkapital steht nicht im Faktor ${nf(q)}. Rechne mit 100 € nach.`)
        : kind === "start" ? (flip ? `Rechne mit 100 € und ${Nd} Jahren nach. Ist das Kapital dann schon verdoppelt?` : `Der Faktor ${nf(q)} ist bei jedem Startkapital gleich.`)
          : (flip ? `Probiere ${nf(f2w)} hoch n aus. Ist die Zeit länger oder kürzer als bei ${pc(p)}?` : `Probiere ${nf(f2w)} hoch n aus und vergleiche mit der Hälfte von ${Nd} Jahren.`);
    const claimSel = {
      ...sel(labels, ok ? 0 : 1),
      mistakes: [{ option: ok ? 1 : 0, message: claimWrong, row: mistakeRow }],
    };
    steps.push({ ...step(
      "Stimmt die Aussage?",
      [text(`„${claim}“ Die Aussage `, claimSel, ".")],
      claimHint,
      why,
      retryClaim,
    ), worked: claimLines });
  }
  return {
    context: "verdopplung: " + sv.key,
    intro: [text(`${sv.who} legt ${eur(K)} zu ${pc(p)} p. a. (pro Jahr) an. Die Zinsen werden jedes Jahr mitverzinst.`)],
    steps,
  };
}
