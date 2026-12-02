// Klasse 11 · Kapitel 5.4 Wendestellen (Blöcke wende-kruemmung-graph, wende-kruemmung-f2, wende-stelle-rechnen, wende-tangente, wende-f-f1-f2-zuordnen).
// Siehe docs/AUFGABEN-LEITFADEN.md, KATALOG-KLASSE-11.md und scratchpad k11/DESIGN-KAP5.md.

import type { BlockDef, Content, CurveGap, Inline, Pt, Rng, Step } from "../types";
import {
  KRUEMMUNG, WENDEJN, M, add, analyse, at, blk, card, coin, derive, derivMistakes, disp, famK, famK0, famQ, famS4, fmt, fromRoots, fxTex, winFor, graphCoord, lm, lmPairs, mis,
  nn, par, pickGap, pin, plainTable, polyTex, polyText, pick, ptTxt, randInt, retry, rootMist, scale, shuffle, step, sup, text, tf, trim, vzTable, wl, bereichRows, type Poly,
} from "./util-k11-k5";
import { polyFn } from "./util-k11-poly";

export const wendeBlocks: BlockDef[] = [];
const FARBE_MSG = "f″ > 0 bedeutet Linkskurve, f″ < 0 bedeutet Rechtskurve.";
const krIdx = (v: number) => (v > 0 ? 0 : 1);
const SUB = "₁₂₃";
const gcdInt = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdInt(b, a % b));
/** Koeffizient als Text, Brüche wie „1/4“ statt „ein Bruch“ */
const coefTxt = (v: number): string => {
  if (Number.isInteger(v)) return fmt(v);
  for (let d = 2; d <= 12; d++) {
    const n = v * d;
    if (Math.abs(n - Math.round(n)) < 1e-9) return `${fmt(Math.round(n))}/${d}`;
  }
  return fmt(v);
};
const leadTxt = (v: number) => coefTxt(v);
/** gemeinsamer Faktor eines Polynoms, z. B. „−12x“ oder „12“ */
const commonFactorText = (p: Poly): string => {
  const cs = p.filter((c) => Math.abs(c) > 1e-9);
  const g = cs.reduce((a, b) => gcdInt(a, b));
  const num = (p[p.length - 1] < 0 ? -1 : 1) * g;
  return `${fmt(num)}${Math.abs(p[0]) < 1e-9 ? "x" : ""}`;
};
const derivHint = (p: Poly, from = "f", action = "Ableiten") =>
  `Vor der höchsten Potenz von ${from} steht ${leadTxt(p[p.length - 1])}; ihr Exponent ist ${p.length - 1}. Was wird beim ${action} daraus?`;
/** erster Summand mit Koeffizient und Exponent (höchste Potenz zuerst) */
const leadTerm = (p: Poly): { c: number; e: number } => {
  for (let e = p.length - 1; e >= 0; e--) if (Math.abs(p[e]) > 1e-9) return { c: p[e], e };
  return { c: 0, e: 0 };
};
const monoTerm = (c: number, e: number): string =>
  e === 0 ? fmt(c) : `${c === 1 ? "" : c === -1 ? "−" : fmt(c)}x${e === 1 ? "" : sup(e)}`;
/** erster Ableitungsschritt mit Ergebnis */
const deriveRetry = (p: Poly): string => {
  const t = leadTerm(p);
  const c = Number.isInteger(t.c) ? fmt(t.c) : `(${coefTxt(t.c)})`;
  const lead = t.e === 0 ? coefTxt(t.c) : `${t.c === 1 ? "" : t.c === -1 ? "−" : Number.isInteger(t.c) ? fmt(t.c) : `(${coefTxt(t.c)})`}x${t.e === 1 ? "" : sup(t.e)}`;
  return `Der Summand ${lead} hat den Exponenten ${t.e}. Beim Ableiten wird daraus ${c} · ${t.e} = ${coefTxt(t.c * t.e)}, die Potenz wird um 1 kleiner.`;
};
/** erster Lösungsschritt mit Ergebnis */
const solveRetry = (p: Poly): string => {
  const e = p.length - 1;
  if (e <= 1) return `Bringe die Zahl ohne x auf die andere Seite: ${monoTerm(p[1], 1)} = ${fmt(-p[0])}.`;
  if (e === 2) {
    if (Math.abs(p[0]) < 1e-9) return `Klammere x aus: x · (${polyText([p[1], 1])}) = 0.`;
    if (p[2] === 1) return `Bringe die Zahl ohne x auf die andere Seite: ${polyText([0, p[1], 1])} = ${fmt(-p[0])}.`;
    if (p[2] === -1) return `Multipliziere ${polyText(p)} = 0 mit −1: ${polyText([-p[0], -p[1], 1])} = 0.`;
    return `Teile ${polyText(p)} = 0 durch ${fmt(p[2])}: ${polyText([p[0] / p[2], p[1] / p[2], 1])} = 0.`;
  }
  return `Klammere x aus: x · (${polyText(p.slice(1))}) = 0.`;
};
/** erster Einsetzschritt mit Ergebnis */
const insertRetry = (p: Poly, x: number, name: string, others: number[] = []): string => {
  const t = leadTerm(p);
  const terms = p.filter((c) => Math.abs(c) > 1e-9).length;
  if (terms === 1) return "";
  const base = x < 0 ? `(${fmt(x)})` : fmt(x);
  const pow = `${base}${sup(t.e)}`;
  const pv = Math.pow(x, t.e);
  const tv = t.c * pv;
  const avoid = [at(p, x), ...others];
  const clash = (v: number) => avoid.some((a) => new RegExp(`(^|[^\\d,])${fmt(a).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\d,]|,\\d)`).test(fmt(v)));
  if (!clash(pv)) {
    const rest = t.c === 1 ? " Addiere die übrigen Summanden." : " Multipliziere mit dem Faktor davor und addiere die übrigen Summanden.";
    return `Setze x = ${fmt(x)} in die höchste Potenz von ${name} ein: ${pow} = ${fmt(pv)}.${rest}`;
  }
  if (t.c !== 1 && !clash(tv)) return `Setze x = ${fmt(x)} in die höchste Potenz von ${name} ein: ${fmt(t.c)} · ${pow} = ${fmt(tv)}. Addiere die übrigen Summanden.`;
  return "";
};

// ===========================================================================
// 17. wende-kruemmung-graph

