// Fehlersuche, Schritt 2 „Fehlerzeile korrigieren“ (Jahrgang 12/13): Das Kind hat in Schritt 1 die Fehlerzeile gefunden und korrigiert in
// Schritt 2 genau diese Zeile – in derselben Gestalt wie Leas Zeile, mit Zahlenfeldern. Die übrigen Zeilen stehen unverändert da.
//
// Eine Rechnung wird als Zeilen aus Bausteinen beschrieben (Seg = TeX-Text oder Zahlenfeld G(…)):
//   ok  – die richtige Rechnung (Felder = richtige Werte),
//   lea – Leas fehlerhafte Rechnung in derselben Zeilenform (Felder = ihre Werte). Haben beide Fassungen in einer Zeile gleich viele
//         oder weniger Felder (der Reihe nach), gilt Leas Wert als gezielte Fehlermeldung am passenden Feld.
// Rendern: Nummern in Koralle (\lbl), „=“ untereinander (numberedRows-Layout aus math.ts).

import type { Content, MathSlot, Mistake } from "../types";
import { Mx, N, W, mt, pm, step, tn, tp, fm } from "./util-k12-k5";

/** Zahlenfeld in einer Rechenzeile */
export interface RG {
  g: true;
  a: number;
  /** angezeigter Wert in Zeilen, die als gegeben stehen (Standard a) – z. B. der gerundete Winkel */
  show?: number;
  /** im Feld stehen Klammern um die Zahl: (☐) – für Basen von Potenzen */
  par?: boolean;
  w?: number;
  round?: number;
  /** feste Einheit hinter dem Feld (TeX-Text, z. B. "m"; "°" = Grad) */
  unit?: string;
  /** Wert stammt aus einer früheren, richtigen Zeile: in der Fehlerzeile selbst als Text stehen lassen */
  old?: boolean;
  /** Feld nur in der Fehlerzeile selbst (z. B. die Hochzahl); in späteren Zeilen steht der Wert als Text */
  own?: boolean;
  /** weitere typische Fehlwerte mit Meldung */
  wrong?: { v: number; msg: string; next?: string }[];
}
/** fertiges Feld (z. B. Termfeld T(...)) mit seiner Anzeige, wenn die Zeile als gegeben steht */
export interface RS { s: true; slot: MathSlot; plain: string; /** Leas Gegenstück (für gezielte Meldungen am Zahlenfeld) */ a?: number; old?: boolean }
export type Seg = string | RG | RS;
/** Zeile „lhs = rhs“; cont = Folgezeilen derselben Nummer (ohne „=“, unter dem Gleichheitszeichen) */
export interface RRow { lhs: Seg[]; rhs: Seg[]; cont?: Seg[][]; /** Beziehungszeichen statt „=“ (TeX, z. B. "\\approx") */ rel?: string }
/** Zeile mit anderem Beziehungszeichen: rel(R("", […]), "\\approx") */
export const rel = (row: RRow, r: string): RRow => ({ ...row, rel: r });

export const G = (a: number, o: Partial<Omit<RG, "g" | "a">> = {}): RG => ({ g: true, a, ...o });
export const R = (lhs: Seg[] | string, rhs: Seg[] | string, ...cont: (Seg[] | string)[]): RRow => ({ lhs: typeof lhs === "string" ? [lhs] : lhs, rhs: typeof rhs === "string" ? [rhs] : rhs, ...(cont.length ? { cont: cont.map((c) => (typeof c === "string" ? [c] : c)) } : {}) });
/** Zahlenfeld als Marke in einem TeX-String (für Generatoren, die Zeilen als Text bauen): S("…") macht daraus Bausteine */
export const gm = (a: number, o: Partial<Omit<RG, "g" | "a">> = {}): string => `\u27E6${JSON.stringify({ a, ...o })}\u27E7`;
export function S(text: string): Seg[] {
  return text.split(/(\u27E6.*?\u27E7)/).filter((x) => x !== "").map((x) => (x.startsWith("\u27E6") ? ({ g: true, ...JSON.parse(x.slice(1, -1)) } as RG) : x));
}
/** Zeile aus Text mit Marken: R2("lhs", "rhs", …Folgezeilen) */
export const R2 = (lhs: string, rhs: string, ...cont: string[]): RRow => R(S(lhs), S(rhs), ...cont.map(S));
/** Spaltenvektor aus Zellen */
export const colSegs = (cells: Seg[][]): Seg[] => ["\\begin{pmatrix}", ...cells.flatMap((c, i) => (i ? ["\\\\", ...c] : c)), "\\end{pmatrix}"];

const unitTex = (u?: string) => (!u ? "" : u === "°" ? "^{\\circ}" : `\\,\\text{${u}}`);
const plainSeg = (s: Seg): string => (typeof s === "string" ? s : "s" in s ? s.plain : `${s.par ? tp(s.show ?? s.a) : tn(s.show ?? s.a)}${unitTex(s.unit)}`);
const plain = (segs: readonly Seg[]) => segs.map(plainSeg).join("");
const gapsOf = (row: RRow): RG[] => [...row.lhs, ...row.rhs, ...(row.cont ?? []).flat()].filter((s): s is RG => typeof s !== "string" && "g" in s);

