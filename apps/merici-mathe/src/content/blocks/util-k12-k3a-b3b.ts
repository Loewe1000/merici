// Jahrgang 12/13 · Kapitel 3.3 (Agent A), Teil 2: hauptsatz-graph-f-und-stammfkt, hauptsatz-begruendung, hauptsatz-sachkontext,
// integral-obere-grenze, hauptsatz-integral-vs-stammfkt.

import type { BlockDef, Content, Level, Rng, Step } from "../types";
import {
  coin, collect, dFx, fx, fxFn, fxInp, fxPoly, fxTex, fxVal, lnConst, qTex, mcq, mcqMulti, mk, mn, num, pick, randInt, retry, rq, shuffle, step, t, term, text, tPolyOf, tx, windowFor, wl,
  type Draft, type Fx, type Opt,
} from "./util-k12-k2";
import { al, fxSubTex, windowForArea } from "./util-k12-k3a";
import { iFx } from "./util-k12-k3";
import { KEY_E, KEY_P, mathLine, slotMath, tf as tfBase } from "./util-k12-k2a";
import type { Keys } from "./util-k12-k2a";

const ALL: Level[] = [1, 2, 3];
/** Term-Feld mit fester Breite (verrät die Länge der Lösung nicht) */
const tf: typeof tfBase = (answer, keys, mistakes, extra) => tfBase(answer, keys, mistakes, { width: 16, ...extra });
/** Schritt mit zweitem Tipp (nach dem ersten Fehler) */
const hr = (s: Step, hintRetry: string): Step => ({ ...s, hintRetry });
/** Höchstes Polynomglied von f: Hochzahl und Faktor */
const topTerm = (f: Fx): { j: number; c: number } | null => {
  let out: { j: number; c: number } | null = null;
  for (const t0 of f) {
    if (t0.u !== "poly") continue;
    for (let j = t0.m.length - 1; j >= 0; j--) if (rq(t0.c * t0.m[j]) !== 0) { if (out === null || j > out.j) out = { j, c: t0.c * t0.m[j] }; break; }
  }
  return out;
};

// ===========================================================================
// hauptsatz-graph-f-und-stammfkt

const quadF = (a: number, x1: number, x2: number): Fx => fxPoly([a * x1 * x2, -a * (x1 + x2), a]);

function graphFS(level: Level, rng: Rng): Draft {
  if (level === 1) return gfL1(rng);
  if (level === 2) return gfL2(rng);
  return gfL3(rng);
}

function gfL1(rng: Rng): Draft {
  const { x1, x2, a } = retry(() => {
    const x1 = randInt(rng, -4, 1);
    const x2 = x1 + pick(rng, [2, 3, 4, 5]);
    return x2 <= 4 ? { x1, x2, a: pick(rng, [1, 1, 2, -1, -1, -2, 0.5, -0.5]) } : null;
  });
  const f = quadF(a, x1, x2);
  const win = windowForArea({ fns: [(x) => fxVal(f, x)], from: x1, to: x2, roots: [x1, x2] });
  const intro: Content[] = [text("Der Graph zeigt die Funktion f. F ist eine Stammfunktion von f."), { t: "coord", ...win, graphs: [{ fn: fxFn(f), label: "f" }] }];
  const mid = (x1 + x2) / 2;
  const fixOf: Record<string, { rule: string; next: string }> = {
    vertauscht: { rule: "x₁ ist die kleinere, x₂ die größere Nullstelle.", next: "Ordne die Stellen der Größe nach." },
    "Scheitel statt Nullstelle": { rule: "Waagerechte Tangenten von F liegen an den Nullstellen von f.", next: "Suche die Nullstellen von f, nicht den Scheitel." },
  };
  const mis = (v: number, msg: string, why: string, tag: string) => mk(v, msg, why, "gf." + tag, { tag, ...fixOf[tag], row: 0, short: "Waagerechte Tangente von F: f(x) = 0." });
  const slot = (v: number, other: number) => num(v, { decimal: false, signed: true, mistakes: [mis(other, "x₁ ist die kleinere der beiden Stellen, x₂ die größere.", "Du hast die beiden Stellen vertauscht.", "vertauscht"), ...(Number.isInteger(mid) ? [mis(mid, "Dort hat f eine Extremstelle. Gesucht sind die Nullstellen von f.", "Du hast die Stelle des Scheitels von f abgelesen.", "Scheitel statt Nullstelle")] : [])].filter((m) => m.value !== v) });
  const s1 = step("An welchen Stellen hat der Graph jeder Stammfunktion F eine waagerechte Tangente? Es ist x₁ < x₂.", [{ t: "math", tex: "x_{1}=\\slot{0},\\qquad x_{2}=\\slot{1}", slots: [slot(x1, x2), slot(x2, x1)] }],
    `F′(x) = f(x). Wo schneidet der Graph von $f$ die x-Achse?`, `F hat bei x₁ = ${t(x1)} und x₂ = ${t(x2)} waagerechte Tangenten.`,
    [wl("Steigung von F", "Die Steigung von F an der Stelle x ist f(x). Waagerechte Tangente heißt Steigung 0, also f(x) = 0.", `F'(x)=f(x)=0\\ \\Rightarrow\\ x=${tx(x1)}\\ \\text{oder}\\ x=${tx(x2)}`)]);
  const falling = a > 0;
  const s2 = step(`Wie verläuft F auf dem Intervall ]${t(x1)}; ${t(x2)}[?`, [{ t: "text", parts: [`Auf ]${t(x1)}; ${t(x2)}[ ist F `, { gap: "select", options: ["steigend", "fallend"], answer: falling ? 1 : 0, mistakes: [{ option: falling ? 0 : 1, message: falling ? "Zwischen den Nullstellen liegt der Graph von f unterhalb der x-Achse: f ist negativ, also fällt F." : "Zwischen den Nullstellen liegt der Graph von f oberhalb der x-Achse: f ist positiv, also steigt F.", why: "Das Vorzeichen von f bestimmt die Steigung von F.", tag: "Richtung vertauscht", short: "f < 0: F fällt; f > 0: F steigt.", row: 0 }] }, "."] }],
    `Zwischen x = ${t(x1)} und x = ${t(x2)}: Liegt $f$ über oder unter der x-Achse?`, `Dort ist f ${falling ? "negativ" : "positiv"}, also ${falling ? "fällt" : "steigt"} F.`,
    [wl("Vorzeichen von f", `Auf ]${t(x1)}; ${t(x2)}[ liegt der Graph von f ${falling ? "unterhalb" : "oberhalb"} der x-Achse.`, `f(x)${falling ? "<" : ">"}0\\ \\text{auf}\\ \\left]${tx(x1)};${tx(x2)}\\right[\\ \\Rightarrow\\ F\\ \\text{${falling ? "fällt" : "steigt"}}`)]);
  return { context: `gf1 a=${a}`, intro, steps: [s1, s2] };
}

