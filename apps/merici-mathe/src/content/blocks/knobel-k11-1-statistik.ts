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
  const { lo, med, hi, total, mean, max2 } = retry(() => {
    const lo = randInt(rng, 1, 8);
    const med = lo + randInt(rng, 2, 6);
    const hi = med + randInt(rng, 4, 10);
    // Die Summe ist so knapp, dass die zweitgrößte Zahl den größten Wert nicht erreichen kann
    const minT = free * lo + free * med, maxT = free * lo + (free - 1) * med + hi - 1;
    if (maxT <= minT + 1) return null;
    const t = randInt(rng, minT + 1, maxT);
    const sum = lo + med + hi + t;
    const max2 = t - free * lo - (free - 1) * med;
    return sum % n === 0 ? { lo, med, hi, total: t, mean: sum / n, max2 } : null;
  });
  const range = hi - lo;
  const sum = n * mean;
  const sortSides = (v: number[]) => [...v.slice(0, free).sort((p, q) => p - q), ...v.slice(free).sort((p, q) => p - q)];
  const sol = sortSides(retry(() => spread(rng, free, free, lo, med, hi, total)));
  const leftCond = `x >= ${lo} and x <= ${med}`;
  const rightCond = `x >= ${med} and x <= ${hi}`;
  const sumInfo = { group: "a", total: total + hi, message: `Mit den festen Zahlen ergeben alle ${n} Zahlen noch nicht den Mittelwert ${fmt(mean)}. Rechne die Summe nach.` };
  const mkGap = (v: number, cond: string, msg: string) => whole(v, { width: 2, accept: cond, acceptMessage: msg, sum: sumInfo });
  const row: Inline[] = [fmt(lo), ",  "];
  sol.slice(0, free).forEach((v) => row.push(mkGap(v, leftCond, "Diese Zahl passt nicht: Links vom Median stehen Zahlen zwischen dem kleinsten Wert und dem Median."), ",  "));
  row.push(fmt(med), ",  ");
  sol.slice(free).forEach((v) => row.push(mkGap(v, rightCond, "Diese Zahl passt nicht: Rechts vom Median stehen Zahlen zwischen dem Median und dem größten Wert."), ",  "));
  row.push(whole(hi, { width: 2, accept: `x = ${hi}`, acceptMessage: "Dieser Wert passt nicht zur Spannweite.", sum: sumInfo }));
  const px = (v: number) => Math.round((1 + ((v - lo) / range) * 18) * 100) / 100;
  const strahl: Content = {
    t: "sketch", width: 20, height: 5, keyAs: [],
    alt: `Zahlenstrahl mit dem kleinsten Wert ${fmt(lo)}, dem Median ${fmt(med)} und dem Mittelwert ${fmt(mean)}. Der größte Wert ist noch nicht eingezeichnet.`,
    items: [
      { k: "line", from: [0.3, 2.5], to: [19.7, 2.5], arrow: true },
      { k: "mark", at: [px(lo), 2.5], label: `kleinster ${fmt(lo)}`, place: "n" },
      { k: "mark", at: [px(med), 2.5], label: `Median ${fmt(med)}`, place: "n" },
      { k: "line", from: [px(mean), 1.2], to: [px(mean), 2.3], arrow: true, color: "coral" },
      { k: "text", at: [px(mean), 0.6], text: `Mittelwert ${fmt(mean)}`, color: "coral" },
      { k: "text", at: [18.5, 4], text: "größter ?" },
    ],
  };
  const intro = text(`${n} Kinder haben beim Dosenwerfen Punkte gesammelt, jedes eine natürliche Zahl. Der Mittelwert ist ${fmt(mean)}, der Median ${fmt(med)}, die Spannweite ${fmt(range)}. Das schwächste Kind hat ${fmt(lo)} Punkte.`);
  const exTxt = [lo, ...sol.slice(0, free), med, ...sol.slice(free), hi].map(fmt).join(", ");
  const s1 = S("Wie könnten die Punkte aussehen? Trage eine Möglichkeit ein.",
    [text("Die Zahlen stehen der Größe nach: links vom Median keine größere, rechts keine kleinere."), strahl, text(...row)],
    `Welche Summe müssen alle ${n} Zahlen zusammen haben?`,
    "Zuerst die Summe und den größten Wert bestimmen. Dann den Rest passend verteilen.",
    [wl("Summe und größter Wert", "Die Summe ist der Mittelwert mal die Anzahl. Der größte Wert liegt eine Spannweite über dem kleinsten.", undefined, [`${fmt(mean)} · ${n} = ${fmt(sum)}`, `${fmt(lo)} + ${fmt(range)} = ${fmt(hi)}`]),
      wl("Rest verteilen", "Die festen Zahlen kennst du. Der Rest der Summe verteilt sich auf die freien Felder.", undefined, [`${fmt(sum)} − ${fmt(lo)} − ${fmt(med)} − ${fmt(hi)} = ${fmt(total)}`]),
      wl("Eine Lösung", `Links nur Zahlen von ${fmt(lo)} bis ${fmt(med)}, rechts nur von ${fmt(med)} bis ${fmt(hi)}. Es gibt viele Möglichkeiten.`, undefined, [exTxt])]);
  const s2 = S("Knobelfrage: Wie viele Punkte kann das zweitbeste Kind höchstens haben?",
    [text(`Das beste Kind hat ${fmt(hi)} Punkte. Alle Angaben von oben gelten weiter.`), strahl,
      text("Höchstens ", whole(max2, { width: 3, mistakes: [
        mr(hi, "So viele wie das beste Kind? Rechne nach, ob dann die Summe noch stimmt.", 1),
        mr(total - free * lo - free * med, "Zähle nach, wie viele Kinder rechts vom Median noch mindestens so viel wie der Median haben müssen.", 1),
        mr(total - (2 * free - 1) * lo, "Die Kinder rechts vom Median können nicht so wenig haben wie das schwächste Kind.", 1),
      ] }), " Punkte.")],
    "Wenn ein Kind möglichst viel haben soll, was müssen dann alle anderen haben?",
    "Gib den anderen so wenig wie erlaubt: links den kleinsten Wert, rechts den Median.",
    [wl("Alle anderen klein", "Damit das zweitbeste Kind viel hat, haben alle anderen so wenig wie erlaubt. Links vom Median ist das der kleinste Wert, rechts der Median.", undefined, [`links ${free}-mal ${fmt(lo)}${free > 1 ? `, rechts ${free - 1}-mal ${fmt(med)}` : ""}`]),
      wl("Rest für eins", "Was von der Summe übrig bleibt, gehört dem zweitbesten Kind.", undefined, [`${fmt(total)} − ${free} · ${fmt(lo)}${free > 1 ? ` − ${free - 1} · ${fmt(med)}` : ""} = ${fmt(max2)}`])]);
  return { intro: [intro], steps: [s1, s2] };
}