function grafKrL1(rng: Rng) {
  const parab = coin(rng, 0.25);
  let f: Poly, w: number, left: number, right: number;
  if (parab) {
    const q = famQ(rng, { x0Lo: -1, x0Hi: 1, as: [1, -1, 0.5, -0.5], eLo: -2, eHi: 2, intCoef: false });
    f = q.f; w = q.x0; left = right = krIdx(q.a);
  } else {
    const k = famK0(rng, { as: [1, -1, 0.5, -0.5], ms: [1], wLo: -1, wHi: 1, vLo: -2, vHi: 2 });
    f = k.f; w = k.w; left = krIdx(-k.a); right = krIdx(k.a);
  }
  const off = (dir: number) => [2, 1.5, 1].find((o) => Math.abs(at(f, w + dir * o)) <= 5) ?? 1;
  const xa = w - off(-1), xb = w + off(1);
  const swap = coin(rng);
  const colA = swap ? "coral" : "accent", colB = swap ? "accent" : "coral";
  const win = { xMin: -5, xMax: 5, yMin: -6, yMax: 6, xStep: 1, yStep: 1, yLabelEvery: 2 };
  const g = graphCoord([{ p: f, domain: [-5, w], color: colA }, { p: f, domain: [w, 5], color: colB }], win, { points: [{ at: [xa, at(f, xa)] as Pt, label: "A" }, { at: [xb, at(f, xb)] as Pt, label: "B" }] });
  const gap = (i: number) => pickGap(KRUEMMUNG, i, "Stell dir ein Auto vor, das den Graphen entlangfährt: Lenkt es nach links oder nach rechts?", { tag: "vertauscht", code: "k11.kruemmung-vertauscht" });
  const s = step("Wie ist der Graph in den beiden markierten Abschnitten gekrümmt?", [g, text("Abschnitt A ist eine ", gap(left), ", Abschnitt B eine ", gap(right), ".")],
    `Vom linken Rand bis zur Stelle x = ${fmt(w)}: Lenkt das Auto nach links oder nach rechts?`,
    `Abschnitt A: ${KRUEMMUNG[left]}, Abschnitt B: ${KRUEMMUNG[right]}.`,
    [wl("Abschnitt A", `Das Auto lenkt nach ${left === 0 ? "links" : "rechts"}: ${KRUEMMUNG[left]}.`), wl("Abschnitt B", `Das Auto lenkt nach ${right === 0 ? "links" : "rechts"}: ${KRUEMMUNG[right]}.`)]);
  return { context: parab ? "q" : "k0", steps: [s] };
}

const QUAD_W: [number, number][] = [[-1, 1], [0, 2], [-2, 0], [-2, 2], [-1, 3], [-3, 1], [-2, 1], [-1, 2], [0, 3], [-3, 0]];
function grafKrL2(rng: Rng) {
  const { f, r, s } = retry(() => {
    const [r, s] = pick(rng, QUAD_W);
    const c = pick(rng, [3, -3, 2, -2]);
    const e = randInt(rng, -3, 3);
    const f: Poly = add([0, 0, (c * r * s) / 2, (-c * (r + s)) / 6, c / 12], [e]);
    return Math.abs(at(f, r)) <= 14 && Math.abs(at(f, s)) <= 14 ? { f, r, s } : null;
  });
  const win = winFor([f], Math.min(-4, r - 1), Math.max(4, s + 1), [r, s], { cap: 12 });
  const g = graphCoord([{ p: f, label: "f" }], win);
  const s1 = step("Lies die Wendestellen am Graphen ab.", [g, lm([r, s], { lead: "x =", tolerance: 0.25 })],
    `Im Bild von x = ${fmt(win.xMin)} bis x = ${fmt(win.xMax)}: Wo wechselt die Krümmung? Lies die x-Koordinaten ab.`, `x = ${fmt(r)} und x = ${fmt(s)}.`,
    [wl("Krümmungswechsel", "Der Graph wechselt zweimal zwischen Links- und Rechtskurve."), wl("Ablesen", `Die Wechsel liegen bei x = ${fmt(r)} und x = ${fmt(s)}.`)]);
  const d2 = derive(f, 2);
  const rows = bereichRows([r, s]);
  const tab = plainTable(["Bereich", "Krümmung"], rows.map((row) => [[row.text], [pickGap(KRUEMMUNG, krIdx(at(d2, row.x)), FARBE_MSG.replace("f″ > 0 bedeutet Linkskurve, f″ < 0 bedeutet Rechtskurve.", "Stell dir ein Auto vor, das den Graphen entlangfährt: Lenkt es nach links oder rechts?"), { tag: "vertauscht", code: "k11.kruemmung-vertauscht" })]]));
  const s2 = step("Ordne jedem Bereich die Krümmung zu.", [g, text(`Wendestellen: x₁ = ${fmt(r)}, x₂ = ${fmt(s)}.`), tab], `Links von x = ${fmt(r)}, zwischen den Stellen und rechts von x = ${fmt(s)}: Wie lenkt das Auto jeweils?`,
    rows.map((row) => `${row.text}: ${KRUEMMUNG[krIdx(at(d2, row.x))]}`).join("; ") + ".", rows.map((row) => wl(row.text, `${KRUEMMUNG[krIdx(at(d2, row.x))]}.`)));
  return { context: "quartik", steps: [s1, s2] };
}

function grafKrL3(rng: Rng) {
  const k = famK0(rng, { as: [1, -1, 0.5, -0.5], ms: [0, 0.5, 1], wLo: -3, wHi: 3, vLo: -3, vHi: 3 });
  const win = { xMin: -5, xMax: 5, yMin: -8, yMax: 8, xStep: 1, yStep: 1, yLabelEvery: 2 };
  const g = graphCoord([{ p: k.f, label: "f" }], win);
  const s = step("Lies den Wendepunkt am Graphen ab.", [g, text("Der Graph hat den Wendepunkt W(", nn(k.w, [mis(k.v, "Zuerst kommt die x-Koordinate.", "Du hast x und y vertauscht.", "Lies die x-Koordinate auf der waagerechten Achse ab.", 0, undefined, "k11.xy-vertauscht")], { tolerance: 0.25 }), " | ", nn(k.v, [mis(k.w, "Die zweite Koordinate ist die Höhe.", "Du hast x und y vertauscht.", "Lies die y-Koordinate auf der senkrechten Achse ab.", 0, undefined, "k11.xy-vertauscht")], { tolerance: 0.25 }), ").")],
    `Im Bild von x = ${fmt(win.xMin)} bis x = ${fmt(win.xMax)}: Wo wechselt die Krümmung, ohne dass ein Hoch- oder Tiefpunkt vorliegt?`, `W(${fmt(k.w)} | ${fmt(k.v)}).`,
    [wl("Wendepunkt", "Hier wechselt der Graph von einer Linkskurve in eine Rechtskurve (oder umgekehrt)."), wl("Ablesen", `W(${fmt(k.w)} | ${fmt(k.v)}).`)]);
  return { context: "k0-wp", steps: [s] };
}

wendeBlocks.push(blk("wende-kruemmung-graph", (level, rng) => (level === 1 ? grafKrL1(rng) : level === 2 ? grafKrL2(rng) : grafKrL3(rng))));

// ===========================================================================
// 18. wende-kruemmung-f2

