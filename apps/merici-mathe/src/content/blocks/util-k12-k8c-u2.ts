// Jahrgang 12/13 · Kapitel 8.5 (Teil C, 2): unabh-lernen-erfahrung, unabh-aequivalenz, unabh-kausal-stochastisch, unabh-beguenstigung.
// Siehe scratchpad q/DESIGN-KAP8.md (8.5). Die schweren Blöcke (Äquivalenz, Begünstigung) arbeiten mit Lückenketten statt freien Beweisen.

import type { Content, MathContent, Rng, SelectGap, TreeBranch } from "../types";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import { mcqMulti } from "./util-k12-k2";
import { qText } from "./util-k12-k8b";
import { E1, F1, EVCTX, SYM_PAIRS, evSentence, ffContent, type FF } from "./util-k12-k8-tafel";
import {
  renameEF, type Draft, type MOpt, type Rat, type Tab,
  R1, bf, choiceOpts, dTex, dText, evPair, indepTab, nf, nonTrivial, pick, pm, rCmp, rEq, rMul, rSub, rDiv, rText, rTex, rVal, rat, shiftTab, step, tabIndep, tabN, text, until, wl, shuffle, randInt, DICE2, COINS3, COINS2, legendLine, countOf, probOf, type Space, type EvPair, rIsDec, range,
} from "./util-k12-k8c";
import { blk } from "./util-k12-k8";

const SYMS = SYM_PAIRS;
const tabFF = (t: Tab): FF => ({ a: [t.a, 1], b: [t.b, 1], c: [t.c, 1], d: [t.d, 1] });
/** Auswahl-Lücken in Formeln zeigen ihre Optionen als schlichten Text (kein TeX): ∩, „nicht E“ statt Überstrich, Leerzeichen um + */
const plainOpt = (t: string): string => t.replace(/\\cap ?/g, " ∩ ").replace(/\\overline\{(\w)\}/g, "nicht $1").replace(/\+/g, " + ").replace(/ {2,}/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")");
const OVER = (s: string): string => `\\overline{${s}}`;
const selSlot = (options: string[], answer: number, msgs: Record<number, string> = {}): SelectGap => ({
  gap: "select", options, answer,
  ...(Object.keys(msgs).length ? { mistakes: Object.entries(msgs).filter(([k]) => Number(k) !== answer).map(([k, message]) => ({ option: Number(k), message })) } : {}),
});
/** Optionen mischen und Index der richtigen angeben */
function shuffled(rng: Rng, opts: string[], right: string): { options: string[]; answer: number } {
  const o = shuffle(rng, opts);
  return { options: o, answer: o.indexOf(right) };
}
const pcount = (sp: Space, ...fs: ((o: number[]) => boolean)[]): number => countOf(sp, ...fs);

// ===========================================================================
// unabh-lernen-erfahrung

type Dir = "up" | "down" | "same";
const dirOf = (cond: Rat, base: Rat): Dir => { const c = rCmp(cond, base); return c > 0 ? "up" : c < 0 ? "down" : "same"; };
const dirWord: Record<Dir, string> = { up: "wahrscheinlicher", down: "unwahrscheinlicher", same: "genauso wahrscheinlich" };

/** Auswahl: Wirkung des Wissens (steigt / sinkt / bleibt) */
function dirOpts(target: string, known: string, dir: Dir, base: Rat, cond: Rat): MOpt[] {
  const why = `${target} hat ohne Wissen die Wahrscheinlichkeit ${rText(base, "frac")}, mit dem Wissen über ${known} ${rText(cond, "frac")}.`;
  const mk = (d: Dir, text: string, msg: string): MOpt => ({ text, ok: d === dir, msg, why, next: "Vergleiche die beiden Wahrscheinlichkeiten." });
  return [
    mk("up", `${target} wird wahrscheinlicher.`, "Vergleiche P mit und ohne Wissen: Der Wert steigt nicht."),
    mk("down", `${target} wird unwahrscheinlicher.`, "Vergleiche P mit und ohne Wissen: Der Wert sinkt nicht."),
    mk("same", `${target} bleibt gleich wahrscheinlich.`, "Die beiden Wahrscheinlichkeiten sind nicht gleich."),
    { text: `${target} tritt sicher ein.`, ok: false, msg: "Die Wahrscheinlichkeit wird nicht 1.", why, next: "Vergleiche die beiden Wahrscheinlichkeiten." },
  ];
}

/** Bild aller Ausgänge: Baum der Münzwürfe (W/Z, ohne Wahrscheinlichkeiten und ohne markierte Pfade) bzw. Raster der 36 Würfelpaare */
function spacePic(sp: Space): Content {
  if (sp.id === "dice2") {
    const d6 = range(1, 6).map(String);
    return keyless({ t: "chance", devices: [{ k: "outcomes", rows: d6, cols: d6, rowName: "1. Würfel", colName: "2. Würfel", cells: "pairs" }] });
  }
  const n = sp.outs[0].length;
  const grow = (d: number, pre: string): TreeBranch[] => ["W", "Z"].map((l) => (d === 1 ? { label: [l], end: [pre + l] } : { label: [l], children: grow(d - 1, pre + l) }));
  return keyless({ t: "tree", children: grow(n, ""), endHead: "Ausgang" });
}
/** Lösungsweg: Münzbaum mit den Ereignissen an den Ausgängen (W = 1, Z = 2), z. B. „WZW · E, F“ */
function spacePicMarked(sp: Space, evs: { sym: string; f: (o: number[]) => boolean }[]): Content | null {
  if (sp.id === "dice2") return null;
  const n = sp.outs[0].length;
  const tag = (path: string): string => {
    const o = [...path].map((ch) => (ch === "W" ? 1 : 2));
    const hit = evs.filter((ev) => ev.f(o)).map((ev) => ev.sym);
    return hit.length ? `${path} · ${hit.join(", ")}` : path;
  };
  const grow = (d: number, pre: string): TreeBranch[] => ["W", "Z"].map((l) => (d === 1 ? { label: [l], end: [tag(pre + l)] } : { label: [l], children: grow(d - 1, pre + l) }));
  return { t: "tree", children: grow(n, ""), endHead: "Ausgang" };
}
/** Einleitung lesbar: Münzen mit W/Z wie im Baum, kein Umbruch vor dem Doppelpunkt nach $E$; zählt wie die frühere Fassung */
/** Folgeschritt: Einleitung und Bild stehen schon über Schritt 1 – nur der neue Knoten; zählt wie [...pre, node] */
const later = (pre: Content[], node: Content): Content[] => [keyLike(node, [...pre, node])];
const introNode = (str: string): Content => {
  const shown = str.replace("(1 = Wappen, 2 = Zahl)", "(W = Wappen, Z = Zahl)").replace(/\$: /g, "$\u2060: ");
  return shown === str ? text(str) : keyLike(text(shown), text(str));
};

/** „der 1. Würfel …“ → „der erste Würfel …“ (vermeidet Punkt im Tipp) */
const ordWords = (s: string): string => s.replace(/\b1\.\s/g, "erste ").replace(/\b2\.\s/g, "zweite ").replace(/\b3\.\s/g, "dritte ");
function lernL(rng: Rng, level: 1 | 2): Draft {
  const dir0 = pick(rng, ["up", "up", "down", "down", "same"] as Dir[]);
  const spaces = level === 1 ? [DICE2, COINS3] : [DICE2, COINS3, COINS2];
  const rev = level === 2;
  const pr = evPair(rng, spaces, (p) => {
    const tgt = rev ? p.pe : p.pf, cnd = rev ? p.pf : p.pe;
    const c = rDiv(p.pef, cnd);
    return nonTrivial(p.pe) && nonTrivial(p.pf) && nonTrivial(p.pef) && nonTrivial(c) && nonTrivial(tgt) && dirOf(c, tgt) === dir0 && (dir0 !== "same" ? !p.indep : p.indep);
  });
  const [e, f] = pick(rng, SYMS);
  const sp = pr.sp;
  const [known, kEv, tgt, tEv] = rev ? [f, pr.f, e, pr.e] : [e, pr.e, f, pr.f];
  const pBase = rev ? pr.pe : pr.pf, pKnown = rev ? pr.pf : pr.pe;
  const cond = rDiv(pr.pef, pKnown);
  const dir = dirOf(cond, pBase);
  const intro: Content[] = [introNode(`${sp.intro} ${legendLine(e, pr.e.text)} ${legendLine(f, pr.f.text)}`)];
  const cnt = (ev: { f: (o: number[]) => boolean }) => pcount(sp, ev.f);
  const marked = spacePicMarked(sp, [{ sym: e, f: pr.e.f }, { sym: f, f: pr.f.f }]);
  const nBoth = pcount(sp, pr.e.f, pr.f.f);
  const pic = spacePic(sp);
  const s1 = step(`Berechne $P(${tgt})$ als Bruch.`, [...intro, pic, text(`$P(${tgt})=$`, bf(pBase))],
    `Welche Ergebnisse gehören zu „${ordWords(tEv.text)}“? Zähle sie aus.`, `P(${tgt}) = ${rText(pBase, "frac")}`,
    [wl(`Ereignis ${tgt}`, `${cnt(tEv)} von ${sp.n} Ergebnissen.`, `P(${tgt})=\\frac{${cnt(tEv)}}{${sp.n}}${`\\frac{${cnt(tEv)}}{${sp.n}}` === rTex(pBase, "frac") ? "" : `=${rTex(pBase, "frac")}`}`)]);
  const s2 = step(`Berechne $P_{${known}}(${tgt})$ als Bruch.`, later([...intro, pic], text(`$P_{${known}}(${tgt})=$`, bf(cond, [[pBase, `Das ist P(${tgt}) ohne das Wissen über ${known}.`], [rDiv(pr.pef, tgt === e ? pr.pe : pr.pf), `Das ist die Gegenrichtung: Die Bedingung ist ${known}.`]]))),
    `Von den Ergebnissen, die zu ${known} gehören: Wie viele gehören auch zu ${tgt}?`, `P_${known}(${tgt}) = ${rText(cond, "frac")}`,
    [{ ...wl("Bedingte Wahrscheinlichkeit", `${nBoth} der ${cnt(kEv)} Ergebnisse von ${known} gehören auch zu ${tgt}.`, `P_{${known}}(${tgt})=\\frac{P(${known}\\cap ${tgt})}{P(${known})}=\\frac{\\frac{${nBoth}}{${sp.n}}}{\\frac{${cnt(kEv)}}{${sp.n}}}=${rTex(cond, "frac")}`), ...(marked ? { show: [marked] } : {}) }]);
  const tname = `$${tgt}$`;
  const opts = dirOpts(tname, `$${known}$`, dir, pBase, cond).map((o) => ({ ...o, why: o.why?.replace(/\$/g, "") }));
  const s3 = step(`Wenn man weiß, dass ${known} eingetreten ist: Wie verändert sich die Einschätzung für ${tgt}?`, later(intro, choiceOpts(rng, opts)),
    `Vergleiche P(${tgt}) mit P_${known}(${tgt}). Wird ${tgt} wahrscheinlicher, unwahrscheinlicher oder bleibt es gleich?`, `${dirWord[dir]}`,
    [wl("Vergleich", "Wissen kann die Wahrscheinlichkeit ändern.", dir === "same" ? `P_{${known}}(${tgt})=${rTex(cond, "frac")}=P(${tgt})` : `P_{${known}}(${tgt})=${rTex(cond, "frac")}${dir === "up" ? ">" : "<"}${rTex(pBase, "frac")}=P(${tgt})`)]);
  s3.hintRetry = `Ohne Wissen ist ${tgt} mit ${rText(pBase, "frac")} wahrscheinlich. Wie groß ist dieser Wert mit dem Wissen aus Schritt 2?`;
  void pKnown; void kEv;
  return renameEF({ steps: [s1, s2, s3], context: `${sp.id} ${dir}` }, e, f);
}

