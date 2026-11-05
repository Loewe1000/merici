// Jahrgang 12/13 · Kapitel 5.4 (Datei k12-k5b): gerade-gleichungen-erkennen, gerade-spurpunkte, gerade-besondere-lage, gerade-bewegung.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.4.

import type { BlockDef, Content, Coord3Plane, Rng } from "../types";
import { clearView, coordPlane, flightTidy, freePlaces, placeOffLine, r3dTidy, W_NARROW } from "./util-k12-k5r3d";
import { Wfig, unkeyed } from "./util-k12-k5s";
import { keyless } from "@schule/luecken/src/content/helpers";
import {
  N, addV, cl, coin, fm, isZeroV, mt, mulV, mx, multiFixed, pick, pm, ptInput, randInt, randV, shuffle, step, subV, tn, tp, texCol, texPt, texVec, vecInput, 
  type V3, type Wrong, onLine, isCollinear, quadVec, intNorm, randDir, 
} from "./util-k12-k5";
import { W, addTerm, ratioTex, ynChoice, atWrongs, colTxt, glInput, lineAt, lineGiven, rowEqTex, tSolve, regIn, ROW, rowTex, type Gl, type Draft } from "./util-k12-k5b";

export const geraden2Blocks: BlockDef[] = [];
const reg = regIn(geraden2Blocks);
const ROWN = ["I", "II", "III"];
const AX = ["x₁", "x₂", "x₃"];
const AXT = ["x_{1}", "x_{2}", "x_{3}"];
const PLANE_NAME = ["x₂x₃", "x₁x₃", "x₁x₂"]; // Ebene mit x_k = 0 für k = 0, 1, 2
const PLANE_S = ["S_{23}", "S_{13}", "S_{12}"];
const PLANE_TEX = ["x_{2}x_{3}", "x_{1}x_{3}", "x_{1}x_{2}"];

// ===========================================================================
// 1. gerade-gleichungen-erkennen

const hLine = (h: { q: V3; v: V3 }): Content => lineGiven("h", h.q, h.v, { par: "s" });

function geLv1(rng: Rng): Draft | null {
  const v = randDir(rng, 2, { maxZeros: 1 });
  if (v[0] === 0) return null;
  const k = pick(rng, [2, 3, 4, -1, -2, -3]);
  const g: Gl = { p: randV(rng, -3, 5), u: mulV(v, k) };
  if (g.u.some((x) => Math.abs(x) > 9)) return null;
  const coll = rng() < 0.7;
  let hv: V3 = v;
  if (!coll) {
    const i = pick(rng, [1, 2]);
    hv = [...v] as V3;
    hv[i] = cl(hv[i] + pick(rng, [-2, -1, 1, 2]));
    if (isCollinear(hv, g.u) || isZeroV(hv)) return null;
  }
  const h = { q: g.p, v: hv };
  const f = mx().t(`${texVec(g.u)}=`).num(k, [pm(cl(1 / k), "Das ist der Faktor in die andere Richtung: Hier steht der Vektor von g links.", "Der Faktor gehört zur Gleichung u_g = r · u_h.", "Teile die erste Komponente von g durch die erste von h.", 0, undefined, "gleich.kehrwert")].filter((m) => Math.abs(m.value - k) > 1e-9), { width: 3 }).t(`\\cdot ${texVec(hv)}`).done();
  const s1 = step("Bestimme den Faktor aus der ersten Zeile.", [lineGiven("g", g.p, g.u), hLine(h), f], "Teile die erste Komponente des Richtungsvektors von g durch die erste Komponente von h.", `r = ${fm(k)}`, [
    W("Erste Zeile", "Aus der ersten Zeile folgt der Faktor.", `${tn(g.u[0])}=r\\cdot ${tp(hv[0])}\\ \\Rightarrow\\ ${ratioTex("r", g.u[0], hv[0], k)}`),
    W("Einsetzen", "Mit diesem Faktor die anderen Zeilen prüfen.", `r\\cdot\\vec{u}_{h}=${tp(k)}\\cdot ${texVec(hv)}=${texVec(mulV(hv, k))}`),
  ]);
  const o = ["Ja, dieselbe Gerade", "Nein, nicht dieselbe Gerade"];
  const s2 = step("Beschreiben g und h dieselbe Gerade? Beide haben denselben Stützvektor.", [ynChoice(rng, o as [string, string], coll ? 0 : 1, { message: coll ? "Die Richtungsvektoren sind Vielfache voneinander und der Stützvektor ist gleich: Das ist dieselbe Gerade." : "Der Faktor aus der ersten Zeile passt nicht zu allen Zeilen: Die Richtungsvektoren sind keine Vielfachen.", next: "Prüfe, ob der Faktor aus der ersten Zeile auch in Zeile II und III passt.", row: 1, short: coll ? "Richtungen sind Vielfache, Stützpunkt gleich." : "Der Faktor passt nicht in jeder Zeile." })], "Prüfe, ob der Faktor aus der ersten Zeile in allen drei Zeilen passt.", o[coll ? 0 : 1], [
    W("Richtungsvektoren vergleichen", "Passt der Faktor in jeder Zeile?", `${tp(k)}\\cdot ${texVec(hv)}=${texVec(mulV(hv, k))}${coll ? "=" : "\\neq "}${texVec(g.u)}`),
    W("Fazit", coll ? "Vielfache Richtungsvektoren und gleicher Stützpunkt: dieselbe Gerade." : "Die Richtungsvektoren sind keine Vielfachen: Die Geraden sind verschieden.", coll ? "g=h" : "g\\neq h"),
  ]);
  return { intro: [], steps: [s1, s2], context: coll ? "gleich1-ja" : "gleich1-nein" };
}

function geLv2(rng: Rng): Draft | null {
  const u = randDir(rng, 2, { maxZeros: 1 });
  if (u[0] === 0) return null;
  const g: Gl = { p: randV(rng, -3, 4), u };
  const k = pick(rng, [2, 3, -1, -2, -3]);
  const hv = mulV(u, k);
  const t0 = pick(rng, [-2, -1, 1, 2, 3]);
  const same = rng() < 0.65;
  let q = lineAt(g, t0);
  if (!same) {
    const i = pick(rng, [1, 2]);
    q = [...q] as V3;
    q[i] = cl(q[i] + pick(rng, [-2, -1, 1, 2]));
  }
  if (q.some((x) => Math.abs(x) > 12) || hv.some((x) => Math.abs(x) > 9)) return null;
  const h = { q, v: hv };
  const fk = mx().t(`${texVec(hv)}=`).num(k, [pm(cl(1 / k), "Das ist der Kehrwert: Rechne Richtungsvektor von h geteilt durch den von g.", "Der Faktor gehört zu u_h = r · u_g.", "Teile eine Komponente von h durch die von g.", 0, undefined, "gleich.kehrwert")].filter((m) => Math.abs(m.value - k) > 1e-9), { width: 3 }).t(`\\cdot ${texVec(u)}`).done();
  const s1 = step("Bestimme den Faktor r mit dem Richtungsvektor von h gleich r mal dem von g.", [lineGiven("g", g.p, g.u), hLine(h), fk], "Teile eine Komponente des Richtungsvektors von h durch die entsprechende von g.", `r = ${fm(k)}`, [
    W("Faktor", "Aus der ersten Zeile.", `${tn(hv[0])}=r\\cdot ${tp(u[0])}\\ \\Rightarrow\\ r=${tn(k)}`),
    W("Probe", "Der Faktor passt in jeder Zeile.", `${tp(k)}\\cdot ${texVec(u)}=${texVec(hv)}`),
  ]);
  const ft = mx().t(`${rowEqTex(g.p[0], u[0])}=${tn(q[0])}\\ \\Rightarrow\\ t=`).num(t0, [pm(cl(q[0] - g.p[0]), "Teile noch durch den Faktor vor t.", "Der Faktor steht noch bei t.", "Löse die Gleichung nach t.", 0, undefined, "gleich.nicht-geteilt"), pm(-t0, "Prüfe das Vorzeichen beim Umstellen.", "Beim Umstellen wird der Stützwert auf die andere Seite gebracht; dabei wechselt sein Vorzeichen.", "Bringe zuerst den Stützwert auf die andere Seite.", 0, undefined, "gleich.vorzeichen")], { width: 3 }).done();
  const s2 = step("Setze den Stützpunkt von h in die erste Zeile von g ein und bestimme t.", [ft], "Löse die erste Zeile nach t.", `t = ${fm(t0)}`, [
    W("Erste Zeile", "Erste Koordinate von g gleich erste Koordinate von Q (Stützpunkt von h).", `${rowEqTex(g.p[0], u[0])}=${tn(q[0])}`),
    W("Nach t auflösen", "Stützwert abziehen, durch den Faktor teilen.", `${tSolve(q[0], g.p[0], u[0], t0)}`),
  ]);
  const P = lineAt(g, t0);
  const s3 = step("Berechne den Punkt von g für diesen Wert von t.", [ptInput(P, { name: "P", wrongs: atWrongs(g.p, u, t0) })], "Setze t in die Gleichung von g ein.", `P(${P.map(fm).join(" | ")})`, [
    W("Einsetzen", "t in die Gleichung von g einsetzen.", `\\vec{x}\\left(${tn(t0)}\\right)=${texVec(g.p)}${addTerm(t0, texVec(u))}`),
    W("Ausrechnen", "Zeilenweise.", `=${texCol([0, 1, 2].map((i) => rowTex(g.p[i], t0, u[i])))}=${texVec(P)}`),
  ]);
  const o = ["Ja, dieselbe Gerade", "Nein, nicht dieselbe Gerade"];
  const s4 = step("Beschreiben g und h dieselbe Gerade?", [ynChoice(rng, o as [string, string], same ? 0 : 1, { message: same ? "Der Punkt von g für t liefert genau den Stützpunkt von h: Er liegt auf g." : "Der berechnete Punkt von g stimmt nicht mit dem Stützpunkt von h überein: Er liegt nicht auf g.", next: "Vergleiche den berechneten Punkt mit dem Stützpunkt von h.", row: 1, short: same ? "Der Stützpunkt von h liegt auf g." : "Der Stützpunkt von h liegt nicht auf g." })], "Vergleiche den berechneten Punkt von g mit dem Stützpunkt von h.", o[same ? 0 : 1], [
    W("Vergleich", "Liegt der Stützpunkt von h auf g?", `${texPt("P", P)}${same ? "=" : "\\neq "}${texPt("Q", q)}`),
    W("Fazit", same ? "Richtungen kollinear und Stützpunkt auf g: dieselbe Gerade." : "Richtungen kollinear, aber der Stützpunkt liegt nicht auf g: parallele, verschiedene Geraden.", same ? "g=h" : "g\\parallel h,\\ g\\neq h"),
  ]);
  return { intro: [], steps: [s1, s2, s3, s4], context: same ? "gleich2-ja" : "gleich2-nein" };
}

