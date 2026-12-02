// Jahrgang 12/13 · Kapitel 4.3 (Agent B), Teil 2: datenreg-quadratisch, datenreg-exponentiell.
// Alle Regressionswerte wie GeoGebra (quadratisch: Normalgleichungen, exponentiell: ln-linearisiert, wie Klasse 10).
// Koeffizienten werden einzeln geprüft (roundSlack 1, paste/role); Folgewerte mit Toleranz, die die Rundung der Koeffizienten deckt.

import { keyless } from "@schule/luecken/src/content/helpers";
import { throwPath } from "@schule/luecken/src/content/sketchkit";
import type { BlockDef, Content, Inline, Rng, SketchItem } from "../types";
import { blk, byLevel, cl, coin, mk, pick, randInt, retry, step, text, wl, type Draft, type Opt } from "./util-k12-k2c";
import { anyNear, bothGap, bothOf, dataTable, expFit, expFitNL, fixed, ftx, noisy, numR, quadFit, rd } from "./util-k12-k4b";
import { choiceOf } from "./util-k12-k4b-sc";
const expFit2 = (xs: readonly number[], ys: readonly number[]) => ({ ...expFit(xs, ys), nl: expFitNL(xs, ys) });

export const reg2Blocks: BlockDef[] = [];
const W = (title: string, t: string, math?: string) => wl(title, t, math);
const U = (u: string) => u.replace(/%/g, "\\%");
const sgn = (v: number) => (v < 0 ? "-" : "+");

// ===========================================================================
// datenreg-quadratisch

const polyF = (fn: string, v: string, q: { a: number; b: number; c: number }, ua: string, ub: string, uc: string, d: [number, number, number]) =>
  `${fn}(${v})\\approx ${ftx(q.a, d[0])}\\,${ua}\\cdot ${v}^{2}${sgn(q.b)}${ftx(Math.abs(q.b), d[1])}\\,${ub}\\cdot ${v}${sgn(q.c)}${ftx(Math.abs(q.c), d[2])}\\,${uc}`;
const quadSlots = (fn: string, v: string, q: { a: number; b: number; c: number }, da: number, mistA: ReturnType<typeof mk>[] = []): Content => ({
  t: "math", tex: `${fn}(${v}) = \\slot{0}\\cdot ${v}^{2} + \\slot{1}\\cdot ${v} + \\slot{2}`,
  slots: [numR(q.a, da, { roundSlack: 1, paste: true, role: "a", mistakes: mistA }), numR(q.b, 2, { roundSlack: 1, paste: true, role: "b" }), numR(q.c, 2, { roundSlack: 1, paste: true, role: "c" })],
});
const rq = (q: { a: number; b: number; c: number }, da: number) => ({ a: rd(q.a, da), b: rd(q.b, 2), c: rd(q.c, 2) });
const evalQ = (q: { a: number; b: number; c: number }, x: number) => q.a * x * x + q.b * x + q.c;

function quadL1(rng: Rng): Draft {
  const d = retry(() => {
    const g = pick(rng, [9.6, 9.8, 9.81, 10]);
    const xs = [0.5, 1, 1.5, 2, 2.5];
    const ys = xs.map((t) => rd(0.5 * g * t * t + (rng() * 2 - 1) * 0.3, 1));
    const fit = quadFit(xs, ys);
    return anyNear([fit.a, fit.b, fit.c], [2, 2, 2]) || nearHalf1(2 * fit.a) ? null : { xs, ys, fit };
  });
  const { xs, ys, fit } = d;
  const r = rq(fit, 2);
  const g = 2 * fit.a;
  return {
    context: "quad: fall",
    intro: [text("Ein Stein fällt aus der Ruhe. Gemessen wurde die Fallstrecke h in m nach t s."), dataTable("t", "h", xs, ys, true)],
    steps: [
      { ...step("Bestimme die Regressionsparabel h(t) = at² + bt + c und trage a, b und c ein (auf Hundertstel gerundet).", [quadSlots("h", "t", fit, 2)], `Trage die Punkte ab (${fixed(xs[0], 1)} | ${fixed(ys[0], 1)}) ein und wähle Regression → Typ „Polynom“ mit Grad 2.`,
        `h(t) ≈ ${fixed(r.a, 2)}·t² + ${fixed(r.b, 2)}·t + ${fixed(r.c, 2)}`,
        [W("Eingeben", "Die Wertepaare (t | h) als Punkte in GeoGebra eintragen und markieren."), W("Regression", "⋯ → Regression → Typ „Polynom“, Grad 2.", polyF("h", "t", fit, "\\tfrac{\\text{m}}{\\text{s}^{2}}", "\\tfrac{\\text{m}}{\\text{s}}", "\\text{m}", [2, 2, 2]))]),
        hintRetry: `Die Messwerte steigen immer schneller, die Parabel ist nach oben geöffnet. Prüfe deine Gleichung an den Punkten bei t = ${fixed(xs[2], 1)} und t = ${fixed(xs[4], 1)}.` },
      { ...step("Vergleiche mit h = ½ · g · t²: Berechne die Fallbeschleunigung g (auf Zehntel gerundet).", [text("g = ", numR(g, 1, { roundSlack: 1, unit: "m/s²", mistakes: [mk(rd(fit.a, 1), "Die Formel h = ½ · g · t² hat den Faktor ½: g ist das Doppelte von a.", "Du hast a als g genommen.", "regression.faktor")] }))],
        `Nach $t = ${fixed(xs[0], 1)}$ sind es ${fixed(ys[0], 1)} m. Welcher Faktor steht in deiner Regression vor $t^{2}$, und wie hängt er mit ½·g zusammen?`, `g = 2a ≈ ${fixed(g, 1)} m/s²`,
        [W("Koeffizienten vergleichen", "Vor t² steht a = ½ · g.", `a=\\frac{g}{2}\\Rightarrow g=2a=2\\cdot ${ftx(r.a, 2)}\\,\\tfrac{\\text{m}}{\\text{s}^{2}}\\approx ${ftx(g, 1)}\\,\\tfrac{\\text{m}}{\\text{s}^{2}}`)]),
        hintRetry: `Vor $t^{2}$ steht a = ½ · g, bei dir a = ${fixed(r.a, 2)}. Stelle die Gleichung nach g um.` },
    ],
  };
}
const nearHalf1 = (v: number) => { const s = v * 10; return Math.abs(s - Math.floor(s) - 0.5) < 0.1; };

