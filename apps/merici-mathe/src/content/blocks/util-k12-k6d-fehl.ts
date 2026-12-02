// Jahrgang 12/13 · Kapitel 6.5 (Datei k12-k6d): ebene-lage-fehlersuche (Fehler bei Lage, Durchstoßpunkt, Schnittgerade).
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.5, und Fehlerkatalog 0.6.

import type { BlockDef, Content, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import { W, regIn, text, step, subV, addV, mulV, dotV, crossV, isZeroV, isCollinear, texPl, texVec, texLine, texDot, texDotBr, makeLinePlane, makePlanePair, onPl, plFromNormal, type V3 } from "./util-k12-k6";
import { nf, fixedChoice, mixChoice, fm, tn, tp, cl, shuffle, pick, coin, randInt, retry, mx, mt, plus, kl, prodTxt, type NFWrong } from "./util-k12-k6d";
import { G, R, colSegs, fixRowStep, rowsContent, rowsTex as numTex, type RRow, type Seg } from "./util-k12-fehlerab";
import { numberedRows } from "@schule/luecken/src/content/math";

export const fehlBlocks: BlockDef[] = [];
const reg = regIn(fehlBlocks);

const gEq = (g: { p: V3; u: V3 }) => texLine("g", g.p, g.u);
const terms = (a: readonly number[], b: readonly number[]) => a.map((x, i) => cl(x * b[i]));
/** Auswahl „Zeile n“ mit n Zeilen; Zeilen davor sind richtig, Zeilen danach nur Folgen */
const lineSelN = (r: number, n: number) => {
  const m: Record<number, { message: string; why: string; tag: string; rule: string }> = {};
  for (let row = 1; row <= n; row++) {
    if (row < r) m[row - 1] = { message: "Diese Zeile ist richtig gerechnet; prüfe die Zeilen darunter.", why: "In dieser Zeile stimmt die Rechnung noch.", tag: "Zeile richtig", rule: "Vergleiche Zeile für Zeile: Die erste Abweichung ist die Fehlerzeile." };
    if (row > r) m[row - 1] = { message: "Hier steht nur die Folge des Fehlers; der Fehler passiert schon weiter oben.", why: "Diese Zeile übernimmt den Fehler aus einer früheren Zeile.", tag: "Folgefehler", rule: "Die Fehlerzeile ist die erste Abweichung, nicht ihre Folge." };
  }
  return fixedChoice(Array.from({ length: n }, (_, i) => `Zeile ${i + 1}`), r - 1, m, "Rechne die Zeilen von oben her nach.");
};
/** Schritt 1: Fehlerzeile finden (Leas Rechnung steht in der Aufgabe) */
function errStep(lea: readonly RRow[], ok: readonly RRow[], e: number, why: string, hint: string) {
  const lbl = () => `(${e + 1})`;
  return step("In welcher Zeile steckt der erste Fehler?", [lineSelN(e + 1, lea.length)], hint, `Zeile ${e + 1}`, [
    W("Fehlerzeile", `In Zeile ${e + 1} steckt der erste Fehler. ${why}`, numTex(lea.slice(e, e + 1), 0, lbl)),
    W("Richtige Zeile", `So lautet Zeile ${e + 1} richtig:`, numTex(ok.slice(e, e + 1), 0, lbl)),
  ]);
}
/** Zeilen ohne Felder aus TeX-Zeilen mit nummerierter Spalte */
const numRows = (rows: string[]) => mt(numberedRows(rows));
const dotWrongNum = (a: readonly number[], b: readonly number[]): NFWrong[] => {
  const val = dotV(a, b);
  const out: NFWrong[] = [];
  a.forEach((x, i) => { const t = x * b[i]; if (t !== 0 && (x < 0 || b[i] < 0)) out.push([cl(val - 2 * t), "Prüfe die Vorzeichen: Ein Minus in einem der Faktoren ändert das Vorzeichen des Produkts.", "Rechne jedes Produkt einzeln, dann addiere.", "Ein Minus in einem Faktor macht genau dieses Produkt negativ.", "Vorzeichen", "Minus mal Plus ergibt Minus.", "Produkte einzeln mit Vorzeichen berechnen."]); });
  if (val !== 0) out.push([-val, "Das Vorzeichen des Ergebnisses stimmt nicht: Rechne die Produkte einzeln und addiere sie.", "Rechne jedes Produkt einzeln, dann addiere.", "Das Vorzeichen des Ergebnisses folgt aus der Summe der Produkte.", "Vorzeichen", "Die Summe trägt das Vorzeichen des größeren Betrags.", "Produkte mit Vorzeichen addieren."]);
  return out;
};

// ---------------------------------------------------------------------------
// Stufe 1: ein Fehler in drei Zeilen

function fsA(rng: Rng): Draft | null {
  const lp = makeLinePlane(rng, pick(rng, ["parallel", "liegt"] as const));
  const { E, g } = lp;
  const r = 3;
  const intro: Content[] = [text("Aufgabe: Wie liegt die Gerade g zur Ebene E? So wurde gerechnet:"), mt(texPl(E)), mt(gEq(g)),
    numRows([`\\vec{u}\\cdot\\vec{n}=${texDotBr(g.u, E.n)}`, "=0", "\\text{Also: }g\\perp E", "\\text{Schnittwinkel }90^{\\circ}"])];
  const s1 = step("In welcher Zeile steckt der erste Fehler?", [...intro, lineSelN(r, 4)], `Rechne ${texDotBr(g.u, E.n)} selbst nach. Passt die Folgerung „g steht senkrecht auf E“ zum Ergebnis?`, "Zeile 3", [
    W("Nachrechnen", "Zeile 1 und 2 stimmen. Aber u · n = 0 heißt: u steht senkrecht auf n.", `\\vec{u}\\cdot\\vec{n}=0\\ \\Rightarrow\\ \\err{g\\text{ steht senkrecht auf }E}`),
  ]);
  const rightTxt = "Die Gerade g ist parallel zu E oder liegt in E.";
  const alts = shuffle(rng, ["Die Gerade g schneidet E in genau einem Punkt.", "Die Gerade g steht senkrecht auf der Ebene E.", "Die Gerade g liegt auf jeden Fall in der Ebene."]).slice(0, 2);
  const s2 = step("Was folgt aus u · n = 0 richtig?", [mixChoice(rng, { text: rightTxt }, alts.map((t) => ({ text: t, message: "Das folgt nicht aus u · n = 0: Das Skalarprodukt 0 bedeutet, dass u senkrecht auf n steht.", why: "u · n = 0 heißt: u steht senkrecht auf n, also verläuft g parallel zu E oder liegt in E.", tag: "u·n = 0 falsch gelesen", rule: "u · n = 0 ⇒ g parallel zu E oder g liegt in E.", next: "Welche Lage hat ein Vektor, der auf der Normalen senkrecht steht?" })))], "Was bedeutet u · n = 0 für den Winkel zwischen u und n?", rightTxt, [W("Folgerung", "u · n = 0: Der Richtungsvektor liegt in der Richtung der Ebene. Ob g in E liegt oder parallel verläuft, entscheidet ein Punkt von g.", `\\vec{u}\\cdot\\vec{n}=0\\ \\Rightarrow\\ g\\parallel E\\ \\text{oder}\\ g\\subset E`)]);
  return { intro: [], steps: [s1, s2], context: "fs1-A" };
}
function fsB(rng: Rng): Draft | null {
  const lp = makeLinePlane(rng, "schneidet");
  const { E, g, D, t } = lp;
  const t0 = t!;
  const wrongD = subV(g.p, mulV(g.u, t0));
  if (isZeroV(subV(wrongD, D!))) return null;
  const A = dotV(E.n, g.p), B = dotV(E.n, g.u);
  const setup = (sgn: "+" | "-") => colSegs(g.p.map((x, i) => [`${tn(x)}${sgn}${tp(t0)}\\cdot ${tp(g.u[i])}`]));
  const tMsg = { v: t0, msg: "t ist nur der Parameter; setze ihn in die Geradengleichung ein, um den Punkt zu erhalten." };
  const vals = (v: readonly number[], withWrong: boolean): Seg[] => colSegs(v.map((x) => [G(x, withWrong ? { wrong: [tMsg] } : {})]));
  const r1 = R(`${tn(A)}${plus(B)}\\,t`, [`${tn(E.d)}\\ \\Rightarrow\\ t=${tn(t0)}`]);
  const r2 = R("\\overrightarrow{OD}", ["\\vec{p}+t\\cdot\\vec{u}"]);
  const lea: RRow[] = [r1, r2, R("", [...setup("-"), "=", ...vals(wrongD, false)])];
  const ok: RRow[] = [r1, r2, R("", [...setup("+"), "=", ...vals(D!, true)])];
  const intro: Content[] = [text("Aufgabe: Bestimme den Durchstoßpunkt von g und E. So wurde gerechnet:"), mt(texPl(E)), mt(gEq(g)), rowsContent(lea)];
  const why = "Der Ortsvektor des Punktes ist Stützvektor plus t mal Richtungsvektor: Das Produkt t · u wird addiert, nicht subtrahiert.";
  const s1 = errStep(lea, ok, 2, why, `Rechne die drei Zeilen von oben nach unten nach. Stimmt $${tn(A)}${plus(B)}t=${tn(E.d)}$, und wo weicht dein Ergebnis ab?`);
  const s2 = fixRowStep({ ok, lea, errRow: 2, why, hint: "Rechne Zeile 3 noch einmal: Stützvektor plus t mal Richtungsvektor." });
  s2.hintRetry = `Rechne die erste Koordinate: ${kl(g.p[0])} + ${prodTxt(t0, g.u[0])}. Verfahre mit der zweiten und dritten Koordinate genauso.`;
  return { intro, steps: [s1, s2], context: "fs1-B" };
}
function fsC(rng: Rng): Draft | null {
  // Punktprobe mit Vorzeichenfehler: im Produkt (Zeile 1) oder beim Addieren (Zeile 2)
  const E0 = makeLinePlane(rng, "liegt");
  const { E } = E0;
  const inE = coin(rng);
  let P: V3 = E0.g.p;
  if (!inE) { const k = randInt(rng, 0, 2); P = [...P] as V3; P[k] = cl(P[k] + pick(rng, [-2, -1, 1, 2])); if (onPl(E, P)) return null; }
  const tt = terms(E.n, P);
  const neg = [0, 1, 2].filter((i) => tt[i] !== 0 && (E.n[i] < 0 || P[i] < 0));
  if (!neg.length) return null;
  const k = pick(rng, neg);
  const tWrong = [...tt]; tWrong[k] = -tWrong[k];
  const sW = tWrong.reduce((a, b) => a + b, 0), sR = tt.reduce((a, b) => a + b, 0);
  if (sW === sR) return null;
  const r = coin(rng) ? 1 : 2;
  const verdict = (s: number) => (s === E.d ? `${tn(s)}=${tn(E.d)}\\ \\Rightarrow\\ P\\in E` : `${tn(s)}\\neq ${tn(E.d)}\\ \\Rightarrow\\ P\\notin E`);
  const prods = E.n.map((x, i) => `${tp(x)}\\cdot ${tp(P[i])}`).join("+");
  const sumG = (vs: readonly number[]): Seg[] => vs.flatMap((v, i): Seg[] => (i ? ["+", G(v, { par: true, w: 2 })] : [G(v, { w: 2 })]));
  const row1 = (vs: readonly number[]) => R("\\vec{n}\\cdot\\vec{p}", [prods], ["=\\ ", ...sumG(vs)]);
  const row2 = (s: number) => R("", [G(s)]);
  const ok: RRow[] = [row1(tt), row2(sR)];
  const lea: RRow[] = [row1(r === 1 ? tWrong : tt), row2(sW)];
  const intro: Content[] = [text(`Aufgabe: Liegt P(${P.map(fm).join(" | ")}) in der Ebene E? So wurde gerechnet:`), mt(texPl(E)), rowsContent(lea), mt(verdict(sW))];
  const why = r === 1 ? "Eines der Produkte hat in Zeile 1 das falsche Vorzeichen: Minus mal Minus ergibt Plus, Plus mal Minus ergibt Minus." : "Die Summe in Zeile 2 passt nicht zu den Produkten aus Zeile 1.";
  const s1 = errStep(lea, ok, r - 1, why, "Rechne beide Zeilen einzeln nach: erst jedes Produkt mit seinem Vorzeichen, dann die Summe.");
  const s2 = fixRowStep({ ok, lea, errRow: r - 1, why, hint: r === 1 ? `Rechne $${prods}$ einzeln: Bei welchem Produkt stimmt das Vorzeichen nicht?` : `Addiere ${tt.map(tn).join(" + ")} erneut und vergleiche mit Zeile 2.` });
  s2.hintRetry = r === 1
    ? `In Zeile 1 ist das Produkt ${prodTxt(E.n[k], P[k])} betroffen. Rechne es mit den Vorzeichen neu und zähle danach alle Produkte zusammen.`
    : `Beginne in Zeile 2 mit ${fm(tt[0])} + ${kl(tt[1])}. Danach kommt das dritte Produkt dazu.`;
  return { intro, steps: [s1, s2], context: `fs1-C${r}-${inE}` };
}
function fsD(rng: Rng): Draft | null {
  const lp = makeLinePlane(rng, "schneidet");
  const { E, g, D, t } = lp;
  const t0 = t!;
  const A = dotV(E.n, g.p), B = dotV(E.n, g.u);
  const wrongP = subV(g.p, mulV(g.u, t0));
  const r1 = R(`${tn(A)}${plus(B)}\\,t`, [tn(E.d)]);
  const r2 = R("t", [tn(t0)]);
  const lea: RRow[] = [r1, r2, R("D", [G(t0)])];
  const ok: RRow[] = [r1, r2, R("D", ["\\left(", ...D!.flatMap((x, i): Seg[] => [...(i ? ["\\,|\\,"] : []), G(x, { wrong: [{ v: wrongP[i], msg: "Prüfe das Vorzeichen: Es heißt Stützvektor plus t mal Richtungsvektor." }] })]), "\\right)"])];
  const intro: Content[] = [text("Aufgabe: Bestimme den Durchstoßpunkt von g und E. So wurde gerechnet:"), mt(texPl(E)), mt(gEq(g)), rowsContent(lea)];
  const why = "t ist nur der Parameter, noch nicht der Punkt: Der Durchstoßpunkt entsteht, wenn t in die Geradengleichung eingesetzt wird.";
  const s1 = errStep(lea, ok, 2, why, "Prüfe die drei Zeilen von oben nach unten: die Gleichung für t, den Wert von t, den Punkt. Wo weicht dein Ergebnis ab?");
  const s2 = fixRowStep({ ok, lea, errRow: 2, why, hint: `Setze $t=${tn(t0)}$ in $\\vec{x}=${texVec(g.p)}+t\\cdot ${texVec(g.u)}$ ein. Welche drei Koordinaten erhältst du?` });
  s2.hintRetry = `Setze t = ${fm(t0)} in die erste Koordinate ein: ${kl(g.p[0])} + ${prodTxt(t0, g.u[0])}. Rechne die zweite und dritte Koordinate genauso.`;
  return { intro, steps: [s1, s2], context: "fs1-D" };
}
function fsL1(rng: Rng): Draft | null { return pick(rng, [fsA, fsB, fsC, fsD, fsA, fsB, fsC, fsD])(rng); }

// ---------------------------------------------------------------------------
// Stufe 2: fehlende Probe, Vorzeichen, d vergessen

const WHAT_RIGHT = ["Die Punktprobe mit dem Stützpunkt von g in der Gleichung von E.", "Das Einsetzen des Stützvektors von g in die Gleichung von E.", "Der Vergleich der Gleichung von E mit einem Punkt der Geraden g."];
const WHAT_WRONG = ["Eine zweite Probe, bei der der Richtungsvektor in E eingesetzt wird.", "Die Berechnung der Länge des Richtungsvektors von g und von n.", "Das Normieren des Normalenvektors auf die Länge 1 vor der Rechnung.", "Die Berechnung des Winkels zwischen Richtungs- und Normalenvektor.", "Eine Probe mit dem Normalenvektor anstelle des Stützvektors von g."];
function fs2Probe(rng: Rng): Draft | null {
  const rel = coin(rng) ? "liegt" : "parallel";
  const lp = makeLinePlane(rng, rel);
  const { E, g } = lp;
  const dp = dotV(E.n, g.p);
  const rows = numRows([`\\vec{u}\\cdot\\vec{n}=${texDotBr(g.u, E.n)}`, "=0", rel === "liegt" ? "\\text{Also: }g\\parallel E" : "\\text{Also: }g\\subset E"]);
  const intro: Content[] = [text("Aufgabe: Wie liegt die Gerade g zur Ebene E? So wurde gerechnet:"), mt(texPl(E)), mt(gEq(g)), rows];
  const rightTxt = pick(rng, WHAT_RIGHT);
  const wrongs = shuffle(rng, WHAT_WRONG).slice(0, 2);
  const s1 = step("Was fehlt in der Rechnung?", [...intro, mixChoice(rng, { text: rightTxt }, wrongs.map((t) => ({ text: t, message: "Das hilft hier nicht weiter: u · n = 0 sagt nur, dass g parallel zu E ist oder in E liegt.", why: "Nach u · n = 0 fehlt die Punktprobe mit dem Stützpunkt von g.", tag: "Probe fehlt", rule: "u · n = 0 ⇒ parallel oder liegt in E; die Punktprobe entscheidet.", next: "Was entscheidet zwischen parallel und in E liegen?" })))], "u · n = 0 lässt zwei Möglichkeiten offen. Was entscheidet zwischen ihnen?", rightTxt, [W("Was fehlt", "u · n = 0 heißt: parallel oder in E. Dazwischen entscheidet ein Punkt von g.", `\\vec{u}\\cdot\\vec{n}=0\\ \\Rightarrow\\ g\\parallel E\\ \\text{oder}\\ g\\subset E`)]);
  const spProds = E.n.map((x, i) => `${tp(x)}\\cdot ${tp(g.p[i])}`).join("+");
  const s2 = step("Setze den Stützpunkt von g in die linke Seite von E ein.", [...intro, mx().t("n_1p_1+n_2p_2+n_3p_3=").gap(nf(dp, dotWrongNum(E.n, g.p), { width: 3 })).done("left")], `Rechne $${spProds}$ einzeln: Was ergibt jedes Produkt?`, fm(dp), [W("Punktprobe", "Stützvektor mal Normalenvektor.", `\\begin{aligned}\\vec{p}\\cdot\\vec{n}&=${texDotBr(g.p, E.n)}\\\\&=${tn(dp)}\\end{aligned}`)]);
  const pi = [0, 1, 2].find((i) => E.n[i] !== 0 && g.p[i] !== 0) ?? [0, 1, 2].find((i) => E.n[i] !== 0) ?? 0;
  s2.hintRetry = `Beginne mit ${prodTxt(E.n[pi], g.p[pi])}. Rechne dann die beiden anderen Produkte einzeln und zähle sie zusammen.`;
  const opts = ["Die Gerade g liegt ganz in E (viele gemeinsame Punkte).", "Die Gerade g ist parallel zu E, ohne gemeinsamen Punkt.", "Die Gerade g schneidet E (genau ein gemeinsamer Punkt)."];
  const right = rel === "liegt" ? 0 : 1;
  const s3 = step("Wie liegt g zu E richtig?", [...intro, fixedChoice(opts, right, { 0: { message: `Der Stützpunkt ergibt ${fm(dp)} und die rechte Seite ist ${fm(E.d)}: Er liegt nicht in E.`, why: "Die Punktprobe entscheidet zwischen parallel und in E.", tag: "Punktprobe", rule: "p · n = d ⇒ g liegt in E; p · n ≠ d ⇒ g ist echt parallel." }, 1: { message: `Der Stützpunkt ergibt ${fm(dp)} und die rechte Seite ist ${fm(E.d)}: Er liegt in E.`, why: "Die Punktprobe entscheidet zwischen parallel und in E.", tag: "Punktprobe", rule: "p · n = d ⇒ g liegt in E; p · n ≠ d ⇒ g ist echt parallel." }, 2: { message: "Wegen u · n = 0 gibt es keinen einzelnen Durchstoßpunkt.", why: "u · n = 0 schließt einen Durchstoßpunkt aus.", tag: "Lage", rule: "u · n = 0 ⇒ kein einzelner Schnittpunkt." } }, "Vergleiche das Ergebnis der Punktprobe mit der rechten Seite.")], `Vergleiche dein Ergebnis mit der rechten Seite ${fm(E.d)}.`, opts[right], [W("Entscheidung", `Die Punktprobe ergibt ${fm(dp)}, die rechte Seite ist ${fm(E.d)}.`, `${tn(dp)}${dp === E.d ? "=" : "\\neq"}${tn(E.d)}\\ \\Rightarrow\\ ${rel === "liegt" ? "g\\subset E" : "g\\parallel E"}`)]);
  return { intro: [], steps: [s1, s2, s3], context: `fs2-probe-${rel}` };
}
function fs2Vz(rng: Rng): Draft | null {
  const lp = makeLinePlane(rng, "schneidet");
  const { E, g } = lp;
  const A = dotV(E.n, g.p), B = dotV(E.n, g.u);
  const r = coin(rng) ? 1 : 2;
  const a1 = r === 1 ? g.p : g.u;
  const tt = terms(E.n, a1);
  const neg = [0, 1, 2].filter((i) => tt[i] !== 0 && (E.n[i] < 0 || a1[i] < 0));
  if (!neg.length) return null;
  const k = pick(rng, neg);
  const tw = [...tt]; tw[k] = -tw[k];
  const wrongV = tw.reduce((a2, b2) => a2 + b2, 0);
  const rightV = r === 1 ? A : B;
  if (wrongV === rightV || (r === 2 && wrongV === 0)) return null;
  const Aw = r === 1 ? wrongV : A, Bw = r === 2 ? wrongV : B;
  const prodsP = E.n.map((x, i) => `${tp(x)}\\cdot ${tp(g.p[i])}`).join("+");
  const prodsU = E.n.map((x, i) => `${tp(x)}\\cdot ${tp(g.u[i])}`).join("+");
  const row = (nm: "p" | "u", prods: string, total: number) => R(`\\vec{n}\\cdot\\vec{${nm}}`, [prods], ["=\\ ", G(total, { w: 3 })]);
  const lea: RRow[] = [row("p", prodsP, Aw), row("u", prodsU, Bw), R(`${tn(Aw)}${plus(Bw)}\\,t`, [tn(E.d)])];
  const ok: RRow[] = [row("p", prodsP, A), row("u", prodsU, B), R(`${tn(A)}${plus(B)}\\,t`, [tn(E.d)])];
  const intro: Content[] = [text("Aufgabe: Bestimme den Durchstoßpunkt von g und E. Der Ansatz n · (p + t · u) = d führt auf eine Gleichung für t. So wurde gerechnet:"), mt(texPl(E)), mt(gEq(g)), rowsContent(lea)];
  const why = `In Zeile ${r} hat ein Produkt beim Zusammenzählen das falsche Vorzeichen: Minus mal Minus ergibt Plus.`;
  const s1 = errStep(lea, ok, r - 1, why, "Rechne die Skalarprodukte in Zeile 1 und 2 selbst nach und achte auf die Vorzeichen.");
  const rightT = "Beim Zusammenzählen hat ein Produkt das falsche Vorzeichen.";
  const sMid = step("Was ist in dieser Zeile passiert?", [mixChoice(rng, { text: rightT }, ["Die Skalarprodukte wurden mit den falschen Vektoren gebildet.", "Die rechte Seite d der Ebenengleichung wurde vergessen."].map((t) => ({ text: t, message: "Das ist hier nicht passiert: Die Rechnung nutzt die richtigen Vektoren, ein Vorzeichen stimmt nicht.", why: "Die Zeile unterscheidet sich nur im Vorzeichen eines Produkts.", tag: "falsche Ursache", rule: "Produkte einzeln mit Vorzeichen nachrechnen.", next: "Rechne die Produkte einzeln nach." })))], `Rechne $${prodsP}$ und $${prodsU}$ einzeln nach und achte auf die Vorzeichen.`, rightT, [W("Fehler", why)]);
  const s2 = fixRowStep({ ok, lea, errRow: r - 1, why, hint: `Rechne $${prodsP}$ bzw. $${prodsU}$ einzeln (Vorzeichen beachten) und addiere.` });
  const pi = [0, 1, 2].find((i) => E.n[i] !== 0 && a1[i] !== 0) ?? [0, 1, 2].find((i) => E.n[i] !== 0) ?? 0;
  s2.hintRetry = `Beginne mit ${prodTxt(E.n[pi], a1[pi])}. Rechne die beiden anderen Produkte mit Vorzeichen und zähle sie dann zusammen.`;
  return { intro, steps: [s1, sMid, s2], context: `fs2-vz${r}` };
}
function fs2D(rng: Rng): Draft | null {
  const rel = coin(rng) ? "identisch" : "parallel";
  const pr = makePlanePair(rng, rel);
  const { E1, E2 } = pr;
  const k = cl(E2.n[E1.n.findIndex((x) => x !== 0)] / E1.n[E1.n.findIndex((x) => x !== 0)]);
  const claim = rel === "identisch" ? "Also sind $E_1$ und $E_2$ parallel und verschieden." : "Also sind $E_1$ und $E_2$ identisch.";
  const rows = numRows([`\\vec{n}_2=${tn(k)}\\cdot\\vec{n}_1`, rel === "identisch" ? "E_1\\parallel E_2,\\ E_1\\neq E_2" : "E_1=E_2"]);
  void claim;
  const intro: Content[] = [text("Aufgabe: Wie liegen die Ebenen E₁ und E₂ zueinander? So wurde gerechnet:"), mt(texPl(E1, "E_1")), mt(texPl(E2, "E_2")), rows];
  const rightTxt = pick(rng, ["Der Vergleich der rechten Seiten: Ist d₂ gleich k · d₁?", "Die Probe, ob die rechte Seite denselben Faktor k hat."]);
  const wrongs = shuffle(rng, ["Die Prüfung, ob die beiden Normalenvektoren senkrecht stehen.", "Der Vergleich der Beträge der beiden Normalenvektoren.", "Die Probe, ob der Ursprung in einer der Ebenen liegt."]).slice(0, 2);
  const s1 = step("Was fehlt in der Rechnung?", [...intro, mixChoice(rng, { text: rightTxt }, wrongs.map((t) => ({ text: t, message: "Das entscheidet nicht über parallel oder identisch: Die Normalenvektoren sind schon kollinear.", why: "Nach kollinearen Normalenvektoren entscheidet die rechte Seite d zwischen parallel und identisch.", tag: "Vergleich mit d fehlt", rule: "E₁ = E₂ ⇔ n₂ = k·n₁ und d₂ = k·d₁.", next: "Was unterscheidet identische von parallelen Ebenen?" })))], "Kollineare Normalenvektoren lassen zwei Möglichkeiten offen. Was entscheidet zwischen ihnen?", rightTxt, [W("Was fehlt", "Kollineare Normalenvektoren: parallel oder identisch. Die rechte Seite d entscheidet.", `\\vec{n}_2=k\\cdot\\vec{n}_1\\ \\Rightarrow\\ E_1\\parallel E_2\\ \\text{oder}\\ E_1=E_2`)]);
  const kd = cl(k * E1.d);
  const s2 = step("Berechne k · d₁.", [...intro, mx().t(`${tn(k)}\\cdot d_1=${tn(k)}\\cdot ${tp(E1.d)}=`).gap(nf(kd, [[-kd, "Das Vorzeichen stimmt nicht: Beachte das Vorzeichen von d₁ und von k.", "Minus mal Minus ergibt Plus und umgekehrt.", "Vorzeichen", "d₂ = k · d₁ mit Vorzeichen.", "Vorzeichen von k und d₁ beachten."], [E1.d, "Das ist d₁ selbst; multipliziere noch mit k.", "Die rechte Seite wird mit demselben Faktor multipliziert wie der Normalenvektor.", "nicht multipliziert", "d₂ = k · d₁.", "d₁ noch mit k multiplizieren."]], { width: 3 })).done("left")], `Multipliziere $d_1=${fm(E1.d)}$ mit dem Faktor $k=${fm(k)}$.`, fm(kd), [W("k · d₁", "Derselbe Faktor wie bei n.", `${tn(k)}\\cdot ${tp(E1.d)}=${tn(kd)}`)]);
  const opts = ["E₁ und E₂ sind identisch (dieselbe Ebene).", "E₁ und E₂ sind parallel, aber verschieden.", "E₁ und E₂ schneiden sich in einer Geraden."];
  const right = rel === "identisch" ? 0 : 1;
  const s3 = step("Wie liegen die Ebenen richtig zueinander?", [...intro, fixedChoice(opts, right, { 0: { message: `Es ist k · d₁ = ${fm(kd)}, aber d₂ = ${fm(E2.d)}: Die rechten Seiten passen nicht zusammen.`, why: "Kollineare Normalenvektoren mit d₂ ≠ k·d₁ beschreiben parallele, verschiedene Ebenen.", tag: "parallel statt identisch", rule: "E₁ = E₂ ⇔ d₂ = k·d₁." }, 1: { message: `Es ist k · d₁ = ${fm(kd)} = d₂: Auch die rechte Seite hat den Faktor k.`, why: "Stimmt auch die rechte Seite mit dem Faktor, sind die Ebenen identisch.", tag: "identisch", rule: "E₁ = E₂ ⇔ n₂ = k·n₁ und d₂ = k·d₁." }, 2: { message: "Die Normalenvektoren sind kollinear: Die Ebenen schneiden sich nicht.", why: "Kollineare Normalenvektoren schließen eine Schnittgerade aus.", tag: "Lage", rule: "Kollinear ⇒ parallel oder identisch." } }, "Vergleiche k · d₁ mit d₂.")], "Vergleiche k · d₁ mit d₂.", opts[right], [W("Entscheidung", `k · d₁ = ${fm(kd)}, d₂ = ${fm(E2.d)}.`, `${tn(kd)}${kd === E2.d ? "=" : "\\neq"}${tn(E2.d)}\\ \\Rightarrow\\ ${rel === "identisch" ? "E_1=E_2" : "E_1\\parallel E_2"}`)]);
  return { intro: [], steps: [s1, s2, s3], context: `fs2-d-${rel}` };
}
function fsL2(rng: Rng): Draft | null { return pick(rng, [fs2Probe, fs2Vz, fs2D])(rng); }

// ---------------------------------------------------------------------------
// Stufe 3: drei Lösungen zur Schnittgeraden zweier Ebenen, je anderer Fehler

const ERR3 = ["kein Fehler", "Die Richtung ist die Differenz der Normalenvektoren.", "Der Stützpunkt erfüllt nicht beide Ebenengleichungen.", "Im Vektorprodukt ist das Vorzeichen einer Komponente falsch."];
const EMSG: Record<string, string> = {
  "kein Fehler": "Diese Lösung enthält einen Fehler: Prüfe, ob die Richtung auf beiden Normalenvektoren senkrecht steht und ob der Stützpunkt beide Gleichungen erfüllt.",
  [ERR3[1]]: "Die Richtung wurde hier nicht als Differenz der Normalenvektoren gebildet.",
  [ERR3[2]]: "Der Stützpunkt erfüllt hier beide Ebenengleichungen; setze ihn ein und prüfe.",
  [ERR3[3]]: "Im Vektorprodukt stimmen hier die Vorzeichen; der Fehler liegt woanders.",
};
interface Sol { kd: number; u: V3; p: V3 }
function fsL3(rng: Rng): Draft | null {
  const pr = makePlanePair(rng, "schneidet");
  const { E1, E2 } = pr;
  const g = pr.g!;
  const n1 = E1.n, n2 = E2.n;
  const c = crossV(n1, n2);
  if (c.some((x) => Math.abs(x) > 14) || c[1] === 0) return null;
  const diff = subV(n1, n2);
  if (isZeroV(diff) || isCollinear(diff, g.u) || dotV(diff, n1) === 0) return null;
  const flip: V3 = [c[0], -c[1], c[2]];
  if (isCollinear(flip, g.u)) return null;
  // Stützpunkt nur in E₁: g.p verschoben um einen Vektor in E₁, nicht in E₂
  let pBad: V3 | null = null;
  for (let k = 0; k < 200 && !pBad; k++) {
    const w: V3 = [randInt(rng, -2, 2), randInt(rng, -2, 2), randInt(rng, -2, 2)];
    if (isZeroV(w) || dotV(n1, w) !== 0 || dotV(n2, w) === 0) continue;
    const q = addV(g.p, w);
    if (q.every((x) => Math.abs(x) <= 7) && onPl(E1, q) && !onPl(E2, q)) pBad = q;
  }
  if (!pBad) return null;
  const kinds = coin(rng, 0.7) ? shuffle(rng, [0, 1, 2, 3]).slice(0, 3) : shuffle(rng, [1, 2, 3]);
  const sols: Sol[] = kinds.map((kd) => ({ kd, u: kd === 1 ? diff : kd === 3 ? flip : c, p: kd === 2 ? pBad! : g.p }));
  // Prüfung: die Lösungen sind richtig bzw. falsch
  for (const s of sols) {
    const ok = !isZeroV(s.u) && dotV(s.u, n1) === 0 && dotV(s.u, n2) === 0 && onPl(E1, s.p) && onPl(E2, s.p);
    if ((s.kd === 0) !== ok) return null;
  }
  const NM = ["A", "B", "C"].map((x) => `Lösung ${x}`);
  const tail = (s: Sol) => {
    const uTex = s.kd === 1 ? `\\vec{u}=\\vec{n}_1-\\vec{n}_2=${texVec(diff)}` : `\\vec{u}=\\vec{n}_1\\times\\vec{n}_2=${texVec(s.u)}`;
    return mt(numberedRows([uTex, `P\\left(${s.p.map(tn).join("\\,|\\,")}\\right)\\ \\text{als Stützpunkt}`, `g\\colon\\ \\vec{x}=${texVec(s.p)}+t\\cdot ${texVec(s.u)}`]));
  };
  const intro: Content[] = [text("Aufgabe: Bestimme eine Gleichung der Schnittgeraden von"), mt(`\\begin{aligned}${texPl(E1, "E_1")}\\\\${texPl(E2, "E_2")}\\end{aligned}`)];
  sols.forEach((s, i) => { intro.push(text(`**${NM[i]}**`)); intro.push(tail(s)); });
  const steps = sols.map((s, i) => {
    const wrongs = ERR3.filter((_, j) => j !== s.kd).map((t) => ({ text: t, message: EMSG[t], why: "Prüfe den Richtungsvektor an beiden Normalenvektoren und den Stützpunkt an beiden Ebenengleichungen.", tag: "falsche Stelle", rule: "Richtung: n₁ · u = n₂ · u = 0. Stützpunkt erfüllt beide Gleichungen." }));
    return step(`Welcher Fehler steckt in ${NM[i]}?`, [mixChoice(rng, { text: ERR3[s.kd] }, wrongs)], `Prüfe ${NM[i]}: Steht ihr Richtungsvektor senkrecht auf n₁ und n₂? Erfüllt der Stützpunkt $d_1=${fm(E1.d)}$ und $d_2=${fm(E2.d)}$?`, ERR3[s.kd], [
      W("Probe", "Der Richtungsvektor muss senkrecht auf n₁ und n₂ stehen; der Stützpunkt muss beide Gleichungen erfüllen.", `\\begin{aligned}\\vec{n}_1\\cdot\\vec{u}&=${tn(dotV(n1, s.u))},\\quad \\vec{n}_2\\cdot\\vec{u}=${tn(dotV(n2, s.u))}\\\\\\vec{n}_1\\cdot\\vec{p}&=${tn(dotV(n1, s.p))},\\quad \\vec{n}_2\\cdot\\vec{p}=${tn(dotV(n2, s.p))}\\end{aligned}`),
      W("Ergebnis", s.kd === 0 ? "Diese Lösung ist richtig." : `Fehler: ${ERR3[s.kd]}`),
    ]);
  });
  void retry; void plFromNormal;
  return { intro, steps, context: `fs3-${kinds.join("")}` };
}
reg("ebene-lage-fehlersuche", fsL1, fsL2, fsL3);
void texDot; void fm;