function geLv3(rng: Rng): Draft | null {
  const u = randDir(rng, 2, { maxZeros: 1 });
  if (u[0] === 0) return null;
  const g: Gl = { p: randV(rng, -3, 4), u };
  if (coin(rng)) {
    // offene Antwort: weitere Gleichung, Stützvektor und Richtungsvektor neu
    const t0 = pick(rng, [-2, -1, 1, 2, 3]);
    const k = pick(rng, [2, -1, -2, 3]);
    const mp = lineAt(g, t0), mu = mulV(u, k);
    const f = glInput("h", mp, mu, { par: "s", pRule: { is: "onLine", p: g.p, u: g.u }, pNot: [g.p], uRule: { is: "collinear", to: g.u }, uNot: [g.u] });
    const s = step("Gib eine weitere Gleichung der Geraden g an. Stützvektor und Richtungsvektor sollen sich von denen in der gegebenen Gleichung unterscheiden.", [lineGiven("g", g.p, g.u), f], "Der Stützvektor muss zu einem Punkt auf g gehören, der Richtungsvektor muss ein Vielfaches des gegebenen sein.", `z. B. h: x = ${colTxt(mp)} + s · ${colTxt(mu)}`, [
      W("Neuer Stützpunkt", `Ein anderer Punkt von g, zum Beispiel für t = ${fm(t0)}.`, `\\vec{x}\\left(${tn(t0)}\\right)=${texVec(g.p)}${addTerm(t0, texVec(u))}=${texVec(mp)}`),
      W("Neuer Richtungsvektor", `Ein Vielfaches des gegebenen Richtungsvektors, zum Beispiel das ${fm(k)}-Fache.`, `${tp(k)}\\cdot ${texVec(u)}=${texVec(mu)}`),
      W("Gleichung", "Beides in die Parametergleichung einsetzen.", `h\\colon\\ \\vec{x}=${texVec(mp)}+s\\cdot ${texVec(mu)}`),
    ]);
    return { intro: [], steps: [s], context: "gleich3-offen" };
  }
  // scheinbar gleich: Richtungen kollinear, Stützpunkt nur in der letzten Zeile daneben
  const kk = pick(rng, [2, 3, -1, -2]);
  const hv = mulV(u, kk);
  const t0 = pick(rng, [-2, -1, 1, 2, 3]);
  const q = lineAt(g, t0);
  const last = pick(rng, [1, 2]);
  const sameL = rng() < 0.25;
  if (!sameL) q[last] = cl(q[last] + pick(rng, [-2, -1, 1, 2]));
  if (q.some((x) => Math.abs(x) > 12) || hv.some((x) => Math.abs(x) > 9)) return null;
  const h = { q, v: hv };
  const fk = mx().t(`${texVec(hv)}=`).num(kk, [pm(cl(1 / kk), "Das ist der Kehrwert: Rechne Richtungsvektor von h geteilt durch den von g.", "Der Faktor gehört zu u_h = r · u_g.", "Teile eine Komponente von h durch die von g.", 0, undefined, "gleich.kehrwert")].filter((m) => Math.abs(m.value - kk) > 1e-9), { width: 3 }).t(`\\cdot ${texVec(u)}`).done();
  const s1 = step("Bestimme den Faktor r mit dem Richtungsvektor von h gleich r mal dem von g.", [lineGiven("g", g.p, g.u), hLine(h), fk], "Teile eine Komponente von h durch die entsprechende von g.", `r = ${fm(kk)}`, [
    W("Faktor", "Aus der ersten Zeile.", `${tn(hv[0])}=r\\cdot ${tp(u[0])}\\ \\Rightarrow\\ r=${tn(kk)}`),
    W("Probe", "Der Faktor passt in jeder Zeile.", `${tp(kk)}\\cdot ${texVec(u)}=${texVec(hv)}`),
  ]);
  const s2 = step("Setze den Stützpunkt von h in die erste Zeile von g ein und bestimme t.", [mx().t(`${rowEqTex(g.p[0], u[0])}=${tn(q[0])}\\ \\Rightarrow\\ t=`).num(t0, [pm(cl(q[0] - g.p[0]), "Teile noch durch den Faktor vor t.", "Der Faktor steht noch bei t.", "Löse nach t.", 0, undefined, "gleich.nicht-geteilt"), pm(-t0, "Prüfe das Vorzeichen.", "Beim Umstellen wird der Stützwert auf die andere Seite gebracht; dabei wechselt sein Vorzeichen.", "Stützwert zuerst abziehen.", 0, undefined, "gleich.vorzeichen")], { width: 3 }).done()], "Löse die erste Zeile nach t.", `t = ${fm(t0)}`, [
    W("Erste Zeile", "Erste Koordinate von g gleich erste Koordinate von Q.", `${rowEqTex(g.p[0], u[0])}=${tn(q[0])}`),
    W("Nach t auflösen", "Stützwert abziehen, durch den Faktor teilen.", `${tSolve(q[0], g.p[0], u[0], t0)}`),
  ]);
  const val = cl(g.p[last] + t0 * u[last]);
  const s3 = step(`Berechne die Koordinate von g in Zeile ${ROWN[last]} für diesen Wert von t.`, [mx().t(`${ROW[last]}\\colon\\ ${tn(g.p[last])}+${tp(t0)}\\cdot ${tp(u[last])}=`).num(val, [pm(cl(t0 * u[last]), "Der Stützwert gehört dazu: Addiere ihn zum Produkt.", "Die Koordinate ist Stützwert plus t mal Richtungskomponente.", "Addiere auch den Stützwert.", 0, undefined, "gleich.stuetz-fehlt")], { width: 3 }).done()], "Setze t ein und rechne die Zeile aus.", fm(val), [
    W(`Zeile ${ROWN[last]}`, "t einsetzen.", `${ROW[last]}\\colon\\ ${tn(g.p[last])}+${tp(t0)}\\cdot ${tp(u[last])}`),
    W("Ausrechnen", "Produkt und Summe.", `${ROW[last]}\\colon\\ ${tn(g.p[last])}+${tp(cl(t0 * u[last]))}=${tn(val)}`),
  ]);
  const o = ["Ja, dieselbe Gerade", "Nein, nicht dieselbe Gerade"];
  const s4 = step("Beschreiben g und h dieselbe Gerade?", [ynChoice(rng, o as [string, string], sameL ? 0 : 1, { message: sameL ? "Die Koordinate von g in dieser Zeile stimmt mit dem Stützpunkt von h überein: Er liegt auf g." : `Der Stützpunkt von h hat in Zeile ${ROWN[last]} den Wert ${fm(q[last])}, aber g hat dort ${fm(val)}: Der Stützpunkt von h liegt nicht auf g.`, next: "Vergleiche die berechnete Koordinate mit der des Stützpunkts von h.", row: 1, short: sameL ? "Der Stützpunkt liegt auf g." : "Die Zeile widerspricht." })], "Vergleiche die berechnete Koordinate mit der des Stützpunkts von h.", o[sameL ? 0 : 1], [
    W("Vergleich", sameL ? "Auch diese Zeile stimmt." : "Eine Zeile reicht für den Widerspruch.", `${tn(val)}${sameL ? "=" : "\\neq "}${tn(q[last])}`),
    W("Fazit", sameL ? "Die Richtungen sind kollinear und der Stützpunkt von h liegt auf g: dieselbe Gerade." : "Die Richtungen sind kollinear, der Stützpunkt von h liegt nicht auf g.", sameL ? "g=h" : "g\\parallel h,\\ g\\neq h"),
  ]);
  return { intro: [], steps: [s1, s2, s3, s4], context: sameL ? "gleich3-gleich" : "gleich3-scheinbar" };
}
reg("gerade-gleichungen-erkennen", geLv1, geLv2, geLv3);

/** Kontrollbild an den Lösungsweg eines Schritts hängen (ohne gültige Skizze: nichts) */
function withFig<T extends ReturnType<typeof step>>(s: T, fig: Content | null, text: string, title = "Kontrolle im Bild"): T {
  if (fig) s.worked = [...(s.worked ?? []), Wfig(title, text, fig)];
  return s;
}
const SPUR_TXT = ["S₂₃", "S₁₃", "S₁₂"];
/**
 * Gerade g mit Spurpunkten (F170, nur im Lösungsweg – in der Aufgabe wären die Durchstoßpunkte zu sehen): die zugehörigen
 * Koordinatenebenen als Ebenenstücke, Spurpunkte markiert; drehbar.
 */
function spurFig(g: Gl, spurs: { k: number; t: number }[], planesK: number[] | "local" = spurs.map((x) => x.k)) {
  const P = spurs.map(({ t }) => lineAt(g, t));
  const all = [g.p, ...P];
  // "local": um jeden Spurpunkt ein kleines Stück seiner Koordinatenebene (drei ganze Ebenen wären zu unübersichtlich)
  const local = (k: number, Q: V3): Coord3Plane => {
    const [i, j] = [0, 1, 2].filter((x) => x !== k);
    const at = (a: number, b: number): V3 => { const v: V3 = [0, 0, 0]; v[i] = Q[i] + a; v[j] = Q[j] + b; return v; };
    return { points: [at(-1.2, -1.2), at(1.2, -1.2), at(1.2, 1.2), at(-1.2, 1.2)], color: "g3" };
  };
  // Namen der Spurpunkte quer zu g und weg von den Achsen (sonst z. B. S₂₃ auf der x₃-Achse mit ihren Strichen)
  // Runde 5: danach jeder Name, der noch eine Achse oder ihre Striche berührt, in die freieste Lage
  return freePlaces(clearView(placeOffLine(r3dTidy({
    planes: planesK === "local" ? spurs.map(({ k }, i) => local(k, P[i])) : planesK.map((k) => coordPlane(k, all, "g3")),
    lines: [{ p: g.p, u: g.u, ts: [0, ...spurs.map((x) => x.t)], label: "g", color: "g1" }],
    points: spurs.map(({ k }, i) => ({ at: P[i], label: SPUR_TXT[k], color: "g2" as const })),
  }), g.u), W_NARROW));
}

