// Klasse 11 · 4.5 Tangenten und Normalen: Tangentengleichung, Ablesen aus der Zeichnung, Nullstelle, Steigungswinkel, Normale, parallele Tangenten.
// Alle Werte (m, f(x₀), b, Nullstelle) werden exakt aus dem Term-Objekt (util-k11-k4b) berechnet.

import type { BlockDef, Content, Level, Pt, Rng, SketchContent, SketchItem } from "../types";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import { evaluateTerm, parseTerm } from "@schule/luecken/src/content/term";
import { Q } from "./util-f7-k3b";
import {
  coin, coord, decimals, derivE, dOf, dollars as M, evalE, fnE, int, isWhole, lineFn, mathOf, mis, num, nz, pick, pw, r6, randInt, retry, same, sample, segmentGraph, shuffle, slotMath, solset, step, substTerms, t, termMistakes,
  text, texE, tg, tx, windowOf, wl, type Draft, type E, type TermMist,
} from "./util-k11-k4b";
import { polyInput, polyTex, ratio, add, mul, scale, type Poly } from "./util-k11-poly";

const ALL: Level[] = [1, 2, 3];
const mn = (v: number | string) => String(v).replace(/-/g, "−");
/** Zahl in Klammern, wenn negativ */
const pp = (v: number) => (v < 0 ? `(${t(v)})` : t(v));

/** Selbstprüfung beim Erzeugen: Term-Feld-Lösung stimmt mit der numerisch (Differenzenquotient) bestimmten Geraden überein */
function numLine(f: E, x0: number, normal = false): (x: number) => number {
  const h = 1e-6;
  const m = (evalE(f, x0 + h) - evalE(f, x0 - h)) / (2 * h);
  const y0 = evalE(f, x0);
  const mm = normal ? -1 / m : m;
  return (x) => mm * (x - x0) + y0;
}
function assertLine(answer: string, fn: (x: number) => number, what: string) {
  const p = parseTerm(answer);
  if (!p.ok) throw new Error(`${what}: Lösung „${answer}“ nicht lesbar`);
  for (const x of [0.4, 1.9, -2.3]) if (Math.abs(evaluateTerm(p.node, { x }) - fn(x)) > 1e-4) throw new Error(`${what}: Lösung „${answer}“ stimmt bei x = ${x} nicht`);
}

// ---------------------------------------------------------------------------
// Tangente: Werte und Schreibweisen

interface Tang { m: number; y0: number; b: number }
export function tangentOf(f: E, x0: number): Tang {
  const m = r6(evalE(derivE(f), x0)), y0 = r6(evalE(f, x0));
  return { m, y0, b: r6(y0 - m * x0) };
}
/** Bruch mit Nenner ≤ 12 oder Dezimalzahl mit höchstens zwei Stellen? */
const nice = (v: number) => { const r = ratio(Math.abs(v), 12); return !!r; };
const lineIn = (m: number, b: number) => polyInput([b, m]);
const lineTx = (m: number, b: number) => polyTex([b, m]);
const tg2 = (answer: string, mistakes: TermMist[] = []) => tg(answer, { vars: ["x"], powers: true, fraction: true, form: "combined", mistakes });
const sgnX = (x0: number) => `x${x0 < 0 ? "+" : "-"}${Math.abs(x0)}`;

/** typische Fehler bei der Tangentengleichung */
function tangMist(tn: Tang, x0: number, row = 0): TermMist[] {
  const { m, y0, b } = tn;
  const ms = Math.abs(m) === 1 ? (m < 0 ? "-" : "") : String(r6(m)).replace(".", ",");
  return [
    { term: lineIn(m, 0), message: "Der Achsenabschnitt b fehlt noch: Setze den Berührpunkt ein.", why: "Du hast nur die Steigung eingetragen. Die Tangente geht aber nicht durch den Ursprung.", tag: "b fehlt", short: "Berührpunkt einsetzen und b bestimmen.", code: "tangente.b-fehlt", row },
    { term: `${ms === "" ? "" : ms === "-" ? "-" : ms}${m === 1 || m === -1 ? "" : ""}(${sgnX(x0)})`, message: "Fast: Die Klammer musst du noch auflösen und f(x₀) addieren.", why: "Die Punkt-Steigungs-Form m(x − x₀) fehlt noch f(x₀) – und muss ausmultipliziert werden.", tag: "f(x₀) vergessen", short: "Zu m(x − x₀) kommt noch f(x₀) dazu.", code: "tangente.ohne-y0", row },
    { term: lineIn(m, r6(y0 + m * x0)), message: "Beim Bestimmen von b stimmt ein Vorzeichen nicht.", why: "Aus y₀ = m · x₀ + b folgt b = y₀ − m · x₀.", tag: "b mit falschem Vorzeichen", short: "b = y₀ − m · x₀.", code: "tangente.b-vorzeichen", row },
    { term: lineIn(m, y0), message: "Der Berührpunkt liegt bei x₀, nicht bei x = 0: b ist nicht einfach f(x₀).", why: "Du hast f(x₀) als Achsenabschnitt benutzt.", tag: "f(x₀) als b", short: "b = y₀ − m · x₀.", code: "tangente.y0-als-b", row },
    { term: lineIn(m, -b), message: "Beim Bestimmen von b stimmt das Vorzeichen nicht.", why: "Das Ergebnis für b hat das falsche Vorzeichen.", tag: "b mit falschem Vorzeichen", short: "b = y₀ − m · x₀.", code: "tangente.b-umgekehrt", row },
    { term: lineIn(m, r6(x0 - m * x0)), message: "Für y₀ brauchst du den Funktionswert f(x₀), nicht die Stelle x₀.", why: "Du hast x₀ statt f(x₀) als y-Wert des Berührpunkts benutzt.", tag: "x₀ statt f(x₀)", short: "y₀ = f(x₀).", code: "tangente.x0-statt-y0", row },
    ...(same(b, 0) ? [] : [{ term: lineIn(b, m), message: "Steigung und Achsenabschnitt sind vertauscht.", why: "In y = m · x + b steht die Steigung vor dem x.", tag: "m und b vertauscht", short: "m steht vor dem x, b allein.", code: "tangente.vertauscht", row } as TermMist]),
  ];
}

// ---------------------------------------------------------------------------
// tangente-gleichung-funktion

