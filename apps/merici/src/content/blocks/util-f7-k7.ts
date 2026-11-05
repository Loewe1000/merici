// Helfer für Klasse 7, Kapitel 7 (Terme und Gleichungen).
// Terme werden als Liste von Gliedern (Mono = Koeffizient · Variablenteil) gehalten; Koeffizienten exakt als Brüche (Q).
// Anzeige deutsch („−“, Dezimalkomma), Antworten für Termlücken in Tipp-Schreibweise („3x-2.5“).

import { chainTex, inlineToTex, join, opTex, type TexArg } from "@schule/luecken/src/content/math";
import { equivalentTerms, parseTerm } from "@schule/luecken/src/content/term";
import type { Content, EqChain, Inline, Level, MathContent, Rng, SelectGap, Step, TermGap, WorkedLine } from "../types";
import { add, choice, div, type Draft, isInt, mul, neg, num, places, Q, qi, qs, shuffle, sub, text, val } from "./util-f7-k3b";

export * from "./util-f7-k3b";

// ---------------------------------------------------------------------------
// Glieder

/** ein Glied: c · v (v = "" für eine Zahl, sonst z. B. "x", "a", "x²", "ab") */
export interface Mono { c: Q; v: string }
export type Poly = Mono[];

export const mo = (c: number | Q, v = ""): Mono => ({ c: typeof c === "number" ? Q(Math.round(c * 10000), 10000) : c, v });

/** a·x + b als Poly (Reihenfolge: x-Glied, Zahl) */
export const lin = (a: number | Q, b: number | Q, v = "x"): Poly => [mo(a, v), mo(b)];

/** gleichartige Glieder zusammenfassen (Reihenfolge des ersten Auftretens), Nullglieder entfernen */
export function collect(p: Poly): Poly {
  const out: Mono[] = [];
  for (const t of p) {
    const same = out.find((o) => o.v === t.v);
    if (same) same.c = add(same.c, t.c);
    else out.push({ c: t.c, v: t.v });
  }
  return out.filter((t) => t.c.n !== 0);
}

export const coef = (p: Poly, v = "x"): Q => collect(p).find((t) => t.v === v)?.c ?? Q(0);
export const cst = (p: Poly): Q => coef(p, "");

export const pAdd = (p: Poly, q: Poly): Poly => collect([...p, ...q]);
export const pNeg = (p: Poly): Poly => p.map((t) => ({ c: neg(t.c), v: t.v }));
export const pSub = (p: Poly, q: Poly): Poly => collect([...p, ...pNeg(q)]);
export const pMul = (p: Poly, k: Q): Poly => collect(p.map((t) => ({ c: mul(t.c, k), v: t.v })));
export const pDiv = (p: Poly, k: Q): Poly => collect(p.map((t) => ({ c: div(t.c, k), v: t.v })));

/** Wert eines linearen Poly (Variablen einzeln, keine Potenzen) */
export function pEval(p: Poly, env: Record<string, Q>): Q {
  let s = Q(0);
  for (const t of p) {
    let term = t.c;
    for (const ch of t.v) if (ch !== "²") term = mul(term, env[ch] ?? Q(0));
    if (t.v.includes("²")) term = mul(term, env[t.v[0]]);
    s = add(s, term);
  }
  return s;
}

/** Koeffizient als Text (1 und −1 vor Variablen weggelassen) */
function coefText(c: Q, v: string, sty: "dec" | "frac"): string {
  const a = Q(Math.abs(c.n), c.d);
  if (v && a.n === 1 && a.d === 1) return v;
  return qs(a, sty) + v;
}

/** Anzeige als Text: „3x − 2,5“, „−x + 4“, „0“ (Poly wird NICHT zusammengefasst) */
export function ps(p: Poly, sty: "dec" | "frac" = "dec"): string {
  const list = p.filter((t) => t.c.n !== 0);
  if (!list.length) return "0";
  return list.map((t, i) => {
    const body = coefText(t.c, t.v, sty);
    if (i === 0) return (t.c.n < 0 ? "−" : "") + body;
    return (t.c.n < 0 ? " − " : " + ") + body;
  }).join("");
}

/** Anzeige als Inline-Liste mit Brüchen (FracInline) für gebrochene Koeffizienten */
export function pi(p: Poly, sty: "dec" | "frac" = "dec"): Inline[] {
  const list = p.filter((t) => t.c.n !== 0);
  if (!list.length) return ["0"];
  const out: Inline[] = [];
  list.forEach((t, i) => {
    const sign = i === 0 ? (t.c.n < 0 ? "−" : "") : (t.c.n < 0 ? " − " : " + ");
    const a = Q(Math.abs(t.c.n), t.c.d);
    if (isInt(a) || (sty === "dec" && places(a) !== null)) out.push(sign + coefText(a, t.v, "dec"));
    else {
      if (sign) out.push(sign);
      out.push({ frac: { num: a.n, den: a.d } });
      if (t.v) out.push(t.v);
    }
  });
  return joinText(out);
}

/** benachbarte Texte verbinden */
export function joinText(parts: Inline[]): Inline[] {
  const out: Inline[] = [];
  for (const p of parts) {
    const last = out[out.length - 1];
    if (typeof p === "string" && typeof last === "string") out[out.length - 1] = last + p;
    else out.push(p);
  }
  return out;
}

