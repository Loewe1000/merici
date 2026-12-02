// Jahrgang 12/13 · Kapitel 6.1 (Datei k12-k6a): ebene-koord-punktprobe, ebene-nk-dieselbe-ebene, ebene-nk-aussagen.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.1.

import type { BlockDef, Content, Inline, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  fm, W, regIn, txtPl, texVec, texPl, texNormalForm, texDot, texDotBr, mt, mx, text, tn, tp, cl, pick, coin, randInt, randV, shuffle, step, addV, subV, mulV, dotV, isZeroV, gcdV,
  plFromNormal, anyPoint, onPl, retry, selGap, pm, type Pl, type V3,
} from "./util-k12-k6";
import { AX, nf, ynFixed, fixedChoice, randPl6, dotWrongs, vT, D$, take, type NFWrong } from "./util-k12-k6a";

export const nk2Blocks: BlockDef[] = [];
const reg = regIn(nk2Blocks);
const NAMES: string[][] = [["A", "B", "C"], ["K", "L", "M"], ["P", "Q", "R"], ["S", "T", "U"]];
const ptInl = (name: string, p: readonly number[]): Inline => `${name}(${p.map(cl).map((x) => String(x).replace("-", "−").replace(".", ",")).join(" | ")})`;
const coordStr = (p: readonly number[]) => p.map((x) => String(cl(x)).replace("-", "−").replace(".", ",")).join(" | ");

// ===========================================================================
// 1. ebene-koord-punktprobe

