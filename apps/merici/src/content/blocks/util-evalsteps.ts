// Zahlenterme Schritt für Schritt auswerten (Klammer vor Potenz vor Punkt vor Strich): Grundlage der Lösungswege
// (evalLines in k8-k1-gleichungen.ts) und der Musterlösung der Termwert-Kette (evalChainNode).
import type { Content, EqChain, Step, WorkedLine } from "../types";
import { evaluateTerm, parseTerm, type TermNode } from "@schule/luecken/src/content/term";
import { plainToTex } from "@schule/luecken/src/content/math";
import { substText } from "../evalchain";
import { add, div, isInt, mul, neg, places, Q, qs, sub, val } from "./util-f7-k7";

/** Rechenbaum für schrittweises Auswerten von Zahlenterme */
type EN = { t: "n"; q: Q } | { t: "b"; op: "+" | "-" | "*" | "/"; l: EN; r: EN } | { t: "p"; a: EN } | { t: "neg"; a: EN } | { t: "pow"; b: EN; e: number } | { t: "sqrt"; a: EN };

function toEN(n: TermNode, fracLit: boolean): EN | null {
  switch (n.type) {
    case "num": return { t: "n", q: Q(Math.round(n.value * 10000), 10000) };
    case "neg": { const a = toEN(n.arg, fracLit); return a ? (a.t === "n" ? { t: "n", q: neg(a.q) } : { t: "neg", a }) : null; }
    case "paren": { const a = toEN(n.arg, fracLit); return a ? { t: "p", a } : null; }
    case "pow": { const b = toEN(n.base, fracLit); return b && Number.isInteger(n.exp) ? { t: "pow", b, e: n.exp } : null; }
    case "sqrt": { const a = toEN(n.arg, fracLit); return a ? { t: "sqrt", a } : null; }
    case "bin": {
      const l = toEN(n.left, fracLit), r = toEN(n.right, fracLit);
      if (!l || !r) return null;
      if (fracLit && n.op === "/" && l.t === "n" && r.t === "n" && isInt(l.q) && isInt(r.q) && r.q.n !== 0) return { t: "n", q: Q(l.q.n, r.q.n) };
      return { t: "b", op: n.op, l, r };
    }
    default: return null;
  }
}

let numFrac = false;
export const numS = (q: Q) => (isInt(q) || (!numFrac && places(q) !== null) ? qs(q) : qs(q, "frac"));
const OPSYM = { "+": " + ", "-": " − ", "*": " · ", "/": " : " } as const;
export const SUPS: Record<number, string> = { 2: "²", 3: "³" };
const SUPD = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** Hochzahl als Text: ², ³, ^4 und (negativ) ⁻² */
const supOf = (e: number) => (e < 0 ? "⁻" + [...String(-e)].map((d) => SUPD[Number(d)]).join("") : SUPS[e] ?? `^${e}`);

function renderEN(n: EN, first = true): string {
  switch (n.t) {
    case "n": return n.q.n < 0 && !first ? `(${numS(n.q)})` : numS(n.q);
    case "p": return `(${renderEN(n.a, true)})`;
    case "neg": return "−" + renderEN(n.a, false);
    case "pow": { const b = n.b.t === "n" && n.b.q.n >= 0 && isInt(n.b.q) ? renderEN(n.b, true) : n.b.t === "p" ? renderEN(n.b, true) : `(${renderEN(n.b, true)})`; return b + supOf(n.e); }
    case "sqrt": return `√(${renderEN(n.a, true)})`;
    case "b": return renderEN(n.l, first) + OPSYM[n.op] + renderEN(n.r, false);
  }
}

function normEN(n: EN): EN {
  switch (n.t) {
    case "n": return n;
    case "p": { const a = normEN(n.a); return a.t === "n" ? a : { t: "p", a }; }
    case "neg": { const a = normEN(n.a); return a.t === "n" ? { t: "n", q: neg(a.q) } : { t: "neg", a }; }
    case "pow": return { t: "pow", b: normEN(n.b), e: n.e };
    case "sqrt": { const a = normEN(n.a); return { t: "sqrt", a }; }
    case "b": return { t: "b", op: n.op, l: normEN(n.l), r: normEN(n.r) };
  }
}

