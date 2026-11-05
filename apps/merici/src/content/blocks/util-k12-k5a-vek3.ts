// Jahrgang 12/13 · Kapitel 5.3 (Teil, Datei k12-k5a): vek-addition, vek-linearkombination, vek-teilpunkte.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.3.

import type { BlockDef, Content, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  CTX5, ptLines, N, W, abLine, addV, blk, byLevel, choiceOf, cl, coin, diffTex, fm, isZeroV, isIntV, mt, mulV, mx, negV, pick, pm, ptInput, randInt, randPt, randV, retry, step,
  subV, sumTex, tn, tp, texAB, texCol, texPt, texVec, unitTex, vecInput, type V3, type Wrong, 
} from "./util-k12-k5";

export const vek3Blocks: BlockDef[] = [];
const gen = (g: (rng: Rng) => Draft | null) => (_l: number, rng: Rng) => retry(() => g(rng));
const reg = (id: string, g1: (r: Rng) => Draft | null, g2: (r: Rng) => Draft | null, g3: (r: Rng) => Draft | null) => vek3Blocks.push(blk(id, byLevel(gen(g1), gen(g2), gen(g3))));
const colTxt = (v: readonly number[], unit?: string) => `(${v.map(fm).join(" | ")})ᵀ${unit ? " " + unit : ""}`;

/** unabhängige gleichartige Schritte zu EINEM Schritt: Eingabezeilen untereinander, Lösungswege nacheinander */
const joinSteps = (instruction: string, hint: string, explanation: string, ...ss: ReturnType<typeof step>[]) =>
  step(instruction, ss.flatMap((x) => x.content), hint, explanation, ss.flatMap((x) => x.worked ?? []));

type Term = { s: 1 | -1; v: readonly number[]; name: string; r?: number };
/** Zeile i einer Linearkombination als TeX, z. B. 3-(-1)+2 oder 2\cdot 4-3\cdot(-1) */
function rowTex(terms: Term[], i: number): string {
  return terms.map((t, k) => {
    const factor = t.r !== undefined && t.r !== 1 ? `${tp(t.r)}\\cdot ` : "";
    const val = `${factor}${tp(t.v[i])}`;
    if (k === 0) return t.s === 1 ? (factor ? val : tn(t.v[i])) : `-${val}`;
    return `${t.s === 1 ? "+" : "-"}${val}`;
  }).join("");
}
const valOf = (terms: Term[]): V3 => terms.reduce<V3>((acc, t) => addV(acc, mulV(t.v, t.s * (t.r ?? 1))), [0, 0, 0]);
const chain = (terms: Term[]): string => `${terms.map((t, k) => `${k === 0 ? (t.s === 1 ? "" : "-") : t.s === 1 ? "+" : "-"}${t.r !== undefined && t.r !== 1 ? `${tp(Math.abs(t.r))}\\cdot ` : ""}${texVec(t.v)}`).join("")}`;
const givenV = (items: [string, V3][]): Content => mt(items.map(([n, v]) => `\\vec{${n}}=${texVec(v)}`).join(",\\quad "));

// ===========================================================================
// 1. vek-addition

