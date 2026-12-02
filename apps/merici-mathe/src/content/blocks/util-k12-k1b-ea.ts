// Jahrgang 12/13 · Kapitel 1 · eA-Blöcke von 1.3 (Wendetangente, Grad 4 allgemein, Modellierung mit Umformung der Sachangaben)
// Siehe scratchpad q/DESIGN-KAP1.md. Die Blöcke sind im Katalog mit [eA] gekennzeichnet (nur erhöhtes Anforderungsniveau).

import { keyless } from "@schule/luecken/src/content/helpers";
import type {
  BlockDef,
  Content,
  Pt,
  SketchContent,
  SketchItem,
  Mistake,
  Rng,
  Step,
} from "../types";
import {
  mb,
} from "./util-k9-k1";
import {
  ansatzMath,
  derMath,
  fname,
  HINT0,
  HINT1M,
  HINT2,
  ptT,
  solveSteps,
  chainRows,
  coefMistakes,
  sub,
  eqRetryText,
  polyDerRetry,
  fnRetryText,
  type Steck,
} from "./util-k12-k1b-steck";
import {
  ansatzWorked,
  blk,
  coefFieldsStep,
  cond,
  condText,
  condWorked,
  eqAnswer,
  eqGap,
  eqMistakes,
  eqText,
  evalTex,
  fmt,
  funcWorked,
  gaussWorked,
  isInt,
  isTerminating,
  mis,
  mkAnsatz,
  nn,
  pick,
  pickOne,
  polyAnswer,
  polyPlain,
  polyT,
  probeWorked,
  r6,
  retry,
  ROMAN,
  solveConds,
  step,
  text,
  tfPoly,
  txf,
  valueOf,
  wl,
  coin,
  coefRow,
  type Ansatz,
  type Cond,
  type Poly,
  gcd,
  gaussRows,
} from "./util-k12-k1b";
import {
  trim,
  derive,
} from "./util-k11-poly";

export const k12SteckbriefEa: BlockDef[] = [];
const def = (id: string, gen: (level: 1 | 2 | 3, rng: Rng) => ReturnType<BlockDef["generate"]>) => k12SteckbriefEa.push(blk(id, gen));

// ===========================================================================
// steckbrief-wendetangente [eA]  (Ansatz ax⁴ + bx² + c, achsensymmetrisch)

/** f = a x⁴ + b x² + c mit Wendestelle ±w: b = −6 a w² */
const quartSym = (a: number, w: number, c: number): Poly => trim([c, 0, r6(-6 * a * w * w), 0, a]);