interface Cand { node: EN; kind: 1 | 2 | 3; inP: boolean }
function candsEN(n: EN, inP: boolean, out: Cand[]): void {
  if (n.t === "n") return;
  if (n.t === "p") { candsEN(n.a, true, out); return; }
  if (n.t === "neg") { candsEN(n.a, inP, out); return; }
  if (n.t === "pow") { if (n.b.t === "n") out.push({ node: n, kind: 1, inP }); else candsEN(n.b, inP, out); return; }
  if (n.t === "sqrt") { if (n.a.t === "n") out.push({ node: n, kind: 1, inP }); else candsEN(n.a, true, out); return; }
  if (n.l.t === "n" && n.r.t === "n") out.push({ node: n, kind: n.op === "*" || n.op === "/" ? 2 : 3, inP });
  else { candsEN(n.l, inP, out); candsEN(n.r, inP, out); }
}
function calcEN(n: EN): { q: Q; shown: string } | null {
  if (n.t === "pow" && n.b.t === "n") {
    let q = Q(1);
    for (let i = 0; i < Math.abs(n.e); i++) q = mul(q, n.b.q);
    if (n.e < 0) { if (q.n === 0) return null; q = div(Q(1), q); }
    return { q, shown: `${renderEN(n, true)} = ${numS(q)}` };
  }
  if (n.t === "sqrt" && n.a.t === "n") {
    // nur exakte Wurzeln (Quadratzahl bzw. Bruch aus Quadratzahlen)
    const root = (x: number) => { const r = Math.round(Math.sqrt(x)); return r * r === x ? r : null; };
    const top = root(n.a.q.n), bottom = root(n.a.q.d);
    if (n.a.q.n < 0 || top === null || bottom === null) return null;
    const q = Q(top, bottom);
    return { q, shown: `${renderEN(n, true)} = ${numS(q)}` };
  }
  if (n.t === "b" && n.l.t === "n" && n.r.t === "n") {
    if (n.op === "/" && n.r.q.n === 0) return null;
    const q = n.op === "+" ? add(n.l.q, n.r.q) : n.op === "-" ? sub(n.l.q, n.r.q) : n.op === "*" ? mul(n.l.q, n.r.q) : div(n.l.q, n.r.q);
    return { q, shown: `${renderEN(n, true)} = ${numS(q)}` };
  }
  return null;
}
function replaceEN(n: EN, targets: Map<EN, Q>): EN {
  const hit = targets.get(n);
  if (hit) return { t: "n", q: hit };
  switch (n.t) {
    case "n": return n;
    case "p": return { t: "p", a: replaceEN(n.a, targets) };
    case "neg": return { t: "neg", a: replaceEN(n.a, targets) };
    case "pow": return { t: "pow", b: replaceEN(n.b, targets), e: n.e };
    case "sqrt": return { t: "sqrt", a: replaceEN(n.a, targets) };
    case "b": return { t: "b", op: n.op, l: replaceEN(n.l, targets), r: replaceEN(n.r, targets) };
  }
}

/** Einzelner Rechenschritt eines Zahlenterms: Art, Teilrechnungen, neuer Term */
export interface EvalStep { kind: "paren" | "pow" | "root" | "md" | "as"; parts: string[]; signNote: string; after: string }

/** Zahlenterm Schritt für Schritt auswerten (Klammer vor Potenz vor Punkt vor Strich); null, wenn der Term nicht lesbar ist */
export function evalSteps(expr: string, fracLit = false): { start: string; steps: EvalStep[]; result: Q } | null {
  numFrac = fracLit;
  const p = parseTerm(fracLit ? expr.replace(/(\d+)\/(\d+)/g, "($1/$2)") : expr);
  if (!p.ok) return null;
  const root0 = toEN(p.node, fracLit);
  if (!root0) return null;
  let cur = root0;
  const start = renderEN(cur, true);
  const steps: EvalStep[] = [];
  cur = normEN(cur);
  for (let guard = 0; guard < 20 && cur.t !== "n"; guard++) {
    const cands: Cand[] = [];
    candsEN(cur, false, cands);
    if (!cands.length) return null;
    const best = cands.reduce((m, c) => { const k = (c.inP ? 0 : 10) + c.kind, mk = (m.inP ? 0 : 10) + m.kind; return k < mk ? c : m; });
    const chosen = cands.filter((c) => c.inP === best.inP && c.kind === best.kind);
    const targets = new Map<EN, Q>();
    const parts: string[] = [];
    const notes: string[] = [];
    for (const c of chosen) {
      const r = calcEN(c.node);
      if (!r) return null;
      targets.set(c.node, r.q);
      parts.push(r.shown);
      if (c.node.t === "b") {
        const { op, l, r: rr } = c.node;
        if (l.t === "n" && rr.t === "n") {
          if ((op === "*" || op === "/") && l.q.n < 0 && rr.q.n < 0) notes.push(op === "*" ? "Minus mal Minus ergibt Plus." : "Minus durch Minus ergibt Plus.");
          else if ((op === "*" || op === "/") && (l.q.n < 0) !== (rr.q.n < 0) && l.q.n !== 0 && rr.q.n !== 0) notes.push("Verschiedene Vorzeichen: Das Ergebnis ist negativ.");
          else if (op === "-" && rr.q.n < 0) notes.push("Minus eine negative Zahl ist Plus.");
          else if (op === "+" && rr.q.n < 0) notes.push("Plus eine negative Zahl ist Minus.");
        }
      }
    }
    cur = normEN(replaceEN(cur, targets));
    steps.push({ kind: best.inP ? "paren" : best.kind === 1 ? (chosen[0].node.t === "sqrt" ? "root" : "pow") : best.kind === 2 ? "md" : "as", parts, signNote: [...new Set(notes)].join(" "), after: renderEN(cur, true) });
  }
  if (cur.t !== "n") return null;
  if (Math.abs(evaluateTerm(p.node, {}) - val(cur.q)) > 1e-9) return null;
  return { start, steps, result: cur.q };
}

