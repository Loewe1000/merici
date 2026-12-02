// Jahrgang 12/13 · Streifzug „Bedingte Wahrscheinlichkeiten und Lernen aus Erfahrung“ (Teil C, 5):
// bayes-gesamtwahrscheinlichkeit, bayes-posteriori, bayes-folge. Siehe scratchpad q/DESIGN-KAP8.md (Streifzug).
// Behälter A, B, C mit roten und weißen Kugeln; alle Rechnungen exakt mit Brüchen.

import type { Content, Inline, Rng } from "../types";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
/** Folgeschritt: Einleitung und Bild stehen schon über Schritt 1 – nur die neuen Knoten zeigen; der erste zählt wie [...intro, er] */
const later = (intro: Content[], ...nodes: Content[]): Content[] => [keyLike(nodes[0], [...intro, nodes[0]]), ...nodes.slice(1)];
import { blk, growTree, treeContent, rIn, tabV } from "./util-k12-k8";
import { testTable, ffContent } from "./util-k12-k8-tafel";
import { qText, q, qmul, qsub, qv } from "./util-k12-k8b";
import {
  type Draft, type MOpt, type Rat,
  R1, bf, choiceOpts, dText, nf, pick, pm, rAdd, rCmp, rDiv, rEq, rMul, rSub, rSum, rText, rTex, rVal, rat, sample, shuffle, step, text, until, wl, randInt, rIsDec, range,
} from "./util-k12-k8c";
import { fml as fmlA } from "./util-k12-k8";

void [tabV, qmul, qsub, ffContent, qText];

interface Cont { sg: string; pl: string; g: "f" | "m" }
const CONTS: Cont[] = [{ sg: "Dose", pl: "Dosen", g: "f" }, { sg: "Urne", pl: "Urnen", g: "f" }, { sg: "Beutel", pl: "Beutel", g: "m" }, { sg: "Schachtel", pl: "Schachteln", g: "f" }, { sg: "Behälter", pl: "Behälter", g: "m" }];
const ausGew = (c: Cont): string => `Aus ${c.g === "f" ? "der gewählten" : "dem gewählten"} ${c.sg}`;
const einA = (c: Cont): string => (c.g === "f" ? "Eine" : "Ein");
const names = ["A", "B", "C"];
type Color = "rot" | "weiß";
const dec = (r: Rat): string => rTex(r, "dec");
const D = (r: Rat): string => dText(rVal(r));

/** Behälter mit r roten von m Kugeln */
interface Bx { r: number; m: number }
const pRed = (b: Bx): Rat => rat(b.r, b.m);
const pOf = (b: Bx, col: Color): Rat => (col === "rot" ? pRed(b) : rSub(R1, pRed(b)));
const bxText = (n: string, b: Bx): string => `In ${n} liegen ${b.r} rote und ${b.m - b.r} weiße Kugeln`;
/** Gesamtwahrscheinlichkeit */
const total = (priors: Rat[], bs: Bx[], col: Color): Rat => rSum(priors.map((p, i) => rMul(p, pOf(bs[i], col))));
const post = (priors: Rat[], bs: Bx[], col: Color): Rat[] => { const t = total(priors, bs, col); return priors.map((p, i) => rDiv(rMul(p, pOf(bs[i], col)), t)); };
const colAcc = (c: Color): string => (c === "rot" ? "rot" : "weiß");
const P1 = (col: Color): string => `P(\\text{${colAcc(col)}})`;
/** Behälter nebeneinander mit roten und weißen Kugeln (Anzahlen wie im Text; die gezogene Kugel ist nicht gekennzeichnet) */
const boxesPic = (c: Cont, bs: Bx[]): Content => keyless({ t: "chance", devices: bs.map((b, i) => ({
  k: "urn" as const, name: `${c.sg} ${names[i]}`, ...(c.sg === "Urne" ? {} : { vessel: "box" as const }),
  balls: [{ color: "coral" as const, n: b.r }, { color: "white" as const, n: b.m - b.r }],
})) });

// ===========================================================================
// bayes-gesamtwahrscheinlichkeit

function twoBoxes(rng: Rng): Bx[] {
  return until(() => [{ m: pick(rng, [4, 5, 10]), r: 0 }, { m: pick(rng, [4, 5, 10]), r: 0 }].map((b) => ({ ...b, r: randInt(rng, 1, b.m - 1) })), (bs) => !rEq(pRed(bs[0]), pRed(bs[1])));
}
function gesL1(rng: Rng): Draft {
  const c = pick(rng, CONTS);
  const bs = twoBoxes(rng);
  const col = pick(rng, ["rot", "weiß"] as Color[]);
  const half = rat(1, 2);
  const intro: Content[] = [text(`Es gibt zwei äußerlich gleiche ${c.pl} A und B. ${bxText("A", bs[0])}, ${bxText("B", bs[1]).replace("In B liegen", "in B liegen")}. ${einA(c)} ${c.sg} wird zufällig gewählt (beide gleich wahrscheinlich), daraus wird eine Kugel gezogen.`), boxesPic(c, bs)];
  const nodes = growTree(2, (path) => (path.length === 0 ? [{ label: "A", p: half }, { label: "B", p: half }] : (() => { const b = bs[path[0].label === "A" ? 0 : 1]; return [{ label: "rot", p: pRed(b) }, { label: "weiß", p: rSub(R1, pRed(b)) }]; })()));
  const tree = treeContent(nodes, {
    p: (path) => {
      const here = path[path.length - 1];
      if (path.length === 1) return rIn(here.p, "auto");
      const bi = path[0].label === "A" ? 0 : 1;
      const wrongP = pOf(bs[1 - bi], here.label as Color);
      return [nf(here.p, { width: 5, decimal: true, mistakes: rEq(wrongP, here.p) ? [] : [pm(rVal(wrongP), "Das ist der Anteil im anderen Behälter.", "Du hast den falschen Behälter betrachtet.", "Zähle im gewählten Behälter, wie viele Kugeln diese Farbe haben.")] })];
    },
  });
  const s1 = step("Trage die Wahrscheinlichkeiten der zweiten Stufe ein (als Dezimalzahl).", [...intro, tree],
    `In A sind ${bs[0].r} von ${bs[0].m} Kugeln rot, in B ${bs[1].r} von ${bs[1].m} Kugeln. Welcher Anteil in A und in B ist rot, welcher weiß?`, "Zweite Stufe: Anteil der Farbe im gewählten Behälter.",
    bs.map((b, i) => wl(`Behälter ${names[i]}`, `${b.r} rote von ${b.m} Kugeln.`, `P_{${names[i]}}(\\text{rot})=\\frac{${b.r}}{${b.m}}=${dec(pRed(b))}`)));
  s1.hintRetry = `In A sind ${bs[0].r} von ${bs[0].m} Kugeln rot, also rechnest du ${bs[0].r} : ${bs[0].m}. Für weiß ziehst du das von 1 ab.`;
  const pc = total([half, half], bs, col);
  const pathA = rMul(half, pOf(bs[0], col)), pathB = rMul(half, pOf(bs[1], col));
  const s2 = step(`Berechne $${P1(col)}$ als Dezimalzahl.`, later(intro, text(`$${P1(col)}=$`, nf(pc, { width: 5, decimal: true, mistakes: [pm(rVal(pathA), "Das ist nur der Pfad über A. Es gibt noch den Pfad über B.", "Du hast nur einen Pfad berücksichtigt.", "Addiere die Pfade, die zu dieser Farbe führen."), pm(rVal(rAdd(pOf(bs[0], col), pOf(bs[1], col))), "Die Wege müssen mit der Wahl des Behälters (je 1/2) gewichtet werden.", "Du hast die Behälterwahl nicht berücksichtigt.", "Multipliziere jeden Pfad mit der Wahrscheinlichkeit der Behälterwahl.")] }))),
    "Addiere die Pfade, die zu dieser Farbe führen.", `P(${col}) = ${D(pc)}`,
    [wl("Pfade addieren", "Die Farbe kann über A oder über B gezogen werden.", `${P1(col)}=\\frac{1}{2}\\cdot ${dec(pOf(bs[0], col))}+\\frac{1}{2}\\cdot ${dec(pOf(bs[1], col))}=${dec(rAdd(pathA, pathB))}`)]);
  s2.hintRetry = `Der Pfad über A ist die Hälfte von ${D(pOf(bs[0], col))}, der über B die Hälfte von ${D(pOf(bs[1], col))}. Addiere beide Pfade.`;
  return { steps: [s1, s2], context: `ges1 ${col}` };
}

