// Klasse 8 · Kapitel 4 Lineare Funktionen (4.1–4.4, Streifzug Ausgleichsgeraden)
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-8.md. Funktionsgleichungen als Formel (TeX), Koeffizientenfelder
// „f(x) = ☐x + ☐“ (Steigung als Zahl oder als Bruch-Gruppe), Graphen im Koordinatensystem (coord.graphs), Steigungsdreiecke,
// Geraden zeichnen (coord.draw), Regler ohne Zahl (coord.sliders), Grafik-Kärtchen (choice.cards, match.rightCards).
// Zahlen intern exakt als Brüche (Q, util-f7-k3b). Anweisungen sind reiner Text (keine $…$) – Formeln stehen im Inhalt.

import { chainTex, texNum } from "@schule/luecken/src/content/math";
import { roundedText, roundTo } from "@schule/luecken/src/content/formats";
import type { BlockDef, Content, Inline, Level, Mistake, Pt, Rng, SliderGap } from "../types";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import { candle, ramp, springLoad } from "@schule/luecken/src/content/sketchkit";
import {
  add, at, atN, bMistakes, card, coefFields, coin, coord, type Coord, div, dq, drawLine, type Draft, fmt, fmtP, fnOf,
  gridPoints, isDec, isInt, LETTERS, lin, type Lin, lineMath, lineTex, mathOf, mk, mMistakes, mul, NAMES, neg, num, nz, pick, ptTex,
  Q, qGap, qTex, qTexP, qText, randInt, rhsTex, retry, rFracQ, sample, sel, shuffle, step, places, sub, text, val, type Win, WIN6, wl, zeroOf,
} from "./util-k8-k4";

const ALL: Level[] = [1, 2, 3];
const FN = ["f", "g", "h"];
const tbl = (head: Inline[][] | null, rows: Inline[][][], rowHeads = false): Content =>
  (head ? { t: "table", head, rows, ...(rowHeads ? { rowHeads } : {}) } : { t: "table", rows, ...(rowHeads ? { rowHeads } : {}) });
const $ = (tex: string) => `$${tex}$`;

// ===========================================================================
// 4.1 Funktionen

// fktbegriff-eindeutig -----------------------------------------------------------

const EINDEUTIG_OPTS = [
  "Funktion – jedem Element ist genau ein Wert zugeordnet.",
  "Keine Funktion – einem Element sind zwei Werte zugeordnet.",
  "Keine Funktion – zwei Elementen ist derselbe Wert zugeordnet.",
  "Keine Funktion – einem Element ist kein Wert zugeordnet.",
];
type Verdict = 0 | 1 | 3;

function eindeutigChoice(answer: Verdict): Content {
  const msg: Record<number, string> = {
    0: "Schau genau: Gibt es ein Element mit mehr als einem Pfeil oder ganz ohne Pfeil?",
    1: answer === 3 ? "Zähle die Pfeile an jedem Element – eins hat gar keinen." : "Zähle die Pfeile an jedem Element: Hat eines zwei Pfeile?",
    2: "Dass zwei Elemente denselben Wert haben, ist bei einer Funktion erlaubt.",
    3: answer === 1 ? "Jedes Element hat einen Pfeil – aber hat eines vielleicht zwei?" : "Prüfe, ob wirklich ein Element ohne Pfeil ist.",
  };
  const mistakes = [0, 1, 2, 3].filter((o) => o !== answer).map((o) => ({ option: o, message: msg[o], ...(o === 2 ? { why: "Eine Funktion verbietet nur, dass ein Element mehrere Werte bekommt. Mehrere Elemente dürfen auf denselben Wert zeigen.", code: "fkt.gleicher-wert" } : {}) }));
  return { t: "choice", options: EINDEUTIG_OPTS, answer: [answer], mistakes };
}

const arrows = (pairs: [string, string][]) => pairs.map(([a, b]) => `${a} → ${b}`).join("     ");
/**
 * Pfeildiagramm statt der Pfeil-Liste (F095): links alle Elemente (auch die ohne Pfeil), rechts alle Werte, Pfeile als
 * gleiche Linien – nichts hervorgehoben. Zählt wie die frühere Textzeile (keyLike), die Statistik bleibt.
 */
function arrowDiagram(pairs: [string, string][], before: Content | Content[], o: { left?: string[]; right?: string[]; names?: [string, string] } = {}): Content {
  const uniq = (xs: string[]) => [...new Set(xs)];
  const numeric = (xs: string[]) => xs.every((x) => /^[−-]?\d+([,.]\d+)?$/.test(x));
  const sortVals = (xs: string[]) => (numeric(xs) ? [...xs].sort((a, b) => Number(a.replace("−", "-").replace(",", ".")) - Number(b.replace("−", "-").replace(",", "."))) : xs);
  const left = o.left ?? uniq(pairs.map((p) => p[0]));
  const right = o.right ?? sortVals(uniq(pairs.map((p) => p[1])));
  return keyLike({ t: "arrowdiag", left, right, arrows: pairs.map(([a, b]): [number, number] => [left.indexOf(a), right.indexOf(b)]), ...(o.names ? { leftName: o.names[0], rightName: o.names[1] } : { ovals: true }) }, before);
}

function fktEindeutig(level: Level, rng: Rng): Draft {
  const instruction = "Ist die Zuordnung eine Funktion? Wähle die passende Begründung.";
  if (level === 1) {
    const kind = pick(rng, [0, 0, 1, 1, 3] as Verdict[]);
    const useLetters = coin(rng);
    const left = useLetters ? sample(rng, ["a", "b", "c", "d", "e"], 3).sort() : sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9].map(String), 3).sort((p, q) => Number(p) - Number(q));
    const right = useLetters ? sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9].map(String), 3).sort((p, q) => Number(p) - Number(q)) : sample(rng, ["p", "q", "r", "s", "t"], 3).sort();
    const pairs: [string, string][] = left.map((l) => [l, pick(rng, right)]);
    if (kind === 1) { const i = randInt(rng, 0, 2); const other = right.find((r) => r !== pairs[i][1])!; pairs.splice(i + 1, 0, [left[i], other]); }
    if (kind === 3) pairs.splice(randInt(rng, 0, 2), 1);
    const oldLines = [text(`Menge links: { ${left.join("; ")} }     Menge rechts: { ${right.join("; ")} }`), text("Pfeile: ", arrows(pairs))];
    const content = [arrowDiagram(pairs, oldLines, { left, right }), eindeutigChoice(kind)];
    const reason = kind === 0 ? "Jedes Element links hat genau einen Pfeil." : kind === 1 ? `Von ${pairs.find((p, i) => pairs.findIndex((q) => q[0] === p[0]) !== i)![0]} gehen zwei Pfeile aus.` : `Von ${left.find((l) => !pairs.some((p) => p[0] === l))} geht kein Pfeil aus.`;
    const cnt = (l: string) => pairs.filter((p) => p[0] === l).length;
    const good = left.find((l) => cnt(l) === 1);
    const hintRetry = good
      ? `Von ${good} geht genau 1 Pfeil aus. Prüfe die anderen: Hat eines zwei Pfeile oder gar keinen?`
      : `Von ${pairs[0][0]} gehen mehrere Pfeile aus. Prüfe die anderen genauso.`;
    return {
      steps: [{ ...step(instruction, content, `Zähle die Pfeile bei ${left[0]}, ${left[1]} und ${left[2]}: Geht von jedem genau einer aus?`, reason, [
        wl("Pfeile zählen", "Ich gehe jedes Element links durch und zähle, wie viele Pfeile von ihm ausgehen."),
        wl("Entscheiden", `${reason} ${kind === 0 ? "Also ist die Zuordnung eine Funktion." : "Also ist die Zuordnung keine Funktion."}`),
      ]), hintRetry }],
    };
  }
  if (level === 2) {
    const names = sample(rng, NAMES, 4);
    const months = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
    const days = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag"];
    const sports = ["Fußball", "Handball", "Schwimmen", "Judo", "Tennis", "Turnen", "Leichtathletik"];
    const pets = ["Hund", "Katze", "Kaninchen", "Wellensittich", "Meerschweinchen"];
    const kind = randInt(rng, 0, 5);
    let title = "", pairs: [string, string][] = [], ans: Verdict = 0, why = "";
    if (kind === 0) {
      // Kind → Geburtsmonat (Funktion, ein Monat doppelt)
      const ms = sample(rng, months, 3); ms.push(pick(rng, ms));
      title = "Jedem Kind wird sein Geburtsmonat zugeordnet.";
      pairs = names.map((n, i) => [n, ms[i]]); ans = 0; why = "Jedes Kind hat genau einen Geburtsmonat – dass zwei Kinder im selben Monat Geburtstag haben, ist erlaubt.";
    } else if (kind === 1) {
      const ms = sample(rng, months, 3);
      title = "Jedem Geburtsmonat werden die Kinder zugeordnet, die in diesem Monat Geburtstag haben.";
      pairs = [[ms[0], names[0]], [ms[1], names[1]], [ms[1], names[2]], [ms[2], names[3]]]; ans = 1; why = `Im ${ms[1]} haben zwei Kinder Geburtstag – dem Monat sind zwei Kinder zugeordnet.`;
    } else if (kind === 2) {
      const sp = sample(rng, sports, 4);
      title = "Jedem Kind werden die Sportarten zugeordnet, die es im Verein macht.";
      pairs = [[names[0], sp[0]], [names[1], sp[1]], [names[1], sp[2]], [names[2], sp[3]], [names[3], sp[0]]]; ans = 1; why = `${names[1]} macht zwei Sportarten – einem Kind sind zwei Werte zugeordnet.`;
    } else if (kind === 3) {
      const pt = sample(rng, pets, 3);
      title = "Jedem Kind der Gruppe wird sein Haustier zugeordnet.";
      pairs = [[names[0], pt[0]], [names[1], pt[1]], [names[3], pt[2]]]; ans = 3; why = `${names[2]} hat kein Haustier – diesem Kind ist nichts zugeordnet.`;
      title += ` Zur Gruppe gehören ${names[0]}, ${names[1]}, ${names[2]} und ${names[3]}.`;
    } else if (kind === 4) {
      const hs = days.map(() => randInt(rng, 5, 7));
      title = "Jedem Schultag wird die Anzahl der Unterrichtsstunden zugeordnet.";
      pairs = days.map((d, i) => [d, String(hs[i])]); ans = 0; why = "Jeder Tag hat genau eine Stundenzahl – gleiche Stundenzahlen an mehreren Tagen sind erlaubt.";
    } else {
      const hs = retry(() => { const h = days.map(() => randInt(rng, 5, 7)); return new Set(h).size < 5 ? h : null; });
      title = "Jeder Stundenzahl werden die Schultage zugeordnet, die so viele Stunden haben.";
      pairs = [...new Set(hs)].sort().flatMap((h) => days.filter((_, i) => hs[i] === h).map((d) => [String(h), d] as [string, string])); ans = 1;
      const dup = [...new Set(hs)].find((h) => hs.filter((x) => x === h).length > 1)!;
      why = `Mehrere Tage haben ${dup} Stunden – der Zahl ${dup} sind mehrere Tage zugeordnet.`;
    }
    const domain = kind === 3 ? names : [...new Set(pairs.map((p) => p[0]))];
    const cnt = (l: string) => pairs.filter((p) => p[0] === l).length;
    const good = domain.find((l) => cnt(l) === 1) ?? pairs[0][0];
    const hintRetry = `Von ${good} geht genau 1 Pfeil aus. Prüfe die anderen Elemente: Hat eines zwei Pfeile oder keinen?`;
    return {
      context: "alltag: " + ["geburtsmonat", "monat-kinder", "sport", "haustier", "stundenzahl", "stunden-tage"][kind],
      steps: [{ ...step(instruction, [text(title), arrowDiagram(pairs, text("Pfeile: ", arrows(pairs)), {
        ...(kind === 3 ? { left: names } : {}),
        ...(kind === 4 ? { left: days } : {}),
        names: ([["Kind", "Monat"], ["Monat", "Kind"], ["Kind", "Sportart"], ["Kind", "Haustier"], ["Tag", "Stunden"], ["Stunden", "Tag"]] as [string, string][])[kind],
      }), eindeutigChoice(ans)], `Zähle bei ${pairs[0][0]} und ${pairs[pairs.length - 1][0]} die Pfeile. Hat jedes Element links genau einen?`, why, [
        wl("Zuordnung lesen", `Links stehen die Elemente, denen etwas zugeordnet wird: ${[...new Set(pairs.map((p) => p[0]))].join(", ")}${kind === 3 ? `, ${names[2]}` : ""}.`),
        wl("Entscheiden", why + (ans === 0 ? " Also ist es eine Funktion." : " Also ist es keine Funktion.")),
      ]), hintRetry }],
    };
  }
  // Stufe 3: Zahlen-Zuordnungen, Richtung vertauscht
  const kind = randInt(rng, 0, 6);
  let rule = "", pairs: [string, string][] = [], ans: Verdict = 0, why = "";
  let dom: string[] | undefined;
  const f = (v: number) => fmt(v);
  if (kind === 0) {
    const a = randInt(rng, 1, 3); const d = shuffle(rng, [-a, a, randInt(rng, 4, 5) * (coin(rng) ? 1 : -1), 0]).sort((p, q) => p - q);
    rule = `Jeder Zahl x aus { ${d.map(f).join("; ")} } wird ihr Quadrat x² zugeordnet.`;
    pairs = d.map((x) => [f(x), f(x * x)]); ans = 0; why = `${f(-a)} und ${f(a)} haben dasselbe Quadrat – das ist erlaubt. Jede Zahl hat genau ein Quadrat.`;
  } else if (kind === 1) {
    const d = sample(rng, [1, 4, 9, 16, 25], 3).sort((p, q) => p - q);
    rule = `Jeder Zahl x aus { ${d.join("; ")} } werden die Zahlen zugeordnet, deren Quadrat x ist.`;
    pairs = d.flatMap((x) => [[f(x), f(-Math.sqrt(x))], [f(x), f(Math.sqrt(x))]] as [string, string][]); ans = 1; why = `Zum Beispiel ist ${d[0]} das Quadrat von ${Math.sqrt(d[0])} und von ${f(-Math.sqrt(d[0]))} – einer Zahl sind zwei Werte zugeordnet.`;
  } else if (kind === 2) {
    const d = sample(rng, [4, 6, 8, 9, 10, 12, 15], 2).sort((p, q) => p - q);
    rule = `Jeder Zahl x aus { ${d.join("; ")} } werden ihre Teiler zugeordnet.`;
    pairs = d.flatMap((x) => Array.from({ length: x }, (_, i) => i + 1).filter((t) => x % t === 0).map((t) => [String(x), String(t)] as [string, string])); ans = 1; why = `${d[0]} hat mehrere Teiler – einer Zahl sind mehrere Werte zugeordnet.`;
  } else if (kind === 3) {
    const d = sample(rng, [4, 6, 8, 9, 10, 12, 15, 16], 4).sort((p, q) => p - q);
    const tau = (x: number) => Array.from({ length: x }, (_, i) => i + 1).filter((t) => x % t === 0).length;
    rule = `Jeder Zahl x aus { ${d.join("; ")} } wird die Anzahl ihrer Teiler zugeordnet.`;
    pairs = d.map((x) => [String(x), String(tau(x))]); ans = 0; why = "Jede Zahl hat genau eine Anzahl von Teilern – gleiche Anzahlen bei verschiedenen Zahlen sind erlaubt.";
  } else if (kind === 4) {
    const a = randInt(rng, 1, 4); const d = [-a - 1, -a, a, a + 2].map((x) => x);
    rule = `Jeder Zahl x aus { ${d.map(f).join("; ")} } wird ihr Betrag |x| zugeordnet.`;
    pairs = d.map((x) => [f(x), f(Math.abs(x))]); ans = 0; why = "Jede Zahl hat genau einen Betrag. Dass verschiedene Zahlen denselben Betrag haben, ist erlaubt.";
  } else if (kind === 5) {
    const d = [-2, -1, 0, 1, 2].filter(() => true);
    const pick3 = shuffle(rng, [-2, -1, 1, 2]).slice(0, 3).concat([0]).sort((p, q) => p - q);
    void d;
    rule = `Jeder Zahl x aus { ${pick3.map(f).join("; ")} } wird ihr Kehrwert 1 : x zugeordnet.`;
    dom = pick3.map(f);
    pairs = pick3.filter((x) => x !== 0).map((x) => [f(x), f(1 / x)]); ans = 3; why = "Die 0 hat keinen Kehrwert (durch 0 kann man nicht teilen) – ihr ist kein Wert zugeordnet.";
  } else {
    const d = retry(() => { const s = sample(rng, [12, 21, 13, 31, 22, 40, 15, 51, 24, 42, 33], 4).sort((p, q) => p - q); const qs = s.map((x) => Math.floor(x / 10) + (x % 10)); return new Set(qs).size < 4 ? s : null; });
    rule = `Jeder Zahl x aus { ${d.join("; ")} } wird ihre Quersumme zugeordnet.`;
    pairs = d.map((x) => [String(x), String(Math.floor(x / 10) + (x % 10))]); ans = 0; why = "Jede Zahl hat genau eine Quersumme – gleiche Quersummen sind erlaubt.";
  }
  const domain = dom ?? [...new Set(pairs.map((p) => p[0]))];
  const cnt = (l: string) => pairs.filter((p) => p[0] === l).length;
  const good = domain.find((l) => cnt(l) === 1);
  const hintRetry = good
    ? `Von ${good} geht genau 1 Pfeil aus. Prüfe die anderen Zahlen auf zwei Pfeile oder gar keinen.`
    : `Bei ${pairs[0][0]} enden mehrere Pfeile. Prüfe die anderen Zahlen genauso.`;
  return {
    steps: [{ ...step(instruction, [text(rule), arrowDiagram(pairs, text("Pfeile: ", arrows(pairs)), dom ? { left: dom } : {}), eindeutigChoice(ans)], `Geh die linke Spalte durch, beginnend bei ${pairs[0][0]}: Wie viele Pfeile hat jede Zahl?`, why, [
      wl("Pfeile je Element", "Ich prüfe für jede Zahl links, wie viele Pfeile von ihr ausgehen."),
      wl("Entscheiden", why + (ans === 0 ? " Also ist es eine Funktion." : " Also ist es keine Funktion.")),
    ]), hintRetry }],
  };
}

// fktbegriff-tabelle-pruefen -----------------------------------------------------

type Cell = { v: Q; show: Inline[] };
const cellOf = (q: Q, style: "dec" | "frac" = "dec"): Cell => {
  if (style === "frac" && !isInt(q)) return { v: q, show: q.n < 0 ? ["−", { frac: { num: -q.n, den: q.d } }] : [{ frac: { num: q.n, den: q.d } }] };
  return { v: q, show: [fmt(val(q))] };
};

function fktTabelle(level: Level, rng: Rng): Draft {
  const n = 6;
  const conflict = coin(rng, 0.6);
  let xs: Cell[] = [], ys: Cell[] = [];
  let bad: number[] = [];
  let samePoint = false;
  if (level === 1 || level === 2) {
    const base = retry(() => { const s = sample(rng, [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6], n - 1).sort((p, q) => p - q); return s; });
    const yv = base.map(() => nz(rng, -9, 12));
    if (level === 2 && !conflict) { const i = randInt(rng, 0, n - 3); const j = randInt(rng, i + 1, n - 2); yv[j] = yv[i]; }
    // sechste Spalte: bei Widerspruch gleiches x wie eine vorhandene, sonst neues x
    let xsNum = [...base];
    if (conflict) {
      const i = randInt(rng, 0, n - 2);
      const other = retry(() => { const y = nz(rng, -9, 12); return y !== yv[i] ? y : null; });
      xsNum.splice(i + 1, 0, base[i]); yv.splice(i + 1, 0, other); bad = [i, i + 1];
      if (level === 2) { const k = retry(() => { const k2 = randInt(rng, 0, n - 1); return !bad.includes(k2) ? k2 : null; }); const l = retry(() => { const l2 = randInt(rng, 0, n - 1); return !bad.includes(l2) && l2 !== k ? l2 : null; }); yv[l] = yv[k]; }
    } else {
      if (level === 2 && coin(rng, 0.4)) { const i = randInt(rng, 0, n - 2); xsNum.push(base[i]); yv.push(yv[i]); samePoint = true; }
      else { const extra = retry(() => { const x = randInt(rng, -3, 7); return !base.includes(x) ? x : null; }); xsNum.push(extra); yv.push(nz(rng, -9, 12)); }
      const order = xsNum.map((x, i) => [x, yv[i]]).sort((p, q) => p[0] - q[0]);
      xsNum = order.map((o) => o[0]); for (let i = 0; i < n; i++) yv[i] = order[i][1];
      if (level === 2 && !samePoint && new Set(yv).size === n) yv[randInt(rng, 1, n - 1)] = yv[0];
    }
    xs = xsNum.map((x) => cellOf(Q(x))); ys = yv.map((y) => cellOf(Q(y)));
  } else {
    // Stufe 3: unsortiert, Brüche und Dezimalzahlen – gleiche Zahl in verschiedener Schreibweise
    const pool = [Q(1, 2), Q(-1, 2), Q(1, 4), Q(-3, 4), Q(3, 2), Q(-5, 2), Q(2, 5), Q(1, 5)];
    const vals = retry(() => { const s = sample(rng, [...pool, Q(2), Q(-1), Q(3), Q(0)], n - 1); return s; });
    const styles: ("dec" | "frac")[] = vals.map(() => (coin(rng) ? "dec" : "frac"));
    const xc = vals.map((v, i) => cellOf(v, styles[i]));
    const yc = vals.map(() => cellOf(dq(randInt(rng, -30, 30) / 10), "dec"));
    if (conflict) {
      const i = retry(() => { const k = randInt(rng, 0, n - 2); return !isInt(vals[k]) ? k : null; });
      const twin = cellOf(vals[i], styles[i] === "dec" ? "frac" : "dec");
      const y = retry(() => { const v = dq(randInt(rng, -30, 30) / 10); return v.n !== yc[i].v.n || v.d !== yc[i].v.d ? v : null; });
      xc.push(twin); yc.push(cellOf(y));
    } else {
      const extra = retry(() => { const v = pick(rng, [Q(5, 4), Q(-1, 4), Q(7, 10), Q(-3, 5), Q(4)]); return vals.every((w) => w.n !== v.n || w.d !== v.d) ? v : null; });
      xc.push(cellOf(extra, coin(rng) ? "dec" : "frac")); yc.push(cellOf(dq(randInt(rng, -30, 30) / 10)));
      const j = randInt(rng, 1, n - 1); yc[j] = yc[0];
    }
    const order = shuffle(rng, xc.map((_, i) => i));
    xs = order.map((i) => xc[i]); ys = order.map((i) => yc[i]);
    if (conflict) bad = [order.indexOf(n - 1), order.indexOf(xc.findIndex((c, k) => k < n - 1 && c.v.n === xc[n - 1].v.n && c.v.d === xc[n - 1].v.d))].sort((p, q) => p - q);
  }
  const letters = LETTERS.slice(0, n);
  const options = [...letters, "keine Spalten"];
  const answer = conflict ? bad : [n];
  const sameY = !conflict || level === 2 ? ys.map((c, i) => ys.findIndex((d) => d.v.n === c.v.n && d.v.d === c.v.d) !== i ? i : -1).filter((i) => i >= 0) : [];
  const mistakes: { option: number; message: string; why?: string; code?: string }[] = [];
  if (conflict) mistakes.push({ option: n, message: "Es gibt einen x-Wert, zu dem zwei verschiedene y-Werte gehören.", why: "Wenn derselbe x-Wert zweimal mit verschiedenen y-Werten vorkommt, kann die Tabelle zu keiner Funktion gehören.", code: "fkt.tabelle-uebersehen" });
  for (const i of sameY) if (!answer.includes(i)) mistakes.push({ option: i, message: "Gleiche y-Werte bei verschiedenen x sind bei einer Funktion erlaubt.", why: "Verboten ist nur: ein x-Wert mit zwei verschiedenen y-Werten.", code: "fkt.gleicher-wert" });
  if (samePoint) xs.forEach((c, i) => { if (xs.some((d, k) => k !== i && d.v.n === c.v.n && d.v.d === c.v.d)) mistakes.push({ option: i, message: "Derselbe Punkt steht zweimal in der Tabelle – das ist kein Widerspruch.", why: "Ein Widerspruch entsteht nur, wenn zu einem x-Wert zwei verschiedene y-Werte gehören.", code: "fkt.gleicher-punkt" }); });
  for (const i of bad) if (level === 3) mistakes.push({ option: i, message: "Vergleiche die x-Werte als Zahlen – manche sind nur anders geschrieben." });
  const unique = mistakes.filter((m, i) => mistakes.findIndex((o) => o.option === m.option) === i);
  const hasFrac = xs.some((c) => c.show.some((p) => typeof p === "object" && "frac" in p));
  const why = conflict ? `In den Spalten ${bad.map((i) => letters[i]).join(" und ")} steht derselbe x-Wert mit verschiedenen y-Werten.` : `Kein x-Wert kommt mit zwei verschiedenen y-Werten vor${samePoint ? " (ein Punkt steht nur zweimal da)" : ""} – die Tabelle kann zu einer Funktion gehören.`;
  const solo = xs.find((c) => xs.filter((d) => d.v.n === c.v.n && d.v.d === c.v.d).length === 1) ?? xs[0];
  const hintRetry = `Der x-Wert ${qText(solo.v)} kommt nur einmal vor. Prüfe die übrigen: Steht einer zweimal da, mit verschiedenen y-Werten?`;
  return {
    steps: [{ ...step(
      "Markiere die Spalten, die sich widersprechen. Wenn keine sich widersprechen, wähle „keine Spalten“.",
      [tbl([[""], ...letters.map((l) => [l] as Inline[])], [[["x"], ...xs.map((c) => c.show)], [["y"], ...ys.map((c) => c.show)]], true),
        { t: "choice", options, answer, multiple: true, ...(unique.length ? { mistakes: unique } : {}) }],
      level === 3
        ? hasFrac
          ? "Vergleiche die x-Werte als Zahlen: Manche sind nur anders geschrieben. Kommt einer zweimal vor?"
          : "Vergleiche die x-Werte: Kommt einer zweimal vor? Achte nur auf x, nicht auf gleiche y-Werte."
        : `Beginne bei Spalte ${letters[0]}: Steht der x-Wert ${qText(xs[0].v)} noch einmal in der Tabelle?`,
      why,
      [
        wl("x-Werte vergleichen", level === 3 ? (hasFrac ? "Ich schreibe alle x-Werte als Dezimalzahl, z. B. 1/2 = 0,5 und 3/4 = 0,75, und suche gleiche." : "Ich vergleiche die x-Werte als Zahlen – manche sind nur anders geschrieben.") : "Ich suche x-Werte, die mehrmals vorkommen."),
        wl("Entscheiden", why + (conflict ? " Diese Tabelle gehört zu keiner Funktion." : "")),
      ],
    ), hintRetry }],
  };
}

// fktbegriff-graph-pruefen -------------------------------------------------------

type GCard = { c: Coord; fn: boolean; kind: string };
const W4: Win = { xMin: -4, xMax: 4, yMin: -4, yMax: 4 };
const W6 = (): Win => ({ ...WIN6 });

function graphCard(rng: Rng, kind: string): GCard {
  const c = (extra: Partial<Coord>): Coord => ({ t: "coord", ...W4, ...extra });
  switch (kind) {
    case "line": { const f = lin(pick(rng, [-2, -1, -0.5, 0.5, 1, 2, 1.5, -1.5]), randInt(rng, -2, 2)); return { c: c({ graphs: [{ fn: fnOf(f) }] }), fn: true, kind }; }
    case "hline": return { c: c({ hlines: [{ y: nz(rng, -3, 3), solid: true }] }), fn: true, kind };
    case "vline": return { c: c({ vlines: [{ x: nz(rng, -3, 3), solid: true }] }), fn: false, kind };
    case "parabola": { const a = pick(rng, [1, -1, 0.5, -0.5]); const d = randInt(rng, -1, 1), e = a > 0 ? randInt(rng, -3, 0) : randInt(rng, 0, 3); return { c: c({ graphs: [{ fn: `${a}*(x-(${d}))^2+(${e})` }] }), fn: true, kind }; }
    case "abs": { const d = randInt(rng, -2, 2), e = randInt(rng, -3, 1); return { c: c({ graphs: [{ fn: `abs(x-(${d}))+(${e})` }] }), fn: true, kind }; }
    case "cubic": { const s = pick(rng, [1, -1]); return { c: c({ graphs: [{ fn: `${s}*(0.25*x^3-1.5*x)+(${randInt(rng, -1, 1)})` }] }), fn: true, kind }; }
    case "circle": return { c: c({ circles: [{ center: [randInt(rng, -1, 1), randInt(rng, -1, 1)], r: pick(rng, [2, 2.5, 3]) }] }), fn: false, kind };
    case "sideways": { const d = randInt(rng, -3, 0), e = randInt(rng, -1, 1), s = pick(rng, [1, 1.5]); return { c: c({ graphs: [{ fn: `${s}*sqrt(x-(${d}))+(${e})` }, { fn: `-${s}*sqrt(x-(${d}))+(${e})` }] }), fn: false, kind }; }
    case "step": {
      const y1 = randInt(rng, -3, 0), y2 = y1 + randInt(rng, 2, 4), x0 = randInt(rng, -1, 1);
      const [low, high] = coin(rng) ? [y1, y2] : [y2, y1];
      return { c: c({ graphs: [{ fn: String(low), domain: [-4, x0] }, { fn: String(high), domain: [x0, 4] }], dots: [[x0, low]], circles: [{ center: [x0, high], r: 0.18 }] }), fn: true, kind };
    }
    case "zigzag": { const ys = [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)]; return { c: c({ lines: [{ points: [-4, -2, 0, 2, 4].map((x, i) => [x, ys[i]] as Pt) }] }), fn: true, kind }; }
    default: { // "vpiece": Linienzug mit senkrechtem Stück
      const x0 = randInt(rng, -1, 1), a = randInt(rng, -3, -1), b = randInt(rng, 1, 3);
      const pts: Pt[] = coin(rng) ? [[-4, a - 1], [x0, a], [x0, b], [4, b + 1]] : [[-4, b], [x0, b], [x0, a], [4, a]];
      return { c: c({ lines: [{ points: pts }] }), fn: false, kind: "vpiece" };
    }
  }
}

function fktGraph(level: Level, rng: Rng): Draft {
  const pools: Record<number, { yes: string[]; no: string[] }> = {
    1: { yes: ["line", "line", "hline"], no: ["vline"] },
    2: { yes: ["parabola", "abs", "cubic", "line"], no: ["circle", "sideways"] },
    3: { yes: ["step", "zigzag", "parabola", "abs"], no: ["vpiece", "sideways", "circle"] },
  };
  const P = pools[level];
  const noCount = randInt(rng, 1, 2);
  const kinds = shuffle(rng, [...Array.from({ length: noCount }, () => pick(rng, P.no)), ...sample(rng, P.yes, 4 - noCount)]);
  if (level === 3 && !kinds.includes("step") && !kinds.includes("vpiece")) kinds[kinds.findIndex((k) => P.yes.includes(k))] = "step";
  const cards = kinds.map((k) => graphCard(rng, k));
  const options = LETTERS.slice(0, 4);
  const answer = cards.map((c, i) => (c.fn ? i : -1)).filter((i) => i >= 0);
  const nonMsg: Record<string, string> = {
    vline: "Auf einer senkrechten Linie haben alle Punkte dasselbe x – zu diesem x gehören unendlich viele y-Werte.",
    circle: "Eine senkrechte Linie trifft den Kreis an zwei Stellen – zu einem x gehören zwei y-Werte.",
    sideways: "Eine senkrechte Linie trifft diese Kurve oben und unten – zu einem x gehören zwei y-Werte.",
    vpiece: "Am senkrechten Stück gehören zu einem x viele y-Werte.",
  };
  const reason = (kind: string): string => nonMsg[kind] ? nonMsg[kind].replace(/^[A-Z]/, (ch) => ch.toLowerCase()) : "jede senkrechte Linie trifft die Kurve höchstens einmal";
  const mistakes = cards.map((c, i) => (c.fn
    ? { option: i, message: c.kind === "hline" ? "Auch eine waagerechte Linie gehört zu einer Funktion: Jedes x hat genau einen y-Wert." : c.kind === "step" ? "Prüfe mit einer senkrechten Linie: Ein leerer Kreis gehört nicht zum Graphen, und jede senkrechte Linie trifft die Kurve höchstens einmal." : "Diese Kurve ist ein Funktionsgraph: Jede senkrechte Linie trifft sie höchstens einmal." }
    : { option: i, message: nonMsg[c.kind] ?? "Prüfe mit einer senkrechten Linie.", why: "Bei einem Funktionsgraphen trifft jede senkrechte Linie den Graphen höchstens einmal.", code: "fkt.senkrecht-test" }));
  const lines = cards.map((c, i) => `${options[i]}: ${c.fn ? "Funktionsgraph" : "kein Funktionsgraph"} – ${reason(c.kind)}`).join(" · ");
  const hintRetry = level === 3
    ? "Schau auf Sprungstellen und senkrechte Stücke: Ein leerer Kreis gehört nicht zum Graphen, und über einem senkrechten Stück liegen zu einem x viele y-Werte."
    : level === 1
      ? "Auf einer senkrechten Linie haben alle Punkte dasselbe x, zu diesem x dürfte also nur ein y-Wert gehören. Passt das zu einer Funktion?"
      : "Suche Kurven, bei denen über demselben x zwei Punkte liegen, also einer oben und einer unten. Zu einer Funktion gehört zu jedem x nur ein y-Wert.";
  return {
    steps: [{ ...step(
      "Welche Kurven sind Graphen von Funktionen? Wähle alle passenden.",
      [{ t: "choice", options, answer, multiple: true, cards: cards.map((c) => c.c), mistakes }],
      level === 3 ? "Schieb eine senkrechte Linie über jede Kurve: Wo trifft sie mehr als einmal? Dann ist die Kurve kein Funktionsgraph." : "Prüfe die 4 Kärtchen mit einer senkrechten Linie: Bei welcher trifft sie die Kurve zweimal?",
      lines,
      [
        wl("Senkrechte-Linien-Test", "Ich schiebe gedanklich eine senkrechte Linie von links nach rechts über jede Kurve."),
        wl("Entscheiden", lines),
      ],
    ), hintRetry }],
  };
}

// fktbegriff-funktionswert -------------------------------------------------------

