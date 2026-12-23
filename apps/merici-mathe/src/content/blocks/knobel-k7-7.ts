// Klasse 7 · Kapitel 7 · Abschnitt „Knobeln und Spielen“: Knobelaufgaben zu Gleichungen.
// Siehe docs/plan-knobeln/KLASSE-7-8.md. Offene Antworten werden über Bedingungen geprüft (accept), Begründungen sind eine Auswahl
// mit eigener Rückmeldung je falscher Option. Gleichungen als Gleichungslücke (form "model").

import type { Content, Inline, Step } from "../types";
import {
  ALL, block, choiceBal, coin, fmt, mk, NAMES7, pick, randInt, retry, sample, selectM, sgap, shuffle, step, table, text,
  type BlockDef, type Draft, type Level, type Rng,
} from "./util-f7-knobel";

const par = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));
const sg = (v: number, extra: Parameters<typeof sgap>[1] = {}) => sgap(v, { width: 4, ...extra });
/** Term mit Vorzeichen: „3x + 4“, „3x − 4“ (Anzeige) */
const lin = (a: number, b: number): string => `${a === 1 ? "" : a === -1 ? "−" : fmt(a)}x${b === 0 ? "" : b > 0 ? ` + ${fmt(b)}` : ` − ${fmt(-b)}`}`;
/** dasselbe zum Tippen im Gleichungsfeld */
const typed = (a: number, b: number): string => `${a === 1 ? "" : a === -1 ? "-" : a}x${b === 0 ? "" : b > 0 ? `+${b}` : `${b}`}`;

// ===========================================================================
// knobel-gl-raetsel: Zahlenrätsel rückwärts

interface Op { kind: "mul" | "add" | "sub" | "div"; n: number }
const opText = (o: Op) => (o.kind === "mul" ? `mal ${o.n}` : o.kind === "add" ? `plus ${o.n}` : o.kind === "sub" ? `minus ${o.n}` : `geteilt durch ${o.n}`);
const opApply = (o: Op, v: number) => (o.kind === "mul" ? v * o.n : o.kind === "add" ? v + o.n : o.kind === "sub" ? v - o.n : v / o.n);
const undoText = (o: Op) => (o.kind === "mul" ? `geteilt durch ${o.n}` : o.kind === "add" ? `minus ${o.n}` : o.kind === "sub" ? `plus ${o.n}` : `mal ${o.n}`);

