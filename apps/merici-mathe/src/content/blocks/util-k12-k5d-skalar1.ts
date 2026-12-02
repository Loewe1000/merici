// Jahrgang 12/13 · Kapitel 5.8 (Teil 1, Datei k12-k5d): skalar-berechnen, skalar-koordinate-bestimmen, skalar-orthogonaler-vektor, skalar-rechengesetze.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.8. Formeln als Formel-Baustein, Einheiten (wo es sie gibt) in jeder Zeile.

import type { BlockDef, Content, Rng } from "../types";
import {N, quadVec, addV, choiceOf, cl, coin, crossV, dotV, fm, gcdV, isCollinear, isZeroV, mulV, n2V, normV, pick, pm, randInt, randV, shuffle, singleFixed, multiFixed, step, subV, tn, tp, texCol, texVec, vecInput, type V3, type Wrong, facTex} from "./util-k12-k5";
import { mergeSteps } from "./util-k12-k5c";
import {colTxt, dotChain, dotChainTex, dotMistakes, dotProds, dotSum, dotTxt, mt, mx, NM2, orthoVec, ptxt, reduceFrac, regTo, rowsTex, sqSumTex, sumVals, type Draft, V, vecLines, W} from "./util-k12-k5d";

export const skalar1Blocks: BlockDef[] = [];
const reg = regTo(skalar1Blocks);
/** c·name + c0 als TeX (Faktor 1 entfällt) */
const linTex = (coef: number, name: string, c0: number): string => `${coef === 1 ? "" : coef === -1 ? "-" : tn(coef)}${name}${c0 >= 0 ? "+" : ""}${tn(c0)}`;
const nz = (rng: Rng, lo: number, hi: number): number => { for (;;) { const v = randInt(rng, lo, hi); if (v !== 0) return v; } };
const OK_NO = (rng: Rng, orth: boolean, q: string, why: string): ReturnType<typeof step> => {
  void rng; void why;
  return step(q, [{ ...singleFixed([{ text: "Ja, sie sind orthogonal.", message: "Das Skalarprodukt ist nicht 0, also stehen sie nicht senkrecht aufeinander.", next: "Das Skalarprodukt entscheidet: Genau bei 0 sind zwei Vektoren orthogonal.", short: "Nur bei Skalarprodukt 0 sind zwei Vektoren orthogonal." }, { text: "Nein, sie sind nicht orthogonal.", message: "Das Skalarprodukt ist 0, also stehen sie senkrecht aufeinander.", next: "Das Skalarprodukt entscheidet: Genau bei 0 sind zwei Vektoren orthogonal.", short: "Skalarprodukt 0 bedeutet orthogonal." }], orth ? 0 : 1) }], `Vergleiche dein Skalarprodukt mit 0. Ist es genau 0, stehen die Vektoren senkrecht aufeinander.`, orth ? "Ja, sie sind orthogonal." : "Nein, sie sind nicht orthogonal.", []);
};

// ===========================================================================
// 1. skalar-berechnen

/** a und b für Stufe 1: Nullen, ganze Zahlen; orth = Skalarprodukt 0 */
function pairLv1(rng: Rng, orth: boolean): [V3, V3] | null {
  let a: V3, b: V3;
  if (orth) {
    const z = randInt(rng, 0, 2);
    const [p, q] = [0, 1, 2].filter((i) => i !== z);
    a = [0, 0, 0]; b = [0, 0, 0];
    a[p] = nz(rng, -6, 6); a[q] = nz(rng, -6, 6);
    const s = coin(rng) ? 1 : -1;
    b[p] = a[q] * s; b[q] = -a[p] * s;
    b[z] = coin(rng, 0.35) ? 0 : randInt(rng, -5, 5);
    a[z] = 0;
  } else {
    a = randV(rng, -6, 6, { minZeros: 1, maxZeros: 1 });
    b = randV(rng, -6, 6, { minZeros: 1, maxZeros: 2 });
  }
  if (isZeroV(a) || isZeroV(b)) return null;
  if (Math.abs(dotV(a, b)) > 60) return null;
  if (orth !== (dotV(a, b) === 0)) return null;
  if (b.some((x) => Math.abs(x) > 8)) return null;
  return coin(rng) ? [a, b] : [b, a];
}
function berLv1(rng: Rng): Draft | null {
  const orth = rng() < 0.4;
  const ab = pairLv1(rng, orth);
  if (!ab) return null;
  const [a, b] = ab;
  const [na, nb] = pick(rng, NM2);
  const prods = a.map((x, i) => cl(x * b[i]));
  const val = dotV(a, b);
  const g = mx().t("=");
  prods.forEach((p, i) => {
    if (i) g.t("+");
    g.num(p, [
      ...(a[i] + b[i] !== p ? [pm(cl(a[i] + b[i]), "Das ist die Summe; hier wird multipliziert.", "Beim Skalarprodukt werden die Komponenten, die untereinander stehen, multipliziert.", "Multipliziere die beiden Zahlen.", 0, undefined, "dot.summe-statt-produkt")] : []),
      ...(p < 0 ? [pm(-p, "Beachte das Vorzeichen: Plus mal Minus ist Minus.", "Ein Produkt mit genau einer negativen Zahl ist negativ.", "Prüfe die Vorzeichen der beiden Faktoren.", 0, undefined, "dot.vorzeichen")] : []),
    ], { width: 3 });
  });
  const s1 = step("Berechne die drei Produkte.", [mt(`${V(na)}\\cdot ${V(nb)}=${dotSum(a, b)}`), g.done()], `Rechne jedes der drei Produkte einzeln aus. Minus mal Plus ergibt Minus, Minus mal Minus ergibt Plus.`, `${prods.join(" + ")}`, [
    W("Komponenten multiplizieren", "Die erste mit der ersten, die zweite mit der zweiten, die dritte mit der dritten Komponente.", `${V(na)}\\cdot ${V(nb)}=${texCol(a.map(tn))}\\cdot ${texCol(b.map(tn))}=${dotSum(a, b)}=${sumVals(prods)}`),
  ]);
  s1.hintRetry = `Für das erste Produkt multiplizierst du ${ptxt(a[0])} mit ${ptxt(b[0])}. Die beiden anderen entstehen genauso aus den Komponenten darunter.`;
  const s2 = step("Berechne das Skalarprodukt. Es ist eine Zahl, kein Vektor.", [mx().t(`${V(na)}\\cdot ${V(nb)}=`).num(val, dotMistakes(a, b), { width: 3 }).done()], `Addiere die drei Produkte aus Schritt 1. Beachte, welche davon negativ sind.`, String(val), [
    W("Produkte addieren", "Das Skalarprodukt ist die Summe der drei Produkte.", dotChain(na, nb, a, b)),
  ]);
  s2.hintRetry = `Die Produkte stehen so untereinander: ${dotTxt(a, b)}. Addiere sie mit ihren Vorzeichen.`;
  const s3 = OK_NO(rng, orth, `Sind die Vektoren ${na} und ${nb} orthogonal?`, "");
  s3.worked = [W("Orthogonal?", orth ? "Das Skalarprodukt ist 0." : "Das Skalarprodukt ist nicht 0.", `${V(na)}\\cdot ${V(nb)}=${tn(val)}${orth ? `\\ \\Rightarrow\\ ${V(na)}\\perp ${V(nb)}` : `\\neq 0\\ \\Rightarrow\\ ${V(na)}\\not\\perp ${V(nb)}`}`)];
  return { intro: [vecLines([[na, a], [nb, b]])], steps: [s1, s2, s3], context: "ber1" };
}

const ordinal = (n: number) => ["", "ersten", "zweiten", "dritten"][n];
void ordinal;

