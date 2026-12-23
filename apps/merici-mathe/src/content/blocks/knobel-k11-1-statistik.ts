// Klasse 11 · Kapitel 1 · Knobeln und Spielen (fakultativ): Knobelaufgaben zur beschreibenden Statistik.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Nur vorhandene Formate: Zahlenlücken (auch mit accept und sum), Auswahl mit Rückmeldung.

import type { BlockDef, Content, Inline, Level, NumberGap, Rng, Step } from "../types";
import { block, type Draft, fmt, mr, num, pick, pickOne, randInt, retry, S, tab, text, wl } from "./util-knobel-k11";

const whole = (v: number, extra: Partial<NumberGap> = {}): NumberGap => num(v, { signed: false, decimal: false, width: 4, ...extra });

// ===========================================================================
// knobel-k11-kennwerte: Fünf Zahlen, vier Vorgaben

/** n−2 freie Werte, links aus [lo, med], rechts aus [med, hi], Summe total; null, wenn nicht möglich */
function spread(rng: Rng, a: number, b: number, lo: number, med: number, hi: number, total: number): number[] | null {
  const vals = [...Array(a).fill(lo), ...Array(b).fill(med)] as number[];
  const caps = [...Array(a).fill(med), ...Array(b).fill(hi)] as number[];
  let rest = total - vals.reduce((p, q) => p + q, 0);
  if (rest < 0) return null;
  let guard = 0;
  while (rest > 0 && guard++ < 500) {
    const i = randInt(rng, 0, vals.length - 1);
    if (vals[i] < caps[i]) { vals[i]++; rest--; }
  }
  return rest === 0 ? vals : null;
}

