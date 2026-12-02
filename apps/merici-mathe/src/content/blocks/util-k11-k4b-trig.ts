// Klasse 11 · 4.6 Ableitung trigonometrischer Funktionen und Streifzug (Leibniz-Schreibweise, Zuwachs).
// Stellen sind Vielfache von π/12 (n12 · π/12); alle Sollwerte kommen aus dem Term-Objekt (util-k11-k4b).

import type { BlockDef, Content, Inline, Level, MathContent, Rng } from "../types";
import { evaluateTerm, parseTerm } from "@schule/luecken/src/content/term";
import { piCoord } from "./util-k10-k6";
import {
  coin, decimals, derivE, dOf, dollars as M, evalE, fnE, inpE, int, isWhole, mathOf, mis, num, nz, pick, pw, r6, randInt, retry, sample, segmentGraph, shuffle, slotMath, step, t, termMistakes, text, texE, tg, tx, trig, wl,
  type Draft, type E, type TermMist,
} from "./util-k11-k4b";

const ALL: Level[] = [1, 2, 3];
const mn = (v: number | string) => String(v).replace(/-/g, "−");
const FN = (rng: Rng) => pick(rng, ["f", "f", "g", "h"]);

// ---------------------------------------------------------------------------
// Vielfache von π

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
/** n12 · π/12 als gekürztes p/q · π */
function piFrac(n12: number): { p: number; q: number } { if (n12 === 0) return { p: 0, q: 1 }; const g = gcd(n12, 12); return { p: n12 / g, q: 12 / g }; }
/** „π/2“, „3π/2“, „2π“, „0“ (Text, ohne Vorzeichen-Sonderfall) */
export function piTxt(n12: number): string {
  const { p, q } = piFrac(Math.abs(n12));
  const sg = n12 < 0 ? "−" : "";
  if (p === 0) return "0";
  return `${sg}${p === 1 ? "" : p}π${q === 1 ? "" : "/" + q}`;
}
export function piTex(n12: number): string {
  const { p, q } = piFrac(Math.abs(n12));
  const sg = n12 < 0 ? "-" : "";
  if (p === 0) return "0";
  if (q === 1) return `${sg}${p === 1 ? "" : p}\\pi`;
  return `${sg}\\frac{${p === 1 ? "" : p}\\pi}{${q}}`;
}
const x12 = (n12: number) => (n12 * Math.PI) / 12;

/** Selbstprüfung beim Erzeugen: Term-Feld-Lösung stimmt numerisch mit dem erwarteten Wert überein */
function assertTerm(answer: string, expect: (x: number) => number, what: string) {
  const p = parseTerm(answer);
  if (!p.ok) throw new Error(`${what}: Lösung „${answer}“ nicht lesbar`);
  for (const x of [0.3, 1.7, -2.2]) if (Math.abs(evaluateTerm(p.node, { x }) - expect(x)) > 1e-9) throw new Error(`${what}: Lösung „${answer}“ stimmt bei x = ${x} nicht`);
}

// ---------------------------------------------------------------------------
// Terme mit Sinus/Kosinus

const tName = (k: "sin" | "cos", c: number) => `${c === 1 ? "" : c === -1 ? "−" : mn(String(c).replace(".", ","))}${k}(x)`;
const D = (f: E) => dOf(f);
const tfT = (answer: string, mistakes: TermMist[] = [], pi = false) => tg(answer, { trig: true, powers: true, fraction: true, ...(pi ? { pi: true } : {}), mistakes });

/** typische Fehler bei Sinus/Kosinus: Vorzeichen, gleiche Funktion, Faktor fehlt, Konstante bleibt */
function trigMistakes(f: E, row = 0): TermMist[] {
  const good = f.map((tm) => derivE([tm])[0] ?? null);
  const out: TermMist[] = [];
  const build = (i: number, repl: E[number] | null) => inpE(good.map((g, j) => (j === i ? repl : g)).filter((g): g is E[number] => !!g));
  f.forEach((tm, i) => {
    if (tm.k) {
      const g = good[i]!;
      out.push({ term: build(i, { ...g, c: -g.c }), message: tm.k === "sin" ? "Nur (cos(x))′ hat ein Minuszeichen: (sin(x))′ = cos(x)." : "Aus cos wird −sin: Das Minuszeichen gehört dazu.", why: tm.k === "sin" ? "Du hast bei der Ableitung von sin ein Minus gesetzt." : "Bei der Ableitung von cos fehlt das Minuszeichen.", tag: "Vorzeichen", short: "(sin(x))′ = cos(x) und (cos(x))′ = −sin(x).", code: "trig.vorzeichen", row });
      out.push({ term: build(i, { ...tm }), message: tm.k === "sin" ? "Die Ableitung von sin(x) ist cos(x), nicht sin(x)." : "Die Ableitung von cos(x) ist −sin(x), nicht cos(x).", why: "Sinus und Kosinus gehen beim Ableiten ineinander über.", tag: "gleiche Funktion", short: "sin ↔ cos.", code: "trig.gleiche-funktion", row });
      if (Math.abs(tm.c) !== 1 && !tm.piDiv) out.push({ term: build(i, { ...g, c: g.c / tm.c }), message: "Der Vorfaktor bleibt beim Ableiten stehen.", why: "Du hast den Faktor vor sin bzw. cos vergessen.", tag: "Faktor vergessen", short: "Der Faktor bleibt stehen.", code: "trig.faktor-fehlt", row });
    } else if (tm.e === 0) {
      out.push({ term: build(i, { ...tm }), message: "Die Ableitung einer Zahl ohne x ist 0.", why: "Eine Konstante fällt beim Ableiten weg.", tag: "Konstante bleibt", short: "Konstante Glieder fallen weg.", code: "trig.konstante", row });
    }
  });
  const pows = f.filter((tm) => !tm.k && tm.e > 1);
  if (pows.length) out.push(...termMistakes(f, {}, ["exp", "factor"], 1, row));
  return out;
}

// ---------------------------------------------------------------------------
// Koordinatensysteme mit π-Achse

function piWin(den: number, amp: number, to = 2 * den) { return piCoord(0, to, den, -amp - 1, amp + 1, 1); }
const tangent = (m: number, x0: number, y0: number, w = 0.8) => segmentGraph(m, x0, y0, [x0 - w, x0 + w], { color: "coral" });
const slopeAt = (f: E, n12: number) => r6(evalE(derivE(f), x12(n12)));
const valAt = (f: E, n12: number) => r6(evalE(f, x12(n12)));
const snapInt = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v) : v);

// ableitung-sin-cos-vermutung -------------------------------------------------------------