// ===========================================================================
// 2. gerade-spurpunkte

const rowPlane = (k: number) => PLANE_NAME[k];
function spurWrongs(g: Gl, t: number): Wrong[] {
  return [{ v: lineAt(g, -t), message: "Prüfe das Vorzeichen von t: Setze den Wert aus der ersten Gleichung ein.", next: "Setze t in die Gleichung der Geraden ein." }, ...atWrongs(g.p, g.u, t).slice(0, 2)];
}
/** t-Schritt: x_k = 0 */
function tStep(g: Gl, k: number, t: number) {
  const f = mx().t(`${rowEqTex(g.p[k], g.u[k])}=0\\ \\Rightarrow\\ t=`).num(t, [
    pm(-t, "Prüfe das Vorzeichen beim Umstellen.", "Beim Umstellen wird der Stützwert auf die andere Seite gebracht; dabei wechselt sein Vorzeichen.", "Bringe den Stützwert auf die andere Seite.", 0, undefined, "spur.vorzeichen"),
    pm(cl(g.p[k]), "Teile durch die Richtungskomponente: Der Stützwert allein ist noch nicht t.", "Der Faktor vor t steht noch dabei.", "Teile durch den Faktor vor t.", 0, undefined, "spur.nicht-geteilt"),
  ].filter((m) => Math.abs(m.value - t) > 1e-9), { width: 3 }).done();
  return step(`Für die ${rowPlane(k)}-Ebene gilt ${AX[k]} = 0. Bestimme t.`, [f], `Setze die Zeile mit ${AX[k]} gleich null und löse nach t.`, `t = ${fm(t)}`, [
    W("Bedingung", `Ein Punkt der ${rowPlane(k)}-Ebene hat ${AX[k]} = 0.`, `${AXT[k]}=${rowEqTex(g.p[k], g.u[k])}=0`),
    W("Nach t auflösen", "Stützwert abziehen und durch den Faktor teilen.", `${tSolve(0, g.p[k], g.u[k], t)}`),
  ]);
}
function sStep(g: Gl, k: number, t: number) {
  const P = lineAt(g, t);
  return step(`Berechne den Spurpunkt ${PLANE_S[k].replace("_{", "").replace("}", "").replace("S", "S")} (mit der ${rowPlane(k)}-Ebene).`, [ptInput(P, { name: PLANE_S[k], wrongs: spurWrongs(g, t) })], "Setze den Wert von t in die Geradengleichung ein.", `(${P.map(fm).join(" | ")})`, [
    W("Einsetzen", "Wert von t in die Gleichung einsetzen.", `\\vec{x}\\left(${tn(t)}\\right)=${texVec(g.p)}${addTerm(t, texVec(g.u))}`),
    W("Spurpunkt", `Die Koordinate ${AX[k]} ist 0.`, `${PLANE_S[k]}=${texCol([0, 1, 2].map((i) => rowTex(g.p[i], t, g.u[i])))}=${texVec(P)}`),
  ]);
}
function spLv1(rng: Rng): Draft | null {
  const k = rng() < 0.7 ? 2 : pick(rng, [0, 1]);
  const u = randDir(rng, 3, { maxZeros: 1 });
  if (u[k] === 0 || Math.abs(u[k]) > 3) return null;
  const t = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
  const p = randV(rng, -4, 6);
  p[k] = cl(-t * u[k]);
  const g: Gl = { p, u };
  if (Math.abs(p[k]) > 12) return null;
  const s2 = withFig(sStep(g, k, t), spurFig(g, [{ k, t }]), `g durchstößt die ${rowPlane(k)}-Ebene (violett) im Spurpunkt ${SPUR_TXT[k]}. Dreh das Bild, um es von allen Seiten zu sehen.`);
  return { intro: [lineGiven("g", g.p, g.u)], steps: [tStep(g, k, t), s2], context: `spur1-${k}` };
}
function spLv2(rng: Rng): Draft | null {
  const u = randDir(rng, 3, { maxZeros: 0 });
  if (u.some((x) => x === 0)) return null;
  const ts: V3 = [pick(rng, [-3, -2, -1, 1, 2, 3, 4]), pick(rng, [-3, -2, -1, 1, 2, 3, 4]), pick(rng, [-3, -2, -1, 1, 2, 3, 4])]; // t je Ebene mit x_k = 0 (k = 0, 1, 2)
  if (new Set(ts).size < 3 || ts.every((x) => x > 0)) return null;
  const p: V3 = [cl(-ts[0] * u[0]), cl(-ts[1] * u[1]), cl(-ts[2] * u[2])];
  if (p.some((x) => Math.abs(x) > 12)) return null;
  const g: Gl = { p, u };
  const order = [2, 1, 0]; // x₁x₂, x₁x₃, x₂x₃
  const wr = (k: number) => [pm(-ts[k], "Prüfe das Vorzeichen von t.", "Beim Umstellen wird der Stützwert auf die andere Seite gebracht; dabei wechselt sein Vorzeichen.", "Bringe den Stützwert auf die andere Seite.", 0, undefined, "spur.vorzeichen"), pm(cl(p[k]), "Teile durch die Richtungskomponente.", "Der Faktor steht noch bei t.", "Teile durch den Faktor vor t.", 0, undefined, "spur.nicht-geteilt")].filter((m) => Math.abs(m.value - ts[k]) > 1e-9);
  const table: Content = {
    t: "table", head: [["Ebene"], ["Bedingung"], ["Wert von t"]],
    rows: order.map((k) => [[`${PLANE_NAME[k]}-Ebene`], [`${AX[k]} = 0`], [N(ts[k], wr(k), { width: 3 })]]),
  };
  const s1 = step("Berechne für jede Koordinatenebene den Wert von t, für den g die Ebene durchstößt.", [lineGiven("g", g.p, g.u), table], "Setze in der Zeile der jeweiligen Koordinate den Term gleich 0 und löse nach t.", order.map((k) => `t = ${fm(ts[k])}`).join(", "), [
    ...order.map((k) => W(`${PLANE_NAME[k]}-Ebene`, `${AX[k]} = 0 setzen und nach t auflösen.`, `${rowEqTex(p[k], u[k])}=0\\ \\Rightarrow\\ t=${tn(ts[k])}`)),
  ]);
  const pts = order.map((k) => ({ k, P: lineAt(g, ts[k]) }));
  const contents: Content[] = pts.map(({ k, P }) => ptInput(P, { name: PLANE_S[k], wrongs: spurWrongs(g, ts[k]) }));
  const s2 = step("Berechne die drei Spurpunkte mit den Werten aus der Tabelle.", contents, "Setze jeden Wert von t in die Geradengleichung ein.", pts.map(({ k, P }) => `${PLANE_S[k]}(${P.map(fm).join(" | ")})`).join(", "), [
    ...pts.map(({ k, P }) => W(PLANE_S[k].replace("_{", "").replace("}", ""), `t = ${fm(ts[k])} einsetzen.`, `${PLANE_S[k]}=${texVec(g.p)}${addTerm(ts[k], texVec(u))}=${texVec(P)}`)),
  ]);
  withFig(s2, spurFig(g, order.map((k) => ({ k, t: ts[k] })), "local"), "Die drei Spurpunkte liegen auf g – dort durchstößt g die drei Koordinatenebenen (je ein violettes Stück der Ebene). Dreh das Bild, um es von allen Seiten zu sehen.");
  return { intro: [], steps: [s1, s2], context: "spur2" };
}
/** Drohne im Sinkflug (F170): Start P, Flugrichtung; mit withS bis zum Aufsetzpunkt L */
function droneFig(P: V3, L: V3, withS: boolean) {
  const d = subV(L, P);
  return withS
    ? flightTidy([{ at: P, label: "P" }, { at: L, label: "S", hot: true }], [{ from: P, to: L }])
    : flightTidy([{ at: P, label: "P" }], [{ from: P, to: addV(P, mulV(d, 0.4)), arrow: true }, { from: addV(P, mulV(d, 0.4)), to: addV(P, mulV(d, 0.8)), dashed: true }]);
}
function spLv3(rng: Rng): Draft | null {
  if (rng() < 0.4) {
    // Drohne im Sinkflug: Aufsetzpunkt
    const c = pick(rng, [1, 2, 3]);
    const a = pick(rng, [-6, -4, -3, -2, 2, 3, 4, 6]), b = pick(rng, [-6, -4, -3, -2, 2, 3, 4, 6]);
    const T = pick(rng, [10, 15, 20, 25, 30]);
    const g: Gl = { p: [randInt(rng, 6, 30) * 10, randInt(rng, 6, 30) * 10, c * T], u: [a, b, -c] };
    const L = lineAt(g, T);
    if (L.some((x) => x < 0)) return null;
    const eq = `\\vec{x}(t)=${texVec(g.p, { unit: "m" })}+t\\cdot ${texVec(g.u)}\\,\\frac{\\text{m}}{\\text{s}}`;
    const f = mx().t("t=").num(T, [pm(g.p[2], "Das ist die Höhe in Metern, nicht die Zeit: Teile durch die Sinkgeschwindigkeit.", "Die Höhe ist ein Weg, t eine Zeit.", "Teile die Höhe durch die Sinkgeschwindigkeit.", 0, undefined, "spur.nicht-geteilt")], { unit: "s", width: 3 }).done();
    const s1 = step(`Eine Drohne sinkt. Nach wie vielen Sekunden erreicht sie den Boden (x₃ = 0)?`, [mt(`\\begin{aligned}&\\text{Ort in m, Zeit }t\\text{ in s}\\\\&${eq}\\end{aligned}`), f], "Am Boden ist die Höhe x₃ gleich 0.", `${T} s`, [
      W("Dritte Zeile", "Am Boden gilt x₃ = 0.", `${tn(g.p[2])}\\,\\text{m}-${tn(c)}\\,\\frac{\\text{m}}{\\text{s}}\\cdot t=0\\,\\text{m}`),
      W("Nach t auflösen", "Höhe geteilt durch Sinkgeschwindigkeit.", `t=\\frac{${tn(g.p[2])}\\,\\text{m}}{${tn(c)}\\,\\frac{\\text{m}}{\\text{s}}}=${tn(T)}\\,\\text{s}`),
    ]);
    const s2 = step("Wo setzt die Drohne auf? Gib den Aufsetzpunkt an (in m).", [ptInput(L, { name: "S", wrongs: spurWrongs(g, T), unit: "m" })], "Setze die Zeit in die Gleichung ein.", `S(${L.map(fm).join(" | ")}) m`, [
      W("Einsetzen", "Zeit einsetzen, Einheiten mitführen.", `\\vec{x}\\left(${tn(T)}\\,\\text{s}\\right)=${texVec(g.p, { unit: "m" })}+${tn(T)}\\,\\text{s}\\cdot ${texVec(g.u)}\\,\\frac{\\text{m}}{\\text{s}}`),
      W("Ergebnis", "Zeilenweise rechnen.", `=${texCol([0, 1, 2].map((i) => rowTex(g.p[i], T, g.u[i])))}\\,\\text{m}=${texVec(L, { unit: "m" })}`),
    ]);
    const dr = droneFig(g.p, L, false), drS = droneFig(g.p, L, true);
    withFig(s2, drS, "Die Drohne sinkt von ihrer Anfangsposition P geradlinig bis zum Aufsetzpunkt S auf dem Boden (x₃ = 0).", "Skizze");
    return { intro: dr ? [unkeyed(dr)] : [], steps: [s1, s2], context: "spur3-drohne" };
  }
  // eine Richtungskomponente 0: kein Spurpunkt mit der zugehörigen Ebene
  const z = randInt(rng, 0, 2);
  const u: V3 = [0, 0, 0];
  for (let i = 0; i < 3; i++) if (i !== z) u[i] = pick(rng, [-3, -2, -1, 1, 2, 3]);
  if (Math.abs(u[(z + 1) % 3]) === Math.abs(u[(z + 2) % 3]) && coin(rng)) return null;
  const p = randV(rng, -4, 6);
  const others = [0, 1, 2].filter((i) => i !== z).sort((a, b) => b - a); // Ebenen-Reihenfolge x₁x₂, x₁x₃, x₂x₃
  const ts: Record<number, number> = {};
  for (const k of others) { ts[k] = pick(rng, [-3, -2, -1, 1, 2, 3]); p[k] = cl(-ts[k] * u[k]); }
  p[z] = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
  if (p.some((x) => Math.abs(x) > 12)) return null;
  const g: Gl = { p, u };
  const opts = [2, 1, 0].map((k) => `${PLANE_NAME[k]}-Ebene`);
  const rightK = z;
  const s1 = step("Mit welcher Koordinatenebene hat g keinen Spurpunkt?", [lineGiven("g", g.p, g.u), { t: "choice", options: opts, answer: [[2, 1, 0].indexOf(rightK)], mistakes: [2, 1, 0].map((k, i) => (k === rightK ? null : { option: i, message: `Die Koordinate ${AX[k]} ändert sich mit t: Es gibt einen Wert von t, für den ${AX[k]} gleich 0 ist.`, next: `Suche die Zeile, in der t nicht vorkommt: Dort bleibt die Koordinate immer gleich.`, row: 0, short: `${AX[k]} ändert sich mit t.` })).filter((m): m is NonNullable<typeof m> => !!m) }], "Eine Koordinate ändert sich nicht, wenn ihr Richtungsanteil 0 ist: Sie bleibt immer gleich.", opts[[2, 1, 0].indexOf(rightK)], [
    W("Richtungsvektor", `Die Komponente ${AX[z]} ist 0: Die Koordinate ${AX[z]} ist für jedes t gleich ${fm(p[z])}.`, `${AXT[z]}=${tn(p[z])}+0\\cdot t=${tn(p[z])}\\neq 0`),
    W("Ergebnis", `Es gibt keinen Spurpunkt mit der Ebene ${AX[z]} = 0.`, `\\text{keine Spur in der }${PLANE_TEX[z]}\\text{-Ebene}`),
  ]);
  const [k1, k2] = others;
  const d1 = sStepDirect(g, k1, ts[k1]), d2 = sStepDirect(g, k2, ts[k2]);
  const d12 = step(`Berechne die Spurpunkte von g mit der ${rowPlane(k1)}-Ebene und mit der ${rowPlane(k2)}-Ebene.`, [...d1.content, ...d2.content], `Setze für jede Ebene die zugehörige Koordinate gleich 0, bestimme t und setze es in die Gleichung ein.`, `${d1.explanation} und ${d2.explanation}`, [...(d1.worked ?? []).map((w) => ({ ...w, title: `${w.title} (${PLANE_NAME[k1]}-Ebene)` })), ...(d2.worked ?? []).map((w) => ({ ...w, title: `${w.title} (${PLANE_NAME[k2]}-Ebene)` }))]);
  withFig(d12, spurFig(g, others.map((k) => ({ k, t: ts[k] })), [z]), `g verläuft parallel zur ${rowPlane(z)}-Ebene (violett): ${AX[z]} bleibt immer ${fm(p[z])}. Die beiden Spurpunkte liegen in den anderen Koordinatenebenen.`);
  return { intro: [], steps: [s1, d12], context: `spur3-null${z}` };
}
/** Spurpunkt direkt (ohne extra t-Schritt): t im Kopf bzw. Notizen */
function sStepDirect(g: Gl, k: number, t: number) {
  const P = lineAt(g, t);
  return step(`Berechne den Spurpunkt von g mit der ${rowPlane(k)}-Ebene.`, [ptInput(P, { name: PLANE_S[k], wrongs: spurWrongs(g, t) })], `Setze ${AX[k]} gleich 0, bestimme t und setze es in die Gleichung ein.`, `(${P.map(fm).join(" | ")})`, [
    W("Parameter bestimmen", `${AX[k]} = 0 setzen.`, `${rowEqTex(g.p[k], g.u[k])}=0\\ \\Rightarrow\\ t=${tn(t)}`),
    W("Spurpunkt", "t in die Gleichung einsetzen.", `${PLANE_S[k]}=${texVec(g.p)}${addTerm(t, texVec(g.u))}=${texVec(P)}`),
  ]);
}
reg("gerade-spurpunkte", spLv1, spLv2, spLv3);