const COLS: [string, string][] = [["rot", "blau"], ["grün", "gelb"], ["schwarz", "weiß"]];
function lernL3(rng: Rng): Draft {
  const [ca, cb] = pick(rng, COLS);
  const N = randInt(rng, 5, 9);
  const r = randInt(rng, 2, N - 2), b = N - r;
  const second = rng() < 0.5 ? "A" : "B";
  const [e, f] = pick(rng, SYMS);
  const cF = second === "A" ? ca : cb;
  const intro: Content[] = [text(`In einer Urne liegen ${r} ${ca}e und ${b} ${cb}e Kugeln. Es werden zwei Kugeln nacheinander ohne Zurücklegen gezogen. $${e}$: Die 1. Kugel ist ${ca}. $${f}$: Die 2. Kugel ist ${cF}.`)];
  const pE = rat(r, N);
  const pEF_cond = second === "A" ? rat(r - 1, N - 1) : rat(b, N - 1); // P_E(F)
  const pFE_cond = second === "A" ? rat(r - 1, N - 1) : rat(r, N - 1); // P_F(E)
  const dir = dirOf(pFE_cond, pE);
  const wEF = second === "A" ? `\\frac{${r - 1}}{${N - 1}}` : `\\frac{${b}}{${N - 1}}`;
  const s1 = step(`Berechne $P_{${e}}(${f})$ als Bruch.`, [...intro, text(`$P_{${e}}(${f})=$`, bf(pEF_cond))],
    `In der Urne sind ${r} ${ca}e und ${b} ${cb}e Kugeln. Wie viele ${cF}e sind nach der ersten Kugel noch da?`, `P_${e}(${f}) = ${rText(pEF_cond, "frac")}`,
    [wl("Nach der 1. Kugel", `Es sind noch ${N - 1} Kugeln da.`, `P_{${e}}(${f})=${wEF}=${rTex(pEF_cond, "frac")}`)]);
  const pF = rat(second === "A" ? r : b, N);
  const pEF = second === "A" ? rMul(rat(r, N), rat(r - 1, N - 1)) : rMul(rat(r, N), rat(b, N - 1));
  const s2 = step(`Berechne $P_{${f}}(${e})$ als Bruch.`, [...intro, text(`$P_{${f}}(${e})=$`, bf(pFE_cond, [[pEF_cond === pFE_cond ? pE : pEF_cond, `Das ist die Gegenrichtung oder P(${e}) allein. Die Bedingung ist ${f}.`]]))],
    `Bekannt ist ${f}. Welche Ergebnisse gehören zu ${f}, und bei wie vielen davon ist ${e} eingetreten?`, `P_${f}(${e}) = ${rText(pFE_cond, "frac")}`,
    [wl("Formel", "Schnitt durch die Wahrscheinlichkeit der Bedingung.", `P_{${f}}(${e})=\\frac{P(${e}\\cap ${f})}{P(${f})}=\\frac{${rTex(pEF, "frac")}}{${rTex(pF, "frac")}}=${rTex(pFE_cond, "frac")}`)]);
  s2.hintRetry = `Es gibt ${r} ${ca}e und ${b} ${cb}e Kugeln. Setze den Schnitt in den Zähler und P(${f}) in den Nenner.`;
  const mkO = (d: Dir, t: string, msg: string): MOpt => ({ text: t, ok: d === dir, msg, why: `Ohne Wissen ist $${e}$ mit ${rText(pE, "frac")} wahrscheinlich, mit dem Wissen über $${f}$ mit ${rText(pFE_cond, "frac")}.`.replace(/\$/g, ""), next: "Vergleiche P_F(E) mit P(E)." });
  const opts: MOpt[] = [
    mkO("up", `Die Wahrscheinlichkeit für ${e} wird größer.`, "Der Wert wird nicht größer."),
    mkO("down", `Die Wahrscheinlichkeit für ${e} wird kleiner.`, "Der Wert wird nicht kleiner."),
    { text: `Man kann nichts sagen, weil der 1. Zug zuerst stattfand.`, ok: false, msg: "Es geht um unser Wissen, nicht um die zeitliche Reihenfolge: Auch eine spätere Information ändert die Einschätzung für einen früheren Zug.", why: "Die Information über den 2. Zug ist bekannt.", next: "Rechne P_F(E) aus und vergleiche mit P(E)." },
    { text: `Die Wahrscheinlichkeit für ${e} bleibt gleich.`, ok: false, msg: "Die beiden Wahrscheinlichkeiten sind nicht gleich.", why: `Ohne Wissen ist ${e} mit ${rText(pE, "frac")}, mit dem Wissen über ${f} mit ${rText(pFE_cond, "frac")} wahrscheinlich.`, next: "Vergleiche P_F(E) mit P(E)." },
  ];
  const s3 = step(`Es ist bekannt, dass ${f} eingetreten ist. Wie verändert das die Einschätzung für ${e}?`, [...intro, choiceOpts(rng, opts)],
    `Vergleiche P_${f}(${e}) mit P(${e}). Wird ${e} damit wahrscheinlicher oder unwahrscheinlicher?`, dir === "up" ? "größer" : "kleiner",
    [wl("Vergleich", "Auch eine spätere Information ändert die Einschätzung für einen früheren Zug.", `P_{${f}}(${e})=${rTex(pFE_cond, "frac")}${dir === "up" ? ">" : "<"}${rTex(pE, "frac")}=P(${e})`)]);
  s3.hintRetry = `Ohne Wissen ist ${e} mit ${rText(pE, "frac")} wahrscheinlich. Wie groß war der Wert mit dem Wissen über ${f} aus Schritt 2?`;
  return renameEF({ steps: [s1, s2, s3], context: `urne ohne ${second}` }, e, f);
}
export const lernenBlock = blk("unabh-lernen-erfahrung", (level, rng) => (level === 1 ? lernL(rng, 1) : level === 2 ? lernL(rng, 2) : lernL3(rng)));

// ===========================================================================
// unabh-aequivalenz

const tenths = (rng: Rng): number => randInt(rng, 2, 8) / 10;
const D1 = (v: number): Rat => rat(Math.round(v * 10), 10);
const isDec3 = (r: Rat): boolean => rIsDec(r, 3);

