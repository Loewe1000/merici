// Jahrgang 12/13 · Kapitel 5.1 (Teil, Datei k12-k5a): raum-lage-punkte, raum-mittelpunkt, raum-abstand, raum-spiegeln, raum-eckpunkte.
// Alle Zahlen exakt (ganz bzw. halbzahlig); Einheiten in jeder Lösungswegzeile bei Sachaufgaben; Tipps nennen kein Ergebnis.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.1.

import type { BlockDef, Content, Coord3Content, Coord3Plane, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  W, ptLines, addV, blk, box3, byLevel, coin, diffTex, fm, midV, mt, multiFixed, spaceOk, spaceDistinct, mulV, 
  pick, ptText, randInt, randPt, randV, retry, shuffle, singleFixed, space, step, subV, sumTex, texAB, texCol, texPt, texVec, tn, tp, vecInput, ptInput, type V3, type Wrong,
} from "./util-k12-k5";
import { Wfig, cleanTidy, sketch, spaceClean } from "./util-k12-k5s";

export const raumBlocks1: BlockDef[] = [];
const SUB = ["₁", "₂", "₃"];
const AX = ["x₁", "x₂", "x₃"];
const gen = (g: (rng: Rng) => Draft | null) => (_l: number, rng: Rng) => retry(() => g(rng));
const reg = (id: string, g1: (r: Rng) => Draft | null, g2: (r: Rng) => Draft | null, g3: (r: Rng) => Draft | null) => raumBlocks1.push(blk(id, byLevel(gen(g1), gen(g2), gen(g3))));

// ===========================================================================
// 1. raum-lage-punkte

const OPT7 = ["x₁-Achse", "x₂-Achse", "x₃-Achse", "x₁x₂-Ebene", "x₁x₃-Ebene", "x₂x₃-Ebene", "keine davon"];
const PLANE_K = [2, 1, 0]; // Option 3 + j ⇒ Ebene x_k = 0 mit k = PLANE_K[j]
const zerosOf = (P: readonly number[]) => [0, 1, 2].filter((k) => P[k] === 0);

function lageSet(P: readonly number[]): number[] {
  const z = zerosOf(P);
  const out: number[] = [];
  for (let k = 0; k < 3; k++) if (z.includes((k + 1) % 3) && z.includes((k + 2) % 3)) out.push(k);
  PLANE_K.forEach((k, j) => { if (z.includes(k)) out.push(3 + j); });
  if (!out.length) out.push(6);
  return out;
}
function lageOptions(P: readonly number[], right: number[]) {
  const z = zerosOf(P);
  return OPT7.map((text, i) => {
    const isRight = right.includes(i);
    if (i < 3) {
      const other = [0, 1, 2].filter((k) => k !== i && P[k] !== 0)[0];
      return isRight
        ? { text, message: "Prüfe auch die Achsen: Wann liegt ein Punkt auf einer Achse?", next: "Auf einer Achse sind zwei der drei Koordinaten 0." }
        : { text, message: `Auf der ${AX[i]}-Achse müssen die beiden anderen Koordinaten 0 sein – ${AX[other]} ist nicht 0.`, next: "Welche Koordinaten sind 0? Nur dazu passt eine Achse." };
    }
    if (i < 6) {
      const k = PLANE_K[i - 3];
      return isRight
        ? { text, message: "Prüfe jede Koordinatenebene: Eine Koordinate muss dort 0 sein.", next: "Eine Achse liegt in zwei Koordinatenebenen." }
        : { text, message: `In der ${text} ist ${AX[k]} = 0 – hier ist ${AX[k]} nicht 0.`, next: `Schau auf die Koordinate, die in der ${text} fehlt.` };
    }
    return isRight
      ? { text, message: "Mindestens eine Koordinate ist nicht 0 – und keine Koordinate ist 0." }
      : { text, message: z.length ? "Mindestens eine Koordinate ist 0." : "", next: "Zähle die Nullen." };
  }).map((o) => (o.message ? o : { text: o.text }));
}

