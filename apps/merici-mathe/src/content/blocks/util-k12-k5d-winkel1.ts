// Jahrgang 12/13 · Kapitel 5.9 (Teil 1, Datei k12-k5d): vwinkel-berechnen, vwinkel-sonderfaelle, vwinkel-dreieck, vwinkel-geraden-schnitt, vwinkel-fehlersuche.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.9. Taschenrechner im Gradmaß; Rundung steht in der Anweisung; Winkel liegen ≥ 0,03° von der Rundungsgrenze.

import type { BlockDef, Content, Rng } from "../types";
import {N, NICE_COS, addV, choiceOf, cl, coin, crossV, degRound, dotV, fm, intNorm, isCollinear, isZeroV, n2V, permSign, pick, pm, ptLines, quadVec, randInt, randV, shuffle, step, subV, subTxt, tn, tp, texAB, texCol, texVec, vecInput, type V3, type Wrong, angleDeg, normV, mulV, singleFixed} from "./util-k12-k5";
import { mergeSteps } from "./util-k12-k5c";
import { keyless } from "@schule/luecken/src/content/helpers";
import { angleView, r3dTidy } from "./util-k12-k5r3d";
import { Wfig, figBadness, unkeyed } from "./util-k12-k5s";
import {abWrongs, angInfo, angParts, colTxt, degGap, dotChain, dotMistakes, dotTxt, goodDeg, hr, mt, mx, NM2, ptxt, reduceFrac, regTo, sqSumTex, type AngParts, type Draft, V, W} from "./util-k12-k5d";
import { G, R, fixRowStep, rowsContent, rowsTex as numRowsTex, type RG, type RRow } from "./util-k12-fehlerab";

export const winkel1Blocks: BlockDef[] = [];
const reg = regTo(winkel1Blocks);
const nz = (rng: Rng, lo: number, hi: number): number => { for (;;) { const v = randInt(rng, lo, hi); if (v !== 0) return v; } };
const TR = " Runde auf Zehntel.";
const GRAD = (x: number) => `${fm(x)}°`;
/** Name ohne Vektorpfeil für Hinweistexte; varmark setzt den Buchstaben als Formel */
const bare = (tex: string) => tex.replace(/^\\vec\{([^{}]+)\}$/, "$1");

/** Schritt: Skalarprodukt (links · rechts) */
function dotStep(a: V3, b: V3, left: string, right: string, parts: AngParts, o: { unit?: string; text?: string } = {}) {
  return hr(step(o.text ?? "Berechne das Skalarprodukt.", [mx().t(`${left}\\cdot ${right}=`).num(parts.info.dot, dotMistakes(a, b), { width: 3, ...(o.unit ? { unit: o.unit } : {}) }).done()], `Multipliziere die x₁-Komponenten von ${bare(left)} und ${bare(right)}, dann die beiden anderen. Achte auf die Vorzeichen.`, String(parts.info.dot), [parts.dot]), `Die Produkte stehen so untereinander: ${dotTxt(a, b)}. Multipliziere sie jetzt aus.`);
}
/** Schritt: Produkt der Beträge, wenn beide ganzzahlig sind */
function prodStep(left: string, right: string, parts: AngParts, o: { unit?: string } = {}) {
  const { na, nb } = parts.info;
  const da = Math.round(Math.sqrt(na)), db = Math.round(Math.sqrt(nb));
  const ans = da * db;
  const ms = [pm(da + db, "Die Beträge werden multipliziert, nicht addiert.", "Im Nenner von cos(α) steht das Produkt |a| · |b|.", "Multipliziere die beiden Beträge.", 0, undefined, "winkel.betrag-summe"), pm(na * nb, "Das ist das Produkt der Quadrate; im Nenner stehen die Beträge selbst.", "Der Betrag ist die Wurzel aus der Quadratsumme.", "Ziehe aus beiden Quadratsummen die Wurzel.", 0, undefined, "winkel.betrag-quadrat")].filter((m) => m.value !== ans);
  return hr(step("Berechne das Produkt der beiden Beträge.", [mx().t(`\\left|${left}\\right|\\cdot\\left|${right}\\right|=`).num(ans, ms, { width: 3, ...(o.unit ? { unit: o.unit } : {}) }).done()], `Quadriere alle drei Komponenten von ${bare(left)} und ${bare(right)}, addiere und ziehe die Wurzel.`, String(ans), [...parts.norms, parts.prod]), `Ziehe zuerst die Wurzel für ${bare(left)}, dann für ${bare(right)}. Multipliziere die beiden Längen zum Schluss.`);
}
/** Schritt: Produkt der Beträge als Wurzel, Radikand eintragen */
function prodRadStep(left: string, right: string, parts: AngParts) {
  const { na, nb } = parts.info;
  const N2 = na * nb;
  const ms = [pm(na + nb, "Die Radikanden werden multipliziert, nicht addiert.", "√x · √y = √(x · y).", "Multipliziere die beiden Quadratsummen.", 0, undefined, "winkel.radikand-summe")].filter((m) => m.value !== N2);
  return hr(step("Berechne das Produkt der beiden Beträge als eine Wurzel: Trage den Radikanden ein.", [mx().t(`\\left|${left}\\right|\\cdot\\left|${right}\\right|=\\sqrt{`).num(N2, ms, { width: 4 }).t("}").done()], `Quadriere die drei Komponenten von ${bare(left)} und ${bare(right)} und addiere sie; was steht dann unter der Wurzel?`, `√${N2}`, [...parts.norms, parts.prod]), `Unter der Wurzel steht das Produkt der beiden Quadratsummen. Rechne zuerst dieses Produkt aus.`);
}
/** Schritt: cos α als Bruch (Zähler/Nenner, gekürzt oder nicht) */
function cosFracStep(parts: AngParts, o: { greek?: string } = {}) {
  const g = o.greek ?? "\\alpha";
  const { dot } = parts.info;
  const den = Math.round(Math.sqrt(parts.info.na)) * Math.round(Math.sqrt(parts.info.nb));
  const [n, d] = reduceFrac(dot, den);
  const f = mx().t(`\\cos(${g})=\\frac{`).num(n, [], { width: 3 }).t("}{").num(d, [], { width: 3 }).t("}").done();
  f.groups = [{ kind: "frac", num: 0, den: 1, value: [n, d], reduce: "remark" }];
  return hr(step("Gib cos(α) als Bruch an.", [f], `Teile das Skalarprodukt aus Schritt 1 durch das Produkt der Beträge aus Schritt 2.`, `cos(α) = ${n}/${d}`, [parts.cos]), `Prüfe, ob Zähler und Nenner einen gemeinsamen Faktor haben. Kürzen ändert den Wert des Bruchs nicht.`);
}
/** Schritt: Winkel mit Taschenrechner */
function angleStep(parts: AngParts, o: { greek?: string; text?: string; unit?: string; slack?: boolean } = {}) {
  const g = o.greek ?? "\\alpha";
  const { deg, cos } = parts.info;
  return hr(step(o.text ?? `Berechne den Winkel. ${TR}`, [mx().t(`${g}=`).gap(degGap(deg, cos, { row: 0, slack: o.slack ? 1 : 0 })).done()], `Nimm cos⁻¹ vom Bruch aus Schritt 3. Der Rechner muss auf DEG stehen.`, GRAD(parts.rounded), [parts.ang]), `Wandle den Bruch zuerst in eine Dezimalzahl um. Dann drückst du cos⁻¹ (DEG) und rundest auf Zehntel.`);
}

// ===========================================================================
// 1. vwinkel-berechnen

function berLv1(rng: Rng): Draft | null {
  const a = quadVec(rng, { dMax: 9, dMin: 3 }), b = quadVec(rng, { dMax: 9, dMin: 3 });
  const info = angInfo(a, b);
  if (info.dot <= 0 || !goodDeg(info.deg, 0.03) || isCollinear(a, b)) return null;
  const da = intNorm(a)!, db = intNorm(b)!;
  if (da * db > 60) return null;
  const [na, nb] = pick(rng, NM2);
  const parts = angParts(na, nb, a, b);
  const steps = [dotStep(a, b, V(na), V(nb), parts), prodStep(V(na), V(nb), parts), cosFracStep(parts), angleStep(parts)];
  return { intro: [{ t: "text", parts: [`Berechne den Winkel zwischen den Vektoren ${na} und ${nb}.`] }, mt(`${V(na)}=${texVec(a)},\\quad ${V(nb)}=${texVec(b)}`)], steps, context: "wber1" };
}
function berLv2(rng: Rng): Draft | null {
  const a = randV(rng, -4, 4, { maxZeros: 1 }), b = randV(rng, -4, 4, { maxZeros: 1 });
  if (isZeroV(a) || isZeroV(b) || isCollinear(a, b)) return null;
  const info = angInfo(a, b);
  const sq = (n: number) => Math.round(Math.sqrt(n)) ** 2 === n;
  if (sq(info.na) || sq(info.nb) || info.dot === 0 || !goodDeg(info.deg, 0.03)) return null;
  const wantNeg = rng() < 0.6;
  if (wantNeg !== info.dot < 0) return null;
  const [na, nb] = pick(rng, NM2);
  const parts = angParts(na, nb, a, b);
  const N2 = info.na * info.nb;
  const sAng = step(`Berechne den Winkel zwischen ${na} und ${nb}. ${TR}`, [mx().t("\\alpha=").gap(degGap(info.deg, info.cos, { row: 0 })).done()], `Vergleiche das Vorzeichen aus Schritt 1. Wird der Winkel spitz oder stumpf?`, GRAD(parts.rounded), [parts.cos, parts.ang]);
  sAng.hintRetry = `Der Bruch aus Schritt 1 und 2 ist cos(α). Wandle ihn in eine Dezimalzahl um, dann cos⁻¹ (DEG).`;
  // Fehlwert: Wurzel im Nenner vergessen
  const wrongCos = info.dot / N2;
  if (Math.abs(wrongCos) <= 1) {
    const wd = (Math.acos(wrongCos) * 180) / Math.PI;
    const g = (sAng.content[0] as { slots?: { mistakes?: unknown[] }[] }).slots![0];
    if (Math.abs(wd - info.deg) > 0.2) (g.mistakes ??= []).push(pm(wd, "Im Nenner steht das Produkt der beiden Beträge als Wurzel; du hast den Radikanden ohne Wurzel benutzt.", "|a| · |b| = √(Quadratsumme von a · Quadratsumme von b).", "Ziehe die Wurzel aus dem Produkt der beiden Quadratsummen.", 1, undefined, "winkel.wurzel-fehlt"));
  }
  const steps = [dotStep(a, b, V(na), V(nb), parts), prodRadStep(V(na), V(nb), parts), sAng];
  return { intro: [{ t: "text", parts: [`Berechne den Winkel zwischen den Vektoren ${na} und ${nb}.`] }, mt(`${V(na)}=${texVec(a)},\\quad ${V(nb)}=${texVec(b)}`)], steps, context: info.dot < 0 ? "wber2-stumpf" : "wber2-spitz" };
}