function fktWert(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level <= 2) {
    const a = level === 1 ? randInt(rng, 2, 6) : (coin(rng, 0.25) ? 1 : -1) * randInt(rng, 1, 5);
    const b = level === 1 ? nz(rng, -5, 9) : nz(rng, -8, 8);
    const f = lin(a, b);
    const xs = retry(() => { const s = level === 1 ? sample(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 10], 3) : sample(rng, [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4], 3); return level === 1 || s.filter((x) => x < 0).length >= 2 ? s.sort((p, q) => p - q) : null; });
    const rows = xs.map((x) => {
      const y = atN(f, x);
      const ms: Mistake[] = [mk(a * x, `Du hast nur ${fmt(a)} · ${fmtP(x)} gerechnet – addiere noch ${fmtP(b)}.`, "Der Funktionswert ist m · x + b – das b gehört dazu.", "fwert.b-vergessen")];
      if (level === 1 && x > 0) ms.push(mk(Number(`${a}${x}`) + b, `${a}x bedeutet ${a} · x – nicht die Ziffern nebeneinander.`, undefined, "fwert.ziffern"));
      if (x < 0) ms.push(mk(a * -x + b, "Achte auf das Vorzeichen: Minus mal Minus ergibt Plus.", `Setze ${fmt(x)} mit Klammer ein: ${fmt(a)} · ${fmtP(x)}.`, "fwert.vorzeichen"));
      if (level === 2 && a < 0) ms.push(mk(-a * x + b, "Das Minus vor der Steigung gehört dazu.", undefined, "fwert.minus-m"));
      return mathOf([`${name}(${fmt(x).replace("−", "-")}) = `, num(y, { mistakes: ms })]);
    });
    const mPart = Math.abs(a) === 1 ? `${a < 0 ? "−" : ""}${fmtP(xs[0])}` : `${fmt(a)} · ${fmtP(xs[0])}`;
    const bPart = b === 0 ? "" : ` ${b < 0 ? "−" : "+"} ${fmt(Math.abs(b))}`;
    const hintRetry = `Setze x = ${fmt(xs[0])} ein: ${name}(${fmt(xs[0])}) = ${mPart}${bPart}. Rechne das aus.`;
    const retrySafe = ![a, xs[0], a * xs[0], Math.abs(b)].some((v) => xs.some((x) => Math.abs(atN(f, x) - v) < 1e-9));
    return {
      steps: [{ ...step("Berechne die Funktionswerte.", [lineMath(f, `${name}(x)`), ...rows],
        `Nimm die erste Zeile, x = ${fmt(xs[0])}. Rechne zuerst ${fmt(a)} · ${fmtP(xs[0])}, dann kommt die Zahl hinter dem x mit ihrem Vorzeichen dazu.`,
        xs.map((x) => `${name}(${fmt(x)}) = ${fmt(a)} · ${fmtP(x)} ${b < 0 ? "−" : "+"} ${fmt(Math.abs(b))} = ${fmt(atN(f, x))}`).join("; "),
        [
          wl("Einsetzen", `Ich ersetze x durch die Zahl, negative Zahlen in Klammern.`, chainTex(xs.map((x) => ({ l: `${name}(${qTex(Q(x))})`, r: `${fmt(a).replace("−", "-")} \\cdot ${qTexP(Q(x))} ${b < 0 ? "-" : "+"} ${Math.abs(b)}` }))).tex),
          wl("Ausrechnen", "Punkt vor Strich.", chainTex(xs.map((x) => ({ l: `${name}(${qTex(Q(x))})`, r: qTex(at(f, x)) }))).tex),
        ]), ...(retrySafe ? { hintRetry } : {}) }],
    };
  }
  // Stufe 3: Bruchsteigung mit Dezimal-b oder Quadrat
  if (coin(rng)) {
    const m = rFracQ(rng, [2, 4, 5], 2);
    const b = dq(nz(rng, -9, 9) / 10);
    const f: Lin = { m, b };
    const xs = sample(rng, [-3, -2, -1, 1, 2, 3], 3).map((k) => k * m.d).sort((p, q) => p - q);
    const rows = xs.map((x) => mathOf([`${name}(${qTex(Q(x))}) = `, num(atN(f, x), { mistakes: [mk(val(add(mul(neg(m), Q(x)), b)), "Achte auf die Vorzeichen beim Multiplizieren.", undefined, "fwert.vorzeichen"), mk(val(mul(m, Q(x))), "Das b fehlt noch.", undefined, "fwert.b-vergessen")] })]));
    const bPart = Math.abs(val(b)) === 0 ? "" : ` ${b.n < 0 ? "−" : "+"} ${fmt(Math.abs(val(b)))}`;
    const hintRetry = `Setze x = ${fmt(xs[0])} ein: ${name}(${fmt(xs[0])}) = ${qText(m)} · ${fmtP(xs[0])}${bPart}. Rechne das aus.`;
    const retrySafe = ![m.n, xs[0], val(mul(m, Q(xs[0]))), Math.abs(val(b))].some((v) => xs.some((x) => Math.abs(atN(f, x) - v) < 1e-9));
    return {
      steps: [{ ...step("Berechne die Funktionswerte.", [{ t: "math", tex: lineMixed(f, `${name}(x)`) }, ...rows],
        `Setze zuerst x = ${fmt(xs[0])} in ${$(`y = ${qTex(m, "frac")} \\cdot x`)} ein. Wie rechnest du $${qTex(m, "frac")}$ · ${fmt(xs[0])}?`,
        xs.map((x) => `${name}(${fmt(x)}) = ${fmt(val(mul(m, Q(x))))} ${b.n < 0 ? "−" : "+"} ${fmt(Math.abs(val(b)))} = ${fmt(atN(f, x))}`).join("; "),
        [
          wl("Bruch mal Zahl", `Ich teile x durch ${m.d} und multipliziere mit ${fmt(m.n)}.`, chainTex(xs.map((x) => ({ l: `${qTex(m, "frac")} \\cdot ${qTexP(Q(x))}`, r: qTex(mul(m, Q(x))) }))).tex),
          wl("b addieren", `Dann rechne ich ${fmt(val(b))} dazu.`, chainTex(xs.map((x) => ({ l: `${name}(${qTex(Q(x))})`, r: qTex(at(f, x)) }))).tex),
        ]), ...(retrySafe ? { hintRetry } : {}) }],
    };
  }
  const c = randInt(rng, 1, 9);
  const xs = sample(rng, [-3, -2, -1.5, -0.5, 0.5, 1.5, 2, 3], 3).sort((p, q) => p - q);
  const rows = xs.map((x) => {
    const square = x < 0
      ? mk(-(x * x) - c, "Eine negative Zahl zum Quadrat ist positiv: (−a)² = a².", "Setze negative Zahlen mit Klammer ein, dann wird das Minus mitquadriert.", "fwert.quadrat-minus")
      : mk(-(x * x) - c, `Das Quadrat einer positiven Zahl ist positiv: ${fmt(x)}² = ${fmt(x * x)}.`, "Eine positive Zahl mal sich selbst ist positiv.", "fwert.quadrat-minus");
    return mathOf([`${name}(${qTex(dq(x))}) = `, num(x * x - c, { mistakes: [square, mk(2 * x - c, "x² heißt x · x, nicht 2 · x.", undefined, "fwert.quadrat-doppelt")] })]);
  });
  const noVal = fmt(-c - 1);
  const noOpts = shuffle(rng, [noVal, fmt(-c), fmt(0)]);
  const noPart = text("Welcher Wert kann bei ", $(`${name}(x) = x^2 - ${c}`), " nicht herauskommen? ", sel(noOpts, noOpts.indexOf(noVal), noOpts.map((o, i) => (o === noVal ? null : { option: i, message: o === fmt(-c) ? `${fmt(-c)} ist der kleinste Wert – bei x = 0 kommt er heraus.` : "x² wird groß genug – dieser Wert kommt vor." })).filter((z): z is { option: number; message: string } => !!z)), ".");
  const ex = xs.find((x) => Number.isInteger(x)) ?? xs[0];
  const hintRetry = `Setze x = ${fmt(ex)} ein: ${name}(${fmt(ex)}) = ${fmtP(ex)}² − ${c}. Rechne das aus.`;
  const retrySafe = ![ex, ex * ex, c].some((v) => xs.some((x) => Math.abs(x * x - c - v) < 1e-9) || Math.abs(-c - 1 - v) < 1e-9);
  return {
    steps: [{ ...step("Berechne die Funktionswerte.", [{ t: "math", tex: `${name}(x) = x^2 - ${c}` }, ...rows, noPart],
      `Setze x = ${fmt(ex)} in ${$(`${name}(x) = x^2 - ${c}`)} ein. Was ist ${fmtP(ex)}²?`,
      xs.map((x) => `${name}(${fmt(x)}) = ${fmtP(x)}² − ${c} = ${fmt(x * x - c)}`).join("; "),
      [
        wl("Quadrieren", "Ich rechne x · x, negative Zahlen in Klammern.", chainTex(xs.map((x) => ({ l: `${qTexP(dq(x))}^2`, r: qTex(dq(x * x)) }))).tex),
        wl(`${c} abziehen`, `Dann subtrahiere ich ${c}.`, chainTex(xs.map((x) => ({ l: `${name}(${qTex(dq(x))})`, r: qTex(dq(x * x - c)) }))).tex),
      ]), ...(retrySafe ? { hintRetry } : {}) }],
  };
}

// fktbegriff-wertetabelle --------------------------------------------------------

function fktWertetabelle(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  let xs: number[], fx: (x: number) => number, eq: string, xStep = 1, yStep = 1, isQuad = false;
  let linF: Lin | null = null;
  let quadA = 1;
  const fits = (g: (x: number) => number, list: number[]) => list.every((x) => Math.abs(g(x)) <= 6);
  if (level === 1) {
    xs = pick(rng, [[-2, -1, 0, 1, 2], [-1, 0, 1, 2, 3], [-3, -2, -1, 0, 1], [0, 1, 2, 3, 4], [-4, -3, -2, -1, 0]]);
    const f = retry(() => { const g = lin(pick(rng, [-3, -2, -1, 1, 2, 3]), randInt(rng, -6, 6)); return fits((x) => atN(g, x), xs) ? g : null; });
    fx = (x) => atN(f, x); eq = lineTex(f, `${name}(x)`); linF = f;
  } else if (level === 2) {
    xs = pick(rng, [[-2, -1, 0, 1, 2], [-1, 0, 1, 2, 3], [-3, -2, -1, 0, 1]]);
    const f = retry(() => { const g = lin(pick(rng, [0.5, -0.5, 1.5, -1.5, 2.5, -2.5]), pick(rng, [-3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3])); return fits((x) => atN(g, x), xs) ? g : null; });
    fx = (x) => atN(f, x); eq = lineTex(f, `${name}(x)`); yStep = 0.5; linF = f;
  } else if (coin(rng)) {
    xs = [-1, -0.5, 0, 0.5, 1];
    const [a, c] = retry(() => { const aa = pick(rng, [2, -2, 4, -4]), cc = randInt(rng, -3, 3); return fits((x) => aa * x * x + cc, xs) ? [aa, cc] : null; }); fx = (x) => a * x * x + c; eq = `${name}(x) = ${a < 0 ? "-" : ""}${Math.abs(a)}x^2${c ? (c < 0 ? ` - ${-c}` : ` + ${c}`) : ""}`; xStep = 0.5; yStep = 0.5; isQuad = true; quadA = a;
  } else {
    xs = [-1, -0.5, 0, 0.5, 1];
    const f = retry(() => { const g = lin(pick(rng, [1, -1, 2, -2, 3, -3, 4, -4, 5, -5]), pick(rng, [-4, -3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3, 4])); return fits((x) => atN(g, x), xs) ? g : null; }); fx = (x) => atN(f, x); eq = lineTex(f, `${name}(x)`); xStep = 0.5; yStep = 0.5; linF = f;
  }
  const ys = xs.map(fx);
  const retryNums = linF
    ? (linF.b.n !== 0 ? [val(linF.m), xs[0], val(mul(linF.m, Q(xs[0]))), Math.abs(val(linF.b))] : [val(linF.m), xs[0]])
    : [xs[0], xs[0] * xs[0], quadA];
  const retrySafe = !retryNums.some((v) => ys.some((y) => Math.abs(y - v) < 1e-9));
  let hintRetryS1: string;
  if (linF) {
    const mv = val(linF.m);
    const eqM = Math.abs(mv) === 1 ? `${linF.m.n < 0 ? "−" : ""}x` : `${qText(linF.m)}x`;
    const subM = Math.abs(mv) === 1 ? `${linF.m.n < 0 ? "−" : ""}${fmtP(xs[0])}` : `${qText(linF.m)} · ${fmtP(xs[0])}`;
    const bPart = linF.b.n === 0 ? "" : ` ${linF.b.n < 0 ? "−" : "+"} ${fmt(Math.abs(val(linF.b)))}`;
    hintRetryS1 = `Setze x = ${fmt(xs[0])} in ${name}(x) = ${eqM}${bPart} ein: ${subM}${bPart}. Rechne aus.`;
  } else {
    const c = fx(0);
    const eqQuad = `${quadA < 0 ? "−" : ""}${Math.abs(quadA)}x²${c === 0 ? "" : ` ${c < 0 ? "−" : "+"} ${Math.abs(c)}`}`;
    const subQuad = `${quadA < 0 ? "−" : ""}${Math.abs(quadA) === 1 ? "" : `${Math.abs(quadA)} · `}${fmtP(xs[0])}²${c === 0 ? "" : ` ${c < 0 ? "−" : "+"} ${Math.abs(c)}`}`;
    hintRetryS1 = `Setze x = ${fmt(xs[0])} in ${name}(x) = ${eqQuad} ein: ${subQuad}. Rechne aus.`;
  }
  const labels = ["A", "B", "C", "D", "E"];
  const w: Win = { xMin: level === 3 ? -2 : -4, xMax: level === 3 ? 2 : 4, yMin: -6, yMax: 6, xStep, yStep };
  const table = tbl(null, [[["x"], ...xs.map((x) => [fmt(x)] as Inline[])], [[`${name}(x)`], ...xs.map((x) => [num(fx(x), { mistakes: x < 0 && !isQuad ? [mk(fx(-x), "Achte auf das Vorzeichen von x.")] : isQuad && x < 0 ? [mk(2 * fx(0) - fx(x), "Eine negative Zahl zum Quadrat ist positiv.")] : [] })] as Inline[])]], true);
  const s1 = { ...step("Fülle die Wertetabelle aus.", [{ t: "math", tex: eq }, table],
    `Setze in ${$(eq)} zuerst x = ${fmt(xs[0])} ein. Welcher Wert kommt für ${name}(${fmt(xs[0])}) heraus?`,
    xs.map((x, i) => `${name}(${fmt(x)}) = ${fmt(ys[i])}`).join("; "),
    [wl("Einsetzen", "Ich setze jeden x-Wert in die Gleichung ein.", chainTex(xs.map((x, i) => ({ l: `${name}(${qTex(dq(x))})`, r: qTex(dq(ys[i])) }))).tex), wl("Tabelle füllen", "Die Ergebnisse trage ich unter die x-Werte.")]), ...(retrySafe ? { hintRetry: hintRetryS1 } : {}) };
  const onGrid = (v: number, st: number, o: number) => Math.abs((v - o) / st - Math.round((v - o) / st)) < 1e-9;
  const place = xs.map((x, i) => ({ gap: "gridpoint" as const, label: labels[i], answer: [x, ys[i]] as Pt,
    mistakes: [{ at: [ys[i], x] as Pt, message: "x und y vertauscht: erst nach rechts bzw. links, dann nach oben bzw. unten." }]
      .filter((mm) => (mm.at[0] !== x || mm.at[1] !== ys[i]) && mm.at[0] >= w.xMin && mm.at[0] <= w.xMax && mm.at[1] >= w.yMin && mm.at[1] <= w.yMax && onGrid(mm.at[0], xStep, w.xMin) && onGrid(mm.at[1], yStep, w.yMin)) }));
  const content: Content[] = [coord(w, { place })];
  if (level === 3) content.push(text("Die Punkte liegen ", sel(["auf einer Geraden", "nicht auf einer Geraden"], isQuad ? 1 : 0, [{ option: isQuad ? 0 : 1, message: isQuad ? "Leg gedanklich ein Lineal an: Liegen wirklich alle Punkte darauf?" : "Leg gedanklich ein Lineal an – alle Punkte liegen darauf." }]), "."));
  const s2 = { ...step(level === 3 ? "Trage die Punkte aus der Tabelle ein und beurteile ihre Lage." : "Trage die Punkte aus der Tabelle ins Koordinatensystem ein.", content,
    `Punkt A gehört zur ersten Spalte: Der obere Wert ist x = ${fmt(xs[0])}, darunter steht der y-Wert. Wo liegt A im Koordinatensystem?`,
    xs.map((x, i) => `${labels[i]}(${fmt(x)} | ${fmt(ys[i])})`).join(", ") + (level === 3 ? (isQuad ? " – die Punkte liegen auf einer Kurve (Parabel), nicht auf einer Geraden." : " – die Punkte liegen auf einer Geraden.") : ""),
    [wl("Punkte ablesen", "Jede Spalte der Tabelle ist ein Punkt (x | y)."), wl("Eintragen", `Erst auf der x-Achse zum x-Wert, dann nach oben bzw. unten zum y-Wert.${xStep === 0.5 || yStep === 0.5 ? " Ein Kästchen ist hier 0,5." : ""}`),
      ...(level === 3 ? [wl("Lage beurteilen", isQuad ? "Wegen x² wachsen die Werte nicht gleichmäßig – die Punkte liegen auf einem Bogen." : "Bei gleichen Schritten in x ändert sich y immer gleich – die Punkte liegen auf einer Geraden.")] : [])]), hintRetry: `A gehört zur ersten Spalte: Der x-Wert ist ${fmt(xs[0])}. Welchen y-Wert liest du darunter ab?` };
  return { steps: [s1, s2] };
}

// fktbegriff-ablesen -------------------------------------------------------------

function fktAblesen(level: Level, rng: Rng): Draft {
  const tol = 0.2;
  const W5: Win = { xMin: -5, xMax: 5, yMin: -5, yMax: 5 };
  if (level <= 2) {
    const f = retry(() => { const g = lin(pick(rng, [-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 3, -3]), randInt(rng, -4, 4)); return gridPoints(g, W5).filter(([x]) => x !== 0).length >= 3 ? g : null; });
    const pts = sample(rng, gridPoints(f, W5).filter(([x]) => x !== 0), 2).sort((p, q) => p[0] - q[0]);
    const names = ["P", "Q"];
    if (level === 1) {
      const parts: Content[] = pts.map(([x, y], i) => text(`${names[i]}( ${fmt(x)} | `, num(y, { tolerance: tol, mistakes: [mk(x, "Das ist der x-Wert. Gesucht ist, wie hoch bzw. tief der Punkt liegt.", undefined, "ablesen.xy")] }), " )"));
      const lage = pts[0][1] === 0 ? "auf der x-Achse" : `${pts[0][1] > 0 ? "über" : "unter"} der x-Achse`;
      return {
        steps: [{ ...step("Lies die fehlenden y-Werte am Graphen ab.",
          [coord(W6(), { graphs: [{ fn: fnOf(f), label: "f" }], points: pts.map((p, i) => ({ at: p, label: names[i] })) }), ...parts],
          `Nimm P: Geh auf der x-Achse bis x = ${fmt(pts[0][0])}, dann senkrecht zum Graphen. Wie hoch liegt er?`,
          pts.map(([x, y], i) => `${names[i]}(${fmt(x)} | ${fmt(y)})`).join(", "),
          [wl("Punkt suchen", "Ich suche auf der x-Achse den gegebenen x-Wert und gehe senkrecht zum Graphen."), wl("Ablesen", pts.map(([x, y], i) => `${names[i]}(${fmt(x)} | ${fmt(y)})`).join(", "))]), hintRetry: `Von x = ${fmt(pts[0][0])} gehst du senkrecht zum Graphen. P liegt dort ${lage}.` }],
      };
    }
    const parts: Content[] = pts.map(([x, y]) => text(`f(x) = ${fmt(y)}:   x = `, num(x, { tolerance: tol, mistakes: [mk(y, "Das ist der y-Wert. Gesucht ist die Stelle x, an der der Graph diesen Wert hat.", undefined, "ablesen.xy"), mk(-x, x > 0 ? "Prüfe das Vorzeichen: rechts von der y-Achse ist x positiv." : "Prüfe das Vorzeichen: links von der y-Achse ist x negativ.", undefined, "ablesen.vorzeichen"), mk(atN(f, y), `Du hast ${fmt(y)} als x-Wert benutzt. Geh von der y-Achse aus waagerecht zum Graphen.`, undefined, "ablesen.eingesetzt")] })));
    return {
      steps: [{ ...step("Lies ab, an welcher Stelle x der Graph den angegebenen Wert hat.",
        [coord(W6(), { graphs: [{ fn: fnOf(f), label: "f" }], hlines: pts.map(([, y]) => ({ y, color: "muted" as const })) }), ...parts],
        `Nimm f(x) = ${fmt(pts[0][1])}: Geh auf der y-Achse zu dieser Höhe und waagerecht zum Graphen. Welches x steht darunter?`,
        pts.map(([x, y]) => `f(x) = ${fmt(y)} bei x = ${fmt(x)}`).join("; "),
        [wl("Waagerecht zum Graphen", "Ich starte auf der y-Achse beim gegebenen Wert und gehe waagerecht, bis ich den Graphen treffe."), wl("Senkrecht zur x-Achse", pts.map(([x, y]) => `f(x) = ${fmt(y)}: x = ${fmt(x)}`).join(", "))]), hintRetry: `Die Linie y = ${fmt(pts[0][1])} trifft den Graphen ${pts[0][0] > 0 ? "rechts" : "links"} von der y-Achse. Zähle von dort bis zur y-Achse.` }],
    };
  }
  // Stufe 3: Parabel, zwei x zum selben y
  const a = pick(rng, [1, -1, 0.5, -0.5]), d = randInt(rng, -2, 2);
  const k = pick(rng, a === 1 || a === -1 ? [1, 2] : [2]);
  const e = a > 0 ? randInt(rng, -4, 1) : randInt(rng, -1, 4);
  const c = e + a * k * k;
  const fn = `${a}*(x-(${d}))^2+(${e})`;
  const x1 = d - k, x2 = d + k;
  const x3 = d + pick(rng, [-1, 1]) * (k === 1 ? 2 : 1), y3 = e + a * (x3 - d) ** 2;
  const retrySafe = ![x1, x2, y3].some((v) => Math.abs(Math.abs(d) - Math.abs(v)) < 1e-9);
  const w: Win = { xMin: -6, xMax: 6, yMin: -6, yMax: 6 };
  return {
    steps: [{ ...step("Lies die fehlenden Koordinaten am Graphen ab. P liegt links von Q.",
      [coord(w, { graphs: [{ fn, label: "f" }], hlines: [{ y: c, color: "muted" }], points: [{ at: [x1, c], label: "P" }, { at: [x2, c], label: "Q" }, { at: [x3, y3], label: "R" }] }),
        text("P( ", num(x1, { tolerance: tol, mistakes: [mk(x2, "Das ist die Stelle rechts – P liegt links.")] }), ` | ${fmt(c)} )     Q( `, num(x2, { tolerance: tol, mistakes: [mk(x1, "Das ist die Stelle links – Q liegt rechts.")] }), ` | ${fmt(c)} )`),
        text(`R( ${fmt(x3)} | `, num(y3, { tolerance: tol }), " )")],
      `Die Linie y = ${fmt(c)} trifft die Parabel zweimal. Welches x gehört zum linken Punkt P?`,
      `P(${fmt(x1)} | ${fmt(c)}), Q(${fmt(x2)} | ${fmt(c)}), R(${fmt(x3)} | ${fmt(y3)})`,
      [wl("Zwei Stellen", `Die Linie y = ${fmt(c)} schneidet die Parabel zweimal – links bei x = ${fmt(x1)}, rechts bei x = ${fmt(x2)}.`), wl("y-Wert ablesen", `Bei x = ${fmt(x3)} liegt die Parabel auf der Höhe y = ${fmt(y3)}.`)]), ...(retrySafe ? { hintRetry: `Der Scheitel der Parabel liegt bei x = ${fmt(d)}. Die Punkte P und Q liegen gleich weit links und rechts davon.` } : {}) }],
  };
}

// fktbegriff-darstellungen -------------------------------------------------------

interface WordFn { words: string; tex: string; f: (x: number) => number; key: string }

function wordFns(rng: Rng): WordFn[] {
  const a = randInt(rng, 2, 5), b = randInt(rng, 1, 6);
  let c = randInt(rng, 2, 9); if (c === a) c = a + 1;
  return shuffle(rng, [
    { words: `Multipliziere x mit ${a} und addiere ${b}.`, tex: `${a}x + ${b}`, f: (x: number) => a * x + b, key: "ax+b" },
    { words: `Addiere ${b} zu x und multipliziere dann mit ${a}.`, tex: `${a}(x + ${b})`, f: (x: number) => a * (x + b), key: "a(x+b)" },
    { words: `Subtrahiere x von ${c}.`, tex: `${c} - x`, f: (x: number) => c - x, key: "c-x" },
    { words: `Subtrahiere ${c} von x.`, tex: `x - ${c}`, f: (x: number) => x - c, key: "x-c" },
    { words: "Quadriere x.", tex: "x^2", f: (x: number) => x * x, key: "x2" },
    { words: `Multipliziere x mit ${a} und subtrahiere ${b}.`, tex: `${a}x - ${b}`, f: (x: number) => a * x - b, key: "ax-b" },
    { words: "Halbiere x.", tex: "\\frac{1}{2}x", f: (x: number) => x / 2, key: "x/2" },
    { words: `Multipliziere x mit ${fmt(-a)}.`, tex: `-${a}x`, f: (x: number) => -a * x, key: "-ax" },
  ]);
}

function fktDarstellungen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const all = wordFns(rng);
    // verwechselbare Paare bevorzugen
    const first = pick(rng, [["ax+b", "a(x+b)"], ["c-x", "x-c"], ["ax+b", "ax-b"]]);
    const chosen = [...all.filter((w) => first.includes(w.key)), ...all.filter((w) => !first.includes(w.key))].slice(0, 3);
    const right = shuffle(rng, chosen.map((w) => $(`f(x) = ${w.tex}`)));
    const answer = chosen.map((w) => right.indexOf($(`f(x) = ${w.tex}`)));
    const ex = chosen.find((w) => /\d/.test(w.words)) ?? chosen[0];
    return {
      steps: [{ ...step("Ordne jeder Beschreibung die passende Funktionsgleichung zu.",
        [{ t: "match", left: chosen.map((w) => w.words), right, answer }],
        `Nimm die Beschreibung „${ex.words}“: Welche Rechnung kommt darin zuerst, und wo gehört eine Klammer hin?`,
        chosen.map((w) => `${w.words} → ${$(`f(x) = ${w.tex}`)}`).join(" · "),
        [wl("Rechenreihenfolge", "Ich lese, welche Rechnung zuerst kommt. Wird erst addiert und dann multipliziert, braucht man eine Klammer."), wl("Zuordnen", chosen.map((w) => `${w.words} → ${$(w.tex)}`).join("; "))]), hintRetry: `Bei x = 1 ergibt „${ex.words}“ den Wert ${fmt(ex.f(1))}. Rechne für die anderen Beschreibungen ebenso.` }],
    };
  }
  // Stufe 2: Wertepaare ↔ Graph; Stufe 3: Gleichung ↔ Graph mit ähnlichen Funktionen
  const n = level === 2 ? 3 : 4;
  const fs: Lin[] = retry(() => {
    let list: Lin[];
    if (level === 2) list = Array.from({ length: n }, () => lin(pick(rng, [-2, -1, -0.5, 0.5, 1, 2]), randInt(rng, -2, 2)));
    else {
      const a = pick(rng, [1, 2, 3, 0.5, 1.5]) * (coin(rng) ? 1 : -1), b = randInt(rng, 1, 4);
      list = coin(rng) ? [lin(a, -b), lin(a, -a * b), lin(a, b), lin(-a, b)] : [lin(a, b), lin(a, a * b), lin(a, -b), lin(-a, -b)];
    }
    const keys = list.map((f) => `${val(f.m)}|${val(f.b)}`);
    if (new Set(keys).size !== n) return null;
    if (list.some((f) => Math.abs(val(f.b)) > 4 || !isDec(div(f.b, f.m)))) return null;
    return list;
  });
  const names = LETTERS.slice(0, n).map((l) => l);
  const order = shuffle(rng, fs.map((_, i) => i));
  const rightCards = order.map((i) => card([{ fn: fnOf(fs[i]) }]));
  const answer = fs.map((_, i) => order.indexOf(i));
  const left = level === 2
    ? fs.map((f) => { const xs = [-1, 0, 1, 2]; return xs.map((x) => $(`(${qTex(dq(x))} \\mid ${qTex(at(f, x))})`)).join("  "); })
    : fs.map((f, i) => { const a = f.m, b = f.b; const nm = ["f", "g", "h", "p"][i]; if (i === 1) { const k = div(b, a); return $(`${nm}(x) = ${qTex(a) === "1" ? "" : qTex(a) === "-1" ? "-" : qTex(a)}(x ${k.n < 0 ? "-" : "+"} ${qTex(Q(Math.abs(k.n), k.d))})`); } return $(lineTex(f, `${nm}(x)`)); });
  const gf = fs[1];
  const gk = div(gf.b, gf.m);
  const gFac = `${qTex(gf.m) === "1" ? "" : qTex(gf.m) === "-1" ? "-" : qTex(gf.m)}(x ${gk.n < 0 ? "-" : "+"} ${qTex(Q(Math.abs(gk.n), gk.d))})`;
  const hintRetry = level === 2
    ? `In der ersten Tabelle ändert sich y von x = 0 zu x = 1 um ${fmt(val(fs[0].m))}. Welcher Graph steigt oder fällt so?`
    : `Setze in der zweiten Gleichung x = 0 ein: Dann bleibt ${fmt(val(gf.b))}. Welcher Graph schneidet die y-Achse dort?`;
  return {
    steps: [{ ...step(level === 2 ? "Ordne jeder Wertetabelle den passenden Graphen zu." : "Ordne jeder Funktionsgleichung den passenden Graphen zu.",
      [{ t: "match", left, right: names, answer, rightCards }],
      level === 2 ? `In der ersten Tabelle steht der Punkt (0 | ${fmt(val(fs[0].b))}). Welcher Graph schneidet die y-Achse dort?` : `Schreib ${$(`g(x) = ${gFac}`)} ohne Klammer. Welches b und welches Vorzeichen von m liest du dann ab?`,
      fs.map((_, i) => `${left[i]} → ${names[order.indexOf(i)]}`).join(" · "),
      [wl(level === 2 ? "y-Achsenabschnitt" : "Ausmultiplizieren", level === 2 ? "Das Wertepaar mit x = 0 zeigt, wo der Graph die y-Achse schneidet." : `Zum Beispiel ist ${$(`g(x) = ${gFac} = ${rhsTex(gf)}`)} – der Graph dazu schneidet die y-Achse bei ${fmt(val(gf.b))}.`),
        wl("Zweiten Punkt prüfen", "Ich prüfe einen weiteren Punkt, z. B. bei x = 1, und vergleiche mit den Graphen.")]), hintRetry }],
  };
}

// ===========================================================================
// 4.2 Proportionale Funktionen

const PROP = ["proportional", "nicht proportional"];

// propfkt-erkennen ---------------------------------------------------------------

interface PropItem { tex: string; prop: boolean; why: string; kind?: number }
function propEquation(rng: Rng, prop: boolean): PropItem {
  if (prop) {
    const kind = randInt(rng, 0, 3);
    if (kind === 0) { const k = nz(rng, -9, 9); return { tex: `y = ${rhsTex(lin(k, 0))}`, prop, why: "Die Form y = m · x – der Graph geht durch den Ursprung." }; }
    if (kind === 1) { const k = pick(rng, [0.5, 1.5, -2.5, 0.2, -0.4, 1.2]); return { tex: `y = ${rhsTex(lin(k, 0))}`, prop, why: "Die Form y = m · x." }; }
    if (kind === 2) { const d = pick(rng, [2, 3, 4, 5]); return { tex: `y = \\frac{x}{${d}}`, prop, why: `x : ${d} ist dasselbe wie ${$(`\\frac{1}{${d}} \\cdot x`)}.` }; }
    const q = rFracQ(rng, [3, 4, 5], 1); return { tex: `y = ${rhsTex({ m: q, b: Q(0) }, "frac")}`, prop, why: "Die Form y = m · x mit einem Bruch als m." };
  }
  const kind = randInt(rng, 0, 4);
  const k = nz(rng, -6, 6), c = nz(rng, -9, 9);
  return { ...nonProp(kind, k, c), kind };
}
function nonProp(kind: number, k: number, c: number): PropItem {
  const prop = false;
  if (kind === 0) return { tex: `y = ${rhsTex(lin(k, c))}`, prop, why: `Wegen ${c < 0 ? "−" : "+"} ${Math.abs(c)} geht der Graph nicht durch den Ursprung.` };
  if (kind === 1) return { tex: `y = ${c}`, prop, why: "Der Wert ist immer gleich – verdoppelt man x, verdoppelt sich y nicht." };
  if (kind === 2) return { tex: `y = ${Math.abs(k) === 1 ? "" : Math.abs(k)}x^2`, prop, why: "x wird quadriert – verdoppelt man x, vervierfacht sich y." };
  if (kind === 3) return { tex: `y = \\frac{${Math.abs(c)}}{x}`, prop, why: "Das ist antiproportional: Verdoppelt man x, halbiert sich y." };
  return { tex: `y = ${Math.abs(c)} ${k < 0 ? "-" : "+"} ${Math.abs(k) === 1 ? "" : Math.abs(k)}x`, prop, why: `Die Zahl ${Math.abs(c)} kommt dazu – der Graph geht nicht durch den Ursprung.` };
}

function propErkennen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const flags = retry(() => { const f = Array.from({ length: 5 }, () => coin(rng)); const p = f.filter(Boolean).length; return p >= 2 && p <= 3 ? f : null; });
    const items = retry(() => { const list = flags.map((p) => propEquation(rng, p)); const kinds = list.filter((i) => !i.prop).map((i) => i.kind); return new Set(list.map((i) => i.tex)).size === 5 && new Set(kinds).size === kinds.length ? list : null; });
    const rows = items.map((it) => [[$(it.tex)], [sel(PROP, it.prop ? 0 : 1, [{ option: it.prop ? 1 : 0, message: it.prop ? "Prüfe: Hat die Gleichung die Form y = m · x ohne Zahl dahinter?" : it.why }])]] as Inline[][]);
    const feature = items[0].prop ? "nur ein x-Glied" : items[0].kind === 0 ? "eine Zahl ohne x" : items[0].kind === 1 ? "gar kein x" : items[0].kind === 2 ? "ein x²" : items[0].kind === 3 ? "ein x im Nenner" : "eine feste Zahl vor dem x-Glied";
    return {
      steps: [{ ...step("Entscheide für jede Gleichung: proportional oder nicht?", [tbl([["Gleichung"], ["Funktion ist …"]], rows)],
        `Beginne mit ${$(items[0].tex)}: Steht dort eine Zahl ohne x oder ein x²?`,
        items.map((it) => `${$(it.tex)}: ${it.prop ? "proportional" : "nicht proportional"}`).join(" · "),
        [wl("Form prüfen", "Proportionale Funktionen haben die Form y = m · x."), wl("Entscheiden", items.map((it) => `${$(it.tex)}: ${it.why}`).join(" "))]), hintRetry: `Die erste Gleichung ${$(items[0].tex)} hat ${feature}. Ordne sie danach ein und prüfe die nächste.` }],
    };
  }
  if (level === 2) {
    const flags = shuffle(rng, [true, false, coin(rng)]);
    const tables = flags.map((p) => {
      const xs = sample(rng, [1, 2, 3, 4, 5, 6, 8, 10], 4).sort((a, b) => a - b);
      if (p) { const k = pick(rng, [0.5, 1.5, 2.5, 3, 4, 0.2, 1.2, 2]); return { xs, ys: xs.map((x) => r(k * x)), p, why: `Alle Quotienten y : x sind gleich (${fmt(k)}).` }; }
      const kind = randInt(rng, 0, 2);
      if (kind === 0) { const k = randInt(rng, 2, 4), c = randInt(rng, 1, 5); return { xs, ys: xs.map((x) => k * x + c), p, why: "Die Quotienten y : x sind verschieden – es kommt jedes Mal dieselbe Zahl dazu." }; }
      if (kind === 1) { const k = randInt(rng, 2, 5); const ys = xs.map((x) => k * x); const i = randInt(rng, 1, 3); ys[i] += pick(rng, [-1, 1]); return { xs, ys, p, why: "Ein Quotient y : x weicht ab – also nicht proportional." }; }
      return { xs, ys: xs.map((x) => x * x), p, why: "Die Quotienten y : x werden größer (y = x²)." };
    });
    const content: Content[] = [];
    tables.forEach((t, i) => {
      content.push(tbl(null, [[["x"], ...t.xs.map((x) => [fmt(x)] as Inline[])], [["y"], ...t.ys.map((y) => [fmt(y)] as Inline[])]], true));
      content.push(text(`Tabelle ${LETTERS[i]} gehört zu einer `, sel(["proportionalen", "nicht proportionalen"], t.p ? 0 : 1, [{ option: t.p ? 1 : 0, message: t.p ? "Rechne y : x in jeder Spalte – kommt immer dasselbe heraus?" : "Rechne y : x in jeder Spalte – sind wirklich alle Quotienten gleich?" }]), " Funktion."));
    });
    return {
      steps: [{ ...step("Prüfe mit dem Quotienten y : x, ob die Tabellen zu proportionalen Funktionen gehören.", content,
        `Rechne in Tabelle A ${fmt(tables[0].ys[0])} : ${fmt(tables[0].xs[0])}. Kommt bei der nächsten Spalte derselbe Quotient heraus?`,
        tables.map((t, i) => `${LETTERS[i]}: ${t.why}`).join(" "),
        [wl("Quotienten bilden", "Ich rechne in jeder Spalte y : x."), wl("Entscheiden", tables.map((t, i) => `Tabelle ${LETTERS[i]}: ${t.why}`).join(" "))]), hintRetry: `In Tabelle A ergibt ${fmt(tables[0].ys[0])} : ${fmt(tables[0].xs[0])} = ${fmt(r(tables[0].ys[0] / tables[0].xs[0]))}. Rechne die nächste Spalte genauso.` }],
    };
  }
  // Stufe 3: Graphen-Kärtchen
  const kinds = retry(() => { const k = Array.from({ length: 4 }, () => pick(rng, ["prop", "prop", "near", "parab", "far"])); const p = k.filter((x) => x === "prop").length; return p >= 1 && p <= 3 && k.includes("near") ? k : null; });
  const cards = kinds.map((k) => {
    if (k === "prop") return card([{ fn: fnOf(lin(pick(rng, [-2, -1, -0.5, 0.5, 1, 1.5, 2, 3]), 0)) }]);
    if (k === "near") return card([{ fn: fnOf(lin(pick(rng, [-1, 1, 2, 0.5, -2]), pick(rng, [-0.5, 0.5]))) }]);
    if (k === "parab") return card([{ fn: `${pick(rng, [0.5, 1, -0.5, -1])}*x^2` }]);
    return card([{ fn: fnOf(lin(pick(rng, [-1, 1, 0.5, -0.5]), pick(rng, [-2, 2, 1.5, -1.5]))) }]);
  });
  const options = LETTERS.slice(0, 4);
  const answer = kinds.map((k, i) => (k === "prop" ? i : -1)).filter((i) => i >= 0);
  const mistakes = kinds.map((k, i) => ({ option: i, message: k === "prop" ? "Eine Gerade durch den Ursprung gehört immer zu einer proportionalen Funktion." : k === "near" ? "Schau genau hin: Geht die Gerade wirklich durch den Ursprung (0 | 0)?" : k === "parab" ? "Die Kurve geht durch den Ursprung, ist aber keine Gerade." : "Diese Gerade geht nicht durch den Ursprung." }));
  return {
    steps: [{ ...step("Welche Graphen gehören zu proportionalen Funktionen? Wähle alle passenden.",
      [{ t: "choice", options, answer, multiple: true, cards, mistakes }],
      "Prüfe die 4 Kärtchen nacheinander, beginnend bei A: Ist es eine Gerade durch (0 | 0)?",
      kinds.map((k, i) => `${options[i]}: ${k === "prop" ? "proportional" : k === "near" ? "knapp neben dem Ursprung" : k === "parab" ? "keine Gerade" : "nicht durch den Ursprung"}`).join(" · "),
      [wl("Gerade?", "Proportionale Funktionen haben als Graphen eine Gerade."), wl("Durch den Ursprung?", "Die Gerade muss genau durch (0 | 0) gehen – knapp daneben reicht nicht.")]), hintRetry: "Es ist keine Gerade, oder die Gerade geht nicht genau durch (0 | 0)." }],
  };
}
const r = (v: number) => Math.round(v * 1e6) / 1e6;

