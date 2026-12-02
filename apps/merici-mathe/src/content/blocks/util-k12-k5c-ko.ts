// Jahrgang 12/13 · Kapitel 5.6 (Datei k12-k5c): lage-gerade-konstruieren (freie Antworten werden geprüft), lage-fehlersuche.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.6 und Entscheidung 6 (offene Antworten exakt geprüft).

import type { BlockDef, Content, MathContent, Rng } from "../types";
import { numberedRows } from "@schule/luecken/src/content/math";
import { closestTs, pairTidy, r3dTidy } from "./util-k12-k5r3d";
import { Wfig } from "./util-k12-k5s";
import { G, R as Row, fixRowStep, rowsContent, rowsTex as numTex, type RRow } from "./util-k12-fehlerab";
import {
  N, addV, cl, coin, fm, mt, mulV, mx, pick, randInt, randV, retry, shuffle, step, subV, tn, tp, texVec, ptInput, isCollinear, isZeroV, randDir, crossV, text, type V3, type Wrong,
} from "./util-k12-k5";
import {
  W, ROWN, regIn, rTex, rP, lineG, pairG, kindOf, cross, skewFrom, parallel, lineAt, affTex, mis, misList, yesNo, twoFixed, lageChoice, LAGE_TXT, lageFormula, colTxt, type Pair, type Draft, type PairKind,
} from "./util-k12-k5c";

export const koBlocks: BlockDef[] = [];
const reg = regIn(koBlocks);
const LINE_E: V3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** Zahl im Tipp: Negatives in Klammern, sonst Klartext */
const pf = (x: number): string => (x < 0 ? `(${fm(x)})` : fm(x));

/** Fehlvektoren für p + t·u an der Stelle t */
function atWrongs(p: readonly number[], u: readonly number[], t: number): Wrong[] {
  const w: Wrong[] = [{ v: u, message: "Das ist nur der Richtungsvektor; der Stützvektor gehört dazu.", next: "Setze den Parameterwert ein und addiere das Ergebnis zum Stützvektor." }];
  if (t !== 1) w.push({ v: addV(p, u), message: "Das ist der Punkt für t = 1. Hier wird der Richtungsvektor mit dem gegebenen Wert multipliziert.", next: "Multipliziere zuerst den Richtungsvektor mit dem Parameterwert." });
  if (t !== 0) w.push({ v: subV(p, mulV(u, t)), message: "Prüfe das Vorzeichen: Der Richtungsvektor wird mit dem Parameterwert multipliziert und zum Stützvektor addiert.", next: "Multipliziere Zeile für Zeile, dann addiere." });
  return w;
}
/** Gleichung h: x = ☐ + s·☐ mit Gruppe „Lage rel zu g“ (frei gewählte Gerade; muster = Musterlösung) */
function lageField(rel: "intersect" | "skew" | "parallel" | "identical", g: { p: V3; u: V3 }, muster: { p: V3; u: V3 }, at?: V3): MathContent {
  const f = mx().t("h\\colon\\ \\vec{x}=");
  const i0 = f.slots.length;
  f.col(muster.p, { width: 3 });
  f.t("+s\\cdot ");
  const i1 = f.slots.length;
  f.col(muster.u, { width: 3 });
  const out = f.done("left");
  out.groups = [{ kind: "lage", p: [i0, i0 + 1, i0 + 2], u: [i1, i1 + 1, i1 + 2], g: { p: [...g.p], u: [...g.u] }, rel, ...(at ? { at: [...at] } : {}) }];
  return out;
}
const nonColl = (u: V3): V3 => LINE_E.find((e) => !isCollinear(e, u)) ?? [1, 0, 0];

// ===========================================================================
// 1. lage-gerade-konstruieren

function gkLv1(rng: Rng): Draft | null {
  const g = { p: randV(rng, -3, 4), u: randDir(rng, 3, { maxZeros: 1 }) };
  const t0 = pick(rng, [1, 2, -1, 3, -2]);
  const P = lineAt(g.p, g.u, t0);
  const s1 = {
    ...step(`Berechne den Punkt P von g für t = ${fm(t0)}.`, [ptInput(P, { name: "P", wrongs: atWrongs(g.p, g.u, t0) })], `Setze t = ${fm(t0)} in alle 3 Zeilen von g ein. Jede Zeile rechnet Stützwert plus t mal Richtungswert, eine Zeile nach der anderen.`, `P(${P.map(fm).join(" | ")})`, [
      W("Einsetzen", "t in die Gleichung von g einsetzen.", `\\vec{x}\\left(${tn(t0)}\\right)=${texVec(g.p)}+${tp(t0)}\\cdot ${texVec(g.u)}=${texVec(P)}`),
    ]),
    ...(P.some((x) => cl(x) === cl(g.p[0]) || cl(x) === cl(t0) || cl(x) === cl(g.u[0])) ? {} : { hintRetry: `Rechne zuerst die erste Koordinate: ${fm(g.p[0])} + ${pf(t0)} · ${pf(g.u[0])}.` }),
  };
  const muster = { p: P, u: nonColl(g.u) };
  const s2 = step("Gib eine Gleichung einer Geraden h an, die g im Punkt P schneidet und nicht mit g übereinstimmt.", [lageField("intersect", g, muster, P)], `Welcher Stützvektor ist durch P klar, und welche Richtung von g darf h nicht haben?`, `h: x = ${colTxt(P)} + s · ${colTxt(muster.u)}`, [
    W("Stützvektor", "h geht durch P: Der Ortsvektor von P ist ein Stützvektor.", `\\vec{p}_{h}=\\overrightarrow{OP}=${texVec(P)}`),
    W("Richtungsvektor", "Kein Vielfaches des Richtungsvektors von g, sonst wäre h identisch mit g.", `\\vec{u}_{h}=${texVec(muster.u)}\\neq r\\cdot ${texVec(g.u)}`),
    W("Gleichung", "Beides einsetzen.", `h\\colon\\ \\vec{x}=${texVec(P)}+s\\cdot ${texVec(muster.u)}`),
  ]);
  const f1 = pairTidy(g, { q: P, v: muster.u }, { S: P, sLabel: "P" });
  if (f1) s2.worked = [...(s2.worked ?? []), Wfig("Kontrolle im Bild", "Die Beispiel-Gerade h geht durch P und hat eine andere Richtung als g: Sie schneidet g in P.", f1)];
  return { intro: [lineG("g", g.p, g.u, "t")], steps: [s1, s2], context: "gk1" };
}