function krf2L1(rng: Rng) {
  const a = pick(rng, [1, -1, 2, -2, 3, -3]), w = randInt(rng, -3, 3);
  const d2: Poly = [-a * w, a];
  const left = coin(rng);
  const t = left ? w - randInt(rng, 1, 3) : w + randInt(rng, 1, 3);
  const v = at(d2, t);
  const area = left ? `x < ${fmt(w)}` : `x > ${fmt(w)}`;
  const s1 = { ...step(`Berechne f″(${fmt(t)}).`, [disp(`f''(x)=${polyTex(d2)}`), text(`Bereich ${area}, Testwert x = ${fmt(t)}.`), text(`f″(${fmt(t)}) = `, nn(v, [
    ...(t !== 0 && at(d2, -t) !== v ? [mis(at(d2, -t), "Achte beim Einsetzen auf das Vorzeichen des Testwerts.", "Du hast mit dem Gegenwert des Testwerts gerechnet.", "Setze genau den angegebenen Testwert ein.", 0, undefined, "k11.vz-testwert")] : []),
  ]))], `Setze x = ${fmt(t)} in f″ ein.`, `f″(${fmt(t)}) = ${fmt(v)}.`, [wl("Einsetzen", `f″(${fmt(t)}) = ${fmt(v)}.`)]), hintRetry: insertRetry(d2, t, "f″") };
  const s2 = step("Wie ist der Graph in diesem Bereich gekrümmt?", [text(`Bereich ${area}: f″(${fmt(t)}) = ${fmt(v)}.`), text("Dort ist der Graph eine ", pickGap(KRUEMMUNG, krIdx(v), FARBE_MSG, { tag: "vertauscht", code: "k11.kruemmung-vertauscht" }), ".")],
    `f″(${fmt(t)}) = ${fmt(v)}: Lenkt der Graph dort nach links oder nach rechts?`, `${KRUEMMUNG[krIdx(v)]}.`, [wl("Schluss", `f″ ${v > 0 ? "> 0: Linkskurve" : "< 0: Rechtskurve"}.`)]);
  return { context: "f2-lin", steps: [s1, s2] };
}

function krf2L2(rng: Rng) {
  const k = retry(() => { const c = famK(rng, { maxExt: 40 }); return Number.isInteger(c.xw) ? c : null; });
  const f = k.f, d2 = derive(f, 2), w = k.xw;
  const fText = M(fxTex("f", f));
  const s1 = { ...step("Bilde f″.", [text(`Gegeben: ${fText}`), text("f″(x) = ", tf(pin(d2), { mistakes: derivMistakes(f, 2), fraction: true }))], derivHint(f, "f", "zweimaligen Ableiten"), `f″(x) = ${polyText(d2)}.`, [wl("Zweimal ableiten", "Erst f′, dann f″.", `f''(x)=${polyTex(d2)}`)]), hintRetry: deriveRetry(f) };
  const s2 = { ...step("Löse f″(x) = 0.", [disp(`f''(x)=${polyTex(d2)}`), lm([w], { lead: "x =", mistakes: rootMist(f, [w], { name: "f″" }) })], `f″ hat Grad ${d2.length - 1}: Welche Stelle macht ${polyText(d2)} = 0 wahr?`, `x = ${fmt(w)}.`, [wl("Gleichung", "f″ gleich null setzen.", `${polyTex(d2)}=0`), wl("Lösen", `x = ${fmt(w)}.`)]), hintRetry: solveRetry(d2) };
  const vz = vzTable({ roots: [w], rows: [{ label: "f″(x)", poly: d2, ask: true, msg: "Setze eine Zahl aus dem Bereich in f″ ein und achte auf das Vorzeichen." }], verlauf: { label: "Krümmung", words: KRUEMMUNG, ask: true, msg: FARBE_MSG, rootText: "Wendestelle" } });
  const s3 = step("Bestimme Vorzeichen von f″ und Krümmung in jedem Bereich.", [disp(`f''(x)=${polyTex(d2)}`), text(`Stelle mit f″(x) = 0: x = ${fmt(w)}.`), vz.content], `Nimm je eine Zahl links und rechts von x = ${fmt(w)}: Welches Vorzeichen hat f″ dort?`,
    vz.heads.map((h, j) => `${h}: ${vz.signs[0][j] === 0 ? "f″ = 0" : vz.signs[0][j] > 0 ? "Linkskurve" : "Rechtskurve"}`).join("; ") + ".", vz.heads.map((h, j) => wl(h, `Testwert x = ${fmt(vz.tests[j])}: f″ ${vz.signs[0][j] > 0 ? "> 0, Linkskurve" : vz.signs[0][j] < 0 ? "< 0, Rechtskurve" : "= 0, Wendestelle"}.`)));
  return { context: "f2-k", steps: [s1, s2, s3] };
}

function krf2L3(rng: Rng) {
  const fam = pick(rng, ["w4", "b"]);
  let f: Poly;
  if (fam === "w4") { const a = pick(rng, [1, -1, 0.5, -0.5]), m = pick(rng, [1, 2]), c = randInt(rng, -4, 4); f = trim([c, 0, -6 * a * m * m, 0, a]); }
  else { const a = pick(rng, [1, -1, 2, -2]), b = randInt(rng, -4, 4), c = randInt(rng, -4, 4); f = trim([c, b, 0, 0, a]); }
  const d1 = derive(f), d2 = derive(f, 2);
  const roots = analyse(f).wendAll.filter((x) => Math.abs(at(d2, x)) < 1e-9);
  const fText = M(fxTex("f", f));
  const s1 = { ...step("Bilde f″.", [text(`Gegeben: ${fText}`), text("f″(x) = ", tf(pin(d2), { mistakes: derivMistakes(f, 2), fraction: true }))], derivHint(f, "f", "zweimaligen Ableiten"), `f″(x) = ${polyText(d2)}.`, [wl("Zweimal ableiten", "Erst f′, dann f″.", `f''(x)=${polyTex(d2)}`)]), hintRetry: deriveRetry(f) };
  void d1;
  const termsD2 = d2.filter((c) => Math.abs(c) > 1e-9).length;
  const hintD2 = termsD2 > 1 ? `Vor x² steht ${leadTxt(d2[2])}: Welchen gemeinsamen Faktor klammerst du aus?` : `Setze ${polyText(d2)} = 0: Welche Stelle erfüllt das?`;
  const s2 = { ...step("Löse f″(x) = 0.", [disp(`f''(x)=${polyTex(d2)}`), lm(roots, { lead: "x =", mistakes: rootMist(f, roots, { name: "f″" }) })], hintD2, `x = ${roots.map(fmt).join(", ")}.`, [wl("Gleichung", "f″ gleich null setzen.", `${polyTex(d2)}=0`), wl("Lösen", `x = ${roots.map(fmt).join(" und ")}.`)]), hintRetry: solveRetry(d2) };
  const wend = roots.map((x) => (Math.sign(at(d2, x - 0.25)) !== Math.sign(at(d2, x + 0.25)) ? 0 : 1));
  const vz = vzTable({ roots, rows: [{ label: "f″(x)", poly: d2, ask: true, msg: "Setze eine Zahl aus dem Bereich in f″ ein und achte auf das Vorzeichen." }],
    rootRow: { label: "Wendestelle?", options: WENDEJN, answers: wend, msg: "f″(x₀) = 0 reicht nicht: Prüfe, ob f″ links und rechts von der Stelle verschiedene Vorzeichen hat.", code: "k11.f2-null-kein-wende" } });
  const s3 = step("Entscheide für jede Stelle: Wendestelle oder nicht?", [disp(`f''(x)=${polyTex(d2)}`), text(`Stellen mit f″(x) = 0: ${roots.map((r, i) => `x${SUB[i]} = ${fmt(r)}`).join(", ")}.`), vz.content], `Setze links und rechts von x = ${fmt(roots[0])} eine Zahl in f″ ein: Wechselt das Vorzeichen?`,
    roots.map((r, i) => `x = ${fmt(r)}: ${WENDEJN[wend[i]]}`).join("; ") + ".", roots.map((r, i) => wl(`x = ${fmt(r)}`, wend[i] === 0 ? "f″ wechselt das Vorzeichen: Wendestelle." : "f″ behält das Vorzeichen: keine Wendestelle.")));
  return { context: "f2-" + fam, steps: [s1, s2, s3] };
}

