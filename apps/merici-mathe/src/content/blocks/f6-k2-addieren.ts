// Klasse 6 · Kapitel 2 Brüche und Dezimalzahlen addieren und subtrahieren
// 2.1 gleichnamige Brüche · 2.2 ungleichnamige Brüche · 2.3 Dezimalzahlen runden · 2.4 Dezimalzahlen addieren und
// subtrahieren · Streifzug Zahlen-Bingo. Siehe docs/AUFGABEN-LEITFADEN.md.
// Brüche intern als Zähler/Nenner-Paare, Dezimalzahlen als Dec (ganze Zahl · 10^−d) – keine Rundungsartefakte.

import type { BlockDef, Content, FigureItem, Inline, Level, Mistake, NumberGap, Rng, Step, WorkedLine } from "../types";
import { DEN_WORD, F, fs, gcd, lcm, mistake, multiChoice, num, pick, randInt, range, reduce, sample, shuffle } from "./util-k7a";
import { choice as choiceK1b, matchNode, sel, sortNode } from "./util-k1b";
import { D, P10, cmpDec, dgap, digitOf, fd, gap, intPart, m, norm, val, type Dec } from "./util-k7b";
import {
  blankGap, textR, rich, fdk, pickW, cellGap, column, decCells, fig, fracGapM, intLen, maxD, mixedRaw, qInline, qText, resultCells, resultGap,
  scaled, simplifyTail, step, stripsFigure, subDec, sumDec, text, wholeFigure, cellsFigure, addMistakesFor, subMistakesFor, shapesFor,
  decAddColumn, decSubColumn, decSubShow,
  type Draft, type Layout, type Paint, type Shape,
} from "./util-f6-k2";
import { addCarryPlace, addInfo, aeNotes, dAt, subInfo, type ColRow, type Cell } from "./util-k2b";
import { byMethod, useMethod } from "@schule/luecken/src/content/methods";
import { completeF6Blocks } from "./util-f6-explain";
import { genitive } from "@schule/kern/src/content/names";
import type { PartColor, ShareSeg } from "../types";

const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: [1, 2, 3], generate });

/** Zweiter Tipp (Stufe 1, nach dem ersten Fehler): erster Teilschritt mit den Zahlen der Aufgabe */
const retry = (st: Step, hintRetry: string): Step => ({ ...st, hintRetry });

const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Ida", "Noah", "Lina", "Ben", "Aylin", "Milan"];
const MINUS = "−";

/** Nenner mitaddiert (Zähler + Zähler, Nenner + Nenner) */
const DEN_ADDED = "Der Nenner bleibt gleich – nur die Zähler werden addiert.";
const DEN_SUBBED = "Der Nenner bleibt gleich – nur die Zähler werden subtrahiert.";
const BOTH_ADDED = "Zähler + Zähler und Nenner + Nenner geht nicht. Mache die Brüche zuerst gleichnamig.";
const BOTH_SUBBED = "Zähler − Zähler und Nenner − Nenner geht nicht. Mache die Brüche zuerst gleichnamig.";

const RESULT_RULE = "Kürze vollständig.";

/** alle Paare (a, b) mit 1 ≤ a, b ≤ max, die ok erfüllen – gewichtet gezogen */
function pickPair(rng: Rng, max: number, ok: (a: number, b: number) => boolean, weight: (a: number, b: number) => number = () => 1): [number, number] | null {
  const pairs: [number, number][] = [];
  for (let a = 1; a <= max; a++) for (let b = 1; b <= max; b++) if (ok(a, b)) pairs.push([a, b]);
  if (!pairs.length) return null;
  return pickW(rng, pairs, pairs.map(([a, b]) => weight(a, b)));
}

const coprimeTo = (n: number, from: number, to: number) => range(from, to).filter((k) => gcd(k, n) === 1);

/** Zeichen in Aufgaben: „+“ oder „−“ */
const opSign = (plus: boolean) => (plus ? " + " : ` ${MINUS} `);

/** Korrektur-Schritt nur nach einer falschen Rechnung: Stimmt die gezeigte Rechnung, wäre er reines Abschreiben. */
const unlessOk = (st: Step, options: readonly string[], ok: string): Step => ({ ...st, showIf: { step: 0, equals: options.flatMap((o, i) => (o === ok ? [] : [i])) } });

interface OptionCard { option: string; message: string; why: string; next?: string; tag?: string; short?: string }

/** Gezielte Fehlerkarten an eine Auswahl hängen (Optionstext → Karte); unbekannte Optionen bleiben neutral. */
function withCards(content: Content, cards: OptionCard[]): Content {
  if (content.t !== "choice") return content;
  const mistakes = cards.flatMap(({ option, ...rest }) => {
    const index = content.options.indexOf(option);
    return index < 0 ? [] : [{ option: index, ...rest }];
  });
  return { ...content, mistakes: [...(content.mistakes ?? []), ...mistakes] };
}

/** Stellenname in der Lösungsspalte (Nominativ), e wie bei placeDat (−1 = Zehntel, 0 = Einer, 1 = Zehner) */
const placeNom = (e: number) => (e < 0 ? PLACE[-e] : ["Einer", "Zehner", "Hunderter", "Tausender"][e] ?? "Tausender");

// ===========================================================================
// 2.1 Gleichnamige Brüche addieren und subtrahieren
// ===========================================================================

// bruch-add-gleichnamig-bild -------------------------------------------------

function gleichnamigBild(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = randInt(rng, 3, 8);
    const [a, b] = pickPair(rng, n - 1, (x, y) => x + y < n && gcd(x + y, n) === 1)!;
    const shape: Shape = pick(rng, shapesFor(n));
    const left = wholeFigure(shape, n, range(0, n - 1).map((i) => (i < a ? "fill" : null)), 0.5, 0.5);
    const offset = left.w + 2.5;
    const right = wholeFigure(shape, n, range(0, n - 1).map((i) => (i < b ? "fill" : null)), offset, 0.5);
    const items: FigureItem[] = [...left.items, { k: "text", at: [left.w + 1.5, 0.5 + left.h / 2], text: "+" }, ...right.items];
    return {
      steps: [retry(step(
        "Schreibe die Rechnung zum Bild und das Ergebnis.",
        [
          fig(offset + right.w + 1, Math.max(left.h, right.h) + 1, items),
          text(fracGapM(a, n), " + ", fracGapM(b, n), " = ", fracGapM(a + b, n, { den: [mistake(2 * n, "Die Teile werden nicht kleiner, wenn Stücke dazukommen. " + DEN_ADDED)] })),
        ],
        `Zähle im linken Bild zuerst alle Teile, dann nur die gefärbten. Mach es im rechten Bild genauso und schreibe die Brüche.`,
        `${fs(a, n)} + ${fs(b, n)} = ${fs(a + b, n)}`,
      ), "Beide Bilder sind in gleich große Teile geteilt, der Nenner bleibt also gleich. Zähle die gefärbten Teile beider Bilder zusammen.")],
    };
  }
  if (level === 2) {
    const n = randInt(rng, 5, 10);
    const [a, b] = pickPair(rng, n, (x, y) => y < x && gcd(x - y, n) === 1, (x, y) => (x - y === 1 ? 0.25 : 1))!;
    const shape: Shape = pick(rng, shapesFor(n));
    const crossed = sample(rng, range(0, a - 1), b);
    const w = wholeFigure(shape, n, range(0, n - 1).map((i) => (i < a ? (crossed.includes(i) ? "fillcross" : "fill") : null)), 0.5, 0.5);
    return {
      intro: [text("Von den gefärbten Teilen werden die durchgestrichenen weggenommen.")],
      steps: [retry(step(
        "Schreibe die Rechnung zum Bild und das Ergebnis.",
        [
          fig(w.w + 1, w.h + 1, w.items),
          text(
            fracGapM(a, n, { num: [mistake(a - b, "Zähle zu Beginn alle gefärbten Teile – auch die durchgestrichenen.")] }),
            ` ${MINUS} `,
            fracGapM(b, n),
            " = ",
            fracGapM(a - b, n, { den: [mistake(0, DEN_SUBBED)] }),
          ),
        ],
        `Zähle im Bild die gefärbten und die durchgestrichenen Teile. Trage beide Zahlen mit dem Nenner aus dem Bild ein.`,
        `${fs(a, n)} ${MINUS} ${fs(b, n)} = ${fs(a - b, n)}`,
      ), "Der Nenner ist in beiden Brüchen gleich, weil das Bild gleich große Teile hat. Ziehe die durchgestrichenen Teile von allen gefärbten ab.")],
    };
  }
  let n = 0, a = 0, b = 0;
  do {
    n = pick(rng, [4, 6, 8, 9, 10, 12, 12, 15, 16]);
    a = randInt(rng, 1, n - 2);
    b = randInt(rng, 1, n - 1 - a);
  } while (gcd(a + b, n) === 1 || a === b);
  const shape: Shape = pick(rng, shapesFor(n, false));
  const order = shuffle(rng, range(0, n - 1));
  const paints: Paint[] = range(0, n - 1).map((i) => (order.indexOf(i) < a ? "fill" : order.indexOf(i) < a + b ? "hatch" : null));
  const w = wholeFigure(shape, n, paints, 0.5, 0.5);
  const [rn, rd] = reduce(a + b, n);
  return {
    intro: [text("Ein Teil des Ganzen ist gefärbt, ein anderer schraffiert.")],
    steps: [retry(step(
      "Wie groß ist der gefärbte und der schraffierte Anteil zusammen? Kürze das Ergebnis vollständig.",
      [
        fig(w.w + 1, w.h + 1, w.items),
        text(
          "gefärbt + schraffiert: ",
          fracGapM(a, n),
          " + ",
          fracGapM(b, n),
          " = ",
          fracGapM(a + b, n, {
            num: [mistake(n, `Im Zähler zählst du die Teile: gefärbt + schraffiert. Der Nenner ${n} bleibt.`)],
            den: [mistake(2 * n, DEN_ADDED)],
          }),
          " = ",
          resultGap(a + b, n, {
            num: [mistake(rd, "Im Zähler steht die Anzahl der gefärbten und schraffierten Teile (nach dem Kürzen).")],
            den: [mistake(n, "Kürze Zähler und Nenner mit derselben Zahl – der Nenner bleibt nicht bei der Ausgangseinteilung."), mistake(rn, "Im Nenner bleibt die Einteilung des Ganzen (nach dem Kürzen).")],
          }),
        ),
      ],
      `Lies im Bild die gefärbten und die schraffierten Teile ab. Welche gemeinsame Zahl steckt danach in Nenner und Zähler deiner Summe?`,
      `${fs(a, n)} + ${fs(b, n)} = ${fs(a + b, n)} = ${fs(rn, rd)}`,
    ), "Gefärbt und schraffiert sind Teile desselben Ganzen, der Nenner bleibt gleich. Zum Schluss teilst du Zähler und Nenner durch dieselbe Zahl.")],
  };
}

// bruch-add-gleichnamig / bruch-sub-gleichnamig ------------------------------

function wordStep(a: number, b: number, n: number, plus: boolean): ReturnType<typeof step> {
  const w = DEN_WORD[n];
  const r = plus ? a + b : a - b;
  const wrong: Mistake = plus
    ? { ...mistake(Math.abs(a - b), "Du hast die kleinere Anzahl von der größeren abgezogen. Beim Addieren kommen die Teile zusammen."), why: "Beim Addieren werden die Anzahlen der Teile zusammengezählt, nicht verglichen.", tag: "Operation", next: "Zähle beide Anzahlen zusammen, statt sie voneinander abzuziehen.", short: "Beim Addieren werden die Teile zusammengezählt." }
    : { ...mistake(a + b, "Du hast die beiden Anzahlen addiert. Beim Subtrahieren wird die zweite Anzahl weggenommen."), why: "Beim Subtrahieren bleibt nur der Unterschied der Anzahlen übrig.", tag: "Operation", next: "Ziehe die zweite Anzahl von der ersten ab.", short: "Beim Subtrahieren wird weggenommen." };
  return step(
    `Wie viele ${w} sind es ${plus ? "zusammen" : "noch"}?`,
    [text(`${a} ${w}${opSign(plus)}${b} ${w} = `, num(r, { width: 2, mistakes: [wrong] }), ` ${w}`)],
    `Rechne mit ${w} wie mit Dingen: ${a} ${plus ? "und" : "weniger"} ${b}.`,
    `${a} ${w}${opSign(plus)}${b} ${w} = ${r} ${w}`,
  );
}

/** Verstehens-Item Stufe 3: warum der Nenner beim Rechnen gleichnamiger Brüche bleibt */
function denomReason(plus: boolean, n: number, rng: Rng): Step {
  return step(
    "Warum bleibt der Nenner gleich?",
    [choiceK1b(rng, ["Weil die Teile gleich groß bleiben und nur ihre Anzahl gezählt wird."], ["Weil der größere Nenner immer der richtige ist.", "Weil Zähler und Nenner gleich behandelt werden müssen."])],
    `In dieser Aufgabe steht unten immer ${n}. Beschreibt der Nenner die Zahl der Teile oder ihre Größe?`,
    `Der Nenner beschreibt, in wie viele gleich große Teile das Ganze geteilt ist. Beim ${plus ? "Addieren" : "Subtrahieren"} gleichnamiger Brüche werden nur die Teile gezählt.`,
  );
}

function gleichnamig(level: Level, rng: Rng, plus: boolean): Draft {
  const denMsg = plus ? DEN_ADDED : DEN_SUBBED;
  if (level === 1) {
    const n = randInt(rng, plus ? 4 : 5, 10);
    const [a, b] = plus
      ? pickPair(rng, n - 1, (x, y) => x + y < n && gcd(x + y, n) === 1)!
      : pickPair(rng, n - 1, (x, y) => y < x && gcd(x - y, n) === 1, (x, y) => (x - y === 1 ? 0.25 : 1))!;
    const r = plus ? a + b : a - b;
    return {
      steps: [
        wordStep(a, b, n, plus),
        retry(step(
          `Schreibe als Rechnung mit Brüchen.`,
          [text(F(a, n), opSign(plus), F(b, n), " = ", fracGapM(r, n, { den: [mistake(plus ? 2 * n : 0, denMsg)], num: [mistake(plus ? Math.abs(a - b) : a + b, plus ? "Hier wird addiert." : "Hier wird subtrahiert.")] }))],
          `Beide Brüche haben den Nenner ${n}. Was zählst du beim Rechnen: die Teile oben oder die Nenner unten?`,
          `${fs(a, n)}${opSign(plus)}${fs(b, n)} = ${fs(r, n)}`,
        ), `Oben stehen ${a} und ${b}. Rechne ${a} ${plus ? "+" : MINUS} ${b}, unten bleibt der Nenner ${n}.`),
      ],
    };
  }
  if (level === 2) {
    if (!plus && rng() < 0.35) {
      // 1 − a/n
      const n = pick(rng, [4, 5, 6, 8, 9, 10, 12]);
      const a = randInt(rng, 1, n - 1);
      const whole = rng() < 0.7 ? 1 : 2;
      const r = whole * n - a;
      return {
        steps: [retry(step(
          `Schreibe ${whole} als Bruch mit dem Nenner ${n} und subtrahiere. ${whole === 1 ? "Kürze vollständig." : RESULT_RULE}`,
          [text(String(whole), ` ${MINUS} `, F(a, n), " = ", F(num(whole * n, { width: 2, mistakes: [mistake(1, `${whole} Ganze${whole === 1 ? "s" : ""} sind ${whole * n} ${DEN_WORD[n]}.`)] }), n), ` ${MINUS} `, F(a, n), " = ", resultGap(r, n, { den: [mistake(0, DEN_SUBBED)] }))],
          `${whole === 1 ? "1 ist ein Ganzes" : `${whole} Ganze sind ${whole}`}. Wie rechnest du mit dem Nenner ${n} weiter?`,
          `${whole} = ${whole * n}/${n}; ${whole * n}/${n} ${MINUS} ${a}/${n} = ${simplifyTail(r, n)}`,
        ), `Schreibe ${whole} als Bruch mit dem Nenner ${n}: Nimm ${whole} · ${n} als Zähler. Ziehe dann ${a} ab.`)],
      };
    }
    const count = plus && rng() < 0.5 ? 3 : 2;
    let n = 0;
    let parts: number[] = [];
    let r = 0;
    for (let attempt = 0; attempt < 400; attempt++) {
      n = randInt(rng, 4, 12);
      parts = range(1, count).map(() => randInt(rng, 1, n - 1));
      if (!plus && parts[0] <= parts[1]) continue;
      r = plus ? parts.reduce((s, x) => s + x, 0) : parts[0] - parts[1];
      if (r % n === 0 || r <= 0) continue;
      if (r < n && gcd(r, n) === 1) continue; // Stufe 2: kürzen oder gemischte Zahl
      if (r > 2 * n) continue;
      break;
    }
    const expr: Inline[] = [];
    parts.forEach((p, i) => { if (i > 0) expr.push(opSign(plus)); expr.push(F(p, n)); });
    const sumAll = parts.reduce((s, x) => s + x, 0);
    return {
      steps: [retry(step(
        `${plus ? `Addiere. ${RESULT_RULE}` : "Subtrahiere. Kürze vollständig."}`,
        [text(...expr, " = ", resultGap(r, n, { den: [mistake(plus ? count * n : 0, denMsg)], num: plus ? [] : [mistake(sumAll, "Hier wird subtrahiert.")] }))],
        plus ? `${count === 3 ? "Alle drei Nenner sind" : "Beide Nenner sind"} ${n}, rechne also mit den Zählern. Ist das Ergebnis größer als 1, oder lässt es sich kürzen?` : `Beide Nenner sind ${n}. Ziehe die Zähler voneinander ab; welche Zahl teilt danach Zähler und Nenner?`,
        `${parts.map((p) => fs(p, n)).join(opSign(plus))} = ${simplifyTail(r, n)}`,
      ), plus
        ? `Zähle die Zähler ${parts.join(" + ")} zusammen, unten bleibt ${n}.`
        : `Ziehe ${parts[1]} von ${parts[0]} ab, unten bleibt ${n}. Den Rest kürzt du danach.`)],
    };
  }
  // Stufe 3: Nenner bis 100, unechte Brüche, Ergebnis natürliche oder gemischte Zahl
  const n = pick(rng, [12, 15, 16, 18, 20, 24, 25, 30, 36, 40, 45, 50, 60, 75, 100]);
  if (!plus && rng() < 0.3) {
    // gemischte Zahl minus unechter Bruch
    const w = randInt(rng, 2, 5);
    const f = pick(rng, coprimeTo(n, 1, n - 1));
    const total = w * n + f;
    const kind = pick(rng, ["null", "nat", "nat", "gemischt", "gemischt"]);
    const r = kind === "null" ? 0 : kind === "nat" ? randInt(rng, 1, w - 1) * n : randInt(rng, 1, w - 1) * n + pick(rng, range(1, n - 1).filter((v) => v !== f && gcd(v, n) > 1));
    const sub = total - r;
    if (!Number.isFinite(r) || sub <= n) return gleichnamig(level, rng, plus);
    return {
      steps: [
        retry(step(
          `Subtrahiere. ${RESULT_RULE}`,
          [text(F(f, n, w), ` ${MINUS} `, F(sub, n), " = ", resultGap(r, n))],
          `Wandle ${w} ${f}/${n} zuerst in einen unechten Bruch um.`,
          `${w} ${f}/${n} = ${total}/${n}; ${total}/${n} ${MINUS} ${sub}/${n} = ${r}/${n}${r === 0 ? " = 0" : " = " + qText(r, n)}`,
        ), `Wandle ${w} ${f}/${n} in einen unechten Bruch um: ${w} · ${n} + ${f} = ${total}. Ziehe dann ${sub}/${n} davon ab.`),
        denomReason(plus, n, rng),
      ],
    };
  }
  let a = 0, b = 0, r = 0;
  for (let attempt = 0; attempt < 500; attempt++) {
    a = randInt(rng, Math.ceil(n / 2), 3 * n);
    b = randInt(rng, Math.ceil(n / 3), 2 * n);
    if (!plus && a <= b) continue;
    r = plus ? a + b : a - b;
    if (a <= n && b <= n) continue; // mindestens ein unechter Bruch
    if (a % n === 0 || b % n === 0) continue;
    const natural = r % n === 0;
    if (!natural && r < n) continue;
    if (!natural && gcd(r % n, n) === 1 && rng() < 0.7) continue; // meist kürzen nötig
    if (r > 5 * n) continue;
    break;
  }
  return {
    steps: [
      retry(step(
        `${plus ? "Addiere" : "Subtrahiere"}. ${RESULT_RULE}`,
        [text(F(a, n), opSign(plus), F(b, n), " = ", resultGap(r, n, { den: [mistake(plus ? 2 * n : 0, denMsg)] }))],
        `Die Nenner sind beide ${n}. Was rechnest du mit den Zählern?`,
        `${fs(a, n)}${opSign(plus)}${fs(b, n)} = ${simplifyTail(r, n)}`,
      ), `Rechne mit den Zählern: ${a} ${plus ? "+" : MINUS} ${b}, unten bleibt ${n}. Das Ergebnis kürzt du danach.`),
      denomReason(plus, n, rng),
    ],
  };
}

// bruch-add-vorher-kuerzen ------------------------------------------------------

function vorherKuerzen(level: Level, rng: Rng): Draft {
  const plus = rng() < 0.6;
  if (level === 3 && rng() < 0.5) {
    // drei Summanden, alle kürzbar
    const d = pick(rng, [3, 4, 5, 6, 8]);
    const ps = range(1, 3).map(() => pick(rng, coprimeTo(d, 1, d - 1)));
    const ks = sample(rng, [2, 3, 4, 5, 6, 7, 9], 3);
    const fr = ps.map((p, i) => [p * ks[i], d * ks[i]] as [number, number]);
    const r = ps.reduce((s, x) => s + x, 0);
    return {
      steps: [
        step(
          `Kürze alle Brüche vollständig. Addiere dann. ${RESULT_RULE}`,
          [
            text(...fr.flatMap(([x, y], i) => (i === 0 ? [F(x, y)] : [" + ", F(x, y)]))),
            text("= ", ...ps.flatMap((p, i) => { const g = fracGapM(p, d, { num: [mistake(fr[i][0], "Kürze: Teile Zähler und Nenner durch dieselbe Zahl.")], den: [mistake(fr[i][1], "Kürze: Teile Zähler und Nenner durch dieselbe Zahl.")] }); return i === 0 ? [g] : [" + ", g]; }), " = ", resultGap(r, d)),
          ],
          "Kürze jeden Bruch so weit wie möglich. Dann haben alle denselben Nenner.",
          `${fr.map(([x, y]) => fs(x, y)).join(" + ")} = ${ps.map((p) => fs(p, d)).join(" + ")} = ${simplifyTail(r, d)}`,
        ),
        step(
          "Warum darf man die Brüche vor dem Rechnen kürzen?",
          [choiceK1b(rng, ["Weil Kürzen den Wert des Bruchs nicht ändert – die Brüche bleiben gleich groß."], ["Weil der Bruch dadurch kleiner wird.", "Weil man nur vor der Addition kürzen darf."])],
          "Was macht das Teilen von Zähler und Nenner mit dem Wert?",
          "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt, der Wert des Bruchs bleibt gleich. Deshalb darf man zuerst kürzen und dann rechnen.",
        ),
      ],
    };
  }
  let d = 0, p = 0, q = 0, k1 = 1, k2 = 1;
  for (let attempt = 0; attempt < 300; attempt++) {
    d = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10]);
    p = pick(rng, coprimeTo(d, 1, d - 1));
    q = pick(rng, coprimeTo(d, 1, d - 1));
    if (!plus && p <= q) continue;
    if (level === 1) { k1 = randInt(rng, 2, 6); k2 = 1; }
    else if (level === 2) { [k1, k2] = sample(rng, [2, 3, 4, 5, 6, 7], 2); }
    else { const big = pick(rng, [[25, 50], [50, 100], [20, 50], [25, 100], [30, 60], [40, 80]]); [k1, k2] = rng() < 0.5 ? big : [big[1], big[0]]; }
    if (d * Math.max(k1, k2) > (level === 3 ? 999 : 90)) continue;
    if (level === 3 && d * Math.min(k1, k2) < 100) continue;
    break;
  }
  const r = plus ? p + q : p - q;
  const swap = level === 1 && plus && rng() < 0.5;
  const A: [number, number] = [p * k1, d * k1];
  const B: [number, number] = [q * k2, d * k2];
  const first = swap ? B : A;
  const second = swap ? A : B;
  const firstRed: [number, number] = swap ? [q, d] : [p, d];
  const secondRed: [number, number] = swap ? [p, d] : [q, d];
  // Zwischenstufen des Kürzens (nur einmal oder nur teilweise geteilt) als gezielte Karten
  const partials = (orig: [number, number], red: [number, number]): { num: Mistake[]; den: Mistake[] } => {
    const g = gcd(orig[0], orig[1]);
    const out: { num: Mistake[]; den: Mistake[] } = { num: [], den: [] };
    for (const t of range(2, g - 1)) {
      if (g % t !== 0) continue;
      const n = orig[0] / t;
      const dd = orig[1] / t;
      if ((n === red[0] && dd === red[1]) || !Number.isInteger(n) || !Number.isInteger(dd)) continue;
      const card = { message: "Nur einmal geteilt reicht nicht – kürze weiter, bis Zähler und Nenner keinen gemeinsamen Teiler mehr haben.", why: "Nach dem Teilen haben Zähler und Nenner noch einen gemeinsamen Teiler.", tag: "nicht vollständig gekürzt", next: "Suche einen Teiler, der Zähler und Nenner noch teilt, und kürze weiter.", short: "Hier geht das Kürzen noch weiter." };
      out.num.push({ ...mistake(n, card.message), ...card });
      out.den.push({ ...mistake(dd, card.message), ...card });
    }
    return out;
  };
  const redGap = (orig: [number, number], red: [number, number]): Inline =>
    orig[1] === red[1]
      ? fracGapM(red[0], red[1], { num: [mistake(Math.round(orig[0] / 1), "Dieser Bruch lässt sich nicht kürzen – er bleibt, wie er ist.")].filter((mm) => mm.value !== red[0]) })
      : fracGapM(red[0], red[1], {
        num: [{ ...mistake(orig[0], "Diesen Bruch musst du noch kürzen."), why: "Zähler und Nenner haben noch einen gemeinsamen Teiler.", tag: "nicht vollständig gekürzt", next: "Teile Zähler und Nenner so weit wie möglich.", short: "Dieser Bruch ist noch nicht vollständig gekürzt." }, ...partials(orig, red).num],
        den: [{ ...mistake(orig[1], "Diesen Bruch musst du noch kürzen."), why: "Zähler und Nenner haben noch einen gemeinsamen Teiler.", tag: "nicht vollständig gekürzt", next: "Teile Zähler und Nenner so weit wie möglich.", short: "Dieser Bruch ist noch nicht vollständig gekürzt." }, ...partials(orig, red).den],
      });
  const task = text(F(first[0], first[1]), opSign(plus), F(second[0], second[1]));
  const fFirst = first[1] / firstRed[1];
  const fSecond = second[1] / secondRed[1];
  const kuerzStep = retry(step(
    level === 1 ? "Kürze so, dass beide Brüche den gleichen Nenner haben. Einer der Brüche bleibt, wie er ist." : "Kürze beide Brüche vollständig.",
    [task, text("= ", redGap(first, firstRed), opSign(plus), redGap(second, secondRed))],
    level === 1 ? `Vergleiche die Nenner ${first[1]} und ${second[1]}. Welcher Bruch lässt sich so kürzen, dass beide Nenner gleich werden?` : level === 2 ? `Welche größte Zahl teilt ${first[0]} und ${first[1]}? Welche größte Zahl teilt ${second[0]} und ${second[1]}?` : `Welche Zahl teilt ${first[0]} und ${first[1]}? Prüfe dann ${second[0]} und ${second[1]}.`,
    `${fs(A[0], A[1])} = ${fs(p, d)}${B[1] !== d ? `, ${fs(B[0], B[1])} = ${fs(q, d)}` : ""}`,
  ), fFirst > 1 && fSecond > 1
    ? `Teile Zähler und Nenner von ${fs(first[0], first[1])} durch ${fFirst} und von ${fs(second[0], second[1])} durch ${fSecond}. Der Wert bleibt gleich.`
    : fFirst > 1
      ? `Teile Zähler und Nenner von ${fs(first[0], first[1])} durch ${fFirst}. Der andere Bruch bleibt zunächst, wie er ist.`
      : `Teile Zähler und Nenner von ${fs(second[0], second[1])} durch ${fSecond}. Der andere Bruch bleibt zunächst, wie er ist.`);
  const calc = retry(step(
    `${plus ? "Addiere" : "Subtrahiere"} jetzt. ${RESULT_RULE}`,
    [text(F(firstRed[0], d), opSign(plus), F(secondRed[0], d), " = ", resultGap(r, d, { den: [mistake(plus ? 2 * d : 0, plus ? DEN_ADDED : DEN_SUBBED)] }))],
    `Beide Brüche haben jetzt den Nenner ${d}. Was rechnest du mit ${firstRed[0]} und ${secondRed[0]}?`,
    `${fs(firstRed[0], d)}${opSign(plus)}${fs(secondRed[0], d)} = ${simplifyTail(r, d)}`,
  ), `Oben stehen ${firstRed[0]} und ${secondRed[0]}. Rechne ${firstRed[0]} ${plus ? "+" : MINUS} ${secondRed[0]}, unten bleibt ${d}.`);
  if (level === 3) {
    return {
      steps: [
        retry(step(
          `Kürze zuerst beide Brüche vollständig. ${plus ? "Addiere" : "Subtrahiere"} dann. ${RESULT_RULE}`,
          [task, text("= ", redGap(first, firstRed), opSign(plus), redGap(second, secondRed), " = ", resultGap(r, d))],
          `Welche Zahl teilt ${A[0]} und ${A[1]}? Prüfe dann ${B[0]} und ${B[1]}.`,
          `${fs(A[0], A[1])} = ${fs(p, d)}, ${fs(B[0], B[1])} = ${fs(q, d)}; ${fs(p, d)}${opSign(plus)}${fs(q, d)} = ${simplifyTail(r, d)}`,
        ), `Teile Zähler und Nenner von ${fs(A[0], A[1])} durch ${A[1] / d} und von ${fs(B[0], B[1])} durch ${B[1] / d}. Danach haben beide denselben Nenner.`),
        step(
          "Warum darf man die Brüche vor dem Rechnen kürzen?",
          [choiceK1b(rng, ["Weil Kürzen den Wert des Bruchs nicht ändert – die Brüche bleiben gleich groß."], ["Weil der Bruch dadurch kleiner wird.", "Weil man nur vor der Addition kürzen darf."])],
          "Was macht das Teilen von Zähler und Nenner mit dem Wert?",
          "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt, der Wert des Bruchs bleibt gleich. Deshalb darf man zuerst kürzen und dann rechnen.",
        ),
      ],
    };
  }
  return { steps: [kuerzStep, calc] };
}

// bruch-add-gemischt-gleichnamig ---------------------------------------------