def("steckbrief-wendetangente", (level, rng) => {
  const name = level === 3 ? "f" : fname(rng);
  const an = mkAnsatz([4, 2, 0]);
  const dec = (v: number) => fmt(v);
  if (level === 1) {
    const [a, w] = pick(rng, [[1, 1], [-1, 1], [2, 1], [-2, 1], [0.25, 2], [-0.25, 2]] as const);
    const wSide = coin(rng) ? w : -w;
    const c = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5]);
    const f = quartSym(a, w, c);
    const yw = valueOf(f, 0, wSide);
    const sentence = `Der Graph einer ganzrationalen Funktion 4. Grades ist achsensymmetrisch zur y-Achse, hat den Wendepunkt ${ptT("W", wSide, yw)} und schneidet die y-Achse bei ${dec(c)}.`;
    const S: Steck = { name, an, f, sentence, conds: [cond(0, wSide, yw), cond(2, wSide, 0), cond(0, 0, c)],
      labels: [`${ptT("W", wSide, yw)} liegt auf dem Graphen`, "W ist Wendepunkt", `y-Achsenabschnitt ${dec(c)}`], hints: [HINT0, HINT2, HINT0] };
    return { context: `wendetangente 1 w${wSide}`, intro: [text(sentence)], steps: solveSteps(S, [[0], [1], [2]], { coefHint: "Von den 3 Gleichungen enthält Zeile II nur a und b. Löse sie nach b auf." }) };
  }
  if (level === 2) {
    const [a, w] = pick(rng, [[1, 1], [-1, 1], [2, 1], [-2, 1], [0.25, 2], [-0.25, 2]] as const);
    const wSide = coin(rng) ? w : -w;
    const c = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5]);
    const f = quartSym(a, w, c);
    const yw = valueOf(f, 0, wSide);
    const m = valueOf(f, 1, wSide);
    const t = r6(yw - m * wSide);
    const line = `y = ${m === 1 ? "" : m === -1 ? "−" : fmt(m)}x ${t < 0 ? "−" : "+"} ${fmt(Math.abs(t))}`;
    const sentence = `Der Graph einer ganzrationalen Funktion 4. Grades ist achsensymmetrisch zur y-Achse. Seine Wendetangente bei x = ${fmt(wSide)} hat die Gleichung ${line}.`;
    const readPt = step("Bestimme den Wendepunkt.", [text(`W(${fmt(wSide)} | `, nn(yw, [mis(t, "Der Wendepunkt liegt auf der Tangente: Setze x in die Geradengleichung ein.", "Die Zahl ohne x ist nur der y-Achsenabschnitt der Geraden, nicht der y-Wert bei x = " + fmt(wSide) + ".", "Setze die Stelle in die Geradengleichung ein.", 0, "Stelle in die Gerade einsetzen.")].filter((m2) => m2.value !== yw)), ")")],
      `Der Wendepunkt liegt auf der Tangente ${line}. Setze x = ${fmt(wSide)} in die Geradengleichung ein.`, ptT("W", wSide, yw),
      [wl("Einsetzen", `Setze x = ${fmt(wSide)} in die Gleichung der Tangente ein.`, `y=${txf(m)}\\cdot ${wSide < 0 ? `\\left(${txf(wSide)}\\right)` : txf(wSide)}+${txf(t)}=${txf(yw)}`), wl("Wendepunkt", `W(${fmt(wSide)} | ${fmt(yw)})`)]);
    const readM = step("Lies die Steigung der Wendetangente ab.", [text("Die Steigung beträgt ", nn(m, [mis(t, "Die Steigung steht vor dem x, nicht allein am Ende.", "Bei y = mx + t ist m die Steigung, t der y-Achsenabschnitt.", "Lies die Zahl vor dem x ab, mit Vorzeichen.", 0, "Steigung steht vor dem x."), mis(-m, "Achte auf das Vorzeichen vor dem x.", "Das Vorzeichen gehört zur Steigung.", "Lies die Zahl vor dem x mit Vorzeichen ab.", 0, "Vorzeichen der Steigung.")].filter((m2) => m2.value !== m)), ".")],
      `In ${line} steht die Steigung vor dem x. Lies sie mit Vorzeichen ab.`, `m = ${fmt(m)}`, [wl("Ablesen", "In y = mx + t ist m die Steigung."), wl("Ergebnis", `m = ${fmt(m)}`, `m=${txf(m)}`)]);
    const S: Steck = { name, an, f, sentence, conds: [cond(0, wSide, yw), cond(1, wSide, m), cond(2, wSide, 0)],
      labels: [`${ptT("W", wSide, yw)} liegt auf dem Graphen`, `Wendetangente hat die Steigung ${fmt(m)}`, "W ist Wendepunkt"], hints: [HINT0, HINT1M, HINT2] };
    return { context: `wendetangente 2 w${wSide}`, intro: [text(sentence)], steps: [readPt, readM, ...solveSteps(S, [[0, 1, 2]])] };
  }
  // Stufe 3: zwei senkrechte Wendetangenten
  const sign = pick(rng, [-1, 1]); // Steigung der Tangente im rechten Wendepunkt
  const a = r6(-sign / 8);
  const variant = coin(rng) ? "punkt" : "achse";
  const f0 = quartSym(a, 1, 0);
  const yw = pick(rng, [-3, -2, -1, 0, 1, 2, 3, 4]);
  const c = variant === "punkt" ? r6(yw - valueOf(f0, 0, 1)) : pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
  const f = quartSym(a, 1, c);
  const ywTrue = valueOf(f, 0, 1);
  const m = valueOf(f, 1, 1);
  const word = m < 0 ? "fällt" : "steigt";
  const phrase = pick(rng, [`die Tangente im rechten Wendepunkt ${word}`, `die Tangente im rechten Wendepunkt hat eine ${m < 0 ? "negative" : "positive"} Steigung`, `der Graph ${word} im rechten Wendepunkt`]);
  const sentence = `Der Graph einer ganzrationalen Funktion 4. Grades ist achsensymmetrisch zur y-Achse und hat die Wendestellen −1 und 1. Die beiden Wendetangenten stehen senkrecht aufeinander; ${phrase}. ${variant === "punkt" ? `Der rechte Wendepunkt ist ${ptT("W", 1, ywTrue)}.` : `Der Graph schneidet die y-Achse bei ${fmt(c)}.`}`;
  const sym = pickOne(rng, { text: "f′(−1) = −f′(1)" }, [
    { text: "f′(−1) = f′(1)", message: "Bei Achsensymmetrie sind die Steigungen an gespiegelten Stellen entgegengesetzt.", why: "Die Spiegelung an der y-Achse vertauscht steigend und fallend: Die Steigung wechselt das Vorzeichen.", next: "Zeichne einen achsensymmetrischen Graphen und vergleiche die Steigungen links und rechts.", row: 0, short: "Spiegelung ändert das Vorzeichen." },
    { text: "f′(−1) = 1 : f′(1)", message: "Das wäre der Kehrwert; bei Symmetrie ändert sich nur das Vorzeichen.", why: "Der Betrag der Steigung bleibt bei der Spiegelung gleich.", next: "Was ändert sich bei der Spiegelung an der y-Achse?", row: 0, short: "Betrag bleibt, Vorzeichen wechselt." },
    { text: "f′(−1) = 0", message: "An den Wendestellen ist die Steigung im Allgemeinen nicht 0.", why: "f′ = 0 gehört zu Extremstellen, nicht zu Wendestellen.", next: "Welche Aussage macht die Symmetrie über f′?", row: 0, short: "Wendetangente ist nicht waagerecht." },
  ]);
  const s1 = step("Was folgt aus der Symmetrie für f′(−1)?", [sym], "Der Graph hat Wendestellen bei x = −1 und x = 1. Was folgt aus der Spiegelung für f′(−1)?", "f′(−1) = −f′(1)", [wl("Symmetrie", "Achsensymmetrie: f(−x) = f(x). Ableiten ergibt f′(−x) = −f′(x).", "f(-x)=f(x)\\;\\Rightarrow\\; f'(-x)=-f'(x)"), wl("Folgerung", "An den Stellen −1 und 1 sind die Steigungen entgegengesetzt.", "f'(-1)=-f'(1)")]);
  const s2 = step("Bestimme die Steigung im rechten Wendepunkt.", [text("f′(1) = ", nn(m, [mis(-m, `Die Tangente ${word}: Das Vorzeichen der Steigung zeigt es.`, "Eine fallende Tangente hat negative Steigung, eine steigende positive.", "Achte auf das Wort fällt bzw. steigt in der Aufgabe.", 0, "Vorzeichen der Steigung."), mis(0, "Senkrecht aufeinander heißt: Das Produkt der Steigungen ist −1.", "Mit m und −m gilt m · (−m) = −1, also m² = 1.", "Löse m · (−m) = −1.", 0, "m² = 1.")].filter((m2) => m2.value !== m)))],
    `Im rechten Wendepunkt x = 1: Senkrecht heißt Produkt der Steigungen −1. Welches Vorzeichen hat f′(1), wenn die Tangente ${word}?`, `f′(1) = ${fmt(m)}`, [wl("Senkrecht", "Das Produkt der Steigungen senkrechter Geraden ist −1.", "m\\cdot(-m)=-1 \\Rightarrow m^{2}=1"), wl("Vorzeichen", `Die Tangente ${word}: m = ${fmt(m)}.`, `f'(1)=${txf(m)}`)]);
  const conds = variant === "punkt" ? [cond(0, 1, ywTrue), cond(2, 1, 0), cond(1, 1, m)] : [cond(0, 0, c), cond(2, 1, 0), cond(1, 1, m)];
  const S: Steck = { name, an, f, sentence, conds,
    labels: variant === "punkt" ? [`${ptT("W", 1, ywTrue)} liegt auf dem Graphen`, "W ist Wendepunkt", `Tangente hat die Steigung ${fmt(m)}`] : [`y-Achsenabschnitt ${fmt(c)}`, "Wendestelle bei x = 1", `Tangente hat die Steigung ${fmt(m)}`], hints: variant === "punkt" ? [HINT0, HINT2, HINT1M] : [HINT0, HINT2, HINT1M] };
  return { context: `wendetangente 3 ${variant} ${word}`, intro: [text(sentence)], steps: [s1, s2, ...solveSteps(S, [[0, 1, 2]], { coefHint: "Von den 3 Gleichungen enthält Zeile II nur a und b. Löse sie zuerst nach b auf." })] };
});