const POS = ["positiv", "negativ", "null"];
function vermutung(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const kind = pick(rng, ["sin", "cos"] as const);
    const k = level === 1 ? pick(rng, [1, 2, 3, 4]) : pick(rng, [1, -1]);
    const f: E = [trig(kind, k)];
    const pool = level === 1 ? [0, 6, 12, 18, 24] : [0, 3, 6, 9, 12, 15, 18, 21];
    const ns = sample(rng, pool, 3).sort((a, b) => a - b);
    const den = level === 1 ? 2 : 4;
    const amp = Math.abs(k);
    const win = piWin(den, amp, level === 1 ? 4 : 8);
    const L = ["A", "B", "C"];
    const graph = { ...win, graphs: [{ fn: fnE(f), label: "f" }, ...ns.map((n) => tangent(slopeAt(f, n), x12(n), valAt(f, n)))], points: ns.map((n, i) => ({ at: [x12(n), valAt(f, n)] as [number, number], label: L[i] })) } as Content;
    const opts = level === 1 ? [`−${amp}`, "0", `${amp}`] : POS;
    const idx = (s: number) => (level === 1 ? (s < 0 ? 0 : s === 0 ? 1 : 2) : s > 1e-9 ? 0 : s < -1e-9 ? 1 : 2);
    const lines: Content[] = ns.map((n, i) => {
      const s = slopeAt(f, n);
      const right = idx(s);
      return text(`Steigung der Tangente in ${L[i]}: `, { gap: "select", options: opts, answer: right, mistakes: opts.map((_, o) => o).filter((o) => o !== right).map((o) => ({ option: o, message: level === 1 ? "Schau genau: Steigt die Kurve dort, fällt sie oder verläuft sie waagerecht?" : "Steigt die Kurve dort, fällt sie oder verläuft sie waagerecht?", why: `In ${L[i]} ${s > 1e-9 ? "steigt" : s < -1e-9 ? "fällt" : "verläuft"} der Graph${s === 0 ? " waagerecht" : ""}.`, tag: "falsch abgelesen", short: `In ${L[i]} ${s > 1e-9 ? "steigt" : s < -1e-9 ? "fällt" : "ist die Tangente waagerecht"}.`, row: 0 })) } as Inline);
    });
    const name = `f(x)=${texE(f)}`;
    const word = (v: number) => (v > 1e-9 ? "positiv" : v < -1e-9 ? "negativ" : "waagerecht");
    const expl = ns.map((n, i) => `${L[i]}: ${level === 1 ? t(slopeAt(f, n)) : word(slopeAt(f, n))}`).join(", ");
    return { context: `verm${level} ${kind}`, steps: [step(level === 1 ? "Lies die Steigungen der Tangenten ab." : "Bestimme, ob die Steigung positiv, negativ oder null ist.", [{ t: "math", tex: name }, graph, ...lines], `Bei ${L[0]} (x = ${piTxt(ns[0])}), ${L[1]} (x = ${piTxt(ns[1])}) und ${L[2]} (x = ${piTxt(ns[2])}): Steigt die Kurve dort, fällt sie oder verläuft sie waagerecht?`, `Steigungen: ${expl}.`, [
      wl("Tangenten betrachten", "An Hoch- und Tiefpunkten ist die Tangente waagerecht (Steigung 0), dazwischen steigt oder fällt sie.", undefined),
      wl("Eintragen", ns.map((n, i) => `${L[i]} bei x = ${piTxt(n)}: ${level === 1 ? t(slopeAt(f, n)) : word(slopeAt(f, n))}`).join("; ") + "."),
    ])] };
  }
  const kind = pick(rng, ["sin", "cos"] as const);
  const k = pick(rng, [1, 2, 3, 4, 5, 6, 0.5, 1.5, -1, -2, -3, -4, -5, -6]);
  const f: E = [trig(kind, k)];
  const d = D(f);
  const st = pick(rng, [-12, -6, 0]);
  const ns = [0, 1, 2, 3, 4].map((j) => st + 6 * j);
  const vals = ns.map((n) => snapInt(slopeAt(f, n)));
  const table: Content = { t: "table", head: [["Stelle x"], ...ns.map((n) => [piTxt(n)])], rows: [[["Steigung der Tangente an f"], ...vals.map((v) => [t(v)])]] };
  const cands = [{ k: kind === "sin" ? "cos" : "sin", c: kind === "sin" ? k : -k, ok: true }, { k: kind === "sin" ? "cos" : "sin", c: kind === "sin" ? -k : k, ok: false, why: "Vorzeichen" }, { k: kind, c: k, ok: false, why: "gleiche" }, { k: kind, c: -k, ok: false, why: "gleiche" }] as { k: "sin" | "cos"; c: number; ok: boolean; why?: string }[];
  const order = shuffle(rng, cands);
  const choiceC: Content = {
    t: "choice", options: order.map((c) => tName(c.k, c.c)), answer: [order.findIndex((c) => c.ok)],
    mistakes: order.flatMap((c, i) => (c.ok ? [] : [{ option: i, message: c.why === "Vorzeichen" ? "Achte auf das Vorzeichen: Vergleiche die Tabelle Stelle für Stelle mit den Werten der gewählten Funktion – an jeder Tabellenstelle stimmt das Vorzeichen nicht." : "Die Steigung von f ist an diesen Stellen nicht gleich dem Funktionswert von f.", why: c.why === "Vorzeichen" ? "Die Werte in der Tabelle haben das umgekehrte Vorzeichen." : `Die Tabellenwerte passen nicht zu ${tName(c.k, c.c)}: Sie wären dort anders.`, tag: c.why === "Vorzeichen" ? "Vorzeichen" : "sin/cos verwechselt", short: "Steigungswerte mit den Funktionswerten vergleichen.", row: 0 }])),
  } as Content;
  return { context: `verm3 ${kind}`, steps: [{ ...step("Welche Funktion ist die Ableitung?", [{ t: "math", tex: `f(x)=${texE(f)}` }, text("Die Tangenten an den Graphen von f haben in den Stellen folgende Steigungen:"), table, choiceC],
    `Die Steigungen in der Tabelle sind ${vals.map((v) => t(v)).join(", ")}. Welche der vier Funktionen liefert genau diese Werte?`, `f′(x) = ${mn(d.inp)}.`, [
      wl("Bogenmaß", "Wir rechnen im Bogenmaß (x in Vielfachen von π); nur dort gilt (sin(x))′ = cos(x)."),
      wl("Werte vergleichen", `Die Steigungswerte ${vals.map((v) => t(v)).join(", ")} sind die Funktionswerte von ${mn(d.inp)}.`),
      wl("Ergebnis", `f′(x) = ${mn(d.inp)}.`, `f'(x)=${d.tex}`),
    ]), hintRetry: `In der Tabelle steht bei x = ${piTxt(ns[0])} die Steigung ${t(vals[0])}. Vergleiche diesen Wert mit den vier Funktionen.` }] };
}

// ableitung-sin-cos-regel ---------------------------------------------------------------

function regel(level: Level, rng: Rng): Draft {
  const nm = FN(rng);
  let f: E;
  if (level === 1) {
    f = [trig(pick(rng, ["sin", "cos"] as const), pick(rng, [1, 2, 3, 4, 5, 6, 8, 10, 12, -1, -2, -3, -4, -5, -6, -8, -10, -12]))];
  } else if (level === 2) {
    f = retry(() => {
      const shape = pick(rng, [0, 1, 2, 3]);
      const k1 = nz(rng, -5, 5), k2 = nz(rng, -5, 5);
      if (shape === 0) return [trig("cos", k1), trig("sin", k2)] as E;
      if (shape === 1) return [pw(pick(rng, [1, 2, 3, 4, 5]), pick(rng, [2, 3, 4])), trig(pick(rng, ["sin", "cos"] as const), pick(rng, [-1, 1, -2, 2, -3, 3]))] as E;
      if (shape === 2) return [trig(pick(rng, ["sin", "cos"] as const), k1), pw(pick(rng, [1, -1, 2, 3, -2]), pick(rng, [1, 2, 3]))] as E;
      return [pw(nz(rng, -4, 4), pick(rng, [2, 3])), trig(pick(rng, ["sin", "cos"] as const), k1), pw(nz(rng, -5, 5), 1)] as E;
    });
  } else {
    f = retry(() => {
      const shape = pick(rng, [0, 0, 1, 1, 2, 3]);
      const kd = pick(rng, ["sin", "cos"] as const);
      if (shape === 0) return [pw(nz(rng, -9, 9), 0), trig(kd, pick(rng, [1, -1, 2, -2, 3]))] as E;
      if (shape === 1) return [trig(kd, pick(rng, [0.5, 0.25, 1 / 3, 0.75, -0.5, -0.25, 1.5, 2.5]))] as E;
      if (shape === 2) return [trig(kd, pick(rng, [1, 2, 3, 4, 5, 6]), true)] as E;
      return [pw(pick(rng, [1, -1, 2]), pick(rng, [2, 3])), trig(kd, pick(rng, [-3, -2, 2, 3, 4])), pw(nz(rng, -6, 6), 0)] as E;
    });
  }
  const d = D(f);
  const pi = level === 3;
  const trigTm = f.find((tm) => tm.k)!;
  const g = tfT(d.inp, trigMistakes(f, 1), pi);
  const s = step("Bilde die Ableitung.", [{ t: "math", tex: `${nm}(x)=${texE(f)}` }, slotMath(`${nm}'(x)=\\slot{0}`, [g as never])],
    level === 1
      ? `In ${nm}(x) steht ${trigTm.k}(x) mit dem Faktor ${mn(trigTm.c)}. Was entsteht daraus beim Ableiten?`
      : level === 2
        ? (f.filter((tm) => tm.k).length === 1
          ? `In ${nm}(x) stehen ${f.length} Glieder. Welches Glied enthält sin(x) oder cos(x), und welches Vorzeichen bekommt seine Ableitung?`
          : `In ${nm}(x) stehen ${f.length} Glieder. Welche Glieder enthalten sin(x) oder cos(x), und welches Vorzeichen bekommen ihre Ableitungen?`)
        : `In ${nm}(x) steht ein Glied mit ${trigTm.k}(x). Was ergibt die Ableitung von ${trigTm.k}(x), mit oder ohne Minus?`, `${nm}′(x) = ${mn(d.inp)}.`, [
      wl("Regeln", "(sin(x))′ = cos(x) und (cos(x))′ = −sin(x). Faktor- und Summenregel gelten wie gewohnt.", `(\\operatorname{sin} x)'=\\operatorname{cos} x\\qquad(\\operatorname{cos} x)'=-\\operatorname{sin} x`),
      wl("Anwenden", `${nm}′(x) = ${mn(d.inp)}.`, `${nm}'(x)=${d.tex}`),
    ]);
  const steps: Draft["steps"] = [{ ...s, hintRetry: `Der Vorfaktor ${t(trigTm.c)} bleibt beim Ableiten stehen. Leite ${trigTm.k}(x) mit der Ableitungsregel ab.` }];
  if (level === 1) {
    const right = "$\\cos(x)$";
    const wrongs = ["$\\sin(x)$", "beide", "keine"];
    const order = shuffle(rng, [right, ...wrongs]);
    const mw: Record<string, [string, string, string]> = {
      [wrongs[0]]: ["Die Ableitung von sin(x) ist cos(x) – ohne Minus.", "Du hast das Minus an der falschen Stelle.", "sin ohne Minus"],
      [wrongs[1]]: ["Nur eine der beiden Funktionen bekommt beim Ableiten ein Minus.", "Du hast das Minus verdoppelt.", "beide"],
      [wrongs[2]]: ["Eine der beiden Funktionen bekommt ein Minus: (cos(x))′ = −sin(x).", "Du hast das Minus übersehen.", "kein Minus"],
    };
    steps.push(step("Welche Funktion bekommt beim Ableiten ein Minus?", [{ t: "math", tex: "(\\operatorname{sin} x)'" }, text(" und "), { t: "math", tex: "(\\operatorname{cos} x)'" }, { t: "choice", options: order, answer: [order.indexOf(right)], mistakes: order.flatMap((w, i) => (w === right ? [] : [{ option: i, message: mw[w][0], why: mw[w][1], tag: mw[w][2], short: mw[w][0], row: 0 }])) }],
      "Leite sin(x) und cos(x) je einmal ab und vergleiche die Vorzeichen.", "(sin(x))′ = cos(x) und (cos(x))′ = −sin(x): Nur der Kosinus bekommt ein Minus.", [
        wl("Merken", "Sinus ableiten ergibt Kosinus; Kosinus ableiten ergibt minus Sinus."),
      ]));
  }
  return { context: `regel${level}`, steps };
}

