// Jahrgang 12/13 · Kapitel 3.2 (Agent A), Teil 2: integral-schreibweise, integral-geometrisch, integral-teilflaechen.
// Funktionen als Fx (Anzeige als Formel, Vorschrift fürs Bild, Wert); Flächen und Integrale werden aus den Teilstücken berechnet.

import type { BlockDef, Content, Level, Rng, Step } from "../types";
import { coin, fxFn, fxInp, fxPoly, fxTex, fxVal, mcq, mk, num, pick, randInt, retry, rq, shuffle, step, t, text, tExp, fx, tx, txp, wl, type Draft, type Fx, type Opt, fromRoots } from "./util-k12-k2";
import { al, areaName, areasFor, fitWin, pieceRows, pwLine, pwMirror, pwPieces, stepsPoly, sumTex, windowForArea, type Coord, type Pw } from "./util-k12-k3a";
import { halfInt, pieceMistakes, pieceText, until } from "./util-k12-k3a-b1";
import { KEY_E, KEY_P, tf as tfBase } from "./util-k12-k2a";

const ALL: Level[] = [1, 2, 3];
/** Schritt mit zweitem Tipp (nach dem ersten Fehler) */
const hr = (s: Step, hintRetry: string): Step => ({ ...s, hintRetry });
/** Term-Feld mit fester Breite (verrät die Länge der Lösung nicht) */
const tf: typeof tfBase = (answer, keys, mistakes, extra) => tfBase(answer, keys, mistakes, { width: 16, ...extra });

/** Integrand für \int: bei mehreren Gliedern in Klammern */
const integrandTex = (f: Fx, v = "x"): string => { const s = fxTex(f, { v }); return /.[+-]/.test(s) ? `\\left(${s}\\right)` : s; };
const intTex = (a: number, b: number, body: string, v = "x"): string => `\\int_{${tx(a)}}^{${tx(b)}}${body}\\,\\mathrm{d}${v}`;
/** Term-Feld-Text für Anzeige im match: „x + 2“ */
const spaced = (s: string): string => s.replace(/(.)([+-])/g, "$1 $2 ").replace(/-/g, "−");
const signWord = (v: number): number => (v > 1e-9 ? 0 : v < -1e-9 ? 1 : 2);
const SIGNS = ["positiv", "negativ", "null"];

function coordArea(f: Fx, a: number, b: number, extra: { xs?: number[]; label?: string; roots?: number[]; v?: string } = {}): Coord {
  const fn = (x: number) => fxVal(f, x);
  const win = windowForArea({ fns: [fn], from: a, to: b, roots: extra.roots ?? [] });
  return { t: "coord", ...win, graphs: [{ fn: fxFn(f), label: "f" }], areas: [areasFor(f, undefined, a, b, extra.label)] };
}

// ===========================================================================
// integral-schreibweise