// ===========================================================================
// knobel-k11-durchschnitt: Wie groß kann der Median sein?

const CONTEXTS = [
  { dat: "dem Taschengeld im Monat", unit: "€", who: "Kinder" },
  { dat: "der Handyzeit am Tag", unit: "min", who: "Kinder" },
  { dat: "der Punktzahl im Quiz", unit: "Punkte", who: "Kinder" },
];

function durchschnitt(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, CONTEXTS);
  const n = pick(rng, [21, 25, 27, 31, 35]); // ungerade: der mittlere Wert ist der Median
  const k = (n + 1) / 2; // so viele Kinder haben mindestens den Median
  const m = randInt(rng, 4, 8) * 5; // Mittelwert
  const sum = n * m;
  const L = level === 1 ? 0 : pick(rng, [5, 10]); // Mindestwert je Kind
  const restL = (n - k) * L;
  const t = Math.floor((sum - restL) / k); // größtmöglicher Median
  const possible = rng() < 0.5;
  const claim = possible ? randInt(rng, m + 2, t - 1) : t + randInt(rng, 1, level === 1 ? 8 : 4);
  const u = ctx.unit;
  const unitIn = (v: number) => `${fmt(v)} ${u}`;
  const minSatz = L === 0 ? "Niemand hat einen negativen Wert." : `Jedes Kind hat mindestens ${unitIn(L)}.`;
  const intro = text(`In einer Gruppe sind ${n} ${ctx.who}. Gefragt wurde nach ${ctx.dat}. ${minSatz} Der Mittelwert ist ${unitIn(m)}.`);
  const guess: Step = S("Vermute zuerst: Wie groß kann der Median sein, verglichen mit dem Mittelwert? Schätze erst, ohne zu rechnen.",
    [{ t: "choice", options: ["höchstens so groß wie der Mittelwert", "ein bisschen größer", "fast doppelt so groß"], answer: [2], free: true }],
    "Stell dir extreme Verteilungen vor: Wer könnte wenig haben, wer viel?",
    "Denke an eine Gruppe, in der einige fast nichts haben.",
    [wl("Vermutung", "Jede Vermutung ist erlaubt. Im nächsten Schritt findest du es heraus.")]);
  const maxMs = [
    mr(m, "Das ist der Mittelwert. Muss der Median wirklich so klein sein?", 1),
    mr(2 * m, `Rechne nach: Wie viele Kinder müssen mindestens so viel wie der Median haben? Nicht genau die Hälfte.`, 0),
    ...(L > 0 ? [mr(Math.floor(sum / k), "Die Kinder unter dem Median haben nicht null. Sie brauchen auch einen Teil der Summe.", 1)] : []),
    mr(Math.ceil((sum - restL) / k), `Dann hätten die oberen Kinder zusammen mehr, als übrig ist. Runde ab.`, 2),
  ];
  const s1 = S("Wie groß kann der Median höchstens sein? Gib die größte ganze Zahl an.",
    [text("Der Median ist höchstens ", whole(t, { unit: u, width: 4, mistakes: maxMs }), " groß.")],
    "Damit der Median groß wird: Was sollten die Kinder unter dem Median haben?",
    "Wie viele Kinder haben mindestens den Median, und wie viel bleibt für sie von der Summe?",
    [wl("Wer zählt oben mit?", `Die Reihe ist sortiert. Das mittlere Kind und alle rechts davon haben mindestens den Median, das sind ${k} Kinder.`, undefined, [`(${n} + 1) : 2 = ${k}`]),
      wl("Die anderen klein halten", `Die ${n - k} Kinder darunter haben so wenig wie erlaubt, der Rest der Summe bleibt für die oberen Kinder.`, undefined, [`${n} · ${fmt(m)} ${u} = ${unitIn(sum)}`, `${unitIn(sum)} − ${n - k} · ${unitIn(L)} = ${unitIn(sum - restL)}`]),
      wl("Gleich verteilen", "Alle oberen Kinder haben mindestens den Median. Gleich verteilt wird er am größten.", undefined, [`${unitIn(sum - restL)} : ${k} ≈ ${fmt(Math.floor(((sum - restL) / k) * 10) / 10)} ${u}, also höchstens ${unitIn(t)}`])]);
  const reason = possible
    ? pickOne(rng, "Ja, denn die oberen Kinder brauchen zusammen nicht mehr, als für sie übrig ist.", [
      ["Nein, denn der Median kann nie so weit über dem Mittelwert der Gruppe liegen.", "Nutze dein Ergebnis von eben: Wie groß kann der Median werden?"],
      ["Nein, denn dann hätten mehr als die Hälfte mehr als den Mittelwert, das geht nicht.", "Das ist erlaubt. Die übrigen Kinder haben dann eben wenig."],
      ["Ja, denn der Median hat mit der Summe aller Werte überhaupt nichts zu tun.", "Die oberen Kinder haben zusammen mindestens Anzahl mal Median. Das ist sehr wohl an die Summe gebunden."],
    ])
    : pickOne(rng, "Nein, denn die oberen Kinder brauchen zusammen mehr, als für sie übrig ist.", [
      ["Nein, denn der Median kann nie größer als der Mittelwert der Gruppe werden.", "Doch, du hast eben gezeigt, dass er größer werden kann. Es gibt nur eine Obergrenze."],
      ["Ja, denn die anderen Kinder können einfach entsprechend weniger bekommen als bisher.", "Irgendwann haben sie nichts mehr abzugeben. Schau auf den kleinsten erlaubten Wert."],
      ["Ja, denn der Median hängt nur von der Mitte ab und gar nicht von der Summe aller Werte.", "Die oberen Kinder haben zusammen mindestens Anzahl mal Median. Das ist an die Summe gebunden."],
    ]);
  const s2 = S(`Ein Kind behauptet: „Der Median ist ${unitIn(claim)}.“ Kann das stimmen?`,
    [reason],
    "Vergleiche die Behauptung mit deiner größtmöglichen Zahl.",
    `Rechne nach, was ${k} Kinder mit je diesem Wert zusammen hätten.`,
    [wl("Vergleich", possible ? `Die Behauptung liegt nicht über dem größtmöglichen Median ${unitIn(t)}. Also kann sie stimmen.` : `Die Behauptung liegt über dem größtmöglichen Median ${unitIn(t)}. Die oberen Kinder bräuchten mehr, als übrig ist.`, undefined, [`${k} · ${unitIn(claim)} = ${unitIn(k * claim)}`, `übrig sind ${unitIn(sum - restL)}`])]);
  const steps = [guess, s1, s2];
  if (level === 3) {
    const M = t - randInt(rng, 2, 6);
    const max = sum - (k - 1) * M - restL;
    steps.push(S(`Der Median sei nun ${unitIn(M)}. Wie viel kann das Kind mit dem höchsten Wert höchstens haben?`,
      [text("Höchstens ", whole(max, { unit: u, width: 5, mistakes: [
        mr(sum - restL - (k - 1) * L, "Die anderen Kinder ab dem Median haben mindestens den Median, nicht den Mindestwert.", 1),
        mr(sum - k * M - restL, "Eins der oberen Kinder ist das gesuchte selbst. Für wie viele andere ziehst du den Median ab?", 1),
      ] }), ".")],
      "Wenn eines viel haben soll, was bekommen dann alle anderen?",
      "Trenne die anderen Kinder: die ab dem Median und die darunter. Was ist jeweils das Kleinste?",
      [wl("Alle anderen klein", "Die anderen Kinder ab dem Median haben genau den Median, die darunter genau den Mindestwert.", undefined, [`${k - 1} · ${unitIn(M)} + ${n - k} · ${unitIn(L)} = ${unitIn((k - 1) * M + restL)}`]),
        wl("Rest für eins", "Der Rest der Summe gehört dem Kind mit dem höchsten Wert.", undefined, [`${unitIn(sum)} − ${unitIn((k - 1) * M + restL)} = ${unitIn(max)}`])]));
  }
  return { intro: [intro], steps };
}

