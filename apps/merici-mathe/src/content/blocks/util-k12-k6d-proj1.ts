// Jahrgang 12/13 · Kapitel 6.6 (Datei k12-k6d): projektion-schatten-koordinatenebene, projektion-bildpunkt-gerade,
// projektion-matrix-anwenden, projektion-schraegbild-zeichnen. Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.6.

import type { BlockDef, Content, Inline, Pt, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import { W, regIn, ptInput, vecInput, text, step, subV, addV, mulV, nearHalf, texLine } from "./util-k12-k6";
import {
  nf, mixChoice, D$, vT, isWhole, halfInt, mProj, bild, randCoef, win2, coordBild, quader, pyramide, prisma, bodyBild, bodyLines, bodyPts, bildWrongs, matVecLine,
  N, pm, cl, fm, tn, tp, kl, sqTxt, shuffle, pick, coin, randInt, retry, mx, mt, texVec, texMat, type Body, type V3, type Wrong, type Pair, plus } from "./util-k12-k6d";

import { keyless } from "@schule/luecken/src/content/helpers";
import { solid3Lint } from "@schule/luecken/src/content/solid3";
import { projFromView } from "@schule/luecken/src/content/solid3proj";
import { axesOf, boxOf, lineInFig, planePiece, taskFigs, workedFigT } from "./util-k12-k6-skizze";

export const proj1Blocks: BlockDef[] = [];
const reg = regIn(proj1Blocks);

const TR = "Runde auf Zehntel.";
const un = (u?: string) => (u ? `\\,\\text{${u}}` : "");
/** Zahlen im Klartext: Dezimalkomma, Minus „−“ (kein TeX) */
const num = (x: number) => fm(x);

// ===========================================================================
// 1. projektion-schatten-koordinatenebene

const PLANE_NAME = ["die Wand in der x₂x₃-Ebene (x₁ = 0)", "die Wand in der x₁x₃-Ebene (x₂ = 0)", "den Boden (x₃ = 0)"];
const PLANE_SHORT = ["x₁ = 0", "x₂ = 0", "x₃ = 0"];
interface Shadow { S: V3; v: V3; k: number; t0: number; Sp: V3 }
/** Strahl von der Spitze S in Richtung v bis zur Ebene x_{k+1} = 0 (t₀ positiv, ganzzahlig, v_k < 0) */
function mkShadow(rng: Rng, k: number, o: { tMax?: number; cMax?: number; vMax?: number; hLo?: number; hHi?: number; roundLen?: "ground" | "ray" | false } = {}): Shadow | null {
  const t0 = randInt(rng, 1, o.tMax ?? 4);
  const c = randInt(rng, 1, o.cMax ?? 3);
  const S: V3 = [0, 0, 0], v: V3 = [0, 0, 0];
  const rest = [0, 1, 2].filter((i) => i !== k);
  v[k] = -c;
  S[k] = t0 * c;
  if (S[k] < (o.hLo ?? 2) || S[k] > (o.hHi ?? 12)) return null;
  rest.forEach((i) => { v[i] = randInt(rng, -3, 3); S[i] = k === 2 ? randInt(rng, -3, 5) : i === 2 ? randInt(rng, 3, 8) : randInt(rng, -3, 5); });
  if (v[rest[0]] === 0 && v[rest[1]] === 0) return null;
  const Sp = addV(S, mulV(v, t0));
  if (k !== 2 && Sp[2] < 0) return null;
  return { S, v, k, t0, Sp };
}
/** Gleichung der Gerade als Formelzeile (mit Einheit an jedem Vektor) */
const lineTex = (S: readonly number[], v: readonly number[], unit?: string) => `g\\colon\\ \\vec{x}=${texVec(S, { unit })}+t\\cdot ${texVec(v, { unit })}`;
function shadowWorked(sh: Shadow, unit?: string, withLen?: { text: string; math: string }) {
  const { S, v, k, t0, Sp } = sh;
  const ax = `x_${k + 1}`;
  const eq = `${ax}=${tn(S[k])}${un(unit)}+t\\cdot\\left(${tn(v[k])}${un(unit)}\\right)=0${un(unit)}\\ \\Rightarrow\\ t=${tn(t0)}`;
  const out = [
    W("Gerade aufstellen", "Der Strahl geht durch die Spitze S in Richtung v.", lineTex(S, v, unit)),
    W("Auf die Ebene setzen", `In der Ebene ${PLANE_SHORT[k]} ist die ${k + 1}. Koordinate 0: Gleichung nach t lösen.`, eq),
    W("Schattenpunkt", "t in die Geradengleichung einsetzen.", `\\begin{aligned}\\vec{s}\\,'&=${texVec(S, { unit })}+${tp(t0)}\\cdot ${texVec(v, { unit })}\\\\&=${texVec(Sp, { unit })}\\end{aligned}`),
  ];
  if (withLen) out.push(W("Länge", withLen.text, withLen.math));
  return out;
}
function tWrongs(sh: Shadow): [number, string, string?][] {
  const { S, v, k, t0 } = sh;
  const out: [number, string, string?][] = [[-t0, `Prüfe das Vorzeichen: Die Spitze liegt auf der positiven Seite der Ebene ${PLANE_SHORT[k]}, der Strahl läuft zur Ebene hin.`, `Löse ${tn0(S[k])} + t · (${fm(v[k])}) = 0 nach t auf.`]];
  if (Math.abs(v[k]) !== 1) out.push([S[k], `Du hast die Koordinate der Spitze als t genommen; die ${k + 1}. Koordinate von v ist ${fm(v[k])}, nicht 1.`, "Teile durch die entsprechende Koordinate von v."]);
  if (t0 !== 1) out.push([1, "Das ist ein Wert, der die Gleichung nicht löst: Setze ihn in die Koordinate ein und prüfe, ob 0 herauskommt.", "Setze die Koordinate gleich 0 und löse nach t auf."]);
  return out;
}
const tn0 = (x: number) => fm(x);
function spWrongs(sh: Shadow): Wrong[] {
  const { S, v, t0, Sp } = sh;
  const out: Wrong[] = [];
  out.push({ v: addV(S, mulV(v, -t0)), message: "Prüfe das Vorzeichen von t: Der Punkt liegt dann nicht in der Ebene (eine Koordinate ist nicht 0)." });
  if (t0 !== 1) out.push({ v: addV(S, v), message: "Du hast t = 1 eingesetzt; setze den berechneten Wert von t ein und multipliziere jede Koordinate von v damit." });
  out.push({ v: S.map((x) => cl(x + t0)) as V3, message: "Der Parameterwert wird mit dem Richtungsvektor multipliziert, nicht zu den Koordinaten addiert." });
  void Sp;
  return out;
}
/**
 * Sachskizze Schatten: Ebene x_(k+1) = 0 (Boden bzw. Wand) als Ebenenstück, Mast F–S (falls F) bzw. Lampe S, parallele
 * Lichtstrahlen als kurze Pfeile in Richtung v. solved: Strahl S → S′ bis zur Ebene, S′ markiert (nur Lösungsweg).
 */
function shadowScene(sh: Shadow, F: V3 | null, solved: boolean) {
  const { S, v, k, Sp } = sh;
  const { lo, hi } = boxOf([S, Sp, ...(F ? [F] : [])], 1);
  const n: V3 = [0, 0, 0]; n[k] = 1;
  const pl = planePiece(n, 0, lo, hi, { label: k === 2 ? "Boden" : "Wand", color: "accent" });
  if (!pl) return null;
  // Versatz quer zur Strahlrichtung (waagerecht, sonst in der Ebene) für die parallelen Strahlen
  const w0: V3 = k === 2 || (v[0] === 0 && v[1] === 0) ? [-v[1], v[0], 0] : [0, 0, 1];
  const lw = Math.hypot(...w0) || 1;
  const w = w0.map((x) => Math.round((x / lw) * 120) / 100) as V3;
  // Pfeile reichen etwa halb bis zur Ebene: Richtung sichtbar, Auftreffpunkt offen
  const short = v.map((x) => Math.round(x * 0.5 * sh.t0 * 100) / 100) as V3;
  const rays = solved
    ? [{ from: S, to: Sp, color: "coral" as const }]
    // Name v am äußeren Strahl (nicht an dem durch S): S und v stehen sonst dicht nebeneinander (Runde 3)
    : [S, addV(S, w), subV(S, w)].map((q, i) => ({ from: q, to: addV(q, short), arrow: true, color: "coral" as const, ...(i === 1 ? { label: "v" } : {}) }));
  return {
    axes: axesOf(lo.map((x, i) => Math.min(x, S[i] - 1.3, Sp[i])), hi.map((x, i) => Math.max(x, S[i] + 1.3))),
    planes: [pl],
    points: [...(F ? [{ at: F, label: "F" }] : []), { at: S, label: "S" }, ...(solved ? [{ at: Sp, label: "S′", color: "g3" as const }] : [])],
    segments: [...(F ? [{ from: F, to: S, color: "ink" as const }] : []), ...rays],
  };
}
const shadowWorkedFig = (sh: Shadow, F: V3 | null, unit?: string) => workedFigT("Kontrolle im Bild", `Der Strahl durch S trifft ${PLANE_SHORT[sh.k]} im Punkt S′; das Bild lässt sich drehen.`, shadowScene(sh, F, true), unit ?? "Einheiten");
const MAST = [
  { a: "Ein Mast", the: "Der Mast" },
  { a: "Eine Antenne", the: "Die Antenne" },
  { a: "Eine Fahnenstange", the: "Die Fahnenstange" },
  { a: "Ein Strommast", the: "Der Strommast" },
];
function shL1(rng: Rng): Draft | null {
  const sh = mkShadow(rng, 2, { tMax: 4, cMax: 3, hLo: 3 });
  if (!sh) return null;
  const { S, v, t0, Sp } = sh;
  const intro: Content[] = [text(`Ein Sonnenstrahl geht durch die Spitze S(${S.map(fm).join(" | ")}) in Richtung v⃗ = ${vT(v)}. Er trifft den Boden (x₃ = 0).`), mt(lineTex(S, v))];
  const s1 = step("Für welchen Wert von t liegt der Punkt des Strahls auf dem Boden?", [mx().t("t=").gap(nf(t0, tWrongs(sh), { width: 3, row: 1 })).done("left")], `Die Spitze liegt bei x₃ = ${fm(S[2])}, im Boden ist x₃ = 0. Welche Zeile der Geradengleichung setzt du gleich 0?`, `t = ${fm(t0)}`, shadowWorked(sh).slice(0, 2));
  s1.hintRetry = `Im Boden ist die dritte Koordinate 0. Setze also ${fm(S[2])} + t · (${fm(v[2])}) = 0 und löse nach t.`;
  const s2 = step("Gib den Schattenpunkt S′ an.", [ptInput(Sp, { name: "S'", wrongs: spWrongs(sh), width: 3 })], `Was ergibt ${fm(S[0])} + dein t · ${fm(v[0])} für die erste Koordinate von S′?`, `S′(${Sp.map(fm).join(" | ")})`, [...shadowWorked(sh).slice(2), ...shadowWorkedFig(sh, null)]);
  s2.hintRetry = `Setze t = ${fm(t0)} ein: Die erste Koordinate ist ${fm(S[0])} + ${fm(t0)} · (${fm(v[0])}). Rechne danach die zweite und dritte Koordinate.`;
  return { intro, steps: [s1, s2], context: "sh1" };
}
function ctxLen(rng: Rng): { a: string; the: string } { return pick(rng, MAST); }
function shL2(rng: Rng): Draft | null {
  const sh = mkShadow(rng, 2, { tMax: 3, cMax: 3, hLo: 3, hHi: 12 });
  if (!sh) return null;
  const { S, v, t0, Sp } = sh;
  const dx = t0 * v[0], dy = t0 * v[1];
  const sq = dx * dx + dy * dy;
  const len = Math.sqrt(sq);
  if (sq === 0 || isWhole(len) || nearHalf(len, 1, 0.03)) return null;
  const F: V3 = [S[0], S[1], 0];
  const c = ctxLen(rng);
  const intro: Content[] = [text(`${c.a} steht im Punkt F(${F.map((x) => fm(x) + " m").join(" | ")}), die Spitze ist S(${S.map((x) => fm(x) + " m").join(" | ")}). Die Sonnenstrahlen verlaufen in Richtung v⃗ = ${vT(v)}. Die Koordinaten sind in m angegeben, x₃ ist die Höhe über dem Boden.`), ...(() => { const sc = shadowScene(sh, F, false); return sc ? taskFigs(sc, "m") : []; })()];
  const s1 = step("Für welchen Wert von t trifft der Strahl durch die Spitze den Boden?", [mt(lineTex(S, v, "m")), mx().t("t=").gap(nf(t0, tWrongs(sh), { width: 3, row: 1 })).done("left")], `Die Spitze liegt ${fm(S[2])} m hoch, im Boden ist x₃ = 0. Welche Zeile der Geradengleichung setzt du gleich 0?`, `t = ${fm(t0)}`, shadowWorked(sh, "m").slice(0, 2));
  s1.hintRetry = `Im Boden ist die dritte Koordinate 0. Setze also ${fm(S[2])} + t · (${fm(v[2])}) = 0 und löse nach t.`;
  const s2 = step("Gib den Schattenpunkt S′ der Spitze an.", [ptInput(Sp, { name: "S'", unit: "m", wrongs: spWrongs(sh), width: 3 })], `Was ergibt ${fm(S[0])} + dein t · ${fm(v[0])} für die erste Koordinate von S′?`, `S′(${Sp.map((x) => fm(x) + " m").join(" | ")})`, [...shadowWorked(sh, "m").slice(2), ...shadowWorkedFig(sh, F, "m")]);
  s2.hintRetry = `Setze t = ${fm(t0)} ein: Die erste Koordinate ist ${fm(S[0])} + ${fm(t0)} · (${fm(v[0])}). Rechne danach die zweite und dritte Koordinate.`;
  const lenTex = `\\begin{aligned}\\left|\\overrightarrow{FS'}\\right|&=\\sqrt{\\left(${tn(dx)}\\,\\text{m}\\right)^{2}+\\left(${tn(dy)}\\,\\text{m}\\right)^{2}}\\\\&=\\sqrt{${tn(sq)}}\\,\\text{m}\\approx ${tn(Math.round(len * 10) / 10)}\\,\\text{m}\\end{aligned}`;
  const wr: [number, string, string?][] = [[sq, "Das ist das Quadrat der Länge: Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme."]];
  if (Math.abs(dx) + Math.abs(dy) !== len) wr.push([Math.abs(dx) + Math.abs(dy), "Die Länge ist nicht die Summe der Beträge, sondern die Wurzel aus der Quadratsumme (Satz des Pythagoras).", "Quadriere beide Koordinatenunterschiede, addiere, ziehe die Wurzel."]);
  const s3 = step(`Wie lang ist der Schatten des Mastes auf dem Boden? ${TR}`, [mx().t("\\left|\\overrightarrow{FS'}\\right|=").gap(nf(len, wr, { round: 1, unit: "m", width: 4 })).done("left")], `Der Schatten reicht vom Fuß F(${F.map((x) => fm(x) + " m").join(" | ")}) bis zum Auftreffpunkt. Welche Koordinaten hat der Verbindungsvektor?`, `${fm(Math.round(len * 10) / 10)} m`, [W("Schattenlänge", "Fuß und Schattenspitze liegen auf dem Boden; die dritte Koordinate des Verbindungsvektors ist 0.", lenTex)]);
  s3.hintRetry = `Der Verbindungsvektor hat die Unterschiede ${fm(dx)} und ${fm(dy)}. Quadriere beide und addiere sie.`;
  return { intro, steps: [s1, s2, s3], context: `sh2-${c.a}` };
}
function shL3(rng: Rng): Draft | null {
  const k = pick(rng, [0, 1, 2, 0, 1, 2, 2]);
  const sh = mkShadow(rng, k, { tMax: 3, cMax: 2, hLo: 2, hHi: 9 });
  if (!sh) return null;
  const { S, v, t0, Sp } = sh;
  const n2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
  const len = t0 * Math.sqrt(n2);
  if (isWhole(len) || nearHalf(len, 1, 0.03)) return null;
  const src = pick(rng, [{ s: "Ein Scheinwerfer", w: "sein Licht" }, { s: "Eine Lampe", w: "ihr Licht" }, { s: "Ein Laser", w: "sein Strahl" }]);
  const intro: Content[] = [text(`${src.s} hängt im Punkt S(${S.map((x) => fm(x) + " m").join(" | ")}). ${src.w[0].toUpperCase() + src.w.slice(1)} fällt in Richtung v⃗ = ${vT(v)} und trifft ${PLANE_NAME[k]}. Alle Koordinaten sind in m angegeben.`), ...(() => { const sc = shadowScene(sh, null, false); return sc ? taskFigs(sc, "m") : []; })()];
  const s1 = step("Für welchen Wert von t trifft der Strahl die Ebene?", [mt(lineTex(S, v, "m")), mx().t("t=").gap(nf(t0, tWrongs(sh), { width: 3, row: 1 })).done("left")], `In ${PLANE_SHORT[k]} ist die ${k + 1}. Koordinate 0, die Spitze liegt bei ${fm(S[k])}: Welche Zeile der Geradengleichung setzt du gleich 0?`, `t = ${fm(t0)}`, shadowWorked(sh, "m").slice(0, 2));
  s1.hintRetry = `In ${PLANE_SHORT[k]} ist die ${["erste", "zweite", "dritte"][k]} Koordinate 0. Setze also ${fm(S[k])} + t · (${fm(v[k])}) = 0 und löse nach t.`;
  const s2 = step("Gib den Auftreffpunkt S′ an.", [ptInput(Sp, { name: "S'", unit: "m", wrongs: spWrongs(sh), width: 3 })], `Was ergibt ${fm(S[0])} + dein t · ${fm(v[0])} für die erste Koordinate von S′?`, `S′(${Sp.map((x) => fm(x) + " m").join(" | ")})`, [...shadowWorked(sh, "m").slice(2), ...shadowWorkedFig(sh, null, "m")]);
  s2.hintRetry = `Setze t = ${fm(t0)} ein: Die erste Koordinate ist ${fm(S[0])} + ${fm(t0)} · (${fm(v[0])}). Rechne danach die zweite und dritte Koordinate.`;
  const lenTex = `\\begin{aligned}\\left|\\vec{v}\\right|&=\\sqrt{\\left(${tn(v[0])}\\,\\text{m}\\right)^{2}+\\left(${tn(v[1])}\\,\\text{m}\\right)^{2}+\\left(${tn(v[2])}\\,\\text{m}\\right)^{2}}\\\\&=\\sqrt{${tn(n2)}}\\,\\text{m}\\\\\\left|\\overrightarrow{SS'}\\right|&=${tn(t0)}\\cdot\\sqrt{${tn(n2)}}\\,\\text{m}\\approx ${tn(Math.round(len * 10) / 10)}\\,\\text{m}\\end{aligned}`;
  const wr: [number, string, string?][] = [[Math.sqrt(n2), "Das ist die Länge von v. Der Strahl läuft aber t-mal die Länge von v bis zur Ebene.", "Multipliziere mit dem Wert von t."]];
  if (t0 !== 1) wr.push([t0 * n2, "Das ist das Quadrat der Länge: Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme."]);
  const s3 = step(`Wie lang ist der Weg des Lichts von S bis zum Auftreffpunkt? ${TR}`, [mx().t("\\left|\\overrightarrow{SS'}\\right|=").gap(nf(len, wr, { round: 1, unit: "m", width: 4 })).done("left")], `Der Weg ist $t\\cdot\\vec{v}$ mit $\\vec{v}=${texVec(v)}$. Was berechnest du zuerst: die Länge von $\\vec{v}$ oder die von $t\\cdot\\vec{v}$?`, `${fm(Math.round(len * 10) / 10)} m`, [W("Weglänge", "Verbindungsvektor von S nach S′ ist t · v; Betrag mit dem Satz des Pythagoras im Raum.", lenTex)]);
  s3.hintRetry = `Berechne zuerst die Länge von v: Wurzel aus ${sqTxt(v[0])} + ${sqTxt(v[1])} + ${sqTxt(v[2])}.`;
  return { intro, steps: [s1, s2, s3], context: `sh3-${k}-${src.s}` };
}
reg("projektion-schatten-koordinatenebene", shL1, shL2, shL3);

// ===========================================================================
// 2. projektion-bildpunkt-gerade

const vDir = (a: number, b: number, c = -1): V3 => [c, a, b];
function bgSteps(P: V3, v: V3, t0: number, bildP: Pair, a: number, b: number, o: { levelHint: string }): ReturnType<typeof step>[] {
  const g = `g\\colon\\ \\vec{x}=${texVec(P)}+t\\cdot ${texVec(v)}`;
  const tw: [number, string, string?][] = [[-t0, "Prüfe das Vorzeichen: Der Bildpunkt hat die erste Koordinate 0. Löse p₁ + t · v₁ = 0 nach t.", "Setze die erste Koordinate gleich 0."]];
  if (Math.abs(v[0]) !== 1) tw.push([P[0], "Du hast p₁ als t genommen; v₁ ist nicht −1, du musst noch durch v₁ teilen.", "Löse p₁ + t · v₁ = 0 nach t."]);
  const s1 = step("Für welchen Wert von t liegt der Punkt des Strahls in der x₂x₃-Ebene?", [mt(g), mx().t("t=").gap(nf(t0, tw, { width: 3, row: 1 })).done("left")], o.levelHint, `t = ${fm(t0)}`, [
    W("Gerade aufstellen", "Der Strahl geht durch A in Richtung v.", g),
    W("Erste Koordinate 0", "Die x₂x₃-Ebene hat die Gleichung x₁ = 0.", `x_1=${tn(P[0])}+t\\cdot\\left(${tn(v[0])}\\right)=0\\ \\Rightarrow\\ t=${tn(t0)}`),
  ]);
  s1.hintRetry = P[0] === t0 || v[0] === t0
    ? `In der ersten Koordinate stehen ${fm(P[0])} ohne t und ${fm(v[0])} vor t. Die Summe soll 0 sein.`
    : `Setze die erste Koordinate gleich 0: ${fm(P[0])} + t · (${fm(v[0])}) = 0. Welchen Wert hat t dann?`;
  const wr: Wrong[] = [
    { v: [cl(P[1] - t0 * v[1]), cl(P[2] - t0 * v[2])], message: "Prüfe das Vorzeichen von t: t wird mit dem Richtungsvektor multipliziert und zum Stützvektor addiert.", next: "Stützvektor plus t mal Richtungsvektor." },
    { v: [bildP[1], bildP[0]], message: "Die Koordinaten sind vertauscht: Zuerst kommt x₂, dann x₃.", next: "Lies zuerst die zweite, dann die dritte Koordinate." },
    { v: [cl(P[1] + v[1]), cl(P[2] + v[2])], message: "Der Parameterwert wird mit dem Richtungsvektor multipliziert; t = 1 hast du nicht berechnet.", next: "Multipliziere v mit dem berechneten t." },
  ];
  const s2 = step("Gib den Bildpunkt A′ in der x₂x₃-Ebene an (zwei Koordinaten).", [ptInput(bildP, { name: "A'", wrongs: wr, width: 3 })], `Was ergibt ${fm(P[1])} + dein t · ${fm(v[1])} für die erste Koordinate von A′?`, `A′(${bildP.map(fm).join(" | ")})`, [
    ...workedFigT("Kontrolle im Bild", "Die Gerade g durchstößt die x₂x₃-Ebene im Bildpunkt A′; das Bild lässt sich drehen.", bgScene(P, v, true)),
    W("Bildpunkt", "t einsetzen; die erste Koordinate wird 0, die beiden anderen sind das Bild.", `\\begin{aligned}\\vec{a}\\,'&=${texVec(P)}+${tp(t0)}\\cdot ${texVec(v)}\\\\&=${texVec([0, bildP[0], bildP[1]])}\\ \\Rightarrow\\ A'\\left(${tn(bildP[0])}\\,|\\,${tn(bildP[1])}\\right)\\end{aligned}`),
  ]);
  s2.hintRetry = `Setze t = ${fm(t0)} ein: Die erste Koordinate von A′ ist ${fm(P[1])} + ${fm(t0)} · (${fm(v[1])}). Rechne danach die zweite Koordinate.`;
  void a; void b;
  return [s1, s2];
}
/** Skizze: x₂x₃-Ebene als Ebenenstück, A und die Gerade g; A′ (Durchstoßpunkt) nur im Lösungsweg markiert */
function bgScene(P: V3, v: V3, solved: boolean) {
  const t0 = -P[0] / v[0];
  const Ap = addV(P, mulV(v, t0));
  // g reicht über die Ebene hinaus (sonst endet das Stück genau in A′ und verrät den Bildpunkt)
  const beyond = addV(P, mulV(v, t0 + Math.sign(t0 || 1) * Math.max(1, Math.abs(t0) * 0.4)));
  const { lo, hi } = boxOf([P, Ap, addV(P, v), beyond], 1);
  const pl = planePiece([1, 0, 0], 0, lo, hi, { color: "accent" });
  const ln = lineInFig(P, v, lo, hi, { label: "g", color: "coral" });
  if (!pl || !ln) return null;
  // A mit gestricheltem Koordinatenweg O → x₁ → x₂ → x₃: zeigt, dass A vor der x₂x₃-Ebene liegt (Schrägbild sieht sie frontal)
  // Aufgabe: g nur als Pfeil von A bis etwa zur Hälfte des Wegs zur Ebene – wo g die Ebene trifft, bleibt offen
  if (!solved) return { axes: axesOf(lo, hi), planes: [pl], segments: [{ from: P, to: addV(P, mulV(v, 0.5 * t0)), arrow: true, color: "coral" as const, label: "g" }], points: [{ at: P, label: "A", guides: "path" as const }] };
  return { axes: axesOf(lo, hi), planes: [pl], lines: [ln], points: [{ at: P, label: "A", guides: "path" as const }, { at: Ap, label: "A′", color: "g3" as const }] };
}
function bgIntro(P: V3, v: V3): Content[] {
  const sc = bgScene(P, v, false);
  return [text(`Die Gerade g geht durch A${`(${P.map(fm).join(" | ")})`} in Richtung v⃗ = ${vT(v)}. Sie trifft die x₂x₃-Ebene im Bildpunkt A′.`), ...(sc ? taskFigs(sc) : [])];
}
function bgL1(rng: Rng): Draft | null {
  const a = pick(rng, [-1, 1, -1.5, -0.5, 0.5, 1.5]), b = pick(rng, [-1, 1, -1.5, -0.5, 0.5, 1.5]);
  const p1 = pick(rng, [2, 4]);
  const P: V3 = [p1, randInt(rng, -3, 5), randInt(rng, -3, 5)];
  const v = vDir(a, b);
  const img = bild(a, b, P);
  return { intro: bgIntro(P, v), steps: bgSteps(P, v, p1, img, a, b, { levelHint: `In der x₂x₃-Ebene ist x₁ = 0. Die Gerade startet bei x₁ = ${fm(p1)}: Welche Gleichung löst du für t?` }), context: `bg1-${p1}` };
}
function bgL2(rng: Rng): Draft | null {
  const a = pick(rng, [-1, 1, -1.5, -0.5, 0.5, 1.5]), b = pick(rng, [-1, 1, -1.5, -0.5, 0.5, 1.5]);
  const p1 = pick(rng, [-2, -4]);
  const P: V3 = [p1, randInt(rng, -3, 5), randInt(rng, -3, 5)];
  const v = vDir(a, b);
  return { intro: bgIntro(P, v), steps: bgSteps(P, v, p1, bild(a, b, P), a, b, { levelHint: `A liegt hinter der Ebene x₁ = 0: Wird t positiv oder negativ?` }), context: `bg2-${p1}` };
}
function bgL3(rng: Rng): Draft | null {
  const v1 = pick(rng, [-3, -2, 2, 3]);
  const t0 = pick(rng, [-3, -2, -1, 1, 2, 3]);
  const p1 = -t0 * v1;
  if (Math.abs(p1) > 8) return null;
  const v: V3 = [v1, randInt(rng, -3, 3), randInt(rng, -3, 3)];
  if (v[1] === 0 && v[2] === 0) return null;
  const P: V3 = [p1, randInt(rng, -3, 5), randInt(rng, -3, 5)];
  const img: Pair = [cl(P[1] + t0 * v[1]), cl(P[2] + t0 * v[2])];
  return { intro: bgIntro(P, v), steps: bgSteps(P, v, t0, img, 0, 0, { levelHint: `Die erste Koordinate von $\\vec{v}$ ist ${fm(v1)}. Die Gerade startet bei x₁ = ${fm(p1)}: Welche Gleichung muss für t gelten?` }), context: `bg3-${v1}-${t0}` };
}
reg("projektion-bildpunkt-gerade", bgL1, bgL2, bgL3);

// ===========================================================================
// 3. projektion-matrix-anwenden

function mvInput(a: number, b: number, P: readonly number[], name = "A'", extra: Wrong[] = []): Content {
  const img = bild(a, b, P);
  const f = mx().t(`${texMat(mProj(a, b))}\\cdot ${texVec(P)}=`).col(img, { wrongs: [...bildWrongs(a, b, P, img), ...extra], width: 3 });
  void name;
  return f.done("left");
}
const mvHint = (a: number, b: number, P: readonly number[]) => `Setze P(${P.map(fm).join(" | ")}) in $M=${texMat(mProj(a, b))}$ ein: Welche Summanden bleiben in der ersten Zeile?`;
function mvStep(a: number, b: number, P: readonly number[], name: string) {
  const img = bild(a, b, P);
  const st = step(`Berechne den Bildpunkt ${name}′ (Bildvektor mit zwei Koordinaten).`, [mvInput(a, b, P, `${name}'`)], mvHint(a, b, P), `${name}′(${img.map(fm).join(" | ")})`, [W("Matrix mal Ortsvektor", "Zeile mal Spalte: die erste Zeile gibt x₂′, die zweite x₃′ (Summanden mit Faktor 0 entfallen).", matVecLine(a, b, P, `${name}'`))]);
  st.hintRetry = `Beginne mit der ersten Zeile: ${kl(a)} · ${kl(P[0])} + ${kl(P[1])} ergibt x₂′. Die zweite Zeile rechnest du genauso.`;
  return st;
}
/** zwei Bildpunkte (unabhängig voneinander) in EINEM Schritt: je Punkt eine Formelzeile */
function mvStep2(a: number, b: number, P1: readonly number[], n1: string, P2: readonly number[], n2: string) {
  const i1 = bild(a, b, P1), i2 = bild(a, b, P2);
  const wl = (P: readonly number[], n: string) => W(`Matrix mal Ortsvektor (${n}′)`, "Zeile mal Spalte: die erste Zeile gibt x₂′, die zweite x₃′ (Summanden mit Faktor 0 entfallen).", matVecLine(a, b, P, `${n}'`));
  const st = step(`Berechne die Bildpunkte ${n1}′ und ${n2}′ (Bildvektoren mit zwei Koordinaten).`, [mvInput(a, b, P1, `${n1}'`), mvInput(a, b, P2, `${n2}'`)], mvHint(a, b, P1), `${n1}′(${i1.map(fm).join(" | ")}), ${n2}′(${i2.map(fm).join(" | ")})`, [wl(P1, n1), wl(P2, n2)]);
  st.hintRetry = `Beginne bei ${n1} mit der ersten Zeile: ${kl(a)} · ${kl(P1[0])} + ${kl(P1[1])}. Bei ${n2} rechnest du danach genauso.`;
  return st;
}
function maL1(rng: Rng): Draft | null {
  const a = randCoef(rng, { zero: true }), b = randCoef(rng, { zero: true });
  if (a === 0 && b === 0) return null;
  const P: V3 = [randInt(rng, 1, 5) * (coin(rng, 0.3) ? -1 : 1), randInt(rng, -3, 5), randInt(rng, -3, 5)];
  return { intro: [text(`Ein Schrägbild bildet jeden Punkt P(p₁ | p₂ | p₃) mit der Matrix M auf den Bildpunkt P′ in der x₂x₃-Ebene ab. Die Zahlen a und b legen fest, wie die x₁-Achse im Bild liegt (üblich: a = b = −0,5). Gegeben: A${`(${P.map(fm).join(" | ")})`}.`)], steps: [mvStep(a, b, P, "A")], context: `ma1-${a}-${b}` };
}
function maL2(rng: Rng): Draft | null {
  const a = randCoef(rng, { half: true }), b = randCoef(rng, { half: true });
  if (!halfInt(a) || !halfInt(b)) return null;
  const needEven = !isWhole(a) || !isWhole(b);
  const mkP = (): V3 => [needEven ? 2 * randInt(rng, -2, 3) : randInt(rng, -3, 5), randInt(rng, -3, 5), randInt(rng, -3, 5)];
  const A = mkP(), B = mkP();
  if (A[0] === 0 || B[0] === 0 || A.join() === B.join() || !bild(a, b, A).every(isWhole) || !bild(a, b, B).every(isWhole)) return null;
  const intro = [text(`Die Schrägbild-Matrix M bildet jeden Raumpunkt auf die x₂x₃-Ebene ab. Gegeben sind A${`(${A.map(fm).join(" | ")})`} und B${`(${B.map(fm).join(" | ")})`}.`)];
  return { intro, steps: [mvStep2(a, b, A, "A", B, "B")], context: `ma2-${a}-${b}` };
}
/** Flächen der Körper aus quader/pyramide/prisma (Ecken-Indizes) */
const BODY_FACES: Record<string, number[][]> = {
  Quader: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]],
  Pyramide: [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]],
  Prisma: [[0, 1, 2], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]],
};
/** Der Raumkörper im Koordinatensystem mit beschrifteten Ecken – ohne Bildpunkte (die stehen in der Tabelle); zählt nicht zum Fingerabdruck */
function bodyFig(body: Body): Content[] {
  const faces = BODY_FACES[body.name];
  if (!faces) return [];
  // Ansicht: keine Ecke neben der Achse x₃ scheint auf ihr zu liegen (Schulansicht az 116°, sonst etwas gedreht)
  const off = (az: number) => Math.min(...body.pts.filter((q) => q[0] !== 0 || q[1] !== 0).map((q) => Math.abs(q[0] * Math.cos((az * Math.PI) / 180) + q[1] * Math.sin((az * Math.PI) / 180))));
  // Runde 6: außerdem keine drei Ecken im Bild auf einer Geraden (z. B. lagen beim Prisma C, F, A, D auf einer Linie,
  // die Kanten fielen zusammen): kleinster Abstand einer Ecke von der Bildgeraden einer Kante (in Einheiten)
  const edges: [number, number][] = [];
  for (const fc of faces) fc.forEach((v, j) => { const w = fc[(j + 1) % fc.length]; const e: [number, number] = v < w ? [v, w] : [w, v]; if (!edges.some((x) => x[0] === e[0] && x[1] === e[1])) edges.push(e); });
  const flat = (az: number, el: number) => {
    const pr = projFromView({ az, el });
    const sc = body.pts.map((q) => [q[0] * pr.R[0] + q[1] * pr.R[1] + q[2] * pr.R[2], q[0] * pr.U[0] + q[1] * pr.U[1] + q[2] * pr.U[2]]);
    let m = Infinity;
    const P = body.pts;
    for (const [i, j] of edges) for (let k = 0; k < P.length; k++) {
      if (k === i || k === j) continue;
      const u = subV(P[j], P[i]), w = subV(P[k], P[i]);
      const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      if (Math.hypot(...c) < 1e-9) continue; // im Raum kollinear: im Bild nicht vermeidbar
      const ex = sc[j][0] - sc[i][0], ey = sc[j][1] - sc[i][1], l = Math.hypot(ex, ey);
      const d = l < 1e-9 ? Math.hypot(sc[k][0] - sc[i][0], sc[k][1] - sc[i][1]) : Math.abs(ex * (sc[k][1] - sc[i][1]) - ey * (sc[k][0] - sc[i][0])) / l;
      m = Math.min(m, d);
    }
    return m;
  };
  const views: { az: number; el: number }[] = [];
  for (const el of [20, 26, 14, 30]) for (const a of [116, 104, 128, 96, 136, 110, 122, 100, 132, 92, 140, 108, 124]) views.push({ az: a, el });
  const ok = views.filter((v) => off(v.az) >= 0.6);
  const { az, el } = ok.find((v) => flat(v.az, v.el) >= 0.35) ?? [...ok].sort((x, y) => flat(y.az, y.el) - flat(x.az, x.el))[0] ?? { az: 116, el: 20 };
  const fig: Content = {
    t: "solid3d", axes: true, numbers: false, spread: false, rotatable: true, ...(az !== 116 || el !== 20 ? { view: { az, el } } : {}),
    parts: [{ shape: "polyhedron", verts: body.pts, faces, color: "accent" }],
    // Runde 5: Name jeder Ecke weg von ihren Kanten (Summe der Richtungen von den Nachbarecken zur Ecke) – sonst lief
    // z. B. die Kante C–F durch „F“
    points: body.pts.map((at, i) => {
      const nb = new Set<number>();
      for (const fc of faces) fc.forEach((v, j) => { if (v === i) { nb.add(fc[(j + 1) % fc.length]); nb.add(fc[(j + fc.length - 1) % fc.length]); } });
      const dir = [0, 0, 0];
      for (const j of nb) { const d = at.map((x, k) => x - body.pts[j][k]); const l = Math.hypot(...d) || 1; d.forEach((x, k) => (dir[k] += x / l)); }
      const l = Math.hypot(...dir);
      return { at, label: body.names[i], ...(l > 1e-6 ? { labelDir: dir.map((x) => Math.round((x / l) * 1000) / 1000) as V3 } : {}) };
    }),
  };
  return solid3Lint(fig as Parameters<typeof solid3Lint>[0]).length ? [] : [keyless(fig), keyless<Content>({ t: "text", parts: ["Ein Strich auf den Achsen steht für 1 Einheit."] })];
}
function maL3(rng: Rng): Draft | null {
  const kind = pick(rng, ["quader", "pyramide", "prisma"] as const);
  const a = pick(rng, [-1, 1, -0.5, -0.5, 0.5, 1.5]), b = pick(rng, [-1, 1, -0.5, -0.5, 0.5, -1.5, 1.5]);
  let body: Body;
  if (kind === "quader") body = quader(pick(rng, [2, 4]), randInt(rng, 2, 4), randInt(rng, 2, 3));
  else if (kind === "pyramide") body = pyramide(4, pick(rng, [2, 3, 4]));
  else body = prisma(pick(rng, [2, 4]), pick(rng, [2, 4]), randInt(rng, 2, 3));
  const img = bodyBild(body, a, b);
  if (!img.every((p) => p.every(isWhole))) return null;
  const idxGap = body.pts.map((p, i) => (p[0] !== 0 ? i : -1)).filter((i) => i >= 0);
  if (idxGap.length < 2) return null;
  const rows: Inline[][][] = body.pts.map((p, i) => {
    const nm = D$(`${body.names[i]}\\left(${p.map(tn).join("\\,|\\,")}\\right)`);
    if (p[0] === 0) return [[nm], [fm(img[i][0])], [fm(img[i][1])]];
    const wr = bildWrongs(a, b, p, img[i]);
    const mkGap = (c: 0 | 1) => {
      const ms = wr.map((w) => [w.v[c], w.message, w.next] as [number, string, string?]);
      return nf(img[i][c], ms);
    };
    return [[nm], [mkGap(0)], [mkGap(1)]];
  });
  const table: Content = { t: "table", head: [["Ecke"], ["$x_2'$"], ["$x_3'$"]], rows };
  const intro: Content[] = [text(`Die Matrix M bildet die Ecken eines Körpers auf die x₂x₃-Ebene ab. Berechne die fehlenden Bildkoordinaten.`), mt(`M=${texMat(mProj(a, b))}`), text(`Körper: ${body.name} mit den Ecken ${bodyPts(body, body.pts.map((_, i) => i))}`), ...bodyFig(body)];
  const lines = idxGap.map((i) => {
    const p = body.pts[i];
    const r = bild(a, b, p);
    return `${body.names[i]}'\\colon\\ \\begin{pmatrix}${tp(a)}\\cdot ${tp(p[0])}${plus(p[1])}\\\\${tp(b)}\\cdot ${tp(p[0])}${plus(p[2])}\\end{pmatrix}=\\begin{pmatrix}${tn(r[0])}\\\\${tn(r[1])}\\end{pmatrix}`;
  });
  const worked = [
    W("Ecken mit p₁ = 0", "Hier gilt a · 0 + p₂ = p₂ und b · 0 + p₃ = p₃: Das Bild hat dieselben Zahlen (schon eingetragen).", `\\begin{pmatrix}a\\cdot 0+p_2\\\\b\\cdot 0+p_3\\end{pmatrix}=\\begin{pmatrix}p_2\\\\p_3\\end{pmatrix}`),
    W("Ecken mit p₁ ≠ 0", "Zeile mal Spalte für jede Ecke.", `\\begin{aligned}${lines.map((l) => `&${l}`).join("\\\\")}\\end{aligned}`),
  ];
  const bodyGen = body.name === "Quader" ? "des Quaders" : body.name === "Pyramide" ? "der Pyramide" : "des Prismas";
  const i0 = idxGap[0];
  const p0 = body.pts[i0];
  const sTable = step("Fülle die Tabelle der Bildpunkte aus.", [table], `Ecken mit p₁ = 0 behalten ihre Koordinaten. Welche Ecken ${bodyGen} haben p₁ = 0?`, "Erste Koordinate a · p₁ + p₂, zweite b · p₁ + p₃; für p₁ = 0 bleibt der Punkt.", worked);
  sTable.hintRetry = `Für ${body.names[i0]}(${p0.map(num).join(" | ")}) beginnst du mit ${kl(a)} · ${kl(p0[0])} + ${kl(p0[1])} für x₂′.`;
  return { intro, steps: [sTable], context: `ma3-${kind}-${a}-${b}` };
}
reg("projektion-matrix-anwenden", maL1, maL2, maL3);