function schreibweise(level: Level, rng: Rng): Draft {
  type Fam = { f: Fx; a: number; b: number; v: string; keys: typeof KEY_P; sign: number; kind: string };
  let g: Fam;
  if (level === 1) {
    g = retry(() => {
      const m = pick(rng, [1, 2, 3]), c = pick(rng, [1, 2, 3, 4]);
      const a = pick(rng, [0, 1, 2, 3]), b = a + pick(rng, [2, 3, 4]);
      return { f: fxPoly([c, m]), a, b, v: "x", keys: KEY_P, sign: 1, kind: "linear" };
    });
  } else if (level === 2) {
    g = retry(() => {
      const flip = coin(rng, 0.3);
      if (coin(rng)) {
        const c = pick(rng, [1, 2, 3]), a = pick(rng, [-2, -1, 0, 1]), b = a + pick(rng, [2, 3]);
        return { f: fxPoly(flip ? [-c, 0, -1] : [c, 0, 1]), a, b, v: "x", keys: KEY_P, sign: flip ? -1 : 1, kind: "quad" };
      }
      const m = pick(rng, [1, 2]), c = pick(rng, [1, 2, 3]);
      const a = pick(rng, [0, 1, 2]), b = a + pick(rng, [2, 3]);
      return { f: fxPoly(flip ? [-c, -m] : [c, m]), a, b, v: "x", keys: KEY_P, sign: flip ? -1 : 1, kind: "linear" };
    });
  } else {
    g = retry(() => {
      const k = randInt(rng, 0, 3);
      if (k === 0) { const a = pick(rng, [1, 2, 3]), c = a * a + pick(rng, [1, 2, 3, 4]), sh = pick(rng, [0, 0, 1]); return { f: fxPoly([-c, 0, 1]), a: -a, b: a + sh, v: "x", keys: KEY_P, sign: -1, kind: "quad-neg" }; }
      if (k === 1) { const v = pick(rng, ["t", "z"]); const a0 = pick(rng, [0, 0, 1]); return { f: fxPoly([pick(rng, [2, 3, 4, 5]), pick(rng, [1, 2, 3])]), a: a0, b: a0 + pick(rng, [2, 3, 4]), v, keys: { ...KEY_P, vars: [v] }, sign: 1, kind: "var" }; }
      if (k === 2) { const c = pick(rng, [1, 2, 3]); const a0 = pick(rng, [0, 1]); return { f: fxPoly([-c, -pick(rng, [1, 2])]), a: a0, b: a0 + pick(rng, [2, 3, 4]), v: "x", keys: KEY_P, sign: -1, kind: "linear-neg" }; }
      const a0 = 0; return { f: fx(tExp(pick(rng, [1, 2, 3]), -1, 0)), a: a0, b: a0 + pick(rng, [2, 3, 4]), v: "x", keys: { ...KEY_E }, sign: 1, kind: "exp" };
    });
  }
  const { f, a, b, v, keys, sign, kind } = g;
  const body = integrandTex(f, v);
  const intExpr = intTex(a, b, body, v);
  const fval = (x: number) => fxVal(f, x);
  const coordC = (() => { const c = coordArea(f, a, b); if (v !== "x") { c.xLabel = v; c.yLabel = `f(${v})`; } return c; })();
  const intro: Content[] = [text("Die gefärbte Fläche liegt zwischen dem Graphen von f und der Achse."), coordC];
  const steps = [];
  const fInp = fxInp(f, { v });
  if (level === 1) {
    const left = ["obere Grenze", "untere Grenze", "Integrand", "Integrationsvariable"];
    const rightRaw = [String(b), String(a), spaced(fInp), v];
    const perm = shuffle(rng, [0, 1, 2, 3]);
    const right = perm.map((i) => rightRaw[i]);
    const answer = [0, 1, 2, 3].map((l) => perm.indexOf(l));
    steps.push(step("Ordne den Teilen des Integrals ihren Namen zu.", [{ t: "math", tex: intExpr }, {
      t: "match", left, right, answer,
      mistakes: [{ left: 0, right: perm.indexOf(1), message: "Die obere Grenze steht oben am Integralzeichen.", why: "Du hast die untere Grenze der oberen zugeordnet.", tag: "Grenzen vertauscht", short: "Oben steht die obere Grenze.", row: 0 }, { left: 1, right: perm.indexOf(0), message: "Die untere Grenze steht unten am Integralzeichen.", why: "Du hast die obere Grenze der unteren zugeordnet.", tag: "Grenzen vertauscht", short: "Unten steht die untere Grenze.", row: 0 }],
    }], `Was steht oben am Integralzeichen, was unten? Welche Rolle spielt der Buchstabe nach dem d${v}?`, `Obere Grenze ${b}, untere Grenze ${a}, Integrand ${spaced(fInp)}, Variable ${v}.`,
      [wl("Teile lesen", "Oben steht die obere, unten die untere Grenze; dahinter der Integrand, am Ende d und die Variable.", `${intExpr}`)]));
  }
  const slots = [num(a, { decimal: false, signed: true, mistakes: [mk(b, "Die untere Grenze steht unten: der kleinere x-Wert.", "Du hast die rechte Grenze der Fläche unten eingetragen.", "integral.grenzen-vertauscht", { tag: "Grenzen vertauscht", rule: "Unten steht die kleinere (linke) Grenze.", next: "Trage links die untere Grenze ein.", row: 0, short: "Unten: linke Grenze." })] }),
    num(b, { decimal: false, signed: true, mistakes: [mk(a, "Die obere Grenze steht oben: der größere x-Wert.", "Du hast die linke Grenze der Fläche oben eingetragen.", "integral.grenzen-vertauscht", { tag: "Grenzen vertauscht", rule: "Oben steht die größere (rechte) Grenze.", next: "Trage rechts die obere Grenze ein.", row: 0, short: "Oben: rechte Grenze." })] }),
    tf(fInp, keys, [], { vars: keys.vars ?? [v] })];
  steps.push(step("Schreibe das Integral auf, das zur gefärbten Fläche gehört.", [{ t: "math", tex: `A=\\int_{\\slot{0}}^{\\slot{1}}\\slot{2}\\,\\mathrm{d}${v}`, slots }], `Lies am linken und rechten Rand der Fläche die ${v}-Werte ab. Was steht hinter dem Integralzeichen bis zum d${v}?`, `Untere Grenze ${t(a)}, obere Grenze ${t(b)}, Integrand ${spaced(fInp)}.`, [wl("Grenzen und Integrand", "Die Fläche beginnt links bei der unteren Grenze, endet rechts bei der oberen Grenze und wird von f begrenzt.", `A=${intExpr}`)]));
  if (level >= 2) {
    const worth = sign;
    steps.push(step("Welches Vorzeichen hat der Wert des Integrals?", [{ t: "text", parts: [`Der Wert von $${intExpr}$ ist `, { gap: "select", options: SIGNS, answer: signWord(worth), mistakes: [{ option: worth > 0 ? 1 : 0, message: worth > 0 ? "Der Graph liegt oberhalb der Achse: Die Fläche zählt positiv." : "Der Graph liegt unterhalb der Achse: Die Fläche zählt negativ.", why: "Das Vorzeichen des Integrals folgt aus der Lage der Fläche zur Achse.", tag: "falsches Vorzeichen", short: worth > 0 ? "Oberhalb der Achse positiv." : "Unterhalb der Achse negativ.", row: 0 }] }, "."] }],
      `Von ${v} = ${t(a)} bis ${v} = ${t(b)}: Liegt der Graph über oder unter der Achse?`, `Die Fläche liegt ${worth > 0 ? "oberhalb" : "unterhalb"} der Achse, der Wert ist ${SIGNS[signWord(worth)]}.`,
      [wl("Lage zur Achse", worth > 0 ? "Der Graph liegt über dem ganzen Intervall oberhalb der Achse: positiv." : "Der Graph liegt über dem ganzen Intervall unterhalb der Achse: negativ.", (kind === "exp" ? `${fxTex(f, { v })}>0\\ \\text{für alle}\\ ${v}` : `f(${tx(rq((a + b) / 2))})=${tx(rq(fval((a + b) / 2)))}${worth > 0 ? ">" : "<"}0`))]));
    if (kind === "linear") {
      const val = rq(((fval(a) + fval(b)) / 2) * (b - a));
      const mid = rq((fval(a) + fval(b)) / 2);
      steps.push(hr(step("Berechne den Wert des Integrals geometrisch (Trapez).", [{ t: "text", parts: [`$${intExpr}$ = `, num(val, { decimal: true, signed: true, width: 5, mistakes: [mk(rq(Math.abs(val)), "Die Fläche liegt unterhalb der Achse: Der Wert ist negativ.", "Du hast den Betrag der Fläche eingetragen.", "integral.vorzeichen", { tag: "Vorzeichen vergessen", rule: "Unterhalb der x-Achse ist das Integral negativ.", next: "Setze ein Minus vor den Flächeninhalt.", row: 0, short: "Unterhalb der Achse negativ." }), mk(rq(fval(b) * (b - a)), "Die Höhe ist am Anfang und am Ende verschieden: Trapez, nicht Rechteck.", "Du hast mit der Höhe am rechten Rand gerechnet.", "integral.trapez-rechteck", { tag: "Rechteck statt Trapez", rule: "Trapezfläche = Mittelwert der beiden Höhen · Breite.", next: "Bilde den Mittelwert der Höhen an beiden Grenzen.", row: 0, short: "Trapez: Mittelwert der Höhen." })].filter((m) => Math.abs(m.value - val) > 1e-9) })] }],
        "Trapez: Mittelwert der beiden Höhen mal Breite; unterhalb der Achse mit negativem Vorzeichen.", `Der Wert ist ${t(val)}.`,
        [wl("Trapez", "Mittelwert der Höhen mal Breite, mit dem Vorzeichen der Fläche.", `${intExpr}=\\frac{h_{1}+h_{2}}{2}\\cdot g=\\frac{${txp(fval(a))}+${txp(fval(b))}}{2}\\cdot ${tx(b - a)}=${tx(mid)}\\cdot ${tx(b - a)}=${tx(val)}`)]), `Die Höhen sind ${t(rq(fval(a)))} und ${t(rq(fval(b)))}. Ihr Mittelwert ist ${t(mid)}.`));
    } else {
      const xq = kind === "exp" ? a : b;
      const h = rq(fval(xq));
      const which = kind === "exp" ? "unteren" : "oberen";
      const whichNom = kind === "exp" ? "untere" : "obere";
      const sub = xq < 0 ? `\\left(${tx(xq)}\\right)` : tx(xq);
      const row = kind === "exp" ? `f(${tx(xq)})=${fxTex(f, { v }).replace(/\\mathrm\{e\}\^\{-?[a-z]\}/, `\\mathrm{e}^{-0}`)}=${tx(h)}` : `f(${tx(xq)})=${fxTex(f, { v }).replace(new RegExp(`([0-9}]?)${v}`, "g"), (_m, pre: string) => (pre ? `${pre}\\cdot ` : "") + sub)}=${tx(h)}`;
      steps.push(step(`Wie hoch ist der Graph an der ${which} Grenze ${v} = ${t(xq)}?`, [{ t: "text", parts: [`f(${t(xq)}) = `, num(h, { decimal: true, signed: true, width: 5, mistakes: [mk(rq(fval(kind === "exp" ? b : a)), `Das ist der Funktionswert an der ${kind === "exp" ? "oberen" : "unteren"} Grenze. Gesucht ist f(${t(xq)}).`, "Du hast an der falschen Stelle eingesetzt.", "integral.falsche-stelle", { tag: "falsche Stelle", rule: "In f wird die Stelle der gefragten Grenze eingesetzt.", next: `Setze ${v} = ${t(xq)} in f ein.`, row: 0, short: `An der ${which} Grenze einsetzen.` })].filter((m) => Math.abs(m.value - h) > 1e-9 && Number.isFinite(m.value) && (kind !== "exp" || Math.abs(m.value * 1000 - Math.round(m.value * 1000)) < 1e-6)) })] }],
        `Setze ${v} = ${t(xq)} in $f(${v})=${fxTex(f, { v })}$ ein. Welchen Wert liest du ab?`, `f(${t(xq)}) = ${t(h)}.`, [wl("Einsetzen", `Die ${whichNom} Grenze wird in f eingesetzt.`, row)]));
    }
  }
  if (level === 1) steps.reverse();
  return { context: `schreib${level} ${kind}`, intro, steps };
}

