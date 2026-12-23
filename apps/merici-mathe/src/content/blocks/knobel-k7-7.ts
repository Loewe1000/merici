// Klasse 7 · Kapitel 7 · Abschnitt „Knobeln und Spielen“: Knobelaufgaben zu Gleichungen.
// Siehe docs/plan-knobeln/KLASSE-7-8.md. Offene Antworten werden über Bedingungen geprüft (accept), Begründungen sind eine Auswahl
// mit eigener Rückmeldung je falscher Option. Gleichungen als Gleichungslücke (form "model").

import type { Content, Inline, SketchItem, Step } from "../types";
import {
  ALL, block, coin, fmt, mk, NAMES7, pick, randInt, retry, sample, selectM, sgap, shuffle, step, table, text,
  type BlockDef, type Draft, type Level, type Rng,
} from "./util-f7-knobel";

const par = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));
const sg = (v: number, extra: Parameters<typeof sgap>[1] = {}) => sgap(v, { width: 4, ...extra });
/** Term mit Vorzeichen: „3x + 4“, „3x − 4“ (Anzeige) */
const lin = (a: number, b: number): string => `${a === 1 ? "" : a === -1 ? "−" : fmt(a)}x${b === 0 ? "" : b > 0 ? ` + ${fmt(b)}` : ` − ${fmt(-b)}`}`;
/** Vermutung ohne Wertung: Jede Wahl zählt, die Prüfung folgt danach. */
const vote = (instruction: string, content: Content[], options: string[], answer: number, hint: string): Step =>
  step(instruction, [...content, { t: "choice", options, answer: [answer], free: true }], hint,
    "Das war deine Vermutung. In den nächsten Schritten prüfst du sie.");

// ===========================================================================
// knobel-gl-raetsel: Der Zaubertrick

/** Rechenschritt eines Tricks: n-fach der gedachten Zahl wird mit "selbst" abgezogen */
interface Op { kind: "mul" | "add" | "div" | "selbst"; n: number }
const opText = (o: Op) => (o.kind === "mul" ? `mal ${o.n}` : o.kind === "add" ? `plus ${o.n}` : o.kind === "div" ? `geteilt durch ${o.n}` : o.n === 1 ? "minus die gedachte Zahl" : `minus ${o.n} mal die gedachte Zahl`);
const opApply = (o: Op, v: number, x: number) => (o.kind === "mul" ? v * o.n : o.kind === "add" ? v + o.n : o.kind === "div" ? v / o.n : v - o.n * x);
const run = (ops: Op[], x: number) => ops.reduce((v, o) => opApply(o, v, x), x);
/** Term nach jedem Schritt als a·x + b (ganzzahlig) */
function terms(ops: Op[]): [number, number][] {
  let a = 1, b = 0;
  return ops.map((o) => {
    if (o.kind === "mul") { a *= o.n; b *= o.n; }
    else if (o.kind === "add") b += o.n;
    else if (o.kind === "div") { a /= o.n; b /= o.n; }
    else a -= o.n;
    return [a, b];
  });
}

/** Trick: mal m, plus m·r, geteilt durch g (g teilt m), dann die Vielfachen der Zahl abziehen. Ergebnis ist m·r : g. */
function trick(rng: Rng, level: Level): { ops: Op[]; result: number } {
  return retry(() => {
    const g = pick(rng, [2, 3, 4]);
    const k = level === 1 ? 1 : pick(rng, level === 2 ? [2, 3] : [2, 3, 4]); // Faktor vor x nach dem Teilen
    const q = randInt(rng, 2, level === 3 ? 12 : 8);
    const extra = level === 3 ? randInt(rng, 2, 9) : 0;
    const m = g * k;
    if (m > 12) return null;
    const ops: Op[] = [{ kind: "mul", n: m }, { kind: "add", n: g * q }, { kind: "div", n: g }];
    if (extra) ops.push({ kind: "add", n: extra });
    ops.push({ kind: "selbst", n: k });
    return { ops, result: q + extra };
  });
}

/** Term a·x + b als Text; ohne x bleibt nur die Zahl */
const termText = ([a, b]: [number, number]): string => (a === 0 ? fmt(b) : lin(a, b));

function raetsel(level: Level, rng: Rng): Draft {
  const { ops, result } = trick(rng, level);
  const name = pick(rng, NAMES7);
  const xs = sample(rng, level === 3 ? [-4, -2, 3, 5, 7, 11] : [3, 4, 5, 6, 7, 9, 11], 2);
  const intro = [text(`${name} zeigt einen Zaubertrick: Denk dir eine Zahl. Rechne ${ops.map(opText).join(", dann ")}.`)];
  const guess = vote("Zwei Kinder denken sich verschiedene Zahlen. Vermute: Was kommt heraus?", [],
    ["Bei beiden dasselbe.", "Bei der größeren Zahl mehr.", "Bei der kleineren Zahl mehr."], 0, "Rate einfach, gleich rechnest du nach.");
  const playStep: Step = {
    ...step("Probiere den Trick aus. Welches Ergebnis kommt am Ende heraus?",
      xs.map((x) => text(`Gedachte Zahl ${fmt(x)}: am Ende `, sg(run(ops, x), { width: 3 }))),
      "Rechne Schritt für Schritt. Das Ergebnis eines Schritts ist der Start des nächsten.",
      `Bei beiden Zahlen kommt ${fmt(result)} heraus.`),
    hintRetry: `Beginne mit ${fmt(xs[0])} und rechne „${opText(ops[0])}“.`,
  };
  const ts = terms(ops);
  const termGaps = ops.map((o, i) => text(`nach „${opText(o)}“: `, { gap: "term", answer: termText(ts[i]).replace(/−/g, "-"), vars: ["x"], width: 8 }));
  const why: Step = {
    ...step("Zaubern ist Mathe: Die gedachte Zahl heißt x. Schreibe den Term nach jedem Schritt auf.", termGaps,
      "Schreibe den Schritt an den Term davor. Was passiert bei mal und geteilt mit beiden Teilen?",
      `Die Terme lauten ${ts.map(termText).join(", ")}.; Am Ende ist das x weg, deshalb kommt immer ${fmt(result)} heraus.`),
    hintRetry: `Nach dem ersten Schritt steht ${lin(ts[0][0], 0)}. Fahre mit dem nächsten Schritt fort.`,
  };
  // eigener Trick: die fehlende Zahl finden
  const g = pick(rng, [2, 3, 4, 5]);
  const k = level === 1 ? 1 : pick(rng, [2, 3]);
  const target = retry(() => { const v = randInt(rng, 3, 9); return v !== result ? v : null; });
  const need = g * target;
  const own: Step = {
    ...step(`Jetzt du: Dein Trick soll immer ${fmt(target)} ergeben. Er heißt: mal ${g * k}, plus ☐, geteilt durch ${g}, ${opText({ kind: "selbst", n: k })}. Welche Zahl kommt in ☐?`,
      [text("☐ = ", sg(need, { width: 3, mistakes: [mk(target, "Diese Zahl wird noch geteilt. Was bleibt am Ende übrig?")] }))],
      "Schreibe deinen Trick als Term. Was bleibt nach dem Kürzen ohne x übrig?",
      `Nach dem Teilen steht ${k === 1 ? "x" : `${k}x`} + ☐ : ${g}.; Das x fällt weg, es bleibt ☐ : ${g} = ${fmt(target)}, also ☐ = ${fmt(need)}.`),
    hintRetry: `Nach „mal ${g * k}“ und „geteilt durch ${g}“ steht ${k === 1 ? "x" : `${k}x`} und noch ein Teil ohne x. Wie groß muss dieser Teil sein?`,
  };
  return { intro, steps: [guess, playStep, why, own] };
}

