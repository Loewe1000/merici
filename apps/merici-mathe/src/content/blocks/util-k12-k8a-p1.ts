// Jahrgang 12/13 · Kapitel 8.2 (Agent a): pfad-ergebnismenge, pfad-schnitt-notation, pfad-mindestens-hoechstens.
// Siehe scratchpad q/DESIGN-KAP8.md (8.2). Bausteine: util-k12-k8.ts.

import type { BlockDef, Content, Inline, PartColor, Rng } from "../types";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import {
  type MOpt, type Rat, type WrongFrac,
  aligned, bf, blk, capFirst, choiceOpts, fml, joinAnd, nTex, nf, pick, pm, range, rAdd, rMul, rPow, rSub, rText, rTex, rat, rIn,
  sample, shuffle, step, text, treeContent, growTree, pathsOf, until, wl, safeRound,   prodTex, probPowTex, } from "./util-k12-k8";

type Draft = ReturnType<BlockDef["generate"]>;
/** Farbwort → Teilfarbe der Kugeln (coral heißt im Renderer „rot“) */
const BALL: Record<string, PartColor> = { rot: "coral", blau: "blue", grün: "green", weiß: "white", gelb: "yellow", schwarz: "black", orange: "cat1" };
/** Urne mit den Kugeln (Anzahlen stehen im Text; zählt nicht zum Fingerabdruck) */
const urnPic = (cols: string[], counts: number[], labels?: string[]): Content =>
  keyless({ t: "chance", devices: [{ k: "urn", balls: cols.map((c, i) => ({ color: BALL[c], n: counts[i], ...(labels?.[i] ? { label: labels[i] } : {}) })) }] });
export const TIMES = ["", "einmal", "zweimal", "dreimal", "viermal", "fünfmal"];
const ORD = ["ersten", "zweiten", "dritten"];

// ===========================================================================
// pfad-ergebnismenge

interface PCtx { kind: "coin" | "wheel"; letters: string[]; names: string[]; setup: (n: number) => string; same: string }
const COLORS6 = [{ l: "r", n: "rot" }, { l: "b", n: "blau" }, { l: "g", n: "grün" }, { l: "w", n: "weiß" }, { l: "s", n: "schwarz" }, { l: "o", n: "orange" }];
function pctx(rng: Rng, k: number): PCtx {
  if (k === 2 && rng() < 0.5) return { kind: "coin", letters: ["W", "Z"], names: ["Wappen", "Zahl"], setup: (n) => `Eine Münze wird ${TIMES[n]} geworfen.`, same: "dieselbe Seite" };
  const cs = sample(rng, COLORS6, k);
  return { kind: "wheel", letters: cs.map((c) => c.l), names: cs.map((c) => c.n), setup: (n) => `Ein Glücksrad mit den Farben ${joinAnd(cs.map((c) => c.n))} wird ${TIMES[n]} gedreht.`, same: "dieselbe Farbe" };
}
const product = (letters: string[], n: number): string[] => (n === 0 ? [""] : product(letters, n - 1).flatMap((p) => letters.map((l) => p + l)));
const countOf = (s: string, l: string): number => s.split(l).length - 1;
const setTex = (list: string[]): string => `\\{${list.map((s) => `\\mathrm{${s}}`).join(",\\ ")}\\}`;

interface Ev { words: string; pred: (s: string) => boolean }
function eventsOf(c: PCtx, n: number): Ev[] {
  const out: Ev[] = [];
  c.letters.forEach((l, i) => {
    const nm = c.names[i];
    for (let p = 0; p < n; p++) out.push({ words: `beim ${ORD[p]} Mal ${nm}`, pred: (s) => s[p] === l });
    for (let m = 0; m <= n; m++) out.push({ words: m === 0 ? `nie ${nm}` : `genau ${TIMES[m]} ${nm}`, pred: (s) => countOf(s, l) === m });
    for (let m = 1; m < n; m++) out.push({ words: `mindestens ${TIMES[m]} ${nm}`, pred: (s) => countOf(s, l) >= m });
    for (let m = 1; m < n; m++) out.push({ words: `höchstens ${TIMES[m]} ${nm}`, pred: (s) => countOf(s, l) <= m });
  });
  out.push({ words: `immer ${c.same}`, pred: (s) => [...s].every((ch) => ch === s[0]) });
  return out;
}
/** wählt count Ereignisse mit verschiedenen, nichtleeren echten Teilmengen (Größe ≤ maxSize) */
function pickEvents(rng: Rng, evs: Ev[], U: string[], count: number, maxSize: number): Ev[] {
  const out: Ev[] = [];
  const seen = new Set<string>();
  for (const e of shuffle(rng, evs)) {
    const set = U.filter(e.pred);
    const key = set.join(",");
    if (set.length < 1 || set.length > Math.min(maxSize, U.length - 1) || seen.has(key)) continue;
    seen.add(key); out.push(e);
    if (out.length === count) break;
  }
  if (out.length < count) throw new Error("zu wenige Ereignisse");
  return out;
}

function ergStufe1(rng: Rng): Draft {
  const k = pick(rng, [2, 2, 3]);
  const c = pctx(rng, k);
  const n = 2;
  const U = product(c.letters, n);
  const nRight = pick(rng, [2, 3, 4]);
  const rightSeqs = sample(rng, U, nRight);
  const foreign = COLORS6.filter((x) => !c.letters.includes(x.l)).map((x) => x.l);
  const wrongPool: { s: string; why: string }[] = [
    ...c.letters.map((l) => ({ s: l, why: `Eine Folge hat genau ${n} Ergebnisse, hier steht nur eines.` })),
    ...sample(rng, product(c.letters, n + 1), 3).map((s) => ({ s, why: `Eine Folge hat genau ${n} Ergebnisse, hier stehen ${n + 1}.` })),
    ...(c.kind === "wheel" ? sample(rng, product(c.letters, 1), 2).map((a) => ({ s: a + pick(rng, foreign), why: "Diese Farbe gibt es bei diesem Glücksrad nicht." })) : []),
  ];
  const wrongSeqs = sample(rng, wrongPool, 6 - nRight);
  const opts: MOpt[] = [
    ...rightSeqs.map((s) => ({ text: s, ok: true, msg: "Diese Folge ist ein mögliches Ergebnis." })),
    ...wrongSeqs.map((w) => ({ text: w.s, ok: false, msg: w.why })),
  ];
  const s1 = step(
    "Welche dieser Folgen sind mögliche Ergebnisse (Elemente von Ω)?",
    [text(c.setup(n) + " Das Ergebnis ist die Folge der beiden Ausgänge."), choiceOpts(rng, opts, true)],
    `Jede Folge hat ${n} Ausgänge (${c.kind === "coin" ? "Münzwurf" : `Glücksrad mit ${joinAnd(c.names)}`}). Welche Ausgänge gibt es bei jedem ${c.kind === "coin" ? "Wurf" : "Drehen"}?`,
    `Möglich sind: ${rightSeqs.join(", ")}`,
    [wl("Ergebnismenge", `Ω enthält alle Folgen aus ${n} Ausgängen.`, `\\Omega=${setTex(U)}`), wl("Auswahl", `Mögliche Folgen unter den Vorschlägen: ${rightSeqs.join(", ")}.`)],
  );
  const evs = pickEvents(rng, eventsOf(c, n), U, 4, 5);
  const rightTxt = shuffle(rng, evs.map((_, i) => i));
  const s2 = step(
    "Ordne jedem Ereignis die passende Teilmenge von Ω zu.",
    [text(`Ω = ${U.join(", ")}`), { t: "match", left: evs.map((e) => capFirst(e.words)), right: rightTxt.map((i) => `$${setTex(U.filter(evs[i].pred))}$`), answer: evs.map((_, i) => rightTxt.indexOf(i)) }],
    `Nimm das Ereignis „${evs[0].words}“: Welche Folgen aus ${n} Ausgängen erfüllen es?`,
    "Jedes Ereignis ist die Menge aller Folgen, auf die es zutrifft.",
    [wl("Ereignisse als Mengen", "Zu jedem Ereignis gehören genau die Folgen, auf die es zutrifft.", aligned(evs.map((e, i) => `\\text{${capFirst(e.words)}}&\\to ${setTex(U.filter(evs[i].pred))}`)))],
  );
  s2.hintRetry = `Nimm zuerst die Folge ${U[0]} und prüfe, ob „${evs[0].words}“ auf sie zutrifft. Gehe dann die nächste Folge durch.`;
  const s3 = step(
    "Wie viele Ergebnisse hat Ω?",
    [text(c.setup(n) + " Das Ergebnis ist die Folge der beiden Ausgänge."), fml(["\\left|\\Omega\\right|=", nf(U.length, { mistakes: [pm(k, `Das sind die Möglichkeiten bei einem ${c.kind === "coin" ? "Wurf" : "Drehen"}. Es gibt ${n} Wiederholungen.`, `Bei jedem der ${n} Versuche gibt es ${k} Möglichkeiten, die Möglichkeiten werden multipliziert.`, "Multipliziere die Möglichkeiten der einzelnen Versuche."), pm(k * n, "Du hast addiert.", "Bei mehrstufigen Experimenten werden die Möglichkeiten multipliziert.", "Multipliziere die Möglichkeiten der einzelnen Versuche.")] })])],
    `Bei jedem der ${n} Versuche gibt es ${k} Möglichkeiten (${c.kind === "coin" ? "Münzwurf" : `Glücksrad mit ${joinAnd(c.names)}`}). Wie kommst du auf die Anzahl aller Folgen?`,
    `|Ω| = ${U.length}`,
    [wl("Anzahl", "Bei jedem Versuch gibt es k Möglichkeiten.", `\\left|\\Omega\\right|=${Array(n).fill(k).join("\\cdot ")}=${U.length}`)],
  );
  return { steps: [s1, s2, s3], context: `${c.kind} k=${k}` };
}

