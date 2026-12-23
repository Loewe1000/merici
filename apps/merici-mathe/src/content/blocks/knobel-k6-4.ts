// Klasse 6 · Kapitel 4 · Abschnitt „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zum Multiplizieren und Dividieren
// von Brüchen und Dezimalzahlen. Siehe docs/plan-knobeln/KLASSE-5-6.md. Offene Fragen werden als Zahlen- oder Bruchlücke
// geprüft, Regeln und Begründungen als Auswahl mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, Inline, Level, Rng } from "../types";
import {
  ALL, block, choiceM, fmt, mk as mk0, pick, randInt, retry, sample, step, table, text,
} from "./util-f7-knobel";
import type { Draft } from "./util-f7-knobel";
import { gq, mul, Q, qm, qs, sub, add, cmp, num, isInt, val } from "./util-f7-k3b";
import type { Q as QT } from "./util-f7-k3b";

/** Fehlerhinweis mit eigenem „So kommst du weiter“ */
const mk = (value: number, message: string, next?: string) => ({ ...mk0(value, message), ...(next ? { next } : {}) });

/**
 * Auswahl mit gleich langen Optionen: eine richtige Aussage (zufällig aus rights), drei falsche (zufällig aus wrongs),
 * jede falsche mit eigener Rückmeldung und eigenem „So kommst du weiter“.
 */
function fairChoice(rng: Rng, rights: string[], wrongs: { text: string; message: string; next: string }[]): Content {
  // Die richtige Option soll nur in etwa jedem vierten Fall die längste sein
  const wantLongest = rng() < 0.25;
  let right = pick(rng, rights);
  let ws = sample(rng, wrongs, 3);
  for (let i = 0; i < 40; i++) {
    const isLongest = ws.every((w) => w.text.length <= right.length);
    if (isLongest === wantLongest) break;
    right = pick(rng, rights);
    ws = sample(rng, wrongs, 3);
  }
  const c = choiceM(rng, right, ws.map((w) => w.text), (o) => ws.find((w) => w.text === o)!.message, 4) as Extract<Content, { t: "choice" }>;
  return {
    ...c,
    mistakes: c.mistakes?.map((m) => ({ ...m, next: ws.find((w) => w.text === c.options[m.option])?.next })),
  };
}

/** setzt für alle Fehler ohne eigenes „So kommst du weiter“ den Satz der Übung (Zahl, Auswahl im Text) */
function fillNext<T>(node: T, num: string, sel: string): T {
  if (Array.isArray(node)) return node.map((x) => fillNext(x, num, sel)) as unknown as T;
  if (!node || typeof node !== "object") return node;
  const o = node as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) out[k] = fillNext(v, num, sel);
  if (Array.isArray(out.mistakes)) {
    const dflt = o.gap === "number" ? num : o.gap === "select" || o.t === "choice" ? sel : undefined;
    if (dflt) out.mistakes = (out.mistakes as Record<string, unknown>[]).map((m) => ({ ...m, next: m.next ?? dflt }));
  }
  return out as T;
}
const withNext = (d: Draft, num: string, sel: string): Draft => ({ ...d, steps: fillNext(d.steps, num, sel) });

/** Bruch als Inline: ganze Zahl als Text, sonst gestapelter Bruch */
const fi = (q: QT): Inline => (isInt(q) ? String(q.n) : { frac: { num: q.n, den: q.d } });
/** Zeile eines Päckchens: Rechnung, Gleichheitszeichen, Ergebnis */
const packRow = (left: Inline[], right: Inline): Inline[][] => [left, ["="], [right]];
const NAME_K: Record<number, string> = { 3: "Drittel", 4: "Viertel", 5: "Fünftel", 6: "Sechstel", 7: "Siebtel", 8: "Achtel", 9: "Neuntel", 10: "Zehntel", 12: "Zwölftel", 15: "Fünfzehntel", 18: "Achtzehntel", 24: "Vierundzwanzigstel" };
/** „ein Sechstel“, „die Hälfte“ */
const eins = (k: number) => (k === 2 ? "die Hälfte" : `ein ${NAME_K[k] ?? k + "-tel"}`);
/** Zahl auf höchstens 6 Nachkommastellen ohne Gleitkommarest */
const sh = (v: number, s: number) => Number((v * 10 ** s).toFixed(6));
const intGap = (answer: number, mistakes: { v: number; m: string }[] = [], width = 4) => num(answer, {
  width,
  decimal: !Number.isInteger(answer),
  mistakes: mistakes.filter((x) => Number.isFinite(x.v) && x.v >= 0 && (Number.isInteger(answer) ? Number.isInteger(x.v) : true)).map((x) => mk(x.v, x.m)),
});

// ===========================================================================
// knobel-groesser-kleiner: Päckchen mit Brüchen