function aeqL1(rng: Rng): Draft {
  const [e, f] = pick(rng, SYMS);
  const indep = rng() < 0.55;
  const t = until(() => {
    const pe = tenths(rng), pf = tenths(rng);
    const pc = indep ? pf : randInt(rng, 1, 9) / 10; // P_E(F)
    const pef = rMul(D1(pe), D1(pc));
    const pfe = rDiv(pef, D1(pf));
    return { pe, pf, pc, pef, pfe };
  }, (x) => isDec3(x.pef) && isDec3(x.pfe) && rCmp(x.pfe, R1) <= 0 && (indep ? true : !rEq(x.pfe, D1(x.pe))));
  const holds = rEq(t.pfe, D1(t.pe));
  const intro: Content[] = [text(`Für zwei Ereignisse $${e}$ und $${f}$ gilt $P(${e})=${dTex(t.pe)}$, $P(${f})=${dTex(t.pf)}$ und $P_{${e}}(${f})=${dTex(t.pc)}$.`)];
  const s1 = step(`Berechne $P(${e}\\cap ${f})$ als Dezimalzahl.`, [...intro, text(`$P(${e}\\cap ${f})=$`, nf(t.pef, { decimal: true, width: 6, mistakes: [pm(t.pc, `Das ist P_${e}(${f}). Gefragt ist die Wahrscheinlichkeit von ${e} und ${f} zusammen.`, "Du hast die bedingte Wahrscheinlichkeit abgelesen.", "Multipliziere P(E) mit P_E(F).")] }))],
    `Gegeben sind $P(${e})=${dTex(t.pe)}$ und $P_{${e}}(${f})=${dTex(t.pc)}$. Welches Produkt ergibt $P(${e}\\cap ${f})$?`, `P(${e}∩${f}) = ${dText(rVal(t.pef))}`,
    [wl("Multiplikationssatz", "Erst E, dann F unter der Bedingung E.", `P(${e}\\cap ${f})=P(${e})\\cdot P_{${e}}(${f})=${dTex(t.pe)}\\cdot ${dTex(t.pc)}=${rTex(t.pef, "dec")}`)]);
  const s2 = step(`Berechne $P_{${f}}(${e})$ als Dezimalzahl.`, [...intro, text(`$P_{${f}}(${e})=$`, nf(t.pfe, { decimal: true, width: 6, mistakes: [pm(t.pc, `Das ist P_${e}(${f}). Jetzt ist ${f} die Bedingung.`, "Du hast die Richtung nicht gewechselt.", "Teile durch die Wahrscheinlichkeit des bedingenden Ereignisses."), pm(rVal(rDiv(t.pef, D1(t.pe))), `Teile durch P(${f}), denn ${f} ist die Bedingung.`, "Du hast durch das falsche Ereignis geteilt.", "Das bedingende Ereignis steht im Index.")] }))],
    `Jetzt ist ${f} die Bedingung. Durch welche Wahrscheinlichkeit teilst du?`, `P_${f}(${e}) = ${dText(rVal(t.pfe))}`,
    [wl("Bedingte Wahrscheinlichkeit", "Schnitt durch die Bedingung.", `P_{${f}}(${e})=\\frac{P(${e}\\cap ${f})}{P(${f})}=\\frac{${rTex(t.pef, "dec")}}{${dTex(t.pf)}}=${rTex(t.pfe, "dec")}`)]);
  s2.hintRetry = `Der Schnitt aus Schritt 1 ist ${rText(t.pef, "dec")}. Teile ihn durch P(${f}), die Bedingung.`;
  const why = `P_${f}(${e}) = ${dText(rVal(t.pfe))} und P(${e}) = ${dText(t.pe)}.`;
  const opts: MOpt[] = [
    { text: `Ja, $${e}$ und $${f}$ sind stochastisch unabhängig.`, ok: holds, msg: "Vergleiche die beiden Werte genau.", why, next: "Gilt die Gleichung, sind E und F unabhängig." },
    { text: `Nein, $${e}$ und $${f}$ sind stochastisch abhängig.`, ok: !holds, msg: "Vergleiche die beiden Werte genau.", why, next: "Gilt die Gleichung nicht, sind E und F abhängig." },
    { text: `Ja, aber $${e}$ und $${f}$ sind trotzdem stochastisch abhängig.`, ok: false, msg: "Die Bedingungen sind gleichwertig: Gilt die eine, gilt auch die andere.", why, next: "Unabhängig heißt P_F(E) = P(E) und P_E(F) = P(F), eines folgt aus dem anderen." },
    { text: `Nein, aber $${e}$ und $${f}$ sind trotzdem stochastisch unabhängig.`, ok: false, msg: "Die Bedingungen sind gleichwertig: Gilt die eine nicht, gilt auch die andere nicht.", why, next: "Unabhängig heißt P_F(E) = P(E) und P_E(F) = P(F), eines folgt aus dem anderen." },
  ];
  const s3 = step(`Gilt $P_{${f}}(${e})=P(${e})$? Was folgt daraus für $${e}$ und $${f}$?`, [...intro, choiceOpts(rng, opts)],
    `Gilt $P_{${f}}(${e})=P(${e})$? Ist das gleichbedeutend mit Unabhängigkeit?`, holds ? "Gleich: unabhängig." : "Verschieden: abhängig.",
    [wl("Vergleich", "Beide Richtungen sind gleichwertig.", holds ? `P_{${f}}(${e})=${rTex(t.pfe, "dec")}=P(${e})` : `P_{${f}}(${e})=${rTex(t.pfe, "dec")}\\neq ${dTex(t.pe)}=P(${e})`)]);
  s3.hintRetry = `P_${f}(${e}) ist ${rText(t.pfe, "dec")}. Wie groß war P(${e}) aus Schritt 2?`;
  void tabIndep;
  return renameEF({ steps: [s1, s2, s3], context: `zahlen ${holds ? "unabh" : "abh"}` }, e, f);
}

/** Lückenkette als aligned: Zeilen mit „⇒“ am Anfang */
const chainTex = (lines: string[]): string => `\\begin{aligned}${lines.map((l, i) => (i === 0 ? `&${l}` : `&\\Rightarrow\\ ${l}`)).join(" \\\\ ")}\\end{aligned}`;

interface Chain { lines: string[]; slots: SelectGap[]; solution: string[]; note: string }
function chainOf(rng: Rng, kind: 1 | 2 | 3 | 4, e: string, f: string): Chain {
  const PE = `P(${e})`, PF = `P(${f})`, PnE = `P(${OVER(e)})`, PnF = `P(${OVER(f)})`, PEF = `P(${e}\\cap ${f})`;
  const optsFor = (right: string, extra: string[]): { options: string[]; answer: number; msgs: Record<number, string> } => {
    const set = shuffle(rng, [right, ...extra].slice(0, 4));
    return { options: set.map(plainOpt), answer: set.indexOf(right), msgs: {} };
  };
  const mk = (right: string, wrongs: [string, string][]): SelectGap => {
    const set = shuffle(rng, [right, ...wrongs.map((w) => w[0])]);
    const msgs: Record<number, string> = {};
    wrongs.forEach(([w, m]) => { msgs[set.indexOf(w)] = m; });
    return selSlot(set.map(plainOpt), set.indexOf(right), msgs);
  };
  void optsFor;
  if (kind === 1) { // P_E(F) = P(F) ⇒ P(E∩F)/P(E) = P(F) ⇒ P(E∩F) = P(E)·P(F)
    const bed = (_r: string) => `Im Nenner steht das bedingende Ereignis (im Index): ${e}.`;
    return { lines: [`P_{${e}}(${f})=${PF}`, `\\frac{${PEF}}{\\slot{0}}=${PF}`, `${PEF}=\\slot{1}\\cdot ${PF}`], note: "Definition der bedingten Wahrscheinlichkeit, dann mit dem Nenner multiplizieren.",
      slots: [mk(PE, [[PF, bed(PF)], [PnE, "Im Nenner steht das bedingende Ereignis, nicht sein Gegenereignis."], [PEF, "Der Schnitt steht schon im Zähler."]]), mk(PE, [[PnE, "Teile durch P(E) und überlege, was links übrig bleibt: Der Faktor ist wieder P(E)."], [PEF, "Der Schnitt steht schon links."], [PnF, "Beim Umstellen kommt kein Gegenereignis vor."]])], solution: [PE, PE] };
  }
  if (kind === 2) { // P_F(E) = P(E) ⇒ P(E∩F)/P(F) = P(E) ⇒ P(E∩F) = P(F)·P(E)
    return { lines: [`P_{${f}}(${e})=${PE}`, `\\frac{${PEF}}{\\slot{0}}=${PE}`, `${PEF}=\\slot{1}\\cdot ${PE}`], note: "Definition der bedingten Wahrscheinlichkeit, dann mit dem Nenner multiplizieren.",
      slots: [mk(PF, [[PE, `Im Nenner steht das bedingende Ereignis (im Index): ${f}.`], [PnF, "Im Nenner steht das bedingende Ereignis, nicht sein Gegenereignis."], [PEF, "Der Schnitt steht schon im Zähler."]]), mk(PF, [[PnF, "Teile durch P(F) und überlege, was links übrig bleibt: Der Faktor ist wieder P(F)."], [PEF, "Der Schnitt steht schon links."], [PnE, "Beim Umstellen kommt kein Gegenereignis vor."]])], solution: [PF, PF] };
  }
  if (kind === 3) { // P(E∩F) = P(E)·P(F) ⇒ P(E∩F)/P(E) = P(F) ⇒ P_E(F) = P(F)
    return { lines: [`${PEF}=${PE}\\cdot ${PF}`, `\\frac{${PEF}}{\\slot{0}}=${PF}`, `P_{${e}}(${f})=\\slot{1}`], note: "Beide Seiten durch P(E) teilen.",
      slots: [mk(PE, [[PF, "Teile durch P(E), dann bleibt rechts P(F) übrig."], [PnE, "Teile durch P(E), nicht durch das Gegenereignis."], [PEF, "Der Schnitt steht schon im Zähler."]]), mk(PF, [[PE, "Links steht jetzt P_E(F); rechts bleibt P(F), nicht P(E)."], [PnF, "Rechts steht P(F), nicht das Gegenereignis."], [PEF, "Der Schnitt kommt rechts nicht mehr vor."]])], solution: [PE, PF] };
  }
  return { lines: [`${PEF}=${PE}\\cdot ${PF}`, `\\frac{${PEF}}{\\slot{0}}=${PE}`, `P_{${f}}(${e})=\\slot{1}`], note: "Beide Seiten durch P(F) teilen.",
    slots: [mk(PF, [[PE, "Teile durch P(F), dann bleibt rechts P(E) übrig."], [PnF, "Teile durch P(F), nicht durch das Gegenereignis."], [PEF, "Der Schnitt steht schon im Zähler."]]), mk(PE, [[PF, "Links steht jetzt P_F(E); rechts bleibt P(E), nicht P(F)."], [PnE, "Rechts steht P(E), nicht das Gegenereignis."], [PEF, "Der Schnitt kommt rechts nicht mehr vor."]])], solution: [PF, PE] };
}
const chainContent = (c: Chain): MathContent => ({ t: "math", tex: chainTex(c.lines), slots: c.slots, align: "left" });
const chainFilled = (c: Chain): string => chainTex(c.lines.map((l, i) => l.replace(/\\slot\{(\d)\}/g, (_m, k) => c.solution[Number(k)]).replace(String(i), String(i))));

function aeqL2(rng: Rng): Draft {
  const [e, f] = pick(rng, SYMS);
  const k1 = pick(rng, [1, 2] as const), k2 = pick(rng, [3, 4] as const);
  const c1 = chainOf(rng, k1, e, f), c2 = chainOf(rng, k2, e, f);
  const s1 = step("Ergänze die Umformung. Die Auswahl zeigt jeweils vier Wahrscheinlichkeiten.", [chainContent(c1)],
    `In der ersten Zeile steht $P_{${k1 === 1 ? e : f}}(${k1 === 1 ? f : e})=P(${k1 === 1 ? f : e})$. Welche Wahrscheinlichkeit steht im Nenner?`, "Die Definition der bedingten Wahrscheinlichkeit liefert das Produktkriterium.",
    [wl("Kette", c1.note, chainFilled(c1))]);
  s1.hintRetry = `Im Index steht ${k1 === 1 ? e : f}, also gehört P(${k1 === 1 ? e : f}) in den Nenner.`;
  const s2 = step("Ergänze auch diese Umformung.", [chainContent(c2)],
    `Im Produkt $P(${e}\\cap ${f})$ willst du eine Bedingung freistellen. Durch welche Wahrscheinlichkeit teilst du?`, "Aus dem Produktkriterium folgt die Gleichung mit der bedingten Wahrscheinlichkeit.",
    [wl("Kette", c2.note, chainFilled(c2))]);
  s2.hintRetry = `Im Index steht ${k2 === 3 ? e : f}, also gehört P(${k2 === 3 ? e : f}) in den Nenner.`;
  // S3: Zahlen
  const a = tenths(rng), b = until(() => tenths(rng), (x) => x !== a);
  const useProd = rng() < 0.5;
  const res = rMul(D1(a), D1(b));
  const intro3 = useProd
    ? `Die Ereignisse $${e}$ und $${f}$ sind stochastisch unabhängig. Es gilt $P(${e})=${dTex(a)}$ und $P(${f})=${dTex(b)}$.`
    : `Es gilt $P(${f})=${dTex(b)}$ und $P_{${e}}(${f})=${dTex(b)}$. Außerdem ist $P(${e})=${dTex(a)}$.`;
  const s3 = step(`Berechne $P(${e}\\cap ${f})$ als Dezimalzahl.`, [text(intro3), text(`$P(${e}\\cap ${f})=$`, nf(res, { decimal: true, width: 6, mistakes: [pm(a + b, "Bei Unabhängigkeit wird multipliziert, nicht addiert.", "Du hast die Wahrscheinlichkeiten addiert.", "Nutze das Produktkriterium."), pm(Math.min(a, b), "Das ist nur eine der beiden Wahrscheinlichkeiten.", "Du hast nicht multipliziert.", "Beide Wahrscheinlichkeiten werden multipliziert.")] }))],
    `Gegeben sind $P(${e})=${dTex(a)}$ und $P(${f})=${dTex(b)}$. Wie lautet das Produkt?`, `${dText(rVal(res))}`,
    [wl("Produktkriterium", useProd ? "E und F sind unabhängig." : "Aus P_E(F) = P(F) folgt die Unabhängigkeit.", `P(${e}\\cap ${f})=P(${e})\\cdot P(${f})=${dTex(a)}\\cdot ${dTex(b)}=${rTex(res, "dec")}`)]);
  void k1; void k2;
  return renameEF({ steps: [s1, s2, s3], context: `kette ${k1}${k2}` }, e, f);
}

