// Helfer für Klasse 8, Kapitel 1 „Gleichungen (Wiederholung)“ (wdh-*).
// Baut auf util-f7-k7 auf. Einige kleine Helfer aus f7-k7-gleichungen.ts sind dort nicht exportiert (Umformungskette in
// Schritten, Sonderfall-Gleichungen); sie stehen hier als eigene Fassung, damit Klasse 7 unverändert bleibt.

import type { FigureItem, Level, NumberGap, Rng, SelectGap, Step, TermGap, Inline, WorkedLine } from "../types";
import { f7GleichungenBlocks } from "./f7-k7-gleichungen";
import {
  add, applyCmd, chain, chainRow, cmdChoice, cmdN, cmdS, cmdSentence, type Cmd, coef, collect, cst, type Draft, type Eq, eqApply, eqS, gq, isInt,
  mo, mul, type Mono, num as baseNum, pEval, pi, pick, type Poly, polyTex, ps, pt, Q, qi, qs, randInt, retry, selH, shuffle, side, step, sub, text, val,
  workedCmd, chainOf, coin, detourOf, type Q as QT, cmdT, places,
} from "./util-f7-k7";

export const ALL: Level[] = [1, 2, 3];

/** Zahlenlücke – immer mit Minus-Taste, damit die Taste das Vorzeichen nicht verrät */
export const num = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => baseNum(answer, { signed: true, ...extra });

/** Namen (alle aus src/content/names.ts) */
export const NAMES_F = ["Lea", "Mia", "Emma", "Hanna", "Lina", "Aylin", "Nele", "Greta", "Karla", "Ida", "Frieda", "Zoe", "Maja", "Paula"];
export const NAMES_M = ["Tim", "Ole", "Finn", "Jonas", "Paul", "Noah", "Ben", "Mats", "Yusuf", "Levi", "Emil", "Theo", "Anton", "Luca"];
export const NAMES = [...NAMES_F, ...NAMES_M];

/** Generator eines Klasse-7-Blocks (Kapitel 7) – für die Wiederholung in Klasse 8 */
export function k7(id: string): (level: Level, rng: Rng) => Draft {
  const def = f7GleichungenBlocks.find((b) => b.id === id);
  if (!def) throw new Error("Klasse-7-Block fehlt: " + id);
  return (level, rng) => def.generate(level, rng) as Draft;
}

export const nz = (rng: Rng, lo: number, hi: number) => { let v = 0; while (v === 0) v = randInt(rng, lo, hi); return v; };
export const euro = (x: number) => x.toFixed(2).replace(".", ",") + " €";
/** Zahl deutsch mit Komma (ohne Rundungsartefakte) */
export const dec = (x: number) => qs(Q(Math.round(x * 10000), 10000));
/** Zahl mit Klammer, falls negativ */
export const pn = (x: number) => (x < 0 ? `(${dec(x)})` : dec(x));
/** Zahl mit Rechenzeichen als Summand: „ + 3“, „ − 3“ */
export const sn = (x: number) => (x < 0 ? ` − ${dec(-x)}` : ` + ${dec(x)}`);
export const gcdN = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdN(b, a % b));
export const lcm = (a: number, b: number): number => Math.abs(a * b) / gcdN(a, b);
/** Genitiv eines Namens: „Lenas“, aber „Jonas’“ */
export const gen = (name: string) => (/[sxzß]$/.test(name) ? name + "’" : name + "s");
/** k·v mit weggelassener 1 */
export const kv = (k: number, v: string) => (k === 1 ? v : k === -1 ? "−" + v : `${k < 0 ? "−" + dec(-k) : dec(k)}${v}`);

// ---------------------------------------------------------------------------
// Umformungsketten in Schritten (wie in Klasse 7)

const INV: Record<Cmd["op"], Cmd["op"]> = { "+": "−", "−": "+", "·": ":", ":": "·" };
const oppCmd = (c: Cmd): Cmd => ({ op: INV[c.op], p: c.p });