/** drei Punkte, davon `yes` in E; Punkte in E per anyPoint, andere um 1 … 2 verschoben (Koordinate mit n_i ≠ 0) */
function threePoints(rng: Rng, E: Pl, yes: number): { P: V3; in: boolean }[] | null {
  const flags = shuffle(rng, [true, true, true].map((_, i) => i < yes));
  const pts: { P: V3; in: boolean }[] = [];
  for (const f of flags) {
    const q = anyPoint(E, rng, -3, 5);
    if (!q) return null;
    if (f) pts.push({ P: q, in: true });
    else {
      const idx = [0, 1, 2].filter((i) => E.n[i] !== 0);
      const o = retry(() => { const v = [...q] as V3; const i = pick(rng, idx); v[i] = cl(v[i] + pick(rng, [-2, -1, 1, 2])); return !onPl(E, v) ? v : null; });
      pts.push({ P: o, in: false });
    }
  }
  return new Set(pts.map((p) => p.P.join())).size === 3 ? pts : null;
}
function ppTable(target: number, pts: { P: V3; in: boolean }[], names: string[], head: string, lhs: (P: V3) => number, wr: (P: V3) => NFWrong[]): Content {
  const rows: Inline[][][] = pts.map((p, i) => {
    const v = lhs(p.P);
    const tg = fm(target);
    const msgs: Record<number, string> = p.in ? { 1: `Der Wert stimmt mit ${tg} überein: Der Punkt liegt in der Ebene.` } : { 0: `Der Wert ${fm(v)} ist nicht gleich ${tg}: Der Punkt liegt nicht in E.` };
    return [[ptInl(names[i], p.P)], [nf(v, wr(p.P))], [selGap(["ja", "nein"], p.in ? 0 : 1, msgs)]];
  });
  return { t: "table", head: [["Punkt"], [head], ["liegt in E?"]], rows };
}
function ppWorked(E: Pl, pts: { P: V3; in: boolean }[], names: string[], mode: "koord" | "normal", p0?: V3) {
  return pts.map((p, i) => {
    if (mode === "koord") {
      const v = dotV(E.n, p.P);
      return W(`Punkt ${names[i]}`, p.in ? `Die linke Seite stimmt mit ${tn(E.d)} überein: ${names[i]} liegt in E.` : `Die linke Seite ist nicht ${tn(E.d)}: ${names[i]} liegt nicht in E.`,
        `\\begin{aligned}&${texDotBr(E.n, p.P)}\\\\&=${tn(v)}${p.in ? "=" : "\\neq"}${tn(E.d)}\\\\&\\Rightarrow\\ ${names[i]}${p.in ? "\\in " : "\\notin "}E\\end{aligned}`);
    }
    const dv = subV(p.P, p0!);
    const v = dotV(dv, E.n);
    return W(`Punkt ${names[i]}`, p.in ? `Das Skalarprodukt ist 0: ${names[i]} liegt in E.` : `Das Skalarprodukt ist nicht 0: ${names[i]} liegt nicht in E.`,
      `\\begin{aligned}&\\left(${texVec(p.P)}-${texVec(p0!)}\\right)\\cdot ${texVec(E.n)}\\\\&=${texVec(dv)}\\cdot ${texVec(E.n)}\\\\&=${texDotBr(dv, E.n)}\\\\&=${tn(v)}${p.in ? "" : "\\neq 0"}\\ \\Rightarrow\\ ${names[i]}${p.in ? "\\in " : "\\notin "}E\\end{aligned}`);
  });
}
function ppL1(rng: Rng): Draft | null {
  const E = randPl6(rng, { nMax: 4, zeros: 1, dLo: -15, dHi: 15 });
  const yes = pick(rng, [1, 2]);
  const pts = threePoints(rng, E, yes);
  const names = pick(rng, NAMES);
  if (!pts) return null;
  const s = step("Berechne die linke Seite für jeden Punkt und entscheide, ob er in E liegt.", [mt(texPl(E)), ppTable(E.d, pts, names, "linke Seite", (P) => dotV(E.n, P), (P) => dotWrongs(E.n, P))], `Setze den ersten Punkt $${names[0]}(${pts[0].P.map((x) => String(cl(x)).replace("-", "−")).join(" | ")})$ in $${texPl(E)}$ ein. Welche Zahl ergibt die linke Seite?`, `Ein Punkt liegt in E, wenn die linke Seite gleich ${tn(E.d)} ist.`, ppWorked(E, pts, names, "koord"));
  const ppTerms = [0, 1, 2].filter((i) => E.n[i] !== 0);
  const ppFit = pts.findIndex((p) => ppTerms.every((i) => p.P[i] !== 0));
  if (ppFit >= 0) {
    const ppProd = ppTerms.map((i) => `${tp(E.n[i])}\\cdot ${tp(pts[ppFit].P[i])}`).join("+");
    s.hintRetry = `Für ${names[ppFit]} rechnest du $${ppProd}$. Addiere diese Produkte mit ihren Vorzeichen und vergleiche die Summe mit $${tn(E.d)}$.`;
  } else {
    const ppCand = pts
      .map((p, k) => ({ k, P: p.P, nz: ppTerms.filter((i) => p.P[i] !== 0) }))
      .find((x) => x.nz.length > 0);
    if (ppCand) {
      const i0 = ppCand.nz[0];
      const zeros = ppTerms.filter((i) => ppCand.P[i] === 0);
      s.hintRetry = `Für ${names[ppCand.k]} rechnest du zuerst $${tp(E.n[i0])}\\cdot ${tp(ppCand.P[i0])}=${tn(E.n[i0] * ppCand.P[i0])}$.${zeros.length ? ` Bei ${zeros.map((i) => AX[i]).join(" und ")} steht eine 0; addiere alle Produkte mit Vorzeichen.` : " Addiere alle Produkte mit Vorzeichen."}`;
    }
  }
  return { intro: [], steps: [s], context: `pp1-${yes}` };
}
function ppL2(rng: Rng): Draft | null {
  const E = randPl6(rng, { nMax: 3, zeros: 1, dLo: -15, dHi: 15 });
  const p0 = anyPoint(E, rng, -2, 4);
  if (!p0 || isZeroV(p0)) return null;
  const yes = pick(rng, [1, 2]);
  const pts = threePoints(rng, E, yes);
  const names = pick(rng, NAMES);
  if (!pts) return null;
  const wr = (P: V3): NFWrong[] => {
    const dv = subV(P, p0);
    const out = dotWrongs(dv, E.n);
    const direct = dotV(E.n, P);
    if (direct !== dotV(dv, E.n)) out.push([direct, "Du hast den Stützvektor nicht abgezogen: Bilde zuerst die Differenz aus dem Ortsvektor von P und p.", "Berechne erst P − p, dann das Skalarprodukt.", "In der Normalengleichung (x − p) · n gehört x − p in die Klammer.", "Stützvektor nicht subtrahiert", "Zuerst P − p bilden, dann mit n multiplizieren.", "Erst den Verbindungsvektor P − p, dann das Skalarprodukt."]);
    return out;
  };
  const s = step("Berechne (P − p) · n für jeden Punkt und entscheide, ob er in E liegt.", [mt(texNormalForm(p0, E.n, { name: "E" })), ppTable(0, pts, names, "(P − p) · n", (P) => dotV(subV(P, p0), E.n), wr)], `Ziehe zuerst den Stützvektor von $${texNormalForm(p0, E.n)}$ vom Ortsvektor des Punktes ab. Was ergibt das Skalarprodukt mit dem Normalenvektor?`, "Ein Punkt liegt in E, wenn (P − p) · n gleich 0 ist.", ppWorked(E, pts, names, "normal", p0));
  s.hintRetry = `Bilde für ${names[0]} zuerst $${texVec(pts[0].P)}-${texVec(p0)}$. Multipliziere diesen Verbindungsvektor dann mit dem Normalenvektor $\\vec{n}$ aus der Gleichung.`;
  return { intro: [], steps: [s], context: `pp2-${yes}` };
}
/** Summe der Terme mit eingesetzten Werten; unknown = Index mit Platzhalter (Text), sonst alle Werte; Koeffizient des Unbekannten = coef */
function substLine(n: readonly number[], vals: readonly (number | string)[]): string {
  let s = "";
  n.forEach((c, i) => {
    if (c === 0) return;
    const a = Math.abs(c);
    const v = vals[i];
    const vt = typeof v === "number" ? tp(v) : v;
    const body = a === 1 ? vt : `${tn(a)}\\cdot ${vt}`;
    s += s === "" ? (c < 0 ? `-${body}` : body) : `${c < 0 ? "-" : "+"}${body}`;
  });
  return s;
}
const unkTerm = (c: number, v: string): string => (c === 1 ? v : c === -1 ? `-${v}` : `${tn(c)}\\cdot ${v}`);
function ppL3(rng: Rng): Draft | null {
  const variant = coin(rng) ? "koord" : "par";
  const letter = variant === "koord" ? "a" : "k";
  const j = randInt(rng, 0, 2);
  // E und Punkt
  let n: V3, d: number, P: V3, k0 = 0;
  if (variant === "koord") {
    n = randV(rng, -3, 3, { maxZeros: 1 });
    if (isZeroV(n) || n[j] === 0 || Math.abs(n[j]) > 3) return null;
    P = randV(rng, -3, 4);
    d = dotV(n, P);
    if (d === 0 || Math.abs(d) > 20) return null;
  } else {
    n = randV(rng, -3, 3, { maxZeros: 1 });
    k0 = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
    n[j] = k0;
    P = randV(rng, -3, 4);
    if (P[j] === 0 || Math.abs(P[j]) > 3) return null;
    d = dotV(n, P);
    if (d === 0 || Math.abs(d) > 24) return null;
  }
  const unknown = variant === "koord" ? P[j] : k0;
  const others = [0, 1, 2].filter((i) => i !== j);
  const rest = others.reduce((s, i) => s + n[i] * P[i], 0);
  // Gleichungstext
  const coefTex = (i: number): string => (variant === "par" && i === j ? "k" : "");
  let lhs = "";
  n.forEach((c, i) => {
    const isPar = variant === "par" && i === j;
    if (c === 0 && !isPar) return;
    const body = isPar ? `k\\,x_${i + 1}` : `${Math.abs(c) === 1 ? "" : tn(Math.abs(c))}x_${i + 1}`;
    lhs += lhs === "" ? (!isPar && c < 0 ? `-${body}` : body) : `${!isPar && c < 0 ? "-" : "+"}${body}`;
  });
  void coefTex;
  const eq = variant === "koord" ? `E\\colon\\ ${lhs}=${tn(d)}` : `E_k\\colon\\ ${lhs}=${tn(d)}`;
  const ptTex = `P\\left(${P.map((x, i) => (variant === "koord" && i === j ? "a" : tn(x))).join("\\,|\\,")}\\right)`;
  const given = [mt(eq), mt(variant === "koord" ? ptTex : `P\\left(${P.map(tn).join("\\,|\\,")}\\right)`)];
  // Rechnung
  const vals = variant === "koord" ? P.map((x, i) => (i === j ? "a" : x)) : P;
  const coefs = variant === "koord" ? n : n.map((c, i) => (i === j ? 0 : c));
  const unkCoef = variant === "koord" ? n[j] : P[j];
  const step1Tex = variant === "koord" ? `${substLine(n, vals)}=${tn(d)}` : `${[substLine(coefs, vals), `k\\cdot ${tp(P[j])}`].filter(Boolean).join("+")}=${tn(d)}`;
  const need = cl(d - rest);
  const solveTex = Math.abs(unkCoef) === 1 ? `${letter}=${tn(unknown)}` : `${letter}=\\frac{${tn(need)}}{${tp(unkCoef)}}=${tn(unknown)}`;
  const wrongs: NFWrong[] = [];
  const wrongVal = cl((d + rest) / unkCoef);
  wrongs.push([wrongVal, `Prüfe die Vorzeichen: Der bekannte Teil ${fm(rest)} wird von der rechten Seite abgezogen.`, "Bringe den bekannten Teil auf die andere Seite.", "Beim Umstellen wird der Anteil ohne die Unbekannte auf beiden Seiten subtrahiert.", "Umstellung", "Summe ohne Unbekannte von d abziehen, dann durch den Faktor teilen.", "Den bekannten Teil zuerst auf die andere Seite."]);
  if (Math.abs(unkCoef) !== 1) wrongs.push([need, `Du hast noch nicht durch den Faktor ${fm(unkCoef)} vor ${letter} geteilt.`, "Teile durch den Faktor vor der Unbekannten.", "Der Faktor vor der Unbekannten wird beim Auflösen dividiert.", "nicht geteilt", "Nach dem Umstellen durch den Faktor der Unbekannten teilen.", "Durch den Faktor vor der Unbekannten teilen."]);
  wrongs.push([-unknown, "Prüfe das Vorzeichen: Löse die Gleichung Schritt für Schritt nach der Unbekannten auf.", "Rechne jedes Produkt mit Vorzeichen und stelle dann um.", "Ein Vorzeichenfehler entsteht beim Ausmultiplizieren oder Umstellen.", "Vorzeichen", "Produkte mit Vorzeichen addieren, dann umstellen.", "Schritt für Schritt mit Vorzeichen rechnen."]);
  const instr = variant === "koord" ? `Bestimme $a$ so, dass $P$ in $E$ liegt.` : `Bestimme $k$ so, dass $P$ in $E_k$ liegt.`;
  const s1 = step(instr, [...given, mx().t(`${letter}=`).num(unknown, wrongs.map(toPm), { width: 3 }).done("left")], `Setze $${ptTex}$ in $${eq}$ ein. Welche Gleichung bleibt für ${letter} übrig?`, `${letter} = ${tn(unknown)}`, [
    W("Einsetzen", "Koordinaten des Punktes in die Gleichung einsetzen.", step1Tex),
    ...(rest !== 0 ? [W("Zusammenfassen", "Den bekannten Teil auf die rechte Seite bringen.", `${unkTerm(unkCoef, letter)}=${tn(d)}-${tp(rest)}=${tn(need)}`)] : []),
    W("Auflösen", `Nach ${letter} auflösen.`, solveTex),
  ]);
  s1.hintRetry = `Setze die Koordinaten von P ein: $${step1Tex}$. Fasse danach die bekannten Produkte zusammen.`;
  // Probe
  const alt = coin(rng) ? unknown : cl(unknown + pick(rng, [-2, -1, 1, 2]));
  const probeIn = alt === unknown;
  const Q: V3 = variant === "koord" ? (P.map((x, i) => (i === j ? alt : x)) as V3) : P;
  const nQ: V3 = variant === "koord" ? n : (n.map((c, i) => (i === j ? alt : c)) as V3);
  const lhsQ = dotV(nQ, Q);
  const probeTxt = variant === "koord" ? `Für $a = ${coordStr([alt])}$ ist $P(${coordStr(Q).replace(/ \| /g, "\\,|\\,")})$.` : `Für $k = ${coordStr([alt])}$ lautet die Ebene $${txtPl({ n: nQ, d })}$.`;
  const s2 = step(`${probeTxt} Liegt $P$ dann in ${variant === "koord" ? "$E$" : "$E_k$"}?`, [...(variant === "par" ? [given[1]] : []), ynFixedContent(probeIn, probeIn ? "Setze den Punkt ein: Die linke Seite stimmt mit der rechten überein." : `Setze den Punkt ein: Die linke Seite ist ${fm(lhsQ)}, nicht ${fm(d)}.`)], `Setze ${variant === "koord" ? `$a=${tn(alt)}$` : `$k=${tn(alt)}$`} in die Gleichung ein. Stimmen beide Seiten überein?`, probeIn ? "Ja: beide Seiten stimmen überein." : "Nein: die Seiten sind verschieden.", [
    W("Probe", probeIn ? "Beide Seiten stimmen überein." : "Die Seiten sind verschieden.", `\\begin{aligned}&${texDotBr(nQ, Q)}\\\\&=${tn(lhsQ)}${probeIn ? "=" : "\\neq"}${tn(d)}\\end{aligned}`),
  ]);
  return { intro: [], steps: [s1, s2], context: `pp3-${variant}` };
}
const toPm = ([v, m, nx, why, tag, rule, sh]: NFWrong) => {
  const w = pm(cl(v), m, why, nx ?? "Rechne Schritt für Schritt nach.", 0, sh);
  if (tag) w.tag = tag;
  if (rule) w.rule = rule;
  return w;
};
const ynFixedContent = ynFixed;
reg("ebene-koord-punktprobe", ppL1, ppL2, ppL3);