// ===========================================================================
// 3. gerade-besondere-lage

const zerosOf = (u: readonly number[]) => u.filter((x) => x === 0).length;
interface Stmt { text: string; holds: (g: Gl) => boolean; why: (g: Gl) => string }
const isO = (p: readonly number[]) => isZeroV(p);
const par = (u: readonly number[], i: number) => u.every((x, j) => j === i || x === 0) && u[i] !== 0;
const AXN = ["x₁", "x₂", "x₃"];
const stmtAxis = (i: number): Stmt => ({ text: `g ist die ${AXN[i]}-Achse`, holds: (g) => isO(g.p) && par(g.u, i), why: (g) => (!par(g.u, i) ? `Der Richtungsvektor zeigt nicht in Richtung der ${AXN[i]}-Achse.` : "Der Stützvektor ist nicht der Nullvektor: g geht nicht durch den Ursprung.") });
const stmtParAxis = (i: number): Stmt => ({ text: `g ist parallel zur ${AXN[i]}-Achse`, holds: (g) => par(g.u, i), why: () => `Der Richtungsvektor ist kein Vielfaches des Achsenvektors der ${AXN[i]}-Achse.` });
const stmtO: Stmt = { text: "g geht durch den Ursprung", holds: (g) => isO(g.p) || onLine(g, [0, 0, 0]) !== null, why: () => "Der Ursprung liegt nicht auf g: Kein Wert von t liefert den Nullvektor." };
const stmtInPl = (k: number): Stmt => ({ text: `g liegt in der ${PLANE_NAME[k]}-Ebene`, holds: (g) => g.p[k] === 0 && g.u[k] === 0, why: (g) => (g.u[k] !== 0 ? `Die Koordinate ${AXN[k]} ändert sich mit t: g verlässt die Ebene.` : `Die Koordinate ${AXN[k]} ist konstant, aber nicht 0: g liegt nicht in der Ebene.`) });
const stmtParPl = (k: number): Stmt => ({ text: `g ist parallel zur ${PLANE_NAME[k]}-Ebene, liegt aber nicht in ihr`, holds: (g) => g.u[k] === 0 && g.p[k] !== 0, why: (g) => (g.u[k] !== 0 ? `Die Koordinate ${AXN[k]} ändert sich mit t: g steigt oder fällt gegenüber der Ebene.` : `Die Koordinate ${AXN[k]} ist 0: g liegt in der Ebene, nicht nur parallel zu ihr.`) });
const stmtPool = (): Stmt[] => [0, 1, 2].flatMap((i) => [stmtAxis(i), stmtParAxis(i), stmtInPl(i), stmtParPl(i)]).concat([stmtO]);

/**
 * Kontrollbild für den Lösungsweg (F169, „fraglich“: die Lage zu Achsen und Ebenen wäre im Bild ohne Rechnung zu sehen):
 * g mit Stützpunkt, optional eine Koordinatenachse (gestrichelt) und Koordinatenebenen; drehbar.
 */
