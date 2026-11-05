// Jahrgang 12/13 · Kapitel 5 (Teil C: Lage von Geraden 5.5/5.6, Kollinearität, Mittelsenkrechte, Warenlisten): gemeinsame Helfer.
// Baut NUR auf util-k12-k5.ts auf (importieren); siehe scratchpad q/DESIGN-KAP5.md und q/INFRA-VEK.md.
//
// Geradenpaar: g: x = p + r·u, h: x = q + s·v (Pair). Koordinaten-Permutation (permPair), Kreuzkonstruktion mit Brüchen (crossPair),
// LGS-Darstellung (lgsRows, lgsTex), Lage-Auswahl mit Rückmeldung (lageChoice), Formelzeilen (affTex, lin2Tex, lineG).

import type { BlockDef, Content, MathContent, Rng, Step } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  fracParts, type Mx, N, mk, W as W0, addV, blk, byLevel, choiceOf, cl, classifyPair, crossV, fm, isZeroV, mt, mulV, mx, pick, pm, randDir, randInt, randPt, retry, shuffle, subV, tn, tp, texVec,
  type PairKind, type V3, type Wrong, isCollinear, factorOf, dotV, n2V,
} from "./util-k12-k5";

export const gen = (g: (rng: Rng) => Draft | null) => (_l: number, rng: Rng) => retry(() => g(rng));
export const regIn = (list: BlockDef[]) => (id: string, g1: (r: Rng) => Draft | null, g2: (r: Rng) => Draft | null, g3: (r: Rng) => Draft | null) => list.push(blk(id, byLevel(gen(g1), gen(g2), gen(g3))));
export type { Draft, PairKind, V3, Wrong };
export const colTxt = (v: readonly number[], unit?: string) => `(${v.map(fm).join(" | ")})ᵀ${unit ? " " + unit : ""}`;

// ---------------------------------------------------------------------------
// Geradenpaar

export interface Pair { p: V3; u: V3; q: V3; v: V3 }
export interface Cross extends Pair { S: V3; r: number; s: number }
export const kindOf = (a: Pair): PairKind => classifyPair({ p: a.p, u: a.u }, { q: a.q, v: a.v });
export const gOf = (a: Pair) => ({ p: a.p, u: a.u });
export const hOf = (a: Pair) => ({ q: a.q, v: a.v });
export const lineAt = (p: readonly number[], u: readonly number[], t: number): V3 => addV(p, mulV(u, t));

/** Koordinaten aller Vektoren gleich vertauschen (Zeilenreihenfolge im LGS wird gewürfelt) */
export function permPair<T extends object>(rng: Rng, o: T): T {
  const perm = shuffle(rng, [0, 1, 2]);
  const out: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(o)) out[k] = Array.isArray(val) && val.length === 3 ? (perm.map((i) => val[i]) as V3) : val;
  return out as T;
}

/** Bruch n/d als Zahl (nur Halbe, Viertel: exakt darstellbar) */
export const frac = (n: number, d: number): number => cl(n / d);
/** Paar mit vorgegebenem Schnittpunkt S und Parametern r = rn/rd, s = sn/sd: p = S − r·u, q = S − s·v (ganzzahlig oder null) */
export function crossPair(S: V3, u: V3, v: V3, r: [number, number], s: [number, number]): Cross | null {
  const pc = (w: V3, f: [number, number], k: number) => (f[0] * w[k]) % f[1] === 0 ? S[k] - (f[0] * w[k]) / f[1] : NaN;
  const p = [0, 1, 2].map((k) => pc(u, r, k)) as V3;
  const q = [0, 1, 2].map((k) => pc(v, s, k)) as V3;
  if (p.some((x) => !Number.isFinite(x)) || q.some((x) => !Number.isFinite(x))) return null;
  const c: Cross = { p, u, q, v, S, r: frac(r[0], r[1]), s: frac(s[0], s[1]) };
  return kindOf(c) === "schneidend" ? c : null;
}