// ===========================================================================
// integral-geometrisch

function geometrisch(level: Level, rng: Rng): Draft {
  if (level === 1) return geoL1(rng);
  if (level === 2) return geoL2(rng);
  return geoL3(rng);
}

function geoL1(rng: Rng): Draft {
  const rect = coin(rng);
  let f: Fx, a: number, b: number, g: number, h: number, val: number, formula: string;
  if (rect) {
    const c = pick(rng, [1, 2, 3, 4, 5]);
    a = pick(rng, [0, 1, 2, 3]); b = a + pick(rng, [2, 3, 4, 5]); g = b - a; h = c; val = g * h;
    f = fxPoly([c]);
    formula = `${intTex(a, b, tx(c))}=g\\cdot h=`;
  } else {
    const m = pick(rng, [1, 2, 0.5, 1.5, 3]);
    a = 0; b = pick(rng, m === 0.5 || m === 1.5 ? [2, 4, 6] : [2, 3, 4, 5]); g = b; h = rq(m * b); val = rq((g * h) / 2);
    f = fxPoly([0, m]);
    formula = `${intTex(a, b, integrandTex(f))}=\\frac{g\\cdot h}{2}=`;
  }
  const fn = (x: number) => fxVal(f, x);
  const win = windowForArea({ fns: [fn], from: a, to: b });
  const coordC: Content = { t: "coord", ...win, graphs: [{ fn: fxFn(f), label: "f", domain: [Math.min(a, 0), b + 0.5] }], areas: [areasFor(f, undefined, a, b)] };
  const intro: Content[] = [text("Die gefärbte Fläche wird vom Graphen von f und der x-Achse begrenzt."), coordC];
  const mid = rect ? [`\\slot{0}\\cdot\\slot{1}`] : [`\\frac{\\slot{0}\\cdot\\slot{1}}{2}`];
  const s1 = step("Lies Grundseite g und Höhe h der gefärbten Fläche ab.", [{ t: "math", tex: `${formula}${mid[0]}`, slots: [num(g, { decimal: true, signed: false }), num(h, { decimal: true, signed: false })] }], `Die Fläche beginnt bei x = ${t(a)} und endet bei x = ${t(b)}. Wie hoch ist der Graph am rechten Rand?`, `g = ${t(g)}, h = ${t(h)}.`, [wl("Ablesen", "Grundseite: Abstand der Grenzen; Höhe: Funktionswert am rechten Rand.", `g=${tx(b)}-${tx(a)}=${tx(g)},\\quad h=f(${tx(b)})=${tx(h)}`)]);
  const s2 = hr(step("Berechne den Wert des Integrals.", [{ t: "math", tex: `${intTex(a, b, integrandTex(f))}=\\slot{0}`, slots: [num(val, { decimal: true, signed: false, width: 5, mistakes: rect ? [] : [mk(rq(g * h), "Beim Dreieck wird das Produkt aus Grundseite und Höhe halbiert.", "Du hast Grundseite mal Höhe gerechnet, wie bei einem Rechteck.", "geo.dreieck-halbieren", { tag: "nicht halbiert", rule: "Dreiecksfläche = Grundseite · Höhe : 2.", next: "Teile das Produkt durch 2.", row: 0, short: "Dreieck: durch 2 teilen." })] })] }],
    rect ? `Die Grenzen sind ${t(a)} und ${t(b)}. Wie breit ist die Fläche, und wie hoch der Graph dort?` : `Die Grenzen sind ${t(a)} und ${t(b)}. Was machst du beim Dreieck mit dem Produkt aus Breite und Höhe?`, `Der Wert ist ${t(val)}.`,
    [wl("Fläche", rect ? "Rechteck: Grundseite mal Höhe." : "Dreieck: Grundseite mal Höhe durch 2.", rect ? `${intTex(a, b, tx(h))}=g\\cdot h=${tx(g)}\\cdot ${tx(h)}=${tx(val)}` : `${intTex(a, b, integrandTex(f))}=\\frac{g\\cdot h}{2}=\\frac{${tx(g)}\\cdot ${tx(h)}}{2}=${tx(val)}`)]), Math.abs(g - val) < 1e-9 ? `Die Grundseite ist ${t(g)}. Lies die Höhe am Graphen ab und berechne den Flächeninhalt.` : `Die Grundseite ist ${t(g)}. Lies die Höhe am Graphen ab und berechne den Flächeninhalt${rect ? "" : " des Dreiecks"}.`);
  return { context: `geo1 ${rect ? "rechteck" : "dreieck"}`, intro, steps: [s1, s2] };
}