function lageStepCount(P: V3, name = "P") {
  const nz = zerosOf(P).length;
  const opts = ["keine", "eine", "zwei", "drei"].map((t, i) => ({ text: t, message: i !== nz ? "Zähle die Nullen unter den Koordinaten noch einmal." : undefined }));
  return step(
    "Wie viele Koordinaten des Punktes sind 0?",
    [singleFixed(opts, nz)],
    `Nimm die Koordinaten von ${name}: ${P.map(fm).join(", ")}. Markiere darin jede 0.`,
    `${["Keine", "Eine", "Zwei", "Drei"][nz]} Koordinate${nz === 1 ? " ist" : "n sind"} 0.`,
    [W("Koordinaten ansehen", `Die Koordinaten von ${name} sind ${P.map(fm).join(", ")}.`, texPt(name, P)), W("Nullen zählen", `${["Keine", "Genau eine", "Zwei", "Alle drei"][nz]} Koordinate${nz === 1 ? " ist" : "n sind"} gleich 0.`)],
  );
}
function lageStepWhere(P: V3, name = "P", instr = "Wo liegt der Punkt? Wähle alle Möglichkeiten.") {
  const right = lageSet(P);
  const z = zerosOf(P);
  const lines = [];
  if (z.length) lines.push(W("Koordinatenebenen", z.map((k) => `${AX[k]} = 0 ⇒ ${name} liegt in der ${OPT7[3 + PLANE_K.indexOf(k)]}.`).join(" "), texPt(name, P)));
  if (z.length >= 2) lines.push(W("Achse", `${z.map((k) => AX[k]).join(" und ")} sind 0 ⇒ ${name} liegt auf der ${AX[[0, 1, 2].find((k) => !z.includes(k)) ?? 0]}-Achse und damit auch in zwei Koordinatenebenen.`));
  if (!z.length) lines.push(W("Keine Null", `Keine Koordinate ist 0 ⇒ ${name} liegt weder auf einer Achse noch in einer Koordinatenebene.`, texPt(name, P)));
  return step(instr, [multiFixed(lageOptions(P, right), right)], `Prüfe an ${name}(${P.map(fm).join(" | ")}) jede Koordinate einzeln: Welche ist 0?`, right.map((i) => OPT7[i]).join(", "), lines);
}
const givenPt = (name: string, P: readonly number[]): Content => mt(texPt(name, P));

/**
 * Kontrollbild für den Lösungsweg (F171, „fraglich“: das Bild zeigt die Lage ohne Rechnung – daher nur im Lösungsweg):
 * Punkte mit Koordinatenquader, die Koordinatenebenen x_k = 0 der Nullen (blau), drehbar. Ohne gültige Skizze: null.
 */
function lageFig(pts: { at: V3; label: string }[], planeKs: number[]): Coord3Content | null {
  // Ebenenstücke nur so weit wie nötig (vom Ursprung bis über die Punkte hinaus), damit das Bild nicht zu klein wird
  const lo = [0, 1, 2].map((k) => Math.min(0, ...pts.map((p) => p.at[k])) - 1), hi0 = [0, 1, 2].map((k) => Math.max(0, ...pts.map((p) => p.at[k])) + 1);
  const plane = (k: number): Coord3Plane => {
    const [i, j] = [0, 1, 2].filter((x) => x !== k);
    // kein schmaler Streifen (Punkt auf einer Achse): jede Richtung mindestens halb so lang wie die andere
    const span = Math.max(hi0[i] - lo[i], hi0[j] - lo[j]);
    const hi = hi0.map((h, a) => Math.max(h, lo[a] + 0.5 * span));
    const at = (a: number, b: number): V3 => { const p: V3 = [0, 0, 0]; p[i] = a; p[j] = b; return p; };
    return { points: [at(lo[i], lo[j]), at(hi[i], lo[j]), at(hi[i], hi[j]), at(lo[i], hi[j])], color: "g1" };
  };
  return cleanTidy(space({
    rotatable: true, numbers: false,
    points: pts.map((p) => ({ at: p.at, label: p.label, guides: p.at.filter((x) => x !== 0).length > 1 ? ("box" as const) : undefined, color: "coral" as const })),
    planes: planeKs.map(plane),
  }));
}
const lageFigText = (name: string, P: readonly number[]) => {
  const z = zerosOf(P);
  if (z.length === 3) return `${name} ist der Ursprung: Dort treffen sich alle drei Koordinatenebenen.`;
  if (z.length === 2) return `${name} liegt auf der Schnittgeraden der beiden blauen Koordinatenebenen – das ist die ${AX[[0, 1, 2].find((k) => !z.includes(k)) ?? 0]}-Achse.`;
  if (z.length === 1) return `${name} liegt in der blauen ${OPT7[3 + PLANE_K.indexOf(z[0])]}; der Koordinatenquader ist dort flach.`;
  return `${name} liegt außerhalb aller Koordinatenebenen: Der Koordinatenquader hat drei echte Kanten.`;
};
function withLageFig<T extends ReturnType<typeof step>>(s: T, name: string, P: V3): T {
  const fig = lageFig([{ at: P, label: name }], zerosOf(P));
  if (fig) s.worked = [...(s.worked ?? []), Wfig("Kontrolle im Bild", lageFigText(name, P) + " Dreh das Bild, um die Lage von allen Seiten zu sehen.", fig)];
  return s;
}