function gemischtGleichnamig(level: Level, rng: Rng): Draft {
  let n = 0;
  if (level === 1) {
    let a = 0, b = 0;
    n = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const pair = pickPair(rng, n - 1, (x, y) => x + y < n && gcd(x + y, n) === 1 && gcd(x, n) === 1 && gcd(y, n) === 1);
    if (!pair) return gemischtGleichnamig(level, rng);
    [a, b] = pair;
    const w1 = randInt(rng, 1, 6);
    const w2 = randInt(rng, 1, 5);
    return {
      steps: [retry(step(
        "Addiere erst die Ganzen, dann die Bruchteile.",
        [
          text(F(a, n, w1), " + ", F(b, n, w2)),
          text("Ganze: ", `${w1} + ${w2} = `, num(w1 + w2, { width: 2 })),
          text("Bruchteile: ", F(a, n), " + ", F(b, n), " = ", fracGapM(a + b, n, { den: [mistake(2 * n, DEN_ADDED)] })),
          text("Ergebnis: ", F(num(a + b, { width: 2 }), num(n, { width: 2, mistakes: [mistake(2 * n, DEN_ADDED)] }), num(w1 + w2, { width: 2 }))),
        ],
        `Zuerst die Ganzen: ${w1} und ${w2}. Was machst du dann mit ${fs(a, n)} und ${fs(b, n)}?`,
        `${w1} + ${w2} = ${w1 + w2}; ${fs(a, n)} + ${fs(b, n)} = ${fs(a + b, n)} → ${w1 + w2} ${fs(a + b, n)}`,
      ), `Bei den Bruchteilen stehen ${a} und ${b} über dem Nenner ${n}. Zähle sie zusammen, unten bleibt ${n}.`)],
    };
  }
  if (level === 2) {
    let a = 0, b = 0;
    n = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12]);
    [a, b] = pickPair(rng, n - 1, (x, y) => x + y > n && gcd(x + y - n, n) === 1 && gcd(x, n) === 1 && gcd(y, n) === 1) ?? [n - 1, n - 1];
    if (gcd(a + b - n, n) !== 1) return gemischtGleichnamig(level, rng);
    const w1 = randInt(rng, 1, 7);
    const w2 = randInt(rng, 1, 5);
    const total = (w1 + w2) * n + a + b;
    return {
      steps: [retry(step(
        `Addiere. ${RESULT_RULE}`,
        [text(F(a, n, w1), " + ", F(b, n, w2), " = ", resultGap(total, n, {
          whole: [mistake(w1 + w2, `Die Bruchteile ${fs(a, n)} + ${fs(b, n)} ergeben mehr als ein Ganzes.`)],
          num: [mistake(a + b, `${fs(a + b, n)} ist mehr als ein Ganzes. Schreibe es als 1 ${fs(a + b - n, n)}.`)],
          den: [mistake(2 * n, DEN_ADDED)],
        }))],
        `Die Bruchteile ${fs(a, n)} und ${fs(b, n)} ergeben zusammen mehr als 1. Was machst du mit dem Ganzen, das zu viel ist?`,
        `${w1} + ${w2} = ${w1 + w2}; ${fs(a, n)} + ${fs(b, n)} = ${fs(a + b, n)} = 1 ${fs(a + b - n, n)} → ${w1 + w2 + 1} ${fs(a + b - n, n)}`,
      ), `Bei den Bruchteilen stehen ${a} und ${b} über ${n}. ${a} + ${b} ist größer als ${n}, daraus wird 1 Ganzes und ein Rest.`)],
    };
  }
  let a = 0, b = 0;
  n = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12]);
  [a, b] = pickPair(rng, n - 1, (x, y) => x < y && gcd(n + x - y, n) === 1 && gcd(x, n) === 1 && gcd(y, n) === 1) ?? [0, 0];
  if (a === 0) return gemischtGleichnamig(level, rng);
  const w2 = randInt(rng, 1, 5);
  const w1 = w2 + randInt(rng, 1, 4);
  const total = (w1 - w2) * n + a - b;
  const borrow = { why: "Die Bruchteile lassen sich nicht direkt subtrahieren, weil der obere kleiner ist; ein Ganzes wird in gleich große Teile zerlegt.", tag: "entbündeln", next: "Zerlege ein Ganzes der gemischten Zahl in lauter gleiche Teile und zähle sie zum oberen Bruchteil.", short: "Entbündle ein Ganzes und subtrahiere dann die Bruchteile." };
  return {
    steps: [
      retry(step(
        `Subtrahiere. ${RESULT_RULE}`,
        [text(F(a, n, w1), ` ${MINUS} `, F(b, n, w2), " = ", resultGap(total, n, {
          whole: [{ ...mistake(w1 - w2, `${fs(a, n)} ${MINUS} ${fs(b, n)} geht nicht. Entbündle ein Ganzes: ${w1} ${fs(a, n)} = ${w1 - 1} ${fs(n + a, n)}.`), ...borrow }],
          num: [{ ...mistake(b - a, `Du hast ${fs(b, n)} ${MINUS} ${fs(a, n)} gerechnet. Entbündle lieber ein Ganzes: ${w1} ${fs(a, n)} = ${w1 - 1} ${fs(n + a, n)}.`), ...borrow }, mistake(10 + a - b, `Ein Ganzes sind ${n} ${DEN_WORD[n]}, nicht 10.`)],
          nat: [],
        }))],
        `Vergleiche ${fs(a, n)} und ${fs(b, n)}. Woher nimmst du die fehlenden ${DEN_WORD[n]}, wenn der obere Bruchteil kleiner ist?`,
        `${w1} ${fs(a, n)} = ${w1 - 1} ${fs(n + a, n)}; ${w1 - 1} ${fs(n + a, n)} ${MINUS} ${w2} ${fs(b, n)} = ${qText(total, n)}`,
      ), `Unten stehen ${a} und ${b} von ${n}. ${a} reicht nicht für ${b}, also tauschst du ein Ganzes in ${n} ${DEN_WORD[n]} und zählst sie zu ${a}.`),
      step(
        "Warum muss man beim Subtrahieren ein Ganzes entbündeln?",
        [choiceK1b(rng, ["Weil der obere Bruchteil kleiner ist als der abzuziehende – das Ganze wird in gleich große Teile getauscht."], ["Weil die Ganzen immer zuerst subtrahiert werden.", "Weil der Nenner beim Subtrahieren verändert wird."])],
        "Vergleiche die beiden Bruchteile. Welcher ist größer?",
        // Brückensatz zum schriftlichen Subtrahieren (Verfahrenswahl sub): Ergänzen-Kinder kennen das Wort „entbündeln“ von dort nicht
        `Der obere Bruchteil ist kleiner als der abzuziehende. Deshalb wird ein Ganzes in lauter Nenner-Teile getauscht, damit der Bruchteil groß genug wird. ${bySub("„Entbündeln“ heißt genau das: ein Ganzes in gleich große Teile umtauschen – so wie man 1 Euro in 100 Cent wechselt.", "Das kennst du vom schriftlichen Minus: Dort entbündelst du 1 Zehner in 10 Einer.")}`,
      ),
    ],
  };
}

// bruch-add-luecke-gleichnamig --------------------------------------------------

function lueckeGleichnamig(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = randInt(rng, 5, 12);
    const plus = rng() < 0.6;
    const x = randInt(rng, 1, n - 2);
    const a = randInt(rng, 1, n - 1 - x);
    const c = a + x;
    const pos = rng() < 0.5 ? 0 : 1;
    const g = num(x, { width: 2, mistakes: [mistake(c + a, "Probe: Setze deine Zahl ein. Stimmt die Rechnung dann?")] });
    const parts: Inline[] = plus
      ? (pos === 0 ? [F(g, n), " + ", F(a, n), " = ", F(c, n)] : [F(a, n), " + ", F(g, n), " = ", F(c, n)])
      : [F(c, n), ` ${MINUS} `, F(g, n), " = ", F(a, n)];
    return {
      steps: [step(
        "Welcher Zähler fehlt?",
        [text(...parts)],
        `Beide Brüche haben den Nenner ${n}. Probiere einen Zähler in der Lücke und prüfe die Rechnung.`,
        plus ? `${c} ${MINUS} ${a} = ${x}, also ${fs(x, n)}` : `${c} ${MINUS} ${a} = ${x}, also ${fs(x, n)}`,
      )],
    };
  }
  if (level === 2) {
    const n = pick(rng, [3, 4, 5, 6, 8, 9, 10, 12]);
    const kind = pick(rng, ["eins", "eins", "gemischt", "unecht"]);
    if (kind === "eins") {
      const a = randInt(rng, 1, n - 1);
      return {
        steps: [step(
          "Ergänze bis 1. Welcher Zähler fehlt?",
          [text(F(a, n), " + ", F(num(n - a, { width: 2, mistakes: [mistake(n, `Das ganze Ganze sind ${n} ${DEN_WORD[n]}. ${a} davon sind schon da.`), mistake(a, "Probe: Setze ein. Ergibt das wirklich 1?")] }), n), " = 1")],
          `1 = ${n}/${n}. Was rechnest du mit ${n} und ${a}?`,
          `1 = ${fs(n, n)}; ${n} ${MINUS} ${a} = ${n - a} → ${fs(n - a, n)}`,
        )],
      };
    }
    if (kind === "gemischt") {
      const w = randInt(rng, 1, 5);
      const a = randInt(rng, 1, n - 1);
      return {
        steps: [step(
          "Ergänze bis zur nächsten natürlichen Zahl. Welcher Zähler fehlt?",
          [text(F(a, n, w), " + ", F(num(n - a, { width: 2, mistakes: [mistake(n, `${a} ${DEN_WORD[n]} sind schon da.`)] }), n), ` = ${w + 1}`)],
          `${w} ${fs(a, n)} bis ${w + 1}: Wie viele ${DEN_WORD[n]} fehlen?`,
          `${w} ${fs(a, n)} + ${fs(n - a, n)} = ${w} ${fs(n, n)} = ${w + 1}`,
        )],
      };
    }
    const target = randInt(rng, 2, 4);
    const a = pick(rng, range((target - 1) * n + 1, target * n - 1).filter((v) => gcd(v, n) === 1));
    return {
      steps: [step(
        "Welcher Zähler fehlt?",
        [text(F(a, n), " + ", F(num(target * n - a, { width: 2, mistakes: [mistake(target - 1, `Rechne in ${DEN_WORD[n]}: ${target} = ${target * n}/${n}.`)] }), n), ` = ${target}`)],
        `Schreibe ${target} als Bruch mit dem Nenner ${n}.`,
        `${target} = ${fs(target * n, n)}; ${target * n} ${MINUS} ${a} = ${target * n - a} → ${fs(target * n - a, n)}`,
      )],
    };
  }
  // Stufe 3: freie Lösung mit Wertprüfung (zweiter Bruch zu vorgegebenem ersten Bruch und Differenz)
  if (rng() < 0.3) {
    const n = pick(rng, [5, 6, 8, 9, 10, 12]);
    const k = pick(rng, coprimeTo(n, 1, n - 2));
    const A = randInt(rng, k + 1, n - 1);
    const x1 = A - k;
    const x2 = A + k;
    const gap = num(x1, { width: 2, accept: `x = ${x1} or x = ${x2}`, mistakes: [mistake(A, "Probe: Dann wären beide Brüche gleich groß – die Differenz wäre 0."), mistake(0, "Probe: Mit 0 als Zähler stimmt die Differenz nicht.")] });
    return {
      steps: [step(
        "Der erste Bruch ist vorgegeben. Ergänze einen zweiten Bruch mit demselben Nenner, sodass die Differenz der beiden Brüche die angegebene Zahl ist.",
        [text("Erster Bruch: ", F(A, n), "     Differenz: ", F(k, n), "     Zweiter Bruch: ", F(gap, n))],
        `Der erste Bruch ist ${fs(A, n)}, die Differenz ${fs(k, n)}. Welchen Zähler musst du abziehen oder dazuzählen?`,
        `Probe: ${fs(A, n)} ${MINUS} ${fs(x1, n)} = ${fs(k, n)}; auch ${fs(x2, n)} ${MINUS} ${fs(A, n)} = ${fs(k, n)}.`,
      )],
    };
  }
  // Stufe 3: fehlender Minuend, auch gemischte Zahlen
  const n = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12]);
  if (rng() < 0.45) {
    const b = randInt(rng, 1, n - 1);
    const c = randInt(rng, 1, n - 1);
    const x = b + c;
    return {
      steps: [step(
        "Welcher Zähler fehlt?",
        [text(F(num(x, { width: 2, mistakes: [mistake(Math.abs(c - b), "Probe: Setze deine Zahl ein. Von dem gesuchten Bruch wird etwas abgezogen – er muss größer sein als das Ergebnis.")] }), n), ` ${MINUS} `, F(b, n), " = ", F(c, n))],
        `Das Ergebnis ist ${fs(c, n)}, abgezogen wird ${fs(b, n)}. Rechne rückwärts: Addiere ${fs(b, n)} zum Ergebnis.`,
        `${fs(c, n)} + ${fs(b, n)} = ${fs(x, n)}`,
      )],
    };
  }
  const w2 = randInt(rng, 1, 4);
  const w3 = randInt(rng, 1, 4);
  const b = pick(rng, coprimeTo(n, 1, n - 1));
  const c = pick(rng, coprimeTo(n, 1, n - 1));
  if ((b + c) % n !== 0 && gcd((b + c) % n, n) !== 1) return lueckeGleichnamig(level, rng);
  const total = (w2 + w3) * n + b + c;
  const W = Math.floor(total / n);
  const R = total % n;
  const minuend: Inline = R === 0
    ? num(W, { width: 2 })
    : F(num(R, { width: 2, mistakes: [mistake(b + c, `${fs(b + c, n)} ist mehr als ein Ganzes – rechne es in die Ganzen um.`)] }), n, num(W, { width: 2, mistakes: [mistake(w2 + w3, `Die Bruchteile ergeben zusammen mehr als ein Ganzes.`), mistake(Math.abs(w3 - w2), "Rechne rückwärts: Addiere statt zu subtrahieren.")] }));
  return {
    steps: [step(
      R === 0 ? "Welche Zahl fehlt?" : "Welche gemischte Zahl fehlt? Ergänze Ganze und Zähler.",
      [text(minuend, ` ${MINUS} `, F(b, n, w2), " = ", F(c, n, w3))],
      `Das Ergebnis ist ${w3} ${fs(c, n)}, abgezogen wurde ${w2} ${fs(b, n)}. Mit welcher Rechnung kommst du zur oberen Zahl?`,
      `${w3} ${fs(c, n)} + ${w2} ${fs(b, n)} = ${w2 + w3} ${fs(b + c, n)}${b + c >= n ? ` = ${mixedRaw(total, n)}` : ""}`,
    )],
  };
}

// Bilder für den Lösungsweg der Passt-Fragen ---------------------------------------
// Diese Bilder zeigen die Summe (bzw. ob es passt) und stehen deshalb nur im Lösungsweg. Der Generator legt sie am Schritt
// unter SOLVED_SHOW ab; nach der Ergänzung des Lösungswegs (completeF6Blocks) hängt solvedShows sie an die letzte Zeile.

const SOLVED_SHOW = "__solvedShow";
type WithSolved = Step & { [SOLVED_SHOW]?: Content[] };
const withSolved = (source: Step, show: Content[]): Step => ({ ...source, [SOLVED_SHOW]: show } as WithSolved);
function solvedShows<T extends { steps: Step[] }>(task: T): T {
  if (!task.steps.some((item) => (item as WithSolved)[SOLVED_SHOW])) return task;
  return { ...task, steps: task.steps.map((item) => {
    const { [SOLVED_SHOW]: show, ...rest } = item as WithSolved;
    if (!show || !rest.worked?.length) return rest;
    return { ...rest, worked: rest.worked.map((line, i, all) => (i === all.length - 1 ? { ...line, show: [...(line.show ?? []), ...show] } : line)) };
  }) };
}

const BOX_COLORS: PartColor[] = ["yellow", "blue", "coral"];
/** Regalbrett und Kisten maßstäblich: oben das Brett (Länge cap), darunter die Kisten aneinandergereiht (Breiten values) */
function shelfShow(cap: number, widths: number[], texts: string[], total: string): Content {
  const sum = widths.reduce((a, b) => a + b, 0);
  return { t: "share", shape: "bar", common: true, wholes: [
    { label: "Brett", total: cap, braces: [{ label: `${cap} m` }] },
    { label: "Kisten", total: sum, segs: widths.map((n, i) => ({ n, color: BOX_COLORS[i % 3], text: texts[i] })), braces: [{ label: total, side: "bottom" }] },
  ] };
}
/** Pizza (8 Stücke) bzw. Blechkuchen (12 Stücke) mit den Wünschen der drei Kinder; reicht eins nicht, ein zweites daneben */
function wishesShow(kind: "pizza" | "kuchen", n: number, parts: number[], names: string[]): Content {
  const wholes: ShareSeg[][] = [[]];
  let room = n;
  parts.forEach((p, i) => {
    let left = p;
    while (left > 0) {
      if (room === 0) { wholes.push([]); room = n; }
      const take = Math.min(left, room);
      wholes[wholes.length - 1].push({ n: take, color: BOX_COLORS[i], label: names[i] });
      left -= take; room -= take;
    }
  });
  const word = kind === "pizza" ? "Pizza" : "Blech";
  return kind === "pizza"
    ? { t: "share", shape: "circle", wholes: wholes.map((segs, i) => ({ look: "pizza" as const, parts: n, segs, ...(wholes.length > 1 ? { label: `${i + 1}. ${word}` } : {}) })) }
    : { t: "share", shape: "rect", wholes: wholes.map((segs, i) => ({ cols: 4, rows: 3, segs, ...(wholes.length > 1 ? { label: `${i + 1}. ${word}` } : {}) })) };
}

// bruch-add-gleichnamig-sachaufgaben ------------------------------------------

interface Share1 { key: string; n: number[]; intro: (a: string, b: string, x: string, y: string) => string; q: string; rest?: string; what: string }

const SHARE_CTX: Share1[] = [
  { key: "pizza", n: [8], intro: (a, b, x, y) => `Eine Pizza ist in 8 gleich große Stücke geschnitten. ${x} isst ${a} der Pizza, ${y} isst ${b}.`, q: "Welcher Anteil der Pizza ist gegessen?", rest: "Welcher Anteil der Pizza ist noch übrig?", what: "der Pizza" },
  { key: "kuchen", n: [12], intro: (a, b) => `Beim Schulfest wird ein Blechkuchen in 12 Stücke geteilt. In der ersten Pause werden ${a} des Kuchens verkauft, in der zweiten ${b}.`, q: "Welcher Anteil des Kuchens ist verkauft?", rest: "Welcher Anteil des Kuchens ist noch da?", what: "des Kuchens" },
  { key: "buch", n: [10], intro: (a, b, x) => `${x} liest ein Buch. Am Samstag schafft ${x} ${a} des Buchs, am Sonntag ${b}.`, q: "Welcher Anteil des Buchs ist gelesen?", rest: "Welcher Anteil des Buchs fehlt noch?", what: "des Buchs" },
  { key: "zaun", n: [5, 6, 7], intro: (a, b) => `Familie Petersen streicht ihren Gartenzaun. Am Freitag schaffen sie ${a} des Zauns, am Samstag ${b}.`, q: "Welcher Anteil des Zauns ist gestrichen?", rest: "Welcher Anteil des Zauns muss noch gestrichen werden?", what: "des Zauns" },
  { key: "radtour", n: [5, 7, 9], intro: (a, b) => `Die Klasse 6b fährt mit dem Rad zum Steinhuder Meer. Bis zur ersten Pause schafft sie ${a} der Strecke, bis zur zweiten Pause noch ${b}.`, q: "Welchen Anteil der Strecke hat die Klasse geschafft?", rest: "Welcher Anteil der Strecke liegt noch vor der Klasse?", what: "der Strecke" },
  { key: "beet", n: [6, 9], intro: (a, b) => `Im Schulgarten wachsen auf ${a} des Beets Möhren und auf ${b} des Beets Radieschen.`, q: "Welcher Anteil des Beets ist bepflanzt?", rest: "Welcher Anteil des Beets ist noch frei?", what: "des Beets" },
  { key: "puzzle", n: [10, 8], intro: (a, b, x, y) => `${x} und ${y} legen ein Puzzle. ${x} legt ${a} des Puzzles, ${y} legt ${b}.`, q: "Welcher Anteil des Puzzles ist fertig?", rest: "Welcher Anteil des Puzzles fehlt noch?", what: "des Puzzles" },
  { key: "saft", n: [4, 8], intro: (a, b, x) => `${x} mischt in einer Karaffe ${a} l Orangensaft und ${b} l Mineralwasser.`, q: "Wie viel Liter sind in der Karaffe?", what: "l" },
  { key: "wanderung", n: [4, 5], intro: (a, b) => `Auf dem Weg zum Aussichtsturm im Harz geht die Gruppe erst ${a} km durch den Wald und dann ${b} km über eine Wiese.`, q: "Wie viele Kilometer ist die Gruppe gegangen?", what: "km" },
];

interface Qty3 { key: string; unit: string; dens: number[]; intro: (x: string, items: string[]) => string; items: string[]; q: string; /** realistischer Bereich je Angabe (in Einheiten) */ lo: number; hi: number }

const QTY3_CTX: Qty3[] = [
  { key: "einkauf", lo: 0.25, hi: 3, unit: "kg", dens: [4, 2], intro: (x, it) => `${x} kauft auf dem Wochenmarkt ${it[0]} Äpfel, ${it[1]} Kartoffeln und ${it[2]} Möhren.`, items: [], q: "Wie viel Kilogramm sind das zusammen?" },
  { key: "training", lo: 0.75, hi: 2, unit: "h", dens: [4, 2], intro: (x, it) => `${x} trainiert Handball: am Montag ${it[0]}, am Mittwoch ${it[1]} und am Freitag ${it[2]}.`, items: [], q: "Wie viele Stunden sind das in der Woche?" },
  { key: "wandern", lo: 1.5, hi: 5, unit: "km", dens: [4, 2], intro: (_x, it) => `Auf einer Wanderung durch die Lüneburger Heide geht die Gruppe am Vormittag ${it[0]}, nach dem Picknick ${it[1]} und am Abend noch ${it[2]}.`, items: [], q: "Wie viele Kilometer ist die Gruppe gewandert?" },
  { key: "bowle", lo: 0.25, hi: 2, unit: "l", dens: [4, 2, 8], intro: (x, it) => `Für die Klassenparty mischt ${x} ${it[0]} Apfelsaft, ${it[1]} Traubensaft und ${it[2]} Sprudel.`, items: [], q: "Wie viele Liter Saftschorle sind das?" },
  { key: "mehl", lo: 0.25, hi: 2, unit: "kg", dens: [4, 8], intro: (_x, it) => `Die Bäckerei-AG braucht für drei Rezepte ${it[0]}, ${it[1]} und ${it[2]} Mehl.`, items: [], q: "Wie viel Kilogramm Mehl sind das zusammen?" },
  { key: "hausaufgaben", lo: 0.25, hi: 0.75, unit: "h", dens: [4], intro: (x, it) => `${x} macht Hausaufgaben: ${it[0]} für Mathe, ${it[1]} für Englisch und ${it[2]} für Deutsch.`, items: [], q: "Wie viele Stunden sind das zusammen?" },
  { key: "stoff", lo: 0.75, hi: 3, unit: "m", dens: [4, 8], intro: (x, it) => `Für die Theater-AG schneidet ${x} drei Stoffbahnen zu: ${it[0]}, ${it[1]} und ${it[2]}.`, items: [], q: "Wie viel Meter Stoff sind das zusammen?" },
];

/** Größe mit Bruch als Text: „1 3/4 kg“ bzw. „3/4 h“ */
const qtyText = (n: number, d: number, unit: string) => `${mixedRaw(n, d)} ${unit}`;

function gleichnamigSach(level: Level, rng: Rng): Draft {
  const [x, y] = sample(rng, NAMES, 2);
  if (level === 1) {
    const c = pick(rng, SHARE_CTX);
    const n = pick(rng, c.n);
    const plus = !c.rest || rng() < 0.6;
    const isUnit = c.what === "l" || c.what === "km";
    // Mengen (l, km): zusammen mehr als 1, sonst entstehen Mini-Mengen wie 1/10 l; Anteile: zusammen weniger als 1
    const [a, b] = pickPair(rng, n - 1, (u, v) => (isUnit ? u + v > n && (u + v) % n !== 0 : u + v < n) && gcd(u, n) === 1 && gcd(v, n) === 1)!;
    const r = plus ? a + b : n - a - b;
    const res = resultGap(r, n, { den: [mistake(2 * n, DEN_ADDED)], num: plus ? [] : [mistake(a + b, "Das ist der Anteil, der schon weg ist. Gefragt ist der Rest.")] });
    const op = () => sel(["+", MINUS], plus ? 0 : 1);
    const line: Inline[] = plus ? [F(a, n), " ", op(), " ", F(b, n), " = ", res] : ["1 ", op(), " ", F(a, n), " ", op(), " ", F(b, n), " = ", res];
    if (isUnit) line.push(` ${c.what}`);
    return {
      context: "anteil: " + c.key,
      intro: [textR(c.intro(`${a}/${n}`, `${b}/${n}`, x, y))],
      steps: [retry(step(
        `${plus ? c.q : c.rest!} Wähle ${plus ? "das Rechenzeichen" : "die Rechenzeichen"} und rechne.`,
        [text(...line)],
        plus ? `Beide Angaben haben den Nenner ${n}. ${isUnit ? "Wird die Menge" : `Wird der Anteil ${c.what}`} dadurch größer oder kleiner?` : `Das Ganze ist 1 = ${n}/${n}. Was wird davon weggenommen?`,
        plus
          ? isUnit
            ? `${a}/${n} ${c.what} + ${b}/${n} ${c.what} = ${simplifyTail(r, n)} ${c.what}`
            : `${a}/${n} + ${b}/${n} = ${simplifyTail(r, n)}`
          : `${n}/${n} ${MINUS} ${a}/${n} ${MINUS} ${b}/${n} = ${simplifyTail(r, n)}`,
      ), plus
        ? `Beide Angaben haben den Nenner ${n}. Zähle ${a} + ${b}, unten bleibt ${n}.`
        : `Das Ganze sind ${n} ${DEN_WORD[n]}. Ziehe ${a} und dann ${b} davon ab.`)],
    };
  }
  if (level === 2) {
    const c = pick(rng, QTY3_CTX);
    let d = 0;
    let vals: number[] = [];
    let total = 0;
    for (let attempt = 0; attempt < 300; attempt++) {
      d = pick(rng, c.dens);
      const lo = Math.ceil(c.lo * d), hi = Math.floor(c.hi * d);
      vals = range(1, 3).map(() => randInt(rng, lo, hi)).filter((v) => v % d !== 0 && gcd(v % d, d) === 1);
      if (vals.length < 3) continue;
      if (c.hi > 1 && vals.filter((v) => v > d).length < 1) continue;
      total = vals.reduce((s, v) => s + v, 0);
      if (total % d === 0) continue;
      break;
    }
    const items = vals.map((v) => qtyText(v, d, c.unit));
    return {
      context: "menge: " + c.key,
      intro: [textR(c.intro(x, items))],
      steps: [retry(step(
        `${c.q} ${RESULT_RULE}`,
        [text(...vals.flatMap((v, i) => (i === 0 ? [qInline(v, d)] : [" + ", qInline(v, d)])), " = ", resultGap(total, d, { den: [mistake(3 * d, DEN_ADDED)], whole: [mistake(vals.reduce((acc, v) => acc + Math.floor(v / d), 0), "Die Bruchteile ergeben zusammen mehr als ein Ganzes – das kommt zu den Ganzen dazu.")] }), ` ${c.unit}`)],
        `Erst die Ganzen, dann die Bruchteile mit dem Nenner ${d}. Wird aus den Bruchteilen ein Ganzes?`,
        `${items.join(" + ")} = ${qText(total, d)} ${c.unit}`,
      ), `Alle drei Angaben haben den Nenner ${d}. Zähle die Ganzen und die Zähler getrennt, unten bleibt ${d}.`)],
    };
  }
  // Stufe 3: Passt / reicht es?
  const kind = pick(rng, ["kanne", "pizza", "regal", "flasche", "kuchen", "eimer"]);
  if (kind === "pizza" || kind === "kuchen") {
    const n = kind === "pizza" ? 8 : 12;
    const word = DEN_WORD[n];
    const obj = kind === "pizza" ? { one: "eine Pizza", a: "Pizza", intro: "teilen sich eine Pizza", ok: "Ja, eine Pizza reicht.", no: "Nein, eine Pizza reicht nicht.", q: "Reicht eine Pizza?" }
      : { one: "ein Blech Kuchen", a: "vom Blech", intro: "möchten ein Blech Kuchen mit 12 gleich großen Stücken aufteilen", ok: "Ja, ein Blech reicht.", no: "Nein, ein Blech reicht nicht.", q: "Reicht ein Blech?" };
    let parts: number[] = [];
    do parts = range(1, 3).map(() => randInt(rng, 1, n === 8 ? 4 : 6)); while (parts.reduce((acc, v) => acc + v, 0) === n);
    const tot = parts.reduce((acc, v) => acc + v, 0);
    const ok = tot <= n;
    const [p1, p2, p3] = sample(rng, NAMES, 3);
    const answer = choiceK1b(rng, [ok ? obj.ok : obj.no], [ok ? obj.no : obj.ok]);
    const decision = withCards(answer, [ok
      ? { option: obj.no, message: `Zusammen sind es ${qText(tot, n)} – weniger als ein Ganzes.`, why: `Die drei möchten zusammen weniger als ${n}/${n}.`, tag: "Vergleich", next: `Vergleiche ${qText(tot, n)} mit dem Ganzen.` }
      : { option: obj.ok, message: `Zusammen sind es ${qText(tot, n)} – mehr als ein Ganzes.`, why: `Die drei möchten zusammen mehr als ${n}/${n}.`, tag: "Vergleich", next: `Vergleiche ${qText(tot, n)} mit dem Ganzen.` }]);
    return {
      context: "passt: " + kind,
      intro: [textR(`${p1}, ${p2} und ${p3} ${obj.intro}. ${p1} möchte ${parts[0]}/${n}, ${p2} ${parts[1]}/${n} und ${p3} ${parts[2]}/${n} ${kind === "pizza" ? "der Pizza" : "des Kuchens"}.`)],
      steps: [
        withSolved(retry(step(`Wie viel wollen die drei zusammen? ${RESULT_RULE}`, [text(F(parts[0], n), " + ", F(parts[1], n), " + ", F(parts[2], n), " = ", resultGap(tot, n, { den: [mistake(3 * n, DEN_ADDED)] }))], `Alle drei Brüche haben den Nenner ${n}. Was zählst du zusammen?`, `${parts.join(" + ")} = ${tot} ${word}${qText(tot, n) !== `${tot}/${n}` ? ` = ${qText(tot, n)}` : ""}`), `Alle drei Brüche haben den Nenner ${n}. Zähle ${parts[0]}, ${parts[1]} und ${parts[2]} zusammen, unten bleibt ${n}.`),
          [wishesShow(kind, n, parts, [p1, p2, p3])]),
        step(obj.q, [decision],
          `Ein Ganzes sind ${n}/${n}.`,
          ok ? `${tot}/${n} ${tot === n ? "=" : "<"} ${n}/${n} – es reicht${tot < n ? `, ${n - tot}/${n} bleiben übrig` : ""}.` : `${tot}/${n} > ${n}/${n} – es fehlen ${tot - n}/${n}.`),
      ],
    };
  }
  const setups: Record<string, { cap: [number, number]; unit: string; intro: (cap: string, items: string[]) => string; q: string; d: number[] }> = {
    kanne: { cap: [2, 3], unit: "l", intro: (cap, it) => `In eine Kanne passen ${cap}. ${x} möchte ${it[0]} Tee, ${it[1]} Apfelsaft und ${it[2]} Wasser hineingießen.`, q: "Passt alles in die Kanne?", d: [4, 8] },
    flasche: { cap: [1, 2], unit: "l", intro: (cap, it) => `Die Trinkflasche von ${x} fasst ${cap}. ${x} füllt ${it[0]} Saft und ${it[1]} Wasser ein.`, q: "Passt alles in die Flasche?", d: [4, 8, 10] },
    regal: { cap: [2, 3], unit: "m", intro: (cap, it) => `Ein Regalbrett ist ${cap} lang. ${x} möchte drei Kisten nebeneinanderstellen: ${it[0]}, ${it[1]} und ${it[2]} breit.`, q: "Passen alle Kisten auf das Brett?", d: [4, 8] },
    eimer: { cap: [3, 5], unit: "l", intro: (cap, it) => `Ein Eimer fasst ${cap}. ${x} gießt ${it[0]} Wasser, ${it[1]} Blumendünger-Lösung und ${it[2]} Regenwasser hinein.`, q: "Passt alles in den Eimer?", d: [4, 8] },
  };
  const s = setups[kind];
  const d = pick(rng, s.d);
  const count = kind === "flasche" ? 2 : 3;
  const cap = randInt(rng, s.cap[0], s.cap[1]);
  let vals: number[] = [];
  let tot = 0;
  for (let attempt = 0; attempt < 300; attempt++) {
    vals = range(1, count).map(() => randInt(rng, 1, Math.min(2 * d - 1, cap * d - 1)));
    tot = vals.reduce((a, b) => a + b, 0);
    if (tot === cap * d || Math.abs(tot - cap * d) > d) continue;
    if (vals.some((v) => gcd(v % d, d) !== 1)) continue;
    break;
  }
  const items = vals.map((v) => qtyText(v, d, s.unit));
  const ok = tot <= cap * d;
  const diff = Math.abs(cap * d - tot);
  const decision = sel(["passt", "passt nicht"], ok ? 0 : 1);
  decision.mistakes = ok
    ? [{ option: 1, message: `Die Gesamtmenge ist ${qText(tot, d)} ${s.unit} – weniger als ${cap} ${s.unit}.`, why: "Die Gesamtmenge liegt unter der Füllmenge.", tag: "Vergleich", next: `Vergleiche ${qText(tot, d)} ${s.unit} mit ${cap} ${s.unit}.` }]
    : [{ option: 0, message: `Die Gesamtmenge ist ${qText(tot, d)} ${s.unit} – mehr als ${cap} ${s.unit}.`, why: "Die Gesamtmenge überschreitet die Füllmenge.", tag: "Vergleich", next: `Vergleiche ${qText(tot, d)} ${s.unit} mit ${cap} ${s.unit}.` }];
  const diffGap = resultGap(diff, d, {
    whole: [{ ...mistake(Math.floor(tot / d), `Das ist die Gesamtmenge. Gefragt ist der Unterschied zu ${cap} ${s.unit}.`), why: "Im Ergebnis der Differenz steht nur die Differenz, nicht die Gesamtmenge.", tag: "Vergleich", next: "Ziehe die kleinere Menge von der größeren ab." }],
    num: [{ ...mistake(tot % d, "Das ist der Bruchteil der Gesamtmenge. Gefragt ist der Unterschied."), why: "Die Differenz vergleicht beide Mengen; die Gesamtmenge steht schon oben.", tag: "Vergleich", next: "Rechne die Differenz der beiden Mengen aus." }],
  });
  return {
    context: "passt: " + kind,
    intro: [textR(s.intro(`${cap} ${s.unit}`, items))],
    steps: [
      retry(step(`Wie viel ist das zusammen? ${RESULT_RULE}`, [text(...vals.flatMap((v, i) => (i === 0 ? [qInline(v, d)] : [" + ", qInline(v, d)])), " = ", resultGap(tot, d), ` ${s.unit}`)],
        `Die Nenner sind ${d}. Addiere die Zähler; wie viele Ganze stecken danach im Bruchteil?`, `${items.join(" + ")} = ${qText(tot, d)} ${s.unit}`),
      `Die Nenner sind ${d}. Zähle die Zähler zusammen; aus vollen ${d} ${DEN_WORD[d]} wird ein Ganzes.`),
      ((next: Step) => (kind === "regal" ? withSolved(next, [shelfShow(cap, vals.map((v) => v / d), items, `${qText(tot, d)} ${s.unit}`)]) : next))(
        retry(step(`${s.q} Wie groß ist der Unterschied?`, [text("Es ", decision, ".   Unterschied: ", diffGap, ` ${s.unit}`)],
          `Vergleiche die Gesamtmenge mit ${cap} ${s.unit}. Wie groß ist der Unterschied?`,
          ok ? `${cap} ${s.unit} ${MINUS} ${qText(tot, d)} ${s.unit} = ${qText(diff, d)} ${s.unit} bleiben frei.` : `${qText(tot, d)} ${s.unit} ${MINUS} ${cap} ${s.unit} = ${qText(diff, d)} ${s.unit} zu viel.`),
        `Vergleiche die Gesamtmenge aus dem Schritt davor mit ${cap} ${s.unit}. Ziehe die kleinere von der größeren ab.`)),
    ],
  };
}