function geoL2(rng: Rng): Draft {
  const g = retry(() => {
    const m0 = pick(rng, [0.5, 1, 2]), x0 = pick(rng, [1, 2, 3]);
    const a = x0 - randInt(rng, 1, 3), b = x0 + randInt(rng, 1, 3);
    const flip = coin(rng, 0.35);
    const m = flip ? -m0 : m0;
    const f = fxPoly([-m * x0, m]);
    const p1 = rq(0.5 * (x0 - a) * Math.abs(m) * (x0 - a)), p2 = rq(0.5 * (b - x0) * Math.abs(m) * (b - x0));
    if (!halfInt(p1) || !halfInt(p2)) return null;
    const s1 = m > 0 ? -p1 : p1, s2 = m > 0 ? p2 : -p2;
    return { f, a, b, x0, m, s1, s2 };
  });
  const { f, a, b, x0, s1: v1, s2: v2 } = g;
  const total = rq(v1 + v2);
  const intExpr = intTex(a, b, integrandTex(f));
  const coordC = coordArea(f, a, b, { roots: [x0] });
  const abs1 = Math.abs(v1), abs2 = Math.abs(v2);
  const rowM = (i: number, own: number, sgn: number) => [
    mk(rq(Math.abs(own)), "Das Stück liegt unterhalb der Achse: Es zählt negativ.", "Du hast den Betrag der Fläche eingetragen.", "geo.vorzeichen", { tag: "Vorzeichen vergessen", rule: "Unterhalb der x-Achse zählt das Integral negativ.", next: "Setze ein Minus vor den Betrag.", row: i, short: "Unterhalb der Achse negativ." }),
    mk(rq(sgn * 2 * Math.abs(own)), "Beim Dreieck wird das Produkt aus Grundseite und Höhe halbiert.", "Du hast Grundseite mal Höhe gerechnet, wie bei einem Rechteck.", "geo.dreieck-halbieren", { tag: "nicht halbiert", rule: "Dreiecksfläche = Grundseite · Höhe : 2.", next: "Teile das Produkt durch 2.", row: i, short: "Dreieck: durch 2 teilen." }),
  ].filter((mm) => Math.abs(mm.value - own) > 1e-9);
  const intro: Content[] = [text(`Der Graph von f ist eine Gerade. Betrachtet wird $${intExpr}$.`), coordC];
  const rows = [{ x0: a, x1: x0, v: v1 }, { x0, x1: b, v: v2 }];
  const table: Content = { t: "table", head: [["Teil"], ["Intervall"], ["Wert"]], rows: rows.map((r, i) => [[areaName(i + 1)], [`von ${t(r.x0)} bis ${t(r.x1)}`], [num(r.v, { decimal: true, signed: true, width: 5, mistakes: rowM(i, r.v, Math.sign(r.v)) })]]) };
  const s1 = hr(step("Berechne den Wert des Integrals über jedes Teilstück (mit Vorzeichen).", [table], `Die Gerade schneidet die Achse bei x = ${t(x0)}. Welches Vorzeichen hat das linke Stück?`, `Teilwerte: ${t(v1)}; ${t(v2)}.`,
    rows.map((r, i) => wl(`Teil ${areaName(i + 1)}`, `Dreieck ${r.v < 0 ? "unterhalb" : "oberhalb"} der Achse.`, `\\int_{${tx(r.x0)}}^{${tx(r.x1)}}f(x)\\,\\mathrm{d}x=${r.v < 0 ? "-" : ""}\\frac{g\\cdot h}{2}=${r.v < 0 ? "-" : ""}\\frac{${tx(r.x1 - r.x0)}\\cdot ${tx(rq(Math.abs(r.v) * 2 / (r.x1 - r.x0)))}}{2}=${tx(r.v)}`))), `Links von der Nullstelle bei x = ${t(x0)} liegt das Stück von ${t(a)} bis ${t(x0)}, rechts das Stück von ${t(x0)} bis ${t(b)}.`);
  const s2 = hr(step("Berechne den Wert des gesamten Integrals.", [{ t: "math", tex: `${intExpr}=\\slot{0}`, slots: [num(total, { decimal: true, signed: true, width: 5, mistakes: [mk(rq(abs1 + abs2), "Das Stück unterhalb der Achse wird abgezogen.", "Du hast beide Teile als Beträge addiert. Das wäre der Flächeninhalt, nicht das Integral.", "geo.betraege", { tag: "Beträge addiert", rule: "Das Integral addiert die Teilwerte mit ihren Vorzeichen.", next: "Ziehe das Stück unterhalb der Achse ab.", row: 0, short: "Das Integral zählt unterhalb negativ." })].filter((mm) => Math.abs(mm.value - total) > 1e-9) })] }],
    `Die beiden Stücke liegen auf verschiedenen Seiten der Achse. Welches Vorzeichen bekommt jedes?`, `Das Integral ist ${t(total)}.`, [wl("Summe", "Die Teilwerte werden mit Vorzeichen addiert.", `${intExpr}=${sumTex([v1, v2], "").replace(/\\,/g, "")}`)]), `Der linke Teilwert ist ${t(v1)}. Welchen Wert hat der rechte, und was ergibt die Summe?`);
  return { context: "geo2", intro, steps: [s1, s2] };
}