function lageLv1(rng: Rng): Draft | null {
  const kind = pick(rng, ["ebene", "ebene", "ebene", "achse", "achse", "keine"] as const);
  const nzv = () => randInt(rng, 1, 6) * (coin(rng) ? 1 : -1);
  let P: V3;
  if (kind === "ebene") { P = [nzv(), nzv(), nzv()]; P[randInt(rng, 0, 2)] = 0; }
  else if (kind === "achse") { P = [0, 0, 0]; P[randInt(rng, 0, 2)] = nzv(); }
  else P = [nzv(), nzv(), nzv()];
  return { intro: [givenPt("P", P)], steps: [lageStepCount(P), withLageFig(lageStepWhere(P), "P", P)], context: `lage1-${kind}` };
}

function lageLv2(rng: Rng): Draft | null {
  const kind = pick(rng, ["ebene", "ebene", "achse", "achse"] as const);
  const sgn = coin(rng) ? 1 : -1;
  const P: V3 = [0, 0, 0];
  let task: string, hasZero: number[];
  if (kind === "ebene") {
    const k = randInt(rng, 0, 2);
    const others = [0, 1, 2].filter((j) => j !== k);
    others.forEach((j) => { P[j] = randInt(rng, 1, 7) * (coin(rng) ? 1 : -1); });
    const plane = OPT7[3 + PLANE_K.indexOf(k)];
    task = `Der Punkt S liegt in der ${plane}. Seine ${AX[others[0]]}-Koordinate ist ${fm(P[others[0]])}, seine ${AX[others[1]]}-Koordinate ist ${fm(P[others[1]])}.`;
    hasZero = [k];
  } else {
    const k = randInt(rng, 0, 2);
    const d = randInt(rng, 2, 9);
    P[k] = sgn * d;
    task = `Der Punkt S liegt auf der ${sgn > 0 ? "positiven" : "negativen"} ${AX[k]}-Achse und hat den Abstand ${d} vom Ursprung.`;
    hasZero = [0, 1, 2].filter((j) => j !== k);
  }
  const zeroOpts = AX.map((t, i) => ({ text: t, message: hasZero.includes(i) ? "Eine Koordinate, die 0 ist, fehlt noch in deiner Auswahl." : `${t} ist nicht 0.`, next: kind === "ebene" ? "In einer Koordinatenebene ist die Koordinate 0, die in ihrem Namen fehlt." : "Auf einer Achse sind die beiden anderen Koordinaten 0." }));
  const s1 = step("Welche Koordinaten von S sind 0?", [multiFixed(zeroOpts, hasZero)], kind === "ebene" ? `Die Angabe nennt ${[0, 1, 2].filter((j) => j !== hasZero[0]).map((j) => AX[j]).join(" und ")}. Welche Koordinate fehlt in der Angabe, und was gilt für sie in der ${OPT7[3 + PLANE_K.indexOf(hasZero[0])]}?` : `S liegt auf der ${AX[[0, 1, 2].find((j) => !hasZero.includes(j))!]}-Achse, ${fm(Math.abs(P.find((x) => x !== 0) ?? 0))} vom Ursprung entfernt. Welche beiden Koordinaten sind dann 0?`, hasZero.map((k) => AX[k]).join(" und ") + (hasZero.length > 1 ? " sind 0." : " ist 0."), [
    W("Lage lesen", kind === "ebene" ? "In der Koordinatenebene ist die Koordinate 0, die im Namen der Ebene fehlt." : "Auf einer Achse sind die beiden anderen Koordinaten 0.", hasZero.map((k) => `${AX[k].replace("₁", "_{1}").replace("₂", "_{2}").replace("₃", "_{3}")}=0`).join(",\\quad ")),
  ]);
  const wrongs: Wrong[] = [];
  if (kind === "achse") {
    wrongs.push({ v: P.map((x) => (x === 0 ? 0 : -x)), message: `Auf der ${sgn > 0 ? "positiven" : "negativen"} Achse hat die Koordinate das Vorzeichen ${sgn > 0 ? "+" : "−"}.`, next: "Prüfe, in welcher Richtung vom Ursprung aus der Punkt liegt." });
  } else {
    const k = hasZero[0];
    [0, 1, 2].filter((j) => j !== k).forEach((j) => { const w = [...P]; w[j] = 0; w[k] = P[j]; wrongs.push({ v: w, message: `Die Koordinate ${AX[j]} ist nicht 0: Nur ${AX[k]} ist 0 in dieser Ebene.`, next: "Welche Koordinate ist in der Ebene gleich 0?" }); });
  }
  const s2 = step("Gib die Koordinaten von S an.", [ptInput(P, { name: "S", wrongs })], kind === "ebene" ? `In der ${OPT7[3 + PLANE_K.indexOf(hasZero[0])]} ist ${AX[hasZero[0]]} = 0. Welche zwei Zahlen aus der Angabe kommen in die übrigen Stellen?` : `Auf der ${AX[[0, 1, 2].find((j) => !hasZero.includes(j))!]}-Achse steht die Zahl ${fm(P.find((x) => x !== 0) ?? 0)}. Welche beiden Stellen bekommen 0?`, `S${ptText("", P)}`, [
    W("Koordinaten eintragen", kind === "ebene" ? `${hasZero.map((k) => AX[k]).join("")} = 0; die beiden anderen Werte sind gegeben.` : "Nur die Koordinate in Achsenrichtung ist nicht 0; ihr Betrag ist der Abstand, ihr Vorzeichen die Richtung.", texPt("S", P)),
  ]);
  return { intro: [{ t: "text", parts: [task] }], steps: [s1, withLageFig(s2, "S", P)], context: `lage2-${kind}` };
}