function gkLv2(rng: Rng): Draft | null {
  const g = { p: randV(rng, -3, 4), u: randDir(rng, 3, { maxZeros: 1 }) };
  const r = pick(rng, [2, -1, -2, 3, -3]);
  const v = mulV(g.u, r) as V3;
  if (v.some((x) => Math.abs(x) > 12)) return null;
  const f1 = mx().t(`\\vec{v}=${texVec(v)}=`).num(r, misList(r, [mis(cl(1 / r), "Das ist der Kehrwert: gesucht ist r mit v = r · u.", "Teile eine Komponente von v durch die von u.", 0, "gk.kehrwert"), mis(-r, "Prüfe das Vorzeichen: v geteilt durch u.", "Teile eine Komponente von v durch die von u.", 0, "gk.vorzeichen")]), { width: 3 }).t(`\\cdot ${texVec(g.u)}`).done();
  const k = g.u.findIndex((x) => x !== 0);
  const s1 = {
    ...step("h soll den Richtungsvektor v haben. Bestimme den Faktor r mit v = r · u.", [f1], `Bei u = (${g.u.map(fm).join(" | ")}): In welcher Zeile ist u nicht 0, und wo teilst du dort v durch u?`, `r = ${fm(r)}`, [
      W("Faktor", "Aus einer Zeile mit u ≠ 0.", `${tn(v[g.u.findIndex((x) => x !== 0)])}=r\\cdot ${tp(g.u[g.u.findIndex((x) => x !== 0)])}\\ \\Rightarrow\\ r=${tn(r)}`),
    ]),
    hintRetry: `In Zeile ${ROWN[k]} rechnest du r = ${tn(v[k])} : ${pf(g.u[k])}. Prüfe deinen Faktor danach in den anderen Zeilen.`,
  };
  const off = retry(() => { const e = randV(rng, -3, 3); return !isZeroV(e) && !isCollinear(e, g.u) ? e : null; });
  const muster = addV(g.p, off) as V3;
  const f2 = mx().t("h\\colon\\ \\vec{x}=");
  f2.col(muster, { rule: { is: "notOnLine", p: g.p, u: g.u }, name: "Stützvektor", width: 3 });
  f2.t(`+s\\cdot ${texVec(v)}`);
  const s2 = step("Wähle einen Stützvektor für h, sodass h zu g parallel, aber nicht mit g identisch ist.", [f2.done("left")], `h ist parallel zu g. Was darf der Stützpunkt von h deshalb nicht erfüllen?`, `z. B. ${colTxt(muster)}`, [
    W("Bedingung", "Parallel ist h wegen der kollinearen Richtungsvektoren. Verschieden ist h, wenn der Stützpunkt nicht auf g liegt.", `\\vec{p}_{h}\\neq\\vec{p}+t\\cdot\\vec{u}\\ \\text{für alle }t`),
    W("Beispiel", "Ein Punkt neben g.", `\\vec{p}_{h}=${texVec(muster)}`),
  ]);
  const fig2 = pairTidy(g, { q: muster, v }, {});
  if (fig2) s2.worked = [...(s2.worked ?? []), Wfig("Kontrolle im Bild", "Die Beispiel-Gerade h hat dieselbe Richtung wie g, ihr Stützpunkt liegt aber neben g: h ist parallel zu g und verschieden.", fig2)];
  return { intro: [lineG("g", g.p, g.u, "t")], steps: [s1, s2], context: "gk2" };
}

/** Kandidaten h₁, h₂, h₃ zu g: schneidend, parallel (verschieden), windschief */
function gkCandidates(rng: Rng): { g: { p: V3; u: V3 }; hs: { q: V3; v: V3; kind: PairKind }[] } | null {
  const g = { p: randV(rng, -3, 4), u: randDir(rng, 2, { maxZeros: 1 }) };
  const mkSkew = () => retry(() => { const q = randV(rng, -4, 5); const v = randDir(rng, 2, { maxZeros: 1 }); return kindOf({ p: g.p, u: g.u, q, v }) === "windschief" ? { q, v, kind: "windschief" as PairKind } : null; });
  const inter = (() => { const v = retry(() => { const d = randDir(rng, 2, { maxZeros: 1 }); return isCollinear(d, g.u) ? null : d; }); return { q: lineAt(g.p, g.u, pick(rng, [-1, 1, 2])), v, kind: "schneidend" as PairKind }; })();
  const par = (() => { const e = retry(() => { const x = randV(rng, -3, 3); return isZeroV(x) || isCollinear(x, g.u) ? null : x; }); return { q: addV(g.p, e) as V3, v: mulV(g.u, pick(rng, [2, -1, -2, 3])) as V3, kind: "parallel" as PairKind }; })();
  const hs = shuffle(rng, [inter, par, mkSkew()]);
  for (const h of hs) if (kindOf({ p: g.p, u: g.u, q: h.q, v: h.v }) !== h.kind) return null;
  if (hs.some((h) => h.q.some((x) => Math.abs(x) > 12) || h.v.some((x) => Math.abs(x) > 12))) return null;
  return { g, hs };
}