function threeBoxes(rng: Rng, mixed: boolean): Bx[] {
  if (!mixed) {
    const m = pick(rng, [5, 10]);
    const rs = shuffle(rng, until(() => sample(rng, range(1, m - 1), 3), (x) => new Set(x).size === 3));
    return rs.map((r) => ({ r, m }));
  }
  return until(() => [0, 1, 2].map(() => { const m = pick(rng, [4, 5, 10]); return { m, r: randInt(rng, 1, m - 1) }; }), (bs) => new Set(bs.map((b) => rVal(pRed(b)))).size === 3);
}
function gesL2(rng: Rng): Draft {
  const c = pick(rng, CONTS);
  const bs = threeBoxes(rng, false);
  const col = pick(rng, ["rot", "weiß"] as Color[]);
  const third = rat(1, 3);
  const intro: Content[] = [text(`Es gibt drei äußerlich gleiche ${c.pl} A, B und C. ${bxText("A", bs[0])}, ${bxText("B", bs[1]).replace("In B liegen", "in B liegen")} und ${bxText("C", bs[2]).replace("In C liegen", "in C liegen")}. ${einA(c)} ${c.sg} wird zufällig gewählt (alle gleich wahrscheinlich), daraus wird eine Kugel gezogen.`), boxesPic(c, bs)];
  const cnt = (b: Bx) => (col === "rot" ? b.r : b.m - b.r);
  const parts = [`${P1(col)}=`, ...bs.flatMap((b, i) => [...(i ? ["+"] : []), "\\frac{1}{3}\\cdot ", { fg: pOf(b, col), reduce: false as const, wrong: [[pOf(b, col === "rot" ? "weiß" : "rot"), "Gesucht ist der Anteil der anderen Farbe."] as [Rat, string]] }])];
  const s1 = step(`Ergänze die Rechnung für $${P1(col)}$: Wie viele der Kugeln jedes Behälters haben diese Farbe, wie viele Kugeln liegen insgesamt darin?`, [...intro, fmlA(parts as never)],
    `A hat ${cnt(bs[0])} von ${bs[0].m} Kugeln ${col}, B ${cnt(bs[1])} von ${bs[1].m}, C ${cnt(bs[2])} von ${bs[2].m}. Welcher Anteil gehört zu jedem Behälter?`, `P(${col}) als Summe über die Behälter`,
    [wl("Pfade", "Jeder Behälter trägt mit seiner Wahrscheinlichkeit 1/3 und dem Anteil der Farbe bei.", `${P1(col)}=${bs.map((b) => `\\frac{1}{3}\\cdot\\frac{${cnt(b)}}{${b.m}}`).join("+")}`)]);
  s1.hintRetry = `Schreibe für A den Bruch ${cnt(bs[0])}/${bs[0].m} und kürze ihn, wenn es geht. Mache dasselbe für B und C.`;
  const pc = total([third, third, third], bs, col);
  const s2 = step(`Berechne $${P1(col)}$ als Bruch.`, later(intro, text(`$${P1(col)}=$`, bf(pc, [[rMul(third, pOf(bs[0], col)), "Das ist nur der Pfad über A. Alle drei Behälter tragen bei."], [pOf(bs[2], col), "Das ist nur der Anteil in einem Behälter; alle drei tragen mit Gewicht 1/3 bei."]]))),
    "Addiere die drei Produkte und kürze.", `P(${col}) = ${rText(pc, "frac")}`,
    [wl("Summe", "Drei Pfade addieren.", `${P1(col)}=\\frac{1}{3}\\left(${bs.map((b) => rTex(pOf(b, col), "frac")).join("+")}\\right)=${rTex(pc, "frac")}`)]);
  s2.hintRetry = `Alle drei Behälter sind gleich groß und werden gleich oft gewählt. Addiere die drei Anteile und teile die Summe durch drei.`;
  return { steps: [s1, s2], context: `ges2 ${col}` };
}

