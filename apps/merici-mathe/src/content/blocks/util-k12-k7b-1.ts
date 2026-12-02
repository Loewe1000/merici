// Jahrgang 12/13 · Kapitel 7.2 (Datei k12-k7b): abstand-pg-begriffe, abstand-pg-lotfusspunkt, abstand-pg-berechnen, abstand-pg-funktion.
// Siehe scratchpad q/DESIGN-KAP7.md (7.2).

import type { BlockDef } from "../types";
import {
  kgInput2, W, cl, fm, mx, mt, step, tn, tp, pt, fe, numStep, formStep, ensure, givenLines, pick, shuffle, coin, randInt, retry, dotV, n2V, subV, addV, mulV, texVec, joinTerms, linT, withRetry,
  al, gTex, diffRow, dotRows, lenRows, feIf, yesNo, pickFixed, onLineAt, quadCoef, quadTex, quadInput, substRows, hilfsEbene, distFromD2, distText, ptText, isSquare, ptInput, vecInput, type V3, type Wrong, type Content,
} from "./util-k12-k7b";
import { regIn, tgap, } from "./util-k12-k6";
import { makePointLine, normalVec, perpTo, sqrtForm } from "./util-k12-k7";
import { texLhs, mergeSteps,
} from "./util-k12-k7a";
import { taskFig, taskFigNote, workedFig, pointLineFig, type P3 } from "./util-k12-k7-skizze";
import { flightFig } from "./util-k12-k5r3d";
export const pg1Blocks: BlockDef[] = [];

/** Aufgabe: Gerade g, Punkt R und die Hilfsebene H (Lotfußpunkt offen); Lösungsweg-Bild mit F, RF und rechtem Winkel an den Schritt anhängen */
function hFigs(R: V3, g: { p: V3; u: V3 }, pts: { at: P3; label?: string }[] = []) {
  return { task: taskFig(pointLineFig(R, g, { hilf: "H", pts })), solved: pointLineFig(R, g, { hilf: "H", pts, foot: "F", zoom: true }) };
}
function withFig<T extends { worked?: unknown[] }>(s: T, title: string, text: string, f: ReturnType<typeof pointLineFig>): T {
  s.worked = [...(s.worked ?? []), ...workedFig(title, text, f)];
  return s;
}
const FTXT = "H schneidet g im Lotfußpunkt F; der Pfeil RF steht senkrecht auf g. Das Bild lässt sich drehen.";
const reg = regIn(pg1Blocks);

/** Namen der Tabellenzeilen */
const LET = ["A", "B", "C"];

// ===========================================================================
// 1. abstand-pg-begriffe

function dotLine(name: string, R: V3, X: V3, u: V3): string {
  return dotRows(`\\overrightarrow{R${name}}\\cdot\\vec{u}`, subV(X, R), u);
}

function begLv1(rng: () => number) {
  const pl = makePointLine(rng, { uNorm: 3, wNorm: "int", t0: [-2, -1, 1, 2] });
  const { P, u, R, t0 } = pl;
  const n2 = n2V(u);
  const none = rng() < 0.25;
  const offs = retry(() => {
    const sel = none ? shuffle(rng, [-2, -1, 1, 2]).slice(0, 3) : shuffle(rng, [0, ...shuffle(rng, [-2, -1, 1, 2]).slice(0, 2)]);
    const ab = sel.map(Math.abs), m = Math.max(...ab);
    return ab.filter((x) => x === m).length === 1 ? sel : null;
  });
  const X = offs.map((o) => onLineAt(P, u, t0 + o));
  const dots = offs.map((o) => cl(o * n2));
  const iF = offs.indexOf(0);
  const far = offs.map(Math.abs).indexOf(Math.max(...offs.map(Math.abs)));
  const table: Content = { t: "table", head: [["Punkt auf g"], ["Skalarprodukt Pfeil RX · u"]], rows: LET.map((n, i) => [[ptText(n, X[i])], [fm(dots[i])]]) };
  const intro: Content[] = [givenLines([gTex("g", P, u), pt("R", R)]), { t: "text", parts: ["Für drei Punkte von g steht in der Tabelle das Skalarprodukt aus dem Pfeil von R zum Punkt und dem Richtungsvektor u von g."] }, table];
  const opts1 = [...LET.map((n) => `Punkt ${n}`), "keiner der drei Punkte"];
  const right1 = iF >= 0 ? iF : 3;
  const msg1 = opts1.map((t, i) => (i === right1 ? { text: t } : i === 3
    ? { text: t, message: `Beim Punkt ${LET[iF]} ist das Skalarprodukt 0: Der Pfeil von R zu diesem Punkt steht senkrecht auf u.`, why: "Ein Lotfußpunkt ist ein Punkt von g, bei dem der Pfeil von R senkrecht auf u steht.", next: "Suche in der Tabelle den Wert 0.", short: iF >= 0 ? `Richtig: Punkt ${LET[iF]}.` : "Richtig: keiner der drei Punkte." }
    : { text: t, message: `Beim Punkt ${LET[i]} ist das Skalarprodukt ${fm(dots[i])}, nicht 0: Der Pfeil von R zu diesem Punkt steht nicht senkrecht auf u.`, why: "Ein Lotfußpunkt ist ein Punkt von g, bei dem der Pfeil von R senkrecht auf u steht.", next: "Suche in der Tabelle den Wert 0.", short: iF >= 0 ? `Richtig: Punkt ${LET[iF]}.` : "Richtig: keiner der drei Punkte." }));
  const rowsW1 = iF >= 0
    ? al([`${dotLine(LET[iF], R, X[iF], u).replace(/\\begin\{aligned\}|\\end\{aligned\}/g, "")}`])
    : al(LET.map((n, i) => `\\overrightarrow{R${n}}\\cdot\\vec{u}&=${tn(dots[i])}\\neq 0`));
  const s1 = step("Welcher Punkt ist der Lotfußpunkt von R auf g?", [pickFixed(msg1, right1, 0)], `Was muss für den Pfeil von R$\\left(${R.map(tn).join("\\mid")}\\right)$ zum Lotfußpunkt gelten? Prüfe dann die Spalte Skalarprodukt.`, iF >= 0 ? `Punkt ${LET[iF]}` : "keiner der drei Punkte", [
    W("Skalarprodukte lesen", "Der Lotfußpunkt ist der Punkt von g, bei dem der Pfeil von R auf u senkrecht steht (Skalarprodukt 0).", rowsW1),
    W("Ergebnis", iF >= 0 ? `Nur beim Punkt ${LET[iF]} ist der Wert 0.` : "Kein Wert der Tabelle ist 0: Der Lotfußpunkt ist keiner der drei Punkte.", iF >= 0 ? `F=${LET[iF]}` : "F\\notin\\left\\{A;B;C\\right\\}"),
  ]);
  const opts2 = LET.map((n, i) => (i === far ? { text: `Punkt ${n}` } : { text: `Punkt ${n}`, message: `Beim Punkt ${n} liegt das Skalarprodukt ${fm(dots[i])} näher an 0 als bei dem gesuchten Punkt: Er ist dem Lotfußpunkt näher und liegt R näher.`, why: "Je weiter ein Punkt vom Lotfußpunkt entfernt ist, desto länger ist die Strecke zu R.", next: "Vergleiche, wie weit die Werte von 0 entfernt sind.", short: `Richtig: Punkt ${LET[far]}.` }));
  const s2 = step("Welcher der drei Punkte liegt am weitesten von R entfernt?", [pickFixed(opts2, far, 0)], `Vergleiche die Beträge ${Math.abs(dots[0])}, ${Math.abs(dots[1])} und ${Math.abs(dots[2])}. Welcher ist am größten?`, `Punkt ${LET[far]}`, [
    W("Abstand vom Lotfußpunkt", "Der Betrag des Skalarprodukts gibt an, wie weit der Punkt vom Lotfußpunkt entfernt liegt.", al(LET.map((n, i) => `\\left|\\overrightarrow{R${n}}\\cdot\\vec{u}\\right|&=${tn(Math.abs(dots[i]))}`))),
    W("Größter Betrag", `Der größte Betrag gehört zu Punkt ${LET[far]}.`, `\\text{Punkt ${LET[far]}}`),
  ]);
  return { intro, steps: [s1, s2], context: `begriffe1-${none ? "keiner" : "F"}` };
}