// ===========================================================================
// knobel-gl-loesungen: Keine, eine oder unendlich viele Lösungen

type Cnt = 0 | 1 | 2; // keine, genau eine, unendlich viele
const CNT_OPTIONS = ["keine Lösung", "genau eine Lösung", "unendlich viele Lösungen"];

function loesungen(level: Level, rng: Rng): Draft {
  if (level === 3) return loesungenSortieren(rng);
  const a = randInt(rng, 4, 8), b = randInt(rng, -8, 9);
  const steps: Step[] = [];
  const order = shuffle(rng, [0, 1, 2] as Cnt[]);
  const pm = (v: number) => (v >= 0 ? `+ ${fmt(v)}` : `− ${fmt(-v)}`);
  const xs = (n: number) => (n === 1 ? "x" : `${fmt(n)}x`);
  const nonzero = (lo: number, hi: number) => retry(() => { const v = randInt(rng, lo, hi); return v !== 0 ? v : null; });
  const textFor = (kind: Cnt): { instr: string; show: Content; hint: string; hintRetry: string; why: string } => {
    // rechts stehen die x immer auf zwei Stellen verteilt, die Seiten sind erst nach dem Zusammenfassen vergleichbar
    const w = randInt(rng, 2, a - 2), u = a - w;
    if (level === 1) {
      if (kind === 2) {
        // ax + e + ☐ = wx + d1 + ux + d2: die gesuchte Zahl steht nirgends fertig da
        const { e, d1, d2 } = retry(() => {
          const e = nonzero(-6, 6), d1 = nonzero(-6, 9), d2 = nonzero(-6, 9);
          const v = d1 + d2 - e;
          return v > 0 && v !== d1 && v !== d2 && v !== e ? { e, d1, d2 } : null;
        });
        const need = d1 + d2 - e;
        return {
          instr: "Setze eine Zahl ein, sodass die Gleichung unendlich viele Lösungen hat.",
          show: text(`${a}x ${pm(e)} + `, sgap(need, { width: 3 }), ` = ${xs(w)} ${pm(d1)} + ${xs(u)} ${pm(d2)}`),
          hint: "Fasse auf jeder Seite die x und die Zahlen ohne x zusammen. Wann sind beide Seiten genau gleich?",
          hintRetry: "Vergleiche zuerst die x auf beiden Seiten. Was müssen dann die Zahlen ohne x tun?",
          why: `Rechts steht zusammengefasst ${a}x ${pm(d1 + d2)}. Links steht ${a}x ${pm(e)} und die gesuchte Zahl. Mit ${need} sind beide Seiten gleich, jede Zahl für x ist eine Lösung.`,
        };
      }
      const d = retry(() => { const v = nonzero(-8, 9); return v !== b ? v : null; });
      const show = (gap: Inline): Content => text(`${lin(a, b)} = `, gap, `x ${pm(d)} + ${xs(w)}`);
      if (kind === 1) {
        return {
          instr: "Setze eine Zahl ein, sodass die Gleichung genau eine Lösung hat.",
          show: show(sgap(u + 1, { width: 3, accept: `x != ${u}`, acceptMessage: "Mit dieser Zahl fällt x auf beiden Seiten weg. Fasse rechts zusammen und wähle eine andere Zahl.", mistakes: [mk(u, "Fasse rechts zusammen: Dann steht auf beiden Seiten gleich viel x. Es bleibt keine Gleichung für x übrig.")] })),
          hint: "Fasse zuerst die x-Terme rechts zusammen. Wann bleibt auf beiden Seiten verschieden viel x?",
          hintRetry: "Zähle rechts die x zusammen. Wie viele x stehen links, und wann sind es rechts genauso viele?",
          why: `Rechts stehen (Zahl + ${w}) · x. Für jede Zahl außer ${u} ist das nicht ${a}x, also bleibt ein x übrig und es gibt genau eine Lösung.`,
        };
      }
      return {
        instr: "Setze eine Zahl ein, sodass die Gleichung keine Lösung hat.",
        show: show(sgap(u, { width: 3, mistakes: [mk(a, "Rechts kommen noch weitere x dazu. Wie viele x stehen dann rechts?")] })),
        hint: "Keine Lösung entsteht, wenn x auf beiden Seiten wegfällt und etwas Falsches stehen bleibt. Wann ist das hier so?",
        hintRetry: "Zähle rechts die x zusammen. Wie viele müssen es sein, damit das x wegfällt?",
        why: `Mit ${xs(u)} + ${xs(w)} = ${a}x fällt das x weg, und es bleibt ${fmt(b)} = ${fmt(d)}. Das stimmt nie, also gibt es keine Lösung.`,
      };
    }
    // Stufe 2: Klammer links, rechts x und Zahlen verteilt
    if (kind === 1) {
      const c2 = retry(() => { const v = randInt(rng, 2, 6); return v !== a ? v : null; });
      const target = randInt(rng, -4, 6);
      const eOne = retry(() => { const v = randInt(rng, -10, 14); return (v - (a - c2) * target) % a === 0 ? v : null; });
      const g = (eOne - (a - c2) * target) / a;
      return {
        instr: `Setze eine Zahl ein, sodass die Lösung der Gleichung x = ${fmt(target)} ist.`,
        show: text(`${fmt(a)} · (x + `, sgap(g, { width: 3 }), `) = ${fmt(c2)}x ${pm(eOne)}`),
        hint: `Setze x = ${fmt(target)} in beide Seiten ein. Welche Zahl muss in der Klammer stehen, damit beide Seiten gleich sind?`,
        hintRetry: `Rechne zuerst die rechte Seite für x = ${fmt(target)} aus. Links muss dasselbe herauskommen.`,
        why: `Setzt du x = ${fmt(target)} ein, steht rechts ${fmt(c2 * target + eOne)}. Links muss ${fmt(a)} · (${fmt(target)} + ${par(g)}) ebenfalls ${fmt(c2 * target + eOne)} ergeben.`,
      };
    }
    const m = randInt(rng, 2, 6);
    const r = retry(() => { const v = nonzero(-9, 9); return v !== a * m ? v : null; });
    const p = a * m - r;
    if (kind === 0) {
      return {
        instr: "Setze eine Zahl ein, sodass die Gleichung keine Lösung hat.",
        show: text(`${a} · (x + ${m}) = ${xs(u)} + `, sgap(p + 1, { width: 3, accept: `x != ${p}`, acceptMessage: "Mit dieser Zahl wären beide Seiten gleich. Dann hat die Gleichung unendlich viele Lösungen.", mistakes: [mk(p, "Mit dieser Zahl wären beide Seiten gleich. Dann hat die Gleichung unendlich viele Lösungen.")] }), ` + ${xs(w)} ${pm(r)}`),
        hint: "Löse die Klammer auf und fasse rechts zusammen. Wann stehen auf beiden Seiten verschiedene Zahlen ohne x?",
        hintRetry: "Die x sind auf beiden Seiten gleich viele. Vergleiche nur noch die Zahlen ohne x, rechts sind es zwei.",
        why: `Links steht ${a}x + ${a * m}. Rechts stehen ${a}x, die gesuchte Zahl und ${fmt(r)}. Nur mit ${fmt(p)} wären beide Seiten gleich, mit jeder anderen Zahl gibt es keine Lösung.`,
      };
    }
    return {
      instr: "Setze eine Zahl ein, sodass die Gleichung unendlich viele Lösungen hat.",
      show: text(`${a} · (x + `, sgap(m, { width: 3 }), `) = ${xs(u)} ${pm(p)} + ${xs(w)} ${pm(r)}`),
      hint: "Fasse rechts zusammen. Wann ergibt die Klammer links genau dasselbe?",
      hintRetry: "Jeder Teil in der Klammer wird mit dem Faktor davor multipliziert. Welche Zahl ohne x muss links entstehen?",
      why: `Rechts steht zusammengefasst ${a}x ${pm(a * m)}. Links ergibt sich mit ${m} dasselbe, denn ${a} · ${m} = ${a * m}. Jede Zahl für x ist eine Lösung.`,
    };
  };
  order.forEach((kind) => {
    const t = textFor(kind);
    steps.push({ ...step(t.instr, [t.show], t.hint, `${t.why}`), hintRetry: t.hintRetry });
  });
  return {
    intro: [text("Eine Gleichung kann keine Lösung, genau eine oder unendlich viele Lösungen haben. In drei Gleichungen fehlt jeweils eine Zahl.")],
    steps,
  };
}

