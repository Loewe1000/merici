// Jahrgang 12/13 · Streifzug Kugelgeometrie (Datei k12-k7a): kugelgeo-kreise, kugelgeo-gradnetz, kugelgeo-koordinaten.
// Siehe scratchpad q/DESIGN-KAP7.md (Streifzug). Erdumfang als Modell U = 40 000 km (A7).

import type { BlockDef, Content, Rng } from "../types";
import { W, cl, fm, mx, mt, step, tn, tp, fe, numStep, choiceOf, pick, shuffle, coin, randInt, retry, mergeSteps,
} from "./util-k12-k7a";
import { regIn, multiFixed, singleFixed } from "./util-k12-k6";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";
import { sphereCutFig, sphereTriFig, globeFig, circlesFig } from "./util-k12-k7bild";

export const kg1Blocks: BlockDef[] = [];
const reg = regIn(kg1Blocks);

// ===========================================================================
// 1. kugelgeo-kreise

function figQuer(R: number, a: number): Content {
  const rd = 3.2, ad = (3.2 * a) / R;
  const sx = Math.sqrt(rd * rd - ad * ad);
  const cx = 3.8, cy = 3.7;
  const M: [number, number] = [cx, cy], S: [number, number] = [cx, cy + ad], P: [number, number] = [cx + sx, cy + ad];
  return {
    t: "figure", width: 7.6, height: 7.6,
    items: [
      { k: "circle", center: M, r: rd },
      { k: "segment", from: [cx - sx, cy + ad], to: P, color: "muted" },
      { k: "segment", from: M, to: P, label: "R" },
      { k: "segment", from: M, to: S, label: "a" },
      { k: "segment", from: S, to: P, label: "r", color: "coral" },
      { k: "point", at: M, label: "M" },
      { k: "point", at: S, label: "S" },
      { k: "point", at: P, label: "P" },
      { k: "right-angle", at: S, a: M, b: P },
    ],
  } as Content;
}
/** (R, Kathete, Kathete) mit R² = a² + r²; die beiden Katheten dürfen als a und r vertauscht werden */
const TRIPLES: [number, number, number][] = [[5, 3, 4], [10, 6, 8], [13, 5, 12], [15, 9, 12], [17, 8, 15], [20, 12, 16], [25, 7, 24], [25, 15, 20], [26, 10, 24], [29, 20, 21], [30, 18, 24], [34, 16, 30], [37, 12, 35], [39, 15, 36], [41, 9, 40]];
const KCTX: { id: string; text: (R: number, u: string) => string; unit: string; rMin: number; rMax: number }[] = [
  { id: "melone", unit: "cm", rMin: 5, rMax: 15, text: (R, u) => `Eine kugelförmige Melone hat den Radius ${R} ${u}.` },
  { id: "ballon", unit: "m", rMin: 13, rMax: 41, text: (R, u) => `Ein kugelförmiger Ballon hat den Radius ${R} ${u}.` },
  { id: "lager", unit: "mm", rMin: 5, rMax: 25, text: (R, u) => `Eine Kugel eines Kugellagers hat den Radius ${R} ${u}.` },
  { id: "globus", unit: "cm", rMin: 10, rMax: 30, text: (R, u) => `Ein Globus hat den Radius ${R} ${u}.` },
  { id: "tank", unit: "m", rMin: 10, rMax: 41, text: (R, u) => `Ein kugelförmiger Gastank hat den Radius ${R} ${u}.` },
];