const PRIOR3: Rat[][] = [[rat(2, 10), rat(5, 10), rat(3, 10)], [rat(1, 10), rat(6, 10), rat(3, 10)], [rat(3, 10), rat(3, 10), rat(4, 10)], [rat(4, 10), rat(4, 10), rat(2, 10)], [rat(5, 10), rat(2, 10), rat(3, 10)], [rat(1, 10), rat(4, 10), rat(5, 10)], [rat(6, 10), rat(1, 10), rat(3, 10)], [rat(2, 10), rat(2, 10), rat(6, 10)]];
function gesL3(rng: Rng): Draft {
  const c = pick(rng, CONTS);
  const bs = until(() => threeBoxes(rng, true), (b) => b.every((x) => x.m !== 4));
  const priors = pick(rng, PRIOR3);
  const col = pick(rng, ["rot", "weiß"] as Color[]);
  const intro: Content[] = [text(`Es gibt drei äußerlich gleiche ${c.pl} A, B und C. ${bxText("A", bs[0])}, ${bxText("B", bs[1]).replace("In B liegen", "in B liegen")} und ${bxText("C", bs[2]).replace("In C liegen", "in C liegen")}. ${einA(c)} ${c.sg} wird mit den Wahrscheinlichkeiten ${priors.map((p) => dText(rVal(p))).join(" | ")} für A | B | C gewählt, daraus wird eine Kugel gezogen.`)];
  const nodes = growTree(2, (path) => (path.length === 0 ? names.map((n, i) => ({ label: n, p: priors[i] })) : (() => { const i = names.indexOf(path[0].label); return [{ label: "rot", p: pRed(bs[i]) }, { label: "weiß", p: rSub(R1, pRed(bs[i])) }]; })()));
  const pathVal = (path: { label: string }[]): Rat => { const i = names.indexOf(path[0].label); return rMul(priors[i], pOf(bs[i], path[1].label as Color)); };
  const tree = treeContent(nodes, {
    sty: "dec", endHead: "P(Pfad)",
    end: (path) => (path[1].label === col ? [nf(pathVal(path), { width: 5, decimal: true, mistakes: [pm(rVal(pOf(bs[names.indexOf(path[0].label)], col)), "Das ist nur der Ast der zweiten Stufe. Multipliziere mit dem Ast der ersten Stufe.", "Du hast nur einen Ast beachtet.", "Pfadregel: erster Ast mal zweiter Ast.")].filter((m) => Math.abs(m.value - rVal(pathVal(path))) > 1e-9) })] : null),
  });
  const s1 = step(`Berechne die Wahrscheinlichkeiten der Pfade zu „${colAcc(col)}“ (als Dezimalzahl).`, [...intro, tree],
    `A wird mit ${dText(rVal(priors[0]))} gewählt. Wie groß ist dort der Anteil von ${colAcc(col)}?`, "Pfade zu der Farbe",
    names.map((n, i) => wl(`Pfad ${n} → ${colAcc(col)}`, "Erster Ast mal zweiter Ast.", `${dec(priors[i])}\\cdot ${dec(pOf(bs[i], col))}=${dec(rMul(priors[i], pOf(bs[i], col)))}`)));
  s1.hintRetry = `Beim Pfad A multiplizierst du ${dText(rVal(priors[0]))} mit dem Anteil von ${colAcc(col)} in A. Rechne B und C genauso.`;
  const pc = total(priors, bs, col);
  const best = names.map((_, i) => rMul(priors[i], pOf(bs[i], col)));
  const s2 = step(`Berechne $${P1(col)}$ als Dezimalzahl.`, later(intro, text(`$${P1(col)}=$`, nf(pc, { width: 5, decimal: true, mistakes: [pm(rVal(best.reduce((a, b) => (rCmp(a, b) >= 0 ? a : b))), "Das ist nur der größte Pfad. Alle drei Behälter tragen bei.", "Du hast nur einen Behälter berücksichtigt.", "Addiere alle drei Pfade."), pm(rVal(rSum(names.map((_, i) => pOf(bs[i], col)))) / 3, "Die Behälter werden nicht gleich oft gewählt: Gewichte mit den Wahrscheinlichkeiten der Wahl.", "Du hast die Anteile einfach gemittelt.", "Addiere die Pfadwahrscheinlichkeiten.")] }))),
    "Addiere die Pfade aus dem Baum.", `P(${col}) = ${D(pc)}`,
    [wl("Summe der Pfade", "Alle drei Pfade zu der Farbe.", `${P1(col)}=${best.map((b) => dec(b)).join("+")}=${dec(pc)}`)]);
  s2.hintRetry = `Der Pfad A ist ${dText(rVal(priors[0]))} · ${dText(rVal(pOf(bs[0], col)))}. Addiere die drei Pfade.`;
  return { steps: [s1, s2], context: `ges3 ${col}` };
}
export const gesamtBlock = blk("bayes-gesamtwahrscheinlichkeit", (level, rng) => (level === 1 ? gesL1(rng) : level === 2 ? gesL2(rng) : gesL3(rng)));

// ===========================================================================
// bayes-posteriori