function addLv1(rng: Rng): Draft | null {
  const a = randV(rng, 0, 6), b = randV(rng, -3, 6);
  if (b.every((x) => x >= 0) || isZeroV(a)) return null;
  const sum = addV(a, b);
  const wrongs: Wrong[] = [
    { v: subV(a, b), message: "Du hast subtrahiert; bei a + b wird addiert.", next: "Addiere Zeile für Zeile.", why: "Die Komponenten wurden voneinander abgezogen, obwohl a + b addiert wird: Jede Zeile wird einzeln addiert.", short: "Richtig: a + b zeilenweise addieren.", tag: "Subtrahiert statt addiert" },
    { v: a.map((x, i) => x + Math.abs(b[i])) as V3, message: "Achte auf das Vorzeichen: Eine negative Komponente macht die Summe kleiner.", next: "Zum Beispiel 3 + (−1) = 2.", why: "Die negative Komponente von b wurde wie eine positive addiert: Minus macht die Summe kleiner.", short: "Richtig: das Vorzeichen der Komponente von b beachten.", tag: "Vorzeichen der Komponente" },
  ];
  const terms: Term[] = [{ s: 1, v: a, name: "a" }, { s: 1, v: b, name: "b" }];
  const s = step("Berechne die Summe der beiden Vektoren.", [vecInput(sum, { lead: "\\vec{a}+\\vec{b}=", wrongs })], "Addiere Zeile für Zeile.", colTxt(sum), [
    W("Summe", "Komponente für Komponente addieren.", `\\vec{a}+\\vec{b}=${chain(terms)}=${texCol([0, 1, 2].map((i) => rowTex(terms, i)))}=${texVec(sum)}`),
  ]);
  return { intro: [givenV([["a", a], ["b", b]])], steps: [s], context: "add1" };
}
function addLv2(rng: Rng): Draft | null {
  const a = randV(rng, -5, 5), b = randV(rng, -5, 5), c = randV(rng, -5, 5);
  if (isZeroV(a) || isZeroV(b) || isZeroV(c)) return null;
  const t1: Term[] = [{ s: 1, v: a, name: "a" }, { s: -1, v: b, name: "b" }];
  const t2: Term[] = [...t1, { s: 1, v: c, name: "c" }];
  const d1 = valOf(t1), d2 = valOf(t2);
  if (d1.every((x, i) => x === addV(a, b)[i])) return null;
  const s1 = step("Berechne zuerst a − b.", [vecInput(d1, { lead: "\\vec{a}-\\vec{b}=", wrongs: [
    { v: addV(a, b), message: "Du hast die Vorzeichen von b nicht umgekehrt: Bei a − b wird b subtrahiert.", next: "Minus minus ist plus: 3 − (−1) = 4.", why: "b wird subtrahiert: Jede Komponente von b bekommt beim Abziehen das umgekehrte Vorzeichen.", short: "Richtig: a − b, also jede Komponente von b mit umgekehrtem Vorzeichen addieren.", tag: "Vorzeichen von b" },
    { v: subV(b, a), message: "Das ist b − a. Die Reihenfolge ist wichtig.", next: "a steht vorn.", why: "Die Reihenfolge wurde vertauscht: Bei a − b steht a vorn, b wird abgezogen.", short: "Richtig: a − b, a steht vorn.", tag: "Reihenfolge vertauscht" },
  ] })], "Subtrahiere Zeile für Zeile; Minus minus ist plus.", colTxt(d1), [
    W("Differenz", "Komponente für Komponente subtrahieren; Klammern um negative Zahlen.", `\\vec{a}-\\vec{b}=${chain(t1)}=${texCol([0, 1, 2].map((i) => rowTex(t1, i)))}=${texVec(d1)}`),
  ]);
  const s2 = step("Berechne a − b + c.", [vecInput(d2, { lead: "\\vec{a}-\\vec{b}+\\vec{c}=", wrongs: [
    { v: subV(d1, c), message: "Du hast c subtrahiert; in der Aufgabe steht + c.", next: "Addiere c zum Zwischenergebnis.", why: "Vor c steht in der Aufgabe ein Plus: Das Zwischenergebnis und c werden addiert, nicht subtrahiert.", short: "Richtig: c zum Zwischenergebnis addieren.", tag: "c subtrahiert" },
    { v: addV(addV(a, b), c), message: "Du hast b addiert; in der Aufgabe steht − b.", next: "Verwende das Zwischenergebnis aus dem ersten Schritt.", why: "Statt das Zwischenergebnis aus Schritt 1 zu verwenden, wurde a + b gerechnet.", short: "Richtig: das Zwischenergebnis a − b plus c.", tag: "b addiert" },
  ] })], "Addiere c zum Zwischenergebnis.", colTxt(d2), [
    W("Summe", "Zwischenergebnis plus c.", `\\vec{a}-\\vec{b}+\\vec{c}=${texVec(d1)}+${texVec(c)}=${texCol([0, 1, 2].map((i) => sumTex(d1[i], c[i])))}=${texVec(d2)}`),
  ]);
  return { intro: [givenV([["a", a], ["b", b], ["c", c]])], steps: [s1, s2], context: "add2" };
}
function addLv3(rng: Rng): Draft | null {
  const kind = pick(rng, ["klammer", "klammer", "null"] as const);
  const a = randV(rng, -5, 5), b = randV(rng, -5, 5), c = randV(rng, -5, 5);
  if (isZeroV(a) || isZeroV(b) || isZeroV(c)) return null;
  if (kind === "klammer") {
    const bc = subV(b, c);
    const res = subV(a, bc);
    if (isZeroV(bc) || isZeroV(res)) return null;
    const wrongRes = subV(subV(a, b), c);
    if (wrongRes.every((x, i) => x === res[i])) return null;
    const s1 = step("Berechne zuerst die Klammer b − c.", [vecInput(bc, { lead: "\\vec{b}-\\vec{c}=", wrongs: [{ v: addV(b, c), message: "Du hast die Vorzeichen von c nicht umgekehrt.", next: "Minus minus ist plus.", why: "In der Klammer steht b − c: c wird abgezogen, das dreht die Vorzeichen seiner Komponenten.", short: "Richtig: b − c, c mit umgekehrten Vorzeichen addieren.", tag: "Vorzeichen von c" }, { v: subV(c, b), message: "Das ist c − b. Die Reihenfolge ist wichtig.", next: "b steht vorn.", why: "Die Reihenfolge in der Klammer ist b − c, nicht c − b.", short: "Richtig: b − c, b steht vorn.", tag: "Reihenfolge vertauscht" }] })], "Subtrahiere Zeile für Zeile.", colTxt(bc), [
      W("Klammer", "Zuerst die Klammer ausrechnen.", `\\vec{b}-\\vec{c}=${texVec(b)}-${texVec(c)}=${texCol([0, 1, 2].map((i) => diffTex(b[i], c[i])))}=${texVec(bc)}`),
    ]);
    const s2 = step("Berechne a − (b − c).", [vecInput(res, { lead: "\\vec{a}-\\left(\\vec{b}-\\vec{c}\\right)=", wrongs: [{ v: wrongRes, message: "Das Minus vor der Klammer ändert beide Vorzeichen in der Klammer: a − b + c.", next: "Ziehe das Ergebnis der Klammer von a ab.", why: "Das Minus vor der Klammer dreht das Vorzeichen des ganzen Klammerergebnisses: a − (b − c) = a − b + c.", short: "Richtig: a minus das Ergebnis der Klammer (a − b + c).", tag: "Minus vor der Klammer" }, { v: addV(a, bc), message: "Vor der Klammer steht ein Minus: Das Ergebnis der Klammer wird abgezogen.", next: "Subtrahiere das Klammerergebnis von a.", why: "Das Klammerergebnis wird subtrahiert, nicht addiert: Das Minus vor der Klammer gilt für das ganze Ergebnis.", short: "Richtig: a − (b − c).", tag: "Addiert statt subtrahiert" }] })], "Ziehe das Ergebnis der Klammer von a ab.", colTxt(res), [
      W("Abziehen", "a minus das Ergebnis der Klammer.", `\\vec{a}-\\left(\\vec{b}-\\vec{c}\\right)=${texVec(a)}-${texVec(bc)}=${texCol([0, 1, 2].map((i) => diffTex(a[i], bc[i])))}=${texVec(res)}`),
    ]);
    return { intro: [givenV([["a", a], ["b", b], ["c", c]])], steps: [s1, s2], context: "add3-klammer" };
  }
  const sum3 = addV(addV(a, b), c);
  if (isZeroV(sum3)) return null;
  const d = negV(sum3);
  const t3: Term[] = [{ s: 1, v: a, name: "a" }, { s: 1, v: b, name: "b" }, { s: 1, v: c, name: "c" }];
  const s1 = step("Berechne a + b + c.", [vecInput(sum3, { lead: "\\vec{a}+\\vec{b}+\\vec{c}=", wrongs: [{ v: subV(subV(a, b), c), message: "Du hast b und c subtrahiert; in der Aufgabe wird addiert.", next: "Addiere Zeile für Zeile.", why: "In der Aufgabe steht a + b + c: b und c werden addiert, nicht abgezogen.", short: "Richtig: a + b + c Zeile für Zeile addieren.", tag: "Subtrahiert statt addiert" }] })], "Addiere Zeile für Zeile.", colTxt(sum3), [
    W("Summe", "Komponente für Komponente addieren.", `\\vec{a}+\\vec{b}+\\vec{c}=${chain(t3)}=${texCol([0, 1, 2].map((i) => rowTex(t3, i)))}=${texVec(sum3)}`),
  ]);
  const s2 = step("Bestimme den Vektor d so, dass a + b + c + d der Nullvektor ist.", [vecInput(d, { lead: "\\vec{d}=", wrongs: [{ v: sum3, message: "Das ist die Summe a + b + c. Damit die Summe 0 wird, braucht man den Gegenvektor.", next: "d muss die Summe aufheben.", why: "Damit a + b + c + d = o gilt, muss d jede Komponente der Summe auf 0 ergänzen: d = −(a + b + c).", short: "Richtig: d ist der Gegenvektor von a + b + c.", tag: "Gegenvektor fehlt" }] })], "d ist der Gegenvektor von a + b + c.", colTxt(d), [
    W("Gegenvektor", "a + b + c + d = o heißt: d ist der Gegenvektor der Summe.", `\\vec{d}=-\\left(\\vec{a}+\\vec{b}+\\vec{c}\\right)=-${texVec(sum3)}=${texVec(d)}`),
    W("Probe", "Die Summe aller vier Vektoren ist der Nullvektor.", `${texVec(sum3)}+${texVec(d)}=${texVec([0, 0, 0])}`),
  ]);
  return { intro: [givenV([["a", a], ["b", b], ["c", c]])], steps: [s1, s2], context: "add3-null" };
}
reg("vek-addition", addLv1, addLv2, addLv3);