function geoL3(rng: Rng): Draft {
  const kind = pick(rng, ["V", "RT", "TT"] as const);
  const flip = coin(rng, 0.25);
  const pw0: Pw = until((): Pw => {
    if (kind === "V") { const a = randInt(rng, 1, 3), b = randInt(rng, 1, 3), c = pick(rng, [0, 0, 1, 2]); const s = pick(rng, [1, 1, 2]); return [[-a, a * s], [0, 0], [b, b * s], ...(c ? [[b + c, b * s] as [number, number]] : [])]; }
    if (kind === "RT") { const h = randInt(rng, 2, 4), a = randInt(rng, 1, 3), d = randInt(rng, 1, 3); return [[0, h], [a, h], [a + d, 0]]; }
    const h1 = randInt(rng, 1, 3), h2 = randInt(rng, 2, 4), a = randInt(rng, 1, 3), d = randInt(rng, 1, 3);
    return h1 === h2 ? [[0, 0]] : [[0, h1], [a, h2], [a + d, 0]];
  }, (p) => p.length >= 3 && pwPieces(p).length >= 2 && pwPieces(p).every((q) => halfInt(q.area)));
  const pw = flip ? pwMirror(pw0) : pw0;
  const pieces = pwPieces(pw);
  const a = pw[0][0], b = pw[pw.length - 1][0];
  const vals = pieces.map((p) => p.area);
  const total = rq(vals.reduce((s, v) => s + v, 0));
  const ext = { x0: a, x1: b, y0: Math.min(...pw.map((p) => p[1])), y1: Math.max(...pw.map((p) => p[1])) };
  const win = fitWin(ext);
  const coordC: Content = { t: "coord", ...win, lines: [pwLine(pw, "f")], polygons: stepsPoly(pieces, { label: true }) };
  const intExpr = intTex(a, b, "f(x)");
  const intro: Content[] = [text(`Der Graph von f besteht aus Strecken. Betrachtet wird $${intExpr}$.`), coordC];
  const K1 = { x: 1, y: 1 };
  const table: Content = { t: "table", head: [["Teil"], ["Intervall"], ["Wert"]], rows: pieces.map((p, i) => [[areaName(i + 1)], [`von ${t(p.x0)} bis ${t(p.x1)}`], [num(p.area, { decimal: true, signed: true, width: 5, mistakes: pieceMistakes(p, i, K1) })]]) };
  const s1 = step("Berechne den Wert des Integrals über jedes Teilstück (mit Vorzeichen).", [table], `Das erste Stück reicht von x = ${t(pieces[0].x0)} bis x = ${t(pieces[0].x1)}. Welche Form hat es?`, `Teilwerte: ${vals.map((v) => t(v)).join("; ")}.`,
    pieces.map((p, i) => wl(`Teil ${areaName(i + 1)}`, pieceText(p), al(pieceRows(p, i + 1, null, K1)))));
  const abs = rq(pieces.reduce((s, p) => s + Math.abs(p.area), 0));
  const tv = vals.filter((v) => Math.abs(v - total) > 1e-9);
  const s2 = hr(step("Berechne den Wert des gesamten Integrals.", [{ t: "math", tex: `${intExpr}=\\slot{0}`, slots: [num(total, { decimal: true, signed: true, width: 5, mistakes: [mk(abs, "Stücke unterhalb der Achse werden abgezogen.", "Du hast alle Beträge addiert. Das wäre der Flächeninhalt, nicht das Integral.", "geo.betraege", { tag: "Beträge addiert", rule: "Das Integral addiert die Teilwerte mit ihren Vorzeichen.", next: "Addiere die Beträge mit Vorzeichen.", row: 0, short: "Das Integral zählt unterhalb negativ." })].filter((mm) => Math.abs(mm.value - total) > 1e-9) })] }],
    `Es sind ${pieces.length} Teilstücke. Welche davon zählen negativ?`, `Das Integral ist ${t(total)}.`, [wl("Summe", "Die Teilwerte werden mit Vorzeichen addiert.", `${intExpr}=${sumTex(vals, "").replace(/\\,/g, "")}`)]), tv.length >= 2 ? `Der erste Teilwert ist ${t(vals[0])}. Welchen zweiten Teilwert liest du an der Tabelle ab?` : "Die Teilwerte zählen mit ihren Vorzeichen. Addiere sie.");
  return { context: `geo3 ${kind}${flip ? " neg" : ""}`, intro, steps: [s1, s2] };
}

// ===========================================================================
// integral-teilflaechen