wendeBlocks.push(blk("wende-kruemmung-f2", (level, rng) => (level === 1 ? krf2L1(rng) : level === 2 ? krf2L2(rng) : krf2L3(rng))));

// ===========================================================================
// 19. wende-stelle-rechnen

function wpMist(f: Poly, xs: number[]) {
  return xs.flatMap((x) => { const y = at(f, x); return x !== y ? [{ value: [y, x] as Pt, message: "Zuerst kommt die x-Koordinate.", why: "Du hast x und y vertauscht.", next: "Schreibe (x | y).", code: "k11.xy-vertauscht" }] : []; });
}

function rechL1(rng: Rng) {
  const k = retry(() => { const c = famK(rng, { ks: [3, -3], maxExt: 40 }); return Number.isInteger(c.xw) ? c : null; });
  const f = k.f, d2 = derive(f, 2), d3 = derive(f, 3), w = k.xw;
  const d1 = derive(f);
  const fText = M(fxTex("f", f));
  const s1 = { ...step("Bilde f″.", [text(`Bestimme den Wendepunkt von ${fText}.`), text("f″(x) = ", tf(pin(d2), { mistakes: derivMistakes(f, 2), fraction: true }))], derivHint(f, "f", "zweimaligen Ableiten"), `f″(x) = ${polyText(d2)}.`, [wl("Zweimal ableiten", "Erst f′, dann f″.", `f''(x)=${polyTex(d2)}`)]), hintRetry: deriveRetry(f) };
  const s2 = { ...step("Löse f″(x) = 0.", [disp(`f''(x)=${polyTex(d2)}`), lm([w], { lead: "x =", mistakes: rootMist(f, [w], { name: "f″" }) })], `Vor x steht ${fmt(d2[1])}: Welche Stelle macht ${polyText(d2)} = 0 wahr?`, `x = ${fmt(w)}.`, [wl("Gleichung", "f″ gleich null setzen.", `${polyTex(d2)}=0`), wl("Lösen", `x = ${fmt(w)}.`)]), hintRetry: solveRetry(d2) };
  const s3 = { ...step("Bilde f‴.", [disp(`f''(x)=${polyTex(d2)}`), text(`Mögliche Wendestelle: x = ${fmt(w)}.`), text("f‴(x) = ", tf(pin(d3), { mistakes: derivMistakes(f, 3), fraction: true }))], derivHint(d2, "f″"), `f‴(x) = ${polyText(d3)} ≠ 0: Wendestelle.`, [wl("Ableiten", "f″ noch einmal ableiten.", `f'''(x)=${polyTex(d3)}`), wl("Schluss", "f‴ ist überall ungleich 0, also liegt bei x = " + fmt(w) + " eine Wendestelle vor.")]), ...(d3.length === 1 ? {} : { hintRetry: deriveRetry(d2) }) };
  const yw = at(f, w);
  const s4 = { ...step("Berechne den y-Wert des Wendepunkts.", [text(`${fText}; Wendestelle x = ${fmt(w)}.`), text(`f(${fmt(w)}) = `, nn(yw, [mis(at(d1, w), "Den y-Wert berechnest du mit f, nicht mit f′.", "Du hast die Stelle in f′ eingesetzt.", "Setze in f ein.", 0, undefined, "k11.y-in-fs"), mis(at(d2, w), "Den y-Wert berechnest du mit f, nicht mit f″.", "Du hast die Stelle in f″ eingesetzt.", "Setze in f ein.", 0, undefined, "k11.y-in-fs")]))],
    `Setze x = ${fmt(w)} in f ein, nicht in f′.`, `f(${fmt(w)}) = ${fmt(yw)}: ${ptTxt("W", w, yw)}.`, [wl("Einsetzen", `f(${fmt(w)}) = ${fmt(yw)}.`), wl("Wendepunkt", `${ptTxt("W", w, yw)}.`)]), hintRetry: insertRetry(f, w, "f") };
  return { context: "kubik", steps: [s1, s2, s3, s4] };
}

