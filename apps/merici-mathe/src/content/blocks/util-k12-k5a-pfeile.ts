// Jahrgang 12/13 · Kapitel 5.1/5.2 (Datei k12-k5a, Infrastruktur Pfeile und Schrägbild): vek-pfeile, raum-koord-ablesen.
// Schrägbild nach der Kästchenregel (depth √2/2): 1 LE auf x₁ = eine Kästchendiagonale, 1 LE auf x₂ bzw. x₃ = 2 Kästchen.
// Siehe scratchpad q/DESIGN-KAP5.md (5.1, 5.2) und q/INFRA-VEK.md.

import type { BlockDef, Content, Coord3Content, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  N, W, addV, blk, byLevel, choiceOf, coin, fm, mt, multiFixed, mulV, mx, pick, pm, ptInput, randInt, retry, shuffle, singleFixed, space, spaceOk, step, subV, sumTex, tn, texPt, texVec, vecInput, type V3,
} from "./util-k12-k5";
import { project3 } from "@schule/luecken/src/ui/content/coord3Layout";
import { Wfig } from "./util-k12-k5s";

export const pfeileBlocks: BlockDef[] = [];
const gen = (g: (rng: Rng) => Draft | null) => (_l: number, rng: Rng) => retry(() => g(rng));
const reg = (id: string, g1: (r: Rng) => Draft | null, g2: (r: Rng) => Draft | null, g3: (r: Rng) => Draft | null) => pfeileBlocks.push(blk(id, byLevel(gen(g1), gen(g2), gen(g3))));
const colTxt = (v: readonly number[]) => `(${v.map(fm).join(" | ")})ᵀ`;
const AX = ["x₁", "x₂", "x₃"];
/** Erster Teilschritt: nennt eine Ergebnis-Koordinate nur, wenn ihr Wert schon in den Angaben steht. */
function coordRetry(base: V3, v: V3, res: V3, visible: readonly number[], op: "+" | "−"): string {
  const k = [0, 1, 2].find((i) => res[i] >= 0 && base[i] >= 0 && v[i] >= 0 && visible.includes(res[i]));
  if (k !== undefined) return `In ${AX[k]} rechnest du ${fm(base[k])} ${op} (${fm(v[k])}) = ${fm(res[k])}. Die anderen Stellen genauso.`;
  return `Rechne Stelle für Stelle. Beginne in x₁ mit ${fm(base[0])} ${op} (${fm(v[0])}).`;
}
/** Pfeilname als Formel mit Vektorpfeil (der Schlüssel bleibt „a“, siehe markup.ts) */
const vm = (n: string) => `¤\\vec{${n}}¤`;

// ===========================================================================
// 1. vek-pfeile (Stufe 1 und 2 in der Ebene, Stufe 3 im Raum)

type P2 = [number, number];
const add2 = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]];
interface Arrow { name: string; from: P2; v: P2 }
const rand2 = (rng: Rng, lo: number, hi: number): P2 => [randInt(rng, lo, hi), randInt(rng, lo, hi)];