function groesserKleiner(level: Level, rng: Rng): Draft {
  let rows: { left: Inline[]; result: number; wrong: number; wrongMsg: string }[] = [];
  let intro: string;
  let instruction: string;
  let hint: string;
  let hintRetry: string;
  let explain: string;
  let step2: ReturnType<typeof step>;

  if (level === 1) {
    // N · 1/k für Teiler k von N
    const n = pick(rng, [60, 120, 180, 240, 300, 360]);
    const ks = [2, 3, 4, 5, 6];
    rows = ks.map((k) => ({
      left: [String(n), " · ", { frac: { num: 1, den: k } }], result: n / k, wrong: n * k,
      wrongMsg: `Das wäre ${fmt(n)} : ${"1/" + k}, also geteilt durch den Bruch. Hier wird mit dem Bruch malgenommen, das Ergebnis wird kleiner.`,
    }));
    intro = `Dieses Päckchen hat ein Muster. Die ersten zwei Zeilen sind schon ausgerechnet.`;
    instruction = "Setze das Päckchen fort.";
    hint = `Mit 1/${ks[0]} malnehmen heißt etwas Bestimmtes mit der Zahl tun. Wie rechnest du ${fmt(n)} · 1/${ks[0]}?`;
    hintRetry = `In wie viele gleich große Teile teilt der Nenner ${ks[2]} die ${fmt(n)}?`;
    explain = `Mit 1/${ks[0]} malnehmen bedeutet, ${fmt(n)} in ${ks[0]} gleiche Teile zu teilen und einen Teil zu nehmen.; Die Ergebnisse sind ${rows.map((r) => fmt(r.result)).join(", ")}.`;
    // Schritt 2: zwei neue Aufgaben ohne Päckchen
    const fresh: { n: number; k: number }[] = [];
    while (fresh.length < 2) {
      const n2 = pick(rng, [12, 15, 16, 18, 20, 24, 28, 32, 36, 40, 45, 60]);
      const ds = Array.from({ length: n2 - 1 }, (_, i) => i + 2).filter((k) => n2 % k === 0 && k <= 10);
      if (!ds.length) continue;
      const k2 = pick(rng, ds);
      if (n2 === n || fresh.some((f) => f.n === n2)) continue;
      fresh.push({ n: n2, k: k2 });
    }
    step2 = step("Rechne jetzt ohne Päckchen.",
      fresh.map((f) => text(`${fmt(f.n)} · `, { frac: { num: 1, den: f.k } }, " = ", intGap(f.n / f.k, [{ v: f.n * f.k, m: `Prüfe die Richtung: Mit einem Bruch kleiner als 1 malzunehmen macht das Ergebnis kleiner als ${fmt(f.n)}.` }]))),
      `Gesucht ist ${eins(fresh[0].k)} von ${fmt(fresh[0].n)}. In wie viele gleich große Teile musst du ${fmt(fresh[0].n)} zerlegen?`,
      fresh.map((f) => `${fmt(f.n)} · 1/${f.k} = ${fmt(f.n)} : ${f.k} = ${fmt(f.n / f.k)}`).join(".; ") + ".");
  } else if (level === 2) {
    // N : 1/k, Ergebnis N · k
    const n = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 12]);
    const s = randInt(rng, 2, 6);
    const ks = Array.from({ length: 5 }, (_, i) => s + i);
    rows = ks.map((k) => ({
      left: [String(n), " : ", { frac: { num: 1, den: k } }], result: n * k, wrong: n / k,
      wrongMsg: "Beim Teilen durch einen Bruch kleiner als 1 wird das Ergebnis nicht kleiner. Frage dich, wie oft der Bruch in die Zahl passt.",
    }));
    intro = `Auch beim Teilen durch Brüche gibt es ein Muster. Die ersten zwei Zeilen sind schon ausgerechnet.`;
    instruction = "Setze das Päckchen fort.";
    hint = `Vergleiche die ersten beiden Ergebnisse. Wie ändern sie sich von Zeile zu Zeile?`;
    hintRetry = `In der dritten Zeile steht ${fmt(n)} : 1/${ks[2]}. Wie oft passt ${eins(ks[2])} in ein Ganzes?`;
    explain = `Gefragt ist, wie oft 1/${ks[0]} in ${fmt(n)} passt. In ein Ganzes passen ${ks[0]} Stück, in ${fmt(n)} Ganze also ${fmt(n * ks[0])}.; Die Ergebnisse sind ${rows.map((r) => fmt(r.result)).join(", ")}.`;
    // Schritt 2: Wie oft passt 1/k in m?
    const asks: { m: number; k: number }[] = [];
    while (asks.length < 2) {
      const m = randInt(rng, 2, 4);
      const k = randInt(rng, 3, 9);
      if (asks.some((a) => a.m === m && a.k === k) || (m === n && k >= s && k < s + 5)) continue;
      asks.push({ m, k });
    }
    step2 = step("Wie oft passt der Bruch hinein? Gib die Anzahl an.",
      asks.map((a) => text(`Wie oft passt `, { frac: { num: 1, den: a.k } }, ` in ${a.m}? Es passt `, intGap(a.m * a.k, [{ v: a.k, m: `Das wäre nur für ein Ganzes. Du hast ${a.m} Ganze.` }, { v: a.m + a.k, m: "Hier wird nicht addiert. Überlege, wie viele Stücke in ein Ganzes passen und wie viele Ganze es sind." }]), "-mal hinein.")),
      `In ein Ganzes passen ${asks[0].k} Stücke mit dem Wert 1/${asks[0].k}. Wie viele Ganze hast du?`,
      asks.map((a) => `In ein Ganzes passen ${a.k} Stücke, in ${a.m} Ganze also ${fmt(a.m * a.k)}`).join(".; ") + ".");
  } else {
    // N : m/k für m = 1 bis 4, Ergebnis N · k / m
    const n = pick(rng, [12, 24, 36]);
    const k = randInt(rng, 5, 12);
    rows = [1, 2, 3, 4].map((m) => ({
      left: [String(n), " : ", { frac: { num: m, den: k } }], result: (n * k) / m, wrong: (n * k) * m,
      wrongMsg: "Das Ergebnis wird kleiner, wenn der Zähler wächst: Ein größeres Stück passt seltener hinein.",
    }));
    intro = `Nun wächst der Zähler. Die ersten zwei Zeilen sind schon ausgerechnet.`;
    instruction = "Setze das Päckchen fort.";
    hint = `Vergleiche die ersten beiden Ergebnisse. Was passiert mit dem Ergebnis, wenn der Zähler größer wird?`;
    hintRetry = `Die dritte Zeile ist ${fmt(n)} : 3/${k}. Wie oft passt 1/${k} in ${fmt(n)}, und wie viele dieser Stücke braucht ein Teil von 3/${k}?`;
    explain = `${fmt(n)} : 1/${k} = ${fmt(n * k)}. Ein Stück 2/${k} ist doppelt so groß, es passt halb so oft hinein.; Die Ergebnisse sind ${rows.map((r) => fmt(r.result)).join(", ")}.`;
    // Schritt 2: Wie oft passt a/b in c?
    const asks: { a: number; b: number; t: number }[] = [];
    while (asks.length < 2) {
      const a = randInt(rng, 2, 4);
      const b = pick(rng, [5, 6, 7, 8, 9, 10]);
      const t = randInt(rng, 2, 5);
      if (a >= b || asks.some((x) => x.a === a && x.b === b)) continue;
      asks.push({ a, b, t });
    }
    step2 = step("Wie oft passt der Bruch hinein? Gib die Anzahl an.",
      asks.map((x) => text(`Wie oft passt `, { frac: { num: x.a, den: x.b } }, ` in ${x.a * x.t}? Es passt `, intGap(x.t * x.b, [{ v: x.a * x.t * x.b, m: `Das wäre die Anzahl der Stücke mit dem Wert 1/${x.b}. Ein Stück ${x.a}/${x.b} ist größer.` }]), "-mal hinein.")),
      `Wie oft passt 1/${asks[0].b} in ${asks[0].a * asks[0].t}? Und wie viele solcher Stücke braucht ein Stück ${asks[0].a}/${asks[0].b}?`,
      asks.map((x) => `${x.a * x.t} : ${x.a}/${x.b} = ${x.a * x.t} · ${x.b} : ${x.a} = ${fmt(x.t * x.b)}`).join(".; ") + ".");
  }

  const pack: Content = table(["Rechnung", "", "Ergebnis"], rows.map((r, i) => (i < 2
    ? packRow(r.left, fmt(r.result))
    : packRow(r.left, intGap(r.result, [{ v: r.wrong, m: r.wrongMsg }])))));

  // Schritt 3: Regel (Optionen gleich lang, die richtige wechselt)
  const n0 = level === 1 ? Number(String(rows[0].left[0])) : Number(String(rows[0].left[0]));
  const regel = level === 1
    ? fairChoice(rng, [
      `Das Ergebnis ist kleiner als ${fmt(n0)}, denn man nimmt nur einen Teil.`,
      `Mit einem Stammbruch malnehmen heißt teilen, das Ergebnis sinkt.`,
    ], [
      { text: `Das Ergebnis ist größer als ${fmt(n0)}, weil Malnehmen immer vergrößert.`, message: "Das gilt nur beim Malnehmen mit Zahlen größer als 1. Schau auf deine Ergebnisse: Werden sie größer?", next: "Vergleiche eine deiner Ergebniszahlen mit der Zahl in der ersten Spalte." },
      { text: `Das Ergebnis bleibt ${fmt(n0)}, weil der Zähler des Bruchs nur 1 ist.`, message: "Vergleiche die Ergebnisse im Päckchen. Sind sie gleich geblieben?", next: "Rechne eine Zeile des Päckchens nach und vergleiche sie mit der Zahl vorn." },
      { text: `Das Ergebnis ist größer als ${fmt(n0)}, weil der Nenner mitgerechnet wird.`, message: "Der Nenner sagt, in wie viele Teile geteilt wird. Das macht das Ergebnis nicht größer.", next: "Überlege, was mit der Zahl passiert, wenn man sie in Teile zerlegt." },
      { text: `Das Ergebnis ist kleiner, weil man den Nenner von ${fmt(n0)} abzieht.`, message: "Es wird nichts abgezogen. Prüfe mit einer Zeile deines Päckchens, wie das Ergebnis entsteht.", next: "Rechne N · 1/k einmal als Teilen: Wie groß ist ein Teil?" },
    ])
    : level === 2
      ? fairChoice(rng, [
        `Das Ergebnis ist größer als ${fmt(n0)}, weil der Bruch mehrmals hineinpasst.`,
        `Teilen durch einen Bruch unter 1 vergrößert, jedes Ganze hat mehrere Stücke.`,
      ], [
        { text: `Das Ergebnis ist kleiner als ${fmt(n0)}, weil Teilen immer verkleinert, auch bei Brüchen.`, message: "Das gilt nur beim Teilen durch Zahlen größer als 1. Schau auf deine Ergebnisse: Werden sie kleiner?", next: "Vergleiche eine deiner Ergebniszahlen mit der Zahl in der ersten Spalte." },
        { text: `Das Ergebnis bleibt ${fmt(n0)}, weil Teilen und Malnehmen dasselbe ist.`, message: "Vergleiche die Ergebnisse im Päckchen. Sind sie gleich geblieben?", next: "Rechne eine Zeile nach: Wie oft passt der Bruch in die Zahl?" },
        { text: `Das Ergebnis ist kleiner als ${fmt(n0)}, weil man durch den Nenner teilt.`, message: "Man teilt durch den ganzen Bruch, nicht nur durch den Nenner. Prüfe das an deinen Ergebnissen.", next: "Frage dich bei einer Zeile: Wie oft passt der Bruch in die Zahl?" },
        { text: `Das Ergebnis ist größer als ${fmt(n0)}, weil man die Zahl mit dem Nenner addiert.`, message: "Es wird nicht addiert. Prüfe an einer Zeile, wie das Ergebnis entsteht.", next: "Zähle nach, wie viele Stücke in ein Ganzes passen, und rechne damit weiter." },
      ])
      : fairChoice(rng, [
        `Wird der Zähler größer, passt der Bruch seltener hinein, also sinkt das Ergebnis.`,
        `Ein größeres Stück passt weniger oft in ${fmt(n0)}, deshalb wird das Ergebnis kleiner.`,
      ], [
        { text: `Wird der Zähler größer, passt der Bruch öfter hinein, also steigt das Ergebnis.`, message: "Ein größerer Zähler macht das Stück größer. Passt ein größeres Stück öfter oder seltener in dieselbe Zahl?", next: "Vergleiche die Ergebnisse der ersten beiden Zeilen. Wurden sie größer oder kleiner?" },
        { text: `Das Ergebnis bleibt gleich, weil nur der Nenner die Stückgröße bestimmt.`, message: "Auch der Zähler bestimmt, wie groß das Stück ist. Vergleiche die Ergebnisse im Päckchen.", next: "Lies die Ergebnisse in deinem Päckchen noch einmal von oben nach unten." },
        { text: `Wird der Zähler größer, wächst das Ergebnis im selben Maß mit.`, message: "Schau auf die Zahlen im Päckchen. Wachsen sie, wenn der Zähler wächst?", next: "Prüfe an zwei Zeilen, ob das Ergebnis größer oder kleiner wird." },
        { text: `Das Ergebnis wird immer um denselben Betrag größer.`, message: "Rechne zwei Zeilen nach. Ist der Abstand zwischen den Ergebnissen gleich geblieben, und werden sie größer?", next: "Bestimme die Unterschiede der ersten drei Ergebnisse." },
      ]);
  const ruleQ = level === 1 ? "Du rechnest immer eine Zahl mal einen Stammbruch. Welche Regel stimmt?"
    : level === 2 ? "Du teilst immer durch einen Bruch, der kleiner als 1 ist. Welche Regel stimmt?"
      : "Der Zähler des Teilers wächst von Zeile zu Zeile. Welche Regel stimmt?";

  return withNext({
    intro: [text(intro)],
    steps: [
      { ...step(instruction, [pack], hint, explain), hintRetry },
      step2,
      step(ruleQ, [regel],
        "Schau auf die Ergebnisse im Päckchen und vergleiche sie mit der Zahl in der ersten Spalte.",
        level === 1 ? "Ein Stammbruch ist ein Teil vom Ganzen, mit ihm malzunehmen heißt einen Teil nehmen.; Das Ergebnis wird kleiner." : level === 2 ? "In ein Ganzes passt ein Bruchteil mehrmals hinein.; Das Ergebnis wird größer." : "Ein größerer Zähler macht das Stück größer.; Es passt seltener hinein, das Ergebnis wird kleiner."),
    ],
  }, "Überlege, wie oft der Bruch in die Zahl passt, und rechne die Zeile noch einmal.", "Vergleiche deine Ergebnisse mit der Zahl in der ersten Spalte.");
}