function gleichungFunktion(level: Level, rng: Rng): Draft {
  let f: E, x0: number;
  if (level === 1) {
    ({ f, x0 } = retry(() => {
      const a = pick(rng, [1, 1, 2, 3, 4, 5, -1, -2]), n = pick(rng, [2, 2, 3]), xx = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
      const ff: E = [pw(a, n)];
      const tn = tangentOf(ff, xx);
      return Math.abs(tn.m) <= 30 && Math.abs(tn.y0) <= 30 && !same(tn.m, 0) ? { f: ff, x0: xx } : null;
    }));
  } else if (level === 2) {
    ({ f, x0 } = retry(() => {
      const n = randInt(rng, 2, 4);
      const ff: E = Array.from({ length: n + 1 }, (_, i) => n - i).filter((e) => e === n || coin(rng, 0.7)).map((e) => pw(nz(rng, -4, 4), e)).filter((tm) => tm.c !== 0);
      if (ff.length < 2) return null;
      const xx = pick(rng, [-2, -1, 0, 1, 2, 3]);
      const tn = tangentOf(ff, xx);
      return Math.abs(tn.m) <= 25 && Math.abs(tn.y0) <= 30 && !same(tn.m, 0) && !same(tn.b, 0) ? { f: ff, x0: xx } : null;
    }));
  } else {
    ({ f, x0 } = retry(() => {
      const kind = pick(rng, ["hyp1", "hyp2", "sqrt"]);
      let ff: E, xx: number;
      if (kind === "hyp1") { ff = [pw(nz(rng, -6, 6), -1)]; xx = pick(rng, [-4, -3, -2, 2, 3, 4]); }
      else if (kind === "hyp2") { ff = [pw(nz(rng, -6, 6), -2)]; xx = pick(rng, [-2, 2]); }
      else { ff = [pw(pick(rng, [1, 2, 3, 4, 5, 6, 8, -1, -2, -3, -4, -5]), 0.5)]; xx = pick(rng, [1, 4, 9, 16]); }
      const tn = tangentOf(ff, xx);
      return nice(tn.m) && nice(tn.b) && nice(tn.y0) && !isWhole(tn.m) && tn.m !== 0 ? { f: ff, x0: xx } : null;
    }));
  }
  const tn = tangentOf(f, x0);
  const d = dOf(f);
  const { m, y0, b } = tn;
  const x0s = mn(x0);
  const head: Content = { t: "math", tex: `f(x)=${texE(f)}` };
  const point = text(`Gesucht ist die Tangente an den Graphen von f an der Stelle x₀ = ${x0s}.`);
  const valueCand = `Setze x = ${x0s} in f ein. Rechne zuerst ${mn(f[0].c)} · (${x0s})^${f[0].e}.`;
  const valueRetry = valueCand.includes(t(y0)) ? `Setze x = ${x0s} in f ein. Rechne zuerst die Potenz von ${x0s} aus.` : valueCand;
  const answer = lineIn(m, b);
  assertLine(answer, numLine(f, x0), "tangente-gleichung");
  const w = {
    slope: wl("Steigung", `Die Steigung der Tangente ist f′(${x0s}) = ${t(m)}.`, `m=f'(${x0})=${tx(m)}`),
    value: wl("Berührpunkt", `Der Berührpunkt liegt bei x = ${x0s} auf dem Graphen: f(${x0s}) = ${t(y0)}.`, `f(${x0})=${tx(y0)}`),
    line: wl("Gleichung", `Ich setze m = ${t(m)} und den Punkt (${x0s} | ${t(y0)}) in y = m · x + b ein: ${t(y0)} = ${pp(m)} · ${pp(x0)} + b, also b = ${t(b)}.`, `y=${lineTx(m, b)}`),
  };
  const expl = `Tangente: y = ${mn(answer)}.`;
  const lineStep = (n: number) => ({
    ...step("Bestimme die Gleichung der Tangente.", [head, text(`Steigung m = ${t(m)}, Berührpunkt (${x0s} | ${t(y0)}).`), slotMath("y=\\slot{0}", [tg2(answer, tangMist(tn, x0, n === 4 ? 2 : 2)) as never])],
      `Mit m = ${t(m)} und dem Punkt (${x0s} | ${t(y0)}) in y = m · x + b: Welches b passt?`, expl, [w.line]),
    hintRetry: `Setze m = ${t(m)} und (${x0s} | ${t(y0)}) in y = m · x + b ein: ${t(y0)} = ${t(m)} · (${x0s}) + b.`,
  });
  if (level === 1) {
    const s1 = step("Bilde die Ableitung.", [head, point, slotMath("f'(x)=\\slot{0}", [tg(d.inp, { vars: ["x"], powers: true, fraction: true, mistakes: termMistakes(f, {}, ["exp", "factor", "lin"], 3, 0) }) as never])], `Die Funktion enthält x mit der Hochzahl ${f[0].e}. Was kommt beim Ableiten als Faktor nach vorn, welche Hochzahl bleibt danach?`, `f′(x) = ${mn(d.inp)}.`, [wl("Ableiten", "Potenzregel.", `f'(x)=${d.tex}`)]);
    const s2 = step("Berechne die Steigung der Tangente.", [head, text(`f′(x) = ${mn(d.inp)}. Die Steigung der Tangente bei x₀ = ${x0s}: m = f′(${x0s}) = `, num(m, { mistakes: [...(!same(y0, m) ? [mis(y0, "Die Steigung ist f′(x₀), nicht der Funktionswert.", "Du hast x₀ in f statt in f′ eingesetzt.", "tangente.in-f", { tag: "in f eingesetzt", short: "m = f′(x₀).", row: 0 })] : [])] }))], `Setze x = ${x0s} in f′ ein, nicht in f.`, `m = ${t(m)}.`, [w.slope]);
    const s3 = step("Berechne den Funktionswert.", [head, text(`Der Berührpunkt liegt bei x₀ = ${x0s}. Sein y-Wert: f(${x0s}) = `, num(y0, { mistakes: [...(!same(y0, m) ? [mis(m, "Der y-Wert kommt aus f, nicht aus f′.", "Du hast die Steigung eingetragen.", "tangente.y-aus-fstrich", { tag: "f′ statt f", short: "y₀ = f(x₀).", row: 0 })] : [])] }))], `Setze x = ${x0s} in f ein, nicht in f′.`, `f(${x0s}) = ${t(y0)}.`, [w.value]);
    const steps: Draft["steps"] = [
      { ...s1, hintRetry: `Die Hochzahl ${f[0].e} kommt als Faktor nach vorn: ${mn(f[0].c)} · ${f[0].e}. Danach wird sie um 1 kleiner.` },
      { ...s2, hintRetry: `Setze x = ${x0s} in f′(x) = ${mn(d.inp)} ein: ${substTerms(d.f, x0)}.` },
      { ...s3, hintRetry: valueRetry },
      lineStep(4),
    ];
    const right = "Die Steigung $f'(x_0)$ und den Berührpunkt $(x_0 \\mid f(x_0))$.";
    const wrongs = ["Nur die Steigung $f'(x_0)$.", "Nur den Berührpunkt $(x_0 \\mid f(x_0))$.", "Die zweite Ableitung $f''(x_0)$."];
    const order = shuffle(rng, [right, ...wrongs]);
    const mw: Record<string, [string, string, string]> = {
      [wrongs[0]]: ["Ohne Berührpunkt ist der Achsenabschnitt b nicht festgelegt.", "Mit der Steigung allein kennst du nur die Richtung, nicht die Lage.", "Berührpunkt fehlt"],
      [wrongs[1]]: ["Ohne Steigung ist die Richtung der Tangente unbekannt.", "Mit dem Punkt allein gibt es unendlich viele Geraden.", "Steigung fehlt"],
      [wrongs[2]]: ["Die zweite Ableitung beschreibt die Krümmung, nicht die Tangentensteigung.", "Verwechsle die zweite Ableitung nicht mit der Steigung.", "f″ statt f′"],
    };
    steps.push(step("Was braucht man für die Tangentengleichung?", [{ t: "math", tex: `f(x)=${texE(f)}` }, { t: "choice", options: order, answer: [order.indexOf(right)], mistakes: order.flatMap((wd, i) => (wd === right ? [] : [{ option: i, message: mw[wd][0], why: mw[wd][1], tag: mw[wd][2], short: mw[wd][0], row: 0 }])) }],
      `Vergleiche die vier Antworten für die Tangente bei x₀ = ${x0s}: Welche beschreibt eine Gerade vollständig, welche nennt nur einen Teil oder etwas anderes?`, "Tangentengleichung: Steigung m = f′(x₀) und Punkt (x₀ | f(x₀)) in y = m · x + b einsetzen.", [
        wl("Bestandteile", "Die Tangente braucht die Steigung f′(x₀) und den Berührpunkt (x₀ | f(x₀))."),
      ]));
    return { context: `tang1`, steps };
  }
  if (level === 2) {
    const s1 = step("Berechne die Steigung der Tangente.", [head, point, text(`m = f′(${x0s}) = `, num(m, { mistakes: [...(!same(y0, m) ? [mis(y0, "Die Steigung ist f′(x₀), nicht der Funktionswert.", "Du hast x₀ in f statt in f′ eingesetzt.", "tangente.in-f", { tag: "in f eingesetzt", short: "m = f′(x₀).", row: 0 })] : [])] }))], `Leite f ab und setze x = ${x0s} in f′ ein.`, `f′(x) = ${mn(d.inp)}, m = f′(${x0s}) = ${t(m)}.`, [wl("Ableiten", "Potenzregel und Summenregel.", `f'(x)=${d.tex}`), w.slope]);
    const s2 = step("Berechne den Funktionswert.", [head, text(`f(${x0s}) = `, num(y0, { mistakes: [...(!same(y0, m) ? [mis(m, "Der y-Wert kommt aus f, nicht aus f′.", "Du hast die Steigung eingetragen.", "tangente.y-aus-fstrich", { tag: "f′ statt f", short: "y₀ = f(x₀).", row: 0 })] : [])] }))], `Setze x = ${x0s} in f ein, nicht in f′.`, `f(${x0s}) = ${t(y0)}.`, [w.value]);
    return { context: `tang2`, steps: [
      { ...s1, hintRetry: `Leite zuerst das erste Glied ab: ${mn(dOf([f[0]]).inp)}. Setze danach x = ${x0s} ein.` },
      { ...s2, hintRetry: valueRetry },
      lineStep(3),
    ] };
  }
  const mr = ratio(Math.abs(m), 12)!;
  const q = Q(Math.sign(m) * mr[0], mr[1]);
  const s1 = step("Berechne die Steigung der Tangente als Bruch.", [head, point, mathOf([`m=f'(${x0})=`, { frac: q }])], `Schreibe die Funktion als Potenz und setze x = ${x0s} in f′ ein.`, `f′(x) = ${mn(d.inp)}, m = f′(${x0s}) = ${t(m)}.`, [wl("Ableiten", "Potenzregel.", `f'(x)=${d.tex}`), w.slope]);
  const s2 = step("Bestimme die Gleichung der Tangente.", [head, text(`Steigung m = ${t(m)}, Berührpunkt (${x0s} | ${t(y0)}).`), slotMath("y=\\slot{0}", [tg2(answer, tangMist(tn, x0, 0)) as never])], `Mit m = ${t(m)} und (${x0s} | ${t(y0)}): Setze beides in y = m · x + b ein und löse nach b.`, expl, [w.value, w.line]);
  return { context: `tang3`, steps: [{ ...s1, hintRetry: f[0].e < 0
    ? `Schreibe zuerst ${mn(f[0].c)}/${Math.abs(f[0].e) === 1 ? "x" : `x^${-f[0].e}`} als ${mn(f[0].c)} · x^${mn(f[0].e)}. Setze dann x = ${x0s} ein.`
    : `Schreibe zuerst ${mn(f[0].c)}√x als ${mn(f[0].c)} · x^(1/2). Setze dann x = ${x0s} ein.` }, s2] };
}

// ---------------------------------------------------------------------------
// tangente-graph-gleichung