const KRAFT_K = [10, 20, 25];
function berLv3(rng: Rng): Draft | null {
  if (coin(rng)) {
    // Winkel zwischen ±a und ±b
    const a = randV(rng, -4, 4, { maxZeros: 1 }), b = randV(rng, -4, 4, { maxZeros: 1 });
    if (isZeroV(a) || isZeroV(b) || isCollinear(a, b)) return null;
    const info = angInfo(a, b);
    const sq = (n: number) => Math.round(Math.sqrt(n)) ** 2 === n;
    if (sq(info.na) || sq(info.nb) || info.dot === 0 || !goodDeg(info.deg, 0.03) || !goodDeg(180 - info.deg, 0.03)) return null;
    const sA = coin(rng) ? 1 : -1, sB = sA === 1 ? -1 : (coin(rng) ? 1 : -1);
    const flip = sA * sB === -1;
    const target = flip ? 180 - info.deg : info.deg;
    const [na, nb] = pick(rng, NM2);
    const lbl = (s: number, n: string) => `${s < 0 ? "−" : ""}${n}`;
    const parts = angParts(na, nb, a, b);
    const sAng = step(`Berechne den Winkel α zwischen ${na} und ${nb}. ${TR}`, [mx().t("\\alpha=").gap(degGap(info.deg, info.cos, { row: 0 })).done()], `Teile das Skalarprodukt durch das Produkt der Beträge; cos(α) liegt zwischen −1 und 1.`, GRAD(parts.rounded), [parts.dot, parts.cos, parts.ang]);
    sAng.hintRetry = `Berechne zuerst das Skalarprodukt. Sein Vorzeichen entscheidet, ob α spitz oder stumpf wird.`;
    const OPT_G = { same: "α (der Winkel bleibt gleich)", supp: "180° − α (Ergänzung zu 180°)", half: "90° − α (Ergänzung zu 90°)" };
    const right = flip ? OPT_G.supp : OPT_G.same;
    const msgs: Record<string, string> = { [OPT_G.same]: "Mit genau einem Gegenvektor ändert sich der Winkel: Er wird zu 180° − α.", [OPT_G.supp]: "Bei zwei Gegenvektoren (oder keinem) bleibt der Winkel gleich.", [OPT_G.half]: "Ein Gegenvektor ergänzt den Winkel zu 180°, nicht zu 90°." };
    const s2 = step(`Wie groß ist der Winkel zwischen ${lbl(sA, na)} und ${lbl(sB, nb)}?`, [choiceOf(rng, right, Object.values(OPT_G).filter((x) => x !== right).map((t) => ({ text: t, message: msgs[t], next: "Wie ändern sich Richtung und Winkel, wenn ein Vektor umgedreht wird?", short: "Genau ein Gegenvektor ergibt 180° − α." })))], "Dreht man genau einen der beiden Vektoren um, wird aus α der Ergänzungswinkel.", right, [W("Gegenvektoren", flip ? "Ein Vektor zeigt in die Gegenrichtung: Der Winkel wird zu 180° − α." : "Beide Vektoren (oder keiner) zeigen in die Gegenrichtung: Der Winkel bleibt α.", flip ? `\\sphericalangle\\left(${lbl(sA, V(na))},${lbl(sB, V(nb))}\\right)=180^{\\circ}-\\alpha` : `\\sphericalangle\\left(${lbl(sA, V(na))},${lbl(sB, V(nb))}\\right)=\\alpha`)]);
    s2.hintRetry = `Vergleiche die Vorzeichen der beiden Vektoren. Genau ein Gegenvektor dreht den Winkel um.`;
    const t3 = degRound(target, 1);
    const s3 = step(`Berechne diesen Winkel. ${TR}`, [mx().t("\\beta=").num(target, [pm(info.deg, "Das ist der Winkel zwischen den ursprünglichen Vektoren.", "Mit genau einem Gegenvektor ändert sich der Winkel.", "Rechne 180° − α.", 0, undefined, "winkel.ergaenzung-fehlt"), pm(180 - info.deg, "Das ist der Winkel zwischen den Vektoren, nicht der gefragte.", "Prüfe, wie viele Vektoren umgedreht wurden.", "Prüfe die Vorzeichen vor den Vektoren.", 0, undefined, "winkel.ergaenzung-zuviel")].filter((m) => Math.abs(m.value - target) > 0.2), { round: 1, width: 5, unit: "°" }).done()], `Ist genau ein Vektor umgedreht, rechne 180° − α. Wie viele sind umgedreht?`, GRAD(t3), [W("Winkel", flip ? "Ergänzung zu 180°." : "Der Winkel bleibt.", flip ? `\\beta=180^{\\circ}-${tn(parts.rounded)}^{\\circ}=${tn(t3)}^{\\circ}` : `\\beta=${tn(t3)}^{\\circ}`)]);
    s3.hintRetry = `Ziehe den Winkel aus Schritt 2 von 180° ab: 180° − α. Der Winkel wird dadurch zum Nebenwinkel.`;
    return { intro: [{ t: "text", parts: [`Die Vektoren ${na} und ${nb} schließen den Winkel α ein.`] }, mt(`${V(na)}=${texVec(a)},\\quad ${V(nb)}=${texVec(b)}`)], steps: [sAng, s2, s3], context: flip ? "wber3-gegen" : "wber3-gleich" };
  }
  // Kräfte
  const qa = quadVec(rng, { dMax: 9, dMin: 3 }), qb = quadVec(rng, { dMax: 9, dMin: 3 });
  const ka = pick(rng, KRAFT_K), kb = pick(rng, KRAFT_K);
  const F1 = mulV(qa, ka), F2 = mulV(qb, kb);
  const info = angInfo(F1, F2);
  if (info.dot === 0 || isCollinear(F1, F2) || !goodDeg(info.deg, 0.03)) return null;
  if (rng() < 0.55 !== info.dot < 0) return null;
  const parts = angParts("F1", "F2", F1, F2, { unit: "N", leftTex: "\\vec{F}_{1}", rightTex: "\\vec{F}_{2}" });
  const d1 = Math.round(Math.sqrt(info.na)), d2 = Math.round(Math.sqrt(info.nb));
  const left = "\\vec{F}_{1}", right = "\\vec{F}_{2}";
  const s1 = step("Berechne das Skalarprodukt der beiden Kräfte.", [mx().t(`${left}\\cdot ${right}=`).num(info.dot, dotMistakes(F1, F2), { width: 5, unit: "N²" }).done()], `Multipliziere die x₁-Komponenten von F₁ und F₂, dann die beiden anderen; Einheit N².`, `${info.dot} N²`, [parts.dot]);
  s1.hintRetry = `Beginne mit ${ptxt(F1[0])} · ${ptxt(F2[0])}; die Einheit ist N².`;
  const s2 = step("Berechne das Produkt der Beträge der beiden Kräfte.", [mx().t(`\\left|${left}\\right|\\cdot\\left|${right}\\right|=`).num(d1 * d2, [pm(d1 + d2, "Die Beträge werden multipliziert, nicht addiert.", "Im Nenner von cos(α) steht das Produkt |F₁| · |F₂|.", "Multipliziere die beiden Beträge.", 0, undefined, "winkel.betrag-summe")], { width: 5, unit: "N²" }).done()], `Ziehe die Wurzel aus den Quadratsummen der x₁-, x₂- und x₃-Komponenten beider Kräfte und multipliziere.`, `${d1 * d2} N²`, [...parts.norms, parts.prod]);
  s2.hintRetry = `Ziehe zuerst die Wurzel aus der Quadratsumme von F₁; das ist der Betrag von F₁. Dann die Wurzel für F₂.`;
  const [n, d] = reduceFrac(info.dot, d1 * d2);
  const f = mx().t("\\cos(\\alpha)=\\frac{").num(n, [], { width: 4 }).t("}{").num(d, [], { width: 4 }).t("}").done();
  f.groups = [{ kind: "frac", num: 0, den: 1, value: [n, d], reduce: "remark" }];
  const s3 = step("Gib cos(α) als Bruch an.", [f], `Teile N² aus Schritt 1 durch N² aus Schritt 2; die Einheit kürzt sich.`, `cos(α) = ${n}/${d}`, [parts.cos]);
  s3.hintRetry = `Die Einheit N² kürzt sich. Kürze auch den Bruch mit dem gemeinsamen Faktor von Zähler und Nenner.`;
  const s4 = angleStep(parts, { text: `Berechne den Winkel α zwischen den Seilen. ${TR}` });
  const ctx = pick(rng, ["Zwei Seile ziehen an einem Ring.", "Zwei Abspannseile halten einen Mast.", "Zwei Zugseile greifen an einem Lastring an."]);
  return { intro: [{ t: "text", parts: [`${ctx} Die Zugkräfte sind F₁ und F₂ (Komponenten in N).`] }, mt(`\\begin{aligned}&\\vec{F}_{1}=${texVec(F1, { unit: "N" })}\\\\&\\vec{F}_{2}=${texVec(F2, { unit: "N" })}\\end{aligned}`)], steps: [s1, s2, s3, s4], context: "wber3-kraft" };
}
reg("vwinkel-berechnen", berLv1, berLv2, berLv3);

// ===========================================================================
// 2. vwinkel-sonderfaelle (hilfsmittelfrei)