function quadL2(rng: Rng): Draft {
  const d = retry(() => {
    const a = pick(rng, [0.0075, 0.008, 0.0085, 0.009, 0.0095, 0.01, 0.0105, 0.011, 0.0115]), b = pick(rng, [0, 0.05, 0.1, 0.15, 0.2, 0.25]);
    const xs = [30, 50, 70, 90, 110];
    const ys = xs.map((v) => rd(a * v * v + b * v + (rng() * 2 - 1) * 0.8, 1));
    const fit = quadFit(xs, ys);
    if (anyNear([fit.a, fit.b, fit.c], [4, 2, 2])) return null;
    const vq = pick(rng, [100, 120, 130]);
    const exact = evalQ(fit, vq), viaRound = evalQ(rq(fit, 4), vq);
    const rule = (vq / 10) ** 2;
    const rel = (Math.abs(exact - rule) / rule) * 100;
    if (Math.abs(rel - 5) < 1.5 || Math.abs(rel - 15) < 1.5) return null;
    return { xs, ys, fit, vq, exact, viaRound, rule, rel };
  });
  const { xs, ys, fit, vq, exact, viaRound, rule, rel } = d;
  const r = rq(fit, 4);
  const cls = rel < 5 ? 0 : rel < 15 ? 1 : 2;
  const OPTS = ["um weniger als 5 %", "um 5 % bis 15 %", "um mehr als 15 %"];
  const tol = Math.abs(exact - viaRound) + 0.6;
  return {
    context: "quad: bremsweg",
    intro: [text("Bei Bremsversuchen wurde der Bremsweg s in m bei der Geschwindigkeit v in km/h gemessen."), dataTable("v", "s", xs, ys, true)],
    steps: [
      { ...step("Bestimme die Regressionsparabel s(v) = av² + bv + c. Runde a auf vier, b und c auf zwei Nachkommastellen.", [quadSlots("s", "v", fit, 4)], `Trage die Punkte ab (${fixed(xs[0], 0)} | ${fixed(ys[0], 1)}) ein und wähle Regression → Typ „Polynom“ mit Grad 2; stelle vorher vier Nachkommastellen ein.`,
        `s(v) ≈ ${fixed(r.a, 4)}·v² + ${fixed(r.b, 2)}·v + ${fixed(r.c, 2)}`,
        [W("Eingeben", "Die Wertepaare (v | s) als Punkte in GeoGebra eintragen und markieren."), W("Regression", "⋯ → Regression → Typ „Polynom“, Grad 2.", polyF("s", "v", fit, "\\tfrac{\\text{m}}{(\\text{km/h})^{2}}", "\\tfrac{\\text{m}}{\\text{km/h}}", "\\text{m}", [4, 2, 2]))]),
        hintRetry: `a liegt bei wenigen Tausendsteln, weil s mit v² wächst. Prüfe deine Gleichung bei v = ${fixed(xs[1], 0)} und v = ${fixed(xs[3], 0)}.` },
      { ...step(`Welchen Bremsweg sagt deine Gleichung für ${vq} km/h voraus? Runde auf ganze Meter.`, [text(`s(${vq}) ≈ `, { gap: "number", answer: cl(exact, 4), tolerance: tol, decimal: true, unit: "m", mistakes: Math.abs(r.a * vq * vq - exact) <= tol * 1.3 ? [] : [mk(rd(r.a * vq * vq, 0), "Das ist nur der Anteil a · v². Dazu kommen noch b · v und c.", "Du hast nur einen Summanden gerechnet.", "regression.teil")] })],
        `Setze v = ${vq} in deine Gleichung ein und rechne alle drei Glieder aus.`, `s(${vq}) ≈ ${fixed(exact, 0)} m`,
        [W("Einsetzen", "v in die Gleichung einsetzen.", `s(${vq}\\,\\tfrac{\\text{km}}{\\text{h}})=${ftx(r.a, 4)}\\,\\tfrac{\\text{m}}{(\\text{km/h})^{2}}\\cdot (${vq}\\,\\tfrac{\\text{km}}{\\text{h}})^{2}${sgn(r.b)}${ftx(Math.abs(r.b), 2)}\\,\\tfrac{\\text{m}}{\\text{km/h}}\\cdot ${vq}\\,\\tfrac{\\text{km}}{\\text{h}}${sgn(r.c)}${ftx(Math.abs(r.c), 2)}\\,\\text{m}\\approx ${ftx(exact, 0)}\\,\\text{m}`)]),
        hintRetry: `Bei v = ${vq} ist $v^{2} = ${vq * vq}$, rechne zuerst ${fixed(r.a, 4)} · ${vq * vq}. Welche Glieder kommen noch dazu?` },
      step(`Die Faustregel s = (v : 10)² liefert bei ${vq} km/h ${fixed(rule, 0)} m. Um wie viel weicht deine Gleichung davon ab?`, [{
        ...choiceOf(rng, OPTS[cls], OPTS.filter((_, i) => i !== cls).map((t): Opt => ({ text: t, message: "Rechne die Abweichung in Prozent der Faustregel-Werts aus.", why: "Die Abweichung ist anders groß.", next: "Bilde den Unterschied und teile durch den Faustregelwert.", short: "Abweichung in Prozent nachrechnen." })), 2),
      }], `Vergleiche deinen Wert mit den ${fixed(rule, 0)} m der Faustregel: Bilde die Differenz und teile durch ${fixed(rule, 0)}.`, OPTS[cls],
        [W("Abweichung", "Unterschied durch den Wert der Faustregel.", `\\frac{\\left|${ftx(exact, 0)}\\,\\text{m}-${ftx(rule, 0)}\\,\\text{m}\\right|}{${ftx(rule, 0)}\\,\\text{m}}\\approx ${ftx(rel / 100, 2)}=${ftx(rel, 0)}\\,\\%`)]),
    ],
  };
}