function loesungenSortieren(rng: Rng): Draft {
  const kinds = shuffle(rng, [0, 1, 2, pick(rng, [0, 1, 2])] as Cnt[]).concat([pick(rng, [0, 1, 2]) as Cnt]);
  const make = (kind: Cnt): { text: string; hint: string } => {
    const a = randInt(rng, 2, 7), m = randInt(rng, 1, 5), b = randInt(rng, -7, 8);
    if (kind === 2) {
      const pos = randInt(rng, 1, 8);
      return pick(rng, [
        { text: `${a} · (x + ${m}) = ${a}x + ${a * m}`, hint: "Löse links die Klammer auf." },
        { text: `${a} · (x + ${m}) − x = ${lin(a - 1, a * m)}`, hint: "Löse die Klammer auf und fasse die x zusammen." },
        { text: `${a}x + ${pos} − x = ${a - 1 === 1 ? "x" : `${a - 1}x`} + ${pos}`, hint: "Fasse links die x zusammen." },
      ]);
    }
    if (kind === 0) {
      return pick(rng, [
        { text: `${lin(a, b)} = ${lin(a, b + randInt(rng, 1, 6))}`, hint: "Bringe die x-Terme auf eine Seite." },
        { text: `${a} · (x + ${m}) = ${a}x + ${a * m + randInt(rng, 1, 5)}`, hint: "Löse links die Klammer auf." },
        { text: `${a}x + ${m} = ${a}x − ${m}`, hint: "Bringe die x-Terme auf eine Seite." },
      ]);
    }
    const c = retry(() => { const v = randInt(rng, 1, 8); return v !== a ? v : null; });
    return pick(rng, [
      { text: `${lin(a, b)} = ${lin(c, randInt(rng, -6, 8))}`, hint: "Bringe die x-Terme auf eine Seite." },
      { text: `${a} · (x + ${m}) = ${lin(c, a * m + randInt(rng, 1, 5))}`, hint: "Löse links die Klammer auf." },
    ]);
  };
  const eqs = kinds.map((k) => ({ kind: k, ...make(k) }));
  const body: Inline[][][] = eqs.map((e) => [[e.text], [selectM(CNT_OPTIONS, e.kind, () => `${e.hint} Bleibt danach auf beiden Seiten gleich viel x, und stimmen dann die Zahlen überein oder nicht?`)]]);
  const grid: Content = { t: "table", head: [["Gleichung"], ["Sie hat …"]], rows: body };
  const a = randInt(rng, 2, 6), m = randInt(rng, 2, 6);
  const b = randInt(rng, 3, 7), k = randInt(rng, 2, 5);
  const n = retry(() => { const v = randInt(rng, 1, 9); return (b - 1) * v !== b * k ? v : null; });

  return {
    intro: [text("Entscheide bei jeder Gleichung, wie viele Lösungen sie hat. Dafür musst du sie nicht ganz lösen.")],
    steps: [
      { ...step("Wähle bei jeder Gleichung die richtige Anzahl an Lösungen.", [grid],
        "Fasse die x-Terme zusammen. Fällt das x weg? Wenn ja: Stimmt die übrig bleibende Aussage, oder ist sie falsch?",
        "Bleibt nach dem Zusammenfassen ein x übrig, gibt es genau eine Lösung. Fällt das x weg, entscheidet die übrig bleibende Aussage: stimmt sie immer, gibt es unendlich viele Lösungen, ist sie falsch, gibt es keine."),
        hintRetry: "Löse zuerst Klammern auf, wenn welche da sind. Bringe dann alle x-Terme auf eine Seite und vergleiche." },
      { ...step("Jetzt umgekehrt. In beide Gleichungen gehört eine Zahl in die Lücke. Beim zweiten Mal gibst du auch die Lösung an.",
        [text(`unendlich viele Lösungen: ${a} · (x + ${m}) = `, sgap(a, { width: 3 }), `x + ${a * m}`),
          text(`genau eine Lösung: ${a} · (x + ${m}) = `, sgap(a + 1, { width: 3, accept: `x != ${a}`, acceptMessage: "Mit dieser Zahl sind beide Seiten gleich.", mistakes: [mk(a, "Mit dieser Zahl sind beide Seiten gleich. Dann gibt es unendlich viele Lösungen.")] }), `x + ${a * m}`),
          text("Diese Lösung ist x = ", sgap(0, { width: 3 }))],
        "Löse links die Klammer auf. Vergleiche dann die Zahlen ohne x auf beiden Seiten.",
        `Links steht ${a}x + ${a * m}. Mit ${a} in der Lücke sind beide Seiten gleich.; Mit jeder anderen Zahl bleibt nach dem Abziehen von ${a * m} nur noch etwas mit x übrig, also ist immer x = 0.`),
        hintRetry: `Ziehe auf beiden Seiten ${a * m} ab. Welches x passt dann, wenn vor dem x verschiedene Zahlen stehen?` },
      { ...step("Fülle die Lücke so, dass die Gleichung keine Lösung hat.",
        [text(`${b} · (x + ${k}) − x = `, sgap(b - 1, { width: 3, mistakes: [mk(b, "Links wird noch ein x abgezogen. Wie viele x bleiben dort übrig?")] }), ` · (x + ${n})`)],
        "Vereinfache zuerst die linke Seite. Wann fällt das x auf beiden Seiten weg?",
        `Links steht ${lin(b - 1, b * k)}.; Mit ${b - 1} in der Lücke stehen rechts ${lin(b - 1, (b - 1) * n)}. Das x fällt weg, und ${b * k} = ${(b - 1) * n} ist falsch.`),
        hintRetry: "Auf beiden Seiten müssen gleich viele x stehen. Zähle links nach dem Ausmultiplizieren und Zusammenfassen." },
    ],
  };
}