function graphGleichung(level: Level, rng: Rng): Draft {
  const { m, b, x0, y0, a, win, gx, gy } = retry(() => {
    let mm: number, bb: number, xx: number, gx = 0, gy = 0;
    if (level === 1) { mm = pick(rng, [1, -1, 2, -2]); bb = randInt(rng, -4, 4); xx = randInt(rng, -3, 3); gx = xx; gy = r6(mm * xx + bb); }
    else if (level === 2) { mm = pick(rng, [0, 0, 0.5, 0.5, -0.5, -0.5, 1.5, 1.5, -1.5, -1.5, 0.5, -0.5, 1.5]); bb = mm === 0 ? nz(rng, -4, 4) : randInt(rng, -4, 4); xx = 2 * randInt(rng, -1, 2); gx = xx; gy = r6(mm * xx + bb); }
    else {
      mm = pick(rng, [0.5, -0.5, 0.25, -0.25, 1 / 3, -1 / 3, 1.5, -1.5]);
      const den = mm === 0.25 || mm === -0.25 ? 4 : Math.abs(mm) === 1 / 3 ? 3 : 2;
      const x1 = den * randInt(rng, -1, 1) + randInt(rng, 1, den - 1) * pick(rng, [1, 1]);
      const y1 = randInt(rng, -3, 3);
      bb = r6(y1 - mm * x1);
      gx = x1; gy = y1;
      xx = x1 + den * pick(rng, [0, 1, -1]) + 0;
      if (isWhole(bb) || Math.abs(bb) > 6 || !nice(bb)) return null;
    }
    const yy = r6(mm * xx + bb);
    if (Math.abs(yy) > 6 || Math.abs(xx) > 5) return null;
    const aa = pick(rng, [0.5, -0.5, 1, -1]);
    const pts: [number, number][] = [[xx, yy], [0, bb], [xx - 2, aa * 4 + mm * -2 + yy], [xx + 2, aa * 4 + mm * 2 + yy]];
    const w = windowOf(pts.filter((p) => Math.abs(p[1]) < 14), { pad: 2, maxSpan: 16, minSpan: 10 });
    return w ? { m: mm, b: bb, x0: xx, y0: yy, a: aa, win: w, gx, gy } : null;
  });
  const poly: Poly = add(add(scale(mul([-x0, 1], [-x0, 1]), a), scale([-x0, 1], m)), [y0]);
  const fnStr = (p: Poly) => fnE(p.map((c, e) => ({ c, e })).filter((tm) => tm.c !== 0).reverse());
  const tang = segmentGraph(m, x0, y0, [win.xMin, win.xMax], { color: "coral" });
  const pts = level === 3 ? [] : [{ at: [x0, y0] as [number, number], label: "B" }];
  const extra = level === 3 ? {} : { slopes: level === 1 ? [{ at: [x0, y0] as [number, number], dx: 1, dy: m }] : [] };
  const graph = coord(win, { graphs: [{ fn: fnStr(poly), label: "f" }, tang], points: pts, ...extra });
  const name = level === 3 ? "t" : "t";
  const hl = `Die Gerade ${name} berührt den Graphen von f${level === 3 ? "" : " im Punkt B"}.`;
  const mistB = [
    ...(m !== b ? [mis(m, "Der y-Achsenabschnitt ist der Wert bei x = 0, nicht die Steigung.", "Du hast die Steigung eingetragen.", "graph.m-statt-b", { tag: "Steigung als b", short: "b = Wert bei x = 0.", row: 1 })] : []),
    ...(b !== 0 ? [mis(-b, "Achte auf das Vorzeichen: Liegt der Schnittpunkt mit der y-Achse über oder unter der x-Achse?", "Das Vorzeichen des Achsenabschnitts stimmt nicht.", "graph.b-vorzeichen", { tag: "Vorzeichen von b", short: "Vorzeichen von b beachten.", row: 1 })] : []),
  ];
  const mistM = [
    ...(m !== b ? [mis(b, "Die Steigung ist die Änderung pro Schritt nach rechts.", "Du hast den Achsenabschnitt eingetragen.", "graph.b-statt-m", { tag: "b als Steigung", short: "m = senkrecht : waagerecht.", row: 0 })] : []),
    ...(m !== 0 ? [mis(-m, "Steigt die Gerade oder fällt sie? Achte auf das Vorzeichen.", "Das Vorzeichen der Steigung stimmt nicht.", "graph.m-vorzeichen", { tag: "Vorzeichen von m", short: "Steigend = positiv, fallend = negativ.", row: 0 })] : []),
  ];
  const expl = `m = ${t(m)}, b = ${t(b)}: y = ${mn(lineIn(m, b))}.`;
  const dq = [1, 2, 3, 4].find((k) => isWhole(m * k)) ?? 1;
  const wM = wl("Steigung", `Ich lese zwei Gitterpunkte der Tangente ab: P(${t(gx)} | ${t(gy)}) und Q(${t(gx + dq)} | ${t(r6(gy + m * dq))}). Von P nach Q geht es ${dq} nach rechts und ${t(Math.abs(r6(m * dq)))} nach ${m * dq >= 0 ? "oben" : "unten"}. m = ${t(r6(m * dq))} : ${dq} = ${t(m)}.`);
  const wB = wl("Achsenabschnitt", isWhole(b) ? `Die Tangente schneidet die y-Achse bei ${t(b)}: b = ${t(b)}.` : `Die Tangente schneidet die y-Achse zwischen zwei Gitterpunkten. Mit P(${t(gx)} | ${t(gy)}) und m = ${t(m)} folgt b = ${t(gy)} − ${pp(m)} · ${pp(gx)} = ${t(b)}.`);
  if (level === 3) {
    const s = step("Gib die Gleichung der Tangente an.", [graph, text(hl), slotMath("t:\\ y=\\slot{0}", [tg2(lineIn(m, b), [
      { term: lineIn(b, m), message: "Steigung und Achsenabschnitt sind vertauscht.", why: "In y = m · x + b steht die Steigung vor dem x.", tag: "m und b vertauscht", short: "m vor x, b allein.", code: "graph.vertauscht", row: 0 },
      { term: lineIn(m, -b), message: "Achte auf das Vorzeichen des Achsenabschnitts.", why: "Der Schnittpunkt mit der y-Achse liegt auf der anderen Seite der x-Achse.", tag: "Vorzeichen von b", short: "Vorzeichen von b.", code: "graph.b-vorzeichen", row: 1 },
    ]) as never])], `Lies zwei Gitterpunkte der Tangente ab, zum Beispiel (${t(gx)} | ${t(gy)}). Bestimme daraus Steigung und y-Achsenabschnitt.`, expl, [wM, wB]);
    return { context: "graphgl3", steps: [{ ...s, hintRetry: `Zwei Gitterpunkte der Tangente liegen ${dq === 1 ? "einen Schritt" : `${dq} Schritte`} auseinander. Lies dazu die Höhenänderung ab.` }] };
  }
  const s1 = step("Bestimme die Steigung der Tangente.", [graph, text(hl), text("Steigung m = ", num(m, { mistakes: mistM }))], `Geh vom Punkt B der Tangente zum nächsten Gitterpunkt: wie viele Schritte nach rechts und nach oben oder unten?`, `m = ${t(m)}.`, [wM]);
  const s2 = step("Bestimme den y-Achsenabschnitt.", [graph, text(hl), text("Achsenabschnitt b = ", num(b, { mistakes: mistB }))], "Die y-Achse liegt bei x = 0. Wo kreuzt die Tangente sie?", `b = ${t(b)}.`, [wB]);
  return { context: `graphgl${level}`, steps: [
    { ...s1, hintRetry: `Zwischen zwei Gitterpunkten der Tangente ${dq === 1 ? "liegt 1 Schritt" : `liegen ${dq} Schritte`} nach rechts. Zähle jetzt die Höhenänderung dazu.` },
    gx !== 0
      ? { ...s2, hintRetry: `Vom Gitterpunkt (${t(gx)} | ${t(gy)}) bis zur y-Achse ${Math.abs(gx) === 1 ? "ist es 1 Schritt" : `sind es ${t(Math.abs(gx))} Schritte`}.` }
      : s2,
  ] };
}

// ---------------------------------------------------------------------------
// tangente-nullstelle

