// Jahrgang 12/13 · Kapitel 4.1 (eA): abschn-graph-begriffe, abschn-parameter-bestimmen. Siehe scratchpad q/DESIGN-KAP4.md.

import type { BlockDef, Content, EquationGap, Rng } from "../types";
import {
  pr, sg, P, aligned, at, blk, byLevel, choiceOf, cl, coin, coordOf, dval, differs, evalChain, N, pick, pm, randInt, retry, selGap, shuffle, slotMath, step, tx, tp, val, W, window2, polyFn, type Opt, type Poly,
} from "./util-k12-k4a";
import { build3, seamPair } from "./util-k12-k4a-abschn1";
import { seamKind, type Seam } from "./util-k12-k4a";

export const abschnBlocks2: BlockDef[] = [];
const tN = (v: number) => tx(v).replace(/\{,\}/g, ",").replace(/-/g, "−");

// ===========================================================================
// 3. abschn-graph-begriffe

interface Ctx { intro: string; sprung: string; knick: string; glatt: string; ruck: string }
const CTX: Ctx[] = [
  { intro: "Das Bild zeigt den Verlauf einer Straße von oben (Längen in 100 m).", sprung: "Die Fahrbahn hat an dieser Stelle einen Versatz.", knick: "Die Fahrzeuge müssen an dieser Stelle schlagartig die Richtung ändern.", glatt: "Die Fahrzeuge fahren an dieser Stelle ohne Störung durch.", ruck: "Das Lenkrad muss an dieser Stelle ruckartig weitergedreht werden." },
  { intro: "Das Bild zeigt den Verlauf einer Bahnstrecke von oben (Längen in 100 m).", sprung: "Im Gleis klafft an dieser Stelle eine Lücke.", knick: "Der Zug erhält an dieser Stelle einen seitlichen Stoß.", glatt: "Der Zug rollt an dieser Stelle ohne Stoß weiter.", ruck: "Die Fahrgäste spüren an dieser Stelle einen plötzlichen Wechsel der Seitenkraft." },
  { intro: "Das Bild zeigt das Profil einer Skipiste von der Seite (Längen in 10 m).", sprung: "Die Piste hat an dieser Stelle eine Stufe.", knick: "Die Fahrenden erleben an dieser Stelle einen plötzlichen Wechsel des Gefälles.", glatt: "Die Fahrenden gleiten an dieser Stelle ohne Störung weiter.", ruck: "Die Fahrenden spüren an dieser Stelle einen plötzlichen Wechsel der Andruckkraft." },
  { intro: "Das Bild zeigt das Profil einer Achterbahnschiene von der Seite (Längen in m).", sprung: "Die Schiene hat an dieser Stelle eine Stufe.", knick: "Der Wagen wird an dieser Stelle mit einem Schlag in eine andere Richtung gezwungen.", glatt: "Der Wagen fährt an dieser Stelle ohne Schlag weiter.", ruck: "Die Fahrgäste spüren an dieser Stelle einen plötzlichen Wechsel der Kräfte." },
  { intro: "Das Bild zeigt das Profil einer Skaterbahn von der Seite (Längen in m).", sprung: "Die Bahn hat an dieser Stelle eine Kante.", knick: "Die Rollen stoßen an dieser Stelle gegen einen Knick im Profil.", glatt: "Die Rollen laufen an dieser Stelle ohne Stoß weiter.", ruck: "Die Fahrenden spüren an dieser Stelle einen plötzlichen Wechsel der Andruckkraft." },
  { intro: "Das Bild zeigt den Querschnitt eines Dachprofils (Längen in m).", sprung: "Das Dach hat an dieser Stelle eine Stufe.", knick: "Das Dach hat an dieser Stelle eine Kante, an der Regenwasser die Richtung wechselt.", glatt: "Das Dach geht an dieser Stelle gleichmäßig ineinander über.", ruck: "Die Krümmung der Dachfläche wechselt an dieser Stelle schlagartig." },
];
const OPT_NAME: Record<"sprung" | "knick" | "glatt", string> = { sprung: "einen Sprung", knick: "einen Knick", glatt: "einen knickfreien Übergang" };

/** Graph aus Stücken: Linien, offene und gefüllte Randpunkte an Sprüngen */
/** names: Stücke beschriften (z. B. g, h) und die einzige Nahtstelle als x₀ – wenn die Aufgabe g, h und x₀ nennt */
function pieceCoord(ps: Poly[], seams: number[], kinds: Seam[], pad = 3, maxSpan = 18, names?: string[]): Content | null {
  const xLo = seams[0] - pad, xHi = seams[seams.length - 1] + pad;
  const doms: [number, number][] = ps.map((_, i) => [i === 0 ? xLo : seams[i - 1], i === ps.length - 1 ? xHi : seams[i]]);
  let yLo = Infinity, yHi = -Infinity;
  ps.forEach((p, i) => { for (let k = 0; k <= 60; k++) { const x = doms[i][0] + ((doms[i][1] - doms[i][0]) * k) / 60; const y = at(p, x); yLo = Math.min(yLo, y); yHi = Math.max(yHi, y); } });
  if (yHi - yLo > maxSpan || yHi - yLo < 1) return null;
  const w = window2(xLo, xHi, yLo, yHi, { keepZero: false });
  const dots: [number, number][] = [];
  const holes: [number, number][] = [];
  let smallJump = false;
  kinds.forEach((k, i) => {
    if (k !== "sprung") return;
    dots.push([seams[i], val(ps[i], seams[i])]);
    holes.push([seams[i], val(ps[i + 1], seams[i])]);
    if (Math.abs(val(ps[i + 1], seams[i]) - val(ps[i], seams[i])) < 0.07 * (w.yMax - w.yMin)) smallJump = true;
  });
  const c = coordOf(w, { graphs: ps.map((p, i) => ({ fn: polyFn(p.map((v) => cl(v, 6))), domain: doms[i], ...(names?.[i] ? { label: names[i] } : {}) })), vlines: seams.map((x) => ({ x, ...(names && seams.length === 1 ? { label: `x₀ = ${tN(x)}` } : {}) })), ...(dots.length ? { dots, holes } : {}) });
  if (smallJump) return null;
  for (const s of seams) { if (s <= w.xMin || s >= w.xMax) return null; }
  for (const d of [...dots, ...holes]) if (d[1] <= w.yMin || d[1] >= w.yMax) return null;
  return c as Content;
}

