// Jahrgang 12/13 · Kapitel 6.1 (Datei k12-k6a): ebene-nk-normalenvektor, ebene-nk-normalengleichung, ebene-nk-zu-koord, ebene-koord-zu-nk.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.1.

import type { BlockDef, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  W, regIn, txtPl, planeGiven, texVec, texPl, texNormalForm, texPt, texCrossNum, texDotBr, mt, mx, text, vecInput, kgInput, multiOf, tn, tp, cl, pick, coin, randInt, randV, shuffle, step,
  fracParts, addV, subV, mulV, dotV, crossV, isZeroV, gcdV, primitiveVec, plFromNormal, anyPoint, spannPair, onPl, retry, pm, type Pl, type V3, type Wrong, CTX6,
} from "./util-k12-k6";
import { AX, SUBS, mixChoice, D$, vOpt, randPl6, dotWrongs, dotLineV, vT, type NFWrong } from "./util-k12-k6a";

export const nkBlocks: BlockDef[] = [];
const reg = regIn(nkBlocks);

const intro2 = (P: V3, n: V3, unit?: string) => mt(`${texPt("P", P, { unit })},\\qquad\\vec{n}=${texVec(n)}`);

// ===========================================================================
// 1. ebene-nk-normalenvektor

/** verschobene Koeffizienten: je betroffenem Feld eine eigene Karte, damit die Begründung zum Feld passt */
function shiftZeroWrongs(n: V3): Wrong[] {
  const nz = [0, 1, 2].filter((i) => n[i] !== 0);
  if (nz.length === 3) return [];
  const rule = "n = (Koeffizient von x₁ | x₂ | x₃); fehlt eine Variable, steht dort 0.";
  const base = { why: `Der Normalenvektor liest die Koeffizienten in der Reihenfolge x₁, x₂, x₃; fehlt eine Variable, steht an ihrer Stelle 0.`, tag: "Koeffizient verschoben", rule, short: "n liest die Koeffizienten zeilenweise: x₁, x₂, x₃.", next: "Prüfe Stelle für Stelle: Welche Zahl steht vor welcher Variablen?" };
  const out: Wrong[] = [];
  for (const i of [0, 1, 2]) {
    const val = nz[i] === undefined ? 0 : n[nz[i]];
    if (val === n[i]) continue;
    const v: V3 = [...n] as V3;
    v[i] = val;
    const message = n[i] === 0
      ? `x${SUBS[i]} kommt in der Gleichung nicht vor; an dieser Stelle steht im Normalenvektor eine 0.`
      : val === 0
        ? `x${SUBS[i]} kommt in der Gleichung vor: Die Zahl gehört an die ${["erste", "zweite", "dritte"][i]} Stelle, nicht ans Ende.`
        : `Das ist die Zahl vor x${SUBS[nz[i]]}: Jede Zahl gehört zu der Variablen, vor der sie steht.`;
    out.push({ v, message, ...base } as Wrong);
  }
  return out;
}
function nvL1(rng: Rng): Draft | null {
  const variant = pick(rng, ["koord", "koord", "normal"] as const);
  const E = randPl6(rng, { nMax: 5, zeros: 1, dLo: -12, dHi: 12 });
  const n = E.n;
  const z = n.findIndex((x) => x === 0);
  const wrongs: Wrong[] = [];
  let given;
  let p: V3 | undefined;
  if (variant === "koord") {
    given = mt(texPl(E));
    wrongs.push(...shiftZeroWrongs(n));
    wrongs.push({ v: [n[0], n[1], E.d], message: "Die Zahl rechts vom Gleichheitszeichen gehört nicht zum Normalenvektor.", why: "Der Normalenvektor besteht nur aus den Koeffizienten der linken Seite; d steht rechts der Gleichung.", tag: "d im Vektor", short: "Rechts vom Gleichheitszeichen steht d – es gehört nicht in n.", next: "Lies nur die Zahlen vor x₁, x₂, x₃ ab." });
  } else {
    p = randV(rng, -4, 5);
    given = mt(texNormalForm(p, n, { name: "E" }));
    wrongs.push({ v: p, message: "Das ist der Stützvektor (Ortsvektor eines Punktes der Ebene). Der Normalenvektor steht hinter der Klammer.", why: "In der Normalengleichung (x − p) · n = 0 steht p in der Klammer; der Normalenvektor n steht dahinter.", tag: "Stützvektor", short: "Der Normalenvektor steht hinter der Klammer.", next: "Lies den Vektor ab, der mit dem Klammerausdruck multipliziert wird." });
  }
  const hint = variant === "koord"
    ? z >= 0
      ? `Lies in $${texPl(E)}$ die Koeffizienten in der Reihenfolge x₁, x₂, x₃ ab. Was trägst du an der Stelle von ${AX[z]} ein?`
      : `Welche drei Zahlen stehen in $${texPl(E)}$ vor $x_1$, $x_2$ und $x_3$?`
    : `In $${texNormalForm(p!, n)}$ steht der Normalenvektor hinter der Klammer. Welcher Vektor wird mit $\\left(\\vec{x}-\\vec{p}\\right)$ multipliziert?`;
  const s1 = step("Gib einen Normalenvektor von E an.", [given, vecInput(n, { lead: "\\vec{n}=", rule: { is: "collinear", to: [...n] }, wrongs })], hint, `Normalenvektor ${vT(n)}`, [
    variant === "koord"
      ? W("Koeffizienten ablesen", `Die Zahlen vor x₁, x₂ und x₃ bilden den Normalenvektor${z >= 0 ? `; ${AX[z]} fehlt, also steht dort eine 0` : ""}.`, `${texPl(E)}\\ \\Rightarrow\\ \\vec{n}=${texVec(n)}`)
      : W("Normalenvektor ablesen", "In (x − p) · n = 0 steht n hinter der Klammer.", `${texNormalForm([1, 1, 1], n)}\\ \\Rightarrow\\ \\vec{n}=${texVec(n)}`),
  ]);
  return { intro: [], steps: [s1], context: `nv1-${variant}-${z >= 0 ? "z" : "n"}` };
}

