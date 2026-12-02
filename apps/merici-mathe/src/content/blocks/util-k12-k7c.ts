// Jahrgang 12/13 · Kapitel 7 (eA), Datei k12-k7c: Bausteine für util-k12-k7c-*.ts (7.3 Körper/Parameter, 7.4 Schnittwinkel).
// Baut auf util-k12-k7.ts und util-k12-k7a.ts auf (nur importieren). Siehe scratchpad q/DESIGN-KAP7.md.

import type { Content, MathContent, Mistake, Step, WorkedLine } from "../types";
import {
  N, type V3, cl, mx, mt, pm, step, tn, tp, fm, texVec, dotV, n2V, subV, addV, mulV, crossV, pick, shuffle, coin, randInt, retry, randV, isZeroV, gcdV, degRound,
  angleLines, angleLinePlane, sqrtForm, distForm, formField, texSurd, NORMS, normalVec, perpTo, type DistForm,
} from "./util-k12-k7";
import { W as W0, numStep as numStep0, fe, ensure, texDotNum, texNormTerm, joinTerms } from "./util-k12-k7a";

export { fe, ensure, texDotNum, texNormTerm, joinTerms };

/** sichtbare Länge einer Formel (grobe Schätzung der Breite): Matrizen zählen 6, Befehle 0–1 */
function visLen(tex: string): number {
  return tex.replace(/\\begin\{pmatrix\}[^]*?\\end\{pmatrix\}/g, "MMMMMM").replace(/\\(left|right|,|;|quad|text|mathrm|vec|overrightarrow|frac|sqrt)/g, "").replace(/\\[a-zA-Z]+/g, "x").replace(/[{}\\]/g, "").length;
}
/** Teile an obersten „=“ (außerhalb von { }, \left…\right, Matrizen) */
function topEq(tex: string): number[] {
  const at: number[] = [];
  let depth = 0;
  for (let i = 0; i < tex.length; i++) {
    if (tex.startsWith("\\left", i)) { depth++; i += 4; continue; }
    if (tex.startsWith("\\right", i)) { depth--; i += 5; continue; }
    if (tex.startsWith("\\begin", i)) { depth++; i += 5; continue; }
    if (tex.startsWith("\\end", i)) { depth--; i += 3; continue; }
    const c = tex[i];
    if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (c === "=" && depth === 0 && i > 0) at.push(i);
  }
  return at;
}
/** Zeile an „=“ so umbrechen, dass jede Teilzeile höchstens max sichtbare Zeichen hat (Fortsetzungszeilen beginnen mit = nach \quad) */
export function wrapEq(tex: string, max = 24): string[] {
  const cuts = topEq(tex);
  if (cuts.length < 2 || visLen(tex) <= max) return [tex];
  const pieces: string[] = [];
  let last = 0;
  for (const c of cuts) { pieces.push(tex.slice(last, c)); last = c; }
  pieces.push(tex.slice(last));
  const rows: string[] = [];
  for (const pc of pieces) {
    const cur = rows.length ? rows[rows.length - 1] : "";
    if (rows.length && !rows[rows.length - 1].startsWith("\\quad") && rows.length === 1 && visLen(cur + pc) <= max) rows[rows.length - 1] = cur + pc;
    else if (rows.length && rows.length > 1 && visLen(cur + pc) <= max) rows[rows.length - 1] = cur + pc;
    else rows.push(rows.length ? `\\quad ${pc}` : pc);
  }
  return rows;
}
/** Lösungsweg-Zeile: lange Gleichungsketten werden in aligned umgebrochen (≤ 450 px bei 375 px) */
export const W = (title: string, t: string, math?: string, calc?: string[]) => {
  if (!math || math.includes("\\begin{aligned}")) return W0(title, t, math, calc);
  const rows = wrapEq(math);
  return W0(title, t, rows.length > 1 ? `\\begin{aligned}${rows.map((r) => `&${r}`).join("\\\\")}\\end{aligned}` : math, calc);
};
export const numStep = numStep0;
export const DEG = "^{\\circ}";
/** Vektorname als TeX: u → \vec{u}, n_1 → \vec{n}_{1} (Pfeil nur über dem Buchstaben) */
export const vn = (name: string): string => {
  const [b, i] = name.split("_");
  return i === undefined ? `\\vec{${b}}` : `\\vec{${b}}_{${i.replace(/[{}]/g, "")}}`;
};
export const dl = (tex: string): string => `$${tex}$`;
export const sub = (i: number): string => ["₁", "₂", "₃"][i];
const gcdI = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdI(b, a % b));