const kindsOf = (k: Seam): "sprung" | "knick" | "glatt" => (k === "ruck" ? "glatt" : k);

function begrL1(rng: Rng): ReturnType<BlockDef["generate"]> {
  const ctx = pick(rng, CTX);
  return retry(() => {
    const kind = pick(rng, ["sprung", "knick", "glatt"] as Seam[]);
    const { g, h, x0 } = seamPair(rng, kind, "quad", true, 1);
    const cd = pieceCoord([g, h], [x0], [kindsOf(kind)], 3, 18, ["g", "h"]);
    if (!cd) return null;
    const k = kindsOf(kind);
    const whyOf = (o: "sprung" | "knick" | "glatt"): string =>
      o === "sprung" ? "Die Stücke treffen sich an der Nahtstelle: Es gibt keine Lücke und keine Stufe."
        : o === "knick" ? (k === "glatt" ? "Die Stücke gehen an der Nahtstelle ohne Richtungswechsel ineinander über." : "Die Stücke treffen sich an der Nahtstelle nicht: Es liegt kein Knick vor.")
          : k === "knick" ? "An der Nahtstelle ändert sich die Richtung: Es gibt einen Knick." : "Die Stücke treffen sich an der Nahtstelle nicht: Es gibt einen Sprung.";
    const wrongs: Opt[] = (["sprung", "knick", "glatt"] as const).filter((o) => o !== k).map((o) => ({ text: OPT_NAME[o], message: o === "sprung" ? "Hier treffen sich die beiden Stücke; sie hängen zusammen." : o === "glatt" ? "Die Richtung ändert sich: Die Stücke gehen nicht glatt ineinander über." : "Es gibt keinen Richtungswechsel: Die Stücke gehen glatt ineinander über, oder sie treffen sich nicht.", why: whyOf(o), next: "Treffen sich die Stücke? Haben sie dort dieselbe Richtung?", short: "Bild genau ansehen." }));
    const s1 = { ...step("Was zeigt der Graph an der Nahtstelle (senkrechte Linie)?", [{ t: "text", parts: [ctx.intro] }, cd, choiceOf(rng, OPT_NAME[k], wrongs)],
      `Treffen sich das linke und das rechte Stück bei x = ${tN(x0)}? Haben sie dort dieselbe Richtung?`, `Bei x = ${tN(x0)}: ${OPT_NAME[k]}.`,
      [W("Bild lesen", k === "sprung" ? "Die Stücke treffen sich nicht (ausgefüllter und offener Punkt)." : k === "knick" ? "Die Stücke treffen sich, aber die Richtung ändert sich." : "Die Stücke treffen sich und gehen in dieselbe Richtung weiter.", "")]) };
    const left = ["Sprung", "Knick", "Krümmungsruck"];
    const rightTxt = ["$g(x_0)\\neq h(x_0)$", "$g'(x_0)\\neq h'(x_0)$", "$g''(x_0)\\neq h''(x_0)$"];
    const order = shuffle(rng, [0, 1, 2]);
    const answer = left.map((_, i) => order.indexOf(i));
    const mistakes = [
      { left: 1, right: order.indexOf(0), message: "Beim Knick treffen sich die Stücke; es ändert sich die Richtung, also die Steigung.", why: "Du hast die Bedingung für den Sprung gewählt.", next: "Welche Ableitung beschreibt die Richtung?", short: "Knick: Steigungen verschieden." },
      { left: 0, right: order.indexOf(1), message: "Beim Sprung stimmen schon die Funktionswerte nicht überein.", why: "Du hast die Bedingung für den Knick gewählt.", next: "Beim Sprung treffen sich die Stücke nicht.", short: "Sprung: Werte verschieden." },
    ];
    const s2 = { ...step("Ordne jedem Begriff die passende Bedingung zu.", [{ t: "match", left, right: order.map((i) => rightTxt[i]), answer, mistakes }],
      `Welche Ableitung von g und h gehört bei x = ${tN(x0)} zum Wert, welche zur Richtung, welche zur Krümmung?`, "Sprung ↔ Werte, Knick ↔ Steigungen, Krümmungsruck ↔ zweite Ableitungen.",
      [W("Ebenen", "Wert, Steigung, Krümmung.", aligned(["\\text{Sprung}&\\leftrightarrow g(x_0)\\neq h(x_0)", "\\text{Knick}&\\leftrightarrow g'(x_0)\\neq h'(x_0)", "\\text{Krümmungsruck}&\\leftrightarrow g''(x_0)\\neq h''(x_0)"]))]), hintRetry: `Beginne mit dem Sprung: Er betrifft die Funktionswerte g(x_0) und h(x_0). Ordne danach die Ableitungen zu.` };
    return { steps: [s1, s2], context: `gb1 ${k}` };
  });
}