const EQ_RIGHT = (e: string, f: string): { t: string; msg: string }[] => [
  { t: `P_{${e}}(${f})=P(${f})`, msg: "Das ist die Definition der Unabhängigkeit." },
  { t: `P_{${e}}(${f})=P_{${OVER(e)}}(${f})`, msg: "Gleicher Anteil von F in E und in nicht E bedeutet Unabhängigkeit." },
  { t: `P(${e}\\cap ${f})=P(${e})\\cdot P(${f})`, msg: "Das ist das Produktkriterium." },
  { t: `P_{${f}}(${e})=P(${e})`, msg: "Die Gegenrichtung ist gleichwertig." },
  { t: `P(${e}\\cap ${OVER(f)})=P(${e})\\cdot P(${OVER(f)})`, msg: "Auch die Gegenereignisse sind unabhängig." },
  { t: `P_{${e}}(${OVER(f)})=P(${OVER(f)})`, msg: "Auch mit dem Gegenereignis gilt die Definition." },
];
const EQ_WRONG = (e: string, f: string): { t: string; msg: string }[] => [
  { t: `P(${e}\\cap ${f})=0`, msg: "Das beschreibt Ereignisse, die sich ausschließen. Dann gilt P_E(F) = 0, und das ist meist nicht P(F)." },
  { t: `P_{${e}}(${f})=P_{${f}}(${e})`, msg: "Das gilt nur, wenn P(E) = P(F) ist; es sagt nichts über Unabhängigkeit." },
  { t: `P(${e}\\cap ${f})=P(${e})+P(${f})`, msg: "Bei Unabhängigkeit wird multipliziert, nicht addiert." },
  { t: `P_{${e}}(${f})=P(${e})`, msg: "Verwechselt: Bei Unabhängigkeit ist P_E(F) gleich P(F), nicht gleich P(E)." },
  { t: `P(${e})=P(${f})`, msg: "Gleich große Einzelwahrscheinlichkeiten sagen nichts über Unabhängigkeit." },
  { t: `P(${e}\\cup ${f})=P(${e})+P(${f})`, msg: "Das gilt für Ereignisse, die sich ausschließen." },
];

function aeqL3(rng: Rng): Draft {
  const [e, f] = pick(rng, SYMS);
  const pe = until(() => tenths(rng), (x) => x < 0.9), pf = until(() => tenths(rng), (x) => x !== pe || rng() < 0.3);
  const rE = D1(pe), rF = D1(pf), both = rMul(rE, rF);
  const v = pick(rng, [1, 2] as const); // 1: E ∩ F̄, 2: Ē ∩ F
  const lhs = v === 1 ? `P(${e}\\cap ${OVER(f)})` : `P(${OVER(e)}\\cap ${f})`;
  const val = v === 1 ? rSub(rE, both) : rSub(rF, both);
  const prod = v === 1 ? rMul(rE, rSub(R1, rF)) : rMul(rSub(R1, rE), rF);
  const given = `Die Ereignisse $${e}$ und $${f}$ sind stochastisch unabhängig. Es gilt $P(${e})=${dTex(pe)}$ und $P(${f})=${dTex(pf)}$.`;
  const base = v === 1 ? `P(${e})` : `P(${f})`;
  const s1 = step(`Berechne ${`$${lhs}$`} mit $${lhs}=${base}-P(${e}\\cap ${f})$ als Dezimalzahl.`, [text(given), text(`$${lhs}=$`, nf(val, { decimal: true, width: 6, mistakes: [pm(rVal(both), `Das ist P(${e} ∩ ${f}), nicht der gefragte Schnitt.`, "Du hast den Schnitt mit dem Gegenereignis nicht gebildet.", "Ziehe P(E ∩ F) von der Wahrscheinlichkeit ab.")] }))],
    `Gegeben sind $P(${e})=${dTex(pe)}$ und $P(${f})=${dTex(pf)}$. Wie groß ist $P(${e}\\cap ${f})$ bei Unabhängigkeit?`, `${dText(rVal(val))}`,
    [wl("Schnitt", "Produktkriterium.", `P(${e}\\cap ${f})=${dTex(pe)}\\cdot ${dTex(pf)}=${rTex(both, "dec")}`), wl("Abziehen", "Der Rest von " + (v === 1 ? e : f) + ".", `${lhs}=${base}-P(${e}\\cap ${f})=${v === 1 ? dTex(pe) : dTex(pf)}-${rTex(both, "dec")}=${rTex(val, "dec")}`)]);
  s1.hintRetry = `Bei Unabhängigkeit ist der Schnitt ${dText(pe)} · ${dText(pf)}.`;
  const compl = v === 1 ? `P(${OVER(f)})` : `P(${OVER(e)})`;
  const s2 = step(`Berechne $${base}\\cdot ${compl}$ als Dezimalzahl.`, [text(given), text(`$${base}\\cdot ${compl}=$`, nf(prod, { decimal: true, width: 6, mistakes: [pm(rVal(both), "Du brauchst die Wahrscheinlichkeit des Gegenereignisses.", "Du hast mit P(F) statt mit dem Gegenereignis gerechnet.", "Bilde zuerst die Gegenwahrscheinlichkeit: 1 minus die Wahrscheinlichkeit.")] }))],
    `Gesucht ist $${compl}$. Wie hängt das mit ${v === 1 ? `P(${f})` : `P(${e})`} zusammen?`, `${dText(rVal(prod))}`,
    [wl("Produkt", "Gegenwahrscheinlichkeit einsetzen.", `${base}\\cdot ${compl}=${v === 1 ? dTex(pe) : dTex(pf)}\\cdot ${rTex(v === 1 ? rSub(R1, rF) : rSub(R1, rE), "dec")}=${rTex(prod, "dec")}`)]);
  s2.hintRetry = `Die Gegenwahrscheinlichkeit ist ${rText(v === 1 ? rSub(R1, rF) : rSub(R1, rE), "dec")}. Der zweite Faktor ist ${v === 1 ? dText(pe) : dText(pf)}.`;
  // S3: Lückenkette
  const [p1, p2, nP1, nP2] = v === 1 ? [`P(${e})`, `P(${f})`, `P(${OVER(e)})`, `P(${OVER(f)})`] : [`P(${f})`, `P(${e})`, `P(${OVER(f)})`, `P(${OVER(e)})`];
  const mkSel = (right: string, wrong: [string, string][]): SelectGap => {
    const set = shuffle(rng, [right, ...wrong.map((w) => w[0])]);
    const msgs: Record<number, string> = {};
    wrong.forEach(([w, m]) => { msgs[set.indexOf(w)] = m; });
    return selSlot(set.map(plainOpt), set.indexOf(right), msgs);
  };
  const slots = [mkSel(p2, [[p1, "Nach dem Ausklammern bleibt in der Klammer die andere Wahrscheinlichkeit."], [nP2, "In der Klammer steht noch die Wahrscheinlichkeit selbst; das Gegenereignis entsteht erst durch 1 minus."], [nP1, "Es bleibt die Wahrscheinlichkeit des anderen Ereignisses, nicht das Gegenereignis des ausgeklammerten."]]),
    mkSel(nP2, [[p2, "1 minus P(…) ist die Wahrscheinlichkeit des Gegenereignisses."], [p1, "In der Klammer steht 1 minus die Wahrscheinlichkeit des anderen Ereignisses."], [nP1, "Das Gegenereignis gehört zum anderen Ereignis."]])];
  const lines = [`${lhs}=${p1}-P(${e}\\cap ${f})`, `${p1}-${p1}\\cdot ${p2}`, `${p1}\\cdot\\left(1-\\slot{0}\\right)`, `${p1}\\cdot \\slot{1}`];
  const chainTx = `\\begin{aligned}&${lines[0]} \\\\ &=${lines[1]} \\\\ &=${lines[2]} \\\\ &=${lines[3]}\\end{aligned}`;
  const filled = chainTx.replace("\\slot{0}", p2).replace("\\slot{1}", nP2);
  const s3 = step("Ergänze die Umformung (Ausklammern).", [{ t: "math", tex: chainTx, slots, align: "left" } as MathContent],
    `In der zweiten Zeile steht $${p1}-${p1}\\cdot ${p2}$. Welcher Faktor steckt in beiden Teilen?`, `$${lhs}=${p1}\\cdot ${nP2}$`,
    [wl("Ausklammern", "Der Schnitt mit dem Gegenereignis ist wieder ein Produkt: Gegenereignisse unabhängiger Ereignisse sind unabhängig.", filled)]);
  s3.hintRetry = `In ${p1} − ${p1} · ${p2} steckt ${p1} in beiden Teilen. Klammere ${p1} aus.`;
  // S4: Mehrfachauswahl
  const R = EQ_RIGHT(e, f).map((x) => ({ text: `$${x.t}$`, message: x.msg } as { text: string; message: string }));
  const W = EQ_WRONG(e, f).map((x) => ({ text: `$${x.t}$`, message: x.msg, why: "Diese Aussage ist nicht gleichwertig zur Unabhängigkeit.", next: "Unabhängig heißt: Das Wissen über ein Ereignis ändert die Wahrscheinlichkeit des anderen nicht." }));
  const choice = mcqMulti(rng, R, W, 4, 1, 3) ?? mcqMulti(rng, R, W, 4, 1, 2)!;
  const s4 = step(`Welche Aussagen sind gleichwertig zu „$${e}$ und $${f}$ sind stochastisch unabhängig“?`, [choice],
    `Prüfe jede Aussage einzeln: Bleibt die Wahrscheinlichkeit des anderen Ereignisses gleich, wenn du das eine kennst?`, "Gleichwertig sind Definition, Produktkriterium, Gegenrichtung und Gegenereignisse.",
    [wl("Gleichwertige Aussagen", "Mehrere Schreibweisen beschreiben dieselbe Eigenschaft.", `P_{${e}}(${f})=P(${f})\\iff P(${e}\\cap ${f})=P(${e})\\cdot P(${f})\\iff P_{${f}}(${e})=P(${e})`)]);
  s4.hintRetry = `Gleichwertig ist jede Aussage, die nach Umstellen wieder P_${e}(${f}) = P(${f}) ergibt. Prüfe jede Aussage so.`;
  return renameEF({ steps: [s1, s2, s3, s4], context: `gegen ${v}` }, e, f);
}
export const aequivalenzBlock = blk("unabh-aequivalenz", (level, rng) => (level === 1 ? aeqL1(rng) : level === 2 ? aeqL2(rng) : aeqL3(rng)));

