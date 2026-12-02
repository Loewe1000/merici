// Klasse 7 · Kapitel 2: zwei Übungen für den Weg vom Prozentsatz zum Faktor (siehe f7-k2-prozent.ts).
// pgrund-darstellungen (2.1 Grundbegriffe): Prozent, Bruch mit Nenner 100 und Dezimalzahl, auch über 100 % und mit Komma.
// pveraend-faktor (Streifzug Prozentuale Veränderungen): um p % mehr/weniger → auf … % → Faktor; Rechnungen für den neuen Wert erkennen.
// Anker aus dem Unterricht (Zinseszins-Folien 7c): Streifen 100 % + 3 % = 103 %, „103 ct = 1,03 €“, 103 % von 600 € = 600 · 103 : 100 = 600 · 1,03.

import type { Content, Inline, Level, Mistake, Rng, WorkedLine } from "../types";
import { pick, shuffle, text } from "./util-k1b";
import { fr } from "./util-k7b";
import { mkStep as step, nf, ngap, pc, pgap } from "./util-f7-k2";
import { Draft, draw, isInt, matchM, r6 } from "./f7-k2-basis";

/** Fehlerhinweise ohne Dubletten und ohne den richtigen Wert */
function clean(answer: number, list: [number, string][], row: number): Mistake[] {
  const seen = new Set<number>([r6(answer)]);
  const out: Mistake[] = [];
  for (const [v, message] of list) {
    const value = r6(v);
    if (seen.has(value) || !Number.isFinite(value)) continue;
    seen.add(value);
    out.push({ value, message, row });
  }
  return out;
}

const dec = (p: number) => r6(p / 100);

// Lücken für Prozentsatz, Zähler (Nenner 100) und Dezimalzahl --------------------------------------------------------

const decGap = (p: number, row: number) => ngap(dec(p), undefined, clean(dec(p), [
  [p, "Teile noch durch 100. Prozent heißt Hundertstel."],
  [p / 10, "Das Komma rückt zwei Stellen nach links, nicht nur eine."],
  [p / 1000, "Das Komma rückt zwei Stellen nach links, nicht drei."],
  ...(p > 100 && p < 110 && isInt(p) ? [[1 + (p - 100) / 10, `Das wären ${100 + (p - 100) * 10} %. Bei ${pc(p)} sind es nur ${nf(p - 100)} Hundertstel mehr als 1.`] as [number, string]] : []),
], row));

const pctGap = (p: number, row: number) => pgap(p, clean(p, [
  [dec(p), "Rechne noch mal 100. Das Komma rückt zwei Stellen nach rechts."],
  [p / 10, "Das Komma rückt zwei Stellen nach rechts, nicht nur eine."],
  [p * 10, "Das Komma rückt zwei Stellen nach rechts, nicht drei."],
], row));

const numGap = (p: number, row: number) => ngap(p, undefined, clean(p, [
  [dec(p), "Im Zähler steht, wie viele Hundertstel es sind."],
  [p / 10, "Zähle die Hundertstel. Das Komma rückt zwei Stellen, nicht nur eine."],
  [p * 10, "Zähle die Hundertstel. Das Komma rückt zwei Stellen, nicht drei."],
], row), 4);

/** Lösungszeile zu einer Tabellenzeile: Prozent heißt Hundertstel, geteilt durch 100 */
function rowLine(p: number, given: number, i: number, withFrac: boolean): WorkedLine {
  const d = nf(dec(p));
  const title = `Tabellenzeile ${i + 1}`;
  const money = isInt(p) ? ` Das ist wie bei Geld: ${nf(p)} ct = ${(p / 100).toFixed(2).replace(".", ",")} €.` : "";
  const bar = withFrac ? " Der Bruchstrich heißt „geteilt“." : "";
  if (given === 2) return { title, text: `${d} sind ${nf(p)} Hundertstel${withFrac ? `, also ${nf(p)}/100` : ""}. Mal 100 ergibt den Prozentsatz.${money}`, calc: [`${d} · 100 = ${nf(p)}`, `also ${pc(p)}`] };
  return { title, text: `${pc(p)} heißt ${nf(p)} Hundertstel.${bar}${money}`, calc: [`${pc(p)} = ${nf(p)} : 100`, `${nf(p)} : 100 = ${d}`] };
}

// pgrund-darstellungen ------------------------------------------------------------------------------------------------

