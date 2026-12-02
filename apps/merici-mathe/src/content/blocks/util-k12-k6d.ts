// Jahrgang 12/13 · Kapitel 6 (Datei k12-k6d): gemeinsame Helfer für util-k12-k6d-*.ts (Aussagen/Fehlersuche Lage, Projektion, Matrizen im Raum).
// Baut auf util-k12-k6.ts auf (nur importieren). Siehe scratchpad q/DESIGN-KAP6.md.
//
// Konvention Schrägbild: Strahlrichtung v = (−1 | a | b); P(p₁ | p₂ | p₃) hat das Bild P′(a·p₁ + p₂ | b·p₁ + p₃) in der x₂x₃-Ebene.

import type { Content, Coord3Content, Mistake, MathContent, NumberGap, Pt, Rng } from "../types";
import { N, pm, cl, fm, tn, tp, shuffle, pick, coin, randInt, retry, mx, mt, texVec, texMat, type Mat, type V3, type Wrong } from "./util-k12-k6";

/** „+ x“ bzw. „− |x|“ als TeX (kein „+ −“) */
export const plus = (x: number): string => (x < 0 ? `-${tn(-x)}` : `+${tn(x)}`);
/** Matrix als Text: (1 0 0; 0 0 −1; 0 1 0) */
export const matTxt = (M: readonly (readonly number[])[]): string => `(${M.map((r) => r.map((x) => fm(x)).join(" ")).join("; ")})`;
export const SUBS = ["₁", "₂", "₃"];