// ===========================================================================
// 2.2 Ungleichnamige Brüche addieren und subtrahieren
// ===========================================================================

// bruch-add-ungleichnamig-bild -------------------------------------------------

function ungleichnamigBild(level: Level, rng: Rng): Draft {
  const plus = level < 3;
  let p = 0, q = 0, a = 0, b = 0, N = 0, rN = 0;
  for (let attempt = 0; attempt < 500; attempt++) {
    if (level === 1) {
      [p, q] = pick(rng, [[2, 4], [2, 6], [2, 8], [3, 6], [4, 8], [3, 9], [2, 10], [5, 10], [4, 12], [3, 12], [6, 12]]);
      if (rng() < 0.3) [p, q] = [q, p];
      N = Math.max(p, q);
    } else {
      [p, q] = pick(rng, [[2, 3], [2, 5], [2, 7], [3, 4], [3, 5], [3, 7], [4, 5], [5, 6], [4, 7]]);
      if (rng() < 0.5) [p, q] = [q, p];
      N = p * q;
    }
    a = pick(rng, coprimeTo(p, 1, p - 1));
    b = pick(rng, coprimeTo(q, 1, q - 1));
    if (level === 3 && a === 1 && b === 1) continue;
    const A = (a * N) / p;
    const B = (b * N) / q;
    rN = plus ? A + B : A - B;
    if (rN <= 0 || rN >= N) continue;
    if (level === 1 && gcd(rN, N) !== 1) continue;
    break;
  }
  const A = (a * N) / p;
  const B = (b * N) / q;
  let items: FigureItem[];
  let width: number;
  let height: number;
  if (level === 1) {
    const w = N <= 6 ? 6 : 8;
    const fromLeft = rng() < 0.5;
    const first = stripsFigure(N, range(0, N - 1).map((i) => ((fromLeft ? i < A : i >= N - A) ? "fill" : null)), 0.5, 0.5, w, 2.5, "v");
    const second = stripsFigure(N, range(0, N - 1).map((i) => ((fromLeft ? i >= N - B : i < B) ? "fill" : null)), w + 2.5, 0.5, w, 2.5, "v");
    // die grobe Ausgangseinteilung des Streifens mit der kleineren Teilezahl als Grenzlinien zeigen
    const coarse: FigureItem[] = [];
    if (p < N) for (let k = 1; k < p; k++) coarse.push({ k: "segment", from: [0.5 + (w / p) * k, 0.5], to: [0.5 + (w / p) * k, 3] });
    if (q < N) for (let k = 1; k < q; k++) coarse.push({ k: "segment", from: [w + 2.5 + (w / q) * k, 0.5], to: [w + 2.5 + (w / q) * k, 3] });
    items = [...first, ...coarse, { k: "text", at: [w + 1.5, 1.75], text: "+" }, ...second];
    width = 2 * w + 3;
    height = 3.5;
  } else {
    // p Spalten × q Zeilen: erste Figur färbt a Spalten, zweite b Zeilen
    const W = 5;
    const H = 4;
    const cols = p;
    const rows = q;
    const left = rng() < 0.5;
    const top = rng() < 0.5;
    const first = cellsFigure(cols, rows, range(0, N - 1).map((i) => ((left ? i % cols < a : i % cols >= cols - a) ? "fill" : null)), 0.5, 0.5, W, H);
    const second = cellsFigure(cols, rows, range(0, N - 1).map((i) => ((top ? Math.floor(i / cols) < b : Math.floor(i / cols) >= rows - b) ? "fill" : null)), W + 2.5, 0.5, W, H);
    items = [...first, { k: "text", at: [W + 1.5, 0.5 + H / 2], text: plus ? "+" : MINUS }, ...second];
    width = 2 * W + 3;
    height = H + 1;
  }
  const denM = [mistake(p + q, BOTH_ADDED)];
  const line: Inline[] = [
    F(a, p), opSign(plus), F(b, q), " = ",
    level === 1 && p === N ? F(a, p) : fracGapM(A, N, { num: [mistake(a, "Du hast nur den Nenner geändert. Zähle die gefärbten kleinen Teile.")], den: level === 1 ? [] : [mistake(p, "Nutze die gemeinsame Einteilung beider Bilder.")] }),
    opSign(plus),
    level === 1 && q === N ? F(b, q) : fracGapM(B, N, { num: [mistake(b, "Du hast nur den Nenner geändert. Zähle die gefärbten kleinen Teile.")], den: level === 1 ? [] : [mistake(q, "Nutze die gemeinsame Einteilung beider Bilder.")] }),
    " = ",
    ...(level === 1 || gcd(rN, N) === 1
      ? [fracGapM(rN, N, { num: [mistake(plus ? a + b : Math.abs(a - b), plus ? BOTH_ADDED : BOTH_SUBBED)], den: plus ? denM : [] })]
      : [fracGapM(rN, N, { num: [mistake(plus ? a + b : Math.abs(a - b), plus ? BOTH_ADDED : BOTH_SUBBED)], den: plus ? denM : [] }), " = ", resultGap(rN, N)]),
  ];
  return {
    steps: [retry(step(
      level === 1 ? "Beide Bilder haben dieselbe feine Einteilung. Lies die Brüche damit ab und rechne." : `Beide Bilder haben dieselbe Einteilung in kleine Rechtecke. Lies die Brüche damit ab und rechne.${gcd(rN, N) > 1 ? " Kürze am Ende vollständig." : ""}`,
      [fig(width, height, items), text(...line)],
      `Wie viele kleine Teile hat ein Rechteck? Zähle sie und zähle dann die gefärbten Teile links und rechts.`,
      `${p === N ? "" : `${fs(a, p)} = ${fs(A, N)}, `}${q === N ? "" : `${fs(b, q)} = ${fs(B, N)}; `}${fs(A, N)}${opSign(plus)}${fs(B, N)} = ${simplifyTail(rN, N)}`,
    ), level === 1
      ? "Der gemeinsame Nenner ist die Zahl der kleinen Teile eines Streifens. Zähle links und rechts getrennt die gefärbten kleinen Teile."
      : "Der gemeinsame Nenner ist die Zahl der kleinen Rechtecke in einem Bild. Zähle in jedem Bild die gefärbten kleinen Rechtecke, nicht die Reihen.")],
  };
}

// bruch-add-ungleichnamig / bruch-sub-ungleichnamig -----------------------------

const LCM_PAIRS = [[4, 6], [6, 8], [6, 9], [8, 12], [9, 12], [10, 15], [12, 15], [12, 18], [4, 10], [6, 10], [10, 12], [8, 10], [6, 15], [12, 16], [9, 15], [15, 20], [14, 21], [12, 20]];

function pickDens(level: Level, rng: Rng): [number, number] {
  if (level === 1) {
    const p = pick(rng, [2, 3, 4, 5, 6]);
    const k = pick(rng, [2, 3, 4].filter((f) => p * f <= 24));
    return rng() < 0.5 ? [p, p * k] : [p * k, p];
  }
  if (level === 2) {
    const pairs: [number, number][] = [];
    for (let x = 2; x <= 9; x++) for (let y = 2; y <= 9; y++) if (x !== y && gcd(x, y) === 1 && x * y <= 45) pairs.push([x, y]);
    return pick(rng, pairs);
  }
  const [x, y] = pick(rng, LCM_PAIRS);
  return rng() < 0.5 ? [x, y] : [y, x];
}

/** Verstehens-Item Stufe 3: wie man den kleinsten gemeinsamen Nenner findet */
function kgvReason(_p: number, _q: number, rng: Rng): Step {
  return step(
    "Woran erkennst du den kleinsten gemeinsamen Nenner?",
    [choiceK1b(rng, ["Er ist das kleinste gemeinsame Vielfache der beiden Nenner."], ["Er ist immer das Produkt der beiden Nenner.", "Er ist die Summe der beiden Nenner."])],
    "Welche Zahl ist durch beide Nenner teilbar und dabei möglichst klein?",
    "Der kleinste gemeinsame Nenner ist das kleinste gemeinsame Vielfache der beiden Nenner. Das Produkt ist oft größer als nötig. Die Summe ist kein gemeinsames Vielfaches.",
  );
}

function ungleichnamig(level: Level, rng: Rng, plus: boolean): Draft {
  if (!plus && level === 3 && rng() < 0.3) {
    // natürliche Zahl minus Bruch
    const w = randInt(rng, 1, 3);
    const d = pick(rng, [3, 4, 5, 6, 7, 8, 9, 12]);
    const a = randInt(rng, 1, d - 1);
    const r = w * d - a;
    return {
      steps: [
        retry(step(
          `Schreibe ${w} als Bruch mit dem Nenner ${d} und subtrahiere. ${RESULT_RULE}`,
          [text(String(w), ` ${MINUS} `, F(a, d), " = ", F(num(w * d, { width: 2, mistakes: [mistake(w, `${w} ${w === 1 ? "Ganzes sind" : "Ganze sind"} ${w * d} ${DEN_WORD[d]}.`)] }), num(d, { width: 2 })), ` ${MINUS} `, F(a, d), " = ", resultGap(r, d, { num: [mistake(w - a > 0 ? w - a : -1, `Du hast ${w} ${MINUS} ${a} gerechnet. Schreibe ${w} zuerst als ${w * d}/${d}.`)] }))],
          `Wie viele ${DEN_WORD[d]} sind ${w === 1 ? "ein Ganzes" : w + " Ganze"}?`,
          `${w} = ${w * d}/${d}; ${w * d}/${d} ${MINUS} ${a}/${d} = ${simplifyTail(r, d)}`,
        ), `Schreibe ${w} mit dem Nenner ${d}: Nimm ${w} · ${d} als Zähler. Ziehe dann ${a} ab.`),
        step(
          "Warum muss man die natürliche Zahl zuerst als Bruch schreiben?",
          [choiceK1b(rng, ["Nur gleich große Teile kann man direkt verrechnen – die natürliche Zahl wird in Nenner-Teile umgerechnet."], ["Weil der Bruch dadurch größer wird.", "Weil man natürliche Zahlen nicht subtrahieren darf."])],
          `Du rechnest mit ${DEN_WORD[d]}. In was für Teile wird ${w} dabei zerlegt?`,
          "Eine natürliche Zahl besteht aus lauter ganzen Ganzen. Für die Subtraktion wird sie in gleich große Teile zerlegt, damit beide Zahlen dieselbe Teilgröße haben.",
        ),
      ],
    };
  }
  let p = 0, q = 0, a = 0, b = 0, N = 0, A = 0, B = 0, r = 0;
  for (let attempt = 0; attempt < 500; attempt++) {
    [p, q] = pickDens(level, rng);
    a = pick(rng, coprimeTo(p, 1, level === 3 ? 2 * p - 1 : p - 1).filter((v) => v % p !== 0));
    b = pick(rng, coprimeTo(q, 1, q - 1));
    N = lcm(p, q);
    A = (a * N) / p;
    B = (b * N) / q;
    r = plus ? A + B : A - B;
    if (r <= 0) continue;
    if (level < 3 && r > N * 1.7) continue;
    if (level === 1 && r >= N) continue;
    if (level === 3 && gcd(r, N) === 1 && r < N && rng() < 0.6) continue; // schwer: meist kürzen oder gemischt
    break;
  }
  const onlyDen = (orig: number) => [mistake(orig, "Du hast nur den Nenner erweitert. Nimm auch den Zähler mit derselben Zahl mal.")];
  const commonDen = (orig: number): Mistake[] => [
    ...(p * q !== N ? [mistake(p * q, `${p * q} ist ein gemeinsamer Nenner, aber nicht der kleinste. Nimm ${level === 3 ? "den kleinsten gemeinsamen Nenner" : "das kleinste gemeinsame Vielfache"}.`)] : []),
    ...(orig !== N ? [mistake(orig, "Beide Brüche brauchen denselben Nenner.")] : []),
  ];
  const expand = (x: number, d: number, X: number): Inline =>
    d === N && level === 1 ? F(x, d) : fracGapM(X, N, { num: [...onlyDen(x), ...(p * q !== N ? [mistake((x * p * q) / d, "Du hast mit dem Produkt der Nenner erweitert. Nimm den kleinsten gemeinsamen Nenner.")] : [])], den: commonDen(d) });
  const finalExtra = { num: [mistake(plus ? a + b : Math.abs(a - b), plus ? BOTH_ADDED : BOTH_SUBBED)], den: plus ? [mistake(p + q, BOTH_ADDED)] : [mistake(Math.abs(p - q), BOTH_SUBBED)] };
  const verb = plus ? "addiere" : "subtrahiere";
  return {
    steps: [
      retry(step(
        `Erweitere auf den kleinsten gemeinsamen Nenner und ${verb}. ${RESULT_RULE}`,
        [text(F(a, p), opSign(plus), F(b, q), " = ", expand(a, p, A), opSign(plus), expand(b, q, B), " = ", resultGap(r, N, finalExtra))],
        level === 1 ? `Die Nenner sind ${p} und ${q}. Ist einer ein Vielfaches des anderen?` : level === 2 ? `Die Nenner sind ${p} und ${q}. Gehe die ${Math.max(p, q)}er-Reihe durch: Welche erste Zahl ist auch durch ${Math.min(p, q)} teilbar?` : `Mit welcher Zahl machst du aus ${p} und ${q} denselben Nenner? Was passiert dabei mit ${a} und ${b}?`,
        `${fs(a, p)}${opSign(plus)}${fs(b, q)} = ${fs(A, N)}${opSign(plus)}${fs(B, N)} = ${simplifyTail(r, N)}`,
      ), `${N} ist der gemeinsame Nenner. Wie viele ${N}-tel sind ${fs(a, p)} und ${fs(b, q)}?`),
      ...(level === 3 ? [kgvReason(p, q, rng)] : []),
    ],
  };
}

// bruch-add-ungleichnamig-gemischt ------------------------------------------------

function ungleichnamigGemischt(level: Level, rng: Rng): Draft {
  if (level === 3) {
    let terms: { w: number; n: number; d: number; plus: boolean }[] = [];
    let N = 0, total = 0;
    for (let attempt = 0; attempt < 500; attempt++) {
      const ds = sample(rng, [2, 3, 4, 6, 8, 12], 3);
      N = ds.reduce((s, d) => lcm(s, d), 1);
      if (N > 24) continue;
      const signs = shuffle(rng, [true, false]);
      terms = ds.map((d, i) => ({ w: randInt(rng, 1, 5), n: pick(rng, coprimeTo(d, 1, d - 1)), d, plus: i === 0 ? true : signs[i - 1] }));
      total = terms.reduce((s, t) => s + (t.plus ? 1 : -1) * (t.w * N + (t.n * N) / t.d), 0);
      if (total <= N || total % N === 0) continue;
      // Zwischenergebnis nach zwei Zahlen positiv
      const mid = (terms[0].w * N + (terms[0].n * N) / terms[0].d) + (terms[1].plus ? 1 : -1) * (terms[1].w * N + (terms[1].n * N) / terms[1].d);
      if (mid <= 0) continue;
      break;
    }
    const expr: Inline[] = [];
    terms.forEach((t, i) => { if (i > 0) expr.push(opSign(t.plus)); expr.push(F(t.n, t.d, t.w)); });
    const W = terms.reduce((acc, t) => acc + (t.plus ? 1 : -1) * t.w, 0);
    const Fs = terms.reduce((acc, t) => acc + (t.plus ? 1 : -1) * ((t.n * N) / t.d), 0);
    const carryCards = {
      whole: [{ ...mistake(W, "Die Bruchteile ergeben zusammen mehr als ein Ganzes bzw. brauchen ein Ganzes – der Übertrag gehört zu den Ganzen."), why: "Ein unechter Bruchteil enthält ein ganzes Ganzes; es wird zu den Ganzen gezählt.", tag: "Bruchteil-Übertrag", next: "Zerlege den Bruchteil in Ganze und einen Rest und zähle die Ganzen dazu.", short: "Das Ganze aus dem Bruchteil gehört zu den Ganzen." }],
      num: [{ ...mistake(Fs, "Das ist die ungekürzte Summe der Bruchteile. Ziehe die Ganzen heraus und behalte nur den Rest."), why: "Aus dem Bruchteil werden zuerst die vollständigen Ganzen herausgezogen.", tag: "Bruchteil-Übertrag", next: "Rechne den Bruchteil in eine gemischte Zahl um und übernimm nur den Rest.", short: "Nur der Rest bleibt im Zähler." }],
    };
    return {
      steps: [
        retry(step(
          `Berechne. ${RESULT_RULE}`,
          [text(...expr, " = ", resultGap(total, N, carryCards))],
          `Die Nenner sind ${terms.map((t) => t.d).join(", ")}. Welcher gemeinsame Nenner passt zu allen?`,
          (() => {
            const sign = (t: { plus: boolean }, i: number) => (i === 0 ? "" : t.plus ? " + " : ` ${MINUS} `);
            const W = terms.reduce((acc, t) => acc + (t.plus ? 1 : -1) * t.w, 0);
            const Fs = terms.reduce((acc, t) => acc + (t.plus ? 1 : -1) * ((t.n * N) / t.d), 0);
            const wholes = `Ganze: ${terms.map((t, i) => sign(t, i) + t.w).join("")} = ${W}`;
            const parts = `Bruchteile: ${terms.map((t, i) => sign(t, i) + fs((t.n * N) / t.d, N)).join("")}`;
            if (Fs >= 0) return `${wholes}; ${parts} = ${mixedRaw(Fs, N)}; zusammen ${qText(total, N)}`;
            // ohne negative Zwischenwerte: Die Plus-Bruchteile reichen nicht für die Minus-Bruchteile → ein Ganzes entbündeln
            const P = terms.reduce((acc, t) => acc + (t.plus ? (t.n * N) / t.d : 0), 0);
            const M = P - Fs;
            const plusParts = terms.filter((t) => t.plus).map((t) => fs((t.n * N) / t.d, N)).join(" + ");
            const minusParts = terms.filter((t) => !t.plus).map((t) => fs((t.n * N) / t.d, N)).join(` ${MINUS} `);
            return `${wholes}; Bruchteile: ${plusParts} = ${fs(P, N)} reicht nicht für ${MINUS} ${minusParts}; ein Ganzes entbündeln: ${fs(N, N)} + ${fs(P, N)} ${MINUS} ${fs(M, N)} = ${fs(N + Fs, N)}, Ganze: ${W} ${MINUS} 1 = ${W - 1}; zusammen ${qText(total, N)}`;
          })(),
        ), `Rechne in zwei Teilen: erst die Ganzen, dann die Bruchteile. Die Bruchteile bringst du mit ${terms.map((t) => t.d).join(", ")} auf denselben Nenner.`),
        step(
          "Warum werden zuerst alle Bruchteile gleichnamig gemacht?",
          [choiceK1b(rng, ["Nur gleich große Teile kann man zusammenzählen oder wegnehmen."], ["Damit die Nenner größer werden.", "Damit sich der Wert der Brüche ändert."])],
          "Was muss bei allen Bruchteilen gleich sein, bevor du sie verrechnest?",
          "Nur gleich große Teile lassen sich zusammenzählen oder wegnehmen. Gleichnamig machen bringt alle Bruchteile auf dieselbe Teilgröße, der Wert der Brüche bleibt dabei gleich.",
        ),
      ],
    };
  }
  let p = 0, q = 0, a = 0, b = 0, N = 0, A = 0, B = 0, w1 = 0, w2 = 0;
  const plus = level === 1 || rng() < 0.5;
  for (let attempt = 0; attempt < 500; attempt++) {
    [p, q] = level === 1 ? pickDens(1, rng) : pickDens(rng() < 0.5 ? 1 : 2, rng);
    a = pick(rng, coprimeTo(p, 1, p - 1));
    b = pick(rng, coprimeTo(q, 1, q - 1));
    N = lcm(p, q);
    A = (a * N) / p;
    B = (b * N) / q;
    w1 = randInt(rng, 1, 6);
    w2 = randInt(rng, 1, 4);
    if (level === 1) { if (A + B >= N || gcd(A + B, N) !== 1) continue; }
    else if (plus) { if (A + B <= N) continue; }
    else { if (A >= B || w1 <= w2) continue; }
    break;
  }
  const total = plus ? (w1 + w2) * N + A + B : (w1 - w2) * N + A - B;
  if (level === 1) {
    return {
      steps: [retry(step(
        "Mache die Bruchteile gleichnamig. Addiere dann Ganze und Bruchteile.",
        [
          text(F(a, p, w1), " + ", F(b, q, w2)),
          text("Bruchteile: ", F(a, p), " + ", F(b, q), " = ", p === N ? F(a, p) : fracGapM(A, N, { num: [mistake(a, "Nimm auch den Zähler mal.")] }), " + ", q === N ? F(b, q) : fracGapM(B, N, { num: [mistake(b, "Nimm auch den Zähler mal.")] }), " = ", fracGapM(A + B, N, { den: [mistake(p + q, BOTH_ADDED)] })),
          text("Ergebnis: ", resultGap(total, N, { whole: [mistake(0, "Vergiss die Ganzen nicht.")] })),
        ],
        `Die Nenner sind ${p} und ${q}. Prüfe, ob einer ein Vielfaches des anderen ist.`,
        `${fs(a, p)} + ${fs(b, q)} = ${fs(A, N)} + ${fs(B, N)} = ${fs(A + B, N)}; ${w1} + ${w2} = ${w1 + w2} → ${qText(total, N)}`,
      ), `Erweitere ${[p === N ? "" : `${fs(a, p)} mit ${N / p}`, q === N ? "" : `${fs(b, q)} mit ${N / q}`].filter(Boolean).join(" und ")}. Der andere Bruch behält seinen Nenner.`)],
    };
  }
  return {
    steps: [retry(step(
      `${plus ? "Addiere" : "Subtrahiere"}. ${RESULT_RULE}`,
      [text(F(a, p, w1), opSign(plus), F(b, q, w2), " = ", resultGap(total, N, {
        whole: plus ? [mistake(w1 + w2, "Die Bruchteile ergeben zusammen mehr als ein Ganzes.")] : [mistake(w1 - w2, `${fs(A, N)} ${MINUS} ${fs(B, N)} geht nicht – entbündle ein Ganzes.`)],
        num: [mistake(plus ? a + b : Math.abs(a - b), plus ? BOTH_ADDED : BOTH_SUBBED), ...(plus ? [] : [mistake(B - A, `Du hast ${fs(B, N)} ${MINUS} ${fs(A, N)} gerechnet. Entbündle lieber ein Ganzes.`)])],
        den: [mistake(plus ? p + q : Math.abs(p - q), plus ? BOTH_ADDED : BOTH_SUBBED)],
      }))],
      plus ? `Die Nenner sind ${p} und ${q}. Ergeben die Bruchteile zusammen mehr als ein Ganzes?` : `Die Nenner sind ${p} und ${q}. Ist ${fs(A, N)} kleiner als ${fs(B, N)}?`,
      plus
        ? `${w1} ${fs(A, N)} + ${w2} ${fs(B, N)} = ${w1 + w2} ${fs(A + B, N)} = ${qText(total, N)}`
        : `${w1} ${fs(A, N)} = ${w1 - 1} ${fs(A + N, N)}; ${w1 - 1} ${fs(A + N, N)} ${MINUS} ${w2} ${fs(B, N)} = ${qText(total, N)}`,
    ), plus
      ? `Mache ${fs(a, p)} und ${fs(b, q)} gleichnamig. Die Ganzen ${w1} und ${w2} zählst du getrennt.`
      : `Mache die Bruchteile gleichnamig. Ist der obere kleiner, entbündle ein Ganzes von ${w1}.`)],
  };
}

// bruch-add-umkehraufgabe --------------------------------------------------------

function umkehraufgabe(level: Level, rng: Rng): Draft {
  const dens = [2, 3, 4, 5, 6, 8, 10, 12];
  for (let attempt = 0; attempt < 500; attempt++) {
    const p = pick(rng, dens);
    const r = pick(rng, dens.filter((x) => x !== p && lcm(x, p) <= 24));
    const a = pick(rng, coprimeTo(p, 1, p - 1));
    const c = pick(rng, coprimeTo(r, 1, r - 1));
    const N = lcm(p, r);
    const A = (a * N) / p;
    const C = (c * N) / r;
    if (level === 1) {
      // a/p + ☐ = c/r → x = c/r − a/p
      const X = C - A;
      if (X <= 0) continue;
      const [xn, xd] = reduce(X, N);
      const sumText = `${c}/${r} + ${a}/${p}`;
      const wrongOrder = `${a}/${p} ${MINUS} ${c}/${r}`;
      const choice = withCards(choiceK1b(rng, [`${c}/${r} ${MINUS} ${a}/${p}`], [sumText, wrongOrder]), [
        { option: sumText, message: "Das ist wieder eine Addition. Gesucht ist der fehlende Summand.", why: "Den fehlenden Summanden findest du mit der Umkehraufgabe: Ergebnis minus bekannter Summand.", tag: "Umkehrung", next: "Nimm das Ergebnis und ziehe den bekannten Summanden ab." },
        { option: wrongOrder, message: "Hier ist die Reihenfolge vertauscht: Es wird der bekannte Summand vom Ergebnis abgezogen, nicht umgekehrt.", why: "Der größere Wert steht vorn – das Ergebnis minus den bekannten Summanden.", tag: "Umkehrung", next: "Schreibe das Ergebnis zuerst und ziehe den bekannten Summanden davon ab." },
      ]);
      return {
        steps: [
          step(
            "Mit welcher Rechnung findest du den fehlenden Bruch?",
            [text(F(a, p), " + ☐ = ", F(c, r)), choice],
            `Setze ${fs(a, p)} und ${fs(c, r)} in die drei Rechnungen ein. Welche ergibt den fehlenden Wert?`,
            `☐ = ${c}/${r} ${MINUS} ${a}/${p}`,
          ),
          retry(step(
            "Bestimme den fehlenden Bruch. Kürze vollständig.",
            [text(F(a, p), " + ", resultGap(X, N, { num: [mistake(Math.abs(c - a), BOTH_SUBBED)], den: [mistake(Math.abs(r - p), BOTH_SUBBED)] }), " = ", F(c, r))],
            `Welches Vielfache von ${r} ist gleichzeitig ein Vielfaches von ${p}?`,
            `${fs(c, r)} ${MINUS} ${fs(a, p)} = ${fs(C, N)} ${MINUS} ${fs(A, N)} = ${simplifyTail(X, N)}. Probe: ${fs(a, p)} + ${fs(xn, xd)} = ${fs(c, r)}`,
          ), `Ziehe ${fs(a, p)} von ${fs(c, r)} ab. Mache die Brüche vorher gleichnamig.`),
        ],
      };
    }
    if (level === 2) {
      // a/p − ☐ = c/r → x = a/p − c/r
      const X = A - C;
      if (X <= 0) continue;
      const [xn, xd] = reduce(X, N);
      const [sn, sd] = reduce(A + C, N);
      return {
        steps: [retry(step(
          "Welcher Bruch fehlt? Kürze vollständig.",
          [text(F(a, p), ` ${MINUS} `, resultGap(X, N, { num: [mistake(sn, `Du hast addiert. Gesucht ist, was von ${a}/${p} abgezogen wurde: ${a}/${p} ${MINUS} ${c}/${r}.`)], den: [mistake(sd, `Du hast addiert. Gesucht ist, was von ${a}/${p} abgezogen wurde: ${a}/${p} ${MINUS} ${c}/${r}.`)] }), " = ", F(c, r))],
          `Du kennst den Anfang ${fs(a, p)} und den Rest ${fs(c, r)}. Welche Rechnung führt zum Weggenommenen?`,
          `☐ = ${fs(a, p)} ${MINUS} ${fs(c, r)} = ${fs(A, N)} ${MINUS} ${fs(C, N)} = ${simplifyTail(X, N)}. Probe: ${fs(a, p)} ${MINUS} ${fs(xn, xd)} = ${fs(c, r)}`,
        ), `Ziehe ${fs(c, r)} von ${fs(a, p)} ab. Mache die Brüche vorher gleichnamig.`)],
      };
    }
    // Stufe 3: ☐ − w2 a/p = w3 c/r
    const w2 = randInt(rng, 1, 4);
    const w3 = randInt(rng, 1, 4);
    const S = (w2 + w3) * N + A + C;
    const Dd = (w3 - w2) * N + C - A;
    const [dn, dd] = reduce(Math.abs(Dd), N);
    return {
      steps: [retry(step(
        `Welche Zahl fehlt? ${RESULT_RULE}`,
        [text(resultGap(S, N, { whole: Dd > 0 ? [mistake(Math.floor(dn / dd), "Probe: Setze deine Zahl ein. Rechne rückwärts mit Plus.")] : [] }), ` ${MINUS} `, F(a, p, w2), " = ", F(c, r, w3))],
        `Das Ergebnis ist ${w3} ${fs(c, r)}, abgezogen wurde ${w2} ${fs(a, p)}. Wie findest du die obere Zahl?`,
        `☐ = ${w3} ${fs(c, r)} + ${w2} ${fs(a, p)} = ${w3} ${fs(C, N)} + ${w2} ${fs(A, N)} = ${qText(S, N)}`,
      ), `Rechne rückwärts: ${w3} ${fs(c, r)} + ${w2} ${fs(a, p)}. Mache die Bruchteile vorher gleichnamig.`)],
    };
  }
  return umkehraufgabe(level, rng);
}


// bruch-add-mauer-quadrat ----------------------------------------------------------

/** Mauer als Tabelle: oben 1 Stein, Mitte 2, unten 3 (versetzt) */
function wall(top: Inline, mid: [Inline, Inline], bottom: [Inline, Inline, Inline]): Content {
  return {
    t: "table",
    wall: true,
    rows: [
      [[""], [""], [top], [""], [""]],
      [[""], [mid[0]], [""], [mid[1]], [""]],
      [[bottom[0]], [""], [bottom[1]], [""], [bottom[2]]],
    ],
  };
}

type Q = [number, number];
const qAdd = (x: Q, y: Q): Q => reduce(x[0] * y[1] + y[0] * x[1], x[1] * y[1]);
const qSub = (x: Q, y: Q): Q => reduce(x[0] * y[1] - y[0] * x[1], x[1] * y[1]);
const qShow = (x: Q): Inline => qInline(x[0], x[1]);
const qStr = (x: Q) => qText(x[0], x[1]);

/** Fehlerhinweise für ein typisches Fehlergebnis w (in der Form der Ergebnislücke: Ganze, Zähler, Nenner) */
function wrongAs(wrongs: { q: Q; msg: string }[]): { whole: Mistake[]; num: Mistake[]; den: Mistake[] } {
  const out = { whole: [] as Mistake[], num: [] as Mistake[], den: [] as Mistake[] };
  for (const { q, msg } of wrongs) {
    if (q[1] <= 0 || q[0] < 0) continue;
    const [n, d] = reduce(q[0], q[1]);
    if (d === 1) { out.whole.push(mistake(n, msg)); continue; }
    if (n > d) out.whole.push(mistake(Math.floor(n / d), msg));
    out.num.push(mistake(n > d ? n % d : n, msg));
    out.den.push(mistake(d, msg));
  }
  return out;
}

/** Summe x + y als Ergebnislücke mit dem Fehler „Zähler + Zähler, Nenner + Nenner“ */
const sumGap = (x: Q, y: Q) => { const r = qAdd(x, y); return resultGap(r[0], r[1], x[1] !== y[1] ? wrongAs([{ q: [x[0] + y[0], x[1] + y[1]], msg: BOTH_ADDED }]) : {}); };
/** Differenz x − y als Ergebnislücke: „addiert statt subtrahiert“ */
const diffGap = (x: Q, y: Q) => { const r = qSub(x, y); return resultGap(r[0], r[1], wrongAs([{ q: qAdd(x, y), msg: "Hier musst du subtrahieren: oberer Stein minus bekannter Stein." }])); };