function begLv2(rng: () => number) {
  const norm = pick(rng, [3, 5, 7]);
  const pl = makePointLine(rng, { uNorm: norm, wNorm: "int", t0: [-2, -1, 1, 2] });
  const { P, u, R, t0 } = pl;
  const n2 = n2V(u);
  const kind = pick(rng, ["A", "A", "B", "B", "keiner", "keiner", "keiner"]);
  let offA: number, offB: number;
  if (kind === "A") { offA = 0; offB = pick(rng, [-2, -1, 1, 2]); } else if (kind === "B") { offB = 0; offA = pick(rng, [-2, -1, 1, 2]); } else {
    const s = shuffle(rng, [-2, -1, 1, 2]);
    offA = s[0]; offB = s[1];
  }
  const A = onLineAt(P, u, t0 + offA), B = onLineAt(P, u, t0 + offB);
  const RA = subV(A, R), RB = subV(B, R);
  const dA = dotV(RA, u), dB = dotV(RB, u);
  ensure(dA === offA * n2 && dB === offB * n2, "begriffe L2");
  const intro: Content[] = [givenLines([gTex("g", P, u), pt("R", R), pt("A", A), pt("B", B)]), { t: "text", parts: ["A und B liegen auf g."] }];
  const mk = (name: string, X: V3, d: number) => numStep({
    instr: `Berechne das Skalarprodukt aus dem Pfeil von R zum Punkt ${name} und dem Richtungsvektor u.`, lead: `\\overrightarrow{R${name}}\\cdot\\vec{u}=`, answer: d,
    mistakes: d === 0 ? [] : [fe(-d, `Der Pfeil geht von R zum Punkt ${name}: Punkt minus R, nicht R minus Punkt.`, "Spitze minus Fuß, Komponente für Komponente.", 0,
      "Der Verbindungsvektor zeigt von R zum Punkt: Spitze minus Fuß.", `Richtig: RX · u = ${d}.`, "Pfeilrichtung", "Verbindungsvektor = Punkt minus R.")],
    hint: `Bilde zuerst den Pfeil von R zum Punkt ${name} (Punkt minus R), dann das Skalarprodukt mit u.`,
    worked: [W(`Pfeil R${name}`, "Spitze minus Fuß, Komponente für Komponente.", diffRow("R", name, R, X)), W("Skalarprodukt", "Komponenten multiplizieren und addieren.", dotRows(`\\overrightarrow{R${name}}\\cdot\\vec{u}`, subV(X, R), u))],
  });
  const opts = ["Punkt A", "Punkt B", "keiner der beiden Punkte"];
  const right = kind === "A" ? 0 : kind === "B" ? 1 : 2;
  const m3 = opts.map((t, i) => (i === right ? { text: t } : i === 2
    ? { text: t, message: `Beim Punkt ${kind} ist das Skalarprodukt 0: Der Pfeil von R steht senkrecht auf u.`, why: "Lotfußpunkt: Der Pfeil von R steht senkrecht auf g.", next: "Welcher der beiden Werte ist 0?", short: `Richtig: ${opts[right]}.` }
    : { text: t, message: `Beim Punkt ${i === 0 ? "A" : "B"} ist das Skalarprodukt ${fm(i === 0 ? dA : dB)}, nicht 0.`, why: "Lotfußpunkt: Der Pfeil von R steht senkrecht auf g.", next: "Welcher der beiden Werte ist 0?", short: `Richtig: ${opts[right]}.` }));
  const s3 = step("Welcher Punkt ist der Lotfußpunkt von R auf g?", [pickFixed(m3, right, 0)], `u = $\\left(${u.map(tn).join("\\mid")}\\right)$: Welcher der beiden berechneten Werte ist 0?`, opts[right], [
    W("Beide Werte vergleichen", "Der Pfeil von R zum Lotfußpunkt steht senkrecht auf u.", `\\overrightarrow{RA}\\cdot\\vec{u}=${tn(dA)},\\quad \\overrightarrow{RB}\\cdot\\vec{u}=${tn(dB)}`),
    W("Ergebnis", kind === "keiner" ? "Keiner der Werte ist 0." : `Nur beim Punkt ${kind} ist der Wert 0.`, kind === "keiner" ? "F\\neq A,\\ F\\neq B" : `F=${kind}`),
  ]);
  return { intro, steps: [withRetry(mergeSteps("Berechne die Skalarprodukte aus dem Pfeil von R zum Punkt A bzw. B und dem Richtungsvektor u.", [mk("A", A, dA), mk("B", B, dB)], { line: true, hint: `Ziehe R$\\left(${R.map(tn).join("\\mid")}\\right)$ komponentenweise von A$\\left(${A.map(tn).join("\\mid")}\\right)$ ab. Wie lauten die drei Komponenten von A − R?`, expl: `RA · u = ${dA}, RB · u = ${dB}` }), `Beginne mit dem Pfeil von R$\\left(${R.map(tn).join("\\mid")}\\right)$ zu A$\\left(${A.map(tn).join("\\mid")}\\right)$: Punkt minus R, komponentenweise. Multipliziere die drei Komponenten dann mit u$\\left(${u.map(tn).join("\\mid")}\\right)$.`), s3], context: `begriffe2-${kind}` };
}

function begLv3(rng: () => number) {
  const norm = pick(rng, [3, 5, 7]);
  const pl = makePointLine(rng, { uNorm: norm, wNorm: "int", t0: [-2, -1, 1, 2] });
  const { P, u, R, F, t0 } = pl;
  const n2 = n2V(u);
  const isF = coin(rng);
  const off = isF ? 0 : pick(rng, [-2, -1, 1, 2]);
  const Fp = onLineAt(P, u, t0 + off);
  const d = dotV(subV(Fp, R), u);
  ensure(d === off * n2 && (isF ? Fp.every((x, i) => x === F[i]) : true), "begriffe L3");
  const intro: Content[] = [givenLines([gTex("g", P, u), pt("R", R)]), { t: "text", parts: [`Für den Lotfußpunkt von R auf g wird der Punkt F′(${Fp.map(fm).join(" | ")}) genannt. F′ liegt auf g.`] }];
  const s1 = numStep({
    instr: "Berechne das Skalarprodukt aus dem Pfeil von R zu F′ und dem Richtungsvektor u.", lead: "\\overrightarrow{RF'}\\cdot\\vec{u}=", answer: d,
    mistakes: d === 0 ? [] : [fe(-d, "Der Pfeil geht von R zu F′: Punkt minus R, nicht R minus Punkt.", "Spitze minus Fuß, Komponente für Komponente.", 0,
      "Der Verbindungsvektor zeigt von R zu F′: Spitze minus Fuß.", `Richtig: RF′ · u = ${d}.`, "Pfeilrichtung", "Verbindungsvektor = Punkt minus R.")],
    hint: `F′$\\left(${Fp.map(tn).join("\\mid")}\\right)$ und R$\\left(${R.map(tn).join("\\mid")}\\right)$: Wie lauten die Komponenten von F′ − R?`,
    expl: "Bilde zuerst den Pfeil von R zu F′ (F′ minus R), dann das Skalarprodukt mit u.",
    worked: [W("Pfeil RF′", "Spitze minus Fuß, Komponente für Komponente.", diffRow("R", "F'", R, Fp)), W("Skalarprodukt", "Komponenten multiplizieren und addieren.", dotRows("\\overrightarrow{RF'}\\cdot\\vec{u}", subV(Fp, R), u))],
  });
  const rfC = Fp[0] - R[0];
  s1.hintRetry = Math.abs(Math.abs(rfC) - Math.abs(d)) < 1e-9
    ? `Bilde zuerst F′ − R komponentenweise: ${tn(Fp[0])}${R[0] < 0 ? "+" : "−"}${tn(Math.abs(R[0]))}. Multipliziere die Komponenten dann mit u.`
    : `Die erste Komponente von F′ − R ist ${tn(rfC)}. Rechne die anderen beiden genauso und multipliziere mit u.`;
  const s2 = step("Ist F′ der Lotfußpunkt von R auf g?", [yesNo(rng, "Ja, F′ ist der Lotfußpunkt.", "Nein, F′ ist nicht der Lotfußpunkt.", isF ? "yes" : "no", isF
    ? { message: "Das Skalarprodukt ist 0: Der Pfeil von R zu F′ steht senkrecht auf u, F′ ist der Lotfußpunkt.", next: "Prüfe, ob das Skalarprodukt 0 ist." }
    : { message: `Das Skalarprodukt ist ${fm(d)}, nicht 0: Der Pfeil von R zu F′ steht nicht senkrecht auf u.`, next: "Prüfe, ob das Skalarprodukt 0 ist." })], `u = $\\left(${u.map(tn).join("\\mid")}\\right)$: Was bedeutet ein Skalarprodukt von 0 für den Winkel zwischen RF′ und u?`, isF ? "ja" : "nein", [
    W("Skalarprodukt auswerten", "Nur ein Skalarprodukt 0 bedeutet senkrecht.", `\\overrightarrow{RF'}\\cdot\\vec{u}=${tn(d)}${isF ? "=0" : "\\neq 0"}`),
    W("Ergebnis", isF ? "F′ ist der Lotfußpunkt." : "F′ ist nicht der Lotfußpunkt.", isF ? "F'=F" : "F'\\neq F"),
  ]);
  const PR = subV(R, P), dd = dotV(PR, u);
  const s3 = numStep({
    instr: "Für welchen Wert von t liegt der Lotfußpunkt von R auf g (g: x = Stützvektor + t · u)?", lead: "t=", answer: t0,
    mistakes: [fe(-t0, "Beim Auflösen hat sich das Vorzeichen verdreht.", "Das Skalarprodukt PR · u wird durch |u|² geteilt, mit dem Vorzeichen.", 2,
      "Das Vorzeichen dreht sich beim Umstellen: PR·u wandert mit anderem Vorzeichen auf die andere Seite.", `Richtig: t = ${t0}.`, "Vorzeichen beim Umstellen", "t = (PR·u) : (u·u), mit dem Vorzeichen von PR·u."), fe(dd, "Hier fehlt noch die Division durch |u|².", "Teile durch das Skalarprodukt u · u.", 2,
      "Der Faktor vor t ist u·u; ohne Division bleibt PR·u stehen.", `Richtig: t = ${t0}.`, "Division durch u·u", "t = (PR·u) : (u·u).")],
    hint: `P$\\left(${P.map(tn).join("\\mid")}\\right)$ und u$\\left(${u.map(tn).join("\\mid")}\\right)$: Welche Gleichung muss der Pfeil zum Lotfußpunkt erfüllen?`,
    expl: "Für den Lotfußpunkt F = Stützvektor + t·u gilt (F − R) · u = 0. Löse nach t auf.",
    worked: [
      W("Ansatz", "Der Pfeil von R zu F(t) steht senkrecht auf u.", "\\left(\\vec{p}+t\\cdot\\vec{u}-\\vec{r}\\right)\\cdot\\vec{u}=0\\ \\Rightarrow\\ t\\cdot\\vec{u}\\cdot\\vec{u}=\\overrightarrow{PR}\\cdot\\vec{u}"),
      W("Skalarprodukte", "P ist der Stützpunkt von g.", al([dotRows("\\overrightarrow{PR}\\cdot\\vec{u}", PR, u).replace(/\\begin\{aligned\}|\\end\{aligned\}/g, ""), `\\vec{u}\\cdot\\vec{u}&=${tn(n2)}`])),
      W("Nach t auflösen", "Durch u · u teilen.", `t=\\frac{\\overrightarrow{PR}\\cdot\\vec{u}}{\\vec{u}\\cdot\\vec{u}}=\\frac{${tn(dd)}}{${tn(n2)}}=${tn(t0)}`),
    ],
  });
  s3.hintRetry = `Bilde PR, indem du P$\\left(${P.map(tn).join("\\mid")}\\right)$ komponentenweise von R$\\left(${R.map(tn).join("\\mid")}\\right)$ abziehst. Teile PR · u dann durch u · u.`;
  return { intro, steps: [s1, s2, s3], context: `begriffe3-${isF ? "ja" : "nein"}` };
}
reg("abstand-pg-begriffe", begLv1, begLv2, begLv3);