// ===========================================================================
// 4. projektion-schraegbild-zeichnen

interface Scene { body: Body; a: number; b: number; img: Pair[] }
function mkScene(rng: Rng, kind: "pyramide" | "quader" | "prisma"): Scene | null {
  let body: Body;
  if (kind === "pyramide") body = pyramide(4, pick(rng, [2, 3, 4]));
  else if (kind === "quader") body = quader(pick(rng, [2, 4]), pick(rng, [2, 3, 4]), pick(rng, [2, 3]));
  else body = prisma(pick(rng, [2, 4]), pick(rng, [2, 4]), pick(rng, [2, 3]));
  const a = pick(rng, [-1, 1, -0.5, -0.5, 0.5, -1.5, 1.5]), b = pick(rng, [-1, 1, -0.5, -0.5, 0.5, -1.5, 1.5]);
  const img = bodyBild(body, a, b);
  if (!img.every((p) => p.every(isWhole))) return null;
  if (new Set(img.map((p) => p.join())).size !== img.length) return null;
  return { body, a, b, img };
}
/** Bild mit bekannten Ecken (Namen, Kanten) und einer zu setzenden Ecke */
function scenePicture(sc: Scene, known: ReadonlySet<number>, target: number | null, w: NonNullable<ReturnType<typeof win2>>): Content {
  const { body, a, b, img } = sc;
  const points = [...known].map((i) => ({ at: [img[i][0], img[i][1]] as Pt, label: `${body.names[i]}′` }));
  const lines = bodyLines(body, img, known, "accent");
  const place = target === null ? undefined : [{
    gap: "gridpoint" as const, label: `${body.names[target]}′`, answer: [img[target][0], img[target][1]] as Pt,
    mistakes: pointMistakes(body.pts[target], a, b, img[target], known.size ? img : img),
  }];
  return coordBild(w, { points, lines, ...(place ? { place } : {}) });
}
function pointMistakes(P: readonly number[], a: number, b: number, right: Pair, _img: readonly Pair[]) {
  const out: { at: Pt; message: string; next: string; why: string; tag: string; rule: string }[] = [];
  const add = (at: Pair, message: string, next: string, why: string, tag: string, rule: string) => { if (at.every(isWhole) && (at[0] !== right[0] || at[1] !== right[1]) && !out.some((o) => o.at[0] === at[0] && o.at[1] === at[1])) out.push({ at, message, next, why, tag, rule }); };
  if (P[0] !== 1) add([cl(a + P[1]), cl(b + P[2])], "Der Faktor a gehört zu p₁: erste Koordinate a · p₁ + p₂, zweite b · p₁ + p₃.", "Multipliziere p₁ mit a bzw. b, bevor du addierst.", "In der Matrix stehen a und b in der ersten Spalte, also vor p₁.", "p₁ nicht multipliziert", "x₂′ = a · p₁ + p₂, x₃′ = b · p₁ + p₃.");
  add([right[1], right[0]], "x₂′ ist die waagerechte Koordinate, x₃′ die senkrechte: Die Koordinaten sind vertauscht.", "Erste Zahl waagerecht, zweite Zahl senkrecht.", "Die erste Matrixzeile liefert x₂′ (waagerecht), die zweite x₃′ (senkrecht).", "Koordinaten vertauscht", "Reihenfolge: erst x₂′, dann x₃′.");
  add([cl(P[1] - a * P[0]), cl(P[2] - b * P[0])], "Prüfe die Vorzeichen: Es ist a · p₁ + p₂ (plus), nicht minus.", "Zeile mal Spalte: a · p₁ + 1 · p₂ + 0 · p₃.", "In den Matrixzeilen werden p₂ und p₃ addiert, nicht subtrahiert.", "Vorzeichen", "x₂′ = a · p₁ + p₂, x₃′ = b · p₁ + p₃.");
  return out;
}
function drawIntro(sc: Scene, shownIdx: readonly number[]): Content[] {
  const { body, a, b } = sc;
  return [
    text(`${body.art} ${body.words} wird mit der Schrägbild-Matrix M auf die x₂x₃-Ebene abgebildet. Die Zahlen a und b legen fest, wie die x₁-Achse im Bild liegt (üblich: a = b = −0,5).`),
    mt(`M=${texMat(mProj(a, b))}`),
    text(`Ecken: ${bodyPts(body, body.pts.map((_, i) => i))}. Gezeichnet sind die Bildpunkte ${shownIdx.map((i) => body.names[i] + "′").join(", ")}.`),
  ];
}
function pointWorked(sc: Scene, i: number) {
  const { body, a, b, img } = sc;
  const p = body.pts[i];
  return W(`${body.names[i]}′ berechnen`, "Bildpunkt mit der Matrix: erste Koordinate a · p₁ + p₂, zweite b · p₁ + p₃.", `\\begin{pmatrix}${tp(a)}\\cdot ${tp(p[0])}${plus(p[1])}\\\\${tp(b)}\\cdot ${tp(p[0])}${plus(p[2])}\\end{pmatrix}=\\begin{pmatrix}${tn(img[i][0])}\\\\${tn(img[i][1])}\\end{pmatrix}\\ \\Rightarrow\\ ${body.names[i]}'\\left(${tn(img[i][0])}\\,|\\,${tn(img[i][1])}\\right)`);
}
const drHint = (sc: Scene, t: number) => `Für ${sc.body.names[t]}(${sc.body.pts[t].map(fm).join(" | ")}) mit p₁ = ${fm(sc.body.pts[t][0])}: Welche zwei Produkte stehen in der ersten Matrixzeile?`;
function drawSteps(sc: Scene, order: readonly number[], known0: ReadonlySet<number>, win: NonNullable<ReturnType<typeof win2>>) {
  const known = new Set(known0);
  const steps = order.map((t) => {
    const st = step(`Setze den Bildpunkt ${sc.body.names[t]}′.`, [scenePicture(sc, new Set(known), t, win)], drHint(sc, t), `${sc.body.names[t]}′(${sc.img[t].map(fm).join(" | ")})`, [pointWorked(sc, t)]);
    const p = sc.body.pts[t];
    st.hintRetry = `Für ${sc.body.names[t]}(${p.map(num).join(" | ")}) beginnst du mit ${kl(sc.a)} · ${kl(p[0])} + ${kl(p[1])} für x₂′.`;
    known.add(t);
    return st;
  });
  return steps;
}
function fullWin(sc: Scene) { return win2(sc.img.map((p) => [p[0], p[1]] as Pair)); }
function drL1(rng: Rng): Draft | null {
  const sc = mkScene(rng, pick(rng, ["pyramide", "quader", "prisma"] as const));
  if (!sc) return null;
  const idx = sc.body.pts.map((_, i) => i);
  const cand = idx.filter((i) => sc.body.pts[i][0] !== 0 && sc.img[i].join() !== sc.body.pts[i].slice(1).join());
  if (!cand.length) return null;
  const t = pick(rng, cand);
  const win = fullWin(sc);
  if (!win) return null;
  const known = new Set(idx.filter((i) => i !== t));
  return { intro: drawIntro(sc, [...known]), steps: drawSteps(sc, [t], known, win), context: `dr1-${sc.body.name}` };
}
function drL2(rng: Rng): Draft | null {
  const sc = mkScene(rng, pick(rng, ["pyramide", "quader", "prisma"] as const));
  if (!sc) return null;
  const idx = sc.body.pts.map((_, i) => i);
  const cand = idx.filter((i) => sc.body.pts[i][0] !== 0);
  if (cand.length < 3) return null;
  const order = shuffle(rng, cand).slice(0, 3);
  const win = fullWin(sc);
  if (!win) return null;
  const known = new Set(idx.filter((i) => !order.includes(i)));
  return { intro: drawIntro(sc, [...known]), steps: drawSteps(sc, order, known, win), context: `dr2-${sc.body.name}` };
}
function drL3(rng: Rng): Draft | null {
  const sc = mkScene(rng, "quader");
  if (!sc) return null;
  const { body, a, b } = sc;
  if (a === b || a === -b) return null;
  const idx = body.pts.map((_, i) => i);
  const cand = idx.filter((i) => body.pts[i][0] !== 0 && i !== 1);
  const order = shuffle(rng, cand).slice(0, 2);
  const win = fullWin(sc);
  if (!win) return null;
  const known = new Set(idx.filter((i) => !order.includes(i)));
  // die Bildpunkte müssen a und b eindeutig festlegen: B (p₁ = Kantenlänge) ist bekannt
  const opts: { p: Pair; message: string; why: string; short: string }[] = [];
  const seen = new Set<string>();
  const addOpt = (x: number, y: number, message: string, why: string, short: string) => {
    if (x === 0 && y === 0 || (x === a && y === b) || seen.has(`${x}|${y}`)) return;
    seen.add(`${x}|${y}`);
    opts.push({ p: [x, y], message, why, short });
  };
  addOpt(b, a, "Mit dieser Matrix wird die Ecke B anders abgebildet: Die Zeilen sind vertauscht – a gehört in die erste Zeile (x₂′), b in die zweite (x₃′).", "Die erste Matrixzeile liefert die erste Bildkoordinate, die zweite Zeile die zweite.", "Rechne B zeilenweise nach: erste Zeile a, zweite Zeile b.");
  addOpt(-a, b, "Mit dieser Matrix wird die Ecke B anders abgebildet: Das Vorzeichen von a passt nicht zum Bild.", "Das Vorzeichen von a entscheidet, auf welcher Seite die x₁-Richtung im Bild liegt.", "Prüfe das Vorzeichen von a an der Ecke B.");
  addOpt(a, -b, "Mit dieser Matrix wird die Ecke B anders abgebildet: Das Vorzeichen von b passt nicht zum Bild.", "Das Vorzeichen von b entscheidet, ob die x₁-Richtung im Bild nach oben oder unten zeigt.", "Prüfe das Vorzeichen von b an der Ecke B.");
  addOpt(-b, -a, "Mit dieser Matrix wird die Ecke B anders abgebildet: Zeilen vertauscht und beide Vorzeichen falsch.", "Erst die Zeilen zuordnen, dann die Vorzeichen prüfen.", "Rechne B Zeile für Zeile mit der Matrix nach.");
  if (opts.length < 3) return null;
  const wrongs = shuffle(rng, opts).slice(0, 3);
  const matOpt = (p: Pair) => D$(texMat(mProj(p[0], p[1])));
  const choice = mixChoice(rng, { text: matOpt([a, b]) }, wrongs.map((w) => ({ text: matOpt(w.p), message: w.message, why: w.why, short: w.short, next: "Rechne den Bildpunkt von B mit der Matrix nach und vergleiche mit dem Bild." })));
  const picture = scenePicture(sc, known, null, win);
  const intro: Content[] = [text(`${body.art} ${body.words} wurde mit einer Schrägbild-Matrix M = (a 1 0; b 0 1) auf die x₂x₃-Ebene abgebildet. Ecken: ${bodyPts(body, idx)}. Im Bild fehlen ${order.map((i) => body.names[i] + "′").join(" und ")}.`)];
  const s1 = step("Welche Matrix hat dieses Bild erzeugt?", [picture, choice], `Rechne B(${body.pts[1].map(fm).join(" | ")}) mit jeder Matrix nach und vergleiche das Bild mit B′.`, `a = ${fm(a)}, b = ${fm(b)}`, [
    W("Ecke B", "Ecken mit p₁ = 0 legen die Matrix nicht fest; B hat p₁ ≠ 0.", `\\begin{pmatrix}a\\cdot ${tn(body.pts[1][0])}+0\\\\b\\cdot ${tn(body.pts[1][0])}+0\\end{pmatrix}=\\begin{pmatrix}${tn(sc.img[1][0])}\\\\${tn(sc.img[1][1])}\\end{pmatrix}\\ \\Rightarrow\\ a=${tn(a)},\\ b=${tn(b)}`),
  ]);
  const rest = drawSteps(sc, order, known, win);
  return { intro, steps: [s1, ...rest], context: `dr3-${kindKey(a, b)}` };
}
const kindKey = (a: number, b: number) => `${a}_${b}`;
reg("projektion-schraegbild-zeichnen", drL1, drL2, drL3);
void retry; void N; void pm; void subV; void texLine; void vecInput; void tn0;