function rechL2(rng: Rng) {
  const useS4 = coin(rng);
  let f: Poly, roots: number[];
  if (useS4) { const s = famS4(rng, { pairs: [[1, 3], [1, -3], [0.25, 3], [0.25, -3]] }); f = s.f; roots = [0, (2 * s.s) / 3].sort((x, y) => x - y); }
  else { const a = pick(rng, [1, -1, 0.5, -0.5]), m = pick(rng, [1, 2]), c = randInt(rng, -4, 4); f = trim([c, 0, -6 * a * m * m, 0, a]); roots = [-m, m]; }
  const d2 = derive(f, 2), d3 = derive(f, 3);
  const fText = M(fxTex("f", f));
  const s1 = { ...step("Bilde f″.", [text(`Bestimme die Wendepunkte von ${fText}.`), text("f″(x) = ", tf(pin(d2), { mistakes: derivMistakes(f, 2), fraction: true }))], derivHint(f, "f", "zweimaligen Ableiten"), `f″(x) = ${polyText(d2)}.`, [wl("Zweimal ableiten", "Erst f′, dann f″.", `f''(x)=${polyTex(d2)}`)]), hintRetry: deriveRetry(f) };
  const s2 = { ...step("Löse f″(x) = 0.", [disp(`f''(x)=${polyTex(d2)}`), lm(roots, { lead: "x =", mistakes: rootMist(f, roots, { name: "f″" }) })], `Klammere ${commonFactorText(d2)} aus: Was bleibt in der Klammer?`, `x = ${roots.map(fmt).join(", ")}.`, [wl("Gleichung", "f″ gleich null setzen.", `${polyTex(d2)}=0`), wl("Lösen", `x = ${roots.map(fmt).join(" und ")}.`)]), hintRetry: solveRetry(d2) };
  const JN = ["ja", "nein"];
  const rows: Inline[][][] = roots.map((x) => { const v = at(d3, x); return [[`x = ${fmt(x)}`], [nn(v, [mis(at(d2, x), `Du hast f″(${fmt(x)}) berechnet. Gesucht ist f‴(${fmt(x)}).`, "Du hast in f″ statt in f‴ eingesetzt.", "Setze in f‴ ein.", 0, undefined, "k11.falsche-funktion")])], [pickGap(JN, v !== 0 ? 0 : 1, "Ist f‴(x₀) ≠ 0, so ist x₀ eine Wendestelle.", { tag: "f‴ falsch gedeutet", code: "k11.f3-kriterium" })]]; });
  const s3 = step("Prüfe jede Stelle mit f‴.", [disp(`f''(x)=${polyTex(d2)}`, `f'''(x)=${polyTex(d3)}`), plainTable(["Stelle", "f‴(x)", "Wendestelle?"], rows)], `Setze ${roots.map(fmt).join(" und ")} in ${polyText(d3)} ein: Ist der Wert ungleich 0?`,
    roots.map((x) => `f‴(${fmt(x)}) = ${fmt(at(d3, x))}`).join(", ") + ": beide Wendestellen.", roots.map((x) => wl(`x = ${fmt(x)}`, `f‴(${fmt(x)}) = ${fmt(at(d3, x))} ≠ 0: Wendestelle.`)));
  const pts = roots.map((x) => [x, at(f, x)] as Pt);
  const s4 = { ...step("Gib die Wendepunkte an.", [text(`${fText}; Wendestellen: x = ${roots.map(fmt).join(", ")}.`), lmPairs(pts, { lead: "", mistakes: wpMist(f, roots) })], `Setze ${roots.map(fmt).join(" und ")} in f ein, nicht in f‴.`, pts.map((p) => ptTxt("W", p[0], p[1])).join(", ") + ".", pts.map((p) => wl(ptTxt("W", p[0], p[1]), `f(${fmt(p[0])}) = ${fmt(p[1])}.`))), hintRetry: insertRetry(f, roots[0], "f", pts.slice(1).map((p) => p[1])) };
  return { context: useS4 ? "s4" : "w4", steps: [s1, s2, s3, s4] };
}

function rechL3(rng: Rng) {
  const fam = coin(rng) ? "b" : "c";
  const a = pick(rng, [1, -1, 2, -2]), b = randInt(rng, -4, 4), c = randInt(rng, -4, 4);
  const f: Poly = fam === "b" ? trim([c, b, 0, 0, a]) : trim([c, b, 0, 0, 0, a]);
  const d1 = derive(f), d2 = derive(f, 2), d3 = derive(f, 3);
  const wend = fam === "c";
  const fText = M(fxTex("f", f));
  const s1 = { ...step("Bilde f″.", [text(`Untersuche ${fText} auf Wendestellen.`), text("f″(x) = ", tf(pin(d2), { mistakes: derivMistakes(f, 2), fraction: true }))], derivHint(f, "f", "zweimaligen Ableiten"), `f″(x) = ${polyText(d2)}.`, [wl("Zweimal ableiten", "Erst f′, dann f″.", `f''(x)=${polyTex(d2)}`)]), hintRetry: deriveRetry(f) };
  const s2 = { ...step("Löse f″(x) = 0.", [disp(`f''(x)=${polyTex(d2)}`), lm([0], { lead: "x =", mistakes: rootMist(f, [0], { name: "f″" }) })], `Setze ${polyText(d2)} = 0: Welche Stelle erfüllt das?`, "x = 0.", [wl("Gleichung", "f″ gleich null setzen.", `${polyTex(d2)}=0`), wl("Lösen", "x = 0.")]), hintRetry: solveRetry(d2) };
  const s3 = step("Berechne f‴(0).", [disp(`f''(x)=${polyTex(d2)}`, `f'''(x)=${polyTex(d3)}`), text("f‴(0) = ", nn(0, [mis(d3[d3.length - 1], "Setze x = 0 in f‴ ein: Jeder Summand mit x wird 0.", "Das ist der Koeffizient aus f‴, nicht der Wert f‴(0).", "Ersetze x durch 0 und rechne.", 0, undefined, "k11.einsetzen")]))], `Setze x = 0 in ${polyText(d3)} ein.`, "f‴(0) = 0.", [wl("Einsetzen", "f‴(0) = 0: Das Kriterium f‴ ≠ 0 liefert hier keine Aussage.")]);
  const v1 = at(d2, -1), v2 = at(d2, 1);
  const s4 = { ...step("Berechne f″ links und rechts von 0.", [disp(`f''(x)=${polyTex(d2)}`), text("f″(−1) = ", nn(v1, [mis(v2, "Achte beim Einsetzen auf das Vorzeichen: (−1)² = 1, aber (−1)³ = −1.", "Du hast mit +1 statt mit −1 gerechnet.", "Setze −1 in Klammern ein.", 0, undefined, "k11.vz-testwert")]), "   f″(1) = ", nn(v2, [mis(v1, "Setze genau x = 1 ein.", "Du hast −1 statt 1 eingesetzt.", "Setze x = 1 in f″ ein.", 0, undefined, "k11.vz-testwert")]))],
    "Setze x = −1 und x = 1 in f″ ein: Welche Werte erhältst du?", `f″(−1) = ${fmt(v1)}, f″(1) = ${fmt(v2)}.`, [wl("Einsetzen", `f″(−1) = ${fmt(v1)}, f″(1) = ${fmt(v2)}.`)]), hintRetry: `Setze −1 zuerst in das Glied mit der höchsten Potenz ein: (−1)${sup(leadTerm(d2).e)} = ${fmt(Math.pow(-1, leadTerm(d2).e))}. Nimm danach den Faktor davor dazu.` };
  const W2 = ["eine Wendestelle", "keine Wendestelle"];
  const s6 = step("Entscheide über x = 0.", [text(`f″(−1) = ${fmt(v1)}, f″(1) = ${fmt(v2)}.`), text("Bei x = 0 ist ", pickGap(W2, wend ? 0 : 1, wend ? "f‴(0) = 0 sagt nichts. Prüfe den Vorzeichenwechsel von f″: Hier wechselt er." : "f‴(0) = 0 sagt nichts. Prüfe den Vorzeichenwechsel von f″: Hier bleibt das Vorzeichen gleich.", { tag: "f‴ = 0 missdeutet", code: "k11.f3-null-kein-wende" }), ".")],
    `f″(−1) = ${fmt(v1)} und f″(1) = ${fmt(v2)}: Wechselt das Vorzeichen bei 0?`, `${W2[wend ? 0 : 1]}.`, [wl("Vorzeichen von f″", `f″(−1) = ${fmt(v1)}, f″(1) = ${fmt(v2)}.`), wl("Schluss", wend ? "Das Vorzeichen wechselt: Wendestelle." : "Das Vorzeichen bleibt gleich: keine Wendestelle.")]);
  void d1;
  return { context: "f3null-" + fam, steps: [s1, s2, s3, s4, s6] };
}