const OPT_ART = ["spitz (kleiner als 90°)", "ein rechter Winkel (90°)", "stumpf (größer als 90°)"];
function artStep(rng: Rng, dot: number, text: string) {
  void rng;
  const r = dot > 0 ? 0 : dot === 0 ? 1 : 2;
  const msgs = [
    "Ein positives Skalarprodukt gehört zu einem positiven Kosinus, also zu einem spitzen Winkel.",
    "Skalarprodukt 0 heißt: Die Vektoren stehen senkrecht aufeinander, der Winkel ist 90°.",
    "Ein negatives Skalarprodukt gehört zu einem negativen Kosinus, also zu einem stumpfen Winkel.",
  ];
  return step(text, [{ ...singleFixed(OPT_ART.map((t, i) => ({ text: t, message: i === r ? undefined : msgs[r], next: "cos(α) hat dasselbe Vorzeichen wie das Skalarprodukt.", short: msgs[r], why: `Das Vorzeichen von cos(α) ist das Vorzeichen des Skalarprodukts: Hier ist a · b ${dot > 0 ? "> 0" : dot === 0 ? "= 0" : "< 0"}.` })), r) }], `Hier ist a · b = ${tn(dot)}. Der Nenner in cos(α) ist positiv: Welchen Wert oder welches Vorzeichen hat cos(α), und welcher Winkel gehört dazu?`, OPT_ART[r], [W("Vorzeichen", msgs[r], `\\cos(\\alpha)=\\frac{\\vec{a}\\cdot\\vec{b}}{\\left|\\vec{a}\\right|\\cdot\\left|\\vec{b}\\right|}${dot > 0 ? ">0" : dot === 0 ? "=0" : "<0"}`)]);
}
function sondLv1(rng: Rng): Draft | null {
  if (coin(rng)) {
    const dot = pick(rng, [-9, -6, -4, -3, -1, 0, 0, 1, 2, 3, 5, 7, 8]);
    const sg = dot > 0 ? 0 : dot === 0 ? 1 : 2;
    const s1 = artStep(rng, dot, "Welche Art von Winkel schließen die beiden Vektoren ein?");
    const optCos = ["positiv", "gleich 0", "negativ"];
    const s2 = step("Welches Vorzeichen hat cos(α)?", [{ ...singleFixed(optCos.map((t, i) => ({ text: t, message: i === sg ? undefined : "cos(α) hat dasselbe Vorzeichen wie das Skalarprodukt.", next: "Die Beträge im Nenner sind positiv.", short: "cos(α) hat das Vorzeichen des Skalarprodukts." })), sg) }], `Der Nenner ist positiv. Welches Vorzeichen hat cos(α) bei a · b = ${tn(dot)}?`, optCos[sg], [W("Vorzeichen", "Der Nenner |a| · |b| ist positiv.", `\\cos(\\alpha)=\\frac{${tn(dot)}}{\\left|\\vec{a}\\right|\\cdot\\left|\\vec{b}\\right|}`)]);
    return { intro: [{ t: "text", parts: ["Für zwei Vektoren a und b, die nicht der Nullvektor sind, gilt:"] }, mt(`\\vec{a}\\cdot\\vec{b}=${tn(dot)}`)], steps: [s1, s2], context: "sond1-wert" };
  }
  const a = randV(rng, -4, 4, { maxZeros: 1 }), b = randV(rng, -4, 4, { maxZeros: 1 });
  if (isZeroV(a) || isZeroV(b) || isCollinear(a, b)) return null;
  const dot = dotV(a, b);
  const want = pick(rng, [0, 1, 1, 2, 2]);
  if ((dot > 0 ? 0 : dot === 0 ? 1 : 2) !== want) return null;
  const s1 = step("Berechne das Skalarprodukt.", [mx().t("\\vec{a}\\cdot\\vec{b}=").num(dot, dotMistakes(a, b), { width: 3 }).done()], `Multipliziere die x₁-Komponenten, dann die beiden anderen; addiere die drei Produkte.`, String(dot), [W("Skalarprodukt", "Produkte bilden und addieren.", dotChain("a", "b", a, b))]);
  s1.hintRetry = `Beginne mit ${ptxt(a[0])} · ${ptxt(b[0])}; die beiden anderen Produkte kommen dazu.`;
  const s2 = artStep(rng, dot, "Welche Art von Winkel schließen a und b ein?");
  return { intro: [mt(`\\vec{a}=${texVec(a)},\\quad \\vec{b}=${texVec(b)}`)], steps: [s1, s2], context: "sond1-vek" };
}
function sondLv2(rng: Rng): Draft | null {
  const k = pick(rng, [1, 2, 3, -1, -2]);
  const u = randV(rng, -2, 2, { maxZeros: 1 });
  if (isZeroV(u)) return null;
  // r = m / ka mit endlicher Dezimaldarstellung
  const pairs: [number, number][] = [[1, 2], [1, 3], [1, -2], [2, 1], [2, -1], [2, 3], [4, 1], [4, 3], [4, -1], [1, 4], [1, -3], [-1, 2], [-1, -3], [-2, 1], [-2, -1], [2, -3], [2, 5]].filter(([p, q]) => [1, 2, 4].includes(Math.abs(p)) && Math.abs(q) !== Math.abs(p)) as [number, number][];
  void k;
  const [ka, m] = pick(rng, pairs);
  const a = mulV(u, ka), b = mulV(u, m);
  const r = cl(m / ka);
  if (r === 1 || r === -1) return null;
  const same = r > 0;
  const rr = tn(r);
  const fi = a.findIndex((x) => x !== 0);
  const s1 = step("Mit welcher Zahl r gilt b = r · a?", [mx().t("r=").num(r, [pm(cl(1 / r), "Das ist der Kehrwert: r ist der Faktor, mit dem a zu b wird, nicht umgekehrt.", "b = r · a: r = b₁ / a₁.", "Teile eine Komponente von b durch die von a.", 0, undefined, "winkel.kehrwert"), pm(-r, "Prüfe das Vorzeichen: Zeigt b in die Richtung von a oder entgegen?", "Das Vorzeichen von r sagt, ob die Vektoren gleich oder entgegengesetzt zeigen.", "Vergleiche die Vorzeichen der Komponenten von a und b.", 0, undefined, "winkel.vorzeichen")].filter((x) => x.value !== r), { width: 4 }).done()], `Vergleiche eine Komponente von b mit der entsprechenden von a: Welcher Faktor passt?`, fm(r), [W("Faktor", "Die Komponenten von b sind alle gleich dem r-fachen der Komponenten von a.", `\\vec{b}=r\\cdot\\vec{a}\\ \\Rightarrow\\ r=\\frac{${tn(b[fi])}}{${tn(a[fi])}}=${rr}`)]);
  s1.hintRetry = `Teile eine Komponente von b durch die gleiche Komponente von a: ${fm(b[fi])} : ${fm(a[fi])}.`;
  const optR = ["in dieselbe Richtung", "in entgegengesetzte Richtungen"];
  const s2 = step("In welche Richtungen zeigen a und b?", [{ ...singleFixed(optR.map((t, i) => ({ text: t, message: i === (same ? 0 : 1) ? undefined : same ? "r ist positiv: Beide Vektoren zeigen in dieselbe Richtung." : "r ist negativ: Die Vektoren zeigen in entgegengesetzte Richtungen.", next: "Das Vorzeichen von r entscheidet.", short: "Das Vorzeichen von r entscheidet." })), same ? 0 : 1) }], `Vergleiche r mit 0: positiv heißt gleiche Richtung, negativ entgegengesetzt.`, optR[same ? 0 : 1], [W("Richtung", same ? "r > 0: gleiche Richtung." : "r < 0: entgegengesetzte Richtung.", `r=${rr}${same ? ">0" : "<0"}`)]);
  const ang = same ? 0 : 180;
  const s3 = step("Welchen Winkel schließen a und b ein?", [mx().t("\\alpha=").num(ang, [pm(90, "Kollineare Vektoren schließen den Winkel 0° oder 180° ein, nie 90°.", "Parallele Vektoren haben cos(α) = ±1.", "Gleiche Richtung: 0°, entgegengesetzte: 180°.", 0, undefined, "winkel.kollinear-90"), pm(same ? 180 : 0, "Prüfe, ob die Vektoren gleich oder entgegengesetzt gerichtet sind.", "Gleiche Richtung gehört zu 0°.", "Gleiche Richtung: 0°, entgegengesetzte: 180°.", 0, undefined, "winkel.kollinear-vertauscht")], { width: 4, unit: "°" }).done()], `Vergleiche die Richtungen von a und b. Liegen sie gleich oder entgegengesetzt?`, `${ang}°`, [W("Winkel", "Kollineare Vektoren: cos(α) = 1 oder −1.", `\\cos(\\alpha)=${same ? "1" : "-1"}\\ \\Rightarrow\\ \\alpha=${ang}^{\\circ}`)]);
  s3.hintRetry = `Schau auf das Vorzeichen von r aus Schritt 1: Es entscheidet, ob die Vektoren gleich oder entgegengesetzt gerichtet sind.`;
  return { intro: [mt(`\\vec{a}=${texVec(a)},\\quad \\vec{b}=${texVec(b)}`)], steps: [s1, s2, s3], context: same ? "sond2-gleich" : "sond2-gegen" };
}

interface NiceRow { a: V3; b: V3; idx: number }
const VEC125: V3[] = (() => { const out: V3[] = []; for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) if (x || y || z) out.push([x, y, z]); return out; })();
const NICE_ROWS: NiceRow[] = (() => {
  const out: NiceRow[] = [];
  const idxOf = (cos: number) => NICE_COS.findIndex((n) => Math.abs(n.cos - cos) < 1e-9);
  for (const a of VEC125) for (const b of VEC125) {
    if (a.join() > b.join()) continue;
    const dot = dotV(a, b), N2 = n2V(a) * n2V(b);
    if (dot === 0) continue;
    let cos = 0;
    if (4 * dot * dot === N2) cos = Math.sign(dot) * 0.5;
    else if (2 * dot * dot === N2) cos = Math.sign(dot) * Math.SQRT1_2;
    else if (4 * dot * dot === 3 * N2) cos = Math.sign(dot) * Math.sqrt(3) / 2;
    else continue;
    if (isCollinear(a, b)) continue;
    out.push({ a, b, idx: idxOf(cos) });
  }
  return out;
})();
function sondLv3(rng: Rng): Draft | null {
  if (coin(rng, 0.65)) {
    const row = pick(rng, NICE_ROWS);
    const [a0, b0] = coin(rng) ? [row.a, row.b] : [row.b, row.a];
    const nice = NICE_COS[row.idx];
    const [na, nb] = pick(rng, NM2);
    const dot = dotV(a0, b0), N2 = n2V(a0) * n2V(b0);
    const parts = angParts(na, nb, a0, b0);
    const s1 = dotStep(a0, b0, V(na), V(nb), parts);
    const s2 = prodRadStep(V(na), V(nb), parts);
    const others = shuffle(rng, NICE_COS.filter((n, i) => i !== row.idx && n.deg !== 0 && n.deg !== 180 && n.deg !== 90)).slice(0, 3);
    const opts = [nice, ...others];
    const wrongMsg = (o: typeof nice) => `Der Wert ${o.cosTex === "0" ? "0" : "dieser Option"} passt nicht zu ${tn(dot)}/√${N2}: Quadriere zur Kontrolle und vergleiche.`;
    void wrongMsg;
    const rightTxt = `$\\cos(\\alpha)=${nice.cosTex}$`;
    const s3 = step("Welchen Wert hat cos(α)?", [choiceOf(rng, rightTxt, others.map((o) => ({ text: `$\\cos(\\alpha)=${o.cosTex}$`, message: `Der Wert stimmt nicht: Bilde ${tn(dot)} geteilt durch √${N2} und vereinfache.`, next: "Vereinfache den Bruch; denke an cos²(α) = Skalarprodukt² durch Radikand.", short: "Der Bruch aus Skalarprodukt und Betragsprodukt gibt einen anderen Wert." })))], `Teile das Skalarprodukt aus Schritt 1 durch die Wurzel aus Schritt 2 und vereinfache.`, `$\\cos(\\alpha)=\\frac{${tn(dot)}}{\\sqrt{${tn(N2)}}}=${nice.cosTex}$`, [W("Kosinus", "Das Skalarprodukt durch das Produkt der Beträge teilen und vereinfachen.", `\\cos(\\alpha)=\\frac{${tn(dot)}}{\\sqrt{${tn(N2)}}}=${nice.cosTex}`)]);
    void opts;
    const s4 = step("Welcher Winkel gehört zu diesem Kosinus?", [mx().t("\\alpha=").num(nice.deg, [pm(180 - nice.deg, "Das ist der Ergänzungswinkel. Beachte das Vorzeichen von cos(α).", "cos(α) > 0 gehört zu einem spitzen Winkel, cos(α) < 0 zu einem stumpfen.", "Prüfe das Vorzeichen des Skalarprodukts.", 0, undefined, "winkel.ergaenzung"), ...(nice.deg === 30 || nice.deg === 60 ? [pm(90 - nice.deg, "Die Werte √3/2 und 1/2 gehören zu 30° bzw. 60°: nicht verwechseln.", "cos(30°) = √3/2 und cos(60°) = 1/2.", "Merke dir: Je größer der Kosinus, desto kleiner der Winkel.", 0, undefined, "winkel.sonder-verwechselt")] : [])].filter((m) => m.value !== nice.deg), { width: 4, unit: "°" }).done()], `Nimm cos(α) aus Schritt 3. Welcher Winkel gehört dazu, spitz oder stumpf?`, `${nice.deg}°`, [W("Winkel", "Aus den bekannten Kosinuswerten.", `\\cos(\\alpha)=${nice.cosTex}\\ \\Rightarrow\\ \\alpha=${nice.deg}^{\\circ}`)]);
    return { intro: [{ t: "text", parts: [`Bestimme den Winkel zwischen ${na} und ${nb}.`] }, mt(`${V(na)}=${texVec(a0)},\\quad ${V(nb)}=${texVec(b0)}`)], steps: [s1, s2, s3, s4], context: `sond3-${nice.deg}` };
  }
  // fehlende Komponente
  const [z, p, q] = shuffle(rng, [0, 1, 2]);
  const sp = coin(rng) ? 1 : -1, sq = coin(rng) ? 1 : -1;
  const a: V3 = [0, 0, 0]; a[p] = sp; a[q] = sq;
  const m = pick(rng, [1, 2, 3]);
  const obtuse = coin(rng);
  const b: (number | string)[] = [0, 0, 0];
  b[p] = sp * m * (obtuse ? -1 : 1); b[q] = 0; b[z] = "c";
  const dot = a[p] * (b[p] as number);
  const ang = obtuse ? 120 : 60;
  const c0 = m;
  const bTex = texCol(b.map((x) => (typeof x === "number" ? tn(x) : x)));
  void bTex;
  const s1 = step("Berechne das Skalarprodukt von a und b (c kommt nicht vor).", [mx().t("\\vec{a}\\cdot\\vec{b}=").num(dot, [pm(Math.abs(dot), "Beachte das Vorzeichen des Produkts.", "Ein Produkt mit genau einer negativen Zahl ist negativ.", "Rechne die Produkte mit den Vorzeichen.", 0, undefined, "dot.vorzeichen")].filter((x) => x.value !== dot), { width: 3 }).done()], "Die Komponente mit c wird mit 0 multipliziert und fällt weg.", String(dot), [W("Skalarprodukt", "Nur ein Produkt bleibt.", `\\vec{a}\\cdot\\vec{b}=${[0, 1, 2].map((i) => `${tp(a[i])}\\cdot ${typeof b[i] === "number" ? tp(b[i] as number) : "c"}`).join("+")}=${tn(dot)}`)]);
  s1.hintRetry = `Übrig bleibt nur das Produkt ${ptxt(a[p])} · ${fm(b[p] as number)}. Setze das Vorzeichen richtig.`;
  const s2 = step(`Aus cos(α) = ${obtuse ? "−" : ""}½ folgt |a| · |b| = ☐. Trage den Wert ein.`.replace("☐. Trage den Wert ein.", "…"), [mx().t("\\left|\\vec{a}\\right|\\cdot\\left|\\vec{b}\\right|=\\frac{\\vec{a}\\cdot\\vec{b}}{\\cos(\\alpha)}=").num(2 * m, [pm(m, "Du hast das Skalarprodukt nicht durch ½ geteilt.", "cos(α) = ½ heißt: Das Skalarprodukt ist halb so groß wie das Betragsprodukt.", "Teile durch ½ (verdopple).", 0, undefined, "winkel.halb")], { width: 3 }).done()], `Teile das Skalarprodukt aus Schritt 1 durch ½. Was folgt für |a| · |b|?`, String(2 * m), [W("Betragsprodukt", "Nach |a| · |b| umstellen.", `\\left|\\vec{a}\\right|\\cdot\\left|\\vec{b}\\right|=\\frac{${tn(dot)}}{${obtuse ? "-" : ""}\\frac{1}{2}}=${tn(2 * m)}`)]);
  s2.instruction = `Der Winkel zwischen a und b soll ${ang}° betragen (cos(α) = ${obtuse ? "−" : ""}½). Wie groß ist dann das Produkt der Beträge?`;
  s2.hintRetry = `Setze das Skalarprodukt ${fm(dot)} und cos(α) = ½ in die Formel ein: ${fm(dot)} : ½. Rechne den Bruch dann aus.`;
  const s3 = step("Bestimme c² aus (|a| · |b|)² = |a|² · |b|².", [mx().t(`${tn(4 * m * m)}=2\\cdot\\left(${tn(m * m)}+c^{2}\\right)\\ \\Rightarrow\\ c^{2}=`).num(c0 * c0, [pm(4 * m * m - m * m, "Die 2 vor der Klammer muss zuerst weg: Teile beide Seiten durch 2.", "Zuerst durch 2 teilen, dann m² abziehen.", "Teile die Gleichung durch 2.", 0, undefined, "winkel.klammer")], { width: 3 }).done()], "Teile beide Seiten durch 2 und ziehe dann die Zahl in der Klammer ab.", String(c0 * c0), [W("Auflösen", "Beide Seiten durch 2, dann die Zahl in der Klammer abziehen.", `${tn(4 * m * m)}=2\\left(${tn(m * m)}+c^{2}\\right)\\ \\Rightarrow\\ ${tn(2 * m * m)}=${tn(m * m)}+c^{2}\\ \\Rightarrow\\ c^{2}=${tn(m * m)}`)]);
  s3.instruction = `Es gilt |a|² · |b|² = ${tn(4 * m * m)}. Bestimme c².`;
  s3.hintRetry = `Teile ${fm(4 * m * m)} zuerst durch 2; das ergibt ${fm(2 * m * m)}.`;
  const s4 = step("Bestimme alle Werte von c.", [{ t: "solset", answer: [c0, -c0], signed: true }], `Nutze c² aus Schritt 3. Wie viele Werte hat c, und mit welchen Vorzeichen?`, `c = ${c0} oder c = ${-c0}`, [W("Wurzel ziehen", "Die Gleichung c² = a hat zwei Lösungen.", `c=\\pm\\sqrt{${tn(m * m)}}=\\pm ${tn(m)}`)]);
  s4.hintRetry = `Die Gleichung c² = ${fm(m * m)} hat zwei Lösungen: eine positive und ihre negative Gegenzahl.`;
  return { intro: [{ t: "text", parts: [`Die Vektoren a und b schließen den Winkel ${ang}° ein. Die Zahl c ist unbekannt. Es gilt |a|² = 2 und |b|² = ${tn(m * m)} + c².`] }, mt(`\\vec{a}=${texVec(a)},\\quad \\vec{b}=${texCol(b.map((x) => (typeof x === "number" ? tn(x) : x)))}`)], steps: [s1, s2, s3, s4], context: `sond3-komp-${ang}` };
}
reg("vwinkel-sonderfaelle", sondLv1, sondLv2, sondLv3);