export interface CrossOpts {
  range?: number; dMax?: number; maxZeros?: number; minZeros?: number;
  /** Parameterwerte als [Zähler, Nenner] */
  rs?: [number, number][]; ss?: [number, number][];
  /** Betrag der Komponenten höchstens */
  cap?: number;
  /** v-Komponente in Zeile 0 gleich 0 (r aus einer Zeile direkt) */
  directR?: boolean;
  /** Stützvektoren nicht den Nullvektor */
  noOrigin?: boolean;
  /** je zwei Zeilen des LGS unabhängig (Standard: ja) */
  indep?: boolean;
}
const INT_PARAMS: [number, number][] = [[1, 1], [2, 1], [3, 1], [-1, 1], [-2, 1], [-3, 1]];
/** schneidendes Paar: Schnittpunkt zuerst; Richtungsvektoren nicht kollinear, ggT 1 (bei ganzen Parametern) */
export function cross(rng: Rng, o: CrossOpts = {}): Cross {
  return retry(() => {
    const range = o.range ?? 4;
    const S = randPt(rng, -range, range);
    const rr = pick(rng, o.rs ?? INT_PARAMS), ss = pick(rng, o.ss ?? INT_PARAMS);
    const du = rr[1], dv = ss[1];
    const u = randDir(rng, o.dMax ?? 3, { maxZeros: o.maxZeros ?? 1 });
    const v = randDir(rng, o.dMax ?? 3, { maxZeros: o.maxZeros ?? 1 });
    const uu = mulV(u, du) as V3, vv = mulV(v, dv) as V3;
    if (isZeroV(crossV(uu, vv))) return null;
    const c = crossPair(S, uu, vv, rr, ss);
    if (!c) return null;
    const zu = c.u.filter((x) => x === 0).length, zv = c.v.filter((x) => x === 0).length;
    if (o.minZeros !== undefined && zu + zv < o.minZeros) return null;
    if (o.directR && !(c.v.some((x, i) => x === 0 && c.u[i] !== 0))) return null;
    if (o.noOrigin && (isZeroV(c.p) || isZeroV(c.q))) return null;
    if (o.indep !== false) {
      const rw = [0, 1, 2].map((i) => ({ a: c.u[i], b: -c.v[i] }));
      for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) if (rw[i].a * rw[j].b - rw[j].a * rw[i].b === 0) return null;
    }
    const m = o.cap ?? 12;
    if ([c.p, c.q, c.u, c.v].some((w) => w.some((x) => Math.abs(x) > m))) return null;
    return c;
  });
}
/** windschief: eine Koordinate des Stützvektors von h um ±1 … ±3 verschoben (die beiden anderen Zeilen behalten r und s); k = verschobene Zeile */
export function skewFrom(rng: Rng, c: Cross, k?: number): (Pair & { k: number; delta: number }) | null {
  const kk = k ?? randInt(rng, 0, 2);
  const delta = pick(rng, [-3, -2, -1, 1, 2, 3]);
  const q = [...c.q] as V3;
  q[kk] = cl(q[kk] + delta);
  const out = { p: c.p, u: c.u, q, v: c.v, k: kk, delta };
  return kindOf(out) === "windschief" ? out : null;
}
/** parallele Geraden (verschieden) bzw. identisch, Richtung v = f·u (f ≠ 0, ±1 erlaubt) */
export function parallel(rng: Rng, same: boolean, o: { fs?: [number, number][]; dMax?: number; maxZeros?: number; range?: number; cap?: number; minZeros?: number } = {}): Pair & { f: number; t0?: number } {
  return retry(() => {
    const [fn, fd] = pick(rng, o.fs ?? [[2, 1], [3, 1], [-1, 1], [-2, 1], [1, 2], [-1, 2]]);
    const d = randDir(rng, o.dMax ?? 3, { maxZeros: o.maxZeros ?? 1 });
    const u = mulV(d, fd) as V3;
    const v = mulV(d, fn) as V3;
    if (o.minZeros !== undefined && u.filter((x) => x === 0).length < o.minZeros) return null;
    const p = randPt(rng, -(o.range ?? 4), o.range ?? 4);
    let q: V3, t0: number | undefined;
    if (same) {
      t0 = pick(rng, [-2, -1, 1, 2, 3]);
      q = lineAt(p, u, t0);
    } else {
      const e = randPt(rng, -3, 3);
      q = addV(p, e);
      if (isCollinear(e, u) || isZeroV(e)) return null;
    }
    const pair: Pair = { p, u, q, v };
    if (kindOf(pair) !== (same ? "identisch" : "parallel")) return null;
    const m = o.cap ?? 12;
    if ([p, q, u, v].some((w) => w.some((x) => Math.abs(x) > m))) return null;
    return { ...pair, f: cl(fn / fd), t0 };
  });
}