function raetsel(level: Level, rng: Rng): Draft {
  const count = level === 1 ? 2 : level === 2 ? 3 : 4;
  const { ops, start, values } = retry(() => {
    const list: Op[] = [];
    for (let i = 0; i < count; i++) {
      const kind = pick(rng, ["mul", "add", "sub", "div"] as const);
      const n = kind === "mul" ? randInt(rng, 2, 5) : kind === "div" ? randInt(rng, 2, 4) : randInt(rng, 2, 9);
      list.push({ kind, n });
    }
    // jede Rechenart höchstens zweimal, nicht plus und minus unmittelbar hintereinander
    if (list.some((o, i) => i && ((o.kind === "add" && list[i - 1].kind === "sub") || (o.kind === "sub" && list[i - 1].kind === "add")))) return null;
    if (!list.some((o) => o.kind === "mul" || o.kind === "div")) return null;
    const x = level === 3 ? randInt(rng, -6, 9) : randInt(rng, 2, 12);
    if (x === 0) return null;
    const vals = [x];
    let v = x;
    for (const o of list) {
      v = opApply(o, v);
      if (!Number.isInteger(v) || Math.abs(v) > 99) return null;
      vals.push(v);
    }
    if (vals[vals.length - 1] === x || vals.slice(1).includes(x)) return null;
    return { ops: list, start: x, values: vals };
  });
  const result = values[count];
  // Kontrollzahl: die nächstgrößere Zahl, bei der jedes Zwischenergebnis ganzzahlig bleibt
  let check = start + 1;
  const wholeChain = (x: number): boolean => { let v = x; return ops.every((o) => Number.isInteger((v = opApply(o, v)))); };
  while (check === 0 || !wholeChain(check)) check++;
  // Gleichung zum Text: Ausdruck wird Schritt für Schritt gebaut
  const build = (list: Op[] = ops): { show: string; typed: string } => {
    let shown = "x", tp = "x", atom = true;
    for (const o of list) {
      if (o.kind === "mul") { shown = atom ? `${o.n}x` : `${o.n} · (${shown})`; tp = atom ? `${o.n}x` : `${o.n}*(${tp})`; atom = false; }
      else if (o.kind === "add") { shown = `${shown} + ${o.n}`; tp = `${tp}+${o.n}`; atom = false; }
      else if (o.kind === "sub") { shown = `${shown} − ${o.n}`; tp = `${tp}-${o.n}`; atom = false; }
      else { shown = atom ? `x : ${o.n}` : `(${shown}) : ${o.n}`; tp = atom ? `x/${o.n}` : `(${tp})/${o.n}`; atom = false; }
    }
    return { show: shown, typed: tp };
  };
  const eq = build();
  const name = pick(rng, NAMES7);
  // Gleichungen zur Auswahl: richtige Reihenfolge gegen vertauschte Schritte und eine falsche Umkehrung
  const evalList = (list: Op[], x: number) => list.reduce((v, o) => opApply(o, v), x);
  const same = (a: Op[], b: Op[]) => [-3, 2, 5, 11].every((x) => Math.abs(evalList(a, x) - evalList(b, x)) < 1e-9);
  const variants: Op[][] = [];
  for (let i = 0; i + 1 < ops.length; i++) { const v = [...ops]; [v[i], v[i + 1]] = [v[i + 1], v[i]]; variants.push(v); }
  if (ops.length >= 3) { const v = [...ops]; v.unshift(v.pop()!); variants.push(v); const w = [...ops].reverse(); variants.push(w); }
  ops.forEach((o, i) => { const v = [...ops]; v[i] = { kind: o.kind === "mul" ? "div" : o.kind === "div" ? "mul" : o.kind === "add" ? "sub" : "add", n: o.n }; variants.push(v); });
  const eqOptions = variants.filter((v) => !same(v, ops) && Math.abs(evalList(v, start) - result) > 1e-9)
    .map((v) => ({ text: `${build(v).show} = ${fmt(result)}`, left: evalList(v, start) }))
    .filter((o, i, all) => all.findIndex((q) => q.text === o.text) === i && o.text !== `${eq.show} = ${fmt(result)}`);
  const eqPool = shuffle(rng, eqOptions);
  const eqChoice = choiceBal(rng, `${eq.show} = ${fmt(result)}`, eqPool.map((o) => o.text), (option) => {
    const o = eqPool.find((q) => q.text === option)!;
    return `Setze die gedachte Zahl ${fmt(start)} in die linke Seite ein. Es kommt ${fmt(Math.round(o.left * 1000) / 1000)} heraus, nicht ${fmt(result)}. Schreibe die Schritte der Reihe nach auf.`;
  }, 4);
  const rows: Inline[][][] = [
    [[`${name} denkt sich eine Zahl`], [sg(start, { width: 3 })]],
    ...ops.map((o, i): Inline[][] => [[opText(o).replace(/^./, (c) => c.toUpperCase())], i === count - 1 ? [fmt(result)] : [sg(values[i + 1], { width: 3 })]]),
  ];
  // Zeilen von oben nach unten: der Anfang ist unten gesucht; die Tabelle zeigt, was nach jedem Schritt herauskommt
  const grid: Content = { t: "table", head: [["Schritt"], ["Ergebnis danach"]], rows };
  const undoList = [...ops].reverse().map((o) => `${undoText(o)}`).join(", dann ");
  return {
    intro: [text(`${name} denkt sich eine Zahl und rechnet damit: ${ops.map(opText).join(", dann ")}. Das Ergebnis ist ${fmt(result)}.`)],
    steps: [
      { ...step("Finde die Zahl rückwärts. Trage ein, welche Zahl nach jedem Schritt herauskommt, bis zur gedachten Zahl.", [grid],
        `Das Ergebnis ${fmt(result)} steht schon da. Mit welchem Schritt kommst du von dort einen Schritt zurück?`,
        `Rückwärts rechnest du mit der Umkehrung: ${undoList}.; Die gedachte Zahl ist ${fmt(start)}.`),
        hintRetry: `Der letzte Schritt war „${opText(ops[count - 1])}“. Welche Rechenart macht ihn rückgängig?` },
      { ...step("Welche Gleichung gehört zum Rätsel? Die gedachte Zahl heißt x.", [eqChoice],
        "Beginne mit x und schreibe jeden Schritt der Reihe nach dazu. Am Ende steht das Ergebnis rechts neben dem Gleichheitszeichen.",
        `Der Term ${eq.show} gibt an, was mit der Zahl x der Reihe nach passiert.; Die Gleichung lautet ${eq.show} = ${fmt(result)}.`),
        hintRetry: `Was passiert mit x im ersten Schritt, „${opText(ops[0])}“? Schreibe es hin und mache mit dem zweiten Schritt weiter.` },
      { ...step(`Zur Kontrolle: ${name} hätte sich ${fmt(check)} gedacht und dieselben Schritte gerechnet. Was wäre dann herausgekommen?`,
        [text("Ergebnis: ", sg(evalList(ops, check), { width: 4 }))],
        `Rechne die Schritte der Reihe nach mit ${fmt(check)}. Das Ergebnis eines Schritts ist der Start des nächsten.`,
        `Mit ${fmt(check)} steht ${ops.map((o, i) => `nach „${opText(o)}“ die Zahl ${fmt(evalList(ops.slice(0, i + 1), check))}`).join(", ")}.; Das Ergebnis ${fmt(evalList(ops, check))} ist nicht ${fmt(result)}, also war ${fmt(check)} nicht die gedachte Zahl.`),
        hintRetry: `Beginne mit ${fmt(check)} und rechne „${opText(ops[0])}“. Mit diesem Zwischenergebnis geht es weiter.` },
    ],
  };
}