function mauerQuadrat(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const dens = level === 1 ? [2, 4, 8] : [3, 6, 12];
    let bottom: Q[] = [];
    for (let attempt = 0; attempt < 200; attempt++) {
      bottom = range(1, 3).map(() => { const d = pick(rng, dens); return reduce(randInt(rng, 1, d - 1), d); });
      if (new Set(bottom.map((x) => x[1])).size < 2) continue;
      break;
    }
    const m1 = qAdd(bottom[0], bottom[1]);
    const m2 = qAdd(bottom[1], bottom[2]);
    const top = qAdd(m1, m2);
    const rule = "Jeder Stein ist die Summe der beiden Steine darunter.";
    if (level === 1) {
      return {
        intro: [text(rule)],
        steps: [retry(step(
          `Ergänze die Mauer. ${RESULT_RULE}`,
          [wall(sumGap(m1, m2), [sumGap(bottom[0], bottom[1]), sumGap(bottom[1], bottom[2])], [qShow(bottom[0]), qShow(bottom[1]), qShow(bottom[2])])],
          `Die unteren Steine sind ${qStr(bottom[0])}, ${qStr(bottom[1])} und ${qStr(bottom[2])}. Welche zwei tragen den ersten Stein darüber?`,
          `${qStr(bottom[0])} + ${qStr(bottom[1])} = ${qStr(m1)}; ${qStr(bottom[1])} + ${qStr(bottom[2])} = ${qStr(m2)}; ${qStr(m1)} + ${qStr(m2)} = ${qStr(top)}`,
        ), `Unten stehen ${qStr(bottom[0])}, ${qStr(bottom[1])} und ${qStr(bottom[2])}. Addiere zuerst ${qStr(bottom[0])} und ${qStr(bottom[1])}, dann die beiden Steine darüber.`)],
      };
    }
    return {
      intro: [text(rule)],
      steps: [retry(step(
        `Ergänze die fehlenden Steine. Manchmal musst du subtrahieren. ${RESULT_RULE}`,
        [wall(qShow(top), [qShow(m1), diffGap(top, m1)], [diffGap(m1, bottom[1]), diffGap(m2, bottom[2]), qShow(bottom[2])])],
        `Der obere Stein ist ${qStr(top)}. In welcher Ecke fehlt nur noch ein Stein?`,
        `${qStr(top)} ${MINUS} ${qStr(m1)} = ${qStr(m2)}; ${qStr(m2)} ${MINUS} ${qStr(bottom[2])} = ${qStr(bottom[1])}; ${qStr(m1)} ${MINUS} ${qStr(bottom[1])} = ${qStr(bottom[0])}`,
      ), `Oben steht ${qStr(top)}, darunter ${qStr(m1)}. In der rechten Ecke fehlt ein Stein: Ziehe ${qStr(m1)} von ${qStr(top)} ab.`)],
    };
  }
  // magisches Quadrat: Lo-Shu-Quadrat, Einträge (x + o)/d
  const base = [[2, 7, 6], [9, 5, 1], [4, 3, 8]];
  let sq = base.map((row) => [...row]);
  const rot = randInt(rng, 0, 3);
  for (let i = 0; i < rot; i++) sq = sq[0].map((_, c) => sq.map((row) => row[c]).reverse());
  if (rng() < 0.5) sq = sq.map((row) => [...row].reverse());
  const d = pick(rng, [4, 6, 8, 10, 12]);
  const o = randInt(rng, 0, 3);
  const cell = (v: number): Q => reduce(v + o, d);
  const S: Q = reduce(3 * (5 + o), d);
  const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  let given: number[] = [];
  for (let attempt = 0; attempt < 500; attempt++) {
    given = sample(rng, range(0, 8), 4);
    const known = new Set(given);
    let progress = true;
    while (progress) {
      progress = false;
      for (const line of lines) {
        const unknown = line.filter((i) => !known.has(i));
        if (unknown.length === 1) { known.add(unknown[0]); progress = true; }
      }
    }
    if (known.size === 9) break;
  }
  const flat = sq.flat();
  // Lösungsweg: Felder in der Reihenfolge, in der man sie findet – je Feld die Zeile/Spalte/Diagonale mit nur einer Lücke
  const POS = ["oben links", "oben Mitte", "oben rechts", "Mitte links", "Mitte", "Mitte rechts", "unten links", "unten Mitte", "unten rechts"];
  const LINE_NAME = ["obere Zeile", "mittlere Zeile", "untere Zeile", "linke Spalte", "mittlere Spalte", "rechte Spalte", "Diagonale von oben links", "Diagonale von oben rechts"];
  const found: string[] = [];
  {
    const known = new Set(given);
    let progress = true;
    while (progress) {
      progress = false;
      lines.forEach((line, li) => {
        const unknown = line.filter((i) => !known.has(i));
        if (unknown.length !== 1) return;
        const i = unknown[0];
        const others = line.filter((j) => j !== i).map((j) => qStr(cell(flat[j])));
        found.push(`${POS[i]} (${LINE_NAME[li]}): ${qStr(S)} ${MINUS} ${others[0]} ${MINUS} ${others[1]} = ${qStr(cell(flat[i]))}`);
        known.add(i);
        progress = true;
      });
    }
  }
  const rows: Inline[][][] = [0, 1, 2].map((r) => [0, 1, 2].map((c) => {
    const i = r * 3 + c;
    const v = cell(flat[i]);
    return [given.includes(i) ? qShow(v) : resultGap(v[0], v[1])];
  }));
  return {
    intro: [text("In einem magischen Quadrat ergeben alle Zeilen, Spalten und beide Diagonalen dieselbe Summe. Hier ist die Summe ", qShow(S), ".")],
    steps: [retry(step(
      `Ergänze das magische Quadrat. ${RESULT_RULE}`,
      [{ t: "table", rows }],
      `Suche eine Zeile, Spalte oder Diagonale mit nur einem leeren Feld. Wie rechnest du dieses Feld aus?`,
      found.join("; "),
    ), `Die Summe ist ${qStr(S)}. Suche eine Zeile mit zwei Zahlen und ziehe beide von ${qStr(S)} ab.`)],
  };
}

// bruch-add-fehler --------------------------------------------------------------------

const ERR_BOTH = "Zähler und Nenner wurden einfach addiert.";
const ERR_DEN_ONLY = "Nur die Nenner wurden erweitert, die Zähler nicht.";
const ERR_ONE = "Nur einer der beiden Brüche wurde richtig erweitert.";
const ERR_OK = "Die Rechnung stimmt.";
const ERR_WHOLE = "Die Ganzen wurden vergessen.";
const ERR_SWAP = "Bei den Bruchteilen wurde der kleinere vom größeren abgezogen.";
const ERR_TEN = "Beim Entbündeln wurde ein Ganzes als 10 Teile gerechnet.";

function bruchFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  if (level < 3) {
    let p = 0, q = 0, a = 0, b = 0, N = 0;
    for (let attempt = 0; attempt < 300; attempt++) {
      // beide Nenner müssen erweitert werden – sonst wären „nur Nenner erweitert“ und „nur einer richtig“ zugleich wahr
      [p, q] = pickDens(rng() < 0.6 ? 2 : 3, rng);
      a = pick(rng, coprimeTo(p, 1, p - 1));
      b = pick(rng, coprimeTo(q, 1, q - 1));
      N = lcm(p, q);
      if (p !== N && q !== N && (a * N) / p + (b * N) / q < 2 * N) break;
    }
    const A = (a * N) / p;
    const B = (b * N) / q;
    const kind = level === 1
      ? pickW(rng, ["both", "denOnly", "ok"], [3.5, 2.5, 4])
      : pickW(rng, ["denOnly", "one", "both", "ok"], [2.5, 2.5, 1, 4]);
    let shown: Inline[];
    let err: string;
    let why: string;
    if (kind === "ok") {
      const [rn, rd] = reduce(A + B, N);
      shown = [F(a, p), " + ", F(b, q), " = ", F(A, N), " + ", F(B, N), " = ", F(A + B, N), ...(rd !== N || rn > rd ? [" = ", qInline(rn, rd)] : [])];
      err = ERR_OK;
      why = "Beide Brüche wurden richtig erweitert, die Zähler addiert und das Ergebnis vereinfacht.";
    } else if (kind === "both") {
      shown = [F(a, p), " + ", F(b, q), " = ", F(a + b, p + q)];
      err = ERR_BOTH;
      why = "Zähler + Zähler und Nenner + Nenner geht nicht.";
    } else if (kind === "denOnly") {
      shown = [F(a, p), " + ", F(b, q), " = ", F(a, N), " + ", F(b, N), " = ", F(a + b, N)];
      err = ERR_DEN_ONLY;
      why = "Beim Erweitern muss man Zähler und Nenner mit derselben Zahl multiplizieren.";
    } else {
      const wrongFirst = rng() < 0.5;
      shown = wrongFirst
        ? [F(a, p), " + ", F(b, q), " = ", F(a, N), " + ", F(B, N), " = ", F(a + B, N)]
        : [F(a, p), " + ", F(b, q), " = ", F(A, N), " + ", F(b, N), " = ", F(A + b, N)];
      err = ERR_ONE;
      why = `Der ${wrongFirst ? "zweite" : "erste"} Bruch wurde richtig erweitert, beim ${wrongFirst ? "ersten" : "zweiten"} nur der Nenner.`;
    }
    const options = level === 1 ? [ERR_BOTH, ERR_DEN_ONLY, ERR_OK] : [ERR_BOTH, ERR_DEN_ONLY, ERR_ONE, ERR_OK];
    return {
      intro: [text(`${name} rechnet:`), text(...shown)],
      steps: [
        step("Was stimmt?", [{ t: "choice", options, answer: [options.indexOf(err)] }], `Vergleiche ${fs(a, p)} und ${fs(b, q)} mit der gezeigten Rechnung. Wurde jeder Zähler mit demselben Faktor erweitert wie sein Nenner?`, why),
        unlessOk(retry(step(`Gib das richtige Ergebnis an. ${RESULT_RULE}`, [text(F(a, p), " + ", F(b, q), " = ", resultGap(A + B, N, wrongAs([{ q: [a + b, p + q], msg: BOTH_ADDED }, { q: [a + b, N], msg: "Du hast nur die Nenner erweitert." }])))],
          `Welcher gemeinsame Nenner passt zu ${p} und ${q}?`, `${fs(a, p)} + ${fs(b, q)} = ${fs(A, N)} + ${fs(B, N)} = ${simplifyTail(A + B, N)}`), `Erweitere ${fs(a, p)} mit ${N / p} und ${fs(b, q)} mit ${N / q}, dann zähle die Zähler.`), options, ERR_OK),
      ],
    };
  }
  // Stufe 3: gemischte Zahlen
  let n = 0;
  const kind = pickW(rng, ["whole", "swap", "ten", "ok"], [2, 2, 2, 4]);
  let a = 0, b = 0;
  do { n = pick(rng, [3, 4, 5, 6, 7, 8, 9]); a = randInt(rng, 1, n - 2); b = randInt(rng, a + 1, n - 1); } while (gcd(n + a - b, n) !== 1 || gcd(a, n) !== 1 || gcd(b, n) !== 1);
  const w2 = randInt(rng, 1, 3);
  const w1 = w2 + randInt(rng, 2, 4);
  const total = (w1 - w2) * n + a - b;
  let shown: Inline[];
  let err: string;
  let why: string;
  if (kind === "whole") {
    // Addition: Ganze vergessen
    const s1 = randInt(rng, 1, 4);
    const s2 = randInt(rng, 1, 4);
    const c = pick(rng, coprimeTo(n, 1, n - 1));
    const e = pick(rng, coprimeTo(n, 1, n - 1));
    const tot = (s1 + s2) * n + c + e;
    const wrong = c + e;
    const options = [ERR_WHOLE, ERR_SWAP, ERR_TEN, ERR_OK];
    return {
      intro: [text(`${name} rechnet:`), text(F(c, n, s1), " + ", F(e, n, s2), " = ", qInline(wrong, n))],
      steps: [
        step("Was stimmt?", [{ t: "choice", options, answer: [0] }], `Rechne ${s1} ${fs(c, n)} + ${s2} ${fs(e, n)} selbst nach. Was fehlt in der gezeigten Rechnung?`, `${name} hat nur die Bruchteile addiert, die ${s1} und ${s2} Ganzen fehlen.`),
        retry(step(`Gib das richtige Ergebnis an. ${RESULT_RULE}`, [text(F(c, n, s1), " + ", F(e, n, s2), " = ", resultGap(tot, n, { whole: [mistake(Math.floor(wrong / n), ERR_WHOLE)] }))],
          `Addiere die Ganzen ${s1} und ${s2} getrennt von den Bruchteilen.`, `${s1} + ${s2} = ${s1 + s2}; ${fs(c, n)} + ${fs(e, n)} = ${mixedRaw(c + e, n)} → ${qText(tot, n)}`), `Addiere zuerst die Ganzen ${s1} und ${s2}. Danach die Bruchteile ${c}/${n} und ${e}/${n}, unten bleibt ${n}.`),
      ],
    };
  }
  if (kind === "swap") { shown = [F(a, n, w1), ` ${MINUS} `, F(b, n, w2), " = ", F(b - a, n, w1 - w2)]; err = ERR_SWAP; why = `${fs(a, n)} ${MINUS} ${fs(b, n)} geht nicht. Man muss ein Ganzes entbündeln: ${w1} ${fs(a, n)} = ${w1 - 1} ${fs(n + a, n)}.`; }
  else if (kind === "ten") { const t = 10 + a - b; shown = [F(a, n, w1), ` ${MINUS} `, F(b, n, w2), " = ", F(10 + a, n, w1 - 1), ` ${MINUS} `, F(b, n, w2), " = ", qInline((w1 - 1 - w2) * n + t, n)]; err = ERR_TEN; why = `Ein Ganzes sind ${n} ${DEN_WORD[n]}, nicht 10: ${w1} ${fs(a, n)} = ${w1 - 1} ${fs(n + a, n)}.`; }
  else { shown = [F(a, n, w1), ` ${MINUS} `, F(b, n, w2), " = ", F(n + a, n, w1 - 1), ` ${MINUS} `, F(b, n, w2), " = ", qInline(total, n)]; err = ERR_OK; why = "Das Ganze wurde richtig entbündelt."; }
  const options = [ERR_WHOLE, ERR_SWAP, ERR_TEN, ERR_OK];
  return {
    intro: [text(`${name} rechnet:`), text(...shown)],
    steps: [
      step("Was stimmt?", [{ t: "choice", options, answer: [options.indexOf(err)] }], `Rechne ${w1} ${fs(a, n)} ${MINUS} ${w2} ${fs(b, n)} selbst nach. Was ist an der gezeigten Rechnung anders?`, why),
      unlessOk(retry(step(`Gib das richtige Ergebnis an. ${RESULT_RULE}`, [text(F(a, n, w1), ` ${MINUS} `, F(b, n, w2), " = ", resultGap(total, n, { whole: [mistake(w1 - w2, "Du musst ein Ganzes entbündeln.")] }))],
        `Ist ${fs(a, n)} kleiner als ${fs(b, n)}? Dann zerlege ein Ganzes von ${w1} in ${DEN_WORD[n]}.`, `${w1} ${fs(a, n)} = ${w1 - 1} ${fs(n + a, n)}; ${w1 - 1} ${fs(n + a, n)} ${MINUS} ${w2} ${fs(b, n)} = ${qText(total, n)}`), `Oben stehen ${a} von ${n}, abgezogen ${b}. ${a} ist kleiner, also zerlegst du ein Ganzes von ${w1} in ${n} ${DEN_WORD[n]} und zählst sie zu ${a}.`), options, ERR_OK),
    ],
  };
}

// bruch-add-schritte-ordnen ------------------------------------------------------------

function schritteOrdnen(level: Level, rng: Rng): Draft {
  // Karten nennen nur Handlungen (keine Zwischenergebnisse, die die Reihenfolge verraten).
  // „Zähler addieren“ und „Nenner beibehalten“ geschehen gleichzeitig → eine Karte.
  const plus = rng() < 0.6;
  const verb = plus ? "addieren" : "subtrahieren";
  if (level === 1) {
    let n = 0, x = 0, y = 0;
    for (let attempt = 0; attempt < 500; attempt++) {
      n = pick(rng, [6, 8, 9, 10, 12, 14, 15, 16]);
      x = randInt(rng, 1, n - 1);
      y = randInt(rng, 1, n - 1);
      const r = plus ? x + y : x - y;
      if (r <= 0 || r >= n || gcd(x, n) !== 1 || gcd(y, n) !== 1 || gcd(r, n) === 1) continue;
      break;
    }
    const r = plus ? x + y : x - y;
    const cards = [
      `Nenner vergleichen: Beide Brüche haben den Nenner ${n}.`,
      `Zähler ${verb}, Nenner beibehalten.`,
      "Das Ergebnis vollständig kürzen.",
    ];
    return {
      intro: [text(`So rechnet man `, F(x, n), opSign(plus), F(y, n), ".")],
      steps: [step("Bringe die Rechenschritte in die richtige Reihenfolge.", [sortNode(rng, cards.map((t, i) => ({ text: t, key: i })), true, "der erste Schritt zuerst")],
        `Prüfe zuerst den Nenner: Beide Brüche haben ${n}. Welche Karte gehört ans Ende?`, `${cards.map((c, i) => `${i + 1}. ${c}`).join(" ")} Hier: ${fs(x, n)}${opSign(plus)}${fs(y, n)} = ${simplifyTail(r, n)}`)],
    };
  }
  if (level === 2) {
    let p = 0, q = 0, a = 0, b = 0, N = 0, r = 0;
    for (let attempt = 0; attempt < 500; attempt++) {
      [p, q] = pickDens(rng() < 0.5 ? 2 : 3, rng);
      a = pick(rng, coprimeTo(p, 1, p - 1));
      b = pick(rng, coprimeTo(q, 1, q - 1));
      N = lcm(p, q);
      r = plus ? (a * N) / p + (b * N) / q : (a * N) / p - (b * N) / q;
      if (p === N || q === N || r <= 0 || r === N) continue;
      const [rn, rd] = reduce(r, N);
      // genau einer der Schlussschritte: kürzen ODER in eine gemischte Zahl umwandeln
      if ((rd !== N) === (rn > rd)) continue;
      break;
    }
    const [rn, rd] = reduce(r, N);
    const last = rn > rd ? "Das Ergebnis als gemischte Zahl schreiben." : "Das Ergebnis vollständig kürzen.";
    const cards = [
      `Nenner vergleichen: ${p} und ${q} sind verschieden.`,
      "Den kleinsten gemeinsamen Nenner suchen.",
      "Beide Brüche auf diesen Nenner erweitern.",
      `Zähler ${verb}, Nenner beibehalten.`,
      last,
    ];
    return {
      intro: [text("So rechnet man ", F(a, p), opSign(plus), F(b, q), ".")],
      steps: [step("Bringe die Rechenschritte in die richtige Reihenfolge.", [sortNode(rng, cards.map((t, i) => ({ text: t, key: i })), true, "der erste Schritt zuerst")],
        `Die Nenner ${p} und ${q} sind verschieden. Was musst du mit den Brüchen vor dem Rechnen tun?`, `${cards.map((c, i) => `${i + 1}. ${c}`).join(" ")} Hier: ${fs(a, p)}${opSign(plus)}${fs(b, q)} = ${fs((a * N) / p, N)}${opSign(plus)}${fs((b * N) / q, N)} = ${simplifyTail(r, N)}`)],
    };
  }
  // Stufe 3: nur Fälle mit echtem kleinstem gemeinsamen Vielfachen (keine gleichen oder Vielfachen-Nenner)
  let p = 0, q = 0, a = 0, b = 0;
  for (let attempt = 0; attempt < 500; attempt++) {
    [p, q] = pickDens(pick(rng, [2, 3] as Level[]), rng);
    if (p === q || p % q === 0 || q % p === 0) continue;
    a = pick(rng, coprimeTo(p, 1, p - 1));
    b = pick(rng, coprimeTo(q, 1, q - 1));
    const N = lcm(p, q);
    const r = plus ? (a * N) / p + (b * N) / q : (a * N) / p - (b * N) / q;
    if (r > 0 && r !== N) break;
  }
  const N = lcm(p, q);
  const r = plus ? (a * N) / p + (b * N) / q : (a * N) / p - (b * N) / q;
  const [rn, rd] = reduce(r, N);
  const S = {
    nenner: "Einen gemeinsamen Nenner suchen",
    erweitern: "Brüche erweitern",
    add: "Zähler addieren, Nenner beibehalten",
    sub: "Zähler subtrahieren, Nenner beibehalten",
    nennerAdd: "Nenner addieren",
    kuerzen: "Ergebnis kürzen",
    gemischt: "Ergebnis als gemischte Zahl schreiben",
  };
  const needed: string[] = [];
  if (p !== q) needed.push(S.nenner, S.erweitern);
  needed.push(plus ? S.add : S.sub);
  if (rd !== N) needed.push(S.kuerzen);
  if (rn > rd) needed.push(S.gemischt);
  const all = Object.values(S);
  return {
    steps: [step(
      "Welche Schritte brauchst du für diese Aufgabe?",
      [text(F(a, p), opSign(plus), F(b, q)), multiChoice(rng, needed, all.filter((st) => !needed.includes(st)))],
      `Die Nenner sind ${p} und ${q}. Welche Karten brauchst du wirklich, welche sind nur Fallen?`,
      `${fs(a, p)}${opSign(plus)}${fs(b, q)} = ${p !== q ? `${fs((a * N) / p, N)}${opSign(plus)}${fs((b * N) / q, N)} = ` : ""}${simplifyTail(r, N)}`,
    )],
  };
}

// bruch-add-sachaufgaben ------------------------------------------------------------

interface UCtx { key: string; unit: string; dens?: number[]; /** realistische Werte (Einheiten) für zwei bzw. drei Angaben */ r2: [number, number]; r3?: [number, number]; two: (x: string, v: string[]) => string; q2: string; diffQ?: string; three?: (x: string, v: string[]) => string; q3?: string }

const UNGL_CTX: UCtx[] = [
  { key: "backen", r2: [0.5, 3], r3: [0.25, 2], unit: "kg", dens: [2, 4, 8], two: (x, v) => `${x} kauft auf dem Markt ${v[0]} Äpfel und ${v[1]} Birnen.`, q2: "Wie viel Kilogramm Obst sind das?", three: (_x, v) => `Für drei Kuchen braucht die Back-AG ${v[0]} Mehl, ${v[1]} Zucker und ${v[2]} Butter.`, q3: "Wie viel Kilogramm Zutaten sind das zusammen?" },
  { key: "leisten", r2: [1.5, 6], r3: [0.5, 3], unit: "m", dens: [2, 4, 5, 10], two: (x, v) => `${x} verbindet zwei Stücke Wäscheleine: ${v[0]} und ${v[1]} lang.`, q2: "Wie lang ist die Leine insgesamt?", three: (_x, v) => `Im Schulgarten wird ein Beet mit drei Holzleisten eingefasst: ${v[0]}, ${v[1]} und ${v[2]} lang.`, q3: "Wie viel Meter Holzleiste sind das zusammen?" },
  { key: "training", r2: [0.5, 2], r3: [0.5, 2], unit: "h", dens: [2, 3, 4, 6], two: (x, v) => `${x} läuft am Samstag ${v[0]} und am Sonntag ${v[1]}.`, q2: "Wie viele Stunden sind das zusammen?", diffQ: "Wie viel länger ist der Lauf am Samstag?", three: (x, v) => `${x} trainiert Schwimmen: am Montag ${v[0]}, am Mittwoch ${v[1]} und am Samstag ${v[2]}.`, q3: "Wie viele Stunden sind das in der Woche?" },
  { key: "getraenk", r2: [0.25, 1.5], r3: [0.25, 1.5], unit: "l", dens: [2, 4, 8], two: (x, v) => `Für eine Apfelschorle mischt ${x} ${v[0]} Apfelsaft und ${v[1]} Wasser.`, q2: "Wie viel Liter Apfelschorle sind das?", three: (x, v) => `Für einen Früchtepunsch nimmt ${x} ${v[0]} Kirschsaft, ${v[1]} Früchtetee und ${v[2]} Apfelsaft.`, q3: "Wie viel Liter Punsch sind das?" },
  { key: "flasche", r2: [0.25, 1.5], unit: "l", two: (x, v) => `In einer Flasche sind ${v[0]} Saft. ${x} trinkt ${v[1]} davon.`, q2: "", diffQ: "Wie viel Liter Saft sind noch in der Flasche?" },
  { key: "schulweg", r2: [0.25, 4], unit: "km", two: (x, v) => `${x} fährt ${v[0]} mit dem Bus zur Schule. Zur Bushaltestelle fährt ${x} vorher ${v[1]} mit dem Rad.`, q2: "Wie lang ist der Schulweg?", diffQ: "Wie viel länger ist die Busstrecke als die Radstrecke?" },
  { key: "mehl", r2: [0.25, 2.5], unit: "kg", two: (x, v) => `Im Vorratsschrank sind ${v[0]} Mehl. ${x} braucht ${v[1]} für einen Kuchen.`, q2: "", diffQ: "Wie viel Kilogramm Mehl bleiben übrig?" },
  { key: "hausaufgaben", r2: [0.25, 0.75], r3: [0.25, 0.75], unit: "h", dens: [2, 3, 4], two: (x, v) => `${x} braucht für Mathe ${v[0]} und für Englisch ${v[1]}.`, q2: "Wie lange dauert das zusammen?", three: (x, v) => `${x} übt Klavier: am Dienstag ${v[0]}, am Donnerstag ${v[1]} und am Sonntag ${v[2]}.`, q3: "Wie viele Stunden sind das insgesamt?" },
  { key: "wanderung", r2: [1, 5], r3: [1.5, 5], unit: "km", dens: [2, 4, 8, 5, 10], two: (_x, v) => `Im Harz wandert die Klasse erst ${v[0]} bergauf und dann ${v[1]} bergab.`, q2: "Wie viele Kilometer wandert die Klasse?", diffQ: "Wie viel länger ist der Weg bergauf als der Weg bergab?", three: (x, v) => `Bei der Heide-Rallye läuft ${x} drei Etappen: ${v[0]}, ${v[1]} und ${v[2]}.`, q3: "Wie viele Kilometer sind das insgesamt?" },
];

/** Angabe im Text; Stunden mit den üblichen Wörtern („eine Viertelstunde“) */
function qtyWord(v: number, d: number, unit: string): string {
  if (unit === "h" && v < d) {
    if (d === 4 && v === 3) return "eine Dreiviertelstunde";
    if (d === 4 && v === 1) return "eine Viertelstunde";
    if (d === 2 && v === 1) return "eine halbe Stunde";
  }
  return `${mixedRaw(v, d)} ${unit}`;
}

/** Wert mit Nenner d im Bereich [lo, hi] (Einheiten), Bruchteil ≠ 0 und gekürzt */
function valIn(rng: Rng, d: number, lo: number, hi: number): number | null {
  const opts = range(Math.ceil(lo * d), Math.floor(hi * d)).filter((v) => v % d !== 0 && gcd(v % d, d) === 1);
  return opts.length ? pick(rng, opts) : null;
}

function ungleichnamigSach(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const c = pick(rng, UNGL_CTX);
    let p = 0, q = 0, a = 0, b = 0, N = 0, r = 0;
    const minus = !c.q2 || (c.diffQ !== undefined && rng() < 0.75);
    for (let attempt = 0; attempt < 300; attempt++) {
      [p, q] = sample(rng, c.dens ?? [2, 4, 8], 2);
      const va = valIn(rng, p, c.r2[0], c.r2[1]);
      const vb = valIn(rng, q, c.r2[0], c.r2[1]);
      if (va === null || vb === null) continue;
      a = va;
      b = vb;
      N = lcm(p, q);
      r = minus ? (a * N) / p - (b * N) / q : (a * N) / p + (b * N) / q;
      if (r > 0) break;
    }
    if (r <= 0) return ungleichnamigSach(level, rng);
    const vals = [qtyWord(a, p, c.unit), qtyWord(b, q, c.unit)];
    return {
      context: "zwei: " + c.key,
      intro: [textR(c.two(name, vals))],
      steps: [retry(step(
        `${minus ? c.diffQ! : c.q2} Wähle das Rechenzeichen und rechne. ${RESULT_RULE}`,
        [text(qInline(a, p), " ", sel(["+", MINUS], minus ? 1 : 0), " ", qInline(b, q), " = ", resultGap(r, N, wrongAs([{ q: [minus ? Math.abs(a - b) : a + b, minus ? Math.abs(p - q) : p + q], msg: minus ? BOTH_SUBBED : BOTH_ADDED }])), ` ${c.unit}`)],
        `Die Nenner sind ${p} und ${q}. Welche Rechnung passt zur Frage, und was brauchst du vorher?`,
        `${mixedRaw(a, p)} ${c.unit}${opSign(!minus)}${mixedRaw(b, q)} ${c.unit} = ${fs((a * N) / p, N)} ${c.unit}${opSign(!minus)}${fs((b * N) / q, N)} ${c.unit} = ${simplifyTail(r, N)} ${c.unit}`,
      ), `${N} ist gemeinsam. Wie viele ${N}-tel sind ${mixedRaw(a, p)} und ${mixedRaw(b, q)}?`)],
    };
  }
  if (level === 2) {
    const c = pick(rng, UNGL_CTX.filter((u) => u.three));
    const dens = c.dens ?? (c.unit === "h" ? [2, 4, 4, 3, 6] : [2, 4, 8, 3]);
    let vs: Q[] = [];
    let N = 1, tot = 0;
    for (let attempt = 0; attempt < 300; attempt++) {
      const r3 = c.r3 ?? c.r2;
      vs = range(1, 3).map(() => { const d = pick(rng, dens); const v = valIn(rng, d, r3[0], r3[1]); return [v ?? 0, d] as Q; });
      if (vs.some((v) => v[0] === 0)) continue;
      if (new Set(vs.map((v) => v[1])).size < 2) continue;
      N = vs.reduce((s, v) => lcm(s, v[1]), 1);
      tot = vs.reduce((s, v) => s + (v[0] * N) / v[1], 0);
      if (tot % N === 0) continue;
      break;
    }
    const words = vs.map((v) => qtyWord(v[0], v[1], c.unit));
    return {
      context: "drei: " + c.key,
      intro: [textR(c.three!(name, words))],
      steps: [retry(step(
        `${c.q3!} ${RESULT_RULE}`,
        [text(...vs.flatMap((v, i) => (i === 0 ? [qShow(v)] : [" + ", qShow(v)])), " = ", resultGap(tot, N), ` ${c.unit}`)],
        `Die Nenner ${vs.map((v) => v[1]).join(", ")} sind verschieden. Welcher gemeinsame Nenner passt zu allen?`,
        `${vs.map((v) => `${mixedRaw(v[0], v[1])} ${c.unit}`).join(" + ")} = ${vs.map((v) => `${(v[0] * N) / v[1]}/${N} ${c.unit}`).join(" + ")} = ${simplifyTail(tot, N)} ${c.unit}`,
      ), `${N} ist gemeinsam. Wie viele ${N}-tel sind ${vs.map((v) => mixedRaw(v[0], v[1])).join(", ")}?`)],
    };
  }
  // Stufe 3: passt alles in ein Gefäß?
  const setups = [
    { key: "kanne", cap: [2, 3], lo: 0.25, hi: 1.5, unit: "l", intro: (cap: string, it: string[]) => `In eine Kanne passen ${cap}. ${name} gießt ${it[0]} Tee, ${it[1]} Milch und ${it[2]} Wasser hinein.`, q: "Passt alles in die Kanne?" },
    { key: "eimer", cap: [3, 5], lo: 0.5, hi: 2, unit: "l", intro: (cap: string, it: string[]) => `Ein Eimer fasst ${cap}. ${name} mischt darin ${it[0]} weiße Farbe, ${it[1]} blaue Farbe und ${it[2]} Wasser.`, q: "Passt alles in den Eimer?" },
    { key: "koffer", cap: [4, 6], lo: 0.5, hi: 2.5, unit: "kg", intro: (cap: string, it: string[]) => `Bei der Klassenfahrt darf ein Rucksack höchstens ${cap} wiegen. ${name} packt Kleidung (${it[0]}), einen Schlafsack (${it[1]}) und Proviant (${it[2]}) ein.`, q: "Ist der Rucksack leicht genug?" },
    { key: "regal", cap: [2, 3], lo: 0.25, hi: 1.25, unit: "m", intro: (cap: string, it: string[]) => `Ein Regalbrett ist ${cap} lang. ${name} möchte drei Kisten nebeneinanderstellen: ${it[0]}, ${it[1]} und ${it[2]} breit.`, q: "Passen alle Kisten auf das Brett?" },
    { key: "giesskanne", cap: [5, 8], lo: 1, hi: 4, unit: "l", intro: (cap: string, it: string[]) => `Eine Gießkanne fasst ${cap}. ${name} füllt ${it[0]} Regenwasser, ${it[1]} Leitungswasser und ${it[2]} Flüssigdünger ein.`, q: "Passt alles in die Gießkanne?" },
    { key: "schuessel", cap: [2, 3], lo: 0.25, hi: 1.25, unit: "kg", intro: (cap: string, it: string[]) => `In eine Rührschüssel passen ${cap} Teig. ${name} gibt ${it[0]} Mehl, ${it[1]} Zucker und ${it[2]} Quark hinein.`, q: "Passt alles in die Schüssel?" },
  ];
  const s = pick(rng, setups);
  let cap = 0;
  let vs: Q[] = [];
  let N = 1, tot = 0;
  for (let attempt = 0; attempt < 800; attempt++) {
    cap = randInt(rng, s.cap[0], s.cap[1]);
    vs = range(1, 3).map(() => { const d = pick(rng, [2, 4, 5, 8, 10]); return [valIn(rng, d, s.lo, s.hi) ?? 0, d] as Q; });
    if (s.key === "giesskanne") {
      const d = pick(rng, [2, 4, 5, 8, 10]);
      vs[2] = [valIn(rng, d, 0.25, 0.75) ?? 0, d] as Q; // Dünger: wenig
    }
    if (vs.some((v) => v[0] === 0)) continue;
    if (new Set(vs.map((v) => v[1])).size < 2) continue;
    N = vs.reduce((acc, v) => lcm(acc, v[1]), 1);
    if (N > 24) continue;
    tot = vs.reduce((acc, v) => acc + (v[0] * N) / v[1], 0);
    if (tot === cap * N || Math.abs(tot - cap * N) > N) continue;
    break;
  }
  if (tot === 0) {
    N = 4;
    cap = s.cap[0];
    vs = [[1, 4], [1, 2], [3, 4]] as Q[];
    tot = 6;
  }
  const ok = tot <= cap * N;
  const diff = Math.abs(cap * N - tot);
  const items = vs.map((v) => `${mixedRaw(v[0], v[1])} ${s.unit}`);
  const labels = s.key === "koffer" ? ["ist leicht genug", "ist zu schwer"] : ["passt", "passt nicht"];
  const decision = sel(labels, ok ? 0 : 1);
  decision.mistakes = ok
    ? [{ option: 1, message: `Die Gesamtmenge ist nur ${qText(tot, N)} ${s.unit} – weniger als ${cap} ${s.unit}.`, why: "Die Gesamtmenge liegt unter der Füllmenge.", tag: "Vergleich", next: `Vergleiche ${qText(tot, N)} ${s.unit} mit ${cap} ${s.unit}.` }]
    : [{ option: 0, message: `Die Gesamtmenge ist ${qText(tot, N)} ${s.unit} – mehr als ${cap} ${s.unit}.`, why: "Die Gesamtmenge überschreitet die Füllmenge.", tag: "Vergleich", next: `Vergleiche ${qText(tot, N)} ${s.unit} mit ${cap} ${s.unit}.` }];
  const diffGap = resultGap(diff, N, {
    whole: [{ ...mistake(Math.floor(tot / N), `Das ist die Gesamtmenge. Gefragt ist der Unterschied zu ${cap} ${s.unit}.`), why: "Im Ergebnis der Differenz steht nur die Differenz, nicht die Gesamtmenge.", tag: "Vergleich", next: "Ziehe die kleinere Menge von der größeren ab." }],
    num: [{ ...mistake(tot % N, "Das ist der Bruchteil der Gesamtmenge. Gefragt ist der Unterschied."), why: "Die Differenz vergleicht beide Mengen; die Gesamtmenge steht schon oben.", tag: "Vergleich", next: "Rechne die Differenz der beiden Mengen aus." }],
  });
  return {
    context: "passt: " + s.key,
    intro: [textR(s.intro(`${cap} ${s.unit}`, items))],
    steps: [
      retry(step(`Wie viel ist das zusammen? ${RESULT_RULE}`, [text(...vs.flatMap((v, i) => (i === 0 ? [qShow(v)] : [" + ", qShow(v)])), " = ", resultGap(tot, N), ` ${s.unit}`)],
        `Die Nenner ${vs.map((v) => v[1]).join(", ")} sind verschieden. Welcher gemeinsame Nenner passt zu allen?`, `${items.join(" + ")} = ${qText(tot, N)} ${s.unit}`),
        `${N} ist gemeinsam. Wie viele ${N}-tel sind ${vs.map((v) => mixedRaw(v[0], v[1])).join(", ")}?`),
      ((next: Step) => (s.key === "regal" ? withSolved(next, [shelfShow(cap, vs.map((v) => v[0] / v[1]), items, `${qText(tot, N)} ${s.unit}`)]) : next))(
        retry(step(`${s.q} Wie groß ist der Unterschied?`, [text(s.key === "koffer" ? "Der Rucksack " : "Es ", decision, ".   Unterschied: ", diffGap, ` ${s.unit}`)],
          `Vergleiche die Gesamtmenge mit ${cap} ${s.unit}. Ziehe die kleinere von der größeren ab.`,
          ok ? `${cap} ${s.unit} ${MINUS} ${qText(tot, N)} ${s.unit} = ${qText(diff, N)} ${s.unit} Platz bleibt.` : `${qText(tot, N)} ${s.unit} ${MINUS} ${cap} ${s.unit} = ${qText(diff, N)} ${s.unit} zu viel.`),
          `Schreibe ${cap} ${s.unit} als Bruch mit demselben Nenner wie die Gesamtmenge. Danach ziehst du die kleinere Menge von der größeren ab.`)),
    ],
  };
}