// ===========================================================================
// unabh-kausal-stochastisch

const CATS = ["einer verursacht den anderen", "gemeinsame Ursache", "kein Zusammenhang", "nur Zufall"];
interface Ex { t: string; third?: string; why?: string }
const EX_CAUSE: Ex[] = [
  { t: "Betätigen des Lichtschalters / Licht im Raum an" }, { t: "Drücken der Klingel / Läuten im Haus" }, { t: "Vollbremsung / Bremsspuren auf der Straße" }, { t: "Gießen einer Pflanze / feuchte Erde im Topf" }, { t: "Eindrücken der Taste am Aufzug / Aufzug kommt" },
];
const EX_COMMON: Ex[] = [
  { t: "Zahl der Regenschirme in der Bahn / nasse Straßen", third: "Regen", why: "Schirme machen die Straße nicht nass" },
  { t: "Eisverkauf / Sonnenbrände am Strand", third: "Sonnenschein", why: "Eis verursacht keinen Sonnenbrand" },
  { t: "Schuhgröße / Rechtschreibleistung bei Grundschulkindern", third: "Alter der Kinder", why: "Große Füße machen keine guten Rechtschreiber" },
  { t: "Zahl der Feuerwehrleute am Einsatzort / Höhe des Brandschadens", third: "Größe des Brandes", why: "Feuerwehrleute verursachen den Schaden nicht" },
  { t: "Verkauf von Glühwein / Zahl der Skiunfälle", third: "Winterwetter", why: "Glühwein verursacht keine Skiunfälle" },
  { t: "Verkauf von Sonnenbrillen / Verkauf von Eis", third: "Sonnenschein", why: "Sonnenbrillen verursachen keinen Eisverkauf" },
];
const EX_NONE: Ex[] = [
  { t: "Haarfarbe der Lehrerin / Ergebnis eines Münzwurfs" }, { t: "Augenfarbe eines Kindes / Augenzahl beim Würfeln" }, { t: "Wochentag der Geburt / Lieblingsfarbe" }, { t: "Telefonnummer / Körpergröße" },
];
const EX_CHANCE: Ex[] = [
  { t: "Zahl der Störche im Dorf / Zahl der Geburten im Dorf (fünf Jahre lang beide gesunken)" }, { t: "Preis einer Aktie / Zahl der Regentage im Monat (ein Jahr lang beide gestiegen)" }, { t: "Zahl der Sonnenflecken / Zahl der Heimtore einer Mannschaft (in einer Saison parallel)" },
];
const WHYCAT: Record<number, (x: Ex) => string> = {
  0: (x) => (x.why ? `${x.why}: Beide haben dieselbe Ursache.` : "Prüfe, ob wirklich eines der beiden das andere auslöst oder ob eine dritte Größe im Spiel ist."),
  1: () => "Gibt es wirklich eine dritte Größe, die beide beeinflusst?",
  2: () => "Hier gibt es einen Zusammenhang: Überlege, woher er kommt.",
  3: () => "Hier gibt es einen erkennbaren Grund und nicht nur einen zufälligen Gleichlauf.",
};
/** Warum die gewählte Kategorie r nicht zur tatsächlichen Kategorie cat passt */
function whyPair(cat: number, r: number, x: Ex): string {
  if (cat === 0) return r === 1 ? "Hier löst wirklich das eine das andere aus, nicht eine dritte Größe." : r === 2 ? "Hier gibt es einen erkennbaren Mechanismus, nicht zwei unabhängige Größen." : "Der Zusammenhang hat eine erkennbare Ursache, er ist kein reiner Zufall.";
  if (cat === 1) return r === 0 ? `${x.why ?? "Das eine löst das andere nicht aus"}: Nicht das eine löst das andere aus, sondern beide haben dieselbe Ursache.` : r === 2 ? "Der Gleichlauf hat einen Grund: Beide Größen hängen von derselben dritten Größe ab." : "Der Gleichlauf ist kein Zufall: Beide werden von derselben Ursache beeinflusst.";
  if (cat === 2) return r === 0 ? "Zwischen diesen beiden Größen wirkt nichts aufeinander." : r === 1 ? "Es gibt keine dritte Größe, die auf beide wirkt." : "Hier besteht gar kein Zusammenhang, auch kein zufälliger Gleichlauf.";
  return r === 0 ? "Ein paralleler Verlauf in den Daten belegt keine Ursache-Wirkung." : r === 1 ? "Der Gleichlauf hat keine gemeinsame Ursache; er ist zufällig entstanden." : "Die Werte laufen zwar parallel, aber ohne inhaltlichen Zusammenhang.";
}

function kausL1(rng: Rng): Draft {
  const picks: Ex[] = [pick(rng, EX_CAUSE), pick(rng, EX_COMMON), pick(rng, EX_NONE), pick(rng, EX_CHANCE)];
  const order = shuffle(rng, [0, 1, 2, 3]);
  const left = order.map((i) => picks[i].t);
  const answer = order; // Index = Kategorie
  const mistakes = order.flatMap((cat, li) => [0, 1, 2, 3].filter((r) => r !== cat).map((r) => ({
    left: li, right: r,
    message: r === 0 && cat === 1 ? `${picks[cat].why}: Beide haben dieselbe Ursache.` : WHYCAT[r](picks[cat]),
    why: whyPair(cat, r, picks[cat]),
  })));
  const match: Content = { t: "match", left, right: CATS, answer, mistakes };
  const s1 = step("Ordne jede Situation zu: Was erklärt den Zusammenhang?", [match],
    `Bei „${left.reduce((a, b) => (a.length <= b.length ? a : b))}“: Löst eine Größe die andere aus, wirkt eine dritte, oder ist es Zufall?`, "Zusammenhang heißt nicht Ursache: Es kann eine gemeinsame Ursache oder Zufall geben.",
    [wl("Einordnung", "Jede Situation hat genau eine passende Erklärung.", undefined, left.map((l, i) => `${l} → ${CATS[answer[i]]}`))]);
  const common = picks[1];
  const thirds = [...new Set(EX_COMMON.map((x) => x.third!))];
  const wrongT = shuffle(rng, thirds.filter((t) => t !== common.third)).slice(0, 2);
  const opts: MOpt[] = [
    { text: common.third!, ok: true },
    ...wrongT.map((t): MOpt => ({ text: t, ok: false, msg: "Diese Größe beeinflusst nicht beide Größen der Situation.", why: "Die gemeinsame Ursache muss auf beide Größen wirken.", next: "Welche Größe verändert beide Werte gleichzeitig?" })),
    { text: "der Zufall", ok: false, msg: "Hier gibt es einen echten Grund für den Zusammenhang.", why: "Eine gemeinsame Ursache ist etwas Bestimmtes, kein Zufall.", next: "Welche Größe verändert beide Werte gleichzeitig?" },
  ];
  const s2 = step(`Bei „${common.t}“ gibt es eine gemeinsame Ursache. Welche Größe ist es?`, [choiceOpts(rng, opts)],
    `Bei „${common.t}“: Welche dritte Größe verändert beide Werte gleichzeitig?`, `Gemeinsame Ursache: ${common.third}`,
    [wl("Gemeinsame Ursache", `Beide Größen hängen von „${common.third}“ ab.`)]);
  s2.hintRetry = `Bei „${common.t}“ wirkt eine dritte Größe auf beide. Welche der angebotenen Größen ist es?`;
  return { steps: [s1, s2], context: "einordnen" };
}