function ergStufe2(rng: Rng): Draft {
  const c = pctx(rng, 2);
  const n = 3;
  const U = product(c.letters, n);
  const [ev] = pickEvents(rng, eventsOf(c, n), U, 1, 7);
  const E = U.filter(ev.pred), notE = U.filter((s) => !ev.pred(s));
  const intro = text(`${c.setup(n)} E ist das Ereignis „${ev.words}“.`);
  const mk = (set: string[], what: string, other: string[]): Content => {
    const o = U.map((s) => ({ text: s, ok: set.includes(s), msg: set.includes(s) ? `Dieses Ergebnis gehört ${what} dazu.` : other.includes(s) ? `Dieses Ergebnis gehört zu ${what === "auch zu E" ? "Ē, nicht zu E" : "E, nicht zum Gegenereignis"}.` : "" }));
    return choiceOpts(rng, o, true, true);
  };
  const s1 = step("Welche Ergebnisse gehören zum Ereignis E?", [intro, mk(E, "auch zu E", notE)],
    `Jede Folge hat ${n} Ausgänge. Prüfe für jede, ob „${ev.words}“ zutrifft.`, `E = ${E.join(", ")}`,
    [wl("Ereignis E", "Alle Folgen, auf die das Ereignis zutrifft.", `E=${setTex(E)}`)]);
  const s2 = step("Welche Ergebnisse gehören zum Gegenereignis Ē (nicht E)?", [intro, mk(notE, "auch zum Gegenereignis", E)],
    `Jede Folge hat ${n} Ausgänge. Alles, was „${ev.words}“ nicht erfüllt, gehört zu Ē.`, `Ē = ${notE.join(", ")}`,
    [wl("Gegenereignis", "Alle Folgen von Ω, die nicht zu E gehören.", `\\overline{E}=${setTex(notE)}`)]);
  s1.hintRetry = `Prüfe zuerst die Folge ${U[0]}: Trifft „${ev.words}“ darauf zu?`;
  s2.hintRetry = `Prüfe dann die Folge ${U[1]}: Erfüllt sie „${ev.words}“? Wenn nicht, gehört sie zu Ē.`;
  const s3 = step("Bestimme die Anzahl der Ergebnisse in E und in Ē.", [intro, fml(["\\left|E\\right|=", nf(E.length, { mistakes: [pm(notE.length, "Das ist die Anzahl im Gegenereignis.", "Du hast die Folgen gezählt, die nicht zu E gehören.", "Zähle die Folgen, auf die das Ereignis zutrifft.")] }), ",\\quad \\left|\\overline{E}\\right|=", nf(notE.length, { mistakes: [pm(E.length, "Das ist die Anzahl in E.", "Du hast die Folgen gezählt, die zu E gehören.", "Zähle die Folgen, auf die das Ereignis nicht zutrifft.")] })])],
    `Ω hat ${U.length} Folgen. Zähle zuerst, auf wie viele davon „${ev.words}“ zutrifft.`, `|E| = ${E.length}, |Ē| = ${notE.length}`,
    [wl("Anzahlen", "Die beiden Mengen ergeben zusammen alle Ergebnisse.", `\\left|E\\right|=${E.length},\\quad \\left|\\overline{E}\\right|=${notE.length},\\quad \\left|\\Omega\\right|=${E.length}+${notE.length}=${U.length}`)]);
  return { steps: [s1, s2, s3], context: `${c.kind} 3 stufen` };
}