// ===========================================================================
// steckbrief-grad4-allgemein [eA]  (Ansatz mit fünf Koeffizienten, Bedingungen als Formel mit Zahlfeldern)

/** a x⁴ + b x³ + e mit Extremstelle xe = ±3 (b = −4a·xe/3), Wendestelle w = 2xe/3 */
function quart5(a: number, sgn: 1 | -1, e: number): Poly { return trim([e, 0, 0, r6(-4 * a * sgn), a]); }

/** Formel „☐a + ☐b + ☐c + ☐d + ☐e = ☐“ mit allen Zahlfeldern (Minus- und Komma-Taste) */
function rowFields(an: Ansatz, c: Cond, name: string, row: number): Content {
  const co = coefRow(an, c);
  const g = [...co, c.y].reduce((acc, v) => gcd(acc, v), 0);
  const b = mb();
  b.t("\\begin{aligned}");
  an.L.forEach((l, i) => {
    if (i === 3) b.t(" \\\\ {}+");
    else if (i) b.t("+");
    const wrong: Mistake[] = [];
    // gekürzte Zeile: Anmerkung, kostet keinen Versuch
    if (g > 1 && co[i] !== 0) wrong.push({ ...mis(r6(co[i] / g), "Stimmt – schreibe die Zeile bitte ohne zu kürzen.", "Die Zeile entsteht beim Einsetzen; gekürzt wird erst später.", "Setze die Stelle in die Ableitung ein und schreibe alle Faktoren hin.", row, "Ohne zu kürzen."), remark: true });
    const e = an.exps[i];
    const ff0 = c.o >= 1 && e >= c.o ? c.x ** (e - c.o) : null;
    if (ff0 !== null && ff0 !== co[i]) wrong.push(mis(r6(ff0), "Beim Ableiten wird die Hochzahl zum Faktor vor dem Buchstaben.", "Aus bx³ wird 3bx²: Die 3 aus der Hochzahl bleibt als Faktor stehen.", `Schreibe ${name}${sub(c.o)}(x) mit allen Faktoren auf und setze erst dann ${fmt(c.x)} ein.`, row, "Hochzahl wird zum Faktor."));
    if (c.o >= 1 && e >= c.o - 1 && c.x ** (e - (c.o - 1)) !== co[i]) wrong.push(mis(r6(c.x ** (e - (c.o - 1))), `Die Bedingung betrifft ${name}${sub(c.o)}, nicht ${name}${sub(c.o - 1)}.`, "Steigung und Krümmung gehören zur ersten bzw. zweiten Ableitung.", "Bilde zuerst die richtige Ableitung.", row, "Die richtige Ableitung benutzen."));
    b.gap(nn(co[i], wrong.filter((m, k, arr) => m.value !== co[i] && arr.findIndex((q) => q.value === m.value) === k), { decimal: false })).t(l);
  });
  b.t("=").gap(nn(c.y, c.y !== 0 ? [mis(-c.y, "Prüfe das Vorzeichen der Zahl aus der Angabe.", "Der Wert steht in der Aufgabe mit Vorzeichen.", "Lies den Wert noch einmal mit Vorzeichen ab.", row, "Vorzeichen der Angabe.")] : [], { decimal: false }));
  b.t("\\end{aligned}");
  return b.done();
}