function berLv2(rng: Rng): Draft | null {
  if (coin(rng)) {
    // Vektoren: a·b, a·a, Betrag
    const [na, nb] = pick(rng, NM2);
    const a = randV(rng, -5, 5, { maxZeros: 1 }), b = randV(rng, -5, 5, { maxZeros: 1 });
    if (isZeroV(a) || isZeroV(b)) return null;
    if (a.every((x) => x >= 0) || a.every((x) => x <= 0) && b.every((x) => x <= 0)) return null;
    const val = dotV(a, b), n = n2V(a);
    if (val === 0 || n < 5) return null;
    const s1 = step(`Berechne das Skalarprodukt von ${na} und ${nb}.`, [mx().t(`${V(na)}\\cdot ${V(nb)}=`).num(val, dotMistakes(a, b), { width: 3 }).done()], `Bilde die Produkte: ${ptxt(a[0])} · ${ptxt(b[0])} und die beiden anderen. Achte auf die Vorzeichen.`, String(val), [W("Skalarprodukt", "Produkte bilden, dann addieren.", dotChain(na, nb, a, b))]);
    s1.hintRetry = `Beginne mit ${ptxt(a[0])} · ${ptxt(b[0])}. Die drei Produkte trägst du dann untereinander ein.`;
    const s2 = step(`Berechne das Skalarprodukt von ${na} mit sich selbst.`, [mx().t(`${V(na)}\\cdot ${V(na)}=`).num(n, dotMistakes(a, a), { width: 3 }).done()], `Quadriere die Komponenten von ${na}: ${ptxt(a[0])}, ${ptxt(a[1])}, ${ptxt(a[2])}.`, String(n), [W("Skalarprodukt mit sich selbst", "Jede Komponente wird quadriert; das Ergebnis ist nie negativ.", dotChain(na, na, a, a))]);
    s2.hintRetry = `Quadriere zuerst ${ptxt(a[0])}: ${ptxt(a[0])}². Die drei Quadrate addierst du danach.`;
    const sq = Math.sqrt(n);
    const isSq = Math.abs(sq - Math.round(sq)) < 1e-9;
    const rightT = isSq ? String(Math.round(sq)) : `√${n}`;
    const wrongsT = isSq ? [String(n), String(2 * Math.round(sq)), String(Math.round(sq) + 1)] : [String(n), n % 2 === 0 ? String(n / 2) : String(2 * n), String(n * n)];
    const msgW = (t: string) => (t === String(n) ? `Das ist ${na} · ${na}, also der Betrag zum Quadrat. Ziehe noch die Wurzel.` : "Der Betrag ist die Wurzel aus a · a; Verdoppeln, Halbieren oder Quadrieren führt nicht zum Betrag.");
    const s3 = step(`Welchen Wert hat der Betrag von ${na}?`, [choiceOf(rng, rightT, wrongsT.map((t) => ({ text: t, message: msgW(t), why: "Der Betrag ist die Wurzel aus dem Skalarprodukt des Vektors mit sich selbst.", next: "Ziehe die Wurzel aus dem Skalarprodukt mit sich selbst.", short: t === String(n) ? "Das ist das Quadrat des Betrags." : "Der Betrag ist die Wurzel aus a · a." })))], `Ziehe die Wurzel aus $${tp(a[0])}$² + $${tp(a[1])}$² + $${tp(a[2])}$² und vergleiche mit den Optionen.`, rightT, [W("Betrag", "Skalarprodukt mit sich selbst, dann die Wurzel.", `\\left|${V(na)}\\right|=\\sqrt{${V(na)}\\cdot ${V(na)}}=\\sqrt{${tn(n)}}${isSq ? `=${tn(Math.round(sq))}` : ""}`)]);
    return { intro: [vecLines([[na, a], [nb, b]])], steps: [s1, s2, s3], context: "ber2-vek" };
  }
  // Geraden: Richtungsvektoren
  const orth = rng() < 0.45;
  const u = randV(rng, -4, 4, { maxZeros: 1 });
  if (isZeroV(u)) return null;
  let v: V3 | null;
  if (orth) v = orthoVec(rng, u, -4, 4);
  else v = randV(rng, -4, 4, { maxZeros: 1 });
  if (!v || isZeroV(v) || (dotV(u, v) === 0) !== orth) return null;
  if (!u.some((x) => x < 0) && !v.some((x) => x < 0)) return null;
  const val = dotV(u, v);
  const s1 = step("Berechne das Skalarprodukt der beiden Richtungsvektoren.", [mx().t("\\vec{u}\\cdot\\vec{v}=").num(val, dotMistakes(u, v), { width: 3 }).done()], `Bilde die Produkte: $${tp(u[0])}$ · $${tp(v[0])}$ und die beiden anderen. Welche Vorzeichen entstehen?`, String(val), [W("Skalarprodukt", "Produkte bilden, dann addieren.", dotChain("u", "v", u, v))]);
  s1.hintRetry = `Beginne mit ${ptxt(u[0])} · ${ptxt(v[0])}. Die drei Produkte trägst du dann untereinander ein.`;
  const s2 = OK_NO(rng, orth, "Sind die beiden Geraden orthogonal?", "");
  s2.worked = [W("Orthogonal?", "Zwei Geraden sind orthogonal, wenn ihre Richtungsvektoren orthogonal sind.", `\\vec{u}\\cdot\\vec{v}=${orth ? "0\\ \\Rightarrow\\ g\\perp h" : `${tn(val)}\\neq 0\\ \\Rightarrow\\ g\\not\\perp h`}`)];
  const f = pick(rng, [2, 3, -2]);
  const s3 = step(`Der Richtungsvektor von h wird durch ${tn(f)}v ersetzt. Berechne u · (${tn(f)}v).`, [mx().t(`${V("u")}\\cdot\\left(${tn(f)}\\cdot ${V("v")}\\right)=`).num(f * val, [...(val !== 0 ? [pm(val, "Der Faktor fehlt noch: Er multipliziert das Skalarprodukt.", "(f·v) · u = f · (u · v).", "Multipliziere dein Ergebnis aus Schritt 1 mit dem Faktor.", 0, undefined, "ges.faktor-fehlt")] : [])].filter((m) => m.value !== f * val), { width: 3 }).done()], `Du kennst u · v aus Schritt 1. Was ändert der Faktor ${tn(f)} davor?`, String(f * val), [W("Faktor herausziehen", "Es gilt u · (f·v) = f · (u · v).", `${V("u")}\\cdot\\left(${tn(f)}\\cdot ${V("v")}\\right)=${tn(f)}\\cdot ${tp(val)}=${tn(f * val)}`)]);
  s3.hintRetry = `Das Skalarprodukt aus Schritt 1 ist ${fm(val)}. Multipliziere diese Zahl mit ${fm(f)}.`;
  return { intro: [{ t: "text", parts: ["Die Gerade g hat den Richtungsvektor u, die Gerade h den Richtungsvektor v."] }, vecLines([["u", u], ["v", v]])], steps: [s1, s2, s3], context: "ber2-geraden" };
}

const WURZ = [2, 3, 5];
const sqrtTex = (m: number) => `\\sqrt{${m}}`;
function berLv3(rng: Rng): Draft | null {
  const kind = pick(rng, ["lin", "lin", "wurzel", "wurzel", "aussage", "aussage"] as const);
  if (kind === "lin") {
    const orth = rng() < 0.4;
    const a = randV(rng, -3, 3, { maxZeros: 1 }), b = randV(rng, -3, 3, { maxZeros: 1 });
    const [r, s] = pick(rng, [[2, 1], [2, -1], [3, 1], [1, 2], [1, -2], [-2, 1], [3, -2], [2, 3]] as [number, number][]);
    if (isZeroV(a) || isZeroV(b) || isCollinear(a, b)) return null;
    const w = addV(mulV(a, r), mulV(b, s));
    if (isZeroV(w)) return null;
    let c: V3 | null;
    if (orth) c = orthoVec(rng, w, -4, 4);
    else c = randV(rng, -4, 4, { maxZeros: 1 });
    if (!c || isZeroV(c) || (dotV(w, c) === 0) !== orth) return null;
    const val = dotV(w, c);
    const expr = `${facTex(r)}${V("a")}${s < 0 ? "-" : "+"}${Math.abs(s) === 1 ? "" : String(Math.abs(s))}${V("b")}`;
    const ra = r === 1 ? a : mulV(a, r);
    const s1 = step("Berechne den Vektor, der in der Klammer steht.", [vecInput(w, { lead: `${expr}=`, wrongs: [
      { v: addV(a, mulV(b, s)), message: "Der Faktor vor a gehört zu jeder Komponente von a.", next: "Vervielfache zuerst a und b, dann addiere die Spalten." } as Wrong,
      { v: addV(mulV(a, r), b), message: "Der Faktor vor b gehört zu jeder Komponente von b.", next: "Vervielfache zuerst a und b, dann addiere die Spalten." } as Wrong,
      { v: subV(mulV(a, r), mulV(b, s)), message: "Prüfe das Rechenzeichen zwischen den beiden Vielfachen.", next: "Vervielfache zuerst a und b, dann addiere die Spalten." } as Wrong,
    ] })], `Setze zuerst ${tn(r)} mal a und ${tn(s)} mal b komponentenweise. Was steht dann in der Klammer?`, colTxt(w), [W("Linearkombination", "Erst vervielfachen, dann komponentenweise addieren.", `${expr}=${r === 1 ? "" : `${tn(r)}\\cdot `}${texVec(a)}${s < 0 ? "-" : "+"}${Math.abs(s) === 1 ? "" : `${tn(Math.abs(s))}\\cdot `}${texVec(b)}=${texVec(ra)}${s < 0 ? "-" : "+"}${texVec(mulV(b, Math.abs(s)))}=${texVec(w)}`)]);
    s1.hintRetry = `Die erste Komponente entsteht aus ${fm(r)} · ${ptxt(a[0])} ${s < 0 ? "−" : "+"} ${Math.abs(s) === 1 ? "" : `${fm(Math.abs(s))} · `}${ptxt(b[0])}. Rechne sie aus, dann die beiden anderen.`;
    const wrongDot = [dotV(a, c) + dotV(b, c)].filter((x) => x !== val);
    const s2 = step("Berechne das Skalarprodukt dieses Vektors mit c.", [mx().t(`\\left(${expr}\\right)\\cdot ${V("c")}=`).num(val, [...dotMistakes(w, c), ...wrongDot.map((x) => pm(x, "Die Faktoren in der Klammer wurden nicht beachtet.", "Der Vektor in der Klammer ist 2a + b, nicht a + b.", "Bilde zuerst den Vektor in der Klammer, dann das Skalarprodukt.", 0, undefined, "dot.faktoren"))], { width: 3 }).done()], `Nimm den Vektor aus der Klammer und multipliziere mit c. Beginne mit der Komponente $${tp(c[0])}$.`, String(val), [W("Skalarprodukt", "Der Vektor aus der Klammer mal c.", dotChainTex(`\\left(${expr}\\right)`, V("c"), w, c))]);
    s2.hintRetry = `Das erste Produkt ist ${ptxt(w[0])} · ${ptxt(c[0])}. Es hat ein ${w[0] * c[0] < 0 ? "Minuszeichen" : "Pluszeichen"}.`;

    const s3 = OK_NO(rng, orth, "Steht der Vektor aus der Klammer senkrecht auf c?", "");
    s3.worked = [W("Orthogonal?", orth ? "Das Skalarprodukt ist 0." : "Das Skalarprodukt ist nicht 0.", `\\left(${expr}\\right)\\cdot ${V("c")}=${tn(val)}${orth ? "=0" : "\\neq 0"}`)];
    return { intro: [vecLines([["a", a], ["b", b], ["c", c]])], steps: [s1, s2, s3], context: "ber3-lin" };
  }
  if (kind === "wurzel") {
    const m = pick(rng, WURZ);
    const orth = coin(rng);
    let p: number, q: number, r: number, s: number;
    if (orth) {
      p = randInt(rng, -3, 3); r = randInt(rng, -3, 3); q = nz(rng, -3, 3);
      const num = -(m + p * r);
      if (num % q !== 0) return null;
      s = num / q;
    } else {
      p = randInt(rng, -3, 3); q = randInt(rng, -3, 3); r = randInt(rng, -3, 3); s = randInt(rng, -3, 3);
    }
    if (Math.abs(s) > 5) return null;
    const val = m + p * r + q * s;
    if ((val === 0) !== orth) return null;
    if (p === 0 && q === 0) return null;
    if (r === 0 && s === 0) return null;
    const pos = randInt(rng, 0, 2);
    const mk = (x: number, y: number): (number | string)[] => { const o = [x, y]; const out: (number | string)[] = []; let k = 0; for (let i = 0; i < 3; i++) out.push(i === pos ? sqrtTex(m) : o[k++]); return out; };
    const av = mk(p, q), bv = mk(r, s);
    const rest = (u: (number | string)[], w: (number | string)[]) => [0, 1, 2].filter((i) => i !== pos).map((i) => `${tp(u[i] as number)}\\cdot ${tp(w[i] as number)}`);
    const termsTex = [0, 1, 2].map((i) => (i === pos ? `${sqrtTex(m)}\\cdot ${sqrtTex(m)}` : `${tp(av[i] as number)}\\cdot ${tp(bv[i] as number)}`)).join("+");
    const s1 = step("Berechne das Produkt der beiden Wurzeln.", [mx().t(`${sqrtTex(m)}\\cdot ${sqrtTex(m)}=`).num(m, [pm(2 * m, "Hier wird multipliziert, nicht addiert.", "Eine Wurzel mit sich selbst multipliziert ergibt den Radikanden.", "Was ergibt √a mal √a?", 0, undefined, "dot.wurzel")], { width: 3 }).done()], `Was ergibt √${m} · √${m}? Denk an die Wurzelregel.`, String(m), [W("Wurzel mal Wurzel", "√m · √m = m.", `${sqrtTex(m)}\\cdot ${sqrtTex(m)}=${m}`)]);
    const wrongs2: ReturnType<typeof pm>[] = [pm(val - m, "Die Komponenten mit der Wurzel gehören auch zum Skalarprodukt.", "Das Skalarprodukt hat drei Summanden; einer davon ist √m · √m.", "Vergiss nicht, die Wurzelkomponenten zu multiplizieren.", 0, undefined, "dot.fehlend")].filter((x) => x.value !== val);
    const s2 = step("Berechne das Skalarprodukt.", [mt(`${V("a")}\\cdot ${V("b")}=${termsTex}`), mx().t("=").num(val, wrongs2, { width: 3 }).done()], `Nimm das Wurzelprodukt aus Schritt 1 und addiere die Produkte der Zahlenkomponenten. Welche Vorzeichen haben sie?`, String(val), [W("Skalarprodukt", "Die Produkte der Komponenten addieren.", `${V("a")}\\cdot ${V("b")}=${termsTex}=${[0, 1, 2].map((i) => (i === pos ? tn(m) : tn((av[i] as number) * (bv[i] as number)))).reduce((acc, x, i) => acc + (i === 0 || x.startsWith("-") ? x : `+${x}`), "")}=${tn(val)}`)]);
    s2.hintRetry = `Das Wurzelprodukt aus Schritt 1 ist ${fm(m)}. Addiere dann die beiden Produkte der Zahlenkomponenten.`;
    void rest;
    const s3 = OK_NO(rng, orth, "Sind a und b orthogonal?", "");
    s3.worked = [W("Orthogonal?", orth ? "Das Skalarprodukt ist 0." : "Das Skalarprodukt ist nicht 0.", `${V("a")}\\cdot ${V("b")}=${tn(val)}${orth ? "=0" : "\\neq 0"}`)];
    return { intro: [vecLines([["a", av], ["b", bv]])], steps: [s1, s2, s3], context: "ber3-wurzel" };
  }
  return aussagen(rng);
}