interface UCtx { setup: string; letters: string[]; names: string[]; adj: string[]; kind: "urne" | "kinder" }
function ergStufe3(rng: Rng): Draft {
  const kids = rng() < 0.4;
  let c: UCtx;
  if (kids) c = { kind: "kinder", setup: "Aus drei Kindern A, B und C werden nacheinander eine Klassensprecherin bzw. ein Klassensprecher und danach die Stellvertretung gelost; niemand wird zweimal gewählt.", letters: ["A", "B", "C"], names: ["A", "B", "C"], adj: [] };
  else {
    const cs = sample(rng, COLORS6.filter((x) => x.n !== "orange"), 3);
    c = { kind: "urne", setup: `In einer Urne liegen drei Kugeln: eine ${cs[0].n === "rot" ? "rote" : cs[0].n + "e"}, eine ${cs[1].n + "e"} und eine ${cs[2].n + "e"}. Es werden nacheinander zwei Kugeln ohne Zurücklegen gezogen.`, letters: cs.map((x) => x.l), names: cs.map((x) => x.n), adj: cs.map((x) => x.n + "e") };
  }
  const U = c.letters.flatMap((a) => c.letters.filter((b) => b !== a).map((b) => a + b));
  const evs: Ev[] = [];
  c.letters.forEach((l, i) => {
    if (kids) {
      evs.push({ words: `${l} ist Sprecher bzw. Sprecherin`, pred: (s) => s[0] === l });
      evs.push({ words: `${l} ist Stellvertretung`, pred: (s) => s[1] === l });
      evs.push({ words: `${l} wird gewählt`, pred: (s) => s.includes(l) });
      evs.push({ words: `${l} wird nicht gewählt`, pred: (s) => !s.includes(l) });
    } else {
      evs.push({ words: `die erste Kugel ist ${c.names[i]}`, pred: (s) => s[0] === l });
      evs.push({ words: `die zweite Kugel ist ${c.names[i]}`, pred: (s) => s[1] === l });
      evs.push({ words: `mindestens eine ${c.adj[i]} Kugel`, pred: (s) => s.includes(l) });
      evs.push({ words: `keine ${c.adj[i]} Kugel`, pred: (s) => !s.includes(l) });
    }
  });
  const [ev] = pickEvents(rng, evs, U, 1, 4);
  const E = U.filter(ev.pred), notE = U.filter((s) => !ev.pred(s));
  const spec = text(`${c.setup} Das Ergebnis ist die Folge der gezogenen Ausgänge. E ist das Ereignis „${ev.words}“.`);
  const cand = shuffle(rng, [...sample(rng, U, 3), ...sample(rng, [...c.letters.map((l) => l + l), ...c.letters], 3)]).filter((x, i, a) => a.indexOf(x) === i).slice(0, 6);
  const s1 = step("Welche dieser Folgen sind mögliche Ergebnisse?", [text(c.setup), ...(c.kind === "urne" ? [urnPic(c.names, [1, 1, 1], c.letters)] : []), choiceOpts(rng, cand.map((s) => ({
    text: s, ok: U.includes(s),
    msg: U.includes(s) ? "Diese Folge ist ein mögliches Ergebnis." : s.length < 2 ? "Es werden zwei Ausgänge hintereinander notiert." : (c.kind === "kinder" ? "Eine Person kann nicht zweimal gewählt werden." : "Die gezogene Kugel liegt nicht mehr in der Urne: Dieselbe Kugel kann nicht zweimal vorkommen."),
  })), true)],
    `Streiche jede angebotene Folge, in der ${c.kind === "kinder" ? "dieselbe Person zweimal vorkommt" : "dieselbe Kugel zweimal vorkommt"} oder nur ein Ausgang steht. Welche bleiben?`, `Möglich: ${cand.filter((s) => U.includes(s)).join(", ")}`,
    [wl("Ergebnismenge", "Zwei verschiedene Ausgänge in Folge: 3 · 2 = 6 Folgen.", `\\Omega=${setTex(U)}`)]);
  const mk = (set: string[], pos: boolean): Content => choiceOpts(rng, U.map((s) => ({ text: s, ok: set.includes(s), msg: set.includes(s) ? "Dieses Ergebnis gehört auch dazu." : (pos ? "Dieses Ergebnis gehört nicht zu E." : "Dieses Ergebnis gehört zu E, nicht zum Gegenereignis.") })), true, true);
  const s2 = step("Welche Ergebnisse gehören zum Ereignis E?", [spec, mk(E, true)], `E umfasst alle Folgen, bei denen „${ev.words}“ gilt. Welche der ${c.letters.length} · ${c.letters.length - 1} Folgen gehören dazu?`, `E = ${E.join(", ")}`,
    [wl("Ereignis E", "Alle Folgen, auf die das Ereignis zutrifft.", `E=${setTex(E)}`)]);
  s2.hintRetry = `Prüfe zuerst die Folge ${U[0]}: Gilt „${ev.words}“ dafür?`;
  const wrongSets: [string, string][] = [
    [setTex(notE), setTex(E)],
    [setTex(E.slice(1)), setTex(notE)],
    [setTex([...E, c.letters[0] + c.letters[0]]), setTex(notE)],
    [setTex(E), setTex(notE.slice(1))],
  ];
  const optText = (a: string, b: string) => `$E=${a}$ und $\\overline{E}=${b}$`;
  const s3 = step("Welche Schreibweise für E und Ē ist richtig?", [spec, choiceOpts(rng, [
    { text: optText(setTex(E), setTex(notE)), ok: true },
    { text: optText(...wrongSets[0]), ok: false, msg: "E und das Gegenereignis sind vertauscht." },
    { text: optText(...wrongSets[1]), ok: false, msg: "In E fehlt ein Ergebnis." },
    { text: optText(...wrongSets[2]), ok: false, msg: "Diese Folge kann es ohne Zurücklegen gar nicht geben." },
  ].filter((o, i, a) => a.findIndex((x) => x.text === o.text) === i))],
    `E enthält die Folgen, bei denen „${ev.words}“ gilt. Welche bleiben von den ${c.letters.length} · ${c.letters.length - 1} Folgen für Ē übrig?`, `E = ${E.join(", ")}; Ē = ${notE.join(", ")}`,
    [wl("Mengen", "E enthält die zutreffenden Folgen, Ē alle übrigen von Ω.", aligned([`E&=${setTex(E)}`, `\\overline{E}&=${setTex(notE)}`]))]);
  s3.hintRetry = `E enthält ${E.length} der ${U.length} Folgen, Ē die übrigen ${notE.length}. Vergleiche damit die vier Schreibweisen.`;
  return { steps: [s1, s2, s3], context: `ohne zurücklegen ${c.kind}` };
}

export const ergebnismengeBlock: BlockDef = blk("pfad-ergebnismenge", (level, rng) => (level === 1 ? ergStufe1(rng) : level === 2 ? ergStufe2(rng) : ergStufe3(rng)));

// ===========================================================================
// pfad-schnitt-notation

export interface UCol { w: string; e: string }
export const COLOR_PAIRS: [UCol, UCol][] = [
  [{ w: "rot", e: "rote" }, { w: "blau", e: "blaue" }],
  [{ w: "grün", e: "grüne" }, { w: "weiß", e: "weiße" }],
  [{ w: "gelb", e: "gelbe" }, { w: "schwarz", e: "schwarze" }],
];
function urnCounts(rng: Rng): { r: number; b: number } {
  return until(() => ({ r: pick(rng, [2, 3, 4, 5]), b: pick(rng, [2, 3, 4]) }), (x) => x.r + x.b <= 9);
}
const pOf = (cnt: number, tot: number): Rat => rat(cnt, tot);
/** \frac{n}{d} und, falls kürzbar, „= gekürzt“ */
const fracChain = (n: number, d: number): string => { const r = rat(n, d); return `\\frac{${n}}{${d}}${r.n === n && r.d === d ? "" : `=${rTex(r, "frac")}`}`; };
const SYM_WRONG_SUM = "Entlang eines Pfades wird multipliziert, nicht addiert.";

