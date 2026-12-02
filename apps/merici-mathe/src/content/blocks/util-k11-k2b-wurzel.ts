// Klasse 11 · Kapitel 2.4 Wurzelfunktionen (Blöcke wurzelfkt-*), Definitionsmenge mit dem Intervall-Feld.
// Kopfrechenfreundliche Zahlen; Taschenrechner nur in wurzelfkt-sachkontext (Stufen 2 und 3).

import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import { texNum } from "@schule/luecken/src/content/math";
import { fall, pendulum } from "@schule/luecken/src/content/sketchkit";
import type { BlockDef, Content, IntervalGap, Level, Mistake, Rng, SelectGap } from "../types";
import {
  $, card, choice, coin, coord, FN, fmt, ineq, LETTERS, mathC, mathOf, mk, num, pairMistakes, pick, Q, randInt, retry, RELS, sample, sel, shuffle, step, text, wl,
  type Draft,
} from "./util-k11-k2b";

const ALL: Level[] = [1, 2, 3];
const blk = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: ALL, generate });
const t = (v: number) => fmt(v);
/** Zeile des Lösungswegs mit Rechenzeilen (Klartext, wird als Formel gesetzt) */
const wc = (title: string, text: string, ...calc: string[]) => wl(title, text, undefined, calc);
/** hochgestellter Wurzelexponent: ³ */
const supN = (n: number) => String(n).split("").map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]).join("");
/** ⁿ√ als Klartext */
const rt = (n: number) => (n === 2 ? "√" : `${supN(n)}√`);

// ---------------------------------------------------------------------------
// Wurzeln und Potenzen als TeX

/** ⁿ√x bzw. √x */
const rootX = (n: number, rad = "x") => (n === 2 ? `\\sqrt{${rad}}` : `\\sqrt[${n}]{${rad}}`);
/** x^{p/q} als TeX */
const powQ = (p: number, q: number, base = "x") => (q === 1 ? `${base}^{${p}}` : `${base}^{\\frac{${p}}{${q}}}`);
const nth = (n: number) => (n === 2 ? "Quadratwurzel" : n === 3 ? "dritte Wurzel" : `${n}. Wurzel`);

/** Radikanden, die n-te Potenzen sind (Basis 1 ausgeschlossen) */
const PERFECT: Record<number, number[]> = {
  2: [4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144],
  3: [8, 27, 64, 125],
  4: [16, 81, 256],
};
const rootOf = (x: number, n: number) => Math.round(x ** (1 / n));

// ===========================================================================
// wurzelfkt-werte-punktprobe