/** Winkel mit Gradzeichen als TeX */
export const angTex = (x: number): string => `${tn(x)}${DEG}`;
/** Winkel als Text: 17,8° */
export const angText = (x: number): string => `${fm(x)}°`;
/** Zehntelgrad (einmal gerundet) */
export const d1 = (x: number): number => degRound(x, 1);

/** Rundung auf 0,1° ist sicher: Winkel zwischen lo und hi, Abstand zur Rundungsgrenze (…,x5) mindestens 0,02° */
export function angSafe(x: number, lo = 10, hi = 80, margin = 0.2): boolean {
  if (!(x >= lo && x <= hi)) return false;
  const f = x * 10 - Math.floor(x * 10);
  return Math.abs(f - 0.5) >= margin && f > 0.02 && f < 0.98;
}

/** Step mit zweitem Tipp (nach dem ersten Fehlversuch); ohne Text bleibt der Schritt unverändert. */
export function withRetry<T extends Step>(s: T, hintRetry: string | undefined): T {
  return hintRetry ? { ...s, hintRetry } : s;
}
const factorText = (x: number): string => (x < 0 ? `(${fm(x)})` : fm(x));

/** Erster Teilschritt eines Skalarprodukts: ein Produkt mit Ergebnis, das nicht schon die Summe ist. */
export function firstDotHint(a: readonly number[], b: readonly number[], sum: number): string | undefined {
  const vals = [0, 1, 2].map((i) => a[i] * b[i]);
  const i = vals.findIndex((v) => v !== 0 && v !== sum);
  if (i < 0) return undefined;
  return `${factorText(a[i])} · ${factorText(b[i])} = ${fm(vals[i])}. Addiere dazu die beiden anderen Produkte.`;
}

/** Erster Teilschritt beim Quadrieren: beide Quadrate mit Ergebnis, danach addieren. */
export function squareSumHint(p: number, q: number): string {
  return `Die Quadrate sind ${p}² = ${p * p} und ${q}² = ${q * q}. Addiere sie.`;
}

/** Erster Teilschritt beim Produkt der Beträge: eine Länge mit Ergebnis, danach multiplizieren. */
export function magnitudeHint(na: string, nb: string, la2: number, lb2: number, prod: number): string | undefined {
  if (isSq(la2) && sqrtInt(la2) !== prod && la2 !== prod) return `|${na}| = ${sqrtInt(la2)}. Multipliziere mit dem anderen Betrag.`;
  if (isSq(lb2) && sqrtInt(lb2) !== prod && lb2 !== prod) return `|${nb}| = ${sqrtInt(lb2)}. Multipliziere mit dem anderen Betrag.`;
  if (la2 === prod || lb2 === prod) return undefined;
  return `|${na}|² = ${la2} und |${nb}|² = ${lb2}. Ziehe aus beiden die Wurzel und multipliziere.`;
}

/** Erster Teilschritt einer Vektordifferenz: die erste Koordinate mit Ergebnis. */
export function firstDiffHint(a: readonly number[], b: readonly number[]): string {
  return `Erste Koordinate: ${factorText(b[0])} − ${factorText(a[0])} = ${fm(b[0] - a[0])}. Rechne die beiden anderen genauso.`;
}