function schnittStufe1(rng: Rng): Draft {
  const { r, b } = urnCounts(rng);
  const n = r + b;
  const cnt = [r, b];
  const c1 = pick(rng, [0, 1]), c2 = pick(rng, [0, 1]);
  const p: Rat[] = cnt.map((x) => pOf(x, n));
  const cols = pick(rng, COLOR_PAIRS);
  const nodes = growTree(2, () => cols.map((col, i) => ({ label: col.w, p: p[i] })));
  const leaf = (c1 === 0 ? 0 : 2) + (c2 === 0 ? 0 : 1);
  const names = cols.map((c) => c.w);
  const tree = treeContent(nodes, { sty: "frac", pick: [leaf], pickMistakes: range(0, 3).filter((i) => i !== leaf).map((i) => ({ option: i, message: i >> 1 === (leaf >> 1) ? "Der erste Ast passt, der zweite nicht." : (i & 1) === (leaf & 1) ? "Der zweite Ast passt, der erste nicht." : "Weder der erste noch der zweite Ast passen.", why: i >> 1 === (leaf >> 1) ? "Der zweite Ast gehört nicht zum Ereignis F." : (i & 1) === (leaf & 1) ? "Der erste Ast gehört nicht zum Ereignis E." : "Dieser Pfad erfüllt keines der beiden Ereignisse.", rule: "E ∩ F ist der Pfad, der über beide Äste führt.", next: i >> 1 === (leaf >> 1) ? "Frage bei jedem Ast: Gehört er zu E beziehungsweise zu F?" : (i & 1) === (leaf & 1) ? "Der Pfad muss über den Ast für E und dann über den Ast für F führen." : "E ∩ F ist der Pfad, bei dem E und F beide eintreten." })) });
  const intro = text(`In einer Urne liegen ${r} ${cols[0].e} und ${b} ${cols[1].e} Kugeln. Es werden zwei Kugeln nacheinander mit Zurücklegen gezogen. E: „1. Kugel ${names[c1]}“, F: „2. Kugel ${names[c2]}“.`);
  const pic = urnPic(names, cnt);
  const s1 = step("Tippe den Pfad an, der zum Ereignis E ∩ F gehört (E und F treten beide ein).", [intro, pic, tree],
    `Bei ${r} ${cols[0].e}n und ${b} ${cols[1].e}n Kugeln: Prüfe erst den ersten Ast auf E, dann den zweiten auf F.`, `Pfad ${names[c1]} – ${names[c2]}`,
    [wl("Pfad", "E ∩ F ist der Pfad, der über den Ast für E und dann über den Ast für F führt.", `E\\cap F=\\text{(${names[c1]}, ${names[c2]})}`)]);
  s1.hintRetry = `E verlangt zuerst den Ast ${names[c1]}. Suche diesen Ast und prüfe dann den zweiten auf F.`;
  const f1 = p[c1], f2 = p[c2], res = rMul(f1, f2);
  const sumP = rAdd(f1, f2);
  const form = fml(["P(E\\cap F)=", { fg: f1 }, "\\cdot ", { fg: f2 }, "=", { fg: res, wrong: [[sumP, SYM_WRONG_SUM]] }]);
  const s2 = step("Berechne P(E ∩ F) mit der Pfadregel.", (() => { const t2: Content = tree.t === "tree" ? { ...tree, pick: undefined } : tree; return [keyLike(t2, [intro, pic, t2]), form]; })(),
    `In der Urne liegen ${r} ${cols[0].e} und ${b} ${cols[1].e} Kugeln. Welche Wahrscheinlichkeit steht am ersten Ast, welche am zweiten?`, `P(E ∩ F) = ${rText(res, "frac")}`,
    [wl("Pfadregel", "Die Wahrscheinlichkeiten entlang des Pfades werden multipliziert.", `P(E\\cap F)=${rTex(f1, "frac")}\\cdot ${rTex(f2, "frac")}=${fracChain(f1.n * f2.n, f1.d * f2.d)}`)]);
  s2.hintRetry = `Lies zuerst die beiden Astwerte ab: ${rText(f1, "frac")} und ${rText(f2, "frac")}. Multipliziere sie dann.`;
  return { steps: [s1, s2], context: "mit zurücklegen" };
}

function schnittStufe2(rng: Rng): Draft {
  const { r, b } = until(() => urnCounts(rng), (x) => x.r >= 2 && x.b >= 2);
  const n = r + b;
  const withRepl = rng() < 0.5;
  const cnt = [r, b];
  const c1 = pick(rng, [0, 1]), c2 = pick(rng, [0, 1]);
  const cols = pick(rng, COLOR_PAIRS);
  const names = cols.map((c) => c.w);
  const second = (i: number, j: number): Rat => (withRepl ? rat(cnt[j], n) : rat(cnt[j] - (i === j ? 1 : 0), n - 1));
  const nodes = growTree(2, (path) => cols.map((col, j) => ({ label: col.w, p: path.length === 0 ? rat(cnt[j], n) : second(path[0].label === cols[0].w ? 0 : 1, j) })));
  const tree = treeContent(nodes, {
    sty: "frac",
    p: (path) => {
      if (path.length === 1) return rIn(path[0].p, "frac");
      const i = path[0].label === cols[0].w ? 0 : 1, j = path[1].label === cols[0].w ? 0 : 1;
      const ans = second(i, j);
      const wrong: WrongFrac[] = [];
      if (!withRepl) wrong.push([rat(cnt[j], n), "Ohne Zurücklegen liegt jetzt eine Kugel weniger in der Urne: Zähle neu."]);
      return [bf(ans, wrong)];
    },
  });
  const treeShown = treeContent(nodes, { sty: "frac" });
  const intro = text(`In einer Urne liegen ${r} ${cols[0].e} und ${b} ${cols[1].e} Kugeln. Es werden zwei Kugeln nacheinander ${withRepl ? "mit" : "ohne"} Zurücklegen gezogen. E: „1. Kugel ${names[c1]}“, F: „2. Kugel ${names[c2]}“.`);
  const pic = urnPic(names, cnt);
  const s1 = step("Trage die Wahrscheinlichkeiten der zweiten Stufe an den Ästen ein.", [intro, pic, tree],
    withRepl ? `Mit Zurücklegen: Die Urne bleibt mit ${r} ${cols[0].e}n und ${b} ${cols[1].e}n Kugeln gefüllt. Wie viele haben welche Farbe?` : `Eine ${cols[0].e} Kugel ist gezogen: Wie viele ${cols[0].e} und ${cols[1].e} Kugeln bleiben?`,
    "Zweite Stufe aus dem Inhalt der Urne nach dem ersten Zug.",
    [wl("Zweite Stufe", withRepl ? "Die gezogene Kugel kommt zurück: Die Urne ist wieder vollständig." : "Die gezogene Kugel bleibt draußen: Es gibt eine Kugel weniger.", withRepl ? `\\text{Nenner } ${n}` : `\\text{Nenner } ${n}-1=${n - 1}`)]);
  s1.hintRetry = withRepl
    ? `Mit Zurücklegen bleibt die Urne gefüllt: Der Nenner bleibt auf jeder Stufe gleich. Zähle dann die Kugeln jeder Farbe.`
    : `Ohne Zurücklegen ist nach dem ersten Zug eine Kugel weg: Der Nenner wird um eins kleiner. Zähle dann die Kugeln jeder Farbe.`;
  const f1 = rat(cnt[c1], n), f2 = second(c1, c2), res = rMul(f1, f2);
  const form = fml(["P(E\\cap F)=", rTex(f1, "frac"), "\\cdot ", { fg: f2 }, "=", { fg: res, wrong: [[rMul(f1, rat(cnt[c2], n)), withRepl ? "Das ist das Ergebnis mit anderem zweiten Faktor." : "Die erste Kugel wurde nicht zurückgelegt: Die zweite Wahrscheinlichkeit ändert sich."], [rAdd(f1, f2), SYM_WRONG_SUM]] }]);
  const s2 = step("Berechne P(E ∩ F).", [keyLike(treeShown, [intro, pic, treeShown]), form],
    `Nach dem ersten Zug (${names[c1]}) ist eine Kugel weg. Wie viele ${cols[0].e} und ${cols[1].e} Kugeln bleiben?`, `P(E ∩ F) = ${rText(res, "frac")}`,
    [wl("Pfadregel", "Erster Ast mal zweiter Ast.", `P(E\\cap F)=${rTex(f1, "frac")}\\cdot ${rTex(f2, "frac")}=${fracChain(f1.n * f2.n, f1.d * f2.d)}`)]);
  s2.hintRetry = `Der erste Faktor ist ${rText(f1, "frac")}. Zähle für den zweiten Ast die Kugeln der gesuchten Farbe in der Urne nach dem ersten Zug.`;
  return { steps: [s1, s2], context: withRepl ? "mit" : "ohne" };
}

