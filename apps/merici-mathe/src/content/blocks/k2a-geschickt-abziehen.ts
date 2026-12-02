// Kapitel 2.1: Abziehen oder ergänzen? Eine Differenz lässt sich auf zwei Wegen rechnen. Bewertet wird nur, was sich an den
// Zahlen prüfen lässt; welchen Weg das Kind wählt, entscheidet es selbst (freie Kette, Wert jeder Zeile = Wert der Aufgabe).
//   Stufe 1: Welche Plusaufgabe gehört zu a − b? Dann freie Kette (Abstand klein oder groß gemischt).
//   Stufe 2: Über die Tausendergrenze (1003 − 998) und großer Abstand gemischt. Welche Aussage über die Zahlen stimmt
//            (Abstand, Lage zur 1000)? Dann freie Kette.
//   Stufe 3: Zwei fremde Wege zu einer Aufgabe, einer ergänzt, einer zieht ab. Beide richtig oder einer falsch.
//            Dann freie Kette zu einer neuen Aufgabe (die erste Aufgabe wäre durch die gezeigten Wege schon gelöst).
// Nur natürliche Zahlen, alles im Kopf rechenbar. Siehe docs/AUFGABEN-REGELN.md 3.8.

import type { BlockDef, Content, EqChain, Level, Rng, Step, WorkedLine } from "../types";
import type { Kind } from "./k2-kinds";
import {
  chance, choice, fmt, gen, guardReveals, hopLine, line, mentions, NAMES, pick, randInt, sample, shuffle, step, text, withChoiceMistakes,
  type Draft, type OptionMistake,
} from "./util-k2a";
import { plainToTex } from "@schule/luecken/src/content/math";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate: (level: Level, rng: Rng) => guardReveals(generate(level, rng), id) });

const tens = (n: number) => Math.floor(n / 10) * 10;
const ones = (n: number) => n % 10;

interface Pair { a: number; b: number }

// ---------------------------------------------------------------------------
// Zahlen

/** Abstand 3 bis 9, die Einer von a sind kleiner als der Abstand (Zehnerübergang), b ist keine Zehnerzahl. */
function nearPair(rng: Rng, base: number, crossHundred: boolean): Pair {
  const d = randInt(rng, 3, 9);
  const r = randInt(rng, 1, d - 1);
  const a = base + (crossHundred ? 0 : randInt(rng, 0, 9) * 10) + r;
  return { a, b: a - d };
}

/** Zweistellige Zahl mit Einerziffer 1 bis 7 (keine Zehnerzahl, kein Nachbar der nächsten Zehnerzahl) */
const smallTwoDigit = (rng: Rng) => randInt(rng, 1, 9) * 10 + randInt(rng, 1, 7);

function level1Pair(rng: Rng): Pair {
  if (chance(rng, 0.5)) return nearPair(rng, randInt(rng, 2, 9) * 100, chance(rng, 0.5));
  return { a: randInt(rng, 160, 999), b: smallTwoDigit(rng) };
}

/** Stufe 2: knapp über und unter einer Tausenderzahl, oder großer Abstand mit kleinem b */
function level2Pair(rng: Rng): { p: Pair; near: boolean } {
  const k = randInt(rng, 1, 9) * 1000;
  if (chance(rng, 0.5)) return { p: nearPair(rng, k, true), near: true };
  const kind = randInt(rng, 0, 2);
  if (kind === 0) {
    const b = randInt(rng, 3, 9);
    return { p: { a: k + randInt(rng, 1, b - 1), b }, near: false };
  }
  if (kind === 1) return { p: { a: k + randInt(rng, 1, 9), b: smallTwoDigit(rng) }, near: false };
  return { p: { a: randInt(rng, 1100, 9899), b: smallTwoDigit(rng) }, near: false };
}

/** Stufe 3: Abstand 12 bis 48, weder a noch b ist eine Zehnerzahl, b ist mindestens dreistellig (a darf vierstellig sein). */
function level3Pair(rng: Rng): Pair {
  for (let i = 0; i < 200; i++) {
    const a = chance(rng, 0.75) ? randInt(rng, 300, 999) : randInt(rng, 1200, 4999);
    const b = a - randInt(rng, 12, 48);
    if (a % 10 !== 0 && b % 10 !== 0 && b >= 100) return { a, b };
  }
  return { a: 503, b: 467 };
}

// ---------------------------------------------------------------------------
// Rechenwege