// ableitung-sin-cos-steigung -------------------------------------------------------------

function steigung(level: Level, rng: Rng): Draft {
  const nm = FN(rng);
  if (level <= 2) {
    const kd = pick(rng, ["sin", "cos"] as const);
    const f: E = level === 1 ? [trig(kd, nz(rng, -6, 6))] : [pw(pick(rng, [-9, -5, -3, -2, -1, 1, 2, 3, 5, 9]) , 0), trig(kd, pick(rng, [-9, -5, -3, -2, -1, 1, 2, 3, 5, 9]))].slice(coin(rng, 0.5) ? 0 : 1) as E;
    const n = pick(rng, level === 1 ? [0, 6, 12] : [0, 6, 12, 18, 24]);
    const d = D(f);
    const v = snapInt(slopeAt(f, n));
    const fv = snapInt(valAt(f, n));
    const mist = [...(fv !== v ? [mis(fv, `Gefragt ist ${nm}′(${piTxt(n)}), nicht der Funktionswert.`, "Du hast die Stelle in f statt in f′ eingesetzt.", "sc.in-f", { tag: "in f eingesetzt", short: "In f′ einsetzen.", row: 1 })] : []), ...(v !== 0 ? [mis(-v, "Achte auf das Vorzeichen bei cos bzw. −sin.", "Das Vorzeichen stimmt nicht.", "sc.vorzeichen", { tag: "Vorzeichen", short: "(cos(x))′ = −sin(x).", row: 1 })] : [])];
    const trigTm = f.find((tm) => tm.k);
    const useV = kd === "sin" ? "cos" : "sin";
    const sp = snapInt(useV === "sin" ? Math.sin(x12(n)) : Math.cos(x12(n)));
    const s1 = step("Bilde die Ableitung.", [{ t: "math", tex: `${nm}(x)=${texE(f)}` }, text(`Gesucht ist die Steigung an der Stelle x₀ = ${piTxt(n)}.`), slotMath(`${nm}'(x)=\\slot{0}`, [tfT(d.inp, trigMistakes(f, 0)) as never])],
      trigTm
        ? `In ${nm}(x) steht ${trigTm.k}(x) mit dem Faktor ${mn(trigTm.c)}. Welche Funktion entsteht daraus beim Ableiten?`
        : `In ${nm}(x) steht nur die Zahl ${mn(f[0].c)} ohne x. Was ist ihre Ableitung?`, `${nm}′(x) = ${mn(d.inp)}.`, [wl("Ableiten", "(sin(x))′ = cos(x), (cos(x))′ = −sin(x); Konstanten fallen weg.", `${nm}'(x)=${d.tex}`)]);
    const s2 = step("Berechne die Steigung an der Stelle.", [{ t: "math", tex: `${nm}'(x)=${d.tex}` }, slotMath(`${nm}'\\left(${piTex(n)}\\right)=\\slot{0}`, [num(v, { signed: true, decimal: false, mistakes: mist }) as never])],
      trigTm
        ? `Setze x = ${piTxt(n)} in f′ ein und nutze den Sonderwert von ${useV}(x).`
        : `Die Ableitung einer Zahl ohne x ist 0; setze die Stelle trotzdem ein.`, `${nm}′(${piTxt(n)}) = ${t(v)}.`, [wl("Einsetzen", `cos und sin an der Stelle ${piTxt(n)}: sin = ${t(snapInt(Math.sin(x12(n))))}, cos = ${t(snapInt(Math.cos(x12(n))))}. Damit ${nm}′(${piTxt(n)}) = ${t(v)}.`)]);
    return { context: `steig${level}`, steps: [
      trigTm ? { ...s1, hintRetry: `Der Vorfaktor ${mn(trigTm.c)} bleibt stehen. Leite ${trigTm.k}(x) mit der Ableitungsregel ab.` } : s1,
      trigTm && Math.abs(trigTm.c) > 1 && sp !== v
        ? { ...s2, hintRetry: `Setze x = ${piTxt(n)} in f′ ein. Dort ist ${useV}(${piTxt(n)}) = ${t(sp)}.` }
        : s2,
    ] };
  }
  // exakte Werte [Wurzelzahl, Nenner]: sin bzw. cos an π/6, π/4, π/3
  const EX: Record<string, { sin: [number, number]; cos: [number, number]; n12: number; tex: string }> = {
    "π/6": { sin: [1, 2], cos: [3, 2], n12: 2, tex: "\\frac{\\pi}{6}" },
    "π/4": { sin: [2, 2], cos: [2, 2], n12: 3, tex: "\\frac{\\pi}{4}" },
    "π/3": { sin: [3, 2], cos: [1, 2], n12: 4, tex: "\\frac{\\pi}{3}" },
  };
  const label = pick(rng, ["π/6", "π/4", "π/4", "π/3"]);
  const kd = pick(rng, ["sin", "cos"] as const);
  const kk = pick(rng, [1, 3, 5, 7, 9, 11]) * pick(rng, [1, -1]);
  const ex = EX[label];
  const f: E = [trig(kd, kk)];
  const d = D(f);
  // f′ = kk·cos (bei sin) bzw. −kk·sin (bei cos)
  const [rad, den] = kd === "sin" ? ex.cos : ex.sin;
  const coefV = kd === "sin" ? kk : -kk;
  const s1 = step("Bilde die Ableitung.", [{ t: "math", tex: `${nm}(x)=${texE(f)}` }, text(`Gesucht ist die Steigung an der Stelle x₀ = ${label}.`), slotMath(`${nm}'(x)=\\slot{0}`, [tfT(d.inp, trigMistakes(f, 0)) as never])], `In ${nm}(x) steht ${kd}(x) mit dem Faktor ${mn(kk)}. Welche Funktion entsteht daraus beim Ableiten?`, `${nm}′(x) = ${mn(d.inp)}.`, [wl("Ableiten", "(sin(x))′ = cos(x), (cos(x))′ = −sin(x).", `${nm}'(x)=${d.tex}`)]);
  if (Math.abs((coefV * Math.sqrt(rad)) / den - slopeAt(f, ex.n12)) > 1e-5) throw new Error("sin-cos-steigung L3: Wert stimmt nicht");
  const cs = coefV === 1 ? "" : coefV === -1 ? "-" : String(coefV);
  const ansStr = rad === 1 ? `${coefV}/${den}` : `${cs}√${rad}/${den}`;
  const other = rad === 2 ? 3 : 2;
  const mistS: TermMist[] = [
    { term: rad === 1 ? `${-coefV}/${den}` : `${cs === "-" ? "" : cs === "" ? "-" : -coefV}√${rad}/${den}`, message: "Achte auf das Vorzeichen von cos bzw. −sin.", why: "Das Vorzeichen des Ergebnisses stimmt nicht.", tag: "Vorzeichen", short: "Vorzeichen von f′ beachten.", code: "sc.vorzeichen", row: 1 },
    ...(rad !== 1 ? [{ term: `${cs}√${other}/${den}`, message: "Prüfe den Sonderwert – diese Wurzel gehört zu einem anderen Winkel.", why: "Die Wurzel gehört zu einem anderen Winkel.", tag: "Sonderwert vertauscht", short: "Sonderwerte: π/4 → √2/2, π/3 und π/6 → √3/2 bzw. 1/2.", code: "sc.sonderwert", row: 0 } as TermMist] : []),
  ];
  const math: MathContent = slotMath(`${nm}'\\left(${ex.tex}\\right)=\\slot{0}`, [tg(ansStr, { roots: true, fraction: true, powers: true, vars: ["x"], mistakes: mistS }) as never]);
  const useV = kd === "sin" ? "cos" : "sin";
  const exTxt = (r: number, dd: number) => (r === 1 ? `1/${dd}` : `√${r}/${dd}`);
  const valTxt = exTxt(...(kd === "sin" ? ex.cos : ex.sin));
  const s2 = step("Berechne die Steigung an der Stelle.", [{ t: "math", tex: `${nm}'(x)=${d.tex}` }, math], `Setze x = ${label} in f′ ein und nutze den exakten Sonderwert aus dem Einheitskreis.`, `${nm}′(${label}) = ${coefV === 1 ? "" : t(coefV) + " · "}${valTxt}.`, [
    wl("Sonderwert", `${useV}(${label}) = ${valTxt}.`),
    wl("Einsetzen", `${nm}′(${label}) = ${mn(d.inp)} an der Stelle ${label}: ${coefV === 1 ? "" : t(coefV) + " · "}${valTxt}.`),
  ]);
  return { context: `steig3 ${label}`, steps: [
    { ...s1, hintRetry: `Der Vorfaktor ${mn(kk)} bleibt stehen. Leite ${kd}(x) mit der Ableitungsregel ab.` },
    { ...s2, hintRetry: coefV === 1 ? undefined : `Bei ${label} ist ${useV}(${label}) = ${valTxt}. Multipliziere das mit ${mn(coefV)}.` },
  ] };
}