// ---------------------------------------------------------------------------
// Formelzeilen

/** Zahl mit Klammer um Negatives */
export const P = tp;
/** a + c·v (a = 0 entfällt, c = ±1 ohne Faktor, c = 0 nur a) */
export function affTex(a: number, c: number, v: string): string {
  const cv = c === 0 ? "" : Math.abs(c) === 1 ? v : `${tn(Math.abs(c))}${v}`;
  if (c === 0) return tn(a);
  if (a === 0) return `${c < 0 ? "-" : ""}${cv}`;
  return `${tn(a)}${c < 0 ? "-" : "+"}${cv}`;
}
/** a·r + b·s (Faktor ±1 ohne Zahl, 0 entfällt) */
export function lin2Tex(a: number, b: number, r = "r", s = "s"): string {
  const term = (c: number, v: string, first: boolean) => {
    if (c === 0) return "";
    const abs = Math.abs(c) === 1 ? v : `${tn(Math.abs(c))}${v}`;
    return `${c < 0 ? "-" : first ? "" : "+"}${abs}`;
  };
  const t1 = term(a, r, true), t2 = term(b, s, t1 === "");
  return t1 + t2 || "0";
}
/** Geradengleichung als Formelzeile */
export const lineTex = (name: string, p: readonly number[], u: readonly number[], par = "t", unitP = "", unitU = ""): string =>
  `${name}\\colon\\ \\vec{x}=${texVec(p)}${unitP}+${par}\\cdot ${texVec(u)}${unitU}`;
export const lineG = (name: string, p: readonly number[], u: readonly number[], par = "t"): Content => mt(lineTex(name, p, u, par));
/** beide Geraden eines Paares als zwei Formelzeilen */
export const pairG = (a: Pair, pars: [string, string] = ["r", "s"], names: [string, string] = ["g", "h"]): Content[] => [lineG(names[0], a.p, a.u, pars[0]), lineG(names[1], a.q, a.v, pars[1])];
/** Zeilenzeichen */
export const ROWN = ["I", "II", "III"];
export const ROWT = ["\\text{I}", "\\text{II}", "\\text{III}"];

/** Zeile i des LGS: u_i·r − v_i·s = q_i − p_i */
export interface Row { a: number; b: number; c: number }
export const lgsRows = (a: Pair): Row[] => [0, 1, 2].map((i) => ({ a: a.u[i], b: cl(-a.v[i]), c: cl(a.q[i] - a.p[i]) }));
/** LGS in Standardform als Formel (aligned); `only` = nur diese Zeilen; rhs überschreibt die rechte Seite (TeX) je Zeile */
export function lgsTex(rows: readonly Row[], o: { names?: [string, string]; only?: number[]; rhs?: Record<number, string> } = {}): string {
  const [r, s] = o.names ?? ["r", "s"];
  const idx = o.only ?? [0, 1, 2];
  return `\\begin{aligned}${idx.map((i) => `\\text{${ROWN[i]}}&\\quad ${lin2Tex(rows[i].a, rows[i].b, r, s)}=${o.rhs?.[i] ?? tn(rows[i].c)}`).join("\\\\")}\\end{aligned}`;
}
export const lgsG = (rows: readonly Row[], o: Parameters<typeof lgsTex>[1] = {}): Content => mt(lgsTex(rows, o));
/** Gleichsetzen p + r·u = q + s·v als Formel mit Spaltenvektoren */
export const equate = (a: Pair, names: [string, string] = ["r", "s"]): string => `${texVec(a.p)}+${names[0]}\\cdot ${texVec(a.u)}=${texVec(a.q)}+${names[1]}\\cdot ${texVec(a.v)}`;
/** Zeile i vor dem Auflösen: p_i + u_i·r = q_i + v_i·s */
export const rowEqTex = (a: Pair, i: number, names: [string, string] = ["r", "s"]): string => `${affTex(a.p[i], a.u[i], names[0])}=${affTex(a.q[i], a.v[i], names[1])}`;