/** unvereinbar-freie Paare: kein Ereignis ist Teilmenge des anderen, kein „Einzelwurf ⊂ Summe“ */
const isSum = (id: string): boolean => /^s/.test(id);
const isSingle = (id: string): boolean => /^w\d/.test(id) || /^m\d/.test(id);
function kausPair(rng: Rng, dep: boolean): EvPair {
  return evPair(rng, [DICE2, COINS2, COINS3], (p) => {
    const sub = (a: (o: number[]) => boolean, b: (o: number[]) => boolean) => p.sp.outs.every((o) => !a(o) || b(o));
    const ok1 = nonTrivial(p.pe) && nonTrivial(p.pf) && nonTrivial(p.pef) && !sub(p.e.f, p.f.f) && !sub(p.f.f, p.e.f);
    const mixed = (isSingle(p.e.id) && isSum(p.f.id)) || (isSingle(p.f.id) && isSum(p.e.id));
    return ok1 && !mixed && p.indep === !dep;
  });
}
function kausL2(rng: Rng): Draft {
  const dep = rng() < 0.5;
  const pr = kausPair(rng, dep);
  const [e, f] = pick(rng, SYMS);
  const sp = pr.sp;
  const thr = sp.dat;
  const prod = rMul(pr.pe, pr.pf);
  const intro: Content[] = [text(`${sp.intro} ${legendLine(e, pr.e.text)} ${legendLine(f, pr.f.text)}`)];
  const s1 = step(`Berechne $P(${e})$ und $P(${f})$ als Brüche.`, [...intro, text(`$P(${e})=$`, bf(pr.pe)), text(`$P(${f})=$`, bf(pr.pf))],
    `Welche Ergebnisse gehören zu ${e}, welche zu ${f}? Zähle beide getrennt.`, `P(${e}) = ${rText(pr.pe, "frac")}, P(${f}) = ${rText(pr.pf, "frac")}`,
    [wl(`Ereignis ${e}`, `${pcount(sp, pr.e.f)} von ${sp.n}.`, `P(${e})=\\frac{${pcount(sp, pr.e.f)}}{${sp.n}}=${rTex(pr.pe, "frac")}`), wl(`Ereignis ${f}`, `${pcount(sp, pr.f.f)} von ${sp.n}.`, `P(${f})=\\frac{${pcount(sp, pr.f.f)}}{${sp.n}}=${rTex(pr.pf, "frac")}`)]);
  const s2 = step(`Berechne $P(${e}\\cap ${f})$ als Bruch.`, [...intro, text(`$P(${e}\\cap ${f})=$`, bf(pr.pef, dep ? [[prod, "Das ist das Produkt der Einzelwahrscheinlichkeiten; hier zählen die gemeinsamen Ergebnisse."]] : []))],
    `Wie viele Ergebnisse gehören zu ${e} und ${f} zugleich?`, `P(${e}∩${f}) = ${rText(pr.pef, "frac")}`,
    [wl("Gemeinsame Ergebnisse", `${pcount(sp, pr.e.f, pr.f.f)} von ${sp.n}.`, `P(${e}\\cap ${f})=\\frac{${pcount(sp, pr.e.f, pr.f.f)}}{${sp.n}}=${rTex(pr.pef, "frac")}`)]);
  const w = (verdictDep: boolean, reason: string, ok: boolean, msg: string): MOpt => ({ text: `Stochastisch ${verdictDep ? "abhängig" : "unabhängig"}${reason}`, ok, msg, why: `P(${e} ∩ ${f}) = ${rText(pr.pef, "frac")}, P(${e}) · P(${f}) = ${rText(prod, "frac")}.`, next: "Die Rechnung entscheidet über stochastische Abhängigkeit, nicht die Frage nach der Ursache." });
  const opts: MOpt[] = dep
    ? [w(true, pick(rng, [", aber keines der beiden Ereignisse verursacht das andere.", ", aber ohne Ursache-Wirkung-Beziehung zwischen den Ereignissen."]), true, ""),
      w(true, `, also verursacht ${e} das Ereignis ${f}.`, false, "Stochastische Abhängigkeit sagt nichts über Ursache und Wirkung."),
      w(false, `, weil keines der beiden Ereignisse das andere verursacht.`, false, "Ob etwas Ursache ist, entscheidet nicht über stochastische Unabhängigkeit; die Rechnung zeigt: abhängig."),
      w(false, `, weil beide von denselben ${thr} abhängen.`, false, "Dass beide von denselben Würfen abhängen, entscheidet nicht; die Rechnung zeigt: abhängig.")]
    : [w(false, pick(rng, [`, obwohl beide Ereignisse von denselben ${thr} abhängen.`, `, obwohl beide aus denselben ${thr} entstehen.`]), true, ""),
      w(true, `, weil beide Ereignisse von denselben ${thr} abhängen.`, false, "Gemeinsame Würfe machen Ereignisse nicht automatisch abhängig; die Rechnung zeigt: unabhängig."),
      w(true, `, weil ${e} das Ereignis ${f} verursacht.`, false, "Ob etwas Ursache ist, sagt die Rechnung nicht; sie zeigt: unabhängig."),
      w(true, `, weil sich die Ereignisse nicht ausschließen.`, false, "Dass sich Ereignisse nicht ausschließen, macht sie nicht abhängig; die Rechnung zeigt: unabhängig.")];
  const s3 = step(`Was trifft auf $${e}$ und $${f}$ zu?`, [...intro, choiceOpts(rng, opts)],
    `Prüfe das Produktkriterium für ${e} und ${f}. Sagt ein Zusammenhang hier auch etwas über die Ursache?`, dep ? "abhängig, aber ohne Ursache-Wirkung" : "unabhängig trotz gemeinsamer Würfe",
    [wl("Vergleich", "Produktkriterium prüfen.", dep ? `P(${e}\\cap ${f})=${rTex(pr.pef, "frac")}\\neq ${rTex(prod, "frac")}=P(${e})\\cdot P(${f})` : `P(${e}\\cap ${f})=${rTex(pr.pef, "frac")}=P(${e})\\cdot P(${f})`)]);
  s3.hintRetry = `P(${e} ∩ ${f}) ist ${rText(pr.pef, "frac")}, P(${e}) · P(${f}) ist ${rText(prod, "frac")}. Vergleiche die Werte.`;
  return renameEF({ steps: [s1, s2, s3], context: `${sp.id} ${dep ? "abh" : "unabh"}` }, e, f);
}

interface Study { h: [string, string]; c: [string, string]; unit: string; scene: string; dirRight: (hi: boolean) => string; rights: string[]; wrongs: string[]; ask: string }
const STUDIES: Study[] = [
  { h: ["viele Bücher", "wenige Bücher"], c: ["lesen gut", "lesen schwach"], unit: "Kinder", scene: "Eine Schlagzeile lautet: „Kinder, die viele Bücher zu Hause haben, lesen besser.“ In einer Untersuchung wurden Kinder befragt und getestet.",
    dirRight: (hi) => (hi ? "Kinder mit vielen Büchern lesen in dieser Untersuchung häufiger gut als Kinder mit wenigen Büchern." : "Kinder mit vielen Büchern lesen in dieser Untersuchung seltener gut als Kinder mit wenigen Büchern."),
    rights: ["Bücherzahl und Leseleistung sind in dieser Untersuchung stochastisch abhängig."], wrongs: ["Wenn man Kindern Bücher schenkt, lesen sie besser.", "Gute Leser kaufen sich mehr Bücher.", "Viele Bücher verursachen eine gute Leseleistung."], ask: "Anteil „lesen gut“" },
  { h: ["zu Fuß", "mit dem Bus"], c: ["pünktlich", "verspätet"], unit: "Schüler", scene: "In einer Schule wurde erfasst, wie die Schüler zur Schule kommen und ob sie pünktlich sind.",
    dirRight: (hi) => (hi ? "Schüler, die zu Fuß kommen, sind in dieser Erhebung häufiger pünktlich als Schüler, die mit dem Bus kommen." : "Schüler, die zu Fuß kommen, sind in dieser Erhebung seltener pünktlich als Schüler, die mit dem Bus kommen."),
    rights: ["Fortbewegungsart und Pünktlichkeit sind in dieser Erhebung stochastisch abhängig."], wrongs: ["Wer zu Fuß geht, kommt dadurch pünktlicher.", "Wenn alle mit dem Bus führen, kämen alle zu spät.", "Pünktliche Schüler entscheiden sich fürs Gehen."], ask: "Anteil „pünktlich“" },
  { h: ["mit Treuekarte", "ohne Treuekarte"], c: ["kaufen viel", "kaufen wenig"], unit: "Kunden", scene: "Ein Supermarkt wertet aus, ob Kunden eine Treuekarte haben und ob sie viel kaufen.",
    dirRight: (hi) => (hi ? "Kunden mit Treuekarte kaufen in dieser Auswertung häufiger viel als Kunden ohne Karte." : "Kunden mit Treuekarte kaufen in dieser Auswertung seltener viel als Kunden ohne Karte."),
    rights: ["Treuekarte und Kaufmenge sind in dieser Auswertung stochastisch abhängig."], wrongs: ["Die Karte bringt Kunden dazu, mehr zu kaufen.", "Wer viel kauft, bekommt automatisch eine Karte.", "Wenn alle Kunden eine Karte bekämen, würde der Umsatz steigen."], ask: "Anteil „kaufen viel“" },
  { h: ["Instrument", "kein Instrument"], c: ["Note gut", "Note schwächer"], unit: "Schülerinnen", scene: "In einem Jahrgang wurde erfasst, ob die Schülerinnen ein Instrument spielen und wie ihre Mathematiknote ausfällt.",
    dirRight: (hi) => (hi ? "Schülerinnen mit Instrument haben in diesem Jahrgang häufiger eine gute Mathematiknote." : "Schülerinnen mit Instrument haben in diesem Jahrgang seltener eine gute Mathematiknote."),
    rights: ["Instrument und Mathematiknote sind in diesem Jahrgang stochastisch abhängig."], wrongs: ["Instrumentalunterricht verbessert die Mathematiknote.", "Gute Mathematiknoten führen zum Instrumentalunterricht.", "Wer Mathematik übt, lernt schneller ein Instrument."], ask: "Anteil „Note gut“" },
  { h: ["viele Eisdielen", "wenige Eisdielen"], c: ["viele Badeunfälle", "wenige Badeunfälle"], unit: "Orte", scene: "Für Badeorte wurde erfasst, wie viele Eisdielen es gibt und wie viele Badeunfälle im Sommer passieren.",
    dirRight: (hi) => (hi ? "In Orten mit vielen Eisdielen gibt es in dieser Erhebung häufiger viele Badeunfälle." : "In Orten mit vielen Eisdielen gibt es in dieser Erhebung seltener viele Badeunfälle."),
    rights: ["Zahl der Eisdielen und Zahl der Badeunfälle sind in dieser Erhebung stochastisch abhängig."], wrongs: ["Eis essen verursacht Badeunfälle.", "Badeunfälle machen Appetit auf Eis.", "Wenn man Eisdielen schließt, passieren weniger Badeunfälle."], ask: "Anteil „viele Badeunfälle“" },
  { h: ["Garten mit Vogelhaus", "Garten ohne Vogelhaus"], c: ["viele Singvögel", "wenige Singvögel"], unit: "Gärten", scene: "In einer Siedlung wurde erfasst, ob ein Garten ein Vogelhaus hat und wie viele Singvögel dort zu hören sind.",
    dirRight: (hi) => (hi ? "In Gärten mit Vogelhaus sind in dieser Erhebung häufiger viele Singvögel zu hören." : "In Gärten mit Vogelhaus sind in dieser Erhebung seltener viele Singvögel zu hören."),
    rights: ["Vogelhaus und Zahl der Singvögel sind in dieser Erhebung stochastisch abhängig."], wrongs: ["Ein Vogelhaus ist die einzige Ursache für viele Singvögel.", "Viele Singvögel bauen sich ein Vogelhaus.", "Jeder Garten mit Vogelhaus hat viele Singvögel."], ask: "Anteil „viele Singvögel“" },
];
function kausL3(rng: Rng): Draft {
  const st = pick(rng, STUDIES);
  const hi = rng() < 0.65;
  const base = indepTab(rng, [150, 120, 200, 180, 100], true);
  void base;
  const t: Tab = until(() => {
    const n1 = randInt(rng, 40, 100), n2 = randInt(rng, 40, 100);
    const p1 = randInt(rng, 25, 85), d = randInt(rng, 15, 30);
    const p2 = hi ? p1 - d : p1 + d;
    if (p2 < 10 || p2 > 95) return null;
    const a = Math.round((n1 * p1) / 100), c = Math.round((n2 * p2) / 100);
    return { a, b: n1 - a, c, d: n2 - c };
  }, (x) => x !== null && x.a !== x.b && !tabIndep(x) && Math.abs(x.a / (x.a + x.b) - x.c / (x.c + x.d)) > 0.12 && (x.a / (x.a + x.b) > x.c / (x.c + x.d)) === hi) as Tab;
  const hiReal = t.a / (t.a + t.b) > t.c / (t.c + t.d);
  const g1 = rat(t.a, t.a + t.b), g2 = rat(t.c, t.c + t.d);
  if (g1.d === 1 || g2.d === 1) return kausL3(rng);
  const ff = ffContent(tabFF(t), { rows: st.h, cols: st.c, cell: (_i, _j, v) => [qText(v)] });
  const intro: Content[] = [text(st.scene), ff];
  const s1 = step(`Berechne den ${st.ask} in beiden Gruppen als Bruch.`, [...intro, text(`${st.h[0]}: `, bf(g1)), text(`${st.h[1]}: `, bf(g2))],
    `In der Spalte „${st.c[0]}“ stehen in der Zeile „${st.h[0]}“ ${t.a} und in der Zeile „${st.h[1]}“ ${t.c}. Wie viele gehören jeweils zur ganzen Zeile?`, `${rText(g1, "frac")} und ${rText(g2, "frac")}`,
    [wl(st.h[0], `${t.a} von ${t.a + t.b}.`, `\\frac{${t.a}}{${t.a + t.b}}=${rTex(g1, "frac")}`), wl(st.h[1], `${t.c} von ${t.c + t.d}.`, `\\frac{${t.c}}{${t.c + t.d}}=${rTex(g2, "frac")}`)]);
  s1.hintRetry = `In ${st.h[0]} stehen ${t.a} von ${t.a + t.b}, in ${st.h[1]} ${t.c} von ${t.c + t.d}.`;
  const R = [{ text: st.dirRight(hiReal), message: "Das ist eine erlaubte Folgerung aus der Tafel." }, ...st.rights.map((x) => ({ text: x, message: "Das ist eine erlaubte Folgerung aus der Tafel." }))];
  const W = st.wrongs.map((x) => ({ text: x.replace(/\.$/, ", das zeigt die Tafel."), message: "Das ist keine erlaubte Folgerung: Die Tafel zeigt nur, wie die Merkmale zusammen auftreten, nicht, was Ursache ist.", why: "Eine stochastische Abhängigkeit in Daten sagt nichts über Ursache und Wirkung.", next: "Was zeigt die Tafel, und was nicht?" }));
  const choice = mcqMulti(rng, R, W, 4, 1, 2)!;
  const s2 = step("Welche Folgerungen sind erlaubt?", [...intro, choice],
    "Was zeigen die Anteile aus Schritt 1 über die Daten, und was nicht über Ursachen?", "Erlaubt sind Aussagen über die Daten; Aussagen über Ursache und Wirkung nicht.",
    [wl("Folgerung", "Aus Daten folgt eine stochastische Abhängigkeit, aber keine Ursache.")]);
  return { steps: [s1, s2], context: `studie ${st.h[0]}` };
}
export const kausalBlock = blk("unabh-kausal-stochastisch", (level, rng) => (level === 1 ? kausL1(rng) : level === 2 ? kausL2(rng) : kausL3(rng)));