function werte(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level === 1) {
    const n = pick(rng, [2, 2, 2, 3, 4]);
    const x0 = pick(rng, PERFECT[n]);
    const y = rootOf(x0, n);
    const asRoot = coin(rng);
    const given = asRoot ? `${name}(x) = ${rootX(n)}` : `${name}(x) = ${powQ(1, n)}`;
    const conv = asRoot
      ? mathOf([`${rootX(n)} = x^{`, { frac: Q(1, n) }, "}"])
      : mathOf([`${powQ(1, n)} = \\sqrt[`, num(n, { signed: false, decimal: false, width: 1 }), "]{x}"]);
    const wrongDiv = x0 / n;
    const vm: Mistake[] = [
      mk(wrongDiv, `Die ${nth(n)} ist keine Division durch ${n}.`, `Du hast ${x0} : ${n} gerechnet. Gefragt ist die Zahl, die ${n}-mal mit sich selbst multipliziert ${x0} ergibt.`, "wurzel.geteilt", { row: 0, short: "Wurzel ziehen, nicht durch den Wurzelexponenten teilen." }),
      ...(n === 2 ? [mk(x0 ** 2, "Quadrieren ist das Gegenteil der Wurzel.", `Du hast ${x0} quadriert statt die Wurzel zu ziehen.`, "wurzel.quadriert", { row: 0, short: "Wurzel ziehen, nicht quadrieren." })] : []),
    ];
    return {
      steps: [
        step(asRoot ? "Schreibe als Potenz." : "Schreibe als Wurzel.", [mathC(given), conv],
          asRoot
            ? `${n === 2 ? "Die Quadratwurzel gehört zum Wurzelexponenten 2." : `Die ${nth(n)} gehört zum Wurzelexponenten ${n}.`} Welcher Bruch gehört in den Exponenten?`
            : `Im Exponenten steht 1/${n}. Welche Wurzel gehört zu diesem Nenner?`,
          asRoot ? `${n === 2 ? "√x" : `${n}. Wurzel aus x`} = x^(1/${n})` : `x^(1/${n}) = ${n === 2 ? "√x" : `${n}. Wurzel aus x`}`, [
            wl("Zusammenhang", `Der Exponent 1/${n} bedeutet: ${n}. Wurzel.`),
          ]),
        step(`Berechne ${name}(${x0}).`, [text(`${name}(${x0}) = `, num(y, { mistakes: vm }))],
          `Welche Zahl ergibt mit sich selbst ${n === 2 ? "multipliziert" : `${n}-mal multipliziert`} die ${x0}?`,
          `${name}(${x0}) = ${rootX(n, String(x0)).replace(/\\sqrt\[(\d)\]\{(\d+)\}/, "$1. Wurzel aus $2").replace(/\\sqrt\{(\d+)\}/, "√$1")} = ${y}, denn ${y}${n === 2 ? "²" : n === 3 ? "³" : "⁴"} = ${x0}`, [
            wl("Wurzel", `${y}${n === 2 ? "²" : n === 3 ? "³" : "⁴"} = ${x0}, also ist ${name}(${x0}) = ${y}.`),
          ]),
      ],
    };
  }
  if (level === 2) {
    const kind = pick(rng, ["pow", "coef", "coef", "frac"] as const);
    if (kind === "frac") {
      const [p, q] = pick(rng, [[1, 2], [3, 4], [1, 4], [3, 5], [2, 5], [7, 8], [5, 8], [1, 5], [3, 8], [7, 10], [3, 10]]);
      const f = Q(p * p, q * q);
      const y = p / q;
      const mode = pick(rng, ["auf", "ueber", "unter"] as const);
      const d = pick(rng, [0.25, 0.5, 0.1]);
      const y1 = Math.round((mode === "auf" ? y : mode === "ueber" ? y + d : y - d) * 1000) / 1000;
      const ans = mode === "auf" ? "P liegt auf dem Graphen." : mode === "ueber" ? "P liegt oberhalb des Graphen." : "P liegt unterhalb des Graphen.";
      const wrongs = ["P liegt auf dem Graphen.", "P liegt oberhalb des Graphen.", "P liegt unterhalb des Graphen."].filter((w) => w !== ans);
      return {
        steps: [
          step(`Berechne ${name}(x) an der Stelle x = ${p * p}/${q * q}.`, [
            mathC(`${name}(x) = \\sqrt{x}`),
            mathOf([`${name}\\left(\\frac{${f.n}}{${f.d}}\\right) = `, { frac: Q(p, q) }]),
          ], `Unter der Wurzel steht der Bruch ${p * p}/${q * q}. Welche Wurzel haben Zähler und Nenner einzeln?`,
          `√(${p * p}/${q * q}) = ${p}/${q}`, [
            wl("Zähler und Nenner", `√${p * p} = ${p} und √${q * q} = ${q}.`),
            wl("Ergebnis", `${name}(${p * p}/${q * q}) = ${p}/${q}`),
          ]),
          step(`Liegt P(${p * p}/${q * q} | ${t(y1)}) auf, oberhalb oder unterhalb des Graphen von ${name}?`, [choice(rng, ans, wrongs, {
            [wrongs[0]]: `P hat die y-Koordinate ${t(y1)}, der Graph an dieser Stelle den Wert ${t(y)}. Vergleiche genau.`,
            [wrongs[1]]: `P hat die y-Koordinate ${t(y1)}, der Graph an dieser Stelle den Wert ${t(y)}. Vergleiche genau.`,
          })], `P hat die y-Koordinate ${t(y1)}. Vergleiche sie mit dem Wert des Graphen bei x = ${p * p}/${q * q}.`,
          `${name}(${p * p}/${q * q}) = ${t(y)}; P hat y = ${t(y1)}: ${ans}`),
        ],
        context: "frac",
      };
    }
    let cls: { tex: string; y: (x: number) => number; x0s: number[]; txt: string };
    if (kind === "pow") {
      const n = pick(rng, [3, 4, 4, 3]);
      cls = { tex: powQ(1, n), y: (x) => rootOf(x, n), x0s: PERFECT[n], txt: `x^(1/${n})` };
    } else {
      const cf = pick(rng, [2, 3, 4, 5, 0.5, -1, -2, -3]);
      cls = {
        tex: `${cf === -1 ? "-" : texNum(cf) + "\\cdot "}\\sqrt{x}`,
        y: (x) => cf * Math.sqrt(x),
        x0s: [4, 9, 16, 25, 36, 49, 64, 81, 100].filter((x) => Number.isInteger(cf * Math.sqrt(x))),
        txt: `${t(cf)} · √x`,
      };
    }
    const x0 = pick(rng, cls.x0s);
    const y = cls.y(x0);
    const mode = pick(rng, ["auf", "ueber", "unter"] as const);
    const d = pick(rng, [1, 2, 3]);
    const y1 = mode === "auf" ? y : mode === "ueber" ? y + d : y - d;
    const ans = mode === "auf" ? "P liegt auf dem Graphen." : mode === "ueber" ? "P liegt oberhalb des Graphen." : "P liegt unterhalb des Graphen.";
    const wrongs = ["P liegt auf dem Graphen.", "P liegt oberhalb des Graphen.", "P liegt unterhalb des Graphen."].filter((w) => w !== ans);
    const msgs: Record<string, string> = {
      "P liegt auf dem Graphen.": `P hat die y-Koordinate ${t(y1)}, der Graph bei x = ${x0} den Wert ${t(y)}. Sind beide gleich?`,
      "P liegt oberhalb des Graphen.": `Liegt ${t(y1)} über dem Funktionswert ${t(y)}? Vergleiche genau.`,
      "P liegt unterhalb des Graphen.": `Liegt ${t(y1)} unter dem Funktionswert ${t(y)}? Vergleiche genau.`,
    };
    const vm: Mistake[] = [];
    if (kind === "pow") {
      const n = Number(cls.tex.match(/\\frac\{1\}\{(\d)\}/)![1]);
      vm.push(mk(x0 / n, `Der Exponent 1/${n} bedeutet ${n}. Wurzel, nicht Teilen durch ${n}.`, `Du hast ${x0} : ${n} gerechnet.`, "wurzel.geteilt", { row: 0, short: "Wurzel ziehen, nicht teilen." }));
    } else {
      const cf = y / Math.sqrt(x0);
      vm.push(mk(Math.sqrt(x0), "Denk an den Faktor vor der Wurzel.", "Du hast den Faktor vor der Wurzel nicht mitgenommen.", "wurzel.faktor", { row: 0, short: "Den Faktor vor der Wurzel multiplizieren." }));
      vm.push(mk(cf * x0, "Die Wurzel gehört nur zum x, der Faktor wird danach multipliziert.", `Du hast ${x0} mit dem Faktor multipliziert statt √${x0}.`, "wurzel.faktor-x", { row: 0, short: "Erst die Wurzel, dann mit dem Faktor malnehmen." }));
    }
    return {
      steps: [
        step(`Berechne ${name}(${x0}).`, [mathC(`${name}(x) = ${cls.tex}`), text(`${name}(${x0}) = `, num(y, { mistakes: vm }))],
          kind === "pow" ? `Unter der Wurzel steht ${x0}. Welche Zahl ergibt mehrfach mit sich selbst malgenommen ${x0}?` : `Vor der Wurzel steht ein Faktor. Was ergibt die Wurzel aus ${x0}?`,
          `${name}(${x0}) = ${t(y)}`, [wl("Einsetzen", `${name}(${x0}) = ${cls.txt.replace("x", String(x0))} = ${t(y)}`)]),
        step(`Liegt P(${x0} | ${t(y1)}) auf, oberhalb oder unterhalb des Graphen von ${name}?`, [choice(rng, ans, wrongs, { [wrongs[0]]: msgs[wrongs[0]], [wrongs[1]]: msgs[wrongs[1]] })],
          `Vergleiche die y-Koordinate von P mit dem Funktionswert ${name}(${x0}).`,
          `${name}(${x0}) = ${t(y)}; P hat y = ${t(y1)}: ${ans.replace("P liegt", "P liegt")}`, [
            wl("Vergleich", `${name}(${x0}) = ${t(y)} und y von P = ${t(y1)}.`),
            wl("Lage", ans),
          ]),
      ],
    };
  }
  // Stufe 3
  if (coin(rng, 0.55)) {
    const [n, m] = pick(rng, [[3, 2], [2, 3], [4, 3], [3, 4], [2, 5], [3, 5]] as [number, number][]);
    const pool = PERFECT[n].filter((x) => x <= 100 && rootOf(x, n) ** m <= 1000);
    const x0 = pick(rng, pool);
    const y = rootOf(x0, n) ** m;
    const vm: Mistake[] = [
      mk((x0 * m) / n, `Der Exponent ${m}/${n} ist keine Multiplikation: Der Nenner ${n} ist die Wurzel, der Zähler ${m} die Potenz.`, `Du hast ${x0} · ${m} : ${n} gerechnet.`, "wurzel.bruch-mal", { row: 0, short: "Der Nenner ist die Wurzel, der Zähler die Potenz." }),
      ...(m !== n ? [mk(rootOf(x0, m) ** n, `Nenner und Zähler sind vertauscht: Der Nenner ${n} gehört zur Wurzel.`, "Du hast Wurzelexponent und Potenz vertauscht.", "wurzel.vertauscht", { row: 0, short: "Wurzel- und Potenzexponent nicht vertauschen." })].filter((x) => Number.isFinite(x.value) && Math.abs(x.value - Math.round(x.value)) < 1e-9) : []),
    ];
    return {
      steps: [
        step("Schreibe mit Wurzel.", [
          mathC(`${name}(x) = ${powQ(m, n)}`),
          mathOf([`${powQ(m, n)} = \\sqrt[`, num(n, { signed: false, decimal: false, width: 1, mistakes: [mk(m, "Der Nenner des Exponenten ist der Wurzelexponent.", "Nenner und Zähler sind vertauscht.", "wurzel.vertauscht", { row: 0, short: "Der Nenner gehört an die Wurzel." })] }), "]{x^{", num(m, { signed: false, decimal: false, width: 1, mistakes: [mk(n, "Der Zähler des Exponenten ist die Potenz unter der Wurzel.", "Nenner und Zähler sind vertauscht.", "wurzel.vertauscht", { row: 0, short: "Der Zähler ist die Potenz unter der Wurzel." })] }), "}}"]),
        ], `Im Exponenten steht ${m}/${n}. Welcher der beiden Werte gehört unter die Wurzel?`,
        `x^(${m}/${n}) = ${n}. Wurzel aus x^${m}`, [wl("Regel", `x^(m/n) = ⁿ√(xᵐ): hier n = ${n}, m = ${m}.`)]),
        { ...step(`Berechne ${name}(${x0}).`, [text(`${name}(${x0}) = `, num(y, { mistakes: vm }))],
          `Zieh erst die ${nth(n)} aus ${x0}, dann rechne hoch ${m}.`,
          `${name}(${x0}) = (${rootOf(x0, n)})^${m} = ${y}`, [
            wl("Wurzel zuerst", `${n}. Wurzel aus ${x0} = ${rootOf(x0, n)}`),
            wl("Potenz", `${rootOf(x0, n)}^${m} = ${y}`),
          ]), hintRetry: `Ziehe zuerst die ${n === 2 ? "Quadratwurzel" : n === 3 ? "dritte Wurzel" : "vierte Wurzel"} aus ${x0}. Welchen Wert bekommst du?` },
      ],
    };
  }
  // fehlendes x
  const n = pick(rng, [2, 2, 3]);
  const c = pick(rng, [2, 3, 4, 5]);
  const s = n === 2 ? pick(rng, [1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 0.5, 4.5]) : pick(rng, [2, 3, 4, 5]);
  const x = Math.round(s ** n * 1e6) / 1e6;
  const d = c * s;
  const lhs = `${c === 1 ? "" : c + "\\cdot "}${rootX(n)}`;
  const sm: Mistake[] = [mk(d, "Das ist die rechte Seite der Gleichung. Teile zuerst durch den Faktor vor der Wurzel.", "Du hast den Faktor vor der Wurzel nicht weggeteilt.", "wurzel.faktor")];
  const xm: Mistake[] = [
    mk(s, `Das ist der Wert der Wurzel. Gesucht ist das x unter der Wurzel: Dazu musst du ${n === 2 ? "quadrieren" : "hoch 3 rechnen"}.`, `Du hast die Wurzel stehen lassen statt ${n === 2 ? "zu quadrieren" : "hoch 3 zu rechnen"}.`, "wurzel.nicht-umgekehrt", { row: 0, short: `${n === 2 ? "Quadrieren" : "Hoch 3 rechnen"} macht die Wurzel rückgängig.` }),
    mk(n === 2 ? 2 * s : 3 * s, `${n === 2 ? "Quadrieren" : "Hoch 3 rechnen"} heißt nicht ${n === 2 ? "verdoppeln" : "verdreifachen"}.`, `Du hast ${t(s)} mit ${n} multipliziert.`, "wurzel.mal-exponent", { row: 0, short: "Potenzieren, nicht mit dem Exponenten multiplizieren." }),
  ];
  const steps = [
    ...(c !== 1 ? [{ ...step("Löse zuerst nach der Wurzel auf.", [mathC(`${name}(x) = ${lhs}`), text(`${c} · ${n === 2 ? "√x" : "³√x"} = ${t(d)} ⇒ ${n === 2 ? "√x" : "³√x"} = `, num(s, { mistakes: sm }))],
      `Auf der rechten Seite steht ${t(d)}. Welchen Faktor vor der Wurzel musst du wegteilen?`, `${n === 2 ? "√x" : "³√x"} = ${t(d)} : ${c} = ${t(s)}`), hintRetry: `Der Faktor ${c} steht vor der Wurzel. Welche Rechnung macht daraus ${n === 2 ? "√x" : "³√x"}?` }] : []),
    { ...step(c === 1 ? `Für welches x gilt ${name}(x) = ${t(d)}?` : "Berechne nun x.", [
      ...(c === 1 ? [mathC(`${name}(x) = ${rootX(n)}`)] : []),
      text("x = ", num(x, { mistakes: xm })),
    ], `Beide Seiten haben den Wert ${t(s)}. Womit machst du die ${nth(n)} rückgängig?`,
    `x = ${t(s)}${n === 2 ? "²" : "³"} = ${t(x)}`, [
      wl("Umkehren", `${n === 2 ? "Quadrieren" : "Hoch 3"} macht die ${nth(n)} rückgängig.`),
      wl("Ergebnis", `x = ${t(s)}${n === 2 ? "²" : "³"} = ${t(x)}`),
    ]), hintRetry: `Der Wurzelwert ist ${t(s)}. Mache die ${nth(n)} rückgängig, indem du ${n === 2 ? "quadrierst" : n === 3 ? "hoch 3 rechnest" : "hoch 4 rechnest"}.` },
    ...(c === 1 ? [step("Mache die Probe.", [text(`${name}(${t(x)}) = `, num(d, { mistakes: [mk(x, "Das ist das x. Gesucht ist der Funktionswert an dieser Stelle.", undefined, "probe.x")].filter((m) => m.value !== d) }))],
      `Setze ${t(x)} in die Funktion ein.`, `${name}(${t(x)}) = ${n === 2 ? "√" : "³√"}${t(x)} = ${t(d)}`)] : []),
  ];
  return { steps };
}

// ===========================================================================
// wurzelfkt-graph-zuordnen

interface Pw { p: number; q: number; a: number }
const pwTex = (f: Pw) => {
  const core = f.q === 1 ? (f.p === 1 ? "x" : `x^{${f.p}}`) : f.p === 1 ? rootX(f.q) : powQ(f.p, f.q);
  return f.a === 1 ? core : `${texNum(f.a)}\\cdot ${core}`;
};
const pwVal = (f: Pw, x: number) => f.a * x ** (f.p / f.q);
const pwFn = (f: Pw) => `${f.a}*x^(${f.p}/${f.q})`;
const DIFFER = (fs: Pw[], xs: number[], min: number) => {
  for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) if (Math.max(...xs.map((x) => Math.abs(pwVal(fs[i], x) - pwVal(fs[j], x)))) < min) return false;
  return true;
};