// ===========================================================================
// 2. vek-linearkombination

function mulWrongs(a: V3, r: number): Wrong[] {
  const w: Wrong[] = [
    { v: a.map((x) => x + r) as V3, message: `Du hast ${tnTxt(r)} zu den Komponenten addiert; mit ${tnTxt(r)} wird multipliziert.`, next: "Multipliziere jede Komponente mit dem Faktor.", why: `Der Faktor ${tnTxt(r)} multipliziert jede Komponente; addiert wurde er nur einmal zu jeder Komponente.`, short: `Richtig: jede Komponente mit ${tnTxt(r)} multiplizieren.`, tag: "Addiert statt multipliziert" },
    { v: a.map((x, i) => (i === 0 ? x * r : x)) as V3, message: "Du hast nur die erste Komponente multipliziert; der Faktor gilt für alle.", next: "Multipliziere jede Komponente mit dem Faktor.", why: "Der Faktor wurde nur auf die erste Komponente angewandt, gilt aber für jede Zeile.", short: "Richtig: alle drei Komponenten mit dem Faktor multiplizieren.", tag: "Faktor nur in Zeile 1" },
  ];
  return w;
}
const tnTxt = (r: number) => fm(r);

function linLv1(rng: Rng): Draft | null {
  const a = randV(rng, -2, 4), b = randV(rng, -2, 4);
  const r = pick(rng, [2, 3, 4, 5]), s = pick(rng, [2, 3, 4]);
  if (isZeroV(a) || isZeroV(b)) return null;
  const ra = mulV(a, r), sb = mulV(b, s), sum = addV(ra, sb);
  const s1 = step(`Berechne ${r}a.`, [vecInput(ra, { lead: `${r}\\cdot\\vec{a}=`, wrongs: mulWrongs(a, r) })], "Jede Komponente wird mit dem Faktor multipliziert.", colTxt(ra), [W("Vervielfachen", "Jede Komponente mit dem Faktor multiplizieren.", `${r}\\cdot\\vec{a}=${r}\\cdot ${texVec(a)}=${texCol(a.map((x) => `${r}\\cdot ${tp(x)}`))}=${texVec(ra)}`)]);
  const s2 = step(`Berechne ${s}b.`, [vecInput(sb, { lead: `${s}\\cdot\\vec{b}=`, wrongs: mulWrongs(b, s) })], "Jede Komponente wird mit dem Faktor multipliziert.", colTxt(sb), [W("Vervielfachen", "Jede Komponente mit dem Faktor multiplizieren.", `${s}\\cdot\\vec{b}=${s}\\cdot ${texVec(b)}=${texCol(b.map((x) => `${s}\\cdot ${tp(x)}`))}=${texVec(sb)}`)]);
  const s3 = step(`Berechne ${r}a + ${s}b.`, [vecInput(sum, { lead: `${r}\\vec{a}+${s}\\vec{b}=`, wrongs: [{ v: mulV(addV(a, b), r + s), message: "Jeder Vektor hat seinen eigenen Faktor; man darf nicht zuerst a + b bilden und dann mit der Summe der Faktoren multiplizieren.", next: "Addiere die beiden Ergebnisse aus den ersten Schritten." }] })], "Addiere die beiden Vektoren aus den ersten Schritten.", colTxt(sum), [W("Summe", "Die Ergebnisse der ersten beiden Schritte addieren.", `${r}\\vec{a}+${s}\\vec{b}=${texVec(ra)}+${texVec(sb)}=${texCol([0, 1, 2].map((i) => sumTex(ra[i], sb[i])))}=${texVec(sum)}`)]);
  const s12 = joinSteps(`Berechne ${r}a und ${s}b.`, "Jede Komponente wird mit dem Faktor des Vektors multipliziert.", `${colTxt(ra)} und ${colTxt(sb)}`, s1, s2);
  return { intro: [givenV([["a", a], ["b", b]])], steps: [s12, s3], context: "lin1" };
}