function schnittStufe3(rng: Rng): Draft {
  const lots = rng() < 0.5;
  let counts: number[], seq: number[], names: string[], intro: string;
  if (lots) {
    const N = pick(rng, [8, 9, 10, 12]);
    const w = pick(rng, [2, 3]);
    counts = [N - w, w];
    names = ["Niete", "Gewinn"];
    const kind = pick(rng, [[0, 0, 0], [0, 0, 1], [0, 1, 0], [1, 0, 0]]);
    seq = kind;
    intro = `In einer Losbude liegen ${N} Lose, davon ${w} Gewinne. Es werden nacheinander drei Lose ohne Zurücklegen gezogen.`;
  } else {
    const r = pick(rng, [3, 4, 5]), b = pick(rng, [3, 4]);
    const cp = pick(rng, COLOR_PAIRS);
    counts = [r, b];
    names = [cp[0].w, cp[1].w];
    seq = pick(rng, [[0, 0, 1], [0, 1, 0], [1, 0, 0], [1, 1, 0], [0, 1, 1], [1, 0, 1], [0, 0, 0]]);
    intro = `In einer Urne liegen ${r} ${cp[0].e} und ${b} ${cp[1].e} Kugeln. Es werden nacheinander drei Kugeln ohne Zurücklegen gezogen.`;
  }
  const N = counts[0] + counts[1];
  const used = [...counts];
  const factors: Rat[] = [];
  const raw: [number, number][] = [];
  seq.forEach((j, i) => { raw.push([used[j], N - i]); factors.push(rat(used[j], N - i)); used[j]--; });
  if (factors.some((f) => f.n <= 0)) return schnittStufe3(rng);
  const total = factors.reduce((a, f) => rMul(a, f), rat(1));
  const L = ["E", "F", "G"];
  const evText = seq.map((j, i) => `${L[i]}: „${i + 1}. ${lots ? "Los" : "Kugel"} ${lots ? names[j] : names[j]}“`).join(", ");
  const allTxt = lots && seq.every((j) => j === 0) ? "Alle drei Lose sind Nieten." : "Alle drei Ereignisse treten ein.";
  const spec = text(`${intro} ${evText}.`);
  const pics = lots ? [] : [urnPic(names, counts)];
  const wrongNot = ["$P(E\\cup F\\cup G)$", "$P(E)\\cdot P(F)\\cdot P(G)$", "$P(E)+P(F)+P(G)$", "$P(E\\cap F)+P(G)$", "$P_{E}(F\\cap G)$"];
  const s1 = step(`Wie schreibst du „${allTxt}“ als Wahrscheinlichkeit?`, [spec, ...pics, choiceOpts(rng, [
    { text: "$P(E\\cap F\\cap G)$", ok: true },
    ...sample(rng, wrongNot, 3).map((t) => ({ text: t, ok: false, msg: t.includes("cup") ? "„Oder“ wäre E ∪ F ∪ G. Hier sollen alle drei Ereignisse eintreten." : t.includes("cdot") ? "Die Ereignisse hängen voneinander ab (ohne Zurücklegen): Dieses Produkt stimmt hier nicht." : "Das ist nicht die Wahrscheinlichkeit, dass alle drei Ereignisse eintreten.", why: t.includes("cup") ? "Du hast „oder“ statt „und“ verwendet." : t.includes("cdot") ? "Du hast Einzelwahrscheinlichkeiten ohne die Bedingung multipliziert." : "Die Schreibweise passt nicht zum Schnitt aller drei Ereignisse.", next: "„Und“ heißt Schnitt: alle drei Ereignisse treten ein." })),
  ])],
    `Bei ${3} Zügen treten E, F und G gemeinsam ein (${seq.map((j) => names[j]).join(", ")}). Wie schreibst du das mit ∩?`, "P(E ∩ F ∩ G)",
    [wl("Schreibweise", "Alle drei Ereignisse gleichzeitig: Schnitt aller drei Mengen.", "P(E\\cap F\\cap G)")]);
  const f23 = factors[1], f3 = factors[2];
  const form = fml(["P(E\\cap F\\cap G)=", `\\frac{${raw[0][0]}}{${raw[0][1]}}`, "\\cdot ", { fg: f23, reduce: false }, "\\cdot ", { fg: f3, reduce: false }, "=", { fg: total, wrong: [[rAdd(rAdd(factors[0], f23), f3), "Entlang eines Pfades wird multipliziert, nicht addiert."]] }]);
  const s2 = step("Berechne P(E ∩ F ∩ G) mit der Pfadregel (ohne Zurücklegen).", [keyLike(form, [spec, ...pics, form])],
    lots ? `In der Bude sind es zu Beginn ${N} Lose; nach jedem der 3 Züge wird es eines weniger. Wie ändern sich Zähler und Nenner?` : `In der Urne sind es zu Beginn ${N} Kugeln; nach jedem der 3 Züge wird es eine weniger. Wie ändern sich Zähler und Nenner?`, `P = ${rText(total, "frac")}`,
    [wl("Pfadregel", "Faktoren entlang des Pfades; Zähler und Nenner sinken bei jedem Zug.", `P(E\\cap F\\cap G)=${raw.map(([a, d]) => `\\frac{${a}}{${d}}`).join("\\cdot ")}=${fracChain(raw[0][0] * raw[1][0] * raw[2][0], raw[0][1] * raw[1][1] * raw[2][1])}`)]);
  s2.hintRetry = `Der erste Faktor ist ${raw[0][0]}/${raw[0][1]}. Zähle für den zweiten Zug die verbleibenden ${lots ? "Lose" : "Kugeln"} der gesuchten Art.`;
  return { steps: [s1, s2], context: lots ? "lose" : "urne drei" };
}

export const schnittBlock: BlockDef = blk("pfad-schnitt-notation", (level, rng) => (level === 1 ? schnittStufe1(rng) : level === 2 ? schnittStufe2(rng) : schnittStufe3(rng)));


// ===========================================================================
// pfad-mindestens-hoechstens

export interface Scene { att: string; atts: string; neutral: (n: number) => string; scene: (p: Inline, n: number) => Inline[] }
export const SCENES: Scene[] = [
  { att: "Wurf", atts: "Würfe", neutral: (n) => `Beim Dosenwerfen wirft eine Spielerin ${TIMES[n]} auf eine Dose.`, scene: (p, n) => ["Beim Dosenwerfen trifft eine Spielerin bei jedem Wurf mit der Wahrscheinlichkeit ", p, ` eine Dose. Sie wirft ${TIMES[n]}.`] },
  { att: "Freiwurf", atts: "Freiwürfe", neutral: (n) => `Ein Basketballspieler wirft ${n} Freiwürfe.`, scene: (p, n) => ["Ein Basketballspieler trifft jeden Freiwurf mit der Wahrscheinlichkeit ", p, `. Er wirft ${n} Freiwürfe.`] },
  { att: "Schuss", atts: "Schüsse", neutral: (n) => `Ein Kind schießt ${TIMES[n]} auf eine Torwand.`, scene: (p, n) => ["Beim Schießen auf eine Torwand trifft ein Kind jeden Schuss mit der Wahrscheinlichkeit ", p, `. Es schießt ${TIMES[n]}.`] },
  { att: "Dartwurf", atts: "Dartwürfe", neutral: (n) => `Ein Spieler wirft ${TIMES[n]} auf das Zielfeld einer Dartscheibe.`, scene: (p, n) => ["Beim Dartspielen trifft ein Spieler bei jedem Wurf mit der Wahrscheinlichkeit ", p, ` das Zielfeld. Er wirft ${TIMES[n]}.`] },
  { att: "Schuss", atts: "Schüsse", neutral: (n) => `Eine Bogenschützin schießt ${TIMES[n]} auf eine Scheibe.`, scene: (p, n) => ["Eine Bogenschützin trifft bei jedem Schuss mit der Wahrscheinlichkeit ", p, ` die Mitte der Scheibe. Sie schießt ${TIMES[n]}.`] },
  { att: "Elfmeter", atts: "Elfmeter", neutral: (n) => `Eine Schützin schießt ${n} Elfmeter.`, scene: (p, n) => ["Eine Schützin verwandelt jeden Elfmeter mit der Wahrscheinlichkeit ", p, `. Sie schießt ${n} Elfmeter.`] },
];
export const fracIn = (p: Rat): Inline => (p.d === 1 ? String(p.n) : { frac: { num: p.n, den: p.d } });
const P_FRAC = [rat(1, 2), rat(2, 3), rat(3, 4), rat(4, 5), rat(3, 5), rat(1, 3), rat(2, 5), rat(1, 4)];