function begrL2(rng: Rng): ReturnType<BlockDef["generate"]> {
  const ctx = pick(rng, CTX);
  return retry(() => {
    const kinds: Seam[] = [pick(rng, ["sprung", "knick", "glatt", "knick"] as Seam[]), pick(rng, ["sprung", "knick", "glatt", "knick"] as Seam[])];
    const { ps, seams, actual } = build3(rng, kinds, true);
    const ks = actual.map(kindsOf);
    if (new Set(ks).size < 2) return null;
    const cd = pieceCoord(ps, seams, ks);
    if (!cd) return null;
    const order = shuffle(rng, [0, 1, 2]);
    const names = ["Sprung", "Knick", "knickfreier Übergang"];
    const opts = order.map((i) => names[i]);
    const idx = (k: "sprung" | "knick" | "glatt") => order.indexOf(k === "sprung" ? 0 : k === "knick" ? 1 : 2);
    const msg = (k: "sprung" | "knick" | "glatt", i: number) => Object.fromEntries(opts.map((name, j) => [j,
      name === names[0] ? `Bei x = ${tN(seams[i])} treffen sich die Stücke: Es gibt keine Lücke und keine Stufe.`
        : name === names[1] ? (k === "glatt" ? `Bei x = ${tN(seams[i])} ändert sich die Richtung nicht: Es gibt keinen Knick.` : `Bei x = ${tN(seams[i])} treffen sich die Stücke nicht: Es liegt kein Knick vor.`)
          : (k === "knick" ? `Bei x = ${tN(seams[i])} ändert sich die Richtung: Es gibt einen Knick.` : `Bei x = ${tN(seams[i])} treffen sich die Stücke nicht: Es gibt einen Sprung.`)]));
    const s1 = { ...step("Bestimme für jede Nahtstelle, was der Graph zeigt.", [{ t: "text", parts: [ctx.intro] }, cd, { t: "text", parts: [`Bei x = ${tN(seams[0])}: `, selGap(opts, idx(ks[0]), msg(ks[0], 0)), `. Bei x = ${tN(seams[1])}: `, selGap(opts, idx(ks[1]), msg(ks[1], 1)), "."] }],
      `Treffen sich die Stücke bei x = ${tN(seams[0])} und bei x = ${tN(seams[1])}? Ändert sich dort die Richtung?`, ks.map((k, i) => `x = ${tN(seams[i])}: ${OPT_NAME[k]}`).join("; "),
      [W("Bild lesen", "Je Nahtstelle: Treffen sich die Stücke? Ändert sich die Richtung?", "")]), hintRetry: `Bei x = ${tN(seams[0])} ${ks[0] === "sprung" ? "treffen sich die Stücke nicht" : ks[0] === "knick" ? "treffen sie sich, aber die Richtung ändert sich" : "treffen sie sich und die Richtung bleibt gleich"}. Prüfe danach die zweite Nahtstelle.` };
    const folge = (k: "sprung" | "knick" | "glatt", i: number) => {
      const whyOf = (o: "sprung" | "knick" | "glatt"): string =>
        o === "sprung" ? "Die Stücke treffen sich an dieser Nahtstelle: Es gibt keine Lücke und keine Stufe."
          : o === "knick" ? (k === "glatt" ? "Die Stücke gehen ohne Richtungswechsel ineinander über: Es gibt keinen Knick." : "Die Stücke treffen sich nicht: Es liegt kein Knick vor.")
            : (k === "knick" ? "An dieser Nahtstelle ändert sich die Richtung: Es gibt einen Knick." : "Die Stücke treffen sich nicht: Es gibt einen Sprung.");
      const wrongs: Opt[] = (["sprung", "knick", "glatt"] as const).filter((o) => o !== k).map((o) => ({ text: ctx[o], message: o === "sprung" ? "Eine Lücke hieße: Die Stücke treffen sich nicht." : o === "glatt" ? "Hier ändert sich etwas: Es gibt keinen glatten Übergang." : "Die Folge passt zu einem anderen Befund an dieser Stelle.", why: whyOf(o), next: `Was zeigt der Graph bei x = ${tN(seams[i])}?`, short: "Folge zum Befund wählen." }));
      return choiceOf(rng, ctx[k], wrongs);
    };
    const s2 = { ...step("Wähle für jede Nahtstelle die passende Folge.", [{ t: "text", parts: [ctx.intro] }, cd, { t: "text", parts: [`Bei x = ${tN(seams[0])}:`] }, folge(ks[0], 0), { t: "text", parts: [`Bei x = ${tN(seams[1])}:`] }, folge(ks[1], 1)],
      `Welche Folge passt bei x = ${tN(seams[0])} zum Befund, welche bei x = ${tN(seams[1])}?`, ks.map((k, i) => `x = ${tN(seams[i])}: ${ctx[k]}`).join(" "),
      [W("Folgen", "Sprung: Lücke bzw. Stufe. Knick: Richtungswechsel. Glatt: kein Stoß.", "")]), hintRetry: `Bei x = ${tN(seams[0])} ${ks[0] === "sprung" ? "gibt es eine Lücke oder Stufe" : ks[0] === "knick" ? "wechselt die Richtung" : "bleibt die Richtung gleich"}. Wähle dazu die passende Folge, dann für die zweite Nahtstelle.` };
    return { steps: [s1, s2], context: `gb2 ${ks.join("/")}` };
  });
}

