// Klasse 11 · Kapitel 4 Ableitung (4.4 Ableitungsregeln, 4.5 Tangenten und Normalen, 4.6 trigonometrische Funktionen, Streifzug).
// Siehe docs/AUFGABEN-LEITFADEN.md, docs/KATALOG-KLASSE-11.md und scratchpad k11/DESIGN-KAP4.md.
// Jede Funktion entsteht aus EINEM Term-Objekt (E, util-k11-k4b): Formel, Term-Feld-Lösung, Graph und Sollwerte stimmen so immer überein.
// 4.5 steht in util-k11-k4b-tangente.ts, 4.6 und der Streifzug in util-k11-k4b-trig.ts.

import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import { fall } from "@schule/luecken/src/content/sketchkit";
import type { BlockDef, Content, Inline, Level, Pt, Rng, SketchContent, SketchItem } from "../types";
import { quota } from "./util-common";
import { add, at as polyAt, derive, mul, scale, trim, type Poly } from "./util-k11-poly";
import { k11TangenteBlocks } from "./util-k11-k4b-tangente";
import { k11TrigBlocks } from "./util-k11-k4b-trig";
import {
  coin, coord, decimals, derivE, dOf, dollars as M, evalE, fnE, inpE, int, mis, num, nz, pick, pw, r6, randInt, retry, same, sample, sel, shuffle, slotMath, solset, step, substTerms, sup, t, termMistakes, text, texE, tg,
  windowOf, wl, wrongDerivs, clampRows, type Draft, type E, type Fmt, type TermMist, type WK,
} from "./util-k11-k4b";

const ALL: Level[] = [1, 2, 3];
type Step = Draft["steps"][number];

/** Term-Lücke mit Exponenten- und Bruch-Taste (gleiche Tasten in allen Feldern) */
const tf = (answer: string, v: string, o: Partial<Parameters<typeof tg>[1]> = {}) => tg(answer, { vars: [v], powers: true, fraction: true, ...o });
/** f(v) = … als Formel-Baustein */
const fLine = (f: E, v = "x", o: Fmt = {}, name = "f") => ({ t: "math", tex: `${name}(${v})=${texE(f, { v, ...o })}` }) as Content;
/** f′(v) = ☐ */
const dLine = (g: Inline, v = "x", name = "f") => slotMath(`${name}'(${v})=\\slot{0}`, [g as never]);
const pv = (v: string, n: number) => v + (n === 1 ? "" : sup(n));
const mn = (v: number | string) => String(v).replace(/-/g, "−");
/** Zahl mit Klammern, wenn negativ: „(−3)“ */
const par = (v: number) => (v < 0 ? `(${mn(v)})` : mn(v));
/** Funktionsname (Varianz) */
const FN = (rng: Rng) => pick(rng, ["f", "f", "g", "h"]);

// ===========================================================================
// 4.4 Ableitungsregeln

// ableitung-potenzregel --------------------------------------------------------------

function potenzregel(level: Level, rng: Rng): Draft {
  const vs = level === 1 ? ["x", "t", "z", "u", "s"] : level === 2 ? ["x", "t", "z", "u"] : ["x", "t", "z", "u", "s", "r"];
  const v = pick(rng, vs);
  const nm = FN(rng);
  const n = level === 1 ? randInt(rng, 3, 9) : level === 2 ? (coin(rng, 0.1) ? 1 : randInt(rng, 2, 10)) : randInt(rng, 9, 12);
  const f: E = [pw(1, n)];
  const d = dOf(f, { v });
  const expl = `${nm}′(${v}) = ${n > 1 ? n + " · " : ""}${n - 1 === 0 ? "1" : pv(v, n - 1)} = ${d.inp.replace(/-/g, "−")}.`;
  const worked = [
    wl("Regel", "Bei xⁿ kommt die Hochzahl als Faktor nach vorn, und die Hochzahl wird um 1 kleiner.", `(x^{n})'=n\\cdot x^{n-1}`),
    wl("Einsetzen", `Hier ist n = ${n}: Faktor ${n}, neue Hochzahl ${n} − 1 = ${n - 1}.`, `${nm}'(${v})=${d.tex}`),
  ];
  const hint = n === 1
    ? `In ${nm}(${v}) = ${v} steht keine Hochzahl. Was bleibt beim Ableiten davon übrig?`
    : `In ${nm}(${v}) = ${pv(v, n)} steht die Hochzahl ${n}. Was kommt als Faktor nach vorn, und welche Hochzahl bleibt danach?`;
  if (level === 1) {
    const g0 = int(n, { signed: false, mistakes: [mis(n - 1, "Der Faktor ist die alte Hochzahl.", `Du hast ${n - 1} eingetragen, das ist die neue Hochzahl.`, "potenz.faktor-neu", { tag: "neue Hochzahl als Faktor", short: "Faktor = alte Hochzahl.", row: 1 }), mis(1, "Die Hochzahl kommt als Faktor nach vorn.", "Hier fehlt der Faktor: Er ist die alte Hochzahl.", "potenz.faktor-eins", { tag: "kein Faktor", short: "Faktor = alte Hochzahl.", row: 0 })] });
    const g1 = int(n - 1, { signed: false, mistakes: [mis(n, "Die Hochzahl wird um 1 kleiner.", `Du hast ${n} stehen lassen.`, "potenz.exp-gleich", { tag: "Hochzahl nicht verringert", short: "Hochzahl um 1 verkleinern.", row: 1 }), mis(n + 1, "Die Hochzahl wird kleiner, nicht größer.", "Du hast 1 addiert statt subtrahiert.", "potenz.exp-plus", { tag: "Hochzahl größer", short: "Minus 1 rechnen.", row: 1 })] });
    const s1 = step("Bilde die Ableitung.", [fLine(f, v, {}, nm), slotMath(`${nm}'(${v})=\\slot{0}\\cdot ${v}^{\\slot{1}}`, [g0, g1])], hint, expl, worked);
    return { context: `potenz1 ${v}`, steps: [{ ...s1, hintRetry: `Der Faktor vor ${v} ist die alte Hochzahl ${n}. Rechne die neue Hochzahl mit ${n} − 1 aus.` }] };
  }
  const mist = termMistakes(f, { v }, ["exp", "factor", "swap", "lin"], 4, 1);
  const g = tf(d.inp, v, { mistakes: mist });
  const s = step("Bilde die Ableitung.", [fLine(f, v, {}, nm), dLine(g, v, nm)], hint, expl, worked);
  const sRetry = { ...s, hintRetry: n === 1
    ? `Die Hochzahl von ${v} ist eins; sie kommt als Faktor nach vorn. Welche Hochzahl bleibt danach?`
    : `Der Faktor der Ableitung ist die alte Hochzahl ${n}. Die neue Hochzahl entsteht mit ${n} − 1.` };
  const steps: Step[] = [sRetry];
  if (level === 2) {
    const recht = n === 1 ? `$${v}$` : `$${v}^{${n}}$`;
    const opts = n === 1 ? [recht, "$1$", `$${v}^{2}$`, "$0$"] : [recht, `$${v}^{${n - 1}}$`, `$${v}^{${n + 1}}$`, `$${n}${v}^{${n - 1}}$`];
    const order = shuffle(rng, opts);
    const why: Record<string, [string, string, string]> = n === 1 ? {
      "$1$": [`Die Ableitung von $${v}$ ist 1 – gesucht ist die Funktion, deren Ableitung 1 ist.`, "Die 1 ist die Ableitung, nicht die Funktion.", "Ableitung mit Funktion verwechselt"],
      [`$${v}^{2}$`]: [`Die Ableitung von $${v}^{2}$ ist $2${v}$, nicht 1.`, "Eine höhere Hochzahl ergibt einen anderen Faktor.", "falsche Hochzahl"],
      "$0$": ["0 ist die Ableitung einer Konstanten, nicht einer Funktion mit Steigung 1.", "Eine konstante Funktion hat überall die Steigung 0.", "Konstante als Funktion"],
    } : {
      [`$${v}^{${n - 1}}$`]: ["Zu tief: Beim Ableiten sinkt die Hochzahl um 1 – die Funktion hatte also eine um 1 größere Hochzahl.", "Du hast die Hochzahl der Ableitung stehen gelassen, statt sie wieder zu erhöhen.", "Hochzahl um 1 erhöhen"],
      [`$${v}^{${n + 1}}$`]: ["Zu hoch: Die Hochzahl der Funktion ist um 1 größer als die der Ableitung.", "Du hast die Hochzahl noch einmal erhöht statt sie rückgängig zu machen.", "Hochzahl der Funktion"],
      [`$${n}${v}^{${n - 1}}$`]: ["Das ist die Ableitung selbst. Gesucht ist die Funktion, deren Ableitung das ist.", "Du hast nicht rückwärts gedacht: Die Funktion hat die Hochzahl um 1 größer.", "Ableitung mit Funktion verwechselt"],
    };
    const s2 = step("Umkehrung: Welche Funktion hat diese Ableitung?", [{ t: "math", tex: `${nm}'(${v})=${d.tex}` }, { t: "choice", options: order, answer: [order.indexOf(recht)], mistakes: order.flatMap((o, i) => (o === recht ? [] : [{ option: i, message: why[o][0], why: why[o][1], tag: why[o][2], short: why[o][0], row: 0 }])) }],
      "Denke rückwärts: Die Hochzahl der Ableitung ist um 1 kleiner als die der Funktion, der Faktor ist die Hochzahl der Funktion.", n === 1 ? `Die Funktion ${v} hat die Ableitung 1.` : `Die Funktion ${v}^${n} hat die Ableitung ${n}${v}^${n - 1}.`, [
        n === 1
          ? wl("Rückwärts denken", `Die Ableitung ist 1, also hat die Funktion die Hochzahl 1: ${v}.`, `${v}\\to 1`)
          : wl("Rückwärts denken", `Die Hochzahl der Ableitung ist ${n - 1}, also hat die Funktion die Hochzahl ${n}. Der Faktor ${n} ist die Hochzahl der Funktion.`, `${v}^{${n}}\\to ${n}${v}^{${n - 1}}`),
      ]);
    steps.push({ ...s2, hintRetry: `Die Ableitung hat die Hochzahl ${n - 1}. Die gesuchte Funktion hatte vor dem Ableiten eine um 1 größere Hochzahl.` });
  }
  return { context: `potenz${level} ${v}`, steps };
}

// ableitung-faktor-summe -------------------------------------------------------------

const FRAC_COEFS = [0.25, 1 / 3, 0.5, 0.75, 0.2, 1.5, 2.5, -0.25, -0.5, -1 / 3, -1.5, -0.75];