// ===========================================================================
// knobel-gl-fehler: Der Fehlerdetektiv

function fehler(level: Level, rng: Rng): Draft {
  const bracket = level === 3;
  const nLines = bracket ? 4 : 3; // Zeilen nach der Aufgabe
  const at = randInt(rng, 0, nLines - 1); // Index der ersten fehlerhaften Zeile
  const { A, B, C, D, M, X } = retry(() => {
    const a = randInt(rng, 3, 9), c = randInt(rng, 1, a - 2);
    const x = level === 1 ? randInt(rng, 1, 9) : randInt(rng, -6, 8);
    if (x === 0) return null;
    const m = bracket ? randInt(rng, 2, 5) : 0;
    const b = bracket ? a * m : (level === 1 ? randInt(rng, 1, 9) : randInt(rng, -9, 9));
    if (!bracket && b === 0) return null;
    const d = (a - c) * x + b;
    if (Math.abs(d) > 45 || d === b) return null;
    const k = a - c;
    // die falsche Rechnung soll ohne Rest zu Ende gehen, damit alle Zeilen ganze Zahlen sind
    if (!bracket) {
      if (at === 0 && (d - b) % (a + c) !== 0) return null;
      if (at === 1 && (d + b) % k !== 0) return null;
    } else {
      if (at === 0 && (d - m) % k !== 0) return null;
      if (at === 1 && (d - a * m) % (a + c) !== 0) return null;
      if (at === 2 && (d + a * m) % k !== 0) return null;
    }
    return { A: a, B: b, C: c, D: d, M: m, X: x };
  });
  const K = A - C;
  const AM = A * M;
  const coef = (p: number) => (p === 1 ? "" : fmt(p));
  // Zeilen der Rechnung mit dem Fehler an der Stelle `at`
  const w = (i: number) => at === i; // an Stelle i wird falsch gerechnet
  type Row = { line: string; fix: { before: string; value: number; after: string; wrong: number; msg: string; why: string } };
  const rows: Row[] = [];
  if (!bracket) {
    const p = w(0) ? A + C : K;
    const r = w(1) ? D + B : D - B;
    const x = w(2) ? r * p : r / p;
    const x0 = w(0) ? (D - B) / p : w(1) ? r / K : (D - B) * K;
    void x0;
    rows.push({ line: `${lin(p, B)} = ${fmt(D)}`, fix: { before: "", value: K, after: `x${B >= 0 ? " + " : " − "}${fmt(Math.abs(B))} = ${fmt(D)}`, wrong: A + C, msg: `Auf beiden Seiten dasselbe zu tun heißt hier: ${coef(C)}x abziehen.`, why: `Auf der linken Seite wurde ${coef(C)}x nicht abgezogen, sondern addiert. Richtig ist ${A}x − ${coef(C)}x = ${coef(K)}x.` } });
    rows.push({ line: `${coef(p)}x = ${fmt(r)}`, fix: { before: `${coef(K)}x = `, value: D - B, after: "", wrong: D + B, msg: B >= 0 ? `Um ${fmt(B)} auf der linken Seite loszuwerden, musst du ${fmt(B)} auf beiden Seiten abziehen.` : `Um ${fmt(B)} auf der linken Seite loszuwerden, musst du ${fmt(-B)} auf beiden Seiten addieren.`, why: `Die Zahl ${fmt(B)} wurde nicht abgezogen, sondern addiert. Richtig ist ${fmt(D)} − ${par(B)} = ${fmt(D - B)}.` } });
    rows.push({ line: `x = ${fmt(x)}`, fix: { before: "x = ", value: X, after: "", wrong: (D - B) * K, msg: `Um ${coef(K)}x allein zu bekommen, teilst du beide Seiten durch ${fmt(K)}.`, why: `Durch den Vorfaktor ${fmt(K)} wurde nicht geteilt, sondern multipliziert. Richtig ist ${fmt(D - B)} : ${fmt(K)} = ${fmt(X)}.` } });
  } else {
    const q = w(0) ? M : AM;
    const p = w(1) ? A + C : K;
    const r = w(2) ? D + AM : D - q;
    const x = w(3) ? r * p : r / p;
    rows.push({ line: `${A}x + ${fmt(q)} = ${lin(C, D)}`, fix: { before: `${A}x + `, value: AM, after: ` = ${lin(C, D)}`, wrong: M, msg: "Jeder Summand in der Klammer wird mit dem Faktor vor der Klammer multipliziert.", why: `Beim Auflösen der Klammer wurde ${M} nicht mit ${A} multipliziert. Richtig ist ${A} · ${M} = ${fmt(AM)}.` } });
    rows.push({ line: `${lin(p, q)} = ${fmt(D)}`, fix: { before: "", value: K, after: `x + ${fmt(AM)} = ${fmt(D)}`, wrong: A + C, msg: `Auf beiden Seiten dasselbe zu tun heißt hier: ${coef(C)}x abziehen.`, why: `Auf der linken Seite wurde ${coef(C)}x nicht abgezogen, sondern addiert. Richtig ist ${A}x − ${coef(C)}x = ${coef(K)}x.` } });
    rows.push({ line: `${coef(p)}x = ${fmt(r)}`, fix: { before: `${coef(K)}x = `, value: D - AM, after: "", wrong: D + AM, msg: `Um ${fmt(AM)} auf der linken Seite loszuwerden, musst du ${fmt(AM)} auf beiden Seiten abziehen.`, why: `Die Zahl ${fmt(AM)} wurde nicht abgezogen, sondern addiert. Richtig ist ${fmt(D)} − ${fmt(AM)} = ${fmt(D - AM)}.` } });
    rows.push({ line: `x = ${fmt(x)}`, fix: { before: "x = ", value: X, after: "", wrong: (D - AM) * K, msg: `Um ${coef(K)}x allein zu bekommen, teilst du beide Seiten durch ${fmt(K)}.`, why: `Durch den Vorfaktor ${fmt(K)} wurde nicht geteilt, sondern multipliziert. Richtig ist ${fmt(D - AM)} : ${fmt(K)} = ${fmt(X)}.` } });
  }
  const start = bracket ? `${A}(x + ${M}) = ${lin(C, D)}` : `${lin(A, B)} = ${lin(C, D)}`;
  const grid: Content = table(null, [[["(0)"], [start]], ...rows.map((r, i) => [[`(${i + 1})`], [r.line]])]);
  const options = rows.map((_, i) => `Zeile (${i + 1})`);
  const whichChoice: Content = {
    t: "choice", options, answer: [at],
    mistakes: options.flatMap((_, i) => i === at ? [] : [{
      option: i,
      message: i < at
        ? `Prüfe Zeile (${i + 1}): Was wurde von Zeile (${i}) zu Zeile (${i + 1}) gemacht, und stimmt es? Rechne nach.`
        : `Zeile (${i + 1}) folgt aus der Zeile davor, rechne selbst nach. Suche die erste Zeile, die nicht zu ihrer Vorgängerin passt.`,
    }]),
  };
  const fix = rows[at].fix;
  const leaX = Number(rows[rows.length - 1].line.replace("x = ", "").replace("−", "-").replace(",", "."));
  const gap: Content = text(fix.before, sgap(fix.value, { width: 4, mistakes: [mk(fix.wrong, fix.msg)] }), fix.after);
  const subL = (x: number) => A * x + (bracket ? AM : B), subR = (x: number) => C * x + D;
  const probe: Step = {
    ...step(`Entlarve Lea zuerst: Setze ihre Lösung x = ${fmt(leaX)} in die erste Gleichung (0) ein.`,
      [text("linke Seite: ", sg(subL(leaX), { width: 4 })), text("rechte Seite: ", sg(subR(leaX), { width: 4 }))],
      "Setze die Zahl für jedes x ein. Rechne Klammern und Produkte zuerst.",
      `Links steht ${fmt(subL(leaX))}, rechts ${fmt(subR(leaX))}.; Die Seiten sind nicht gleich, also ist Leas Lösung falsch.`),
    hintRetry: "Rechne jede Seite für sich aus. Sind sie am Ende gleich?",
  };
  return {
    intro: [text("Lea löst eine Gleichung. In ihrer Rechnung steckt ein Fehler. Danach rechnet sie mit dem Fehler weiter."), grid],
    steps: [
      ...(Number.isFinite(leaX) && Math.abs(leaX - X) > 1e-9 ? [probe] : []),
      { ...step("In welcher Zeile steht der erste Fehler?", [whichChoice],
        "Vergleiche jede Zeile mit der davor. Welche Umformung wurde gemacht, und stimmt sie? Rechne die Zeile selbst nach.",
        `Der erste Fehler steht in Zeile (${at + 1}).`),
        hintRetry: "Prüfe die Zeilen der Reihe nach, von oben nach unten. Bei welcher Zeile passt die Rechnung nicht mehr zur Zeile davor?" },
      { ...step(`Schreibe Zeile (${at + 1}) richtig auf. Welche Zahl fehlt?`, [gap],
        `Was soll in Zeile (${at + 1}) mit der Zeile davor passieren? Rechne diesen Schritt noch einmal.`,
        fix.why),
        hintRetry: fix.msg },
      { ...step("Wie heißt die richtige Lösung?", [text("x = ", sgap(X, { width: 3 }))],
        "Rechne ab der richtigen Zeile weiter und prüfe deine Lösung in Zeile (0).",
        `Die richtige Lösung ist x = ${fmt(X)}. Mit ihr sind beide Seiten ${fmt(subL(X))}.`),
        hintRetry: "Setze deine Lösung für x in die erste Gleichung ein. Beide Seiten müssen gleich sein." },
    ],
  };
}