// ===========================================================================
// 3. vwinkel-dreieck

const TRI_NAMES: string[][] = [["A", "B", "C"], ["A", "B", "C"], ["P", "Q", "R"], ["K", "L", "M"]];
interface Tri { P: V3[]; ang: number[]; names: string[] }
function triangle(rng: Rng, planar: boolean, o: { lo?: number; hi?: number; isosceles?: boolean } = {}): Tri | null {
  const R = planar ? 6 : 5;
  const pt = (): V3 => [randInt(rng, 0, R), randInt(rng, 0, R), planar ? 0 : randInt(rng, 0, R)];
  const P = [pt(), pt(), pt()];
  if (isZeroV(crossV(subV(P[1], P[0]), subV(P[2], P[0])))) return null;
  const ang = [0, 1, 2].map((i) => { const j = (i + 1) % 3, k = (i + 2) % 3; return angleDeg(subV(P[j], P[i]), subV(P[k], P[i])); });
  if (ang.some((x) => x < (o.lo ?? 25) || x > (o.hi ?? 100))) return null;
  if (!goodDeg(ang[0], 0.03) || !goodDeg(ang[1], 0.03) || !goodDeg(ang[2], 0.03)) return null;
  const r = ang.map((x) => degRound(x, 1));
  if (Math.abs(r[0] + r[1] + r[2] - 180) > 1e-6) return null;
  return { P, ang, names: pick(rng, TRI_NAMES) };
}
function triSteps(t: Tri, o: { gamma: boolean }) {
  const { P, ang, names } = t;
  const [A, B, C] = P;
  const [nA, nB, nC] = names;
  const vecStep = (n1: string, n2: string, X: V3, Y: V3) => ({ content: vecInput(subV(Y, X), { lead: `${texAB(n1, n2)}=`, wrongs: abWrongs(X, Y, n1, n2) }), line: W("Spitze minus Fuß", `Der Pfeil beginnt in ${n1} und endet in ${n2}.`, `${texAB(n1, n2)}=${texCol(Y.map(tn))}-${texCol(X.map(tn))}=${texVec(subV(Y, X))}`) });
  const mk2 = (n0: string, nX: string, nY: string, P0: V3, PX: V3, PY: V3) => {
    const v1 = vecStep(n0, nX, P0, PX), v2 = vecStep(n0, nY, P0, PY);
    return hr(step(`Bestimme die beiden Vektoren, die in ${n0} beginnen und zu ${nX} und ${nY} zeigen.`, [v1.content, v2.content], `Für den Winkel bei ${n0} beginnen beide Pfeile dort. Ziehe die x₁-Koordinaten von ${nX} und ${nY} ab.`, `${colTxt(subV(PX, P0))}; ${colTxt(subV(PY, P0))}`, [v1.line, v2.line]), `Achte auf die Reihenfolge: Spitze minus Fuß, also ${nX} − ${n0} und ${nY} − ${n0}.`);
  };
  const angLine = (n0: string, nX: string, nY: string, X: V3, Y: V3, g: string, P0: V3, PX: V3, PY: V3) => {
    void X; void Y;
    const parts = angParts("", "", subV(PX, P0), subV(PY, P0), { greek: g, names: [n0, nX, nY] });
    return parts;
  };
  const pa = angLine(nA, nB, nC, B, C, "\\alpha", A, B, C);
  const pb = angLine(nB, nA, nC, A, C, "\\beta", B, A, C);
  const gr = [degRound(ang[0]), degRound(ang[1]), degRound(ang[2])];
  const s1 = mk2(nA, nB, nC, A, B, C);
  const nfA = step(`Berechne den Winkel bei ${nA}. ${TR}`, [mx().t(`\\alpha=`).gap(degGap(ang[0], pa.info.cos, { row: 1 })).done()], `Bilde zuerst das Skalarprodukt der beiden Vektoren aus Schritt 1; teile es dann durch das Produkt der Beträge.`, GRAD(gr[0]), [pa.dot, pa.cos, pa.ang]);
  nfA.hintRetry = `Beginne mit ${ptxt(subV(B, A)[0])} · ${ptxt(subV(C, A)[0])}; die beiden anderen Produkte kommen dazu.`;
  const s3 = mk2(nB, nA, nC, B, A, C);
  const nfB = step(`Berechne den Winkel bei ${nB}. ${TR}`, [mx().t(`\\beta=`).gap(degGap(ang[1], pb.info.cos, { row: 1, g: "β" })).done()], `Bilde zuerst das Skalarprodukt der beiden Vektoren aus Schritt 3; teile es dann durch das Produkt der Beträge.`, GRAD(gr[1]), [pb.dot, pb.cos, pb.ang]);
  nfB.hintRetry = `Beginne mit ${ptxt(subV(A, B)[0])} · ${ptxt(subV(C, B)[0])}; die beiden anderen Produkte kommen dazu.`;
  const sum = gr[0] + gr[1];
  const gGap = N(gr[2], [
    pm(cl(180 - gr[0]), "Das ist 180° − α; es fehlt noch der Winkel β.", "Die Winkelsumme im Dreieck ist 180°: α + β + γ = 180°.", "Ziehe beide Winkel von 180° ab.", 0, undefined, "dreieck.summe-fehlt"),
    pm(cl(sum), "Das ist α + β. Der dritte Winkel ergänzt zu 180°.", "Die Winkelsumme im Dreieck ist 180°.", "Ziehe α + β von 180° ab.", 0, undefined, "dreieck.summe-statt-rest"),
  ].filter((m) => Math.abs(m.value - gr[2]) > 0.3), { round: 1, width: 5, unit: "°", roundSlack: 1 });
  const sg = step(`Bestimme den Winkel bei ${nC} mit der Winkelsumme im Dreieck.`, [mx().t(`\\gamma=`).gap(gGap).done()], `Ziehe α und β von 180° ab. Was bleibt für γ?`, GRAD(gr[2]), [W("Winkelsumme", "α + β + γ = 180°.", `\\gamma=180^{\\circ}-${tn(gr[0])}^{\\circ}-${tn(gr[1])}^{\\circ}=${tn(gr[2])}^{\\circ}`)]);
  sg.hintRetry = `Die drei Winkel ergeben zusammen 180°. Der Winkel bei ${nC} ist der Rest, der nach α + β übrig bleibt.`;
  void o;
  return { steps: [s1, nfA, s3, nfB, sg], gr, names };
}
function dreiLv(planar: boolean) {
  return (rng: Rng): Draft | null => {
    const t = triangle(rng, planar);
    if (!t) return null;
    const { steps, gr, names } = triSteps(t, { gamma: true });
    const mx3 = Math.max(...gr);
    if (!planar && (mx3 > 90) !== (rng() < 0.4)) return null;
    if (!planar) {
      const art = mx3 > 90 ? "stumpfwinklig" : mx3 === 90 ? "rechtwinklig" : "spitzwinklig";
      const opts = ["spitzwinklig (alle Winkel kleiner als 90°)", "rechtwinklig (ein Winkel ist 90°)", "stumpfwinklig (ein Winkel ist größer als 90°)"];
      const r = mx3 > 90 ? 2 : mx3 === 90 ? 1 : 0;
      steps.push(step("Welche Art von Dreieck ist es?", [{ ...singleFixed(opts.map((x, i) => ({ text: x, message: i === r ? undefined : `Der größte Winkel ist ${GRAD(mx3)}: ${art}.`, next: "Welcher Winkel ist der größte?", short: `Der größte Winkel ist ${GRAD(mx3)}.` })), r) }], "Entscheidend ist der größte Winkel.", opts[r], [W("Größter Winkel", `Der größte Winkel beträgt ${GRAD(mx3)}.`)]));
    }
    return { intro: [{ t: "text", parts: [`Berechne die Winkel des Dreiecks ${names.join("")}.`] }, ...ptLines(t.P.map((p, i) => [names[i], p] as [string, V3]))], steps, context: planar ? "wdrei1" : "wdrei2" };
  };
}
const dreiLv1 = dreiLv(true), dreiLv2 = dreiLv(false);