function graphZuordnen(level: Level, rng: Rng): Draft {
  let fs: Pw[];
  let win: { xMin: number; xMax: number; yMin: number; yMax: number; yStep?: number };
  let extra: Partial<Extract<Content, { t: "coord" }>> = {};
  if (level === 1) {
    const sets: Pw[][] = [
      [{ p: 1, q: 2, a: 1 }, { p: 2, q: 1, a: 1 }, { p: 1, q: 1, a: 1 }],
      [{ p: 1, q: 2, a: 1 }, { p: 2, q: 1, a: 1 }, { p: 1, q: 3, a: 1 }],
      [{ p: 1, q: 2, a: 1 }, { p: 3, q: 1, a: 1 }, { p: 1, q: 1, a: 1 }],
      [{ p: 1, q: 3, a: 1 }, { p: 2, q: 1, a: 1 }, { p: 1, q: 1, a: 1 }],
    ];
    fs = pick(rng, sets);
    win = { xMin: 0, xMax: 4, yMin: 0, yMax: 4 };
  } else if (level === 2) {
    fs = retry(() => {
      const pool: Pw[] = [{ p: 1, q: 4, a: 1 }, { p: 1, q: 3, a: 1 }, { p: 1, q: 2, a: 1 }, { p: 2, q: 3, a: 1 }, { p: 3, q: 2, a: 1 }, { p: 4, q: 3, a: 1 }];
      const s = sample(rng, pool, 3);
      return DIFFER(s, [0.25, 0.5, 1, 2, 4], 0.3) ? s : null;
    });
    win = { xMin: 0, xMax: 4, yMin: 0, yMax: 4 };
  } else {
    const [p, q] = pick(rng, [[2, 3], [3, 4]] as [number, number][]);
    const a = pick(rng, [2, 0.5]);
    fs = shuffle(rng, [{ p, q, a: 1 }, { p: q, q: p, a: 1 }, { p: 1, q: 2, a }, { p: 1, q: 2, a: 1 }]);
    win = { xMin: 0, xMax: 4, yMin: 0, yMax: 8, yStep: 2 };
    extra = { graphs: [{ fn: "x", dashed: true, color: "muted", domain: [0, 4] }] };
  }
  const names = shuffle(rng, FN).slice(0, fs.length);
  const left = fs.map((f, i) => $(`${names[i]}(x) = ${pwTex(f)}`));
  const pos = shuffle(rng, fs.map((_, i) => i));
  const cards: Content[] = [];
  fs.forEach((f, i) => {
    cards[pos[i]] = card([...(extra.graphs ?? []), { fn: pwFn(f), domain: [0, 4] }], {}, { xMin: 0, xMax: 4, yMin: 0, yMax: win.yMax, xStep: 1, yStep: win.yStep ?? 1 });
  });
  const right = fs.map((_, i) => LETTERS[i]);
  // Zahl: Wert bei passender Stelle (Kopfrechnen), nicht bei der Geraden y = x
  const k = retry(() => { const i = randInt(rng, 0, fs.length - 1); return fs[i].a === 1 && fs[i].p === fs[i].q ? null : i; });
  const f = fs[k];
  const x0 = retry(() => { const c = pick(rng, [4, 9, 8, 16, 27, 25]); const v = pwVal(f, c); return Math.abs(v - Math.round(v * 4) / 4) < 1e-9 && v <= 70 && v !== c ? c : null; });
  const y0 = pwVal(f, x0);
  /** Wert bei x = 4 als Text, „etwa“ bei krummen Werten */
  // Beschreibung nur mit Werten im sichtbaren Fenster (x ≤ 4, y ≤ yMax)
  const at4 = (g: Pw) => {
    const v = pwVal(g, 4);
    if (v <= win.yMax + 1e-9) return `bei x = 4 die Höhe ${Math.abs(v - Math.round(v * 4) / 4) < 1e-9 ? t(v) : `etwa ${t(Math.round(v * 10) / 10)}`}`;
    const xh = (win.yMax / g.a) ** (g.q / g.p);
    return `die Höhe ${win.yMax} schon bei x ≈ ${t(Math.round(xh * 10) / 10)}`;
  };
  const msg = (i: number) => `Der Graph von ${names[i]} erreicht ${at4(fs[i])}. Suche den Graphen, der dort liegt.`;
  const vm = f.q === 1 ? [] : [mk((f.a * x0 * f.p) / f.q, "Der Exponent ist keine Multiplikation.", "Du hast mit dem Bruch im Exponenten multipliziert.", "wurzel.bruch-mal")];
  return {
    steps: [
      { ...step(`Berechne ${names[k]}(${x0}).`, [mathC(`${names[k]}(x) = ${pwTex(f)}`), text(`${names[k]}(${x0}) = `, num(y0, { mistakes: vm }))],
        f.q === 1 ? `Die Hochzahl ist ${f.p}. Wie oft steht ${x0} bei ${x0}^${f.p} als Faktor?` : f.p === 1 ? `Setze ${x0} für x ein. Das Wurzelzeichen fragt nach einer Zahl, die ${f.q === 2 ? "mit sich selbst malgenommen" : `${f.q}-mal als Faktor`} ${x0} ergibt.` : `Im Exponenten ${f.p}/${f.q}: Welche Zahl sagt dir die Wurzel, welche die Potenz? Was machst du mit ${x0} zuerst?`, `${names[k]}(${x0}) = ${t(y0)}`, (() => {
          const nm = names[k];
          const rq = Math.round(x0 ** (1 / f.q) * 1e6) / 1e6;
          const afterRoot = rq ** f.p;
          const lines = [wc("Funktionswert ansetzen", `Ersetze x durch ${x0}.${f.q === 1 ? "" : ` Im Exponenten ${f.p}/${f.q} steht der Nenner ${f.q} für die ${f.q === 2 ? "Quadratwurzel" : `${f.q}. Wurzel`} und der Zähler ${f.p} für die Potenz.`}`, `${nm}(${x0}) = ${f.a === 1 ? "" : `${t(f.a)} · `}${f.q === 1 ? `${x0}^${f.p}` : `${x0}^(${f.p}/${f.q})`}`)];
          if (f.q === 1) lines.push(wc("Potenz berechnen", `${x0}^${f.p} heißt: ${x0} wird ${f.p}-mal als Faktor geschrieben.`, `${Array(f.p).fill(x0).join(" · ")} = ${t(x0 ** f.p)}`));
          else {
            lines.push(wc("Wurzel ziehen", `Zuerst die ${f.q === 2 ? "Quadratwurzel" : `${f.q}. Wurzel`}: Welche Zahl ergibt ${f.q === 2 ? "mit sich selbst malgenommen" : `${f.q}-mal als Faktor`} ${x0}?`, `${rt(f.q)}${x0} = ${t(rq)}`));
            if (f.p !== 1) lines.push(wc("Hoch rechnen", `Dann rechnest du das Ergebnis hoch ${f.p}.`, `${t(rq)}^${f.p} = ${t(afterRoot)}`));
          }
          if (f.a !== 1) lines.push(wc("Faktor mitnehmen", `Der Faktor ${t(f.a)} vor der Potenz wird zum Schluss mit dem Ergebnis malgenommen.`, `${t(f.a)} · ${t(f.q === 1 ? x0 ** f.p : afterRoot)} = ${t(y0)}`));
          return lines;
        })()), ...(() => {
          if (f.q === 1) return {};
          if (f.p === 1 && f.a === 1) return {};
          const rq = Math.round(x0 ** (1 / f.q) * 1e6) / 1e6;
          return { hintRetry: `Ziehe zuerst die Wurzel aus ${x0}: ${rt(f.q)}${x0} = ${t(rq)}. Was machst du dann mit dieser Zahl?` };
        })() },
      step("Ordne jeder Funktion ihren Graphen zu.", [
        { t: "match", left, right, answer: pos, rightCards: cards, mistakes: pairMistakes(pos, (i) => msg(i)) },
      ], level === 1 ? "Vergleiche bei x = 4 die Höhen mit den Hochzahlen in den Gleichungen." : level === 2 ? "Vergleiche die Werte bei x = 1 und x = 4: Welcher Graph ist nahe 0 steil, welcher flach?" : "Vergleiche die Hochzahlen der Gleichungen. Welcher Graph verläuft unterhalb, welcher oberhalb von y = x?",
      fs.map((_, i) => `${names[i]} → ${LETTERS[pos[i]]}`).join(", "),
      fs.map((g, i) => wl(names[i], `${names[i]} erreicht ${at4(g)}; ${g.p / g.q < 1 ? "flacher als y = x" : g.p / g.q === 1 && g.a === 1 ? "die Gerade y = x" : "steiler als y = x"} → ${LETTERS[pos[i]]}`))),
    ],
  };
}

// ===========================================================================
// wurzelfkt-exponent-vergleich

const VERLAUF = ["wurzelähnlich (flacher als die Gerade y = x)", "wie die Gerade y = x", "parabelähnlich (steiler als die Gerade y = x)"];
const Q_REL = ["$q < 1$", "$q = 1$", "$q > 1$"];

const qLab = (p: number, q: number) => (q === 1 ? (p === 1 ? "x" : `x^${p}`) : `x^(${p}/${q})`);