function planeFig(arrows: Arrow[]): Content | null {
  const pts = arrows.flatMap((a) => [a.from, add2(a.from, a.v)]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  let xMin = Math.min(...xs) - 1, xMax = Math.max(...xs) + 1, yMin = Math.min(...ys) - 1, yMax = Math.max(...ys) + 1;
  while (xMax - xMin < 6) { if ((xMax - xMin) % 2) xMax++; else xMin--; }
  while (yMax - yMin < 6) { if ((yMax - yMin) % 2) yMax++; else yMin--; }
  if (xMax - xMin > 14 || yMax - yMin > 12) return null;
  const colors = ["coral", "accent", "muted", "accent", "coral"] as const;
  return {
    t: "coord", xMin, xMax, yMin, yMax, xLabel: "x₁", yLabel: "x₂",
    lines: arrows.map((a, i) => ({ points: [a.from, add2(a.from, a.v)], arrow: true, label: a.name, color: colors[i % colors.length] })),
  } as Content;
}
/** Pfeile nicht deckungsgleich auf derselben Linie und mit Abstand der Mittelpunkte */
function spread(arrows: Arrow[]): boolean {
  for (let i = 0; i < arrows.length; i++) for (let j = i + 1; j < arrows.length; j++) {
    const m = (a: Arrow): P2 => [a.from[0] + a.v[0] / 2, a.from[1] + a.v[1] / 2];
    const d = Math.hypot(m(arrows[i])[0] - m(arrows[j])[0], m(arrows[i])[1] - m(arrows[j])[1]);
    if (d < 1.6) return false;
    // gleiche Trägergerade und überlappend
    const a = arrows[i], b = arrows[j];
    const cr = (u: P2, w: P2) => u[0] * w[1] - u[1] * w[0];
    if (cr(a.v, b.v) === 0 && cr(a.v, [b.from[0] - a.from[0], b.from[1] - a.from[1]]) === 0) return false;
  }
  return true;
}
const rot90 = (v: P2): P2 => [-v[1], v[0]];

function pfeilLv1(rng: Rng): Draft | null {
  const a: P2 = rand2(rng, -3, 3);
  if (a[0] === 0 || a[1] === 0 || Math.abs(a[0]) === Math.abs(a[1])) return null;
  const same = coin(rng);
  const kind = same ? "gleich" : pick(rng, ["gegen", "doppelt", "vertauscht"] as const);
  const bv: P2 = same ? a : kind === "gegen" ? [-a[0], -a[1]] : kind === "doppelt" ? [2 * a[0], 2 * a[1]] : [a[1], a[0]];
  if (kind === "doppelt" && (Math.abs(bv[0]) > 6 || Math.abs(bv[1]) > 6)) return null;
  const A: Arrow = { name: "a", from: rand2(rng, -3, 3), v: a };
  const B: Arrow = { name: "b", from: rand2(rng, -3, 3), v: bv };
  if (!spread([A, B])) return null;
  const fig = planeFig([A, B]);
  if (!fig) return null;
  const s1 = step("Lies den Vektor a am Pfeil ab.", [fig, vecInput(a, { lead: "\\vec{a}=", wrongs: [{ v: [a[1], a[0]], message: "Zuerst kommt die Bewegung nach rechts (x₁), dann die nach oben (x₂).", next: "Zähle erst die Kästchen nach rechts, dann nach oben." }, { v: [-a[0], -a[1]], message: "Prüfe die Richtung: Nach links und nach unten sind die Zahlen negativ.", next: "Der Pfeil beginnt am Fuß und endet an der Spitze." }] })], "Der Pfeil beginnt am Fuß. Zähle in 2 Schritten bis zur Spitze: Wie viele Kästchen waagerecht, wie viele senkrecht?", colTxt(a), [W("Ablesen", "Von Fuß zu Spitze: erst waagerecht, dann senkrecht (nach links/unten negativ).", `\\vec{a}=\\begin{pmatrix}${tn(a[0])}\\\\${tn(a[1])}\\end{pmatrix}`)]);
  s1.worked = [...(s1.worked ?? []), Wfig("Skizze", "Verschieben ändert den Vektor nicht: Vergleiche Länge und Richtung der Pfeile im Gitter.", fig)];
  const rightT = same ? "Ja, b stellt denselben Vektor dar." : "Nein, b stellt einen anderen Vektor dar.";
  const wrongT = same ? "Nein, b stellt einen anderen Vektor dar." : "Ja, b stellt denselben Vektor dar.";
  const msg = same ? "Beide Pfeile gehen gleich weit nach rechts und nach oben: Verschieben ändert den Vektor nicht." : kind === "gegen" ? "b ist gleich lang und parallel, aber entgegengesetzt gerichtet: Das ist der Gegenvektor." : kind === "doppelt" ? "b zeigt in dieselbe Richtung, ist aber doppelt so lang." : "b hat andere Komponenten: Es geht erst nach oben, dann nach rechts.";
  const s2 = step("Stellt der Pfeil b denselben Vektor dar wie a?", [fig, choiceOf(rng, rightT, [{ text: wrongT, message: msg, next: "Lies auch b ab und vergleiche die beiden Vektoren.", short: msg }])], "Lies b in 2 Schritten ab und vergleiche mit a: Wie viele Kästchen nach rechts, wie viele nach oben?", rightT, [W("b ablesen", "Vektor des Pfeils b.", `\\vec{b}=\\begin{pmatrix}${tn(bv[0])}\\\\${tn(bv[1])}\\end{pmatrix}${same ? "=" : "\\neq"}\\vec{a}`)]);
  return { steps: [s1, s2], context: `pfeile1-${kind}` };
}

function pfeilLv2(rng: Rng): Draft | null {
  const a: P2 = rand2(rng, -3, 3);
  if (a[0] === 0 || a[1] === 0 || Math.abs(a[0]) === Math.abs(a[1])) return null;
  const arrows: { name: string; v: P2; type: "gleich" | "gegen" | "doppelt" | "gedreht" | "beides" }[] = [];
  const nRight = coin(rng) ? 2 : 1;
  const wrongTypes = shuffle(rng, ["gegen", "doppelt", "gedreht", "beides"] as const).slice(0, nRight === 2 ? 1 : 2);
  const list: { v: P2; type: "gleich" | "gegen" | "doppelt" | "gedreht" | "beides" }[] = [];
  for (let i = 0; i < nRight; i++) list.push({ v: a, type: "gleich" });
  for (const t of wrongTypes) list.push({ v: t === "gegen" ? [-a[0], -a[1]] : t === "doppelt" ? [2 * a[0], 2 * a[1]] : t === "beides" ? [-2 * a[0], -2 * a[1]] : rot90(a), type: t });
  const order = shuffle(rng, list);
  const names = ["b", "c", "d", "e"];
  order.forEach((x, i) => arrows.push({ name: names[i], ...x }));
  if (arrows.some((x) => Math.abs(x.v[0]) > 6 || Math.abs(x.v[1]) > 6)) return null;
  const all: Arrow[] = [{ name: "a", from: rand2(rng, -3, 3), v: a }, ...arrows.map((x) => ({ name: x.name, from: rand2(rng, -3, 3), v: x.v }))];
  if (!spread(all)) return null;
  const fig = planeFig(all);
  if (!fig) return null;
  const why = (t: string, n: string) => t === "beides" ? `${n} ist doppelt so lang wie a und zeigt in die Gegenrichtung.` : t === "gegen" ? `${n} ist gleich lang und parallel, aber entgegengesetzt gerichtet: Das ist der Gegenvektor.` : t === "doppelt" ? `${n} zeigt in dieselbe Richtung, ist aber doppelt so lang.` : `${n} ist gleich lang wie a, zeigt aber in eine andere Richtung.`;
  const opts = arrows.map((x) => ({ text: x.name, message: x.type === "gleich" ? "Auch Pfeil " + x.name + " stellt denselben Vektor dar: Verschieben ändert den Vektor nicht." : why(x.type, x.name), next: "Vergleiche Länge und Richtung mit a.", short: x.type === "gleich" ? "Verschieben ändert den Vektor nicht." : why(x.type, x.name) }));
  const rightIdx = arrows.map((x, i) => (x.type === "gleich" ? i : -1)).filter((i) => i >= 0);
  const s1 = step("Welche Pfeile stellen denselben Vektor dar wie a? Wähle alle.", [fig, multiFixed(opts, rightIdx)], `Lies bei a ab, wie viele Kästchen es waagerecht und wie viele senkrecht geht (nach links und unten sind die Zahlen negativ). Welche der Pfeile ${arrows.map((x) => x.name).join(", ")} haben genau dieselben zwei Zahlen?`, rightIdx.map((i) => arrows[i].name).join(", "), [W("Pfeile vergleichen", "Pfeile mit denselben Komponenten wie a sind gleich – unabhängig vom Fuß.", `\\vec{a}=\\begin{pmatrix}${tn(a[0])}\\\\${tn(a[1])}\\end{pmatrix},\\quad ${arrows.map((x) => `\\vec{${x.name}}=\\begin{pmatrix}${tn(x.v[0])}\\\\${tn(x.v[1])}\\end{pmatrix}`).join(",\\ ")}`)]);
  s1.hintRetry = `Bei a sind es ${colTxt(a)}. Lies nun bei jedem anderen Pfeil beide Zahlen ab und vergleiche sie mit denen von a, auch die Vorzeichen.`;
  s1.worked = [...(s1.worked ?? []), Wfig("Skizze", "Gleiche Vektoren liegen parallel, gleich lang und gleich gerichtet – der Fuß ist beliebig.", fig)];
  const w = pick(rng, arrows.filter((x) => x.type !== "gleich"));
  const optsE = ["die Länge", "die Richtung", "die Länge und die Richtung"];
  const rightE = w.type === "doppelt" ? 0 : w.type === "beides" ? 2 : 1;
  const s2 = step(`Der Pfeil ${w.name} stellt einen anderen Vektor dar als a. Was ist anders?`, [fig, singleFixed(optsE.map((t, i) => ({ text: t, message: i !== rightE ? (i === 0 ? `${w.name} und a sind gleich lang.` : i === 1 ? `${w.name} und a zeigen in dieselbe Richtung.` : `${w.name} und a stimmen in einer der beiden Eigenschaften überein.`) : undefined })), rightE)], `Vergleiche ${w.name} mit a in 2 Punkten: Wie lang ist jeder Pfeil, und in welche Richtung zeigt er?`, optsE[rightE], [W("Vergleich", why(w.type, w.name), `\\vec{${w.name}}=\\begin{pmatrix}${tn(w.v[0])}\\\\${tn(w.v[1])}\\end{pmatrix},\\quad \\vec{a}=\\begin{pmatrix}${tn(a[0])}\\\\${tn(a[1])}\\end{pmatrix}`)]);
  return { steps: [s1, s2], context: `pfeile2-${nRight}` };
}

function choiceOf0(opts: { text: string; message?: string; next?: string; short?: string }[], right: number): Content {
  return { t: "choice", options: opts.map((o) => o.text), answer: [right], mistakes: opts.map((o, i) => (i !== right && o.message ? { option: i, message: o.message, ...(o.next ? { next: o.next } : {}), row: 0, short: o.short ?? o.message } : null)).filter((m): m is NonNullable<typeof m> => !!m) };
}
function pfeilLv3(rng: Rng): Draft | null {
  const v: V3 = [randInt(rng, -3, 4), randInt(rng, -3, 4), randInt(rng, 1, 4)];
  if (v.some((x) => x === 0) || new Set(v.map(Math.abs)).size < 3) return null;
  const B: V3 = [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)];
  const E = addV(B, v);
  const s1 = step("Der Pfeil v beginnt im Punkt B. Bestimme den Endpunkt des Pfeils.", [ptInput(E, { name: "E", wrongs: [{ v: subV(B, v), message: "Der Pfeil wird in seiner Richtung angetragen: Du musst addieren, nicht subtrahieren.", next: "Spitze = Fuß + Vektor." }, { v, message: "Das ist nur der Vektor; der Endpunkt entsteht, wenn du ihn zu B addierst." }, { v: B, message: "Das ist der Fuß B. Der Pfeil führt noch weiter." }] })], `$${texPt("B", B)}$ und $\\vec{v}=${texVec(v)}$ sind bekannt. Welche der 3 Koordinaten addierst du?`, `E(${E.map(fm).join(" | ")})`, [W("Pfeil antragen", "Ein Pfeil, der in B beginnt, endet im Punkt B + v.", `\\vec{e}=\\vec{b}+\\vec{v}=${texVec(B)}+${texVec(v)}=\\begin{pmatrix}${[0, 1, 2].map((i) => sumTex(B[i], v[i])).join("\\\\")}\\end{pmatrix}=${texVec(E)}`)]);
  s1.hintRetry = coordRetry(B, v, E, [...B, ...v], "+");
  // Ein Bild mit drei Pfeilen vom Ursprung: richtiger Pfeil, vertauschte x₁/x₂, x₁ mit anderem Vorzeichen
  const cand: V3[] = [v, [v[1], v[0], v[2]], [-v[0], v[1], v[2]]];
  const projKey = (p: V3) => project3(p).map((x) => x.toFixed(3)).join();
  if (new Set(cand.map(projKey)).size < 3 || new Set(cand.map((c) => c.join())).size < 3) return null;
  const order = shuffle(rng, [0, 1, 2]);
  const names = ["a", "b", "c"];
  const colors = ["coral", "accent", "muted"] as const;
  const fig = space({ vectors: order.map((ci, k) => ({ v: cand[ci], color: colors[k] })), points: order.map((ci, k) => ({ at: cand[ci], label: vm(names[k]), color: colors[k] })) });
  if (!spaceOk(fig)) return null;
  const rightI = order.indexOf(0);
  const wrongMsg = (i: number) => (i === 1 ? "x₁ und x₂ sind vertauscht: x₂ zeigt nach rechts, x₁ schräg nach vorn." : "Das Vorzeichen von x₁ stimmt nicht: Eine negative x₁-Koordinate liegt hinter der Zeichenebene.");
  const opts = names.map((n, k) => ({ text: `Pfeil ${vm(n)}`, ...(k === rightI ? {} : { message: wrongMsg(order[k]), next: "Lies die drei Koordinaten am Pfeil ab: erst x₁ (schräg), dann x₂ (rechts), dann x₃ (oben).", short: wrongMsg(order[k]) }) }));
  const s2 = step("Alle drei Pfeile beginnen im Ursprung. Welcher Pfeil gehört zu v?", [mt(`\\vec{v}=${texVec(v)}`), fig, choiceOf0(opts, rightI)], `v=${colTxt(v)}. Welcher Pfeil zeigt bei x₁ schräg nach vorn, bei x₂ nach rechts und bei x₃ nach oben?`, opts[rightI].text, [W("Koordinaten prüfen", "Nur ein Pfeil passt zu allen drei Komponenten.", `\\vec{v}=${texVec(v)}`)]);
  s2.worked = [...(s2.worked ?? []), Wfig("Skizze", "Im Schrägbild zeigt x₁ schräg nach vorn, x₂ nach rechts und x₃ nach oben.", fig)];
  return { intro: [mt(`\\vec{v}=${texVec(v)},\\quad ${texPt("B", B)}`)], steps: [s1, s2], context: "pfeile3" };
}
reg("vek-pfeile", pfeilLv1, pfeilLv2, pfeilLv3);