// Aussagen über das Skalarprodukt (Mehrfachauswahl)
interface Aus { text: string; ok: boolean; msg: string; next: string }
const AUSSAGEN: Aus[] = [
  { text: "Der Nullvektor ist zu jedem Vektor orthogonal.", ok: true, msg: "Für den Nullvektor ist das Skalarprodukt mit jedem Vektor 0.", next: "Rechne o · a aus: Jede Komponente ist 0." },
  { text: "Sind a und b beide nicht der Nullvektor und ist a · b = 0, so stehen sie senkrecht aufeinander.", ok: true, msg: "Skalarprodukt 0 bedeutet bei Vektoren, die nicht der Nullvektor sind: senkrecht.", next: "Denke an cos(α) = 0." },
  { text: "Das Skalarprodukt a · a ist nie negativ.", ok: true, msg: "a · a ist eine Summe von Quadraten und damit nie negativ.", next: "Jede Komponente wird quadriert." },
  { text: "Das Skalarprodukt zweier Vektoren ist eine Zahl.", ok: true, msg: "Das Ergebnis ist eine einzige Zahl.", next: "Multiplikation und Addition von Zahlen ergeben eine Zahl." },
  { text: "Es gilt a · b = b · a.", ok: true, msg: "Das Skalarprodukt ist kommutativ.", next: "Vertausche die Faktoren in jedem Produkt." },
  { text: "Das Skalarprodukt zweier Vektoren ist wieder ein Vektor.", ok: false, msg: "Das Skalarprodukt ist eine Zahl, kein Vektor.", next: "Was entsteht, wenn du die Produkte der Komponenten addierst?" },
  { text: "Aus a · b = 0 folgt immer, dass a oder b der Nullvektor ist.", ok: false, msg: "Zwei Vektoren, die nicht der Nullvektor sind, können senkrecht aufeinander stehen, z. B. (1 | 0 | 0) und (0 | 1 | 0).", next: "Finde zwei Vektoren mit Skalarprodukt 0, die nicht o sind." },
  { text: "Ist a · b negativ, so sind a und b parallel.", ok: false, msg: "Ein negatives Skalarprodukt bedeutet einen stumpfen Winkel, nicht parallel.", next: "Denke an das Vorzeichen von cos(α)." },
  { text: "Aus a · b = a · c folgt immer b = c.", ok: false, msg: "Das stimmt nicht: Ist a · (b − c) = 0, dann ist b − c nur senkrecht zu a.", next: "Suche ein Beispiel mit a · b = a · c, aber b ≠ c." },
  { text: "Es gilt a · a = |a|.", ok: false, msg: "a · a ist das Quadrat des Betrags: a · a = |a|².", next: "Rechne a · a für (3 | 4 | 0) aus und vergleiche mit |a|." },
  { text: "Die Vektoren (2 | 3 | 1) und (3 | 2 | 1) sind orthogonal, weil in beiden dieselben Zahlen vorkommen.", ok: false, msg: "Gleiche Zahlen genügen nicht: Das Skalarprodukt ist 6 + 6 + 1 = 13.", next: "Bilde das Skalarprodukt." },
  { text: "Das Skalarprodukt ändert sich nicht, wenn man a und b vertauscht.", ok: true, msg: "Das Skalarprodukt ist kommutativ.", next: "Vertausche die Faktoren in jedem Produkt." },
];
function aussagen(rng: Rng): Draft | null {
  const nRight = coin(rng) ? 1 : 2;
  const rights = shuffle(rng, AUSSAGEN.filter((x) => x.ok)).slice(0, nRight);
  const wrongs = shuffle(rng, AUSSAGEN.filter((x) => !x.ok)).slice(0, 4 - nRight);
  const all = shuffle(rng, [...rights, ...wrongs]);
  if (new Set(all.map((x) => x.text)).size !== all.length) return null;
  const rightIdx = all.map((x, i) => (x.ok ? i : -1)).filter((i) => i >= 0);
  const ch = multiFixed(all.map((x) => ({ text: x.text, message: x.msg, next: x.next, short: x.msg })), rightIdx);
  const a = randV(rng, -4, 4, { maxZeros: 1 });
  if (isZeroV(a)) return null;
  const s0 = step("Berechne a · a für den gegebenen Vektor.", [mx().t(`${V("a")}\\cdot ${V("a")}=`).num(n2V(a), dotMistakes(a, a), { width: 3 }).done()], `Quadriere die Komponenten von a: ${ptxt(a[0])}, ${ptxt(a[1])}, ${ptxt(a[2])}.`, String(n2V(a)), [W("Skalarprodukt mit sich selbst", "Die Quadrate der Komponenten addieren.", dotChain("a", "a", a, a))]);
  s0.hintRetry = `Quadriere zuerst ${ptxt(a[0])}. Die drei Quadrate addierst du danach.`;
  const s = step("Welche Aussagen über das Skalarprodukt sind richtig?", [ch], `Nimm für a deine Zahlen $${tp(a[0])}$, $${tp(a[1])}$, $${tp(a[2])}$ und setze sie in jede Aussage ein.`, rightIdx.map((i) => all[i].text).join(" / "), all.map((x) => W(x.ok ? "richtig" : "falsch", x.msg)));
  return { intro: [vecLines([["a", a]])], steps: [s0, s], context: "ber3-aussage" };
}
reg("skalar-berechnen", berLv1, berLv2, berLv3);

// ===========================================================================
// 2. skalar-koordinate-bestimmen

const LETTERS = ["c", "k", "m", "z"];
const eqCoef = (x: number, v: string): string => (x === 0 ? "" : x === 1 ? `+${v}` : x === -1 ? `-${v}` : x > 0 ? `+${x}${v}` : `${x}${v}`);
/** Gleichung als Zeichenkette für das Gleichungsfeld: "6-8+5c=0" */
const eqStr = (consts: number[], coef: number, v: string): string => `${consts.length ? sumVals(consts) : "0"}${eqCoef(coef, v)}=0`;