function exponentVergleich(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level <= 2) {
    const [p, q] = level === 1
      ? pick(rng, [[1, 2], [3, 2], [1, 3], [4, 3], [1, 4], [5, 4], [2, 5], [5, 2], [1, 5], [6, 5], [7, 4], [1, 6], [7, 6], [3, 7], [9, 8], [5, 7], [7, 3]] as [number, number][])
      : pick(rng, [[2, 3], [4, 3], [5, 5], [3, 4], [5, 3], [3, 3], [2, 2], [7, 5], [4, 5], [5, 6]] as [number, number][]);
    const rel = Math.sign(p - q) + 1; // 0: < 1, 1: = 1, 2: > 1
    const given = level === 2 && coin(rng, 0.6) && p > 1 && p !== q ? `${name}(x) = ${rootX(q, `x^{${p}}`)}` : `${name}(x) = ${powQ(p, q)}`;
    const asRoot = given.includes("\\sqrt");
    const steps = [];
    if (asRoot) {
      steps.push(step("Schreibe als Potenz.", [mathC(given), mathOf([`${rootX(q, `x^{${p}}`)} = x^{`, { frac: Q(p, q) }, "}"])],
        `Unter der Wurzel steht x hoch ${p}, der Wurzelexponent ist ${q}. Wo stehen diese beiden Zahlen im Bruch?`, `${rootX(q, `x^${p}`).replace("\\sqrt", "√")} = x^(${p}/${q})`, [
        wc("Wurzelexponent und Potenz ablesen", `Unter der ${q === 2 ? "Quadratwurzel" : `${q}. Wurzel`} steht x hoch ${p}. Der Wurzelexponent ${q} wird zum Nenner des Exponenten, die Potenz ${p} zum Zähler.`),
        wc("Als Potenz schreiben", "Setze Zähler und Nenner zu einem Bruch im Exponenten zusammen.", `${rt(q)}(x^${p}) = x^(${p}/${q})`),
      ]));
    } else if (level === 2) {
      steps.push(step("Schreibe mit Wurzel.", [mathC(given), mathOf([`${powQ(p, q)} = \\sqrt[`, num(q, { signed: false, decimal: false, width: 1, mistakes: [mk(p, "Der Nenner des Exponenten ist der Wurzelexponent.", "Nenner und Zähler sind vertauscht.", "wurzel.vertauscht")].filter((m) => m.value !== q) }), "]{x^{", num(p, { signed: false, decimal: false, width: 1, mistakes: [mk(q, "Der Zähler des Exponenten ist die Potenz unter der Wurzel.", "Nenner und Zähler sind vertauscht.", "wurzel.vertauscht")].filter((m) => m.value !== p) }), "}}"])],
        `Im Exponenten steht ${p}/${q}. Welche Zahl gehört an die Wurzel, welche unter die Wurzel?`, `x^(${p}/${q}) = ${q}. Wurzel aus x^${p}`, [
        wc("Exponent ablesen", `Im Exponenten ${p}/${q} steht der Nenner ${q} für die ${q === 2 ? "Quadratwurzel" : `${q}. Wurzel`} und der Zähler ${p} für die Potenz von x.`),
        wc("Mit Wurzel schreiben", `Schreibe x hoch ${p} unter eine ${q === 2 ? "Quadratwurzel" : `${q}. Wurzel`}.`, `x^(${p}/${q}) = ${rt(q)}(x^${p})`),
      ]));
    }
    const relMistakes = [0, 1, 2].filter((i) => i !== rel).map((i) => ({ option: i, message: i === 1 ? "Vergleiche Zähler und Nenner des Exponenten: Sind sie gleich?" : i === 0 ? `Ist der Zähler ${p} kleiner als der Nenner ${q}?` : `Ist der Zähler ${p} größer als der Nenner ${q}?` }));
    steps.push(step(`Vergleiche den Exponenten q mit 1.`, [
      ...(asRoot || level === 2 ? [] : [mathC(given)]),
      text(asRoot || level === 2 ? "Der Exponent q ist " : "Der Exponent q = ", $(`\\frac{${p}}{${q}}`), ". Es gilt ", sel(Q_REL, rel, relMistakes)),
    ], `Im Bruch ${p}/${q}: Ist der Zähler ${p} größer, kleiner oder gleich dem Nenner ${q}? Was folgt daraus für den Bruch?`, `${p}/${q}: ${Q_REL[rel]}`, [
      wc("Zähler und Nenner vergleichen", `Der Exponent ist q = ${p}/${q}. Vergleiche den Zähler ${p} mit dem Nenner ${q}: Er ist ${rel === 0 ? "kleiner" : rel === 1 ? "gleich" : "größer"}.`, `${p} ${rel === 0 ? "<" : rel === 1 ? "=" : ">"} ${q}`),
      wc("Bruch mit 1 vergleichen", `Ein Bruch ist kleiner als 1, wenn der Zähler kleiner als der Nenner ist, gleich 1 bei gleichem Zähler und Nenner, sonst größer.`, `${p}/${q} ${rel === 0 ? "<" : rel === 1 ? "=" : ">"} 1`),
    ]));
    const vm: Record<string, string> = { [VERLAUF[0]]: "Bei q < 1 wächst die Potenz langsamer als x.", [VERLAUF[1]]: "Die Gerade y = x gehört zum Exponenten 1.", [VERLAUF[2]]: "Bei q > 1 wächst die Potenz schneller als x." };
    const wrong = VERLAUF.filter((_, i) => i !== rel);
    steps.push(step("Wie verläuft der Graph für x > 1?", [
      choice(rng, VERLAUF[rel], wrong, Object.fromEntries(wrong.map((w) => [w, `${vm[w]} Prüfe mit x = 4 und q = ${p}/${q}.`]))),
    ], "Nimm x = 4. Wächst 4 hoch q schneller oder langsamer als 4?", `${Q_REL[rel]} ⇒ ${VERLAUF[rel]}`, [
      wl("Vergleich mit 1", `${p}/${q} ${rel === 0 ? "<" : rel === 1 ? "=" : ">"} 1`),
      wl("Verlauf", VERLAUF[rel]),
    ]));
    return { steps };
  }
  // Stufe 3: Sortieren
  const sets = [
    { qs: [[1, 4], [1, 2], [3, 4], [1, 1], [3, 2]] as [number, number][], xs: [16, 81, 256], small: [16, 256] },
    { qs: [[1, 3], [2, 3], [1, 1], [4, 3], [2, 1]] as [number, number][], xs: [8, 27, 64], small: [8, 64] },
  ];
  const set = pick(rng, sets);
  const small = coin(rng);
  const base = pick(rng, small ? set.small : set.xs);
  const x0 = small ? 1 / base : base;
  const items = sample(rng, set.qs, pick(rng, [4, 5])).sort((a, b) => a[0] / a[1] - b[0] / b[1]);
  const vals = items.map(([p, q]) => x0 ** (p / q));
  const asc = coin(rng);
  const order = items.map((_, i) => i).sort((i, j) => (asc ? vals[i] - vals[j] : vals[j] - vals[i]));
  // Zahlfeld: Wert einer Potenz (höchstens vier Nachkommastellen)
  const zi = retry(() => { const i = randInt(rng, 0, items.length - 1); const v = vals[i]; const d = Math.abs(v * 1e4 - Math.round(v * 1e4)); return d < 1e-6 && items[i][1] !== 1 ? i : null; });
  const [zp, zq] = items[zi];
  const zv = vals[zi];
  const texts = retry(() => {
    const shuffled = shuffle(rng, items.map((_, i) => i));
    const answer = order.map((i) => shuffled.indexOf(i));
    return answer.every((v, i) => v === i) ? null : { shuffled, answer };
  });
  const { shuffled, answer } = texts;
  const cards = shuffled.map((i) => $(items[i][1] === 1 ? (items[i][0] === 1 ? "x" : `x^{${items[i][0]}}`) : powQ(items[i][0], items[i][1])));
  const wrongOrder = [...order].reverse().map((i) => shuffled.indexOf(i));
  const xText = small ? `1/${base}` : String(base);
  const direction = asc ? "vom kleinsten zum größten Wert" : "vom größten zum kleinsten Wert";
  const xTex = small ? `\\frac{1}{${base}}` : String(base);
  return {
    steps: [
      { ...step(`Berechne ${name}(${xText}).`, [
        mathC(`${name}(x) = ${powQ(zp, zq)}`),
        mathOf([`${name}\\left(${xTex}\\right) = `, num(zv)]),
      ], small ? `Im Exponenten steht ${zp}/${zq}. Zieh die ${nth(zq)} aus Zähler und Nenner getrennt.` : zp === 1 ? `Im Exponenten steht ${zp}/${zq}. Welche Wurzel gehört zum Nenner ${zq}?` : `Im Exponenten steht ${zp}/${zq}. Was machst du zuerst mit ${base}?`, `${name}(${xText}) = ${t(zv)}`, (() => {
        const rb = Math.round(base ** (1 / zq));
        const lines = [wc("Wurzel und Potenz trennen", `Im Exponenten ${zp}/${zq} steht der Nenner ${zq} für die ${nth(zq)} und der Zähler ${zp} für die Potenz. Zuerst die Wurzel, dann hoch ${zp}.`, `${name}(${xText}) = ${small ? `(1/${base})` : base}^(${zp}/${zq})`)];
        if (small) {
          lines.push(wc("Wurzel aus Zähler und Nenner", `Bei einem Bruch ziehst du die ${nth(zq)} aus Zähler und Nenner einzeln.`, `${rt(zq)}(1/${base}) = ${rt(zq)}1 / ${rt(zq)}${base} = 1/${rb}`));
          if (zp !== 1) lines.push(wc("Hoch rechnen", `Der Bruch wird hoch ${zp} gerechnet: Zähler und Nenner einzeln.`, `(1/${rb})^${zp} = 1/${rb ** zp} = ${t(zv)}`));
          else lines.push(wc("Ergebnis", "Als Dezimalzahl:", `1/${rb} = ${t(zv)}`));
        } else {
          lines.push(wc("Wurzel ziehen", `Welche Zahl ergibt ${zq === 2 ? "mit sich selbst malgenommen" : `${zq}-mal als Faktor`} ${base}?`, `${rt(zq)}${base} = ${rb}`));
          if (zp !== 1) lines.push(wc("Hoch rechnen", `Rechne das Ergebnis hoch ${zp}.`, `${rb}^${zp} = ${t(zv)}`));
        }
        return lines;
      })()), ...(zp !== 1 ? (() => {
        const rb = Math.round(base ** (1 / zq));
        const wq = zq === 2 ? "Quadratwurzel" : zq === 3 ? "dritte Wurzel" : "vierte Wurzel";
        return { hintRetry: small
          ? `Ziehe die ${wq} aus Zähler und Nenner: ${rt(zq)}1 = 1, ${rt(zq)}${base} = ${rb}. Was ergibt (1/${rb})^${zp}?`
          : `Die ${wq} aus ${base} ist ${rb}. Was machst du dann mit dieser Zahl?` };
      })() : {}) },
      step(`Ordne die Werte bei x = ${xText} ${direction}.`, [
        { t: "sort", items: cards, answer, direction, mistakes: [{ order: wrongOrder, message: small ? "Für x zwischen 0 und 1 ist es andersherum: Probiere x = 1/4 mit q = 2: (1/4)² = 1/16 ist kleiner als 1/4." : "Genau andersherum. Vergleiche die Werte an der Stelle selbst." }] },
      ], `Setze die Werte bei x = ${xText} ein. Wie wirkt ein größerer Exponent auf das Ergebnis?`,
      order.map((i) => `${qLab(items[i][0], items[i][1])} = ${t(vals[i])}`).join(", "),
      order.map((i) => wl(qLab(items[i][0], items[i][1]), `= ${t(vals[i])}`))),
    ],
  };
}

// ===========================================================================
// wurzelfkt-term-bestimmen

