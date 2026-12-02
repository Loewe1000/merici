// Jahrgang 12/13 · Kapitel 5.6/5.8/Streifzug (Datei k12-k5c): lage-sachkontext, skalar-mittelsenkrechte, vekanw-warenliste.
// Siehe scratchpad q/DESIGN-KAP5.md. Einheiten in jeder Lösungswegzeile (Sachaufgaben), Formeln als Formel-Baustein.

import type { BlockDef, Content, Rng } from "../types";
import {
  N, addV, cl, fm, mt, mulV, mx, pick, randInt, randV, retry, shuffle, step, subV, tn, tp, texVec, ptInput, isZeroV, quadVec, nearHalf, text, isCollinear, n2V, midV, type V3,
} from "./util-k12-k5";
import { gcd } from "./util-f7-k3b";
import { coordPlane, r3dTidy, type LineSpec } from "./util-k12-k5r3d";
import { Wfig, unkeyed } from "./util-k12-k5s";
import {
  W, ROWN, mergeSteps, regIn, rTex, rP, lin2Tex, mis, misList, twoFixed, lageChoice, LAGE_TXT, lageFormula, permPair, kindOf, rTxt, rFrac, fracSlot, type Draft,
} from "./util-k12-k5c";
import { solveW, paraWrongs, type Names } from "./util-k12-k5c-lgs";
import type { Row } from "./util-k12-k5c";

export const sachBlocks: BlockDef[] = [];
const reg = regIn(sachBlocks);
/** Zahl im Tipp: Negatives in Klammern, sonst Klartext */
const pf = (x: number): string => (x < 0 ? `(${fm(x)})` : fm(x));
/** Zahlen, die rTxt zeigt: bei Brüchen zusätzlich Zähler und Nenner */
const txtVals = (x: number): number[] => (Number.isInteger(x) ? [x] : rFrac(x));
/** true, wenn eine Zahl im Tipp den gesuchten Wert verrät */
const showsAnswer = (answers: readonly number[], ...shown: number[]): boolean =>
  shown.some((s) => txtVals(s).some((v) => answers.some((a) => cl(v) === cl(a))));

// ===========================================================================
// 1. lage-sachkontext

interface Sk { id: string; plural: string; name: string; unit: string; tu: string; hi: [number, number, number]; lo: [number, number, number]; axes: string }
const SKS: Sk[] = [
  { id: "drohne", plural: "Zwei Drohnen", name: "Drohne", unit: "m", tu: "s", hi: [120, 120, 100], lo: [0, 0, 10], axes: "x₁ und x₂ geben die Lage am Boden an, x₃ die Höhe" },
  { id: "haken", plural: "Zwei Lasthaken", name: "Lasthaken", unit: "m", tu: "s", hi: [60, 60, 50], lo: [0, 0, 5], axes: "x₁ und x₂ geben die Lage auf der Baustelle an, x₃ die Höhe" },
  { id: "roboter", plural: "Zwei Tauchroboter", name: "Roboter", unit: "m", tu: "min", hi: [150, 150, 60], lo: [0, 0, 5], axes: "x₁ und x₂ geben die Lage im Becken an, x₃ die Höhe über dem Grund" },
];
const inBox = (sk: Sk, p: readonly number[]): boolean => p.every((x, i) => x >= sk.lo[i] && x <= sk.hi[i]);
const vel = (sk: Sk) => `\\frac{\\text{${sk.unit}}}{\\text{${sk.tu}}}`;
/** Bahn x(t) = p + t · u mit Einheiten */
const bahn = (sk: Sk, nm: string, p: readonly number[], u: readonly number[], par: string): string => `\\vec{x}_{${nm}}=${texVec(p)}\\,\\text{${sk.unit}}+${par}\\cdot ${texVec(u)}\\,${vel(sk)}`;
/** Zeile des Gleichungssystems mit Einheiten (kurz): a m/s · r + b m/s · s = c m */
function rowU(sk: Sk, row: Row, nm: Names, i: number): string {
  const un = `\\,\\text{${sk.unit}/${sk.tu}}`;
  const term = (c: number, v: string, first: boolean) => (c === 0 ? "" : `${c < 0 ? "-" : first ? "" : "+"}${tn(Math.abs(c))}${un}\\cdot ${v}`);
  const t1 = term(row.a, nm[0], true), t2 = term(row.b, nm[1], t1 === "");
  return `\\text{${ROWN[i]}}:\\ ${t1 + t2 || "0"}\\\\&\\phantom{\\text{${ROWN[i]}}:\\ }=${tn(row.c)}\\,\\text{${sk.unit}}`;
}
const aln = (rows: string[]): string => `\\begin{aligned}${rows.map((r) => `&${r}`).join("\\\\")}\\end{aligned}`;
const speedVec = (rng: Rng, lo: number, hi: number): V3 => quadVec(rng, { dMin: lo, dMax: hi });

/**
 * Sachskizze der Bahnen (F184): Boden bzw. Grund (x₃ = 0) als Ebenenstück, Startpunkte A₁, A₂ mit Lot (Höhe), die Bahnen als
 * Geraden mit Pfeil in Bewegungsrichtung; Sachmaße verkleinert, ohne Zahlen an den Achsen, drehbar. Gemeinsame Punkte
 * (Schnitt- bzw. Treffpunkt) nur im Lösungsweg markiert.
 */
function bahnFig(sk: Sk, lines: LineSpec[], pts: { at: V3; label: string; hot?: boolean }[]) {
  const ends = lines.flatMap((l) => l.ts.map((t) => addV(l.p, mulV(l.u, t)) as V3));
  const all = [...ends, ...pts.map((p) => p.at)];
  return r3dTidy({
    // Rand im Verhältnis zur Szene (Sachmaße werden danach verkleinert): Punkte nicht auf der Kante des Bodens; Runde 3:
    // breiterer Rand, damit der Name „Boden“ in einer freien Ecke steht (nicht unter einem Lot)
    planes: [coordPlane(2, all.map((p) => [p[0], p[1], 0]), "aux", sk.id === "roboter" ? "Grund" : "Boden", Math.max(1, 0.22 * Math.max(...all.flatMap((p) => [Math.abs(p[0]), Math.abs(p[1])]))))],
    lines: lines.map((l) => ({ ...l, arrow: true })),
    points: pts.map((p) => ({ at: p.at, label: p.label, ...(p.hot ? { color: "g2" as const } : {}) })),
    segments: pts.filter((p) => p.at[2] > 0).map((p) => ({ from: p.at, to: [p.at[0], p.at[1], 0] as V3, dashed: true, color: "aux" as const })),
  }, { fit: 6 });
}
const A12 = (p: V3, q: V3) => [{ at: p, label: "A₁" }, { at: q, label: "A₂" }];