function koordBase(rng: Rng, o: { akChoices: number[]; frac?: boolean }): { a: V3; b: (number | string)[]; k: number; v: string; known: number[]; c: number; K: number; ak: number } | null {
  const k = randInt(rng, 0, 2);
  const v = pick(rng, LETTERS);
  const others = [0, 1, 2].filter((i) => i !== k);
  const ak = pick(rng, o.akChoices);
  const a: V3 = [0, 0, 0];
  const b: (number | string)[] = [0, 0, 0];
  a[k] = ak; b[k] = v;
  others.forEach((i) => { a[i] = nz(rng, -5, 5); b[i] = nz(rng, -5, 5); });
  const K = others.reduce((s, i) => s + a[i] * (b[i] as number), 0);
  const c = -K / ak;
  if (K === 0 || Math.abs(K) > 40) return null;
  const isInt = Number.isInteger(c);
  if (o.frac ? isInt : !isInt) return null;
  if (Math.abs(c) > 12 && !o.frac) return null;
  return { a, b, k, v, known: others.map((i) => a[i] * (b[i] as number)), c, K, ak };
}
function koordLv1(rng: Rng): Draft | null {
  const g = koordBase(rng, { akChoices: [1, 1, 1, -1] });
  if (!g) return null;
  const { a, b, k, v, K, ak } = g;
  const others = [0, 1, 2].filter((i) => i !== k);
  const bTex = texCol(b.map((x) => (typeof x === "number" ? tn(x) : x)));
  const c = -K / ak;
  const p0 = a[others[0]] * (b[others[0]] as number);
  const s1 = step(`Berechne die Summe der Produkte, in denen ${v} nicht vorkommt.`, [mt(`${V("a")}\\cdot ${V("b")}=${[0, 1, 2].map((i) => (i === k ? `${tp(ak)}\\cdot ${v}` : `${tp(a[i])}\\cdot ${tp(b[i] as number)}`)).join("+")}`), mx().t(`${others.map((i) => `${tp(a[i])}\\cdot ${tp(b[i] as number)}`).join("+")}=`).num(K, [pm(others.reduce((s, i) => s + Math.abs(a[i] * (b[i] as number)), 0), "Beachte die Vorzeichen der Produkte.", "Ein Produkt mit einer negativen Zahl ist negativ.", "Rechne beide Produkte einzeln und addiere.", 0, undefined, "dot.vorzeichen"), ...others.map((i) => pm(a[i] * (b[i] as number), "Ein Produkt fehlt: Beide Produkte ohne Unbekannte gehören in die Summe.", "Die Summe hat zwei Produkte ohne c.", "Rechne beide Produkte und addiere sie.", 0, undefined, "dot.fehlend"))].filter((m) => m.value !== K), { width: 3 }).done()], `Welche zwei Produkte ohne ${v} gehören zur Summe? Achte auf die Vorzeichen.`, `Produkte ohne ${v}: ${others.map((i) => `${fm(a[i])}·${fm(b[i] as number)}`).join(" + ")} = ${fm(K)}.`, [
    W("Skalarprodukt ansetzen", "Das Skalarprodukt aus den drei Produkten.", `${V("a")}\\cdot ${V("b")}=${texCol(a.map(tn))}\\cdot ${bTex}=${[0, 1, 2].map((i) => (i === k ? `${tp(ak)}\\cdot ${v}` : `${tp(a[i])}\\cdot ${tp(b[i] as number)}`)).join("+")}`),
    W("Zahlen zusammenfassen", "Die beiden Produkte ohne Unbekannte addieren.", `${others.map((i) => `${tp(a[i])}\\cdot ${tp(b[i] as number)}`).join("+")}=${sumVals(others.map((i) => a[i] * (b[i] as number)))}=${tn(K)}`),
  ]);
  s1.hintRetry = `Rechne zuerst ${ptxt(a[others[0]])} · ${ptxt(b[others[0]] as number)}${p0 < 0 ? ", dieses Produkt ist negativ" : ""}. Danach kommt das zweite Produkt dazu.`;
  const lead = `${tn(K)}${ak === 1 ? "+" : ak === -1 ? "-" : (ak > 0 ? "+" : "-")}${Math.abs(ak) === 1 ? "" : tn(Math.abs(ak)) + "\\cdot "}${v}=0\\ \\Rightarrow\\ ${v}=`;
  const s2 = step(`Bestimme ${v} so, dass die Vektoren a und b orthogonal sind.`, [mx().t(lead).num(c, [pm(-c, "Prüfe das Vorzeichen: Die Zahl muss die Summe zu 0 ergänzen.", "Aus K + c = 0 folgt c = −K.", "Bringe die Zahl auf die andere Seite: Das Vorzeichen wechselt.", 0, undefined, "koord.vorzeichen")], { width: 3 }).done()], `Du hast die Summe der Produkte ohne ${v}. Was muss ${v} leisten, damit das Skalarprodukt 0 wird?`, `Skalarprodukt 0 setzen: ${fm(K)} + ${fm(ak)}·${v} = 0 ⇒ ${v} = ${fm(c)}.`, [
    W("Gleichung lösen", "Das Skalarprodukt ist 0, wenn die Summe 0 ergibt.", `${tn(K)}${ak === 1 ? "+" : ak === -1 ? "-" : (ak > 0 ? "+" : "-")}${Math.abs(ak) === 1 ? "" : tn(Math.abs(ak)) + "\\cdot "}${v}=0\\ \\Rightarrow\\ ${v}=${tn(c)}`),
    W("Probe", "Mit dem Wert das Skalarprodukt ausrechnen.", `${V("a")}\\cdot ${V("b")}=${[0, 1, 2].map((i) => (i === k ? `${tp(ak)}\\cdot ${tp(c)}` : `${tp(a[i])}\\cdot ${tp(b[i] as number)}`)).join("+")}=0`),
  ]);
  s2.hintRetry = `Setze das Skalarprodukt 0: ${fm(K)} + ${fm(ak)} · ${v} = 0. Welche Zahl ergänzt ${fm(K)} zu 0?`;
  return { intro: [vecLines([["a", a], ["b", b]])], steps: [s1, s2], context: "koord1" };
}
function koordLv2(rng: Rng): Draft | null {
  const g = koordBase(rng, { akChoices: [2, 3, 4, 5, -2, -3, -4, 5, 6, 7], frac: true });
  if (!g) return null;
  const { a, b, k, v, K, ak, c, known } = g;
  const [n, d] = reduceFrac(-K, ak);
  if (d < 2 || d > 7 || Math.abs(n) > 20) return null;
  const eq = eqStr(known, ak, v);
  const wrongEqs = [
    { equation: eqStr(known, -ak, v), message: "Prüfe das Vorzeichen des Summanden mit der Unbekannten." },
    { equation: `${sumVals(known)}${eqCoef(ak, v)}`.replace(/$/, "=0").replace(eq, "x=x"), message: "" },
  ].filter((x) => x.message);
  void wrongEqs;
  const gapEq = { gap: "equation" as const, answer: eq, vars: [v], form: "model" as const, mistakes: [
    { equation: eqStr(known.slice(0, 1), ak, v), message: "Alle drei Produkte gehören in die Gleichung: Es fehlt ein Summand." },
    { equation: eqStr(known, 1, v), message: "Der Faktor vor der Unbekannten ist die Komponente von a, die untereinander steht." },
  ].filter((m) => m.equation !== eq) };
  const s1 = step("Stelle die Gleichung für die Unbekannte auf: Das Skalarprodukt ist 0.", [mt(`${V("a")}\\cdot ${V("b")}=${[0, 1, 2].map((i) => `${tp(a[i])}\\cdot ${i === k ? v : tp(b[i] as number)}`).join("+")}=0`), { t: "text", parts: ["Gleichung: ", gapEq, ""] }], `Schreibe das Skalarprodukt mit ${v} komponentenweise auf. Welche Produkte ändern sich, wenn ${v} unbekannt ist?`, eq, [
    W("Skalarprodukt gleich 0", "Orthogonal heißt: Das Skalarprodukt ist 0.", `${V("a")}\\cdot ${V("b")}=${[0, 1, 2].map((i) => `${tp(a[i])}\\cdot ${i === k ? v : tp(b[i] as number)}`).join("+")}=${sumVals(known)}${eqCoef(ak, v)}=0`),
  ]);
  s1.hintRetry = `Das Produkt mit ${v} ist ${ptxt(ak)} · ${v}. Die beiden anderen Produkte schreibst du zuerst als Zahlen.`;
  const f = mx().t(`${v}=\\frac{`).num(n, [pm(-n, "Prüfe das Vorzeichen: Beim Umstellen der Gleichung wechselt es.", "Aus K + a·c = 0 folgt a·c = −K.", "Bringe die Zahl ohne c auf die andere Seite.", 0, undefined, "koord.vorzeichen")], { width: 3 }).t("}{").num(d, [], { width: 3 }).t("}");
  const fc = f.done();
  fc.groups = [{ kind: "frac", num: 0, den: 1, value: [n, d], reduce: "remark" }];
  const s2 = step(`Löse die Gleichung nach ${v} auf (als Bruch).`, [fc], `Du hast die Gleichung aus Schritt 1. Was tust du zuerst mit der Zahl ohne ${v}?`, `Skalarprodukt 0 setzen: ${fm(K)} + ${fm(ak)}·${v} = 0 ⇒ ${v} = $\\frac{${n}}{${d}}$.`, [
    W("Umstellen", "Erst die Zahl auf die andere Seite, dann durch den Faktor teilen.", `${tn(-K === 0 ? 0 : known.reduce((s2_, x) => s2_ + x, 0))}${eqCoef(ak, v)}=0\\ \\Rightarrow\\ ${tn(ak)}${v}=${tn(-K)}\\ \\Rightarrow\\ ${v}=\\frac{${tn(-K)}}{${tn(ak)}}=${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${d}}`),
  ]);
  s2.hintRetry = `Der Bruch entsteht, indem du die Zahl ohne ${v} durch den Faktor vor ${v} teilst. Kürze ihn zum Schluss.`;
  void c;
  return { intro: [vecLines([["a", a], ["b", b]])], steps: [s1, s2], context: "koord2" };
}
function koordLv3(rng: Rng): Draft | null {
  const k1 = nz(rng, -4, 5), k2 = nz(rng, -4, 5);
  if (k1 === k2) return null;
  const prod = k1 * k2;
  const divs = [1, 2, 3, 4].filter((x) => prod % x === 0);
  const p = pick(rng, divs) * (coin(rng) ? 1 : -1);
  const q = prod / p;
  const m = -(k1 + k2);
  if (Math.abs(q) > 9 || Math.abs(m) > 8 || m === 0 && coin(rng, 0.7)) return null;
  const perm = shuffle(rng, [0, 1, 2]);
  const [i, j, l] = perm;
  const av: (number | string)[] = [0, 0, 0], bv: (number | string)[] = [0, 0, 0];
  av[i] = "k"; av[j] = p; av[l] = "k";
  bv[i] = "k"; bv[j] = q; bv[l] = m;
  const swap = coin(rng);
  const A = swap ? bv : av, B = swap ? av : bv;
  const t = (x: number | string) => (typeof x === "number" ? tn(x) : x);
  const eqRows = [0, 1, 2].map((x) => `${typeof A[x] === "number" ? tp(A[x] as number) : A[x]}\\cdot ${typeof B[x] === "number" ? tp(B[x] as number) : B[x]}`).join("+");
  const mTerm = m === 0 ? "" : m === 1 ? "+k" : m === -1 ? "-k" : m > 0 ? `+${m}k` : `${m}k`;
  const cTerm = prod === 0 ? "" : prod > 0 ? `+${prod}` : `${prod}`;
  const eq = `k^2${mTerm}${cTerm}=0`;
  const gapEq = { gap: "equation" as const, answer: eq, vars: ["k"], form: "model" as const, powers: true, mistakes: [
    { equation: `k^2${mTerm}=0`, message: "Das Produkt der Zahlen ohne k gehört auch zur Summe." },
    { equation: `k^2${cTerm}=0`, message: "Auch das k im dritten Summanden bleibt in der Gleichung: Es ergibt einen Summanden mit k." },
  ].filter((x) => x.equation !== eq) };
  const s1 = step("Stelle die Gleichung auf: Das Skalarprodukt von a und b soll 0 sein.", [mt(`${V("a")}\\cdot ${V("b")}=${eqRows}=0`), { t: "text", parts: ["Fasse zusammen: ", gapEq, ""] }], `Wo entsteht beim Ausmultiplizieren k · k? Welches Produkt kommt ganz ohne k aus?`, eq, [
    W("Skalarprodukt", "Alle drei Produkte addieren und gleich 0 setzen.", `${V("a")}\\cdot ${V("b")}=${eqRows}=k^{2}${mTerm}${cTerm}=0`),
  ]);
  s1.hintRetry = `Das Produkt ohne k ist ${ptxt(p)} · ${ptxt(q)}. Dazu kommen k · k = k² und ein Produkt aus k und einer Zahl.`;
  const lo = Math.min(k1, k2), hi = Math.max(k1, k2);
  const s2 = step("Bestimme alle Werte von k.", [{ t: "solset", answer: [k1, k2], signed: true, mistakes: [lo, hi].filter((x) => x !== 0).map((x) => ({ value: -x, message: "Setze die Zahl in die Gleichung ein: Sie erfüllt sie nicht (Vorzeichen prüfen)." })).filter((x) => x.value !== k1 && x.value !== k2) }], `Faktorisiere: Welche zwei Zahlen mit Produkt ${tn(prod)} machen die Gleichung 0?`, `k = ${k1} oder k = ${k2}`, [
    W("Faktorisieren", "Zwei Zahlen suchen, deren Summe und Produkt zur Gleichung passen.", `k^{2}${mTerm}${cTerm}=\\left(k-${tp(k1)}\\right)\\left(k-${tp(k2)}\\right)=0`),
    W("Lösungen", "Ein Produkt ist 0, wenn ein Faktor 0 ist.", `k=${tn(k1)}\\ \\text{oder}\\ k=${tn(k2)}`),
  ]);
  s2.hintRetry = `Die Gleichung ist $${eq}$. Ein Produkt ist 0, wenn einer seiner Faktoren 0 ist.`;
  const aHi = (A as (number | string)[]).map((x) => (x === "k" ? hi : x as number)) as V3;
  const aLo = (A as (number | string)[]).map((x) => (x === "k" ? lo : x as number)) as V3;
  const s3 = step("Gib den Vektor a für den größeren der beiden Werte von k an.", [vecInput(aHi, { lead: `${V("a")}=`, wrongs: [{ v: aLo, message: "Das ist der Vektor für den kleineren Wert von k.", next: "Welcher der beiden Werte ist der größere?" }] })], `Welcher der beiden Werte aus Schritt 2 ist größer? Setze ihn für jedes k in a ein.`, colTxt(aHi), [
    W("Einsetzen", "Jedes k in a durch den größeren Wert ersetzen.", `${V("a")}=${texCol((A as (number | string)[]).map((x) => (x === "k" ? "k" : t(x))))}\\ \\Rightarrow\\ ${V("a")}=${texVec(aHi)}\\ \\text{für}\\ k=${tn(hi)}`),
  ]);
  s3.hintRetry = `Der größere Wert aus Schritt 2 ist ${fm(hi)}. Setze ihn in jede Komponente von a ein, die k enthält.`;
  const swapped = swap ? ["b", "a"] : ["a", "b"];
  void swapped;
  const [na, nb] = swap ? ["a", "b"] : ["a", "b"];
  void na; void nb;
  return { intro: [vecLines([["a", A.map((x) => (typeof x === "number" ? x : "k"))], ["b", B.map((x) => (typeof x === "number" ? x : "k"))]]), { t: "text", parts: ["Die Vektoren a und b hängen von der Zahl k ab. Sie sind orthogonal."] }], steps: [s1, s2, s3], context: "koord3" };
}
reg("skalar-koordinate-bestimmen", koordLv1, koordLv2, koordLv3);