// ableitung-sin-cos-tangente ---------------------------------------------------------------

/** c + p·π als Term-Feld-Text und TeX; p Vielfaches von ½ */
interface PL { c: number; p: number }
const plParts = (v: PL): { txt: string; tex: string; neg: boolean }[] => {
  const out: { txt: string; tex: string; neg: boolean }[] = [];
  if (v.p !== 0) {
    const a = Math.abs(v.p);
    const two = Math.round(a * 2);
    const txt = two % 2 === 0 ? `${two / 2 === 1 ? "" : two / 2}π` : `${two === 1 ? "" : two}π/2`;
    const tex = two % 2 === 0 ? `${two / 2 === 1 ? "" : two / 2}\\pi` : `\\frac{${two === 1 ? "" : two}\\pi}{2}`;
    out.push({ txt, tex, neg: v.p < 0 });
  }
  if (v.c !== 0) out.push({ txt: String(Math.abs(v.c)).replace(".", ","), tex: tx(Math.abs(v.c)), neg: v.c < 0 });
  return out;
};
const joinParts = (parts: { txt: string; tex: string; neg: boolean }[], which: "txt" | "tex") => (parts.length ? parts.map((p, i) => (p.neg ? "-" : i > 0 ? "+" : "") + p[which]).join("") : "0");
const plInp = (v: PL) => joinParts(plParts(v), "txt");
const plTex = (v: PL) => joinParts(plParts(v), "tex");
/** Gerade m·x + (c + pπ) */
function lineParts(m: number, b: PL) {
  const head = m === 0 ? [] : [{ txt: m === 1 || m === -1 ? "x" : `${Math.abs(m)}x`, tex: m === 1 || m === -1 ? "x" : `${Math.abs(m)}x`, neg: m < 0 }];
  return [...head, ...plParts(b)];
}
const lineInp = (m: number, b: PL) => joinParts(lineParts(m, b), "txt");
const lineTexPl = (m: number, b: PL) => joinParts(lineParts(m, b), "tex");
const plMn = (s: string) => mn(s).replace(/,/g, ",");