function minStufe1(rng: Rng): Draft {
  const sc = pick(rng, SCENES);
  const p = pick(rng, P_FRAC);
  const n = p.d === 5 ? 3 : pick(rng, [3, 4]);
  const q = rSub(rat(1), p);
  const evA = rng() < 0.5; // A: mindestens ein Treffer, B: mindestens ein Fehlwurf
  const base = evA ? q : p;
  const compPow = rPow(base, n);
  const prob = rSub(rat(1), compPow);
  const evWords = evA ? "mindestens ein Treffer" : "mindestens ein Fehlwurf";
  const compWords = evA ? "kein Treffer" : "kein Fehlwurf (lauter Treffer)";
  const wrongOpts: string[] = evA
    ? ["höchstens ein Treffer", "genau ein Treffer", `${TIMES[n]} Treffer`.replace(/mal$/, "mal")]
    : ["höchstens ein Fehlwurf", "genau ein Fehlwurf", `${TIMES[n]} Fehlwurf`.replace(/^/, "")];
  const nTreffer = evA ? `genau ${n} Treffer` : `genau ${n} Fehlwürfe`;
  const intro = text(...sc.scene(fracIn(p), n), ` Das Ereignis ist „${evWords}“.`);
  const opts: MOpt[] = [
    { text: compWords, ok: true },
    { text: wrongOpts[0], ok: false, msg: "Zum Gegenteil von „mindestens ein“ gehört nur der Fall „keiner“." },
    { text: wrongOpts[1], ok: false, msg: "Das ist nur ein Teil des Ereignisses, nicht sein Gegenteil." },
    { text: nTreffer, ok: false, msg: `Das ist der Fall „alle ${n}“. Das Gegenteil von „mindestens ein“ ist „keiner“.` },
  ];
  const s1 = step(`Was ist das Gegenereignis zu „${evWords}“?`, [intro, choiceOpts(rng, opts)],
    `„${evWords}“ heißt: mindestens einer der ${n} Versuche passt. Welcher Fall bleibt dann für das Gegenereignis übrig?`, `Gegenereignis: ${compWords}`,
    [wl("Gegenereignis", "„Mindestens ein“ wird nur durch „keiner“ verfehlt.", evA ? "\\text{Gegenereignis: kein Treffer}" : "\\text{Gegenereignis: kein Fehlwurf}")]);
  const tex = evA ? "\\text{kein Treffer}" : "\\text{kein Fehlwurf}";
  const form = fml([`P(${tex})=\\left(`, { fg: base, wrong: [[evA ? p : q, "Bei jedem Versuch gilt hier die andere Wahrscheinlichkeit: Nimm die Gegenwahrscheinlichkeit."]] }, "\\right)^{", nf(n, { mistakes: [pm(1, "Es gibt mehrere Versuche, die Wahrscheinlichkeit wird so oft multipliziert.", `Die ${sc.atts} sind unabhängig voneinander: Die Wahrscheinlichkeiten werden multipliziert.`, "Der Exponent ist die Zahl der Versuche.")] }), "}"]);
  const s2 = step(`Berechne die Wahrscheinlichkeit des Gegenereignisses (${compWords.split(" (")[0]}) als Potenz.`, [intro, form],
    `Das Gegenereignis „${compWords}“ verlangt ${evA ? "0 Treffer" : "0 Fehlwürfe"} in allen Versuchen. Mit welcher Wahrscheinlichkeit passt ein einzelner Versuch?`,
    `P(Gegenereignis) = ${rText(compPow, "frac")}`,
    [wl("Potenz", "Jeder Versuch muss zum Gegenereignis passen: Die Wahrscheinlichkeit wird n-mal multipliziert.", `P(${tex})=\\left(${rTex(base, "frac")}\\right)^{${n}}=${rTex(compPow, "frac")}`)]);
  s2.hintRetry = evA
    ? `Nimm zuerst die Gegenwahrscheinlichkeit zu ${rText(p, "frac")}. Multipliziere sie dann so oft mit sich selbst, wie es Versuche gibt.`
    : `Für das Gegenereignis braucht jeder Versuch den günstigen Ausgang mit ${rText(p, "frac")}. Multipliziere das dann so oft mit sich selbst, wie es Versuche gibt.`;
  const s3 = step(`Berechne die Wahrscheinlichkeit von „${evWords}“ als Bruch.`, [intro, text(`P(${evWords}) = `, bf(prob, [[compPow, "Das ist die Wahrscheinlichkeit des Gegenereignisses. Gefragt ist das Ereignis selbst."]]))],
    `P(${evWords}) und P(${compWords}) ergänzen sich zu 1. Welchen Wert ziehst du von 1 ab?`, `P = ${rText(prob, "frac")}`,
    [wl("Gegenereignis", "P(Ereignis) = 1 − P(Gegenereignis).", `P(\\text{${evWords}})=1-${rTex(compPow, "frac")}=${rTex(prob, "frac")}`)]);
  s3.hintRetry = `Nimm die Wahrscheinlichkeit des Gegenereignisses aus der letzten Aufgabe. Ziehe sie von 1 ab.`;
  return { steps: [s1, s2, s3], context: evA ? "mind. Treffer" : "mind. Fehlwurf" };
}