// ===========================================================================
// knobel-gl-alter: Das Altersrätsel

function alter(level: Level, rng: Rng): Draft {
  if (level === 3) return alterDoppelt(rng);
  const mode = level === 1 ? "later" : "earlier";
  const { t, f, g, y } = retry(() => {
    if (mode === "later") {
      const gg = pick(rng, [3, 4]), ff = pick(rng, [4, 5, 6, 7]);
      if (ff <= gg) return null;
      const yy = randInt(rng, 2, 12);
      const num = yy * (gg - 1), den = ff - gg;
      if (num % den !== 0) return null;
      const tt = num / den;
      if (tt < 4 || ff * tt > 55 || (ff - 1) * tt < 20) return null;
      return { t: tt, f: ff, g: gg, y: yy };
    }
    const ff = pick(rng, [3, 4]), gg = pick(rng, [4, 5, 6, 7]);
    if (gg <= ff) return null;
    const yy = randInt(rng, 2, 8);
    const num = yy * (gg - 1), den = gg - ff;
    if (num % den !== 0) return null;
    const tt = num / den;
    if (tt <= yy + 1 || ff * tt > 55 || ff * tt - yy < 20 || (ff - 1) * tt < 20) return null;
    return { t: tt, f: ff, g: gg, y: yy };
  });
  const m = f * t;
  const diff = m - t;
  const kid = pick(rng, ["Mira", "Ben", "Aylin", "Jonas", "Lina", "Emil"]);
  const parentWord = pick(rng, ["Mutter", "Vater"]);
  const isF = parentWord === "Mutter";
  const nomP = isF ? "Die Mutter" : "Der Vater", lowP = isF ? "die Mutter" : "der Vater", genP = isF ? "der Mutter" : "des Vaters", poss = isF ? "ihr" : "sein", pron = isF ? "sie" : "er";
  const eqShown = mode === "later" ? `${g}(x + ${y}) = ${f}x + ${y}` : `${g}(x − ${y}) = ${f}x − ${y}`;
  const story = mode === "later"
    ? `${nomP} ist heute ${f} Mal so alt wie ${poss} Kind ${kid}. In ${y} Jahren ist ${pron} nur noch ${g} Mal so alt.`
    : `${nomP} ist heute ${f} Mal so alt wie ${poss} Kind ${kid}. Vor ${y} Jahren war ${pron} ${g} Mal so alt.`;
  const sg2 = mode === "later" ? "+" : "−";
  const ascii = mode === "later" ? "+" : "-";
  const after = (v: number) => (mode === "later" ? v + y : v - y);
  const thenWord = mode === "later" ? `in ${y} Jahren` : `vor ${y} Jahren`;
  const guesses = [...new Set([t, t + y, y * g, t + 3, Math.max(2, t - 3), t + 6])].slice(0, 4).sort((p, q) => p - q);
  const steps: Step[] = [
    vote(`Schätze zuerst: Wie alt ist ${kid} heute?`, [], guesses.map((v) => `${v} Jahre`), guesses.indexOf(t), "Rate einfach, gleich rechnest du nach."),
    { ...step(`Stelle eine Gleichung auf. x ist das Alter von ${kid} heute.`,
      [text("Gleichung: ", { gap: "equation", answer: `${g}(x${ascii}${y}) = ${f}x${ascii}${y}`, vars: ["x"], form: "model", width: 16, mistakes: [
        { equation: `${f}x${ascii}${y} = x${ascii}${y}`, message: `${mode === "later" ? "Dann" : "Damals"} soll ein Alter ${g} Mal so groß wie das andere sein.` },
        { equation: `${g}x${ascii}${y} = ${f}x${ascii}${y}`, message: `Mal ${g} nehmen musst du das ganze Alter des Kindes, also x ${sg2} ${y}.` },
        { equation: `${g}(x${ascii}${y}) = ${f}x`, message: `Auch das Alter ${genP} ist ${thenWord} ein anderes.` },
      ] })],
      `Wie alt sind beide heute, und wie alt ${thenWord}? Schreibe alles mit x.`,
      `Heute sind sie x und ${f}x Jahre alt. ${mode === "later" ? "In" : "Vor"} ${y} Jahren sind es x ${sg2} ${y} und ${f}x ${sg2} ${y}.; Dann gilt ${eqShown}.`),
      hintRetry: `Mach dir eine Tabelle mit den Zeilen „heute“ und „${thenWord}“ und den Spalten für beide. Für beide vergeht gleich viel Zeit.` },
    { ...step(`Wie alt ist ${kid} heute?`, [text(`${kid} ist heute `, sgap(t, { width: 3, unit: "Jahre", mistakes: [mk(m, `Das ist das Alter ${genP}. Gefragt ist das Alter von ${kid}.`)] }))],
      "Löse deine Gleichung nach x. Löse zuerst die Klammer auf und sortiere die x-Terme auf eine Seite.",
      `Die Klammer ausmultipliziert gibt ${g}x ${sg2} ${g * y} = ${f}x ${sg2} ${y}.; Sortiert und geteilt ergibt das x = ${fmt(t)}. Probe: ${mode === "later" ? "Dann" : "Damals"} sind sie ${fmt(after(t))} und ${fmt(after(m))} Jahre alt.`),
      hintRetry: `Löse die Klammer auf: ${g} · (x ${sg2} ${y}) = ${g}x ${sg2} ${g} · ${y}. Bringe dann die x-Terme auf eine Seite.` },
    { ...step(`Aus ${mode === "later" ? `${f} Mal so alt wird ${g} Mal so alt` : `${g} Mal so alt wurde ${f} Mal so alt`}. Ändert sich auch der Altersunterschied? Berechne ihn.`,
      [text("heute: ", sgap(diff, { width: 3, unit: "Jahre" })), text(`${thenWord}: `, sgap(diff, { width: 3, unit: "Jahre" }))],
      "Ziehe für jeden Zeitpunkt das Alter des Kindes vom anderen Alter ab.",
      `Heute sind es ${m} − ${t} = ${diff} Jahre, ${thenWord} ${after(m)} − ${after(t)} = ${diff} Jahre.; Der Unterschied bleibt immer gleich, nur das Vielfache ändert sich.`),
      hintRetry: `Rechne zuerst aus, wie alt beide ${thenWord} ${mode === "later" ? "sind" : "waren"}.` },
    { ...step(`Ohne neue Gleichung: Irgendwann ist ${lowP} genau doppelt so alt wie ${kid}. Wie alt ist ${kid} dann?`,
      [text(`${kid} ist dann `, sgap(diff, { width: 3, unit: "Jahre", mistakes: [mk(2 * t, `Prüfe das: Auch ${lowP} wird in dieser Zeit älter. Ist ${pron} dann wirklich doppelt so alt?`), mk(2 * diff, `Das ist dann das Alter ${genP}.`)].filter((x) => x.value !== diff) }))],
      "Der Altersunterschied bleibt gleich. Wie groß ist er, verglichen mit dem Alter des Kindes, wenn ein Alter doppelt so groß ist?",
      `Doppelt so alt heißt: ${lowP.charAt(0).toUpperCase() + lowP.slice(1)} ist so alt wie ${kid} und noch einmal so viel.; Dieses „noch einmal so viel“ ist der Unterschied von ${diff} Jahren. Probe: ${2 * diff} = 2 · ${diff}.`),
      hintRetry: `Stell dir das Alter ${genP} als zwei gleich lange Streifen vor. Einer ist das Alter von ${kid}, was ist der andere?` },
  ];
  return { intro: [text(story)], steps };
}