function tangenteTrig(level: Level, rng: Rng): Draft {
  const nm = FN(rng);
  const tgPi = (answer: string, mistakes: TermMist[]) => tg(answer, { vars: ["x"], pi: true, powers: true, fraction: true, form: "combined", mistakes }) as never;
  if (level <= 2) {
    const { f, n, m, y0 } = retry(() => {
      const kd = pick(rng, ["sin", "cos"] as const);
      const kk = pick(rng, [-3, -2, -1, 1, 2, 3]);
      const ff: E = [trig(kd, kk)];
      const nn = pick(rng, [0, 6, 12, 18]);
      const mm = snapInt(slopeAt(ff, nn)), yy = snapInt(valAt(ff, nn));
      if (!Number.isInteger(mm) || !Number.isInteger(yy)) return null;
      if (level === 1 && (yy !== 0 || mm === 0)) return null;
      if (level === 2 && yy === 0 && mm !== 0 && coin(rng, 0.6)) return null;
      return { f: ff, n: nn, m: mm, y0: yy };
    });
    const b: PL = { c: y0, p: -(m * n) / 12 };
    const x0s = piTxt(n);
    const d = D(f);
    const ans = lineInp(m, b);
    assertTerm(ans, (x) => m * (x - x12(n)) + evalE(f, x12(n)), "sin-cos-tangente");
    const expl = `Tangente: y = ${plMn(ans)}.`;
    const head: Content = { t: "math", tex: `${nm}(x)=${texE(f)}` };
    const mist = (): TermMist[] => [
      { term: lineInp(m, { c: 0, p: 0 }), message: "Setze x₀ und f(x₀) ein, um b zu bestimmen.", why: "Du hast nur die Steigung eingetragen.", tag: "b vergessen", short: "b aus dem Berührpunkt bestimmen.", code: "tsc.b-fehlt", row: 1 },
      ...(b.p !== 0 ? [{ term: lineInp(m, { c: b.c, p: -b.p }), message: "Setze (x₀ | f(x₀)) ein: y₀ = m · x₀ + b. Achte auf das Vorzeichen von π.", why: "Das Vorzeichen des π-Anteils in b stimmt nicht.", tag: "Vorzeichen von π", short: "b = y₀ − m · x₀.", code: "tsc.pi-vorzeichen", row: 1 } as TermMist] : []),
      ...(m !== 0 ? [{ term: lineInp(m, { c: y0, p: 0 }), message: "Der Berührpunkt liegt bei x₀, nicht bei x = 0: b hängt von x₀ ab.", why: "Du hast f(x₀) als Achsenabschnitt benutzt.", tag: "f(x₀) als b", short: "b = y₀ − m · x₀.", code: "tsc.y0-als-b", row: 1 } as TermMist] : []),
    ];
    const s1 = step("Berechne die Steigung der Tangente.", [head, text(`Die Tangente berührt den Graphen bei x₀ = ${x0s}. Steigung m = ${nm}′(${x0s}) = `, num(m, { decimal: false, mistakes: [...(y0 !== m ? [mis(y0, "Die Steigung ist f′(x₀), nicht der Funktionswert.", "Du hast die Stelle in f statt in f′ eingesetzt.", "tsc.in-f", { tag: "in f eingesetzt", short: "m = f′(x₀).", row: 1 })] : []), ...(m !== 0 ? [mis(-m, "Achte auf das Vorzeichen bei cos bzw. −sin.", "Vorzeichenfehler.", "tsc.vorzeichen", { tag: "Vorzeichen", short: "(cos(x))′ = −sin(x).", row: 1 })] : [])] }))], `Leite ${nm} ab und setze x₀ = ${x0s} in ${nm}′ ein.`, `${nm}′(x) = ${mn(d.inp)}, m = ${t(m)}.`, [wl("Ableiten", "(sin(x))′ = cos(x), (cos(x))′ = −sin(x).", `${nm}'(x)=${d.tex}`), wl("Einsetzen", `m = ${nm}′(${x0s}) = ${t(m)}.`)]);
    const s2 = step("Bestimme die Gleichung der Tangente.", [head, text(`Steigung m = ${t(m)}, Berührpunkt (${x0s} | ${t(y0)}).`), slotMath("y=\\slot{0}", [tgPi(ans, mist())])], `Mit m = ${t(m)} und dem Berührpunkt (${x0s} | ${t(y0)}) in y = m · x + b: Welches b ergibt sich?`, expl, [
      wl("b bestimmen", `${t(y0)} = ${m < 0 ? `(${t(m)})` : t(m)} · ${x0s} + b, also b = ${plMn(plInp(b))}.`, `b=${plTex(b)}`),
      wl("Gleichung", `y = ${plMn(ans)}.`, `y=${lineTexPl(m, b)}`),
    ]);
    const kd = f[0].k as "sin" | "cos";
    const useDk = kd === "sin" ? "cos" : "sin";
    const dc = kd === "sin" ? f[0].c : -f[0].c;
    const sp = snapInt(m / dc);
    const s1Retry = Math.abs(dc) === 1 || sp === 0
      ? `Bei x₀ = ${x0s} hat ${useDk}(${x0s}) einen Sonderwert. Multipliziere ihn mit dem Faktor vor ${useDk}(x) in f′.`
      : `Bei x₀ = ${x0s} ist ${useDk}(${x0s}) = ${t(sp)}. Multipliziere das mit dem Faktor vor ${useDk}(x) in f′.`;
    return { context: `tsc${level}`, steps: [
      { ...s1, hintRetry: s1Retry },
      { ...s2, hintRetry: `Setze (${x0s} | ${t(y0)}) in y = m · x + b ein: ${t(y0)} = ${t(m)} · (${x0s}) + b.` },
    ] };
  }
  const { f, n, m, fv } = retry(() => {
    const kd = pick(rng, ["sin", "cos"] as const);
    const kk = pick(rng, [-3, -2, -1, 1, 2, 3]);
    const ff: E = [pw(1, 1), trig(kd, kk)];
    const nn = pick(rng, [6, 12, 18]);
    const mm = snapInt(slopeAt(ff, nn));
    const tv = snapInt(kk * (kd === "sin" ? Math.sin(x12(nn)) : Math.cos(x12(nn))));
    if (!Number.isInteger(mm) || !Number.isInteger(tv)) return null;
    return { f: ff, n: nn, m: mm, fv: { c: tv, p: nn / 12 } as PL };
  });
  const b: PL = { c: fv.c, p: fv.p - (m * n) / 12 };
  const x0s = piTxt(n);
  const trigVal = snapInt(fv.c / f[1].c);
  const d = D(f);
  const head: Content = { t: "math", tex: `${nm}(x)=${texE(f)}` };
  const ans = lineInp(m, b);
  assertTerm(ans, (x) => m * (x - x12(n)) + evalE(f, x12(n)), "sin-cos-tangente L3");
  assertTerm(plInp(fv), () => evalE(f, x12(n)), "sin-cos-tangente f(x0)");
  const s1 = step("Berechne die Steigung der Tangente.", [head, text(`Die Tangente berührt den Graphen bei x₀ = ${x0s}. Steigung m = ${nm}′(${x0s}) = `, num(m, { decimal: false, mistakes: [...(m !== 1 ? [mis(1, "Bei x hat die Ableitung das Glied 1 – aber auch das Trigonometrie-Glied trägt bei.", "Du hast nur das Glied x abgeleitet.", "tsc.nur-x", { tag: "Glied vergessen", short: "Beide Glieder ableiten.", row: 1 })] : [])] }))], `Leite x und ${f[1].k}(x) je einzeln ab und setze x₀ = ${x0s} ein.`, `${nm}′(x) = ${mn(d.inp)}, m = ${t(m)}.`, [wl("Ableiten", "Summenregel: (x)′ = 1 und (sin(x))′ = cos(x) bzw. (cos(x))′ = −sin(x).", `${nm}'(x)=${d.tex}`), wl("Einsetzen", `m = ${nm}′(${x0s}) = ${t(m)}.`)]);
  const fvMist: TermMist[] = [
    ...(fv.c !== 0 ? [{ term: plInp({ c: fv.c, p: 0 }), message: "Das erste Glied x ergibt an der Stelle x₀ ein Vielfaches von π.", why: "Du hast das Glied x vergessen.", tag: "x₀ vergessen", short: "f(x₀) = x₀ + …", code: "tsc.x-fehlt", row: 0 }] : []),
    { term: plInp({ c: -fv.c, p: fv.p }), message: "Achte auf das Vorzeichen des Trigonometrie-Gliedes.", why: "Das Vorzeichen der Zahl stimmt nicht.", tag: "Vorzeichen", short: "sin(π/2) = 1, cos(π) = −1 …", code: "tsc.vorzeichen-wert", row: 0 },
  ];
  const s2 = step("Berechne den Funktionswert.", [head, slotMath(`${nm}\\left(${piTex(n)}\\right)=\\slot{0}`, [tgPi(plInp(fv), fvMist)])], `Das Glied x liefert an der Stelle x₀ ein Vielfaches von π. Setze dazu den Sonderwert von ${f[1].k}(x) ein und beachte den Faktor ${mn(f[1].c)} davor.`, `${nm}(${x0s}) = ${plMn(plInp(fv))}.`, [wl("Einsetzen", `Die Sonderwerte von sin und cos bei ${x0s} sind 0, 1 oder −1. Damit ist ${nm}(${x0s}) = ${plMn(plInp(fv))}.`)]);
  const s3 = step("Bestimme die Gleichung der Tangente.", [head, text(`Steigung m = ${t(m)}, Berührpunkt (${x0s} | ${plMn(plInp(fv))}).`), slotMath("y=\\slot{0}", [tgPi(ans, [
    { term: lineInp(m, { c: 0, p: 0 }), message: "Setze x₀ und f(x₀) ein, um b zu bestimmen.", why: "Du hast nur die Steigung eingetragen.", tag: "b vergessen", short: "b aus dem Berührpunkt bestimmen.", code: "tsc.b-fehlt", row: 0 },
    ...(b.p !== 0 ? [{ term: lineInp(m, { c: b.c, p: -b.p }), message: "Achte auf das Vorzeichen von π in b.", why: "Das Vorzeichen des π-Anteils stimmt nicht.", tag: "Vorzeichen von π", short: "b = y₀ − m · x₀.", code: "tsc.pi-vorzeichen", row: 0 } as TermMist] : []),
    { term: lineInp(m, fv), message: "Der Berührpunkt liegt bei x₀: Ziehe m · x₀ noch ab.", why: "Du hast f(x₀) als Achsenabschnitt benutzt.", tag: "f(x₀) als b", short: "b = y₀ − m · x₀.", code: "tsc.y0-als-b", row: 0 },
  ])])], `Mit m = ${t(m)} und dem Berührpunkt (${x0s} | ${plMn(plInp(fv))}) in y = m · x + b: Welches b ergibt sich?`, `Tangente: y = ${plMn(ans)}.`, [wl("b bestimmen", `b = y₀ − m · x₀ = ${plMn(plInp(fv))} − ${m < 0 ? `(${t(m)})` : t(m)} · ${x0s} = ${plMn(plInp(b))}.`, `b=${plTex(b)}`), wl("Gleichung", `y = ${plMn(ans)}.`, `y=${lineTexPl(m, b)}`)]);
  const kName = f[1].k === "sin" ? "Sinus" : "Kosinus";
  const kOther = f[1].k === "sin" ? "Kosinus" : "Sinus";
  const s1Raw = `Leite die beiden Glieder einzeln ab: x wird zu eins, ${mn(inpE([f[1]]))} wird zu ${mn(inpE(derivE([f[1]])))}.`;
  const showsM = new RegExp(`(^|[^\\d,])${t(m).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\d,]|,\\d)`).test(s1Raw);
  const s1Retry = showsM
    ? `Leite die beiden Glieder einzeln ab: x wird zu eins, das ${kName}-Glied wechselt zur ${kOther}funktion.`
    : s1Raw;
  return { context: "tsc3", steps: [
    { ...s1, hintRetry: s1Retry },
    { ...s2, hintRetry: `Bei x₀ hat ${f[1].k}(x₀) den Sonderwert ${t(trigVal)}. Multipliziere ihn mit dem Faktor ${mn(f[1].c)}.` },
    { ...s3, hintRetry: `Setze (${x0s} | ${plMn(plInp(fv))}) in y = m · x + b ein: ${plMn(plInp(fv))} = ${t(m)} · (${x0s}) + b.` },
  ] };
}