function lageLv3(rng: Rng): Draft | null {
  const origin = rng() < 0.15;
  const steps = [];
  let intro: Content[];
  if (origin) {
    intro = [{ t: "text", parts: ["Ein Punkt O liegt in allen drei Koordinatenebenen."] }];
    steps.push(withLageFig(step("Gib die Koordinaten von O an.", [ptInput([0, 0, 0], { name: "O", wrongs: [{ v: [1, 1, 1], message: "Eine Koordinatenebene verlangt jeweils eine Null – bei allen drei Ebenen zusammen sind alle Koordinaten 0." }] })], "O liegt in allen drei Koordinatenebenen. Wie viele Nullen hat O dann insgesamt?", "O(0 | 0 | 0)", [W("Alle Ebenen", "x₁ = 0, x₂ = 0 und x₃ = 0: der Ursprung.", texPt("O", [0, 0, 0]))]), "O", [0, 0, 0]));
  } else {
    // zwei Ebenen: Achse k, Abstand d
    const k = randInt(rng, 0, 2);
    const d = randInt(rng, 2, 9) * (coin(rng) ? 1 : -1);
    const planes = [0, 1, 2].filter((j) => j !== k).map((j) => OPT7[3 + PLANE_K.indexOf(j)]);
    const P: V3 = [0, 0, 0]; P[k] = d;
    const wrongs: Wrong[] = [{ v: P.map((x) => (x === 0 ? d : 0)), message: "Zwei Ebenen verlangen zwei Nullen – übrig bleibt nur die gegebene Koordinate." }];
    intro = [{ t: "text", parts: [`Ein Punkt U liegt in der ${planes[0]} und in der ${planes[1]}. Seine ${AX[k]}-Koordinate ist ${fm(d)}.`] }];
    steps.push(withLageFig(step("Gib die Koordinaten von U an.", [ptInput(P, { name: "U", wrongs })], `Die ${planes[0]} und die ${planes[1]} treffen sich in einer Achse. U hat in ${AX[k]} den Wert ${fm(d)}: Wie viele Nullen bleiben dann?`, `U${ptText("", P)}`, [W("Nullen bestimmen", `Aus der ${planes[0]} folgt ${AX[[0, 1, 2].filter((j) => j !== k)[0]]} = 0, aus der ${planes[1]} folgt ${AX[[0, 1, 2].filter((j) => j !== k)[1]]} = 0.`, texPt("U", P))]), "U", P));
  }
  // zweiter Schritt: welche von fünf Punkten liegen in der Ebene x_k = 0?
  const kk = randInt(rng, 0, 2);
  const planeName = OPT7[3 + PLANE_K.indexOf(kk)];
  const nIn = randInt(rng, 1, 3);
  const pts: V3[] = [];
  const nzv = () => randInt(rng, 1, 6) * (coin(rng) ? 1 : -1);
  for (let i = 0; i < 5; i++) {
    const inside = i < nIn;
    const P: V3 = [nzv(), nzv(), nzv()];
    if (inside) P[kk] = 0;
    else { const other = [0, 1, 2].filter((j) => j !== kk); if (coin(rng)) P[pick(rng, other)] = 0; }
    pts.push(P);
  }
  if (rng() < 0.25) pts[0] = [0, 0, 0];
  const order = shuffle(rng, pts.map((_, i) => i));
  const list = order.map((i) => pts[i]);
  if (new Set(list.map((p) => p.join())).size < 5) return null;
  const names = list.map((_, i) => `P${SUB[i] ?? i + 1}`).map((_, i) => ["A", "B", "C", "D", "E"][i]);
  const rightIdx = list.map((p, i) => (p[kk] === 0 ? i : -1)).filter((i) => i >= 0);
  const opts = list.map((p, i) => {
    const inPlane = p[kk] === 0;
    const isOrigin = p.every((x) => x === 0);
    return {
      text: ptText(names[i], p),
      message: inPlane ? (isOrigin ? "Der Ursprung liegt in allen drei Koordinatenebenen." : `${AX[kk]} ist 0: Dieser Punkt liegt in der ${planeName}.`) : `${AX[kk]} ist ${fm(p[kk])} und nicht 0: Dieser Punkt liegt nicht in der ${planeName}.`,
      next: `In der ${planeName} ist ${AX[kk]} = 0.`,
    };
  });
  steps.push(step(`Welche Punkte liegen in der ${planeName}?`, [multiFixed(opts, rightIdx)], `Eine Ebene ist durch eine Koordinate festgelegt: In der ${planeName} muss ${AX[kk]} gleich 0 sein.`, rightIdx.map((i) => names[i]).join(", "), [
    W("Bedingung", `Ein Punkt liegt in der ${planeName}, wenn ${AX[kk]} = 0 ist.`),
    W("Punkte prüfen", `Es erfüllen ${rightIdx.map((i) => names[i]).join(", ")} die Bedingung.`, list.map((p, i) => `${names[i]}:\\ ${AX[kk].replace("₁", "_{1}").replace("₂", "_{2}").replace("₃", "_{3}")}=${tn(p[kk])}${p[kk] === 0 ? "\\ \\checkmark" : ""}`).join(",\\quad ")),
     ...(() => {
      const fig = lageFig(rightIdx.map((i) => ({ at: list[i], label: names[i] })), [kk]);
      return fig ? [Wfig("Kontrolle im Bild", `${rightIdx.map((i) => names[i]).join(", ")} liegen in der blauen ${planeName}. Dreh das Bild: Von der Seite gesehen liegen sie auf einer Linie.`, fig)] : [];
    })(),
  ]));
  return { intro, steps, context: `lage3-${origin ? "ursprung" : "zwei"}` };
}
reg("raum-lage-punkte", lageLv1, lageLv2, lageLv3);