def("steckbrief-grad4-allgemein", (level, rng) => {
  const name = "f";
  const an = mkAnsatz([4, 3, 2, 1, 0]);
  const g = retry(() => {
    const a = pick(rng, [1, -1, 2, -2]); const sgn = pick(rng, [1, -1] as const); const e = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
    const f = quart5(a, sgn, e);
    const xe = 3 * sgn, w = 2 * sgn;
    const x1 = pick(rng, [1, 2, 4, -1, -2, -4, 5].filter((v) => v !== xe && v !== 0 && v !== w) as number[]);
    const y1 = valueOf(f, 0, x1);
    const probeX = pick(rng, [1, -1, 2, -2, 4, -4].filter((v) => v !== xe && v !== w && v !== x1) as number[]);
    let conds: Cond[], labels: string[], sentence: string;
    if (level === 1) {
      conds = [cond(0, 0, e), cond(1, 0, 0), cond(2, 0, 0), cond(1, xe, 0), cond(0, x1, y1)];
      labels = [`f(0) = ${fmt(e)}`, "f′(0) = 0", "f″(0) = 0", `f′(${fmt(xe)}) = 0`, `f(${fmt(x1)}) = ${fmt(y1)}`];
      sentence = `Der Graph einer ganzrationalen Funktion 4. Grades hat den Sattelpunkt ${ptT("S", 0, e)} und eine Extremstelle bei x = ${fmt(xe)}. Er geht durch ${ptT("P", x1, y1)}.`;
    } else if (level === 2) {
      conds = [cond(0, 0, e), cond(1, 0, 0), cond(2, w, 0), cond(0, x1, y1), cond(1, xe, 0)];
      labels = [`f(0) = ${fmt(e)}`, "f′(0) = 0", `f″(${fmt(w)}) = 0`, `f(${fmt(x1)}) = ${fmt(y1)}`, `f′(${fmt(xe)}) = 0`];
      sentence = `Der Graph einer ganzrationalen Funktion 4. Grades schneidet die y-Achse bei ${fmt(e)} und hat dort eine waagerechte Tangente. Er hat die Wendestelle x = ${fmt(w)} und die Extremstelle x = ${fmt(xe)} und geht durch ${ptT("P", x1, y1)}.`;
    } else {
      const ye = valueOf(f, 0, xe), yw = valueOf(f, 0, w), m = valueOf(f, 1, w);
      conds = [cond(0, xe, ye), cond(1, xe, 0), cond(0, w, yw), cond(2, w, 0), cond(1, w, m)];
      const art = valueOf(f, 2, xe) > 0 ? "Tiefpunkt" : "Hochpunkt";
      labels = [`f(${fmt(xe)}) = ${fmt(ye)}`, `f′(${fmt(xe)}) = 0`, `f(${fmt(w)}) = ${fmt(yw)}`, `f″(${fmt(w)}) = 0`, `f′(${fmt(w)}) = ${fmt(m)}`];
      sentence = `Der Graph einer ganzrationalen Funktion 4. Grades hat den ${art} ${ptT(art === "Tiefpunkt" ? "T" : "H", xe, ye)} und den Wendepunkt ${ptT("W", w, yw)}. Die Wendetangente hat die Steigung ${fmt(m)}.`;
    }
    const sol = solveConds(an, conds);
    if (!sol || sol.some((v, i) => Math.abs(v - (f[an.exps[i]] ?? 0)) > 1e-6)) return null;
    if (conds.some((c) => Math.abs(c.y) > (level === 3 ? 36 : 60))) return null;
    return { f, sgn, conds, labels, sentence, probeX };
  });
  const { f, sgn, conds, labels, sentence, probeX } = g;
  const L3 = level === 3;
  const steps: Step[] = [];
  if (L3) {
    steps.push(step("Wie viele Bedingungen ergeben sich aus dem Text?", [text("Anzahl: ", nn(5, [mis(4, "Zähle jede Aussage einzeln: Punkt, Steigung 0, Wendepunkt, f″ = 0, Tangentensteigung.", "Ein Hochpunkt/Tiefpunkt liefert zwei Gleichungen, ein Wendepunkt zwei, die Tangentensteigung eine.", "Schreibe jede Bedingung als Gleichung auf und zähle.", 0, "Alle Bedingungen zählen."), mis(3, "Zähle jede Aussage einzeln: Extrempunkt und Wendepunkt liefern je zwei Gleichungen.", "Extrempunkt: f und f′. Wendepunkt: f und f″. Dazu kommt die Tangentensteigung f′.", "Schreibe jede Bedingung als Gleichung auf und zähle.", 0, "Alle Bedingungen zählen.")], { decimal: false }))],
      `Welche Angabe liefert wie viele Gleichungen? Beginne mit dem Extrempunkt bei x = ${fmt(conds[0].x)}.`, "5 Bedingungen", [wl("Zählen", "Jede Aussage liefert Gleichungen.", undefined, conds.map((cc) => condText(name, cc))), wl("Ergebnis", "Es sind 5 Bedingungen für 5 Koeffizienten.")]));
  }
  const groups: number[][] = level === 1 ? [[0, 1, 2], [3], [4]] : conds.map((_, i) => [i]);
  groups.forEach((g) => {
    const dmax = Math.max(...g.map((i) => conds[i].o));
    const worked = [ansatzWorked(name, an, dmax), ...g.map((i) => condWorked(name, an, conds[i], `Bedingung ${ROMAN[i]}`, "x", false))];
    const ders = [1, 2].filter((o) => g.some((i) => conds[i].o === o)).map((o) => derMath(name, an, o));
    steps.push(step(g.length > 1 ? "Stelle die Gleichungen ohne zu kürzen auf." : `Stelle die Gleichung ${ROMAN[g[0]]} ohne zu kürzen auf.`,
      [ansatzMath(name, an), ...ders, ...g.flatMap((i) => [text(L3 ? `Bedingung ${ROMAN[i]}: ${labels[i]}` : `${ROMAN[i]}: ${labels[i]}`), rowFields(an, conds[i], name, 1 + g.indexOf(i))])],
      g.length > 1 ? `Bedingung ${ROMAN[g[0]]} ist ${labels[g[0]]}. Welche Summanden fallen bei x = ${fmt(conds[g[0]].x)} weg?` : conds[g[0]].o === 0 ? `Setze x = ${fmt(conds[g[0]].x)} in f ein. Welche Faktoren entstehen bei den Hochzahlen?` : conds[g[0]].o === 1 ? `Bilde f′ und setze x = ${fmt(conds[g[0]].x)} ein.` : `Bilde f″ und setze x = ${fmt(conds[g[0]].x)} ein.`,
      g.map((i) => `${ROMAN[i]}: ${eqText(an, conds[i])}`).join("; "), worked));
  });
  const rows = gaussRows(an, conds);
  const gw = gaussWorked(an.L, rows);
  const coefs = an.exps.map((ex) => f[ex] ?? 0);
  const probe = probeWorked(name, f, conds);
  steps.push(step("Löse das Gleichungssystem.", [chainRows(an, conds.map((c) => ({ c: coefRow(an, c), r: c.y }))), text(...coefFieldsStep(an, coefs, coefs.map((_, i) => coefMistakes(coefs, i, gw.lines.length))))],
    "Es sind 5 Gleichungen für 5 Unbekannte. Beginne mit der Zeile, die nur eine Unbekannte enthält.", an.L.map((l, i) => `${l} = ${fmt(coefs[i])}`).join(", "), [...gw.lines, probe]));
  if (level === 1) {
    const base = step(`Gib die Funktion ${name} an.`, [ansatzMath(name, an), text(`${name}(x) = `, tfPoly(f))], `Setze deine 5 Koeffizienten in den Ansatz ein. Prüfe mit f(0) = ${fmt(conds[0].y)}.`, `${name}(x) = ${polyPlain(f)}`, [funcWorked(name, an, f), probe]);
    const r = fnRetryText(f);
    steps.push(r ? { ...base, hintRetry: r } : base);
  } else {
    const v = valueOf(f, 0, probeX);
    steps.push(step("Prüfe die Funktion an einer weiteren Stelle.", [{ t: "math", tex: `${name}(x)=${polyT(f)}` }, text(`${name}(${fmt(probeX)}) = `, nn(v, [mis(-v, "Setze in den Term ein und achte auf die Vorzeichen.", "Beim Einsetzen negativer Zahlen geht leicht ein Vorzeichen verloren.", "Rechne mit Klammern.", 0, "Vorzeichen beim Einsetzen.")].filter((m) => m.value !== v && v !== 0), { decimal: true }))],
      `Setze x = ${fmt(probeX)} in den Funktionsterm ein.`, `${name}(${fmt(probeX)}) = ${fmt(v)}`, [wl("Einsetzen", `Setze x = ${fmt(probeX)} ein.`, `${name}(${txf(probeX)})=${evalTex(f, probeX)}=${txf(v)}`), wl("Ergebnis", `${name}(${fmt(probeX)}) = ${fmt(v)}`)]));
  }
  return { context: `grad4 ${level} ${sgn}`, intro: [text(sentence)], steps };
});