// ableitung-sin-cos-stellen ------------------------------------------------------------------

function stellen(level: Level, rng: Rng): Draft {
  let f: E, m: number;
  if (level === 1) {
    const kd = pick(rng, ["sin", "cos"] as const);
    f = [trig(kd, pick(rng, [1, 1, 2, 3, -1, -2]))]; m = 0;
  } else if (level === 2) {
    const kd = pick(rng, ["sin", "cos"] as const);
    const kk = pick(rng, [1, 1, 2, -1, -2]);
    f = [trig(kd, kk)]; m = pick(rng, [1, -1]) * Math.abs(kk);
  } else {
    const c = pick(rng, [0, 1, 2]);
    if (c === 0) { f = [pw(1, 1), trig("sin", 1)]; m = 2; }
    else if (c === 1) { f = [pw(1, 1), trig("cos", 1)]; m = 0; }
    else { f = [trig("sin", 2)]; m = 1; }
    if (coin(rng, 0.4) && c === 0) { f = [pw(1, 1), trig("sin", 1)]; m = pick(rng, [2, 0]); }
  }
  const d = derivE(f);
  const sols: number[] = [];
  for (let n = 0; n <= 24; n++) if (Math.abs(evalE(d, x12(n)) - m) < 1e-9) sols.push(n);
  const zeros: number[] = [];
  for (let n = 0; n <= 24; n++) if (Math.abs(evalE(f, x12(n))) < 1e-9) zeros.push(n);
  const special = [0, 6, 12, 18, 24];
  const nOpts = 8;
  const pool = shuffle(rng, [...new Set([...special, ...zeros, 2, 3, 4, 8, 9, 10, 14, 15, 16, 20, 21, 22])].filter((x) => !sols.includes(x)));
  const dist: number[] = [];
  for (const z of [...zeros.filter((z) => !sols.includes(z))]) if (dist.length < 2) dist.push(z);
  for (const x of pool) if (dist.length < nOpts - sols.length && !dist.includes(x)) dist.push(x);
  const opts = [...sols, ...dist].sort((a, b) => a - b);
  const labels = opts.map((n) => piTxt(n));
  const nm = "f";
  const d0 = inpE(derivE(f)).replace(/-/g, "−");
  const mistakes = opts.map((n, i) => sols.includes(n)
    ? { option: i, message: "Es gibt noch eine weitere Stelle mit dieser Steigung.", why: "Im Intervall [0; 2π] gibt es mehr als eine Stelle mit dieser Steigung.", tag: "Stelle vergessen", short: "Prüfe alle Stellen im Intervall.", row: 1 }
    : { option: i, message: zeros.includes(n) && m === 0 ? "Das sind Nullstellen von f. Gesucht sind Stellen, an denen die Steigung 0 ist." : `Setze ${piTxt(n)} in f′ ein: Die Steigung ist dort nicht ${t(m)}.`, why: zeros.includes(n) && m === 0 ? "Nullstellen der Funktion und waagerechte Tangenten sind verschiedene Dinge." : "An dieser Stelle hat f′ einen anderen Wert.", tag: zeros.includes(n) ? "Nullstelle gewählt" : "falsche Stelle", short: "f′(x) = m lösen, nicht f(x) = 0.", row: 1 });
  const prompt = m === 0 ? "eine waagerechte Tangente (Steigung 0)" : `die Steigung ${t(m)}`;
  const ch: Content = { t: "choice", options: labels, multiple: true, answer: opts.map((n, i) => (sols.includes(n) ? i : -1)).filter((i) => i >= 0), mistakes } as Content;
  return { context: `stellen${level}`, steps: [step("Wähle alle passenden Stellen.", [{ t: "math", tex: `${nm}(x)=${texE(f)}` }, text(`An welchen Stellen x ∈ [0; 2π] hat der Graph von f ${prompt}?`), ch],
    `Die gesuchte Steigung ist ${t(m)}. Prüfe mit f′(x) = ${t(m)}, welche Stellen im Intervall [0; 2π] passen.`, `f′(x) = ${d0}; ${m === 0 ? "f′(x) = 0" : `f′(x) = ${t(m)}`} gilt bei x = ${sols.map((n) => piTxt(n)).join(", ")}.`, [
      wl("Ableitung", `f′(x) = ${d0}.`, `f'(x)=${dOf(f).tex}`),
      wl("Gleichung lösen", `f′(x) = ${t(m)} ergibt x = ${sols.map((n) => piTxt(n)).join(", ")} in [0; 2π].`),
    ])] };
}

// ableitung-sin-cos-graph-zuordnen ---------------------------------------------------------