export const withWorked = (s: Step, worked: WorkedLine[]): Step => ({ ...s, worked });

/** Fehlerhinweise einer Lücke auf eine Zeile des Lösungswegs zeigen lassen */
export function atRow<G extends SelectGap | TermGap | NumberGap>(gap: G, row: number): G {
  if (gap.mistakes) (gap as { mistakes: { row?: number }[] }).mistakes = gap.mistakes.map((mistake) => ({ ...mistake, row }));
  return gap;
}

function sideAfter(prev: Poly, c: Cmd, v: string, other: Poly, row: number): TermGap {
  const now = applyCmd(prev, c);
  const mis = [
    { term: pt(prev), message: "Wende die Umformung auf beide Seiten an." },
    { term: pt(applyCmd(prev, oppCmd(c))), message: `Achte auf das Rechenzeichen hinter dem Strich: ${cmdS(c)}.` },
    { term: pt(applyCmd(other, c)), message: "Das gehört auf die andere Seite. Schreibe links, was aus der linken Seite wird." },
  ];
  return atRow(side(now, v, mis), row);
}

function nextRow(prev: Eq, c: Cmd, v: string, row: number): Inline[][] {
  const now = eqApply(prev, c);
  const alone = (p: Poly) => { const q = collect(p); return q.length === 1 && q[0].v === v && q[0].c.n === 1 && q[0].c.d === 1; };
  const numOnly = (p: Poly) => collect(p).every((t) => !t.v);
  if ((alone(now.l) && numOnly(now.r)) || (alone(now.r) && numOnly(now.l))) {
    const [pv, ov] = alone(now.l) ? [prev.r, prev.l] : [prev.l, prev.r];
    const gap = sideAfter(pv, c, v, ov, row);
    const x = cst(applyCmd(pv, c));
    if (!isInt(x) && places(x) === null) {
      // Bruchlösung: gerundete Dezimalzahl nur als Anmerkung (kostet keinen Versuch)
      const cands = new Set<string>();
      for (let k = 1; k <= 5; k++) { cands.add(String(Math.round(val(x) * 10 ** k) / 10 ** k)); cands.add(String(Math.trunc(val(x) * 10 ** k) / 10 ** k)); }
      const extra = [...cands].map((term) => ({ term, message: "Gerundet stimmt das ungefähr – gib den genauen Wert als Bruch an.", remark: true, row }));
      gap.mistakes = [...(gap.mistakes ?? []), ...extra];
    }
    return chainRow([v], [gap]);
  }
  return chainRow([sideAfter(prev.l, c, v, prev.r, row)], [sideAfter(prev.r, c, v, prev.l, row)]);
}

export interface ChainStepSpec { instr: string; hint: string }