function postL1(rng: Rng): Draft {
  const c = pick(rng, CONTS);
  const bs = twoBoxes(rng);
  const col = pick(rng, ["rot", "weiß"] as Color[]);
  const hi = pick(rng, [0, 1]);
  const half = rat(1, 2);
  const pri = [half, half];
  const pc = total(pri, bs, col);
  const po = post(pri, bs, col);
  if (rEq(pc, rat(1, 1)) || po[hi].d === 1) return postL1(rng);
  const H = names[hi];
  const intro: Content[] = [text(`Es gibt zwei äußerlich gleiche ${c.pl} A und B. ${bxText("A", bs[0])}, ${bxText("B", bs[1]).replace("In B liegen", "in B liegen")}. ${einA(c)} ${c.sg} wird zufällig gewählt (beide gleich wahrscheinlich). ${ausGew(c)} wird eine Kugel gezogen: Sie ist ${colAcc(col)}.`), boxesPic(c, bs)];
  const s1 = step(`Berechne $${P1(col)}$ als Bruch.`, [...intro, text(`$${P1(col)}=$`, bf(pc, [[rMul(half, pOf(bs[0], col)), "Das ist nur der Pfad über A."], [pOf(bs[0], col), "Das ist nur der Anteil in A; beide Behälter tragen mit Gewicht 1/2 bei."]]))],
    `In A sind ${col === "rot" ? bs[0].r : bs[0].m - bs[0].r} von ${bs[0].m} Kugeln ${colAcc(col)}, in B ${col === "rot" ? bs[1].r : bs[1].m - bs[1].r} von ${bs[1].m}. Welche zwei Pfade führen zu ${colAcc(col)}?`, `${rText(pc, "frac")}`,
    [wl("Pfade addieren", "Über A oder über B.", `${P1(col)}=\\frac{1}{2}\\cdot ${rTex(pOf(bs[0], col), "frac")}+\\frac{1}{2}\\cdot ${rTex(pOf(bs[1], col), "frac")}=${rTex(pc, "frac")}`)]);
  const cntA = col === "rot" ? bs[0].r : bs[0].m - bs[0].r;
  const cntB = col === "rot" ? bs[1].r : bs[1].m - bs[1].r;
  s1.hintRetry = `Der Pfad über A ist die Hälfte von ${cntA}/${bs[0].m}, der Pfad über B die Hälfte von ${cntB}/${bs[1].m}. Addiere beide Pfade.`;
  const path = rMul(half, pOf(bs[hi], col));
  const s2 = step(`Berechne $P_{\\text{${colAcc(col)}}}(${H})$ als Bruch: die Wahrscheinlichkeit, dass die Kugel aus ${H} stammt.`, later(intro, text(`$P_{\\text{${colAcc(col)}}}(${H})=$`, bf(po[hi], [[path, `Das ist P(${H} ∩ ${colAcc(col)}); du musst noch durch P(${colAcc(col)}) teilen.`], [pOf(bs[hi], col), `Das ist P_${H}(${colAcc(col)}), die Gegenrichtung.`]]))),
    `Der Pfad über ${H} führt zu ${colAcc(col)}. Durch welche Wahrscheinlichkeit teilst du ihn?`, `${rText(po[hi], "frac")}`,
    [wl("Formel", "Pfad durch Gesamtwahrscheinlichkeit.", `P_{\\text{${colAcc(col)}}}(${H})=\\frac{P(${H})\\cdot P_{${H}}(\\text{${colAcc(col)}})}{${P1(col)}}=\\frac{\\frac{1}{2}\\cdot ${rTex(pOf(bs[hi], col), "frac")}}{${rTex(pc, "frac")}}=${rTex(po[hi], "frac")}`)]);
  s2.hintRetry = `Der Zähler ist der halbierte Anteil von ${H}. Im Nenner steht die Gesamtwahrscheinlichkeit aus dem Schritt davor.`;
  const dir = rCmp(po[hi], half) > 0 ? "up" : rCmp(po[hi], half) < 0 ? "down" : "same";
  const mk = (d: string, t: string): MOpt => ({ text: t, ok: d === dir, msg: "Vergleiche die Wahrscheinlichkeit vorher (1/2) und nachher.", why: `Vorher ${rText(half, "frac")}, nachher ${rText(po[hi], "frac")}.`, next: "War die gezogene Farbe in diesem Behälter häufiger oder seltener als im anderen?" });
  const s3 = step(`Wie hat sich die Einschätzung für ${c.sg} ${H} durch die Beobachtung geändert?`, later(intro, choiceOpts(rng, [mk("up", "Sie ist gestiegen."), mk("down", "Sie ist gesunken."), mk("same", "Sie ist gleich geblieben.")])),
    `Vor der Beobachtung war ${c.sg} ${H} mit 1/2 wahrscheinlich. Liegt der Wert aus Schritt 2 darüber oder darunter?`, dir === "up" ? "gestiegen" : "gesunken",
    [wl("Vergleich", "Vorher 1/2, nachher das Ergebnis aus Schritt 2.", `${rTex(half, "frac")}${dir === "up" ? "\\to" : "\\to"}${rTex(po[hi], "frac")}`)]);
  return { steps: [s1, s2, s3], context: `post1 ${H} ${col}` };
}

function postL2(rng: Rng): Draft {
  const c = pick(rng, CONTS);
  const bs = threeBoxes(rng, false);
  const col = pick(rng, ["rot", "weiß"] as Color[]);
  const third = rat(1, 3);
  const pri = [third, third, third];
  const pc = total(pri, bs, col), po = post(pri, bs, col);
  const cn = (b: Bx) => (col === "rot" ? b.r : b.m - b.r);
  const intro: Content[] = [text(`Es gibt drei äußerlich gleiche ${c.pl} A, B und C. ${bxText("A", bs[0])}, ${bxText("B", bs[1]).replace("In B liegen", "in B liegen")} und ${bxText("C", bs[2]).replace("In C liegen", "in C liegen")}. ${einA(c)} ${c.sg} wird zufällig gewählt (alle gleich wahrscheinlich). ${ausGew(c)} wird eine Kugel gezogen: Sie ist ${colAcc(col)}.`), boxesPic(c, bs)];
  const s1 = step(`Berechne $${P1(col)}$ als Bruch.`, [...intro, text(`$${P1(col)}=$`, bf(pc, [[rMul(third, pOf(bs[0], col)), "Das ist nur der Pfad über A. Alle drei Behälter tragen bei."]]))],
    `A hat ${cn(bs[0])} von ${bs[0].m} Kugeln ${colAcc(col)}, B ${cn(bs[1])} von ${bs[1].m}, C ${cn(bs[2])} von ${bs[2].m}. Welche drei Pfade führen zu ${colAcc(col)}?`, `${rText(pc, "frac")}`,
    [wl("Summe", "Drei Pfade addieren.", `${P1(col)}=\\frac{1}{3}\\left(${bs.map((b) => rTex(pOf(b, col), "frac")).join("+")}\\right)=${rTex(pc, "frac")}`)]);
  s1.hintRetry = `Alle drei Behälter sind gleich groß und werden gleich oft gewählt. Addiere die drei Anteile und teile die Summe durch drei.`;
  const lines = names.map((n, i) => text(`$P_{\\text{${colAcc(col)}}}(${n})=$`, bf(po[i], [[rMul(third, pOf(bs[i], col)), `Das ist die Wahrscheinlichkeit des Pfades; teile noch durch P(${col}).`]])));
  const s2 = step(`Berechne die Wahrscheinlichkeiten für A, B und C nach der Beobachtung als Brüche.`, later(intro, ...lines),
    `Für ${c.sg} ${names[0]} ist der Pfad zu ${colAcc(col)} bekannt. Durch welche Wahrscheinlichkeit teilst du ihn?`, po.map((p) => rText(p, "frac")).join(" | "),
    names.map((n, i) => wl(`Behälter ${n}`, "Pfad durch Gesamtwahrscheinlichkeit.", `P_{\\text{${colAcc(col)}}}(${n})=\\frac{\\frac{1}{3}\\cdot ${rTex(pOf(bs[i], col), "frac")}}{${rTex(pc, "frac")}}=${rTex(po[i], "frac")}`)));
  s2.hintRetry = `Für jeden Behälter nimmst du ein Drittel seines Anteils. Im Nenner steht die Gesamtwahrscheinlichkeit aus dem Schritt davor.`;
  const best = po.reduce((bi, p, i) => (rCmp(p, po[bi]) > 0 ? i : bi), 0);
  const unique = po.filter((p) => rEq(p, po[best])).length === 1;
  if (!unique) return postL2(rng);
  const opts: MOpt[] = names.map((n, i): MOpt => ({ text: `${c.sg} ${n}`, ok: i === best, msg: "Vergleiche die drei Wahrscheinlichkeiten aus Schritt 2.", why: `${rText(po[0], "frac")}, ${rText(po[1], "frac")}, ${rText(po[2], "frac")}.`, next: "Welcher Bruch ist am größten?" }));
  const s3 = step("Aus welchem Behälter stammt die Kugel am wahrscheinlichsten?", later(intro, choiceOpts(rng, opts, false, true)),
    "Vergleiche die Brüche für A, B und C aus Schritt 2. Welcher ist am größten?", `${c.sg} ${names[best]}`,
    [wl("Größte Wahrscheinlichkeit", "Der größte der drei Brüche.", po.map((p, i) => `P_{\\text{${colAcc(col)}}}(${names[i]})=${rTex(p, "frac")}`).join(",\\quad "))]);
  return { steps: [s1, s2, s3], context: `post2 ${col}` };
}

