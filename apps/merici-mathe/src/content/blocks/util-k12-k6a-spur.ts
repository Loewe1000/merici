// Jahrgang 12/13 · Kapitel 6.3 (Datei k12-k6a): spur-punkte-berechnen, spur-anzahl-lage, spur-geraden-bestimmen.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.3.

import type { BlockDef, Content, Inline, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  fm, W, regIn, glInput, ptInput, mt, mx, text, tn, tp, cl, pick, coin, randInt, shuffle, step, subV, isZeroV, texPl, texVec, txtPl, traceLine, COORD_PLANES, pm, type Pl, type V3, type Wrong, type CoordPlane,
} from "./util-k12-k6";
import { AX, AXT, SUBS, ynFixed, fixedChoice, take } from "./util-k12-k6a";
import { axesOf, planePiece, workedFigT, type P3 } from "./util-k12-k6-skizze";

export const spurBlocks: BlockDef[] = [];
const reg = regIn(spurBlocks);

const ptStr = (p: readonly number[]) => `(${p.map((x) => String(cl(x)).replace("-", "−").replace(".", ",")).join(" | ")})`;
const unitAt = (i: number, v: number): V3 => { const r: V3 = [0, 0, 0]; r[i] = cl(v); return r; };
/** Zahl als TeX, Bruch/Dezimal wie in tn */
const dTex = (x: number) => tn(cl(x));

/**
 * Kontrollbild für den Lösungsweg (drehbar): Ebenenstück von E im Quader zwischen dem Ursprung und den Spurpunkten (Spurdreieck),
 * Spurpunkte markiert, Achsen in E farbig. Nur im Lösungsweg – im Bild sieht man die Lage zu den Achsen ohne Rechnung.
 */
function spurScene(E: Pl) {
  const ints = [0, 1, 2].map((i) => (E.n[i] !== 0 ? cl(E.d / E.n[i]) : null));
  const ext = Math.max(3, ...ints.map((v) => Math.abs(v ?? 0)));
  const lo: P3 = [0, 0, 0], hi: P3 = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const v = ints[i];
    if (E.d === 0) { lo[i] = -2; hi[i] = 3; } else if (v === null) hi[i] = Math.ceil(ext * 0.75);
    else if (v > 0) hi[i] = v; else lo[i] = v;
  }
  const pl = planePiece(E.n, E.d, lo, hi, { label: "E", color: "accent" });
  if (!pl) return null;
  const pts = E.d === 0 ? [{ at: [0, 0, 0] as V3, label: "O", color: "coral" as const, place: "sw" as const }]
    : [0, 1, 2].filter((i) => ints[i] !== null).map((i) => ({ at: unitAt(i, ints[i]!), label: `S${SUBS[i]}`, color: "coral" as const }));
  const inE = E.d === 0 ? [0, 1, 2].filter((i) => E.n[i] === 0) : [];
  const lines = inE.map((i) => ({ p: [0, 0, 0] as V3, u: unitAt(i, 1), range: [lo[i], hi[i]] as [number, number], color: "coral" as const }));
  return { axes: axesOf(lo, hi), planes: [pl], points: pts, lines };
}
const spurFigLine = (E: Pl) => workedFigT("Kontrolle im Bild", E.d === 0 ? "E geht durch den Ursprung; das Bild lässt sich drehen." : "Das Ebenenstück zwischen den Spurpunkten; das Bild lässt sich drehen.", spurScene(E));