/** Wurfbahn h(t) (keyless): Abwurf und Aufprall markiert, Achsen t und h ohne Zahlen; der Scheitel bleibt unmarkiert (Schritt 2 fragt danach) */
function wurfBild(h0: number, tS: number, hM: number): Content {
  // t und h haben verschiedene Einheiten: t-Richtung so gestreckt, dass die Bahn etwa 1,8-mal so breit wie hoch ist
  const land = tS + Math.sqrt(hM / ((hM - h0) / tS ** 2)), k = (1.8 * hM) / land;
  const sk = throwPath({ size: { start: h0, apex: [tS * k, hM] }, axes: ["t", "h"], start: true, landing: true });
  // t-Achse etwas länger, der schraffierte Boden endet vor ihrer Pfeilspitze (Spitze nicht in der Schraffur, Abstand zum Aufprall)
  const ax = sk.items.find((it) => it.k === "axes");
  if (!ax || ax.k !== "axes") return keyless(sk);
  const end = (ax.at?.[0] ?? 0) + (ax.x ?? 0) + 0.4;
  const items = sk.items.map((it): SketchItem => (it === ax ? { ...ax, x: (ax.x ?? 0) + 0.4 } : it.k === "ground" ? { ...it, to: [end - 0.55, it.to[1]] } : it));
  return keyless({ ...sk, width: Math.max(sk.width, end + 0.4), items });
}
function quadL3(rng: Rng): Draft {
  const d = retry(() => {
    const h0 = pick(rng, [1.2, 1.5, 1.8, 2]), v = pick(rng, [8, 9, 10]);
    const xs = [0, 0.4, 0.8, 1.2, 1.6];
    const ys = xs.map((t) => rd(h0 + v * t - 4.905 * t * t + (rng() * 2 - 1) * 0.12, 1));
    if (Math.min(...ys) < 0.5) return null;
    const fit = quadFit(xs, ys);
    if (fit.a >= 0 || anyNear([fit.a, fit.b, fit.c], [2, 2, 2])) return null;
    const rf = rq(fit, 2);
    const vals = (q: { a: number; b: number; c: number }) => { const tS = -q.b / (2 * q.a); const disc = q.b * q.b - 4 * q.a * q.c; const tP = (-q.b - Math.sqrt(disc)) / (2 * q.a); const tN = (-q.b + Math.sqrt(disc)) / (2 * q.a); return { tS, hM: evalQ(q, tS), tP: Math.max(tP, tN), tN: Math.min(tP, tN) }; };
    const ex = vals(fit), ro = vals(rf);
    if (Math.abs(ex.tS - ro.tS) > 0.012 || Math.abs(ex.hM - ro.hM) > 0.025 || Math.abs(ex.tP - ro.tP) > 0.02) return null;
    return { xs, ys, fit, ex };
  });
  const { xs, ys, fit, ex } = d;
  const r = rq(fit, 2);
  const f2 = (v: number) => fixed(v, 2);
  const qTex = `${ftx(r.a, 2)}\\,t^{2}${sgn(r.b)}${ftx(Math.abs(r.b), 2)}\\,t${sgn(r.c)}${ftx(Math.abs(r.c), 2)}`;
  return {
    context: "quad: wurf",
    intro: [text("Ein Ball wird geworfen. Gemessen wurde die Höhe h in m nach t s."), wurfBild(fit.c, ex.tS, ex.hM), dataTable("t", "h", xs, ys, true)],
    steps: [
      { ...step("Bestimme die Regressionsparabel h(t) = at² + bt + c und trage a, b und c ein (auf Hundertstel gerundet).", [quadSlots("h", "t", fit, 2)], `Trage die Punkte ab (${fixed(xs[0], 1)} | ${fixed(ys[0], 1)}) ein und wähle Regression → Typ „Polynom“ mit Grad 2.`,
        `h(t) ≈ ${f2(r.a)}·t² + ${f2(r.b)}·t + ${f2(r.c)}`,
        [W("Eingeben", "Die Wertepaare (t | h) als Punkte in GeoGebra eintragen und markieren."), W("Regression", "⋯ → Regression → Typ „Polynom“, Grad 2.", polyF("h", "t", fit, "\\tfrac{\\text{m}}{\\text{s}^{2}}", "\\tfrac{\\text{m}}{\\text{s}}", "\\text{m}", [2, 2, 2]))]),
        hintRetry: `Die Parabel ist nach unten geöffnet, a ist also negativ. Prüfe deine Gleichung bei t = ${fixed(xs[1], 1)} und t = ${fixed(xs[3], 1)}.` },
      { ...step("Zu welchem Zeitpunkt ist der Ball am höchsten? Runde auf Hundertstel.", [text("t = ", { gap: "number", answer: rd(ex.tS, 2), tolerance: 0.02, decimal: true, unit: "s" })],
        "Der Scheitel einer Parabel liegt bei t = −b : (2a).", `t ≈ ${f2(ex.tS)} s`,
        [W("Scheitel", "Die x-Koordinate des Scheitels ist −b : (2a).", `t_{S}=-\\frac{b}{2a}=-\\frac{${ftx(r.b, 2)}\\,\\text{m/s}}{2\\cdot\\left(${ftx(r.a, 2)}\\right)\\text{m/s}^{2}}\\approx ${ftx(ex.tS, 2)}\\,\\text{s}`)]),
        hintRetry: `Setze ein: $−b = ${f2(-r.b)}$ und $2a = ${f2(2 * r.a)}$. Was folgt daraus für den Scheitel?` },
      { ...step("Wie hoch kommt der Ball? Runde auf Hundertstel.", [text("h = ", { gap: "number", answer: rd(ex.hM, 2), tolerance: 0.04, decimal: true, unit: "m", mistakes: [mk(cl(fit.c, 4), "Das ist die Höhe bei t = 0, also die Abwurfhöhe.", "Du hast t = 0 eingesetzt statt den Zeitpunkt des Scheitels.", "regression.abwurf")] })],
        `Setze den Zeitpunkt aus Schritt 2 in $h(t)$ ein und rechne mit den Koeffizienten aus Schritt 1 alle drei Glieder aus.`, `h ≈ ${f2(ex.hM)} m`,
        [W("Höhe", "t_S in h(t) einsetzen.", `h(${ftx(ex.tS, 2)}\\,\\text{s})=${ftx(r.a, 2)}\\,\\tfrac{\\text{m}}{\\text{s}^{2}}\\cdot\\left(${ftx(ex.tS, 2)}\\,\\text{s}\\right)^{2}${sgn(r.b)}${ftx(Math.abs(r.b), 2)}\\,\\tfrac{\\text{m}}{\\text{s}}\\cdot ${ftx(ex.tS, 2)}\\,\\text{s}${sgn(r.c)}${ftx(Math.abs(r.c), 2)}\\,\\text{m}\\approx ${ftx(ex.hM, 2)}\\,\\text{m}`)]),
        hintRetry: `Mit $t = ${f2(ex.tS)}$ wird $t^{2} = ${f2(ex.tS ** 2)}$. Rechne damit zuerst $a · t^{2} = ${f2(r.a * ex.tS ** 2)}$.` },
      { ...step("Wann schlägt der Ball auf dem Boden auf (h = 0)? Runde auf Hundertstel.", [text("t = ", { gap: "number", answer: rd(ex.tP, 2), tolerance: 0.03, decimal: true, unit: "s", mistakes: [mk(cl(ex.tN, 4), "Diese Lösung liegt vor dem Wurf. Gesucht ist die positive.", "Du hast die falsche Lösung der quadratischen Gleichung genommen.", "regression.negativ")] })],
        "Löse h(t) = 0 mit dem Taschenrechner oder der Lösungsformel.", `t ≈ ${f2(ex.tP)} s`,
        [W("Gleichung", "h(t) = 0 lösen.", `${qTex}=0\\;(h\\text{ in m},\\,t\\text{ in s})\\;\\Rightarrow\\;t_{1}\\approx ${ftx(ex.tN, 2)}\\,\\text{s},\\;t_{2}\\approx ${ftx(ex.tP, 2)}\\,\\text{s}`), W("Auswahl", "Die negative Lösung liegt vor dem Abwurf und scheidet aus.")]),
        hintRetry: `Beginne mit $b^{2} - 4ac$: ${f2(r.b)}² − 4 · (${f2(r.a)}) · ${f2(r.c)}. Rechne diesen Ausdruck zuerst aus.` },
    ],
  };
}
reg2Blocks.push(blk("datenreg-quadratisch", byLevel((_l, r) => quadL1(r), (_l, r) => quadL2(r), (_l, r) => quadL3(r))));