/** Sprünge beim Ergänzen: bis zur nächsten Zehnerzahl, in Zehnerschritten bis zur letzten Zehnerzahl vor a, dann der Rest. */
function hopsOf({ a, b }: Pair): number[] {
  const up = tens(b) + 10;
  const hops = [up - b];
  if (tens(a) - up > 0) hops.push(tens(a) - up);
  if (a - tens(a) > 0) hops.push(a - tens(a));
  return hops;
}

/** Teile beim Abziehen: b als Zehnerzahl und Einer (b mindestens zweistellig, keine Zehnerzahl). Ist b einstellig,
 *  wird zuerst die Einerstelle von a abgezogen (a landet auf einer runden Zahl), dann der Rest von b. */
const partsOf = ({ a, b }: Pair): [number, number] => (b < 10 ? [ones(a), b - ones(a)] : [b - ones(b), ones(b)]);

const joinAnd = (list: string[]) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} und ${list[list.length - 1]}`);

/** Zeile des Lösungswegs: Erklärsatz, die Rechnung steht in der eigenen Spalte (nach einem Doppelpunkt steht nie eine Rechnung) */
const wl = (t: string, calc: string[], ...show: Content[]): WorkedLine => ({ text: t, calc, ...(show.length ? { show } : {}) });

function workedBoth(p: Pair): WorkedLine[] {
  const { a, b } = p;
  const d = a - b;
  const hops = hopsOf(p);
  const [t, o] = partsOf(p);
  const points = [b];
  for (const h of hops) points.push(points[points.length - 1] + h);
  const names = ["Erster Sprung", "Nächster Sprung", "Letzter Sprung"];
  return [
    line(`Weg 1 ergänzt. Er fragt, wie viel von ${fmt(b)} bis ${fmt(a)} fehlt. Du springst über runde Zahlen.`),
    ...hops.map((h, k) => wl(`${hops.length === 2 && k === 1 ? names[2] : names[Math.min(k, 2)]} bis ${fmt(points[k + 1])}.`, [`${points[k]} + ${h} = ${points[k + 1]}`])),
    wl("Die Sprünge zusammen ergeben den Unterschied.", [`${hops.join(" + ")} = ${d}`], hopLine(b, hops)),
    line(`Weg 2 zieht ab. Er zerlegt ${fmt(b)} in ${fmt(t)} und ${fmt(o)} und zieht beide Teile nacheinander ab.`),
    wl(`Ziehe zuerst ${fmt(t)} ab.`, [`${a} − ${t} = ${a - t}`]),
    wl(`Ziehe dann ${fmt(o)} ab.`, [`${a - t} − ${o} = ${d}`], hopLine(a, [-t, -o])),
  ];
}

/** Schritt mit freier Kette (Termwert-Kette ohne Variable, eval.minLines 0): jeder Weg zählt, auch Ergänzen in Zeilen wie 1 + 6 */
function freeStep(p: Pair, instruction: string | null): Step {
  const { a, b } = p;
  const d = a - b;
  const task = `${a} − ${b}`;
  const hops = hopsOf(p);
  const [t, o] = partsOf(p);
  // Musterlösung: bei kleinem Abstand die Sprünge, sonst die Teile von b (beide Wege stehen im Lösungsweg)
  const lines = d < 20 ? [hops.join(" + "), `${d}`] : [`${a} − ${t} − ${o}`, `${a - t} − ${o}`, `${d}`];
  const node: EqChain = { t: "eqchain", start: task, input: "line", eval: { vars: {}, solution: [task, ...lines], minLines: 0 } };
  const hint = `Was fällt dir an ${fmt(a)} und ${fmt(b)} auf? Wie weit liegen sie auseinander?`;
  const up = b + hops[0];
  let retry = `Von ${fmt(b)} bis zur nächsten runden Zahl ${fmt(up)} sind es ${fmt(hops[0])}. ${fmt(b)} besteht aus ${fmt(t)} und ${fmt(o)}.`;
  // Der zweite Tipp nennt nie die gesuchte Zahl
  if (mentions(retry, d)) retry = `Von ${fmt(b)} bis zur nächsten runden Zahl ${fmt(up)} sind es ${fmt(hops[0])}.`;
  const tex = `$${plainToTex(task)}$`;
  return {
    ...step(
      instruction ?? `Rechne ${tex} im Kopf. Wähle selbst, ob du ergänzt oder abziehst. Zwischenschritte schreibst du jeweils in eine neue Zeile.`,
      [node],
      hint,
      [task, ...lines].join(" = "),
      [...workedBoth(p), line(`Das Ergebnis ist **${fmt(d)}**. Beide Wege führen zum selben Wert. Auch andere Wege sind richtig, wenn jede Zeile denselben Wert hat wie die Aufgabe.`)],
    ),
    hintRetry: retry,
  };
}

// ---------------------------------------------------------------------------
// Stufe 1: Welche Plusaufgabe gehört zu a − b?

function plusStep(rng: Rng, p: Pair): Step {
  const { a, b } = p;
  const A = fmt(a), B = fmt(b);
  const correct = `${B} + □ = ${A}`;
  const kind: Kind = "kopf.begruendung";
  const pool: OptionMistake[] = [
    [`${A} + □ = ${B}`, "Die Zahlen sind vertauscht.", `Hier kommt zu ${A} etwas dazu, und es entsteht ${B}. ${B} ist aber kleiner als ${A}.`, kind],
    [`${B} + ${A} = □`, "Hier werden die Zahlen addiert.", `Hier zählst du ${B} und ${A} zusammen. Die Summe ist größer als ${A}. Bei ${A} − ${B} geht es um den Abstand der beiden Zahlen.`, kind],
    [`${B} − □ = ${A}`, "Hier wird abgezogen.", `Wenn du von ${B} etwas abziehst, wird die Zahl kleiner als ${B}. ${A} ist aber größer als ${B}.`, kind],
    [`□ − ${A} = ${B}`, "Die Zahlen stehen an der falschen Stelle.", `Hier ziehst du ${A} von einer gesuchten Zahl ab. Die gesuchte Zahl wäre größer als ${A}. Bei ${A} − ${B} ist ${A} aber die größte Zahl.`, kind],
  ];
  const wrong = sample(rng, pool, 3);
  return {
    ...step(
      `Welche Plusaufgabe gehört zu ${A} − ${B}?`,
      [withChoiceMistakes(choice(rng, correct, wrong.map((w) => w[0]), 4), wrong)],
      `Was fällt dir an ${A} und ${B} auf? Welche Zahl ist die größere?`,
      `Die Aufgabe ${A} − ${B} fragt, wie viel zu ${B} dazukommt, damit ${A} entsteht.`,
      [
        line(`Die Aufgabe ${A} − ${B} fragt, wie viel von ${B} bis ${A} fehlt.`),
        line(`Du startest bei ${B} und willst ${A} erreichen. Die fehlende Zahl ist die Lücke in der Plusaufgabe.`),
        line(`Richtig ist also **${correct}**`),
        line(`Bei den anderen Aufgaben passen die Startzahl, das Rechenzeichen oder das Ende nicht zu ${A} − ${B}.`),
      ],
    ),
    hintRetry: `Setze für das Kästchen probeweise eine Zahl ein. Landest du am Ende bei ${A}?`,
  };
}

// ---------------------------------------------------------------------------
// Stufe 2: Welche Aussage über die Zahlen stimmt?

interface Claim { s: string; ok: boolean; yes: string; no: string }

function claimsOf({ a, b }: Pair): Claim[] {
  const d = a - b;
  const A = fmt(a), B = fmt(b);
  return [
    { s: `Der Abstand von ${B} bis ${A} ist kleiner als 10.`, ok: d < 10, yes: `Von ${B} bis ${A} sind es weniger als 10 Schritte.`, no: `Von ${B} bis ${A} sind es mehr als 10 Schritte. Die Zahlen liegen weiter auseinander.` },
    { s: `Der Abstand von ${B} bis ${A} ist größer als 50.`, ok: d > 50, yes: `Von ${B} bis ${A} sind es mehr als 50 Schritte.`, no: `Von ${B} bis ${A} sind es höchstens 50 Schritte. Die Zahlen liegen näher beieinander.` },
    { s: `Der Abstand von ${B} bis ${A} ist größer als 1000.`, ok: d > 1000, yes: `Von ${B} bis ${A} sind es mehr als 1000 Schritte.`, no: `Von ${B} bis ${A} sind es nicht mehr als 1000 Schritte. Die Zahlen liegen näher beieinander.` },
    { s: "Beide Zahlen sind kleiner als 1000.", ok: a < 1000, yes: `${A} und ${B} sind kleiner als 1000.`, no: `${A} ist größer als 1000.` },
    { s: "Beide Zahlen sind größer als 1000.", ok: b > 1000, yes: `${A} und ${B} sind größer als 1000.`, no: `${B} ist kleiner als 1000.` },
    { s: `Die Zahl ${B} ist größer als ${A}.`, ok: b > a, yes: `${B} ist größer als ${A}.`, no: `${B} ist kleiner als ${A}. Von ${B} bis ${A} geht es aufwärts.` },
  ];
}

function claimStep(rng: Rng, p: Pair, near: boolean): Step {
  const { a, b } = p;
  const A = fmt(a), B = fmt(b);
  const claims = claimsOf(p);
  const right = pick(rng, claims.filter((c) => c.ok));
  const wrong = sample(rng, claims.filter((c) => !c.ok), 3);
  const kind: Kind = "kopf.begruendung";
  const mistakes: OptionMistake[] = wrong.map((c) => [c.s, "Diese Aussage stimmt nicht.", c.no, kind]);
  return {
    ...step(
      `Welche Aussage über ${B} und ${A} stimmt?`,
      [withChoiceMistakes(choice(rng, right.s, wrong.map((c) => c.s), 4), mistakes)],
      `Was fällt dir an ${B} und ${A} auf? Liegen die Zahlen nah beieinander oder weit auseinander?`,
      right.s,
      [
        line(`Prüfe jede Aussage an den Zahlen ${B} und ${A}.`),
        line(`${right.s} ${right.yes}`),
        line("Bei den anderen Aussagen passt mindestens eine Angabe nicht zu den Zahlen."),
      ],
    ),
    hintRetry: near
      ? `Wie viele Schritte brauchst du etwa von ${B} bis zur nächsten Tausenderzahl, und wie viele von dort bis ${A}?`
      : `Schätze, wie viele Hunderter oder Tausender zwischen ${B} und ${A} liegen.`,
  };
}

// ---------------------------------------------------------------------------
// Stufe 3: zwei fremde Wege

interface Way { name: string; shown: string; ok: boolean; how: string; flaw: string }

/** Ergänzen. Falsch ist entweder der letzte Sprung fehlt (Weg endet vor a) oder die erste Zeile stimmt nicht (b + Sprung + 1). */
function ergWay(name: string, p: Pair, wrong: boolean): Way {
  const { a, b } = p;
  const hops = hopsOf(p);
  const pts = [b];
  for (const h of hops) pts.push(pts[pts.length - 1] + h);
  const cut = wrong && hops.length >= 3;
  const slip = wrong && !cut;
  const n = cut ? hops.length - 1 : hops.length;
  const adds = hops.slice(0, n).map((h, k) => (slip && k === 0 ? h + 1 : h));
  const rows = adds.map((h, k) => `${fmt(pts[k])} + ${fmt(h)} = ${fmt(pts[k + 1])}`);
  const sum = adds.reduce((x, y) => x + y, 0);
  return {
    name,
    ok: !wrong,
    shown: `${name} rechnet ${joinAnd(rows)}. Zusammen sind das ${adds.map(fmt).join(" + ")} = ${fmt(sum)}.`,
    how: `${name} ergänzt von ${fmt(b)} bis ${fmt(a)} in Sprüngen. Jede Zeile stimmt und der Weg endet bei ${fmt(a)}.`,
    flaw: cut
      ? `${name} hört bei ${fmt(pts[n])} auf. Der Weg muss aber bis ${fmt(a)} gehen.`
      : `Die erste Zeile von ${name} stimmt nicht, denn ${fmt(b)} + ${fmt(hops[0] + 1)} ist nicht ${fmt(pts[1])}.`,
  };
}

/** Abziehen. Falsch ist entweder der zweite Teil wird dazugezählt oder nur der erste Teil wird abgezogen. */
function abzWay(name: string, p: Pair, wrong: "plus" | "cut" | null): Way {
  const { a, b } = p;
  const [t, o] = partsOf(p);
  const x = a - t;
  const y = wrong === "plus" ? x + o : wrong === "cut" ? x : x - o;
  const second = wrong === "plus" ? ` und ${fmt(x)} + ${fmt(o)} = ${fmt(y)}` : wrong === "cut" ? "" : ` und ${fmt(x)} − ${fmt(o)} = ${fmt(y)}`;
  return {
    name,
    ok: wrong === null,
    shown: `${name} rechnet ${fmt(a)} − ${fmt(t)} = ${fmt(x)}${second}. Das Ergebnis ist ${fmt(y)}.`,
    how: `${name} zerlegt ${fmt(b)} in ${fmt(t)} und ${fmt(o)}. Beide Teile werden abgezogen.`,
    flaw: wrong === "plus"
      ? `${name} rechnet im zweiten Teil ${fmt(x)} + ${fmt(o)}. Der Teil ${fmt(o)} von ${fmt(b)} wird aber abgezogen.`
      : `${name} zieht nur ${fmt(t)} ab. Von ${fmt(b)} bleibt noch ${fmt(o)} zum Abziehen.`,
  };
}

function stage3(rng: Rng): Draft {
  const p = level3Pair(rng);
  let q = level3Pair(rng);
  for (let i = 0; i < 50 && q.a === p.a; i++) q = level3Pair(rng);
  const [nE, nA] = sample(rng, NAMES, 2);
  const mode = pick(rng, ["beide", "erg", "abz"] as const);
  const erg = ergWay(nE, p, mode === "erg");
  const abz = abzWay(nA, p, mode === "abz" ? pick(rng, ["plus", "cut"] as const) : null);
  const kids = shuffle(rng, [erg, abz]);
  // Sind beide Wege richtig, passt „in einem Weg steckt ein Fehler“ nicht als Kurzzeile
  const kind: Kind = mode === "beide" ? "kopf.weg-rechnung" : "kopf.weg-fehler";

  const oE = `Nur ${gen(nE)} Weg stimmt.`;
  const oA = `Nur ${gen(nA)} Weg stimmt.`;
  const oB = "Beide Wege stimmen.";
  const oN = "Keiner der Wege stimmt.";
  const correct = mode === "beide" ? oB : mode === "erg" ? oA : oE;
  const bad = mode === "erg" ? erg : abz;
  const good = mode === "erg" ? abz : erg;
  const mistakes: OptionMistake[] = mode === "beide"
    ? [
      [oE, "Auch der andere Weg stimmt.", `Rechne die Zeilen von ${nA} nach. Jede Zeile stimmt und der Weg führt bis zum Ende.`, kind],
      [oA, "Auch der andere Weg stimmt.", `Rechne die Zeilen von ${nE} nach. Jede Zeile stimmt und der Weg führt bis zum Ende.`, kind],
      [oN, "Mindestens ein Weg stimmt.", "Rechne die Zeilen beider Wege nach. Prüfe, ob ein Weg einen Fehler hat.", kind],
    ]
    : [
      [oB, "Ein Weg hat einen Fehler.", bad.flaw, kind],
      [mode === "erg" ? oE : oA, "Dieser Weg hat einen Fehler.", bad.flaw, kind],
      [oN, "Ein Weg stimmt.", `Rechne die Zeilen beider Wege nach. Bei einem Weg stimmt jede Zeile.`, kind],
    ];
  const sameValue = `Ein Weg stimmt, wenn jede Zeile stimmt und er die Aufgabe ${fmt(p.a)} − ${fmt(p.b)} löst.`;
  return {
    intro: [
      text("Aufgabe ", { bold: `${fmt(p.a)} − ${fmt(p.b)}` }),
      text(`Zwei Kinder rechnen dieselbe Aufgabe. ${nE} ergänzt, ${nA} zieht ab.`),
      ...kids.map((k) => text(k.shown)),
    ],
    steps: [
      {
        ...step(
          "Welcher Weg stimmt, oder stimmen beide?",
          [withChoiceMistakes(choice(rng, correct, [oE, oA, oB, oN], 4), mistakes)],
          "Was fällt dir an den beiden Wegen auf? Wo beginnt und wo endet jeder Weg?",
          mode === "beide" ? "Beide Wege stimmen." : `Nur der Weg von ${good.name} stimmt.`,
          [
            line(sameValue),
            ...kids.map((k) => line(k.ok ? `Der Weg von ${k.name} stimmt. ${k.how}` : `Der Weg von ${k.name} stimmt nicht. ${k.flaw}`)),
            line(`Richtig ist also **${correct}**`),
          ],
        ),
        hintRetry: `Rechne jede Zeile von ${kids[0].name} selbst nach. Danach die Zeilen von ${kids[1].name}.`,
      },
      freeStep(q, `Rechne jetzt $${plainToTex(`${q.a} − ${q.b}`)}$ im Kopf. Wähle selbst, ob du ergänzt oder abziehst. Zwischenschritte schreibst du jeweils in eine neue Zeile.`),
    ],
  };
}

// ---------------------------------------------------------------------------
// Aufgabe

function abziehenOderErgaenzen(level: Level, rng: Rng): Draft {
  if (level === 3) return stage3(rng);
  const name = pick(rng, NAMES);
  if (level === 1) {
    const p = level1Pair(rng);
    return {
      intro: [text(`${name} will ${fmt(p.a)} − ${fmt(p.b)} im Kopf rechnen und überlegt, wie.`)],
      steps: [plusStep(rng, p), freeStep(p, null)],
    };
  }
  const { p, near } = level2Pair(rng);
  return {
    intro: [text(`${name} will ${fmt(p.a)} − ${fmt(p.b)} im Kopf rechnen und überlegt, wie.`)],
    steps: [claimStep(rng, p, near), freeStep(p, null)],
  };
}

export const geschicktAbziehenBlocks: BlockDef[] = [
  block("kopf-abziehen-oder-ergaenzen", [1, 2, 3], abziehenOderErgaenzen),
];