/** Lösungsweg-Zeile für den Spurpunkt auf der x_i-Achse (oder „kein Spurpunkt“) */
function traceWorked(E: Pl, i: number) {
  const o = [0, 1, 2].filter((x) => x !== i);
  const head = `S_{${i + 1}}\\colon\\ x_${o[0] + 1}=0,\\ x_${o[1] + 1}=0`;
  if (E.n[i] === 0) return W(`Achse x${SUBS[i]}`, `Mit x${SUBS[o[0]]} = 0 und x${SUBS[o[1]]} = 0 fällt x${SUBS[i]} aus der Gleichung heraus: Es bleibt eine falsche Aussage.`, `\\begin{aligned}${head}\\ &\\Rightarrow\\ 0=${tn(E.d)}\\ \\text{(falsch)}\\\\&\\Rightarrow\\ \\text{kein Spurpunkt}\\end{aligned}`);
  const c = E.n[i], v = cl(E.d / c);
  const eq = Math.abs(c) === 1 ? `${c === 1 ? "" : "-"}x_${i + 1}=${tn(E.d)}` : `${tn(c)}x_${i + 1}=${tn(E.d)}`;
  const sol = Math.abs(c) === 1 ? `x_${i + 1}=${dTex(v)}` : `x_${i + 1}=\\frac{${tn(E.d)}}{${tp(c)}}=${dTex(v)}`;
  return W(`Spurpunkt S${SUBS[i]}`, `Die beiden anderen Koordinaten sind 0; die Gleichung nach x${SUBS[i]} auflösen.`, `\\begin{aligned}${head}\\ &\\Rightarrow\\ ${c === 1 ? sol : `${eq}\\\\&\\Rightarrow\\ ${sol}`}\\\\&S_{${i + 1}}\\left(${unitAt(i, v).map(dTex).join("\\,|\\,")}\\right)\\end{aligned}`);
}
function spurWrongs(E: Pl, i: number): Wrong[] {
  const v = cl(E.d / E.n[i]);
  const out: Wrong[] = [];
  const inv = cl(E.n[i] / E.d);
  if (inv !== v) out.push({ v: unitAt(i, inv), message: `Aus ${E.n[i] === 1 ? "" : fm(E.n[i])}x${SUBS[i]} = ${fm(E.d)} folgt x${SUBS[i]} = ${fm(E.d)} : ${E.n[i] === 1 ? "1" : fm(E.n[i])}, nicht umgekehrt.`.replace("Aus x", "Aus 1x"), why: "Beim Auflösen wird d durch den Koeffizienten geteilt, nicht der Koeffizient durch d.", tag: "Kehrwert", short: "d durch den Koeffizienten teilen." });
  [0, 1, 2].filter((j) => j !== i).forEach((j) => out.push({ v: unitAt(j, v), message: `S${SUBS[i]} liegt auf der x${SUBS[i]}-Achse: Der berechnete Wert gehört an die Stelle von x${SUBS[i]}, die anderen Koordinaten sind 0.`, why: `Punkte auf der x${SUBS[i]}-Achse haben an den beiden anderen Stellen die Koordinate 0.`, tag: "falsche Stelle", short: `Den Wert an die ${AX[i]}-Stelle setzen, die anderen Koordinaten bleiben 0.` }));
  out.push({ v: unitAt(i, -v), message: "Prüfe das Vorzeichen: Teile d durch den Koeffizienten, beide mit Vorzeichen.", why: "Beim Teilen durch eine negative Zahl wechselt das Vorzeichen.", tag: "Vorzeichen", short: "Vorzeichen von d und vom Koeffizienten berücksichtigen." });
  return out;
}
const axisEq = (E: Pl, i: number): string => {
  const c = E.n[i];
  const body = c === 0 ? "0" : Math.abs(c) === 1 ? `${c === 1 ? "" : "-"}x_${i + 1}` : `${tn(c)}x_${i + 1}`;
  return `${body}=${tn(E.d)}`;
};
const axisRetry = (E: Pl): string => Math.abs(E.n[0]) === 1
  ? `In der x₁-Zeile setzt du $x_2=0$ und $x_3=0$. Dann steht dort nur noch $x_1$.`
  : `In der x₁-Zeile setzt du $x_2=0$ und $x_3=0$. Dann steht dort $${axisEq(E, 0)}$.`;
const spurStep = (E: Pl, i: number, extra: Content[] = [], hint = `In $${texPl(E)}$ steht vor x${SUBS[i]} die Zahl $${tn(E.n[i])}$. Welche Gleichung bleibt, wenn die beiden anderen Koordinaten 0 sind?`) => {
  const o = [0, 1, 2].filter((x) => x !== i);
  const s = step(`Gib den Spurpunkt S${SUBS[i]} an (Schnittpunkt mit der x${SUBS[i]}-Achse).`, [mt(texPl(E)), ...extra, ptInput(unitAt(i, E.d / E.n[i]), { name: `S_{${i + 1}}`, wrongs: spurWrongs(E, i), width: 3 })],
    hint, `S${SUBS[i]}${ptStr(unitAt(i, E.d / E.n[i]))}`, [traceWorked(E, i)]);
  s.hintRetry = Math.abs(E.n[i]) === 1
    ? `Setze $x_${o[0] + 1}=0$ und $x_${o[1] + 1}=0$. Dann steht in der Gleichung nur noch $x_${i + 1}$.`
    : `Setze $x_${o[0] + 1}=0$ und $x_${o[1] + 1}=0$. Dann bleibt $${axisEq(E, i)}$.`;
  return s;
};