// ===========================================================================
// 2. raum-mittelpunkt

/** \frac{a+b}{2} mit Klammer um negatives b */
const midFrac = (a: number, b: number) => `\\frac{${sumTex(a, b)}}{2}`;

function cuboid(A: V3, a: number, b: number, c: number): Record<string, V3> {
  const B = addV(A, [a, 0, 0]), D = addV(A, [0, b, 0]);
  const C = addV(B, [0, b, 0]);
  const up = (P: V3): V3 => addV(P, [0, 0, c]);
  return { A, B, C, D, E: up(A), F: up(B), G: up(C), H: up(D) };
}
function cuboidFig(V: Record<string, V3>, given: string[], names = ["A", "B", "C", "D", "E", "F", "G", "H"]): Coord3Content {
  const pts = names.map((n) => V[n]);
  const lo: V3 = [0, 1, 2].map((i) => Math.min(...Object.values(V).map((p) => p[i]))) as V3;
  const hi: V3 = [0, 1, 2].map((i) => Math.max(...Object.values(V).map((p) => p[i]))) as V3;
  return space({ segments: box3(lo, hi), points: names.map((n, i) => ({ at: pts[i], label: n, ...(given.includes(n) ? { color: "coral" as const } : {}) })) });
}

/** Skizze im Lösungsweg: A, B und die Mitte M der Strecke */
const midSketch = (A: V3, B: V3, M: V3) => sketch({ points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: M, label: "M", color: "coral" as const }], segments: [{ from: A, to: M, dashed: true }, { from: M, to: B, dashed: true }] });
const midLine = (A: V3, B: V3, M: V3) => Wfig("Skizze", "M liegt genau in der Mitte der Strecke AB: Von A bis M ist es genauso weit wie von M bis B.", midSketch(A, B, M));

