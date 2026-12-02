// Jahrgang 12/13 · Kapitel 7.1 (Datei k12-k7a): abstand-pe-parallele-ebenen, abstand-pe-ebenen-im-abstand, abstand-pe-punkt-gegebener-abstand.
// Siehe scratchpad q/DESIGN-KAP7.md (7.1).

import type { BlockDef, Content, Rng, Step } from "../types";
import {
  W, cl, fm, mx, mt, step, tn, tp, pt, eqn, ab, givenLines, fe, numStep, choiceOf, pick, shuffle, coin, randInt, retry, dotV, n2V, subV, addV, mulV, texVec, normalForm,
  texDotNum, texNormTerm, ptRule, aligned, type V3, type Pl, mergeSteps,
} from "./util-k12-k7a";
import { regIn, ptInput, texLhs, paramOf, singleFixed } from "./util-k12-k6";
import { ensure, distPointPlane, texNumerChain } from "./util-k12-k7a";
import { makePointPlane, perpTo, normalVec, perpList } from "./util-k12-k7";
import { workedFig, zoomFig, footOnPlane, planesLine, parallelPlanesSketch, rightAt, type P3 } from "./util-k12-k7-skizze";
import { twoPlanes, lineAndPlane, workedFig as workedFig6 } from "./util-k12-k6-skizze";

export const pe3Blocks: BlockDef[] = [];
const reg = regIn(pe3Blocks);
const sub = (i: number) => ["₁", "₂", "₃"][i];
/** Zahl für Fließtexte, negative Werte in Klammern */
const pn = (x: number): string => (x < 0 ? `(${x})` : `${x}`);

const eqTex = (n: readonly number[], d: number, name: string) => `${name}\\colon\\ ${texLhs(n)}=${tn(d)}`;
const normOf = (n: readonly number[]) => Math.sqrt(n2V(n));
const yesNo = (right: boolean, msgYes: string, msgNo: string, next: string, row = 0, why?: string): Content =>
  singleFixed([{ text: "ja", message: right ? undefined : msgYes }, { text: "nein", message: right ? msgNo : undefined }].map((o) => ({ ...o, next, why: why ?? o.message, short: `Richtig: ${right ? "ja" : "nein"}.` })), right ? 0 : 1, row) as Content;

// ===========================================================================
// 7. abstand-pe-parallele-ebenen