const GRIDP: V3[] = (() => { const o: V3[] = []; for (let x = 0; x <= 6; x++) for (let y = 0; y <= 6; y++) for (let z = 0; z <= 4; z++) o.push([x, y, z]); return o; })();
function isoLv3(rng: Rng): Draft | null {
  const X = pick(rng, GRIDP), Y = pick(rng, GRIDP);
  if (isZeroV(subV(X, Y)) || n2V(subV(X, Y)) < 4) return null;
  const cands = GRIDP.filter((Z) => n2V(subV(Z, X)) === n2V(subV(Z, Y)) && !isZeroV(crossV(subV(Y, X), subV(Z, X))));
  if (!cands.length) return null;
  const Z = pick(rng, cands);
  const nm = pick(rng, TRI_NAMES);
  const apex = randInt(rng, 0, 2);
  const base = [0, 1, 2].filter((i) => i !== apex);
  const pts: V3[] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  pts[apex] = Z; pts[base[0]] = X; pts[base[1]] = Y;
  const alpha = angleDeg(subV(Y, X), subV(Z, X));
  const gamma = angleDeg(subV(X, Z), subV(Y, Z));
  if (!goodDeg(alpha, 0.03) || !goodDeg(gamma, 0.03) || alpha < 20 || alpha > 80) return null;
  const ar = degRound(alpha), gr = degRound(gamma);
  if (Math.abs(180 - 2 * ar - gr) > 1e-6) return null;
  const [n0, n1] = [nm[base[0]], nm[base[1]]];
  const nApex = nm[apex];
  const optsT = (a: string, b: string) => `bei ${a} und bei ${b}`;
  const right = optsT(n0, n1);
  const s1 = step(`Das Dreieck ${nm.join("")} ist gleichschenklig mit der Spitze ${nApex}. Welche beiden Winkel sind gleich groß?`, [choiceOf(rng, right, [optsT(n0, nApex), optsT(n1, nApex)].map((t) => ({ text: t, message: "Die Basiswinkel liegen an den Enden der Basis, nicht an der Spitze.", next: "Welche Seite ist die Basis?", short: "Die Basiswinkel gehören zur Basis." })))], `Die Basis ist ${n0}${n1}. Welche beiden Winkel liegen an ihren Enden?`, right, [W("Basiswinkel", `Die Schenkel sind ${nApex}${n0} und ${nApex}${n1}; die Basiswinkel liegen bei ${n0} und ${n1}.`)]);
  const parts = angParts("", "", subV(Y, X), subV(Z, X), { greek: "\\alpha", names: [n0, n1, nApex] });
  const s2 = step(`Berechne den Winkel bei ${n0}. ${TR}`, [mx().t("\\alpha=").gap(degGap(alpha, parts.info.cos, { row: 2 })).done()], `Vektoren von ${n0} aus bilden; beginne mit der x₁-Komponente. Dann cos⁻¹.`, GRAD(ar), [parts.dot, parts.cos, parts.ang]);
  s2.hintRetry = `Beginne mit ${ptxt(subV(Y, X)[0])} · ${ptxt(subV(Z, X)[0])}; die beiden anderen Produkte kommen dazu.`;
  const s3 = step(`Bestimme den Winkel bei der Spitze ${nApex}.`, [mx().t("\\gamma=").num(gr, [pm(cl(180 - ar), "Das ist 180° − α; es fehlt noch der zweite Basiswinkel.", "Die Winkelsumme im Dreieck ist 180°: 2α + γ = 180°.", "Ziehe beide Basiswinkel von 180° ab.", 0, undefined, "dreieck.summe-fehlt"), pm(ar, "Das ist der Basiswinkel, nicht der Winkel an der Spitze.", "Die Spitze liegt gegenüber der Basis.", "Nutze die Winkelsumme 180°.", 0, undefined, "dreieck.basiswinkel")].filter((m) => Math.abs(m.value - gr) > 0.3), { round: 1, width: 5, unit: "°", roundSlack: 1 }).done()], `Beide Basiswinkel sind α. Rechne 180° − 2α.`, GRAD(gr), [W("Winkelsumme", "2α + γ = 180°.", `\\gamma=180^{\\circ}-2\\cdot ${tn(ar)}^{\\circ}=${tn(gr)}^{\\circ}`)]);
  const figI = r3dTidy({
    points: pts.map((p, i) => ({ at: p, label: nm[i] })),
    segments: [[0, 1], [1, 2], [2, 0]].map(([i, j]) => ({ from: pts[i], to: pts[j], ...(i === apex || j === apex ? { color: "g2" as const } : {}) })),
    angles: [{ at: X, a: Y, b: Z, label: "α" }, { at: Y, a: Z, b: X, label: "α" }, { at: Z, a: X, b: Y, label: "γ" }],
  });
  if (figI) s3.worked = [...(s3.worked ?? []), Wfig("Kontrolle im Bild", `Die Schenkel (orange) treffen sich in der Spitze ${nApex}; die beiden Basiswinkel α sind gleich groß.`, figI)];
  return { intro: [{ t: "text", parts: [`Gegeben ist das Dreieck ${nm.join("")}.`] }, ...ptLines(pts.map((p, i) => [nm[i], p] as [string, V3]))], steps: [s1, s2, s3], context: "wdrei3-gleichschenklig" };
}
/**
 * Viereck ABCD im Raum (F185): in der Aufgabe als festes Schrägbild (nicht drehbar – im Drehen sähe man, ob es eben ist)
 * mit den Winkelbögen α, β, γ und δ; im Lösungsweg drehbar mit dem Dreieck ABC als Ebenenstück.
 */
function quadFig(P: V3[], rotatable: boolean, plane: boolean, planar = true) {
  const vn = ["A", "B", "C", "D"];
  // Lote auf die x₁x₂-Ebene (Aufgabe): zeigen die Lage im Raum. Nur der gesuchte Winkel δ als Bogen – die gegebenen
  // Winkel stehen mit ihrem Eckpunkt im Text (vier Bögen drängten sich an den Kanten).
  const lots = rotatable ? [] : P.filter((p) => Math.abs(p[2]) > 1e-9).map((p) => ({ from: p, to: [p[0], p[1], 0] as V3, dashed: true, color: "aux" as const }));
  // Lösungsweg: Ebene durch A, B, C als Parallelogramm A, B, C, A + BC; nicht eben: Lot von D auf diese Ebene (Fußpunkt F)
  const D0 = addV(P[0], subV(P[2], P[1]));
  const n = crossV(subV(P[1], P[0]), subV(P[2], P[0]));
  const F = subV(P[3], mulV(n, dotV(subV(P[3], P[0]), n) / dotV(n, n))) as V3;
  const foot = rotatable && !planar;
  // Runde 5: Ansicht, in der δ nicht auf einer Achse steht und der Winkel an D nicht zum Spalt wird
  return angleView(r3dTidy({
    points: [...P.map((p, i) => ({ at: p, label: vn[i] })), ...(foot ? [{ at: F, label: "F", color: "g2" as const }] : [])],
    segments: [...P.map((p, i) => ({ from: p, to: P[(i + 1) % 4] })), ...lots, ...(foot ? [{ from: P[3], to: F, dashed: true, color: "g2" as const }] : [])],
    // Runde 5: Bogen deutlich größer (ein Drittel der kürzeren Kante an D) – δ steht so im Innenwinkel, nicht winzig an D
    angles: [{ at: P[3], a: P[0], b: P[2], label: "δ", color: "g2" as const, r: 0.35 * Math.min(Math.sqrt(n2V(subV(P[0], P[3]))), Math.sqrt(n2V(subV(P[2], P[3])))) }],
    ...(plane ? { planes: [{ points: [P[0], P[1], P[2], D0], color: "g1" as const }] } : {}),
  }, { rotatable }));
}
function viereckLv3(rng: Rng): Draft | null {
  const planar = coin(rng);
  for (let t = 0; t < 400; t++) { const d = viereckTry(rng, planar); if (d) return d; }
  return null;
}
function viereckTry(rng: Rng, planar: boolean): Draft | null {
  const A: V3 = [randInt(rng, 0, 3), randInt(rng, 0, 3), randInt(rng, 0, 2)];
  const u = randV(rng, -4, 4, { maxZeros: 1 }), w = randV(rng, -4, 4, { maxZeros: 1 });
  if (isZeroV(u) || isZeroV(w) || isZeroV(crossV(u, w)) || isCollinear(u, w)) return null;
  const B = addV(A, u), D0 = addV(A, w), C = addV(B, w);
  let D = D0;
  if (!planar) D = addV(D0, [0, 0, nz(rng, -3, 3)]);
  const P = [A, B, C, D];
  const angs = [0, 1, 2, 3].map((i) => angleDeg(subV(P[(i + 1) % 4], P[i]), subV(P[(i + 3) % 4], P[i])));
  if (!angs.every((x) => goodDeg(x, 0.03) && x > 15 && x < 165)) return null;
  const sh = angs.map((x) => degRound(x, 1));
  const sum = cl(sh.reduce((q, x) => q + x, 0), 1);
  if (planar && Math.abs(sum - 360) > 1e-9) return null;
  if (!planar && sum > 358) return null;
  const vn = ["A", "B", "C", "D"];
  const dVec = [subV(C, D), subV(A, D)];
  const parts = angParts("", "", dVec[0], dVec[1], { greek: "\\delta", names: ["D", "C", "A"] });
  const s1 = step(`Berechne den Winkel δ bei D zwischen den Kanten DC und DA. ${TR}`, [mx().t("\\delta=").gap(degGap(angs[3], parts.info.cos, { row: 2, g: "δ" })).done()], `Vektoren von D aus bilden: DC und DA. Beginne mit der x₁-Komponente.`, GRAD(sh[3]), [parts.dot, parts.cos, parts.ang]);
  s1.hintRetry = `Beginne mit ${ptxt(dVec[0][0])} · ${ptxt(dVec[1][0])}; die beiden anderen Produkte kommen dazu.`;
  const s2 = step("Berechne die Summe der vier Winkel α, β, γ, δ (die drei ersten sind gegeben).", [mx().t("\\alpha+\\beta+\\gamma+\\delta=").num(sum, [pm(cl(sh[0] + sh[1] + sh[2], 1), "Das ist die Summe der drei gegebenen Winkel; δ fehlt noch.", "Alle vier Winkel gehören in die Summe.", "Addiere dein δ aus Schritt 1.", 0, undefined, "viereck.delta-fehlt"), pm(360, "Das ist die Winkelsumme eines ebenen Vierecks, nicht die Summe deiner vier Werte.", "Rechne die vier Winkel zusammen.", "Addiere die vier Zahlen.", 0, undefined, "viereck.360")].filter((m) => Math.abs(m.value - sum) > 1e-9), { width: 6, decimal: true, unit: "°", tolerance: 0.25 }).done()], `Addiere die drei gegebenen Winkel und dein δ aus Schritt 1.`, GRAD(sum), [W("Summe", "Die vier Winkel addieren.", `${sh.map((x) => `${tn(x)}^{\\circ}`).join("+")}=${tn(sum)}^{\\circ}`)]);
  s2.hintRetry = `Addiere zuerst zwei der Winkel, etwa ${fm(sh[0])} + ${fm(sh[1])}; danach kommen γ und δ dazu.`;
  const optP = ["Ja, die vier Punkte liegen in einer Ebene.", "Nein, die vier Punkte liegen nicht in einer Ebene."];
  const s3 = step("Die Winkelsumme eines ebenen Vierecks ist 360°. Liegen die vier Punkte in einer Ebene?", [{ ...singleFixed(optP.map((t, i) => ({ text: t, message: i === (planar ? 0 : 1) ? undefined : planar ? "Die Winkelsumme ist 360°: Das passt zu einem ebenen Viereck." : `Die Winkelsumme ist nur ${GRAD(sum)}, nicht 360°.`, next: "Vergleiche deine Summe mit 360°.", short: planar ? "Summe 360° passt zu einem ebenen Viereck." : "Die Summe ist kleiner als 360°." })), planar ? 0 : 1) }], `Ist deine Summe genau 360°, liegt ein ebenes Viereck vor. Was folgt sonst?`, optP[planar ? 0 : 1], [W("Vergleich", planar ? "Summe 360°: ebenes Viereck." : "Summe kleiner als 360°: kein ebenes Viereck.", `${tn(sum)}^{\\circ}${planar ? "=" : "\\neq"}360^{\\circ}`)]);
  // mit Ebenenstück nur, wenn das Bild dadurch nicht deutlich unruhiger wird (das Stück erzwingt sonst eine flache Ansicht)
  const figT = quadFig(P, false, false), figP0 = quadFig(P, true, true, planar), figN = quadFig(P, true, false, planar);
  const figP = figP0 && (!figN || figBadness(figP0) <= figBadness(figN) + 10) ? figP0 : null, figS = figP ?? figN;
  // ohne Ebenenstück (fast von der Kante gesehen) entfällt „(blau)“
  if (figS) s3.worked = [...(s3.worked ?? []), Wfig("Kontrolle im Bild", planar ? `D liegt in der Ebene durch A, B und C${figP ? " (blau)" : ""}: Das Viereck ist eben. Dreh das Bild, um es von der Seite zu sehen.` : "D liegt nicht in der Ebene durch A, B und C: Das Lot von D auf die Ebene (orange gestrichelt, Fußpunkt F) zeigt den Abstand – das Viereck ist „verdreht“. Dreh das Bild, um es von der Seite zu sehen.", figS)];
  return { intro: [{ t: "text", parts: ["ABCD ist ein Viereck im Raum. Gegeben sind die Punkte und die Winkel α, β, γ (auf Zehntel gerundet) bei A, B, C."] }, ...ptLines(P.map((p, i) => [vn[i], p] as [string, V3])), ...(figT ? [unkeyed(figT), keyless<Content>({ t: "text", parts: ["Skizze aus einer Blickrichtung, gestrichelt die Lote auf die x₁x₂-Ebene: Ob ABCD eben ist, lässt sich daran nicht ablesen."] })] : []), mt(`\\begin{aligned}${["\\alpha", "\\beta", "\\gamma"].map((g, i) => `&${g}\\ \\text{bei}\\ ${vn[i]}\\colon\\ ${tn(sh[i])}^{\\circ}`).join("\\\\")}\\end{aligned}`)], steps: [s1, s2, s3], context: planar ? "wdrei3-viereck-eben" : "wdrei3-viereck-windschief" };
}
const dreiLv3 = (rng: Rng): Draft | null => (coin(rng) ? isoLv3(rng) : viereckLv3(rng));
reg("vwinkel-dreieck", dreiLv1, dreiLv2, dreiLv3);