function begrL3(rng: Rng): ReturnType<BlockDef["generate"]> {
  const ctx = pick(rng, CTX);
  return retry(() => {
    const kind = pick(rng, ["ruck", "glatt", "glatt", "ruck", "ruck"] as Seam[]);
    const { g, h, x0 } = seamPair(rng, kind, "cubic", false, 2);
    const cd = pieceCoord([g, h], [x0], ["glatt"], 3, 30, ["g", "h"]);
    if (!cd) return null;
    const a = dval(g, x0, 2), b = dval(h, x0, 2);
    const s1 = { ...step("Berechne die zweiten Ableitungen an der Nahtstelle.", [{ t: "text", parts: [ctx.intro] }, cd,
      { t: "math", tex: aligned([`g(x)&=${P(g)} &&\\text{für } x\\le ${tx(x0)}`, `h(x)&=${P(h)} &&\\text{für } x>${tx(x0)}`]), align: "left" },
      slotMath(`g''\\left(${tx(x0)}\\right)=\\slot{0},\\qquad h''\\left(${tx(x0)}\\right)=\\slot{1}`, [N(a, [pm(dval(g, x0, 1), "Das ist die Steigung; gesucht ist die zweite Ableitung.", "Du hast nur einmal abgeleitet.", "Leite die Ableitung noch einmal ab.", 0, "Zweimal ableiten.")].filter((m) => differs(m.value, a))), N(b, [pm(dval(h, x0, 1), "Das ist die Steigung; gesucht ist die zweite Ableitung.", "Du hast nur einmal abgeleitet.", "Leite die Ableitung noch einmal ab.", 0, "Zweimal ableiten.")].filter((m) => differs(m.value, b)))])],
      `Leite g und h zweimal ab und setze x = ${tN(x0)} in beide zweiten Ableitungen ein.`, `g″ = ${tN(a)}; h″ = ${tN(b)}`,
      [W("Zweite Ableitungen", "Zweimal ableiten, dann einsetzen.", aligned([`g''(x)=${P(dval2(g))}\\Rightarrow ${evalChain(`g''\\left(${tx(x0)}\\right)`, dval2(g), x0)}`, `h''(x)=${P(dval2(h))}\\Rightarrow ${evalChain(`h''\\left(${tx(x0)}\\right)`, dval2(h), x0)}`]))]), hintRetry: `Zweite Ableitungen: g″(x) = ${P(dval2(g))} und h″(x) = ${P(dval2(h))}. Setze ${tN(x0)} in beide ein.` };
    const T = ["ohne Sprung und Knick, aber mit Krümmungsruck", "ruckfrei, also glatt in Wert, Steigung und Krümmung", "mit einem Knick"];
    const right = kind === "glatt" ? 1 : 0;
    const wrongs: Opt[] = [0, 1, 2].filter((i) => i !== right).map((i) => ({ text: T[i], message: i === 2 ? "Die Steigungen stimmen überein: Es gibt keinen Knick." : i === 1 ? "Die zweiten Ableitungen sind verschieden: Es gibt einen Krümmungsruck." : "Die zweiten Ableitungen sind gleich: Es gibt keinen Krümmungsruck.", why: i === 2 ? "Die Steigungen sind gleich: Es gibt keinen Knick." : i === 1 ? `Die zweiten Ableitungen sind verschieden (${tN(a)} ≠ ${tN(b)}): Es gibt einen Krümmungsruck.` : `Die zweiten Ableitungen sind gleich (${tN(a)} = ${tN(b)}): Es gibt keinen Krümmungsruck.`, next: "Vergleiche g″ und h″ an der Nahtstelle.", short: "Krümmungen vergleichen." }));
    const s2 = { ...step("Der Graph wirkt glatt. Wie ist der Übergang bei x = " + tN(x0) + "?", [cd, choiceOf(rng, T[right], wrongs)],
      `Sind auch die Krümmungen bei x = ${tN(x0)} gleich: g″ und h″?`, T[right] + ".",
      [W("Fazit", "Wert und Steigung stimmen überein; die Krümmungen entscheiden.", `g(x_0)=h(x_0),\\ g'(x_0)=h'(x_0),\\ g''(x_0)${kind === "glatt" ? "=" : "\\neq "}h''(x_0)`)]) , hintRetry: `Bei x = ${tN(x0)} stimmen Wert und Steigung überein. Vergleiche jetzt die Krümmungen ${tN(a)} und ${tN(b)}.` };
    const kk = kind === "glatt" ? "glatt" : "ruck";
    const wrongsF: Opt[] = (["sprung", "knick", kind === "glatt" ? "ruck" : "glatt"] as const).map((o) => ({ text: ctx[o], message: o === "sprung" ? "Eine Lücke oder Stufe gibt es nicht: Die Stücke treffen sich." : o === "knick" ? "Einen plötzlichen Richtungswechsel gibt es nicht: Die Steigungen sind gleich." : "Die berechneten Krümmungen stimmen dazu nicht.", why: o === "sprung" ? "Die Stücke treffen sich an der Nahtstelle: Es gibt keine Stufe und keine Lücke." : o === "knick" ? "Die Steigungen sind gleich: Es gibt keinen plötzlichen Richtungswechsel." : o === "ruck" ? "Die zweiten Ableitungen sind gleich: Es gibt keinen Krümmungsruck." : "Die Krümmung ändert sich an der Nahtstelle: Die Fahrt ist nicht störungsfrei.", next: "Was bedeutet der Befund aus Schritt 1 im Alltag?", short: "Folge zum Befund wählen." }));
    const s3 = { ...step("Welche Folge hat das im Alltag?", [{ t: "text", parts: [ctx.intro] }, choiceOf(rng, ctx[kk], wrongsF.slice(0, 2))],
      kind === "glatt" ? `Bei x = ${tN(x0)} sind beide Krümmungen ${tN(a)}. Was bedeutet das für die Fahrenden?` : `Bei x = ${tN(x0)} sind die Krümmungen ${tN(a)} und ${tN(b)} verschieden. Was spürt man dann?`, ctx[kk],
      [W("Deutung", "Ein Sprung der Krümmung bedeutet einen Sprung der Kraft.", "")]), hintRetry: `Die zweiten Ableitungen sind ${kind === "glatt" ? "gleich" : "verschieden"}. Suche die Folge, die zu diesem Befund im Alltag passt.` };
    return { steps: [s1, s2, s3], context: `gb3 ${kk}` };
  });
}
const dval2 = (p: Poly): Poly => { const d = [] as number[]; for (let i = 2; i < p.length; i++) d.push(p[i] * i * (i - 1)); return d.length ? d : [0]; };