/** Fehlerkarte zu einem Zahlfeld: [Wert, Rückmeldung, nächster Handgriff?, Warum?, Stichwort?, Regel?, korrigierte Zeile?] */
export type NFWrong = readonly [number, string, string?, string?, string?, string?, string?];
/** Zahlfeld mit Fehlerwerten (Fehlwert gleich Lösung oder doppelt entfällt) */
export function nf(answer: number, wrongs: readonly NFWrong[] = [], extra0: Partial<NumberGap> & { row?: number } = {}): NumberGap {
  const { row = 0, ...extra } = extra0;
  const seen = new Set<number>();
  const ms: Mistake[] = [];
  const rounded = extra.round !== undefined ? Number(answer.toFixed(extra.round)) : answer;
  for (const [v, m, nx, why, tag, rule, sh] of wrongs) {
    const val = cl(v);
    if (Math.abs(val - answer) < 1e-9 || Math.abs(val - rounded) < 1e-9 || seen.has(val)) continue;
    seen.add(val);
    const w = pm(val, m, why, nx ?? "Rechne Schritt für Schritt nach.", row, sh ?? `Richtig: ${fm(answer)}.`);
    if (tag) w.tag = tag;
    if (rule) w.rule = rule;
    ms.push(w);
  }
  return N(answer, ms, { width: 3, ...extra });
}
/** Fehlerkarte einer Auswahl: Meldung oder vollständige Angaben */
export type ChoiceMsg = string | { message: string; why?: string; tag?: string; rule?: string; next?: string; short?: string; row?: number };
/** Ja/Nein in fester Reihenfolge (ja = 0, nein = 1; showIf-fähig) */
export function ynFixed(yes: boolean, wrongMsg: string, next = "Prüfe noch einmal Schritt für Schritt.", row = 0, extra: { why?: string; tag?: string; rule?: string; short?: string } = {}): Content {
  return { t: "choice", options: ["ja", "nein"], answer: [yes ? 0 : 1], mistakes: [{ option: yes ? 1 : 0, message: wrongMsg, why: extra.why, tag: extra.tag, rule: extra.rule, next, row, short: extra.short ?? `Richtig: ${yes ? "ja" : "nein"}.` }] };
}
/** Auswahl in fester Reihenfolge; msgs je falscher Option */
export function fixedChoice(options: readonly string[], right: number, msgs: Record<number, ChoiceMsg> = {}, next = "Prüfe noch einmal Schritt für Schritt.", row = 0): Content {
  const mistakes = Object.entries(msgs).filter(([k]) => Number(k) !== right).map(([k, m]) => {
    const d = typeof m === "string" ? { message: m } : m;
    return { option: Number(k), message: d.message, why: d.why, tag: d.tag, rule: d.rule, next: d.next ?? next, row: d.row ?? row, short: d.short ?? options[right] };
  });
  return { t: "choice", options: [...options], answer: [right], ...(mistakes.length ? { mistakes } : {}) };
}
/** Auswahl gemischt (Position der richtigen Option wechselt mit dem Seed) */
export function mixChoice(rng: Rng, right: { text: string; message?: string }, wrongs: readonly { text: string; message?: string; next?: string; why?: string; tag?: string; rule?: string; short?: string; row?: number }[], row = 0): Content {
  type Opt = { text: string; message?: string; next?: string; why?: string; tag?: string; rule?: string; short?: string; row?: number; r?: boolean };
  const all = shuffle(rng, [{ ...right, r: true } as Opt, ...wrongs.map((w) => ({ ...w, r: false } as Opt))]);
  const answer = all.findIndex((o) => o.r);
  const mistakes = all.map((o, i) => (!o.r && o.message ? { option: i, message: o.message, why: o.why, tag: o.tag, rule: o.rule, next: o.next ?? "Prüfe noch einmal Schritt für Schritt.", row: o.row ?? row, short: o.short ?? right.text } : null)).filter((m): m is NonNullable<typeof m> => !!m);
  return { t: "choice", options: all.map((o) => o.text), answer: [answer], ...(mistakes.length ? { mistakes } : {}) };
}
/** Formel in Option/Text */
export const D$ = (tex: string): string => `$${tex}$`;
export const vOpt = (v: readonly number[]): string => D$(texVec(v));
/** Spalte im Fließtext */
export const vT = (v: readonly number[]): string => `(${v.map(fm).join(" | ")})ᵀ`;
/** Punkt im Fließtext, optional mit Einheit */
export const pT = (name: string, p: readonly number[], unit?: string): string => `${name}(${p.map((x) => fm(x) + (unit ? " " + unit : "")).join(" | ")})`;
/** ganzzahlig oder halbzahlig? */
export const halfInt = (x: number): boolean => Math.abs(x * 2 - Math.round(x * 2)) < 1e-9;
export const isWhole = (x: number): boolean => Math.abs(x - Math.round(x)) < 1e-9;
/** Vorzeichenfreie Summe als TeX-Kette: 2·3 + 1·1 + 0·2 (Vorzeichen in Klammern) */
export const sumTex = (terms: readonly string[]): string => terms.join("+");
/** Zahl a mit Vorzeichen als „+ 3“ bzw. „− 3“ für Text */
export const signTxt = (x: number): string => (x < 0 ? `− ${fm(-x)}` : `+ ${fm(x)}`);
/** Zahl im Klartext, negativ in Klammern: „(−2)“ statt „-2“ */
export const kl = (x: number): string => (x < 0 ? `(${fm(x)})` : fm(x));
/** Produkt im Klartext mit geklammerten negativen Faktoren: „3 · (−1)“ */
export const prodTxt = (x: number, y: number): string => `${kl(x)} · ${kl(y)}`;
/** Quadrat im Klartext: „(−4)²“ bzw. „3²“ (nie „-4²“) */
export const sqTxt = (x: number): string => `${kl(x)}²`;
/** a·x₁ + x₂ im Fließtext für die erste Bildkoordinate */

/** Beschriftete Matrix-Eingabe (n×m) mit Zahlfeldern (feste Lösung); Zahl Nullen verraten nichts: jedes Feld gleich breit */
export function matInput(M: Mat, o: { lead?: string; trail?: string; width?: number; wrongs?: readonly (readonly [number, number, number, string, string?, string?, string?])[] } = {}): MathContent {
  const f = mx().t(o.lead ?? "").t("\\begin{pmatrix}");
  M.forEach((row, i) => {
    row.forEach((x, j) => {
      const ms: Mistake[] = (o.wrongs ?? []).filter((w) => w[0] === i && w[1] === j && Math.abs(w[2] - x) > 1e-9).map((w) => {
        const m = pm(cl(w[2]), w[3], w[4] ?? w[3], "Prüfe diese Stelle der Matrix.", 0, `Richtig: ${fm(x)}.`);
        if (w[5]) m.tag = w[5];
        if (w[6]) m.rule = w[6];
        return m;
      });
      f.num(x, ms, { width: o.width ?? 3 });
      if (j < row.length - 1) f.t("&");
    });
    if (i < M.length - 1) f.t("\\\\");
  });
  f.t("\\end{pmatrix}").t(o.trail ?? "");
  return f.done("left");
}
/** Matrix mal Vektor als Anzeige (ohne Lücken): `M·p` */
export const texMatVec = (M: Mat, p: readonly number[], unit?: string): string => `${texMat(M)}\\cdot ${texVec(p, { unit })}`;