// ===========================================================================
// 2. ebene-nk-dieselbe-ebene

type DRel = "identisch" | "parallel" | "schneidet";
function pickRel(rng: Rng): DRel { const x = rng(); return x < 0.3 ? "identisch" : x < 0.58 ? "parallel" : "schneidet"; }
function dsPair(rng: Rng, rel: DRel, level: number): { E1: Pl; E2: Pl; k: number | null } | null {
  const m = randV(rng, -3, 3, { maxZeros: 1 });
  if (isZeroV(m) || gcdV(m) !== 1) return null;
  const [a, b] = level === 1 ? [1, pick(rng, [2, 3])] : pick(rng, [[1, -2], [1, -1], [2, 1], [2, -1], [1, -3], [3, 1]]);
  const n1 = mulV(m, a), n2 = mulV(m, b);
  const d1 = randInt(rng, -9, 9);
  if (d1 === 0) return null;
  const E1: Pl = { n: n1, d: d1 };
  if (rel === "schneidet") {
    const n3 = [...n2] as V3;
    const i = randInt(rng, 0, 2);
    n3[i] = cl(n3[i] + pick(rng, [-2, -1, 1, 2]));
    if (isZeroV(n3) || isCrossZero(n1, n3)) return null;
    return { E1, E2: { n: n3, d: cl(b * d1 + pick(rng, [0, 0, 2, -2])) }, k: null };
  }
  const k = cl(b / a);
  const d2 = rel === "identisch" ? cl(k * d1) : cl(k * d1 + pick(rng, [-3, -2, -1, 1, 2, 3]));
  if (!Number.isInteger(d2) || n2.some((x) => Math.abs(x) > 12) || (rel === "identisch" && cl(k * d1) !== d2)) return null;
  return { E1, E2: { n: n2, d: d2 }, k };
}
const isCrossZero = (a: V3, b: V3) => a[1] * b[2] - a[2] * b[1] === 0 && a[2] * b[0] - a[0] * b[2] === 0 && a[0] * b[1] - a[1] * b[0] === 0;
const REL_OPTS = ["identisch", "parallel", "schneidend"];
function dsSteps(rng: Rng, E1: Pl, E2: Pl, k: number | null, rel: DRel, given: Content[], first?: ReturnType<typeof step>, d1show?: number) {
  void rng;
  const coll = k !== null;
  const fi = E1.n.findIndex((x) => x !== 0);
  const sKoll = step("Sind die Normalenvektoren kollinear?", [...given, ynFixed(coll, coll ? "Prüfe die Komponenten: Gibt es eine Zahl, mit der man alle drei Komponenten des ersten Vektors multiplizieren kann, um die des zweiten zu erhalten?" : "Der Faktor aus einer Komponente passt nicht zu allen drei: Die Normalenvektoren sind nicht kollinear.", "Bestimme aus einer Komponente einen Faktor und prüfe ihn bei den anderen.")], `Teile eine Komponente ungleich 0, etwa $${tn(E2.n[fi])}$ : $${tn(E1.n[fi])}$. Passt der Faktor zu allen drei Komponenten?`, coll ? "Ja, die Normalenvektoren sind Vielfache voneinander." : "Nein, kein gemeinsamer Faktor.", [
    W("Faktor suchen", "Aus einer Komponente ungleich 0 ein Verhältnis bilden und bei den anderen prüfen.", coll ? `${texVec(E2.n)}=${tp(k!)}\\cdot ${texVec(E1.n)}` : `${texVec(E2.n)}\\neq r\\cdot ${texVec(E1.n)}`),
  ]);
  const out = first ? [first, sKoll] : [sKoll];
  const kIdx = out.length - 1;
  if (coll) {
    const fk = mx().t(`\\vec{n}_2=`).num(k!, [toPm([cl(1 / k!), "Das ist der Kehrwert: Gesucht ist der Faktor von E₁ nach E₂.", "Teile eine Komponente von n₂ durch die von n₁.", "Der Faktor von E₁ nach E₂ ist der Quotient entsprechender Komponenten.", "Kehrwert", "n₂ = k · n₁: Teile eine Komponente von n₂ durch die von n₁.", "Eine Komponente von n₂ durch die von n₁ teilen."])].filter((x) => Math.abs(x.value - k!) > 1e-9), { width: 3 }).t("\\cdot\\vec{n}_1").done("left");
    const sF = step("Mit welchem Faktor entsteht der Normalenvektor von E₂ aus dem von E₁?", [...given, fk], `Rechne $${tn(E2.n[fi])}$ : $${tn(E1.n[fi])}$. Welchen Faktor erhältst du?`, `Faktor ${cl(k!)}`, [
      W("Faktor", "Aus einer Komponente ungleich 0.", ratioLine(E1.n, E2.n, k!)),
      W("Probe", "Der Faktor passt zu allen drei Komponenten.", `${tp(k!)}\\cdot ${texVec(E1.n)}=${texVec(E2.n)}`),
    ]);
    sF.showIf = { step: kIdx, equals: [0] };
    out.push(sF);
  }
  const d1 = d1show ?? E1.d;
  const idx = rel === "identisch" ? 0 : rel === "parallel" ? 1 : 2;
  const msgs: Record<number, string> = rel === "identisch"
    ? { 1: "Prüfe die rechte Seite: Hat sie denselben Faktor wie die Normalenvektoren?", 2: "Die Normalenvektoren sind kollinear: Die Ebenen können sich nicht in einer Geraden schneiden." }
    : rel === "parallel"
      ? { 0: `Prüfe die rechte Seite: Mit dem Faktor ${fm(k!)} wird aus ${fm(d1)} der Wert ${fm(cl(k! * d1))}, in E₂ steht aber ${fm(E2.d)}.`, 2: "Die Normalenvektoren sind kollinear: Die Ebenen können sich nicht in einer Geraden schneiden." }
      : { 0: "Die Normalenvektoren sind nicht kollinear: Die Ebenen sind weder gleich noch parallel.", 1: "Die Normalenvektoren sind nicht kollinear: Die Ebenen sind weder gleich noch parallel." };
  const wl3 = rel === "identisch" ? W("Rechte Seite", "Auch die rechte Seite hat denselben Faktor: Die Gleichungen beschreiben dieselbe Ebene.", `${tp(k!)}\\cdot ${tp(d1)}=${tn(E2.d)}`)
    : rel === "parallel" ? W("Rechte Seite", "Die rechte Seite passt nicht zum Faktor: Die Ebenen sind parallel, aber verschieden.", `${tp(k!)}\\cdot ${tp(d1)}=${tn(cl(k! * d1))}\\neq ${tn(E2.d)}`)
      : W("Folgerung", "Die Normalenvektoren sind nicht kollinear: Die Ebenen schneiden sich in einer Geraden.", "E_1\\ \\text{und}\\ E_2\\ \\text{schneiden sich}");
  const sRel = step("Wie liegen die Ebenen E₁ und E₂ zueinander? „Parallel“ bedeutet hier: verschieden, aber ohne gemeinsamen Punkt.", [...given, fixedChoice(REL_OPTS, idx, msgs)], `Vergleiche die rechten Seiten ${tn(d1)} und ${tn(E2.d)}. Passen sie zum Faktor der Normalenvektoren?`, REL_OPTS[idx], [wl3]);
  sRel.showIf = { step: kIdx, equals: [0] };
  if (coll) out.push(sRel);
  return out;
}
const ratioLine = (n1: readonly number[], n2: readonly number[], k: number): string => { const i = n1.findIndex((x) => x !== 0); return `r=\\frac{${tn(n2[i])}}{${tp(n1[i])}}=${tn(k)}`; };
const eqGiven = (E1: Pl, E2: Pl): Content[] => [mt(`\\begin{aligned}${texPl(E1, "E_1")}\\\\${texPl(E2, "E_2")}\\end{aligned}`)];
function dsL(level: 1 | 2) {
  return (rng: Rng): Draft | null => {
    const rel = pickRel(rng);
    const pr = dsPair(rng, rel, level);
    if (!pr) return null;
    return { intro: [], steps: dsSteps(rng, pr.E1, pr.E2, pr.k, rel, eqGiven(pr.E1, pr.E2)), context: `ds${level}-${rel}` };
  };
}
function dsL3(rng: Rng): Draft | null {
  const rel = pickRel(rng);
  const pr = dsPair(rng, rel, 2);
  if (!pr) return null;
  // E1 als Normalengleichung: (x − p)·n = 0 mit ganzzahligem p
  const p = anyPoint(pr.E1, rng, -3, 5);
  if (!p) return null;
  const given: Content[] = [mt(`\\begin{aligned}${texNormalForm(p, pr.E1.n, { name: "E_1" })}\\\\${texPl(pr.E2, "E_2")}\\end{aligned}`)];
  const sD = step("Berechne die rechte Seite der Koordinatengleichung von E₁.", [...given, mx().t("d=\\vec{p}\\cdot\\vec{n}=").num(pr.E1.d, dotWrongs(p, pr.E1.n, p).map(toPm), { width: 3 }).done("left")], `Bilde das Skalarprodukt aus ${vT(p)} und ${vT(pr.E1.n)}. Welche Zahl ergibt sich für die rechte Seite?`, `d = ${tn(pr.E1.d)}`, [
    W("Klammer auflösen", "Aus (x − p) · n = 0 folgt n · x = p · n.", `\\left(\\vec{x}-\\vec{p}\\right)\\cdot\\vec{n}=0\\ \\Rightarrow\\ \\vec{n}\\cdot\\vec{x}=\\vec{p}\\cdot\\vec{n}`),
    W("Skalarprodukt", "d = p · n.", `d=${texDot(p, pr.E1.n)}=${tn(pr.E1.d)}`),
  ]);
  const di = [0, 1, 2].find((i) => p[i] !== 0 && pr.E1.n[i] !== 0) ?? 0;
  sD.hintRetry = `Das erste Produkt ist $${tp(p[di])}\\cdot ${tp(pr.E1.n[di])}=${tn(p[di] * pr.E1.n[di])}$. Multipliziere die anderen beiden Stellen genauso und addiere.`;
  return { intro: [], steps: dsSteps(rng, pr.E1, pr.E2, pr.k, rel, given, sD), context: `ds3-${rel}` };
}
reg("ebene-nk-dieselbe-ebene", dsL(1), dsL(2), dsL3);

