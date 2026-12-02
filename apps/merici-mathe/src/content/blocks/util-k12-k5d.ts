// Jahrgang 12/13 · Kapitel 5.8/5.9 (Skalarprodukt, Winkel, Streifzug; gA + eA): gemeinsame Helfer der Datei k12-k5d.
// Siehe scratchpad q/DESIGN-KAP5.md (5.8, 5.9, Streifzug). Nur Bausteine aus util-k12-k5.ts; hier nichts, was Teil A/B/C auch braucht.
// Regeln (Lehrer): Einheiten in jeder Lösungswegzeile, Formeln als Formel-Baustein, Minus „−“, Dezimalkomma, Winkel in Grad mit „°“.

import type { Content, Mistake, Rng, Step } from "../types";
import type { Draft } from "./util-k12-k2c";
import { N, blk, byLevel, cl, dotV, fm, mk, n2V, normV, retry, subV, tn, tp, texAB, texAbs, texCol, texVec, unitTex, type V3, type Wrong, angleDeg, degRound } from "./util-k12-k5";

export { type Draft };

/** Generator-Hülle: retry bis ein Entwurf gelingt */
export const gen = (g: (rng: Rng) => Draft | null) => (_l: number, rng: Rng) => retry(() => g(rng));
/** Block in eine Liste eintragen (Stufen 1–3) */
export const regTo = (list: ReturnType<typeof blk>[]) => (id: string, g1: (r: Rng) => Draft | null, g2: (r: Rng) => Draft | null, g3: (r: Rng) => Draft | null) => list.push(blk(id, byLevel(gen(g1), gen(g2), gen(g3))));
/** Tipp Stufe 1 an einen Schritt hängen (auch an mergeSteps-Ergebnisse) */
export const hr = <T extends Step>(s: T, text: string): T => { s.hintRetry = text; return s; };

/** Vektornamen-Paare für Aufgaben (a, b / u, v / p, q) */
export const NM2: [string, string][] = [["a", "b"], ["u", "v"], ["p", "q"]];
/** `\vec{a}` */
export const V = (n: string): string => `\\vec{${n}}`;
/** Spaltenvektor im Fließtext: (1 | −2 | 3)ᵀ */
export const colTxt = (v: readonly number[], unit?: string): string => `(${v.map(fm).join(" | ")})ᵀ${unit ? " " + unit : ""}`;
export const ptTxt = (name: string, p: readonly number[]): string => `${name}(${p.map(fm).join(" | ")})`;