// ===========================================================================
// 2. abstand-pg-lotfusspunkt

const hText = (H: { n: V3; d: number }) => `H\\colon\\ ${texLhs(H.n)}=${tn(H.d)}`;
function tStepFor(P: V3, u: V3, R: V3, nA: V3, dirv: V3, H: { n: V3; d: number }, t: number, o: { instr: string; lead?: string; hint: string; unit?: string }) {
  const sr = substRows(H.n, H.d, nA, dirv, o.unit);
  ensure(Math.abs(sr.t - t) < 1e-9, "t");
  void P; void u; void R;
  const iSub = H.n.findIndex((c, i) => c !== 0 && dirv[i] !== 0) >= 0 ? H.n.findIndex((c, i) => c !== 0 && dirv[i] !== 0) : H.n.findIndex((c) => c !== 0);
  const dSub = dirv[iSub];
  const cSub = `${tn(nA[iSub])}${dSub > 0 ? ` + ${Math.abs(dSub) === 1 ? "" : tn(dSub)}t` : dSub < 0 ? ` − ${Math.abs(dSub) === 1 ? "" : tn(-dSub)}t` : ""}`;
  const stT = numStep({
    instr: o.instr, lead: o.lead ?? "t=", answer: t,
    mistakes: [
      ...feIf(-t, t, "Beim Umstellen hat sich das Vorzeichen verdreht: Die Zahl ohne t wird auf die andere Seite gebracht.", "Aus a + b·t = c folgt b·t = c − a.", 2,
        "Das Vorzeichen kippt beim Umstellen: Die Zahl ohne t wandert mit anderem Vorzeichen auf die andere Seite.", `Richtig: t = ${t}.`, "Vorzeichen beim Umstellen", "Aus a + b·t = c folgt b·t = c − a."),
      ...feIf(cl(H.d - sr.nA), t, "Hier fehlt noch die Division durch den Faktor vor t.", "Teile beide Seiten durch den Faktor vor t.", 2,
        "Der Faktor vor t ist das Skalarprodukt des Richtungsvektors mit sich selbst, nicht 1.", `Richtig: t = ${t}.`, "Division vergessen", "Nach dem Umstellen durch den Faktor vor t teilen."),
    ],
    hint: `Ersetze in H zuerst x${"₁₂₃"[iSub]} durch ${cSub}. Welchen Term erhältst du für diesen Teil der linken Seite?`,
    expl: o.hint,
    worked: [
      W("In H einsetzen", "Die Koordinaten der Geradenpunkte kommen in die Gleichung von H.", sr.rows[0]),
      W("Zusammenfassen", "Klammern auflösen und zusammenfassen.", sr.rows[1]),
      W("Nach t auflösen", "Zahl ohne t auf die andere Seite, dann durch den Faktor vor t teilen.", al([`&${sr.rows[2]}`, `&${sr.rows[3]}`])),
    ],
  });
  return sr.k === 1
    ? stT
    : withRetry(stT, `In H einsetzen und zusammenfassen ergibt ${sr.rows[1]}. Bringe zuerst die Zahl ohne t auf die andere Seite; teile danach durch den Faktor vor t.`);
}
function fStepFor(A: V3, dirv: V3, t: number, F: V3, name = "F") {
  const wr: Wrong[] = [
    { v: onLineAt(A, dirv, -t), message: "Der Parameter wird mit seinem Vorzeichen in die Geradengleichung eingesetzt.", next: "Setze t so ein, wie du es berechnet hast." },
    { v: mulV(dirv, t), message: "Hier fehlt der Stützvektor: Der Punkt ist Stützvektor plus t mal Richtungsvektor.", next: "Addiere den Stützvektor." },
    { v: A, message: "Das ist der Stützpunkt (t = 0). Setze den berechneten Wert für t ein.", next: "Welcher Wert gehört zum Schnittpunkt mit H?" },
  ];
  const fF = ptInput(F, { name, wrongs: wr });
  const U = (x: number[]) => `\\begin{pmatrix}${x.map((y) => tn(y)).join("\\\\")}\\end{pmatrix}`;
  void U;
  return withRetry(step(`Bestimme den Lotfußpunkt ${name}: Setze t in die Geradengleichung ein.`, [fF], `x = $\\left(${A.map(tn).join("\\mid")}\\right)$ + t · $\\left(${dirv.map(tn).join("\\mid")}\\right)$: Welche Koordinaten erhältst du mit deinem t-Wert?`, `${name}(${F.map(fm).join(" | ")})`, [
    W("t einsetzen", "Der Lotfußpunkt ist der Schnittpunkt von g und H.", `\\vec{f}=${texVec(A)}+${tp(t)}\\cdot ${texVec(dirv)}`),
    W("Koordinaten", "Komponente für Komponente.", `${name}\\left(${F.map((x) => tn(x)).join("\\,|\\,")}\\right)`),
  ]), `Zuerst $${tp(t)}$ · $\\left(${dirv.map(tn).join("\\mid")}\\right)$ ausrechnen, das ergibt $\\left(${mulV(dirv, t).map(tn).join("\\mid")}\\right)$. Addiere dann den Stützvektor $\\left(${A.map(tn).join("\\mid")}\\right)$.`);
}

