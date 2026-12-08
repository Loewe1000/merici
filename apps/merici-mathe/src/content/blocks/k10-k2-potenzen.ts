// Klasse 10 · Kapitel 2 Potenzen (2.1–2.6 und Streifzug Wurzelgleichungen)
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-10.md.
//
// Formate: Formel-Baustein mit Exponenten-, Basis- und Wurzelfeldern (\slot), Formel-Gruppen für Brüche, n-te Wurzeln
// (a·ⁿ√b) und Zehnerpotenzen (Normform), Termlücken mit Taste xⁿ (auch negative und mehrstellige Exponenten),
// Lösungsmengen-Feld. Alle Zahlenfelder eines Schritts haben dieselben Tasten und dieselbe Breite (unifyStep).
// n-te Wurzeln nur aus nichtnegativen Zahlen (Definition im Katalog); Quadratwurzeln allein gehören zu Klasse 9.
// Ersatzform: wurzelgleichung-zahlenraetsel wählt die Modellgleichung aus (Gleichungsfeld kann keine Wurzeln).

import { evalStepFull, evalTermStep } from "./util-evalsteps";
import { m, chainTex } from "@schule/luecken/src/content/math";
import type { BlockDef, Content, Inline, Level, MathContent, NumberGap, Rng, SketchItem, Task, WorkedLine } from "../types";
import { sortContent } from "./util-k1a";
import { keyLike } from "@schule/luecken/src/content/helpers";
import {
  clean, coin, fmt, fracGaps, ftxt, grp, iroot, isInt, mk, type Mk, multi, NAMES10, ng, pick, qpow, qtxt, randInt, red, REL, relIndex,
  sample, texNum, sciGaps, sciParts, sciText, sel, shuffle, single, solset, st, supText, texPowers, tg, tpow, tq, troot, tsciRaw, two, tx,
  type Card,
} from "./util-k10-k2";

type Draft = Omit<Task, "blockId" | "level" | "key">;
const ALL: Level[] = [1, 2, 3];

/** Ergebnis im Text: ganze Zahl als ein Zahlfeld, sonst Bruch aus Zähler und Nenner (kein Feld für ein Ganzes davor: Kinder lasen
 *  „4 4/1“ als „entweder ganze Zahl oder Bruch“, die App als gemischte Zahl 8; Rückmeldung 10c, 24.11.2026); Minus-Taste */
function fracIn(p: number, q: number, mist: { whole?: Mk[]; num?: Mk[]; den?: Mk[] } = {}): Inline {
  const [a, b] = red(p, q);
  if (b === 1) return ng(a, { signed: true, mistakes: mist.whole });
  return { frac: { num: ng(a, { signed: true, mistakes: mist.num }), den: ng(b, { signed: true, mistakes: mist.den }), reduce: "remark" } };
}
/** Fehlerhinweis für einen falschen Bruchwert an passender Stelle (Ganzes bzw. Zähler bzw. Nenner) */
function fracMistake(right: [number, number], wrong: [number, number], message: string): { whole?: Mk[]; num?: Mk[]; den?: Mk[] } {
  const [a, b] = red(right[0], right[1]), [c, d] = red(wrong[0], wrong[1]);
  if (a === c && b === d) return {};
  if (d === 1) return b === 1 ? { whole: [mk(c, message)] } : {};
  if (b === 1) return {};
  if (d === b) return { num: [mk(c, message)] };
  if (c === a) return { den: [mk(d, message)] };
  return { num: [mk(c, message)] };
}

/** Zahl als Text für Erklärungen (−, Komma) */
const nt = ftxt;
/** Potenz als Text: 2⁵, (−3)⁴ */
const pt = (b: number, e: number) => (b < 0 ? `(${nt(b)})` : nt(b)) + supText(e);
/** n-te Wurzel als TeX (ohne $): rtx(3, 27) → \\sqrt[3]{27} */
const rtx = (n: number, rad: string | number) => (n === 2 ? `\\sqrt{${rad}}` : `\\sqrt[${n}]{${rad}}`);
/** Zahl als TeX (Minuszeichen, Dezimalkomma, Zifferngruppen) */
const nx = (v: number) => nt(v).replace(/−/g, "-").replace(/,/g, "{,}").replace(/[\u00a0\u202f ]/g, "\\,");
/** Formel-Zeile ohne Lücken */
const mt = (tex: string): Content => ({ t: "math", tex });
/** Arbeitszeile */
const wl = (text: string, math?: string): WorkedLine => (math ? { text, math } : { text });

// ===========================================================================
// 2.1 Potenzen

// pot-produkt-potenz ------------------------------------------------------------

function genProduktPotenz(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const b = randInt(rng, 2, 12), n = randInt(rng, 3, 7);
    let c = randInt(rng, 2, 12), k = randInt(rng, 4, 9);
    if (c === b) c = b === 12 ? 11 : b + 1;
    if (k === n) k = n + 1;
    // Basis ≠ Exponent, sonst prüft die Aufgabe die Unterscheidung nicht
    if (b === n || c === k) return genProduktPotenz(1, rng);
    const base = ng(b, { mistakes: [mk(n, "Die Basis ist der Faktor, der sich wiederholt – nicht die Anzahl.")] });
    const exp = ng(n, { mistakes: [mk(b, "Der Exponent zählt, wie oft der Faktor vorkommt."), mk(b * n, `Hochzahl = Anzahl der Faktoren, nicht ${b} · ${n}.`)] });
    const cnt = ng(k, { mistakes: [mk(c, `Die ${c} ist die Basis. Gefragt ist, wie oft sie als Faktor vorkommt.`), mk(c * k, `${pt(c, k)} bedeutet nicht ${c} · ${k}.`)] });
    const prod = Array(n).fill(texNum(b)).join(" \\cdot ");
    return {
      steps: [st("Schreibe als Potenz und gib die Anzahl der Faktoren an.", [
        m`${prod} = {${base}}^{${exp}}`,
        tx(`$${c}^{${k}}$ ist ein Produkt aus `, cnt, " gleichen Faktoren."),
      ], `In ${Array(n).fill(b).join(" · ")} steht derselbe Faktor mehrfach. Markiere ihn und zähle die Markierungen.`,
      `${Array(n).fill(b).join(" · ")} = ${pt(b, n)} (${n} Faktoren ${b}); ${pt(c, k)} = ${Array(Math.min(k, 4)).fill(c).join(" · ")} · … mit ${k} Faktoren.`,
      [wl(`Der Faktor ${b} kommt ${n}-mal vor: Basis ${b}, Exponent ${n}.`), wl(`Bei $${c}^{${k}}$ sagt der Exponent ${k}, wie viele Faktoren ${c} es sind.`)])],
    };
  }
  if (level === 2) {
    // negative Basis und Bruch-Basis
    const b = -randInt(rng, 2, 9), n = randInt(rng, 3, 6);
    const [p, q] = pick(rng, [[2, 3], [3, 4], [1, 2], [3, 5], [2, 5], [4, 5], [5, 6], [1, 3], [3, 7], [5, 8]] as [number, number][]);
    const k = randInt(rng, 2, 5);
    const bg = ng(b, { signed: true, mistakes: [mk(-b, "Der Faktor ist negativ – das Minus gehört zur Basis in die Klammer.")] });
    const eg = ng(n, { mistakes: [mk(b, "Der Exponent zählt die Faktoren.")] });
    const f = fracGaps(p, q);
    const kg = ng(k);
    const prod1 = Array(n).fill(`(${texNum(b)})`).join(" \\cdot ");
    const prod2 = Array(k).fill(`\\frac{${p}}{${q}}`).join(" \\cdot ");
    return {
      steps: [st("Schreibe jedes Produkt als eine Potenz.", [
        m`${prod1} = \left(${bg}\right)^{${eg}}`,
        grp(m`${prod2} = \left(\frac{${f.num}}{${f.den}}\right)^{${kg}}`, { kind: "frac", num: f.num, den: f.den, value: f.value, reduce: "remark" }),
      ], `Der Faktor ${Math.abs(b)} gehört samt Minus als Ganzes in die Basis. Beim Bruch bleibt der ganze Bruch zusammen.`,
      `(${nt(b)}) · … = (${nt(b)})${supText(n)} mit ${n} Faktoren; ${p}/${q} · … = (${p}/${q})${supText(k)}.`,
      [wl(`${n}-mal der Faktor ${nt(b)}: Basis ${nt(b)} (in Klammern), Exponent ${n}.`), wl(`${k}-mal der Faktor ${p}/${q}: der ganze Bruch ist die Basis.`)])],
    };
  }
  // Stufe 3: gemischte Produkte mit Variablen (und Zahlen)
  const [v1, v2] = pick(rng, [["x", "y"], ["a", "b"], ["r", "s"], ["u", "v"], ["p", "q"]]);
  const e1 = randInt(rng, 2, 5), e2 = randInt(rng, 2, 4);
  if (e1 + e2 < 5) return genProduktPotenz(3, rng);
  const withNum = coin(rng, 0.6);
  const nums = withNum ? sample(rng, [2, 3, 4, 5], 2) : [];
  const factors = shuffle(rng, [...Array(e1).fill(v1), ...Array(e2).fill(v2), ...nums.map(String)]);
  const prodTex = factors.join(" \\cdot ");
  const g1 = ng(e1, { mistakes: [mk(e1 + e2, `Zähle nur die Faktoren ${v1}.`)] });
  const g2 = ng(e2, { mistakes: [mk(e1 + e2, `Zähle nur die Faktoren ${v2}.`)] });
  const coef = nums.reduce((a, b) => a * b, 1);
  const cg = ng(coef, { mistakes: nums.length ? [mk(nums[0] + nums[1], "Die Zahlen werden multipliziert, nicht addiert.")] : [] });
  const content = withNum ? m`${prodTex} = ${cg}\,${v1}^{${g1}}\,${v2}^{${g2}}` : m`${prodTex} = ${v1}^{${g1}}\,${v2}^{${g2}}`;
  return {
    steps: [st("Ordne die Faktoren und schreibe mit Potenzen.", [content],
      nums.length ? `Sortiere die Faktoren: erst die Zahlen ${nums.join(" und ")}, dann ${v1} und ${v2} nebeneinander.` : `Sortiere die Faktoren in zwei Gruppen: alle ${v1} zusammen, alle ${v2} zusammen.`,
      `${withNum ? `${nums.join(" · ")} = ${coef}; ` : ""}${v1} kommt ${e1}-mal vor, ${v2} ${e2}-mal: ${withNum ? coef : ""}${v1}${supText(e1)}${v2}${supText(e2)}.`,
      [wl("Faktoren sortieren: erst die Zahlen, dann gleiche Variablen nebeneinander."), wl(`${v1} steht ${e1}-mal da, ${v2} ${e2}-mal.`)])],
  };
}

// pot-berechnen -------------------------------------------------------------------

const L1_POWERS: [number, number][] = [
  ...[2, 3, 4, 5, 6].map((e) => [2, e] as [number, number]), ...[2, 3, 4].map((e) => [3, e] as [number, number]),
  [4, 2], [5, 2],
  ...[2, 3, 4, 5, 6].map((e) => [10, e] as [number, number]), [6, 2], [7, 2], [8, 2], [9, 2], [11, 2], [12, 2], [15, 2],
];

function powMistakes(b: number, e: number): ReturnType<typeof mk>[] {
  return [
    mk(b * e, `${pt(b, e)} heißt ${e}-mal den Faktor ${nt(b)}, nicht ${nt(b)} · ${e}.`, `Du hast Basis und Exponent multipliziert. Der Exponent sagt, wie oft die Basis als Faktor vorkommt.`, "pot.mal-exponent"),
    mk(e ** b, "Basis und Exponent sind vertauscht.", undefined, "pot.vertauscht"),
    mk(b + e, "Potenzieren heißt wiederholt multiplizieren, nicht addieren."),
  ];
}

function genBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    let pair = two(rng, L1_POWERS);
    while (pair[0][0] ** pair[0][1] === pair[1][0] ** pair[1][1]) pair = two(rng, L1_POWERS);
    const [[b1, e1], [b2, e2]] = pair;
    const a = randInt(rng, 2, 99);
    const zeroOne = pick(rng, [0, 1]);
    const g1 = ng(b1 ** e1, { mistakes: powMistakes(b1, e1) });
    const g2 = ng(b2 ** e2, { mistakes: powMistakes(b2, e2) });
    const g3 = ng(zeroOne === 0 ? 1 : a, { mistakes: zeroOne === 0 ? [mk(0, `Jede Zahl (außer 0) hoch 0 ergibt 1.`, `${a}⁰ ist kein Produkt ohne Faktoren „gleich 0“: Aus ${a}² : ${a}² = 1 folgt ${a}⁰ = 1.`, "pot.hoch-null"), mk(a, "Hoch 0 ist nicht die Zahl selbst.")] : [mk(1, "Hoch 1 ist die Zahl selbst."), mk(0, "Hoch 1 heißt: ein Faktor – die Zahl selbst.")] });
    const items = shuffle(rng, [
      { node: m`${b1}^{${e1}} = ${g1}`, text: `${pt(b1, e1)} = ${fmt(b1 ** e1)}`, work: `${pt(b1, e1)} = ${Array(e1).fill(b1).join(" · ")} = ${fmt(b1 ** e1)}` },
      { node: m`${b2}^{${e2}} = ${g2}`, text: `${pt(b2, e2)} = ${fmt(b2 ** e2)}`, work: `${pt(b2, e2)} = ${Array(e2).fill(b2).join(" · ")} = ${fmt(b2 ** e2)}` },
      { node: m`${a}^{${zeroOne}} = ${g3}`, text: `${a}${supText(zeroOne)} = ${zeroOne === 0 ? 1 : a}`, work: zeroOne === 0 ? "Jede Zahl außer 0 hoch 0 ist 1." : "Hoch 1: die Zahl selbst." },
    ]);
    const big = b1 ** e1 > b2 ** e2 ? 0 : 1;
    return {
      steps: [st("Berechne.", [
        tx("Entscheide zuerst: Welche Potenz ist größer? ", sel([`$${b1}^{${e1}}$`, `$${b2}^{${e2}}$`], big, [{ option: 1 - big, message: "Eine größere Basis allein entscheidet nicht – vergleiche die Werte beider Potenzen." }]), "."),
        ...items.map((it) => it.node),
      ], `Schreibe $${b1}^{${e1}}$ als Produkt aus gleichen Faktoren. Wie oft steht ${b1} darin?`,
      items.map((it) => it.text).join("; ") + ".",
      items.map((it) => wl(it.work)),
      `Die Rechnung beginnt so: ${Array(e1).fill(b1).join(" · ")}. Multipliziere von links nach rechts.`)],
    };
  }
  if (level === 2) {
    const b = -randInt(rng, 2, 5);
    const maxE = b === -2 ? 9 : b === -3 ? 6 : 4;
    const e = randInt(rng, 2, maxE);
    const val = b ** e;
    const g = ng(val, { signed: true, mistakes: [mk(-val, e % 2 ? "Ungerade viele negative Faktoren – das Ergebnis ist negativ." : "Gerade viele negative Faktoren – das Ergebnis ist positiv.", undefined, "pot.vorzeichen"), mk(b * e, `(${nt(b)})${supText(e)} ist nicht ${nt(b)} · ${e}.`)] });
    const [p, q] = pick(rng, [[1, 2], [1, 3], [2, 3], [3, 4], [1, 4], [2, 5], [1, 5], [3, 2], [5, 2], [4, 3]] as [number, number][]);
    const k = randInt(rng, 2, q >= 4 || p >= 4 ? 3 : 4);
    const neg = coin(rng, 0.35);
    const [vp, vq] = qpow(neg ? -p : p, q, k);
    const f = fracGaps(vp, vq);
    f.num.mistakes = [mk(vp < 0 ? -p * k : p * k, `Hoch ${k} heißt nicht mal ${k}.`), mk(-vp, k % 2 ? "Ungerader Exponent: Das Minus bleibt." : "Gerader Exponent: Das Ergebnis ist positiv.")].filter((x) => x.value !== vp && x.value !== 0);
    f.den.mistakes = [mk(q * k, `Hoch ${k} heißt nicht mal ${k} – auch beim Nenner.`), mk(q, `Auch der Nenner wird hoch ${k} genommen.`)].filter((x) => x.value !== vq);
    const two2 = shuffle(rng, [
      { node: m`${tpow(b, e)} = ${g}`, text: `(${nt(b)})${supText(e)} = ${nt(val)} (${e % 2 ? "ungerade" : "gerade"} Anzahl negativer Faktoren)` },
      { node: grp(m`${tpow([neg ? -p : p, q], k)} = \frac{${f.num}}{${f.den}}`, { kind: "frac", num: f.num, den: f.den, value: f.value, reduce: "remark" }), text: `(${qtxt(neg ? -p : p, q)})${supText(k)} = ${qtxt(vp, vq)}` },
    ]);
    return {
      steps: [st("Berechne.", two2.map((it) => it.node), `Bei (${nt(b)})${supText(e)} zählt, ob ${e} gerade oder ungerade ist. Beim Bruch nimm ${p} und ${q} einzeln hoch ${k}.`,
      two2.map((it) => it.text).join("; ") + ".",
      [wl(`${e} Faktoren ${nt(b)}: ${e % 2 ? "ungerade Anzahl → negativ" : "gerade Anzahl → positiv"}, Betrag ${fmt(Math.abs(val))}.`), wl(`Zähler hoch ${k}: ${Math.abs(vp)}, Nenner hoch ${k}: ${vq}.`)])],
    };
  }
  // Stufe 3: Dezimalbasis mit Nachkommastellen, negative Bruchbasis
  const [d, dp] = pick(rng, [[0.2, 1], [0.3, 1], [0.4, 1], [0.5, 1], [0.1, 1], [1.5, 1], [1.2, 1], [0.6, 1], [0.7, 1], [0.9, 1], [1.1, 1], [2.5, 1], [0.02, 2], [0.03, 2], [0.12, 2]] as [number, number][]);
  const e = d < 0.1 || d === 0.12 ? 2 : d > 1 ? 2 : randInt(rng, 2, 4);
  const val = clean(d ** e);
  const digits = Math.round(d * 10 ** dp);
  const g = ng(val, { decimal: true, mistakes: [mk(clean(d * e), `${fmt(d)}${supText(e)} ist nicht ${fmt(d)} · ${e}.`), mk(clean(digits ** e / 10 ** dp), `Zähle die Nachkommastellen: Jeder Faktor ${fmt(d)} bringt ${dp} Stelle${dp > 1 ? "n" : ""} mit.`, `Ohne Komma wäre es ${digits}${supText(e)} = ${digits ** e}. Das Ergebnis hat so viele Nachkommastellen wie alle Faktoren zusammen.`, "pot.kommastellen")] });
  const places = ng(dp * e, { mistakes: [mk(dp, `Es sind ${e} Faktoren mit je ${dp} Nachkommastelle${dp > 1 ? "n" : ""}.`)] });
  const [p, q] = pick(rng, [[2, 3], [1, 2], [3, 4], [2, 5], [1, 3], [3, 5], [4, 3], [3, 2], [5, 2]] as [number, number][]);
  const k = pick(rng, q >= 4 || p >= 4 ? [2, 3] : [3, 4, 5].filter((x) => q ** x <= 250 && p ** x <= 250));
  const [vp, vq] = qpow(-p, q, k);
  const f = fracGaps(vp, vq);
  return {
    steps: [st("Berechne.", [
      tx(`$${tpow(d, e)}$ hat `, places, " Nachkommastellen, denn jeder Faktor bringt seine mit. Wert: ", g),
      grp(m`${tpow([-p, q], k)} = \frac{${f.num}}{${f.den}}`, { kind: "frac", num: f.num, den: f.den, value: f.value, reduce: "remark" }),
    ], `Zähle bei ${fmt(d)}${supText(e)}, wie viele Nachkommastellen jeder der ${e} Faktoren mitbringt. Rechne dann ohne Komma.`,
    `${fmt(d)}${supText(e)} = ${fmt(val)} (${e} · ${dp} = ${dp * e} Nachkommastellen); (${qtxt(-p, q)})${supText(k)} = ${qtxt(vp, vq)}.`,
    [wl(`Ohne Komma: ${digits}${supText(e)} = ${fmt(digits ** e)}. ${e} Faktoren mit je ${dp} Nachkommastelle${dp > 1 ? "n" : ""} → ${dp * e} Nachkommastellen.`), wl(`(${qtxt(-p, q)})${supText(k)}: ${k % 2 ? "ungerade" : "gerade"} Anzahl negativer Faktoren, Betrag ${Math.abs(vp)}/${vq}.`)],
    `Schreibe ${digits}${supText(e)} als ${Array(e).fill(digits).join(" · ")}. Zähle dann die Nachkommastellen.`)],
  };
}

// pot-vorzeichen ------------------------------------------------------------------

const POS_NEG = ["positiv", "negativ"];

function genVorzeichen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    type Row = { tex: string; neg: boolean; kind: "klammer" | "ohne" | "pos" };
    const rows: Row[] = [];
    const used = new Set<string>();
    const make = (kind: Row["kind"], a: number, e: number): Row => ({
      tex: kind === "klammer" ? `\\left(-${a}\\right)^{${e}}` : kind === "ohne" ? `-${a}^{${e}}` : `${a}^{${e}}`,
      neg: kind === "klammer" ? e % 2 === 1 : kind === "ohne", kind,
    });
    const push = (r: Row) => { if (used.has(r.tex)) return false; used.add(r.tex); rows.push(r); return true; };
    if (level === 2) {
      // Kontrastpaar −aⁿ gegen (−a)ⁿ mit geradem n, dazu je eine weitere positive und negative Zeile
      const a = randInt(rng, 2, 9), e = 2 * randInt(rng, 1, 4);
      push(make("klammer", a, e)); push(make("ohne", a, e));
      for (let i = 0; rows.length < 3 && i < 30; i++) { const b = randInt(rng, 2, 9); push(coin(rng) ? make("klammer", b, 2 * randInt(rng, 1, 4) + 1) : make("ohne", b, randInt(rng, 2, 9))); }
      for (let i = 0; rows.length < 4 && i < 30; i++) { const b = randInt(rng, 2, 9); push(coin(rng, 0.7) ? make("klammer", b, 2 * randInt(rng, 1, 4)) : make("pos", b, randInt(rng, 2, 9))); }
    } else {
      const negs = randInt(rng, 1, 3);
      for (let i = 0; rows.length < 4 && i < 60; i++) {
        const a = randInt(rng, 2, 9);
        const wantNeg = rows.filter((r) => r.neg).length < negs;
        if (!wantNeg && coin(rng, 0.2)) push(make("pos", a, randInt(rng, 2, 9)));
        else push(make("klammer", a, wantNeg ? 2 * randInt(rng, 1, 4) + 1 : 2 * randInt(rng, 1, 4)));
      }
    }
    const list = shuffle(rng, rows);
    const firstA = Number((list[0].tex.match(/\d+/) ?? ["2"])[0]);
    const pairRow = rows.find((r) => r.kind === "ohne");
    const [pairA, pairE] = (pairRow?.tex.match(/\d+/g) ?? ["2", "2"]).map(Number);
    const msgOdd = "Ungerade Anzahl negativer Faktoren – das Produkt ist negativ.";
    const msgEven = "Gerade Anzahl negativer Faktoren – je zwei Minus ergeben Plus.";
    const msgOhne = "Ohne Klammer gehört das Minus nicht zur Basis: Erst potenzieren, dann das Minus davor.";
    const table: Content = {
      t: "table", head: [["Potenz"], ["Wert ist …"]],
      rows: list.map((r) => [[`$${r.tex}$`], [sel(POS_NEG, r.neg ? 1 : 0, [{ option: r.neg ? 0 : 1, message: r.kind === "ohne" ? msgOhne : r.kind === "pos" ? "Die Basis ist positiv – dann ist jede Potenz positiv." : r.neg ? msgOdd : msgEven }])]]),
    };
    return {
      steps: [st(`Entscheide, ob die Potenz positiv oder negativ ist${level === 2 ? " – achte auf die Klammern" : ""}.`, [table],
        level === 2 ? `In −${pairA}${supText(pairE)} und (−${pairA})${supText(pairE)} steht das Minus an verschiedenen Stellen. Frage dich in jeder Zeile: Steht das Minus in der Klammer bei der Basis oder davor?` : `In der Tabelle steht ${firstA} mit verschiedenen Exponenten. Zähle bei jedem Exponenten, ob er gerade oder ungerade ist.`,
        list.map((r) => `${r.tex.replace(/\\left\(|\\right\)/g, (s) => (s.includes("left") ? "(" : ")")).replace(/\^\{(\d+)\}/, (_, d: string) => supText(Number(d))).replace(/-/g, "−")}: ${r.neg ? "negativ" : "positiv"}`).join("; ") + ".",
        [wl("(−a) mit geradem Exponenten ist positiv, mit ungeradem negativ."), ...(level === 2 ? [wl("−aⁿ bedeutet −(aⁿ): Das ist immer negativ.")] : [])],
        level === 2 ? `Schreibe (−${pairA})${supText(pairE)} als Produkt mit ${pairE} Faktoren (−${pairA}). Wie viele Minuszeichen sind das, gerade oder ungerade viele?` : undefined)],
    };
  }
  // Stufe 3: Werte berechnen (jede Form höchstens einmal), dazu eine Regel
  type It = { tex: string; val: number; text: string; hint: string; wrong: ReturnType<typeof mk>[] };
  const forms = sample(rng, [0, 1, 2, 3], 3);
  const pool: It[] = forms.map((k) => {
    const a = randInt(rng, 2, 4), e = a === 2 ? randInt(rng, 2, 6) : randInt(rng, 2, 4);
    if (k === 0) { const v = -((-a) ** e); return { tex: `-\\left(-${a}\\right)^{${e}}`, val: v, text: `−(−${a})${supText(e)}`, hint: `In −(−${a})${supText(e)} steht das Minus vor der Klammer. Rechne zuerst (−${a})${supText(e)} aus.`, wrong: [mk(-v, "Erst die Potenz in der Klammer, dann das Minus davor.", undefined, "pot.vorzeichen"), mk(a * e * (v < 0 ? -1 : 1), `Hoch ${e} heißt nicht mal ${e}.`)] }; }
    if (k === 1) { const n = randInt(rng, 11, 99); const v = (-1) ** n; return { tex: `\\left(-1\\right)^{${n}}`, val: v, text: `(−1)${supText(n)}`, hint: `Bei (−1)${supText(n)} zählst du, ob ${n} gerade oder ungerade ist.`, wrong: [mk(-v, n % 2 ? `${n} ist ungerade, also ist das Ergebnis negativ.` : `${n} ist gerade, also ist das Ergebnis positiv.`, undefined, "pot.vorzeichen")] }; }
    if (k === 2) { const v = -(a ** e); return { tex: `-${a}^{${e}}`, val: v, text: `−${a}${supText(e)}`, hint: `Bei −${a}${supText(e)} gehört das Minus nicht zur Basis. Rechne zuerst ${a}${supText(e)}.`, wrong: [mk(-v, "Ohne Klammer gehört das Minus nicht zur Basis.", undefined, "pot.vorzeichen"), mk(-a * e, `Hoch ${e} heißt nicht mal ${e}.`)] }; }
    const n = randInt(rng, 2, 3); const v = -((-1) ** n) * a ** 2;
    return { tex: `-\\left(-1\\right)^{${n}} \\cdot ${a}^{2}`, val: v, text: `−(−1)${supText(n)} · ${a}²`, hint: `In −(−1)${supText(n)} · ${a}² rechnest du erst (−1)${supText(n)}, dann ${a}², zuletzt das Minus davor.`, wrong: [mk(-v, `Erst (−1)${supText(n)}, dann das Minus davor.`, undefined, "pot.vorzeichen")] };
  });
  const even = coin(rng);
  const rule = tx(`Regel: $(-a)^{n}$ mit ${even ? "geradem" : "ungeradem"} Exponenten n (a > 0) ist `, sel(POS_NEG, even ? 0 : 1, [{ option: even ? 1 : 0, message: even ? "Gerade viele Minus heben sich paarweise auf." : "Bei ungerader Anzahl bleibt ein Minus übrig." }]), ".");
  return {
    steps: [
      // Pro Term ein Schritt mit Termwert-Kette (von innen nach außen), danach die Regel
      ...pool.map((p) => evalTermStep(p.text, {
        instruction: `Berechne $${p.tex}$ und rechne Schritt für Schritt.`,
        hint: p.hint,
        explanation: `${p.text} = ${nt(p.val)}`,
      })),
      st("Ergänze die Regel.", [rule], `In ${pool[0].text} siehst du beide Vorzeichen. Zähle die Minuszeichen und prüfe den Exponenten.`,
        `(−a)ⁿ ist für ${even ? "gerades n positiv" : "ungerades n negativ"}.`,
        [wl("(−1) hoch gerade Zahl ist 1, hoch ungerade Zahl −1."), wl("Ein Minus vor der Potenz ändert am Ende das Vorzeichen.")]),
    ],
  };
}

// pot-vorrang ---------------------------------------------------------------------

function genVorrang(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const b = randInt(rng, 2, 5), e = b === 2 ? randInt(rng, 3, 5) : b === 3 ? randInt(rng, 2, 3) : 2;
    const p = b ** e;
    if (coin(rng)) {
      const a = randInt(rng, 2, 9);
      const g0 = ng(p, { mistakes: [mk(b * e, `${pt(b, e)} ist nicht ${b} · ${e}.`)] });
      const g1 = ng(a * p, { mistakes: [mk((a * b) ** e, `Erst die Potenz, dann mal ${a}: ${a} · ${b} wird nicht mit hoch ${e} genommen.`, undefined, "vorrang.punkt-vor-potenz")] });
      return { steps: [st("Berechne. Trage das Zwischenergebnis ein.", [
        m`${a} \cdot ${b}^{${e}} = ${a} \cdot ${g0} = ${g1}`,
        tx("Was wird zuerst hochgerechnet? ", sel([`das Produkt $${a} \\cdot ${b}$`, `nur die ${b}`], 1, [{ option: 0, message: "Die Hochzahl gehört nur zur Zahl direkt unter ihr – nicht zum ganzen Produkt." }]), "."),
      ], `Was gehört in ${a} · ${b}${supText(e)} zur Hochzahl, nur die ${b} oder das ganze Produkt?`, `${a} · ${pt(b, e)} = ${a} · ${p} = ${a * p}.`, [wl(`Zuerst die Potenz: ${pt(b, e)} = ${p}.`), wl(`Dann mal ${a}: ${a * p}.`)], `Schreibe ${b}${supText(e)} als ${Array(e).fill(b).join(" · ")}. Rechne das zuerst aus, dann mal ${a}.`)] };
    }
    const c = randInt(rng, p + 1, p + 60);
    const g0 = ng(p, { mistakes: [mk(b * e, `${pt(b, e)} ist nicht ${b} · ${e}.`)] });
    const g1 = ng(c - p, { mistakes: [mk(clean((c - b) ** e), "Erst die Potenz, dann subtrahieren.")] });
    return { steps: [st("Berechne. Trage das Zwischenergebnis ein.", [
      m`${c} - ${b}^{${e}} = ${c} - ${g0} = ${g1}`,
      tx("Was wird zuerst hochgerechnet? ", sel([`${c} minus ${b} zuerst`, `nur die ${b}`], 1, [{ option: 0, message: "Die Hochzahl gehört nur zur Zahl direkt unter ihr – nicht zur ganzen Differenz." }]), "."),
    ], `Gehört die Hochzahl ${e} nur zur ${b} oder zu ${c} − ${b}?`, `${c} − ${pt(b, e)} = ${c} − ${p} = ${c - p}.`, [wl(`Zuerst die Potenz: ${pt(b, e)} = ${p}.`), wl(`Dann ${c} − ${p} = ${c - p}.`)], `Schreibe ${b}${supText(e)} als ${Array(e).fill(b).join(" · ")}. Rechne das zuerst aus, dann ${c} minus das Ergebnis.`)] };
  }
  if (level === 2) {
    const form = pick(rng, [0, 1, 2]);
    if (form === 0) {
      // c + b² : d
      const b = randInt(rng, 2, 9);
      const divs = [2, 3, 4, 6, 9, 8].filter((d) => (b * b) % d === 0 && d !== b * b);
      const d = divs.length ? pick(rng, divs) : b;
      const c = randInt(rng, 2, 20);
      const ints = (list: ReturnType<typeof mk>[]) => list.filter((x) => isInt(x.value));
      const g0 = ng(b * b, { mistakes: powMistakes(b, 2) }), g1 = ng(b * b / d), g2 = ng(c + b * b / d, { mistakes: ints([mk((c + b * b) / d, "Punkt vor Strich: erst teilen, dann addieren.", undefined, "vorrang.strich-zuerst"), mk((c + b) ** 2 / d, "Die Potenz gehört nur zur Zahl direkt darunter.")]) });
      return { steps: [st("Berechne schrittweise.", [m`${c} + ${b}^{2} : ${d} = ${c} + ${g0} : ${d} = ${c} + ${g1} = ${g2}`], `In ${c} + ${b}² : ${d}: Was rechnest du zuerst, die Potenz, das Teilen oder das Plus?`, `${c} + ${b}² : ${d} = ${c} + ${b * b} : ${d} = ${c} + ${b * b / d} = ${c + b * b / d}.`, [wl(`Potenz: ${b}² = ${b * b}.`), wl(`Punkt vor Strich: ${b * b} : ${d} = ${b * b / d}, dann + ${c}.`)])] };
    }
    if (form === 1) {
      // a · b^e − c^2
      const a = randInt(rng, 2, 5), b = randInt(rng, 2, 4), e = b === 2 ? randInt(rng, 3, 5) : 3, c = randInt(rng, 2, 6);
      const g0 = ng(b ** e, { mistakes: powMistakes(b, e) }), g1 = ng(c * c, { mistakes: powMistakes(c, 2) }), g2 = ng(a * b ** e - c * c, { signed: true, mistakes: [mk((a * b) ** e - c * c, `Nur die ${b} steht hoch ${e}, nicht ${a} · ${b}.`)] });
      return { steps: [st("Berechne schrittweise.", [m`${a} \cdot ${b}^{${e}} - ${c}^{2} = ${a} \cdot ${g0} - ${g1} = ${g2}`], `In ${a} · ${b}${supText(e)} − ${c}²: Welche zwei Potenzen rechnest du vor dem Malnehmen aus?`, `${a} · ${b ** e} − ${c * c} = ${a * b ** e} − ${c * c} = ${nt(a * b ** e - c * c)}.`, [wl(`Potenzen: ${pt(b, e)} = ${b ** e}, ${c}² = ${c * c}.`), wl(`${a} · ${b ** e} = ${a * b ** e}; minus ${c * c}.`)])] };
    }
    // 10^k · b^2 bzw. 2^m · 5^m-Varianten
    const k = randInt(rng, 2, 4), b = randInt(rng, 2, 9), e = 2;
    const g0 = ng(10 ** k), g1 = ng(b ** e), g2 = ng(10 ** k * b ** e, { mistakes: [mk(10 ** k * b * e, `${b}² ist nicht ${b} · 2.`)] });
    return { steps: [st("Berechne schrittweise.", [m`10^{${k}} \cdot ${b}^{2} = ${g0} \cdot ${g1} = ${g2}`], `Rechne 10${supText(k)} und ${b}² getrennt aus. Warum darfst du die Hochzahlen nicht addieren?`, `10${supText(k)} · ${b}² = ${fmt(10 ** k)} · ${b * b} = ${fmt(10 ** k * b * b)}.`, [wl(`10${supText(k)} = ${fmt(10 ** k)} (eine 1 mit ${k} Nullen).`), wl(`${b}² = ${b * b}; dann multiplizieren.`)])] };
  }
  // Stufe 3: Klammern und negative Zahlen
  const form = pick(rng, [0, 1, 2]);
  if (form === 0) {
    const b = randInt(rng, 2, 3), e = 3, a = randInt(rng, 2, 6), c = randInt(rng, 2, 5);
    const pw = (-b) ** e;
    const g0 = ng(pw, { signed: true, mistakes: [mk(-pw, "Drei negative Faktoren – das Ergebnis ist negativ.")] });
    const g1 = ng(c * c, { mistakes: [mk(-c * c, "Das Minus steht schon vor dem Feld. Trage nur den Wert der Potenz ein.")] });
    const r = pw * a - c * c;
    const g2 = ng(r, { signed: true, mistakes: [mk(pw * a + c * c, `Hier wird ${c}² abgezogen.`)] });
    return { steps: [st("Berechne schrittweise.", [m`\left(-${b}\right)^{3} \cdot ${a} - ${c}^{2} = ${g0} \cdot ${a} - ${g1} = ${g2}`], `In (−${b})³ · ${a} − ${c}²: Zuerst die beiden Potenzen, dann mal ${a}, zuletzt minus ${c}².`, `(−${b})³ · ${a} − ${c}² = ${nt(pw)} · ${a} − ${c * c} = ${nt(r)}.`, [wl(`(−${b})³ = ${nt(pw)}, ${c}² = ${c * c}.`), wl(`${nt(pw)} · ${a} = ${nt(pw * a)}; ${nt(pw * a)} − ${c * c} = ${nt(r)}.`)])] };
  }
  if (form === 1) {
    const a = randInt(rng, 2, 9), b = randInt(rng, a + 2, a + 6), k = randInt(rng, 2, 5);
    const d = a - b;
    const g0 = ng(d, { signed: true, mistakes: [mk(-d, `${a} − ${b} ist negativ.`)] }), g1 = ng(d * d, { mistakes: [mk(-(d * d), "Die Klammer hat ein negatives Ergebnis – hoch 2 wird es positiv.")] });
    const g2 = ng(d * d * k, { mistakes: [mk(a * a * k - b * b * k, "Erst die Klammer ausrechnen, dann potenzieren.")] });
    return { steps: [st("Berechne schrittweise.", [m`\left(${a} - ${b}\right)^{2} \cdot ${k} = \left(${g0}\right)^{2} \cdot ${k} = ${g1} \cdot ${k} = ${g2}`], `In (${a} − ${b})² · ${k}: Berechne zuerst ${a} − ${b} in der Klammer, dann quadrieren.`, `(${a} − ${b})² · ${k} = (${nt(d)})² · ${k} = ${d * d} · ${k} = ${d * d * k}.`, [wl(`Klammer: ${a} − ${b} = ${nt(d)}.`), wl(`(${nt(d)})² = ${d * d}, mal ${k}.`)])] };
  }
  const a = randInt(rng, 2, 4), b = randInt(rng, 2, 3);
  const e1 = 2 * randInt(rng, 1, 2), e2 = 2;
  const v1 = -(a ** e1), v2 = (-b) ** e2;
  const g0 = ng(v1, { signed: true, mistakes: [mk(-v1, `Ohne Klammer: −${a}${supText(e1)} = −(${a}${supText(e1)}).`)] });
  const g1 = ng(v2, { signed: true, mistakes: [mk(-v2, `(−${b})² ist positiv.`)] });
  const g2 = ng(v1 + v2, { signed: true });
  return { steps: [st("Berechne schrittweise.", [m`-${a}^{${e1}} + \left(-${b}\right)^{2} = ${g0} + ${g1} = ${g2}`], `Bei −${a}${supText(e1)} steht das Minus außerhalb, bei (−${b})² innerhalb der Klammer.`, `−${a}${supText(e1)} + (−${b})² = ${nt(v1)} + ${v2} = ${nt(v1 + v2)}.`, [wl(`−${a}${supText(e1)}: erst ${a}${supText(e1)} = ${a ** e1}, dann das Minus.`), wl(`(−${b})² = ${v2}.`)])] };
}

// pot-luecke ----------------------------------------------------------------------

function genLuecke(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const s = randInt(rng, 11, 25), c = randInt(rng, 3, 10);
    const gs = ng(s, { mistakes: [mk(s + 1, `Probe: ${s + 1}² = ${(s + 1) ** 2}.`), mk(s - 1, `Probe: ${s - 1}² = ${(s - 1) ** 2}.`), ...(isInt(s * s / 2) ? [mk(s * s / 2, "Hoch 2 heißt: die Zahl mit sich selbst multiplizieren, nicht durch 2 teilen.")] : [])] });
    const gc = ng(c, { mistakes: [mk(clean(c ** 3 / 3), "Hoch 3 heißt: die Zahl dreimal mit sich selbst multiplizieren, nicht durch 3 teilen."), mk(c + 1, `Probe: ${c + 1}³ = ${(c + 1) ** 3}.`), mk(c - 1, `Probe: ${c - 1}³ = ${(c - 1) ** 3}.`)] });
    // Tipp (Rückmeldung Kind 07.12.2026): „zwei gleiche Faktoren“ wurde als Halbieren verstanden (324 → 162); deshalb als Frage nach „mal sich selbst“
    const lo = Math.floor(s / 10) * 10;
    const retry = s % 10 === 0
      ? `Wie viele Nullen hat ${s * s} am Ende? Eine Zahl mit einer Null am Ende ergibt mal sich selbst zwei Nullen.`
      : `Grenze ein: ${lo} · ${lo} = ${lo * lo} und ${lo + 10} · ${lo + 10} = ${(lo + 10) ** 2}. ${s * s} liegt dazwischen.`;
    return { steps: [st("Setze die passende natürliche Zahl ein.", shuffle(rng, [m`${gs}^{2} = ${s * s}`, m`${gc}^{3} = ${c ** 3}`]), `Welche Zahl ergibt mal sich selbst ${s * s}? Welche Zahl ergibt dreimal mit sich selbst multipliziert ${c ** 3}?`, `${s}² = ${s * s}; ${c}³ = ${c ** 3}.`, [wl(`${s} · ${s} = ${s * s}`), wl(`${c} · ${c} · ${c} = ${c ** 3}`)], retry)] };
  }
  if (level === 2) {
    const b = pick(rng, [2, 3, 4, 5, 6, 7, 10]);
    const maxE = b === 2 ? 10 : b === 3 ? 6 : b === 10 ? 7 : b === 4 ? 5 : b === 5 ? 4 : 3;
    const e = randInt(rng, 3, maxE);
    const ge = ng(e, { mistakes: [mk(b ** (e - 1), `Gesucht ist, wie oft ${b} als Faktor vorkommt.`), mk(e - 1, `Probe: ${b}${supText(e - 1)} = ${fmt(b ** (e - 1))}.`), mk(e + 1, `Probe: ${b}${supText(e + 1)} = ${fmt(b ** (e + 1))}.`)] });
    const [p, q] = pick(rng, [[2, 3], [1, 2], [3, 4], [2, 5], [1, 3], [3, 5], [4, 5], [1, 4], [5, 2], [3, 2], [4, 3]] as [number, number][]);
    const k = pick(rng, [2, 3].filter((x) => q ** x <= 125 && p ** x <= 125));
    const f = fracGaps(p, q);
    return { steps: [st("Setze die fehlenden natürlichen Zahlen ein.", shuffle(rng, [
      m`${b}^{${ge}} = ${b ** e}`,
      grp(m`\left(\frac{${f.num}}{${f.den}}\right)^{${k}} = \frac{${p ** k}}{${q ** k}}`, { kind: "frac", num: f.num, den: f.den, value: f.value, reduce: "remark" }),
    ]), `Zerlege ${b ** e} in gleiche Faktoren ${b}. Beim Bruch ${p ** k}/${q ** k} gilt das für ${p} und ${q} getrennt.`, `${b}${supText(e)} = ${fmt(b ** e)}; (${p}/${q})${supText(k)} = ${p ** k}/${q ** k}.`, [wl(`${Array(e).fill(b).join(" · ")} = ${fmt(b ** e)} – das sind ${e} Faktoren.`), wl(`${p ** k} = ${p}${supText(k)} und ${q ** k} = ${q}${supText(k)}.`)])] };
  }
  const c = randInt(rng, 2, 6);
  const gc = ng(-c, { signed: true, mistakes: [mk(c, `${c}³ ist positiv. Welche Zahl hoch 3 ist negativ?`)] });
  const a = pick(rng, [3, 5, 7, 6, 10]), b = pick(rng, [2, 3]), e = b === 2 ? randInt(rng, 3, 7) : randInt(rng, 2, 4);
  const ge = ng(e, { signed: true, mistakes: [mk(b ** e, "Das ist der Wert der Potenz. Gesucht ist der Exponent."), mk(e + 1, `Probe: ${a} · ${b}${supText(e + 1)} = ${a * b ** (e + 1)}.`), mk(e - 1, `Probe: ${a} · ${b}${supText(e - 1)} = ${a * b ** (e - 1)}.`)] });
  return { steps: [st("Setze die fehlende Zahl ein.", shuffle(rng, [
    m`\left(${gc}\right)^{3} = ${-(c ** 3)}`,
    m`${a} \cdot ${b}^{${ge}} = ${a * b ** e}`,
  ]), `Teile ${a * b ** e} durch ${a} und zerlege das Ergebnis in Faktoren ${b}. Bei negativer Basis entscheidet der ungerade Exponent 3.`, `(−${c})³ = −${c ** 3}; ${a} · ${b}${supText(e)} = ${a * b ** e}, denn ${a * b ** e} : ${a} = ${b ** e} = ${b}${supText(e)}.`, [wl(`Eine negative Zahl hoch 3 ist negativ: (−${c})³ = −${c ** 3}.`), wl(`${a * b ** e} : ${a} = ${b ** e} = ${b}${supText(e)}.`)], `Teile zuerst: ${a * b ** e} : ${a} = ${b ** e}. Zerlege das Ergebnis dann in Faktoren ${b}.`)] };
}

// pot-verdopplung-sachkontext -----------------------------------------------------

interface GrowCtx {
  ctx: string; factor: number[]; start: number[]; text: (a: number, f: number) => string;
  /** Frage nach dem Wert nach n Schritten */ ask: (n: number) => string;
  /** Frage nach dem ersten Überschreiten der Grenze l */ askLimit: (l: string) => string;
  /** Schritte im Dativ Plural („nach 5 Wochen“) */ dat: string;
  /** größte Grenze in Stufe 3 (realistisch); 0 = nicht in Stufe 3 */ maxLimit: number;
  /** Antwort = Anzahl der Schritte + offset (Schachbrett: Feldnummer) */ offset?: number;
}

const GROW: GrowCtx[] = [
  { ctx: "bakterien", factor: [2], start: [2, 3, 5, 10, 20], text: (a) => `In einer Nährlösung sind ${a} Bakterien. Durch Teilung verdoppelt sich ihre Anzahl alle 20 Minuten.`, dat: "Teilungen", maxLimit: 10_000_000, ask: (n) => `Wie viele Bakterien sind es nach ${n} Teilungen? Schreibe als Potenzterm und berechne.`, askLimit: (l) => `Nach wie vielen Teilungen sind es erstmals mehr als ${l} Bakterien? Probiere.` },
  { ctx: "papier", factor: [2], start: [1, 2, 3], text: (a) => `Stell dir vor, ${a === 1 ? "ein Blatt Papier wird" : `${a} aufeinanderliegende Blätter werden`} immer wieder in der Mitte gefaltet. Bei jedem Falten verdoppelt sich die Anzahl der Lagen.`, dat: "Faltungen", maxLimit: 1_000_000, ask: (n) => `Wie viele Lagen wären es nach ${n} Faltungen? Schreibe als Potenzterm und berechne.`, askLimit: (l) => `Nach wie vielen Faltungen wären es erstmals mehr als ${l} Lagen? Probiere.` },
  { ctx: "wasserlinsen", factor: [2, 3], start: [2, 4, 5, 10], text: (a, f) => `Auf einem großen See wachsen ${a} m² Wasserlinsen. Die bedeckte Fläche ${f === 2 ? "verdoppelt" : "verdreifacht"} sich jede Woche.`, dat: "Wochen", maxLimit: 10_000, ask: (n) => `Wie viele m² sind nach ${n} Wochen bedeckt? Schreibe als Potenzterm und berechne.`, askLimit: (l) => `Nach wie vielen Wochen sind erstmals mehr als ${l} m² bedeckt? Probiere.` },
  { ctx: "nachricht", factor: [2, 3, 4, 5], start: [1, 2, 3, 4], text: (a, f) => `${a === 1 ? "Eine Person schickt" : `${a} Personen schicken`} eine Nachricht an ${a === 1 ? "" : "je "}${f} Freunde. In jeder Runde leitet jede neue Empfängerin und jeder neue Empfänger sie an ${f} weitere weiter.`, dat: "Runden", maxLimit: 10_000_000, ask: (n) => `Wie viele Personen bekommen die Nachricht in Runde ${n} neu? Schreibe als Potenzterm und berechne.`, askLimit: (l) => `In welcher Runde bekommen erstmals mehr als ${l} Personen die Nachricht neu? Probiere.` },
  { ctx: "geruecht", factor: [3, 4], start: [1, 2], text: (a, f) => `${a === 1 ? "Eine Schülerin erzählt" : `${a} Schüler erzählen`} ein Gerücht jeweils ${f} anderen. Jeder, der es neu hört, erzählt es wieder ${f} anderen weiter.`, dat: "Runden", maxLimit: 1_000_000, ask: (n) => `Wie viele Personen hören das Gerücht in Runde ${n} neu? Schreibe als Potenzterm und berechne.`, askLimit: (l) => `In welcher Runde hören erstmals mehr als ${l} Personen das Gerücht neu? Probiere.` },
  { ctx: "hefe", factor: [2, 3], start: [4, 5, 8, 10], text: (a, f) => `In einem Teig sind ${a} Tausend Hefezellen. Ihre Anzahl ${f === 2 ? "verdoppelt" : "verdreifacht"} sich jede Stunde.`, dat: "Stunden", maxLimit: 0, ask: (n) => `Wie viele Tausend Hefezellen sind es nach ${n} Stunden? Schreibe als Potenzterm und berechne.`, askLimit: (l) => `Nach wie vielen Stunden sind es erstmals mehr als ${l} Tausend Hefezellen?` },
  { ctx: "vorfahren", factor: [2], start: [1], text: () => "Jeder Mensch hat 2 Eltern, 4 Großeltern, 8 Urgroßeltern und so weiter.", dat: "Generationen", maxLimit: 1_000_000, ask: (n) => `Wie viele Vorfahren hat man ${n} Generationen zurück? Schreibe als Potenzterm und berechne.`, askLimit: (l) => `Wie viele Generationen zurück hat man erstmals mehr als ${l} Vorfahren in einer Generation? Probiere.` },
  { ctx: "schach", factor: [2], start: [1], text: () => "Auf Feld 1 eines Schachbretts liegt 1 Reiskorn, auf jedem weiteren Feld doppelt so viele wie auf dem vorigen.", dat: "Verdopplungen", maxLimit: 10_000_000, offset: 1, ask: (n) => `Wie viele Reiskörner liegen auf Feld ${n + 1}? Schreibe als Potenzterm und berechne.`, askLimit: (l) => `Auf welchem Feld liegen erstmals mehr als ${l} Reiskörner? Probiere.` },
  { ctx: "pflanzen", factor: [3, 4, 5], start: [2, 3, 5], text: (a, f) => `Eine Gärtnerei setzt ${a} Ableger. Aus jeder Pflanze werden im Jahr darauf ${f} neue Ableger gezogen, die alten Pflanzen werden verkauft.`, dat: "Jahren", maxLimit: 1_000_000, ask: (n) => `Wie viele Ableger sind es nach ${n} Jahren? Schreibe als Potenzterm und berechne.`, askLimit: (l) => `Nach wie vielen Jahren sind es erstmals mehr als ${l} Ableger? Probiere.` },
  { ctx: "kaninchen", factor: [3], start: [2, 4, 6], text: (a) => `In einem Modell für eine Kaninchenpopulation verdreifacht sich die Anzahl jedes Jahr. Zu Beginn sind es ${a} Kaninchen.`, dat: "Jahren", maxLimit: 1_000_000, ask: (n) => `Wie viele Kaninchen sind es im Modell nach ${n} Jahren? Schreibe als Potenzterm und berechne.`, askLimit: (l) => `Nach wie vielen Jahren sind es im Modell erstmals mehr als ${l} Kaninchen? Probiere.` },
];

/**
 * Verdopplungsschema (F110, fraglich – nur im Lösungsweg): die ersten Felder bzw. Teilungen als Kästchen mit ihren Anzahlen,
 * dazwischen „· 2“; danach „…“. Im Lösungsweg darf es die Anzahlen zeigen, in der Aufgabe würde es Feld 11 ablesbar machen.
 */
function growRow(ctx: string, a: number, f: number): Content[] {
  if (ctx !== "schach" && ctx !== "bakterien") return [];
  const n = 4, bw = 1.7, gap = 1.1, y = 0.5, items: SketchItem[] = [];
  for (let k = 0; k < n; k++) {
    const x = 0.3 + k * (bw + gap);
    items.push({ k: "rect", at: [x, y], w: bw, h: 0.9, fill: "ink", label: fmt(a * f ** k) });
    items.push({ k: "text", at: [x + bw / 2, y + 1.05], text: ctx === "schach" ? `Feld ${k + 1}` : k === 0 ? "Start" : `${k}. Teilung`, place: "n", color: "muted" });
    if (k < n - 1) items.push({ k: "line", from: [x + bw + 0.12, y + 0.45], to: [x + bw + gap - 0.12, y + 0.45], arrow: true, color: "coral", label: `· ${f}` });
  }
  items.push({ k: "text", at: [0.3 + n * (bw + gap) - gap + 0.3, y + 0.45], text: "…", place: "e", bold: true });
  // die Regel dazu (allgemein, mit n) unter der Reihe
  const W = 0.3 + n * (bw + gap) - gap + 1.2;
  items.push({ k: "text", at: [W / 2, y - 0.25], text: ctx === "schach" ? `nach n Verdopplungen (Feld n + 1): ${fmt(a)} · ${f}ⁿ Körner` : `nach n Teilungen: ${fmt(a)} · ${f}ⁿ Bakterien`, place: "s" });
  return [{ t: "sketch", width: W, height: y + 1.5, items }];
}

function genVerdopplung(level: Level, rng: Rng): Draft {
  const pool = GROW.filter((c) => (level === 1 ? c.factor.includes(2) : level === 2 ? c.factor.some((f) => f > 2) || c.start.some((s) => s > 1) : c.maxLimit > 0));
  const c = pick(rng, pool);
  const f = level === 1 ? 2 : pick(rng, c.factor.filter((x) => (level === 2 ? x > 2 || c.factor.length === 1 : true)));
  // Startwert ≠ Faktor (sonst ist z. B. 2 · 2⁵ = 1 · 2⁶ ebenso richtig)
  const starts = c.start.filter((s) => s !== f && (level !== 2 || s > 1 || c.start.length === 1));
  const a = pick(rng, starts.length ? starts : c.start);
  if (level <= 2) {
    const maxN = f === 2 ? 10 : f === 3 ? 7 : 5;
    const n = level === 1 ? randInt(rng, 4, 8) : randInt(rng, 4, maxN);
    const val = a * f ** n;
    const ga = ng(a), gf = ng(f), gn = ng(n, { mistakes: [mk(n + 1, "Der Startwert zählt noch nicht als Schritt.")] });
    const gv = ng(val, { mistakes: [mk(a * f * n, `Die Anzahl wird ${n}-mal mit ${f} multipliziert – nicht mit ${f} · ${n}.`, undefined, "wachstum.linear"), mk(a * f ** (n - 1), "Das ist ein Schritt zu wenig."), mk(a * f ** (n + 1), "Das ist ein Schritt zu viel.")] });
    return {
      context: `wachstum: ${c.ctx}`,
      intro: [tx(c.text(a, f))],
      steps: [st(c.ask(n), [
        m`${ga} \cdot ${gf}^{${gn}} = ${gv}`,
      ], `Beginne bei ${a}. Wie oft kommt der Faktor ${f} dann insgesamt vor?`,
      `${a} · ${f}${supText(n)} = ${a} · ${fmt(f ** n)} = ${fmt(val)}.`,
      [{ ...wl(`Start: ${a}, Faktor je Schritt: ${f}, Anzahl der Schritte: ${n}${c.offset ? ` (Feld ${n + 1} liegt ${n} Verdopplungen hinter Feld 1)` : ""}.`), show: growRow(c.ctx, a, f) }, wl(`${f}${supText(n)} = ${fmt(f ** n)}, mal ${a} ergibt ${fmt(val)}.`)],
      `Ein Schritt: ${a} · ${f} = ${a * f}. Jeder weitere Schritt kommt mit demselben Faktor dazu.`)],
    };
  }
  // Stufe 3: wann wird eine Grenze erstmals überschritten?
  const limit = pick(rng, [1_000, 10_000, 100_000, 1_000_000, 10_000_000].filter((l) => l <= c.maxLimit && l > a * f * f));
  let n = 0;
  while (a * f ** n <= limit) n++;
  const off = c.offset ?? 0;
  const ga = ng(a), gf = ng(f);
  const gn = ng(n + off, { mistakes: off
    ? [mk(n, `Auf Feld ${n} liegen erst ${fmt(a * f ** (n - 1))} Körner – Feld 1 hat 2⁰ = 1 Korn.`), mk(n + 2, `Prüfe eine kleinere Feldnummer: Liegen dort schon mehr als ${fmt(limit)} Körner?`)]
    : [mk(n - 1, `Prüfe noch einmal: Sind es dort schon mehr als ${fmt(limit)}?`), mk(n + 1, `Prüfe eine kleinere Zahl: Sind es dort schon mehr als ${fmt(limit)}?`)] });
  return {
    context: `wachstum: ${c.ctx}`,
    intro: [tx(c.text(a, f))],
    steps: [st(c.askLimit(fmt(limit)), [
      // ein einziger Textblock (Name n darin), damit „nach“ am Handy nicht allein in einer Zeile steht; zählt wie die frühere Fassung
      keyLike(m`\text{nach $n$ ${c.dat}: } ${ga} \cdot ${gf}^{\;\,n}`, m`\text{nach } n \text{ ${c.dat}: } ${ga} \cdot ${gf}^{n}`),
      tx(off ? "Erstmals mehr auf Feld " : `Erstmals mehr als ${fmt(limit)}: n = `, gn),
    ], `Berechne ${a} · ${f}ⁿ für verschiedene n, bis du über ${fmt(limit)} kommst.`,
    `${a} · ${f}${supText(n - 1)} = ${fmt(a * f ** (n - 1))} ≤ ${fmt(limit)}, aber ${a} · ${f}${supText(n)} = ${fmt(a * f ** n)} > ${fmt(limit)}${off ? ` – das ist Feld ${n + 1}` : ""}.`,
    [{ ...wl(`Term: ${a} · ${f}ⁿ.`), show: growRow(c.ctx, a, f) }, wl(`n = ${n - 1}: ${fmt(a * f ** (n - 1))} – noch nicht genug.`), wl(`n = ${n}: ${fmt(a * f ** n)} – erstmals mehr als ${fmt(limit)}${off ? `; n Verdopplungen nach Feld 1 ist Feld ${n + 1}` : ""}.`)],
    `Ein Schritt: ${a} · ${f} = ${a * f}. Multipliziere so weiter, bis du über ${fmt(limit)} kommst.`)],
  };
}

// @@2.2
// ===========================================================================
// 2.2 Zehnerpotenzen

/** Zehnerpotenz-Formel „Zahl = ☐ · 10^☐“ mit Gruppe */
function sciLine(leftTex: string, v: number, extra: Partial<NumberGap> = {}, form?: "remark" | "error"): MathContent {
  const g = sciGaps(v, extra);
  return grp(m`${leftTex} = ${g.mant} \cdot 10^{${g.exp}}`, { kind: "sci", mant: g.mant, exp: g.exp, value: v, ...(form ? { form } : {}) });
}

/** zufällige Mantisse mit `digits` gültigen Ziffern (erste Ziffer 1–9, letzte ≠ 0) */
function mantissa(rng: Rng, digits: number): number {
  let x = randInt(rng, 1, 9);
  for (let i = 1; i < digits; i++) x = x * 10 + (i === digits - 1 ? randInt(rng, 1, 9) : randInt(rng, 0, 9));
  return clean(x / 10 ** (digits - 1));
}

// wiss-gross ----------------------------------------------------------------------

const WORDS: [string, number][] = [["Tausend", 3], ["Millionen", 6], ["Milliarden", 9], ["Billionen", 12]];

function genWissGross(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const d = randInt(rng, 1, 9), k = randInt(rng, 3, 9);
    let d2 = randInt(rng, 1, 9), k2 = randInt(rng, 3, 8);
    if (d2 === d && k2 === k) k2 = k === 8 ? 7 : k + 1;
    const g = ng(d2 * 10 ** k2, { mistakes: [mk(d2 * 10 ** (k2 + 1), `Hinter der ${d2} stehen genau ${k2 === 1 ? "eine Null" : "so viele Nullen, wie der Exponent angibt"}.`), mk(d2 * 10 ** (k2 - 1), "Zähle die Nullen noch einmal: Der Exponent gibt ihre Anzahl an.")] });
    return {
      steps: [st("Schreibe in wissenschaftlicher Schreibweise bzw. als Zahl.", [
        sciLine(texNum(d * 10 ** k), d * 10 ** k),
        m`${d2} \cdot 10^{${k2}} = ${g}`,
      ], `Schreibe hinter die ${d2} so viele Nullen, wie der Exponent ${k2} angibt.`, `${fmt(d * 10 ** k)} = ${d} · 10${supText(k)}; ${d2} · 10${supText(k2)} = ${fmt(d2 * 10 ** k2)}.`,
      [wl(`${fmt(d * 10 ** k)}: hinter der ${d} stehen ${k} Nullen → ${d} · 10${supText(k)}.`), wl(`${d2} · 10${supText(k2)}: eine ${d2} mit ${k2} Nullen.`)])],
    };
  }
  if (level === 2) {
    const mant = mantissa(rng, randInt(rng, 2, 4)), k = randInt(rng, 5, 9);
    const v = clean(mant * 10 ** k);
    const [word, wk] = pick(rng, WORDS.slice(1));
    const wm = pick(rng, [1.5, 2.4, 3.6, 4.2, 7.8, 8.1, 2.05, 1.25, 12, 45, 250, 3.9, 6.7, 9.3, 15, 72]);
    const wv = clean(wm * 10 ** wk);
    const first = coin(rng);
    return {
      steps: [st("Schreibe in wissenschaftlicher Schreibweise.", first ? [sciLine(texNum(v), v), sciLine(`${texNum(wm)}\\text{ ${word}}`, wv)] : [sciLine(`${texNum(wm)}\\text{ ${word}}`, wv), sciLine(texNum(v), v)], `Bei ${fmt(wm)} ${word} zählst du die Nullen, bei ${fmt(v)} setzt du das Komma hinter die erste Ziffer.`,
      (first ? [`${fmt(v)} = ${sciText(v)}`, `${fmt(wm)} ${word} = ${fmt(wm)} · 10${supText(wk)}${wm >= 10 ? ` = ${sciText(wv)}` : ""}`] : [`${fmt(wm)} ${word} = ${fmt(wm)} · 10${supText(wk)}${wm >= 10 ? ` = ${sciText(wv)}` : ""}`, `${fmt(v)} = ${sciText(v)}`]).join("; ") + ".",
      [wl(`${fmt(v)}: Komma hinter die erste Ziffer setzen → ${fmt(sciParts(v).mant)}, das Komma ist ${sciParts(v).exp} Stellen gewandert.`), wl(`1 ${word === "Millionen" ? "Million" : word === "Milliarden" ? "Milliarde" : "Billion"} = 10${supText(wk)}; also ${fmt(wm)} · 10${supText(wk)}${wm >= 10 ? ` = ${sciText(wv)}` : ""}.`)])],
    };
  }
  // Stufe 3: fehlender Faktor bzw. Exponent
  const m1 = mantissa(rng, 3), k1 = randInt(rng, 4, 7);
  const v1 = clean(m1 * 10 ** k1);
  const g1 = ng(m1, { decimal: true, signed: true, mistakes: [mk(clean(m1 * 10), "Vor dem Komma steht nur eine Ziffer."), mk(clean(m1 * 100), "Vor dem Komma steht nur eine Ziffer.")] });
  const m2 = mantissa(rng, 2), k2 = randInt(rng, 5, 9);
  const v2 = clean(m2 * 10 ** k2);
  const digits = String(Math.round(v2)).length;
  const g2 = ng(k2, { signed: true, mistakes: [mk(digits, "Der Exponent ist nicht die Anzahl aller Ziffern, sondern um wie viele Stellen das Komma wandert.", undefined, "wiss.stellenzahl"), mk(k2 - 1, "Zähle die Stellen nach der ersten Ziffer.")] });
  const first = coin(rng);
  const t1 = `${fmt(v1)} = ${fmt(m1)} · 10${supText(k1)}`, t2 = `${fmt(v2)} = ${fmt(m2)} · 10${supText(k2)}`;
  return {
    steps: [st("Ergänze die fehlende Zahl.", first ? [m`${g1} \cdot 10^{${k1}} = ${v1}`, m`${m2} \cdot 10^{${g2}} = ${v2}`] : [m`${m2} \cdot 10^{${g2}} = ${v2}`, m`${g1} \cdot 10^{${k1}} = ${v1}`],
    `Bei ${fmt(v1)} kennst du den Exponenten ${k1}, bei ${fmt(v2)} die Zahl vor 10. Wie weit muss das Komma jeweils wandern?`, (first ? [t1, t2] : [t2, t1]).join("; ") + ".",
    [wl(`${fmt(v1)} : 10${supText(k1)} = ${fmt(m1)} – das Komma wandert ${k1} Stellen nach links.`), wl(`Von ${fmt(m2)} nach ${fmt(v2)} wandert das Komma ${k2} Stellen nach rechts.`)])],
  };
}

// wiss-klein ----------------------------------------------------------------------

const SMALL: { ctx: string; text: (v: string) => string; lo: number; hi: number; unit: string }[] = [
  { ctx: "haar", text: (v) => `Ein Haar ist etwa ${v} m dick.`, lo: 5e-5, hi: 9e-5, unit: "m" },
  { ctx: "bakterium", text: (v) => `Ein Bakterium ist etwa ${v} m lang.`, lo: 1e-6, hi: 5e-6, unit: "m" },
  { ctx: "pollen", text: (v) => `Ein Pollenkorn hat einen Durchmesser von etwa ${v} m.`, lo: 2e-5, hi: 6e-5, unit: "m" },
  { ctx: "blut", text: (v) => `Ein rotes Blutkörperchen hat einen Durchmesser von etwa ${v} m.`, lo: 7e-6, hi: 8e-6, unit: "m" },
  { ctx: "virus", text: (v) => `Ein Grippevirus hat einen Durchmesser von etwa ${v} m.`, lo: 8e-8, hi: 1.2e-7, unit: "m" },
  { ctx: "muecke", text: (v) => `Eine Mücke wiegt etwa ${v} kg.`, lo: 2e-6, hi: 3e-6, unit: "kg" },
  { ctx: "sandkorn", text: (v) => `Ein Sandkorn wiegt etwa ${v} kg.`, lo: 5e-7, hi: 9e-7, unit: "kg" },
  { ctx: "papier", text: (v) => `Ein Blatt Druckerpapier ist etwa ${v} m dick.`, lo: 9e-5, hi: 1.1e-4, unit: "m" },
  { ctx: "regentropfen", text: (v) => `Ein kleiner Regentropfen wiegt etwa ${v} kg.`, lo: 1e-6, hi: 5e-6, unit: "kg" },
];

function genWissKlein(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const d = pick(rng, [1, 1, 2, 3, 5, 7, 4, 8]), k = randInt(rng, 1, 5);
    const v = clean(d * 10 ** -k);
    let k2 = randInt(rng, 1, 5);
    if (k2 === k) k2 = k === 5 ? 4 : k + 1;
    const kEx = k2 === 3 ? 2 : 3;
    const g = ng(clean(10 ** -k2), { decimal: true, mistakes: [mk(clean(10 ** -(k2 + 1)), "Eine Null zu viel. Bei 10⁻ⁿ steht die 1 an der n-ten Stelle nach dem Komma."), mk(clean(10 ** -(k2 - 1)), "Eine Null zu wenig. Bei 10⁻ⁿ steht die 1 an der n-ten Stelle nach dem Komma."), mk(-(10 ** k2), "Ein negativer Exponent macht die Zahl nicht negativ, sondern klein.")] });
    return {
      steps: [st("Schreibe als Zehnerpotenz bzw. als Dezimalzahl.", [
        sciLine(texNum(v), v),
        m`10^{-${k2}} = ${g}`,
      ], `Bei ${fmt(v)} wandert das Komma bis hinter die erste Ziffer ungleich 0. Die Hochzahl von 10${supText(-k2)} sagt, die wievielte Stelle nach dem Komma die 1 ist.`, `${fmt(v)} = ${sciText(v)}; 10${supText(-k2)} = ${fmt(10 ** -k2)}.`,
      [wl(`Bei ${fmt(v)} wandert das Komma ${k} Stellen nach rechts → Exponent −${k}.`), wl(`10${supText(-k2)} = 1 : 10${supText(k2)} = ${fmt(10 ** -k2)}.`)],
      `Beispiel: Bei 10${supText(-kEx)} steht die 1 an der ${kEx}. Stelle nach dem Komma, das ist ${fmt(10 ** -kEx)}. Welche Stelle gehört zu 10${supText(-k2)}?`)],
    };
  }
  if (level === 2) {
    const m1 = mantissa(rng, randInt(rng, 2, 3)), k1 = randInt(rng, 3, 7);
    const v1 = clean(m1 * 10 ** -k1);
    const m2 = mantissa(rng, 2), k2 = randInt(rng, 2, 6);
    const v2 = clean(m2 * 10 ** -k2);
    const g = ng(v2, { decimal: true, mistakes: [mk(clean(m2 * 10 ** -(k2 + 1)), "Das Komma ist eine Stelle zu weit gewandert."), mk(clean(m2 * 10 ** -(k2 - 1)), "Das Komma ist eine Stelle zu wenig gewandert.")] });
    return {
      steps: [st("Schreibe als Zehnerpotenz bzw. als Dezimalzahl.", [
        sciLine(texNum(v1), v1),
        m`${tsciRaw(m2, -k2)} = ${g}`,
      ], `Bei ${fmt(m2)} · 10${supText(-k2)} wandert das Komma ${k2} Stellen nach links.`, `${fmt(v1)} = ${sciText(v1)}; ${fmt(m2)} · 10${supText(-k2)} = ${fmt(v2)}.`,
      [wl(`${fmt(v1)}: Komma ${k1} Stellen nach rechts bis hinter die erste Ziffer ungleich 0 → ${fmt(m1)} · 10${supText(-k1)}.`), wl(`${fmt(m2)} · 10${supText(-k2)}: Komma ${k2} Stellen nach links → ${fmt(v2)}.`)])],
    };
  }
  const c = pick(rng, SMALL);
  const raw = c.lo + rng() * (c.hi - c.lo);
  let { exp } = sciParts(raw);
  let mant = clean(Math.round(raw / 10 ** exp * 10) / 10);
  // auf 10,0 gerundet → neu normieren
  if (mant >= 10) { mant = clean(mant / 10); exp += 1; }
  const v = clean(mant * 10 ** exp);
  const gk = ng(-exp, { signed: true, mistakes: [mk(exp, "Gefragt ist die Anzahl der Stellen, also eine positive Zahl."), mk(-exp + 1, "Zähle bis hinter die erste Ziffer, die nicht 0 ist.")] });
  return {
    context: `klein: ${c.ctx}`,
    intro: [tx(c.text(fmt(v)))],
    steps: [st("Schreibe die Größe in wissenschaftlicher Schreibweise und begründe den Exponenten.", [
      sciLine(`${texNum(v)}\\,\\text{${c.unit}}`, v),
      tx("Das Komma wandert um ", gk, " Stellen nach rechts."),
    ], `In ${fmt(v)} ${c.unit} suchst du die erste Ziffer ungleich 0. Zähle von dort bis zum Komma.`, `${fmt(v)} ${c.unit} = ${sciText(v)} ${c.unit}; das Komma wandert ${-exp} Stellen nach rechts, deshalb ist der Exponent ${nt(exp)}.`,
    [wl(`Erste Ziffer ungleich 0 ist die ${String(mant)[0]}.`), wl(`Das Komma wandert ${-exp} Stellen nach rechts: Faktor ${fmt(mant)}, Exponent −${-exp}.`)])],
  };
}

// wiss-normieren ------------------------------------------------------------------

function genNormieren(level: Level, rng: Rng): Draft {
  const make = (m0: number, k: number) => {
    const v = clean(m0 * 10 ** k);
    return { tex: tsciRaw(m0, k), v, mant: m0, exp: k };
  };
  let items: { tex: string; v: number; mant?: number; exp?: number }[] = [];
  let level3Hint = "";
  if (level === 1) {
    items = [make(randInt(rng, 11, 99) * (coin(rng, 0.2) ? 10 : 1), randInt(rng, 2, 6)), make(randInt(rng, 11, 99), randInt(rng, 2, 5))];
  } else if (level === 2) {
    items = [make(clean(randInt(rng, 1, 9) / 10), randInt(rng, 3, 7)), make(randInt(rng, 11, 99), -randInt(rng, 2, 6))];
    if (coin(rng)) items[1] = make(clean(randInt(rng, 1, 9) / 100 + (coin(rng) ? 0 : randInt(rng, 1, 9) / 1000)), -randInt(rng, 1, 4));
  } else {
    // nur Produkte, die noch normiert werden müssen (≥ 10 oder < 1)
    const [a, b] = pick(rng, [[4, 5], [2, 5], [5, 6], [8, 5], [2.5, 4], [5, 5], [6, 7], [8, 7], [3, 9], [0.2, 3], [7, 8], [9, 4], [0.4, 2], [0.5, 1.2]] as [number, number][]);
    const k = randInt(rng, 2, 9) * (coin(rng, 0.35) ? -1 : 1);
    const v = clean(a * b * 10 ** k);
    const [c, d] = pick(rng, [[3, 4], [6, 5], [2, 0.3], [5, 0.02], [12, 3], [0.3, 0.5], [7, 6], [0.2, 0.4]] as [number, number][]);
    const k2 = randInt(rng, 2, 8) * (coin(rng, 0.4) ? -1 : 1);
    items = [{ tex: `${texNum(a)} \\cdot ${texNum(b)} \\cdot 10^{${texNum(k)}}`, v }, { tex: `${texNum(c)} \\cdot 10^{${texNum(k2)}} \\cdot ${texNum(d)}`, v: clean(c * d * 10 ** k2) }];
    level3Hint = `Multipliziere ${fmt(a)} · ${fmt(b)} und ${fmt(c)} · ${fmt(d)} zuerst aus.`;
  }
  return {
    steps: [st("Bringe in die Normform: vor dem Komma genau eine Ziffer von 1 bis 9.", items.map((it) => sciLine(it.tex, it.v, {}, "error")),
      level === 3 ? level3Hint : `Um wie viele Stellen musst du das Komma in ${fmt(items[0].mant ?? 1)} · 10${supText(items[0].exp ?? 2)} verschieben, bis vorne eine Ziffer von 1 bis 9 steht?`,
      items.map((it) => `${it.tex.replace(/\\cdot/g, "·").replace(/\{,\}/g, ",").replace(/10\^\{(-?\d+)\}/g, (_, e: string) => "10" + supText(Number(e)))} = ${sciText(it.v)}`).join("; ") + ".",
      [wl("Faktor vorne durch 10 → Exponent + 1; Faktor mal 10 → Exponent − 1."), ...(level === 3 ? [wl("Zuerst die Zahlen vorne multiplizieren, dann normieren.")] : [])])],
  };
}

// wiss-ordnen ---------------------------------------------------------------------

function genOrdnen(level: Level, rng: Rng): Draft {
  const items: { text: string; key: number; mant: number; exp: number }[] = [];
  const used = new Set<number>();
  const add = (mant: number, exp: number) => {
    const key = clean(mant * 10 ** exp);
    if (used.has(key)) return;
    used.add(key);
    items.push({ text: `$${tsciRaw(mant, exp)}$`, key, mant, exp });
  };
  if (level === 1) {
    const exps = sample(rng, [2, 3, 4, 5, 6, 7, 8, 9], 4);
    for (const e of exps) add(mantissa(rng, 2), e);
  } else if (level === 2) {
    const e = randInt(rng, 3, 8);
    for (let i = 0; items.length < 3 && i < 20; i++) add(mantissa(rng, 2), e);
    // eine nicht normierte Zahl, die zwischen die anderen fällt
    const target = items[randInt(rng, 0, 2)].key * (coin(rng) ? 1.3 : 0.8);
    const big = Math.round(target / 10 ** (e - 1));
    add(big, e - 1);
  } else {
    const negs = randInt(rng, 1, 2);
    for (let i = 0; items.length < 4 && i < 40; i++) {
      const neg = items.filter((x) => x.key < 0).length < negs;
      add(mantissa(rng, 2) * (neg ? -1 : 1), randInt(rng, -6, 5) || -1);
    }
  }
  const content = sortContent(rng, items.map((it) => ({ text: it.text, key: it.key })), true);
  if (content.t === "sort") {
    // typischer Fehler: nur nach dem Exponenten bzw. nur nach dem Faktor sortiert
    const naive = [...content.items.keys()].sort((a, b) => {
      const A = items.find((x) => x.text === content.items[a])!, B = items.find((x) => x.text === content.items[b])!;
      return level === 2 ? A.mant - B.mant : A.exp - B.exp || A.mant - B.mant;
    });
    if (naive.join() !== content.answer.join()) content.mistakes = [{ order: naive, message: level === 2 ? "Achte auf die Zahl, die nicht in Normform ist – normiere sie zuerst." : items.filter((x) => x.key < 0).length > 1 ? "Bei zwei negativen Zahlen ist die mit dem größeren Betrag die kleinere." : "Eine negative Zahl ist kleiner als jede positive." }];
  }
  return {
    steps: [st("Ordne der Größe nach – die kleinste Zahl zuerst.", [content],
      level === 3 ? `Beginne bei ${fmt(items[0].mant)} · 10${supText(items[0].exp)}: erst das Vorzeichen, dann der Exponent, dann der Faktor.` : level === 2 ? `Vergleiche ${fmt(items[0].mant)} · 10${supText(items[0].exp)} mit den anderen. Eine Zahl musst du erst normieren.` : `Bei der Normform entscheidet zuerst der Exponent, zum Beispiel ${items[0].exp} bei ${fmt(items[0].mant)} · 10${supText(items[0].exp)}.`,
      [...items].sort((a, b) => a.key - b.key).map((it) => it.text.replace(/\$/g, "").replace(/\\cdot/g, "·").replace(/\{,\}/g, ",").replace(/10\^\{(-?\d+)\}/g, (_, e: string) => "10" + supText(Number(e))).replace(/^-/, "−")).join(" < "),
      [wl("In Normform: größerer Exponent → größere Zahl (bei positiven Zahlen)."), wl("Bei gleichem Exponenten vergleicht man die Faktoren.")])],
  };
}

// wiss-vorsilben ------------------------------------------------------------------

const PREFIX: Record<string, [string, number]> = { T: ["Tera", 12], G: ["Giga", 9], M: ["Mega", 6], k: ["Kilo", 3], m: ["Milli", -3], "µ": ["Mikro", -6], n: ["Nano", -9] };
const UNIT_CTX: { u: string; ctx: string; prefixes: string[] }[] = [
  { u: "m", ctx: "laenge", prefixes: ["k", "m", "µ", "n"] },
  { u: "g", ctx: "masse", prefixes: ["k", "m", "µ"] },
  { u: "W", ctx: "leistung", prefixes: ["k", "M", "G", "m"] },
  { u: "B", ctx: "speicher", prefixes: ["k", "M", "G", "T"] },
  { u: "s", ctx: "zeit", prefixes: ["m", "µ", "n"] },
  { u: "Hz", ctx: "frequenz", prefixes: ["k", "M", "G"] },
  { u: "J", ctx: "energie", prefixes: ["k", "M"] },
  { u: "V", ctx: "spannung", prefixes: ["k", "m", "µ"] },
];

/** sinnvolle Umrechnungen zwischen zwei Vorsilben (Stufe 3) */
const PREFIX_PAIRS: [string, string, string, string][] = [
  ["G", "k", "B", "speicher"], ["T", "G", "B", "speicher"], ["M", "k", "B", "speicher"], ["µ", "n", "s", "zeit"], ["m", "µ", "s", "zeit"],
  ["M", "k", "J", "energie"], ["m", "µ", "m", "laenge"], ["µ", "n", "m", "laenge"], ["G", "M", "Hz", "frequenz"], ["M", "k", "W", "leistung"],
  ["m", "µ", "g", "masse"], ["k", "m", "V", "spannung"],
];

function genVorsilben(level: Level, rng: Rng): Draft {
  const L2 = ["µ", "n", "G", "T"];
  const ctxs = level === 3
    ? (() => { const a = pick(rng, PREFIX_PAIRS); const b = pick(rng, PREFIX_PAIRS.filter((x) => x[3] !== a[3])); return [a, b].map((x) => ({ ...UNIT_CTX.find((c) => c.u === x[2])!, pair: x })); })()
    : sample(rng, UNIT_CTX.filter((c) => level === 1 || c.prefixes.some((p) => L2.includes(p))), 2).map((c) => ({ ...c, pair: null as [string, string, string, string] | null }));
  const lines: MathContent[] = [];
  const expl: string[] = [];
  const work: WorkedLine[] = [];
  const used: string[] = [];
  let firstTxt = "";
  let first0 = { p: "", u: "", e: 0, val: 0 };
  for (const c of ctxs) {
    const basePool = c.prefixes.filter((p) => (level === 1 ? ["k", "M", "m"].includes(p) : L2.includes(p)));
    const allowed = basePool.length ? basePool : c.prefixes;
    const fresh = allowed.filter((p) => !used.includes(PREFIX[p][0]));
    const p = c.pair ? c.pair[0] : pick(rng, fresh.length ? fresh : allowed);
    const [name, e] = PREFIX[p];
    if (!used.includes(name)) used.push(name);
    if (level <= 2) {
      const val = level === 1 ? pick(rng, e >= 6 ? [2, 3, 4, 5, 1.5, 2.5] : [2, 3, 4, 5, 7, 8, 12, 25, 40, 250, 1.5, 2.5, 0.5, 0.2]) : pick(rng, [3, 4, 5, 12, 40, 250, 400, 1.5, 2.5, 7.5, 65]);
      const v = clean(val * 10 ** e);
      if (!firstTxt) { firstTxt = `${fmt(val)} ${p}${c.u}`; first0 = { p, u: c.u, e, val }; }
      if (level === 1) {
        const g = ng(v, { decimal: true, mistakes: [mk(clean(val * 10 ** -e), `${name} bedeutet 10${supText(e)} – ${e > 0 ? "die Zahl wird größer" : "die Zahl wird kleiner"}.`, undefined, "einheit.richtung"), mk(clean(val * 10 ** (e > 0 ? e - 1 : e + 1)), `${name} steht für ${fmt(10 ** e)}.`)] });
        lines.push(m`${val}\,\text{${p}${c.u}} = ${g}\,\text{${c.u}}`);
      } else {
        const node = sciLine(`${texNum(val)}\\,\\text{${p}${c.u}}`, v);
        node.tex += `\\,\\text{${c.u}}`;
        lines.push(node);
      }
      const fin = level === 1 ? fmt(v) : sciText(v);
      const mid = `${fmt(val)} · 10${supText(e)}`;
      expl.push(`${fmt(val)} ${p}${c.u} = ${mid} ${c.u}${fin === mid ? "" : ` = ${fin} ${c.u}`}`);
      work.push(wl(`${name} (${p}) = 10${supText(e)}.`));
    } else {
      // zwischen zwei Vorsilben
      const q = c.pair![1];
      const e2 = PREFIX[q][1];
      const val = pick(rng, [2.5, 0.3, 4, 1.2, 0.8, 15, 7, 0.05, 3.6, 120]);
      const v = clean(val * 10 ** (e - e2));
      if (!firstTxt) { firstTxt = `${fmt(val)} ${p}${c.u}`; first0 = { p, u: c.u, e, val }; }
      const node = sciLine(`${texNum(val)}\\,\\text{${p}${c.u}}`, v);
      node.tex += `\\,\\text{${q}${c.u}}`;
      lines.push(node);
      const mid = `${fmt(val)} · 10${supText(e - e2)}`;
      expl.push(`${fmt(val)} ${p}${c.u} = ${fmt(val)} · 10${supText(e)} ${c.u} = ${mid} ${q}${c.u}${sciText(v) === mid ? "" : ` = ${sciText(v)} ${q}${c.u}`}`);
      work.push(wl(`${PREFIX[p][0]} = 10${supText(e)}, ${PREFIX[q][0]} = 10${supText(e2)}: Unterschied 10${supText(e - e2)}.`));
    }
  }
  const f0 = first0;
  const f0name = PREFIX[f0.p][0];
  const f0q = ctxs[0].pair ? ctxs[0].pair[1] : "";
  const f0e2 = f0q ? PREFIX[f0q][1] : 0;
  const vorHint = level === 3
    ? `Das „${f0.p}“ in ${firstTxt} steht für ${f0name} = 10${supText(f0.e)}, das „${f0q}“ in der Zieleinheit für ${PREFIX[f0q][0]} = 10${supText(f0e2)}. Rechne zuerst in ${f0.u}, dann in ${f0q}${f0.u}.`
    : level === 2
      ? `Das „${f0.p}“ in ${firstTxt} steht für ${f0name} = 10${supText(f0.e)}. Setze diesen Faktor für „${f0.p}“ ein und achte darauf, dass die Zahl davor zwischen 1 und 10 liegt.`
      : `Das „${f0.p}“ in ${firstTxt} steht für ${f0name} = 10${supText(f0.e)}. Wird die Zahl in ${f0.u} dadurch größer oder kleiner als ${fmt(f0.val)}?`;
  const vorRetry = level === 3
    ? `Zuerst ${firstTxt} = ${fmt(f0.val)} · 10${supText(f0.e)} ${f0.u}. Wie viele ${f0q}${f0.u} sind 1 ${f0.u}?`
    : level === 2
      ? `Liegt ${fmt(f0.val)} zwischen 1 und 10? Wenn nicht, verschiebe das Komma und passe den Exponenten an.`
      : `Das Komma wandert um ${Math.abs(f0.e)} Stellen nach ${f0.e > 0 ? "rechts" : "links"}. Fehlende Stellen füllst du mit Nullen auf.`;
  return {
    context: `vorsilben: ${ctxs.map((c) => c.ctx).join("+")}`,
    steps: [st(level === 1 ? "Rechne in die Einheit ohne Vorsilbe um." : level === 2 ? "Rechne in die Einheit ohne Vorsilbe um und schreibe in wissenschaftlicher Schreibweise." : "Rechne in die neue Einheit um und schreibe in wissenschaftlicher Schreibweise.", lines,
      vorHint, expl.join("; ") + ".",
      [...work, wl("Vorsilben: Tera 10¹², Giga 10⁹, Mega 10⁶, Kilo 10³, Milli 10⁻³, Mikro 10⁻⁶, Nano 10⁻⁹ (auch bei Byte: 1 kB = 1000 Byte).")], vorRetry)],
  };
}

// wiss-rechnen --------------------------------------------------------------------

function genWissRechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [a, b] = pick(rng, [[2, 4], [3, 3], [2, 3], [4, 2], [1.5, 4], [2, 2.5], [3, 2], [1.2, 5], [2, 4.5], [5, 1.5], [1.1, 7], [2.5, 3], [4, 5], [5, 6], [2, 5], [8, 3]] as [number, number][]);
    const e1 = randInt(rng, 2, 9), e2 = randInt(rng, 2, 9);
    const sum = ng(e1 + e2, { mistakes: [mk(e1 * e2, "Beim Multiplizieren von Zehnerpotenzen werden die Exponenten addiert.", undefined, "potgesetz.mal-statt-plus")] });
    const r = sciGaps(clean(a * b * 10 ** (e1 + e2)));
    return {
      steps: [st("Multipliziere. Schreibe das Ergebnis in Normform.", [
        grp(m`\left(${tsciRaw(a, e1)}\right) \cdot \left(${tsciRaw(b, e2)}\right) = \left(${a} \cdot ${b}\right) \cdot 10^{${sum}} = ${r.mant} \cdot 10^{${r.exp}}`, { kind: "sci", mant: r.mant, exp: r.exp, value: r.value }),
      ], `Nimm dir ${fmt(a)} · ${fmt(b)} und 10${supText(e1)} · 10${supText(e2)} getrennt vor.`, `(${fmt(a)} · ${fmt(b)}) · 10${supText(e1 + e2)} = ${fmt(a * b)} · 10${supText(e1 + e2)}${a * b >= 10 ? ` = ${sciText(r.value)}` : ""}.`,
      [wl(`${fmt(a)} · ${fmt(b)} = ${fmt(clean(a * b))}.`), wl(`10${supText(e1)} · 10${supText(e2)} = 10${supText(e1 + e2)} (Exponenten addieren).`), ...(a * b >= 10 ? [wl(`${fmt(clean(a * b))} ist größer als 10: normieren.`)] : [])])],
    };
  }
  if (level === 2) {
    const div = coin(rng, 0.6);
    const [a, b] = div ? pick(rng, [[8, 2], [9, 3], [6, 3], [3, 6], [2, 8], [4.8, 1.6], [7.5, 2.5], [1.2, 4], [6.4, 8], [2, 5], [1.5, 3], [9, 4.5]] as [number, number][]) : pick(rng, [[4, 5], [6, 3], [2.5, 8], [1.5, 6], [5, 5], [3, 7]] as [number, number][]);
    const e1 = randInt(rng, -8, 9) || -2, e2 = randInt(rng, -8, 9) || 3;
    const eRes = div ? e1 - e2 : e1 + e2;
    const sum = ng(eRes, { signed: true, mistakes: div ? [mk(e1 + e2, "Beim Dividieren werden die Exponenten subtrahiert.", undefined, "potgesetz.plus-statt-minus"), mk(e2 - e1, "Reihenfolge: Exponent oben minus Exponent unten.")] : [mk(e1 - e2, "Beim Multiplizieren werden die Exponenten addiert."), mk(e1 * e2, "Exponenten addieren, nicht multiplizieren.")] });
    const v = clean((div ? a / b : a * b) * 10 ** eRes);
    const r = sciGaps(v);
    const op = div ? ":" : "\\cdot";
    return {
      steps: [st(`${div ? "Dividiere" : "Multipliziere"}. Schreibe das Ergebnis in Normform.`, [
        grp(m`\left(${tsciRaw(a, e1)}\right) ${op} \left(${tsciRaw(b, e2)}\right) = \left(${a} ${op} ${b}\right) \cdot 10^{${sum}} = ${r.mant} \cdot 10^{${r.exp}}`, { kind: "sci", mant: r.mant, exp: r.exp, value: r.value }),
      ], `Rechne ${fmt(a)} ${div ? ":" : "·"} ${fmt(b)} zuerst und behandle die Zehnerpotenzen getrennt.`,
      `(${fmt(a)} ${div ? ":" : "·"} ${fmt(b)}) · 10${supText(eRes)} = ${fmt(clean(div ? a / b : a * b))} · 10${supText(eRes)}${(div ? a / b : a * b) >= 1 && (div ? a / b : a * b) < 10 ? "" : ` = ${sciText(v)}`}.`,
      [wl(`${fmt(a)} ${div ? ":" : "·"} ${fmt(b)} = ${fmt(clean(div ? a / b : a * b))}.`), wl(`Exponent: ${nt(e1)} ${div ? "−" : "+"} ${e2 < 0 ? `(${nt(e2)})` : e2} = ${nt(eRes)}.`)])],
    };
  }
  // Stufe 3: Summe/Differenz
  const e2 = randInt(rng, 3, 9) * (coin(rng, 0.3) ? -1 : 1);
  const e1 = e2 - randInt(rng, 1, 2);
  const a = mantissa(rng, 2), b = randInt(rng, 1, 9);
  const minus = coin(rng, 0.35);
  const shifted = clean(b * 10 ** (e1 - e2));
  const total = clean(minus ? a - shifted : a + shifted);
  // gelegentlich muss die Summe nachnormiert werden (z. B. 8,5 + 3 = 11,5)
  if (total < 1 || total >= 100 || (total >= 10 && minus)) return genWissRechnen(3, rng);
  const gs = ng(shifted, { decimal: true, mistakes: [mk(b, "Zuerst die Zahl auf denselben Exponenten bringen: der Faktor wird dabei kleiner.")] });
  const r = sciGaps(clean(total * 10 ** e2));
  r.exp.mistakes = [mk(e1 + e2, "Beim Addieren bleibt der Exponent gleich – nur beim Multiplizieren wird addiert.")];
  const opT = minus ? "-" : "+";
  return {
    steps: [st(`${minus ? "Subtrahiere" : "Addiere"}. Bringe dazu zuerst beide Zahlen auf denselben Exponenten.`, [
      grp(m`${tsciRaw(a, e2)} ${opT} ${tsciRaw(b, e1)} = ${tsciRaw(a, e2)} ${opT} ${gs} \cdot 10^{${e2}} = ${r.mant} \cdot 10^{${r.exp}}`, { kind: "sci", mant: r.mant, exp: r.exp, value: r.value }),
    ], `Bringe ${fmt(b)} · 10${supText(e1)} auf denselben Exponenten wie ${fmt(a)} · 10${supText(e2)}.`,
    `${fmt(b)} · 10${supText(e1)} = ${fmt(shifted)} · 10${supText(e2)}; ${fmt(a)} ${minus ? "−" : "+"} ${fmt(shifted)} = ${fmt(total)}, also ${total >= 10 ? `${fmt(total)} · 10${supText(e2)} = ` : ""}${sciText(r.value)}.`,
    [wl(`${fmt(b)} · 10${supText(e1)} = ${fmt(shifted)} · 10${supText(e2)}.`), wl(`Faktoren ${minus ? "subtrahieren" : "addieren"}: ${fmt(a)} ${minus ? "−" : "+"} ${fmt(shifted)} = ${fmt(total)}.`)])],
  };
}

// wiss-anzeige --------------------------------------------------------------------

function display(mant: number, exp: number, style: number): string {
  const ms = String(mant);
  return style === 0 ? `${ms}E${exp}` : style === 1 ? `${ms}E${exp < 0 ? "-" : ""}${String(Math.abs(exp)).padStart(2, "0")}` : `${ms} ×10^${exp}`;
}

function genAnzeige(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const lines: Content[] = [];
    const expl: string[] = [];
    let firstShown = "";
    const exps = level === 1 ? [randInt(rng, 5, 15), randInt(rng, 6, 20)] : [-randInt(rng, 3, 12), -randInt(rng, 2, 6)];
    exps.forEach((e, i) => {
      const mant = mantissa(rng, randInt(rng, 2, 4));
      const v = clean(mant * 10 ** e);
      const shown = display(mant, e, randInt(rng, 0, 2));
      if (!firstShown) firstShown = shown;
      if (level === 2 && i === 1) {
        const g = ng(v, { decimal: true, mistakes: [mk(clean(mant * 10 ** -e), "Das Minus im Exponenten bedeutet: Komma nach links, die Zahl wird klein."), mk(-v, "Das Minus gehört zum Exponenten – die Zahl selbst ist positiv.")] });
        lines.push(tx(`Anzeige „${shown}“: Als Dezimalzahl ist das `, g, "."));
      } else {
        const gg = sciGaps(v);
        lines.push(tx(`Anzeige „${shown}“:`));
        lines.push(grp(m`${gg.mant} \cdot 10^{${gg.exp}}`, { kind: "sci", mant: gg.mant, exp: gg.exp, value: v }));
      }
      expl.push(`„${shown}“ = ${sciText(v)}${level === 2 && i === 1 ? ` = ${fmt(v)}` : ""}`);
    });
    const sepOf = (t: string) => (t.includes("E") ? "dem E" : "„×10^“");
    const shownHint = `Lies „${firstShown}“ in zwei Teilen: Was steht vor ${sepOf(firstShown)}, was dahinter? Der Punkt ist ein Dezimalkomma.${level === 2 ? " Ein Minus gehört zum Exponenten." : ""}`;
    const shownRetry = level === 2
      ? "Beispiel mit anderen Zahlen: „7.1E-3“ heißt 7,1 · 10⁻³, als Dezimalzahl 0,0071."
      : "Beispiel mit anderen Zahlen: „2.5E4“ und „2.5 ×10^4“ heißen beide 2,5 · 10⁴.";
    return {
      steps: [st("Ein Taschenrechner zeigt diese Ergebnisse an. Schreibe sie mathematisch.", lines,
        shownHint, expl.join("; ") + ".",
        [wl("„E“ steht für „mal 10 hoch“."), wl("Ein negativer Exponent heißt: Das Komma wandert nach links.")], shownRetry)],
    };
  }
  // Stufe 3: Anzeige mit vielen Stellen deuten, Faktor auf Hundertstel runden
  const tasks = [
    { a: randInt(rng, 12, 98) * 1000 + randInt(rng, 101, 999), b: randInt(rng, 2100, 9800) * 100 + randInt(rng, 11, 99), op: "·" },
    { a: randInt(rng, 2, 9) + randInt(rng, 11, 99) / 100, b: randInt(rng, 120, 980) * 1000 + randInt(rng, 101, 999), op: ":" },
  ];
  const lines: Content[] = [];
  const expl: string[] = [];
  tasks.forEach((t, i) => {
    const v = t.op === "·" ? t.a * t.b : t.a / t.b;
    const { mant, exp } = sciParts(v);
    const shown = `${mant.toPrecision(10).replace(/\.?0+$/, "")}E${exp}`;
    const g = sciGaps(v, { round: 2 });
    if (i === 0) {
      // Plausibilität: Welche von zwei Anzeigen passt zum Überschlag?
      const other = `${mant.toPrecision(10).replace(/\.?0+$/, "")}E${exp + (coin(rng) ? 1 : -1)}`;
      const opts = coin(rng) ? [shown, other] : [other, shown];
      lines.push(tx(`$${texNum(t.a)} \\cdot ${texNum(t.b)}$: Welche Anzeige ist plausibel? `, sel(opts.map((o) => `„${o}“`), opts.indexOf(shown), [{ option: opts.indexOf(other), message: "Überschlage mit gerundeten Zahlen: Wie viele Stellen hat das Ergebnis?" }])));
      lines.push(grp(m`\approx ${g.mant} \cdot 10^{${g.exp}}`, { kind: "sci", mant: g.mant, exp: g.exp, value: v }));
      expl.push(`Überschlag ${fmt(Number(t.a.toPrecision(1)))} · ${fmt(Number(t.b.toPrecision(1)))} = ${sciText(Number(t.a.toPrecision(1)) * Number(t.b.toPrecision(1)))}, also „${shown}“ ≈ ${(Math.round(mant * 100) / 100).toFixed(2).replace(".", ",")} · 10${supText(exp)}`);
      return;
    }
    lines.push(tx(`$${texNum(t.a)} ${t.op === "·" ? "\\cdot" : ":"} ${texNum(t.b)}$ – Anzeige „${shown}“:`));
    lines.push(grp(m`\approx ${g.mant} \cdot 10^{${g.exp}}`, { kind: "sci", mant: g.mant, exp: g.exp, value: v }));
    expl.push(`„${shown}“ ≈ ${(Math.round(mant * 100) / 100).toFixed(2).replace(".", ",")} · 10${supText(exp)}`);
  });
  return {
    steps: [st("Beurteile die Anzeigen und schreibe das Ergebnis mit dem Faktor auf Hundertstel gerundet.", lines,
      `Runde ${fmt(tasks[0].a)} und ${fmt(tasks[0].b)} auf je eine Ziffer und rechne damit, bei ${fmt(tasks[1].a)} : ${fmt(tasks[1].b)} genauso. Wie viele Stellen hat das Ergebnis ungefähr?`, expl.join("; ") + ".",
      [wl("Die Ziffern vor „E“ sind der Faktor, die Zahl nach „E“ der Exponent."), wl("Beim Runden entscheidet die dritte Nachkommastelle des Faktors.")],
      `Zum Beispiel ${fmt(Number(tasks[0].a.toPrecision(1)))} · ${fmt(Number(tasks[0].b.toPrecision(1)))} und ${fmt(Number(tasks[1].a.toPrecision(1)))} : ${fmt(Number(tasks[1].b.toPrecision(1)))}. Schreibe die gerundeten Zahlen als Zahl mal Zehnerpotenz, bevor du rechnest.`)],
  };
}

// wiss-sachaufgaben ---------------------------------------------------------------

interface SciTask { ctx: string; intro: string; q: string; v: number; unit: string; expl: string; h?: string; h2?: string }

function sciTasks(level: Level, rng: Rng): SciTask[] {
  const r = (lo: number, hi: number, d = 1) => clean(Math.round((lo + rng() * (hi - lo)) * 10 ** d) / 10 ** d);
  if (level === 1) {
    const n1 = r(1.5, 9.5), m1 = r(2.8, 3.2);
    const n2 = r(2, 9), m2 = r(1.5, 3);
    const n3 = r(1.1, 9.9), m3 = r(5, 9);
    const n4 = r(1, 8), m4 = r(1.2, 2.2);
    const n5 = r(4.5, 6), m5 = r(4, 5.5);
    const n6 = r(1.2, 1.5), m6 = r(3, 4.5);
    const n7 = r(2, 9), m7 = r(1, 1.2);
    const n8 = r(1.5, 4.5), m8 = r(2, 5);
    return [
      { ctx: "wasser", intro: `Ein Wassermolekül hat eine Masse von etwa $${tsciRaw(m1, -26)}$ kg. Ein Wassertropfen enthält etwa $${tsciRaw(n1, 21)}$ Moleküle.`, q: "Berechne die Masse des Tropfens in kg.", v: n1 * 1e21 * m1 * 1e-26, unit: "kg", expl: `${fmt(n1)} · 10²¹ · ${fmt(m1)} · 10⁻²⁶` },
      { ctx: "ameisen", intro: `Man schätzt, dass auf der Erde etwa $${tsciRaw(n2, 15)}$ Ameisen leben. Eine Ameise wiegt im Mittel etwa $${tsciRaw(m2, -6)}$ kg.`, q: "Berechne die Masse aller Ameisen in kg.", v: n2 * 1e15 * m2 * 1e-6, unit: "kg", expl: `${fmt(n2)} · 10¹⁵ · ${fmt(m2)} · 10⁻⁶` },
      { ctx: "blut", intro: `In einem Mikroliter Blut sind etwa $${tsciRaw(m5, 6)}$ rote Blutkörperchen. Ein Erwachsener hat etwa $${tsciRaw(n5, 6)}$ Mikroliter Blut.`, q: "Berechne die Anzahl der roten Blutkörperchen.", v: m5 * 1e6 * n5 * 1e6, unit: "", expl: `${fmt(m5)} · 10⁶ · ${fmt(n5)} · 10⁶` },
      { ctx: "sand", intro: `Ein Sandkorn wiegt etwa $${tsciRaw(m3, -7)}$ kg. In einem Sandkasten liegen etwa $${tsciRaw(n3, 8)}$ Sandkörner.`, q: "Berechne die Masse des Sandes in kg.", v: n3 * 1e8 * m3 * 1e-7, unit: "kg", expl: `${fmt(n3)} · 10⁸ · ${fmt(m3)} · 10⁻⁷` },
      { ctx: "reis", intro: `Ein Reiskorn wiegt etwa $${tsciRaw(m4, -5)}$ kg. Ein Lager enthält etwa $${tsciRaw(n4, 9)}$ Reiskörner.`, q: "Berechne die Masse des Reises in kg.", v: n4 * 1e9 * m4 * 1e-5, unit: "kg", expl: `${fmt(n4)} · 10⁹ · ${fmt(m4)} · 10⁻⁵` },
      { ctx: "haare", intro: `Ein Mensch hat etwa $${tsciRaw(n6, 5)}$ Kopfhaare. Jedes Haar wächst am Tag etwa $${tsciRaw(m6, -4)}$ m.`, q: "Um wie viele Meter wachsen alle Kopfhaare zusammen an einem Tag?", v: n6 * 1e5 * m6 * 1e-4, unit: "m", expl: `${fmt(n6)} · 10⁵ · ${fmt(m6)} · 10⁻⁴` },
      { ctx: "papierstapel", intro: `Ein Blatt Papier ist etwa $${tsciRaw(m7, -4)}$ m dick. In einer Druckerei liegen $${tsciRaw(n7, 5)}$ Blätter aufeinander.`, q: "Wie hoch ist der Stapel in Metern?", v: m7 * 1e-4 * n7 * 1e5, unit: "m", expl: `${fmt(n7)} · 10⁵ · ${fmt(m7)} · 10⁻⁴` },
      { ctx: "regen", intro: `Ein Regentropfen wiegt etwa $${tsciRaw(m8, -6)}$ kg. Bei einem Schauer fallen auf ein Feld etwa $${tsciRaw(n8, 9)}$ Tropfen.`, q: "Berechne die Masse des Regenwassers in kg.", v: m8 * 1e-6 * n8 * 1e9, unit: "kg", expl: `${fmt(n8)} · 10⁹ · ${fmt(m8)} · 10⁻⁶` },
    ];
  }
  if (level === 2) {
    const d1 = r(3.6, 4.0, 2), p1 = r(1, 1.2);
    const s2 = pick(rng, [1, 2, 4]), f2 = r(2.5, 6);
    const d3 = r(1.47, 1.52, 2);
    const d4 = r(5.5, 9.5), c4 = r(1.2, 4.5);
    const v5 = r(2, 8), b5 = r(1.2, 6);
    const d6 = r(1.2, 1.4, 2);
    const e7 = r(1, 1.5), s7 = r(1, 1.8);
    const b8 = r(1.5, 3.5), t8 = r(4, 7);
    return [
      { ctx: "mond", intro: `Der Mond ist etwa $${tsciRaw(d1, 8)}$ m von der Erde entfernt. Ein Blatt Papier ist etwa $${tsciRaw(p1, -4)}$ m dick.`, q: "Wie viele Blätter müsste man stapeln, um den Mond zu erreichen?", v: d1 * 1e8 / (p1 * 1e-4), unit: "", expl: `${fmt(d1)} · 10⁸ : (${fmt(p1)} · 10⁻⁴)` },
      { ctx: "festplatte", intro: `Eine Festplatte speichert $${s2}$ TB, das sind $${tsciRaw(s2, 12)}$ Byte. Ein Foto braucht etwa $${tsciRaw(f2, 6)}$ Byte.`, q: "Wie viele Fotos passen auf die Festplatte?", v: s2 * 1e12 / (f2 * 1e6), unit: "", expl: `${s2} · 10¹² : (${fmt(f2)} · 10⁶)` },
      { ctx: "sonnenlicht", intro: `Die Sonne ist etwa $${tsciRaw(d3, 11)}$ m von der Erde entfernt. Licht legt in einer Sekunde etwa $${tsciRaw(3, 8)}$ m zurück.`, q: "Wie viele Sekunden braucht das Licht von der Sonne zur Erde?", v: d3 * 1e11 / 3e8, unit: "s", expl: `${fmt(d3)} · 10¹¹ : (3 · 10⁸)` },
      { ctx: "bakterien", intro: `Ein Bakterium ist etwa $${tsciRaw(c4, -6)}$ m lang. Ein Fingernagel ist etwa $${tsciRaw(d4, -3)}$ m breit.`, q: "Wie viele Bakterien passen hintereinander auf die Breite des Fingernagels?", v: d4 * 1e-3 / (c4 * 1e-6), unit: "", expl: `${fmt(d4)} · 10⁻³ : (${fmt(c4)} · 10⁻⁶)` },
      { ctx: "atome", intro: `Ein Atom hat einen Durchmesser von etwa $${tsciRaw(b5, -10)}$ m. Ein Draht ist $${tsciRaw(v5, -4)}$ m dick.`, q: "Wie viele Atome liegen nebeneinander auf der Dicke des Drahtes?", v: v5 * 1e-4 / (b5 * 1e-10), unit: "", expl: `${fmt(v5)} · 10⁻⁴ : (${fmt(b5)} · 10⁻¹⁰)` },
      { ctx: "mars", intro: `Ein Funksignal zu einer Marssonde legt etwa $${tsciRaw(clean(d6 * 1.5), 11)}$ m zurück. Funksignale sind so schnell wie Licht: etwa $${tsciRaw(3, 8)}$ m pro Sekunde.`, q: "Wie viele Sekunden ist das Signal unterwegs?", v: d6 * 1.5 * 1e11 / 3e8, unit: "s", expl: `${fmt(clean(d6 * 1.5))} · 10¹¹ : (3 · 10⁸)` },
      { ctx: "eimer", intro: `Ein Eimer fasst $${tsciRaw(e7, -2)}$ m³. Ein Sandkorn hat ein Volumen von etwa $${tsciRaw(s7, -9)}$ m³.`, q: "Wie viele Sandkörner passen ungefähr in den Eimer?", v: e7 * 1e-2 / (s7 * 1e-9), unit: "", expl: `${fmt(e7)} · 10⁻² : (${fmt(s7)} · 10⁻⁹)` },
      { ctx: "schwimmbad", intro: `Ein Schwimmbecken enthält $${tsciRaw(b8, 3)}$ m³ Wasser. Ein Wassertropfen hat etwa $${tsciRaw(t8, -8)}$ m³.`, q: "Aus wie vielen Tropfen besteht das Wasser im Becken?", v: b8 * 1e3 / (t8 * 1e-8), unit: "", expl: `${fmt(b8)} · 10³ : (${fmt(t8)} · 10⁻⁸)` },
    ];
  }
  const t1 = randInt(rng, 2, 9), h1 = r(60, 85, 0), y1 = r(75, 85, 0), cm3 = r(0.3, 0.45, 2), sn = r(1, 3), w8 = r(5, 7), bl = r(12, 20, 0);
  return [
    { ctx: "lichtjahr", intro: `Licht legt in einer Sekunde etwa $${tsciRaw(3, 5)}$ km zurück.`, q: `Wie viele km legt es in ${t1} Jahren (je 365 Tage) zurück?`, v: 3e5 * 365 * 24 * 3600 * t1, unit: "km", expl: `3 · 10⁵ · 365 · 24 · 3 600 · ${t1}`, h: `Die Geschwindigkeit gilt pro Sekunde, gefragt sind ${t1} Jahre. Wie viele Sekunden hat ein Jahr mit 365 Tagen?`, h2: `Ein Tag hat 24 · 3 600 Sekunden. Rechne 365 Tage in Sekunden um und multipliziere mit 3 · 10⁵ km und mit ${t1}.` },
    { ctx: "herz", intro: `Ein Herz schlägt etwa ${h1}-mal pro Minute.`, q: `Wie oft schlägt es in ${y1} Jahren (je 365 Tage)?`, v: h1 * 60 * 24 * 365 * y1, unit: "", expl: `${h1} · 60 · 24 · 365 · ${y1}`, h: `Das Herz schlägt ${h1}-mal pro Minute, gefragt sind ${y1} Jahre. Wie viele Minuten hat ein Jahr mit 365 Tagen?`, h2: `Ein Tag hat 24 · 60 Minuten. Rechne 365 Tage in Minuten um und multipliziere mit ${h1} und mit ${y1}.` },
    { ctx: "haare", intro: `Ein Mensch hat etwa $${tsciRaw(1, 5)}$ Kopfhaare. Jedes wächst am Tag etwa ${fmt(cm3)} mm.`, q: "Wie viele Meter wachsen alle Kopfhaare zusammen in einem Jahr (365 Tage)? Achte auf die Einheit.", v: 1e5 * cm3 * 365 / 1e3, unit: "m", expl: `10⁵ · ${fmt(cm3)} · 365 mm = ${fmt(clean(1e5 * cm3 * 365))} mm = ${fmt(clean(1e5 * cm3 * 365))} : 10³ m`, h: `Das Wachstum ist in mm pro Tag angegeben, gefragt sind Meter in 365 Tagen. Wie viele mm sind 1 m?`, h2: `Rechne zuerst 10⁵ · ${fmt(cm3)} · 365 in mm. Teile dann durch die Zahl der mm je m.` },
    { ctx: "schnecke", intro: `Eine Schnecke kriecht etwa ${fmt(sn)} mm pro Sekunde.`, q: "Wie viele Meter schafft sie in einem Jahr (365 Tage) ohne Pause?", v: sn * 3600 * 24 * 365 / 1e3, unit: "m", expl: `${fmt(sn)} · 3 600 · 24 · 365 mm = ${fmt(clean(sn * 3600 * 24 * 365))} mm = ${fmt(clean(sn * 3600 * 24 * 365))} : 10³ m`, h: `Die Schnecke kriecht ${fmt(sn)} mm pro Sekunde, gefragt sind Meter in einem Jahr. Wie viele Sekunden hat ein Jahr mit 365 Tagen?`, h2: `Rechne zuerst ${fmt(sn)} · 3 600 · 24 · 365 in mm. Teile dann durch die Zahl der mm je m.` },
    { ctx: "atmen", intro: "Ein Mensch atmet etwa 15-mal pro Minute, jeder Atemzug sind etwa 0,5 Liter Luft.", q: `Wie viele Liter Luft atmet er in ${y1} Jahren (je 365 Tage)?`, v: 15 * 0.5 * 60 * 24 * 365 * y1, unit: "l", expl: `15 · 0,5 · 60 · 24 · 365 · ${y1}`, h: `Angegeben ist die Luft pro Minute, gefragt sind ${y1} Jahre. Wie viele Minuten hat ein Jahr mit 365 Tagen?`, h2: `Pro Minute sind es 15 · 0,5 Liter. Ein Tag hat 24 · 60 Minuten, rechne damit 365 Tage in Minuten um.` },
    { ctx: "tropfen", intro: `Ein undichter Wasserhahn verliert pro Sekunde einen Tropfen von etwa $${tsciRaw(w8, -8)}$ m³.`, q: "Wie viele Liter Wasser gehen in einem Jahr (365 Tage) verloren? Achte auf die Einheit (1 m³ = 1000 l).", v: w8 * 1e-8 * 3600 * 24 * 365 * 1000, unit: "l", expl: `${fmt(w8)} · 10⁻⁸ · 3 600 · 24 · 365 m³ = ${fmt(Number((w8 * 1e-8 * 3600 * 24 * 365).toPrecision(4)))} m³ = ${fmt(Number((w8 * 1e-8 * 3600 * 24 * 365).toPrecision(4)))} · 10³ l`, h: `Der Tropfen hat ${fmt(w8)} · 10⁻⁸ m³ und fällt jede Sekunde, gefragt sind Liter in einem Jahr. Wie viele Sekunden hat ein Jahr, und wie viele Liter sind 1 m³?`, h2: `Rechne zuerst ${fmt(w8)} · 10⁻⁸ · 3 600 · 24 · 365 in m³. Rechne das Ergebnis dann mit 1 m³ = 1000 l in Liter um.` },
    { ctx: "blinzeln", intro: `Ein Mensch blinzelt etwa ${bl}-mal pro Minute und ist etwa 16 Stunden am Tag wach.`, q: `Wie oft blinzelt er in ${y1} Jahren (je 365 Tage)?`, v: bl * 60 * 16 * 365 * y1, unit: "", expl: `${bl} · 60 · 16 · 365 · ${y1}`, h: `Er blinzelt ${bl}-mal pro Minute, aber nur während der Wachzeit. Wie viele Minuten pro Tag ist er wach?`, h2: `Pro Tag sind das 16 · 60 Minuten. Multipliziere mit ${bl}, mit 365 und mit ${y1}.` },
  ];
}

/** Normform mit auf Hundertstel gerundetem Faktor als Text („1,90 · 10⁶“) */
function sciText2(v: number): string {
  let { mant, exp } = sciParts(v);
  mant = Math.round(mant * 100) / 100;
  if (mant >= 10) { mant /= 10; exp += 1; }
  return `${mant.toFixed(2).replace(".", ",")} · 10${supText(exp)}`;
}

function genSachaufgaben(level: Level, rng: Rng): Draft {
  const t = pick(rng, sciTasks(level, rng));
  const g = sciGaps(t.v, { round: 2 });
  const unit = t.unit ? `\\,\\text{${t.unit.replace("³", "^3")}}` : "";
  const node = grp(m`\approx ${g.mant} \cdot 10^{${g.exp}}`, { kind: "sci", mant: g.mant, exp: g.exp, value: t.v });
  node.tex += unit.replace("^3", "}^{3}\\text{").replace("\\text{}", "");
  return {
    context: `sach: ${t.ctx}`,
    intro: [tx(t.intro)],
    steps: [st(`${t.q} Gib das Ergebnis in wissenschaftlicher Schreibweise an, den Faktor auf Hundertstel gerundet.`, [node],
      level === 3 ? (t.h ?? "Bringe zuerst alle Angaben auf dieselbe Einheit.") : level === 2 ? "Die Aufgabe nennt zwei Größen. Wie oft passt die kleinere in die größere?" : "Die Aufgabe nennt zwei Größen. Welche ist die Anzahl, welche gehört zu einem einzelnen Teil?",
      `${t.expl} ≈ ${sciText2(t.v)}${t.unit ? " " + t.unit : ""}.`,
      [wl(`Ansatz: ${t.expl}.`), wl(`Mit dem Taschenrechner: ≈ ${sciText2(t.v)}${t.unit ? " " + t.unit : ""}.`)], level === 3 ? t.h2 : undefined)],
  };
}

// @@2.3
// ===========================================================================
// 2.3 Potenzen mit ganzzahligen Exponenten

// potganz-muster ------------------------------------------------------------------

function genMuster(level: Level, rng: Rng): Draft {
  const b = level === 1 ? pick(rng, [2, 10, 2, 10, 4, 3]) : level === 2 ? pick(rng, [3, 5, 4, 6, 7, 8]) : pick(rng, [-2, -3, -4, -5, -10]);
  const top = Math.abs(b) >= 7 ? randInt(rng, 2, 3) : randInt(rng, 2, Math.abs(b) <= 3 ? 5 : 4);
  const low = level === 1 ? pick(rng, [-2, -2, -3]) : pick(rng, [-3, -3, -2, -4].filter((e) => Math.abs(b) ** -e <= 1000));
  const exps: number[] = [];
  for (let e = top; e >= low; e--) exps.push(e);
  const given = level === 1 ? pick(rng, [1, 2]) : 1;
  const extra = coin(rng, 0.5) ? randInt(rng, given, exps.length - 1) : -1;
  const cells: Inline[][] = exps.map((e, i) => {
    const [p, q] = qpow(b, 1, e);
    if (i < given || i === extra) return [q === 1 ? nt(p) : qtxt(p, q)];
    if (q === 1) return [ng(p, { signed: true, mistakes: e === 0 ? [mk(0, "Teile noch einmal durch die Basis: " + `${b < 0 ? `(${nt(b)})` : nt(b)} : ${b < 0 ? `(${nt(b)})` : nt(b)} = 1.`, undefined, "pot.hoch-null")] : [mk(-p, "Achte auf das Vorzeichen.")] })];
    return [{ frac: { num: ng(p, { signed: true, mistakes: [mk(-p, p > 0 ? "Ein negativer Exponent macht die Zahl nicht negativ." : "Negative Basis, ungerader Exponent: Der Wert ist negativ.")] }), den: ng(q, { signed: true }), reduce: "remark" } }];
  });
  const bb = b < 0 ? `(${nt(b)})` : nt(b);
  const opsRaw = [`mal ${bb}`, `durch ${bb}`, "minus 1", b < 0 ? "mal (−1)" : `minus ${bb}`];
  const ops = shuffle(rng, opsRaw);
  const opIdx = ops.indexOf(opsRaw[1]);
  const table: Content = {
    t: "table",
    rows: [[["Potenz"], ...exps.map((e) => [`$${tpow(b, e)}$`] as Inline[])], [["Wert"], ...cells]],
    rowHeads: true,
  };
  return {
    steps: [st("Setze das Muster fort: Der Exponent wird von Spalte zu Spalte um 1 kleiner.", [
      table,
      tx("Von Spalte zu Spalte rechnet man immer ", sel(ops, opIdx, [{ option: ops.indexOf("minus 1"), message: "Der Exponent wird um 1 kleiner – der Wert aber nicht." }, { option: ops.indexOf(opsRaw[0]), message: "Die Beträge der Werte werden kleiner, nicht größer." }]), "."),
    ], `Wie kommst du von ${pt(b, top)} zu ${pt(b, top - 1)}?`,
    `Immer durch ${bb}: ${exps.map((e) => { const [p, q] = qpow(b, 1, e); return qtxt(p, q); }).join(", ")}.`,
    [wl(`${pt(b, top)} : ${bb} = ${pt(b, top - 1)}. Weiter durch ${bb} teilen.`), wl(`${bb} : ${bb} = 1, also ${b < 0 ? `(${nt(b)})` : nt(b)}⁰ = 1; danach kommen Brüche: ${b < 0 ? `(${nt(b)})` : nt(b)}⁻¹ = ${qtxt(1, b)}.`), ...(level === 3 ? [wl("Bei negativer Basis wechselt das Vorzeichen von Spalte zu Spalte.")] : [])])],
  };
}

// potganz-negativ-berechnen -------------------------------------------------------

function genNegBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const cands: [number, number][] = [[2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [2, 6], [3, 1], [3, 2], [3, 3], [3, 4], [4, 1], [4, 2], [4, 3], [5, 1], [5, 2], [5, 3], [10, 1], [10, 2], [10, 3], [10, 4], [6, 2], [7, 2], [8, 2], [9, 2]];
    const [[b1, e1], [b2, e2]] = two(rng, cands);
    const line = (b: number, e: number) => {
      const ge = ng(e, { signed: true, mistakes: [mk(-e, "Im Nenner steht die Potenz mit positivem Exponenten.")] });
      const gv = ng(b ** e, { signed: true, mistakes: [mk(-(b ** e), "Der negative Exponent bedeutet Kehrwert – nicht „negativ“.", `$${b}^{-${e}}$ ist positiv: Es ist 1 geteilt durch $${vp(b, e)}$.`, "potganz.minus-als-vorzeichen"), mk(b * e, `${b}${supText(e)} ist nicht ${b} · ${e}.`)] });
      return m`${b}^{-${e}} = \frac{1}{${b}^{${ge}}} = \frac{1}{${gv}}`;
    };
    return {
      steps: [st("Schreibe als Bruch.", [
        line(b1, e1), line(b2, e2),
        tx(`Warum ist $${b1}^{-${e1}}$ positiv? `, sel(["Der negative Exponent bedeutet Kehrwert.", "Der negative Exponent setzt ein Minus vor die Zahl."], 0, [{ option: 1, message: `Ein negativer Exponent bedeutet 1/${b1}${supText(e1)} – das Ergebnis bleibt positiv.` }]), "."),
      ], `Was bedeutet der negative Exponent bei ${b1}${supText(-e1)}? Wo steht dann die ${b1}, und was steht im Zähler?`,
      `${b1}${supText(-e1)} = 1/${b1}${supText(e1)} = 1/${b1 ** e1}; ${b2}${supText(-e2)} = 1/${b2}${supText(e2)} = 1/${b2 ** e2}.`,
      [wl("a⁻ⁿ = 1/aⁿ."), wl(`${b1}${supText(e1)} = ${b1 ** e1}, ${b2}${supText(e2)} = ${b2 ** e2}.`)],
      "Beispiel mit anderen Zahlen: 6⁻¹ = 1/6 und 6⁻² = 1/6². Im Nenner steht die Potenz ohne Minus.")],
    };
  }
  if (level === 2) {
    const cands: [number, number][] = [[-2, 2], [-2, 3], [-2, 4], [-2, 5], [-3, 2], [-3, 3], [-4, 2], [-4, 3], [-5, 2], [-5, 3], [-10, 2], [-10, 3], [-6, 2], [-7, 2], [-3, 4], [-2, 1], [-5, 1], [-9, 2]];
    const [[b1, e1], [b2, e2]] = two(rng, cands);
    const line = (b: number, e: number) => {
      const ge = ng(e, { signed: true });
      const f = fracGaps(1, b ** e);
      return grp(m`${tpow(b, -e)} = \frac{1}{\left(${b}\right)^{${ge}}} = \frac{${f.num}}{${f.den}}`, { kind: "frac", num: f.num, den: f.den, value: f.value, reduce: "remark" });
    };
    const [v1, v2] = [b1 ** e1, b2 ** e2];
    return {
      steps: [st("Schreibe als Bruch.", [line(b1, e1), line(b2, e2)], `Bei (${nt(b1)})${supText(-e1)}: Wie bildest du den Kehrwert, und wie oft steht ${nt(b1)} dann im Nenner?`,
        `(${nt(b1)})${supText(-e1)} = 1/(${nt(b1)})${supText(e1)} = ${qtxt(1, v1)}; (${nt(b2)})${supText(-e2)} = ${qtxt(1, v2)}.`,
        [wl("Der negative Exponent bedeutet Kehrwert. Das Vorzeichen hängt davon ab, ob der Exponent gerade (positiv) oder ungerade (negativ) ist."), wl(`(${nt(b1)})${supText(e1)} = ${nt(v1)}, (${nt(b2)})${supText(e2)} = ${nt(v2)}.`)])],
    };
  }
  // Stufe 3: Dezimal- und Bruchbasen
  const cands: { tex: string; text: string; p: number; q: number; e: number }[] = [];
  const addQ = (p: number, q: number, e: number, dec?: number) => {
    const [vp, vq] = qpow(p, q, -e);
    cands.push({ tex: dec !== undefined ? `${texNum(dec)}^{-${e}}` : tpow([p, q], -e), text: dec !== undefined ? `${fmt(dec)}${supText(-e)}` : `(${qtxt(p, q)})${supText(-e)}`, p: vp, q: vq, e });
  };
  for (const [p, q, e] of [[2, 3, 2], [3, 4, 2], [2, 5, 2], [1, 4, 1], [1, 2, 3], [3, 2, 2], [5, 2, 2], [2, 3, 3], [4, 5, 2], [1, 3, 2], [3, 5, 2], [1, 5, 3], [5, 3, 2], [3, 7, 1], [2, 7, 2]]) addQ(p, q, e);
  for (const [dec, e] of [[0.5, 2], [0.5, 3], [0.2, 2], [0.25, 2], [0.4, 2], [0.1, 3], [0.8, 2], [1.5, 2], [2.5, 2], [0.2, 3]]) { const [p, q] = red(Math.round(dec * 100), 100); addQ(p, q, e, dec); }
  const [c1, c2x] = two(rng, cands);
  let c2 = c2x;
  for (let i = 0; i < 20 && c2.p === c1.p && c2.q === c1.q; i++) c2 = pick(rng, cands);
  const line = (c: typeof c1) => tx(`$${c.tex}$ = `, fracIn(c.p, c.q, fracMistake([c.p, c.q], [c.q, c.p], "Negativer Exponent: erst den Kehrwert bilden.")));
  return {
    steps: [st("Berechne. Gib das Ergebnis als ganze Zahl oder als Bruch an.", [line(c1), line(c2)], `Forme ${c1.text} in einen Bruch um, potenziere dann Zähler und Nenner.`,
      `${c1.text} = ${qtxt(c1.p, c1.q)}; ${c2.text} = ${qtxt(c2.p, c2.q)}.`,
      [wl("Kehrwert: (p/q)⁻ⁿ = (q/p)ⁿ."), wl(`Z. B. ${c1.text} = ${qtxt(c1.p, c1.q)}.`)])],
  };
}

// potganz-als-potenz --------------------------------------------------------------

function genAlsPotenz(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [b1, b2] = two(rng, [2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    const e1 = randInt(rng, 2, 9), e2 = pick(rng, [1, randInt(rng, 2, 8)]);
    const g1 = ng(-e1, { signed: true, mistakes: [mk(e1, "Der Kehrwert einer Potenz hat einen negativen Exponenten.", undefined, "potganz.vorzeichen")] });
    const g2 = ng(-e2, { signed: true, mistakes: [mk(e2, "Der Kehrwert einer Potenz hat einen negativen Exponenten.", undefined, "potganz.vorzeichen")] });
    return {
      steps: [st("Schreibe als Potenz mit negativem Exponenten.", [
        m`\frac{1}{${e1 === 1 ? String(b1) : `${b1}^{${e1}}`}} = ${b1}^{${g1}}`,
        m`\frac{1}{${e2 === 1 ? String(b2) : `${b2}^{${e2}}`}} = ${b2}^{${g2}}`,
        tx("Warum wird der Exponent negativ? ", sel(["Weil der Bruch der Kehrwert einer Potenz ist.", "Weil die Basis kleiner als 1 ist."], 0, [{ option: 1, message: "Nicht die Größe der Basis entscheidet – 1/aⁿ ist der Kehrwert von aⁿ." }]), "."),
      ], `Bei 1/${b1}${e1 === 1 ? "" : supText(e1)} wanderst du die Potenz in den Zähler und drehst den Exponenten.`, `1/${b1}${e1 === 1 ? "" : supText(e1)} = ${b1}${supText(-e1)}; 1/${b2}${e2 === 1 ? "" : supText(e2)} = ${b2}${supText(-e2)}.`,
        [wl("Steht die Potenz im Nenner, wechselt der Exponent sein Vorzeichen."), wl(e2 === 1 || e1 === 1 ? "1/a = a⁻¹." : "a⁻ⁿ = 1/aⁿ.")])],
    };
  }
  if (level === 2) {
    const [b, e] = pick(rng, [[2, 4], [2, 5], [2, 6], [2, 3], [3, 4], [3, 2], [3, 3], [4, 2], [4, 3], [5, 2], [5, 3], [10, 3], [10, 4], [10, 2], [2, 7], [6, 2], [7, 2], [2, 8]] as [number, number][]);
    const g1 = ng(-e, { signed: true, mistakes: [mk(e, "Der Bruch ist kleiner als 1 – der Exponent ist negativ."), mk(-(b ** e), `Gesucht ist der Exponent: ${b ** e} = ${b}${supText(e)}.`)] });
    const v = pick(rng, ["x", "a", "y", "t"]);
    const k = randInt(rng, 2, 6);
    const g2 = ng(-k, { signed: true, mistakes: [mk(k, "Im Nenner – also negativer Exponent.")] });
    return {
      steps: [st("Schreibe als Potenz.", shuffle(rng, [m`\frac{1}{${b ** e}} = ${b}^{${g1}}`, m`\frac{1}{${Array(k).fill(v).join(" \\cdot ")}} = ${v}^{${g2}}`]),
        `Zerlege ${b ** e} in gleiche Faktoren ${b}, dann wird der Exponent negativ.`, `1/${fmt(b ** e)} = 1/${b}${supText(e)} = ${b}${supText(-e)}; 1/${v}${supText(k)} = ${v}${supText(-k)}.`,
        [wl(`${fmt(b ** e)} = ${b}${supText(e)}.`), wl(`${k} Faktoren ${v} im Nenner: ${v}${supText(-k)}.`)])],
    };
  }
  const [x, y] = pick(rng, [["a", "b"], ["x", "y"], ["r", "s"], ["u", "v"]]);
  const e1 = randInt(rng, 1, 5), e2 = randInt(rng, 2, 6);
  const top = e1 === 1 ? x : `${x}^{${e1}}`;
  const g1 = ng(e1, { signed: true }), g2 = ng(-e2, { signed: true, mistakes: [mk(e2, `${y}${supText(e2)} steht im Nenner – der Exponent wird negativ.`)] });
  const c = randInt(rng, 2, 9), f = randInt(rng, 2, 5);
  const g3 = ng(-f, { signed: true, mistakes: [mk(f, "Im Nenner – negativer Exponent.")] });
  return {
    steps: [st("Schreibe ohne Bruchstrich.", shuffle(rng, [m`\frac{${top}}{${y}^{${e2}}} = ${x}^{${g1}} \cdot ${y}^{${g2}}`, m`\frac{${c}}{${x}^{${f}}} = ${c} \cdot ${x}^{${g3}}`]),
      `Der Zähler behält seine Hochzahl, im Nenner aus ${y} hoch ${e2} wird das Vorzeichen negativ.`, `${x}${e1 === 1 ? "" : supText(e1)}/${y}${supText(e2)} = ${x}${e1 === 1 ? "¹" : supText(e1)} · ${y}${supText(-e2)}; ${c}/${x}${supText(f)} = ${c} · ${x}${supText(-f)}.`,
      [wl("1/aⁿ = a⁻ⁿ."), wl("Der Zähler bleibt, wie er ist (x = x¹).")])],
  };
}

// potganz-bruchbasis --------------------------------------------------------------

function genBruchbasis(level: Level, rng: Rng): Draft {
  const item = (): { node: MathContent; text: string; key: string; hint: string; retry?: string } => {
    if (level === 1) {
      const q = randInt(rng, 2, 10), e = q <= 3 ? randInt(rng, 2, 5) : q <= 5 ? randInt(rng, 2, 3) : 2;
      const f = fracGaps(q, 1);
      const ge = ng(e, { signed: true, mistakes: [mk(-e, "Nach dem Kehrwert ist der Exponent positiv.")] });
      const gv = ng(q ** e, { signed: true, mistakes: [mk(-(q ** e), "Das Ergebnis ist positiv."), mk(q * e, `${q}${supText(e)} ist nicht ${q} · ${e}.`)] });
      return { node: grp(m`\left(\frac{1}{${q}}\right)^{-${e}} = \left(\frac{${f.num}}{${f.den}}\right)^{${ge}} = ${gv}`, { kind: "frac", num: f.num, den: f.den, value: f.value }), text: `(1/${q})${supText(-e)} = (${q}/1)${supText(e)} = ${q ** e}`, key: `${q}-${e}`, hint: `Was macht der negative Exponent in (1/${q})${supText(-e)} mit dem Bruch 1/${q}? Schreibe zuerst den Kehrwert auf.`, retry: "Beispiel mit anderen Zahlen: (1/11)⁻² = (11/1)². Danach wird nur noch potenziert." };
    }
    const cands: [number, number, number, number | null][] = level === 2
      ? [[3, 4, 2, null], [2, 3, 2, null], [2, 5, 2, null], [3, 5, 2, null], [4, 5, 2, null], [2, 3, 3, null], [3, 2, 2, null], [5, 2, 2, null], [3, 7, 2, null], [2, 7, 2, null], [4, 3, 2, null], [2, 5, 3, null], [2, 5, 2, 0.4], [3, 5, 2, 0.6], [4, 5, 2, 0.8], [3, 4, 2, 0.75], [3, 2, 2, 1.5], [5, 2, 2, 2.5], [4, 5, 3, 0.8], [3, 10, 2, 0.3], [7, 10, 2, 0.7]]
      : [[-2, 5, 3, null], [-2, 3, 3, null], [-3, 4, 3, null], [-1, 2, 5, null], [-3, 2, 3, null], [-2, 3, 2, null], [-3, 5, 2, null], [-4, 3, 3, null], [-5, 2, 3, null], [-2, 7, 2, null], [-3, 4, 2, null], [-1, 3, 3, null], [-2, 5, 2, null], [-5, 3, 2, null], [-3, 2, 4, null], [-1, 2, 4, null], [-2, 3, 4, null]];
    const [p, q, e, dec] = pick(rng, cands);
    const f1 = fracGaps(q, p);
    const [vp, vq] = qpow(p, q, -e);
    const f2 = fracGaps(vp, vq);
    const ge = ng(e, { signed: true, mistakes: [mk(-e, "Nach dem Kehrwert wird der Exponent positiv.")] });
    const start = dec !== null ? `${texNum(dec)}^{-${e}} = ${tpow([p, q], -e)}` : tpow([p, q], -e);
    return {
      node: grp(m`${start} = \left(\frac{${f1.num}}{${f1.den}}\right)^{${ge}} = \frac{${f2.num}}{${f2.den}}`, { kind: "frac", num: f1.num, den: f1.den, value: f1.value }, { kind: "frac", num: f2.num, den: f2.den, value: f2.value, reduce: "remark" }),
      text: `${dec !== null ? fmt(dec) : `(${qtxt(p, q)})`}${supText(-e)} = (${qtxt(q, p)})${supText(e)} = ${qtxt(vp, vq)}`, key: `${vp}/${vq}`, hint: `Bei ${dec !== null ? fmt(dec) : `(${p}/${q})`}${supText(-e)} tauschst du Zähler ${p} und Nenner ${q}.`,
    };
  };
  const a = item();
  let b = item();
  for (let i = 0; i < 20 && b.key === a.key; i++) b = item();
  return {
    steps: [st("Bilde den Kehrwert und berechne.", [
      a.node, b.node,
      tx("Was macht der negative Exponent mit dem Bruch? ", sel(["Er vertauscht Zähler und Nenner.", "Er setzt ein Minus vor den Bruch."], 0, [{ option: 1, message: "Ein negativer Exponent bedeutet Kehrwert – nicht ein negatives Vorzeichen." }]), "."),
    ], a.hint, `${a.text}; ${b.text}.`,
      [wl("Kehrwert der Basis bilden, dann ist der Exponent positiv."), wl("Zähler und Nenner einzeln potenzieren." + (level === 3 ? " Ungerader Exponent: das Minus bleibt." : ""))], a.retry)],
  };
}

// potganz-vergleichen -------------------------------------------------------------

function genVergleichen(level: Level, rng: Rng): Draft {
  const items: { l: string; r: string; lv: number; rv: number; msg: string; text: string; bt: string }[] = [];
  const seen = new Set<string>();
  const add = (b: number | [number, number], e1: number, e2: number, msg: string, dec?: number) => {
    if (e1 === e2) return;
    const val = (e: number) => { const [p, q] = Array.isArray(b) ? qpow(b[0], b[1], e) : qpow(b, 1, e); return p / q; };
    const tex = (e: number) => (dec !== undefined ? `${texNum(dec)}^{${e}}` : tpow(b, e));
    const key = tex(e1) + tex(e2);
    if (seen.has(key)) return;
    seen.add(key);
    const bt = dec !== undefined ? fmt(dec) : Array.isArray(b) ? `(${qtxt(b[0], b[1])})` : b < 0 ? `(${nt(b)})` : nt(b);
    items.push({ l: tex(e1), r: tex(e2), lv: val(e1), rv: val(e2), msg, text: `${bt}${supText(e1)} ${REL[relIndex(val(e1), val(e2))]} ${bt}${supText(e2)}`, bt });
  };
  const ex = () => (level === 1 ? randInt(rng, -5, 2) : randInt(rng, -5, 4));
  // gelegentlich ein Paar mit gleichem Wert (verschiedene Basen)
  if (coin(rng, 0.35)) {
    const eq = pick(rng, (level === 1
      ? [["4^{-1}", "2^{-2}", "4⁻¹ = 2⁻²"], ["9^{-1}", "3^{-2}", "9⁻¹ = 3⁻²"], ["8^{-1}", "2^{-3}", "8⁻¹ = 2⁻³"], ["100^{-1}", "10^{-2}", "100⁻¹ = 10⁻²"], ["16^{-1}", "4^{-2}", "16⁻¹ = 4⁻²"]]
      : level === 2
        ? [["0{,}5^{-2}", "2^{2}", "0,5⁻² = 2²"], ["\\left(\\frac{1}{3}\\right)^{-1}", "3^{1}", "(1/3)⁻¹ = 3¹"], ["0{,}2^{-1}", "5^{1}", "0,2⁻¹ = 5¹"], ["0{,}1^{-3}", "10^{3}", "0,1⁻³ = 10³"], ["\\left(\\frac{1}{2}\\right)^{-4}", "4^{2}", "(1/2)⁻⁴ = 4²"]]
        : [["\\left(-2\\right)^{-2}", "2^{-2}", "(−2)⁻² = 2⁻²"], ["\\left(-3\\right)^{-2}", "9^{-1}", "(−3)⁻² = 9⁻¹"], ["\\left(-2\\right)^{-4}", "4^{-2}", "(−2)⁻⁴ = 4⁻²"], ["\\left(-5\\right)^{-2}", "25^{-1}", "(−5)⁻² = 25⁻¹"]]) as [string, string, string][]);
    seen.add(eq[0] + eq[1]);
    items.push({ l: eq[0], r: eq[1], lv: 1, rv: 1, msg: "Rechne beide Seiten aus – sie sind gleich groß.", text: eq[2], bt: eq[2] });
  }
  for (let i = 0; items.length < 3 && i < 60; i++) {
    const kind = level === 1 ? 0 : level === 2 ? (items.length === 0 ? 0 : 1) : (items.length < 2 ? 2 : 1);
    if (kind === 0) add(pick(rng, [2, 3, 5, 10, 4, 7]), ex(), ex(), "Bei einer Basis größer als 1 gilt: größerer Exponent, größere Potenz – auch bei negativen Exponenten.");
    else if (kind === 1) {
      const dec = pick(rng, [0.5, 0.2, 0.1, 0.25]);
      const [p, q] = red(Math.round(dec * 100), 100);
      if (coin(rng)) add([p, q], ex(), ex(), "Bei einer Basis zwischen 0 und 1 wird die Potenz mit größerem Exponenten kleiner.", dec);
      else add([1, pick(rng, [2, 3, 4])], ex(), ex(), "Bei einer Basis zwischen 0 und 1 wird die Potenz mit größerem Exponenten kleiner.");
    } else {
      const b = pick(rng, [-2, -3, -4]);
      const e1 = randInt(rng, -4, 3), e2 = randInt(rng, -4, 3);
      add(b, e1, e2, (e1 - e2) % 2 === 0 ? "Beide haben dasselbe Vorzeichen: Vergleiche die Beträge." : "Bestimme zuerst die Vorzeichen: gerader Exponent → positiv, ungerader → negativ.");
    }
  }
  const list = shuffle(rng, items);
  const lines = list.map((it) => {
    const ans = relIndex(it.lv, it.rv);
    return m`${it.l} \quad ${sel(REL, ans, ans === 1 ? [{ option: 0, message: it.msg }, { option: 2, message: it.msg }] : [{ option: 2 - ans, message: it.msg }, { option: 1, message: "Rechne beide Seiten aus – sie sind nicht gleich." }])} \quad ${it.r}`;
  });
  return {
    steps: [st("Setze <, = oder > ein.", lines, level === 3
      ? `Schreibe $${list[0].l}$ als Bruch oder rechne den Wert aus. Vergleiche dann mit den anderen Termen.`
      : list[0].l.split("^")[0] === list[0].r.split("^")[0]
        ? `Bei $${list[0].l}$ und $${list[0].r}$ ist die Basis gleich. Liegt sie über oder unter 1, und was bedeutet das für die größere Hochzahl?`
        : `Haben $${list[0].l}$ und $${list[0].r}$ dieselbe Basis? Wenn nicht, schreibe die Potenz mit negativer Hochzahl als Bruch und vergleiche die Werte.`,
      list.map((it) => it.text).join("; ") + ".", [wl("a⁻ⁿ = 1/aⁿ."), wl(level === 1 ? "Basis > 1: je größer der Exponent, desto größer der Wert." : level === 2 ? "Basis zwischen 0 und 1: je größer der Exponent, desto kleiner der Wert." : "Negative Basis: gerader Exponent → positiv, ungerader → negativ.")],
      `Rechne $${list[0].l}$ und $${list[0].r}$ einzeln aus und vergleiche die beiden Zahlen.`)],
  };
}

// potganz-fehler ------------------------------------------------------------------

function genPotganzFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES10);
  if (level <= 2) {
    type Claim = { tex: string; claim: [number, number]; right: [number, number]; text: string; why: string };
    const claims: Claim[] = [];
    const b = randInt(rng, 2, 6), e = b <= 3 ? randInt(rng, 2, 4) : 2;
    let fehlerHint = "";
    if (level === 1) {
      claims.push({ tex: `${b}^{-${e}}`, claim: [-(b ** e), 1], right: [1, b ** e], text: `${b}${supText(-e)}`, why: "Der negative Exponent bedeutet Kehrwert, nicht „negativ“." });
      claims.push({ tex: `${b}^{-${e}}`, claim: [-1, b ** e], right: [1, b ** e], text: `${b}${supText(-e)}`, why: "Der Kehrwert einer positiven Zahl ist positiv." });
      claims.push({ tex: `${b}^{-${e}}`, claim: [1, b * e], right: [1, b ** e], text: `${b}${supText(-e)}`, why: `Im Nenner steht ${b}${supText(e)}, nicht ${b} · ${e}.` });
      claims.push({ tex: `${b}^{-${e}}`, claim: [1, b ** e], right: [1, b ** e], text: `${b}${supText(-e)}`, why: "" });
      claims.push({ tex: `\\frac{1}{${b}^{-${e}}}`, claim: [b ** e, 1], right: [b ** e, 1], text: `1/${b}${supText(-e)}`, why: "" });
      claims.push({ tex: `\\frac{1}{${b}^{-${e}}}`, claim: [1, b ** e], right: [b ** e, 1], text: `1/${b}${supText(-e)}`, why: "1 geteilt durch einen Kehrwert ergibt wieder die Potenz selbst." });
    } else {
      const ee = 2 * randInt(rng, 1, 2), eo = 3;
      claims.push({ tex: `-${b}^{${ee}}`, claim: [b ** ee, 1], right: [-(b ** ee), 1], text: `−${b}${supText(ee)}`, why: `Ohne Klammer gehört das Minus nicht zur Basis: −${b}${supText(ee)} = −(${b}${supText(ee)}).` });
      claims.push({ tex: `\\left(-${b}\\right)^{${ee}}`, claim: [b ** ee, 1], right: [b ** ee, 1], text: `(−${b})${supText(ee)}`, why: "" });
      claims.push({ tex: `\\left(-${b}\\right)^{-2}`, claim: [-1, b * b], right: [1, b * b], text: `(−${b})⁻²`, why: "Gerader Exponent: das Ergebnis ist positiv." });
      claims.push({ tex: `-${b}^{-2}`, claim: [1, b * b], right: [-1, b * b], text: `−${b}⁻²`, why: `Das Minus steht vor der Potenz: −${b}⁻² = −(1/${b * b}).` });
      claims.push({ tex: `\\left(-2\\right)^{-${eo}}`, claim: [1, 8], right: [-1, 8], text: "(−2)⁻³", why: "Ungerader Exponent und negative Basis: das Ergebnis ist negativ." });
      claims.push({ tex: `-${b}^{-2}`, claim: [-1, b * b], right: [-1, b * b], text: `−${b}⁻²`, why: "" });
    }
    const same = (x: Claim) => x.claim[0] * x.right[1] === x.right[0] * x.claim[1];
    // Richtig-Quote etwa 45 %
    const wantOk = coin(rng, 0.45);
    const c = pick(rng, claims.filter((x) => same(x) === wantOk));
    const ok = same(c);
    fehlerHint = level === 1 ? `Schreibe ${c.text} als Bruch und achte auf das Vorzeichen.` : `In ${c.text} entscheidet die Klammer, ob das Minus zur Basis gehört.`;
    const claimTex = tq(c.claim[0], c.claim[1]);
    const correct = c.right[1] === 1 && c.claim[1] === 1
      ? tx(`Richtig ist: $${c.tex}$ = `, ng(c.right[0], { signed: true, mistakes: ok ? [] : [mk(c.claim[0], "Das ist der Wert aus der Behauptung.")] }))
      : tx(`Richtig ist: $${c.tex}$ = `, fracIn(c.right[0], c.right[1], ok ? {} : fracMistake(c.right, c.claim, "Das ist der Wert aus der Behauptung.")));
    const fix = st("Korrigiere die Rechnung.", [correct],
      fehlerHint,
      `${c.text} = ${qtxt(c.right[0], c.right[1])}.`,
      [wl("a⁻ⁿ = 1/aⁿ; das Vorzeichen bestimmt die Basis (mit Klammer) bzw. das Minus davor."), wl(`${c.text} = ${qtxt(c.right[0], c.right[1])}.`)]);
    fix.showIf = { step: 0, equals: [1] };
    return {
      intro: [tx(`${name} hat gerechnet:`), mt(`${c.tex} = ${claimTex}`)],
      steps: [st("Stimmt die Rechnung?", [
        tx("Die Rechnung ", sel(["stimmt", "stimmt nicht"], ok ? 0 : 1, [{ option: ok ? 1 : 0, message: ok ? "Prüfe noch einmal – hier ist alles richtig." : c.why }]), "."),
      ], `Rechne ${c.text} nach und vergleiche mit der Behauptung.`,
      `${c.text} = ${qtxt(c.right[0], c.right[1])}${ok ? " – die Rechnung stimmt." : ` – nicht ${qtxt(c.claim[0], c.claim[1])}. ${c.why}`}`,
      [wl("a⁻ⁿ = 1/aⁿ; das Vorzeichen bestimmt die Basis (mit Klammer) bzw. das Minus davor."), wl(`${c.text} = ${qtxt(c.right[0], c.right[1])}.`)]), fix],
    };
  }
  // Stufe 3: Sonderfälle mit 0 und Exponent 0
  const a = randInt(rng, 2, 9), k = randInt(rng, 2, 5);
  const pool: Card[] = [
    { text: "$0^{0} = 1$", ok: false, msg: "0⁰ ist nicht festgelegt: 0ⁿ = 0 spräche für 0, a⁰ = 1 für 1. Der Taschenrechner meldet einen Fehler." },
    { text: `$0^{-${k}} = 0$`, ok: false, msg: `0${supText(-k)} wäre 1/0${supText(k)} = 1/0 – durch 0 kann man nicht teilen.` },
    { text: `$${a}^{0} = 0$`, ok: false, msg: `${a}⁰ = 1, denn ${a}² : ${a}² = 1.` },
    { text: `$\\left(x + ${a}\\right)^{0} = 0$`, ok: false, msg: "Jede Zahl außer 0 hoch 0 ergibt 1." },
    { text: `$\\left(-${a}\\right)^{0} = 1$`, ok: true },
    { text: `$-${a}^{0} = -1$`, ok: true },
    { text: `$0^{${k}} = 0$`, ok: true },
    { text: `$1^{-${k + 3}} = 1$`, ok: true },
    { text: `$\\left(-1\\right)^{-${2 * k + 1}} = -1$`, ok: true },
    { text: `$${a}^{1} = ${a}$`, ok: true },
    { text: `$\\left(\\frac{1}{${a}}\\right)^{0} = \\frac{1}{${a}}$`, ok: false, msg: "Hoch 0 ergibt 1 – auch bei Brüchen." },
  ];
  const wrong = sample(rng, pool.filter((c) => !c.ok), randInt(rng, 2, 3));
  const right = sample(rng, pool.filter((c) => c.ok), 5 - wrong.length);
  return {
    intro: [tx(`${name} hat Sonderfälle notiert.`)],
    steps: [st("Welche Aussagen sind richtig? Wähle alle richtigen aus. Begründe dann die Ausnahme 0⁰.", [
      multi(rng, [...wrong, ...right], "Diese Aussage stimmt auch."),
      (() => {
        const opts = shuffle(rng, ["0ⁿ = 0 spricht für 0, a⁰ = 1 spricht für 1", "0 hoch jede Zahl ist immer 0", "Jede Zahl hoch 0 ergibt 1, auch 0"]);
        return tx("0⁰ ist nicht festgelegt, weil ", sel(opts, opts.indexOf("0ⁿ = 0 spricht für 0, a⁰ = 1 spricht für 1"), [
          { option: opts.indexOf("0 hoch jede Zahl ist immer 0"), message: "0ⁿ = 0 gilt nur für n > 0." },
          { option: opts.indexOf("Jede Zahl hoch 0 ergibt 1, auch 0"), message: "a⁰ = 1 gilt nur für a ≠ 0." },
        ]), ".");
      })(),
    ],
      `Frage bei jeder Aussage: Ist die Basis 0 oder nicht? a⁰ ist 1 für a ≠ 0, und 0ⁿ ist 0 nur für positives n.`,
      `Richtig: ${right.map((c) => c.text).join(", ")}. Falsch: ${wrong.map((c) => c.text).join(", ")}.`,
      [wl("a⁰ = 1 für jede Zahl a ≠ 0; 0⁰ ist nicht definiert."), wl("0 mit negativem Exponenten ist nicht definiert (Division durch 0).")],
      `Sortiere die Aussagen nach der Basis. Bei Basis 0 zählt, ob die Hochzahl positiv, null oder negativ ist.`)],
  };
}

// potganz-gleichung ---------------------------------------------------------------

function genPotganzGleichung(level: Level, rng: Rng): Draft {
  type Eq = { tex: string; sol: number[]; text: string; wrong?: { value: number; message: string }[] };
  const eqs: Eq[] = [];
  const keys = new Set<string>();
  const push = (e: Eq) => { if (!keys.has(e.tex)) { keys.add(e.tex); eqs.push(e); } };
  for (let i = 0; eqs.length < 2 && i < 40; i++) {
    if (level === 1) {
      const k = eqs.length === 0 ? -randInt(rng, 1, 6) : randInt(rng, -6, 6) || -2;
      push({ tex: `10^{x} = ${texNum(clean(10 ** k))}`, sol: [k], text: `10ˣ = ${fmt(clean(10 ** k))} → x = ${nt(k)}`, wrong: [{ value: -k, message: "Zahl kleiner als 1 → negativer Exponent; Zahl größer als 1 → positiver." }, { value: k < 0 ? k + 1 : k + 1, message: "Zähle die Stellen noch einmal." }] });
    } else if (level === 2) {
      if (coin(rng)) {
        const b = pick(rng, [2, 3, 4, 5]), e = b === 2 ? randInt(rng, 2, 6) : randInt(rng, 2, 3);
        push({ tex: `${b}^{x} = \\frac{1}{${b ** e}}`, sol: [-e], text: `${b}ˣ = 1/${b ** e} → x = −${e}`, wrong: [{ value: e, message: "Der Kehrwert gehört zu einem negativen Exponenten." }] });
      } else {
        const b = randInt(rng, 2, 9), e = pick(rng, [2, 2, 3]);
        push({ tex: `x^{-${e}} = \\frac{1}{${b ** e}}`, sol: e === 2 ? [-b, b] : [b], text: `x${supText(-e)} = 1/${b ** e} → x = ${e === 2 ? `±${b}` : b}`, wrong: [{ value: -b, message: "Probe mit ungeradem Exponenten: Das Vorzeichen bleibt." }, { value: clean(1 / b), message: `x${supText(-e)} = 1/x${supText(e)}: Gesucht ist x, nicht 1/x.` }] });
      }
    } else {
      const kind = randInt(rng, 0, 2);
      if (kind === 0) {
        const [p, q] = pick(rng, [[2, 3], [3, 4], [2, 5], [3, 2], [4, 5], [1, 2], [1, 3]] as [number, number][]);
        const e = p <= 2 && q <= 3 ? randInt(rng, 2, 3) : 2;
        const [vp, vq] = qpow(p, q, -e);
        push({ tex: `\\left(\\frac{${p}}{${q}}\\right)^{x} = ${tq(vp, vq)}`, sol: [-e], text: `(${p}/${q})ˣ = ${qtxt(vp, vq)} → x = −${e}`, wrong: [{ value: e, message: "Der Kehrwert der Basis entsteht mit negativem Exponenten." }] });
      } else if (kind === 1) {
        const a = pick(rng, [2.5, 3, 4.5, 1.5, 7, 8.2]), k = randInt(rng, -4, -1);
        push({ tex: `${texNum(a)} \\cdot 10^{x} = ${texNum(clean(a * 10 ** k))}`, sol: [k], text: `${fmt(a)} · 10ˣ = ${fmt(clean(a * 10 ** k))} → x = ${nt(k)}`, wrong: [{ value: -k, message: "Das Komma wandert nach links: negativer Exponent." }] });
      } else {
        const [p, q] = pick(rng, [[1, 4], [3, 2], [1, 2], [3, 4], [2, 5], [5, 2], [1, 5]] as [number, number][]);
        const [vp, vq] = qpow(p, q, -2);
        const r = clean(p / q);
        push({ tex: `x^{-2} = ${tq(vp, vq)}`, sol: [-r, r], text: `x⁻² = ${qtxt(vp, vq)} → x = ±${fmt(r)}`, wrong: [{ value: clean(q / p), message: "Achte auf den Kehrwert: x⁻² = 1/x²." }] });
      }
    }
  }
  const content: Content[] = [];
  for (const e of eqs) { content.push(m`${e.tex}`); content.push(solset(e.sol, { decimal: level >= 2, mistakes: e.wrong })); }
  const tenth = eqs.some((e) => e.tex.includes("10^{x}"));
  const evenX = eqs.some((e) => { const q = e.tex.match(/^x\^\{-?(\d+)\}/); return !!q && Number(q[1]) % 2 === 0; });
  const firstEq = eqs[0]?.tex ?? "";
  const hint = level === 1 ? `Wie oft musst du in $${firstEq}$ mit 10 multiplizieren oder durch 10 teilen?`
    : `Bei $${firstEq}$: ${tenth ? "Um wie viele Stellen wandert das Komma?" : "Schreibe beide Seiten als Potenz derselben Basis."}${evenX ? " Bei geradem Exponenten gibt es zwei Lösungen." : ""}`;
  return {
    steps: [st("Bestimme die Lösungsmenge durch Überlegen.", content, hint,
      eqs.map((e) => e.text).join("; ") + ".", [wl("a⁻ⁿ = 1/aⁿ – ein Kehrwert gehört zu einem negativen Exponenten."), wl("Probe durch Einsetzen.")])],
  };
}

// @@2.4
// ===========================================================================
// 2.4 Potenzgesetze

const VARS = ["a", "b", "x", "y", "z", "t", "u", "v"];
/** Variable/Zahl hoch e als TeX (e = 1 ohne Exponent) */
const vp = (v: string | number, e: number) => (e === 1 ? String(v) : `${typeof v === "number" && v < 0 ? `\\left(${v}\\right)` : v}^{${e}}`);

// potgesetz-gleiche-basis-mal -----------------------------------------------------

function genGleicheBasisMal(level: Level, rng: Rng): Draft {
  const addMistakes = (m1: number, m2: number) => [
    mk(m1 * m2, "Beim Multiplizieren von Potenzen mit gleicher Basis werden die Exponenten addiert, nicht multipliziert.", `Schreib es aus: ${m1} Faktoren und noch ${m2} Faktoren – zusammen sind das ${m1} + ${m2} Faktoren.`, "potgesetz.mal-statt-plus"),
    mk(m1 - m2, "Beim Multiplizieren wird addiert, nicht subtrahiert."),
  ];
  if (level === 1) {
    const b = randInt(rng, 2, 9), e1 = randInt(rng, 2, 5), e2 = randInt(rng, 2, 4);
    const [c, f1] = [pick(rng, VARS.concat(["2", "3", "5", "7"]).filter((x) => x !== String(b))), randInt(rng, 2, 9)];
    const f2 = randInt(rng, 2, 9);
    const cnt = ng(e1 + e2, { mistakes: [mk(e1 * e2, "Zähle die Faktoren einfach nacheinander.")] });
    const g1 = ng(e1 + e2, { mistakes: addMistakes(e1, e2) });
    const g2 = ng(f1 + f2, { mistakes: addMistakes(f1, f2) });
    const exp1 = `\\left(${Array(e1).fill(b).join(" \\cdot ")}\\right) \\cdot \\left(${Array(e2).fill(b).join(" \\cdot ")}\\right)`;
    return {
      steps: [st("Schreibe als Produkt, zähle die Faktoren und fasse zu einer Potenz zusammen.", [
        mt(`${b}^{${e1}} \\cdot ${b}^{${e2}} = ${exp1}`),
        tx(`Das sind `, cnt, ` Faktoren ${b}.`),
        m`${b}^{${e1}} \cdot ${b}^{${e2}} = ${b}^{${g1}}`,
        m`${c}^{${f1}} \cdot ${c}^{${f2}} = ${c}^{${g2}}`,
      ], `Zähle in ${b}${supText(e1)} · ${b}${supText(e2)} die Faktoren ${b} aus beiden Gruppen zusammen.`, `${b}${supText(e1)} · ${b}${supText(e2)} = ${b}${supText(e1 + e2)}, weil ${e1} + ${e2} = ${e1 + e2} Faktoren; ${c}${supText(f1)} · ${c}${supText(f2)} = ${c}${supText(f1 + f2)}.`,
      [wl(`${e1} Faktoren und ${e2} Faktoren sind ${e1 + e2} Faktoren.`), wl("aᵐ · aⁿ = aᵐ⁺ⁿ: Exponenten addieren.")])],
    };
  }
  if (level === 2) {
    const v = pick(rng, VARS);
    const e1 = randInt(rng, 2, 9);
    let e2 = -randInt(rng, 2, 9);
    if (e1 + e2 === 0) e2 -= 1;
    const pw = (x: string, e: number) => x + (e === 1 ? "" : supText(e));
    const g1 = ng(e1 + e2, { signed: true, mistakes: [mk(e1 * e2, "Exponenten addieren, nicht multiplizieren.", undefined, "potgesetz.mal-statt-plus"), mk(e1 - e2, `${e1} + (${nt(e2)}) – das Minus gehört zum Exponenten.`)] });
    const w = pick(rng, VARS.filter((x) => x !== v));
    const a = randInt(rng, 2, 6), b = randInt(rng, 2, 6), f1 = randInt(rng, 2, 6);
    let f2 = randInt(rng, -4, 6) || 3;
    if (f2 === 1 || f1 + f2 === 0) f2 = 3;
    const gc = ng(a * b, { signed: true, mistakes: [mk(a + b, "Die Zahlen werden multipliziert.")] });
    const ge = ng(f1 + f2, { signed: true, mistakes: [mk(f1 * f2, "Exponenten addieren, nicht multiplizieren.")] });
    return {
      steps: [st("Fasse zusammen.", shuffle(rng, [
        m`${v}^{${e1}} \cdot ${v}^{${e2}} = ${v}^{${g1}}`,
        m`${a}${w}^{${f1}} \cdot ${b}${w}^{${f2}} = ${gc}\,${w}^{${ge}}`,
      ]), `Bei ${a}${w}${supText(f1)} · ${b}${w}${supText(f2)} nimmst du ${a} · ${b} und addierst ${f2} zu ${f1}.`,
      `${v}${supText(e1)} · ${v}${supText(e2)} = ${pw(v, e1 + e2)}; ${a}${w}${supText(f1)} · ${b}${w}${supText(f2)} = ${a * b}${pw(w, f1 + f2)}.`,
      [wl(`${e1} + (${nt(e2)}) = ${nt(e1 + e2)}.`), wl(`${a} · ${b} = ${a * b}; ${f1} + ${f2 < 0 ? `(${nt(f2)})` : f2} = ${nt(f1 + f2)}.`)])],
    };
  }
  // Stufe 3: Variablen im Exponenten, mehrere Faktoren
  const v = pick(rng, ["a", "x", "b", "y"]);
  const n = pick(rng, ["n", "k", "m"]);
  const c1 = randInt(rng, -3, 4), c2 = randInt(rng, -3, 3);
  const k1 = pick(rng, [1, 1, 2]), k2 = pick(rng, [1, 1, 2, 3]);
  const lin = (k: number, c: number) => `${k === 1 ? "" : k}${n}${c === 0 ? "" : c > 0 ? ` + ${c}` : ` - ${-c}`}`;
  const linTip = (k: number, c: number) => `${k === 1 ? "" : k}${n}${c === 0 ? "" : c > 0 ? `+${c}` : `${c}`}`;
  const tAns = linTip(k1 + k2, c1 + c2);
  const tg1 = tg(tAns, { vars: [n], form: "combined", powers: false, mistakes: [{ term: `(${linTip(k1, c1)})*(${linTip(k2, c2)})`, message: "Exponenten addieren, nicht multiplizieren." }] });
  const w = pick(rng, VARS.filter((x) => x !== v && x !== n));
  const es = [randInt(rng, 2, 7), -randInt(rng, 2, 6), pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8])];
  const s = es.reduce((x, y) => x + y, 0);
  if (s === 0) return genGleicheBasisMal(3, rng);
  const g2 = ng(s, { signed: true, mistakes: [mk(es.reduce((x, y) => x * y, 1), "Exponenten addieren, nicht multiplizieren.")] });
  return {
    steps: [st("Fasse zu einer Potenz zusammen.", [
      m`${v}^{${lin(k1, c1)}} \cdot ${v}^{${lin(k2, c2)}} = ${v}^{${tg1}}`,
      m`${es.map((e) => vp(w, e)).join(" \\cdot ")} = ${w}^{${g2}}`,
    ], `Beim Faktor ${w} stehen drei Hochzahlen: ${es.map((e) => (e < 0 ? `(${nt(e)})` : String(e))).join(" + ")}. Addiere sie; im Exponenten von ${v} ebenso.`,
    `(${lin(k1, c1).replace(/-/g, "−")}) + (${lin(k2, c2).replace(/-/g, "−")}) = ${lin(k1 + k2, c1 + c2).replace(/-/g, "−")}; ${es.map((e) => (e < 0 ? `(${nt(e)})` : String(e))).join(" + ")} = ${nt(s)}.`,
    [wl("aᵐ · aⁿ = aᵐ⁺ⁿ gilt auch, wenn m und n Terme sind."), wl(`${es.map((e) => (e < 0 ? `(${nt(e)})` : String(e))).join(" + ")} = ${nt(s)}.`)],
    `Addiere zuerst die Hochzahlen ${es[0]} und ${es[1] < 0 ? `(${nt(es[1])})` : es[1]}: ${es[0]} + ${es[1] < 0 ? `(${nt(es[1])})` : es[1]} = ${nt(es[0] + es[1])}.`)],
  };
}

// potgesetz-gleiche-basis-durch ---------------------------------------------------

function genGleicheBasisDurch(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [b1, b2] = two(rng, [2, 3, 5, 7, 10, 4, 6]);
    const mkLine = (b: number) => {
      const e1 = randInt(rng, 5, 12), e2 = randInt(rng, 2, e1 - 1);
      const g = ng(e1 - e2, { mistakes: [...(isInt(e1 / e2) ? [mk(e1 / e2, "Beim Dividieren werden die Exponenten subtrahiert, nicht dividiert.", undefined, "potgesetz.durch-statt-minus")] : []), mk(e1 + e2, "Beim Dividieren wird subtrahiert.")] });
      return { node: m`${b}^{${e1}} : ${b}^{${e2}} = ${b}^{${g}}`, text: `${b}${supText(e1)} : ${b}${supText(e2)} = ${b}${supText(e1 - e2)}`, b, e1, e2 };
    };
    const l1 = mkLine(b1), l2 = mkLine(b2);
    return { steps: [st("Schreibe als eine Potenz.", [
      l1.node, l2.node,
      tx("Warum subtrahiert man die Exponenten? ", sel(["Weil beim Kürzen so viele Faktoren übrig bleiben.", "Weil man die Exponenten dividiert."], 0, [{ option: 1, message: "Beim Dividieren gleicher Basen werden die Exponenten subtrahiert – nicht dividiert." }]), "."),
    ], `Im Bruch ${b1}${supText(l1.e1)} : ${b1}${supText(l1.e2)} kürzt du ${l1.e2} gleiche Faktoren.`, `${l1.text}; ${l2.text}.`, [wl("aᵐ : aⁿ = aᵐ⁻ⁿ."), wl("Im Zähler bleiben so viele Faktoren übrig, wie der Unterschied der Exponenten angibt.")])] };
  }
  if (level === 2) {
    const v = pick(rng, VARS);
    const e1 = randInt(rng, 1, 6), e2 = randInt(rng, e1 + 1, e1 + 7);
    const g1 = ng(e1 - e2, { signed: true, mistakes: [mk(e2 - e1, "Exponent im Zähler minus Exponent im Nenner.", undefined, "potgesetz.reihenfolge")] });
    const k1 = -randInt(rng, 1, 6), k2 = randInt(rng, -5, 6) || 2;
    const g2 = ng(k1 - k2, { signed: true, mistakes: [mk(k1 + k2, "Beim Dividieren werden die Exponenten subtrahiert."), mk(k2 - k1, "Erster Exponent minus zweiter Exponent.")] });
    return {
      steps: [st("Schreibe als eine Potenz.", shuffle(rng, [m`\frac{${v}^{${e1}}}{${v}^{${e2}}} = ${v}^{${g1}}`, m`10^{${k1}} : 10^{${k2}} = 10^{${g2}}`]),
        `Bei ${v}${supText(e1)} / ${v}${supText(e2)} rechnest du ${e1} − ${e2}. Bei 10${supText(k1)} : 10${supText(k2)} genauso.`, `${v}${supText(e1)}/${v}${supText(e2)} = ${v}${supText(e1 - e2)}; 10${supText(k1)} : 10${supText(k2)} = 10${supText(k1 - k2)}.`,
        [wl(`${e1} − ${e2} = ${nt(e1 - e2)}.`), wl(`${nt(k1)} − ${k2 < 0 ? `(${nt(k2)})` : k2} = ${nt(k1 - k2)}.`)])],
    };
  }
  const v = pick(rng, ["a", "x", "b"]);
  const n = pick(rng, ["n", "k"]);
  const k1 = pick(rng, [2, 3]), c1 = randInt(rng, -2, 3), c2 = randInt(rng, -3, 2);
  const lin = (k: number, c: number) => `${k === 1 ? "" : k}${n}${c === 0 ? "" : c > 0 ? ` + ${c}` : ` - ${-c}`}`;
  const linTip = (k: number, c: number) => (k === 0 ? String(c) : `${k === 1 ? "" : k}${n}${c === 0 ? "" : c > 0 ? `+${c}` : `${c}`}`);
  const tAns = linTip(k1 - 1, c1 - c2);
  const tg1 = tg(tAns, { vars: [n], form: "combined", powers: false, mistakes: [{ term: `${linTip(k1 - 1, c1 + c2)}`, message: "Die ganze Klammer wird abgezogen – auch ihr Vorzeichen ändert sich." }] });
  const w = pick(rng, ["x", "y", "z"]);
  const cD = randInt(rng, 2, 9), cQ = pick(rng, [2, 4, 5, 6, 7, 8, 9].filter((x) => x !== cD)), cN = cD * cQ;
  const e1 = randInt(rng, 3, 9);
  let e2 = randInt(rng, 1, e1 + 3);
  if (e2 === e1) e2 = e1 + 2;
  const gc = ng(cN / cD, { signed: true, mistakes: [mk(cN - cD, "Die Zahlen werden dividiert.")] });
  const ge = ng(e1 - e2, { signed: true, mistakes: isInt(e1 / e2) ? [mk(e1 / e2, "Exponenten subtrahieren, nicht dividieren.")] : [] });
  return {
    steps: [st("Vereinfache.", [
      m`\frac{${v}^{${lin(k1, c1)}}}{${v}^{${lin(1, c2)}}} = ${v}^{${tg1}}`,
      m`\frac{${cN}${w}^{${e1}}}{${cD}${vp(w, e2)}} = ${gc}\,${w}^{${ge}}`,
    ], `Teile ${cN} durch ${cD} und ziehe im Exponenten ${linTip(1, c2)} von ${linTip(k1, c1)} ab.`,
    `(${lin(k1, c1).replace(/-/g, "−")}) − (${lin(1, c2).replace(/-/g, "−")}) = ${lin(k1 - 1, c1 - c2).replace(/-/g, "−")}; ${cN} : ${cD} = ${cN / cD}, ${e1} − ${e2} = ${nt(e1 - e2)}.`,
    [wl("aᵐ : aⁿ = aᵐ⁻ⁿ; beim Subtrahieren eines Terms ändern sich alle Vorzeichen in der Klammer."), wl(`${cN} : ${cD} = ${cN / cD}.`)])],
  };
}

// potgesetz-potenzieren -----------------------------------------------------------

function genPotenzieren(level: Level, rng: Rng): Draft {
  const mulMk = (a: number, b: number) => [mk(a + b, "Beim Potenzieren einer Potenz werden die Exponenten multipliziert, nicht addiert.", `(aᵐ)ⁿ bedeutet n-mal den Faktor aᵐ – das sind n · m Faktoren a.`, "potgesetz.plus-statt-mal")];
  if (level <= 2) {
    const lines: MathContent[] = [];
    const texts: string[] = [];
    let demo = "";
    let firstExpr = "";
    let firstInner = "";
    let firstInnerExp = 0;
    let firstBase: number | string = "";
    let firstOuter = 1;
    const bases = level === 1 ? sample(rng, [2, 3, 5, 7, 10, 4, 6], 2) : sample(rng, VARS, 2);
    const kinds = shuffle(rng, ["np", "pn", "nn"]).slice(0, 2);
    bases.forEach((b, i) => {
      const kind = kinds[i];
      const e1 = level === 1 ? randInt(rng, 2, 5) : kind === "pn" ? randInt(rng, 2, 6) : -randInt(rng, 2, 5);
      const e2 = level === 1 ? randInt(rng, 2, 5) : kind === "np" ? randInt(rng, 2, 5) : -randInt(rng, 2, 4);
      const g = ng(e1 * e2, { signed: true, mistakes: mulMk(e1, e2) });
      lines.push(m`\left(${b}^{${e1}}\right)^{${e2}} = ${b}^{${g}}`);
      texts.push(`(${b}${supText(e1)})${supText(e2)} = ${b}${supText(e1 * e2)}`);
      if (i === 0) {
        demo = `(${b}${supText(e1)})${supText(e2)} = ${b}${supText(e1 * e2)}, denn ${nt(e1)} · ${nt(e2)} = ${nt(e1 * e2)}.`;
        firstExpr = `(${b}${supText(e1)})${supText(e2)}`;
        firstInner = `${b}${supText(e1)}`;
        firstInnerExp = e1;
        firstBase = b;
        firstOuter = e2;
      }
    });
    const reason = tx("Warum multipliziert man die Exponenten? ", sel(["Weil n-mal der Faktor aᵐ genommen wird.", "Weil man die Exponenten wie beim Multiplizieren addiert."], 0, [{ option: 1, message: "Addiert wird bei gleicher Basis (aᵐ · aⁿ) – beim Potenzieren einer Potenz wird multipliziert." }]), ".");
    const powHint = firstInnerExp < 0
      ? `Schreibe ${firstInner} als Bruch: Ein negativer Exponent zählt die Faktoren im Nenner. Wie oft kommt ${firstBase} dort vor?`
      : firstOuter < 0
        ? `Schreibe ${firstExpr} als Kehrwert: Ein negativer äußerer Exponent stellt ${firstInner} in den Nenner. Wie oft kommt ${firstInner} dort vor?`
        : `Schreibe ${firstExpr} aus: ${firstInner} kommt ${firstOuter}-mal als Faktor vor.`;
    return { steps: [st("Schreibe als eine Potenz.", [...lines, reason], powHint, texts.join("; ") + ".", [wl("(aᵐ)ⁿ = aᵐ·ⁿ: Exponenten multiplizieren."), wl(`Konkret: ${demo}`), ...(level === 2 ? [wl("Vorzeichen beim Multiplizieren beachten.")] : [])])] };
  }
  const [b, e1, e2] = pick(rng, [[-2, 3, 2], [-2, 2, 3], [-2, 3, 3], [-3, 2, 2], [-10, 3, 2], [-10, 3, 3], [-1, randInt(rng, 3, 7), randInt(rng, 2, 9)], [-3, 3, 1 + 1]] as [number, number, number][]);
  const ge = ng(e1 * e2, { signed: true, mistakes: mulMk(e1, e2) });
  const val = b ** (e1 * e2);
  const gv = ng(val, { signed: true, mistakes: [mk(-val, `(${nt(b)}) hoch ${e1 * e2}: ${(e1 * e2) % 2 ? "ungerade" : "gerade"} – ${val < 0 ? "negativ" : "positiv"}.`)] });
  const [small, big, k] = pick(rng, [[2, 4, 2], [2, 8, 3], [3, 9, 2], [2, 16, 4], [5, 25, 2], [10, 100, 2], [10, 1000, 3], [3, 27, 3], [2, 32, 5], [6, 36, 2], [7, 49, 2]] as [number, number, number][]);
  const n = randInt(rng, 2, 5) * (coin(rng, 0.3) ? -1 : 1);
  const gs = ng(k * n, { signed: true, mistakes: [mk(k + n, `${big} = ${small}${supText(k)}; beim Potenzieren wird multipliziert.`), mk(n, `Schreibe zuerst ${big} als Potenz von ${small}.`)] });
  return {
    steps: [st("Schreibe als Potenz bzw. berechne.", [
      m`\left(\left(${b}\right)^{${e1}}\right)^{${e2}} = \left(${b}\right)^{${ge}} = ${gv}`,
      m`${vp(big, n)} = ${small}^{${gs}}`,
    ], `Bei ((${nt(b)})${supText(e1)})${supText(e2)} multiplizierst du ${e1} · ${e2}.`,
    `((${nt(b)})${supText(e1)})${supText(e2)} = (${nt(b)})${supText(e1 * e2)} = ${nt(val)}; ${big}${supText(n)} = (${small}${supText(k)})${supText(n)} = ${small}${supText(k * n)}.`,
    [wl(`${e1} · ${e2} = ${e1 * e2}; ${(e1 * e2) % 2 ? "ungerade → negativ" : "gerade → positiv"}.`), wl(`${big} = ${small}${supText(k)}, also ${big}${supText(n)} = ${small}${supText(k * n)}.`)],
    `Zuerst ${big}: Es ist ${small}${supText(k)}. Dann potenzierst du mit ${nt(n)}.`)],
  };
}

// potgesetz-gleicher-exponent -----------------------------------------------------

function genGleicherExponent(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const pool: [number, number][] = [[2, 5], [4, 25], [20, 5], [2, 50], [4, 5], [5, 8], [2, 25], [5, 6], [2, 15], [3, 10]];
    const first = pick(rng, pool);
    const pairs = [first, pick(rng, pool.filter((x) => x[0] * x[1] !== first[0] * first[1]))];
    const items = pairs.map((pr) => {
      const [a, b] = shuffle(rng, pr);
      const p = a * b;
      const n = p === 10 ? randInt(rng, 2, 5) : p === 20 ? randInt(rng, 2, 3) : 2;
      const gb = ng(a * b, { mistakes: [mk(a + b, "Die Basen werden multipliziert.")] });
      const gv = ng((a * b) ** n, { mistakes: [mk(a * b * n, `${a * b}${supText(n)} ist nicht ${a * b} · ${n}.`)] });
      return { node: m`${a}^{${n}} \cdot ${b}^{${n}} = \left(${gb}\right)^{${n}} = ${gv}`, text: `${a}${supText(n)} · ${b}${supText(n)} = (${a} · ${b})${supText(n)} = ${a * b}${supText(n)} = ${fmt((a * b) ** n)}` };
    });
    return { steps: [st("Fasse zusammen und berechne.", items.map((it) => it.node), `Rechne die Basen ${pairs[0][0]} und ${pairs[0][1]} zuerst zusammen.`, items.map((it) => it.text).join("; ") + ".", [wl("aⁿ · bⁿ = (a · b)ⁿ."), wl("Die Basen sind so gewählt, dass ihr Produkt leicht zu potenzieren ist.")])] };
  }
  if (level === 2) {
    if (coin(rng)) {
      const q = randInt(rng, 2, 5), d = randInt(rng, 2, 9);
      const a = q * d;
      const n = q <= 3 ? randInt(rng, 2, 4) : 2;
      const gb = ng(q, { decimal: true, mistakes: [mk(a - d, "Die Basen werden dividiert.")] });
      const gv = ng(q ** n, { decimal: true });
      return { steps: [st("Fasse zusammen und berechne.", [
        m`${a}^{${n}} : ${d}^{${n}} = \left(${gb}\right)^{${n}} = ${gv}`,
        tx(`Warum darf man $${a}^{${n}} : ${d}^{${n}}$ als $(${a} : ${d})^{${n}}$ schreiben? `, sel(["Weil beide Potenzen denselben Exponenten haben und man die Basen dividieren darf.", "Weil man Exponent minus Exponent rechnet."], 0, [{ option: 1, message: "Hier sind die Exponenten gleich – das Gesetz aⁿ : bⁿ = (a : b)ⁿ erlaubt das Dividieren der Basen." }]), "."),
      ], `Teile die Basen ${a} und ${d} und potenziere den Quotienten.`, `${a}${supText(n)} : ${d}${supText(n)} = (${a} : ${d})${supText(n)} = ${q}${supText(n)} = ${q ** n}.`, [wl("aⁿ : bⁿ = (a : b)ⁿ."), wl(`${a} : ${d} = ${q}; ${q}${supText(n)} = ${q ** n}.`)])] };
    }
    const [a, b] = shuffle(rng, pick(rng, [[0.25, 4], [0.5, 6], [0.2, 5], [1.5, 2], [0.5, 8], [2.5, 4], [0.4, 5], [0.125, 8], [0.2, 15], [0.25, 8], [0.5, 4], [1.25, 8], [0.75, 4], [0.2, 20], [2.5, 0.4], [0.5, 10]] as [number, number][]));
    const p = clean(a * b), n = p <= 2 ? randInt(rng, 3, 5) : p <= 3 ? 3 : 2;
    const gb = ng(p, { decimal: true }), gv = ng(clean(p ** n), { decimal: true, mistakes: [mk(clean(p * n), `${fmt(p)}${supText(n)} ist nicht ${fmt(p)} · ${n}.`)] });
    return { steps: [st("Fasse zusammen und berechne.", [m`${a}^{${n}} \cdot ${b}^{${n}} = \left(${gb}\right)^{${n}} = ${gv}`], `Rechne ${fmt(a)} · ${fmt(b)} zuerst, dann hoch ${n}.`, `(${fmt(a)} · ${fmt(b)})${supText(n)} = ${fmt(p)}${supText(n)} = ${fmt(clean(p ** n))}.`, [wl("aⁿ · bⁿ = (a · b)ⁿ."), wl(`${fmt(a)} · ${fmt(b)} = ${fmt(p)}.`)])] };
  }
  if (coin(rng)) {
    const [a, b] = shuffle(rng, pick(rng, [[5, 2], [4, 25], [2, 50], [20, 5], [4, 5], [2, 5], [8, 125], [25, 40], [0.5, 20], [2.5, 4], [0.2, 50]] as [number, number][]));
    const n = -randInt(rng, 1, a * b >= 100 ? 2 : 3);
    const gb = ng(a * b, { decimal: true, signed: true }), gv = ng(clean((a * b) ** n), { decimal: true, signed: true, mistakes: [mk(-((a * b) ** -n), "Ein negativer Exponent bedeutet Kehrwert, nicht „negativ“.")] });
    return { steps: [st("Fasse zusammen und berechne. Gib das Ergebnis als Dezimalzahl an.", [m`${a}^{${n}} \cdot ${b}^{${n}} = \left(${gb}\right)^{${n}} = ${gv}`], `Fasse die Basen ${fmt(a)} und ${fmt(b)} zusammen und behalte den Exponenten ${n}.`, `(${fmt(a)} · ${fmt(b)})${supText(n)} = ${fmt(a * b)}${supText(n)} = 1/${fmt((a * b) ** -n)} = ${fmt(clean((a * b) ** n))}.`, [wl("aⁿ · bⁿ = (a · b)ⁿ – auch für n < 0."), wl(`${a * b}${supText(n)} = 1/${fmt((a * b) ** -n)}.`)])] };
  }
  const k = randInt(rng, 2, 5), n = randInt(rng, 2, k <= 3 ? 4 : 3);
  const [x, y] = pick(rng, [["x", "y"], ["a", "b"], ["r", "s"]]);
  const gv = ng(k ** n, { decimal: true, signed: true, mistakes: [mk(k * n, `${k}${supText(n)} ist nicht ${k} · ${n}.`), mk(k, `Auch die ${k} steht hoch ${n}.`)] });
  const q = randInt(rng, 2, 3), c = randInt(rng, 2, 3), n2 = randInt(rng, 2, 3);
  const gc = ng(q ** n2, { decimal: true, signed: true, mistakes: [mk(q, `Auch die ${q} steht hoch ${n2}.`), mk(q * n2, `${q}${supText(n2)} ist nicht ${q} · ${n2}.`)] });
  const g2 = ng(n2, { decimal: true, signed: true });
  return { steps: [st("Vereinfache.", [m`\frac{\left(${k}${x}\right)^{${n}}}{${x}^{${n}}} = ${gv}`, m`\left(${q * c}${x}${y}\right)^{${n2}} : \left(${c}${x}\right)^{${n2}} = ${gc}\,${y}^{${g2}}`], `Im ersten Bruch kürzt sich ${x}${supText(n)} heraus, im zweiten ${c}${x}.`, `(${k}${x})${supText(n)}/${x}${supText(n)} = ${k}${supText(n)} = ${k ** n}; (${q * c}${x}${y} : ${c}${x})${supText(n2)} = (${q}${y})${supText(n2)} = ${q ** n2}${y}${supText(n2)}.`, [wl(`(${k}${x})${supText(n)} = ${k}${supText(n)} · ${x}${supText(n)}.`), wl(`${q * c}${x}${y} : ${c}${x} = ${q}${y}.`)])] };
}

// potgesetz-welches-gesetz --------------------------------------------------------

const LAWS = ["$a^{m} \\cdot a^{n} = a^{m+n}$", "$a^{m} : a^{n} = a^{m-n}$", "$\\left(a^{m}\\right)^{n} = a^{m \\cdot n}$", "$a^{n} \\cdot b^{n} = \\left(a \\cdot b\\right)^{n}$", "$a^{n} : b^{n} = \\left(a : b\\right)^{n}$"];

function genWelchesGesetz(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const laws = sample(rng, [0, 1, 2, 3, 4], 4);
    const left = laws.map((l) => {
      const pool = VARS.filter((x) => x !== "a" && x !== "b");
      const v = pick(rng, pool), w = pick(rng, pool.filter((x) => x !== v));
      const e1 = randInt(rng, 2, 7), e2 = randInt(rng, 2, 5);
      if (l === 0) return `$${v}^{${e1}} \\cdot ${v}^{${e2}} = ${v}^{${e1 + e2}}$`;
      if (l === 1) return `$${v}^{${e1 + e2}} : ${v}^{${e2}} = ${v}^{${e1}}$`;
      if (l === 2) return `$\\left(${v}^{${e1}}\\right)^{${e2}} = ${v}^{${e1 * e2}}$`;
      if (l === 3) return `$${v}^{${e1}} \\cdot ${w}^{${e1}} = \\left(${v}${w}\\right)^{${e1}}$`;
      return `$${v}^{${e1}} : ${w}^{${e1}} = \\left(${v} : ${w}\\right)^{${e1}}$`;
    });
    const right = shuffle(rng, laws);
    const answer = laws.map((l) => right.indexOf(l));
    const mistakes = laws.flatMap((l, i) => (l === 0 && right.includes(2) ? [{ left: i, right: right.indexOf(2), message: "Hier werden zwei Potenzen multipliziert – nicht eine Potenz potenziert." }] : l === 2 && right.includes(0) ? [{ left: i, right: right.indexOf(0), message: "Hier wird eine Potenz potenziert: Exponenten multiplizieren." }] : []));
    const firstNum = (left[0].match(/\d+/) ?? ["2"])[0];
    return { steps: [st("Ordne jeder Umformung das Potenzgesetz zu, das benutzt wurde.", [{ t: "match", left, right: right.map((l) => LAWS[l]), answer, mistakes }], `In der ersten Umformung kommen Zahlen wie ${firstNum} vor. Sind die Basen gleich oder die Exponenten?`, laws.map((l, i) => `${left[i]} → ${LAWS[l]}`).join("; "), [wl("Gleiche Basis: Exponenten addieren bzw. subtrahieren."), wl("Gleicher Exponent: Basen multiplizieren bzw. dividieren; Potenz einer Potenz: Exponenten multiplizieren.")])] };
  }
  // Stufe 2/3: äquivalente Terme zuordnen
  for (let tries = 0; tries < 50; tries++) {
    const b = level === 2 ? pick(rng, [2, 3, 4, 5, 6, 7, 10]) : pick(rng, ["a", "x", "y", "z", "t"]);
    const cards: { l: string; val: number; msg: string }[] = [];
    if (level === 2) {
      const e1 = randInt(rng, 4, 7), e2 = randInt(rng, 2, e1 - 2), c = pick(rng, [2, 3, 5].filter((x) => x !== b));
      cards.push({ l: `$${b}^{${e1}} \\cdot ${b}^{${e2}}$`, val: e1 + e2, msg: "" });
      cards.push({ l: `$\\left(${b}^{${e1}}\\right)^{${e2}}$`, val: e1 * e2, msg: "Potenz einer Potenz: Exponenten multiplizieren." });
      cards.push({ l: `$${b}^{${e1}} : ${b}^{${e2}}$`, val: e1 - e2, msg: "Dividieren: Exponenten subtrahieren." });
      cards.push({ l: `$${b}^{${e2}} \\cdot ${c}^{${e2}}$`, val: -1000 - (b as number) * c, msg: "" });
      const vals = cards.map((c0) => c0.val);
      if (new Set(vals).size < 4) continue;
      const rightTexts = cards.map((c0) => (c0.val <= -1000 ? `$${(b as number) * c}^{${e2}}$` : `$${b}^{${c0.val}}$`));
      const order = shuffle(rng, [0, 1, 2, 3]);
      const right = order.map((i) => rightTexts[i]);
      const answer = cards.map((_, i) => order.indexOf(i));
      const mistakes = [{ left: 0, right: order.indexOf(1), message: "Gleiche Basis beim Multiplizieren: Exponenten addieren." }, { left: 1, right: order.indexOf(0), message: "Potenz einer Potenz: Exponenten multiplizieren." }];
      return { steps: [st("Ordne jedem Term den äquivalenten (gleichwertigen) Term zu.", [{ t: "match", left: cards.map((c0) => c0.l), right, answer, mistakes }], `Bei ${b}${supText(e1)} · ${b}${supText(e2)} und (${b}${supText(e1)})${supText(e2)}: Welches Gesetz passt?`, cards.map((c0, i) => `${c0.l} = ${rightTexts[i]}`).join("; "), [wl("aᵐ · aⁿ = aᵐ⁺ⁿ, aᵐ : aⁿ = aᵐ⁻ⁿ, (aᵐ)ⁿ = aᵐ·ⁿ."), wl("aⁿ · bⁿ = (ab)ⁿ.")])] };
    }
    // Stufe 3: zwei Gesetze nacheinander
    const p = randInt(rng, 2, 4), q = randInt(rng, 2, 5), r = randInt(rng, 2, 3), s = randInt(rng, 2, 4);
    const list = [
      { l: `$\\left(${b}^{${p}} \\cdot ${b}^{${q}}\\right)^{${r}}$`, val: (p + q) * r },
      { l: `$\\left(${b}^{${p + q}}\\right)^{${r}} : ${b}^{${s}}$`, val: (p + q) * r - s },
      { l: `$${b}^{${s}} \\cdot \\left(${b}^{${p}}\\right)^{${q}}$`, val: s + p * q },
      { l: `$\\left(${b}^{${p * s + q}} : ${b}^{${q}}\\right)^{${r}}$`, val: p * s * r },
    ];
    if (new Set(list.map((x) => x.val)).size < 4) continue;
    const order = shuffle(rng, [0, 1, 2, 3]);
    const right = order.map((i) => `$${b}^{${list[i].val}}$`);
    // typische Fehler: Exponenten addiert statt multipliziert
    const wrongVals = [p + q + r, p + q + r - s, s + p + q, p * s + r];
    const specific = wrongVals.flatMap((wv, i) => { const j = list.findIndex((x, k) => k !== i && x.val === wv); return j >= 0 ? [{ left: i, right: order.indexOf(j), message: "Beim Potenzieren einer Potenz werden die Exponenten multipliziert, nicht addiert." }] : []; });
    // jede andere falsche Paarung: allgemeiner Hinweis
    const general = list.flatMap((_, i) => order.map((_, rj) => rj).filter((rj) => rj !== order.indexOf(i) && !specific.some((sp) => sp.left === i && sp.right === rj)).map((rj) => ({ left: i, right: rj, message: "Rechne den Exponenten Schritt für Schritt aus: erst die Klammer, dann den Rest." })));
    const mistakes = [...specific, ...general];
    return { steps: [st("Ordne jedem Term den äquivalenten (gleichwertigen) Term zu.", [{ t: "match", left: list.map((x) => x.l), right, answer: list.map((_, i) => order.indexOf(i)), ...(mistakes.length ? { mistakes } : {}) }], `Nimm (${b}${supText(p)} · ${b}${supText(q)}) hoch ${r}: Fasse zuerst die Klammer zusammen.`, list.map((x) => `${x.l} = $${b}^{${x.val}}$`).join("; "), [wl("Zuerst innen zusammenfassen, dann das zweite Gesetz."), wl("Exponenten: addieren (mal), subtrahieren (durch), multiplizieren (hoch).")])] };
  }
  return genWelchesGesetz(1, rng);
}

// potgesetz-summen ----------------------------------------------------------------

function genSummen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const lines: MathContent[] = [];
    const texts: string[] = [];
    const bases = sample(rng, [2, 3, 5, 7, 10, "x", "a"], 2);
    let firstSumHint = "";
    bases.forEach((b, i) => {
      const n = randInt(rng, 2, 6), a = randInt(rng, 2, 9), c = randInt(rng, 1, 9);
      const minus = i === 1 && a > c;
      const res = minus ? a - c : a + c;
      const keep = `Lass die Potenz ${b}${supText(n)} stehen und fasse nur die Zahlen davor zusammen.`;
      const gc = ng(res, { signed: true, mistakes: [mk(a * c, "Gleiche Potenzen fasst man wie gleichartige Glieder zusammen. Nur die Zahlen davor werden verrechnet.")] });
      const ge = ng(n, { signed: true, mistakes: [mk(2 * n, "Beim Zusammenfassen bleibt die Potenz gleich. Der Exponent verdoppelt sich nicht.", undefined, "potgesetz.summe-als-produkt"), ...(typeof b === "number" ? [mk(n + 1, keep)] : [])] });
      lines.push(m`${a} \cdot ${b}^{${n}} ${minus ? "-" : "+"} ${c === 1 ? "" : `${c} \\cdot `}${b}^{${n}} = ${gc} \cdot ${b}^{${ge}}`);
      texts.push(`${a} · ${b}${supText(n)} ${minus ? "−" : "+"} ${c === 1 ? "" : `${c} · `}${b}${supText(n)} = ${res} · ${b}${supText(n)}`);
      if (i === 0) firstSumHint = `Was passiert mit der Potenz ${b}${supText(n)}, wenn du ${a} · ${b}${supText(n)} und ${c === 1 ? "" : `${c} · `}${b}${supText(n)} zusammenfasst? Was rechnest du mit den Zahlen davor?`;
    });
    return { steps: [st("Fasse zusammen.", lines, firstSumHint, texts.join(".\n") + ".", [wl("Gleiche Potenzen ausklammern: a · bⁿ + c · bⁿ = (a + c) · bⁿ."), wl("Der Exponent bleibt gleich.")])] };
  }
  if (level === 2) {
    // etwa die Hälfte wahre Behauptungen (Doppelte, Produkt als Kontrast), sonst typische falsche Regeln für Summen und Differenzen
    const wantTrue = coin(rng);
    const kind = wantTrue ? pick(rng, ["double", "double", "prod"]) : pick(rng, ["sum", "sum", "diff", "double"]);
    const name = pick(rng, NAMES10);
    let b = pick(rng, [2, 3, 4, 5, 10, 2]), m1 = randInt(rng, 2, b === 2 ? 6 : b === 3 ? 4 : 3), n1 = randInt(rng, 1, m1);
    let minus = false, otherExp = m1 + n1;
    const prod = kind === "prod";
    if (kind === "diff") { if (m1 === n1) m1 += 1; minus = true; otherExp = m1 - n1; }
    if (kind === "double") { b = 2; n1 = m1; otherExp = wantTrue ? m1 + 1 : 2 * m1; }
    const sum = prod ? b ** m1 * b ** n1 : minus ? b ** m1 - b ** n1 : b ** m1 + b ** n1;
    const otherVal = b ** otherExp;
    // 2² − 2¹ = 2¹ würde die Botschaft widerlegen
    if (minus && sum === otherVal) return genSummen(2, rng);
    const g0 = ng(b ** m1), g1 = ng(b ** n1), g2 = ng(sum), g3 = ng(otherVal);
    const other = vp(b, otherExp);
    const opTex = prod ? "\\cdot" : minus ? "-" : "+";
    const left = `${b}^{${m1}} ${opTex} ${vp(b, n1)}`;
    const holds = sum === otherVal;
    const op = prod ? "·" : minus ? "−" : "+";
    const pw = (e: number) => `${b}${e === 1 ? "" : supText(e)}`;
    const leftTxt = `${pw(m1)} ${op} ${pw(n1)}`;
    const wrongRule = minus ? "Beim Subtrahieren darf man die Exponenten nicht subtrahieren." : "Beim Addieren darf man die Exponenten nicht addieren. Das gilt nur beim Multiplizieren.";
    const verdict = sel(["Die Behauptung stimmt.", "Die Behauptung stimmt nicht."], holds ? 0 : 1,
      holds ? [{ option: 1, message: "Rechne beide Terme aus. Sie haben denselben Wert." }] : [{ option: 0, message: `${wrongRule} Vergleiche ${sum} und ${otherVal}.` }]);
    verdict.mistakes = verdict.mistakes?.map((x) => ({ ...x, row: 3 }));
    const double2 = kind === "double" && holds ? ` Zwei gleiche Summanden sind 2 · ${pw(m1)} = ${pw(m1 + 1)}.` : prod ? " Beim Multiplizieren werden die Exponenten addiert." : "";
    return {
      steps: [st("Prüfe die Behauptung. Rechne dazu beide Terme aus.", [
        tx(`${name} behauptet: $${left} = ${other}$`),
        m`${left} = ${g0} ${opTex} ${g1} = ${g2}`,
        m`${other} = ${g3}`,
        tx(verdict),
      ], kind === "double" ? `Welchen Wert hat die Potenz ${pw(m1)}? Rechne damit die linke Seite der Behauptung aus.` : "Rechne die beiden Potenzen der linken Seite einzeln aus. Welchen Wert hat dann die linke Seite?",
      `${leftTxt} = ${sum} und ${pw(otherExp)} = ${otherVal}. ${holds ? "Beide Terme sind gleich, die Behauptung stimmt." : "Die Werte sind verschieden, die Behauptung stimmt nicht."}${double2}`,
      [
        { title: "Behauptung", text: `${name} wendet ein Potenzgesetz auf ${leftTxt} an. Du prüfst es, indem du beide Terme ausrechnest.` },
        { title: "Linker Term", text: `Du rechnest zuerst die Potenzen aus. Dann ${prod ? "multiplizierst" : minus ? "subtrahierst" : "addierst"} du.`, math: `${left} = ${b ** m1} ${opTex} ${b ** n1} = ${sum}` },
        { title: "Rechter Term", text: "Du rechnest die Potenz aus.", math: `${other} = ${otherVal}` },
        { title: "Antwort", text: holds ? `Beide Terme haben den Wert ${sum}. Die Behauptung stimmt.${double2}` : `${sum} und ${otherVal} sind verschieden. Die Behauptung stimmt nicht. Potenzgesetze gelten für Produkte und Quotienten, nicht für Summen und Differenzen.` },
      ],
      kind === "double" ? `Rechne zuerst ${pw(m1)} aus. Rechne danach ${pw(otherExp)} aus.` : `Rechne zuerst ${pw(m1)} aus, dann die zweite Potenz. Rechne danach ${pw(otherExp)} aus.`)],
    };
  }
  const v = pick(rng, ["a", "x", "b", "y"]);
  const hi = randInt(rng, 3, 5), lo = randInt(rng, 1, hi - 1);
  const a = randInt(rng, 2, 7), c = randInt(rng, 1, a - 1), d = randInt(rng, 1, 6), f = randInt(rng, -4, 4) || 1;
  const coefHi = a - c, coefLo = d + f;
  const tm = (k: number, e: number) => `${k === 1 ? "" : k}${v}${e === 1 ? "" : supText(e)}`;
  const tip = (k: number, e: number) => `${k === 1 ? "" : k === -1 ? "-" : k}${v}${e === 1 ? "" : `^${e}`}`;
  const parts = [tip(coefHi, hi), coefLo === 0 ? "" : tip(coefLo, lo)].filter(Boolean).join("+").replace(/\+-/g, "-");
  const shown = `${a}${v}^{${hi}} - ${c === 1 ? "" : c}${v}^{${hi}} + ${d === 1 ? "" : d}${v}^{${lo}} ${f < 0 ? "-" : "+"} ${Math.abs(f) === 1 ? "" : Math.abs(f)}${v}^{${lo}}`.replace(/\^\{1\}/g, "");
  const gap = tg(parts, { form: "combined", vars: [v], mistakes: [{ term: tip(coefHi + coefLo, hi), message: `${v}${supText(hi)} und ${v}${lo === 1 ? "" : supText(lo)} sind keine gleichartigen Glieder.` }, { term: tip(a + c, hi) + "+" + tip(coefLo, lo), message: `Minus ${c === 1 ? "" : c}${v}${supText(hi)} wird abgezogen.` }] });
  const lower = coefLo === 0 ? null : lo;
  const gg = gcd2(Math.abs(coefHi), Math.abs(coefLo || 1));
  const factored = lower === null ? null : `${gg === 1 ? "" : gg}${v}${lower === 1 ? "" : `^${lower}`}(${tip(coefHi / gg, hi - lower)}${coefLo < 0 ? "-" : "+"}${Math.abs(coefLo) / gg})`;
  const gapF = factored ? tg(factored, { form: "factored", vars: [v] }) : null;
  return {
    steps: [st(gapF ? "Fasse so weit wie möglich zusammen. Klammere dann einen möglichst großen gemeinsamen Faktor aus." : "Fasse so weit wie möglich zusammen.", gapF ? [m`${shown} = ${gap}`, m`= ${gapF}`] : [m`${shown} = ${gap}`], `Sortiere nach gleicher Hochzahl: ${tm(a, hi)} und ${tm(c, hi)} gehören zusammen, ${tm(d, lo)} und ${tm(Math.abs(f), lo)} auch. Welches Vorzeichen steht jeweils vor dem zweiten Glied?`,
      `${a} − ${c} = ${coefHi} (bei ${v}${supText(hi)}), ${d} ${f < 0 ? "−" : "+"} ${Math.abs(f)} = ${nt(coefLo)} (bei ${v}${lo === 1 ? "" : supText(lo)}).`,
      [wl(`Glieder mit ${v}${supText(hi)}: ${a} − ${c} = ${coefHi}.`), wl(`Glieder mit ${v}${lo === 1 ? "" : supText(lo)}: ${d} ${f < 0 ? "−" : "+"} ${Math.abs(f)} = ${nt(coefLo)}.`), ...(factored ? [wl(`Ausklammern: ${factored.replace(/\^(\d+)/g, (_, e: string) => supText(Number(e))).replace(/-/g, " − ").replace(/\+/g, " + ")}.`)] : [])],
      `Von ${tm(a, hi)} wird ${tm(c, hi)} abgezogen. Wie viele ${v}${supText(hi)} bleiben übrig?`)],
  };
}

// potgesetz-terme -----------------------------------------------------------------

function genTerme(level: Level, rng: Rng): Draft {
  // Stufe 1/2 mit Koeffizienten- und Exponentenfeldern (erzwingt die zusammengefasste Form)
  if (level === 1) {
    const v = pick(rng, VARS), w = pick(rng, VARS.filter((x) => x !== v));
    const k = randInt(rng, 2, 5), n = k <= 3 ? randInt(rng, 2, 4) : 2;
    const gk = ng(k ** n, { mistakes: [mk(k, `Auch die ${k} wird hoch ${n} genommen.`), mk(k * n, `${k}${supText(n)} ist nicht ${k} · ${n}.`)] });
    const gn = ng(n);
    const e1 = randInt(rng, 2, 5), e2 = randInt(rng, 2, 5), e3 = randInt(rng, 2, 4);
    const g1 = ng(e1 + e2, { mistakes: [mk(e1 * e2, "Beim Multiplizieren werden die Exponenten addiert.")] }), g3 = ng(e3);
    return { steps: [st("Vereinfache.", [
      m`\left(${k}${v}\right)^{${n}} = ${gk}\,${v}^{${gn}}`,
      m`${v}^{${e1}} \cdot ${w}^{${e3}} \cdot ${v}^{${e2}} = ${v}^{${g1}}\,${w}^{${g3}}`,
      tx(`Was passiert in $(${k}${v})^{${n}}$ mit der ${k}? `, sel(["Sie wird mitpotenziert.", "Sie bleibt als Faktor erhalten."], 0, [{ option: 1, message: `Jeder Faktor in der Klammer wird potenziert: (${k}${v})${supText(n)} = ${k}${supText(n)}${v}${supText(n)}.` }]), "."),
    ], `Schreibe (${k}${v})${supText(n)} als Produkt aus ${n} gleichen Klammern und zähle, wie oft ${k} darin vorkommt.`,
      `(${k}${v})${supText(n)} = ${k ** n}${v}${supText(n)}; ${v}${supText(e1)} · ${w}${supText(e3)} · ${v}${supText(e2)} = ${v}${supText(e1 + e2)}${w}${supText(e3)}.`,
      [wl(`(ab)ⁿ = aⁿbⁿ: ${k}${supText(n)} = ${k ** n}.`), wl(`${e1} + ${e2} = ${e1 + e2}.`)])] };
  }
  if (level === 2) {
    const [x, y] = pick(rng, [["a", "b"], ["x", "y"], ["r", "s"], ["u", "v"]]);
    let p = 0, q = 0, n = 0, d1 = 0, d2 = 0, ex = 0, ey = 0;
    for (let i = 0; i < 50; i++) {
      p = randInt(rng, 2, 4); q = randInt(rng, 1, 3); n = randInt(rng, 2, 3); d1 = randInt(rng, 1, p * n - 2); d2 = randInt(rng, 1, q * n - 2);
      ex = p * n - d1; ey = q * n - d2;
      if (ex >= 2 && ey >= 2) break;
    }
    if (ex < 2 || ey < 2) { p = 3; q = 2; n = 2; d1 = 2; d2 = 1; ex = 4; ey = 3; }
    const gx = ng(ex, { mistakes: [mk(p + n - d1, "Potenz einer Potenz: Exponenten multiplizieren, nicht addieren.")] }), gy = ng(ey);
    const c = randInt(rng, 2, 3), e = randInt(rng, 2, 4), f = randInt(rng, 1, 3);
    const gc = ng(c * c, { mistakes: [mk(c, `Auch die ${c} wird quadriert.`), mk(2 * c, `${c}² ist nicht ${c} · 2.`)] });
    const ge = ng(2 * e + f, { mistakes: [mk(e + 2 + f, "(aᵐ)² = a²ᵐ: Exponent verdoppeln.")] });
    return { steps: [st("Vereinfache. Schreibe jede Variable nur einmal als Potenz.", [
      m`\left(${x}^{${p}}${vp(y, q)}\right)^{${n}} : \left(${vp(x, d1)}${vp(y, d2)}\right) = ${x}^{${gx}}\,${y}^{${gy}}`,
      m`\left(${c}${x}^{${e}}\right)^{2} \cdot ${vp(x, f)} = ${gc}\,${x}^{${ge}}`,
    ], `Potenziere in (${x}${supText(p)}${y}${q === 1 ? "" : supText(q)}) hoch ${n} zuerst jeden Faktor in der Klammer.`,
    `(${x}${supText(p)}${y}${q === 1 ? "" : supText(q)})${supText(n)} = ${x}${supText(p * n)}${y}${supText(q * n)}; geteilt: ${x}${supText(ex)}${y}${supText(ey)}. (${c}${x}${supText(e)})² · ${x}${f === 1 ? "" : supText(f)} = ${c * c}${x}${supText(2 * e + f)}.`,
    [wl(`(${x}${supText(p)}${y}${q === 1 ? "" : supText(q)})${supText(n)} = ${x}${supText(p * n)}${y}${supText(q * n)}.`), wl(`Dividieren: ${p * n} − ${d1} = ${ex}, ${q * n} − ${d2} = ${ey}.`)])] };
  }
  // Stufe 3: negative Exponenten, Ergebnis ohne negative Exponenten als Bruch
  const [x, y] = pick(rng, [["a", "b"], ["x", "y"], ["r", "s"], ["m", "n"]]);
  const [cN, cD] = pick(rng, [[6, 3], [8, 2], [10, 5], [12, 4], [9, 3], [4, 2], [15, 5], [14, 7], [2, 1], [3, 1]] as [number, number][]);
  const k = cN / cD;
  let a1 = -randInt(rng, 1, 4), a2 = randInt(rng, 1, 4), b1 = randInt(rng, 1, 5), b2 = -randInt(rng, 1, 3);
  if (coin(rng)) { [a1, b1] = [b1, a1]; [a2, b2] = [b2, a2]; }
  const ea = a1 - a2, eb = b1 - b2;
  if (ea === 0 || eb === 0 || Math.sign(ea) === Math.sign(eb)) return genTerme(3, rng);
  const posV = ea > 0 ? x : y, posE = ea > 0 ? ea : eb, negV = ea > 0 ? y : x, negE = ea > 0 ? -eb : -ea;
  // Koeffizient und Exponenten als eigene Felder (erzwingt die vereinfachte Form)
  const wrongE = Math.abs(ea > 0 ? a1 + a2 : b1 + b2);
  const gk = ng(k, { mistakes: [mk(cN, `Kürze noch: ${cN} : ${cD}.`), mk(cN * cD, "Die Zahlen werden dividiert, nicht multipliziert.")] });
  const gP = ng(posE, { mistakes: wrongE !== posE && wrongE > 0 ? [mk(wrongE, "Beim Dividieren werden die Exponenten subtrahiert – achte auf die Minuszeichen.")] : [] });
  const gQ = ng(negE, { mistakes: [mk(-negE, "Im Nenner steht der Exponent ohne Minus.")] });
  const tv = (v: string, e: number) => (e === 1 ? v : `${v}^{${e}}`);
  return {
    steps: [st("Vereinfache. Das Ergebnis soll keine negativen Exponenten enthalten.", [
      m`\frac{${cN}${tv(x, a1)}${tv(y, b1)}}{${cD === 1 ? "" : cD}${tv(x, a2)}${tv(y, b2)}} = \frac{${gk}\,${posV}^{${gP}}}{${negV}^{${gQ}}}`,
    ], `Was ergibt ${cN} : ${cD}, und wie verändern sich die Hochzahlen von ${x} und ${y}?`,
    `${cN} : ${cD} = ${k}; ${x}: ${nt(a1)} − ${a2 < 0 ? `(${nt(a2)})` : a2} = ${nt(ea)}; ${y}: ${nt(b1)} − ${b2 < 0 ? `(${nt(b2)})` : b2} = ${nt(eb)}. Ergebnis ${k === 1 ? "" : k}${posV}${supText(posE)} / ${negV}${supText(negE)}.`,
    [wl(`Zahlen: ${cN} : ${cD} = ${k}.`), wl(`${x}${supText(ea)}, ${y}${supText(eb)}.`), wl(`${negV}${supText(-negE)} = 1/${negV}${supText(negE)}: in den Nenner.`)],
    `Bei ${x}: ${nt(a1)} − ${a2 < 0 ? `(${nt(a2)})` : a2}. Bei ${y}: ${nt(b1)} − ${b2 < 0 ? `(${nt(b2)})` : b2}.`)],
  };
}

// potgesetz-fehler ----------------------------------------------------------------

function genGesetzFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES10);
  const b = pick(rng, [2, 3, 5]), v = pick(rng, VARS);
  const e1 = randInt(rng, 2, 5), e2 = randInt(rng, 2, 4);
  // richtige Umformungen als Ablenker
  const rights = shuffle(rng, [
    `$${v}^{${e1 + e2}} : ${v}^{${e2}} = ${v}^{${e1}}$`,
    `$\\left(${v}^{${e1}}\\right)^{${e2}} = ${v}^{${e1 * e2}}$`,
    `$${b}^{${e1}} \\cdot ${b}^{${e2}} = ${b}^{${e1 + e2}}$`,
    `$2^{${e2}} \\cdot 5^{${e2}} = 10^{${e2}}$`,
    `$${v}^{${e1}} \\cdot ${v}^{-${e1}} = 1$`,
    `$${v}^{${e2}} + ${v}^{${e2}} = 2${v}^{${e2}}$`,
  ]);
  let wrongText = "", msg = "", correction: Content, expl = "", expr = "", probeHint = "", probeRetry = "", solveHint = "";
  if (level === 1) {
    const w = pick(rng, VARS.filter((x) => x !== v));
    const f1 = randInt(rng, 3, 6), f2 = randInt(rng, 2, 5);
    wrongText = `$${w}^{${f1}} \\cdot ${w}^{${f2}} = ${w}^{${f1 * f2}}$`;
    expr = `${w}${supText(f1)} · ${w}${supText(f2)}`;
    probeHint = `Setze in jeder Umformung mit einer Variablen für sie eine einfache Zahl ein und vergleiche beide Seiten. Zeilen ohne Variable rechnest du einfach aus.`;
    probeRetry = `Rechne in der ersten Umformung zuerst die linke Seite aus, dann die rechte.`;
    solveHint = `Welches Gesetz gilt für ${w}${supText(f1)} · ${w}${supText(f2)}: Werden die Hochzahlen ${nt(f1)} und ${nt(f2)} addiert oder multipliziert?`;
    msg = "Beim Multiplizieren werden die Exponenten addiert.";
    correction = m`${w}^{${f1}} \cdot ${w}^{${f2}} = ${w}^{${ng(f1 + f2, { mistakes: [mk(f1 * f2, "Exponenten addieren, nicht multiplizieren.", undefined, "potgesetz.mal-statt-plus")] })}}`;
    expl = `${w}${supText(f1)} · ${w}${supText(f2)} = ${w}${supText(f1 + f2)}, nicht ${w}${supText(f1 * f2)}.`;
  } else if (level === 2) {
    const [p, q] = pick(rng, [[2, 3], [2, 5], [3, 4], [2, 7], [3, 5]] as [number, number][]);
    const f1 = randInt(rng, 2, 3), f2 = randInt(rng, 2, 3);
    expr = `${p}${supText(f1)} · ${q}${supText(f2)}`;
    probeHint = `Rechne bei jeder Umformung beide Seiten aus (für Buchstaben die Zahl 2 einsetzen). Stimmen beide Seiten überein?`;
    probeRetry = `Beginne mit der obersten Umformung: Rechne zuerst die linke Seite aus, dann die rechte.`;
    solveHint = `Gleiche Basis oder gleicher Exponent? Woran erkennst du das bei ${expr}?`;
    if (f1 !== f2) {
      wrongText = `$${p}^{${f1}} \\cdot ${q}^{${f2}} = ${p * q}^{${f1 + f2}}$`;
      msg = "Verschiedene Basen und verschiedene Exponenten lassen sich nicht zu einer Potenz zusammenfassen.";
      correction = m`${p}^{${f1}} \cdot ${q}^{${f2}} = ${ng(p ** f1 * q ** f2, { mistakes: [mk((p * q) ** (f1 + f2), "Die Basen darf man nicht zusammenlegen – rechne die Potenzen einzeln aus.")] })}`;
      expl = `${p}${supText(f1)} · ${q}${supText(f2)} = ${p ** f1} · ${q ** f2} = ${p ** f1 * q ** f2}.`;
    } else {
      wrongText = `$${p}^{${f1}} \\cdot ${q}^{${f1}} = ${p * q}^{${2 * f1}}$`;
      msg = "Bei gleichem Exponenten werden die Basen multipliziert – der Exponent bleibt.";
      correction = m`${p}^{${f1}} \cdot ${q}^{${f1}} = ${p * q}^{${ng(f1, { mistakes: [mk(2 * f1, "Der Exponent bleibt gleich: aⁿ · bⁿ = (ab)ⁿ.")] })}}`;
      expl = `${p}${supText(f1)} · ${q}${supText(f1)} = ${p * q}${supText(f1)}.`;
    }
  } else if (coin(rng)) {
    const c = pick(rng, [2, 3, 5]), n = randInt(rng, 3, 7);
    expr = `${c}${supText(n)} + ${c}${supText(n)}`;
    probeHint = `Rechne bei jeder Umformung beide Seiten aus (für Buchstaben die Zahl 2 einsetzen). Stimmen beide Seiten überein?`;
    probeRetry = `Beginne mit der obersten Umformung: Rechne zuerst die linke Seite aus, dann die rechte.`;
    solveHint = `Bei ${expr}: Addierst du die Potenzen oder multiplizierst du sie? Was folgt daraus für die Hochzahl?`;
    if (c === 2) {
      wrongText = `$2^{${n}} + 2^{${n}} = 2^{${2 * n}}$`;
      msg = "Eine Summe ist kein Produkt: 2ⁿ + 2ⁿ = 2 · 2ⁿ.";
      correction = m`2^{${n}} + 2^{${n}} = 2^{${ng(n + 1, { mistakes: [mk(2 * n, "Addieren ist nicht Multiplizieren."), mk(n, "Zwei gleiche Summanden: 2 · 2ⁿ.")] })}}`;
      expl = `2${supText(n)} + 2${supText(n)} = 2 · 2${supText(n)} = 2${supText(n + 1)}.`;
    } else {
      wrongText = `$${c}^{${n}} + ${c}^{${n}} = ${c}^{${2 * n}}$`;
      msg = `Eine Summe ist kein Produkt: ${c}ⁿ + ${c}ⁿ = 2 · ${c}ⁿ.`;
      correction = m`${c}^{${n}} + ${c}^{${n}} = ${ng(2, { mistakes: [mk(c, "Es sind zwei gleiche Summanden.")] })} \cdot ${c}^{${ng(n, { mistakes: [mk(2 * n, "Der Exponent bleibt gleich.")] })}}`;
      expl = `${c}${supText(n)} + ${c}${supText(n)} = 2 · ${c}${supText(n)}.`;
    }
  } else {
    const w = pick(rng, ["a", "x", "b"]), k = randInt(rng, 1, 6);
    wrongText = `$\\left(${w} + ${k}\\right)^{2} = ${w}^{2} + ${k * k}$`;
    expr = `(${w} + ${k})²`;
    probeHint = `Rechne bei jeder Umformung beide Seiten aus (für Buchstaben die Zahl 2 einsetzen). Stimmen beide Seiten überein?`;
    probeRetry = `Beginne mit der obersten Umformung: Rechne zuerst die linke Seite aus, dann die rechte.`;
    solveHint = `Bei (${w} + ${k})² hilft die erste binomische Formel: Welche drei Terme gehören dazu?`;
    msg = "Eine Summe in der Klammer darf man nicht gliedweise potenzieren. Nutze die binomische Formel.";
    correction = m`\left(${w} + ${k}\right)^{2} = ${tg(`${w}^2+${2 * k}${w}+${k * k}`, { form: "combined", vars: [w], mistakes: [{ term: `${w}^2+${k * k}`, message: "Das gemischte Glied 2ab fehlt." }, { term: `${w}^2+${k}${w}+${k * k}`, message: `Das gemischte Glied ist 2 · ${w} · ${k} = ${2 * k}${w}.` }] })}`;
    expl = `(${w} + ${k})² = ${w}² + ${2 * k}${w} + ${k * k} (1. binomische Formel).`;
  }
  const opts = [wrongText, ...rights.slice(0, 3)];
  const ch = single(rng, wrongText, opts.slice(1).map((t) => ({ text: t, msg: "Diese Umformung stimmt." })));
  return {
    intro: [tx(`${name} hat umgeformt. Genau eine Umformung ist falsch.`)],
    steps: [
      st("Tippe die falsche Umformung an.", [ch], probeHint, `Falsch ist ${wrongText}. ${msg}`, [wl(msg)], probeRetry || undefined),
      st("Korrigiere die falsche Umformung.", [correction], solveHint, expl, [wl(msg), wl(expl)]),
    ],
  };
}

// @@2.5
// ===========================================================================
// 2.5 n-te Wurzeln und Potenzen mit rationalen Exponenten

/** Wurzel-Kandidaten: [n, k] mit kⁿ überschaubar */
const ROOTS: [number, number][] = [
  ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => [3, k] as [number, number]), ...[2, 3, 4, 5, 6, 10].map((k) => [4, k] as [number, number]),
  ...[2, 3, 4, 10].map((k) => [5, k] as [number, number]), [6, 2], [6, 3], [7, 2], [10, 2],
];
/** Bruchwort zum Wurzelexponenten: 3 → „Drittel“ */
const TEILWORT: Record<number, string> = { 3: "Drittel", 4: "Viertel", 5: "Fünftel", 6: "Sechstel", 7: "Siebentel", 8: "Achtel", 9: "Neuntel", 10: "Zehntel" };

// nwurzel-berechnen ---------------------------------------------------------------

function genNwurzelBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    // Schritt 1: drei Wurzeln. Schritt 2: Probe zu einer vierten (die Frage verrät so kein Ergebnis aus Schritt 1)
    const four = sample(rng, ROOTS.filter(([n, k]) => n <= 6 && k ** n <= 1300), 4);
    const picks = four.slice(0, 3);
    const [n4, k4] = four[3];
    const lines = picks.map(([n, k]) => m`${troot(n, k ** n)} = ${ng(k, { mistakes: [mk(clean(k ** n / n), `Die ${wz(n)} ist nicht ein ${TEILWORT[n] ?? `${n}-tel`} der Zahl.`, undefined, "wurzel.geteilt"), mk(k + 1, `Probe: ${k + 1}${supText(n)} = ${(k + 1) ** n}.`), mk(k - 1, `Probe: ${k - 1}${supText(n)} = ${(k - 1) ** n}.`)] })}`);
    const [n0, k0] = picks[0];
    const holds = coin(rng);
    const claim = holds ? k4 : k4 === 2 || coin(rng) ? k4 + 1 : k4 - 1;
    const a4 = k4 ** n4, power = claim ** n4;
    const name = pick(rng, NAMES10);
    const gp = ng(power, { mistakes: claim * n4 !== power ? [mk(claim * n4, `${claim}${supText(n4)} ist nicht ${claim} · ${n4}. Multipliziere ${n4}-mal ${claim} mit sich selbst.`)] : [] });
    const compare = `Vergleiche dein Ergebnis der Probe mit ${fmt(a4)}. Sind die Zahlen gleich?`;
    const verdict = sel(["Die Behauptung stimmt.", "Die Behauptung stimmt nicht."], holds ? 0 : 1, [{ option: holds ? 1 : 0, message: compare }]);
    verdict.mistakes = verdict.mistakes?.map((x) => ({ ...x, row: 2 }));
    return {
      parts: four.map(([n, k]) => `${n}|${k}`),
      steps: [
        st("Berechne.", lines, `Zerlege ${fmt(k0 ** n0)} in ${n0} gleiche Faktoren.`,
          cap(picks.map(([n, k]) => `$${rtx(n, nx(k ** n))} = ${k}$, denn ${k}${supText(n)} = ${fmt(k ** n)}`).join("; ") + "."),
          [wl("ⁿ√a ist die nichtnegative Zahl, die hoch n genommen a ergibt."), wl("Probe durch Potenzieren.")]),
        st("Prüfe die Behauptung mit einer Probe.", [
          tx(`${name} behauptet: $${troot(n4, a4)} = ${claim}$`),
          m`${claim}^{${n4}} = ${gp}`,
          tx(verdict),
        ], `Rechne ${claim}${supText(n4)} aus. Was müsste herauskommen, wenn die Behauptung stimmt?`,
        `${claim}${supText(n4)} = ${fmt(power)}. ${holds ? `Das ist ${fmt(a4)}, die Behauptung stimmt.` : `Das ist nicht ${fmt(a4)}, die Behauptung stimmt nicht. Richtig ist $${rtx(n4, nx(a4))} = ${k4}$.`}`,
        [
          { title: "Probe", text: `Stimmt $${rtx(n4, nx(a4))} = ${claim}$, dann ergibt ${claim} hoch ${n4} genau ${fmt(a4)}.` },
          { title: "Rechnung", text: `Du multiplizierst ${n4}-mal ${claim} mit sich selbst.`, math: `${claim}^{${n4}} = ${Array(n4).fill(claim).join(" \\cdot ")} = ${nx(power)}` },
          { title: "Antwort", text: holds ? `${fmt(power)} ist ${fmt(a4)}. Die Behauptung stimmt.` : `${fmt(power)} ist nicht ${fmt(a4)}. Die Behauptung stimmt nicht.` },
        ],
        `Rechne Schritt für Schritt: erst ${claim} · ${claim}, dann weiter mit ${claim}. Vergleiche am Ende mit ${fmt(a4)}.`),
      ],
    };
  }
  if (level === 2) {
    const n = pick(rng, [3, 3, 4, 5]);
    const [p, q] = pick(rng, (n === 3 ? [[2, 5], [1, 2], [2, 3], [3, 4], [1, 3], [4, 5], [3, 5], [1, 4], [5, 6], [3, 10]] : n === 4 ? [[1, 2], [2, 3], [1, 3], [3, 4], [3, 2], [1, 5]] : [[1, 2], [2, 3], [1, 3]]) as [number, number][]);
    const f = fracGaps(p, q);
    f.num.mistakes = isInt(p ** n / n) && p ** n / n !== p ? [mk(p ** n / n, `Die ${wz(n)} ist nicht der ${ORD[n] ?? `${n}-te`} Teil – welche Zahl hoch ${n} ergibt ${p ** n}?`)] : [];
    f.den.mistakes = isInt(q ** n / n) && q ** n / n !== q ? [mk(q ** n / n, `Die ${wz(n)} ist nicht der ${ORD[n] ?? `${n}-te`} Teil – welche Zahl hoch ${n} ergibt ${q ** n}?`)] : [];
    const n2 = pick(rng, [3, 4, 3, 2]);
    const d = pick(rng, n2 === 4 ? [0.1, 0.2, 0.3, 0.5] : n2 === 3 ? [0.1, 0.2, 0.3, 0.4, 0.5, 0.6] : [0.3, 0.7, 0.9, 1.1, 1.2, 0.08]);
    const rad = clean(d ** n2);
    const gd = ng(d, { decimal: true, mistakes: [mk(clean(d / 10), "Zähle die Nachkommastellen: Die Wurzel hat nur den n-ten Teil davon."), mk(clean(d * 10), "Probe durch Potenzieren – das passt nicht.")] });
    return { parts: [`${n}|${p}/${q}`, `${n2}|${d}`], steps: [st("Berechne.", [
      grp(m`${troot(n, `\\frac{${p ** n}}{${q ** n}}`)} = \frac{${f.num}}{${f.den}}`, { kind: "frac", num: f.num, den: f.den, value: f.value, reduce: "remark" }),
      m`${troot(n2, rad)} = ${gd}`,
    ], `Ziehe bei ${p ** n}/${q ** n} die ${wz(n)} aus Zähler und Nenner getrennt. Bei ${fmt(rad)} hilft die Frage: Welche Zahl hoch ${n2} ergibt ${fmt(rad)}?`,
    cap(`$${rtx(n, `\\frac{${p ** n}}{${q ** n}}`)} = \\frac{${p}}{${q}}$; $${rtx(n2, nx(rad))} = ${nx(d)}$, denn ${fmt(d)}${supText(n2)} = ${fmt(rad)}.`),
    [wl(`${p}${supText(n)} = ${p ** n}, ${q}${supText(n)} = ${q ** n}.`), wl(`${fmt(d)}${supText(n2)} = ${fmt(rad)}.`)],
    `Probiere ${fmt(clean(d / 10))}: Das ist hoch ${n2} noch viel zu klein.`)] };
  }
  const pool: [number, number][] = [[3, 0.1], [3, 0.2], [4, 0.1], [4, 0.2], [5, 0.2], [6, 2], [6, 3], [2, 0.7], [2, 1.2], [2, 0.09], [3, 0.3], [5, 0.1], [2, 1.5], [8, 2], [3, 1.1], [4, 1.1], [2, 0.8], [4, 0.3], [3, 0.05]];
  const picks = sample(rng, pool, 3);
  const lines = picks.map(([n, d]) => m`${troot(n, clean(d ** n))} = ${ng(d, { decimal: true, mistakes: [mk(clean(d * 10), "Probe durch Potenzieren: Die Anzahl der Nachkommastellen passt nicht."), mk(clean(d / 10), "Probe durch Potenzieren: Die Anzahl der Nachkommastellen passt nicht.")] })}`);
  return { parts: picks.map(([n, d]) => `${n}|${d}`), steps: [st("Berechne.", lines, `Bei ${fmt(clean(picks[0][1] ** picks[0][0]))}: Welche Zahl hoch ${picks[0][0]} ergibt diesen Wert?`, picks.map(([n, d]) => `${fmt(d)}${supText(n)} = ${fmt(d ** n)}`).join("; ") + ".", [wl("Das Ergebnis hat den n-ten Teil der Nachkommastellen des Radikanden."), wl("Probe durch Potenzieren.")],
    `Probiere ${fmt(clean(picks[0][1] / 10))}: Das ist hoch ${picks[0][0]} noch viel zu klein.`)] };
}

const ORD: Record<number, string> = { 3: "dritte", 4: "vierte", 5: "fünfte", 6: "sechste", 7: "siebte", 8: "achte", 9: "neunte", 10: "zehnte", 12: "zwölfte" };
/** „Quadratwurzel“ bzw. „dritte Wurzel“ */
function wz(n: number): string { return n === 2 ? "Quadratwurzel" : `${ORD[n] ?? `${n}-te`} Wurzel`; }
/** nach Artikel im Dativ/Genitiv: „der dritten Wurzel“, „der Quadratwurzel“ */
function wzDat(n: number): string { return n === 2 ? "Quadratwurzel" : `${ORD[n] ?? `${n}-te`}n Wurzel`; }
/** erster Buchstabe groß */
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

// nwurzel-definition --------------------------------------------------------------

function genNwurzelDefinition(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const [[n1, k1], [n2, k2]] = two(rng, ROOTS.filter(([n, k]) => k ** n <= 1000 && n <= 6).concat([[2, 5], [2, 7], [2, 9], [2, 11], [4, 2], [4, 3], [6, 2]]));
    const items = [{ n: n1, k: k1, neg: false }, { n: n2, k: k2, neg: level === 2 }];
    if (level === 2 && coin(rng)) items.reverse();
    const content: Content[] = [];
    const expl: string[] = [];
    for (const it of items) {
      const a = (it.neg ? -1 : 1) * it.k ** it.n;
      const even = it.n % 2 === 0;
      const sol = a >= 0 ? (even ? [-it.k, it.k] : [it.k]) : even ? [] : [-it.k];
      content.push(m`x^{${it.n}} = ${a}`);
      content.push(solset(sol, { mistakes: a < 0 && !even ? [{ value: it.k, message: texPowers(`${it.k}${supText(it.n)} ist positiv.`) }] : a < 0 ? [{ value: it.k, message: "Eine gerade Potenz ist nie negativ." }, { value: -it.k, message: "Eine gerade Potenz ist nie negativ." }] : [] }));
      if (level === 2) {
        const right = a >= 0 ? 0 : 2;
        const negMsg = even
          ? `Keine Zahl hoch ${it.n} ergibt ${nt(a)}, und für negative Radikanden ist die Wurzel nicht definiert.`
          : "Die Gleichung hat zwar eine Lösung, aber die Wurzel ist nur für nichtnegative Radikanden definiert.";
        content.push(tx(`$${troot(it.n, a)}$ ist `, sel(["gleich " + it.k, "gleich −" + it.k, "nicht definiert"], right, a >= 0 ? [{ option: 1, message: "Die Wurzel ist die nichtnegative Lösung." }] : [{ option: 1, message: negMsg }, { option: 0, message: "Unter der Wurzel steht eine negative Zahl. Dafür ist die Wurzel nicht definiert." }]), "."));
      }
      expl.push(`$x^{${it.n}} = ${nx(a)}$: $L = \\{${sol.length ? sol.map(nx).join("; ") : "\\,"}\\}$${level === 2 ? `, ${a >= 0 ? `$${rtx(it.n, nx(a))} = ${it.k}$` : `$${rtx(it.n, nx(a))}$ ist nicht definiert`}` : ""}`);
    }
    const a0 = (items[0].neg ? -1 : 1) * items[0].k ** items[0].n;
    return { steps: [st(level === 1 ? "Bestimme die Lösungsmenge." : "Bestimme die Lösungsmenge und entscheide, ob die Wurzel definiert ist.", content,
      `Bei $x^{${items[0].n}} = ${nt(a0)}$: Welche Zahl hoch ${items[0].n} ergibt das?${level === 2 ? ` Prüfe dann, ob die Wurzel aus ${nt(a0)} definiert ist.` : ""}`,
      expl.join("; ") + ".", [wl("Gerades n, a > 0: zwei Lösungen ±ⁿ√a. Ungerades n: genau eine Lösung."), wl("ⁿ√a ist die nichtnegative Lösung von xⁿ = a für a ≥ 0."), ...(level === 2 ? [wl("Die Lösung von x³ = −27 schreibt man x = −∛27. Der Taschenrechner zeigt für ∛(−27) zwar −3, in der Schule ist ⁿ√a aber nur für a ≥ 0 definiert.")] : [])])] };
  }
  const k = randInt(rng, 2, 4), n = pick(rng, [3, 5]), e = pick(rng, [4, 6]);
  const cards: Card[] = [
    { text: `$x^{${n}} = ${-(k ** n)}$ hat genau eine Lösung.`, ok: true },
    { text: `$x^{${e}} = ${k ** e}$ hat zwei Lösungen.`, ok: true },
    { text: `$x^{${e}} = ${-(k ** e)}$ hat keine Lösung.`, ok: true },
    { text: `$\\sqrt[${n}]{${-(k ** n)}} = -${k}$`, ok: false, msg: "Wurzeln sind nur für nichtnegative Radikanden definiert – auch wenn xⁿ = a eine Lösung hat." },
    { text: `$x^{${n}} = ${k ** n}$ hat die Lösungen ${k} und −${k}.`, ok: false, msg: `(−${k})${supText(n)} ist negativ – ungerader Exponent.` },
    { text: `$\\sqrt[${e}]{${k ** e}} = -${k}$ oder $${k}$`, ok: false, msg: "Die Wurzel ist immer die nichtnegative Lösung." },
    { text: "Für gerades n und a > 0 hat xⁿ = a genau zwei Lösungen.", ok: true },
    { text: "Für ungerades n hat xⁿ = a immer genau eine Lösung.", ok: true },
    { text: "Für gerades n hat xⁿ = a immer zwei Lösungen.", ok: false, msg: "Nicht für a < 0 (keine Lösung) und nicht für a = 0 (nur 0)." },
    { text: `$x^{${e}} = 0$ hat zwei Lösungen.`, ok: false, msg: "Nur x = 0 ist Lösung." },
  ];
  const wrong = sample(rng, cards.filter((c) => !c.ok), 2 + (coin(rng) ? 1 : 0));
  const right = sample(rng, cards.filter((c) => c.ok), 5 - wrong.length);
  return { steps: [st("Welche Aussagen sind richtig? Wähle alle richtigen aus.", [multi(rng, [...wrong, ...right], "Diese Aussage stimmt auch.")],
    `Bei $x^{${n}} = ${k ** n}$ und $x^{${e}} = ${k ** e}$: Zähle die Lösungen und prüfe, ob die Wurzel definiert ist.`,
    `Richtig: ${right.map((c) => c.text.replace(/\.$/, "")).join(" · ")}. Falsch: ${wrong.map((c) => c.text.replace(/\.$/, "")).join(" · ")}.`,
    [wl("Gerades n: a > 0 zwei Lösungen, a = 0 eine, a < 0 keine."), wl("Ungerades n: immer genau eine Lösung. ⁿ√a nur für a ≥ 0, und ⁿ√a ≥ 0.")])] };
}

// nwurzel-einschachteln -----------------------------------------------------------

function genEinschachteln(level: Level, rng: Rng): Draft {
  const n = level === 1 ? 3 : level === 2 ? 4 : pick(rng, [3, 4, 5]);
  const max = level === 1 ? 999 : level === 2 ? 1200 : n === 5 ? 3000 : 1200;
  const make = () => {
    let a = randInt(rng, 3, max);
    while (iroot(a, n) !== null) a++;
    const lo = Math.floor(a ** (1 / n) + 1e-9);
    return { a, lo };
  };
  const items = level === 3 ? [make()] : [make(), make()];
  if (items.length === 2 && items[0].a === items[1].a) items[1].a++;
  const content: Content[] = [];
  const expl: string[] = [];
  for (const it of items) {
    const lo = ng(it.lo, { mistakes: [mk(Math.floor(it.a / n), `Die ${wz(n)} ist nicht ${n === 3 ? "ein Drittel" : n === 4 ? "ein Viertel" : "ein Fünftel"} der Zahl.`), mk(it.lo - 1, `${it.lo}${supText(n)} = ${it.lo ** n} ist noch kleiner als ${it.a}.`), mk(Math.floor(Math.sqrt(it.a)), `Das ist die Quadratwurzel. Gesucht ist die ${wz(n)}.`)] });
    const hi = ng(it.lo + 1, { mistakes: [mk(it.lo, "Die obere Zahl muss größer sein als die Wurzel."), mk(it.lo + 2, `${it.lo + 1}${supText(n)} = ${(it.lo + 1) ** n} ist schon größer als ${it.a}.`)] });
    content.push(m`${lo} < ${troot(n, it.a)} < ${hi}`);
    expl.push(`${it.lo}${supText(n)} = ${it.lo ** n} < ${it.a} < ${(it.lo + 1) ** n} = ${it.lo + 1}${supText(n)}`);
    if (level === 3) content.push(m`${troot(n, it.a)} \approx ${ng(it.a ** (1 / n), { decimal: true, round: 3 })}`);
  }
  const steps = [st(level === 3 ? "Gib die benachbarten natürlichen Zahlen an und berechne die Wurzel auf Tausendstel gerundet." : "Zwischen welchen benachbarten natürlichen Zahlen liegt die Wurzel?", content,
    `Potenziere die natürlichen Zahlen der Reihe nach mit ${n}, bis eine über ${items[0].a} liegt.`,
    expl.join("; ") + (level === 3 ? `; $${rtx(n, items[0].a)} \\approx ${(Math.round(items[0].a ** (1 / n) * 1000) / 1000).toFixed(3).replace(".", "{,}")}$.` : "."),
    [wl(`Potenzen: ${[1, 2, 3, 4, 5, 6].map((k) => `${k}${supText(n)} = ${k ** n}`).slice(0, n === 3 ? 6 : 5).join(", ")} …`)])];
  if (level === 3) {
    const a0 = items[0].a, d = Math.round(a0 ** (1 / n) * 1000) / 1000;
    steps.push(st("Mache die Probe durch Potenzieren.", [
      m`\text{Probe: } \left(${texNum(d)}\right)^{${n}} = ${ng(Math.round(clean(d ** n) * 100) / 100, { decimal: true, tolerance: 0.5 })} \approx ${a0}`,
    ], `Potenziere den gerundeten Wert und vergleiche mit ${a0}.`, `Probe: ${fmt(d)}${supText(n)} ≈ ${fmt(clean(d ** n))} ≈ ${a0}.`, [wl(`Gerundeter Wert aus Schritt 1: ${fmt(d)}.`), wl(`${fmt(d)}${supText(n)} = ${fmt(clean(d ** n))} – nahe bei ${a0}.`)]));
  }
  return { steps };
}

/** Rückmeldungen der Bruch-Gruppe, wenn sie Wurzel- und Potenzexponent von ⁿ√(aᵐ) prüft */
const ROOT_TEXTS = {
  kehrwert: "Wurzel- und Potenzexponent sind vertauscht.",
  kuerzen: "Stimmt – nimm den kleinstmöglichen Wurzelexponenten (Exponenten kürzen).",
  vorzeichen: "Wurzel- und Potenzexponent sind hier positiv.",
  "minus-minus": "Wurzel- und Potenzexponent sind hier positiv – schreib sie ohne Minus.",
  "minus-nenner": "Der Wurzelexponent ist eine positive Zahl.",
  "nenner-null": "Der Wurzelexponent kann nicht 0 sein.",
};

// potrat-umschreiben --------------------------------------------------------------

function genUmschreiben(level: Level, rng: Rng): Draft {
  const bases = ["x", "a", "b", "y", "t", "2", "3", "5", "7", "10", "6"];
  const lines: MathContent[] = [];
  const expl: string[] = [];
  let firstHint = "", firstRetry = "";
  const toPow = (rad: string, m1: number, n: number, reduce = false, sign = 1) => {
    const f = fracGaps(sign * m1, n);
    if (!firstHint && sign < 0) firstRetry = `Schreibe zuerst die Wurzel allein als Potenz mit Bruchhochzahl. Der Bruch 1/… macht daraus die Gegenzahl der Hochzahl.`;
    if (!firstHint) firstHint = sign < 0
      ? `Die Wurzel steht im Nenner eines Bruchs. Was ändert sich dadurch am Vorzeichen der Hochzahl?`
      : reduce
        ? `Kürze den Bruch ${m1}/${n} im Exponenten vollständig.`
        : `Der Wurzelexponent ${n} steht im Nenner des Bruchexponenten.`;
    if (reduce) { f.num.answer = red(m1, n)[0] * sign; f.den.answer = red(m1, n)[1]; }
    const radTex = m1 === 1 ? rad : `${rad}^{${m1}}`;
    const left = sign < 0 ? `\\frac{1}{${troot(n, radTex)}}` : troot(n, radTex);
    lines.push(grp(m`${left} = ${rad}^{\frac{${f.num}}{${f.den}}}`, { kind: "frac", num: f.num, den: f.den, value: [sign * m1, n], reduce: "remark", ...(sign < 0 ? { texts: { vorzeichen: "Die Wurzel steht im Nenner: Der Exponent wird negativ." } } : {}) }));
    const [rp, rq] = red(sign * m1, n);
    expl.push(`$${left} = ${rad}^{${tq(rp, rq)}}$`);
  };
  const toRoot = (rad: string, m1: number, n: number, dec?: number) => {
    // Wurzelexponent und Exponent gemeinsam nach dem Wert m/n prüfen (Bruch-Gruppe: ungekürzt → Anmerkung)
    if (!firstHint) {
      firstHint = dec !== undefined
        ? `Schreibe ${fmt(dec)} als gekürzten Bruch. Ordne dann Zähler und Nenner den Stellen in $a^{\\frac{m}{n}} = \\sqrt[n]{a^{m}}$ zu.`
        : `Vergleiche $a^{\\frac{m}{n}} = \\sqrt[n]{a^{m}}$ mit dem Bruch ${m1}/${n} im Exponenten. Welche Zahl ist m, welche n?`;
      firstRetry = dec !== undefined
        ? `Erweitere zuerst: ${fmt(dec)} = ${Math.round(dec * 100)}/100. Kürze dann, bis es nicht mehr geht.`
        : `Beginne mit n: Steht es im Bruch oben oder unten?`;
    }
    const gn = ng(n), gm = ng(m1);
    const expTex = dec !== undefined ? texNum(dec) : `\\frac{${m1}}{${n}}`;
    lines.push(grp(m`${rad}^{${expTex}} = \sqrt[${gn}]{${rad}^{${gm}}}`, { kind: "frac", num: gm, den: gn, value: [m1, n], reduce: "remark", unsigned: true, texts: ROOT_TEXTS }));
    expl.push(`$${rad}^{${dec !== undefined ? `${texNum(dec)}` : `\\frac{${m1}}{${n}}`}}${dec !== undefined ? ` = ${rad}^{\\frac{${m1}}{${n}}}` : ""} = ${troot(n, `${rad}^{${m1}}`)}$`);
  };
  const [r1, r2] = two(rng, bases);
  let kindSet: number[] = [];
  if (level === 1) {
    toPow(r1, 1, pick(rng, [2, 3, 4, 5]));
    toPow(r2, 1, pick(rng, [2, 3, 4, 6]));
  } else if (level === 2) {
    const [m1, n1] = pick(rng, [[3, 4], [2, 3], [2, 5], [3, 5], [4, 3], [5, 2], [3, 2], [5, 4], [4, 5], [5, 3]] as [number, number][]);
    toPow(r1, m1, n1);
    const [m2, n2] = pick(rng, [[2, 5], [3, 4], [2, 3], [4, 5], [3, 7], [5, 6], [5, 3], [7, 4]] as [number, number][]);
    toRoot(r2, m2, n2);
    if (coin(rng)) lines.reverse();
  } else {
    const kinds = sample(rng, [0, 1, 2], 2);
    kindSet = kinds;
    for (const k of kinds) {
      const r = k === kinds[0] ? r1 : r2;
      if (k === 0) { const [m1, n1] = pick(rng, [[2, 3], [3, 4], [1, 3], [2, 5], [3, 2], [1, 4]] as [number, number][]); toPow(r, m1, n1, false, -1); }
      else if (k === 1) { const [dec, m1, n1] = pick(rng, [[0.75, 3, 4], [1.75, 7, 4], [1.5, 3, 2], [0.4, 2, 5], [0.6, 3, 5], [1.25, 5, 4], [1.2, 6, 5], [2.5, 5, 2]] as [number, number, number][]); toRoot(r, m1, n1, dec); }
      else { const [m1, n1, g] = pick(rng, [[4, 6, 2], [2, 6, 2], [6, 8, 2], [3, 6, 3], [2, 4, 2], [6, 9, 3], [4, 10, 2], [9, 6, 3]] as [number, number, number][]); void g; toPow(r, m1, n1, true); }
    }
  }
  return { steps: [st(level === 3 ? "Schreibe um. Kürze Bruchexponenten vollständig und wähle den kleinstmöglichen Wurzelexponenten." : "Schreibe um.", lines,
    level === 3 ? "Bei jeder Zeile gilt $\\sqrt[n]{a^{m}} = a^{\\frac{m}{n}}$: Der Wurzelexponent n kommt in den Nenner, die Hochzahl m in den Zähler. Steht die Wurzel im Nenner eines Bruchs, wird die Hochzahl negativ." : firstHint, expl.join("; ") + ".",
    [wl("ⁿ√(aᵐ) = a^(m/n)."), ...(level === 3 ? [
      ...(kindSet.includes(0) ? [wl("Steht die Wurzel im Nenner, wird der Exponent negativ: 1/aʳ = a⁻ʳ.")] : []),
      ...(kindSet.includes(1) ? [wl("Dezimalzahl im Exponenten als Bruch schreiben: 0,75 = 3/4.")] : []),
      ...(kindSet.includes(2) ? [wl("Kürze den Bruch im Exponenten vollständig.")] : []),
    ] : [])], level === 3 ? "Gehe Zeile für Zeile vor: Schreibe die Wurzel als Potenz, setze bei einem Dezimalbruch zuerst den Bruch ein und kürze am Ende vollständig." : firstRetry || undefined)] };
}


// potrat-berechnen ----------------------------------------------------------------

function genPotratBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const picks = sample(rng, ROOTS.filter(([n, k]) => n <= 5 && k ** n <= 1000).concat([[2, 3], [2, 5], [2, 7], [2, 9], [2, 11], [2, 12]]), 2);
    const lines = picks.map(([n, k]) => {
      const gn = ng(n), gk = ng(k, { mistakes: [mk(clean(k ** n / n), `Hoch 1/${n} heißt ${wz(n)} – nicht durch ${n} teilen.`, undefined, "potrat.geteilt")] });
      return m`${k ** n}^{\frac{1}{${n}}} = \sqrt[${gn}]{${k ** n}} = ${gk}`;
    });
    const [n0, k0] = picks[0];
    return { steps: [st("Schreibe als Wurzel und berechne.", [
      ...lines,
      tx(`Warum ist $${k0 ** n0}^{1/${n0}} = ${k0}$? `, sel([`Weil $${k0}^{${n0}} = ${fmt(k0 ** n0)}$ ist.`, `Weil man ${fmt(k0 ** n0)} durch ${n0} teilt.`], 0, [{ option: 1, message: `Hoch 1/${n0} rückgängig machen heißt hoch ${n0} nehmen – nicht teilen.` }]), "."),
    ], `Bei ${k0 ** n0} hoch 1/${n0}: Welche Zahl hoch ${n0} ergibt ${k0 ** n0}?`, picks.map(([n, k]) => `$${k ** n}^{\\frac{1}{${n}}} = ${rtx(n, k ** n)} = ${k}$`).join("; ") + ".", [wl("a^(1/n) = ⁿ√a."), wl("Probe durch Potenzieren.")])] };
  }
  if (level === 2) {
    const cands: [number, number, number][] = [];
    for (const [n, k] of ROOTS) for (const mm of [2, 3, 4, 5]) if (mm !== n && mm % n !== 0 && k ** mm <= 1000 && k ** n <= 1000 && red(mm, n)[1] === n) cands.push([n, k, mm]);
    const picks = sample(rng, cands, 2);
    const lines = picks.map(([n, k, mm]) => {
      const g0 = ng(k, { mistakes: [mk(clean(k ** n * mm / n), `Hoch ${mm}/${n} heißt nicht mal ${mm}/${n}.`)] });
      const g1 = ng(k ** mm, { mistakes: [mk(k * mm, `${k}${supText(mm)} ist nicht ${k} · ${mm}.`)] });
      return m`${k ** n}^{\frac{${mm}}{${n}}} = \left(${troot(n, k ** n)}\right)^{${mm}} = ${g0}^{${mm}} = ${g1}`;
    });
    return { steps: [st("Berechne: zuerst die Wurzel, dann die Potenz.", lines, `Der Nenner ${picks[0][0]} im Exponenten ${picks[0][2]}/${picks[0][0]} sagt: ${wz(picks[0][0])} aus ${picks[0][1] ** picks[0][0]}.`, picks.map(([n, k, mm]) => `${k ** n}^(${mm}/${n}) = ${k}${supText(mm)} = ${k ** mm}`).join("; ") + ".", [wl("a^(m/n) = (ⁿ√a)ᵐ."), wl("Erst die Wurzel ziehen – so bleiben die Zahlen klein.")])] };
  }
  const cands: { tex: string; text: string; v: [number, number] }[] = [];
  for (const [n, k] of ROOTS.filter(([n, k]) => k ** n <= 1000)) for (const mm of [1, 2, 3]) if (red(mm, n)[1] === n) {
    const [vp, vq] = qpow(k, 1, -mm);
    cands.push({ tex: `${k ** n}^{-\\frac{${mm}}{${n}}}`, text: `${k ** n}^(−${mm}/${n})`, v: [vp, vq] });
    if (k <= 4 && k ** mm < 50) { const [ap, aq] = qpow(1, k, mm); cands.push({ tex: `\\left(\\frac{1}{${k ** n}}\\right)^{\\frac{${mm}}{${n}}}`, text: `(1/${k ** n})^(${mm}/${n})`, v: [ap, aq] }); }
  }
  for (const [p, q] of [[8, 27], [27, 8], [16, 81], [4, 9], [9, 4], [1, 8], [8, 125], [16, 625]] as [number, number][]) {
    const n = iroot(p, 3) !== null && iroot(q, 3) !== null ? 3 : iroot(p, 4) !== null && iroot(q, 4) !== null ? 4 : 2;
    const mm = n === 2 ? 3 : 2;
    const [vp, vq] = qpow(iroot(p, n)!, iroot(q, n)!, -mm);
    if (vq > 1 && vp < 1000 && vq < 1000) cands.push({ tex: `\\left(\\frac{${p}}{${q}}\\right)^{-\\frac{${mm}}{${n}}}`, text: `(${p}/${q})^(−${mm}/${n})`, v: [vp, vq] });
  }
  const valid = cands.filter((c) => c.v[1] > 1);
  const negs = valid.filter((c) => c.text.includes("−"));
  const first = pick(rng, negs);
  let second = pick(rng, valid);
  for (let i = 0; i < 20 && second.text === first.text; i++) second = pick(rng, valid);
  const picks = shuffle(rng, [first, second]);
  const lines = picks.map((c) => { const f = fracGaps(c.v[0], c.v[1]); if (c.text.includes("−")) { f.num.mistakes = [mk(-c.v[0], "Ein negativer Exponent bedeutet Kehrwert, nicht „negativ“.")]; if (c.v[0] !== 1) f.den.mistakes = [mk(c.v[0], "Negativer Exponent: Kehrwert bilden – Zähler und Nenner tauschen.")]; } return grp(m`${c.tex} = \frac{${f.num}}{${f.den}}`, { kind: "frac", num: f.num, den: f.den, value: f.value, reduce: "remark" }); });
  return { steps: [st("Berechne. Gib das Ergebnis als Bruch an.", lines, `Bei ${first.text} zuerst den Kehrwert bilden, dann Wurzel ziehen und potenzieren.`, picks.map((c) => `${c.text} = ${qtxt(c.v[0], c.v[1])}`).join("; ") + ".", [wl("a^(−m/n) = 1/(ⁿ√a)ᵐ."), wl("Bei Brüchen Zähler und Nenner einzeln.")])] };
}

// potrat-taschenrechner -----------------------------------------------------------

function genTaschenrechner(level: Level, rng: Rng): Draft {
  const r2 = (x: number) => (Math.round(x * 100) / 100).toFixed(2).replace(".", ",");
  const rd = (x: number) => Math.round(x * 100) / 100;
  if (level === 1) {
    const n = pick(rng, [3, 4, 5, 6, 7]);
    let a = randInt(rng, 10, 500);
    while (iroot(a, n) !== null) a++;
    const b = randInt(rng, 2, 12);
    const k0 = Math.floor(a ** (1 / n) + 1e-9);
    const [mm, nn] = pick(rng, [[2, 3], [3, 4], [2, 5], [3, 2], [5, 3], [1, 3], [4, 5]] as [number, number][]);
    return { steps: [st("Berechne und runde auf Hundertstel.", [
      m`${troot(n, a)} \approx ${ng(a ** (1 / n), { decimal: true, round: 2, mistakes: [mk(rd(a / n), "Das ist die Zahl geteilt durch n – nicht die n-te Wurzel.")] })}`,
      m`${b}^{\frac{${mm}}{${nn}}} \approx ${ng(b ** (mm / nn), { decimal: true, round: 2, mistakes: [mk(rd(b ** mm / nn), "Klammer um den Bruch im Exponenten vergessen?")] })}`,
    ], `Bei ${a} hoch 1/${n} und ${b} hoch ${mm}/${nn}: Überschlage mit ganzen Zahlen dazwischen.`, cap(`$${rtx(n, a)} \\approx ${r2(a ** (1 / n)).replace(",", "{,}")}$; $${b}^{\\frac{${mm}}{${nn}}} \\approx ${r2(b ** (mm / nn)).replace(",", "{,}")}$.`),
    [wl(`Wurzel: ${a}^(1/${n}) bzw. die Taste für die n-te Wurzel.`), wl(`${b}^(${mm}/${nn}) – der Bruch im Exponenten gehört in Klammern.`)],
    `Bei ${a} liegt die Wurzel zwischen ${k0} und ${k0 + 1}, denn ${k0}${supText(n)} = ${fmt(k0 ** n)} und ${k0 + 1}${supText(n)} = ${fmt((k0 + 1) ** n)}.`)] };
  }
  const b = randInt(rng, 2, 15);
  const [mm, nn] = pick(rng, [[3, 5], [2, 3], [3, 4], [1, 4], [2, 5], [4, 3], [5, 2], [1, 3], [2, 7], [5, 4], [3, 7], [4, 5]] as [number, number][]);
  const neg = level === 2 ? true : coin(rng);
  const e = (neg ? -1 : 1) * mm / nn;
  const right = b ** e;
  if (right < 0.1 || right > 500) return genTaschenrechner(level, rng);
  const expTex = `${neg ? "-" : ""}\\frac{${mm}}{${nn}}`;
  const expTxt = `${neg ? "−" : ""}${mm}/${nn}`;
  if (level === 2) {
    // geräteneutral: Eingabe als einzeiliger Ausdruck
    const ok = `${b}^(−${mm}/${nn})`;
    const w1 = `${b}^(−${mm})/${nn}`;
    const w2 = `−${b}^(${mm}/${nn})`;
    const w3 = `${b}^(${mm}/${nn})`;
    const ch = single(rng, ok, [{ text: w1, msg: `So wird ${b}^(−${mm}) berechnet und danach durch ${nn} geteilt.` }, { text: w2, msg: "Das Minus gehört zum Exponenten, nicht vor die Potenz." }, { text: w3, msg: "Das Minus im Exponenten fehlt." }]);
    return { steps: [st(`Welche Eingabe in einer Zeile berechnet $${b}^{${expTex}}$ richtig? Berechne den Wert auf Hundertstel gerundet.`, [
      ch,
      m`${b}^{${expTex}} \approx ${ng(right, { decimal: true, round: 2, mistakes: [mk(rd(b ** -mm / nn), "Das ist das Ergebnis ohne Klammer um den Exponenten.")] })}`,
    ], `Die Eingaben unterscheiden sich darin, wo das Minus steht. Prüfe bei ${b} hoch −${mm}/${nn}, was der Exponent bewirkt.`, `${ok} ≈ ${r2(right)}.`, [wl("Bruch im Exponenten immer als Ganzes eingeben (Klammer bzw. Bruch-Kästchen)."), wl(`${b}^(${expTxt}) ≈ ${r2(right)}.`)])] };
  }
  // Stufe 3: Überschlag, fehlende Klammer erkennen
  const name = pick(rng, NAMES10);
  const wrongVal = b ** ((neg ? -1 : 1) * mm) / nn;
  const fl = Math.floor(e), ce = Math.ceil(e);
  // der falsche Wert muss außerhalb der Überschlagsgrenzen liegen, sonst widerlegt sich die Rückmeldung
  const lowB = Math.min(b ** fl, b ** ce), highB = Math.max(b ** fl, b ** ce);
  if (Math.abs(rd(wrongVal) - rd(right)) < 0.02 || wrongVal < 0.01 || (wrongVal >= lowB && wrongVal <= highB)) return genTaschenrechner(3, rng);
  const typedWrong = coin(rng, 0.6);
  const shown = typedWrong ? wrongVal : right;
  const bound = (k: number) => (k >= 0 ? fmt(b ** k) : qtxt(1, b ** -k));
  const plausible = !typedWrong;
  const shownTxt = fmt(Number(shown.toPrecision(4)));
  return {
    intro: [tx(`${name} berechnet $${b}^{${expTex}}$ mit dem Taschenrechner und erhält ${shownTxt}.`)],
    steps: [st("Ist das Ergebnis plausibel? Berechne den richtigen Wert auf Hundertstel gerundet.", [
      tx("Das Ergebnis ist ", sel(["plausibel", "nicht plausibel"], plausible ? 0 : 1, [{ option: plausible ? 1 : 0, message: plausible ? "Überschlage noch einmal – der Wert passt." : `Überschlag: Der Exponent liegt zwischen ${nt(fl)} und ${nt(ce)}, also liegt der Wert zwischen ${bound(fl)} und ${bound(ce)}.` }]), "."),
      m`${b}^{${expTex}} \approx ${ng(right, { decimal: true, round: 2, mistakes: [mk(rd(wrongVal), "Das ist das Ergebnis ohne Klammer um den Exponenten.")] })}`,
    ], `Bei ${b} hoch ${expTxt}: Zwischen welchen ganzen Hochzahlen liegt der Exponent?`, `${b}^(${expTxt}) ≈ ${r2(right)}; es liegt zwischen ${b}${supText(fl)} = ${bound(fl)} und ${b}${supText(ce)} = ${bound(ce)}. ${typedWrong ? `Ohne Klammer wird ${neg ? `${b}^(−${mm})` : `${b}${supText(mm)}`} : ${nn} ≈ ${fmt(Number(wrongVal.toPrecision(4)))} berechnet.` : "Die Rechnung stimmt."}`,
    [wl("Überschlag: Exponent zwischen zwei ganzen Zahlen → Wert zwischen den zugehörigen Potenzen."), wl(`Richtig eingegeben: ${b}^(${expTxt}) ≈ ${r2(right)}.`)])],
  };
}

// potrat-basis-bestimmen ----------------------------------------------------------

function genBasisBestimmen(level: Level, rng: Rng): Draft {
  type It = { tex: string; x: number; text: string; wrong: ReturnType<typeof mk>[] };
  const items: It[] = [];
  const add = (it: It) => { if (!items.some((o) => o.tex === it.tex)) items.push(it); };
  for (let i = 0; items.length < 2 && i < 40; i++) {
    if (level === 1) {
      const n = pick(rng, [2, 2, 3, 3, 4]), c = randInt(rng, 2, n === 2 ? 15 : n === 3 ? 9 : 5);
      add({ tex: `x^{\\frac{1}{${n}}} = ${c}`, x: c ** n, text: `x = ${c}${supText(n)} = ${c ** n}`, wrong: [mk(c * n, `Hoch 1/${n} rückgängig machen heißt hoch ${n} nehmen – nicht mal ${n}.`), mk(clean(c / n), `Hoch 1/${n} rückgängig machen heißt hoch ${n} nehmen.`)] });
    } else if (level === 2) {
      const [mm, n] = pick(rng, [[2, 3], [3, 2], [3, 4], [2, 5], [4, 3], [3, 5], [5, 2], [5, 3], [2, 7]] as [number, number][]);
      const k = randInt(rng, 2, n >= 4 || mm >= 4 ? 3 : 5);
      if (k ** Math.max(mm, n) > 1000) continue;
      add({ tex: `x^{\\frac{${mm}}{${n}}} = ${k ** mm}`, x: k ** n, text: `x = ${k ** mm}^(${n}/${mm}) = ${k}${supText(n)} = ${k ** n}`, wrong: [mk(k ** mm, "Das ist der Wert der Potenz, nicht x."), mk(k ** mm * n / mm, "Mit dem Kehrwert des Exponenten potenzieren – nicht multiplizieren.")] });
    } else {
      if (coin(rng)) {
        const [mm, n] = pick(rng, [[4, 3], [3, 2], [5, 3], [5, 2], [3, 4]] as [number, number][]);
        const k = randInt(rng, 2, 3);
        if (k ** Math.max(mm, n) > 1000) continue;
        add({ tex: `x^{\\frac{${mm}}{${n}}} = ${k ** mm}`, x: k ** n, text: `x = ${k}${supText(n)} = ${k ** n}`, wrong: [mk(k ** mm, "Das ist der Wert der Potenz, nicht x.")] });
      } else {
        const [mm, n] = pick(rng, [[1, 2], [1, 3], [2, 3], [1, 2], [3, 2]] as [number, number][]);
        const k = randInt(rng, 2, n === 2 && mm === 1 ? 9 : 4);
        add({ tex: `x^{-\\frac{${mm}}{${n}}} = \\frac{1}{${k ** mm}}`, x: k ** n, text: `x^(${mm}/${n}) = ${k ** mm}, also x = ${k ** n}`, wrong: [mk(clean(1 / k ** n), "Negativer Exponent: Der Kehrwert steht schon rechts – x selbst ist groß.")] });
      }
    }
  }
  return { steps: [st("Bestimme x.", [
    ...items.map((it) => m`${it.tex} \quad\Rightarrow\quad x = ${ng(it.x, { decimal: true, mistakes: it.wrong })}`),
    tx("Warum potenziert man mit dem Kehrwert des Exponenten? ", sel(["Weil sich die Exponenten dann zu 1 ergänzen.", "Weil der Kehrwert das Vorzeichen umdreht."], 0, [{ option: 1, message: "Der Kehrwert des Exponenten hebt den Bruchexponenten auf – er dreht kein Vorzeichen um." }]), "."),
  ], `Bei $${items[0].tex}$: Mit welchem Exponenten machst du den Bruchexponenten zu 1?`, items.map((it) => it.text).join("; ") + ".",
    [wl("Kehrwert des Exponenten: (x^(m/n))^(n/m) = x."), wl("Für x^(m/n) = c gilt x = c^(n/m): erst die m-te Wurzel aus c, dann hoch n.")])] };
}

// @@2.6
// ===========================================================================
// 2.6 Rechnen mit Potenzen und Wurzeln

// potrat-gesetze ------------------------------------------------------------------

function genPotratGesetze(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["a", "x", "b", "y", "z"]);
  const fr = () => { const q = pick(rng, [2, 3, 4, 5, 6, 8]); const p = randInt(rng, 1, q - 1); return red(p, q); };
  const lcm = (x: number, y: number) => (x * y) / gcd2(x, y);
  /** Weg mit Hauptnenner: 1/2 + 2/3 = 3/6 + 4/6 = 7/6 */
  const addText = (p1: number, q1: number, p2: number, q2: number, op: "+" | "−") => {
    const L = lcm(q1, q2), a = p1 * (L / q1), b = p2 * (L / q2), r = red(op === "+" ? a + b : a - b, L);
    if (q1 === q2) return `${p1}/${q1} ${op} ${p2}/${q2} = ${op === "+" ? p1 + p2 : p1 - p2}/${q1}${r[1] !== q1 ? ` = ${r[0]}/${r[1]}` : ""}`;
    return `${p1}/${q1} ${op} ${p2}/${q2} = ${a}/${L} ${op} ${b}/${L} = ${op === "+" ? a + b : a - b}/${L}${r[1] !== L ? ` = ${r[0]}/${r[1]}` : ""}`;
  };
  const rootLine = (left: string, [p, q]: [number, number], text: string, naive?: [number, number]) => {
    const f = fracGaps(p, q);
    // Zähler + Zähler / Nenner + Nenner (Brüche falsch addiert)
    if (naive && naive[0] !== p && naive[1] !== q) {
      const msg = "Brüche addiert man mit Hauptnenner – nicht Zähler plus Zähler und Nenner plus Nenner.";
      f.num.mistakes = [mk(naive[0], msg)];
      f.den.mistakes = [mk(naive[1], msg)];
    }
    const gn = ng(q), gm = ng(p);
    return { node: grp(m`${left} = ${v}^{\frac{${f.num}}{${f.den}}} = \sqrt[${gn}]{${v}^{${gm}}}`, { kind: "frac", num: f.num, den: f.den, value: [p, q], reduce: "remark" }, { kind: "frac", num: gm, den: gn, value: [p, q], reduce: "remark", unsigned: true, texts: ROOT_TEXTS }), text };
  };
  if (level <= 2) {
    const items: { node: MathContent; text: string; hint: string }[] = [];
    for (let i = 0; items.length < (level === 1 ? 1 : 2) && i < 400; i++) {
      const kind = level === 1 ? 0 : items.length === 0 ? 1 : 2;
      const [p1, q1] = fr(), [p2, q2] = fr();
      if (kind === 0) {
        const [p, q] = red(p1 * q2 + p2 * q1, q1 * q2);
        if (q <= 2 || q > 12 || p === 1) continue;
        items.push({ ...rootLine(`${v}^{\\frac{${p1}}{${q1}}} \\cdot ${v}^{\\frac{${p2}}{${q2}}}`, [p, q], `${addText(p1, q1, p2, q2, "+")}, also ${v}^(${p}/${q})`, [p1 + p2, q1 + q2]), hint: q1 === q2 ? `Bei ${v}^(${p1}/${q1}) · ${v}^(${p2}/${q2}): Wie addierst du zwei Brüche mit dem Nenner ${q1}?` : `Welchen gemeinsamen Nenner haben ${q1} und ${q2}?` });
      } else if (kind === 1) {
        const [p, q] = red(p1 * q2 - p2 * q1, q1 * q2);
        if (p < 1 || q <= 2 || q > 12) continue;
        items.push({ ...rootLine(`${v}^{\\frac{${p1}}{${q1}}} : ${v}^{\\frac{${p2}}{${q2}}}`, [p, q], `${addText(p1, q1, p2, q2, "−")}, also ${v}^(${p}/${q})`), hint: q1 === q2 ? `Bei ${v}^(${p1}/${q1}) : ${v}^(${p2}/${q2}): Wie subtrahierst du zwei Brüche mit dem Nenner ${q1}?` : `Welchen gemeinsamen Nenner haben ${q1} und ${q2}?` });
      } else {
        const k = randInt(rng, 2, 3);
        const [p, q] = red(p1 * k, q1);
        if (q <= 2 || p === 1) continue;
        items.push({ ...rootLine(`\\left(${v}^{\\frac{${p1}}{${q1}}}\\right)^{${k}}`, [p, q], `(${v}^(${p1}/${q1}))${supText(k)} = ${v}^(${p}/${q})`), hint: `Was macht die Hochzahl ${k} mit dem Bruch ${p1}/${q1} im Exponenten?` });
      }
    }
    if (level === 1) {
      // zweite Aufgabe: Produkt mit anderem Paar
      for (let i = 0; items.length < 2 && i < 400; i++) {
        const [p1, q1] = fr(), [p2, q2] = fr();
        const [p, q] = red(p1 * q2 + p2 * q1, q1 * q2);
        if (q <= 2 || q > 12 || p === 1 || items[0].text.startsWith(`${p1}/${q1} + ${p2}/${q2}`)) continue;
        items.push({ ...rootLine(`${v}^{\\frac{${p1}}{${q1}}} \\cdot ${v}^{\\frac{${p2}}{${q2}}}`, [p, q], `${addText(p1, q1, p2, q2, "+")}, also ${v}^(${p}/${q})`, [p1 + p2, q1 + q2]), hint: q1 === q2 ? `Bei ${v}^(${p1}/${q1}) · ${v}^(${p2}/${q2}): Wie addierst du zwei Brüche mit dem Nenner ${q1}?` : `Welchen gemeinsamen Nenner haben ${q1} und ${q2}?` });
      }
    }
    // Fehlerwerte, die der Antwort eines anderen Felds gleichen, würden in die Irre führen
    const answers = items.flatMap((it) => (it.node.slots ?? []).map((g) => (g.gap === "number" ? g.answer : NaN)));
    for (const it of items) for (const g of it.node.slots ?? []) if (g.gap === "number" && g.mistakes) {
      g.mistakes = g.mistakes.filter((mm) => !answers.includes(mm.value));
      if (!g.mistakes.length) delete g.mistakes;
    }
    return { steps: [st("Fasse zu einer Potenz zusammen und schreibe als Wurzel.", items.map((it) => it.node),
      items[0].hint,
      items.map((it) => it.text).join("; ") + ".", [wl("Die Potenzgesetze gelten auch für Bruchexponenten."), wl("a^(m/n) = ⁿ√(aᵐ).")])] };
  }
  // Stufe 3: gleicher Exponent bzw. Wurzeln verschiedener Ordnung, Ergebnis als Wurzel
  const w = pick(rng, ["b", "c", "y"].filter((x) => x !== v));
  const [p1, q1] = pick(rng, [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [2, 7], [3, 7]] as [number, number][]);
  const gn1 = ng(q1), gm1 = ng(p1);
  const [n1, n2] = pick(rng, [[2, 3], [3, 4], [2, 5], [3, 2], [4, 3], [2, 4], [3, 5], [4, 6]] as [number, number][]);
  const [sp, sq] = red(n1 + n2, n1 * n2);
  const L = lcm(n1, n2);
  const gn2 = ng(sq, { mistakes: n1 + n2 !== sq && n1 + n2 !== sp ? [mk(n1 + n2, `Die Bruchexponenten 1/${n1} und 1/${n2} werden addiert – mit Hauptnenner, nicht die Nenner addieren.`)] : [] }), gm3 = ng(sp, { mistakes: sp !== 1 ? [mk(1, `Die Exponenten werden addiert: 1/${n1} + 1/${n2}.`)] : [] });
  return { steps: [st("Schreibe als eine Wurzel ohne Bruch im Exponenten, mit möglichst kleinem Wurzelexponenten.", [
    grp(m`${v}^{\frac{${p1}}{${q1}}} \cdot ${w}^{\frac{${p1}}{${q1}}} = \sqrt[${gn1}]{\left(${v}${w}\right)^{${gm1}}}`, { kind: "frac", num: gm1, den: gn1, value: [p1, q1], reduce: "remark", unsigned: true, texts: ROOT_TEXTS }),
    grp(m`${troot(n1, v)} \cdot ${troot(n2, v)} = \sqrt[${gn2}]{${v}^{${gm3}}}`, { kind: "frac", num: gm3, den: gn2, value: [sp, sq], reduce: "remark", unsigned: true, texts: ROOT_TEXTS }),
  ], `Fasse ${v} und ${w} mit dem Exponenten ${p1}/${q1} zusammen. Bei den Wurzeln ${n1} und ${n2} addierst du 1/${n1} und 1/${n2}.`,
  `${v}^(${p1}/${q1}) · ${w}^(${p1}/${q1}) = (${v}${w})^(${p1}/${q1}) = $${rtx(q1, `(${v}${w})${p1 === 1 ? "" : `^{${p1}}`}`)}$; ${v}^(1/${n1}) · ${v}^(1/${n2}) = ${v}^(${sp}/${sq}).`,
  [wl(`(ab)^(${p1}/${q1}) = $${rtx(q1, `(ab)${p1 === 1 ? "" : `^{${p1}}`}`)}$.`), wl(`1/${n1} + 1/${n2} = ${L / n1}/${L} + ${L / n2}/${L} = ${L / n1 + L / n2}/${L}${sq !== L ? ` = ${sp}/${sq}` : ""}.`)])] };
}

// nwurzel-gesetze -----------------------------------------------------------------

/** a·b = kⁿ mit a, b keine n-ten Potenzen */
function rootPair(rng: Rng, n: number): { a: number; b: number; k: number } {
  for (let i = 0; i < 100; i++) {
    const k = randInt(rng, 2, n === 3 ? 6 : 4);
    const N = k ** n;
    const divs = [];
    for (let d = 2; d < N; d++) if (N % d === 0 && iroot(d, n) === null && iroot(N / d, n) === null && d <= N / d) divs.push(d);
    if (divs.length) { const a = pick(rng, divs); return coin(rng) ? { a, b: N / a, k } : { a: N / a, b: a, k }; }
  }
  return { a: 4, b: 16, k: 4 };
}

function genNwurzelGesetze(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ns = [pick(rng, [3, 3, 4]), pick(rng, [3, 4])];
    const items = ns.map((n) => rootPair(rng, n));
    if (items[0].a === items[1].a && ns[0] === ns[1]) items[1] = rootPair(rng, ns[1]);
    return { steps: [st("Fasse unter einer Wurzel zusammen und berechne.", items.map(({ a, b, k }, i) => {
      const n = ns[i];
      return m`${troot(n, a)} \cdot ${troot(n, b)} = \sqrt[${n}]{${ng(a * b, { mistakes: [mk(a + b, "Unter der Wurzel wird multipliziert.")] })}} = ${ng(k)}`;
    }), `Multipliziere ${items[0].a} und ${items[0].b} unter der ${wzDat(ns[0])}.`, cap(items.map(({ a, b, k }, i) => `$${rtx(ns[i], `${a} \\cdot ${b}`)} = ${rtx(ns[i], a * b)} = ${k}$`).join("; ") + "."), [wl("Gleicher Wurzelexponent: Radikanden multiplizieren."), wl("Dann die Wurzel ziehen.")])] };
  }
  if (level === 2) {
    const n = pick(rng, [3, 3, 4]);
    const k = randInt(rng, 2, n === 3 ? 6 : 3), b = pick(rng, [2, 3, 4, 5, 6].filter((x) => iroot(x, n) === null));
    const a = k ** n * b;
    const [m1, m2, kk] = pick(rng, [[2, 2, 2], [2, 2, 3], [2, 2, 5], [2, 3, 2], [3, 2, 2], [2, 3, 3], [3, 3, 2], [2, 2, 10], [2, 2, 4], [3, 2, 3], [2, 2, 6], [2, 2, 7], [2, 4, 2], [4, 2, 2]] as [number, number, number][]);
    const rad = kk ** (m1 * m2);
    const inner = troot(m2, rad), outer = m1 === 2 ? `\\sqrt{${inner}}` : `\\sqrt[${m1}]{${inner}}`;
    return { steps: [st("Fasse zusammen und berechne.", [
      m`${troot(n, a)} : ${troot(n, b)} = \sqrt[${n}]{${ng(k ** n, { mistakes: [mk(a - b, "Unter der Wurzel wird dividiert.")] })}} = ${ng(k)}`,
      m`${outer} = \sqrt[${ng(m1 * m2, { mistakes: [mk(m1 + m2, "Verschachtelte Wurzeln: Wurzelexponenten multiplizieren.", undefined, "wurzel.verschachtelt")] })}]{${rad}} = ${ng(kk)}`,
    ], `Teile ${a} durch ${b} unter der ${wzDat(n)}. Bei den verschachtelten Wurzeln nimmst du ${m1} und ${m2} miteinander.`, cap(`$${rtx(n, `${a} : ${b}`)} = ${rtx(n, k ** n)} = ${k}$; verschachtelt: $${rtx(m1 * m2, rad)} = ${kk}$.`), [wl(`${a} : ${b} = ${k ** n} = ${k}${supText(n)}.`), wl(`${m1} · ${m2} = ${m1 * m2}; ${kk}${supText(m1 * m2)} = ${rad}.`)])] };
  }
  const v = pick(rng, ["x", "a", "b", "y"]);
  const { a, b, k } = rootPair(rng, 3);
  const e1 = randInt(rng, 1, 4), t = randInt(rng, 2, 3);
  const e2 = 3 * t - e1;
  if (e2 < 1) return genNwurzelGesetze(3, rng);
  const pw = (e: number) => (e === 1 ? v : `${v}^{${e}}`);
  const [m1, m2] = pick(rng, [[2, 3], [3, 2], [2, 2], [3, 4], [2, 4]] as [number, number][]);
  return { steps: [st(`Fasse zusammen und vereinfache (${v} > 0).`, [
    m`\sqrt[3]{${a}${pw(e1)}} \cdot \sqrt[3]{${b}${pw(e2)}} = \sqrt[3]{${ng(a * b, { mistakes: [mk(a + b, "Unter der Wurzel wird multipliziert.")] })}\,${v}^{${ng(3 * t, { mistakes: [mk(e1 * e2, "Gleiche Basis: Exponenten addieren.")] })}}} = ${ng(k)}\,${v}^{${ng(t, { mistakes: [mk(3 * t, "Beim Wurzelziehen wird der Exponent durch 3 geteilt.")] })}}`,
    m`${m1 === 2 ? `\\sqrt{${troot(m2, v)}}` : `\\sqrt[${m1}]{${troot(m2, v)}}`} = \sqrt[${ng(m1 * m2, { mistakes: [mk(m1 + m2, "Wurzelexponenten multiplizieren.", undefined, "wurzel.verschachtelt")] })}]{${v}}`,
  ], `Multipliziere ${a} und ${b} unter der Kubikwurzel und addiere bei ${v} die Exponenten ${e1} und ${e2}.`,
  `∛(${a}${v}${e1 === 1 ? "" : supText(e1)} · ${b}${v}${e2 === 1 ? "" : supText(e2)}) = ∛(${a * b}${v}${supText(3 * t)}) = ${k}${v}${t === 1 ? "" : supText(t)}; verschachtelt: $${rtx(m1 * m2, v)}$.`,
  [wl(`${a} · ${b} = ${a * b} = ${k}³; ${v}${e1 === 1 ? "" : supText(e1)} · ${v}${e2 === 1 ? "" : supText(e2)} = ${v}${supText(3 * t)}.`), wl(`∛(${v}${supText(3 * t)}) = ${v}${t === 1 ? "" : supText(t)}.`)])] };
}

// nwurzel-teilweise-ziehen --------------------------------------------------------

const powerFree = (r: number, n: number) => { for (let k = 2; k ** n <= r; k++) if (r % k ** n === 0) return false; return true; };

function genTeilweise(level: Level, rng: Rng): Draft {
  const rootItem = (n: number, k: number, r: number) => {
    const c = ng(k, { mistakes: [mk(k ** n, `Vor die Wurzel kommt die ${wz(n)} des Faktors.`)] }), rr = ng(r);
    return { node: grp(m`${troot(n, k ** n * r)} = ${c}${troot(n, "") .replace(/\{\}$/, "")}{${rr}}`, { kind: "root", coef: c, rad: rr, n, value: [k, r], simplify: "remark" }), text: `$${troot(n, k ** n * r)} = ${troot(n, `${k ** n} \\cdot ${r}`)} = ${k}${troot(n, r)}$`, hint: `Welche ${n === 3 ? "Kubikzahl" : "vierte Potenz"} steckt in ${k ** n * r}?` };
  };
  if (level <= 2) {
    const items: { node: MathContent; text: string; hint: string }[] = [];
    const keys = new Set<string>();
    for (let i = 0; items.length < 2 && i < 50; i++) {
      const n = level === 1 ? 3 : pick(rng, [3, 4]);
      const k = level === 1 ? randInt(rng, 2, 3) : n === 3 ? randInt(rng, 3, 5) : randInt(rng, 2, 3);
      const r = randInt(rng, 2, n === 4 ? 8 : 11);
      // ⁴√4 = √2 wäre noch nicht fertig
      if (!powerFree(r, n) || (n === 4 && r === 4) || keys.has(`${n}-${k}-${r}`) || k ** n * r > 1500) continue;
      keys.add(`${n}-${k}-${r}`);
      items.push(rootItem(n, k, r));
    }
    return { steps: [st("Ziehe die Wurzel teilweise.", [
      ...items.map((it) => it.node),
      tx("Warum darfst du einen Faktor vor die Wurzel ziehen? ", sel(["Weil unter der Wurzel ein Produkt steht.", "Weil unter der Wurzel eine Summe steht."], 0, [{ option: 1, message: "Aus einer Summe darf man die Wurzel nicht gliedweise ziehen – nur aus einem Produkt." }]), "."),
    ], items[0].hint, items.map((it) => it.text).join("; ") + ".", [wl("Kubikzahlen: 8, 27, 64, 125, 216 …; vierte Potenzen: 16, 81, 256 …"), wl("ⁿ√(kⁿ · r) = k · ⁿ√r.")])] };
  }
  const v = pick(rng, ["a", "x", "b"]);
  const n = pick(rng, [2, 3, 3]);
  const k = randInt(rng, 2, 3) + (n === 2 ? 1 : 0), r = pick(rng, [2, 3, 5, 6, 7].filter((x) => powerFree(x, n)));
  // Exponenten ≥ 2, damit keine 1 getippt werden muss; bei √ bleibt genau ein Faktor a unter der Wurzel
  const q = randInt(rng, 2, 3), s = n === 2 ? 1 : 2;
  const e = n * q + s;
  const c = ng(k), rr = ng(r);
  const notDone = `Unter der Wurzel steckt noch ${v}${supText(n)} – zieh es heraus.`;
  const eo = ng(q, { mistakes: [mk(e, "Vor die Wurzel kommt nur der Teil, der sich ziehen lässt."), mk(q - 1, `${n === 2 ? "√" : "∛"}(${v}${supText(n * q)}) = ${v}${supText(q)}, denn (${v}${supText(q)})${supText(n)} = ${v}${supText(n * q)}.`)] }), ei = ng(s, { mistakes: [mk(0, "Ein Rest bleibt unter der Wurzel."), mk(s + n, notDone)] });
  const node = n === 2
    ? grp(m`${troot(n, `${k ** n * r}${v}^{${e}}`)} = ${c}\,${v}^{${eo}}\sqrt{${rr}\,${v}}`, { kind: "root", coef: c, rad: rr, n, value: [k, r], simplify: "remark" })
    : grp(m`${troot(n, `${k ** n * r}${v}^{${e}}`)} = ${c}\,${v}^{${eo}}\sqrt[${n}]{${rr}\,${v}^{${ei}}}`, { kind: "root", coef: c, rad: rr, n, value: [k, r], simplify: "remark" });
  return { steps: [st(`Ziehe die Wurzel so weit wie möglich (${v} > 0).`, [node], `Zerlege ${k ** n * r} und ${v}${supText(e)} getrennt.`,
    `${k ** n * r}${v}${supText(e)} = ${k ** n}${v}${supText(n * q)} · ${r}${v}${s === 1 ? "" : supText(s)}; Wurzel: ${k}${v}${q === 1 ? "" : supText(q)} · ${n === 2 ? "√" : "∛"}(${r}${v}${s === 1 ? "" : supText(s)}).`,
    [wl(`${k ** n * r} = ${k ** n} · ${r} mit ${k ** n} = ${k}${supText(n)}.`), wl(`${v}${supText(e)} = (${v}${q === 1 ? "" : supText(q)})${supText(n)} · ${v}${s === 1 ? "" : supText(s)}.`)])] };
}

// nwurzel-faktor-hinein -----------------------------------------------------------

function genFaktorHinein(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const all: [number, number][] = [];
    for (let a = 2; a <= 7; a++) for (const b of [2, 3, 5, 6, 7, 10, 11]) all.push([a, b]);
    const items = sample(rng, all, 2);
    return { steps: [st("Schreibe als eine Wurzel.", [
      ...items.map(([a, b]) => m`${a}\sqrt{${b}} = \sqrt{${ng(a * a * b, { mistakes: [mk(a * b, `Der Faktor ${a} muss quadriert unter die Wurzel: ${a} = √${a * a}.`, undefined, "wurzel.faktor-nicht-quadriert")] })}}`),
      tx("Warum wird der Faktor vor der Wurzel quadriert? ", sel(["Weil $a = \\sqrt{a^2}$ ist.", "Weil $a^2$ eine Quadratzahl ist."], 0, [{ option: 1, message: "Quadratzahl allein genügt nicht: Der Faktor selbst wird als Wurzel geschrieben, a = √(a²)." }]), "."),
    ], `Bei ${items[0][0]}√${items[0][1]}: Welche Potenz von ${items[0][0]} steht unter der Quadratwurzel?`, items.map(([a, b]) => `${a}√${b} = √(${a * a} · ${b}) = √${a * a * b}`).join("; ") + ".", [wl("a√b = √(a²) · √b = √(a²b)."), wl("Dann unter der Wurzel multiplizieren.")],
    `Der Faktor ${items[0][0]} kommt zweimal unter die Wurzel: ${items[0][0]} · ${items[0][0]}. Multipliziere dann mit ${items[0][1]}.`)] };
  }
  if (level === 2) {
    const [q, r] = pick(rng, [[2, 2], [2, 3], [3, 2], [2, 5], [3, 3], [2, 7], [4, 2], [2, 6], [3, 5], [5, 2], [2, 10], [4, 3]] as [number, number][]);
    const [a, b] = pick(rng, [[2, 3], [2, 5], [3, 2], [2, 4], [3, 3], [2, 7], [4, 2], [2, 10], [3, 4], [5, 2], [2, 6], [4, 3]] as [number, number][]);
    return { steps: [st("Schreibe als eine Wurzel.", [
      m`\frac{1}{${q}}\sqrt{${q * q * r}} = \sqrt{${ng(r, { mistakes: [mk(q * q * r / q, `1/${q} = √(1/${q * q}): Der Radikand wird durch ${q * q} geteilt.`), mk(q ** 4 * r, `Mit 1/${q} multiplizieren heißt: Der Radikand wird durch ${q * q} geteilt, nicht mal ${q * q}.`)] })}}`,
      m`${a}\sqrt[3]{${b}} = \sqrt[3]{${ng(a ** 3 * b, { mistakes: [mk(a * a * b, "Bei der Kubikwurzel kommt der Faktor hoch 3 unter die Wurzel."), mk(a * b, "Der Faktor muss hoch 3 unter die Wurzel.")] })}}`,
    ], `Bei √(${q * q * r})/${q}: Welcher Quadratfaktor steckt in ${q * q * r}? Bei ${a}∛${b}: Mit welcher Hochzahl kommt ${a} unter die Kubikwurzel?`, `1/${q} · √${q * q * r} = √(${q * q * r} : ${q * q}) = √${r}; ${a}∛${b} = ∛(${a ** 3} · ${b}) = ∛${a ** 3 * b}.`, [wl(`1/${q} = √(1/${q * q}).`), wl(`${a} = ∛${a ** 3}.`)],
    `Quadriere den Faktor: (1/${q})² = 1/${q * q}, dann den Radikanden durch ${q * q} teilen. Bei ${a}∛${b} kommt ${a} hoch 3 unter die Wurzel.`)] };
  }
  const items: { text: string; key: number }[] = [];
  const used = new Set<number>();
  for (let i = 0; items.length < 4 && i < 80; i++) {
    const a = randInt(rng, 1, 5), b = randInt(rng, 2, 12);
    if (!powerFree(b, 2)) continue;
    const key = a * a * b;
    if (used.has(key) || key < 10 || key > 80) continue;
    used.add(key);
    items.push({ text: a === 1 ? `$\\sqrt{${b}}$` : `$${a}\\sqrt{${b}}$`, key });
  }
  const content = sortContent(rng, items, true);
  return { steps: [st("Ordne der Größe nach – die kleinste Zahl zuerst. Bringe dazu die Faktoren unter die Wurzel.", [content], `Rechne ${items[0].text} in eine Wurzel um und vergleiche die Radikanden.`,
    [...items].sort((x, y) => x.key - y.key).map((it) => { const t = it.text.replace(/\$/g, "").replace(/\\sqrt\{(\d+)\}/, "√$1"); return t === `√${it.key}` ? t : `${t} = √${it.key}`; }).join(" < "), [wl("Faktor quadrieren und unter die Wurzel bringen."), wl("Größerer Radikand – größere Wurzel.")])] };
}

// nwurzel-zusammenfassen ----------------------------------------------------------

function genZusammenfassen(level: Level, rng: Rng): Draft {
  const group = (lhs: string, n: number, coef: number, rad: number, radWrong: Mk[] = []) => {
    const c = ng(coef, { signed: true }), r = ng(rad, { mistakes: [mk(2 * rad, "Beim Zusammenfassen bleibt der Radikand gleich – nur die Faktoren davor werden addiert."), ...radWrong] });
    return grp(m`${lhs} = ${c}${n === 2 ? "\\sqrt" : `\\sqrt[${n}]`}{${r}}`, { kind: "root", coef: c, rad: r, n, value: [coef, rad], simplify: "remark" });
  };
  const rt = (c: number, n: number, r: number, lead = false) => `${lead ? (c < 0 ? "-" : "") : c < 0 ? " - " : " + "}${Math.abs(c) === 1 ? "" : Math.abs(c)}${troot(n, r)}`;
  if (level === 1) {
    const items = [pick(rng, [3, 4]), pick(rng, [3, 5, 4])].map((n, i) => {
      const r = pick(rng, [2, 3, 5, 6, 7].filter((x) => powerFree(x, n)));
      const a = randInt(rng, 2, 9), b = randInt(rng, 1, 12) * (i === 1 && coin(rng) ? -1 : 1);
      const sum = a + b;
      if (sum === 0) return { n, r, a, b: 1, sum: a + 1 };
      return { n, r, a, b, sum };
    });
    return { steps: [st("Fasse zusammen.", items.map((it) => group(rt(it.a, it.n, it.r, true) + rt(it.b, it.n, it.r), it.n, it.sum, it.r)), `Bei ${items[0].a}${items[0].n === 2 ? "√" : "∛"}${items[0].r} ${items[0].b < 0 ? "−" : "+"} ${Math.abs(items[0].b)}${items[0].n === 2 ? "√" : "∛"}${items[0].r} bleibt die ${wz(items[0].n)} gleich. Addiere die Zahlen davor.`,
      items.map((it) => `${it.a} ${it.b < 0 ? "−" : "+"} ${Math.abs(it.b)} = ${nt(it.sum)}`).join("; ") + ".", [wl("a · ⁿ√r + b · ⁿ√r = (a + b) · ⁿ√r."), wl("Der Radikand bleibt gleich.")],
      `Rechne nur mit den Zahlen davor: ${items[0].a} ${items[0].b < 0 ? "−" : "+"} ${Math.abs(items[0].b)}. Die Wurzel bleibt unverändert.`)] };
  }
  if (level === 2) {
    const items: { lhs: string; n: number; coef: number; r: number; big: number; text: string }[] = [];
    for (let i = 0; items.length < 2 && i < 40; i++) {
      const n = pick(rng, [3, 3, 4]);
      const r = pick(rng, [2, 3, 5].filter((x) => powerFree(x, n)));
      const k = randInt(rng, 2, n === 3 ? 4 : 3), a = randInt(rng, 1, 5), b = pick(rng, [1, 1, 2, -1, -2]);
      const coef = a + b * k;
      if (coef === 0 || items.some((o) => o.lhs.includes(String(k ** n * r)))) continue;
      const order = coin(rng);
      const lhs = order ? rt(a, n, r, true) + rt(b, n, k ** n * r) : rt(b, n, k ** n * r, true) + rt(a, n, r);
      items.push({ lhs, n, coef, r, big: k ** n * r, text: `$${troot(n, k ** n * r)} = ${k}${troot(n, r)}$, zusammen $${coef}${troot(n, r)}$` });
    }
    return { steps: [st("Ziehe zuerst teilweise die Wurzel und fasse dann zusammen.", items.map((it) => group(it.lhs, it.n, it.coef, it.r, [mk(it.big + it.r, "Radikanden darf man nicht addieren. Ziehe zuerst teilweise die Wurzel.")])), `Ziehe aus ${items[0].big} die ${wz(items[0].n)} so weit wie möglich heraus. Dann kannst du die beiden Wurzeln zusammenfassen.`, items.map((it) => it.text).join("; ") + ".", [wl("Erst teilweise radizieren, dann sind die Wurzeln gleich."), wl("Dann die Faktoren davor addieren.")])] };
  }
  // Stufe 3: Quadrat- und Kubikwurzeln gemischt, mit Brüchen
  for (let i = 0; i < 60; i++) {
    const r3 = pick(rng, [2, 3]), r2 = pick(rng, [2, 3, 5]);
    const half = coin(rng);
    const k3 = half ? 4 : 2, k2 = randInt(rng, 2, 4);
    const c3 = half ? 0.5 : pick(rng, [1, 2]), c3b = -pick(rng, [1, 2, 3]);
    const c2 = pick(rng, [1, 2]), c2b = -pick(rng, [1, 2]);
    const cube = c3 * k3 + c3b, sq = c2 * k2 + c2b;
    if (!isInt(cube) || cube <= 0 || sq <= 0) continue;
    const f3 = half ? `\\frac{1}{2}${troot(3, k3 ** 3 * r3)}` : `${c3 === 1 ? "" : c3}${troot(3, k3 ** 3 * r3)}`;
    const lhs = `${f3} + ${c2 === 1 ? "" : c2}${troot(2, k2 * k2 * r2)} - ${c3b === -1 ? "" : -c3b}${troot(3, r3)} - ${c2b === -1 ? "" : -c2b}${troot(2, r2)}`;
    const g2c = ng(sq, { signed: true }), g2r = ng(r2), g3c = ng(cube, { signed: true }), g3r = ng(r3);
    const node = grp(m`${lhs} = ${g2c}\sqrt{${g2r}} + ${g3c}\sqrt[3]{${g3r}}`, { kind: "root", coef: g2c, rad: g2r, n: 2, value: [sq, r2], simplify: "remark" }, { kind: "root", coef: g3c, rad: g3r, n: 3, value: [cube, r3], simplify: "remark" });
    return { steps: [st("Fasse so weit wie möglich zusammen.", [node], `Ziehe aus ${k3 ** 3 * r3} und ${k2 * k2 * r2} die Wurzeln teilweise heraus.`,
      `∛${k3 ** 3 * r3} = ${k3}∛${r3}, √${k2 * k2 * r2} = ${k2}√${r2}; Quadratwurzeln: ${c2 * k2} − ${-c2b} = ${sq}, Kubikwurzeln: ${fmt(c3 * k3)} − ${-c3b} = ${cube}.`,
      [wl(`∛${k3 ** 3 * r3} = ∛(${k3 ** 3} · ${r3}) = ${k3}∛${r3}; √${k2 * k2 * r2} = ${k2}√${r2}.`), wl("Quadratwurzeln und Kubikwurzeln getrennt zusammenfassen.")])] };
  }
  return genZusammenfassen(2, rng);
}

// nwurzel-summe-fehler ------------------------------------------------------------

/** [k³, j³ − k³]: Summe ist eine Kubikzahl, der erste Summand auch */
const CUBE_SUMS: [number, number][] = [];
for (let j = 3; j <= 10; j++) for (let k = 2; k < j; k++) CUBE_SUMS.push([k ** 3, j ** 3 - k ** 3]);
/** pythagoreische Tripel mit c ≤ 50 */
const TRIPLES: [number, number, number][] = [];
for (let c = 5; c <= 65; c++) for (let a = 3; a < c; a++) { const b = Math.round(Math.sqrt(c * c - a * a)); if (b > a && a * a + b * b === c * c) TRIPLES.push([a, b, c]); }

function genSummeFehler(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [a, b] = pick(rng, CUBE_SUMS);
    const first = coin(rng);
    const sumTex = first ? `${a} + ${b}` : `${b} + ${a}`;
    const s = a + b, ka = iroot(a, 3)!, ks = iroot(s, 3)!;
    const cb = Math.floor(b ** (1 / 3) + 1e-9);
    const hiCube = (cb + 1) ** 3;
    // Ist die obere Schranke zugleich die gesuchte Summe, nur die untere Kubikzahl ausrechnen.
    const cubeCalc = hiCube === s ? `Rechne ${cb}${supText(3)} = ${cb ** 3}; die nächste Kubikzahl ist größer.` : `Rechne ${cb}${supText(3)} = ${cb ** 3} und ${cb + 1}${supText(3)} = ${hiCube}.`;
    const sumRoots = first ? `\\sqrt[3]{${a}} + \\sqrt[3]{${b}}` : `\\sqrt[3]{${b}} + \\sqrt[3]{${a}}`;
    const swap = coin(rng);
    const ans = swap ? 2 : 0;
    const msgs = [{ option: 1, message: "Eine Wurzel aus einer Summe ist nicht die Summe der Wurzeln." }, { option: 2 - ans, message: `∛${b} liegt zwischen ${cb} und ${cb + 1}; die Summe der Wurzeln ist also mehr als ${ka + cb}, die Wurzel aus der Summe nur ${ks}.` }];
    return { steps: [st("Berechne und vergleiche.", [
      m`\sqrt[3]{${sumTex}} = \sqrt[3]{${ng(s, { mistakes: [mk(a * b, "Unter der Wurzel wird zuerst addiert.")] })}} = ${ng(ks)}`,
      m`\sqrt[3]{${a}} = ${ng(ka)}`,
      swap ? m`${sumRoots} \quad ${sel(REL, ans, msgs)} \quad \sqrt[3]{${sumTex}}` : m`\sqrt[3]{${sumTex}} \quad ${sel(REL, ans, msgs)} \quad ${sumRoots}`,
    ], `Überlege: ∛${b} liegt zwischen welchen ganzen Zahlen?`, `∛(${a} + ${b}) = ∛${s} = ${ks}; ∛${a} + ∛${b} = ${ka} + ∛${b} ≈ ${fmt(Math.round((ka + b ** (1 / 3)) * 100) / 100)} – also ∛(${a} + ${b}) < ∛${a} + ∛${b}.`, [wl("ⁿ√(a + b) ≠ ⁿ√a + ⁿ√b."), wl(`∛${b} ≈ ${fmt(Math.round(b ** (1 / 3) * 100) / 100)}.`)],
    `${cubeCalc} Damit schätzt du beide Seiten ab.`)] };
  }
  if (level === 2) {
    let [p, q, r] = pick(rng, TRIPLES);
    if (coin(rng)) [p, q] = [q, p];
    const a = p * p, b = q * q;
    const pow = coin(rng, 0.6);
    const L = pow ? `\\left(${a} + ${b}\\right)^{\\frac{1}{2}}` : `\\sqrt{${a} + ${b}}`;
    const R = pow ? `${a}^{\\frac{1}{2}} + ${b}^{\\frac{1}{2}}` : `\\sqrt{${a}} + \\sqrt{${b}}`;
    const swap = coin(rng);
    const cmpSel = sel(REL, swap ? 2 : 0, [{ option: 1, message: "Die Wurzel (hoch 1/2) darf man nicht auf die Summanden einzeln verteilen." }, { option: swap ? 0 : 2, message: `Vergleiche deine Ergebnisse: ${r} und ${p + q}.` }]);
    return { steps: [st("Berechne beide Seiten und vergleiche.", [
      m`${L} = ${ng(r, { mistakes: [mk(p + q, "Erst addieren, dann die Wurzel ziehen.")] })}`,
      m`${R} = ${ng(p)} + ${ng(q)} = ${ng(p + q)}`,
      swap ? m`${R} \quad ${cmpSel} \quad ${L}` : m`${L} \quad ${cmpSel} \quad ${R}`,
    ], `Bei √${a + b} und √${a} + √${b}: Rechne beide Seiten getrennt aus.`, `(${a} + ${b})^(1/2) = √${a + b} = ${r}; ${a}^(1/2) + ${b}^(1/2) = ${p} + ${q} = ${p + q}; also ${r} < ${p + q}.`, [wl("(a + b)^(1/n) ≠ a^(1/n) + b^(1/n)."), wl(`√${a + b} = ${r}.`)])] };
  }
  const name = pick(rng, NAMES10);
  const [p, q, r] = pick(rng, TRIPLES);
  const [ca, cb] = pick(rng, CUBE_SUMS);
  const x = pick(rng, ["x", "a"]), k = randInt(rng, 2, 5);
  const pool: Card[] = [
    { text: `$\\sqrt{${p * p} + ${q * q}} = ${p} + ${q}$`, ok: false, msg: `√(${p * p} + ${q * q}) = √${r * r} = ${r}.` },
    { text: `$\\sqrt[3]{${ca} + ${cb}} = \\sqrt[3]{${ca}} + \\sqrt[3]{${cb}}$`, ok: false, msg: "Die Wurzel aus einer Summe darf man nicht aufteilen." },
    { text: `$\\left(${x}^{${k * 2}} + ${x}^{${k * 2}}\\right)^{\\frac{1}{2}} = 2${x}^{${k}}$`, ok: false, msg: `$\\left(2${x}^{${2 * k}}\\right)^{\\frac{1}{2}} = \\sqrt{2}\\,${x}^{${k}}$` },
    { text: `$\\sqrt[3]{${x}^{3} + 8} = ${x} + 2$`, ok: false, msg: "Wurzel aus einer Summe ≠ Summe der Wurzeln." },
    { text: `$\\sqrt[3]{8 \\cdot ${x}^{3}} = 2${x}$`, ok: true },
    { text: `$\\sqrt{${p * p} \\cdot ${q * q}} = ${p * q}$`, ok: true },
    { text: `$\\left(${ca} \\cdot 8\\right)^{\\frac{1}{3}} = ${iroot(ca, 3)! * 2}$`, ok: true },
    { text: `$\\sqrt[4]{16 ${x}^{4}} = 2${x}$`, ok: true },
    { text: `$\\left(${p * p} + ${q * q}\\right)^{\\frac{1}{2}} = ${r}$`, ok: true },
  ];
  const wrong = sample(rng, pool.filter((c) => !c.ok), randInt(rng, 2, 3));
  const right = sample(rng, pool.filter((c) => c.ok), 5 - wrong.length);
  return {
    intro: [tx(`${name} hat vereinfacht (${x} > 0).`)],
    steps: [st("Welche Umformungen sind richtig? Wähle alle richtigen aus.", [multi(rng, [...wrong, ...right], "Diese Umformung stimmt auch.")], `Gehe die Zeilen einzeln durch: Steht unter der Wurzel eine Summe oder ein Produkt? Das Wurzelgesetz zum Aufteilen gilt nur für Produkte.`,
      `Richtig: ${right.map((c) => c.text).join(" · ")}. Falsch: ${wrong.map((c) => c.text).join(" · ")}.`, [wl("ⁿ√(a · b) = ⁿ√a · ⁿ√b, aber ⁿ√(a + b) ≠ ⁿ√a + ⁿ√b."), wl("Dasselbe gilt für Potenzen mit rationalem Exponenten.")],
      `Nimm eine Zeile mit Summe unter der Wurzel. Rechne die linke und die rechte Seite getrennt aus und vergleiche beide Zahlen.`)],
  };
}

// nwurzel-nenner-rational ---------------------------------------------------------

function genNennerRational(level: Level, rng: Rng): Draft {
  /** a / (c·√b) mit Bruch-mit-Wurzel-Gruppe (Wert; ungekürzt bzw. nicht vereinfacht → Anmerkung) */
  const sqItem = (a: number, c: number, b: number) => {
    const [p, q] = red(a, c * b);
    const coef = ng(p, { optional: true }), rad = ng(b, { mistakes: [mk(b * b, `Mit √${b} erweitert: Unter der Wurzel bleibt ${b}.`)] });
    // Fehlerwert „Nenner quadriert“ nur als ungekürzter Wert c·b² und nur, wenn er sich vom richtigen erweiterten Nenner c·b unterscheidet
    const sqDen = c * b * b;
    const den = ng(q, { mistakes: sqDen !== q && sqDen !== c * b ? [mk(sqDen, `Im Nenner steht ${c === 1 ? "" : `${c} · `}√${b} · √${b} = ${c === 1 ? "" : `${c} · `}${b}, nicht ${c === 1 ? "" : `${c} · `}${b}².`)] : [] });
    const left = `\\frac{${a}}{${c === 1 ? "" : c}\\sqrt{${b}}}`;
    const node = grp(m`${left} = \frac{${coef}\sqrt{${rad}}}{${den}}`, { kind: "rootfrac", coef, rad, den, value: [p, b, q] });
    const text = `$${left} = \\frac{${a}\\sqrt{${b}}}{${c * b}}${gcd2(a, c * b) > 1 ? ` = \\frac{${p === 1 ? "" : p}\\sqrt{${b}}}{${q}}` : ""}$`;
    return { node, text, hint: `Mit welchem Faktor machst du ${c === 1 ? "" : `${c} · `}√${b} zu einer Zahl ohne Wurzel?`, b };
  };
  if (level <= 2) {
    const items: { node: MathContent; text: string; hint: string; b: number }[] = [];
    const keys = new Set<string>();
    for (let i = 0; items.length < 2 && i < 80; i++) {
      const b = pick(rng, [2, 3, 5, 6, 7, 10, 11]);
      // Katalogfall a/√a (Stufe 2): Ergebnis √a
      if (level === 2 && items.length === 0 && coin(rng, 0.3)) { if (keys.has(`aa-${b}`)) continue; keys.add(`aa-${b}`); items.push(sqItem(b, 1, b)); continue; }
      const c = level === 1 ? 1 : randInt(rng, 2, 4);
      const a = level === 1 ? randInt(rng, 1, 9) : pick(rng, [b, 2 * b, 1, 3, 5, randInt(rng, 1, 9)]);
      if (keys.has(`${a}-${c}-${b}`) || (level === 1 && red(a, b)[1] === 1)) continue;
      keys.add(`${a}-${c}-${b}`);
      items.push(sqItem(a, c, b));
    }
    return { steps: [st("Mache den Nenner rational und kürze vollständig. Ein Faktor 1 vor der Wurzel darf fehlen, der Nenner 1 wird eingetragen.", items.map((it) => it.node), items[0].hint, items.map((it) => it.text).join("; ") + ".", [wl("Mit √b erweitern: Im Nenner steht dann b."), wl("Danach kürzen, wenn möglich.")],
      `Erweitere mit √${items[0].b}: Dann steht im Nenner keine Wurzel mehr.`) ] };
  }
  if (coin(rng)) {
    const b = pick(rng, [2, 3, 5, 6, 7]), a = pick(rng, [1, 2, 3, 4, 5, 7, 8, 9].filter((x) => x % b !== 0));
    const radOut = b * b;
    const [p, q] = red(a, b);
    const f = fracGaps(p, q);
    const rr = ng(radOut, { mistakes: [mk(b, `Erweitere mit ∛${b}²: Unter der Wurzel steht dann ${b}².`)] });
    f.den.mistakes = [mk(b * b, `Im Nenner steht ∛${b} · ∛${b * b} = ∛${b ** 3} = ${b}.`)];
    const left = `\\frac{${a}}{\\sqrt[3]{${b}}}`;
    const node = grp(m`${left} = \frac{${f.num}\sqrt[3]{${rr}}}{${f.den}}`, { kind: "frac", num: f.num, den: f.den, value: [p, q], reduce: "remark" });
    return { steps: [st("Mache den Nenner rational. Kürze vollständig; eine 1 vor der Wurzel schreibst du mit.", [node], `Womit erweiterst du ∛${b}, damit im Nenner keine Wurzel mehr steht?`, `$${left} = \\frac{${a}\\sqrt[3]{${radOut}}}{${b}}$.`, [wl(`∛${b} · ∛${b * b} = ∛${b ** 3} = ${b}.`), wl(`Also mit ∛${b * b} erweitern.`)])] };
  }
  // binomischer Nenner: c/(√b ∓ d) = c(√b ± d)/(b − d²), danach kürzen
  for (let i = 0; i < 80; i++) {
    const d = randInt(rng, 1, 4), b = pick(rng, [2, 3, 5, 6, 7, 10, 11, 13, 14, 15, 17, 19, 21].filter((x) => x > d * d && x - d * d > 1));
    if (b === undefined) continue;
    const den0 = b - d * d;
    const c = pick(rng, [1, 2, 3, 4, 6].filter((x) => x !== den0));
    const [k, q] = red(c, den0);
    if (q === 1 && k === 1) continue;
    const minus = coin(rng);
    const kg = ng(k, { mistakes: [mk(c, "Richtig erweitert – kürze noch den Faktor mit dem Nenner.")] });
    const qg = ng(q, { mistakes: [mk(b + d * d, `Dritte binomische Formel: (√${b} − ${d})(√${b} + ${d}) = ${b} − ${d}².`, undefined, "binom.falsche-formel"), ...(d !== 1 ? [mk(b - d, `Auch die ${d} wird quadriert: ${d}² = ${d * d}.`)] : []), ...(den0 !== q ? [mk(den0, "Richtig erweitert – jetzt noch kürzen.")] : [])] });
    // Rechenzeichen des konjugierten Terms als eigene Auswahl (nicht vorgeben)
    const signSel = sel(["+", "−"], minus ? 0 : 1, [{ option: minus ? 1 : 0, message: "Erweitere mit dem Term, der sich nur im Rechenzeichen unterscheidet." }]);
    const node = grp(m`\frac{${c}}{\sqrt{${b}} ${minus ? "-" : "+"} ${d}} = \frac{${kg}\left(\sqrt{${ng(b)}} ${signSel} ${ng(d)}\right)}{${qg}}`, { kind: "frac", num: kg, den: qg, value: [k, q], reduce: "remark" });
    return { steps: [st("Mache den Nenner rational und kürze vollständig. Einen Faktor 1 vor der Klammer schreibst du mit.", [node], `Im Nenner steht √${b} ${minus ? "−" : "+"} ${d}. Mit welchem Rechenzeichen erweiterst du, damit die Wurzel verschwindet?`,
      `Erweitern mit √${b} ${minus ? "+" : "−"} ${d}: Nenner (√${b})² − ${d}² = ${b} − ${d * d} = ${den0}; ${c}/${den0}${q !== den0 ? ` = ${k}/${q}` : ""}.`, [wl("(a − b)(a + b) = a² − b²."), wl(`(√${b})² − ${d}² = ${den0}.`), wl(`Faktor vor der Klammer: ${c}/${den0}${q !== den0 ? ` = ${k}/${q}` : ""}.`)])] };
  }
  return genNennerRational(2, rng);
}
const gcd2 = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd2(b, a % b));

// nwurzel-gleichungen -------------------------------------------------------------

function genNwurzelGleichungen(level: Level, rng: Rng): Draft {
  type Eq = { tex: string; sol: number[]; text: string; wrong?: { value: number; message: string }[] };
  const eqs: Eq[] = [];
  const add = (e: Eq) => { if (!eqs.some((o) => o.tex === e.tex)) eqs.push(e); };
  for (let i = 0; eqs.length < 2 && i < 40; i++) {
    if (level === 1) {
      const n = pick(rng, [2, 3, 4, 3]), c = randInt(rng, 2, n === 2 ? 12 : n === 3 ? 6 : 4);
      add({ tex: `${troot(n, "x")} = ${c}`, sol: [c ** n], text: `x = ${c}${supText(n)} = ${c ** n}`, wrong: [{ value: c * n, message: `Die Umkehrung der ${wzDat(n)} ist hoch ${n}, nicht mal ${n}.` }] });
    } else if (level === 2) {
      if (coin(rng)) {
        const n = pick(rng, [2, 3]), f = pick(rng, [2, 3, 4]), c = randInt(rng, 2, n === 2 ? 10 : 4);
        if ((c ** n) % f !== 0) continue;
        add({ tex: `${troot(n, `${f}x`)} = ${c}`, sol: [c ** n / f], text: `${f}x = ${c ** n}, x = ${c ** n / f}`, wrong: [{ value: c ** n, message: `Das ist ${f}x – teile noch durch ${f}.` }] });
      } else {
        const n = pick(rng, [2, 3, 4]), c = randInt(rng, 2, n === 2 ? 12 : n === 3 ? 6 : 4);
        add({ tex: `x^{\\frac{1}{${n}}} = ${c}`, sol: [c ** n], text: `x = ${c}${supText(n)} = ${c ** n}`, wrong: [{ value: c * n, message: `Hoch 1/${n} rückgängig: hoch ${n}.` }] });
      }
    } else {
      if (eqs.length === 0) {
        const n = pick(rng, [4, 5, 3, 6]), c = randInt(rng, 10, 200);
        if (iroot(c, n) !== null) continue;
        const r = c ** (1 / n);
        add({ tex: `x^{${n}} = ${c}`, sol: n % 2 ? [r] : [-r, r], text: `$x = ${n % 2 ? "" : "\\pm "}${rtx(n, c)} \\approx ${n % 2 ? "" : "\\pm "}${r.toFixed(2).replace(".", "{,}")}$`, wrong: n % 2 ? [{ value: -Math.round(r * 100) / 100, message: `(−${r.toFixed(2).replace(".", ",")})${supText(n)} ist negativ – ungerader Exponent: nur eine Lösung.` }] : [] });
      } else {
        const [mm, n] = pick(rng, [[3, 4], [2, 3], [3, 2], [2, 5], [4, 3]] as [number, number][]);
        const k = randInt(rng, 2, 3);
        add({ tex: `\\left(x^{\\frac{1}{${n}}}\\right)^{${mm}} = ${k ** mm}`, sol: [k ** n], text: `x^(${mm}/${n}) = ${k ** mm}, x^(1/${n}) = ${k}, x = ${k ** n}`, wrong: [{ value: k ** mm, message: "Das ist der Wert der Potenz, nicht x." }] });
      }
    }
  }
  const content: Content[] = [];
  eqs.forEach((e, i) => { content.push(m`${e.tex}`); content.push(solset(e.sol, level === 3 && i === 0 ? { round: 2, mistakes: e.wrong } : { mistakes: e.wrong })); });
  return { steps: [st(level === 3 ? "Bestimme die Lösungsmenge. Runde, wo nötig, auf Hundertstel." : "Bestimme die Lösungsmenge.", content,
    `Bei $${eqs[0].tex}$: ${level === 3 ? "Ziehe die passende Wurzel und prüfe, ob das Vorzeichen stimmt." : "Welche Umkehrung führt auf x?"}`, eqs.map((e) => e.text).join("; ") + ".",
    [wl("ⁿ√x = c ⇒ x = cⁿ (für c ≥ 0)."), wl("xⁿ = c mit geradem n und c > 0 ⇒ x = ±ⁿ√c.")])] };
}

// ===========================================================================
// Streifzug: Wurzelgleichungen

// wurzelgleichung-kopf ------------------------------------------------------------

function genWgKopf(level: Level, rng: Rng): Draft {
  type Eq = { tex: string; sol: number[]; text: string; wrong?: { value: number; message: string }[]; n?: number; c?: number };
  const eqs: Eq[] = [];
  const add = (e: Eq) => { if (!eqs.some((o) => o.tex === e.tex)) eqs.push(e); };
  const vr = pick(rng, ["x", "x", "a", "y"]);
  for (let i = 0; eqs.length < 2 && i < 40; i++) {
    if (level === 1) {
      const n = eqs.length === 0 ? 2 : pick(rng, [2, 3]), c = randInt(rng, 2, n === 2 ? 15 : 6);
      add({ tex: `${troot(n, vr)} = ${c}`, sol: [c ** n], text: `${vr} = ${c ** n}`, wrong: [{ value: c * n, message: `Wurzel rückgängig: hoch ${n}, nicht mal ${n}.` }, { value: c, message: `Das ist die Zahl rechts. Nimm sie hoch ${n}.` }] });
    } else if (level === 2) {
      if (eqs.length === 1 && coin(rng, 0.5)) {
        const c = randInt(rng, 1, 9), d = randInt(rng, -6, 6);
        add({ tex: `\\sqrt{${vr}${d === 0 ? "" : d > 0 ? ` + ${d}` : ` - ${-d}`}} = -${c}`, sol: [], text: `√(…) = −${c}: keine Lösung, eine Quadratwurzel ist nie negativ`, wrong: [{ value: c * c - d, message: "Probe: Eine Wurzel ist nie negativ – diese Zahl erfüllt die Gleichung nicht." }] });
      } else {
        const c = randInt(rng, 2, 9), d = randInt(rng, -9, 9) || 3;
        const x = c * c - d;
        add({ tex: `\\sqrt{${vr}${d > 0 ? ` + ${d}` : ` - ${-d}`}} = ${c}`, sol: [x], text: `${vr} ${d > 0 ? "+" : "−"} ${Math.abs(d)} = ${c * c}, ${vr} = ${nt(x)}`, wrong: [{ value: c - d, message: "Zuerst quadrieren, dann umformen." }, { value: c * c + d, message: "Beim Umformen das Vorzeichen beachten." }], n: 2, c });
      }
    } else {
      const n = pick(rng, [2, 3]), f = pick(rng, [2, 3, 4, 5]), c = randInt(rng, 2, n === 2 ? 7 : 4);
      const d = randInt(rng, -12, 12) || 5;
      if ((c ** n - d) % f !== 0) continue;
      const x = (c ** n - d) / f;
      const rad = `${f}${vr}${d > 0 ? ` + ${d}` : ` - ${-d}`}`;
      if (coin(rng, 0.35) && eqs.length === 1) {
        if (n === 2) add({ tex: `${troot(2, rad)} = -${c}`, sol: [], text: `Quadratwurzel = −${c}: keine Lösung, eine Quadratwurzel ist nie negativ`, wrong: [{ value: x, message: "Probe: Eine Quadratwurzel ist nie negativ." }] });
        else {
          // Kubikwurzel = negative Zahl: wie ein CAS lösen (hoch 3 nehmen)
          if ((-(c ** 3) - d) % f !== 0) continue;
          const xn = (-(c ** 3) - d) / f;
          add({ tex: `${troot(3, rad)} = -${c}`, sol: [xn], text: `hoch 3 nehmen: ${f}${vr} ${d > 0 ? "+" : "−"} ${Math.abs(d)} = −${c ** 3}, ${vr} = ${nt(xn)}`, wrong: [{ value: (c ** 3 - d) / f, message: `(−${c})³ = −${c ** 3}: Das Minus bleibt beim Hoch-3-Nehmen.` }] });
        }
      } else add({ tex: `${troot(n, rad)} = ${c}`, sol: [x], text: `${f}${vr} ${d > 0 ? "+" : "−"} ${Math.abs(d)} = ${c ** n}, ${vr} = ${nt(x)}`, wrong: [{ value: (c * n - d) / f, message: `Umkehrung der Wurzel: hoch ${n}.` }], n, c });
    }
  }
  const content: Content[] = [];
  for (const e of eqs) { content.push(m`${e.tex}`); content.push(solset(e.sol, { mistakes: e.wrong, decimal: e.sol.some((s) => !isInt(s)) })); }
  const hint = eqs.map((e) => {
    const rhs = e.tex.split("=").slice(-1)[0].trim().replace("-", "−");
    return /^\\sqrt\{/.test(e.tex) && rhs.startsWith("−")
      ? `Bei $${e.tex}$: Kann eine Quadratwurzel ${rhs} ergeben?`
      : `Bei $${e.tex}$: Welche Zahl unter der Wurzel ergibt ${rhs}?`;
  }).join(" ");
  const e0 = eqs[0];
  const retry = level >= 2 && e0.n && e0.c ? `Das Gegenteil der ${e0.n === 2 ? "Quadratwurzel" : "Kubikwurzel"} ist hoch ${e0.n}: Bei $${e0.tex}$ rechnest du ${e0.c}${supText(e0.n)} = ${e0.c ** e0.n}. Das ist die Zahl, die unter der Wurzel stehen muss.` : undefined;
  return { steps: [st("Bestimme die Lösungsmenge durch Überlegen.", content, hint, eqs.map((e) => e.text).join("; ") + ".",
    [wl("√T = c mit c ≥ 0 ⇒ T = c²; ∛T = c ⇒ hoch 3 nehmen: T = c³ (auch für negatives c)."), wl("√T = negative Zahl: keine Lösung ($L = \\{\\,\\}$).")], retry)] };
}

// wurzelgleichung-definitionsbereich ----------------------------------------------

function genWgDefinition(level: Level, rng: Rng): Draft {
  const lin = (a: number, b: number) => `${a === 1 ? "" : a === -1 ? "-" : a}x${b === 0 ? "" : b > 0 ? ` + ${b}` : ` - ${-b}`}`;
  const linR = (a: number, b: number) => (a < 0 && b !== 0 ? `${b} - ${a === -1 ? "" : -a}x` : lin(a, b));
  const show = (t: string) => t.replace(/-/g, "−");
  if (level <= 2) {
    const items: Content[] = [];
    const texts: string[] = [];
    const seen = new Set<string>();
    let firstRad = "";
    for (let i = 0; items.length < 2 && i < 40; i++) {
      let a = 1, b = -randInt(rng, 1, 12);
      if (level === 2) {
        a = pick(rng, [2, 3, 4, 5, -2, -3, -1, 2]);
        const bound = randInt(rng, -6, 8);
        b = -a * bound;
        if (coin(rng, 0.3) && a > 0) b = -a * bound + (a === 2 ? 1 : 0);
      } else if (coin(rng, 0.3)) b = randInt(rng, 1, 9);
      else if (coin(rng, 0.3)) { a = -1; b = randInt(rng, 2, 12); }
      const key = linR(a, b);
      if (seen.has(key)) continue;
      seen.add(key);
      if (!firstRad) firstRad = linR(a, b);
      const bound = clean(-b / a);
      const ge = a > 0 ? 0 : 1;
      items.push(tx(`$\\sqrt{${linR(a, b)}}$ ist definiert für x `, sel(["≥", "≤"], ge, [{ option: 1 - ge, message: a < 0 ? `Für große x wird ${show(linR(a, b))} negativ.` : "Für große x ist der Radikand positiv." }]), " ", ng(bound, { signed: true, decimal: true, mistakes: [mk(-bound, "Setze den Radikanden ≥ 0 und löse nach x auf – achte auf das Vorzeichen.", undefined, "def.vorzeichen"), ...(Math.abs(a) !== 1 ? [mk(-b, `Teile noch durch ${nt(a)}.`)] : [])] }), "."));
      texts.push(`${show(linR(a, b))} ≥ 0 ⇔ x ${ge === 0 ? "≥" : "≤"} ${fmt(bound)}`);
    }
    return { steps: [st("Für welche x ist die Wurzel definiert?", items, `Bei √(${firstRad}) muss der Term unter der Wurzel größer oder gleich 0 sein.`, texts.join("; ") + ".", [wl("Bedingung: Radikand ≥ 0."), wl("Ungleichung wie eine Gleichung lösen; bei · oder : mit negativer Zahl das Zeichen umdrehen.")])] };
  }
  const lo = randInt(rng, -5, 4), hi = randInt(rng, lo + 1, lo + 9);
  const a1 = pick(rng, [1, 2, 3]), a2 = pick(rng, [1, 2]);
  const r1 = lin(a1, -a1 * lo), r2 = hi === 0 ? `-${a2 === 1 ? "" : a2}x` : `${a2 * hi} - ${a2 === 1 ? "" : a2}x`;
  const eq = coin(rng) ? `\\sqrt{${r1}} + \\sqrt{${r2}}` : `\\sqrt{${r2}} - \\sqrt{${r1}}`;
  const c1 = r1 === "x" ? `x ≥ ${fmt(lo)}` : `${show(r1)} ≥ 0 ⇔ x ≥ ${fmt(lo)}`;
  const c2 = `${show(r2)} ≥ 0 ⇔ x ≤ ${fmt(hi)}`;
  return { steps: [st("Für welche x sind beide Wurzeln definiert?", [
    m`${eq}`,
    m`D = \{\, x \mid ${ng(lo, { signed: true, mistakes: [mk(-lo, "Achte auf das Vorzeichen.")] })} \le x \le ${ng(hi, { signed: true, mistakes: [mk(-hi, "Achte auf das Vorzeichen.")] })} \,\}`,
  ], `Bei ${show(r1)} und ${show(r2)} muss jeder Radikand größer oder gleich 0 sein.`, `${c1}; ${c2}; zusammen ${fmt(lo)} ≤ x ≤ ${fmt(hi)}.`, [wl(`Erste Wurzel: x ≥ ${fmt(lo)}.`), wl(`Zweite Wurzel: x ≤ ${fmt(hi)}.`), wl("Beide Bedingungen gleichzeitig: Schnittmenge.")])] };
}

// wurzelgleichung-quadrieren ------------------------------------------------------

/** Rechenbefehl als Auswahl (gemischt): richtige Option + Ablenker */
function cmdSel(rng: Rng, right: string, wrong: { text: string; msg: string }[]) {
  const opts = shuffle(rng, [right, ...wrong.map((w) => w.text).filter((t) => t !== right)]);
  return sel(opts, opts.indexOf(right), wrong.map((w) => ({ option: opts.indexOf(w.text), message: w.msg })));
}

function genWgQuadrieren(level: Level, rng: Rng): Draft {
  const lin = (a: number, b: number) => `${a === 1 ? "" : a}x${b === 0 ? "" : b > 0 ? ` + ${b}` : ` - ${-b}`}`;
  const show = (t: string) => t.replace(/-/g, "−");
  const sq = (c: number) => cmdSel(rng, "quadrieren", [{ text: "Wurzel ziehen", msg: "Die Wurzel verschwindet durch Quadrieren." }, { text: `: ${Math.abs(c) || 2}`, msg: "Die Wurzel verschwindet durch Quadrieren." }, { text: `− ${Math.abs(c) + 1}`, msg: "Die Wurzel verschwindet durch Quadrieren." }]);
  if (level <= 2) {
    const kind = level === 1 ? 0 : pick(rng, [1, 1, 2]);
    if (kind === 0 || kind === 1) {
      const a = pick(rng, [1, 2, 3, 4]), c = randInt(rng, 2, 8), e = kind === 1 ? randInt(rng, 2, 9) : 0;
      const schein = kind === 1 && coin(rng, 0.3);
      const rhs = schein ? e - c : c + e;
      let x = randInt(rng, -3, 12), b = c * c - a * x;
      if (Math.abs(b) > 40) { x = Math.round(c * c / a); b = c * c - a * x; }
      // Radikand nur „x“ würde eine doppelte Zeile „x = ☐“ erzeugen
      if (b === 0) { x -= 1; b = c * c - a * x; }
      const L = lin(a, b);
      const iso = rhs - e; // = ±c
      const lines = kind === 1
        ? chainTex([
          { l: `\\sqrt{${L}} + ${e}`, r: String(rhs), cmd: cmdSel(rng, `− ${e}`, [{ text: `+ ${e}`, msg: `Um + ${e} wegzubekommen, rechnet man − ${e}.` }, { text: "quadrieren", msg: "Erst die Wurzel allein auf eine Seite bringen." }, { text: `: ${e}`, msg: `Um + ${e} wegzubekommen, rechnet man − ${e}.` }]) },
          { l: `\\sqrt{${L}}`, r: ng(iso, { signed: true }), cmd: sq(c) },
          { l: L, r: ng(c * c, { mistakes: [mk(2 * c, "Quadrieren heißt: mal sich selbst."), ...(schein ? [mk(-(c * c), "Beim Quadrieren wird auch eine negative Zahl positiv.")] : [])] }) },
          { l: "x", r: ng(x, { signed: true, mistakes: [mk(c * c + b, "Beim Umformen das Vorzeichen beachten.")] }) },
        ], { align: "left" })
        : chainTex([
          { l: `\\sqrt{${L}}`, r: String(c), cmd: sq(c) },
          { l: L, r: ng(c * c, { mistakes: [mk(c, "Die rechte Seite wird auch quadriert."), mk(2 * c, "Quadrieren heißt: mal sich selbst.")] }) },
          { l: "x", r: ng(x, { signed: true, mistakes: [mk(c * c + b, "Beim Umformen das Vorzeichen beachten.")] }) },
        ], { align: "left" });
      const leftTex = `\\sqrt{${a === 1 ? "" : `${a} \\cdot `}\\left(${texNum(x)}\\right)${b === 0 ? "" : b > 0 ? ` + ${b}` : ` - ${-b}`}}${kind === 1 ? ` + ${e}` : ""}`;
      const lhs = c + e;
      const probe = m`\text{Probe: } ${leftTex} = ${ng(lhs, { signed: true, mistakes: schein ? [mk(rhs, "Rechne die linke Seite wirklich aus – eine Wurzel ist nie negativ.")] : [] })} \quad \text{rechts: } ${rhs}`;
      const L2 = solset(schein ? [] : [x], { mistakes: schein ? [{ value: x, message: "Die Probe geht nicht auf. Das ist eine Scheinlösung." }] : [] });
      return { steps: [
        st(kind === 1 ? "Isoliere die Wurzel, wähle die Rechenbefehle und löse." : "Wähle den Rechenbefehl und löse.", [lines], kind === 1 ? `Bei √(${show(L)}) + ${e} = ${rhs}: Womit bringst du die ${e} auf die andere Seite?` : `Bei √(${show(L)}) = ${c}: Was machst du, damit die Wurzel verschwindet?`, `${kind === 1 ? `√(${show(L)}) = ${nt(iso)}; ` : ""}${show(L)} = ${c * c}; x = ${nt(x)}.`, [wl("Wurzel isolieren, dann quadrieren: (√T)² = T."), wl(`${show(L)} = ${c * c} ⇒ x = ${nt(x)}.`)]),
        st("Mache die Probe und gib die Lösungsmenge an.", [probe, L2], `Setze die gefundene Zahl in √(${show(L)})${kind === 1 ? ` + ${e}` : ""} ein und vergleiche mit ${nt(rhs)}.`, `Probe: linke Seite ${lhs}, rechte Seite ${nt(rhs)} – ${schein ? "stimmt nicht: Scheinlösung, $L = \\{\\,\\}$" : `stimmt, $L = \\{${nx(x)}\\}$`}.`, [wl("Nach dem Quadrieren ist die Probe nötig."), wl(schein ? `Eine Wurzel ist nie negativ: √… = ${nt(iso)} hat keine Lösung.` : `Beide Seiten ergeben ${rhs}.`)],
          `Setze x = ${nt(x)} ein: ${a === 1 ? "" : `${a} · `}${nt(x)}${b === 0 ? "" : b > 0 ? ` + ${b}` : ` − ${-b}`} = ${nt(c * c)}. Ziehe daraus die Wurzel.`),
      ] };
    }
    // Wurzeln auf beiden Seiten
    const a1 = pick(rng, [2, 3, 4, 5]), x = randInt(rng, 1, 9);
    const b2 = randInt(rng, 1, 12), b1 = x + b2 - a1 * x;
    const val = x + b2;
    if (Math.abs(b1) > 30) return genWgQuadrieren(2, rng);
    const d = a1 - 1;
    const chain = [{ l: `\\sqrt{${lin(a1, b1)}}`, r: `\\sqrt{${lin(1, b2)}}`, cmd: sq(b2) }, { l: lin(a1, b1), r: lin(1, b2) }, ...(d === 1 ? [] : [{ l: `${d}x`, r: ng(d * x, { signed: true }) }]), { l: "x", r: ng(x, { signed: true }) }];
    const probe = m`\text{Probe: } \sqrt{${a1} \cdot ${x}${b1 === 0 ? "" : b1 > 0 ? ` + ${b1}` : ` - ${-b1}`}} = \sqrt{${ng(val)}}, \quad \sqrt{${x} + ${b2}} = \sqrt{${ng(val)}}`;
    return { steps: [
      st("Wähle den Rechenbefehl und löse.", [chainTex(chain, { align: "left" })], `Bei √(${show(lin(a1, b1))}) = √(${show(lin(1, b2))}): Welcher Befehl lässt beide Wurzeln verschwinden?`, `${show(lin(a1, b1))} = ${lin(1, b2)}; ${d === 1 ? "" : `${d}x = ${d * x}; `}x = ${x}.`, [wl("Beide Seiten quadrieren."), wl("Lineare Gleichung lösen.")]),
      st("Mache die Probe und gib die Lösungsmenge an.", [probe, solset([x])], `Setze die gefundene Zahl in ${show(lin(a1, b1))} und ${show(lin(1, b2))} ein.`, `Beide Radikanden ergeben ${val}. $L = \\{${nx(x)}\\}$.`, [wl("Probe in der Ausgangsgleichung."), wl(`Beide Radikanden ergeben ${val}.`)]),
    ] };
  }
  // Stufe 3: √(x² + a) = x + b
  for (let i = 0; i < 80; i++) {
    const b = randInt(rng, -6, 6) || 2, x = randInt(rng, -8, 10);
    const a = (x + b) ** 2 - x * x; // = 2bx + b²
    if (a <= 0 || a > 90) continue;
    const ok = x + b >= 0;
    const rhs = `x ${b > 0 ? "+" : "-"} ${Math.abs(b)}`;
    const ab = Math.abs(b);
    const lines = chainTex([
      { l: `\\sqrt{x^{2} + ${a}}`, r: rhs, cmd: sq(b) },
      { l: `x^{2} + ${a}`, r: m`x^{2} ${b > 0 ? "+" : "-"} ${ng(2 * ab, { mistakes: [mk(ab, `Binomische Formel: Das gemischte Glied ist 2 · x · ${ab} = ${2 * ab}x.`)] })}x + ${ng(b * b)}` },
      { l: "x", r: ng(x, { signed: true }) },
    ], { align: "left" });
    const lhsVal = Math.sqrt(x * x + a);
    const probe = m`\text{Probe: } \sqrt{\left(${texNum(x)}\right)^{2} + ${a}} = ${ng(lhsVal)}, \quad ${texNum(x)} ${b > 0 ? "+" : "-"} ${ab} = ${ng(x + b, { signed: true })}`;
    const L2 = solset(ok ? [x] : [], { mistakes: ok ? [] : [{ value: x, message: "Die Probe geht nicht auf. Das ist eine Scheinlösung." }] });
    return { steps: [
      st("Wähle den Rechenbefehl und löse. Nutze eine binomische Formel.", [lines], `Bei √(x² + ${a}) = ${show(rhs)}: Rechts entsteht beim Quadrieren ein Binom.`, `x² + ${a} = x² ${b > 0 ? "+" : "−"} ${2 * ab}x + ${b * b} ⇒ ${a} − ${b * b} = ${nt(2 * b)}x ⇒ x = ${nt(x)}.`, [wl(`(${show(rhs)})² = x² ${b > 0 ? "+" : "−"} ${2 * ab}x + ${b * b}.`), wl(`x² auf beiden Seiten abziehen: ${a} − ${b * b} = ${nt(2 * b)}x, also x = ${nt(x)}.`)]),
      st("Mache die Probe und gib die Lösungsmenge an.", [probe, L2], `Bei √(x² + ${a}) = ${show(rhs)}: Vergleiche die linke Seite mit der rechten. Eine Wurzel ist nie negativ.`, `Links √${x * x + a} = ${lhsVal}, rechts ${nt(x + b)}. ${ok ? `Stimmt: $L = \\{${nx(x)}\\}$.` : "Stimmt nicht – Scheinlösung, $L = \\{\\,\\}$."}`, [wl("Nach dem Quadrieren ist die Probe nötig."), wl(ok ? "Beide Seiten gleich." : "Linke Seite positiv, rechte negativ: Scheinlösung.")],
        `Setze x = ${nt(x)} ein: (${nt(x)})² = ${x * x}, dazu ${a} ergibt ${x * x + a}. Ziehe daraus die Wurzel.`),
    ] };
  }
  return genWgQuadrieren(2, rng);
}

// wurzelgleichung-probe -----------------------------------------------------------

function genWgProbe(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES10);
  if (level <= 2) {
    const scheinPossible = level === 2;
    const schein = scheinPossible && coin(rng, 0.6);
    const c = randInt(rng, 2, 8), e = randInt(rng, 1, 9);
    // √(x + d) + e = r;  bei Scheinlösung: r − e = −c
    const d = randInt(rng, -5, 9);
    const rhs = schein ? e - c : e + c;
    const x = c * c - d;
    const L = `x${d === 0 ? "" : d > 0 ? ` + ${d}` : ` - ${-d}`}`;
    const lhsVal = c + e;
    return {
      intro: [tx(`${name} löst die Gleichung und erhält nach dem Quadrieren x = ${nt(x)}.`), mt(`\\sqrt{${L}} + ${e} = ${rhs}`)],
      steps: [
        // Probe: linke Seite als Termwert-Kette (Einsetzen, Wurzel, Plus), danach Vergleich und Lösungsmenge
        { ...evalStepFull(`${d === 0 ? "√x" : `√(x ${d > 0 ? "+" : "−"} ${Math.abs(d)})`} + ${e}`, { x: String(x) }, {
          instruction: `Mache die Probe in der Ausgangsgleichung. Setze $x = ${texNum(x)}$ in die linke Seite $\\sqrt{${L}} + ${e}$ ein und rechne Schritt für Schritt.`,
          hint: `Ersetze x durch ${nt(x)} und lies den Term von innen nach außen: Was rechnest du als Erstes, was als Letztes?`,
          explanation: `${d === 0 ? `√${nt(x)}` : `√(${nt(x)} ${d > 0 ? "+" : "−"} ${Math.abs(d)})`} + ${e} = √${c * c} + ${e} = ${lhsVal}`,
          worked: [wl("Probe immer in der Ausgangsgleichung.")],
        }), hintRetry: d === 0 ? `Ziehe zuerst die Wurzel aus ${nt(x)}. Rechne danach + ${e}.` : `Rechne zuerst ${nt(x)} ${d > 0 ? "+" : "−"} ${Math.abs(d)} unter der Wurzel. Ziehe dann die Wurzel und rechne + ${e}.` },
        st("Vergleiche mit der rechten Seite und gib die Lösungsmenge an.", [
          mt(`\\sqrt{${L}} + ${e} = ${rhs}`),
          tx(`Die rechte Seite der Gleichung ist ${nt(rhs)}. x = ${nt(x)} ist `, sel(["eine Lösung", "eine Scheinlösung"], schein ? 1 : 0, [{ option: schein ? 0 : 1, message: schein ? `Links kommt ${lhsVal} heraus, rechts steht ${nt(rhs)}.` : "Die Probe geht auf." }]), "."),
          solset(schein ? [] : [x], { mistakes: schein ? [{ value: x, message: "Die Probe geht nicht auf. Das ist eine Scheinlösung." }] : [] }),
        ], `Links steht nach der Probe eine Zahl, rechts ${nt(rhs)}. Passen sie zusammen?`, `${lhsVal}${schein ? ` ≠ ${nt(rhs)}: Scheinlösung, $L = \\{\\,\\}$` : ` = ${rhs}: $L = \\{${nx(x)}\\}$`}.`,
        [wl(schein ? `√… ist nie negativ; √… + ${e} kann nicht ${nt(rhs)} sein.` : "Beide Seiten stimmen überein.")]),
      ],
    };
  }
  // Stufe 3: vorgerechnete Lösung mit quadratischer Gleichung ohne Probe
  const wantValid = coin(rng);
  for (let i = 0; i < 200; i++) {
    const r1 = randInt(rng, 1, 7), r2 = -randInt(rng, 1, 6);
    const c = wantValid ? randInt(rng, 1, 6) : pick(rng, [0, 0, 1, -1, 2]);
    // √(A x + B) = x + c  ⇒  x² + (2c − A)x + c² − B = 0 mit Nullstellen r1, r2
    const A = 2 * c - (-(r1 + r2)), B = c * c - r1 * r2;
    if (A <= 0 || A > 12 || Math.abs(B) > 40) continue;
    const valid = [r1, r2].filter((x) => x + c >= 0 && A * x + B >= 0);
    if ((valid.length === 2) !== wantValid) continue;
    const lhsTex = `\\sqrt{${A === 1 ? "" : A}x${B === 0 ? "" : B > 0 ? ` + ${B}` : ` - ${-B}`}}`;
    const rhsTex = c === 0 ? "x" : `x ${c > 0 ? "+" : "-"} ${Math.abs(c)}`;
    const claimed = `L = \\{${r2}; ${r1}\\}`;
    return {
      intro: [tx(`${name} hat die Gleichung quadriert, die quadratische Gleichung gelöst und schreibt ohne Probe $${claimed}$.`), mt(`${lhsTex} = ${rhsTex}`)],
      steps: [st("Beurteile die Lösungsmenge und gib die richtige an.", [
        tx("Die Lösungsmenge ist ", sel(["richtig", "falsch"], valid.length === 2 ? 0 : 1, [{ option: valid.length === 2 ? 1 : 0, message: valid.length === 2 ? `Probe mit ${nt(r2)}: links ${Math.abs(r2 + c)}, rechts ${nt(r2 + c)} – das stimmt.` : `Setze ${nt(r2)} ein: Links steht eine Wurzel, rechts ${nt(r2 + c)}.` }]), "."),
        solset(valid, { mistakes: valid.length < 2 ? [{ value: r2, message: `Probe mit ${nt(r2)}: Die rechte Seite ist negativ, die Wurzel nicht – Scheinlösung.` }] : [] }),
      ], `Setze ${nt(r2)} und ${r1} in $${lhsTex}$ ein und prüfe, ob die rechte Seite passt.`, `x = ${r1}: √${A * r1 + B} = ${Math.sqrt(A * r1 + B)} und ${nt(r1 + c)} – stimmt. x = ${nt(r2)}: √${A * r2 + B} = ${Math.sqrt(Math.max(0, A * r2 + B))}, rechts ${nt(r2 + c)} – ${valid.includes(r2) ? "stimmt" : "Scheinlösung"}.`,
      [wl("Quadrieren kann Scheinlösungen erzeugen."), wl("Nur Zahlen, bei denen die Probe aufgeht, gehören in L.")],
        `Probe mit ${nt(r1)}: Links √${A * r1 + B} = ${Math.sqrt(A * r1 + B)}, rechts ${nt(r1 + c)}.`)],
    };
  }
  return genWgProbe(2, rng);
}

// wurzelgleichung-zahlenraetsel ---------------------------------------------------

function genZahlenraetsel(level: Level, rng: Rng): Draft {
  let text = "", right = "", wrongs: { text: string; msg: string }[] = [], x = 0, expl = "";
  let wrongX: number | null = null;
  let retry2 = "";
  if (level === 1) {
    const c = randInt(rng, 2, 12), d = randInt(rng, 1, 20);
    const sub = coin(rng) && c * c > d;
    x = sub ? c * c + d : c * c - d;
    if (x <= 0) { x = c * c + d; }
    const plus = x === c * c - d;
    text = plus ? `Addiert man zu einer Zahl ${d} und zieht aus dem Ergebnis die Wurzel, erhält man ${c}.` : `Subtrahiert man von einer Zahl ${d} und zieht aus dem Ergebnis die Wurzel, erhält man ${c}.`;
    right = `$\\sqrt{x ${plus ? "+" : "-"} ${d}} = ${c}$`;
    wrongs = [{ text: `$\\sqrt{x} ${plus ? "+" : "-"} ${d} = ${c}$`, msg: `Erst ${plus ? "addieren" : "subtrahieren"}, dann die Wurzel ziehen – die Rechnung gehört unter die Wurzel.` }, { text: `$\\sqrt{x} = ${c} ${plus ? "+" : "-"} ${d}$`, msg: "Die Zahl gehört unter die Wurzel." }, { text: `$\\sqrt{${d}x} = ${c}$`, msg: `Es wird ${d} ${plus ? "addiert" : "subtrahiert"}, nicht multipliziert.` }];
    expl = `x ${plus ? "+" : "−"} ${d} = ${c * c}, x = ${x}`;
    wrongX = plus ? c - d : c + d;
    retry2 = `Quadriere beide Seiten: x ${plus ? "+" : "−"} ${d} = ${c * c}. Löse dann nach x auf.`;
  } else if (level === 2) {
    const k = randInt(rng, 2, 5), c = randInt(rng, 2, 9), d = randInt(rng, -9, 9) || 4;
    if ((c * c - d) % k !== 0 || c * c - d <= 0) return genZahlenraetsel(2, rng);
    x = (c * c - d) / k;
    const word = k === 2 ? "Das Doppelte" : k === 3 ? "Das Dreifache" : k === 4 ? "Das Vierfache" : "Das Fünffache";
    text = `Nimmt man ${word.replace("Das", "das")} einer Zahl, ${d > 0 ? `addiert ${d}` : `subtrahiert ${-d}`} und zieht aus dem Ergebnis die Wurzel, erhält man ${c}.`;
    right = `$\\sqrt{${k}x ${d > 0 ? "+" : "-"} ${Math.abs(d)}} = ${c}$`;
    wrongs = [{ text: `$${k}\\sqrt{x} ${d > 0 ? "+" : "-"} ${Math.abs(d)} = ${c}$`, msg: `Der ganze Term ${k}x ${d > 0 ? "+" : "−"} ${Math.abs(d)} steht unter der Wurzel.` }, { text: `$\\sqrt{${k}x} ${d > 0 ? "+" : "-"} ${Math.abs(d)} = ${c}$`, msg: "Auch die Zahl gehört unter die Wurzel." }, { text: `$\\sqrt{x ${d > 0 ? "+" : "-"} ${Math.abs(d)}} = ${k * c}$`, msg: `Das ${word.split(" ")[1]} betrifft die Zahl, nicht das Ergebnis.` }];
    expl = `${k}x ${d > 0 ? "+" : "−"} ${Math.abs(d)} = ${c * c}, x = ${x}`;
    wrongX = isInt((c - d) / k) ? (c - d) / k : null;
    retry2 = `Quadriere beide Seiten: ${k}x ${d > 0 ? "+" : "−"} ${Math.abs(d)} = ${c * c}. Löse dann nach x auf.`;
  } else {
    const k = randInt(rng, 2, 4), d = randInt(rng, 2, 30), e = coin(rng) ? 0 : randInt(rng, 1, 12);
    // √(k x − e) = √(x + d)  ⇒ (k − 1) x = d + e
    if ((d + e) % (k - 1) !== 0 || (d + e) / (k - 1) > 25) return genZahlenraetsel(3, rng);
    x = (d + e) / (k - 1);
    const word = k === 2 ? "dem Doppelten" : k === 3 ? "dem Dreifachen" : "dem Vierfachen";
    const word2 = k === 2 ? "das Doppelte" : k === 3 ? "das Dreifache" : "das Vierfache";
    text = e === 0 ? `Die Wurzel aus ${word} einer Zahl ist genauso groß wie die Wurzel aus der um ${d} vergrößerten Zahl.` : `Vermindert man ${word2} einer Zahl um ${e} und zieht die Wurzel, erhält man dasselbe wie die Wurzel aus der um ${d} vergrößerten Zahl.`;
    right = `$\\sqrt{${k}x${e ? ` - ${e}` : ""}} = \\sqrt{x + ${d}}$`;
    const L = `${k}x${e ? ` - ${e}` : ""}`;
    wrongs = [{ text: `$${k}\\sqrt{x}${e ? ` - ${e}` : ""} = \\sqrt{x + ${d}}$`, msg: `Das ${k === 2 ? "Doppelte" : k === 3 ? "Dreifache" : "Vierfache"} steht unter der Wurzel.` }, { text: `$\\sqrt{${L}} = \\sqrt{x} + ${d}$`, msg: `Die um ${d} vergrößerte Zahl steht unter der Wurzel.` }, { text: `$\\sqrt{${L}} = ${d}\\sqrt{x}$`, msg: `Die Zahl wird um ${d} vergrößert, nicht mit ${d} multipliziert.` }];
    expl = `${k}x${e ? ` − ${e}` : ""} = x + ${d}, ${k - 1 === 1 ? "" : k - 1}x = ${d + e}${k - 1 === 1 ? "" : `, x = ${x}`}; Probe: √${k * x - e} = √${x + d}`;
    retry2 = `Quadriere beide Seiten: ${k}x${e ? ` − ${e}` : ""} = x + ${d}. Bringe dann die x auf eine Seite.`;
  }
  const firstNum = text.match(/\d+/)![0];
  return {
    intro: [tx(text)],
    steps: [
      st("Welche Gleichung passt zum Zahlenrätsel?", [single(rng, right, wrongs)], `In der Aufgabe steht ${firstNum}. Gehört diese Zahl unter die Wurzel oder außerhalb?`, `Passend ist ${right}.`, [wl("Alles, was vor dem Wurzelziehen gerechnet wird, steht unter der Wurzel.")]),
      st("Löse die Gleichung. Wie heißt die Zahl?", [m`${right.replace(/\$/g, "")} \quad\Rightarrow\quad x = ${ng(x, { mistakes: wrongX !== null ? [mk(wrongX, "Quadriere zuerst beide Seiten – erst dann verschwindet die Wurzel.")] : [] })}`], `Bei ${right}: Quadriere zuerst beide Seiten.`, expl + ".", [wl("Beide Seiten quadrieren."), wl(expl + ".")], retry2),
    ],
  };
}

// ===========================================================================

const def = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: ALL, generate });

export const k10PotenzenBlocks: BlockDef[] = [
  def("pot-produkt-potenz", genProduktPotenz),
  def("pot-berechnen", genBerechnen),
  def("pot-vorzeichen", genVorzeichen),
  def("pot-vorrang", genVorrang),
  def("pot-luecke", genLuecke),
  def("pot-verdopplung-sachkontext", genVerdopplung),
  def("wiss-gross", genWissGross),
  def("wiss-klein", genWissKlein),
  def("wiss-normieren", genNormieren),
  def("wiss-ordnen", genOrdnen),
  def("wiss-vorsilben", genVorsilben),
  def("wiss-rechnen", genWissRechnen),
  def("wiss-anzeige", genAnzeige),
  def("wiss-sachaufgaben", genSachaufgaben),
  def("potganz-muster", genMuster),
  def("potganz-negativ-berechnen", genNegBerechnen),
  def("potganz-als-potenz", genAlsPotenz),
  def("potganz-bruchbasis", genBruchbasis),
  def("potganz-vergleichen", genVergleichen),
  def("potganz-fehler", genPotganzFehler),
  def("potganz-gleichung", genPotganzGleichung),
  def("potgesetz-gleiche-basis-mal", genGleicheBasisMal),
  def("potgesetz-gleiche-basis-durch", genGleicheBasisDurch),
  def("potgesetz-potenzieren", genPotenzieren),
  def("potgesetz-gleicher-exponent", genGleicherExponent),
  def("potgesetz-welches-gesetz", genWelchesGesetz),
  def("potgesetz-summen", genSummen),
  def("potgesetz-terme", genTerme),
  def("potgesetz-fehler", genGesetzFehler),
  def("nwurzel-berechnen", genNwurzelBerechnen),
  def("nwurzel-definition", genNwurzelDefinition),
  def("nwurzel-einschachteln", genEinschachteln),
  def("potrat-umschreiben", genUmschreiben),
  def("potrat-berechnen", genPotratBerechnen),
  def("potrat-taschenrechner", genTaschenrechner),
  def("potrat-basis-bestimmen", genBasisBestimmen),
  def("potrat-gesetze", genPotratGesetze),
  def("nwurzel-gesetze", genNwurzelGesetze),
  def("nwurzel-teilweise-ziehen", genTeilweise),
  def("nwurzel-faktor-hinein", genFaktorHinein),
  def("nwurzel-zusammenfassen", genZusammenfassen),
  def("nwurzel-summe-fehler", genSummeFehler),
  def("nwurzel-nenner-rational", genNennerRational),
  def("nwurzel-gleichungen", genNwurzelGleichungen),
  def("wurzelgleichung-kopf", genWgKopf),
  def("wurzelgleichung-definitionsbereich", genWgDefinition),
  def("wurzelgleichung-quadrieren", genWgQuadrieren),
  def("wurzelgleichung-probe", genWgProbe),
  def("wurzelgleichung-zahlenraetsel", genZahlenraetsel),
];