function postL3(rng: Rng): Draft {
  const test = rng() < 0.45;
  if (test) return postTest(rng);
  const c = pick(rng, CONTS);
  const m = pick(rng, [4, 5, 8, 10]);
  const bs = until(() => [0, 1, 2].map(() => ({ m, r: randInt(rng, 1, m - 1) })), (b) => new Set(b.map((x) => x.r)).size === 3);
  const per = 40;
  const rotN = bs.map((b) => (per * b.r) / b.m);
  const weissN = rotN.map((r) => per - r);
  const col = pick(rng, ["rot", "weiß"] as Color[]);
  const hi = randInt(rng, 0, 2);
  const H = names[hi];
  const cntC = col === "rot" ? rotN : weissN;
  const rowSum = (cc: Color): number => (cc === "rot" ? rotN : weissN).reduce((a, b) => a + b, 0);
  const intro0 = text(`Es gibt drei äußerlich gleiche ${c.pl} A, B und C. ${bxText("A", bs[0])}, ${bxText("B", bs[1]).replace("In B liegen", "in B liegen")} und ${bxText("C", bs[2]).replace("In C liegen", "in C liegen")}. Stell dir 120 Versuche vor: ${einA(c)} ${c.sg} wird 120-mal gewählt (je 40-mal) und daraus jeweils eine Kugel gezogen.`);
  const mkTab = (fields: boolean): Content => ({
    t: "fourfold", rowHeads: ["rot", "weiß"], colHeads: names, corner: "Kugel",
    cells: [0, 1, 2].map((i) => [0, 1, 2, 3].map((j): Inline[] => {
      if (i < 2 && j < 3) { const v = (i === 0 ? rotN : weissN)[j]; return fields ? [nf(v, { width: 3, mistakes: [pm(i === 0 ? weissN[j] : rotN[j], "Das ist die Zahl der anderen Farbe in diesem Behälter.", "Du hast die Farben vertauscht.", "Zähle in der Spalte des Behälters die gesuchte Farbe.")].filter((mm) => mm.value !== v) })] : [String(v)]; }
      if (i < 2) return [String(rowSum(i === 0 ? "rot" : "weiß"))];
      return [j < 3 ? String(per) : "120"];
    })),
  } as Content);
  const s1 = step("Trage die Anzahlen der Versuche in die Tafel ein.", [intro0, mkTab(true)],
    "Von den 40 Versuchen je Behälter: Wie viele ergeben rot, wie viele weiß?", "Anzahl = 40 mal Anteil der Farbe im Behälter.",
    bs.map((b, i) => wl(`Behälter ${names[i]}`, `${b.r} von ${b.m} Kugeln sind rot; bei 40 Versuchen sind das ${rotN[i]}.`, `40\\cdot\\frac{${b.r}}{${b.m}}=${rotN[i]}`)));
  s1.hintRetry = `Bei 40 Versuchen und ${bs[0].r} von ${bs[0].m} roten Kugeln rechnest du ${bs[0].r} · 40 : ${bs[0].m}. Rechne für jede Zelle so.`;
  const ans = rat(cntC[hi], rowSum(col));
  if (ans.d === 1) return postL3(rng);
  const s2 = step(`Eine ${col === "rot" ? "rote" : "weiße"} Kugel wurde gezogen. Berechne die Wahrscheinlichkeit, dass sie aus ${c.sg} ${H} stammt, als Bruch.`, [intro0, mkTab(false), text(`$P_{\\text{${colAcc(col)}}}(${H})=$`, bf(ans, [[rat(cntC[hi], 120), "Teile durch die Zahl der Versuche mit dieser Farbe (Zeilensumme), nicht durch 120."], [rat(cntC[hi], per), `Teile durch die Zahl aller Versuche mit ${colAcc(col)}, nicht durch 40.`]]))],
    `In der Zeile von ${colAcc(col)} stehen alle Versuche mit dieser Farbe. Wie viele davon entfallen auf ${H}?`, `${rText(ans, "frac")}`,
    [wl("Zeile der Farbe", `${cntC[hi]} der ${rowSum(col)} Versuche mit ${colAcc(col)} kommen aus ${H}.`, `P_{\\text{${colAcc(col)}}}(${H})=\\frac{${cntC[hi]}}{${rowSum(col)}}=${rTex(ans, "frac")}`)]);
  return { steps: [s1, s2], context: "post3 urnen" };
}