const L1_POOL = [2, 3, 4, 5, 6, 7, 8, 9, 12, 15, 25, 35, 45, 60, 70, 80, 90];
const L2_POOL = [2, 3, 4, 6, 7, 8, 9, 12, 15, 18, 24, 35, 45, 48, 60, 70, 80, 90];
const L3_OVER = [102, 104, 105, 106, 107, 108, 112, 115, 120, 125, 150];
const L3_KOMMA = [0.5, 0.8, 1.5, 2.5, 3.5, 4.5, 1.2];
const L3_OVER_KOMMA = [100.5, 101.5, 102.5, 103.5, 104.5, 101.2];

export function darstellungen(level: Level, rng: Rng): Draft {
  // Schritt 1 (Stufe 1 und 3): Zuordnen mit verwechselbaren Werten
  let matchStep = null as ReturnType<typeof step> | null;
  let taken: number[] = [];
  if (level === 1 || level === 3) {
    let percents: number[];
    if (level === 1) {
      const [a, b] = draw(() => [pick(rng, [2, 3, 4, 5, 6, 7, 8, 9]), pick(rng, [2, 3, 4, 5, 6, 7, 8, 9])], ([x, y]) => x !== y);
      percents = [a, a * 10, b, b * 10];
    } else {
      const n = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9]);
      percents = [100 + 10 * n, 100 + n, 10 + n, r6(1 + n / 10)];
    }
    taken = percents;
    const left = shuffle(rng, percents);
    const right = shuffle(rng, percents);
    const why = (j: number) => {
      const p = right[j];
      return p > 100
        ? `${pc(p)} ist mehr als 100 %, also mehr als 1. Teile durch 100: Das Komma rückt zwei Stellen nach links.`
        : `${pc(p)} heißt ${nf(p)} Hundertstel. Teile durch 100: Das Komma rückt zwei Stellen nach links.`;
    };
    const content: Content = matchM(left.map(pc), right.map((p) => nf(dec(p))), left.map((p) => right.indexOf(p)), why, () => 1);
    const worked: WorkedLine[] = [
      { title: "Prozent heißt Hundertstel", text: "Teile den Prozentsatz durch 100. Dabei rückt das Komma zwei Stellen nach links." },
      { title: "Zuordnung", text: level === 1 ? "Ein Prozentsatz mit einer Ziffer hat eine Null nach dem Komma, ein Zehnerprozentsatz nicht." : "Über 100 % ist die Dezimalzahl größer als 1. Achte auf die Nullen.", calc: percents.map((p) => `${pc(p)} = ${nf(p)} : 100 = ${nf(dec(p))}`) },
    ];
    const ex = percents[1];
    matchStep = { ...step(
      "Ordne jedem Prozentsatz die passende Dezimalzahl zu.",
      [content],
      level === 1 ? "Prozent heißt Hundertstel. Wie schreibst du 1 ct und 10 ct in Euro?" : "Welche Prozentsätze sind mehr als 100 %? Dann ist auch die Dezimalzahl größer als 1.",
      `Prozent heißt Hundertstel, also geteilt durch 100. Zum Beispiel ist ${pc(ex)} = ${nf(dec(ex))}.`,
      level === 1 ? `Wie schreibst du ${nf(percents[0])} ct in Euro? Und ${nf(percents[1])} ct?` : `Denk an Geld: Wie schreibst du ${nf(percents[1])} ct in Euro?`,
    ), worked };
  }

  // Schritt 2: Tabelle
  const pool = level === 1 ? L1_POOL : level === 2 ? L2_POOL : [];
  const ps: number[] = level === 3
    ? [pick(rng, L3_OVER.filter((p) => !taken.includes(p))), pick(rng, L3_KOMMA.filter((p) => !taken.includes(p))), pick(rng, L3_OVER_KOMMA)]
    : draw(() => shuffle(rng, pool.filter((p) => !taken.includes(p))).slice(0, level === 1 ? 3 : 4),
      (xs) => xs.some((p) => p < 10) && xs.some((p) => p >= 10 && p % 10 === 0));
  const rowsP = level === 3 ? shuffle(rng, ps) : ps;
  const withFrac = level >= 2;
  // Stufe 2 und 3: Bruch nie als einzige Angabe (sonst ließe sich der Prozentsatz aus dem Zähler abschreiben).
  // Ist der Prozentsatz gegeben, steht der Bruch mit dem Nenner 100 schon da (wie auf der Folie: 103 % = 103/100 = 1,03).
  const givens = rowsP.map(() => pick(rng, [0, 2]));
  const rows: Inline[][][] = rowsP.map((p, i) => {
    const g = givens[i];
    const row = i + 1;
    const cells: Inline[][] = [g === 0 ? [pc(p)] : [pctGap(p, row)]];
    if (withFrac) cells.push([g === 0 ? fr(p, 100) : fr(numGap(p, row), 100)]);
    cells.push(g === 2 ? [nf(dec(p))] : [decGap(p, row)]);
    return cells;
  });
  const head = withFrac ? [["Prozentsatz"], ["Bruch"], ["Dezimalzahl"]] : [["Prozentsatz"], ["Dezimalzahl"]];
  const tableWorked: WorkedLine[] = [
    { title: "Prozent heißt Hundertstel", text: withFrac ? "Ein Prozentsatz ist ein Bruch mit dem Nenner 100. Der Bruchstrich heißt „geteilt“. Geteilt durch 100 rückt das Komma zwei Stellen nach links." : "Ein Prozentsatz ist eine Zahl von Hundertsteln. Geteilt durch 100 rückt das Komma zwei Stellen nach links." },
    ...rowsP.map((p, i) => rowLine(p, givens[i], i, withFrac)),
  ];
  const p0 = rowsP[0];
  const tableStep = { ...step(
    "Fülle die Tabelle aus.",
    [{ t: "table", head, rows }],
    level === 3 ? "Ist der Prozentsatz mehr oder weniger als 100 %? Ist die Dezimalzahl dann größer oder kleiner als 1?" : "Prozent heißt Hundertstel. Wie viele Hundertstel stehen in der ersten Zeile?",
    `Prozent heißt Hundertstel. ${rowsP.map((p) => `${pc(p)} = ${nf(dec(p))}`).join(", ")}.`,
    level === 3 && p0 > 100 && isInt(p0) && givens[0] === 0 ? `Denk an Geld: Wie schreibst du ${nf(p0)} ct in Euro?` : "Teile durch 100. Um wie viele Stellen rückt das Komma dann?",
  ), worked: tableWorked };

  return {
    context: `darstellung-l${level}`,
    steps: matchStep ? [matchStep, tableStep] : [tableStep],
  };
}