function lageFig(g: Gl, o: { axis?: number; planes?: number[]; mark?: { t: number; label: string } } = {}) {
  const M = o.mark ? lineAt(g, o.mark.t) : null;
  const ts = [0, ...(o.mark ? [o.mark.t] : [1.5])];
  const axisLen = Math.max(3, ...[g.p, lineAt(g, Math.max(...ts) + 0.6), lineAt(g, Math.min(...ts) - 0.6)].map((q) => Math.abs(q[o.axis ?? 0])));
  const E = (i: number, x: number): V3 => { const v: V3 = [0, 0, 0]; v[i] = x; return v; };
  return r3dTidy({
    planes: (o.planes ?? []).map((k) => coordPlane(k, [g.p, lineAt(g, -1), lineAt(g, 2), ...(M ? [M] : [])], "g3")),
    // Achse als orange gestrichelte Hilfslinie (wie im Text: „orange gestrichelt“, hebt sich von den schwarzen Achsen ab);
    // Richtungsvektor u⃗ als Pfeil an P (zeigt die Richtung und damit die Parallelität)
    lines: [{ p: g.p, u: g.u, ts, label: "g", color: "g1" }, ...(o.axis !== undefined ? [{ p: [0, 0, 0] as V3, u: E(o.axis, 1), ts: [-axisLen + 0.6, axisLen - 0.6], color: "g2" as const, dashed: true }] : [])],
    vectors: [{ at: g.p, v: g.u, label: "$\\vec{u}$", color: "g1" as const }],
    points: [...(isZeroV(g.p) ? [] : [{ at: g.p, label: "P" }]), { at: [0, 0, 0] as V3, label: "O" }, ...(M ? [{ at: M, label: o.mark!.label, color: "g2" as const }] : [])],
  });
}
function beLv1(rng: Rng): Draft | null {
  const fam = pick(rng, ["achse", "ursprung", "parallel", "ursprung", "parallel"] as const);
  const i = randInt(rng, 0, 2);
  const m = pick(rng, [1, 2, 3, -1, -2]);
  let g: Gl;
  if (fam === "achse") { const u: V3 = [0, 0, 0]; u[i] = m; g = { p: [0, 0, 0], u }; }
  else if (fam === "parallel") {
    const u: V3 = [0, 0, 0]; u[i] = m;
    const p = randV(rng, -3, 4);
    if ([0, 1, 2].every((j) => j === i || p[j] === 0)) return null; // geht sonst durch den Ursprung
    g = { p, u };
  } else {
    const u = randDir(rng, 3, { maxZeros: 1 });
    if (zerosOf(u) === 2) return null;
    g = { p: [0, 0, 0], u };
  }
  const opts: Stmt[] = [
    { text: `g ist die ${AXN[i]}-Achse`, holds: (q) => isO(q.p) && par(q.u, i), why: (q) => (!par(q.u, i) ? `Der Richtungsvektor zeigt nicht in Richtung der ${AXN[i]}-Achse.` : "Der Stützvektor ist nicht der Nullvektor: g geht nicht durch den Ursprung.") },
    { text: `g ist parallel zur ${AXN[i]}-Achse und geht nicht durch den Ursprung`, holds: (q) => par(q.u, i) && !isO(q.p) && onLine(q, [0, 0, 0]) === null, why: (q) => (isO(q.p) || onLine(q, [0, 0, 0]) !== null ? "Der Stützvektor ist der Nullvektor: g geht durch den Ursprung." : `Der Richtungsvektor ist kein Vielfaches des Achsenvektors der ${AXN[i]}-Achse.`) },
    { text: "g geht durch den Ursprung, ist aber keine Koordinatenachse", holds: (q) => isO(q.p) && zerosOf(q.u) < 2, why: (q) => (!isO(q.p) ? "Der Stützvektor ist nicht der Nullvektor: g geht nicht durch den Ursprung." : "Der Richtungsvektor hat nur eine Komponente ungleich 0: g ist eine Achse.") },
  ];
  const holdsI = opts.findIndex((o) => o.holds(g));
  if (holdsI < 0 || opts.filter((o) => o.holds(g)).length !== 1) return null;
  const nz = zerosOf(g.u);
  const s1 = step("In wie vielen Zeilen des Richtungsvektors steht eine 0?", [lineGiven("g", g.p, g.u), { t: "text", parts: ["Anzahl: ", N(nz, [pm(nz === 0 ? 1 : nz - 1, "Zähle die Nullen im Richtungsvektor noch einmal.", "Es zählen nur Komponenten, die genau 0 sind.", "Gehe die Komponenten des Richtungsvektors durch.", 0, undefined, "lage.zaehlen"), pm(nz + 1, "Zähle die Nullen im Richtungsvektor noch einmal.", "Es zählen nur Komponenten, die genau 0 sind.", "Gehe die Komponenten des Richtungsvektors durch.", 0, undefined, "lage.zaehlen")].filter((x) => x.value >= 0 && x.value <= 3), { width: 3 })] }], "Gehe die drei Komponenten des Richtungsvektors durch: Welche sind genau 0?", String(nz), [
    W("Richtungsvektor", "Die Komponenten ansehen.", `\\vec{u}=${texVec(g.u)}`),
    W("Nullen zählen", "Eine Null bedeutet: Die Koordinate ändert sich nicht.", `\\text{Anzahl der Nullen: }${nz}`),
  ]);
  const order = shuffle(rng, opts.map((_o, idx) => idx));
  const shown = order.map((idx) => opts[idx]);
  const rightShown = order.indexOf(holdsI);
  const s2 = step("Welche Aussage über g stimmt?", [lineGiven("g", g.p, g.u), { t: "choice", options: shown.map((o) => o.text), answer: [rightShown], mistakes: shown.map((o, k) => (k === rightShown ? null : { option: k, message: o.why(g), next: "Prüfe Stützvektor und Richtungsvektor getrennt.", row: 0, short: o.why(g) })).filter((m): m is NonNullable<typeof m> => !!m) }], "Prüfe zwei Dinge: Ist der Stützvektor der Nullvektor? Wie viele Komponenten des Richtungsvektors sind ungleich 0?", opts[holdsI].text, [
    W("Stützvektor", isO(g.p) ? "Der Stützvektor ist der Nullvektor: g geht durch den Ursprung." : "Der Stützvektor ist nicht der Nullvektor.", `\\vec{p}=${texVec(g.p)}`),
    W("Richtungsvektor", nz === 2 ? "Nur eine Komponente ist ungleich 0: g verläuft parallel zu einer Achse." : "Mehrere Komponenten sind ungleich 0: g verläuft nicht parallel zu einer Achse.", `\\vec{u}=${texVec(g.u)}`),
  ]);
  withFig(s2, lageFig(g, fam === "parallel" ? { axis: i } : {}), fam === "achse" ? `g ist die ${AXN[i]}-Achse selbst: Sie geht durch O und verläuft in Achsenrichtung.` : fam === "parallel" ? `g verläuft parallel zur ${AXN[i]}-Achse (orange gestrichelt), aber durch P und nicht durch den Ursprung.` : "g geht durch den Ursprung O, aber in keiner Achsenrichtung.");
  return { intro: [], steps: [s1, s2], context: `lage1-${fam}` };
}

function beLv2(rng: Rng): Draft | null {
  const fam = pick(rng, ["parallel-achse", "in-ebene", "parallel-ebene"] as const);
  let g: Gl;
  if (fam === "parallel-achse") {
    const i = randInt(rng, 0, 2);
    const u: V3 = [0, 0, 0]; u[i] = pick(rng, [1, 2, 3, -1, -2]);
    g = { p: randV(rng, -3, 5), u };
  } else {
    const k = randInt(rng, 0, 2);
    const u = randDir(rng, 3, { maxZeros: 0 });
    if (zerosOf(u) !== 0) return null;
    u[k] = 0;
    const p = randV(rng, -3, 5);
    p[k] = fam === "in-ebene" ? 0 : pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
    g = { p, u };
  }
  const pool = shuffle(rng, stmtPool());
  const chosen: Stmt[] = [];
  const trues = pool.filter((s) => s.holds(g)), falses = pool.filter((s) => !s.holds(g));
  const nTrue = Math.min(trues.length, pick(rng, [1, 2, 2, 3]));
  chosen.push(...trues.slice(0, nTrue), ...falses.slice(0, 5 - nTrue));
  const mixed = shuffle(rng, chosen);
  const rightIdx = mixed.map((s, i) => (s.holds(g) ? i : -1)).filter((i) => i >= 0);
  const s1 = step("Welche Aussagen über g sind richtig? Wähle alle.", [lineGiven("g", g.p, g.u), multiFixed(mixed.map((s) => ({ text: s.text, message: s.holds(g) ? "Hier fehlt eine richtige Aussage: Prüfe Stützvektor und Richtungsvektor noch einmal." : s.why(g), next: "Prüfe Stützvektor und Richtungsvektor getrennt.", short: s.holds(g) ? "Eine richtige Aussage fehlt." : s.why(g) })), rightIdx)], "Welche Koordinaten ändern sich mit t, welche bleiben gleich?", rightIdx.map((i) => mixed[i].text).join("; "), [
    W("Richtungsvektor", "Eine 0 im Richtungsvektor: Die Koordinate bleibt konstant.", `\\vec{u}=${texVec(g.u)}`),
    W("Stützvektor", "Konstante Koordinaten sind die des Stützvektors.", `\\vec{p}=${texVec(g.p)}`),
  ]);
  const zs = [0, 1, 2].filter((i) => g.u[i] === 0);
  const k = pick(rng, zs);
  const s2 = step(`Welche ${AXN[k]}-Koordinate hat jeder Punkt von g?`, [{ t: "text", parts: [`${AXN[k]} = `, N(g.p[k], [pm(cl(g.p[k] + g.u[(k + 1) % 3]), "Die Koordinate ändert sich nicht mit t: Es ist der Wert des Stützvektors.", "Zeile ohne t.", "Lies den Wert im Stützvektor ab.", 0, undefined, "lage.konstant")].filter((m) => Math.abs(m.value - g.p[k]) > 1e-9), { width: 3 })] }], "In dieser Zeile steht t mit dem Faktor 0.", fm(g.p[k]), [
    W("Zeile ansehen", `Der Richtungsvektor hat in Zeile ${ROWN[k]} eine 0.`, `${AXT[k]}=${tn(g.p[k])}+0\\cdot t`),
    W("Ergebnis", "Die Koordinate ist konstant.", `${AXT[k]}=${tn(g.p[k])}`),
  ]);
  const par0 = [0, 1, 2].filter((x) => g.u[x] !== 0);
  withFig(s2, lageFig(g, fam === "parallel-achse" ? { axis: par0[0] } : { planes: [k] }), fam === "parallel-achse" ? `g verläuft parallel zur ${AXN[par0[0]]}-Achse (orange gestrichelt).` : fam === "in-ebene" ? `g liegt in der ${PLANE_NAME[k]}-Ebene (violett): ${AXN[k]} ist immer 0.` : `g verläuft parallel zur ${PLANE_NAME[k]}-Ebene (violett) im Abstand ${fm(Math.abs(g.p[k]))}: ${AXN[k]} ist immer ${fm(g.p[k])}.`);
  return { intro: [], steps: [s1, s2], context: `lage2-${fam}` };
}