function termBestimmen(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level === 1) {
    const n = pick(rng, [2, 2, 2, 3, 4]);
    const x0 = pick(rng, n === 2 ? [4, 9, 16, 25, 36, 49, 64, 81, 100] : n === 3 ? [8, 27, 64, 125] : [16, 81, 256]);
    const y = rootOf(x0, n);
    const asTable = coin(rng);
    return {
      steps: [
        step("Setze P in die Funktionsgleichung ein.", [
          mathC(`${name}(x) = x^{q}`),
          asTable ? { t: "table", head: [["x"], [String(x0)]], rows: [[[name + "(x)"], [String(y)]]], rowHeads: true } : text(`Der Punkt P(${x0} | ${y}) liegt auf dem Graphen.`),
          mathOf([num(x0), "^{q} = ", num(y)]),
        ], `Der Punkt P hat x = ${x0} und y = ${y}. Welche Zahl setzt du für x ein?`, `${x0}^q = ${y}`, [
          wc("Punkt ablesen", `Der Punkt P(${x0} | ${y}) liegt auf dem Graphen. Das heißt: Bei x = ${x0} ist der Funktionswert ${y}.`, `${name}(${x0}) = ${y}`),
          wc("In die Funktionsgleichung einsetzen", `In ${name}(x) = x^q ersetzt du x durch ${x0} und ${name}(x) durch ${y}.`, `${x0}^q = ${y}`),
        ]),
        step("Bestimme q.", [mathC(`${x0}^{q} = ${y}`), {
          t: "math", tex: "q = \\frac{\\slot{0}}{\\slot{1}}",
          slots: [
            { gap: "number", answer: 1, signed: true, width: 3, mistakes: [mk(n, `Setze prüfend ein: ${x0}^${n} ist nicht ${y}. Der Exponent macht aus ${x0} die kleinere Zahl ${y}.`, `Du hast ${y}^${n} = ${x0} umgedreht gelesen.`, "q.umgekehrt", { row: 1, short: "Der Zähler des Exponenten ist 1." })] },
            { gap: "number", answer: n, signed: true, width: 3 },
          ],
          groups: [{ kind: "frac", num: 0, den: 1, value: [1, n], reduce: "remark" }],
        }],
          `Welche Potenz von ${y} ergibt ${x0}? Oder: Welche Wurzel aus ${x0} ergibt ${y}?`,
          `${y}${n === 2 ? "²" : n === 3 ? "³" : "⁴"} = ${x0}, also ist ${y} die ${n}. Wurzel aus ${x0}: q = 1/${n}`, [
            wl("Wurzel", `${y}^${n} = ${x0}, also ${x0}^(1/${n}) = ${y}.`),
            wl("Exponent", `q = 1/${n}`),
          ]),
      ],
    };
  }
  if (level === 2) {
    const { b0, k, j } = retry(() => {
      const b0 = pick(rng, [2, 3, 4, 5, 6]);
      const k = pick(rng, [2, 3, 4]);
      const j = pick(rng, [2, 3, 4, 5]);
      const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
      return gcd(j, k) === 1 && b0 ** (2 * k) <= 1000 && b0 ** (2 * j) <= 10000 && j !== k ? { b0, k, j } : null;
    });
    const x0 = b0 ** k, y = b0 ** j;
    const x1 = b0 ** (2 * k), y1 = b0 ** (2 * j);
    const vm1 = [mk(j, "Schau genau hin: Die erste Potenz gehört zu x.", "Du hast die Hochzahlen vertauscht.", "hochzahl.vertauscht")];
    return {
      steps: [
        step(`Schreibe x und y von P(${x0} | ${y}) als Potenzen von ${b0}.`, [
          mathC(`${name}(x) = x^{q}`),
          ...(coin(rng) ? [{ t: "table", head: [["x"], [String(x0)]], rows: [[[name + "(x)"], [String(y)]]], rowHeads: true } as Content] : []),
          mathOf([`${x0} = ${b0}^{`, num(k, { signed: false, decimal: false, width: 1, mistakes: vm1 }), `} \\qquad ${y} = ${b0}^{`, num(j, { signed: false, decimal: false, width: 1 }), "}"]),
        ], `Beginne mit x = ${x0}: Wie oft steht ${b0} als Faktor? Zähle danach genauso für y = ${y}.`, `${x0} = ${b0}^${k}, ${y} = ${b0}^${j}`, [
          wc("x-Wert als Potenz", `Frage dich: Wie oft muss ${b0} als Faktor vorkommen, damit ${x0} herauskommt? Zähle die Faktoren.`, `${Array(k).fill(b0).join(" · ")} = ${x0}`, `${x0} = ${b0}^${k}`),
          wc("y-Wert als Potenz", `Genauso beim y-Wert ${y}.`, `${Array(j).fill(b0).join(" · ")} = ${y}`, `${y} = ${b0}^${j}`),
        ]),
        step("Bestimme q.", [mathC(`(${b0}^{${k}})^{q} = ${b0}^{${j}}`), mathOf(["q = ", { frac: Q(j, k) }])],
          `Aus (${b0}^${k})^q soll ${b0}^${j} werden. Was gilt dann für die Hochzahlen ${k} und q?`,
          `${k} · q = ${j}, also q = ${j}/${k}`, [wl("Hochzahlen", `(${b0}^${k})^q = ${b0}^(${k}q) = ${b0}^${j}`), wl("Gleichsetzen", `${k}q = ${j}, also q = ${j}/${k}`)]),
        { ...step(`Berechne ${name}(${x1}).`, [mathC(`${name}(x) = ${powQ(j, k)}`), text(`${name}(${x1}) = `, num(y1, { mistakes: [mk(x1 * j / k, "Der Exponent ist keine Multiplikation.", "Du hast mit q multipliziert.", "q.mal")] }))],
          `Schreibe ${x1} als Potenz von ${b0}. Welche Hochzahl steht dann da?`, `${name}(${x1}) = ${y1}`, [
          wc("x-Wert als Potenz von " + b0, `Schreibe ${x1} als Potenz von ${b0}, weil du die Hochzahl dann leichter weiterrechnen kannst: ${x1} = ${x0} · ${x0} = ${b0}^${k} · ${b0}^${k}.`, `${x1} = ${b0}^${2 * k}`),
          wc("Potenz potenzieren", `Potenzen potenziert man, indem man die Hochzahlen multipliziert. ${2 * k} mal ${j}/${k} ergibt ${2 * j}.`, `${name}(${x1}) = (${b0}^${2 * k})^(${j}/${k}) = ${b0}^(${2 * k} · ${j}/${k}) = ${b0}^${2 * j}`),
          wc("Ausrechnen", `${b0}^${2 * j} bedeutet ${2 * j}-mal der Faktor ${b0}.`, `${b0}^${2 * j} = ${y1}`),
        ]), hintRetry: `${x1} ist ${b0}^${2 * k}, in (${b0}^${2 * k})^(${j}/${k}) steht also die Hochzahl ${2 * k}. Was machst du mit ihr?` },
      ],
    };
  }
  // Stufe 3: a und q aus zwei Punkten
  const { a, q, x1, x2 } = retry(() => {
    const [p, qq] = pick(rng, [[1, 2], [1, 2], [1, 3], [1, 4], [2, 3], [3, 2]] as [number, number][]);
    const a = pick(rng, [1, 2, 3, 4, -2, -3]);
    const x1 = pick(rng, [1, 4, 9, 16, 8, 27]);
    const d = pick(rng, [4, 8, 9, 16, 27]);
    const r1 = x1 ** (p / qq), r2 = (x1 * d) ** (p / qq);
    const ok = Math.abs(r1 - Math.round(r1)) < 1e-9 && Math.abs(r2 - Math.round(r2)) < 1e-9 && (d ** (p / qq) - Math.round(d ** (p / qq))) ** 2 < 1e-12 && x1 * d <= 500 && d ** (p / qq) > 1;
    return ok ? { a, q: Q(p, qq), x1, x2: x1 * d } : null;
  });
  const qv = q.n / q.d;
  const y1 = a * x1 ** qv, y2 = a * x2 ** qv;
  const yq = y2 / y1, xq = x2 / x1;
  return {
    steps: [
      step("Bilde die Quotienten.", [
        text(`A(${x1} | ${t(y1)}) und B(${x2} | ${t(y2)}) liegen auf dem Graphen von ${name}(x) = a · x^q.`),
        mathOf([`\\frac{y_B}{y_A} = `, num(yq, { mistakes: [mk(1 / yq, "Teile den y-Wert von B durch den y-Wert von A.", "Du hast die Quotienten andersherum gebildet.", "quotient.kehrwert")] }), `\\qquad \\frac{x_B}{x_A} = `, num(xq)]),
      ], `Teile y_B durch y_A: ${t(y2)} : ${t(y1)}. Welcher Faktor kürzt sich dabei?`, `${t(y2)} : ${t(y1)} = ${t(yq)}; ${x2} : ${x1} = ${t(xq)}`, [
        wc("Warum Quotienten?", "Beide Punkte liegen auf dem Graphen, es gilt y = a · x^q. Teilst du die beiden Gleichungen durch einander, kürzt sich der Faktor a heraus.", `(a · ${x2}^q) : (a · ${x1}^q) = (${x2} : ${x1})^q`),
        wc("y-Werte teilen", "Teile den y-Wert von B durch den y-Wert von A.", `${t(y2)} : ${t(y1)} = ${t(yq)}`),
        wc("x-Werte teilen", "Teile ebenso den x-Wert von B durch den x-Wert von A.", `${x2} : ${x1} = ${t(xq)}`),
      ]),
      step("Bestimme q.", [mathC(`${t(xq)}^{q} = ${t(yq)}`), mathOf(["q = ", { frac: q }])],
        `Welche Wurzel bzw. Potenz von ${t(xq)} ergibt ${t(yq)}?`, `${t(xq)}^q = ${t(yq)} ⇒ q = ${q.n}/${q.d}`, [
          wl("Quotient", `(x_B : x_A)^q = y_B : y_A, also ${t(xq)}^q = ${t(yq)}.`),
          wl("Exponent", `q = ${q.n}/${q.d}`),
        ]),
      { ...step("Gib die Funktionsgleichung an.", [mathOf([`${name}(x) = `, num(a, { mistakes: [mk(y1, `Das ist der y-Wert von A. Setze A in a · ${x1}^q = ${t(y1)} ein und löse nach a auf.`, "Du hast y_A als a übernommen.", "a.y-wert")] }), `\\cdot x^{`, { frac: q }, "}"])],
        `In a · x^q steht q = ${q.n}/${q.d}. Wie bekommst du a allein?`, `a · ${x1}^(${q.n}/${q.d}) = ${t(y1)} ⇒ a = ${t(a)}`, [
        wc("Punkt A einsetzen", `Setze A(${x1} | ${t(y1)}) und q = ${q.n}/${q.d} in ${name}(x) = a · x^q ein.`, `${t(y1)} = a · ${x1}^(${q.n}/${q.d})`),
        wc("Potenz berechnen", `Rechne die Potenz aus: Der Nenner ${q.d} steht für die ${q.d === 1 ? "" : nth(q.d)}${q.n !== 1 ? `, der Zähler ${q.n} für die Potenz` : ""}.`, `${x1}^(${q.n}/${q.d}) = ${t(x1 ** qv)}`, `${t(y1)} = a · ${t(x1 ** qv)}`),
        wc("Nach a auflösen", `Teile beide Seiten durch ${t(x1 ** qv)}.`, `a = ${t(y1)} : ${t(x1 ** qv)} = ${t(a)}`),
      ]), ...(Math.abs(x1 ** qv - 1) > 1e-9 && t(x1 ** qv) !== t(a) ? { hintRetry: `Rechne zuerst die Potenz aus: ${x1}^(${q.n}/${q.d}) = ${t(x1 ** qv)}. Dann steht a mal diese Zahl gleich ${t(y1)}.` } : {}) },
    ],
  };
}

// ===========================================================================
// wurzelfkt-sachkontext