function nullstelle(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { m, r, b } = retry(() => {
      const mm = pick(rng, [1, -1, 2, -2, 3, -3, 0.5, -0.5]);
      const rr = nz(rng, -6, 6);
      const bb = r6(-mm * rr);
      return nice(bb) && Math.abs(bb) <= 12 ? { m: mm, r: rr, b: bb } : null;
    });
    const s = step("Bestimme den Schnittpunkt der Tangente mit der x-Achse.", [text("Die Tangente ", `$t:\\ y=${lineTx(m, b)}$`, " schneidet die x-Achse bei x = ", num(r, { mistakes: [...(r !== b ? [mis(b, "Das ist der y-Achsenabschnitt, nicht der Schnittpunkt mit der x-Achse.", "Du hast b eingetragen.", "nullstelle.b", { tag: "b angegeben", short: "Auf der x-Achse ist y = 0.", row: 0 })] : []), mis(-r, "Setze y = 0: m · x + b = 0 heißt x = −b : m.", "Du hast das Vorzeichen beim Umstellen verloren.", "nullstelle.vorzeichen", { tag: "Vorzeichen", short: "x = −b : m.", row: 1 })] }))],
      `Was gilt für y an jeder Stelle der x-Achse?`, `0 = ${mn(lineIn(m, b))} ergibt x = ${t(r)}.`, [
        wl("y = 0 setzen", "Auf der x-Achse ist y = 0.", `0=${lineTx(m, b)}`),
        wl("Nach x umstellen", `${t(m)} · x = ${t(-b)}, also x = ${t(r)}.`),
      ]);
    const nullCand = `Setze 0 = ${mn(lineIn(m, b))}. Bringe danach die Zahl ${t(b)} auf die andere Seite.`;
    const nullRetry = nullCand.includes(t(r)) ? `Setze y = 0 und stelle die Geradengleichung nach x um. Bringe zuerst die Zahl ohne x auf die andere Seite.` : nullCand;
    return { context: "tnull1", steps: [{ ...s, hintRetry: nullRetry }] };
  }
  if (level === 2) {
    const { f, x0, root } = retry(() => {
      const n = pick(rng, [2, 3, 3]);
      const ff: E = n === 3 ? [pw(pick(rng, [0.5, 1, 2, -1]), 3), pw(randInt(rng, -2, 4), 0)] : [pw(pick(rng, [1, 2, -1]), 2), pw(nz(rng, -3, 3), 1), pw(randInt(rng, -3, 3), 0)];
      const fc = ff.filter((tm) => tm.c !== 0);
      const xx = pick(rng, [-2, -1, 1, 2]);
      const tn = tangentOf(fc, xx);
      if (same(tn.m, 0) || !nice(tn.b) || !nice(tn.m) || Math.abs(tn.m) > 20) return null;
      const rt = r6(-tn.b / tn.m);
      const rr = ratio(Math.abs(rt), 6);
      return rr && rr[1] > 1 && Math.abs(rt) <= 9 ? { f: fc, x0: xx, root: rt } : null;
    });
    const tn = tangentOf(f, x0);
    const d = dOf(f);
    const rr = ratio(Math.abs(root), 6)!;
    const x0s = mn(x0);
    const head: Content = { t: "math", tex: `f(x)=${texE(f)}` };
    const ans = lineIn(tn.m, tn.b);
    assertLine(ans, numLine(f, x0), "tangente-nullstelle L2");
    if (Math.abs(numLine(f, x0)(root)) > 1e-4) throw new Error("tangente-nullstelle L2: Nullstelle");
    const s1 = step("Bestimme die Gleichung der Tangente.", [head, text(`Die Tangente berührt den Graphen von f im Punkt B(${x0s} | ${t(tn.y0)}).`), slotMath("t:\\ y=\\slot{0}", [tg2(ans, tangMist(tn, x0, 1)) as never])], `Bei B(${x0s} | ${t(tn.y0)}): Berechne zuerst m = f′(${x0s}), dann b aus y = m · x + b.`, `f′(x) = ${mn(d.inp)}, m = ${t(tn.m)}; Tangente: y = ${mn(ans)}.`, [wl("Steigung", `f′(x) = ${mn(d.inp)}, also m = f′(${x0s}) = ${t(tn.m)}.`, `f'(x)=${d.tex}`), wl("Achsenabschnitt", `b = y₀ − m · x₀ = ${t(tn.y0)} − ${pp(tn.m)} · ${pp(x0)} = ${t(tn.b)}.`, `y=${lineTx(tn.m, tn.b)}`)]);
    const s2 = step("Bestimme den Schnittpunkt der Tangente mit der x-Achse.", [head, text("Die Tangente ist ", `$y=${lineTx(tn.m, tn.b)}$.`), mathOf(["x=", { frac: Q(Math.round(root * rr[1]), rr[1]) }])],
      `Die Tangente ist y = ${mn(ans)}. Setze y = 0 und löse nach x.`, `0 = ${mn(ans)} ergibt x = ${mn(root < 0 ? "−" : "")}${rr[0]}/${rr[1]}.`, [wl("y = 0 setzen", "Auf der x-Achse ist y = 0.", `0=${lineTx(tn.m, tn.b)}`), wl("Umstellen", `x = −b : m = ${t(-tn.b)} : ${tn.m < 0 ? `(${t(tn.m)})` : t(tn.m)} = ${root < 0 ? "−" : ""}${rr[0]}/${rr[1]}.`)]);
    return { context: "tnull2", steps: [
      { ...s1, hintRetry: `Leite zuerst ab: f′(x) = ${mn(d.inp)}. Setze dann x = ${x0s} in f′ ein.` },
      { ...s2, hintRetry: `Setze 0 = ${mn(ans)}. Bringe danach die Zahl ${t(tn.b)} auf die andere Seite.` },
    ] };
  }
  const { f, x0, root } = retry(() => {
    const kind = pick(rng, ["sqrt", "hyp"]);
    let ff: E, xx: number, rt: number;
    if (kind === "sqrt") { ff = [pw(pick(rng, [1, 2, 3, 4, 5, 6, 8, -2, -4]), 0.5)]; xx = pick(rng, [1, 4, 9, 16]); rt = -xx; }
    else { ff = [pw(pick(rng, [1, 2, 3, 4, 6, -1, -2, -4]), -1)]; xx = pick(rng, [1, 2, 3, 4, -3, -2, -1]); rt = 2 * xx; }
    const tn = tangentOf(ff, xx);
    return nice(tn.m) && nice(tn.b) ? { f: ff, x0: xx, root: rt } : null;
  });
  const tn = tangentOf(f, x0);
  const d = dOf(f);
  const x0s = mn(x0);
  const head: Content = { t: "math", tex: `f(x)=${texE(f)}` };
  const ans = lineIn(tn.m, tn.b);
  assertLine(ans, numLine(f, x0), "tangente-nullstelle L3");
  if (Math.abs(numLine(f, x0)(root)) > 1e-4) throw new Error("tangente-nullstelle L3: Nullstelle");
  const s1 = step("Bestimme die Gleichung der Tangente.", [head, text(`Die Tangente berührt den Graphen von f bei x₀ = ${x0s}.`), slotMath("t:\\ y=\\slot{0}", [tg(ans, { vars: ["x"], powers: true, fraction: true, form: "combined", mistakes: tangMist(tn, x0, 1) }) as never])], `Schreibe die Funktion als Potenz, berechne f′(${x0s}) und setze den Berührpunkt in y = m · x + b ein.`, `f′(x) = ${mn(d.inp)}, m = ${t(tn.m)}; Tangente: y = ${mn(ans)}.`, [wl("Steigung", `f′(x) = ${mn(d.inp)}, m = f′(${x0s}) = ${t(tn.m)}.`, `f'(x)=${d.tex}`), wl("Achsenabschnitt", `b = f(${x0s}) − m · ${x0s} = ${t(tn.b)}.`, `y=${lineTx(tn.m, tn.b)}`)]);
  const s2 = step("Bestimme den Schnittpunkt der Tangente mit der x-Achse.", [head, text("Die Tangente ist ", `$y=${lineTx(tn.m, tn.b)}$.`, " Sie schneidet die x-Achse bei x = ", num(root, { mistakes: [mis(tn.b, "Das ist der y-Achsenabschnitt, nicht der Schnittpunkt mit der x-Achse.", "Du hast b eingetragen.", "nullstelle.b", { tag: "b angegeben", short: "Auf der x-Achse ist y = 0.", row: 0 }), mis(-root, "Setze y = 0: m · x + b = 0 heißt x = −b : m.", "Vorzeichen beim Umstellen.", "nullstelle.vorzeichen", { tag: "Vorzeichen", short: "x = −b : m.", row: 1 })] }))],
    `Die Tangente ist y = ${mn(ans)}. Setze y = 0 und löse nach x.`, `0 = ${mn(ans)} ergibt x = ${t(root)}.`, [wl("y = 0 setzen", "Auf der x-Achse ist y = 0.", `0=${lineTx(tn.m, tn.b)}`), wl("Umstellen", `x = −b : m = ${t(root)}.`)]);
  return { context: "tnull3", steps: [
    { ...s1, hintRetry: f[0].e < 0
      ? `Schreibe zuerst ${mn(f[0].c)}/x als ${mn(f[0].c)} · x^${mn(f[0].e)}. Berechne dann f′(${x0s}).`
      : `Schreibe zuerst ${mn(f[0].c)}√x als ${mn(f[0].c)} · x^(1/2). Berechne dann f′(${x0s}).` },
    { ...s2, hintRetry: `Setze 0 = ${mn(ans)}. Bringe danach die Zahl ${t(tn.b)} auf die andere Seite.` },
  ] };
}

// ---------------------------------------------------------------------------
// tangente-steigungswinkel (Taschenrechner, Gradmaß)

const deg = (m: number) => (Math.atan(m) * 180) / Math.PI;
const r1 = (v: number) => Math.round(v * 10) / 10;
const RO = { round: 1, roundLabel: "auf Zehntelgrad", unit: "°", decimal: true } as const;

/** Skizze: Gerade mit Steigungswinkel α zur positiven x-Richtung und Steigungsdreieck (Breite 1, Höhe m), ohne Werte.
 *  Die Richtung der Geraden entspricht der Steigung m (gleiche Einheiten); die Breite des Dreiecks ist nur eine Skizzen-Länge. */
function slopeAngleSketch(m: number): SketchContent {
  const W = 8, H = 5.6, x0 = 0.8, y0 = 0.7;
  const hx = Math.min(2.8, 3.4 / Math.abs(m));
  const P: Pt = m >= 0 ? [2.6, 1.3] : [2.6, 4.9];
  const Q: Pt = [P[0] + hx, P[1]], R: Pt = [Q[0], P[1] + hx * m];
  const len = Math.hypot(1, m), u: Pt = [1 / len, m / len];
  // Gerade über das Dreieck hinaus verlängern, im Bild abgeschnitten
  const clipT = (from: Pt, dir: Pt, t: number) => {
    let tt = t;
    for (const [lo, hi, k] of [[x0 + 0.1, W - 0.3, 0], [y0 + 0.1, H - 0.2, 1]] as [number, number, 0 | 1][]) {
      if (dir[k] > 1e-9) tt = Math.min(tt, (hi - from[k]) / dir[k]);
      if (dir[k] < -1e-9) tt = Math.min(tt, (lo - from[k]) / dir[k]);
    }
    return [from[0] + dir[0] * tt, from[1] + dir[1] * tt] as Pt;
  };
  const A = clipT(P, [-u[0], -u[1]], 1.6), B = clipT(R, u, 1.4);
  const items: SketchItem[] = [
    { k: "axes", at: [x0, y0], x: W - 1.2, y: H - 1.1, xLabel: "x", yLabel: "y" },
    { k: "line", from: A, to: B, thick: true },
    { k: "line", from: P, to: Q, dashed: true, color: "g2" },
    { k: "line", from: Q, to: R, dashed: true, color: "g2" },
    { k: "angle", at: P, a: Q, b: R, label: "α", r: Math.min(1.1, 0.4 + hx * 0.35), color: "g2" },
    // kurze Breite (steile Gerade): Maßpfeil hätte sich berührende Spitzen – dann nur die „1“ unter der Kathete
    hx < 1.1
      ? { k: "text", at: [(P[0] + Q[0]) / 2, P[1]], text: "1", place: m >= 0 ? "s" : "n", color: "g2" }
      : { k: "dim", from: P, to: Q, label: "1", offset: m >= 0 ? -0.45 : 0.45, color: "g2" },
    // steile Gerade: kurzes Dreieck, α steht dicht an der senkrechten Kathete – „m“ weiter nach außen
    { k: "dim", from: Q, to: R, label: "m", offset: (m >= 0 ? -1 : 1) * (hx < 1.2 ? 0.95 : 0.45), color: "g2" },
  ];
  return { t: "sketch", width: W, height: H, items };
}

/** Höhenprofil (Skizze, nicht maßstäblich: Höhen gestreckt) mit Tangente bei x₀, Steigungsdreieck und Winkel α, ohne Werte */
function profileAngleSketch(f: E, x0: number, m: number): SketchContent {
  const X = x0 * 1.7;
  const xs = Array.from({ length: 41 }, (_, i) => (X * i) / 40);
  const hs = xs.map((x) => evalE(f, x));
  const hMin = Math.min(0, ...hs), hMax = Math.max(0, ...hs);
  const kx = 8.4 / X, ky = 3.8 / Math.max(hMax - hMin, 1e-9);
  const sx = (x: number) => 0.9 + x * kx, sy = (h: number) => 1.6 + (h - hMin) * ky;
  const P: Pt = [sx(x0), sy(evalE(f, x0))];
  const sm = (m * ky) / kx;
  const d = 1.5 / Math.hypot(1, sm);
  const Q: Pt = [P[0] + 1.6 * d, P[1]];
  const R: Pt = [Q[0], P[1] + (Q[0] - P[0]) * sm];
  const items: SketchItem[] = [
    { k: "axes", at: [0.9, sy(0)], x: 8.9, y: 6.1 - sy(0), xLabel: "x", yLabel: "h" },
    { k: "curve", through: xs.map((x, i) => [sx(x), sy(hs[i])] as Pt), thick: true },
    { k: "line", from: [P[0] - 2.4 * d, P[1] - 2.4 * d * sm], to: [P[0] + 2.4 * d, P[1] + 2.4 * d * sm], color: "g2" },
    { k: "mark", at: P, color: "g2" },
    { k: "line", from: P, to: Q, dashed: true, color: "g2" },
    { k: "line", from: Q, to: R, dashed: true, color: "g2" },
    { k: "angle", at: P, a: Q, b: R, label: "α", r: 1.1, color: "g2" },
    { k: "line", from: [P[0], sy(0)], to: [P[0], P[1]], dashed: true, color: "aux" },
    { k: "text", at: [P[0], sy(0)], text: "x₀", place: hMin < 0 && sy(0) > 2.0 ? "n" : "s" },
  ];
  // Höhen gestreckt: dann wirkt α größer als berechnet – das steht im Bild (ganz unten, unter der Beschriftung x₀)
  if (ky / kx > 1.15) items.push({ k: "text", at: [10.3, 0.05], text: "nicht maßstäblich", place: "nw", color: "muted" });
  return { t: "sketch", width: 10.4, height: 6.6, items };
}