const facT = (r: number): string => { const f = fracParts(r); return f ? (r < 0 ? `\\left(-\\frac{${f[0]}}{${f[1]}}\\right)` : `\\frac{${f[0]}}{${f[1]}}`) : tp(r); };
function nvL2(rng: Rng): Draft | null {
  const m = retry(() => { const v = randV(rng, -3, 3, { maxZeros: 1 }); return !isZeroV(v) && gcdV(v) === 1 && v.find((x) => x !== 0)! > 0 ? v : null; });
  const k = pick(rng, [2, -2, 3, -3]);
  const n = mulV(m, k);
  const d = retry(() => { const x = randInt(rng, -12, 12); return x !== 0 ? x : null; });
  const E: Pl = { n, d };
  const rightPool = [m, mulV(m, -1), n, mulV(n, -1), mulV(m, Math.abs(k) === 2 ? 3 : 2)].filter((v, i, a) => a.findIndex((x) => x.join() === v.join()) === i);
  const rc = 2 + (coin(rng) ? 1 : 0);
  const rights = shuffle(rng, rightPool).slice(0, rc);
  const wrongs: { text: string; message: string; why?: string; next?: string; short?: string }[] = [];
  const wrongSet = new Set<string>();
  const addW = (v: V3, message: string, why: string, short: string, next: string) => {
    if (isZeroV(crossV(v, n)) || wrongSet.has(v.join()) || rights.some((r) => r.join() === v.join())) return;
    wrongSet.add(v.join());
    wrongs.push({ text: vOpt(v), message, why, short, next });
  };
  for (let tries = 0; tries < 40 && wrongs.length < 5 - rc; tries++) {
    const t = randInt(rng, 0, 2);
    if (t === 0) { const i = randInt(rng, 0, 2); const v = [...n] as V3; v[i] = cl(v[i] + pick(rng, [-2, -1, 1, 2])); addW(v, "Hier passt der Faktor nicht zu allen drei Komponenten.", "Ein Vielfaches entsteht nur, wenn alle drei Komponenten mit derselben Zahl multipliziert werden.", "Alle drei Komponenten mit demselben Faktor multiplizieren.", "Vergleiche die Verhältnisse der drei Komponenten."); }
    else if (t === 1) addW([n[0], n[1], d], "Die Zahl rechts vom Gleichheitszeichen gehört nicht zum Normalenvektor.", "Der Normalenvektor besteht nur aus den Koeffizienten der linken Seite; d steht rechts.", "Rechts vom Gleichheitszeichen steht d – es gehört nicht in n.", "Lies nur die Zahlen vor x₁, x₂, x₃ ab.");
    else { const v: V3 = [n[1], n[0], n[2]]; addW(v, "Die Komponenten stehen in anderer Reihenfolge: Das ist kein Vielfaches.", "Beim Multiplizieren mit einer Zahl bleibt die Reihenfolge der Komponenten erhalten.", "Komponenten nicht vertauschen: dieselbe Zahl an dieselbe Stelle.", "Vergleiche Komponente für Komponente mit dem Normalenvektor."); }
  }
  if (wrongs.length < 5 - rc) return null;
  const choice = multiOf(rng,
    rights.map((v) => ({ text: vOpt(v), message: "Das ist ein Vielfaches des Normalenvektors und damit selbst ein Normalenvektor.", why: "Jedes Vielfache ≠ o eines Normalenvektors steht ebenfalls senkrecht auf der Ebene.", short: "Auch dieses Vielfache ist ein Normalenvektor." })),
    wrongs);
  const s1 = step("Welche Vektoren sind Normalenvektoren von E?", [mt(texPl(E)), choice], `Prüfe jede Option: Entsteht sie aus ${vT(n)} durch Multiplikation aller drei Komponenten mit derselben Zahl?`, "Normalenvektoren sind genau die Vielfachen (≠ 0) von " + vT(n), [
    W("Normalenvektor", "Aus den Zahlen vor x₁, x₂, x₃.", `\\vec{n}=${texVec(n)}`),
    W("Vielfache prüfen", "Jedes Vielfache ≠ o ist wieder ein Normalenvektor.", `\\begin{aligned}${rights.map((r) => `${texVec(r)}&=${facT(cl(r.find((x) => x !== 0)! / n.find((x) => x !== 0)!))}\\cdot ${texVec(n)}`).join("\\\\")}\\end{aligned}`),
  ]);
  const nvFi = n.findIndex((x) => x !== 0);
  s1.hintRetry = `Teile bei einer Option die ${AX[nvFi]}-Komponente durch $${tn(n[nvFi])}$. Mit dem Ergebnis prüfst du die beiden anderen Komponenten der Option.`;
  const mWr: Wrong[] = [{ v: mulV(m, -1), message: "Die erste Zahl soll positiv sein: Multipliziere mit −1." }, { v: n, message: "Noch nicht vollständig gekürzt: Teile durch den gemeinsamen Teiler." }];
  const s2 = step("Gib einen Normalenvektor mit kleinsten ganzen Zahlen an. Die erste Zahl (ungleich 0) soll positiv sein.", [mt(texPl(E)), vecInput(m, { lead: "\\vec{n}=", wrongs: mWr })], `Welche gemeinsame Zahl steckt in allen drei Komponenten von ${vT(n)}? Teile jede Komponente durch sie.`, `Normalenvektor ${vT(m)}`, [
    W("Gemeinsamer Teiler", `Alle Zahlen in ${vT(n)} haben den gemeinsamen Teiler ${Math.abs(k)}.`, `\\vec{n}=${texVec(n)}=${tp(k)}\\cdot ${texVec(m)}`),
    W("Vorzeichen", "Die erste Zahl ungleich 0 soll positiv sein.", `\\vec{n}=${texVec(m)}`),
  ]);
  s2.hintRetry = `Beginne bei der ersten Zahl ungleich 0 und teile sie durch $${tp(k)}$. Die anderen beiden Zahlen teilst du durch dieselbe Zahl.`;
  return { intro: [], steps: [s1, s2], context: "nv2" };
}