function mittelLv1(rng: Rng): Draft | null {
  const A = randPt(rng, -6, 6);
  const B: V3 = A.map((x) => x + 2 * randInt(rng, -4, 4)) as V3; // gerade Differenz
  if (A.join() === B.join()) return null;
  const Mid = midV(A, B);
  const wrongs: Wrong[] = [
    { v: addV(A, B), message: "Du hast die Koordinaten addiert, aber nicht durch 2 geteilt.", next: "Der Mittelwert zweier Zahlen: Summe geteilt durch 2.", why: "Die Summe der Ortsvektoren wurde berechnet; der Mittelpunkt ist erst die Hälfte davon.", short: "Richtig: (a + b) : 2, jede Koordinate halbieren.", tag: "Division durch 2 fehlt" },
    { v: mulV(subV(B, A), 0.5), message: "Das ist der halbe Verbindungsvektor – gesucht ist der Punkt in der Mitte.", next: "Bilde für jede Koordinate den Mittelwert von A und B.", why: "Der halbe Verbindungsvektor ist nur der Weg von A zur Mitte; der Ortsvektor von A gehört noch dazu.", short: "Richtig: M = a + ½·AB bzw. Mittelwert der Koordinaten.", tag: "Nur der halbe Weg" },
  ];
  const s = step("Bestimme den Mittelpunkt M der Strecke AB.", [ptInput(Mid, { name: "M", wrongs })], `A und B haben in x₁ die Werte ${fm(A[0])} und ${fm(B[0])}. Welche Zahl liegt genau in der Mitte der beiden?`, `M${ptText("", Mid)}`, [
    W("Mittelwert je Koordinate", "Addiere die Koordinaten von A und B und teile durch 2.", `\\vec{m}=\\frac{1}{2}\\left(\\vec{a}+\\vec{b}\\right)`),
    W("Einsetzen", "Für jede Koordinate einzeln.", `M=\\left(${[0, 1, 2].map((i) => midFrac(A[i], B[i])).join("\\,|\\,")}\\right)=${texPt("M", Mid).slice(1)}`),
    midLine(A, B, Mid),
  ]);
  s.hintRetry = `Addiere zuerst die x₁-Werte: ${fm(A[0])} + (${fm(B[0])}) = ${fm(A[0] + B[0])}. Halbiere diese Summe dann.`;
  return { intro: [mt(`${texPt("A", A)},\\quad ${texPt("B", B)}`)], steps: [s], context: "mitte1" };
}