function alphaMist(m: number, row: number) {
  const out = [];
  const rad = r1(Math.atan(m));
  if (!same(rad, r1(deg(m)))) out.push(mis(rad, "Dein Taschenrechner steht im Bogenmaß (RAD). Stelle ihn auf Grad (DEG).", "Der Wert ist der Winkel im Bogenmaß.", "winkel.bogenmass", { tag: "Bogenmaß", short: "Taschenrechner auf DEG stellen.", row }));
  if (m !== 0 && !same(r1(m), r1(deg(m)))) out.push(mis(r1(m), "Die Steigung ist nicht der Winkel: Es gilt tan(α) = m.", "Du hast die Steigung als Winkel angegeben.", "winkel.m-als-alpha", { tag: "m als Winkel", short: "$\\alpha=\\tan^{-1}(m)$.", row }));
  if (m !== 0) out.push(mis(r1(90 - Math.abs(deg(m))) * Math.sign(m), "tan(α) = Steigung: Gegenkathete durch Ankathete – nicht umgekehrt.", "Du hast mit dem Kehrwert gerechnet: Das ist der Komplementärwinkel.", "winkel.kehrwert", { tag: "Kehrwert", short: "tan(α) = m, nicht 1/m.", row }));
  return out;
}

function steigungswinkel(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const m = r6(randInt(rng, 1, 80) / 10);
    const a = deg(m);
    const s = step("Berechne den Steigungswinkel.", [keyless(slopeAngleSketch(m)), text(`Die Tangente hat die Steigung m = ${t(m)}. Steigungswinkel α = `, num(a, { ...RO, signed: false, mistakes: alphaMist(m, 1) }))],
      `tan(α) = ${t(m)}. Mit tan^(−1) erhältst du α; steht dein Taschenrechner auf Grad (DEG)?`, `$\\alpha=\\tan^{-1}(${tx(m)})\\approx ${tx(r1(a))}^{\\circ}$.`, [wl("Zusammenhang", "Der Steigungswinkel α der Tangente erfüllt tan(α) = m.", `\\tan(\\alpha)=${tx(m)}`), wl("Taschenrechner", `$\\alpha=\\tan^{-1}(${tx(m)})\\approx ${tx(r1(a))}^{\\circ}$ (Taschenrechner auf Grad).`, `\\alpha=\\operatorname{tan}^{-1}(${tx(m)})\\approx ${tx(r1(a))}^{\\circ}`)]);
    return { context: "winkel1", steps: [s] };
  }
  if (level === 2) {
    const { f, x0, m } = retry(() => {
      const a = pick(rng, [1, -1, 0.5, -0.5, 0.25, 2, -2]), bb = randInt(rng, -4, 4);
      const ff: E = [pw(a, 2), ...(bb ? [pw(bb, 1)] : [])];
      const xx = randInt(rng, -3, 4);
      const mm = r6(evalE(derivE(ff), xx));
      return mm !== 0 && Math.abs(mm) <= 5 && decimals(mm, 2) ? { f: ff, x0: xx, m: mm } : null;
    });
    const d = dOf(f), x0s = mn(x0);
    const a = deg(m);
    const head: Content = { t: "math", tex: `f(x)=${texE(f)}` };
    const s1 = step("Berechne die Steigung der Tangente.", [head, text(`Die Tangente berührt den Graphen bei x₀ = ${x0s}. Steigung m = f′(${x0s}) = `, num(m, { mistakes: [...(!same(evalE(f, x0), m) ? [mis(r6(evalE(f, x0)), "Die Steigung ist f′(x₀), nicht der Funktionswert.", "Du hast x₀ in f statt in f′ eingesetzt.", "winkel.in-f", { tag: "in f eingesetzt", short: "m = f′(x₀).", row: 0 })] : [])] }))], `Leite f ab und setze x = ${x0s} in f′ ein.`, `f′(x) = ${mn(d.inp)}, m = ${t(m)}.`, [wl("Ableiten", "Potenzregel und Summenregel.", `f'(x)=${d.tex}`), wl("Einsetzen", `m = f′(${x0s}) = ${t(m)}.`)]);
    const s2 = step("Berechne den Steigungswinkel.", [head, keyless(slopeAngleSketch(m)), text(`Die Steigung der Tangente ist m = ${t(m)}. Steigungswinkel α = `, num(a, { ...RO, mistakes: alphaMist(m, 1) }))], `tan(α) = ${t(m)}. Rechne α mit tan⁻¹(${t(m)}) aus${m < 0 ? "; bei negativer Steigung ist α negativ" : ""}.`, `$\\alpha=\\tan^{-1}(${tx(m)})\\approx ${tx(r1(a))}^{\\circ}$.`, [wl("Zusammenhang", "tan(α) = m.", `\\tan(\\alpha)=${tx(m)}`), wl("Taschenrechner", `$\\alpha=\\tan^{-1}(${tx(m)})\\approx ${tx(r1(a))}^{\\circ}$. ${m < 0 ? "Negative Steigung: Die Tangente fällt, α ist negativ." : ""}`)]);
    const raw = `Setze x = ${x0s} in f′(x) = ${mn(d.inp)} ein: ${substTerms(d.f, x0)}.`;
    const showsM = new RegExp(`(^|[^\\d,])${t(m).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\d,]|,\\d)`).test(raw);
    const hasConst = d.f.some((tm) => tm.e === 0 && !tm.k);
    const s1Retry = showsM
      ? `Bilde zuerst f′. Multipliziere darin den Faktor vor x mit ${x0s}${hasConst ? " und addiere danach die Zahl ohne x" : ""}.`
      : raw;
    return { context: "winkel2", steps: [
      { ...s1, hintRetry: s1Retry },
      s2,
    ] };
  }
  const { f, x0, m } = retry(() => {
    const a = pick(rng, [0.0005, 0.001, 0.002, 0.0025]), c = pick(rng, [0, 0, -0.05, 0.05, 0.1, -0.1]);
    const ff: E = [pw(a, 2), ...(c ? [pw(c, 1)] : [])];
    const xx = pick(rng, [20, 30, 40, 50, 60, 80, 100, 120, 150]);
    const mm = r6(evalE(derivE(ff), xx));
    return Math.abs(mm) >= 0.05 && Math.abs(mm) <= 0.3 && decimals(mm, 3) ? { f: ff, x0: xx, m: mm } : null;
  });
  const kind = pick(rng, [{ n: "Bergstraße", w: "Höhenprofil einer Bergstraße" }, { n: "Radweg", w: "Höhenprofil eines Radwegs" }, { n: "Skipiste", w: "Höhenprofil einer Skipiste" }]);
  const a = deg(m), pct = r6(m * 100);
  // x und h kursiv (Fingerabdruck wie vorher)
  const intro = keyLike(text(`${kind.w}: $h(x)=${texE(f, { dec: true, v: "x" })}$ ($x$ und $h$ in m).`), text(`${kind.w}: $h(x)=${texE(f, { dec: true, v: "x" })}$ (x und h in m).`));
  const gef = m < 0;
  const pctA = Math.abs(pct);
  const s1 = step("Berechne die Steigung des Profils.", [intro, text(`An der Stelle x₀ = ${x0} m hat die Tangente die Steigung m = h′(${x0}) = `, num(m, { mistakes: [] }))], `Leite h ab und setze x = ${x0} m in h′ ein.`, `h′(x) = ${mn(dOf(f, { dec: true }).inp)}, m = ${t(m)}.`, [wl("Ableiten", "Potenzregel und Summenregel.", `h'(x)=${dOf(f, { dec: true }).tex}`), wl("Einsetzen", `m = h′(${x0}) = ${t(m)}.`)]);
  const s2 = step("Berechne den Steigungswinkel.", [intro, keyless(profileAngleSketch(f, x0, m)), text(`Die Tangente hat bei x₀ = ${x0} m die Steigung m = ${t(m)}. Steigungswinkel α = `, num(a, { ...RO, mistakes: alphaMist(m, 1) }))], `tan(α) = ${t(m)}. Bestimme α mit tan^(−1), Taschenrechner auf Grad (DEG).`, `$\\alpha=\\tan^{-1}(${tx(m)})\\approx ${tx(r1(a))}^{\\circ}$.`, [wl("Zusammenhang", "tan(α) = m.", `\\tan(\\alpha)=${tx(m)}`), wl("Taschenrechner", `α ≈ ${t(r1(a))}°.`)]);
  const s3 = step(gef ? "Gib das Gefälle als positive Prozentzahl an." : "Gib die Steigung in Prozent an.", [intro, text(gef ? `Bei m = ${t(m)} beträgt das Gefälle ` : `Bei m = ${t(m)} beträgt die Steigung `, num(pctA, { unit: "%", signed: false, mistakes: [mis(Math.abs(m), "Prozent heißt „pro hundert“: Die Steigung ist noch mit 100 zu multiplizieren.", "Du hast die Steigung als Dezimalzahl eingetragen.", "winkel.prozent", { tag: "keine Prozent", short: "m · 100 = Prozent.", row: 0 })] }))], gef ? `Bilde den Betrag der Steigung ${t(m)} und rechne ihn in Prozent um; Prozent heißt „pro hundert“.` : `Rechne die Steigung ${t(m)} in Prozent um; Prozent heißt „pro hundert“.`, gef ? `|${t(m)}| · 100 = ${t(pctA)} %.` : `${t(m)} · 100 = ${t(pct)} %.`, [wl("Umrechnen", gef ? `Gefälle in Prozent = |m| · 100 = ${t(pctA)} %.` : `Steigung in Prozent = m · 100 = ${t(pct)} %.`)]);
  return { context: `winkel3 ${kind.n}`, steps: [
    { ...s1, hintRetry: `Leite zuerst ab: h′(x) = ${mn(dOf(f, { dec: true }).inp)}. Setze dann x = ${x0} in h′ ein.` },
    s2,
    { ...s3, hintRetry: gef
      ? `Der Betrag der Steigung ist ${t(Math.abs(m))}. Multipliziere ihn mit 100.`
      : `Die Steigung ist ${t(m)}. Multipliziere sie mit 100.` },
  ] };
}