const QUADRAT = [
  { what: "ein quadratisches Beet", unit: "m", as: [16, 25, 36, 49, 64, 81], ctx: "beet" },
  { what: "eine quadratische Wandfliese", unit: "cm", as: [100, 144, 225, 400], ctx: "fliese" },
  { what: "ein quadratisches Spielfeld", unit: "m", as: [100, 144, 225, 400, 900], ctx: "spielfeld" },
  { what: "eine quadratische Terrasse", unit: "m", as: [16, 25, 36, 49, 64], ctx: "terrasse" },
  { what: "ein quadratisches Foto", unit: "cm", as: [100, 144, 225, 400], ctx: "foto" },
  { what: "eine quadratische Bodenplatte", unit: "dm", as: [25, 36, 49, 64], ctx: "platte" },
  { what: "ein quadratisches Sitzkissen", unit: "cm", as: [1600, 1764, 2025], ctx: "kissen" },
  { what: "ein quadratisches Fenster", unit: "dm", as: [100, 121, 144], ctx: "fenster" },
];
const FALL = [
  { ctx: "Brücke", hs: [10, 20, 30, 45, 60], text: (h: number) => `Jemand lässt einen Stein von einer Brücke fallen. Fallhöhe: ${t(h)} m.` },
  { ctx: "Sprungturm", hs: [3, 5, 10], text: (h: number) => `Ein Ball fällt vom ${t(h)}-m-Sprungturm im Schwimmbad ins Wasser.` },
  { ctx: "Kran", hs: [20, 30, 45, 80, 100], text: (h: number) => `Auf einer Baustelle fällt ein Hammer von einem ${t(h)} m hohen Kran.` },
  { ctx: "Klippe", hs: [20, 30, 45, 60], text: (h: number) => `Ein Stein fällt von einer ${t(h)} m hohen Klippe an der Nordsee.` },
  { ctx: "Steinbruch", hs: [10, 20, 30, 45], text: (h: number) => `In einem Steinbruch löst sich ein Stein von einer ${t(h)} m hohen Wand.` },
  { ctx: "Aussichtsturm", hs: [20, 30, 45, 60], text: (h: number) => `Von einem ${t(h)} m hohen Aussichtsturm fällt ein Tannenzapfen.` },
  { ctx: "Hochhaus", hs: [20, 30, 45, 60, 80, 100], text: (h: number) => `Aus dem Fenster eines Hochhauses, ${t(h)} m über dem Boden, fällt ein Blumentopf.` },
];
const PENDEL = [
  { ctx: "Pendeluhr", who: "Das Pendel einer Standuhr", l: "Pendellänge", ls: [0.25, 0.5, 1] },
  { ctx: "Schaukel", who: "Eine Schaukel im Garten (als Pendel betrachtet)", l: "Seillänge", ls: [2, 4] },
  { ctx: "Kronleuchter", who: "Ein Kronleuchter im Foyer", l: "Kettenlänge", ls: [1, 2, 4] },
  { ctx: "Seil", who: "Ein Kletterseil in der Turnhalle", l: "Seillänge", ls: [4] },
  { ctx: "Glocke", who: "Ein Pendel im Physikraum", l: "Fadenlänge", ls: [0.25, 0.5, 1] },
  { ctx: "Lampe", who: "Eine Hängelampe über dem Esstisch (nach einem Stoß)", l: "Kabellänge", ls: [0.5, 1] },
  { ctx: "Schiffsschaukel", who: "Eine Schiffsschaukel auf dem Jahrmarkt (vereinfacht als Pendel)", l: "Aufhängungslänge", ls: [4] },
];
const PI = Math.PI;

function sachkontext(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, QUADRAT);
    const A = pick(rng, c.as);
    const a = Math.sqrt(A);
    const v = pick(rng, ["x", "A"]);
    return {
      intro: [text(`Für ${c.what} gilt: Die Kantenlänge hängt vom Flächeninhalt ab. Der Flächeninhalt sei ${v} (in ${c.unit}²).`)],
      context: c.ctx,
      steps: [
        step("Gib die Kantenlänge in Abhängigkeit vom Flächeninhalt an.", [text(`Kantenlänge (in ${c.unit}): k(${v}) = `, { gap: "term", answer: `√${v}`, vars: [v], roots: true, mistakes: [
          { term: `${v}/2`, message: "Die Kantenlänge ist nicht der halbe Flächeninhalt.", why: "Fläche = Kante · Kante, nicht 2 · Kante.", code: "quadrat.halb" },
          { term: `${v}²`, message: "Quadriert wird beim Flächeninhalt aus der Kante – hier ist es umgekehrt.", why: "Du hast die Kante aus der Fläche durch Quadrieren bestimmt.", code: "quadrat.quadriert" },
        ] })], "Fläche = Kante · Kante. Welche Rechnung macht das Quadrieren rückgängig?", `k(${v}) = √${v}`, [
          wc("Zusammenhang aufstellen", `Bei einem Quadrat ist der Flächeninhalt die Kantenlänge mal Kantenlänge. Nennst du die Kantenlänge k, so gilt:`, `${v} = k · k = k²`),
          wc("Nach der Kantenlänge auflösen", "Gesucht ist k, die Zahl, die quadriert den Flächeninhalt ergibt. Das Quadrieren machst du mit der Quadratwurzel rückgängig.", `k = √${v}`, `k(${v}) = √${v}`),
        ]),
        step(`Berechne die Kantenlänge bei einem Flächeninhalt von ${A} ${c.unit}².`, [text(`k(${A}) = `, num(a, { unit: c.unit, mistakes: [mk(A / 2, "Die Kante ist nicht die halbe Fläche.", "Du hast durch 2 geteilt.", "quadrat.halb")] }))],
          `Gesucht ist die Kantenlänge zu ${A} ${c.unit}². Welche Zahl mal sich selbst ergibt ${A}?`, `k(${A}) = √${A} = ${a} ${c.unit}`, [
          wc("Flächeninhalt einsetzen", `Setze den Flächeninhalt ${A} ${c.unit}² in k(${v}) = √${v} ein.`, `k(${A}) = √(${A} ${c.unit}²)`),
          wc("Wurzel ziehen", `Gesucht ist die Zahl, die mit sich selbst malgenommen ${A} ergibt.`, `${a}² = ${A}`, `k(${A}) = ${a} ${c.unit}`),
        ]),
      ],
    };
  }
  if (level === 2) {
    const f = pick(rng, FALL);
    const h = pick(rng, f.hs);
    const v = Math.sqrt(2 * 9.81 * h);
    const dec = coin(rng) ? 1 : 0;
    const four = coin(rng);
    const right = four ? "Um den Faktor 2" : "Um den Faktor √2 (etwa 1,4)";
    const wrong = four ? ["Um den Faktor 4", "Um den Faktor √2 (etwa 1,4)", "Um den Faktor 16"] : ["Um den Faktor 2", "Um den Faktor 4", "Sie bleibt gleich"];
    const msgs: Record<string, string> = four
      ? { [wrong[0]]: "Die Höhe steht unter der Wurzel: Vervierfacht sich h, verdoppelt sich v nur.", [wrong[1]]: "Der Faktor √2 gehört zur Verdopplung der Höhe. Welche Wurzel gehört zum Vierfachen?", [wrong[2]]: "Die Wurzel bremst das Wachstum: Der Faktor ist viel kleiner als 16." }
      : { [wrong[0]]: "Die Höhe steht unter der Wurzel: Verdoppeln unter der Wurzel bedeutet nur $\\sqrt{2}$-fach.", [wrong[1]]: "Verdoppelt man h, vervierfacht sich v nicht – die Wurzel bremst das Wachstum.", [wrong[2]]: "Eine größere Fallhöhe gibt mehr Geschwindigkeit." };
    return {
      // Skizze: Fallhöhe wie im Text, Geschwindigkeit nicht im Bild; Brücke mit Stein, sonst Wand mit Absprung (Ball nur beim Sprungturm)
      intro: [text(f.text(h)), keyless(fall({ scene: f.ctx === "Brücke" ? "bridge" : "balcony", object: f.ctx === "Sprungturm" ? "ball" : "stone", height: `${t(h)} m` })), text("Die Geschwindigkeit beim Aufprall ist v = √(2 · g · h) mit g = 9,81 m/s², h in m, v in m/s.")],
      context: f.ctx,
      steps: [
        { ...step(`Berechne v bei h = ${t(h)} m auf ${dec === 1 ? "Zehntel" : "ganze m/s"} gerundet.`, [text(`v = `, num(v, { round: dec, unit: "m/s", mistakes: [mk(2 * 9.81 * h, "Die Wurzel fehlt noch.", "Du hast 2 · g · h nicht radiziert.", "fall.wurzel"), mk(9.81 * h, "Der Faktor 2 steht unter der Wurzel.", "Du hast den Faktor 2 vergessen.", "fall.faktor2")] }))],
          `Setze die Fallhöhe ${t(h)} m in die Formel ein. Was steht dann unter der Wurzel?`, `v = √(2 · 9,81 · ${t(h)}) = √${t(Math.round(2 * 9.81 * h * 100) / 100)} ≈ ${t(Math.round(v * 10 ** dec) / 10 ** dec)} m/s`, [
          wc("Werte einsetzen", `Setze g = 9,81 m/s² und h = ${t(h)} m in die Formel ein.`, `v = √(2 · 9,81 · ${t(h)})`),
          wc("Radikand ausrechnen", "Rechne zuerst aus, was unter der Wurzel steht.", `2 · 9,81 · ${t(h)} = ${t(Math.round(2 * 9.81 * h * 100) / 100)}`),
          wc("Wurzel ziehen und runden", `Ziehe die Wurzel und runde auf ${dec === 1 ? "Zehntel" : "ganze m/s"}.`, `√${t(Math.round(2 * 9.81 * h * 100) / 100)} = ${(Math.round(v * 1e4) / 1e4).toString().replace(".", ",")}`, `v ≈ ${t(Math.round(v * 10 ** dec) / 10 ** dec)} m/s`),
        ]), hintRetry: `Rechne zuerst 2 · 9,81 = ${t(2 * 9.81)}. Was ergibt ${t(2 * 9.81)} · ${t(h)}?` },
        step(`Die Fallhöhe h wird ${four ? "vervierfacht" : "verdoppelt"}. Wie ändert sich die Geschwindigkeit v?`, [choice(rng, right, wrong, msgs)],
          `Wenn h ${four ? "viermal" : "doppelt"} so groß wird: Wächst v dann auch um den Faktor ${four ? "4" : "2"}? Was macht die Wurzel daraus?`,
          four ? "√(2 · 4h) = √4 · √(2h) = 2 · √(2h): Die Geschwindigkeit verdoppelt sich." : "√(2 · 2h) = √2 · √(2h): Die Geschwindigkeit wächst nur um den Faktor √2 ≈ 1,4.", [
          wc("Neue Höhe einsetzen", `Die neue Fallhöhe ist ${four ? "4" : "2"} · h. Setze sie in die Formel ein (g = 9,81 bleibt).`, `v = √(2 · g · ${four ? "4" : "2"}h)`),
          wc("Faktor aus der Wurzel ziehen", `Die Wurzel aus einem Produkt ist das Produkt der Wurzeln. Spalte den Faktor ${four ? "4" : "2"} ab.`, `√(${four ? "4" : "2"} · 2gh) = √${four ? "4" : "2"} · √(2gh)`),
          wc("Ergebnis", four ? "√4 ist 2. Die Geschwindigkeit ist doppelt so groß, obwohl die Höhe viermal so groß ist." : "√2 ist ungefähr 1,4. Die Geschwindigkeit ist nur etwa 1,4-mal so groß, obwohl die Höhe doppelt so groß ist.", four ? "√4 = 2" : "√2 ≈ 1,41"),
        ]),
      ],
    };
  }
  const p = pick(rng, PENDEL);
  const g = 9.81;
  const l = pick(rng, p.ls);
  const T = 2 * PI * Math.sqrt(l / g);
  const [kf, fac] = pick(rng, [[4, 2], [9, 3], [16, 4], [0.25, 0.5]] as [number, number][]);
  const safe = retry(() => { const T2 = pick(rng, [1, 1.5, 2, 2.5, 3]); const v = (g * T2 * T2) / (4 * PI * PI); const f = (v * 100) % 1; return f > 0.08 && f < 0.92 ? T2 : null; });
  const lz = (g * safe * safe) / (4 * PI * PI);
  return {
    intro: [keyLike(text(`${p.who} schwingt hin und her. Die Schwingungsdauer ist T = 2π · √(l/g) mit g = 9,81 m/s², ${p.l} $l$ in m, T in s.`), text(`${p.who} schwingt hin und her. Die Schwingungsdauer ist T = 2π · √(l/g) mit g = 9,81 m/s², ${p.l} l in m, T in s.`)), keyless(pendulum({ length: "l" }))],
    context: p.ctx,
    steps: [
      { ...step(`Berechne T bei l = ${t(l)} m auf Hundertstel gerundet.`, [text("T = ", num(T, { round: 2, unit: "s", mistakes: [mk(2 * PI * l / g, "Die Länge steht unter der Wurzel.", "Du hast die Wurzel nicht gezogen.", "pendel.wurzel"), mk(Math.sqrt(l / g), "Der Faktor 2π fehlt.", "Du hast 2π vergessen.", "pendel.2pi")] }))],
        `Setze l = ${t(l)} und g = 9,81 ein. Was steht unter der Wurzel?`, `T = 2π · √(${t(l)} : 9,81) ≈ ${t(Math.round(T * 100) / 100)} s`, [
        wc("Werte einsetzen", `Setze l = ${t(l)} m und g = 9,81 m/s² in die Formel ein.`, `T = 2π · √(${t(l)} : 9,81)`),
        wc("Unter der Wurzel", "Rechne zuerst den Bruch unter der Wurzel aus.", `${t(l)} : 9,81 = ${(Math.round(l / g * 1e5) / 1e5).toString().replace(".", ",")}`),
        wc("Wurzel ziehen", "Ziehe die Wurzel.", `√${(Math.round(l / g * 1e5) / 1e5).toString().replace(".", ",")} = ${(Math.round(Math.sqrt(l / g) * 1e5) / 1e5).toString().replace(".", ",")}`),
        wc("Mit 2π malnehmen und runden", "Nimm das Ergebnis mit 2π mal (π-Taste) und runde auf Hundertstel.", `T = 2π · ${(Math.round(Math.sqrt(l / g) * 1e5) / 1e5).toString().replace(".", ",")} ≈ ${t(Math.round(T * 100) / 100)} s`),
      ]), hintRetry: `Setze zuerst ein: ${t(l)} : 9,81 = ${(Math.round(l / g * 1e5) / 1e5).toString().replace(".", ",")}. Was machst du dann mit dieser Zahl?` },
      step(`${kf === 4 ? "Die Länge wird vervierfacht" : kf === 9 ? "Die Länge wird auf das Neunfache vergrößert" : kf === 16 ? "Die Länge wird auf das Sechzehnfache vergrößert" : "Die Länge wird auf ein Viertel verkürzt"}. Wie ändert sich T?`, [text(`T wird ${kf > 1 ? "" : ""}`, num(fac, { mistakes: [mk(kf, "Die Länge steht unter der Wurzel: T wächst nur um die Wurzel des Faktors.", `Du hast den Faktor ${t(kf)} für T übernommen.`, "pendel.faktor"), mk(Math.sqrt(kf) ** 2 / 2, "", "", "")].filter((x) => x.message) }), "-mal so groß.")],
        `Der Faktor ${t(kf)} steht unter der Wurzel. Welche Zahl ergibt mit sich selbst malgenommen ${t(kf)}?`, `√${t(kf)} = ${t(fac)}`, [
        wc("Neue Länge einsetzen", `Die neue Länge ist ${t(kf)} · l. Setze sie in die Formel ein.`, `T = 2π · √(${t(kf)} · l : g)`),
        wc("Faktor aus der Wurzel ziehen", `Die Wurzel aus einem Produkt ist das Produkt der Wurzeln. Spalte den Faktor ${t(kf)} ab.`, `T = 2π · √${t(kf)} · √(l : g)`),
        wc("Wurzel berechnen", `√${t(kf)} ist ${t(fac)}, denn ${t(fac)} · ${t(fac)} = ${t(kf)}.`, `√${t(kf)} = ${t(fac)}`),
        wc("Ergebnis", `Der Rest der Formel bleibt gleich: T wird ${t(fac)}-mal so groß.`, `T = 2π · ${t(fac)} · √(l : g) = ${t(fac)} · (2π · √(l : g))`),
      ]),
      { ...step(`Welche ${p.l} gehört zu T = ${t(safe)} s? Runde auf Hundertstel.`, [text("l = ", num(lz, { round: 2, unit: "m", mistakes: [mk(Math.sqrt(lz), "Die Gleichung muss erst quadriert werden.", "Du hast nicht nach l aufgelöst.", "pendel.quadrieren")] }))],
        `T = ${t(safe)} s ist gegeben. Womit machst du die Wurzel in 2π · √(l : g) rückgängig?`, `T² = 4π² · l : g ⇒ l = g · T² : (4π²) = ${t(Math.round(lz * 100) / 100)} m`, [
        wc("T einsetzen", `Setze T = ${t(safe)} s in die Formel ein.`, `${t(safe)} = 2π · √(l : 9,81)`),
        wc("Durch 2π teilen", "Teile beide Seiten durch 2π, damit die Wurzel allein steht.", `${t(safe)} : (2π) = √(l : 9,81)`, `${(Math.round(safe / (2 * PI) * 1e5) / 1e5).toString().replace(".", ",")} = √(l : 9,81)`),
        wc("Quadrieren", "Quadriere beide Seiten, das macht die Wurzel rückgängig.", `${(Math.round(safe / (2 * PI) * 1e5) / 1e5).toString().replace(".", ",")}² = l : 9,81`, `${(Math.round((safe / (2 * PI)) ** 2 * 1e5) / 1e5).toString().replace(".", ",")} = l : 9,81`),
        wc("Nach l auflösen", "Multipliziere beide Seiten mit 9,81 und runde auf Hundertstel.", `l = 9,81 · ${(Math.round((safe / (2 * PI)) ** 2 * 1e5) / 1e5).toString().replace(".", ",")} ≈ ${t(Math.round(lz * 100) / 100)} m`),
      ]), hintRetry: `Teile zuerst ${t(safe)} durch 2π: ${(Math.round(safe / (2 * PI) * 1e5) / 1e5).toString().replace(".", ",")}. Was machst du dann mit dieser Zahl?` },
    ],
  };
}