// ===========================================================================
// 2. raum-koord-ablesen (Kästchenregel)

const KAESTCHEN = "Die x₁-Achse ist verkürzt gezeichnet: 1 LE auf x₁ geht im Bild 0,5 LE nach links und 0,5 LE nach unten, 1 LE auf x₂ geht 1 LE nach rechts, 1 LE auf x₃ 1 LE nach oben.";
const HINWEIS1 = "Die gestrichelten Wege führen vom Ursprung zum Punkt P. Die x₁-Achse ist verkürzt gezeichnet: Sie zeigt schräg nach vorn.";
const dirTxt = (k: number, x: number) => k === 0 ? (x > 0 ? "nach vorn (in x₁-Richtung)" : "nach hinten (gegen die x₁-Richtung)") : k === 1 ? (x > 0 ? "nach rechts" : "nach links") : x > 0 ? "nach oben" : "nach unten";

/** Punkte ablesen: Gitter in der x₁x₂-Ebene und Weg O → x₁ → x₂ → x₃ je Punkt; der taskKey bleibt der der früheren Zeichnung (keyAs) */
const mitHilfslinien = (fig: Coord3Content): Coord3Content => ({ ...fig, guides: "path", grid: true, keyAs: [fig] });

function koordLv1(rng: Rng): Draft | null {
  const k0 = randInt(rng, 0, 2);
  const P: V3 = [0, 0, 0];
  for (let i = 0; i < 3; i++) if (i !== k0) P[i] = randInt(rng, -3, 5);
  if (P.some((x, i) => i !== k0 && x === 0)) return null;
  const fig = space({ points: [{ at: P, label: "P", guides: "path" }] });
  if (!spaceOk(fig)) return null;
  const stepFor = (k: number) => {
    const others = [0, 1, 2].filter((j) => j !== k && P[j] !== 0);
    const wrongs = [];
    for (const j of others) wrongs.push(pm(P[j], `Das ist der Weg in ${AX[j]}-Richtung. ${k === 0 ? "Die x₁-Achse zeigt schräg nach vorn." : `Die ${AX[k]}-Achse ${k === 1 ? "zeigt nach rechts" : "zeigt nach oben"}.`}`, "Jeder Weg läuft parallel zu genau einer Achse.", `Der Weg in ${AX[k]}-Richtung ist parallel zur ${AX[k]}-Achse.`, 0, undefined, "koord.vertauscht"));
    if (P[k] !== 0) wrongs.push(pm(-P[k], k === 0 ? "Nach hinten (gegen die x₁-Richtung) ist negativ, nach vorn positiv." : k === 1 ? "Nach links (gegen die x₂-Richtung) ist negativ." : "Nach unten (gegen die x₃-Richtung) ist negativ.", "Das Vorzeichen zeigt, ob der Weg in oder gegen die Achsenrichtung geht.", "Prüfe die Richtung des Weges.", 0, undefined, "koord.vorzeichen"));
    return step(`Lies die ${AX[k]}-Koordinate von P ab.`, [fig, mx().t(`${AX[k].replace("₁", "_{1}").replace("₂", "_{2}").replace("₃", "_{3}")}=`).num(P[k], wrongs, { width: 3 }).done()], k === 0 ? "Zähle die Einheiten auf der schräg nach vorn zeigenden Achse an den Einheitsstrichen." : `Zähle die Einheiten parallel zur ${AX[k]}-Achse; 1 LE ist ein Einheitsstrich.`, P[k] === 0 ? `In ${AX[k]}-Richtung geht der Weg nicht weiter: ${AX[k]} = 0.` : `Der Weg geht ${Math.abs(P[k])} ${Math.abs(P[k]) === 1 ? "Einheit" : "Einheiten"} ${dirTxt(k, P[k])}: ${AX[k]} = ${fm(P[k])}.`, [W(`${AX[k]}-Koordinate`, P[k] === 0 ? `In ${AX[k]}-Richtung geht der Weg nicht weiter: ${AX[k]} = 0.` : `Der Weg geht ${Math.abs(P[k])} LE ${dirTxt(k, P[k])}: ${AX[k]} = ${fm(P[k])}.`, `${AX[k].replace("₁", "_{1}").replace("₂", "_{2}").replace("₃", "_{3}")}=${tn(P[k])}`)]);
  };
  const parts = [0, 1, 2].map(stepFor);
  const worked = [Wfig("Skizze", "Die gestrichelten Wege führen vom Ursprung zu P: erst x₁ (schräg nach vorn), dann x₂ (nach rechts), dann x₃ (nach oben).", fig), ...parts.flatMap((x) => x.worked ?? [])];
  const one = step("Lies die drei Koordinaten von P ab.", [fig, ...parts.map((x) => x.content[1])], "Zähle für jede Achse die Einheiten parallel zu ihr; 1 LE ist ein Einheitsstrich. Die x₁-Achse zeigt schräg nach vorn.", parts.map((x) => x.explanation).join(" "), worked);
  return { intro: [{ t: "text", parts: [HINWEIS1] }], steps: [one], context: `koord1-null${k0 + 1}` };
}