// ===========================================================================
// 2.3 Dezimalzahlen runden
// ===========================================================================

/** Runden auf `places` Nachkommastellen (0 = Einer); Ergebnis mit genau `places` Stellen (Endnullen bleiben) */
function roundDec(x: Dec, places: number): Dec {
  if (places >= x.d) return { n: x.n * P10(places - x.d), d: places };
  const f = P10(x.d - places);
  let q = Math.floor(x.n / f);
  if ((x.n - q * f) * 2 >= f) q++;
  return { n: q, d: places };
}
/** Abschneiden statt Runden */
function truncDec(x: Dec, places: number): Dec {
  if (places >= x.d) return x;
  return { n: Math.floor(x.n / P10(x.d - places)), d: places };
}

const PLACE = ["Einer", "Zehntel", "Hundertstel", "Tausendstel", "Zehntausendstel"];
const PLACE_DAT = ["Einern", "Zehnteln", "Hundertsteln", "Tausendsteln"];
/** Dativ („mit einer Nachkommastelle“) */
const NACHKOMMA_DAT = ["", "einer Nachkommastelle", "zwei Nachkommastellen", "drei Nachkommastellen", "vier Nachkommastellen"];
const NACHKOMMA = ["", "eine Nachkommastelle", "zwei Nachkommastellen", "drei Nachkommastellen", "vier Nachkommastellen"];
const placePhrase = (p: number, alt: boolean) => (alt && p > 0 ? NACHKOMMA[p] : PLACE[p]);

/** Dezimalzahl aus ganzem Teil und Ziffern nach dem Komma */
const decOf = (int: number, frac: number[]): Dec => ({ n: frac.reduce((s, v) => s * 10 + v, int), d: frac.length });
const digitsR = (rng: Rng, k: number, lastNonZero = true) => range(1, k).map((_, i) => (i === k - 1 && lastNonZero ? randInt(rng, 1, 9) : randInt(rng, 0, 9)));

/** Stellenwerttafel (nur Anzeige): Spalten H Z E | z h t zt */
function pvShow(x: Dec, minInt = 1): Content {
  const intDigits = String(intPart(x)).split("").map(Number);
  const intCols = Math.max(intDigits.length, minInt);
  const INT = ["E", "Z", "H", "T"];
  const DEC = ["z", "h", "t", "zt"];
  const columns = [...range(1, intCols).map((i) => INT[intCols - i]), ...DEC.slice(0, x.d)];
  const row: (string | NumberGap | null)[] = [];
  for (let k = intCols - 1; k >= 0; k--) row.push(k < intDigits.length ? String(intDigits[intDigits.length - 1 - k]) : null);
  for (let j = 1; j <= x.d; j++) row.push(String(digitOf(x, -j)));
  return { t: "placevalue", columns, rows: [row], commaAfter: intCols - 1 };
}

/** Stellenwerttafel mit Ziffernlücken für ein gerundetes Ergebnis (Endnullen müssen stehen, führende Stellen leer) */
function pvGaps(r: Dec, intCols: number, extraDec = 1): Content {
  const INT = ["E", "Z", "H", "T"];
  const DEC = ["z", "h", "t", "zt"];
  const intDigits = String(intPart(r)).split("").map(Number);
  const cols = Math.max(intCols, intDigits.length);
  const columns = [...range(1, cols).map((i) => INT[cols - i]), ...DEC.slice(0, r.d + extraDec)];
  const row: (string | NumberGap | null)[] = [];
  for (let k = cols - 1; k >= 0; k--) row.push(k < intDigits.length ? cellGap(intDigits[intDigits.length - 1 - k]) : blankGap());
  for (let j = 1; j <= r.d; j++) row.push(cellGap(digitOf(r, -j), [mistake(10, "In jedes Kästchen gehört genau eine Ziffer.")]));
  // eine Stelle mehr, die leer bleiben muss: Die Tafel verrät nicht, wo die gerundete Zahl endet
  for (let j = 0; j < extraDec; j++) row.push(blankGap());
  return { t: "placevalue", columns, rows: [row], commaAfter: cols - 1 };
}

function roundMistakes(x: Dec, p: number): Mistake[] {
  const r = roundDec(x, p);
  const out: Mistake[] = [];
  const t = truncDec(x, p);
  if (cmpDec(t, r) !== 0) out.push(m(val(t), "Abgeschnitten? Die Ziffer rechts daneben ist fünf oder größer – also aufrunden."));
  const up = { n: t.n + 1, d: p };
  if (cmpDec(up, r) !== 0 && cmpDec(t, r) === 0) out.push(m(val(up), "Die Ziffer rechts daneben ist kleiner als fünf – also abrunden."));
  for (const q of [p - 1, p + 1]) if (q >= 0 && q < x.d && q !== p) { const w = roundDec(x, q); if (cmpDec(w, r) !== 0) out.push(m(val(w), `Du hast auf ${PLACE[q]} gerundet, gesucht ist ${PLACE[p]}.`)); }
  out.push(m(val(x), "Du hast noch gar nicht gerundet."));
  return out;
}

// dezimal-runden-stelle -----------------------------------------------------------

const roundHint3 = (x: Dec) => `In ${fd(x)}: Kann beim Aufrunden ein Übertrag entstehen? Was gehört in die Kästchen rechts davon?`;

function rundenStelle(level: Level, rng: Rng): Draft {
  if (level < 3) {
    for (let attempt = 0; attempt < 500; attempt++) {
      const p = level === 1 ? pick(rng, [0, 1, 1]) : pick(rng, [0, 1, 2, 2, 3]);
      const d = level === 1 ? p + pick(rng, [1, 1, 2]) : Math.min(4, p + pick(rng, [1, 1, 2]));
      const int = level === 1 ? pick(rng, [randInt(rng, 0, 9), randInt(rng, 10, 99)]) : pick(rng, [randInt(rng, 0, 9), randInt(rng, 10, 99), randInt(rng, 100, 999)]);
      const x = decOf(int, digitsR(rng, d));
      const r = roundDec(x, p);
      const decider = digitOf(x, -(p + 1));
      const up = decider >= 5;
      if (up && (p === 0 ? int % 10 === 9 : digitOf(x, -p) === 9)) continue; // kein Übertrag über mehrere Stellen
      if (p > 0 && r.n % 10 === 0) continue; // keine Endnull (die gehört zu Stufe 3)
      if (p === 0 && r.n === 0) continue;
      const alt = level === 2 && rng() < 0.5;
      const phrase = placePhrase(p, alt);
      const rGap = dgap(r, { mistakes: roundMistakes(x, p) });
      if (level === 1) {
        return {
          steps: [
            step(
              `Runde ${fd(x)} auf ${phrase}. Welche Ziffer entscheidet?`,
              [pvShow(x), text("Rundungsstelle: ", { bold: PLACE[p] }, ".  entscheidende Ziffer: ", gap(decider, { width: 1, mistakes: [mistake(digitOf(x, -p), `Das ist die Ziffer bei den ${PLACE_DAT[p]}, also an der Rundungsstelle. Entscheidend ist die Ziffer rechts daneben.`)].filter((mm) => mm.value !== decider) }), " → ", sel(["abrunden", "aufrunden"], up ? 1 : 0))],
              `In ${fd(x)}: Wo stehen die ${PLACE[p]}? Welche Ziffer steht rechts daneben?`,
              `Bei den ${PLACE_DAT[p + 1]} steht ${decider}. ${up ? "5 oder mehr → aufrunden." : "Weniger als 5 → abrunden."}`,
            ),
            retry(step(
              `Runde ${fd(x)} auf ${phrase}.`,
              [text(`${fd(x)} ≈ `, rGap)],
              `Bei ${fd(x)} steht rechts von den ${PLACE_DAT[p]} die ${decider}. Wird die Ziffer ${digitOf(x, -p)} dadurch größer oder bleibt sie?`,
              `${fd(x)} ≈ ${fd(r, true)}`,
            ), `Rechts von der Rundungsstelle steht ${decider}. ${up ? "Das ist fünf oder mehr, also rundest du auf." : "Das ist weniger als fünf, also rundest du ab."}`),
          ],
        };
      }
      return {
        steps: [retry(step(
          `Runde auf ${phrase}.`,
          [text(`${fd(x)} ≈ `, rGap)],
          `In ${fd(x)}: Welche Ziffer steht rechts neben ${p === 0 ? "den Einern" : `der ${p}. Nachkommastelle`}?`,
          `Rechts neben der Rundungsstelle steht ${decider} → ${up ? "aufrunden" : "abrunden"}: ${fd(x)} ≈ ${fd(r, true)}`,
        ), `Rechts von der Rundungsstelle steht ${decider}. ${up ? "Das ist fünf oder mehr, also rundest du auf." : "Das ist weniger als fünf, also rundest du ab."}`)],
      };
    }
  }
  // Stufe 3: meist Übertrag über mehrere Stellen, Endnull bleibt stehen (ab und zu ohne Übertrag)
  const noCarry = rng() < 0.2;
  for (let attempt = 0; attempt < 500; attempt++) {
    const p = pick(rng, [0, 1, 1, 2, 2, 3]);
    if (noCarry) {
      const d = Math.min(4, p + 2);
      const x = decOf(randInt(rng, 0, 99), digitsR(rng, d));
      const r = roundDec(x, p);
      if (digitOf(x, -(p + 1)) >= 5 && (p === 0 ? intPart(x) % 10 === 9 : digitOf(x, -p) === 9)) continue;
      return {
        steps: [retry(step(
          `Runde ${fd(x)} auf ${placePhrase(p, rng() < 0.4)}. Trage das Ergebnis in die Stellenwerttafel ein.`,
          [pvShow(x), text("gerundet:"), pvGaps(r, String(intPart(x)).length + 1)],
          roundHint3(x),
          `${fd(x)} ≈ ${fd(r, true)}`,
        ), `Rechts von der Rundungsstelle steht ${digitOf(x, -(p + 1))}. ${digitOf(x, -(p + 1)) >= 5 ? "Das ist fünf oder mehr, also rundest du auf." : "Das ist weniger als fünf, also rundest du ab."}`)],
      };
    }
    const d = p + pick(rng, [1, 1, 2]);
    if (d > 4) continue;
    let int = pick(rng, [randInt(rng, 0, 9), randInt(rng, 10, 99), 9, 99, randInt(rng, 1, 9) * 10 + 9]);
    const frac = digitsR(rng, d);
    // Ziffern bis zur Rundungsstelle (ein Teil davon) auf 9, Entscheider ≥ 5
    const nines = randInt(rng, 1, Math.max(1, p));
    for (let j = p; j > p - nines && j >= 1; j--) frac[j - 1] = 9;
    if (p === 0) int = int - (int % 10) + 9;
    frac[p] = randInt(rng, 5, 9);
    if (frac[d - 1] === 0) frac[d - 1] = 1;
    const x = decOf(int, frac);
    const r = roundDec(x, p);
    if (p > 0 && r.n % 10 !== 0) continue;
    const alt = rng() < 0.4;
    const intCols = String(intPart(x)).length + 1;
    return {
      steps: [retry(step(
        `Runde ${fd(x)} auf ${placePhrase(p, alt)}. Trage das Ergebnis in die Stellenwerttafel ein.`,
        [pvShow(x), text("gerundet:"), pvGaps(r, intCols)],
        roundHint3(x),
        `${fd(x)} ≈ ${fd(r, true)}${p > 0 ? ` (die ${p === 1 ? "Endnull zeigt" : "Endnullen zeigen"}, dass auf ${PLACE[p]} gerundet wurde)` : ""}`,
      ), `Rechts von der Rundungsstelle steht ${digitOf(x, -(p + 1))}. ${digitOf(x, -(p + 1)) >= 5 ? "Das ist fünf oder mehr, also rundest du auf." : "Das ist weniger als fünf, also rundest du ab."}`)],
    };
  }
  return rundenStelle(2, rng);
}

// dezimal-runden-groessen -----------------------------------------------------------

const UNIT_NAME: Record<string, string> = { m: "Meter", kg: "Kilogramm", "€": "Euro", km: "Kilometer", l: "Liter", s: "Sekunden", cm: "Zentimeter" };

interface RCtx { key: string; unit: string; int: [number, number]; d: number[]; text: (x: string, v: string) => string }

const R1_CTX: RCtx[] = [
  { key: "wurf", unit: "m", int: [14, 45], d: [1, 2], text: (x, v) => `${x} wirft den Schlagball ${v} weit.` },
  { key: "kuerbis", unit: "kg", int: [3, 14], d: [1, 2], text: (_, v) => `Der größte Kürbis im Schulgarten wiegt ${v}.` },
  { key: "einkauf", unit: "€", int: [12, 89], d: [2], text: (x, v) => `${genitive(x)} Einkauf im Supermarkt kostet ${v}.` },
  { key: "schulweg", unit: "km", int: [1, 9], d: [1, 2], text: (x, v) => `${genitive(x)} Schulweg ist ${v} lang.` },
  { key: "aquarium", unit: "l", int: [40, 160], d: [1], text: (_, v) => `In das Aquarium der Klasse passen ${v} Wasser.` },
  { key: "radtour", unit: "km", int: [12, 48], d: [1, 2], text: (x, v) => `Das Fahrrad-Navi zeigt nach ${genitive(x)} Radtour ${v} an.` },
  { key: "sprung", unit: "m", int: [2, 4], d: [2], text: (x, v) => `${x} springt beim Sportfest ${v} weit.` },
];

const R2_CTX: (RCtx & { p: number; phrase: string })[] = [
  { key: "teilen", unit: "€", int: [2, 9], d: [4], p: 2, phrase: "auf Cent", text: (x, v) => `${x} teilt eine Rechnung mit Freunden. Der Taschenrechner zeigt ${v} pro Person.` },
  { key: "diesel", unit: "€", int: [1, 1], d: [3], p: 2, phrase: "auf Cent", text: (_, v) => `An der Tankstelle kostet ein Liter Diesel ${v}.` },
  { key: "paket", unit: "kg", int: [1, 9], d: [3], p: 1, phrase: "auf Zehntel Kilogramm", text: (_, v) => `Ein Paket wiegt ${v}.` },
  { key: "joggen", unit: "km", int: [2, 9], d: [3], p: 1, phrase: "auf Zehntel Kilometer", text: (x, v) => `${genitive(x)} Joggingrunde ist ${v} lang.` },
  { key: "lichtschranke", unit: "s", int: [7, 10], d: [3], p: 1, phrase: "auf Zehntelsekunden", text: (x, v) => `Die Lichtschranke misst für ${x} beim 50-m-Lauf ${v}.` },
  { key: "giesskanne", unit: "l", int: [3, 9], d: [2], p: 1, phrase: "auf Zehntel Liter", text: (_, v) => `In der Gießkanne sind ${v} Wasser.` },
  { key: "stoff", unit: "m", int: [1, 4], d: [3], p: 2, phrase: "auf Zentimeter (zwei Nachkommastellen)", text: (x, v) => `${x} braucht für ein Kostüm ${v} Stoff.` },
];

const R3_CTX: { key: string; small: string; big: string; f: number; intMin: number; intMax: number; d: number[]; p: number; text: (x: string, v: string) => string }[] = [
  { key: "kaefer", small: "mm", big: "cm", f: 10, intMin: 12, intMax: 49, d: [1], p: 0, text: (_, v) => `Ein Käfer ist ${v} lang.` },
  { key: "groesse", small: "cm", big: "m", f: 100, intMin: 128, intMax: 172, d: [0, 1], p: 1, text: (x, v) => `${x} ist ${v} groß.` },
  { key: "brett", small: "cm", big: "m", f: 100, intMin: 150, intMax: 890, d: [0, 1, 2], p: 0, text: (_, v) => `Ein Brett ist ${v} lang.` },
  { key: "paket", small: "g", big: "kg", f: 1000, intMin: 1200, intMax: 9800, d: [0], p: 1, text: (_, v) => `Ein Paket wiegt ${v}.` },
  { key: "weg", small: "m", big: "km", f: 1000, intMin: 1200, intMax: 8900, d: [0], p: 1, text: (x, v) => `${genitive(x)} Weg zum Sportplatz ist ${v} lang.` },
  { key: "sparschwein", small: "ct", big: "€", f: 100, intMin: 520, intMax: 4980, d: [0], p: 0, text: (x, v) => `Im Sparschwein von ${x} sind ${v}.` },
];

function unitVal(x: Dec, unit: string, keep = false) {
  return `${fd(x, keep)} ${unit}`;
}

function rundenGroessen(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  if (level === 1) {
    for (let attempt = 0; attempt < 300; attempt++) {
      const c = pick(rng, R1_CTX);
      const d = pick(rng, c.d);
      const x = decOf(randInt(rng, c.int[0], c.int[1]), digitsR(rng, d));
      const r = roundDec(x, 0);
      if (digitOf(x, -1) === 4 && d === 1) continue;
      return {
        context: "ganz: " + c.key,
        intro: [text(c.text(name, unitVal(x, c.unit, c.unit === "€")))],
        steps: [retry(step(
          `Runde auf ganze ${UNIT_NAME[c.unit]}.`,
          [text(`${unitVal(x, c.unit, c.unit === "€")} ≈ `, gap(val(r), { width: 3, unit: c.unit, mistakes: roundMistakes(x, 0) }))],
          `Bei ${unitVal(x, c.unit, c.unit === "€")} entscheidet die erste Ziffer nach dem Komma. Ist sie 5 oder größer?`,
          `Die erste Nachkommastelle ist ${digitOf(x, -1)} → ${digitOf(x, -1) >= 5 ? "aufrunden" : "abrunden"}: ${fd(r)} ${c.unit}`,
        ), `Die erste Ziffer nach dem Komma ist ${digitOf(x, -1)}. ${digitOf(x, -1) >= 5 ? "Sie ist fünf oder mehr, also rundest du auf." : "Sie ist kleiner als fünf, also rundest du ab."}`)],
      };
    }
  }
  if (level === 2) {
    for (let attempt = 0; attempt < 300; attempt++) {
      const c = pick(rng, R2_CTX);
      const d = pick(rng, c.d);
      const x = decOf(randInt(rng, c.int[0], c.int[1]), digitsR(rng, d));
      const r = roundDec(x, c.p);
      if (r.n % 10 === 0) continue;
      if (digitOf(x, -c.p) === 9 && digitOf(x, -(c.p + 1)) >= 5) continue;
      return {
        context: "genau: " + c.key,
        intro: [text(c.text(name, unitVal(x, c.unit)))],
        steps: [retry(step(
          `Runde ${c.phrase}.`,
          [text(`${unitVal(x, c.unit)} ≈ `, dgap(r, { unit: c.unit, mistakes: roundMistakes(x, c.p) }))],
          `In ${unitVal(x, c.unit)} entscheidet die Ziffer rechts von ${c.p === 2 ? "den Hundertsteln" : "den Zehnteln"}. Welche ist das?`,
          `${unitVal(x, c.unit)} ≈ ${unitVal(r, c.unit, true)}`,
        ), `Rechts von der Rundungsstelle steht ${digitOf(x, -(c.p + 1))}. ${digitOf(x, -(c.p + 1)) >= 5 ? "Sie ist fünf oder mehr, also rundest du auf." : "Sie ist kleiner als fünf, also rundest du ab."}`)],
      };
    }
  }
  for (let attempt = 0; attempt < 300; attempt++) {
    const c = pick(rng, R3_CTX);
    const d = pick(rng, c.d);
    const xs: Dec = decOf(randInt(rng, c.intMin, c.intMax), d === 0 ? [] : digitsR(rng, d));
    if (d === 0 && xs.n % 10 === 0) continue;
    const e = String(c.f).length - 1;
    const xb: Dec = { n: xs.n, d: xs.d + e };
    const r = roundDec(xb, c.p);
    if (c.p > 0 && r.n % 10 === 0) continue;
    if (c.p === 0 && r.n === 0) continue;
    const xbN = norm(xb);
    return {
      context: "umrechnen: " + c.key,
      intro: [text(c.text(name, unitVal(xs, c.small)))],
      steps: [
        retry(step(`Rechne in ${UNIT_NAME[c.big] ?? c.big} um.`, [text(`${unitVal(xs, c.small)} = `, dgap(xbN, { unit: c.big }))],
          `In ${unitVal(xs, c.small)}: Wie viele ${c.small} sind 1 ${c.big}? Wohin wandert das Komma?`, `${unitVal(xs, c.small)} = ${unitVal(xbN, c.big)}`),
          `1 ${c.big} sind ${c.f} ${c.small}. Also rückst du das Komma um ${e} ${e === 1 ? "Stelle" : "Stellen"} nach links.`),
        retry(step(`Runde auf ${c.p === 0 ? "ganze " + (UNIT_NAME[c.big] ?? c.big) : "Zehntel " + (UNIT_NAME[c.big] ?? c.big)}.`, [text(`${unitVal(xbN, c.big)} ≈ `, dgap(r, { unit: c.big, mistakes: roundMistakes(xb, c.p) }))],
          `In ${unitVal(xbN, c.big)}: Welche Ziffer steht rechts neben der Rundungsstelle?`, `${unitVal(xbN, c.big)} ≈ ${unitVal(r, c.big, true)}`),
          `Rechts von der Rundungsstelle steht ${digitOf(xb, -(c.p + 1))}. ${digitOf(xb, -(c.p + 1)) >= 5 ? "Sie ist fünf oder mehr, also rundest du auf." : "Sie ist kleiner als fünf, also rundest du ab."}`),
      ],
    };
  }
  return rundenGroessen(2, rng);
}

const fmtInt = (n: number) => (n >= 10000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : String(n));

// dezimal-runden-sinnvoll -----------------------------------------------------------

/** Taschenrechneranzeige: 9 Nachkommastellen, gerundet */
function display(num: number, den: number): string {
  const x = { n: Math.round((num * 1e9) / den), d: 9 };
  return fd(x, true);
}

function rundenSinnvoll(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  if (level === 1) {
    // Durchschnitte und Preise je Stück: Hier rundet man ganz normal (kein Verteilen, bei dem etwas fehlen würde).
    // sum(k): Summe in Hundertsteln (ct, cm, l/m² …), passend zu k Werten; p = sinnvolle Rundungsstelle (Standard 2)
    const ctxs: { key: string; unit: string; p?: number; sum: (k: number) => number; k: number[]; text: (sum: string, k: number) => string; q: string; why: string }[] = [
      { key: "wurf", unit: "m", sum: (k) => randInt(rng, k * 1500, k * 3800), k: [3, 6, 7], text: (sum, k) => `${name} wirft beim Sportfest ${k}-mal. Alle Würfe zusammen sind ${sum} m weit.`, q: "Wie weit ist ein Wurf im Durchschnitt? Welche Angabe ist sinnvoll?", why: "Weiten gibt man auf Zentimeter genau an." },
      { key: "sprung", unit: "m", sum: (k) => randInt(rng, k * 250, k * 420), k: [3, 6, 7], text: (sum, k) => `Die ${k} Weitsprünge von ${name} sind zusammen ${sum} m weit.`, q: "Wie weit ist ein Sprung im Durchschnitt? Welche Angabe ist sinnvoll?", why: "Weitsprünge misst man auf Zentimeter genau." },
      { key: "grundpreis", unit: "€", sum: () => randInt(rng, 99, 399), k: [3, 6, 7, 9], text: (sum, k) => `Eine Packung mit ${k} Müsliriegeln kostet ${sum} €.`, q: "Wie viel kostet ein Riegel? Welche Angabe ist sinnvoll?", why: "Preise gibt man auf Cent genau an." },
      { key: "taschengeld", unit: "€", sum: () => randInt(rng, 40, 120) * 100, k: [3, 6, 7, 9], text: (sum, k) => `${k} Kinder einer Umfrage bekommen zusammen ${sum} € Taschengeld im Monat.`, q: "Wie viel ist das im Durchschnitt pro Kind? Welche Angabe ist sinnvoll?", why: "Geldbeträge gibt man auf Cent genau an." },
      { key: "fahrt", unit: "€", sum: (k) => randInt(rng, k * 180, k * 320) * 100, k: [23, 26, 27, 28, 29, 31], text: (sum, k) => `Die Klassenfahrt der 6c kostet für alle ${k} Kinder zusammen ${sum} €.`, q: "Wie viel ist das im Durchschnitt pro Kind? Welche Angabe ist sinnvoll?", why: "Geldbeträge gibt man auf Cent genau an." },
      { key: "urlaub", unit: "km", p: 0, sum: (k) => randInt(rng, k * 180, k * 520) * 100, k: [3, 6, 7], text: (sum, k) => `Familie Yilmaz fährt in den Ferien an ${k} Tagen zusammen ${sum} km mit dem Auto.`, q: "Wie viele Kilometer sind das im Durchschnitt pro Tag? Welche Angabe ist sinnvoll?", why: "Für eine durchschnittliche Tagesstrecke reichen ganze Kilometer." },
      { key: "regen", unit: "l/m²", p: 1, sum: (k) => randInt(rng, k * 12, k * 95) * 10, k: [3, 6, 7], text: (sum, k) => `In ${k} Tagen fallen in Bremen zusammen ${sum} Liter Regen pro Quadratmeter.`, q: "Wie viel Regen pro Quadratmeter ist das im Durchschnitt pro Tag? Welche Angabe ist sinnvoll?", why: "Regenmengen gibt der Wetterdienst in Zehntel Litern pro Quadratmeter an." },
    ];
    for (let attempt = 0; attempt < 300; attempt++) {
      // Einer-/Zehntel-Kontexte etwas häufiger: Die richtige Option hat nicht fast immer zwei Nachkommastellen
      const c = pickW(rng, ctxs, ctxs.map((ctx) => (ctx.p === undefined ? 1 : 2.2)));
      const k = pick(rng, c.k);
      const S = c.sum(k); // in Hundertsteln
      if ((S * 100) % k === 0) continue;
      const p = c.p ?? 2;
      const x: Dec = { n: Math.floor((S * 1e4) / k), d: 6 };
      const r = roundDec(x, p);
      const t = truncDec(x, p);
      // zu ungenau: eine Stelle gröber (bei Cent-Beträgen unter 1 auf Zehntel, sonst auf Einer; ganze Zahlen auf Zehner)
      const whole = p === 0 ? { n: Math.round(val(x) / 10) * 10, d: 0 } : p === 1 ? roundDec(x, 0) : intPart(x) === 0 ? roundDec(x, 1) : roundDec(x, 0);
      const disp = display(S, 100 * k);
      const unit = (v: string) => `${v} ${c.unit}`;
      const correct = unit(fd(r, true));
      const other = unit(cmpDec(r, t) !== 0 ? fd(t, true) : fd(roundDec(x, p + 1), true));
      if (fd(whole) === fd(r) || other === correct) continue;
      const sumText = c.unit === "€" ? fd({ n: S, d: 2 }, true) : fd({ n: S, d: 2 });
      return {
        context: "anzeige: " + c.key,
        intro: [text(c.text(sumText, k), ` Der Taschenrechner zeigt ${disp}.`)],
        steps: [step(
          c.q,
          [choiceK1b(rng, [correct], [unit(disp), other, unit(fd(whole))])],
          `Der Taschenrechner zeigt ${disp}. Welche Stelle der Anzeige ist im Alltag sinnvoll?`,
          `${c.why} ${disp} ≈ ${correct}. Die ganze Anzeige ist viel zu genau, ${unit(fd(whole))} zu ungenau${cmpDec(r, t) !== 0 ? `, ${unit(fd(t, true))} ist abgeschnitten statt gerundet` : ""}.`,
        )],
      };
    }
  }
  if (level === 2) {
    const ctxs = [
      { key: "fieber", unit: "°C", p: 1, make: () => { const t = randInt(rng, 376, 399); return decOf(Math.floor(t / 10), [t % 10, ...digitsR(rng, 2)]); }, text: (v: string) => `${name} hat Fieber. Ein sehr genaues Messgerät zeigt ${v}.`, why: "Fieber gibt man in Zehntel Grad an." },
      { key: "kosten", unit: "€", p: 2, make: () => decOf(randInt(rng, 3, 28), digitsR(rng, 4)), text: (v: string) => `Bei der Klassenfahrt kostet der Bus pro Kind ${v} (Taschenrechner).`, why: "Geld gibt man in Cent an – zwei Nachkommastellen." },
      { key: "groesse", unit: "m", p: 2, make: () => decOf(1, [randInt(rng, 2, 7), ...digitsR(rng, 3)]), text: (v: string) => `Ein Laser-Messgerät misst ${genitive(name)} Körpergröße: ${v}.`, why: "Körpergrößen gibt man in Zentimetern an – zwei Nachkommastellen in Metern." },
      { key: "strecke", unit: "km", p: 0, make: () => decOf(randInt(rng, 110, 190), digitsR(rng, 3)), text: (v: string) => `Ein Programm berechnet für die Fahrt von Bremen nach Hannover ${v}. ${name} erzählt der Oma, wie weit die Fahrt ist.`, why: "Wenn man jemandem erzählt, wie weit eine Fahrt ist, reichen ganze Kilometer." },
      { key: "sprung", unit: "m", p: 2, make: () => decOf(randInt(rng, 2, 4), digitsR(rng, 4)), text: (v: string) => `Ein Video-Messsystem misst ${genitive(name)} Weitsprung: ${v}.`, why: "Weitsprünge werden auf Zentimeter genau angegeben." },
      { key: "rodeln", unit: "s", p: 3, make: () => decOf(randInt(rng, 44, 53), digitsR(rng, 5)), text: (v: string) => `Beim Rodel-Weltcup misst die Zeitmessung für einen Lauf sehr genau ${v}.`, why: "Im Rodelsport werden Zeiten auf Tausendstelsekunden angegeben – oft entscheidet eine Tausendstelsekunde über den Sieg." },
      { key: "stoppuhr", unit: "s", p: 1, make: () => decOf(randInt(rng, 7, 11), [randInt(rng, 0, 9), randInt(rng, 0, 9), 5]), text: (v: string) => `Beim 50-m-Lauf stoppen zwei Kinder mit der Hand. Aus beiden Zeiten wird der Mittelwert ${v} berechnet.`, why: "Mit der Hand kann man nicht genauer als auf Zehntelsekunden stoppen." },
    ];
    for (let attempt = 0; attempt < 300; attempt++) {
      const c = pick(rng, ctxs);
      const x = c.make();
      const r = roundDec(x, c.p);
      if (c.p > 0 && r.n % 10 === 0) continue;
      const options = ["auf Einer", "auf Zehntel", "auf Hundertstel", "auf Tausendstel"];
      return {
        context: "messwert: " + c.key,
        intro: [text(c.text(`${fd(x)} ${c.unit}`))],
        steps: [
          step("Auf welche Stelle rundet man hier sinnvoll?", [{ t: "choice", options, answer: [c.p] }], `Der Messwert ist ${fd(x)} ${c.unit}. Auf welche Stelle reicht die Genauigkeit im Alltag?`, c.why),
          retry(step(`Runde auf ${PLACE[c.p]}.`, [text(`${fd(x)} ${c.unit} ≈ `, dgap(r, { unit: c.unit, mistakes: roundMistakes(x, c.p) }))], `In ${fd(x)} ${c.unit}: Welche Ziffer steht rechts neben der Rundungsstelle?`, `${fd(x)} ${c.unit} ≈ ${fd(r, true)} ${c.unit}`),
            `Rechts von der Rundungsstelle steht ${digitOf(x, -(c.p + 1))}. ${digitOf(x, -(c.p + 1)) >= 5 ? "Sie ist fünf oder mehr, also rundest du auf." : "Sie ist kleiner als fünf, also rundest du ab."}`),
        ],
      };
    }
  }
  const noRound = [
    "der Weltrekord im 100-m-Lauf: 9,58 s",
    "der Preis an der Supermarktkasse: 2,49 €",
    `der Kontostand auf ${genitive(name)} Sparbuch: 153,27 €`,
    "die Siegerzeit beim Schwimmwettkampf: 58,43 s",
    "die Menge Hustensaft laut Beipackzettel: 2,5 ml",
    "der Unterschied zwischen Platz 1 und 2 beim Skirennen: 0,03 s",
    "der Eintrittspreis im Freibad: 3,50 €",
  ];
  const canRound = [
    "die Entfernung Hannover – Braunschweig für die Ausflugsplanung: 64,8 km",
    "die Einwohnerzahl von Regensburg in einem Zeitungsartikel: 167 874",
    "die Temperatur im Wetterbericht: 18,46 °C",
    "die durchschnittliche Körpergröße in der Klasse: 1,4867 m",
    "die Länge der Weser in einem Sachbuch: 451,6 km",
    "die Fahrzeit mit dem Rad zur Oma: 23,4 min",
    "die Höhe des Brockens für ein Plakat: 1141,2 m",
  ];
  const correct = sample(rng, noRound, randInt(rng, 2, 3));
  const wrong = sample(rng, canRound, 5 - correct.length);
  return {
    context: "nicht-runden",
    steps: [step(
      "Bei welchen Angaben darf man nicht runden?",
      [multiChoice(rng, correct, wrong)],
      "Von den 5 Angaben darf man einige nicht runden. Bei welchen kommt es auf jede Stelle an?",
      `Nicht runden: ${correct.join("; ")}. Bei den anderen reicht ein ungefährer Wert.`,
    )],
  };
}