// propfkt-steigung-ablesen -------------------------------------------------------

/** Fehler bei m in 4.2 (y = m · x): b gibt es hier noch nicht, also ohne y-Achsenabschnitt-Karte. */
function propSteigMistakes(f: Lin): Mistake[] {
  const out: Mistake[] = [mk(0, "0 ist der Wert an der Stelle x = 0. Gesucht ist die Steigung m.", "In y = m · x gibt es keine Zahl ohne x – der Graph geht durch den Ursprung.", "mb.vertauscht")];
  if (f.m.n !== 0) out.push(mk(val(neg(f.m)), "Prüfe das Vorzeichen: Nach oben heißt positiv, nach unten negativ.", undefined, "steigung.vorzeichen"));
  if (isDec(div(Q(1), f.m)) && !(Math.abs(f.m.n) === 1 && f.m.d === 1)) out.push(mk(val(div(Q(1), f.m)), "Umgekehrt: senkrechter Unterschied geteilt durch waagerechten.", "Du hast waagerecht durch senkrecht geteilt – das ist der Kehrwert der Steigung.", "steigung.kehrwert"));
  return out;
}

function propSteigungAblesen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const ms = retry(() => {
      const a = level === 1 ? randInt(rng, 1, 4) : -randInt(rng, 1, 4);
      const b = level === 1 ? randInt(rng, 1, 4) : (coin(rng) ? -randInt(rng, 1, 4) : randInt(rng, 1, 4));
      return a !== b ? [a, b] : null;
    });
    const names = ["f", "g"];
    const slopes = ms.map((m, i) => {
      const x0 = retry(() => { const x = randInt(rng, i === 0 ? 0 : -3, i === 0 ? 3 : 0); const y = m * x; return Math.max(y, y + m) <= 6 && Math.min(y, y + m) >= -6 && x + 1 <= 6 && (i === 0 || x !== 0) ? x : null; });
      return { at: [x0, m * x0] as Pt, dx: 1, dy: m, dxLabel: "1", ...(level === 1 ? { dyLabel: num(m, { mistakes: [mk(-m, "Geht das Dreieck nach oben oder nach unten? Nach oben ist positiv.")] }) } : {}) };
    });
    const fs = ms.map((m) => lin(m, 0));
    const content: Content[] = [coord(WIN6, { graphs: fs.map((f, i) => ({ fn: fnOf(f), label: names[i] })), slopes }),
      ...fs.map((f, i) => mathOf([`${names[i]}(x) = `, num(ms[i], { mistakes: propSteigMistakes(f) }), " \\cdot x"]))];
    const say = (m: number) => `1 nach rechts, ${Math.abs(m)} nach ${m > 0 ? "oben" : "unten"}`;
    const ex = [4, 5, 6, 7, 8].find((v) => ms.every((m) => Math.abs(m) !== v))!;
    const hintRetry = `Beispiel: 1 nach rechts und ${ex} nach ${ms[0] > 0 ? "oben" : "unten"} ergibt m = ${ms[0] > 0 ? "" : "−"}${ex}. Zähle bei ${names[0]} genauso.`;
    return {
      steps: [{ ...step(level === 1 ? "Lies an den Steigungsdreiecken ab, wie weit sie nach oben gehen, und gib die Funktionsgleichungen an." : "Bestimme mit den Steigungsdreiecken die Steigungen und gib die Funktionsgleichungen an.", content,
        `Das Dreieck bei ${names[0]} beginnt bei x = ${fmt(slopes[0].at[0])}. Wie viele Kästchen geht es nach oben oder unten?`,
        fs.map((f, i) => `${names[i]}: ${say(ms[i])}, also ${$(`${names[i]}(x) = ${rhsTex(f)}`)}`).join("; "),
        [wl("Dreiecke auszählen", fs.map((_, i) => `${names[i]}: ${say(ms[i])}.`).join(" ")), wl("Steigung", "Nach oben heißt positiv, nach unten negativ.", fs.map((f, i) => `${names[i]}(x) = ${rhsTex(f)}`).join(", \\quad "))]), hintRetry }],
    };
  }
  const m = retry(() => { const q = rFracQ(rng, [2, 3, 4, 5, 6], 2); return Math.abs(q.n) <= 6 ? q : null; });
  const f: Lin = { m, b: Q(0) };
  const big = 2 * m.d <= 6 && 2 * Math.abs(m.n) <= 6 && coin(rng, 0.6);
  const k = big ? 2 : 1;
  const x0 = big ? pick(rng, [0, -2 * m.d].filter((x) => Math.abs(val(mul(m, Q(x)))) <= 6 && Math.abs(val(mul(m, Q(x)))) + 2 * Math.abs(m.n) <= 6 || x === 0)) : 0;
  const slopes = big ? [{ at: [x0, val(mul(m, Q(x0)))] as Pt, dx: k * m.d, dy: k * m.n }] : [];
  const content: Content[] = [coord(WIN6, { graphs: [{ fn: fnOf(f), label: "f" }], ...(slopes.length ? { slopes } : {}) }), mathOf(["y = ", { frac: m }, " \\cdot x"])];
  return {
    steps: [{ ...step(big ? "Bestimme mit dem Steigungsdreieck die Steigung als Bruch und gib die Funktionsgleichung an." : "Bestimme die Steigung als Bruch und gib die Funktionsgleichung an.", content,
      big ? "Im Bild ist ein Steigungsdreieck eingezeichnet, die x-Achse reicht bis 6. Zähle die Kästchen nach rechts und nach oben oder unten." : "Die Gerade geht durch (0 | 0). Wie weit musst du rechts vom Ursprung gehen, bis du auf einem Gitterpunkt der Geraden landest, und wie weit dann nach oben oder unten?",
      `${k * m.d} nach rechts, ${k * Math.abs(m.n)} nach ${m.n > 0 ? "oben" : "unten"}: ${$(`m = ${big ? `\\frac{${k * m.n}}{${k * m.d}} = ` : ""}${qTex(m, "frac")}`)}.`,
      [wl(big ? "Dreieck auszählen" : "Gitterpunkt suchen", big ? `Das Dreieck geht ${k * m.d} nach rechts und ${k * Math.abs(m.n)} nach ${m.n > 0 ? "oben" : "unten"}.` : `Die Gerade geht durch den Ursprung und durch (${m.d} | ${fmt(m.n)}).`),
        wl("Steigung als Bruch", big ? "Senkrecht geteilt durch waagerecht, dann kürzen." : "Senkrechter Unterschied geteilt durch waagerechten.", `m = \\frac{${k * m.n}}{${k * m.d}}${big ? ` = ${qTex(m, "frac")}` : ""}, \\quad y = ${rhsTex(f, "frac")}`)]), hintRetry: big ? `Das Dreieck geht ${k * m.d} nach rechts und ${k * Math.abs(m.n)} nach ${m.n > 0 ? "oben" : "unten"}. Schreib Höhe durch Breite als Bruch, nach unten ist die Höhe negativ, und kürze.` : `Die Gerade ${m.n > 0 ? "steigt" : "fällt"}, also ist m ${m.n > 0 ? "positiv" : "negativ"}. Schreib Höhe durch Breite als Bruch, mit dem Vorzeichen im Zähler, und kürze, wenn es geht.` }],
  };
}

// propfkt-punkt ------------------------------------------------------------------

function propPunkt(level: Level, rng: Rng): Draft {
  const name = pick(rng, ["P", "A", "B", "Q"]);
  if (level <= 2) {
    const [x, y] = retry(() => {
      if (level === 1) { const x1 = randInt(rng, 1, 6), k = randInt(rng, 2, 8); return x1 * k <= 48 ? [x1, x1 * k] : null; }
      const x1 = nz(rng, -5, 5), y1 = nz(rng, -12, 12);
      const q = Q(y1, x1);
      return (x1 < 0 || y1 < 0) && isDec(q) && q.d <= 4 && Math.abs(x1) > 1 && Math.abs(val(q)) <= 6 ? [x1, y1] : null;
    });
    const m = Q(y, x);
    const ms: Mistake[] = [mk(val(neg(m)), x > 0 && y > 0 ? "Beide Koordinaten sind positiv – auch m ist positiv." : "Achte auf die Vorzeichen: Minus geteilt durch Plus ist Minus, Minus durch Minus ist Plus.", undefined, "steigung.vorzeichen")];
    if (isDec(Q(x, y))) ms.push(mk(x / y, "Umgekehrt: m = y : x, nicht x : y.", "Die Steigung gibt an, um wie viel y wächst, wenn x um 1 wächst – also y geteilt durch x.", "steigung.kehrwert"));
    return {
      steps: [step("Der Graph einer proportionalen Funktion geht durch den Punkt. Bestimme die Funktionsgleichung.",
        [{ t: "math", tex: ptTex(name, x, y) }, mathOf(["y = ", num(val(m), { mistakes: ms }), " \\cdot x"])],
        `Der y-Wert von ${name} ist ${fmt(y)}. Durch welche Zahl teilst du ihn, um m zu bekommen?`,
        `m = ${fmt(y)} : ${fmtP(x)} = ${fmt(val(m))}`,
        [wl("Einsetzen", "Der Punkt liegt auf dem Graphen, also gilt y = m · x mit seinen Koordinaten.", `${qTex(Q(y))} = m \\cdot ${qTexP(Q(x))}`), wl("Nach m auflösen", "Ich teile durch den x-Wert.", `m = ${qTex(Q(y))} : ${qTexP(Q(x))} = ${qTex(m)}`)])],
    };
  }
  const [x, y] = retry(() => { const x1 = nz(rng, -9, 9), y1 = nz(rng, -9, 9); const q = Q(y1, x1); return !isDec(q) && Math.abs(x1) >= 3 ? [x1, y1] : null; });
  const m = Q(y, x);
  const onLine = coin(rng);
  const k = pick(rng, [2, 3, -1, -2]);
  const qx = k * x, qy = onLine ? k * y : k * y + pick(rng, [-1, 1]);
  const s1 = step("Der Graph einer proportionalen Funktion geht durch den Punkt. Bestimme die Steigung als Bruch.",
    [{ t: "math", tex: ptTex(name, x, y) }, mathOf(["y = ", { frac: m }, " \\cdot x"])],
    `Für ${name}(${fmt(x)} | ${fmt(y)}) gilt y = m · x. Welche Koordinate setzt du für y ein, welche für x?`,
    `m = ${$(`\\frac{${y}}{${x}} = ${qTex(m, "frac")}`)}`,
    [wl("Einsetzen", "Aus y = m · x folgt m = y : x.", `${y} = m \\cdot ${qTexP(Q(x))}`), wl("Als Bruch", "Die Division schreibe ich als Bruch, Minus in den Zähler.", `m = \\frac{${y}}{${x}} = ${qTex(m, "frac")}`)]);
  const fx = val(mul(m, Q(qx)));
  const s2 = { ...step("Liegt der zweite Punkt auf demselben Graphen?",
    [{ t: "math", tex: `${lineTex({ m, b: Q(0) }, "y", "frac")}, \\qquad ${ptTex("R", qx, qy)}` },
      text("R ", sel(["liegt auf dem Graphen", "liegt nicht auf dem Graphen"], onLine ? 0 : 1, [{ option: onLine ? 1 : 0, message: "Setze den x-Wert von R ein und vergleiche das Ergebnis mit dem y-Wert von R." }]), ".")],
    `R hat x = ${fmt(qx)}. Setze diese Zahl in ${$(lineTex({ m, b: Q(0) }, "y", "frac"))} ein: Was ergibt das, und stimmt es mit ${fmt(qy)} überein?`,
    `${$(`${qTex(m, "frac")} \\cdot ${qTexP(Q(qx))} = ${texNum(fx)}`)}${onLine ? " – stimmt mit dem y-Wert überein." : ` ≠ ${fmt(qy)} – R liegt nicht auf dem Graphen.`}`,
    [wl("Einsetzen", "Ich setze den x-Wert von R ein.", `${qTex(m, "frac")} \\cdot ${qTexP(Q(qx))} = ${texNum(fx)}`), wl("Vergleichen", onLine ? `Das ist der y-Wert von R: R liegt auf dem Graphen.` : `R hat aber y = ${fmt(qy)}: R liegt nicht auf dem Graphen.`)]), };
  return { steps: [s1, s2] };
}

// propfkt-zeichnen ---------------------------------------------------------------

function propZeichnen(level: Level, rng: Rng): Draft {
  const pool: Q[] = level === 1 ? [-4, -3, -2, -1, 1, 2, 3, 4].map((v) => Q(v))
    : level === 2 ? [0.5, -0.5, 1.5, -1.5, 2.5, -2.5, 0.25, -0.25].map(dq)
      : [Q(2, 3), Q(-2, 3), Q(1, 3), Q(-1, 3), Q(3, 4), Q(-3, 4), Q(4, 3), Q(-4, 3), Q(2, 5), Q(-3, 5), Q(5, 4), Q(-5, 6), Q(1, 4), Q(-4, 5)];
  const [m1, m2] = retry(() => { const s = sample(rng, pool, 2); return Math.abs(val(s[0])) !== Math.abs(val(s[1])) ? (s as [Q, Q]) : null; });
  const sty = level === 2 ? (coin(rng) ? "dec" : "frac") : level === 3 ? "frac" : "dec";
  const fs: Lin[] = [{ m: m1, b: Q(0) }, { m: m2, b: Q(0) }];
  const [n1, n2] = sample(rng, ["f", "g", "h", "p"], 2).sort();
  const tex = `${lineTex(fs[0], `${n1}(x)`, sty)} \\qquad ${lineTex(fs[1], `${n2}(x)`, sty)}`;
  const how = (m: Q) => (isInt(m) ? `1 nach rechts und ${Math.abs(m.n)} nach ${m.n > 0 ? "oben" : "unten"}` : `${m.d} nach rechts und ${Math.abs(m.n)} nach ${m.n > 0 ? "oben" : "unten"}`);
  const steeper = Math.abs(val(m1)) > Math.abs(val(m2)) ? 0 : 1;
  const steepName = steeper === 0 ? n1 : n2;
  return {
    steps: [{ ...step("Zeichne die Graphen der beiden Funktionen.",
      [{ t: "math", tex }, coord(WIN6, { draw: [drawLine(fs[0], n1), drawLine(fs[1], n2)] }),
        text("Welche der beiden Geraden ist steiler? ", sel([`Gerade ${n1}`, `Gerade ${n2}`], steeper, [{ option: 1 - steeper, message: "Vergleiche die Beträge der Steigungen – das Vorzeichen sagt nur, ob die Gerade steigt oder fällt." }]), ".")],
      level === 1 ? `Starte mit ${n1} im Ursprung (0 | 0). Wie viele Kästchen gehst du nach oben oder unten, wenn du 1 nach rechts gehst?` : `m ist bei ${n1} ${$(qTex(m1, "frac"))} und bei ${n2} ${$(qTex(m2, "frac"))}. Wie viele Kästchen nach rechts und nach oben oder unten, und welche Gerade ist steiler?`,
      `${n1}: vom Ursprung ${how(m1)}; ${n2}: vom Ursprung ${how(m2)}. Steiler ist ${steepName}: Dort ist der Betrag der Steigung größer.`,
      [wl("Ursprung", "Graphen proportionaler Funktionen gehen durch den Ursprung (0 | 0)."),
        wl("Steigungsdreieck", `${n1}: ${how(m1)}. ${n2}: ${how(m2)}.`, isInt(m1) && isInt(m2) ? undefined : `${qTex(m1, "frac")}, \\quad ${qTex(m2, "frac")}`),
        wl("Steiler", `Für die Steilheit zählt der Betrag von m. Steiler ist ${steepName}.`, `|${qTex(m1, "frac")}| = ${qTex(Q(Math.abs(m1.n), m1.d), "frac")}, \\quad |${qTex(m2, "frac")}| = ${qTex(Q(Math.abs(m2.n), m2.d), "frac")}`)]), hintRetry: `Starte ${n1} im Ursprung: ${how(m1)}. Zeichne zuerst diese Gerade.` }],
  };
}

// propfkt-steigung-vergleichen ---------------------------------------------------

function propVergleichen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const n = level === 1 ? 3 : 4;
    const ms = retry(() => {
      const pool = level === 1 ? [Q(1, 3), Q(1, 2), Q(1), Q(2), Q(3), Q(3, 2), Q(2, 3), Q(5, 2), Q(4), Q(1, 4)] : [0.5, -0.5, 1, -1, 2, -2, 3, -3, 1.5].map(dq);
      const s = sample(rng, pool, n);
      return level === 1 || (s.some((m) => m.n < 0) && s.some((m) => m.n > 0)) ? s : null;
    });
    const order = shuffle(rng, ms.map((_, i) => i));
    const rightCards = order.map((i) => card([{ fn: fnOf({ m: ms[i], b: Q(0) }) }]));
    const sty = level === 1 ? "frac" : "dec";
    const left = ms.map((m) => $(`y = ${rhsTex({ m, b: Q(0) }, sty)}`));
    return {
      steps: [{ ...step("Ordne jeder Gleichung den passenden Graphen zu.",
        [{ t: "match", left, right: LETTERS.slice(0, n), answer: ms.map((_, i) => order.indexOf(i)), rightCards }],
        level === 1 ? `Vergleiche ${left[0]} und ${left[1]}: Welche Gerade ist steiler, welche flacher?` : `Nimm ${left[0]} und ${left[1]}: Welche Gerade steigt, welche fällt? Welche ist dem Betrag nach steiler?`,
        ms.map((_, i) => `${left[i]} → ${LETTERS[order.indexOf(i)]}`).join(" · "),
        [wl("Steigen oder fallen", "Das Vorzeichen von m entscheidet: plus steigt, minus fällt."), wl("Steilheit", "Je größer der Betrag von m, desto steiler die Gerade.")]), hintRetry: `In ${left[0]} ist m = ${qText(ms[0])}. Vergleiche den Betrag mit den anderen Geraden.` }],
    };
  }
  const ms = retry(() => {
    const s = sample(rng, [Q(-3), Q(2), Q(1, 2), Q(-1), Q(3, 2), Q(-5, 2), Q(1, 3), Q(-2, 3), Q(4), Q(-1, 4)], 4);
    const abs = s.map((m) => Math.abs(val(m)));
    if (new Set(abs).size !== 4) return null;
    const byVal = [...s].sort((a, b) => val(a) - val(b)).map((m) => val(m));
    const byAbs = [...s].sort((a, b) => Math.abs(val(a)) - Math.abs(val(b))).map((m) => val(m));
    return s.some((m) => m.n < 0) && byVal.join() !== byAbs.join() ? s : null;
  });
  const items = ms.map((m) => $(`y = ${rhsTex({ m, b: Q(0) }, "frac")}`));
  const shuffled = retry(() => { const o = shuffle(rng, items.map((_, i) => i)); return o; });
  const shownItems = shuffled.map((i) => items[i]);
  const shownMs = shuffled.map((i) => ms[i]);
  const answer = shownMs.map((m, i) => ({ a: Math.abs(val(m)), i })).sort((p, q) => p.a - q.a).map((x) => x.i);
  const wrong = shownMs.map((m, i) => ({ v: val(m), i })).sort((p, q) => p.v - q.v).map((x) => x.i);
  const sorted = answer.every((v, i) => v === i);
  const items2 = sorted ? [...shownItems].reverse() : shownItems;
  const fixIdx = (arr: number[]) => (sorted ? arr.map((i) => items2.length - 1 - i) : arr);
  return {
    steps: [{ ...step("Ordne die Geraden nach ihrer Steilheit.",
      [{ t: "sort", items: items2, answer: fixIdx(answer), direction: "die flachste zuerst", mistakes: [{ order: fixIdx(wrong), message: "Du hast nach der Größe von m sortiert. Für die Steilheit zählt der Betrag: m = −3 ist steiler als m = 2.", why: "Eine fallende Gerade kann sehr steil sein – das Minus sagt nur, dass sie fällt.", code: "steigung.betrag" }] }],
      `Vergleiche ${shownItems[0]} und ${shownItems[1]}. Welcher Betrag von m ist kleiner?`,
      `Nach dem Betrag geordnet: ${answer.map((i) => shownItems[i]).join(", ")}`,
      [wl("Beträge", "Ich lasse die Vorzeichen weg und vergleiche nur die Beträge von m.", ms.map((m) => `|${qTex(m, "frac")}| = ${qTex(Q(Math.abs(m.n), m.d), "frac")}`).join(", \\quad ")), wl("Ordnen", "Kleiner Betrag = flach, großer Betrag = steil.")]), hintRetry: `Bei ${shownItems[0]} ist |m| = ${qText(Q(Math.abs(val(shownMs[0]))))}. Vergleiche ihn mit dem nächsten.` }],
  };
}

// propfkt-sachkontext ------------------------------------------------------------

interface RateCtx { key: string; intro: (k: string) => string; f: string; x: string; y: string; xu: string; yu: string; rates: number[]; amounts: number[]; meaning: string; wrong: string[]; money?: boolean }
const RATES: RateCtx[] = [
  { key: "obst", intro: () => "Auf dem Wochenmarkt gilt für Äpfel:", f: "p", x: "x", y: "Preis", xu: "kg", yu: "€", rates: [1.8, 2.2, 2.4, 2.6, 3.2], amounts: [1.5, 2, 2.5, 3, 4], meaning: "der Preis für 1 kg Äpfel", wrong: ["der Preis für x kg Äpfel", "die Menge Äpfel für 1 €", "eine feste Grundgebühr"], money: true },
  { key: "tanken", intro: () => "An einer Tankstelle gilt für den Preis beim Tanken:", f: "p", x: "x", y: "Preis", xu: "l", yu: "€", rates: [1.6, 1.7, 1.8, 1.9], amounts: [20, 25, 30, 40], meaning: "der Preis für 1 Liter", wrong: ["der Preis für x Liter", "die Liter für 1 €", "der Preis einer Tankfüllung"], money: true },
  { key: "stoff", intro: () => "Im Stoffladen gilt für einen Baumwollstoff:", f: "p", x: "x", y: "Preis", xu: "m", yu: "€", rates: [4, 6, 7.5, 9, 12], amounts: [1.5, 2, 2.5, 3], meaning: "der Preis für 1 m Stoff", wrong: ["der Preis für x m Stoff", "die Stofflänge für 1 €", "der Preis für den ganzen Ballen"], money: true },
  { key: "kopien", intro: () => "Im Copyshop gilt für Schwarz-Weiß-Kopien:", f: "p", x: "x", y: "Preis", xu: "Seiten", yu: "€", rates: [0.05, 0.08, 0.1, 0.12, 0.15], amounts: [20, 40, 50, 80, 120], meaning: "der Preis für eine Seite", wrong: ["der Preis für x Seiten", "die Seitenzahl für 1 €", "eine feste Grundgebühr"], money: true },
  { key: "rad", intro: () => "Eine Radfahrerin fährt gleichmäßig. Für den zurückgelegten Weg gilt:", f: "s", x: "t", y: "Weg", xu: "h", yu: "km", rates: [12, 14, 15, 16, 18, 20], amounts: [0.5, 1.5, 2, 2.5, 3], meaning: "der Weg in einer Stunde", wrong: ["der Weg nach t Stunden", "die Zeit für 1 km", "der Weg am Start"] },
  { key: "download", intro: () => "Bei einem Download gilt für die schon geladene Datenmenge:", f: "d", x: "t", y: "Datenmenge", xu: "s", yu: "MB", rates: [4, 6, 8, 12, 15], amounts: [5, 10, 15, 20, 30], meaning: "die Datenmenge pro Sekunde", wrong: ["die Datenmenge nach t Sekunden", "die Zeit für 1 MB", "die Größe der ganzen Datei"] },
  { key: "wasser", intro: () => "Ein Becken wird gleichmäßig mit Wasser gefüllt. Für die Wassermenge gilt:", f: "V", x: "t", y: "Wassermenge", xu: "min", yu: "l", rates: [8, 12, 15, 20, 25], amounts: [3, 4, 6, 10, 12], meaning: "die Wassermenge pro Minute", wrong: ["die Wassermenge nach t Minuten", "die Zeit für 1 Liter", "das Fassungsvermögen des Beckens"] },
];
const texMoney = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2).replace(".", "{,}"));

function propSachkontext(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, RATES);
    const k = pick(rng, c.rates), x = pick(rng, c.amounts);
    const y = r(k * x);
    const opts = shuffle(rng, [c.meaning, ...c.wrong]);
    const kTex = c.money ? texMoney(k) : texNum(k);
    const kShow = c.money ? texMoney(k).replace("{,}", ",") : fmt(k);
    const yShow = c.money ? texMoney(y).replace("{,}", ",") : fmt(y);
    const xu1 = c.xu === "Seiten" ? "Seite" : c.xu;
    return {
      context: "sach: " + c.key,
      steps: [{ ...step("Deute die Steigung und berechne den Wert.",
        [text(c.intro(kTex)), { t: "math", tex: `${c.f}(${c.x}) = ${kTex} \\cdot ${c.x} \\qquad (${c.x} \\text{ in ${c.xu}, } ${c.f} \\text{ in ${c.yu}})` },
          text(`Die Steigung ${kShow} ist `, sel(opts, opts.indexOf(c.meaning), opts.map((o, i) => (o === c.meaning ? null : { option: i, message: o.includes(" x ") || o.includes(" t ") ? "Das ist der ganze Funktionswert – die Steigung gehört zu einer Einheit." : o.includes("Grund") || o.includes("Start") || o.includes("ganz") || o.includes("Tankfüllung") || o.includes("Fassungs") || o.includes("Ballen") ? "Bei proportionalen Funktionen gibt es keinen festen Anfangswert." : "Umgekehrt: Die Steigung sagt, wie viel pro Einheit dazukommt." })).filter((z): z is { option: number; message: string } => !!z)), "."),
          text(`${c.f}(${fmt(x)}) = `, num(y, c.money ? { money: true, unit: c.yu, mistakes: [mk(r(k + x), "Nicht addieren – multiplizieren.")] } : { unit: c.yu, mistakes: [mk(r(k + x), "Nicht addieren – multiplizieren.")] }))],
        `Bei ${c.x} = 1 ist ${c.f}(1) = ${kShow} ${c.yu}. Was bedeutet dieser Wert für 1 ${xu1}?`,
        `Die Steigung ist ${c.meaning}: ${kShow} ${c.yu}/${xu1}. ${c.f}(${fmt(x)}) = ${kShow} ${c.yu}/${xu1} · ${fmt(x)} ${c.xu} = ${yShow} ${c.yu}.`,
        [wl("Steigung deuten", `Für ${c.x} = 1 ist ${c.f}(1) = ${kShow}: Die Steigung ist ${c.meaning}.`), wl("Wert berechnen", "Ich setze ein und multipliziere.", `${c.f}(${texNum(x)}) = ${kTex}\\ \\text{${c.yu}/${xu1}} \\cdot ${texNum(x)}\\ \\text{${c.xu}} = ${c.money ? texMoney(y) : texNum(y)}\\ \\text{${c.yu}}`)]), hintRetry: `Bei 1 ${xu1} kostet es ${kShow} ${c.yu}. Bei ${fmt(x)} ${c.xu} multiplizierst du ${kShow} mit ${fmt(x)}.` }],
    };
  }
  if (level === 2) {
    const ctx = pick(rng, [
      { key: "strasse", intro: (p: number) => `Ein Verkehrsschild zeigt ${p} % Steigung. Das heißt: Auf 100 m waagerechter Strecke geht es ${p} m nach oben.`, what: "die Straße" },
      { key: "rampe", intro: (p: number) => `Eine Rampe hat eine Steigung von ${p} %.`, what: "die Rampe" },
      { key: "bahn", intro: (p: number) => `Eine Bergbahn-Strecke hat eine gleichmäßige Steigung von ${p} %.`, what: "die Strecke" },
      { key: "radweg", intro: (p: number) => `Ein Radweg im Harz hat eine Steigung von ${p} %.`, what: "der Weg" },
      { key: "wanderweg", intro: (p: number) => `Ein Wanderweg zum Brocken steigt auf einem Abschnitt gleichmäßig mit ${p} % an.`, what: "der Weg" },
      { key: "parkhaus", intro: (p: number) => `Die Auffahrt in einem Parkhaus hat eine Steigung von ${p} %.`, what: "die Auffahrt" },
    ]);
    const p = ctx.key === "rampe" ? pick(rng, [4, 5, 6, 8]) : ctx.key === "bahn" ? pick(rng, [12, 15, 20, 25]) : ctx.key === "wanderweg" ? pick(rng, [10, 12, 15, 18]) : ctx.key === "parkhaus" ? pick(rng, [10, 12, 15]) : pick(rng, [4, 5, 6, 7, 8, 9, 10, 12]);
    const d = ctx.key === "rampe" || ctx.key === "parkhaus" ? pick(rng, [5, 10, 12, 15, 20, 25, 30]) : ctx.key === "wanderweg" ? pick(rng, [100, 200, 300, 400, 500]) : pick(rng, [100, 150, 200, 250, 300, 400, 500, 800, 1000, 1500, 2000]);
    const h = r((p * d) / 100);
    // Steigungsdreieck (F090): 100 m waagerecht, die Höhe nur als Wort; Straßen und Wege mit Schild – keine 0,07, keine 7 m
    // Schild nur, wenn die Straße unverzerrt gezeichnet ist – sonst stößt es an den Hinweis „überhöht“
    const road = ctx.key !== "rampe" && ctx.key !== "parkhaus";
    const scene = keyless(ramp({ kind: road ? "road" : "ramp", run: "100 m", rise: "Höhe", slope: p / 100, ...(road ? { sign: `${p} %` } : {}) }));
    return {
      context: "sach: " + ctx.key,
      steps: [{ ...step("Gib die Steigung als Dezimalzahl an und berechne den Höhenunterschied.",
        [text(ctx.intro(p)), scene, text("Steigung m = ", num(p / 100, { mistakes: [mk(p, `${p} % sind ${p} Hundertstel – schreib als Dezimalzahl.`, undefined, "prozent.dezimal")] })),
          text(`Auf ${fmt(d)} m waagerechter Strecke beträgt der Höhenunterschied `, num(h, { unit: "m", mistakes: [mk(p * d, "Du hast mit den Prozent statt mit der Dezimalzahl multipliziert.", undefined, "prozent.dezimal"), mk(r(d / p), "Nicht teilen – Höhenunterschied = m · waagerechte Strecke.")] }), ".")],
        `Auf 100 m waagerechter Strecke steigt die Strecke um ${p} m. Wie viel Höhe kommt auf ${fmt(d)} m?`,
        `m = ${fmt(p / 100)}; Höhenunterschied = ${fmt(p / 100)} · ${fmt(d)} m = ${fmt(h)} m`,
        [wl("Prozent als Steigung", `${p} % = ${fmt(p / 100)}: pro 1 m waagerecht ${fmt(p / 100)} m Höhenunterschied.`), wl("Höhenunterschied", "Steigung mal waagerechte Strecke.", `${texNum(p / 100)} \\cdot ${texNum(d)} = ${texNum(h)}`)]), }],
    };
  }
  const c = pick(rng, [
    { key: "strom", thing: "Strom", unit: "kWh", rates: [0.28, 0.3, 0.32, 0.35], amounts: [50, 100, 200], varb: "x" },
    { key: "roller", thing: "E-Roller-Miete", unit: "min", rates: [0.19, 0.2, 0.25, 0.3], amounts: [10, 20, 30], varb: "t" },
    { key: "kopien", thing: "Kopien", unit: "Seite", rates: [0.05, 0.06, 0.08, 0.1], amounts: [50, 100, 200], varb: "x" },
    { key: "obst", thing: "Kirschen", unit: "kg", rates: [4.5, 5, 6, 6.5], amounts: [2, 4, 5], varb: "x" },
    { key: "wasser", thing: "Mineralwasser", unit: "l", rates: [0.4, 0.45, 0.5, 0.6], amounts: [6, 12, 18], varb: "x" },
    { key: "parken", thing: "Parken", unit: "h", rates: [1.5, 2, 2.5, 3], amounts: [4, 5, 6], varb: "t" },
  ]);
  const [ka, kb] = sample(rng, c.rates, 2);
  const nb = pick(rng, c.amounts), pb = r(kb * nb);
  const cheaper = ka < kb ? 0 : 1;
  const unitDat = c.unit === "Seite" ? "Seite" : c.unit;
  return {
    context: "sach: " + c.key,
    steps: [{ ...step("Vergleiche die beiden Angebote über die Steigung.",
      [text(`Zwei Anbieter für ${c.thing} (ohne Grundgebühr):`),
        { t: "math", tex: `\\text{Anbieter A: } p(${c.varb}) = ${texMoney(ka)} \\cdot ${c.varb}` },
        text(`Anbieter B: ${fmt(nb)} ${c.unit === "Seite" ? "Seiten" : c.unit} kosten ${texMoney(pb).replace("{,}", ",")} €.`),
        text(`Steigung bei B: `, num(kb, { unit: `€ pro ${unitDat}`, mistakes: [mk(r(nb / pb), "Umgekehrt: Preis geteilt durch Menge.", undefined, "steigung.kehrwert")] })),
        text("Günstiger ist ", sel(["Anbieter A", "Anbieter B"], cheaper, [{ option: 1 - cheaper, message: "Vergleiche die Preise für eine Einheit: Die kleinere Steigung ist günstiger." }]), ".")],
      `Anbieter B: ${fmt(nb)} ${c.unit === "Seite" ? "Seiten" : c.unit} kosten ${texMoney(pb).replace("{,}", ",")} €. Wie viel kostet eine Einheit?`,
      `B: ${texMoney(pb).replace("{,}", ",")} € : ${fmt(nb)} = ${fmt(kb)} € pro ${unitDat}; A: ${fmt(ka)} € pro ${unitDat} – günstiger ist ${cheaper === 0 ? "A" : "B"}.`,
      [wl("Steigung von B", "Preis geteilt durch Menge ergibt den Preis pro Einheit.", `${texMoney(pb)} : ${texNum(nb)} = ${texNum(kb)}`), wl("Vergleichen", `A kostet ${fmt(ka)} € pro ${unitDat}, B ${fmt(kb)} € pro ${unitDat}. Die kleinere Steigung ist günstiger.`)]), hintRetry: `Bei B kosten ${fmt(nb)} ${c.unit === "Seite" ? "Seiten" : c.unit} ${texMoney(pb).replace("{,}", ",")} €. Teile ${texMoney(pb).replace("{,}", ",")} durch ${fmt(nb)}.` }],
  };
}

// ===========================================================================
// 4.3 Lineare Funktionen

/** „2x“, „−x“, „\frac{2}{3}x“ als Anfang einer rechten Seite (m ≠ 0) */
const mxTex = (m: Q, sty: "dec" | "frac" = "dec") => rhsTex({ m, b: Q(0) }, sty);
const eqQ = (a: Q, b: Q) => a.n === b.n && a.d === b.d;
/** Gleichung mit m als Bruch und b als Dezimalzahl (wie in den Feldern) */
const lineMixed = (f: Lin, lhs = "f(x)") => (f.m.n === 0 ? `${lhs} = ${qTex(f.b)}` : `${lhs} = ${mxTex(f.m, "frac")}${f.b.n === 0 ? "" : ` ${f.b.n < 0 ? "-" : "+"} ${qTex(Q(Math.abs(f.b.n), f.b.d))}`}`);