function linLv2(rng: Rng): Draft | null {
  if (rng() < 0.4) {
    // Lückenvariante: b = r · a mit Lücken in zwei Spalten
    const r = pick(rng, [2, 3, 4, 5, -2, -3]);
    const a = randV(rng, -4, 4);
    if (isZeroV(a) || a.some((x) => x === 0)) return null;
    const b = mulV(a, r);
    const p = randInt(rng, 0, 2);
    let q = randInt(rng, 0, 2);
    if (q === p) q = (q + 1) % 3;
    const f = mx();
    const holeB = N(b[p], [pm(cl(a[p] + r), `Hier wird multipliziert, nicht addiert.`, "Jede Komponente wird mit dem Faktor multipliziert.", "Multipliziere die Komponente der rechten Seite mit dem Faktor.", 0, undefined, "lin.addiert")], { width: 3 });
    const holeA = N(a[q], [pm(cl(b[q] * r), "Das Vervielfachen ist hier die Rechnung, die in die andere Richtung läuft: Teile durch den Faktor.", "Die linke Komponente ist das r-Fache der rechten.", "Teile die linke Komponente durch den Faktor.", 0, undefined, "lin.mal-statt-geteilt")], { width: 3 });
    const left = b.map((x, i) => (i === p ? null : tn(x))), right = a.map((x, i) => (i === q ? null : tn(x)));
    f.t("\\begin{pmatrix}");
    left.forEach((x, i) => { if (i) f.t("\\\\"); if (x === null) f.gap(holeB); else f.t(x); });
    f.t(`\\end{pmatrix}=${tn(r)}\\cdot\\begin{pmatrix}`);
    right.forEach((x, i) => { if (i) f.t("\\\\"); if (x === null) f.gap(holeA); else f.t(x); });
    f.t("\\end{pmatrix}");
    const s = step("Ergänze die fehlenden Komponenten.", [f.done()], "Der Faktor gilt für jede Zeile: Aus einer bekannten Zeile folgt die fehlende Komponente.", `${b[p]} und ${a[q]}`, [
      W("Zeile mit Lücke links", "Rechts steht die Komponente schon.", `${tn(r)}\\cdot ${tp(a[p])}=${tn(b[p])}`),
      W("Zeile mit Lücke rechts", "Links steht die Komponente schon: Teile durch den Faktor.", `${tn(b[q])}:${tp(r)}=${tn(a[q])}`),
    ]);
    return { intro: [{ t: "text", parts: ["Ein Vektor ist das Vielfache eines anderen Vektors."] }], steps: [s], context: "lin2-luecke" };
  }
  const den = pick(rng, [2, 3, 4]);
  const a = randV(rng, -3, 3).map((x) => x * den) as V3;
  const b = randV(rng, -3, 3);
  const r = 1 / den, s = pick(rng, [-3, -2, 3, 2, -1]);
  if (isZeroV(a) || isZeroV(b)) return null;
  const ra = mulV(a, r), sb = mulV(b, s), sum = addV(ra, sb);
  if (!isIntV(ra)) return null;
  const rTex = `\\frac{1}{${den}}`;
  const s1 = step(`Berechne ${den === 2 ? "½" : den === 3 ? "⅓" : "¼"}a.`, [vecInput(ra, { lead: `${rTex}\\cdot\\vec{a}=`, wrongs: [{ v: mulV(a, den), message: `Du hast mit ${den} multipliziert; gesucht ist der ${den}-te Teil.`, next: `Teile jede Komponente durch ${den}.` }, { v: a.map((x) => x - den) as V3, message: `Du hast ${den} abgezogen; es wird durch ${den} geteilt.`, next: `Teile jede Komponente durch ${den}.` }] })], `Teile jede Komponente durch ${den}.`, colTxt(ra), [W("Teilen", `Jede Komponente durch ${den} teilen.`, `${rTex}\\cdot\\vec{a}=${rTex}\\cdot ${texVec(a)}=${texCol(a.map((x) => `${tp(x)}:${den}`))}=${texVec(ra)}`)]);
  const s2 = step(`Berechne ${tn(s)}b.`, [vecInput(sb, { lead: `${tp(s)}\\cdot\\vec{b}=`, wrongs: mulWrongs(b, s) })], "Jede Komponente wird mit dem Faktor multipliziert; Minus beachten.", colTxt(sb), [W("Vervielfachen", "Jede Komponente mit dem Faktor multiplizieren.", `${tp(s)}\\cdot\\vec{b}=${tp(s)}\\cdot ${texVec(b)}=${texCol(b.map((x) => `${tp(s)}\\cdot ${tp(x)}`))}=${texVec(sb)}`)]);
  const s3 = step(`Berechne ${den === 2 ? "½" : den === 3 ? "⅓" : "¼"}a ${s < 0 ? "−" : "+"} ${Math.abs(s)}b.`, [vecInput(sum, { lead: `${rTex}\\vec{a}${s < 0 ? "-" : "+"}${Math.abs(s)}\\vec{b}=`, wrongs: [{ v: addV(ra, mulV(b, Math.abs(s))), message: s < 0 ? `Das Minus gilt für den ganzen Vektor ${Math.abs(s)}b.` : "Prüfe die Vorzeichen der Summe." }, { v: addV(ra, sb).map((x) => -x) as V3, message: "Das Gesamtergebnis hat das falsche Vorzeichen." }] })], "Addiere die Ergebnisse der ersten beiden Schritte.", colTxt(sum), [W("Summe", "Die Ergebnisse der ersten beiden Schritte addieren.", `${rTex}\\vec{a}${s < 0 ? "-" : "+"}${Math.abs(s)}\\vec{b}=${texVec(ra)}+${texVec(sb)}=${texCol([0, 1, 2].map((i) => sumTex(ra[i], sb[i])))}=${texVec(sum)}`)]);
  const s12 = joinSteps(`Berechne ${den === 2 ? "½" : den === 3 ? "⅓" : "¼"}a und ${tn(s)}b.`, "Jede Komponente wird mit dem Faktor des Vektors multipliziert; Minus beachten.", `${colTxt(ra)} und ${colTxt(sb)}`, s1, s2);
  return { intro: [givenV([["a", a], ["b", b]])], steps: [s12, s3], context: "lin2" };
}