function gfL2(rng: Rng): Draft {
  const dbl = coin(rng, 0.25);
  const g = retry(() => {
    const x1 = randInt(rng, -2, 0);
    const x2 = x1 + pick(rng, [2, 3, 4]);
    if (x2 > 3) return null;
    const a = pick(rng, [1, 1, -1, -1, 2, -2]);
    const f = dbl ? fxPoly([a * x1 * x1, -2 * a * x1, a]) : quadF(a, x1, x2);
    const F = iFx(f);
    const c = coin(rng) ? pick(rng, [-2, -1, 1, 2]) : 0;
    const Fc = collect(fx(...F, tPolyOf(c, [1])));
    const negF = collect(fx(...F.map((tt) => ({ ...tt, c: -tt.c }))));
    const fns = [Fc, f, dFx(f), negF];
    const xs = Array.from({ length: 25 }, (_, i) => -3 + i * 0.25);
    const val = fns.map((h) => xs.map((x) => fxVal(h, x)));
    const shiftFree = (p: number[], q: number[]) => { const d = p.map((v, i) => v - q[i]); const m = d.reduce((s, v) => s + v, 0) / d.length; return d.some((v) => Math.abs(v - m) > 0.15); };
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (!shiftFree(val[i], val[j])) return null;
    if (val.some((v) => v.some((y) => Math.abs(y) > 10))) return null;
    return { x1, x2, a, f, F, Fc, negF, fns };
  });
  const { x1, x2, a, f, fns } = g;
  const win = windowFor({ xMin: -3, xMax: 3, fns: fns.map((h) => (x: number) => fxVal(h, x)), cap: 12, minSpan: 4 });
  const order = shuffle(rng, [0, 1, 2, 3]);
  const names = ["A", "B", "C", "D"];
  const cards: Content[] = order.map((i) => ({ t: "coord", ...win, graphs: [{ fn: fxFn(fns[i]) }] }));
  const rightIdx = order.indexOf(0);
  const wrongMsg = [
    null,
    { message: "Das ist f selbst. Gesucht ist ein Graph, dessen Steigung überall f(x) ist.", why: "Du hast den Graphen von f gewählt.", tag: "f statt F" },
    { message: "Das ist die Ableitung von f. F ist die Funktion, die abgeleitet f ergibt: Sie hat einen höheren Grad als f.", why: "Du hast den Graphen von f′ gewählt.", tag: "f′ statt F" },
    { message: "Wo f positiv ist, muss F steigen. Bei diesem Graphen ist es umgekehrt.", why: "Der Graph verläuft gespiegelt: Steigen und Fallen sind vertauscht.", tag: "gespiegelt" },
  ];
  const intro: Content[] = [text("Der Graph zeigt die Funktion f."), { t: "coord", ...win, graphs: [{ fn: fxFn(f), label: "f" }] }];
  const s1 = step("Welcher Graph gehört zu einer Stammfunktion von f?", [{
    t: "choice", options: names, answer: [rightIdx], cards,
    mistakes: order.flatMap((i, pos) => (i === 0 ? [] : [{ option: pos, message: wrongMsg[i]!.message, why: wrongMsg[i]!.why, tag: wrongMsg[i]!.tag, short: "Die Steigung von F ist f(x).", row: 0 }])),
  }], `Wo ist $f$ positiv, wo negativ? Welche Steigung muss der Graph von F dort haben?`, `Graph ${names[rightIdx]} passt zu einer Stammfunktion von f.`,
    [wl("Vorzeichen von f", dbl ? `f ist nie ${a > 0 ? "negativ" : "positiv"} und hat bei x = ${t(x1)} eine Nullstelle ohne Vorzeichenwechsel.` : `f wechselt bei x = ${t(x1)} und x = ${t(x2)} das Vorzeichen.`), wl("Folgerung", dbl ? "F ist überall monoton und hat bei dieser Stelle eine waagerechte Tangente (Sattelstelle)." : "An diesen Stellen hat F waagerechte Tangenten; dazwischen steigt oder fällt F je nach Vorzeichen von f.")]);
  let s2;
  if (dbl) {
    s2 = step(`Was hat F bei x = ${t(x1)}?`, [{ t: "text", parts: [`Bei x = ${t(x1)} hat F `, { gap: "select", options: ["eine Extremstelle", "eine Sattelstelle", "weder noch"], answer: 1, mistakes: [{ option: 0, message: "f wechselt dort das Vorzeichen nicht: F steigt (bzw. fällt) auf beiden Seiten.", why: "Eine Extremstelle von F braucht einen Vorzeichenwechsel von f.", tag: "Extremstelle", short: "Kein Vorzeichenwechsel: keine Extremstelle.", row: 0 }, { option: 2, message: "F hat dort eine waagerechte Tangente, da f(" + t(x1) + ") = 0 ist.", why: "Die Steigung von F ist dort 0.", tag: "keine besondere Stelle", short: "f(x) = 0: waagerechte Tangente.", row: 0 }] }, "."] }],
      `Bei x = ${t(x1)} ist f(x) = 0. Wechselt f dort das Vorzeichen?`, `f hat bei x = ${t(x1)} eine Nullstelle ohne Vorzeichenwechsel: F hat dort eine Sattelstelle.`, [wl("Sattelstelle", "f(x₀) = 0 und kein Vorzeichenwechsel von f: waagerechte Tangente ohne Extremum.")]);
  } else {
    const wantMax = coin(rng);
    // a > 0: f von + nach − bei x1 (Maximum von F), von − nach + bei x2 (Minimum); a < 0: umgekehrt
    const xMax = a > 0 ? x1 : x2, xMin = a > 0 ? x2 : x1;
    const ans = wantMax ? xMax : xMin, other = wantMax ? xMin : xMax;
    s2 = step(`Bei welcher Stelle hat F ein ${wantMax ? "Maximum" : "Minimum"}?`, [{ t: "text", parts: [`F hat bei x = `, num(ans, { decimal: false, signed: true, mistakes: [mk(other, `Dort wechselt f das Vorzeichen von ${wantMax ? "− nach +" : "+ nach −"}: F hat dort ein ${wantMax ? "Minimum" : "Maximum"}.`, "Du hast die andere Extremstelle genommen.", "gf.max-min", { tag: "Maximum und Minimum vertauscht", rule: "Maximum: f wechselt von + nach −; Minimum: von − nach +.", next: "Prüfe die Richtung des Vorzeichenwechsels von f.", row: 0, short: "Max: f wechselt von + nach −." })] }), ` ein ${wantMax ? "Maximum" : "Minimum"}.`] }],
      `f wechselt bei beiden Nullstellen das Vorzeichen. In welche Richtung jeweils?`, `Bei x = ${t(ans)}.`,
      [wl("Vorzeichen von f", a > 0 ? `f ist positiv für x < ${t(x1)}, negativ auf ]${t(x1)}; ${t(x2)}[ und positiv für x > ${t(x2)}.` : `f ist negativ für x < ${t(x1)}, positiv auf ]${t(x1)}; ${t(x2)}[ und negativ für x > ${t(x2)}.`, `f\\ \\text{wechselt bei}\\ x=${tx(x1)}\\ \\text{von}\\ ${a > 0 ? "+\\ \\text{nach}\\ -" : "-\\ \\text{nach}\\ +"},\\ \\text{bei}\\ x=${tx(x2)}\\ \\text{von}\\ ${a > 0 ? "-\\ \\text{nach}\\ +" : "+\\ \\text{nach}\\ -"}`), wl("Folgerung", `F hat bei x = ${t(xMax)} ein Maximum und bei x = ${t(xMin)} ein Minimum.`)]);
  }
  return { context: `gf2 ${dbl ? "doppelt" : "einfach"} a=${a}`, intro, steps: [s1, s2] };
}

function gfL3(rng: Rng): Draft {
  const p = pick(rng, [1, 2, -1, -2]);
  const f = fxPoly([-3 * p, 0, 3 * p]);
  const F = fxPoly([0, -3 * p, 0, p]);
  const win = windowFor({ xMin: -3, xMax: 3, fns: [(x) => fxVal(f, x)], cap: 8, minSpan: 4 });
  const half = 4 * Math.abs(p) + 2;
  const dwin = { xMin: -3, xMax: 3, yMin: -half, yMax: half, yStep: 2 };
  const intro: Content[] = [text("Der Graph zeigt die Funktion f."), { t: "coord", ...win, graphs: [{ fn: fxFn(f), label: "f" }] }];
  const s1 = step("Zeichne den Graphen einer Stammfunktion F von f. Die Lage in y-Richtung ist beliebig.", [{ t: "coord", ...dwin, draw: [{ gap: "curve", kind: "poly", label: "F", answer: { fn: fxFn(F) }, xs: [-2, -1, 1, 2], upToShift: true }] }],
    `$f$ hat Nullstellen bei x = −1 und x = 1 und liegt dazwischen ${p > 0 ? "unterhalb" : "oberhalb"} der Achse. Steigt oder fällt F in diesem Bereich?`, `F ist eine Funktion dritten Grades, zum Beispiel F(x) = ${p === 1 ? "" : p === -1 ? "−" : p}x³ ${p > 0 ? "−" : "+"} ${3 * Math.abs(p)}x.`.replace("= x³ − 3", "= x³ − 3"),
    [wl("Waagerechte Tangenten", "Die Nullstellen von f sind die Stellen mit waagerechter Tangente von F.", `f(x)=${fxTex(f)}=0\\ \\Rightarrow\\ x=-1\\ \\text{oder}\\ x=1`), wl("Verlauf", p > 0 ? "f > 0 für x < −1, f < 0 auf ]−1; 1[ und f > 0 für x > 1: F steigt, fällt, steigt." : "f < 0 für x < −1, f > 0 auf ]−1; 1[ und f < 0 für x > 1: F fällt, steigt, fällt."), wl("Musterlösung", "Eine mögliche Stammfunktion (jede Verschiebung in y-Richtung ist ebenso richtig):", `F(x)=${fxTex(F)}`)]);
  const up = p > 0;
  const stm: { text: string; truth: boolean; msg: string }[] = [
    { text: `F(1) − F(−1) ist ${up ? "negativ" : "positiv"}.`, truth: true, msg: `Auf ]−1; 1[ ist f ${up ? "negativ: F fällt" : "positiv: F steigt"}, also ist F(1) − F(−1) ${up ? "negativ" : "positiv"}.` },
    { text: `F(1) − F(−1) ist ${up ? "positiv" : "negativ"}.`, truth: false, msg: `Auf ]−1; 1[ ist f ${up ? "negativ: F fällt" : "positiv: F steigt"}, also hat F(1) − F(−1) das andere Vorzeichen.` },
    { text: "F hat bei x = 0 eine Wendestelle.", truth: true, msg: "f hat bei x = 0 eine Extremstelle: F wechselt dort die Krümmung." },
    { text: `F hat bei x = 1 ein ${up ? "Minimum" : "Maximum"}.`, truth: true, msg: `f wechselt bei x = 1 von ${up ? "− nach +" : "+ nach −"}: F hat dort ein ${up ? "Minimum" : "Maximum"}.` },
    { text: `F hat bei x = 1 ein ${up ? "Maximum" : "Minimum"}.`, truth: false, msg: `f wechselt bei x = 1 von ${up ? "− nach +" : "+ nach −"}: F hat dort ein ${up ? "Minimum" : "Maximum"}.` },
    { text: `F hat bei x = −1 ein ${up ? "Maximum" : "Minimum"}.`, truth: true, msg: `f wechselt bei x = −1 von ${up ? "+ nach −" : "− nach +"}: F hat dort ein ${up ? "Maximum" : "Minimum"}.` },
    { text: `F ist auf ]−1; 1[ ${up ? "steigend" : "fallend"}.`, truth: false, msg: `f ist dort ${up ? "negativ: F fällt" : "positiv: F steigt"}.` },
    { text: `F ist auf ]−1; 1[ ${up ? "fallend" : "steigend"}.`, truth: true, msg: `f ist dort ${up ? "negativ: F fällt" : "positiv: F steigt"}.` },
    { text: "F ist auf ganz ℝ steigend.", truth: false, msg: "f hat Nullstellen mit Vorzeichenwechsel: F steigt nicht überall." },
    { text: "F hat bei x = 0 einen Hochpunkt.", truth: false, msg: "Bei x = 0 hat f ein Extremum, aber F hat dort keinen Hoch- oder Tiefpunkt (f(0) ≠ 0)." },
  ];
  const mk2 = (s: (typeof stm)[number], right: boolean): Opt => ({ text: s.text, message: s.msg, why: right ? "Die Aussage folgt aus dem Verlauf von f." : "Die Aussage passt nicht zum Verlauf von f.", tag: right ? "Aussage übersehen" : "Aussage falsch", short: "Aus f auf F schließen.", row: 0 });
  const mc = mcqMulti(rng, stm.filter((s) => s.truth).map((s) => mk2(s, true)), stm.filter((s) => !s.truth).map((s) => mk2(s, false)), 4, 1, 3)!;
  const s2 = step("Welche Aussagen über F stimmen?", [mc], "Prüfe die Aussagen bei x = −1, x = 0 und x = 1. Wo wechselt $f$ das Vorzeichen?", "Aus dem Graphen von f folgt der Verlauf von F.", [wl("Schluss von f auf F", "Vorzeichen von f: Monotonie von F; Nullstellen mit Vorzeichenwechsel: Extremstellen von F; Extremstellen von f: Wendestellen von F.")]);
  return { context: `gf3 p=${p}`, intro, steps: [s1, s2] };
}

// ===========================================================================
// hauptsatz-begruendung