function skLv1(rng: Rng): Draft | null {
  const sk = pick(rng, SKS);
  const same = rng() < 0.35;
  const f = pick(rng, [2, -1, 3, 2, -2]);
  const u = speedVec(rng, 3, 7);
  const v = mulV(u, f) as V3;
  const p = [randInt(rng, 2, 10) * 5, randInt(rng, 2, 10) * 5, randInt(rng, 4, 14) * 5] as V3;
  let q: V3;
  if (same) q = addV(p, mulV(u, pick(rng, [-3, -2, 2, 3, 4]))) as V3;
  else { const e = retry(() => { const x = randV(rng, -6, 6).map((k) => k * 5) as V3; return isZeroV(x) || isCollinear(x, u) ? null : x; }); q = addV(p, e) as V3; }
  if (!inBox(sk, p) || !inBox(sk, q)) return null;
  const kind = kindOf({ p, u, q, v });
  if (kind !== (same ? "identisch" : "parallel")) return null;
  const k0 = u.findIndex((x) => x !== 0);
  const f1 = mx().t(`\\begin{aligned}&${tn(v[k0])}\\,${vel(sk)}=f\\cdot ${tp(u[k0])}\\,${vel(sk)}\\\\&\\Rightarrow\\ f=`);
  fracSlot(f1, f);
  f1.t("\\end{aligned}");
  const intro: Content[] = [text(`${sk.plural} bewegen sich geradlinig. ${sk.axes}; Ort in ${sk.unit}, Zeit in ${sk.tu}.`), mt(bahn(sk, "1", p, u, "t")), mt(bahn(sk, "2", q, v, "s"))];
  const s1 = {
    ...step(`Bestimme den Faktor f mit v = f · u. Nimm die ${["erste", "zweite", "dritte"][k0]} Zeile.`, [f1.done()], `In Zeile ${ROWN[k0]} stehen ${tn(v[k0])} und ${pf(u[k0])} als Geschwindigkeiten. Wie bekommst du f?`, `f = ${rTxt(f)}`, [
      W(`Zeile ${ROWN[k0]}`, "Geschwindigkeiten vergleichen.", `\\vec{v}=f\\cdot\\vec{u}\\ \\Rightarrow\\ \\text{${ROWN[k0]}}:\\ ${tn(v[k0])}\\,${vel(sk)}=f\\cdot ${tp(u[k0])}\\,${vel(sk)}\\ \\Rightarrow\\ f=${rTex(f)}`),
    ]),
    ...(f === u[k0] || f === v[k0] ? {} : { hintRetry: `In Zeile ${ROWN[k0]} rechnest du f = ${pf(v[k0])} : ${pf(u[k0])}. Teile die Geschwindigkeit von v durch die von u.` }),
  };
  const s2 = step("Wie liegen die Bahnen der beiden Objekte zueinander?", [lageChoice(rng, kind, { obj: true })], `Startet Bahn 2 bei (${q.map(fm).join(" | ")}) auf Bahn 1 oder daneben?`, LAGE_TXT[kind], [
    W("Lage", same ? "Kollineare Richtungen, der Startpunkt liegt auf der Bahn des ersten Objekts." : "Kollineare Richtungen, der Startpunkt liegt nicht auf der Bahn des ersten Objekts.", lageFormula("\\text{Bahn 1}", "\\text{Bahn 2}", kind)),
  ]);
  const opts: [string, string] = ["Ja", "Nein"];
  const s3 = step("Können die beiden Objekte auf diesen Bahnen zusammenstoßen?", [twoFixed(opts, same ? 0 : 1, same ? "Die Bahnen fallen zusammen: Die Objekte können sich treffen, wenn sie gleichzeitig am selben Ort sind." : "Verschiedene parallele Bahnen haben keinen gemeinsamen Punkt: Ein Zusammenstoß ist nicht möglich.", { next: "Zusammenstoßen können sie nur an einem gemeinsamen Punkt der Bahnen.", short: same ? "Gemeinsame Bahn." : "Kein gemeinsamer Punkt." })], "Haben die beiden Bahnen einen gemeinsamen Punkt? Vergleiche die Startpunkte.", same ? "Ja" : "Nein", [
    W("Folgerung", same ? "Gemeinsame Bahn: Ein Zusammenstoß hängt nur noch vom Zeitpunkt ab." : "Keine gemeinsamen Punkte: kein Zusammenstoß.", same ? "\\text{möglich}" : "\\text{nicht möglich}"),
  ]);
  // Lösungsweg (in der Aufgabe sähe man, ob die Bahnen zusammenfallen)
  const span = Math.max(4, ...[0, 1, 2].map((i) => Math.abs((q[i] - p[i]) / (u[i] || 1))));
  const fig1 = bahnFig(sk, [
    { p, u, ts: [-2, span + 2], color: "g1", label: "1" },
    { p: q, u: v, ts: [-2 / Math.abs(f), 4 / Math.abs(f)], color: "g2", label: "2", ...(same ? { dashed: true } : {}) },
  ], A12(p, q));
  if (fig1) s2.worked = [...(s2.worked ?? []), Wfig("Kontrolle im Bild", same ? "Beide Bahnen liegen auf derselben Geraden (Bahn 2 gestrichelt); A₁ und A₂ sind die Startpunkte." : "Die Bahnen sind parallel und verschieden; A₁ und A₂ sind die Startpunkte. Dreh das Bild, um es von allen Seiten zu sehen.", fig1)];
  return { intro, steps: [s1, s2, s3], context: `sk1-${sk.id}-${same ? "ident" : "par"}` };
}

/** Bahnen schneiden sich in S; Parameter r, s = Zeitpunkte, an denen die Objekte in S sind */
function skCross(rng: Rng, sk: Sk): { p: V3; u: V3; q: V3; v: V3; S: V3; r: number; s: number } | null {
  const S = [randInt(rng, 4, 16) * 5, randInt(rng, 4, 16) * 5, randInt(rng, 4, 12) * 5] as V3;
  const same = rng() < 0.45;
  const r = randInt(rng, 5, 15);
  const s = same ? r : retry(() => { const x = randInt(rng, 4, 16); return x !== r ? x : null; });
  const u = speedVec(rng, 3, 7), v = speedVec(rng, 3, 7);
  if (isCollinear(u, v)) return null;
  const p = subV(S, mulV(u, r)) as V3, q = subV(S, mulV(v, s)) as V3;
  if (!inBox(sk, p) || !inBox(sk, q) || !inBox(sk, S)) return null;
  return { p, u, q, v, S, r, s };
}
function skLv2(rng: Rng): Draft | null {
  const sk = pick(rng, SKS);
  const c0 = skCross(rng, sk);
  if (!c0) return null;
  const a = permPair(rng, c0);
  const nm: Names = ["r", "s"];
  const rows: Row[] = [0, 1, 2].map((i) => ({ a: a.u[i], b: cl(-a.v[i]), c: cl(a.q[i] - a.p[i]) }));
  const det = (i: number, j: number) => rows[i].a * rows[j].b - rows[j].a * rows[i].b;
  const pairs = shuffle(rng, [[0, 1], [0, 2], [1, 2]]).filter(([i, j]) => det(i, j) !== 0);
  if (pairs.length < 3) return null;
  const [iA, iB] = pairs[0];
  const iC = [0, 1, 2].find((x) => x !== iA && x !== iB)!;
  const intro: Content[] = [text(`${sk.plural} bewegen sich geradlinig. ${sk.axes}; Ort in ${sk.unit}, Zeit in ${sk.tu}. Die Bahnen schneiden sich in einem Punkt S.`), mt(bahn(sk, "1", a.p, a.u, "r")), mt(bahn(sk, "2", a.q, a.v, "s")), mt(`\\begin{aligned}${[0, 1, 2].map((i) => `&${rowU(sk, rows[i], nm, i)}`).join("\\\\")}\\end{aligned}`)];
  const mkT = (which: "r" | "s") => {
    const val = which === "r" ? c0.r : c0.s, other = which === "r" ? c0.s : c0.r;
    const f = mx().t(`${which}=`).gap(N(val, misList(val, paraWrongs(val, other, which, which === "r" ? "s" : "r")), { width: 3, unit: sk.tu }));
    return step(`Bestimme ${which} aus den Zeilen ${ROWN[iA]} und ${ROWN[iB]}. ${which === "r" ? "Das ist der Zeitpunkt, zu dem das erste Objekt in S ist." : "Das ist der Zeitpunkt, zu dem das zweite Objekt in S ist."}`, [f.done()], `In Zeile ${ROWN[iA]} stehen r und s mit Faktoren. Wie entfernst du einen der beiden Parameter?`, `${which} = ${fm(val)} ${sk.tu}`, solveW(rows, iA, iB, c0.r, c0.s, nm));
  };
  const sP = {
    ...step(`Berechne den Schnittpunkt S der Bahnen (Ort in ${sk.unit}).`, [ptInput(a.S, { name: "S", unit: sk.unit, wrongs: [{ v: addV(a.q, mulV(a.v, c0.r)), message: "r gehört zur Bahn des ersten Objekts." }, { v: a.p, message: "Das ist der Startpunkt des ersten Objekts. Setze den Zeitpunkt ein." }] })], `Setz deinen Zeitpunkt in die erste Zeile von Bahn 1 ein. Welchen Ort erhältst du?`, `S(${a.S.map(fm).join(" | ")}) ${sk.unit}`, [
      W("Einsetzen", "Zeitpunkt in die Bahn einsetzen, Einheiten mitführen.", `\\overrightarrow{OS}=${texVec(a.p)}\\,\\text{${sk.unit}}+${tn(c0.r)}\\,\\text{${sk.tu}}\\cdot ${texVec(a.u)}\\,${vel(sk)}=${texVec(a.S)}\\,\\text{${sk.unit}}`),
    ]),
    ...(showsAnswer(a.S, c0.r, a.p[0], a.u[0]) ? {} : { hintRetry: `Ersetze r durch ${rTxt(c0.r)}: In der ersten Zeile von Bahn 1 steht dann ${pf(a.p[0])} + ${rTxt(c0.r)} · ${pf(a.u[0])}.` }),
  };
  const meet = c0.r === c0.s;
  const sFin = step(`Treffen sich die beiden Objekte in S?`, [twoFixed(["Ja", "Nein"], meet ? 0 : 1, meet ? `Beide sind nach ${fm(c0.r)} ${sk.tu} in S.` : `Das erste Objekt ist nach ${fm(c0.r)} ${sk.tu} in S, das zweite nach ${fm(c0.s)} ${sk.tu}: nicht gleichzeitig.`, { next: "Vergleiche die beiden Zeitpunkte.", short: meet ? "Gleiche Zeitpunkte." : "Verschiedene Zeitpunkte." })], "Vergleiche die 2 Zeitpunkte r und s: Sind sie gleich?", meet ? "Ja" : "Nein", [
    W("Vergleich", meet ? "Gleicher Zeitpunkt in S: Sie treffen sich." : "Verschiedene Zeitpunkte: Sie sind nie zugleich in S.", `r=${tn(c0.r)}\\,\\text{${sk.tu}},\\quad s=${tn(c0.s)}\\,\\text{${sk.tu}}\\quad\\Rightarrow\\quad r${meet ? "=" : "\\neq "}s`),
  ]);
  void iC;
  // Skizze: Bahnen mit Startpunkten; S erst im Lösungsweg markiert
  const rr = Math.max(c0.r, c0.s) + 3;
  const bl = (): LineSpec[] => [{ p: a.p, u: a.u, ts: [0, rr], color: "g1", label: "1" }, { p: a.q, u: a.v, ts: [0, rr], color: "g2", label: "2" }];
  // Aufgabe: nur der Anfang der Bahnen (Richtung), sie kreuzen sich im Bild noch nicht – S zeigt erst der Lösungsweg
  const lead = Math.max(0.85 * Math.min(c0.r, c0.s) - 0.6, 0.45 * Math.min(c0.r, c0.s)); // das Bild verlängert die Stücke um 0,6
  const figT = bahnFig(sk, [{ p: a.p, u: a.u, ts: [0, lead], color: "g1", label: "1" }, { p: a.q, u: a.v, ts: [0, lead], color: "g2", label: "2" }], A12(a.p, a.q)), figS = bahnFig(sk, bl(), [...A12(a.p, a.q), { at: a.S, label: "S", hot: true }]);
  if (figT) intro.push(unkeyed(figT));
  if (figS) sP.worked = [...(sP.worked ?? []), Wfig("Skizze", "Die beiden Bahnen schneiden sich in S.", figS)];
  return { intro, steps: [mergeSteps(`Bestimme r und s aus den Zeilen ${ROWN[iA]} und ${ROWN[iB]}. r ist der Zeitpunkt, zu dem das erste Objekt in S ist, s der Zeitpunkt des zweiten.`, [mkT("r"), mkT("s")], { inline: true, hint: `In Zeile ${ROWN[iA]} stehen r und s mit Faktoren. Wie entfernst du einen der beiden Parameter?`, explanation: `r = ${fm(c0.r)} ${sk.tu}, s = ${fm(c0.s)} ${sk.tu}`, worked: mkT("r").worked, rowMap: (_p, r) => r }), sP, sFin], context: `sk2-${sk.id}-${meet ? "treffen" : "zeit"}` };
}