// ---------------------------------------------------------------------------
// Schrägbild: Matrix, Bildpunkte, Fenster

export type Pair = [number, number];
/** Schrägbild-Matrix (a 1 0; b 0 1) */
export const mProj = (a: number, b: number): Mat => [[a, 1, 0], [b, 0, 1]];
export const bild = (a: number, b: number, P: readonly number[]): Pair => [cl(a * P[0] + P[1]), cl(b * P[0] + P[2])];
/** a oder b: ganze Zahl −2 … 2 oder Halbe ±0,5 / ±1,5 (nur wenn half) */
export function randCoef(rng: Rng, o: { half?: boolean; zero?: boolean } = {}): number {
  const pool = [-1, -1, 1, ...(o.zero ? [0] : []), ...(o.half ? [-1.5, -0.5, -0.5, 0.5, 1.5] : [])];
  return pick(rng, pool);
}
/** Fenster für ein 2D-Bild: enthält alle Punkte mit Rand; Schritt 1; null, wenn zu groß */
export function win2(pts: readonly Pair[], o: { max?: number } = {}): { xMin: number; xMax: number; yMin: number; yMax: number } | null {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const xMin = Math.min(...xs, 0) - 1, xMax = Math.max(...xs, 0) + 1, yMin = Math.min(...ys, 0) - 1, yMax = Math.max(...ys, 0) + 1;
  const w = { xMin: Math.floor(xMin), xMax: Math.ceil(xMax), yMin: Math.floor(yMin), yMax: Math.ceil(yMax) };
  const lim = o.max ?? 14;
  return w.xMax - w.xMin > lim || w.yMax - w.yMin > lim ? null : w;
}
export type Win2 = NonNullable<ReturnType<typeof win2>>;
/** 2D-Koordinatensystem für Bildpunkte (Achsen x₂′ und x₃′); Beschriftung jeder Einheit */
export function coordBild(w: Win2, extra: { points?: { at: Pt; label: string }[]; lines?: { points: Pt[]; label?: string; color?: "accent" | "coral" | "muted"; dashed?: boolean }[]; place?: Extract<Content, { t: "coord" }>["place"] }): Content {
  return { t: "coord", xMin: w.xMin, xMax: w.xMax, yMin: w.yMin, yMax: w.yMax, xStep: 1, yStep: 1, xLabelEvery: w.xMax - w.xMin > 10 ? 2 : 1, yLabelEvery: w.yMax - w.yMin > 10 ? 2 : 1, xLabel: "x₂′", yLabel: "x₃′", ...extra };
}

// ---------------------------------------------------------------------------
// Körper (Eckpunkte und Kanten) für Schrägbilder

export interface Body { name: string; art: string; names: string[]; pts: V3[]; edges: [number, number][]; words: string }
const L = (s: string): string[] => s.split("");
/** Quader der Kantenlängen l, w, h (Ecken A–H: unten A B C D, oben E F G H) */
export function quader(l: number, w: number, h: number): Body {
  const pts: V3[] = [[0, 0, 0], [l, 0, 0], [l, w, 0], [0, w, 0], [0, 0, h], [l, 0, h], [l, w, h], [0, w, h]];
  const edges: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  return { name: "Quader", art: "Ein", names: L("ABCDEFGH"), pts, edges, words: `Quader mit den Kantenlängen ${l}, ${w} und ${h}` };
}
/** Pyramide mit quadratischer Grundfläche der Seite s und Höhe h (Spitze über der Mitte; s gerade) */
export function pyramide(s: number, h: number): Body {
  const pts: V3[] = [[0, 0, 0], [s, 0, 0], [s, s, 0], [0, s, 0], [s / 2, s / 2, h]];
  const edges: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 4], [2, 4], [3, 4]];
  return { name: "Pyramide", art: "Eine", names: L("ABCDS"), pts, edges, words: `Pyramide mit quadratischer Grundfläche (Seite ${s}) und Höhe ${h}` };
}
/** Dreiseitiges Prisma: Grundfläche A B C im x₂-Bereich, Länge l in x₁-Richtung */
export function prisma(l: number, w: number, h: number): Body {
  const pts: V3[] = [[0, 0, 0], [0, w, 0], [0, w / 2, h], [l, 0, 0], [l, w, 0], [l, w / 2, h]];
  const edges: [number, number][] = [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [0, 3], [1, 4], [2, 5]];
  return { name: "Prisma", art: "Ein", names: L("ABCDEF"), pts, edges, words: `dreiseitiges Prisma der Länge ${l}` };
}
/** Bildpunkte eines Körpers */
export const bodyBild = (b: Body, a: number, c: number): Pair[] => b.pts.map((p) => bild(a, c, p));
/** Kanten, deren beide Endpunkte bekannt sind (known = Indizes), als coord-Linien */
export function bodyLines(b: Body, img: readonly Pair[], known: ReadonlySet<number>, color: "accent" | "muted" = "accent") {
  return b.edges.filter(([i, j]) => known.has(i) && known.has(j)).map(([i, j]) => ({ points: [[img[i][0], img[i][1]], [img[j][0], img[j][1]]] as Pt[], color }));
}
/** Punkt im Fließtext: „B(4 | 0 | 0)“ */
export const bodyPts = (b: Body, idx: readonly number[]): string => idx.map((i) => pT(b.names[i], b.pts[i])).join(", ");