function teilflaechen(level: Level, rng: Rng): Draft {
  if (level === 1) return tfL1(rng);
  if (level === 2) return tfL2(rng);
  return tfL3(rng);
}
const FE = "FE";

function tfL1(rng: Rng): Draft {
  const x1 = pick(rng, [-2, -1, 0, 1]), x2 = x1 + pick(rng, [2, 3]);
  const neg = coin(rng);
  const k = neg ? 1 : -1; // k>0: Parabel nach oben: Fläche zwischen den Nullstellen unterhalb
  const A = pick(rng, [2, 3, 4, 5, 6, 8, 2.5, 4.5]);
  const f = fxPoly([k * x1 * x2 * 0.5, k * -(x1 + x2) * 0.5, k * 0.5]);
  const val = neg ? -A : A;
  const coordC = coordArea(f, x1, x2, { roots: [x1, x2], label: "A₁" });
  const intro: Content[] = [text(`Der Graph von f ist eine Parabel mit den Nullstellen ${t(x1)} und ${t(x2)} (Skizze, nicht maßstäblich). Die gefärbte Fläche A₁ hat den Inhalt ${t(A)} ${FE}.`), coordC];
  const s1 = step("Welches Vorzeichen hat das Integral über diese Fläche?", [{ t: "text", parts: [`$\\int_{${tx(x1)}}^{${tx(x2)}}f(x)\\,\\mathrm{d}x$ ist `, { gap: "select", options: SIGNS, answer: neg ? 1 : 0, mistakes: [{ option: neg ? 0 : 1, message: neg ? "Die Fläche liegt unterhalb der Achse: Das Integral ist negativ." : "Die Fläche liegt oberhalb der Achse: Das Integral ist positiv.", why: "Das Vorzeichen folgt aus der Lage der Fläche zur Achse.", tag: "falsches Vorzeichen", short: neg ? "Unterhalb negativ." : "Oberhalb positiv.", row: 0 }] }, "."] }],
    `Die Fläche liegt zwischen x = ${t(x1)} und x = ${t(x2)}. Liegt sie über oder unter der Achse?`, `Die Fläche liegt ${neg ? "unterhalb" : "oberhalb"} der Achse: ${SIGNS[neg ? 1 : 0]}.`, [wl("Lage", neg ? "Unterhalb der Achse zählt die Fläche negativ." : "Oberhalb der Achse zählt die Fläche positiv.")]);
  const s2 = step("Wie groß ist der Wert des Integrals?", [{ t: "text", parts: [`$\\int_{${tx(x1)}}^{${tx(x2)}}f(x)\\,\\mathrm{d}x$ = `, num(val, { decimal: true, signed: true, width: 5, mistakes: [mk(-val, neg ? "Die Fläche liegt unterhalb der Achse: Das Integral ist negativ." : "Die Fläche liegt oberhalb der Achse: Das Integral ist positiv.", "Das Vorzeichen passt nicht zur Lage der Fläche.", "tf.vorzeichen", { tag: "Vorzeichen", rule: neg ? "Unterhalb der Achse ist das Integral negativ." : "Oberhalb der Achse ist das Integral positiv.", next: "Setze das Vorzeichen passend zur Lage der Fläche.", row: 0, short: neg ? "Unterhalb negativ." : "Oberhalb positiv." })] })] }],
    `Der Inhalt der Fläche ist ${t(A)} ${FE}. Welches Vorzeichen gehört zum Integral?`, `Der Wert ist ${t(val)}.`, [wl("Wert", neg ? "Das Integral ist der Flächeninhalt mit negativem Vorzeichen." : "Das Integral ist gleich dem Flächeninhalt.", `\\int_{${tx(x1)}}^{${tx(x2)}}f(x)\\,\\mathrm{d}x=${neg ? "-" : ""}${tx(A)}`)]);
  return { context: `tf1 ${neg ? "unter" : "ober"}`, intro, steps: [s1, s2] };
}

const NAMES4 = ["a", "b", "c", "d"];