function skLv3(rng: Rng): Draft | null {
  const sk = pick(rng, SKS);
  const u = speedVec(rng, 3, 7), v = speedVec(rng, 3, 7);
  const w = subV(u, v) as V3;
  if (isZeroV(w)) return null;
  const t0 = randInt(rng, 4, 14);
  const p1 = [randInt(rng, 4, 16) * 5, randInt(rng, 4, 16) * 5, randInt(rng, 3, 12) * 5] as V3;
  const meetWanted = rng() < 0.6;
  let p2 = addV(p1, mulV(w, t0)) as V3;
  if (!meetWanted) { const k = randInt(rng, 0, 2); p2 = [...p2] as V3; p2[k] = cl(p2[k] + pick(rng, [-15, -10, -5, 5, 10, 15])); }
  const perm = shuffle(rng, [0, 1, 2]);
  const P1 = perm.map((i) => p1[i]) as V3, P2 = perm.map((i) => p2[i]) as V3, U = perm.map((i) => u[i]) as V3, Vv = perm.map((i) => v[i]) as V3, Wv = subV(U, Vv) as V3;
  if (Wv[0] === 0) return null;
  if (!inBox(sk, P1) || !inBox(sk, P2)) return null;
  const rel = subV(P2, P1) as V3; // t·w = rel
  const tMeet = cl(rel[0] / Wv[0]);
  if (!Number.isInteger(tMeet) || tMeet <= 0) return null;
  const meets = [1, 2].every((i) => Math.abs(rel[i] - tMeet * Wv[i]) < 1e-9);
  if (meets !== meetWanted) return null;
  const intro: Content[] = [text(`${sk.plural} starten zugleich und bewegen sich geradlinig. ${sk.axes}; Ort in ${sk.unit}, Zeit t in ${sk.tu}.`), mt(bahn(sk, "1", P1, U, "t")), mt(bahn(sk, "2", P2, Vv, "t"))];
  const jRetry = [0, 1, 2].find((i) => !showsAnswer(Wv, U[i], Vv[i]));
  const s1 = {
    ...step("Die Objekte treffen sich, wenn x₁(t) = x₂(t) gilt. Bestimme den Vektor u − v der Geschwindigkeiten.", [mx().t("\\vec{u}-\\vec{v}=").col(Wv, { wrongs: [{ v: addV(U, Vv), message: "Das ist die Summe. Gesucht ist die Differenz u − v." }, { v: subV(Vv, U), message: "Das ist v − u. Die Reihenfolge ist wichtig: u − v." }], width: 3 }).t(`\\,${vel(sk)}`).done()], `Bilde die Differenz u − v zeilenweise: Welche Komponenten bekommst du?`, colTxt(Wv, `${sk.unit}/${sk.tu}`), [
      W("Differenz", "Zeile für Zeile subtrahieren, Einheit mitführen.", `\\vec{u}-\\vec{v}=${texVec(U)}\\,${vel(sk)}-${texVec(Vv)}\\,${vel(sk)}=${texVec(Wv)}\\,${vel(sk)}`),
    ]),
    ...(jRetry === undefined ? {} : { hintRetry: `Rechne zuerst die ${["erste", "zweite", "dritte"][jRetry]} Komponente ${pf(U[jRetry])} − ${pf(Vv[jRetry])}. Die anderen beiden gehst du genauso durch.` }),
  };
  const f2 = mx().t(`\\begin{aligned}&\\text{I}:\\ ${tn(Wv[0])}\\,${vel(sk)}\\cdot t=${tn(rel[0])}\\,\\text{${sk.unit}}\\\\&\\Rightarrow\\ t=`).gap(N(tMeet, misList(tMeet, [mis(rel[0], "Teile noch durch die Geschwindigkeit.", "Löse die Gleichung nach t.", 0, "sk3.nicht-geteilt", { why: `Die Geschwindigkeitsdifferenz ist ${tn(Wv[0])} ${sk.unit}/${sk.tu}: Die Strecke wird durch sie geteilt.`, tag: "Nicht geteilt", rule: "t = Strecke : Geschwindigkeitsdifferenz.", short: `Richtig: t = ${fm(tMeet)} ${sk.tu}` }), mis(-tMeet, "Prüfe das Vorzeichen.", "Der Zeitpunkt aus Zeile I.", 0, "sk3.vz", { why: "Beim Umstellen wurde das Vorzeichen nicht übernommen: Die Zeit ist positiv.", tag: "Vorzeichen", rule: "Beim Umstellen wechselt das Vorzeichen.", short: `Richtig: t = ${fm(tMeet)} ${sk.tu}` })]), { width: 3, unit: sk.tu })).t("\\end{aligned}");
  const s2 = {
    ...step("Setze die Orte gleich: x₁(t) = x₂(t). Bestimme t aus der ersten Zeile.", [mt(`\\begin{aligned}&\\text{I}:\\ ${tn(P1[0])}\\,\\text{${sk.unit}}+${tp(U[0])}\\,${vel(sk)}\\cdot t\\\\&\\phantom{\\text{I}:\\ }=${tn(P2[0])}\\,\\text{${sk.unit}}+${tp(Vv[0])}\\,${vel(sk)}\\cdot t\\end{aligned}`), f2.done()], `In Zeile I steht ${tn(Wv[0])} · t = ${tn(rel[0])}. Wie bekommst du t?`, `t = ${fm(tMeet)} ${sk.tu}`, [
      W("Zeile I", "Beide Orte gleichsetzen und nach t auflösen.", `\\text{I}:\\ ${tn(Wv[0])}\\,${vel(sk)}\\cdot t=${tn(rel[0])}\\,\\text{${sk.unit}}\\ \\Rightarrow\\ t=\\frac{${tn(rel[0])}\\,\\text{${sk.unit}}}{${tn(Wv[0])}\\,${vel(sk)}}=${tn(tMeet)}\\,\\text{${sk.tu}}`),
    ]),
    ...(showsAnswer([tMeet], P1[0], P2[0], U[0], Vv[0]) ? {} : { hintRetry: `Bringe ${pf(P1[0])} und ${pf(Vv[0])} · t auf die andere Seite: ${pf(U[0])} · t − ${pf(Vv[0])} · t = ${pf(P2[0])} − ${pf(P1[0])}.` }),
  };
  const optsM: [string, string] = ["Ja, beide Zeilen passen", "Nein, mindestens eine Zeile passt nicht"];
  const bad = [1, 2].find((i) => Math.abs(rel[i] - tMeet * Wv[i]) > 1e-9);
  const s3 = step(`Passen die Zeilen II und III zu t = ${fm(tMeet)} ${sk.tu}?`, [twoFixed(optsM, meets ? 0 : 1, meets ? "Beide Zeilen sind mit diesem t erfüllt: Die Objekte sind am selben Ort." : `In Zeile ${ROWN[bad ?? 1]} ergibt sich ${fm(tMeet * Wv[bad ?? 1])} ${sk.unit}, gebraucht werden ${fm(rel[bad ?? 1])} ${sk.unit}: Die Objekte sind nie am selben Ort.`, { next: "Setze t in Zeile II und III ein.", short: meets ? "Beide Zeilen passen." : "Eine Zeile passt nicht." })], `Setz dein t in Zeile II ein: Stimmt der Wert mit der rechten Seite überein?`, optsM[meets ? 0 : 1], [
    W("Zeile II", "t einsetzen.", `\\text{II}:\\ ${tn(Wv[1])}\\,${vel(sk)}\\cdot ${tn(tMeet)}\\,\\text{${sk.tu}}=${tn(cl(Wv[1] * tMeet))}\\,\\text{${sk.unit}}${Math.abs(Wv[1] * tMeet - rel[1]) < 1e-9 ? `=${tn(rel[1])}\\,\\text{${sk.unit}}\\ \\checkmark` : `\\neq ${tn(rel[1])}\\,\\text{${sk.unit}}`}`),
    W("Zeile III", "t einsetzen.", `\\text{III}:\\ ${tn(Wv[2])}\\,${vel(sk)}\\cdot ${tn(tMeet)}\\,\\text{${sk.tu}}=${tn(cl(Wv[2] * tMeet))}\\,\\text{${sk.unit}}${Math.abs(Wv[2] * tMeet - rel[2]) < 1e-9 ? `=${tn(rel[2])}\\,\\text{${sk.unit}}\\ \\checkmark` : `\\neq ${tn(rel[2])}\\,\\text{${sk.unit}}`}`),
  ]);
  const steps = [s1, s2, s3];
  // Skizze: Startpunkte mit kurzen Pfeilen in Bewegungsrichtung (wohin die Bahnen führen, zeigt erst der Lösungsweg)
  const short = (U0: V3) => 12 / Math.sqrt(n2V(U0));
  const figT = bahnFig(sk, [{ p: P1, u: U, ts: [0, short(U)], color: "g1", label: "1" }, { p: P2, u: Vv, ts: [0, short(Vv)], color: "g2", label: "2" }], A12(P1, P2));
  if (figT) intro.push(unkeyed(figT));
  const X1 = addV(P1, mulV(U, tMeet)) as V3, X2 = addV(P2, mulV(Vv, tMeet)) as V3;
  const figM = bahnFig(sk, [{ p: P1, u: U, ts: [0, tMeet + 2], color: "g1", label: "1" }, { p: P2, u: Vv, ts: [0, tMeet + 2], color: "g2", label: "2" }], [...A12(P1, P2), ...(meets ? [{ at: X1, label: "T", hot: true }] : [{ at: X1, label: "X₁", hot: true }, { at: X2, label: "X₂", hot: true }])]);
  if (figM) s3.worked = [...(s3.worked ?? []), Wfig("Kontrolle im Bild", meets ? `Nach ${fm(tMeet)} ${sk.tu} sind beide Objekte im Treffpunkt T.` : `Nach ${fm(tMeet)} ${sk.tu} ist das erste Objekt in X₁, das zweite in X₂ – nicht am selben Ort.`, figM)];
  if (meets) {
    const S = addV(P1, mulV(U, tMeet)) as V3;
    steps.push({
      ...step(`Berechne den Treffpunkt (Ort in ${sk.unit}).`, [ptInput(S, { name: "T", unit: sk.unit, wrongs: [{ v: P1, message: "Das ist der Startpunkt des ersten Objekts. Setze t ein." }] })], "Setze t in die Gleichung eines der beiden Objekte ein.", `T(${S.map(fm).join(" | ")}) ${sk.unit}`, [
        W("Einsetzen", "t in die Bahn des ersten Objekts einsetzen.", `\\overrightarrow{OT}=${texVec(P1)}\\,\\text{${sk.unit}}+${tn(tMeet)}\\,\\text{${sk.tu}}\\cdot ${texVec(U)}\\,${vel(sk)}=${texVec(S)}\\,\\text{${sk.unit}}`),
      ]),
      ...(showsAnswer(S, tMeet, P1[0], U[0]) ? {} : { hintRetry: `Ersetze t durch ${fm(tMeet)}: In der ersten Zeile von Bahn 1 steht dann ${pf(P1[0])} + ${fm(tMeet)} · ${pf(U[0])}.` }),
      showIf: { step: 2, equals: [0] },
    });
  }
  // Abstand nach t1
  const t1 = pick(rng, [2, 3, 5, 6, 8, 10].filter((x) => x !== tMeet));
  const d = addV(mulV(rel, -1), mulV(Wv, t1)) as V3; // x1 − x2 = −rel + t·w
  const n = n2V(d);
  const dist = Math.sqrt(n);
  if (n === 0 || nearHalf(dist, 1, 0.03) || Number.isInteger(dist)) return null;
  const x1 = addV(P1, mulV(U, t1)) as V3, x2 = addV(P2, mulV(Vv, t1)) as V3;
  const f5 = mx().t(`d=\\sqrt{${tn(n)}\\,\\text{${sk.unit}}^{2}}\\approx`).gap(N(dist, [mis(n, "Das ist das Quadrat des Abstands. Ziehe noch die Wurzel.", "Wurzeltaste am Taschenrechner.", 0, "sk3.wurzel")], { round: 1, width: 4, unit: sk.unit }));
  const s5 = { ...step(`Wie weit sind die Objekte ${fm(t1)} ${sk.tu} nach dem Start voneinander entfernt? Runde auf Zehntel.`, [f5.done()], `Wo ist Objekt 1 nach ${fm(t1)} ${sk.tu}, wo Objekt 2? Wie lang ist der Verbindungsvektor?`, `d ≈ ${fm(Math.round(dist * 10) / 10)} ${sk.unit}`, [
    W("Orte", `Beide Bahnen für t = ${fm(t1)} ${sk.tu}.`, aln([`\\vec{x}_{1}=${texVec(P1)}\\,\\text{${sk.unit}}+${tn(t1)}\\,\\text{${sk.tu}}\\cdot ${texVec(U)}\\,${vel(sk)}`, `\\phantom{\\vec{x}_{1}}=${texVec(x1)}\\,\\text{${sk.unit}}`, `\\vec{x}_{2}=${texVec(P2)}\\,\\text{${sk.unit}}+${tn(t1)}\\,\\text{${sk.tu}}\\cdot ${texVec(Vv)}\\,${vel(sk)}`, `\\phantom{\\vec{x}_{2}}=${texVec(x2)}\\,\\text{${sk.unit}}`])),
    W("Verbindungsvektor", "Differenz der Orte.", `\\vec{x}_{1}-\\vec{x}_{2}=${texVec(x1)}\\,\\text{${sk.unit}}-${texVec(x2)}\\,\\text{${sk.unit}}=${texVec(d)}\\,\\text{${sk.unit}}`),
    W("Betrag", "Wurzel aus der Quadratsumme.", `\\begin{aligned}d&=\\sqrt{${d.map((x) => `\\left(${tn(x)}\\,\\text{${sk.unit}}\\right)^{2}`).join("+")}}\\\\&=\\sqrt{${tn(n)}\\,\\text{${sk.unit}}^{2}}\\approx ${tn(Math.round(dist * 10) / 10)}\\,\\text{${sk.unit}}\\end{aligned}`),
  ]), showIf: { step: 2, equals: [0, 1] } };
  steps.push(s5);
  return { intro, steps, context: `sk3-${sk.id}-${meets ? "treffen" : "nicht"}` };
}
const pp = (x: number): string => (x < 0 ? `(${fm(x)})` : fm(x));
const colTxt = (v: readonly number[], unit?: string) => `(${v.map(fm).join(" | ")})ᵀ${unit ? " " + unit : ""}`;
reg("lage-sachkontext", skLv1, skLv2, skLv3);