function faktorSumme(level: Level, rng: Rng): Draft {
  let f: E = [];
  let dec = false;
  if (level === 1) {
    const [p, q] = sample(rng, [2, 3, 4, 5], 2).sort((a, b) => b - a);
    f = [pw(randInt(rng, 1, 6), p), pw(randInt(rng, 1, 6), q)];
    if (coin(rng, 0.25)) f[1] = pw(randInt(rng, 2, 6), 1);
  } else if (level === 2) {
    f = retry(() => {
      const count = randInt(rng, 3, 4);
      const top = randInt(rng, 3, 4);
      const exps = [top, ...sample(rng, Array.from({ length: top }, (_, i) => i), count - 1)].sort((a, b) => b - a);
      if (!exps.includes(0) && !exps.includes(1)) return null;
      return exps.map((e) => pw(nz(rng, -6, 6), e));
    });
  } else {
    f = retry(() => {
      const count = randInt(rng, 2, 3);
      const exps = sample(rng, [1, 2, 3, 4, 5], count).sort((a, b) => b - a);
      const terms = exps.map((e, i) => (i === 0 || coin(rng, 0.5) ? pw(pick(rng, FRAC_COEFS), e) : pw(nz(rng, -3, 3), e)));
      if (terms.some((tm) => !decimals(tm.c * tm.e, 2))) return null;
      if (!terms.some((tm) => tm.c % 1 !== 0)) return null;
      return terms;
    });
    dec = f.every((tm) => decimals(tm.c, 2)) && coin(rng);
  }
  const o: Fmt = { dec };
  const d = dOf(f, o);
  const tex = texE(f, o);
  const expl = `f′(x) = ${d.inp.replace(/-/g, "−")}.`;
  const worked: Step["worked"] = [
    wl("Gliedweise", "Faktor- und Summenregel: Jedes Glied wird einzeln abgeleitet, der Faktor bleibt stehen.", `f'(x)=${d.tex}`),
    ...(f.some((tm) => tm.e === 0) ? [wl("Konstante", "Ein Glied ohne x hat die Ableitung 0 und fällt weg.")] : []),
    ...(f.some((tm) => tm.e === 1) ? [wl("Lineares Glied", "Aus c · x wird c.")] : []),
  ];
  const hint = `Der Term hat ${f.length} Glieder mit den Hochzahlen ${f.map((tm) => tm.e).join(", ")}. Leite jedes einzeln ab${f.some((tm) => tm.e === 0) ? " und lass die Zahl ohne x weg" : ""}.`;
  if (level === 1) {
    const ord = ["erste", "zweite"];
    const steps: Step[] = f.map((tm, i) => {
      const dt = dOf([tm], o);
      const st = step(`Leite das ${ord[i]} Glied ab.`, [fLine(f, "x", o), slotMath(`\\left(${texE([tm], o)}\\right)'=\\slot{0}`, [tf(dt.inp, "x", { mistakes: termMistakes([tm], o, ["exp", "factor", "lin"], 4, i) })])],
        tm.e === 1
          ? `Im ${ord[i]}n Glied steht x mit dem Faktor ${mn(tm.c)}. Welcher Faktor bleibt beim Ableiten übrig?`
          : `Im ${ord[i]}n Glied steht x mit der Hochzahl ${tm.e}. Was kommt als Faktor nach vorn, und welche Hochzahl bleibt?`,
        `(${texE([tm], o).replace(/\^\{(\d+)\}/g, (_, n) => sup(Number(n)))})′ = ${dt.inp.replace(/-/g, "−")}.`,
        [wl(`${i + 1}. Glied`, tm.e === 1 ? `Aus c · x wird c: der Faktor ${mn(tm.c)} bleibt stehen.` : `Die Hochzahl ${tm.e} wird mit dem Faktor ${mn(tm.c)} multipliziert: ${mn(tm.c)} · ${tm.e} = ${mn(r6(tm.c * tm.e))}; die neue Hochzahl ist ${tm.e} − 1 = ${tm.e - 1}.`, `\\left(${texE([tm], o)}\\right)'=${dt.tex}`)]);
      return tm.e === 1 ? st : { ...st, hintRetry: `Der Faktor ${mn(tm.c)} bleibt stehen; die Hochzahl ${tm.e} kommt zusätzlich nach vorn. Rechne ${mn(tm.c)} · ${tm.e}.` };
    });
    const firstD = mn(dOf([f[0]], o).inp);
    steps.push({ ...step("Bilde die Ableitung der ganzen Funktion.", [fLine(f, "x", o), dLine(tf(d.inp, "x", { form: "combined", mistakes: termMistakes(f, o, ["exp", "factor", "lin", "drop"], 9, 0) }))], `Die Summe hat ${f.length} Glieder. Trage die Ableitungen der einzelnen Glieder zusammen${f.some((tm) => tm.e === 0) ? "; die Zahl ohne x entfällt" : ""}.`, expl, worked), hintRetry: `Das erste Glied ergibt abgeleitet ${firstD}. Hänge die Ableitung des zweiten Glieds mit seinem Vorzeichen an.` });
    return { context: "fs1", steps };
  }
  const g = tf(d.inp, "x", { form: "combined", mistakes: termMistakes(f, o, ["exp", "factor", "const", "lin", "drop"], 10, 0) });
  void tex;
  const s = step("Bilde die Ableitung.", [fLine(f, "x", o), dLine(g)], hint, expl, worked);
  const sRetry = { ...s, hintRetry: `Das erste Glied ergibt abgeleitet $${dOf([f[0]], o).tex}$. Leite die übrigen Glieder genauso ab.` };
  const steps: Step[] = [sRetry];
  if (level === 2) {
    const right = "Weil sich bei einer Summe die Steigungen der einzelnen Glieder addieren.";
    const wrongs = [
      "Weil jedes Glied dieselbe Hochzahl haben muss.",
      "Weil man die Summe zuerst ausmultiplizieren muss.",
      "Weil die Faktoren vor den Gliedern verschwinden.",
    ];
    const order = shuffle(rng, [right, ...wrongs]);
    const mw: Record<string, [string, string, string]> = {
      [wrongs[0]]: ["Die Glieder dürfen verschiedene Hochzahlen haben; abgeleitet wird trotzdem jedes für sich.", "Du nimmst an, dass alle Glieder gleich aussehen müssen.", "verschiedene Hochzahlen"],
      [wrongs[1]]: ["Eine Summe ist bereits ausmultipliziert; die Summenregel erlaubt das gliedweise Ableiten direkt.", "Du willst erst zusammenfassen, obwohl schon eine Summe dasteht.", "Summe schon zusammengefasst"],
      [wrongs[2]]: ["Faktoren bleiben beim Ableiten stehen – sie verschwinden nicht.", "Du verwechselst Faktorregel und Konstantenregel.", "Faktor bleibt stehen"],
    };
    steps.push(step("Warum darf man die Glieder einzeln ableiten?", [{ t: "math", tex: `f(x)=${texE(f, o)}` }, { t: "choice", options: order, answer: [order.indexOf(right)], mistakes: order.flatMap((w, i) => (w === right ? [] : [{ option: i, message: mw[w][0], why: mw[w][1], tag: mw[w][2], short: mw[w][0], row: 0 }])) }],
      `Prüfe an den Gliedern mit den Hochzahlen ${f.map((tm) => tm.e).join(", ")}: Wie hängt die Steigung der Summe mit den Steigungen der einzelnen Glieder zusammen?`, "Weil sich bei einer Summe die Steigungen der Glieder addieren (Summenregel).", [
        wl("Summenregel", "Für h(x) = f(x) + g(x) gilt h′(x) = f′(x) + g′(x): Die Steigungen addieren sich."),
      ]));
  }
  return { context: `fs${level}`, steps };
}

// ableitung-negative-exponenten ------------------------------------------------------

function negExp(level: Level, rng: Rng): Draft {
  const v = pick(rng, level === 1 ? ["x", "t", "z", "u", "s"] : ["x", "x", "t", "z"]);
  if (level === 1) {
    const n = randInt(rng, 1, 8);
    const nm = FN(rng);
    const f: E = [pw(1, -n)];
    const d = dOf(f, { v, neg: "pow" });
    const g0 = num(-n, { decimal: false, mistakes: [mis(n, "Die Hochzahl kommt mit ihrem Vorzeichen nach vorn.", "Du hast den Faktor positiv geschrieben.", "neg.vorzeichen", { tag: "Vorzeichen", short: "Negative Hochzahl = negativer Faktor.", row: 1 })] });
    const g1 = num(-n - 1, { decimal: false, mistakes: [mis(-n + 1, "Die Hochzahl wird um 1 kleiner: bei −" + n + " ist das −" + (n + 1) + ".", "Du hast eins dazugezählt statt abgezogen.", "neg.exp-groesser", { tag: "Hochzahl größer", short: "Minus 1 – auch bei negativer Hochzahl.", row: 1 }), mis(-n, "Die Hochzahl wird um 1 kleiner.", "Du hast die alte Hochzahl stehen lassen.", "neg.exp-gleich", { tag: "Hochzahl nicht verringert", short: "Hochzahl um 1 verkleinern.", row: 1 })] });
    return { context: `neg1 ${v}`, steps: [{ ...step("Bilde die Ableitung.", [fLine(f, v, { neg: "pow" }, nm), slotMath(`${nm}'(${v})=\\slot{0}\\cdot ${v}^{\\slot{1}}`, [g0, g1])],
      `In ${nm}(${v}) = ${pv(v, -n)} steckt eine negative Hochzahl. Was kommt als Faktor nach vorn, und wie wird die Hochzahl danach?`, `${nm}′(${v}) = ${mn(-n)} · ${v}^${mn(-n - 1)}.`, [
        wl("Regel", "Die Potenzregel gilt auch, wenn die Hochzahl negativ ist: Faktor = alte Hochzahl, neue Hochzahl = alte − 1.", `(x^{n})'=n\\cdot x^{n-1}`),
        wl("Einsetzen", `n = ${mn(-n)}: Faktor ${mn(-n)}, neue Hochzahl ${mn(-n)} − 1 = ${mn(-n - 1)}.`, `${nm}'(${v})=${d.tex}`),
      ]), hintRetry: `In ${nm}(${v}) = ${pv(v, -n)} ist die Hochzahl negativ. Der ganze Exponent kommt mit Vorzeichen als Faktor nach vorn, die neue Hochzahl ist um 1 kleiner.` }] };
  }
  if (level === 2) {
    const n = randInt(rng, 1, 6);
    const c = pick(rng, [1, 2, 3, 4, 5, -1, -2, -3]);
    const f: E = [pw(c, -n)];
    const d = dOf(f, { v, neg: "pow" });
    const g1 = num(c, { decimal: false, mistakes: [] });
    const g2 = num(-n, { decimal: false, mistakes: [mis(n, "Ein Bruch mit x im Nenner hat eine negative Hochzahl.", `1/${pv(v, n)} ist ${v} hoch −${n}.`, "neg.nenner-positiv", { tag: "Hochzahl positiv", short: "x im Nenner = negative Hochzahl.", row: 0 })] });
    const s1 = step("Schreibe als Potenz.", [fLine(f, v, { neg: "frac" }), slotMath(`f(${v})=\\slot{0}\\cdot ${v}^{\\slot{1}}`, [g1, g2])],
      `Der Bruch hat ${pv(v, n)} im Nenner und soll als Potenz von ${v} geschrieben werden. Welche Hochzahl h macht aus ${v} hoch h wieder 1/${pv(v, n)}?`, `f(${v}) = ${mn(c)} · ${v}^${mn(-n)}.`, [wl("Umschreiben", `Der Bruch mit ${v}${n > 1 ? sup(n) : ""} im Nenner ist eine Potenz mit negativer Hochzahl.`, `\\frac{1}{${v}^{${n}}}=${v}^{-${n}}`)]);
    const mist = termMistakes(f, { v, neg: "pow" }, ["exp", "sign", "bigger"], 4, 1);
    const s2 = step("Bilde die Ableitung.", [fLine(f, v, { neg: "frac" }), dLine(tf(d.inp, v, { mistakes: mist }), v)],
      `In ${mn(c)} · ${pv(v, -n)} ist die Hochzahl ${mn(-n)}. Was kommt als Faktor nach vorn, und welche Hochzahl bleibt?`, `f′(${v}) = ${d.inp.replace(/-/g, "−")}.`, [
        wl("Potenzregel", `Faktor ${mn(-n)} kommt nach vorn, die Hochzahl wird ${mn(-n)} − 1 = ${mn(-n - 1)}.`, `f'(${v})=${d.tex}`),
        wl("Schreibweise", "Die Ableitung darf als Potenz oder als Bruch geschrieben werden.")]);
    return { context: `neg2 ${v}`, steps: [
      s1,
      { ...s2, hintRetry: `Die Hochzahl ${mn(-n)} kommt als Faktor nach vorn, zusammen mit ${mn(c)}: ${par(c)} · ${par(-n)}. Danach wird die Hochzahl um 1 kleiner.` },
    ] };
  }
  const f: E = (() => {
    const n = randInt(rng, 1, 4);
    const pows = sample(rng, [1, 2, 3], randInt(rng, 1, 2)).sort((a, b) => b - a);
    return [pw(nz(rng, -5, 5), -n), ...pows.map((p) => pw(pick(rng, p === 1 ? [1, -1, 2, -2, 3] : [1, -1, 2, 3]), p))];
  })();
  const d = dOf(f, { v, neg: "pow" });
  const mist = termMistakes(f, { v, neg: "pow" }, ["exp", "sign", "bigger", "factor", "lin"], 5, 0);
  return { context: "neg3", steps: [{ ...step("Bilde die Ableitung.", [fLine(f, v, { neg: "frac" }), dLine(tf(d.inp, v, { mistakes: mist }), v)],
    `Im ersten Glied steht ${mn(f[0].c)}/${pv(v, Math.abs(f[0].e))}. Schreibe diesen Bruch als Potenz mit negativer Hochzahl und leite dann ${f.length === 2 ? "beide Glieder" : `alle ${f.length} Glieder`} ab.`, `f′(${v}) = ${d.inp.replace(/-/g, "−")}.`, [
      wl("Umschreiben", "Bruchterme mit x im Nenner sind Potenzen mit negativer Hochzahl.", `\\frac{c}{x^{n}}=c\\cdot x^{-n}`),
      wl("Gliedweise ableiten", "Jedes Glied mit der Potenzregel ableiten.", `f'(${v})=${d.tex}`),
    ]), hintRetry: `Schreibe zuerst ${mn(f[0].c)}/${pv(v, Math.abs(f[0].e))} als ${mn(f[0].c)} · ${v}^${mn(f[0].e)}. Leite danach alle Glieder einzeln ab.` }] };
}

// ableitung-wurzel ---------------------------------------------------------------------

const RT = { roots: true, fraction: true, powers: true };

function expChoice(rng: Rng, correct: string, wrongs: { text: string; message: string; why: string; tag: string }[]): Content {
  const uniq = wrongs.filter((w, i) => w.text !== correct && wrongs.findIndex((x) => x.text === w.text) === i).slice(0, 4);
  const all = shuffle(rng, [{ text: correct, ok: true }, ...uniq.map((w) => ({ text: w.text, ok: false, w }))]);
  return {
    t: "choice", options: all.map((o) => o.text), answer: [all.findIndex((o) => o.ok)],
    mistakes: all.flatMap((o, i) => ("w" in o && o.w ? [{ option: i, message: o.w.message, why: o.w.why, tag: o.w.tag, short: o.w.message, row: 0 }] : [])),
  } as Content;
}