// ---------------------------------------------------------------------------
// Lage-Auswahl

export const LAGE_TXT: Record<PairKind, string> = {
  schneidend: "schneiden sich in einem Punkt",
  windschief: "liegen windschief zueinander",
  parallel: "sind parallel und verschieden",
  identisch: "sind identisch, fallen zusammen",
};
export const LAGE_ORDER: PairKind[] = ["schneidend", "windschief", "parallel", "identisch"];
/** Rückmeldung zu einer falsch gewählten Lage (ohne die Lösung zu nennen): Meldung, Denkfehler, Stichwort und Regel */
export interface LageMsg { message: string; next: string; short: string; why: string; tag: string; rule: string }
export function lageMsg(chosen: PairKind, actual: PairKind): LageMsg {
  const noPar = "Die Richtungsvektoren sind nicht kollinear, die Geraden sind also weder parallel noch identisch.";
  const par = "Die Richtungsvektoren sind kollinear: Dann sind die Geraden parallel oder identisch, sie schneiden sich nicht in genau einem Punkt und sind nicht windschief.";
  const nonColl = actual === "schneidend" || actual === "windschief";
  if (nonColl && (chosen === "parallel" || chosen === "identisch")) return { message: noPar, next: "Prüfe zuerst, ob die Richtungsvektoren Vielfache voneinander sind.", short: "Richtungsvektoren sind nicht kollinear.", why: "Parallel oder identisch setzt Vielfache der Richtungsvektoren voraus: v = r · u. Hier gibt es kein solches r.", tag: "Richtungen nicht kollinear", rule: "Nur kollineare Richtungsvektoren führen zu parallel oder identisch." };
  if (!nonColl && (chosen === "schneidend" || chosen === "windschief")) return { message: par, next: "Entscheide mit der Punktprobe des Stützpunkts zwischen identisch und parallel.", short: "Richtungsvektoren sind kollinear.", why: "Sind die Richtungsvektoren Vielfache voneinander, können sich die Geraden nicht in genau einem Punkt schneiden und nicht windschief sein.", tag: "Richtungen kollinear", rule: "Kollineare Richtungsvektoren bedeuten gleiche oder entgegengesetzte Richtung." };
  if (actual === "schneidend") return { message: "Das Gleichungssystem für r und s hat eine Lösung: Die Geraden haben einen gemeinsamen Punkt.", next: "Setze r und s in die Zeile ein, die du zum Lösen nicht gebraucht hast.", short: "Alle drei Zeilen passen.", why: "Für die eingesetzten Werte von r und s stimmt auch die Prüfzeile: Es gibt einen gemeinsamen Punkt.", tag: "Gemeinsamer Punkt", rule: "Ein Lösungspaar (r, s) für alle drei Zeilen bedeutet genau einen Schnittpunkt." };
  if (actual === "windschief") return { message: "Beim Einsetzen von r und s in die letzte Zeile ergibt sich ein Widerspruch: Es gibt keinen gemeinsamen Punkt.", next: "Setze r und s in die Zeile ein, die du zum Lösen nicht gebraucht hast.", short: "Eine Zeile passt nicht.", why: "Die Prüfzeile ergibt mit denselben Werten von r und s verschiedene Seiten: Es gibt keinen gemeinsamen Punkt.", tag: "Widerspruch in der Prüfzeile", rule: "Nicht kollineare Richtungen und keine Lösung des Gleichungssystems ergeben windschiefe Geraden." };
  if (actual === "parallel") return { message: "Der Stützpunkt von h liegt nicht auf g: Die Geraden haben keinen gemeinsamen Punkt.", next: "Mach die Punktprobe mit dem Stützpunkt in allen drei Zeilen.", short: "Stützpunkt liegt nicht auf g.", why: "Setzt man den Stützpunkt von h in g ein, widerspricht mindestens eine Zeile: Der Punkt liegt nicht auf g.", tag: "Punktprobe scheitert", rule: "Kollineare Richtungen und Stützpunkt nicht auf g bedeuten echt parallel." };
  return { message: "Der Stützpunkt von h liegt auf g: Die Geraden haben alle Punkte gemeinsam.", next: "Mach die Punktprobe mit dem Stützpunkt in allen drei Zeilen.", short: "Stützpunkt liegt auf g.", why: "Der Stützpunkt von h erfüllt die Gleichung von g: Die Geraden stimmen in allen Punkten überein.", tag: "Punktprobe geht auf", rule: "Kollineare Richtungen und Stützpunkt auf g bedeuten identisch." };
}
/** Ergebnis als Formelzeile: g = h, g ∥ h (verschieden), „g und h schneiden sich“, „… sind windschief“ */
export const lageFormula = (a: string, b: string, kind: PairKind): string =>
  kind === "identisch" ? `${a}=${b}` : kind === "parallel" ? `${a}\\parallel ${b},\\ ${a}\\neq ${b}` : kind === "schneidend" ? `${a}\\text{ und }${b}\\text{ schneiden sich}` : `${a}\\text{ und }${b}\\text{ sind windschief}`;