// ===========================================================================
// unabh-beguenstigung

type Eff = "beg" | "beh" | "neutral";
const effWord: Record<Eff, string> = { beg: "begünstigt", beh: "behindert", neutral: "hat keinen Einfluss auf" };
const effOf = (cond: Rat, base: Rat): Eff => { const c = rCmp(cond, base); return c > 0 ? "beg" : c < 0 ? "beh" : "neutral"; };
const DEFN = "Ein Ereignis $E$ begünstigt $B$, wenn $P_{E}(B)>P(B)$ gilt, und es behindert $B$, wenn $P_{E}(B)<P(B)$ gilt.";

function begL1(rng: Rng): Draft {
  const eff = pick(rng, ["beg", "beg", "beh", "beh", "neutral"] as Eff[]);
  const t: Tab = until(() => {
    const b = indepTab(rng, [60, 100, 120, 200], false);
    const d = randInt(rng, 3, Math.max(4, Math.round(tabN(b) * 0.09)));
    return eff === "neutral" ? b : shiftTab(b, eff === "beg" ? d : -d);
  }, (x) => x.a >= 1 && x.b >= 1 && x.c >= 1 && x.d >= 1 && effOf(rat(x.a, x.a + x.b), rat(x.a + x.c, tabN(x))) === eff) as Tab;
  const n = tabN(t);
  const c = pick(rng, EVCTX);
  const pEB = rat(t.a, t.a + t.b), pB = rat(t.a + t.c, n), pBE = rat(t.a, t.a + t.c), pE = rat(t.a + t.b, n);
  const intro: Content[] = [text(`${c.pop(n)}: ${c.draw} $E$: ${evSentence(c, E1)} $B$: ${evSentence(c, F1)}`), text(DEFN), ffContent(tabFF(t), { rows: ["$E$", "$\\overline{E}$"], cols: ["$B$", "$\\overline{B}$"], cell: (_i, _j, v) => [qText(v)] })];
  const s1 = step("Berechne $P_{E}(B)$ und $P(B)$ als Brüche.", [...intro, text("$P_{E}(B)=$", bf(pEB, [[rat(t.a, n), "Teile durch die Zeilensumme von E, nicht durch die Gesamtzahl."]])), text("$P(B)=$", bf(pB, [[rat(t.a, n), "Das ist P(E ∩ B). Gefragt ist die ganze Spalte von B."]]))],
    `Für $P_E(B)$ zählt die Zeile E, für $P(B)$ alle ${n} Personen. Welche Summen brauchst du?`, `${rText(pEB, "frac")} und ${rText(pB, "frac")}`,
    [wl("Mit Wissen über E", `${t.a} von ${t.a + t.b}.`, `P_{E}(B)=\\frac{${t.a}}{${t.a + t.b}}=${rTex(pEB, "frac")}`), wl("Ohne Wissen", `${t.a + t.c} von ${n}.`, `P(B)=\\frac{${t.a + t.c}}{${n}}=${rTex(pB, "frac")}`)]);
  s1.hintRetry = `Für P_E(B) zählst du ${t.a} von ${t.a + t.b}, für P(B) ${t.a + t.c} von ${n}.`;
  const s2 = step("Berechne $P_{B}(E)$ und $P(E)$ als Brüche.", [...intro, text("$P_{B}(E)=$", bf(pBE, [[rat(t.a, n), "Teile durch die Spaltensumme von B, nicht durch die Gesamtzahl."]])), text("$P(E)=$", bf(pE, [[rat(t.a, n), "Das ist P(E ∩ B). Gefragt ist die ganze Zeile von E."]]))],
    `Für $P_B(E)$ ist B die Bedingung. Welche Spalte der Tafel brauchst du?`, `${rText(pBE, "frac")} und ${rText(pE, "frac")}`,
    [wl("Mit Wissen über B", `${t.a} von ${t.a + t.c}.`, `P_{B}(E)=\\frac{${t.a}}{${t.a + t.c}}=${rTex(pBE, "frac")}`), wl("Ohne Wissen", `${t.a + t.b} von ${n}.`, `P(E)=\\frac{${t.a + t.b}}{${n}}=${rTex(pE, "frac")}`)]);
  s2.hintRetry = `Für P_B(E) zählst du ${t.a} von ${t.a + t.c}, für P(E) ${t.a + t.b} von ${n}.`;
  const rel = (e2: Eff): string => `$B$ ${effWord[e2]}${e2 === "neutral" ? "" : ""} $E$.`;
  const why = `P_B(E) = ${rText(pBE, "frac")}, P(E) = ${rText(pE, "frac")}.`;
  const mk = (e2: Eff): MOpt => ({ text: rel(e2), ok: e2 === eff, msg: "Vergleiche P_B(E) mit P(E) genau.", why, next: "Begünstigung gilt in beide Richtungen: Wenn E das Ereignis B begünstigt, dann begünstigt auch B das Ereignis E." });
  const opts: MOpt[] = [mk("beg"), mk("beh"), mk("neutral"), { text: "Das lässt sich aus der Tafel nicht entscheiden.", ok: false, msg: "Die Tafel enthält alle nötigen Zahlen.", why, next: "Vergleiche P_B(E) mit P(E)." }];
  const s3 = step(`Wie wirkt $B$ auf $E$ (Wahrscheinlichkeit)?`, [...intro, choiceOpts(rng, opts)],
    `Vergleiche $P_B(E)$ mit $P(E)$ genau: Ist der Wert größer, kleiner oder gleich?`, `$B$ ${effWord[eff]} $E$ (wie $E$ auf $B$).`,
    [wl("Vergleich", "Die Wirkung ist in beide Richtungen dieselbe.", eff === "neutral" ? `P_{B}(E)=${rTex(pBE, "frac")}=P(E)` : `P_{B}(E)=${rTex(pBE, "frac")}${eff === "beg" ? ">" : "<"}${rTex(pE, "frac")}=P(E)`)]);
  s3.hintRetry = `P_B(E) ist ${rText(pBE, "frac")}. Wie groß war P(E) aus Schritt 2?`;
  return { steps: [s1, s2, s3], context: `tafel ${eff} ${c.id}` };
}