function lotLv1(rng: () => number) {
  const pl = makePointLine(rng, { uNorm: 3, wNorm: pick(rng, ["int", "surd"] as const), t0: [-2, -1, 1, 2, 3] });
  const { P, u, R, F, t0 } = pl;
  const H = hilfsEbene(u, R);
  const hf = hFigs(R, { p: P, u });
  const intro: Content[] = [givenLines([gTex("g", P, u), pt("R", R), hText(H)]), { t: "text", parts: ["H geht durch R und steht senkrecht auf g."] }, ...hf.task];
  const s1 = tStepFor(P, u, R, P, u, H, t0, { instr: "Für welchen Wert von t liegt der Geradenpunkt in der Ebene H?", hint: "Setze die Koordinaten von g in die Gleichung von H ein: Es entsteht eine Gleichung nur in t." });
  const s2 = withFig(fStepFor(P, u, t0, F), "Bild", FTXT, hf.solved);
  const isIn = coin(rng);
  const w2 = perpTo(u, rng, { maxComp: 3 });
  if (!w2) return null;
  const X0 = addV(F, mulV(w2, pick(rng, [-1, 1])));
  const X = isIn ? X0 : addV(X0, mulV(u, pick(rng, [-1, 1, 2])));
  const uX = dotV(u, X);
  ensure((uX === H.d) === isIn, "lotfuss L1 X");
  const s3 = step(`Liegt der Punkt X(${X.map(fm).join(" | ")}) in der Ebene H?`, [yesNo(rng, "Ja, X liegt in H.", "Nein, X liegt nicht in H.", isIn ? "yes" : "no", isIn
    ? { message: `Links ergibt sich ${fm(uX)}, das ist die Zahl rechts in der Gleichung von H: X liegt in H.`, next: "Setze die Koordinaten von X in die linke Seite der Gleichung von H ein.", why: "Ein Punkt liegt in der Ebene, wenn beide Seiten der Gleichung gleich sind.", short: "Richtig: Ja, X liegt in H." }
    : { message: `Links ergibt sich ${fm(uX)}, rechts steht ${fm(H.d)}: X erfüllt die Gleichung von H nicht.`, next: "Setze die Koordinaten von X in die linke Seite der Gleichung von H ein.", why: "Ein Punkt liegt nur dann in der Ebene, wenn beide Seiten der Gleichung gleich sind.", short: "Richtig: Nein, X liegt nicht in H." })], `X$\\left(${X.map(tn).join("\\mid")}\\right)$ einsetzen: Ergibt die linke Seite dieselbe Zahl wie rechts in H?`, isIn ? "ja" : "nein", [
    W("Punktprobe", "Die Koordinaten von X kommen in die linke Seite der Gleichung von H.", `${u.map((c, i) => `${tp(c)}\\cdot ${tp(X[i])}`).join("+")}=${tn(uX)}${isIn ? "=" : "\\neq"}${tn(H.d)}`),
  ]);
  return { intro, steps: [s1, s2, s3], context: `lotfuss1-${isIn ? "ja" : "nein"}` };
}

function hStep(R: V3, u: V3, H: { n: V3; d: number }, wrongPt: V3) {
  void wrongPt;
  const f = kgInput2(H, [{ is: "normalCollinear", to: [...u] }, { is: "contains", point: [...R] }], { name: "H" });
  return withRetry(step("Stelle die Gleichung der Hilfsebene H auf: H geht durch R und steht senkrecht auf g.", [f], `Setze R$\\left(${R.map(tn).join("\\mid")}\\right)$ in n · x mit dem Richtungsvektor von g ein. Welche Zahl muss rechts stehen, damit R in H liegt?`, hText(H).replace(/\\colon\\ /, ": ").replace(/\\,/g, " "), [
    W("Normalenvektor", "H steht senkrecht auf g: Die Koeffizienten sind der Richtungsvektor von g.", `\\vec{n}=\\vec{u}=${texVec(u)}`),
    W("Rechte Seite", "R liegt in H: Koordinaten von R in die linke Seite einsetzen.", `d_0=${u.map((x, i) => `${tp(x)}\\cdot ${tp(R[i])}`).join("+")}=${tn(H.d)}`),
    W("Gleichung", "Normalenvektor und Zahl zusammensetzen.", hText(H)),
  ]), (() => {
    const i = u.findIndex((x) => x !== 0);
    return i >= 0
      ? `Setze zuerst die Koordinate ${tn(R[i])} von R für x${"₁₂₃"[i]} ein. Multipliziere sie mit dem Koeffizienten von x${"₁₂₃"[i]} in n.`
      : `Setze die Koordinaten von R in n · x ein und addiere. Vergleiche die Summe mit der rechten Seite von H.`;
  })());
}

function lotLv2(rng: () => number) {
  const norm = pick(rng, [3, 5, 7, 5]);
  const pl = makePointLine(rng, { uNorm: norm, wNorm: "int", t0: [-3, -2, -1, 1, 2, 3] });
  const { P, u, R, F, t0 } = pl;
  const H = hilfsEbene(u, R);
  const hf = hFigs(R, { p: P, u });
  const intro: Content[] = [givenLines([gTex("g", P, u), pt("R", R)]), ...hf.task];
  const s2 = tStepFor(P, u, R, P, u, H, t0, { instr: "Für welchen Wert von t liegt der Geradenpunkt in der Ebene H?", hint: "Setze die Koordinaten von g in die Gleichung von H ein." });
  return { intro, steps: [hStep(R, u, H, P), s2, withFig(fStepFor(P, u, t0, F), "Bild", FTXT, hf.solved)], context: `lotfuss2-${norm}` };
}

function lotLv3(rng: () => number) {
  const norm = pick(rng, [3, 5, 7]);
  const c = pick(rng, [1, 1, 2]);
  const pl = makePointLine(rng, { uNorm: norm, wNorm: pick(rng, ["int", "surd"] as const), t0: c === 2 ? [-2, 2] : [-2, -1, 1, 2, 3] });
  const { P: A, u, R, F, t0 } = pl;
  const AB = mulV(u, c);
  const B = addV(A, AB);
  if (B.some((x) => Math.abs(x) > 9)) return null;
  const tp1 = cl(t0 / c);
  const H = hilfsEbene(u, R);
  const Hk = { n: AB, d: dotV(AB, R) };
  void Hk;
  const hf3 = hFigs(R, { p: A, u: AB }, [{ at: A, label: "A" }, { at: B, label: "B" }]);
  const intro: Content[] = [{ t: "text", parts: ["Die Gerade g geht durch A und B."] }, givenLines([pt("A", A), pt("B", B), pt("R", R)]), ...hf3.task];
  const s1 = step("Bestimme den Richtungsvektor von g: den Pfeil von A nach B.", [vecInput(AB, { lead: "\\overrightarrow{AB}=", wrongs: [{ v: mulV(AB, -1), message: "Das ist der Pfeil von B nach A: Spitze minus Fuß heißt B minus A.", next: "Der Pfeil geht von A nach B." }] })], "Spitze minus Fuß: B minus A, Komponente für Komponente.", `AB = (${AB.map(fm).join(" | ")})ᵀ`, [
    W("Pfeil AB", "Spitze minus Fuß.", diffRow("A", "B", A, B)),
  ]);
  const s2 = hStep(R, AB, { n: AB, d: dotV(AB, R) }, A);
  const s3 = tStepFor(A, AB, R, A, AB, { n: AB, d: dotV(AB, R) }, tp1, { instr: "Für welchen Wert von t liegt der Punkt A + t · AB in der Ebene H (g: x = A + t · AB)?", hint: "Setze die Koordinaten von A + t · AB in die Gleichung von H ein." });
  const s4 = withFig(fStepFor(A, AB, tp1, F), "Bild", FTXT, hf3.solved);
  void H;
  return { intro, steps: [s1, s2, s3, s4], context: `lotfuss3-${c}` };
}
reg("abstand-pg-lotfusspunkt", lotLv1, lotLv2, lotLv3);

// ===========================================================================
// 3. abstand-pg-berechnen