function wurzel(level: Level, rng: Rng): Draft {
  const v = pick(rng, level === 1 ? ["x", "t", "z"] : ["x", "x", "t"]);
  const nm = FN(rng);
  const rootWorked = (d: ReturnType<typeof dOf>, cs?: string) => [
    wl("Als Potenz schreiben", `Die Wurzel √${v} ist ${v}^(1/2).`, `\\sqrt{${v}}=${v}^{\\frac{1}{2}}`),
    wl("Potenzregel", `Der Faktor ½ kommt nach vorn, die Hochzahl wird ½ − 1 = −½. Und ${v}^(−1/2) ist 1 : √${v}.`, `\\left(${v}^{\\frac{1}{2}}\\right)'=\\frac{1}{2}${v}^{-\\frac{1}{2}}=\\frac{1}{2\\sqrt{${v}}}`),
    ...(cs ? [wl("Faktoren", cs)] : []),
    wl("Ergebnis", `${nm}′(${v}) = ${mn(d.inp)}.`, `${nm}'(${v})=${d.tex}`),
  ];
  if (level <= 2) {
    const c = pick(rng, level === 1 ? [1, 2, 3, 4, 6, 8, 10, -1, -2, -4] : [1, 2, 3, 4, 6, -1, -2]);
    const a = Math.abs(c), s = c < 0 ? "-" : "";
    const f: E = level === 1 ? [pw(c, 0.5)] : (() => { const n = pick(rng, [2, 3]); return [pw(c, 0.5), pw(nz(rng, -3, 3), n)]; })();
    const d = dOf(f, { v });
    const rest = f.slice(1);
    const restD = derivE(rest);
    // gezielte Fehler für das Wurzelglied
    const build = (sq: E[number]) => inpE([sq, ...restD], { v });
    const mist: TermMist[] = [
      { term: build(pw(c / 2, 0.5)), message: `Steht √${v} im Nenner? Schreibe 1/(2√${v}) mit Klammer.`, why: `Du hast ${t(c / 2)}√${v} geschrieben: Die Wurzel steht im Zähler. Aus ${v}^(1/2) wird aber ${v}^(−1/2) – das ist 1 : √${v}.`, tag: "Wurzel im Zähler", short: "Die Hochzahl wird −½: √x steht im Nenner.", code: "wurzel.zaehler", row: 1 },
      { term: build(pw(c, -0.5)), message: `Der Faktor ½ vor ${v}^(−½) fehlt.`, why: "Die Hochzahl ½ kommt als Faktor nach vorn: ½ · c.", tag: "Faktor ½ fehlt", short: "Der Faktor ½ kommt nach vorn.", code: "wurzel.halb-fehlt", row: 1 },
      { term: build(pw(2 * c, 0.5)), message: "Der Exponent ½ wird als Faktor nach vorn gestellt: ½, nicht 2.", why: "Du hast mit 2 multipliziert statt durch 2 geteilt.", tag: "mit 2 multipliziert", short: "Faktor ½, nicht 2.", code: "wurzel.mal-zwei", row: 1 },
      { term: build(pw(c / 2, -1)), message: `Die Wurzel ist im Nenner geblieben: 2√${v}, nicht 2${v}.`, why: `Im Nenner steht √${v}, nicht ${v}.`, tag: "Wurzel verloren", short: "Im Nenner bleibt die Wurzel.", code: "wurzel.nenner-ohne-wurzel", row: 1 },
    ];
    void a; void s;
    const rootOf = `${c === 1 ? "" : c === -1 ? "−" : c}√${v}`;
    const hintS1 = `Schreibe √${v} als ${v} hoch h und prüfe: ${v}^h · ${v}^h muss ${v}¹ ergeben.${c === 1 ? "" : ` Der Faktor ${mn(c)} davor bleibt.`}`;
    const hintS2 = `Der Faktor vor der Wurzel ist ${mn(c)}. Nutze die Hochzahl aus Schritt 1 und leite${rest.length ? " auch das zweite Glied" : ""} ab.`;
    const wrongsExp = [
      { text: `${v}^(1/2)`, message: "", why: "", tag: "" },
    ];
    void wrongsExp;
    const choose = expChoice(rng, `${v}^(1/2)`, [
      { text: `${v}²`, message: "Die Wurzel entspricht der Hochzahl ½, nicht 2.", why: "Quadrieren und Wurzelziehen sind Umkehrungen.", tag: "Quadrat statt Wurzel" },
      { text: `${v}^(−1/2)`, message: `${v}^(−½) ist 1 : √${v}.`, why: "Eine negative Hochzahl bedeutet den Kehrwert.", tag: "negative Hochzahl" },
      { text: `${v}^(1/3)`, message: "Das wäre die dritte Wurzel.", why: "Die Quadratwurzel hat die Hochzahl ½.", tag: "dritte Wurzel" },
    ]);
    const s1 = step("Schreibe die Wurzel als Potenz.", [{ t: "math", tex: `${nm}(${v})=${texE(f, { v })}` }, text(`${level === 1 ? `Welche Hochzahl hat ${v} in ${mn(rootOf)}?` : `Welche Hochzahl hat ${v} in der Wurzel √${v}?`}`), choose], hintS1, `√${v} = ${v}^(1/2).`, rootWorked(d).slice(0, 1));
    const s2 = step("Bilde die Ableitung.", [{ t: "math", tex: `${nm}(${v})=${texE(f, { v })}` }, dLine(tf(d.inp, v, { ...RT, mistakes: mist.concat(level === 2 ? termMistakes(rest, { v }, ["exp", "factor"], 2, 1).map((m) => ({ ...m, term: inpE([...derivE(f.slice(0, 1)), ...wrongDerivs(rest, ["exp", "factor"])[0]?.d ?? restD], { v }) })) : []), }), v, nm)], hintS2, `${nm}′(${v}) = ${mn(d.inp)}.`, rootWorked(d, level === 1 ? `Der Faktor ${mn(c)} wird mit ½ multipliziert: ${mn(c)} · ½ = ${t(c / 2)}.` : `Wurzelglied: ${mn(c)} · ½ = ${t(c / 2)}. Potenzglied: ${mn(f[1].c)} · ${f[1].e} = ${mn(f[1].c * f[1].e)}.`).slice(1));
    return { context: `wurzel${level}`, steps: [s1, { ...s2, hintRetry: `Der Faktor ${mn(c)} bleibt stehen; ½ kommt zusätzlich nach vorn: ${mn(c)} · ½. Danach wird die Hochzahl um 1 kleiner.` }] };
  }
  const n = randInt(rng, 1, 3), k = pick(rng, [1, 2, 3, -1, -2, 4]);
  const f: E = [pw(k, n + 0.5)];
  const d = dOf(f, { v });
  const exps = [`${v}^(${2 * n + 1}/2)`, pv(v, n + 1), `${v}^(1/2)`, `${v}^(${2 * n - 1}/2)`, `${v}^(${2 * n + 3}/2)`, pv(v, n)];
  const choose = expChoice(rng, exps[0], exps.slice(1).map((tx) => ({ text: tx, message: `${pv(v, n)}√${v} ist ${v}^${n} · ${v}^(1/2): Die Hochzahlen werden addiert.`, why: `${n} + ½ = ${(2 * n + 1) / 2}.`, tag: "Hochzahlen falsch verbunden" })));
  const lead = `${pv(v, n)}√${v}`;
  const s1 = step("Schreibe als eine Potenz.", [{ t: "math", tex: `${nm}(${v})=${texE(f, { v })}` }, text(`Welche Hochzahl hat ${v}, wenn du ${lead} als eine Potenz von ${v} schreibst?`), choose], `In ${lead} stecken die Hochzahl ${n} und die Wurzel. Beim Zusammenschreiben werden die Hochzahlen addiert.`, `${lead} = ${v}^(${2 * n + 1}/2).`, [wl("Zusammenfassen", `${pv(v, n)} · ${v}^(1/2) = ${v}^(${n} + 1/2) = ${v}^(${2 * n + 1}/2).`)]);
  const s2 = step("Bilde die Ableitung.", [{ t: "math", tex: `${nm}(${v})=${texE(f, { v })}` }, dLine(tf(d.inp, v, { ...RT, mistakes: termMistakes(f, { v }, ["exp", "factor"], 3, 1) }), v, nm)], `Der Faktor vor der Potenz ist ${mn(k)}. Nutze die Hochzahl aus Schritt 1 und leite dann mit der Potenzregel ab.`, `${nm}′(${v}) = ${mn(d.inp)}.`, [
    wl("Potenzregel", `Hochzahl ${(2 * n + 1)}/2 kommt als Faktor nach vorn; die neue Hochzahl ist ${(2 * n + 1)}/2 − 1 = ${(2 * n - 1)}/2.`),
    wl("Zurück zur Wurzel", `${v}^(${2 * n - 1}/2) = ${n === 1 ? "" : pv(v, n - 1)}√${v}. Ergebnis: ${d.inp.replace(/-/g, "−")}.`, `f'(${v})=${d.tex}`),
  ]);
  return { context: "wurzel3", steps: [s1, { ...s2, hintRetry: `Der Faktor ${mn(k)} bleibt stehen. Die Hochzahl ${2 * n + 1}/2 kommt nach vorn: ${mn(k)} · ${2 * n + 1}/2.` }] };
}

// ableitung-umformen-vorab -------------------------------------------------------------

interface UType { tex: string; p: Poly; form: "combined" | "no-division"; wrong1: Poly[]; wrong1Msg: string; wrong2: Poly[]; ctx: string }
const pin = (p: Poly) => inpPoly(p);
const pt = (p: Poly) => texPoly(p);
const xb = (b: number) => `x${b < 0 ? "-" : "+"}${Math.abs(b)}`;

import { polyInput as inpPoly, polyTex as texPoly } from "./util-k11-poly";
import { texFixBlocks } from "./util-texfix";

function uTypes(level: Level, rng: Rng): UType {
  const X: Poly = [0, 1];
  if (level === 1) {
    const kind = pick(rng, ["xb", "kb", "xx", "axb", "kb2"]);
    const b = nz(rng, -5, 5);
    if (kind === "xb") { const p = mul(X, [b, 1]); return { tex: `x(${xb(b)})`, p, form: "combined", wrong1: [[b, 1, 1]], wrong1Msg: "Multipliziere jedes Glied der Klammer mit x.", wrong2: [[b, 1], [1]], ctx: "xb" }; }
    if (kind === "kb" || kind === "kb2") { const k = randInt(rng, 2, 5); const p = mul([k], [b, 1]); return { tex: kind === "kb" ? `${k}(${xb(b)})` : `(${xb(b)})\\cdot ${k}`, p, form: "combined", wrong1: [[b, k]], wrong1Msg: "Multipliziere jedes Glied der Klammer mit dem Faktor.", wrong2: [[k]], ctx: "kb" }; }
    if (kind === "xx") return { tex: "x\\cdot x", p: [0, 0, 1], form: "combined", wrong1: [[0, 2]], wrong1Msg: "x · x ist x², nicht 2x.", wrong2: [[1], [0, 2]], ctx: "xx" };
    const a = randInt(rng, 2, 4); return { tex: `${a}x(${xb(b)})`, p: mul([0, a], [b, 1]), form: "combined", wrong1: [[b, a, 1]], wrong1Msg: "Multipliziere jedes Glied der Klammer mit 2x.".replace("2x", `${a}x`), wrong2: [[0, a]], ctx: "axb" };
  }
  if (level === 2) {
    const kind = pick(rng, ["sq", "frac", "prod", "asq"]);
    if (kind === "sq") { const a = nz(rng, -4, 4); return { tex: `(${xb(a)})^{2}`, p: mul([a, 1], [a, 1]), form: "combined", wrong1: [[a * a, 0, 1]], wrong1Msg: "Beim Quadrieren einer Summe entsteht ein mittleres Glied: (a + b)² = a² + 2ab + b².", wrong2: [[0, 2, 0], [a, 2]], ctx: "sq" }; }
    if (kind === "frac") { const k = pick(rng, [2, 4]); const b = nz(rng, -6, 6); return { tex: `\\frac{${xb(b)}}{${k}}`, p: [b / k, 1 / k], form: "combined", wrong1: [[b, 1 / k]], wrong1Msg: "Teile beide Glieder durch " + k + ".", wrong2: [[1 / k, 0]], ctx: "frac" }; }
    if (kind === "prod") { const p1 = nz(rng, -4, 4), q1 = nz(rng, -4, 4); return { tex: `(${xb(-p1)})(${xb(q1)})`, p: mul([-p1, 1], [q1, 1]), form: "combined", wrong1: [[-p1 * q1, 0, 1]], wrong1Msg: "Multipliziere jedes Glied der ersten Klammer mit jedem Glied der zweiten.", wrong2: [[1 * 1]], ctx: "prod" }; }
    const a = pick(rng, [2, 3]); const b = nz(rng, -3, 3);
    return { tex: `(${a}x${b < 0 ? "-" : "+"}${Math.abs(b)})^{2}`, p: mul([b, a], [b, a]), form: "combined", wrong1: [[b * b, 2 * a * b, a]], wrong1Msg: `(${a}x)² ist ${a * a}x², nicht ${a}x².`, wrong2: [[0, 2]], ctx: "asq" };
  }
  const kind = pick(rng, ["cube", "sq2", "pow", "div"]);
  if (kind === "cube") { const a = nz(rng, -3, 3); return { tex: `x(${xb(-a)})^{2}`, p: mul(X, mul([-a, 1], [-a, 1])), form: "combined", wrong1: [[0, -a * a, 0, 1]], wrong1Msg: "Die binomische Formel: (x − a)² = x² − 2ax + a².", wrong2: [[1]], ctx: "cube" }; }
  if (kind === "sq2") { const a = nz(rng, -3, 3); return { tex: `(x^{2}${a < 0 ? "-" : "+"}${Math.abs(a)})^{2}`, p: mul([a, 0, 1], [a, 0, 1]), form: "combined", wrong1: [[a * a, 0, 0, 0, 1]], wrong1Msg: "Beim Quadrieren einer Summe entsteht ein mittleres Glied.", wrong2: [[0, 2]], ctx: "sq2" }; }
  if (kind === "pow") { const [p1, q1] = sample(rng, [2, 3, 4], 2); const n = p1 + q1; const p: Poly = new Array(n).fill(0).concat([1]); return { tex: `x^{${p1}}\\cdot x^{${q1}}`, p, form: "combined", wrong1: [new Array(p1 * q1).fill(0).concat([1])], wrong1Msg: "Bei gleicher Basis werden die Hochzahlen addiert, nicht multipliziert.", wrong2: [new Array(p1 - 1).fill(0).concat([p1])], ctx: "pow" }; }
  const a = pick(rng, [1, 2, 3]); const b = nz(rng, -4, 4);
  const kk = pick(rng, [2, 3]);
  return { tex: `\\frac{${a === 1 ? "" : a}x^{${kk}}${b < 0 ? "-" : "+"}${Math.abs(b)}x^{${kk - 1}}}{x}`, p: new Array(kk - 1).fill(0).concat([b, a]), form: "no-division", wrong1: [], wrong1Msg: "", wrong2: [], ctx: "div" };
}