/** Zwei oder drei Spurpunkte (alle existieren) in EINEM Schritt: je Punkt eine Formelzeile (zwei Punkte passen in eine Zeile) */
function spurMulti(E: Pl, idxs: number[], hint?: string) {
  const names = idxs.map((i) => `S${SUBS[i]}`);
  const inst = `Gib die Spurpunkte ${names.length === 2 ? names.join(" und ") : `${names.slice(0, -1).join(", ")} und ${names[names.length - 1]}`} an (Schnittpunkte mit den Koordinatenachsen).`;
  const cell = (m: ReturnType<typeof mx>, i: number) => m.pt(unitAt(i, E.d / E.n[i]), { name: `S_{${i + 1}}`, wrongs: spurWrongs(E, i), width: 3 });
  const rows: Content[] = idxs.length === 2 ? [cell(cell(mx(), idxs[0]).t("\\qquad "), idxs[1]).done()] : idxs.map((i) => cell(mx(), i).done());
  const ph = hint ?? `In $${texPl(E)}$ stehen die Koeffizienten ${E.n.map((x) => tn(x)).join(" | ")}. Welche Gleichung bleibt für die $x_${idxs[0] + 1}$-Achse?`;
  const s = step(inst, [mt(texPl(E)), ...rows], ph, idxs.map((i) => `S${SUBS[i]}${ptStr(unitAt(i, E.d / E.n[i]))}`).join(", "), [...idxs.map((i) => traceWorked(E, i)), ...(idxs.length === 3 ? spurFigLine(E) : [])]);
  const i0 = idxs[0];
  const o0 = [0, 1, 2].filter((x) => x !== i0);
  s.hintRetry = Math.abs(E.n[i0]) === 1
    ? `Setze für die $x_${i0 + 1}$-Achse $x_${o0[0] + 1}=0$ und $x_${o0[1] + 1}=0$. Dann steht in der Gleichung nur noch $x_${i0 + 1}$.`
    : `Setze für die $x_${i0 + 1}$-Achse $x_${o0[0] + 1}=0$ und $x_${o0[1] + 1}=0$. Dann bleibt $${axisEq(E, i0)}$.`;
  return s;
}

/** Ja/Nein: Hat E einen Schnittpunkt mit der x_i-Achse? (ja = Option 0) */
function axisAsk(E: Pl, i: number) {
  const has = E.n[i] !== 0;
  const o = [0, 1, 2].filter((x) => x !== i);
  const msg = has ? `Setze x${SUBS[o[0]]} und x${SUBS[o[1]]} gleich 0: Die Gleichung lässt sich dann nach x${SUBS[i]} auflösen.` : `Wenn x${SUBS[o[0]]} und x${SUBS[o[1]]} gleich 0 sind, steht dort 0 = ${fm(E.d)}: Das ist falsch, die Achse verläuft parallel zu E.`;
  return step(`Hat E einen Schnittpunkt mit der x${SUBS[i]}-Achse?`, [mt(texPl(E)), ynFixed(has, msg, "Setze die beiden anderen Koordinaten gleich 0 und prüfe die Gleichung.")], `Setze x${SUBS[o[0]]}=0 und x${SUBS[o[1]]}=0. Bleibt in $${texPl(E)}$ dann 0 = $${tn(E.d)}$, oder lässt sich nach x${SUBS[i]} auflösen?`, has ? "Ja." : "Nein.", [traceWorked(E, i)]);
}