// ---------------------------------------------------------------------------
// tangente-normale

/** Graph mit Berührpunkt B, Tangente t und Normale n, rechter Winkel bei B; ohne Gitter, damit die Steigung der Normalen
 *  nicht abgezählt werden kann. Quadratisches Fenster mit gleichen Einheiten (der rechte Winkel sieht rechtwinklig aus). */
function normalCoord(f: E, x0: number, y0: number, mT: number): Content {
  const xMin = Math.floor(x0) - 4, xMax = Math.ceil(x0) + 4, yMin = Math.floor(y0) - 4, yMax = Math.ceil(y0) + 4;
  const mN = -1 / mT;
  return {
    t: "coord", xMin, xMax, yMin, yMax, xStep: 1, yStep: 1, xLabelEvery: 2, yLabelEvery: 2, grid: false,
    graphs: [{ fn: fnE(f) }, { fn: lineFn(mT, x0, y0), label: "t", color: "g2" }, { fn: lineFn(mN, x0, y0), label: "n", color: "g3" }],
    points: [{ at: [x0, y0], label: "B", place: labelPlace(f, x0, y0, mT) }],
    // rechter Winkel im Feld unter B; der Name „B“ steht in einem freien Feld (siehe labelPlace)
    rights: [rightAwayFromLabel(x0, y0, mT)],
  };
}

/** Lage des Namens „B“: in dem der vier Felder zwischen Tangente und Normale, das weder den Graphen (er liegt auf der
 *  gekrümmten Seite der Tangente) noch den rechten Winkel enthält; Richtung = Winkelhalbierende, auf 8 Richtungen gerundet */
function labelPlace(f: E, x0: number, y0: number, mT: number): "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw" {
  const lt = Math.hypot(1, mT), t: Pt = [1 / lt, mT / lt], nn: Pt = [-mT / lt, 1 / lt];
  const h = 0.5, curve = evalE(f, x0 + h) + evalE(f, x0 - h) - 2 * y0; // > 0: Graph über der Tangente (Seite von nn)
  const away = curve >= 0 ? -1 : 1;
  const r = rightAwayFromLabel(x0, y0, mT), rd: Pt = [r.a[0] + r.b[0] - 2 * x0, r.a[1] + r.b[1] - 2 * y0];
  const cands: Pt[] = [[t[0] + away * nn[0], t[1] + away * nn[1]], [-t[0] + away * nn[0], -t[1] + away * nn[1]]];
  const free = cands.filter((d) => d[0] * rd[0] + d[1] * rd[1] < 0.5);
  const d = (free.length ? free : cands).sort((a, b) => a[1] - b[1])[0]; // eher unten
  const names = ["e", "ne", "n", "nw", "w", "sw", "s", "se"] as const;
  return names[((Math.round(Math.atan2(d[1], d[0]) / (Math.PI / 4)) % 8) + 8) % 8];
}

/** Rechter Winkel zwischen Tangente (Richtung (1, mT)) und Normale (Richtung (−mT, 1)) im Feld, das am ehesten nach unten (links) zeigt */
function rightAwayFromLabel(x0: number, y0: number, mT: number): { at: Pt; a: Pt; b: Pt } {
  const lt = Math.hypot(1, mT), t: Pt = [1 / lt, mT / lt], nn: Pt = [-mT / lt, 1 / lt];
  let best = { score: -Infinity, a: t, b: nn };
  for (const st of [1, -1]) for (const sn of [1, -1]) {
    const a: Pt = [st * t[0], st * t[1]], b: Pt = [sn * nn[0], sn * nn[1]];
    const score = -0.8 * (a[0] + b[0]) - 1.2 * (a[1] + b[1]); // eher nach unten (unter B ist meist frei)
    if (score > best.score) best = { score, a, b };
  }
  return { at: [x0, y0], a: [x0 + best.a[0], y0 + best.a[1]], b: [x0 + best.b[0], y0 + best.b[1]] };
}