// dezimal-runden-rueckwaerts ---------------------------------------------------------

function rundenRueckwaerts(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const T = decOf(randInt(rng, 0, 20), [randInt(rng, 1, 8)]);
    const lo = T.n * 10 - 5;
    const kIn = randInt(rng, 2, 4);
    const inside = sample(rng, range(lo, lo + 9).filter((v) => v % 10 !== 0), kIn).map((v) => ({ n: v, d: 2 }));
    const near = [lo - 1, lo + 10, lo - 3, lo + 12, lo + 15, lo - 8].filter((v) => v > 0 && v % 10 !== 0);
    const outside = sample(rng, near, 6 - kIn).map((v) => ({ n: v, d: 2 }));
    const correct = inside.map((x) => fd(x));
    return {
      steps: [step(
        `Welche Zahlen ergeben auf Zehntel gerundet ${fd(T)}?`,
        [multiChoice(rng, correct, outside.map((x) => fd(x)))],
        `Welche der Zahlen ergeben gerundet ${fd(T)}? Prüfe bei jeder die zweite Nachkommastelle.`,
        `Auf ${fd(T)} runden alle Zahlen von ${fd({ n: lo, d: 2 })} bis ${fd({ n: lo + 9, d: 2 })}, zum Beispiel ${correct.length > 1 ? `${correct.slice(0, -1).join(", ")} und ${correct[correct.length - 1]}` : correct[0]}. Gegenprobe: ${fd({ n: lo - 1, d: 2 })} und ${fd({ n: lo + 10, d: 2 })} runden nicht mehr auf ${fd(T)}.`,
      )],
    };
  }
  if (level === 2) {
    const p = pick(rng, [1, 1, 2]);
    const T = decOf(randInt(rng, 0, 60), digitsR(rng, p));
    const k = p + 1;
    const smallest = rng() < 0.6;
    const lo: Dec = { n: T.n * 10 - 5, d: k };
    const hi: Dec = { n: T.n * 10 + 4, d: k };
    const ans = smallest ? lo : hi;
    return {
      steps: [step(
        `Welche Zahl mit ${NACHKOMMA_DAT[k]} ist die ${smallest ? "kleinste" : "größte"}, die auf ${PLACE[p]} gerundet ${fd(T)} ergibt?`,
        [text(`${smallest ? "kleinste" : "größte"} Zahl: `, dgap(ans, { mistakes: [m(val({ n: T.n * 10, d: k }), "Diese Zahl ergibt gerundet zwar " + fd(T) + ", aber es gibt eine " + (smallest ? "kleinere" : "größere") + "."), m(val({ n: T.n * 10 + (smallest ? -6 : 5), d: k }), `Diese Zahl wird auf ${fd({ n: T.n + (smallest ? -1 : 1), d: p }, true)} gerundet.`), smallest ? m(val({ n: T.n * 10 - 1, d: k }), `Diese Zahl ergibt gerundet zwar ${fd(T, true)}, aber es gibt eine kleinere.`) : m(val({ n: T.n * 10 + 9, d: k }), `Diese Zahl wird auf ${fd({ n: T.n + 1, d: p }, true)} gerundet.`)] }))],
        `Die Zahl wird auf ${PLACE[p]} gerundet zu ${fd(T)}. ${smallest ? "Ab welcher Ziffer an der nächsten Stelle wird aufgerundet?" : "Bis zu welcher Ziffer an der nächsten Stelle wird abgerundet?"}`,
        smallest ? `${fd(lo)} wird aufgerundet auf ${fd(T)}; ${fd({ n: lo.n - 1, d: k })} würde abgerundet.` : `${fd(hi)} wird abgerundet auf ${fd(T)}; ${fd({ n: hi.n + 1, d: k })} würde aufgerundet.`,
      )],
    };
  }
  // Stufe 3: Rundungsstelle an der letzten Ziffer erkennen – auch an einer Endnull („2,0“ ist auf Zehntel gerundet, „2“ auf Einer)
  const p = pick(rng, [0, 1, 1, 2, 2, 3]);
  const options = ["auf Einer", "auf Zehntel", "auf Hundertstel", "auf Tausendstel"];
  const k = p + 1;
  if (p === 0) {
    const Ti = randInt(rng, 1, 99);
    if (Ti % 10 === 0) return rundenRueckwaerts(3, rng);
    const T: Dec = { n: Ti, d: 0 };
    const lo: Dec = { n: Ti * 10 - 5, d: 1 };
    return {
      intro: [text(`Eine Zahl wurde gerundet. Das Ergebnis ist ${Ti}.`)],
      steps: [
        step("Auf welche Stelle wurde gerundet?", [{ t: "choice", options, answer: [0] }], `Das Ergebnis ${Ti} hat keine Nachkommastelle. Was sagt das über die Rundungsstelle?`, `${Ti} hat keine Nachkommastelle: gerundet auf Einer. ${Ti},0 wäre auf Zehntel gerundet.`),
        step(`Welche Zahl mit ${NACHKOMMA_DAT[k]} ist die kleinste, die auf Einer gerundet ${Ti} ergibt?`,
          [text("kleinste Zahl: ", dgap(lo, { mistakes: [m(Ti, "Es gibt eine kleinere Zahl, die auch aufgerundet wird."), m(val({ n: Ti * 10 - 1, d: 1 }), "Diese Zahl ergibt gerundet zwar " + Ti + ", aber es gibt eine kleinere.")] }))],
          `Die kleinste Zahl runden wir auf ${Ti}. Ab welcher Ziffer an der nächsten Stelle wird aufgerundet?`, `${fd(lo)} ≈ ${fd(T)}; ${fd({ n: lo.n - 1, d: 1 })} ≈ ${Ti - 1}`),
      ],
    };
  }
  const base = decOf(randInt(rng, 0, 99), p === 1 ? [] : digitsR(rng, p - 1));
  const T: Dec = { n: base.n * 10, d: p }; // endet auf 0
  if (T.n === 0) return rundenRueckwaerts(3, rng);
  const lo: Dec = { n: T.n * 10 - 5, d: k };
  const shorter: Dec = { n: T.n / 10, d: p - 1 };
  return {
    intro: [text(`Eine Zahl wurde gerundet. Das Ergebnis ist ${fd(T, true)}.`)],
    steps: [
      step("Auf welche Stelle wurde gerundet?", [{ t: "choice", options, answer: [p] }], `Das Ergebnis ${fd(T, true)} endet auf 0. Was zeigt diese Endnull über die Rundungsstelle?`, `${fd(T, true)} hat ${NACHKOMMA[p]}: gerundet auf ${PLACE[p]}. ${fd(shorter)} wäre auf ${PLACE[p - 1]} gerundet.`),
      step(`Welche Zahl mit ${NACHKOMMA_DAT[k]} ist die kleinste, die auf ${PLACE[p]} gerundet ${fd(T, true)} ergibt?`,
        [text("kleinste Zahl: ", dgap(lo, { mistakes: [m(val({ n: shorter.n * 10 - 5, d: p }), `Das ist die kleinste Zahl für ${fd(shorter)} (gerundet auf ${PLACE[p - 1]}). Hier wurde aber auf ${PLACE[p]} gerundet.`), m(val({ n: T.n * 10, d: k }), "Es gibt eine kleinere Zahl, die auch aufgerundet wird.")] }))],
        `Die kleinste Zahl runden wir auf ${fd(T, true)}. Ab welcher Ziffer an der nächsten Stelle wird aufgerundet?`, `${fd(lo)} ≈ ${fd(T, true)}; ${fd({ n: lo.n - 1, d: k })} ≈ ${fd({ n: T.n - 1, d: p }, true)}`),
    ],
  };
}

// dezimal-runden-fehler -----------------------------------------------------------------

const RF_OK = "Die Rundung stimmt.";
const RF_PLACE = "Auf die falsche Stelle gerundet.";
const RF_TRUNC = "Abgeschnitten statt aufgerundet.";
const RF_CARRY = "Der Übertrag wurde nicht weitergegeben.";
const RF_ZERO = "Die Endnull wurde weggelassen.";

function rundenFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  for (let attempt = 0; attempt < 500; attempt++) {
    if (level < 3) {
      const p = pick(rng, [0, 1, 2]);
      const d = p + pick(rng, [1, 2]);
      const x = decOf(randInt(rng, 0, 99), digitsR(rng, d));
      const r = roundDec(x, p);
      if (p > 0 && r.n % 10 === 0) continue;
      // Stufenfehler bei etwa 60 %, sonst „stimmt“ oder der jeweils andere typische Fehler
      // Richtig-Quote etwa 40 %, kein Fehler deutlich häufiger als die anderen Optionen
      const kind = level === 1 ? pickW(rng, ["place", "ok", "trunc"], [3.6, 2.8, 3.6]) : pickW(rng, ["trunc", "ok", "place"], [4.2, 2.8, 3]);
      if (kind === "trunc" && digitOf(x, -(p + 1)) < 5) continue;
      let shown: Dec;
      let err: string;
      if (kind === "ok") { shown = r; err = RF_OK; }
      else if (kind === "place") {
        const q = pick(rng, [p - 1, p + 1].filter((v) => v >= 0 && v < x.d));
        if (q === undefined) continue;
        shown = roundDec(x, q);
        if (cmpDec(shown, r) === 0) continue;
        if (q > 0 && shown.n % 10 === 0) continue;
        err = RF_PLACE;
      } else {
        shown = truncDec(x, p);
        if (cmpDec(shown, r) === 0) continue;
        err = RF_TRUNC;
      }
      const options = level === 1 ? [RF_OK, RF_PLACE, RF_TRUNC] : [RF_OK, RF_PLACE, RF_TRUNC, RF_ZERO];
      return {
        intro: [text(`Runde ${fd(x)} auf ${PLACE[p]}. ${name} schreibt: ${fd(x)} ≈ ${fd(shown, true)}`)],
        steps: [
          step("Was stimmt?", [{ t: "choice", options, answer: [options.indexOf(err)] }], `In ${fd(x)}: Wo stehen die ${PLACE[p]}? Welche Ziffer steht rechts daneben?`,
            err === RF_OK ? "Die Rundung stimmt." : err === RF_PLACE ? `${name} hat auf ${PLACE[shown.d]} gerundet statt auf ${PLACE[p]}.` : `Rechts neben der Rundungsstelle steht ${digitOf(x, -(p + 1))} – also muss man aufrunden.`),
          unlessOk(retry(step("Gib das richtig gerundete Ergebnis an.", [text(`${fd(x)} ≈ `, dgap(r, { mistakes: roundMistakes(x, p) }))], `In ${fd(x)} entscheidet die Ziffer direkt rechts neben der Rundungsstelle. Welche ist das?`, `${fd(x)} ≈ ${fd(r, true)}`), `Rechts von der Rundungsstelle steht ${digitOf(x, -(p + 1))}. ${digitOf(x, -(p + 1)) >= 5 ? "Sie ist fünf oder mehr, also rundest du auf." : "Sie ist kleiner als fünf, also rundest du ab."}`), options, RF_OK),
        ],
      };
    }
    // Stufe 3: Übertrag über mehrere Stellen
    const p = pick(rng, [1, 2, 2]);
    const d = p + 1;
    const int = randInt(rng, 1, 999);
    const frac = range(1, d).map(() => 9);
    frac[d - 1] = randInt(rng, 5, 9);
    for (let j = 0; j < p - 2; j++) frac[j] = randInt(rng, 0, 8);
    const x = decOf(int, frac);
    const r = roundDec(x, p);
    if (r.n % 10 !== 0) continue;
    const kind = pickW(rng, ["carry", "zero", "trunc", "ok"], [2.2, 1.8, 1.8, 4.2]);
    let shownText: string;
    let err: string;
    if (kind === "carry") {
      // die Neunen bis zur Rundungsstelle werden 0, der Übertrag an die Stelle davor fehlt: 912,995 → 912,00
      const t = truncDec(x, p);
      let n = t.n;
      let k = 0;
      while (k < p && n % 10 === 9) { n = Math.floor(n / 10); k++; }
      shownText = fd({ n: n * P10(k), d: p }, true);
      err = RF_CARRY;
    }
    else if (kind === "zero") { shownText = fd(r); err = RF_ZERO; }
    else if (kind === "trunc") { shownText = fd(truncDec(x, p), true); err = RF_TRUNC; }
    else { shownText = fd(r, true); err = RF_OK; }
    if (kind === "carry" && shownText === fd(r, true)) continue;
    const options = [RF_OK, RF_TRUNC, RF_CARRY, RF_ZERO];
    const intCols = String(intPart(x)).length + 1;
    return {
      intro: [text(`Runde ${fd(x)} auf ${PLACE[p]}. ${name} schreibt: ${fd(x)} ≈ ${shownText}`)],
      steps: [
        step("Was stimmt?", [{ t: "choice", options, answer: [options.indexOf(err)] }], `Vergleiche ${fd(x)} ≈ ${shownText} Stelle für Stelle. Achte auch auf die Endnullen.`,
          err === RF_OK ? "Die Rundung stimmt." : err === RF_CARRY ? "Aus 9 + 1 wird 10: Der Übertrag wandert bis zur Stelle davor weiter." : err === RF_ZERO ? `Gerundet auf ${PLACE[p]} braucht die Zahl ${NACHKOMMA[p]} – die Endnull${p > 1 ? "en bleiben" : " bleibt"} stehen.` : "Rechts neben der Rundungsstelle steht 5 oder mehr – also muss man aufrunden."),
        unlessOk(retry(step("Trage das richtig gerundete Ergebnis in die Stellenwerttafel ein.", [pvGaps(r, intCols)], `In ${fd(x)} steht bei der Rundungsstelle eine Neun. Was schreibst du dorthin, und wohin geht der Übertrag?`, `${fd(x)} ≈ ${fd(r, true)}`), "Rechts neben der Rundungsstelle entscheidet die Ziffer: ab fünf wird aufgerundet. Stehen dort Neunen, wandert der Übertrag über sie hinweg nach links."), options, RF_OK),
      ],
    };
  }
  return rundenFehler(level, rng);
}

// ===========================================================================
// 2.4 Dezimalzahlen addieren und subtrahieren
// ===========================================================================

/** Fehlerwerte bei nicht stellengerechtem Rechnen (Ziffernfolgen rechtsbündig) */
function misaligned(a: Dec, b: Dec, plus: boolean): number[] {
  const out: number[] = [];
  if (a.d !== b.d) {
    const Dm = Math.max(a.d, b.d);
    const v = plus ? a.n + b.n : a.n - b.n;
    if (v > 0) out.push(v / P10(Dm));
    const v2 = plus ? a.n + b.n : a.n - b.n;
    if (v2 > 0) out.push(v2 / P10(Math.min(a.d, b.d)));
  }
  return out.filter((v) => Number.isFinite(v));
}

const decStr = (x: Dec) => fd(x);

// dezimal-add-kopf ---------------------------------------------------------------------

function addKopf(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 500; attempt++) {
    const plus = rng() < 0.55;
    let a: Dec, b: Dec;
    if (level === 1) {
      a = decOf(randInt(rng, 1, 9), [randInt(rng, 1, 9)]);
      b = decOf(randInt(rng, 0, 9), [randInt(rng, 1, 9)]);
      const ai = intPart(a), bi = intPart(b), af = a.n % 10, bf = b.n % 10;
      if (plus && (af + bf >= 10 || ai + bi >= 10)) continue;
      if (!plus && (af < bf || ai < bi || (af === bf && ai === bi))) continue;
    } else if (level === 2) {
      const kind = pick(rng, ["nat+dec", "nat-dec", "zehntel", "stellen"]);
      if (kind === "nat+dec") { a = decOf(randInt(rng, 2, 20), []); b = decOf(randInt(rng, 0, 9), digitsR(rng, pick(rng, [1, 2]))); }
      else if (kind === "nat-dec") { a = decOf(randInt(rng, 3, 20), []); b = decOf(randInt(rng, 0, 2), digitsR(rng, pick(rng, [1, 2]))); if (!plus) { /* ok */ } }
      else if (kind === "zehntel") { a = decOf(randInt(rng, 1, 9), [randInt(rng, 1, 9)]); b = decOf(randInt(rng, 0, 3), [randInt(rng, 1, 9)]); const af = a.n % 10, bf = b.n % 10; if (plus ? af + bf < 10 : af >= bf) continue; }
      else { a = decOf(randInt(rng, 1, 9), [randInt(rng, 1, 9)]); b = decOf(randInt(rng, 0, 5), digitsR(rng, 2)); }
      if (kind === "nat-dec" && plus) continue;
      if (kind === "nat+dec" && !plus) continue;
    } else {
      const kind = pick(rng, ["tausendstel", "hundertstel", "gemischt"]);
      if (kind === "tausendstel") { a = decOf(randInt(rng, 10, 99), digitsR(rng, 3)); b = rng() < 0.5 ? decOf(0, [0, randInt(rng, 1, 9)]) : decOf(0, [randInt(rng, 1, 9), randInt(rng, 1, 9)]); }
      else if (kind === "hundertstel") { a = decOf(randInt(rng, 0, 5), [randInt(rng, 1, 9), randInt(rng, 1, 9)]); b = decOf(randInt(rng, 0, 3), [randInt(rng, 1, 9), randInt(rng, 1, 9)]); const af = a.n % 100, bf = b.n % 100; if (plus ? af + bf < 100 : af >= bf) continue; }
      else { a = decOf(randInt(rng, 1, 20), digitsR(rng, 3)); b = decOf(randInt(rng, 0, 9), digitsR(rng, 1)); }
    }
    const r = plus ? sumDec([a, b]) : subDec(a, b);
    if (r.n <= 0) continue;
    const wrong = misaligned(a, b, plus).map((v) => m(v, "Achte auf die Stellen: Zehntel zu Zehnteln, Hundertstel zu Hundertsteln."));
    if (!plus && b.d > 0 && a.d === 0) {
      const q = P10(b.d);
      const wrongN = (a.n - intPart(b)) * q + (q - (b.n % q));
      wrong.push(m(wrongN / q, `Du musst ${fd(b)} ganz abziehen. Ergänze: ${fd(a)} = ${fd({ n: a.n * q, d: b.d }, true)}.`));
    }
    // Subtraktion: fehlende Stellen oben einfach „heruntergeholt“ (9,3 − 1,47 → 7,97)
    if (!plus && b.d > a.d) {
      const q = P10(b.d - a.d);
      const top = a.n - Math.floor(b.n / q);
      if (top >= 0) wrong.push(m((top * q + (b.n % q)) / P10(b.d), `Denk dir ${fd(a)} = ${fd({ n: a.n * q, d: b.d }, true)} und rechne dann Stelle für Stelle.`));
    }
    // Übergang bei den Zehnteln: 1,1 + 3,9 → 4,10
    if (plus && a.d === 1 && b.d === 1 && (a.n % 10) + (b.n % 10) >= 10) {
      const t = (a.n % 10) + (b.n % 10);
      wrong.push(m(intPart(a) + intPart(b) + t / 100, `${t} Zehntel sind ${fd({ n: t, d: 1 })} – das gibt einen Übertrag zu den Einern.`));
    }
    if (level === 3 && a.d === 2 && b.d === 2 && plus && (a.n % 100) + (b.n % 100) >= 100) {
      const h = (a.n % 100) + (b.n % 100);
      wrong.push(m(((intPart(a) + intPart(b)) * 1000 + h) / 1000, `${h} Hundertstel sind ${fd({ n: h, d: 2 })} – da entsteht ein Übertrag zu den Einern.`));
    }
    const D = Math.max(a.d, b.d);
    const padA = fd({ n: scaled(a, D), d: D }, true);
    const padB = fd({ n: scaled(b, D), d: D }, true);
    const padded = a.d === D && b.d === D ? `${decStr(a)}${opSign(plus)}${decStr(b)}` : `${padA}${opSign(plus)}${padB}`;
    const aufgefuellt = ([a, b] as const).flatMap((x, i) => (x.d < D ? [`${decStr(x)} = ${i === 0 ? padA : padB}`] : [])).join(" und ");
    const explain = aufgefuellt ? `${aufgefuellt} → ${padded} = ${fd(r)}` : `${padded} = ${fd(r)}`;
    const lastA = scaled(a, D) % 10, lastB = scaled(b, D) % 10;
    const borrowFrom = D > 0 ? PLACE_DAT[D - 1] : "Zehnern";
    const retryText = a.d !== b.d
      ? `Schreibe ${a.d < b.d ? decStr(a) : decStr(b)} mit Endnullen als ${a.d < b.d ? padA : padB}. Dann stehen gleiche Stellen untereinander.`
      : plus
        ? `Rechne zuerst die ${PLACE[D]}: ${lastA} + ${lastB} = ${lastA + lastB}.${lastA + lastB >= 10 ? ` ${lastA + lastB - 10} hinschreiben, ${Math.floor((lastA + lastB) / 10)} als Übertrag.` : ""}`
        : lastA >= lastB
          ? `Ziehe zuerst die ${PLACE[D]} ab: ${lastA} ${MINUS} ${lastB} = ${lastA - lastB}.`
          : `Ziehe zuerst die ${PLACE[D]} ab: ${lastA} ${MINUS} ${lastB} geht nicht. Leihe 1 von den ${borrowFrom}: ${lastA + 10} ${MINUS} ${lastB} = ${lastA + 10 - lastB}.`;
    return {
      steps: [
        retry(step(
          "Rechne im Kopf.",
          [text(`${decStr(a)}${opSign(plus)}${decStr(b)} = `, dgap(norm(r), { mistakes: wrong }))],
          level === 1 ? `In ${decStr(a)} ${opSign(plus)} ${decStr(b)}: Rechne Einer mit Einern und Zehntel mit Zehnteln.` : level === 2 ? `Welche der Zahlen ${decStr(a)} und ${decStr(b)} braucht Endnullen?` : `In ${decStr(a)} ${opSign(plus)} ${decStr(b)}: Welche Stellenwerte liegen untereinander?`,
          explain,
        ), retryText),
        ...(level === 3 ? [step(
          "Warum schreibt man fehlende Stellen als Endnullen?",
          [choiceK1b(rng, ["Damit beide Zahlen gleich viele Nachkommastellen haben und die gleichen Stellenwerte untereinander liegen."], ["Damit die Zahl größer wird.", "Weil Nullen am Ende den Wert verändern."])],
          "Wie viele Nachkommastellen haben die beiden Zahlen?",
          "Endnullen ändern den Wert einer Dezimalzahl nicht. Sie füllen fehlende Stellen auf, damit Zehntel unter Zehnteln, Hundertstel unter Hundertsteln und so weiter liegen.",
        )] : []),
      ],
    };
  }
  return addKopf(level, rng);
}

// dezimal-add-schriftlich / dezimal-sub-schriftlich ------------------------------------

/** zufällige Dezimalzahl mit genau d Stellen nach dem Komma und intDigits Ziffern vor dem Komma */
function decRand(rng: Rng, intDigits: number, d: number): Dec {
  const int = intDigits === 0 ? 0 : randInt(rng, P10(intDigits - 1), P10(intDigits) - 1);
  return decOf(int, d === 0 ? [] : digitsR(rng, d));
}

function schemaRows(nums: Dec[], L: Layout, mode: "show" | "place", op: string): ColRow[] {
  return nums.map((x, k) => ({ op: k === 0 ? undefined : op, cells: decCells(x, L, mode) }));
}

/** Lösungsweg für das schriftliche Addieren: stellengerecht schreiben, dann die Spalten mit Übertrag, dann das Ergebnis */
function addWorked(nums: Dec[], D: number, L: Layout, r: Dec): WorkedLine[] {
  const padded = nums.map((x) => fd({ n: scaled(x, D), d: D }, true));
  const rows: ColRow[] = [...schemaRows(nums, L, "show", "+"), { cells: decCells(r, L, "show") }];
  const lines: WorkedLine[] = [{
    title: "Stellengerecht schreiben",
    text: `Komma unter Komma, fehlende Stellen als Endnullen: ${padded.join(" + ")}`,
    show: [column(rows, [nums.length])],
  }];
  const ints = nums.map((x) => scaled(x, D));
  let carry = 0;
  for (let pos = 0; pos < L.intW + L.D; pos++) {
    const digits = ints.map((v) => Math.floor(v / P10(pos)) % 10);
    const s = digits.reduce((a, b) => a + b, 0) + carry;
    if (carry > 0 || s >= 10) {
      const part = `${digits.join(" + ")}${carry > 0 ? ` + ${carry}` : ""} = ${s}`;
      lines.push({ title: placeNom(pos - D), text: `${placeNom(pos - D)}: ${part}${s >= 10 ? `, also ${s % 10} hinschreiben und ${Math.floor(s / 10)} als Übertrag ${addCarryPlace()}` : " (mit dem Übertrag der Spalte rechts)"}`, calc: [part] });
    }
    carry = Math.floor(s / 10);
  }
  lines.push({ title: "Ergebnis", text: `Das Ergebnis steht stellenweise unter dem Komma: ${fd(r, true)}` });
  return lines;
}

/** Text je Subtraktionsverfahren (methods.ts): Ergänzen (Schlüssel-Fassung) oder Entbündeln */
const bySub = <T = string>(ee: T, ae: T): T => byMethod<"sub", T>("sub", { ee, ae });

/**
 * Lösungsweg für das schriftliche Subtrahieren im gewählten Verfahren: stellengerecht schreiben, dann die Spalten mit
 * Übertrag (Ergänzen) bzw. mit Entbündeln, dann das Ergebnis mit dem fertigen Rechenschema.
 */
function subWorked(a: Dec, b: Dec, D: number, L: Layout, r: Dec): WorkedLine[] {
  const padA = fd({ n: scaled(a, D), d: D }, true);
  const padB = fd({ n: scaled(b, D), d: D }, true);
  const rows: ColRow[] = [{ cells: decCells(a, L, "show") }, { op: MINUS, cells: decCells(b, L, "show") }];
  const lines: WorkedLine[] = [{
    title: "Stellengerecht schreiben",
    text: `Komma unter Komma, fehlende Stellen als Endnullen: ${padA} ${MINUS} ${padB}`,
    show: [column(rows, [1])],
  }];
  const A = scaled(a, D), B = scaled(b, D);
  const n = L.intW + L.D;
  const info = subInfo(A, [B]);
  let reason = "";
  if (useMethod("sub") === "ae") {
    const notes = aeNotes(A, B, info);
    const col = (pos: number) => {
      const t = dAt(A, pos), dec = notes.dec[pos] ?? false, ten = notes.ten[pos] ?? false;
      const nine = dec && ten && t === 0;
      const less = nine ? 9 : dec ? t - 1 : t;
      return { t, dec, nine, own: ten && !nine, less, eff: nine ? 9 : less + (ten ? 10 : 0) };
    };
    for (let pos = 0; pos < n; pos++) {
      const c = col(pos);
      const db = dAt(B, pos);
      const name = placeNom(pos - D);
      const lead = pos >= D + intLen(r) && c.eff === db ? " – die 0 vorne schreibt man nicht hin" : "";
      const part = `${c.eff} − ${db} = ${c.eff - db}`;
      const now = c.nine ? "aus der 0 wurde beim Entbündeln eine 9. " : c.dec ? `oben steht nach dem Entbündeln nur noch ${c.less}. ` : "";
      if (c.own) {
        let j = pos + 1;
        while (j < n - 1 && dAt(A, j) === 0) j++;
        const zeros = j - pos - 1;
        const from = `${dAt(A, j)} → ${dAt(A, j) - 1}${zeros ? (zeros === 1 ? ", die 0 dazwischen wird zur 9" : ", jede 0 dazwischen wird zur 9") : ""}`;
        lines.push({ title: name, text: `${name}: ${now}${c.less} − ${db} geht nicht → entbündele 1 ${placeNom(j - D)} (${from}); hier sind es dann ${c.eff}: ${part}.`, calc: [part] });
        if (!reason) reason = zeros
          ? `Warum wird die 0 zur 9? 1 ${placeNom(j - D)} sind 10 ${placeNom(j - 1 - D)}: 9 davon bleiben stehen, 1 wandert weiter nach rechts und wird dort wieder zu 10. Die obere Zahl bleibt gleich groß, sie ist nur anders gebündelt.`
          : `Warum geht das? 1 ${placeNom(pos + 1 - D)} sind 10 ${placeNom(pos - D)} – auch über das Komma hinweg. Die obere Zahl bleibt gleich groß, sie ist nur anders gebündelt.`;
      } else if (c.dec) lines.push({ title: name, text: `${name}: ${now}${part}${lead}.`, calc: [part] });
    }
  } else {
    for (let pos = 0; pos < n; pos++) {
      const da = dAt(A, pos), db = dAt(B, pos);
      const c = info.carryIn[pos] ?? 0;
      const need = db + c;
      if (!c && need <= da) continue;
      const target = need > da ? da + 10 : da;
      const res = target - need;
      const name = placeNom(pos - D);
      const lower = c ? `${db} + Übertrag ${c} = ${need}, ` : "";
      lines.push({ title: name, text: `${name}: ${lower}von ${need} bis ${target} fehlen ${res}${target >= 10 ? " → 1 als Übertrag in die nächste Spalte" : ""}.`, calc: [`${need} + ${res} = ${target}`] });
      if (target >= 10 && !reason && pos + 1 < n) reason = `Warum kommt der Übertrag unten dazu? Bei den ${placeDat(pos - D)} hast du oben 10 ${placeNom(pos - D)} dazugenommen (bis ${target}). Damit der Unterschied gleich bleibt, kommt unten 1 ${placeNom(pos + 1 - D)} dazu – auch über das Komma hinweg.`;
    }
  }
  if (reason) lines.push({ title: "Warum?", text: reason });
  lines.push({ title: "Ergebnis", text: `Das Ergebnis steht stellenweise unter dem Komma: ${fd(r, true)}`, show: [decSubShow(a, b, L)] });
  return lines;
}

function addSchriftlich(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 500; attempt++) {
    let nums: Dec[];
    if (level === 1) { const d = pick(rng, [1, 2, 2]); nums = [decRand(rng, randInt(rng, 1, 3), d), decRand(rng, randInt(rng, 1, 3), d)]; }
    else if (level === 2) { const [d1, d2] = sample(rng, [1, 2, 3], 2); nums = [decRand(rng, randInt(rng, 1, 3), d1), decRand(rng, randInt(rng, 1, 2), d2)]; }
    else { const ds = [pick(rng, [1, 2]), pick(rng, [2, 3]), pick(rng, [0, 1, 3])]; nums = shuffle(rng, ds).map((d) => decRand(rng, randInt(rng, 1, 3), d)); }
    const D = maxD(nums);
    const r = sumDec(nums);
    const ints = nums.map((x) => scaled(x, D));
    // Anzahl Überträge
    let carry = 0, carries = 0;
    for (let i = 0; i < 6; i++) { const s = ints.reduce((acc, v) => acc + (Math.floor(v / P10(i)) % 10), 0) + carry; carry = Math.floor(s / 10); if (carry > 0) carries++; }
    if (level === 1 && (carries < 1 || carries > 2)) continue;
    if (level === 3 && carries < 2) continue;
    const L: Layout = { intW: Math.max(...nums.map(intLen)) + 1, D };
    const resultRow: ColRow = { cells: resultCells(r, L, addMistakesFor(nums, D)) };
    const schema = decAddColumn(schemaRows(nums, L, "show", "+"), L, resultRow, addInfo(ints).carryIn);
    const task = nums.map(fdk).join(" + ");
    const explain = `${nums.map(fdk).join(" + ")} = ${fd(r, true)}${nums.some((x) => x.d < D) ? ` (Endnullen ergänzt: ${nums.map((x) => fd({ n: scaled(x, D), d: D }, true)).join(" + ")})` : ""}`;
    const firstSum = ints.reduce((s, v) => s + (v % 10), 0);
    const calcRetry = `Rechne ganz rechts ${ints.map((v) => v % 10).join(" + ")} = ${firstSum}.${firstSum >= 10 ? ` ${firstSum % 10} hinschreiben, ${Math.floor(firstSum / 10)} als Übertrag.` : ""}`;
    const calc = { ...retry(step(level === 1 ? `Addiere schriftlich: ${task}` : "Addiere jetzt schriftlich.", [schema],
      level === 1 ? `Bei ${task}: Wohin gehört das Komma im Ergebnis? Wo notierst du den Übertrag?` : "Beginne ganz rechts. Wohin schreibst du das Komma im Ergebnis?", explain), calcRetry), worked: addWorked(nums, D, L, r) };
    if (level === 1) return { steps: [calc] };
    const place = retry(step(
      `Schreibe ${task} stellengerecht untereinander. Ergänze fehlende Endnullen.`,
      [column(schemaRows(nums, { ...L, extra: 1 }, "place", "+"), [])],
      `Schreibe ${nums.map((x) => decStr(x)).join(" und ")} untereinander. Welche Zahl braucht am Ende Nullen?`,
      nums.map((x) => fd({ n: scaled(x, D), d: D }, true)).join(" | "),
    ), nums.map((x) => (x.d < D ? `${decStr(x)} wird zu ${fd({ n: scaled(x, D), d: D }, true)}` : `${decStr(x)} bleibt`)).join(", ") + ". Dann stehen gleiche Stellen untereinander.");
    return { steps: [place, calc] };
  }
  return addSchriftlich(level, rng);
}