const DIVS = (d: number) => [1, 2, 3, 4, 5, 6].filter((x) => d % x === 0);
function spL1(rng: Rng): Draft | null {
  const d = pick(rng, [6, 8, 9, 10, 12, 15, 18, 20, 24]);
  const dv = DIVS(d);
  const n = [0, 1, 2].map(() => pick(rng, dv)) as V3;
  if (new Set(n).size < 2) return null;
  const E: Pl = { n, d };
  return { intro: [], steps: [spurMulti(E, [0, 1, 2])], context: "sp1" };
}
function spL2(rng: Rng): Draft | null {
  const d = pick(rng, [6, 12, 18, 24]);
  const cand = [1, 2, 3, 4, 5, 6, 8].filter((x) => (2 * d) % x === 0);
  const n = [0, 1, 2].map(() => pick(rng, cand) * (coin(rng) ? 1 : -1)) as V3;
  const half = n.filter((x) => (d / x) % 1 !== 0).length;
  if (n.every((x) => x > 0) || half < 1 || half > 2) return null;
  const E: Pl = { n, d };
  return { intro: [], steps: [spurMulti(E, [0, 1, 2])], context: "sp2" };
}
function spL3(rng: Rng): Draft | null {
  const zeros = rng() < 0.7 ? 1 : 2;
  const keep = take(rng, [0, 1, 2], 3 - zeros);
  const d = pick(rng, [4, 6, 8, 9, 10, 12, 15, 18]);
  const cand = [1, 2, 3, 4, 5, 6].filter((x) => (2 * d) % x === 0);
  const n: V3 = [0, 0, 0];
  keep.forEach((i) => { n[i] = pick(rng, cand) * (coin(rng) ? 1 : -1); });
  const E: Pl = { n, d };
  const steps: ReturnType<typeof step>[] = [];
  for (let i = 0; i < 3; i++) {
    const base = steps.length;
    steps.push(axisAsk(E, i));
    if (n[i] !== 0) {
      const sp = spurStep(E, i, [], `Auf der x${SUBS[i]}-Achse sind zwei Koordinaten 0; in $${texPl(E)}$ steht vor x${SUBS[i]} die Zahl $${tn(E.n[i])}$. Welche Gleichung bleibt?`);
      sp.showIf = { step: base, equals: [0] };
      steps.push(sp);
    }
  }
  const last = [...steps].reverse().find((x) => !x.showIf)!;
  last.worked = [...(last.worked ?? []), ...spurFigLine(E)];
  return { intro: [], steps, context: `sp3-${zeros}` };
}
reg("spur-punkte-berechnen", spL1, spL2, spL3);

// ===========================================================================
// 2. spur-anzahl-lage