// ===========================================================================
// steckbrief-sachkontext-umformung [eA]  (Höhen in m, Entfernungen in km oder m, Steigung in Prozent)

interface Strecke { key: string; what: string; maxPct: number; from: string; to: string }
const STRECKEN: Strecke[] = [
  { key: "strasse", what: "Eine Straße", maxPct: 12, from: "A", to: "B" },
  { key: "radweg", what: "Ein Radweg", maxPct: 8, from: "A", to: "B" },
  { key: "wanderweg", what: "Ein Wanderweg", maxPct: 15, from: "A", to: "B" },
  { key: "bahn", what: "Eine Bahnstrecke", maxPct: 4, from: "A", to: "B" },
];
const pct = (v: number) => `${fmt(v)} %`;

/** Höhenprofil von A nach B (Skizze, Höhen gestreckt): bei A Steigungsdreieck (steil) bzw. waagerechte Tangente, bei B waagerechte
 *  Tangente (Hilfslinien grau). In der Aufgabe ohne Achsen, weil das Festlegen des Koordinatensystems selbst gefragt ist;
 *  im Lösungsweg (detail) mit Achsen samt Einheiten, den Höhen an A und B und der steilsten Stelle in der Mitte (ohne Zahl). */
function profileSketch(f: Poly, L: number, steil: boolean, detail?: { h0: number; h1: number }): SketchContent {
  const xs = Array.from({ length: 41 }, (_, i) => (L * i) / 40);
  const hs = xs.map((x) => valueOf(f, 0, x));
  const hMin = Math.min(...hs), hMax = Math.max(...hs);
  const kx = 8 / L, ky = 3 / Math.max(hMax - hMin, 1e-9);
  const x0 = detail ? 1.6 : 1, sx = (x: number) => x0 + x * kx, sy = (h: number) => 1.1 + (h - hMin) * ky;
  const pts = xs.map((x, i) => [sx(x), sy(hs[i])] as Pt);
  const A = pts[0], B = pts[pts.length - 1];
  const items: SketchItem[] = [
    { k: "curve", through: pts, thick: true, fillTo: 0.5, fill: "muted" },
    { k: "line", from: [B[0] - 1.1, B[1]], to: [B[0] + 0.5, B[1]], dashed: true, color: "aux" },
    { k: "mark", at: A, label: "A", place: "nw" },
    { k: "mark", at: B, label: "B", place: "n" },
  ];
  if (steil) {
    const sm = (valueOf(f, 1, 0) * ky) / kx, d = 1.3 / Math.hypot(1, sm);
    const Q: Pt = [A[0] + 1.6 * d, A[1]], R: Pt = [Q[0], A[1] + 1.6 * d * sm];
    items.push({ k: "line", from: [A[0] - 0.5 * d, A[1] - 0.5 * d * sm], to: [A[0] + 2.2 * d, A[1] + 2.2 * d * sm], color: "aux" },
      { k: "line", from: A, to: Q, dashed: true, color: "aux" }, { k: "line", from: Q, to: R, dashed: true, color: "aux" });
  } else items.push({ k: "line", from: [A[0] - 0.5, A[1]], to: [A[0] + 1.1, A[1]], dashed: true, color: "aux" });
  if (detail) {
    // Achsen (y-Achse unten abgeschnitten: die Höhen beginnen nicht bei 0), Höhen an A und B, steilste Stelle in der Mitte
    const M = pts[20], sm = (valueOf(f, 1, L / 2) * ky) / kx, d = 1.1 / Math.hypot(1, sm);
    items.push(
      { k: "axes", at: [A[0], 0.5], x: 8.9, y: 4.3, xLabel: "x in km", yLabel: "f(x) in m" },
      { k: "line", from: [A[0], A[1]], to: [A[0] - 0.25, A[1]], color: "muted" },
      { k: "text", at: [A[0] - 0.3, A[1]], text: `${fmt(detail.h0)}`, place: "w", color: "muted" },
      { k: "line", from: [B[0], B[1]], to: [A[0], B[1]], dashed: true, color: "muted" },
      { k: "text", at: [A[0] - 0.3, B[1]], text: `${fmt(detail.h1)}`, place: "w", color: "muted" },
      { k: "line", from: [M[0] - d, M[1] - d * sm], to: [M[0] + d, M[1] + d * sm], dashed: true, color: "aux" },
      { k: "mark", at: M, label: "steilste Stelle", place: Math.sign(sm) > 0 ? "se" : "ne" },
    );
  }
  return { t: "sketch", width: detail ? 10.8 : 10.2, height: detail ? 5.4 : 5, items };
}