// linfkt-m-b ---------------------------------------------------------------------

function linMB(level: Level, rng: Rng): Draft {
  let shown = "", f: Lin, note = "", divBy: number | null = null;
  const extraM: Mistake[] = [], extraB: Mistake[] = [];
  if (level === 1) {
    f = lin(nz(rng, -6, 6), nz(rng, -9, 9));
    shown = `y = ${rhsTex(f)}`;
  } else if (level === 2) {
    const kind = randInt(rng, 0, 3);
    if (kind === 0) { f = lin(pick(rng, [-1, 1]), dq(nz(rng, -9, 9) + 0.5 * (coin(rng) ? 1 : -1))); shown = `y = ${rhsTex(f)}`; note = "Vor dem x steht keine Zahl: Das bedeutet 1 bzw. −1."; extraM.push(mk(0, "Vor dem x steht unsichtbar eine 1.", undefined, "mb.eins")); }
    else if (kind === 1) { const m = pick(rng, [Q(1, 2), Q(-1, 2), Q(1, 4), Q(-3, 4), Q(1, 5), Q(-2, 5), Q(3, 2), Q(-3, 2)]); f = { m, b: Q(nz(rng, -9, 9)) }; shown = `y = ${rhsTex(f, "frac", "x", true)}`; note = "Die Zahl ohne x ist b – auch wenn sie vorne steht."; extraM.push(mk(val(f.b), "Die Zahl vorne ohne x ist b. m ist die Zahl vor dem x.", undefined, "mb.vertauscht")); }
    else if (kind === 2) { f = lin(dq(pick(rng, [0.5, -0.5, 1.5, -1.5, 2.5, -0.25, 0.75])), nz(rng, -9, 9)); shown = `y = ${rhsTex(f)}`; }
    else { f = lin(nz(rng, -5, 5), nz(rng, -9, 9)); shown = `y = ${rhsTex(f, "dec", "x", true)}`; note = "Auch wenn b vorne steht: b ist die Zahl ohne x."; }
    if (f.b.n !== 0) extraM.push(mk(val(f.b), "Die Zahl ohne x ist b – m ist die Zahl vor dem x.", undefined, "mb.vertauscht"));
  } else {
    const kind = randInt(rng, 0, 4);
    if (kind === 0) { const c = nz(rng, -9, 9); f = lin(0, c); shown = `y = ${c}`; note = "Es gibt kein x-Glied: m = 0."; extraM.push(mk(c, "y = " + fmt(c) + " hat kein x-Glied – die Steigung ist 0.", "Die Gerade ist waagerecht: Sie steigt und fällt nicht.", "mb.konstant")); extraB.push(mk(0, "Die Gerade schneidet die y-Achse bei dieser Zahl.", undefined, "mb.konstant")); }
    else if (kind === 1) { const m = pick(rng, [Q(1), Q(-1), Q(3), Q(-2), dq(0.5), dq(-1.5)]); f = { m, b: Q(0) }; shown = `y = ${rhsTex(f)}`; note = "Es gibt keine Zahl ohne x: b = 0."; extraB.push(mk(val(m), "Das ist die Steigung. Hier wird nichts addiert – b = 0.", undefined, "mb.null")); }
    else if (kind === 2) {
      const k = pick(rng, [2, 3, 4]);
      divBy = k;
      f = retry(() => { const M = nz(rng, -12, 12), B = nz(rng, -12, 12); const g = { m: Q(M, k), b: Q(B, k) }; return isDec(g.m) && isDec(g.b) && (k === 3 || !(isInt(g.m) && isInt(g.b))) && Math.abs(val(g.m)) <= 6 ? g : null; });
      shown = `${k}y = ${rhsTex({ m: mul(f.m, Q(k)), b: mul(f.b, Q(k)) })}`; note = `Teile zuerst beide Seiten durch ${k}.`;
      extraM.push(mk(val(mul(f.m, Q(k))), `Da steht ${k}y – teile erst beide Seiten durch ${k}.`, `Die Form y = mx + b gilt erst, wenn y allein steht. Links steht ${k}y.`, "mb.nicht-geteilt"));
      extraB.push(mk(val(mul(f.b, Q(k))), `Teile auch die Zahl ohne x durch ${k}.`, undefined, "mb.nicht-geteilt"));
    } else if (kind === 3) {
      f = lin(nz(rng, -5, 5), nz(rng, -9, 9));
      shown = `y ${f.b.n < 0 ? "+" : "-"} ${Math.abs(val(f.b))} = ${mxTex(f.m)}`; note = "Rechne die Zahl auf beiden Seiten weg, damit y allein steht.";
      extraB.push(mk(val(neg(f.b)), `${f.b.n < 0 ? "Subtrahiere" : "Addiere"} ${fmt(Math.abs(val(f.b)))} auf beiden Seiten: y = ${rhsTex(f).replace(/-/g, "−")}.`, `Auf beiden Seiten ${fmt(val(f.b))} rechnen lässt y allein.`, "mb.umstellen"));
    } else {
      f = lin(nz(rng, -5, 5), nz(rng, -9, 9));
      shown = `y ${f.m.n < 0 ? "-" : "+"} ${mxTex(Q(Math.abs(f.m.n)))} = ${val(f.b)}`; note = "Rechne das x-Glied auf beiden Seiten weg, damit y allein steht.";
      extraM.push(mk(val(neg(f.m)), `${f.m.n < 0 ? "Subtrahiere" : "Addiere"} ${mxTex(Q(Math.abs(f.m.n)))} auf beiden Seiten: y = ${rhsTex(f).replace(/-/g, "−")}.`, "Rechnest du auf beiden Seiten dasselbe, bleibt die Gleichung gleichwertig und y steht allein.", "mb.umstellen"));
    }
  }
  const mFrac = level === 2 && shown.includes("\\frac");
  const content: Content[] = [{ t: "math", tex: shown }, mathOf(["m = ", mFrac ? { frac: f.m } : qGap(f.m, mMistakes(f, { context: "plain", extra: extraM })), " \\qquad b = ", qGap(f.b, bMistakes(f, { context: "plain", extra: extraB }))])];
  const rearr = level === 3 && !shown.startsWith("y =");
  const hintText = !shown.includes("x")
    ? `In ${$(shown)} fehlt das x. Welche Steigung m gehört dazu?`
    : divBy !== null
      ? `In ${$(shown)} ist y mit ${divBy} malgenommen. Wodurch teilst du beide Seiten?`
      : f.b.n === 0 && level === 3
        ? `In ${$(shown)} fehlt die Zahl ohne x. Was heißt das für b?`
        : shown.startsWith("y =")
          ? `In ${$(shown)}: Welche Zahl steht vor dem x, welche ohne x?`
          : `In ${$(shown)} steht y noch nicht allein. Welche Zahl oder welcher Term muss auf die andere Seite?`;
  return {
    steps: [step("Lies die Steigung m und den y-Achsenabschnitt b ab.", content,
      hintText,
      `${rearr ? `Umgestellt: ${$(`y = ${rhsTex(f)}`)}. ` : ""}${mFrac ? $(`m = ${qTex(f.m, "frac")}`) : `m = ${fmt(val(f.m))}`}, b = ${fmt(val(f.b))}`,
      [
        wl(rearr ? "Nach y umstellen" : "Form y = mx + b", rearr ? note : "Ich vergleiche mit y = m · x + b.", `y = ${rhsTex(f)}`),
        wl("Ablesen", "m ist die Zahl vor dem x (mit Vorzeichen), b die Zahl ohne x.", `m = ${qTex(f.m, mFrac ? "frac" : "dec")}, \\quad b = ${qTex(f.b)}`),
      ])],
  };
}

// linfkt-gleichung-aus-graph -----------------------------------------------------

function linAusGraph(level: Level, rng: Rng): Draft {
  let f: Lin;
  const W: Win = level === 3 ? { xMin: -8, xMax: 8, yMin: -8, yMax: 8 } : WIN6;
  if (level === 1) f = retry(() => { const g = lin(nz(rng, -4, 4), randInt(rng, -5, 5)); return Math.abs(val(g.b) + val(g.m)) <= 6 ? g : null; });
  else if (level === 2) f = retry(() => { const g = lin(coin(rng, 0.75) ? pick(rng, [-1, -2, -3, -4, -0.5, -1.5, -2.5]) : pick(rng, [0.5, 1.5, 2, 3, 2.5]), randInt(rng, -5, 5)); return gridPoints(g, WIN6).length >= 3 ? g : null; });
  else f = retry(() => { const m = rFracQ(rng, [2, 3, 4, 5], 1.5); const b = coin(rng) || m.d % 2 === 1 ? Q(nz(rng, -5, 5)) : dq(nz(rng, -5, 4) + 0.5); const g = { m, b }; const gp = gridPoints(g, W); return gp.length >= 2 && gp.some(([x]) => x !== 0) && !(isInt(b) && gp.length > 4 && coin(rng, 0.3)) ? g : null; });
  const slopes = level === 1 ? [{ at: [0, val(f.b)] as Pt, dx: 1, dy: val(f.m), dxLabel: "1" }] : undefined;
  const mMode = level === 3 ? "frac" as const : "num" as const;
  const content: Content[] = [coord(W, { graphs: [{ fn: fnOf(f), label: "f" }], ...(slopes ? { slopes } : {}) }), coefFields(f, { mMode, mMistakes: mMistakes(f), bMistakes: bMistakes(f) })];
  const gp = gridPoints(f, W);
  const [p1, p2] = level === 3 ? [gp[0], gp[gp.length - 1]] : [[0, val(f.b)] as Pt, [1, val(at(f, 1))] as Pt];
  const hintRetry = level === 3 && ![p2[1] - p1[1], p2[0] - p1[0]].some((v) => [f.m.n, f.m.d, val(f.b)].some((w) => Math.abs(Math.abs(v) - Math.abs(w)) < 1e-9))
    ? `Höhenunterschied: ${fmt(p2[1] - p1[1])}, Längenunterschied: ${fmt(p2[0] - p1[0])}. Teile den Höhenunterschied durch den Längenunterschied.`
    : null;
  return {
    steps: [{ ...step("Bestimme die Funktionsgleichung der Geraden.", content,
      level === 3
        ? `Nimm (${fmt(p1[0])} | ${fmt(p1[1])}) und (${fmt(p2[0])} | ${fmt(p2[1])}). Wie groß sind Höhen- und Längenunterschied, und was rechnest du damit?`
        : `Wo kreuzt die Gerade die y-Achse zwischen ${fmt(W.yMin)} und ${fmt(W.yMax)}? Geh von dort 1 nach rechts und zähle die Kästchen.`,
      `${$(lineMixed(f))}`,
      level === 3
        ? [wl("Zwei Gitterpunkte", `Die Gerade geht genau durch (${fmt(p1[0])} | ${fmt(p1[1])}) und (${fmt(p2[0])} | ${fmt(p2[1])}).`),
          wl("Steigung", "Höhenunterschied geteilt durch Längenunterschied.", `m = \\frac{${qTex(Q(p2[1]))} - ${qTexP(Q(p1[1]))}}{${qTex(Q(p2[0]))} - ${qTexP(Q(p1[0]))}} = ${qTex(f.m, "frac")}`),
          wl("b durch Einsetzen", `Ich setze (${fmt(p1[0])} | ${fmt(p1[1])}) in y = mx + b ein.`, `${qTex(Q(p1[1]))} = ${qTex(f.m, "frac")} \\cdot ${qTexP(Q(p1[0]))} + b \\;\\Rightarrow\\; b = ${qTex(f.b)}`)]
        : [wl("y-Achsenabschnitt", `Die Gerade schneidet die y-Achse bei ${fmt(val(f.b))}: b = ${fmt(val(f.b))}.`),
          wl("Steigung", `Von (${fmt(p1[0])} | ${fmt(p1[1])}) aus 1 nach rechts: Die Gerade ist dann bei ${fmt(p2[1])}, also m = ${fmt(val(f.m))}.`, lineTex(f))],
    ), ...(hintRetry ? { hintRetry } : {}) }],
  };
}

// linfkt-zeichnen ----------------------------------------------------------------

function linZeichnen(level: Level, rng: Rng): Draft {
  const w: Win = level === 3 ? { xMin: -7, xMax: 7, yMin: -7, yMax: 7 } : WIN6;
  let f: Lin, sty: "dec" | "frac" = "dec";
  if (level === 1) f = retry(() => { const g = lin(pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), randInt(rng, -5, 5)); return gridPoints(g, w).length >= 2 ? g : null; });
  else if (level === 2) { f = retry(() => { const g = { m: pick(rng, [Q(1, 2), Q(-1, 2), Q(3, 2), Q(-3, 2), Q(1, 3), Q(-2, 3), Q(2, 3), Q(-1, 4)]), b: Q(randInt(rng, -3, 3)) }; return gridPoints(g, w).length >= 2 ? g : null; }); sty = isDec(f.m) && coin(rng) ? "dec" : "frac"; }
  else { f = retry(() => { const m = rFracQ(rng, [3, 4, 5, 6], 1.2); const b = dq(nz(rng, -3, 3) + 0.5); const g = { m, b }; return gridPoints(g, w).length >= 2 ? g : null; }); sty = "frac"; }
  const name = pick(rng, FN);
  const gp = gridPoints(f, w);
  const how = isInt(f.m) ? `1 nach rechts und ${Math.abs(f.m.n)} nach ${f.m.n > 0 ? "oben" : "unten"}` : `${f.m.d} nach rechts und ${Math.abs(f.m.n)} nach ${f.m.n > 0 ? "oben" : "unten"}`;
  const [probeX, probeY, onLine] = retry(() => {
    const x = randInt(rng, -4, 4);
    const on = coin(rng);
    const base = at(f, x);
    if (!isDec(base)) return null;
    const y = val(on ? base : add(base, dq(pick(rng, [1, -1, 0.5, -0.5]))));
    return x >= w.xMin && x <= w.xMax && y >= w.yMin && y <= w.yMax ? ([x, y, on] as [number, number, boolean]) : null;
  });
  return {
    steps: [{ ...step("Zeichne den Graphen ohne Wertetabelle.",
      [{ t: "math", tex: level === 3 ? lineMixed(f, `${name}(x)`) : lineTex(f, `${name}(x)`, sty) }, coord(w, { draw: [drawLine(f, name, level === 3 ? { snap: 0.5 } : {})] }),
        text(`Liegt der Punkt P(${fmt(probeX)} | ${fmt(probeY)}) auf dem Graphen? `, sel(["ja, er liegt auf dem Graphen", "nein, er liegt nicht auf dem Graphen"], onLine ? 0 : 1, [{ option: onLine ? 1 : 0, message: `Setze x = ${fmt(probeX)} in die Gleichung ein und vergleiche mit ${fmt(probeY)}.` }]), ".")],
      level === 3
        ? `Der y-Achsenabschnitt liegt zwischen zwei Gitterlinien. Welche zwei Gitterpunkte der Geraden findest du zwischen x = ${fmt(w.xMin)} und x = ${fmt(w.xMax)}?`
        : "Setz einen Punkt bei (0 | b) auf die y-Achse. Von dort mit dem Steigungsdreieck zum zweiten Punkt.",
      `Start bei (0 | ${fmt(val(f.b))}), dann ${how}. Probe: ${name}(${fmt(probeX)}) = ${fmt(atN(f, probeX))}${onLine ? " – der Punkt liegt auf dem Graphen." : ` ≠ ${fmt(probeY)} – der Punkt liegt nicht auf dem Graphen.`}`,
      [wl("Startpunkt", `b = ${fmt(val(f.b))}: Die Gerade schneidet die y-Achse bei (0 | ${fmt(val(f.b))}).`),
        wl("Steigungsdreieck", `m = ${qText(f.m)}: ${how}.${level === 3 ? ` Gitterpunkte auf der Geraden sind z. B. (${fmt(gp[0][0])} | ${fmt(gp[0][1])}) und (${fmt(gp[1][0])} | ${fmt(gp[1][1])}).` : ""}`),
        wl("Punktprobe", `Ich setze x = ${fmt(probeX)} ein: ${name}(${fmt(probeX)}) = ${fmt(atN(f, probeX))}${onLine ? " – das stimmt mit dem y-Wert von P überein." : `, aber P hat y = ${fmt(probeY)}.`}`)]), hintRetry: `Der Punkt (0 | ${fmt(val(f.b))}) liegt auf der Geraden. Trage ihn zuerst ein und geh dann mit dem Steigungsdreieck weiter.` }],
  };
}

// linfkt-zwei-punkte -------------------------------------------------------------

function linZweiPunkte(level: Level, rng: Rng): Draft {
  let A: [Q, Q], B: [Q, Q], f: Lin;
  if (level === 1) {
    const m = nz(rng, -4, 4), b = randInt(rng, -6, 6);
    const x = retry(() => { const v = nz(rng, -5, 5); return Math.abs(m * v + b) <= 12 ? v : null; });
    f = lin(m, b); A = [Q(0), Q(b)]; B = [Q(x), at(f, x)];
    if (coin(rng)) [A, B] = [B, A];
  } else if (level === 2) {
    f = retry(() => { const g = lin(pick(rng, [-3, -2, -1, 1, 2, 3, 0.5, -0.5, 1.5, -1.5]), randInt(rng, -6, 6)); return g; });
    const [x1, x2] = retry(() => { const a = nz(rng, -6, 6), c = nz(rng, -6, 6); return a !== c && isInt(at(f, a)) && isInt(at(f, c)) && Math.abs(atN(f, a)) <= 12 && Math.abs(atN(f, c)) <= 12 ? [a, c] : null; });
    A = [Q(x1), at(f, x1)]; B = [Q(x2), at(f, x2)];
  } else {
    f = retry(() => { const m = rFracQ(rng, [3, 6, 9], 1.5); const b = dq(randInt(rng, -8, 8) / 2); return { m, b }; });
    const cand = [-6, -4.5, -3, -1.5, 1.5, 3, 4.5, 6].map(dq);
    [A, B] = retry(() => { const [p, q] = sample(rng, cand, 2); const yp = at(f, p), yq = at(f, q); return isDec(yp) && isDec(yq) && Math.abs(val(yp)) <= 12 && Math.abs(val(yq)) <= 12 && (!isInt(p) || !isInt(q)) ? [[p, yp], [q, yq]] as [[Q, Q], [Q, Q]] : null; });
  }
  const m = f.m, b = f.b;
  const frac = !isDec(m);
  const dy = sub(B[1], A[1]), dx = sub(B[0], A[0]);
  const mExtra: Mistake[] = [];
  if (!frac && isDec(div(dx, dy))) mExtra.push(mk(val(div(dx, dy)), "Umgekehrt: Unterschied der y-Werte oben, Unterschied der x-Werte unten.", "Die Steigung ist Höhenunterschied durch Längenunterschied – nicht umgekehrt.", "steigung.kehrwert"));
  if (!frac) mExtra.push(mk(val(neg(m)), "Achte auf die Reihenfolge: Oben und unten muss derselbe Punkt zuerst stehen.", "Rechnest du oben y_B − y_A, musst du unten x_B − x_A rechnen.", "steigung.reihenfolge"));
  const pts = `${ptTex("A", A[0], A[1])}, \\quad ${ptTex("B", B[0], B[1])}`;
  const hintPt = val(A[0]) !== 0 ? "A" : "B";
  const hintY = val(A[0]) !== 0 ? A[1] : B[1];
  const hintYText = isInt(hintY) ? `Der y-Wert von ${hintPt} ist ${fmt(val(hintY))}. ` : "";
  const hintSubj = isInt(hintY) ? "ihn" : `den Punkt ${hintPt}`;
  const mAnswers = frac ? [m.n, m.d] : [val(m)];
  const retrySafeS1 = ![val(B[1]), val(A[1]), val(dy)].some((v) => mAnswers.some((w) => Math.abs(Math.abs(v) - Math.abs(w)) < 1e-9));
  const retrySafeS2 = ![val(A[0]), val(A[1]), val(mul(m, A[0])), val(m)].some((v) => Math.abs(Math.abs(v) - Math.abs(val(b))) < 1e-9) && !qText(m).includes(fmt(val(b)));
  const s1 = { ...step("Berechne die Steigung der Geraden durch A und B.",
    [{ t: "math", tex: pts }, mathOf(["m = \\frac{y_B - y_A}{x_B - x_A} = ", frac ? { frac: m } : qGap(m, mExtra)])],
    `Rechne y_B − y_A = ${fmt(val(B[1]))} − ${fmtP(val(A[1]))} und x_B − x_A = ${fmt(val(B[0]))} − ${fmtP(val(A[0]))}. Was fällt beim Vorzeichen auf?`,
    `${$(`m = \\frac{${qTex(B[1])} - ${qTexP(A[1])}}{${qTex(B[0])} - ${qTexP(A[0])}} = \\frac{${qTex(dy)}}{${qTex(dx)}} = ${qTex(m, "frac")}`)}`,
    [wl("Differenzen", "Ich rechne y_B − y_A und x_B − x_A.", `y_B - y_A = ${qTex(B[1])} - ${qTexP(A[1])} = ${qTex(dy)}, \\quad x_B - x_A = ${qTex(B[0])} - ${qTexP(A[0])} = ${qTex(dx)}`),
      wl("Teilen", frac ? "Ich schreibe den Quotienten als Bruch und kürze." : "Ich teile den y-Unterschied durch den x-Unterschied.", `m = \\frac{${qTex(dy)}}{${qTex(dx)}} = ${qTex(m, "frac")}`)]), ...(retrySafeS1 ? { hintRetry: `Rechne zuerst y_B − y_A: ${fmt(val(B[1]))} − ${fmtP(val(A[1]))} = ${fmt(val(dy))}.` } : {}) };
  const s2 = { ...step("Bestimme den y-Achsenabschnitt und vervollständige die Gleichung.",
    [{ t: "math", tex: pts }, mathOf([`f(x) = ${mxTex(m, "frac")} + `, qGap(b, [mk(val(A[1]), "Das ist der y-Wert von A. b ist der Wert bei x = 0.", undefined, "b.punkt"), mk(val(sub(A[1], mul(m, neg(A[0])))), "Prüfe die Vorzeichen beim Einsetzen.", undefined, "b.vorzeichen")].filter((x) => !eqQ(dq(x.value), b)))])],
    `${hintYText}Setze ${hintSubj} in y = m · x + b ein: Was ergibt m · x?`,
    `${$(`${qTex(A[1])} = ${qTex(m, "frac")} \\cdot ${qTexP(A[0])} + b \\Rightarrow b = ${qTex(b)}`)}`,
    [wl("Einsetzen", "Ich setze A in y = mx + b ein.", `${qTex(A[1])} = ${qTex(m, "frac")} \\cdot ${qTexP(A[0])} + b`),
      wl("Nach b auflösen", "Ich rechne das Produkt aus und bringe es auf die andere Seite.", `${qTex(A[1])} = ${qTex(mul(m, A[0]))} + b \\;\\Rightarrow\\; b = ${qTex(b)}`)]), ...(retrySafeS2 ? { hintRetry: `Setze ${hintPt}(${fmt(val(hintPt === "A" ? A[0] : B[0]))} | ${fmt(val(hintY))}) ein: ${fmt(val(hintY))} = ${qText(m)} · ${fmtP(val(hintPt === "A" ? A[0] : B[0]))} + b. Rechne das Produkt aus und löse nach b auf.` } : {}) };
  if (level === 1) {
    return { steps: [s1, { ...s2, worked: [...(s2.worked ?? []), wl("Probe", "Zur Kontrolle setze ich einen der Punkte in die Gleichung ein.", `${qTex(m, "frac")} \\cdot ${qTexP(A[0])} ${b.n < 0 ? "-" : "+"} ${qTex(Q(Math.abs(b.n), b.d))} = ${qTex(A[1])}`)] }] };
  }
  const [xe, ye, onC] = retry(() => {
    const x = randInt(rng, -6, 6);
    const on = coin(rng);
    const base = at(f, x);
    if (!isDec(base)) return null;
    const y = val(on ? base : add(base, dq(pick(rng, [1, -1]))));
    return x !== val(A[0]) && x !== val(B[0]) && Math.abs(y) <= 12 ? ([x, y, on] as [number, number, boolean]) : null;
  });
  const s3 = { ...step("Liegt der Punkt C auf der Geraden?",
    [{ t: "math", tex: `${level === 3 ? lineMixed(f) : lineTex(f)}, \\qquad ${ptTex("C", xe, ye)}` },
      text("C ", sel(["liegt auf der Geraden", "liegt nicht auf der Geraden"], onC ? 0 : 1, [{ option: onC ? 1 : 0, message: `Setze x = ${fmt(xe)} in die Gleichung ein und vergleiche mit ${fmt(ye)}.` }]), ".")],
    `Setze x = ${fmt(xe)} in deine Gleichung ein. Kommt ${fmt(ye)} heraus?`,
    `f(${fmt(xe)}) = ${fmt(atN(f, xe))}${onC ? " – stimmt mit dem y-Wert von C überein." : ` ≠ ${fmt(ye)} – C liegt nicht auf der Geraden.`}`,
    [wl("Einsetzen", "Ich setze den x-Wert von C ein.", `${qTex(f.m, "frac")} \\cdot ${qTexP(Q(xe))} ${f.b.n < 0 ? "-" : "+"} ${qTex(Q(Math.abs(f.b.n), f.b.d))} = ${qTex(at(f, xe), "frac")}`),
      wl("Vergleichen", onC ? "Das ist der y-Wert von C." : `C hat y = ${fmt(ye)} – das passt nicht.`)]), ...(xe !== 0 ? { hintRetry: `Setze x = ${fmt(xe)} ein: ${qText(m)} · ${fmtP(xe)}${f.b.n === 0 ? "" : ` ${f.b.n < 0 ? "−" : "+"} ${fmt(Math.abs(val(f.b)))}`}. Rechne aus und vergleiche mit ${fmt(ye)}.` } : {}) };
  return { steps: [s1, s2, s3] };
}

// linfkt-punkt-steigung ----------------------------------------------------------

function linPunktSteigung(level: Level, rng: Rng): Draft {
  const m = level === 1 ? Q(randInt(rng, 2, 6)) : level === 2 ? Q(-randInt(rng, 1, 5)) : dq(pick(rng, [0.5, -0.5, 1.5, -1.5, 2.5, -0.25, 0.75, -2.5]));
  const [x, y] = retry(() => {
    const xv = level === 1 ? randInt(rng, 1, 5) : level === 2 ? nz(rng, -5, 5) : 2 * nz(rng, -4, 4);
    const yv = level === 1 ? randInt(rng, 1, 12) : nz(rng, -9, 9);
    const bb = sub(Q(yv), mul(m, Q(xv)));
    return (level !== 2 || xv < 0 || yv < 0) && Math.abs(val(bb)) <= 15 && bb.n !== 0 ? [xv, yv] : null;
  });
  const b = sub(Q(y), mul(m, Q(x)));
  const f: Lin = { m, b };
  const name = pick(rng, ["A", "P", "Q"]);
  const line1 = mathOf([qGap(Q(y), [mk(x, "Links steht der y-Wert des Punkts.", undefined, "einsetzen.xy")]), ` = ${qTex(m)} \\cdot `, qGap(Q(x), [mk(y, "Für x setzt du den x-Wert ein.", undefined, "einsetzen.xy")]), " + b"]);
  const line2 = mathOf(["b = ", qGap(b, [mk(val(add(Q(y), mul(m, Q(x)))), `Du hast ${fmt(val(mul(m, Q(x))))} addiert statt subtrahiert.`, "Um b allein zu bekommen, rechnest du auf beiden Seiten minus m · x.", "b.vorzeichen"), mk(val(sub(Q(x), mul(m, Q(y)))), "x und y vertauscht.", undefined, "einsetzen.xy")])]);
  const retryVals = [val(m), val(mul(m, Q(x)))];
  const retrySafe = !retryVals.some((v) => [val(b), x, y].some((w) => Math.abs(Math.abs(v) - Math.abs(w)) < 1e-9));
  const s1 = { ...step("Die Gerade hat die Steigung m und geht durch den Punkt. Setze ein und bestimme b.",
    [{ t: "math", tex: `m = ${qTex(m)}, \\quad ${ptTex(name, x, y)}` }, line1, line2],
    `Die Steigung ist ${$(qTex(m))}. Setze ${name} in y = m · x + b ein: Was ergibt m · x, und was rechnest du dann?`,
    `${fmt(y)} = ${fmt(val(m))} · ${fmtP(x)} + b, also b = ${fmt(y)} − ${fmtP(val(mul(m, Q(x))))} = ${fmt(val(b))}; ${$(lineTex(f))}`,
    [wl("Einsetzen", `Der Punkt liegt auf der Geraden: y = ${fmt(y)} und x = ${fmt(x)} erfüllen die Gleichung.`, `${qTex(Q(y))} = ${qTex(m)} \\cdot ${qTexP(Q(x))} + b`),
      wl("Nach b auflösen", "Ich rechne m · x aus und subtrahiere es auf beiden Seiten.", chainTex([{ l: qTex(Q(y)), r: `${qTex(mul(m, Q(x)))} + b`, cmd: ["-", qTexP(mul(m, Q(x)))] }, { l: qTex(b), r: "b" }]).tex),
      wl("Gleichung", "Mit m und b ist die Gleichung vollständig.", lineTex(f))]), ...(retrySafe ? { hintRetry: `Setze ${name}(${fmt(x)} | ${fmt(y)}) in y = m · x + b ein: ${fmt(y)} = ${qText(m)} · ${fmtP(x)} + b. Löse nach b auf.` } : {}) };
  if (level < 3) return { steps: [s1] };
  const used: number[] = [x];
  const probe = [0, 1].map(() => {
    const on = coin(rng);
    const px = retry(() => { const v = 2 * nz(rng, -5, 5); return !used.includes(v) ? v : null; });
    used.push(px);
    const py = on ? atN(f, px) : atN(f, px) + pick(rng, [-1, 1, 0.5, -0.5]);
    return { on, px, py };
  });
  const names = ["R", "S"];
  const s2 = { ...step("Liegen die Punkte auf der Geraden?",
    [{ t: "math", tex: `${lineTex(f)}, \\quad ${ptTex("R", probe[0].px, probe[0].py)}, \\quad ${ptTex("S", probe[1].px, probe[1].py)}` },
      ...probe.map((p, i) => text(`${names[i]} `, sel(["liegt auf der Geraden", "liegt nicht auf der Geraden"], p.on ? 0 : 1, [{ option: p.on ? 1 : 0, message: `Setze x = ${fmt(p.px)} ein und vergleiche mit dem y-Wert von ${names[i]}.` }]), "."))],
    `Setze x = ${fmt(probe[0].px)} in deine Gleichung ein. Stimmt das Ergebnis mit dem y-Wert von R überein?`,
    probe.map((p, i) => `${names[i]}: f(${fmt(p.px)}) = ${fmt(atN(f, p.px))}${p.on ? " – stimmt" : ` ≠ ${fmt(p.py)}`}`).join("; "),
    [wl("Einsetzen", "Ich setze die x-Werte ein.", probe.map((p) => `f(${qTex(Q(p.px))}) = ${qTex(m)} \\cdot ${qTexP(Q(p.px))} ${b.n < 0 ? "-" : "+"} ${qTex(Q(Math.abs(b.n), b.d))} = ${qTex(at(f, p.px))}`).join(" \\\\ ")),
      wl("Vergleichen", probe.map((p, i) => `${names[i]} ${p.on ? "liegt auf" : "liegt nicht auf"} der Geraden.`).join(" "))]), hintRetry: `Setze x = ${fmt(probe[0].px)} ein: ${qText(m)} · ${fmtP(probe[0].px)}${b.n === 0 ? "" : ` ${b.n < 0 ? "−" : "+"} ${fmt(Math.abs(val(b)))}`}. Rechne aus und vergleiche mit ${fmt(probe[0].py)}.` };
  return { steps: [s1, s2] };
}

// linfkt-tabelle -----------------------------------------------------------------

function linTabelle(level: Level, rng: Rng): Draft {
  let xs: number[], f: Lin, gaps: number[];
  if (level === 1) {
    f = lin(nz(rng, -4, 4), randInt(rng, -5, 9)); xs = [0, 1, 2, 3, 4];
    gaps = sample(rng, [1, 2, 3, 4], 2);
  } else if (level === 2) {
    f = lin(pick(rng, [-1, -2, -3, -4, -0.5, -1.5, 0.5, 2]), randInt(rng, -5, 6)); xs = [-2, -1, 0, 1, 2, 3];
    gaps = retry(() => { const g = sample(rng, [0, 1, 2, 3, 4, 5], 3); return g.includes(2) || coin(rng, 0.4) ? g : null; });
  } else {
    f = lin(pick(rng, [-3, -2, -1.5, -0.5, 0.5, 1.5, 2, 3]), randInt(rng, -6, 6));
    xs = retry(() => { const s = sample(rng, [-4, -3, -1, 0, 1, 2, 5, 6, 8, 10], 5).sort((a, c) => a - c); const d = s.slice(1).map((v, i) => v - s[i]); return new Set(d).size >= 3 ? s : null; });
    gaps = retry(() => { const g = sample(rng, [0, 1, 2, 3, 4], 3); const given = [0, 1, 2, 3, 4].filter((i) => !g.includes(i)); return given.length === 2 ? g : null; });
  }
  const ys = xs.map((x) => atN(f, x));
  const cells = xs.map((_, i) => (gaps.includes(i)
    ? [num(ys[i], { mistakes: i > 0 && level === 3 ? [mk(ys[i - 1] + val(f.m), "Die x-Werte wachsen nicht gleichmäßig – rechne mit der Änderung pro 1.", "Zwischen den Spalten ändert sich x um verschiedene Werte. Pro 1 Schritt ändert sich y um m.", "tabelle.schritt")] : [mk(-ys[i], "Prüfe das Vorzeichen.")] })] as Inline[]
    : [fmt(ys[i])] as Inline[]));
  const given = xs.map((_, i) => i).filter((i) => !gaps.includes(i));
  const [i1, i2] = [given[0], given[1]];
  const retryPrinted = [xs[i1], xs[i2], ys[i2] - ys[i1], xs[i2] - xs[i1]];
  const retrySafe = !retryPrinted.some((v) => gaps.some((i) => Math.abs(Math.abs(ys[i]) - Math.abs(v)) < 1e-9));
  const s1 = { ...step("Ergänze die Wertetabelle der linearen Funktion.",
    [tbl(null, [[["x"], ...xs.map((x) => [fmt(x)] as Inline[])], [["y"], ...cells]], true)],
    level === 1 ? "Wie ändert sich y, wenn x um 1 größer wird? Diese Änderung ist bei einer linearen Funktion immer gleich." : "Bestimme aus zwei bekannten Spalten, um wie viel y pro 1 Schritt in x wächst oder fällt.",
    `Pro 1 in x ändert sich y um ${fmt(val(f.m))}. ${xs.map((x, i) => `${fmt(x)} → ${fmt(ys[i])}`).join(", ")}`,
    [wl("Änderung pro 1", `Aus den Spalten x = ${fmt(xs[i1])} und x = ${fmt(xs[i2])}: y ändert sich um ${fmt(ys[i2] - ys[i1])}, x um ${fmt(xs[i2] - xs[i1])}.`, `m = \\frac{${qTex(dq(ys[i2]))} - ${qTexP(dq(ys[i1]))}}{${qTex(Q(xs[i2]))} - ${qTexP(Q(xs[i1]))}} = ${qTex(f.m)}`),
      wl("Ergänzen", "Für jede Lücke gehe ich von einer bekannten Spalte aus: Änderung von x mal m dazurechnen.", gaps.map((i) => `y(${qTex(Q(xs[i]))}) = ${qTex(dq(ys[i]))}`).join(", \\quad "))]), ...(retrySafe ? { hintRetry: `Zwischen x = ${fmt(xs[i1])} und x = ${fmt(xs[i2])} ändert sich y um ${fmt(ys[i2] - ys[i1])}. Teile durch ${fmt(xs[i2] - xs[i1])}.` } : {}) };
  const s2 = step("Gib die Funktionsgleichung an.",
    [tbl(null, [[["x"], ...xs.map((x) => [fmt(x)] as Inline[])], [["y"], ...ys.map((y) => [fmt(y)] as Inline[])]], true), coefFields(f, { mMistakes: mMistakes(f, { context: "plain" }), bMistakes: bMistakes(f, { context: "plain" }) })],
    "m ist die Änderung von y pro 1 Schritt in x. b ist der y-Wert bei x = 0.",
    $(lineTex(f)),
    [wl("Steigung", `Pro 1 Schritt in x ändert sich y um ${fmt(val(f.m))}: m = ${fmt(val(f.m))}.`), wl("y-Achsenabschnitt", xs.includes(0) ? `Bei x = 0 steht y = ${fmt(val(f.b))}: b = ${fmt(val(f.b))}.` : `Ich rechne von einer Spalte bis x = 0 zurück: b = ${fmt(val(f.b))}.`, lineTex(f))]);
  return { steps: [s1, s2] };
}