interface BG { id: string; subj: string; F: string; f: string; Fdesc: string; fname: string; wrongNames: string[]; change: string; wrongChange: string[]; tu: string }
const BGS: BG[] = [
  { id: "kugel", subj: "Eine Kugel rollt auf einer Geraden.", F: "s", f: "v", Fdesc: "den Ort der Kugel", fname: "Geschwindigkeit", wrongNames: ["Beschleunigung", "Wegstrecke"], change: "Ortsänderung", wrongChange: ["Anfangsort", "Endgeschwindigkeit"], tu: "s" },
  { id: "auto", subj: "Ein Auto fährt auf einer Landstraße.", F: "s", f: "v", Fdesc: "die Position des Autos", fname: "Geschwindigkeit", wrongNames: ["Beschleunigung", "Wegstrecke"], change: "Ortsänderung", wrongChange: ["Startposition", "Endgeschwindigkeit"], tu: "h" },
  { id: "tank", subj: "In einen Tank fließt Wasser.", F: "V", f: "r", Fdesc: "den Tankinhalt", fname: "Zuflussrate", wrongNames: ["Tankgröße", "Füllstand"], change: "Änderung des Tankinhalts", wrongChange: ["Anfangsinhalt", "Zuflussrate"], tu: "min" },
  { id: "wasser", subj: "In einem Becken steigt der Wasserstand.", F: "h", f: "z", Fdesc: "den Wasserstand", fname: "Anstiegsgeschwindigkeit", wrongNames: ["Wassermenge", "Anfangshöhe"], change: "Änderung des Wasserstands", wrongChange: ["Anfangswasserstand", "Endhöhe"], tu: "min" },
  { id: "halle", subj: "In eine Halle strömen Besucher.", F: "N", f: "b", Fdesc: "die Besucherzahl", fname: "Besucherrate", wrongNames: ["Eintrittspreis", "Hallengröße"], change: "Änderung der Besucherzahl", wrongChange: ["Anfangsbesucherzahl", "Besucherrate"], tu: "h" },
];

function begruendung(level: Level, rng: Rng): Draft {
  if (level === 1) return bgL1(rng);
  if (level === 2) return bgL2(rng);
  return bgL3(rng);
}

function selGap(rng: Rng, right: string, wrongs: string[], mistakes?: { text: string; message: string; why: string; tag: string; short: string }[]): { gap: "select"; options: string[]; answer: number; mistakes?: { option: number; message: string; why: string; tag: string; short: string; row: number }[] } {
  const options = shuffle(rng, [right, ...wrongs]);
  const ms = (mistakes ?? []).map((m) => ({ option: options.indexOf(m.text), message: m.message, why: m.why, tag: m.tag, short: m.short, row: 0 })).filter((m) => m.option >= 0);
  return { gap: "select", options, answer: options.indexOf(right), ...(ms.length ? { mistakes: ms } : {}) };
}

function bgL1(rng: Rng): Draft {
  const c = pick(rng, BGS);
  const g1 = selGap(rng, c.fname, c.wrongNames, [{ text: c.wrongNames[0], message: `„${c.wrongNames[0]}“ passt nicht: ${c.f}(t) ist die Änderungsrate von ${c.F}(t).`, why: `${c.f}(t) ist die Ableitung von ${c.F}(t), also die Änderungsrate.`, tag: "Ableitung verwechselt", short: "f ist die Rate von F." }]);
  const g2 = selGap(rng, `${c.f}(t)`, [`${c.F}(t)`, `${c.f}′(t)`], [{ text: `${c.F}(t)`, message: `${c.F}(t) ist die Größe selbst. Ihre Ableitung ist die Rate.`, why: "Die Ableitung von F ist nicht F.", tag: "F statt f", short: "F′ = f." }, { text: `${c.f}′(t)`, message: `${c.f}′(t) ist die Ableitung von ${c.f}. Gesucht ist die Ableitung von ${c.F}.`, why: "Die Ableitung wurde einmal zu oft gebildet.", tag: "zweite Ableitung", short: "F′ = f." }]);
  const g3 = selGap(rng, c.change, c.wrongChange, [{ text: c.wrongChange[0], message: "Die Fläche unter dem Graphen von f beschreibt eine Änderung, keinen Anfangswert.", why: "Der Anfangswert steht nicht im Graphen der Rate.", tag: "Anfangswert", short: "Fläche = Änderung." }]);
  const intro: Content[] = [text(`${c.subj} ${c.F}(t) beschreibt ${c.Fdesc} zur Zeit t in ${c.tu}.`)];
  const s1 = step("Ergänze den Text.", [{ t: "text", parts: [`${c.f}(t) ist die `, g1, `. Es gilt ${c.F}′(t) = `, g2, `. Die Fläche unter dem Graphen von ${c.f} ist die `, g3, "."] }],
    `${c.F}(t) beschreibt ${c.Fdesc} zur Zeit t. Wie heißt die Größe, die angibt, wie schnell sich ${c.F}(t) ändert?`, `${c.f}(t) ist die ${c.fname}; ${c.F}′(t) = ${c.f}(t); die Fläche ist die ${c.change}.`,
    [wl("Rate und Größe", `${c.f}(t) ist die ${c.fname} und die Ableitung von ${c.F}(t).`, `${c.F}'(t)=${c.f}(t)`), wl("Fläche", `Die Fläche unter dem Graphen von ${c.f} ist die ${c.change}.`, `\\int_{a}^{b}${c.f}(t)\\,\\mathrm{d}t=${c.F}(b)-${c.F}(a)`)]);
  return { context: `bg1 ${c.id}`, intro, steps: [s1] };
}

function bgL2(rng: Rng): Draft {
  const c = pick(rng, BGS);
  const a = pick(rng, [0, 1, 2, 3]), b = a + pick(rng, [4, 5, 6, 8, 10]);
  const items = [
    `Teile das Zeitintervall [${a}; ${b}] in viele kleine Abschnitte der Länge Δt.`,
    `In jedem Abschnitt ist die ${c.fname} fast konstant: Änderung ≈ ${c.f}(t) · Δt.`,
    `Die Summe aller Produkte ${c.f}(t) · Δt ist ungefähr die Gesamtänderung ${c.F}(${b}) − ${c.F}(${a}).`,
    `Wird Δt kleiner, wird die Summe zum Integral ∫ ${c.f}(t) dt von ${a} bis ${b}.`,
    `Also gilt ∫ ${c.f}(t) dt von ${a} bis ${b} = ${c.F}(${b}) − ${c.F}(${a}) mit ${c.F}′ = ${c.f}.`,
  ];
  const order = shuffle(rng, [0, 1, 2, 3, 4]);
  const arranged = order.map((i) => items[i]);
  const answer = items.map((_, i) => arranged.indexOf(items[i]));
  const intro: Content[] = [text(`${c.subj} ${c.F}(t) beschreibt ${c.Fdesc} zur Zeit t in ${c.tu}. Die Begründung des Hauptsatzes läuft in fünf Schritten.`)];
  const s1 = step("Bringe die Schritte der Begründung in die richtige Reihenfolge.", [{ t: "sort", items: arranged, answer, direction: "der erste Schritt zuerst" }],
    `Was unterscheidet die Näherung durch Rechtecke im Zeitraum von t = ${a} bis t = ${b} vom Grenzübergang?`, "Zerlegen, nähern, summieren, Grenzübergang, Ergebnis.",
    [wl("Reihenfolge", "Aus der Näherung durch Rechtecke entsteht im Grenzfall das Integral; es gleicht der Änderung der Größe.", `\\int_{${a}}^{${b}}${c.f}(t)\\,\\mathrm{d}t=${c.F}(${b})-${c.F}(${a})`)]);
  return { context: `bg2 ${c.id}`, intro, steps: [s1] };
}

function bgL3(rng: Rng): Draft {
  const a = pick(rng, [1, 2, 3]), b = a + pick(rng, [2, 3, 4]);
  const c = pick(rng, BGS);
  const slot0 = selGap(rng, "F(b) + c", ["F(b) · c", "F(b) − c"], [{ text: "F(b) · c", message: "c wird addiert, nicht multipliziert; beim Subtrahieren hebt es sich auf.", why: "G(x) = F(x) + c: Die Konstante wird addiert.", tag: "c als Faktor", short: "G = F + c." }]);
  const slot1 = selGap(rng, "F(a) + c", ["c · F(a)", "F(a) − c"], [{ text: "c · F(a)", message: "c wird addiert, nicht multipliziert; beim Subtrahieren hebt es sich auf.", why: "G(x) = F(x) + c: Die Konstante wird addiert.", tag: "c als Faktor", short: "G = F + c." }]);
  const intro: Content[] = [text(`F ist eine Stammfunktion von ${c.f}. Jede andere Stammfunktion G hat die Form G(x) = F(x) + c mit einer Zahl c.`)];
  const bTex = tx(b), aTex = tx(a);
  const s1 = step(`Berechne G(${b}) − G(${a}). Ergänze die Rechnung.`, [{ t: "math", tex: `G(${bTex})-G(${aTex})=\\slot{0}-\\slot{1}=F(${bTex})-F(${aTex})`, slots: [{ ...slot0, options: slot0.options.map((o) => o.replace("b", bTex)) }, { ...slot1, options: slot1.options.map((o) => o.replace("a", aTex)) }] }],
    `Setze x = ${b} und x = ${a} in G(x) = F(x) + c ein. Was steht in beiden Termen?`, `G(${b}) = F(${b}) + c und G(${a}) = F(${a}) + c.`,
    [wl("Einsetzen", "G(x) = F(x) + c wird an beiden Stellen eingesetzt.", al([`G(${bTex})&=F(${bTex})+c`, `G(${aTex})&=F(${aTex})+c`])), wl("Differenz", "Das c kommt in beiden Termen vor und hebt sich beim Subtrahieren auf.", `G(${bTex})-G(${aTex})=\\left(F(${bTex})+c\\right)-\\left(F(${aTex})+c\\right)=F(${bTex})-F(${aTex})`)]);
  const R = "c wird einmal addiert und einmal subtrahiert: Es hebt sich auf.";
  const s2 = step("Warum spielt die Konstante c bei der Berechnung des Integrals keine Rolle?", [mcq(rng, { text: R }, [
    { text: "c ist immer gleich 0, darum fällt es bei jeder Rechnung weg.", message: "c kann jede Zahl sein; die Stammfunktion ist nur bis auf c bestimmt.", why: "Die Konstante ist nicht festgelegt.", tag: "c = 0 behauptet", short: "c hebt sich auf.", row: 0 } as Opt,
    { text: "c ist so klein, dass es im Ergebnis nicht auffällt und vernachlässigt wird.", message: "c kann beliebig groß sein; es fällt trotzdem weg.", why: "Der Wegfall hängt nicht von der Größe ab.", tag: "c zu klein", short: "c hebt sich auf.", row: 0 } as Opt,
    { text: "Das Integral hängt von c ab, man rechnet aber immer mit c = 1 weiter.", message: "Das Integral hängt nicht von c ab.", why: "c hebt sich auf, daher ist jede Wahl von c richtig.", tag: "c = 1", short: "c hebt sich auf.", row: 0 } as Opt,
  ], 4)], `In G(b) = F(b) + c und G(a) = F(a) + c kommt c zweimal vor. Was passiert beim Subtrahieren?`, "c steht in beiden Termen und hebt sich beim Subtrahieren auf.", [wl("Begründung", "c kommt in G(b) und in G(a) vor und hebt sich in der Differenz auf.", `\\left(F(b)+c\\right)-\\left(F(a)+c\\right)=F(b)-F(a)`)]);
  return { context: `bg3 ${c.id}`, intro, steps: [s1, s2] };
}