/** Stufe 3: umgedreht und ohne Tabelle. Gegeben ist, wann nur noch das Doppelte gilt; gesucht sind beide Alter. */
function alterDoppelt(rng: Rng): Draft {
  const { t, f, g, z, u } = retry(() => {
    const f = pick(rng, [3, 4]), g = pick(rng, [5, 6, 7, 9, 10, 11]);
    const t = randInt(rng, 7, 18), u = ((g - f) * t) / (g - 1);
    if (!Number.isInteger(u) || u < 2 || u >= t || f * t > 55 || (f - 1) * t < 20) return null;
    return { t, f, g, z: (f - 2) * t, u };
  });
  const m = f * t;
  const kid = pick(rng, ["Mira", "Ben", "Aylin", "Jonas", "Lina", "Emil"]);
  const isF = coin(rng);
  const nomP = isF ? "Die Mutter" : "Der Vater", lowP = isF ? "die Mutter" : "der Vater", poss = isF ? "ihr" : "sein", pron = isF ? "sie" : "er";
  const steps: Step[] = [
    { ...step(`Stelle eine Gleichung auf. x ist das Alter von ${kid} heute.`,
      [text("Gleichung: ", { gap: "equation", answer: `${f}x+${z} = 2(x+${z})`, vars: ["x"], form: "model", width: 16, mistakes: [
        { equation: `${f}x+${z} = 2x+${z}`, message: `Das Doppelte gilt für das ganze spätere Alter von ${kid}, also für x + ${z}.` },
        { equation: `${f}x = 2(x+${z})`, message: `Auch ${lowP} wird in der Zeit ${z} Jahre älter.` },
      ] })],
      `Wie alt sind beide heute, und wie alt in ${z} Jahren? Schreibe beides mit x.`,
      `Heute sind sie x und ${f}x alt, in ${z} Jahren x + ${z} und ${f}x + ${z}.; Dann gilt ${f}x + ${z} = 2(x + ${z}).`),
      hintRetry: `Beide werden ${z} Jahre älter. Welches Alter muss mal 2 genommen werden?` },
    { ...step("Wie alt sind beide heute?", [
      text(`${kid} ist heute `, sgap(t, { width: 3, unit: "Jahre" })),
      text(`${nomP} ist heute `, sgap(m, { width: 3, unit: "Jahre" }))],
      "Löse deine Gleichung. Das Alter des Elternteils folgt dann aus der ersten Angabe.",
      `Aus ${f}x + ${z} = 2x + ${2 * z} folgt x = ${t}.; ${f} · ${t} = ${m}.`),
      hintRetry: "Löse zuerst die Klammer auf und bringe die x-Terme auf eine Seite." },
    { ...step(`Und früher? Vor wie vielen Jahren war ${lowP} ${g} Mal so alt wie ${poss} Kind?`,
      [text("vor ", sgap(u, { width: 3, unit: "Jahren", mistakes: [mk(t - u, `So alt war ${kid} damals. Gefragt ist, wie viele Jahre das her ist.`)] }))],
      "Nenne die Zahl der Jahre u. Was muss man dann von beiden Altern abziehen?",
      `Damals waren sie ${t} − u und ${m} − u alt.; ${m} − u = ${g}(${t} − u) ergibt u = ${u}. Probe: ${m - u} = ${g} · ${t - u}.`),
      hintRetry: `Vor u Jahren war ${kid} ${t} − u Jahre alt, und ${pron} ${m} − u. Welches davon muss mal ${g} genommen werden?` },
  ];
  return { intro: [text(`${nomP} ist heute ${f} Mal so alt wie ${poss} Kind ${kid}. In ${z} Jahren ist ${pron} nur noch doppelt so alt.`)], steps };
}