/** Erster Teilschritt eines Vektorprodukts: die erste Komponente mit Ergebnis. */
export function crossHint(u: readonly number[], w: readonly number[], comp: number): string {
  return `${factorText(u[1])} · ${factorText(w[2])} − ${factorText(u[2])} · ${factorText(w[1])} = ${fm(comp)}. Rechne die beiden anderen Komponenten genauso.`;
}

/** Erster Teilschritt beim Betrag: die Quadratsumme mit Ergebnis, danach die Wurzel. */
export function normHint(v: readonly number[], n2: number): string {
  return `Die Quadratsumme ist ${v.map((x) => `${factorText(x)}²`).join(" + ")} = ${n2}. Ziehe daraus die Wurzel.`;
}

/** Winkelschritt: zeigt den Quotienten mit Ergebnis, nicht den Winkel. */
export function quotientHint(fn: "cos" | "sin", adot: number, la2: number, lb2: number): string {
  const taste = fn === "cos" ? "cos⁻¹" : "sin⁻¹";
  return `Der Quotient ist $${tn(adot)} : ${denTex(la2, lb2)} = ${quotTex(adot, la2, lb2)}$. Mit ${taste} wird daraus der Winkel.`;
}

/** Winkelfeld mit Taschenrechner: `\alpha = ☐°` (ungerundeter Wert als Antwort, Rundung auf Zehntel) */
export function angStep(o: { instr?: string; lead?: string; exact: number; mistakes?: Mistake[]; hint: string; worked: WorkedLine[]; before?: Content[]; trail?: string }) {
  const ans = d1(o.exact);
  const ms = (o.mistakes ?? []).filter((m) => Math.abs(m.value - ans) > 0.25);
  return numStep({
    instr: o.instr ?? "Berechne den Winkel. Runde auf Zehntel.",
    lead: o.lead ?? "\\alpha=", trail: o.trail, answer: ans, unit: "°", round: 1, width: 5, mistakes: ms, hint: o.hint, expl: `${fm(ans)}°`, worked: o.worked, before: o.before,
  });
}
/** Fehlerkarten für Winkel mit Rechner: Bogenmaß, Wert des Quotienten (cos/sin α statt α), Ergänzung zu 90° */
export function angMistakes(exact: number, o: { ratio?: number; ratioName?: string; compl?: boolean; supp?: boolean; row?: number } = {}): Mistake[] {
  const row = o.row ?? 1;
  const out: Mistake[] = [pm(cl((exact * Math.PI) / 180, 6), "Dein Taschenrechner steht im Bogenmaß. Stelle auf Grad (DEG).", "Winkel in Grad sind größer als 1; dein Wert passt zum Bogenmaß.", "Stelle den Rechner auf DEG um.", row, "Rechner auf Grad stellen.")];
  if (o.ratio !== undefined) out.push(pm(cl(o.ratio, 6), `Das ist ${o.ratioName ?? "der Quotient"}, noch nicht der gesuchte Winkel. Wende die Umkehrfunktion am Rechner an.`, "Der Bruch ist der Wert von Sinus bzw. Kosinus des Winkels.", "Taste sin⁻¹ bzw. cos⁻¹ am Rechner.", row, "Das ist noch nicht der Winkel."));
  if (o.compl) out.push(pm(cl(90 - exact, 6), "Das ist die Ergänzung zu 90°. Prüfe, ob du sin und cos richtig gewählt hast.", "Mit der falschen Funktion erhält man den Ergänzungswinkel.", "Welcher Winkel ist gesucht: zwischen den Vektoren oder der Schnittwinkel?", row, "Sinus und Kosinus verwechselt."));
  if (o.supp) out.push(pm(cl(180 - exact, 6), "Das ist der stumpfe Winkel zwischen den Vektoren. Der Schnittwinkel ist höchstens 90°.", "Ohne Betrag erhält man den stumpfen Winkel.", "Nimm den Betrag des Skalarprodukts.", row, "Betragsstriche fehlen."));
  return out;
}