// ===========================================================================
// hauptsatz-sachkontext

interface SK { id: string; fn: string; stockFn?: string; u: string; tu: string; sit: (b0?: number) => string; right: (T: number) => string; wrongs: (T: number) => string[]; rateUnit: string }
const SKS: Record<string, SK> = {
  rad: { id: "rad", fn: "v", u: "m", tu: "s", rateUnit: "m/s", sit: () => "Ein Radfahrer beschleunigt aus dem Stand. Seine Geschwindigkeit in m/s ist durch v(t) gegeben, t in s.", right: (T) => `der in den ersten ${T} s zurückgelegte Weg in m`, wrongs: (T) => [`die Geschwindigkeit nach ${T} s in m/s`, `die mittlere Geschwindigkeit in den ersten ${T} s in m/s`, "die Beschleunigung in m/s²"] },
  tank: { id: "tank", fn: "z", stockFn: "V", u: "l", tu: "min", rateUnit: "l/min", sit: (b0) => `In einen Tank fließt Wasser. Die Zuflussrate in l/min ist durch z(t) gegeben, t in min.${b0 ? ` Zu Beginn enthält der Tank ${b0} l.` : ""}`, right: (T) => `die in den ersten ${T} min zugeflossene Wassermenge in l`, wrongs: (T) => [`die Zuflussrate nach ${T} min in l/min`, `die mittlere Zuflussrate in den ersten ${T} min in l/min`, `der Tankinhalt nach ${T} min in l`] },
  prod: { id: "prod", fn: "p", stockFn: "M", u: "t", tu: "h", rateUnit: "t/h", sit: (b0) => `Eine Anlage produziert Granulat. Die Produktionsrate in t/h ist durch p(t) gegeben, t in h.${b0 ? ` Im Lager liegen zu Beginn ${b0} t.` : ""}`, right: (T) => `die in den ersten ${T} h produzierte Menge in t`, wrongs: (T) => [`die Produktionsrate nach ${T} h in t/h`, `die mittlere Produktionsrate in den ersten ${T} h in t/h`, `die Menge im Lager nach ${T} h in t`] },
  baum: { id: "baum", fn: "v", stockFn: "h", u: "m", tu: "Jahre", rateUnit: "m pro Jahr", sit: (b0) => `Ein Baum wächst. Seine Wachstumsgeschwindigkeit in m pro Jahr ist durch v(t) gegeben, t in Jahren.${b0 ? ` Zu Beginn ist der Baum ${b0} m hoch.` : ""}`, right: (T) => `die Höhenzunahme in den ersten ${T} Jahren in m`, wrongs: (T) => [`die Wachstumsgeschwindigkeit nach ${T} Jahren in m pro Jahr`, `die mittlere Wachstumsgeschwindigkeit in den ersten ${T} Jahren in m pro Jahr`, `die Höhe des Baums nach ${T} Jahren in m`] },
  wirk: { id: "wirk", fn: "R", stockFn: "W", u: "mg", tu: "h", rateUnit: "mg/h", sit: (b0) => `Ein Medikament wird zugeführt. Die Zufuhrrate in mg/h ist durch R(t) gegeben, t in h.${b0 ? ` Zu Beginn sind ${b0} mg im Körper.` : ""}`, right: (T) => `die in den ersten ${T} h zugeführte Wirkstoffmenge in mg`, wrongs: (T) => [`die Zufuhrrate nach ${T} h in mg/h`, `die mittlere Zufuhrrate in den ersten ${T} h in mg/h`, `die Wirkstoffmenge im Körper nach ${T} h in mg`] },
};

function sachkontext(level: Level, rng: Rng): Draft {
  if (level === 1) return skL1(rng);
  if (level === 2) return skL2(rng);
  return skL3(rng);
}
const inU = (u: string): string => `\\;\\left(\\text{in ${u}}\\right)`;
const intT = (f: Fx, T: number): string => `\\int_{0}^{${tx(T)}}${/.[+-]/.test(fxTex(f, { v: "t" })) ? `\\left(${fxTex(f, { v: "t" })}\\right)` : fxTex(f, { v: "t" })}\\,\\mathrm{d}t`;

function deutung(rng: Rng, c: SK, T: number): { choice: Content; right: string } {
  const right = c.right(T);
  const msgs: Opt[] = c.wrongs(T).map((w, i) => ({ text: w, message: i === 0 ? `Das ist der Wert von ${c.fn} an einer Stelle, nicht das Integral.` : i === 1 ? "Die mittlere Rate ist das Integral geteilt durch die Zeit, nicht das Integral selbst." : "Das Integral einer Rate ist eine Menge, keine Rate und kein Bestand mit Anfangswert.", why: "Einheit des Integranden mal Einheit der Variablen: " + `${c.rateUnit} · ${c.tu}`, tag: "falsche Deutung", short: "Rate mal Zeit ergibt eine Menge.", row: 0 }));
  return { choice: mcq(rng, { text: right }, msgs, 4), right };
}

function skL1(rng: Rng): Draft {
  const c = pick(rng, [SKS.rad, SKS.tank, SKS.prod]);
  const a = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3]), T = pick(rng, [4, 5, 6, 8, 10, 12]);
  const f = fxPoly([0, a]);
  const G = iFx(f);
  const val = rq((a * T * T) / 2);
  const d = deutung(rng, c, T);
  const intro: Content[] = [text(c.sit()), mathLine(`${c.fn}(t)=${fxTex(f, { v: "t" })}`)];
  const s1 = step(`Was bedeutet $${intT(f, T)}$ hier?`, [d.choice], `Die Rate hat die Einheit ${c.rateUnit}, die Zeit ${c.tu}. Welche Einheit hat das Integral?`, `Das Integral ist ${d.right}.`, [wl("Einheiten", `Rate mal Zeit: ${c.rateUnit} · ${c.tu} ergibt ${c.u}.`, `\\tfrac{\\text{${c.u}}}{\\text{${c.tu}}}\\cdot \\text{${c.tu}}=\\text{${c.u}}`)]);
  const s2 = step("Bestimme eine Stammfunktion von " + c.fn + ". Die Konstante musst du nicht angeben.", [slotMath(`${c.stockFn ?? "F"}(t)=\\slot{0}`, [tf(fxInp(G, { v: "t" }), { ...KEY_P, vars: ["t"] }, [{ term: fxInp(f, { v: "t" }), message: "Das ist die Rate selbst. Gesucht ist eine Funktion, deren Ableitung die Rate ist.", why: "Du hast die Funktion abgeschrieben.", tag: "f statt F", short: "Stammfunktion bilden.", row: 0 }], { upToConstant: true })])],
    `Leite deinen Ansatz ab und vergleiche mit $${c.fn}(t) = ${fxTex(f, { v: "t" })}$. Welche Hochzahl entsteht?`, `Eine Stammfunktion ist ${mn(fxInp(G, { v: "t" }))}.`, [wl("Stammfunktion", "Potenzregel rückwärts: Hochzahl um 1 erhöhen, durch die neue Hochzahl teilen.", `F(t)=${fxTex(G, { v: "t" })}`)]);
  const s3 = step(`Berechne $${intT(f, T)}$.`, [{ t: "text", parts: ["Wert: ", num(val, { decimal: true, signed: false, width: 5, unit: c.u, mistakes: [mk(rq(a * T), `Das ist ${c.fn}(${T}), der Wert der Rate nach ${T} ${c.tu}, nicht die Menge.`, "Du hast nur in die Rate eingesetzt.", "sk.rate-statt-menge", { tag: "Rate statt Menge", rule: "Das Integral einer Rate ergibt eine Menge.", next: "Setze die obere Grenze in die Stammfunktion ein und ziehe F(0) ab.", row: 0, short: "Integral = Stammfunktion(T) − Stammfunktion(0)." })] })] }],
    "Setze die obere Grenze in die Stammfunktion ein und ziehe den Wert an der unteren Grenze ab.", `Wert: ${t(val)} ${c.u}.`,
    [wl("Hauptsatz", "Wert = F(T) − F(0).", al([`${intT(f, T)}&=\\left[${fxTex(G, { v: "t" })}\\right]_{0}^{${tx(T)}}${inU(c.u)}`, `&=${fxSubTex(G, tx(T))}${inU(c.u)}`, `&=${tx(val)}\\,\\text{${c.u}}`]))]);
  const tt = topTerm(f);
  const s2r = tt
    ? hr(s2, `Beim Aufleiten steigt die Hochzahl von ${t(tt.j)} auf ${t(tt.j + 1)}; teile den Faktor ${t(tt.c)} durch ${t(tt.j + 1)}.`)
    : s2;
  const s3r = hr(s3, `An der unteren Grenze 0 ist der Wert 0. Setze die obere Grenze ${t(T)} in die Stammfunktion ein.`);
  return { context: `sk1 ${c.id}`, intro, steps: [s1, s2r, s3r] };
}