// ===========================================================================
// knobel-gl-waagen: Zwei Waagen, zwei Sorten

interface Item { sg: string; pl: string; ein: string; gen: string; mark: string }
const ITEMS: [Item, Item][] = [
  [{ sg: "Apfel", pl: "Äpfel", ein: "ein Apfel", gen: "eines Apfels", mark: "A" }, { sg: "Birne", pl: "Birnen", ein: "eine Birne", gen: "einer Birne", mark: "B" }],
  [{ sg: "Brötchen", pl: "Brötchen", ein: "ein Brötchen", gen: "eines Brötchens", mark: "R" }, { sg: "Brezel", pl: "Brezeln", ein: "eine Brezel", gen: "einer Brezel", mark: "Z" }],
  [{ sg: "Tomate", pl: "Tomaten", ein: "eine Tomate", gen: "einer Tomate", mark: "T" }, { sg: "Gurke", pl: "Gurken", ein: "eine Gurke", gen: "einer Gurke", mark: "G" }],
  [{ sg: "Orange", pl: "Orangen", ein: "eine Orange", gen: "einer Orange", mark: "O" }, { sg: "Banane", pl: "Bananen", ein: "eine Banane", gen: "einer Banane", mark: "N" }],
];

/** Balkenwaage(n) übereinander: links die Sorten (Kreis = erste, Quadrat = zweite), rechts das Gewichtsschild */
function scales(A: Item, B: Item, rows: { p: number; q: number; w: string }[]): Content {
  const items: SketchItem[] = rows.flatMap((r, i): SketchItem[] => {
    const y = (rows.length - 1 - i) * 4.2 + 0.4;
    const n = r.p + r.q;
    // Ab 6 Stück in zwei Reihen, damit nichts über die Schale hinausragt
    const perRow = n > 5 ? Math.ceil(n / 2) : n;
    const things: SketchItem[] = Array.from({ length: n }, (_, k): SketchItem[] => {
      const row = Math.floor(k / perRow), inRow = row === 0 ? perRow : n - perRow;
      const x = 3.4 + (k - row * perRow - (inRow - 1) / 2) * 1.05, cy = y + 2 + row;
      const first = k < r.p;
      return [
        first ? { k: "circle", center: [x, cy], r: 0.48, fill: "coral", color: "coral" } : { k: "rect", at: [x - 0.46, cy - 0.48], w: 0.92, h: 0.92, fill: true, color: "g1" },
        { k: "text", at: [x, cy], text: first ? A.mark : B.mark, bold: true },
      ];
    }).flat();
    return [
      { k: "line", from: [0.2, y + 1.4], to: [6.6, y + 1.4], thick: true },
      { k: "line", from: [3.4, y + 1.4], to: [3.4, y + 0.6] },
      { k: "line", from: [3.4, y + 0.6], to: [11, y + 0.6], thick: true },
      { k: "line", from: [11, y + 0.6], to: [11, y + 1.4] },
      { k: "line", from: [9.4, y + 1.4], to: [12.6, y + 1.4], thick: true },
      { k: "poly", points: [[7.2, y + 0.6], [6.6, y - 0.2], [7.8, y - 0.2]], fill: "muted" },
      { k: "rect", at: [9.6, y + 1.45], w: 2.8, h: 1.2, fill: "mark" },
      { k: "text", at: [11, y + 2.05], text: r.w, bold: true },
      ...things,
    ];
  });
  const alt = rows.map((r, i) => `Waage ${i + 1}: ${r.p} × ${A.sg} (${A.mark}) und ${r.q} × ${B.sg} (${B.mark}) wiegen ${r.w}.`).join(" ");
  return { t: "sketch", width: 12.8, height: rows.length * 4.2, items, alt };
}