type Case = "gross" | "klein" | "punkt" | "leer";
function kreiseLv1(rng: Rng) {
  const kase: Case = pick(rng, ["gross", "gross", "klein", "klein", "klein", "punkt", "leer"] as Case[]);
  const R = pick(rng, [3, 4, 5, 6]);
  const norm = pick(rng, [3, 3, 7]);
  const n = ([[1, 2, 2], [2, 1, 2], [2, 2, -1], [1, -2, 2], [-2, 2, 1], [2, 3, 6], [3, -6, 2], [6, 3, -2]] as number[][]).filter((v) => Math.round(Math.hypot(...v)) === norm);
  const nv = pick(rng, n);
  const a = kase === "gross" ? 0 : kase === "klein" ? randInt(rng, 1, R - 1) : kase === "punkt" ? R : R + randInt(rng, 1, 3);
  const d = a * norm * (coin(rng) ? 1 : -1);
  const lhs = nv.map((c, i) => (c === 0 ? "" : `${c < 0 ? "-" : i === 0 ? "" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}x_${i + 1}`)).join("");
  const E = `E\\colon\\ ${lhs}=${tn(kase === "gross" ? 0 : d)}`;
  const names: Record<Case, string> = { gross: "ein Großkreis", klein: "ein Kleinkreis", punkt: "ein einzelner Punkt", leer: "leer (kein gemeinsamer Punkt)" };
  const msg = (c: Case): string => (c === "gross" ? "M liegt in E: Setze M(0|0|0) ein, die Gleichung ist erfüllt. Dann entsteht ein Großkreis." : c === "klein" ? `M liegt nicht in E, aber E ist näher an M als R: ein Kleinkreis.` : c === "punkt" ? "E berührt die Kugel nur in einem Punkt." : "E ist weiter von M entfernt als R: Die Ebene trifft die Kugel nicht.");
  const wrong = (["gross", "klein", "punkt", "leer"] as Case[]).filter((c) => c !== kase).map((c) => ({
    text: names[c],
    message: kase === "gross" ? "M liegt in E (0 = 0 stimmt): Der Kreis ist ein Großkreis." : c === "gross" ? "M liegt nicht in E: Setze M in die Gleichung ein, links steht 0, rechts nicht." : `Der Abstand von E zum Mittelpunkt ist ${a}, der Radius ${R}: ${kase === "klein" ? "E ist näher an M als R." : kase === "punkt" ? "Der Abstand ist genau so groß wie der Radius." : "E ist weiter von M entfernt als R."}`,
    why: "Entscheidend ist der Abstand der Ebene vom Mittelpunkt M im Vergleich zum Radius.", next: "Berechne den Abstand von M zur Ebene (Betrag von d durch |n|) und vergleiche mit R.", short: `Richtig: ${names[kase]}.`,
  }));
  const s = step("Wie sieht die Schnittfigur von E und der Kugel aus?", [choiceOf(rng, names[kase], wrong, 0)], `Wie weit ist E vom Mittelpunkt M entfernt, und wie groß ist R = ${R}? Vergleiche beide Werte.`, names[kase], [
    W("Abstand der Ebene vom Mittelpunkt", "Der Abstand von M(0|0|0) zur Ebene ist der Betrag von d geteilt durch |n|.", `d\\left(M;E\\right)=\\frac{\\left|${tn(kase === "gross" ? 0 : d)}\\right|}{${norm}}=${tn(a)}`),
    { ...W("Vergleich mit dem Radius", msg(kase), kase === "gross" ? `d\\left(M;E\\right)=0` : kase === "klein" ? `${tn(a)}<${tn(R)}` : kase === "punkt" ? `${tn(a)}=${tn(R)}` : `${tn(a)}>${tn(R)}`), show: [sphereCutFig(R, a, nv)] },
  ]);
  return { intro: [{ t: "text" as const, parts: [`Eine Kugel um M(0 | 0 | 0) hat den Radius R = ${R}. Gegeben ist die Ebene E.`] }, mt(E)], steps: [s], context: `kreise1-${kase}` };
}
function kreiseLv2(rng: Rng) {
  const c = pick(rng, KCTX);
  const tr = pick(rng, TRIPLES.filter((t) => t[0] >= c.rMin && t[0] <= c.rMax));
  const sw = coin(rng);
  const R = tr[0], a = sw ? tr[1] : tr[2], r = sw ? tr[2] : tr[1];
  const u = c.unit;
  const askA = coin(rng);
  const first = askA ? { nm: "a²", ans: R * R - r * r, lead: "a^{2}=", sq: `${R}^{2}-${r}^{2}` } : { nm: "r²", ans: R * R - a * a, lead: "r^{2}=", sq: `${R}^{2}-${a}^{2}` };
  const second = askA ? { nm: "a", ans: a, lead: "a=" } : { nm: "r", ans: r, lead: "r=" };
  const s1 = numStep({
    instr: askA ? "Stelle den Satz des Pythagoras im Dreieck M, S, P um und berechne a²." : "Berechne r² mit dem Satz des Pythagoras im Dreieck M, S, P.", lead: first.lead, answer: first.ans, unit: `${u}²`, width: 3,
    mistakes: askA ? [fe(R * R + r * r, "Hier wurde addiert. R ist die Hypotenuse: a² + r² = R².", "R ist die längste Seite im Dreieck.", 0,
      "R ist die Hypotenuse: Die Kathetenquadrate werden subtrahiert.", `Richtig: a² = ${first.ans}.`, "addiert statt subtrahiert", "a² + r² = R² ⇒ a² = R² − r²."), fe(R - r, "Es muss quadriert werden.", "Quadriere zuerst.", 0,
      "Pythagoras gilt für die Quadrate, nicht für die Seiten selbst.", `Richtig: a² = ${first.ans}.`, "nicht quadriert", "a² = R² − r².")] : [fe(R * R + a * a, "Hier wurde addiert. R ist die Hypotenuse: a² + r² = R².", "R ist die längste Seite im Dreieck.", 0,
      "R ist die Hypotenuse: Die Kathetenquadrate werden subtrahiert.", `Richtig: r² = ${first.ans}.`, "addiert statt subtrahiert", "a² + r² = R² ⇒ r² = R² − a²."), fe(R - a, "Es muss quadriert werden: Subtrahiere erst die Quadrate.", "Quadriere zuerst.", 0,
      "Pythagoras gilt für die Quadrate, nicht für die Seiten selbst.", `Richtig: r² = ${first.ans}.`, "nicht quadriert", "r² = R² − a².")],
    hint: `Im Dreieck M, S, P ist R = ${R} die Hypotenuse, ${askA ? `r = ${r}` : `a = ${a}`} eine Kathete: Welche Quadrate gehören in die Pythagoras-Gleichung?`,
    expl: "R ist die Hypotenuse des rechtwinkligen Dreiecks M, S, P: a² + r² = R².",
    worked: [
      W("Satz des Pythagoras", "M, S, P bilden ein rechtwinkliges Dreieck mit dem rechten Winkel bei S; R ist die Hypotenuse.", `a^{2}+r^{2}=R^{2}`),
      W("Einsetzen", `Umstellen nach ${first.nm} und die Werte einsetzen.`, `${askA ? "a" : "r"}^{2}=${R}^{2}-${askA ? r : a}^{2}=${tn(R * R)}-${tn((askA ? r : a) ** 2)}=${tn(first.ans)}\\,\\text{${u}}^{2}`),
    ],
  });
  s1.hintRetry = `R = ${R} ist die Hypotenuse; setze in R² − ${askA ? r : a}² ein. Rechne die Differenz aus.`;
  const s2 = numStep({
    instr: askA ? "Berechne den Abstand a der Ebene vom Mittelpunkt." : "Berechne den Radius r des Schnittkreises.", lead: second.lead, answer: second.ans, unit: u, width: 3,
    mistakes: askA ? [fe(first.ans, "Das ist a². Ziehe noch die Wurzel.", "Wurzel ziehen.", 1,
      "a² ist das Quadrat; erst die Wurzel liefert die Länge.", `Richtig: a = ${second.ans} ${u}.`, "Wurzel vergessen", "a = √(a²)."), fe(R - r, "Die Differenz der Radien ist nicht der Abstand: Pythagoras gilt für die Quadrate.", "Ziehe die Wurzel aus a².", 1,
      "Pythagoras gilt für die Quadrate: a = √(R² − r²), nicht R − r.", `Richtig: a = ${second.ans} ${u}.`, "Differenz statt Wurzel", "a = √(R² − r²).")] : [fe(first.ans, "Das ist r². Ziehe noch die Wurzel.", "Wurzel ziehen.", 1,
      "r² ist das Quadrat; erst die Wurzel liefert die Länge.", `Richtig: r = ${second.ans} ${u}.`, "Wurzel vergessen", "r = √(r²)."), fe(R - a, "Die Differenz ist nicht der Radius: Pythagoras gilt für die Quadrate.", "Ziehe die Wurzel aus r².", 1,
      "Pythagoras gilt für die Quadrate: r = √(R² − a²), nicht R − a.", `Richtig: r = ${second.ans} ${u}.`, "Differenz statt Wurzel", "r = √(R² − a²)."), fe(R + a, "Die Summe ist nicht der Radius: Pythagoras gilt für die Quadrate.", "Ziehe die Wurzel aus r².", 1,
      "r = √(R² − a²), nicht R + a.", `Richtig: r = ${second.ans} ${u}.`, "Summe statt Wurzel", "r = √(R² − a²).")],
    hint: `Im ersten Schritt hast du ${first.nm} = ${first.ans} ${u}² erhalten: Wie wird daraus ${second.nm}?`,
    expl: "Ziehe die Wurzel aus dem Ergebnis des ersten Schritts.",
    worked: [
      W("Wurzel ziehen", "Die Länge ist die positive Wurzel.", `${second.nm}=\\sqrt{${tn(first.ans)}\\,\\text{${u}}^{2}}=${tn(second.ans)}\\,\\text{${u}}`),
      W("Probe", "Mit allen drei Seiten prüfen.", `${tn(a)}^{2}+${tn(r)}^{2}=${tn(a * a + r * r)}=${tn(R)}^{2}`),
    ],
  });
  return { intro: [{ t: "text" as const, parts: [`${c.text(R, u)} ${askA ? `Eine Ebene schneidet die Kugel in einem Kreis mit dem Radius r = ${r} ${u}.` : `Eine Ebene im Abstand a = ${a} ${u} vom Mittelpunkt schneidet die Kugel in einem Kreis.`}`] }, keyLike(sphereTriFig(R, a), figQuer(R, a))], steps: [s1, s2], context: `kreise2-${c.id}-${askA ? "a" : "r"}` };
}
interface KS { text: string; ok: boolean; msg?: string }
const KBANK: KS[] = [
  { text: "Alle Großkreise einer Kugel haben denselben Radius.", ok: true },
  { text: "Durch zwei Punkte der Kugel, die keine Gegenpunkte sind, geht genau ein Großkreis.", ok: true },
  { text: "Der Mittelpunkt eines Großkreises ist der Mittelpunkt der Kugel.", ok: true },
  { text: "Jede Ebene durch den Kugelmittelpunkt schneidet die Kugel in einem Großkreis.", ok: true },
  { text: "Zwei verschiedene Großkreise schneiden sich in zwei Gegenpunkten.", ok: true },
  { text: "Durch zwei Punkte der Kugel geht genau ein Kleinkreis.", ok: false, msg: "Durch zwei Punkte gehen unendlich viele Kleinkreise: Jede Ebene durch beide Punkte, die nicht durch M geht, liefert einen." },
  { text: "Ein Kleinkreis hat denselben Radius wie die Kugel.", ok: false, msg: "Der Radius eines Kleinkreises ist kleiner als R: r² = R² − a² mit a > 0." },
  { text: "Der Radius eines Kleinkreises ist größer als der Radius der Kugel.", ok: false, msg: "Der Radius eines Kleinkreises ist kleiner als R: r² = R² − a²." },
  { text: "Je weiter die Ebene vom Mittelpunkt entfernt ist, desto größer ist der Schnittkreis.", ok: false, msg: "Mit wachsendem Abstand a wird r² = R² − a² kleiner." },
  { text: "Zwei verschiedene Großkreise haben keinen gemeinsamen Punkt.", ok: false, msg: "Zwei Großkreise schneiden sich immer in zwei Gegenpunkten." },
];
function kreiseLv3(rng: Rng) {
  const nTrue = pick(rng, [1, 2, 2, 3]);
  const items = shuffle(rng, [...shuffle(rng, KBANK.filter((x) => x.ok)).slice(0, nTrue), ...shuffle(rng, KBANK.filter((x) => !x.ok)).slice(0, 4 - nTrue)]);
  const c = multiFixed(items.map((x) => ({ text: x.text, ...(x.ok ? {} : { message: x.msg, why: "Der Kreis liegt nicht in einer Ebene durch den Erdmittelpunkt M.", next: "Geht die Ebene des Kreises durch M?", short: "Richtig: ein Kleinkreis." }) })), items.map((x, i) => (x.ok ? i : -1)).filter((i) => i >= 0));
  const s = step("Welche Aussagen über Kreise auf einer Kugel sind wahr?", [c], `Prüfe die ${items.length} Aussagen daran, ob ihre Kreisebene durch M geht: Welche sind wahr?`, `${nTrue} wahr`, [
    W("Großkreis", "Ein Großkreis entsteht, wenn die Ebene durch den Mittelpunkt M geht; sein Radius ist R.", "r=R\\ \\text{für}\\ a=0"),
    W("Kleinkreis", "Bei Abstand a > 0 ist der Radius des Schnittkreises kleiner als R.", "r=\\sqrt{R^{2}-a^{2}}<R"),
  ]);
  s.hintShow = [circlesFig()];
  return { intro: [], steps: [s], context: `kreise3-${nTrue}` };
}
reg("kugelgeo-kreise", kreiseLv1, kreiseLv2, kreiseLv3);