function postTest(rng: Rng): Draft {
  const [prev, sens, spez] = until(() => [pick(rng, [q(1, 100), q(2, 100), q(5, 100), q(1, 50)]), pick(rng, [q(9, 10), q(95, 100), q(98, 100), q(99, 100)]), pick(rng, [q(9, 10), q(95, 100), q(97, 100), q(98, 100)])], (t) => {
    const tb = testTable(t[0], t[1], t[2], 10000);
    if (!tb) return false;
    const v = (tb.a[0] / (tb.a[0] + tb.c[0])) * 100;
    const s = v * 10;
    return Math.abs(s - Math.floor(s) - 0.5) > 0.02;
  }, 2000);
  const tb = testTable(prev, sens, spez, 10000)!;
  const kk = tb.a[0] + tb.b[0], gg = tb.c[0] + tb.d[0], pos = tb.a[0] + tb.c[0], neg = tb.b[0] + tb.d[0];
  const pct = (x: [number, number]): string => dText(qv(x) * 100);
  const intro = text(`Ein Test auf eine Krankheit wird bei 10 000 Personen angewendet. ${pct(prev)} % der Personen sind erkrankt (K). Bei Erkrankten fällt der Test mit ${pct(sens)} % positiv aus, bei Gesunden mit ${pct(spez)} % negativ.`);
  const mkTab = (fields: boolean): Content => ({
    t: "fourfold", rowHeads: ["$K$", "$\\overline{K}$"], colHeads: ["$+$", "$-$"],
    cells: [[tb.a[0], tb.b[0], kk], [tb.c[0], tb.d[0], gg], [pos, neg, 10000]].map((row, i) => row.map((v, j): Inline[] => (i < 2 && j < 2 && fields ? [nf(v, { width: 5, mistakes: [] })] : [String(v)]))),
  } as Content);
  const s1 = step("Trage die vier inneren Felder der Tafel ein (Anzahlen).", [intro, mkTab(true)],
    `Von 10 000 Personen sind ${pct(prev)} % erkrankt. Wie viele sind es, und wie viele sind gesund?`, "Anzahlen aus den Anteilen.",
    [wl("Erkrankte", `${pct(prev)} % von 10 000.`, `${kk}`), wl("Positiv bei Erkrankten", `${pct(sens)} % von ${kk}.`, `${tb.a[0]}`), wl("Positiv bei Gesunden", `Gesunde: ${gg}, davon ${pct(qsubQ(q(1), spez))} % positiv.`, `${tb.c[0]}`)]);
  s1.hintRetry = `Von 10 000 Personen sind ${pct(prev)} % erkrankt. Rechne 10 000 · ${pct(prev)} : 100.`;
  const val = (tb.a[0] / (tb.a[0] + tb.c[0])) * 100;
  const s2 = step("Eine Person wird positiv getestet. Mit welcher Wahrscheinlichkeit ist sie erkrankt? Gib die Wahrscheinlichkeit in Prozent an (auf Zehntel gerundet).", [intro, mkTab(false), text("$P_{+}(K)=$", nf(val, { unit: "%", decimal: true, round: 1, width: 6, mistakes: [pm(qv(sens) * 100, "Das ist die Wahrscheinlichkeit für ein positives Ergebnis bei einer erkrankten Person, die Gegenrichtung.", "Du hast die beiden Richtungen vertauscht.", "Teile durch die Zahl aller positiv Getesteten.")] }))],
    "Von allen positiv Getesteten: Wie viele sind erkrankt?", `${dText(Math.round(val * 10) / 10)} %`,
    [wl("Positive", `${tb.a[0]} + ${tb.c[0]} = ${pos} Personen sind positiv.`, `P_{+}(K)=\\frac{${tb.a[0]}}{${tb.a[0]}+${tb.c[0]}}=\\frac{${tb.a[0]}}{${pos}}\\approx ${dText(Math.round(val * 10) / 10).replace(",", "{,}")}\\,\\%`)]);
  return { steps: [s1, s2], context: "post3 test" };
}
const qsubQ = (a: [number, number], b: [number, number]): [number, number] => q(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
export const posterioriBlock = blk("bayes-posteriori", (level, rng) => (level === 1 ? postL1(rng) : level === 2 ? postL2(rng) : postL3(rng)));

// ===========================================================================
// bayes-folge

/** Beobachtungsfolge verarbeiten: Zeilen mit Wahrscheinlichkeiten je Hypothese */
function chain(priors: Rat[], bs: Bx[], obs: Color[]): Rat[][] {
  const rows: Rat[][] = [priors];
  for (const o of obs) rows.push(post(rows[rows.length - 1], bs, o));
  return rows;
}
const pw = (num: number, e: number): string => (e === 1 ? `\\frac{${num}}{5}` : `\\left(\\frac{${num}}{5}\\right)^{${e}}`);
const obsText = (o: Color): string => (o === "rot" ? "rot" : "weiß");
const obsList = (os: Color[]): string => os.map(obsText).join(", ");

function folgeL1(rng: Rng): Draft {
  const c = pick(rng, CONTS);
  const bs = until(() => twoBoxes(rng), () => true);
  const obs = until(() => [pick(rng, ["rot", "weiß"] as Color[]), pick(rng, ["rot", "weiß"] as Color[])], (o) => o[0] === o[1] || rng() < 0.5);
  const rows = chain([rat(1, 2), rat(1, 2)], bs, obs);
  if (!rows.every((r) => r.every((x) => rIsDec(x, 3) && x.d !== 1))) return folgeL1(rng);
  const intro: Content = text(`Es gibt zwei äußerlich gleiche ${c.pl} A und B. ${bxText("A", bs[0])}, ${bxText("B", bs[1]).replace("In B liegen", "in B liegen")}. ${einA(c)} ${c.sg} wird zufällig gewählt (beide gleich wahrscheinlich). Daraus werden nacheinander zwei Kugeln gezogen, die jeweils zurückgelegt werden: ${obsList(obs)}.`);
  const mkRow = (k: number, fields: boolean): Inline[][] => [[String(k)], [k === 0 ? "–" : obsText(obs[k - 1])], ...rows[k].map((v): Inline[] => (fields ? [nf(v, { width: 5, decimal: true })] : [dText(rVal(v))]))];
  const head = [["Zug"], ["Beob."], ["P(A)"], ["P(B)"]];
  const tab = (upTo: number, fieldRow: number): Content => ({ t: "table", head, rows: range(0, upTo).map((k) => mkRow(k, k === fieldRow)) });
  const w1 = (k: number): ReturnType<typeof wl> => wl(`Nach Zug ${k}`, `${obsText(obs[k - 1])} wird beobachtet: Die Wahrscheinlichkeiten von vorher werden mit dem Anteil der Farbe gewichtet und normiert.`, names.slice(0, 2).map((n, i) => `P(${n})=\\frac{${dec(rows[k - 1][i])}\\cdot ${dec(pOf(bs[i], obs[k - 1]))}}{${dec(total(rows[k - 1], bs, obs[k - 1]))}}=${dec(rows[k][i])}`).join(",\\quad "));
  const s1 = step("Berechne die Wahrscheinlichkeiten für A und B nach dem 1. Zug (als Dezimalzahl).", [intro, tab(1, 1)],
    `Nach dem ersten Zug wird ${obsText(obs[0])} beobachtet. Wie werden die Wahrscheinlichkeiten von vorher damit gewichtet?`, `${dText(rVal(rows[1][0]))} und ${dText(rVal(rows[1][1]))}`, [w1(1)]);
  const cnt0 = obs[0] === "rot" ? bs[0].r : bs[0].m - bs[0].r;
  s1.hintRetry = `Nach dem ersten Zug wird ${obsText(obs[0])} beobachtet. Gewichte die 1/2 für A mit ${cnt0} von ${bs[0].m}.`;
  const s2 = step("Berechne die Wahrscheinlichkeiten für A und B nach dem 2. Zug (als Dezimalzahl).", [intro, tab(2, 2)],
    `Im zweiten Zug wird ${obsText(obs[1])} beobachtet. Welche Wahrscheinlichkeiten von vorher gewichtest du damit?`, `${dText(rVal(rows[2][0]))} und ${dText(rVal(rows[2][1]))}`, [w1(2)]);
  const cnt1 = obs[1] === "rot" ? bs[0].r : bs[0].m - bs[0].r;
  s2.hintRetry = `Die Werte aus dem ersten Zug stehen in der Tafel. Gewichte sie für A mit dem Anteil von ${obsText(obs[1])} in A, ${cnt1} von ${bs[0].m}.`;
  return { steps: [s1, s2], context: `folge1 ${obsList(obs)}` };
}

function folgeL2(rng: Rng): Draft {
  const c = pick(rng, CONTS);
  const bs = threeBoxes(rng, false);
  const obs = [pick(rng, ["rot", "weiß"] as Color[]), pick(rng, ["rot", "weiß"] as Color[]), pick(rng, ["rot", "weiß"] as Color[])];
  const rows = chain([rat(1, 3), rat(1, 3), rat(1, 3)], bs, obs);
  if (rows.slice(1).some((r) => r.some((x) => x.d === 1))) return folgeL2(rng);
  const intro: Content = text(`Es gibt drei äußerlich gleiche ${c.pl} A, B und C. ${bxText("A", bs[0])}, ${bxText("B", bs[1]).replace("In B liegen", "in B liegen")} und ${bxText("C", bs[2]).replace("In C liegen", "in C liegen")}. ${einA(c)} ${c.sg} wird zufällig gewählt (alle gleich wahrscheinlich). Daraus werden nacheinander drei Kugeln gezogen, die jeweils zurückgelegt werden: ${obsList(obs)}.`);
  const shownRows = (upTo: number): Content => ({ t: "table", head: [["Zug"], ["Beob."], ["P(A)"], ["P(B)"], ["P(C)"]], rows: range(0, upTo).map((k) => [[String(k)], [k === 0 ? "–" : obsText(obs[k - 1])], ...rows[k].map((v): Inline[] => [rIn(v, "auto")[0] as Inline])]) });
  const fieldLines = (k: number): Content[] => names.map((n, i) => text(`$P(${n})=$`, bf(rows[k][i], [[rMul(rows[k - 1][i], pOf(bs[i], obs[k - 1])), "Das ist der Pfad; teile noch durch die Wahrscheinlichkeit der Beobachtung."]])));
  const wk = (k: number) => names.map((n, i) => wl(`${c.sg} ${n}`, "Alte Wahrscheinlichkeit mal Anteil der Farbe, geteilt durch die Wahrscheinlichkeit der Beobachtung.", `P(${n})=\\frac{${rTex(rows[k - 1][i], "frac")}\\cdot ${rTex(pOf(bs[i], obs[k - 1]), "frac")}}{${rTex(total(rows[k - 1], bs, obs[k - 1]), "frac")}}=${rTex(rows[k][i], "frac")}`));
  const s1 = step(`Berechne nach dem 1. Zug (${obsText(obs[0])}) die Wahrscheinlichkeiten für A, B und C als Brüche.`, [intro, shownRows(0), ...fieldLines(1)],
    `Nach dem ersten Zug wird ${obsText(obs[0])} beobachtet. Welcher Anteil dieser Farbe steckt in A, in B, in C?`, rows[1].map((x) => rText(x, "frac")).join(" | "), wk(1));
  const cnt0 = obs[0] === "rot" ? bs[0].r : bs[0].m - bs[0].r;
  s1.hintRetry = `Nach dem ersten Zug wird ${obsText(obs[0])} beobachtet. Gewichte ein Drittel für A mit ${cnt0} von ${bs[0].m}.`;
  const s2 = step(`Berechne nach dem 2. Zug (${obsText(obs[1])}) die Wahrscheinlichkeiten für A, B und C als Brüche.`, [intro, shownRows(1), ...fieldLines(2)],
    `Im zweiten Zug wird ${obsText(obs[1])} beobachtet. Welche Werte aus der Zeile davor sind jetzt die Anfangswerte?`, rows[2].map((x) => rText(x, "frac")).join(" | "), wk(2));
  const cnt1 = obs[1] === "rot" ? bs[0].r : bs[0].m - bs[0].r;
  s2.hintRetry = `Die Werte aus dem ersten Zug stehen in der Tafel. Gewichte sie für A mit dem Anteil von ${obsText(obs[1])} in A, ${cnt1} von ${bs[0].m}.`;
  const hi = pick(rng, [0, 1, 2]);
  const dir = rCmp(rows[3][hi], rows[2][hi]);
  if (dir === 0) return folgeL2(rng);
  const mk = (t: string, ok: boolean): MOpt => ({ text: t, ok, msg: "Vergleiche die Wahrscheinlichkeit vor und nach dem 3. Zug.", why: `Vorher ${rText(rows[2][hi], "frac")}, nachher ${rText(rows[3][hi], "frac")}.`, next: `War die Farbe „${obsText(obs[2])}“ in diesem Behälter häufiger oder seltener als im Durchschnitt?` });
  const s3 = step(`Im 3. Zug wird ${obsText(obs[2])} beobachtet. Wie verändert sich die Wahrscheinlichkeit für ${c.sg} ${names[hi]}?`, [intro, shownRows(2), choiceOpts(rng, [mk("Sie steigt.", dir > 0), mk("Sie sinkt.", dir < 0), mk("Sie bleibt gleich.", false)])],
    `Vergleiche die Wahrscheinlichkeit für ${c.sg} ${names[hi]} vor und nach dem dritten Zug. Steigt sie oder sinkt sie?`, dir > 0 ? "steigt" : "sinkt",
    [wl("Vergleich", "Neue gegen alte Wahrscheinlichkeit.", `${rTex(rows[2][hi], "frac")}${dir > 0 ? "<" : ">"}${rTex(rows[3][hi], "frac")}`)]);
  return { steps: [s1, s2, s3], context: `folge2 ${obsList(obs)}` };
}

function folgeL3(rng: Rng): Draft {
  const c = pick(rng, CONTS);
  const m = 5;
  const rs = until(() => sample(rng, [1, 2, 3, 4], 3), (x) => new Set(x).size === 3);
  const bs: Bx[] = rs.map((r) => ({ r, m }));
  const obs = until(() => Array.from({ length: 5 }, () => (rng() < 0.5 ? "rot" : "weiß") as Color), (o) => { const k = o.filter((x) => x === "rot").length; return k >= 1 && k <= 4; });
  const rows = chain([rat(1, 3), rat(1, 3), rat(1, 3)], bs, obs);
  const fin = rows[5];
  const best = fin.reduce((bi, p, i) => (rCmp(p, fin[bi]) > 0 ? i : bi), 0);
  const val = rVal(fin[best]) * 100;
  const s100 = val;
  if (Math.abs(s100 - Math.floor(s100) - 0.5) < 0.03 || fin.filter((x) => rEq(x, fin[best])).length > 1) return folgeL3(rng);
  const intro: Content = text(`Es gibt drei äußerlich gleiche ${c.pl} A, B und C. ${bxText("A", bs[0])}, ${bxText("B", bs[1]).replace("In B liegen", "in B liegen")} und ${bxText("C", bs[2]).replace("In C liegen", "in C liegen")}. ${einA(c)} ${c.sg} wird zufällig gewählt (alle gleich wahrscheinlich). Daraus werden nacheinander fünf Kugeln gezogen, die jeweils zurückgelegt werden: ${obsList(obs)}.`);
  const k = obs.filter((x) => x === "rot").length;
  const weight = (b: Bx): number => b.r ** k * (b.m - b.r) ** (5 - k);
  const opts: MOpt[] = names.map((n, i): MOpt => ({ text: `${c.sg} ${n}`, ok: i === best, msg: "Berechne für jeden Behälter, wie wahrscheinlich diese Folge von Kugeln ist.", why: "Die Wahrscheinlichkeit der Folge ist ein Produkt aus den Anteilen der gezogenen Farben.", next: "Multipliziere für jeden Behälter die Anteile der fünf Beobachtungen." }));
  const s1 = step("Welche Hypothese liegt nach den fünf Zügen vorn?", [intro, choiceOpts(rng, opts, false, true)],
    `Die Folge hat ${k} rote und ${5 - k} weiße Kugeln. Berechne ihre Wahrscheinlichkeit für A, B und C und vergleiche.`, `${c.sg} ${names[best]}`,
    names.map((n, i) => wl(`${c.sg} ${n}`, `${k} mal rot, ${5 - k} mal weiß.`, `${pw(bs[i].r, k)}\\cdot ${pw(5 - bs[i].r, 5 - k)}=\\frac{${weight(bs[i])}}{3125}`)));
  const rounded = Math.round(val);
  const s2 = step(`Wie wahrscheinlich ist ${c.sg} ${names[best]} nach den fünf Zügen? Gib die Wahrscheinlichkeit in Prozent an (auf ganze Prozent gerundet).`, [intro, text(`$P(${names[best]})=$`, nf(val, { unit: "%", decimal: true, round: 0, width: 5, mistakes: [pm(33, "Das ist die Anfangswahrscheinlichkeit, 1/3.", "Du hast die Beobachtungen nicht berücksichtigt.", "Multipliziere für jeden Behälter die Anteile der fünf Beobachtungen und normiere.")].filter((m2) => m2.value !== rounded) }))],
    `Für ${c.sg} ${names[best]} ist das Gewicht aus Schritt 1 bekannt. Durch welche Summe teilst du es?`, `${rounded} % – a-posteriori nach den fünf Beobachtungen`,
    [wl("Gewichte", "Anteile der Folge je Behälter, normiert.", `P(${names[best]})=\\frac{${weight(bs[best])}}{${weight(bs[0]) + weight(bs[1]) + weight(bs[2])}}\\approx ${rounded}\\,\\%`)]);
  const wts = bs.map(weight);
  s2.hintRetry = `Die drei Gewichte sind ${wts[0]}, ${wts[1]} und ${wts[2]}. Addiere sie.`;
  const Q: { q: string; right: string; wrongs: string[] }[] = [
    { q: "Was bedeutet eine Folge von Beobachtungen für das Vertrauen in die Hypothesen?", right: "Jede Beobachtung verschiebt die Wahrscheinlichkeiten; die Reihenfolge der Beobachtungen ändert das Endergebnis nicht.", wrongs: ["Die erste Beobachtung zählt am meisten, weil sie die Rechnung festlegt und alles Spätere nur wenig verschiebt.", "Die letzte Beobachtung zählt am meisten, weil sie die früheren Beobachtungen ersetzt und überschreibt.", "Nach jeder Beobachtung beginnt die Rechnung wieder bei den alten Anfangswahrscheinlichkeiten, ohne Wissen aus früheren Zügen."] },
    { q: "Eine Beobachtung tritt bei einer Hypothese häufiger auf als im Durchschnitt aller Hypothesen. Was passiert mit ihrer Wahrscheinlichkeit?", right: "Sie steigt.", wrongs: ["Sie sinkt.", "Sie bleibt gleich.", "Das hängt allein von der Reihenfolge der Beobachtungen ab."] },
  ];
  const sm = pick(rng, Q);
  const s3 = step(sm.q, [intro, choiceOpts(rng, [{ text: sm.right, ok: true }, ...sm.wrongs.map((w): MOpt => ({ text: w, ok: false, msg: "Mit zurückgelegten Kugeln sind die Züge unabhängig: Entscheidend sind nur die Anteile der Farben, nicht ihre Reihenfolge.", why: "Jede Beobachtung wird mit der Wahrscheinlichkeit der Farbe in dem jeweiligen Behälter gewichtet.", next: "Wie wird jede Hypothese pro Beobachtung gewichtet?" }))])],
    `Wie wirkt eine einzelne Beobachtung auf das Gewicht, wenn in ${obs.length} Zügen ${k} rote Kugeln vorkommen?`, sm.right,
    [wl("Gewichtung", "Jede Beobachtung multipliziert die Hypothese mit dem Anteil der beobachteten Farbe.")]);
  return { steps: [s1, s2, s3], context: `folge3 ${k}` };
}
export const folgeBlock = blk("bayes-folge", (level, rng) => (level === 1 ? folgeL1(rng) : level === 2 ? folgeL2(rng) : folgeL3(rng)));