function kennwerte(level: Level, rng: Rng): Draft {
  const n = level === 1 ? 5 : level === 2 ? 7 : 9;
  const k = (n - 1) / 2; // Werte links bzw. rechts vom Median
  const free = k - 1; // freie Werte je Seite (kleinster und größter Wert sind festgelegt)
  const { lo, med, hi, total, mean } = retry(() => {
    const lo = randInt(rng, 1, 8);
    const med = lo + randInt(rng, 2, 6);
    const hi = med + randInt(rng, 3, 8);
    const minT = free * lo + free * med, maxT = free * med + free * hi;
    const t = randInt(rng, minT + 2, maxT - 2);
    const sum = lo + med + hi + t;
    return sum % n === 0 ? { lo, med, hi, total: t, mean: sum / n } : null;
  });
  const range = hi - lo;
  const sum = n * mean;
  const sortSides = (v: number[]) => [...v.slice(0, free).sort((p, q) => p - q), ...v.slice(free).sort((p, q) => p - q)];
  const sol = (): number[] => sortSides(retry(() => spread(rng, free, free, lo, med, hi, total)));
  const solutions = level === 3 ? retry(() => {
    const a = sol(), b = sol();
    const key = (x: number[]) => [...x].sort((p, q) => p - q).join(",");
    return key(a) !== key(b) ? [a, b] : null;
  }) : [sol()];
  const guided = level === 1;
  const leftCond = `x >= ${lo} and x <= ${med}`;
  const rightCond = `x >= ${med} and x <= ${hi}`;
  const gaps = (values: number[], name: string): Inline[] => {
    const out: Inline[] = [];
    const sumInfo = { group: name, total: guided ? total : total + hi, ...(level === 3 ? { family: "kennwerte" } : {}), message: `Mit den festen Zahlen ergeben alle ${n} Zahlen noch nicht den Mittelwert ${fmt(mean)}. Rechne die Summe nach.` };
    const mkGap = (v: number, cond: string, msg: string) => whole(v, { width: 2, accept: cond, acceptMessage: msg, sum: sumInfo });
    out.push(fmt(lo), ",  ");
    values.slice(0, free).forEach((v) => out.push(mkGap(v, leftCond, "Diese Zahl passt nicht: Links vom Median stehen Zahlen zwischen dem kleinsten Wert und dem Median."), ",  "));
    out.push(fmt(med), ",  ");
    values.slice(free).forEach((v) => out.push(mkGap(v, rightCond, "Diese Zahl passt nicht: Rechts vom Median stehen Zahlen zwischen dem Median und dem größten Wert."), ",  "));
    if (guided) out.push(fmt(hi));
    else out.push(whole(hi, { width: 2, accept: `x = ${hi}`, acceptMessage: "Dieser Wert passt nicht zur Spannweite.", sum: sumInfo }));
    return out;
  };
  const rows: Content[] = [];
  solutions.forEach((sl, i) => {
    if (solutions.length > 1) rows.push(text(`Lösung ${i + 1}`));
    rows.push(text(...gaps(sl, String.fromCharCode(97 + i))));
  });
  const intro = text(`Gesucht sind ${n} natürliche Zahlen. Der Mittelwert soll ${fmt(mean)} sein, der Median ${fmt(med)} und die Spannweite ${fmt(range)}. Der kleinste Wert ist ${fmt(lo)}.`);
  const exTxt = (x: number[]) => [lo, ...x.slice(0, free), med, ...x.slice(free), hi].map(fmt).join(", ");
  return {
    intro: [intro],
    steps: [
      ...(guided ? [S(`Wie groß ist die Summe aller ${n} Zahlen?`, [text("Die Summe beträgt ", whole(sum, { width: 4, mistakes: [mr(mean, "Das ist der Mittelwert. Er ist die Summe geteilt durch die Anzahl der Zahlen.", 0)] }), ".")],
        `Der Mittelwert ist die Summe geteilt durch die Anzahl. Wie kommst du von ${fmt(mean)} zurück zur Summe?`, `Die Summe geteilt durch ${n} muss ${fmt(mean)} ergeben.`,
        [wl("Summe aus dem Mittelwert", `Mittelwert = Summe : Anzahl. Also ist die Summe der Mittelwert mal die Anzahl.`, undefined, [`${fmt(mean)} · ${n} = ${fmt(sum)}`])]),
      S(`Wie groß ist der größte Wert?`, [text("Der größte Wert ist ", whole(hi, { width: 3, mistakes: [mr(range, "Das ist die Spannweite, also der Abstand zwischen größtem und kleinstem Wert.", 0)] }), ".")],
        `Die Spannweite ist der Abstand zwischen dem größten und dem kleinsten Wert. Der kleinste Wert ist ${fmt(lo)}.`, "Wie weit liegt der größte Wert vom kleinsten Wert entfernt?",
        [wl("Größter Wert", "Spannweite = größter Wert minus kleinster Wert. Also kommt man vom kleinsten Wert um die Spannweite nach oben.", undefined, [`${fmt(lo)} + ${fmt(range)} = ${fmt(hi)}`])])] : []),
      S(solutions.length > 1 ? "Trage die fehlenden Zahlen ein. Finde zwei verschiedene Lösungen." : "Trage die fehlenden Zahlen ein.", [text("Links vom Median soll keine größere Zahl stehen, rechts keine kleinere. Die Reihenfolge innerhalb einer Seite ist egal."), ...rows],
        guided ? `Drei Zahlen stehen fest. Wie viel bleibt von der Summe für die übrigen Zahlen?` : `Welche Summe muss herauskommen, und wie groß ist der größte Wert?`,
        guided ? `Die übrigen Zahlen ergeben zusammen die Gesamtsumme minus die festen Zahlen. Links vom Median ist keine Zahl größer als er.` : `Der größte Wert liegt eine Spannweite über dem kleinsten. Links vom Median ist keine Zahl größer als er.`,
        [...(guided ? [] : [wl("Summe und größter Wert", "Die Summe ist der Mittelwert mal die Anzahl. Der größte Wert liegt eine Spannweite über dem kleinsten.", undefined, [`${fmt(mean)} · ${n} = ${fmt(sum)}`, `${fmt(lo)} + ${fmt(range)} = ${fmt(hi)}`])]), wl("Rest der Summe", "Die festen Zahlen kennst du schon. Der Rest der Summe verteilt sich auf die freien Felder.", undefined, [`${fmt(sum)} − ${fmt(lo)} − ${fmt(med)} − ${fmt(hi)} = ${fmt(total)}`]),
          wl("Anordnung beachten", `Damit der Median bleibt, stehen links nur Zahlen zwischen ${fmt(lo)} und ${fmt(med)}, rechts nur Zahlen zwischen ${fmt(med)} und ${fmt(hi)}.`, undefined, solutions.map((x, i) => `${i === 0 ? "Eine mögliche Lösung ist" : "Eine weitere Lösung ist"} ${exTxt(x)}`))]),
    ],
  };
}