function minStufe2(rng: Rng): Draft {
  const sc = pick(rng, SCENES);
  const p = pick(rng, [rat(1, 2), rat(1, 3), rat(2, 3), rat(1, 4), rat(3, 4), rat(2, 5), rat(3, 5), rat(4, 5)]);
  const q = rSub(rat(1), p);
  const k = pick(rng, [1, 2]);
  const nodes = growTree(3, () => [{ label: "T", p }, { label: "N", p: q }]);
  const leaves = pathsOf(nodes);
  const hits = leaves.map((pa) => pa.filter((x) => x.label === "T").length);
  const ans = hits.map((h, i) => (h === k ? i : -1)).filter((i) => i >= 0);
  const kW = k === 1 ? "genau ein Treffer" : "genau zwei Treffer";
  const intro = text(...sc.scene(fracIn(p), 3), ` T bedeutet Treffer, N bedeutet kein Treffer.`);
  const tree = treeContent(nodes, { sty: "frac", pick: ans, pickMistakes: hits.map((h, i) => ({ option: i, message: `Auf diesem Pfad gibt es ${h === 0 ? "keinen" : h} Treffer.`.replace("1 Treffer", "einen Treffer").replace("keinen Treffer", "keinen Treffer") })).filter((m) => !ans.includes(m.option)) });
  const s1 = step(`Tippe alle Pfade an, die zu „${kW}“ gehören.`, [intro, tree],
    `Gesucht sind Pfade mit genau ${k === 1 ? "einem Treffer" : "zwei Treffern"} bei 3 Versuchen. Welche Pfade passen?`, `${ans.length} Pfade`,
    [wl("Passende Pfade", `Alle Pfade mit genau ${k === 1 ? "einem" : "zwei"} T.`, `\\text{${ans.map((i) => leaves[i].map((x) => x.label).join("")).join(", ")}}`)]);
  s1.hintRetry = `Zähle beim obersten Pfad die T: Es sind drei. Prüfe dann, ob das zu „${kW}“ passt.`;
  const single = rMul(rPow(p, k), rPow(q, 3 - k));
  const res = rMul(rat(3), single);
  const form = fml([
    `P(\\text{${kW}})=`, nf(3, { mistakes: [pm(1, "Es gibt mehrere Pfade mit dieser Zahl von Treffern.", "Du hast nur einen Pfad gezählt.", "Zähle die Pfade aus der Zeichnung.")] }),
    `\\cdot\\left(${rTex(p, "frac")}\\right)^{`, nf(k, { mistakes: [pm(3 - k, "Prüfe, welcher Exponent zu welcher Wahrscheinlichkeit gehört.", "Treffer und Nicht-Treffer wurden vertauscht.", "Der Exponent von p ist die Zahl der Treffer.")] }),
    `}\\cdot\\left(${rTex(q, "frac")}\\right)^{`, nf(3 - k, { mistakes: [pm(k, "Prüfe, welcher Exponent zu welcher Wahrscheinlichkeit gehört.", "Treffer und Nicht-Treffer wurden vertauscht.", "Der Exponent von 1 − p ist die Zahl der Nicht-Treffer.")] }), "}=",
    { fg: res, wrong: [[single, "Das ist die Wahrscheinlichkeit eines einzelnen Pfades. Wie viele Pfade gehören dazu?"]] },
  ]);
  const s2 = step("Berechne die Wahrscheinlichkeit mit Pfadanzahl und Potenzen.", [intro, form],
    `Es gibt 3 Pfade mit genau ${k} Treffern. Welche Wahrscheinlichkeit hat ein einzelner Pfad, und wie oft zählst du ihn?`,
    `P = ${rText(res, "frac")}`,
    [wl("Ein Pfad", `Jeder passende Pfad hat ${k} T und ${3 - k} N.`, `P(\\text{ein Pfad})=${prodTex(probPowTex(p, k, "frac"), probPowTex(q, 3 - k, "frac"))}=${rTex(single, "frac")}`),
      wl("Alle Pfade", "Die Pfade werden addiert: Es gibt 3 gleichwahrscheinliche.", `P(\\text{${kW}})=3\\cdot ${rTex(single, "frac")}=${rTex(res, "frac")}`)]);
  s2.hintRetry = `Jeder passende Pfad hat die Wahrscheinlichkeit ${rText(single, "frac")}, denn er hat ${k} T und ${3 - k} N. Multipliziere sie dann mit der Pfadzahl 3.`;
  const three = rPow(p, 3);
  const most = rSub(rat(1), three);
  const s3 = step("Berechne die Wahrscheinlichkeit für „höchstens zwei Treffer“ als Bruch.", [intro, text("P(höchstens zwei Treffer) = ", bf(most, [[three, "Das ist die Wahrscheinlichkeit für drei Treffer, das Gegenereignis."]]))],
    `Bei ${rText(p, "frac")} Trefferwahrscheinlichkeit schließt „höchstens zwei Treffer“ nur den Fall „3 Treffer“ aus. Was ziehst du von 1 ab?`, `P = ${rText(most, "frac")}`,
    [wl("Gegenereignis", "Nur „drei Treffer“ gehört nicht dazu.", `P(\\text{höchstens zwei})=1-P(\\text{drei Treffer})=1-\\left(${rTex(p, "frac")}\\right)^{3}=1-${rTex(three, "frac")}=${rTex(most, "frac")}`)]);
  s3.hintRetry = `Bei drei Treffern rechnest du ${rText(p, "frac")} hoch 3. Ziehe das dann von 1 ab.`;
  return { steps: [s1, s2, s3], context: `n=3 k=${k}` };
}