function gkLv3(rng: Rng): Draft | null {
  if (coin(rng)) {
    // offen: eine zu g windschiefe Gerade angeben
    const g = { p: randV(rng, -3, 4), u: randDir(rng, 3, { maxZeros: 1 }) };
    const muster = retry(() => { const q = randV(rng, -4, 5); const v = randDir(rng, 2, { maxZeros: 1 }); return kindOf({ p: g.p, u: g.u, q, v }) === "windschief" ? { p: q, u: v } : null; });
    const fv = mx().t("\\vec{v}=");
    fv.col(muster.u, { rule: { is: "notCollinear", to: g.u }, name: "Richtungsvektor", width: 3 });
    const sv = step("Damit h nicht parallel zu g ist: Gib einen Richtungsvektor v an, der kein Vielfaches von u ist.", [fv.done()], "Gibt es einen Faktor r mit v = r · u? Prüf alle 3 Komponenten.", colTxt(muster.u), [
      W("Richtungsvektor", "Nicht kollinear zu u.", `\\vec{v}=${texVec(muster.u)}\\neq r\\cdot ${texVec(g.u)}`),
    ]);
    const s = step("Gib eine Gleichung einer Geraden h an, die zu g windschief ist.", [lageField("skew", g, muster)], "Windschief heißt: kein Vielfaches von u und kein gemeinsamer Punkt. Woran scheitert das Gleichungssystem mit 3 Zeilen?", `z. B. h: x = ${colTxt(muster.p)} + s · ${colTxt(muster.u)}`, [
      W("Richtung", "Nicht kollinear zu u, damit h nicht parallel zu g ist.", `\\vec{u}_{h}=${texVec(muster.u)}\\neq r\\cdot ${texVec(g.u)}`),
      W("Prüfung", "Das Gleichungssystem für r und s darf keine Lösung haben: Eine Zeile widerspricht den anderen.", lageFormula("g", "h", "windschief")),
    ]);
    const f3 = pairTidy(g, { q: muster.p, v: muster.u }, {});
    if (f3) s.worked = [...(s.worked ?? []), Wfig("Kontrolle im Bild", "Die Beispiel-Gerade h ist zu g windschief: andere Richtung und kein gemeinsamer Punkt. Dreh das Bild, um es zu sehen.", f3)];
    return { intro: [lineG("g", g.p, g.u, "t")], steps: [sv, s], context: "gk3-offen" };
  }
  const c = gkCandidates(rng);
  if (!c) return null;
  const { g, hs } = c;
  const lines: Content[] = [lineG("g", g.p, g.u, "t"), ...hs.map((h, i) => lineG(`h_{${i + 1}}`, h.q, h.v, "s"))];
  const rightIdx = hs.findIndex((h) => h.kind === "windschief");
  const opts = ["h₁", "h₂", "h₃"];
  const s1 = step("Welche der Geraden h₁, h₂, h₃ ist zu g windschief?", [{ t: "choice", options: opts, answer: [rightIdx], mistakes: opts.map((_, i) => {
    if (i === rightIdx) return null;
    const k = hs[i].kind;
    return { option: i, message: k === "parallel" ? `h${["₁", "₂", "₃"][i]} hat einen Richtungsvektor, der ein Vielfaches von dem von g ist: Die Geraden sind parallel.` : `Bei h${["₁", "₂", "₃"][i]} hat das Gleichungssystem für r und s eine Lösung: Die Geraden schneiden sich.`, next: "Prüfe zuerst die Richtungsvektoren, dann das Gleichungssystem.", row: 0, short: k === "parallel" ? "Parallel, nicht windschief." : "Schneidet g." };
  }).filter((m): m is NonNullable<typeof m> => !!m) }], "Welche der 3 Geraden hat eine andere Richtung als g und keinen gemeinsamen Punkt?", opts[rightIdx], [
    W("Windschiefe Gerade", `Nur h${["₁", "₂", "₃"][rightIdx]} hat nicht kollineare Richtungsvektoren und keinen gemeinsamen Punkt mit g.`, `h_{${rightIdx + 1}}\\text{ und }g\\text{ sind windschief}`),
  ]);
  const right = ["schneidet g", "ist parallel zu g (verschieden)", "ist windschief zu g"];
  const kinds: PairKind[] = ["schneidend", "parallel", "windschief"];
  const answer = hs.map((h) => kinds.indexOf(h.kind));
  const mistakes: { left: number; right: number; message: string }[] = [];
  hs.forEach((h, i) => kinds.forEach((k, j) => {
    if (k === h.kind) return;
    const m = lageMsgShort(k, h.kind);
    mistakes.push({ left: i, right: j, message: m });
  }));
  const s2 = step("Ordne jede Gerade ihrer Lage zu g zu.", [{ t: "match", left: ["h₁", "h₂", "h₃"], right, answer, mistakes }], "Welche der 3 Geraden hat einen Richtungsvektor als Vielfaches von u?", hs.map((h, i) => `h${["₁", "₂", "₃"][i]}: ${LAGE_TXT[h.kind]}`).join(", "), hs.map((h, i) => W(`h${["₁", "₂", "₃"][i]}`, h.kind === "parallel" ? "Richtungsvektor kollinear zu u, Stützpunkt nicht auf g." : h.kind === "schneidend" ? "Nicht kollinear, das Gleichungssystem hat eine Lösung." : "Nicht kollinear, das Gleichungssystem hat keine Lösung.", lageFormula("g", `h_{${i + 1}}`, h.kind))));
  const fig3 = threeFig(g, hs);
  if (fig3) s2.worked = [...(s2.worked ?? []), Wfig("Kontrolle im Bild", hs.map((h, i) => `h${["₁", "₂", "₃"][i]} ${h.kind === "parallel" ? "ist parallel zu g" : h.kind === "schneidend" ? "schneidet g im Punkt S" : "ist windschief zu g"}`).join(", ") + ". Dreh das Bild: Windschiefe Geraden scheinen sich von vorn oft zu kreuzen.", fig3)];
  return { intro: lines, steps: [s1, s2], context: "gk3-wahl" };
}
/**
 * Kontrollbilder für den Lösungsweg (F183, „fraglich“: welche Gerade g schneidet oder parallel läuft, wäre im Bild ohne
 * Rechnung zu sehen): g und die Geraden h₁, h₂, h₃ in verschiedenen Farben, Schnittpunkt markiert; drehbar.
 */
const H_COL = ["g1", "g2", "g3"] as const;
/**
 * Runde 5: Die Namen von g und der schneidenden Geraden stehen nicht mehr an der Mitte der Stücke (dort lagen g, h und S
 * gedrängt, „g“ wirkte wie der Name der violetten Geraden), sondern am äußeren Ende, das vom Schnittpunkt S am weitesten
 * entfernt ist: ein deckungsgleiches kurzes Stück in der Linienfarbe trägt den Namen.
 */
function endName(l: { p: V3; u: V3; ts: number[]; label: string; color: (typeof H_COL)[number] | "ink" }, tS: number) {
  const len = Math.hypot(...l.u) || 1;
  const ext = Math.max(0.6, 1 / len);
  const lo = Math.min(...l.ts) - ext, hi = Math.max(...l.ts) + ext;
  const far = Math.abs(hi - tS) >= Math.abs(lo - tS) ? hi : lo;
  const near = far - 0.3 * (far === hi ? hi - lo : lo - hi);
  const { label, ...line } = l;
  return { line, seg: { from: lineAt(l.p, l.u, near), to: lineAt(l.p, l.u, far), color: l.color, label } };
}
function threeFig(g: { p: V3; u: V3 }, hs: { q: V3; v: V3; kind: PairKind }[]) {
  const ts: number[] = [0], pts: { at: V3; label?: string }[] = [];
  let tS: number | null = null, iS = -1, sS = 0;
  const hl = hs.map((h, i) => {
    const [t, sv] = closestTs(g.p, g.u, h.q, h.v);
    ts.push(t);
    // jedes h ein gut sichtbares Stück um die Stelle, die g am nächsten liegt; beim Schnittpunkt S ungleich verteilt
    if (h.kind === "schneidend") {
      pts.push({ at: lineAt(h.q, h.v, sv), label: "S" });
      ts.push(t - 0.4 * Math.sign(t || 1), t + 2.2 * Math.sign(t || 1));
      tS = t; iS = i; sS = sv;
      return { p: h.q, u: h.v, ts: [sv - 0.5, sv + 2.4], label: `h${["₁", "₂", "₃"][i]}`, color: H_COL[i] };
    }
    return { p: h.q, u: h.v, ts: [0, sv - 1.2, sv + 1.2, 1], label: `h${["₁", "₂", "₃"][i]}`, color: H_COL[i] };
  });
  const gl = { p: g.p, u: g.u, ts, label: "g", color: "ink" as const };
  if (tS === null) return r3dTidy({ lines: [gl, ...hl], points: pts });
  const eg = endName(gl, tS), eh = endName(hl[iS], sS);
  const lines = [eg.line, ...hl.map((l, i) => (i === iS ? eh.line : l))];
  return r3dTidy({ lines, points: pts, segments: [eg.seg, eh.seg] });
}
function lageMsgShort(chosen: PairKind, actual: PairKind): string {
  if (actual === "parallel") return chosen === "schneidend" ? "Der Richtungsvektor ist ein Vielfaches von dem von g: Die Geraden sind parallel und schneiden sich nicht in einem Punkt." : "Der Richtungsvektor ist ein Vielfaches von dem von g: Die Geraden sind parallel, nicht windschief.";
  if (chosen === "parallel") return "Die Richtungsvektoren sind keine Vielfachen voneinander: Die Geraden sind nicht parallel.";
  return actual === "schneidend" ? "Das Gleichungssystem für r und s hat eine Lösung: Die Geraden haben einen gemeinsamen Punkt." : "Das Gleichungssystem für r und s hat keine Lösung: Die Geraden haben keinen gemeinsamen Punkt.";
}
reg("lage-gerade-konstruieren", gkLv1, gkLv2, gkLv3);