// pveraend-faktor -----------------------------------------------------------------------------------------------------

const F_UP1 = [2, 3, 4, 5, 6, 7, 8, 9, 12, 15, 18, 20, 25, 30, 40, 50];
const F_UP2 = [2, 3, 6, 7, 12, 20, 0.5, 1.5, 2.5];
const F_DOWN2 = [5, 8, 10, 12, 15, 20, 25, 30, 35, 40];

/** Lücke Faktor; up = Steigerung */
const facGap = (x: number, up: boolean, row: number) => {
  const f = r6((up ? 100 + x : 100 - x) / 100);
  return ngap(f, undefined, clean(f, [
    [r6(up ? 100 + x : 100 - x), "Teile den neuen Prozentsatz noch durch 100."],
    [r6(x / 100), up ? "Das ist nur das Stück, das dazukommt. Das Ganze (100 %) gehört auch dazu." : "Das ist nur das Stück, das wegfällt. Gefragt ist, was übrig bleibt."],
    [r6((up ? 100 - x : 100 + x) / 100), up ? "Es wird mehr. Der Faktor ist dann größer als 1." : "Es wird weniger. Der Faktor ist dann kleiner als 1."],
    ...(up && isInt(x) && x < 10 ? [[r6(1 + x / 10), `Das wären ${100 + 10 * x} %. Es kommen aber nur ${pc(x)} dazu.`] as [number, string]] : []),
    [r6((up ? 100 + x : 100 - x) / 10), "Das Komma rückt zwei Stellen nach links, nicht nur eine."],
  ], row));
};

const aufGap = (x: number, up: boolean, row: number) => {
  const auf = r6(up ? 100 + x : 100 - x);
  return pgap(auf, clean(auf, [
    [x, "Das ist die Änderung („um“). Gefragt ist der neue Prozentsatz („auf“)."],
    [r6(up ? 100 - x : 100 + x), up ? "Es wird mehr. Die Änderung kommt zu den 100 % dazu." : "Es wird weniger. Die Änderung wird von den 100 % abgezogen."],
    [r6(auf / 100), "Rechne den Faktor noch mal 100. Das Komma rückt zwei Stellen nach rechts."],
    [r6(auf / 10), "Das Komma rückt zwei Stellen nach rechts, nicht nur eine."],
  ], row));
};