function nvL3(rng: Rng): Draft | null {
  const u = randV(rng, -3, 3, { maxZeros: 1 }), w = randV(rng, -3, 3, { maxZeros: 1 });
  const nRaw = crossV(u, w);
  if (isZeroV(u) || isZeroV(w) || isZeroV(nRaw) || nRaw.some((x) => Math.abs(x) > 9)) return null;
  const n = primitiveVec(nRaw);
  const p = randV(rng, -3, 5);
  const wrongs: { text: string; message: string; why?: string; next?: string; short?: string }[] = [];
  const seen = new Set<string>();
  const addW = (v: V3, message: string, why: string, short: string) => { if (isZeroV(v) || seen.has(v.join()) || [n, mulV(n, -1), nRaw, mulV(nRaw, -1)].some((r) => r.join() === v.join())) return; seen.add(v.join()); wrongs.push({ text: vOpt(v), message, why, short }); };
  addW(u, "Das ist ein Spannvektor: Er liegt in der Ebene und steht nicht senkrecht auf ihr.", "Ein Normalenvektor steht auf beiden Spannvektoren senkrecht; ein Spannvektor liegt selbst in der Ebene.", "n muss auf u und w senkrecht stehen, nicht in der Ebene liegen.");
  if (p.join() !== u.join()) addW(p, "Das ist der Stützvektor (Ortsvektor eines Punktes der Ebene), er hat mit der Richtung der Ebene nichts zu tun.", "Der Stützvektor legt nur die Lage der Ebene fest, nicht ihre Richtung.", "Ein Richtungsvektor muss n · u = 0 erfüllen.");
  // senkrecht nur auf einem Spannvektor
  for (let tries = 0; tries < 30 && wrongs.length < 3; tries++) {
    const t = randV(rng, -2, 2);
    const o = primitiveVec(crossV(coin(rng) ? w : u, t));
    if (isZeroV(o) || o.some((x) => Math.abs(x) > 9)) continue;
    const du = dotV(o, u), dw = dotV(o, w);
    if (du === 0 && dw !== 0) addW(o, `Das Skalarprodukt mit dem zweiten Spannvektor ist ${tn(dw)}, nicht 0: Dieser Vektor steht nur auf dem ersten senkrecht.`, "Für einen Normalenvektor muss das Skalarprodukt mit beiden Spannvektoren 0 sein.", "Prüfe die Skalarprodukte mit u und mit w.");
    else if (dw === 0 && du !== 0) addW(o, `Das Skalarprodukt mit dem ersten Spannvektor ist ${tn(du)}, nicht 0: Dieser Vektor steht nur auf dem zweiten senkrecht.`, "Für einen Normalenvektor muss das Skalarprodukt mit beiden Spannvektoren 0 sein.", "Prüfe die Skalarprodukte mit u und mit w.");
  }
  if (wrongs.length < 3) return null;
  const rights = coin(rng) ? [n, mulV(n, -1)] : [pick(rng, [n, mulV(n, -1)])];
  const sel = multiOf(rng, rights.map((v) => ({ text: vOpt(v), message: "Dieser Vektor steht auf beiden Spannvektoren senkrecht.", why: "Seine Skalarprodukte mit beiden Spannvektoren sind 0.", short: "Dieser Vektor ist ein Normalenvektor." })), wrongs.slice(0, 3));
  const eq = (a: V3, b: V3) => `${texDotBr(a, b)}`;
  const s1 = step("Welche Vektoren stehen auf beiden Spannvektoren senkrecht?", [planeGiven("E", p, u, w), sel], `Prüfe bei jeder Option die Skalarprodukte mit ${vT(u)} und ${vT(w)}. Welche ergeben beide 0?`, "Normalenvektor: Skalarprodukte mit beiden Spannvektoren sind 0", [
    W("Skalarprodukte prüfen", "Beide Skalarprodukte müssen 0 sein.", `\\begin{aligned}\\vec{n}\\cdot\\vec{u}&=${eq(n, u)}\\\\&=${tn(dotV(n, u))}\\\\\\vec{n}\\cdot\\vec{w}&=${eq(n, w)}\\\\&=${tn(dotV(n, w))}\\end{aligned}`),
  ]);
  const s2 = step("Gib einen Normalenvektor von E an.", [planeGiven("E", p, u, w), vecInput(n, { lead: "\\vec{n}=", rule: { is: "orthogonal", to: [[...u], [...w]] } })], `Mit ${vT(u)} und ${vT(w)} entstehen zwei Gleichungen für $n_1, n_2, n_3$. Welche Komponente legst du selbst fest?`, `Normalenvektor ${vT(n)}`, [
    W("Bedingungen", "n muss auf u und auf w senkrecht stehen: zwei Gleichungen, drei Unbekannte, eine Komponente frei wählbar.", `\\begin{aligned}\\text{I}\\quad&${texLhsN(u)}=0\\\\\\text{II}\\quad&${texLhsN(w)}=0\\end{aligned}`),
    W("Probe", "Das Ergebnis erfüllt beide Gleichungen.", `\\begin{aligned}\\vec{n}\\cdot\\vec{u}&=${eq(n, u)}=0\\\\\\vec{n}\\cdot\\vec{w}&=${eq(n, w)}=0\\end{aligned}`),
  ]);
  s2.hintRetry = `Für ${vT(u)} lautet die Gleichung $${texLhsN(u)}=0$. Stelle genauso die Gleichung für ${vT(w)} auf, wähle eine Komponente frei und löse das Gleichungssystem.`;
  return { intro: [], steps: [s2, s1], context: `nv3-${rights.length}` };
}
/** Gleichung u₁n₁ + u₂n₂ + u₃n₃ = 0 (ohne Faktor 1 und Nullen) */
function texLhsN(u: readonly number[]): string {
  let s = "";
  u.forEach((c, i) => { if (c === 0) return; const a = Math.abs(c); const body = `${a === 1 ? "" : tn(a)}n_${i + 1}`; s += s === "" ? (c < 0 ? `-${body}` : body) : `${c < 0 ? "-" : "+"}${body}`; });
  return s;
}
reg("ebene-nk-normalenvektor", nvL1, nvL2, nvL3);