function zuordnen(level: Level, rng: Rng): Draft {
  const nm = "f";
  const kd = level === 3 ? "cos" : pick(rng, ["sin", "cos"] as const);
  let k = 1, c = 0, sgn = 1;
  let type: "plain" | "amp" | "shift" = "plain";
  if (level === 1) { sgn = pick(rng, [1, -1]); }
  else if (level === 2) { if (coin(rng)) { type = "amp"; k = pick(rng, [2, 3, 0.5]); sgn = pick(rng, [1, 1, -1]); } else { type = "shift"; c = pick(rng, [1, 2, -1, -2]); } }
  else { sgn = pick(rng, [1, -1]); if (coin(rng, 0.4)) { type = "amp"; k = pick(rng, [2, 3]); } }
  const f: E = [trig(kd, sgn * k), ...(c ? [pw(c, 0)] : [])];
  const df = derivE(f);
  const right = df[0];
  type Cand = { e: E; ok: boolean; why: string };
  let cands: Cand[];
  if (level === 1) cands = [
    { e: [{ ...right }], ok: true, why: "" },
    { e: [{ ...right, c: -right.c }], ok: false, why: "Vorzeichen" },
    { e: [{ c: sgn, e: 0, k: kd }], ok: false, why: "gleich" },
    { e: [{ c: -sgn, e: 0, k: kd }], ok: false, why: "gleich" },
  ];
  else if (type === "amp") cands = [
    { e: [{ ...right }], ok: true, why: "" },
    { e: [{ ...right, c: r6(right.c / k) }], ok: false, why: "Amplitude" },
    { e: [{ c: r6(sgn * k), e: 0, k: kd }], ok: false, why: "gleich" },
    { e: [{ ...right, c: -right.c }], ok: false, why: "Vorzeichen" },
  ];
  else if (type === "shift") cands = [
    { e: [{ ...right }], ok: true, why: "" },
    { e: [{ ...right }, pw(c, 0)], ok: false, why: "Konstante" },
    { e: [{ c: 1, e: 0, k: kd }, pw(c, 0)], ok: false, why: "gleich" },
    { e: [{ ...right, c: -right.c }], ok: false, why: "Vorzeichen" },
  ];
  else cands = [
    { e: [{ ...right }], ok: true, why: "" },
    { e: [{ ...right, c: -right.c }], ok: false, why: "Vorzeichen" },
    { e: [{ c: sgn * k, e: 0, k: kd }], ok: false, why: "gleich" },
    { e: [{ c: -sgn * k, e: 0, k: kd }], ok: false, why: "gleich" },
  ];
  // mehrdeutige Kandidaten (gleicher Graph) vermeiden
  const seen = new Set<string>();
  cands = cands.filter((cd) => { const key = fnE(cd.e); if (seen.has(key)) return false; seen.add(key); return true; });
  const order = shuffle(rng, cands);
  const amp = Math.max(...order.map((cd) => cd.e.reduce((s, tm) => s + Math.abs(tm.c) * (tm.k ? 1 : 0) + (tm.k ? 0 : Math.abs(tm.c)), 0)), k + Math.abs(c));
  const win = piWin(2, Math.ceil(amp), 4);
  const cardOf = (e: E): Content => ({ ...piCoord(0, 4, 2, -Math.ceil(amp) - 1, Math.ceil(amp) + 1, 1), graphs: [{ fn: fnE(e) }] }) as Content;
  const LET = ["A", "B", "C", "D"];
  const wrongMsg: Record<string, [string, string, string]> = {
    Vorzeichen: ["Wo steigt f? Dort muss f′ positiv sein.", "Die gezeigte Kurve hat das umgekehrte Vorzeichen: Wo f steigt, ist sie negativ.", "Vorzeichen vertauscht"],
    gleich: ["Die Ableitung ist nicht die Funktion selbst: Die Kurve von f′ ist verschoben.", "Diese Kurve gehört zur Funktion f selbst bzw. zu einer Kurve in derselben Lage – nicht zu den Steigungen.", "f statt f′"],
    Amplitude: ["Der Faktor wirkt auch auf die Steigungen: Die Kurve von f′ hat dieselbe Streckung.", "Die Amplitude der Ableitung passt nicht zur Streckung von f.", "Streckung nicht beachtet"],
    Konstante: [`Die Verschiebung nach ${c > 0 ? "oben" : "unten"} ändert die Steigung nicht: f′ ist nicht mitverschoben.`, "Die Konstante fällt beim Ableiten weg.", "Verschiebung übernommen"],
  };
  const choiceC: Content = { t: "choice", options: order.map((_, i) => LET[i]), cards: order.map((cd) => cardOf(cd.e)), answer: [order.findIndex((cd) => cd.ok)],
    mistakes: order.flatMap((cd, i) => (cd.ok ? [] : [{ option: i, message: wrongMsg[cd.why][0], why: wrongMsg[cd.why][1], tag: wrongMsg[cd.why][2], short: wrongMsg[cd.why][0], row: 0 }])) } as Content;
  const graph = { ...win, graphs: [{ fn: fnE(f), label: nm }] } as Content;
  const s1 = step("Welche Kurve gehört zu f′?", [graph, text("Wähle den Graphen der Ableitung von f."), choiceC], `Der Graph von f ist eine ${kd === "sin" ? "Sinus" : "Kosinus"}kurve mit der Amplitude ${t(Math.abs(k))}. Wo liegen ihre Hoch- und Tiefpunkte?`, `f′(x) = ${mn(inpE(df))}.`, [
    wl("Waagerechte Tangenten", "Dort, wo f Hoch- oder Tiefpunkte hat, ist f′ gleich 0.", undefined),
    wl("Steigen und Fallen", "Wo f steigt, liegt f′ über der x-Achse; wo f fällt, darunter.", `f'(x)=${dOf(f).tex}`),
  ]);
  if (level === 1) return { context: "zuord1", steps: [s1] };
  // Begründung
  const good = level === 2
    ? type === "amp" ? `${Math.abs(k) >= 1 ? "Die Streckung" : "Die Stauchung"}${sgn < 0 ? " und Spiegelung" : ""} mit dem Faktor ${t(sgn * k)} gilt auch für alle Steigungen.` : `Die Verschiebung nach ${c > 0 ? "oben" : "unten"} ändert die Steigungen nicht.`
    : `Bei x = 0 hat f eine waagerechte Tangente, und danach ${sgn > 0 ? "fällt" : "steigt"} der Graph: Die Ableitung ist dort 0 und wird ${sgn > 0 ? "negativ" : "positiv"}.`;
  const bads = [
    "Die Ableitung hat immer dieselbe Form wie f.",
    "Die Ableitung ist an den Hochpunkten von f am größten.",
    "Wo f am größten ist, ist auch f′ am größten.",
    "Die Ableitung ist an den Nullstellen von f gleich 0.",
    "Die Verschiebung nach rechts verändert die Steigungen am stärksten.",
  ];
  const bads2 = [...bads, "Bei x = 0 hat f einen Wendepunkt, deshalb ist die Ableitung dort am größten und bleibt danach gleich.", "Wo f seinen größten Wert hat, muss auch die Ableitung ihren größten Wert haben, weil beide gleich stark wachsen.", "Bei x = 0 hat f seinen größten Wert, deshalb ist die Ableitung dort am größten und fällt danach ab wie f selbst.", "Bei x = 0 hat f eine senkrechte Tangente, und danach steigt der Graph immer langsamer: Die Ableitung ist dort 1 und wird kleiner."];
  const rs = retry(() => { const cand = [good, ...sample(rng, bads2, 3)]; return level === 3 && coin(rng, 0.5) && !cand.some((x) => x !== good && x.length >= good.length) ? null : shuffle(rng, cand); });
  const reason: Content = { t: "choice", options: rs, answer: [rs.indexOf(good)], mistakes: rs.flatMap((r, i) => (r === good ? [] : [{ option: i, message: "Überlege: Wo ist die Tangente waagerecht, wo steigt oder fällt f?", why: "Diese Begründung passt nicht zu den Graphen von f und f′.", tag: "falsche Begründung", short: "Waagerechte Tangenten ↔ Nullstellen von f′.", row: 1 }])) } as Content;
  const s2Hint = type === "amp"
    ? `Die Kurve ist in y-Richtung mit dem Faktor ${t(sgn * k)} verändert. Was folgt daraus für ihre Steigungen?`
    : type === "shift"
      ? `Die Kurve ist um ${t(Math.abs(c))} nach ${c > 0 ? "oben" : "unten"} verschoben. Was passiert dabei mit den Steigungen?`
      : `Prüfe bei x = 0 und x = π/2: Wo liegt die Tangente waagerecht, wo steigt oder fällt f?`;
  const s2 = step("Wähle die passende Begründung.", [graph, reason], s2Hint, good, [wl("Begründung", good)]);
  return { context: `zuord${level} ${type}`, steps: [s1, s2] };
}

// ableitung-leibniz-zuwachs (Streifzug) ---------------------------------------------------------

const PAIRS: [string, string, string][] = [
  ["Δy/Δx", "mittlere Änderungsrate (Steigung der Sekante)", "leibniz.sekante"],
  ["dy/dx", "Ableitung als Quotient kleiner Änderungen (Schreibweise nach Leibniz)", "leibniz.dydx"],
  ["f′(x₀)", "Wert der Ableitung an der Stelle x₀", "leibniz.fstrich-x0"],
  ["dx", "kleiner Schritt in x-Richtung", "leibniz.dx"],
  ["dy", "zugehörige kleine Änderung von y", "leibniz.dy"],
  ["ẋ", "Ableitung nach der Zeit (Schreibweise nach Newton)", "leibniz.newton"],
  ["Δx", "Änderung der x-Werte im Intervall", "leibniz.delta-x"],
  ["f′", "Ableitungsfunktion (Schreibweise nach Lagrange)", "leibniz.lagrange"],
];