function koordLv2(rng: Rng): Draft | null {
  if (coin(rng)) {
    // Zuordnen: drei Punkte im Bild ↔ vier Koordinatentripel
    const mkP = (): V3 => [randInt(rng, -3, 4), randInt(rng, -3, 4), randInt(rng, 0, 4)];
    const pts = [mkP(), mkP(), mkP()];
    const trap: V3 = [pts[0][1], pts[0][0], pts[0][2]];
    const all = [...pts, trap];
    const projKey = (p: V3) => project3(p).map((x) => x.toFixed(3)).join();
    if (new Set(all.map(projKey)).size < 4 || new Set(all.map((p) => p.join())).size < 4) return null;
    const plain = space({ points: pts.map((p, i) => ({ at: p, label: ["A", "B", "C"][i] })) });
    if (!spaceOk(plain)) return null;
    const fig = mitHilfslinien(plain);
    const order = shuffle(rng, [0, 1, 2, 3]);
    const right = order.map((i) => `(${all[i].map(fm).join(" | ")})`);
    const answer = [0, 1, 2].map((i) => order.indexOf(i));
    const trapIdx = order.indexOf(3);
    const mistakes = [0, 1, 2].map((l) => ({ left: l, right: trapIdx, message: "Hier sind x₁ und x₂ vertauscht: x₂ zeigt nach rechts, x₁ schräg nach vorn.", next: "Prüfe, in welcher Richtung der Punkt liegt: erst x₁, dann x₂, dann x₃.", short: "x₁ und x₂ vertauscht." }));
    const s = step("Ordne jedem Punkt im Bild seine Koordinaten zu. Ein Tripel bleibt übrig.", [fig, { t: "match", left: ["A", "B", "C"], right, answer, mistakes }], "Prüfe nacheinander x₁ (schräg nach vorn), x₂ (nach rechts) und x₃ (nach oben).", ["A", "B", "C"].map((n, i) => `${n}${right[answer[i]]}`).join(", "), [W("Zuordnen", "Jedes Tripel gehört zu genau einem Punkt; x₁ und x₂ nicht vertauschen.", pts.map((p, i) => texPt(["A", "B", "C"][i], p)).join(",\\quad "))]);
    s.worked = [...(s.worked ?? []), Wfig("Skizze", "Gitter und gestrichelte Wege helfen beim Ablesen: erst x₁ (schräg nach vorn), dann x₂ (nach rechts), dann x₃ (nach oben).", fig)];
    const nNeg = pts.filter((p) => p[0] < 0).length;
    const s2 = step("Bei wie vielen der drei Punkte ist die x₁-Koordinate negativ?", [{ t: "text", parts: ["Anzahl: ", N(nNeg, [pm(nNeg + 1, "Zähle genau: negativ heißt kleiner als 0, die Null zählt nicht mit.", "Eine negative x₁-Koordinate liegt hinter der x₂x₃-Ebene.", "Gehe die drei zugeordneten Tripel durch.", 0, undefined, "koord.zaehlen")], { width: 3 })] }], "Gehe die drei Tripel durch: Welche haben x₁ < 0?", String(nNeg), [W("Zählen", "Nur Tripel mit negativer erster Koordinate zählen.", pts.map((p, i) => `${["A", "B", "C"][i]}:\ x_{1}=${tn(p[0])}`).join(",\\quad "))]);
    return { intro: [{ t: "text", parts: [KAESTCHEN] }], steps: [s, s2], context: "koord2-zuordnen" };
  }
  const Q: V3 = [randInt(rng, -3, 4), randInt(rng, -3, 4), randInt(rng, -1, 4)];
  if (Q[0] === 0 || Q[1] === Q[0] || Q[1] === 0 || Q[2] === 0) return null;
  const fig = space({ points: [{ at: Q, label: "Q", guides: "box" }] });
  if (!spaceOk(fig)) return null;
  const right = Q[0] > 0 ? "nach vorn (x₁ > 0)" : "nach hinten (x₁ < 0)";
  const wrong = Q[0] > 0 ? "nach hinten (x₁ < 0)" : "nach vorn (x₁ > 0)";
  const s1 = step("In welche Richtung liegt Q auf der x₁-Achse?", [fig, choiceOf(rng, right, [{ text: wrong, message: Q[0] > 0 ? "Der Weg in x₁-Richtung führt nach vorn: Punkte vor der x₂x₃-Ebene haben x₁ > 0." : "Hinter der x₂x₃-Ebene ist x₁ negativ.", next: "Folge der gestrichelten Kante, die schräg verläuft.", short: "Vor der Ebene x₁ > 0, dahinter x₁ < 0." }])], "Folge dem schrägen Weg vom Ursprung: Zeigt er zur Zeichnerin hin oder weg?", right, [W("Richtung", Q[0] > 0 ? "Der schräge Weg führt vom Ursprung nach vorn (links unten): x₁ ist positiv." : "Der schräge Weg führt vom Ursprung nach hinten (rechts oben): x₁ ist negativ.", `x_{1}${Q[0] > 0 ? ">" : "<"}0`)]);
  const s2 = step("Gib die Koordinaten von Q an.", [fig, ptInput(Q, { name: "Q", wrongs: [{ v: [Math.abs(Q[0]), Q[1], Q[2]], message: "Die x₁-Koordinate ist negativ: Q liegt hinter der x₂x₃-Ebene.", next: "Beachte die Richtung des schrägen Weges." }, { v: [Q[1], Q[0], Q[2]], message: "x₁ und x₂ sind vertauscht: x₂ zeigt nach rechts, x₁ schräg nach vorn.", next: "Lies erst den schrägen Weg (x₁), dann den waagerechten (x₂)." }].filter((w) => !(Q[0] > 0 && w.v[0] === Q[0])) })], "Lies die drei Wege nacheinander ab: schräg (x₁), nach rechts (x₂), nach oben (x₃).", `Q(${Q.map(fm).join(" | ")})`, [W("Koordinaten ablesen", `${Math.abs(Q[0])} LE ${dirTxt(0, Q[0])}, ${Math.abs(Q[1])} LE ${dirTxt(1, Q[1])}, ${Math.abs(Q[2])} LE ${dirTxt(2, Q[2])}.`, texPt("Q", Q))]);
  s2.worked = [...(s2.worked ?? []), Wfig("Skizze", "Im Schrägbild zeigt der gestrichelte Weg x₁ schräg nach vorn, x₂ nach rechts und x₃ nach oben.", fig)];
  return { intro: [{ t: "text", parts: [KAESTCHEN] }], steps: [s1, s2], context: "koord2-ablesen" };
}