// ===========================================================================
// wurzelfkt-defmenge

/** Term q·x + p als TeX (Konstante zuerst bei negativem q: 6 − 2x) */
function linRad(q: number, p: number): string {
  if (q < 0 && p !== 0) return `${p}${q === -1 ? "-x" : `-${-q}x`}`;
  const qs = q === 1 ? "x" : q === -1 ? "-x" : `${q}x`;
  return p === 0 ? qs : `${qs}${p > 0 ? "+" : "-"}${Math.abs(p)}`;
}
const REL_GE = 0, REL_GT = 1, REL_LE = 2, REL_LT = 3;
/** Menge x rel r als Intervall-Text (Antwortschreibweise mit ASCII-Minus) */
const setOf = (rel: number, r: number) => (rel === REL_GE ? `[${r}; ∞[` : rel === REL_GT ? `]${r}; ∞[` : rel === REL_LE ? `]-∞; ${r}]` : `]-∞; ${r}[`);

function relMist(correct: number, why: Partial<Record<number, string>>, fallback: string): NonNullable<SelectGap["mistakes"]> {
  const out: NonNullable<SelectGap["mistakes"]> = [];
  for (let o = 0; o < RELS.length; o++) if (o !== correct) out.push({ option: o, message: why[o] ?? fallback, code: "defmenge.relation" });
  return out;
}