/** Tipp-Schreibweise für Termlücken: „3x-2.5“, „2x/3+1“ */
export function pt(p: Poly): string {
  const list = collect(p);
  if (!list.length) return "0";
  return list.map((t, i) => {
    const a = Q(Math.abs(t.c.n), t.c.d);
    const sign = t.c.n < 0 ? "-" : i === 0 ? "" : "+";
    const v = t.v.replace("²", "^2");
    let body: string;
    if (isInt(a) || places(a) !== null) {
      const n = String(val(a));
      body = v ? (n === "1" ? v : n + v) : n;
    } else body = v ? `${a.n === 1 ? "" : a.n}${v}/${a.d}` : `${a.n}/${a.d}`;
    return sign + body;
  }).join("");
}

// ---------------------------------------------------------------------------
// Lücken

/**
 * Termlücke; Fehler-Terme, die gleichwertig zur Lösung sind (oder doppelt), werden entfernt.
 * vars: feste Variablen-Tasten (damit die Tasten nicht verraten, ob eine Variable vorkommt).
 */
export function tg(answer: string, opts: Partial<Omit<TermGap, "gap" | "answer">> = {}): TermGap {
  const gap: TermGap = { gap: "term", answer, ...opts };
  const ans = parseTerm(answer);
  if (!ans.ok) throw new Error("Term nicht lesbar: " + answer);
  if (opts.mistakes) {
    const seen: string[] = [];
    gap.mistakes = opts.mistakes.filter((m) => {
      const w = parseTerm(m.term);
      if (!w.ok || equivalentTerms(w.node, ans.node)) return false;
      if (seen.some((s) => { const o = parseTerm(s); return o.ok && equivalentTerms(o.node, w.node); })) return false;
      seen.push(m.term);
      return true;
    });
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  if (!gap.width) gap.width = 8;
  return gap;
}

/** Termlücke für eine Gleichungsseite (zusammengefasst) */
export function side(p: Poly, v = "x", mistakes: { term: string; message: string }[] = [], width = 7): TermGap {
  const frac = collect(p).some((t) => places(t.c) === null);
  return tg(pt(p), { vars: [v], ...(frac ? { fraction: true } : { form: "combined" }), mistakes, width });
}

/** Probe nach Regel 2.3: beide Seiten mit der Lösung berechnen, vergleichen, Aussage. */
export function probeStep(e: Eq, v: string, x: Q, sty: "dec" | "frac" = "dec", which = "ursprüngliche"): Step {
  const lv = pEval(e.l, { [v]: x });
  const rv = pEval(e.r, { [v]: x });
  const subst = (p: Poly) => {
    const list = p.filter((t) => t.c.n !== 0);
    if (!list.length) return "0";
    return list.map((t, i) => {
      const sign = i === 0 ? (t.c.n < 0 ? "−" : "") : t.c.n < 0 ? " − " : " + ";
      const a = Q(Math.abs(t.c.n), t.c.d);
      return sign + (t.v ? (a.n === 1 && a.d === 1 ? par(x, sty) : `${qs(a, sty)} · ${par(x, sty)}`) : qs(a, sty));
    }).join("");
  };
  const gapOf = (q: Q) => num(val(q), { signed: true, width: 4, ...(isInt(q) ? {} : { decimal: true }) });
  const same = lv.n === rv.n && lv.d === rv.d;
  return {
    instruction: `Mache die Probe: Setze ${v} = ${qs(x, sty)} in die ${which} Gleichung ein und berechne beide Seiten.`,
    content: [
      text(`Linke Seite: ${subst(e.l)} = `, gapOf(lv)),
      text(`Rechte Seite: ${subst(e.r)} = `, gapOf(rv)),
      text(`Vergleiche die beiden Werte: Für ${v} = ${qs(x, sty)} sind sie `, selH(["gleich", "verschieden"], same ? 0 : 1, () => "Rechne beide Seiten getrennt aus und vergleiche die Ergebnisse: Sind sie gleich oder verschieden?"), "."),
    ],
    hint: `Setze ${qs(x, sty)} an jeder Stelle für ${v} ein – negative Zahlen in Klammern. Berechne die linke und die rechte Seite getrennt und vergleiche dann.`,
    explanation: same
      ? `Linke und rechte Seite ergeben beide ${qs(lv, sty)}. Die Aussage ist wahr – ${v} = ${qs(x, sty)} ist die Lösung.`
      : `Die Seiten ergeben ${qs(lv, sty)} und ${qs(rv, sty)}. Die Probe zeigt einen Rechenfehler.`,
    worked: [
      { title: "Probe einsetzen", text: `Ich setze $${v} = ${polyTex([mo(x)], sty)}$ in die Gleichung ein.`, calc: [`${v} = ${qs(x, sty)}`] },
      { title: "Beide Seiten berechnen", text: `Die linke Seite ergibt $${polyTex([mo(lv)])}$, die rechte Seite ergibt $${polyTex([mo(rv)])}$.`, calc: [`linke Seite = ${qs(lv, sty)}`, `rechte Seite = ${qs(rv, sty)}`] },
      { title: "Seiten vergleichen", text: same ? `Beide Seiten haben denselben Wert. Deshalb löst $${v} = ${polyTex([mo(x)], sty)}$ die Gleichung.` : `Die Werte sind verschieden; die Probe deckt einen Rechenfehler auf.`, calc: [`${qs(lv, sty)} ${same ? "=" : "≠"} ${qs(rv, sty)}`] },
    ],
  };
}

/** Probe, wenn die Gleichung nur als Termfolge vorliegt: eingesetzten Term ausrechnen und mit dem Wert vergleichen. */
export function probeValueStep(expr: string, v: string, x: Q, value: Q, sty: "dec" | "frac" = "dec"): Step {
  // je Feld ein eigenes Lückenobjekt – dasselbe Objekt zweimal ergab EIN Feld an zwei Stellen (Eingabe erschien doppelt, das zweite galt als leer)
  const gapOf = () => num(val(value), { signed: true, width: 4, ...(isInt(value) ? {} : { decimal: true }) });
  const plain = expr.replace(/\$/g, "");
  return {
    instruction: `Mache die Probe: Setze ${v} = ${qs(x, sty)} in die Gleichung ein und berechne beide Seiten.`,
    content: [
      text(`${expr} = `, gapOf()),
      text("Rechte Seite: ", gapOf()),
      text("Die beiden Werte sind ", selH(["gleich", "verschieden"], 0, () => "Rechne den eingesetzten Term vollständig aus und vergleiche das Ergebnis mit der rechten Seite der Gleichung."), "."),
    ],
    hint: "Rechne Punktrechnung vor Strichrechnung und setze negative Zahlen in Klammern. Kontrolliere am Ende, ob dein Ergebnis zur rechten Seite passt.",
    explanation: `Der eingesetzte Term ergibt ${qs(value, sty)}. Das ist der Wert der rechten Seite – ${v} = ${qs(x, sty)} ist die Lösung.`,
    worked: [
      { title: "Probe einsetzen", text: `Ich setze $${v} = ${qs(x, sty)}$ in die Gleichung ein.`, calc: [`${v} = ${qs(x, sty)}`] },
      { title: "Term ausrechnen", text: `Der eingesetzte Term ergibt ${qs(value, sty)}.`, calc: [`${plain} = ${qs(value, sty)}`] },
      { title: "Seiten vergleichen", text: `Der Termwert stimmt mit der rechten Seite der Gleichung überein.`, calc: [`${qs(value, sty)} = ${qs(value, sty)}`] },
    ],
  };
}

export const OPS = ["+", "−", "·", ":"] as const;
export type OpS = (typeof OPS)[number];

// ---------------------------------------------------------------------------
// gezielte Rückmeldungen für Auswahl, Zuordnung und Auswahl-Lücken (statt des allgemeinen „Prüfe die Auswahl“)

/** Auswahl-Lücke; fn liefert zu jeder falschen Option (Text, Index) einen gezielten Hinweis (oder nichts) */
export function selH(options: string[], answer: number, fn: (option: string, index: number) => string | undefined): SelectGap {
  const mistakes: NonNullable<SelectGap["mistakes"]> = [];
  options.forEach((option, index) => {
    if (index === answer) return;
    const message = fn(option, index);
    if (message) mistakes.push({ option: index, message });
  });
  return { gap: "select", options, answer, ...(mistakes.length ? { mistakes } : {}) };
}

/** Hinweise an eine Auswahl (choice) hängen: fn(Optionstext, richtig?) – bei falschen Optionen der Hinweis „diese Karte gewählt“,
 *  bei richtigen (nur Mehrfachauswahl) der Hinweis „diese Karte vergessen“ */
export function hintChoice(content: Content | null, fn: (option: string, right: boolean) => string | undefined): Content {
  if (!content || content.t !== "choice") throw new Error("hintChoice: keine Auswahl");
  const mistakes: NonNullable<Extract<Content, { t: "choice" }>["mistakes"]> = [];
  content.options.forEach((option, index) => {
    const right = content.answer.includes(index);
    if (right && !content.multiple) return;
    const message = fn(option, right);
    if (message) mistakes.push({ option: index, message });
  });
  return mistakes.length ? { ...content, mistakes } : content;
}

/** Einfachauswahl wie choice, mit je einem Hinweis zu jedem Ablenker */
export function choiceH(rng: Rng, correct: string, wrongs: readonly (readonly [string, string])[], count = 4): Content {
  const base = choice(rng, correct, wrongs.map((w) => w[0]), count);
  return hintChoice(base, (option, right) => (right ? undefined : wrongs.find((w) => w[0] === option)?.[1]));
}

/** Zuordnung mit Hinweisen: fn(links, rechts) für jede falsche Paarung */
export function hintMatch(content: Content, fn: (left: string, right: string) => string | undefined): Content {
  if (content.t !== "match") throw new Error("hintMatch: keine Zuordnung");
  const mistakes: NonNullable<Extract<Content, { t: "match" }>["mistakes"]> = [];
  content.left.forEach((left, l) => content.right.forEach((right, r) => {
    if (content.answer[l] === r) return;
    const message = fn(left, right);
    if (message) mistakes.push({ left: l, right: r, message });
  }));
  return mistakes.length ? { ...content, mistakes } : content;
}

export const opSel = (op: OpS): SelectGap => ({ gap: "select", options: [...OPS], answer: OPS.indexOf(op) });

// ---------------------------------------------------------------------------
// Umformungen

/** Rechenbefehl hinter dem Strich: op mit Zahl oder Term */
export interface Cmd { op: OpS; p: Poly }

export const cmdN = (op: OpS, n: number | Q): Cmd => ({ op, p: [mo(n)] });
export const cmdT = (op: OpS, p: Poly): Cmd => ({ op, p });

export function applyCmd(side: Poly, c: Cmd): Poly {
  switch (c.op) {
    case "+": return pAdd(side, c.p);
    case "−": return pSub(side, c.p);
    case "·": return pMul(side, cst(c.p));
    case ":": return pDiv(side, cst(c.p));
  }
}

/** Anzeige „| − 7“, „| : (−8)“, „| − 3x“ */
export function cmdS(c: Cmd): string {
  const list = collect(c.p);
  const single = list.length === 1;
  const body = ps(list);
  const needParen = !single || list[0].c.n < 0;
  return `| ${c.op} ${needParen ? `(${body})` : body}`;
}

export interface Eq { l: Poly; r: Poly }
export const eqS = (e: Eq, sty: "dec" | "frac" = "dec") => `${ps(e.l, sty)} = ${ps(e.r, sty)}`;
export const eqApply = (e: Eq, c: Cmd): Eq => ({ l: applyCmd(e.l, c), r: applyCmd(e.r, c) });

/** Zeile einer Umformungskette: linke Seite | = | rechte Seite | Befehl (Befehl als „| − 7“, „| · “ + Lücke oder Auswahl) */
export const chainRow = (l: Inline[], r: Inline[], cmd: Inline[] = [""]): Inline[][] => [l, ["="], r, cmd];

export interface ChainOpts {
  /** Zeilennummern „(1)“, „(2)“ … vor den Zeilen */
  labels?: boolean;
  /** benannte Stellen (\mk): nach dem 2. Fehlversuch mit MistakeDetail.mark = id Koralle markiert */
  mark?: { row: number; side: "l" | "r"; id: string }[];
  /** Fehlerstellen (\err, Koralle) – nur für Lösungswege, nie in Schritten mit Lücken */
  err?: { row: number; side: "l" | "r" }[];
  align?: "left";
}

/** Befehls-Zelle → TeX: „| − 7“ → \cmd{-}{7}; „| · “ + Zahlenlücke → \cmd{\cdot}{\slot}; Auswahl-Lücke leise hinter die Kette */
function cmdCell(parts: readonly Inline[]): TexArg | undefined {
  const list = parts.filter((part) => part !== "");
  if (!list.length) return undefined;
  const [first, ...rest] = list;
  const match = typeof first === "string" ? first.match(/^\s*\|\s*([+−\-·:])\s*([\s\S]*)$/) : null;
  if (match) return join([`\\cmd{${opTex(match[1])}}{`, inlineToTex([match[2], ...rest]), "}"], "");
  return join(["\\class{mm-cmd}{", inlineToTex(list), "}"], "");
}

/**
 * Umformungskette als Formel (MathML): ausgerichtete „=“, Rechenbefehl hinter dem Strich, Lücken in der Formel.
 * rows aus chainRow (Zellen als Inline-Listen wie bisher: Text „1,5a + 0,2“, Brüche, Term-/Zahl-/Auswahl-Lücken).
 */
export function chain(rows: Inline[][][], opts: ChainOpts = {}): MathContent {
  return chainTex(rows.map((row, index) => {
    const side = (cell: Inline[], which: "l" | "r"): TexArg => {
      let tex: TexArg = inlineToTex(cell);
      if (opts.err?.some((e) => e.row === index && e.side === which)) tex = join(["\\err{", tex, "}"], "");
      const mk = opts.mark?.find((e) => e.row === index && e.side === which);
      if (mk) tex = join([`\\mk{${mk.id}}{`, tex, "}"], "");
      return tex;
    };
    return { l: side(row[0], "l"), r: side(row[2], "r"), cmd: cmdCell(row[3] ?? []), label: opts.labels ? `(${index + 1})` : undefined };
  }), opts.align ? { align: opts.align } : {});
}

// ---------------------------------------------------------------------------
// Lösungswege mit Formeln (echte Brüche, ausgerichtete Ketten)

/** Seite als TeX (Brüche als echte Brüche: ¼a statt „1/4a“) */
export const polyTex = (p: Poly, sty: "dec" | "frac" = "dec"): string => inlineToTex(pi(p, sty)).tex;
export const eqTex = (e: Eq, sty: "dec" | "frac" = "dec") => `${polyTex(e.l, sty)} = ${polyTex(e.r, sty)}`;

/** Betrag des Befehls als TeX (mit Klammer, wenn negativ oder mehrgliedrig) */
function amountTex(c: Cmd, sty: "dec" | "frac", bare = false): string {
  const list = collect(c.p);
  const body = polyTex(list, sty);
  return !bare && (list.length > 1 || (list[0]?.c.n ?? 0) < 0) ? `(${body})` : body;
}

/** Rechenbefehl für chainTex: [op, x] */
export const cmdPair = (c: Cmd, sty: "dec" | "frac" = "dec"): [string, string] => [opTex(c.op), amountTex(c, sty)];

/** eine Seite mit angewendetem Befehl, noch nicht zusammengefasst: „1,5a + 0,2 − 0,2“, „\frac{−8x}{−8}“, „4 · (…)“ */
function appliedTex(side: Poly, c: Cmd, sty: "dec" | "frac"): string {
  const s = polyTex(side, sty);
  const many = side.filter((t) => t.c.n !== 0).length > 1;
  switch (c.op) {
    case "+": return `${s} + ${amountTex(c, sty)}`;
    case "−": return `${s} - ${amountTex(c, sty)}`;
    case "·": return `${amountTex(c, sty)} \\cdot ${many || s.startsWith("-") ? `\\left(${s}\\right)` : s}`;
    case ":": return `\\frac{${s}}{${amountTex(c, sty, true)}}`;
  }
}

/** jedes Glied einzeln mal k: „6 · ⅔a − 6 · ⅙“ */
function distributedTex(side: Poly, c: Cmd, sty: "dec" | "frac"): string {
  const k = amountTex(c, sty);
  return side.filter((t) => t.c.n !== 0).map((t, i) => {
    const a = Q(Math.abs(t.c.n), t.c.d);
    const sign = t.c.n < 0 ? "-" : i === 0 ? "" : "+";
    return `${sign} ${k} \\cdot ${polyTex([{ c: a, v: t.v }], sty)}`;
  }).join(" ").trim();
}

/** Satz zum Rechenbefehl; Terme und Brüche als Formel, reine Dezimal-/ganze Zahlen als Text (gleiche Schrift wie der Satz) */
export function cmdSentence(c: Cmd, sty: "dec" | "frac" = "dec"): string {
  const list = collect(c.p);
  const plain = list.length === 1 && !list[0].v && (isInt(list[0].c) || (sty === "dec" && places(list[0].c) !== null));
  const a = plain ? par(list[0].c) : `$${amountTex(c, sty, true)}$`;
  switch (c.op) {
    case "+": return `Ich addiere ${a} auf beiden Seiten.`;
    case "−": return `Ich subtrahiere ${a} auf beiden Seiten.`;
    case "·": return `Ich multipliziere beide Seiten mit ${a}.`;
    case ":": return `Ich teile beide Seiten durch ${a}.`;
  }
}

const aloneVar = (p: Poly, v: string) => { const q = collect(p); return q.length === 1 && q[0].v === v && q[0].c.n === 1 && q[0].c.d === 1; };
const onlyNum = (p: Poly) => collect(p).every((t) => !t.v);
const hasVar = (p: Poly, v: string) => collect(p).some((t) => t.v === v);
const hasFrac = (e: Eq) => [...e.l, ...e.r].some((t) => !isInt(t.c));

/** Wozu der Befehl gut ist (ein Satz, ohne das Ergebnis vorwegzunehmen) */
function purposeSentence(e: Eq, c: Cmd, v: string): string {
  const next = eqApply(e, c);
  if ((aloneVar(next.l, v) && onlyNum(next.r)) || (aloneVar(next.r, v) && onlyNum(next.l))) return `Dann steht $${v}$ allein auf einer Seite.`;
  if (c.op === "·" && hasFrac(e) && !hasFrac(next)) return "Dann stehen keine Brüche mehr in der Gleichung.";
  if ((c.op === "+" || c.op === "−") && collect(c.p).some((t) => t.v)) return hasVar(next.l, v) !== hasVar(next.r, v) ? `Dann steht $${v}$ nur noch auf einer Seite.` : "";
  if (c.op === "+" || c.op === "−") {
    const varSide = hasVar(next.l, v) && !hasVar(next.r, v) ? next.l : hasVar(next.r, v) && !hasVar(next.l, v) ? next.r : null;
    if (varSide && collect(varSide).length === 1) return `Dann steht auf einer Seite nur noch das $${v}$-Glied.`;
  }
  return "";
}

/** Titel einer Umformung im Lösungsweg */
export function cmdTitle(c: Cmd, v: string): string {
  if (c.op === ":") return "Durch die Zahl vor " + v + " teilen";
  if (c.op === "·") return "Brüche beseitigen";
  return collect(c.p).some((t) => t.v) ? `${v}-Glieder auf eine Seite` : "Zahlen auf die andere Seite";
}

/**
 * Lösungsweg zu EINER Umformung e → e' mit dem Befehl c, zwei Zeilen:
 * 1. Rechenbefehl (warum dieser) – Formel: Zeile mit Befehl hinter dem Strich
 * 2. Beide Seiten umformen – Formel: Befehl auf beiden Seiten ausgeschrieben, darunter die zusammengefasste Zeile
 */
export function workedCmd(e: Eq, c: Cmd, v: string, sty: "dec" | "frac" = "dec"): WorkedLine[] {
  const next = eqApply(e, c);
  const k = cst(c.p);
  const how = c.op === ":" ? `Jedes Glied wird durch ${par(k)} geteilt – auf beiden Seiten.`
    : c.op === "·" ? `Jedes Glied wird mit ${par(k)} multipliziert – auch die Zahlen ohne $${v}$.`
      : "Links und rechts dieselbe Rechnung, dann fasse ich jede Seite zusammen.";
  const rows = [{ l: appliedTex(e.l, c, sty), r: appliedTex(e.r, c, sty) }];
  // beim Multiplizieren mehrgliedriger Seiten: jedes Glied einzeln mal k (Zwischenzeile, v. a. bei Brüchen)
  if (c.op === "·" && (e.l.length > 1 || e.r.length > 1)) rows.push({ l: distributedTex(e.l, c, sty), r: distributedTex(e.r, c, sty) });
  rows.push({ l: polyTex(next.l), r: polyTex(next.r) });
  return [
    { title: "Rechenbefehl wählen", text: `${cmdSentence(c, sty)} ${purposeSentence(e, c, v)}`.trim(), math: chainTex([{ l: polyTex(e.l, sty), r: polyTex(e.r, sty), cmd: cmdPair(c, sty) }]).tex },
    { title: "Beide Seiten umformen", text: how, math: chainTex(rows).tex },
  ];
}

/** Lösungsweg zu einer Umformung in EINER Zeile (Satz + Kette: Befehl, ausgeschrieben, zusammengefasst) */
export function workedCmdLine(e: Eq, c: Cmd, v: string, title: string, sty: "dec" | "frac" = "dec"): WorkedLine {
  const [first, second] = workedCmd(e, c, v, sty);
  const next = eqApply(e, c);
  return {
    title,
    text: `${first.text} ${second.text}`,
    math: chainTex([
      { l: polyTex(e.l, sty), r: polyTex(e.r, sty), cmd: cmdPair(c, sty) },
      { l: appliedTex(e.l, c, sty), r: appliedTex(e.r, c, sty) },
      { l: polyTex(next.l), r: polyTex(next.r) },
    ]).tex,
  };
}

/** ganze Umformungskette als Formel (für Lösungswege): e0 | c0, e1 | c1, …, Ergebnis */
export function chainOf(e0: Eq, cmds: readonly Cmd[], sty: "dec" | "frac" = "dec"): { eqs: Eq[]; tex: string } {
  const eqs: Eq[] = [e0];
  for (const c of cmds) eqs.push(eqApply(eqs[eqs.length - 1], c));
  const tex = chainTex(eqs.map((e, i) => ({ l: polyTex(e.l, i === 0 ? sty : "dec"), r: polyTex(e.r, i === 0 ? sty : "dec"), cmd: i < cmds.length ? cmdPair(cmds[i]) : undefined }))).tex;
  return { eqs, tex };
}

/** Lösungsweg „ganze Gleichung lösen“: je Umformung eine Zeile (Satz + zwei Zeilen der Kette), am Ende die Probe */
export function workedSolve(e0: Eq, cmds: readonly Cmd[], v: string, sty: "dec" | "frac" = "dec"): WorkedLine[] {
  const { eqs } = chainOf(e0, cmds, sty);
  const lines: WorkedLine[] = cmds.map((c, i) => ({
    title: cmdTitle(c, v),
    text: `${cmdSentence(c, i === 0 ? sty : "dec")} ${purposeSentence(eqs[i], c, v)}`.trim(),
    math: chainTex([{ l: polyTex(eqs[i].l, i === 0 ? sty : "dec"), r: polyTex(eqs[i].r, i === 0 ? sty : "dec"), cmd: cmdPair(c, i === 0 ? sty : "dec") }, { l: polyTex(eqs[i + 1].l), r: polyTex(eqs[i + 1].r) }]).tex,
  }));
  const last = eqs[eqs.length - 1];
  const solved = aloneVar(last.l, v) && onlyNum(last.r) ? last.r : aloneVar(last.r, v) && onlyNum(last.l) ? last.l : null;
  if (solved) {
    const x = cst(solved);
    const lv = pEval(e0.l, { [v]: x });
    const rv = pEval(e0.r, { [v]: x });
    lines.push({
      title: "Probe",
      text: `Probe mit $${v} = ${polyTex([mo(x)])}$: Die linke Seite der Gleichung ergibt $${polyTex([mo(lv)])}$, die rechte Seite $${polyTex([mo(rv)])}$ – beide Seiten stimmen überein.`,
      calc: [`${v} = ${qs(x)}`, `linke Seite = ${qs(lv)}`, `rechte Seite = ${qs(rv)}`],
    });
  }
  return lines;
}

/** Ziel des Schritts in einem Satz – für die Anmerkung „Richtig umgeformt, aber nicht zielführend“ (MathContent.detour) */
export function detourOf(e: Eq, c: Cmd, v: string): NonNullable<MathContent["detour"]> {
  const next = eqApply(e, c);
  const xLeft = coef(next.l, v).n !== 0;
  const goal = c.op === ":" ? `soll ${v} allein stehen.`
    : c.op === "·" ? "sollen alle Nenner verschwinden."
    : collect(c.p).some((t) => t.v) ? `sollst du die ${v}-Glieder auf die ${xLeft ? "linke" : "rechte"} Seite bringen. Dafür muss das ${v}-Glied ${xLeft ? "rechts" : "links"} verschwinden.`
    : `sollst du die Zahlen ohne ${v} auf die ${xLeft ? "rechte" : "linke"} Seite bringen. Dafür muss die ${qs(cst(xLeft ? e.l : e.r))} ${xLeft ? "links" : "rechts"} verschwinden.`;
  return { eq: eqS(e), v, goal, ...(c.op === "·" ? { clear: true } : {}) };
}

/** Befehle, die eine lineare Gleichung lösen: v-Glieder auf die Seite mit dem größeren Koeffizienten, Zahlen auf die andere, teilen */
export function solveCmds(e: Eq, v: string): Cmd[] {
  const cmds: Cmd[] = [];
  let cur = e;
  const a = coef(cur.l, v), c = coef(cur.r, v);
  const keepLeft = c.n === 0 || val(a) - val(c) > 0 || (a.n !== 0 && val(a) === val(c));
  const other = keepLeft ? c : a;
  if (other.n !== 0) { const cmd = cmdT(other.n > 0 ? "−" : "+", [mo(Q(Math.abs(other.n), other.d), v)]); cmds.push(cmd); cur = eqApply(cur, cmd); }
  const k = cst(keepLeft ? cur.l : cur.r);
  if (k.n !== 0) { const cmd = cmdN(k.n > 0 ? "−" : "+", Q(Math.abs(k.n), k.d)); cmds.push(cmd); cur = eqApply(cur, cmd); }
  const f = coef(keepLeft ? cur.l : cur.r, v);
  if (f.n !== 0 && !(f.n === 1 && f.d === 1)) cmds.push(cmdN(":", f));
  return cmds;
}

const eqKey = (e: Eq) => `${ps(collect(e.l))}=${ps(collect(e.r))}`;

/**
 * Rechenbefehl als Auswahl ganzer Befehle („| − 5a“, „| + 5a“, „| : 5“ …). Ablenker sind typische Fehler; kein Ablenker
 * hat dieselbe Wirkung auf die Gleichung wie der richtige Befehl (also nie „| : 0,5“ neben „| · 2“).
 */
export function cmdChoice(c: Cmd, e: Eq, v: string, rng: Rng): SelectGap {
  const target = eqKey(eqApply(e, c));
  const list = collect(c.p);
  const k = cst(list);
  const hasVar = list.some((t) => t.v);
  const flip: Record<OpS, OpS> = { "+": "−", "−": "+", "·": ":", ":": "·" };
  const cands: Cmd[] = [{ op: flip[c.op], p: list }];
  if (c.op === "+" || c.op === "−") {
    if (hasVar) {
      const a = coef(list, v);
      const others = [coef(e.l, v), coef(e.r, v)].filter((q) => q.n !== 0 && !(q.n === a.n && q.d === a.d)).map((q) => Q(Math.abs(q.n), q.d));
      for (const q of others) cands.push({ op: c.op, p: [mo(q, v)] });
      cands.push({ op: c.op, p: [mo(a)] }, { op: ":", p: [mo(a)] });
    } else {
      const consts = [cst(e.l), cst(e.r)].filter((q) => q.n !== 0).map((q) => Q(Math.abs(q.n), q.d));
      for (const q of consts) cands.push({ op: c.op, p: [mo(q)] }, { op: flip[c.op], p: [mo(q)] });
      cands.push({ op: ":", p: [mo(k)] });
    }
  } else {
    cands.push({ op: c.op, p: [mo(neg(k))] }, { op: flip[c.op], p: [mo(neg(k))] }, { op: k.n > 0 ? "−" : "+", p: [mo(Q(Math.abs(k.n), k.d))] });
  }
  cands.push({ op: c.op, p: [mo(add(k, Q(1)))] }, { op: "−", p: [mo(1, v)] });
  const right = cmdS(c);
  const seen = new Set<string>([right]);
  const wrong: string[] = [];
  for (const d of cands) {
    const sd = cmdS(d);
    if (seen.has(sd)) continue;
    const dp = collect(d.p);
    if ((d.op === "·" || d.op === ":") && (dp.some((t) => t.v) || cst(dp).n === 0)) continue;
    if (eqKey(eqApply(e, d)) === target) continue;
    seen.add(sd);
    wrong.push(sd);
    if (wrong.length === 3) break;
  }
  const opts = shuffle(rng, [right, ...wrong]);
  const flipS = cmdS(cands[0]);
  const next = "Überlege, welches Glied verschwinden soll, und rechne auf beiden Seiten das Gegenteil davon.";
  const mistakes: { option: number; message: string; next: string }[] = opts.includes(flipS) && flipS !== right ? [{ option: opts.indexOf(flipS), message: "Prüfe das Rechenzeichen: Welche Rechnung macht rückgängig, was in der Gleichung steht?", next }] : [];
  // übrige Ablenker: konkreter Hinweis statt „Prüfe diese Auswahl“ (verrät die Lösung nicht)
  opts.forEach((option, index) => {
    if (option === right || mistakes.some((m) => m.option === index)) return;
    mistakes.push({ option: index, message: "Rechne diesen Befehl auf beiden Seiten im Kopf aus: Verschwindet dann das störende Glied?", next });
  });
  return { gap: "select", options: opts, answer: opts.indexOf(right), ...(mistakes.length ? { mistakes } : {}) };
}

/**
 * Rechenbefehl als Felder statt Auswahl: Rechenzeichen wählen + Zahl (bzw. Term mit Variable) eingeben.
 * Hinweise: gegenteiliges Rechenzeichen, andere Zahl bzw. anderes Glied aus der Gleichung, fehlendes Vorzeichen.
 */
export function cmdFields(c: Cmd, e: Eq, v: string): Inline[] {
  const list = collect(c.p);
  const k = cst(list);
  const flip: Record<OpS, OpS> = { "+": "−", "−": "+", "·": ":", ":": "·" };
  const additive = c.op === "+" || c.op === "−";
  const opGap = selH([...OPS], OPS.indexOf(c.op), (option) => option === flip[c.op]
    ? "Prüfe das Rechenzeichen: Welche Rechnung macht rückgängig, was in der Gleichung steht?"
    : additive
      ? "Hier wird nicht multipliziert oder geteilt: Ein Glied verschwindet, indem man es auf beiden Seiten abzieht oder addiert."
      : "Vergleiche die Zahl vor der Variablen in beiden Zeilen: Sie hat sich durch Multiplizieren oder Teilen verändert, nicht durch Addieren oder Subtrahieren.");
  let operand: Inline;
  if (list.some((t) => t.v)) {
    const a = coef(list, v);
    const others = [coef(e.l, v), coef(e.r, v)].filter((q) => q.n !== 0 && !(Math.abs(q.n) === Math.abs(a.n) && q.d === a.d));
    operand = tg(pt(list.map((t) => ({ c: Q(Math.abs(t.c.n), t.c.d), v: t.v }))), { vars: [v], width: 4, mistakes: others.map((q) => ({ term: pt([mo(Q(Math.abs(q.n), q.d), v)]), message: `Welches ${v}-Glied soll verschwinden? Vergleiche die beiden Zeilen.` })) });
  } else {
    const consts = [cst(e.l), cst(e.r)].filter((q) => q.n !== 0).map((q) => val(q));
    const mistakes = additive
      ? [...consts.flatMap((q) => [Math.abs(q)].map((value) => ({ value, message: "Vergleiche die beiden Zeilen: Welche Zahl ist verschwunden?" }))), { value: -val(k), message: `Mit dem Vorzeichen zusammen wäre ${c.op === "+" ? "−" : "+"} (${qs(Q(-k.n, k.d))}) gleichwertig. Gefragt ist aber der einfachste Befehl: die Zahl ohne Vorzeichen.` }]
      : [
        { value: -val(k), message: "Achte auf das Vorzeichen der Zahl: Durch welche Zahl wurde geteilt bzw. mit welcher multipliziert?" },
        // gleichwertig nur mit Zeichen UND Zahl zusammen (· 0,2 statt : 5): Hinweis am Zahlfeld
        ...(isInt(k) && places(Q(k.d, k.n)) !== null ? [{ value: val(Q(k.d, k.n)), message: `Diese Zahl gehört zu ${c.op === ":" ? "·" : ":"} ${qs(Q(k.d, k.n))} – zusammen mit dem Zeichen wäre das gleichwertig. Gefragt ist aber der einfachste Befehl: die ganze Zahl aus der Gleichung.` }] : []),
      ];
    operand = num(val(k), { signed: true, width: 3, ...(isInt(k) ? {} : { decimal: true }), mistakes });
  }
  return ["| ", opGap, " ", operand];
}

// ---------------------------------------------------------------------------
// Verschiedenes

export const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft) => ({ id, levels, generate });