// linfkt-aenderungsrate ----------------------------------------------------------

const LINTXT = ["linear", "nicht linear"];

function linAenderung(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const linear = coin(rng);
    const xs = [0, 1, 2, 3, 4];
    let ys: number[];
    if (linear) { const f = lin(nz(rng, -5, 6), randInt(rng, -5, 10)); ys = xs.map((x) => atN(f, x)); }
    else { const k = randInt(rng, 0, 2); const c = randInt(rng, -3, 6); ys = k === 0 ? xs.map((x) => x * x + c) : k === 1 ? xs.map((x) => c + 2 ** x) : xs.map((x) => c + (x * (x + 1)) / 2); }
    const d = ys.slice(1).map((y, i) => y - ys[i]);
    return {
      steps: [step("Trage die Änderungen von Spalte zu Spalte ein und entscheide.",
        [tbl(null, [[["x"], ...xs.map((x) => [fmt(x)] as Inline[])], [["y"], ...ys.map((y) => [fmt(y)] as Inline[])], [["Änderung"], ["–"], ...d.map((v, i) => [num(v, { mistakes: [mk(-v, "Rechne neuer Wert minus alter Wert.", undefined, "diff.reihenfolge"), mk(ys[i + 1], "Gesucht ist die Änderung, nicht der Wert selbst.")] })] as Inline[])]], true),
          text("Der Zusammenhang ist ", sel(LINTXT, linear ? 0 : 1, [{ option: linear ? 1 : 0, message: linear ? "Schau auf deine Änderungen: Sind sie alle gleich?" : "Sind wirklich alle Änderungen gleich?" }]), ".")],
        `Rechne in der Tabelle (${fmt(ys[1])} − ${fmtP(ys[0])}) und dann (${fmt(ys[2])} − ${fmtP(ys[1])}). Sind die beiden Ergebnisse gleich?`,
        `Änderungen: ${d.map(fmt).join("; ")} – ${linear ? "immer gleich, also linear" : "nicht immer gleich, also nicht linear"}.`,
        [wl("Differenzen", "Ich rechne in jeder Spalte: neuer y-Wert minus vorheriger.", d.map((v, i) => `${qTex(Q(ys[i + 1]))} - ${qTexP(Q(ys[i]))} = ${qTex(Q(v))}`).join(", \\quad ")),
          wl("Entscheiden", linear ? "Alle Änderungen sind gleich: Die Änderungsrate ist konstant – linear." : "Die Änderungen sind verschieden – nicht linear.")])],
    };
  }
  if (level === 2) {
    const LIN = [
      "Handytarif: 10 min kosten 5,90 €, 20 min 6,80 €, 30 min 7,70 €",
      "Kerze: nach 1 h 18 cm hoch, nach 2 h 16 cm, nach 3 h 14 cm",
      "Becken: nach 1 min 20 l Wasser, nach 2 min 40 l, nach 3 min 60 l",
      "Taxi: 5 km kosten 14 €, 10 km 24 €, 15 km 34 €",
      "Sparschwein: nach 1 Woche 15 €, nach 2 Wochen 20 €, nach 3 Wochen 25 €",
      "Zug: nach 1 h 120 km, nach 2 h 240 km, nach 3 h 360 km",
      "Aufzug: nach 2 s 4 m hoch, nach 4 s 8 m, nach 6 s 12 m",
    ];
    const NON = [
      "Guthaben: nach 1 Jahr 1 020 €, nach 2 Jahren 1 040,40 €, nach 3 Jahren 1 061,21 €",
      "Fallender Stein: nach 1 s 5 m, nach 2 s 20 m, nach 3 s 45 m",
      "Quadrat: Seitenlänge 1 cm → 1 cm², 2 cm → 4 cm², 3 cm → 9 cm²",
      "Bakterien: nach 1 h 200, nach 2 h 400, nach 3 h 800",
      "Tee: nach 5 min 70 °C, nach 10 min 55 °C, nach 15 min 45 °C",
      "Handy-Akku: nach 10 min 40 %, nach 20 min 65 %, nach 30 min 80 %",
      "Würfel: Kantenlänge 1 cm → 1 cm³, 2 cm → 8 cm³, 3 cm → 27 cm³",
    ];
    const nLin = randInt(rng, 1, 3);
    const items = shuffle(rng, [...sample(rng, LIN, nLin).map((t) => ({ t, lin: true })), ...sample(rng, NON, 4 - nLin).map((t) => ({ t, lin: false }))]);
    return {
      context: "sach: " + items[0].t.split(":")[0].trim(),
      steps: [step("Entscheide für jeden Zusammenhang: linear oder nicht linear?",
        [tbl([["Messwerte"], ["Zusammenhang ist …"]], items.map((it) => [[it.t], [sel(LINTXT, it.lin ? 0 : 1, [{ option: it.lin ? 1 : 0, message: it.lin ? "Rechne die Änderungen von Messung zu Messung aus – sind sie gleich?" : "Rechne die Änderungen von Messung zu Messung aus – sind sie wirklich gleich?" }])]]))],
        `Nimm die Zeile „${items[0].t.split(":")[0]}“: Rechne die 2 Änderungen aus. Sind beide gleich groß?`,
        items.map((it) => `${it.t.split(":")[0]}: ${it.lin ? "linear" : "nicht linear"}`).join(" · "),
        [wl("Änderung pro Schritt", "Ich rechne in jeder Zeile die Änderungen zwischen den Messungen aus."), wl("Entscheiden", items.map((it) => `${it.t.split(":")[0]}: ${it.lin ? "immer dieselbe Änderung – linear" : "die Änderung ist nicht gleich – nicht linear"}`).join("; "))])],
    };
  }
  // Stufe 3: ungleiche x-Schritte, Änderung pro Einheit
  const linear = coin(rng);
  const xs = retry(() => { const s = sample(rng, [0, 1, 2, 3, 4, 6, 7, 8, 10], 4).sort((a, c) => a - c); const d = s.slice(1).map((v, i) => v - s[i]); return new Set(d).size >= 2 ? s : null; });
  let ys: number[];
  if (linear) { const f = lin(pick(rng, [-3, -2, -1.5, -0.5, 0.5, 1.5, 2, 3, 4]), randInt(rng, -5, 10)); ys = xs.map((x) => atN(f, x)); }
  else if (coin(rng)) { const k = pick(rng, [2, 3, 4, 5, -3]); const c = randInt(rng, 0, 20); ys = xs.map((_, i) => c + k * 2 * i); } // gleiche Änderung pro Spalte, aber ungleiche Schritte
  else { const c = randInt(rng, -5, 5); ys = xs.map((x) => x * x + c); }
  const rates = ys.slice(1).map((y, i) => (y - ys[i]) / (xs[i + 1] - xs[i]));
  const ok = rates.every((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9);
  if (!ok) return linAenderung(3, rng);
  const retrySafe = !rates.some((w) => [ys[1] - ys[0], xs[1] - xs[0]].some((v) => Math.abs(Math.abs(v) - Math.abs(w)) < 1e-9));
  return {
    steps: [{ ...step("Berechne die Änderung pro Einheit von x zwischen den Spalten und entscheide.",
      [tbl(null, [[["x"], ...xs.map((x) => [fmt(x)] as Inline[])], [["y"], ...ys.map((y) => [fmt(y)] as Inline[])]], true),
        tbl([["von x bis x"], ["Änderung von y pro 1"]], rates.map((v, i) => [[`${fmt(xs[i])} bis ${fmt(xs[i + 1])}`], [num(v, { mistakes: [mk(ys[i + 1] - ys[i], "Das ist die ganze Änderung – teile noch durch den Unterschied der x-Werte.", "Die x-Werte wachsen nicht um 1. Die Änderung pro Einheit ist Δy : Δx.", "rate.nicht-geteilt"), mk((xs[i + 1] - xs[i]) / (ys[i + 1] - ys[i] || 1), "Umgekehrt: Δy geteilt durch Δx.", undefined, "rate.kehrwert")] })]] as Inline[][])),
        text("Der Zusammenhang ist ", sel(LINTXT, linear ? 0 : 1, [{ option: linear ? 1 : 0, message: linear ? "Vergleiche die Änderungen pro Einheit: Sind sie gleich?" : "Achtung: Gleiche Änderungen von Spalte zu Spalte reichen nicht, wenn die x-Schritte verschieden sind." }]), ".")],
      `Rechne (${fmt(ys[1])} − ${fmtP(ys[0])}) : (${fmt(xs[1])} − ${fmt(xs[0])}). Wie viel kommt heraus?`,
      `Änderungen pro Einheit: ${rates.map(fmt).join("; ")} – ${linear ? "konstant, also linear" : "verschieden, also nicht linear"}.`,
      [wl("Δy : Δx", "Ich teile die Änderung von y durch die Änderung von x.", rates.map((v, i) => `\\frac{${qTex(dq(ys[i + 1]))} - ${qTexP(dq(ys[i]))}}{${xs[i + 1]} - ${xs[i]}} = ${qTex(dq(v))}`).join(", \\quad ")),
        wl("Entscheiden", linear ? "Die Änderungsrate ist überall gleich – linear." : "Die Änderungsrate ist nicht konstant – nicht linear.")]), ...(retrySafe ? { hintRetry: `Von x = ${fmt(xs[0])} bis x = ${fmt(xs[1])}: Δy = ${fmt(ys[1])} − ${fmtP(ys[0])} = ${fmt(ys[1] - ys[0])}. Teile durch Δx = ${fmt(xs[1] - xs[0])}.` } : {}) }],
  };
}

// linfkt-parameter ---------------------------------------------------------------

function linParameter(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const m = pick(rng, [Q(2), Q(-1), Q(1, 2), Q(-3), Q(3), Q(-1, 2), Q(1)]);
    const [b1, b2] = retry(() => { const a = randInt(rng, -4, 4), c = randInt(rng, -4, 4); return a !== c ? [a, c] : null; });
    const f: Lin = { m, b: Q(b1) }, g: Lin = { m, b: Q(b2) };
    const d = b2 - b1;
    return {
      steps: [step("Beschreibe, wie der Graph von g aus dem Graphen von f entsteht.",
        [{ t: "math", tex: `${lineTex(f, "f(x)", "frac")} \\qquad ${lineTex(g, "g(x)", "frac")}` },
          coord(WIN6, { graphs: [{ fn: fnOf(f), label: "f" }, { fn: fnOf(g), label: "g", color: "coral" }] }),
          text("Der Graph von g ist um ", num(Math.abs(d), { mistakes: [mk(Math.abs(Math.abs(b2) - Math.abs(b1)), `Zähle auf der y-Achse von ${fmt(b1)} bis ${fmt(b2)}.`, undefined, "verschiebung.betrag")] }), " nach ", sel(["oben", "unten"], d > 0 ? 0 : 1, [{ option: d > 0 ? 1 : 0, message: "Vergleiche die y-Achsenabschnitte: Liegt g höher oder tiefer?" }]), " verschoben."),
          text("Die beiden Geraden sind ", sel(["parallel", "nicht parallel"], 0, [{ option: 1, message: "Beide haben dieselbe Steigung – sie verlaufen nebeneinander, ohne sich zu schneiden." }]), ".")],
        `Vergleiche die y-Achsenabschnitte ${fmt(b1)} und ${fmt(b2)}. Um wie viele Kästchen ist g verschoben?`,
        `b ändert sich von ${fmt(b1)} auf ${fmt(b2)}: um ${Math.abs(d)} nach ${d > 0 ? "oben" : "unten"} verschoben; gleiche Steigung, also parallel.`,
        [wl("Gleiches m", `Beide Geraden haben m = ${qText(m)} – gleich steil, also parallel.`), wl("Verschiedenes b", `Von ${fmt(b1)} nach ${fmt(b2)} sind es ${Math.abs(d)} nach ${d > 0 ? "oben" : "unten"}.`)])],
    };
  }
  if (level === 2) {
    const b = randInt(rng, -3, 3);
    const [xP, mAns] = retry(() => { const xp = pick(rng, [-4, -2, 2, 4]); const mm = pick(rng, [-2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5]); const yp = b + mm * xp; return Math.abs(yp) <= 6 ? [xp, mm] : null; });
    const start = retry(() => { const s = pick(rng, [-2, -1, 0, 1, 2, 3, -3]); return Math.abs(s - mAns) >= 1 ? s : null; });
    const yP = b + mAns * xP;
    const slider: SliderGap = { gap: "slider", fn: `p*x+(${b})`, min: -3, max: 3, step: 0.5, start, answer: mAns, label: "m", graphLabel: "f",
      hintHigh: xP > 0 ? "Bei P verläuft die Gerade noch zu hoch." : "Bei P verläuft die Gerade noch zu tief.",
      hintLow: xP > 0 ? "Bei P verläuft die Gerade noch zu tief." : "Bei P verläuft die Gerade noch zu hoch.",
      mistakes: [mk(-mAns, "Steigt die Gerade oder fällt sie auf dem Weg zu P?", undefined, "steigung.vorzeichen")] };
    return {
      steps: [step("Stell die Steigung m mit dem Regler so ein, dass die Gerade durch P geht.",
        [{ t: "math", tex: `f(x) = m \\cdot x${b === 0 ? "" : ` ${b < 0 ? "-" : "+"} ${Math.abs(b)}`}` }, coord(WIN6, { points: [{ at: [xP, yP], label: "P" }], sliders: [slider] }),
          text("Alle Geraden f(x) = m · x" + (b === 0 ? "" : ` ${b < 0 ? "−" : "+"} ${Math.abs(b)}`) + " gehen durch den Punkt (0 | ", num(b, { mistakes: [mk(yP, "Das ist P. Gesucht ist der Punkt, durch den alle Geraden gehen, egal wie m ist.")] }), ").")],
        `Die Gerade geht durch P(${fmt(xP)} | ${fmt(yP)}) und schneidet die y-Achse bei b. Wie viel ändert sich y von dort bis P?`,
        `m = ${fmt(mAns)}; alle Geraden gehen durch (0 | ${fmt(b)}).`,
        [wl("Drehpunkt", `Für x = 0 ist f(0) = ${fmt(b)} – egal wie m ist. Alle Geraden gehen durch (0 | ${fmt(b)}).`), wl("Steigung zu P", `Von (0 | ${fmt(b)}) nach P(${fmt(xP)} | ${fmt(yP)}): ${fmt(yP - b)} in y bei ${fmt(xP)} in x.`, `m = \\frac{${qTex(dq(yP - b))}}{${xP}} = ${qTex(dq(mAns))}`)])],
    };
  }
  const f = lin(pick(rng, [2, -2, 3, -1, 0.5, -0.5, 1.5, -3]), nz(rng, -5, 5));
  if (coin(rng)) {
    const [px, py] = retry(() => { const x = nz(rng, -4, 4), y = nz(rng, -6, 6); return y !== atN(f, x) ? [x, y] : null; });
    const g: Lin = { m: f.m, b: sub(Q(py), mul(f.m, Q(px))) };
    return {
      steps: [{ ...step("Gib die Gleichung der Geraden g an, die parallel zu f ist und durch P geht.",
        [{ t: "math", tex: `${lineTex(f)}, \\qquad ${ptTex("P", px, py)}` }, coefFields(g, { lhs: "g(x)", mMistakes: [mk(val(neg(f.m)), "Parallele Geraden haben dieselbe Steigung – mit demselben Vorzeichen.")], bMistakes: [mk(val(f.b), "Das ist der y-Achsenabschnitt von f. g geht durch P – berechne b neu.", undefined, "parallele.b")] })],
        `f hat m = ${fmt(val(f.m))}. Setze P(${fmt(px)} | ${fmt(py)}) in y = m · x + b ein: Was ergibt m · x?`,
        `m = ${fmt(val(f.m))}; ${fmt(py)} = ${fmt(val(f.m))} · ${fmtP(px)} + b ⇒ b = ${fmt(val(g.b))}`,
        [wl("Gleiche Steigung", `Parallele Geraden sind gleich steil: m = ${fmt(val(f.m))}.`), wl("P einsetzen", "Ich setze P in y = mx + b ein.", `${py} = ${qTex(f.m)} \\cdot ${qTexP(Q(px))} + b \\;\\Rightarrow\\; b = ${qTex(g.b)}`)]), ...(![val(mul(f.m, Q(px))), py].some((v) => [val(g.m), val(g.b)].some((w) => Math.abs(Math.abs(v) - Math.abs(w)) < 1e-9)) ? { hintRetry: `Der Teil m · x ergibt ${fmt(val(mul(f.m, Q(px))))}. Ziehe ihn von ${fmt(py)} ab.` } : {}) }],
    };
  }
  const [qx, qy] = retry(() => { const x = pick(rng, [-4, -2, 2, 4]), y = nz(rng, -6, 6); const mm = Q(y - val(f.b), x); return isDec(mm) && !eqQ(mm, f.m) && mm.n !== 0 ? [x, y] : null; });
  const g: Lin = { m: Q(qy - val(f.b), qx), b: f.b };
  const retrySafe = ![qx, qy - val(f.b)].some((v) => [val(g.m), val(g.b)].some((w) => Math.abs(Math.abs(v) - Math.abs(w)) < 1e-9));
  return {
    steps: [{ ...step("Gib die Gleichung der Geraden g an, die die y-Achse an derselben Stelle wie f schneidet und durch Q geht.",
      [{ t: "math", tex: `${lineTex(f)}, \\qquad ${ptTex("Q", qx, qy)}` }, coefFields(g, { lhs: "g(x)", mMistakes: [mk(val(f.m), "Das ist die Steigung von f. g hat eine andere Steigung – sie muss zu Q passen.", undefined, "gleiches-b.m"), mk(qy / qx, "Du hast vom Ursprung aus gerechnet. Die Gerade startet bei (0 | b).", undefined, "gleiches-b.ursprung")] })],
      `g startet wie f bei (0 | b). Wie viel ändert sich y von dort bis Q(${fmt(qx)} | ${fmt(qy)})?`,
      `b = ${fmt(val(f.b))}; m = (${fmt(qy)} − ${fmtP(val(f.b))}) : ${fmtP(qx)} = ${fmt(val(g.m))}`,
      [wl("Gleiches b", `g schneidet die y-Achse wie f bei ${fmt(val(f.b))}.`), wl("Steigung bis Q", "Von (0 | b) bis Q: Höhenunterschied durch Längenunterschied.", `m = \\frac{${qy} - ${qTexP(f.b)}}{${qx} - 0} = ${qTex(g.m)}`)]), ...(retrySafe ? { hintRetry: `Zwischen x = 0 und x = ${fmt(qx)} ändert sich y um ${fmt(qy - val(f.b))}. Teile das durch ${fmt(qx)}.` } : {}) }],
  };
}

// linfkt-sachsituation -----------------------------------------------------------

interface TarifCtx { key: string; text: (G: string, r: string) => string; fx: string; xv: string; xu: string; G: number[]; r: number[]; n: number[] }
const TARIFE: TarifCtx[] = [
  { key: "taxi", text: (G, r) => `Eine Taxifahrt kostet ${G} € Grundgebühr und ${r} € pro gefahrenem Kilometer.`, fx: "K", xv: "x", xu: "km", G: [3.5, 4, 4.5], r: [1.8, 2, 2.2, 2.4], n: [5, 8, 12, 15] },
  { key: "fahrrad", text: (G, r) => `Ein Fahrradverleih nimmt ${G} € für das Schloss und ${r} € pro Stunde.`, fx: "K", xv: "x", xu: "h", G: [2, 3, 5], r: [2, 2.5, 3], n: [3, 4, 6] },
  { key: "handy", text: (G, r) => `Ein Handytarif kostet ${G} € im Monat und ${r} € pro Gesprächsminute.`, fx: "K", xv: "x", xu: "min", G: [4, 5, 8], r: [0.09, 0.1, 0.15], n: [20, 40, 60, 80] },
  { key: "strom", text: (G, r) => `Ein Stromtarif hat eine Grundgebühr von ${G} € im Monat und kostet ${r} € pro kWh.`, fx: "K", xv: "x", xu: "kWh", G: [10, 12, 15], r: [0.3, 0.32, 0.35], n: [100, 150, 200, 250] },
  { key: "schwimmbad", text: (G, r) => `Für das Freibad kauft man eine Saisonkarte für ${G} € und zahlt dann ${r} € pro Besuch.`, fx: "K", xv: "x", xu: "Besuche", G: [10, 12, 15], r: [1.5, 2, 2.5], n: [8, 10, 12, 20] },
  { key: "mietwagen", text: (G, r) => `Ein Mietwagen kostet ${G} € pro Tag und zusätzlich ${r} € pro gefahrenem Kilometer.`, fx: "K", xv: "x", xu: "km", G: [30, 35, 40], r: [0.2, 0.25, 0.3], n: [50, 100, 120, 200] },
  { key: "kletterhalle", text: (G, r) => `In der Kletterhalle kostet der Leihgurt einmalig ${G} €, dazu kommen ${r} € pro Stunde.`, fx: "K", xv: "x", xu: "h", G: [3, 4, 5], r: [4, 4.5, 6], n: [2, 3, 4] },
];
interface AbnahmeCtx { key: string; text: (A: string, r: string) => string; fx: string; tu: string; yu: string; A: number[]; r: number[]; meaningB: string; meaningM: string }
const ABNAHME: AbnahmeCtx[] = [
  { key: "kerze", text: (A, r) => `Eine Kerze ist ${A} cm hoch und brennt pro Stunde ${r} cm herunter.`, fx: "h", tu: "h", yu: "cm", A: [15, 18, 20, 21, 24, 25, 27, 30], r: [1.5, 2, 2.5, 3], meaningB: "die Höhe der Kerze am Anfang", meaningM: "wie viel die Kerze pro Stunde kürzer wird" },
  { key: "tank", text: (A, r) => `Ein Traktor startet mit ${A} Litern im Tank und verbraucht pro Stunde ${r} Liter.`, fx: "V", tu: "h", yu: "l", A: [48, 60, 72, 80, 90, 96, 100], r: [4, 5, 6, 8, 12], meaningB: "der Tankinhalt am Anfang", meaningM: "der Verbrauch pro Stunde" },
  { key: "akku", text: (A, r) => `Ein Tablet-Akku ist zu ${A} % geladen und verliert beim Spielen ${r} % pro Stunde.`, fx: "L", tu: "h", yu: "%", A: [60, 70, 75, 80, 90, 100], r: [5, 7.5, 8, 10, 12.5, 15], meaningB: "der Ladestand am Anfang", meaningM: "der Verlust pro Stunde" },
  { key: "pool", text: (A, r) => `Aus einem Planschbecken mit ${A} cm Wasserstand wird Wasser abgelassen: ${r} cm pro Minute.`, fx: "h", tu: "min", yu: "cm", A: [36, 40, 45, 48, 50, 54, 60], r: [1.5, 2, 2.5, 3, 4], meaningB: "der Wasserstand am Anfang", meaningM: "wie viel der Wasserstand pro Minute sinkt" },
  { key: "mensa", text: (A, r) => `Auf einer Mensakarte sind ${A} € Guthaben. Jedes Essen kostet ${r} €.`, fx: "G", tu: "Essen", yu: "€", A: [24, 28, 30, 36, 40, 42, 45, 48, 50], r: [3.5, 4, 4.5, 6], meaningB: "das Guthaben am Anfang", meaningM: "der Preis pro Essen" },
  { key: "ballon", text: (A, r) => `Ein Heißluftballon ist ${A} m hoch und sinkt gleichmäßig ${r} m pro Minute.`, fx: "h", tu: "min", yu: "m", A: [240, 300, 360, 400, 450, 480, 600], r: [12, 15, 20, 24, 25, 30], meaningB: "die Höhe am Anfang", meaningM: "wie viel der Ballon pro Minute sinkt" },
];
const money = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2).replace(".", ","));

function linSach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, TARIFE);
    const G = pick(rng, c.G), rr = pick(rng, c.r), n = pick(rng, c.n);
    const f = lin(rr, G);
    const K = r(rr * n + G);
    const xu1 = c.xu === "Besuche" ? "Besuch" : c.xu;
    return {
      context: "sach: " + c.key,
      steps: [step("Stell die Funktionsgleichung auf und berechne die Kosten.",
        [text(c.text(money(G), money(rr))), text(`x: ${({ taxi: "gefahrene Strecke in km", fahrrad: "Mietdauer in h", handy: "Gesprächsdauer in min", strom: "Verbrauch in kWh", schwimmbad: "Anzahl der Besuche", mietwagen: "gefahrene Strecke in km", kletterhalle: "Kletterzeit in h" } as Record<string, string>)[c.key]}, K(x): Kosten in €`),
          coefFields(f, { lhs: "K(x)", mMistakes: [mk(G, "Das ist die Grundgebühr – sie ist b. m ist der Preis pro Einheit.", "Die Steigung ist das, was pro Einheit dazukommt; der feste Betrag ist der y-Achsenabschnitt.", "mb.vertauscht")], bMistakes: [mk(rr, "Das ist der Preis pro Einheit – er ist m. b ist die Grundgebühr.", undefined, "mb.vertauscht"), mk(0, "Die Grundgebühr zahlt man immer – sie ist b.")] }),
          text(`K(${fmt(n)}) = `, num(K, { money: true, unit: "€", mistakes: [mk(r(rr * n), "Die Grundgebühr fehlt noch.", undefined, "sach.b-vergessen"), mk(r(G * n + rr), "m und b vertauscht: Der Preis pro Einheit wird mit x multipliziert.", undefined, "mb.vertauscht")] }))],
        `Für ${money(rr)} € pro ${xu1} und ${money(G)} € Grundgebühr: Welche Zahl gehört zu m, welche zu b?`,
        `K(x) = ${money(rr)}x + ${money(G)}; K(${fmt(n)}) = ${money(rr)} €/${xu1} · ${fmt(n)} ${c.xu} + ${money(G)} € = ${money(K)} €`,
        [wl("m und b", `Pro ${xu1} kommen ${money(rr)} € dazu: m = ${money(rr)}. Fest zahlt man ${money(G)} €: b = ${money(G)}.`), wl("Einsetzen", "Ich setze die Anzahl für x ein.", `K(${texNum(n)}) = ${texNum(rr)}\\ \\text{€/${xu1}} \\cdot ${texNum(n)}\\ \\text{${c.xu}} + ${texNum(G)}\\ \\text{€} = ${texNum(K)}\\ \\text{€}`)])],
    };
  }
  const c = pick(rng, ABNAHME);
  if (level === 2) {
    const A = pick(rng, c.A), rr = pick(rng, c.r);
    const tEnd = A / rr;
    const t = retry(() => { const v = randInt(rng, 3, Math.floor(tEnd) - 1); return isInt(dq(rr * v * 2)) ? v : null; });
    const f = lin(-rr, A);
    const y = r(A - rr * t);
    const tu = c.tu, yu = c.yu.replace("%", "\\%");
    return {
      context: "sach: " + c.key,
      steps: [{ ...step("Stell die Funktionsgleichung auf und sag den Wert voraus.",
        [text(c.text(fmt(A), fmt(rr))), text(`${c.tu === "Essen" ? "t: Anzahl der Essen" : `t: Zeit in ${c.tu}`}, ${c.fx}(t) in ${c.yu}`),
          coefFields(f, { lhs: `${c.fx}(t)`, v: "t", mMistakes: [mk(rr, "Der Wert nimmt ab – die Steigung ist negativ.", "Wird etwas pro Einheit weniger, ist m negativ.", "steigung.vorzeichen"), mk(A, "Das ist der Anfangswert – er ist b.", undefined, "mb.vertauscht")], bMistakes: [mk(rr, "Das ist die Änderung pro Einheit – sie ist m.", undefined, "mb.vertauscht")] }),
          text(`${c.fx}(${t}) = `, num(y, { unit: c.yu, mistakes: [mk(r(A + rr * t), "Der Wert nimmt ab – rechne minus.", undefined, "steigung.vorzeichen")] }))],
        `Am Anfang sind es ${fmt(A)} ${c.yu}. Wie viel nimmt der Wert in ${t} ${tu} insgesamt ab?`,
        `${$(`${c.fx}(t) = ${rhsTex(f, "dec", "t")}`)}; ${$(`${c.fx}(${t}) = ${texNum(A)}\\ \\text{${yu}} - ${texNum(rr)}\\ \\text{${yu}/${tu}} \\cdot ${t}\\ \\text{${tu}} = ${texNum(y)}\\ \\text{${yu}}`)}`,
        [wl("m und b", `Am Anfang: b = ${fmt(A)} ${c.yu}. Pro Einheit ${fmt(rr)} ${c.yu} weniger: m = −${fmt(rr)} ${c.yu}/${tu}.`, `${c.fx}(t) = ${rhsTex(f, "dec", "t")}`), wl("Vorhersage", "Ich setze t ein.", `${c.fx}(${t}) = -${texNum(rr)}\\ \\text{${yu}/${tu}} \\cdot ${t}\\ \\text{${tu}} + ${texNum(A)}\\ \\text{${yu}} = ${texNum(y)}\\ \\text{${yu}}`)]), ...(![rr, r(rr * t)].some((v) => [A, -rr, y].some((w) => Math.abs(w - v) < 1e-9)) ? { hintRetry: `In ${t} ${tu} nimmt der Wert um ${fmt(rr)} · ${t} = ${fmt(r(rr * t))} ${c.yu} ab.` } : {}) }],
    };
  }
  // Stufe 3: zwei Messwerte
  const A = pick(rng, c.A), rr = pick(rng, c.r);
  const tEnd = A / rr;
  const [t1, t2] = retry(() => { const a = randInt(rng, 1, Math.floor(tEnd / 2)), b = randInt(rng, a + 1, Math.floor(tEnd) - 1); return b > a ? [a, b] : null; });
  const y1 = r(A - rr * t1), y2 = r(A - rr * t2);
  const f = lin(-rr, A);
  const tu = c.tu, yu = c.yu.replace("%", "\\%");
  const opts = shuffle(rng, [c.meaningB, c.meaningM, `der Wert nach ${t1} ${c.tu}`, c.key === "mensa" ? "die Anzahl der Essen, nach denen nichts mehr übrig ist" : "der Zeitpunkt, an dem nichts mehr übrig ist"]);
  return {
    context: "sach: " + c.key,
    steps: [{ ...step("Bestimme aus den beiden Messwerten die Funktionsgleichung und deute b.",
      [text(`${c.key === "kerze" ? "Eine Kerze brennt gleichmäßig ab." : c.key === "tank" ? "Ein Traktor verbraucht gleichmäßig Diesel." : c.key === "akku" ? "Ein Tablet-Akku entlädt sich gleichmäßig." : c.key === "pool" ? "Aus einem Planschbecken wird gleichmäßig Wasser abgelassen." : c.key === "mensa" ? "Von einer Mensakarte wird für jedes Essen gleich viel abgebucht." : "Ein Heißluftballon sinkt gleichmäßig."} Nach ${t1} ${c.tu} sind es noch ${fmt(y1)} ${c.yu}, nach ${t2} ${c.tu} noch ${fmt(y2)} ${c.yu}.`),
        coefFields(f, { lhs: `${c.fx}(t)`, v: "t", mMistakes: [mk(rr, "Der Wert nimmt ab – die Steigung ist negativ.", undefined, "steigung.vorzeichen"), mk(r(y2 - y1), "Teile noch durch den Zeitunterschied.", "Zwischen den Messungen liegen mehrere Einheiten – m ist die Änderung pro Einheit.", "rate.nicht-geteilt")], bMistakes: [mk(y1, "Das ist der Wert nach der ersten Messung, nicht am Anfang (t = 0).", "b ist der Wert bei t = 0. Rechne von der ersten Messung zurück.", "sach.anfang")] }),
        text("b bedeutet ", sel(opts, opts.indexOf(c.meaningB), opts.map((o, i) => (o === c.meaningB ? null : { option: i, message: o === c.meaningM ? "Das beschreibt m, die Änderung pro Einheit." : "b ist der Wert zum Zeitpunkt t = 0." })).filter((z): z is { option: number; message: string } => !!z)), ".")],
      `Zwischen ${t1} und ${t2} ${tu} sinkt der Wert von ${fmt(y1)} auf ${fmt(y2)} ${c.yu}. Um wie viel?`,
      `m = (${fmt(y2)} ${c.yu} − ${fmt(y1)} ${c.yu}) : (${t2} ${tu} − ${t1} ${tu}) = ${fmt(-rr)} ${c.yu}/${tu}; b = ${fmt(y1)} ${c.yu} + ${fmt(rr)} ${c.yu}/${tu} · ${t1} ${tu} = ${fmt(A)} ${c.yu}`,
      [wl("Steigung", "Änderung des Werts geteilt durch die Zeit dazwischen.", `m = \\frac{${texNum(y2)} - ${texNum(y1)}}{${t2} - ${t1}} = ${texNum(-rr)}\\ \\text{${yu}/${tu}}`),
        wl("b durch Einsetzen", "Ich setze den ersten Messwert ein.", `${texNum(y1)}\\ \\text{${yu}} = ${texNum(-rr)}\\ \\text{${yu}/${tu}} \\cdot ${t1}\\ \\text{${tu}} + b \\;\\Rightarrow\\; b = ${texNum(A)}\\ \\text{${yu}}`),
        wl("Deuten", `b = ${fmt(A)} ist ${c.meaningB}.`)]), hintRetry: `Der Wert sinkt von ${fmt(y1)} auf ${fmt(y2)} ${c.yu}, also um ${fmt(r(y1 - y2))} ${c.yu}. Teile durch ${fmt(t2 - t1)} ${tu}.` }],
  };
}

// linfkt-fehler ------------------------------------------------------------------

function linFehler(level: Level, rng: Rng): Draft {
  const who = pick(rng, NAMES);
  let f: Lin, wrong: Lin, w: Win = WIN6, extra: Partial<Coord> = {}, what = "";
  if (level === 1) {
    f = retry(() => { const g = lin(pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 0.5, -0.5, 1.5, -1.5]), pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 0.5, -0.5])); return !eqQ(g.m, g.b) && gridPoints(g, WIN6).length >= 2 && gridPoints({ m: g.b, b: g.m }, WIN6).length >= 1 ? g : null; });
    wrong = { m: f.b, b: f.m }; what = "m und b sind vertauscht.";
  } else if (level === 2) {
    f = retry(() => { const g = lin(pick(rng, [-4, -3, -2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3, 4]), randInt(rng, -5, 5)); return gridPoints(g, WIN6).length >= 3 ? g : null; });
    wrong = { m: neg(f.m), b: f.b }; what = "Das Vorzeichen der Steigung ist falsch.";
  } else {
    const yScale = coin(rng);
    if (yScale) {
      const k = pick(rng, [1, -1, 2, -2, 3, -3, 0.5, -0.5]); f = lin(2 * k, 2 * randInt(rng, -4, 4));
      w = { xMin: -5, xMax: 5, yMin: -12, yMax: 12, yStep: 2, yLabelEvery: 4 } as Win; extra = { yLabelEvery: 4 };
      wrong = { m: Q(k), b: f.b }; what = "Die Kästchen wurden gezählt, aber auf der y-Achse ist ein Kästchen 2 Einheiten.";
    } else {
      const k = pick(rng, [1, -1, 2, -2, 3, -3, 4]); f = { m: Q(k, 2), b: Q(randInt(rng, -4, 4)) };
      w = { xMin: -10, xMax: 10, yMin: -6, yMax: 6, xStep: 2 }; extra = { xLabelEvery: 4 };
      wrong = { m: Q(k), b: f.b }; what = "Die Kästchen wurden gezählt, aber auf der x-Achse ist ein Kästchen 2 Einheiten.";
    }
  }
  const correct = coin(rng, 0.3);
  if (correct) wrong = f;
  const c = coord(w, { graphs: [{ fn: fnOf(f), label: "f" }], ...extra });
  const s1 = { ...step(`${who} hat zum Graphen eine Gleichung aufgeschrieben. Prüfe sie.`,
    [c, { t: "math", tex: `\\text{Vorschlag: } ${lineTex(wrong)}` }, text("Die Gleichung ", sel(["stimmt", "stimmt nicht"], correct ? 0 : 1, [{ option: correct ? 1 : 0, message: correct ? "Prüfe m und b noch einmal am Graphen – beide passen." : "Prüfe am Graphen: Wo schneidet er die y-Achse, und wie steil ist er wirklich?", ...(correct ? {} : { why: what }) }]), ".")],
    level === 3
      ? `Auf der x-Achse ist ein Kästchen ${fmt(w.xStep ?? 1)} ${(w.xStep ?? 1) === 1 ? "Einheit" : "Einheiten"} wert, auf der y-Achse ${fmt(w.yStep ?? 1)}. Prüfe den Vorschlag damit.`
      : "Vergleiche den b-Wert im Vorschlag mit dem Schnittpunkt an der y-Achse. Geh dann vom Schnittpunkt 1 nach rechts und zähle, wie viele Kästchen der Graph nach oben oder unten geht.",
    correct ? "Die Gleichung stimmt." : what,
    [wl("Am Graphen ablesen", `Der Graph schneidet die y-Achse bei ${fmt(val(f.b))} und hat die Steigung ${qText(f.m)}.`), wl("Vergleichen", correct ? "Der Vorschlag passt." : what)]), hintRetry: level === 3 ? `Im Vorschlag steht m = ${qText(wrong.m)}. Zähle beim Graphen 1 Kästchen nach rechts und vergleiche.` : `Im Vorschlag steht b = ${fmt(val(wrong.b))}. Geh auf der y-Achse zu dieser Höhe: Liegt der Graph dort?` };
  // Korrekturschritt immer mit, aber nur nach „stimmt nicht“ (showIf) – sonst verrät die Schrittzahl das Urteil
  const fromProposal = (v: number, why?: string) => (correct ? [] : [mk(v, "Das ist der Wert aus dem Vorschlag – prüfe am Graphen nach.", why, "fehler.uebernommen")]);
  const s2 = step("Gib die richtige Gleichung an.", [c, coefFields(f, { mMistakes: [...fromProposal(val(wrong.m), level === 3 ? "Beim Zählen der Kästchen musst du die Achsenschritte beachten." : undefined), ...mMistakes(f)], bMistakes: [...fromProposal(val(wrong.b)), ...bMistakes(f)] })],
    level === 3
      ? (w.yStep ?? 1) > 1
        ? `Ein Kästchen nach oben zählt ${fmt(w.yStep ?? 1)} Einheiten. Rechne damit die Höhe des Steigungsdreiecks aus.`
        : `Ein Kästchen nach rechts zählt ${fmt(w.xStep ?? 1)} Einheiten. Rechne damit die Breite des Steigungsdreiecks aus.`
      : "Lies am Graphen: Wo schneidet er die y-Achse? Geh von dort 1 nach rechts: Wie viele Kästchen geht er nach oben oder unten?",
    $(lineTex(f)),
    [wl("b", `Schnittpunkt mit der y-Achse: b = ${fmt(val(f.b))}.`), wl("m", level === 3 ? `In Achsenwerten: m = ${qText(f.m)}.` : `Steigungsdreieck: m = ${qText(f.m)}.`, lineTex(f))]);
  return { steps: [s1, { ...s2, showIf: { step: 0, equals: [1] } }] };
}