// ===========================================================================
// 2. ebene-nk-normalengleichung

/** vier Formeloptionen zur Normalengleichung */
function eqOptions(rng: Rng, P: V3, n: V3, unit?: string) {
  const right = { text: D$(texNormalForm(P, n, { unit })) };
  const pv = texVec(P, { unit }), nv = texVec(n);
  const wrongs = [
    { text: D$(`\\left(\\vec{x}+${pv}\\right)\\cdot ${nv}=0`), message: "Vor dem Stützvektor steht ein Minus: Der Vektor x − p liegt in der Ebene und steht senkrecht auf n.", why: "Der Verbindungsvektor von p zu x ist x − p, nicht x + p.", short: "(x − p) · n = 0 mit x − p.", next: "Setze p mit Minus in die Klammer." },
    { text: D$(`\\vec{x}\\cdot ${nv}=0`), message: "So geht die Ebene durch den Ursprung. Der gegebene Punkt kommt in der Gleichung nicht vor.", why: "Ohne Stützvektor liegt die Ebene im Ursprung; der gegebene Punkt legt aber eine andere Lage fest.", short: "Der Stützvektor p gehört in die Klammer.", next: "Setze den Ortsvektor von P als Stützvektor ein." },
    { text: D$(`\\left(\\vec{x}-${nv}\\right)\\cdot ${pv}=0`), message: "Stützvektor und Normalenvektor sind vertauscht: Hinter der Klammer steht der Normalenvektor.", why: "In (x − p) · n ist p der Stützvektor eines Punktes der Ebene, n der Normalenvektor.", short: "p vorn, n hinten: (x − p) · n = 0.", next: "Tausche die beiden Vektoren in der Gleichung." },
  ];
  return mixChoice(rng, right, wrongs);
}
function ngLines(P: V3, n: V3, unit?: string) {
  return W("Normalengleichung", "Stützvektor p und Normalenvektor n in (x − p) · n = 0 einsetzen.", texNormalForm(P, n, { name: "E", unit }));
}
const ptHint = (P: V3) => {
  const neg = P.filter((x) => x < 0).length;
  const nz = P.filter((x) => x !== 0).length;
  const count = (n: number, adj: string) => (n === 1 ? `ist genau eine ${adj}` : n === 2 ? `sind genau zwei ${adj}` : `sind alle drei ${adj}`);
  return neg > 0
    ? `Von den drei Koordinaten von P ${count(neg, "negativ")}. Welche Zahlen stehen untereinander im Ortsvektor $\\vec{p}$?`
    : `Von den drei Koordinaten von P ${count(nz, "ungleich 0")}. Welche Zahlen stehen untereinander im Ortsvektor $\\vec{p}$?`;
};
const eqHint = (P: V3) => `Von $\\vec{p}=${vT(P)}$ zu $\\vec{x}$: Wie heißt der Verbindungsvektor, und mit welchem Vektor multiplizierst du ihn?`;
function ngL1(rng: Rng): Draft | null {
  const P = randV(rng, 0, 5), n = randV(rng, -4, 4, { maxZeros: 0 });
  if (isZeroV(P) || P.join() === n.join()) return null;
  const s1 = step("Gib den Ortsvektor von P an.", [intro2(P, n), vecInput(P, { lead: "\\vec{p}=" })], ptHint(P), `p = ${vT(P)}`, [
    W("Ortsvektor", "Die Koordinaten von P stehen untereinander.", `${texPt("P", P)}\\ \\Rightarrow\\ \\vec{p}=${texVec(P)}`),
  ]);
  const s2 = step("Welche Gleichung beschreibt die Ebene E?", [intro2(P, n), eqOptions(rng, P, n)], eqHint(P), "$(\\vec{x}-\\vec{p})\\cdot\\vec{n}=0$", [ngLines(P, n)]);
  return { intro: [], steps: [s1, s2], context: "ng1" };
}
function ngL2(rng: Rng): Draft | null {
  const P = randV(rng, -3, 3, { maxZeros: 1 });
  const n = randV(rng, -4, 4, { minZeros: 1, maxZeros: 1 });
  if (isZeroV(P) || isZeroV(n) || P.every((x) => x >= 0) || P.join() === n.join()) return null;
  const X = randV(rng, -1, 4);
  const XP = subV(X, P);
  if (X.join() === P.join()) return null;
  const s1 = step("Gib den Ortsvektor von P an.", [intro2(P, n), vecInput(P, { lead: "\\vec{p}=" })], ptHint(P), `p = ${vT(P)}`, [
    W("Ortsvektor", "Die Koordinaten von P stehen untereinander.", `${texPt("P", P)}\\ \\Rightarrow\\ \\vec{p}=${texVec(P)}`),
  ]);
  const wr: Wrong[] = [{ v: addV(X, P), message: "Du hast p addiert statt subtrahiert: In der Gleichung steht x − p.", next: "Subtrahiere Zeile für Zeile." }, { v: subV(P, X), message: "Das ist der Gegenvektor: Von x wird p abgezogen, nicht umgekehrt." }];
  const s2 = step(`Berechne den Vektor x − p für den Punkt X(${X.map(cl).join(" | ")}) mit dem Ortsvektor x.`, [intro2(P, n), vecInput(XP, { lead: `\\vec{x}-\\vec{p}=`, wrongs: wr })], `X hat die Koordinaten $(${X.map((x) => String(cl(x)).replace("-", "−")).join(" | ")})$, P die Koordinaten $(${P.map((x) => String(cl(x)).replace("-", "−")).join(" | ")})$. Welche Zahl ziehst du in jeder Zeile ab?`, `$\\vec{x}-\\vec{p}=${texVec(XP)}$`, [
    W("Zeilenweise subtrahieren", "Jede Koordinate von X minus die von P (negative Zahlen in Klammern).", `\\vec{x}-\\vec{p}=${texVec(X)}-${texVec(P)}=${mCol(X, P)}=${texVec(XP)}`),
  ]);
  s2.hintRetry = `In der ersten Zeile rechnest du $${tp(X[0])}-${tp(P[0])}$; ziehe in den anderen beiden Zeilen genauso ab.`;
  const s3 = step("Welche Gleichung beschreibt die Ebene E?", [intro2(P, n), eqOptions(rng, P, n)], eqHint(P), "$(\\vec{x}-\\vec{p})\\cdot\\vec{n}=0$", [ngLines(P, n)]);
  return { intro: [], steps: [s1, s2, s3], context: "ng2" };
}
const mCol = (a: readonly number[], b: readonly number[]) => `\\begin{pmatrix}${a.map((x, i) => `${tn(x)}-${tp(b[i])}`).join("\\\\")}\\end{pmatrix}`;