/**
 * Umformungskette statt „x = ☐“ (Rückmeldung 10/2026: Zeile für Zeile umformen statt das Ergebnis in einem Schritt):
 * Stufe 1 Befehl wählen, 2 Befehl tippen, 3 Befehl und Zeile tippen. keyAs = bisheriger Inhalt des Schritts – der
 * Fingerabdruck (taskKey, Übungsstatistik) bleibt so gleich; die Anweisung des Schritts bleibt ebenfalls.
 */
export const eqChain = (start: string, level: Level, keyAs: Content[], extra: Partial<Pick<EqChain, "decimals" | "frac">> = {}): EqChain =>
  ({ t: "eqchain", start, input: level === 1 ? "choose" : level === 2 ? "op" : "line", keyAs, ...extra });

/** bis zu 500 Versuche, bis fn etwas liefert */
export function retry<T>(fn: () => T | null | undefined | false): T {
  for (let i = 0; i < 500; i++) {
    const out = fn();
    if (out !== null && out !== undefined && out !== false) return out;
  }
  throw new Error("kein passender Zufallswert gefunden");
}

/** Zahl als Text mit Klammer, falls negativ (für Einsetzen) */
export const par = (q: Q, sty: "dec" | "frac" = "dec") => (q.n < 0 ? `(${qs(q, sty)})` : qs(q, sty));

/** Zahl als Inline mit Klammer, falls negativ, Brüche als FracInline */
export const parI = (q: Q, sty: "dec" | "frac" = "dec"): Inline[] => qi(q, sty, true);

export const qn = (n: number) => Q(Math.round(n * 10000), 10000);
export { sub as qsub };