const AX_OPTS = ["kein Schnittpunkt", "ein Schnittpunkt", "Achse liegt in E"];
type AxRel = 0 | 1 | 2;
const axRel = (E: Pl, i: number): AxRel => (E.n[i] !== 0 ? 1 : E.d === 0 ? 2 : 0);
function axisTable(E: Pl): Content {
  const rule = "Achse einsetzen: genau eine Lösung ⇒ ein Spurpunkt; 0 = d ≠ 0 ⇒ kein Schnittpunkt; 0 = 0 ⇒ die Achse liegt in E.";
  const rows: Inline[][][] = [0, 1, 2].map((i) => {
    const a = axRel(E, i);
    const nk = E.n[i];
    const msgs: Record<number, { message: string; why?: string; tag?: string; rule?: string; short?: string }> = {};
    [0, 1, 2].filter((x) => x !== a).forEach((x) => {
      const message = x === 0
        ? nk !== 0
          ? `Der Koeffizient von x${SUBS[i]} ist ${fm(nk)} ≠ 0: Die Gleichung lässt sich eindeutig nach x${SUBS[i]} auflösen.`
          : `Setzt man die beiden anderen Koordinaten 0, bleibt 0 = 0: Jeder Punkt der Achse erfüllt die Gleichung.`
        : x === 1
          ? nk === 0 && E.d !== 0
            ? `Hier bleibt 0 = ${fm(E.d)}: Diese falsche Aussage bedeutet, dass sich Achse und E nicht treffen.`
            : `Hier bleibt 0 = 0: Die ganze Achse liegt in E, nicht nur ein einzelner Punkt.`
          : nk !== 0
            ? `Dafür müsste der Koeffizient von x${SUBS[i]} gleich 0 sein; hier ist er ${fm(nk)}.`
            : `Dafür müsste auch d = 0 sein; hier bleibt 0 = ${fm(E.d)}.`;
      msgs[x] = { message, why: `Für die x${SUBS[i]}-Achse werden die beiden anderen Koordinaten 0 gesetzt; es bleibt eine Gleichung in x${SUBS[i]}.`, tag: AX_OPTS[x], rule, short: AX_OPTS[a] };
    });
    const mistakes = Object.entries(msgs).map(([k, d]) => ({ option: Number(k), ...d }));
    return [[`x${SUBS[i]}-Achse`], [{ gap: "select", options: [...AX_OPTS], answer: a, mistakes }]];
  });
  return { t: "table", head: [["Achse"], ["Schnittpunkte mit E"]], rows };
}
const axisWorked = (E: Pl) => [...axisLines(E), ...spurFigLine(E)];
const axisLines = (E: Pl) => [0, 1, 2].map((i) => {
  const o = [0, 1, 2].filter((x) => x !== i);
  const a = axRel(E, i);
  return W(`x${SUBS[i]}-Achse`, a === 1 ? "Die Gleichung hat genau eine Lösung für die freie Koordinate." : a === 0 ? "Es entsteht eine falsche Aussage: Die Achse verläuft parallel zu E und schneidet sie nicht." : "Es entsteht 0 = 0: Jeder Punkt der Achse liegt in E.",
    `x_${o[0] + 1}=0,\\ x_${o[1] + 1}=0\\ \\Rightarrow\\ ${a === 1 ? `${Math.abs(E.n[i]) === 1 ? (E.n[i] < 0 ? "-" : "") : tn(E.n[i])}x_${i + 1}=${tn(E.d)}` : `0=${tn(E.d)}`}${a === 0 ? "\\ \\text{(falsch)}" : a === 2 ? "\\ \\text{(wahr)}" : ""}`);
});
const distinctTraces = (E: Pl): number => (E.d === 0 ? 1 : E.n.filter((x) => x !== 0).length);
function anL1(rng: Rng): Draft | null {
  const i = randInt(rng, 0, 2);
  const c = pick(rng, [1, 1, 2, 3, 4]);
  const k = pick(rng, [-1, 1]);
  const d = pick(rng, [2, 3, 4, 5, 6, 8, 9, 10, 12]);
  const n: V3 = [0, 0, 0]; n[i] = c * k;
  const E: Pl = { n, d: d * c * k * (coin(rng) ? 1 : 1) };
  if (E.d % c !== 0) return null;
  const E2: Pl = { n, d: cl(d * c * k * 1 * (1)) };
  void E2;
  const s1 = step("Wie viele Schnittpunkte hat jede Koordinatenachse mit E?", [mt(texPl(E)), axisTable(E)], `In $${texPl(E)}$ steht vor x${SUBS[i]} die Zahl $${tn(n[i])}$; die anderen Koeffizienten sind 0. Was folgt daraus für die drei Achsen?`, "Eine Achse schneidet E, die beiden anderen verlaufen parallel zu E.", axisWorked(E));
  s1.hintRetry = axisRetry(E);
  const s2 = step("Gib den Spurpunkt von E an.", [mt(texPl(E)), ptInput(unitAt(i, E.d / n[i]), { name: "S", width: 3, wrongs: spurWrongs(E, i) })], `In $${texPl(E)}$ steht vor x${SUBS[i]} die Zahl $${tn(n[i])}$. Welche eine Koordinate des Spurpunkts ist dann ungleich 0?`, `S${ptStr(unitAt(i, E.d / n[i]))}`, [traceWorked(E, i)]);
  s2.hintRetry = Math.abs(E.n[i]) === 1
    ? `Auf der ${AX[i]}-Achse sind die beiden anderen Koordinaten 0. Dann steht in der Gleichung nur noch $x_${i + 1}$.`
    : `Auf der ${AX[i]}-Achse sind die beiden anderen Koordinaten 0. Dann bleibt $${axisEq(E, i)}$.`;
  return { intro: [], steps: [s1, s2], context: `an1-${i}` };
}
function anL2(rng: Rng): Draft | null {
  const k = randInt(rng, 0, 2);
  const [i, j] = [0, 1, 2].filter((x) => x !== k);
  const n: V3 = [0, 0, 0];
  n[i] = pick(rng, [1, 2, 3, 4]) * (coin(rng) ? 1 : -1); n[j] = pick(rng, [1, 2, 3, 5]) * (coin(rng) ? 1 : -1);
  const d = rng() < 0.45 ? 0 : pick(rng, [2, 3, 4, 6, 8, 12]);
  const E: Pl = { n, d };
  const cnt = distinctTraces(E);
  const s1 = step("Wie viele Schnittpunkte hat jede Koordinatenachse mit E?", [mt(texPl(E)), axisTable(E)], d === 0 ? `In $${texPl(E)}$ fehlt die rechte Seite (d = 0). Was folgt für eine Achse, deren Koeffizient 0 ist?` : `In $${texPl(E)}$ steht rechts $${tn(d)}$. Was bleibt für eine Achse, deren Koeffizient 0 ist?`, "Achse in E einsetzen: genau eine Lösung ⇒ Spurpunkt; 0 = d ≠ 0 ⇒ kein Schnittpunkt; 0 = 0 ⇒ die Achse liegt in E.", axisWorked(E));
  s1.hintRetry = axisRetry(E);
  const s2 = step("Wie viele verschiedene Spurpunkte hat E?", [mt(texPl(E)), mx().t("\\text{Anzahl}=").num(cnt, [pm(cnt === 1 ? 2 : 1, cnt === 1 ? "Bei d = 0 gehen alle Achsen, die E schneiden, durch denselben Punkt, den Ursprung." : "Zähle die Achsen, die E in genau einem Punkt schneiden; bei d ≠ 0 sind das verschiedene Punkte.", cnt === 1 ? "Bei d = 0 gehen alle Achsen, die E schneiden, durch denselben Punkt, den Ursprung." : "Zähle die Achsen mit genau einem Schnittpunkt.", "Vergleiche die Schnittpunkte aus dem ersten Schritt.", 0, "Zähle die verschiedenen Punkte.", "spur.anzahl"), pm(3, "Eine Achse verläuft parallel zu E oder liegt in E: Dort gibt es keinen einzelnen Spurpunkt.", "Nicht jede Achse schneidet E in genau einem Punkt.", "Schau in die Tabelle des ersten Schritts.", 0, "Nicht jede Achse schneidet E.", "spur.drei")], { width: 3 }).done("left")], `Vergleiche die Punkte aus dem ersten Schritt. Bei $${texPl(E)}$: Fallen zwei Spurpunkte zusammen?`, `${cnt}`, [
    W("Zählen", d === 0 ? "E geht durch den Ursprung: Alle Achsen, die E schneiden, treffen sich im Ursprung, also gibt es nur einen Spurpunkt." : "Jede Achse mit genau einem Schnittpunkt liefert einen eigenen Spurpunkt.", `\\text{Anzahl}=${cnt}`),
  ]);
  return { intro: [], steps: [s1, s2], context: `an2-${d === 0 ? "O" : "d"}` };
}
interface Stmt { text: string; truth: boolean; fact: string; hint: string }
function anStatements(rng: Rng, E: Pl): Stmt[] {
  const cnt = distinctTraces(E);
  const k = randInt(rng, 0, 2);
  const all3 = E.n.every((x) => x !== 0);
  const tx = `$${texPl(E)}$`;
  return [
    { text: "E schneidet jede Koordinatenachse in genau einem Punkt.", truth: all3, fact: all3 ? "Alle drei Koeffizienten sind ungleich 0: Jede Achse hat genau einen Schnittpunkt." : "Mindestens ein Koeffizient ist 0: Diese Achse liegt in E oder verläuft parallel zu E.", hint: `In ${tx} sind ${E.n.filter((x) => x !== 0).length} Koeffizienten ungleich 0. Was folgt für die drei Achsen?` },
    { text: "E hat genau einen Spurpunkt.", truth: cnt === 1, fact: cnt === 1 ? "E geht durch den Ursprung: Alle Schnittpunkte mit Achsen sind der Ursprung." : "E hat mehr als einen Spurpunkt, weil die Schnittpunkte mit den Achsen verschieden sind.", hint: `Vergleiche die Spurpunkte von ${tx}. Fallen sie alle in denselben Punkt?` },
    { text: `E enthält die x${SUBS[k]}-Achse.`, truth: E.n[k] === 0 && E.d === 0, fact: E.n[k] === 0 && E.d === 0 ? "Der Koeffizient von x" + SUBS[k] + " ist 0 und d ist 0: Jeder Punkt der Achse erfüllt die Gleichung." : "Dafür müssten der Koeffizient von x" + SUBS[k] + " und d beide 0 sein.", hint: `Für die x${SUBS[k]}-Achse sind die beiden anderen Koordinaten 0. Bleibt in ${tx} dann 0 = 0?` },
    { text: `E verläuft parallel zur x${SUBS[k]}-Achse, ohne sie zu enthalten.`, truth: E.n[k] === 0 && E.d !== 0, fact: E.n[k] === 0 && E.d !== 0 ? "Der Koeffizient von x" + SUBS[k] + " ist 0, d aber nicht: Die Achse schneidet E nicht." : "Dafür müsste der Koeffizient von x" + SUBS[k] + " 0 sein und d ungleich 0.", hint: `Welche Zahl steht in ${tx} vor $x_${k + 1}$? Was folgt aus ihr und der rechten Seite für die $x_${k + 1}$-Achse?` },
    { text: "E hat mindestens zwei verschiedene Spurpunkte.", truth: cnt >= 2, fact: cnt >= 2 ? "Es gibt mindestens zwei Achsen, die E in verschiedenen Punkten schneiden." : "Es gibt höchstens einen Schnittpunkt mit einer Achse, bzw. alle liegen im Ursprung.", hint: `Vergleiche zwei Spurpunkte von ${tx} auf verschiedenen Achsen. Sind sie verschieden?` },
    { text: "Jede Ebene hat höchstens drei Spurpunkte.", truth: true, fact: "Es gibt nur drei Koordinatenachsen, jede schneidet die Ebene in höchstens einem Punkt.", hint: `Mehr als die drei Achsen x₁, x₂, x₃ gibt es nicht. Wie viele Spurpunkte sind mit ${tx} höchstens möglich?` },
    { text: "Hat eine Ebene nur einen Spurpunkt, so ist sie parallel zu einer Koordinatenebene.", truth: false, fact: "Auch eine Ebene durch den Ursprung hat nur einen Spurpunkt und kann schräg liegen.", hint: `Kann eine Ebene mit nur einem Spurpunkt schräg liegen? Prüfe ein Gegenbeispiel zu ${tx}.` },
  ];
}
function anL3(rng: Rng): Draft | null {
  const t = rng();
  let E: Pl;
  const sgn = () => (coin(rng) ? 1 : -1);
  if (t < 0.4) E = { n: [pick(rng, [1, 2, 3]) * sgn(), pick(rng, [1, 2, 4]) * sgn(), pick(rng, [1, 3, 5]) * sgn()], d: 0 };
  else if (t < 0.7) { const k = randInt(rng, 0, 2); const n: V3 = [pick(rng, [1, 2, 3]) * sgn(), pick(rng, [1, 2, 4]) * sgn(), pick(rng, [1, 3, 5]) * sgn()]; n[k] = 0; E = { n, d: 0 }; }
  else { const k = randInt(rng, 0, 2); const n: V3 = [pick(rng, [1, 2, 3]) * sgn(), pick(rng, [1, 2, 4]) * sgn(), pick(rng, [1, 3, 5]) * sgn()]; n[k] = 0; E = { n, d: pick(rng, [2, 3, 4, 6, 8]) }; }
  const bank = anStatements(rng, E);
  const sts: Stmt[] = [];
  for (let q = 0; q < 2; q++) {
    const want = coin(rng);
    const pool = bank.filter((x) => x.truth === want && !sts.includes(x));
    const rest = bank.filter((x) => !sts.includes(x));
    sts.push(pick(rng, pool.length ? pool : rest));
  }
  const s1 = step("Wie viele Schnittpunkte hat jede Koordinatenachse mit E?", [mt(texPl(E)), axisTable(E)], E.d === 0 ? `In $${texPl(E)}$ fehlt die rechte Seite (d = 0). Was folgt für eine Achse, deren Koeffizient 0 ist?` : `In $${texPl(E)}$ steht rechts $${tn(E.d)}$. Was bleibt für eine Achse, deren Koeffizient 0 ist?`, "Achse in E einsetzen: genau eine Lösung ⇒ Spurpunkt; 0 = d ≠ 0 ⇒ kein Schnittpunkt; 0 = 0 ⇒ die Achse liegt in E.", axisWorked(E));
  s1.hintRetry = axisRetry(E);
  const steps = [s1, ...sts.map((st) => step("Ist die Aussage über E wahr oder falsch?", [mt(texPl(E)), text(st.text), fixedChoice(["wahr", "falsch"], st.truth ? 0 : 1, { [st.truth ? 1 : 0]: st.fact }, "Prüfe die Aussage an der Tabelle der Achsen.")], st.hint, st.truth ? "Die Aussage ist wahr." : "Die Aussage ist falsch.", [W("Entscheidung", st.fact, `\\text{${st.truth ? "wahr" : "falsch"}}`)]))];
  return { intro: [], steps, context: `an3-${E.d === 0 ? "O" : "d"}-${E.n.filter((x) => x === 0).length}-${sts.map((x) => x.text.slice(0, 9)).join("")}` };
}
reg("spur-anzahl-lage", anL1, anL2, anL3);