function mittelLv2(rng: Rng): Draft | null {
  if (coin(rng)) {
    // Dezimalmitte: mindestens eine Koordinate mit ungerader Differenz
    const A = randPt(rng, -4, 6);
    const B: V3 = A.map((x) => x + randInt(rng, -6, 6)) as V3;
    const Mid = midV(A, B);
    if (Mid.every((x) => Number.isInteger(x)) || A.join() === B.join()) return null;
    const wrongs: Wrong[] = [
      { v: addV(A, B), message: "Du hast die Koordinaten addiert, aber nicht durch 2 geteilt.", next: "Der Mittelwert zweier Zahlen: Summe geteilt durch 2.", why: "Die Summe der Ortsvektoren wurde berechnet; der Mittelpunkt ist erst die Hälfte davon.", short: "Richtig: (a + b) : 2, jede Koordinate halbieren.", tag: "Division durch 2 fehlt" },
      { v: mulV(subV(B, A), 0.5), message: "Das ist der halbe Verbindungsvektor – gesucht ist der Punkt in der Mitte.", next: "Bilde für jede Koordinate den Mittelwert von A und B.", why: "Der halbe Verbindungsvektor ist nur der Weg von A zur Mitte; der Ortsvektor von A gehört noch dazu.", short: "Richtig: M = a + ½·AB bzw. Mittelwert der Koordinaten.", tag: "Nur der halbe Weg" },
    ];
    const s = step("Bestimme den Mittelpunkt M der Strecke AB. Gib Dezimalzahlen an, wenn nötig.", [ptInput(Mid, { name: "M", wrongs })], `Prüfe die x₁-Werte ${fm(A[0])} und ${fm(B[0])}: Ist ihre Summe gerade oder ungerade?`, `M${ptText("", Mid)}`, [
      W("Mittelwert je Koordinate", "Addiere die Koordinaten von A und B und teile durch 2; bei ungerader Summe entsteht ein Komma.", `\\vec{m}=\\frac{1}{2}\\left(\\vec{a}+\\vec{b}\\right)`),
      W("Einsetzen", "Für jede Koordinate einzeln.", `M=\\left(${[0, 1, 2].map((i) => midFrac(A[i], B[i])).join("\\,|\\,")}\\right)=${texPt("M", Mid).slice(1)}`),
      midLine(A, B, Mid),
    ]);
    s.hintRetry = `Addiere zuerst die x₁-Werte: ${fm(A[0])} + (${fm(B[0])}) = ${fm(A[0] + B[0])}. Halbiere diese Summe dann.`;
    return { intro: [mt(`${texPt("A", A)},\\quad ${texPt("B", B)}`)], steps: [s], context: "mitte2-dez" };
  }
  // rückwärts: M ist Mitte von AB, A gegeben
  const A = randPt(rng, -4, 5);
  const AM = randV(rng, -5, 5);
  if (AM.every((x) => x === 0)) return null;
  const Mid = addV(A, AM), B = addV(A, mulV(AM, 2));
  const s1 = step("Bestimme den Verbindungsvektor von A nach M.", [vecInput(AM, { lead: `${texAB("A", "M")}=`, wrongs: [{ v: mulV(AM, -1), message: "Du hast A − M gerechnet; die Spitze M steht vorn.", next: "Spitze minus Fuß: Der Pfeil beginnt in A und endet in M." }, { v: addV(A, Mid), message: "Das ist die Summe der Punkte; für den Verbindungsvektor wird subtrahiert." }] })], `Der Pfeil geht von A(${A.map(fm).join(" | ")}) nach M(${Mid.map(fm).join(" | ")}). Welche Koordinaten ziehst du voneinander ab?`, `AM = (${AM.map(fm).join(" | ")})ᵀ`, [
    W("Spitze minus Fuß", "Der Pfeil beginnt in A und endet in M.", `${texAB("A", "M")}=\\vec{m}-\\vec{a}=${texVec(Mid)}-${texVec(A)}=${texCol([0, 1, 2].map((i) => diffTex(Mid[i], A[i])))}=${texVec(AM)}`),
  ]);
  s1.hintRetry = Mid[0] >= 0 && A[0] >= 0
    ? `Ziehe in x₁ zuerst ${fm(A[0])} von ${fm(Mid[0])} ab. Verfahre mit x₂ und x₃ genauso.`
    : `Rechne zuerst M minus A in x₁. Verfahre mit x₂ und x₃ genauso.`;
  const s2 = step("Bestimme B. M ist die Mitte der Strecke AB.", [ptInput(B, { name: "B", wrongs: [{ v: addV(A, Mid), message: "Du hast A und M addiert. B liegt hinter M, so weit wie A vor M liegt.", next: "Von M aus noch einmal den Weg AM gehen." }, { v: AM, message: "Das ist der Vektor AM – gesucht ist der Punkt B.", next: "B = A + 2 · AM." }, { v: addV(Mid, mulV(AM, -1)), message: "Das ist wieder A. B liegt auf der anderen Seite von M." }] })], `M liegt in x₁ bei ${fm(Mid[0])}, A bei ${fm(A[0])}. Wie weit ist M von A entfernt, und wie weit dann B?`, `B${ptText("", B)}`, [
    W("Doppelter Weg", "Die Strecke AB ist doppelt so lang wie AM.", `\\vec{b}=\\vec{a}+2\\cdot ${texAB("A", "M")}=${texVec(A)}+2\\cdot ${texVec(AM)}`),
    W("Rechnen", "Zeile für Zeile.", `=${texCol([0, 1, 2].map((i) => `${tn(A[i])}+2\\cdot ${tp(AM[i])}`))}=${texVec(B)}`),
  ]);
  s2.hintRetry = Mid[0] >= 0
    ? `Gehe von M aus noch einmal den Weg AM: Die x₁-Koordinate von M ist ${fm(Mid[0])}, dazu kommt der Weg AM. Die anderen Stellen genauso.`
    : `Gehe von M aus noch einmal den Weg AM. Die anderen Stellen genauso.`;
  return { intro: [{ t: "text", parts: ["M ist die Mitte der Strecke AB."] }, ...ptLines([["A", A], ["M", Mid]])], steps: [s1, s2], context: "mitte2-rueck" };
}