function defmenge(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  const even = pick(rng, [2, 2, 4, 6]);
  const intervalGap = (answer: string, mistakes: IntervalGap["mistakes"] = []): IntervalGap => ({ gap: "interval", answer, form: "interval", mistakes });
  if (level === 1) {
    const k = pick(rng, [1, 1, 2, 3, 0.5]);
    const c = pick(rng, [0, 0, -1, 2, -3, 1, 4]);
    const asPow = coin(rng) && k === 1 && c === 0;
    const kTex = k === 1 ? "" : texNum(k) + "\\cdot ";
    const core = asPow ? powQ(1, even) : `${kTex}${rootX(even)}`;
    const f = `${name}(x) = ${core}${c === 0 ? "" : c < 0 ? ` - ${-c}` : ` + ${c}`}`;
    return {
      steps: [
        { ...step("Der Radikand darf nicht negativ sein.", [mathC(f), mathOf(["x\\;", sel(RELS, REL_GE, relMist(REL_GE, { [REL_GT]: "Unter einer Wurzel darf 0 stehen: √0 = 0 ist definiert.", [REL_LE]: "Der Radikand darf nicht negativ sein – nicht nicht positiv.", [REL_LT]: "Negative Radikanden sind ausgeschlossen, nicht positive." }, "Es sind alle x erlaubt, bei denen der Radikand nicht negativ ist.")) as never, "\\;0"])],
          `Der Wurzelexponent ist ${even}. Was folgt daraus für Zahlen unter der Wurzel?`, "x ≥ 0 (unter einer Wurzel mit geradem Wurzelexponenten steht keine negative Zahl)", [
          wc("Radikand finden", `Der Radikand ist der Term unter der Wurzel. ${asPow ? `x^(1/${even}) bedeutet die ${even}. Wurzel aus x. ` : ""}Hier steht nur x darunter. Der Faktor und die Zahl außerhalb der Wurzel ändern nichts an der Frage, ob die Wurzel definiert ist.`),
          wc("Bedingung aufstellen", `Der Wurzelexponent ${even} ist gerade. Eine Zahl hoch ${even} ist nie negativ, also gibt es aus einer negativen Zahl keine ${even === 2 ? "Quadratwurzel" : `${even}. Wurzel`}. Die Null ist erlaubt, denn √0 = 0.`, "x ≥ 0"),
        ]) },
        step("Gib die Definitionsmenge als Intervall an.", [mathC(f), text("D = ", intervalGap("[0; ∞[", [
          { interval: "]0; ∞[", message: "Bei x = 0 ist die Wurzel definiert: √0 = 0. Der Randpunkt gehört dazu." },
          { interval: "]-∞; 0]", message: "Die Menge geht in die andere Richtung: Für welche x ist der Radikand nicht negativ?" },
        ]))],
          `Der Rand ist 0. Gehört die 0 dazu, wenn der Wurzelexponent ${even} gerade ist?`, "D = [0; ∞[", [wl("Ungleichung", "x ≥ 0"), wl("Intervall", "Alle Zahlen von 0 an gehören dazu, 0 selbst auch: [0; ∞[.")]),
      ],
    };
  }
  if (level === 2) {
    const a = retry(() => { const v = randInt(rng, -6, 6); return v === 0 ? null : v; }); // x − a
    const k = pick(rng, [1, 1, 2, 3]);
    const c = pick(rng, [0, 0, -1, 2, -3, 1]);
    const rad = linRad(1, -a);
    const radT = rad.replace(/-/g, "−");
    const kTex = k === 1 ? "" : String(k);
    const f = `${name}(x) = ${kTex}${rootX(even, rad)}${c === 0 ? "" : c < 0 ? ` - ${-c}` : ` + ${c}`}`;
    const relWhy: Partial<Record<number, string>> = { [REL_GT]: "Der Radikand darf 0 sein: Die Randstelle gehört dazu.", [REL_LE]: "Schau in die andere Richtung: Für welche x ist der Radikand nicht negativ?", [REL_LT]: "Schau in die andere Richtung: Für welche x ist der Radikand nicht negativ?" };
    return {
      steps: [
        { ...step("Der Radikand darf nicht negativ sein. Löse die Ungleichung.", [mathC(f), ineq("x", REL_GE, a, relMist(REL_GE, relWhy, "Es sind alle x erlaubt, bei denen der Radikand nicht negativ ist."), [mk(-a, `Setze ${radT} ≥ 0 an und löse nach x auf: Prüfe das Vorzeichen.`, `Du hast das Vorzeichen bei ${t(Math.abs(a))} nicht umgekehrt.`, "defmenge.vorzeichen", { row: 1, short: "Vorzeichen beim Auflösen umkehren." })])],
          `Der Radikand lautet ${radT}. Bei welchem x wird er 0?`, `${radT} ≥ 0 ⇒ x ≥ ${t(a)}`, [wl("Radikand", `${radT} ≥ 0`), wl("Lösen", `x ≥ ${t(a)}`)]), hintRetry: `Schreibe ${radT} ≥ 0 und bringe die Zahl auf die andere Seite. Dann steht die Grenze für x allein da.` },
        step("Gib die Definitionsmenge als Intervall an.", [mathC(f), text("D = ", intervalGap(`[${a}; ∞[`, [
          { interval: `]${a}; ∞[`, message: "Der Radikand darf 0 sein: Die Randstelle gehört dazu." },
          { interval: `]-∞; ${a}]`, message: "Die Menge geht in die andere Richtung." },
          { interval: `[${-a}; ∞[`, message: "Prüfe das Vorzeichen der Randstelle: Wo wird der Radikand 0?" },
        ]))],
          `Der Randpunkt liegt bei x = ${t(a)}. Gehört er zur Definitionsmenge?`, `D = [${t(a)}; ∞[`, [wl("Ungleichung", `x ≥ ${t(a)}`), wl("Intervall", `[${t(a)}; ∞[`)]),
      ],
    };
  }
  // Stufe 3: √(p − q·x), 1/√(…), √(q·x + p)
  const kind = pick(rng, ["neg", "neg", "inv", "pos", "invneg"] as const);
  const q = pick(rng, [2, 3, 4, 5]);
  const r = retry(() => { const v = randInt(rng, -4, 5); return v === 0 ? null : v; });
  const inv = kind === "inv" || kind === "invneg";
  const neg = kind === "neg" || kind === "invneg";
  const qq = neg ? -q : kind === "inv" ? 1 : q;
  const pp = kind === "inv" ? -r : neg ? q * r : -q * r;
  const rad = linRad(qq, pp);
  const radT = rad.replace(/-/g, "−");
  const relRad = inv ? REL_GT : REL_GE;
  // Lösung: qq·x + pp rel 0  ⇒  x rel' r (Zeichen dreht bei negativem qq)
  const relX = neg ? (inv ? REL_LT : REL_LE) : relRad;
  const f = `${name}(x) = ${inv ? `\\frac{1}{${rootX(2, rad)}}` : rootX(2, rad)}`;
  const radWhy: Partial<Record<number, string>> = inv
    ? { [REL_GE]: "Die Wurzel steht im Nenner: Dort darf nicht 0 herauskommen, der Radikand muss also > 0 sein.", [REL_LE]: "Der Radikand muss positiv sein, nicht negativ.", [REL_LT]: "Der Radikand muss positiv sein, nicht negativ." }
    : { [REL_GT]: "Unter der Wurzel darf 0 stehen: √0 = 0 ist definiert.", [REL_LE]: "Der Radikand darf nicht negativ sein.", [REL_LT]: "Der Radikand darf nicht negativ sein." };
  const xWhy: Partial<Record<number, string>> = neg
    ? { [relRad]: "Beim Teilen durch eine negative Zahl kehrt sich das Ungleichheitszeichen um." }
    : {};
  const other = inv ? relX === REL_GT ? REL_GE : REL_LE : relX === REL_GE ? REL_GT : REL_LT; // gleiche Richtung, anderer Rand
  xWhy[other] = inv ? "Bei einer Wurzel im Nenner ist der Randpunkt ausgeschlossen." : "Der Radikand darf 0 sein: Der Randpunkt gehört dazu.";
  const ans = setOf(relX, r);
  const closedWrong = setOf(inv ? (relX === REL_GT ? REL_GE : REL_LE) : (relX === REL_GE ? REL_GT : REL_LT), r);
  const flipped = setOf(neg ? relRad : relX === REL_GE ? REL_LE : relX === REL_GT ? REL_LT : relX === REL_LE ? REL_GE : REL_GT, r);
  return {
    steps: [
      { ...step("Wie muss der Radikand beschaffen sein?", [mathC(f), mathOf([`${rad}\\;`, sel(RELS, relRad, relMist(relRad, radWhy, "Überlege, welche Werte unter der Wurzel erlaubt sind.")) as never, "\\;0"])],
        inv ? `Die Wurzel steht im Nenner. Darf der Radikand ${radT} dann 0 sein?` : `Unter der Wurzel steht ${radT}. Darf der Radikand 0 sein?`, `${radT} ${RELS[relRad]} 0`, [
        wc("Radikand finden", `Der Radikand ist der Term unter der Wurzel: ${radT}.${inv ? " Die Wurzel steht im Nenner eines Bruchs." : ""}`, `${radT}`),
        wc("Bedingung aufstellen", inv ? "Der Radikand darf nicht negativ sein. Außerdem darf die Wurzel im Nenner nicht 0 sein, denn durch 0 darf man nicht teilen. Also muss der Radikand echt größer als 0 sein." : "Der Radikand darf nicht negativ sein. Er darf aber 0 sein, denn √0 = 0 ist definiert.", `${radT} ${RELS[relRad]} 0`),
      ]), hintRetry: inv ? `Im Term steht eine Wurzel im Nenner: 1 durch 0 ergibt keinen Wert. Prüfe dann, ob auch negative Zahlen unter der Wurzel stehen dürfen.` : `Rechne √0 aus. Kommt dabei eine Zahl heraus, oder ist die Wurzel nicht definiert?` },
      { ...step("Löse die Ungleichung.", [mathC(f), ineq("x", relX, r, relMist(relX, xWhy, "Löse nach x auf und achte auf das Zeichen."), [mk(-r, "Löse nach x auf: Prüfe das Vorzeichen.", undefined, "defmenge.vorzeichen", { row: 1, short: "Vorzeichen beim Auflösen prüfen." }), ...(pp !== 0 ? [mk(pp, "Teile auch durch den Faktor vor x.", "Du hast nur die Konstante auf die andere Seite gebracht.", "defmenge.nicht-geteilt", { row: 1, short: "Auch durch den Faktor vor x teilen." })].filter((x) => x.value !== r && x.value !== -r) : [])])],
        `${radT} enthält x mit dem Faktor ${qq}. Was musst du beim Auflösen mit dem Zeichen beachten?`,
        `${radT} ${RELS[relRad]} 0 ⇒ x ${RELS[relX]} ${t(r)}`, [wl("Umformen", `${radT} ${RELS[relRad]} 0`), wl("Lösen", `x ${RELS[relX]} ${t(r)}${neg ? " (Zeichen gedreht: Division durch eine negative Zahl)" : ""}`)]), hintRetry: neg ? `Forme ${radT} ${RELS[relRad]} 0 um: Bringe den x-Term auf die andere Seite: ${t(pp)} ${RELS[relRad]} ${t(-qq)}·x.` : `Forme ${radT} ${RELS[relRad]} 0 um und bringe die Zahl auf die andere Seite. Teile dann durch ${t(qq)}.` },
      step("Gib die Definitionsmenge als Intervall an.", [mathC(f), text("D = ", intervalGap(ans, [
        { interval: closedWrong, message: inv ? "Bei einer Wurzel im Nenner darf der Radikand nicht 0 sein: Die Randstelle gehört nicht dazu." : "Der Radikand darf 0 sein: Die Randstelle gehört dazu." },
        { interval: flipped, message: "Die Menge geht in die andere Richtung: Prüfe, für welche x der Radikand erlaubt ist." },
        { interval: setOf(relX, -r), message: "Prüfe das Vorzeichen der Randstelle." },
      ]))],
        inv ? `Der Faktor vor x ist ${qq}, die Wurzel steht im Nenner. Darf der Randpunkt dazugehören?` : `Der Faktor vor x ist ${qq}. Gehört der Randpunkt an der Nullstelle der Wurzel dazu?`, `D = ${ans.replace(/-/g, "−")}`, [wl("Ungleichung", `x ${RELS[relX]} ${t(r)}`), wl("Intervall", ans.replace(/-/g, "−"))]),
    ],
  };
}

export const wurzelBlocks: BlockDef[] = [
  blk("wurzelfkt-defmenge", defmenge),
  blk("wurzelfkt-werte-punktprobe", werte),
  blk("wurzelfkt-graph-zuordnen", graphZuordnen),
  blk("wurzelfkt-exponent-vergleich", exponentVergleich),
  blk("wurzelfkt-term-bestimmen", termBestimmen),
  blk("wurzelfkt-sachkontext", sachkontext),
];
void sel;
void coord;