function umformenVorab(level: Level, rng: Rng): Draft {
  const u = uTypes(level, rng);
  const powCnt = u.p.filter((c, e) => c !== 0 && e >= 1).length;
  const numCnt = u.p.filter((c, e) => c !== 0 && e === 0).length;
  const powWord = (n: number) => `${n === 1 ? "ein" : n} Potenzglied${n === 1 ? "" : "er"}`;
  const sumParts = powCnt === 0
    ? (numCnt === 1 ? "eine Zahl ohne x" : `${numCnt} Zahlen ohne x`)
    : `${powWord(powCnt)}${numCnt ? ` und ${numCnt === 1 ? "eine Zahl ohne x" : `${numCnt} Zahlen ohne x`}` : ""}`;
  const bleibtVerb = powCnt === 1 && numCnt === 0 ? "es bleibt" : "es bleiben";
  const entstehtVerb = powCnt === 1 && numCnt === 0 ? "es entsteht" : "es entstehen";
  const d = derive(u.p);
  const fTex = `f(x)=${u.tex}`;
  const head: Content = { t: "math", tex: fTex };
  const g1 = tg(pin(u.p), {
    vars: ["x"], powers: true, fraction: true, form: u.form,
    mistakes: u.wrong1.map((w) => ({ term: pin(w), message: u.wrong1Msg, why: "Beim Ausmultiplizieren fehlt ein Teil oder ein Glied ist falsch berechnet.", tag: "falsch ausmultipliziert", short: u.wrong1Msg, code: "umformen.ausmultiplizieren", row: 0 })),
  });
  const g2 = tg(pin(d), {
    vars: ["x"], powers: true, fraction: true,
    mistakes: u.wrong2.map((w) => ({ term: pin(w), message: "Ein Produkt leitet man nicht faktorweise ab. Erst ausmultiplizieren.", why: "Du hast die Faktoren einzeln abgeleitet und verknüpft. Für Produkte gilt das nicht.", tag: "Produkt gliedweise", short: "Erst als Summe schreiben, dann gliedweise ableiten.", code: "umformen.produkt-gliedweise", row: 1 })),
  });
  const w1 = wl("Als Summe schreiben", "Ich multipliziere aus bzw. fasse zusammen, bis nur noch Potenzen von x als Summe dastehen.", `f(x)=${u.tex}=${pt(u.p)}`);
  const w2 = wl("Gliedweise ableiten", "Jetzt leite ich Glied für Glied ab.", `f'(x)=${pt(d)}`);
  const hint1 = u.ctx === "div"
    ? `Im Bruch stehen im Zähler zwei Summanden. Teile jeden einzeln durch x; ${bleibtVerb} ${sumParts}.`
    : u.ctx === "prod"
    ? `Multipliziere beide Klammern Glied für Glied; ${entstehtVerb} ${sumParts}.`
    : u.ctx === "frac"
    ? `Teile beide Glieder des Zählers durch die Zahl im Nenner; ${entstehtVerb} ${sumParts}.`
    : u.ctx === "sq" || u.ctx === "asq" || u.ctx === "sq2"
    ? `Multipliziere die Klammer mit sich selbst; ${entstehtVerb} ${sumParts}, darunter das mittlere Glied.`
    : u.ctx === "xx"
    ? `Fasse x · x zu einer Potenz zusammen; danach bleibt ${powWord(powCnt)}.`
    : u.ctx === "pow"
    ? `Bei gleicher Basis werden die Hochzahlen addiert; es bleibt ${powWord(powCnt)}.`
    : u.ctx === "cube"
    ? `Multipliziere erst die Klammer mit sich selbst, dann mit x; ${entstehtVerb} ${sumParts}.`
    : `Multipliziere die Klammer mit dem Faktor davor aus; ${entstehtVerb} ${sumParts}.`;
  const nzTerms = u.p.map((c, e) => ({ c, e })).filter((tm) => tm.c !== 0);
  const topTerm = [...nzTerms].sort((a, b) => b.e - a.e)[0];
  const topCoef = topTerm.c === 1 ? "" : topTerm.c === -1 ? "−" : t(topTerm.c);
  const topPow = topTerm.e === 1 ? `${topCoef}x` : `${topCoef}x^${topTerm.e}`;
  const topMul = `${topTerm.c < 0 ? "−" : ""}${Math.abs(topTerm.c) === 1 ? "" : `${t(Math.abs(topTerm.c))} · `}${topTerm.e}`;
  const constC = u.p[0];
  const s1 = step("Schreibe als Summe von Potenzen.", [head, slotMath("f(x)=\\slot{0}", [g1])], hint1, `f(x) = ${pin(u.p).replace(/-/g, "−")}.`, [w1]);
  const s1Retry = nzTerms.length > 1
    ? { ...s1, hintRetry: `Das Glied mit der höchsten Hochzahl ist ${topPow}. Schreibe danach die übrigen Glieder dazu.` }
    : s1;
  const hint2 = numCnt === 0
    ? `Die umgeformte Summe hat ${powWord(powCnt)}. Leite ${powCnt === 1 ? "es" : "jedes Glied"} mit der Potenzregel ab.`
    : `Die umgeformte Summe hat ${powWord(powCnt)} und ${numCnt === 1 ? "eine Zahl ohne x" : `${numCnt} Zahlen ohne x`}. Leite ${powCnt === 1 ? "das Potenzglied" : "die Potenzglieder"} mit der Potenzregel ab; was wird aus ${numCnt === 1 ? "der Zahl" : "den Zahlen"} ohne x?`;
  const s2 = step("Bilde die Ableitung.", [{ t: "math", tex: `f(x)=${pt(u.p)}` }, dLine(g2)], hint2, `f′(x) = ${pin(d).replace(/-/g, "−")}.`, [w2]);
  const s2Retry = nzTerms.length === 1
    ? s2
    : topTerm.e === 1
      ? { ...s2, hintRetry: `Das Glied ${topCoef}x wird zu ${t(topTerm.c)}.${numCnt > 0 ? ` Die Zahl ${pin([constC])} fällt weg.` : ""}` }
      : { ...s2, hintRetry: `Die Hochzahl ${topTerm.e} kommt als Faktor nach vorn: ${topMul}. Danach wird sie um 1 kleiner${numCnt > 0 ? "; die Zahl ohne x fällt weg" : ""}.` };
  return { context: `umformen${level} ${u.ctx}`, steps: [s1Retry, s2Retry] };
}
void add; void scale; void trim; void polyAt;

// ableitung-parameter ------------------------------------------------------------------

const PARAMS = ["a", "b", "c", "k", "m", "p", "q"];

function parameter(level: Level, rng: Rng): Draft {
  let f: E;
  let letters: string[];
  if (level === 1) {
    const q = pick(rng, PARAMS);
    letters = [q];
    f = [pw(pick(rng, [1, 1, 2, 3, 4]), randInt(rng, 2, 5), q)];
  } else if (level === 2) {
    const [q1, q2] = sample(rng, PARAMS, 2);
    const n = randInt(rng, 2, 4);
    const shape = pick(rng, [0, 1, 2]);
    if (shape === 0) { letters = [q1, q2]; f = [pw(pick(rng, [1, 2]), n, q1), pw(1, 1, q2)]; }
    else if (shape === 1) { letters = [q1]; f = [pw(1, n), pw(pick(rng, [1, 2, 3]), 1, q1)]; }
    else { letters = [q1, q2]; f = [pw(pick(rng, [1, 2, 3]), n, q1), pw(1, 0, q2)]; }
  } else {
    const [q1, q2, q3] = sample(rng, PARAMS, 3);
    const shape = pick(rng, [0, 1, 2, 3, 4]);
    if (shape === 0) { letters = [q1, q2, q3]; f = [pw(1, 3, q1), pw(-1, 2, q2), pw(1, 1, q3)]; }
    else if (shape === 1) { letters = [q1, q2]; f = [pw(pick(rng, [1, 2]), -1, q1), pw(pick(rng, [1, 2, 3]), 1, q2)]; }
    else if (shape === 2) { letters = [q1, q2, q3]; f = [pw(1, 4, q1), pw(-1, 2, q2), pw(1, 0, q3)]; }
    else if (shape === 3) { letters = [q1, q2, q3]; f = [pw(1, 2, q1), pw(1, 1, q2), pw(1, 0, q3)]; }
    else { letters = [q1, q2]; f = [pw(1, 3), pw(-1, 2, q1), pw(1, 1, q2)]; if (coin(rng)) f[0] = pw(pick(rng, [2, 3]), 3); }
  }
  const d = dOf(f);
  const vars = ["x", ...letters];
  const name = `f_{${letters.join(",")}}`;
  const mist: TermMist[] = [];
  f.forEach((tm, i) => {
    if (!tm.q || tm.e === 0) return;
    const good = f.map((g) => derivE([g])[0] ?? null);
    const alt = tm.e === 1 ? pw(1, 0) : pw(tm.c, tm.e);
    const dd = good.map((g, j) => (j === i ? alt : g)).filter((g): g is E[number] => !!g);
    mist.push({ term: inpE(dd), message: "Hier wird nach x abgeleitet. Die Buchstaben außer x sind feste Zahlen.", why: `Du hast ${tm.q} wie eine Variable behandelt. Es bleibt als Faktor stehen, wie die 5 in 5x.`, tag: `${tm.q} wie Variable`, short: `${tm.q} ist eine feste Zahl und bleibt als Faktor.`, code: "param.wie-variable", row: 0 });
  });
  mist.push(...termMistakes(f, {}, ["exp", "factor", "const"], 3, 0));
  const g = tg(d.inp, { vars, powers: true, fraction: true, mistakes: mist });
  const s = step("Bilde die Ableitung nach x.", [{ t: "math", tex: `${name}(x)=${texE(f)}` }, slotMath(`${name}'(x)=\\slot{0}`, [g])],
    letters.length > 1
      ? `In $${name}(x)$ stehen die Buchstaben ${letters.join(", ")}. Behandle sie wie feste Zahlen und leite nur nach x ab.`
      : `In $${name}(x)$ steht der Buchstabe ${letters[0]}. Er ist eine feste Zahl; was bleibt beim Ableiten nach x davon stehen?`, `${name}′(x) = ${d.inp.replace(/-/g, "−")}.`, [
      wl("Buchstaben", `${letters.length > 1 ? `${letters.join(", ")} sind feste Zahlen` : `${letters[0]} ist eine feste Zahl`}. Abgeleitet wird nach x.`),
      wl("Gliedweise", "Potenzregel und Faktorregel wie gewohnt; ein Glied ohne x fällt weg.", `${name}'(x)=${d.tex}`),
    ]);
  const qTerm = f.find((tm) => tm.q && tm.e !== 0);
  const plainTerm = f.find((tm) => !tm.q && tm.e !== 0);
  const constNote = f.some((tm) => tm.e === 0) ? " Das Glied ohne x fällt weg." : "";
  const retryParam = qTerm
    ? qTerm.e === 1
      ? `Aus ${qTerm.q} · x wird ${qTerm.q}.${constNote}`
      : `Der Buchstabe ${qTerm.q} bleibt als Faktor stehen, die Hochzahl ${qTerm.e} kommt als weiterer Faktor nach vorn.${constNote}`
    : plainTerm
    ? `Die Hochzahl ${plainTerm.e} kommt als Faktor nach vorn, der Buchstabe ${letters[0]} bleibt daneben stehen.${constNote}`
    : `Der Buchstabe ${letters[0]} bleibt als Faktor stehen; x selbst wird zu 1.${constNote}`;
  const steps: Step[] = [{ ...s, hintRetry: retryParam }];
  if (level === 1) {
    const q = letters[0];
    const right = `Der Buchstabe $${q}$ bleibt als Faktor stehen – er ist eine feste Zahl.`;
    const wrongs = [
      `Der Buchstabe $${q}$ verschwindet, weil er nicht x ist.`,
      `Der Buchstabe $${q}$ wird wie x abgeleitet.`,
      `Der Buchstabe $${q}$ wird zu 1.`,
    ];
    const order = shuffle(rng, [right, ...wrongs]);
    const mw: Record<string, [string, string, string]> = {
      [wrongs[0]]: ["Ein Faktor verschwindet nicht: Er bleibt wie die 5 in 5x stehen.", "Du verwechselst einen festen Buchstaben mit einer Konstanten ohne x.", "Buchstabe bleibt"],
      [wrongs[1]]: ["Abgeleitet wird nur nach x – der Buchstabe ist keine Variable.", "Du behandelst den Parameter wie x.", "nach x ableiten"],
      [wrongs[2]]: ["Zu 1 wird nur x selbst; der Buchstabe ist ein Faktor.", "Die Potenzregel für x macht aus x die 1.", "Buchstabe als x"],
    };
    steps.push(step("Was passiert beim Ableiten nach x mit dem Buchstaben?", [{ t: "math", tex: `${name}(x)=${texE(f)}` }, { t: "choice", options: order, answer: [order.indexOf(right)], mistakes: order.flatMap((w, i) => (w === right ? [] : [{ option: i, message: mw[w][0], why: mw[w][1], tag: mw[w][2], short: mw[w][0], row: 0 }])) }],
      `Bei $${name}(x)$ wird nur nach x abgeleitet. Was passiert dabei mit dem Buchstaben ${q}?`, `Er ist eine feste Zahl und bleibt als Faktor stehen.`, [
        wl("Parameter lesen", `$${q}$ ist wie eine Zahl, nur unbekannt. Beim Ableiten nach x bleibt $${q}$ als Faktor stehen, wie 5 bei 5x.`),
      ]));
  }
  return { context: `param${level}`, steps };
}

// ableitung-an-stelle-regeln -----------------------------------------------------------