function normale(level: Level, rng: Rng): Draft {
  const qFrom = (v: number): Q | null => { const r = ratio(Math.abs(v), 12); return r ? Q(Math.sign(v) * r[0], r[1]) : null; };
  if (level === 1) {
    const { mnQ, tmTex, mTtxt } = (() => {
      if (coin(rng, 0.6)) {
        const mT = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 20, -2, -3, -4, -5, -6, -7, -8, -9, -10, -12, -15]);
        return { mnQ: Q(-Math.sign(mT), Math.abs(mT)), tmTex: tx(mT), mTtxt: mn(mT) };
      }
      const [p, q] = pick(rng, [[2, 3], [3, 2], [3, 4], [4, 3], [2, 5], [5, 2], [3, 5], [5, 3], [4, 5], [5, 4], [3, 7], [7, 3], [4, 7], [7, 4], [5, 6], [6, 5], [5, 7], [7, 5], [2, 7], [7, 2]] as [number, number][]);
      const sg = pick(rng, [1, -1]);
      return { mnQ: Q(-sg * q, p), tmTex: `${sg < 0 ? "-" : ""}\\frac{${p}}{${q}}`, mTtxt: `${sg < 0 ? "−" : ""}${p}/${q}` };
    })();
    const mnV = mnQ.n / mnQ.d;
    const s = step("Bestimme die Steigung der Normalen.", [text(`Die Tangente hat die Steigung `, `$m_T=${tmTex}$.`, " Die Normale steht senkrecht auf der Tangente."), mathOf(["m_N=", { frac: mnQ }])],
      `Die Tangente hat die Steigung ${mTtxt}. Welche Steigung macht die Normale senkrecht dazu?`, `m_N = −1 : m_T = ${mnQ.n < 0 ? "−" : ""}${Math.abs(mnQ.n)}/${mnQ.d}.`, [wl("Senkrecht", "Für senkrechte Geraden gilt m_T · m_N = −1.", `m_T\\cdot m_N=-1`), wl("Auflösen", `m_N = −1 : m_T = ${mnQ.n < 0 ? "−" : ""}${Math.abs(mnQ.n)}/${mnQ.d}.`, `m_N=-\\frac{1}{${tmTex}}`)]);
    void mnV;
    return { context: "normale1", steps: [{ ...s, hintRetry: `Die Tangente hat die Steigung ${mTtxt}. Bilde zuerst den Kehrwert 1/${mTtxt}, danach wechselst du das Vorzeichen.` }] };
  }
  const { f, x0, mT } = retry(() => {
    let ff: E, xx: number;
    if (level === 2) {
      const a = pick(rng, [1, 1, 0.5, 0.25, 2, -1, -0.5]), bb = randInt(rng, -3, 3);
      ff = [pw(a, 2), ...(bb ? [pw(bb, 1)] : [])]; xx = randInt(rng, -3, 4);
      const tn = tangentOf(ff, xx);
      if (![2, 4, 5, 0.25, 0.5, -2, -4, -5, -0.25, -0.5, 1, -1].some((v) => same(v, tn.m)) || !nice(tn.y0) || !decimals(tn.y0, 2)) return null;
    } else {
      const kind = pick(rng, [2, 3]);
      ff = kind === 2 ? [pw(pick(rng, [1, -1, 2]), 2), pw(nz(rng, -3, 3), 1), pw(randInt(rng, -2, 3), 0)].filter((tm) => tm.c !== 0) : [pw(pick(rng, [1, -1]), 3), pw(nz(rng, -3, 3), 1), pw(randInt(rng, -2, 2), 0)].filter((tm) => tm.c !== 0);
      xx = randInt(rng, -3, 3);
      const tn = tangentOf(ff, xx);
      if (![1, -1, 2, -2, 4, -4, 5, -5].some((v) => same(v, tn.m)) || Math.abs(tn.y0) > 20) return null;
    }
    return { f: ff, x0: xx, mT: tangentOf(ff, xx).m };
  });
  const tn = tangentOf(f, x0);
  const mNv = r6(-1 / tn.m);
  const bN = r6(tn.y0 - mNv * x0);
  const x0s = mn(x0);
  const d = dOf(f);
  const head: Content = { t: "math", tex: `f(x)=${texE(f)}` };
  const ansN = lineIn(mNv, bN);
  assertLine(ansN, numLine(f, x0, true), "tangente-normale");
  const normMist: TermMist[] = [
    { term: lineIn(mT, r6(tn.y0 - mT * x0)), message: "Das ist die Tangente. Gesucht ist die Normale.", why: "Du hast die Steigung der Tangente benutzt.", tag: "Tangente statt Normale", short: "Die Normale hat die Steigung m_N = −1 : m_T.", code: "normale.tangente", row: 1 },
    { term: lineIn(r6(1 / mT), r6(tn.y0 - (1 / mT) * x0)), message: "Die Normale hat die Steigung −1 : m_T – mit Vorzeichenwechsel.", why: "Du hast nur den Kehrwert genommen.", tag: "nur Kehrwert", short: "Kehrwert und Vorzeichen wechseln.", code: "normale.kehrwert", row: 0 },
    { term: lineIn(mNv, r6(tn.y0 + mNv * x0)), message: "Beim Bestimmen von b stimmt ein Vorzeichen nicht.", why: "Aus y₀ = m · x₀ + b folgt b = y₀ − m · x₀.", tag: "b mit falschem Vorzeichen", short: "b = y₀ − m · x₀.", code: "normale.b-vorzeichen", row: 1 },
    { term: lineIn(mNv, 0), message: "Der Achsenabschnitt b fehlt noch: Setze den Berührpunkt ein.", why: "Du hast nur die Steigung eingetragen.", tag: "b fehlt", short: "Berührpunkt einsetzen.", code: "normale.b-fehlt", row: 1 },
  ];
  const mistMN = [
    ...(mT !== 0 && decimals(1 / mT, 3) ? [mis(r6(1 / mT), "Kehrwert und Vorzeichen wechseln: m_T · m_N = −1.", "Du hast nur den Kehrwert gebildet.", "normale.nur-kehrwert", { tag: "nur Kehrwert", short: "Kehrwert und Vorzeichen wechseln.", row: 0 })] : []),
    mis(-mT, "Die Normale steht senkrecht – die Steigung ist der negative Kehrwert.", "Du hast nur das Vorzeichen gewechselt.", "normale.nur-vorzeichen", { tag: "nur Vorzeichen", short: "Negativer Kehrwert.", row: 0 }),
    mis(mT, "Das ist die Steigung der Tangente.", "Du hast die Steigung der Tangente angegeben.", "normale.tangente-steigung", { tag: "Tangente statt Normale", short: "m_N = −1 : m_T.", row: 0 }),
  ];
  const wM = wl("Steigung der Normalen", `m_T = f′(${x0s}) = ${t(mT)}; die Normale steht senkrecht: m_N = −1 : m_T = ${t(mNv)}.`, `m_N=-\\frac{1}{m_T}=${tx(mNv)}`);
  const wMshow = { ...wM, show: [normalCoord(f, x0, tn.y0, mT)] };
  const wLine = wl("Gleichung", `Berührpunkt (${x0s} | ${t(tn.y0)}) und m_N = ${t(mNv)} in y = m · x + b einsetzen: b = ${t(tn.y0)} − ${pp(mNv)} · ${pp(x0)} = ${t(bN)}.`, `n:\\ y=${lineTx(mNv, bN)}`);
  const expl = `Normale: y = ${mn(ansN)}.`;
  if (level === 2) {
    const tangText = (gap: ReturnType<typeof num>) => keyLike(
      text(`Die Tangente berührt den Graphen im Punkt B(${x0s} | ${t(tn.y0)}), die Normale steht dort senkrecht auf ihr. Steigung der Tangente: $m_T$ = f′(${x0s}) = `, gap),
      text(`Die Tangente und die Normale berühren bzw. schneiden den Graphen im Punkt B(${x0s} | ${t(tn.y0)}). Steigung der Tangente: m_T = f′(${x0s}) = `, gap));
    const s1 = step("Berechne die Steigung der Tangente.", [head, tangText(num(mT, { mistakes: [...(!same(tn.y0, mT) ? [mis(tn.y0, "Die Steigung ist f′(x₀), nicht der Funktionswert.", "Du hast x₀ in f statt in f′ eingesetzt.", "normale.in-f", { tag: "in f eingesetzt", short: "m_T = f′(x₀).", row: 0 })] : [])] }))], `Leite f ab und setze x = ${x0s} in f′ ein.`, `f′(x) = ${mn(d.inp)}, $m_T = ${tx(mT)}$.`, [wl("Ableiten", "Potenzregel und Summenregel.", `f'(x)=${d.tex}`), wl("Einsetzen", `m_T = f′(${x0s}) = ${t(mT)}.`)]);
    // Bild nur im Lösungsweg: Mit Achsen ließe sich die Normale (und damit m_N und n) am Bild ablesen
    const nMN = num(mNv, { mistakes: mistMN });
    const s2 = step("Berechne die Steigung der Normalen.", [head, keyLike(text(`$m_T = ${tx(mT)}$. Steigung der Normalen: $m_N$ = `, nMN), text(`m_T = ${t(mT)}. Steigung der Normalen: m_N = `, nMN))], `Setze m_T = ${t(mT)} in m_T · m_N = −1 ein und löse nach m_N.`, `$m_N = -1 : ${mT < 0 ? `(${tx(mT)})` : tx(mT)} = ${tx(mNv)}$.`, [wMshow]);
    const s3 = step("Bestimme die Gleichung der Normalen.", [head, keyLike(text(`Normale durch B(${x0s} | ${t(tn.y0)}) mit Steigung $m_N = ${tx(mNv)}$.`), text(`Normale durch B(${x0s} | ${t(tn.y0)}) mit Steigung m_N = ${t(mNv)}.`)), slotMath("n:\\ y=\\slot{0}", [tg2(ansN, normMist) as never])], `Setze B(${x0s} | ${t(tn.y0)}) und m_N = ${t(mNv)} in y = m · x + b ein.`, expl, [wLine]);
    const n1Cand = `Leite zuerst ab: f′(x) = ${mn(d.inp)}. Setze dann x = ${x0s} ein.`;
    const n1Retry = n1Cand.includes(t(mT)) ? `Leite zuerst ab: f′(x) = ${mn(d.inp)}. Setze die Stelle dann in f′ ein.` : n1Cand;
    return { context: "normale2", steps: [
      { ...s1, hintRetry: n1Retry },
      { ...s2, hintRetry: `Setze m_T = ${t(mT)}. Der Kehrwert ist 1/${t(mT)}; danach kommt das Minus.` },
      { ...s3, hintRetry: `Setze (${x0s} | ${t(tn.y0)}) und m_N = ${t(mNv)} ein: ${t(tn.y0)} = ${t(mNv)} · (${x0s}) + b.` },
    ] };
  }
  const nMN3 = num(mNv, { mistakes: mistMN });
  const s1 = step("Berechne die Steigung der Normalen.", [head, keyLike(text(`Die Normale steht im Punkt B(${x0s} | ${t(tn.y0)}) senkrecht auf der Tangente. $m_N$ = `, nMN3), text(`Die Normale steht im Punkt B(${x0s} | ${t(tn.y0)}) senkrecht auf der Tangente. m_N = `, nMN3))], `Berechne zuerst f′(${x0s}) für den Punkt B(${x0s} | ${t(tn.y0)}). Wie hängt m_N damit zusammen?`, `f′(x) = ${mn(d.inp)}, $m_T = ${tx(mT)}$, $m_N = ${tx(mNv)}$.`, [wl("Ableiten", "Potenzregel und Summenregel.", `f'(x)=${d.tex}`), wMshow]);
  const s2 = step("Bestimme die Gleichung der Normalen.", [head, keyLike(text(`Normale durch B(${x0s} | ${t(tn.y0)}) mit Steigung $m_N = ${tx(mNv)}$.`), text(`Normale durch B(${x0s} | ${t(tn.y0)}) mit Steigung m_N = ${t(mNv)}.`)), slotMath("n:\\ y=\\slot{0}", [tg2(ansN, normMist) as never])], `Setze B(${x0s} | ${t(tn.y0)}) und m_N = ${t(mNv)} in y = m · x + b ein.`, expl, [wLine]);
  void qFrom; void sample; void shuffle; void coin; void solset; void int; void lineFn; void M;
  return { context: "normale3", steps: [
    { ...s1, hintRetry: `Berechne zuerst f′(${x0s}) = ${t(mT)}. Danach gilt m_N · m_T = −1.` },
    { ...s2, hintRetry: `Setze (${x0s} | ${t(tn.y0)}) und m_N = ${t(mNv)} ein: ${t(tn.y0)} = ${t(mNv)} · (${x0s}) + b.` },
  ] };
}

// ---------------------------------------------------------------------------
// tangente-parallel