// ===========================================================================
// datenreg-exponentiell

interface ECtx { id: string; fn: string; yName: string; yu: string; pro: string; subj: string; a: [number, number]; b: [number, number]; d: number; xName: string }
const ECTX: ECtx[] = [
  { id: "bakt", fn: "N", yName: "Anzahl in Tausend", yu: "Tausend", pro: "Stunde", subj: "die Zahl der Bakterien", a: [20, 60], b: [1.2, 1.6], d: 0, xName: "Zeit in h" },
  { id: "pilz", fn: "A", yName: "Fläche in cm²", yu: "cm²", pro: "Tag", subj: "die Fläche der Pilzkultur", a: [8, 30], b: [1.15, 1.4], d: 1, xName: "Zeit in Tagen" },
  { id: "algen", fn: "A", yName: "Fläche in m²", yu: "m²", pro: "Woche", subj: "die Fläche der Algen", a: [4, 14], b: [1.2, 1.5], d: 1, xName: "Zeit in Wochen" },
  { id: "follower", fn: "F", yName: "Follower in Tausend", yu: "Tausend", pro: "Woche", subj: "die Zahl der Follower", a: [5, 25], b: [1.15, 1.4], d: 1, xName: "Zeit in Wochen" },
];
interface YCtx { id: string; fn: string; yu: string; subj: string; a: [number, number]; b: [number, number]; d: number; yName: string; at: string }
const YCTX: YCtx[] = [
  { id: "app", fn: "N", yName: "Nutzer in Mio.", yu: "Mio.", subj: "die Zahl der Nutzer", a: [0.8, 3], b: [1.08, 1.2], d: 1, at: "Nutzerzahl" },
  { id: "eauto", fn: "E", yName: "Zulassungen in Tausend", yu: "Tausend", subj: "die Zahl der Zulassungen", a: [6, 20], b: [1.12, 1.35], d: 1, at: "Zahl der Zulassungen" },
  { id: "stream", fn: "S", yName: "Abonnenten in Mio.", yu: "Mio.", subj: "die Zahl der Abonnenten", a: [1, 4], b: [1.1, 1.25], d: 1, at: "Zahl der Abonnenten" },
  { id: "solar", fn: "P", yName: "Anlagen in Tausend", yu: "Tausend", subj: "die Zahl der Anlagen", a: [8, 30], b: [1.1, 1.3], d: 0, at: "Zahl der Anlagen" },
];
const expSlots = (fn: string, v: string, fit: { a: number; b: number; nl: { a: number; b: number } }, db: number, role = true): Content => ({
  t: "math", tex: `${fn}(${v}) = \\slot{0}\\cdot \\slot{1}^{${v}}`,
  slots: [bothGap(bothOf(fit.a, fit.nl.a), 2, { paste: true, ...(role ? { role: "a" } : {}) }), bothGap(bothOf(fit.b, fit.nl.b), db, { paste: true, ...(role ? { role: "b" } : {}), mistakes: [mk(rd(Math.log(fit.b), db), "Das sieht nach der Form a · e^(kx) aus. Gesucht ist die Basis b in a · bˣ.", "Bei a · e^(kx) steht k im Exponenten, nicht die Basis b. Rechne dann b = eᵏ (Taste eˣ).", "regression.trendexp")] })],
});
function expDataBakt(rng: Rng, c: ECtx) {
  return retry(() => {
    const a = randInt(rng, c.a[0], c.a[1]), b = c.b[0] + Math.round(rng() * ((c.b[1] - c.b[0]) / 0.05)) * 0.05;
    const xs = [0, 1, 2, 3, 4, 5];
    const ys = xs.map((x) => noisy(rng, a * b ** x, 0.03, c.d));
    const fit = expFit2(xs, ys);
    return ys.some((y) => y <= 0) || rd(fit.nl.b, 2) !== rd(fit.b, 2) ? null : { xs, ys, fit };
  });
}
function expL1(rng: Rng): Draft {
  const c = pick(rng, ECTX);
  const { xs, ys, fit } = expDataBakt(rng, c);
  const pct = Math.round((rd(fit.b, 2) - 1) * 100);
  const bT = fixed(rd(fit.b, 2), 2);
  const R = `Pro ${c.pro} wächst ${c.subj} um etwa ${pct} %.`;
  const wr: Opt[] = [
    { text: `Pro ${c.pro} wächst ${c.subj} um etwa ${100 + pct} %.`, message: `Der Faktor ${bT} heißt: 100 % und dazu ${pct} %.`, why: "Faktor und Prozentsatz der Zunahme sind verwechselt.", next: "Ziehe 1 vom Wachstumsfaktor ab.", short: "Faktor ist nicht der Zuwachs." },
    { text: `Pro ${c.pro} nimmt ${c.subj} um etwa ${bT} ${c.yu} zu.`, message: "b ist ein Faktor, kein Zuwachs in der Einheit.", why: "Faktor und absoluter Zuwachs sind verwechselt.", next: "Mit b wird multipliziert, nicht addiert.", short: "b ist ein Faktor." },
    { text: `Je ${c.pro} verdoppelt sich ${c.subj}.`, message: "Verdoppeln hieße b = 2.", why: "b ist deutlich kleiner als 2.", next: "Vergleiche b mit 2.", short: "b ist nicht 2." },
  ];
  return {
    context: `exp: ${c.id}`,
    intro: [text(`Gemessen wurde (x: ${c.xName}, y: ${c.yName}):`), dataTable("x", c.fn, xs, ys, true)],
    steps: [
      { ...step(`Bestimme die Regressionsfunktion ${c.fn}(x) = a · bˣ und trage a und b ein (auf Hundertstel gerundet).`, [expSlots(c.fn, "x", fit, 2)], `Trage den Punkt bei x = ${fixed(xs[1], 0)} aus der Tabelle ein, markiere alle Punkte und wähle Regression → Typ „Wachstum“.`,
        `${c.fn}(x) ≈ ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}ˣ`,
        [W("Eingeben", "Die Wertepaare als Punkte in GeoGebra eintragen und markieren."), W("Regression", "⋯ → Regression → Typ „exponentiell“.", `${c.fn}(x)\\approx ${ftx(fit.a, 2)}\\,\\text{${U(c.yu)}}\\cdot ${ftx(fit.b, 2)}^{x}`)]),
        hintRetry: `Vergleiche zwei benachbarte Werte: ${fixed(ys[1], c.d)} : ${fixed(ys[0], c.d)}. a ist der Wert der Regressionskurve bei x = 0, nicht der Messwert.` },
      step("Welche Aussage deutet b richtig?", [choiceOf(rng, R, wr)], "Vergleiche den Wert bei x = 0 mit dem bei x = 1: Mit welchem Faktor wird jeder Wert multipliziert?", R,
        [W("Wachstumsfaktor", `b = ${bT} bedeutet: 100 % + ${pct} %.`, `b=${ftx(rd(fit.b, 2), 2)}=1+${ftx(pct / 100, 2)}\\;\\Rightarrow\\;+${pct}\\,\\%\\text{ je ${c.pro}}`)]),
    ],
  };
}