function anStelle(level: Level, rng: Rng): Draft {
  let f: E, x0: number;
  if (level === 1) {
    f = [pw(randInt(rng, 1, 4), 2), pw(randInt(rng, 1, 5), 1)];
    if (coin(rng, 0.3)) f.push(pw(randInt(rng, 1, 6), 0));
    x0 = pick(rng, [0, 1, 2]);
  } else if (level === 2) {
    ({ f, x0 } = retry(() => {
      const exps = sample(rng, [1, 2, 3, 4], randInt(rng, 2, 3)).sort((a, b) => b - a);
      const ff = exps.map((e) => pw(pick(rng, [0.5, 0.25, 1, 2, 3, -1, -2, -3, -0.5]), e));
      if (coin(rng, 0.3)) ff.push(pw(nz(rng, -5, 5), 0));
      const xx = pick(rng, [-3, -2, -1, 1, 2, 3]);
      return decimals(evalE(derivE(ff), xx), 2) && ff.some((tm) => tm.c % 1 !== 0) === coin(rng, 0.7) ? { f: ff, x0: xx } : null;
    }));
  } else {
    ({ f, x0 } = retry(() => {
      const kind = pick(rng, ["hyp", "hyp", "sqrt"]);
      let ff: E, xx: number;
      if (kind === "hyp") { ff = [pw(nz(rng, -3, 3), -pick(rng, [1, 2])), pw(pick(rng, [1, 2, -1, -2]), pick(rng, [1, 2]))]; xx = pick(rng, [-5, -4, -2, -1, 1, 2, 4, 5, 8, 10]); }
      else { ff = [pw(pick(rng, [1, 2, 3, -1, -2]), 0.5), pw(pick(rng, [1, 2, -1, 3]), pick(rng, [1, 2]))]; xx = pick(rng, [1, 4, 16]); }
      const v = evalE(derivE(ff), xx);
      return decimals(v, 3) && Math.abs(v) < 60 ? { f: ff, x0: xx } : null;
    }));
  }
  const d = dOf(f);
  const val = r6(evalE(derivE(f), x0));
  const fv = r6(evalE(f, x0));
  const mist = termMistakes(f, {}, ["exp", "factor", "const", "lin", "sign", "bigger"], 4, 0);
  const x0s = String(x0).replace("-", "−");
  const e0 = f[0].e;
  const retryA1 = e0 < 0
    ? `Das erste Glied hat die Hochzahl ${mn(e0)}; sie kommt mit dem Minus als Faktor nach vorn.`
    : Math.abs(e0 % 1) === 0.5
    ? `Das erste Glied ist eine Wurzel: Die Hochzahl 1/2 kommt als Faktor nach vorn.`
    : `Das erste Glied hat die Hochzahl ${mn(e0)}; sie kommt als Faktor nach vorn. Danach leite die übrigen Glieder ab.`;
  const retryA2 = `Setze x = ${x0s} in f′(x) = ${mn(d.inp)} ein: ${substTerms(d.f, x0)}.`;
  const s1 = step("Bilde die Ableitung.", [{ t: "math", tex: `f(x)=${texE(f)}` }, dLine(tf(d.inp, "x", { ...(f.some((tm) => Math.abs(tm.e % 1) === 0.5) ? { roots: true } : {}), mistakes: mist }))],
    `Die Funktion hat ${f.length} Glieder. Leite ${f.length === 2 ? "beide" : `alle ${f.length}`} einzeln ab${f.some((tm) => tm.e === 0) ? " und behandle eine Zahl ohne x gesondert" : ""}.`, `f′(x) = ${d.inp.replace(/-/g, "−")}.`, [wl("Ableiten", "Potenzregel und Summenregel.", `f'(x)=${d.tex}`)]);
  const mistVal = [
    ...(Number.isFinite(fv) && !same(fv, val) ? [mis(fv, "Du hast den Funktionswert berechnet. Gefragt ist die Steigung, also f′(x₀).", `Du hast ${x0s} in f statt in f′ eingesetzt.`, "stelle.in-f", { tag: "in f eingesetzt", short: "In f′ einsetzen, nicht in f.", row: 1 })] : []),
    ...(x0 < 0 ? [mis(r6(evalE(derivE(f), -x0)), "Achte auf das Vorzeichen der Stelle.", "Du hast mit dem Betrag von x₀ gerechnet.", "stelle.betrag", { tag: "Vorzeichen der Stelle", short: "Setze x₀ mit Vorzeichen ein.", row: 1 })] : []),
  ].filter((m) => decimals(m.value, 3));
  const s2 = step("Berechne die Steigung an der Stelle.", [{ t: "math", tex: `f'(x)=${d.tex}` }, slotMath(`f'(${x0})=\\slot{0}`, [num(val, { decimal: true, signed: true, mistakes: mistVal })])],
    `Setze x = ${x0s} in f′ ein, nicht in f.`, `f′(${x0s}) = ${String(val).replace(".", ",").replace("-", "−")}.`, [wl("Einsetzen", `Ich setze x = ${x0s} in f′ ein.`, `f'(${x0})=${d.tex.replace(/(\d)x/g, "$1\\cdot x").replace(/x/g, x0 < 0 ? `\\left(${x0}\\right)` : String(x0))}=${String(val).replace(".", "{,}").replace("-", "-")}`)]);
  const steps: Step[] = [{ ...s1, hintRetry: retryA1 }, { ...s2, hintRetry: retryA2 }];
  if (level === 2) {
    const statement = "f′(x₀) ist die Steigung des Graphen an der Stelle x₀, f(x₀) die Höhe.";
    steps.push(step("Prüfe den Unterschied: Steigung oder Höhe?", [{ t: "math", tex: `f(x)=${texE(f)}` }, text(`${statement} `, sel(["wahr", "falsch"], 0, [{ option: 1, message: "Prüfe: Die Ableitung beschreibt die Steigung der Tangente, der Funktionswert die Höhe des Graphen.", why: "f′ gibt die Steigung an – f die Höhe.", tag: "falsch beurteilt", short: "f′ = Steigung, f = Höhe.", row: 0 }]))],
      `Bei x = ${x0s}: Vergleiche f(${x0s}) mit f′(${x0s}). Was beschreibt der eine Wert, was der andere?`, statement, [wl("Trennen", "f(x₀) ist der Funktionswert (Höhe), f′(x₀) die Tangentensteigung an dieser Stelle.")]));
  }
  return { context: `anstelle${level}`, steps };
}

// ableitung-stelle-finden --------------------------------------------------------------

function stelleFinden(level: Level, rng: Rng): Draft {
  const d3 = (p: Poly) => p;
  void d3;
  if (level === 1) {
    const { f, x0, m } = retry(() => {
      const a = pick(rng, [1, 2, 3, -1, -2]);
      const x00 = nz(rng, -4, 4);
      const hor = coin(rng, 0.25);
      const b = hor ? -2 * a * x00 : nz(rng, -8, 8);
      const mm = 2 * a * x00 + b;
      if (!hor && mm === 0) return null;
      return { f: [pw(a, 2), pw(b, 1)].filter((tm) => tm.c !== 0) as E, x0: x00, m: mm };
    });
    const d = dOf(f);
    const y0 = r6(evalE(f, x0));
    const q = m === 0 ? "Wo hat der Graph von f eine waagerechte Tangente (Steigung 0)?" : `Wo hat der Graph von f die Steigung ${t(m)}?`;
    const s1 = step("Bilde die Ableitung.", [{ t: "math", tex: `f(x)=${texE(f)}` }, text(q), dLine(tf(d.inp, "x", { mistakes: termMistakes(f, {}, ["exp", "factor", "lin"], 3, 0) }))], `Die Funktion hat ${f.length} Glieder mit den Hochzahlen ${f.map((tm) => tm.e).join(", ")}. Leite jedes einzeln ab.`, `f′(x) = ${d.inp.replace(/-/g, "−")}.`, [wl("Ableiten", "Potenzregel und Summenregel.", `f'(x)=${d.tex}`)]);
    const a2 = 2 * f[0].c;
    const s2 = step("Bestimme die Stelle.", [{ t: "math", tex: `f'(x)=${d.tex}` }, text(`Die Steigung ist ${t(m)} bei x = `, num(x0, { mistakes: [...(decimals(m / a2, 3) && !same(m / a2, x0) ? [mis(r6(m / a2), "Bring erst das konstante Glied auf die andere Seite.", "Du hast nur durch den Faktor vor x geteilt, das konstante Glied aber vergessen.", "stelle.konstante", { tag: "Konstante vergessen", short: "Erst das Absolutglied auf die andere Seite.", row: 1 })] : []), ...(x0 !== 0 ? [mis(-x0, "Achte auf das Vorzeichen beim Umstellen.", "Beim Umstellen hat sich das Vorzeichen geändert.", "stelle.vorzeichen", { tag: "Vorzeichen", short: "Vorzeichen beim Umstellen beachten.", row: 1 })] : [])] }))],
      `Die gesuchte Steigung ist ${t(m)}. Welche Gleichung ergibt sich, wenn du f′(x) = ${t(m)} setzt?`, `${d.inp.replace(/-/g, "−")} = ${t(m)} ergibt x = ${t(x0)}.`, [wl("Gleichung", `f′(x) = ${t(m)}: ${d.inp.replace(/-/g, "−")} = ${t(m)}.`), wl("Lösen", `Nach x umstellen: x = ${t(x0)}.`)]);
    const s3 = step("Bestimme den Punkt auf dem Graphen.", [{ t: "math", tex: `f(x)=${texE(f)}` }, text(`Bei x = ${t(x0)} hat der Punkt den y-Wert `, num(y0, { mistakes: [...(m !== y0 ? [mis(m, "Den Funktionswert liefert f(x), nicht f′(x).", "Du hast die Steigung eingetragen.", "stelle.y-aus-fstrich", { tag: "f′ statt f", short: "y-Wert: in f einsetzen.", row: 0 })] : [])] }))],
      `Bei x = ${t(x0)}: Setze die Stelle in f ein, nicht in f′.`, `f(${t(x0)}) = ${t(y0)}.`, [wl("Einsetzen in f", `f(${t(x0)}) = ${t(y0)}.`)]);
    return { context: "stelle1", steps: [
      { ...s1, hintRetry: `Das erste Glied hat die Hochzahl ${f[0].e}; sie kommt als Faktor nach vorn. Danach leite das zweite Glied ab.` },
      { ...s2, hintRetry: `Setze ${mn(d.inp)} = ${t(m)}. Bringe danach die Zahl ${mn(f[1].c)} auf die andere Seite.` },
      { ...s3, hintRetry: `Setze x = ${t(x0)} in f ein. Rechne zuerst ${mn(f[0].c)} · (${t(x0)})².` },
    ] };
  }
  if (level === 2) {
    const { f, x0, m } = retry(() => {
      const a = pick(rng, [1, 2, 1 / 3, -1]);
      const x00 = pick(rng, [2, 3]);
      const b = randInt(rng, -2, 10);
      const ff: E = [pw(a, 3), pw(-b, 1)].filter((tm) => tm.c !== 0) as E;
      if (!decimals(a * 3 * x00 * x00 - b, 3)) return null;
      const y = evalE(ff, x00);
      if (!same(y, Math.round(y)) || Math.abs(y) > 40) return null;
      return { f: ff, x0: x00, m: r6(evalE(derivE(ff), x00)) };
    });
    const d = dOf(f);
    const pts: [number, number][] = [[-x0, r6(evalE(f, -x0))], [x0, r6(evalE(f, x0))]];
    const s1 = step("Bilde die Ableitung.", [{ t: "math", tex: `f(x)=${texE(f)}` }, text(`Gesucht sind die Stellen, an denen der Graph die Steigung ${t(m)} hat.`), dLine(tf(d.inp, "x", { mistakes: termMistakes(f, {}, ["exp", "factor", "lin"], 3, 0) }))], `Die Funktion hat ${f.length} Glieder mit den Hochzahlen ${f.map((tm) => tm.e).join(", ")}. Leite jedes einzeln ab.`, `f′(x) = ${d.inp.replace(/-/g, "−")}.`, [wl("Ableiten", "Potenzregel und Summenregel.", `f'(x)=${d.tex}`)]);
    const s2 = step("Bestimme die Stellen.", [{ t: "math", tex: `f'(x)=${d.tex}` }, solset([-x0, x0], { lead: "L =", mistakes: same(x0 * x0, x0) ? [] : [{ value: x0 * x0, message: "Du hast x² = … gelöst, aber noch keine Wurzel gezogen.", why: "x² = Zahl hat zwei Lösungen: die positive und die negative Wurzel.", tag: "Wurzel nicht gezogen", short: "Aus x² = c folgt x = ±√c.", row: 1 }] })],
      `Die gesuchte Steigung ist ${t(m)}. Setze f′(x) = ${t(m)}; die Gleichung ist quadratisch.`, `f′(x) = ${t(m)} ergibt x = ${t(-x0)} oder x = ${t(x0)}.`, [wl("Gleichung", `f′(x) = ${t(m)}`), wl("Lösen", `x² = ${t(x0 * x0)}, also x = ${t(-x0)} oder x = ${t(x0)}.`)]);
    const s3 = step("Bestimme die Punkte.", [{ t: "math", tex: `f(x)=${texE(f)}` }, solset(pts, { pairs: true, fields: 2, lead: "Punkte: L =", mistakes: [{ value: [-x0, m], message: "Den Funktionswert liefert f(x), nicht f′(x).", why: "Der y-Wert ist f(x), nicht die Steigung.", tag: "f′ statt f", short: "y-Wert: in f einsetzen.", row: 0 }, { value: [x0, m], message: "Den Funktionswert liefert f(x), nicht f′(x).", why: "Der y-Wert ist f(x), nicht die Steigung.", tag: "f′ statt f", short: "y-Wert: in f einsetzen.", row: 0 }] })],
      `Setze ${t(-x0)} und ${t(x0)} in f ein, nicht in f′.`, `Die Punkte sind (${t(-x0)} | ${t(pts[0][1])}) und (${t(x0)} | ${t(pts[1][1])}).`, [wl("Einsetzen in f", `f(${t(-x0)}) = ${t(pts[0][1])} und f(${t(x0)}) = ${t(pts[1][1])}.`)]);
    const d2 = derivE(f).find((tm) => tm.e === 2);
    const dC = derivE(f).find((tm) => tm.e === 0)?.c ?? 0;
    return { context: "stelle2", steps: [
      { ...s1, hintRetry: `Das erste Glied hat die Hochzahl ${f[0].e}; sie kommt als Faktor nach vorn. Danach leite das zweite Glied ab.` },
      { ...s2, hintRetry: `Setze ${mn(d.inp)} = ${t(m)}. Nach dem Umstellen steht ${mn(d2?.c ?? 0)}x² = ${t(m - dC)} da.` },
      { ...s3, hintRetry: `Setze zuerst x = ${t(-x0)} in f ein. Rechne ${mn(f[0].c)} · (${t(-x0)})³.` },
    ] };
  }
  const { f, r1, r2, m } = retry(() => {
    const ra = randInt(rng, -3, 4), rb = randInt(rng, -3, 4);
    if (ra === rb || (ra + rb) % 2 !== 0) return null;
    const b = (-3 * (ra + rb)) / 2, c = randInt(rng, -4, 4);
    const ff: E = [pw(1, 3), pw(b, 2), pw(c, 1)].filter((tm) => tm.c !== 0) as E;
    const mm = c - 3 * ra * rb;
    const ys = [ra, rb].map((r) => evalE(ff, r));
    if (Math.abs(mm) > 45 || ys.some((y) => Math.abs(y) > 50) || mm === 0) return null;
    return { f: ff, r1: Math.min(ra, rb), r2: Math.max(ra, rb), m: mm };
  });
  const d = dOf(f);
  const pts: [number, number][] = [[r1, r6(evalE(f, r1))], [r2, r6(evalE(f, r2))]];
  const s1 = step("Bilde die Ableitung.", [{ t: "math", tex: `f(x)=${texE(f)}` }, text(`Gesucht sind die Punkte, an denen der Graph die Steigung ${t(m)} hat.`), dLine(tf(d.inp, "x", { mistakes: termMistakes(f, {}, ["exp", "factor", "lin"], 3, 0) }))], `Die Funktion hat ${f.length} Glieder mit den Hochzahlen ${f.map((tm) => tm.e).join(", ")}. Leite jedes einzeln ab.`, `f′(x) = ${d.inp.replace(/-/g, "−")}.`, [wl("Ableiten", "Potenzregel und Summenregel.", `f'(x)=${d.tex}`)]);
  const s2 = step("Bestimme die Punkte.", [{ t: "math", tex: `f(x)=${texE(f)}\\qquad f'(x)=${d.tex}` }, solset(pts, { pairs: true, fields: 2, lead: "Punkte: L =", mistakes: [{ value: [r1, m], message: "Den Funktionswert liefert f(x), nicht f′(x).", why: "Der y-Wert ist f(x), nicht die Steigung.", tag: "f′ statt f", short: "y-Wert: in f einsetzen.", row: 2 }, { value: [r2, m], message: "Den Funktionswert liefert f(x), nicht f′(x).", why: "Der y-Wert ist f(x), nicht die Steigung.", tag: "f′ statt f", short: "y-Wert: in f einsetzen.", row: 2 }] })],
    `Die gesuchte Steigung ist ${t(m)}. Setze f′(x) = ${t(m)}; die quadratische Gleichung hat zwei Lösungen.`, `f′(x) = ${t(m)} ergibt x = ${t(r1)} oder x = ${t(r2)}; Punkte (${t(r1)} | ${t(pts[0][1])}) und (${t(r2)} | ${t(pts[1][1])}).`, [
      wl("Gleichung", `${d.inp.replace(/-/g, "−")} = ${t(m)}. Durch Umstellen entsteht eine quadratische Gleichung.`),
      wl("Lösen", `Summe der Lösungen ${t(r1 + r2)}, Produkt ${t(r1 * r2)}: x = ${t(r1)} oder x = ${t(r2)}.`),
      wl("y-Werte", `f(${t(r1)}) = ${t(pts[0][1])} und f(${t(r2)}) = ${t(pts[1][1])}.`),
    ]);
  return { context: "stelle3", steps: [
    { ...s1, hintRetry: `Das erste Glied hat die Hochzahl ${f[0].e}; sie kommt als Faktor nach vorn. Danach leite die übrigen Glieder ab.` },
    { ...s2, hintRetry: `Setze x = ${t(r1)} in f ein: ${substTerms(f, r1)}. Berechne damit den ersten Funktionswert.` },
  ] };
}