// ===========================================================================
// knobel-k11-gruppen: Wer hat gewonnen?

const GROUP_CTX = [
  { test: "Mathetest", g1: "Fortgeschrittenen", g1n: "Fortgeschrittene", g1d: "Fortgeschrittenen", g2: "Anfänger", a: "Kurs A", b: "Kurs B" },
  { test: "Quiz", g1: "Profis", g1n: "Profis", g1d: "Profis", g2: "Neulinge", a: "Team A", b: "Team B" },
  { test: "Lauftest", g1: "Vereinskinder", g1n: "Vereinskinder", g1d: "Vereinskindern", g2: "Nichtvereinskinder", a: "Klasse A", b: "Klasse B" },
];

/** Balkenbild: Breite = Anzahl, Höhe = Schnitt */
function balken(names: [string, string], rows: [number, number, number, number][], g1: string, g2: string): Content {
  const T = rows[0][0] + rows[0][2];
  const w = 16;
  const items: Extract<Content, { t: "sketch" }>["items"] = [];
  rows.forEach(([n1, s1, , s2], i) => {
    const y = i === 0 ? 8 : 0.5;
    const w1 = (n1 / T) * w;
    items.push({ k: "rect", at: [3, y], w: w1, h: (s1 / 100) * 6, fill: "coral" });
    items.push({ k: "rect", at: [3 + w1, y], w: w - w1, h: (s2 / 100) * 6, fill: true });
    items.push({ k: "text", at: [1.4, y + 1.5], text: names[i], bold: true });
  });
  return { t: "sketch", width: 20, height: 14, keyAs: [], alt: `Balkenbild: Die Breite zeigt die Anzahl, die Höhe den Schnitt. Links ${g1}, rechts ${g2}.`, items };
}

