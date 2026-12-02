// Jahrgang 12/13 · Kapitel 9 (Datei b: 9.4 kumulierte Wahrscheinlichkeiten, 9.5 Problemlösen, Kenngrößen): gemeinsame Helfer.
// Bausteine des ganzen Kapitels: util-k12-k9.ts (nur importieren). Hier: Ereignisse (Form, Wörter, Umformung), Vierstellige, Tabellen, Optionen.

import type { BlockDef, Content, Inline, Mistake, MathContent, Rng, SelectGap } from "../types";
import { choiceFixed, choiceOpts, fml, nf, pick, pm, randInt, sample, shuffle, tableOf, type MOpt } from "./util-k12-k8";
import { binomCdf, binomPmf, roundDec } from "./util-k12-k9";
import { selGap } from "./util-k12-k8";
import { N, blk } from "./util-k12-k2c";
import { collectGaps } from "../check";

export type Draft = ReturnType<BlockDef["generate"]>;

// ---------------------------------------------------------------------------
// Zahlen

/** auf vier Nachkommastellen (wie der Rechner sie anzeigt) */
export const r4 = (x: number): number => roundDec(x, 4);
/** Text mit d Nachkommastellen und Komma */
export const fx = (x: number, d: number): string => roundDec(x, d).toFixed(d).replace(".", ",");
/** TeX mit d Nachkommastellen und Komma */
export const tx = (x: number, d: number): string => roundDec(x, d).toFixed(d).replace(".", "{,}");
/** vierstellig als Text/TeX */
export const f4 = (x: number): string => fx(x, 4);
export const t4 = (x: number): string => tx(x, 4);
/** Zahlfeld für vierstellige Tabellenwerte (Fehlerwerte bleiben vierstellig; kein Rundungshinweis) */
export const nx = (answer: number, o: Partial<import("../types").NumberGap> = {}) => {
  const { mistakes, ...rest } = o;
  return N(answer, ((mistakes ?? []) as Mistake[]).filter((m) => Number.isFinite(m.value) && Math.abs(m.value - answer) > 1e-9), rest);
};
/** Dezimalzahl ohne Endnullen als Text bzw. TeX (0,35 / 0{,}35) */
export const dt = (x: number): string => String(Number(x.toFixed(9))).replace(".", ",");
export const dx = (x: number): string => String(Number(x.toFixed(9))).replace(".", "{,}");
/** Prozent mit einer Stelle als Text / TeX (Wert in Prozent) */
export const pc1 = (pct: number): string => `${fx(pct, 1)} %`;
export const pcx1 = (pct: number): string => `${tx(pct, 1)}\\,\\%`;
/** Prozent als ganze Zahl, wenn ganz, sonst mit Komma ohne Endnullen */
export const pctPlain = (v: number): string => `${dt(v)} %`;
export const aligned = (rows: string[]): string => `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`;

/** Abstand von x zur nächsten Rundungsgrenze (…5 an der Stelle d + 1), in Einheiten der letzten Stelle */
export const edgeDist = (x: number, d: number): number => { const s = x * 10 ** d; return Math.abs(s - Math.floor(s) - 0.5); };

// ---------------------------------------------------------------------------
// Ereignisse

export type FormBtw = { kind: "btw"; a: number; b: number; lo: "ge" | "gt"; hi: "le" | "lt" };
export type Form = { kind: "le" | "lt" | "ge" | "gt" | "eq"; k: number } | FormBtw;

export const feq = (k: number): Form => ({ kind: "eq", k });
export const F = (kind: "le" | "lt" | "ge" | "gt" | "eq", k: number): Form => ({ kind, k });
export const FB = (a: number, b: number, lo: "ge" | "gt", hi: "le" | "lt"): FormBtw => ({ kind: "btw", a, b, lo, hi });