// ===========================================================================
// 4.4 Nullstellen

// linnull-ablesen ----------------------------------------------------------------

function nullAblesen(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level <= 2) {
    const f = retry(() => {
      const m = dq(pick(rng, level === 1 ? [-4, -3, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 3, 4] : [-4, -2, -1, -0.5, 0.5, 1, 2, 4]));
      const x0 = level === 1 ? dq(nz(rng, -5, 5)) : dq(nz(rng, -5, 4) + 0.5);
      const g: Lin = { m, b: neg(mul(m, x0)) };
      return Math.abs(val(g.b)) <= 6 && isDec(g.b) && !eqQ(x0, g.b) ? g : null;
    });
    const x0 = zeroOf(f);
    return {
      steps: [step("Lies die Nullstelle der Funktion ab.",
        [coord(WIN6, { graphs: [{ fn: fnOf(f), label: name }] }), text("Nullstelle: x = ", qGap(x0, [mk(val(f.b), "Das ist der Schnittpunkt mit der y-Achse. Die Nullstelle liegt auf der x-Achse.", "An der Nullstelle ist der Funktionswert 0 – der Graph schneidet dort die x-Achse.", "null.y-achse"), mk(val(neg(x0)), "Links vom Ursprung sind die x-Werte negativ.", undefined, "null.vorzeichen")], { tolerance: 0.2 }))],
        `Der Graph schneidet die x-Achse zwischen ${fmt(WIN6.xMin)} und ${fmt(WIN6.xMax)}. An welcher Stelle ist der y-Wert 0?`,
        `Der Graph schneidet die x-Achse bei x = ${fmt(val(x0))}.`,
        [wl("x-Achse", "An der Nullstelle ist f(x) = 0: Dort schneidet der Graph die x-Achse."), wl("Ablesen", `Der Schnittpunkt liegt bei x = ${fmt(val(x0))}.`)])],
    };
  }
  const f = retry(() => { const m = pick(rng, [Q(3), Q(-3), Q(3, 2), Q(-3, 2), Q(4, 3), Q(-4, 3), Q(2, 3), Q(-2, 3), Q(3, 4), Q(-3, 4), Q(4), Q(-4), Q(5, 2), Q(-5, 3)]); const b = Q(nz(rng, -6, 6)); const g = { m, b }; const z = zeroOf(g); const v = val(z); return Math.abs(v) <= 5.5 && Math.abs(v * 2 - Math.round(v * 2)) > 0.1 ? g : null; });
  const x0 = zeroOf(f);
  const s1 = step("Lies die Nullstelle ungefähr ab.",
    [coord(WIN6, { graphs: [{ fn: fnOf(f), label: name }] }), text("x ≈ ", num(Math.round(val(x0) * 10) / 10, { tolerance: 0.3, mistakes: [mk(val(f.b), "Das ist der Schnittpunkt mit der y-Achse.", undefined, "null.y-achse")] }))],
    `Die Nullstelle liegt zwischen zwei Gitterlinien. Schätze im Bereich von ${fmt(WIN6.xMin)} bis ${fmt(WIN6.xMax)} auf eine Nachkommastelle.`,
    `Etwa x ≈ ${fmt(Math.round(val(x0) * 10) / 10)}.`,
    [wl("x-Achse", "Ich suche den Schnittpunkt des Graphen mit der x-Achse."), wl("Schätzen", `Er liegt zwischen ${fmt(Math.floor(val(x0)))} und ${fmt(Math.floor(val(x0)) + 1)}, etwa bei ${fmt(Math.round(val(x0) * 10) / 10)}.`)]);
  const s2 = { ...step("Berechne die Nullstelle genau und vergleiche.",
    [{ t: "math", tex: lineTex(f, `${name}(x)`, "frac") }, mathOf(["x = ", { frac: x0 }])],
    `Setze ${name}(x) = 0: ${$(`${rhsTex(f, "frac")} = 0`)}. Was rechnest du zuerst?`,
    `${$(`${rhsTex(f, "frac")} = 0 \\Rightarrow x = ${qTex(x0, "frac")}`)} ≈ ${fmt(Math.round(val(x0) * 100) / 100)}`,
    [wl("Ansatz", "Die Nullstelle ist die Lösung von f(x) = 0.", `${rhsTex(f, "frac")} = 0`), wl("Lösen", "Zahl auf die andere Seite, dann durch m teilen.", chainTex([{ l: mxTex(f.m, "frac"), r: qTex(neg(f.b)), cmd: [":", qTexP(f.m, "frac")] }, { l: "x", r: qTex(x0, "frac") }]).tex)]), hintRetry: `Setze ${name}(x) = 0: ${$(rhsTex(f, "frac"))} = 0. Nach dem Umstellen steht ${$(mxTex(f.m, "frac"))} = ${$(qTex(neg(f.b)))}.` };
  return { steps: [s1, s2] };
}

// linnull-berechnen --------------------------------------------------------------

function nullBerechnen(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level <= 2) {
    const f = retry(() => {
      if (level === 1) { const a = randInt(rng, 2, 9), z = nz(rng, -12, 12); return (z > 0 || coin(rng, 0.4)) && a * Math.abs(z) <= 60 ? lin(a, -a * z) : null; }
      const m = dq(-pick(rng, [0.5, 1.5, 2.5, 0.2, 4, 0.4, 1.2])); const z = dq(nz(rng, -12, 12) / (coin(rng) ? 1 : 2)); const g: Lin = { m, b: neg(mul(m, z)) }; return isDec(g.b) && places(g.b)! <= 1 && Math.abs(val(g.b)) <= 20 ? g : null;
    });
    const x0 = zeroOf(f), mb = neg(f.b);
    const rows = [
      { l: rhsTex(f), r: "0", cmd: [f.b.n < 0 ? "+" : "-", qTex(Q(Math.abs(f.b.n), f.b.d))] as [string, string] },
      { l: mxTex(f.m), r: qGap(mb, [mk(val(f.b), `Rechne auf beiden Seiten ${f.b.n < 0 ? "+" : "−"}${fmt(Math.abs(val(f.b)))}: ${qText(f.m)}x = ${qText(mb)}.`, `Die Gleichung bleibt gleichwertig, wenn du auf beiden Seiten dieselbe Zahl ${f.b.n < 0 ? "addierst" : "subtrahierst"}.`, "null.vorzeichen")]), cmd: [":", qTexP(f.m)] as [string, string] },
      { l: "x", r: qGap(x0, [mk(val(div(f.b, f.m)), "Prüfe die Vorzeichen beim Teilen.", undefined, "null.vorzeichen"), mk(val(mul(mb, f.m)), "Teilen, nicht multiplizieren.", undefined, "null.mal")].filter((x) => Number.isFinite(x.value) && isDec(dq(x.value)))) },
    ];
    return {
      steps: [{ ...step("Berechne die Nullstelle.",
        [{ t: "math", tex: lineTex(f, `${name}(x)`) }, chainTex(rows)],
        `Die Nullstelle ist die Lösung von ${name}(x) = 0. Rechne auf beiden Seiten dieselbe Zahl und teile dann durch die Zahl vor dem x.`,
        `x = ${fmt(val(x0))}. Probe: ${name}(${fmt(val(x0))}) = ${fmt(val(f.m))} · ${fmtP(val(x0))} ${f.b.n < 0 ? "−" : "+"} ${fmt(Math.abs(val(f.b)))} = 0`,
        [wl("Ansatz", "An der Nullstelle ist f(x) = 0.", `${rhsTex(f)} = 0`),
          wl("Umformen", "Dieselbe Zahl auf beiden Seiten abziehen, dann durch m teilen.", chainTex([{ l: rhsTex(f), r: "0", cmd: rows[0].cmd }, { l: mxTex(f.m), r: qTex(mb), cmd: rows[1].cmd }, { l: "x", r: qTex(x0) }]).tex),
          wl("Probe", "Ich setze die Lösung ein.", `${name}(${qTex(x0)}) = ${qTex(f.m)} \\cdot ${qTexP(x0)} ${f.b.n < 0 ? "-" : "+"} ${qTex(Q(Math.abs(f.b.n), f.b.d))} = 0`)] ) }],
    };
  }
  const constant = coin(rng, 0.3);
  if (constant) {
    const c = nz(rng, -9, 9);
    return {
      steps: [step("Wie viele Nullstellen hat die Funktion?",
        [{ t: "math", tex: `${name}(x) = ${c}` }, text("Die Funktion hat ", sel(["keine Nullstelle", "genau eine Nullstelle", "unendlich viele Nullstellen"], 0, [{ option: 1, message: `Probiere: Kann ${fmt(c)} = 0 werden?`, why: `Der Funktionswert ist immer ${fmt(c)} – egal, was man für x einsetzt.`, code: "null.konstant" }, { option: 2, message: "Unendlich viele gäbe es nur bei f(x) = 0." }]), ".")],
        "Setze f(x) = 0. Kann die Gleichung für irgendein x stimmen?",
        `${fmt(c)} = 0 ist nie wahr: keine Nullstelle. Der Graph ist eine waagerechte Gerade, die die x-Achse nie schneidet.`,
        [wl("Ansatz", "f(x) = 0 setzen.", `${c} = 0`), wl("Deuten", "Diese Aussage ist für kein x wahr – der Graph ist parallel zur x-Achse.")]),
        // wie bei m ≠ 0 ein zweiter Schritt (nur nach „genau eine Nullstelle“, hier also nie) – die Schrittzahl verrät nichts
        { ...step("Wie verläuft der Graph?", [text("Der Graph ist ", sel(["waagerecht", "steigend", "fallend"], 0), ".")], "Der Funktionswert ist immer gleich.", "Waagerecht: parallel zur x-Achse.", [wl("Deuten", `Der Funktionswert ist immer ${fmt(c)}.`)]), showIf: { step: 0, equals: [1] } }],
    };
  }
  const f = retry(() => { const m = rFracQ(rng, [3, 4, 5, 6, 7], 1.2); const b = Q(nz(rng, -6, 6)); const g = { m, b }; return !isInt(zeroOf(g)) ? g : null; });
  const x0 = zeroOf(f);
  const s1 = step("Wie viele Nullstellen hat die Funktion?",
    [{ t: "math", tex: lineTex(f, `${name}(x)`, "frac") }, text("Die Funktion hat ", sel(["keine Nullstelle", "genau eine Nullstelle", "unendlich viele Nullstellen"], 1, [{ option: 0, message: "Die Steigung ist nicht 0 – dann schneidet die Gerade die x-Achse." }, { option: 2, message: "Unendlich viele gäbe es nur bei f(x) = 0." }]), ".")],
    "Ist die Steigung 0 oder nicht?",
    "m ≠ 0: Die Gerade ist nicht waagerecht und schneidet die x-Achse genau einmal.",
    [wl("Steigung", `m = ${qText(f.m)} ≠ 0.`), wl("Deuten", "Eine nicht waagerechte Gerade schneidet die x-Achse genau einmal.")]);
  const s2 = { ...step("Berechne die Nullstelle als Bruch.",
    [{ t: "math", tex: lineTex(f, `${name}(x)`, "frac") }, mathOf(["x = ", { frac: x0 }])],
    `Setze ${name}(x) = 0: ${$(`${rhsTex(f, "frac")} = 0`)}. Bringe zuerst die ${fmt(Math.abs(val(f.b)))} weg; womit multiplizierst du dann?`,
    `${$(`${rhsTex(f, "frac")} = 0 \\Rightarrow ${mxTex(f.m, "frac")} = ${qTex(neg(f.b))} \\Rightarrow x = ${qTex(x0, "frac")}`)}`,
    [wl("Ansatz", "An der Nullstelle ist f(x) = 0.", `${rhsTex(f, "frac")} = 0`),
      wl("Umformen", "Dieselbe Zahl auf beiden Seiten abziehen, dann mit dem Kehrwert von m multiplizieren.", chainTex([{ l: rhsTex(f, "frac"), r: "0", cmd: [f.b.n < 0 ? "+" : "-", qTex(Q(Math.abs(f.b.n)))] }, { l: mxTex(f.m, "frac"), r: qTex(neg(f.b)), cmd: ["\\cdot", qTexP(div(Q(1), f.m), "frac")] }, { l: "x", r: qTex(x0, "frac") }]).tex)]), hintRetry: `Setze ${name}(x) = 0: ${$(rhsTex(f, "frac"))} = 0. Nach dem Umstellen steht ${$(mxTex(f.m, "frac"))} = ${$(qTex(neg(f.b)))}.` };
  return { steps: [s1, { ...s2, showIf: { step: 0, equals: [1] } }] };
}

// linnull-achsen -----------------------------------------------------------------

function nullAchsen(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  let f: Lin, shown: string, note = "", hint = "";
  if (level === 1) { f = retry(() => { const m = nz(rng, -6, 6), z = nz(rng, -9, 9); const g = lin(m, -m * z); return Math.abs(val(g.b)) <= 30 ? g : null; }); shown = lineTex(f, `${name}(x)`); }
  else if (level === 2) { f = retry(() => { const m = pick(rng, [2, -2, 4, -4, 5, -5, 2.5, -2.5, 0.4, -0.4]); const b = nz(rng, -12, 12); const g = lin(m, b); const z = zeroOf(g); return isDec(z) && !isInt(z) && places(z)! <= 2 ? g : null; }); shown = lineTex(f, `${name}(x)`); }
  else {
    const kind = pick(rng, [0, 0, 0, 1, 1, 1, 2]);
    if (kind === 2) { f = lin(nz(rng, -5, 5), 0); shown = `y ${f.m.n < 0 ? "+" : "-"} ${mxTex(Q(Math.abs(f.m.n)))} = 0`; note = "Stelle zuerst nach y um. Dann x = 0 bzw. y = 0 einsetzen."; hint = `In ${$(shown)} steht y noch nicht allein. Welche Zahl bringst du auf die rechte Seite?`; }
    else {
      const a = pick(rng, [1, 2, 3, 4, 5, -1, -2, -3, -4]), c = nz(rng, -12, 12);
      // a·x + y = c  bzw.  a·x + y − c = 0  →  y = −a·x + c
      f = lin(-a, c);
      shown = kind === 0 ? `${mxTex(Q(a))} + y ${c < 0 ? "+" : "-"} ${Math.abs(c)} = 0` : `${mxTex(Q(a))} + y = ${c}`;
      note = "Stelle zuerst nach y um.";
      hint = `In ${$(shown)} steht y noch nicht allein. Welchen Term bringst du auf die rechte Seite?`;
      if (!isDec(zeroOf(f))) return nullAchsen(3, rng);
    }
  }
  const z = f.m.n === 0 ? Q(0) : zeroOf(f);
  const zeroEq = level === 3 ? "y = 0" : `${name}(x) = 0`;
  const content: Content[] = [{ t: "math", tex: shown },
    mathOf(["S_y\\left(", qGap(Q(0), [mk(val(f.b), "Auf der y-Achse ist der x-Wert 0.", undefined, "achsen.vertauscht")]), " \\mid ", qGap(f.b, [mk(0, "Der y-Wert ist b, der Wert bei x = 0.", undefined, "achsen.vertauscht"), mk(val(z), "Das ist die Nullstelle. Auf der y-Achse ist x = 0 – setze ein.", undefined, "achsen.vertauscht")]), "\\right) \\qquad N\\left(", qGap(z, [mk(val(neg(z)), `Prüfe das Vorzeichen: ${zeroEq} lösen.`, undefined, "null.vorzeichen"), mk(val(f.b), `Das ist der y-Achsenabschnitt. Die Nullstelle ist die Lösung von ${zeroEq}.`, undefined, "null.y-achse")]), " \\mid ", qGap(Q(0), [mk(val(z), "Auf der x-Achse ist der y-Wert 0.", undefined, "achsen.vertauscht")]), "\\right)"])];
  return {
    steps: [step("Gib die Schnittpunkte mit der y-Achse und mit der x-Achse an.", content,
      hint || `Mit der y-Achse: x = 0 einsetzen. Mit der x-Achse: ${name}(x) = 0 setzen und nach x auflösen.`,
      `${note ? `${$(`y = ${rhsTex(f)}`)}; ` : ""}S_y(0 | ${fmt(val(f.b))}), N(${fmt(val(z))} | 0)`,
      [...(note && level === 3 && f.b.n !== 0 ? [wl("Nach y umstellen", "Alles außer y auf die rechte Seite.", `y = ${rhsTex(f)}`)] : []),
        wl("y-Achse", "Auf der y-Achse ist x = 0.", `${level === 3 ? "x = 0: \\; y" : `${name}(0)`} = ${qTex(f.b)} \\;\\Rightarrow\\; S_y(0 \\mid ${qTex(f.b)})`),
        wl("x-Achse", "Auf der x-Achse ist y = 0.", f.m.n === 0 || f.b.n === 0 ? `${rhsTex(f)} = 0 \\;\\Rightarrow\\; x = ${qTex(z)}` : `${rhsTex(f)} = 0 \\;\\Rightarrow\\; x = ${qTex(z)} \\;\\Rightarrow\\; N(${qTex(z)} \\mid 0)`)])],
  };
}

// linnull-stelle-zu-wert ---------------------------------------------------------

function nullStelleZuWert(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level <= 2) {
    const [f, c, x] = retry(() => {
      const g = lin(level === 1 ? pick(rng, [1, 2, 3, -1, -2, 0.5]) : pick(rng, [-3, -2, -1, -0.5, 1, 2, 1.5]), randInt(rng, -4, 4));
      const xv = nz(rng, -5, 5); const cv = atN(g, xv);
      return Number.isInteger(cv) && Math.abs(cv) <= 6 && (level === 1 ? cv > 0 : cv < 0) && cv !== val(g.b) ? [g, cv, xv] as [Lin, number, number] : null;
    });
    const retrySafe = [val(f.b), val(f.m), val(sub(Q(c), f.b))].every((v) => Math.abs(Math.abs(v) - Math.abs(x)) > 1e-9);
    const retryText = f.b.n !== 0 && Math.abs(val(f.m)) !== 1 && retrySafe
      ? `Setze ${name}(x) = ${fmt(c)}: ${$(rhsTex(f))} = ${fmt(c)}. Bringe ${fmt(val(f.b))} auf die andere Seite: Dann steht ${$(mxTex(f.m))} = ${fmt(val(sub(Q(c), f.b)))}.`
      : null;
    return {
      steps: [{ ...step(`Bestimme die Stelle x, an der die Funktion den Wert ${fmt(c)} hat.`,
        [{ t: "math", tex: `${lineTex(f, `${name}(x)`)}, \\qquad ${name}(x) = ${texNum(c)}` }, coord(WIN6, { graphs: [{ fn: fnOf(f), label: name }], hlines: [{ y: c, color: "coral", label: `y = ${fmt(c)}` }] }),
          text("x = ", num(x, { mistakes: [mk(atN(f, c), `Du hast ${fmt(c)} für x eingesetzt. Gesucht ist das x, für das ${name}(x) = ${fmt(c)} ist.`, "Hier ist der Funktionswert gegeben, nicht die Stelle – gleichsetzen und nach x auflösen.", "stelle.eingesetzt"), mk((c + val(f.b)) / val(f.m), "Prüfe das Vorzeichen: Ziehe b auf beiden Seiten ab.", undefined, "null.vorzeichen")] }))],
        `Setze ${name}(x) = ${fmt(c)}. Lies am Graphen ab, wo die Koralle-Linie den Graphen trifft, oder löse die Gleichung.`,
        `${$(`${rhsTex(f)} = ${texNum(c)} \\Rightarrow x = ${x}`)}`,
        [wl("Grafisch", `Der Graph schneidet die Linie y = ${fmt(c)} bei x = ${fmt(x)}.`),
          wl("Rechnerisch", "Gleichsetzen und nach x auflösen.", chainTex([{ l: rhsTex(f), r: texNum(c), cmd: f.b.n === 0 ? undefined : [f.b.n < 0 ? "+" : "-", qTex(Q(Math.abs(f.b.n), f.b.d))] }, ...(f.b.n === 0 || Math.abs(val(f.m)) === 1 ? [] : [{ l: mxTex(f.m), r: qTex(sub(Q(c), f.b)), cmd: [":", qTexP(f.m)] as [string, string] }]), { l: "x", r: texNum(x) }]).tex)]), ...(retryText ? { hintRetry: retryText } : {}) }],
    };
  }
  const [f, c] = retry(() => { const g: Lin = { m: pick(rng, [Q(3), Q(-3), Q(3, 2), Q(-2, 3), Q(4, 3), Q(-4)]), b: Q(randInt(rng, -3, 3)) }; const cv = nz(rng, -5, 5); const xv = div(sub(Q(cv), g.b), g.m); const v = val(xv); return Math.abs(v) <= 5.5 && !isInt(mul(xv, Q(2))) ? [g, cv] as [Lin, number] : null; });
  const x = div(sub(Q(c), f.b), f.m);
  const s1 = step(`Lies ungefähr ab, an welcher Stelle die Funktion den Wert ${fmt(c)} hat.`,
    [coord(WIN6, { graphs: [{ fn: fnOf(f), label: name }], hlines: [{ y: c, color: "coral", label: `y = ${fmt(c)}` }] }), text("x ≈ ", num(Math.round(val(x) * 10) / 10, { tolerance: 0.3 }))],
    `Die Koralle-Linie liegt bei y = ${fmt(c)}: Wo schneidet sie den Graphen? Schätze auf eine Nachkommastelle.`,
    `Etwa x ≈ ${fmt(Math.round(val(x) * 10) / 10)}.`,
    [wl("Schnittstelle", `Ich suche, wo der Graph die Linie y = ${fmt(c)} schneidet.`), wl("Schätzen", `Zwischen ${fmt(Math.floor(val(x)))} und ${fmt(Math.floor(val(x)) + 1)}, etwa bei ${fmt(Math.round(val(x) * 10) / 10)}.`)]);
  const retrySafe = ![val(f.b), f.m.n, f.m.d, val(sub(Q(c), f.b))].some((v) => [x.n, x.d].some((w) => Math.abs(Math.abs(v) - Math.abs(w)) < 1e-9));
  const retryText = f.b.n !== 0 && retrySafe
    ? `Setze ${name}(x) = ${fmt(c)}: ${$(rhsTex(f, "frac"))} = ${fmt(c)}. Bringe ${fmt(val(f.b))} auf die andere Seite: Dann steht ${$(mxTex(f.m, "frac"))} = ${fmt(val(sub(Q(c), f.b)))}.`
    : null;
  const s2 = { ...step("Berechne die Stelle genau als Bruch.",
    [{ t: "math", tex: `${lineTex(f, `${name}(x)`, "frac")}, \\qquad ${name}(x) = ${c}` }, mathOf(["x = ", { frac: x }])],
    `Setze ${name}(x) = ${fmt(c)}. Welche Zahl bringst du auf die andere Seite?`,
    `${$(`x = ${qTex(x, "frac")}`)} ≈ ${fmt(Math.round(val(x) * 100) / 100)} – passt zum abgelesenen Wert.`,
    [wl("Gleichsetzen", `${name}(x) = ${fmt(c)}`, `${rhsTex(f, "frac")} = ${c}`), wl("Lösen", "Dieselbe Zahl auf beiden Seiten abziehen, dann durch m teilen.", chainTex([{ l: mxTex(f.m, "frac"), r: qTex(sub(Q(c), f.b)), cmd: [":", qTexP(f.m, "frac")] }, { l: "x", r: qTex(x, "frac") }]).tex)]), ...(retryText ? { hintRetry: retryText } : {}) };
  return { steps: [s1, s2] };
}

// linnull-parameter --------------------------------------------------------------

function nullParameter(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level === 1) {
    const m = nz(rng, -6, 6), x0 = nz(rng, -9, 9);
    const f = lin(m, -m * x0);
    return {
      steps: [step(`Bestimme b so, dass die Funktion die Nullstelle ${fmt(x0)} hat.`,
        [mathOf([`${name}(x) = ${mxTex(Q(m))} + `, qGap(f.b, [mk(m * x0, "Prüfe das Vorzeichen: f(x0) muss 0 ergeben.", "Setze die Nullstelle ein: m · x0 + b = 0, also b = −m · x0.", "null.vorzeichen"), mk(x0, "Das ist die Nullstelle selbst. Gesucht ist b.", undefined, "param.nullstelle")])])],
        `An der Nullstelle ist ${name}(${fmt(x0)}) = 0. Setze ein und löse nach b auf.`,
        `${fmt(m)} · ${fmtP(x0)} + b = 0 ⇒ b = ${fmt(-m * x0)}`,
        [wl("Einsetzen", "Die Nullstelle erfüllt f(x) = 0.", `${texNum(m)} \\cdot ${qTexP(Q(x0))} + b = 0`), wl("Nach b auflösen", "Ich subtrahiere das Produkt auf beiden Seiten.", `${texNum(m * x0)} + b = 0 \\;\\Rightarrow\\; b = ${texNum(-m * x0)}`)])],
    };
  }
  if (level === 2) {
    const [b, x0] = retry(() => { const bv = nz(rng, -12, 12), xv = nz(rng, -8, 8); const q = Q(-bv, xv); return isDec(q) && places(q)! <= 1 && Math.abs(val(q)) <= 6 ? [bv, xv] : null; });
    const m = Q(-b, x0);
    const retryText = Math.abs(x0) !== 1
      ? `Allein steht dann m · ${fmtP(x0)} = ${fmt(-b)}. Teile nun durch ${fmtP(x0)}.`
      : null;
    return {
      steps: [{ ...step(`Bestimme m so, dass die Funktion die Nullstelle ${fmt(x0)} hat.`,
        [mathOf([`${name}(x) = `, qGap(m, [mk(val(neg(m)), "Prüfe das Vorzeichen: m · x0 + b muss 0 ergeben.", undefined, "null.vorzeichen"), mk(x0 / -b, `Du hast ${fmt(x0)} durch ${fmt(-b)} geteilt; richtig ist m = −b : x0 = ${fmt(-b)} : ${fmtP(x0)}.`, undefined, "param.kehrwert")]), ` \\,x ${b < 0 ? "-" : "+"} ${Math.abs(b)}`])],
        `Setze die Nullstelle ein: m · ${fmtP(x0)} ${b < 0 ? "−" : "+"} ${Math.abs(b)} = 0. Löse nach m auf.`,
        `m · ${fmtP(x0)} = ${fmt(-b)} ⇒ m = ${fmt(val(m))}`,
        [wl("Einsetzen", "An der Nullstelle ist f(x) = 0.", `m \\cdot ${qTexP(Q(x0))} ${b < 0 ? "-" : "+"} ${Math.abs(b)} = 0`), wl("Nach m auflösen", `Dieselbe Zahl auf beiden Seiten abziehen, dann durch ${fmt(x0)} teilen.`, chainTex([{ l: `${texNum(x0)}m`, r: texNum(-b), cmd: [":", qTexP(Q(x0))] }, { l: "m", r: qTex(m) }]).tex)]), ...(retryText ? { hintRetry: retryText } : {}) }],
    };
  }
  const [x0, b] = retry(() => { const xv = nz(rng, -8, 8), bv = nz(rng, -8, 8); return !isInt(Q(-bv, xv)) ? [xv, bv] : null; });
  const f: Lin = { m: Q(-b, x0), b: Q(b) };
  return {
    steps: [{ ...step("Bestimme die Funktion, deren Graph die Achsen in den beiden Punkten schneidet.",
      [{ t: "math", tex: `${ptTex("N", x0, 0)}, \\qquad ${ptTex("S_y", 0, b)}` }, coefFields(f, { lhs: `${name}(x)`, mMode: "frac", bMistakes: [mk(x0, "Das ist die Nullstelle. b ist der Schnittpunkt mit der y-Achse.", undefined, "achsen.vertauscht"), mk(-b, "Prüfe das Vorzeichen von b.", undefined, "b.vorzeichen")] })],
      `Der Graph schneidet die y-Achse bei S_y(0 | ${fmt(b)}). Wie viel ändert sich y von dort bis N(${fmt(x0)} | 0)?`,
      `b = ${fmt(b)}; m = (${fmt(b)} − 0) : (0 − ${fmtP(x0)}) = ${$(qTex(f.m, "frac"))}`,
      [wl("b", `Der Graph schneidet die y-Achse bei ${fmt(b)}: b = ${fmt(b)}.`), wl("m", "Von N nach S_y: Höhenunterschied durch Längenunterschied.", `m = \\frac{${b} - 0}{0 - ${qTexP(Q(x0))}} = ${qTex(f.m, "frac")}`), wl("Gleichung", "Beides einsetzen.", lineMixed(f, `${name}(x)`))]), ...(![Math.abs(b), Math.abs(x0)].some((v) => [b, f.m.n, f.m.d].some((w) => Math.abs(w - v) < 1e-9)) ? { hintRetry: `Von N nach S_y geht es ${fmt(Math.abs(x0))} nach ${x0 < 0 ? "rechts" : "links"} und ${fmt(Math.abs(b))} nach ${b < 0 ? "unten" : "oben"}. Teile die Änderung von y durch die Änderung von x und achte auf das Vorzeichen.` } : { hintRetry: `Gehe von N nach S_y und achte darauf, ob y dabei steigt oder fällt und ob x größer oder kleiner wird. Teile dann die Änderung von y durch die Änderung von x.` }) }],
  };
}

// linnull-sachkontext ------------------------------------------------------------

const NULL_MEAN: Record<string, { zero: string; wrong: string[]; unitT: string }> = {
  kerze: { zero: "Zeitpunkt, an dem die Kerze abgebrannt ist", wrong: ["Höhe der Kerze am Anfang", "Zeit, in der die Kerze 1 cm kürzer wird", "Höhe der Kerze nach einer Stunde"], unitT: "h" },
  tank: { zero: "Zeitpunkt, an dem der Tank leer ist", wrong: ["Tankinhalt am Anfang", "Verbrauch pro Stunde", "Zeit, bis der Tank halb leer ist"], unitT: "h" },
  akku: { zero: "Zeitpunkt, an dem der Akku leer ist", wrong: ["Ladestand am Anfang", "Verlust pro Stunde", "Zeit, bis der Akku halb leer ist"], unitT: "h" },
  pool: { zero: "Zeitpunkt, an dem das Becken leer ist", wrong: ["Wasserstand am Anfang", "Abnahme pro Minute", "Zeit, bis der Wasserstand halb so hoch ist"], unitT: "min" },
  mensa: { zero: "Anzahl der Essen, nach denen das Guthaben aufgebraucht ist", wrong: ["Guthaben am Anfang", "Preis pro Essen", "Guthaben nach dem ersten Essen"], unitT: "Essen" },
  ballon: { zero: "Zeitpunkt, an dem der Ballon landet", wrong: ["Höhe am Anfang", "Sinkgeschwindigkeit", "Höhe nach einer Minute"], unitT: "min" },
};
const DOWNLOAD: AbnahmeCtx = { key: "download", text: (A, r) => `Beim Herunterladen eines Spiels fehlen noch ${A} MB. Pro Sekunde kommen ${r} MB dazu.`, fx: "R", tu: "s", yu: "MB", A: [240, 300, 360, 480, 600], r: [12, 15, 20, 24, 30], meaningB: "die fehlende Datenmenge am Anfang", meaningM: "die Datenmenge pro Sekunde" };
NULL_MEAN.download = { zero: "Zeitpunkt, an dem der Download fertig ist", wrong: ["fehlende Datenmenge am Anfang", "geladene Datenmenge pro Sekunde", "Zeit, bis die Hälfte geladen ist"], unitT: "s" };