function pointStep(name: string, E: Pl, F: V3, rng: Rng, label: string, texName: string): Step | null {
  const par = paramOf(E, rng);
  const f = ptRule(name, F, { is: "onPlane", p: par.p, u: par.u, w: par.w }, { gname: `Punkt von ${label}` });
  return step(`Gib einen Punkt von ${label} an.`, [f], "Welche zwei Koordinaten wählst du frei, damit die dritte die Gleichung erfüllt?", `z. B. ${name}(${F.map(fm).join(" | ")})`, [
    W("Punkt wählen", `Zwei Koordinaten frei wählen und in die Gleichung von ${label} einsetzen.`, eqTex(E.n, E.d, texName)),
    W("Probe", "Der Punkt muss die Gleichung erfüllen.", `${texDotNum(E.n, F)}=${tn(dotV(E.n, F))}=${tn(E.d)}`),
  ]);
}
function parLv(rng: Rng, o: { norms: number[]; mult: number[]; nein: number; form?: boolean }) {
  const norm = pick(rng, o.norms);
  const s = pick(rng, [1, 2, 3, 4, 5, 6].filter((x) => norm * x <= 40));
  const pp = makePointPlane(rng, { nNorm: norm, k: [1, -1, 2, -2], maxCoord: 8 });
  const n = pp.E.n;
  const d1 = pp.E.d;
  const isParallel = rng() >= o.nein;
  const sg = coin(rng) ? 1 : -1;
  const d2 = d1 + sg * s * norm;
  let n2: V3 = n;
  let E2d = d2;
  let mult = 1;
  if (isParallel) {
    mult = pick(rng, o.mult);
    n2 = mulV(n, mult);
    E2d = d2 * mult;
  } else {
    n2 = retry(() => { const v = n.map((x, i) => (i === pick(rng, [0, 1, 2]) ? x + pick(rng, [-2, -1, 1, 2]) : x)) as V3; return v.every((x) => x === 0) || mulV(n, 1).every((x, i) => v[i] === x) ? null : v; });
  }
  const E1: Pl = { n, d: d1 };
  // Parallelität exakt: Kreuzprodukt = 0
  const cross = [n[1] * n2[2] - n[2] * n2[1], n[2] * n2[0] - n[0] * n2[2], n[0] * n2[1] - n[1] * n2[0]];
  const parallel = cross.every((x) => x === 0);
  if (parallel !== isParallel) return null;
  if (!parallel && n2.every((x) => x === 0)) return null;
  const E1s = eqTex(n, d1, "E_1");
  const E2s = eqTex(n2, E2d, "E_2");
  const s1 = step("Sind E₁ und E₂ parallel?", [yesNo(parallel, "Die Normalenvektoren sind Vielfache voneinander: Die Ebenen sind parallel.", "Die Normalenvektoren sind keine Vielfachen voneinander: Die Ebenen sind nicht parallel.", "Vergleiche die Koeffizienten vor x₁, x₂, x₃.", 0, "Parallele Ebenen haben Normalenvektoren, die Vielfache voneinander sind.")], `Vergleiche n₁(${n.join("|")}) mit n₂(${n2.join("|")}): Gibt es einen Faktor für alle drei Komponenten?`, parallel ? "ja" : "nein", [
    W("Normalenvektoren", "Die Koeffizienten vor x₁, x₂, x₃ bilden die Normalenvektoren.", `\\vec{n}_1=${texVec(n)},\\quad \\vec{n}_2=${texVec(n2)}`),
    W("Vergleich", parallel ? (mult === 1 ? "Gleiche Koeffizienten: Die Normalenvektoren sind gleich." : `Der zweite Normalenvektor ist das ${fm(mult)}-fache des ersten.`) : "Kein Faktor passt zu allen drei Komponenten.", parallel ? `\\vec{n}_2=${mult === 1 ? "" : mult === -1 ? "-" : tp(mult) + "\\cdot "}\\vec{n}_1` : "\\vec{n}_2\\neq r\\cdot\\vec{n}_1"),
  ]);
  const steps: Step[] = [s1];
  const nrm = normOf(n);
  if (parallel) {
    const s2 = pointStep("P", E1, pp.F, rng, "E₁", "E_1");
    if (!s2) return null;
    s2.showIf = { step: 0, equals: [0] };
    steps.push(s2);
  }
  // Abstand: Lösungsweg
  const dd = Math.abs(d1 - d2) / nrm;
  if (parallel) { const chk = distPointPlane(pp.F, { n: n2, d: E2d }); ensure(Math.abs(Math.abs(chk.num) / Math.sqrt(chk.n2) - dd) < 1e-9, "parallele Ebenen"); }
  const rowsW = parallel
    ? [
        ...(mult !== 1 ? [W("Zweite Gleichung kürzen", `Beide Seiten durch ${fm(mult)} teilen: Die Koeffizienten stimmen dann mit E₁ überein.`, eqTex(n, d2, "E_2"))] : []),
        W("Abstandsformel", "Der Abstand paralleler Ebenen ist der Abstand eines Punktes P von E₁ zur anderen Ebene.", `d=\\frac{\\left|\\vec{n}\\cdot\\vec{p}-d_0\\right|}{\\left|\\vec{n}\\right|}=\\frac{\\left|${tn(d1)}-${tp(d2)}\\right|}{\\left|\\vec{n}\\right|}`),
        W("Ausrechnen", "Zähler und Nenner ausrechnen.", `d=\\frac{\\left|${tn(d1)}-${tp(d2)}\\right|}{${tn(nrm)}}=\\frac{${tn(Math.abs(d1 - d2))}}{${tn(nrm)}}=${tn(dd)}\\text{ LE}`),
      ]
    : [
        W("Lage", "Die Normalenvektoren sind keine Vielfachen: Die Ebenen schneiden sich in einer Geraden.", "E_1\\cap E_2\\neq\\varnothing"),
        W("Abstand", "Schneidende Ebenen haben den Abstand 0.", "d\\left(E_1;E_2\\right)=0"),
      ];
  const dMis = parallel
    ? [
        fe(Math.abs(d1 - d2), "Das ist der Zähler. Teile noch durch |n|.", "Teile durch den Betrag des Normalenvektors.", rowsW.length - 1,
          "Der Zähler |d₁ − d₂| ist noch kein Abstand: Es fehlt die Division durch |n|.", `Richtig: d = ${fm(dd)} LE.`, "Division durch |n|", "d = |d₁ − d₂| : |n|."),
        ...(mult !== 1 ? [fe(cl(Math.abs(d1 - E2d) / nrm), "Die zweite Gleichung hat einen Faktor: Zuerst auf gleiche Koeffizienten bringen.", "Teile die zweite Gleichung durch den Faktor.", 0,
          "Die Gleichungen müssen denselben Normalenvektor haben: erst die zweite Gleichung durch den Faktor teilen.", `Richtig: d = ${fm(dd)} LE.`, "Faktor in E₂", "E₂ zuerst auf |n| bringen.")] : []),
      ]
    : [fe(cl(Math.abs(d1 - E2d) / nrm), "Die Ebenen sind nicht parallel: Sie schneiden sich, der Abstand ist 0.", "Wie groß ist der Abstand von Ebenen, die sich schneiden?", 0,
      "Schneidende Ebenen haben gemeinsame Punkte; ihr Abstand ist 0.", "Richtig: d = 0 LE.", "schneidende Ebenen", "Schneidende Ebenen: d = 0.")];
  // Kontrolle im Bild (nur Lösungsweg – das Bild zeigt, ob die Ebenen parallel sind)
  if (parallel) {
    const F2 = footOnPlane(pp.F, n, d2);
    const nn = Math.sqrt(n2V(n));
    const nh = n.map((x) => x / nn);
    // Blick fast entlang der Ebenen (φ = 12° gegen sie geneigt) in Richtung a (in der Ebene): Beide Stücke erscheinen als
    // schmale Streifen; Streifenbreite 2·hs·sin(φ) < Abstand im Bild d·cos(φ), dazwischen bleibt ein deutlicher Spalt
    const hs = Math.max(1.5, Math.min(3.5, Math.round(dd * 1.2 * 2) / 2));
    const phi = (12 * Math.PI) / 180;
    const unit = (v: readonly number[]) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return v.map((x) => x / l); };
    // zwei Richtungen in der Ebene: waagerecht und Falllinie (bei fast waagerechter Ebene x₁ und x₂)
    const flat = Math.abs(nh[2]) > 0.95;
    const hor = flat ? [1, 0, 0] : unit([-nh[1], nh[0], 0]);
    const steep = flat ? [0, 1, 0] : unit([-nh[0] * nh[2], -nh[1] * nh[2], 1 - nh[2] * nh[2]]);
    // Richtung a in der Ebene so wählen, dass der Blick von schräg oben kommt (Höhenwinkel nahe 25°)
    let best: { a: number[]; V: number[] } | null = null, bScore = Infinity;
    for (let th = 0; th < 360; th += 5) {
      const t = (th * Math.PI) / 180;
      const a = hor.map((x, i) => x * Math.cos(t) + steep[i] * Math.sin(t));
      for (const sn of [1, -1]) {
        const V = a.map((x, i) => x * Math.cos(phi) + sn * nh[i] * Math.sin(phi));
        if (V[2] < Math.sin((12 * Math.PI) / 180)) continue;
        const el = (Math.asin(Math.min(1, V[2])) * 180) / Math.PI;
        const sc = Math.abs(el - 25);
        if (sc < bScore) { bScore = sc; best = { a, V }; }
      }
    }
    if (best) {
      const { a, V } = best;
      const bdir = unit([nh[1] * a[2] - nh[2] * a[1], nh[2] * a[0] - nh[0] * a[2], nh[0] * a[1] - nh[1] * a[0]]);
      const view = { az: Math.round((Math.atan2(V[0], -V[1]) * 180) / Math.PI), el: Math.round((Math.asin(V[2]) * 180) / Math.PI) };
      // P und F₂ an die einander zugewandten Ränder der Streifen legen (Lage im Bild ausrechnen): Das Lot quert nur den Spalt
      const R = [Math.cos((view.az * Math.PI) / 180), Math.sin((view.az * Math.PI) / 180), 0];
      const e = (view.el * Math.PI) / 180, az = (view.az * Math.PI) / 180;
      const U = [-Math.sin(e) * Math.sin(az), Math.sin(e) * Math.cos(az), Math.cos(e)];
      const scr = (v: readonly number[]) => [dotV(R as V3, v as V3), dotV(U as V3, v as V3)];
      const lot2 = scr(subV(F2, pp.F)), a2 = scr(a);
      // Vorzeichen: Verschiebung des Stücks E₁ entlang a, sodass P zum Rand in Richtung E₂ rückt
      const toward = Math.sign(lot2[0] * a2[0] + lot2[1] * a2[1]) || 1;
      const k = 0.8 * hs;
      const c1 = addV(pp.F, mulV(a as V3, -toward * k)), c2 = addV(F2, mulV(a as V3, toward * k));
      // quer dazu etwas versetzt: Die Namen in der Mitte der Stücke stehen nicht am Lot
      const sq = (c: readonly number[], label: string, color: "accent" | "coral") => {
        const q = (x: number, y: number) => c.map((v, i) => Math.round((v + 0.45 * hs * bdir[i] + x * hs * a[i] + y * hs * bdir[i]) * 1000) / 1000) as P3;
        return { points: [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], label, color };
      };
      rowsW.push(...workedFig("Kontrolle im Bild", "Die beiden Ebenen sind parallel; das Lot vom Punkt P auf E₂ ist ihr Abstand d. Das Bild lässt sich drehen.", zoomFig({
        planes: [sq(c1, "E₁", "accent"), sq(c2, "E₂", "coral")],
        points: [{ at: pp.F, label: "P" }],
        segments: [{ from: pp.F, to: F2.map((x) => Math.round(x * 1000) / 1000) as P3, dashed: true, color: "g3", label: "d" }],
        // kleines Winkelzeichen direkt am Fußpunkt (nicht größer als ein Viertel des Lots)
        rights: [{ ...rightAt(F2, pp.F, bdir), r: Math.round(Math.min(0.45, 0.22 * dd) * 100) / 100 }],
      }, view)));
    }
  } else {
    const L = planesLine(E1, { n: n2, d: E2d });
    const sc = L ? twoPlanes(E1, { n: n2, d: E2d }, { line: { ...L, label: "s" } }) : null;
    rowsW.push(...workedFig6("Kontrolle im Bild", "Die Ebenen schneiden sich in der Geraden s; das Bild lässt sich drehen.", sc));
  }
  const s3 = numStep({
    instr: "Wie groß ist der Abstand der beiden Ebenen?", lead: "d\\left(E_1;E_2\\right)=", unit: "LE", answer: parallel ? dd : 0, mistakes: dMis,
    hint: parallel ? (mult === 1 ? `Wie weit liegen ${fm(d1)} und ${fm(d2)} auseinander, bevor du durch |n| teilst?` : `Teile E₂ zuerst durch ${fm(mult)}. Wie weit liegen dann die rechten Seiten auseinander?`) : `Vergleiche n₁(${n.join("|")}) und n₂(${n2.join("|")}): Sind sie Vielfache?`,
    expl: parallel ? "Setze einen Punkt von E₁ in die Abstandsformel für E₂ ein." : "Ebenen, die nicht parallel sind, schneiden sich.",
    worked: rowsW,
  });
  s3.hintRetry = parallel
    ? mult === 1
      ? `Die rechten Seiten sind ${fm(d1)} und ${fm(d2)}. Welches Vorzeichen hat ihre Differenz?`
      : `E₂ hat den Faktor ${fm(mult)} vor allen Koeffizienten. Nach dem Kürzen steht rechts ${fm(d2)}; welche Differenz zur rechten Seite von E₁ bleibt?`
    : `Die Normalenvektoren sind keine Vielfachen: Die Ebenen schneiden sich. Was folgt daraus für den Abstand?`;
  steps.push(s3);
  return { intro: [givenLines([E1s, E2s])], steps, context: `parallele-${parallel ? "ja" : "nein"}-${mult}` };
}
function parLv1(rng: Rng) { return parLv(rng, { norms: [7, 3], mult: [1], nein: 0.4 }); }
function parLv2(rng: Rng) { return parLv(rng, { norms: [3, 7, 9], mult: [2, -2, 3, -3], nein: 0.2 }); }
function parLv3(rng: Rng) {
  // Gerade und Ebene
  const norm = pick(rng, [3, 7, 9]);
  const mode = rng();
  const pp = makePointPlane(rng, { nNorm: norm, k: [-3, -2, -1, 1, 2, 3], maxCoord: 9, zeroOk: true });
  const n = pp.E.n;
  const kind: "parallel" | "schneidet" | "inside" = mode < 0.4 ? "schneidet" : mode < 0.9 ? "parallel" : "inside";
  let u: V3;
  let P: V3;
  let k = pp.k;
  if (kind === "schneidet") {
    u = retry(() => { const v = [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)] as V3; return v.every((x) => x === 0) || dotV(v, n) === 0 ? null : v; });
    P = pp.R;
  } else {
    const w = perpTo(n, rng, { maxComp: 3 });
    if (!w) return null;
    u = w;
    k = kind === "inside" ? 0 : pp.k;
    P = kind === "inside" ? pp.F : pp.R;
  }
  if (P.some((x) => Math.abs(x) > 9)) return null;
  const un = dotV(u, n);
  const nrm = normOf(n);
  const num = dotV(n, P) - pp.E.d;
  const E = pp.E;
  const s1 = numStep({
    instr: "Berechne das Skalarprodukt von Richtungsvektor und Normalenvektor.", lead: "\\vec{u}\\cdot\\vec{n}=", answer: un, width: 3,
    mistakes: [fe(dotV(u, n) + (n[0] + n[1] + n[2]), "Hier wurde nicht komponentenweise multipliziert.", "Multipliziere die Komponenten paarweise und addiere.", 0,
      "Beim Skalarprodukt werden gleiche Komponenten multipliziert, nicht die Summen addiert.", `Richtig: u·n = ${un}.`, "nicht komponentenweise", "Skalarprodukt: Komponente mal Komponente, dann addieren.")].filter((m) => m.value !== un),
    hint: `Bilde aus den Komponenten von u(${u.join("|")}) und n(${n.join("|")}) paarweise Produkte. Was ergibt ihre Summe?`,
    expl: "Komponentenweise multiplizieren und addieren.",
    worked: [
      W("Richtung und Normale", "Richtungsvektor von g und Normalenvektor von E.", `\\vec{u}=${texVec(u)},\\quad \\vec{n}=${texVec(n)}`),
      W("Skalarprodukt", "Komponentenweise multiplizieren und addieren.", `\\vec{u}\\cdot\\vec{n}=${texDotNum(u, n)}=${tn(un)}`),
    ],
  });
  s1.hintRetry = `Multipliziere u(${u.join("|")}) und n(${n.join("|")}) komponentenweise: ${u.map((x, i) => `${pn(x)}·${pn(n[i])}`).join(" + ")}. Addiere die drei Produkte.`;
  const opts = [pick(rng, ["g ist parallel zu E und liegt außerhalb", "g verläuft parallel zu E, aber nicht in E"]), pick(rng, ["g schneidet E in genau einem Punkt", "g trifft die Ebene E in einem Punkt"]), pick(rng, ["g liegt vollständig in der Ebene E", "g liegt ganz in E"])];
  const right = kind === "parallel" ? opts[0] : kind === "schneidet" ? opts[1] : opts[2];
  const msg = (x: string): string => {
    if (x === opts[1]) return `u · n = ${tn(un)}: ${un === 0 ? "Die Richtung von g liegt in E, g läuft also nicht durch E hindurch." : "Der Richtungsvektor zeigt nicht entlang E."}`;
    if (x === opts[0]) return un === 0 ? (num === 0 ? "Der Stützpunkt von g erfüllt die Gleichung von E: g liegt in E." : "") : `u · n = ${tn(un)} ist nicht 0: g läuft nicht parallel zu E.`;
    return num === 0 ? "" : "Der Stützpunkt von g erfüllt die Gleichung von E nicht: g liegt nicht in E.";
  };
  const wrongs = opts.filter((x) => x !== right).map((x) => ({ text: x, message: msg(x) || "Das passt nicht zu den Rechnungen.", why: "Entscheidend sind u · n und ob der Stützpunkt in E liegt.", next: "u · n = 0 heißt parallel (oder in E); sonst schneidet g die Ebene.", short: `Richtig: ${right}.` }));
  const s2 = step("Wie verläuft g im Verhältnis zu E?", [choiceOf(rng, right, wrongs, 0)], `Vergleiche den Richtungsvektor u(${u.join("|")}) von g mit dem Normalenvektor n(${n.join("|")}) von E. Was sagt u · n über die Lage?`, right, [
    W("Parallel oder schneidend", un === 0 ? "u · n = 0: Die Richtung von g liegt in der Ebene." : "u · n ≠ 0: g läuft quer zu E.", un === 0 ? `\\vec{u}\\cdot\\vec{n}=0` : `\\vec{u}\\cdot\\vec{n}\\neq 0`),
    kind === "schneidet"
      ? W("Gemeinsamer Punkt", "Wegen u · n ≠ 0 läuft g quer zu E und trifft die Ebene in genau einem Punkt.", "g\\cap E\\neq\\varnothing")
      : W("Stützpunkt prüfen", kind === "parallel" ? "Der Stützpunkt erfüllt die Gleichung nicht: g liegt nicht in E." : "Der Stützpunkt erfüllt die Gleichung: g liegt in E.", `${texDotNum(n, P)}${E.d < 0 ? `-\\left(${tn(E.d)}\\right)` : `-${tn(E.d)}`}=${tn(num)}`),
    ...workedFig6("Kontrolle im Bild", kind === "schneidet" ? "g durchstößt E im Punkt S; das Bild lässt sich drehen." : kind === "parallel" ? "g verläuft parallel zu E, ohne sie zu treffen; das Bild lässt sich drehen." : "g liegt in E; das Bild lässt sich drehen.", lineAndPlane({ p: P, u }, E, { hit: "S" })),
  ]);
  const dd = kind === "parallel" ? Math.abs(num) / nrm : 0;
  ensure(Math.abs(distPointPlane(P, E).num - num) < 1e-9 && (kind !== "parallel" || un === 0) && (kind !== "inside" || (un === 0 && num === 0)) && (kind !== "schneidet" || un !== 0), "gerade-ebene");
  const mis: ReturnType<typeof fe>[] = [];
  if (kind === "parallel") {
    mis.push(fe(Math.abs(num), "Das ist der Zähler. Teile noch durch |n|.", "Teile durch den Betrag des Normalenvektors.", 1,
      "Der Zähler |n·P − d₀| ist noch kein Abstand: Es fehlt die Division durch |n|.", `Richtig: d = ${fm(dd)} LE.`, "Division durch |n|", "d = |Zähler| : |n|."), fe(0, "Parallel heißt nicht, dass g in E liegt: Der Abstand ist der Abstand eines Punktes von g.", "Setze den Stützpunkt in die Abstandsformel ein.", 1,
      "Parallel zu E heißt nicht in E: Der Stützpunkt hat einen positiven Abstand.", `Richtig: d = ${fm(dd)} LE.`, "parallel ≠ in E", "In der Ebene liegen: Zähler = 0."));
  } else if (kind === "schneidet") {
    mis.push(fe(cl(Math.abs(num) / nrm), "g schneidet E: Es gibt einen gemeinsamen Punkt, der Abstand ist 0.", "Wie groß ist der Abstand, wenn die Gerade E trifft?", 0,
      "Wenn g die Ebene trifft, gibt es einen gemeinsamen Punkt: Der Abstand ist 0.", "Richtig: d = 0 LE.", "schneidende Gerade", "Gemeinsamer Punkt ⇒ d = 0."));
  } else {
    mis.push(fe(1, "g liegt in E: Alle Punkte haben den Abstand 0.", "Wie groß ist der Abstand von Punkten, die in E liegen?", 0,
      "Alle Punkte von g liegen in E: Der Abstand ist 0.", "Richtig: d = 0 LE.", "Gerade in E", "Punkte in E haben Abstand 0."));
  }
  const s3 = numStep({
    instr: "Wie groß ist der Abstand von g zu E?", lead: "d\\left(g;E\\right)=", unit: "LE", answer: dd, mistakes: mis,
    hint: kind === "parallel" ? `Alle Punkte von g haben denselben Abstand: Welchen Abstand hat der Stützpunkt (${P.join("|")}) von E?` : `In E steht rechts ${fm(E.d)}: Gibt es einen Punkt von g, der die Gleichung erfüllt?`,
    expl: kind === "parallel" ? "Bei Parallelität haben alle Punkte von g denselben Abstand: Wähle den Stützpunkt." : "Gibt es einen Punkt, den g und E gemeinsam haben?",
    worked: kind === "parallel"
      ? [W("Abstandsformel", "Alle Punkte von g haben denselben Abstand von E: Wähle den Stützpunkt.", texNumerChain(n, P, E.d)), W("Ausrechnen", "Zähler und Nenner.", `d\\left(g;E\\right)=\\frac{${tn(Math.abs(num))}}{${tn(nrm)}}=${tn(dd)}\\text{ LE}`)]
      : [W("Gemeinsame Punkte", kind === "schneidet" ? "g und E haben einen gemeinsamen Punkt." : "Alle Punkte von g liegen in E.", kind === "schneidet" ? "g\\cap E\\neq\\varnothing" : "g\\subset E"), W("Abstand", "Haben Gerade und Ebene einen gemeinsamen Punkt, ist der Abstand 0.", "d\\left(g;E\\right)=0\\text{ LE}")],
  });
  s3.hintRetry = kind === "parallel"
    ? `Setze den Stützpunkt (${P.join("|")}) in n(${n.join("|")}) · x ein und ziehe d₀ = ${E.d} ab. Teile dann den Betrag durch |n|.`
    : kind === "schneidet"
      ? `u · n ist nicht 0, also läuft g quer zu E und trifft sie in einem Punkt. Was folgt daraus für den Abstand?`
      : `u · n ist 0 und der Stützpunkt erfüllt die Gleichung von E. Wo liegt g also?`;
  void k; void ptInput; void shuffle;
  return { intro: [givenLines([eqn(E), `g\\colon\\ \\vec{x}=${texVec(P)}+t\\cdot ${texVec(u)}`])], steps: [s1, s2, s3], context: `parallele3-${kind}` };
}
reg("abstand-pe-parallele-ebenen", parLv1, parLv2, parLv3);