/** Zahlen als Summe mit Vorzeichen: 8-3+5 */
export const sumVals = (xs: readonly number[]): string => xs.map((x, i) => (i === 0 || x < 0 ? tn(x) : `+${tn(x)}`)).join("");
/** a₁·b₁ + a₂·b₂ + … (Klammern um negative Faktoren) */
export const dotSum = (a: readonly number[], b: readonly number[]): string => a.map((x, i) => `${tp(x)}\\cdot ${tp(b[i])}`).join("+");
/** Zahl im Fließtext: Dezimalkomma, Minus „−“, negative Zahlen in Klammern (für Tipps ohne Formel-Baustein) */
export const ptxt = (x: number): string => (x < 0 ? `(${fm(x)})` : fm(x));
/** Produkte im Fließtext: 4 · 8 + 2 · (−1) + 4 · 4 */
export const dotTxt = (a: readonly number[], b: readonly number[]): string => a.map((x, i) => `${ptxt(x)} · ${ptxt(b[i])}`).join(" + ");
/** die Produkte einzeln als Summe: 8-3+5 */
export const dotProds = (a: readonly number[], b: readonly number[]): string => sumVals(a.map((x, i) => cl(x * b[i])));
/** Rechenkette für ein Skalarprodukt: a·b = (Spalte)·(Spalte) = Produktsumme = Zahlen = Wert; mit Einheit steht sie in jeder Zeile (unit z. B. "N" → N²) */
export function dotChain(na: string, nb: string, a: readonly number[], b: readonly number[], o: { unit?: string; left?: string; right?: string } = {}): string {
  const val = dotV(a, b);
  const L = o.left ?? V(na), R = o.right ?? V(nb);
  if (o.unit) {
    const u2 = `\\,\\text{${o.unit}}^{2}`;
    return `\\begin{aligned}&${L}\\cdot ${R}\\\\&=${texVec(a, { unit: o.unit })}\\\\&\\phantom{=}\\cdot ${texVec(b, { unit: o.unit })}\\\\&=${a.map((x, i) => `${i ? "\\phantom{=}+" : ""}${tp(x)}\\cdot ${tp(b[i])}${u2}`).join("\\\\&")}\\\\&=${tn(val)}${u2}\\end{aligned}`;
  }
  return `${L}\\cdot ${R}=${texCol(a.map(tn))}\\cdot ${texCol(b.map(tn))}=${dotSum(a, b)}=${dotProds(a, b)}=${tn(val)}`;
}
/** Skalarprodukt-Kette mit beliebigen TeX-Seiten (Linearkombinationen) */
export const dotChainTex = (left: string, right: string, a: readonly number[], b: readonly number[]): string =>
  `${left}\\cdot ${right}=${texCol(a.map(tn))}\\cdot ${texCol(b.map(tn))}=${dotSum(a, b)}=${dotProds(a, b)}=${tn(dotV(a, b))}`;
/** Betragsquadrat |a|² = Summe der Quadrate */
export const sqSumTex = (v: readonly number[]): string => v.map((x) => `${tp(x)}^{2}`).join("+");

/** Zeilen untereinander (Formelzeilen mit Schlusszeile) */
export const rowsTex = (rows: string[]): string => `\\begin{aligned}${rows.map((r) => `&${r}`).join("\\\\")}\\end{aligned}`;
/** gegebene Vektoren als Formel: ≤ 2 ohne Einheit eine Zeile, sonst untereinander (375 px) */
export const vecLines = (items: readonly [string, readonly (number | string)[]][], unit?: string): Content => {
  const one = (n: string, v: readonly (number | string)[]) => `${V(n)}=${texCol(v.map((x) => (typeof x === "number" ? tn(x) : x)))}${unitTex(unit)}`;
  return items.length <= 2 && !unit ? mt(items.map(([n, v]) => one(n, v)).join(",\\quad ")) : mt(`\\begin{aligned}${items.map(([n, v]) => `&${one(n, v)}`).join("\\\\")}\\end{aligned}`);
};

/** typische Fehlwerte beim Skalarprodukt (alle ≠ richtig): Vorzeichen ignoriert, Komponenten addiert, ein Summand fehlt */
export function dotMistakes(a: readonly number[], b: readonly number[], row = 0): Mistake[] {
  const val = dotV(a, b);
  const out: Mistake[] = [];
  const seen = new Set<number>([val]);
  const shortRow = `Richtig: ${a.map((x, i) => `${x < 0 ? `(${fm(x)})` : fm(x)}·${b[i] < 0 ? `(${fm(b[i])})` : fm(b[i])}`).join(" + ")} = ${fm(val)}`;
  const add = (v: number, message: string, why: string, next: string, code: string, tag: string, rule: string) => { const c = cl(v); if (!seen.has(c)) { seen.add(c); out.push(mk(c, message, why, code, { next, row, short: shortRow, tag, rule })); } };
  const absSum = a.reduce((s, x, i) => s + Math.abs(x * b[i]), 0);
  add(absSum, "Ein Produkt mit einer negativen Zahl ist negativ.", "Beim Multiplizieren zählt jedes Vorzeichen: Minus mal Plus ist Minus, Minus mal Minus ist Plus.", "Rechne jedes Produkt einzeln und achte auf die Vorzeichen.", "dot.vorzeichen", "Vorzeichen", "Minus mal Plus ist Minus, Minus mal Minus ist Plus.");
  add(a.reduce((s, x, i) => s + x + b[i], 0), "Du hast die Komponenten addiert; erst multiplizieren, dann addieren.", "Beim Skalarprodukt werden die Komponenten, die untereinander stehen, multipliziert und die Produkte addiert.", "Multipliziere zuerst a₁ · b₁, a₂ · b₂, a₃ · b₃.", "dot.summe", "Addiert statt multipliziert", "Erst multiplizieren, dann addieren.");
  for (let k = 0; k < a.length; k++) if (a[k] * b[k] !== 0) add(val - a[k] * b[k], "Eine Komponente fehlt: Alle Produkte gehören in die Summe.", "Das Skalarprodukt hat so viele Summanden, wie die Vektoren Komponenten haben.", "Multipliziere alle Komponenten, die untereinander stehen, und addiere.", "dot.fehlend", "Summand fehlt", "Jede Komponente zählt: Das Skalarprodukt addiert alle Produkte.");
  return out;
}