wendeBlocks.push(blk("wende-stelle-rechnen", (level, rng) => (level === 1 ? rechL1(rng) : level === 2 ? rechL2(rng) : rechL3(rng))));

// ===========================================================================
// 20. wende-tangente

const tangTerm = (m: number, b: number) => polyTerm([b, m]);
const polyTerm = (p: Poly) => pin(p);

function tangMistakes(m: number, b: number, w: number, yw: number): NonNullable<Parameters<typeof tf>[1]>["mistakes"] {
  return [
    { term: pin(trim([yw - m * w, 0])), message: "Eine Gerade braucht ihre Steigung: y = m·x + b.", tag: "Steigung fehlt", code: "k11.gerade-steigung" },
    { term: pin(trim([yw + m * w, m])), message: "Setze W in y = m·x + b ein und löse nach b auf: b = y − m·x.", tag: "b mit falschem Vorzeichen", code: "k11.gerade-b" },
    { term: pin(trim([b, yw])), message: "Die Steigung ist f′(x_W), nicht der y-Wert.", tag: "Steigung = y-Wert", code: "k11.gerade-steigung" },
  ];
}

function tangL1(rng: Rng) {
  const k = retry(() => { const c = famK(rng, { ks: [3, -3], maxExt: 25 }); return Number.isInteger(c.xw) ? c : null; });
  const f = k.f, w = k.xw, d1 = derive(f), m = at(d1, w), yw = at(f, w), b = yw - m * w;
  const fText = M(fxTex("f", f));
  const head = [text(`Gegeben: ${fText}, Wendepunkt ${ptTxt("W", w, yw)}.`)];
  const s1 = { ...step("Berechne die Steigung der Wendetangente.", [...head, disp(`f'(x)=${polyTex(d1)}`), text(`m = f′(${fmt(w)}) = `, nn(m, [
    mis(yw, "Die Steigung gibt f′ an, nicht f.", "Du hast die Stelle in f statt in f′ eingesetzt.", "Setze x_W in f′ ein.", 0, undefined, "k11.y-in-fs"),
    ...(w !== 0 && at(d1, -w) !== m ? [mis(at(d1, -w), "Achte beim Einsetzen auf das Vorzeichen.", "Du hast mit dem Gegenwert der Stelle gerechnet.", "Setze genau die Wendestelle ein.", 0, undefined, "k11.vz-testwert")] : []),
  ]))], `Setze x = ${fmt(w)} in f′ ein: Welche Steigung m ergibt sich?`, `m = ${fmt(m)}.`, [wl("Steigung", `f′(${fmt(w)}) = ${fmt(m)}.`)]), hintRetry: insertRetry(d1, w, "f′") };
  const s2 = { ...step("Berechne den y-Achsenabschnitt b.", [...head, text(`Steigung m = ${fmt(m)}. Die Tangente y = ${fmt(m)}·x + b geht durch W.`), text("b = ", nn(b, [mis(yw + m * w, "Stelle y = m·x + b nach b um: b = y − m·x.", "Du hast das Vorzeichen bei m·x vertauscht.", "b = y − m·x.", 0, undefined, "k11.gerade-b"), mis(yw, "Das ist der y-Wert von W, nicht der Achsenabschnitt.", "Der y-Achsenabschnitt gehört zu x = 0.", "Setze W in y = m·x + b ein.", 0, undefined, "k11.gerade-b")]))], `Setze y = ${fmt(yw)} und x = ${fmt(w)} in y = m·x + b ein.`, `b = ${fmt(b)}.`, [wl("Einsetzen", `${fmt(yw)} = ${par(m)} · ${par(w)} + b`), wl("Auflösen", `b = ${fmt(b)}.`)]), ...(w === 0 ? {} : { hintRetry: `Setze den Wendepunkt ein: ${fmt(yw)} = ${par(m)} · ${par(w)} + b. Löse dann nach b auf.` }) };
  const s3 = step("Gib die Gleichung der Wendetangente an.", [...head, text(`m = ${fmt(m)}, b = ${fmt(b)}.`), text("y = ", tf(tangTerm(m, b), { mistakes: tangMistakes(m, b, w, yw), fraction: true }))], `m = ${fmt(m)} und b = ${fmt(b)} sind bekannt: Wie lautet die Gleichung der Wendetangente?`, `y = ${polyText([b, m])}.`, [wl("Gleichung", `y = ${polyText([b, m])}.`, `y=${polyTex([b, m])}`)]);
  return { context: "t1", steps: [s1, s2, s3] };
}

function tangL2(rng: Rng) {
  const k = retry(() => { const c = famK(rng, { ks: [3, -3, 6, -6], maxExt: 40 }); return Number.isInteger(c.xw) ? c : null; });
  const f = k.f, w = k.xw, d1 = derive(f), d2 = derive(f, 2), m = at(d1, w), yw = at(f, w), b = yw - m * w;
  const fText = M(fxTex("f", f));
  const steps: Step[] = [];
  steps.push({ ...step("Bilde f′.", [text(`Bestimme die Gleichung der Wendetangente von ${fText}.`), text("f′(x) = ", tf(pin(d1), { mistakes: derivMistakes(f, 1), fraction: true }))], derivHint(f), `f′(x) = ${polyText(d1)}.`, [wl("Ableiten", "Exponent als Faktor nach vorn.", `f'(x)=${polyTex(d1)}`)]), hintRetry: deriveRetry(f) });
  steps.push({ ...step("Bilde f″.", [disp(`f'(x)=${polyTex(d1)}`), text("f″(x) = ", tf(pin(d2), { mistakes: derivMistakes(f, 2), fraction: true }))], derivHint(d1, "f′"), `f″(x) = ${polyText(d2)}.`, [wl("Ableiten", "f′ noch einmal ableiten.", `f''(x)=${polyTex(d2)}`)]), hintRetry: deriveRetry(d1) });
  steps.push({ ...step("Bestimme die Wendestelle.", [disp(`f''(x)=${polyTex(d2)}`), lm([w], { lead: "x =", mistakes: rootMist(f, [w], { name: "f″" }) })], `Vor x steht ${fmt(d2[1])}: Welche Stelle macht ${polyText(d2)} = 0 wahr?`, `x = ${fmt(w)}.`, [wl("Gleichung", "f″ gleich null setzen.", `${polyTex(d2)}=0`), wl("Lösen", `x = ${fmt(w)}.`)]), hintRetry: solveRetry(d2) });
  steps.push({ ...step("Berechne den y-Wert von W.", [text(`${fText}; Wendestelle x = ${fmt(w)}.`), text(`f(${fmt(w)}) = `, nn(yw, [mis(at(d1, w), "Den y-Wert berechnest du mit f, nicht mit f′.", "Du hast die Stelle in f′ eingesetzt.", "Setze in f ein.", 0, undefined, "k11.y-in-fs")]))], `Setze x = ${fmt(w)} in f ein.`, `f(${fmt(w)}) = ${fmt(yw)}.`, [wl("Einsetzen", `f(${fmt(w)}) = ${fmt(yw)}.`)]), hintRetry: insertRetry(f, w, "f") });
  steps.push({ ...step("Berechne die Steigung der Wendetangente.", [disp(`f'(x)=${polyTex(d1)}`), text(`Wendepunkt ${ptTxt("W", w, yw)}.`), text(`m = f′(${fmt(w)}) = `, nn(m, [mis(yw, "Die Steigung gibt f′ an, nicht f.", "Du hast die Stelle in f statt in f′ eingesetzt.", "Setze x_W in f′ ein.", 0, undefined, "k11.y-in-fs")]))], `Setze x = ${fmt(w)} in f′ ein: Welche Steigung m ergibt sich?`, `m = ${fmt(m)}.`, [wl("Steigung", `f′(${fmt(w)}) = ${fmt(m)}.`)]), hintRetry: insertRetry(d1, w, "f′") });
  steps.push({ ...step("Gib die Gleichung der Wendetangente an.", [text(`Wendepunkt ${ptTxt("W", w, yw)}, Steigung m = ${fmt(m)}.`), text("y = ", tf(tangTerm(m, b), { mistakes: tangMistakes(m, b, w, yw), fraction: true }))], `Setze y = ${fmt(yw)} und x = ${fmt(w)} in y = m·x + b ein: Was ist b?`, `y = ${polyText([b, m])}.`, [wl("b bestimmen", `${fmt(yw)} = ${par(m)} · ${par(w)} + b, also b = ${fmt(b)}.`), wl("Gleichung", `y = ${polyText([b, m])}.`, `y=${polyTex([b, m])}`)]), ...(w === 0 ? {} : { hintRetry: `Setze den Wendepunkt ein: ${fmt(yw)} = ${par(m)} · ${par(w)} + b. Löse dann nach b auf.` }) });
  return { context: "t2", steps };
}