function linLv3(rng: Rng): Draft | null {
  if (rng() < 0.4) {
    // nach x auflösen
    const a = randV(rng, -4, 4), b = randV(rng, -4, 4);
    if (isZeroV(a) || isZeroV(b)) return null;
    const t = coin(rng);
    const r = pick(rng, [2, 3, -2, 3]);
    const x = t ? subV(mulV(b, r), a) : subV(mulV(a, r), b);
    if (isZeroV(x)) return null;
    const eq = t ? `\\vec{a}+\\vec{x}=${tn(r)}\\vec{b}` : `${tn(r)}\\vec{a}-\\vec{x}=\\vec{b}`;
    const right = t ? `$\\vec{x}=${tn(r)}\\vec{b}-\\vec{a}$` : `$\\vec{x}=${tn(r)}\\vec{a}-\\vec{b}$`;
    const wrongs = t
      ? [{ text: `$\\vec{x}=\\vec{a}${r < 0 ? "+" + tn(-r) : "-" + tn(r)}\\vec{b}$`, message: "Subtrahiere a auf beiden Seiten: Links bleibt x, rechts steht r·b − a.", next: "Bringe a mit umgekehrtem Vorzeichen auf die rechte Seite." }, { text: `$\\vec{x}=${tn(r)}\\vec{b}+\\vec{a}$`, message: "Beim Umstellen wechselt das Vorzeichen von a: Es wird auf beiden Seiten subtrahiert.", next: "Subtrahiere a auf beiden Seiten." }]
      : [{ text: `$\\vec{x}=\\vec{b}${r < 0 ? "+" + tn(-r) : "-" + tn(r)}\\vec{a}$`, message: "Das ist der Gegenvektor der Lösung: Auch x muss positiv werden.", next: "Addiere x und subtrahiere b auf beiden Seiten." }, { text: `$\\vec{x}=${tn(r)}\\vec{a}+\\vec{b}$`, message: "Beim Umstellen wechselt das Vorzeichen von b.", next: "Subtrahiere b auf beiden Seiten und addiere x." }];
    const s1 = step("Stelle die Gleichung nach x um.", [mt(eq), choiceOf(rng, right, wrongs.map((o) => ({ ...o, short: o.message })))], "Bringe alles außer x auf die andere Seite.", right.replace(/\$/g, "").replace(/\\vec\{(\w)\}/g, "$1").replace(/-/g, "−"), [W("Umstellen", "Auf beiden Seiten rechnen, bis x allein steht.", t ? `\\vec{a}+\\vec{x}=${tn(r)}\\vec{b}\\ \\Rightarrow\\ \\vec{x}=${tn(r)}\\vec{b}-\\vec{a}` : `${tn(r)}\\vec{a}-\\vec{x}=\\vec{b}\\ \\Rightarrow\\ \\vec{x}=${tn(r)}\\vec{a}-\\vec{b}`)]);
    const lhs = t ? `${tn(r)}\\vec{b}-\\vec{a}` : `${tn(r)}\\vec{a}-\\vec{b}`;
    const first = t ? b : a, second = t ? a : b;
    const s2 = step("Berechne den Vektor x.", [givenV([["a", a], ["b", b]]), vecInput(x, { lead: "\\vec{x}=", wrongs: [{ v: negV(x), message: "Das ist der Gegenvektor: Prüfe, welcher Vektor abgezogen wird.", next: "Setze die Vektoren in die umgestellte Gleichung ein." }] })], "Setze a und b in die umgestellte Gleichung ein.", colTxt(x), [W("Einsetzen", "Ergebnis der Umformung mit den gegebenen Vektoren.", `\\vec{x}=${lhs}=${tn(r)}\\cdot ${texVec(first)}-${texVec(second)}=${texCol([0, 1, 2].map((i) => `${tn(r)}\\cdot ${tp(first[i])}-${tp(second[i])}`))}=${texVec(x)}`)]);
    return { steps: [s1, s2], context: "lin3-gleichung" };
  }
  // Term vereinfachen: p(a − b) + s·b + t·a
  const p = pick(rng, [-4, -3, -2, 2, 3, 4]), sCo = pick(rng, [-2, -1, 1, 2, 3]), tCo = pick(rng, [-2, -1, 1, 2, 3]);
  const ca = p + tCo, cb = -p + sCo;
  if (ca === 0 || cb === 0 || ca === p || cb === -p) return null;
  const a = randV(rng, -3, 3), b = randV(rng, -3, 3);
  if (isZeroV(a) || isZeroV(b)) return null;
  const res = addV(mulV(a, ca), mulV(b, cb));
  const cf = (c: number, v: string) => (c === 1 ? v : c === -1 ? `-${v}` : `${tn(c)}${v}`);
  const expr = `${tn(p)}\\left(\\vec{a}-\\vec{b}\\right)${sCo < 0 ? "-" : "+"}${Math.abs(sCo) === 1 ? "" : Math.abs(sCo)}\\vec{b}${tCo < 0 ? "-" : "+"}${Math.abs(tCo) === 1 ? "" : Math.abs(tCo)}\\vec{a}`;
  const f = mx().t("=").num(ca, [pm(p, "Vergiss das a außerhalb der Klammer nicht: Es kommt noch dazu.", "Der Vektor a kommt in der Klammer und außerhalb vor.", "Sammle alle Vielfachen von a.", 0, undefined, "lin.sammeln"), pm(p - tCo, "Prüfe das Vorzeichen des Faktors außerhalb der Klammer.", "Vorzeichen beim Zusammenfassen.", "Addiere die Vielfachen von a.", 0, undefined, "lin.vorzeichen")], { width: 3 }).t("\\cdot\\vec{a}+").num(cb, [pm(p + sCo, `${tn(p)}·(−b) ergibt ${tn(-p)}b, nicht ${tn(p)}b.`, "Das Minus in der Klammer ändert das Vorzeichen.", "Multipliziere die Klammer aus: Beide Summanden mit dem Faktor.", 0, undefined, "lin.minus-klammer")], { width: 3 }).t("\\cdot\\vec{b}").done();
  const s1 = step("Löse die Klammer auf und fasse zusammen: Trage die Faktoren ein.", [mt(`${expr}`), f], "Löse die Klammer auf und sammle die Vielfachen von a und b.", `${ca}a ${cb < 0 ? "−" : "+"} ${Math.abs(cb)}b`, [
    W("Klammer auflösen", "Beide Summanden in der Klammer mit dem Faktor multiplizieren.", `${expr}=${cf(p, "\\vec{a}")}${-p < 0 ? "-" : "+"}${Math.abs(p) === 1 ? "" : Math.abs(p)}\\vec{b}${sCo < 0 ? "-" : "+"}${Math.abs(sCo) === 1 ? "" : Math.abs(sCo)}\\vec{b}${tCo < 0 ? "-" : "+"}${Math.abs(tCo) === 1 ? "" : Math.abs(tCo)}\\vec{a}`),
    W("Zusammenfassen", "Gleiche Vektoren sammeln.", `=\\left(${tn(p)}${tCo < 0 ? "-" : "+"}${Math.abs(tCo)}\\right)\\vec{a}+\\left(${tn(-p)}${sCo < 0 ? "-" : "+"}${Math.abs(sCo)}\\right)\\vec{b}=${cf(ca, "\\vec{a}")}${cb < 0 ? "-" : "+"}${Math.abs(cb) === 1 ? "" : Math.abs(cb)}\\vec{b}`),
  ]);
  const s2 = step("Berechne den Vektor mit den gegebenen Vektoren a und b.", [givenV([["a", a], ["b", b]]), vecInput(res, { lead: "\\vec{v}=", wrongs: [{ v: addV(mulV(a, p), mulV(b, sCo)), message: "Verwende die zusammengefasste Form aus dem ersten Schritt.", next: "Setze a und b in ca·a + cb·b ein." }] })], "Setze die Vektoren in die vereinfachte Form ein.", colTxt(res), [
    W("Einsetzen", "Vereinfachte Form mit den gegebenen Vektoren.", `\\vec{v}=${cf(ca, "\\vec{a}")}${cb < 0 ? "-" : "+"}${Math.abs(cb) === 1 ? "" : Math.abs(cb)}\\vec{b}=${tn(ca)}\\cdot ${texVec(a)}${cb < 0 ? "-" : "+"}${Math.abs(cb)}\\cdot ${texVec(b)}=${texVec(res)}`),
  ]);
  return { steps: [s1, s2], context: "lin3-term" };
}
reg("vek-linearkombination", linLv1, linLv2, linLv3);