function distStep(R: V3, F: V3, d2: number, o: { intMis?: boolean } = {}) {
  const RF = subV(F, R);
  const form = distFromD2(d2);
  const lhs = "d\\left(R;g\\right)=\\left|\\overrightarrow{RF}\\right|";
  const worked = [
    W("Pfeil RF", "Spitze minus Fuß, Komponente für Komponente.", diffRow("R", "F", R, F)),
    W("Länge", form.kind === "int" ? "Betrag des Vektors: Wurzel aus der Summe der Quadrate." : "Betrag des Vektors; die Wurzel wird (soweit möglich) vereinfacht.", lenRows(lhs, RF, "LE")),
  ];
  const retryTxt = `Ziehe R$\\left(${R.map(tn).join("\\mid")}\\right)$ von F ab, Komponente für Komponente. Quadriere dann die drei Komponenten von RF und addiere.`;
  if (form.kind === "int") {
    const v = form.v;
    return withRetry(formStep({
      instr: "Berechne den Abstand von R zu g.", lead: "d\\left(R;g\\right)=", form, unit: "LE",
      mistakes: [...feIf(d2, v, "Das ist d², die Länge zum Quadrat. Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme.", 1,
        "d² ist das Quadrat des Abstands; erst die Wurzel liefert die Länge.", `Richtig: d(R;g) = ${v} LE.`, "Wurzel vergessen", "|RF| = √(RF₁²+RF₂²+RF₃²)."), ...feIf(RF.reduce((s, x) => s + Math.abs(x), 0), v, "Die Beträge der Komponenten dürfen nicht einfach addiert werden: erst quadrieren, addieren, dann die Wurzel.", "Betrag = Wurzel aus der Summe der Quadrate.", 1,
        "Der Betrag ist die Wurzel aus der Summe der Quadrate, nicht die Summe der Beträge.", `Richtig: d(R;g) = ${v} LE.`, "Summe der Beträge", "|RF| = √(RF₁²+RF₂²+RF₃²).")],
      hint: `Welche Länge hat der Pfeil von R$\\left(${R.map(tn).join("\\mid")}\\right)$ zum Lotfußpunkt? Quadriere die Komponenten und ziehe die Wurzel.`, expl: "Der Abstand ist die Länge des Pfeils von R zum Lotfußpunkt F.", worked,
    }), retryTxt);
  }
  void o;
  return withRetry(formStep({ instr: "Berechne den Abstand von R zu g und gib ihn mit Wurzel an (Wurzel teilweise ziehen, wenn möglich).", lead: "d\\left(R;g\\right)=", form, unit: "LE", hint: `R$\\left(${R.map(tn).join("\\mid")}\\right)$: Welche Länge hat der Pfeil zum Lotfußpunkt? Ziehe die Wurzel nur teilweise.`, expl: "Der Abstand ist die Länge des Pfeils von R zum Lotfußpunkt F: Die Wurzel aus der Quadratsumme bleibt stehen.", worked }), retryTxt);
}
function d0Step(R: V3, u: V3, P: V3) {
  const H = hilfsEbene(u, R);
  return withRetry(numStep({
    instr: "Die Hilfsebene H geht durch R und steht senkrecht auf g. Bestimme die Zahl rechts in der Gleichung von H.", lead: `H\\colon\\ ${texLhs(u)}=`, answer: H.d,
    mistakes: feIf(dotV(u, P), H.d, "Hier wurde der Stützpunkt von g eingesetzt. H geht aber durch R.", "Setze die Koordinaten von R ein.", 1,
      "Die Hilfsebene H verläuft durch R, nicht durch den Stützpunkt P von g.", `Richtig: u·x = ${H.d}.`, "falscher Punkt", "Den Punkt einsetzen, der in der Ebene liegt."),
    hint: `R$\\left(${R.map(tn).join("\\mid")}\\right)$ liegt in H. Welche Bedingung muss die rechte Seite der Gleichung deshalb erfüllen?`,
    expl: "Die Koeffizienten stehen schon da (Richtungsvektor). Die Zahl rechts erhältst du, wenn du die Koordinaten von R links einsetzt.",
    worked: [
      W("Normalenvektor", "H steht senkrecht auf g: Normalenvektor ist der Richtungsvektor.", `\\vec{n}=\\vec{u}=${texVec(u)}`),
      W("Rechte Seite", "R liegt in H.", `d_0=${u.map((x, i) => `${tp(x)}\\cdot ${tp(R[i])}`).join("+")}=${tn(H.d)}`),
    ],
  }), `Links stehen die Koeffizienten von u$\\left(${u.map(tn).join("\\mid")}\\right)$. Multipliziere sie komponentenweise mit R$\\left(${R.map(tn).join("\\mid")}\\right)$ und addiere.`);
}

function berLv1(rng: () => number) {
  const pl = makePointLine(rng, { uNorm: 3, wNorm: "surd", t0: [-2, -1, 1, 2, 3] });
  const { P, u, R, F, t0, d2 } = pl;
  if (d2 > 45) return null;
  const H = hilfsEbene(u, R);
  const hf = hFigs(R, { p: P, u });
  const intro: Content[] = [givenLines([gTex("g", P, u), pt("R", R)]), ...hf.task];
  const s1 = d0Step(R, u, P);
  const s2 = tStepFor(P, u, R, P, u, H, t0, { instr: "Für welchen Wert von t liegt der Geradenpunkt in der Ebene H?", hint: "Setze die Koordinaten von g in die Gleichung von H ein." });
  return { intro, steps: [s1, s2, fStepFor(P, u, t0, F), withFig(distStep(R, F, d2), "Bild", "Der Abstand von R zu g ist die Länge des Lots RF. Das Bild lässt sich drehen.", hf.solved)], context: "berechnen1" };
}
function berLv2(rng: () => number) {
  const norm = pick(rng, [3, 5, 7]);
  const pl = makePointLine(rng, { uNorm: norm, wNorm: "int", t0: [-3, -2, -1, 1, 2, 3] });
  const { P, u, R, F, t0, d2 } = pl;
  const H = hilfsEbene(u, R);
  const hf = hFigs(R, { p: P, u });
  const intro: Content[] = [givenLines([gTex("g", P, u), pt("R", R)]), { t: "text", parts: ["Berechne den Abstand von R zu g mit einer Hilfsebene durch R."] }, ...hf.task];
  const s2 = tStepFor(P, u, R, P, u, H, t0, { instr: "Für welchen Wert von t liegt der Geradenpunkt in der Hilfsebene H?", hint: "Setze die Koordinaten von g in die Gleichung von H ein: Es entsteht eine Gleichung nur in t." });
  return { intro, steps: [hStep(R, u, H, P), s2, fStepFor(P, u, t0, F), withFig(distStep(R, F, d2), "Bild", "Der Abstand von R zu g ist die Länge des Lots RF. Das Bild lässt sich drehen.", hf.solved)], context: `berechnen2-${norm}` };
}
function berLv3(rng: () => number) {
  const norm = pick(rng, [3, 5, 7]);
  const c = pick(rng, [1, 1, 2]);
  const pl = makePointLine(rng, { uNorm: norm, wNorm: "surd", t0: c === 2 ? [-2, 2] : [-2, -1, 1, 2, 3] });
  const { P: A, u, R, F, t0, d2 } = pl;
  if (d2 > 80) return null;
  const AB = mulV(u, c);
  const B = addV(A, AB);
  if (B.some((x) => Math.abs(x) > 9)) return null;
  const tp1 = cl(t0 / c);
  const Hk = { n: AB, d: dotV(AB, R) };
  const hf3 = hFigs(R, { p: A, u: AB }, [{ at: A, label: "A" }, { at: B, label: "B" }]);
  const intro: Content[] = [{ t: "text", parts: ["Die Gerade g geht durch A und B."] }, givenLines([pt("A", A), pt("B", B), pt("R", R)]), ...hf3.task];
  const s1 = step("Bestimme den Richtungsvektor von g: den Pfeil von A nach B.", [vecInput(AB, { lead: "\\overrightarrow{AB}=", wrongs: [{ v: mulV(AB, -1), message: "Das ist der Pfeil von B nach A: Spitze minus Fuß heißt B minus A.", next: "Der Pfeil geht von A nach B." }] })], "Spitze minus Fuß: B minus A, Komponente für Komponente.", `AB = (${AB.map(fm).join(" | ")})ᵀ`, [W("Pfeil AB", "Spitze minus Fuß.", diffRow("A", "B", A, B))]);
  const s3 = tStepFor(A, AB, R, A, AB, Hk, tp1, { instr: "Für welchen Wert von t liegt der Punkt A + t · AB in der Hilfsebene H (g: x = A + t · AB)?", hint: "Setze die Koordinaten von A + t · AB in die Gleichung von H ein." });
  return { intro, steps: [s1, hStep(R, AB, Hk, A), s3, fStepFor(A, AB, tp1, F), withFig(distStep(R, F, d2), "Bild", "Der Abstand von R zu g ist die Länge des Lots RF. Das Bild lässt sich drehen.", hf3.solved)], context: `berechnen3-${c}` };
}
reg("abstand-pg-berechnen", berLv1, berLv2, berLv3);