function subSchriftlich(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 500; attempt++) {
    let a: Dec, b: Dec;
    if (level === 1) { const d = pick(rng, [1, 2, 2]); a = decRand(rng, randInt(rng, 1, 3), d); b = decRand(rng, randInt(rng, 1, 2), d); }
    else if (level === 2) {
      // meist fehlen oben Stellen (11,8 − 0,707), manchmal unten (25,375 − 12,4)
      const [d1, d2] = rng() < 0.7 ? pick(rng, [[1, 3], [1, 2], [2, 3]]) : pick(rng, [[3, 1], [2, 1], [3, 2]]);
      a = decRand(rng, randInt(rng, 1, 2), d1);
      b = rng() < 0.35 ? decOf(0, digitsR(rng, d2)) : decRand(rng, randInt(rng, 1, 2), d2);
    }
    else { a = decOf(randInt(rng, 5, 60), []); b = decRand(rng, randInt(rng, 1, 2), pick(rng, [2, 2, 3])); }
    if (cmpDec(a, b) <= 0) continue;
    const D = Math.max(a.d, b.d);
    const r = subDec(a, b);
    const A = scaled(a, D), B = scaled(b, D);
    let borrow = 0, borrows = 0;
    for (let i = 0; i < 6; i++) { const need = (Math.floor(B / P10(i)) % 10) + borrow; const have = Math.floor(A / P10(i)) % 10; borrow = need > have ? 1 : 0; borrows += borrow; }
    if (level === 1 && borrows > 1) continue;
    if (level === 3 && borrows < 2) continue;
    if (level === 2 && a.d === b.d) continue;
    const L: Layout = { intW: intLen(a), D };
    const schema = decSubColumn({ cells: decCells(a, L, "show") }, { op: MINUS, cells: decCells(b, L, "show") }, L, { cells: resultCells(r, L, subMistakesFor(a, [b], D)) }, A, B);
    const task = `${fdk(a)} ${MINUS} ${fdk(b)}`;
    const padded = `${fd({ n: A, d: D }, true)} ${MINUS} ${fd({ n: B, d: D }, true)}`;
    const base = level === 1 ? `Subtrahiere schriftlich: ${task}` : "Subtrahiere jetzt schriftlich.";
    const calc = { ...retry(step(base + (level === 1 ? "." : "") + bySub(" Den Übertrag kannst du in das kleine Kästchen unter der nächsten Spalte schreiben.", " Ist eine obere Ziffer zu klein, tippe sie an: Dann entbündelst du, und die kleine 10 erscheint."), [schema],
      level === 1 ? `Bei ${task}: Beginne ganz rechts. Woran merkst du, dass du eine Stelle umbündeln musst?` : "Beginne ganz rechts. Woran merkst du, dass du eine Stelle umbündeln musst?",
      `${padded} = ${fd(r, true)}`), "Rechne von rechts nach links. Ist die obere Ziffer zu klein, entbündelst du eine Stelle links daneben."), worked: subWorked(a, b, D, L, r), keyInstruction: base };
    if (level === 1) return { steps: [calc] };
    const place = retry(step(
      `Schreibe ${task} stellengerecht untereinander. Ergänze fehlende Endnullen.`,
      [column([{ cells: decCells(a, { ...L, extra: 1 }, "place") }, { op: MINUS, cells: decCells(b, { ...L, extra: 1 }, "place") }], [])],
      a.d === 0 ? `Bei ${fd(a)}: Wo steht das Komma, und wie viele Nullen brauchst du?` : `Schreibe ${decStr(a)} und ${decStr(b)} untereinander. Welche Zahl hat weniger Nachkommastellen?`,
      padded,
    ), [a, b].map((x) => (x.d < D ? `${fd(x)} wird zu ${fd({ n: scaled(x, D), d: D }, true)}` : `${fd(x)} bleibt`)).join("; ") + ".");
    return { steps: [place, calc] };
  }
  return subSchriftlich(level, rng);
}

// dezimal-add-ueberschlag ---------------------------------------------------------------

function roundInt(x: Dec): number { return val(roundDec(x, 0)); }

function ueberschlag(level: Level, rng: Rng): Draft {
  if (level === 1) {
    for (let attempt = 0; attempt < 300; attempt++) {
      const tasks = range(1, 4).map(() => {
        const plus = rng() < 0.6;
        const a = decRand(rng, 2, pick(rng, [1, 2]));
        const b = decRand(rng, pick(rng, [1, 2]), pick(rng, [1, 2]));
        const r = plus ? sumDec([a, b]) : subDec(a, b);
        return { label: `${fd(a)}${opSign(plus)}${fd(b)}`, r, est: plus ? roundInt(a) + roundInt(b) : roundInt(a) - roundInt(b) };
      });
      if (tasks.some((t) => t.r.n <= 0)) continue;
      const rs = tasks.map((t) => val(t.r)).sort((x, y) => x - y);
      if (rs.some((v, i) => i > 0 && v - rs[i - 1] < 6)) continue;
      return {
        steps: [step(
          "Ordne jeder Aufgabe ihr Ergebnis zu. Überschlage dazu im Kopf.",
          [matchNode(rng, tasks.map((t) => ({ left: t.label, right: fd(t.r) })))],
          `Runde die Zahlen in ${tasks[0].label} auf Einer. Welches Ergebnis passt am besten?`,
          tasks.map((t) => `${t.label} ≈ ${t.est} → ${fd(t.r)}`).join("; "),
        )],
      };
    }
  }
  if (level === 2) {
    const plus = rng() < 0.6;
    let a: Dec, b: Dec;
    let ra = 0, rb = 0, est = 0;
    let r: Dec;
    do {
      a = decRand(rng, 2, pick(rng, [1, 2]));
      b = decRand(rng, pick(rng, [1, 2]), pick(rng, [1, 2, 3]));
      ra = roundInt(a); rb = roundInt(b);
      est = plus ? ra + rb : ra - rb;
      r = plus ? sumDec([a, b]) : subDec(a, b);
    } while ((!plus && cmpDec(a, b) <= 0) || digitOf(a, -1) === 5 || digitOf(b, -1) === 5 || norm(r).d === 0);
    return {
      steps: [
        retry(step("Runde beide Zahlen auf Einer und überschlage.", [text(`${fd(a)} ≈ `, gap(ra, { width: 3, mistakes: [m(intPart(a) === ra ? ra + 1 : ra - 1, "Runde richtig: Die Zehntel entscheiden.")] }), `,   ${fd(b)} ≈ `, gap(rb, { width: 3, mistakes: [m(intPart(b) === rb ? rb + 1 : rb - 1, "Runde richtig: Die Zehntel entscheiden.")] })), text("Überschlag: ", gap(est, { width: 3, mistakes: [m(plus ? intPart(a) + intPart(b) : intPart(a) - intPart(b), "Rechne mit den gerundeten Zahlen, nicht mit den abgeschnittenen.")] }))],
          `Runde ${fd(a)} und ${fd(b)} zuerst auf Einer. Welche Ziffer nach dem Komma entscheidet?`, `${fd(a)} ≈ ${ra}, ${fd(b)} ≈ ${rb}; ${ra}${opSign(plus)}${rb} = ${est}`),
          `Die Ziffer nach dem Komma entscheidet: ${digitOf(a, -1)} bei ${fd(a)} und ${digitOf(b, -1)} bei ${fd(b)}. Ab fünf rundest du auf, sonst ab.`),
        retry(step("Rechne jetzt genau.", [text(`${fd(a)}${opSign(plus)}${fd(b)} = `, dgap(norm(r), { mistakes: misaligned(a, b, plus).map((v) => m(v, "Das passt nicht zu deinem Überschlag. Achte auf die Stellen: Komma unter Komma.")) }))],
          `Rechne ${fd(a)}${opSign(plus)}${fd(b)} erst genau aus. Liegt das Ergebnis bei deinem Überschlag?`, `${fd(a)}${opSign(plus)}${fd(b)} = ${fd(r)} (Überschlag ${est})`),
          `Der Überschlag war ${est}. Rechne jetzt Stelle für Stelle und achte darauf, dass das Komma unter dem Komma steht.`),
      ],
    };
  }
  for (let attempt = 0; attempt < 300; attempt++) {
    const items = range(1, 5).map(() => {
      const plus = rng() < 0.6;
      const a = decRand(rng, 2, pick(rng, [1, 2]));
      const b = decRand(rng, pick(rng, [1, 2]), pick(rng, [1, 2, 3]));
      const r = plus ? sumDec([a, b]) : subDec(a, b);
      return { plus, a, b, r };
    });
    if (items.some((t) => t.r.n <= 0 || val(t.r) < 2)) continue;
    const wrongIdx = sample(rng, range(0, 4), randInt(rng, 1, 3));
    const labels = items.map((t, i) => {
      const rr = norm(t.r);
      const shownR: Dec = wrongIdx.includes(i) ? (rng() < 0.5 || rr.d < 2 ? { n: rr.n, d: rr.d + 1 } : { n: rr.n, d: rr.d - 1 }) : rr;
      return `${fd(t.a)}${opSign(t.plus)}${fd(t.b)} = ${fd(shownR)}`;
    });
    if (new Set(labels).size < 5) continue;
    const correct = wrongIdx.map((i) => labels[i]);
    return {
      steps: [step(
        "Bei welchen Rechnungen steht das Komma im Ergebnis falsch? Prüfe mit einem Überschlag.",
        [multiChoice(rng, correct, labels.filter((_, i) => !wrongIdx.includes(i)))],
        `Runde in ${fd(items[0].a)}${opSign(items[0].plus)}${fd(items[0].b)} beide Zahlen. Passt das Ergebnis zur Größenordnung?`,
        items.map((t, i) => `${fd(t.a)}${opSign(t.plus)}${fd(t.b)} ≈ ${t.plus ? roundInt(t.a) + roundInt(t.b) : roundInt(t.a) - roundInt(t.b)}${wrongIdx.includes(i) ? ` → richtig ist ${fd(t.r)}` : " ✓"}`).join("; "),
      )],
    };
  }
  return ueberschlag(2, rng);
}

// dezimal-add-fehler ------------------------------------------------------------------------

const DF_OK = "Die Rechnung stimmt.";
const DF_ALIGN = "Die Zahlen stehen nicht stellengerecht untereinander.";
const DF_CARRY = "Ein Übertrag wurde vergessen.";
/** Fehler-Option „Übertrag“ – beim Entbündeln (sub=ae) heißt dieselbe Fehlerart „Ziffer nicht verringert“; Addition fragt nicht nach */
const dfCarry = (plus: boolean) => (plus ? DF_CARRY : bySub(DF_CARRY, "Nach dem Entbündeln wurde eine Ziffer nicht verringert."));
const DF_UNIT = "Die Einheiten wurden nicht umgerechnet.";

/** Ziffern einer Zahl als Zellen (rechtsbündig, wie ein Kind sie falsch schreibt) */
function rawCells(x: Dec, w: number): Cell[] {
  const s = fd(x, true).split("");
  return [...range(1, w - s.length).map(() => null), ...s];
}

/** Stellenname im Dativ Plural für Exponent e (−1 = Zehntel, 0 = Einer, 1 = Zehner …) */
const placeDat = (e: number) => (e < 0 ? PLACE_DAT[-e] : ["Einern", "Zehnern", "Hundertern", "Tausendern"][e] ?? "Tausendern");

/** Eine Rechnung, wie ein Kind sie schreibt: richtig, mit vergessenem Übertrag oder nicht stellengerecht */
function kidColumn(rng: Rng, kind: "ok" | "carry" | "align"): { a: Dec; b: Dec; plus: boolean; r: Dec; rows: ColRow[]; why: string } | null {
  const plus = rng() < 0.6;
  let a: Dec, b: Dec;
  if (kind === "align") { a = decRand(rng, randInt(rng, 1, 2), pick(rng, [2, 3])); b = decRand(rng, 1, 1); }
  else { const d = pick(rng, [1, 2]); a = decRand(rng, randInt(rng, 1, 3), d); b = decRand(rng, randInt(rng, 1, 2), d); }
  if (!plus && cmpDec(a, b) <= 0) return null;
  const D = Math.max(a.d, b.d);
  const r = plus ? sumDec([a, b]) : subDec(a, b);
  if (kind === "align") {
    // Ziffernfolgen rechtsbündig, Komma der oberen Zahl übernommen
    const wrongN = plus ? a.n + b.n : a.n - b.n;
    if (wrongN <= 0) return null;
    const wrongRes: Dec = { n: wrongN, d: a.d };
    const w = Math.max(fd(a, true).length, fd(b, true).length, fd(wrongRes, true).length);
    return { a, b, plus, r, rows: [{ cells: rawCells(a, w) }, { op: plus ? "+" : MINUS, cells: rawCells(b, w) }, { cells: rawCells(wrongRes, w) }],
      why: `Die Kommas stehen nicht untereinander. Richtig: ${fd({ n: scaled(a, D), d: D }, true)}${opSign(plus)}${fd({ n: scaled(b, D), d: D }, true)}.` };
  }
  const L: Layout = { intW: Math.max(intLen(a), intLen(b)) + (plus ? 1 : 0), D };
  const A = scaled(a, D), B = scaled(b, D);
  let carry = 0;
  const positions: number[] = [];
  for (let i = 0; i < 6; i++) {
    const da = Math.floor(A / P10(i)) % 10, db = Math.floor(B / P10(i)) % 10;
    if (plus) { const sum = da + db + carry; carry = sum >= 10 ? 1 : 0; if (carry) positions.push(i + 1); }
    else { const need = db + carry; carry = need > da ? 1 : 0; if (carry) positions.push(i + 1); }
  }
  if (positions.length !== 1) return null;
  const pos = positions[0];
  let shownRes = r;
  let why = plus ? "Alles richtig: Komma unter Komma, Überträge beachtet." : bySub("Alles richtig: Komma unter Komma, Überträge beachtet.", "Alles richtig: Komma unter Komma, richtig entbündelt.");
  if (kind === "carry") {
    shownRes = { n: plus ? r.n - P10(pos) : r.n + P10(pos), d: D };
    if (shownRes.n <= 0) return null;
    why = plus
      ? `Bei den ${placeDat(pos - 1 - D)} ergibt sich 10 oder mehr – die 1 als Übertrag fehlt bei den ${placeDat(pos - D)}.`
      : bySub(`Bei den ${placeDat(pos - 1 - D)} musste man ergänzen – der Übertrag fehlt bei den ${placeDat(pos - D)}.`,
        `Bei den ${placeDat(pos - 1 - D)} wurde entbündelt – aber die Ziffer bei den ${placeDat(pos - D)} wurde danach nicht um 1 verringert.`);
  }
  return { a, b, plus, r, rows: [{ cells: decCells(a, L, "show") }, { op: plus ? "+" : MINUS, cells: decCells(b, L, "show") }, { cells: decCells(shownRes, L, "show") }], why };
}

function addFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  // Richtig-Quote etwa 40 %, kein Fehler deutlich häufiger als die anderen Optionen
  const kind = level === 1 ? pickW(rng, ["align", "carry", "ok"], [3.5, 2.5, 4])
    : level === 2 ? pickW(rng, ["carry", "align", "ok"], [3.5, 2.5, 4])
      : pickW(rng, ["unit", "unitOk", "carry", "align"], [3.5, 3, 1.25, 1.25]);
  if (kind === "unit" || kind === "unitOk") {
    const pairs = [
      { big: "m", small: "cm", f: 100 }, { big: "cm", small: "mm", f: 10 }, { big: "kg", small: "g", f: 1000 },
      { big: "l", small: "ml", f: 1000 }, { big: "km", small: "m", f: 1000 }, { big: "€", small: "ct", f: 100 },
    ];
    for (let attempt = 0; attempt < 300; attempt++) {
      const u = pick(rng, pairs);
      const plus = rng() < 0.5;
      const a = u.f === 10 ? decOf(randInt(rng, 12, 60), []) : decOf(randInt(rng, 1, 9), digitsR(rng, pick(rng, [1, 2])));
      const small = u.f === 10 ? randInt(rng, 2, 9) : u.f === 100 ? randInt(rng, 5, 95) : randInt(rng, 50, 950);
      if (small % 10 === 0 && u.f > 10 && rng() < 0.7) continue;
      const e = String(u.f).length - 1;
      const bBig: Dec = { n: small, d: e };
      const r = plus ? sumDec([a, bBig]) : subDec(a, bBig);
      if (r.n <= 0) continue;
      const naiveDec = plus ? sumDec([a, decOf(small, [])]) : subDec(a, decOf(small, []));
      if (naiveDec.n <= 0) continue;
      const shown = kind === "unit" ? naiveDec : r;
      const options = [DF_OK, DF_ALIGN, dfCarry(plus), DF_UNIT];
      const umrechnen = `Rechne ${small} ${u.small} in ${u.big} um: 1 ${u.big} = ${fmtInt(u.f)} ${u.small}.`;
      const einheit = "Einheit";
      const check = withCards({ t: "choice", options, answer: [kind === "unit" ? 3 : 0] }, [
        ...(kind === "unit" ? [{ option: DF_OK, message: `Die Rechnung stimmt nicht: ${small} ${u.small} wurden wie ${small} ${u.big} mitgezählt.`, why: "Die beiden Angaben haben verschiedene Einheiten und dürfen nicht direkt verrechnet werden.", tag: einheit, next: umrechnen }] : []),
        ...(kind === "unitOk" ? [{ option: DF_UNIT, message: `Die Einheiten wurden hier umgerechnet – ${small} ${u.small} sind ${fd(bBig)} ${u.big}.`, why: `Die Rechnung ist richtig, weil ${small} ${u.small} = ${fd(bBig)} ${u.big} ist.`, tag: einheit, next: umrechnen }] : []),
        { option: DF_ALIGN, message: "Hier geht es nicht um die Stellung der Zahlen, sondern um die Einheiten.", why: `Die Angaben stehen in verschiedenen Einheiten: ${u.big} und ${u.small}.`, tag: einheit, next: umrechnen },
        { option: dfCarry(plus), message: plus ? "Es wurde kein Übertrag vergessen – die Einheiten passen nicht zusammen." : bySub("Es wurde kein Übertrag vergessen – die Einheiten passen nicht zusammen.", "Es wurde nicht falsch entbündelt – die Einheiten passen nicht zusammen."), why: `Die Angaben stehen in verschiedenen Einheiten: ${u.big} und ${u.small}.`, tag: einheit, next: umrechnen },
      ]);
      const resultStep = kind === "unit"
        ? unlessOk(retry(step(`Gib das richtige Ergebnis in ${u.big} an.`, [text(`${fd(a)} ${u.big}${opSign(plus)}${small} ${u.small} = `, dgap(norm(r), { unit: u.big, mistakes: [{ ...m(val(naiveDec), DF_UNIT), rule: "Rechne beide Angaben zuerst in dieselbe Einheit um.", tag: einheit }] }))],
          umrechnen, `${small} ${u.small} = ${fd(bBig)} ${u.big}; ${fd(a)}${opSign(plus)}${fd(bBig)} = ${fd(r)} ${u.big}`), `${small} ${u.small} = ${fd(bBig)} ${u.big}. ${plus ? "Addiere" : "Subtrahiere"} dann ${fd(a)}${opSign(plus)}${fd(bBig)} ${u.big}.`), options, DF_OK)
        : unlessOk(step(`Warum ist ${small} ${u.small} = ${fd(bBig)} ${u.big}?`,
          [choiceK1b(rng, [`Weil 1 ${u.big} = ${fmtInt(u.f)} ${u.small} sind und ${small} : ${fmtInt(u.f)} = ${fd(bBig)} ergibt.`], [`Weil das Komma um eine Stelle nach rechts rückt.`, `Weil ${small} und ${fmtInt(u.f)} gleich groß sind.`])],
          `Wie viele ${u.small} sind 1 ${u.big}?`, `1 ${u.big} = ${fmtInt(u.f)} ${u.small}; ${small} ${u.small} = ${fd(bBig)} ${u.big}.`), options, DF_OK);
      return {
        intro: [text(`${name} rechnet: ${fd(a)} ${u.big}${opSign(plus)}${small} ${u.small} = ${fd(shown)} ${u.big}`)],
        steps: [
          step("Was stimmt?", [check], `Hier stehen ${fd(a)} ${u.big} und ${small} ${u.small} nebeneinander. Passen die Einheiten zusammen?`,
            kind === "unit" ? `${small} ${u.small} sind ${fd(bBig)} ${u.big}. ${name} hat ${u.small} und ${u.big} einfach zusammengerechnet.` : `Richtig: ${small} ${u.small} = ${fd(bBig)} ${u.big}, und ${fd(a)}${opSign(plus)}${fd(bBig)} = ${fd(r)}.`),
          resultStep,
        ],
      };
    }
  }
  for (let attempt = 0; attempt < 500; attempt++) {
    const col = kidColumn(rng, kind as "ok" | "carry" | "align");
    if (!col) continue;
    const { a, b, plus, r, rows, why } = col;
    const carryOpt = dfCarry(plus);
    const options = level < 3 ? [DF_OK, DF_ALIGN, carryOpt] : [DF_OK, DF_ALIGN, carryOpt, DF_UNIT];
    const err = kind === "ok" ? DF_OK : kind === "carry" ? carryOpt : DF_ALIGN;
    return {
      intro: [text(`${name} rechnet ${fd(a)}${opSign(plus)}${fd(b)} schriftlich:`), column(rows, [1])],
      steps: [
        step("Was stimmt?", [{ t: "choice", options, answer: [options.indexOf(err)] }], plus ? `In ${fd(a)}${opSign(plus)}${fd(b)}: Stehen die Kommas untereinander? Stimmt jede Spalte mit dem Übertrag?` : bySub(`In ${fd(a)}${opSign(plus)}${fd(b)}: Stehen die Kommas untereinander? Stimmt jede Spalte mit dem Übertrag?`, `In ${fd(a)}${opSign(plus)}${fd(b)}: Stehen die Kommas untereinander? Wurde richtig entbündelt?`), why),
        unlessOk(retry(step("Gib das richtige Ergebnis an.", [text(`${fd(a)}${opSign(plus)}${fd(b)} = `, dgap(norm(r), { mistakes: misaligned(a, b, plus).map((v) => m(v, "Komma unter Komma!")) }))], `Rechne ${fd(a)}${opSign(plus)}${fd(b)} selbst nach. Wo muss das Komma stehen?`, `${fd(a)}${opSign(plus)}${fd(b)} = ${fd(r)}`),
          `Schreibe ${fd(a)} und ${fd(b)} so untereinander, dass das Komma unter dem Komma steht. Fehlende Stellen hinter dem Komma füllst du mit Endnullen.`), options, DF_OK),
      ],
    };
  }
  return addFehler(level, rng);
}

// dezimal-add-folgen-mauern ---------------------------------------------------------------

function folgenMauern(level: Level, rng: Rng): Draft {
  if (level < 3) {
    for (let attempt = 0; attempt < 300; attempt++) {
      const up = level === 1 || rng() < 0.35;
      const steps1: Dec[] = [D(25, 2), D(5, 1), D(2, 1), D(15, 1), D(75, 2), D(4, 1), D(12, 2), D(3, 1)];
      const steps2: Dec[] = [D(5, 3), D(25, 3), D(125, 3), D(15, 2), D(35, 2), D(45, 2), D(8, 2), D(105, 3), D(3, 1), D(25, 2)];
      const st = level === 1 ? pick(rng, steps1) : pick(rng, steps2);
      const dd = st.d;
      const start: Dec = up ? { n: randInt(rng, 0, 40) * P10(dd - Math.min(dd, 1)) + (rng() < 0.5 ? st.n : 0), d: dd } : { n: randInt(rng, 3, 20) * P10(dd), d: dd };
      const terms: Dec[] = range(0, 5).map((i) => ({ n: start.n + (up ? 1 : -1) * i * st.n, d: dd }));
      if (terms.some((t) => t.n < 0)) continue;
      if (terms[0].n === 0 && level === 2) continue;
      return {
        steps: [retry(step(
          "Setze die Zahlenfolge fort.",
          [text(`${terms.slice(0, 3).map((t) => fd(t)).join(";  ")};  `, dgap(norm(terms[3])), ";  ", dgap(norm(terms[4])), ";  ", dgap(norm(terms[5])))],
          `Vergleiche ${fd(terms[0])} und ${fd(terms[1])}. Wie groß ist der Schritt, und wird es mehr oder weniger?`,
          `Schrittweite ${fd(st)}: ${fd(terms[2])} ${up ? "+" : MINUS} ${fd(st)} = ${fd(terms[3])}, ${fd(terms[3])} ${up ? "+" : MINUS} ${fd(st)} = ${fd(terms[4])}, ${fd(terms[4])} ${up ? "+" : MINUS} ${fd(st)} = ${fd(terms[5])}`,
        ), `Der Schritt ist ${fd(st)}. Rechne ${fd(terms[0])} ${up ? "+" : MINUS} ${fd(st)} = ${fd(terms[1])}, dann immer so weiter.`)],
      };
    }
  }
  // Mauer: Lücken in der unteren Reihe
  const d = pick(rng, [1, 2, 2]);
  const bottom = range(1, 3).map(() => decRand(rng, 1, d));
  const m1 = sumDec([bottom[0], bottom[1]]);
  const m2 = sumDec([bottom[1], bottom[2]]);
  const top = sumDec([m1, m2]);
  const variant = rng() < 0.5;
  const w = variant
    ? wall(fd(top), [fd(m1), dgap(norm(m2))], [dgap(norm(bottom[0])), dgap(norm(bottom[1])), fd(bottom[2])])
    : wall(fd(top), [dgap(norm(m1)), fd(m2)], [fd(bottom[0]), dgap(norm(bottom[1])), dgap(norm(bottom[2]))]);
  return {
    intro: [text("Jeder Stein ist die Summe der beiden Steine darunter.")],
    steps: [retry(step(
      "Ergänze die fehlenden Steine.",
      [w],
      `Der obere Stein ist ${fd(top)}. In welcher Ecke fehlt nur noch ein Stein?`,
      variant
        ? `${fd(top)} ${MINUS} ${fd(m1)} = ${fd(m2)}; ${fd(m2)} ${MINUS} ${fd(bottom[2])} = ${fd(bottom[1])}; ${fd(m1)} ${MINUS} ${fd(bottom[1])} = ${fd(bottom[0])}`
        : `${fd(top)} ${MINUS} ${fd(m2)} = ${fd(m1)}; ${fd(m1)} ${MINUS} ${fd(bottom[0])} = ${fd(bottom[1])}; ${fd(m2)} ${MINUS} ${fd(bottom[1])} = ${fd(bottom[2])}`,
    ), `Ziehe den bekannten Stein vom oberen ${fd(top)} ab, dann bleibt der andere der beiden mittleren Steine. Danach ziehst du genauso weiter nach unten.`)],
  };
}

// dezimal-add-ziffernluecken ---------------------------------------------------------------

/** Lösungsweg-Zeilen zu den verdeckten Ziffern (von rechts nach links), mit Übertrag bzw. Entbündeln */
function cellWorked(a: Dec, b: Dec, r: Dec, D: number, hidden: { a: number[]; b: number[]; r: number[] }, plus: boolean, intW: number): WorkedLine[] {
  const A = scaled(a, D), B = scaled(b, D), R = scaled(r, D);
  const hA = new Set(hidden.a), hB = new Set(hidden.b), hR = new Set(hidden.r);
  const lines: WorkedLine[] = [];
  let carry = 0;
  for (let pos = 0; pos < intW + D; pos++) {
    const da = Math.floor(A / P10(pos)) % 10, db = Math.floor(B / P10(pos)) % 10, dr = Math.floor(R / P10(pos)) % 10;
    const name = placeNom(pos - D);
    if (plus) {
      const s = da + db + carry;
      const carryOut = s >= 10 ? 1 : 0;
      if (hR.has(pos)) lines.push({ title: name, text: `${name}: ${da} + ${db}${carry > 0 ? ` + ${carry}` : ""} = ${s}${carryOut ? ` → ${s % 10} hinschreiben, ${carryOut} als Übertrag` : ""}`, calc: [`${da} + ${db}${carry > 0 ? ` + ${carry}` : ""} = ${s}`] });
      if (hA.has(pos)) { const back = carryOut ? `${dr} + 10 − ${db}${carry > 0 ? ` − ${carry}` : ""} = ${da}` : `${dr} − ${db}${carry > 0 ? ` − ${carry}` : ""} = ${da}`; lines.push({ title: name, text: `${name}: ${back}`, calc: [back] }); }
      if (hB.has(pos)) { const back = carryOut ? `${dr} + 10 − ${da}${carry > 0 ? ` − ${carry}` : ""} = ${db}` : `${dr} − ${da}${carry > 0 ? ` − ${carry}` : ""} = ${db}`; lines.push({ title: name, text: `${name}: ${back}`, calc: [back] }); }
      carry = carryOut;
    } else {
      const need = db + carry;
      const borrowOut = need > da;
      const base = da + (borrowOut ? 10 : 0);
      const ae = useMethod("sub") === "ae";
      // Entbündeln: diese Stelle hat 1 abgegeben (carry), selbst entbündelt (borrowOut); aus einer 0 wird dabei 9
      const nine = ae && carry > 0 && borrowOut && da === 0;
      const less = nine ? 9 : da - carry;
      const eff = nine ? 9 : less + (borrowOut ? 10 : 0);
      if (hR.has(pos)) {
        if (ae) {
          const part = `${eff} − ${db} = ${dr}`;
          const now = nine ? "aus der 0 wurde beim Entbündeln eine 9: " : carry > 0 ? `oben steht nach dem Entbündeln nur noch ${less}${borrowOut ? "" : ": "}` : "";
          lines.push({ title: name, text: borrowOut && !nine
            ? `${name}: ${now}${now ? ", " : ""}${less} − ${db} geht nicht → 1 ${placeNom(pos - D + 1)} wird entbündelt: ${part}`
            : `${name}: ${now}${part}`, calc: [part] });
        } else {
          const target = base;
          const part = `${need} + ${dr} = ${target}`;
          lines.push({ title: name, text: `${name}: ${carry > 0 ? `${db} + Übertrag 1 = ${need}, ` : ""}von ${need} bis ${target} fehlen ${dr}${borrowOut ? " → 1 als Übertrag in die nächste Spalte" : ""}`, calc: [part] });
        }
      }
      if (hA.has(pos)) {
        const val = dr + db;
        if (ae) {
          const tail = nine ? "oben stand also eine 0 – sie ist beim Entbündeln zur 9 geworden"
            : `${borrowOut ? `hier wurde entbündelt, ohne die 10 bleiben ${val - 10}` : `oben steht ${val}`}${carry > 0 ? `; diese Stelle hat 1 abgegeben, vorher stand oben also ${da}` : ""}`;
          lines.push({ title: name, text: `${name}: ${dr} + ${db} = ${val}; ${tail}`, calc: [`${dr} + ${db} = ${val}`] });
        } else {
          const v = val + carry;
          const part = v >= 10 ? `${dr} + ${db}${carry > 0 ? ` + ${carry}` : ""} = ${v} → oben steht ${da}, 1 als Übertrag in die nächste Spalte` : `${dr} + ${db}${carry > 0 ? ` + ${carry}` : ""} = ${da}`;
          lines.push({ title: name, text: `${name}: ${part}`, calc: [`${dr} + ${db}${carry > 0 ? ` + ${carry}` : ""} = ${v}`] });
        }
      }
      if (hB.has(pos)) {
        const part = ae ? `${eff} − ${dr} = ${db}` : `${base} − ${dr}${carry > 0 ? " − 1" : ""} = ${db}`;
        lines.push({ title: name, text: `${name}: ${part}`, calc: [part] });
      }
      carry = borrowOut ? 1 : 0;
    }
  }
  if (!lines.length) lines.push({ title: "Ergebnis", text: `Rechnung: ${fd(r, true)}` });
  return lines;
}