// ===========================================================================
// 4. vwinkel-geraden-schnitt

function schnittLv1(rng: Rng): Draft | null {
  const u = quadVec(rng, { dMax: 9, dMin: 3 }), v = quadVec(rng, { dMax: 9, dMin: 3 });
  const info = angInfo(u, v);
  if (info.dot <= 0 || !goodDeg(info.deg, 0.03) || isCollinear(u, v)) return null;
  if (intNorm(u)! * intNorm(v)! > 60) return null;
  const parts = angParts("u", "v", u, v, { greek: "\\varphi" });
  const s1 = dotStep(u, v, "\\vec{u}", "\\vec{v}", parts, { text: "Berechne das Skalarprodukt der Richtungsvektoren." });
  const s2 = prodStep("\\vec{u}", "\\vec{v}", parts);
  const s3 = step(`Berechne den Schnittwinkel φ der beiden Geraden. ${TR}`, [mx().t("\\varphi=").gap(degGap(info.deg, info.cos, { row: 0, supplement: false, g: "φ" })).done()], "Der Schnittwinkel liegt zwischen 0° und 90°. cos(φ) = (u · v) / (|u| · |v|).", GRAD(parts.rounded), [parts.cos, parts.ang]);
  s3.hintRetry = `Setze das Skalarprodukt aus Schritt 1 und das Betragsprodukt aus Schritt 2 in den Bruch für den Kosinus ein.`;
  return { intro: [{ t: "text", parts: ["Die Gerade g hat den Richtungsvektor u, die Gerade h den Richtungsvektor v. Die Geraden schneiden sich."] }, mt(`\\vec{u}=${texVec(u)},\\quad \\vec{v}=${texVec(v)}`)], steps: [s1, s2, s3], context: "wsch1" };
}
function schnittLv2(rng: Rng): Draft | null {
  const u = randV(rng, -4, 4, { maxZeros: 1 }), v = randV(rng, -4, 4, { maxZeros: 1 });
  if (isZeroV(u) || isZeroV(v) || isCollinear(u, v)) return null;
  const info = angInfo(u, v);
  const sq = (n: number) => Math.round(Math.sqrt(n)) ** 2 === n;
  if (info.dot === 0 || sq(info.na) || sq(info.nb) || !goodDeg(info.deg, 0.03) || !goodDeg(180 - info.deg, 0.03)) return null;
  if ((rng() < 0.7) !== info.dot < 0) return null;
  const parts = angParts("u", "v", u, v, { greek: "\\alpha" });
  const phi = info.dot < 0 ? 180 - info.deg : info.deg;
  const s1 = dotStep(u, v, "\\vec{u}", "\\vec{v}", parts, { text: "Berechne das Skalarprodukt der Richtungsvektoren." });
  const s2 = step(`Berechne den Winkel α zwischen den Richtungsvektoren. ${TR}`, [mx().t("\\alpha=").gap(degGap(info.deg, info.cos, { row: 0, supplement: false })).done()], `Teile das Skalarprodukt aus Schritt 1 durch das Produkt der Beträge; dann cos⁻¹.`, GRAD(parts.rounded), [parts.cos, parts.ang]);
  s2.hintRetry = `Bilde zuerst den Nenner: Ziehe die Wurzel aus |u|² und aus |v|² und multipliziere die beiden Längen.`;
  const aR = degRound(info.deg), pR = degRound(phi);
  const wrongs = [aR, degRound(180 - info.deg), degRound(Math.abs(info.deg - 90))].filter((x, i, arr) => arr.indexOf(x) === i);
  const right = `${GRAD(pR)}`;
  const s3 = step("Wie groß ist der Schnittwinkel der beiden Geraden?", [choiceOf(rng, right, wrongs.filter((x) => x !== pR).map((x) => ({ text: GRAD(x), message: info.dot < 0 && x === aR ? "Zwei Geraden schließen den spitzen Winkel ein (höchstens 90°)." : x === aR ? "Dieser Winkel ist schon der spitze: aber nicht diese Zahl." : "Der Schnittwinkel ist α, wenn α spitz ist, sonst 180° − α.", next: "Der Schnittwinkel zweier Geraden ist höchstens 90°.", short: "Der Schnittwinkel ist der spitze der beiden Winkel." })))], "Der Schnittwinkel zweier Geraden ist der spitze der beiden Winkel (höchstens 90°).", right, [W("Schnittwinkel", info.dot < 0 ? "α ist stumpf: Der Schnittwinkel ist 180° − α." : "α ist spitz: Der Schnittwinkel ist α.", info.dot < 0 ? `\\varphi=180^{\\circ}-${tn(aR)}^{\\circ}=${tn(pR)}^{\\circ}` : `\\varphi=\\alpha=${tn(pR)}^{\\circ}`)]);
  return { intro: [{ t: "text", parts: ["Die Gerade g hat den Richtungsvektor u, die Gerade h den Richtungsvektor v. Die Geraden schneiden sich."] }, mt(`\\vec{u}=${texVec(u)},\\quad \\vec{v}=${texVec(v)}`)], steps: [s1, s2, s3], context: info.dot < 0 ? "wsch2-stumpf" : "wsch2-spitz" };
}
function schnittLv3(rng: Rng): Draft | null {
  const ctx = pick(rng, ["wege", "wege", "baender"] as const);
  const planar = ctx === "wege";
  const unit = planar ? "km" : "m";
  const R = planar ? 8 : 10;
  const pt = (): V3 => [randInt(rng, 0, R), randInt(rng, 0, R), planar ? 0 : randInt(rng, 0, 5)];
  const A = pt(), B = pt(), C = pt(), D = pt();
  const u = subV(B, A), v = subV(D, C);
  if (isZeroV(u) || isZeroV(v) || isCollinear(u, v)) return null;
  const info = angInfo(u, v);
  if (info.dot === 0 || !goodDeg(info.deg, 0.03) || !goodDeg(180 - info.deg, 0.03)) return null;
  if ((rng() < 0.5) !== info.dot < 0) return null;
  if (n2V(u) < 9 || n2V(v) < 9) return null;
  const phi = info.dot < 0 ? 180 - info.deg : info.deg;
  const pR = degRound(phi);
  const mkV = (n1: string, n2: string, X: V3, Y: V3) => step(`Bestimme den Richtungsvektor von ${n1} nach ${n2}.`, [vecInput(subV(Y, X), { lead: `${texAB(n1, n2)}=`, trail: `\\,\\text{${unit}}`, wrongs: abWrongs(X, Y, n1, n2) })], `Spitze minus Fuß: Der Pfeil beginnt in ${n1} und endet in ${n2}.`, colTxt(subV(Y, X), unit), [W("Spitze minus Fuß", `Der Pfeil beginnt in ${n1} und endet in ${n2}.`, `${texAB(n1, n2)}=${texCol(Y.map(tn))}\\,\\text{${unit}}-${texCol(X.map(tn))}\\,\\text{${unit}}=${texVec(subV(Y, X), { unit })}`)]);
  const s1 = mkV("A", "B", A, B), s2 = mkV("C", "D", C, D);
  const u2 = `\\text{${unit}}^{2}`;
  const s3 = step("Berechne das Skalarprodukt der beiden Richtungsvektoren.", [mx().t(`${texAB("A", "B")}\\cdot ${texAB("C", "D")}=`).num(info.dot, dotMistakes(u, v), { width: 4, unit: `${unit}²` }).done()], `Multipliziere die x₁-Komponenten von AB und CD, dann die beiden anderen; Einheit ${unit}².`, `${info.dot} ${unit}²`, [W("Skalarprodukt", "Produkte bilden, addieren; die Einheit steht in jeder Zeile.", dotChain("u", "v", u, v, { unit, left: texAB("A", "B"), right: texAB("C", "D") }))]);
  const pF = [0, 1, 2].find((i) => u[i] * v[i] !== 0 && u[i] * v[i] !== info.dot && u[i] !== info.dot && v[i] !== info.dot) ?? [0, 1, 2].find((i) => u[i] * v[i] !== 0 && u[i] * v[i] !== info.dot) ?? [0, 1, 2].find((i) => u[i] * v[i] !== info.dot) ?? 0;
  s3.hintRetry = `Beginne mit ${ptxt(u[pF])} · ${ptxt(v[pF])}; die beiden anderen Produkte kommen dazu. Die Einheit ist ${unit}².`;
  const s4 = step(`Berechne den spitzen Winkel zwischen den Richtungen der beiden Geraden (Schnittwinkel φ). ${TR}`, [mx().t("\\varphi=").gap(degGap(phi, Math.abs(info.cos), { row: 0, supplement: false, g: "φ" })).done()], "Der Schnittwinkel zweier Geraden ist höchstens 90°: Rechne mit dem Betrag des Skalarprodukts.", GRAD(pR), [W("Kosinus", "Mit dem Betrag des Skalarprodukts, damit φ spitz wird.", `\\cos(\\varphi)=\\frac{\\left|${tn(info.dot)}\\,${u2}\\right|}{\\sqrt{${tn(info.na)}\\,${u2}}\\cdot\\sqrt{${tn(info.nb)}\\,${u2}}}=\\frac{${tn(Math.abs(info.dot))}}{\\sqrt{${tn(info.na * info.nb)}}}`), W("Winkel", "cos⁻¹ im Gradmaß, auf Zehntel runden.", `\\varphi\\approx ${tn(pR)}^{\\circ}`)]);
  s4.hintRetry = `Bilde zuerst den Nenner: Ziehe die Wurzel aus |AB|² und aus |CD|² und multipliziere die beiden Längen.`;
  if (info.dot < 0) {
    const g = (s4.content[0] as { slots?: { mistakes?: unknown[] }[] }).slots![0];
    (g.mistakes ??= []).push(pm(info.deg, "Zwei Geraden schließen den spitzen Winkel ein (höchstens 90°).", "Ein negatives Skalarprodukt gibt einen stumpfen Winkel α zwischen den Vektoren; der Schnittwinkel ist 180° − α.", "Rechne 180° − α oder benutze den Betrag des Skalarprodukts.", 0, undefined, "winkel.schnitt-stumpf"));
  }
  const intro: Content[] = ctx === "wege"
    ? [{ t: "text", parts: ["Auf einer Wanderkarte (Koordinaten in km) führt Weg 1 geradlinig von A nach B und Weg 2 geradlinig von C nach D. Wie groß ist der Winkel zwischen den Richtungen der beiden Wege?"] }, mt(`\\begin{aligned}&${texPtU("A", A, unit)},\\quad ${texPtU("B", B, unit)}\\\\&${texPtU("C", C, unit)},\\quad ${texPtU("D", D, unit)}\\end{aligned}`)]
    : [{ t: "text", parts: ["In einer Halle (Koordinaten in m) läuft Band 1 geradlinig von A nach B und Band 2 geradlinig von C nach D. Wie groß ist der Winkel zwischen den Richtungen der beiden Bänder?"] }, mt(`\\begin{aligned}&${texPtU("A", A, unit)},\\quad ${texPtU("B", B, unit)}\\\\&${texPtU("C", C, unit)},\\quad ${texPtU("D", D, unit)}\\end{aligned}`)];
  // Sachskizze: Wege bzw. Bänder als Pfeile; der Winkel erst im Lösungsweg (Richtung von CD an A angetragen)
  const sk = (withAngle: boolean, lots = true) => angleView(r3dTidy({
    points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }, { at: D, label: "D" }],
    segments: [
      { from: A, to: B, arrow: true, color: "g1", label: planar ? "Weg 1" : "Band 1" },
      { from: C, to: D, arrow: true, color: "g2", label: planar ? "Weg 2" : "Band 2" },
      // Runde 5: die Richtung von Band 2 an B angetragen (an A lag sie fast auf Band 2, wenn A nahe bei C oder D liegt)
      ...(withAngle ? [{ from: B, to: addV(B, mulV(v, (info.dot < 0 ? 1 : -1) * Math.sqrt(n2V(u) / n2V(v)) * 0.8)), dashed: true, color: "g2" as const }] : []),
      // Lote auf den Boden (gestrichelt): so ist die Höhe x₃ der Punkte zu lesen
      ...(lots ? [A, B, C, D] : []).filter((p) => p[2] > 0).map((p) => ({ from: p, to: [p[0], p[1], 0] as V3, dashed: true, color: "aux" as const })),
    ],
    // Runde 5: Bogen größer als bisher (ein Viertel von AB), φ damit deutlich neben dem Bogen statt auf der gestrichelten Linie
    ...(withAngle ? { angles: [{ at: B, a: A, b: addV(B, mulV(v, info.dot < 0 ? 1 : -1)), label: "φ", r: 0.26 * Math.sqrt(n2V(u)) }] } : {}),
  }));
  const figT = sk(false) ?? sk(false, false), figS = sk(true) ?? sk(true, false);
  if (figT) intro.push(unkeyed(figT));
  if (figS) s4.worked = [...(s4.worked ?? []), Wfig("Skizze", `Die Richtung von ${info.dot < 0 ? "CD" : "DC"} an B angetragen (gestrichelt): Der spitze Winkel φ zwischen den Richtungen ist der Schnittwinkel.`, figS)];
  const m12 = mergeSteps("Bestimme die Richtungsvektoren von A nach B und von C nach D.", [s1, s2], { inline: true, hint: `Wie kommst du von A nach B und von C nach D? Beginne mit ${tn(B[0])} − ${tn(A[0])}.`, explanation: `AB = ${colTxt(subV(B, A), unit)}, CD = ${colTxt(subV(D, C), unit)}` });
  m12.hintRetry = `Rechne zuerst die x₁-Komponenten: ${fm(B[0])} − ${fm(A[0])} für AB und ${fm(D[0])} − ${fm(C[0])} für CD. Die x₂- und die x₃-Komponente gehst du genauso durch.`;
  return { intro, steps: [m12, s3, s4], context: `wsch3-${ctx}` };
}
const texPtU = (n: string, p: readonly number[], unit: string) => `${n}\\left(${p.map(tn).join("\\,|\\,")}\\right)\\,\\text{${unit}}`;
reg("vwinkel-geraden-schnitt", schnittLv1, schnittLv2, schnittLv3);