/** Bruchfeld `lead \frac{☐}{☐} trail` (Gruppe frac, nach Wert; Anmerkung bei nicht gekürztem Bruch); p/q muss gekürzt sein */
export function fracField(lead: string, p: number, q: number, o: { trail?: string; width?: number } = {}): MathContent {
  const m = mx().t(lead);
  const i = m.slots.length;
  m.t("\\frac{").num(p, [], { width: o.width ?? 3 }).t("}{").num(q, [], { width: o.width ?? 3 }).t("}").t(o.trail ?? "");
  const out = m.done("left");
  out.groups = [{ kind: "frac", num: i, den: i + 1, value: [p, q], reduce: "remark" }];
  return out;
}
/** p/q gekürzt (q > 0) */
export function reduceFrac(p: number, q: number): [number, number] {
  const g = gcdI(p, q) || 1;
  return [p / g, q / g];
}
/** gekürzter Bruch als TeX */
export function fracTex(p: number, q: number): string {
  const [a, b] = reduceFrac(p, q);
  return b === 1 ? tn(a) : `\\frac{${tn(a)}}{${tn(b)}}`;
}

/** Skalarprodukt-Zeile `\vec{a}\cdot\vec{b}=1\cdot2+2\cdot3+2\cdot6=20` (Summe nach dem zweiten Plus umgebrochen) */
export function dotLine(an: string, bn: string, a: readonly number[], b: readonly number[]): string {
  const t = a.map((x, i) => `${tp(x)}\\cdot ${tp(b[i])}`);
  return `\\begin{aligned}${vn(an)}\\cdot${vn(bn)}&=${t[0]}+${t[1]}\\\\&\\quad+${t[2]}\\\\&=${tn(dotV(a, b))}\\end{aligned}`;
}
/** Betrag eines Vektors mit Zahlen: `\left|\vec{n}\right|=\sqrt{1^{2}+2^{2}+2^{2}}=3` */
export const lenLine = (name: string, v: readonly number[]): string => `\\left|${vn(name)}\\right|=${texNormTerm(v)}`;
/** √(Summe) als a√b: `3\sqrt{5}` o. ä. für |a|·|b| (n2a · n2b) */
export function prodForm(n2a: number, n2b: number): DistForm {
  const s = sqrtForm(n2a * n2b);
  return distForm({ a: s.a, b: s.b, c: 1 });
}
/** |a|·|b| als Zahl */
export const prodNum = (n2a: number, n2b: number): number => Math.sqrt(n2a * n2b);
export const isSq = (n: number): boolean => Number.isInteger(Math.sqrt(n));
export const sqrtInt = (n: number): number => Math.round(Math.sqrt(n));

/** Vektoren der Länge 3 (und 7 …) für Winkelaufgaben: Betrag aus norms */
export const nv = (rng: () => number, norm: number | readonly number[], o: { zero?: boolean; noZero?: boolean } = {}): V3 => normalVec(rng, Array.isArray(norm) ? pick(rng, norm as number[]) : (norm as number), o);

/** Winkeldaten: u·v, Beträge², Quotient, Winkel (acos bei zwei Geraden/Ebenen, asin bei Gerade–Ebene) */
export interface AngData { dot: number; adot: number; la2: number; lb2: number; deg: number; kind: "cos" | "sin" }
export function angData(a: readonly number[], b: readonly number[], kind: "cos" | "sin"): AngData {
  const dot = dotV(a, b);
  const la2 = n2V(a), lb2 = n2V(b);
  const r = kind === "cos" ? angleLines(a, b) : angleLinePlane(a, b);
  return { dot, adot: Math.abs(dot), la2, lb2, deg: r.deg, kind };
}
/** Quotient |dot| / (|a|·|b|) als Zahl */
export const ratioOf = (d: AngData): number => d.adot / Math.sqrt(d.la2 * d.lb2);