function skL2(rng: Rng): Draft {
  const c = pick(rng, [SKS.tank, SKS.prod]);
  const g = retry(() => {
    const a = pick(rng, [3, 6]), b = pick(rng, [2, 3, 4, 5, 8]), T = pick(rng, [2, 3, 4]);
    return a * T * T + b <= 60 ? { a, b, T } : null;
  });
  const { a, b, T } = g;
  const b0 = c.id === "tank" ? pick(rng, [60, 80, 100, 120, 150]) : pick(rng, [20, 30, 40, 50]);
  const f = fxPoly([b, 0, a]);
  const G = iFx(f);
  const val = rq((a * T ** 3) / 3 + b * T), stock = b0 + val;
  const d = deutung(rng, c, T);
  const intro: Content[] = [text(c.sit(b0)), mathLine(`${c.fn}(t)=${fxTex(f, { v: "t" })}`)];
  const s1 = step(`Was bedeutet $${intT(f, T)}$ hier?`, [d.choice], `Die Rate hat die Einheit ${c.rateUnit}, die Zeit ${c.tu}. Welche Einheit hat das Integral?`, `Das Integral ist ${d.right}.`, [wl("Einheiten", `Rate mal Zeit: ${c.rateUnit} · ${c.tu} ergibt ${c.u}.`, `\\tfrac{\\text{${c.u}}}{\\text{${c.tu}}}\\cdot \\text{${c.tu}}=\\text{${c.u}}`)]);
  const s2 = step("Bestimme eine Stammfunktion von " + c.fn + ". Die Konstante musst du nicht angeben.", [slotMath(`F(t)=\\slot{0}`, [tf(fxInp(G, { v: "t" }), { ...KEY_P, vars: ["t"] }, [{ term: fxInp(f, { v: "t" }), message: "Das ist die Rate selbst. Gesucht ist eine Funktion, deren Ableitung die Rate ist.", why: "Du hast die Funktion abgeschrieben.", tag: "f statt F", short: "Stammfunktion bilden.", row: 0 }, { term: fxInp(dFx(f), { v: "t" }), message: "Das ist die Ableitung. Gesucht ist die Stammfunktion.", why: "Du hast abgeleitet statt integriert.", tag: "abgeleitet", short: "Aufleiten, nicht ableiten.", row: 0 }], { upToConstant: true })])],
    `Leite deinen Ansatz ab; es muss $${c.fn}(t) = ${fxTex(f, { v: "t" })}$ ergeben.`, `Eine Stammfunktion ist ${mn(fxInp(G, { v: "t" }))}.`, [wl("Stammfunktion", "Potenzregel rückwärts, Glied für Glied.", `F(t)=${fxTex(G, { v: "t" })}`)]);
  const s3 = step(`Wie viel ${c.id === "tank" ? "Wasser fließt" : "wird produziert"} in den ersten ${T} ${c.tu}?`, [{ t: "text", parts: ["Menge: ", num(val, { decimal: true, signed: false, width: 5, unit: c.u, mistakes: [mk(rq(a * T * T + b), `Das ist ${c.fn}(${T}), die Rate nach ${T} ${c.tu}, nicht die Menge.`, "Du hast nur in die Rate eingesetzt.", "sk.rate-statt-menge", { tag: "Rate statt Menge", rule: "Das Integral einer Rate ergibt eine Menge.", next: "Berechne F(T) − F(0).", row: 0, short: "Integral = F(T) − F(0)." })] })] }],
    `Setze t = ${T} und t = 0 in F ein. Welche Werte ziehst du voneinander ab?`, `Menge: ${t(val)} ${c.u}.`, [wl("Hauptsatz", "Wert = F(T) − F(0).", al([`${intT(f, T)}&=\\left[${fxTex(G, { v: "t" })}\\right]_{0}^{${tx(T)}}${inU(c.u)}`, `&=${tx(val)}\\,\\text{${c.u}}`]))]);
  const s4 = step(`Wie groß ist der Bestand nach ${T} ${c.tu}?`, [{ t: "text", parts: [`${c.stockFn}(${T}) = `, num(stock, { decimal: true, signed: false, width: 5, unit: c.u, mistakes: [mk(val, "Der Anfangsbestand von " + t(b0) + " " + c.u + " kommt dazu.", "Du hast nur die zugeflossene Menge eingetragen.", "sk.ohne-anfang", { tag: "Anfangsbestand fehlt", rule: "Bestand = Anfangsbestand + Integral.", next: "Addiere den Anfangsbestand zur zugeflossenen Menge.", row: 0, short: "Bestand = Anfangsbestand + Integral." })] })] }],
    `Der Anfangsbestand ist ${t(b0)} ${c.u}. Was kommt zur Menge aus dem Schritt davor hinzu?`, `${c.stockFn}(${T}) = ${t(stock)} ${c.u}.`, [wl("Bestand", "Bestand = Anfangsbestand + Integral.", `${c.stockFn}(${tx(T)})=${tx(b0)}\\,\\text{${c.u}}+${tx(val)}\\,\\text{${c.u}}=${tx(stock)}\\,\\text{${c.u}}`)]);
  const tt = topTerm(f);
  const s2r = tt
    ? hr(s2, `Beim höchsten Glied steigt die Hochzahl von ${t(tt.j)} auf ${t(tt.j + 1)}; teile den Faktor ${t(tt.c)} durch ${t(tt.j + 1)}.`)
    : s2;
  const s3r = hr(s3, `An der unteren Grenze 0 ist der Wert 0. Setze die obere Grenze ${t(T)} in die Stammfunktion ein.`);
  const s4r = hr(s4, `Die zugeflossene Menge ist ${t(val)} ${c.u}. Was fehlt noch zum Bestand?`);
  return { context: `sk2 ${c.id}`, intro, steps: [s1, s2r, s3r, s4r] };
}

function skL3(rng: Rng): Draft {
  const c = pick(rng, [SKS.baum, SKS.wirk]);
  const kv = pick(rng, [0.02, 0.025, 0.05, 0.1, 0.2, 0.5]);
  const m = pick(rng, c.id === "baum" ? [10, 20, 30, 40] : [10, 16, 20, 30]);
  const cc = rq(kv * m);
  const T = pick(rng, c.id === "baum" ? [5, 10, 20] : [2, 4, 5, 10]);
  if (kv * T > 3) return skL3(rng);
  const b0 = c.id === "baum" ? pick(rng, [2, 3, 4]) : pick(rng, [5, 10, 20]);
  const f = fx(term("exp", { c: cc, v: [0, -kv] }));
  const G = iFx(f);
  const val = m * (1 - Math.exp(-kv * T)), stock = b0 + val;
  const r2 = (v: number) => t(Math.round(v * 100) / 100);
  const d = deutung(rng, c, T);
  const keys: Keys = { ...KEY_E, vars: ["t"] };
  const intro: Content[] = [text(c.sit(b0)), mathLine(`${c.fn}(t)=${fxTex(f, { v: "t" })}`)];
  const s1 = step(`Was bedeutet $${intT(f, T)}$ hier?`, [d.choice], `Die Rate hat die Einheit ${c.rateUnit}, die Zeit ${c.tu}. Welche Einheit hat das Integral?`, `Das Integral ist ${d.right}.`, [wl("Einheiten", `Rate mal Zeit: ${c.rateUnit} · ${c.tu} ergibt ${c.u}.`, `\\text{${c.rateUnit}}\\cdot\\text{${c.tu}}=\\text{${c.u}}`)]);
  const s2 = step("Bestimme eine Stammfunktion von " + c.fn + ". Die Konstante musst du nicht angeben.", [slotMath("F(t)=\\slot{0}", [tf(fxInp(G, { v: "t" }), keys, [{ term: fxInp(f, { v: "t" }), message: "Das ist die Rate selbst. Gesucht ist eine Funktion, deren Ableitung die Rate ist.", why: "Du hast die Funktion abgeschrieben.", tag: "f statt F", short: "Stammfunktion bilden.", row: 0 }, { term: fxInp(fx(term("exp", { c: -cc, v: [0, -kv] })), { v: "t" }), message: "Beim Integrieren von e^(−kt) steht der Faktor 1/(−k) davor, nicht −1.", why: "Der Vorfaktor ist falsch.", tag: "Faktor", short: "Vorfaktor durch k teilen.", row: 0 }], { upToConstant: true })])],
    `Beim Ableiten der e-Funktion entsteht der Faktor −k. Wie muss dein Ansatz ihn ausgleichen?`, `Eine Stammfunktion ist ${mn(fxInp(G, { v: "t" }))}.`, [wl("Stammfunktion", "Bei e^(kt) wird durch k geteilt (hier k negativ).", `F(t)=${fxTex(G, { v: "t" })}`)]);
  const s3 = step(`Berechne $${intT(f, T)}$ (auf zwei Nachkommastellen runden).`, [{ t: "text", parts: ["Menge ≈ ", num(val, { decimal: true, signed: false, round: 2, width: 5, unit: c.u, mistakes: [mk(rq(cc * Math.exp(-kv * T)), `Das ist ${c.fn}(${T}), die Rate nach ${T} ${c.tu === "Jahre" ? "Jahren" : c.tu}, nicht die Menge.`, "Du hast nur in die Rate eingesetzt.", "sk.rate-statt-menge", { tag: "Rate statt Menge", rule: "Das Integral einer Rate ergibt eine Menge.", next: "Berechne F(T) − F(0) und runde.", row: 0, short: "Integral = F(T) − F(0)." })] })] }],
    `Setze t = ${T} und t = 0 in F ein. Runde das Ergebnis auf zwei Nachkommastellen.`, `Menge ≈ ${r2(val)} ${c.u}.`,
    [wl("Hauptsatz", "Wert = F(T) − F(0); e⁰ = 1.", al([`${intT(f, T)}&=\\left[${fxTex(G, { v: "t" })}\\right]_{0}^{${tx(T)}}${inU(c.u)}`, `&=${tx(rq(-m))}\\,\\mathrm{e}^{${tx(rq(-kv * T))}}-\\left(${tx(rq(-m))}\\right)${inU(c.u)}`, `&=${tx(m)}\\left(1-\\mathrm{e}^{${tx(rq(-kv * T))}}\\right)\\approx ${tx(Math.round(val * 100) / 100)}\\,\\text{${c.u}}`]))]);
  const s4 = step(`Wie groß ist der Bestand nach ${T} ${c.tu === "Jahre" ? "Jahren" : c.tu}? (auf zwei Nachkommastellen runden)`, [{ t: "text", parts: [`${c.stockFn}(${T}) ≈ `, num(stock, { decimal: true, signed: false, round: 2, width: 5, unit: c.u, mistakes: [mk(val, `Der Anfangsbestand von ${t(b0)} ${c.u} kommt dazu.`, "Du hast nur die Änderung eingetragen.", "sk.ohne-anfang", { tag: "Anfangsbestand fehlt", rule: "Bestand = Anfangsbestand + Integral.", next: "Addiere den Anfangsbestand zum Integral.", row: 0, short: "Bestand = Anfangsbestand + Integral." })] })] }],
    `Der Anfangsbestand ist ${t(b0)} ${c.u}. Was kommt zum Integral aus dem Schritt davor hinzu?`, `${c.stockFn}(${T}) ≈ ${r2(stock)} ${c.u}.`, [wl("Bestand", "Bestand = Anfangsbestand + Integral.", `${c.stockFn}(${tx(T)})=${tx(b0)}\\,\\text{${c.u}}+${tx(Math.round(val * 100) / 100)}\\,\\text{${c.u}}\\approx ${tx(Math.round(stock * 100) / 100)}\\,\\text{${c.u}}`)]);
  const s2r = hr(s2, `Beim Aufleiten von $\\mathrm{e}^{${t(-kv)}t}$ bleibt die Hochzahl stehen; teile den Faktor ${t(cc)} durch ${t(-kv)}.`);
  const s3r = hr(s3, `An der unteren Grenze ist $G(0) = ${t(rq(-m))}$. Berechne $G(${t(T)})$ und ziehe $G(0)$ ab.`);
  const s4r = hr(s4, `Die Änderung ist ${r2(val)} ${c.u}. Was fehlt noch zum Bestand?`);
  return { context: `sk3 ${c.id}`, intro, steps: [s1, s2r, s3r, s4r] };
}