function leibniz(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const picks = sample(rng, PAIRS, 4);
    const right = shuffle(rng, picks.map((p) => p[1]));
    const left = shuffle(rng, picks);
    const mm: { left: number; right: number; message: string; why: string; tag: string; short: string; row: number }[] = [];
    left.forEach((pl, i) => picks.forEach((pr) => {
      if (pr === pl) return;
      const pair = (a: string, b: string) => (pl[0] === a && pr[0] === b);
      if (pair("Δy/Δx", "dy/dx") || pair("dy/dx", "Δy/Δx")) mm.push({ left: i, right: right.indexOf(pr[1]), message: "Δ steht für endliche Änderungen, d für kleinste (lokale) Änderungen.", why: "Δy/Δx ist die mittlere Änderungsrate über ein Intervall, dy/dx die Änderungsrate an einer Stelle.", tag: "Δ und d verwechselt", short: "Δ: Intervall, d: Stelle.", row: 0 });
      if (pair("dx", "zugehörige kleine Änderung von y") || pair("dy", "kleiner Schritt in x-Richtung")) mm.push({ left: i, right: right.indexOf(pr[1]), message: "dx gehört zur x-Richtung, dy zur y-Richtung.", why: "Die Buchstaben verraten die Richtung.", tag: "x und y verwechselt", short: "dx: x-Richtung.", row: 0 });
    }));
    const c: Content = { t: "match", left: left.map((p) => p[0]), right, answer: left.map((p) => right.indexOf(p[1])), mistakes: mm } as Content;
    const deltaPick = left.find((p) => p[0].includes("Δ"));
    const dPick = left.find((p) => /d/.test(p[0]) && !p[0].includes("Δ"));
    const matchHint = deltaPick && dPick
      ? `Vergleiche ${deltaPick[0]} mit ${dPick[0]}: Welche Schreibweise meint eine Änderung über ein ganzes Intervall, welche eine an einer Stelle?`
      : deltaPick
        ? `In ${deltaPick[0]} steht ein Δ. Welche der rechten Bedeutungen spricht von einer Änderung über ein ganzes Intervall?`
        : dPick
          ? `In ${dPick[0]} steht ein d. Welche der rechten Bedeutungen spricht von einer kleinen Änderung an einer Stelle?`
          : `Ordne zu: Welche Schreibweise meint eine Änderung über ein Intervall, welche eine an einer Stelle?`;
    return { context: "leib1", steps: [step("Ordne jeder Schreibweise die Bedeutung zu.", [c], matchHint, left.map((p) => `${p[0]}: ${p[1]}`).join("; "), [wl("Zuordnen", left.map((p) => `${p[0]} – ${p[1]}`).join("; ") + ".")])] };
  }
  const { f, x0, dx } = retry(() => {
    const kind = pick(rng, ["x2", "x3", "ax2"]);
    const ff: E = kind === "x2" ? [pw(1, 2)] : kind === "x3" ? [pw(1, 3)] : [pw(pick(rng, [2, 3, 0.5, 4]), 2)];
    const xx = randInt(rng, 1, 5);
    const dd = pick(rng, level === 2 ? [0.1, 0.01, 0.2] : [0.1, 0.2, 0.5, 0.01]);
    if (level === 3 && kind === "x3") return null;
    return { f: ff, x0: xx, dx: dd };
  });
  const d = dOf(f);
  const fs = r6(evalE(derivE(f), x0));
  const dy = r6(fs * dx);
  const head: Content = { t: "math", tex: `f(x)=${texE(f)}` };
  const info = text(`Wir betrachten die Stelle x₀ = ${x0} und den kleinen Schritt dx = ${t(dx)}.`);
  const exact = r6(evalE(f, x0 + dx) - evalE(f, x0));
  const w1 = wl("Ableitung an der Stelle", `f′(x) = ${mn(d.inp)}, also f′(${x0}) = ${t(fs)}.`, `f'(x)=${d.tex}`);
  const w2 = wl("Zuwachs nähern", `dy ≈ f′(x₀) · dx = ${t(fs)} · ${t(dx)} = ${t(dy)}.`, `dy\\approx f'(x_0)\\cdot dx=${tx(fs)}\\cdot ${tx(dx)}=${tx(dy)}`);
  const m1 = [...(dy !== fs ? [mis(dy, "Das ist schon der Zuwachs – hier ist f′(x₀) gesucht.", "Du hast schon mit dx multipliziert.", "leibniz.zu-frueh", { tag: "zu weit gerechnet", short: "f′(x₀) ohne dx.", row: 0 })] : []), mis(r6(evalE(f, x0)), "Gefragt ist die Ableitung, nicht der Funktionswert.", "Du hast x₀ in f statt in f′ eingesetzt.", "leibniz.in-f", { tag: "in f eingesetzt", short: "In f′ einsetzen.", row: 0 })].filter((m) => m.value !== fs);
  const m2 = [mis(fs, "dy ist eine kleine Änderung von y, nicht die Steigung.", "Du hast f′(x₀) ohne den Faktor dx angegeben.", "leibniz.ohne-dx", { tag: "dx fehlt", short: "dy = f′(x₀) · dx.", row: 0 }), mis(r6(fs / dx), "Multipliziere mit dx, statt durch dx zu teilen.", "Du hast durch dx geteilt.", "leibniz.geteilt", { tag: "geteilt statt mal", short: "dy = f′(x₀) · dx.", row: 0 })].filter((m) => m.value !== dy && decimals(m.value, 3));
  if (level === 2) {
    const s1 = step("Berechne die Ableitung an der Stelle.", [head, info, text(`f′(${x0}) = `, num(fs, { mistakes: m1 }))], `Leite die Potenz ab und setze x₀ = ${x0} ein, noch ohne dx.`, `f′(${x0}) = ${t(fs)}.`, [w1]);
    const s2 = step("Berechne den Zuwachs näherungsweise.", [head, info, text(`f′(${x0}) = ${t(fs)}. Der Zuwachs beträgt näherungsweise dy ≈ f′(x₀) · dx = `, num(dy, { mistakes: m2 }))], `Multipliziere f′(${x0}) = ${t(fs)} mit dx = ${t(dx)}.`, `dy ≈ ${t(fs)} · ${t(dx)} = ${t(dy)}.`, [w2]);
    return { context: "leib2", steps: [
      { ...s1, hintRetry: `Leite ab: f′(x) = ${mn(d.inp)}. Setze dann x₀ = ${x0} ein.` },
      s2,
    ] };
  }
  const normTip = (s: string) => s.toLowerCase().replace(/[\s ]+/g, " ").replace(/[.,;:!?„“”"']/g, "").trim();
  const l1Cand = `f′(x) = ${mn(d.inp)}, also f′(${x0}) = ${t(fs)}. Multipliziere das mit dx = ${t(dx)}.`;
  const l1Retry = normTip(l1Cand).includes(normTip(t(dy))) ? `Leite ab: f′(x) = ${mn(d.inp)}. Setze dann x = ${x0} ein.` : l1Cand;
  const s1 = step("Berechne den Zuwachs näherungsweise.", [head, info, text(`dy ≈ f′(x₀) · dx = `, num(dy, { mistakes: m2 }))], `Berechne zuerst f′(${x0}) und multipliziere dann mit dx = ${t(dx)}.`, `f′(${x0}) = ${t(fs)}, dy ≈ ${t(dy)}.`, [w1, w2]);
  const s2 = step("Berechne den exakten Zuwachs.", [head, info, text(`f(${t(x0 + dx)}) − f(${x0}) = `, num(exact, { mistakes: [...(exact !== dy ? [mis(dy, "Das ist nur die Näherung. Gesucht ist der exakte Unterschied der Funktionswerte.", "Du hast die Näherung wiederholt.", "leibniz.naeherung", { tag: "Näherung wiederholt", short: "f(x₀ + dx) − f(x₀).", row: 0 })] : [])] }))], `Setze x = ${t(x0 + dx)} und x = ${x0} in f ein und subtrahiere die beiden Werte.`, `f(${t(x0 + dx)}) − f(${x0}) = ${t(exact)}.`, [wl("Exakt rechnen", `f(${t(x0 + dx)}) = ${t(r6(evalE(f, x0 + dx)))} und f(${x0}) = ${t(r6(evalE(f, x0)))}. Differenz: ${t(exact)}.`)]);
  const ab = r6(exact - dy);
  const s3 = step("Bestimme die Abweichung.", [head, info, text(`Exakter Zuwachs ${t(exact)}, Näherung ${t(dy)}. Die Abweichung beträgt `, num(ab, { mistakes: [...(ab !== 0 ? [mis(-ab, "Bilde exakt minus Näherung.", "Du hast die Differenz in der anderen Reihenfolge gebildet.", "leibniz.reihenfolge", { tag: "Reihenfolge", short: "Exakt minus Näherung.", row: 0 })] : [])] }))], `Ziehe die Näherung ${t(dy)} vom exakten Wert ${t(exact)} ab.`, `${t(exact)} − ${t(dy)} = ${t(ab)}.`, [wl("Abweichung", `${t(exact)} − ${t(dy)} = ${t(ab)}.`)]);
  return { context: "leib3", steps: [
    { ...s1, hintRetry: l1Retry },
    { ...s2, hintRetry: `Bei x = ${t(x0 + dx)} ist f(x) = ${t(r6(evalE(f, x0 + dx)))}. Setze genauso x = ${x0} ein.` },
    s3,
  ] };
}

void M; void int; void isWhole; void mathOf; void retry; void segmentGraph; void slotMath; void x12;

export const k11TrigBlocks: BlockDef[] = [
  { id: "ableitung-sin-cos-vermutung", levels: ALL, generate: vermutung },
  { id: "ableitung-sin-cos-regel", levels: ALL, generate: regel },
  { id: "ableitung-sin-cos-steigung", levels: ALL, generate: steigung },
  { id: "ableitung-sin-cos-tangente", levels: ALL, generate: tangenteTrig },
  { id: "ableitung-sin-cos-stellen", levels: ALL, generate: stellen },
  { id: "ableitung-sin-cos-graph-zuordnen", levels: ALL, generate: zuordnen },
  { id: "ableitung-leibniz-zuwachs", levels: ALL, generate: leibniz },
];