function tfL2(rng: Rng): Draft {
  const g = retry(() => {
    const rs = [...new Set([-3, -2, -1, 0, 1, 2, 3, 4].sort(() => rng() - 0.5).slice(0, 4))].sort((p, q) => p - q);
    return rs.length === 4 ? rs : null;
  });
  const rs = g;
  const kPos = coin(rng);
  // k > 0 : Intervalle (r1,r2) −, (r2,r3) +, (r3,r4) −
  const signs = kPos ? [-1, 1, -1] : [1, -1, 1];
  const As = [0, 1, 2].map(() => pick(rng, [1, 2, 3, 4, 5, 6, 1.5, 2.5]));
  const poly = fromRoots(rs);
  const probe = Array.from({ length: 81 }, (_, i) => Math.abs(fxVal(fxPoly(poly), rs[0] + ((rs[3] - rs[0]) * i) / 80)));
  const scale = (kPos ? 1 : -1) * (4 / Math.max(...probe));
  const f = fxPoly(poly.map((c) => c * scale));
  const fn = (x: number) => fxVal(f, x);
  // außerhalb der Nullstellen wächst das Polynom stark: für das Fenster nur den gezeichneten Bereich abtasten
  const fnWin = (x: number) => (x < rs[0] - 1e-9 || x > rs[3] + 1e-9 ? NaN : fn(x));
  const win = windowForArea({ fns: [fnWin], from: rs[0], to: rs[3], roots: rs });
  const coordC: Content = {
    t: "coord", ...win, graphs: [{ fn: fxFn(f), label: "f" }],
    areas: [0, 1, 2].map((i) => areasFor(f, undefined, rs[i], rs[i + 1], areaName(i + 1))),
    points: rs.map((r, i) => ({ at: [r, 0] as [number, number], label: NAMES4[i] })),
  };
  const intro: Content[] = [text(`Der Graph von f hat die Nullstellen a, b, c und d (Skizze, nicht maßstäblich). Die Flächeninhalte sind A₁ = ${t(As[0])} ${FE}, A₂ = ${t(As[1])} ${FE} und A₃ = ${t(As[2])} ${FE}.`), coordC];
  const signed = [0, 1, 2].map((i) => signs[i] * As[i]);
  const ivs: [number, number][] = [[0, 1], [1, 2], [2, 3], [0, 2], [1, 3], [0, 3]];
  const chosen = shuffle(rng, ivs).slice(0, 4).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const valOf = (iv: [number, number]) => rq(signed.slice(iv[0], iv[1]).reduce((s, v) => s + v, 0));
  const absOf = (iv: [number, number]) => rq(As.slice(iv[0], iv[1]).reduce((s, v) => s + v, 0));
  const ivTex = (iv: [number, number]) => `\\int_{${NAMES4[iv[0]]}}^{${NAMES4[iv[1]]}}f(x)\\,\\mathrm{d}x`;
  const table: Content = {
    t: "table", head: [["Integral"], ["Wert"]],
    rows: chosen.map((iv, i) => [[`$${ivTex(iv)}$`], [num(valOf(iv), { decimal: true, signed: true, width: 5, mistakes: [mk(absOf(iv), "Die Fläche unterhalb der Achse zählt beim Integral negativ.", "Du hast die Flächeninhalte addiert, ohne auf die Lage zur Achse zu achten.", "tf.betraege", { tag: "Beträge addiert", rule: "Beim Integral zählen Flächen unterhalb der Achse negativ.", next: "Addiere die Teilintegrale mit ihren Vorzeichen.", row: i, short: "Unterhalb der Achse negativ." }), mk(rq(-valOf(iv)), "Das Vorzeichen stimmt nicht: Oberhalb positiv, unterhalb negativ.", "Du hast die Vorzeichen vertauscht.", "tf.vorzeichen", { tag: "Vorzeichen vertauscht", rule: "Oberhalb der Achse positiv, unterhalb negativ.", next: "Drehe die Vorzeichen der Teilintegrale um.", row: i, short: "Oberhalb positiv, unterhalb negativ." })].filter((mm) => Math.abs(mm.value - valOf(iv)) > 1e-9) })]]),
  };
  const s1 = hr(step("Bestimme den Wert jedes Integrals. Achte auf die Lage der Flächen zur Achse.", [table], `Die Flächeninhalte sind ${t(As[0])}, ${t(As[1])} und ${t(As[2])} ${FE}. Welche liegen unterhalb der Achse?`, `Werte: ${chosen.map((iv) => t(valOf(iv))).join("; ")}.`,
    chosen.map((iv) => wl(`von ${NAMES4[iv[0]]} bis ${NAMES4[iv[1]]}`, "Die Teilflächen zwischen den Grenzen werden mit Vorzeichen addiert.", `${ivTex(iv)}=${sumTex(signed.slice(iv[0], iv[1]), "").replace(/\\,/g, "")}`))), `In der ersten Zeile zählst du ${[0, 1, 2].slice(chosen[0][0], chosen[0][1]).map((i) => `${areaName(i + 1)} ${signs[i] > 0 ? "positiv" : "negativ"}`).join(", ")} zusammen.`);
  const aFull = rq(As.reduce((s, v) => s + v, 0)), iFull = rq(signed.reduce((s, v) => s + v, 0));
  const s2 = hr(step("Wie groß ist der Flächeninhalt der gesamten gefärbten Fläche von a bis d?", [{ t: "text", parts: ["Flächeninhalt: ", num(aFull, { decimal: true, signed: false, width: 5, mistakes: Math.abs(iFull - aFull) > 1e-9 ? [mk(iFull, "Das ist der Wert des Integrals von a bis d. Der Flächeninhalt zählt alle drei Teile positiv.", "Du hast die Teile mit Vorzeichen addiert. Das ergibt das Integral, nicht den Flächeninhalt.", "tf.integral-statt-flaeche", { tag: "Integral statt Fläche", rule: "Der Flächeninhalt addiert alle Teilflächen positiv.", next: "Addiere die Beträge der Teilintegrale.", row: 0, short: "Fläche: alle Teile positiv." })] : [] }), ` ${FE}`] }],
    `Die drei Flächeninhalte stehen in der Angabe. Welche Summe ergibt die gesamte Fläche?`, `Der Flächeninhalt ist ${t(aFull)} ${FE}.`, [wl("Flächeninhalt", "Alle Teilflächen werden als Beträge addiert.", `A=A_{1}+A_{2}+A_{3}=${tx(As[0])}+${tx(As[1])}+${tx(As[2])}=${tx(aFull)}`)]), `Der erste Flächeninhalt ist ${t(As[0])} ${FE}. Welche Summe ergeben alle drei Flächeninhalte?`);
  return { context: `tf2 ${kPos ? "k+" : "k-"}`, intro, steps: [s1, s2] };
}