/** Trefferzahlen des Ereignisses (0 … n) */
export function formSet(f: Form, n: number): number[] {
  const out: number[] = [];
  for (let x = 0; x <= n; x++) {
    let ok: boolean;
    if (f.kind === "btw") ok = (f.lo === "ge" ? x >= f.a : x > f.a) && (f.hi === "le" ? x <= f.b : x < f.b);
    else ok = f.kind === "le" ? x <= f.k : f.kind === "lt" ? x < f.k : f.kind === "ge" ? x >= f.k : f.kind === "gt" ? x > f.k : x === f.k;
    if (ok) out.push(x);
  }
  return out;
}
const OPT: Record<string, string> = { le: "\\le ", lt: "<", ge: "\\ge ", gt: ">", eq: "=" };
const OPU: Record<string, string> = { le: "≤", lt: "<", ge: "≥", gt: ">", eq: "=" };
/** P(X \le 5) als TeX; name = Zufallsgröße */
export function formTex(f: Form, name = "X"): string {
  if (f.kind === "btw") return `P(${f.a}${f.lo === "ge" ? "\\le " : "<"}${name}${f.hi === "le" ? "\\le " : "<"}${f.b})`;
  return `P(${name}${OPT[f.kind]}${f.k})`;
}
/** P(X ≤ 5) als Text */
export function formText(f: Form, name = "X"): string {
  if (f.kind === "btw") return `P(${f.a} ${f.lo === "ge" ? "≤" : "<"} ${name} ${f.hi === "le" ? "≤" : "<"} ${f.b})`;
  return `P(${name} ${OPU[f.kind]} ${f.k})`;
}
/** Ereignis in Worten (Variante zufällig) */
export function formWords(f: Form, rng?: Rng): string {
  const v = <T,>(xs: T[]): T => (rng ? pick(rng, xs) : xs[0]);
  if (f.kind === "btw") {
    const lo = f.lo === "ge" ? v([`mindestens ${f.a}`, `nicht weniger als ${f.a}`]) : `mehr als ${f.a}`;
    const hi = f.hi === "le" ? v([`höchstens ${f.b}`, `nicht mehr als ${f.b}`]) : `weniger als ${f.b}`;
    return f.lo === "gt" && f.hi === "lt" ? `${lo}, aber ${hi}` : `${lo} und ${hi}`;
  }
  switch (f.kind) {
    case "le": return v([`höchstens ${f.k}`, `nicht mehr als ${f.k}`]);
    case "lt": return `weniger als ${f.k}`;
    case "ge": return v([`mindestens ${f.k}`, `nicht weniger als ${f.k}`]);
    case "gt": return `mehr als ${f.k}`;
    default: return `genau ${f.k}`;
  }
}
/** Gleichwertigkeit zweier Formen bei n Versuchen */
export const sameSet = (a: Form, b: Form, n: number): boolean => { const x = formSet(a, n), y = formSet(b, n); return x.length === y.length && x.every((v, i) => v === y[i]); };
/** Wahrscheinlichkeit des Ereignisses */
export const formValue = (f: Form, n: number, p: number): number => formSet(f, n).reduce((s, x) => s + binomPmf(n, p, x), 0);