const SACH_ZEILEN: { who: string; ev: () => string; axes: string }[] = [
  { who: "solar", ev: () => `Ein Solarmodul liegt auf einem Dach. Zwei Kanten des Moduls verlaufen in Richtung u und w; ein Eckpunkt ist P. Alle Koordinaten sind in m angegeben.`, axes: "" },
  { who: "glas", ev: () => `Eine Glasscheibe in einer Fassade wird von zwei Kanten mit den Richtungen u und w begrenzt; ein Eckpunkt ist P. Alle Koordinaten sind in m angegeben.`, axes: "" },
  { who: "zelt", ev: () => `Eine Zeltwand ist ein ebenes Stück Plane. Zwei Kanten verlaufen in Richtung u und w; ein Eckpunkt ist P. Alle Koordinaten sind in m angegeben.`, axes: "" },
  { who: "spiegel", ev: () => `Ein ebener Spiegel hängt schräg im Raum. Zwei Kanten verlaufen in Richtung u und w; ein Eckpunkt ist P. Alle Koordinaten sind in m angegeben.`, axes: "" },
];
function ngL3(rng: Rng): Draft | null {
  return coin(rng) ? ngUrsprung(rng) : ngSach(rng);
}
function ngUrsprung(rng: Rng): Draft | null {
  {
    // Ebene durch den Ursprung
    const n = randV(rng, -4, 4, { maxZeros: 1 });
    if (isZeroV(n)) return null;
    const nv = texVec(n);
    const right = { text: D$(`\\vec{x}\\cdot ${nv}=0`) };
    const wrongs = [
      { text: D$(`\\vec{x}-${nv}=\\vec{o}`), message: "Das beschreibt nur einen Punkt, den mit dem Ortsvektor n, keine Ebene.", why: "Eine Normalengleichung braucht ein Skalarprodukt; die Differenz allein legt keinen Punktvorrat fest.", short: "Mit dem Ursprung als Stützvektor: x · n = 0.", next: "Die Klammer muss mit n multipliziert werden." },
      { text: D$(`\\left(\\vec{x}-${nv}\\right)\\cdot ${nv}=0`), message: "Diese Ebene geht durch den Endpunkt von n, nicht durch den Ursprung.", why: "Der Stützvektor in der Klammer bestimmt, welcher Punkt der Ebene in der Gleichung steht.", short: "Stützvektor ist o: x · n = 0.", next: "Setze den Nullvektor als Stützvektor ein." },
      { text: D$(`\\vec{x}\\cdot ${nv}=1`), message: "Der Ursprung muss die Gleichung erfüllen: Mit x = o ergibt das Skalarprodukt 0, nicht 1.", why: "Setzt man den Ursprung ein, muss die Gleichung stimmen.", short: "Rechte Seite 0: x · n = 0.", next: "Prüfe die Gleichung mit dem Ursprung." },
    ];
    const E = plFromNormal(n, [0, 0, 0]);
    const given = text(`Die Ebene E enthält den Ursprung O und hat den Normalenvektor n = ${vT(n)}.`);
    const s1 = step("Welche Gleichung beschreibt die Ebene E?", [given, mixChoice(rng, right, wrongs)], `Mit $\\vec{n}=${vT(n)}$ und dem Ursprung als Stützpunkt: Was bleibt in $\\left(\\vec{x}-\\vec{o}\\right)\\cdot\\vec{n}=0$ von der Klammer?`, "x · n = 0", [
      W("Stützvektor", "Der Ursprung hat den Ortsvektor o; die Klammer x − o ist einfach x.", `\\left(\\vec{x}-\\vec{o}\\right)\\cdot ${nv}=0\\ \\Rightarrow\\ \\vec{x}\\cdot ${nv}=0`),
    ]);
    const s2 = step("Gib die Koordinatengleichung von E an.", [given, kgInput(E, { is: "sameAs", n: [...n], d: 0 })], `Schreibe $\\vec{x}\\cdot${vT(n)}$ komponentenweise aus. Was ergibt die rechte Seite mit dem Ursprung als Stützpunkt?`, txtPl(E), [
      W("Koordinatengleichung", "x · n = 0 komponentenweise.", `\\begin{aligned}${texVec(n)}\\cdot\\begin{pmatrix}x_1\\\\x_2\\\\x_3\\end{pmatrix}&=0\\\\\\Rightarrow\\ &${texPl(E)}\\end{aligned}`),
    ]);
    const fiU = n.findIndex((x) => x !== 0);
    s2.hintRetry = `Beginne links mit $${tn(n[fiU])}x_${fiU + 1}$. Rechts steht 0, weil der Ursprung in E liegt.`;
    return { intro: [], steps: [s1, s2], context: "ng3-ursprung" };
  }
}
function ngSach(rng: Rng): Draft | null {
  // Sachtext: Welcher Vektor ist Normalenvektor, dann Gleichung
  const u = randV(rng, -3, 3, { maxZeros: 1 }), w = randV(rng, -3, 3, { maxZeros: 1 });
  const nRaw = crossV(u, w);
  if (isZeroV(u) || isZeroV(w) || isZeroV(nRaw) || nRaw.some((x) => Math.abs(x) > 8)) return null;
  const n = primitiveVec(nRaw);
  const P = randV(rng, 1, 6);
  const z = pick(rng, SACH_ZEILEN);
  const sun = retry(() => { const v = randV(rng, -3, 3); return !isZeroV(v) && isZeroV(crossV(v, n)) === false && dotV(v, u) !== 0 && dotV(v, w) !== 0 ? v : null; });
  const sum = addV(u, w);
  const cands: { v: V3; msg: string; why?: string; short?: string }[] = [
    { v: n, msg: "" },
    { v: sun, msg: `Mit der ersten Kante ergibt das Skalarprodukt ${tn(dotV(sun, u))}, nicht 0.`, why: "Ein Normalenvektor muss auf beiden Kantenrichtungen senkrecht stehen.", short: "Skalarprodukt mit beiden Kanten muss 0 sein." },
    { v: sum, msg: "Die Summe der beiden Richtungen liegt in der Ebene (Diagonale des Stücks) und steht nicht senkrecht darauf.", why: "Die Summe zweier Richtungen der Ebene liegt selbst wieder in der Ebene.", short: "Ein Normalenvektor liegt nicht in der Ebene." },
  ];
  if (new Set(cands.map((c) => c.v.join())).size < 3 || cands.some((c, i) => i > 0 && isZeroV(crossV(c.v, n)))) return null;
  const given = [text(z.ev()), mt(`\\begin{aligned}\\vec{u}&=${texVec(u)}\\\\\\vec{w}&=${texVec(w)}\\\\&${texPt("P", P, { unit: "m" })}\\end{aligned}`)];
  const sel = mixChoice(rng, { text: vOpt(n) }, cands.slice(1).map((c) => ({ text: vOpt(c.v), message: c.msg, why: c.why, short: c.short })));
  const s1 = step("Welcher dieser Vektoren steht senkrecht auf der Fläche?", [...given, sel], `Prüfe bei jeder Option die Skalarprodukte mit den Kanten ${vT(u)} und ${vT(w)}. Welche ergeben beide 0?`, `Normalenvektor ${vT(n)}`, [
    W("Skalarprodukte", "Ein Normalenvektor steht auf beiden Kantenrichtungen senkrecht.", `\\begin{aligned}\\vec{n}\\cdot\\vec{u}&=${texDotBr(n, u)}\\\\&=${tn(dotV(n, u))}\\\\\\vec{n}\\cdot\\vec{w}&=${texDotBr(n, w)}\\\\&=${tn(dotV(n, w))}\\end{aligned}`),
  ]);
  const s2 = step("Welche Gleichung beschreibt die Ebene der Fläche?", [...given, eqOptions(rng, P, n, "m")], eqHint(P), "$(\\vec{x}-\\vec{p})\\cdot\\vec{n}=0$", [
    ngLines(P, n, "m"),
  ]);
  return { intro: [], steps: [s1, s2], context: `ng3-sach-${z.who}` };
}
reg("ebene-nk-normalengleichung", ngL1, ngL2, ngL3);