function mittelLv3(rng: Rng): Draft | null {
  const a = 2 * randInt(rng, 1, 3), b = 2 * randInt(rng, 1, 3), c = 2 * randInt(rng, 1, 3);
  const A = randPt(rng, -3, 3);
  const V = cuboid(A, a, b, c);
  const fig = cuboidFig(V, ["A", "B", "D", "E"]);
  if (!spaceOk(fig) || !spaceDistinct(fig) || !spaceClean(fig)) return null;
  // zu bestimmen: G, dann Mitte einer Fläche/Kante/des Quaders
  const kinds = [
    { n: "die Seitenfläche BCGF", dia: ["B", "G"], nm: "der Seitenfläche BCGF" },
    { n: "die Seitenfläche CDHG", dia: ["C", "H"], nm: "der Seitenfläche CDHG" },
    { n: "die Seitenfläche ABFE", dia: ["A", "F"], nm: "der Seitenfläche ABFE" },
    { n: "die Kante EF", dia: ["E", "F"], nm: "der Kante EF" },
    { n: "die Kante CG", dia: ["C", "G"], nm: "der Kante CG" },
    { n: "die Raumdiagonale AG", dia: ["A", "G"], nm: "der Raumdiagonale AG" },
  ];
  const kd = pick(rng, kinds);
  const target = midV(V[kd.dia[0]], V[kd.dia[1]]);
  const center = midV(V.A, V.G);
  const s1 = step("Bestimme die Koordinaten von G.", [ptInput(V.G, { name: "G", wrongs: [{ v: V.C, message: "Das ist C. G liegt über C.", next: "G liegt senkrecht über C – um die Höhe des Quaders höher." }, { v: addV(V.B, V.D), message: "Du hast B und D addiert: Die Summe enthält A doppelt.", next: "Von A aus: eine Kante in x₁-, eine in x₂-, eine in x₃-Richtung." }] })], `Vergleiche A(${V.A.map(fm).join(" | ")}) mit B(${V.B.map(fm).join(" | ")}): Wie weit geht es in x₁-Richtung?`, `G${ptText("", V.G)}`, [
    W("Kantenvektoren", "Die Kanten an A kennst du aus B, D und E.", `\\overrightarrow{AB}=${texVec(subV(V.B, A))},\\ \\overrightarrow{AD}=${texVec(subV(V.D, A))},\\ \\overrightarrow{AE}=${texVec(subV(V.E, A))}`),
    W("G ergänzen", "G liegt am Ende des Weges A → B → C → G.", `\\vec{g}=\\vec{a}+\\overrightarrow{AB}+\\overrightarrow{AD}+\\overrightarrow{AE}=${texVec(V.G)}`),
  ]);
  s1.hintRetry = `Die Kante AB ändert nur x₁, G hat dort wie B den Wert ${fm(V.B[0])}. Bestimme x₂ aus der Kante AD.`;
  const wrongs: Wrong[] = [];
  if (kd.dia.join() !== "A,G") wrongs.push({ v: center, message: "Das ist der Mittelpunkt des ganzen Quaders – nicht der gesuchte Punkt.", next: "Welche zwei gegenüberliegenden Eckpunkte gehören zu dieser Fläche bzw. Kante?" });
  wrongs.push({ v: addV(V[kd.dia[0]], V[kd.dia[1]]), message: "Du hast die Summe genommen; teile noch durch 2." });
  const s2 = step(`Bestimme den Mittelpunkt ${kd.nm}.`, [ptInput(target, { name: "M", wrongs })], `Die Endpunkte sind ${kd.dia[0]}(${V[kd.dia[0]].map(fm).join(" | ")}) und ${kd.dia[1]}(${V[kd.dia[1]].map(fm).join(" | ")}). Welche Zahl liegt in x₁ genau in der Mitte der beiden?`, `M${ptText("", target)}`, [
    W("Endpunkte wählen", `Für ${kd.n} genügen zwei Eckpunkte: ${kd.dia[0]} und ${kd.dia[1]}.`, `${texPt(kd.dia[0], V[kd.dia[0]])},\\quad ${texPt(kd.dia[1], V[kd.dia[1]])}`),
    W("Mittelwert", "Koordinate für Koordinate.", `M=\\left(${[0, 1, 2].map((i) => midFrac(V[kd.dia[0]][i], V[kd.dia[1]][i])).join("\\,|\\,")}\\right)=${texPt("M", target).slice(1)}`),
  ]);
  s2.hintRetry = `Addiere zuerst die x₁-Werte: ${fm(V[kd.dia[0]][0])} + (${fm(V[kd.dia[1]][0])}) = ${fm(V[kd.dia[0]][0] + V[kd.dia[1]][0])}. Halbiere diese Summe dann.`;
  return { intro: [{ t: "text", parts: ["Quader ABCDEFGH: Grundfläche ABCD, Kanten parallel zu den Achsen, E über A, F über B, G über C, H über D. Bekannt sind"] }, ...ptLines([["A", V.A], ["B", V.B], ["D", V.D], ["E", V.E]]), fig], steps: [s1, s2], context: "mitte3" };
}
reg("raum-mittelpunkt", mittelLv1, mittelLv2, mittelLv3);