function ziffernluecken(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 500; attempt++) {
    if (level < 3) {
      const d = pick(rng, [1, 2, 2, 3]);
      const nums = [decRand(rng, randInt(rng, 1, 3), d), decRand(rng, randInt(rng, 1, 3), pick(rng, [d, Math.max(1, d - 1)]))];
      const D = maxD(nums);
      const r = sumDec(nums);
      const L: Layout = { intW: Math.max(...nums.map(intLen), intLen(r)), D };
      if (level === 1) {
        const positions = range(0, L.D + intLen(r) - 1);
        const hide = new Set(sample(rng, positions, Math.min(positions.length - 1, randInt(rng, 2, 3))));
        const shownPos = new Set(positions.filter((p) => !hide.has(p)));
        const rows: ColRow[] = [...nums.map((x, k) => ({ op: k === 0 ? undefined : "+", cells: decCells(x, L, "show") })), { cells: resultCells(r, L, addMistakesFor(nums, D), shownPos) }];
        return {
          steps: [{ ...retry(step("Ergänze die fehlenden Ziffern im Ergebnis.", [column(rows, [nums.length - 1])], `In ${nums.map(fdk).join(" + ")}: Rechne zuerst die Spalte mit den ${PLACE_DAT[D]}. Wo entsteht dabei ein Übertrag?`, `${nums.map(fdk).join(" + ")} = ${fd(r, true)}`), "Rechne von rechts nach links und beachte den Übertrag. Ergibt eine Spalte zehn oder mehr, schreibst du die Einerziffer und nimmst 1 mit."), worked: cellWorked(nums[0], nums[1], r, D, { a: [], b: [], r: [...hide] }, true, L.intW) }],
        };
      }
      // Stufe 2: Lücken in einem Summanden
      const k = randInt(rng, 0, 1);
      const x = nums[k];
      const s = scaled(x, D);
      const xPositions = range(D - x.d, D + intLen(x) - 1);
      const hide = new Set(sample(rng, xPositions, Math.min(xPositions.length, 2)));
      const cells: Cell[] = decCells(x, L, "show").map((cell, ci) => {
        const pos = ci < L.intW ? D + (L.intW - 1 - ci) : ci === L.intW ? -1 : D - (ci - L.intW);
        return hide.has(pos) ? cellGap(Math.floor(s / P10(pos)) % 10) : cell;
      });
      const rows: ColRow[] = nums.map((y, j) => ({ op: j === 0 ? undefined : "+", cells: j === k ? cells : decCells(y, L, "show") }));
      rows.push({ cells: decCells(r, L, "show") });
      return {
        steps: [{ ...retry(step("Ergänze die fehlenden Ziffern.", [column(rows, [nums.length - 1])], "Beginne ganz rechts. Welche Ziffer passt in die Lücke?", `${nums.map(fdk).join(" + ")} = ${fd(r, true)}`), "Beginne bei der rechten Spalte und rechne rückwärts. Fehlende Ziffer im Summanden: Ergebnisziffer minus die andere Ziffer, mit Übertrag."), worked: cellWorked(nums[0], nums[1], r, D, { a: k === 0 ? [...hide] : [], b: k === 1 ? [...hide] : [], r: [] }, true, L.intW) }],
      };
    }
    // Stufe 3: Subtraktion mit Lücken in Minuend und Ergebnis
    const d = pick(rng, [1, 2, 2]);
    const a = decRand(rng, randInt(rng, 2, 3), d);
    const b = decRand(rng, randInt(rng, 1, 2), d);
    if (cmpDec(a, b) <= 0) continue;
    const r = subDec(a, b);
    const L: Layout = { intW: intLen(a), D: d };
    const aPos = range(0, d + intLen(a) - 1);
    const [pa, pr] = sample(rng, aPos, 2);
    if (pr >= d + intLen(r)) continue;
    const sA = scaled(a, d);
    const aCells = decCells(a, L, "show").map((cell, ci) => {
      const pos = ci < L.intW ? d + (L.intW - 1 - ci) : ci === L.intW ? -1 : d - (ci - L.intW);
      return pos === pa ? cellGap(Math.floor(sA / P10(pa)) % 10) : cell;
    });
    const shownPos = new Set(range(0, d + intLen(r) - 1).filter((p) => p !== pr));
    const rows: ColRow[] = [{ cells: aCells }, { op: MINUS, cells: decCells(b, L, "show") }, { cells: resultCells(r, L, subMistakesFor(a, [b], d), shownPos) }];
    return {
      steps: [{ ...retry(step("Ergänze die fehlenden Ziffern.", [column(rows, [1])], "Rechne von rechts. Wie kommst du an eine fehlende obere Ziffer?", `${fdk(a)} ${MINUS} ${fdk(b)} = ${fd(r, true)}`), "Fehlt oben eine Ziffer, rechne Ergebnis plus untere Ziffer; hat die Stelle rechts geliehen, zählst du 1 dazu. Ist die Summe kleiner, entbündelst du links."), worked: cellWorked(a, b, r, d, { a: [pa], b: [], r: [pr] }, false, L.intW) }],
    };
  }
  return ziffernluecken(level, rng);
}

// dezimal-add-sachaufgaben --------------------------------------------------------------------

const SHOPS: { key: string; where: string; items: [string, number, number][] }[] = [
  { key: "kiosk", where: "am Kiosk", items: [["eine Brezel", 80, 150], ["ein Wasser", 90, 190], ["eine Tüte Gummibärchen", 99, 179], ["ein Eis", 120, 250], ["eine Zeitschrift", 250, 450]] },
  { key: "baecker", where: "beim Bäcker", items: [["ein Vollkornbrot", 290, 450], ["vier Brötchen", 160, 240], ["ein Stück Butterkuchen", 150, 230], ["eine Laugenstange", 85, 130]] },
  { key: "schreibwaren", where: "im Schreibwarenladen", items: [["einen Füller", 499, 1299], ["ein Heft", 79, 149], ["einen Radiergummi", 65, 129], ["ein Geodreieck", 189, 299], ["einen Collegeblock", 199, 349]] },
  { key: "freibad", where: "im Freibad", items: [["eine Eintrittskarte", 250, 400], ["eine Portion Pommes", 250, 380], ["eine Limonade", 180, 260], ["ein Eis am Stiel", 120, 220]] },
  { key: "kino", where: "im Kino", items: [["eine Kinokarte", 650, 950], ["eine Tüte Popcorn", 350, 550], ["ein Getränk", 250, 390], ["eine Schale Nachos", 390, 590]] },
  { key: "buchladen", where: "im Buchladen", items: [["einen Comic", 599, 1299], ["ein Lesezeichen", 150, 299], ["ein Rätselheft", 299, 499], ["eine Postkarte", 99, 199]] },
  { key: "eisdiele", where: "in der Eisdiele", items: [["zwei Kugeln Eis", 280, 400], ["einen Milchshake", 390, 520], ["einen Eisbecher", 590, 890], ["eine Portion Sahne", 50, 90]] },
];

const euro = (ct: number) => `${fd({ n: ct, d: 2 }, true)} €`;

function sachDezimal(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const shop = pick(rng, SHOPS);
    const [item, lo, hi] = pick(rng, shop.items);
    const price = randInt(rng, lo, hi);
    const pay = price < 480 ? 500 : price < 1000 ? pick(rng, [1000, 2000]) : 2000;
    const change = pay - price;
    const wrong: Mistake[] = [m(price / 100, "Das ist der Preis. Gefragt ist, wie viel Geld zurückkommt.")];
    const euroNoBorrow = Math.floor(pay / 100) - Math.floor(price / 100);
    const centPart = (100 - (price % 100)) % 100;
    if (price % 100 !== 0) wrong.push(m(euroNoBorrow + centPart / 100, "Denk daran: Für die Cent brauchst du einen Euro. Rechne zum nächsten vollen Euro und dann weiter."));
    return {
      context: "wechselgeld: " + shop.key,
      intro: [text(`${name} kauft ${shop.where} ${item} für ${euro(price)} und bezahlt mit einem ${pay / 100}-€-Schein.`)],
      steps: [retry(step("Wie viel Geld bekommt " + name + " zurück?", [text("Rückgeld: ", dgap({ n: change, d: 2 }, { unit: "€", mistakes: wrong }))],
        `Wie viel Cent fehlen von ${euro(price)} bis zum nächsten vollen Euro? Wie viel Euro sind es dann bis ${pay / 100} €?`, `${pay / 100},00 € ${MINUS} ${euro(price)} = ${euro(change)}`),
        price % 100 === 0
          ? `Der Preis ${euro(price)} liegt schon auf einem vollen Euro. Zähle die ganzen Euro bis ${pay / 100} €.`
          : `Bis zum nächsten vollen Euro fehlen ${centPart} Cent. Danach zählst du die ganzen Euro bis ${pay / 100} €.`)],
    };
  }
  if (level === 2) {
    if (rng() < 0.3) {
      // Klassenkasse
      const start = randInt(rng, 60, 180) * 100 + pick(rng, [0, 50, 20, 80]);
      const outs = [["Bastelmaterial", 1200, 2900], ["Eintritt für den Zoo", 3500, 6500], ["Getränke für das Klassenfest", 1450, 2890], ["ein Abschiedsgeschenk", 1500, 2500]] as [string, number, number][];
      const chosen = sample(rng, outs, 2).map(([t, lo, hi]) => [t, randInt(rng, lo, hi)] as [string, number]);
      const spent = chosen.reduce((s, c) => s + c[1], 0);
      if (spent >= start) return sachDezimal(level, rng);
      return {
        context: "klassenkasse",
        intro: [text(`In der Klassenkasse der 6a sind ${euro(start)}. Ausgegeben werden ${euro(chosen[0][1])} für ${chosen[0][0]} und ${euro(chosen[1][1])} für ${chosen[1][0]}.`)],
        steps: [
          retry(step("Wie viel wird zusammen ausgegeben?", [text("Ausgaben zusammen: ", dgap({ n: spent, d: 2 }, { unit: "€" }))], `Runde ${euro(chosen[0][1])} und ${euro(chosen[1][1])} auf ganze Euro. Wie viel ist das ungefähr?`, `${euro(chosen[0][1])} + ${euro(chosen[1][1])} = ${euro(spent)}`),
            `Gerundet sind das ungefähr ${Math.round(chosen[0][1] / 100) + Math.round(chosen[1][1] / 100)} €. Rechne dann genau Euro plus Euro und Cent plus Cent.`),
          retry(step("Wie viel Geld bleibt in der Klassenkasse?", [text("Rest in der Kasse: ", dgap({ n: start - spent, d: 2 }, { unit: "€" }))], `Überschlage ${euro(start)} ${MINUS} ${euro(spent)} mit ganzen Euro. Wie viel bleibt dann ungefähr?`, `${euro(start)} ${MINUS} ${euro(spent)} = ${euro(start - spent)}`),
            `Der Rest ist ${euro(start)} minus die Ausgaben. Rechne Euro minus Euro und Cent minus Cent; reicht der Cent nicht, nimm einen Euro dazu.`),
        ],
      };
    }
    const shop = pick(rng, SHOPS);
    const items = sample(rng, shop.items, 3).map(([t, lo, hi]) => [t, randInt(rng, lo, hi)] as [string, number]);
    const total = items.reduce((s, c) => s + c[1], 0);
    const pay = [1000, 2000, 5000].find((p) => p > total + 50)!;
    return {
      context: "einkauf: " + shop.key,
      intro: [text(`${name} kauft ${shop.where} ${items[0][0]} für ${euro(items[0][1])}, ${items[1][0]} für ${euro(items[1][1])} und ${items[2][0]} für ${euro(items[2][1])}. Bezahlt wird mit einem ${pay / 100}-€-Schein.`)],
      steps: [
        retry(step("Wie viel kostet alles zusammen?", [text("zusammen: ", dgap({ n: total, d: 2 }, { unit: "€" }))], `Runde ${items.map((c) => euro(c[1])).join(", ")} auf ganze Euro. Wie viel kostet alles ungefähr?`, `${items.map((c) => euro(c[1])).join(" + ")} = ${euro(total)} (Überschlag: ${items.map((c) => Math.round(c[1] / 100)).join(" + ")} = ${items.reduce((s, c) => s + Math.round(c[1] / 100), 0)} €)`),
          `Gerundet kosten die drei Sachen ungefähr ${items.reduce((s, c) => s + Math.round(c[1] / 100), 0)} €. Rechne dann genau Euro plus Euro und Cent plus Cent.`),
        retry(step(`Wie viel Geld bekommt ${name} zurück?`, [text("Rückgeld: ", dgap({ n: pay - total, d: 2 }, { unit: "€", mistakes: [m(total / 100, "Das ist der Preis. Gefragt ist das Rückgeld.")] }))], `Ergänze bis ${pay / 100} €. Wie viel fehlt bis dorthin?`, `${pay / 100},00 € ${MINUS} ${euro(total)} = ${euro(pay - total)}`),
          `Ziehe die Gesamtsumme von ${pay / 100} € ab. Rechne Euro minus Euro und Cent minus Cent, bei Bedarf mit einem geliehenen Euro.`),
      ],
    };
  }
  // Stufe 3: Zeitabstände in Tausendstelsekunden
  const sports = [
    { key: "rodeln", title: "Rodeln, Einsitzer (ein Lauf)", base: [44, 52] },
    { key: "doppelsitzer", title: "Rodeln, Doppelsitzer (ein Lauf)", base: [42, 47] },
    { key: "bahnrad", title: "Bahnradsprint 200 m", base: [9, 11] },
    { key: "zeitfahren", title: "Bahnrad, 1000-m-Zeitfahren", base: [59, 64] },
    { key: "shorttrack", title: "Shorttrack 500 m", base: [40, 44] },
    { key: "shorttrack1000", title: "Shorttrack 1000 m", base: [84, 89] },
  ];
  const sp = pick(rng, sports);
  const athletes = sample(rng, ["Weber", "Kowalski", "Nilsen", "Brunner", "Rossi", "Meyer", "Dubois", "Novak", "Larsen", "Keller"], 4);
  const baseMs = randInt(rng, sp.base[0], sp.base[1]) * 1000 + randInt(rng, 0, 999);
  const gaps = [0, randInt(rng, 3, 60), randInt(rng, 20, 90), randInt(rng, 40, 400)];
  let acc = baseMs;
  const times = gaps.map((g, i) => (i === 0 ? baseMs : (acc += g)));
  const pairs = [[0, 1], [0, 2], [1, 2], [1, 3], [0, 3], [2, 3]].filter(([u, v]) => times[v] - times[u] !== 100);
  // etwa gleich oft „ja“ und „nein“
  const wantLess = rng() < 0.5;
  const fitting = pairs.filter(([u, v]) => (times[v] - times[u] < 100) === wantLess);
  const [i, j] = pick(rng, fitting.length ? fitting : pairs);
  const diff = times[j] - times[i];
  const less = diff < 100;
  return {
    context: "rennen: " + sp.key,
    intro: [text(`Ergebnisliste ${sp.title}:`), { t: "table", head: [["Platz"], ["Name"], ["Zeit"]], rows: times.map((t, k) => [[`${k + 1}.`], [athletes[k]], [`${fd({ n: t, d: 3 }, true)} s`]]) }],
    steps: [
      retry(step(`Wie viele Sekunden war ${athletes[j]} langsamer als ${athletes[i]}?`, [text("Abstand: ", dgap({ n: diff, d: 3 }, { unit: "s", mistakes: [m(diff / 100, "Achte auf die Stellen: Die Zeiten haben drei Nachkommastellen.")] }))],
        `Suche ${athletes[j]} (${fd({ n: times[j], d: 3 }, true)} s) und ${athletes[i]} (${fd({ n: times[i], d: 3 }, true)} s) in der Liste. Ziehe die kleinere von der größeren ab.`, `${fd({ n: times[j], d: 3 }, true)} s ${MINUS} ${fd({ n: times[i], d: 3 }, true)} s = ${fd({ n: diff, d: 3 }, true)} s`),
        `Rechne in Millisekunden: ${fd({ n: times[j], d: 0 })} ms ${MINUS} ${fd({ n: times[i], d: 0 })} ms. Ziehe dann Stelle für Stelle von rechts ab.`),
      step("Beträgt der Abstand weniger als eine Zehntelsekunde?", [choiceK1b(rng, [less ? "Ja, weniger als 0,1 s." : "Nein, 0,1 s oder mehr."], [less ? "Nein, 0,1 s oder mehr." : "Ja, weniger als 0,1 s."])],
        `Schreibe eine Zehntelsekunde als 0,100 s. Ist dein Abstand größer oder kleiner als 0,100 s?`, `${fd({ n: diff, d: 3 }, true)} s ${less ? "<" : "≥"} 0,100 s`),
    ],
  };
}

// ===========================================================================
// Streifzug: Zahlen-Bingo
// ===========================================================================

/** Wert in Hundertsteln (0…100) in verschiedenen Schreibweisen */
function asDec(h: number): string { return fd({ n: h, d: 2 }); }
function asPct(h: number): string { return `${h} %`; }
function asFrac(h: number): string | null {
  const [n, d] = reduce(h, 100);
  return [2, 4, 5, 10, 20, 25].includes(d) ? `${n}/${d}` : null;
}

function showAs(h: number, kinds: ("dec" | "pct" | "frac")[], rng: Rng): string {
  const options = kinds.map((k) => (k === "dec" ? asDec(h) : k === "pct" ? asPct(h) : asFrac(h))).filter((s): s is string => s !== null);
  return pick(rng, options);
}

function bingoNaechster(level: Level, rng: Rng): Draft {
  const kinds: ("dec" | "pct" | "frac")[] = level === 1 ? ["dec", "pct"] : ["dec", "pct", "frac"];
  for (let attempt = 0; attempt < 500; attempt++) {
    const t = pick(rng, range(10, 90).filter((v) => (level === 1 ? v % 5 === 0 : asFrac(v) !== null)));
    const k = randInt(rng, 2, level === 3 ? 9 : 7);
    const nearest = t + (rng() < 0.5 ? k : -k);
    if (nearest <= 0 || nearest >= 100) continue;
    const others = sample(rng, range(1, 99).filter((v) => Math.abs(v - t) > k + 2 && Math.abs(v - t) < 30), 3);
    const vals = [nearest, ...others];
    if (new Set(vals).size !== 4) continue;
    const targetText = level === 1 ? pick(rng, [asDec(t), asPct(t)]) : pick(rng, [asDec(t), asPct(t), asFrac(t)!]);
    const sameKinds = kinds.filter((kk) => (kk === "dec" ? asDec(t) : kk === "pct" ? asPct(t) : asFrac(t)) !== targetText);
    const sameText = showAs(t, sameKinds, rng);
    const fields = vals.map((v) => showAs(v, kinds, rng));
    if (level >= 2 && !fields.some((f) => f.includes("/"))) {
      const fi = vals.findIndex((v) => asFrac(v) !== null);
      if (fi < 0) continue;
      fields[fi] = asFrac(vals[fi])!;
    }
    if (new Set([...fields, sameText]).size !== 5) continue;
    const correct = fields[0];
    const choice = withCards(choiceK1b(rng, [correct], [...fields.slice(1), sameText]), [
      { option: sameText, message: `${sameText} hat genau denselben Wert wie die Zielzahl. Gesucht ist ein anderes Feld.`, why: "Ein Feld mit genau demselben Wert zählt nicht.", tag: "gleicher Wert", next: "Wähle ein Feld, dessen Wert sich von der Zielzahl unterscheidet." },
      ...vals.slice(1).map((v, i) => ({ option: fields[i + 1], message: `Dieses Feld hat den Abstand ${fd({ n: Math.abs(v - t), d: 2 })} zur Zielzahl – weiter als das Feld mit dem kleinsten Abstand.`, why: "Gesucht ist das Feld mit dem kleinsten Abstand zur Zielzahl.", tag: "Abstand verglichen", next: "Vergleiche die Abstände aller Felder zur Zielzahl." })),
    ]);
    const nearestStep = step(
      `Welches Feld liegt am nächsten an ${targetText}, ohne genau gleich zu sein?`,
      [choice],
      `Schreibe ${targetText} und die Felder als Dezimalzahl. Welches Feld liegt am nächsten?`,
      `${targetText === asDec(t) ? "" : `${targetText} = ${asDec(t)}. `}Am nächsten: ${correct}${correct === asDec(nearest) ? "" : ` = ${asDec(nearest)}`} (Abstand ${fd({ n: k, d: 2 })}). ${sameText} hat genau denselben Wert.`,
    );
    const steps = [level === 1 ? nearestStep : retry(nearestStep,
      `${targetText === asDec(t) ? `${targetText} steht schon als Dezimalzahl da.` : `${targetText} als Dezimalzahl ist ${asDec(t)}.`} Vergleiche dann die Abstände der vier Felder zu ${asDec(t)}.`)];
    if (level === 3) {
      steps.push(retry(step(`Wie groß ist der Abstand zwischen ${targetText} und ${correct}? Gib ihn als Dezimalzahl an.`, [text("Abstand: ", dgap(norm({ n: k, d: 2 }), { mistakes: [m(k, "Gib den Abstand als Dezimalzahl an, nicht in Prozent.")] }))],
        `Schreibe ${targetText} und ${correct} als Dezimalzahl. Ziehe die kleinere von der größeren ab.`, `${asDec(Math.max(t, nearest))} ${MINUS} ${asDec(Math.min(t, nearest))} = ${fd({ n: k, d: 2 })}`),
        `Schreibe beide Zahlen als Dezimalzahl: ${targetText === asDec(t) ? targetText : `${targetText} = ${asDec(t)}`} und ${correct === asDec(nearest) ? correct : `${correct} = ${asDec(nearest)}`}. Ziehe dann die kleinere von der größeren ab.`));
    }
    return { context: "bingo", intro: [text("Zahlen-Bingo: Gesucht ist das Feld, das der Zielzahl am nächsten kommt. Ein Feld mit genau demselben Wert zählt nicht.")], steps };
  }
  return bingoNaechster(level, rng);
}

/** „77 % = 0,77“ – ohne Gleichsetzung, wenn das Feld schon eine Dezimalzahl ist */
const eqDec = (label: string, h: number) => (label === asDec(h) ? label : `${label} = ${asDec(h)}`);

/** typischer Fehler beim Ergänzen zu 1: jede Ziffer bis 10 ergänzt (1 − 0,31 → 0,79) */
function complementMistake(h: number): Mistake[] {
  const t = Math.floor(h / 10), o = h % 10;
  if (o === 0) return [];
  const wrong = (10 - t) * 10 + (10 - o);
  return wrong < 100 && wrong !== 100 - h ? [m(wrong / 100, "Ergänze zuerst bis zum nächsten Zehntel, dann bis 1: Die Hundertstel und die Zehntel hängen zusammen.")] : [];
}

const BINGO_SUM_INTRO = "Zahlen-Bingo: Du sammelst Felder mit Zahlen in verschiedenen Schreibweisen. Ziel ist, zusammen möglichst nah an 1 zu kommen.";

function bingoSumme(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 500; attempt++) {
    if (level === 1) {
      const kind = pick(rng, ["dec", "pct", "frac"] as const);
      if (kind === "frac") {
        const [p, q] = pick(rng, [[4, 8], [2, 8], [4, 4], [5, 10], [3, 6], [8, 8], [2, 4], [10, 10], [5, 5], [3, 3], [6, 6]]);
        const a = randInt(rng, 1, p - 1), b = randInt(rng, 1, q - 1);
        const N = lcm(p, q);
        const s = (a * N) / p + (b * N) / q;
        if (s >= N) continue;
        return {
          context: "bingo",
          intro: [text(BINGO_SUM_INTRO), text("Du hast zwei Felder: ", F(a, p), " und ", F(b, q), ".")],
          steps: [
            retry(step("Wie groß ist die Summe? Kürze vollständig.", [text(F(a, p), " + ", F(b, q), " = ", resultGap(s, N))], `Die Nenner sind ${p} und ${q}. Welcher gemeinsame Nenner passt?`, `${fs(a, p)} + ${fs(b, q)} = ${simplifyTail(s, N)}`),
              p === q
                ? `Die Nenner sind schon gleich: Zähle ${a} + ${b}, unten bleibt ${p}.`
                : `${N} ist gemeinsam. Wie viele ${N}-tel sind ${fs(a, p)} und ${fs(b, q)}?`),
            retry(step("Wie viel fehlt bis 1? Kürze vollständig.", [text("1 ", MINUS, " ", qInline(...reduce(s, N)), " = ", resultGap(N - s, N))], `Ein Ganzes sind ${N}/${N}. Wie viele davon sind schon belegt?`, `1 ${MINUS} ${qText(s, N)} = ${qText(N - s, N)}`),
              "Schreibe ein Ganzes als Bruch mit demselben Nenner wie die belegte Menge. Danach ziehst du die Zähler ab und kürzt."),
          ],
        };
      }
      const a = randInt(rng, 5, 60), b = randInt(rng, 5, 95 - a);
      const show = kind === "dec" ? asDec : asPct;
      const unit = kind === "pct" ? "%" : undefined;
      return {
        context: "bingo",
        intro: [text(BINGO_SUM_INTRO), text(`Du hast zwei Felder: ${show(a)} und ${show(b)}.`)],
        steps: [
          retry(step("Wie groß ist die Summe?", [text(`${show(a)} + ${show(b)} = `, kind === "dec" ? dgap(norm({ n: a + b, d: 2 })) : gap(a + b, { width: 3, unit }))], `Rechne ${show(a)} + ${show(b)} stellengerecht. Welche Stelle gehört unter welche?`, `${show(a)} + ${show(b)} = ${show(a + b)}`),
            `Schreibe ${show(a)} und ${show(b)} so untereinander, dass gleiche Stellen übereinanderstehen. Addiere dann von rechts nach links und beachte den Übertrag.`),
          retry(step(`Wie viel fehlt bis ${kind === "dec" ? "1" : "100 %"}?`, [text(`${kind === "dec" ? "1" : "100 %"} ${MINUS} ${show(a + b)} = `, kind === "dec" ? dgap(norm({ n: 100 - a - b, d: 2 }), { mistakes: complementMistake(a + b) }) : gap(100 - a - b, { width: 3, unit }))], kind === "dec" ? `Ein Ganzes ist 1. Wie viel fehlt von ${show(a + b)} bis 1?` : `Ein Ganzes sind 100 %. Wie viel fehlt von ${show(a + b)} bis 100 %?`, `${kind === "dec" ? "1,00" : "100 %"} ${MINUS} ${show(a + b)} = ${show(100 - a - b)}`),
            kind === "dec" ? `Schreibe 1 als 1,00. Ziehe dann ${show(a + b)} Stelle für Stelle davon ab.` : `Ziehe ${show(a + b)} von 100 % Stelle für Stelle ab. Das Ergebnis bleibt ein Prozentwert.`),
        ],
      };
    }
    // drei Werte in verschiedenen Schreibweisen
    const pool = range(5, 60).filter((v) => asFrac(v) !== null);
    const f = pick(rng, pool);
    const dv = randInt(rng, 5, 50);
    const pv = randInt(rng, 5, 50);
    if (new Set([f, dv, pv]).size < 3) continue;
    const sum = f + dv + pv;
    if (level === 2) {
      if (sum >= 100 || sum < 50) continue;
      const labels = shuffle(rng, [asFrac(f)!, asDec(dv), asPct(pv)]);
      return {
        context: "bingo",
        intro: [text(BINGO_SUM_INTRO), textR(`Du hast drei Felder: ${labels[0]}; ${labels[1]} und ${labels[2]}.`)],
        steps: [
          retry(step("Wie groß ist die Summe? Gib sie als Dezimalzahl an.", [text(...rich(`${labels.join(" + ")} = `), dgap(norm({ n: sum, d: 2 })))],
            `Schreibe ${labels.join(", ")} als Dezimalzahl. Welche Stellen liegen dann untereinander?`, `${asFrac(f)} = ${asDec(f)}, ${asPct(pv)} = ${asDec(pv)}; ${asDec(f)} + ${asDec(dv)} + ${asDec(pv)} = ${asDec(sum)}`),
            `Wandle die Felder in Dezimalzahlen um: ${asDec(f)}, ${asDec(dv)} und ${asDec(pv)}. Addiere sie dann stellengerecht untereinander.`),
          retry(step("Wie viel fehlt bis 1?", [text(`1 ${MINUS} ${asDec(sum)} = `, dgap(norm({ n: 100 - sum, d: 2 }), { mistakes: complementMistake(sum) }))], `Ein Ganzes ist 1. Wie viel fehlt von ${asDec(sum)} bis 1?`, `1,00 ${MINUS} ${asDec(sum)} = ${asDec(100 - sum)}`),
            `Schreibe 1 als 1,00. Ziehe dann ${asDec(sum)} Stelle für Stelle davon ab.`),
        ],
      };
    }
    // Stufe 3: das dritte Feld wählen
    const a = pick(rng, pool);
    const b = randInt(rng, 10, 45);
    const rest = 100 - a - b;
    if (rest < 12) continue;
    const best = rest - randInt(rng, 1, 6);
    const over = rest + randInt(rng, 1, 5);
    const worse = best - randInt(rng, 5, 10);
    const worse2 = best - randInt(rng, 11, 20);
    const cands = [best, over, worse, worse2];
    if (cands.some((v) => v <= 0) || new Set(cands).size < 4) continue;
    const labels = cands.map((v) => showAs(v, ["dec", "pct", "frac"], rng));
    if (new Set(labels).size < 4) continue;
    const given = [asFrac(a)!, rng() < 0.5 ? asDec(b) : asPct(b)];
    const choice = withCards(choiceK1b(rng, [labels[0]], labels.slice(1)), [
      { option: labels[1], message: `${eqDec(labels[1], over)} ist größer als die fehlenden ${asDec(rest)} – damit überschreitest du 1.`, why: "Das dritte Feld darf die Summe nicht über 1 bringen.", tag: "überschritten", next: "Wähle ein kleineres Feld, das die Summe nicht über 1 bringt." },
      { option: labels[2], message: `${eqDec(labels[2], worse)} ist kleiner als möglich – die Summe wird nicht so nah an 1.`, why: "Gesucht ist das größte Feld, das 1 noch nicht überschreitet.", tag: "zu klein gewählt", next: "Prüfe, ob ein größeres Feld noch unter 1 bleibt." },
      { option: labels[3], message: `${eqDec(labels[3], worse2)} ist deutlich kleiner als die fehlenden ${asDec(rest)} – die Summe wird nicht so nah an 1.`, why: "Gesucht ist das größte Feld, das 1 noch nicht überschreitet.", tag: "zu klein gewählt", next: "Prüfe, ob ein größeres Feld noch unter 1 bleibt." },
    ]);
    return {
      context: "bingo",
      intro: [text(BINGO_SUM_INTRO), textR(`Du hast schon ${given[0]} und ${given[1]}.`)],
      steps: [retry(step(
        "Mit welchem dritten Feld kommst du am nächsten an 1, ohne 1 zu überschreiten?",
        [choice],
        `Addiere ${given[0]} und ${given[1]}. Wie viel fehlt dann bis 1?`,
        `${given[0]} + ${given[1]} = ${asDec(a + b)}, bis 1 fehlen ${asDec(rest)}. ${eqDec(labels[0], best)} passt am besten; ${eqDec(labels[1], over)} ist zu groß.`,
      ), `Schreibe beide Felder als Dezimalzahl: ${eqDec(given[0], a)} und ${eqDec(given[1], b)}. Addiere sie dann stellengerecht.`)],
    };
  }
  return bingoSumme(level, rng);
}

// ===========================================================================

export const f6AddierenBlocks: BlockDef[] = withSolvedShows([
  block("bruch-add-gleichnamig-bild", gleichnamigBild),
  block("bruch-add-gleichnamig", (l, r) => gleichnamig(l, r, true)),
  block("bruch-sub-gleichnamig", (l, r) => gleichnamig(l, r, false)),
  block("bruch-add-vorher-kuerzen", vorherKuerzen),
  block("bruch-add-gemischt-gleichnamig", gemischtGleichnamig),
  block("bruch-add-luecke-gleichnamig", lueckeGleichnamig),
  block("bruch-add-gleichnamig-sachaufgaben", gleichnamigSach),
  block("bruch-add-ungleichnamig-bild", ungleichnamigBild),
  block("bruch-add-ungleichnamig", (l, r) => ungleichnamig(l, r, true)),
  block("bruch-sub-ungleichnamig", (l, r) => ungleichnamig(l, r, false)),
  block("bruch-add-ungleichnamig-gemischt", ungleichnamigGemischt),
  block("bruch-add-umkehraufgabe", umkehraufgabe),
  block("bruch-add-mauer-quadrat", mauerQuadrat),
  block("bruch-add-fehler", bruchFehler),
  block("bruch-add-schritte-ordnen", schritteOrdnen),
  block("bruch-add-sachaufgaben", ungleichnamigSach),
  block("dezimal-runden-stelle", rundenStelle),
  block("dezimal-runden-groessen", rundenGroessen),
  block("dezimal-runden-sinnvoll", rundenSinnvoll),
  block("dezimal-runden-rueckwaerts", rundenRueckwaerts),
  block("dezimal-runden-fehler", rundenFehler),
  block("dezimal-add-kopf", addKopf),
  block("dezimal-add-schriftlich", addSchriftlich),
  block("dezimal-sub-schriftlich", subSchriftlich),
  block("dezimal-add-ueberschlag", ueberschlag),
  block("dezimal-add-fehler", addFehler),
  block("dezimal-add-folgen-mauern", folgenMauern),
  block("dezimal-add-ziffernluecken", ziffernluecken),
  block("dezimal-add-sachaufgaben", sachDezimal),
  block("bingo-naechster-wert", bingoNaechster),
  block("bingo-summe-bis-eins", bingoSumme),
]);

/** Ergänzung des Lösungswegs (completeF6Blocks), danach die Lösungsweg-Bilder der Passt-Fragen an die letzte Zeile */
function withSolvedShows(defs: BlockDef[]): BlockDef[] {
  return completeF6Blocks(defs).map((def) => ({ ...def, generate: (level, rng) => wholeNote(solvedShows(def.generate(level, rng))) }));
}

/**
 * Ergebnisfeld mit Platz für Ganze (resultGap: gemischte Zahl oder ganze Zahl): Der Auftrag sagt, wohin eine ganze Zahl kommt.
 * Der Satz steht bei jedem solchen Feld, auch wenn das Ergebnis keine ganze Zahl ist, damit er nichts verrät (Rückmeldung
 * 13.11.2026: „Felder dürfen leer bleiben“ war unklar). Nur Anzeige: keyInstruction hält den bisherigen Fingerabdruck.
 */
const WHOLE_NOTE = "Ist das Ergebnis eine ganze Zahl, kommt sie ins große Feld und der Bruch bleibt leer.";
function hasWholeGap(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(hasWholeGap);
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  const frac = obj.frac as { whole?: unknown } | undefined;
  if (frac && typeof frac.whole === "object" && frac.whole !== null && "gap" in (frac.whole as object)) return true;
  return Object.values(obj).some(hasWholeGap);
}
function wholeNote<T extends { steps: Step[] }>(draft: T): T {
  return {
    ...draft,
    steps: draft.steps.map((st) => (hasWholeGap(st.content) && !/ganze Zahl/.test(st.instruction)
      ? { ...st, instruction: `${st.instruction} ${WHOLE_NOTE}`, keyInstruction: st.keyInstruction ?? st.instruction }
      : st)),
  };
}