// ===========================================================================
// knobel-k11-durchschnitt: Kann der Median so groß sein?

const CONTEXTS = [
  { dat: "dem Taschengeld im Monat", unit: "€", who: "Kinder" },
  { dat: "der Handyzeit am Tag", unit: "min", who: "Kinder" },
  { dat: "der Punktzahl im Quiz", unit: "Punkte", who: "Kinder" },
];

function durchschnitt(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, CONTEXTS);
  const n = pick(rng, [21, 25, 27, 31, 35]); // ungerade: der mittlere Wert ist der Median
  const k = (n + 1) / 2; // so viele Kinder haben mindestens den Median
  const m = randInt(rng, 3, 8) * 5; // Mittelwert
  const sum = n * m;
  const t = Math.floor(sum / k);
  const possible = rng() < 0.5;
  const med = level === 1
    ? (possible ? randInt(rng, m - 5, t - 4) : t + randInt(rng, 3, 10))
    : level === 2
      ? (possible ? t - randInt(rng, 2, 8) : t + randInt(rng, 2, 6))
      : (possible ? t - randInt(rng, 0, 3) : t + randInt(rng, 1, 3));
  const minSum = k * med;
  const rest = sum - minSum;
  const u = ctx.unit;
  const unitIn = (v: number) => `${fmt(v)} ${u}`;
  const intro = text(`In einer Gruppe sind ${n} ${ctx.who}. Gefragt wurde nach ${ctx.dat}. Niemand hat einen negativen Wert. Der Mittelwert ist ${unitIn(m)}. Ein Kind behauptet: „Der Median ist ${unitIn(med)}.“`);
  const steps: Step[] = [];
  steps.push({ ...S("Kann die Behauptung stimmen? Überlege genau und entscheide dann. Die nächsten Schritte rechnen es nach.",
    [pickOne(rng, possible ? "Ja, die Behauptung kann stimmen." : "Nein, die Behauptung kann nicht stimmen.", [[possible ? "Nein, die Behauptung kann nicht stimmen." : "Ja, die Behauptung kann stimmen.", "Rechne nach: Wie viel haben die Kinder ab dem Median mindestens zusammen? Vergleiche das mit der Summe aller Werte."]], 0, 2)],
    "Überlege, ob ein Median weit über oder weit unter dem Mittelwert liegen darf.", "Probiere es aus: Wie müssten die Werte aussehen, damit es aufgeht?",
    [wl("Prüfidee", "Die Kinder ab dem Median haben mindestens den Median. Brauchen sie zusammen mehr als die Summe aller Werte, kann die Behauptung nicht stimmen. Die nächsten Schritte rechnen das nach.")]),
    keyInstruction: "Kann die Behauptung stimmen? Entscheide zuerst aus dem Bauch. Danach prüfst du es mit einer Rechnung." });
  steps.push(S(`Wie groß ist die Summe aller ${n} Werte?`, [text("Die Summe beträgt ", whole(sum, { unit: u, width: 5, mistakes: [mr(m, "Das ist der Mittelwert. Die Summe ist die Anzahl mal der Mittelwert.", 0)] }), ".")],
    "Der Mittelwert ist die Summe geteilt durch die Anzahl der Werte.", `Wie viele Werte sind es? Verbinde Mittelwert und Anzahl.`,
    [wl("Summe", "Mittelwert = Summe : Anzahl, also Summe = Mittelwert mal Anzahl.", undefined, [`${n} · ${fmt(m)} ${u} = ${unitIn(sum)}`])]));
  const countGap = text("Mindestens ", whole(k, { width: 3, mistakes: [mr((n - 1) / 2, "Das Kind mit dem mittleren Wert hat genau den Median und zählt mit.", 0)] }), " Kinder haben den Wert des Medians oder mehr.");
  if (level >= 2) {
    steps.push(S(`Bei ${n} Werten ist der Median der mittlere Wert der sortierten Reihe. Wie viele Kinder haben mindestens so viel wie der Median?`, [countGap],
      "Sortiere die Werte der Größe nach. Der mittlere Wert ist der Median.", "Der mittlere Wert zählt mit, dazu alle Werte rechts davon.",
      [wl("Obere Hälfte", "Das mittlere Kind hat genau den Median. Dazu kommen alle Kinder, die in der sortierten Reihe rechts davon stehen.", undefined, [`(${n} + 1) : 2 = ${k}`])]));
  }
  const minFrage = (wer: string) => (level >= 2 ? `Diese ${k} Kinder haben jeweils mindestens ${unitIn(med)}. Wie viel haben sie zusammen mindestens?` : `${wer} ${k} Kinder, haben jeweils mindestens ${unitIn(med)}. Wie viel haben sie zusammen mindestens?`);
  steps.push({ ...S(minFrage("Das mittlere Kind und alle darüber, zusammen"),
    [text("Sie haben zusammen mindestens ", whole(minSum, { unit: u, width: 5, mistakes: [mr(sum, "Das ist die Summe aller Kinder. Hier geht es nur um die oberen Kinder.", 0)] }), ".")],
    `Wie wenig kann jedes dieser ${k} Kinder haben? Was folgt daraus für die Summe?`, `Wie viele Kinder sind es, und wie viel hat jedes mindestens?`,
    [wl("Mindestsumme", "Jedes dieser Kinder hat mindestens den Wert des Medians. Zusammen haben sie also mindestens Anzahl mal Median.", undefined, [`${k} · ${unitIn(med)} = ${unitIn(minSum)}`])]),
    keyInstruction: minFrage("Die mittleren Kinder und alle darüber, das sind") });
  const restGap = num(rest, { unit: u, width: 5, signed: true, decimal: false, mistakes: [mr(-rest, "Prüfe das Vorzeichen. Von der Gesamtsumme zieht man die Mindestsumme ab.", 0)] });
  steps.push(S("Wie viel bleibt dann für die übrigen Kinder übrig?", [{ ...text("Der Rest beträgt ", restGap, "."), keyAs: [text("Es bleiben ", restGap, " übrig.")] }],
    "Von der Gesamtsumme aller Kinder geht die Mindestsumme der oberen Kinder ab.", "Ist das Ergebnis negativ, reicht die Summe nicht aus.",
    [wl("Rest", "Was die oberen Kinder mindestens brauchen, fehlt für die übrigen. Ist der Rest negativ, reicht die Gesamtsumme nicht.", undefined, [`${unitIn(sum)} − ${unitIn(minSum)} = ${unitIn(rest)}`])]));
  const reason = possible
    ? pickOne(rng, "Die Kinder ab dem Median brauchen zusammen weniger als alle haben.", [
      level === 1 && med > m
        ? ["Ein Median darf beliebig weit über dem Mittelwert liegen, also muss man nicht rechnen.", "Beliebig weit geht nicht, weil die Summe begrenzt ist. Schau auf den Rest."]
        : ["Der Median liegt unter dem Mittelwert, also muss man nicht rechnen.", "Ohne Rechnung weiß man es nicht. Schau auf den Rest."],
      ["Der Mittelwert liegt immer in der Mitte, also gilt das auch für den Median.", "Der Mittelwert ist nicht der mittlere Wert. Schau auf den Rest."],
      ["Die Hälfte der Kinder hat weniger als den Median, das reicht als Grund.", "Das sagt nichts über die Summe. Schau auf den Rest."],
    ], 0)
    : pickOne(rng, "Schon die Kinder ab dem Median brauchen mehr, als alle zusammen haben.", [
      ["Ein Median über dem Mittelwert ist nie möglich, das ist eine Regel.", "Das ist keine Regel. Es kommt auf die Zahlen an. Schau auf den Rest."],
      ["Der Mittelwert ist das Mittel aus kleinstem und größtem Wert.", "Der Mittelwert ist die Summe geteilt durch die Anzahl. Schau auf den Rest."],
      ["Der Median muss genau in der Mitte zwischen kleinstem und größtem Wert liegen.", "Der Median ist der mittlere Wert der sortierten Reihe. Schau auf den Rest."],
    ], 0);
  steps.push(S("Welche Begründung stimmt?", [reason], "Schau auf das Vorzeichen des Rests.", "Was bedeutet das Vorzeichen für die Kinder ab dem Median?",
    [wl("Entscheidung", possible ? "Der Rest ist nicht negativ. Es bleibt genug für die übrigen Kinder, die Behauptung ist möglich." : "Der Rest ist negativ. Selbst wenn die übrigen Kinder nichts haben, reicht die Gesamtsumme nicht. Die Behauptung ist unmöglich.")]));
  if (level === 3) {
    steps.push(S(`Wie groß darf der Median höchstens sein, damit die Behauptung noch möglich ist? Gib die größte ganze Zahl an, die noch möglich ist.`, [text(`Der Median darf höchstens `, whole(t, { unit: u, width: 4, mistakes: [mr(m, "Das ist der Mittelwert. Der Median darf größer sein, weil die Kinder darunter wenig haben können.", 0), mr(2 * m, `Rechne mit ${k} Kindern, nicht mit der Hälfte aller Kinder.`, 0), ...[Math.ceil(sum / k)].filter((v) => v !== t && v !== m && v !== 2 * m).map((v) => mr(v, `Das ist aufgerundet. Dann hätten die ${k} Kinder zusammen mehr, als alle Kinder zusammen haben.`, 0))] }), " groß sein.")],
      `Die ${k} Kinder ab dem Median dürfen zusammen höchstens die Gesamtsumme haben. Wie groß ist dann jeder Wert höchstens?`, "Wie viele Kinder müssen mindestens so viel wie der Median haben, und was ist dann die Obergrenze für jeden Wert?",
      [wl("Größtmöglicher Median", "Alle Kinder ab dem Median haben mindestens den Median. Ihre Summe darf nicht über der Gesamtsumme liegen.", undefined, [`${unitIn(sum)} : ${k} ≈ ${fmt(Math.floor((sum / k) * 10) / 10)} ${u}, also höchstens ${unitIn(t)}`])]));
  }
  return { intro: [intro], steps };
}