// ===========================================================================
// 4. abstand-pg-funktion

const D2_NONSQ = [2, 3, 5, 6, 7, 8, 10, 12, 13, 17, 18, 20];
function evalRows(A: number, B: number, C: number, t0: number, val: number, unit?: string): string {
  const Um = unit ? `\\,\\text{${unit}}` : "";
  const sg = (x: number) => (x < 0 ? "-" : "+");
  const l1 = `${tn(A)}\\cdot ${tp(t0)}^{2}${B === 0 ? "" : `${sg(B)}${tn(Math.abs(B))}\\cdot ${tp(t0)}`}${C === 0 ? "" : `${sg(C)}${tn(Math.abs(C))}`}`;
  const parts = [A * t0 * t0, B * t0, C].filter((x, i) => !(i > 0 && x === 0));
  const l2 = joinTerms(parts.map((x) => tn(x)));
  const wrap = (x: string) => (unit ? `\\left(${x}\\right)${Um}` : x);
  return al([`d^{2}\\left(${tn(t0)}\\right)&=${wrap(l1)}`, `&=${wrap(l2)}`, `&=${tn(val)}${Um}`]);
}
function funkSteps(A: number, B: number, C: number, t0: number, dmin2: number, o: { unit2?: string; first?: ReturnType<typeof step>[]; surdFirst?: boolean }) {
  void o;
  const sNum = withRetry(numStep({
    instr: "Für welchen Wert von t ist der Abstand am kleinsten? Der Scheitel der Parabel liegt bei t₀ = −b : (2a).", lead: "t_0=", answer: t0,
    mistakes: [...feIf(-t0, t0, "Das Vorzeichen stimmt nicht: t₀ = −b : (2a), also die Gegenzahl von b geteilt durch 2a.", "Setze b mit seinem Vorzeichen ein und beachte das Minus vor dem Bruch.", 0,
      "Das Minus vor dem Bruch dreht das Vorzeichen: t₀ = −b : (2a).", `Richtig: t₀ = ${t0}.`, "Vorzeichen", "t₀ = −b : (2a)."), ...feIf(cl(-B / A), t0, "Hier wurde nur durch a geteilt. In der Formel steht 2a im Nenner.", "Nenner ist 2a.", 0,
      "Im Nenner der Scheitelformel steht 2a, nicht a.", `Richtig: t₀ = ${t0}.`, "Nenner 2a", "t₀ = −b : (2a).")],
    hint: `Setze a = ${fm(A)} und b = ${fm(B)} in t₀ = −b : (2a) ein. Was ergibt der Zähler −b?`,
    expl: "Der kleinste Wert einer nach oben geöffneten Parabel liegt im Scheitel: t₀ = −b : (2a). Lies a und b am Term ab.",
    worked: [W("Koeffizienten ablesen", `Aus d²(t) = ${A}t² ${B < 0 ? "−" : "+"} ${Math.abs(B)}t + ${C} folgt a = ${A}, b = ${B}.`, `a=${tn(A)},\\quad b=${tn(B)}`), W("Scheitel", "t₀ = −b : (2a).", `t_0=\\frac{-b}{2a}=\\frac{-${tp(B)}}{2\\cdot ${tn(A)}}=\\frac{${tn(-B)}}{${tn(2 * A)}}=${tn(t0)}`)],
  }), `Der Zähler −b ist ${fm(-B)}, der Nenner 2a ist ${fm(2 * A)}. Teile die beiden Zahlen.`);
  const sVal = withRetry(numStep({
    instr: "Berechne d²(t₀), das Quadrat des kleinsten Abstands.", lead: `d^{2}\\left(${tn(t0)}\\right)=`, answer: dmin2,
    mistakes: feIf(C, dmin2, "Das ist d²(0). Setze t₀ in den Term ein.", "Ersetze t durch den Wert von t₀.", 0,
      "d²(0) setzt t = 0; gesucht ist der Wert an der Stelle t₀.", `Richtig: d²(t₀) = ${dmin2}.`, "t = 0 statt t₀", "t₀ in jeden Term einsetzen."),
    hint: `Ersetze im Glied ${fm(A)}t² zuerst t durch t₀. Was ergibt ${fm(A)} · t₀²?`,
    expl: "Setze t₀ in den Term für d²(t) ein.",
    worked: [W("t₀ einsetzen", "Jedes t im Term wird durch t₀ ersetzt.", evalRows(A, B, C, t0, dmin2))],
  }), `Setze t = $${tp(t0)}$ in ${fm(A)}t² ein, das ergibt ${fm(A * t0 * t0)}. Addiere dann die beiden anderen Glieder.`);
  const form = distFromD2(dmin2);
  const stD = formStep({ instr: "Gib den kleinsten Abstand d an: die Wurzel aus d²(t₀) (Wurzel teilweise ziehen, wenn möglich).", lead: "d_{\\min}=", form, unit: "LE", hint: `Bei a = ${fm(A)} liegt der Scheitel bei t₀. Wie ziehst du aus d²(t₀) die Wurzel?`, expl: "Der Abstand ist die Wurzel aus dem kleinsten Wert von d².", worked: [W("Wurzel", "d ist die Wurzel aus d²(t₀).", `d_{\\min}=\\sqrt{d^{2}\\left(t_0\\right)}=\\sqrt{${tn(dmin2)}}=${form.kind === "int" ? tn(form.v) : form.kind === "root" ? (form.a === 1 ? "" : tn(form.a)) + "\\sqrt{" + tn(form.b) + "}" : ""}\\text{ LE}`)] });
  const retryD = form.kind === "int" ? undefined : `d²(t₀) = ${tn(dmin2)}. Welche Quadratzahl steckt als Faktor darin?`;
  const sd = retryD === undefined ? stD : withRetry(stD, retryD);
  return [sNum, sVal, sd];
}

function funkLv1(rng: () => number) {
  const A = pick(rng, [9, 9, 25, 49]);
  const t0 = A === 9 ? randInt(rng, 1, 5) : A === 25 ? randInt(rng, 1, 3) : randInt(rng, 1, 2);
  const dmin2 = pick(rng, D2_NONSQ);
  const B = -2 * A * t0, C = A * t0 * t0 + dmin2;
  const intro: Content[] = [{ t: "text", parts: ["Der Punkt g(t) einer Geraden g hat von einem Punkt R den Abstand d(t). Es gilt:"] }, mt(`d^{2}\\left(t\\right)=${quadTex(A, B, C)}`)];
  return { intro, steps: funkSteps(A, B, C, t0, dmin2, {}), context: `funktion1-${A}` };
}