// ===========================================================================
// 2. kugelgeo-gradnetz

const lat = (p: number) => `Breitenkreis ${Math.abs(p)}° ${p >= 0 ? "N" : "S"}`;
const lon = (l: number) => `Längenkreis durch ${Math.abs(l)}° ${l >= 0 ? "O" : "W"}`;
function figGlobe(parallels: number[]): Content {
  const cx = 4.4, cy = 5.6, r = 3.8;
  const items: Content extends never ? never : any[] = [
    { k: "circle", center: [cx, cy], r },
    { k: "segment", from: [cx, cy - r - 0.3], to: [cx, cy + r + 0.3], color: "muted", dashed: true },
    { k: "text", at: [cx + 1.1, cy + r + 0.5], text: "Südpol" },
    { k: "text", at: [cx + 1.1, cy - r - 0.5], text: "Nordpol" },
    { k: "segment", from: [cx - r, cy], to: [cx + r, cy], label: "Äquator" },
  ];
  for (const p of parallels) {
    const y = cy - r * Math.sin((p * Math.PI) / 180), h = r * Math.cos((p * Math.PI) / 180);
    items.push({ k: "segment", from: [cx - h, y], to: [cx + h, y], color: "coral" });
    items.push({ k: "text", at: [cx + h + 0.9, y], text: `${Math.abs(p)}° ${p >= 0 ? "N" : "S"}` });
  }
  return { t: "figure", width: 10.5, height: 11.5, items } as Content;
}
function gradnetzLv1(rng: Rng) {
  const gross = ["Äquator", "Nullmeridian", lon(randInt(rng, 1, 17) * 10), lon(-randInt(rng, 1, 17) * 10)];
  const kleinPhi = shuffle(rng, [15, 30, 45, 60, -15, -30, -45, -60]).slice(0, 3);
  const nTrue = pick(rng, [1, 2, 2, 3]);
  const kl = kleinPhi.slice(0, 4 - nTrue);
  const items = shuffle(rng, [...shuffle(rng, gross).slice(0, nTrue).map((t) => ({ text: t, ok: true })), ...kl.map((p) => ({ text: lat(p), ok: false }))]);
  const c = multiFixed(items.map((x) => ({ text: x.text, ...(x.ok ? {} : { message: "Der Mittelpunkt dieses Kreises liegt auf der Erdachse, nicht im Erdmittelpunkt: ein Kleinkreis.", why: "Breitenkreise außer dem Äquator liegen nicht in Ebenen durch den Erdmittelpunkt.", next: "Geht die Ebene des Kreises durch den Erdmittelpunkt?", short: "Richtig: ein Kleinkreis." }) })), items.map((x, i) => (x.ok ? i : -1)).filter((i) => i >= 0));
  const s = step("Welche dieser Kreise sind Großkreise?", [figGlobe(kl), c], `Welche der ${items.length} Kreise liegen in einer Ebene durch den Erdmittelpunkt M?`, `${nTrue} Großkreis${nTrue === 1 ? "" : "e"}`, [
    W("Bezeichnungen", "R ist der Kugelradius, a der Abstand der Schnittebene vom Mittelpunkt M, r der Radius des Schnittkreises.", "r^{2}=R^{2}-a^{2}"),
    W("Äquator und Meridiane", "Der Äquator und alle Längenkreise (Meridiane) liegen in Ebenen durch den Erdmittelpunkt: Großkreise.", "a=0\\ \\Rightarrow\\ r=R"),
    W("Breitenkreise", "Alle Breitenkreise außer dem Äquator liegen in Ebenen, die M nicht enthalten: Kleinkreise.", "a>0\\ \\Rightarrow\\ r<R"),
  ]);
  return { intro: [], steps: [s], context: `gradnetz1-${nTrue}` };
}
function gradnetzLv2(rng: Rng) {
  const steps = [];
  // F1: Großkreis oder Kleinkreis
  {
    const aeq = rng() < 0.2;
    const isLat = !aeq && rng() < 0.7;
    const kind = aeq ? "Äquator" : isLat ? lat(pick(rng, [10, 20, 30, 40, 48, 50, 60, 70, -20, -35, -45, -60])) : lon(pick(rng, [-120, -90, -40, 15, 60, 90, 130]));
    const right = isLat ? "ein Kleinkreis" : "ein Großkreis";
    const wrong = isLat ? "ein Großkreis" : "ein Kleinkreis";
    steps.push(step(`${aeq ? "Der Äquator" : `Der ${kind}`} ist …`, [choiceOf(rng, right, [{ text: wrong, message: isLat ? "Der Mittelpunkt des Breitenkreises liegt auf der Erdachse, nicht im Erdmittelpunkt M: Nur der Äquator geht durch M." : (aeq ? "Die Ebene des Äquators geht durch den Erdmittelpunkt M: Er ist ein Großkreis." : "Jeder Längenkreis liegt in einer Ebene durch die beiden Pole und den Mittelpunkt M: Er ist ein Großkreis."), why: "Entscheidend ist, ob die Ebene des Kreises durch den Erdmittelpunkt geht.", next: "Liegt der Erdmittelpunkt in der Ebene des Kreises?" }], 0)], `Beim ${kind}: Enthält die Ebene dieses Kreises den Erdmittelpunkt M?`, right, [
      W("Ebene des Kreises", isLat ? "Die Ebene eines Breitenkreises steht senkrecht auf der Erdachse und geht nur beim Äquator durch M." : aeq ? "Die Ebene des Äquators geht durch M." : "Die Ebene eines Längenkreises enthält die Erdachse und damit M.", isLat ? "a>0" : "a=0"),
      W("Folgerung", right === "ein Großkreis" ? "Die Ebene geht durch M: Großkreis." : "Die Ebene geht nicht durch M: Kleinkreis.", right === "ein Großkreis" ? "r=R" : "r<R"),
    ]));
  }
  // F2: gleicher Abstand von Nord- und Südpol bzw. gleicher Umfang
  {
    const pe = (t: string) => (coin(rng) ? `${t} der Erde` : t);
    if (coin(rng)) {
      const right = pe(pick(rng, ["der Äquator", "der Äquator (Breite 0°)"]));
      const pool = ["der Nullmeridian", "der Nullmeridian (Länge 0°)", `der ${lat(pick(rng, [30, 45, 60, -30, -50]))}`, `der ${lon(pick(rng, [-90, 45, 120]))}`, `der ${lat(pick(rng, [20, 40, -20, -40]))}`].map(pe);
      const w = shuffle(rng, pool).slice(0, 2);
      steps.push(step("Alle Punkte welches Kreises haben vom Nordpol und vom Südpol denselben Abstand?", [choiceOf(rng, right, w.map((t) => ({ text: t, message: "Auf diesem Kreis ist der Abstand zu einem der beiden Pole kleiner als zum anderen.", why: "Nur auf dem Äquator sind beide Pole gleich weit entfernt.", next: "Wo liegt die Mitte zwischen Nord- und Südpol?" })), 0)], "Der Kreis liegt symmetrisch zu Nordpol und Südpol: Was folgt daraus für seine Breite?", right, [
        W("Mitte zwischen den Polen", "Gleich weit von beiden Polen entfernt sind die Punkte auf halbem Weg.", "\\varphi=0^{\\circ}"),
        W("Ergebnis", "Das ist der Äquator.", "\\text{Äquator}"),
      ]));
    } else {
      const phi = pick(rng, [20, 30, 40, 50, 60, 70]) * (coin(rng) ? 1 : -1);
      const right = pe(lat(-phi));
      const others = shuffle(rng, [20, 30, 40, 50, 60, 70].filter((x) => x !== Math.abs(phi)).flatMap((x) => [x, -x])).slice(0, 2).map((x) => pe(lat(x)));
      steps.push(step(`Welcher Breitenkreis hat denselben Umfang wie der ${lat(phi)}?`, [choiceOf(rng, right, others.map((t) => ({ text: t, message: "Der Umfang hängt vom Radius R · cos(φ) ab: Dieser Kreis hat einen anderen Radius.", why: "Gleicher Umfang heißt gleiche Entfernung vom Äquator, nur auf der anderen Halbkugel.", next: "Wie ändert sich cos(φ) beim Wechsel von N nach S?" })), 0)], `Beim ${lat(phi)}: Welcher Kreis auf der anderen Halbkugel hat denselben Radius?`, right, [
        W("Umfang", "Der Umfang eines Breitenkreises ist U mal Kosinus der Breite.", "U_{\\varphi}=U\\cdot\\cos(\\varphi)"),
        W("Spiegelbild", "cos(−φ) = cos(φ): Der Breitenkreis gleicher Breite auf der anderen Halbkugel hat denselben Umfang.", "\\cos\\left(-\\varphi\\right)=\\cos(\\varphi)"),
      ]));
    }
  }
  // F3: gleicher Breitenkreis
  {
    const pw = (t: string) => (coin(rng) ? `${t} der Erde` : t);
    const right = pw(pick(rng, ["den Abstand vom Nordpol", "den Abstand vom Südpol", "den Abstand vom Nordpol und vom Südpol zugleich", "den Abstand zu einem der beiden Pole"]));
    const wrongs = shuffle(rng, ["den Abstand vom Nullmeridian", "den Abstand von einem Punkt auf dem Äquator", "den Abstand vom Punkt 0° N, 0° O", "den Abstand vom Meridian 90° O", "den Abstand vom Ort mit 0° Länge"]).slice(0, 2).map(pw);
    steps.push(step(`Zwei Orte liegen auf dem ${lat(pick(rng, [40, 45, 50, 60, -40, -50, -60]))}. Welchen Abstand haben beide immer gleich groß?`, [choiceOf(rng, right, wrongs.map((t) => ({ text: t, message: "Dieser Abstand ist für zwei Orte auf demselben Breitenkreis im Allgemeinen verschieden.", why: "Auf einem Breitenkreis bleibt der Abstand zu den Polen gleich.", next: "Denke an die Poldistanz: Sie hängt nur von der geografischen Breite ab." })), 0)], "Wovon hängt der Abstand zu einem Pol ab: von der geografischen Länge oder von der Breite?", right, [
      W("Poldistanz", "Der Abstand zu einem Pol hängt nur von der geografischen Breite ab.", "\\begin{aligned}&\\text{Abstand vom Nordpol: }90^{\\circ}-\\varphi\\\\&\\text{Abstand vom Südpol: }90^{\\circ}+\\varphi\\end{aligned}"),
      W("Folgerung", "Auf einem Breitenkreis ist φ konstant: Der Abstand zu jedem der beiden Pole ist konstant.", "\\varphi=\\text{konstant}"),
    ]));
  }
  return { intro: [keyless(globeFig())], steps, context: "gradnetz2" };
}
const ST3 = [
  { right: "Zwischen zwei Orten ist der Bogen eines Großkreises der kürzeste Weg, ein Breitenkreis ist es nicht.", wrongs: ["Breitenkreise sind länger als jeder Meridian, deshalb sind sie auf keinem Weg zwischen zwei Orten kürzer.", "Auf Breitenkreisen ist der Abstand zu den beiden Polen für alle Orte verschieden, das macht sie länger.", "Breitenkreise liegen nicht auf der Kugel selbst, sondern im Raum davor, deshalb sind sie keine Wege."] },
  { right: "Sie sind Kleinkreise; der Großkreisbogen durch zwei Punkte ist kürzer.", wrongs: ["Sie sind zu weit vom Äquator entfernt, um als Verbindungen zu dienen.", "Sie sind gekrümmt, während Großkreise auf der Kugel gerade verlaufen.", "Sie verlaufen zu schräg zu den Meridianen und sind deshalb länger."] },
  { right: "Ihre Ebene geht nicht durch M; nur Großkreisbögen sind kürzeste Wege.", wrongs: ["Breitenkreise sind länger als der Äquator, deshalb nie die kürzeste Verbindung.", "Sie schneiden die Meridiane nicht, also verbinden sie zwei Orte nicht.", "Auf Kleinkreisen darf man sich nicht bewegen, das ist verboten."] },
];
function gradnetzLv3(rng: Rng) {
  const t = pick(rng, ST3);
  const s1 = step("Warum sind Breitenkreise (außer dem Äquator) keine kürzesten Verbindungen?", [choiceOf(rng, t.right, shuffle(rng, t.wrongs).slice(0, 2).map((w) => ({ text: w, message: "Das ist kein Grund: Entscheidend ist, auf welchem Kreis der kürzeste Weg liegt.", why: "Der kürzeste Weg liegt auf einem Großkreis.", next: "Auf welcher Art von Kreis liegt der kürzeste Weg?" })), 0)], "Welche Kreise liegen auf der Kugel besonders günstig für kürzeste Wege?", t.right, [
    W("Kürzester Weg", "Der kürzeste Weg zwischen zwei Punkten der Kugel liegt auf einem Großkreis.", "\\text{Weg}\\ \\text{auf einem Großkreis}"),
    W("Breitenkreise", "Breitenkreise außer dem Äquator sind Kleinkreise; ihr Bogen ist länger als der Großkreisbogen.", "\\text{Kleinkreisbogen}>\\text{Großkreisbogen}"),
  ]);
  const POOL = ["gar keiner", "genau einer", "genau zwei", "unendlich viele", "mehr als zwei, aber nur endlich viele"];
  const Q: { text: string; right: string; why: string }[] = [
    { text: "Wie viele Breitenkreise sind Großkreise?", right: "genau einer", why: "Nur der Äquator geht durch den Erdmittelpunkt." },
    { text: "Wie viele Längenkreise (Meridiane) sind Großkreise?", right: "unendlich viele", why: "Jeder Meridian liegt in einer Ebene durch die Pole und den Erdmittelpunkt; es gibt unendlich viele Meridiane." },
    { text: "Wie viele Großkreise gehen durch beide Pole?", right: "unendlich viele", why: "Jeder Meridian mit seinem Gegenmeridian ist ein solcher Großkreis." },
    { text: "Wie viele Großkreise gehen durch beide Pole und einen weiteren Ort, der kein Pol ist?", right: "genau einer", why: "Durch die zwei Pole und den Ort ist die Ebene eindeutig festgelegt." },
    { text: "Wie viele der Kreise durch Nord- und Südpol sind keine Großkreise?", right: "gar keiner", why: "Jeder Kreis durch beide Pole liegt in einer Ebene durch den Erdmittelpunkt." },
    { text: "Wie viele Großkreise gehen durch zwei Orte auf dem Äquator, die keine Gegenorte sind?", right: "genau einer", why: "Zwei Punkte, die keine Gegenpunkte sind, legen mit dem Mittelpunkt genau eine Ebene fest: den Äquator." },
    { text: "Wie viele Großkreise gehen durch zwei Gegenorte auf dem Äquator?", right: "unendlich viele", why: "Zwei Gegenpunkte liegen mit dem Mittelpunkt auf einer Geraden: Jede Ebene durch diese Gerade ist möglich." },
    { text: "Wie viele Breitenkreise haben denselben Radius wie die Erde?", right: "genau einer", why: "Nur der Äquator hat den Radius der Erde; alle anderen Breitenkreise sind kleiner." },
  ];
  const q = pick(rng, Q);
  const wr = shuffle(rng, POOL.filter((o) => o !== q.right)).slice(0, 3);
  const opts = shuffle(rng, POOL.filter((o) => o === q.right || wr.includes(o)));
  const rightIdx = opts.indexOf(q.right);
  const s2 = step(q.text, [singleFixed(opts.map((o, i) => ({ text: o, message: i === rightIdx ? undefined : "Das passt nicht zum Gradnetz der Erde.", why: q.why, next: "Überlege, in welcher Ebene der Kreis liegt.", short: "Prüfe die Ebene." })), rightIdx, 0) as Content], "Welche Kreise liegen in einer Ebene durch den Erdmittelpunkt?", q.right, [
    W("Begründung", q.why, "\\text{Ebene durch}\\ M"),
    W("Antwort", q.right, "\\checkmark"),
  ]);
  return { intro: [keyless(globeFig())], steps: [s1, s2], context: `gradnetz3-${q.text.slice(0, 20)}` };
}
reg("kugelgeo-gradnetz", gradnetzLv1, gradnetzLv2, gradnetzLv3);