/** Umformungskette in Schritten: bisherige Zeilen, dann Befehl wählen und neue Zeile (zwei Termlücken) */
export function chainSteps(e0: Eq, cmds: Cmd[], specs: ChainStepSpec[], v: string, rng: Rng, typed = false): Step[] {
  const eqs: Eq[] = [e0];
  for (const c of cmds) eqs.push(eqApply(eqs[eqs.length - 1], c));
  const all = chainOf(e0, cmds).tex;
  return cmds.map((c, i) => {
    const rows: Inline[][][] = [];
    for (let j = 0; j < i; j++) rows.push(chainRow(pi(eqs[j].l), pi(eqs[j].r), [cmdS(cmds[j])]));
    const sel = atRow(cmdChoice(c, eqs[i], v, rng), 0);
    // Variable auf die andere Seite gebracht: nicht falsch gerechnet, nur gegen die Anweisung
    if (collect(c.p).some((t) => t.v)) {
      const keepSide = coef(eqs[i + 1].l, v).n !== 0 ? "linke" : "rechte";
      const a = coef(keepSide === "linke" ? eqs[i].l : eqs[i].r, v);
      const alt = cmdS(cmdT(a.n > 0 ? "−" : "+", [mo(Q(Math.abs(a.n), a.d), v)]));
      const idx = sel.options.indexOf(alt);
      if (idx >= 0 && sel.mistakes) sel.mistakes = sel.mistakes.map((m) => (m.option === idx ? { ...m, message: `Damit rechnest du richtig, aber dann steht ${v} auf der anderen Seite. Laut Anweisung soll ${v} auf die ${keepSide} Seite.` } : m));
    }
    // schwere Stufe: den Befehl hinter dem Strich TIPPEN statt wählen; der Schlüssel bleibt der der Auswahl-Fassung (keyAs)
    const picked = [...rows, chainRow(pi(eqs[i].l), pi(eqs[i].r), [sel]), nextRow(eqs[i], c, v, 1)];
    rows.push(chainRow(pi(eqs[i].l), pi(eqs[i].r), typed ? ["| ", cmdTyped(c, eqs[i], v, sel)] : [sel]));
    rows.push(nextRow(eqs[i], c, v, 1));
    const body = typed ? { ...chain(rows), keyAs: [chain(picked)], detour: detourOf(eqs[i], c, v) } : { ...chain(rows), detour: detourOf(eqs[i], c, v) };
    const built = withWorked({ ...step(specs[i].instr, [body], typed ? specs[i].hint + (c.op === ":" ? " Tippe den Befehl, etwa : 2." : ` Tippe den Befehl, etwa − 3${v}.`) : specs[i].hint, `${eqS(eqs[i])}  ${cmdS(c)}  →  ${eqS(eqs[i + 1])}`), ...(typed ? {} : { hintRetry: cmdSentence(c) }) }, workedCmd(eqs[i], c, v));
    return i === 0 ? { ...built, fullWay: { math: all, steps: cmds.length, title: "Umformungen" } } : built;
  });
}

/** Befehl als Tipp-Text („−0,8a“, „:2,2“, „+(x−1)“): +/− mit negativem Einzelglied zeigt das Gegenzeichen ohne Klammer */
function cmdTyping(c: Cmd): string {
  const list = collect(c.p);
  if ((c.op === "+" || c.op === "−") && list.length === 1 && list[0].c.n < 0) return (c.op === "+" ? "−" : "+") + ps([{ ...list[0], c: Q(-list[0].c.n, list[0].c.d) }]);
  return cmdS(c).slice(2).replace(/\s/g, "");
}

/** Getippter Rechenbefehl statt Auswahl (TermGap mit cmd): Fehlerhinweise der Auswahl-Ablenker werden zu Hinweisen auf getippte Befehle */
function cmdTyped(c: Cmd, e: Eq, v: string, sel: SelectGap): TermGap {
  const mistakes = (sel.mistakes ?? []).map(({ option, ...rest }) => ({ term: sel.options[option].replace(/^\|\s*/, "").replace(/\s/g, ""), ...rest }));
  const gap: TermGap = { gap: "term", answer: cmdTyping(c), vars: [v], cmd: { eq: eqS(e), v }, width: 9 };
  if (mistakes.length) gap.mistakes = mistakes;
  return atRow(gap, 0);
}