/** Vektor v (≠ o) mit v · a = 0 aus dem Bereich [lo; hi], zufällig; null, wenn nichts gefunden */
export function orthoVec(rng: Rng, a: readonly number[], lo: number, hi: number, tries = 4000): V3 | null {
  for (let i = 0; i < tries; i++) {
    const v: V3 = [0, 1, 2].map(() => Math.floor(rng() * (hi - lo + 1)) + lo) as V3;
    if (v.every((x) => x === 0)) continue;
    if (dotV(a, v) === 0) return v;
  }
  return null;
}

/** liegt x mindestens delta von einer Rundungsgrenze (…,x5 bei d Stellen) entfernt? (Einheit von x, z. B. Grad) */
export const farFromHalf = (x: number, d = 1, delta = 0.03): boolean => {
  const y = x * 10 ** d;
  const f = y - Math.floor(y);
  return Math.abs(f - 0.5) * 10 ** -d >= delta;
};
/** Winkel mit Daten für Aufgaben */
export interface AngInfo { dot: number; na: number; nb: number; cos: number; deg: number }
export function angInfo(a: readonly number[], b: readonly number[]): AngInfo {
  const dot = dotV(a, b), na = n2V(a), nb = n2V(b);
  return { dot, na, nb, cos: dot / (Math.sqrt(na) * Math.sqrt(nb)), deg: angleDeg(a, b) };
}
/** Winkel auf Zehntel (Grad), 0,03° von der Rundungsgrenze entfernt */
export const goodDeg = (deg: number, delta = 0.03): boolean => farFromHalf(deg, 1, delta);
/** gekürzter Bruch n/d (d > 0) */
export function gcd2(x: number, y: number): number { return y === 0 ? Math.abs(x) : gcd2(y, x % y); }
export function reduceFrac(n: number, d: number): [number, number] {
  const g = gcd2(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return [(s * n) / g, (s * d) / g];
}
/** Bruch als TeX (gekürzt) */
export const fracTex = (n: number, d: number): string => { const [p, q] = reduceFrac(n, d); return q === 1 ? tn(p) : `${p < 0 ? "-" : ""}\\frac{${Math.abs(p)}}{${q}}`; };

/** Teile des Lösungswegs zur Winkelberechnung (Zeilen einzeln, damit jeder Schritt seine passenden Zeilen bekommt) */
export interface AngParts { dot: ReturnType<typeof W>; norms: ReturnType<typeof W>[]; prod: ReturnType<typeof W>; cos: ReturnType<typeof W>; ang: ReturnType<typeof W>; info: AngInfo; rounded: number; fracNum: number; fracDen: number | null; intNorms: boolean }
export function angParts(nameA: string, nameB: string, a: readonly number[], b: readonly number[], o: { unit?: string; greek?: string; names?: [string, string, string]; leftTex?: string; rightTex?: string } = {}): AngParts {
  const g = o.greek ?? "\\alpha";
  const info = angInfo(a, b);
  const { dot, na, nb } = info;
  const u = o.unit;
  const u2 = u ? `\\,\\text{${u}}^{2}` : "";
  const uu = u ? `\\,\\text{${u}}` : "";
  const sa = Math.sqrt(na), sb = Math.sqrt(nb);
  const isI = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;
  const intNorms = isI(sa) && isI(sb);
  const vA = o.leftTex ?? (o.names ? texAB(o.names[0], o.names[1]) : V(nameA));
  const vB = o.rightTex ?? (o.names ? texAB(o.names[0], o.names[2]) : V(nameB));
  const nrm = (v: readonly number[], n: number, s: number, vv: string) => `\\left|${vv}\\right|=\\sqrt{${sqSumTex(v.map((x) => x))}${u2}}=\\sqrt{${tn(n)}${u2}}${isI(s) ? `=${tn(Math.round(s))}${uu}` : ""}`;
  const r = degRound(info.deg, 1);
  const prodN = na * nb;
  const rootN = Math.sqrt(prodN);
  const prodInt = !intNorms && isI(rootN);
  const dd = intNorms ? Math.round(sa) * Math.round(sb) : prodInt ? Math.round(rootN) : null;
  const frac = dd !== null ? fracTex(dot, dd) : `\\frac{${tn(dot)}}{\\sqrt{${tn(prodN)}}}`;
  const dotLine = W("Skalarprodukt", "Die Komponenten, die untereinander stehen, multiplizieren und addieren.", dotChain(nameA, nameB, a, b, { unit: o.unit, left: vA, right: vB }));
  const normsL = [W("Beträge", "Quadratsumme der Komponenten, dann die Wurzel.", nrm(a, na, sa, vA)), W("Beträge", "Ebenso für den zweiten Vektor.", nrm(b, nb, sb, vB))];
  const prodL = W("Produkt der Beträge", intNorms ? "Die beiden Beträge multiplizieren." : "Die Wurzeln lassen sich zu einer Wurzel zusammenfassen.", intNorms ? `\\left|${vA}\\right|\\cdot\\left|${vB}\\right|=${tn(Math.round(sa))}${uu}\\cdot ${tn(Math.round(sb))}${uu}=${tn(dd!)}${u2}` : `\\left|${vA}\\right|\\cdot\\left|${vB}\\right|=\\sqrt{${tn(na)}${u2}}\\cdot\\sqrt{${tn(nb)}${u2}}=\\sqrt{${tn(prodN)}\\,${u ? `\\text{${u}}^{4}` : ""}}${prodInt ? `=${tn(dd!)}${u2}` : ""}`);
  const cosL = W("Kosinus", "Das Skalarprodukt durch das Produkt der Beträge teilen.", `\\cos(${g})=\\frac{${vA}\\cdot ${vB}}{\\left|${vA}\\right|\\cdot\\left|${vB}\\right|}=${dd !== null ? `\\frac{${tn(dot)}${u2}}{${tn(dd)}${u2}}=${frac}` : `\\frac{${tn(dot)}${u2}}{\\sqrt{${tn(prodN)}\\,${u ? `\\text{${u}}^{4}` : ""}}}`}`);
  const angL = W("Winkel", "Mit dem Taschenrechner im Gradmaß (DEG) die Umkehrfunktion bilden und auf Zehntel runden.", `${g}=\\cos^{-1}\\left(${frac}\\right)\\approx ${tn(r)}^{\\circ}`);
  const [fn, fd] = dd !== null ? reduceFrac(dot, dd) : [dot, null as unknown as number];
  return { dot: dotLine, norms: normsL, prod: prodL, cos: cosL, ang: angL, info, rounded: r, fracNum: fn, fracDen: dd !== null ? fd : null, intNorms };
}

/** Zahlfeld in Grad (Taschenrechner, auf Zehntel) mit den üblichen Fehlern: Bogenmaß, cos-Wert, Ergänzungswinkel */
export function degGap(deg: number, cos: number, o: { row?: number; slack?: number; width?: number; supplement?: boolean; unit?: string; g?: string } = {}) {
  const g = o.g ?? "α";
  const row = o.row ?? 0;
  const rad = (deg * Math.PI) / 180;
  const shortRow = `Richtig: ${g} = ${fm(deg)}° (cos⁻¹ im Gradmaß)`;
  const ms = [
    mk(rad, "Dein Taschenrechner steht im Bogenmaß. Stelle auf Grad (DEG).", "Der Wert in Bogenmaß ist kleiner als 3; Winkel in Grad liegen zwischen 0 und 180.", "winkel.bogenmass", { next: "Stelle den Taschenrechner auf DEG um und rechne noch einmal.", row, short: shortRow, tag: "Bogenmaß", rule: "Winkel in Grad liegen zwischen 0 und 180; der Rechner muss auf DEG stehen." }),
    mk(cos, `Das ist cos(${g}), noch nicht der Winkel ${g}. Wende die Umkehrfunktion cos⁻¹ an.`, "Der Bruch ist der Kosinus des Winkels; der Winkel selbst ist der Wert der Umkehrfunktion.", "winkel.cos-statt-winkel", { next: "Drücke am Taschenrechner cos⁻¹ (bzw. shift cos) und gib den Bruch ein.", row, short: shortRow, tag: "cos statt Winkel", rule: "Der Winkel ist der Wert der Umkehrfunktion cos⁻¹ des Bruchs." }),
  ];
  if (o.supplement !== false) ms.push(mk(cl(180 - deg, 6), "Das ist der Ergänzungswinkel zu 180°. Prüfe das Vorzeichen des Skalarprodukts: Ist es positiv, ist der Winkel spitz, ist es negativ, ist er stumpf.", "Spitz oder stumpf entscheidet das Vorzeichen des Skalarprodukts.", "winkel.ergaenzung", { next: "Vergleiche das Vorzeichen von a · b mit deinem Winkel.", row, short: shortRow, tag: "Ergänzungswinkel", rule: "Positives Skalarprodukt: spitzer Winkel; negatives: stumpfer Winkel." }));
  const keep = ms.filter((m) => Math.abs(m.value - deg) > 0.2);
  return N(deg, keep, { round: 1, width: o.width ?? 5, unit: o.unit ?? "°", ...(o.slack ? { roundSlack: o.slack } : {}) });
}

/** Wrong-Vektoren für Verbindungsvektoren (Spitze minus Fuß) */
export const abWrongs = (A: readonly number[], B: readonly number[], na: string, nb: string): Wrong[] => [
  { v: subV(A, B), message: `Du hast ${na} − ${nb} gerechnet; die Spitze (${nb}) steht vorn.`, next: `Spitze minus Fuß: Der Pfeil beginnt in ${na} und endet in ${nb}.`, why: `Der Verbindungsvektor zeigt vom Fuß ${na} zur Spitze ${nb}; gerechnet wurde die Gegenrichtung.`, short: `Richtig: ${nb} − ${na}, also Spitze minus Fuß.`, tag: "Gegenrichtung" },
];

/** Betrag als TeX `\left|…\right|` */
export const absTex = (x: string): string => texAbs(x);
export { normV };

// ---------------------------------------------------------------------------
// Zeilenumbruch langer Formeln (375 px): Umbruch an „=“ und „⇒“, notfalls an „+“; Breite grob geschätzt
import { Mx, wl as wlBase, fixMinus as fixM } from "./util-k12-k5";
import type { MathContent } from "../types";

function estW(t: string): number {
  let s = t.replace(/\\begin\{pmatrix\}([^]*?)\\end\{pmatrix\}/g, (_m, c: string) => { const cells = c.split("\\\\"); const mx2 = Math.max(...cells.map((x) => x.replace(/\\slot\{\d+\}/g, "000").replace(/\\[a-zA-Z]+/g, "").replace(/[{}]/g, "").length)); return "@".repeat(Math.ceil((mx2 * 14 + 64) / 12)); });
  s = s.replace(/\\slot\{\d+\}/g, "SSSS").replace(/\\(?:left|right|,|;|quad|ldots)/g, "").replace(/\\ /g, " ").replace(/\\(?:overrightarrow)\{(..)\}/g, "$1$1").replace(/\\(?:vec|text|sqrt|frac|mathrm)/g, "").replace(/\\(?:Rightarrow)/g, "~~").replace(/\\(?:cdot|approx|neq|perp|parallel|pm)/g, "~").replace(/\\(?:lambda|mu|alpha|beta|gamma|delta|varphi|varepsilon|sphericalangle|circ|cos|sin|tan)/g, "L").replace(/[{}\\&]/g, "");
  let w = 0;
  for (const ch of s) w += /[=+\-−~<>]/.test(ch) ? 20 : /[()|,]/.test(ch) ? 12 : ch === " " ? 4 : /\d/.test(ch) ? 12 : ch === "@" ? 12 : 19;
  return w;
}
function topSplit(tex: string, re: RegExp): string[] {
  const out: string[] = []; let cur = ""; let depth = 0;
  for (let i = 0; i < tex.length; i++) {
    const rest = tex.slice(i);
    if (rest.startsWith("\\begin{")) depth++;
    if (rest.startsWith("\\end{")) depth--;
    if (rest.startsWith("\\left(") || rest.startsWith("\\left|") || rest.startsWith("\\left[")) depth++;
    if (rest.startsWith("\\right)") || rest.startsWith("\\right|") || rest.startsWith("\\right]")) depth--;
    const ch = tex[i];
    if (ch === "{") depth++;
    if (ch === "}") depth--;
    if (depth === 0) { const m = re.exec(rest); if (m && m.index === 0 && cur.trim()) { out.push(cur); cur = ""; } }
    cur += ch;
  }
  out.push(cur);
  return out;
}
const MAXW = 240;
/** Formel in Zeilen umbrechen, wenn sie zu breit ist */
export function brk(tex: string): string {
  const al = /^\\begin\{aligned\}([^]*)\\end\{aligned\}$/.exec(tex);
  if (al && !/pmatrix/.test(al[1])) {
    const rows = al[1].split("\\\\").flatMap((r) => { const lead = r.startsWith("&") ? "&" : ""; const body = r.replace(/^&/, ""); return estW(body) <= MAXW ? [r] : breakRowGeneral(body).map((x, i) => (i === 0 ? lead + x : x.startsWith("&") ? x : "&" + x)); });
    return `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`;
  }
  if (/\\begin\{aligned\}|\\begin\{array\}|\\mk\{/.test(tex) || estW(tex) <= MAXW) return tex;
  const lst = topSplit(tex, /^(,\\quad|\\quad)/);
  if (lst.length >= 2) {
    const rows: string[] = []; let cur = lst[0];
    for (const p of lst.slice(1)) { if (estW(cur + p) <= MAXW) cur += p; else { rows.push(cur); cur = p.replace(/^,?\\quad\s*/, ""); } }
    rows.push(cur);
    if (rows.length < 2) return tex;
    return `\\begin{aligned}${rows.map((r) => "&" + brkRow(r)).join("\\\\")}\\end{aligned}`;
  }
  const parts = topSplit(tex, /^(=|\\ \\Rightarrow|\\Rightarrow)/);
  if (parts.length < 2) return breakSum(tex);
  const rows: string[] = []; let cur = parts[0];
  for (const p of parts.slice(1)) {
    if (estW(cur + p) <= MAXW) cur += p; else { rows.push(cur); cur = p; }
  }
  rows.push(cur);
  const rr = rows.flatMap((r, i) => (estW(r) > MAXW ? breakSumRows(r, i > 0) : [r]));
  if (rr.length === 1) return tex;
  const first = topSplit(rr[0], /^=/);
  const r0 = first.length >= 2 && estW(rr[0]) <= MAXW ? `${first[0]}&${first.slice(1).join("")}` : first.length >= 2 ? `&${first[0]}\\\\&${first.slice(1).join("")}` : `&${rr[0]}`;
  return `\\begin{aligned}${[r0, ...rr.slice(1).map((r) => (r.startsWith("&") ? r : `&${r}`))].join("\\\\")}\\end{aligned}`;
}
/** einzelne Zeile ohne aligned-Hülle: nur Summen umbrechen ist hier nicht möglich, also unverändert */
function brkRow(r: string): string {
  if (estW(r) <= MAXW) return r;
  const ps = topSplit(r, /^(=|\\ \\Rightarrow|\\Rightarrow)/);
  const rows: string[] = []; let cur = ps[0];
  for (const q of ps.slice(1)) { if (estW(cur + q) <= MAXW) cur += q; else { rows.push(cur); cur = q; } }
  rows.push(cur);
  return rows.join("\\\\&");
}
function breakRowGeneral(body: string): string[] {
  const parts = topSplit(body, /^(,\\quad|\\quad)/);
  const rows: string[] = []; let cur = parts[0];
  for (const p of parts.slice(1)) { if (estW(cur + p) <= MAXW) cur += p; else { rows.push(cur); cur = p.replace(/^,?\\quad\s*/, ""); } }
  rows.push(cur);
  return rows.flatMap((r) => (estW(r) > MAXW ? breakSumRows(r, false) : [r]));
}
function breakSumRows(r: string, cont: boolean): string[] {
  const lead = r.match(/^(=|\\ \\Rightarrow\\ ?|\\Rightarrow ?)/)?.[0] ?? "";
  const body = r.slice(lead.length);
  const terms = topSplit(body, /^[+\-]/);
  if (terms.length < 2) return [r];
  const rows: string[] = []; let cur = lead + terms[0];
  for (const t of terms.slice(1)) { if (estW(cur + t) <= MAXW) cur += t; else { rows.push(cur); cur = "&\\phantom{=}" + t; } }
  rows.push(cur);
  return rows.map((x, i) => (i === 0 && !cont && !x.startsWith("&") && lead ? x : x));
}
function breakSum(tex: string): string {
  const rows = breakSumRows(tex, false);
  return rows.length < 2 ? tex : `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`;
}
/** wie W aus util-k12-k5, aber mit eigenem Umbruch */
export const W = (title: string, t: string, math?: string, calc?: string[]) => wlBase(title, t, math ? brk(fixM(math)) : math, calc);
export const mt = (tex: string): MathContent => ({ t: "math", tex: brk(fixM(tex)) });
class Mx5 extends Mx { done(align?: "left" | "center"): MathContent { const m = super.done(align); m.tex = brk(m.tex); return m; } }
export const mx = (): Mx5 => new Mx5();

/** Beweiskette mit Zeilennummern (1), (2) …; lange Zeilen laufen in Folgezeilen ohne Nummer weiter */
export function numberedChain(lines: string[], start = 1): string {
  const rows: string[] = [];
  lines.forEach((l, i) => {
    const pieces = estW(l) > MAXW ? breakRowGeneral(l) : [l];
    pieces.forEach((p, k) => rows.push(`${k === 0 ? `\\lbl{(${start + i})}` : ""} & ${k === 0 ? p : p.replace(/^&\\phantom\{=\}/, "\\phantom{=}")}`));
  });
  return `\\begin{array}{ll}${rows.join("\\\\")}\\end{array}`;
}