// ableitung-fehler-finden --------------------------------------------------------------

const KIND_LABEL: Partial<Record<WK, string>> = {
  exp: "Die Hochzahl wurde nicht um 1 verkleinert.",
  factor: "Die alte Hochzahl fehlt als Faktor.",
  const: "Eine Zahl ohne x ist stehen geblieben.",
  lin: "Das Glied c · x (ohne Hochzahl) wurde falsch abgeleitet.",
  sign: "Das Vorzeichen der negativen Hochzahl fehlt.",
  bigger: "Die negative Hochzahl wurde um 1 vergrößert statt verkleinert.",
};
const KIND_FIX: Partial<Record<WK, string>> = {
  exp: "Der Exponent wird um 1 kleiner.", factor: "Die Hochzahl kommt als Faktor nach vorn.", const: "Eine Zahl ohne x hat die Ableitung 0.", lin: "Die Ableitung von c · x ist c.", sign: "Die negative Hochzahl bringt ein Minuszeichen mit.", bigger: "Minus 1 gilt auch bei negativen Hochzahlen.",
};
const KIND_HINT: Partial<Record<WK, string>> = {
  exp: "Bei welchem Glied ist die Hochzahl stehen geblieben?",
  factor: "Bei welchem Glied fehlt die alte Hochzahl als Faktor?",
  const: "Welches Glied ohne x gehört nicht in die Ableitung?",
  lin: "Wie lautet die Ableitung des Glieds mit x ohne Hochzahl?",
  sign: "Welches Glied braucht ein Minuszeichen vor dem Faktor?",
  bigger: "Bei welchem Glied wurde die negative Hochzahl um 1 größer statt kleiner?",
};

function fehlerFinden(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = randInt(rng, 3, 9), v = pick(rng, ["x", "t", "z", "u", "s"]), nm = FN(rng);
    const right = `${n}${pv(v, n - 1)}`;
    const cands = [
      { text: `${n}${pv(v, n)}`, message: "Der Exponent wird um 1 kleiner.", why: "Hier ist die Hochzahl gleich geblieben.", tag: "Hochzahl nicht verringert" },
      { text: pv(v, n - 1), message: "Die Hochzahl kommt als Faktor nach vorn.", why: "Hier fehlt der Faktor.", tag: "Faktor fehlt" },
      { text: `${n - 1}${pv(v, n)}`, message: "Faktor und Exponent sind vertauscht.", why: "Der Faktor ist die alte Hochzahl, der neue Exponent um 1 kleiner.", tag: "vertauscht" },
      { text: `${n}${pv(v, n + 1)}`, message: "Der Exponent wurde größer statt kleiner.", why: "Die Hochzahl wird um 1 kleiner, nicht größer.", tag: "Hochzahl größer" },
    ];
    const ch = expChoice(rng, right, cands);
    return { context: "fehler1", steps: [{ ...step("Welche Ableitung ist richtig?", [{ t: "math", tex: `${nm}(${v})=${v}^{${n}}` }, ch], `Rechne die Ableitung von ${v}^${n} selbst aus und vergleiche Faktor und Hochzahl mit den fünf Möglichkeiten.`, `${nm}′(${v}) = ${n}${pv(v, n - 1)}.`, [wl("Potenzregel", `Faktor ${n}, neue Hochzahl ${n - 1}.`, `${nm}'(${v})=${n}${v}^{${n - 1}}`)]), hintRetry: `Der Faktor der richtigen Ableitung ist ${n}. Vergleiche die Angebote: Bei welchem steht dieser Faktor vor der um 1 kleineren Hochzahl?` }] };
  }
  const isRight = quota(rng, 1, 0.4)[0];
  let f: E, wrong: ReturnType<typeof wrongDerivs>[number] | null = null;
  const pool: WK[] = level === 2 ? ["exp", "factor", "const", "lin"] : ["exp", "sign", "bigger", "factor"];
  ({ f, wrong } = retry(() => {
    let ff: E;
    if (level === 2) {
      const exps = [randInt(rng, 3, 4), ...sample(rng, [0, 1, 2], 2)].sort((a, b) => b - a);
      if (!exps.includes(0) && !exps.includes(1)) return null;
      ff = exps.map((e) => pw(nz(rng, -6, 6), e));
    } else {
      const n = randInt(rng, 1, 4);
      ff = [pw(nz(rng, -5, 5), -n), pw(pick(rng, [1, 2, -1, 3]), pick(rng, [1, 2, 3]))];
    }
    const ws = wrongDerivs(ff, pool).filter((w) => pool.includes(w.kind));
    if (!ws.length) return null;
    return { f: ff, wrong: pick(rng, ws) };
  }));
  const good = derivE(f);
  const shownD = isRight ? good : wrong!.d;
  const o: Fmt = { neg: "pow" };
  const ruleTex = (e: E) => texE(e, o);
  const SELOPT = ["richtig", "falsch"];
  const judge = sel(SELOPT, isRight ? 0 : 1, [{ option: isRight ? 1 : 0, message: "Leite selbst ab und vergleiche Glied für Glied.", why: isRight ? "Die Rechnung stimmt Glied für Glied." : "Mindestens ein Glied ist falsch abgeleitet.", tag: "falsch beurteilt", short: "Glied für Glied vergleichen.", row: 0 } as never]);
  const given = text("Die Ableitung ", M(`f'(x)=${ruleTex(shownD)}`), " ist ", judge as unknown as Inline, ".");
  const head: Content = { t: "math", tex: `f(x)=${texE(f, { neg: level === 3 ? "frac" : "pow" })}` };
  const s1 = step("Prüfe die Ableitung.", [head, given], `Leite die ${f.length} Glieder selbst ab und vergleiche Glied für Glied mit der gezeigten Ableitung.`, isRight ? `Die Ableitung ist richtig: f′(x) = ${inpE(good, o).replace(/-/g, "−")}.` : `Falsch. Richtig ist f′(x) = ${inpE(good, o).replace(/-/g, "−")}.`, [
    wl("Selbst ableiten", `Ich leite f selbst ab: f′(x) = ${inpE(good, o).replace(/-/g, "−")}.`, `f'(x)=${ruleTex(good)}`),
    wl("Vergleichen", isRight ? "Glied für Glied stimmt überein." : `In der gezeigten Ableitung steht ${inpE(shownD, o).replace(/-/g, "−")}: Mindestens ein Glied weicht ab.`),
  ]);
  // Schritt 2 (und 3) immer zeigen – nur bei „falsch“ eingeblendet, verrieten sie die Antwort auf Schritt 1.
  // Darum gibt es die Auswahl „Kein Fehler“, und die gezeigte Ableitung heißt neutral „Gezeigt“.
  const NONE = "Kein Fehler – die Ableitung ist richtig.";
  const kinds = shuffle(rng, [wrong!.kind, ...pool.filter((k) => k !== wrong!.kind)]).slice(0, 3);
  if (!isRight && !kinds.includes(wrong!.kind)) kinds[0] = wrong!.kind;
  const options = [...shuffle(rng, kinds).map((k) => KIND_LABEL[k] ?? ""), NONE];
  const answer = isRight ? options.length - 1 : options.indexOf(KIND_LABEL[wrong!.kind] ?? "");
  const s2 = step("Welcher Fehler wurde gemacht?", [head, text("Gezeigt: ", M(`f'(x)=${ruleTex(shownD)}`)), {
    t: "choice", options, answer: [answer],
    mistakes: options.flatMap((_, i) => (i === answer ? [] : [i === options.length - 1
      ? { option: i, message: "Leite selbst ab und vergleiche Glied für Glied.", why: "Mindestens ein Glied ist falsch abgeleitet.", tag: "Fehler übersehen", short: "Glied für Glied vergleichen.", row: 0 }
      : { option: i, message: isRight ? "Leite selbst ab: Stimmt jedes Glied?" : "Vergleiche die Hochzahlen und Faktoren vorher und nachher.", why: isRight ? "Die gezeigte Ableitung stimmt Glied für Glied." : "Diese Fehlerart liegt hier nicht vor.", tag: "falsche Fehlerart", short: "Hochzahl und Faktor vergleichen.", row: 0 }])),
  } as Content], `Vergleiche bei jedem der ${f.length} Glieder die alte Hochzahl mit der neuen und den Faktor davor.`, isRight ? NONE : KIND_LABEL[wrong!.kind] ?? "",
  [wl("Fehler finden", isRight ? "Jedes Glied ist richtig abgeleitet – es gibt keinen Fehler." : KIND_LABEL[wrong!.kind] ?? "", undefined)]);
  if (level === 2) return { context: `fehler2 ${isRight ? "richtig" : wrong!.kind}`, steps: [
    { ...s1, hintRetry: `Leite das erste Glied ${inpE([f[0]], o).replace(/-/g, "−")} ab: ${inpE(derivE([f[0]]), o).replace(/-/g, "−")}. Vergleiche das mit der gezeigten Ableitung.` },
    { ...s2, hintRetry: `Vergleiche das erste Glied: ${inpE([f[0]], o).replace(/-/g, "−")} ergibt abgeleitet ${inpE(derivE([f[0]]), o).replace(/-/g, "−")}. Stimmt das mit der gezeigten Ableitung überein?` },
  ] };
  const fixTerm = tg(inpE(good, o), { vars: ["x"], powers: true, fraction: true, mistakes: isRight ? [] : [{ term: inpE(wrong!.d, o), message: "Das ist die fehlerhafte Ableitung aus der Aufgabe.", why: "Du hast den Fehler noch nicht korrigiert.", tag: "Fehler nicht behoben", short: KIND_FIX[wrong!.kind] ?? "Hochzahl und Faktor prüfen.", code: "fehler.unveraendert", row: 0 }] });
  const s3 = step("Schreibe die richtige Ableitung auf.", [head, slotMath("f'(x)=\\slot{0}", [fixTerm as never])], isRight ? `Prüfe Glied für Glied: Hochzahl um 1 kleiner, die alte Hochzahl als Faktor. Stimmt jedes Glied?` : `${KIND_HINT[wrong!.kind] ?? "Leite selbst ab."} Prüfe dabei ${f.length === 2 ? "beide" : `alle ${f.length}`} Glieder.`, `f′(x) = ${inpE(good, o).replace(/-/g, "−")}.`, [wl("Richtig ableiten", isRight ? "Die gezeigte Ableitung stimmt; du kannst sie übernehmen." : KIND_FIX[wrong!.kind] ?? "", `f'(x)=${ruleTex(good)}`)]);
  return { context: `fehler3 ${isRight ? "richtig" : wrong!.kind}`, steps: [
    { ...s1, hintRetry: `Leite das erste Glied ${inpE([f[0]], o).replace(/-/g, "−")} ab: ${inpE(derivE([f[0]]), o).replace(/-/g, "−")}. Vergleiche das mit der gezeigten Ableitung.` },
    { ...s2, hintRetry: `Vergleiche das erste Glied: ${inpE([f[0]], o).replace(/-/g, "−")} ergibt abgeleitet ${inpE(derivE([f[0]]), o).replace(/-/g, "−")}. Stimmt das mit der gezeigten Ableitung überein?` },
    { ...s3, hintRetry: `Das erste Glied ergibt abgeleitet ${inpE(derivE([f[0]]), o).replace(/-/g, "−")}. Verbessere danach die übrigen Glieder.` },
  ] };
}