/** Anweisung und Tipp passend zum Rechenbefehl; e = Gleichung vor dem Befehl (die Seite wird genannt) */
export function specFor(c: Cmd, v: string, e: Eq, fracResult = false): ChainStepSpec {
  const next = eqApply(e, c);
  const xLeft = coef(next.l, v).n !== 0;
  if (c.op === ":") return { instr: fracResult ? `Löse nach ${v} auf. Gib ${v} als gekürzten Bruch an.` : `Löse nach ${v} auf.`, hint: `In ${eqS(e)}: Durch welche Zahl teilst du beide Seiten, damit nur noch ${v} übrig bleibt?` };
  if (c.op === "·") return { instr: "Multipliziere, sodass keine Brüche mehr vorkommen.", hint: `In ${eqS(e)}: Mit welcher Zahl verschwinden alle Nenner?` };
  if (collect(c.p).some((t) => t.v)) return { instr: `Bringe alle ${v}-Glieder auf die ${xLeft ? "linke" : "rechte"} Seite.`, hint: `In ${eqS(e)}: Welche Umformung lässt das ${v}-Glied auf der ${xLeft ? "rechten" : "linken"} Seite verschwinden?` };
  return { instr: `Bringe die Zahlen ohne ${v} auf die ${xLeft ? "rechte" : "linke"} Seite.`, hint: `In ${eqS(e)}: Welche Umformung lässt die Zahl auf der Seite mit ${v} verschwinden?` };
}

/** Befehle wie solveCmds, aber die Variable bleibt stets links (Heftschreibweise „x = …“) */
export function solveCmdsLeft(e: Eq, v: string): Cmd[] {
  const cmds: Cmd[] = [];
  let cur = e;
  const right = coef(cur.r, v);
  if (right.n !== 0) { const cmd = cmdT(right.n > 0 ? "−" : "+", [mo(Q(Math.abs(right.n), right.d), v)]); cmds.push(cmd); cur = eqApply(cur, cmd); }
  const leftConst = cst(cur.l);
  if (leftConst.n !== 0) { const cmd = cmdN(leftConst.n > 0 ? "−" : "+", Q(Math.abs(leftConst.n), leftConst.d)); cmds.push(cmd); cur = eqApply(cur, cmd); }
  const f = coef(cur.l, v);
  if (f.n !== 0 && !(f.n === 1 && f.d === 1)) cmds.push(cmdN(":", f));
  return cmds;
}

/** Probe bei einer Bruchlösung: beide Seiten berechnen (Zähler/Nenner-Felder), vergleichen, Aussage (Regel 2.3) */
export function probeStepFrac(e: Eq, v: string, x: QT, which = "ursprüngliche"): Step {
  const lv = pEval(e.l, { [v]: x });
  const rv = pEval(e.r, { [v]: x });
  const tex = polyTex([mo(x)], "frac");
  const subst = (p: Poly): Inline[] => {
    const out: Inline[] = [];
    p.filter((t) => t.c.n !== 0).forEach((t, i) => {
      const sign = i === 0 ? (t.c.n < 0 ? "−" : "") : t.c.n < 0 ? " − " : " + ";
      const a = Q(Math.abs(t.c.n), t.c.d);
      if (!t.v) { out.push(sign + qs(a, "dec")); return; }
      if (a.n === 1 && a.d === 1) { out.push(sign, ...qi(x, "frac", true)); return; }
      out.push(sign + qs(a, "dec") + " · ", ...qi(x, "frac", true));
    });
    return out;
  };
  const same = lv.n === rv.n && lv.d === rv.d;
  return {
    instruction: `Mache die Probe: Setze $${v} = ${tex}$ in die ${which} Gleichung ein und berechne beide Seiten.`,
    content: [
      text("Linke Seite: ", ...subst(e.l), " = ", ...gq(lv, "frac")),
      text("Rechte Seite: ", ...subst(e.r), " = ", ...gq(rv, "frac")),
      text(`Vergleiche die beiden Werte: Für $${v} = ${tex}$ sind sie `, selH(["gleich", "verschieden"], same ? 0 : 1, () => "Bringe beide Brüche auf denselben Nenner und vergleiche die Zähler: Sind sie gleich oder verschieden?"), "."),
    ],
    hint: `Setze $${v} = ${tex}$ an jeder Stelle für ${v} ein – negative Zahlen in Klammern. Berechne beide Seiten und vergleiche die gekürzten Brüche.`,
    explanation: same
      ? `Linke und rechte Seite ergeben beide ${qs(lv, "frac")}. Die Aussage ist wahr – ${v} = ${qs(x, "frac")} ist die Lösung.`
      : `Die Seiten ergeben ${qs(lv, "frac")} und ${qs(rv, "frac")}. Die Probe zeigt einen Rechenfehler.`,
    worked: [
      { title: "Probe einsetzen", text: `Ich setze $${v} = ${tex}$ in die Gleichung ein.`, calc: [`${v} = ${qs(x, "frac")}`] },
      { title: "Beide Seiten berechnen", text: `Die linke Seite ergibt $${polyTex([mo(lv)], "frac")}$, die rechte Seite ergibt $${polyTex([mo(rv)], "frac")}$.`, calc: [`linke Seite = ${qs(lv, "frac")}`, `rechte Seite = ${qs(rv, "frac")}`] },
      { title: "Seiten vergleichen", text: same ? `Beide Seiten haben denselben Wert. Deshalb löst $${v} = ${tex}$ die Gleichung.` : `Die Werte sind verschieden; die Probe deckt einen Rechenfehler auf.`, calc: [`${qs(lv, "frac")} ${same ? "=" : "≠"} ${qs(rv, "frac")}`] },
    ],
  };
}