// ===========================================================================
// 3. ebene-nk-zu-koord

function zkSteps(P: V3, n: V3, given: ReturnType<typeof mt>[], first?: ReturnType<typeof W>) {
  const E = plFromNormal(n, P);
  const s1 = step("Berechne das Skalarprodukt von p und n.", [...given, mx().t("\\vec{p}\\cdot\\vec{n}=").num(E.d, dotWrongs(P, n, P).map(toMis), { width: 3 }).done("left")], `Welche Vorzeichen haben die drei Produkte aus ${vT(P)} und ${vT(n)}?`, `d = ${tn(E.d)}`, [
    ...(first ? [first] : []),
    W("Skalarprodukt", "d ist das Skalarprodukt aus Stützvektor und Normalenvektor.", dotLineV(P, n)),
  ]);
  const s2 = step("Gib die Koordinatengleichung von E an.", [...given, kgInput(E, { is: "sameAs", n: [...n], d: E.d })], `Vor $x_1$, $x_2$, $x_3$ stehen die drei Zahlen von $\\vec{n}=${vT(n)}$. Was schreibst du auf die rechte Seite?`.replace(/−/g, "-"), txtPl(E), [
    W("Koordinatengleichung", "Die Zahlen von n stehen vor x₁, x₂, x₃, rechts steht d.", texPl(E)),
  ]);
  const pi = [0, 1, 2].find((i) => P[i] !== 0 && n[i] !== 0) ?? 0;
  const restZero = [0, 1, 2].every((i) => i === pi || P[i] === 0 || n[i] === 0);
  s1.hintRetry = restZero
    ? `Ein Produkt ist $${tp(P[pi])}\\cdot ${tp(n[pi])}$. Die anderen beiden Produkte sind 0; addiere alle Produkte mit Vorzeichen.`
    : `Ein Produkt ist $${tp(P[pi])}\\cdot ${tp(n[pi])}=${tn(P[pi] * n[pi])}$. Multipliziere die anderen beiden Stellen genauso und addiere dann.`;
  const ni = [0, 1, 2].find((i) => n[i] !== 0) ?? 0;
  s2.hintRetry = `Links beginnt die Gleichung mit $${tn(n[ni])}x_${ni + 1}$. Rechts trägst du das Ergebnis aus Schritt 1 ein.`;
  return [s1, s2];
}
const toMis = ([v, m, nx, why, tag, rule, sh]: NFWrong) => {
  const w = pm(cl(v), m, why, nx ?? "Rechne Schritt für Schritt nach.", 0, sh);
  if (tag) w.tag = tag;
  if (rule) w.rule = rule;
  return w;
};
function zkL1(rng: Rng): Draft | null {
  const n = randV(rng, -4, 4, { maxZeros: 0 }), P = randV(rng, -3, 5);
  const E = plFromNormal(n, P);
  if (isZeroV(P) || E.d === 0 || Math.abs(E.d) > 40) return null;
  return { intro: [], steps: zkSteps(P, n, [intro2(P, n)]), context: "zk1" };
}
function zkL2(rng: Rng): Draft | null {
  const n = randV(rng, -4, 4, { minZeros: 1, maxZeros: 1 }), P = randV(rng, -3, 4, { maxZeros: 1 });
  const E = plFromNormal(n, P);
  if (isZeroV(n) || isZeroV(P) || E.d === 0 || Math.abs(E.d) > 30) return null;
  const given = [mt(texNormalForm(P, n, { name: "E" }))];
  const first = W("Klammer auflösen", "Aus (x − p) · n = 0 folgt n · x = p · n: Der Stützvektor wandert auf die rechte Seite.", `\\left(\\vec{x}-\\vec{p}\\right)\\cdot\\vec{n}=0\\ \\Rightarrow\\ \\vec{n}\\cdot\\vec{x}=\\vec{p}\\cdot\\vec{n}`);
  return { intro: [], steps: zkSteps(P, n, given, first), context: "zk2" };
}
function zkL3(rng: Rng): Draft | null {
  const n = randV(rng, -4, 4, { maxZeros: 1 }), P = randV(rng, -4, 4, { maxZeros: 1 });
  const E = plFromNormal(n, P);
  if (isZeroV(n) || isZeroV(P) || E.d === 0 || Math.abs(E.d) > 30 || n.every((x) => x > 0)) return null;
  const given = [mt(`E\\colon\\ ${texVec(n)}\\cdot\\vec{x}=${texVec(n)}\\cdot ${texVec(P)}`)];
  const s1 = step("Berechne die rechte Seite der Gleichung.", [...given, mx().t(`${texVec(n)}\\cdot ${texVec(P)}=`).num(E.d, dotWrongs(P, n, P).map(toMis), { width: 3 }).done("left")], `Welche Produkte entstehen aus ${vT(n)} und ${vT(P)}? Addiere sie mit ihren Vorzeichen.`, `d = ${tn(E.d)}`, [
    W("Skalarprodukt", "Gleiche Komponenten multiplizieren, Produkte addieren.", dotLineV(n, P, "\\vec{n}", "\\vec{p}")),
  ]);
  const s2 = step("Gib die Koordinatengleichung von E an.", [...given, kgInput(E, { is: "sameAs", n: [...n], d: E.d })], `Vor $x_1$, $x_2$, $x_3$ stehen die drei Zahlen von $\\vec{n}=${vT(n)}$. Welches Ergebnis aus Schritt 1 gehört nach rechts?`.replace(/−/g, "-"), txtPl(E), [
    W("Koordinatengleichung", "Das Skalarprodukt n · x ausgeschrieben.", `${texVec(n)}\\cdot\\begin{pmatrix}x_1\\\\x_2\\\\x_3\\end{pmatrix}=${tn(E.d)}\\ \\Rightarrow\\ ${texPl(E)}`),
  ]);
  const zi = [0, 1, 2].find((j) => n[j] !== 0) ?? 0;
  const restZero3 = [0, 1, 2].every((j) => j === zi || P[j] === 0 || n[j] === 0);
  s1.hintRetry = restZero3
    ? `Ein Produkt ist $${tp(n[zi])}\\cdot ${tp(P[zi])}$. Die anderen beiden Produkte sind 0; addiere alle Produkte mit Vorzeichen.`
    : `Ein Produkt ist $${tp(n[zi])}\\cdot ${tp(P[zi])}=${tn(n[zi] * P[zi])}$. Rechne die anderen beiden Produkte genauso und addiere sie.`;
  s2.hintRetry = `Links beginnt die Gleichung mit $${tn(n[zi])}x_${zi + 1}$. Rechts steht die rechte Seite aus Schritt 1.`;
  return { intro: [], steps: [s1, s2], context: "zk3" };
}
reg("ebene-nk-zu-koord", zkL1, zkL2, zkL3);