const umGap = (x: number, up: boolean, row: number) => pgap(x, clean(x, [
  [r6(up ? 100 + x : 100 - x), "Das ist der neue Prozentsatz („auf“). Gefragt ist die Änderung („um“)."],
  [r6(up ? 100 - x : 100 + x), up ? "Die Änderung ist der Unterschied zwischen dem neuen Prozentsatz und 100 %." : "Die Änderung ist der Unterschied zwischen 100 % und dem neuen Prozentsatz."],
  [r6(x / 100), "Rechne noch mal 100. Gefragt ist die Änderung in Prozent."],
], row));

function facLine(x: number, up: boolean, i: number): WorkedLine {
  const auf = r6(up ? 100 + x : 100 - x);
  return {
    title: `Tabellenzeile ${i + 1}`,
    text: up ? `Zu den 100 % kommen ${pc(x)} dazu. Den neuen Prozentsatz teilst du durch 100.` : `Von den 100 % fallen ${pc(x)} weg. Den neuen Prozentsatz teilst du durch 100.`,
    calc: [`100 % ${up ? "+" : "−"} ${pc(x)} = ${pc(auf)}`, `${nf(auf)} : 100 = ${nf(auf / 100)}`],
  };
}

interface FacCtx { key: string; up: boolean; intro: (K: string, x: string) => string; q: string; base: string; part: string; partAcc: string; Ks: number[]; xs: number[] }

const FAC_CTX: FacCtx[] = [
  { key: "sparkonto", up: true, intro: (K, x) => `Auf einem Sparkonto liegen ${K}. Am Jahresende kommen ${x} Zinsen dazu.`, q: "den Kontostand nach einem Jahr", base: "das Geld vom Anfang", part: "die Zinsen", partAcc: "die Zinsen", Ks: [200, 300, 400, 500, 600, 700, 800, 900], xs: [2, 3, 4, 5, 6, 7, 8] },
  { key: "monatskarte", up: true, intro: (K, x) => `Eine Monatskarte kostet ${K}. Sie wird um ${x} teurer.`, q: "den neuen Preis", base: "der alte Preis", part: "die Preiserhöhung", partAcc: "die Preiserhöhung", Ks: [20, 30, 40, 50, 60], xs: [5, 10, 20] },
  { key: "jacke", up: false, intro: (K, x) => `Eine Jacke kostet ${K}. Im Schlussverkauf wird sie um ${x} billiger.`, q: "den neuen Preis", base: "der alte Preis", part: "der Rabatt", partAcc: "den Rabatt", Ks: [40, 60, 80, 120, 140, 160, 200], xs: [10, 15, 20, 25, 30] },
  { key: "fahrrad", up: false, intro: (K, x) => `Ein Fahrrad kostet ${K}. Es wird um ${x} günstiger.`, q: "den neuen Preis", base: "der alte Preis", part: "der Rabatt", partAcc: "den Rabatt", Ks: [200, 300, 400, 500, 600, 800], xs: [10, 15, 20, 25, 30] },
];