/** Auswahl der Lage mit Rückmeldung je falscher Option; fixed = feste Reihenfolge wie kinds (Standard LAGE_ORDER), sonst gemischt */
export function lageChoice(rng: Rng, actual: PairKind, o: { kinds?: PairKind[]; row?: number; fixed?: boolean; obj?: boolean; fig?: boolean; names?: [string, string] } = {}): Extract<Content, { t: "choice" }> {
  const kinds = o.kinds ?? LAGE_ORDER;
  const swFig = (t: string) => t.replace("Das Gleichungssystem für r und s hat eine Lösung: Die Geraden haben einen gemeinsamen Punkt.", "Die Geraden haben einen gemeinsamen Punkt.").replace("Beim Einsetzen von r und s in die letzte Zeile ergibt sich ein Widerspruch: Es gibt keinen gemeinsamen Punkt.", "Die Geraden haben keinen gemeinsamen Punkt: Sie laufen aneinander vorbei.").replace(/Der Stützpunkt von h liegt nicht auf g/g, "Ein Punkt der einen Geraden liegt nicht auf der anderen").replace(/Der Stützpunkt von h liegt auf g/g, "Ein Punkt der einen Geraden liegt auf der anderen").replace("Setze r und s in die Zeile ein, die du zum Lösen nicht gebraucht hast.", "Prüfe, ob sich die Geraden irgendwo treffen.").replace("Mach die Punktprobe mit dem Stützpunkt in allen drei Zeilen.", "Prüfe, ob ein Punkt der einen Geraden auch auf der anderen liegt.").replace("Entscheide mit der Punktprobe des Stützpunkts zwischen identisch und parallel.", "Prüfe, ob ein Punkt der einen Geraden auf der anderen liegt: dann sind sie identisch, sonst parallel und verschieden.").replace(/Stützpunkt liegt (nicht )?auf g/g, "Gemeinsame Punkte: $1vorhanden").replace("Alle drei Zeilen passen.", "Gemeinsamer Punkt.").replace("Eine Zeile passt nicht.", "Kein gemeinsamer Punkt.");
  const swN = (t: string) => (o.names ? t.replace(/Stützpunkt von h/g, `Stützpunkt von ${o.names[1]}`).replace(/ auf g\b/g, ` auf ${o.names[0]}`).replace(/Stützpunkt liegt (nicht )?auf g/g, `Stützpunkt liegt $1auf ${o.names[0]}`) : t);
  const sw = (t: string) => swN(o.fig ? swFig(t) : o.obj ? t.replace(/Der Stützpunkt von h liegt nicht auf g/g, "Der Startpunkt des zweiten Objekts liegt nicht auf der Bahn des ersten").replace(/Der Stützpunkt von h liegt auf g/g, "Der Startpunkt des zweiten Objekts liegt auf der Bahn des ersten").replace(/Stützpunkt liegt (nicht )?auf g/g, "Startpunkt liegt $1auf der Bahn").replace(/Die Geraden/g, "Die Bahnen").replace(/die Geraden/g, "die Bahnen").replace(/Stützpunkts/g, "Startpunkts").replace(/Stützpunkt/g, "Startpunkt") : t);
  const wrongOf = (k: PairKind) => { const m = lageMsg(k, actual); return { text: LAGE_TXT[k], message: sw(m.message), next: sw(m.next), short: sw(m.short), why: sw(m.why), tag: m.tag, rule: m.rule }; };
  if (o.fixed) {
    const options = kinds.map((k) => LAGE_TXT[k]);
    const right = kinds.indexOf(actual);
    return { t: "choice", options, answer: [right], mistakes: kinds.map((k, i) => (k === actual ? null : { option: i, ...((({ text: _t, ...rest }) => rest)(wrongOf(k))), row: o.row ?? 0 })).filter((m): m is NonNullable<typeof m> => !!m) };
  }
  const options = shuffle(rng, [LAGE_TXT[actual], ...kinds.filter((k) => k !== actual).map((k) => LAGE_TXT[k])]);
  const right = options.indexOf(LAGE_TXT[actual]);
  const mistakes = kinds.filter((k) => k !== actual).map(wrongOf).map((m) => ({ option: options.indexOf(m.text), message: m.message, why: m.why, next: m.next, short: m.short, tag: m.tag, rule: m.rule, row: o.row ?? 0 }));
  return { t: "choice", options, answer: [right], mistakes };
}