// ableitung-regel-begruenden -----------------------------------------------------------

function regelBegruenden(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const k = pick(rng, [2, 3, 4]), c = pick(rng, [3, 5, 2]);
    const pool: { text: string; truth: boolean; why: string }[] = [
      { text: `Streckt man f mit dem Faktor ${k}, wird die Steigung an jeder Stelle ${k}-mal so groß.`, truth: true, why: `Der Faktor ${k} wirkt auf alle Steigungen: g′ = ${k} · f′.` },
      { text: "Die Steigung von f + g ist die Summe der Steigungen von f und g.", truth: true, why: "Summenregel: (f + g)′ = f′ + g′." },
      { text: `Der Graph von f + ${c} hat dieselben Steigungen wie f.`, truth: true, why: "Eine Verschiebung nach oben ändert keine Steigung." },
      { text: `Bei g(x) = f(x) − ${c} ist g′(x) = f′(x).`, truth: true, why: "Die Konstante fällt beim Ableiten weg." },
      { text: "Spiegelt man f an der x-Achse, wechselt an jeder Stelle das Vorzeichen der Steigung.", truth: true, why: "Die Spiegelung ist der Faktor −1: g′ = −f′." },
      { text: "Die Steigung von f · g ist das Produkt der Steigungen von f und g.", truth: false, why: "Für Produkte gibt es eine eigene Regel; die Steigungen werden nicht multipliziert." },
      { text: `Der Graph von f + ${c} hat an jeder Stelle eine um ${c} größere Steigung.`, truth: false, why: "Die Verschiebung ändert die Höhe, nicht die Steigung." },
      { text: `Staucht man f mit dem Faktor ½, wird die Steigung an jeder Stelle doppelt so groß.`, truth: false, why: "Stauchen mit ½ halbiert alle Steigungen." },
      { text: `Die Steigung von ${k}f ist die Steigung von f plus ${k}.`, truth: false, why: `Der Faktor ${k} wird multipliziert, nicht addiert.` },
      { text: "Die Steigung von f + g ist das Produkt der Steigungen von f und g.", truth: false, why: "Bei Summen werden die Steigungen addiert." },
    ];
    const nTrue = pick(rng, [1, 2, 2, 3]);
    const trues = sample(rng, pool.filter((p) => p.truth), nTrue), falses = sample(rng, pool.filter((p) => !p.truth), 4 - nTrue);
    const items = shuffle(rng, [...trues, ...falses]);
    const content: Content[] = items.map((it) => text(`${it.text} `, sel(["wahr", "falsch"], it.truth ? 0 : 1, [{ option: it.truth ? 1 : 0, message: "Überlege an einer Tangente: Was passiert mit ihrer Steigung?", why: it.why, tag: "falsch beurteilt", short: it.why, row: 0 } as never]) as unknown as Inline));
    return { context: "begr3", steps: [step("Entscheide für jede Aussage: wahr oder falsch?", content, `Prüfe die Aussagen an einer Tangente: Wie wirkt ein Faktor vor f auf ihre Steigung, wie eine Verschiebung nach oben?`, items.map((it) => `„${it.text}“ ist ${it.truth ? "wahr" : "falsch"}.`).join(" "), [wl("Aussagen prüfen", items.map((it, i) => `(${i + 1}) ${it.truth ? "wahr" : "falsch"}: ${it.why}`).join(" "))])] };
  }
  const ftex = (a: number, n: number) => `${a === 1 ? "" : tx0(a)}x^{${n}}`;
  const fplain = (a: number, n: number) => `${a === 1 ? "" : t(a)}${pv("x", n)}`;
  if (level === 1) {
    const { k, win, x0, n, a } = retry(() => {
      const xx = pick(rng, [1, 2]), nn = pick(rng, [2, 3, 4]), aa = pick(rng, [1, 1, 0.5, 2]);
      const kk = pick(rng, [0.25, 0.5, 2, 3, -1, -2]);
      const y = aa * xx ** nn;
      const w = windowOf([[xx, y], [xx, kk * y], [-xx, aa * (-xx) ** nn], [-xx, kk * aa * (-xx) ** nn]], { pad: 2, maxSpan: 20, minSpan: 8 });
      return w && decimals(aa * kk * nn * xx ** (nn - 1), 3) && decimals(aa * nn * xx ** (nn - 1), 3) ? { k: kk, win: w, x0: xx, n: nn, a: aa } : null;
    });
    const fs = r6(a * n * x0 ** (n - 1)), gs = r6(k * fs);
    const kTex = k === 0.25 ? "\\frac{1}{4}" : k === 0.5 ? "\\frac{1}{2}" : k === -1 ? "-" : k < 0 ? `-${-k}` : String(k);
    const graph = coord(win, { graphs: [{ fn: fnE([pw(a, n)]), label: "f" }, { fn: fnE([pw(k * a, n)]), label: "g", color: "accent" }], slopes: [{ at: [x0, a * x0 ** n], dx: 1, dy: fs }] });
    const mist = [
      ...(!same(fs, gs) ? [mis(fs, "g hat eine andere Steigung als f: Der Faktor wirkt auf alle Steigungen.", "Du hast die Steigung von f übernommen.", "begr.faktor-vergessen", { tag: "Faktor nicht angewendet", short: "Die Steigung ändert sich im selben Verhältnis wie der Graph.", row: 0 })] : []),
      ...(k !== 1 && decimals(fs / k, 3) && !same(fs / k, gs) ? [mis(r6(fs / k), "Bei Stauchen wird die Steigung kleiner, bei Strecken größer – im selben Verhältnis.", "Du hast durch den Faktor geteilt statt mit ihm multipliziert.", "begr.kehrwert", { tag: "Kehrwert", short: "Mit dem Faktor multiplizieren.", row: 0 })] : []),
    ];
    return { context: `begr1 n${n}`, steps: [{ ...step("Bestimme die Steigung von g.", [graph, text(`Der Graph von $f(x)=${ftex(a, n)}$ hat bei x = ${x0} die Steigung ${t(fs)}. Es ist `, `$g(x)=${kTex === "-" ? "-" : kTex + "\\cdot "}f(x)$.`, ` Steigung von g bei x = ${x0}: `, num(gs, { mistakes: mist }))],
      `Der Graph wird mit dem Faktor ${k === 0.5 ? "½" : k === 0.25 ? "¼" : t(k)} gestreckt oder gestaucht. Wie ändert sich die Steigung ${t(fs)} bei x = ${x0} dadurch?`, `g′(${x0}) = ${t(k)} · ${t(fs)} = ${t(gs)}.`, [
        wl("Faktor", `g entsteht aus f durch Multiplizieren mit ${t(k)}: Alle Höhen – und damit auch alle Steigungen – ändern sich im selben Verhältnis.`),
        wl("Rechnen", `${t(k)} · ${t(fs)} = ${t(gs)}.`, `g'(${x0})=${k < 0 ? `\\left(${tx0(k)}\\right)` : tx0(k)}\\cdot ${tx0(fs)}=${tx0(gs)}`),
      ]), hintRetry: `Die Steigung von f bei x = ${x0} ist ${t(fs)}. Der Faktor ${t(k)} wirkt auch auf sie: ${t(k)} · ${t(fs)}.` }] };
  }
  const { g, win, x0, n, a } = retry(() => {
    const xx = pick(rng, [1, 2, 3]), nn = pick(rng, [2, 3, 4]), aa = pick(rng, [1, 1, 0.5, 2, 3, 1.5]);
    const gg = pick(rng, [1, 2, 3, -1, -2, 0.5]);
    const pts: [number, number][] = [[xx, aa * xx ** nn], [xx, aa * xx ** nn + gg * xx], [-2, aa * (-2) ** nn + gg * -2], [2, aa * 2 ** nn + gg * 2]];
    const w = windowOf(pts, { pad: 2, maxSpan: 20, minSpan: 8 });
    return w && decimals(aa * nn * xx ** (nn - 1), 3) && aa * nn * xx ** (nn - 1) !== gg ? { g: gg, win: w, x0: xx, n: nn, a: aa } : null;
  });
  const fs = r6(a * n * x0 ** (n - 1)), gs = g;
  const base = (extra: Partial<Parameters<typeof coord>[1]> = {}) => coord(win, { graphs: [{ fn: fnE([pw(a, n)]), label: "f" }, { fn: fnE([pw(g, 1)]), label: "g", color: "accent" }], ...extra });
  const s1 = step("Bestimme die Steigungen.", [base(), text(`Gegeben: $f(x)=${ftex(a, n)}$ und $g(x)=${g === 1 ? "" : g === -1 ? "-" : tx0(g)}x$. Steigung von f bei x = ` + x0 + ": ", num(fs, { mistakes: [] }), "   Steigung von g: ", num(gs, { mistakes: [...(fs !== gs ? [mis(fs, "g ist eine Gerade: Ihre Steigung ist überall gleich dem Faktor vor x.", "Du hast die Steigung von f eingetragen.", "begr.g-wie-f", { tag: "Steigung von f", short: "Bei g: Faktor vor x.", row: 0 })] : [])] }))],
    `Bei der Geraden g steht die Steigung vor dem x. Bei f hilft dir f′(${x0}).`, `f′(${x0}) = ${t(fs)}, g′ = ${t(gs)}.`, [wl("Steigung von f", `f(x) = ${fplain(a, n)}: Die Steigung bei x = ${x0} ist ${t(fs)}.`), wl("Steigung von g", `g ist eine Gerade mit Steigung ${t(gs)}.`)]);
  const hv = r6(fs + gs);
  const s2 = step("Bestimme die Steigung der Summe.", [base({ graphs: [{ fn: fnE([pw(a, n)]), label: "f", color: "muted" }, { fn: fnE([pw(g, 1)]), label: "g", color: "muted" }, { fn: fnE([pw(a, n), pw(g, 1)]), label: "h", color: "accent" }] }), text(`Für h(x) = f(x) + g(x) gilt: Steigung von h bei x = ${x0}: `, num(hv, { mistakes: [...(!same(fs * gs, hv) && decimals(fs * gs, 3) ? [mis(r6(fs * gs), "Für Summen gilt: Die Steigungen werden addiert, nicht multipliziert.", "Du hast die Steigungen multipliziert.", "begr.produkt", { tag: "Steigungen multipliziert", short: "Bei Summen: Steigungen addieren.", row: 0 })] : [])] }))],
    `h(x) = f(x) + g(x). Wie hängen die Steigungen von f und g bei x = ${x0} mit der Steigung von h zusammen?`, `h′(${x0}) = ${t(fs)} + ${tp2(gs)} = ${t(hv)}.`, [wl("Summenregel", "Die Steigung von f + g ist die Summe der Steigungen.", `h'(${x0})=${tx0(fs)}+${tp2(gs).replace(/,/g, "{,}")}=${tx0(hv)}`)]);
  return { context: "begr2", steps: [
    { ...s1, hintRetry: `Bei f kommt die Hochzahl ${n} als Faktor nach vorn, die neue Hochzahl wird um 1 kleiner. Setze dann x = ${x0} ein.` },
    { ...s2, hintRetry: `Bei x = ${x0} hat f die Steigung ${t(fs)}, g die Steigung ${t(gs)}. Bilde die Summe der beiden Werte.` },
  ] };
}
const tx0 = (v: number) => { const r = r6(v); const [i, d] = String(r).split("."); return i + (d ? "{,}" + d : ""); };
const tp2 = (v: number) => (v < 0 ? `(${t(v)})` : t(v));

// ableitung-sachkontext-regeln ---------------------------------------------------------

interface Ctx { key: string; name: string; fn: string; what: (f: string) => string; tUnit: string; vName: string; vUnit: string; fUnit: string; forms: [number, number][] }
const SCTX: Ctx[] = [
  { key: "seifenkiste", name: "Seifenkiste", fn: "s", what: (f) => `Eine Seifenkiste rollt einen Hang hinab. Nach t Sekunden hat sie die Strecke ${f} (in m) zurückgelegt.`, tUnit: "s", vName: "Geschwindigkeit", vUnit: "m/s", fUnit: "m", forms: [[0.5, 2], [1, 2], [1.5, 2], [2, 2]] },
  { key: "rakete", name: "Wasserrakete", fn: "h", what: (f) => `Eine Wasserrakete steigt nach dem Start. Ihre Höhe beträgt nach t Sekunden ${f} (in m).`, tUnit: "s", vName: "Steiggeschwindigkeit", vUnit: "m/s", fUnit: "m", forms: [[1, 2], [2, 2], [3, 2], [0.5, 3]] },
  { key: "aufzug", name: "Aufzug", fn: "h", what: (f) => `Ein Lastenaufzug fährt an. Seine Höhe beträgt nach t Sekunden ${f} (in m).`, tUnit: "s", vName: "Geschwindigkeit", vUnit: "m/s", fUnit: "m", forms: [[0.25, 2], [0.5, 2]] },
  { key: "becken", name: "Becken", fn: "V", what: (f) => `Ein Becken wird gefüllt. Nach t Minuten enthält es ${f} (in Litern) Wasser.`, tUnit: "min", vName: "Zuflussrate", vUnit: "l/min", fUnit: "l", forms: [[0.5, 3], [1, 2], [2, 2], [3, 2]] },
  { key: "zug", name: "Zug", fn: "s", what: (f) => `Ein Zug beschleunigt nach dem Halt. Nach t Sekunden hat er die Strecke ${f} (in m) zurückgelegt.`, tUnit: "s", vName: "Geschwindigkeit", vUnit: "m/s", fUnit: "m", forms: [[0.5, 2], [1, 2]] },
  { key: "akku", name: "Akku", fn: "L", what: (f) => `Ein Akku wird geladen. Nach t Minuten beträgt die gespeicherte Energie ${f} (in Wh).`, tUnit: "min", vName: "Laderate", vUnit: "Wh/min", fUnit: "Wh", forms: [[0.5, 2], [1, 2], [0.25, 2]] },
];