// ---------------------------------------------------------------------------
// Sonderfälle

export type Fall = 0 | 1 | 2; // 0 keine, 1 genau eine, 2 unendlich viele Lösungen

/** Gleichungsseiten zu einem Fall (zusammengefasst) */
export function fallPolys(rng: Rng, fall: Fall, v: string): { L: Poly; R: Poly; x?: QT } {
  return retry(() => {
    const a = nz(rng, -6, 9), b = nz(rng, -12, 12);
    const L: Poly = [mo(a, v), mo(b)];
    if (fall === 2) return { L, R: [...L] };
    if (fall === 0) { const d = nz(rng, -12, 12); return d === b ? null : { L, R: [mo(a, v), mo(d)] }; }
    const c = nz(rng, -6, 9);
    if (c === a) return null;
    const x = Q(nz(rng, -9, 9));
    const d = sub(add(mul(Q(a), x), Q(b)), mul(Q(c), x));
    if (Math.abs(val(d)) > 25) return null;
    return { L, R: [mo(c, v), mo(d)], x };
  });
}

/** Anzeige eines Terms (gleichwertig zu p): 1 = direkt, 2 = aufgeteilt, 3 = mit Klammer */
export function disguise(rng: Rng, p: Poly, v: string, level: Level): string {
  const q = collect(p);
  if (level === 1) return ps(coin(rng, 0.3) ? [...q].reverse() : q);
  if (level === 2) {
    const out: Mono[] = [];
    for (const t of q) {
      const part = nz(rng, -5, 8);
      if (val(t.c) === part || coin(rng, 0.3)) out.push(t);
      else out.push(mo(part, t.v), mo(sub(t.c, Q(part)), t.v));
    }
    if (out.length === q.length) { const t = q[0]; out.splice(0, 1, mo(val(t.c) + 2, t.v), mo(-2, t.v)); }
    const sorted = shuffle(rng, out).sort((s, t) => (s.c.n < 0 ? 1 : 0) - (t.c.n < 0 ? 1 : 0));
    return ps(sorted);
  }
  const k = pick(rng, [2, 3, 4, -2]);
  const a = coef(q, v), b = cst(q);
  const m = Math.round(val(a) / k) || 1, n = Math.round(val(b) / k) || 1;
  const inner = [mo(m, v), mo(n)];
  const rest = collect([mo(sub(a, Q(k * m)), v), mo(sub(b, Q(k * n)))]);
  const br = k < 0 ? `−${-k}(${ps(inner)})` : `${k}(${ps(inner)})`;
  if (!rest.length) return br;
  const rs = ps(rest);
  return k < 0 ? `${rs} − ${-k}(${ps(inner)})` : rs.startsWith("−") ? `${br} − ${rs.slice(1)}` : `${br} + ${rs}`;
}