// ===========================================================================
// 2. skalar-mittelsenkrechte (Ebene x₁x₂, dritte Komponente 0)

/** alle Gitterpunkte (x, y) mit x² + y² = R² */
function circVecs(R2: number): [number, number][] {
  const out: [number, number][] = [];
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) if (x * x + y * y === R2) out.push([x, y]);
  return out;
}
/** Gleichung name: x = ☐ + par·☐; Gruppe „dieselbe Gerade wie of“ */
function lineSame(name: string, par: string, of: { p: V3; u: V3 }, muster: { p: V3; u: V3 }, pWrongs?: { v: V3; message: string }[]): Content {
  const f = mx().t(`${name}\\colon\\ \\vec{x}=`);
  const i0 = f.slots.length;
  f.col(muster.p, { wrongs: pWrongs, width: 3, name: "Stützvektor" });
  f.t(`+${par}\\cdot `);
  const i1 = f.slots.length;
  f.col(muster.u, { width: 3, name: "Richtungsvektor" });
  const out = f.done("left");
  out.groups = [...(out.groups ?? []), { kind: "line", p: [i0, i0 + 1, i0 + 2], u: [i1, i1 + 1, i1 + 2], of: { p: [...of.p], u: [...of.u] } }];
  return out;
}
const perpDir = (a: V3): V3 => { const g = gcd(Math.abs(a[0]), Math.abs(a[1])); return [a[1] / g, -a[0] / g, 0]; };
const ptT = (name: string, p: readonly number[]) => `${name}\\left(${p.map(tn).join("\\,|\\,")}\\right)`;