// ===========================================================================
// knobel-kommaverschiebung

function kommaverschiebung(level: Level, rng: Rng): Draft {
  const nonTen = (lo: number, hi: number) => retry(() => { const v = randInt(rng, lo, hi); return v % 10 === 0 ? null : v; });
  const a = nonTen(level === 1 ? 12 : 13, level === 1 ? 48 : 69);
  const b = retry(() => { const v = nonTen(12, level === 1 ? 29 : 49); return v === a ? null : v; });
  const p = a * b;

  interface Item { left: string; answer: number; }
  const items: Item[] = [];
  const mult = (x: number, y: number) => items.push({ left: `${fmt(sh(a, x))} · ${fmt(sh(b, y))} = `, answer: sh(p, x + y) });
  const divi = (s: number, t: number) => items.push({ left: `${fmt(sh(p, s))} : ${fmt(sh(b, t))} = `, answer: sh(a, s - t) });

  if (level === 1) {
    const cand: [number, number][] = [[-1, 0], [0, -1], [1, 0], [0, 1]];
    for (const [x, y] of sample(rng, cand, 3)) mult(x, y);
  } else if (level === 2) {
    const cand: [number, number][] = [];
    for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if (x !== 0 && y !== 0 && Math.abs(x) + Math.abs(y) <= 3 && x + y !== 0) cand.push([x, y]);
    for (const [x, y] of sample(rng, cand, 4)) mult(x, y);
  } else {
    const mc: [number, number][] = [[-1, -1], [-1, 1], [-2, 0], [1, -2], [0, -1], [-2, 1], [1, 1]];
    for (const [x, y] of sample(rng, mc, 2)) mult(x, y);
    const dc: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 2], [-1, -2], [2, 1], [-2, -1], [-1, 1]];
    for (const [s, t] of sample(rng, dc.filter(([s, t]) => s !== t), 1)) divi(s, t);
    const eq: [number, number][] = [[1, 1], [2, 2], [-1, -1]];
    for (const [s, t] of sample(rng, eq, 1)) divi(s, t);
    for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
  }

  const gapOf = (answer: number): Inline => {
    const wide = Math.max(2, String(answer).replace(".", "").length);
    return num(answer, {
      width: Math.min(8, wide + 1), decimal: !Number.isInteger(answer),
      mistakes: [
        mk(sh(answer, 1), "Das Komma steht an der falschen Stelle. Zähle die Verschiebungen beider Zahlen.", "Zähle, um wie viele Stellen das Komma in jeder Zahl der Aufgabe gewandert ist."),
        mk(sh(answer, -1), "Das Komma steht an der falschen Stelle. Zähle die Verschiebungen beider Zahlen.", "Zähle, um wie viele Stellen das Komma in jeder Zahl der Aufgabe gewandert ist."),
        mk(sh(answer, 2), "Die Ziffern stimmen, das Komma steht aber an der falschen Stelle.", "Zähle die Stellen, um die sich jeder Faktor gegenüber der bekannten Aufgabe verschoben hat."),
        mk(sh(answer, -2), "Die Ziffern stimmen, das Komma steht aber an der falschen Stelle.", "Zähle die Stellen, um die sich jeder Faktor gegenüber der bekannten Aufgabe verschoben hat."),
      ],
    });
  };
  const contents = items.map((it) => text(it.left, gapOf(it.answer)));
  const given = level === 3 ? `${fmt(a)} · ${fmt(b)} = ${fmt(p)} und ${fmt(p)} : ${fmt(b)} = ${fmt(a)}` : `${fmt(a)} · ${fmt(b)} = ${fmt(p)}`;

  const rule = level < 3
    ? fairChoice(rng, [
      "Die Ziffern bleiben gleich, das Komma wandert um die Verschiebung beider Faktoren.",
      "Man rechnet nicht neu, denn das Komma wandert um beide Verschiebungen mit.",
    ], [
      { text: "Die Ziffern ändern sich, darum muss man jede Aufgabe neu ausrechnen.", message: `Vergleiche deine Ergebnisse mit ${fmt(p)}. Sind es dieselben Ziffern?`, next: `Schreibe ${fmt(p)} und ein Ergebnis untereinander und vergleiche die Ziffern.` },
      { text: "Das Komma wandert nur um die Stellen des größeren der beiden Faktoren, der andere ändert nichts.", message: "Probiere eine Aufgabe, in der sich beide Faktoren ändern. Reicht ein Faktor, um die Stelle des Kommas festzulegen?", next: "Nimm eine Aufgabe, in der beide Faktoren verschoben sind, und zähle beide Verschiebungen." },
      { text: "Das Komma wandert immer nach links, egal wie sich die Faktoren ändern.", message: "Wird ein Faktor größer, muss auch das Ergebnis größer werden. Prüfe das an einer deiner Aufgaben.", next: "Wird ein Faktor zehnmal so groß, wie verändert sich das Ergebnis?" },
      { text: "Das Komma wandert nur um die Stellen des kleineren der beiden Faktoren, der andere ändert nichts.", message: "Probiere eine Aufgabe, in der sich beide Faktoren ändern. Reicht ein Faktor, um die Stelle des Kommas festzulegen?", next: "Nimm eine Aufgabe, in der beide Faktoren verschoben sind, und zähle beide Verschiebungen." },
    ])
    : fairChoice(rng, [
      "Verschiebst du das Komma in beiden Zahlen gleich weit, bleibt der Quotient gleich.",
      "Wandert das Komma in Dividend und Divisor um dieselben Stellen, ändert sich das Ergebnis nicht.",
    ], [
      { text: "Verschiebst du das Komma in beiden Zahlen gleich weit, wandert es im Ergebnis auch.", message: "Probiere es mit 6 : 3 = 2 und 60 : 30. Ändert sich das Ergebnis?", next: "Rechne 6 : 3 und 60 : 30 und vergleiche die Ergebnisse." },
      { text: "Beim Teilen darf man das Komma nicht verschieben, nur beim Malnehmen.", message: "Du hast in der Aufgabe oben das Komma beim Teilen verschoben. Hat das funktioniert?", next: "Sieh dir deine Divisionsaufgaben oben an: Welche Zahlen hast du verschoben?" },
      { text: "Verschiebst du das Komma nur im Divisor nach rechts, wandert es im Ergebnis ebenfalls nach rechts.", message: "Wird der Divisor größer, wird das Ergebnis kleiner. Prüfe das an einem Beispiel wie 12 : 2 und 12 : 20.", next: "Rechne 12 : 2 und 12 : 20 und vergleiche die Ergebnisse." },
      { text: "Beim Teilen wandert das Komma im Ergebnis immer genauso weit wie im Dividenden.", message: "Probiere es mit 6 : 3 = 2 und 60 : 30. Ändert sich dabei das Komma im Ergebnis?", next: "Rechne 6 : 3 und 60 : 30 und vergleiche die Ergebnisse." },
    ]);

  return withNext({
    intro: [text(`Du weißt schon: ${given}. Rechne die nächsten Aufgaben ohne neues Ausrechnen.`)],
    steps: [
      { ...step("Setze das Ergebnis ein. Nutze die Aufgabe aus dem Text.", contents,
        `Vergleiche die erste Aufgabe mit ${fmt(a)} · ${fmt(b)} = ${fmt(p)}. Welche Ziffern bleiben gleich?`,
        items.map((it) => `${it.left}${fmt(it.answer)}`).join(".; ") + ".; Die Ziffern bleiben gleich, nur das Komma wandert."),
        hintRetry: `Nimm die erste Aufgabe. Um wie viele Stellen ist das Komma gegenüber ${fmt(a)} gewandert? Und gegenüber ${fmt(b)}?` },
      step(level < 3 ? "Welche Regel erklärt, wo das Komma im Ergebnis steht?" : "Welche Regel gilt beim Teilen?", [rule],
        "Schau auf deine Aufgaben. Welche Aussage passt zu allen?",
        level < 3 ? "Die Ziffern des Ergebnisses ändern sich nicht.; Das Komma wandert insgesamt um die Stellen beider Faktoren." : "Beim Teilen heben sich gleiche Verschiebungen auf.; Der Quotient bleibt gleich."),
    ],
  }, "Zähle die Verschiebungen beider Zahlen und rechne die Ziffern der bekannten Aufgabe mit.", "Prüfe die Aussage an einer deiner Aufgaben.");
}