/** Zurückführung auf kumulierte Werte */
export type Rep = { kind: "single"; c: number } | { kind: "compl"; c: number } | { kind: "diff"; u: number; l: number };
export function repOf(f: Form): Rep {
  if (f.kind === "btw") return { kind: "diff", u: f.hi === "le" ? f.b : f.b - 1, l: f.lo === "ge" ? f.a - 1 : f.a };
  if (f.kind === "le") return { kind: "single", c: f.k };
  if (f.kind === "lt") return { kind: "single", c: f.k - 1 };
  if (f.kind === "ge") return { kind: "compl", c: f.k - 1 };
  if (f.kind === "gt") return { kind: "compl", c: f.k };
  if (f.kind === "eq") return { kind: "diff", u: f.k, l: f.k - 1 };
  throw new Error("repOf");
}
export const repTex = (r: Rep, L = "X"): string => {
  const cuL = (c: number) => `P(${L}\\le ${c})`;
  return r.kind === "single" ? cuL(r.c) : r.kind === "compl" ? `1-${cuL(r.c)}` : `${cuL(r.u)}-${cuL(r.l)}`;
};
/** Zurückführung als Text: 1 − P(X ≤ 8) */
export const repText = (r: Rep): string => (r.kind === "single" ? `P(X ≤ ${r.c})` : r.kind === "compl" ? `1 − P(X ≤ ${r.c})` : `P(X ≤ ${r.u}) − P(X ≤ ${r.l})`);
/** Wert der Zurückführung; round4 = mit den vierstelligen Werten des Rechners */
export function repValue(r: Rep, n: number, p: number, round4 = false): number {
  const c = (k: number) => (round4 ? r4(binomCdf(n, p, k)) : binomCdf(n, p, k));
  return r.kind === "single" ? c(r.c) : r.kind === "compl" ? 1 - c(r.c) : c(r.u) - c(r.l);
}
/** Rechenzeilen (aligned): Ereignis = Zurückführung, eingesetzte vierstellige Werte, vierstelliges Ergebnis, gerundetes Ergebnis (percent: in Prozent) */
export function repChain(f: Form, n: number, p: number, d: number, percent = false, L = "X"): string {
  const r = repOf(f);
  const c = (k: number) => t4(binomCdf(n, p, k));
  const exact = repValue(r, n, p, false);
  const four = repValue(r, n, p, true);
  const res = percent ? `${tx(exact * 100, d)}\\,\\%` : tx(exact, d);
  const same = r.kind === "single" && repTex(r, L) === formTex(f, L);
  const rows: string[] = same ? [`${formTex(f, L)}&\\approx ${c((r as { c: number }).c)}`] : [`${formTex(f, L)}&=${repTex(r, L)}`];
  if (r.kind === "single") { if (!same) rows.push(`&\\approx ${c(r.c)}`); }
  else {
    rows.push(`&\\approx ${r.kind === "compl" ? `1-${c(r.c)}` : `${c(r.u)}-${c(r.l)}`}`);
    rows.push(`&\\approx ${t4(four)}`);
  }
  const last = percent ? `${tx(exact * 100, d)}\\,\\%` : tx(exact, d);
  const prev = r.kind === "single" ? c(r.c) : t4(four);
  if (!percent && last === prev) return aligned(rows);
  if (res) rows.push(`&\\approx ${last}`);
  return aligned(rows);
}
/** Mindestens eine der Angaben darf nicht näher als 0,0 an der Rundung liegen: prüft die Rundung des Ergebnisses */
export function repSafe(r: Rep, n: number, p: number, d: number, percent = false): boolean {
  const k = percent ? 100 : 1;
  const exact = repValue(r, n, p, false) * k, four = repValue(r, n, p, true) * k;
  if (edgeDist(exact, d) < 0.05) return false;
  return roundDec(exact, d) === roundDec(four, d);
}

// ---------------------------------------------------------------------------
// Auswahloptionen mit genau einer richtigen Form

/** Form-Optionen: genau eine (die richtige) Form hat dasselbe Ereignis; die falschen unterscheiden sich in einem Element oder sind das Gegenteil */
export function formOptions(rng: Rng, target: Form, n: number, cands: Form[], count = 4): { right: Form; wrong: Form[] } | null {
  const tset = formSet(target, n);
  const same = cands.filter((c) => sameSet(c, target, n));
  const diff = cands.filter((c) => !sameSet(c, target, n) && formSet(c, n).length > 0);
  const near = diff.filter((c) => {
    const s = formSet(c, n);
    const sd = s.filter((x) => !tset.includes(x)).length + tset.filter((x) => !s.includes(x)).length;
    return sd <= 2 || sd === n + 1;
  });
  const pool = near.length >= count - 1 ? near : diff;
  if (!same.length || pool.length < count - 1) return null;
  const uniq: Form[] = [];
  for (const w of shuffle(rng, pool)) if (!uniq.some((u) => sameSet(u, w, n))) uniq.push(w);
  if (uniq.length < count - 1) return null;
  return { right: pick(rng, same), wrong: uniq.slice(0, count - 1) };
}

export const dollar = (tex: string): string => `$${tex}$`;
/** Zahl der Elemente als Auswahl-Fehlertexte */
export const msgs = (opts: MOpt[]): MOpt[] => opts;

/** Tabelle der kumulierten Wahrscheinlichkeiten (k | P(X ≤ k)), vierstellig */
export function cumTable(n: number, p: number, k0: number, count: number, head = "P(X ≤ k)"): Content {
  const rows: Inline[][][] = [];
  for (let i = 0; i < count; i++) rows.push([[String(k0 + i)], [f4(binomCdf(n, p, k0 + i))]]);
  return tableOf([["k"], [head]], rows);
}