function funkLv2(rng: () => number) {
  const norm = pick(rng, [3, 3, 5]);
  const pl = makePointLine(rng, { uNorm: norm, wNorm: "surd", t0: [1, 2, 3, 4, -1, -2] });
  const { P, u, R, F, t0, d2 } = pl;
  if (d2 > 45) return null;
  const RP = subV(R, P);
  const A = n2V(u), B = cl(-2 * dotV(RP, u)), C = n2V(RP);
  ensure(cl(-B / (2 * A)) === t0 && cl(C - (B * B) / (4 * A)) === d2, "funktion L2");
  const ans = quadInput(A, B, C);
  const Bw = -B;
  const mis = [
    { term: quadInput(A, Bw, C), message: "Das Vorzeichen des mittleren Glieds stimmt nicht: Multipliziere die Klammern (c − t·u)² noch einmal aus.", next: "Binomische Formel: (a − b)² = a² − 2ab + b²." },
    { term: quadInput(A, cl(B / 2), C), message: "Beim Ausmultiplizieren fehlt der Faktor 2 im mittleren Glied.", next: "(a + b)² = a² + 2ab + b²." },
    { term: quadInput(A, B, cl(C - 0)).replace(/t\^2/, "t"), message: "Das t² ist verloren gegangen: Jede Klammer enthält ein t, das Quadrat der Klammer also t².", next: "Quadriere alle Komponenten, auch den Anteil mit t." },
  ].filter((m) => m.term !== ans);
  const comp = RP.map((c, i) => linT2(c, -u[i]));
  const intro: Content[] = [givenLines([gTex("g", P, u), pt("R", R)]), { t: "text", parts: ["Für jeden Wert von t hat der Punkt g(t) von R den Abstand d(t)."] }];
  const s1 = step("Stelle d²(t) auf und multipliziere aus: Das ist die Summe der drei Komponentenquadrate des Pfeils von g(t) zu R.", [mx().t("d^{2}\\left(t\\right)=").gap(tgap(ans, ["t"], mis, { form: "combined" })).done("left")], `R$\\left(${R.map(tn).join("\\mid")}\\right)$ liegt fest, g(t) hängt von t ab: Welcher Vektor zeigt von g(t) zu R?`, `d²(t) = ${ans}`, [
    W("Pfeil von g(t) zu R", "R minus g(t), Komponente für Komponente.", `\\overrightarrow{g\\left(t\\right)R}=\\vec{r}-\\vec{g}\\left(t\\right)=\\begin{pmatrix}${comp.join("\\\\")}\\end{pmatrix}`),
    W("Quadrate addieren", "Jede Komponente quadrieren und addieren.", al([`d^{2}\\left(t\\right)&=${comp.slice(0, 2).map((c) => `\\left(${c}\\right)^{2}`).join("+")}`, `&\\quad+\\left(${comp[2]}\\right)^{2}`])),
    W("Ausmultiplizieren", "Binomische Formeln anwenden und zusammenfassen.", al([`d^{2}\\left(t\\right)&=${quadTex(A, B, C)}`])),
  ]);
  s1.hintRetry = `Ziehe g(t) = $\\left(${P.map(tn).join("\\mid")}\\right)$ + t · $\\left(${u.map(tn).join("\\mid")}\\right)$ von R$\\left(${R.map(tn).join("\\mid")}\\right)$ ab. Die erste Komponente ist ${tn(R[0])} − (${linT(P[0], u[0])}).`;
  const steps = funkSteps(A, B, C, t0, d2, {});
  const s4 = step("Bestimme den Lotfußpunkt F = g(t₀).", [ptInput(F, { name: "F", wrongs: [{ v: onLineAt(P, u, -t0), message: "t₀ wird mit seinem Vorzeichen in die Geradengleichung eingesetzt.", next: "Setze t₀ in g ein." }, { v: R, message: "Das ist R, nicht der Punkt von g.", next: "Setze t₀ in die Gleichung von g ein." }] })], `g: x = $\\left(${P.map(tn).join("\\mid")}\\right)$ + t · $\\left(${u.map(tn).join("\\mid")}\\right)$. Welche Koordinaten hat der Punkt für t = t₀?`, `F(${F.map(fm).join(" | ")})`, [
    W("t₀ einsetzen", "Der Lotfußpunkt ist der Punkt von g mit dem kleinsten Abstand.", `\\vec{f}=${texVec(P)}+${tp(t0)}\\cdot ${texVec(u)}`),
    W("Koordinaten", "Komponente für Komponente.", `F\\left(${F.map((x) => tn(x)).join("\\,|\\,")}\\right)`),
  ]);
  s4.hintRetry = [0, 1, 2].every((i) => Math.abs(Math.abs(F[i]) - Math.abs(t0)) > 1e-9)
    ? `Setze t₀ = ${tn(t0)} in g ein: Rechne zuerst ${tn(P[0])}${t0 < 0 ? ` − ${tn(-t0)}` : ` + ${tn(t0)}`} · ${tn(u[0])}.`
    : `Setze deinen Wert für t₀ in g ein und rechne jede Koordinate einzeln aus.`;
  return { intro, steps: [s1, ...steps, s4], context: `funktion2-${norm}` };
}
function linT2(a: number, c: number): string {
  if (c === 0) return tn(a);
  const cs = Math.abs(c) === 1 ? "t" : `${tn(Math.abs(c))}t`;
  if (a === 0) return c < 0 ? `-${cs}` : cs;
  return `${tn(a)}${c < 0 ? "-" : "+"}${cs}`;
}