function tangL3(rng: Rng) {
  const a = pick(rng, [1, -1]);
  const m = pick(rng, [0, 1, 2]) * a;
  const w = randInt(rng, -2, 2), v = randInt(rng, -2, 2);
  const f = add(add(scale(fromRoots([w, w, w]), a), scale([-w, 1], m)), [v]);
  const b = v - m * w;
  const win = { xMin: -5, xMax: 5, yMin: -8, yMax: 8, xStep: 1, yStep: 1, yLabelEvery: 2 };
  const g = graphCoord([{ p: f, label: "f" }], win, { points: [{ at: [w, v] as Pt, label: "W" }] });
  const s1 = step("Berechne die Steigung der Wendetangente.", [text(`Gegeben: ${M(fxTex("f", f))}. Der Graph hat den Wendepunkt ${ptTxt("W", w, v)}.`), g, text("m = ", nn(m, [
    mis(v, "Die Steigung gibt f′ an, nicht f.", "Du hast die Stelle in f statt in f′ eingesetzt.", "Setze x_W in f′ ein.", 0, undefined, "k11.y-in-fs"),
  ]))], `Setze x = ${fmt(w)} in f′ ein: Welche Steigung m ergibt sich?`, `m = ${fmt(m)}.`, [wl("Ableiten", "f′ bilden.", `f'(x)=${polyTex(derive(f))}`), wl("Steigung", `f′(${fmt(w)}) = ${fmt(m)}.`)]);
  const curve: CurveGap = { gap: "curve", kind: "line", label: "t", answer: { m, b } };
  const s2 = step("Zeichne die Wendetangente ein.", [text(`Die Wendetangente hat die Steigung m = ${fmt(m)} und geht durch ${ptTxt("W", w, v)}.`), { ...g, draw: [curve] }], `Von W bei x = ${fmt(w)} ein Schritt nach rechts: Wie weit geht die Tangente dann nach oben oder unten?`, `Gerade durch ${ptTxt("W", w, v)} mit Steigung ${fmt(m)}: y = ${polyText([b, m])}.`,
    [wl("Zweiter Punkt", `Von W ein Schritt nach rechts, ${fmt(m)} Schritte ${m >= 0 ? "nach oben" : "nach unten"}: (${fmt(w + 1)} | ${fmt(v + m)}).`), wl("Gerade", "Zeichne die Gerade durch beide Punkte.")]);
  return { context: m === 0 ? "t3-sattel" : "t3", steps: [s1, s2] };
}

wendeBlocks.push(blk("wende-tangente", (level, rng) => (level === 1 ? tangL1(rng) : level === 2 ? tangL2(rng) : tangL3(rng))));

// ===========================================================================
// 21. wende-f-f1-f2-zuordnen

const CWIN = { xMin: -4, xMax: 4, yMin: -6, yMax: 6 };
const card6 = (p: Poly): Content => card([{ fn: polyFn(p) }], {}, CWIN);

function zuordnenL1(rng: Rng) {
  const w = randInt(rng, -1, 1), k = pick(rng, [1, -1, 3, -3, 1.5, -1.5]), d = randInt(rng, -1, 1);
  const f = add(add(scale(fromRoots([w, w, w]), k / 3), scale([-w, 1], -k)), [d]);
  const d1 = derive(f), d2 = derive(f, 2);
  const items = [f, d1, d2];
  const order = shuffle(rng, [0, 1, 2]);
  const right = order.map((_, i) => "ABC"[i]);
  const rightCards = order.map((i) => card6(items[i]));
  const answer = [0, 1, 2].map((l) => order.indexOf(l));
  const mistakes = [
    { left: 0, right: answer[1], message: "f′ ist die Steigung von f: Wo f seinen Hochpunkt hat, hat f′ eine Nullstelle." },
    { left: 1, right: answer[0], message: "f′ ist die Steigung von f: Wo f seinen Hochpunkt hat, hat f′ eine Nullstelle. Der Graph von f hat hier einen Hoch- und einen Tiefpunkt." },
    { left: 1, right: answer[2], message: "f″ ist die Steigung von f′: Bei f′ = Extrempunkt hat f″ eine Nullstelle." },
    { left: 2, right: answer[1], message: "f″ ist die Steigung von f′: Bei f′ = Extrempunkt hat f″ eine Nullstelle." },
    { left: 0, right: answer[2], message: "Die Gerade ist die einfachste Kurve: f″ ist die Ableitung der Ableitung. f hat hier den höchsten Grad." },
    { left: 2, right: answer[0], message: "Die Gerade ist die einfachste Kurve: f″ ist die Ableitung der Ableitung. f hat hier den höchsten Grad." },
  ];
  const s = step("Ordne die Graphen den Funktionen f, f′ und f″ zu.", [{ t: "match", left: ["f", "f′", "f″"], right, answer, rightCards, mistakes }],
    "Vergleiche die Grade 3, 2 und 1: Welcher Graph ist Gerade, Parabel oder Kubik?",
    `f: ${right[answer[0]]}, f′: ${right[answer[1]]}, f″: ${right[answer[2]]}.`,
    [wl("Grad", "f ist kubisch, f′ quadratisch (Parabel), f″ linear (Gerade)."), wl("Zuordnung", `f: ${right[answer[0]]}, f′: ${right[answer[1]]}, f″: ${right[answer[2]]}.`)]);
  return { context: "f3", steps: [s] };
}