/** Zahl einer Variablen als Text für EqChain.eval.vars: „-1“, „-1/2“; ein Text („-4,9“) bleibt, wie er ist (Dezimalzahl) */
const varText = (q: Q | string) => (typeof q === "string" ? q.replace("−", "-") : isInt(q) ? String(q.n) : `${q.n}/${q.d}`);
type Vars = Record<string, Q | string>;

/**
 * Termwert-Kette (EqChain mit eval, siehe evalchain.ts) für `show` mit den Zahlen aus `vars` (Q, oder Text wie „-4,9“ für
 * Dezimalzahlen); die Musterlösung rechnet der Term Schritt für Schritt aus (Klammer, Potenz, Wurzel, Punkt vor Strich).
 */
export function evalChainNode(show: string, vars: Vars): EqChain {
  const texts = Object.fromEntries(Object.entries(vars).map(([name, value]) => [name, varText(value)]));
  const subst = substText(show, texts);
  const decimals = Object.values(texts).some((text) => /[,.]/.test(text)) || /[,.]/.test(show);
  const ev = evalSteps(subst, !decimals);
  const solution = ev ? [subst, ...ev.steps.map((step) => step.after)] : undefined;
  return { t: "eqchain", start: show, input: "line", eval: { vars: texts, ...(solution ? { solution } : {}) } };
}

/** Arbeitsauftrag zur Termwert-Kette: „Setze y = −1 in den Term y + 2y − 3 ein und rechne Schritt für Schritt.“ (Formeln als $…$) */
export function evalInstruction(show: string, vars: Vars): string {
  const used = Object.entries(vars).filter(([name]) => show.includes(name));
  const sets = (used.length ? used : Object.entries(vars)).map(([name, value]) => `$${plainToTex(`${name} = ${varText(value)}`)}$`);
  return `Setze ${sets.length > 1 ? sets.slice(0, -1).join(", ") + " und " + sets[sets.length - 1] : sets[0]} in den Term $${plainToTex(show)}$ ein und rechne Schritt für Schritt.`;
}

// ---------------------------------------------------------------------------
// Lösungswege (worked)

/** Zeile des Lösungswegs: Titel, Erklärsatz (Warum), Rechnung(en) */
export const W = (title: string, text2: string, calc?: string[], extra: Partial<WorkedLine> = {}): WorkedLine => ({ title, text: text2, ...(calc && calc.length ? { calc } : {}), ...extra });

/** wie evalLines, aber alle Schritte in einer Zeile (für weitere Zeilen derselben Art, wenn der Weg schon gezeigt wurde) */
export function evalCompact(subst: string, title: string, text2: string, fracLit = false): WorkedLine {
  const ev = evalSteps(subst, fracLit);
  if (!ev) return W(title, text2, [subst]);
  return W(title, text2, [ev.start, ...ev.steps.map((s) => s.after)]);
}