// ===========================================================================
// 8. abstand-pe-ebenen-im-abstand

function imAbst(rng: Rng, o: { norms: number[]; ds: number[]; form?: number; one?: boolean; minimal?: boolean }) {
  const norm = pick(rng, o.norms);
  const d = pick(rng, o.ds);
  const n0 = normalVec(rng, norm);
  const n = n0;
  const d0 = randInt(rng, -20, 20);
  const D = d * norm;
  const dUp = d0 + D, dDown = d0 - D;
  const useNormalForm = rng() < (o.form ?? 0);
  let giv: string;
  let d0w = d0;
  let pNF: V3 | null = null;
  if (useNormalForm) {
    const p = retry(() => { const v = [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)] as V3; return v; });
    pNF = p;
    d0w = dotV(n, p);
    giv = normalForm(p, n);
  } else giv = eqTex(n, d0, "E");
  const upD = d0w + D, downD = d0w - D;
  void dUp; void dDown;
  const nS = step("Berechne die Länge des Normalenvektors.", [mx().t("\\left|\\vec{n}\\right|=").num(norm, [fe(Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]), "Die Komponenten werden quadriert, bevor man addiert.", "Quadrieren, addieren, Wurzel.", 0,
    "Der Betrag ist die Wurzel aus der Summe der Quadrate, nicht die Summe der Beträge.", `Richtig: |n| = ${norm}.`, "Summe der Beträge", "|n| = √(n₁²+n₂²+n₃²)."), fe(n2V(n), "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme.", 0,
    "Die Quadratsumme ist |n|²; erst die Wurzel liefert |n|.", `Richtig: |n| = ${norm}.`, "Wurzel vergessen", "|n| = √(n₁²+n₂²+n₃²).")], { width: 3 }).done()], `Welche Quadrate gehören zu den Komponenten von n(${n.join("|")})?`, String(norm), [
    W("Betrag", "Wurzel aus der Summe der Komponentenquadrate.", `\\left|\\vec{n}\\right|=${texNormTerm(n)}`),
    W("Merke", "Jeder Punkt einer parallelen Ebene im Abstand d hat n · x − d₀ = ±d · |n|.", "\\vec{n}\\cdot\\vec{x}-d_0=\\pm d\\cdot\\left|\\vec{n}\\right|"),
  ]);
  nS.hintRetry = `Quadriere die Komponenten von n(${n.join("|")}): ${n.map((x) => `${pn(x)}²`).join(" + ")}. Ziehe aus der Summe die Wurzel.`;
  const rhs = (_v: number, nm: string) => `${nm}\\colon\\ ${texLhs(n)}=`;
  const fieldStep = (instr: string, nm: string, ans: number, wrongA: number[], hint: string, upSide: boolean, legacy: string) => {
    const s = numStep({
    instr, lead: rhs(ans, nm), answer: ans, width: 3,
    mistakes: [fe(d0w + (upSide ? d : -d), "Der Zähler ist der Abstand mal |n|: Es fehlt noch der Faktor |n|.", "Rechne d · |n|, nicht nur d.", 1,
      "Die rechte Seite der neuen Ebene ist d₀ ± d·|n|, nicht d₀ ± d.", `Richtig: ${nm} = ${ans}.`, "Faktor |n| fehlt", "d₀′ = d₀ ± d·|n|."), fe(upSide ? downD : upD, "Das ist die Ebene auf der anderen Seite von E.", "In welche Richtung zeigt der Normalenvektor?", 1,
      "Die gesuchte Ebene liegt auf der anderen Seite von E: Das Vorzeichen ist umgekehrt.", `Richtig: ${nm} = ${ans}.`, "falsche Seite", "Vorzeichen folgt aus der Seite."), ...wrongA.map((w) => fe(w, "Das passt nicht: Rechne d₀ ± d · |n|.", "Verschiebe um d · |n| in der Richtung von n.", 1,
      "d₀′ = d₀ ± d·|n| mit dem Vorzeichen der gewählten Seite.", `Richtig: ${nm} = ${ans}.`, "falsche Verschiebung", "d₀′ = d₀ ± d·|n|."))],
    hint,
    expl: legacy,
    worked: [
      ...(pNF ? [W("Koordinatenform", "Aus der Normalengleichung folgt d₀ = n · p.", `d_0=\\vec{n}\\cdot\\vec{p}=${texDotNum(n, pNF)}=${tn(d0w)}`)] : []),
      W("Bedingung", `Für Punkte der gesuchten Ebene gilt n · x − d₀ = ${upSide ? "+" : "−"}d · |n|.`, `\\vec{n}\\cdot\\vec{x}-${tp(d0w)}=${upSide ? "" : "-"}${tn(d)}\\cdot ${tn(norm)}=${upSide ? "" : "-"}${tn(D)}`),
      W("Rechte Seite", `d₀′ = d₀ ${upSide ? "+" : "−"} d · |n|.`, `d_0'=${tn(d0w)}${upSide ? "+" : "-"}${tn(D)}=${tn(ans)}`),
      W("Probe", "Ein Punkt der neuen Ebene hat von E den Abstand d.", `\\frac{\\left|${tn(ans)}-${tp(d0w)}\\right|}{${tn(norm)}}=${tn(d)}`),
    ],
  });
    s.hintRetry = `Auf der Seite, in die n zeigt, wird d₀ größer, auf der anderen kleiner. Welches Vorzeichen gehört zur Seite der gesuchten Ebene?`;
    return s;
  };
  const steps: Step[] = [nS];
  if (o.one) {
    const up = coin(rng);
    const sS = step("Auf welcher Seite von E liegt die gesuchte Ebene? Dort ist n · x − d₀ …", [singleFixed([{ text: "positiv", message: !up ? "Die gesuchte Ebene liegt auf der anderen Seite: Dort ist der Wert negativ." : undefined }, { text: "negativ", message: up ? "Die gesuchte Ebene liegt auf der Seite, in die n zeigt: Dort ist der Wert positiv." : undefined }].map((x) => ({ ...x, why: "Auf der Seite, in die n zeigt, wachsen die Werte n · x − d₀.", next: "Positiv: Seite des Normalenvektors.", short: `Richtig: ${up ? "positiv" : "negativ"}.` })), up ? 0 : 1, 0) as Content], "Auf der Seite, in die n zeigt, ist n · x − d₀ positiv.", up ? "positiv" : "negativ", [
      W("Seiten der Ebene", "Der Normalenvektor zeigt von E weg in die Richtung wachsender Werte.", "\\vec{n}\\cdot\\vec{x}-d_0>0\\ \\text{ auf der Seite von }\\vec{n}"),
      W("Hier gesucht", up ? "Die Ebene liegt auf der Seite, in die n zeigt." : "Die Ebene liegt auf der anderen Seite.", up ? "\\vec{n}\\cdot\\vec{x}-d_0>0" : "\\vec{n}\\cdot\\vec{x}-d_0<0"),
    ]);
    void sS;
    steps.push(fieldStep("Bestimme die rechte Seite der Ebene E′ mit gleichem Normalenvektor.", "E'", up ? upD : downD, [], `Die neue Ebene liegt ${d} LE neben E. Um wie viel mal |n| verschiebt sich die rechte Seite?`, up, "d₀′ = d₀ ± d · |n|; das Vorzeichen folgt aus der Seite."));
    return { intro: [givenLines([giv]), { t: "text", parts: [`Gesucht ist die zu E parallele Ebene E′ mit demselben Normalenvektor im Abstand ${d} LE von E, und zwar auf der Seite, ${up ? "in die der Normalenvektor zeigt" : "auf die der Normalenvektor nicht zeigt"}.`] } as Content, parallelPlanesSketch([{ side: up ? 1 : -1, label: "E′" }], `${d} LE`)], steps, context: `ebenen-im-abstand3-${up ? "pos" : "neg"}` };
  }
  const tipFor = (side: "up" | "down") => side === "up"
    ? `E₁ liegt auf der Seite, in die n zeigt: Wird d₀ um ${d}·|n| größer oder kleiner?`
    : `E₂ liegt auf der anderen Seite: Wird d₀ um ${d}·|n| größer oder kleiner?`;
  const oldTip = (side: "up" | "down") => o.minimal
    ? "d₀′ = d₀ ± d · |n|: Welches Vorzeichen gehört zu welcher Seite?"
    : side === "up" ? "Jeder Punkt von E₁ hat n · x − d₀ = +d · |n|." : "Jeder Punkt von E₂ hat n · x − d₀ = −d · |n|.";
  const sE1 = fieldStep("", "E_1", upD, [], tipFor("up"), true, oldTip("up"));
  const sE2 = fieldStep("", "E_2", downD, [], tipFor("down"), false, oldTip("down"));
  // E₁ und E₂ werden unabhängig voneinander aus n, d₀ und |n| berechnet: ein Schritt
  const both = mergeSteps("Bestimme die beiden Ebenen mit gleichem Normalenvektor im Abstand " + d + " LE: E₁ auf der Seite, in die der Normalenvektor zeigt, und E₂ auf der anderen Seite.", [sE1, sE2], { hint: `Die beiden Ebenen liegen je ${d} LE von E entfernt. In welche Richtung verschiebt sich d₀ jeweils?`, expl: `${upD} und ${downD}` });
  both.hintRetry = `Auf der Seite von n wird d₀ größer, auf der anderen kleiner. Um wie viel mal |n| verschiebt sich die rechte Seite jeweils?`;
  steps.push(both);
  return { intro: [givenLines([giv]), { t: "text", parts: [`Gesucht sind die beiden zu E parallelen Ebenen im Abstand ${d} LE mit demselben Normalenvektor.`] } as Content, parallelPlanesSketch([{ side: 1, label: "E₁" }, { side: -1, label: "E₂" }], `${d} LE`)], steps, context: `ebenen-im-abstand-${norm}-${useNormalForm ? "nf" : "kf"}` };
}
function imLv1(rng: Rng) { return imAbst(rng, { norms: [3, 3, 5], ds: [1, 2, 3] }); }
function imLv2(rng: Rng) { return imAbst(rng, { norms: [7, 5, 9], ds: [1, 2, 3], form: 0.3, minimal: true }); }
function imLv3(rng: Rng) { return imAbst(rng, { norms: [9, 11, 7], ds: [2, 3, 4, 6], one: true, form: 0.3, minimal: true }); }
reg("abstand-pe-ebenen-im-abstand", imLv1, imLv2, imLv3);

void perpList; void subV; void addV; void aligned; void ab; void pt; void sub; void mt; void texVec;