function minStufe3(rng: Rng): Draft {
  const sc = pick(rng, SCENES);
  const frac = rng() < 0.5;
  if (frac) {
    const p = pick(rng, [rat(1, 3), rat(2, 3), rat(1, 2), rat(1, 4), rat(3, 4)]);
    const n = 4;
    const q = rSub(rat(1), p);
    const p0 = rPow(q, n), p1 = rMul(rat(n), rMul(p, rPow(q, n - 1)));
    const p2 = rSub(rSub(rat(1), p0), p1);
    const intro = text(...sc.scene(fracIn(p), n), "");
    const s1 = step("Wie viele Pfade gibt es mit genau einem Treffer?", [intro, text("Anzahl: ", nf(n, { mistakes: [pm(1, "Es gibt mehrere Pfade; der Treffer kann an verschiedenen Stellen stehen.", "Du hast nur einen Pfad gezählt.", "Wo kann der Treffer stehen?")] }))],
      `An welchen Stellen kann der eine Treffer stehen?`, `${n} Pfade`, [wl("Pfade zählen", `Der eine Treffer kann an jeder der ${n} Stellen stehen.`, `\\text{TNNN, NTNN, NNTN, NNNT}\\,\\Rightarrow\\,${n}`)]);
    const s2 = step("Berechne P(kein Treffer) als Bruch.", [intro, text("P(X = 0) = ", bf(p0, [[q, "Das ist die Wahrscheinlichkeit für einen einzigen Versuch."]]))],
      `Die Gegenwahrscheinlichkeit zu ${rText(p, "frac")} gilt in jedem der ${n} Versuche. Wie oft multiplizierst du sie?`, `P(X = 0) = ${rText(p0, "frac")}`,
      [wl("Kein Treffer", "Jeder Versuch ein Fehlschlag.", `P(X=0)=\\left(${rTex(q, "frac")}\\right)^{${n}}=${rTex(p0, "frac")}`)]);
    const q2 = rMul(q, q);
    s2.hintRetry = `Beginne mit ${rText(q, "frac")} · ${rText(q, "frac")} = ${rText(q2, "frac")}. Nimm dann die restlichen zwei Faktoren ${rText(q, "frac")} dazu.`;
    const s3 = step("Berechne P(genau ein Treffer) als Bruch.", [intro, text("P(X = 1) = ", bf(p1, [[rMul(p, rPow(q, n - 1)), "Das ist die Wahrscheinlichkeit eines einzelnen Pfades. Es gibt mehrere."]]))],
      `Bei ${rText(p, "frac")} Trefferwahrscheinlichkeit hat jeder der ${n} Pfade mit genau einem Treffer dieselbe Wahrscheinlichkeit. Wie lautet sie?`, `P(X = 1) = ${rText(p1, "frac")}`,
      [wl("Genau ein Treffer", "Pfadanzahl mal Wahrscheinlichkeit eines Pfades.", `P(X=1)=${n}\\cdot ${rTex(p, "frac")}\\cdot\\left(${rTex(q, "frac")}\\right)^{${n - 1}}=${rTex(p1, "frac")}`)]);
    s3.hintRetry = `Jeder Pfad mit genau einem Treffer hat die Wahrscheinlichkeit ${rText(p, "frac")} · ${rText(q, "frac")} · ${rText(q, "frac")} · ${rText(q, "frac")}. Multipliziere sie dann mit der Pfadzahl.`;
    const s4 = step("Berechne P(mindestens zwei Treffer) als Bruch.", [intro, text("P(X ≥ 2) = ", bf(p2, [[rSub(rat(1), p0), "Das ist „mindestens ein Treffer“. Gefragt ist „mindestens zwei“."], [rAdd(p0, p1), "Das ist das Gegenereignis („höchstens ein Treffer“)."]]))],
      `Bei ${rText(p, "frac")} und ${n} Versuchen schließt „mindestens zwei Treffer“ die Fälle 0 und 1 Treffer aus. Welche Wahrscheinlichkeiten ziehst du von 1 ab?`, `P(X ≥ 2) = ${rText(p2, "frac")}`,
      [wl("Gegenereignis", "Nicht dazu gehören 0 und 1 Treffer.", `P(X\\ge 2)=1-P(X=0)-P(X=1)=1-${rTex(p0, "frac")}-${rTex(p1, "frac")}=${rTex(p2, "frac")}`)]);
    s4.hintRetry = `Ziehe zuerst P(X = 0) von 1 ab. Davon kommt dann P(X = 1) noch weg.`;
    return { steps: [s1, s2, s3, s4], context: "n=4 ohne TR" };
  }
  const p = pick(rng, [0.2, 0.25, 0.3, 0.35, 0.4, 0.6, 0.65, 0.7]);
  const n = pick(rng, [4, 5]);
  const q = Math.round((1 - p) * 100) / 100;
  const nW = ["", "", "zwei", "drei", "vier", "fünf"][n];
  const paths1 = range(0, n - 1).map((i) => "N".repeat(i) + "T" + "N".repeat(n - 1 - i)).join(", ");
  const P0 = q ** n, P1 = n * p * q ** (n - 1), P2 = 1 - P0 - P1;
  const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
  if (!safeRound(P0, 4) || !safeRound(P1, 4) || !safeRound(P2 * 100, 1) || Math.round((1 - r4(P0) - r4(P1)) * 1000) !== Math.round(P2 * 1000) || r4(P0) === r4(P1)) return minStufe3(rng);
  const pt = nTex(p), qt = nTex(q);
  const apx = (v: number): string => (Math.abs(r4(v) - v) < 1e-12 ? nTex(v) : `${nTex(v)}\\approx ${nTex(r4(v))}`);
  const intro = text(...sc.scene(nTex(p).replace("{,}", ",") as Inline, n), "");
  const s1 = step("Wie viele Pfade gibt es mit genau einem Treffer?", [intro, text("Anzahl: ", nf(n, { mistakes: [pm(1, "Es gibt mehrere Pfade; der Treffer kann an verschiedenen Stellen stehen.", "Du hast nur einen Pfad gezählt.", `An welcher der ${nW} Stellen steht der Treffer?`)] }))],
    `An welchen Stellen kann der eine Treffer stehen?`, `${n} Pfade`, [wl("Pfade zählen", `Der Treffer kann an jeder der ${nW} Stellen stehen.`, `\\text{${paths1}}\\,\\Rightarrow\\,${n}`)]);
  const s2 = step("Berechne P(kein Treffer). Runde auf vier Nachkommastellen.", [intro, text("P(X = 0) ≈ ", nf(P0, { round: 4, mistakes: [pm(r4(p ** n), "Das ist die Wahrscheinlichkeit für lauter Treffer.", "Gesucht ist, dass jeder Versuch ein Fehlschlag ist.", "Verwende die Gegenwahrscheinlichkeit 1 − p.")] }))],
    `Jeder der ${n} Versuche geht daneben. Wie oft multiplizierst du die Gegenwahrscheinlichkeit?`, `P(X = 0) ≈ ${num4(P0)}`,
    [wl("Kein Treffer", `Alle ${nW} Versuche gehen daneben.`, `P(X=0)=${qt}^{${n}}=${apx(P0)}`)]);
  const q2 = Math.round(q * q * 1e4) / 1e4;
  s2.hintRetry = `Ein Versuch geht mit ${num4(q)} daneben, zwei Versuche ergeben ${num4(q)} · ${num4(q)} = ${num4(q2)}. Dann kommen die restlichen Versuche dazu.`;
  const s3 = step("Berechne P(genau ein Treffer). Runde auf vier Nachkommastellen.", [intro, text("P(X = 1) ≈ ", nf(P1, { round: 4, mistakes: [pm(r4(p * q ** (n - 1)), "Das ist nur ein einzelner Pfad.", `Es gibt ${nW} Pfade mit genau einem Treffer.`, "Multipliziere die Wahrscheinlichkeit eines Pfades mit der Pfadanzahl.")] }))],
    `Es gibt ${n} Pfade mit genau einem Treffer. Welche Wahrscheinlichkeit hat ein einzelner Pfad?`, `P(X = 1) ≈ ${num4(P1)}`,
    [wl("Ein Treffer", `${capFirst(nW)} Pfade, jeder mit einem Treffer und ${["", "", "einem", "zwei", "drei", "vier"][n]} Fehlschlägen.`, `P(X=1)=${n}\\cdot ${pt}\\cdot ${qt}^{${n - 1}}=${apx(P1)}`)]);
  const single1 = p * q ** (n - 1);
  s3.hintRetry = `Jeder der ${n} Pfade mit genau einem Treffer hat die Wahrscheinlichkeit ${num4(single1)}. Multipliziere sie dann mit ${n}.`;
  const s4 = step("Berechne P(mindestens zwei Treffer) in Prozent, auf Zehntel gerundet.", [intro, text("P(X ≥ 2) ≈ ", nf(P2 * 100, { unit: "%", round: 1, mistakes: [pm(Math.round((1 - P0) * 1000) / 10, "Das ist „mindestens ein Treffer“.", "Gefragt ist „mindestens zwei“: Auch genau ein Treffer ist ausgeschlossen.", "Ziehe P(X = 0) und P(X = 1) von 1 ab."), pm(Math.round((P0 + P1) * 1000) / 10, "Das ist das Gegenereignis („höchstens ein Treffer“).", "Du hast die Wahrscheinlichkeiten für 0 und 1 Treffer addiert.", "Ziehe sie von 1 ab.")] }))],
    `Bei ${n} Versuchen bleiben bei „mindestens zwei Treffern“ die Fälle 0 und 1 Treffer außen vor. Was ziehst du von 1 ab?`, `P(X ≥ 2) ≈ ${(Math.round(P2 * 1000) / 10).toString().replace(".", ",")} %`,
    [wl("Gegenereignis", "Nicht dazu gehören 0 und 1 Treffer.", `P(X\\ge 2)=1-${nTex(P0)}-${nTex(P1)}=${nTex(Math.round(P2 * 1e5) / 1e5)}\\approx ${nTex(Math.round(P2 * 1000) / 10)}\\,\\%`)]);
  s4.hintRetry = `Ziehe zuerst P(X = 0) von 1 ab. Davon kommt dann P(X = 1) noch weg.`;
  return { steps: [s1, s2, s3, s4], context: "n=5 TR" };
}
const num4 = (v: number): string => String(Math.round(v * 1e4) / 1e4).replace(".", ",");

export const mindestensBlock: BlockDef = blk("pfad-mindestens-hoechstens", (level, rng) => (level === 1 ? minStufe1(rng) : level === 2 ? minStufe2(rng) : minStufe3(rng)));