// ===========================================================================
// 3. ebene-nk-aussagen

interface Claim { text: string; truth: boolean; fact: string; hint?: string; reasons?: { right: string; wrongs: [string, string] }; calc?: string }
const WF = ["wahr", "falsch"];
function claimStep(c: Claim, extraGiven: Content[] = []) {
  return step("Ist die Aussage wahr oder falsch?", [...extraGiven, text(c.text), fixedChoice(WF, c.truth ? 0 : 1, { [c.truth ? 1 : 0]: { message: c.fact, why: "Prüfe die Aussage an einem Beispiel und an den Eigenschaften des Normalenvektors.", tag: c.truth ? "falsch entschieden" : "wahr entschieden", rule: "Eine Aussage über Ebenen gilt nur, wenn sie in allen Fällen stimmt." } }, "Prüfe die Aussage noch einmal mit einem Beispiel.")], c.hint ?? "Probiere ein Beispiel aus: Gilt die Aussage immer, oder findest du einen Fall, in dem sie nicht gilt?", c.truth ? "Die Aussage ist wahr." : "Die Aussage ist falsch.", [
    W("Entscheidung", c.fact, c.calc ?? `\\text{${c.truth ? "wahr" : "falsch"}}`),
  ]);
}
const eAxis = (i: number): string => D$(texVec([0, 1, 2].map((x) => (x === i ? 1 : 0))));
/** Aussagen Stufe 1: Grundbegriffe (je mit Wahr- und Falschfassung) */
function l1Claims(rng: Rng, truth: boolean): { claim: Claim; reason: { right: string; wrongs: [string, string] } }[] {
  const i = randInt(rng, 0, 2), j = pick(rng, [0, 1, 2].filter((x) => x !== i));
  const c = randInt(rng, 1, 8);
  return [
    { claim: { text: truth ? "Zwei Normalenvektoren derselben Ebene sind immer kollinear." : "Zwei Normalenvektoren derselben Ebene sind immer gleich lang.", truth, hint: `Nimm als Beispiel die Ebene $x_${i + 1}=${c}$ mit dem Normalenvektor ${eAxis(i)}. Sind ${eAxis(i)} und sein Doppeltes beide Normalenvektoren, und wie lang sind sie?`, fact: truth ? "Alle Normalenvektoren einer Ebene stehen senkrecht auf ihr, zeigen also in dieselbe oder die entgegengesetzte Richtung." : "Mit n ist auch 2n ein Normalenvektor; die Länge ist beliebig." },
      reason: truth ? { right: "Alle Normalenvektoren stehen senkrecht auf der Ebene, zeigen also in oder gegen dieselbe Richtung (Vielfache).", wrongs: ["Normalenvektoren einer Ebene werden durch die Gleichung immer auf die Länge 1 festgelegt, mehr nicht.", "Normalenvektoren liegen in der Ebene und können deshalb in jede beliebige Richtung innerhalb von ihr zeigen."] }
        : { right: "Mit n ist auch jedes Vielfache von n (ungleich o) ein Normalenvektor, die Länge ist also frei wählbar.", wrongs: ["Alle Normalenvektoren einer Ebene müssen zueinander kollinear und deshalb auch immer genau gleich lang sein.", "Normalenvektoren werden durch die Ebene auf die Länge 1 festgelegt und können gar nicht länger werden."] } },
    { claim: { text: truth ? "Eine Ebene hat unendlich viele Normalenvektoren." : "Eine Ebene hat genau einen Normalenvektor.", truth, hint: `Nimm als Beispiel die Ebene $x_${i + 1}=${c}$ mit dem Normalenvektor ${eAxis(i)}. Ist auch das Doppelte davon ein Normalenvektor?`, fact: "Mit n ist auch jedes Vielfache k · n (k ≠ 0) ein Normalenvektor." },
      reason: { right: "Mit n ist auch jedes Vielfache k · n mit k ≠ 0 wieder ein Normalenvektor der Ebene.", wrongs: ["Die Koordinatengleichung der Ebene legt den Normalenvektor eindeutig und ohne Spielraum fest.", "Nur Normalenvektoren mit der Länge 1 gehören überhaupt zu einer Ebene."] } },
    { claim: { text: truth ? "Der Normalenvektor einer Ebene steht auf jedem Vektor in der Ebene senkrecht." : "Der Normalenvektor einer Ebene liegt in der Ebene.", truth, hint: `Nimm als Beispiel die Ebene $x_${i + 1}=${c}$. Welche Richtung hat ihr Normalenvektor, und liegt diese Richtung in der Ebene?`, fact: "Der Normalenvektor steht senkrecht auf der Ebene, nicht in ihr." },
      reason: { right: "Der Normalenvektor ist senkrecht zur ganzen Ebene, also zu allen Richtungen, die in ihr verlaufen können.", wrongs: ["Der Normalenvektor ist ein Spannvektor der Ebene und liegt deshalb mitten in ihr drin, nicht senkrecht dazu.", "Der Normalenvektor ist der Stützvektor der Ebene, also der Ortsvektor eines Punktes, der auf ihr liegt."] } },
    { claim: { text: truth ? "Der Nullvektor ist kein Normalenvektor." : "Der Nullvektor ist ein Normalenvektor jeder Ebene.", truth, hint: `Ein Normalenvektor soll die Richtung angeben, die senkrecht auf der Ebene steht. Was braucht er dafür, und wie ist das beim Nullvektor?`, fact: "Der Nullvektor hat keine Richtung und legt keine Ebene fest." },
      reason: { right: "Der Nullvektor hat keine Richtung; er legt deshalb weder eine Ebene noch eine Neigung fest.", wrongs: ["Der Nullvektor steht auf jedem Vektor senkrecht und ist deshalb zugleich ein Normalenvektor jeder Ebene.", "Der Nullvektor hat die Länge 1 und ist deshalb kein gültiger Normalenvektor."] } },
    { claim: { text: `Die Ebene $x_${i + 1}=${c}$ hat den Normalenvektor ${eAxis(truth ? i : j)}.`, truth, hint: `Lies an $x_${i + 1}=${c}$ ab, welche Koeffizienten 0 sind.`, fact: `In der Gleichung kommt nur x${"₁₂₃"[i]} vor, die anderen Koeffizienten sind 0.` },
      reason: { right: `In der Gleichung kommt nur $x_${i + 1}$ vor; die Koeffizienten der anderen Variablen sind 0, also steht dort 0.`, wrongs: ["Der Normalenvektor enthält immer die Zahl rechts vom Gleichheitszeichen als eine seiner drei Komponenten.", "Der Normalenvektor einer Ebene besteht immer aus drei Einsen, ganz unabhängig von der Gleichung der Ebene."] } },
    { claim: { text: truth ? "Ein Vielfaches (ungleich 0) eines Normalenvektors ist wieder ein Normalenvektor." : "Das Negative eines Normalenvektors ist kein Normalenvektor.", truth, hint: `Nimm als Beispiel die Ebene $x_${i + 1}=${c}$ mit dem Normalenvektor ${eAxis(i)}. Multipliziere ihn mit einer Zahl ungleich 0: Bleibt er senkrecht zur Ebene?`, fact: "Auch mit negativem Faktor bleibt der Vektor senkrecht auf der Ebene." },
      reason: { right: "Auch mit negativem Faktor bleibt die Richtung gleich oder entgegengesetzt: Der Vektor steht weiter senkrecht zur Ebene.", wrongs: ["Ein Vielfaches zeigt in eine andere Richtung als der Vektor selbst und steht deshalb nicht mehr senkrecht auf der Ebene.", "Nur Vielfache mit positivem Faktor haben dieselbe Richtung; negative Faktoren drehen den Vektor in die Ebene hinein."] } },
  ];
}
function asL1(rng: Rng): Draft | null {
  const truth = coin(rng);
  const list = l1Claims(rng, truth);
  const idx = randInt(rng, 0, list.length - 1);
  const { claim, reason } = list[idx];
  const s1 = claimStep(claim);
  const rOpts = shuffle(rng, [{ t: reason.right, r: true }, { t: reason.wrongs[0], r: false }, { t: reason.wrongs[1], r: false }]);
  const s2 = step("Welche Begründung passt?", [{ t: "choice", options: rOpts.map((o) => o.t), answer: [rOpts.findIndex((o) => o.r)], mistakes: rOpts.map((o, i) => (o.r ? null : { option: i, message: "Diese Begründung passt nicht zur Aussage.", why: "Die Begründung muss die Eigenschaft nennen, aus der die Aussage folgt.", tag: "Begründung passt nicht", rule: "Eine Begründung stützt genau die behauptete Eigenschaft – nicht eine andere.", next: "Überlege, warum die Aussage gilt (oder nicht).", row: 0, short: reason.right })).filter((m): m is NonNullable<typeof m> => !!m) }], `Welche Eigenschaft des Normalenvektors erklärt die Aussage „${claim.text}“?`, reason.right, [W("Begründung", reason.right)]);
  return { intro: [], steps: [s1, s2], context: `as1-${idx}-${truth}` };
}
/** Stufe 2: Aussagen mit Zahlen */
function l2Claims(rng: Rng, truth: boolean): Claim[] | null {
  const E = randPl6(rng, { nMax: 4, zeros: 0, dLo: -9, dHi: 9, primitive: true });
  const d2 = cl(E.d + pick(rng, [-4, -3, 3, 5]));
  const kk = pick(rng, [2, 3, -2]);
  const zeroE = randPl6(rng, { nMax: 4, zeros: 1, minZeros: 1, dLo: 2, dHi: 14 });
  const zi = zeroE.n.findIndex((x) => x === 0);
  const zj = pick(rng, [0, 1, 2].filter((x) => x !== zi));
  const P = anyPoint(E, rng, -3, 4);
  if (!P) return null;
  const Q = truth ? P : (retry(() => { const v = [...P] as V3; const q = randInt(rng, 0, 2); v[q] = cl(v[q] + pick(rng, [-1, 1, 2])); return !onPl(E, v) ? v : null; }));
  const mod = [...E.n] as V3;
  const mi = randInt(rng, 0, 2);
  mod[mi] = cl(mod[mi] + pick(rng, [-2, -1, 1, 2]));
  const nm = isCrossZero(E.n, mod) ? null : mod;
  if (!nm) return null;
  const mult = mulV(E.n, kk);
  const E2: Pl = { n: mult, d: truth ? cl(E.d * kk) : cl(E.d * kk + pick(rng, [-2, 2, 3])) };
  const wrongMult = [...mult] as V3; wrongMult[mi] = cl(wrongMult[mi] + pick(rng, [-1, 1, 2]));
  if (isCrossZero(E.n, wrongMult)) return null;
  return [
    { text: truth ? `Ändert man in $${texPl(E)}$ nur die Zahl rechts vom Gleichheitszeichen in ${tn(d2)}, so entsteht eine zu E parallele Ebene.` : `Ändert man in $${texPl(E)}$ nur den Koeffizienten von $x_${mi + 1}$ auf ${tn(nm[mi])}, so entsteht eine zu E parallele Ebene.`, truth, hint: `Vergleiche die Normalenvektoren von $${texPl(E)}$ und der geänderten Ebene. Bleiben sie Vielfache?`,
      fact: truth ? "Die rechte Seite verschiebt die Ebene; die Normalenvektoren bleiben gleich, also sind die Ebenen parallel." : "Mit dem neuen Koeffizienten ist der Normalenvektor kein Vielfaches des alten mehr: Die Ebenen sind nicht parallel." },
    { text: truth ? "Ein Vektor, der auf beiden Spannvektoren einer Ebene senkrecht steht (und nicht der Nullvektor ist), ist ein Normalenvektor der Ebene." : "Ein Vektor, der auf einem Spannvektor einer Ebene senkrecht steht, ist ein Normalenvektor der Ebene.", truth, hint: `Muss ein Normalenvektor auf 1 Spannvektor oder auf 2 Spannvektoren senkrecht stehen?`,
      fact: truth ? "Ein Normalenvektor muss auf allen Richtungen der Ebene senkrecht stehen, also auf beiden Spannvektoren." : "Er muss auf beiden Spannvektoren senkrecht stehen; ein Spannvektor allein reicht nicht." },
    { text: `Die Ebene $x_${zi + 1}=0$ hat den Normalenvektor ${eAxis(truth ? zi : zj)}.`, truth, hint: `Lies an $x_${zi + 1}=0$ ab, welche Koeffizienten 0 sind.`, fact: `In der Gleichung kommt nur x${"₁₂₃"[zi]} vor: Der Normalenvektor hat dort die Zahl ≠ 0, sonst 0.` },
    { text: truth ? `Die Ebene $${texPl({ n: E.n, d: 0 })}$ enthält den Ursprung.` : `Die Ebene $${texPl(E)}$ enthält den Ursprung.`, truth, hint: `Setze $(0 | 0 | 0)$ in $${texPl(truth ? { n: E.n, d: 0 } : E)}$ ein. Ergibt die linke Seite die rechte?`, fact: truth ? "Mit x = 0 ergibt die linke Seite 0: Der Ursprung erfüllt die Gleichung." : "Mit x = 0 ergibt die linke Seite 0, rechts steht aber eine Zahl ≠ 0: Der Ursprung liegt nicht in E." },
    { text: `Die Gleichungen $${texPl(E, "E_1")}$ und $${texPl(E2, "E_2")}$ beschreiben dieselbe Ebene.`, truth, hint: `Vergleiche die Zahlen von $${texPl(E)}$ und $${texPl(E2)}$. Ist jede Zahl von E₂ dasselbe Vielfache?`, fact: truth ? "Alle Zahlen von E₂ sind das gleiche Vielfache der Zahlen von E₁." : "Die linke Seite ist ein Vielfaches, die rechte Seite aber nicht mit demselben Faktor: Die Ebenen sind parallel, aber verschieden." },
    { text: `Der Punkt $P\\left(${coordStr(Q).replace(/ \| /g, "\\,|\\,").replace(/−/g, "-")}\\right)$ liegt in der Ebene $${texPl(E)}$.`, truth, hint: `Setze den Punkt aus der Aussage in $${texPl(E)}$ ein. Stimmen beide Seiten?`, fact: truth ? "Setzt man die Koordinaten ein, ergibt die linke Seite die rechte." : "Setzt man die Koordinaten ein, ergibt die linke Seite nicht die rechte." },
    { text: `Der Vektor $${texVec(truth ? mulV(E.n, kk) : wrongMult)}$ ist ein Normalenvektor der Ebene $${texPl(E)}$.`, truth, hint: `Vergleiche, ob $${texVec(truth ? mulV(E.n, kk) : wrongMult)}$ ein Vielfaches von $${texVec(E.n)}$ ist.`, fact: truth ? "Er ist ein Vielfaches des Normalenvektors von E." : "Er ist kein Vielfaches des Normalenvektors von E (nicht alle drei Komponenten haben denselben Faktor)." },
    { text: truth ? `Die Ebene $${texPl(zeroE)}$ ist parallel zur $x_${zi + 1}$-Achse.` : `Die Ebene $${texPl(zeroE)}$ ist parallel zur $x_${zj + 1}$-Achse.`, truth, hint: `Vergleiche in $${texPl(zeroE)}$ den Koeffizienten von $x_${(truth ? zi : zj) + 1}$ mit 0 und die rechte Seite mit 0. Was folgt daraus für die $x_${(truth ? zi : zj) + 1}$-Achse?`, fact: truth ? `Die Richtung der Achse (x${"₁₂₃"[zi]}) steht senkrecht zum Normalenvektor, und der Ursprung liegt nicht in E.` : `Der Richtungsvektor der x${"₁₂₃"[zj]}-Achse steht nicht senkrecht auf dem Normalenvektor.` },
  ];
}
function asL2(rng: Rng): Draft | null {
  const truths = shuffle(rng, [true, false, coin(rng), coin(rng)]);
  const pool: Claim[][] = [];
  for (let k = 0; k < 4; k++) { const cs = l2Claims(rng, truths[k]); if (!cs) return null; pool.push(cs); }
  const idxs = take(rng, [0, 1, 2, 3, 4, 5, 6, 7], 4);
  const claims = idxs.map((ix, k) => pool[k][ix]);
  return { intro: [], steps: claims.map((c) => claimStep(c)), context: `as2-${idxs.join("")}` };
}
/** Stufe 3: Quantoren, Gegenbeispiel bzw. Begründung */
interface Q3 { text: string; truth: boolean; fact: string; hint: string; counter?: { right: string; wrongs: [string, string] }; reason?: { right: string; wrongs: [string, string] } }
function l3Claims(rng: Rng, truth: boolean): Q3[] | null {
  const n = randV(rng, -3, 3, { maxZeros: 1 });
  if (isZeroV(n) || gcdV(n) !== 1) return null;
  const d1 = randInt(rng, -6, 6), d2 = cl(d1 + pick(rng, [-3, -2, 2, 3])), k = pick(rng, [2, 3, -2]);
  const m = randV(rng, -3, 3, { maxZeros: 1 });
  if (isZeroV(m) || isCrossZero(n, m)) return null;
  const pl = (nn: readonly number[], d: number) => txtPl({ n: nn as V3, d });
  const q1c = {
    right: `E₁: ${pl(n, d1)} und E₂: ${pl(n, d2)}`,
    wrongs: [`E₁: ${pl(n, d1)} und E₂: ${pl(mulV(n, k), cl(d1 * k))}`, `E₁: ${pl(n, d1)} und E₂: ${pl(m, d2)}`] as [string, string],
  };
  const A = randV(rng, -2, 3), B = addV(A, randV(rng, -2, 2, { maxZeros: 1 })), dd = randV(rng, -2, 2, { maxZeros: 1 });
  const C0 = addV(A, mulV(subV(B, A), 2));
  if (isZeroV(subV(B, A)) || isZeroV(dd)) return null;
  const C1 = addV(A, dd), C2 = addV(B, randV(rng, -2, 2));
  const tripleOk = (P: V3, Q: V3, R: V3) => !isCrossZero(subV(Q, P), subV(R, P));
  if (!tripleOk(A, B, C1) || !tripleOk(A, B, C2) || tripleOk(A, B, C0)) return null;
  const pt = (P: readonly number[]) => `(${coordStr(P)})`;
  const ps = (P: V3, Q: V3, R: V3) => `A${pt(P)}, B${pt(Q)}, C${pt(R)}`;
  const n2 = mulV(n, k);
  return [
    { text: truth ? "Zwei Ebenen mit kollinearen Normalenvektoren sind parallel oder identisch." : "Zwei Ebenen mit kollinearen Normalenvektoren sind immer identisch.", truth, fact: truth ? "Kollineare Normalenvektoren bedeuten dieselbe Neigung; ob die Ebenen zusammenfallen, entscheidet die rechte Seite." : "Bei kollinearen Normalenvektoren entscheidet die rechte Seite: Es gibt auch parallele, verschiedene Ebenen.",
      hint: `Nimm $E_1\\colon\\ x_1=0$ und $E_2\\colon\\ x_1=1$. Sind ihre Normalenvektoren Vielfache voneinander?`,
      counter: q1c, reason: { right: "Kollineare Normalenvektoren bedeuten dieselbe Neigung; nur die rechte Seite entscheidet über Zusammenfallen.", wrongs: ["Kollineare Normalenvektoren führen immer zu Ebenen, die sich in genau einer gemeinsamen Geraden schneiden.", "Bei kollinearen Normalenvektoren sind die Ebenen stets identisch, weil sie dieselbe Neigung haben müssen."] } },
    { text: truth ? "Zu drei Punkten, die nicht auf einer Geraden liegen, gibt es genau eine Ebene." : "Zu drei verschiedenen Punkten gibt es immer genau eine Ebene.", truth, fact: truth ? "Die Verbindungsvektoren sind nicht kollinear und spannen genau eine Ebene auf." : "Liegen die Punkte auf einer Geraden, gibt es unendlich viele Ebenen durch sie.",
      hint: truth
        ? `Nimm $A(0 | 0 | 0)$, $B(1 | 0 | 0)$ und $C(0 | 1 | 0)$. Liegen die drei Punkte auf einer Geraden?`
        : `Nimm $A(0 | 0 | 0)$, $B(1 | 0 | 0)$ und $C(2 | 0 | 0)$. Liegen die drei Punkte auf einer Geraden?`,
      counter: { right: ps(A, B, C0), wrongs: [ps(A, B, C1), ps(A, B, C2)] }, reason: { right: "Die zwei Verbindungsvektoren sind nicht kollinear und spannen daher genau eine Ebene auf.", wrongs: ["Drei Punkte liegen immer auf einer gemeinsamen Geraden, daher gibt es eine eindeutige Ebene.", "Durch drei Punkte gehen stets unendlich viele Ebenen, weil man die Ebene frei drehen kann."] } },
    { text: truth ? "Parallele Ebenen haben kollineare Normalenvektoren." : "Parallele Ebenen haben denselben Normalenvektor.", truth, fact: truth ? "Parallele Ebenen haben dieselbe Neigung: Die Normalenvektoren sind Vielfache voneinander." : "Parallele Ebenen können Normalenvektoren verschiedener Länge haben (Vielfache voneinander).",
      hint: `Nimm $E_1\\colon\\ x_1+x_2=0$ und $E_2\\colon\\ 2x_1+2x_2=3$. Sind die Normalenvektoren gleich oder nur Vielfache?`,
      counter: { right: `E₁: ${pl(n, d1)} und E₂: ${pl(n2, cl(d1 * k + 1))}`, wrongs: [`E₁: ${pl(n, d1)} und E₂: ${pl(n, d2)}`, `E₁: ${pl(n, d1)} und E₂: ${pl(m, d2)}`] }, reason: { right: "Parallele Ebenen haben dieselbe Neigung, die Normalenvektoren sind also Vielfache voneinander.", wrongs: ["Parallele Ebenen haben dieselbe Gleichung, nur der Name der Ebene ist anders gewählt.", "Parallele Ebenen schneiden sich in einer Geraden, deshalb stimmen ihre Normalenvektoren überein."] } },
  ];
}
function asL3(rng: Rng): Draft | null {
  const truths = shuffle(rng, [coin(rng), coin(rng)]);
  const c0 = l3Claims(rng, truths[0]), c1 = l3Claims(rng, truths[1]);
  if (!c0 || !c1) return null;
  const idx = take(rng, [0, 1, 2], 2);
  const steps: ReturnType<typeof step>[] = [];
  let dup = false;
  [c0[idx[0]], c1[idx[1]]].forEach((c) => {
    const base = steps.length;
    steps.push(claimStep({ text: c.text, truth: c.truth, fact: c.fact, hint: c.hint }));
    const mk = (o: { right: string; wrongs: [string, string] }, instr: string, hint: string, wantFalse: boolean) => {
      if (new Set([o.right, ...o.wrongs]).size < 3) dup = true;
      const opts = shuffle(rng, [{ t: o.right, r: true }, { t: o.wrongs[0], r: false }, { t: o.wrongs[1], r: false }]);
      const st = step(instr, [{ t: "choice", options: opts.map((x) => x.t), answer: [opts.findIndex((x) => x.r)], mistakes: opts.map((x, i) => (x.r ? null : { option: i, message: wantFalse ? "Dieses Beispiel widerlegt die Aussage nicht." : "Diese Begründung passt nicht.", why: wantFalse ? "Ein Gegenbeispiel erfüllt die Voraussetzung, aber nicht die Behauptung." : "Die Begründung muss die Eigenschaft nennen, aus der die Aussage folgt.", tag: wantFalse ? "kein Gegenbeispiel" : "Begründung passt nicht", rule: wantFalse ? "Ein Gegenbeispiel erfüllt die Voraussetzung und verletzt die Behauptung." : "Die Begründung stützt genau die behauptete Eigenschaft.", next: "Prüfe jede Möglichkeit an der Aussage.", row: 0, short: o.right })).filter((m): m is NonNullable<typeof m> => !!m) }], hint, o.right, [W(wantFalse ? "Gegenbeispiel" : "Begründung", wantFalse ? `Dieses Beispiel erfüllt die Voraussetzung, aber nicht die Behauptung: ${o.right}` : o.right)]);
      st.showIf = { step: base, equals: [wantFalse ? 1 : 0] };
      return st;
    };
    steps.push(mk(c.counter!, "Welches Beispiel zeigt, dass die Aussage falsch ist?", `Ein Gegenbeispiel erfüllt die Voraussetzung „${c.text}“, aber nicht ihre Behauptung.`, true));
    steps.push(mk(c.reason!, "Welche Begründung passt?", `Welche Eigenschaft von Normalenvektoren und Ebenen erklärt die Aussage „${c.text}“?`, false));
  });
  if (dup) return null;
  return { intro: [], steps, context: `as3-${idx.join("")}-${truths.join()}` };
}
reg("ebene-nk-aussagen", asL1, asL2, asL3);
void AX; void plFromNormal; void vT; void addV; void subV; void txtPl;