function begL2(rng: Rng): Draft {
  const beg = rng() < 0.55;
  const prm = until(() => {
    const n = pick(rng, [50, 60, 80, 100, 120, 200]);
    const nE = randInt(rng, Math.ceil(n * 0.2), Math.floor(n * 0.6)), nB = randInt(rng, Math.ceil(n * 0.2), Math.floor(n * 0.6));
    if ((nE * nB) % n !== 0) return null;
    const L = (nE * nB) / n;
    const lo = beg ? L + 1 : Math.max(1, nE + nB - n), hi = beg ? Math.min(nE, nB) : L - 1;
    if (hi - lo < 2 || hi - lo > 12 || L < 4) return null;
    return { n, nE, nB, L, lo, hi };
  }, (x) => x !== null) as { n: number; nE: number; nB: number; L: number; lo: number; hi: number };
  const { n, nE, nB, L, lo, hi } = prm;
  const eff: Eff = beg ? "beg" : "beh";
  const intro: Content[] = [text(`In einer Gruppe von ${n} Personen gehören ${nE} zum Ereignis $E$ und ${nB} zum Ereignis $B$. ${DEFN}`)];
  const accept = beg ? `x > ${L} and x <= ${hi}` : `x < ${L} and x >= ${lo}`;
  const ex = Math.round((lo + hi) / 2);
  const gap = nf(ex, { unit: "Personen", width: 5, accept, mistakes: [pm(nE + 1, `Die Gruppe E hat nur ${nE} Personen.`, "Mehr Personen als in E können nicht auch zu B gehören.", "Die Zahl darf höchstens so groß sein wie die Zahl der Personen in E."), pm(L, `Bei genau ${L} gibt es keine ${beg ? "Begünstigung" : "Behinderung"}: Der Anteil wäre gleich dem Gesamtanteil.`, "Bei dieser Zahl ist P_E(B) gleich P(B).", "Die Zahl muss das Verhältnis ändern.")] });
  gap.decimal = false;
  const s1 = step(`Wie viele der ${nE} Personen in $E$ müssen auch zu $B$ gehören, damit $E$ das Ereignis $B$ ${beg ? "begünstigt" : "behindert"}? Gib eine passende Zahl an.`, [...intro, text("Anzahl: ", gap)],
    `In der Gruppe gehören ${nB} von ${n} zu B. Wie groß ist dieser Anteil?`, `z. B. ${ex}`,
    [wl("Gesamtanteil", `${nB} von ${n} Personen gehören zu B.`, `P(B)=\\frac{${nB}}{${n}}=${rTex(rat(nB, n), "frac")}`), wl("Bedingung", `Der Anteil von B in E, x geteilt durch ${nE}, muss ${beg ? "größer" : "kleiner"} sein.`, `\\frac{x}{${nE}}${beg ? ">" : "<"}${rTex(rat(nB, n), "frac")}\\ \\Rightarrow\\ x${beg ? ">" : "<"}${L}`)]);
  s1.hintRetry = `Der Anteil in der ganzen Gruppe ist ${nB}/${n} = ${rText(rat(nB, n), "frac")}. Vergleiche den Anteil in E damit.`;
  const why = `Wenn E das Ereignis B ${beg ? "begünstigt" : "behindert"}, dann gilt dasselbe für B und E.`;
  const mk = (e2: Eff): MOpt => ({ text: `$B$ ${effWord[e2]} $E$.`, ok: e2 === eff, msg: "Die Wirkung ist in beide Richtungen dieselbe.", why, next: "Begünstigung und Behinderung gelten in beide Richtungen." });
  const s2 = step(`Wie wirkt dann $B$ auf $E$?`, [...intro, choiceOpts(rng, [mk("beg"), mk("beh"), mk("neutral"), { text: "Das hängt von der Zahl in E ∩ B ab.", ok: false, msg: "Die Richtung der Wirkung ist immer dieselbe.", why, next: "Die Bedingung P(E ∩ B) > P(E)·P(B) ist symmetrisch." }])],
    `E ${beg ? "begünstigt" : "behindert"} B. Was folgt daraus für die Wirkung von B auf E?`, `$B$ ${effWord[eff]} $E$.`,
    [wl("Begründung", "Die Ungleichung gilt in beide Richtungen.", `P(E\\cap B)${beg ? ">" : "<"}P(E)\\cdot P(B)`)]);
  s2.hintRetry = `E ${effWord[eff]} B heißt: P(E ∩ B) ist ${beg ? ">" : "<"} P(E) · P(B). Dieselbe Ungleichung gilt auch für B und E.`;
  return { steps: [s1, s2], context: `konstruieren ${eff}` };
}

function begL3(rng: Rng): Draft {
  const names: [string, string, string, string][] = [["x", "y", "u", "v"], ["a", "b", "c", "d"], ["p", "q", "r", "s"]];
  const [x, y, u, v] = pick(rng, names);
  const gt = rng() < 0.6;
  const op = gt ? ">" : "<";
  const startE = rng() < 0.5; // true: Start P_E(B) op P(B), Ziel P_B(E) op P(E)
  const sumXY = `${x}+${y}`, sumXU = `${x}+${u}`, sumUV = `${u}+${v}`, sumYV = `${y}+${v}`;
  const right = startE ? sumXY : sumXU;
  const meaning: Record<string, string> = { [sumXY]: "P(E)", [sumXU]: "P(B)", [sumUV]: "P(nicht E)", [sumYV]: "P(nicht B)" };
  const need = meaning[right];
  const set = shuffle(rng, [sumXY, sumXU, sumUV, sumYV]);
  const msgs: Record<number, string> = {};
  set.forEach((o, i) => { if (o !== right) msgs[i] = `Das ist ${meaning[o]}. Rechts muss ${need} stehen.`; });
  const slot = selSlot(set.map(plainOpt), set.indexOf(right), msgs);
  const lines = startE
    ? [`\\frac{${x}}{${x}+${y}}${op}${x}+${u}`, `${x}${op}(${x}+${y})\\cdot(${x}+${u})`, `\\frac{${x}}{${x}+${u}}${op}\\slot{0}`]
    : [`\\frac{${x}}{${x}+${u}}${op}${x}+${y}`, `${x}${op}(${x}+${u})\\cdot(${x}+${y})`, `\\frac{${x}}{${x}+${y}}${op}\\slot{0}`];
  const chain = `\\begin{aligned}&${lines[0]} \\\\ &\\Rightarrow\\ ${lines[1]} \\\\ &\\Rightarrow\\ ${lines[2]}\\end{aligned}`;
  const filled = chain.replace("\\slot{0}", right);
  const intro: Content[] = [text(`Für zwei Ereignisse $E$ und $B$ sei $${x}=P(E\\cap B)$, $${y}=P(E\\cap\\overline{B})$, $${u}=P(\\overline{E}\\cap B)$ und $${v}=P(\\overline{E}\\cap\\overline{B})$. Es gilt $${x}+${y}+${u}+${v}=1$, also $P(E)=${x}+${y}$ und $P(B)=${x}+${u}$.`)];
  const startTxt = startE ? `P_{E}(B)${op}P(B)` : `P_{B}(E)${op}P(E)`;
  const goalTxt = startE ? `P_{B}(E)${op}P(E)` : `P_{E}(B)${op}P(B)`;
  const s1 = step(`Es gilt $${startTxt}$. Ergänze die Umformung zu $${goalTxt}$.`, [...intro, { t: "math", tex: chain, slots: [slot], align: "left" } as MathContent],
    `Die mittlere Zeile lautet $${x}${op}(${x}+${y})\\cdot(${x}+${u})$. Welcher Faktor gehört zur bedingenden Wahrscheinlichkeit?`, `Rechts steht ${need}.`,
    [wl("Umformung", "Beide Seiten der mittleren Ungleichung durch dieselbe positive Summe teilen.", filled)]);
  s1.hintRetry = `Im Nenner der linken Seite steht ${startE ? `${x}+${u}` : `${x}+${y}`}. Damit wird links die bedingte Wahrscheinlichkeit ${startE ? "P_B(E)" : "P_E(B)"}.`;
  const wordsRight = startE ? (gt ? "$B$ begünstigt $E$." : "$B$ behindert $E$.") : (gt ? "$E$ begünstigt $B$." : "$E$ behindert $B$.");
  const wordsOpts: MOpt[] = [
    { text: wordsRight, ok: true },
    { text: startE ? "$B$ verursacht $E$." : "$E$ verursacht $B$.", ok: false, msg: "Begünstigung ist keine Ursache: Es geht nur um die Wahrscheinlichkeit.", why: "Aus Ungleichungen für Wahrscheinlichkeiten folgt keine Ursache.", next: `Was bedeutet ${goalTxt.replace(/[{}]/g, "").replace("\\","")}?` },
    { text: startE ? (gt ? "$B$ behindert $E$." : "$B$ begünstigt $E$.") : (gt ? "$E$ behindert $B$." : "$E$ begünstigt $B$."), ok: false, msg: "Achte auf das Ungleichheitszeichen.", why: `Das Ergebnis lautet $${goalTxt}$.`.replace(/\$/g, ""), next: "Größer heißt begünstigt, kleiner heißt behindert." },
    { text: "$E$ und $B$ sind stochastisch unabhängig.", ok: false, msg: "Bei Unabhängigkeit gäbe es Gleichheit, hier steht ein Ungleichheitszeichen.", why: "Das Ergebnis ist eine echte Ungleichung.", next: "Gleichheit hieße unabhängig." },
  ];
  const s2 = step(`Was bedeutet das Ergebnis $${goalTxt}$ in Worten?`, [choiceOpts(rng, wordsOpts)],
    `Das Ergebnis lautet $${goalTxt}$. Wird B dadurch begünstigt oder behindert?`, wordsRight.replace(/\$/g, ""),
    [wl("Deutung", "Wenn das Wissen über ein Ereignis die Wahrscheinlichkeit des anderen verändert, dann in beide Richtungen.", goalTxt)]);
  s2.hintRetry = `${startE ? "Links steht P_B(E), rechts P(E)." : "Links steht P_E(B), rechts P(B)."} Welcher Wert ist größer?`;
  return { steps: [s1, s2], context: `kette ${startE ? "E" : "B"} ${op}` };
}
export const beguenstigungBlock = blk("unabh-beguenstigung", (level, rng) => (level === 1 ? begL1(rng) : level === 2 ? begL2(rng) : begL3(rng)));
void [range, shuffled, probOf, rEq];