// ===========================================================================
// integral-obere-grenze

function obereGrenze(level: Level, rng: Rng): Draft {
  if (level === 1) return ogL1(rng);
  if (level === 2) return ogL2(rng);
  return ogL3(rng);
}
const KT = (v: string): Keys => ({ powers: true, fraction: true, vars: [v] });

function ogL1(rng: Rng): Draft {
  const rect = coin(rng);
  const v = pick(rng, ["t", "z"]);
  if (rect) {
    const c = pick(rng, [2, 3, 4, 5, 6]), tt = pick(rng, [2, 3, 4, 5, 6, 8]);
    const tex = `\\int_{0}^{${v}}${tx(c)}\\,\\mathrm{d}x`;
    const val = c * tt;
    const s1 = step(`Bestimme den Term des Integrals in Abhängigkeit von ${v} (${v} > 0).`, [slotMath(`${tex}=\\slot{0}`, [tf(`${c}${v}`, KT(v), [{ term: `${c}`, message: `Die Fläche hängt von der Breite ${v} ab: Rechteck mit Breite ${v} und Höhe ${c}.`, why: "Du hast nur die Höhe eingetragen.", tag: "nur Höhe", short: "Breite mal Höhe.", row: 0 }])])], `Die obere Grenze ist ${v}, die untere 0. Wie breit ist die Fläche, und wie hoch ist der Graph?`, `Das Integral ist ${c}${v}.`,
      [wl("Rechteck", `Breite ${v}, Höhe ${c}.`, `${tex}=g\\cdot h=${v}\\cdot ${tx(c)}=${tx(c)}${v}`)]);
    const s2 = step(`Für welches ${v} ist der Wert gleich ${val}?`, [{ t: "text", parts: [`${tx(c)}${v} = ${val}  ⇒  ${v} = `, num(tt, { decimal: true, signed: true, mistakes: [mk(val, `Das ist der Wert des Integrals. Gesucht ist ${v}.`, "Du hast den Wert abgeschrieben.", "og.wert", { tag: "Wert statt Grenze", rule: `Gesucht ist die Grenze ${v}, nicht der Wert des Integrals.`, next: `Löse ${c}${v} = ${val} nach ${v} auf.`, row: 0, short: `${c}${v} = ${val} nach ${v} auflösen.` })] })] }], `Der Term aus Schritt 1 ist gleich ${t(val)}. Welche Rechnung liefert ${v}?`, `${v} = ${val} : ${c} = ${tt}.`, [wl("Gleichung lösen", "Beide Seiten durch die Höhe teilen.", `${tx(c)}${v}=${tx(val)}\\ \\Rightarrow\\ ${v}=\\frac{${tx(val)}}{${tx(c)}}=${tx(tt)}`)]);
    const s1r = hr(s1, `Die Höhe ist ${t(c)}. Wie breit ist die Fläche von 0 bis ${v}?`);
    return { context: "og1 rechteck", intro: [], steps: [s1r, s2] };
  }
  const b = pick(rng, [1, 2, 3]);
  const tt = pick(rng, [2, 4, 6]);
  const tex = `\\int_{0}^{${v}}\\left(x+${b}\\right)\\,\\mathrm{d}x`;
  const ans = `${v}^2/2+${b}${v}`;
  const val = (tt * tt) / 2 + b * tt;
  const s1 = step(`Bestimme den Term des Integrals in Abhängigkeit von ${v} (${v} > 0).`, [slotMath(`${tex}=\\slot{0}`, [tf(ans, KT(v), [{ term: `${v}+${b}`, message: `Das ist die Höhe am rechten Rand. Das Integral ist die Fläche des Trapezes von 0 bis ${v}.`, why: "Du hast f(" + v + ") eingetragen.", tag: "Höhe statt Fläche", short: "Trapez: Mittelwert der Höhen mal Breite.", row: 0 }])])], `Die Höhen am linken und rechten Rand sind verschieden. Welche zwei Höhen liest du bei x = 0 und x = ${v} ab?`, `Das Integral ist ${v}²/2 + ${b}${v}.`,
    [wl("Trapez", `Höhen ${b} und ${v} + ${b}, Breite ${v}.`, `${tex}=\\frac{h_{1}+h_{2}}{2}\\cdot g=\\frac{${tx(b)}+\\left(${v}+${tx(b)}\\right)}{2}\\cdot ${v}=\\frac{${v}^{2}}{2}+${tx(b)}${v}`)]);
  const s2 = step(`Wie groß ist der Wert für ${v} = ${tt}?`, [{ t: "text", parts: [`${v} = ${tt}: `, num(val, { decimal: true, signed: false, mistakes: [mk(tt + b, `Das ist die Höhe am rechten Rand, nicht die Fläche.`, "Du hast f(" + tt + ") eingesetzt.", "og.hoehe", { tag: "Höhe statt Fläche", rule: "Gesucht ist der Integralwert, nicht die Höhe am Rand.", next: `Setze ${v} = ${tt} in den Term aus Schritt 1 ein.`, row: 0, short: "Term für " + v + " = " + tt + " auswerten." })] })] }], `Setze ${v} = ${t(tt)} in den Term aus Schritt 1 ein. Was ergibt sich?`, `Wert: ${t(val)}.`, [wl("Einsetzen", `${v} = ${tt} wird in den Term eingesetzt.`, `\\frac{${tx(tt)}^{2}}{2}+${tx(b)}\\cdot ${tx(tt)}=${tx(tt * tt / 2)}+${tx(b * tt)}=${tx(val)}`)]);
  const s1r = hr(s1, `Die linke Höhe ist ${t(b)}, die rechte ${t(b)} + ${v}. Die Breite ist ${v}.`);
  const s2r = hr(s2, `Mit ${v} = ${t(tt)} steht im Term aus Schritt 1 der Ausdruck $${tx(tt)}^{2}/2+${tx(b)}\\cdot ${tx(tt)}$.`);
  return { context: "og1 trapez", intro: [], steps: [s1r, s2r] };
}

function ogL2(rng: Rng): Draft {
  const fam = pick(rng, ["a", "b", "c"]);
  let f: Fx, lo = 0, zz = 0;
  if (fam === "a") { f = fxPoly([0, pick(rng, [1, 2, 3, 4, 6])]); zz = pick(rng, [2, 4, 6, 8, 10]); }
  else if (fam === "b") { f = fxPoly([0, pick(rng, [2, 4, 6])]); lo = pick(rng, [1, 2, 3]); zz = pick(rng, [4, 5, 6, 7]); }
  else { f = fxPoly([0, 0, pick(rng, [1, 2, 3])]); zz = pick(rng, [3, 6]); }
  const G = iFx(f);
  const Glo = rq(fxVal(G, lo));
  const Fz = collect(fx(...G, tPolyOf(-Glo, [1])));
  const V = rq(fxVal(Fz, zz));
  const tex = `\\int_{${tx(lo)}}^{z}${fxTex(f)}\\,\\mathrm{d}x`;
  const condTxt = `z > ${lo}`;
  const sq = fam !== "c";
  const eq = `${fxTex(Fz, { v: "z" })}=${tx(V)}`;
  const s1 = step(`Bestimme den Term des Integrals in Abhängigkeit von z (${condTxt}).`, [slotMath(`${tex}=\\slot{0}`, [tf(fxInp(Fz, { v: "z" }), KT("z"), [{ term: fxInp(f, { v: "z" }), message: "Das ist der Integrand an der Stelle z. Das Integral ist die Stammfunktion bei z minus bei der unteren Grenze.", why: "Du hast nur f(z) eingetragen.", tag: "f(z) statt Integral", short: "F(z) − F(untere Grenze).", row: 0 }])])],
    `Die untere Grenze ist ${t(lo)}. Welche Stammfunktion gehört zu $f(x)=${fxTex(f)}$?`, `Das Integral ist ${mn(fxInp(Fz, { v: "z" }))}.`,
    [wl("Hauptsatz", "Obere Grenze z, untere Grenze eingesetzt.", al([`${tex}&=\\left[${fxTex(G)}\\right]_{${tx(lo)}}^{z}`, ...(Glo === 0 ? [] : [`&=${fxTex(G, { v: "z" })}-${Glo < 0 ? `\\left(${tx(Glo)}\\right)` : tx(Glo)}`]), `&=${fxTex(Fz, { v: "z" })}`]))]);
  const wrongSq = sq ? zz * zz : rq(V * 3);
  const s2 = step(`Für welches z ist der Wert des Integrals gleich ${t(V)}? (${condTxt})`, [{ t: "text", parts: ["z = ", num(zz, { decimal: true, signed: true, mistakes: [mk(wrongSq, sq ? "Aus z² = … folgt z durch Wurzelziehen: Du hast die Wurzel vergessen." : "Aus z³ = … folgt z durch die dritte Wurzel.", sq ? "Du hast das Quadrat von z eingetragen." : "Du hast z³ eingetragen.", "og.wurzel", { tag: "Wurzel vergessen", rule: "Aus z² = … folgt z durch Wurzelziehen.", next: "Ziehe die passende Wurzel.", row: 0, short: "Wurzel ziehen." }), mk(-zz, `Die Aufgabe verlangt ${condTxt}.`, "Du hast die negative Lösung angegeben.", "og.negativ", { tag: "negative Lösung", rule: "Es zählt nur die Lösung, die die Bedingung erfüllt.", next: "Prüfe die Bedingung an z und nimm die passende Lösung.", row: 0, short: "Nur die positive Lösung passt." })].filter((m) => !(fam === "c" && m.value === -zz)) })] }],
    `Der Term aus Schritt 1 ist gleich ${t(V)}. Welche Lösung erfüllt z > ${t(lo)}?`, `z = ${t(zz)}.`, [wl("Gleichung lösen", `Der Term wird gleich ${t(V)} gesetzt und nach z aufgelöst.`, `${eq}\\ \\Rightarrow\\ z=${tx(zz)}\\ \\left(${condTxt}\\right)`)]);
  const tt = topTerm(f);
  const s1r = tt
    ? hr(s1, `Beim höchsten Glied steigt die Hochzahl von ${t(tt.j)} auf ${t(tt.j + 1)}; teile den Faktor ${t(tt.c)} durch ${t(tt.j + 1)}.`)
    : s1;
  return { context: `og2 ${fam}`, intro: [], steps: [s1r, s2] };
}