// ===========================================================================
// 5. vwinkel-fehlersuche

const ROW_OPTS = ["Zeile 1", "Zeile 2", "Zeile 3"];
function fehlerBase(rng: Rng, o: { dmax?: number } = {}): { a: V3; b: V3; info: ReturnType<typeof angInfo>; da: number; db: number; names: [string, string] } | null {
  const a = quadVec(rng, { dMax: o.dmax ?? 9, dMin: 3 }), b = quadVec(rng, { dMax: o.dmax ?? 9, dMin: 3 });
  const info = angInfo(a, b);
  if (info.dot <= 0 || !goodDeg(info.deg, 0.03) || isCollinear(a, b)) return null;
  const da = intNorm(a)!, db = intNorm(b)!;
  if (da * db > 60 || da * db === info.dot) return null;
  return { a, b, info, da, db, names: pick(rng, NM2) };
}
function fehlerLv1(rng: Rng): Draft | null {
  const base = fehlerBase(rng);
  if (!base) return null;
  const { a, b, info, da, db, names } = base;
  const [na, nb] = names;
  const errRow = randInt(rng, 0, 2);
  const dot = info.dot, den = da * db;
  const ang = (deg: number) => G(deg, { round: 1, show: degRound(deg), unit: "°" });
  const r1 = (d: number) => R(`${V(na)}\\cdot ${V(nb)}`, [G(d)]);
  const r2 = (d: number, nb2: number) => R("\\cos(\\alpha)", ["\\frac{", G(d, { old: true }), "}{", G(da), "\\cdot ", G(nb2), "}"]);
  const r3 = (d: number, dn: number, deg: number) => R("\\alpha", ["\\cos^{-1}\\left(\\frac{", G(d, { old: true }), "}{", G(dn, { old: true }), "}\\right)\\approx ", ang(deg)]);
  const ok = [r1(dot), r2(dot, db), r3(dot, den, info.deg)];
  let lea: RRow[];
  if (errRow === 0) {
    // Skalarprodukt falsch: Vorzeichen/Summe
    const kk = [0, 1, 2].filter((i) => a[i] * b[i] !== 0);
    const wd = dot - 2 * a[kk[0]] * b[kk[0]];
    if (wd <= 0 || wd >= den || wd === dot) return null;
    const wAng = (Math.acos(wd / den) * 180) / Math.PI;
    lea = [r1(wd), r2(wd, db), r3(wd, den, wAng)];
  } else if (errRow === 1) {
    // Nenner: |b|² statt |b|
    const wden = da * db * db;
    if (wden <= dot) return null;
    const wAng = (Math.acos(dot / wden) * 180) / Math.PI;
    lea = [ok[0], r2(dot, db * db), r3(dot, wden, wAng)];
  } else {
    // 180° − α bei positivem Kosinus
    lea = [ok[0], ok[1], r3(dot, den, 180 - info.deg)];
  }
  const why = errRow === 0 ? `Das Skalarprodukt ist falsch: Ein Produkt wurde mit falschem Vorzeichen gerechnet.` : errRow === 1 ? `Im Nenner steht |${nb}|² statt |${nb}|: Der Nenner ist |${na}| · |${nb}|.` : `Der Kosinus ist positiv, also ist α spitz. Hier wurde 180° − α angegeben.`;
  const whyOk = ["Der Ansatz in Zeile 1 stimmt.", "Zeile 2 ist richtig aufgestellt.", "Zeile 3 ist richtig ausgerechnet."];
  const s1 = step("In welcher Zeile steckt der erste Fehler?", [{ ...singleFixed(ROW_OPTS.map((t, i) => ({ text: t, message: i === errRow ? undefined : i < errRow ? whyOk[i] : "Diese Zeile folgt aus der fehlerhaften: Der Fehler steckt früher.", next: "Rechne die Zeilen nacheinander nach.", short: i < errRow ? whyOk[i] : "Das ist ein Folgefehler." })), errRow) }], `Rechne zuerst Zeile 1 mit den Komponenten von ${na} und ${nb} nach; prüfe dann den Nenner und das Vorzeichen von cos(α).`, ROW_OPTS[errRow], [
    W("Fehlerzeile", `In Zeile ${errRow + 1} steckt der erste Fehler. ${why}`, numRowsTex(lea.slice(errRow, errRow + 1), 0, () => `(${errRow + 1})`)),
    W("Richtige Zeile", `So lautet Zeile ${errRow + 1} richtig:`, numRowsTex(ok.slice(errRow, errRow + 1), 0, () => `(${errRow + 1})`)),
  ]);
  void whyOk;
  const s2 = fixRowStep({ ok, lea, errRow, why, hint: `Nimm die Zeile aus Schritt 1 und rechne sie mit den richtigen Werten.` });
  if (errRow === 0) {
    const pfi = [0, 1, 2].find((i) => a[i] * b[i] !== 0) ?? 0;
    s2.hintRetry = `Beginne mit ${ptxt(a[pfi])} · ${ptxt(b[pfi])}; die beiden anderen Produkte kommen dazu.`;
  } else if (errRow === 1) {
    s2.hintRetry = `Der Betrag von ${na} ist ${fm(da)}; diesen Teil hat Lea richtig. Für ${nb} ziehst du die Wurzel aus ${fm(info.nb)}.`;
  } else {
    s2.hintRetry = `Bilde zuerst den Bruch aus Skalarprodukt und Betragsprodukt. Den Winkelwert rechnest du danach selbst aus.`;
  }
  return { intro: [{ t: "text", parts: [`Lea berechnet den Winkel zwischen den Vektoren ${na} und ${nb}. Eine Zeile ihrer Rechnung enthält einen Fehler.`] }, mt(`${V(na)}=${texVec(a)},\\quad ${V(nb)}=${texVec(b)}`), rowsContent(lea)], steps: [s1, s2], context: `wfehler1-z${errRow + 1}` };
}
function fehlerLv2(rng: Rng): Draft | null {
  const kind = pick(rng, ["rad", "vorz", "nenner"] as const);
  for (let t = 0; t < 400; t++) { const d = fehlerLv2T(rng, kind); if (d) return d; }
  return null;
}
function fehlerLv2T(rng: Rng, kind: "rad" | "vorz" | "nenner"): Draft | null {
  const base = fehlerBase(rng);
  if (!base) return null;
  const { a, b, info, da, db, names } = base;
  const [na, nb] = names;
  const dot = info.dot, den = da * db;
  const rad = (info.deg * Math.PI) / 180;
  const radR = Math.round(rad * 10) / 10;
  const q1 = (d: number) => R(`${V(na)}\\cdot ${V(nb)}`, [G(d)]);
  const q2 = (sep: string, v: number) => R(`\\left|${V(na)}\\right|\\cdot\\left|${V(nb)}\\right|`, [G(da), sep, G(db), "=", G(v)]);
  const q3 = (d: number, dn: number, last: RG) => R("\\alpha", ["\\cos^{-1}\\left(\\frac{", G(d, { old: true }), "}{", G(dn, { old: true }), "}\\right)", ...(last.unit === "°" ? ["\\approx "] : ["="]), last]);
  const ang = (deg: number) => G(deg, { round: 1, show: degRound(deg), unit: "°" });
  const ok = [q1(dot), q2("\\cdot ", den), q3(dot, den, ang(info.deg))];
  let lea: RRow[], msg: string, errRow: number;
  const opts = ["Der Taschenrechner steht im Bogenmaß.", "Das Skalarprodukt wurde falsch berechnet.", "Das Produkt der Beträge ist falsch."];
  let rightIdx: number;
  if (kind === "rad") {
    lea = [ok[0], ok[1], q3(dot, den, G(radR, { show: radR }))];
    rightIdx = 0; errRow = 2; msg = `Der Rechner liefert ${fm(radR)}: Im Bogenmaß liegen die Werte von cos⁻¹ zwischen 0 und 3,14.`;
    if (Math.abs(rad - info.deg) < 0.5) return null;
  } else if (kind === "vorz") {
    const kk = [0, 1, 2].filter((i) => a[i] * b[i] !== 0);
    const wd = dot - 2 * a[kk[0]] * b[kk[0]];
    if (wd === dot || wd <= 0 || wd >= den) return null;
    const wAng = (Math.acos(wd / den) * 180) / Math.PI;
    lea = [q1(wd), ok[1], q3(wd, den, ang(wAng))];
    rightIdx = 1; errRow = 0; msg = "Das Skalarprodukt stimmt nicht.";
  } else {
    const wden = da + db;
    if (wden === den || wden <= dot) return null;
    const wAng = (Math.acos(dot / wden) * 180) / Math.PI;
    lea = [ok[0], q2("+", wden), q3(dot, wden, ang(wAng))];
    rightIdx = 2; errRow = 1; msg = "Die Beträge werden multipliziert, nicht addiert.";
  }
  const shownTxt = kind === "rad" ? fm(radR) : (numRowsTex([lea[2]]).match(/approx ([\d{},]+)/)?.[1] ?? "").replace("{,}", ",");
  const why: Record<number, string> = { 0: kind === "rad" ? "Der Wert in Zeile 3 ist so klein, weil der Rechner im Bogenmaß rechnet (cos⁻¹ liefert dann Werte zwischen 0 und 3,14)." : `Der Wert in Zeile 3 (${shownTxt}°) ist ein plausibler Winkel in Grad; im Bogenmaß käme eine Zahl unter 3,2 heraus.`, 1: "Das Skalarprodukt in Zeile 1 stimmt: Prüfe es nach.", 2: "Das Produkt der Beträge in Zeile 2 stimmt: Prüfe es nach." };
  const stepOpts = opts.map((t, i) => ({ text: t, message: i === rightIdx ? undefined : why[i], next: "Rechne die Zeilen nacheinander nach.", short: why[i] }));
  const lbl = () => `(${errRow + 1})`;
  const s1 = step("Welcher Fehler steckt in der Rechnung?", [{ ...singleFixed(stepOpts, rightIdx) }], `Prüfe die Zeilen: Passt der Winkel zur Größenordnung, und steht der Rechner auf DEG?`, opts[rightIdx], [W("Fehler", msg, numRowsTex(lea.slice(errRow, errRow + 1), 0, lbl))]);
  const s2 = fixRowStep({ ok, lea, errRow, why: msg, hint: kind === "rad" ? `Nimm cos⁻¹ vom Bruch aus Zeile 3; der Rechner muss auf DEG stehen.` : `Rechne die Zeile aus Schritt 1 mit den richtigen Werten.` });
  if (kind === "rad") {
    const g = (s2.content[0] as { slots?: { mistakes?: unknown[] }[] }).slots![0];
    (g.mistakes ??= []).unshift(pm(rad, "Das ist der Wert in Bogenmaß. Stelle den Rechner auf Grad (DEG).", "Winkel in Grad liegen zwischen 0 und 180.", "Stelle auf DEG um.", 0, undefined, "winkel.bogenmass"));
  }
  if (kind === "rad") {
    s2.hintRetry = `Wandle zuerst den Bruch aus Zeile 3 in eine Dezimalzahl um. Prüfe dann, ob dein Rechner auf Grad (DEG) steht.`;
  } else if (kind === "vorz") {
    const pfi = [0, 1, 2].find((i) => a[i] * b[i] !== 0) ?? 0;
    s2.hintRetry = `Beginne mit ${ptxt(a[pfi])} · ${ptxt(b[pfi])}; die beiden anderen Produkte kommen dazu.`;
  }
  return { intro: [{ t: "text", parts: [`Aylin berechnet den Winkel zwischen den Vektoren ${na} und ${nb}. Ihr Ergebnis kommt ihr seltsam vor.`] }, mt(`${V(na)}=${texVec(a)},\\quad ${V(nb)}=${texVec(b)}`), rowsContent(lea)], steps: [s1, s2], context: `wfehler2-${kind}` };
}
function fehlerLv3(rng: Rng): Draft | null {
  const base = fehlerBase(rng);
  if (!base) return null;
  const { a, b, info, da, db, names } = base;
  void da; void db;
  const [na, nb] = names;
  const rad = Math.round(((info.deg * Math.PI) / 180) * 10) / 10;
  const cosV = Math.round(info.cos * 100) / 100;
  const supp = degRound(180 - info.deg);
  const right = degRound(info.deg);
  if (Math.abs(rad - cosV) < 0.05 || rad < 0.3) return null;
  const reasons = ["Der Taschenrechner steht im Bogenmaß.", "cos(α) wurde als Winkel angegeben.", "Der Ergänzungswinkel 180° − α wurde angegeben.", "Alle Rechenschritte sind richtig."];
  const answers: [string, number][] = [[`α = ${fm(rad)}°`, 0], [`α = ${fm(cosV)}°`, 1], [`α = ${fm(supp)}°`, 2], [`α = ${fm(right)}°`, 3]];
  const persons = shuffle(rng, ["Lea", "Tom", "Aylin", "Jonas", "Mia", "Ole"]).slice(0, 3);
  const chosen = shuffle(rng, [0, 1, 2]).slice(0, 2);
  const used = [...chosen, 3];
  const order = shuffle(rng, used);
  const left = order.map((k, i) => `${persons[i]}: ${answers[k][0]}`);
  // rechte Seite: alle vier Gründe, gemischt
  const rightList = shuffle(rng, reasons.map((t, i) => ({ t, i })));
  const mcAnswer = order.map((k) => rightList.findIndex((r) => r.i === k));
  const mistakes: { left: number; right: number; message: string; next?: string; short?: string }[] = [];
  order.forEach((k, li) => {
    rightList.forEach((r, ri) => {
      if (r.i === k) return;
      const msg = k === 3 ? "Dieses Ergebnis ist richtig: Es passt zu cos⁻¹ der richtigen Rechnung." : r.i === 3 ? "Das Ergebnis passt nicht zu einer richtigen Rechnung." : `Das Ergebnis hat die Größenordnung eines anderen Fehlers: ${k === 0 ? "ein Wert unter 3 gehört zum Bogenmaß" : k === 1 ? "ein Wert zwischen 0 und 1 ist ein Kosinus" : "der Ergänzungswinkel ist 180° − α"}.`;
      mistakes.push({ left: li, right: ri, message: k === 3 ? "Dieses Ergebnis ist richtig: Rechner und Rechnung stimmen." : msg, next: "Vergleiche das Ergebnis mit der richtigen Größenordnung (spitzer Winkel in Grad).", short: msg });
    });
  });
  const s1 = step("Drei Schülerinnen und Schüler haben denselben Winkel berechnet. Ordne jedem Ergebnis den passenden Fehler zu.", [{ t: "match", left, right: rightList.map((r) => r.t), answer: mcAnswer, mistakes: mistakes.slice(0, 60) }], `Winkel in Grad liegen zwischen 0 und 180, ein Kosinus zwischen −1 und 1. Was passt?`, left.map((l, i) => `${l} → ${rightList[mcAnswer[i]].t}`).join("; "), [W("Größenordnungen", "Im Bogenmaß ist der Wert klein; ein Kosinus liegt zwischen 0 und 1; bei positivem Skalarprodukt ist der Winkel spitz.", `\\cos(\\alpha)=${tn(cosV)}\\ \\Rightarrow\\ \\alpha=\\cos^{-1}\\left(${tn(cosV)}\\right)\\approx ${tn(right)}^{\\circ}`)]);
  const sup = degRound(180 - info.deg);
  const s2 = step(`Der Vektor ${nb} wird umgedreht. Wie groß ist der Winkel zwischen ${na} und −${nb}? ${TR}`, [mx().t("\\beta=").num(180 - info.deg, [pm(info.deg, "Das ist der Winkel zwischen den ursprünglichen Vektoren; ein Gegenvektor ergänzt ihn zu 180°.", "Mit genau einem Gegenvektor wird aus α der Winkel 180° − α.", "Ziehe den richtigen Winkel aus Schritt 1 von 180° ab.", 0, undefined, "winkel.ergaenzung-fehlt")], { round: 1, width: 5, unit: "°" }).done()], "Dreht man einen Vektor um, wird aus α der Winkel 180° − α.", GRAD(sup), [W("Gegenvektor", "Der Winkel wird zu 180° − α.", `\\beta=180^{\\circ}-${tn(right)}^{\\circ}=${tn(sup)}^{\\circ}`)]);
  return { intro: [{ t: "text", parts: [`Der Winkel α zwischen den Vektoren ${na} und ${nb} soll auf Zehntel genau berechnet werden. Das Skalarprodukt ist positiv.`] }, mt(`${V(na)}=${texVec(a)},\\quad ${V(nb)}=${texVec(b)}`)], steps: [s1, s2], context: `wfehler3-${order.join("")}` };
}
reg("vwinkel-fehlersuche", fehlerLv1, fehlerLv2, fehlerLv3);
void subTxt; void normV; void permSign; void sqSumTex; void crossV; void addV;
export type { Wrong };