// ===========================================================================
// 3. vek-teilpunkte

const PTW = (A: V3, AB: V3, frac: number): Wrong[] => [
  { v: mulV(AB, frac), message: `Das ist ${frac === 0.5 ? "der halbe Vektor" : "ein Teil des Vektors AB"}; gesucht ist der Punkt: Er entsteht, wenn du den Teil zu A addierst.`, next: "Gehe von A aus um den Teil des Vektors.", why: "Der Teil des Weges wurde berechnet, aber der Startpunkt A fehlt noch: Der Punkt ist A plus der Teilvektor.", short: "Richtig: A plus den Teilvektor von AB.", tag: "Startpunkt fehlt" },
  { v: addV(A, AB), message: "Das ist der Endpunkt B – du bist den ganzen Weg gegangen.", next: "Gehe nur den Bruchteil des Weges.", why: `Der ganze Vektor AB führt zu B; gesucht ist nur der ${frac === 0.5 ? "halbe" : "Bruchteil des"} Weg.`, short: "Richtig: nur den Bruchteil von AB zu A addieren.", tag: "Ganzer Weg" },
];
function teilLv1(rng: Rng): Draft | null {
  const A = randPt(rng, -4, 6);
  const AB = [2 * randInt(rng, -4, 4), 2 * randInt(rng, -4, 4), 2 * randInt(rng, -4, 4)] as V3;
  if (isZeroV(AB)) return null;
  const B = addV(A, AB), Mid = addV(A, mulV(AB, 0.5));
  const s1 = step("Bestimme den Vektor AB.", [vecInput(AB, { lead: `${texAB("A", "B")}=`, wrongs: [{ v: negV(AB), message: "Du hast A − B gerechnet; die Spitze B steht vorn.", next: "Spitze minus Fuß." }, { v: addV(A, B), message: "Das ist die Summe der Punkte; für den Verbindungsvektor wird subtrahiert." }] })], "Spitze minus Fuß.", colTxt(AB), [W("AB", "Spitze minus Fuß.", abLine("A", "B", A, B))]);
  const s2 = step("Bestimme den Mittelpunkt M der Strecke AB: Gehe von A aus den halben Weg.", [ptInput(Mid, { name: "M", wrongs: [...PTW(A, AB, 0.5), { v: addV(A, B), message: "Du hast die Koordinaten addiert, aber nicht durch 2 geteilt." }] })], "Gehe von A aus den halben Weg zu B.", `M(${Mid.map(fm).join(" | ")})`, [W("Halber Weg", "Der Ortsvektor von M ist a plus der halbe Vektor AB.", `\\vec{m}=\\vec{a}+\\frac{1}{2}\\cdot ${texAB("A", "B")}=${texVec(A)}+\\frac{1}{2}\\cdot ${texVec(AB)}=${texCol([0, 1, 2].map((i) => `${tn(A[i])}+\\frac{1}{2}\\cdot ${tp(AB[i])}`))}=${texVec(Mid)}`)]);
  return { intro: [mt(`${texPt("A", A)},\\quad ${texPt("B", B)}`)], steps: [s1, s2], context: "teil1" };
}
function teilLv2(rng: Rng): Draft | null {
  const A = randPt(rng, -4, 6);
  if (rng() < 0.4) {
    // Punkt hinter B
    const AB = randV(rng, -5, 5);
    if (isZeroV(AB)) return null;
    const B = addV(A, AB), C = addV(B, AB);
    const s1 = step("Bestimme den Vektor AB.", [vecInput(AB, { lead: `${texAB("A", "B")}=`, wrongs: [{ v: negV(AB), message: "Du hast A − B gerechnet; die Spitze B steht vorn.", next: "Spitze minus Fuß." }, { v: addV(A, B), message: "Das ist die Summe der Punkte; für den Verbindungsvektor wird subtrahiert." }] })], "Spitze minus Fuß.", colTxt(AB), [W("AB", "Spitze minus Fuß.", abLine("A", "B", A, B))]);
    const s2 = step("Der Punkt C liegt auf der Geraden AB hinter B, und BC ist genauso lang wie AB. Bestimme C.", [ptInput(C, { name: "C", wrongs: [{ v: B, message: "Das ist B. C liegt noch einen Vektor AB weiter.", next: "Gehe von B aus noch einmal um AB." }, { v: addV(B, negV(AB)), message: "Das ist wieder A. C liegt hinter B, nicht vor A.", next: "Gehe von B aus in Richtung von AB weiter." }].filter((w) => !w.v.every((x, i) => x === C[i])) })], "Gehe von B aus noch einmal um den Vektor AB.", `C(${C.map(fm).join(" | ")})`, [W("Weiter von B", "C = B + AB.", `\\vec{c}=\\vec{b}+${texAB("A", "B")}=${texVec(B)}+${texVec(AB)}=${texCol([0, 1, 2].map((i) => sumTex(B[i], AB[i])))}=${texVec(C)}`)]);
    return { intro: [mt(`${texPt("A", A)},\\quad ${texPt("B", B)}`)], steps: [s1, s2], context: "teil2-hinter" };
  }
  const AB = [3 * randInt(rng, -3, 3), 3 * randInt(rng, -3, 3), 3 * randInt(rng, -3, 3)] as V3;
  if (isZeroV(AB)) return null;
  const B = addV(A, AB);
  const P = addV(A, mulV(AB, 1 / 3)), Q = addV(A, mulV(AB, 2 / 3));
  const s1 = step("Bestimme den Vektor AB.", [vecInput(AB, { lead: `${texAB("A", "B")}=`, wrongs: [{ v: negV(AB), message: "Du hast A − B gerechnet; die Spitze B steht vorn.", next: "Spitze minus Fuß." }, { v: addV(A, B), message: "Das ist die Summe der Punkte; für den Verbindungsvektor wird subtrahiert." }] })], "Spitze minus Fuß.", colTxt(AB), [W("AB", "Spitze minus Fuß.", abLine("A", "B", A, B))]);
  const s2 = step("Die Punkte P und Q teilen die Strecke AB in drei gleich lange Teile (P näher an A). Bestimme P und Q.", [ptInput(P, { name: "P", wrongs: [...PTW(A, AB, 1 / 3), { v: addV(A, mulV(AB, 0.5)), message: "Das ist die Mitte, nicht der Eindrittelpunkt.", next: "Gehe nur ein Drittel des Weges." }] })], "Gehe von A aus ein Drittel des Weges zu B.", `P(${P.map(fm).join(" | ")})`, [W("Ein Drittel", "P = A + ⅓·AB.", `\\vec{p}=\\vec{a}+\\frac{1}{3}\\cdot ${texAB("A", "B")}=${texVec(A)}+\\frac{1}{3}\\cdot ${texVec(AB)}=${texVec(P)}`)]);
  const s3 = step("Bestimme Q.", [ptInput(Q, { name: "Q", wrongs: [{ v: addV(A, mulV(AB, 0.5)), message: "Das ist die Mitte, nicht der Zweidrittelpunkt.", next: "Gehe zwei Drittel des Weges." }, { v: P, message: "Das ist P (ein Drittel). Q liegt bei zwei Dritteln.", next: "Gehe von A aus zwei Drittel von AB." }, ...PTW(A, AB, 2 / 3).slice(0, 1)] })], "Gehe von A aus zwei Drittel des Weges zu B.", `Q(${Q.map(fm).join(" | ")})`, [W("Zwei Drittel", "Q = A + ⅔·AB.", `\\vec{q}=\\vec{a}+\\frac{2}{3}\\cdot ${texAB("A", "B")}=${texVec(A)}+\\frac{2}{3}\\cdot ${texVec(AB)}=${texVec(Q)}`)]);
  const s23 = joinSteps(s2.instruction, "Gehe von A aus ein Drittel bzw. zwei Drittel des Vektors AB.", s2.explanation + " und " + s3.explanation, s2, s3);
  return { intro: [mt(`${texPt("A", A)},\\quad ${texPt("B", B)}`)], steps: [s1, s23], context: "teil2-drittel" };
}
const RATIOS: [number, number][] = [[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [1, 4]];
function teilLv3(rng: Rng): Draft | null {
  const [m, n] = pick(rng, RATIOS);
  const sum = m + n;
  const sach = coin(rng);
  let A: V3, AB: V3, unit: string | undefined, intro: Content[];
  if (sach) {
    const c = CTX5.find((x) => x.id === "seilbahn")!;
    const unitStep = 20;
    AB = [sum * randInt(rng, 2, 5) * unitStep, sum * randInt(rng, 1, 4) * unitStep, sum * randInt(rng, 1, 2) * unitStep].map((x, i) => (coin(rng) && i < 2 ? -x : x)) as V3;
    const ranges = [c.x1, c.x2, c.x3];
    A = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      const cand: number[] = [];
      for (let v = Math.ceil(ranges[i][0] / 100) * 100; v <= ranges[i][1]; v += 100) if (v + AB[i] >= ranges[i][0] && v + AB[i] <= ranges[i][1]) cand.push(v);
      if (!cand.length) return null;
      A[i] = pick(rng, cand);
    }
    unit = c.unit;
    const B = addV(A, AB);
    intro = [{ t: "text", parts: [`Eine Seilbahn führt von der Talstation A zur Bergstation B. Eine Stütze T steht auf der Strecke AB und teilt sie von A aus im Verhältnis ${m} : ${n}. ${c.axes}`] }, ...ptLines([["A", A], ["B", B]], unit)];
  } else {
    A = randPt(rng, -4, 6);
    AB = [sum * randInt(rng, -2, 2), sum * randInt(rng, -2, 2), sum * randInt(rng, -2, 2)] as V3;
    if (isZeroV(AB)) return null;
    const B = addV(A, AB);
    intro = [{ t: "text", parts: [`Der Punkt T teilt die Strecke AB von A aus im Verhältnis ${m} : ${n}.`] }, mt(`${texPt("A", A)},\\quad ${texPt("B", B)}`)];
  }
  const T = addV(A, mulV(AB, m / sum));
  const U = unitTex(unit);
  const f = mx().t(`${texAB("A", "T")}=\\frac{`).num(m, [], { width: 3 }).t("}{").num(sum, [pm(n, `${m} : ${n} heißt: ${m} von insgesamt ${sum} Teilen – nicht ${m} von ${n}.`, "Das Verhältnis zweier Teile ist nicht der Bruchteil der ganzen Strecke.", `Zähle alle Teile zusammen: ${m} + ${n}.`, 0, undefined, "teil.verhaeltnis")], { width: 3 }).t(`}\\cdot ${texAB("A", "B")}`).done();
  f.groups = [{ kind: "frac", num: 0, den: 1, value: [m, sum], reduce: "remark" }];
  const s1 = step(`Welchen Bruchteil von AB legt man von A bis T zurück? Trage den Bruch ein.`, [f], `Zähle die Teile: ${m} ${m === 1 ? "Teil" : "Teile"} bis T, ${n} ${n === 1 ? "Teil" : "Teile"} von T bis B.`, `${m}/${sum}`, [W("Teile zählen", `${m} ${m === 1 ? "Teil" : "Teile"} von A bis T und ${n} ${n === 1 ? "Teil" : "Teile"} von T bis B: insgesamt ${sum} Teile.`, `${texAB("A", "T")}=\\frac{${m}}{${m}+${n}}\\cdot ${texAB("A", "B")}=\\frac{${m}}{${sum}}\\cdot ${texAB("A", "B")}`)]);
  const s2 = step(`Bestimme den Punkt T${unit ? " (Koordinaten in m)" : ""}.`, [ptInput(T, { name: "T", unit, wrongs: [{ v: addV(A, mulV(AB, m / n)), message: `Der Bruchteil ist ${m} von ${sum}, nicht ${m} von ${n}.`, next: `Verwende $\\frac{${m}}{${sum}}$ von AB.` }, { v: addV(A, mulV(AB, n / sum)), message: `Das ist der Punkt, der AB im Verhältnis ${n} : ${m} teilt – von A aus sind es ${m} ${m === 1 ? "Teil" : "Teile"}.`, next: `Von A aus: ${m} ${m === 1 ? "Teil" : "Teile"}.` }, { v: mulV(AB, m / sum), message: "Das ist nur der Teilvektor; der Punkt T entsteht, wenn du ihn zu A addierst." }].filter((w) => !w.v.every((x, i) => Math.abs(x - T[i]) < 1e-9) && w.v.every((x) => Number.isFinite(x))) })], `Gehe von A aus $\\frac{${m}}{${sum}}$ des Vektors AB.`, `T(${T.map((x) => fm(x) + (unit ? " " + unit : "")).join(" | ")})`, [
    W("AB", "Spitze minus Fuß.", abLine("A", "B", A, addV(A, AB), unit)),
    W("Teilpunkt", `T = A + ${m}/${sum} · AB.`, `\\vec{t}=\\vec{a}+\\frac{${m}}{${sum}}\\cdot ${texAB("A", "B")}=${texVec(A, { unit })}+\\frac{${m}}{${sum}}\\cdot ${texVec(AB, { unit })}=${texCol([0, 1, 2].map((i) => `${tn(A[i])}+\\frac{${m}}{${sum}}\\cdot ${tp(AB[i])}`))}${U}=${texVec(T, { unit })}`),
  ]);
  return { intro, steps: [s1, s2], context: sach ? "teil3-seilbahn" : "teil3" };
}
reg("vek-teilpunkte", teilLv1, teilLv2, teilLv3);