// ===========================================================================
// knobel-k11-gruppen: Besser in jeder Teilgruppe, schlechter insgesamt

const GROUP_CTX = [
  { test: "Mathetest", g1: "Fortgeschrittenen", g1n: "Fortgeschrittene", g1d: "Fortgeschrittenen", g2: "Anfänger", a: "Kurs A", b: "Kurs B" },
  { test: "Quiz", g1: "Profis", g1n: "Profis", g1d: "Profis", g2: "Neulinge", a: "Team A", b: "Team B" },
  { test: "Lauftest", g1: "Vereinskinder", g1n: "Vereinskinder", g1d: "Vereinskindern", g2: "Nichtvereinskinder", a: "Klasse A", b: "Klasse B" },
];

function gruppen(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, GROUP_CTX);
  const ratio: [number, number] = level === 1 ? [1, 9] : level === 2 ? pick(rng, [[1, 9], [1, 4]] as [number, number][]) : pick(rng, [[1, 9], [1, 4], [2, 8], [3, 7]] as [number, number][]);
  const unit = level === 1 ? 10 : level === 2 ? 5 : pick(rng, [4, 6, 8, 12]);
  const sizes = (flip: boolean): [number, number] => (flip ? [ratio[1] * unit, ratio[0] * unit] : [ratio[0] * unit, ratio[1] * unit]);
  const { a1, a2, b1, b2 } = retry(() => {
    const b1 = randInt(rng, 60, 85), b2 = randInt(rng, 20, 45);
    const a1 = b1 + randInt(rng, 2, 5), a2 = b2 + randInt(rng, 2, 5);
    return { a1, a2, b1, b2 };
  });
  const [nA1, nA2] = sizes(false), [nB1, nB2] = sizes(true);
  const T = nA1 + nA2;
  const sumA = nA1 * a1 + nA2 * a2, sumB = nB1 * b1 + nB2 * b2;
  const totA = sumA / T, totB = sumB / T;
  const plainA = (a1 + a2) / 2, plainB = (b1 + b2) / 2;
  const tbl: Content = tab(["", `Anzahl der ${ctx.g1}`, `Schnitt der ${ctx.g1}`, `Anzahl der ${ctx.g2}`, `Schnitt der ${ctx.g2}`], [
    [ctx.a, fmt(nA1), fmt(a1), fmt(nA2), fmt(a2)],
    [ctx.b, fmt(nB1), fmt(b1), fmt(nB2), fmt(b2)],
  ]);
  const intro = text(`Beim ${ctx.test} treten ${ctx.a} und ${ctx.b} an. In beiden Teilgruppen (${ctx.g1n} und ${ctx.g2}) ist ${ctx.a} im Schnitt besser als ${ctx.b}.`);
  const g = (v: number, plain: number) => num(v, { width: 5, signed: false, decimal: true, mistakes: [mr(plain, "Das ist der Mittelwert der beiden Teilgruppenschnitte. Die Teilgruppen sind aber nicht gleich groß. Wie viel Gewicht hat jede?", 0)] });
  const steps: Step[] = [
    S(`Berechne den Gesamtschnitt von ${ctx.a} und von ${ctx.b} über alle Teilnehmenden.`, [tbl, text(`Der Gesamtschnitt von ${ctx.a} ist `, g(totA, plainA), "."), text(`Der Gesamtschnitt von ${ctx.b} ist `, g(totB, plainB), ".")],
      `Wie viele Punkte haben alle Teilnehmenden einer Gruppe zusammen? Teile dann durch ihre Anzahl.`,
      `Wie viele Punkte haben bei ${ctx.a} die ${ctx.g1} zusammen, wie viele die ${ctx.g2}?`,
      [wl("Gewichtetes Mittel", "Jede Teilgruppe zählt so oft, wie sie Mitglieder hat. Erst alle Punkte zusammenzählen, dann durch die Anzahl aller teilen.", undefined, [`Für ${ctx.a} gilt (${fmt(nA1)} · ${fmt(a1)} + ${fmt(nA2)} · ${fmt(a2)}) : ${fmt(T)} = ${fmt(totA)}`, `Für ${ctx.b} gilt (${fmt(nB1)} · ${fmt(b1)} + ${fmt(nB2)} · ${fmt(b2)}) : ${fmt(T)} = ${fmt(totB)}`])]),
  ];
  if (level >= 2) {
    steps.push(S(`Wie groß wäre der Gesamtschnitt, wenn man nur die beiden Teilgruppenschnitte mittelt?`, [text(`Für ${ctx.a} ergibt das `, num(plainA, { width: 5, signed: false, decimal: true }), "."), text(`Für ${ctx.b} ergibt das `, num(plainB, { width: 5, signed: false, decimal: true }), ".")],
      "Zwei Zahlen mittelt man, indem man sie addiert und durch 2 teilt.", "Hier zählt jede Teilgruppe gleich viel, egal wie viele Teilnehmende sie hat.",
      [wl("Einfaches Mittel", `Ohne Gewichte zählt jede Teilgruppe gleich. Dann läge ${ctx.a} vor ${ctx.b}.`, undefined, [`Für ${ctx.a} gilt (${fmt(a1)} + ${fmt(a2)}) : 2 = ${fmt(plainA)}`, `Für ${ctx.b} gilt (${fmt(b1)} + ${fmt(b2)}) : 2 = ${fmt(plainB)}`])]));
  }
  if (level === 3) {
    // Knobeln: Wie viele ${g1} muss ${b} haben, damit ${b} insgesamt vorn liegt? Viele Lösungen.
    const K = T * (b1 - b2), R = T * sumA - T * T * b2;
    const nMin = Math.floor(R / K) + 1;
    steps.push(S(`${ctx.b} hat insgesamt ${fmt(T)} Teilnehmende. Wie viele ${ctx.g1n} muss ${ctx.b} mindestens haben, damit der Gesamtschnitt von ${ctx.b} über dem von ${ctx.a} liegt?`,
      [text(`Der Schnitt der ${ctx.g1} bei ${ctx.b} bleibt ${fmt(b1)}, der der ${ctx.g2} ${fmt(b2)}.`), text(`${ctx.b} braucht mindestens `, whole(nMin, { width: 3, mistakes: [mr(nMin - 1, `Mit dieser Anzahl liegt ${ctx.b} noch nicht vorn. Rechne den Gesamtschnitt nach.`, 0)] }), ` ${ctx.g1n}.`)],
      `Wie hoch ist der Gesamtschnitt von ${ctx.b}, wenn es x ${ctx.g1n} sind? Probiere Anzahlen und rechne nach.`, "Je mehr Teilnehmende zur stärkeren Teilgruppe gehören, desto höher liegt der Gesamtschnitt.",
      [wl("Ungleichung", `Die ${fmt(T)} Teilnehmenden sind bei beiden gleich viele. Darum liegt ${ctx.b} vorn, wenn alle Punkte zusammen mehr als ${fmt(sumA)} sind, so viele hat ${ctx.a}. Dabei ist x die Anzahl der ${ctx.g1} bei ${ctx.b}.`, undefined, [`x · ${fmt(b1)} + (${fmt(T)} − x) · ${fmt(b2)} > ${fmt(sumA)}`, `x · ${fmt(b1 - b2)} > ${fmt(sumA - T * b2)}`, `x > ${fmt(sumA - T * b2)} : ${fmt(b1 - b2)}, die kleinste passende ganze Zahl ist ${fmt(nMin)}`]),
        wl("Probe", `Der Gesamtschnitt von ${ctx.a} ist ${fmt(totA)}.`, undefined, [`Bei ${fmt(nMin - 1)} ${ctx.g1d} liegt ${ctx.b} noch nicht vorn: (${fmt(nMin - 1)} · ${fmt(b1)} + ${fmt(T - nMin + 1)} · ${fmt(b2)}) : ${fmt(T)} ≈ ${fmt(Math.round((((nMin - 1) * b1 + (T - nMin + 1) * b2) / T) * 10) / 10)}`, `Bei ${fmt(nMin)} ${ctx.g1d} liegt ${ctx.b} vorn: (${fmt(nMin)} · ${fmt(b1)} + ${fmt(T - nMin)} · ${fmt(b2)}) : ${fmt(T)} ≈ ${fmt(Math.round(((nMin * b1 + (T - nMin) * b2) / T) * 10) / 10)}`])]));
  }
  const right = `Bei ${ctx.b} ist die starke Teilgruppe viel größer und zieht den Schnitt hoch.`;
  steps.push(S(`${ctx.a} ist in beiden Teilgruppen besser, aber insgesamt schlechter. Wie kann das sein?`,
    [pickOne(rng, right, [
      [`${ctx.a} hat insgesamt mehr Teilnehmende als ${ctx.b}, deshalb sinkt sein Schnitt.`, "Beide haben gleich viele Teilnehmende insgesamt. Schau auf die Tabelle."],
      ["Der Gesamtschnitt ist immer der Mittelwert der beiden Teilgruppenschnitte.", "Das gilt nur, wenn beide Teilgruppen gleich groß sind. Prüfe die Anzahlen in der Tabelle."],
      ["Bei der Rechnung ist ein Fehler passiert, denn das geht nicht.", "Es ist kein Rechenfehler. Schau, wie viele Teilnehmende in den Teilgruppen sind."],
    ], 0)],
    "Vergleiche die Größen der Teilgruppen in der Tabelle.", "Welche Teilgruppe hat den höheren Schnitt, und bei wem ist sie größer?",
    [wl("Warum das geht", `Die Teilgruppe mit dem hohen Schnitt ist bei ${ctx.b} viel größer. Sie zieht den Gesamtschnitt von ${ctx.b} nach oben, bei ${ctx.a} ist sie klein.`)]));
  return { intro: [intro], steps };
}

export const knobelK11StatistikBlocks: BlockDef[] = [
  block("knobel-k11-kennwerte", kennwerte),
  block("knobel-k11-durchschnitt", durchschnitt),
  block("knobel-k11-gruppen", gruppen),
];