function beLv3(rng: Rng): Draft | null {
  const i = randInt(rng, 0, 2);
  const [j, k] = [0, 1, 2].filter((x) => x !== i);
  const u = randDir(rng, 3, { maxZeros: 0 });
  if (u.some((x) => x === 0)) return null;
  const t0 = pick(rng, [-3, -2, -1, 1, 2, 3]);
  const p = randV(rng, -4, 5);
  p[j] = cl(-t0 * u[j]);
  const hit = rng() < 0.5;
  p[k] = hit ? cl(-t0 * u[k]) : cl(-t0 * u[k] + pick(rng, [-2, -1, 1, 2, 3]));
  if (p.some((x) => Math.abs(x) > 12)) return null;
  const g: Gl = { p, u };
  const vk = cl(p[k] + t0 * u[k]);
  const s1 = step(`Für welchen Wert von t ist die ${AXN[j]}-Koordinate von g gleich 0?`, [lineGiven("g", g.p, g.u), mx().t(`${rowEqTex(p[j], u[j])}=0\\ \\Rightarrow\\ t=`).num(t0, [pm(-t0, "Prüfe das Vorzeichen beim Umstellen.", "Beim Umstellen wird der Stützwert auf die andere Seite gebracht; dabei wechselt sein Vorzeichen.", "Bringe den Stützwert auf die andere Seite.", 0, undefined, "lage.vorzeichen"), pm(cl(p[j]), "Teile durch die Richtungskomponente.", "Der Faktor steht noch bei t.", "Teile durch den Faktor vor t.", 0, undefined, "lage.nicht-geteilt")].filter((m) => Math.abs(m.value - t0) > 1e-9), { width: 3 }).done()], "Setze die Zeile mit dieser Koordinate gleich 0 und löse nach t.", `t = ${fm(t0)}`, [
    W("Bedingung", `${AXN[j]} = 0 in Zeile ${ROWN[j]}.`, `${rowEqTex(p[j], u[j])}=0`),
    W("Nach t auflösen", "Stützwert abziehen, durch den Faktor teilen.", `${tSolve(0, p[j], u[j], t0)}`),
  ]);
  const s2 = step(`Berechne die ${AXN[k]}-Koordinate von g für diesen Wert von t.`, [mx().t(`${ROW[k]}\\colon\\ ${tn(p[k])}+${tp(t0)}\\cdot ${tp(u[k])}=`).num(vk, [pm(cl(t0 * u[k]), "Der Stützwert gehört dazu: Addiere ihn zum Produkt.", "Die Koordinate ist Stützwert plus t mal Richtungskomponente.", "Addiere auch den Stützwert.", 0, undefined, "lage.stuetz-fehlt")].filter((m) => Math.abs(m.value - vk) > 1e-9), { width: 3 }).done()], "Setze t in die Zeile ein.", fm(vk), [
    W(`Zeile ${ROWN[k]}`, "t einsetzen.", `${ROW[k]}\\colon\\ ${tn(p[k])}+${tp(t0)}\\cdot ${tp(u[k])}`),
    W("Ausrechnen", "Produkt und Summe.", `${ROW[k]}\\colon\\ ${tn(p[k])}+${tp(cl(t0 * u[k]))}=${tn(vk)}`),
  ]);
  const o = ["Ja, g schneidet die " + AXN[i] + "-Achse", "Nein, g schneidet die " + AXN[i] + "-Achse nicht"];
  const s3 = step(`Schneidet g die ${AXN[i]}-Achse?`, [ynChoice(rng, o as [string, string], hit ? 0 : 1, { message: hit ? `Auf der ${AXN[i]}-Achse sind ${AXN[j]} und ${AXN[k]} zugleich 0: Das ist hier für denselben Wert von t der Fall.` : `Auf der ${AXN[i]}-Achse müssen ${AXN[j]} und ${AXN[k]} zugleich 0 sein: Für diesen Wert von t ist ${AXN[k]} nicht 0.`, next: `Prüfe, ob ${AXN[j]} und ${AXN[k]} für denselben Wert von t gleich 0 sind.`, row: 1, short: hit ? "Beide Koordinaten sind 0." : "Nur eine Koordinate ist 0." })], `Auf der ${AXN[i]}-Achse sind die beiden anderen Koordinaten zugleich 0.`, o[hit ? 0 : 1], [
    W("Beide Koordinaten", `Für t = ${fm(t0)} ist ${AXN[j]} = 0; ${AXN[k]} ist dort ${fm(vk)}.`, `${AXT[j]}=0,\\quad ${AXT[k]}=${tn(vk)}`),
    W("Fazit", hit ? `Beide Koordinaten sind 0: g schneidet die ${AXN[i]}-Achse.` : `${AXN[k]} ist nicht 0: g schneidet die ${AXN[i]}-Achse nicht.`, hit ? `${AXT[j]}=${AXT[k]}=0` : `${AXT[k]}\\neq 0`),
  ]);
  withFig(s3, lageFig(g, { axis: i, planes: [j], mark: { t: t0, label: "X" } }), hit ? `Für t = ${fm(t0)} durchstößt g die ${PLANE_NAME[j]}-Ebene (violett) im Punkt X – und X liegt auf der ${AXN[i]}-Achse (orange gestrichelt).` : `Für t = ${fm(t0)} durchstößt g die ${PLANE_NAME[j]}-Ebene (violett) im Punkt X – X liegt dort aber neben der ${AXN[i]}-Achse (orange gestrichelt).`);
  return { intro: [], steps: [s1, s2, s3], context: hit ? "lage3-ja" : "lage3-nein" };
}
reg("gerade-besondere-lage", beLv1, beLv2, beLv3);

// ===========================================================================
// 4. gerade-bewegung