function msTriangle(rng: Rng, intMids: boolean): { U: V3; A: V3; B: V3; C: V3; R2: number } | null {
  const R2 = pick(rng, [5, 10, 13, 17, 25]);
  const U = [randInt(rng, -2, 3), randInt(rng, -2, 3), 0] as V3;
  const vs = shuffle(rng, circVecs(R2));
  const [a, b, c] = vs.slice(0, 3);
  const A = [U[0] + a[0], U[1] + a[1], 0] as V3, B = [U[0] + b[0], U[1] + b[1], 0] as V3, C = [U[0] + c[0], U[1] + c[1], 0] as V3;
  if (intMids) {
    const ok = (P: V3, Q: V3) => (P[0] + Q[0]) % 2 === 0 && (P[1] + Q[1]) % 2 === 0;
    if (!ok(A, B) || !ok(A, C)) return null;
  }
  if (Math.abs(A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1])) < 1) return null;
  return { U, A, B, C, R2 };
}

function msLv1(rng: Rng): Draft | null {
  const A = [randInt(rng, -3, 3), randInt(rng, -3, 3), 0] as V3;
  const B = [randInt(rng, -3, 5), randInt(rng, -3, 5), 0] as V3;
  const AB = subV(B, A) as V3;
  if (AB[0] === 0 || AB[1] === 0) return null;
  const M = midV(A, B) as V3;
  const w = perpDir(AB);
  const sM = ptInput(M, { name: "M", wrongs: [{ v: addV(A, B), message: "Das ist die Summe der Koordinaten. Für den Mittelpunkt wird sie halbiert." }, { v: AB, message: "Das ist der Verbindungsvektor. Gesucht ist der Mittelpunkt der Strecke." }] });
  const sumAB = addV(A, B) as V3;
  const s1 = {
    ...step("Berechne den Mittelpunkt M der Strecke AB.", [mt(`${ptT("A", A)},\\quad ${ptT("B", B)}`), sM], `A(${A.map(fm).join(" | ")}) und B(${B.map(fm).join(" | ")}): Was rechnest du für die Mitte?`, `M(${M.map(fm).join(" | ")})`, [
      W("Mittelpunkt", "Die Hälfte der Summe der Ortsvektoren.", `\\vec{m}=\\frac{1}{2}\\cdot\\left(${texVec(A)}+${texVec(B)}\\right)=${texVec(M)}`),
    ]),
    ...(sumAB.slice(0, 2).every((x) => x !== 0 && !M.some((m) => cl(m) === cl(x))) ? { hintRetry: `Addiere zuerst die Koordinaten: (${fm(A[0])} | ${fm(A[1])}) + (${fm(B[0])} | ${fm(B[1])}) = (${fm(sumAB[0])} | ${fm(sumAB[1])}). Halbiere dann jede Summe.` } : {}),
  };
  const f2 = mx().t(`\\overrightarrow{AB}=${texVec(AB)},\\quad \\vec{w}=\\begin{pmatrix}${tn(w[0])}\\\\`).num(w[1], misList(w[1], [mis(-w[1], `Prüfe das Skalarprodukt: ${pp(AB[0])} · ${pp(w[0])} + ${pp(AB[1])} · ${pp(-w[1])} ist nicht 0.`, "Das Skalarprodukt von AB und w muss 0 sein.", 0, "ms.vz"), mis(cl(AB[1]), "Das ist die zweite Komponente von AB. w steht senkrecht auf AB, die Komponenten werden vertauscht und eine bekommt ein Minus.", "Rechne AB · w = 0.", 0, "ms.gleich")]), { width: 3 }).t("\\\\0\\end{pmatrix}").done();
  const s2 = {
    ...step("Bestimme die zweite Komponente von w so, dass w senkrecht auf AB steht.", [f2], `Welche zweite Komponente von w macht das Skalarprodukt mit AB (${AB.map(fm).join(" | ")}) zu 0?`, `w = ${colTxt(w)}`, [
      W("Orthogonalität", "Skalarprodukt gleich 0 setzen.", `\\overrightarrow{AB}\\cdot\\vec{w}=${tn(AB[0])}\\cdot ${tp(w[0])}+${tp(AB[1])}\\cdot w_{2}=0\\ \\Rightarrow\\ w_{2}=${tn(w[1])}`),
    ]),
  };
  const f3 = lineSame("m", "t", { p: M, u: w }, { p: M, u: w }, [{ v: A, message: "Das ist der Punkt A. Die Mittelsenkrechte geht durch den Mittelpunkt M." }, { v: B, message: "Das ist der Punkt B. Die Mittelsenkrechte geht durch den Mittelpunkt M." }]);
  const s3 = step("Gib eine Gleichung der Mittelsenkrechten m an.", [f3], `m steht senkrecht auf AB und geht durch M. Welcher Stützvektor und welche Richtung passen?`, `m: x = ${colTxt(M)} + t · ${colTxt(w)}`, [
    W("Gleichung", "Stützvektor M, Richtungsvektor w.", `m\\colon\\ \\vec{x}=${texVec(M)}+t\\cdot ${texVec(w)}`),
  ]);
  return { intro: [], steps: [s1, s2, s3], context: "ms1" };
}