// ===========================================================================
// 2. lage-fehlersuche

/** Rechenweg eines Schülers als nummerierte Zeilen (TeX-Zeilen, „=“ untereinander) */
const work = (lines: string[]): Content => mt(numberedRows(lines));
const LINEOPT = (n: number) => Array.from({ length: n }, (_, i) => `Zeile (${i + 1})`);
const rowLbl = (i: number) => `\\text{${ROWN[i]}}\\colon\\ `;

function fsLv1(rng: Rng): Draft | null {
  const u = retry(() => { const d = randDir(rng, 3, { maxZeros: 1 }); return d[0] !== 0 ? d : null; });
  const g = { p: randV(rng, -3, 4), u };
  const t0 = pick(rng, [1, 2, 3, -1, -2]);
  const typ = pick(rng, ["A", "A", "B", "B", "C", "C"] as const);
  const m = pick(rng, [1, 2]);
  const o = 3 - m;
  const Q = lineAt(g.p, g.u, t0);
  if (typ === "A") Q[m] = cl(Q[m] + pick(rng, [-2, -1, 1, 2]));
  const rowVal = (i: number, t: number) => cl(g.p[i] + g.u[i] * t);
  if (Q.some((x) => Math.abs(x) > 14)) return null;
  const tW = typ === "C" ? cl(t0 + pick(rng, [-1, 1, 2, -2])) : t0;
  const qLine = mt(`Q\\left(${Q.map(tn).join("\\,|\\,")}\\right)`);
  const opts = LINEOPT(typ === "A" ? 3 : 2);
  const right = typ === "A" ? 2 : typ === "B" ? 1 : 0;
  const msgOf = (i: number): string => {
    if (typ === "A") return i === 0 ? `In Zeile (1) steht t = ${fm(t0)}: Das folgt aus Zeile I.` : "Zeile (2) ist richtig gerechnet; aber der Schluss in Zeile (3) bezieht sich auf alle Zeilen.";
    if (typ === "B") return "In Zeile (1) ist t richtig bestimmt.";
    return "Zeile (2) ist mit dem eingesetzten t richtig gerechnet; aber t stimmt nicht.";
  };
  const choice = (): Content => {
    const order = shuffle(rng, opts.map((_o, i) => i));
    const shown = order.map((i) => opts[i]);
    const rightPos = order.indexOf(right);
    return { t: "choice", options: shown, answer: [rightPos], mistakes: shown.map((_o, pos) => (order[pos] === right ? null : { option: pos, message: msgOf(order[pos]), next: "Prüfe jede Zeile einzeln.", row: 0, short: "Hier ist kein Fehler." })).filter((x): x is NonNullable<typeof x> => !!x) };
  };
  const hint1 = typ === "A" ? "Wurden alle 3 Koordinaten von Q mit demselben t geprüft?" : typ === "B" ? `Löse Zeile I selbst nach t auf. Setze dann dein t in Zeile ${ROWN[m]} ein: Kommt ${tn(Q[m])} heraus?` : "Stell selbst um: Q minus Stützwert, dann geteilt durch die Richtung. Welches t ergibt das?";
  const l1 = `\\text{I}:\\ ${affTex(g.p[0], g.u[0], "t")}=${tn(Q[0])}\\ \\Rightarrow\\ t=${tn(t0)}`;
  let intro: Content[], steps: ReturnType<typeof step>[];
  if (typ === "A") {
    const rowLine = (i: number, val: number) => `\\text{${ROWN[i]}}:\\ ${tn(g.p[i])}+${tp(g.u[i])}\\cdot ${tp(t0)}=${tn(val)}\\ \\checkmark`;
    intro = [lineG("g", g.p, g.u, "t"), qLine, work([l1, rowLine(o, rowVal(o, t0)), "Q\\text{ liegt auf }g."])];
    const s1 = step("In welcher Zeile steckt der Fehler?", [choice()], hint1, opts[right], [
      W("Fehler", `Die Zeile ${ROWN[m]} wurde nie geprüft; erst wenn alle drei Zeilen passen, liegt Q auf g.`, "\\text{(3)}\\ \\text{unbegründet}"),
    ]);
    const val = rowVal(m, t0);
    const f2 = mx().t(`\\text{${ROWN[m]}}:\\ ${tn(g.p[m])}+${tp(g.u[m])}\\cdot ${tp(t0)}=`).num(val, misList(val, [mis(cl(g.u[m] * t0), "Zur Zahl des Stützvektors kommt noch das Vielfache des Richtungsvektors hinzu.", "Rechne Stützwert plus Faktor mal t.", 0, "fs.stuetz"), mis(Q[m], "Das ist die Koordinate von Q. Gefragt ist, was sich bei g ergibt.", "Setze t in die Gleichung von g ein.", 0, "fs.q")]), { width: 3 }).done();
    const s2 = {
      ...step(`Berechne die Zeile ${ROWN[m]} mit t = ${fm(t0)}.`, [f2], `Setz dein t in Zeile ${ROWN[m]} ein. Was ergibt Stützwert plus t mal Richtung?`, `${fm(val)}`, [
        W(`Zeile ${ROWN[m]}`, "Stützwert plus Faktor mal t.", `\\text{${ROWN[m]}}:\\ ${tn(g.p[m])}+${tp(g.u[m])}\\cdot ${tp(t0)}=${tn(val)}${Math.abs(val - Q[m]) < 1e-9 ? `=${tn(Q[m])}\\ \\checkmark` : `\\neq ${tn(Q[m])}`}`),
      ]),
      ...(g.p[m] === 0 ? {} : { hintRetry: `Rechne zuerst ${tn(g.u[m])} · ${pf(t0)} = ${tn(cl(g.u[m] * t0))}. Addiere dann den Stützwert ${tn(g.p[m])}.` }),
    };
    steps = [s1, s2];
  } else {
    // Rechnung als Zeilen mit Feldern: Zeile 1 = t aus Zeile I, Zeile 2 = Probe in Zeile m
    const tRow = (tv: number) => Row(`\\text{I}\\colon\\ ${affTex(g.p[0], g.u[0], "t")}`, [`${tn(Q[0])}\\ \\Rightarrow\\ t=`, G(tv, { w: 3, wrong: [{ v: cl(Q[0] - g.p[0]), msg: "Teile noch durch den Faktor vor t." }, { v: -t0, msg: "Prüfe das Vorzeichen beim Umstellen." }] })]);
    const vRow = (val: number, t: number, lea: boolean) => Row(`${rowLbl(m)}${tn(g.p[m])}+${tp(g.u[m])}\\cdot ${tp(t)}`, [G(val, { w: 3, wrong: [{ v: cl(g.u[m] * t0), msg: "Zur Zahl des Stützvektors kommt noch das Vielfache des Richtungsvektors hinzu." }] }), ...(lea ? [`\\ \\neq ${tn(Q[m])}`] : [])]);
    let wrongVal = 0;
    let lea: RRow[], ok: RRow[], why: string;
    if (typ === "B") {
      wrongVal = cl(rowVal(m, t0) + pick(rng, [-2, -1, 1, 2]));
      lea = [tRow(t0), vRow(wrongVal, t0, true)];
      ok = [tRow(t0), vRow(rowVal(m, t0), t0, false)];
      why = `In Zeile ${ROWN[m]} wurde die Koordinate falsch ausgerechnet.`;
    } else {
      const vW = rowVal(m, tW);
      if (Math.abs(vW - Q[m]) < 1e-9) return null;
      lea = [tRow(tW), vRow(vW, tW, true)];
      ok = [tRow(t0), vRow(rowVal(m, t0), t0, false)];
      why = "Die erste Zeile ist falsch nach t aufgelöst: Stützwert auf die andere Seite bringen und durch den Faktor vor t teilen.";
    }
    intro = [lineG("g", g.p, g.u, "t"), qLine, rowsContent(lea), mt("Q\\text{ liegt nicht auf }g.")];
    const s1 = step("In welcher Zeile steckt der Fehler?", [choice()], hint1, opts[right], [
      W("Fehlerzeile", `In Zeile (${right + 1}) steckt der Fehler. ${why}`, numTex(lea.slice(right, right + 1), 0, () => `(${right + 1})`)),
      W("Richtige Zeile", `So lautet Zeile (${right + 1}) richtig:`, numTex(ok.slice(right, right + 1), 0, () => `(${right + 1})`)),
    ]);
    const okVal = rowVal(m, t0);
    const retryFix = typ === "B"
      ? (g.p[m] !== 0 && cl(okVal) !== cl(t0) ? `Rechne zuerst ${tn(g.u[m])} · ${pf(t0)} = ${tn(cl(g.u[m] * t0))}. Addiere dann den Stützwert ${tn(g.p[m])}.` : undefined)
      : `Bringe ${fm(g.p[0])} auf die andere Seite: ${fm(Q[0])} − ${pf(g.p[0])}.` + (g.u[0] !== 1 ? ` Teile dann durch ${pf(g.u[0])}.` : "");
    const s2 = {
      ...fixRowStep({ ok, lea, errRow: right, why, hint: typ === "B" ? `Setz dein t in Zeile ${ROWN[m]} ein. Was ergibt Stützwert plus t mal Richtung?` : `Stell selbst um: Q minus Stützwert, dann geteilt durch die Richtung.`, rowName: (i) => `Zeile (${i + 1})` }),
      ...(retryFix ? { hintRetry: retryFix } : {}),
    };
    steps = [s1, s2];
  }
  const onG = typ !== "A";
  const s3 = step("Liegt Q auf g?", [yesNo(onG, { messageYes: "Die Zeile passt nicht zum eingesetzten t: Q liegt nicht auf g.", messageNo: "Alle drei Zeilen passen zum selben t: Q liegt auf g.", next: "Q liegt nur auf g, wenn alle drei Zeilen zum selben t passen.", short: onG ? "Alle Zeilen passen." : "Eine Zeile passt nicht." })], `In Zeile II müsste ${tn(Q[1])} herauskommen. Stimmt das mit deinem t?`, onG ? "Ja" : "Nein", [
    W("Fazit", onG ? "Alle drei Zeilen sind erfüllt." : `Zeile ${ROWN[m]} ist nicht erfüllt.`, onG ? "Q\\in g" : "Q\\notin g"),
  ]);
  return { intro, steps: typ === "A" ? [...steps, s3] : [steps[0], s3, steps[1]], context: `fs1-${typ}` };
}