const KMH = "\\frac{\\text{km}}{\\text{h}}";
const MS = "\\frac{\\text{m}}{\\text{s}}";
const WALKERS: { a: string; art: string; who: string; verb: string; vs: [number, number][]; startLo: number; startHi: number }[] = [
  { a: "Eine Wanderin", art: "die Wanderin", who: "sie", verb: "geht", vs: [[3, 4]], startLo: 0, startHi: 6 },
  { a: "Ein Radfahrer", art: "der Radfahrer", who: "er", verb: "fährt", vs: [[6, 8], [5, 12], [9, 12]], startLo: 0, startHi: 8 },
  { a: "Ein Boot", art: "das Boot", who: "es", verb: "fährt", vs: [[5, 12], [3, 4]], startLo: 0, startHi: 8 },
];
function bwLv1(rng: Rng): Draft | null {
  const c = pick(rng, WALKERS);
  const base = pick(rng, c.vs);
  const v = [coin(rng) ? base[0] : -base[0], coin(rng) ? base[1] : -base[1]];
  if (coin(rng)) v.reverse();
  const d = Math.hypot(v[0], v[1]);
  const S = [randInt(rng, c.startLo, c.startHi), randInt(rng, c.startLo, c.startHi)];
  const T = randInt(rng, 2, 6);
  let tau = randInt(rng, 2, 6);
  if (tau === T) tau = T === 6 ? 5 : T + 1;
  const Z = [S[0] + T * v[0], S[1] + T * v[1]];
  const Pt = [S[0] + tau * v[0], S[1] + tau * v[1]];
  const sTex = `\\begin{aligned}&S\\left(${tn(S[0])}\\,|\\,${tn(S[1])}\\right)\\text{ km}\\\\&\\vec{v}=\\begin{pmatrix}${tn(v[0])}\\\\${tn(v[1])}\\end{pmatrix}${KMH}\\end{aligned}`;
  const intro: Content[] = [{ t: "text", parts: [`${c.a} startet in S (Koordinaten in km) und ${c.verb} mit der Geschwindigkeit v (in km/h).`] }, mt(sTex)];
  const pos = (t: number) => `\\begin{pmatrix}${tn(S[0])}\\\\${tn(S[1])}\\end{pmatrix}\\text{ km}+${tn(t)}\\,\\text{h}\\cdot\\begin{pmatrix}${tn(v[0])}\\\\${tn(v[1])}\\end{pmatrix}${KMH}`;
  const s1 = step(`Wo ist ${c.art} nach ${tau} Stunden? Gib den Ortsvektor an (in km).`, [vecInput(Pt, { lead: `\\vec{x}\\left(${tn(tau)}\\,\\text{h}\\right)=`, trail: "\\text{ km}", wrongs: [{ v: [S[0] + tau, S[1] + tau], message: "Die Zeit multipliziert den ganzen Geschwindigkeitsvektor, sie wird nicht zu den Komponenten addiert." }, { v: [S[0] + tau * v[0], S[1] + v[1]], message: "Die Zeit gilt für beide Zeilen: Auch die zweite Komponente wird mit der Zeit multipliziert." }, { v: [tau * v[0], tau * v[1]], message: "Das ist nur der zurückgelegte Weg; der Startpunkt gehört dazu." }] })], "Ort = Start + Zeit · Geschwindigkeit.", `(${Pt.map(fm).join(" | ")}) km`, [
    W("Gleichung", "Ort gleich Startpunkt plus Zeit mal Geschwindigkeit.", `\\vec{x}\\left(${tn(tau)}\\,\\text{h}\\right)=${pos(tau)}`),
    W("Rechnen", "Zeilenweise, Einheiten mitführen.", `=\\begin{pmatrix}${tn(S[0])}+${tn(tau)}\\cdot ${tp(v[0])}\\\\${tn(S[1])}+${tn(tau)}\\cdot ${tp(v[1])}\\end{pmatrix}\\text{ km}=\\begin{pmatrix}${tn(Pt[0])}\\\\${tn(Pt[1])}\\end{pmatrix}\\text{ km}`),
  ]);
  const wrongT = [cl((Z[0] - S[0]) / v[1] || 0), cl(Z[0] / v[0])].filter((x) => Number.isFinite(x) && x !== T && x > 0);
  const f2 = mx().t("t=").num(T, wrongT.slice(0, 2).map((w, i) => pm(w, i === 0 ? "Setze die richtigen Komponenten zusammen: Die Zeile gehört zu derselben Koordinate." : "Der Startpunkt gehört zur Rechnung: Ziehe ihn zuerst ab.", "Die Gleichung heißt Start plus Zeit mal Geschwindigkeit gleich Ziel.", "Stelle die erste Zeile nach der Zeit um.", 0, undefined, "bew.zeile")), { unit: "h", width: 3 }).done();
  const s2 = step(`Nach wie vielen Stunden ist ${c.who} bei Z(${fm(Z[0])} | ${fm(Z[1])})?`, [mt(`${texPt("Z", Z)}\\text{ km}`), f2], "Nutze eine Zeile: Start plus Zeit mal Geschwindigkeit gleich Ziel, dann nach der Zeit auflösen.", `${T} h`, [
    W("Erste Zeile", "Nur die erste Koordinate betrachten.", `${tn(S[0])}\\,\\text{km}+t\\cdot ${tp(v[0])}\\,${KMH}=${tn(Z[0])}\\,\\text{km}`),
    W("Nach t auflösen", "Weg durch Geschwindigkeit.", `t=\\frac{${tn(Z[0])}\\,\\text{km}-${tp(S[0])}\\,\\text{km}}{${tp(v[0])}\\,${KMH}}=${tn(T)}\\,\\text{h}`),
  ]);
  const f3 = mx().t(`\\left|\\vec{v}\\right|=`).num(d, [pm(cl(Math.abs(v[0]) + Math.abs(v[1])), "Der Betrag ist die Wurzel aus der Quadratsumme, nicht die Summe der Komponenten.", "Die Geschwindigkeit ist die Länge des Vektors.", "Wende den Satz des Pythagoras an.", 0, undefined, "bew.summe"), pm(cl(v[0] ** 2 + v[1] ** 2), "Die Wurzel fehlt noch.", "Quadratsumme ist das Quadrat der Länge.", "Ziehe die Wurzel.", 0, undefined, "bew.wurzel")], { unit: "km/h", width: 3 }).done();
  const s3 = step("Welche Geschwindigkeit hat die Bewegung (Betrag von v)?", [f3], "Der Betrag ist die Länge des Geschwindigkeitsvektors.", `${fm(d)} km/h`, [
    W("Betrag", "Satz des Pythagoras.", `\\left|\\vec{v}\\right|=\\sqrt{\\left(${tn(v[0])}\\,${KMH}\\right)^{2}+\\left(${tn(v[1])}\\,${KMH}\\right)^{2}}`),
    W("Ausrechnen", "Quadratsumme und Wurzel.", `=\\sqrt{${tn(v[0] ** 2)}\\,\\frac{\\text{km}^{2}}{\\text{h}^{2}}+${tn(v[1] ** 2)}\\,\\frac{\\text{km}^{2}}{\\text{h}^{2}}}=${tn(d)}\\,${KMH}`),
  ]);
  return { intro, steps: [s1, s2, s3], context: "bew1" };
}

interface Flyer { a: string; art: string; verb: string; ds: number[]; Ts: number[]; xr: [number, number]; zr: [number, number]; }
const FLYERS: Flyer[] = [
  { a: "Eine Drohne", art: "die Drohne", verb: "fliegt", ds: [3, 7, 9, 11, 13], Ts: [2, 3, 4, 5, 6, 8, 10], xr: [0, 100], zr: [10, 60] },
  { a: "Eine Gondel", art: "die Gondel", verb: "fährt", ds: [3, 6, 7, 9], Ts: [20, 30, 40, 50, 60], xr: [100, 400], zr: [50, 250] },
];
function bwLv2(rng: Rng): Draft | null {
  const f = pick(rng, FLYERS);
  const d = pick(rng, f.ds);
  const v = quadVec(rng, { dMin: d, dMax: d, noZero: true });
  if (intNorm(v) !== d) return null;
  const sc = f.a === "Eine Gondel" ? 10 : 1;
  const S: V3 = [randInt(rng, f.xr[0] / sc, f.xr[1] / sc) * sc, randInt(rng, f.xr[0] / sc, f.xr[1] / sc) * sc, randInt(rng, f.zr[0] / sc, f.zr[1] / sc) * sc];
  const tau = pick(rng, f.Ts);
  let T = pick(rng, f.Ts);
  if (T === tau) T = f.Ts.find((x) => x !== tau) as number;
  const Pt = addV(S, mulV(v, tau));
  const H = cl(S[2] + T * v[2]);
  if (H < 5 || Pt.some((x) => x < 0 || x > 1000) || H > 600 || v[2] === 0) return null;
  const kmh = cl(d * 3.6);
  const intro: Content[] = [{ t: "text", parts: [`${f.a} ${f.verb} geradlinig. Sie startet bei S (Koordinaten in m) mit der Geschwindigkeit v (in m/s); x₃ ist die Höhe.`] }, mt(`\\begin{aligned}&S\\left(${tn(S[0])}\\,|\\,${tn(S[1])}\\,|\\,${tn(S[2])}\\right)\\text{ m}\\\\&\\vec{v}=${texVec(v)}${MS}\\end{aligned}`)];
  const s1 = step(`Wo ist ${f.art} nach ${tau} Sekunden? Gib den Punkt an (in m).`, [ptInput(Pt, { name: "P", unit: "m", wrongs: [{ v: [S[0] + tau, S[1] + tau, S[2] + tau], message: "Die Zeit multipliziert den ganzen Geschwindigkeitsvektor." }, { v: mulV(v, tau), message: "Das ist nur der zurückgelegte Weg; der Startpunkt gehört dazu." }, { v: addV(S, v), message: "Das ist der Ort nach einer Sekunde; hier wird mit der gegebenen Zeit multipliziert." }] })], "Ort = Start + Zeit · Geschwindigkeit.", `P(${Pt.map(fm).join(" | ")}) m`, [
    W("Gleichung", "Ort gleich Startpunkt plus Zeit mal Geschwindigkeit.", `\\vec{x}\\left(${tn(tau)}\\,\\text{s}\\right)=${texVec(S, { unit: "m" })}+${tn(tau)}\\,\\text{s}\\cdot ${texVec(v)}${MS}`),
    W("Rechnen", "Zeilenweise, Einheiten mitführen.", `=${texCol([0, 1, 2].map((i) => `${tn(S[i])}+${tn(tau)}\\cdot ${tp(v[i])}`))}\\,\\text{m}=${texVec(Pt, { unit: "m" })}`),
  ]);
  const s2 = step(`Wann erreicht sie die Höhe ${fm(H)} m?`, [{ t: "text", parts: ["t = ", N(T, [pm(cl(H - S[2]), "Der Höhenunterschied ist ein Weg: Teile ihn durch die Geschwindigkeit in Höhenrichtung.", "t ist eine Zeit.", "Teile durch die dritte Komponente von v.", 0, undefined, "bew.nicht-geteilt"), pm(cl(H / v[2]), "Der Startpunkt gehört zur Rechnung: Subtrahiere zuerst seine Höhe.", "Die Höhe ist Start plus Zeit mal Geschwindigkeit.", "Stelle die dritte Zeile nach t um.", 0, undefined, "bew.start")].filter((m) => Math.abs(m.value - T) > 1e-9), { unit: "s", width: 3 })] }], "Nur die dritte Zeile (Höhe) ist wichtig: Start plus Zeit mal Geschwindigkeit gleich Höhe.", `${T} s`, [
    W("Dritte Zeile", "Höhe als Funktion der Zeit.", `${tn(S[2])}\\,\\text{m}+t\\cdot ${tp(v[2])}\\,${MS}=${tn(H)}\\,\\text{m}`),
    W("Nach t auflösen", "Höhenunterschied durch Geschwindigkeit.", `t=\\frac{${tn(H)}\\,\\text{m}-${tp(S[2])}\\,\\text{m}}{${tp(v[2])}\\,${MS}}=${tn(T)}\\,\\text{s}`),
  ]);
  const s3 = step("Bestimme die Geschwindigkeit (Betrag von v) in m/s.", [{ t: "text", parts: ["|v| = ", N(d, [pm(cl(v.reduce((a, x) => a + Math.abs(x), 0)), "Der Betrag ist die Wurzel aus der Quadratsumme, nicht die Summe der Beträge.", "Die Geschwindigkeit ist die Länge des Vektors.", "Wende den Satz des Pythagoras im Raum an.", 0, undefined, "bew.summe"), pm(n2Round(v), "Die Wurzel fehlt noch.", "Die Quadratsumme ist das Quadrat der Länge.", "Ziehe die Wurzel.", 0, undefined, "bew.wurzel")], { unit: "m/s", width: 3 })] }], "Der Betrag ist die Länge des Geschwindigkeitsvektors.", `${d} m/s`, [
    W("Betrag", "Satz des Pythagoras im Raum.", `\\left|\\vec{v}\\right|=\\sqrt{\\left(${tn(v[0])}\\,${MS}\\right)^{2}+\\left(${tn(v[1])}\\,${MS}\\right)^{2}+\\left(${tn(v[2])}\\,${MS}\\right)^{2}}`),
    W("Ausrechnen", "Quadratsumme und Wurzel.", `=\\sqrt{${tn(d * d)}\\,\\frac{\\text{m}^{2}}{\\text{s}^{2}}}=${tn(d)}\\,${MS}`),
  ]);
  const s4 = step("Gib die Geschwindigkeit in km/h an.", [{ t: "text", parts: [`${fm(d)} m/s = `, N(kmh, [pm(cl(d * 60), "Für km/h gilt: 1 m/s sind 3,6 km/h – mit 60 rechnest du in m/min.", "Sekunden und Stunden unterscheiden sich um den Faktor 3600.", "Multipliziere mit 3,6.", 0, undefined, "bew.umrechnung"), pm(cl(d / 3.6, 1), "Von m/s nach km/h wird mit 3,6 multipliziert, nicht geteilt.", "Eine Stunde hat mehr Sekunden als ein Kilometer Meter.", "Multipliziere mit 3,6.", 0, undefined, "bew.geteilt"), pm(d, "Die Einheit ändert sich: Rechne um.", "1 m/s ist nicht dasselbe wie 1 km/h.", "Multipliziere mit 3,6.", 0, undefined, "bew.einheit")], { unit: "km/h", width: 5 })] }], "1 m/s entspricht 3,6 km/h.", `${fm(kmh)} km/h`, [
    W("Umrechnen", "1 m/s = 3,6 km/h.", `${tn(d)}\\,${MS}=${tn(d)}\\cdot 3{,}6\\,${KMH}`),
    W("Ergebnis", "Mit 3,6 multipliziert.", `=${tn(kmh)}\\,${KMH}`),
  ]);
  // Skizze: Start S mit Höhe, Richtung von v (nur Richtung, nicht die Strecke bis P); im Lösungsweg zusätzlich P
  const vDir = mulV(v, Math.max(...S.map(Math.abs)) / 4 / d);
  const figT = flightTidy([{ at: S, label: "S" }], [{ from: S, to: addV(S, vDir), arrow: true, label: "$\\vec{v}$" }]);
  const figP = flightTidy([{ at: S, label: "S" }, { at: Pt, label: "P", hot: true }], [{ from: S, to: Pt, arrow: true }]);
  if (figP) s1.worked = [...(s1.worked ?? []), Wfig("Skizze", `In ${tau} s legt ${f.art} die Strecke ${tau} · v zurück: von S nach P.`, figP)];
  if (figT) intro.push(unkeyed(figT));
  return { intro, steps: [s1, s2, s3, s4], context: f.a === "Eine Drohne" ? "bew2-drohne" : "bew2-gondel" };
}
const n2Round = (v: readonly number[]) => cl(v.reduce((a, x) => a + x * x, 0));