/** Lösungsweg „2x = 6, also x = 3“ (x-Glied auf der Seite mit positivem Koeffizienten) */
export function reducedExpl(L: Poly, R: Poly, v: string, x: QT): string {
  const k = sub(coef(L, v), coef(R, v));
  const m = sub(cst(R), cst(L));
  const red = k.n > 0 ? eqS({ l: [mo(k, v)], r: [mo(m)] }) : eqS({ l: [mo(Q(-m.n, m.d))], r: [mo(Q(-k.n, k.d), v)] });
  return Math.abs(k.n) === 1 && k.d === 1 ? red : `${red}, also ${v} = ${qs(x, isInt(x) ? "dec" : "frac")}`;
}

// ---------------------------------------------------------------------------
// Figuren

export const seg = (x1: number, y1: number, x2: number, y2: number): FigureItem => ({ k: "segment", from: [x1, y1], to: [x2, y2] });
export const dot = (x: number, y: number): FigureItem => ({ k: "circle", center: [x, y], r: 0.32, fill: true, color: "accent" });

// ---------------------------------------------------------------------------
// Terme aus Klammern

/** ein Stück eines Terms: Zahl · (innerer Term) bzw. einzelnes Glied */
export type Piece = { k: number; inner: Poly } | { mono: Mono };

/** Anzeige eines Terms aus Stücken: „3(x − 2) − 2(4 − x)“, „5x − (2x − 6)“ */
export function piecesShow(list: Piece[]): string {
  return list.map((p, i) => {
    if ("mono" in p) {
      const s = ps([p.mono]);
      if (i === 0) return s;
      return s.startsWith("−") ? ` − ${s.slice(1)}` : ` + ${s}`;
    }
    const inner = `(${ps(p.inner)})`;
    const a = Math.abs(p.k);
    const body = (a === 1 ? "" : dec(a)) + inner;
    if (i === 0) return (p.k < 0 ? "−" : "") + body;
    return p.k < 0 ? ` − ${body}` : ` + ${body}`;
  }).join("");
}

/** ausmultipliziert und zusammengefasst */
export const piecesPoly = (list: Piece[]): Poly => collect(list.flatMap((p) => ("mono" in p ? [p.mono] : p.inner.map((t) => ({ c: mul(t.c, Q(p.k)), v: t.v })))));

/** typische Fehler: nur das erste Glied der Klammer multipliziert bzw. beim Minus nur das erste Vorzeichen gedreht */
export function piecesWrong(list: Piece[]): { poly: Poly; message: string }[] {
  const out: { poly: Poly; message: string }[] = [];
  list.forEach((p, idx) => {
    if ("mono" in p || p.inner.length < 2) return;
    const wrong = list.map((q, j) => {
      if (j !== idx || "mono" in q) return q;
      return { mono: mo(0) } as Piece;
    });
    const firstOnly: Mono[] = p.inner.map((t, ti) => (ti === 0 ? { c: mul(t.c, Q(p.k)), v: t.v } : Math.abs(p.k) === 1 ? t : { c: t.c, v: t.v }));
    const signFirst: Mono[] = p.inner.map((t, ti) => (ti === 0 ? { c: mul(t.c, Q(p.k)), v: t.v } : { c: mul(t.c, Q(Math.abs(p.k))), v: t.v }));
    const base = piecesPoly(wrong);
    if (p.k < 0) out.push({ poly: collect([...base, ...signFirst]), message: "Ein Minus vor der Klammer ändert das Vorzeichen JEDES Glieds in der Klammer." });
    if (Math.abs(p.k) !== 1) out.push({ poly: collect([...base, ...firstOnly]), message: `Multipliziere jedes Glied in der Klammer mit ${pn(p.k)}.` });
  });
  return out;
}

export { isInt, val };