// ===========================================================================
// 3. skalar-orthogonaler-vektor

const nonOrthWhy = (a: readonly number[], v: readonly number[]) => `Prüfe das Skalarprodukt: a · v = ${dotV(a, v)} ≠ 0.`;
function orthoLv1(rng: Rng): Draft | null {
  const z = randInt(rng, 0, 2);
  const [p, q] = [0, 1, 2].filter((i) => i !== z);
  const a: V3 = [0, 0, 0];
  a[p] = nz(rng, -6, 6); a[q] = nz(rng, -6, 6);
  if (Math.abs(a[p]) === Math.abs(a[q])) return null;
  const mkv = (x: number, y: number, w = 0): V3 => { const o: V3 = [0, 0, 0]; o[p] = x; o[q] = y; o[z] = w; return o; };
  const o1 = mkv(-a[q], a[p]), o2 = mkv(a[q], -a[p]);
  const ax = mkv(0, 0, nz(rng, -7, 7));
  const rights = [o1, o2, ax, mkv(-2 * a[q], 2 * a[p])].filter((v) => v.every((x) => Math.abs(x) <= 14));
  const wr = [mkv(a[q], a[p]), mkv(a[p], -a[q]), mkv(a[p], a[q]), mkv(-a[q], -a[p]), mkv(a[q], a[p], 3), mkv(-a[p], a[q])];
  if (coin(rng)) {
    const nr = coin(rng) ? 2 : 3;
    const R = shuffle(rng, rights).slice(0, nr);
    const Wr = shuffle(rng, wr).filter((v) => dotV(a, v) !== 0).slice(0, 5 - nr);
    const all = shuffle(rng, [...R.map((v) => ({ v, ok: true })), ...Wr.map((v) => ({ v, ok: false }))]);
    if (new Set(all.map((x) => x.v.join())).size !== all.length) return null;
    if (all.length !== 5) return null;
    const ch = multiFixed(all.map((x) => {
      const prodTxt = a.map((y, i) => `${fm(y)}·${fm(x.v[i])}`).join(" + ");
      return { text: colTxt(x.v), message: x.ok ? "Dieser Vektor ist auch orthogonal: Sein Skalarprodukt mit a ist 0." : nonOrthWhy(a, x.v), why: x.ok ? `Das Skalarprodukt ist 0: ${prodTxt} = 0.` : `Das Skalarprodukt ist nicht 0: ${prodTxt} = ${dotV(a, x.v)}.`, next: x.ok ? "Prüfe jeden Vektor mit dem Skalarprodukt." : "Tausche die beiden Komponenten und ändere ein Vorzeichen.", short: x.ok ? "Auch dieser Vektor ist orthogonal." : nonOrthWhy(a, x.v) };
    }), all.map((x, i) => (x.ok ? i : -1)).filter((i) => i >= 0));
    const s = step("Welche Vektoren sind orthogonal zu a?", [ch], `Prüfe jeden Vektor mit dem Skalarprodukt zu a. Beginne mit der Komponente $${tp(a[p])}$.`, all.filter((x) => x.ok).map((x) => colTxt(x.v)).join(", "), [
      W("Skalarprodukt prüfen", "Ein Vektor ist orthogonal zu a, wenn das Skalarprodukt 0 ist.", rowsTex(all.map((x) => `${dotSum(a, x.v)}=${dotV(a, x.v)}`))),
    ]);
    return { intro: [vecLines([["a", a]])], steps: [s], context: "orth1-multi" };
  }
  const sol = o1;
  const s = step("Gib einen Vektor b an, der zu a orthogonal ist. b darf nicht der Nullvektor sein.", [vecInput(sol, { lead: `${V("b")}=`, rule: { is: "orthogonal", to: [...a] }, wrongs: [] })], `Welche zwei Komponenten von a sind nicht 0? Tausche sie und ändere bei einer das Vorzeichen.`, colTxt(sol), [
    W("Komponenten tauschen", "Tauschen und ein Vorzeichen ändern: Die Produkte heben sich auf.", `${V("a")}\\cdot ${texVec(sol)}=${dotSum(a, sol)}=${dotProds(a, sol)}=0`),
  ]);
  s.hintRetry = `Setze die ${["erste", "zweite", "dritte"][z]} Komponente von b auf 0 und prüfe, welche Vorzeichenkombination bei den beiden anderen das Skalarprodukt 0 ergibt.`;
  return { intro: [vecLines([["a", a]])], steps: [s], context: "orth1-offen" };
}
function orthoLv2(rng: Rng): Draft | null {
  if (coin(rng)) {
    // gebunden: b hat 0 an Stelle z, g an Stelle gi, Unbekannte an Stelle u
    const [z, gi, u] = shuffle(rng, [0, 1, 2]);
    const au = nz(rng, -3, 3), bu = nz(rng, -5, 5), g = nz(rng, -4, 4);
    if ((au * bu) % g !== 0) return null;
    const agi = -(au * bu) / g;
    if (Math.abs(agi) > 6 || agi === 0) return null;
    const a: V3 = [0, 0, 0];
    a[u] = au; a[gi] = agi; a[z] = nz(rng, -5, 5);
    const x = pick(rng, ["x", "c", "k", "z"]);
    const bv: (number | string)[] = [0, 0, 0];
    bv[z] = 0; bv[gi] = g; bv[u] = x;
    const eqTxt = `${a[gi] * g}${eqCoef(au, x)}=0`;
    const s1 = step("Stelle die Gleichung für die Unbekannte auf: Das Skalarprodukt ist 0.", [{ t: "text", parts: ["Gleichung: ", { gap: "equation", answer: eqTxt, vars: [x], form: "model", mistakes: [{ equation: `${a[gi] * g}${eqCoef(-au, x)}=0`, message: "Prüfe das Vorzeichen des Summanden mit der Unbekannten." }].filter((m) => m.equation !== eqTxt) }, ""] }], `Multipliziere a und b komponentenweise und addiere. Welches Produkt fällt weg, weil ein Faktor 0 ist?`, eqTxt, [
      W("Skalarprodukt gleich 0", "Das Produkt mit der Komponente 0 fällt weg.", `${V("a")}\\cdot ${V("b")}=${[0, 1, 2].map((i) => `${tp(a[i])}\\cdot ${typeof bv[i] === "number" ? tp(bv[i] as number) : bv[i]}`).join("+")}=${a[gi] * g}${eqCoef(au, x)}=0`),
    ]);
    s1.hintRetry = `Das Produkt mit der Komponente 0 fällt weg. Rechne zuerst das Produkt aus, das kein ${x} enthält: ${a[gi] < 0 ? `(${fm(a[gi])})` : fm(a[gi])} · ${g < 0 ? `(${fm(g)})` : fm(g)}.`;
    const s2 = step(`Bestimme ${x}.`, [mx().t(`${x}=`).num(bu, [pm(-bu, "Prüfe das Vorzeichen: Bringe die Zahl auf die andere Seite.", "Aus K + a·x = 0 folgt a·x = −K.", "Stelle die Gleichung nach der Unbekannten um.", 0, undefined, "koord.vorzeichen")], { width: 3 }).done()], `Du hast die Gleichung aus Schritt 1. Was machst du mit dem Faktor vor ${x}?`, `${x} = ${bu}`, [
      W("Gleichung lösen", "Umstellen und teilen.", `${a[gi] * g}${eqCoef(au, x)}=0\\ \\Rightarrow\\ ${tn(au)}${x}=${tn(-a[gi] * g)}\\ \\Rightarrow\\ ${x}=${tn(bu)}`),
    ]);
    s2.hintRetry = Math.abs(au) > 1
      ? `Aus ${fm(a[gi] * g)} + ${fm(au)} · ${x} = 0 folgt ${fm(au)} · ${x} = ${fm(-a[gi] * g)}. Teile jetzt durch ${fm(au)}.`
      : `Bringe die Zahl auf die andere Seite und teile durch den Faktor vor ${x}. Achte auf das Vorzeichen.`;
    return { intro: [{ t: "text", parts: [`Die Vektoren a und b sind orthogonal. Die Zahl ${x} ist unbekannt.`] }, vecLines([["a", a], ["b", bv]])], steps: [s1, s2], context: "orth2-gebunden" };
  }
  const a = randV(rng, -5, 5, { noZero: true });
  const sol = [0, 0, 0] as V3;
  const [z, i1, i2] = shuffle(rng, [0, 1, 2]);
  sol[z] = 0; sol[i1] = -a[i2]; sol[i2] = a[i1];
  const s = step("Gib einen Vektor b an, der zu a orthogonal ist. b darf nicht der Nullvektor sein.", [vecInput(sol, { lead: `${V("b")}=`, rule: { is: "orthogonal", to: [...a] }, wrongs: [] })], `a hat die Komponenten $${tp(a[0])}$, $${tp(a[1])}$, $${tp(a[2])}$. Welche setzt du 0, welche tauschst du?`, colTxt(sol), [
    W("Eine Komponente 0 setzen", "Dann bleiben zwei Produkte, die sich aufheben müssen: tauschen und ein Vorzeichen ändern.", `${V("a")}\\cdot ${texVec(sol)}=${dotSum(a, sol)}=${dotProds(a, sol)}=0`),
  ]);
  const sol2 = mulV(sol, -2);
  const s2 = step("Gib einen weiteren Vektor c an, der zu a orthogonal ist und nicht gleich b ist.", [vecInput(sol2, { lead: `${V("c")}=`, rule: { is: "orthogonal", to: [...a] }, not: [[...sol]] })], `Du hast b aus Schritt 1. Was ergibt ${tn(-2)} mal b, und bleibt es senkrecht zu a?`, colTxt(sol2), [W("Vielfaches", "Ein Vielfaches von b bleibt orthogonal zu a.", `${V("a")}\\cdot\\left(${tn(-2)}\\cdot ${V("b")}\\right)=${tn(-2)}\\cdot\\left(${V("a")}\\cdot ${V("b")}\\right)=0`)]);
  s.hintRetry = `Setze die ${["erste", "zweite", "dritte"][z]} Komponente von b auf 0. Dann müssen sich die beiden anderen Produkte aufheben.`;
  s2.hintRetry = `Nimm b aus Schritt 1 und multipliziere jede Komponente mit ${fm(-2)}.`;
  return { intro: [vecLines([["a", a]])], steps: [s, s2], context: "orth2-offen" };
}
function orthoLv3(rng: Rng): Draft | null {
  const [pI, qI, fI] = shuffle(rng, [0, 1, 2]);
  const np = nz(rng, -4, 4), nq = nz(rng, -4, 4);
  const cp = pick(rng, [1, -1, 2, -2]);
  const c: V3 = [0, 0, 0];
  c[pI] = cp; c[qI] = 0; c[fI] = -cp * np;
  const a: V3 = [0, 0, 0];
  a[pI] = nz(rng, -4, 4);
  const aq = pick(rng, [1, -1, 2, -2]);
  a[qI] = aq;
  a[fI] = -a[pI] * np - aq * nq;
  if (Math.abs(a[fI]) > 9 || Math.abs(c[fI]) > 9 || a[fI] === 0 && coin(rng, 0.7)) return null;
  if (isZeroV(c) || isCollinear(a, c)) return null;
  const n: V3 = [0, 0, 0]; n[pI] = np; n[qI] = nq; n[fI] = 1;
  if (dotV(a, n) !== 0 || dotV(c, n) !== 0) return null;
  const nameN = (i: number) => `n_{${i + 1}}`;
  const nSub = (i: number) => "n" + "₁₂₃"[i];
  const nvec = [0, 1, 2].map((i) => (i === fI ? "1" : nameN(i)));
  const rowC = [0, 1, 2].map((i) => `${tp(c[i])}\\cdot ${i === fI ? "1" : nameN(i)}`).join("+");
  const s1 = step(`Bestimme ${nSub(pI)} aus der Bedingung, dass n orthogonal zu c ist.`, [mx().t(`${V("n")}\\cdot ${V("c")}=${rowC}=0\\ \\Rightarrow\\ ${nameN(pI)}=`).num(np, [pm(-np, "Prüfe das Vorzeichen beim Umstellen.", "Aus K + a·n = 0 folgt a·n = −K.", "Bringe die Zahl auf die andere Seite.", 0, undefined, "koord.vorzeichen")], { width: 3 }).done()], `Im Skalarprodukt mit c fällt eine Komponente weg. Welche Gleichung bleibt für ${nSub(pI)}?`, `${nSub(pI)} = ${np}`, [
    W("Skalarprodukt mit c", "Die Komponente 0 von c lässt einen Summanden wegfallen.", `${V("n")}\\cdot ${V("c")}=${rowC}=${linTex(c[pI], nameN(pI), c[fI])}=0\\ \\Rightarrow\\ ${nameN(pI)}=${tn(np)}`),
  ]);
  s1.hintRetry = `Die Komponente ${nSub(qI)} fällt weg, weil c an dieser Stelle 0 ist. Die anderen beiden Produkte ergeben zusammen 0.`;
  const rowA = [0, 1, 2].map((i) => `${tp(a[i])}\\cdot ${i === fI ? "1" : i === pI ? tp(np) : nameN(i)}`).join("+");
  const s2 = step(`Bestimme ${nSub(qI)} aus der Bedingung, dass n orthogonal zu a ist.`, [mx().t(`${V("n")}\\cdot ${V("a")}=${rowA}=0\\ \\Rightarrow\\ ${nameN(qI)}=`).num(nq, [pm(-nq, "Prüfe das Vorzeichen beim Umstellen.", "Aus K + a·n = 0 folgt a·n = −K.", "Bringe die Zahl auf die andere Seite.", 0, undefined, "koord.vorzeichen")], { width: 3 }).done()], `Setze ${nSub(pI)} aus Schritt 1 in das Skalarprodukt mit a ein. Welche Unbekannte bleibt?`, `${nSub(qI)} = ${nq}`, [
    W("Skalarprodukt mit a", "Den Wert aus Schritt 1 einsetzen.", `${V("n")}\\cdot ${V("a")}=${rowA}=${linTex(a[qI], nameN(qI), a[pI] * np + a[fI])}=0\\ \\Rightarrow\\ ${nameN(qI)}=${tn(nq)}`),
  ]);
  s2.hintRetry = `Setze das Ergebnis aus Schritt 1 in das Skalarprodukt mit a ein. Dann bleibt nur die Unbekannte ${nSub(qI)}.`;
  const s3 = step("Gib einen weiteren Vektor an, der zu a und zu c orthogonal ist (nicht der Vektor n).", [vecInput(mulV(n, 2), { lead: `${V("m")}=`, rule: { is: "orthogonal", to: [[...a], [...c]] }, not: [[...n]] })], `Du kennst n aus den Schritten 1 und 2. Was ergibt ${tn(2)} mal n?`, colTxt(mulV(n, 2)), [
    W("Vielfaches", "Mit einem Faktor r ≠ 0 vervielfacht bleibt der Vektor orthogonal: (r·n) · a = r · (n · a) = 0.", `\\left(2\\cdot\\vec{n}\\right)\\cdot ${V("a")}=2\\cdot\\left(\\vec{n}\\cdot ${V("a")}\\right)=0,\\quad \\left(2\\cdot\\vec{n}\\right)\\cdot ${V("c")}=0`),
  ]);
  s3.hintRetry = `Verdopple zuerst die erste Komponente von n: ${fm(n[0])} · 2. Die anderen beiden genauso.`;
  const nTxt = `(${[0, 1, 2].map((i) => (i === fI ? "1" : nSub(i))).join(" | ")})ᵀ`;
  void nvec;
  return { intro: [vecLines([["a", a], ["c", c]]), { t: "text", parts: [`Gesucht ist ein Vektor n = ${nTxt}, der zu a und zu c orthogonal ist.`] }], steps: [s1, s2, s3], context: "orth3" };
}
reg("skalar-orthogonaler-vektor", orthoLv1, orthoLv2, orthoLv3);