function zuordnenL2(rng: Rng) {
  const a = pick(rng, [0.25, 0.5, -0.25, -0.5]), m = pick(rng, [1, 2]);
  if (Math.abs(a) * m ** 4 > 6 || 4 * Math.abs(a) * m * m > 6) return zuordnenL2(rng);
  const f: Poly = trim([0, 0, -2 * a * m * m, 0, a]);
  const d1 = derive(f), d2 = derive(f, 2);
  const extra = scale(d1, -1); // gespiegelter Verlauf von f′
  const items = [f, d1, d2, extra];
  const order = shuffle(rng, [0, 1, 2, 3]);
  const right = order.map((_, i) => "ABCD"[i]);
  const rightCards = order.map((i) => card6(items[i]));
  const answer = [0, 1, 2].map((l) => order.indexOf(l));
  const ex = order.indexOf(3);
  const mistakes = [
    { left: 0, right: answer[1], message: "f′ ist die Steigung von f: Wo f einen Extrempunkt hat, hat f′ eine Nullstelle." },
    { left: 1, right: answer[0], message: "f′ ist die Steigung von f: Wo f einen Extrempunkt hat, hat f′ eine Nullstelle." },
    { left: 1, right: ex, message: "Prüfe, wo f steigt: Dort muss f′ positiv sein. Hier ist das Vorzeichen vertauscht." },
    { left: 0, right: answer[2], message: "f hat den höchsten Grad: Grad 4. Die Parabel ist f″." },
    { left: 2, right: answer[0], message: "f hat den höchsten Grad: Grad 4. Die Parabel ist f″." },
    { left: 2, right: ex, message: "f″ ist die Steigung von f′: Schau, wo f′ steigt und fällt." },
  ];
  const s = step("Ordne die Graphen f, f′ und f″ zu. Ein Graph bleibt übrig.", [{ t: "match", left: ["f", "f′", "f″"], right, answer, rightCards, mistakes }],
    "Prüfe die Grade 4, 3 und 2 und die Steigungen: Welcher Graph passt zu f, welcher zu f′, welcher zu f″?",
    `f: ${right[answer[0]]}, f′: ${right[answer[1]]}, f″: ${right[answer[2]]}.`,
    [wl("Grad", "f: Grad 4, f′: Grad 3, f″: Grad 2 (Parabel)."), wl("Zuordnung", `f: ${right[answer[0]]}, f′: ${right[answer[1]]}, f″: ${right[answer[2]]}; der gespiegelte Graph gehört zu keiner.`)]);
  return { context: "f4", steps: [s] };
}

function zuordnenL3(rng: Rng) {
  const p = randInt(rng, -2, 0), q = p + randInt(rng, 2, 3);
  const k = coin(rng) ? 1 : -1;
  const d1 = fromRoots([p, q], k);
  const d = randInt(rng, -1, 1);
  const f = add([0, p * q * k, -(k * (p + q)) / 2, k / 3], [d]);
  const d2 = derive(f, 2);
  const asF = coin(rng);
  const shiftF = add([0, (p + 1) * (q + 1) * k, -(k * (p + q + 2)) / 2, k / 3], [d]);
  const cands = asF
    ? [f, scale(f, -1), d1, shiftF]
    : [d2, scale(d2, -1), d1, add(scale(d2, 1), [2])];
  const correct = 0;
  const order = shuffle(rng, [0, 1, 2, 3]);
  const options = order.map((_, i) => "ABCD"[i]);
  const cards = order.map((i) => card6(cands[i]));
  const ai = order.indexOf(correct);
  const mistakeMsg: Record<number, string> = {};
  if (asF) {
    mistakeMsg[order.indexOf(1)] = "Hier ist der Verlauf gespiegelt: Wo f′ positiv ist, muss f steigen.";
    mistakeMsg[order.indexOf(2)] = "Das ist der Graph von f′ selbst, nicht von f.";
    mistakeMsg[order.indexOf(3)] = "Die Extremstellen von f müssen bei den Nullstellen von f′ liegen.";
  } else {
    mistakeMsg[order.indexOf(1)] = "Hier ist der Verlauf gespiegelt: Wo f′ steigt, muss f″ positiv sein.";
    mistakeMsg[order.indexOf(2)] = "Das ist der Graph von f′ selbst, nicht von f″.";
    mistakeMsg[order.indexOf(3)] = "f″ hat bei den Extremstellen von f′ eine Nullstelle.";
  }
  const mistakes = Object.entries(mistakeMsg).map(([o, message]) => ({ option: Number(o), message }));
  const g = graphCoord([{ p: d1, label: "f′" }], { xMin: -4, xMax: 4, yMin: -6, yMax: 6, xStep: 1, yStep: 1, yLabelEvery: 2 });
  const name = asF ? "f" : "f″";
  const s = step(`Welcher Graph gehört zu ${name}?`, [text("Gegeben ist der Graph von f′."), g, { t: "choice", options, answer: [ai], cards, mistakes }],
    asF ? "An den 2 Nullstellen von f′ muss f Extrempunkte haben: Welcher Graph zeigt das?" : "f′ hat 1 Extrempunkt: Dort muss f″ eine Nullstelle haben. Welcher Graph zeigt das?",
    `Graph ${options[ai]}.`,
    asF ? [wl("Nullstellen von f′", `f′ hat Nullstellen bei x = ${fmt(p)} und x = ${fmt(q)}: Dort hat f Extrempunkte.`), wl("Verlauf", `f′ ist ${k > 0 ? "zuerst positiv: f steigt, dann fällt f, dann steigt f" : "zuerst negativ: f fällt, dann steigt f, dann fällt f"}.`)]
      : [wl("Extremstelle von f′", `f′ hat bei x = ${fmt((p + q) / 2)} einen Extrempunkt: Dort hat f″ eine Nullstelle.`), wl("Verlauf", `Wo f′ ${k > 0 ? "fällt (zwischen den Nullstellen), ist f″ negativ" : "steigt (zwischen den Nullstellen), ist f″ positiv"}.`)]);
  return { context: asF ? "f-aus-f1" : "f2-aus-f1", steps: [s] };
}

wendeBlocks.push(blk("wende-f-f1-f2-zuordnen", (level, rng) => (level === 1 ? zuordnenL1(rng) : level === 2 ? zuordnenL2(rng) : zuordnenL3(rng))));