/** Fehlvektoren zum Bildpunkt A′ = (a·p₁ + p₂ | b·p₁ + p₃): Faktor vergessen, Zeilen vertauscht, Vorzeichen */
export function bildWrongs(a: number, c: number, P: readonly number[], right: Pair): Wrong[] {
  const out: Wrong[] = [];
  const noA: Pair = [cl(a + P[1]), cl(c + P[2])];
  if (P[0] !== 1) out.push({ v: noA, message: "Der Faktor a gehört zu p₁: a · p₁ + p₂ (und b · p₁ + p₃). Du hast p₁ nicht mit a und b multipliziert.", next: "Multipliziere p₁ erst mit a bzw. b, dann addiere.", why: "In der ersten Matrixzeile steht der Faktor a vor p₁; jedes Produkt der Zeile mit dem Vektor wird addiert.", tag: "p₁ nicht multipliziert", short: "x₂′ = a · p₁ + p₂, x₃′ = b · p₁ + p₃." });
  out.push({ v: [right[1], right[0]], message: "Die Zeilen sind vertauscht: Die erste Zeile der Matrix liefert die erste Koordinate des Bildes, die zweite Zeile die zweite.", next: "Rechne Zeile für Zeile: Zeile mal Spalte.", why: "Die Zeilenreihenfolge der Matrix legt fest, welche Bildkoordinate zuerst kommt.", tag: "Zeilen vertauscht", short: "Erste Zeile gibt x₂′, zweite Zeile x₃′." });
  out.push({ v: [cl(a * P[0] - P[1]), cl(c * P[0] - P[2])], message: "Prüfe die Vorzeichen: Die Zahlen 1 in der Matrix gehören zu p₂ und p₃, sie werden addiert.", next: "Rechne Zeile für Zeile: Zeile mal Spalte.", why: "In den Matrixzeilen stehen (a | 1 | 0) und (b | 0 | 1): p₂ und p₃ werden addiert, nicht subtrahiert.", tag: "Vorzeichen", short: "p₂ und p₃ werden addiert." });
  return out;
}
/** Lösungsweg-Zeile Matrix mal Ortsvektor: M·p = Zeilen mit Zahlen = Ergebnis */
export function matVecLine(a: number, c: number, P: readonly number[], name = "A'"): string {
  const rows = [[a, 1, 0], [c, 0, 1]];
  const prods = rows.map((r) => r.map((x, i) => (x === 0 ? null : `${tp(x)}\\cdot ${tp(P[i])}`)).filter((x): x is string => x !== null).join("+"));
  const res = bild(a, c, P);
  return `\\begin{aligned}\\vec{${name[0].toLowerCase()}}\\,'&=\\begin{pmatrix}${tn(a)}&1&0\\\\${tn(c)}&0&1\\end{pmatrix}\\cdot ${texVec(P)}\\\\&=\\begin{pmatrix}${prods[0]}\\\\${prods[1]}\\end{pmatrix}=\\begin{pmatrix}${tn(res[0])}\\\\${tn(res[1])}\\end{pmatrix}\\end{aligned}`;
}

export { N, pm, cl, fm, tn, tp, shuffle, pick, coin, randInt, retry, mx, mt, texVec, texMat };
export type { Mat, V3, Wrong, Content, Coord3Content, Pt, Rng };