function koordLv3(rng: Rng): Draft | null {
  if (coin(rng)) {
    // Punkte fallen im Bild zusammen: B = A + k·(2 | 1 | 1)
    const A: V3 = [randInt(rng, -2, 4), randInt(rng, -2, 4), randInt(rng, 0, 4)];
    const ks = [-2, -1, 1, 2, 3];
    const nRight = randInt(rng, 2, 4);
    const kRight = shuffle(rng, ks).slice(0, nRight);
    const rightPts = kRight.map((k) => addV(A, mulV([2, 1, 1], k)));
    const wrongCand: V3[] = [addV(A, [2, 1, 0]), addV(A, [2, 0, 1]), addV(A, [1, 1, 1]), addV(A, [4, 2, 1]), addV(A, [2, 2, 1]), addV(A, [1, 1, 0]), addV(A, [-2, 1, 1]), addV(A, [4, 1, 2])];
    const projKey = (p: V3) => project3(p).map((x) => x.toFixed(3)).join();
    const wrongs = shuffle(rng, wrongCand.filter((p) => projKey(p) !== projKey(A))).slice(0, 6 - nRight);
    const all = shuffle(rng, [...rightPts.map((p) => ({ p, r: true })), ...wrongs.map((p) => ({ p, r: false }))]);
    if (new Set(all.map((x) => x.p.join())).size < all.length || all.some((x) => x.p.join() === A.join())) return null;
    if (all.some((x) => x.p.some((c) => Math.abs(c) > 8))) return null;
    const fig = space({ points: [{ at: A, label: "A, B" }], axes: { pos: [7, 7, 7], neg: [3, 4, 3] } });
    if (!spaceOk(fig)) return null;
    const opts = all.map((x) => ({
      text: `B(${x.p.map(fm).join(" | ")})`,
      message: x.r ? "Auch dieser Punkt liegt im Bild auf A: Ein Weg von 2 LE in x₁-Richtung gleicht 1 LE nach rechts und 1 LE nach oben aus." : "Dieser Punkt liegt im Bild nicht auf A: Prüfe, ob sich die Wege nach links/unten und nach rechts/oben aufheben.",
      next: "Der Weg von A nach B muss im Bild die Länge 0 haben.",
    }));
    const rightIdx = all.map((x, i) => (x.r ? i : -1)).filter((i) => i >= 0);
    const s = step("Im Bild liegen A und B auf demselben Bildpunkt. Welche Koordinaten kann B haben? Wähle alle.", [mt(texPt("A", A)), fig, multiFixed(opts, rightIdx)], "Wie weit wandert der Bildpunkt, wenn du 1 LE in x₁-Richtung gehst? Und bei x₂ und x₃?", rightIdx.map((i) => opts[i].text).join(", "), [
      W("Verkürzung", "1 LE auf x₁ geht im Bild 0,5 LE nach links und 0,5 LE nach unten; 1 LE auf x₂ geht 1 LE nach rechts; 1 LE auf x₃ geht 1 LE nach oben.", `\\text{x}_{1}:\\ \\leftarrow 1,\\ \\downarrow 1\\quad \\text{x}_{2}:\\ \\rightarrow 2\\quad \\text{x}_{3}:\\ \\uparrow 2`),
      W("Aufheben", "2 LE in x₁-Richtung: 1 LE nach links und 1 LE nach unten. 1 LE in x₂-Richtung: 1 LE nach rechts, 1 LE in x₃-Richtung: 1 LE nach oben. Zusammen: gleicher Bildpunkt.", `\\overrightarrow{AB}=k\\cdot\\begin{pmatrix}2\\\\1\\\\1\\end{pmatrix}`),
      W("Die richtigen Punkte", `Für k = ${kRight.sort((a, b) => a - b).join(", ")}.`, kRight.sort((a, b) => a - b).map((k) => texPt("B", addV(A, mulV([2, 1, 1], k)))).join(",\\quad ")),
    ]);
    s.worked = [...(s.worked ?? []), Wfig("Skizze", "A und B liegen auf demselben Bildpunkt: Der Weg 2 LE in x₁-Richtung wird durch 1 LE in x₂- und x₃-Richtung ausgeglichen.", fig)];
    return { intro: [{ t: "text", parts: [KAESTCHEN] }], steps: [s], context: "koord3-zusammen" };
  }
  // Bild zu Koordinaten wählen: drei Punkte im selben Bild
  const P: V3 = [randInt(rng, 1, 4), randInt(rng, 1, 4), randInt(rng, 1, 3)];
  if (new Set(P).size < 3) return null;
  const cand: V3[] = [P, [P[1], P[0], P[2]], [-P[0], P[1], P[2]]];
  const projKey = (p: V3) => project3(p).map((x) => x.toFixed(3)).join();
  if (new Set(cand.map(projKey)).size < 3) return null;
  const order = shuffle(rng, [0, 1, 2]);
  const names = ["A", "B", "C"];
  const plain = space({ points: order.map((ci, k) => ({ at: cand[ci], label: names[k] })) });
  if (!spaceOk(plain)) return null;
  const fig = mitHilfslinien(plain);
  const rightI = order.indexOf(0);
  const msg = (ci: number) => (ci === 1 ? "x₁ und x₂ sind vertauscht: x₂ ist die Achse nach rechts." : "Das Vorzeichen von x₁ stimmt nicht: Eine negative x₁-Koordinate liegt hinter der Zeichenebene.");
  const opts = names.map((n, k) => ({ text: `Punkt ${n}`, ...(k === rightI ? {} : { message: msg(order[k]), next: "Prüfe nacheinander x₁ (schräg), x₂ (rechts), x₃ (oben).", short: msg(order[k]) }) }));
  const s = step(`Welcher Punkt im Bild hat die Koordinaten (${P.map(fm).join(" | ")})?`, [{ t: "text", parts: [KAESTCHEN] }, fig, choiceOf0(opts, rightI)], "Prüfe nacheinander: x₁ (schräg nach vorn), x₂ (nach rechts), x₃ (nach oben).", opts[rightI].text, [W("Koordinaten prüfen", "Nur ein Punkt passt zu allen drei Koordinaten.", texPt("P", P))]);
  s.worked = [...(s.worked ?? []), Wfig("Skizze", "Hilfslinien und Gitter im Schrägbild: x₁ schräg nach vorn, x₂ nach rechts, x₃ nach oben.", fig)];
  return { steps: [s], context: "koord3-bild" };
}
reg("raum-koord-ablesen", koordLv1, koordLv2, koordLv3);