abschnBlocks2.push(blk("abschn-graph-begriffe", byLevel((_l, r) => begrL1(r), (_l, r) => begrL2(r), (_l, r) => begrL3(r))));
void seamKind;

// ===========================================================================
// 4. abschn-parameter-bestimmen

type EqMist = NonNullable<EquationGap["mistakes"]>;
const eqGap = (answer: string, vars: string[], form: "model" | undefined, mistakes: EqMist = []): EquationGap => ({ gap: "equation", answer, vars, ...(form ? { form } : {}), ...(mistakes.length ? { mistakes } : {}) });
const coefIn = (c: number, v: string) => (c === 1 ? v : c === -1 ? `-${v}` : `${c}${v}`);
const linTex = (c: number, v: string, k: number) => `${c === 1 ? "" : c === -1 ? "-" : tx(c)}${v}${k === 0 ? "" : k > 0 ? `+${tx(k)}` : tx(k)}`;
const cf1 = (c: number): string => (c === 1 ? "" : c === -1 ? "-" : tx(c));
const letter = (rng: Rng) => pick(rng, ["a", "m", "c"]);

function apL1(rng: Rng): ReturnType<BlockDef["generate"]> {
  const pn = letter(rng);
  const s = pick(rng, [2, 3, -1, -2, 2]);
  const a = pick(rng, [1, 2, 3, -1, -2]);
  const b0 = pick(rng, [-3, -2, -1, 1, 2, 3]);
  const v = a * s + b0;
  const c = v - s * s;
  const left = `${linTex(s, "", 0).replace(/^$/, "")}`;
  void left;
  const nm = pick(rng, ["f", "g", "h"]);
  const pieceTex = aligned([`${nm}(x)&=${pn}x${b0 > 0 ? "+" : ""}${tx(b0)} &&\\text{für } x\\le ${tx(s)}`, `${nm}(x)&=x^{2}${c === 0 ? "" : c > 0 ? "+" + tx(c) : tx(c)} &&\\text{für } x>${tx(s)}`]);
  const ans = `${coefIn(s, pn)}${b0 > 0 ? "+" : ""}${b0}=${v}`;
  const wrongNo = `${coefIn(s, pn)}=${v}`;
  const g1 = eqGap(ans, [pn], "model", differs(b0, 0) ? [{ equation: wrongNo, message: `Der Summand ${tN(b0)} im linken Term gehört auch zur Gleichung.`, why: "Beim Einsetzen von x wurde nur der Anteil mit dem Parameter genommen.", next: "Setze x in den ganzen linken Term ein.", short: "Ganzer Term links." }] : []);
  const st1 = { ...step("Stelle die Bedingung für die Stetigkeit bei x = " + tN(s) + " als Gleichung auf.", [{ t: "math", tex: pieceTex, align: "left" }, { t: "text", parts: ["Gleichung: ", g1] }],
    `Setze x = ${tN(s)} in beide Stücke ein und setze gleich.`, `${ans.replace("=", " = ")}`,
    [W("Bedingung", "Linkes Stück bei der Nahtstelle gleich rechtes Stück bei der Nahtstelle.", `${nm}_{\\text{links}}(${tx(s)})=${nm}_{\\text{rechts}}(${tx(s)})\\Rightarrow ${linTex(s, pn, b0)}=${tp(s)}^{2}${c === 0 ? "" : c > 0 ? "+" + tx(c) : tx(c)}=${tx(v)}`)]), hintRetry: `Links steht bei x = ${tN(s)} der Ausdruck $${linTex(s, pn, b0)}$, rechts $${tp(s)}^{2}${c === 0 ? "" : c > 0 ? "+" + tx(c) : tx(c)}$. Verbinde beide mit einem Gleichheitszeichen.` };
  const st2 = { ...step(`Berechne ${pn}.`, [{ t: "math", tex: `${linTex(s, pn, b0)}=${tx(v)}` }, slotMath(`${pn}=\\slot{0}`, [N(a, [pm(v / s, `Du hast den Summanden ${tN(b0)} nicht abgezogen.`, "Zuerst muss der Summand ohne Parameter auf die andere Seite.", `Ziehe zuerst ${tN(b0)} auf beiden Seiten ab.`, 0, "Summand vergessen.")].filter((m) => differs(m.value, a)))])],
    `Bringe ${tN(b0)} auf die andere Seite und teile durch den Faktor vor ${pn}.`, `${pn} = ${tN(a)}`,
    [W("Auflösen", "Erst den Summanden, dann den Faktor beseitigen.", aligned([`${linTex(s, pn, b0)}&=${tx(v)}`, `${cf1(s)}${pn}&=${tx(v - b0)}`, `${pn}&=${tx(a)}`]))]), hintRetry: `Die Gleichung lautet ${linTex(s, pn, b0).replace(/-/g, "−")} = ${tN(v)}. Bringe ${tN(b0)} auf die andere Seite und teile dann durch ${s === -1 ? "−1" : tN(s)}.` };
  return { steps: [st1, st2], context: "ap1" };
}