function msLv2(rng: Rng): Draft | null {
  const T = msTriangle(rng, true);
  if (!T) return null;
  const { U, A, B, C } = T;
  const M1 = midV(A, B) as V3, M2 = midV(A, C) as V3;
  const w1 = perpDir(subV(B, A) as V3), w2 = perpDir(subV(C, A) as V3);
  const tPar = (M: V3, w: V3): number | null => { for (let k = 0; k < 2; k++) if (w[k] !== 0) { const t = (U[k] - M[k]) / w[k]; return Number.isInteger(t) ? t : null; } return null; };
  const t = tPar(M1, w1), sv = tPar(M2, w2);
  if (t === null || sv === null || Math.abs(t) > 6 || Math.abs(sv) > 6) return null;
  if (!addV(M1, mulV(w1, t)).every((x, i) => x === addV(M2, mulV(w2, sv))[i])) return null;
  const mk = (name: string, M: V3, w: V3, P: V3, Q: V3, par: string) => step(`Gib eine Gleichung der Mittelsenkrechten der Seite ${name.replace(/m_\{(\w+)\}/, "$1")} an.`, [lineSame(name, par, { p: M, u: w }, { p: M, u: w }, [{ v: P, message: `Das ist ein Eckpunkt. Die Mittelsenkrechte geht durch den Mittelpunkt der Strecke.` }, { v: Q, message: `Das ist ein Eckpunkt. Die Mittelsenkrechte geht durch den Mittelpunkt der Strecke.` }])], `Mitte von (${P.map(fm).join(" | ")}) und (${Q.map(fm).join(" | ")}): Wie lautet der Mittelpunkt, und welche Richtung steht senkrecht?`, `${name.replace("_{", "_").replace("}", "")}: x = ${colTxt(M)} + ${par} · ${colTxt(w)}`, [
    W("Mittelpunkt", "Hälfte der Summe der Ortsvektoren.", `\\vec{m}=\\frac{1}{2}\\cdot\\left(${texVec(P)}+${texVec(Q)}\\right)=${texVec(M)}`),
    W("Richtung", "Senkrecht zur Seite: Komponenten tauschen, eine bekommt ein Minus.", `\\begin{aligned}\\vec{w}&=${texVec(w)}\\\\${tn(subV(Q, P)[0])}\\cdot ${tp(w[0])}+${tp(subV(Q, P)[1])}\\cdot ${tp(w[1])}&=0\\end{aligned}`),
  ]);
  const s1 = mk("m_{AB}", M1, w1, A, B, "t");
  const s2 = mk("m_{AC}", M2, w2, A, C, "s");
  const rows: Row[] = [0, 1].map((k) => ({ a: w1[k], b: cl(-w2[k]), c: cl(M2[k] - M1[k]) })).concat([{ a: 0, b: 0, c: 0 }]);
  const nm: Names = ["t", "s"];
  const detOk = rows[0].a * rows[1].b - rows[1].a * rows[0].b !== 0;
  if (!detOk) return null;
  const f3 = mx().t("t=").num(t, misList(t, paraWrongs(t, sv, "t", "s")), { width: 3 }).t(",\\quad s=").num(sv, misList(sv, paraWrongs(sv, t, "s", "t")), { width: 3 }).done();
  const hintSys = rows[0].a === 0
    ? "In Zeile I steht kein t. Welches s liefert sie, und wie bekommst du damit t?"
    : rows[1].a === 0
      ? "In Zeile II steht kein t. Welches s liefert sie, und wie bekommst du damit t?"
      : `In Zeile I steht ${pf(rows[0].a)} vor t, in Zeile II ${pf(rows[1].a)}. Womit fällt t weg?`;
  const s3 = {
    ...step("Die Mittelsenkrechten schneiden sich im Umkreismittelpunkt. Setze sie gleich und löse das Gleichungssystem.", [mt(`m_{AB}\\colon\\ \\vec{x}=${texVec(M1)}+t\\cdot ${texVec(w1)}`), mt(`m_{AC}\\colon\\ \\vec{x}=${texVec(M2)}+s\\cdot ${texVec(w2)}`), mt(`\\begin{aligned}&\\text{I}:\\ ${lin2Tex(rows[0].a, rows[0].b, "t", "s")}=${tn(rows[0].c)}\\\\&\\text{II}:\\ ${lin2Tex(rows[1].a, rows[1].b, "t", "s")}=${tn(rows[1].c)}\\end{aligned}`), f3], hintSys, `t = ${fm(t)}, s = ${fm(sv)}`, solveW(rows, 0, 1, t, sv, nm)),
    ...(rows[0].a !== 0 && rows[1].a !== 0 && ![t, sv].some((x) => cl(x) === cl(rows[0].a) || cl(x) === cl(rows[1].a)) ? { hintRetry: `Multipliziere Zeile I mit ${pf(rows[1].a)} und Zeile II mit ${pf(rows[0].a)}. Zieh dann die beiden Zeilen voneinander ab.` } : {}),
  };
  const s4 = ptInput(U, { name: "U", wrongs: [{ v: M1, message: "Das ist der Mittelpunkt von AB. Setze den Wert von t ein." }] });
  const sU = {
    ...step("Berechne den Umkreismittelpunkt U.", [s4], `Setz dein t in die erste Zeile von m_AB ein. Welchen Punkt erhältst du?`, `U(${U.map(fm).join(" | ")})`, [
      W("Einsetzen", "t in m_AB einsetzen.", `\\overrightarrow{OU}=${texVec(M1)}+${rP(t)}\\cdot ${texVec(w1)}=${texVec(U)}`),
    ]),
    ...(showsAnswer(U, t, M1[0], w1[0]) ? {} : { hintRetry: `Ersetze t durch ${pf(t)}: In der ersten Zeile von m_AB steht dann ${pf(M1[0])} + ${pf(t)} · ${pf(w1[0])}.` }),
  };
  return { intro: [mt(`\\begin{aligned}&${ptT("A", A)},\\ ${ptT("B", B)}\\\\&${ptT("C", C)}\\end{aligned}`)], steps: [mergeSteps("Gib je eine Gleichung der Mittelsenkrechten der Seiten AB und AC an.", [s1, s2], { hint: "Für die 2 Seiten: Wie lautet jeweils der Mittelpunkt, welcher Vektor steht senkrecht?" }), s3, sU], context: "ms2" };
}

function msLv3(rng: Rng): Draft | null {
  const T = msTriangle(rng, false);
  if (!T) return null;
  const { U, A, B, C, R2 } = T;
  const UA = subV(A, U);
  const f1 = mx().t("\\left|\\overrightarrow{UA}\\right|^{2}=").num(R2, misList(R2, [mis(cl(Math.sqrt(R2)), "Das ist die Wurzel. Gefragt ist das Quadrat des Abstands, also die Summe der quadrierten Komponenten.", "Quadriere jede Komponente und addiere.", 0, "ms3.wurzel"), mis(cl(UA[0] + UA[1]), "Das ist die Summe der Komponenten. Jede Komponente wird quadriert.", "Quadriere jede Komponente und addiere.", 0, "ms3.summe")]), { width: 3 }).done();
  const s1 = {
    ...step("U ist der Umkreismittelpunkt. Berechne das Quadrat des Radius, also |UA|².", [mt(`\\begin{aligned}&${ptT("A", A)},\\ ${ptT("B", B)}\\\\&${ptT("C", C)},\\ ${ptT("U", U)}\\end{aligned}`), f1], `U(${U.map(fm).join(" | ")}) und A(${A.map(fm).join(" | ")}): Wie lang ist UA, und was ist das Quadrat davon?`, `|UA|² = ${R2}`, [
      W("Verbindungsvektor", "Spitze minus Fuß.", `\\overrightarrow{UA}=${texVec(A)}-${texVec(U)}=${texVec(UA)}`),
      W("Quadrat", "Quadratsumme.", `\\left|\\overrightarrow{UA}\\right|^{2}=${tp(UA[0])}^{2}+${tp(UA[1])}^{2}+0^{2}=${R2}`),
    ]),
    ...(cl(UA[0] * UA[0]) === R2 ? {} : { hintRetry: `Rechne zuerst ${pp(UA[0])}² = ${pp(cl(UA[0] * UA[0]))}. Quadriere dann die zweite Komponente und addiere.` }),
  };
  const r = Math.sqrt(R2);
  const rightTxt = `$\\sqrt{${R2}}$`;
  const wrongs = [{ text: `$${R2}$`, message: "Das ist das Quadrat des Abstands, nicht der Abstand." }, { text: `$${Math.round(R2 / 2)}$`, message: "Der Abstand von U zu C ist derselbe wie zu A: die Wurzel aus dem Quadrat." }, { text: `$${Math.floor(r)}$`, message: "Das ist die Wurzel abgerundet, nicht der genaue Abstand." }].filter((w) => w.text !== rightTxt);
  const UC = subV(C, U);
  const s2 = step("Welchen Abstand hat U von C?", [choiceOf2(rng, rightTxt, wrongs)], `Wie weit ist C von U entfernt? Nutze den Radius aus Schritt 1.`, `√${R2}`, [
    W("Probe", "U ist von allen Eckpunkten gleich weit entfernt.", `\\left|\\overrightarrow{UC}\\right|^{2}=${tp(UC[0])}^{2}+${tp(UC[1])}^{2}=${R2}\\ \\Rightarrow\\ \\left|\\overrightarrow{UC}\\right|=\\sqrt{${R2}}`),
  ]);
  const variants = [
    { q: "Im Raum ist die Menge aller Punkte, die von A und B gleich weit entfernt sind, …", right: "eine Ebene", why: "Senkrecht zu AB entsteht nicht nur eine Gerade wie in der Ebene: Im Raum kommt die dritte Richtung dazu." },
    { q: "Im Raum ist die Menge aller Punkte, die von A, B und C gleich weit entfernt sind (A, B, C liegen nicht auf einer Geraden), …", right: "eine Gerade", why: "Die Gerade geht durch U und steht senkrecht auf der Ebene ABC." },
    { q: "Im Raum ist die Menge aller Punkte, die von A, B, C und D gleich weit entfernt sind (D liegt nicht in der Ebene ABC), …", right: "ein Punkt", why: "Auf der Geraden senkrecht zur Ebene ABC liegt genau ein Punkt, der auch von D gleich weit entfernt ist." },
  ];
  const vr = pick(rng, variants);
  const o3 = ["eine Gerade", "eine Ebene", "ein Punkt"];
  const order = shuffle(rng, [0, 1, 2]);
  const options = order.map((i) => o3[i]);
  const right = options.indexOf(vr.right);
  const s3 = step("Wie sieht die Menge im Raum aus?", [text(vr.q), { t: "choice", options, answer: [right], mistakes: options.map((_o, i) => (i === right ? null : { option: i, message: `Das passt nicht: ${vr.why}`, next: "Überlege, wie viele Bedingungen die Punkte erfüllen müssen.", row: 0, short: "Das passt nicht." })).filter((m): m is NonNullable<typeof m> => !!m) }], "Zu wie vielen der genannten Punkte muss der gesuchte Punkt gleich weit entfernt sein? Was bleibt dann übrig?", vr.right, [
    W("Begründung", vr.why, `\\text{${vr.right}}`),
  ]);
  return { intro: [], steps: [s1, s2, s3], context: "ms3" };
}
function choiceOf2(rng: Rng, right: string, wrong: { text: string; message: string }[]): Content {
  const all = shuffle(rng, [{ text: right, message: "" }, ...wrong]);
  const ri = all.findIndex((o) => o.text === right);
  return { t: "choice", options: all.map((o) => o.text), answer: [ri], mistakes: all.map((o, i) => (i === ri ? null : { option: i, message: o.message, next: "Rechne |UC| aus.", row: 0, short: "Passt nicht." })).filter((m): m is NonNullable<typeof m> => !!m) };
}
reg("skalar-mittelsenkrechte", msLv1, msLv2, msLv3);