// ===========================================================================
// 3. spur-geraden-bestimmen

function lineSteps(E: Pl, plane: CoordPlane, pre: ReturnType<typeof step>[] = []): ReturnType<typeof step>[] | null {
  const meta = COORD_PLANES.find((c) => c.id === plane)!;
  const line = traceLine(E, plane);
  if (!line) return null;
  const idx = [0, 1, 2].filter((x) => x !== meta.zero);
  const have = idx.filter((x) => E.n[x] !== 0);
  const steps = [...pre];
  const given: Content[] = [mt(texPl(E))];
  if (have.length === 2) steps.push(spurMulti(E, have, `In $${texPl(E)}$ stehen die Koeffizienten ${E.n.map((x) => tn(x)).join(" | ")}. Welche Gleichung bleibt für die $x_${have[0] + 1}$-Achse?`));
  else have.forEach((i) => steps.push(spurStep(E, i, [])));
  const dirTxt = have.length === 2 ? `Verbinde die beiden Spurpunkte von $${texPl(E)}$; der Richtungsvektor ist ihre Differenz.` : `Durch den Spurpunkt von $${texPl(E)}$ verläuft die Gerade parallel zur Achse, deren Koordinate in E fehlt.`;
  const lines = [
    ...(have.length === 2
      ? [W("Richtungsvektor", "Differenz der beiden Spurpunkte.", `\\vec{u}=\\overrightarrow{S_{${have[0] + 1}}S_{${have[1] + 1}}}=${texVec(subV(unitAt(have[1], E.d / E.n[have[1]]), unitAt(have[0], E.d / E.n[have[0]])))}`)]
      : [W("Richtungsvektor", "Die fehlende Koordinate kommt in E nicht vor: Die Spurgerade verläuft parallel zu dieser Koordinatenachse.", `\\vec{u}=${texVec(line.u)}`)]),
    W("Geradengleichung", "Stützvektor: ein Spurpunkt; Richtung: wie oben.", `g\\colon\\ \\vec{x}=${texVec(line.p)}+t\\cdot ${texVec(line.u)}`),
  ];
  const sLine = step(`Gib eine Gleichung der Spurgeraden in der ${meta.name} an.`, [...given, glInput("g", line.p, line.u, { line: { of: { p: line.p, u: line.u } } })], dirTxt, `$g\\colon\\ \\vec{x}=${texVec(line.p)}+t\\cdot ${texVec(line.u)}$`, lines);
  if (have.length === 2) {
    const s1 = unitAt(have[0], E.d / E.n[have[0]]);
    const s2 = unitAt(have[1], E.d / E.n[have[1]]);
    sLine.hintRetry = `Der Richtungsvektor ist die Differenz der Spurpunkte. In ${AX[have[0]]} rechnest du $${tp(s2[have[0]])}-${tp(s1[have[0]])}$, die anderen Stellen genauso.`;
  }
  steps.push(sLine);
  return steps;
}
function sgL1(rng: Rng): Draft | null {
  const d = pick(rng, [6, 8, 9, 10, 12, 15, 18, 20, 24]);
  const dv = DIVS(d);
  const n = [0, 1, 2].map(() => pick(rng, dv)) as V3;
  if (new Set(n).size < 2) return null;
  const st = lineSteps({ n, d }, "x1x2");
  return st ? { intro: [], steps: st, context: "sg1" } : null;
}
function sgL2(rng: Rng): Draft | null {
  const d = pick(rng, [6, 8, 9, 10, 12, 15, 18, 20, 24]);
  const dv = DIVS(d);
  const n = [0, 1, 2].map(() => pick(rng, dv)) as V3;
  if (new Set(n).size < 2) return null;
  const plane = pick(rng, ["x1x3", "x2x3", "x1x3", "x2x3", "x1x2"] as CoordPlane[]);
  const st = lineSteps({ n, d }, plane);
  return st ? { intro: [], steps: st, context: `sg2-${plane}` } : null;
}
function sgL3(rng: Rng): Draft | null {
  const k = randInt(rng, 0, 2);
  const keep = [0, 1, 2].filter((x) => x !== k);
  const d = pick(rng, [4, 6, 8, 9, 10, 12, 15]);
  const cand = [1, 2, 3, 4, 5, 6].filter((x) => (2 * d) % x === 0);
  const n: V3 = [0, 0, 0];
  keep.forEach((i) => { n[i] = pick(rng, cand) * (coin(rng) ? 1 : -1); });
  const E: Pl = { n, d };
  // Ebenenwahl: 70 % eine Koordinatenebene, die die Achse x_k enthält, 30 % die dazu senkrechte
  const containing = COORD_PLANES.filter((c) => c.zero !== k);
  const other = COORD_PLANES.find((c) => c.zero === k)!;
  const plane = rng() < 0.7 ? pick(rng, containing).id : other.id;
  const a = coin(rng) ? k : pick(rng, keep);
  const has = n[a] !== 0;
  const askStep = axisAsk(E, a);
  const st = lineSteps(E, plane, [askStep]);
  void AX; void AXT; void txtPl; void shuffle; void isZeroV;
  return st ? { intro: [], steps: st, context: `sg3-${k}-${plane}-${has}` } : null;
}
reg("spur-geraden-bestimmen", sgL1, sgL2, sgL3);