// ===========================================================================
// 4. ebene-koord-zu-nk

function kzEq(rng: Rng, P: V3, n: V3, E: Pl) {
  const right = { text: D$(texNormalForm(P, n)) };
  // Punkt nicht in E
  const off = retry(() => { const q = [...P] as V3; const i = randInt(rng, 0, 2); q[i] = cl(q[i] + pick(rng, [-1, 1, 2])); return !onPl(E, q) ? q : null; });
  const wrongs = [
    { text: D$(texNormalForm(off, n)), message: "Dieser Punkt liegt nicht in E: Setze seine Koordinaten in die Koordinatengleichung ein." },
    { text: D$(`\\left(\\vec{x}-${texVec(n)}\\right)\\cdot ${texVec(P)}=0`), message: "Stützvektor und Normalenvektor sind vertauscht: Der Normalenvektor steht hinter der Klammer." },
    { text: D$(`\\left(\\vec{x}+${texVec(P)}\\right)\\cdot ${texVec(n)}=0`), message: "Vor dem Stützvektor steht ein Minus." },
  ];
  return mixChoice(rng, right, wrongs);
}
function kzSteps(rng: Rng, E: Pl, P0: V3, o: { nullHint?: boolean; hintPt: string; third: boolean }) {
  const [a, b] = spannPair(E, rng);
  const nWr: Wrong[] = [{ v: P0, message: "Das ist ein Punkt der Ebene. Der Normalenvektor besteht aus den Zahlen vor x₁, x₂ und x₃." }];
  const z = E.n.findIndex((x) => x === 0);
  if (z >= 0) { const sh: V3 = [...E.n.filter((x) => x !== 0), 0, 0, 0].slice(0, 3) as V3; nWr.push({ v: sh, message: `${AX[z]} kommt nicht vor, also steht an dieser Stelle im Normalenvektor eine 0.` }); }
  const given = mt(texPl(E));
  const s1 = step("Gib einen Punkt von E als Ortsvektor an.", [given, vecInput(P0, { lead: "\\vec{p}=", rule: { is: "onPlane", p: [...P0], u: [...a], w: [...b] } })], o.hintPt, `z. B. p = ${vT(P0)}`, [
    W("Punkt wählen", "Zwei Koordinaten frei wählen und die dritte aus der Gleichung berechnen.", `\\begin{aligned}&${texPl(E, "E")}\\\\&${texDotBr(E.n, P0)}\\\\&=${tn(E.d)}\\end{aligned}`),
    W("Ergebnis", "Dieser Punkt liegt in E.", `${texPt("P", P0)}\\in E`),
  ]);
  const qi = [0, 1, 2].find((i) => E.n[i] !== 0) ?? 0;
  const qo = [0, 1, 2].filter((i) => i !== qi);
  s1.hintRetry = `Setze $x_${qo[0] + 1}=0$ und $x_${qo[1] + 1}=0$. Dann bleibt $${tn(E.n[qi])}x_${qi + 1}=${tn(E.d)}$.`;
  const s2 = step("Gib einen Normalenvektor von E an.", [given, vecInput(E.n, { lead: "\\vec{n}=", rule: { is: "collinear", to: [...E.n] }, wrongs: nWr })], `Lies in $${texPl(E)}$ die Zahlen vor $x_1$, $x_2$, $x_3$ ab. ${z >= 0 ? `Was setzt du an der Stelle von ${AX[z]} ein?` : "Was gehört an eine Stelle, vor der keine Zahl steht?"}`, `n = ${vT(E.n)}`, [
    W("Koeffizienten ablesen", "Die Zahlen vor x₁, x₂, x₃.", `\\vec{n}=${texVec(E.n)}`),
  ]);
  const out = [s1, s2];
  if (o.third) out.push(step("Welche Gleichung ist eine Normalengleichung von E?", [given, kzEq(rng, P0, E.n, E)], `Prüfe bei jeder Option: Liegt der Stützvektor in $E$, und ist der hintere Vektor ein Vielfaches von ${vT(E.n)}?`, "(x − p) · n = 0", [
    W("Normalengleichung", "Ein Punkt von E als Stützvektor, der Normalenvektor hinter der Klammer.", texNormalForm(P0, E.n, { name: "E" })),
  ]));
  return out;
}
function kzL1(rng: Rng): Draft | null {
  const n = randV(rng, -5, 5, { maxZeros: 0 });
  const i = randInt(rng, 0, 2), s = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
  const P0: V3 = [0, 0, 0]; P0[i] = s;
  const E = plFromNormal(n, P0);
  if (isZeroV(n) || Math.abs(E.d) > 24 || [0, 1, 2].some((j) => E.d % n[j] !== 0)) return null;
  return { intro: [], steps: kzSteps(rng, E, P0, { hintPt: `Welche zwei Koordinaten setzt du in $${texPl(E)}$ gleich 0, damit nur eine Variable übrig bleibt?`, third: true }), context: "kz1" };
}
function kzL2(rng: Rng): Draft | null {
  const E = randPl6(rng, { nMax: 5, minZeros: 1, zeros: 1, dLo: -12, dHi: 12 });
  const P0 = anyPoint(E, rng, -4, 6);
  if (!P0) return null;
  const z = E.n.findIndex((x) => x === 0);
  return { intro: [], steps: kzSteps(rng, E, P0, { hintPt: `In $${texPl(E)}$ kommt ${AX[z]} nicht vor. Welchen Wert darfst du für ${AX[z]} wählen?`, third: false }), context: "kz2" };
}
function kzL3(rng: Rng): Draft | null {
  const m = randV(rng, -3, 3, { maxZeros: 1 });
  if (isZeroV(m) || gcdV(m) !== 1) return null;
  const n = mulV(m, 2);
  const E = randPlFor(rng, n);
  if (!E) return null;
  const P0 = anyPoint(E, rng, -4, 6);
  if (!P0) return null;
  return { intro: [], steps: kzSteps(rng, E, P0, { hintPt: `In $${texPl(E)}$ steht rechts ${tn(E.d)}. Welche zwei Koordinaten wählst du, damit die dritte ganze Zahl wird?`, third: true }), context: "kz3" };
}
function randPlFor(rng: Rng, n: V3): Pl | null {
  for (let i = 0; i < 40; i++) {
    const P = randV(rng, -3, 5);
    const E = plFromNormal(n, P);
    if (E.d >= 12 && E.d <= 36) return E;
  }
  return null;
}
reg("ebene-koord-zu-nk", kzL1, kzL2, kzL3);
void crossV; void CTX6; void shuffle; void texCrossNum; void AX;