// ===========================================================================
// 3. vekanw-warenliste (Vektoren mit vier bis fünf Komponenten)

interface Ware { id: string; intro: string; modelSg: string; modelPl: string; gen: string; goods: string[] }
const WAREN: Ware[] = [
  { id: "kiosk", intro: "Ein Schulkiosk packt Pausenboxen", modelSg: "Pausenbox", modelPl: "Pausenboxen", gen: "einer Pausenbox", goods: ["Äpfel", "Bananen", "Joghurtbecher", "Müsliriegel", "Trinkpäckchen"] },
  { id: "werkstatt", intro: "Eine Werkstatt stellt Bausätze zusammen", modelSg: "Bausatz", modelPl: "Bausätze", gen: "eines Bausatzes", goods: ["Schrauben", "Muttern", "Unterlegscheiben", "Dübel", "Winkel"] },
  { id: "garten", intro: "Ein Gartencenter verkauft Pflanzsets", modelSg: "Pflanzset", modelPl: "Pflanzsets", gen: "eines Pflanzsets", goods: ["Tulpenzwiebeln", "Krokuszwiebeln", "Narzissenzwiebeln", "Hyazinthenzwiebeln", "Schneeglöckchenzwiebeln"] },
  { id: "fest", intro: "Ein Verein packt Grillpakete für ein Fest", modelSg: "Grillpaket", modelPl: "Grillpakete", gen: "eines Grillpakets", goods: ["Würstchen", "Brötchen", "Senfportionen", "Becher", "Servietten"] },
];
const ST = "\\,\\text{Stück}";
const vecSt = (v: readonly number[]) => `${texVec(v)}${ST}`;
const vecsGiven = (names: string[], vs: readonly (readonly number[])[]): Content => mt(`${vs.map((v, i) => `\\vec{${names[i]}}=${texVec(v)}`).join(",\\ ")}\\ \\text{(Stück)}`);
/** Zeilenvektor ohne Nullvektor, Einträge 0 … max */
const wvec = (rng: Rng, n: number, max: number): number[] => retry(() => { const v = Array.from({ length: n }, () => randInt(rng, 0, max)); return v.some((x) => x > 0) && v.filter((x) => x === 0).length <= 2 ? v : null; });
const lc = (vs: readonly (readonly number[])[], fs: readonly number[]): number[] => vs[0].map((_, i) => cl(vs.reduce((s, v, k) => s + fs[k] * v[i], 0)));
const lcTex = (fs: readonly number[], names: string[]): string => fs.map((f, k) => `${f}\\cdot\\vec{${names[k]}}`).join("+");