function fsLv2(rng: Rng): Draft | null {
  const kind = pick(rng, ["stuetz", "stuetz2", "vz1", "vz2"] as const);
  if (kind === "stuetz" || kind === "stuetz2") {
    let a: Pair;
    if (kind === "stuetz") {
      const par = parallel(rng, false, { fs: [[2, 1], [-1, 1], [3, 1], [-2, 1]], dMax: 2, maxZeros: 0, cap: 10 });
      a = par;
      if (isCollinear(a.p, a.q) && !isZeroV(a.p)) return null;
    } else {
      const c = cross(rng, { range: 3, dMax: 2, maxZeros: 0, cap: 8 });
      const p = retry(() => { const x = randV(rng, -3, 3, { noZero: true }); return x; });
      const f = pick(rng, [2, -1, 3, -2]);
      a = { p, u: c.u, q: mulV(p, f) as V3, v: c.v };
      if (isCollinear(a.u, a.v)) return null;
    }
    const truthPar = kind === "stuetz";
    const claimPar = !truthPar;
    const fq = kind === "stuetz2" ? cl(a.q[0] / a.p[0]) : 0;
    const l1b = `\\vec{p}=${texVec(a.p)},\\ \\vec{q}=${texVec(a.q)}`;
    const l1c = kind === "stuetz2" ? `\\vec{q}=${tp(fq)}\\cdot\\vec{p}` : "\\vec{p}\\text{ und }\\vec{q}\\text{ sind keine Vielfachen.}";
    const l2 = claimPar ? "g\\text{ und }h\\text{ sind parallel.}" : "g\\text{ und }h\\text{ sind nicht parallel.}";
    const right = "Er hat die Stützvektoren verglichen, aber die Richtungsvektoren entscheiden.";
    const s1 = step("Was ist an dieser Lösung falsch?", [...pairG(a, ["t", "s"]), work([l1b, l1c, l2]), choiceOptions(rng, right, [
      { text: "Die Rechnung ist richtig, denn parallele Geraden haben vielfache Stützvektoren.", message: "Parallel hängt nur von der Richtung ab: Die Richtungsvektoren müssen Vielfache voneinander sein." },
      { text: "Es fehlt die Punktprobe mit dem Stützpunkt, ohne sie ist die Lage offen.", message: "Die Punktprobe unterscheidet identisch von parallel und verschieden. Ob die Geraden parallel sind, entscheiden die Richtungsvektoren." },
    ])], `Prüfe den Plan: Welche Bedingung gehört zu parallel, und welche wurde geprüft?`, right, [
      W("Fehler", "Parallel hängt von den Richtungsvektoren ab, nicht von den Stützvektoren.", "\\vec{u}\\parallel\\vec{v}\\ \\Leftrightarrow\\ \\vec{v}=r\\cdot\\vec{u}"),
    ]);
    const r0 = cl(a.v[0] / a.u[0]);
    const f2 = mx().t(`${tn(a.v[0])}=r\\cdot ${tp(a.u[0])}\\ \\Rightarrow\\ r=`).num(r0, misList(r0, [mis(cl(a.u[0] / a.v[0]), "Das ist der Kehrwert: gesucht ist r mit v = r · u.", "Teile die Komponente von v durch die von u.", 0, "fs.kehrwert")]), { width: 3 }).done();
    const s2 = {
      ...step("Vergleiche die Richtungsvektoren: Bestimme r aus der ersten Zeile mit v = r · u.", [f2], `In Zeile I steht v = r · u. Wie bekommst du r?`, `r = ${fm(r0)}`, [
        W("Faktor", "Aus der ersten Zeile.", `\\text{I}:\\ ${tn(a.v[0])}=r\\cdot ${tp(a.u[0])}\\ \\Rightarrow\\ r=${rTex(r0)}`),
        W("Probe", truthPar ? "Der Faktor passt in jeder Zeile." : "Der Faktor passt nicht in jeder Zeile.", truthPar ? `${rP(r0)}\\cdot ${texVec(a.u)}=${texVec(a.v)}` : `${rP(r0)}\\cdot ${texVec(a.u)}\\neq ${texVec(a.v)}`),
      ]),
      ...(cl(r0) === cl(a.v[0]) || cl(r0) === cl(a.u[0]) ? {} : { hintRetry: `In Zeile I rechnest du r = ${tn(a.v[0])} : ${pf(a.u[0])}. Prüfe deinen Faktor danach in den anderen Zeilen.` }),
    };
    const o2 = ["g und h sind parallel", "g und h sind nicht parallel"];
    const s3 = step("Was ist das richtige Ergebnis?", [twoFixed(o2 as [string, string], truthPar ? 0 : 1, truthPar ? "Mit r passt jede Zeile: Die Richtungsvektoren sind kollinear." : "Der Faktor passt nicht in jeder Zeile: Die Richtungsvektoren sind nicht kollinear.", { next: "Prüfe, ob der Faktor aus der ersten Zeile in allen drei Zeilen passt.", short: truthPar ? "Alle Zeilen passen." : "Eine Zeile passt nicht." })], `Passt der Faktor r aus Schritt 1 auch in den anderen beiden Zeilen?`, o2[truthPar ? 0 : 1], [
      W("Ergebnis", truthPar ? "Kollineare Richtungsvektoren: parallel." : "Nicht kollineare Richtungsvektoren: nicht parallel.", truthPar ? "g\\parallel h" : "g\\not\\parallel h"),
    ]);
    return { intro: [], steps: [s1, s2, s3], context: `fs2-${kind}` };
  }
  // Vorzeichenfehler beim Gleichsetzen und Umstellen
  const c0 = cross(rng, { range: 3, dMax: 2, maxZeros: 1, cap: 8 });
  const i = [0, 1, 2].find((x) => c0.v[x] !== 0 && Math.abs(c0.v[x]) !== 0)!;
  const vi = c0.v[i], ui = c0.u[i], pi = c0.p[i], qi = c0.q[i];
  const Rn = ROWN[i];
  const cr = cl(qi - pi);
  const e1 = kind === "vz1";
  // vz1: Fehler in Zeile (1) (Vorzeichen bei s), vz2: Fehler in Zeile (2) (Umstellen)
  const row1 = (c: number) => Row(`\\text{${Rn}}\\colon\\ ${affTex(pi, ui, "r")}`, [`${tn(qi)}+\\left(`, G(c, { w: 3 }), "\\right)\\cdot s"]);
  const row2 = (c: number) => Row(["\\Rightarrow\\ ", G(ui, { old: true }), "\\cdot r+\\left(", G(c, { w: 3 }), "\\right)\\cdot s"], [G(cr, { old: true })]);
  // Lea: in Zeile (1) steht bei s das falsche Vorzeichen (folgt in Zeile (2) weiter) bzw. in Zeile (2) wurde s ohne Vorzeichenwechsel verschoben
  const lea: RRow[] = e1 ? [row1(-vi), row2(vi)] : [row1(vi), row2(vi)];
  const ok: RRow[] = [row1(vi), row2(-vi)];
  const errRow = e1 ? 0 : 1;
  const why = e1 ? "Beim Gleichsetzen steht bei s die Komponente von h mit ihrem Vorzeichen." : "Beim Umstellen wechselt das Vorzeichen von s.";
  const opts = LINEOPT(2);
  const intro: Content[] = [...pairG(c0, ["r", "s"]), rowsContent(lea)];
  const s1 = step("In welcher Zeile steckt der Fehler?", [{ t: "choice", options: opts, answer: [errRow], mistakes: [{ option: 1 - errRow, message: e1 ? "Zeile (2) folgt aus Zeile (1). Der Fehler liegt davor: im Gleichsetzen." : "Zeile (1) ist richtig gleichgesetzt. Der Fehler liegt im Umstellen.", next: "Vergleiche Zeile (1) mit der Zeile der Geraden.", row: 0, short: "Hier ist kein Fehler." }] }], e1 ? "Vergleiche beide Zeilen mit den Zahlen aus g und h: Stimmt das Vorzeichen vor s?" : "Wenn s auf die andere Seite geht: Welches Vorzeichen bekommt es dann?", opts[errRow], [
    W("Fehlerzeile", `In Zeile (${errRow + 1}) steckt der Fehler. ${why}`, numTex(lea.slice(errRow, errRow + 1), 0, () => `(${errRow + 1})`)),
    W("Richtige Zeile", `So lautet Zeile (${errRow + 1}) richtig:`, numTex(ok.slice(errRow, errRow + 1), 0, () => `(${errRow + 1})`)),
  ]);
  const rightT = e1 ? "Beim Gleichsetzen wurde das Vorzeichen von s falsch übernommen." : "Beim Umstellen wurde das Vorzeichen von s nicht gewechselt.";
  const sMid = step("Was ist in dieser Zeile passiert?", [choiceOptions(rng, rightT, [
    { text: "Die Zahlen des Stützvektors wurden vertauscht.", message: "Die Stützvektor-Zahlen stehen an der richtigen Stelle." },
    { text: "Die Zahl vor r wurde falsch abgeschrieben.", message: "Die Zahl vor r stimmt mit dem Richtungsvektor von g überein." },
  ])], "Mit welchem Vorzeichen steht die Zahl von h vor s?", rightT, [W("Fehler", why)]);
  const s2 = fixRowStep({ ok, lea, errRow, why, hint: e1 ? "Setz das Vorzeichen von s aus h ein. Was steht dann in der Zeile?" : "Beim Umstellen: Was wird aus dem Term mit s auf der anderen Seite?", rowName: (n) => `Zeile (${n + 1})` });
  return { intro, steps: [s1, sMid, s2], context: `fs2-${kind}` };
}
function choiceOptions(rng: Rng, right: string, wrong: { text: string; message: string }[]): Content {
  const all = shuffle(rng, [{ text: right, message: "" }, ...wrong]);
  const ri = all.findIndex((o) => o.text === right);
  return { t: "choice", options: all.map((o) => o.text), answer: [ri], mistakes: all.map((o, i) => (i === ri ? null : { option: i, message: o.message, next: "Überlege, welche Vektoren über die Lage entscheiden.", row: 0, short: "Passt nicht." })).filter((m): m is NonNullable<typeof m> => !!m) };
}