function apL2(rng: Rng): ReturnType<BlockDef["generate"]> {
  const [pa, pb] = pick(rng, [["a", "b"], ["a", "b"], ["m", "b"], ["a", "c"]]);
  const s = pick(rng, [1, 2, 3, -1, -2]);
  const q = pick(rng, [1, 1, -1, 2]);
  const c0 = pick(rng, [0, 0, 1, -1, 2]);
  const a = 2 * q * s, b = c0 - q * s * s;
  const v = q * s * s + c0;
  const nm = pick(rng, ["f", "g", "h"]);
  const rightTex = `${q === 1 ? "" : q === -1 ? "-" : tx(q)}x^{2}${c0 === 0 ? "" : c0 > 0 ? "+" + tx(c0) : tx(c0)}`;
  const intro: Content = { t: "math", tex: aligned([`${nm}(x)&=${pa}x+${pb} &&\\text{für } x\\le ${tx(s)}`, `${nm}(x)&=${rightTex} &&\\text{für } x>${tx(s)}`]), align: "left" };
  const e1 = `${coefIn(s, pa)}+${pb}=${v}`;
  const e2 = `${pa}=${a}`;
  const st1 = { ...step("Stelle die Bedingung für die Stetigkeit bei x = " + tN(s) + " auf.", [intro, { t: "text", parts: ["Gleichung: ", eqGap(e1, [pa, pb], "model")] }],
    `Setze x = ${tN(s)} in beide Stücke ein und setze die Terme gleich.`, e1.replace("=", " = "),
    [W("Stetigkeit", "Beide Stücke haben bei der Nahtstelle denselben Wert.", `${linTexTwo(s, pa, pb)}=${pr(q, `${tp(s)}^{2}`)}${c0 === 0 ? "" : c0 > 0 ? "+" + tx(c0) : tx(c0)}=${tx(v)}`)]), hintRetry: `Links steht $${linTexTwo(s, pa, pb)}$, rechts der Wert $${tx(v)}$ bei x = ${tN(s)}. Setze beide Ausdrücke gleich.` };
  const st2 = { ...step("Stelle die Bedingung für gleiche Steigung bei x = " + tN(s) + " auf.", [intro, { t: "text", parts: ["Gleichung: ", eqGap(e2, [pa, pb], undefined, [{ equation: e1, message: "Das ist die Bedingung für den Funktionswert. Jetzt die Steigung.", why: "Für die Steigung müssen beide Stücke abgeleitet werden.", next: "Leite beide Stücke ab und setze die Nahtstelle ein.", short: "Erst ableiten." }])] }],
    `Leite beide Stücke ab und setze x = ${tN(s)} in die Ableitungen ein.`, e2.replace("=", " = "),
    [W("Knickfreiheit", "Beide Stücke ableiten und die Nahtstelle einsetzen.", `${pa}=${pr(2 * q, s)}=${tx(a)}`)]), hintRetry: `Die Ableitung links ist ${pa}, rechts $${pr(2 * q, "x")}$. Setze x = ${tN(s)} ein und setze gleich.` };
  const st3 = { ...step(`Berechne ${pa}.`, [slotMath(`${pa}=\\slot{0}`, [N(a)])], `Setze x = ${tN(s)} in beide Ableitungen ein: Wie groß ist ${pa}?`, `${pa} = ${tN(a)}`, [W("Ergebnis", "Aus der Steigungsbedingung.", `${pa}=${tx(a)}`)]), hintRetry: `Die rechte Ableitung ist $${pr(2 * q, "x")}$. Setze x = ${tN(s)} ein, dann steht dort der Wert von ${pa}.` };
  const st4 = { ...step(`Berechne ${pb}.`, [slotMath(`${pb}=\\slot{0}`, [N(b, [pm(v, `Das ist der Funktionswert der Nahtstelle, nicht ${pb}.`, "Der Wert der Nahtstelle muss noch um den Anteil mit dem ersten Parameter vermindert werden.", `Setze ${pa} in die Stetigkeitsbedingung ein.`, 0, "Erst a einsetzen.")].filter((m) => differs(m.value, b)))])],
    `Setze ${pa} in die Stetigkeitsbedingung bei x = ${tN(s)} ein und löse nach ${pb} auf.`, `${pb} = ${tN(b)}`,
    [W("Einsetzen", `${pa} in die Stetigkeitsbedingung einsetzen.`, aligned([`${pr(s, a)}+${pb}&=${tx(v)}`, `${pb}&=${tx(v)}-${tp(s * a)}=${tx(b)}`]))]), hintRetry: `Der Anteil $${pr(s, pa)}$ wird nach dem Einsetzen zu ${tx(s * a)}. Ziehe ihn von der rechten Seite ab.` };
  const st5 = step("Probe: Wie groß ist der Wert beider Stücke bei x = " + tN(s) + "?", [slotMath(`${nm}_{\\text{links}}\\left(${tx(s)}\\right)=${nm}_{\\text{rechts}}\\left(${tx(s)}\\right)=\\slot{0}`, [N(v)])],
    `Setze x = ${tN(s)} in beide Stücke ein: Kommt derselbe Wert heraus?`, `Wert: ${tN(v)}`,
    [W("Probe", "Beide Stücke müssen denselben Wert liefern.", `${nm}_{\\text{links}}\\left(${tx(s)}\\right)=${pr(a, s)}${sg(b)}=${tx(v)}`)]);
  return { steps: [st1, st2, st3, st4, st5], context: "ap2" };
}
const linTexTwo = (c: number, pa: string, pb: string) => `${c === 1 ? "" : c === -1 ? "-" : tx(c)}${pa}+${pb}`;