function wlIntro(w: Ware, n: number, models: number): Content {
  const who = ["A", "B", "C"].slice(0, models).map((m, i) => `${["a", "b", "c"][i]} den Inhalt ${w.gen} ${m}`);
  return text(`${w.intro}. Die Zeilen der Vektoren stehen für: ${w.goods.slice(0, n).join(", ")} (Anzahl in Stück). Der Vektor ${who.join(", ")}.`.replace("Der Vektor a den", "Der Vektor a gibt den"));
}
function wlLv1(rng: Rng): Draft | null {
  const w = pick(rng, WAREN), n = 4;
  const a = wvec(rng, n, 6), b = wvec(rng, n, 6);
  if (isCollinear(a, b)) return null;
  const fa = randInt(rng, 2, 5), fb = randInt(rng, 2, 5);
  if (fa === fb) return null;
  const tot = lc([a, b], [fa, fb]);
  const k = randInt(rng, 0, n - 1);
  const wrongG = w.goods.slice(0, n).filter((_, i) => i !== k);
  const unused = w.goods[n];
  const opts = shuffle(rng, [w.goods[k], pick(rng, wrongG), unused]);
  const ri = opts.indexOf(w.goods[k]);
  const s1 = step(`Was beschreibt die ${["erste", "zweite", "dritte", "vierte"][k]} Zeile der Vektoren?`, [{ t: "choice", options: opts, answer: [ri], mistakes: opts.map((o, i) => (i === ri ? null : { option: i, message: o === unused ? `${o} kommt in den Vektoren nicht vor: Die Zeilen stehen für ${w.goods.slice(0, n).join(", ")}.` : `Das ist eine andere Ware: Die Zeilen folgen der Reihenfolge ${w.goods.slice(0, n).join(", ")}.`, next: "Zähle die Waren der Reihe nach durch.", row: 0, short: "Falsche Zeile." })).filter((m): m is NonNullable<typeof m> => !!m) }], `Vergleiche die Reihenfolge der ${n} Waren in der Liste mit den Zeilen der Vektoren.`, `Die ${["erste", "zweite", "dritte", "vierte"][k]} Zeile gehört zu ${w.goods[k]}; die Zeilen folgen der Reihenfolge ${w.goods.slice(0, n).join(", ")}.`, [
    W("Zeile", `Die Waren stehen in dieser Reihenfolge: ${w.goods.slice(0, n).join(", ")}.`, `\\text{${w.goods[k]}}`),
  ]);
  const wr: { v: readonly number[]; message: string; next?: string }[] = [
    { v: addV(a, b), message: `Du hast a + b gerechnet; gebraucht werden ${fa} ${w.modelPl} A und ${fb} ${w.modelPl} B.`, next: "Jeder Vektor wird mit seiner Anzahl multipliziert." },
    { v: lc([a, b], [fb, fa]), message: `Die Anzahlen sind vertauscht: ${fa} gehören zu A, ${fb} zu B.`, next: "Prüfe, welche Anzahl zu welchem Vektor gehört." },
  ];
  const s2 = {
    ...step(`Berechne den Gesamtbedarf für ${fa} ${w.modelPl} A und ${fb} ${w.modelPl} B.`, [mx().t(`${fa}\\cdot\\vec{a}+${fb}\\cdot\\vec{b}=`).col(tot, { wrongs: wr as never, width: 3 }).t(ST).done()], `Du brauchst ${fa} mal a und ${fb} mal b. Wie gehst du Zeile für Zeile vor?`, colTxt(tot, "Stück"), [
      W("Gesamtbedarf", "Jeden Vektor mit seiner Anzahl multiplizieren, dann addieren; Einheit mitführen.", aln([`${fa}\\cdot ${vecSt(a)}+${fb}\\cdot ${vecSt(b)}`, `=${vecSt(a.map((x) => fa * x))}+${vecSt(b.map((x) => fb * x))}`, `=${vecSt(tot)}`])),
    ]),
    ...(tot.some((x) => cl(x) === cl(fa * a[0])) ? {} : { hintRetry: `Rechne zuerst ${fa} · ${pf(a[0])} = ${pf(cl(fa * a[0]))}. Multipliziere dann ${fb} mit ${pf(b[0])} und addiere beide Zahlen.` }),
  };
  return { intro: [wlIntro(w, n, 2), vecsGiven(["a", "b"], [a, b])], steps: [s1, s2], context: `wl1-${w.id}` };
}
function wlLv2(rng: Rng): Draft | null {
  const w = pick(rng, WAREN), n = 4;
  const a = wvec(rng, n, 6), b = wvec(rng, n, 6), c = wvec(rng, n, 6);
  if (isCollinear(a, b) || isCollinear(a, c) || isCollinear(b, c)) return null;
  const fs = [randInt(rng, 2, 5), randInt(rng, 2, 5), randInt(rng, 2, 4)];
  if (new Set(fs).size < 3) return null;
  const parts = [a, b, c].map((v, k) => v.map((x) => x * fs[k]));
  const tot = lc([a, b, c], fs);
  const nm = ["a", "b", "c"], mn = ["A", "B", "C"];
  const mkP = (k: number) => step(`Berechne den Bedarf für ${fs[k]} ${w.modelPl} ${mn[k]}.`, [mx().t(`${fs[k]}\\cdot\\vec{${nm[k]}}=`).col(parts[k], { wrongs: [{ v: [a, b, c][k].map((x) => x + fs[k]), message: `Hier wird multipliziert, nicht addiert: ${fs[k]} · jede Zahl.` }] as never, width: 3 }).t(ST).done()], `Was ergibt ${fs[k]} mal jede Zahl von ${nm[k]} (${[a, b, c][k].map(fm).join(" | ")})?`, colTxt(parts[k], "Stück"), [
    W(`${fs[k]} ${w.modelPl} ${mn[k]}`, "Jede Zahl mit der Anzahl multiplizieren.", `${fs[k]}\\cdot ${vecSt([a, b, c][k])}=${vecSt(parts[k])}`),
  ]);
  const s3 = step(`Berechne den Gesamtbedarf für alle drei Sorten.`, [mx().t(`${lcTex(fs, nm)}=`).col(tot, { wrongs: [{ v: lc([a, b], [fs[0], fs[1]]), message: `Du hast die ${w.modelPl} C vergessen.` }] as never, width: 3 }).t(ST).done()], "Addiere die 3 Ergebnisse zeilenweise: Was steht in der ersten Zeile?", colTxt(tot, "Stück"), [
    W("Summe", "Die drei Vektoren addieren; Einheit mitführen.", aln([`${vecSt(parts[0])}+${vecSt(parts[1])}+${vecSt(parts[2])}`, `=${vecSt(tot)}`])),
  ]);
  return { intro: [wlIntro(w, n, 3), vecsGiven(nm, [a, b, c])], steps: [mergeSteps(`Berechne den Bedarf für ${fs[0]} ${w.modelPl} A, ${fs[1]} ${w.modelPl} B und ${fs[2]} ${w.modelPl} C.`, [mkP(0), mkP(1), mkP(2)], { hint: `Für Sorte A: Was ergibt ${fs[0]} mal jede Zahl von a (${a.map(fm).join(" | ")})?`, explanation: [0, 1, 2].map((k) => colTxt(parts[k], "Stück")).join("; ") }), s3], context: `wl2-${w.id}` };
}
function wlLv3(rng: Rng): Draft | null {
  const w = pick(rng, WAREN), n = 5;
  const a = wvec(rng, n, 6), b = wvec(rng, n, 6);
  if (isCollinear(a, b)) return null;
  const fa = randInt(rng, 2, 6), fb = randInt(rng, 2, 6);
  const bed = lc([a, b], [fa, fb]);
  const vor = bed.map((x) => cl(x + randInt(rng, -9, 9)));
  if (vor.some((x) => x < 0)) return null;
  const diff = vor.map((x, i) => cl(x - bed[i]));
  const neg = diff.map((x, i) => (x < 0 ? i : -1)).filter((i) => i >= 0);
  if (neg.length < 1 || neg.length > 3 || neg.length === n) return null;
  const s1 = {
    ...step(`Berechne den Gesamtbedarf für ${fa} ${w.modelPl} A und ${fb} ${w.modelPl} B.`, [mx().t(`${fa}\\cdot\\vec{a}+${fb}\\cdot\\vec{b}=`).col(bed, { wrongs: [{ v: lc([a, b], [fb, fa]), message: `Die Anzahlen sind vertauscht: ${fa} gehören zu A, ${fb} zu B.` }] as never, width: 3 }).t(ST).done()], `Du brauchst ${fa} mal a und ${fb} mal b. Wie gehst du Zeile für Zeile vor?`, colTxt(bed, "Stück"), [
      W("Gesamtbedarf", "Jeden Vektor mit seiner Anzahl multiplizieren, dann addieren.", aln([`${fa}\\cdot ${vecSt(a)}+${fb}\\cdot ${vecSt(b)}`, `=${vecSt(bed)}`])),
    ]),
    ...(bed.some((x) => cl(x) === cl(fa * a[0])) ? {} : { hintRetry: `Rechne zuerst ${fa} · ${pf(a[0])} = ${pf(cl(fa * a[0]))}. Multipliziere dann ${fb} mit ${pf(b[0])} und addiere beide Zahlen.` }),
  };
  const s2 = {
    ...step("Berechne Vorrat minus Bedarf. Negative Zahlen zeigen einen Fehlbestand.", [mx().t(`\\begin{aligned}&\\vec{v}-\\vec{b}_{\\text{ges}}=${vecSt(vor)}-${vecSt(bed)}\\\\&=`).col(diff, { wrongs: [{ v: bed.map((x, i) => cl(x - vor[i])), message: "Du hast Bedarf minus Vorrat gerechnet; gesucht ist Vorrat minus Bedarf." }] as never, width: 3 }).t(`${ST}\\end{aligned}`).done()], `Vergleiche Vorrat (${vor.map(fm).join(" | ")}) mit dem Bedarf. In welchen Zeilen ist der Vorrat kleiner?`, colTxt(diff, "Stück"), [
      W("Differenz", "Vorrat minus Bedarf, Zeile für Zeile.", aln([`${vecSt(vor)}-${vecSt(bed)}`, `=${vecSt(diff)}`])),
    ]),
    hintRetry: `In der ersten Zeile rechnest du ${pf(vor[0])} − ${pf(bed[0])}. Zieh dann in den anderen Zeilen genauso ab.`,
  };
  const goods = w.goods.slice(0, n);
  const s3 = step("Welche Waren müssen nachbestellt werden?", [{ t: "choice", options: goods, answer: neg, multiple: true, mistakes: goods.map((_, i) => ({ option: i, message: neg.includes(i) ? "Hier fehlt etwas: Eine negative Zahl in der Differenz bedeutet einen Fehlbestand." : "Eine positive Zahl oder 0 in der Differenz heißt: Der Vorrat reicht.", next: "Welche Zeilen der Differenz sind negativ?", row: 0, short: neg.includes(i) ? "Negative Zeile fehlt." : "Positive Zeile gewählt." })) }], `In der Differenz aus dem Schritt davor: In welchen der ${n} Zeilen steht eine negative Zahl?`, neg.map((i) => goods[i]).join(", "), [
    W("Fehlbestand", "Negative Zeilen der Differenz.", aln(neg.map((i) => `\\text{${goods[i]}}\\colon\\ ${tn(diff[i])}\\,\\text{Stück}`))),
  ]);
  const kk = neg.reduce((best, i) => (diff[i] < diff[best] ? i : best), neg[0]);
  const s4 = step(`Wie viele ${goods[kk]} fehlen?`, [mx().t("\\text{fehlende Menge}=").gap(N(-diff[kk], [mis(diff[kk], "Das ist der Wert aus der Differenz mit Vorzeichen. Gefragt ist die fehlende Menge, ohne Minus.", "Die fehlende Menge ist der Betrag der negativen Zahl.", 0, "wl.vorzeichen"), mis(vor[kk], "Das ist der Vorrat. Gefragt ist, wie viel noch fehlt.", "Die fehlende Menge ist der Betrag des Fehlbestands.", 0, "wl.vorrat")], { width: 3, unit: "Stück" })).done()], `Bei ${goods[kk]} ist der Vorrat kleiner als der Bedarf. Wie viele Stück fehlen?`, `${-diff[kk]} Stück`, [
    W("Fehlende Menge", "Der Betrag der negativen Zahl.", `\\left|${tn(diff[kk])}\\,\\text{Stück}\\right|=${tn(-diff[kk])}\\,\\text{Stück}`),
  ]);
  return { intro: [wlIntro(w, n, 2), vecsGiven(["a", "b", "v"], [a, b, vor]), text(`Der Vektor v zeigt den Vorrat. Gebraucht werden ${fa} ${w.modelPl} A und ${fb} ${w.modelPl} B.`)], steps: [s1, s2, s3, s4], context: `wl3-${w.id}` };
}
reg("vekanw-warenliste", wlLv1, wlLv2, wlLv3);