function ogL3(rng: Rng): Draft {
  const k = pick(rng, [1, 2, 3]), a = pick(rng, [1, 2, 3, 4, 6]);
  const q = pick(rng, [2, 3, 4, 5, 6, 7]);
  const V = (a / k) * (q - 1);
  const keys: Keys = { ...KE(k) };
  const Fz = fx(term("exp", { c: a / k, v: [0, k] }), term("poly", { c: -a / k, m: [1] }));
  const zex = lnConst(1 / k, q);
  const tex = `\\int_{0}^{z}${a === 1 ? "" : tx(a)}\\mathrm{e}^{${k === 1 ? "" : tx(k)}x}\\,\\mathrm{d}x`;
  const s1 = step("Bestimme den Term des Integrals in Abhängigkeit von z.", [slotMath(`${tex}=\\slot{0}`, [tf(fxInp(Fz, { v: "z" }), keys, [{ term: fxInp(fx(term("exp", { c: a, v: [0, k] })), { v: "z" }), message: "Das ist der Integrand an der Stelle z. Das Integral ist die Stammfunktion bei z minus bei 0.", why: "Du hast nur die Funktion an der Stelle z eingetragen.", tag: "f(z) statt Integral", short: "F(z) − F(0).", row: 0 }])])], `Welche Stammfunktion gehört zu $f(x)=${fxTex(fx(term("exp", { c: a, v: [0, k] })))}$? Was ergibt sie bei z, was bei 0?`, `Das Integral ist ${mn(fxInp(Fz, { v: "z" }))}.`,
    [wl("Hauptsatz", "Stammfunktion, obere Grenze z, untere Grenze 0.", al([`${tex}&=\\left[${fxTex(iFx(fx(term("exp", { c: a, v: [0, k] }))))}\\right]_{0}^{z}`, `&=${fxTex(Fz, { v: "z" })}`]))]);
  const s2 = step(`Löse $${tex}=${qTex(V)}$ nach z auf (exakter Wert).`, [{ t: "text", parts: ["z = ", tf(zex.inp, keys, [{ term: String(q), message: "Löse zuerst nach e^(…) auf, dann wende ln an.", why: "Du hast den Wert von e^(" + (k === 1 ? "" : k) + "z) eingetragen, nicht z.", tag: "ln vergessen", short: "ln anwenden.", row: 0 }], { exact: true })] }],
    `Setze den Term aus Schritt 1 gleich ${qTex(V)}. Wie löst du nach e^(${k === 1 ? "" : t(k)}z) auf?`, `z = ${mn(zex.inp)}.`, [wl("Gleichung lösen", "Nach der e-Potenz auflösen, dann ln anwenden.", al([`${fxTex(Fz, { v: "z" })}&=${qTex(V)}`, `\\mathrm{e}^{${k === 1 ? "" : tx(k)}z}&=${tx(q)}`, `z&=${zex.tex}`]))]);
  const s1r = hr(s1, `Beim Aufleiten von $${a === 1 ? "" : tx(a)}\\mathrm{e}^{${k === 1 ? "" : tx(k)}x}$ teilst du durch ${t(k)}. An der unteren Grenze 0 ergibt die Stammfunktion ${t(rq(a / k))}.`);
  const s2r = hr(s2, `Nach dem Umstellen steht $\\mathrm{e}^{${k === 1 ? "" : tx(k)}z} = ${t(q)}$. Wende nun den Logarithmus an.`);
  return { context: `og3 k=${k}`, intro: [], steps: [s1r, s2r] };
}
const KE = (_k: number): Keys => ({ exp: true, ln: true, powers: true, fraction: true, vars: ["z"] });

// ===========================================================================
// hauptsatz-integral-vs-stammfkt

function vsStamm(level: Level, rng: Rng): Draft {
  if (level === 1) return vsL1(rng);
  if (level === 2) return vsL2(rng);
  return vsL3(rng);
}

function vsL1(rng: Rng): Draft {
  const n = pick(rng, [3, 5]);
  const a = pick(rng, [3, 2, -2, -1, 1, 4].filter((v) => Math.abs(v) <= (n === 5 ? 2 : 4) && v !== 0));
  const f = fx(term("poly", { c: n, m: Array.from({ length: n }, (_, i) => (i === n - 1 ? 1 : 0)) }));
  const an = a ** n;
  const mkF = (c0: number, k = 1): Fx => fxPoly([c0, ...Array.from({ length: n - 1 }, () => 0), k]);
  const rightA = mkF(-an), rightB = mkF(pick(rng, [1, 2, 5, 7].filter((v) => v !== -an))), rightC = mkF(0);
  const wrongD = mkF(0, n); // n·x^n: Ableitung n²x^(n−1)
  const textOf = (F: Fx) => `$${fxTex(F)}$`;
  const mc = mcqMulti(rng, [rightA, rightB, rightC].map((F): Opt => ({ text: textOf(F), message: "Leite ab: Du erhältst f. Das ist eine Stammfunktion.", why: "Eine addierte Zahl ändert die Ableitung nicht.", tag: "Stammfunktion übersehen", short: "Ableiten ergibt f.", row: 0 })),
    [{ text: textOf(wrongD), message: `Abgeleitet ergibt das ${mn(fxInp(dFx(wrongD)))}: ein Vielfaches von f, nicht f.`, why: "Der Faktor vor dem Term wird mitabgeleitet.", tag: "falscher Faktor", short: "Ableiten ergibt nicht f.", row: 0 }, { text: textOf(f), message: `Das ist f selbst. Abgeleitet ergibt es ${mn(fxInp(dFx(f)))}, nicht f.`, why: "Gesucht ist eine Funktion, deren Ableitung f ist.", tag: "f statt F", short: "Eine Stammfunktion hat f als Ableitung.", row: 0 }], 4, 2, 3);
  if (!mc) return vsL1(rng);
  const intro: Content[] = [text("Gegeben ist f mit"), mathLine(`f(t)=${fxTex(f, { v: "t" })}`), text("Es sei J_a(x) = ∫ₐˣ f(t) dt.")];
  const s1 = step("Welche Terme sind Stammfunktionen von f?", [mc], `Leite jeden Term ab und vergleiche mit $f(t)=${fxTex(f, { v: "t" })}$. Welche ergeben f?`, "Genau die Terme mit f als Ableitung.", [wl("Probe", "Ableiten:", al([`\\left(${fxTex(rightA)}\\right)'&=${fxTex(f)}`]))]);
  const s2 = step(`Für welche untere Grenze a gilt $J_{a}(x)=\\int_{a}^{x}f(t)\\,\\mathrm{d}t=${fxTex(rightA)}$?`, [{ t: "text", parts: ["a = ", num(a, { decimal: false, signed: true, mistakes: [mk(-an, "Die Grenze ist eine x-Stelle: Sie ist die Nullstelle des Terms, nicht der Wert.", "Du hast die Konstante abgeschrieben.", "vs.wert-statt-stelle", { tag: "Wert statt Stelle", rule: "J_a(a) = 0: Die untere Grenze ist eine Nullstelle.", next: "Suche die x-Stelle mit Wert 0, nicht den Funktionswert.", row: 0, short: "J_a(a) = 0: Nullstelle suchen." })] })] }],
    `J_a(a) ist immer 0. Welche Stelle macht $${fxTex(rightA)}$ zu 0?`, `a = ${t(a)}.`, [wl("Nullstelle", "J_a(a) = 0: Die untere Grenze ist die Nullstelle des Terms.", `${fxTex(mkF(-an))}=0\\ \\Rightarrow\\ x^{${n}}=${tx(an)}\\ \\Rightarrow\\ x=${tx(a)}`)]);
  const s2r = a !== 1
    ? hr(s2, `Die untere Grenze ist die Nullstelle. Setze $${fxTex(mkF(-an))} = 0$ und löse nach $x$ auf.`)
    : s2;
  return { context: `vs1 n=${n}`, intro, steps: [s1, s2r] };
}