// ===========================================================================
// 4. skalar-rechengesetze

function gesLv1(rng: Rng): Draft | null {
  const [na, nb] = pick(rng, NM2);
  const a = randV(rng, -4, 4, { maxZeros: 1 }), b = randV(rng, -4, 4, { maxZeros: 1 });
  if (isZeroV(a) || isZeroV(b)) return null;
  const val = dotV(a, b);
  if (coin(rng)) {
    if (val === 0 || Math.abs(val) > 25) return null;
    const s1 = step(`Berechne ${na} · ${nb}.`, [mx().t(`${V(na)}\\cdot ${V(nb)}=`).num(val, dotMistakes(a, b), { width: 3 }).done()], `Bilde die Produkte: $${tp(a[0])}$ · $${tp(b[0])}$ und die beiden anderen. Welche Vorzeichen entstehen?`, String(val), [W("Skalarprodukt", "Produkte bilden und addieren.", dotChain(na, nb, a, b))]);
    const s2 = step(`Berechne ${nb} · ${na}.`, [mx().t(`${V(nb)}\\cdot ${V(na)}=`).num(val, dotMistakes(b, a), { width: 3 }).done()], `Tausche in $${tp(a[0])}$ · $${tp(b[0])}$ die beiden Faktoren. Ändert sich das Produkt?`, String(val), [W("Vertauscht", "Jedes Produkt hat dieselben Faktoren, nur in anderer Reihenfolge.", dotChain(nb, na, b, a))]);
    const right = `${na} · ${nb} = ${nb} · ${na}`;
    const s3 = step("Welche Aussage passt zu deinen beiden Ergebnissen?", [choiceOf(rng, right, [
      { text: `${na} · ${nb} = −(${nb} · ${na})`, message: "Beide Ergebnisse sind gleich, nicht entgegengesetzt.", next: "Vergleiche deine beiden Zahlen.", short: "Beide Ergebnisse sind gleich." },
      { text: `${na} · ${nb} = ${na} + ${nb}`, message: "Links steht eine Zahl, rechts ein Vektor: Das kann nicht gleich sein.", next: "Was ist das Ergebnis eines Skalarprodukts?", short: "Ein Skalarprodukt ist eine Zahl, keine Summe von Vektoren." },
      { text: `${na} · ${nb} = |${na}| · |${nb}|`, message: "Das gilt nur, wenn die Vektoren in dieselbe Richtung zeigen; allgemein stimmt es nicht.", next: "Vergleiche mit deinen beiden Zahlen.", short: "Das gilt nur für Vektoren gleicher Richtung." },
    ])], `Vergleiche die Ergebnisse aus Schritt 1 und 2. Welche Gleichung passt zu $${tp(a[0])}$ und $${tp(b[0])}$?`, right, [W("Kommutativgesetz", "Das Skalarprodukt hängt nicht von der Reihenfolge ab.", `${V(na)}\\cdot ${V(nb)}=${V(nb)}\\cdot ${V(na)}`)]);
    const m12 = mergeSteps(`Berechne ${na} · ${nb} und ${nb} · ${na}.`, [s1, s2], { inline: true, hint: "Multipliziere jeweils die Komponenten, die untereinander stehen, und addiere. Beim zweiten Produkt tauschen die Vektoren die Rollen.", explanation: `${val} und ${val}` });
    m12.hintRetry = `Das erste Produkt ist ${ptxt(a[0])} · ${ptxt(b[0])}. Beim zweiten Skalarprodukt stehen dieselben Faktoren nur vertauscht.`;
    return { intro: [vecLines([[na, a], [nb, b]])], steps: [m12, s3], context: "ges1-komm" };
  }
  // a · a = |a|²: Vektor mit ganzzahligem Betrag
  const q = quadVec(rng, { dMax: 15, dMin: 3 });
  const n = n2V(q), root = Math.round(Math.sqrt(n));
  const s1 = step(`Berechne ${na} · ${na}.`, [mx().t(`${V(na)}\\cdot ${V(na)}=`).num(n, dotMistakes(q, q), { width: 3 }).done()], `Quadriere die Komponenten von ${na}: ${ptxt(q[0])}, ${ptxt(q[1])}, ${ptxt(q[2])}.`, String(n), [W("Skalarprodukt mit sich selbst", "Die Quadrate der Komponenten addieren.", dotChain(na, na, q, q))]);
  s1.hintRetry = `Beginne mit ${ptxt(q[0])}². Die drei Quadrate addierst du danach.`;
  const s2 = step(`Berechne den Betrag von ${na}.`, [mx().t(`\\left|${V(na)}\\right|=`).num(root, [pm(n, "Das ist die Summe der Quadrate. Ziehe noch die Wurzel.", "Der Betrag ist die Wurzel aus der Summe der Quadrate.", "Ziehe die Wurzel aus deinem Ergebnis von Schritt 1.", 0, `Richtig: √${tn(n)} = ${tn(root)}`, "ges.betrag")], { width: 3 }).done()], `Ziehe aus $${tp(q[0])}$² + $${tp(q[1])}$² + $${tp(q[2])}$² die Wurzel.`, String(root), [W("Betrag", "Wurzel aus der Summe der Quadrate.", `\\left|${V(na)}\\right|=\\sqrt{${sqSumTex(q)}}=\\sqrt{${tn(n)}}=${tn(root)}`)]);
  s2.hintRetry = `Das Ergebnis aus Schritt 1 ist ${fm(n)}. Daraus ziehst du die Wurzel.`;
  const right = `${na} · ${na} = |${na}|²`;
  const s3 = step("Welche Aussage passt zu deinen beiden Ergebnissen?", [choiceOf(rng, right, [
    { text: `${na} · ${na} = |${na}|`, message: "Die beiden Zahlen sind verschieden: a · a ist das Quadrat des Betrags.", next: "Vergleiche deine beiden Zahlen.", short: "a · a ist das Quadrat des Betrags." },
    { text: `${na} · ${na} = 2 · |${na}|`, message: "Die beiden Zahlen passen nicht zu einem Vielfachen des Betrags.", next: "Vergleiche deine beiden Zahlen.", short: "a · a ist das Quadrat des Betrags." },
  ])], `Vergleiche die beiden Ergebnisse. Welche Formel verbindet $${tp(q[0])}$² + $${tp(q[1])}$² + $${tp(q[2])}$² mit dem Betrag?`, right, [W("Skalarprodukt mit sich selbst", "Das Skalarprodukt eines Vektors mit sich selbst ist das Quadrat seines Betrags.", `${V(na)}\\cdot ${V(na)}=\\left|${V(na)}\\right|^{2}`)]);
  return { intro: [vecLines([[na, q]])], steps: [s1, s2, s3], context: "ges1-quad" };
}
function gesLv2(rng: Rng): Draft | null {
  const a = randV(rng, -4, 4, { maxZeros: 1 }), b = randV(rng, -4, 4, { maxZeros: 1 }), c = randV(rng, -4, 4, { maxZeros: 1 });
  if (isZeroV(a) || isZeroV(b) || isZeroV(c)) return null;
  if (coin(rng)) {
    const r = pick(rng, [2, 3, 4, -2, -3]);
    const ra = mulV(a, r);
    const val = dotV(ra, b);
    if (val === 0 || Math.abs(val) > 80 || dotV(a, b) === 0) return null;
    const s1 = step(`Berechne den Vektor ${r}a.`, [vecInput(ra, { lead: `${tn(r)}\\cdot ${V("a")}=`, wrongs: [{ v: addV(a, [r, r, r]), message: "Der Faktor wird mit jeder Komponente multipliziert, nicht addiert.", next: "Multipliziere jede Komponente von a mit dem Faktor." } as Wrong] })], `Was ergibt ${tn(r)} mal $${tp(a[0])}$? Mach so mit allen drei Komponenten weiter.`, colTxt(ra), [W("Vervielfachen", "Jede Komponente mal den Faktor.", `${tn(r)}\\cdot ${V("a")}=${tn(r)}\\cdot ${texVec(a)}=${texVec(ra)}`)]);
    s1.hintRetry = `Die erste Komponente ist ${fm(r)} · ${ptxt(a[0])}. Multipliziere sie aus, dann die beiden anderen.`;
    const s2 = step(`Berechne das Skalarprodukt von ${r}a mit b.`, [mx().t(`\\left(${tn(r)}\\cdot ${V("a")}\\right)\\cdot ${V("b")}=`).num(val, dotMistakes(ra, b), { width: 3 }).done()], `Bilde jetzt die Produkte aus ${tn(r)}a und b. Welche Vorzeichen haben sie?`, String(val), [W("Skalarprodukt", "Der vervielfachte Vektor mal b.", dotChainTex(`\\left(${tn(r)}\\cdot ${V("a")}\\right)`, V("b"), ra, b))]);
    const s3 = step(`Berechne zur Kontrolle ${r} · (a · b).`, [mx().t(`${tn(r)}\\cdot\\left(${V("a")}\\cdot ${V("b")}\\right)=`).num(val, [pm(cl(r * r * dotV(a, b)), "Der Faktor kommt nur einmal vor.", "Der Faktor r wird nur einmal angewandt.", "Berechne zuerst a · b, dann den Faktor.", 0, `Richtig: ${fm(val)}`, "ges.faktor-doppelt"), pm(dotV(a, b), "Der Faktor fehlt noch.", "Das Skalarprodukt a · b muss noch mit dem Faktor multipliziert werden.", "Multipliziere mit dem Faktor.", 0, `Richtig: ${fm(val)}`, "ges.faktor-fehlt")].filter((m) => m.value !== val), { width: 3 }).done()], `Berechne a · b mit $${tp(a[0])}$ und $${tp(b[0])}$. Was kommt danach mit ${tn(r)}?`, String(val), [W("Faktor herausziehen", "Es gilt (r·a)·b = r·(a·b).", `${tn(r)}\\cdot\\left(${V("a")}\\cdot ${V("b")}\\right)=${tn(r)}\\cdot ${tp(dotV(a, b))}=${tn(val)}`)]);
    const rightF = `(${r} · a) · b = ${r} · (a · b)`.replace("(-", "(−").replace(/-/g, "−");
    const s4 = step("Welcher Zusammenhang passt zu deinen beiden Ergebnissen?", [choiceOf(rng, rightF, [
      { text: `(${tn(r)} · a) · b = ${tn(r)} + (a · b)`.replace(/-/g, "−").replace(/,/g, ","), message: "Der Faktor wird mit dem Skalarprodukt multipliziert, nicht addiert.", next: "Vergleiche deine beiden Zahlen.", short: "Der Faktor multipliziert das Skalarprodukt." },
      { text: `(${tn(r)} · a) · b = ${tn(r)} · a · ${tn(r)} · b`.replace(/-/g, "−").replace(/,/g, ","), message: "Der Faktor kommt nur einmal vor.", next: "Vergleiche deine beiden Zahlen.", short: "Der Faktor kommt nur einmal vor." },
    ])], `Vergleiche die Ergebnisse aus Schritt 2 und 3. Wie wirkt der Faktor ${tn(r)} in beiden?`, rightF, [W("Faktor herausziehen", "Der Faktor kann vor das Skalarprodukt gezogen werden.", `\\left(${tn(r)}\\cdot ${V("a")}\\right)\\cdot ${V("b")}=${tn(r)}\\cdot\\left(${V("a")}\\cdot ${V("b")}\\right)`)]);
    const m23 = mergeSteps(`Berechne das Skalarprodukt von ${r}a mit b und zur Kontrolle ${r} · (a · b).`, [s2, s3], { hint: `Welche Produkte gehören zu ${r}a mit b? Berechne beim zweiten Term zuerst a · b.`, explanation: `${val} und ${val}` });
    m23.hintRetry = `Berechne zuerst a · b = ${fm(dotV(a, b))}. Das Ergebnis multiplizierst du dann mit ${fm(r)}.`;
    return { intro: [vecLines([["a", a], ["b", b]])], steps: [s1, m23, s4], context: "ges2-faktor" };
  }
  const ac = dotV(a, c), bc = dotV(b, c);
  const sum = addV(a, b);
  const val = dotV(sum, c);
  if (ac === 0 || bc === 0 || val === 0) return null;
  const s1 = step("Berechne a · c.", [mx().t(`${V("a")}\\cdot ${V("c")}=`).num(ac, dotMistakes(a, c), { width: 3 }).done()], `Bilde die Produkte: $${tp(a[0])}$ · $${tp(c[0])}$ und die beiden anderen. Welche Vorzeichen entstehen?`, String(ac), [W("Skalarprodukt", "Produkte bilden und addieren.", dotChain("a", "c", a, c))]);
  const s2 = step("Berechne b · c.", [mx().t(`${V("b")}\\cdot ${V("c")}=`).num(bc, dotMistakes(b, c), { width: 3 }).done()], `Bilde jetzt die Produkte von b und c. Welches Vorzeichen hat $${tp(b[1])}$ · $${tp(c[1])}$?`, String(bc), [W("Skalarprodukt", "Produkte bilden und addieren.", dotChain("b", "c", b, c))]);
  const s3 = step("Berechne (a + b) · c, indem du erst die Summe a + b bildest.", [mx().t(`\\left(${V("a")}+${V("b")}\\right)\\cdot ${V("c")}=`).num(val, dotMistakes(sum, c), { width: 3 }).done()], `Was ergibt die erste Komponente von a + b: $${tp(a[0])}$ + $${tp(b[0])}$?`, String(val), [W("Summe, dann Skalarprodukt", "Erst addieren, dann multiplizieren.", dotChainTex(`\\left(${V("a")}+${V("b")}\\right)`, V("c"), sum, c))]);
  const right = "a · c + b · c";
  const s4 = step("Welche Zeile ist richtig? Es gilt (a + b) · c = …", [choiceOf(rng, right, [
    { text: "a · c + b", message: "a · c ist eine Zahl, b ein Vektor: Beides lässt sich nicht addieren.", next: "Wird das Skalarprodukt auf jeden Summanden angewandt?", short: "Zahl und Vektor lassen sich nicht addieren." },
    { text: "a + b · c", message: "b · c ist eine Zahl, a ein Vektor: Beides lässt sich nicht addieren.", next: "Wird das Skalarprodukt auf jeden Summanden angewandt?", short: "Zahl und Vektor lassen sich nicht addieren." },
    { text: "(a · c) · (b · c)", message: "Ein Produkt der beiden Skalarprodukte ergibt etwas anderes als die Summe.", next: "Vergleiche mit deinen drei Zahlen.", short: "Die Summe der Skalarprodukte ist gemeint, nicht ihr Produkt." },
  ])], `Vergleiche das Ergebnis aus Schritt 2 mit a · c und b · c. Welche Summe passt?`, right, [W("Distributivgesetz", "Das Skalarprodukt wird auf jeden Summanden angewandt.", `\\left(${V("a")}+${V("b")}\\right)\\cdot ${V("c")}=${V("a")}\\cdot ${V("c")}+${V("b")}\\cdot ${V("c")}=${tn(ac)}${bc >= 0 ? "+" : ""}${tn(bc)}=${tn(val)}`)]);
  const m12 = mergeSteps("Berechne a · c und b · c.", [s1, s2], { inline: true, hint: "Multipliziere jeweils die Komponenten, die untereinander stehen, und addiere.", explanation: `${ac} und ${bc}` });
  m12.hintRetry = `Beginne mit dem ersten Produkt: ${ptxt(a[0])} · ${ptxt(c[0])}. Das zweite Skalarprodukt bildest du genauso.`;
  s3.hintRetry = `${ptxt(a[0])} + ${ptxt(b[0])} = ${fm(a[0] + b[0])}; addiere genauso ${ptxt(a[1])} + ${ptxt(b[1])} und ${ptxt(a[2])} + ${ptxt(b[2])}, dann multiplizierst du mit c.`;
  return { intro: [vecLines([["a", a], ["b", b], ["c", c]])], steps: [m12, s3, s4], context: "ges2-distr" };
}
function gesLv3(rng: Rng): Draft | null {
  if (coin(rng)) {
    // a·b = a·c, aber b ≠ c
    const eq = coin(rng, 0.3);
    const a = randV(rng, -4, 4, { maxZeros: 1 }), b = randV(rng, -4, 4, { maxZeros: 1 });
    if (isZeroV(a) || isZeroV(b)) return null;
    let c: V3;
    if (eq) c = [...b] as V3;
    else {
      const d = orthoVec(rng, a, -3, 3);
      if (!d || isZeroV(d)) return null;
      c = addV(b, d);
    }
    if (c.some((x) => Math.abs(x) > 6) || isZeroV(c)) return null;
    const s1 = step("Berechne a · b.", [mx().t(`${V("a")}\\cdot ${V("b")}=`).num(dotV(a, b), dotMistakes(a, b), { width: 3 }).done()], `Bilde die Produkte von a und b; beginne mit $${tp(a[0])}$ · $${tp(b[0])}$.`, String(dotV(a, b)), [W("Skalarprodukt", "Produkte bilden und addieren.", dotChain("a", "b", a, b))]);
    const s2 = step("Berechne a · c.", [mx().t(`${V("a")}\\cdot ${V("c")}=`).num(dotV(a, c), dotMistakes(a, c), { width: 3 }).done()], `Bilde die Produkte von a und c; beginne mit $${tp(a[0])}$ · $${tp(c[0])}$.`, String(dotV(a, c)), [W("Skalarprodukt", "Produkte bilden und addieren.", dotChain("a", "c", a, c))]);
    const rightT = eq ? "Nein, dieses Beispiel zeigt das nicht: b und c sind gleich." : "Ja, a · b = a · c, aber b und c sind verschieden.";
    const wrongT = eq ? "Ja, a · b = a · c, aber b und c sind verschieden." : "Nein, dieses Beispiel zeigt das nicht: b und c sind gleich.";
    const s3 = step("Zeigt dieses Beispiel, dass aus a · b = a · c nicht immer b = c folgt?", [choiceOf(rng, rightT, [{ text: wrongT, message: eq ? "Hier ist b = c; das Beispiel widerlegt nichts." : "Vergleiche b und c: Sie sind verschieden, obwohl beide Skalarprodukte gleich sind.", next: "Vergleiche die beiden Skalarprodukte und die Vektoren b und c.", short: eq ? "Hier ist b = c." : "b und c sind verschieden." }])], `Vergleiche a · b mit a · c. Sind b und c trotz $${tp(b[0])}$ und $${tp(c[0])}$ verschieden?`, rightT, [W("Folgerung prüfen", eq ? "Mit b = c ist das Beispiel kein Gegenbeispiel." : "Zwei verschiedene Vektoren können dasselbe Skalarprodukt mit a haben: Der Unterschied b − c steht senkrecht auf a.", `${V("a")}\\cdot ${V("b")}=${tn(dotV(a, b))},\\quad ${V("a")}\\cdot ${V("c")}=${tn(dotV(a, c))}${eq ? "" : `,\\quad ${V("a")}\\cdot\\left(${V("b")}-${V("c")}\\right)=0`}`)]);
    const m12 = mergeSteps("Berechne a · b und a · c.", [s1, s2], { inline: true, hint: "Multipliziere jeweils die Komponenten, die untereinander stehen, und addiere.", explanation: `${dotV(a, b)} und ${dotV(a, c)}` });
    m12.hintRetry = `Beginne mit dem ersten Produkt: ${ptxt(a[0])} · ${ptxt(b[0])}. Das zweite Skalarprodukt bildest du mit c genauso.`;
    return { intro: [vecLines([["a", a], ["b", b], ["c", c]])], steps: [m12, s3], context: "ges3-kuerzen" };
  }
  // (a·b)·c gegen a·(b·c)
  const a = randV(rng, -3, 3, { maxZeros: 1 }), b = randV(rng, -3, 3, { maxZeros: 1 });
  const par = coin(rng, 0.25);
  const c = par ? mulV(a, pick(rng, [2, -1, 3])) : randV(rng, -3, 3, { maxZeros: 1 });
  if (isZeroV(a) || isZeroV(b) || isZeroV(c)) return null;
  const ab = dotV(a, b), bc = dotV(b, c);
  if (ab === 0 || bc === 0) return null;
  const L = mulV(c, ab), R = mulV(a, bc);
  const equal = L.every((x, i) => x === R[i]);
  if (equal !== par) return null;
  const s1 = step("Berechne (a · b) · c.", [vecInput(L, { lead: `\\left(${V("a")}\\cdot ${V("b")}\\right)\\cdot ${V("c")}=`, wrongs: [{ v: R, message: "Das ist a vervielfacht. Hier steht der Faktor a · b vor c.", next: "Das Skalarprodukt a · b ist eine Zahl: Sie vervielfacht den Vektor c." } as Wrong] })], `Berechne a · b. Was ergibt sich, wenn du $${tp(c[0])}$ mit dieser Zahl vervielfachst?`, colTxt(L), [W("Erst das Skalarprodukt", "a · b ist eine Zahl; sie multipliziert jede Komponente von c.", `\\left(${V("a")}\\cdot ${V("b")}\\right)\\cdot ${V("c")}=${tp(ab)}\\cdot ${texVec(c)}=${texVec(L)}`)]);
  const s2 = step("Berechne a · (b · c).", [vecInput(R, { lead: `${V("a")}\\cdot\\left(${V("b")}\\cdot ${V("c")}\\right)=`, wrongs: [{ v: L, message: "Das ist c vervielfacht. Hier steht der Faktor b · c vor a.", next: "Das Skalarprodukt b · c ist eine Zahl: Sie vervielfacht den Vektor a." } as Wrong] })], `Berechne b · c. Was ergibt sich, wenn du $${tp(a[0])}$ mit dieser Zahl vervielfachst?`, colTxt(R), [W("Erst das Skalarprodukt", "b · c ist eine Zahl; sie multipliziert jede Komponente von a.", `${V("a")}\\cdot\\left(${V("b")}\\cdot ${V("c")}\\right)=${tp(bc)}\\cdot ${texVec(a)}=${texVec(R)}`)]);
  const rightT = equal ? "Nein, in diesem Beispiel sind beide Vektoren gleich; das zeigt nichts." : "Ja, die beiden Vektoren sind verschieden.";
  const wrongT = equal ? "Ja, die beiden Vektoren sind verschieden." : "Nein, in diesem Beispiel sind beide Vektoren gleich; das zeigt nichts.";
  const s3 = step("Zeigt dieses Beispiel, dass (a · b) · c = a · (b · c) nicht allgemein gilt?", [choiceOf(rng, rightT, [{ text: wrongT, message: equal ? "Die beiden Vektoren sind gleich; ein Gegenbeispiel braucht verschiedene Vektoren." : "Die beiden Vektoren sind verschieden, das Gesetz gilt also nicht allgemein.", next: "Vergleiche die beiden Vektoren aus Schritt 1 und 2.", short: equal ? "Beide Vektoren sind gleich." : "Die Vektoren sind verschieden." }])], `Vergleiche die Vektoren aus Schritt 1 und 2. Unterscheiden sie sich in der ersten Komponente?`, rightT, [W("Assoziativgesetz?", equal ? "Das Beispiel hat parallele Vektoren a und c; deshalb sind beide Ergebnisse gleich." : "Links ist das Ergebnis ein Vielfaches von c, rechts ein Vielfaches von a: Das sind im Allgemeinen verschiedene Vektoren.", `\\left(${V("a")}\\cdot ${V("b")}\\right)\\cdot ${V("c")}${equal ? "=" : "\\neq"}${V("a")}\\cdot\\left(${V("b")}\\cdot ${V("c")}\\right)`)]);
  const m12 = mergeSteps("Berechne (a · b) · c und a · (b · c).", [s1, s2], { hint: `a · b ist eine Zahl. Multipliziere damit die erste Komponente $${tp(c[0])}$ von c.`, explanation: `${colTxt(L)} und ${colTxt(R)}` });
  m12.hintRetry = `Das Skalarprodukt ist ${dotTxt(a, b)} = ${fm(dotV(a, b))}. Danach multiplizierst du jede Komponente von c.`;
  return { intro: [vecLines([["a", a], ["b", b], ["c", c]])], steps: [m12, s3], context: par ? "ges3-assoz-gleich" : "ges3-assoz" };
}
reg("skalar-rechengesetze", gesLv1, gesLv2, gesLv3);
void normV; void gcdV; void crossV; void N; void cl;
export type { Content };