function sachkontext(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const c = pick(rng, SCTX);
    const [a, n] = pick(rng, c.forms);
    const f: E = [pw(a, n)];
    const d = dOf(f, { v: "t" });
    const t0 = randInt(rng, 1, 4);
    const vAt = r6(evalE(derivE(f), t0));
    const fAt = r6(evalE(f, t0));
    const fTex = `${c.fn}(t)=${texE(f, { v: "t" })}`;
    // Variable t kursiv („nach $t$ Sekunden“); zählt wie die frühere Fassung
    const intro = keyLike(text(italT(c.what(`$${fTex}$`))), text(c.what(`$${fTex}$`)));
    const hint1 = `In ${c.fn}(t) hat t die Hochzahl ${n}. Die ${c.vName} ist die Ableitung dieser Größe nach der Zeit.`;
    const w1 = wl("Ableiten", `${c.vName} = Ableitung von ${c.fn}(t): Potenzregel.`, `v(t)=${d.tex}`);
    const s1 = step(`Bilde die Funktion der ${c.vName}.`, [intro, slotMath(`v(t)=\\slot{0}`, [tf(d.inp, "t", { mistakes: termMistakes(f, { v: "t" }, ["exp", "factor", "lin"], 3, 0) })])], hint1, `v(t) = ${d.inp.replace(/-/g, "−")}.`, [w1]);
    const s1R = { ...s1, hintRetry: `Im Term hat t die Hochzahl ${n}; sie kommt als Faktor nach vorn. Der Faktor ${t(a)} bleibt davor.` };
    if (level === 1) {
      const s2 = step(`Berechne die ${c.vName} zu einem Zeitpunkt.`, [intro, text(`Die ${c.vName} bei t = ${t0} ${c.tUnit}: v(${t0}) = `, num(vAt, { unit: c.vUnit, mistakes: [...(!same(fAt, vAt) ? [mis(fAt, `Das ist der Wert von ${c.fn}(${t0}), nicht die ${c.vName}.`, `Du hast ${t0} in ${c.fn} eingesetzt statt in v.`, "sach.in-f", { tag: `${c.fn} statt v`, short: `Die ${c.vName} ist v(t), die Ableitung.`, row: 0 })] : [])] }))],
        `Setze t = ${t0} ${c.tUnit} in v(t) ein, nicht in ${c.fn}(t).`, `v(${t0}) = ${t(vAt)} ${c.vUnit}.`, [wl("Einsetzen", `v(${t0}) = ${t(vAt)} ${c.vUnit}.`)]);
      const s2R = d.f.length === 1 && d.f[0].e === 1 && Math.abs(d.f[0].c) === 1
        ? s2
        : { ...s2, hintRetry: `Setze t = ${t0} in v(t) = ${mn(d.inp)} ein: ${substTerms(d.f, t0)}.` };
      return { context: `sach1 ${c.key}`, steps: [s1R, s2R] };
    }
    const s2 = step("Bestimme den Zeitpunkt.", [intro, text(`Die ${c.vName} beträgt ${t(vAt)} ${c.vUnit} nach `, num(t0, { unit: c.tUnit, mistakes: [...(decimals(vAt / (a * n), 3) && n === 3 && !same(vAt / (a * n), t0) ? [mis(r6(vAt / (a * n)), "Du musst noch die Wurzel ziehen: t² = …", "t² = Zahl: Es fehlt die Wurzel.", "sach.wurzel", { tag: "Wurzel fehlt", short: "Aus t² = c folgt t = √c.", row: 1 })] : [])] }))],
      `Die ${c.vName} beträgt ${t(vAt)} ${c.vUnit}. Setze v(t) gleich diesem Wert und löse nach t.`, `${d.inp.replace(/-/g, "−")} = ${t(vAt)} ergibt t = ${t0}.`, [wl("Gleichung", `v(t) = ${t(vAt)}.`, `${d.tex}=${tx0(vAt)}`), wl("Lösen", `Da t ≥ 0 gilt, ist t = ${t0} ${c.tUnit}.`)]);
    return { context: `sach2 ${c.key}`, steps: [s1R, { ...s2, hintRetry: n === 3
      ? `Setze ${mn(d.inp)} = ${t(vAt)}. Danach bleibt t² allein; ziehe die Wurzel.`
      : `Setze ${mn(d.inp)} = ${t(vAt)}. Teile danach beide Seiten durch ${mn(a * n)}.` }] };
  }
  const ball = pick(rng, [
    { key: "ball", what: (f: string) => `Ein Ball wird senkrecht nach oben geworfen. Seine Höhe beträgt nach t Sekunden ${f} (in m).` },
    { key: "fontaene", what: (f: string) => `Ein Wasserstrahl einer Fontäne steigt auf. Die Höhe eines Tropfens beträgt nach t Sekunden ${f} (in m).` },
    { key: "tennis", what: (f: string) => `Ein Tennisball wird senkrecht nach oben geschlagen. Seine Höhe beträgt nach t Sekunden ${f} (in m).` },
    { key: "stein", what: (f: string) => `Ein Stein wird von einer Brücke senkrecht nach oben geworfen. Seine Höhe über dem Wasser beträgt nach t Sekunden ${f} (in m).` },
    { key: "volley", what: (f: string) => `Ein Volleyball wird hochgespielt. Seine Höhe beträgt nach t Sekunden ${f} (in m).` },
  ]);
  const { v0, h0, t1, t2, V, tt } = retry(() => {
    const vv = pick(rng, [10, 15]);
    const hh = ball.key === "stein" ? pick(rng, [3, 5]) : pick(rng, [0, 0, 1, 2, 1.5]);
    const tv = vv / 10;
    const land = (vv + Math.sqrt(vv * vv + 20 * hh)) / 10;
    const a1 = pick(rng, [0.5, 1, 1.5, 2].filter((x) => x < tv));
    const a2 = pick(rng, [1, 1.5, 2, 2.5, 3, 3.5].filter((x) => x > tv && x < land - 0.2));
    if (a1 === undefined || a2 === undefined) return null;
    const VV = pick(rng, [-5, -10, -15]);
    const tq = (vv - VV) / 10;
    if (tq > land - 0.2 || tq <= tv || tq === a1 || tq === a2) return null;
    return { v0: vv, h0: hh, t1: a1, t2: a2, V: VV, tt: tq };
  });
  const f: E = [pw(-5, 2), pw(v0, 1), ...(h0 ? [pw(h0, 0)] : [])];
  const d = dOf(f, { v: "t" });
  const intro = keyLike(text(italT(ball.what(`$h(t)=${texE(f, { v: "t" })}$`))), text(ball.what(`$h(t)=${texE(f, { v: "t" })}$`)));
  const v1 = r6(evalE(derivE(f), t1)), v2 = r6(evalE(derivE(f), t2));
  // Stein von der Brücke: Skizze ohne Maße (Abwurfhöhe über dem Wasser nur als Strecke, keine Scheitelhöhe)
  const bild: Content[] = ball.key === "stein" ? [keyless(steinSkizze())] : [];
  const s1 = step("Bilde die Funktion der Geschwindigkeit.", [intro, ...bild, slotMath("v(t)=\\slot{0}", [tf(d.inp, "t", { mistakes: termMistakes(f, { v: "t" }, ["exp", "factor", "lin", "const"], 3, 0) })])], `Der Höhenterm hat ${f.length} Glieder. Leite jedes nach t ab${f.some((tm) => tm.e === 0) ? "; eine Zahl ohne t fällt weg" : ""}.`, `v(t) = ${d.inp.replace(/-/g, "−")}.`, [wl("Ableiten", "Potenzregel; ein Glied ohne t fällt weg.", `v(t)=${d.tex}`)]);
  const hMist = (tq: number, vq: number) => { const h = r6(evalE(f, tq)); return !same(h, vq) ? [mis(h, "Das ist die Höhe, nicht die Geschwindigkeit. Die Geschwindigkeit ist die Ableitung.", `Du hast ${t(tq)} in h eingesetzt statt in v.`, "sach.in-h", { tag: "Höhe statt v", short: "Die Geschwindigkeit ist v(t).", row: 0 })] : []; };
  const s2 = step("Berechne die Geschwindigkeit zu zwei Zeitpunkten.", [intro, mathPair(t1, t2, v1, v2, hMist(t1, v1), hMist(t2, v2))],
    `Setze t = ${t(t1)} und t = ${t(t2)} in v(t) ein. Was bedeutet ein negatives Ergebnis für die Bewegung?`, `v(${t(t1)}) = ${t(v1)} m/s und v(${t(t2)}) = ${t(v2)} m/s.`, [wl("Einsetzen", `v(${t(t1)}) = ${t(v1)} und v(${t(t2)}) = ${t(v2)}.`), wl("Deuten", `Bei ${t(v1)} m/s steigt der Körper${v1 > 0 ? "" : ", bei negativem Vorzeichen fällt er"}; bei ${t(v2)} m/s ${v2 > 0 ? "steigt" : "fällt"} er.`)]);
  const s3 = step("Bestimme den Zeitpunkt.", [intro, text(`Die Geschwindigkeit beträgt ${t(V)} m/s nach `, num(tt, { unit: "s"}))],
    `Die vorgegebene Geschwindigkeit ist ${t(V)} m/s. Setze v(t) gleich diesem Wert und löse nach t.`, `${d.inp.replace(/-/g, "−")} = ${t(V)} ergibt t = ${t(tt)}.`, [wl("Gleichung", `v(t) = ${t(V)}.`, `${d.tex}=${tx0(V)}`), wl("Lösen", `t = ${t(tt)} s.`)]);
  void h0;
  const linProd = r6(f[0].c * f[0].e);
  const s2Cand = `Setze zuerst t = ${t(t1)} in v(t) ein. Rechne ${mn(linProd)} · ${t(t1)}.`;
  const s2Retry = s2Cand.includes(t(v1)) || s2Cand.includes(t(v2))
    ? `Setze t = ${t(t1)} in v(t) ein: Das konstante Glied ${mn(v0)} bleibt stehen, das t-Glied ziehst du ab.`
    : s2Cand;
  return { context: `sach3 ${ball.key}`, steps: [
    { ...s1, hintRetry: `Das erste Glied hat die Hochzahl ${f[0].e}; sie kommt als Faktor nach vorn.${f.some((tm) => tm.e === 0) ? " Das Glied ohne t fällt weg." : ""}` },
    { ...s2, hintRetry: s2Retry },
    { ...s3, hintRetry: `Setze ${mn(d.inp)} = ${t(V)}. Bringe danach das konstante Glied ${mn(v0)} auf die andere Seite.` },
  ] };
}

/** „nach t Sekunden“ → t als Variable (kursiv) */
const italT = (s: string) => s.replace("nach t Sekunden", "nach $t$ Sekunden");

/** Stein von der Brücke nach oben: Abwurfhöhe über dem Wasser als h(0), Wasser benannt (ohne Maße).
 *  Der Stein liegt auf der Fahrbahn (dort endet h(0)); das Geländer durchgezogen (grau wäre gestrichelt und läse sich als Raster, wie beim Balkon in Tinte). */
function steinSkizze(): SketchContent {
  const sk = fall({ scene: "bridge", object: "stone", direction: "up", base: "h(0)" });
  const deck = Math.max(...sk.items.map((it) => (it.k === "rect" && it.fill === "muted" && !it.hatch ? it.at[1] + it.h : 0)));
  const items = sk.items.map((it): SketchItem => (it.k === "icon" ? { ...it, at: [it.at[0], deck] as Pt }
    : it.k === "line" && it.color === "muted" ? { k: "line", from: it.from, to: it.to } : it));
  return { ...sk, items: [...items, { k: "text", at: [0.3, 0.45], text: "Wasser", place: "e", color: "muted" }] };
}

function mathPair(t1: number, t2: number, v1: number, v2: number, m1: ReturnType<typeof mis>[], m2: ReturnType<typeof mis>[]): Content {
  return text(`v(${t(t1)}) = `, num(v1, { unit: "m/s", mistakes: m1 }), `   v(${t(t2)}) = `, num(v2, { unit: "m/s", mistakes: m2 }));
}

// ---------------------------------------------------------------------------
// Registrierung

const blockList: BlockDef[] = [
  { id: "ableitung-potenzregel", levels: ALL, generate: potenzregel },
  { id: "ableitung-faktor-summe", levels: ALL, generate: faktorSumme },
  { id: "ableitung-negative-exponenten", levels: ALL, generate: negExp },
  { id: "ableitung-wurzel", levels: ALL, generate: wurzel },
  { id: "ableitung-umformen-vorab", levels: ALL, generate: umformenVorab },
  { id: "ableitung-parameter", levels: ALL, generate: parameter },
  { id: "ableitung-an-stelle-regeln", levels: ALL, generate: anStelle },
  { id: "ableitung-stelle-finden", levels: ALL, generate: stelleFinden },
  { id: "ableitung-fehler-finden", levels: ALL, generate: fehlerFinden },
  { id: "ableitung-regel-begruenden", levels: ALL, generate: regelBegruenden },
  { id: "ableitung-sachkontext-regeln", levels: ALL, generate: sachkontext },
  ...k11TangenteBlocks,
  ...k11TrigBlocks,
];

/** alle Generatoren: Zeilenverweise der Fehlerhinweise auf vorhandene Zeilen des Lösungswegs begrenzen */
export const k11AbleitungsregelnBlocks: BlockDef[] = texFixBlocks(blockList.map((b) => ({ ...b, generate: (level: Level, rng: Rng) => clampRows(b.generate(level, rng)) })));