// ===========================================================================
// knobel-groesste-summe: ■ · ■ + ■ · ■ mit vier Brüchen

const POOL_UNIT: [number, number][] = [[1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 8]];
const POOL_MIX: [number, number][] = [[1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [2, 3], [3, 4], [2, 5], [3, 8], [5, 6], [3, 5]];
const POOL_BIG: [number, number][] = [[3, 2], [4, 3], [5, 4], [5, 3], [7, 4], [5, 2], [2, 3], [3, 4], [1, 2]];

function groessteSumme(level: Level, rng: Rng): Draft {
  const pool = level === 1 ? POOL_UNIT : level === 2 ? POOL_MIX : POOL_BIG;
  const four = retry(() => {
    const f = sample(rng, pool, 4).map(([n, d]) => Q(n, d));
    if (new Set(f.map((q) => val(q))).size < 4) return null;
    const pairings = pairingsOf(f);
    const sums = pairings.map((p) => p.sum);
    // drei verschiedene Summen, keine ganze Zahl, größte und kleinste eindeutig
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (cmp(sums[i], sums[j]) === 0) return null;
    if (sums.some((s) => isInt(s))) return null;
    if (level === 3 && sums.some((s) => s.d > 60)) return null;
    if (level === 1 && sums.some((s) => s.d > 120)) return null;
    if (level === 2 && sums.some((s) => s.d > 200)) return null;
    return f;
  });
  const pairings = pairingsOf(four);
  const order = pairings.map((p, i) => ({ p, i })).sort((x, y) => cmp(x.p.sum, y.p.sum));
  const largest = order[2].i;
  const smallest = order[0].i;
  const askLargest = level === 1 ? true : level === 2 ? rng() < 0.5 : true;
  const t = (q: QT) => qs(q, "frac");
  const exprText = (p: Pairing) => `${t(p.a)} · ${t(p.b)} + ${t(p.c)} · ${t(p.d)}`;
  const exprInline = (p: Pairing): Inline[] => [fi(p.a), " · ", fi(p.b), " + ", fi(p.c), " · ", fi(p.d), " = "];

  const mkRow = (p: Pairing) => text(exprInline(p), gq(p.sum, "frac", [
    qm(Q(mul(p.a, p.b).n + mul(p.c, p.d).n, mul(p.a, p.b).d + mul(p.c, p.d).d), "Brüche addiert man nicht, indem man Zähler und Nenner einzeln addiert. Mache die Nenner gleich."),
  ]));
  const sumsStep = step("Berechne die drei Summen. Jede Summe gehört zu einer Paarung der vier Brüche.",
    pairings.map(mkRow),
    "Rechne zuerst jedes Produkt aus: Zähler mal Zähler, Nenner mal Nenner. Addiere dann je zwei Produkte.",
    pairings.map((p) => `${exprText(p)} = ${t(mul(p.a, p.b))} + ${t(mul(p.c, p.d))} = ${t(p.sum)}`).join(".; ") + ".");
  (sumsStep as { hintRetry?: string }).hintRetry = `Das erste Produkt ist ${t(pairings[0].a)} · ${t(pairings[0].b)}. Rechne es aus, bevor du addierst.`;

  const pickStep = (largestAsked: boolean) => {
    const target = largestAsked ? largest : smallest;
    const options = pairings.map((p) => exprText(p));
    const right = options[target];
    return choiceM(rng, right, options.filter((_, i) => i !== target),
      () => `Diese Summe ist nicht ${largestAsked ? "die größte" : "die kleinste"}. Vergleiche die drei Summen aus dem ersten Schritt.`, 3);
  };

  const steps = [sumsStep];
  if (level === 3) {
    steps.push(step("Welche Zuordnung gibt die größte Summe?", [pickStep(true)], "Bringe die drei Summen auf einen gemeinsamen Nenner. Wie ordnen sie sich?", `Die größte Summe ist ${t(pairings[largest].sum)}.; Sie gehört zu ${exprText(pairings[largest])}.`));
    steps.push(step("Welche Zuordnung gibt die kleinste Summe?", [pickStep(false)], "Bringe die drei Summen auf einen gemeinsamen Nenner. Wie ordnen sie sich?", `Die kleinste Summe ist ${t(pairings[smallest].sum)}.; Sie gehört zu ${exprText(pairings[smallest])}.`));
  } else {
    steps.push(step(askLargest ? "Welche Zuordnung gibt die größte Summe?" : "Welche Zuordnung gibt die kleinste Summe?", [pickStep(askLargest)],
      "Vergleiche die drei Summen aus dem ersten Schritt. Gleiche Nenner machen das Vergleichen leichter.",
      askLargest ? `Die größte Summe ist ${t(pairings[largest].sum)}.; Sie gehört zu ${exprText(pairings[largest])}.` : `Die kleinste Summe ist ${t(pairings[smallest].sum)}.; Sie gehört zu ${exprText(pairings[smallest])}.`));
  }

  // Regel
  const ruleMax = level === 3 || askLargest;
  const same = { text: "Die Summen sind bei jeder Paarung gleich, es kommt nicht auf die Paarung an.", message: "Schau auf deine drei Summen. Sind sie wirklich alle gleich?", next: "Lies die drei Summen aus dem ersten Schritt noch einmal nebeneinander." };
  const firstProd = { text: "Der größte Bruch steht immer im ersten Produkt, egal mit welchem Partner.", message: "Es kommt nicht darauf an, in welchem Produkt der größte Bruch steht, sondern mit wem er malgenommen wird.", next: "Sieh nach, welcher Bruch in der größten Summe mit dem größten Bruch zusammensteht." };
  const rule = ruleMax
    ? fairChoice(rng, [
      "Die beiden größten Brüche stehen zusammen in einem Produkt.",
      "Große Brüche malnimmt man mit großen, kleine mit kleinen.",
    ], [
      { text: "Der größte Bruch steht mit dem kleinsten in einem Produkt.", message: "Prüfe das an deinen Summen: Ist die Paarung groß mit klein die größte Summe?", next: "Suche in deinen drei Summen die größte und schreibe ihre beiden Produkte auf." },
      same, firstProd,
      { text: "Der kleinste Bruch steht mit dem zweitgrößten in einem Produkt.", message: "Prüfe das an deinen Summen: Gehört diese Paarung zur größten Summe?", next: "Suche in deinen drei Summen die größte und schreibe ihre beiden Produkte auf." },
    ])
    : fairChoice(rng, [
      "Der größte Bruch steht mit dem kleinsten, die beiden anderen zusammen.",
      "Große Brüche malnimmt man mit kleinen, nicht mit anderen großen.",
    ], [
      { text: "Die beiden größten Brüche stehen zusammen in einem Produkt.", message: "Prüfe das an deinen Summen: Ist diese Paarung die kleinste Summe?", next: "Suche in deinen drei Summen die kleinste und schreibe ihre beiden Produkte auf." },
      same, firstProd,
      { text: "Der kleinste Bruch steht mit dem zweitkleinsten in einem Produkt.", message: "Prüfe das an deinen Summen: Gehört diese Paarung zur kleinsten Summe?", next: "Suche in deinen drei Summen die kleinste und schreibe ihre beiden Produkte auf." },
    ]);
  steps.push(step(ruleMax ? "Welche Regel hast du entdeckt, damit die Summe möglichst groß wird?" : "Welche Regel hast du entdeckt, damit die Summe möglichst klein wird?", [rule],
    "Schau auf die Paarung mit der größten und der kleinsten Summe. Welche Brüche stehen jeweils zusammen?",
    ruleMax ? "Große Brüche mit großen malnehmen, kleine mit kleinen.; So wird die Summe am größten." : "Große Brüche mit kleinen malnehmen.; So wird die Summe am kleinsten."));

  return withNext({
    intro: [text("Vier Brüche sollen in die vier Kästchen von ■ · ■ + ■ · ■ gesetzt werden. Es gibt drei Paarungen. Eine Paarung legt fest, welche zwei Brüche in einem Produkt stehen.")],
    steps,
  }, "Rechne zuerst beide Produkte aus und addiere sie dann mit gemeinsamem Nenner.", "Vergleiche die drei Summen aus dem ersten Schritt.");
}

interface Pairing { a: QT; b: QT; c: QT; d: QT; sum: QT }
function pairingsOf(f: QT[]): Pairing[] {
  const [w, x, y, z] = f;
  const mk2 = (a: QT, b: QT, c: QT, d: QT): Pairing => ({ a, b, c, d, sum: add(mul(a, b), mul(c, d)) });
  return [mk2(w, x, y, z), mk2(w, y, x, z), mk2(w, z, x, y)];
}

// ===========================================================================
// knobel-kuchen: Anteile vom Rest

const NUMW = ["", "ein", "zwei", "drei", "vier", "fünf"];
/** „die Hälfte“, „ein Drittel“, „zwei Fünftel“ */
function share(q: QT): Inline[] {
  if (q.n === 1 && q.d === 2) return ["die Hälfte"];
  if (q.n <= 5 && NAME_K[q.d]) return [`${NUMW[q.n]} ${NAME_K[q.d]}`];
  return [fi(q)];
}

const F_FIRST1: [number, number][] = [[1, 4], [1, 3], [1, 5], [1, 2], [1, 6]];
const F_NEXT1: [number, number][] = [[1, 2], [1, 3], [1, 4]];
const F_FIRST2: [number, number][] = [[1, 5], [1, 4], [1, 3], [2, 5], [1, 2], [3, 5], [2, 3]];
const F_NEXT2: [number, number][] = [[1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [2, 5]];
const F_ALL3: [number, number][] = [[1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [3, 4], [2, 5]];

function kuchen(level: Level, rng: Rng): Draft {
  const count = level === 3 ? 3 : 2;
  const names = sample(rng, ["Anna", "Ben", "Clara", "Dina", "Emil", "Finn", "Greta", "Hannes"], count);
  // Wer am meisten isst, soll gleichmäßig verteilt sein (bei zwei Kindern gelegentlich „gleich viel“)
  const want = count === 2 ? pick(rng, [0, 0, 1, 1, 2]) : pick(rng, [0, 1, 2]);
  let tries = 0;
  const fr = retry(() => {
    tries++;
    const list = Array.from({ length: count }, (_, i) => {
      const poolFor = level === 1 ? (i === 0 ? F_FIRST1 : F_NEXT1) : level === 2 ? (i === 0 ? F_FIRST2 : F_NEXT2) : F_ALL3;
      const [n, d] = pick(rng, poolFor);
      return Q(n, d);
    });
    // Anteile vom Ganzen
    let rest = Q(1);
    const parts: QT[] = [];
    for (const f of list) { const part = mul(f, rest); parts.push(part); rest = sub(rest, part); }
    if (rest.n <= 0) return null;
    if (isInt(rest) || rest.d > 120) return null;
    // keine zwei gleich großen Anteile (macht die Frage „wer hat mehr?“ eindeutig)
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) if (cmp(parts[i], parts[j]) === 0 && level === 3) return null;
    if (tries < 400) {
      if (count === 2) {
        const c = cmp(parts[0], parts[1]);
        if ((c > 0 ? 0 : c < 0 ? 1 : 2) !== want) return null;
      } else {
        const best = parts.reduce((bi, q, i) => (cmp(q, parts[bi]) > 0 ? i : bi), 0);
        if (best !== want) return null;
      }
    }
    return { list, parts, rest };
  });
  const { list, parts, rest } = fr;
  const afterFirst = sub(Q(1), parts[0]);
  const intro: Inline[] = [`${names[0]} isst `, ...share(list[0]), " vom ganzen Kuchen."];
  for (let i = 1; i < count; i++) intro.push(` Danach isst ${names[i]} `, ...share(list[i]), " vom Rest.");
  const frac = (q: QT, extra: ReturnType<typeof qm>[] = []) => gq(q, "frac", extra);

  const steps = [] as ReturnType<typeof step>[];
  steps.push(step(`Wie viel vom ganzen Kuchen ist nach ${names[0]} noch da?`,
    [text("Es ist noch ", frac(afterFirst, [qm(list[0], `${names[0]} hat diesen Anteil gegessen. Gefragt ist der Rest.`)]), " vom Kuchen da.")],
    `Das Ganze ist 1. Schreibe es als Bruch mit dem Nenner ${list[0].d}. Wie viele Teile bleiben nach ${names[0]}?`,
    `Das Ganze ist 1.; 1 − ${qs(list[0], "frac")} = ${qs(afterFirst, "frac")}.`));
  steps.push(step(count === 2 ? `Wie viel vom ganzen Kuchen isst ${names[1]}?` : "Wie viel vom ganzen Kuchen essen die anderen?",
    list.slice(1).map((f, k) => {
      const i = k + 1;
      const before = i === 1 ? afterFirst : sub(afterFirst, parts[1]);
      return text(`${names[i]} isst `, frac(parts[i], [
        qm(f, `${names[i]} isst ${qs(f, "frac")} vom Rest, nicht vom ganzen Kuchen.`),
        qm(before, "Das ist der Rest vor dem Essen, nicht der Teil, der gegessen wird."),
      ]), " vom ganzen Kuchen."); }),
    `${names[1]} isst ${qs(list[1], "frac")} vom Rest. Wie groß ist der Rest, und wie viel ist ${qs(list[1], "frac")} davon?`,
    list.slice(1).map((f, k) => `${names[k + 1]} isst ${qs(f, "frac")} von ${qs(k === 0 ? afterFirst : sub(afterFirst, parts[1]), "frac")} = ${qs(parts[k + 1], "frac")}`).join(".; ") + "."));

  // Rest und Vergleich
  const stepContent: Content[] = [text("Am Ende bleibt ", frac(rest, count === 2 ? [qm(sub(afterFirst, list[1]), `Du hast ${qs(list[1], "frac")} vom ganzen Kuchen abgezogen. ${names[1]} isst aber nur einen Teil vom Rest.`)].filter((m) => m.q.n > 0) : []), " vom Kuchen übrig.")];
  let who: string;
  if (count === 2) {
    const c = cmp(parts[0], parts[1]);
    const opts = [`${names[0]} hat mehr gegessen als ${names[1]}.`, `${names[1]} hat mehr gegessen als ${names[0]}.`, "Beide haben gleich viel gegessen."];
    const idx = c > 0 ? 0 : c < 0 ? 1 : 2;
    stepContent.push(text("Wer hat mehr gegessen? ", { gap: "select", options: opts, answer: idx, mistakes: opts.flatMap((_, i) => i === idx ? [] : [{ option: i, message: "Vergleiche die beiden Anteile vom ganzen Kuchen aus dem zweiten Schritt." }]) }));
    who = opts[idx];
  } else {
    const best = parts.reduce((bi, p, i) => (cmp(p, parts[bi]) > 0 ? i : bi), 0);
    stepContent.push(text("Wer hat am meisten gegessen? ", { gap: "select", options: names, answer: best, mistakes: names.flatMap((_, i) => i === best ? [] : [{ option: i, message: "Vergleiche alle drei Anteile vom ganzen Kuchen. Gleiche Nenner helfen." }]) }));
    who = `${names[best]} hat am meisten gegessen.`;
  }
  const lastStep = step(count === 2 ? "Wie viel bleibt übrig, und wer hat mehr gegessen?" : "Wie viel bleibt übrig, und wer hat am meisten gegessen?", stepContent,
    "Der Rest ist das Ganze minus alles, was gegessen wurde, jeweils als Anteil vom ganzen Kuchen.",
    `Gegessen wurde ${parts.map((p) => qs(p, "frac")).join(" + ")}.; Übrig bleibt ${qs(rest, "frac")}.; ${who}`);
  steps.push({ ...lastStep, keyInstruction: "Wie viel bleibt übrig, und wer hat mehr gegessen?" });

  return withNext({ intro: [{ t: "text", parts: intro }], steps }, "Rechne zuerst aus, wie viel vom ganzen Kuchen nach dem ersten Kind noch da ist, und nimm davon den genannten Anteil.", "Schreibe die Anteile vom ganzen Kuchen mit gleichem Nenner untereinander und vergleiche sie.");
}

// ===========================================================================
// knobel-plaetzchen: rückwärts rechnen

const TAKE: [number, number][] = [[1, 2], [1, 3], [1, 4], [1, 5]];
const TAKE3: [number, number][] = [[1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [3, 4]];
const ITEMS = ["Plätzchen", "Kekse", "Murmeln", "Gummibärchen", "Nüsse"];
const ORD = ["erste", "zweite", "dritte", "vierte"];

function plaetzchen(level: Level, rng: Rng): Draft {
  const n = level === 1 ? 2 : level === 2 ? 3 : pick(rng, [3, 4]);
  const item = pick(rng, ITEMS);
  const found = retry(() => {
    let fractions: QT[];
    if (level === 3) {
      fractions = Array.from({ length: n }, () => { const [a, b] = pick(rng, TAKE3); return Q(a, b); });
      if (new Set(fractions.map((f) => f.d + "/" + f.n)).size < 2) return null;
    } else {
      const pool = level === 2 ? TAKE.slice(0, 3) : TAKE;
      fractions = Array.from({ length: n }, () => { const [a, b] = pick(rng, pool); return Q(a, b); });
    }
    const remain = fractions.reduce((acc, f) => mul(acc, sub(Q(1), f)), Q(1));
    const R = randInt(rng, 2, level === 3 ? 12 : 9);
    const S = R / (remain.n / remain.d);
    if (!Number.isInteger(S) || S > (level === 3 ? 240 : 130) || S < R + n) return null;
    const before: number[] = [S];
    const takes: number[] = [];
    for (const f of fractions) {
      const cur = before[before.length - 1];
      const tk = (cur * f.n) / f.d;
      if (!Number.isInteger(tk) || tk < 1) return null;
      takes.push(tk);
      before.push(cur - tk);
    }
    if (before[n] !== R) return null;
    return { fractions, before, takes, R };
  });
  const { fractions, before, takes, R } = found;
  const take = (f: QT, i: number): Inline[] => [`Das ${ORD[i]} Kind nimmt `, ...share(f), " davon"];
  const sentences: Inline[] = [];
  const same = fractions.every((f) => f.n === fractions[0].n && f.d === fractions[0].d);
  const sameNote = "";
  void sameNote;
  if (same) sentences.push(`${["", "", "Zwei", "Drei", "Vier"][n]} Kinder nehmen nacheinander ${item} aus einer Dose. Jedes nimmt `, ...share(fractions[0]), ` von dem, was gerade in der Dose liegt. Am Ende bleiben ${R} ${item} übrig.`);
  else {
    sentences.push(`${["", "", "Zwei", "Drei", "Vier"][n]} Kinder nehmen nacheinander ${item} aus einer Dose. Jedes nimmt einen Teil von dem, was gerade in der Dose liegt. `);
    fractions.forEach((f, i) => { sentences.push(...take(f, i)); sentences.push(i < n - 1 ? ". " : ". "); });
    sentences.push(`Am Ende bleiben ${R} ${item} übrig.`);
  }
  
  const lines: Content[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const f = fractions[i];
    const mistakes = [{ v: before[i + 1] + (before[i + 1] * f.n) / f.d, m: `Der Bruchteil bezieht sich auf die Zahl vor dem Nehmen, nicht auf den Rest danach.` }];
    const label = i === 0 ? `Am Anfang lagen ` : `Bevor das ${ORD[i]} Kind etwas nahm, lagen `;
    const gap = intGap(before[i], mistakes, 4);
    const line = text(label, gap, ` ${item} in der Dose.`);
    // früherer Wortlaut („naschte“ passt nicht zu Murmeln), Fingerabdruck wie vorher
    if (i > 0) line.keyAs = [text(`Bevor das ${ORD[i]} Kind naschte, lagen `, gap, ` ${item} in der Dose.`)];
    lines.push(line);
  }
  const takeLines: Content[] = takes.map((tk, i) => text(`Das ${ORD[i]} Kind hat `, intGap(tk, [{ v: before[i + 1], m: "Das ist der Rest nach dem Nehmen, nicht die Zahl, die genommen wurde." }], 3), ` ${item} genommen.`));

  const last = n - 1;
  const hint1 = `Nach dem letzten Kind sind noch ${qs(sub(Q(1), fractions[last]), "frac")} von vorher übrig. Von welcher Zahl sind ${R} dieser Teil?`;
  const explainBack = fractions.map((f, i) => ({ f, i })).reverse().map(({ f, i }) => `Vor dem ${ORD[i]}n Kind lagen ${before[i]} ${item}, denn ${qs(sub(Q(1), f), "frac")} von ${before[i]} sind ${before[i + 1]}`);
  return withNext({
    intro: [{ t: "text", parts: sentences }],
    steps: [
      { ...step("Rechne rückwärts: Wie viele lagen jeweils vor dem Nehmen in der Dose?", lines,
        hint1, explainBack.join(".; ") + "."),
        hintRetry: `Die ${R} ${item} sind ${qs(sub(Q(1), fractions[last]), "frac")} der Menge davor. Wie viele ${item} sind das Ganze?` },
      step("Wie viele hat jedes Kind genommen?", takeLines,
        "Wie viele lagen vor dem Kind in der Dose, und wie viele danach? Der Unterschied ist die Zahl der genommenen.",
        takes.map((tk, i) => `Das ${ORD[i]} Kind nahm ${before[i]} − ${before[i + 1]} = ${tk}`).join(".; ") + "."),
    ],
  }, "Rechne vom Ende rückwärts: Der Rest ist ein Bruchteil der Menge davor. Wie groß ist dann das Ganze?", "Vergleiche die Zahlen vor und nach dem Nehmen.");
}

// ===========================================================================

export const k6Knobel4Blocks: BlockDef[] = [
  block("knobel-groesser-kleiner", ALL, groesserKleiner),
  block("knobel-kommaverschiebung", ALL, kommaverschiebung),
  block("knobel-groesste-summe", ALL, groessteSumme),
  block("knobel-kuchen", ALL, kuchen),
  block("knobel-plaetzchen", ALL, plaetzchen),
];