/** Ja/Nein in fester Reihenfolge (für showIf: Index 0 = Ja, 1 = Nein) */
export function yesNo(yes: boolean, m: { messageYes?: string; messageNo?: string; next?: string; row?: number; short?: string; why?: string; tag?: string; rule?: string }): Extract<Content, { t: "choice" }> {
  const options = ["Ja", "Nein"];
  const right = yes ? 0 : 1;
  const msg = yes ? m.messageNo : m.messageYes;
  return { t: "choice", options, answer: [right], ...(msg ? { mistakes: [{ option: 1 - right, message: msg, ...(m.why ? { why: m.why } : {}), ...(m.tag ? { tag: m.tag } : {}), ...(m.rule ? { rule: m.rule } : {}), ...(m.next ? { next: m.next } : {}), row: m.row ?? 0, ...(m.short ? { short: m.short } : {}) }] } : {}) };
}
/** zwei Optionen in fester Reihenfolge */
export function twoFixed(options: [string, string], right: 0 | 1, message: string, o: { next?: string; row?: number; short?: string; why?: string; tag?: string; rule?: string } = {}): Extract<Content, { t: "choice" }> {
  return { t: "choice", options, answer: [right], mistakes: [{ option: 1 - right, message, ...(o.why ? { why: o.why } : {}), ...(o.tag ? { tag: o.tag } : {}), ...(o.rule ? { rule: o.rule } : {}), ...(o.next ? { next: o.next } : {}), row: o.row ?? 0, ...(o.short ? { short: o.short } : {}) }] };
}

/** Zahlfeld-Fehler kurz: Wert, Meldung, nächster Handgriff; optional `why` (Denkfehler), `tag`, `rule` und `short` (korrigierte Zeile) */
export const mis = (value: number, message: string, next = "Rechne Schritt für Schritt nach.", row = 0, code?: string, o: { why?: string; tag?: string; rule?: string; short?: string } = {}) =>
  mk(cl(value), message, o.why, code, { next, row, ...(o.tag ? { tag: o.tag } : {}), ...(o.rule ? { rule: o.rule } : {}), ...(o.short ? { short: o.short } : {}) });
/** Fehlerliste ohne den richtigen Wert und ohne Doppelte */
export function misList<T extends { value: number }>(right: number, list: T[]): T[] {
  const seen = new Set<number>();
  return list.filter((m) => {
    // keine nicht abbrechenden Dezimalzahlen (Kehrwert von 3 u. a.) als Fehlerkarte
    if (Math.abs(m.value * 100 - Math.round(m.value * 100)) > 1e-6) return false;
    if (Math.abs(m.value - right) < 1e-9 || seen.has(cl(m.value))) return false;
    seen.add(cl(m.value));
    return true;
  });
}