function nullSach(level: Level, rng: Rng): Draft {
  const c = pick(rng, [...ABNAHME, DOWNLOAD]);
  const [A, rr] = retry(() => { const a = pick(rng, c.A), q = pick(rng, c.r); const z = a / q; return Math.abs(z * (c.key === "mensa" ? 1 : 2) - Math.round(z * (c.key === "mensa" ? 1 : 2))) < 1e-9 && z >= 3 ? [a, q] : null; });
  const f = lin(-rr, A);
  const z = A / rr;
  const M = NULL_MEAN[c.key];
  const opts = shuffle(rng, [M.zero, ...M.wrong]);
  const tu = c.tu === "Essen" ? "Essen" : c.tu;
  const zeroGap = num(z, { unit: tu, mistakes: [mk(r(A * rr), "Teilen, nicht multiplizieren.", "Die Nullstelle ist die Lösung von −m · t + b = 0, also t = b : m.", "null.mal"), mk(r(rr / A), "Umgekehrt geteilt: Anfangswert geteilt durch Abnahme pro Einheit.", undefined, "null.kehrwert"), mk(-z, "Eine Zeit ist hier positiv – prüfe die Vorzeichen.", undefined, "null.vorzeichen")] });
  const meaning = text("Die Nullstelle gibt an: ", sel(opts, opts.indexOf(M.zero), opts.map((o, i) => (o === M.zero ? null : { option: i, message: "An der Nullstelle ist der Funktionswert 0 – was ist dann gerade passiert?" })).filter((x): x is { option: number; message: string } => !!x)), ".");
  const yu = c.yu.replace("%", "\\%");
  const worked = [wl("Ansatz", "An der Nullstelle ist der Funktionswert 0.", `${rhsTex(f, "dec", "t")} = 0`),
    wl("Lösen", "Auf beiden Seiten dieselbe Zahl rechnen, dann teilen.", chainTex([{ l: `${texNum(-rr)}\\ \\text{${yu}/${tu}} \\cdot t`, r: `${texNum(-A)}\\ \\text{${yu}}`, cmd: [":", `\\left(${texNum(-rr)}\\right)`] }, { l: "t", r: `${texNum(z)}\\ \\text{${tu}}` }]).tex),
    wl("Deuten", `Nach ${fmt(z)} ${tu}: ${M.zero}.`)];
  // Kerze mit Höhe und Abbrand pro Stunde, Zeitpfeil ohne Zahlen (F091) – der Zeitpunkt des Abbrennens bleibt offen
  const scene: Content[] = c.key === "kerze" ? [keyless(candle({ height: `${fmt(A)} cm`, burn: `${fmt(rr)} cm pro Stunde`, time: true }))] : [];
  if (level === 1) {
    return {
      context: "sach: " + c.key,
      steps: [{ ...step("Berechne die Nullstelle und deute sie.",
        [text(c.text(fmt(A), fmt(rr))), ...scene, { t: "math", tex: `${c.fx}(t) = ${rhsTex(f, "dec", "t")} \\qquad (t \\text{ in ${tu}, } ${c.fx}(t) \\text{ in ${yu}})` }, text("Nullstelle: ¤t¤ = ", zeroGap), meaning],
        "Setze die Funktion gleich 0 und löse nach t auf.",
        `${$(`t = ${texNum(A)}\\ \\text{${yu}} : ${texNum(rr)}\\ \\text{${yu}/${tu}} = ${texNum(z)}\\ \\text{${tu}}`)}; ${M.zero}.`, worked), hintRetry: `Setze ${c.fx}(t) = 0. Ziehe ${fmt(A)} auf beiden Seiten ab: Dann steht ${fmt(-rr)} · t = ${fmt(-A)}.` }],
    };
  }
  if (level === 2) {
    return {
      context: "sach: " + c.key,
      steps: [step("Stell die Funktionsgleichung auf, berechne die Nullstelle und deute sie.",
        [text(c.text(fmt(A), fmt(rr))), ...scene, text(`${tu === "Essen" ? "t: Anzahl der Essen" : `t: Zeit in ${tu}`}, ${c.fx}(t) in ${c.yu}`),
          coefFields(f, { lhs: `${c.fx}(t)`, v: "t", mMistakes: [mk(rr, "Der Wert nimmt ab – die Steigung ist negativ.", undefined, "steigung.vorzeichen"), mk(A, "Das ist der Anfangswert – er ist b.", undefined, "mb.vertauscht")], bMistakes: [mk(rr, "Das ist die Änderung pro Einheit – sie ist m.", undefined, "mb.vertauscht")] }),
          text("Nullstelle: ¤t¤ = ", zeroGap), meaning],
        "Anfangswert = b, Abnahme pro Einheit = m (negativ). Dann Funktion gleich 0 setzen.",
        `${$(`${c.fx}(t) = ${rhsTex(f, "dec", "t")}`)}; Nullstelle t = ${fmt(z)} ${tu}: ${M.zero}.`,
        [wl("Modell", `b = ${fmt(A)} (Anfangswert), m = ${fmt(-rr)} (Abnahme).`, `${c.fx}(t) = ${rhsTex(f, "dec", "t")}`), ...worked])],
    };
  }
  const t1 = retry(() => { const v = randInt(rng, 1, Math.floor(z) - 1); return v; });
  const y1 = r(A - rr * t1);
  const retrySafe = Math.abs(rr - z) > 1e-9 && Math.abs(rr * t1 - A) > 1e-9 && Math.abs(rr * t1 - z) > 1e-9;
  const start = c.key === "download" ? `Nach ${t1} s fehlen noch ${fmt(y1)} MB. Pro Sekunde kommen ${fmt(rr)} MB dazu.`
    : c.key === "mensa" ? `Nach ${t1} Essen sind noch ${fmt(y1)} € auf der Mensakarte. Jedes Essen kostet ${fmt(rr)} €.`
      : "";
  const intro = c.key === "download" || c.key === "mensa" ? start
    : c.key === "kerze" ? `Eine Kerze brennt pro Stunde ${fmt(rr)} cm herunter. Nach ${t1} h ist sie noch ${fmt(y1)} cm hoch.`
      : c.key === "tank" ? `Ein Traktor verbraucht pro Stunde ${fmt(rr)} Liter. Nach ${t1} h sind noch ${fmt(y1)} Liter im Tank.`
        : c.key === "akku" ? `Ein Tablet-Akku verliert ${fmt(rr)} % pro Stunde. Nach ${t1} h ist er noch zu ${fmt(y1)} % geladen.`
          : c.key === "pool" ? `Aus einem Planschbecken werden pro Minute ${fmt(rr)} cm Wasser abgelassen. Nach ${t1} min steht das Wasser noch ${fmt(y1)} cm hoch.`
            : `Ein Heißluftballon sinkt gleichmäßig ${fmt(rr)} m pro Minute. ${t1} min nach Beginn des Sinkflugs ist er noch ${fmt(y1)} m hoch.`;
  return {
    context: "sach: " + c.key,
    steps: [{ ...step("Rechne den Anfangswert zurück, stell die Gleichung auf und bestimme die Nullstelle.",
      [text(intro), text(`${tu === "Essen" ? "t: Anzahl der Essen" : `t: Zeit in ${tu} ab Beginn`}, ${c.fx}(t) in ${c.yu}`),
        coefFields(f, { lhs: `${c.fx}(t)`, v: "t", mMistakes: [mk(rr, "Der Wert nimmt ab – die Steigung ist negativ.", undefined, "steigung.vorzeichen")], bMistakes: [mk(y1, `Das ist der Wert nach ${t1} ${tu}, nicht bei t = 0.`, "b ist der Wert am Anfang. Rechne zurück: Vorher war es mehr.", "sach.anfang"), mk(r(y1 - rr * t1), "Zurückrechnen heißt: Vorher war es mehr – addieren.", undefined, "sach.anfang-minus")] }),
        text("Nullstelle: ¤t¤ = ", zeroGap)],
      `b ist der Wert zu Beginn, bei t = 0. Bis t = ${t1} ist der Wert um ${fmt(rr)} · ${t1} gesunken: War er am Anfang größer oder kleiner als ${fmt(y1)}?`,
      `b = ${fmt(y1)} + ${fmt(rr)} · ${t1} = ${fmt(A)}; ${$(`${c.fx}(t) = ${rhsTex(f, "dec", "t")}`)}; Nullstelle t = ${fmt(z)} ${tu}.`,
      [wl("Zurückrechnen", `In ${t1} ${tu} hat der Wert um ${fmt(rr * t1)} abgenommen.`, `b = ${texNum(y1)} + ${texNum(rr)} \\cdot ${t1} = ${texNum(A)}`), ...worked.slice(0, 2)]), ...(retrySafe ? { hintRetry: `In ${t1} ${tu} hat der Wert um ${fmt(rr)} · ${t1} = ${fmt(r(rr * t1))} abgenommen.` } : {}) }],
  };
}

// linschnitt-geraden -------------------------------------------------------------

function schnitt(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [f, g, S] = retry(() => {
      const sx = randInt(rng, -4, 4), sy = randInt(rng, -4, 4);
      const [m1, m2] = sample(rng, [-2, -1, -0.5, 0.5, 1, 2, 3, -3], 2);
      const a = lin(m1, sy - m1 * sx), b = lin(m2, sy - m2 * sx);
      return isInt(a.b) && isInt(b.b) && Math.abs(val(a.b)) <= 6 && Math.abs(val(b.b)) <= 6 ? [a, b, [sx, sy] as Pt] : null;
    });
    return {
      steps: [step("Setze den Schnittpunkt S der beiden Geraden.",
        [coord(WIN6, { graphs: [{ fn: fnOf(f), label: "f" }, { fn: fnOf(g), label: "g", color: "coral" }], place: [{ gap: "gridpoint", label: "S", answer: S, mistakes: S[0] !== S[1] && Math.abs(S[1]) <= 6 && Math.abs(S[0]) <= 6 ? [{ at: [S[1], S[0]], message: "x und y vertauscht? Der Schnittpunkt liegt auf beiden Geraden." }] : [] }] })],
        `Die Geraden kreuzen sich im Bereich von x = ${fmt(WIN6.xMin)} bis x = ${fmt(WIN6.xMax)}. Zähle vom Ursprung aus die Kästchen bis zur Kreuzung.`,
        `S(${fmt(S[0])} | ${fmt(S[1])})`,
        [wl("Kreuzung", "Ich suche die Stelle, an der sich die Geraden treffen."), wl("Ablesen", `Sie treffen sich bei S(${fmt(S[0])} | ${fmt(S[1])}).`)])],
    };
  }
  if (level === 2) {
    const [f, g, sx, sy] = retry(() => {
      const x = dq(nz(rng, -8, 8) / (coin(rng, 0.3) ? 2 : 1));
      const [m1, m2] = sample(rng, [-3, -2, -1, 1, 2, 3, 4, 0.5].map(dq), 2);
      const y = dq(randInt(rng, -8, 8));
      const a: Lin = { m: m1, b: sub(y, mul(m1, x)) }, b: Lin = { m: m2, b: sub(y, mul(m2, x)) };
      return isDec(a.b) && isDec(b.b) && Math.abs(val(a.b)) <= 12 && Math.abs(val(b.b)) <= 12 && a.b.n !== 0 && b.b.n !== 0 ? [a, b, x, y] as [Lin, Lin, Q, Q] : null;
    });
    const dm = sub(f.m, g.m), db = sub(g.b, f.b);
    const retryText = Math.abs(val(dm)) !== 1 && ![val(dm), val(db)].some((v) => Math.abs(Math.abs(v) - Math.abs(val(sx))) < 1e-9 || Math.abs(Math.abs(v) - Math.abs(val(sy))) < 1e-9)
      ? `Setze gleich: ${$(rhsTex(f))} = ${$(rhsTex(g))}. Bringe die x-Glieder auf eine Seite: ${fmt(val(dm))}x = ${fmt(val(db))}.`
      : null;
    return {
      steps: [{ ...step("Berechne den Schnittpunkt der beiden Geraden durch Gleichsetzen.",
        [{ t: "math", tex: `${lineTex(f)} \\qquad ${lineTex(g, "g(x)")}` },
          mathOf(["S\\left(", qGap(sx, [mk(val(sy), "x und y vertauscht.", undefined, "achsen.vertauscht")]), " \\mid ", qGap(sy, [mk(val(sx), "Setze das x in eine der Gleichungen ein, um y zu bekommen.", undefined, "achsen.vertauscht")]), "\\right)"])],
        `Setze ${$(rhsTex(f))} und ${$(rhsTex(g))} gleich. Welche x-Glieder bringst du auf eine Seite?`,
        `${$(`${rhsTex(f)} = ${rhsTex(g)} \\Rightarrow x = ${qTex(sx)}`)}; y = f(${fmt(val(sx))}) = ${fmt(val(sy))}`,
        [wl("Gleichsetzen", "Im Schnittpunkt haben beide Funktionen denselben Wert.", `${rhsTex(f)} = ${rhsTex(g)}`),
          wl("Nach x auflösen", "x-Glieder auf eine Seite, Zahlen auf die andere.", chainTex([{ l: mxTex(dm), r: qTex(db), cmd: [":", qTexP(dm)] }, { l: "x", r: qTex(sx) }]).tex),
          wl("y berechnen", "Ich setze x in f ein.", `f(${qTex(sx)}) = ${qTex(f.m)} \\cdot ${qTexP(sx)} ${f.b.n < 0 ? "-" : "+"} ${qTex(Q(Math.abs(f.b.n), f.b.d))} = ${qTex(sy)}`)]), ...(retryText ? { hintRetry: retryText } : {}) }],
    };
  }
  const kind = pick(rng, [0, 0, 0, 1, 1, 2]);
  const OPTS = ["genau einen Schnittpunkt", "keinen Schnittpunkt", "unendlich viele gemeinsame Punkte"];
  let f: Lin, g: Lin, gTex: string, gDiv: number | null = null;
  if (kind === 0) {
    [f, g] = retry(() => { const a = lin(nz(rng, -4, 4), nz(rng, -6, 6)), b = lin(nz(rng, -4, 4), nz(rng, -6, 6)); if (eqQ(a.m, b.m)) return null; const x = div(sub(b.b, a.b), sub(a.m, b.m)); const y = at(a, x); return !isInt(x) && !isInt(y) && x.d <= 9 && y.d <= 9 ? [a, b] : null; });
    gTex = lineTex(g, "g(x)");
  } else if (kind === 1) {
    f = lin(nz(rng, -4, 4), nz(rng, -6, 6)); g = { m: f.m, b: add(f.b, Q(nz(rng, -4, 4))) };
    const k = pick(rng, [2, 3]);
    if (coin(rng)) gTex = lineTex(g, "g(x)");
    else { gDiv = k; gTex = `${k}y = ${rhsTex({ m: mul(g.m, Q(k)), b: mul(g.b, Q(k)) })}`; }
  } else {
    f = lin(nz(rng, -4, 4), nz(rng, -6, 6)); g = f;
    const d = nz(rng, -3, 3);
    gTex = `g(x) = ${qTex(f.m)}(x ${d < 0 ? "+" : "-"} ${Math.abs(d)}) ${val(add(f.b, mul(f.m, Q(d)))) < 0 ? "-" : "+"} ${qTex(Q(Math.abs(val(add(f.b, mul(f.m, Q(d)))))))}`.replace("g(x) = 1(", "g(x) = (").replace("g(x) = -1(", "g(x) = -(");
  }
  const s1 = { ...step("Wie viele gemeinsame Punkte haben die beiden Geraden?",
    [{ t: "math", tex: `${lineTex(f)} \\qquad ${gTex}` }, text("Die Geraden haben ", sel(OPTS, kind, OPTS.map((_, i) => (i === kind ? null : { option: i, message: i === 0 ? "Vergleiche die Steigungen: Sind sie gleich, verlaufen die Geraden parallel oder aufeinander." : i === 1 ? (kind === 0 ? "Die Steigungen sind verschieden – dann schneiden sich die Geraden." : "Multipliziere die Klammer aus: Ist es vielleicht dieselbe Gerade?") : "Stell beide Gleichungen in die Form y = mx + b: Sind m und b gleich?" })).filter((x): x is { option: number; message: string } => !!x)), ".")],
    kind === 0
      ? `Die Steigungen in ${$(lineTex(f))} und ${$(gTex)} sind verschieden. Wie verlaufen die beiden Geraden dann zueinander?`
      : kind === 1
        ? gDiv !== null
          ? `In ${$(gTex)} steht y noch nicht allein. Wie bringst du die Gleichung in die Form y = m · x + b?`
          : `Vergleiche m und b von ${$(lineTex(f))} und ${$(gTex)}. Sind beide gleich oder nur eines?`
        : `Multipliziere in ${$(gTex)} die Klammer aus. Welche Steigung und welches b bekommst du?`,
    kind === 0 ? "Die Steigungen sind verschieden: genau ein Schnittpunkt." : kind === 1 ? "Gleiche Steigung, verschiedenes b: parallel, kein Schnittpunkt." : "Ausmultipliziert ist es dieselbe Gerade: unendlich viele gemeinsame Punkte.",
    [wl("Normalform", "Ich bringe g in die Form y = mx + b.", lineTex(g, "g(x)")), wl("Vergleichen", kind === 0 ? `m_f = ${qText(f.m)}, m_g = ${qText(g.m)}: verschieden.` : kind === 1 ? `Gleiches m = ${qText(f.m)}, aber b ist verschieden.` : "m und b sind gleich – es ist dieselbe Gerade.")]), ...(kind === 0 ? { hintRetry: `Verschiedene Steigungen: Die Geraden sind nicht parallel. Was folgt daraus für gemeinsame Punkte?` } : {}) };
  // zweiter Schritt nur bei „genau einen Schnittpunkt“ (showIf); sonst ein nie gezeigter Schritt – die Schrittzahl verrät nichts
  const onlyOne = { step: 0, equals: [0] };
  if (kind !== 0) return { steps: [s1, { ...step("Wie liegen die Geraden zueinander?", [text("Die Geraden ", sel(["schneiden sich", "sind parallel", "sind identisch"], kind), ".")], "Vergleiche die Steigungen der beiden Geraden aus Schritt 1. Sind sie gleich?", kind === 1 ? "Parallel." : "Identisch.", [wl("Vergleichen", kind === 1 ? "Gleiches m, verschiedenes b." : "m und b sind gleich.")]), showIf: onlyOne }] };
  const sx = div(sub(g.b, f.b), sub(f.m, g.m)), sy = at(f, sx);
  const dmL3 = sub(f.m, g.m), dbL3 = sub(g.b, f.b);
  const retrySafeL3 = Math.abs(val(dmL3)) !== 1 && ![sx.n, sx.d, sy.n, sy.d].some((w) => Math.abs(Math.abs(val(dmL3)) - Math.abs(w)) < 1e-9 || Math.abs(Math.abs(val(dbL3)) - Math.abs(w)) < 1e-9);
  const s2 = { ...step("Berechne den Schnittpunkt. Gib die Koordinaten als Brüche an.",
    [{ t: "math", tex: `${lineTex(f)} \\qquad ${lineTex(g, "g(x)")}` }, mathOf(["S\\left(", { frac: sx }, " \\mid ", { frac: sy }, "\\right)"])],
    "Gleichsetzen, nach x auflösen, x in f einsetzen.",
    `${$(`x = ${qTex(sx, "frac")}, \\; y = ${qTex(sy, "frac")}`)}`,
    [wl("Gleichsetzen", "Im Schnittpunkt sind die Funktionswerte gleich.", `${rhsTex(f)} = ${rhsTex(g)}`),
      wl("Nach x auflösen", "x-Glieder links, Zahlen rechts, dann teilen.", chainTex([{ l: mxTex(sub(f.m, g.m)), r: qTex(sub(g.b, f.b)), cmd: [":", qTexP(sub(f.m, g.m))] }, { l: "x", r: qTex(sx, "frac") }]).tex),
      wl("y berechnen", "x in f einsetzen.", `y = ${qTex(f.m)} \\cdot ${qTexP(sx, "frac")} ${f.b.n < 0 ? "-" : "+"} ${Math.abs(f.b.n)} = ${qTex(sy, "frac")}`)]), ...(retrySafeL3 ? { hintRetry: `Bringe die x-Glieder nach links: ${fmt(val(sub(f.m, g.m)))}x = ${fmt(val(sub(g.b, f.b)))}.` } : {}) };
  return { steps: [s1, { ...s2, showIf: onlyOne }] };
}

// ===========================================================================
// Streifzug: Ausgleichsgeraden

interface ScatterCtx { key: string; x: string; y: string; xr: [number, number, number]; yr: [number, number, number] }
/** Achsen [min, max, step] */
const SCATTER_LIN: ScatterCtx[] = [
  { key: "schuhgroesse", x: "Körpergröße in cm", y: "Schuhgröße", xr: [140, 190, 5], yr: [30, 50, 2] },
  { key: "uebung", x: "Übungszeit in h", y: "Punkte im Test", xr: [0, 10, 1], yr: [0, 50, 5] },
  { key: "eis", x: "Temperatur in °C", y: "verkaufte Kugeln Eis", xr: [10, 35, 2.5], yr: [0, 400, 40] },
  { key: "feder", x: "Masse in g", y: "Länge der Feder in cm", xr: [0, 200, 20], yr: [0, 20, 2] },
  { key: "pflanze", x: "Zeit in Tagen", y: "Höhe der Pflanze in cm", xr: [0, 20, 2], yr: [0, 30, 3] },
  { key: "kerze", x: "Brenndauer in h", y: "Höhe der Kerze in cm", xr: [0, 10, 1], yr: [0, 25, 2.5] },
];
const SCATTER_CURVE: ScatterCtx[] = [
  { key: "tee", x: "Zeit in min", y: "Temperatur des Tees in °C", xr: [0, 30, 3], yr: [0, 90, 10] },
  { key: "bremsweg", x: "Geschwindigkeit in km/h", y: "Bremsweg in m", xr: [0, 100, 10], yr: [0, 100, 10] },
  { key: "bakterien", x: "Zeit in h", y: "Anzahl der Bakterien in Tausend", xr: [0, 10, 1], yr: [0, 100, 10] },
];
const SCATTER_NONE: ScatterCtx[] = [
  { key: "hausnummer", x: "Hausnummer", y: "Alter in Jahren", xr: [0, 50, 5], yr: [0, 80, 10] },
  { key: "schuh-note", x: "Schuhgröße", y: "Punkte im Mathetest", xr: [34, 44, 1], yr: [0, 30, 3] },
  { key: "geburtstag", x: "Geburtstag (Tag im Monat)", y: "Körpergröße in cm", xr: [0, 30, 3], yr: [140, 180, 4] },
];

const winOf = (c: ScatterCtx): Win => ({ xMin: c.xr[0], xMax: c.xr[1], xStep: c.xr[2], yMin: c.yr[0], yMax: c.yr[1], yStep: c.yr[2] });
/** Punkte in Kästchen-Koordinaten (0…10) → Achsenwerte, auf 1/10 Kästchen gerundet */
const toAxis = (c: ScatterCtx, [u, v]: Pt): Pt => [r(c.xr[0] + Math.round(u * 10) / 10 * c.xr[2]), r(c.yr[0] + Math.round(v * 10) / 10 * c.yr[2])];
const noise = (rng: Rng, amp: number) => (rng() * 2 - 1) * amp;

function cloudIn(rng: Rng, kind: "lin" | "curve" | "none", n: number, amp: number, rising = true, decay = false): Pt[] {
  const us = Array.from({ length: n }, (_, i) => 0.6 + (8.8 * i) / (n - 1) + noise(rng, 0.3));
  if (kind === "none") return us.map((u) => [u, 1 + rng() * 8]);
  if (kind === "curve") return us.map((u) => [u, Math.min(9.8, Math.max(0.1, (decay ? 8.5 * Math.exp(-u / 3) + 0.8 : 0.1 * u * u + 0.3) + noise(rng, amp * 0.3)))]);
  const m = (rising ? 1 : -1) * (0.5 + rng() * 0.4), b = rising ? 1 + rng() * 1.5 : 9 - rng() * 1.5;
  return us.map((u) => [u, Math.min(9.8, Math.max(0.2, m * u + b + noise(rng, amp)))]);
}

/** Auswahl im Text mit gemischten Optionen; wrong = falsche Option → Rückmeldung */
function mixSel(rng: Rng, right: string, wrong: Record<string, string>) {
  const opts = shuffle(rng, [right, ...Object.keys(wrong)]);
  return sel(opts, opts.indexOf(right), opts.map((o, i) => (o === right ? null : { option: i, message: wrong[o] })).filter((x): x is { option: number; message: string } => !!x));
}

function ausgleichErkennen(level: Level, rng: Rng): Draft {
  const OPTS = ["ungefähr linear", "nicht linear (gekrümmt)", "kein Zusammenhang"];
  if (level <= 2) {
    const kind: "lin" | "curve" | "none" = level === 1 ? (coin(rng) ? "lin" : "curve") : pick(rng, ["lin", "lin", "curve", "none"] as const);
    const c = kind === "lin" ? pick(rng, SCATTER_LIN) : kind === "curve" ? pick(rng, SCATTER_CURVE) : pick(rng, SCATTER_NONE);
    const falling = c.key === "kerze" || c.key === "tee";
    const pts2 = cloudIn(rng, kind, level === 1 ? 8 : 10, level === 1 ? 0.25 : 0.8, !falling, c.key === "tee").map((p) => toAxis(c, p));
    const ans = kind === "lin" ? 0 : kind === "curve" ? 1 : 2;
    return {
      context: "daten: " + c.key,
      steps: [{ ...step("Beschreibe den Zusammenhang der Messwerte.",
        [coord(winOf(c), { dots: pts2, xLabel: c.x, yLabel: c.y }), { t: "choice", options: OPTS, answer: [ans], mistakes: OPTS.map((_, i) => (i === ans ? null : { option: i, message: i === 0 ? (ans === 1 ? "Die Punkte liegen auf einer Kurve – eine Gerade passt nicht gut." : "Die Punkte sind wild verteilt – eine Gerade passt nicht.") : i === 1 ? (ans === 0 ? "Die Punkte streuen, liegen aber insgesamt um eine Gerade." : "Eine Kurve erkennt man auch nicht – die Punkte sind wild verteilt.") : "Es gibt eine klare Tendenz: Wird x größer, ändert sich auch y." })).filter((x): x is { option: number; message: string } => !!x) }],
        `Nimm ein Lineal an die Punkte zwischen x = ${fmt(c.xr[0])} und x = ${fmt(c.xr[1])}. Liegen sie darauf oder auf einem Bogen?`,
        OPTS[ans] + ".",
        [wl("Tendenz", ans === 2 ? "Die Punkte zeigen keine Richtung." : `Mit wachsendem x ${falling || (kind === "curve" && c.key === "tee") ? "fällt" : "wächst"} y.`), wl("Form", ans === 0 ? "Die Punkte liegen um eine gedachte Gerade." : ans === 1 ? "Die Punkte liegen auf einem Bogen – nicht linear." : "Es lässt sich keine Gerade und keine Kurve erkennen.")]), hintRetry: `Der erste Punkt liegt bei (${fmt(pts2[0][0])} | ${fmt(pts2[0][1])}), der letzte bei (${fmt(pts2[pts2.length - 1][0])} | ${fmt(pts2[pts2.length - 1][1])}). Verbinde beide gedanklich und prüfe die Punkte dazwischen.` }],
    };
  }
  // Stufe 3: Ausreißer
  const c = pick(rng, SCATTER_LIN);
  const falling = c.key === "kerze";
  const raw = cloudIn(rng, "lin", 9, 0.35, !falling);
  const oi = randInt(rng, 2, 6);
  raw[oi] = [raw[oi][0], raw[oi][1] > 5 ? raw[oi][1] - 3.5 : raw[oi][1] + 3.5];
  const pts = raw.map((p) => toAxis(c, p));
  const others = sample(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => i !== oi && Math.abs(i - oi) > 1), 2);
  const labelled = shuffle(rng, [oi, ...others]);
  const names = ["A", "B", "C"];
  const outName = names[labelled.indexOf(oi)];
  return {
    context: "daten: " + c.key,
    steps: [{ ...step("Finde den Ausreißer und bewerte die Messreihe.",
      [coord(winOf(c), { dots: pts.filter((_, i) => !labelled.includes(i)), points: labelled.map((i, k) => ({ at: pts[i], label: names[k] })), xLabel: c.x, yLabel: c.y }),
        text("Der Ausreißer ist Punkt ", sel(names, names.indexOf(outName), names.map((n, i) => (n === outName ? null : { option: i, message: "Dieser Punkt liegt nah bei den anderen. Welcher liegt deutlich abseits?" })).filter((x): x is { option: number; message: string } => !!x)), "."),
        text("Ohne ihn ist der Zusammenhang ", mixSel(rng, "ungefähr linear", { "nicht linear": "Die übrigen Punkte liegen um eine Gerade.", "nicht erkennbar": "Die übrigen Punkte zeigen eine klare Tendenz." }), "."),
        text("Beim Legen der Ausgleichsgeraden ", mixSel(rng, "lässt man ihn weg, wenn es ein Messfehler ist", { "muss er genau auf der Geraden liegen": "Eine Gerade durch den Ausreißer würde an den anderen Punkten vorbeigehen.", "zählt er doppelt": "Ein Ausreißer verfälscht die Gerade eher – er zählt nicht mehr." }), ".")],
      `Zeichne eine Gerade durch die meisten Punkte zwischen x = ${fmt(c.xr[0])} und x = ${fmt(c.xr[1])}. Welcher Punkt liegt deutlich daneben?`,
      `Punkt ${outName} liegt weit abseits; die übrigen Punkte liegen ungefähr auf einer Geraden.`,
      [wl("Ausreißer finden", `Punkt ${outName} liegt weit weg von der Geraden, um die die übrigen Punkte liegen.`), wl("Bewerten", "Ist es ein Messfehler, lässt man den Punkt beim Legen der Ausgleichsgeraden weg.")]), hintRetry: "Vergleiche die Steigungen mit Vorzeichen von A nach B, A nach C und B nach C. Zwei Verbindungen weichen von der dritten ab: Welcher Punkt kommt in beiden vor?" }],
  };
}

function ausgleichZeichnen(level: Level, rng: Rng): Draft {
  let c: ScatterCtx, w: Win, base: Lin, xs: number[], tol: number;
  if (level <= 2) {
    c = pick(rng, SCATTER_LIN);
    w = winOf(c);
    const falling = c.key === "kerze";
    // Grundgerade durch zwei Punkte mit ganzzahligen Koordinaten (auf dem Achsenraster)
    const xStep = w.xStep ?? 1, yStep = w.yStep ?? 1;
    const gx = Array.from({ length: 11 }, (_, i) => r(w.xMin + i * xStep)).filter((x) => Number.isInteger(x));
    const xA = gx.find((x) => x >= w.xMin + xStep)!, xB = [...gx].reverse().find((x) => x <= w.xMax - xStep)!;
    const intsIn = (lo: number, hi: number) => Array.from({ length: 11 }, (_, i) => Math.round(w.yMin + i * yStep)).filter((v) => v >= lo && v <= hi);
    const lowY = intsIn(w.yMin + yStep, w.yMin + 3.5 * yStep), highY = intsIn(w.yMin + 6.5 * yStep, w.yMin + 9 * yStep);
    const n = level === 1 ? 5 : 8;
    xs = Array.from({ length: n }, (_, i) => r(w.xMin + (Math.round((1 + (8 * i) / (n - 1)) * 10) / 10) * xStep));
    base = retry(() => {
      const [yA, yB] = falling ? [pick(rng, highY), pick(rng, lowY)] : [pick(rng, lowY), pick(rng, highY)];
      const mAB = Q(Math.round((yB - yA) * 100), Math.round((xB - xA) * 100));
      const g: Lin = { m: mAB, b: sub(Q(yA), mul(mAB, dq(xA))) };
      return [xs[0], xs[n - 1]].every((x) => atN(g, x) >= w.yMin + 0.7 * yStep && atN(g, x) <= w.yMax - 0.7 * yStep) ? g : null;
    });
    tol = (level === 1 ? 0.8 : 1) * (w.yStep ?? 1);
  } else {
    const start = pick(rng, [1990, 1995, 2000, 2004]);
    const ctx = pick(rng, [
      { key: "lebenserwartung", y: "Lebenserwartung in Jahren", y0: 70, ys: 1 },
      { key: "temperatur", y: "Jahresmitteltemperatur in °C", y0: 7, ys: 0.4 },
      { key: "radwege", y: "Radwege in der Stadt in km", y0: 100, ys: 10 },
      { key: "mitglieder", y: "Mitglieder im Sportverein", y0: 200, ys: 20 },
      { key: "kino", y: "Preis einer Kinokarte in €", y0: 6, ys: 0.4 },
      { key: "dorf", y: "Einwohner eines Dorfes", y0: 800, ys: 20 },
    ]);
    c = { key: ctx.key, x: "Jahr", y: ctx.y, xr: [start, start + 20, 2], yr: [ctx.y0, r(ctx.y0 + 10 * ctx.ys), ctx.ys] };
    w = winOf(c);
    // Grundgerade durch zwei Punkte mit ganzzahligen Koordinaten (Jahr, Wert)
    const ints = Array.from({ length: 200 }, (_, i) => ctx.y0 + i).filter((v) => v >= ctx.y0 + ctx.ys && v <= ctx.y0 + 9 * ctx.ys);
    const low = ints.filter((v) => v <= ctx.y0 + 4 * ctx.ys), high = ints.filter((v) => v >= ctx.y0 + 6 * ctx.ys);
    const yA = pick(rng, low), yB = pick(rng, high);
    base = { m: Q(yB - yA, 16), b: sub(Q(yA), mul(Q(yB - yA, 16), Q(start + 2))) };
    xs = Array.from({ length: 9 }, (_, i) => start + 2 + 2 * i);
    tol = Math.max(1, ctx.ys);
  }
  const amp = (level === 1 ? 0.35 : 0.8) * (w.yStep ?? 1);
  const pts = retry(() => {
    const ys = xs.map((x) => r(Math.round((atN(base, x) + noise(rng, amp)) / ((w.yStep ?? 1) / 10)) * ((w.yStep ?? 1) / 10)));
    const n = xs.length, mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
    const sxy = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0), sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
    const mh = sxy / sxx, bh = my - mh * mx;
    const ok = [xs[0], xs[n - 1]].every((x) => Math.abs(mh * x + bh - atN(base, x)) <= tol / 3) && ys.every((y) => y > w.yMin && y < w.yMax);
    return ok ? xs.map((x, i) => [x, ys[i]] as Pt) : null;
  });
  const gap = drawLine(base, undefined, { band: { at: [xs[0], xs[xs.length - 1]], tol } });
  return {
    context: "daten: " + c.key,
    steps: [{ ...step("Leg eine Ausgleichsgerade durch die Punktwolke.",
      [coord(w, { dots: pts, xLabel: c.x, yLabel: c.y, draw: [gap] })],
      `Die Punkte liegen zwischen x = ${fmt(c.xr[0])} und x = ${fmt(c.xr[1])}. Leg das Lineal so, dass oben und unten etwa gleich viele Punkte liegen.`,
      "Die Gerade verläuft mitten durch die Punktwolke.",
      [wl("Richtung", "Ich schaue, ob die Punkte steigen oder fallen, und lege das Lineal in diese Richtung."), wl("Ausgleichen", "Ich verschiebe die Gerade so, dass die Punkte auf beiden Seiten etwa gleich weit weg liegen.")]), hintRetry: `Der erste Punkt liegt bei (${fmt(pts[0][0])} | ${fmt(pts[0][1])}), der letzte bei (${fmt(pts[pts.length - 1][0])} | ${fmt(pts[pts.length - 1][1])}). Vergleiche ihre Höhen und die Lage der Punkte dazwischen.` }],
  };
}