export { choiceFixed, choiceOpts, fml, nf, pick, pm, randInt, sample, shuffle, tableOf, selGap };
export type { Mistake, MathContent, Rng, SelectGap, MOpt };

// ---------------------------------------------------------------------------
// Auswahl der Umformung (genau eine richtig; Verschiebefehler als Distraktoren)

/** Umformung als Auswahl; richtig ist die Zurückführung auf P(X ≤ c) bzw. 1 − P(X ≤ c) */
export function umfChoice(rng: Rng, f: Form, L = "X"): { content: Content; right: string; text: string } {
  const r = repOf(f);
  if (r.kind === "diff") throw new Error("umfChoice: nur einseitig");
  const c = r.c;
  const compl = r.kind === "compl";
  const cu = (v: number) => `P(${L}\\le ${v})`;
  const items: { t: string; ok: boolean; m: string }[] = compl
    ? [{ t: `1-${cu(c)}`, ok: true, m: "" },
       { t: `1-${cu(c + 1)}`, ok: false, m: "Die Grenze des Gegenereignisses ist falsch verschoben: Welche Werte gehören nicht zum Ereignis?" },
       { t: `1-${cu(c - 1)}`, ok: false, m: "Das Gegenereignis reicht weiter, als es müsste: Prüfe, ob die Grenze zum Ereignis gehört." },
       { t: cu(c), ok: false, m: "Das ist das Gegenereignis, nicht das gefragte Ereignis." }]
    : [{ t: cu(c), ok: true, m: "" },
       { t: cu(c + 1), ok: false, m: "Prüfe, ob die Grenze zum Ereignis gehört: Welche Trefferzahl ist die größte, die noch dazugehört?" },
       { t: cu(c - 1), ok: false, m: "Es fehlt eine Trefferzahl: Prüfe, ob die Grenze zum Ereignis gehört." },
       { t: `1-${cu(c)}`, ok: false, m: "Das ist das Gegenereignis, nicht das gefragte Ereignis." }];
  const all = shuffle(rng, items);
  return {
    content: { t: "choice", options: all.map((o) => `$${o.t}$`), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) },
    right: items[0].t,
    text: (compl ? "1 − " : "") + `P(${L} ≤ ${c})`,
  };
}
/** Ereignis in Schreibweise als Auswahl (Zufallsgröße L): genau eine Form hat dieselben Trefferzahlen */
export function formChoice(rng: Rng, f: Form, n: number, L: string, cands: Form[]): { content: Content; right: Form } | null {
  const o = formOptions(rng, f, n, cands);
  if (!o) return null;
  const all = shuffle(rng, [{ f: o.right, ok: true }, ...o.wrong.map((w) => ({ f: w, ok: false }))]);
  return {
    content: { t: "choice", options: all.map((x) => `$${formTex(x.f, L)}$`), answer: [all.findIndex((x) => x.ok)], mistakes: all.flatMap((x, i) => (x.ok ? [] : [{ option: i, message: "Vergleiche die Trefferzahlen dieser Schreibweise mit denen des Ereignisses." }])) },
    right: o.right,
  };
}

// ---------------------------------------------------------------------------
// Rundungsfallen: Aufgaben mit round-Feldern, deren Lösung nahe an …5 der nächsten Stelle liegt, werden neu gezogen

/** wie blk, zieht eine Aufgabe neu, wenn ein Zahlfeld mit round nahe an einer Rundungsgrenze liegt (Abstand < 0,05 Einheiten der letzten Stelle) */
export function blkSafe(id: string, gen: Parameters<typeof blk>[1], levels?: Parameters<typeof blk>[2]) {
  return blk(id, (level, rng) => {
    for (let i = 0; i < 80; i++) {
      const d = gen(level, rng);
      const ok = d.steps.every((st) => collectGaps(st).every((g) => !("gap" in g && g.gap === "number" && g.round !== undefined) || edgeDist(g.answer, g.round) >= 0.05));
      if (ok) return d;
    }
    throw new Error(`blkSafe: keine rundungssichere Aufgabe für ${id}`);
  }, levels);
}