export { addV, blk, byLevel, choiceOf, cl, crossV, fm, isZeroV, mt, mulV, mx, pick, pm, randDir, randInt, randPt, retry, shuffle, subV, tn, tp, texVec, isCollinear, factorOf, dotV, n2V };

// ---------------------------------------------------------------------------
// Faktoren und Brüche

/** Faktor r als TeX: ganze Zahl oder \frac (Vorzeichen vorn) */
export function rTex(r: number): string {
  const f = fracParts(r);
  return f ? `${r < 0 ? "-" : ""}\\frac{${f[0]}}{${f[1]}}` : tn(r);
}
/** Faktor mit Klammer, wenn negativ */
export const rP = (r: number): string => (r < 0 ? `\\left(${rTex(r)}\\right)` : rTex(r));
/** [Zähler, Nenner] von r (Nenner > 0, gekürzt) */
export const rFrac = (r: number): [number, number] => { const f = fracParts(r); return f ? [r < 0 ? -f[0] : f[0], f[1]] : [r, 1]; };
/** Bruchgruppe \frac{☐}{☐} mit Wert r in den Formel-Baukasten setzen */
export function fracSlot(f: Mx, r: number): Mx {
  const [n, d] = rFrac(r);
  const i = f.slots.length;
  f.slots.push(N(n, [], { width: 2 }), N(d, [], { width: 2 }));
  f.tex += `\\frac{\\slot{${i}}}{\\slot{${i + 1}}}`;
  f.groups.push({ kind: "frac", num: i, den: i + 1, value: [n, d] });
  return f;
}
/** Faktor als Feld: mit frac = true immer Bruchgruppe (auch bei ganzen Werten – das Feld verrät nicht, ob r ein Bruch ist), sonst Zahlfeld mit Fehlern */
export function rField(f: Mx, r: number, frac = false, mistakes: ReturnType<typeof pm>[] = []): Mx {
  if (frac) return fracSlot(f, r);
  return f.num(r, misList(r, mistakes));
}
/** x · r exakt (r als Bruch gelesen: 1/3 statt 0,333333333) */
export const mulR = (x: number, r: number): number => { const [n, d] = rFrac(r); return cl((x * n) / d); };
export const mulVR = (a: readonly number[], r: number): V3 => a.map((x) => mulR(x, r)) as V3;
/** Faktor im Fließtext: ganze Zahl oder Bruch „−1/2“ */
export const rTxt = (r: number): string => { const [n, d] = rFrac(r); return d === 1 ? fm(n) : `${n < 0 ? "−" : ""}${Math.abs(n)}/${d}`; };

/** Spaltenvektor mit Zahlen und Buchstaben (z. B. a) als TeX */
export const vecSym = (items: readonly (number | string)[]): string => `\\begin{pmatrix}${items.map((x) => (typeof x === "number" ? tn(x) : x)).join("\\\\")}\\end{pmatrix}`;
/** Paar um d verschieben (alle Stützvektoren) */
export const shiftPair = <T extends Pair>(a: T, d: readonly number[]): T => ({ ...a, p: addV(a.p, d), q: addV(a.q, d), ...("S" in a ? { S: addV((a as unknown as Cross).S, d) } : {}) });

// ---------------------------------------------------------------------------
// Lösungsweg-Zeilen: lange Ketten an „⇒“ (und bei Bedarf an „,\quad“) in Zeilen teilen (Breite bei 375 px)

/** natürliche Breite grob schätzen: TeX-Befehle zählen wenig, Spaltenvektoren (pmatrix) etwa 2 Zeichen breit */
const approxWidth = (tex: string): number => tex.replace(/\\(left|right)/g, "").replace(/\\begin\{pmatrix\}[^]*?\\end\{pmatrix\}/g, "MMMMMMMM").length;
export function splitArrows(tex: string, limit = 44): string {
  if (tex.includes("\\begin{aligned}")) return tex;
  if (approxWidth(tex) <= limit) return tex;
  const parts = tex.split(/\\Rightarrow\\ /);
  if (parts.length < 2) {
    const q = tex.split(/,\\quad /);
    return q.length < 2 ? tex : `\\begin{aligned}${q.map((x, i) => `&${i ? "" : ""}${x}`).join(",\\\\")}\\end{aligned}`;
  }
  return `\\begin{aligned}${parts.map((x, i) => `&${i ? "\\Rightarrow\\ " : ""}${x.replace(/\\ $/, "")}`).join("\\\\")}\\end{aligned}`;
}
/** Lösungsweg-Zeile (Formel-Baustein); lange Zeilen werden umgebrochen */
export const W = (title: string, t: string, math?: string, calc?: string[]) => W0(title, t, math ? splitArrows(math) : math, calc);