function ausgleichGleichung(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const w = level === 1 ? { xMin: 0, xMax: 10, yMin: 0, yMax: 10 } : { xMin: 10, xMax: 30, xStep: 2, yMin: 0, yMax: 50, yStep: 5 } as Win;
    const f = retry(() => {
      if (level === 1) { const m = pick(rng, [0.5, 1, 1.5, 2, -0.5, -1, 0.25, 0.75].map(dq)); const b = Q(m.n > 0 ? randInt(rng, 0, 3) : randInt(rng, 7, 10)); const g = { m, b }; return gridPoints(g, w).length >= 3 && atN(g, 10) >= 0 && atN(g, 10) <= 10 ? g : null; }
      const m = pick(rng, [1.5, 2, 2.5, 1, 0.5, -1.5, -2, -2.5, -1].map(dq)); const y10 = Q(m.n > 0 ? 5 * randInt(rng, 0, 3) : 5 * randInt(rng, 7, 10)); const g = { m, b: sub(y10, mul(m, Q(10))) }; const y30 = atN(g, 30); return y30 >= 0 && y30 <= 50 && isInt(g.b) ? g : null;
    });
    const xs = Array.from({ length: 8 }, (_, i) => r(w.xMin + ((w.xMax - w.xMin) * (i + 0.5)) / 8));
    const pts = xs.map((x) => [x, Math.round((atN(f, x) + noise(rng, (w.yStep ?? 1) * 0.6)) * 10) / 10] as Pt);
    const rising = f.m.n > 0;
    const labels = level === 1
      ? pick(rng, rising ? [["Zeit in min", "Füllhöhe beim Einlassen in cm"], ["Zeit in h", "Weg in km"], ["Anzahl der Runden", "Punkte"], ["Zeit in Wochen", "Höhe der Pflanze in cm"]] : [["Zeit in min", "Füllhöhe beim Ablassen in cm"], ["Zeit in h", "Tankinhalt in l"], ["Zeit in h", "Kerzenhöhe in cm"]])
      : pick(rng, rising ? [["Temperatur in °C", "Besucher im Freibad in Hundert"], ["Zeit in min", "Wassertemperatur beim Erwärmen in °C"], ["Zeit in s", "zurückgelegter Weg in m"]] : [["Zeit in min", "Wassertemperatur beim Abkühlen in °C"], ["Tag im Monat", "Wasserstand im Stausee in cm"], ["Zeit in min", "Füllstand beim Ablassen in l"]]);
    const tolB = level === 1 ? 0.2 : 1.5;
    const gp = gridPoints(f, w).filter(([x, y]) => x !== 0 && ![x, y].some((v) => Math.abs(v - val(f.m)) < 1e-9 || Math.abs(v - val(f.b)) < 1e-9));
    const pair = (() => {
      for (let i = 0; i < gp.length; i++) for (let j = i + 1; j < gp.length; j++) {
        const dy = gp[j][1] - gp[i][1];
        if (Math.abs(gp[j][0] - gp[i][0]) > 1 && Math.abs(dy - val(f.m)) > 1e-9 && Math.abs(dy - val(f.b)) > 1e-9) return [gp[i], gp[j]] as Pt[];
      }
      return null;
    })();
    const retryText = pair
      ? `Die Gerade geht durch (${fmt(pair[0][0])} | ${fmt(pair[0][1])}) und (${fmt(pair[1][0])} | ${fmt(pair[1][1])}). Von x = ${fmt(pair[0][0])} bis x = ${fmt(pair[1][0])} ändert sich y um ${fmt(pair[1][1] - pair[0][1])}.`
      : null;
    return {
      context: "daten: " + labels[1],
      steps: [{ ...step("Bestimme die Gleichung der eingezeichneten Ausgleichsgeraden.",
        [coord(w, { dots: pts, graphs: [{ fn: fnOf(f), label: "f", color: "coral" }], xLabel: labels[0], yLabel: labels[1] }), coefFields(f, { mMistakes: [], bMistakes: [] })].map((node) => (node.t === "math" ? mathOf(["f(x) = ", num(val(f.m), { tolerance: 0.05, mistakes: mMistakes(f).filter((x) => Math.abs(x.value - val(f.m)) > 0.05) }), " \\,x + ", num(val(f.b), { tolerance: tolB, mistakes: bMistakes(f).filter((x) => Math.abs(x.value - val(f.b)) > tolB) })]) : node)),
        level === 1
          ? `Die y-Achse geht von ${fmt(w.yMin)} bis ${fmt(w.yMax)}. Such zwei Gitterpunkte auf der Geraden und vergleiche ihre Höhen.`
          : `Die x-Achse geht von ${fmt(w.xMin)} bis ${fmt(w.xMax)}. Nimm zwei Gitterpunkte der Geraden: Wie groß ist der Höhenunterschied?`,
        `${$(lineTex(f))}`,
        level === 1
          ? [wl("b ablesen", `Die Gerade schneidet die y-Achse bei ${fmt(val(f.b))}.`), wl("m", "Aus zwei Gitterpunkten: Höhenunterschied durch Längenunterschied.", lineTex(f))]
          : [wl("Zwei Punkte", `Die Gerade geht z. B. durch (10 | ${fmt(atN(f, 10))}) und (20 | ${fmt(atN(f, 20))}).`), wl("m", "Höhenunterschied durch Längenunterschied.", `m = \\frac{${texNum(atN(f, 20))} - ${texNum(atN(f, 10))}}{20 - 10} = ${qTex(f.m)}`), wl("b durch Einsetzen", "Ich setze (10 | …) ein.", `${texNum(atN(f, 10))} = ${qTex(f.m)} \\cdot 10 + b \\;\\Rightarrow\\; b = ${qTex(f.b)}`)]), ...(retryText ? { hintRetry: retryText } : {}) }],
    };
  }
  // Stufe 3: Messwerte mit Dezimalzahlen, Taschenrechner
  const c = pick(rng, [
    { key: "feder", x: "Masse in kg", y: "Länge in cm", xs: [0.2, 0.5, 0.8, 1.1, 1.4, 1.7], m: [6.4, 7.5, 8.2], b: [10.5, 12.3, 14.6] },
    { key: "kerze", x: "Zeit in h", y: "Höhe in cm", xs: [0.5, 1.5, 2.5, 3.5, 4.5, 5.5], m: [-1.8, -2.3, -2.6], b: [18.4, 21.2, 24.5] },
    { key: "pflanze", x: "Zeit in Wochen", y: "Höhe in cm", xs: [1, 2, 3, 4, 5, 6], m: [2.7, 3.4, 4.1], b: [1.2, 2.5, 3.8] },
    { key: "laufen", x: "Trainingswochen", y: "Zeit für 1 000 m in min", xs: [1, 2, 3, 4, 5, 6], m: [-0.12, -0.15, -0.18], b: [5.9, 6.2, 6.6] },
  ]);
  const offHalf = (v: number) => Math.abs((Math.abs(v) * 100) % 1 - 0.5) > 0.1;
  const { P2, Q2, mm, bb, m0, b0, i1, i2 } = retry(() => {
    const m0 = pick(rng, c.m), b0 = pick(rng, c.b);
    const i1 = randInt(rng, 0, 1), i2 = randInt(rng, 4, 5);
    const p2: Pt = [c.xs[i1], roundTo(m0 * c.xs[i1] + b0 + noise(rng, Math.abs(m0) * 0.1), 1)];
    const q2: Pt = [c.xs[i2], roundTo(m0 * c.xs[i2] + b0 + noise(rng, Math.abs(m0) * 0.1), 1)];
    const m1 = (q2[1] - p2[1]) / (q2[0] - p2[0]), b1 = p2[1] - m1 * p2[0];
    return offHalf(m1) && offHalf(b1) ? { P2: p2, Q2: q2, mm: m1, bb: b1, m0, b0, i1, i2 } : null;
  });
  const data = c.xs.map((x) => [x, Math.round((m0 * x + b0 + noise(rng, Math.abs(m0) * 0.3)) * 10) / 10] as Pt);
  data[i1] = P2; data[i2] = Q2;
  return {
    context: "daten: " + c.key,
    steps: [{ ...step("Die Ausgleichsgerade geht durch die Messpunkte P und Q. Bestimme ihre Gleichung.",
      [tbl(null, [[[c.x], ...data.map((p) => [fmt(p[0])] as Inline[])], [[c.y], ...data.map((p) => [fmt(p[1])] as Inline[])]], true),
        { t: "math", tex: `${ptTex("P", P2[0], P2[1])}, \\qquad ${ptTex("Q", Q2[0], Q2[1])}` },
        mathOf(["f(x) = ", num(mm, { round: 2, roundSlack: 1, mistakes: [mk(roundTo((Q2[0] - P2[0]) / (Q2[1] - P2[1]), 2), "Umgekehrt: y-Unterschied geteilt durch x-Unterschied.", undefined, "steigung.kehrwert")] }), " \\,x + ", num(bb, { round: 2, roundSlack: 1, mistakes: [mk(roundTo(P2[1] + mm * P2[0], 2), "Prüfe das Vorzeichen: b = y − m · x.", undefined, "b.vorzeichen"), mk(roundTo(P2[1] - roundTo(mm, 2) * P2[0], 2), "Rechne mit dem ungerundeten m weiter – runde erst ganz am Ende.", undefined, "rund.zwischenergebnis", { remark: true })].filter((x) => roundTo(x.value, 2) !== roundTo(bb, 2)) })])],
      `Nimm P(${fmt(P2[0])} | ${fmt(P2[1])}) und Q(${fmt(Q2[0])} | ${fmt(Q2[1])}). Wie viel ändert sich y zwischen ihnen, wie viel x?`,
      `m = (${fmt(Q2[1])} − ${fmtP(P2[1])}) : (${fmt(Q2[0])} − ${fmt(P2[0])}) ≈ ${roundedText(mm, 2).replace("-", "−")}; b = ${fmt(P2[1])} − m · ${fmt(P2[0])} ≈ ${roundedText(bb, 2).replace("-", "−")}`,
      [wl("Steigung", "Mit dem Taschenrechner: Unterschied der y-Werte durch Unterschied der x-Werte.", `m = \\frac{${texNum(Q2[1])} - ${texNum(P2[1])}}{${texNum(Q2[0])} - ${texNum(P2[0])}} \\approx ${texNum(roundTo(mm, 3))}`),
        wl("b", "P einsetzen und nach b auflösen – mit dem ungerundeten m weiterrechnen.", `b = ${texNum(P2[1])} - m \\cdot ${texNum(P2[0])} \\approx ${texNum(roundTo(bb, 2))}`)]), hintRetry: `Δy = ${fmt(Q2[1])} − ${fmtP(P2[1])} = ${fmt(roundTo(Q2[1] - P2[1], 2))}. Δx = ${fmt(Q2[0])} − ${fmt(P2[0])} = ${fmt(roundTo(Q2[0] - P2[0], 2))}.` }],
  };
}

interface PrognoseCtx { key: string; intro: string; fx: string; xl: string; xName: string; xu: string; yu: string; m: number[]; b: number[]; range: [number, number]; far: number[]; farWhy: string }
const PROGNOSE: PrognoseCtx[] = [
  { key: "groesse", intro: "Für Kinder von 4 bis 12 Jahren beschreibt eine Ausgleichsgerade die mittlere Körpergröße:", fx: "g", xl: "Alter in Jahren", xName: "Alter", xu: "Jahre", yu: "cm", m: [6, 6.5, 5.5], b: [76, 78, 80], range: [4, 12], far: [30, 40, 50], farWhy: "Erwachsene wachsen nicht weiter – die Gerade gilt nur für Kinder." },
  { key: "pflanze", intro: "In den ersten drei Wochen (0 bis 21 Tage) beschreibt eine Ausgleichsgerade die Höhe einer Sonnenblume:", fx: "h", xl: "Zeit in Tagen", xName: "Zeit", xu: "Tage", yu: "cm", m: [1.5, 2, 2.5], b: [2, 3, 4], range: [0, 21], far: [200, 300, 365], farWhy: "Nach Monaten wächst die Pflanze nicht mehr gleichmäßig weiter – so hoch wird sie nicht." },
  { key: "lebenserwartung", intro: "Für die Jahre 1990 bis 2020 beschreibt eine Ausgleichsgerade die Lebenserwartung (x = Jahre seit 1990):", fx: "L", xl: "Jahre seit 1990", xName: "Jahre seit 1990", xu: "Jahre", yu: "Jahre", m: [0.2, 0.25, 0.3], b: [75, 76, 77], range: [0, 30], far: [110, 130, 150], farWhy: "So weit außerhalb des Messbereichs ist nicht klar, dass der Trend so weitergeht." },
  { key: "feder", intro: "Für Massen von 0 bis 500 g beschreibt eine Ausgleichsgerade die Länge einer Feder:", fx: "L", xl: "Masse in g", xName: "Masse", xu: "g", yu: "cm", m: [0.02, 0.03, 0.04], b: [8, 10, 12], range: [0, 500], far: [5000, 8000, 10000], farWhy: "Bei so großen Massen wird die Feder überdehnt oder reißt – der lineare Zusammenhang gilt nicht mehr." },
  { key: "sprint", intro: "Für die ersten 10 Trainingswochen beschreibt eine Ausgleichsgerade die Zeit für 400 m:", fx: "t", xl: "Anzahl der Trainingswochen", xName: "Trainingswochen", xu: "Wochen", yu: "s", m: [-0.5, -0.6, -0.8], b: [90, 95, 100], range: [0, 10], far: [100, 120, 150], farWhy: "Man kann nicht beliebig schneller werden – eine so kurze Zeit für 400 m schafft niemand." },
  { key: "temperatur", intro: "Bis 3 km Höhe beschreibt eine Ausgleichsgerade die Lufttemperatur an einem Sommertag:", fx: "T", xl: "Höhe in km", xName: "Höhe", xu: "km", yu: "°C", m: [-6.5, -6, -7], b: [20, 22, 25], range: [0, 3], far: [15, 20, 30], farWhy: "Oberhalb von etwa 11 km sinkt die Temperatur nicht mehr gleichmäßig – die Gerade gilt dort nicht." },
];

function ausgleichPrognose(level: Level, rng: Rng): Draft {
  const c = pick(rng, PROGNOSE);
  const m = pick(rng, c.m), b = pick(rng, c.b);
  const f = lin(m, b);
  const xu = c.key === "lebenserwartung" ? "Jahre" : c.xu;
  const xu1 = xu === "Jahre" ? "Jahr" : xu === "Tage" ? "Tag" : xu === "Wochen" ? "Woche" : xu;
  const yu = c.yu.replace("%", "\\%");
  const mt = `${c.fx}(x) = ${rhsTex(f)} \\qquad (x\\text{: ${c.xl}, } ${c.fx}(x) \\text{ in ${c.yu === "Jahre" ? "Jahren" : c.yu}})`;
  if (level === 1) {
    const x = retry(() => { const v = c.range[0] + Math.round(rng() * (c.range[1] - c.range[0]) * (c.key === "feder" ? 0.02 : 1)) * (c.key === "feder" ? 50 : 1); const y = m * v + b; return v > c.range[0] && v < c.range[1] && isDec(dq(y)) && places(dq(y))! <= 2 ? v : null; });
    const y = r(m * x + b);
    return {
      context: "prognose: " + c.key,
      steps: [{ ...step("Berechne den Wert mit der Ausgleichsgeraden.",
        [text(c.intro), { t: "math", tex: mt }, text(`${c.fx}(${fmt(x)}) = `, num(y, { unit: c.yu, mistakes: [mk(r(m + x + b), "m wird mit x multipliziert.", undefined, "fwert.mal"), mk(r(m * x), "Das b fehlt noch.", undefined, "fwert.b-vergessen")] }))],
        `Setze ${fmt(x)} für x in die Gleichung ein. Was ergibt der Faktor vor x mal ${fmt(x)}?`,
        `${c.fx}(${fmt(x)}) = ${fmt(m)} ${c.yu} pro ${xu1} · ${fmt(x)} ${xu} + ${fmt(b)} ${c.yu} = ${fmt(y)} ${c.yu}`,
        [wl("Einsetzen", `x = ${fmt(x)} liegt im Messbereich.`, `${c.fx}(${texNum(x)}) = ${texNum(m)}\\ \\text{${yu} pro ${xu1}} \\cdot ${texNum(x)}\\ \\text{${xu}} + ${texNum(b)}\\ \\text{${yu}} = ${texNum(y)}\\ \\text{${yu}}`), wl("Ausrechnen", `Ergebnis: ${fmt(y)} ${c.yu}.`)]), hintRetry: `Setze x = ${fmt(x)} ein: ${c.fx}(${fmt(x)}) = ${fmt(m)} · ${fmt(x)}${b < 0 ? " − " : " + "}${fmt(Math.abs(b))}. Rechne das aus.` }],
    };
  }
  if (level === 2) {
    const x = retry(() => { const v = c.range[0] + Math.round(rng() * (c.range[1] - c.range[0]) / (c.key === "feder" ? 50 : 1)) * (c.key === "feder" ? 50 : 1); const y = r(m * v + b); return v > c.range[0] && v < c.range[1] && isDec(dq(y)) && places(dq(y))! <= 1 ? v : null; });
    const y = r(m * x + b);
    return {
      context: "prognose: " + c.key,
      steps: [{ ...step(`Für welchen x-Wert sagt die Ausgleichsgerade ${fmt(y)} ${c.yu} voraus?`,
        [text(c.intro), { t: "math", tex: mt }, text("x = ", num(x, { unit: c.xu, mistakes: [mk(r((y + b) / m), `${b < 0 ? `Addiere ${fmt(Math.abs(b))} auf beiden Seiten` : `Ziehe ${fmt(Math.abs(b))} auf beiden Seiten ab`}: ${fmt(m)}x = ${fmt(r(y - b))}.`, "Subtrahiere b auf beiden Seiten.", "null.vorzeichen"), mk(r(m * y + b), "Hier ist der y-Wert gegeben – setze gleich und löse nach x auf.", undefined, "stelle.eingesetzt")] }))],
        `Setze ${c.fx}(x) = ${fmt(y)} und löse nach x auf.`,
        `${fmt(m)} ${c.yu} pro ${xu1} · x + ${fmt(b)} ${c.yu} = ${fmt(y)} ${c.yu} ⇒ x = ${fmt(x)} ${c.xu}`,
        [wl("Gleichsetzen", "Der Funktionswert ist gegeben.", `${rhsTex(f)} = ${texNum(y)}\\ \\text{${yu}}`), wl("Lösen", `b abziehen, dann durch ${fmt(m)} teilen.`, chainTex([{ l: `${qTex(f.m)}\\ \\text{${yu} pro ${xu1}} \\cdot x`, r: `${texNum(r(y - b))}\\ \\text{${yu}}`, cmd: [":", qTexP(f.m)] }, { l: "x", r: `${texNum(x)}\\ \\text{${c.xu}}` }]).tex)]), hintRetry: `Ziehe ${fmt(b)} auf beiden Seiten ab: Dann steht ${fmt(m)}x = ${fmt(r(y - b))}.` }],
    };
  }
  const far = coin(rng, 0.5);
  const x = far ? pick(rng, c.far) : retry(() => { const v = c.range[0] + Math.round(rng() * (c.range[1] - c.range[0]) / (c.key === "feder" ? 50 : 1)) * (c.key === "feder" ? 50 : 1); return v > c.range[0] && v < c.range[1] ? v : null; });
  const y = r(m * x + b);
  return {
    context: "prognose: " + c.key,
    steps: [{ ...step("Berechne die Vorhersage und beurteile sie.",
      [text(c.intro), { t: "math", tex: mt }, text(`${c.fx}(${fmt(x)}) = `, num(y, { unit: c.yu, mistakes: [mk(r(m * x), "Das b fehlt noch.", undefined, "fwert.b-vergessen")] })),
        text("Diese Vorhersage ist ", sel(["verlässlich", "fragwürdig"], far ? 1 : 0, [{ option: far ? 0 : 1, message: far ? "Liegt der x-Wert noch im Messbereich? Passt das Ergebnis zur Wirklichkeit?" : "Der x-Wert liegt im Messbereich – dort beschreibt die Gerade die Daten gut." }]), ".")],
      `Die Gerade gilt nur für den Messbereich aus der Einleitung. Wo liegt dein x = ${fmt(x)} dazu?`,
      `${c.fx}(${fmt(x)}) = ${fmt(y)} ${c.yu}. ${far ? c.farWhy : "Der x-Wert liegt im Messbereich – verlässlich."}`,
      [wl("Einsetzen", "Ich setze x ein.", `${c.fx}(${texNum(x)}) = ${texNum(m)}\\ \\text{${yu} pro ${xu1}} \\cdot ${texNum(x)}\\ \\text{${xu}} + ${texNum(b)}\\ \\text{${yu}} = ${texNum(y)}\\ \\text{${yu}}`), wl("Beurteilen", far ? `x = ${fmt(x)} liegt weit außerhalb des Messbereichs. ${c.farWhy}` : "Innerhalb des Messbereichs passt die Ausgleichsgerade gut.")]), hintRetry: `Rechne zuerst ${fmt(m)} · ${fmt(x)} = ${fmt(r(m * x))}. Danach kommt ${fmt(b)} dazu.` }],
  };
}

interface RegCtx { key: string; intro: string; x: string; y: string; xs: number[]; m: [number, number]; b: [number, number]; noise: number; unit: string; mMean: string; mWrong: string[]; unitM: string }
const REGRESSION: RegCtx[] = [
  { key: "feder", unit: "cm", intro: "An eine Feder werden gleich schwere Gewichtsstücke gehängt und jeweils ihre Länge gemessen.", x: "Anzahl der Gewichtsstücke", y: "Länge in cm", xs: [1, 2, 3, 4, 5, 6, 7], m: [1.2, 2.4], b: [8, 14], noise: 0.3, mMean: "um wie viele Zentimeter die Feder pro Gewichtsstück länger wird", mWrong: ["wie lang die Feder ohne Gewichtsstück ist", "wie viele Gewichtsstücke man für 1 cm braucht", "wie lang die Feder mit allen Gewichtsstücken ist"], unitM: "cm pro Gewichtsstück" },
  { key: "kerze", unit: "cm", intro: "Die Höhe einer brennenden Kerze wird jede halbe Stunde gemessen.", x: "Zeit in h", y: "Höhe in cm", xs: [0, 0.5, 1, 1.5, 2, 2.5, 3], m: [-3.5, -1.5], b: [18, 25], noise: 0.3, mMean: "um wie viele Zentimeter die Kerze pro Stunde kürzer wird", mWrong: ["wie hoch die Kerze am Anfang war", "wie lange die Kerze insgesamt brennt", "wie hoch die Kerze nach einer Stunde ist"], unitM: "cm pro Stunde" },
  { key: "pflanze", unit: "cm", intro: "Die Höhe einer Bohnenpflanze wird alle zwei Tage gemessen.", x: "Zeit in Tagen", y: "Höhe in cm", xs: [2, 4, 6, 8, 10, 12, 14], m: [1.1, 2.2], b: [0.5, 4], noise: 0.6, mMean: "um wie viele Zentimeter die Pflanze pro Tag wächst", mWrong: ["wie hoch die Pflanze am Anfang war", "wie viele Tage die Pflanze für 1 cm braucht", "wie hoch die Pflanze nach 14 Tagen ist"], unitM: "cm pro Tag" },
  { key: "wasser", unit: "cm", intro: "In einen Eimer läuft Wasser. Der Wasserstand wird jede Minute gemessen.", x: "Zeit in min", y: "Wasserstand in cm", xs: [1, 2, 3, 4, 5, 6, 7], m: [2.5, 4.5], b: [1, 5], noise: 0.4, mMean: "um wie viele Zentimeter der Wasserstand pro Minute steigt", mWrong: ["wie hoch das Wasser am Anfang stand", "wie lange es dauert, bis der Eimer voll ist", "wie hoch das Wasser nach 7 Minuten steht"], unitM: "cm pro Minute" },
  { key: "abkuehlen-berg", unit: "°C", intro: "Bei einer Wanderung im Harz wird in verschiedenen Höhen die Temperatur gemessen.", x: "Höhe in 100 m", y: "Temperatur in °C", xs: [2, 3, 4, 5, 6, 7, 8], m: [-0.8, -0.5], b: [20, 26], noise: 0.3, mMean: "um wie viel Grad es pro 100 m Höhe kälter wird", mWrong: ["wie warm es am Startpunkt ist", "wie hoch der Gipfel ist", "wie warm es auf 800 m Höhe ist"], unitM: "°C pro 100 m" },
];
REGRESSION.push({ key: "akku", unit: "%", intro: "Ein Handy wird geladen. Alle 5 Minuten wird der Ladestand notiert.", x: "Zeit in min", y: "Ladestand in %", xs: [5, 10, 15, 20, 25, 30, 35], m: [1.2, 1.8], b: [8, 20], noise: 0.8, mMean: "um wie viele Prozentpunkte der Ladestand pro Minute steigt", mWrong: ["wie voll der Akku am Anfang war", "wie lange das Laden insgesamt dauert", "wie voll der Akku nach 35 Minuten ist"], unitM: "Prozentpunkte pro Minute" });
const regress = (pts: Pt[]) => {
  const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
  const sxy = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0), sxx = pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
  const m = sxy / sxx; return { m, b: my - m * mx };
};
/** Fehlerwerte weglassen, die auf Zehntel gerundet der Lösung entsprechen (sonst würde die richtige Eingabe als Fehler gemeldet) */
const notRounded = (list: Mistake[], answer: number) => list.filter((x) => Math.round(x.value * 10) !== Math.round(answer * 10));
const nearHalf = (v: number, d: number) => Math.abs((Math.abs(v) * 10 ** d) % 1 - 0.5) < 0.12;

function ausgleichRegression(level: Level, rng: Rng): Draft {
  const c = pick(rng, REGRESSION);
  const n = level === 1 ? 5 : 7;
  const { pts, reg } = retry(() => {
    const m0 = c.m[0] + rng() * (c.m[1] - c.m[0]), b0 = c.b[0] + rng() * (c.b[1] - c.b[0]);
    const xs = c.xs.slice(0, n);
    const p = xs.map((x) => [x, Math.round((m0 * x + b0 + noise(rng, c.noise)) * 10) / 10] as Pt);
    const g = regress(p);
    const xN = c.xs[c.xs.length - 1] + (c.xs[1] - c.xs[0]), yN = g.m * xN + g.b;
    const shownCalc = roundTo(roundTo(roundTo(g.m, 3) * xN + roundTo(g.b, 3), 6), 1);
    return nearHalf(g.m, 1) || nearHalf(g.b, 1) || nearHalf(yN, 1) || shownCalc !== roundTo(yN, 1) ? null : { pts: p, reg: g };
  });
  // Feder mit Gewichtsstücken (F092): Länge und Zuwachs je Stück nur als Wörter – die Steigung ist die Lösung
  // Wertetabelle senkrecht (zwei Spalten), damit alle Messwerte ohne Wischen sichtbar sind; zählt wie die frühere waagerechte
  const flat = tbl(null, [[[c.x], ...pts.map((p) => [fmt(p[0])] as Inline[])], [[c.y], ...pts.map((p) => [fmt(p[1])] as Inline[])]], true);
  const upright = keyLike(tbl([[c.x], [c.y]], pts.map((p) => [[fmt(p[0])], [fmt(p[1])]] as Inline[][])), flat);
  const intro: Content[] = [text(c.intro), ...(c.key === "feder" ? [keyless(springLoad({ weights: 3, length: "Länge", step: "Zuwachs", sample: true }))] : []), upright];
  const rm = Math.round(reg.m * 10) / 10, rb = Math.round(reg.b * 10) / 10;
  const unitTex = c.unit.replace("%", "\\%");
  const hintGG = `Gib die Paare (${fmt(pts[0][0])} | ${fmt(pts[0][1])}) bis (${fmt(pts[pts.length - 1][0])} | ${fmt(pts[pts.length - 1][1])}) in GeoGebra ein und lass die Regression rechnen. Welche Zahl ist m, welche b?`;
  const sketch = coord({ xMin: 0, xMax: Math.ceil(c.xs[n - 1] + 1), yMin: 0, yMax: Math.ceil(Math.max(...pts.map((p) => p[1]), reg.m * c.xs[n - 1] + reg.b) / 5) * 5 + 5, yStep: 5 }, { dots: pts, graphs: [{ fn: `${r(reg.m)}*x+(${r(reg.b)})` }], xLabel: c.x, yLabel: c.y });
  const s1 = step("Bestimme die Regressionsgerade und trage m und b ein (auf Zehntel gerundet).",
    [mathOf(["y = ", num(reg.m, { round: 1, paste: true, role: "m", mistakes: notRounded([mk(Math.round(reg.b * 10) / 10, "Das ist der y-Achsenabschnitt b – vertauscht?", undefined, "mb.vertauscht")], reg.m) }), " \\,x + ", num(reg.b, { round: 1, paste: true, role: "b", mistakes: notRounded([mk(Math.round(reg.m * 10) / 10, "Das ist die Steigung m – vertauscht?", undefined, "mb.vertauscht")], reg.b) })])],
    hintGG,
    `GeoGebra liefert etwa y = ${fmt(rm)}x ${rb < 0 ? "−" : "+"} ${fmt(Math.abs(rb))}.`,
    [{ ...wl("Daten eingeben", "Die Wertepaare aus der Tabelle werden als Punkte eingegeben."), show: [sketch] }, wl("Regression", "⋯ → Regression → Typ „linear“: GeoGebra berechnet die Gerade, die am besten zu allen Punkten passt.", `y \\approx ${texNum(rm)}x ${rb < 0 ? "-" : "+"} ${texNum(Math.abs(rb))}`)]);
  if (level === 1) return { context: "regression: " + c.key, intro, steps: [s1] };
  if (level === 2) {
    const opts = shuffle(rng, [c.mMean, ...c.mWrong]);
    const s2 = { ...step("Deute die Steigung der Regressionsgeraden.",
      [text("Die Steigung ¤m¤ gibt an, ", sel(opts, opts.indexOf(c.mMean), opts.map((o, i) => (o === c.mMean ? null : { option: i, message: "Die Steigung ist die Änderung von y, wenn x um 1 wächst." })).filter((x): x is { option: number; message: string } => !!x)), "."),
        text("¤m¤ ≈ ", num(reg.m, { round: 1, paste: true, role: "m", unit: c.unitM }))],
      "Was ändert sich, wenn x um 1 größer wird?",
      `m ≈ ${fmt(rm)} ${c.unitM}: ${c.mMean}.`,
      [wl("Steigung deuten", `Wächst x um 1, ändert sich y um m ≈ ${fmt(rm)}.`), wl("Einheit", `Einheit: ${c.unitM}.`)]), hintRetry: `Die Einheit der Steigung ist ${c.unitM}.` };
    return { context: "regression: " + c.key, intro, steps: [s1, s2] };
  }
  const xNew = c.xs[c.xs.length - 1] + (c.xs[1] - c.xs[0]);
  const yReg = reg.m * xNew + reg.b;
  const [who, who2] = sample(rng, NAMES, 2);
  const sse = (g: { m: number; b: number }) => pts.reduce((s, p) => s + (p[1] - g.m * p[0] - g.b) ** 2, 0);
  const shift = pick(rng, [-1, 1]) * Math.max(1.5, 5 * c.noise);
  const far = { m: Math.round((reg.m * (1 + pick(rng, [-0.25, 0.25]))) * 10) / 10, b: Math.round((reg.b + shift) * 10) / 10 };
  const near = { m: rm, b: Math.round((reg.b + pick(rng, [-1, 1]) * c.noise * 0.5) * 10) / 10 };
  if (sse(far) <= sse(reg) || sse(far) <= 2 * sse(near)) return ausgleichRegression(3, rng);
  const twoEye = coin(rng, 0.4);
  // zwei Geraden: R und A (R besser) oder A und B nach Augenmaß (die nähere besser)
  const L1 = twoEye ? { name: "A", g: near, label: `die Gerade A von ${who}` } : { name: "R", g: reg, label: "die Regressionsgerade R" };
  const L2 = twoEye ? { name: "B", g: far, label: `die Gerade B von ${who2}` } : { name: "A", g: far, label: `die Augenmaß-Gerade A von ${who}` };
  const [first, second] = coin(rng) ? [L1, L2] : [L2, L1];
  const s2 = { ...step("Sag mit der Regressionsgeraden den nächsten Messwert voraus (auf Zehntel gerundet).",
    [text(`Vorhersage für x = ${fmt(xNew)}: y ≈ `, num(yReg, { round: 1, roundSlack: 2, mistakes: [
      ...notRounded([mk(roundTo(rm * xNew + rb, 1), "Stimmt ungefähr – rechne mit den ungerundeten Werten aus GeoGebra weiter.", undefined, "prognose.gerundete-werte", { remark: true })], yReg),
      ...notRounded([mk(roundTo(far.m * xNew + far.b, 1), "Das passt nicht zur Regressionsgeraden – setze in deine Gleichung aus Schritt 1 ein.", undefined, "prognose.falsche-gerade")], yReg).filter((x) => Math.abs(x.value - yReg) > 0.25 && x.value !== roundTo(rm * xNew + rb, 1)),
    ] }))],
    `Der neue x-Wert ist ${fmt(xNew)}. Setze ihn in die Gleichung aus Schritt 1 ein und runde erst am Ende.`,
    `y ≈ ${fmt(roundTo(reg.m, 3))} · ${fmt(xNew)} ${reg.b < 0 ? "−" : "+"} ${fmt(Math.abs(roundTo(reg.b, 3)))} ≈ ${fmt(roundTo(yReg, 1))} ${c.unit}${roundTo(rm * xNew + rb, 1) !== roundTo(yReg, 1) ? ` (mit den gerundeten Werten ${fmt(rm)} und ${fmt(rb)} kommt nur ungefähr ${fmt(roundTo(rm * xNew + rb, 1))} heraus – genauer ist die Rechnung mit den ungerundeten Werten)` : ""}`,
    [wl("Einsetzen", "Ich setze den neuen x-Wert ein – mit den ungerundeten Werten aus GeoGebra.", `y \\approx ${texNum(roundTo(reg.m, 3))} \\cdot ${texNum(xNew)} ${reg.b < 0 ? "-" : "+"} ${texNum(Math.abs(roundTo(reg.b, 3)))} \\approx ${texNum(roundTo(yReg, 1))}\\ \\text{${unitTex}}`), wl("Prüfen", roundTo(rm * xNew + rb, 1) !== roundTo(yReg, 1) ? `Mit den gerundeten Werten ${fmt(rm)} und ${fmt(rb)} kommt nur ungefähr ${fmt(roundTo(rm * xNew + rb, 1))} heraus. Genauer ist die Rechnung mit den ungerundeten Werten aus GeoGebra.` : "Das Ergebnis setzt den Verlauf der Tabelle plausibel fort.")]), hintRetry: `Mit m ≈ ${fmt(roundTo(reg.m, 3))}: ${fmt(roundTo(reg.m, 3))} · ${fmt(xNew)} = ${fmt(roundTo(roundTo(reg.m, 3) * xNew, 2))}.` };
  const texOf = (g: { m: number; b: number }) => `${texNum(Math.round(g.m * 10) / 10)}x ${g.b < 0 ? "-" : "+"} ${texNum(Math.abs(Math.round(g.b * 10) / 10))}`;
  const c3 = coord({ xMin: 0, xMax: Math.ceil(c.xs[n - 1] + 1), yMin: 0, yMax: Math.ceil(Math.max(...pts.map((p) => p[1]), yReg) / 5) * 5 + 5, yStep: 5 },
    { dots: pts, graphs: [first, second].map((L, i) => ({ fn: `${r(L.g.m)}*x+(${r(L.g.b)})`, label: L.name, ...(i === 1 ? { color: "coral" as const, dashed: true } : {}) })) });
  if (c.m[0] < 0) { c3.yMin = Math.floor(Math.min(...pts.map((p) => p[1])) / 5) * 5 - 5; c3.yMax = Math.ceil(Math.max(...pts.map((p) => p[1])) / 5) * 5 + 5; }
  const opts = [first.label, second.label];
  const best = sse(first.g) < sse(second.g) ? 0 : 1;
  let upFirst = 0, downFirst = 0;
  for (const p of pts) { const d = p[1] - (first.g.m * p[0] + first.g.b); if (Math.abs(d) > 0.15) { if (d > 0) upFirst++; else downFirst++; } }
  const s3 = { ...step(twoEye ? `${who} und ${who2} haben nach Augenmaß je eine Gerade gelegt. Welche passt besser zu den Punkten?` : `${who} hat nach Augenmaß eine Gerade gelegt. Welche Gerade passt besser zu den Punkten?`,
    [c3, { t: "math", tex: `${first.name}: y ${first.name === "R" ? "\\approx" : "="} ${texOf(first.g)} \\qquad ${second.name}: y ${second.name === "R" ? "\\approx" : "="} ${texOf(second.g)}` },
      text("Besser passt ", sel(opts, best, [{ option: 1 - best, message: "Schau, wie weit die Punkte von dieser Geraden entfernt sind – liegen sie ausgewogen um sie herum?" }]), ".")],
    `Die Punkte liegen zwischen x = ${fmt(c.xs[0])} und x = ${fmt(c.xs[n - 1])}. Zähle bei jeder Geraden die Punkte deutlich darüber und darunter.`,
    `${opts[best].replace(/^die /, "Die ")} passt besser: Die Punkte liegen ausgewogen um sie herum.${twoEye ? "" : " Die Regressionsgerade ist so berechnet, dass die Abstände insgesamt möglichst klein sind."}`,
    [wl("Abstände vergleichen", `Bei ${[first, second][1 - best].name} liegen die Punkte überwiegend auf einer Seite bzw. weiter weg.`), wl("Ergebnis", twoEye ? `${[first, second][best].name} liegt näher an allen Punkten.` : "Die Regressionsgerade ist die am besten passende Gerade.")]), hintRetry: `Bei ${first.name} liegen ${upFirst} Punkte darüber und ${downFirst} darunter. Zähle bei ${second.name} genauso.` };
  return { context: "regression: " + c.key, intro, steps: [s1, s2, s3] };
}

export const k8LinFktBlocks: BlockDef[] = [
  { id: "fktbegriff-eindeutig", levels: ALL, generate: fktEindeutig },
  { id: "fktbegriff-tabelle-pruefen", levels: ALL, generate: fktTabelle },
  { id: "fktbegriff-graph-pruefen", levels: ALL, generate: fktGraph },
  { id: "fktbegriff-funktionswert", levels: ALL, generate: fktWert },
  { id: "fktbegriff-wertetabelle", levels: ALL, generate: fktWertetabelle },
  { id: "fktbegriff-ablesen", levels: ALL, generate: fktAblesen },
  { id: "fktbegriff-darstellungen", levels: ALL, generate: fktDarstellungen },
  { id: "propfkt-erkennen", levels: ALL, generate: propErkennen },
  { id: "propfkt-steigung-ablesen", levels: ALL, generate: propSteigungAblesen },
  { id: "propfkt-punkt", levels: ALL, generate: propPunkt },
  { id: "propfkt-zeichnen", levels: ALL, generate: propZeichnen },
  { id: "propfkt-steigung-vergleichen", levels: ALL, generate: propVergleichen },
  { id: "propfkt-sachkontext", levels: ALL, generate: propSachkontext },
  { id: "linfkt-m-b", levels: ALL, generate: linMB },
  { id: "linfkt-gleichung-aus-graph", levels: ALL, generate: linAusGraph },
  { id: "linfkt-zeichnen", levels: ALL, generate: linZeichnen },
  { id: "linfkt-zwei-punkte", levels: ALL, generate: linZweiPunkte },
  { id: "linfkt-punkt-steigung", levels: ALL, generate: linPunktSteigung },
  { id: "linfkt-tabelle", levels: ALL, generate: linTabelle },
  { id: "linfkt-aenderungsrate", levels: ALL, generate: linAenderung },
  { id: "linfkt-parameter", levels: ALL, generate: linParameter },
  { id: "linfkt-sachsituation", levels: ALL, generate: linSach },
  { id: "linfkt-fehler", levels: ALL, generate: linFehler },
  { id: "linnull-ablesen", levels: ALL, generate: nullAblesen },
  { id: "linnull-berechnen", levels: ALL, generate: nullBerechnen },
  { id: "linnull-achsen", levels: ALL, generate: nullAchsen },
  { id: "linnull-stelle-zu-wert", levels: ALL, generate: nullStelleZuWert },
  { id: "linnull-parameter", levels: ALL, generate: nullParameter },
  { id: "linnull-sachkontext", levels: ALL, generate: nullSach },
  { id: "linschnitt-geraden", levels: ALL, generate: schnitt },
  { id: "ausgleich-linear-erkennen", levels: ALL, generate: ausgleichErkennen },
  { id: "ausgleich-zeichnen", levels: ALL, generate: ausgleichZeichnen },
  { id: "ausgleich-gleichung", levels: ALL, generate: ausgleichGleichung },
  { id: "ausgleich-prognose", levels: ALL, generate: ausgleichPrognose },
  { id: "ausgleich-regression", levels: ALL, generate: ausgleichRegression },
];