def("steckbrief-sachkontext-umformung", (level, rng) => {
  if (level === 1) {
    const ctx = pick(rng, [
      { key: "wanderweg", what: "Der Wanderweg", verb: ["steigt", "fällt"], p: [5, 8, 10, 12, 15, 18, 20] },
      { key: "radweg", what: "Der Radweg", verb: ["steigt", "fällt"], p: [2, 3, 4, 5, 6, 8] },
      { key: "rampe", what: "Die Rampe", verb: ["steigt", "fällt"], p: [6, 8, 10, 12] },
      { key: "bahn", what: "Die Bahnstrecke", verb: ["steigt", "fällt"], p: [1, 2, 3, 4] },
      { key: "piste", what: "Die Skipiste", verb: ["fällt"], p: [10, 15, 20, 25, 30] },
    ]);
    const p = pick(rng, ctx.p);
    const x0 = pick(rng, [50, 100, 150, 200, 300]);
    const falling = ctx.verb.length === 1 || coin(rng, 0.3);
    const s = r6((falling ? -p : p) / 100);
    const verb = falling ? "fällt" : "steigt";
    const an = mkAnsatz([2, 1, 0]);
    const c = cond(1, x0, s);
    const low = (t: string) => t[0].toLowerCase() + t.slice(1);
    const sentence = `${ctx.what} ${verb} bei x = ${fmt(x0)} m mit ${fmt(p)} %. Die Höhe f(x) in m hängt von der Entfernung x in m ab: f(x) = ax² + bx + c.`;
    const s1 = step("Gib die Steigung als Dezimalzahl an.", [text(sentence), text(`${falling ? "Das Gefälle" : "Die Steigung"} ist `, nn(s, [mis(r6(Math.abs(s) * 10), "Prozent heißt von Hundert: durch 100 teilen.", `${fmt(p)} % sind ${fmt(p)} von 100 Teilen.`, "Teile die Prozentzahl durch 100.", 0, "Prozent durch 100."), mis(falling ? r6(p / 100) : r6(-p / 100), `Der Weg ${verb}: Das Vorzeichen der Steigung zeigt es.`, "Steigen bedeutet positive, Fallen negative Steigung.", "Achte auf das Wort steigt bzw. fällt.", 0, "Vorzeichen der Steigung.")].filter((m) => m.value !== s), { decimal: true }), ".")],
      `${fmt(p)} % heißt ${fmt(p)} von 100. Der Weg ${verb}: positiv oder negativ?`, `${fmt(s)}`, [wl("Prozent", `${fmt(p)} % = ${fmt(p)} : 100`, `${txf(p)}\\,\\%=\\frac{${txf(p)}}{100}=${txf(Math.abs(s))}`), wl("Vorzeichen", falling ? "Der Weg fällt: Die Steigung ist negativ." : "Der Weg steigt: Die Steigung ist positiv.", `m=${txf(s)}`)]);
    const s2 = step("Stelle die Gleichung für die Koeffizienten auf.", [text(sentence), { t: "math", tex: `f'(x)=2ax+b` }, text(`Bedingung f′(${fmt(x0)}) = ${fmt(s)}: `, eqGap(eqAnswer(an, c), eqMistakes(an, c, "f", 1)))],
      `An der Stelle x = ${fmt(x0)} m ist die Steigung ${fmt(s)}. Setze ${fmt(x0)} in f′(x) ein.`, eqText(an, c),
      [ansatzWorked("f", an, 1), condWorked("f", an, c, "Steigung einsetzen", "x", false)]);
    const s2r = eqRetryText(an, c);
    const s2f = s2r ? { ...s2, hintRetry: s2r } : s2;
    const gain = r6(Math.abs(s) * 100);
    const s3 = step(`Wie viel Höhe ${falling ? "verliert" : "gewinnt"} ${low(ctx.what)} auf 100 m?`, [text(`Auf 100 m Strecke ${falling ? "fällt" : "steigt"} ${low(ctx.what)} um `, nn(gain, [mis(r6(Math.abs(s)), "Das ist die Steigung als Dezimalzahl, nicht die Höhe auf 100 m.", `Eine Steigung von ${fmt(Math.abs(s))} heißt: ${fmt(Math.abs(s))} m auf 1 m.`, "Multipliziere mit 100.", 0, "Mit der Streckenlänge malnehmen.")].filter((m) => m.value !== gain), { unit: "m", decimal: true }), ".")],
      `Die Steigung beträgt ${fmt(Math.abs(s))}. Wie viel Höhe sind das auf 100 m?`, `${fmt(gain)} m`,
      [wl("Steigung", `${fmt(Math.abs(s))} m Höhe auf 1 m Strecke.`, `\\frac{\\Delta y}{\\Delta x}=${txf(Math.abs(s))}`), wl("Auf 100 m", `${fmt(Math.abs(s))} · 100 m = ${fmt(gain)} m`, `${txf(Math.abs(s))}\\cdot 100\\,\\text{m}=${txf(gain)}\\,\\text{m}`)]);
    return { context: `umformung 1 ${ctx.key}`, steps: [s1, s2f, s3] };
  }
  const ctx = pick(rng, STRECKEN);
  const steil = level === 2 && coin(rng);
  const par = retry(() => {
    const L = pick(rng, [1, 2]); const D = pick(rng, [20, 40, 60, 80, 100, 120, 160]); const neg = coin(rng);
    const delta = neg ? -D : D;
    const h0 = pick(rng, [120, 150, 180, 200, 250, 300, 400, 450]);
    if (!steil) {
      const percent = r6((0.15 * D) / L);
      if (percent > ctx.maxPct || percent < 2 || !isInt(2 * percent)) return null;
      return { L, delta, percent, h0, p0: 0, f: trim([h0, 0, r6((3 * delta) / (L * L)), r6((-2 * delta) / (L ** 3))]) };
    }
    const p0 = pick(rng, [2, 3, 4, 5]); const s0 = (neg ? -1 : 1) * 10 * p0;
    const aa = r6((s0 * L - 2 * delta) / (L ** 3)); const bb = r6(-(s0 + 3 * aa * L * L) / (2 * L));
    if (!isTerminating(aa, 3) || !isTerminating(bb, 3)) return null;
    const f = trim([h0, s0, bb, aa]);
    let mx = 0;
    for (let x = 0; x <= L + 1e-9; x += L / 50) mx = Math.max(mx, Math.abs(valueOf(f, 1, x)));
    if (mx / 10 > ctx.maxPct || mx / 10 < 2) return null;
    return { L, delta, percent: mx / 10, h0, p0, f };
  });
  const L = par.L, delta = par.delta, h0 = par.h0, h1 = h0 + delta;
  const f: Poly = par.f;
  const an = mkAnsatz([3, 2, 1, 0]);
  const name = "f";
  const dir = delta > 0 ? "Anstieg" : "Gefälle";
  const s0m = valueOf(f, 1, 0); // m pro km
  const startTxt = steil ? `Bei A ${delta > 0 ? "steigt" : "fällt"} die Strecke mit ${fmt(par.p0)} %, bei B verläuft sie waagerecht.` : "Bei A und bei B verläuft die Strecke waagerecht.";
  const sentence = `${ctx.what} führt von A (x = 0 km) nach B (x = ${fmt(L)} km). Die Höhe über dem Meeresspiegel beträgt bei A ${fmt(h0)} m und bei B ${fmt(h1)} m. ${startTxt} Die Höhe ${name}(x) wird in m, die Entfernung x in km gemessen.`;
  if (level === 2) {
    const conds = [cond(0, 0, h0), cond(1, 0, steil ? s0m : 0), cond(0, L, h1), cond(1, L, 0)];
    const labels = [`Höhe bei ${ctx.from}: ${name}(0) = ${fmt(h0)} (m)`, steil ? `Steigung bei ${ctx.from}: ${fmt(par.p0)} % ${delta > 0 ? "(steigt)" : "(fällt)"}` : `waagerecht bei ${ctx.from}: ${name}′(0) = 0`, `Höhe bei ${ctx.to}: ${name}(${fmt(L)}) = ${fmt(h1)} (m)`, `waagerecht bei ${ctx.to}: ${name}′(${fmt(L)}) = 0`];
    const s1 = step("Lege das Koordinatensystem fest.", [text(sentence), keyless(profileSketch(f, L, steil)), pickOne(rng, { text: `x in km, f(x) in m; ${ctx.from} liegt bei x = 0.` }, [
      { text: `x in m, f(x) in km; ${ctx.from} liegt bei x = 0.`, message: "Die Höhen sind in m angegeben, die Entfernung in km.", why: "Die Angaben der Aufgabe bestimmen die Einheiten der Achsen.", next: "Welche Größe ist in m, welche in km angegeben?", row: 0, short: "Einheiten der Achsen." },
      { text: `x in km, f(x) in m; ${ctx.to} liegt bei x = 0.`, message: "Der Startpunkt ist bei x = 0 am einfachsten: f(0) und f′(0) sind bekannt.", why: "Mit dem Ursprung am Start sind die ersten beiden Bedingungen einfache Gleichungen.", next: "Wo liegt der Ursprung am günstigsten?", row: 0, short: "Start bei x = 0." },
    ])], `Die Strecke ist ${fmt(L)} km lang, x in km und f(x) in m. Wo legst du den Ursprung?`, `x in km, f(x) in m`,
      [wl("Einheiten", "Die Höhe wird in m gemessen, die Entfernung in km.", `x\\text{ in km},\\; ${name}(x)\\text{ in m}`), wl("Start", `${ctx.from} liegt bei x = 0 km.`)]);
    const kmLine = (c: Cond, title: string) => wl(title, `${c.o === 0 ? "Angabe" : c.y === 0 ? "Waagerecht" : "Steigung"}: ${condText(name, c)}.`, c.o === 0 ? `${name}(${txf(c.x)}\\,\\text{km})=${txf(c.y)}\\,\\text{m}` : `${name}'(${txf(c.x)}\\,\\text{km})=${txf(c.y)}\\,\\frac{\\text{m}}{\\text{km}}`);
    const eqs = conds.map((c, i) => {
      let ms = eqMistakes(an, c, name, 1 + i);
      if (steil && i === 1) {
        const mk2 = (rhs: number, message: string, why: string) => ({ equation: `c=${String(rhs)}`, message, why, next: "Rechne die Prozentangabe in m pro km um: x in km, f(x) in m.", row: 1 + i, short: "Prozent in m pro km umrechnen." });
        ms = [mk2(par.p0 * (delta < 0 ? -1 : 1), "Die Steigung muss zu den Einheiten passen: x in km, f(x) in m.", `${fmt(par.p0)} % heißt ${fmt(par.p0)} m auf 100 m, aber x wird in km gemessen.`), mk2(r6((par.p0 / 100) * (delta < 0 ? -1 : 1)), "Die Dezimalzahl passt nicht zu den Achsen: Höhe in m, Entfernung in km.", "0,03 wäre die Steigung bei gleichen Einheiten auf beiden Achsen.")].filter((m) => m.equation.replace(/\s/g, "") !== `c=${s0m}`);
      }
      return text(`${ROMAN[i]}: ${labels[i]}   `, eqGap(eqAnswer(an, c), ms));
    });
    const s2 = step("Stelle die vier Gleichungen auf.", [text(sentence), { t: "math", tex: `\\begin{aligned}${name}(x)&=ax^{3}+bx^{2}+cx+d\\\\ ${name}'(x)&=3ax^{2}+2bx+c\\end{aligned}` }, ...eqs],
      steil ? `Die Steigung bei A ist ${fmt(par.p0)} %. Rechne sie in m pro km um: 1 km sind 1000 m.` : `Die Höhen ${fmt(h0)} m und ${fmt(h1)} m gehören in f, die waagerechten Stellen in f′.`, conds.map((c, i) => `${ROMAN[i]}: ${eqText(an, c)}`).join("; "),
      [ansatzWorked(name, an, 1), ...conds.map((c, i) => kmLine(c, i === 0 ? "Start: Höhe" : i === 1 ? (steil ? "Start: Steigung" : "Start: waagerecht") : i === 2 ? "Ziel: Höhe" : "Ziel: waagerecht"))]);
    const rows = gaussRows(an, conds);
    const gw = gaussWorked(an.L, rows);
    const coefs = an.exps.map((e) => f[e] ?? 0);
    const s3 = step("Löse das Gleichungssystem.", [chainRows(an, conds.map((c) => ({ c: coefRow(an, c), r: c.y }))), text(...coefFieldsStep(an, coefs, coefs.map((_, i) => coefMistakes(coefs, i, gw.lines.length))))],
      "Die 4 Gleichungen enthalten d und c isoliert. Setze sie in die übrigen ein.", an.L.map((l, i) => `${l} = ${fmt(coefs[i])}`).join(", "), [...gw.lines, probeWorked(name, f, conds)]);
    const s4 = step("Gib die Funktion an.", [text(`${name}(x) = `, tfPoly(f)), text("(x in km, f(x) in m)")], "Setze a, b, c und d in den Ansatz ein. Prüfe mit dem Startpunkt bei x = 0 km.", `${name}(x) = ${polyPlain(f)}`, [funcWorked(name, an, f), wl("Einheit", "x in km, f(x) in m.", `x\\text{ in km},\\; ${name}(x)\\text{ in m}`)]);
    const s2r = eqRetryText(an, conds[0]);
    const s4r = fnRetryText(f);
    return { context: `umformung 2 ${ctx.key} ${dir}${steil ? " steil" : ""}`, steps: [s1, s2r ? { ...s2, hintRetry: s2r } : s2, s3, s4r ? { ...s4, hintRetry: s4r } : s4] };
  }
  // Stufe 3: größte Steigung in Prozent
  const w = L / 2;
  const slope = valueOf(f, 1, w); // m pro km
  const percent = r6(Math.abs(slope) / 10);
  const intro = `${sentence} Die Funktion lautet ${name}(x) = ${polyPlain(f)}.`;
  const s1 = step(`Bilde die zweite Ableitung ${name}″.`, [{ t: "math", tex: `${name}(x)=${polyT(f)}` }, text(`${name}″(x) = `, tfPoly(derive(f, 2), { mistakes: [{ term: polyAnswer(derive(f, 1)), message: "Das ist erst die erste Ableitung: Leite noch einmal ab.", why: "Die Stelle der größten Steigung ist eine Wendestelle: f″ = 0.", next: "Leite das Ergebnis noch einmal ab.", row: 1, short: "Zweimal ableiten." }] }))],
    `${name}(x) hat den Grad 3. Leite zweimal ab: Was wird aus der Hochzahl 3?`, `${name}″(x) = ${polyPlain(derive(f, 2))}`, [wl("Regel", "Hochzahl nach vorn, dann um 1 senken.", "\\left(x^{n}\\right)'=n\\cdot x^{n-1}"), wl("Ableiten", "Zweimal ableiten.", `\\begin{aligned}${name}'(x)&=${polyT(derive(f, 1))}\\\\${name}''(x)&=${polyT(derive(f, 2))}\\end{aligned}`)]);
  const s1r = polyDerRetry(f, 2);
  const s2 = step(delta > 0 ? "Wo ist die Steigung am größten?" : "Wo ist das Gefälle am größten?", [text(intro), text(`${delta > 0 ? "Die Steigung" : "Das Gefälle"} ist an der Stelle x = `, nn(w, [mis(L, "Die größte Steigung liegt in der Mitte der Strecke, nicht am Ende.", "An den Enden ist die Straße waagerecht: Steigung 0.", "Setze f″(x) = 0.", 0, "f″ = 0 setzen.")].filter((m) => m.value !== w), { unit: "km", decimal: true }), " am größten.")],
    `Die Strecke ist ${fmt(L)} km lang. ${delta > 0 ? "Wo ist f′ am größten?" : "Wo ist f′ am kleinsten?"}`, `x = ${fmt(w)} km`, [wl("Bedingung", "Extremstelle von f′: f″(x) = 0.", `${name}''(x)=0`), wl("Lösung", `Setze ${name}″(x) = 0 und löse nach x auf.`, `${polyT(derive(f, 2))}=0 \\;\\Rightarrow\\; x=${txf(w)}\\,\\text{km}`), { ...wl("Skizze", `Bei A und B verläuft die Strecke waagerecht; dazwischen ist sie in der Mitte (x = ${fmt(w)} km) am steilsten.`), show: [profileSketch(f, L, false, { h0, h1 })] }]);
  const s3 = step("Wie groß ist die Steigung dort in m pro km?", [{ t: "math", tex: `${name}'(x)=${polyT(derive(f, 1))}` }, text(`${name}′(${fmt(w)}) = `, nn(slope, [mis(-slope, "Setze die Stelle in f′ ein und achte auf die Vorzeichen.", "Beim Einsetzen negativer Zahlen geht leicht ein Vorzeichen verloren.", "Rechne mit Klammern.", 0, "Vorzeichen beim Einsetzen.")].filter((m) => m.value !== slope && slope !== 0), { unit: "m/km", decimal: true }))],
    `An der Wendestelle ist ${delta > 0 ? "der Anstieg" : "das Gefälle"} am größten. Setze ${fmt(w)} in f′(x) ein und lies den Wert mit Vorzeichen.`, `${name}′(${fmt(w)}) = ${fmt(slope)} m/km`, [wl("Einsetzen", `Setze x = ${fmt(w)} km ein.`, `${name}'(${txf(w)})=${polyT(derive(f, 1)).replace(/x/g, `\\left(${txf(w)}\\right)`)}\\quad\\text{(in m/km)}`), wl("Ergebnis", `Die Steigung beträgt ${fmt(slope)} m pro km.`, `${name}'(${txf(w)})=${txf(slope)}\\,\\frac{\\text{m}}{\\text{km}}`)]);
  const s4 = step(`Wie groß ist ${delta > 0 ? "der größte Anstieg" : "das größte Gefälle"} in Prozent?`, [text(`${delta > 0 ? "Der größte Anstieg" : "Das größte Gefälle"} beträgt `, nn(percent, [mis(Math.abs(slope), "Das ist der Wert in m pro km. Prozent heißt Meter auf 100 m.", `${fmt(Math.abs(slope))} m auf 1000 m sind ${fmt(Math.abs(slope) / 1000)} = ${pct(percent)}.`, "Teile durch 1000 und rechne in Prozent um.", 0, "m pro km in Prozent umrechnen."), mis(r6(Math.abs(slope) / 1000), `${fmt(r6(Math.abs(slope) / 1000))} ist die Dezimalzahl; gefragt sind Prozent.`, "Prozent = Dezimalzahl mal 100.", "Multipliziere mit 100.", 0, "In Prozent angeben.")].filter((m) => m.value !== percent), { unit: "%", decimal: true }), ".")],
    `${fmt(Math.abs(slope))} m auf 1 km: Wie viel Prozent sind das?`, `${fmt(percent)} %`, [wl("Umrechnen", `${fmt(Math.abs(slope))} m auf 1 km = ${fmt(Math.abs(slope))} m auf 1000 m.`, `\\frac{${txf(Math.abs(slope))}\\,\\text{m}}{1000\\,\\text{m}}=${txf(r6(Math.abs(slope) / 1000))}`), wl("Prozent", `${fmt(r6(Math.abs(slope) / 1000))} = ${pct(percent)}`, `${txf(r6(Math.abs(slope) / 1000))}=${txf(percent)}\\,\\%`)]);
  return { context: `umformung 3 ${ctx.key} ${dir}`, steps: [s1r ? { ...s1, hintRetry: s1r } : s1, s2, s3, s4] };
});