function fsLv3(rng: Rng): Draft | null {
  const base = (() => {
    const u = retry(() => { const d = randDir(rng, 3, { maxZeros: 1 }); return d[0] !== 0 ? d : null; });
    const f = pick(rng, [2, -1, 3, -2]);
    const p = randV(rng, -3, 4);
    const t1 = pick(rng, [-2, -1, 1, 2, 3]);
    const same = rng() < 0.4;
    let q = addV(p, mulV(u, t1)) as V3;
    if (!same) {
      const pat = pick(rng, ["II", "III", "both"] as const);
      q = [...q] as V3;
      if (pat !== "III") q[1] = cl(q[1] + pick(rng, [-2, -1, 1, 2]));
      if (pat !== "II") q[2] = cl(q[2] + pick(rng, [-2, -1, 1, 2]));
    }
    return { g: { p, u }, h: { q, v: mulV(u, f) as V3 }, f, t1, same };
  })();
  const { g, h, f, t1 } = base;
  const kind = kindOf({ p: g.p, u: g.u, q: h.q, v: h.v });
  if (kind !== "identisch" && kind !== "parallel") return null;
  if ([g.p, h.q, h.v].some((w) => w.some((x) => Math.abs(x) > 12))) return null;
  const II = cl(g.p[1] + t1 * g.u[1]);
  const III = cl(g.p[2] + t1 * g.u[2]);
  const variant = pick(rng, ["A", "A", "A", "ok", "B", "B"] as const);
  const rowLn = (i: number, val: number) => `\\text{${ROWN[i]}}:\\ ${tn(g.p[i])}+${tp(g.u[i])}\\cdot ${tp(t1)}=${tn(val)}${Math.abs(val - h.q[i]) < 1e-9 ? "\\ \\checkmark" : `\\neq ${tn(h.q[i])}`}`;
  const tLine = `\\text{I}:\\ ${affTex(g.p[0], g.u[0], "t")}=${tn(h.q[0])}\\ \\Rightarrow\\ t=${tn(t1)}`;
  const verdict = kind === "identisch" ? "g=h" : "g\\parallel h,\\ g\\neq h";
  const fWrong = variant === "B" ? pick(rng, [f + 1, f - 1, -f, f * 2].filter((x) => x !== f && x !== 0)) : f;
  const w1 = variant === "ok"
    ? work([`\\vec{v}=${rP(fWrong)}\\cdot\\vec{u}\\ \\Rightarrow\\ \\text{kollinear}`, tLine, rowLn(1, II), rowLn(2, III), verdict])
    : variant === "A" ? work([`\\vec{v}=${rP(fWrong)}\\cdot\\vec{u}\\ \\Rightarrow\\ \\text{kollinear}`, "g\\text{ und }h\\text{ sind identisch.}"]) : null;
  const factorRow = (x: number) => Row("\\vec{v}", [G(x, { w: 3, wrong: [{ v: cl(1 / f), msg: "Das ist der Kehrwert: gesucht ist r mit v = r · u." }] }), "\\cdot\\vec{u}\\ \\Rightarrow\\ \\text{kollinear}"]);
  const leaB: RRow[] = [factorRow(fWrong)], okB: RRow[] = [factorRow(f)];
  const leaDisplay: Content[] = variant === "B" ? [rowsContent(leaB), mt("g\\text{ und }h\\text{ sind parallel.}")] : [w1!];
  const optsAll = ["Die Punktprobe mit dem Stützpunkt von h fehlt", "Der Faktor aus den Richtungsvektoren ist falsch", "Die Rechnung ist richtig"];
  const order = shuffle(rng, [0, 1, 2]);
  const opts = order.map((i) => optsAll[i]);
  const rightKind = variant === "A" ? 0 : variant === "B" ? 1 : 2;
  const right = order.indexOf(rightKind);
  const msgFor = (kindIdx: number): string => {
    if (variant === "ok") return kindIdx === 0 ? "Die Punktprobe steht in der Lösung: t aus Zeile I, dann Zeile II und III." : "Der Faktor passt in jeder Zeile.";
    if (variant === "A") return kindIdx === 1 ? `Der Faktor ${fm(f)} passt in jeder Zeile: Die Richtungsvektoren sind kollinear.` : "Kollineare Richtungsvektoren genügen nur für „parallel“. Ob die Geraden identisch sind, zeigt erst die Punktprobe.";
    return kindIdx === 0 ? "Hier steht nur „parallel“. Dafür genügt der Faktor, eine Punktprobe wird nicht gebraucht." : `Die Rechnung enthält einen Fehler: ${fm(fWrong)} · u ergibt nicht v.`;
  };
  const s1 = step("Prüfe die Lösung. Was stimmt nicht?", [{ t: "choice", options: opts, answer: [right], mistakes: opts.map((_o, i) => (i === right ? null : { option: i, message: msgFor(order[i]), next: "Prüfe jede Zeile der Lösung einzeln.", row: 0, short: "Passt nicht." })).filter((m): m is NonNullable<typeof m> => !!m) }], `Prüfe den Plan Schritt für Schritt: Richtungen, Faktor, Punktprobe. Welche Schritte sind belegt?`, opts[right], [
    W("Beurteilung", variant === "ok" ? "Faktor, Punktprobe und Schluss sind richtig." : variant === "A" ? "Nach dem Faktor muss die Punktprobe folgen: Liegt der Stützpunkt von h auf g?" : `Der Faktor muss ${fm(f)} sein, nicht ${fm(fWrong)}.`, variant === "ok" ? "\\text{kein Fehler}" : variant === "A" ? "\\text{Punktprobe fehlt}" : `\\vec{v}=${rP(f)}\\cdot\\vec{u}`),
  ]);
  const idxA = order.indexOf(0), idxB = order.indexOf(1);
  const fN = mx().t(`\\begin{aligned}\\text{I}:\\ &${affTex(g.p[0], g.u[0], "t")}=${tn(h.q[0])}\\ \\Rightarrow\\ t=`).num(t1, misList(t1, [mis(cl(h.q[0] - g.p[0]), "Teile noch durch den Faktor vor t.", "Löse die Gleichung nach t.", 0, "fs3.nicht-geteilt"), mis(-t1, "Prüfe das Vorzeichen beim Umstellen.", "Bringe zuerst den Stützwert auf die andere Seite.", 0, "fs3.vz")]), { width: 3 })
    .t(`\\\\ \\text{II}:\\ &${tn(g.p[1])}+${tp(g.u[1])}\\cdot t=`).num(II, misList(II, [mis(h.q[1], "Das ist die Koordinate des Stützpunkts von h. Gefragt ist, was sich bei g ergibt.", "Setze t in die Gleichung von g ein.", 0, "fs3.q")]), { width: 3 }).t("\\end{aligned}").done();
  const o2 = ["g und h sind identisch", "g und h sind parallel und verschieden"];
  const rr = kind === "identisch" ? 0 : 1;
    const o3: [string, string] = ["Ja, das Fazit stimmt", "Nein, das Fazit stimmt nicht"];
  const stepsA: ReturnType<typeof step>[] = [
    { ...step("Führe die fehlende Punktprobe aus: Bestimme t aus Zeile I und berechne die linke Seite von Zeile II.", [fN], `In Zeile I steht der Stützwert von g plus t mal Richtung gleich dem Stützwert von h. Wie isolierst du t?`, `t = ${fm(t1)}`, [
      W("Zeile I", "Aus der ersten Zeile folgt t.", tLine),
      W("Zeile II", "t einsetzen und mit dem Stützpunkt von h vergleichen.", rowLn(1, II)),
    ]), ...(cl(t1) === cl(h.q[0]) || cl(t1) === cl(g.p[0]) || cl(t1) === cl(g.u[0]) ? {} : { hintRetry: `In Zeile I bringst du ${fm(g.p[0])} auf die andere Seite: ${fm(h.q[0])} − ${pf(g.p[0])}.` + (g.u[0] !== 1 ? ` Teile dann durch ${pf(g.u[0])}.` : "") }), showIf: { step: 0, equals: [idxA] } },
    { ...step("Was ist das richtige Ergebnis? Prüfe auch die dritte Zeile.", [twoFixed(o2 as [string, string], rr as 0 | 1, kind === "identisch" ? "Der Stützpunkt von h erfüllt alle drei Zeilen: Er liegt auf g." : `Der Stützpunkt von h liegt nicht auf g: In Zeile ${II === h.q[1] ? "III" : "II"} passt die Koordinate nicht.`, { next: "Der Stützpunkt muss in allen drei Zeilen passen.", short: kind === "identisch" ? "Alle Zeilen passen." : "Eine Zeile passt nicht." })], "Liegt der Stützpunkt von h in allen 3 Zeilen auf g?", o2[rr], [
      W("Ergebnis", kind === "identisch" ? "Alle drei Zeilen der Punktprobe sind erfüllt." : "Mindestens eine Zeile der Punktprobe ist nicht erfüllt.", verdict),
    ]), hintRetry: `Setz t = ${fm(t1)} in Zeile II ein: ${tn(g.p[1])} + ${pf(g.u[1])} · ${fm(t1)} = ${tn(II)}. Prüfe dann Zeile III.`, showIf: { step: 0, equals: [idxA] } },
  ];
  const stepsB: ReturnType<typeof step>[] = [
    { ...step("Stimmt das Fazit „parallel“ trotz des falschen Faktors?", [twoFixed(o3, 0, "Die Richtungsvektoren sind auch mit dem richtigen Faktor kollinear: Die Geraden sind parallel.", { next: "Kollinear bleibt kollinear; nur der Faktor war falsch.", short: "Weiterhin kollinear." })], `Gibt es einen Faktor r mit v = r · u, auch wenn ${fm(fWrong)} nicht stimmt? Was folgt daraus für die Lage?`, o3[0], [
      W("Fazit", "Es gibt einen Faktor: Die Richtungsvektoren sind kollinear, also sind die Geraden parallel.", "g\\parallel h"),
    ]), showIf: { step: 0, equals: [idxB] } },
  ];
  const whyB = "Der Faktor muss v = r · u erfüllen: Teile eine Komponente von v durch die entsprechende Komponente von u.";
  const iu = g.u.findIndex((x) => x !== 0);
  stepsB.push({
    ...fixRowStep({ ok: okB, lea: leaB, errRow: 0, why: whyB, hint: `In Zeile (1): Wie oft passt die Richtung von g in die von h? Teile v durch u.`, rowName: () => "Zeile (1)" }),
    ...(iu >= 0 && cl(f) !== cl(h.v[iu]) && cl(f) !== cl(g.u[iu]) ? { hintRetry: `In Zeile (1) rechnest du r = ${tn(h.v[iu])} : ${pf(g.u[iu])}. Prüfe deinen Faktor danach in den anderen Zeilen.` } : {}),
    showIf: { step: 0, equals: [idxB] },
  });
  return { intro: [...pairG({ p: g.p, u: g.u, q: h.q, v: h.v }, ["t", "s"]), ...leaDisplay], steps: [s1, ...(variant === "B" ? stepsB : stepsA)], context: `fs3-${variant}-${kind}` };
}
reg("lage-fehlersuche", fsLv1, fsLv2, fsLv3);
void text; void N; void crossV; void randInt; void LAGE_TXT; void lageChoice; void skewFrom; void parallel;