function gruppen(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, GROUP_CTX);
  const ratio: [number, number] = level === 1 ? [1, 9] : level === 2 ? pick(rng, [[1, 9], [1, 4]] as [number, number][]) : pick(rng, [[1, 9], [1, 4], [2, 8], [3, 7]] as [number, number][]);
  const unit = level === 1 ? 10 : level === 2 ? 5 : pick(rng, [4, 6, 8, 12]);
  const sizes = (flip: boolean): [number, number] => (flip ? [ratio[1] * unit, ratio[0] * unit] : [ratio[0] * unit, ratio[1] * unit]);
  // In etwa einem Drittel der Fälle gewinnt Team A auch insgesamt, damit die Vermutung nicht immer dieselbe Antwort hat
  const aWins = rng() < 1 / 3;
  const [nA1, nA2] = sizes(false);
  const T = nA1 + nA2;
  const { a1, a2, b1, b2, nB1, nB2 } = retry(() => {
    const b1 = randInt(rng, 60, 85), b2 = randInt(rng, 20, 45);
    const a1 = b1 + randInt(rng, 2, 5), a2 = b2 + randInt(rng, 2, 5);
    if (!aWins) { const [nB1, nB2] = sizes(true); return { a1, a2, b1, b2, nB1, nB2 }; }
    // B hat mehr Profis als A und liegt trotzdem hinten
    const nB1 = nA1 + randInt(rng, 1, Math.max(1, Math.floor(T / 5)));
    const sumA = nA1 * a1 + nA2 * a2, sumB = nB1 * b1 + (T - nB1) * b2;
    const need = Math.floor((sumB - T * a2) / (a1 - a2)) + 1;
    return sumA - sumB >= T / 4 && need >= 2 ? { a1, a2, b1, b2, nB1, nB2: T - nB1 } : null;
  });
  const sumA = nA1 * a1 + nA2 * a2, sumB = nB1 * b1 + nB2 * b2;
  const totA = sumA / T, totB = sumB / T;
  const plainA = (a1 + a2) / 2, plainB = (b1 + b2) / 2;
  const tbl: Content = tab(["", `Anzahl der ${ctx.g1}`, `Schnitt der ${ctx.g1}`, `Anzahl der ${ctx.g2}`, `Schnitt der ${ctx.g2}`], [
    [ctx.a, fmt(nA1), fmt(a1), fmt(nA2), fmt(a2)],
    [ctx.b, fmt(nB1), fmt(b1), fmt(nB2), fmt(b2)],
  ]);
  const intro = text(`Beim ${ctx.test} treten ${ctx.a} und ${ctx.b} an. Die Tabelle zeigt, wie viele mitmachen und wie viele Punkte sie im Schnitt holen.`);
  const g = (v: number, plain: number) => num(v, { width: 5, signed: false, decimal: true, mistakes: [mr(plain, "Das ist der Mittelwert der beiden Teilgruppenschnitte. Die Teilgruppen sind aber nicht gleich groß. Wie viel Gewicht hat jede?", 0)] });
  const s0 = S("Vermute zuerst: Wer hat insgesamt den höheren Schnitt? Schätze erst, ohne zu rechnen.",
    [tbl, { t: "choice", options: [ctx.a, ctx.b, "beide gleich"], answer: [aWins ? 0 : 1], free: true }],
    "Schau auf beide Teilgruppen: Wer ist dort besser, und wie viele sind es?",
    "Achte nicht nur auf die Schnitte, sondern auch auf die Anzahlen.",
    [wl("Vermutung", "Jede Vermutung ist erlaubt. Jetzt rechnest du nach.")]);
  const s1 = S(`Berechne den Gesamtschnitt von ${ctx.a} und von ${ctx.b}.`,
    [tbl, text(`Der Gesamtschnitt von ${ctx.a} ist `, g(totA, plainA), "."), text(`Der Gesamtschnitt von ${ctx.b} ist `, g(totB, plainB), ".")],
    "Wie viele Punkte haben alle einer Gruppe zusammen? Teile dann durch ihre Anzahl.",
    `Wie viele Punkte haben bei ${ctx.a} die ${ctx.g1} zusammen, wie viele die ${ctx.g2}?`,
    [wl("Gewichtetes Mittel", "Jede Teilgruppe zählt so oft, wie sie Mitglieder hat. Erst alle Punkte zusammenzählen, dann durch die Anzahl aller teilen.", undefined, [`Für ${ctx.a} gilt (${fmt(nA1)} · ${fmt(a1)} + ${fmt(nA2)} · ${fmt(a2)}) : ${fmt(T)} = ${fmt(totA)}`, `Für ${ctx.b} gilt (${fmt(nB1)} · ${fmt(b1)} + ${fmt(nB2)} · ${fmt(b2)}) : ${fmt(T)} = ${fmt(totB)}`]),
      aWins
        ? wl("Vergleich", `${ctx.a} ist in beiden Teilgruppen besser und liegt auch insgesamt vorn, obwohl ${ctx.b} mehr ${ctx.g1n} hat.`)
        : wl("Überraschung", `${ctx.a} ist in beiden Teilgruppen besser und liegt trotzdem hinten. ${ctx.b} hat viel mehr starke ${ctx.g1n}.`)]);
  const bild = balken([ctx.a, ctx.b], [[nA1, a1, nA2, a2], [nB1, b1, nB2, b2]], ctx.g1n, ctx.g2);
  const nMin = Math.floor((sumB - T * a2) / (a1 - a2)) + 1; // Profis bei A, ab denen A vorn liegt
  const rowsA = [wl("Gleichstand suchen", `${ctx.a} braucht zusammen mehr Punkte als ${ctx.b}, denn beide haben ${fmt(T)} Teilnehmende. Mit x ${ctx.g1d} bei ${ctx.a} gilt die Ungleichung.`, undefined, [`x · ${fmt(a1)} + (${fmt(T)} − x) · ${fmt(a2)} > ${fmt(sumB)}`, `x · ${fmt(a1 - a2)} > ${fmt(sumB - T * a2)}`]),
    wl("Ergebnis", `Die kleinste passende ganze Zahl ist ${fmt(nMin)}.`, undefined, [`x ≥ ${fmt(nMin)}`])];
  const head2 = `${ctx.a} darf seine ${fmt(T)} Plätze neu auf ${ctx.g1n} und ${ctx.g2} verteilen. Die Schnitte bleiben. Im Bild zeigt die Breite eines Balkens die Anzahl, die Höhe den Schnitt.`;
  const steps: Step[] = [s0, s1];
  steps.push(S(`Wie viele ${ctx.g1n} braucht ${ctx.a} mindestens, um ${ctx.b} zu schlagen?`,
    [text(head2), bild, text("Mindestens ", whole(nMin, { width: 3, mistakes: [mr(nMin - 1, "Mit dieser Anzahl ist es noch nicht genug. Rechne den Gesamtschnitt nach.", 0), mr(nMin + 1, "Damit liegt das Team vorn. Geht es auch mit weniger?", 1)] }), ` ${ctx.g1n}.`)],
    `Wie viele Punkte hat ${ctx.b} insgesamt? So viele muss ${ctx.a} übertreffen.`,
    level === 1
      ? "Probiere eine Anzahl aus und rechne den Gesamtschnitt. War er zu klein oder reicht auch weniger?"
      : "Nenne die Anzahl x und schreibe die Punkte aller als Term mit x auf.",
    rowsA));
  if (level === 3) {
    const nMax = Math.ceil((sumA - T * b2) / (b1 - b2)) - 1; // Profis bei B, bis zu denen A vorn liegt
    steps.push(S(`Jetzt bleibt ${ctx.a} wie in der Tabelle. Wie viele ${ctx.g1n} darf ${ctx.b} höchstens haben, damit ${ctx.a} vorn liegt?`,
      [text("Höchstens ", whole(nMax, { width: 3, mistakes: [mr(nMax + 1, `Dann liegt ${ctx.a} nicht mehr vorn. Rechne den Gesamtschnitt nach.`, 0)] }), ` ${ctx.g1n}.`)],
      `Wie viele Punkte hat ${ctx.a}? ${ctx.b} muss darunter bleiben.`,
      "Schreibe die Punkte von allen mit der Anzahl x als Term. Sie müssen kleiner sein.",
      [wl("Ungleichung", `${ctx.a} hat ${fmt(sumA)} Punkte. ${ctx.b} darf mit x ${ctx.g1d} nicht so viele erreichen.`, undefined, [`x · ${fmt(b1)} + (${fmt(T)} − x) · ${fmt(b2)} < ${fmt(sumA)}`]),
        wl("Ergebnis", "Die größte passende ganze Zahl ist die Antwort.", undefined, [`x ≤ ${fmt(nMax)}`])]));
  }
  return { intro: [intro], steps };
}

export const knobelK11StatistikBlocks: BlockDef[] = [
  block("knobel-k11-kennwerte", kennwerte),
  block("knobel-k11-durchschnitt", durchschnitt),
  block("knobel-k11-gruppen", gruppen),
];