// ===========================================================================
// knobel-gl-loesungen: Keine, eine oder unendlich viele Lösungen

type Cnt = 0 | 1 | 2; // keine, genau eine, unendlich viele
const CNT_OPTIONS = ["keine Lösung", "genau eine Lösung", "unendlich viele Lösungen"];

function loesungen(level: Level, rng: Rng): Draft {
  if (level === 3) return loesungenSortieren(rng);
  const a = randInt(rng, 2, 6), b = randInt(rng, -8, 9);
  const steps: Step[] = [];
  const order = shuffle(rng, [0, 1, 2] as Cnt[]);
  const textFor = (kind: Cnt): { instr: string; show: Content; hint: string; hintRetry: string; why: string } => {
    if (level === 1) {
      // rechts steht ein zusätzliches x, sodass man zusammenfassen muss: a·x + b = [c]·x + d + x
      const dd = retry(() => { const v = randInt(rng, 2, 8); return v !== b ? v : null; });
      const c = retry(() => { const v = randInt(rng, 1, 6); return v + 1 !== a ? v : null; });
      const rhs = (gap: Inline[]): Content => text(`${lin(a, b)} = `, ...gap, `x ${dd >= 0 ? "+" : "−"} ${fmt(Math.abs(dd))} + x`);
      if (kind === 1) {
        return {
          instr: "Setze eine Zahl ein, sodass die Gleichung genau eine Lösung hat.",
          show: rhs([sgap(c, { width: 3, accept: `x != ${a - 1}`, acceptMessage: "Mit dieser Zahl fällt x auf beiden Seiten weg. Fasse rechts zusammen und wähle eine andere Zahl.", mistakes: [mk(a - 1, "Fasse rechts zusammen: Dann steht auf beiden Seiten gleich viel x. Es bleibt keine Gleichung für x übrig.")] })]),
          hint: "Fasse zuerst die x-Terme rechts zusammen. Wann bleibt nach dem Zusammenfassen auf beiden Seiten verschieden viel x?",
          hintRetry: "Zähle rechts die x zusammen. Wie viele x stehen links, und wann sind es rechts genauso viele?",
          why: `Rechts stehen (Zahl + 1) · x. Für jede Zahl außer ${fmt(a - 1)} ist das nicht ${fmt(a)}x, also bleibt ein x übrig und es gibt genau eine Lösung.`,
        };
      }
      if (kind === 0) {
        return {
          instr: "Setze eine Zahl ein, sodass die Gleichung keine Lösung hat.",
          show: rhs([sgap(a - 1, { width: 3 })]),
          hint: "Keine Lösung entsteht, wenn das x auf beiden Seiten wegfällt und am Ende etwas Falsches stehen bleibt. Fasse rechts die x zusammen: Wann stehen links und rechts gleich viele x?",
          hintRetry: "Zähle rechts die x zusammen. Wie viele x stehen links, und wie viele müssen es rechts sein, damit das x wegfällt?",
          why: `Mit ${a - 1 === 1 ? "" : fmt(a - 1)}x + x = ${fmt(a)}x fällt das x weg, und es bleibt ${fmt(b)} = ${fmt(dd)}. Das stimmt nie, also gibt es keine Lösung.`,
        };
      }
      return {
        instr: "Setze eine Zahl ein, sodass die Gleichung unendlich viele Lösungen hat.",
        show: text(`${fmt(a)}x + `, sgap(dd, { width: 3 }), ` = x ${dd >= 0 ? "+" : "−"} ${fmt(Math.abs(dd))} + ${a - 1 === 1 ? "x" : `${fmt(a - 1)}x`}`),
        hint: "Fasse rechts die x-Terme zusammen. Wann sind beide Seiten genau gleich?",
        hintRetry: "Vergleiche beide Seiten: Welche Zahl muss links stehen, damit sie dasselbe bedeuten wie rechts?",
        why: `Rechts steht zusammengefasst ${fmt(a)}x ${dd >= 0 ? "+" : "−"} ${fmt(Math.abs(dd))}. Mit ${fmt(dd)} links sind beide Seiten gleich, jede Zahl für x ist eine Lösung.`,
      };
    }
    // Stufe 2: Klammer links
    const m = randInt(rng, 1, 6), c2 = retry(() => { const v = randInt(rng, 2, 6); return v !== a ? v : null; });
    const target = randInt(rng, -4, 6);
    // a(x + ☐) = c2·x + e,  Lösung target:  a x + a g = c2 x + e  →  (a − c2) x = e − a g  → g = (e − (a − c2) target) / a
    const eOne = retry(() => { const v = randInt(rng, -10, 14); return (v - (a - c2) * target) % a === 0 ? v : null; });
    const g = (eOne - (a - c2) * target) / a;
    const eNone = a * m + retry(() => { const v = randInt(rng, -6, 6); return v !== 0 ? v : null; });
    if (kind === 1) {
      return {
        instr: `Setze eine Zahl ein, sodass die Lösung der Gleichung x = ${fmt(target)} ist.`,
        show: text(`${fmt(a)} · (x + `, sgap(g, { width: 3 }), `) = ${fmt(c2)}x ${eOne >= 0 ? "+" : "−"} ${fmt(Math.abs(eOne))}`),
        hint: `Löse die Klammer auf und setze x = ${fmt(target)} in beide Seiten ein. Welche Zahl muss in der Klammer stehen, damit beide Seiten gleich sind?`,
        hintRetry: `Rechts ergibt x = ${fmt(target)} den Wert ${fmt(c2)} · ${par(target)} ${eOne >= 0 ? "+" : "−"} ${fmt(Math.abs(eOne))}. Links muss dasselbe herauskommen.`,
        why: `Setzt du x = ${fmt(target)} ein, steht rechts ${fmt(c2 * target + eOne)}. Links muss ${fmt(a)} · (${fmt(target)} + ${par(g)}) ebenfalls ${fmt(c2 * target + eOne)} ergeben.`,
      };
    }
    if (kind === 0) {
      return {
        instr: "Setze eine Zahl ein, sodass die Gleichung keine Lösung hat.",
        show: text(`${fmt(a)} · (x + ${fmt(m)}) = ${fmt(a)}x + `, sgap(eNone, { width: 3, accept: `x != ${a * m}`, acceptMessage: "Mit dieser Zahl wären beide Seiten gleich. Dann hat die Gleichung unendlich viele Lösungen.", mistakes: [mk(a * m, "Mit dieser Zahl wären beide Seiten gleich. Dann hat die Gleichung unendlich viele Lösungen.")] })),
        hint: "Löse links die Klammer auf. Wann stehen auf beiden Seiten verschiedene Zahlen ohne x?",
        hintRetry: `Links ergibt ${fmt(a)} · (x + ${fmt(m)}) ausmultipliziert ${fmt(a)}x plus eine Zahl. Welche Zahl ist es? Rechts darf nicht dieselbe Zahl stehen.`,
        why: `Links steht ausmultipliziert ${fmt(a)}x + ${fmt(a * m)}. Steht rechts eine andere Zahl, wird aus der Gleichung eine falsche Aussage, und es gibt keine Lösung.`,
      };
    }
    return {
      instr: "Setze eine Zahl ein, sodass die Gleichung unendlich viele Lösungen hat.",
      show: text(`${fmt(a)} · (x + `, sgap(m, { width: 3 }), `) = ${fmt(a)}x ${a * m >= 0 ? "+" : "−"} ${fmt(Math.abs(a * m))}`),
      hint: "Löse die Klammer auf. Wann sind beide Seiten genau gleich?",
      hintRetry: `Rechts steht ${fmt(a)}x + ${fmt(a * m)}. Links ergibt ${fmt(a)} · (x + Zahl) ausmultipliziert ${fmt(a)}x plus ${fmt(a)} mal die Zahl in der Klammer. Welche Zahl macht das gleich ${fmt(a * m)}?`,
      why: `Ausmultipliziert steht links ${fmt(a)}x + ${fmt(a)} · ${fmt(m)} = ${fmt(a)}x + ${fmt(a * m)}. Beide Seiten sind gleich, jede Zahl für x ist eine Lösung.`,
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
        { text: `${a}x + ${pos} = ${pos} + ${a}x`, hint: "Vertausche rechts die Summanden." },
        { text: `${a}x − ${m} = −${m} + ${a}x`, hint: "Vergleiche die beiden Seiten genau." },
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
  const a = randInt(rng, 2, 6), b = randInt(rng, 1, 8);
  const mod = sgap(b + 3, { width: 3, accept: `x != ${b}`, acceptMessage: "Mit dieser Zahl sind beide Seiten gleich, dann gibt es unendlich viele Lösungen. Wähle eine andere Zahl.", mistakes: [mk(b, "Mit dieser Zahl sind beide Seiten gleich. Dann gibt es unendlich viele Lösungen.")] });
  return {
    intro: [text("Entscheide bei jeder Gleichung, wie viele Lösungen sie hat. Dafür musst du sie nicht ganz lösen.")],
    steps: [
      { ...step("Wähle bei jeder Gleichung die richtige Anzahl an Lösungen.", [grid],
        "Fasse die x-Terme zusammen. Fällt das x weg? Wenn ja: Stimmt die übrig bleibende Aussage, oder ist sie falsch?",
        "Bleibt nach dem Zusammenfassen ein x übrig, gibt es genau eine Lösung. Fällt das x weg, entscheidet die übrig bleibende Aussage: stimmt sie immer, gibt es unendlich viele Lösungen, ist sie falsch, gibt es keine."),
        hintRetry: "Löse zuerst Klammern auf, wenn welche da sind. Bringe dann alle x-Terme auf eine Seite und vergleiche." },
      { ...step(`Verändere die Gleichung ${a}x + ${b} = ${a}x + ☐ so, dass sie keine Lösung hat.`.replace("☐", "…"),
        [text(`${a}x + ${fmt(b)} = ${a}x + `, mod)],
        `Beide Seiten haben ${a}x. Wann ist die übrig bleibende Aussage falsch?`,
        `Auf beiden Seiten steht ${a}x. Es bleibt ${fmt(b)} = Zahl übrig.; Ist die Zahl nicht ${fmt(b)}, ist die Aussage falsch, und die Gleichung hat keine Lösung.`),
        hintRetry: `Wenn rechts ${fmt(b)} stünde, wären beide Seiten gleich. Was brauchst du also?` },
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
  const gap: Content = text(fix.before, sgap(fix.value, { width: 4, mistakes: [mk(fix.wrong, fix.msg)] }), fix.after);
  const left = A * X + (bracket ? AM : B), right = C * X + D;
  return {
    intro: [text("Lea löst eine Gleichung. In ihrer Rechnung steckt ein Fehler. Danach rechnet sie mit dem Fehler weiter."), grid],
    steps: [
      { ...step("In welcher Zeile steht der erste Fehler?", [whichChoice],
        "Vergleiche jede Zeile mit der davor. Welche Umformung wurde gemacht, und stimmt sie? Rechne die Zeile selbst nach.",
        `Der erste Fehler steht in Zeile (${at + 1}).`),
        hintRetry: "Prüfe die Zeilen der Reihe nach, von oben nach unten. Bei welcher Zeile passt die Rechnung nicht mehr zur Zeile davor?" },
      { ...step(`Schreibe Zeile (${at + 1}) richtig auf. Welche Zahl fehlt?`, [gap],
        `Was soll in Zeile (${at + 1}) mit der Zeile davor passieren? Rechne diesen Schritt noch einmal.`,
        fix.why),
        hintRetry: fix.msg },
      { ...step("Löse die Gleichung jetzt richtig zu Ende und mache die Probe in der ersten Gleichung (0).",
        [text("x = ", sgap(X, { width: 3 })), text("linke Seite: ", sgap(left, { width: 4 })), text("rechte Seite: ", sgap(right, { width: 4 }))],
        "Rechne ab der richtigen Zeile weiter. Setze danach x in die erste Zeile ein, auf beiden Seiten. Beachte: Punkt vor Strich, Klammern zuerst.",
        `Die richtige Lösung ist x = ${fmt(X)}.; Mit x = ${fmt(X)} ist die linke Seite ${fmt(left)} und die rechte Seite ${fmt(right)}. Beide Seiten sind gleich, die Lösung stimmt.`),
        hintRetry: "Setze deine Lösung für x in die erste Gleichung ein. Rechne auf der linken Seite zuerst die Klammer bzw. das Produkt aus." },
    ],
  };
}

// ===========================================================================
// knobel-gl-alter: Das Altersrätsel

function alter(level: Level, rng: Rng): Draft {
  const mode = level === 1 ? "later" : level === 2 ? "earlier" : "later";
  const { t, f, g, y } = retry(() => {
    if (mode === "later") {
      const gg = level === 3 ? 3 : pick(rng, [2, 3]), ff = pick(rng, [3, 4, 5, 6]);
      if (ff <= gg) return null;
      const yy = randInt(rng, 2, 12);
      const num = yy * (gg - 1), den = ff - gg;
      if (num % den !== 0) return null;
      const tt = num / den;
      if (tt < 4 || ff * tt > 55 || (ff - 1) * tt < 20) return null;
      return { t: tt, f: ff, g: gg, y: yy };
    }
    const ff = pick(rng, [2, 3, 4]), gg = pick(rng, [3, 4, 5, 6]);
    if (gg <= ff) return null;
    const yy = randInt(rng, 2, 8);
    const num = yy * (gg - 1), den = gg - ff;
    if (num % den !== 0) return null;
    const tt = num / den;
    if (tt <= yy + 1 || ff * tt > 55 || ff * tt - yy < 20 || (ff - 1) * tt < 20) return null;
    return { t: tt, f: ff, g: gg, y: yy };
  });
  const m = f * t;
  const kid = pick(rng, ["Mira", "Ben", "Aylin", "Jonas", "Lina", "Emil"]);
  const parentWord = pick(rng, ["Mutter", "Vater"]);
  const isF = parentWord === "Mutter";
  const nomP = isF ? "Die Mutter" : "Der Vater", lowP = isF ? "die Mutter" : "der Vater", poss = isF ? "ihr" : "sein", pron = isF ? "sie" : "er";
  const eqShown = mode === "later" ? `${g}(x + ${y}) = ${f}x + ${y}` : `${g}(x − ${y}) = ${f}x − ${y}`;
  const story = mode === "later"
    ? `${nomP} ist heute ${f} Mal so alt wie ${poss} Kind ${kid}. In ${y} Jahren ist ${pron} nur noch ${g} Mal so alt.`
    : `${nomP} ist heute ${f} Mal so alt wie ${poss} Kind ${kid}. Vor ${y} Jahren war ${pron} ${g} Mal so alt.`;
  // Gleichungen zur Auswahl (Aufstellen wird an der Struktur geprüft, nicht an der Lösung)
  const sg2 = mode === "later" ? "+" : "−";
  const cand = [
    { text: eqShown, l: g * (t - (mode === "later" ? -y : y)), r: f * t - (mode === "later" ? -y : y) },
    { text: `${g}x ${sg2} ${y} = ${f}x ${sg2} ${y}`, l: g * t - (mode === "later" ? -y : y), r: f * t - (mode === "later" ? -y : y), why: "Die Jahre gehören auch zum Alter des Kindes: In der Klammer muss x " + sg2 + " " + y + " stehen." },
    { text: `${g}(x ${sg2} ${y}) = ${f}x`, l: g * (t - (mode === "later" ? -y : y)), r: f * t, why: `Auch das Alter ${isF ? "der Mutter" : "des Vaters"} ändert sich um ${y} Jahre.` },
    { text: `${g}(x ${sg2} ${y}) = ${f}(x ${sg2} ${y})`, l: g * (t - (mode === "later" ? -y : y)), r: f * (t - (mode === "later" ? -y : y)), why: `${nomP} ist nicht „${f} Mal so alt“ wie das Kind ${mode === "later" ? "in" : "vor"} ${y} Jahren, sondern heute. Dann kommen die Jahre dazu.` },
    { text: `${f}(x ${sg2} ${y}) = ${g}x ${sg2} ${y}`, l: f * (t - (mode === "later" ? -y : y)), r: g * t - (mode === "later" ? -y : y), why: `Prüfe, wer ${g} Mal so alt ist: ${nomP} ist ${g} Mal so alt wie das Kind, nicht umgekehrt.` },
    { text: `${g}(x ${sg2} ${y}) = ${f}x ${mode === "later" ? "−" : "+"} ${y}`, l: g * (t - (mode === "later" ? -y : y)), r: f * t - (mode === "later" ? y : -y), why: `Die Jahre werden bei ${isF ? "der Mutter" : "dem Vater"} ${mode === "later" ? "dazugezählt" : "abgezogen"}, nicht andersherum.` },
  ];
  const right = cand[0];
  const wrongs = cand.slice(1).filter((c) => c.l !== c.r);
  const eqChoice = choiceBal(rng, right.text, wrongs.map((c) => c.text), (option) => wrongs.find((c) => c.text === option)?.why ?? "Prüfe die Gleichung noch einmal an der Geschichte.", 4);
  const after = (v: number) => (mode === "later" ? v + y : v - y);
  const steps: Step[] = [
    { ...step("Das Alter des Kindes heißt x. Welche Gleichung passt zur Geschichte?", [eqChoice],
      mode === "later"
        ? `Wie alt ist das Kind in ${y} Jahren, wie alt ist ${lowP} dann? Heute ist ${lowP} ${f}x alt.`
        : `Wie alt war das Kind vor ${y} Jahren, wie alt war ${lowP} damals? Heute ist ${lowP} ${f}x alt.`,
      `Das Alter des Kindes ist x, das ${isF ? "der Mutter" : "des Vaters"} ${f}x.; ${mode === "later" ? `In ${y} Jahren ist das Kind x + ${y} und ${lowP} ${f}x + ${y} alt, und ${lowP} ist ${g} Mal so alt wie das Kind.` : `Vor ${y} Jahren war das Kind x − ${y} und ${lowP} ${f}x − ${y} alt, und ${lowP} war ${g} Mal so alt wie das Kind.`}; Die Gleichung lautet ${eqShown}.`),
      hintRetry: `Schreibe auf: Alter des Kindes ${mode === "later" ? "in" : "vor"} ${y} Jahren, Alter ${isF ? "der Mutter" : "des Vaters"} ${mode === "later" ? "in" : "vor"} ${y} Jahren. Eine Seite ist ${g} Mal die andere.` },
    { ...step(`Wie alt ist ${kid} heute?`, [text(`${kid} ist heute `, sgap(t, { width: 3, unit: "Jahre", mistakes: [mk(m, `Das ist das Alter ${isF ? "der Mutter" : "des Vaters"}. Gefragt ist das Alter von ${kid}.`)] }))],
      "Löse die Gleichung nach x. Löse zuerst die Klammer auf und sortiere die x-Terme auf eine Seite.",
      `Die Klammer ausmultipliziert gibt ${g}x ${mode === "later" ? "+" : "−"} ${g * y} = ${f}x ${mode === "later" ? "+" : "−"} ${y}.; Sortiert und geteilt ergibt das x = ${fmt(t)}.`),
      hintRetry: `Löse die Klammer auf: ${g} · (x ${mode === "later" ? "+" : "−"} ${y}) = ${g}x ${mode === "later" ? "+" : "−"} ${g} · ${y}. Bringe dann die x-Terme auf eine Seite.` },
    step(`Wie alt ist ${lowP} heute?`, [text(`${nomP} ist heute `, sgap(m, { width: 3, unit: "Jahre" }))],
      `${nomP} ist heute ${f} Mal so alt wie ${kid}.`,
      `${f} · ${fmt(t)} = ${fmt(m)}.`),
    { ...step(`Mache die Probe in der Geschichte. Wie alt sind beide ${mode === "later" ? `in ${y} Jahren` : `vor ${y} Jahren`}?`,
      [text(`${kid}: `, sgap(after(t), { width: 3, unit: "Jahre" })), text(`${parentWord}: `, sgap(after(m), { width: 3, unit: "Jahre", mistakes: [mk(m, "Das ist das heutige Alter. Rechne die Jahre dazu bzw. ab.")] }))],
      `${mode === "later" ? "Zähle" : "Ziehe"} ${y} Jahre ${mode === "later" ? "zum" : "vom"} heutigen Alter ${mode === "later" ? "dazu" : "ab"}, für beide.`,
      `${kid} ist ${mode === "later" ? "dann" : "damals"} ${fmt(after(t))} Jahre alt, ${lowP} ${fmt(after(m))}.; ${fmt(after(m))} : ${fmt(after(t))} = ${g}, es passt zur Geschichte.`),
      hintRetry: `Bei ${kid}: heutiges Alter ${mode === "later" ? "plus" : "minus"} ${y} Jahre. Mache dasselbe mit dem Alter ${isF ? "der Mutter" : "des Vaters"}.` },
  ];
  if (level === 3) {
    // In wie vielen Jahren ist die Elternperson nur noch doppelt so alt?
    const z = (f - 2) * t;
    steps.push({ ...step(`In wie vielen Jahren ist ${lowP} nur noch doppelt so alt wie ${kid}?`, [text("in ", sgap(z, { width: 3, unit: "Jahren", mistakes: [mk(t, "Das ist das Alter des Kindes heute. Gefragt ist die Zahl der Jahre bis zum doppelten Alter.")] }))],
      `Nach z Jahren sind sie ${fmt(t)} + z und ${fmt(m)} + z alt. Wann ist das Zweite doppelt so groß wie das Erste?`,
      `Die Gleichung ${fmt(m)} + z = 2 · (${fmt(t)} + z) ergibt ${fmt(m)} + z = ${fmt(2 * t)} + 2z.; Daraus folgt z = ${fmt(m - 2 * t)}.`),
      hintRetry: `Nach z Jahren ist ${kid} ${fmt(t)} + z Jahre alt. Wie alt ist dann ${lowP}, und wie schreibst du „doppelt so alt“?` });
  }
  void coin; void sample;
  return { intro: [text(story)], steps };
}

// ===========================================================================
// knobel-gl-waagen: Zwei Waagen, zwei Sorten

interface Item { sg: string; pl: string; ein: string; gen: string }
const ITEMS: [Item, Item][] = [
  [{ sg: "Apfel", pl: "Äpfel", ein: "ein Apfel", gen: "eines Apfels" }, { sg: "Birne", pl: "Birnen", ein: "eine Birne", gen: "einer Birne" }],
  [{ sg: "Brötchen", pl: "Brötchen", ein: "ein Brötchen", gen: "eines Brötchens" }, { sg: "Brezel", pl: "Brezeln", ein: "eine Brezel", gen: "einer Brezel" }],
  [{ sg: "Tomate", pl: "Tomaten", ein: "eine Tomate", gen: "einer Tomate" }, { sg: "Gurke", pl: "Gurken", ein: "eine Gurke", gen: "einer Gurke" }],
  [{ sg: "Orange", pl: "Orangen", ein: "eine Orange", gen: "einer Orange" }, { sg: "Banane", pl: "Bananen", ein: "eine Banane", gen: "einer Banane" }],
];

function waagen(level: Level, rng: Rng): Draft {
  const sets: [number, number, number, number][] = level === 1
    ? [[2, 1, 1, 2], [1, 2, 2, 1], [3, 1, 1, 1], [1, 1, 1, 2]]
    : level === 2
      ? [[3, 1, 1, 2], [1, 3, 2, 1], [2, 1, 1, 3], [1, 2, 3, 1], [3, 2, 1, 1]]
      : [[2, 3, 3, 1], [3, 2, 1, 3], [2, 1, 3, 4], [4, 1, 1, 3], [1, 4, 3, 2]];
  const [p1, q1, p2, q2] = pick(rng, sets);
  const [A, B] = pick(rng, ITEMS);
  // Schrittweite der falschen Annahmen: 50 g, außer damit gingen nie zwei Annahmen in Waage 1 auf (z. B. drei Birnen)
  const stepG = [1, 2, 3, 4].filter((k) => (p1 * 50 * k) % q1 === 0).length >= 2 ? 50 : 25 * q1;
  const factors = [-3, -2, -1, 1, 2, 3, 4];
  const fits = (a: number, b: number, v: number) => {
    const rest = p1 * a + q1 * b - p1 * v;
    return v > 0 && rest > 0 && rest % q1 === 0;
  };
  const { a, b } = retry(() => {
    const unit = level === 1 ? 50 : 25;
    const aa = randInt(rng, 2, 7) * unit + 50, bb = randInt(rng, 2, 7) * unit + 50;
    if (aa === bb) return null;
    const det = p1 * q2 - q1 * p2;
    const usable = factors.filter((k) => fits(aa, bb, aa + stepG * k)).map(Math.abs);
    return det !== 0 && new Set(usable).size >= 2 ? { a: aa, b: bb } : null;
  });
  const P = p1 * a + q1 * b, Q = p2 * a + q2 * b;
  const cnt = (n: number, it: Item) => `${n} ${n === 1 ? it.sg : it.pl}`;
  // Probieren: drei Annahmen für das Gewicht von A; eine davon stimmt
  const tries = retry(() => {
    // falsche Annahmen unsymmetrisch um die richtige verteilt, die richtige steht an zufälliger Stelle
    const k1 = pick(rng, factors), k2 = pick(rng, factors);
    if (k1 === k2 || k1 === -k2) return null;
    const list = shuffle(rng, [a, a + stepG * k1, a + stepG * k2]);
    return list.every((v) => fits(a, b, v)) ? list : null;
  });
  const rows: Inline[][][] = tries.map((ta) => {
    const tb = (P - p1 * ta) / q1;
    const total2 = p2 * ta + q2 * tb;
    return [
      [`${fmt(ta)} g`],
      [sgap(tb, { width: 4, unit: "g", mistakes: [mk(P - ta, `Waage 1 hat ${cnt(p1, A)} und ${cnt(q1, B)}. Ziehe das Gewicht aller ${A.pl} ab und teile dann durch die Anzahl der ${B.pl}.`)] })],
      [sgap(total2, { width: 4, unit: "g" })],
      [selectM(["ja", "nein"], total2 === Q ? 0 : 1, () => `Vergleiche das Gewicht auf Waage 2 mit ${fmt(Q)} g. Sind sie gleich?`)],
    ];
  });
  const grid: Content = { t: "table", head: [[`Annahme: ${A.ein} wiegt`], [`${B.ein} wiegt (Waage 1)`], ["Waage 2 zeigt"], [`Passt zu ${fmt(Q)} g?`]], rows };
  return {
    intro: [text(`Waage 1: ${cnt(p1, A)} und ${cnt(q1, B)} wiegen zusammen ${fmt(P)} g. Waage 2: ${cnt(p2, A)} und ${cnt(q2, B)} wiegen zusammen ${fmt(Q)} g. Alle ${A.pl} wiegen gleich viel, alle ${B.pl} auch.`)],
    steps: [
      { ...step(`Probiere aus: Angenommen, ${A.ein} wiegt so viel wie in der Tabelle. Rechne mit Waage 1 aus, wie viel ${B.ein} dann wiegt, und prüfe es an Waage 2.`, [grid],
        `Waage 1: Ziehe das Gewicht von ${cnt(p1, A)} (mit dem angenommenen Wert) von ${fmt(P)} g ab. Was bleibt für ${q1 === 1 ? B.ein : `die ${B.pl}`}?`,
        `Aus der Annahme für das Gewicht ${A.gen} folgt mit Waage 1 das Gewicht ${B.gen}.; Dann kann man ausrechnen, was Waage 2 zeigen müsste, und es mit ${fmt(Q)} g vergleichen. Eine Annahme passt.`),
        hintRetry: `In der ersten Zeile: ${p1} · ${fmt(tries[0])} g = ${fmt(p1 * tries[0])} g. Das ziehst du von ${fmt(P)} g ab, der Rest gehört zu ${cnt(q1, B)}.` },
      { ...step(`Wie schwer sind ${A.ein} und ${B.ein}?`,
        [text(`${A.sg}: `, sgap(a, { width: 4, unit: "g" })), text(`${B.sg}: `, sgap(b, { width: 4, unit: "g" }))],
        `Welche Annahme aus der Tabelle passt zu beiden Waagen? Sie gibt an, wie viel ${A.ein} wiegt.`,
        `Bei der passenden Annahme zeigt Waage 2 genau ${fmt(Q)} g.; ${A.ein.charAt(0).toUpperCase() + A.ein.slice(1)} wiegt ${fmt(a)} g, ${B.ein} wiegt ${fmt(b)} g.`),
        hintRetry: `Suche in der Spalte „Passt zu ${fmt(Q)} g?“ die Zeile mit „ja“.` },
    ],
  };
}

// ===========================================================================

export const k7Knobel7Blocks: BlockDef[] = [
  block("knobel-gl-raetsel", ALL, raetsel),
  block("knobel-gl-loesungen", ALL, loesungen),
  block("knobel-gl-fehler", ALL, fehler),
  block("knobel-gl-alter", ALL, alter),
  block("knobel-gl-waagen", ALL, waagen),
];
void typed;