function apL3(rng: Rng): ReturnType<BlockDef["generate"]> {
  return coin(rng) ? apL3A(rng) : apL3B(rng);
}
function apL3A(rng: Rng): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const s1 = pick(rng, [1, 1, 2]);
    const a = pick(rng, [-1, -2, 1, 2]);
    const knickFree = rng() < 0.5;
    const s2 = s1 + randInt(rng, 1, 2);
    const m = knickFree ? 2 * a * (s1 - s2) : pick(rng, [1, 2, -1, 3, -2]);
    const n = -a * s1 * s1;
    const b = m - 2 * a * s1;
    if (!knickFree && !differs(2 * a * s2 + b, 0)) return null;
    const c = a * s2 * s2 + b * s2;
    if (Math.abs(b) > 12 || Math.abs(c) > 30) return null;
    const nm = pick(rng, ["f", "g", "h"]);
    const intro: Content = { t: "math", tex: aligned([`${nm}(x)&=${linTex(m, "x", n)} &&\\text{für } x\\le ${tx(s1)}`, `${nm}(x)&=ax^{2}+bx &&\\text{für } ${tx(s1)}<x<${tx(s2)}`, `${nm}(x)&=c &&\\text{für } x\\ge ${tx(s2)}`]), align: "left" };
    const e1 = `${s1 * s1 === 1 ? "" : tx(s1 * s1)}a+${s1 === 1 ? "" : tx(s1)}b=${tx(m * s1 + n)}`;
    const e2 = `${2 * s1}a+b=${tx(m)}`;
    const t1 = { ...step(`Stelle die Bedingung für die Stetigkeit bei x = ${tN(s1)} auf.`, [intro, { t: "text", parts: ["Gleichung: ", eqGap(e1, ["a", "b"], "model")] }], `Setze x = ${tN(s1)} in das linke und das mittlere Stück ein und setze gleich.`, e1.replace("=", " = "),
      [W("Stetigkeit", "Mittleres und linkes Stück bei x = " + tN(s1) + " gleichsetzen.", `${s1 * s1 === 1 ? "" : tx(s1 * s1)}a+${s1 === 1 ? "" : tx(s1)}b=${pr(m, s1)}${sg(n)}=${tx(m * s1 + n)}`)]), hintRetry: `Links steht ${linTex(m, "x", n)}, das mittlere Stück ist a·x²+b·x. Setze x = ${tN(s1)} in beide ein.` };
    const t2 = { ...step(`Stelle die Bedingung für gleiche Steigung bei x = ${tN(s1)} auf.`, [intro, { t: "text", parts: ["Gleichung: ", eqGap(e2, ["a", "b"], undefined, [{ equation: e1, message: "Das ist die Bedingung für den Funktionswert. Jetzt die Steigung.", why: "Für die Steigung müssen beide Stücke abgeleitet werden.", next: "Leite beide Stücke ab.", short: "Erst ableiten." }])] }], `Setze x = ${tN(s1)} in die Ableitung des mittleren Stücks und in die Steigung der Geraden ein.`, e2.replace("=", " = "),
      [W("Knickfreiheit", "Ableitungen gleichsetzen.", `${s1 === 1 ? "2" : tx(2 * s1)}a+b=${tx(m)}`)]), hintRetry: `Die Ableitung der Geraden ist ${tx(m)}, die des mittleren Stücks 2a·x+b. Setze x = ${tN(s1)} ein und setze gleich.` };
    const t3 = { ...step("Bestimme a und b.", [slotMath("a=\\slot{0},\\qquad b=\\slot{1}", [N(a, [pm(b, "Prüfe die Zuordnung: Das ist der andere Parameter.", "Die Werte sind vertauscht.", "Setze zuerst a in die Gleichung für die Steigung ein.", 0, "Vertauscht.")].filter((x) => differs(x.value, a))), N(b, [pm(a, "Prüfe die Zuordnung: Das ist der andere Parameter.", "Die Werte sind vertauscht.", "Setze a in die Gleichung für die Steigung ein.", 0, "Vertauscht.")].filter((x) => differs(x.value, b)))])],
      `Setze die Steigungs- und die Stetigkeitsgleichung an der ersten Nahtstelle gegenüber: Wie bekommst du $b$ aus der Steigungsgleichung weg?`, `a = ${tN(a)}; b = ${tN(b)}`,
      [W("Gleichungssystem", "Eine Gleichung nach b auflösen und in die andere einsetzen.", aligned([`b&=${tx(m)}-${tx(2 * s1)}a`, `${s1 * s1 === 1 ? "" : tx(s1 * s1)}a+${s1 === 1 ? "" : `${tp(s1)}\\cdot `}\\left(${tx(m)}-${tx(2 * s1)}a\\right)&=${tx(m * s1 + n)}`, `a&=${tx(a)},\\quad b=${tx(b)}`]))]), hintRetry: `Die Steigungsgleichung lautet ${s1 === 1 ? "2" : tx(2 * s1)}a+b=${tx(m)}. Löse sie nach b auf.` };
    const t4 = { ...step(`Bestimme c aus der Stetigkeit bei x = ${tN(s2)}.`, [slotMath("c=\\slot{0}", [N(c)])], `Setze x = ${tN(s2)} in das mittlere Stück ein; rechts ist der Wert konstant.`, `c = ${tN(c)}`,
      [W("Stetigkeit bei " + tN(s2), "Der Wert des mittleren Stücks bei der zweiten Nahtstelle ist c.", `c=${pr(a, `${tp(s2)}^{2}`)}${b < 0 ? "" : "+"}${pr(b, s2)}=${tx(c)}`)]), hintRetry: `Das mittlere Stück ist a·x²+b·x; setze x = ${tN(s2)} ein. Rechts ist der Wert konstant.` };
    const slopeL = 2 * a * s2 + b;
    const O = ["ja", "nein"];
    const order = shuffle(rng, [0, 1]);
    const opts = order.map((i) => O[i]);
    const ans = knickFree ? 0 : 1;
    const t5 = { ...step(`Ist f bei x = ${tN(s2)} auch knickfrei?`, [intro, { t: "choice", options: opts, answer: [order.indexOf(ans)] }], `Wie groß ist die Steigung des mittleren Stücks bei x = ${tN(s2)}? Rechts ist sie 0.`, knickFree ? "ja" : "nein",
      [W("Steigung links", "Die Steigung des mittleren Stücks bei der Nahtstelle; rechts ist sie 0.", `${nm}'(x)=2ax+b\\Rightarrow ${pr(2, a, s2)}${sg(b)}=${tx(slopeL)}${slopeL === 0 ? "=0" : "\\neq 0"}`)]), hintRetry: `Die Steigung des mittleren Stücks bei x = ${tN(s2)} ist 2a·x+b. Setze dort ein und vergleiche mit 0.` };
    return { steps: [t1, t2, t3, t4, t5], context: "ap3A" };
  });
}
function apL3B(rng: Rng): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const s = pick(rng, [2, 3, -2]);
    const a = pick(rng, [1, 2, 3, -1, -2]);
    const free = rng() < 0.5;
    const m = free ? 2 * a * s : pick(rng, [1, 2, 3, 4, -1, -2, 5]);
    if (!free && m === 2 * a * s) return null;
    const v = a * s * s;
    const d = v - m * s;
    if (Math.abs(d) > 20 || Math.abs(m) > 14) return null;
    const nm = pick(rng, ["f", "g", "h"]);
    const intro: Content = { t: "math", tex: aligned([`${nm}(x)&=ax^{2} &&\\text{für } x\\le ${tx(s)}`, `${nm}(x)&=${linTex(m, "x", d)} &&\\text{für } x>${tx(s)}`]), align: "left" };
    const e1 = `${s * s === 1 ? "" : tx(s * s)}a=${tx(v)}`.replace(`${tx(v)}`, tx(m * s + d));
    const e2 = `${2 * s}a=${tx(m)}`;
    const t1 = { ...step(`Stelle die Bedingung für die Stetigkeit bei x = ${tN(s)} auf.`, [intro, { t: "text", parts: ["Gleichung: ", eqGap(e1, ["a"], "model")] }], `Setze x = ${tN(s)} in beide Stücke ein und setze die Terme gleich.`, e1.replace("=", " = "),
      [W("Stetigkeit", "Beide Stücke bei der Nahtstelle gleichsetzen.", `${s * s === 1 ? "" : tx(s * s)}a=${pr(m, s)}${sg(d)}=${tx(m * s + d)}`)]), hintRetry: `Links steht a·x², rechts ${linTex(m, "x", d)}. Setze x = ${tN(s)} in beide ein.` };
    const t2 = { ...step(`Stelle die Bedingung für gleiche Steigung bei x = ${tN(s)} auf.`, [intro, { t: "text", parts: ["Gleichung: ", eqGap(e2, ["a"], "model", [{ equation: e1, message: "Das ist die Bedingung für den Funktionswert. Jetzt die Steigung.", why: "Für die Steigung müssen beide Stücke abgeleitet werden.", next: "Leite beide Stücke ab.", short: "Erst ableiten." }])] }], `Leite beide Stücke ab und setze x = ${tN(s)} ein.`, e2.replace("=", " = "),
      [W("Knickfreiheit", "Ableitungen gleichsetzen.", `${tx(2 * s)}a=${tx(m)}`)]), hintRetry: `Links ist die Ableitung 2a·x, rechts ${tx(m)}. Setze x = ${tN(s)} ein und setze gleich.` };
    const t3 = { ...step("Bestimme a aus der Stetigkeit.", [slotMath("a=\\slot{0}", [N(a, [pm(m * s + d, "Das ist der Wert der Nahtstelle, nicht a.", "Es fehlt noch die Division durch die quadrierte Stelle.", `Teile durch ${tx(s * s)}.`, 0, "Noch teilen.")].filter((x) => differs(x.value, a)))])], `Teile die Stetigkeitsgleichung durch den Faktor vor a; die Nahtstelle ist x = ${tN(s)}.`, `a = ${tN(a)}`,
      [W("Auflösen", "Durch den Faktor vor a teilen.", `a=\\frac{${tx(m * s + d)}}{${tx(s * s)}}=${tx(a)}`)]), hintRetry: `Die Stetigkeitsgleichung ist ${s * s === 1 ? "" : tx(s * s)}a = ${tx(m * s + d)}. Teile beide Seiten durch ${tx(s * s)}.` };
    const O = ["ja", "nein"];
    const order = shuffle(rng, [0, 1]);
    const opts = order.map((i) => O[i]);
    const ans = free ? 0 : 1;
    const t4 = { ...step("Ist f für dieses a auch knickfrei?", [intro, { t: "choice", options: opts, answer: [order.indexOf(ans)] }], `Vergleiche die Steigung des quadratischen Stücks bei x = ${tN(s)} mit ${tx(m)}.`, free ? "ja" : "nein",
      [W("Steigungen", "Steigung links: 2ax; rechts: der Faktor vor x.", `${nm}'_{\\text{links}}(${tx(s)})=${pr(2, a, s)}=${tx(2 * a * s)}${free ? "=" : "\\neq"}${tx(m)}=${nm}'_{\\text{rechts}}(${tx(s)})`)]), hintRetry: `Links ist die Steigung 2a·x bei x = ${tN(s)}, also $${pr(2, a, s)}$; rechts $${tx(m)}$. Vergleiche die beiden Zahlen.` };
    return { steps: [t1, t2, t3, t4], context: "ap3B" };
  });
}
abschnBlocks2.push(blk("abschn-parameter-bestimmen", byLevel((_l, r) => apL1(r), (_l, r) => apL2(r), (_l, r) => apL3(r))));