function bwLv3(rng: Rng): Draft | null {
  const d = pick(rng, [3, 7, 9, 11, 13]);
  const v0 = quadVec(rng, { dMin: d, dMax: d, noZero: true });
  if (intNorm(v0) !== d) return null;
  const v: V3 = [v0[0], v0[1], -Math.abs(v0[2])];
  const Tl = pick(rng, [5, 6, 8, 10, 12, 15, 20, 25, 30]);
  const h0 = -v[2] * Tl;
  if (h0 < 20 || h0 > 120) return null;
  const p0: V3 = [randInt(rng, 6, 30) * 5, randInt(rng, 6, 30) * 5, h0];
  const t1 = pick(rng, [1, 2]);
  const dt = pick(rng, [2, 3, 4]);
  const t2 = t1 + dt;
  const P1 = addV(p0, mulV(v, t1)), P2 = addV(p0, mulV(v, t2));
  const L = addV(p0, mulV(v, Tl));
  if (L.some((x) => x < 0) || P2[2] < 0) return null;
  const intro: Content[] = [{ t: "text", parts: [`Eine Drohne fliegt geradlinig im Sinkflug mit gleichbleibender Geschwindigkeit. Nach ${t1} s ist sie bei P₁, nach ${t2} s bei P₂ (Koordinaten in m, x₃ ist die Höhe).`] }, mt(`\\begin{aligned}${texPtU("P_{1}", P1)}\\\\${texPtU("P_{2}", P2)}\\end{aligned}`)];
  const s1 = step("Berechne die Geschwindigkeit v (in m/s).", [vecInput(v, { lead: `\\vec{v}=\\frac{1}{${dt}\\,\\text{s}}\\cdot\\left(\\vec{p}_{2}-\\vec{p}_{1}\\right)=`, trail: MS, wrongs: [{ v: subV(P2, P1), message: "Das ist die Verschiebung in dieser Zeit; die Geschwindigkeit ist Verschiebung geteilt durch die Zeitspanne." }, { v: P1, message: "Das ist die Position, nicht die Geschwindigkeit." }] })], "Geschwindigkeit = Verschiebung durch Zeitspanne.", `(${v.map(fm).join(" | ")}) m/s`, [
    W("Verschiebung", "Differenz der beiden Positionen.", `\\vec{p}_{2}-\\vec{p}_{1}=${texVec(P2, { unit: "m" })}-${texVec(P1, { unit: "m" })}=${texVec(subV(P2, P1), { unit: "m" })}`),
    W("Geteilt durch die Zeitspanne", `Zeitspanne ${dt} s.`, `\\vec{v}=\\frac{1}{${dt}\\,\\text{s}}\\cdot ${texVec(subV(P2, P1), { unit: "m" })}=${texVec(v)}${MS}`),
  ]);
  const s2 = step("Wo war die Drohne zum Zeitpunkt t = 0 (in m)?", [vecInput(p0, { lead: `\\vec{x}\\left(0\\,\\text{s}\\right)=`, trail: "\\text{ m}", wrongs: [{ v: P1, message: `Das ist die Position nach ${t1} s; gesucht ist die Position bei t = 0.` }, { v: addV(P1, mulV(v, t1)), message: "Die Drohne ist bei t = 0 noch nicht so weit: Gehe in der Zeit zurück." }] })], "Gehe von P₁ um die Zeit t₁ zurück: Subtrahiere t₁ mal v.", `(${p0.map(fm).join(" | ")}) m`, [
    W("Zurückrechnen", `Von P₁ um ${t1} s zurück.`, `\\vec{x}(0)=\\vec{p}_{1}-${tn(t1)}\\,\\text{s}\\cdot\\vec{v}=${texVec(P1, { unit: "m" })}-${tn(t1)}\\,\\text{s}\\cdot ${texVec(v)}${MS}`),
    W("Ergebnis", "Zeilenweise.", `=${texCol([0, 1, 2].map((i) => `${tn(P1[i])}-${tn(t1)}\\cdot ${tp(v[i])}`))}\\,\\text{m}=${texVec(p0, { unit: "m" })}`),
  ]);
  const s3 = step("Nach wie vielen Sekunden (ab t = 0) setzt die Drohne auf (x₃ = 0)?", [{ t: "text", parts: ["t = ", N(Tl, [pm(h0, "Die Höhe in Metern ist noch keine Zeit: Teile durch die Sinkgeschwindigkeit.", "Die Höhe ist ein Weg, t eine Zeit.", "Teile durch den Betrag der dritten Komponente von v.", 0, undefined, "bew.nicht-geteilt")], { unit: "s", width: 3 })] }], "Setze die dritte Zeile gleich 0.", `${Tl} s`, [
    W("Dritte Zeile", "Höhe gleich 0 setzen.", `${tn(h0)}\\,\\text{m}+t\\cdot ${tp(v[2])}\\,${MS}=0\\,\\text{m}`),
    W("Nach t auflösen", "Höhe durch Sinkgeschwindigkeit.", `t=\\frac{${tn(h0)}\\,\\text{m}}{${tn(-v[2])}\\,${MS}}=${tn(Tl)}\\,\\text{s}`),
  ]);
  const s4 = step("Wo setzt die Drohne auf? Gib den Aufsetzpunkt an (in m).", [ptInput(L, { name: "S", unit: "m", wrongs: [{ v: p0, message: "Das ist der Startpunkt der Beobachtung; die Drohne ist inzwischen weitergeflogen." }, { v: addV(p0, mulV(v, -Tl)), message: "Prüfe das Vorzeichen von t: Die Drohne fliegt in Richtung von v." }] })], "Setze die Zeit aus dem letzten Schritt in die Gleichung ein.", `S(${L.map(fm).join(" | ")}) m`, [
    W("Einsetzen", "Zeit einsetzen.", `\\vec{x}\\left(${tn(Tl)}\\,\\text{s}\\right)=${texVec(p0, { unit: "m" })}+${tn(Tl)}\\,\\text{s}\\cdot ${texVec(v)}${MS}`),
    W("Ergebnis", "Zeilenweise.", `=${texCol([0, 1, 2].map((i) => `${tn(p0[i])}+${tn(Tl)}\\cdot ${tp(v[i])}`))}\\,\\text{m}=${texVec(L, { unit: "m" })}`),
  ]);
  // Skizze: P₁ und P₂ mit Höhen, Flugbahn dazwischen; Startpunkt (t = 0) und Aufsetzpunkt erst im Lösungsweg
  const figT = flightTidy([{ at: P1, label: "P₁" }, { at: P2, label: "P₂" }], [{ from: P1, to: P2, arrow: true }]);
  const figS = flightTidy([{ at: p0, label: "X₀", hot: true }, { at: P1, label: "P₁" }, { at: P2, label: "P₂" }, { at: L, label: "S", hot: true }], [{ from: p0, to: P1 }, { from: P1, to: P2 }, { from: P2, to: L }]);
  if (figS) s4.worked = [...(s4.worked ?? []), Wfig("Skizze", "Die ganze Flugbahn: X₀ ist die Position bei t = 0, dann P₁ und P₂, bis die Drohne in S auf dem Boden aufsetzt.", figS)];
  if (figT) intro.push(unkeyed(figT), keyless({ t: "text", parts: ["Skizze, nicht maßstäblich (Höhen überhöht)."] }));
  return { intro, steps: [s1, s2, s3, s4], context: "bew3" };
}
const texPtU = (name: string, p: readonly number[]) => `${name}\\left(${p.map((x) => tn(x)).join("\\,|\\,")}\\right)\\text{ m}`;
reg("gerade-bewegung", bwLv1, bwLv2, bwLv3);