const rowPlain = (n: number, r: RRow, label: (i: number) => string) => line(n, plain(r.lhs), plain(r.rhs), label, (r.cont ?? []).map(plain), r.rel);
const line = (n: number, lhs: string, rhs: string, label: (i: number) => string, cont: string[] = [], rel = "=") => [`\\lbl{${label(n)}}\\quad && ${lhs} &${rel} ${rhs}`, ...cont.map((c) => `\\quad && & \\phantom{=}\\ ${c}`)].join(" \\\\ ");
const wrap = (lines: string[]) => `\\begin{alignedat}{2}${lines.join(" \\\\ ")}\\end{alignedat}`;
const defaultLabel = (i: number) => `(${i + 1})`;

/** die Rechnung als nummerierte Formel ohne Felder (ab Zeile `from`) */
export function rowsTex(rows: readonly RRow[], from = 0, label = defaultLabel): string {
  return wrap(rows.slice(from).map((r, i) => rowPlain(from + i, r, label)));
}
/** Leas Rechnung als Inhalt der Aufgabe */
export const rowsContent = (rows: readonly RRow[], label = defaultLabel): Content => mt(rowsTex(rows, 0, label));

export interface FixRowOpts {
  ok: readonly RRow[];
  lea: readonly RRow[];
  errRow: number;
  /** „Was ist passiert“ in der Fehlerzeile (ohne Lösung) */
  why: string;
  /** Ergebnis der richtigen Zeile als Text (Lösungsanzeige) */
  answer?: string;
  hint?: string;
  label?: (i: number) => string;
  /** Name der Zeile in Meldungen (Standard „Zeile n“) */
  rowName?: (i: number) => string;
}

/**
 * Schritt 2: Das Kind korrigiert genau die Fehlerzeile. Alle anderen Zeilen stehen unverändert da (so wie in Leas Rechnung);
 * die Fehlerzeile ist durch dieselbe Zeile mit Zahlenfeldern ersetzt. Gibt das Kind Leas falschen Wert wieder ein, gibt es eine
 * gezielte Meldung.
 */
export function fixRowStep(o: FixRowOpts) {
  const label = o.label ?? defaultLabel;
  const name = o.rowName ?? ((i: number) => `Zeile ${i + 1}`);
  const m = new Mx();
  const e = o.errRow;
  const row = o.ok[e];
  const leaGaps = o.lea[e] && gapsOf(o.lea[e]).length <= gapsOf(row).length ? gapsOf(o.lea[e]) : null;
  let ordinal = 0;
  const emit = (segs: readonly Seg[]) => {
    m.tex = "";
    for (const s of segs) {
      if (typeof s === "string") { m.t(s); continue; }
      if ("s" in s) { if (s.old) m.t(s.plain); else m.gap(s.slot); continue; }
      const lv = leaGaps ? leaGaps[ordinal]?.a : undefined;
      ordinal++;
      if (s.old) { m.t(plainSeg(s)); continue; }
      const mis: Mistake[] = [];
      const seen = new Set<number>([s.a]);
      if (lv !== undefined && Math.abs(lv - s.a) > 1e-9 && (s.round === undefined || Math.abs(lv - s.a) > 10 ** -s.round / 2)) {
        seen.add(lv);
        mis.push(pm(lv, `Das ist Leas Wert aus ${name(e)}: Hier steckt der Fehler.`, o.why, `Rechne ${name(e)} noch einmal, Schritt für Schritt.`, 0, "Das ist der Wert aus Leas fehlerhafter Zeile.", "fehler.fehlerzeile"));
      }
      for (const x of s.wrong ?? []) if (!seen.has(x.v)) { seen.add(x.v); mis.push(pm(x.v, x.msg, o.why, x.next ?? `Rechne ${name(e)} noch einmal.`, 0, undefined, "fehler.fehlerzeile")); }
      const extra = { width: s.w ?? Math.max(3, String(s.show ?? s.a).length), ...(s.round !== undefined ? { round: s.round } : { work: true }) };
      if (s.par) m.t("\\left(");
      m.gap(N(s.a, mis, extra));
      if (s.par) m.t("\\right)");
      m.t(unitTex(s.unit));
    }
    return m.tex;
  };
  const lines = o.lea.map((r, i) => {
    if (i !== e) return rowPlain(i, r, label);
    const lhs = emit(row.lhs);
    const rhs = emit(row.rhs);
    const cont = (row.cont ?? []).map((c) => emit(c));
    return line(i, lhs, rhs, label, cont, row.rel);
  });
  m.tex = wrap(lines);
  const content = m.done("left");
  return step(`Korrigiere ${name(e)}: Setze die richtigen Zahlen ein.`, [content], o.hint ?? `Rechne ${name(e)} noch einmal nach.`, o.answer ?? gapsOf(row).filter((g) => !g.old).map((g) => fm(g.show ?? g.a)).join(" | "), [
    W("Fehlerzeile", `${o.why}`, wrap([rowPlain(e, o.lea[e], label)])),
    W("Richtig", `So lautet ${name(e)} richtig:`, wrap([rowPlain(e, row, label)])),
  ]);
}
void fm;