// ===========================================================================
// 3. kugelgeo-koordinaten

const MIN_OK = [6, 12, 15, 18, 24, 30, 36, 42, 45, 48, 54];
const DEG = "^{\\circ}";
const mm = (m: number) => `${m}'`;
function koordLv1(rng: Rng) {
  const g = randInt(rng, 5, 85), m = pick(rng, MIN_OK);
  const val = g + m / 60;
  const ns = pick(rng, ["N", "O"]);
  const s = numStep({
    instr: `Gib ${ns === "N" ? "die Breite" : "die Länge"} in Grad als Dezimalzahl an.`, lead: `${g}${DEG}${mm(m)}=`, unit: "°", answer: cl(val, 4), width: 3,
    mistakes: [fe(cl(g + m / 100, 4), "Ein Grad hat 60 Bogenminuten, nicht 100.", "Teile die Minuten durch 60.", 0,
      "Bogenminuten werden durch 60 geteilt, nicht durch 100.", `Richtig: ${g}° ${m}′ = ${tn(cl(val, 4))}°.`, "durch 100 geteilt", "1° = 60′."), fe(m, "Das sind nur die Minuten; vergiss die vollen Grad nicht.", "Addiere die Grade und den Bruchteil der Minuten.", 1,
      "Zu den Minuten gehören die vollen Grade.", `Richtig: ${g}° ${m}′ = ${tn(cl(val, 4))}°.`, "volle Grade fehlen", "Grad + Minuten : 60.")].filter((x) => x.value !== val),
    hint: `Bei ${g}° ${m}′: Wie viele Grad ergeben die ${m} Bogenminuten, bevor du sie zu den ${g}° addierst?`,
    expl: "1° = 60′: Teile die Minuten durch 60 und addiere zu den Graden.",
    worked: [
      W("Minuten umrechnen", "Eine Bogenminute ist der 60. Teil eines Grades.", `${m}'=\\frac{${m}}{60}${DEG}=${tn(cl(m / 60, 4))}${DEG}`),
      W("Addieren", "Volle Grade und Bruchteil zusammen.", `${g}${DEG}${mm(m)}=${g}${DEG}+${tn(cl(m / 60, 4))}${DEG}=${tn(cl(val, 4))}${DEG}`),
    ],
  });
  return { intro: [{ t: "text" as const, parts: [ns === "N" ? `Ein Segelboot meldet seine Breite: ${g}° ${m}′ N.` : `Eine Messstation liegt bei der Länge ${g}° ${m}′ O.`] }], steps: [s], context: `koord1-${ns}` };
}
function koordLv2(rng: Rng) {
  if (coin(rng)) {
    const g = randInt(rng, 10, 80), m = pick(rng, MIN_OK);
    const val = cl(g + m / 60, 4);
    const nv = coin(rng) ? "N" : "S";
    const s1 = numStep({ instr: "Wie viele volle Grad sind es?", lead: `\\varphi=${tn(val)}${DEG}=`, unit: "°", answer: g, width: 3, mistakes: [fe(Math.round((val % 1) * 100), "Das ist der Nachkommateil, nicht die vollen Grad.", "Die vollen Grad stehen vor dem Komma.", 0,
      "Die vollen Grad stehen vor dem Komma; der Nachkommateil sind Bruchteile eines Grades.", `Richtig: ${g} volle Grad.`, "Nachkommateil", "Volle Grad: Vorkommastellen.")], hint: `Streiche in ${fm(val)}° alles hinter dem Komma. Welche Zahl bleibt dann stehen?`, expl: "Die vollen Grad stehen vor dem Komma.", worked: [
      W("Ganze Grad", "Der Teil vor dem Komma sind die vollen Grad.", `\\left\\lfloor${tn(val)}\\right\\rfloor=${g}`),
      W("Rest", "Der Rest sind Bruchteile eines Grades.", `${tn(val)}${DEG}-${g}${DEG}=${tn(cl(val - g, 4))}${DEG}`),
    ] });
    const s2 = numStep({ instr: "Wie viele Bogenminuten sind der Rest?", lead: `${tn(cl(val - g, 4))}${DEG}=`, unit: "′", answer: m, width: 3, mistakes: [fe(Math.round((val - g) * 100), "Ein Grad hat 60 Bogenminuten: Multipliziere den Rest mit 60, nicht mit 100.", "Rest mal 60.", 0,
      "Bogenminuten entstehen durch Multiplikation mit 60, nicht mit 100.", `Richtig: ${m}′.`, "mal 100", "1° = 60′.")].filter((x) => x.value !== m), hint: `Der Nachkommateil von ${fm(val)}° ist ein Bruchteil eines Grades: Wie viele Bogenminuten ergeben sich?`, expl: "Der Rest in Grad mal 60 ergibt die Bogenminuten.", worked: [
      W("Mit 60 multiplizieren", "Ein Grad sind 60 Bogenminuten.", `${tn(cl(val - g, 4))}\\cdot 60'=${m}'`),
      W("Ergebnis", "So lesen sich Grad und Minuten.", `${tn(val)}${DEG}=${g}${DEG}${mm(m)}`),
    ] });
    return { intro: [{ t: "text" as const, parts: [`Die Breite einer Messstation beträgt ${nv === "N" ? "" : "−"}${fm(val)}° (${nv === "N" ? "Nord" : "Süd"}). Gib den Betrag in Grad und Bogenminuten an.`] }], steps: [s1, s2], context: "koord2-rueck" };
  }
  const g1 = randInt(rng, 5, 60), m1 = pick(rng, MIN_OK), g2 = randInt(rng, 5, 150), m2 = pick(rng, MIN_OK);
  const ns = coin(rng) ? "N" : "S", ow = coin(rng) ? "O" : "W";
  const phi = cl((ns === "N" ? 1 : -1) * (g1 + m1 / 60), 4), lam = cl((ow === "O" ? 1 : -1) * (g2 + m2 / 60), 4);
  const s1 = numStep({ instr: "Gib die Breite φ als Dezimalzahl mit Vorzeichen an (Nord positiv, Süd negativ).", lead: "\\varphi=", unit: "°", answer: phi, width: 3, mistakes: [fe(-phi, "Das Vorzeichen stimmt nicht: Nord ist positiv, Süd negativ.", "Welche Himmelsrichtung steht da?", 1,
    "Die Himmelsrichtung bestimmt das Vorzeichen: Nord positiv, Süd negativ.", `Richtig: φ = ${tn(phi)}°.`, "Vorzeichen", "N positiv, S negativ."), fe(cl((ns === "N" ? 1 : -1) * (g1 + m1 / 100), 4), "Ein Grad hat 60 Bogenminuten, nicht 100.", "Teile die Minuten durch 60.", 0,
    "Bogenminuten werden durch 60 geteilt, nicht durch 100.", `Richtig: φ = ${tn(phi)}°.`, "durch 100 geteilt", "1° = 60′.")].filter((x) => x.value !== phi), hint: "Minuten durch 60; Nord positiv, Süd negativ.", worked: [
    W("Betrag", "Minuten durch 60 teilen und zu den Graden addieren.", `${g1}${DEG}${mm(m1)}=${tn(cl(g1 + m1 / 60, 4))}${DEG}`),
    W("Vorzeichen", ns === "N" ? "Nord ist positiv." : "Süd ist negativ.", `\\varphi=${ns === "N" ? "" : "-"}${tn(cl(g1 + m1 / 60, 4))}${DEG}`),
  ] });
  const s2 = numStep({ instr: "Gib die Länge λ als Dezimalzahl mit Vorzeichen an (Ost positiv, West negativ).", lead: "\\lambda=", unit: "°", answer: lam, width: 3, mistakes: [fe(-lam, "Das Vorzeichen stimmt nicht: Ost ist positiv, West negativ.", "Welche Himmelsrichtung steht da?", 1,
    "Die Himmelsrichtung bestimmt das Vorzeichen: Ost positiv, West negativ.", `Richtig: λ = ${tn(lam)}°.`, "Vorzeichen", "O positiv, W negativ."), fe(cl((ow === "O" ? 1 : -1) * (g2 + m2 / 100), 4), "Ein Grad hat 60 Bogenminuten, nicht 100.", "Teile die Minuten durch 60.", 0,
    "Bogenminuten werden durch 60 geteilt, nicht durch 100.", `Richtig: λ = ${tn(lam)}°.`, "durch 100 geteilt", "1° = 60′.")].filter((x) => x.value !== lam), hint: "Minuten durch 60; Ost positiv, West negativ.", worked: [
    W("Betrag", "Minuten durch 60 teilen und zu den Graden addieren.", `${g2}${DEG}${mm(m2)}=${tn(cl(g2 + m2 / 60, 4))}${DEG}`),
    W("Vorzeichen", ow === "O" ? "Ost ist positiv." : "West ist negativ.", `\\lambda=${ow === "O" ? "" : "-"}${tn(cl(g2 + m2 / 60, 4))}${DEG}`),
  ] });
  return { intro: [{ t: "text" as const, parts: [`Ein Forschungsboot liegt bei ${g1}° ${m1}′ ${ns} und ${g2}° ${m2}′ ${ow}.`] }], steps: [(() => {
    const s = mergeSteps("Gib die Breite φ und die Länge λ als Dezimalzahlen mit Vorzeichen an (Nord und Ost positiv, Süd und West negativ).", [s1, s2], { line: true, hint: `Bei ${g1}° ${m1}′ ${ns} und ${g2}° ${m2}′ ${ow}: Wie werden die Minuten umgerechnet, und welches Vorzeichen bekommt jede Koordinate?`, expl: `φ = ${tn(phi)}°, λ = ${tn(lam)}°` });
    s.hintRetry = `Rechne zuerst ${m1} : 60 = ${fm(cl(m1 / 60, 4))}; addiere das zu ${g1} Grad. Bei λ gehst du genauso vor.`;
    return s;
  })()], context: "koord2-vorz" };
}
function koordLv3(rng: Rng) {
  const g1 = randInt(rng, 10, 80), m1 = pick(rng, [6, 12, 24, 30, 42, 48, 54]), sec = pick(rng, [18, 36, 54]);
  const v1 = cl(g1 + m1 / 60 + sec / 3600, 4);
  const diff = randInt(rng, 2, 9);
  const g2 = g1 + diff, m2 = pick(rng, MIN_OK);
  if (g2 > 89) return null;
  const v2 = cl(g2 + m2 / 60, 4);
  const d = cl(v2 - v1, 4);
  if (d <= 0) return null;
  const s1 = numStep({ instr: "Rechne die erste Breite in Dezimalgrad um.", lead: `\\varphi_1=${g1}${DEG}${mm(m1)}${sec}''=`, unit: "°", answer: v1, width: 4, mistakes: [fe(cl(g1 + m1 / 60 + sec / 100, 4), "Eine Bogenminute hat 60 Bogensekunden, ein Grad 3600.", "1″ = 1/3600 Grad.", 1,
    "Bogensekunden werden durch 3600 geteilt, nicht durch 100.", `Richtig: φ₁ = ${tn(v1)}°.`, "Sekunden durch 100", "1° = 3600″."), fe(cl(g1 + m1 / 60, 4), "Die Bogensekunden gehören dazu: 1′ = 60″.", "Wandle die Sekunden in Grad um (durch 3600).", 1,
    "Die Bogensekunden fehlen in der Dezimalzahl.", `Richtig: φ₁ = ${tn(v1)}°.`, "Sekunden fehlen", "1° = 3600″.")].filter((x) => x.value !== v1), hint: `Bei ${g1}° ${m1}′ ${sec}″: Wie viele Grad machen die Minuten und wie viele die Sekunden aus?`, expl: "1′ = 60″ und 1° = 60′ = 3600″.", worked: [
    W("Minuten und Sekunden", "Minuten durch 60, Sekunden durch 3600.", `\\varphi_1=${g1}${DEG}+\\frac{${m1}}{60}${DEG}+\\frac{${sec}}{3600}${DEG}`),
    W("Addieren", "Zusammenfassen.", `\\varphi_1=${g1}${DEG}+${tn(cl(m1 / 60, 4))}${DEG}+${tn(cl(sec / 3600, 4))}${DEG}=${tn(v1)}${DEG}`),
  ] });
  s1.hintRetry = `Rechne zuerst ${m1} : 60 = ${fm(cl(m1 / 60, 4))}. Danach kommen die Sekunden als Bruchteil eines Grades dazu.`;
  const s2 = numStep({ instr: "Um wie viel Grad liegt die zweite Breite nördlicher als die erste? Gib die Differenz als Dezimalzahl an.", lead: `\\varphi_2-\\varphi_1=${g2}${DEG}${mm(m2)}-${tn(v1)}${DEG}=`, unit: "°", answer: d, width: 4, mistakes: [fe(cl(g2 - g1 + (m2 - m1) / 100, 4), "Ein Grad hat 60 Bogenminuten, nicht 100.", "Rechne die Minuten in Grad um (durch 60).", 1,
    "Bogenminuten werden durch 60 geteilt, nicht durch 100.", `Richtig: Δφ = ${tn(d)}°.`, "durch 100 geteilt", "1° = 60′.")].filter((x) => x.value !== d), hint: `φ₂ = ${g2}° ${m2}′: Rechne diesen Wert zuerst in Dezimalgrad um. Wie groß ist dann der Unterschied zu $\\varphi_1 = ${tn(v1)}^{\\circ}$?`, expl: "Wandle φ₂ in Dezimalgrad um und subtrahiere.", worked: [
    W("φ₂ umrechnen", "Minuten durch 60.", `\\varphi_2=${g2}${DEG}${mm(m2)}=${tn(v2)}${DEG}`),
    W("Differenz", "Subtrahieren.", `\\varphi_2-\\varphi_1=${tn(v2)}${DEG}-${tn(v1)}${DEG}=${tn(d)}${DEG}`),
  ] });
  s2.hintRetry = `Rechne zuerst ${m2} : 60 = ${fm(cl(m2 / 60, 4))}; addiere das zu ${g2} Grad.`;
  return { intro: [{ t: "text" as const, parts: [`Ein Messschiff fährt auf demselben Längengrad von φ₁ = ${g1}° ${m1}′ ${sec}″ N nach φ₂ = ${g2}° ${m2}′ N.`] }], steps: [s1, s2], context: "koord3" };
}
reg("kugelgeo-koordinaten", koordLv1, koordLv2, koordLv3);

void mx; void tp; void retry;