function yearData(rng: Rng, c: YCtx) {
  return retry(() => {
    const base = pick(rng, [2008, 2009, 2010, 2011, 2012]), stp = pick(rng, [1, 2, 2]);
    const a = c.a[0] + rng() * (c.a[1] - c.a[0]), b = c.b[0] + rng() * (c.b[1] - c.b[0]);
    const x = [0, 1, 2, 3, 4].map((i) => i * stp);
    const ys = x.map((xx) => rd(a * b ** xx * (1 + (rng() * 2 - 1) * 0.025), c.d));
    if (ys.some((y) => y <= 0)) return null;
    const fit = expFit2(x, ys);
    return { base, x, ys, fit };
  });
}
function expL2(rng: Rng): Draft {
  const c = pick(rng, YCTX);
  const d = yearData(rng, c);
  const years = d.x.map((x) => d.base + x);
  const t1: Content = { t: "table", head: [["Jahr"], [`Jahre seit ${d.base}`], [c.yName.split(" in")[0].slice(0, 12)]], rows: years.map((y, i): Inline[][] => [[String(y)], [{ gap: "number", answer: d.x[i] }], [fixed(d.ys[i], c.d)]]) };
  const t2 = dataTable("x", c.fn, d.x, d.ys, true);
  const ok = `${c.at} im Jahr ${d.base}, etwa ${fixed(rd(d.fit.a, 2), 2)} ${c.yu}`;
  const wr: Opt[] = [
    { text: `${c.at} im Jahr 0 der Zeitrechnung, etwa ${fixed(rd(d.fit.a, 2), 2)} ${c.yu}`, message: "x = 0 gehört zu dem Jahr, ab dem du gezählt hast.", why: "x zählt die Jahre seit Beginn der Messung.", next: "Welches Jahr gehört zu x = 0?", short: "x = 0 ist das Anfangsjahr." },
    { text: `jährlicher Zuwachs, etwa ${fixed(rd(d.fit.a, 2), 2)} ${c.yu} je Jahr`, message: "a ist ein Anfangswert, kein Zuwachs.", why: "a ist der Wert bei x = 0.", next: "Setze x = 0 ein: b⁰ = 1.", short: "a ist der Wert bei x = 0." },
  ];
  return {
    context: `jahr: ${c.id}`,
    intro: [text(`Gemessen wurde (${c.yName}):`), { t: "table", head: [["Jahr"], [c.yName.split(" in")[0]]], rows: years.map((y, i): Inline[][] => [[String(y)], [fixed(d.ys[i], c.d)]]) }],
    steps: [
      { ...step(`Rechne die Jahreszahlen in „Jahre seit ${d.base}“ um.`, [t1], `Ziehe ${d.base} von jeder Jahreszahl ab.`, d.x.join("; "), [W("Zeitnull", `x ist die Zahl der Jahre seit ${d.base}.`, `x=${years[1]}-${d.base}=${d.x[1]},\\;\\ldots`)]),
        hintRetry: `Beginne mit ${years[0]} − ${d.base} und ${years[1]} − ${d.base}; trage beide Werte in die ersten zwei Zeilen ein.` },
      { ...step(`Bestimme die Regressionsfunktion ${c.fn}(x) = a · bˣ mit den umgerechneten x-Werten (auf Hundertstel gerundet).`, [t2, expSlots(c.fn, "x", d.fit, 2)],
        `Trage als x-Werte die Jahre seit ${d.base} ein, also ${d.x[0]} bis ${d.x[4]}; dann Regression → Typ „Wachstum“.`,
        `${c.fn}(x) ≈ ${fixed(d.fit.a, 2)} · ${fixed(d.fit.b, 2)}ˣ`,
        [W("Eingeben", "Die Punkte (x | y) mit den umgerechneten x-Werten eintragen."), W("Regression", "⋯ → Regression → Typ „exponentiell“.", `${c.fn}(x)\\approx ${ftx(d.fit.a, 2)}\\,\\text{${U(c.yu)}}\\cdot ${ftx(d.fit.b, 2)}^{x}`)]),
        hintRetry: `Der Punkt bei x = ${d.x[0]} gehört zum Jahr ${years[0]}. Prüfe deine Gleichung zuerst an diesem Anfangswert.` },
      step("Was bedeutet a?", [choiceOf(rng, ok, wr)], "Setze x = 0 in die Funktion ein.", ok, [W("Anfangswert", `Bei x = 0 ist b⁰ = 1, also N(0) = a.`, `${c.fn}(0)=a\\cdot b^{0}=a\\approx ${ftx(d.fit.a, 2)}\\,\\text{${U(c.yu)}}`)]),
    ],
  };
}
function expL3(rng: Rng): Draft {
  const c = pick(rng, YCTX);
  const d = yearData(rng, c);
  const { fit } = d;
  const k = Math.log(fit.b), T = Math.LN2 / k;
  const x1 = d.x[d.x.length - 1];
  const rate = k * fit.a * fit.b ** x1;
  const k2 = Math.log(fit.nl.b), T2 = Math.LN2 / k2, rate2 = k2 * fit.nl.a * fit.nl.b ** x1;
  const relTol = (u: number, v: number) => Math.min(0.2, Math.max(0.01, (Math.abs(u - v) / Math.abs((u + v) / 2)) * 0.75 + 0.006) + 0.012 / Math.abs((u + v) / 2));
  const N1 = fit.a * fit.b ** x1;
  return {
    context: `jahr3: ${c.id}`,
    intro: [text(`Gemessen wurde (x: Jahre seit ${d.base}, y: ${c.yName}):`), dataTable("x", c.fn, d.x, d.ys, true)],
    steps: [
      { ...step(`Bestimme ${c.fn}(x) = a · bˣ. Runde a auf zwei, b auf vier Nachkommastellen.`, [expSlots(c.fn, "x", fit, 4)], `Trage den Punkt bei x = ${fixed(d.x[4], 0)} und die übrigen Punkte ein, markiere sie und wähle Regression → Typ „Wachstum“; stelle vier Nachkommastellen ein.`,
        `${c.fn}(x) ≈ ${fixed(fit.a, 2)} · ${fixed(fit.b, 4)}ˣ`,
        [W("Eingeben", "Die Wertepaare eintragen und markieren."), W("Regression", "⋯ → Regression → Typ „exponentiell“.", `${c.fn}(x)\\approx ${ftx(fit.a, 2)}\\,\\text{${U(c.yu)}}\\cdot ${ftx(fit.b, 4)}^{x}`)]),
        hintRetry: `Vergleiche die ersten beiden Werte: ${fixed(d.ys[1], c.d)} : ${fixed(d.ys[0], c.d)}, danach ${fixed(d.ys[4], c.d)} : ${fixed(d.ys[3], c.d)}. Beide Quotienten sollten ungefähr gleich sein, jeweils ${d.x[1] - d.x[0] === 1 ? "b" : `b hoch ${fixed(d.x[1] - d.x[0], 0)}`}.` },
      step("Schreibe b = eᵏ. Berechne k (auf Tausendstel gerundet).", [text("k = ", bothGap(bothOf(k, k2), 3, { unit: "1/Jahr", mistakes: [mk(rd(fit.b - 1, 3), "k ist der Logarithmus von b, nicht b − 1.", "Du hast b − 1 gerechnet.", "regression.k")] }, 0.00006 / fit.b))],
        "Wende auf b = e^k aus Schritt 1 den Logarithmus an: ln(b) ergibt k.", `k = ln(${fixed(fit.b, 4)}) ≈ ${fixed(k, 3)} 1/Jahr`,
        [W("Logarithmus", "Aus b = eᵏ folgt k = ln(b).", `k=\\ln(b)=\\ln(${ftx(fit.b, 4)})\\approx ${ftx(k, 4)}\\approx ${ftx(k, 3)}\\,\\tfrac{1}{\\text{Jahr}}`)]),
      { ...step("Nach wie vielen Jahren verdoppelt sich der Bestand? Runde auf Hundertstel.", [text("T = ", { gap: "number", answer: rd((T + T2) / 2, 2), relTolerance: relTol(T, T2), decimal: true, unit: "Jahre", mistakes: [mk(cl(1 / k, 4), "T erfüllt a · b^T = 2a, also T = ln(2) : k. Du hast den Kehrwert von k.", "Du hast 1 : k gerechnet.", "regression.verdopplung")] })],
        "Löse b^T = 2 mit dem Logarithmus: T = ln(2) : ln(b).", `T = ln(2) : ln(b) ≈ ${fixed(T, 2)} Jahre`,
        [W("Ansatz", "Verdopplung: a · b^T = 2a.", `b^{T}=2\\;\\Rightarrow\\;T=\\frac{\\ln(2)}{k}\\approx\\frac{0{,}6931}{${ftx(k, 4)}\\,\\frac{1}{\\text{Jahr}}}\\approx ${ftx(T, 2)}\\,\\text{Jahre}`)]),
        hintRetry: `Setze $b^{T} = 2$ an, also $${fixed(fit.b, 4)}^{T} = 2$. Logarithmiere dann beide Seiten.` },
      { ...step(`Wie schnell ändert sich ${c.subj} bei x = ${x1}? Runde auf Hundertstel (${c.yu} je Jahr).`, [text(`${c.fn}′(${x1}) ≈ `, { gap: "number", answer: rd((rate + rate2) / 2, 2), relTolerance: relTol(rate, rate2), decimal: true, unit: `${c.yu}/Jahr`, mistakes: [mk(cl(fit.a * fit.b ** x1, 4), `Das ist der Wert von ${c.fn} bei x = ${x1}, nicht die Änderungsrate.`, "Du hast die Funktion ausgewertet, nicht die Ableitung.", "regression.wert")] })],
        `Bei x = ${x1} gilt f′(x) = k · f(x): Setze dort k und f(${x1}) ein.`, `${c.fn}′(${x1}) = k · ${c.fn}(${x1}) ≈ ${fixed(rate, 2)} ${c.yu}/Jahr`,
        [W("Ableitung", "Aus f(x) = a·e^{kx} folgt f′(x) = k·f(x).", `${c.fn}'(${x1})=k\\cdot ${c.fn}(${x1})\\approx ${ftx(k, 4)}\\,\\tfrac{1}{\\text{Jahr}}\\cdot ${ftx(N1, 3)}\\,\\text{${U(c.yu)}}\\approx ${ftx(rate, 2)}\\,\\tfrac{\\text{${U(c.yu)}}}{\\text{Jahr}}`)]),
        hintRetry: `Rechne zuerst $k = \\ln(${fixed(fit.b, 4)}) \\approx ${fixed(k, 3)}$. Setze dann diesen Wert und $${c.fn}(${x1})$ aus deiner Gleichung ein.` },
    ],
  };
}
reg2Blocks.push(blk("datenreg-exponentiell", byLevel((_l, r) => expL1(r), (_l, r) => expL2(r), (_l, r) => expL3(r))));
void coin;