export function faktor(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const c = pick(rng, FAC_CTX);
    const { K, x } = draw(() => ({ K: pick(rng, c.Ks), x: pick(rng, c.xs) }), (v) => v.K !== 100 && isInt((v.K * v.x) / 100));
    const up = c.up;
    const auf = up ? 100 + x : 100 - x;
    const f = nf(auf / 100);
    const ct = (auf / 100).toFixed(2).replace(".", ",");
    const W = (K * x) / 100;
    const N = up ? K + W : K - W;
    const op = up ? "+" : "−";
    const right: string[] = [`${K} · ${auf} : 100`, `${K} · ${auf}/100`, `${K} · ${f}`, `${K} ${op} ${K} · ${nf(x / 100)}`];
    const wrong: [string, string][] = up
      ? [
          ...(x < 10 ? [[`${K} · ${nf(1 + x / 10)}`, `${nf(1 + x / 10)} steht für ${100 + 10 * x} %. Es kommen aber nur ${pc(x)} dazu.`] as [string, string]] : [[`${K} · ${nf((100 - x) / 100)}`, `${nf((100 - x) / 100)} steht für ${100 - x} %. Es wird aber mehr, nicht weniger.`] as [string, string]]),
          [`${K} · ${nf(x / 100)}`, `So rechnest du nur ${c.partAcc} aus. Es fehlt ${c.base}.`],
          [`${K} + ${x}`, `Hier kommen ${x} € dazu, nicht ${pc(x)}.`],
          [`${K} · ${x}/100`, `Das ergibt nur ${c.partAcc}, also ${pc(x)} von ${K} €. Es fehlt ${c.base}.`],
        ]
      : [
          [`${K} · ${nf((100 + x) / 100)}`, `${nf((100 + x) / 100)} steht für ${100 + x} %. Das wäre teurer, nicht billiger.`],
          [`${K} · ${nf(x / 100)}`, `So rechnest du nur ${c.partAcc} aus, nicht den neuen Preis.`],
          [`${K} − ${x}`, `Hier werden ${x} € abgezogen, nicht ${pc(x)}.`],
          [`${K} · ${100 + x} : 100`, `${100 + x} % wäre mehr als vorher. Es wird aber billiger.`],
        ];
    const rights = shuffle(rng, right).slice(0, 3);
    const wrongs = shuffle(rng, wrong).slice(0, 3);
    const options = shuffle(rng, [...rights, ...wrongs.map(([w]) => w)]);
    const choiceNode: Content = {
      t: "choice", options, multiple: true,
      answer: options.map((o, i) => (rights.includes(o) ? i : -1)).filter((i) => i >= 0),
      mistakes: wrongs.map(([w, msg]) => ({ option: options.indexOf(w), message: msg, row: 0 })),
    };
    const KE = `${K} €`;
    const worked: WorkedLine[] = [
      { title: "Neuer Prozentsatz", text: up ? `Das Ganze am Anfang sind 100 %. Es kommen ${pc(x)} dazu.` : `Das Ganze am Anfang sind 100 %. Es fallen ${pc(x)} weg.`, calc: [`100 % ${op} ${pc(x)} = ${pc(auf)}`] },
      { title: `${pc(auf)} von ${KE}`, text: `Der Bruchstrich heißt „geteilt“. ${auf} : 100 ist ${f}, so wie ${auf} ct = ${ct} €.`, calc: [`${K} · ${auf} : 100 = ${K} · ${auf}/100`, `${K} · ${auf}/100 = ${K} · ${f}`] },
      { title: "Oder in zwei Schritten", text: `${capital(c.base)} ${op === "+" ? "plus" : "minus"} ${c.part}. ${pc(x)} sind ${nf(x / 100)}.`, calc: [`${K} ${op} ${K} · ${nf(x / 100)}`] },
      { title: "Ausrechnen", text: "Mit dem Faktor geht es in einem Schritt.", calc: [`${KE} · ${f} = ${nf(N)} €`] },
    ];
    const s1 = { ...step(
      `Welche Rechnungen liefern ${c.q}? Wähle alle richtigen aus.`,
      [choiceNode],
      `Wie viel Prozent sind es nach der Änderung? Welche Rechnungen nehmen genau so viel Prozent von ${KE}?`,
      `Richtig sind alle Rechnungen für ${pc(auf)} von ${KE}: ${right.join(", ")}.`,
      `Es sind 100 % ${op} ${pc(x)}. Rechne jede Rechnung aus oder vergleiche ihren Faktor mit diesem Prozentsatz.`,
    ), worked };
    const s2 = { ...step(
      `Berechne ${c.q} mit dem Faktor.`,
      [text(`${KE} · `, ngap(auf / 100, undefined, clean(auf / 100, [
        [auf, "Teile den neuen Prozentsatz noch durch 100."],
        [x / 100, `Damit rechnest du nur ${c.partAcc} aus. Es fehlt ${c.base}.`],
        ...(up && x < 10 ? [[1 + x / 10, `Das wären ${100 + 10 * x} %. Es kommen nur ${pc(x)} dazu.`] as [number, string]] : []),
        [(up ? 100 - x : 100 + x) / 100, up ? "Es wird mehr. Der Faktor ist größer als 1." : "Es wird weniger. Der Faktor ist kleiner als 1."],
      ], 1)), " = ", ngap(N, "€", clean(N, [
        [W, `Das ergibt nur ${c.partAcc}.`],
        [up ? K + x : K - x, `Hier hast du ${x} € gerechnet, nicht ${pc(x)}.`],
        [up ? K - W : K + W, up ? "Es wird mehr, nicht weniger." : "Es wird weniger, nicht mehr."],
      ], 3)))],
      `Welcher Faktor gehört zu ${pc(auf)}?`,
      `${pc(auf)} = ${f}. ${KE} · ${f} = ${nf(N)} €.`,
      `Denk an Geld: Wie schreibst du ${auf} ct in Euro? Genauso teilst du ${auf} durch 100.`,
    ), worked };
    return { context: "faktor-rechnungen: " + c.key, intro: [text(c.intro(KE, pc(x)))], steps: [s1, s2] };
  }

  if (level === 1) {
    const xs = draw(() => shuffle(rng, F_UP1).slice(0, 3), (v) => v.some((x) => x < 10) && v.some((x) => x >= 10));
    const givens = xs.map(() => pick(rng, [0, 0, 1, 2]));
    const rows: Inline[][][] = xs.map((x, i) => {
      const g = givens[i];
      const row = i + 1;
      return [
        [g === 0 ? pc(x) : umGap(x, true, row)],
        [g === 1 ? pc(100 + x) : aufGap(x, true, row)],
        [g === 2 ? nf((100 + x) / 100) : facGap(x, true, row)],
      ];
    });
    const worked: WorkedLine[] = [
      { title: "Vom Prozentsatz zum Faktor", text: "Das Ganze am Anfang sind 100 %. Bei einer Steigerung kommt die Änderung dazu. Den neuen Prozentsatz teilst du durch 100, das ist der Faktor." },
      ...xs.map((x, i) => facLine(x, true, i)),
    ];
    const g0 = givens[0];
    const x0 = xs[0];
    return {
      context: "faktor-steigerung",
      steps: [{ ...step(
        "Fülle die Tabelle aus.",
        [{ t: "table", head: [["Steigerung um"], ["Steigerung auf"], ["Faktor"]], rows }],
        g0 === 2 ? "Der Faktor ist der neue Prozentsatz geteilt durch 100. Wie kommst du vom Faktor zurück zum Prozentsatz?" : "Das Ganze am Anfang sind 100 %. Wie viel Prozent sind es nach der Steigerung?",
        `Neuer Prozentsatz: 100 % plus die Steigerung. Faktor: neuer Prozentsatz geteilt durch 100. ${xs.map((x) => `${pc(100 + x)} = ${nf((100 + x) / 100)}`).join(", ")}.`,
        g0 === 2 ? `Mal 100: Wie viel Prozent sind ${nf((100 + x0) / 100)}?` : g0 === 1 ? `Denk an Geld: Wie schreibst du ${100 + x0} ct in Euro?` : `Rechne in der ersten Zeile zuerst 100 % + ${pc(x0)}. Teile das Ergebnis dann durch 100.`,
      ), worked }],
    };
  }

  // Stufe 2: Steigerungen und Senkungen gemischt, auch Kommaprozente
  const ups = draw(() => shuffle(rng, F_UP2).slice(0, 2), (v) => v.some((x) => !isInt(x) || x < 10));
  const downs = shuffle(rng, F_DOWN2).slice(0, 2);
  const items = shuffle(rng, [...ups.map((x) => ({ x, up: true })), ...downs.map((x) => ({ x, up: false }))]);
  const rows: Inline[][][] = items.map(({ x, up }, i) => {
    const row = i + 1;
    return [[`um ${pc(x)} ${up ? "mehr" : "weniger"}`], [aufGap(x, up, row)], [facGap(x, up, row)]];
  });
  const worked: WorkedLine[] = [
    { title: "Vom Prozentsatz zum Faktor", text: "Das Ganze am Anfang sind 100 %. Bei mehr kommt die Änderung dazu, bei weniger wird sie abgezogen. Den neuen Prozentsatz teilst du durch 100, das ist der Faktor. Bei mehr ist der Faktor größer als 1, bei weniger kleiner als 1." },
    ...items.map(({ x, up }, i) => facLine(x, up, i)),
  ];
  const first = items[0];
  return {
    context: "faktor-gemischt",
    steps: [{ ...step(
      "Fülle die Tabelle aus.",
      [{ t: "table", head: [["Änderung"], ["neuer Prozentsatz"], ["Faktor"]], rows }],
      `In der ersten Zeile wird es ${first.up ? "mehr" : "weniger"}. Kommt die Änderung zu den 100 % dazu, oder wird sie abgezogen?`,
      `Neuer Prozentsatz: 100 % plus oder minus die Änderung. Faktor: geteilt durch 100. ${items.map(({ x, up }) => `${pc(r6(up ? 100 + x : 100 - x))} = ${nf((up ? 100 + x : 100 - x) / 100)}`).join(", ")}.`,
      `Rechne in der ersten Zeile 100 % ${first.up ? "+" : "−"} ${pc(first.x)}. Teile das Ergebnis dann durch 100.`,
    ), worked }],
  };
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