function waagen(level: Level, rng: Rng): Draft {
  // Stufe 1: gleich viele von einer Sorte. Stufe 2: vertauschte Anzahlen. Stufe 3: erst vervielfachen.
  const sets: [number, number, number, number][] = level === 1
    ? [[3, 1, 1, 1], [1, 3, 1, 1], [4, 2, 1, 2], [2, 3, 2, 1], [3, 2, 1, 2]]
    : level === 2
      ? [[3, 1, 1, 3], [4, 1, 1, 4], [3, 2, 2, 3], [4, 2, 2, 4]]
      : [[2, 3, 3, 1], [3, 2, 1, 3], [2, 1, 3, 4], [4, 1, 1, 3], [3, 4, 2, 1]];
  const [p1, q1, p2, q2] = pick(rng, sets);
  const [A, B] = pick(rng, ITEMS);
  const { a, b } = retry(() => {
    const aa = randInt(rng, 2, 9) * 25 + 50, bb = randInt(rng, 2, 9) * 25 + 50;
    return aa !== bb ? { a: aa, b: bb } : null;
  });
  const P = p1 * a + q1 * b, Q = p2 * a + q2 * b;
  const cnt = (n: number, it: Item) => `${n} ${n === 1 ? it.sg : it.pl}`;
  const dat = (n: number, it: Item) => cnt(n, it).replace(/Äpfel$/, "Äpfeln");
  const pic = scales(A, B, [{ p: p1, q: q1, w: `${fmt(P)} g` }, { p: p2, q: q2, w: `${fmt(Q)} g` }]);
  const intro = [text(`Waage 1: ${cnt(p1, A)} und ${cnt(q1, B)} wiegen zusammen ${fmt(P)} g. Waage 2: ${cnt(p2, A)} und ${cnt(q2, B)} wiegen zusammen ${fmt(Q)} g. Alle ${A.pl} wiegen gleich viel, alle ${B.pl} auch.`), pic];
  // Lösungsidee je Stufe
  const idea = level === 1
    ? q1 === q2
      ? `Auf beiden Waagen liegen gleich viele ${B.pl}. Waage 1 hat ${p1 - p2} ${p1 - p2 === 1 ? A.sg : A.pl} mehr und wiegt ${fmt(P - Q)} g mehr.`
      : p1 === p2
        ? `Auf beiden Waagen liegen gleich viele ${A.pl}. Der Unterschied sind die ${B.pl}: ${fmt(Math.abs(P - Q))} g.`
        : `Nimm Waage 2 so oft, dass die ${B.pl} oder ${A.pl} gleich viele werden, und vergleiche dann.`
    : level === 2
      ? `Zusammen sind auf beiden Waagen ${p1 + p2} ${A.pl} und ${q1 + q2} ${B.pl}. Weil es gleich viele sind, kennst du das Gewicht von einem Paar.`
      : `Nimm eine Waage mehrfach, bis von einer Sorte auf beiden gleich viel liegt. Dann bleibt der Unterschied.`;
  const both: Step = {
    ...step(`Was wiegt ${A.ein}, und was wiegt ${B.ein}?`,
      [text(`${A.sg}: `, sgap(a, { width: 4, unit: "g" })), text(`${B.sg}: `, sgap(b, { width: 4, unit: "g" }))],
      level === 1 ? "Was liegt auf der einen Waage mehr als auf der anderen? Und wie viel Gramm mehr zeigt sie?"
        : level === 2 ? `Vergleiche die Anzahlen beider Waagen. Was passiert, wenn man alles auf eine Waage legt?`
          : "Was wäre, wenn eine Waage doppelt oder dreifach gefüllt wird? Kann dann eine Sorte gleich oft vorkommen?",
      `${idea}; Daraus folgt: ${A.ein} wiegt ${fmt(a)} g, ${B.ein} wiegt ${fmt(b)} g.; Probe auf Waage 1: ${p1} · ${fmt(a)} g + ${q1} · ${fmt(b)} g = ${fmt(P)} g.`),
    hintRetry: level === 3 ? "Ändere eine Waage so, dass beide gleich viele Früchte einer Sorte haben. Dann ziehe die eine Waage von der anderen ab."
      : "Vergleiche die beiden Waagen Stück für Stück. Was bleibt übrig, wenn du Gleiches wegnimmst?",
  };
  const mix: Step = (() => {
    const [mp, mq] = level === 1 ? [p1 + 1, q1 + 1] : level === 2 ? [2, 2] : [p1 + p2, q1 + q2];
    const W = mp * a + mq * b;
    return step(level === 3 ? `Ohne neu zu rechnen: Was zeigt eine Waage mit ${dat(mp, A)} und ${dat(mq, B)}?` : `Was zeigt eine dritte Waage mit ${dat(mp, A)} und ${dat(mq, B)}?`,
      [scales(A, B, [{ p: mp, q: mq, w: "? g" }]), text("Gewicht: ", sgap(W, { width: 4, unit: "g" }))],
      level === 3 ? "Vergleiche die Früchte dieser Waage mit denen der beiden ersten zusammen." : "Zähle die Gewichte der Sorten zusammen.",
      level === 3 ? `Diese Waage hat genau die Früchte beider ersten Waagen.; Sie zeigt ${fmt(P)} g + ${fmt(Q)} g = ${fmt(W)} g.` : `${mp} · ${fmt(a)} g + ${mq} · ${fmt(b)} g = ${fmt(W)} g.`);
  })();
  return { intro, steps: [both, mix] };
}

// ===========================================================================

export const k7Knobel7Blocks: BlockDef[] = [
  block("knobel-gl-raetsel", ALL, raetsel),
  block("knobel-gl-loesungen", ALL, loesungen),
  block("knobel-gl-fehler", ALL, fehler),
  block("knobel-gl-alter", ALL, alter),
  block("knobel-gl-waagen", ALL, waagen),
];