// ---------------------------------------------------------------------------
// Gleichartige, voneinander unabhängige Schritte zu EINEM Schritt zusammenlegen (AUFGABEN-REGELN §2.2)

/** Spaltenindizes einer Formel verschieben (nur Gruppen vom Typ vec/frac); null, wenn nicht möglich */
function shiftMath(m: MathContent, off: number): MathContent | null {
  const groups = (m.groups ?? []).map((g) => {
    if (g.kind === "vec") return { ...g, v: g.v.map((i) => i + off) };
    if (g.kind === "frac") return { ...g, num: g.num + off, den: g.den + off };
    return null;
  });
  if (groups.some((g) => g === null)) return null;
  return { ...m, tex: m.tex.replace(/\\slot\{(\d+)\}/g, (_, i) => `\\slot{${Number(i) + off}}`), ...(m.groups ? { groups: groups as NonNullable<MathContent["groups"]> } : {}) };
}
/** `row` (Zeile im Lösungsweg) in allen Fehlern eines Inhalts verschieben */
function shiftRows<T>(x: T, map: (row: number) => number, inMis = false): T {
  if (x === null || typeof x !== "object") return x;
  if (Array.isArray(x)) return x.map((e) => shiftRows(e, map, inMis)) as unknown as T;
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(x as Record<string, unknown>)) {
    if (inMis && k === "row" && typeof v === "number") o[k] = map(v);
    else o[k] = shiftRows(v, map, k === "mistakes");
  }
  return o as T;
}
/**
 * Mehrere voneinander unabhängige Schritte gleicher Tätigkeit zu einem Schritt: Eingaben aller Teile (untereinander oder – mit
 * `inline` und je einer Formel pro Teil – nebeneinander in EINER umbrechenden Formelzeile), Lösungswege nacheinander.
 */
export function mergeSteps(instruction: string, parts: Step[], o: { hint?: string; explanation?: string; inline?: boolean; sep?: string; worked?: Step["worked"]; rowMap?: (part: number, row: number) => number } = {}): Step {
  const worked: NonNullable<Step["worked"]> = [];
  const content: Content[][] = [];
  parts.forEach((p, i) => { const off = worked.length; content.push(shiftRows(p.content, (r) => (o.rowMap ? o.rowMap(i, r) : r + off))); worked.push(...(p.worked ?? [])); });
  let merged: Content[] = content.flat();
  if (o.inline && content.every((c) => c.length === 1 && c[0].t === "math")) {
    let tex = "", off = 0, ok = true;
    const slots: NonNullable<MathContent["slots"]> = [], groups: NonNullable<MathContent["groups"]> = [];
    content.forEach((c, i) => {
      const m = shiftMath(c[0] as MathContent, off);
      if (!m) { ok = false; return; }
      tex += (i ? (o.sep ?? "\\qquad ") : "") + m.tex;
      slots.push(...(m.slots ?? [])); groups.push(...(m.groups ?? []));
      off += (c[0] as MathContent).slots?.length ?? 0;
    });
    if (ok) merged = [{ t: "math", tex, ...(slots.length ? { slots } : {}), ...(groups.length ? { groups } : {}) }];
  }
  const hs = parts.flatMap((p) => p.hintShow ?? []);
  return {
    instruction, content: merged, hint: o.hint ?? parts.map((p) => p.hint).join(" "), explanation: o.explanation ?? parts.map((p) => p.explanation).join(", "),
    ...((o.worked ?? worked).length ? { worked: o.worked ?? worked } : {}), ...(hs.length ? { hintShow: hs } : {}),
  };
}