/** |a|·|b| mit Beträgen: `3\cdot 7=21`, `3\cdot\sqrt{5}=3\sqrt{5}`, `\sqrt{5}\cdot\sqrt{6}=\sqrt{30}` */
export function prodLine(na: string, nb: string, la2: number, lb2: number): string {
  const sh = (n2: number) => (isSq(n2) ? tn(sqrtInt(n2)) : `\\sqrt{${tn(n2)}}`);
  const s = sqrtForm(la2 * lb2);
  const res = s.b === 1 ? tn(s.a) : texSurd(s.a, s.b);
  return `\\left|${vn(na)}\\right|\\cdot\\left|${vn(nb)}\\right|=${sh(la2)}\\cdot ${sh(lb2)}=${res}`;
}
/** Nenner |a|·|b| als TeX (ganze Zahl oder a√b) */
export function denTex(la2: number, lb2: number): string {
  const s = sqrtForm(la2 * lb2);
  return s.b === 1 ? tn(s.a) : texSurd(s.a, s.b);
}
/** Quotient |dot| / (|a|·|b|) als TeX, gekürzt wenn der Nenner eine ganze Zahl ist: `\frac{20}{21}`, `\frac{4}{3\sqrt{5}}` */
export function quotTex(adot: number, la2: number, lb2: number): string {
  const s = sqrtForm(la2 * lb2);
  if (s.b === 1) return fracTex(adot, s.a);
  return `\\frac{${tn(adot)}}{${texSurd(s.a, s.b)}}`;
}
/** aligned-Block aus Zeilen */
export const alignedRows = (rows: readonly string[]): string => `\\begin{aligned}${rows.flatMap((r) => wrapEq(r)).map((r) => `&${r}`).join("\\\\")}\\end{aligned}`;

/** Lösungsweg-Zeilen des Winkels: Skalarprodukt, Beträge, Quotient, Rundung (einmal gerundet) */
export function angleWorked(o: { kind: "cos" | "sin"; an: string; bn: string; a: readonly number[]; b: readonly number[]; d: AngData }): WorkedLine[] {
  const { kind, an, bn, d } = o;
  const fn = kind === "cos" ? "\\cos" : "\\sin";
  const inv = kind === "cos" ? "\\cos^{-1}" : "\\sin^{-1}";
  const q = quotTex(d.adot, d.la2, d.lb2);
  return [
    W("Skalarprodukt", "Gleiche Komponenten multiplizieren und addieren.", dotLine(an, bn, o.a, o.b)),
    W("Beträge", "Länge jedes Vektors mit Pythagoras, dann das Produkt.", alignedRows([lenLine(an, o.a), lenLine(bn, o.b), prodLine(an, bn, d.la2, d.lb2)])),
    W(kind === "cos" ? "Kosinus" : "Sinus", "Betrag des Skalarprodukts durch das Produkt der Beträge.", `${fn}(\\alpha)=\\frac{\\left|${vn(an)}\\cdot${vn(bn)}\\right|}{\\left|${vn(an)}\\right|\\cdot\\left|${vn(bn)}\\right|}=${q}`),
    W("Winkel", "Umkehrfunktion am Taschenrechner (Gradmaß).", `\\alpha=${inv}\\left(${q}\\right)\\approx ${angTex(d1(d.deg))}`),
  ];
}

export { N, cl, mx, mt, pm, step, tn, tp, fm, texVec, dotV, n2V, subV, addV, mulV, crossV, pick, shuffle, coin, randInt, retry, randV, isZeroV, gcdV, degRound, angleLines, angleLinePlane, sqrtForm, distForm, formField, texSurd, NORMS, normalVec, perpTo };
export type { V3, DistForm, Content, MathContent, Mistake, WorkedLine };
void mulV;