function vsL2(rng: Rng): Draft {
  const fam = pick(rng, ["lin", "quad"]);
  const a = pick(rng, [-2, -1, 1, 2, 3]);
  const f = fam === "lin" ? fxPoly([pick(rng, [1, 2, 3]), pick(rng, [2, 4])]) : fxPoly([pick(rng, [-2, -1, 1, 2]), 0, pick(rng, [3, 6])]);
  const G = iFx(f);
  const Ga = rq(fxVal(G, a));
  const J = collect(fx(...G, tPolyOf(-Ga, [1])));
  const keys: Keys = { ...KEY_P };
  const intro: Content[] = [text("Gegeben sind f und die untere Grenze a. Es sei J_a(x) = ∫ₐˣ f(t) dt."), mathLine(`f(t)=${fxTex(f, { v: "t" })},\\qquad a=${tx(a)}`)];
  const s1 = step("Bestimme eine Stammfunktion G von f. Die Konstante musst du nicht angeben.", [slotMath("G(x)=\\slot{0}", [tf(fxInp(G), keys, [{ term: fxInp(f), message: "Das ist f selbst. Gesucht ist eine Funktion, deren Ableitung f ist.", why: "Du hast f abgeschrieben.", tag: "f statt G", short: "Stammfunktion bilden.", row: 0 }], { upToConstant: true })])], `Leite deinen Ansatz ab und vergleiche mit $f(t)=${fxTex(f, { v: "t" })}$. Was muss herauskommen?`, `G(x) = ${mn(fxInp(G))}.`, [wl("Stammfunktion", "Potenzregel rückwärts.", `G(x)=${fxTex(G)}`)]);
  const s2 = step(`Berechne G(${t(a)}).`, [{ t: "text", parts: [`G(${t(a)}) = `, num(Ga, { decimal: true, signed: true, mistakes: [mk(rq(fxVal(f, a)), `Das ist f(${t(a)}). Setze ${t(a)} in G ein.`, "Du hast in f statt in G eingesetzt.", "vs.f-statt-G", { tag: "f statt G", rule: "In die Stammfunktion G wird die untere Grenze eingesetzt.", next: `Setze ${t(a)} in G ein, nicht in f.`, row: 0, short: "In G einsetzen." })] })] }], `Setze t = ${t(a)} in G ein.${a < 0 ? " Die negative Zahl steht in Klammern." : ""}`, `G(${t(a)}) = ${t(Ga)}.`,
    [wl("Einsetzen", "Die untere Grenze wird in G eingesetzt.", al([`G(${tx(a)})&=${fxSubTexLocal(G, a)}`, `&=${tx(Ga)}`]))]);
  const s3 = step("Gib J_a(x) an.", [slotMath("J_{a}(x)=\\slot{0}", [tf(fxInp(J), keys, [{ term: fxInp(G), message: `Prüfe: J_a(a) muss 0 sein, aber G(${t(a)}) = ${t(Ga)}.`, why: "Du hast G ohne Abzug von G(a) eingetragen.", tag: "G(a) vergessen", short: "J_a(x) = G(x) − G(a).", row: 0 }])])], `J_a(a) = 0 muss gelten. Welchen Wert ziehst du von G(x) ab?`, `J_a(x) = ${mn(fxInp(J))}.`, [wl("J_a bilden", "J_a(x) = G(x) − G(a).", al([`J_{a}(x)&=G(x)-G(${tx(a)})`, ...(Ga === 0 ? [] : [`&=${fxTex(G)}-${Ga < 0 ? `\\left(${tx(Ga)}\\right)` : tx(Ga)}`]), ...(`${fxTex(G)}-${tx(Ga)}` === fxTex(J) ? [] : [`&=${fxTex(J)}`])]))]);
  const tt = topTerm(f);
  const s1r = tt
    ? hr(s1, `Beim Aufleiten steigt die Hochzahl von ${t(tt.j)} auf ${t(tt.j + 1)}; teile den Faktor ${t(tt.c)} durch ${t(tt.j + 1)}.`)
    : s1;
  return { context: `vs2 ${fam}`, intro, steps: [s1r, s2, s3] };
}
const fxSubTexLocal = (G: Fx, a: number): string => fxSubTex(G, tx(a), a < 0);

function vsL3(rng: Rng): Draft {
  type Case = { F: Fx; f: Fx; kind: "ja" | "nullstelle" | "keine-stamm" | "keine-nullstelle"; a?: number };
  const g: Case = retry(() => {
    const k = randInt(rng, 0, 4);
    if (k === 0) { const c = pick(rng, [1, 2, 3, 4, 5, 6, 8, 9]); const F = fxPoly([c, 0, 1]); return { F, f: dFx(F), kind: "keine-nullstelle" as const }; }
    if (k === 1) { const b = pick(rng, [-4, -3, -2, -1, 1, 2, 3]), d = pick(rng, [1, 2, 3, 5, 6]); const F = fxPoly([b * b + d, 2 * b, 1]); return { F, f: dFx(F), kind: "keine-nullstelle" as const }; }
    if (k === 2) { const a = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5]); const kk = pick(rng, [1, 1, 2, 3]); const F = fxPoly([kk * a * a, -2 * kk * a, kk]); return { F, f: dFx(F), kind: "ja" as const, a }; }
    if (k === 3) { const a = pick(rng, [-3, -2, -1, 1, 2, 3, 4]); const F = fxPoly([-(a ** 3), 0, 0, 1]); return { F, f: dFx(F), kind: "ja" as const, a }; }
    const c = pick(rng, [-1, 1, 2]); const F = fxPoly([c, 0, 0, 1]); const f = fxPoly([0, 0, pick(rng, [2, 4])]); // F' = 3x² ≠ f
    return { F, f, kind: "keine-stamm" as const };
  });
  const { F, f, kind, a } = g;
  const intro: Content[] = [text("Es ist f gegeben. Für die Integralfunktion gilt J_a(x) = ∫ₐˣ f(t) dt."), mathLine(`f(t)=${fxTex(f, { v: "t" })}`)];
  const isJa = kind === "ja";
  const s1 = step(`Ist $F(x)=${fxTex(F)}$ eine Integralfunktion J_a von f?`, [{ t: "choice", options: ["Ja, für eine passende untere Grenze a.", "Nein."], answer: [isJa ? 0 : 1], mistakes: [{ option: isJa ? 1 : 0, message: isJa ? "Doch: F ist eine Stammfunktion von f und hat eine Nullstelle. Dort liegt die untere Grenze." : kind === "keine-stamm" ? "F′ ist nicht f: F ist keine Stammfunktion von f und damit auch keine Integralfunktion." : "Der Term hat keine Nullstelle: Der Wert 0 an der unteren Grenze wird nie erreicht.", why: "Eine Integralfunktion ist eine Stammfunktion mit J_a(a) = 0.", tag: "falsche Entscheidung", short: "Stammfunktion und Nullstelle prüfen.", row: 0 }] }],
    `Hat $F(x)=${fxTex(F)}$ die Ableitung $f(t)=${fxTex(f, { v: "t" })}$? Und hat F eine Nullstelle?`, isJa ? "Ja: F ist eine Stammfunktion von f und hat die Nullstelle x = " + t(a!) + "." : "Nein.",
    [wl("Prüfung", "F muss eine Stammfunktion von f sein und eine Nullstelle haben.", al([`F'(x)&=${fxTex(dFx(F))}${kind === "keine-stamm" ? "\\neq f(x)" : "=f(x)"}`, `F(x)&=0\\ ${kind === "keine-nullstelle" ? "\\text{hat keine reelle Lösung}" : kind === "ja" ? `\\text{für}\\ x=${tx(a!)}` : "\\text{—}"}`]))]);
  const s2 = step("Für welche untere Grenze a gilt J_a(x) = F(x)?", [{ t: "text", parts: ["a = ", num(a ?? 0, { decimal: false, signed: true, mistakes: [mk(rq(fxVal(F, 0)), "Die Grenze ist eine x-Stelle: Sie ist die Nullstelle von F, nicht ein Funktionswert.", "Du hast F(0) eingetragen.", "vs.wert-statt-stelle", { tag: "Wert statt Stelle", rule: "Die untere Grenze ist die Nullstelle von F.", next: "Suche die x-Stelle mit F(x) = 0.", row: 0, short: "Nullstelle von F suchen." })].filter((m) => a === undefined || m.value !== a) })] }],
    `J_a(a) = 0, also ist a die Nullstelle von F. Wo liegt sie?`, `a = ${t(a ?? 0)}.`, [wl("Nullstelle", "Die untere Grenze ist die Nullstelle von F.", `F(x)=0\\ \\Rightarrow\\ x=${tx(a ?? 0)}`)]);
  s2.showIf = { step: 0, gap: 0, equals: [0] };
  const R1 = isJa
    ? `F ist eine Stammfunktion mit Nullstelle x = ${t(a!)}; mit u = ${t(a!)} gilt J_u = F.`
    : "F ist Stammfunktion von f, hat aber keine Nullstelle; J_a(a) = 0 ist also nie erfüllt.";
  const R2 = "F′ ist nicht gleich f, F ist also gar keine Stammfunktion von f und damit auch kein J_a.";
  const R3 = "F ist nicht integrierbar, weil F auf keinem Intervall stetig ist.";
  const rightR = kind === "keine-stamm" ? R2 : R1;
  const s3 = step("Welche Begründung passt?", [mcq(rng, { text: rightR }, [
    { text: kind === "keine-stamm" ? R1 : R2, message: kind === "keine-stamm" ? "F hat zwar eine Nullstelle, aber F′ ist nicht f: Das ist der entscheidende Fehler." : isJa ? "Doch: F′ = f, und F hat sogar eine Nullstelle." : "Doch: F′ = f. Das Problem ist ein anderes: F hat keine Nullstelle.", why: "Die Begründung passt nicht zu diesem Term.", tag: "Begründung passt nicht", short: "Erst Stammfunktion, dann Nullstelle prüfen.", row: 0 } as Opt,
    { text: R3, message: "Jede Funktion F dieser Art ist integrierbar; darum geht es hier nicht.", why: "Integrierbarkeit ist nicht der Grund.", tag: "Integrierbarkeit", short: "Erst Stammfunktion, dann Nullstelle prüfen.", row: 0 } as Opt,
  ], 3)], `Prüfe beide Bedingungen: Ist $F'(x)=f(x)$? Hat $F$ eine Nullstelle?`, rightR, [wl("Begründung", rightR)]);
  s3.showIf = { step: 0, gap: 0, equals: [1] };
  return { context: `vs3 ${kind}`, intro, steps: [s1, s2, s3] };
}

export const k12K3aPart3b: BlockDef[] = [
  { id: "hauptsatz-graph-f-und-stammfkt", levels: ALL, generate: graphFS },
  { id: "hauptsatz-begruendung", levels: ALL, generate: begruendung },
  { id: "hauptsatz-sachkontext", levels: ALL, generate: sachkontext },
  { id: "integral-obere-grenze", levels: ALL, generate: obereGrenze },
  { id: "hauptsatz-integral-vs-stammfkt", levels: ALL, generate: vsStamm },
];