function tfL3(rng: Rng): Draft {
  const odd = coin(rng);
  const a = pick(rng, [2, 3, 4, 5]);
  const A = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 1.5, 2.5]);
  const f = odd ? fxPoly([0, a * a / 8, 0, -1 / 8]) : fxPoly([a * a / 8, 0, -1 / 8]);
  const fn = (x: number) => fxVal(f, x);
  const win = windowForArea({ fns: [fn], from: -a, to: a, roots: odd ? [-a, 0, a] : [-a, a] });
  const coordC: Content = { t: "coord", ...win, graphs: [{ fn: fxFn(f), label: "f" }], areas: [areasFor(f, undefined, -a, 0, "A₁"), areasFor(f, undefined, 0, a, "A₂")] };
  const intro: Content[] = [text(`Der Graph von f ist ${odd ? "punktsymmetrisch zum Ursprung" : "achsensymmetrisch zur y-Achse"} (Skizze, nicht maßstäblich). Es gilt $\\int_{0}^{${tx(a)}}f(x)\\,\\mathrm{d}x=${tx(A)}$.`), coordC];
  const left = odd ? -A : A, whole = odd ? 0 : 2 * A;
  const s1 = hr(step(`Wie groß ist $\\int_{${tx(-a)}}^{0}f(x)\\,\\mathrm{d}x$?`, [{ t: "text", parts: [`$\\int_{${tx(-a)}}^{0}f(x)\\,\\mathrm{d}x$ = `, num(left, { decimal: true, signed: true, width: 5, mistakes: [mk(-left, odd ? "Bei Punktsymmetrie liegt die linke Fläche unterhalb der Achse: Das Integral ist negativ." : "Bei Achsensymmetrie liegt die linke Fläche genauso wie die rechte oberhalb der Achse: Das Integral ist positiv.", "Das Vorzeichen passt nicht zur Symmetrie.", "tf.symmetrie-vorzeichen", { tag: "Vorzeichen", rule: odd ? "Bei Punktsymmetrie ist das linke Integral das Negative des rechten." : "Bei Achsensymmetrie sind die Integrale links und rechts gleich.", next: "Nutze die Symmetrie für das Vorzeichen.", row: 0, short: odd ? "Punktsymmetrie: links gegenläufig." : "Achsensymmetrie: links gleich." })] })] }],
    `Der Graph ist ${odd ? "punktsymmetrisch" : "achsensymmetrisch"}. Was folgt daraus für den Wert des linken Integrals?`, `Der Wert ist ${t(left)}.`,
    [wl("Symmetrie", odd ? "Bei Punktsymmetrie ist das Integral über das linke Stück das Negative des rechten." : "Bei Achsensymmetrie sind die Integrale über das linke und das rechte Stück gleich.", odd ? `\\int_{${tx(-a)}}^{0}f(x)\\,\\mathrm{d}x=-\\int_{0}^{${tx(a)}}f(x)\\,\\mathrm{d}x=-${tx(A)}` : `\\int_{${tx(-a)}}^{0}f(x)\\,\\mathrm{d}x=\\int_{0}^{${tx(a)}}f(x)\\,\\mathrm{d}x=${tx(A)}`)]), `${odd ? "Drehst du A₂ um den Ursprung" : "Spiegelst du A₂ an der y-Achse"}, landet es auf A₁. Liegt A₁ dann über oder unter der Achse?`);
  const s2 = hr(step(`Wie groß ist $\\int_{${tx(-a)}}^{${tx(a)}}f(x)\\,\\mathrm{d}x$?`, [{ t: "text", parts: [`$\\int_{${tx(-a)}}^{${tx(a)}}f(x)\\,\\mathrm{d}x$ = `, num(whole, { decimal: true, signed: true, width: 5, mistakes: [mk(rq(2 * A), "Beim Integral zählen Stücke unterhalb der Achse negativ: Sie heben die oberen auf.", "Du hast beide Flächeninhalte addiert.", "tf.betraege", { tag: "Beträge addiert", rule: "Beim Integral zählen Stücke unterhalb der Achse negativ.", next: "Addiere beide Teilintegrale mit Vorzeichen.", row: 0, short: "Integral: unterhalb negativ." }), mk(A, "Das ist nur das rechte Stück. Addiere beide Teile mit Vorzeichen.", "Du hast nur ein Teilintegral genommen.", "tf.nur-ein-teil", { tag: "nur ein Teil", rule: "Das Integral über beide Hälften ist die Summe der Teilintegrale.", next: "Addiere auch das linke Teilintegral.", row: 0, short: "Beide Teile addieren." })].filter((mm) => Math.abs(mm.value - whole) > 1e-9) })] }],
    `Die Teilintegrale links und rechts sind ${odd ? "gegenläufig" : "gleich"}. Was ergibt ihre Summe?`, `Der Wert ist ${t(whole)}.`, [wl("Summe", "Die Integrale über beide Hälften werden addiert.", `\\int_{${tx(-a)}}^{${tx(a)}}f(x)\\,\\mathrm{d}x=${sumTex([left, A], "").replace(/\\,/g, "")}`)]), `Das linke Teilintegral ist ${t(left)}. Wie groß ist das rechte, und was ergibt die Summe?`);
  const opts = [`${t(2 * A)} ${FE}`, "0 FE", `${t(A)} ${FE}`, `${t(4 * A)} ${FE}`];
  const s3 = step("Wie groß ist der Flächeninhalt der gesamten gefärbten Fläche?", [mcq(rng, { text: opts[0] }, [
    { text: opts[1], message: "Das Integral kann 0 sein, die gefärbte Fläche aber nicht: Beide Teile zählen als Fläche.", why: "Du hast den Wert des Integrals als Flächeninhalt gedeutet.", tag: "Integral statt Fläche", short: "Fläche: beide Teile positiv.", row: 0 } as Opt,
    { text: opts[2], message: "Das ist nur eine der beiden gleich großen Flächen.", why: "Du hast nur einen Teil gezählt.", tag: "nur ein Teil", short: "Beide Teile zählen.", row: 0 } as Opt,
    { text: opts[3], message: "Der Flächeninhalt ist die Summe der beiden Teilflächen, nicht das Vierfache.", why: "Du hast zu oft verdoppelt.", tag: "zu groß", short: "A₁ + A₂.", row: 0 } as Opt,
  ], 4)], `Beide Hälften haben den Inhalt ${t(A)} ${FE}. Zählen beim Flächeninhalt beide positiv?`, `Der Flächeninhalt ist ${t(2 * A)} ${FE}.`, [wl("Fläche", "Beide Teilflächen haben den Inhalt A und zählen positiv.", `A_{\\text{ges}}=A_{1}+A_{2}=${tx(A)}+${tx(A)}=${tx(2 * A)}`)]);
  return { context: `tf3 ${odd ? "punkt" : "achse"}`, intro, steps: [s1, s2, s3] };
}

export const k12K3aPart2b: BlockDef[] = [
  { id: "integral-schreibweise", levels: ALL, generate: schreibweise },
  { id: "integral-geometrisch", levels: ALL, generate: geometrisch },
  { id: "integral-teilflaechen", levels: ALL, generate: teilflaechen },
];