function parallel(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { f, x0, m, c, win } = retry(() => {
      const a = pick(rng, [0.5, 1, 2, -0.5, -1]), xx = nz(rng, -4, 4);
      const ff: E = [pw(a, 2)];
      const mm = r6(2 * a * xx);
      const cc = randInt(rng, -6, 6);
      const tn = tangentOf(ff, xx);
      if (!nice(tn.b) || Math.abs(mm) > 6 || mm === 0) return null;
      const pts: [number, number][] = [[xx, tn.y0], [0, cc], [0, tn.b], [xx + 2, a * (xx + 2) ** 2], [xx - 2, a * (xx - 2) ** 2]];
      const w = windowOf(pts.filter((p) => Math.abs(p[1]) < 14), { pad: 2, maxSpan: 18, minSpan: 10 });
      return w ? { f: ff, x0: xx, m: mm, c: cc, win: w } : null;
    });
    const tn = tangentOf(f, x0);
    const x0s = mn(x0);
    const head: Content = { t: "math", tex: `f(x)=${texE(f)}\\qquad g:\\ y=${lineTx(m, c)}` };
    const graph = coord(win, { graphs: [{ fn: fnE(f), label: "f" }, segmentGraph(m, 0, c, [win.xMin, win.xMax], { color: "accent" })] });
    const ans = lineIn(m, tn.b);
    assertLine(ans, numLine(f, x0), "tangente-parallel L1");
    const s1 = step("Bestimme die Steigung der Tangente.", [graph, head, text("Die Tangente an f soll parallel zu g sein. Ihre Steigung ist m = ", num(m, { mistakes: [...(m !== c ? [mis(c, "Die Steigung von g steht vor dem x, nicht allein.", "Du hast den Achsenabschnitt von g eingetragen.", "par.c-statt-m", { tag: "Achsenabschnitt", short: "Steigung = Faktor vor x.", row: 0 })] : [])] }))], `Lies aus der Gleichung von g den Faktor vor x ab; er ist die Steigung der parallelen Tangente.`, `m = ${t(m)}.`, [wl("Parallel", `Parallele Geraden haben dieselbe Steigung. g hat die Steigung ${t(m)}.`)]);
    const s2 = step("Bestimme die Berührstelle.", [graph, head, text(`Die Tangente mit der Steigung ${t(m)} berührt f bei x = `, num(x0, { mistakes: [mis(-x0, "Löse f′(x) = m: Achte auf das Vorzeichen.", "Vorzeichenfehler beim Umstellen.", "par.vorzeichen", { tag: "Vorzeichen", short: "f′(x) = m lösen.", row: 1 }), ...(m !== x0 ? [mis(m, "Gesucht ist die Stelle x, nicht die Steigung.", "Du hast die Steigung eingetragen.", "par.m-statt-x", { tag: "Steigung eingetragen", short: "f′(x) = m nach x auflösen.", row: 1 })] : [])] }))], `Der Faktor vor x in g ist ${t(m)}; setze f′(x) = ${t(m)} und löse nach x.`, `Aus f′(x) = ${mn(dOf(f).inp)} und f′(x) = ${t(m)} folgt x = ${t(x0)}.`, [wl("Gleichung", `Die Ableitung ist f′(x) = ${mn(dOf(f).inp)}. Sie soll ${t(m)} sein.`), wl("Lösen", `x = ${t(x0)}.`)]);
    const s3 = step("Bestimme die Gleichung der Tangente.", [graph, head, text(`Die Tangente berührt f im Punkt (${x0s} | ${t(tn.y0)}) und hat die Steigung ${t(m)}.`), slotMath("t:\\ y=\\slot{0}", [tg2(ans, tangMist(tn, x0, 0)) as never])], `Mit dem Berührpunkt (${x0s} | ${t(tn.y0)}) und m = ${t(m)}: Setze beides in y = m · x + b ein.`, `Tangente: y = ${mn(ans)}.`, [wl("Gleichung", `b = ${t(tn.y0)} − ${pp(m)} · ${pp(x0)} = ${t(tn.b)}.`, `t:\\ y=${lineTx(m, tn.b)}`)]);
    return { context: "par1", steps: [
      s1,
      s2,
      { ...s3, hintRetry: `Setze (${x0s} | ${t(tn.y0)}) und m = ${t(m)} ein: ${t(tn.y0)} = ${t(m)} · (${x0s}) + b.` },
    ] };
  }
  if (level === 2) {
    const { f, x0, m, c } = retry(() => {
      const a = pick(rng, [1, 2, 1 / 3, -1]), xx = pick(rng, [1, 2, 3]), b = randInt(rng, 0, 9);
      const ff: E = [pw(a, 3), ...(b ? [pw(-b, 1)] : [])];
      const tn1 = tangentOf(ff, xx), tn2 = tangentOf(ff, -xx);
      if (!isWhole(tn1.y0) || !isWhole(tn1.b) || !isWhole(tn2.b) || tn1.m === 0 || Math.abs(tn1.m) > 40) return null;
      return { f: ff, x0: xx, m: tn1.m, c: randInt(rng, -6, 6) };
    });
    const tnA = tangentOf(f, -x0), tnB = tangentOf(f, x0);
    assertLine(lineIn(m, tnA.b), numLine(f, -x0), "tangente-parallel L2 t1"); assertLine(lineIn(m, tnB.b), numLine(f, x0), "tangente-parallel L2 t2");
    const d = dOf(f);
    const head: Content = { t: "math", tex: `f(x)=${texE(f)}\\qquad g:\\ y=${lineTx(m, c)}` };
    const s1 = step("Bestimme die Berührstellen.", [head, text("Die Tangenten an f, die parallel zu g sind, berühren f an den Stellen"), solset([-x0, x0], { lead: "L =", mistakes: same(x0 * x0, x0) ? [] : [{ value: x0 * x0, message: "Du hast x² = … gelöst, aber noch keine Wurzel gezogen.", why: "Aus x² = c folgen zwei Lösungen.", tag: "Wurzel nicht gezogen", short: "x = ± √c.", row: 1 }] })],
      `g: y = ${lineTx(m, c)} ist parallel. Setze f′(x) gleich der Steigung von g und löse.`, `f′(x) = ${mn(d.inp)} = ${t(m)} ergibt x = ${t(-x0)} oder x = ${t(x0)}.`, [wl("Gleichung", `Steigung von g: m = ${t(m)}. f′(x) = ${mn(d.inp)} = ${t(m)}.`), wl("Lösen", `x² = ${t(x0 * x0)}, also x = ${t(-x0)} oder x = ${t(x0)}.`)]);
    const s2 = step("Bestimme die Gleichungen der Tangenten.", [head, text(`Die Tangente t₁ berührt f an der kleineren Stelle x = ${t(-x0)}, t₂ an der größeren x = ${t(x0)}.`),
      slotMath("t_1:\\ y=\\slot{0}", [tg2(lineIn(m, tnA.b), tangMist(tnA, -x0, 0)) as never]), slotMath("t_2:\\ y=\\slot{0}", [tg2(lineIn(m, tnB.b), tangMist(tnB, x0, 0)) as never])],
      `Die Berührstellen sind ${t(-x0)} und ${t(x0)}. Setze jeweils f(x) und die Steigung in y = m · x + b ein.`, `t₁: y = ${mn(lineIn(m, tnA.b))}, t₂: y = ${mn(lineIn(m, tnB.b))}.`, [
        wl("Berührpunkte", `f(${t(-x0)}) = ${t(tnA.y0)} und f(${t(x0)}) = ${t(tnB.y0)}.`),
        wl("Gleichungen", `b = y₀ − m · x₀: t₁: b = ${t(tnA.b)}, t₂: b = ${t(tnB.b)}.`, `t_1:\\ y=${lineTx(m, tnA.b)}\\qquad t_2:\\ y=${lineTx(m, tnB.b)}`)]);
    return { context: "par2", steps: [
      { ...s1, hintRetry: `Setze ${mn(d.inp)} = ${t(m)}. Nach dem Umstellen steht ${mn(derivE(f).find((tm) => tm.e === 2)?.c ?? 0)}x² = ${t(m - (derivE(f).find((tm) => tm.e === 0)?.c ?? 0))} da.` },
      { ...s2, hintRetry: `Setze zuerst x = ${t(-x0)} in f ein: f(${t(-x0)}) = ${t(tnA.y0)}.` },
    ] };
  }
  const { f, x0, m, c } = retry(() => {
    const k = nz(rng, -9, 9), xx = pick(rng, [1, 2, 3, 4]);
    const ff: E = [pw(k, -1)];
    const tn1 = tangentOf(ff, xx), tn2 = tangentOf(ff, -xx);
    if (!decimals(tn1.m, 3) || !nice(tn1.b) || !nice(tn2.b) || !nice(tn1.m)) return null;
    return { f: ff, x0: xx, m: tn1.m, c: randInt(rng, -7, 7) };
  });
  const tnA = tangentOf(f, -x0), tnB = tangentOf(f, x0);
  assertLine(lineIn(m, tnA.b), numLine(f, -x0), "tangente-parallel L3 t1"); assertLine(lineIn(m, tnB.b), numLine(f, x0), "tangente-parallel L3 t2");
  const d = dOf(f);
  const head: Content = { t: "math", tex: `f(x)=${texE(f)}\\qquad g:\\ y=${lineTx(m, c)}` };
  const mHint = same(Math.abs(m), 0.25) ? `${m < 0 ? "−" : ""}¼` : same(Math.abs(m), 0.5) ? `${m < 0 ? "−" : ""}½` : t(m);
  const s1 = step("Bestimme die Berührstellen.", [head, text("Die Tangenten an f, die parallel zu g sind, berühren f an den Stellen"), solset([-x0, x0], { lead: "L =", decimal: true, mistakes: same(x0 * x0, x0) ? [] : [{ value: x0 * x0, message: "Du hast x² = … gelöst, aber noch keine Wurzel gezogen.", why: "Aus x² = c folgen zwei Lösungen.", tag: "Wurzel nicht gezogen", short: "x = ± √c.", row: 1 }] })],
    `g hat die Steigung ${mHint}. Setze f′(x) = ${mHint} und löse nach x.`, `f′(x) = ${mn(d.inp)} = ${t(m)} ergibt x = ${t(-x0)} oder x = ${t(x0)}.`, [wl("Gleichung", `Steigung von g: m = ${t(m)}. f′(x) = ${mn(d.inp)} = ${t(m)}.`), wl("Lösen", `x² = ${t(x0 * x0)}, also x = ${t(-x0)} oder x = ${t(x0)}.`)]);
  const s2 = step("Bestimme die Gleichungen der Tangenten.", [head, text(`Die Tangente t₁ berührt f an der kleineren Stelle x = ${t(-x0)}, t₂ an der größeren x = ${t(x0)}.`),
    slotMath("t_1:\\ y=\\slot{0}", [tg2(lineIn(m, tnA.b), tangMist(tnA, -x0, 0)) as never]), slotMath("t_2:\\ y=\\slot{0}", [tg2(lineIn(m, tnB.b), tangMist(tnB, x0, 0)) as never])],
    `Setze beide Berührpunkte und die Steigung ${mHint} in y = m · x + b ein.`, `t₁: y = ${mn(lineIn(m, tnA.b))}, t₂: y = ${mn(lineIn(m, tnB.b))}.`, [
      wl("Berührpunkte", `f(${t(-x0)}) = ${t(tnA.y0)} und f(${t(x0)}) = ${t(tnB.y0)}.`),
      wl("Gleichungen", `b = y₀ − m · x₀: t₁: b = ${t(tnA.b)}, t₂: b = ${t(tnB.b)}.`, `t_1:\\ y=${lineTx(m, tnA.b)}\\qquad t_2:\\ y=${lineTx(m, tnB.b)}`)]);
  return { context: "par3", steps: [
    { ...s1, hintRetry: `Setze ${mn(d.inp)} = ${t(m)}. Multipliziere danach beide Seiten mit x².` },
    { ...s2, hintRetry: `Setze zuerst x = ${t(-x0)} in f ein: f(${t(-x0)}) = ${t(tnA.y0)}.` },
  ] };
}

export const k11TangenteBlocks: BlockDef[] = [
  { id: "tangente-gleichung-funktion", levels: ALL, generate: gleichungFunktion },
  { id: "tangente-graph-gleichung", levels: ALL, generate: graphGleichung },
  { id: "tangente-nullstelle", levels: ALL, generate: nullstelle },
  { id: "tangente-steigungswinkel", levels: ALL, generate: steigungswinkel },
  { id: "tangente-normale", levels: ALL, generate: normale },
  { id: "tangente-parallel", levels: ALL, generate: parallel },
];