/** Lösungsweg-Zeilen für einen Zahlenterm: Einsetzen und dann Schritt für Schritt auswerten */
export function evalLines(subst: string, title: string, introText: string, fracLit = false): WorkedLine[] {
  const ev = evalSteps(subst, fracLit);
  if (!ev) return [W(title, introText, [subst])];
  const lines: WorkedLine[] = [W(title, introText, [ev.start])];
  ev.steps.forEach((s, i) => {
    const last = i === ev.steps.length - 1;
    const why = s.kind === "paren" ? "Zuerst die Klammer berechnen." : s.kind === "root" ? "Die Wurzel wird vor Plus und Minus gerechnet. Welche Zahl mit sich selbst malgenommen ergibt die Zahl unter der Wurzel?" : s.kind === "pow" ? "Eine Potenz wird zuerst gerechnet: Die Zahl wird mit sich selbst malgenommen." + (s.parts.some((part) => part.includes("⁻")) ? " Eine negative Hochzahl bedeutet den Kehrwert." : "") : s.kind === "md" ? "Malnehmen und Teilen kommt vor Plus und Minus." : "Zuletzt Plus und Minus, von links nach rechts.";
    lines.push(W(s.kind === "paren" ? "Klammer" : s.kind === "root" ? "Wurzel" : s.kind === "pow" ? "Potenz" : s.kind === "md" ? "Punkt vor Strich" : last ? "Zusammenrechnen" : "Plus und Minus", [why, s.signNote, last ? `Das Ergebnis ist ${numS(ev.result)}.` : ""].filter(Boolean).join(" "), last ? s.parts : [...s.parts, s.after]));
  });
  return lines;
}


// ---------------------------------------------------------------------------
// Fertiger Schritt mit Termwert-Kette (für die Generatoren)

/** Erklärsatz zum Einsetzen für den Lösungsweg */
const INTRO = "Ich ersetze die Buchstaben durch die Zahlen. Eine negative Zahl kommt in Klammern, damit das Minus zur Zahl gehört. Dann rechne ich Schritt für Schritt.";

export interface EvalStepOpts {
  /** Tipp */
  hint: string;
  /** Satz vor dem Arbeitsauftrag („Vervollständige die Wertetabelle Wert für Wert. “) */
  lead?: string;
  /** weiterer Inhalt über der Kette (Tabelle, Funktionsvorschrift …) */
  before?: Content[];
  /** weiterer Inhalt unter der Kette */
  after?: Content[];
  /** Nummer des Schritts: bei 0 ausführlicher Lösungsweg, sonst kompakt */
  index?: number;
  /** Kurzlösung; Standard „Einsetzung = Ergebnis“ */
  explanation?: string;
  /** Lösungsweg-Titel */
  title?: string;
  /** eigener Arbeitsauftrag statt „Setze … in den Term … ein und rechne Schritt für Schritt.“ */
  instruction?: string;
  /** eigener Lösungsweg */
  worked?: WorkedLine[];
}

/** Schritt „Setze … ein und rechne Schritt für Schritt“ mit Termwert-Kette darunter, samt Kurzlösung und Lösungsweg */
export function evalStepFull(show: string, vars: Vars, o: EvalStepOpts): Step {
  const node = evalChainNode(show, vars);
  const texts = node.eval!.vars;
  const decimals = Object.values(texts).some((text) => /[,.]/.test(text)) || /[,.]/.test(show);
  const subst = substText(show, texts);
  const ev = evalSteps(subst, !decimals);
  const instruction = o.instruction ?? (o.lead ?? "") + evalInstruction(show, vars);
  const used = Object.keys(texts).filter((name) => show.includes(name));
  const title = o.title ?? used.map((name) => `${name} = ${texts[name].replace("-", "−").replace(".", ",")}`).join(", ");
  const worked = o.worked ?? (o.index ? [evalCompact(subst, title, "Genauso: einsetzen und dann Klammer, Potenz, Punkt vor Strich und die Vorzeichenregeln beachten.", !decimals)] : evalLines(subst, `${title} einsetzen`, INTRO, !decimals));
  const explanation = o.explanation ?? `${subst} = ${ev ? numS(ev.result) : "?"}`;
  return { instruction, content: [...(o.before ?? []), node, ...(o.after ?? [])], hint: o.hint, explanation, worked };
}

/** Schritt „Berechne … Schritt für Schritt“ für einen Zahlenterm ohne Variable (Termwert-Kette ohne Einsetzen) */
export function evalTermStep(show: string, o: Omit<EvalStepOpts, "worked"> & { instruction: string; intro?: string }): Step {
  const worked = evalLines(substText(show, {}), o.title ?? "Von innen nach außen", o.intro ?? "Ich rechne von innen nach außen: erst die Klammern, dann die Potenzen, dann Punkt vor Strich.", true);
  return evalStepFull(show, {}, { ...o, worked });
}