interface Obj { name: [string, string]; plural: string; verb: string; lines: string }
const OBJS: Obj[] = [
  { name: ["D_1", "D_2"], plural: "Drohnen", verb: "fliegen", lines: "Die beiden Drohnen" },
  { name: ["B_1", "B_2"], plural: "Ballons", verb: "treiben", lines: "Die beiden Ballons" },
  { name: ["H_1", "H_2"], plural: "Hubschrauber", verb: "fliegen", lines: "Die beiden Hubschrauber" },
];
function funkLv3(rng: () => number) {
  const ob = pick(rng, OBJS);
  const norm = pick(rng, [3, 3, 5]);
  const du = normalVec(rng, norm);
  const w = perpTo(du, rng, { maxComp: 6 });
  if (!w) return null;
  const k = pick(rng, [1, -1]);
  const r0 = mulV(w, k);
  const r2 = n2V(r0);
  if (!isSquare(r2) || Math.sqrt(r2) < 3 || Math.sqrt(r2) > 12) return null;
  const rd = Math.sqrt(r2);
  const t0 = randInt(rng, 2, norm === 3 ? 8 : 5);
  const dp = subV(r0, mulV(du, t0));
  const v1 = randV3(rng, -4, 6);
  const v2 = addV(v1, du);
  if ([v1, v2].some((v) => v.some((x) => Math.abs(x) > 10))) return null;
  const p1: V3 = [randInt(rng, 0, 40), randInt(rng, 0, 40), randInt(rng, 40, 70)];
  const p2 = addV(p1, dp);
  if (p2.some((x) => x < 0 || x > 120) || p2[2] < 15) return null;
  const { A, B, C } = { ...quadCoef(dp, du) };
  ensure(cl(-B / (2 * A)) === t0 && cl(C - (B * B) / (4 * A)) === r2, "funktion L3");
  const s = randInt(rng, 2, 14);
  const keep = coin(rng);
  const sSafe = retry(() => { const x = randInt(rng, 2, rd + 6); return keep ? (x * x <= r2 - 4 ? x : null) : (x * x >= r2 + 4 ? x : null); });
  void s;
  const ans = quadInput(A, B, C);
  const tm = [
    { term: quadInput(A, -B, C), message: "Das Vorzeichen des mittleren Glieds stimmt nicht: Der Verbindungsvektor ist die Differenz (zweites Objekt minus erstes Objekt).", next: "Bilde p₂ − p₁ und v₂ − v₁ und quadriere ihre Summe." },
    { term: quadInput(A, cl(B / 2), C), message: "Beim Ausmultiplizieren fehlt der Faktor 2 im mittleren Glied.", next: "(a + b)² = a² + 2ab + b²." },
  ].filter((m) => m.term !== ans);
  const n1 = ob.name[0], n2 = ob.name[1];
  const intro: Content[] = [
    { t: "text", parts: [`${ob.lines} ${n1.replace("_", "")} und ${n2.replace("_", "")} ${ob.verb} gleichzeitig geradlinig. Die Koordinaten sind in m angegeben, t ist die Zeit in s.`.replace(/([DBH])(\d)/g, (_m, a, b) => `${a}${"₀₁₂"[Number(b)]}`)] },
    givenLines([`${n1}\\colon\\ \\vec{x}=${texVec(p1, { unit: "m" })}+t\\cdot ${texVec(v1, { unit: "m/s" })}`, `${n2}\\colon\\ \\vec{x}=${texVec(p2, { unit: "m" })}+t\\cdot ${texVec(v2, { unit: "m/s" })}`]),
  ];
  const dpW = (i: number) => linT2(dp[i], du[i]);
  const compsRow = `\\begin{pmatrix}${[0, 1, 2].map((i) => `${dpW(i)}`).join("\\\\")}\\end{pmatrix}\\text{ m}`;
  const s1 = step(`Der Abstand der ${ob.plural} zur Zeit t ist die Länge des Verbindungsvektors. Stelle d²(t) auf und multipliziere aus (t in s; Term ohne Einheit eintragen).`, [mx().t("d^{2}\\left(t\\right)=").gap(tgap(ans, ["t"], tm, { form: "combined" })).done("left")], `Bilde $\\left(${p2.map(tn).join("\\mid")}\\right)$ − $\\left(${p1.map(tn).join("\\mid")}\\right)$. Welche drei Komponenten hat der Verbindungsvektor?`, `d²(t) = ${ans}`, [
    W("Verbindungsvektor", `${n2.replace("_", "")} minus ${n1.replace("_", "")}: Stützvektoren und Richtungsvektoren getrennt subtrahieren.`.replace(/([DBH])(\d)/g, (_m, a, b) => `${a}${"₀₁₂"[Number(b)]}`), `\\overrightarrow{${n1}${n2}}\\left(t\\right)=${compsRow}`),
    W("Quadrate addieren", "Jede Komponente quadrieren und addieren (Einheit m).", al([`d^{2}\\left(t\\right)&=\\left(${dpW(0)}\\right)^{2}+\\left(${dpW(1)}\\right)^{2}`, `&\\quad+\\left(${dpW(2)}\\right)^{2}\\text{ m}^{2}`])),
    W("Ausmultiplizieren", "Binomische Formeln anwenden und zusammenfassen.", al([`d^{2}\\left(t\\right)&=\\left(${quadTex(A, B, C)}\\right)\\text{ m}^{2}`])),
  ]);
  const s2 = numStep({
    instr: "Zu welcher Zeit ist der Abstand am kleinsten? Der Scheitel der Parabel liegt bei t₀ = −b : (2a).", lead: "t_0=", unit: "s", answer: t0,
    mistakes: [...feIf(-t0, t0, "Das Vorzeichen stimmt nicht: t₀ = −b : (2a).", "Beachte das Minus vor dem Bruch.", 0,
      "Das Minus vor dem Bruch dreht das Vorzeichen: t₀ = −b : (2a).", `Richtig: t₀ = ${t0} s.`, "Vorzeichen", "t₀ = −b : (2a)."), ...feIf(cl(-B / A), t0, "Hier wurde nur durch a geteilt. In der Formel steht 2a im Nenner.", "Nenner ist 2a.", 0,
      "Im Nenner der Scheitelformel steht 2a, nicht a.", `Richtig: t₀ = ${t0} s.`, "Nenner 2a", "t₀ = −b : (2a).")],
    hint: `Lies in deinem Term d²(t) den Wert b ab. Was setzt du in t₀ = −b : (2a) ein?`,
    expl: "Der Abstand ist am kleinsten, wenn d²(t) am kleinsten ist: im Scheitel der Parabel.",
    worked: [W("Scheitel", "t₀ = −b : (2a); die Einheit von t ist s.", `t_0=\\frac{-b}{2a}=\\frac{${tn(-B)}\\text{ m}^{2}/\\text{s}}{${tn(2 * A)}\\text{ m}^{2}/\\text{s}^{2}}=${tn(t0)}\\text{ s}`)],
  });
  const s3 = numStep({
    instr: "Wie groß ist der kleinste Abstand?", lead: "d_{\\min}=", unit: "m", answer: rd,
    mistakes: feIf(r2, rd, "Das ist d² in m². Ziehe noch die Wurzel.", "Wurzel aus d²(t₀).", 0,
      "d² ist das Quadrat des Abstands; erst die Wurzel liefert den Abstand in m.", `Richtig: d_min = ${rd} m.`, "Wurzel vergessen", "d = √(d²(t₀))."),
    hint: `Setze t₀ in d²(t) ein. Was steht unter der Wurzel, und welche Zahl kommt heraus?`,
    expl: "Setze t₀ in d²(t) ein und ziehe die Wurzel.",
    worked: [W("t₀ einsetzen", "Jedes t wird durch t₀ ersetzt.", evalRows(A, B, C, t0, r2, "m²")), W("Wurzel", "d ist die Wurzel aus d²(t₀).", `d_{\\min}=\\sqrt{${tn(r2)}\\,\\text{m}^{2}}=${tn(rd)}\\,\\text{m}`)],
  });
  s1.hintRetry = `Bilde den Verbindungsvektor aus den Stützpunkten und den Richtungsvektoren. Die ersten beiden Komponenten sind ${dpW(0)} und ${dpW(1)}.`;
  s2.hintRetry = `In deinem Term stehen a = ${fm(A)} und b = ${fm(B)}. Der Zähler ist −b, der Nenner 2a.`;
  s3.hintRetry = `Setze t₀ = ${tp(t0)} in ${fm(A)}t² ein, das ergibt ${fm(A * t0 * t0)}. Addiere dann die beiden anderen Glieder.`;
  const s4 = step(`Die ${ob.plural} müssen mindestens ${sSafe} m Abstand halten. Der Sicherheitsabstand wird …`, [yesNo(rng, "eingehalten", "unterschritten", keep ? "yes" : "no", keep
    ? { message: `Der kleinste Abstand ist ${fm(rd)} m und damit mindestens so groß wie ${sSafe} m.`, next: "Vergleiche den kleinsten Abstand mit dem Sicherheitsabstand.", why: "Eingehalten heißt: Der kleinste Abstand ist mindestens so groß wie die Vorgabe.", short: "Richtig: Der Sicherheitsabstand wird eingehalten." }
    : { message: `Der kleinste Abstand ist ${fm(rd)} m und damit kleiner als ${sSafe} m.`, next: "Vergleiche den kleinsten Abstand mit dem Sicherheitsabstand.", why: "Unterschritten heißt: Der kleinste Abstand ist kleiner als die Vorgabe.", short: "Richtig: Der Sicherheitsabstand wird unterschritten." })], `Der kleinste Abstand ist d. Die Vorgabe ist ${fm(sSafe)} m: Liegt d darunter oder darüber?`, keep ? "eingehalten" : "unterschritten", [
    W("Vergleich", `Der kleinste Abstand beträgt ${fm(rd)} m.`, `d_{\\min}=${tn(rd)}\\text{ m}${keep ? "\\geq" : "<"}${tn(sSafe)}\\text{ m}`),
  ]);
  // Sachskizze: beide Bahnen ab dem Start (10 s lang, Pfeil = Flugrichtung), Höhe überhöht; der Zeitpunkt des kleinsten Abstands bleibt offen
  const nm = (x: string) => x.replace(/_(\d)/, (_m, d) => "₀₁₂"[Number(d)]);
  const T = 10;
  // Farben wie bei g und h: erstes Objekt blau (g1), zweites orange (g2)
  const paths = [{ from: p1, to: addV(p1, mulV(v1, T)), arrow: true, color: "g1" as const }, { from: p2, to: addV(p2, mulV(v2, T)), arrow: true, color: "g2" as const }];
  intro.push(...taskFigNote(flightFig([{ at: p1, label: nm(n1) }, { at: p2, label: nm(n2) }], paths, "Boden"), "Skizze, Höhen nicht maßstäblich."));
  const X1 = addV(p1, mulV(v1, t0)), X2 = addV(p2, mulV(v2, t0));
  // Lagen zur Zeit t₀ markiert; bei Platzmangel zuerst ohne Namen an d, dann ohne Namen an den Lagen
  const fullWith = (lab: boolean, dl: boolean) => flightFig([{ at: p1, label: nm(n1) }, { at: p2, label: nm(n2) }, { at: X1, ...(lab ? { label: `${nm(n1)}(t₀)` } : { label: "" }), hot: true }, { at: X2, ...(lab ? { label: `${nm(n2)}(t₀)` } : { label: "" }), hot: true }], [
    { from: p1, to: X1, color: "g1" }, { from: X1, to: paths[0].to, arrow: true, color: "g1" }, { from: p2, to: X2, color: "g2" }, { from: X2, to: paths[1].to, arrow: true, color: "g2" },
    { from: X1, to: X2, dashed: true, color: "g3" as const, ...(dl ? { label: "d" } : {}) },
  ], "Boden");
  const full = fullWith(true, true) ?? fullWith(true, false) ?? fullWith(false, false);
  // Ist der kleinste Abstand im Vergleich zu den Bahnen zu klein für zwei getrennte Punkte, zeigt das Bild nur die Bahnen (Text sagt das)
  const figT = full
    ? `Zur Zeit t₀ = ${fm(t0)} s sind die beiden ${ob.plural} einander am nächsten (gestrichelte Strecke d zwischen den markierten Lagen). Höhen nicht maßstäblich; das Bild lässt sich drehen.`
    : `Zur Zeit t₀ = ${fm(t0)} s sind die beiden ${ob.plural} einander am nächsten; dort kommen sich die Bahnen im Bild sehr nahe (der kleinste Abstand ist im Vergleich zu den Bahnen klein). Höhen nicht maßstäblich; das Bild lässt sich drehen.`;
  // ohne markierte Lagen zeigte das Bild nichts Neues gegenüber der Aufgabe: dann kein Bild im Lösungsweg
  s3.worked = [...(s3.worked ?? []), ...(full ? workedFig("Bild", figT, full) : [])];
  return { intro, steps: [s1, s2, s3, s4], context: `funktion3-${ob.plural}-${keep ? "ja" : "nein"}` };
}
function randV3(rng: () => number, lo: number, hi: number): V3 { return [randInt(rng, lo, hi), randInt(rng, lo, hi), randInt(rng, lo, hi)]; }
reg("abstand-pg-funktion", funkLv1, funkLv2, funkLv3);

void sqrtForm; void distText;
