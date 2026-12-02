// Klasse 10 · Kapitel 7 Zahlbereiche und Grenzprozesse (7.1 Zahlbereiche, 7.2 Grenzprozesse)
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-10.md. Zahlen als Formel (TeX, $…$ in Texten), periodische
// Dezimalzahlen mit Periodenstrich, Brüche als Bruch-Gruppe. Anweisungen sind reiner Text.
// `zahlbereich-einordnen` als Mengendiagramm (match, layout "nested"), danach alle Zahlbereiche einer Zahl.

import { chainTex, m } from "@schule/luecken/src/content/math";
import type { BlockDef, Content, FigureItem, Inline, Level, Mistake, Pt, Rng, SelectGap, Step } from "../types";
import {
  $, choiceOf, coin, decTex, type Draft, dotsText, fmt, frStr, frTex, frToPer, fracGap, gcd, isCube, isSquare, mk, multiOf,
  NAMES, nGap, NON_SQUARES, num, type Opt, type Per, perTex, perText, perToFr, pick, r6, randInt, retry, sample, sel, seqPlot,
  shuffle, step, table, text, wl, selMix, sup, fmtP, lenPick,
} from "./util-k10-k7";
import { multiChoice, quota } from "./util-common";
import { texFixBlocks } from "./util-texfix";

const ALL: Level[] = [1, 2, 3];
/** TR-Ergebnis x (z. B. 6,64) statt der ersten passenden natürlichen Zahl n */
const trMs = (x: number, n: number, v = "n"): Mistake[] => [...new Set([Math.round(x * 100) / 100, Math.round(x * 10) / 10])].filter((w) => w > n - 1 && w < n).map((w) => mk(r6(w), `${v} muss eine natürliche Zahl sein – welche ist die erste, die passt?`, `Der Taschenrechner liefert die Grenze ${fmt(r6(w))}. Gesucht ist die erste natürliche Zahl, die größer ist.`, "abstand.tr-dezimal"));
/** „= 0,25“ bei exaktem Wert, sonst „≈ 0,2532“ (gerundet auf d Stellen) */
const eqA = (v: number, d = 4) => { const r = Math.round(v * 10 ** d) / 10 ** d; return `${Math.abs(r - v) < 1e-12 ? "=" : "≈"} ${fmt(r6(r))}`; };
const block = (id: string, gen: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: ALL, generate: gen });
/** Zeile des Lösungswegs mit Rechenzeilen (calc) */
const ws = (title: string, textLine: string, ...calc: string[]) => wl(title, textLine, undefined, calc);

// ===========================================================================
// 7.1 Zahlbereiche

// zahlbereich-rational-irrational ----------------------------------------------

interface NumItem {
  tex: string;
  rational: boolean;
  /** Begründung mit den konkreten Zahlen */
  why: string;
  /** Wurzel im Spiel (Fehlschluss „Wurzel → irrational“ naheliegend) */
  root?: boolean;
  /** unendliche Dezimalzahl (Fehlschluss „unendlich → irrational“ naheliegend) */
  infinite?: boolean;
  /** erster Rechenschritt für den zweiten Tipp */
  retry?: string;
}

const RI_R = "rational – weil sie sich als Bruch zweier ganzer Zahlen schreiben lässt";
const RI_I = "irrational – weil sie eine unendliche, nichtperiodische Dezimalzahl ist";
const RI_W = "irrational – weil eine Wurzel darin vorkommt und Wurzeln nie aufgehen";
const RI_U = "irrational – weil sie unendlich viele Nachkommastellen hat und nie endet";
const RI_K = "rational – weil weder eine Wurzel noch π darin vorkommt";

const RI_V: Record<"R" | "I" | "W" | "U" | "K", string[]> = {
  R: ["rational – weil sie ein Bruch ganzer Zahlen ist", RI_R],
  I: ["irrational – weil sie unendlich und nichtperiodisch ist", RI_I],
  W: ["irrational – weil eine Wurzel darin vorkommt", RI_W],
  U: ["irrational – weil sie unendlich viele Nachkommastellen hat", RI_U],
  K: ["rational – weil keine Wurzel darin vorkommt", RI_K],
};

function riChoice(rng: Rng, it: NumItem) {
  const order = (it.rational ? ["R", "I", "W", "U", "K"] : ["I", "R", "W", "U", "K"]) as (keyof typeof RI_V)[];
  const lp = lenPick(rng, RI_V[order[0]], order.slice(1).map((k) => RI_V[k]));
  const T = Object.fromEntries(order.map((k, i) => [k, i === 0 ? lp.correct : lp.wrongs[i - 1]])) as Record<keyof typeof RI_V, string>;
  if (it.rational) {
    return choiceOf(rng, T.R, [
      { text: T.I, msg: "Prüfe genauer: Lässt sich die Zahl doch als Bruch schreiben?", detail: { why: it.why, code: "zb.rational-verkannt" } },
      { text: T.W, msg: it.root ? "Eine Wurzel allein macht eine Zahl nicht irrational – rechne sie aus." : "Hier kommt gar keine Wurzel vor.", detail: { why: "Manche Wurzeln gehen auf, z. B. √9 = 3. Entscheidend ist, ob sich die Zahl als Bruch schreiben lässt.", code: "zb.wurzel-irrational" } },
      { text: T.U, msg: it.infinite ? "Periodische Dezimalzahlen haben auch unendlich viele Stellen – und sind trotzdem rational." : "Prüfe: Hat diese Zahl wirklich unendlich viele Nachkommastellen?", detail: { why: "0,3̅ = 1/3 hat unendlich viele Stellen und ist rational. Irrational heißt: unendlich UND nichtperiodisch.", code: "zb.unendlich-irrational" } },
      { text: T.K, msg: it.root ? "Hier kommt sogar eine Wurzel vor – rational ist die Zahl aus einem anderen Grund." : "Das Ergebnis stimmt, die Begründung nicht: 0,1010010001… enthält weder Wurzel noch π und ist trotzdem irrational.", detail: { why: it.why, code: "zb.keine-wurzel-rational" } },
    ]);
  }
  return choiceOf(rng, T.I, [
    { text: T.R, msg: "Versuche es: Welcher Bruch soll das sein? Die Dezimalzahl bricht nie ab und wird nie periodisch.", detail: { why: it.why, code: "zb.irrational-verkannt" } },
    { text: T.W, msg: "Das Ergebnis stimmt, die Begründung nicht: √9 ist auch eine Wurzel und gleich 3.", detail: { why: "Nicht jede Wurzel ist irrational. Der Grund ist: Die Dezimalzahl ist unendlich und nichtperiodisch.", code: "zb.wurzel-irrational" } },
    { text: T.U, msg: "Das Ergebnis stimmt, die Begründung nicht: 0,3̅ hat auch unendlich viele Stellen und ist rational.", detail: { why: "Unendlich viele Stellen reichen nicht – sie dürfen auch nicht periodisch werden.", code: "zb.unendlich-irrational" } },
    { text: T.K, msg: it.root ? "Hier kommt eine Wurzel vor – und sie geht nicht auf." : "Auch ohne Wurzel und ohne π kann eine Zahl irrational sein, z. B. 0,1010010001…", detail: { why: it.why, code: "zb.keine-wurzel-rational" } },
  ]);
}

function riItemEasy(rng: Rng): NumItem {
  const kind = pick(rng, ["frac", "dec", "root", "root", "root", "pi", "sq", "sq"]);
  if (kind === "frac") {
    const b = randInt(rng, 3, 13), a = retry(() => { const x = randInt(rng, 1, 2 * b); return x % b !== 0 && gcd(x, b) === 1 ? x : null; });
    const s = coin(rng, 0.3) ? -1 : 1;
    return { tex: frTex(s * a, b), rational: true, retry: `Rechne ${s * a} : ${b}. Bricht das Ergebnis ab?`, why: `${frStr(s * a, b)} ist schon ein Bruch aus zwei ganzen Zahlen.` };
  }
  if (kind === "dec") {
    const d = randInt(rng, 1, 3);
    const n = retry(() => { const x = randInt(rng, 1, 10 ** d * 5); return x % 10 !== 0 ? x : null; });
    const s = coin(rng, 0.25) ? -1 : 1;
    const v = (s * n) / 10 ** d;
    return { tex: decTex(v), rational: true, retry: `${fmt(v)} = ${s < 0 ? "−" : ""}${n}/${10 ** d}. Kürze den Bruch.`, why: `${fmt(v)} bricht ab: ${fmt(v)} = ${frStr(s * n, 10 ** d)}.` };
  }
  if (kind === "root") {
    const n = pick(rng, NON_SQUARES.slice(0, 20));
    return { tex: `\\sqrt{${n}}`, rational: false, root: true, infinite: true, retry: `Suche die Quadratzahlen um ${n}: ${Math.floor(Math.sqrt(n))}² = ${Math.floor(Math.sqrt(n)) ** 2} und ${Math.ceil(Math.sqrt(n))}² = ${Math.ceil(Math.sqrt(n)) ** 2}.`, why: `${n} ist keine Quadratzahl, also ist √${n} irrational: √${n} = ${fmt(r6(Math.sqrt(n)))}… ohne Periode.` };
  }
  if (kind === "pi") {
    const k = pick(rng, [1, 1, 2, 3]);
    return { tex: k === 1 ? "\\pi" : `${k}\\pi`, rational: false, infinite: true, retry: `Die Stellen von π sind 3,14159…: Wiederholt sich dort ein fester Block?`, why: `π = 3,14159… ist unendlich und nichtperiodisch${k > 1 ? `, also auch ${k}π` : ""}.` };
  }
  const r = randInt(rng, 2, 15);
  return { tex: `\\sqrt{${r * r}}`, rational: true, root: true, retry: `${r} · ${r} = ${r * r}. Welche Zahl ergibt quadriert ${r * r}?`, why: `√${r * r} = ${r}, weil ${r}² = ${r * r}. ${r} = ${r}/1 ist rational.` };
}

function riItemMid(rng: Rng): NumItem {
  const kind = pick(rng, ["per", "per", "rootfrac", "rootfrac", "cube", "pattern", "rootdec"]);
  if (kind === "per") {
    const p = retry(() => {
      const den = pick(rng, [3, 6, 7, 9, 11, 12, 15, 18, 22, 27, 33, 37]);
      const nu = randInt(rng, 1, den * 3);
      if (gcd(nu, den) !== 1) return null;
      const per = frToPer({ num: nu, den });
      return per && per.period.length <= 3 && per.pre.length <= 2 ? { per, nu, den } : null;
    });
    return { tex: perTex(p.per), rational: true, infinite: true, retry: `Der Block „${p.per.period}“ wiederholt sich immer wieder. Welcher Bruch gehört zu ${perText(p.per)}?`, why: `${perText(p.per)} ist periodisch, also rational: ${perText(p.per)} = ${frStr(p.nu, p.den)}.` };
  }
  if (kind === "rootfrac") {
    const sq = coin(rng, 0.55);
    if (sq) {
      const a = randInt(rng, 1, 12), b = retry(() => { const x = randInt(rng, 2, 11); return gcd(a, x) === 1 ? x : null; });
      return { tex: `\\sqrt{\\frac{${a * a}}{${b * b}}}`, rational: true, root: true, retry: `${a}² = ${a * a} und ${b}² = ${b * b}. Ziehe die Wurzel aus Zähler und Nenner getrennt.`, why: `√(${a * a}/${b * b}) = ${a}/${b}, weil (${a}/${b})² = ${a * a}/${b * b}.` };
    }
    const a = pick(rng, [2, 3, 5, 7, 8, 10, 11]), b = retry(() => { const x = randInt(rng, 2, 9); return gcd(a, x) === 1 ? x : null; });
    const bb = b * b;
    return { tex: `\\sqrt{\\frac{${a}}{${bb}}}`, rational: false, root: true, infinite: true, retry: `Ziehe getrennt: √${a} bleibt stehen, √${bb} = ${b}.`, why: `√(${a}/${bb}) = √${a}/${b}, und √${a} ist irrational (${a} ist keine Quadratzahl).` };
  }
  if (kind === "cube") {
    if (coin(rng, 0.6)) {
      const r = randInt(rng, 2, 6), s = coin(rng, 0.2) ? -1 : 1;
      return { tex: `\\sqrt[3]{${s * r ** 3}}`, rational: true, root: true, retry: `${r}³ = ${r ** 3}. Prüfe dann das Vorzeichen im Radikanden.`, why: `∛${s < 0 ? "(−" + r ** 3 + ")" : r ** 3} = ${fmt(s * r)}, weil ${fmt(s * r)}³ = ${fmt(s * r ** 3)}.` };
    }
    const n = retry(() => { const x = randInt(rng, 2, 100); return isCube(x) ? null : x; });
    return { tex: `\\sqrt[3]{${n}}`, rational: false, root: true, infinite: true, retry: `Prüfe die Kubikzahlen um ${n}: ${Math.floor(Math.cbrt(n))}³ = ${Math.floor(Math.cbrt(n)) ** 3} und ${Math.floor(Math.cbrt(n)) + 1}³ = ${(Math.floor(Math.cbrt(n)) + 1) ** 3}.`, why: `${n} ist keine Kubikzahl, also ist ∛${n} irrational.` };
  }
  if (kind === "rootdec") {
    if (coin(rng)) {
      const r = randInt(rng, 1, 15);
      const v = (r * r) / 100;
      return { tex: `\\sqrt{${decTex(v)}}`, rational: true, root: true, retry: `Quadriere ${fmt(r / 10)}: Ergibt das ${fmt(v)}?`, why: `√${fmt(v)} = ${fmt(r / 10)}, weil ${fmt(r / 10)}² = ${fmt(v)}.` };
    }
    const n = retry(() => { const x = randInt(rng, 2, 30); return isSquare(x * 10) || x % 10 === 0 ? null : x; });
    const v = n / 10;
    return { tex: `\\sqrt{${decTex(v)}}`, rational: false, root: true, infinite: true, retry: `${fmt(v)} = ${n * 10}/100. Ist ${n * 10} eine Quadratzahl?`, why: `${fmt(v)} = ${n * 10}/100 und ${n * 10} ist keine Quadratzahl – √${fmt(v)} geht nicht auf.` };
  }
  // Dezimalzahl mit erkennbarem Muster (nichtperiodisch) bzw. periodisch mit Pünktchen
  if (coin(rng, 0.6)) {
    const d = randInt(rng, 1, 7), z = pick(rng, [0, 0, 1, 2, 3]);
    const mode = pick(rng, ["zeros", "grow", "count"]);
    let digits = "";
    if (mode === "zeros") for (let k = 1; digits.length < 14; k++) digits += String(d) + "0".repeat(k);
    else if (mode === "grow") for (let k = 1; digits.length < 14; k++) digits += String(d).repeat(k) + "0";
    else for (let k = d; digits.length < 14; k++) digits += String(k);
    const s = `${z},${digits.slice(0, 14)}…`;
    return { tex: s.replace(",", "{,}").replace("…", "\\ldots"), rational: false, infinite: true, retry: `Schau auf das Muster ${s}: Wird der wiederkehrende Block immer länger?`, why: `${s}: Das Muster wird immer länger, es gibt keine Periode – die Zahl ist irrational.` };
  }
  const p = retry(() => { const per = String(randInt(rng, 10, 98)); return per[0] !== per[1] ? per : null; });
  const z = randInt(rng, 0, 3);
  const P: Per = { int: z, pre: "", period: p };
  const f = perToFr(P);
  return { tex: dotsText(P, 10).replace(",", "{,}").replace("…", "\\ldots"), rational: true, infinite: true, retry: `Der Block „${p}“ wiederholt sich immer wieder. Welcher Bruch gehört zu ${dotsText(P, 10)}?`, why: `${dotsText(P, 10)} wiederholt immer „${p}“ – periodisch, also rational: ${frStr(f.num, f.den)}.` };
}

function rationalIrrational(level: Level, rng: Rng): Draft {
  const instr = "Ist die Zahl rational oder irrational? Wähle die passende Begründung.";
  if (level <= 2) {
    const it = level === 1 ? riItemEasy(rng) : riItemMid(rng);
    const hint = it.root
      ? `Geht die Wurzel $${it.tex}$ auf? Prüfe, ob der Radikand eine ${it.tex.includes("\\sqrt[3]") ? "Kubikzahl" : "Quadratzahl"} ist.`
      : `Schau dir $${it.tex}$ an: Bricht die Dezimalzahl ab oder wiederholt sich ein Block?`;
    return {
      steps: [{ ...step(instr, [m`${it.tex}`, riChoice(rng, it)], hint, it.why,
        [wl("Form ansehen", "Ich prüfe: Bruch, abbrechend, periodisch – oder unendlich ohne Periode?"), wl("Entscheiden", it.why)]), ...(it.retry ? { hintRetry: it.retry } : {}) }],
    };
  }
  // Stufe 3: Term erst auswerten, dann einordnen
  const kind = pick(rng, ["prod", "prod", "quot", "pyth", "pyth"]);
  if (kind === "prod" || kind === "quot") {
    const square = coin(rng, 0.6);
    const [a, b] = retry(() => {
      if (kind === "prod") {
        const x = randInt(rng, 2, 15), y = randInt(rng, 2, 60);
        if (x >= y || isSquare(x) || isSquare(y)) return null;
        return isSquare(x * y) === square && x * y <= 400 ? [x, y] : null;
      }
      const d = pick(rng, [2, 3, 5, 6, 7]), q = randInt(rng, 2, 16);
      if (isSquare(q) !== square) return null;
      return isSquare(d * q) ? null : [d * q, d];
    });
    const r = kind === "prod" ? a * b : a / b;
    const op = kind === "prod" ? "\\cdot" : ":";
    const opT = kind === "prod" ? "·" : ":";
    const it: NumItem = square
      ? { tex: "", rational: true, root: true, why: `√${a} ${opT} √${b} = √${r} = ${Math.sqrt(r)} – eine natürliche Zahl, also rational.` }
      : { tex: "", rational: false, root: true, infinite: true, why: `√${a} ${opT} √${b} = √${r}, und ${r} ist keine Quadratzahl – irrational.` };
    const wrong = kind === "prod" ? a + b : a - b;
    return {
      steps: [
        step("Fasse zu einer Wurzel zusammen.", [m`\sqrt{${a}} ${op} \sqrt{${b}} = \sqrt{${nGap(r, { mistakes: [mk(wrong, kind === "prod" ? "Unter der Wurzel wird multipliziert, nicht addiert." : "Unter der Wurzel wird dividiert, nicht subtrahiert.", `√a ${opT} √b = √(a ${opT} b).`, "zb.wurzelgesetz")] })}}`],
          kind === "prod" ? `Was ergibt ${a} · ${b}? Diese Zahl steht danach unter der Wurzel.` : `Was ergibt ${a} : ${b}? Diese Zahl steht danach unter der Wurzel.`,
          `√${a} ${opT} √${b} = √(${a} ${opT} ${b}) = √${r}`,
          [ws("Wurzelgesetz", kind === "prod" ? "Zwei Wurzeln mit Malpunkt dazwischen fasst man zu einer Wurzel zusammen: Unter der Wurzel wird multipliziert." : "Zwei Wurzeln mit Geteiltzeichen fasst man zu einer Wurzel zusammen: Unter der Wurzel wird geteilt.", kind === "prod" ? "√a · √b = √(a · b)" : "√a : √b = √(a : b)"),
            ws("Einsetzen", `Setze ${a} und ${b} ein und rechne unter der Wurzel.`, `√${a} ${opT} √${b} = √(${a} ${opT} ${b}) = √${r}`)]),
        { ...step("Ist das Ergebnis rational oder irrational? Wähle die passende Begründung.", [m`\sqrt{${a}} ${op} \sqrt{${b}} = \sqrt{${r}}`, riChoice(rng, it)],
          `Ist ${r} eine Quadratzahl? Was folgt daraus für die Wurzel?`, it.why,
          [ws("Radikand prüfen", `Unter der Wurzel steht ${r}. Eine Wurzel geht genau dann auf, wenn die Zahl darunter eine Quadratzahl ist. Vergleiche mit den Quadratzahlen in der Nähe.`, `${Math.floor(Math.sqrt(r))}² = ${Math.floor(Math.sqrt(r)) ** 2}`, `${Math.floor(Math.sqrt(r)) + 1}² = ${(Math.floor(Math.sqrt(r)) + 1) ** 2}`),
            wl("Entscheiden", it.why)]), hintRetry: `Vergleiche ${r} mit ${Math.floor(Math.sqrt(r))}² = ${Math.floor(Math.sqrt(r)) ** 2} und ${Math.floor(Math.sqrt(r)) + 1}² = ${(Math.floor(Math.sqrt(r)) + 1) ** 2}.` },
      ],
    };
  }
  // p − q · √(r² − s²)
  const irr = coin(rng, 0.4);
  const { R, S, V } = retry(() => {
    if (!irr) {
      const [x, y, z] = pick(rng, [[3, 4, 5], [5, 12, 13], [6, 8, 10]] as const);
      const t = pick(rng, [0.2, 0.4, 0.5, 0.6, 1, 1.2, 1.5, 2]);
      const R = r6(z * t), S = r6((coin(rng) ? y : x) * t);
      const V = r6(R * R - S * S);
      return Number.isInteger(R) && S !== Math.round(S) && R <= 13 ? { R, S, V } : null;
    }
    const R = randInt(rng, 4, 10), S = r6(randInt(rng, 11, R * 10 - 5) / 10);
    const V = r6(R * R - S * S);
    return S % 1 !== 0 && !isSquare(Math.round(V * 100)) ? { R, S, V } : null;
  });
  const p = randInt(rng, 1, 9), q = randInt(rng, 2, 5);
  const root = Math.sqrt(V);
  const value = r6(p - q * root);
  const it: NumItem = irr
    ? { tex: "", rational: false, root: true, infinite: true, why: `${fmt(V)} = ${Math.round(V * 100)}/100, und ${Math.round(V * 100)} ist keine Quadratzahl. Also ist √${fmt(V)} irrational – und damit auch ${p} − ${q} · √${fmt(V)}.` }
    : { tex: "", rational: true, root: true, why: `√${fmt(V)} = ${fmt(r6(root))}, also ${p} − ${q} · ${fmt(r6(root))} = ${fmt(value)} – eine abbrechende Dezimalzahl, rational.` };
  const term = `${p} - ${q} \\cdot \\sqrt{${R}^2 - ${decTex(S)}^2}`;
  return {
    steps: [
      { ...step("Berechne den Radikanden.", [m`${R}^2 - ${decTex(S)}^2 = ${nGap(V, { mistakes: [mk(r6(R * R - S * 2), "Quadrieren heißt mit sich selbst multiplizieren, nicht verdoppeln.", undefined, "zb.quadrat-doppelt"), mk(r6((R - S) ** 2), "Erst jede Zahl quadrieren, dann subtrahieren.", undefined, "zb.differenz-quadrat")] })}`],
        `Was ergibt ${R}²? Was ergibt $${decTex(S)}$²?`, `${R}² − ${fmt(S)}² = ${R * R} − ${fmt(r6(S * S))} = ${fmt(V)}`,
        [ws("Quadrieren", "Jede Zahl mit sich selbst malnehmen, noch nicht subtrahieren.", `${R}² = ${R * R}`, `${fmt(S)}² = ${fmt(r6(S * S))}`),
          ws("Subtrahieren", "Jetzt die beiden Quadrate voneinander abziehen. Das ist der Wert unter der Wurzel.", `${R * R} − ${fmt(r6(S * S))} = ${fmt(V)}`)]), hintRetry: `${R}² = ${R * R} und ${fmt(S)}² = ${fmt(r6(S * S))}. Ziehe dann die Quadrate voneinander ab.` },
      { ...step("Ist der Term rational oder irrational? Wähle die passende Begründung.", [m`${term}`, riChoice(rng, it)],
        `Schreibe ${R}² − $${decTex(S)}$² als Bruch mit Nenner 100. Sind Zähler und Nenner Quadratzahlen?`, it.why,
        [ws("Wurzel untersuchen", `Unter der Wurzel steht ${fmt(V)}. Schreibe es als Bruch mit Nenner 100, dann kannst du im Zähler und im Nenner prüfen, ob eine Quadratzahl dasteht.`, `${fmt(V)} = ${Math.round(V * 100)}/100`, irr ? `${Math.round(V * 100)} ist keine Quadratzahl` : `√${fmt(V)} = ${fmt(r6(root))}`),
          ws(irr ? "Term bewerten" : "Term ausrechnen", irr ? `Weil √${fmt(V)} irrational ist, bleibt der ganze Term irrational: Eine rationale Zahl minus ein rationales Vielfaches einer irrationalen Zahl ist nie ein Bruch.` : `Die Wurzel geht auf. Setze sie in den Term ein und rechne aus.`, ...(irr ? [`${p} − ${q} · √${fmt(V)} ist irrational`] : [`${p} − ${q} · ${fmt(r6(root))} = ${fmt(value)}`])),
          wl("Entscheiden", it.why)]), hintRetry: `Schreibe ${fmt(V)} als Bruch mit Nenner 100: ${Math.round(V * 100)}/100. Prüfe dann, ob der Zähler eine Quadratzahl ist.` },
    ],
  };
}

// zahlbereich-einordnen (Mengendiagramm: Zahlen per Ziehen in verschachtelte Bereiche, danach Mehrfachwahl) --------

interface EinNum { tex: string; txt: string; min: number; why: string; /** erster Rechenschritt für den zweiten Tipp */ retry: string }

function einNum(level: Level, rng: Rng, min: number): EinNum {
  const L = level;
  if (min === 0) {
    const opts: (() => EinNum)[] = [
      () => { const n = randInt(rng, 1, 60); return { tex: String(n), txt: String(n), min, retry: `Zähle: 0, 1, 2, 3, … Steht ${n} in dieser Reihe?`, why: `${n} ist eine natürliche Zahl.` }; },
      () => { const r = randInt(rng, 2, 15); return { tex: `\\sqrt{${r * r}}`, txt: `√${r * r}`, min, retry: `${r}² = ${r * r}. Ziehe daraus die Wurzel.`, why: `√${r * r} = ${r}.` }; },
      () => { const q = randInt(rng, 2, 9), k = randInt(rng, 1, 8); return { tex: `\\frac{${q * k}}{${q}}`, txt: `${q * k}/${q}`, min, retry: `${q * k} : ${q} = ${k}. Ist ${k} negativ?`, why: `${q * k}/${q} = ${k}.` }; },
      () => ({ tex: "0", txt: "0", min, retry: "Die 0 steht in der Reihe 0, 1, 2, 3, … . Ist sie negativ?", why: "0 ist eine natürliche Zahl." }),
      () => { const r = randInt(rng, 2, 5); return { tex: `\\sqrt[3]{${r ** 3}}`, txt: `∛${r ** 3}`, min, retry: `${r}³ = ${r ** 3}. Ziehe die Kubikwurzel.`, why: `∛${r ** 3} = ${r}.` }; },
    ];
    return pick(rng, L === 1 ? opts.slice(0, 1) : L === 2 ? opts.slice(0, 3) : opts.slice(1))();
  }
  if (min === 1) {
    const opts: (() => EinNum)[] = [
      () => { const n = -randInt(rng, 1, 40); return { tex: String(n), txt: fmt(n), min, retry: `${fmt(n)} ist kleiner als 0. Liegt sie deshalb in ℕ?`, why: `${fmt(n)} ist ganz, aber negativ.` }; },
      () => { const r = randInt(rng, 2, 12); return { tex: `-\\sqrt{${r * r}}`, txt: `−√${r * r}`, min, retry: `${r}² = ${r * r}. Ziehe die Wurzel und beachte das Minus.`, why: `−√${r * r} = −${r}.` }; },
      () => { const q = randInt(rng, 2, 6), k = randInt(rng, 1, 6); return { tex: `-\\frac{${q * k}}{${q}}`, txt: `−${q * k}/${q}`, min, retry: `${q * k} : ${q} = ${k}. Beachte das Minus davor.`, why: `−${q * k}/${q} = −${k}.` }; },
      () => { const r = randInt(rng, 1, 4); return { tex: `\\sqrt[3]{-${r ** 3}}`, txt: `∛(−${r ** 3})`, min, retry: `(−${r})³ = −${r ** 3}. Ziehe die Kubikwurzel.`, why: `∛(−${r ** 3}) = −${r}, denn (−${r})³ = −${r ** 3}.` }; },
    ];
    return pick(rng, L === 1 ? opts.slice(0, 1) : L === 2 ? opts.slice(0, 3) : opts.slice(1))();
  }
  if (min === 2) {
    const opts: (() => EinNum)[] = [
      () => { const b = randInt(rng, 2, 9), a = retry(() => { const x = randInt(rng, 1, 3 * b); return x % b && gcd(x, b) === 1 ? x : null; }); const sg = coin(rng, 0.3) ? -1 : 1; return { tex: frTex(sg * a, b), txt: frStr(sg * a, b), min, retry: `Rechne ${sg < 0 ? "−" : ""}${a} : ${b}. Bricht das Ergebnis ab oder wird es periodisch?`, why: `${frStr(sg * a, b)} ist ein Bruch, aber keine ganze Zahl.` }; },
      () => { const v = retry(() => { const x = randInt(rng, 11, 99); return x % 10 ? x : null; }) / 10 * (coin(rng, 0.3) ? -1 : 1); return { tex: decTex(v), txt: fmt(v), min, retry: `${fmt(v)} bricht nach einer Stelle ab. Schreibe sie als Bruch mit Nenner 10.`, why: `${fmt(v)} bricht ab, ist also ein Bruch – aber nicht ganz.` }; },
      () => { const d = randInt(rng, 1, 8); return { tex: `0{,}\\overline{${d}}`, txt: `0,${d}̅`, min, retry: `Setze x = 0,${d}̅, dann ist 10x = ${d},${d}̅. Bilde jetzt 10x − x.`, why: `0,${d}̅ = ${frStr(d, 9)} ist periodisch, also rational.` }; },
      () => { const a = randInt(rng, 1, 9), b = retry(() => { const x = randInt(rng, 2, 9); return gcd(a, x) === 1 ? x : null; }); return { tex: `\\sqrt{\\frac{${a * a}}{${b * b}}}`, txt: `√(${a * a}/${b * b})`, min, retry: `${a}² = ${a * a} und ${b}² = ${b * b}. Ziehe die Wurzel aus Zähler und Nenner getrennt.`, why: `√(${a * a}/${b * b}) = ${a}/${b}.` }; },
      () => { const r = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13]); return { tex: `\\sqrt{${decTex(r * r / 100)}}`, txt: `√${fmt(r * r / 100)}`, min, retry: `Schreibe ${fmt(r * r / 100)} als ${r * r}/100. Ist ${r * r} eine Quadratzahl?`, why: `√${fmt(r * r / 100)} = ${fmt(r / 10)}.` }; },
      () => ({ tex: "\\frac{22}{7}", txt: "22/7", min, retry: "Teile 22 : 7. Bricht das Ergebnis ab oder wird es periodisch?", why: "22/7 ist ein Bruch, also rational – auch wenn der Wert nahe bei π liegt." }),
    ];
    return pick(rng, L === 1 ? opts.slice(0, 2) : L === 2 ? opts.slice(0, 4) : opts.slice(2))();
  }
  const opts: (() => EinNum)[] = [
    () => ({ tex: "\\pi", txt: "π", min, retry: "π = 3,14159…: Bricht die Dezimalzahl ab oder wiederholt sich ein Block?", why: "π ist irrational." }),
    () => { const n = pick(rng, NON_SQUARES.slice(0, 20)); return { tex: `\\sqrt{${n}}`, txt: `√${n}`, min, retry: `Suche die Quadratzahlen um ${n}: ${Math.floor(Math.sqrt(n))}² = ${Math.floor(Math.sqrt(n)) ** 2} und ${Math.ceil(Math.sqrt(n))}² = ${Math.ceil(Math.sqrt(n)) ** 2}.`, why: `${n} ist keine Quadratzahl, √${n} ist irrational.` }; },
    () => { const n = pick(rng, NON_SQUARES.slice(0, 20)); return { tex: `\\sqrt{${n}}`, txt: `√${n}`, min, retry: `Suche die Quadratzahlen um ${n}: ${Math.floor(Math.sqrt(n))}² = ${Math.floor(Math.sqrt(n)) ** 2} und ${Math.ceil(Math.sqrt(n))}² = ${Math.ceil(Math.sqrt(n)) ** 2}.`, why: `${n} ist keine Quadratzahl, √${n} ist irrational.` }; },
    () => { const d = randInt(rng, 1, 7); let t = ""; for (let k = 1; k <= 4; k++) t += "0".repeat(k - 1) + d; return { tex: `0{,}${t}\\ldots`, txt: `0,${t}…`, min, retry: `Schau auf das Muster 0,${t}…: Wird der wiederkehrende Block immer länger?`, why: "Unendlich und nichtperiodisch – irrational." }; },
    () => { const n = pick(rng, [2, 3, 5, 10]); return { tex: `-\\sqrt{${n}}`, txt: `−√${n}`, min, retry: `Suche die Quadratzahlen um ${n}: ${Math.floor(Math.sqrt(n))}² = ${Math.floor(Math.sqrt(n)) ** 2} und ${Math.ceil(Math.sqrt(n))}² = ${Math.ceil(Math.sqrt(n)) ** 2}. Beachte dann das Minus.`, why: `−√${n} ist irrational.` }; },
  ];
  return pick(rng, L === 3 ? opts.slice(1) : opts.slice(0, 3))();
}

function einordnen(level: Level, rng: Rng): Draft {
  // Mengendiagramm ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ: je Zahl der KLEINSTE Bereich (irrationale Zahlen liegen nur in ℝ, außerhalb von ℚ)
  const extra = sample(rng, [0, 1, 2, 2, 3, 2], level === 1 ? randInt(rng, 1, 2) : level === 2 ? 2 : 3);
  const mins = shuffle(rng, [0, 1, 2, 3, ...extra]);
  const nums: EinNum[] = [];
  for (const mn of mins) nums.push(retry(() => { const x = einNum(level, rng, mn); return nums.some((q) => q.tex === x.tex) ? null : x; }));
  const OPTS = ["ℕ", "ℤ", "ℚ", "ℝ"];
  const REGION = ["natürliche Zahlen ℕ", "ganze Zahlen ℤ", "rationale Zahlen ℚ", "reelle Zahlen ℝ"];
  const mistakes = nums.flatMap((x, left) => [0, 1, 2, 3].filter((j) => j !== x.min).map((right) => ({
    left, right,
    message: right > x.min
      ? `${x.txt} liegt auch in ${OPTS[right]}, aber in einem kleineren Bereich: ${x.why}`
      : `${x.txt} liegt nicht in ${OPTS[right]}: ${x.why}`,
    why: x.why,
    code: right > x.min ? "zb.nicht-kleinster" : x.min === 3 ? "zb.irrational-in-q" : "zb.zu-klein",
  })));
  const y = pick(rng, coin(rng, 0.15) ? nums.filter((q) => q.min === 3) : nums.filter((q) => q.min === 1 || q.min === 2 || (q.min === 0 && coin(rng, 0.3))));
  const sets = [0, 1, 2, 3].filter((j) => j >= y.min);
  return {
    steps: [
      { ...step("Ziehe jede Zahl in den kleinsten Bereich, in dem sie liegt.", [{ t: "match", layout: "nested", left: nums.map((x) => $(x.tex)), right: OPTS, rightLabels: REGION, answer: nums.map((x) => x.min), mistakes }],
        nums[0].tex === "\\pi" ? "Fang bei $\\pi$ an: Liegt sie zwischen 3 und 4? Danach zählen alle größeren Bereiche mit." : nums[0].tex.includes("overline") ? `Schreibe $${nums[0].tex}$ als Bruch. Welcher Bruch ist das?` : `Fang bei $${nums[0].tex}$ an: Ist sie negativ, ein Bruch oder eine Wurzel, die nicht aufgeht?`,
        nums.map((x) => `${x.txt} → ${OPTS[x.min]}`).join(" · "),
        nums.map((x) => wl(x.txt, `${x.why} Kleinster Bereich: ${OPTS[x.min]}.`))), hintRetry: `Prüfe zuerst ${nums[0].txt}: ${nums[0].retry}` },
      { ...step(`In welchen Zahlbereichen liegt ${y.txt}?`, [m`${y.tex}`, multiOf(SET_TXT, sets, [0, 1, 2, 3].map((j) => (j === y.min ? `${y.txt} liegt in ${SET_TXT[j]} – das ist ${y.min === 3 ? "der einzige passende" : "sein kleinster"} Zahlbereich.` : sets.includes(j) ? `Auch dort: ${SET_TXT.slice(y.min, j + 1).join(" ⊂ ")}.` : `${y.txt} liegt nicht in ${SET_TXT[j]}.`)))],
        y.tex === "\\pi" ? "Liegt $\\pi$ zwischen 3 und 4? In welchen größeren Bereichen liegt sie dann auch?" : `Suche den kleinsten Bereich für $${y.tex}$. In welchen größeren Bereichen liegt die Zahl dann auch?`,
        `${y.txt} liegt in ${sets.map((j) => SET_TXT[j]).join(", ")}.`,
        [ws("Kleinster Zahlbereich", `${y.why} Kleinster Zahlbereich: ${SET_TXT[y.min]}.`),
          ws("Alle größeren dazu", `Die Zahlbereiche liegen ineinander. Wer in ${SET_TXT[y.min]} liegt, liegt auch in allen größeren Bereichen${y.min === 3 ? " – hier gibt es keinen größeren" : ""}.`, SET_TXT.slice(y.min).join(" ⊂ ")),
          ws("Antwort", `${y.txt} liegt in ${sets.map((j) => SET_TXT[j]).join(", ")}${y.min === 0 ? " – also in jedem der vier Zahlbereiche." : `; nicht in ${[0, 1, 2, 3].filter((j) => !sets.includes(j)).map((j) => SET_TXT[j]).join(", ")}.`}`)]), hintRetry: `Bestimme zuerst den kleinsten Bereich: ${y.why.replace(/ – /g, ", ")} Welche größeren Bereiche kommen dann dazu?` },
    ],
  };
}

// zahlbereich-aussagen ------------------------------------------------------------

const SETS = ["\\mathbb{N}", "\\mathbb{Z}", "\\mathbb{Q}", "\\mathbb{R}"];
const SET_TXT = ["ℕ", "ℤ", "ℚ", "ℝ"];
const OK_OPTS = ["stimmt", "stimmt nicht"];

interface ElemNum { tex: string; txt: string; /** kleinster Zahlbereich 0 … 3 */ min: number }

function elemNum(rng: Rng, kind: number): ElemNum {
  if (kind === 0) { const n = coin(rng, 0.15) ? 0 : randInt(rng, 1, 40); return { tex: String(n), txt: String(n), min: 0 }; }
  if (kind === 1) { const n = -randInt(rng, 1, 30); return { tex: String(n), txt: fmt(n), min: 1 }; }
  if (kind === 2) {
    const b = randInt(rng, 2, 9), a = retry(() => { const x = randInt(rng, 1, 3 * b); return x % b && gcd(x, b) === 1 ? x : null; });
    const s = coin(rng) ? -1 : 1;
    return coin(rng) ? { tex: frTex(s * a, b), txt: frStr(s * a, b), min: 2 } : { tex: decTex(s * retry(() => { const x = randInt(rng, 11, 99); return x % 10 ? x : null; }) / 10), txt: "", min: 2 };
  }
  const n = pick(rng, [2, 3, 5, 6, 7, 10, 11, 13]);
  return coin(rng, 0.3) ? { tex: "\\pi", txt: "π", min: 3 } : { tex: `\\sqrt{${n}}`, txt: `√${n}`, min: 3 };
}

const WHY_SET = [
  "Natürliche Zahlen sind 0, 1, 2, 3, … – ohne negative Zahlen und ohne Brüche.",
  "Ganze Zahlen sind …, −2, −1, 0, 1, 2, … – ohne Brüche.",
  "Rationale Zahlen lassen sich als Bruch schreiben – Wurzeln wie √2 und π nicht.",
  "Zu ℝ gehören alle Zahlen auf der Zahlengeraden, rationale und irrationale.",
];

const KIND_NAMES = ["natürliche Zahl", "ganze Zahl", "rationale Zahl", "reelle Zahl", "irrationale Zahl"];
const KIND_ART = ["eine", "eine", "eine", "eine", "eine"];
const KIND_PL = ["natürlichen Zahlen", "ganzen Zahlen", "rationalen Zahlen", "reellen Zahlen", "irrationalen Zahlen"];
const NMI = ["nie", "manchmal", "immer"];

/** Beziehung „Eine X ist … auch eine Y“: 0 = nie, 1 = manchmal, 2 = immer (Index 4 = irrational) */
function relation(x: number, y: number): number {
  if (x === 4 && y === 4) return 2;
  if (x === 4) return y === 3 ? 2 : 0;
  if (y === 4) return x === 3 ? 1 : 0;
  return x <= y ? 2 : 1;
}
const EXAMPLE: Record<string, string> = {
  "1-0": "−2 ist ganz, aber nicht natürlich; 5 ist beides.",
  "2-0": "3/4 ist rational, aber nicht natürlich; 5 ist beides.",
  "2-1": "1/2 ist rational, aber nicht ganz; −3 ist beides.",
  "3-0": "√2 ist reell, aber nicht natürlich; 7 ist beides.",
  "3-1": "0,5 ist reell, aber nicht ganz; −4 ist beides.",
  "3-2": "√2 ist reell, aber nicht rational; 1/3 ist beides.",
  "3-4": "√2 ist reell und irrational; 5 ist reell, aber rational.",
};

const PROP_STATEMENTS: { t: string; a: number; why: string }[] = [
  { t: "Eine abbrechende Dezimalzahl ist … rational.", a: 2, why: "Abbrechende Dezimalzahlen sind Zehnerbrüche, z. B. 0,25 = 25/100." },
  { t: "Eine periodische Dezimalzahl ist … irrational.", a: 0, why: "Periodische Dezimalzahlen lassen sich immer als Bruch schreiben, z. B. 0,3̅ = 1/3." },
  { t: "Die Quadratwurzel einer natürlichen Zahl ist … rational.", a: 1, why: "√9 = 3 ist rational, √2 nicht." },
  { t: "Ein Bruch aus zwei natürlichen Zahlen ist … eine natürliche Zahl.", a: 1, why: "6/3 = 2 ist natürlich, 1/2 nicht." },
  { t: "Eine negative Zahl ist … eine natürliche Zahl.", a: 0, why: "Natürliche Zahlen sind 0, 1, 2, 3, … – keine davon ist negativ." },
  { t: "Eine unendliche Dezimalzahl ist … irrational.", a: 1, why: "0,3̅ ist unendlich und rational; √2 ist unendlich und irrational." },
  { t: "Eine unendliche, nichtperiodische Dezimalzahl ist … irrational.", a: 2, why: "Genau das bedeutet irrational." },
  { t: "Die Kubikwurzel einer natürlichen Zahl ist … rational.", a: 1, why: "∛8 = 2 ist rational, ∛2 nicht." },
];

interface Prop { key: string; txt: string; /** gilt immer in ℕ, ℤ, ℚ, ℝ, irrationale Zahlen */ sets: number[]; ex: (rng: Rng) => { gap: Inline[]; show: string; instr?: string }; bad: string[] }

const SET5 = ["ℕ", "ℤ", "ℚ", "ℝ", "irrationale Zahlen"];
const rt = (rng: Rng) => pick(rng, [2, 3, 5, 6, 7, 10, 11]);
const posFr = (rng: Rng): [number, number] => { const b = randInt(rng, 2, 9); const a = retry(() => { const x = randInt(rng, 2, 3 * b); return x % b && gcd(x, b) === 1 ? x : null; }); return [a, b]; };

/** Rechenweg der Beispielaufgabe je Eigenschaft (Aussagen Stufe 3) */
const PROP_HOW: Record<string, string> = {
  mitte: "Die Mitte zweier Zahlen: beide addieren und durch 2 teilen. Die Wurzeln heben sich auf.",
  gegen: "Die Gegenzahl hat dasselbe Zahlenstück mit dem entgegengesetzten Vorzeichen.",
  kehr: "Beim Kehrwert tauschen Zähler und Nenner die Plätze; das Vorzeichen bleibt.",
  diff: "Die Wurzel kommt in beiden Teilen vor und hebt sich beim Abziehen auf. Es bleibt die ganze Zahl.",
  quot: "Unter einer Wurzel darf man dividieren: √a : √b = √(a : b). Danach die Wurzel ziehen.",
  summe: "Die Wurzelteile haben entgegengesetztes Vorzeichen und heben sich auf. Es bleiben die ganzen Zahlen: addieren.",
  halb: "Die Hälfte nehmen heißt durch 2 teilen. Beim Bruch wird dabei der Nenner doppelt so groß.",
  quadrat: "Beim Quadrieren wird jeder Faktor quadriert: (k · √a)² = k² · a.",
  produkt: "Unter einer Wurzel darf man multiplizieren: √a · √b = √(a · b). Danach die Wurzel ziehen.",
  wurzel: "Ziehe zuerst die Wurzel im Kopf: Liegt der Wert zwischen zwei Quadratzahlen, geht die Wurzel nicht auf.",
  doppelt: "Erst mal 2 rechnen, dann 1 abziehen. Dafür 1 als Bruch mit demselben Nenner schreiben.",
  quadrat2: "Die Wurzel und das Quadrat heben sich auf: (√a)² = a. Danach 2 abziehen.",
  drittel: "Ein Drittel nehmen heißt durch 3 teilen. Als Bruch: Die Zahl kommt in den Zähler, 3 in den Nenner.",
};

const PROPS: Prop[] = [
  { key: "mitte", txt: "Die Mitte zweier Zahlen aus dem Zahlbereich liegt wieder im Zahlbereich.", sets: [2, 3],
    ex: (rng) => { const a = rt(rng); return { gap: [$(`\\text{Mitte von } \\sqrt{${a}} \\text{ und } -\\sqrt{${a}}: `), nGap(0)], show: `(√${a} + (−√${a})) : 2 = 0` }; },
    bad: ["Die Mitte von 1 und 2 ist 1,5 – keine natürliche Zahl.", "Die Mitte von 1 und 2 ist 1,5 – keine ganze Zahl.", "", "", "Die Mitte von √2 und −√2 ist 0 – rational."] },
  { key: "gegen", txt: "Die Gegenzahl einer Zahl aus dem Zahlbereich liegt wieder im Zahlbereich.", sets: [1, 2, 3, 4],
    ex: (rng) => { const [a, b] = posFr(rng); return { gap: ["Gegenzahl von ", $(frTex(-a, b)), ": ", fracGap(a, b)], show: `Gegenzahl von ${frStr(-a, b)} ist ${frStr(a, b)}` }; },
    bad: ["Die Gegenzahl von 3 ist −3 – keine natürliche Zahl.", "", "", "", ""] },
  { key: "kehr", txt: "Der Kehrwert einer Zahl (≠ 0) aus dem Zahlbereich liegt wieder im Zahlbereich.", sets: [2, 3, 4],
    ex: (rng) => { const [a, b] = posFr(rng); const s = coin(rng) ? -1 : 1; return { gap: ["Kehrwert von ", $(frTex(s * a, b)), ": ", fracGap(s * b, a)], show: `Kehrwert von ${frStr(s * a, b)} ist ${frStr(s * b, a)}` }; },
    bad: ["Der Kehrwert von 2 ist 1/2 – keine natürliche Zahl.", "Der Kehrwert von 2 ist 1/2 – keine ganze Zahl.", "", "", ""] },
  { key: "diff", txt: "Die Differenz zweier Zahlen aus dem Zahlbereich liegt wieder im Zahlbereich.", sets: [1, 2, 3],
    ex: (rng) => { const a = rt(rng), k = randInt(rng, 2, 9); return { gap: [$(`(${k} + \\sqrt{${a}}) - \\sqrt{${a}} = `), nGap(k)], show: `(${k} + √${a}) − √${a} = ${k}` }; },
    bad: ["2 − 5 = −3 ist keine natürliche Zahl.", "", "", "", "(3 + √2) − √2 = 3 ist rational."] },
  { key: "quot", txt: "Der Quotient zweier Zahlen aus dem Zahlbereich (Divisor ≠ 0) liegt wieder im Zahlbereich.", sets: [2, 3],
    ex: (rng) => { const a = rt(rng), mm = randInt(rng, 2, 6); return { gap: [$(`\\sqrt{${a * mm * mm}} : \\sqrt{${a}} = `), nGap(mm, { mistakes: [mk(mm * mm, "Unter der Wurzel dividieren – dann noch die Wurzel ziehen.")] })], show: `√${a * mm * mm} : √${a} = √${mm * mm} = ${mm}` }; },
    bad: ["1 : 2 = 1/2 ist keine natürliche Zahl.", "1 : 2 = 1/2 ist keine ganze Zahl.", "", "", "√8 : √2 = 2 ist rational."] },
  { key: "summe", txt: "Die Summe zweier Zahlen aus dem Zahlbereich liegt wieder im Zahlbereich.", sets: [0, 1, 2, 3],
    ex: (rng) => { const a = rt(rng), k = randInt(rng, 1, 9), l = randInt(rng, 1, 9); return { gap: [$(`(${k} + \\sqrt{${a}}) + (${l} - \\sqrt{${a}}) = `), nGap(k + l)], show: `(${k} + √${a}) + (${l} − √${a}) = ${k + l}` }; },
    bad: ["", "", "", "", "√2 + (−√2) = 0 ist rational."] },
  { key: "halb", txt: "Die Hälfte einer Zahl aus dem Zahlbereich liegt wieder im Zahlbereich.", sets: [2, 3, 4],
    ex: (rng) => { const [a, b] = posFr(rng); return { gap: ["Hälfte von ", $(frTex(a, b)), ": ", fracGap(a, 2 * b)], show: `${frStr(a, b)} : 2 = ${frStr(a, 2 * b)}` }; },
    bad: ["Die Hälfte von 3 ist 1,5 – keine natürliche Zahl.", "Die Hälfte von 3 ist 1,5 – keine ganze Zahl.", "", "", ""] },
  { key: "quadrat", txt: "Das Quadrat einer Zahl aus dem Zahlbereich liegt wieder im Zahlbereich.", sets: [0, 1, 2, 3],
    ex: (rng) => { const a = rt(rng), k = randInt(rng, 2, 5); return { gap: [$(`(${k}\\sqrt{${a}})^2 = `), nGap(k * k * a, { mistakes: [mk(k * a, "Auch der Faktor vor der Wurzel wird quadriert.")] })], show: `(${k}√${a})² = ${k * k} · ${a} = ${k * k * a}` }; },
    bad: ["", "", "", "", "(√2)² = 2 ist rational."] },
  { key: "produkt", txt: "Das Produkt zweier Zahlen aus dem Zahlbereich liegt wieder im Zahlbereich.", sets: [0, 1, 2, 3],
    ex: (rng) => { const a = rt(rng), mm = randInt(rng, 2, 5); return { gap: [$(`\\sqrt{${a}} \\cdot \\sqrt{${a * mm * mm}} = `), nGap(a * mm, { mistakes: [mk(a * a * mm * mm, "Die Wurzel musst du noch ziehen.")] })], show: `√${a} · √${a * mm * mm} = √${a * a * mm * mm} = ${a * mm}` }; },
    bad: ["", "", "", "", "√2 · √2 = 2 ist rational."] },
  { key: "wurzel", txt: "Die Quadratwurzel einer nichtnegativen Zahl aus dem Zahlbereich liegt wieder im Zahlbereich.", sets: [3, 4],
    ex: (rng) => { const n = pick(rng, NON_SQUARES.slice(0, 20)); return { instr: "Entscheide.", gap: [$(`\\sqrt{${n}}`), " ist ", selMix(rng, ["rational", "irrational"], 1, [{ option: 0, message: `${n} ist keine Quadratzahl.` }]), "."], show: `√${n} ist irrational` }; },
    bad: ["√2 ist keine natürliche Zahl.", "√2 ist keine ganze Zahl.", "√2 ist irrational, obwohl 2 rational ist.", "", ""] },
  { key: "doppelt", txt: "Das Doppelte einer Zahl aus dem Zahlbereich, vermindert um 1, liegt wieder im Zahlbereich.", sets: [1, 2, 3, 4],
    ex: (rng) => { const [a, b] = posFr(rng); return { gap: ["2 · ", $(frTex(a, b)), " − 1 = ", fracGap(2 * a - b, b)], show: `2 · ${frStr(a, b)} − 1 = ${frStr(2 * a - b, b)}` }; },
    bad: ["2 · 0 − 1 = −1 ist keine natürliche Zahl.", "", "", "", ""] },
  { key: "quadrat2", txt: "Das Quadrat einer Zahl aus dem Zahlbereich, vermindert um 2, liegt wieder im Zahlbereich.", sets: [1, 2, 3],
    ex: (rng) => { const a = rt(rng); return { gap: [$(`(\\sqrt{${a}})^2 - 2 = `), nGap(a - 2, { mistakes: [mk(a, "Die 2 musst du noch abziehen.")] })], show: `(√${a})² − 2 = ${a - 2}` }; },
    bad: ["1² − 2 = −1 ist keine natürliche Zahl.", "", "", "", "(√2)² − 2 = 0 ist rational."] },
  { key: "drittel", txt: "Ein Drittel einer Zahl aus dem Zahlbereich liegt wieder im Zahlbereich.", sets: [2, 3, 4],
    ex: (rng) => { const a = retry(() => { const x = randInt(rng, 1, 20); return x % 3 ? x : null; }); return { gap: [`${a} : 3 = `, fracGap(a, 3)], show: `${a} : 3 = ${frStr(a, 3)}` }; },
    bad: ["1 : 3 = 1/3 ist keine natürliche Zahl.", "1 : 3 = 1/3 ist keine ganze Zahl.", "", "", ""] },
];

function aussagen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const kinds = shuffle(rng, [0, 1, 2, 3]).slice(0, 3);
    const rows: Inline[][][] = [];
    const lines: string[] = [];
    const xs: string[] = [];
    for (const k of kinds) {
      const x = elemNum(rng, k);
      xs.push(x.tex);
      const set = randInt(rng, 0, 3);
      const notIn = coin(rng, 0.3);
      const inSet = x.min <= set;
      const truth = notIn ? !inSet : inSet;
      const sym = notIn ? "\\notin" : "\\in";
      const msg = inSet
        ? (x.min === set ? `Doch: Die Zahl liegt in ${SET_TXT[set]}.` : `Die Zahl liegt schon in ${SET_TXT[x.min]} – und ${SET_TXT[x.min]} ist ein Teil von ${SET_TXT[set]} (${SET_TXT.slice(x.min, set + 1).join(" ⊂ ")}).`)
        : `Prüfe noch einmal: ${WHY_SET[set]}`;
      rows.push([[$(`${x.tex} ${sym} ${SETS[set]}`)], [sel(OK_OPTS, truth ? 0 : 1, [{ option: truth ? 1 : 0, message: msg, code: "zb.element" }])]]);
      lines.push(`${$(`${x.tex} ${sym} ${SETS[set]}`)} ${truth ? "stimmt" : "stimmt nicht"} (kleinster Zahlbereich: ${SET_TXT[x.min]})`);
    }
    return {
      steps: [step("Stimmt die Aussage?", [table([["Aussage"], ["stimmt?"]], rows)],
        `Prüfe zuerst $${xs[0]}$: Welcher ist ihr kleinster Zahlbereich? Danach zählen alle größeren mit.`,
        lines.join(" · "), [wl("Kette", "ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ"), ...lines.map((l) => wl("Prüfen", l))])],
    };
  }
  if (level === 2) {
    const items: { t: string; a: number; why: string; retry?: string }[] = [];
    const pairs = shuffle(rng, [0, 1, 2, 3, 4].flatMap((x) => [0, 1, 2, 3, 4].filter((y) => y !== x).map((y) => [x, y] as [number, number])));
    const nSet = coin(rng, 0.6) ? 2 : 3;
    const WITNESS = ["5", "−2", "1/2", "√2", "√2"];
    for (const [x, y] of pairs.slice(0, nSet)) {
      const a = relation(x, y);
      const why = a === 2 ? `Jede ${KIND_NAMES[x]} gehört auch zu den ${KIND_PL[y]}.`
        : a === 0 ? `Keine ${KIND_NAMES[x]} ist ${KIND_ART[y]} ${KIND_NAMES[y]}.` : (EXAMPLE[`${x}-${y}`] ?? "Es gibt Beispiele dafür und dagegen.");
      const w = WITNESS[x];
      const retry = a === 0
        ? `Findest du irgendeine ${KIND_NAMES[x]}, die doch ${KIND_ART[y]} ${KIND_NAMES[y]} ist? Dass ein einzelnes Beispiel nicht passt, zeigt „nie“ noch nicht.`
        : a === 2
          ? `Prüfe ${w}: Ist ${w} ${KIND_ART[y]} ${KIND_NAMES[y]}? Reicht das schon für „immer“?`
          : `Prüfe ${w}: Ist ${w} ${KIND_ART[y]} ${KIND_NAMES[y]}? Suche dann ein Gegenbeispiel.`;
      items.push({ t: `Eine ${KIND_NAMES[x]} ist … auch ${KIND_ART[y]} ${KIND_NAMES[y]}.`, a, why, retry });
    }
    items.push(...sample(rng, PROP_STATEMENTS, 3 - nSet));
    const order = shuffle(rng, items);
    const content: Content[] = order.map((it) => {
      const [before, after] = it.t.split("…");
      const msgs = [0, 1, 2].filter((o) => o !== it.a).map((o) => ({
        option: o,
        message: o === 2 ? "„Immer“ stimmt nur, wenn es kein Gegenbeispiel gibt – suche eins." : o === 0 ? "„Nie“ stimmt nur, wenn es kein einziges Beispiel gibt – gibt es wirklich keins?" : it.a === 2 ? "Findest du ein Gegenbeispiel? Wenn nicht, gilt es immer." : "Gibt es überhaupt ein Beispiel?",
        why: it.why, code: "zb.nie-manchmal-immer",
      }));
      return text(before.trim() + " ", sel(NMI, it.a, msgs), " " + after.trim());
    });
    return {
      steps: [{ ...step("Wähle nie, manchmal oder immer.", content,
        `Prüfe den ersten Satz „${order[0].t}“ mit 2 Beispielen. Reicht ein Gegenbeispiel, um ihn zu widerlegen?`,
        order.map((it) => `${it.t.replace("…", NMI[it.a])} ${it.why}`).join(" "),
        order.map((it) => wl(NMI[it.a], `${it.t.replace("…", NMI[it.a])} ${it.why}`))), hintRetry: order[0].retry ?? `Prüfe den ersten Satz: ${order[0].why.replace(/ – /g, ", ").replace(/z\. B\./g, "zum Beispiel")} Welche Antwort passt dann, nie, manchmal oder immer?` }],
    };
  }
  const p = pick(rng, PROPS);
  const ex = p.ex(rng);
  const msgs = [0, 1, 2, 3, 4].map((i) => (p.sets.includes(i) ? `Auch ${i === 4 ? "bei den irrationalen Zahlen" : `in ${SET5[i]}`} gilt das – prüfe es noch einmal.` : p.bad[i] || undefined));
  return {
    steps: [
      step(ex.instr ?? "Berechne.", [text(...ex.gap)], (() => {
        const lhs = ex.show.split(" = ")[0];
        if (p.key === "wurzel") { const rad = ex.show.match(/√(\d+)/)?.[1] ?? ""; return `Liegt ${rad} zwischen zwei Quadratzahlen? Was heißt das für √${rad}?`; }
        if (p.key === "gegen") { const x = ex.show.replace(/^Gegenzahl von /, "").split(" ist ")[0]; return `Welches Vorzeichen hat ${x}? Wie ändert es sich beim Gegenzahl-Bilden?`; }
        if (p.key === "kehr") { const x = ex.show.replace(/^Kehrwert von /, "").split(" ist ")[0]; return `Vertausche bei ${x} Zähler und Nenner. Schreibe den neuen Bruch auf.`; }
        return `Rechne ${lhs} aus. Was zeigt das für „${p.txt}“?`;
      })(), ex.show,
        [ws("Vorgehen", PROP_HOW[p.key] ?? "Rechne das Beispiel genau aus."), ws("Rechnung", "Mit den Zahlen der Aufgabe. Das Ergebnis brauchst du im nächsten Schritt als Beispiel für die Aussage.", ex.show)]),
      { ...step(`${p.txt} Für welche Mengen gilt das immer?`, [multiOf(SET5, p.sets, msgs)],
        `Prüfe die 4 Zahlbereiche und die irrationalen Zahlen einzeln. Findest du jeweils ein Gegenbeispiel?`,
        `Beispiel: ${ex.show}. Die Aussage gilt immer bei ${p.sets.map((i) => (i === 4 ? "den irrationalen Zahlen" : SET5[i])).join(", ")}.`,
        [wl("Beispiel", ex.show), ...[0, 1, 2, 3, 4].map((i) => wl(SET5[i], p.sets.includes(i) ? "gilt immer" : p.bad[i] || "gilt nicht immer"))]), hintRetry: `Dein Beispiel ${ex.show}. Prüfe damit die Mengen der Reihe nach, wo findest du ein Gegenbeispiel?` },
    ],
  };
}

// zahlbereich-beispiele -----------------------------------------------------------

/** a/b als Dezimalzahl: abbrechend mit „=“, sonst „≈ 0,333…“ */
function decOf(a: number, b: number): string {
  const per = frToPer({ num: a, den: b });
  return per ? `${frStr(a, b)} = ${perText(per)} ≈ ${fmt(r6(Math.floor((a / b) * 1000) / 1000))}…` : `${frStr(a, b)} = ${fmt(r6(a / b))}`;
}

function beispiele(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [a, b, c, d] = retry(() => {
      const b = randInt(rng, 2, 9), d = randInt(rng, 2, 9);
      const a = randInt(rng, 1, 2 * b), c = randInt(rng, 1, 2 * d);
      const lo = a / b, hi = c / d;
      if (gcd(a, b) !== 1 || gcd(c, d) !== 1 || hi - lo < 0.06 || hi - lo > 0.6 || b === d) return null;
      return [a, b, c, d];
    });
    const lo = a / b, hi = c / d;
    const ex = retry(() => { const x = Math.round((lo + (hi - lo) * (0.2 + rng() * 0.6)) * 100) / 100; return x > lo && x < hi ? x : null; });
    return {
      steps: [{ ...step("Gib eine rationale Zahl als Dezimalzahl an, die zwischen den beiden Brüchen liegt.",
        [text($(`${frTex(a, b)} < x < ${frTex(c, d)}`), "     x = ", nGap(ex, { accept: `x > ${a}/${b} and x < ${c}/${d}` }))],
        `Teile ${a} durch ${b} und ${c} durch ${d}. Zwischen welchen Dezimalzahlen liegt deine Zahl dann?`,
        `${decOf(a, b)} und ${decOf(c, d)}; z. B. ${fmt(ex)} liegt dazwischen. Jede abbrechende Dezimalzahl ist rational.`,
        [ws("Brüche umwandeln", "Teile Zähler durch Nenner, dann siehst du, zwischen welchen Dezimalzahlen die gesuchte Zahl liegt.", decOf(a, b), decOf(c, d)),
          ws("Zahl dazwischen wählen", `Suche eine Dezimalzahl, die größer als ${fmt(r6(Math.round(lo * 1000) / 1000))}… und kleiner als ${fmt(r6(Math.round(hi * 1000) / 1000))}… ist. Eine abbrechende Dezimalzahl mit zwei Nachkommastellen passt.`, `${fmt(r6(Math.round(lo * 1000) / 1000))}… < ${fmt(ex)} < ${fmt(r6(Math.round(hi * 1000) / 1000))}…`),
          ws("Warum rational?", "Eine abbrechende Dezimalzahl lässt sich als Bruch mit Nenner 10, 100, … schreiben. Damit ist sie rational.", `${fmt(ex)} = ${Math.round(ex * 100)}/100`)]), hintRetry: `${decOf(a, b)} und ${decOf(c, d)}. Welche Zahl mit zwei Nachkommastellen liegt dazwischen?` }],
    };
  }
  if (level === 2) {
    const start = retry(() => { const s = String(randInt(rng, 11, 88)); return s[0] !== s[1] && !/[09]/.test(s) ? s : null; });
    const z = randInt(rng, 0, 4);
    const d0 = start[0], d1 = start[1];
    const periodic = `${z},${start.repeat(7)}…`;
    const withPre = `${z},${start}${d1.repeat(12)}…`;
    let grow = "";
    for (let k = 1; grow.length < 14; k++) grow += d0 + d1.repeat(k);
    const growTxt = `${z},${grow.slice(0, 14)}…`;
    let zeros = "";
    for (let k = 1; zeros.length < 14; k++) zeros += start + "0".repeat(k);
    const zerosTxt = `${z},${zeros.slice(0, 14)}…`;
    let count = start;
    for (let k = Number(start) + 1; count.length < 14; k++) count += String(k);
    const countTxt = `${z},${count.slice(0, 14)}…`;
    const endTxt = `${z},${start}${randInt(rng, 1, 9)}`;
    const wantRational = coin(rng);
    const irr = shuffle(rng, [growTxt, zerosTxt, countTxt]);
    const correct = wantRational ? pick(rng, [periodic, withPre]) : irr[0];
    const IRR_MSG = "Hier wird das Muster immer länger – es wiederholt sich kein fester Block. Das ist irrational.";
    const wrong: Opt[] = wantRational
      ? irr.map((t) => ({ text: t, msg: t === countTxt ? "Hier werden die Zahlen immer weiter hochgezählt – keine Periode, irrational." : IRR_MSG }))
      : [{ text: periodic, msg: `Hier wiederholt sich immer „${start}“ – periodisch, also rational.` },
         { text: withPre, msg: `Ab der zweiten Stelle wiederholt sich immer die ${d1} – periodisch, also rational.` },
         { text: endTxt, msg: "Diese Dezimalzahl bricht ab – also rational." }];
    const instr = wantRational ? `Welche Fortsetzung von ${z},${start}… ergibt eine rationale Zahl?` : `Welche Fortsetzung von ${z},${start}… ergibt eine irrationale Zahl?`;
    return {
      steps: [{ ...step(instr, [choiceOf(rng, correct, wrong)],
        `Vergleiche die vier Fortsetzungen von ${z},${start}…: Bei welcher wiederholt sich derselbe Block?`,
        wantRational ? `${correct} ist periodisch, also rational.` : `${correct}: ${correct === countTxt ? "Es wird immer weiter hochgezählt" : "Das Muster wird immer länger"}, es gibt keine Periode – irrational.`,
        [ws("Frage", wantRational ? "Gesucht ist eine Dezimalzahl, die bricht ab oder bei der sich ein fester Ziffernblock immer wiederholt (Periode). Dann lässt sie sich als Bruch schreiben." : "Gesucht ist eine unendliche Dezimalzahl ohne Periode: Sie bricht nicht ab und kein fester Ziffernblock wiederholt sich. Dann lässt sie sich nicht als Bruch schreiben."),
          ws("Passende Fortsetzung", wantRational ? `Bei ${correct} ${correct === periodic ? `wiederholt sich immer „${start}“` : `wiederholt sich ab der zweiten Stelle immer die ${d1}`}: Es gibt eine Periode, die Zahl ist rational.` : `Bei ${correct} ${correct === countTxt ? "wird immer weiter hochgezählt" : "wird das Muster immer länger"}: Es gibt keine Periode, die Zahl ist irrational.`, correct),
          ...wrong.map((w) => ws(`Nicht ${w.text}`, w.msg ?? ""))]), hintRetry: `Schau, wie die Ziffern nach ${z},${start} weitergehen: Kommt ein fester Block immer wieder, oder wird das Muster immer länger?` }],
    };
  }
  if (coin(rng)) {
    const k = randInt(rng, 2, 9);
    const opts = Array.from({ length: 2 * k }, (_, i) => k * k + 1 + i);
    const [e1, e2] = sample(rng, opts, 2);
    const acc = `x > ${k * k} and x < ${(k + 1) * (k + 1)}`;
    const ms: Mistake[] = [mk(k * k, `√${k * k} = ${k} liegt nicht zwischen ${k} und ${k + 1}, und ${k} ist rational.`, undefined, "zb.quadratzahl"), mk((k + 1) * (k + 1), `√${(k + 1) ** 2} = ${k + 1} ist rational und liegt auf dem Rand.`, undefined, "zb.quadratzahl"), mk(k, `√${k} ist kleiner als ${k}.`), mk(k + 1, `√${k + 1} ist kleiner als ${k}.`)];
    return {
      steps: [{ ...step(`Gib zwei verschiedene irrationale Zahlen zwischen ${k} und ${k + 1} als Wurzel aus einer natürlichen Zahl an.`,
        [m`\sqrt{${num(e1, { decimal: false, signed: false, width: 3, accept: acc, distinct: "w", mistakes: ms })}} \quad\text{und}\quad \sqrt{${num(e2, { decimal: false, signed: false, width: 3, accept: acc, distinct: "w", mistakes: ms })}}`],
        `Quadriere die Grenzen: Welche natürlichen Zahlen liegen zwischen ${k}² und ${k + 1}²?`,
        `${k}² = ${k * k} und ${k + 1}² = ${(k + 1) ** 2}. Jede Zahl dazwischen ist keine Quadratzahl, z. B. √${e1} und √${e2}.`,
        [wl("Grenzen quadrieren", `${k}² = ${k * k}, ${k + 1}² = ${(k + 1) ** 2}`), wl("Radikand wählen", `${k * k + 1} bis ${(k + 1) ** 2 - 1} sind keine Quadratzahlen – ihre Wurzeln sind irrational.`)]), hintRetry: `${k}² = ${k * k} und ${k + 1}² = ${(k + 1) ** 2}. Welche Zahlen dazwischen sind keine Quadratzahlen?` }],
    };
  }
  const n = pick(rng, NON_SQUARES.filter((x) => x <= 40));
  const tenth = coin(rng, 0.35);
  const f = tenth ? 10 : 100;
  const lo = Math.floor(Math.sqrt(n) * f) / f, hi = r6(lo + 1 / f);
  const loS = fmt(r6(lo)), hiS = fmt(hi);
  const topSquare = isSquare(r6(hi * hi));
  const ms: Mistake[] = [mk(n - 1, `√${n - 1} ist zu klein.`, "Quadriere beide Grenzen und suche die natürliche Zahl zwischen den Quadraten."), mk(n + 1, topSquare ? `√${n + 1} = ${fmt(hi)} liegt genau auf der oberen Grenze – gesucht ist die Wurzel dazwischen.` : `√${n + 1} ist zu groß.`)];
  return {
    steps: [{ ...step(`Zwischen ${loS} und ${hiS} liegt genau eine Wurzel aus einer natürlichen Zahl. Gib sie an.`,
      [m`\sqrt{${num(n, { decimal: false, signed: false, width: 3, mistakes: ms })}}`],
      `Quadriere ${loS} und ${hiS}. Welche natürliche Zahl liegt zwischen den Quadraten?`,
      `${loS}² = ${fmt(r6(lo * lo))} und ${hiS}² = ${fmt(r6(hi * hi))}. Dazwischen liegt nur ${n}. ${n} ist keine Quadratzahl, √${n} ist also irrational.`,
      [wl("Grenzen quadrieren", `${loS}² = ${fmt(r6(lo * lo))}, ${hiS}² = ${fmt(r6(hi * hi))}`), wl("Zahl finden", `Dazwischen liegt ${n}.`)]), hintRetry: `${loS}² = ${fmt(r6(lo * lo))} und ${hiS}² = ${fmt(r6(hi * hi))}. Welche natürliche Zahl liegt dazwischen?` }],
  };
}

// zahlbereich-ordnen ---------------------------------------------------------------

interface SortItem { tex: string; v: number; txt: string }

function ordnen(level: Level, rng: Rng): Draft {
  let items: SortItem[];
  const groups: number[][] = [];
  if (level === 1) {
    items = retry(() => {
      const roots = sample(rng, NON_SQUARES.filter((x) => x <= 50), 3).map((n) => ({ tex: `\\sqrt{${n}}`, v: Math.sqrt(n), txt: `√${n}` }));
      if (coin(rng, 0.5)) roots[2] = coin(rng) ? { tex: "\\pi", v: Math.PI, txt: "π" } : (() => { const d = randInt(rng, 1, 8), z = randInt(rng, 1, 6); return { tex: `${z}{,}\\overline{${d}}`, v: z + d / 9, txt: `${z},${d}̅` }; })();
      const ints = sample(rng, [1, 2, 3, 4, 5, 6, 7], 2).map((n) => ({ tex: String(n), v: n, txt: String(n) }));
      const all = [...roots, ...ints];
      const vs = all.map((x) => x.v).sort((a, b) => a - b);
      return vs.every((v, i) => i === 0 || v - vs[i - 1] > 0.05) ? all : null;
    });
  } else if (level === 2) {
    const d = randInt(rng, 1, 7), e = d + 1;
    const pool: SortItem[] = [
      { tex: `0{,}${d}${d}`, v: d * 11 / 100, txt: `0,${d}${d}` },
      { tex: `0{,}\\overline{${d}}`, v: d / 9, txt: `0,${d}̅` },
      { tex: frTex(d, 9), v: d / 9 + 1e-12, txt: frStr(d, 9) },
      { tex: `0{,}${d}${e}`, v: (10 * d + e) / 100, txt: `0,${d}${e}` },
      { tex: `0{,}\\overline{${d}${e}}`, v: (10 * d + e) / 99, txt: `0,${d}̅${e}̅` },
      { tex: `0{,}${d}\\overline{${e}}`, v: d / 10 + e / 90, txt: `0,${d}${e}̅` },
      { tex: `0{,}${d}${d}${d}`, v: d * 111 / 1000, txt: `0,${d}${d}${d}` },
    ];
    items = retry(() => {
      const s = sample(rng, pool, 5);
      const hasPer = s.some((x) => x.txt === `0,${d}̅`), hasFrac = s.some((x) => x.txt === frStr(d, 9));
      return s.filter((x) => x.txt.includes("̅")).length >= 2 ? (hasPer && hasFrac && coin(rng, 0.5) ? s : !(hasPer && hasFrac) ? s : null) : null;
    });
  } else {
    items = retry(() => {
      const out: SortItem[] = [];
      for (const n of sample(rng, NON_SQUARES.filter((x) => x <= 20), 2)) out.push({ tex: `-\\sqrt{${n}}`, v: -Math.sqrt(n), txt: `−√${n}` });
      const b = randInt(rng, 2, 7), a = retry(() => { const x = randInt(rng, b + 1, 4 * b); return gcd(x, b) === 1 ? x : null; });
      out.push({ tex: frTex(-a, b), v: -a / b, txt: frStr(-a, b) });
      const kind = pick(rng, ["int", "dec"]);
      if (kind === "int") { const k = -randInt(rng, 1, 4); out.push({ tex: String(k), v: k, txt: fmt(k) }); }
      else { const k = -randInt(rng, 11, 39) / 10; out.push({ tex: decTex(k), v: k, txt: fmt(k) }); }
      const n2 = pick(rng, NON_SQUARES.filter((x) => x <= 10));
      out.push(coin(rng) ? { tex: `\\sqrt{${n2}}`, v: Math.sqrt(n2), txt: `√${n2}` } : (() => { const q = randInt(rng, 2, 7), p = retry(() => { const x = randInt(rng, 1, 3 * q); return gcd(x, q) === 1 ? x : null; }); return { tex: frTex(p, q), v: p / q, txt: frStr(p, q) }; })());
      const vs = out.map((x) => x.v).sort((x, y) => x - y);
      return vs.every((v, i) => i === 0 || v - vs[i - 1] > 0.04) ? out : null;
    });
  }
  const shown = retry(() => { const o = shuffle(rng, items); return o.every((x, i) => i === 0 || x.v >= o[i - 1].v - 1e-9) ? null : o; });
  const sorted = [...shown.keys()].sort((i, j) => shown[i].v - shown[j].v);
  // gleich große Zahlen (0,d̅ und d/9) sind gleichrangig
  for (let i = 0; i + 1 < sorted.length; i++) if (Math.abs(shown[sorted[i]].v - shown[sorted[i + 1]].v) < 1e-9) groups.push([sorted[i], sorted[i + 1]]);
  const byLen = [...shown.keys()].sort((i, j) => shown[i].txt.replace(/[^0-9]/g, "").length - shown[j].txt.replace(/[^0-9]/g, "").length || shown[i].v - shown[j].v);
  const byAbs = [...shown.keys()].sort((i, j) => Math.abs(shown[i].v) - Math.abs(shown[j].v));
  const negs = shown.filter((x) => x.v < 0);
  const mistakes = [
    ...(level === 2 ? [{ order: byLen, message: "Mehr Ziffern heißt nicht größer. Schreib alle Zahlen mit vier Nachkommastellen aus und vergleiche Stelle für Stelle.", code: "zb.ordnen-stellen" }] : []),
    ...(level === 3 ? [{ order: byAbs, message: "Bei negativen Zahlen ist die mit dem größeren Betrag die kleinere.", code: "zb.ordnen-betrag" }] : []),
  ].filter((mm) => mm.order.join() !== sorted.join());
  const listTxt = sorted.map((i) => shown[i].txt).join(" < ").replace(/ < (?=[^<]*$)/, " < ");
  const approx = sorted.map((i) => `${shown[i].txt} ≈ ${fmt(r6(Math.round(shown[i].v * 10000) / 10000))}`).join("; ");
  const node: Content = { t: "sort", items: shown.map((x) => $(x.tex)), answer: sorted, direction: "die kleinste Zahl zuerst", ...(groups.length ? { groups } : {}), ...(mistakes.length ? { mistakes } : {}) };
  return {
    steps: [{ ...step("Ordne die Zahlen der Größe nach.", [node],
      level === 1 ? `Vergleiche $${items[0].tex}$ mit $${items[1].tex}$: Zwischen welchen ganzen Zahlen liegen sie?` : level === 2 ? `Schreib $${items[0].tex}$ mit vier Nachkommastellen. Welche Stelle entscheidet beim Vergleichen zuerst?` : `Bei negativen Zahlen zählt der Betrag: Vergleiche $${negs[0].tex}$ und $${negs[1].tex}$. Welche ist kleiner?`,
      `${listTxt}${groups.length ? " (gleich groß sind die Zahlen mit gleichem Wert)" : ""}`,
      [wl("Näherungswerte", approx), wl("Ordnen", listTxt)]), hintRetry: level === 1 ? `Rechne die ersten beiden Werte aus: ${items[0].txt} ≈ ${fmt(r6(items[0].v))} und ${items[1].txt} ≈ ${fmt(r6(items[1].v))}.` : level === 2 ? `Schreibe ${items[0].txt} mit vier Nachkommastellen: ${items[0].v.toFixed(4).replace(".", ",")}. Vergleiche dann Stelle für Stelle.` : `Rechne die ersten beiden Werte aus: ${negs[0].txt} ≈ ${fmt(r6(negs[0].v))} und ${negs[1].txt} ≈ ${fmt(r6(negs[1].v))}.` }],
  };
}

// zahlbereich-widerspruchsbeweis ---------------------------------------------------

interface Proof { n: number; p: number; cards: string[]; heads: string[] }

/** Beweiskärtchen für √n (n quadratfrei), geführt mit dem Primfaktor p von n */
function proofCards(n: number, p: number, v: [string, string, string]): Proof {
  const [a, b, c] = v;
  const k = n / p;
  const div = p === 2 ? "gerade" : `durch ${p} teilbar`;
  const cards = [
    `Annahme: √${n} ist rational. Dann ist √${n} = ${a}/${b} mit einem vollständig gekürzten Bruch.`,
    `Quadrieren: ${n} = ${a}²/${b}², also ${a}² = ${n}${b}².`,
    `Also ist ${a}² ${div} – und damit auch ${a}. Schreibe ${a} = ${p}${c}.`,
    k === 1
      ? `Einsetzen: ${p * p}${c}² = ${n}${b}², also ${b}² = ${p}${c}².`
      : `Einsetzen: ${p * p}${c}² = ${n}${b}², also ${p}${c}² = ${k}${b}².`,
    `Also ist ${b}² ${div} – und damit auch ${b}.`,
    `Widerspruch: ${a} und ${b} sind beide ${div}, der Bruch ${a}/${b} wäre also nicht vollständig gekürzt. Also ist √${n} irrational.`,
  ];
  return { n, p, cards, heads: ["Annahme", "Quadrieren", "Folgerung für " + a, "Einsetzen", "Folgerung für " + b, "Widerspruch"] };
}

const VARS: [string, string, string][] = [["a", "b", "c"], ["p", "q", "r"], ["m", "n", "k"], ["x", "y", "z"], ["r", "s", "t"], ["u", "v", "w"], ["a", "b", "k"]];

function beweis(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = pick(rng, [2, 3, 5, 7, 11, 13, 17, 19, 23]);
    const v = pick(rng, VARS);
    const pr = proofCards(n, n, v);
    const items = pr.cards.map((c, i) => c.startsWith(pr.heads[i]) ? c : `${pr.heads[i]}: ${c}`);
    const order = retry(() => { const o = shuffle(rng, [0, 1, 2, 3, 4, 5]); return o.every((x, i) => x === i) ? null : o; });
    const shown = order.map((i) => items[i]);
    const answer = [0, 1, 2, 3, 4, 5].map((i) => order.indexOf(i));
    return {
      steps: [{ ...step(`Bringe die Schritte des Beweises, dass √${n} irrational ist, in die richtige Reihenfolge.`,
        [{ t: "sort", items: shown, answer, direction: "der erste Schritt zuerst" }],
        `Womit beginnt der Beweis für √${n}? Welcher Schritt kommt ganz ans Ende?`,
        `Annahme → Quadrieren → Folgerung für ${v[0]} → Einsetzen → Folgerung für ${v[1]} → Widerspruch.`,
        pr.cards.map((c, i) => wl(pr.heads[i], c))), hintRetry: `Der erste Schritt ist die Annahme: √${n} = ${v[0]}/${v[1]}. Was machst du damit als Nächstes?` }],
    };
  }
  if (level === 2) {
    const n = pick(rng, [2, 3, 5, 6, 7, 10, 11, 13, 14, 15]);
    const p = n % 2 === 0 ? 2 : n % 3 === 0 ? 3 : n % 5 === 0 ? 5 : n;
    const [a, b, c] = pick(rng, VARS);
    const k = n / p;
    const yes = p === 2 ? "gerade" : `durch ${p} teilbar`;
    const no = p === 2 ? "ungerade" : `nicht durch ${p} teilbar`;
    const two = [yes, no];
    const s1 = selMix(rng, two, 0, [{ option: 1, message: `${a}² = ${n}${b}² ist ein Vielfaches von ${p}.`, code: "zb.beweis-teilbar" }]);
    const s2 = selMix(rng, two, 0, [{ option: 1, message: `Ist ${a} ${no}, dann auch ${a}² – das passt nicht.`, code: "zb.beweis-teilbar" }]);
    const eqOpts = shuffle(rng, k === 1 ? [`${b}² = ${p}${c}²`, `${b}² = ${p * p}${c}²`, `${b}² = ${c}²`] : [`${p}${c}² = ${k}${b}²`, `${p * p}${c}² = ${k}${b}²`, `${c}² = ${k}${b}²`]);
    const eqAns = eqOpts.indexOf(k === 1 ? `${b}² = ${p}${c}²` : `${p}${c}² = ${k}${b}²`);
    const s3: SelectGap = selMix(rng, eqOpts, eqAns, eqOpts.map((_, i) => i).filter((i) => i !== eqAns).map((i) => ({ option: i, message: `Teile beide Seiten von ${p * p}${c}² = ${n}${b}² durch ${p}.` })));
    const r1 = selMix(rng, two, 1, [{ option: 0, message: `Gesucht ist der Fall, dass ${a} nicht passt – das Gegenteil.`, code: "zb.beweis-teilbar" }]);
    const r2 = selMix(rng, two, 1, [{ option: 0, message: p === 2 ? "Ungerade mal ungerade ergibt ungerade." : `Kommt der Primfaktor ${p} in ${a} nicht vor, dann auch nicht in ${a} · ${a}.`, code: "zb.beweis-teilbar" }]);
    const s4 = selMix(rng, two, 0, [{ option: 1, message: `${b}² ist ein Vielfaches von ${p} – also auch ${b}.` }]);
    const endOpts = ["vollständig gekürzt", "ganzzahlig", "größer als 1"];
    const s5 = selMix(rng, endOpts, 0, [{ option: 1, message: `Dass ${a}/${b} ein Bruch ganzer Zahlen ist, stimmt ja – der Widerspruch liegt woanders.` }, { option: 2, message: "Die Größe spielt keine Rolle." }]);
    return {
      steps: [{ ...step("Ergänze die Lücken im Beweis.", [
        text(`Annahme: √${n} = ${a}/${b} mit einem vollständig gekürzten Bruch. Quadrieren ergibt ${a}² = ${n}${b}².`),
        text(`Also ist ${a}² `, s1, ` und damit ist auch ${a} `, s2, `. (Denn wäre ${a} `, r1, `, dann wäre auch ${a}² `, r2, `.) Mit ${a} = ${p}${c} folgt ${p * p}${c}² = ${n}${b}², also `, s3, "."),
        text(`Damit ist auch ${b} `, s4, `. Dann haben ${a} und ${b} den gemeinsamen Teiler ${p} – im Widerspruch dazu, dass der Bruch `, s5, " ist."),
      ], `Was folgt aus ${a}² = ${n}${b}² für die Teilbarkeit durch ${p}?`,
      `${a}² = ${n}${b}² ist ${yes}, also auch ${a}. Aus ${p * p}${c}² = ${n}${b}² folgt ${k === 1 ? `${b}² = ${p}${c}²` : `${p}${c}² = ${k}${b}²`}, also ist ${b} ${yes}. Widerspruch zum vollständig gekürzten Bruch.`,
      [ws("Annahme", `Beim Widerspruchsbeweis nimmt man das Gegenteil der Behauptung an: √${n} ist rational, also ein vollständig gekürzter Bruch ${a}/${b}. Quadrieren beseitigt die Wurzel.`, `√${n} = ${a}/${b}`, `${a}² = ${n}${b}²`),
        ws(`Folgerung für ${a}`, `${n}${b}² enthält den Faktor ${p}, ist also ein Vielfaches von ${p}. Dann ist auch ${a}² ${yes}. Wäre ${a} ${no}, dann wäre auch ${a}² ${no} – das passt nicht. Also ist ${a} ${yes}.`, `${a}² ist ${yes}`, `${a} ist ${yes}`),
        ws("Einsetzen", `Weil ${a} ${yes} ist, kannst du ${a} = ${p}${c} schreiben. Setze das in ${a}² = ${n}${b}² ein und teile durch ${p}.`, `(${p}${c})² = ${p * p}${c}² = ${n}${b}²`, k === 1 ? `${b}² = ${p}${c}²` : `${p}${c}² = ${k}${b}²`),
        ws(`Folgerung für ${b}`, `Jetzt steht ${b}² als Vielfaches von ${p}: ${k === 1 ? `${b}² = ${p}${c}²` : `${p}${c}² = ${k}${b}²`}. Dasselbe Argument wie eben zeigt: ${b} ist ${yes}.`, `${b} ist ${yes}`),
        ws("Widerspruch", `Dann haben ${a} und ${b} den gemeinsamen Teiler ${p}. Der Bruch ${a}/${b} war aber vollständig gekürzt. Das ist ein Widerspruch, die Annahme war falsch: √${n} ist irrational.`)]), hintRetry: `Aus ${a}² = ${n}${b}² folgt: ${a}² ist durch ${p} teilbar. Was heißt das für ${a}?` },
    ],
    };
  }
  // Stufe 3: √n (n zusammengesetzt, quadratfrei) mit einem falschen Kärtchen
  const n = pick(rng, [6, 10, 14, 15, 21, 22, 26, 30, 33, 35]);
  const p = [2, 3, 5, 7].find((x) => n % x === 0)!;
  const v = pick(rng, VARS);
  const pr = proofCards(n, p, v);
  const [a, b] = v;
  const WRONG = [
    `Weil ${n} keine Quadratzahl ist, ist √${n} irrational – mehr ist nicht zu zeigen.`,
    `Also ist ${a}² durch ${n} teilbar – und damit ist ${a} durch ${n * n} teilbar.`,
    `Also ist ${a}² durch ${p * p} teilbar, und damit ist ${a} durch ${p * p} teilbar.`,
    `Annahme: √${n} ist irrational. Dann lässt sich √${n} nicht als Bruch schreiben.`,
  ];
  const wi = randInt(rng, 0, WRONG.length - 1);
  const wrong = WRONG[wi];
  const whyWrong = [
    "Das ist genau die Behauptung – sie muss erst bewiesen werden (Zirkelschluss).",
    `Aus „${a}² durch ${n} teilbar“ folgt nicht „${a} durch ${n * n} teilbar“ – z. B. ${n}² ist durch ${n} teilbar, aber ${n} nicht durch ${n * n}.`,
    `Wenn ${a} durch ${p} teilbar ist, muss es nicht durch ${p * p} teilbar sein (z. B. ${a} = ${p}).`,
    "Beim Widerspruchsbeweis nimmt man das Gegenteil der Behauptung an: √n ist rational.",
  ][wi];
  const all = shuffle(rng, [...pr.cards, wrong]);
  const wIdx = all.indexOf(wrong);
  const opts = all.map((_, i) => `Kärtchen ${i + 1}`);
  const rest = all.filter((x) => x !== wrong);
  const order = retry(() => { const o = shuffle(rng, [0, 1, 2, 3, 4, 5]); return o.every((x, i) => x === i) ? null : o; });
  const shown = order.map((i) => pr.cards[i]);
  const answer = [0, 1, 2, 3, 4, 5].map((i) => order.indexOf(i));
  void rest;
  return {
    steps: [
      step(`Ein Kärtchen gehört nicht in den Beweis, dass √${n} irrational ist. Welches?`,
        [...all.map((c, i) => text(`Kärtchen ${i + 1}: ${c}`)), { t: "choice", options: opts, answer: [wIdx], mistakes: opts.map((_, i) => i).filter((i) => i !== wIdx).map((i) => ({ option: i, message: "Dieses Kärtchen ist ein richtiger Beweisschritt. Prüfe jede Folgerung genau." })) }],
        `Prüfe jedes Kärtchen zu √${n}: Folgt es aus dem Schritt davor?`,
        `Kärtchen ${wIdx + 1} ist falsch: ${whyWrong}`,
        [ws("Ablauf kennen", `Ein Widerspruchsbeweis für √${n} hat diesen Ablauf: Annahme (√${n} ist ein Bruch), Quadrieren, Folgerung über die Teilbarkeit durch ${p}, Einsetzen, dieselbe Folgerung für ${b}, Widerspruch zum gekürzten Bruch. Prüfe jedes Kärtchen: Folgt es wirklich aus dem Schritt davor?`),
          ws(`Kärtchen ${wIdx + 1} ist falsch`, `„${wrong}“ ${whyWrong}`),
          ws("Alle anderen", "Die übrigen Kärtchen sind richtige Beweisschritte und kommen im nächsten Schritt in die Reihenfolge.")]),
      { ...step("Bringe die übrigen Schritte in die richtige Reihenfolge.",
        [{ t: "sort", items: shown, answer, direction: "der erste Schritt zuerst" }],
        `Beginne mit der Annahme. Arbeite mit dem Primfaktor ${p} von ${n}.`,
        `Annahme → Quadrieren → ${a} ist ${p === 2 ? "gerade" : `durch ${p} teilbar`} → Einsetzen → ${b} ebenso → Widerspruch.`,
        pr.cards.map((c, i) => wl(pr.heads[i], c))), hintRetry: `Beginne mit der Annahme, dass √${n} rational ist. Danach kommt das Quadrieren.` },
    ],
  };
}

// zahlbereich-wurzel-zahlengerade -----------------------------------------------------

function zahlengerade(level: Level, rng: Rng): Draft {
  const u = pick(rng, [3, 4, 5].filter((x) => level === 1 || x <= 4));
  // Rechteck w × h (in Einheiten), Diagonale vom Startpunkt s aus
  const [w, h, name] = level === 1 ? [1, 1, "√2"] as const : level === 2 ? [2, 2, "√8"] as const : pick(rng, [[1, 2, "√5"], [2, 1, "√5"], [3, 3, "3√2"]] as const);
  const d = Math.sqrt(w * w + h * h);
  const dir = coin(rng) ? 1 : -1;
  const s = randInt(rng, level === 3 ? -1 : -2, level === 3 ? 1 : 2);
  const target = s + dir * d;
  const above = coin(rng, 0.7);
  const lo = Math.floor(Math.min(s, target, s + dir * w)) - 1, hi = Math.ceil(Math.max(s, target, s + dir * w)) + 1;
  const mX = 1.5;
  const X = (v: number) => r6(mX + (v - lo) * u);
  const H = h * u;
  const Y0 = above ? H + 1.5 : 1.5;
  const W = X(hi) + mX;
  const HT = above ? Y0 + 2.5 : Y0 + H + 1.5;
  const x0 = X(s), x1 = X(s + dir * w);
  const yTop = above ? Y0 - H : Y0 + H;
  const items: FigureItem[] = [{ k: "segment", from: [X(lo) - 0.8, Y0], to: [X(hi) + 0.8, Y0] }];
  for (let v = lo; v <= hi; v++) {
    items.push({ k: "segment", from: [X(v), Y0 - 0.3], to: [X(v), Y0 + 0.3] });
    items.push({ k: "text", at: [X(v), above ? Y0 + 1 : Y0 - 1], text: fmt(v) });
  }
  items.push({ k: "polygon", points: [[x0, Y0], [x1, Y0], [x1, yTop], [x0, yTop]], fill: true });
  items.push({ k: "segment", from: [x0, Y0], to: [x1, yTop], color: "accent" });
  items.push({ k: "point", at: [x0, Y0], label: "S" });
  const P: Pt = [X(target), Y0];
  const sTxt = s === 0 ? "" : `${fmt(s)} ${dir === 1 ? "+" : "−"} `;
  const answerTxt = s === 0 ? (dir === 1 ? name : `−${name}`) : `${sTxt}${name}`;
  const opts = shuffle(rng, [answerTxt, ...(s === 0 ? [dir === 1 ? `−${name}` : name] : [`${fmt(s)} ${dir === 1 ? "−" : "+"} ${name}`, dir === 1 ? name : `−${name}`]), `${fmt(s + dir * (w + h))}`]);
  const selGap = sel(opts, opts.indexOf(answerTxt), opts.map((_, i) => i).filter((i) => opts[i] !== answerTxt).map((i) => ({ option: i, message: /√/.test(opts[i]) ? "Prüfe Startpunkt und Richtung: Der Bogen beginnt bei S." : "Die Diagonale ist kürzer als die beiden Seiten zusammen." })));
  const rect = w === h ? `Quadrat mit Seite ${w}` : `Rechteck ${w} × ${h}`;
  return {
    steps: [{ ...step(`Übertrage die Diagonale des ${w === h ? "Quadrats" : "Rechtecks"} mit dem Zirkel um S auf der Seite, auf der das Viereck liegt, auf die Zahlengerade und setze dort den Punkt P.`,
      [{ t: "figure", width: Math.ceil(W), height: Math.ceil(HT), items,
        compass: [{ gap: "circle", center: [x0, Y0], r: r6(d * u), label: "Kreis um S" }],
        place: [{ gap: "gridpoint", label: "P", answer: P, tolerance: 0.3 }] },
       text("Zu P gehört die Zahl ", selGap, ".")],
      `Wie lang ist die Diagonale im ${rect}? Rechne mit den Seiten ${w} und ${h}.`,
      `Diagonale im ${rect}: √(${w}² + ${h}²) = √${w * w + h * h}${name === "3√2" ? " = 3√2" : name === "√8" ? " = 2√2" : ""}. Von S = ${fmt(s)} aus ${dir === 1 ? "nach rechts" : "nach links"}: P = ${answerTxt} ≈ ${fmt(r6(Math.round(target * 100) / 100))}.`,
      [wl("Diagonale", `Pythagoras: d² = ${w}² + ${h}² = ${w * w + h * h}, also d = √${w * w + h * h}${name === "3√2" ? " = 3√2" : ""}.`), wl("Übertragen", `Der Kreis um S mit Radius d trifft die Zahlengerade bei ${answerTxt}.`)]), hintRetry: `Rechne zuerst die Diagonale: ${w}² + ${h}² = ${w * w + h * h}.` }],
  };
}

// zahlbereich-periodisch-bruch --------------------------------------------------------

function periodischBruch(level: Level, rng: Rng): Draft {
  const P: Per = retry(() => {
    if (level === 1) {
      const len = coin(rng, 0.25) ? 1 : 2;
      const period = len === 1 ? String(randInt(rng, 1, 8)) : String(randInt(rng, 10, 98));
      if (len === 2 && period[0] === period[1]) return null;
      return { int: coin(rng, 0.25) ? randInt(rng, 1, 3) : 0, pre: "", period };
    }
    if (level === 2) {
      if (coin(rng)) {
        const period = String(randInt(rng, 102, 987));
        return new Set(period).size === 3 ? { int: 0, pre: "", period } : null;
      }
      return { int: randInt(rng, 1, 9), pre: "", period: String(randInt(rng, 1, 8)) };
    }
    const period = coin(rng, 0.6) ? String(randInt(rng, 1, 9)) : String(randInt(rng, 10, 98));
    if (period.length === 2 && period[0] === period[1]) return null;
    const pre = String(randInt(rng, 1, 9));
    if (pre === period[period.length - 1]) return null;
    return { int: coin(rng, 0.25) ? randInt(rng, 1, 3) : 0, pre, period };
  });
  const k = P.period.length;
  const f = perToFr(P);
  const x = perTex(P);
  const red = level === 1 ? "remark" as const : "error" as const;
  const fr = (n: number, d: number) => ({ frac: { num: nGap(n, { width: 4 }), den: nGap(d, { width: 4 }), reduce: red } });
  const fracSlots = (n: number, d: number) => {
    const g = fr(n, d).frac;
    return m`x = \frac{${g.num}}{${g.den}}`;
  };
  const withGroup = (mc: ReturnType<typeof m>, n: number, d: number) => {
    const s = mc.slots!.length;
    mc.groups = [{ kind: "frac", num: s - 2, den: s - 1, value: [n, d], reduce: red }];
    return mc;
  };
  const per = `\\overline{${P.period}}`;
  if (!P.pre) {
    const A = 10 ** k, B = P.int * A + Number(P.period), C = A - 1, Dn = B - P.int;
    const aGap = nGap(A, { mistakes: k > 1 ? [mk(10, `Bei 10 · x rutscht nur eine Ziffer vor das Komma – die Periode hat aber ${k} Ziffern.`, "Du musst so multiplizieren, dass hinter dem Komma wieder genau dieselbe Periode steht.", "per.faktor")] : [mk(100, "Die Periode hat nur eine Ziffer – dann reicht mal 10.", undefined, "per.faktor")] });
    const bGap = nGap(B, { mistakes: [mk(Number(P.period), "Vergiss die Ziffer(n) vor dem Komma nicht.")] });
    const cGap = nGap(C, { mistakes: [mk(A, `${A}x − x ist nicht ${A}x.`, "Von der oberen Zeile ziehst du einmal x ab.", "per.differenz")] });
    const dGap = nGap(Dn, { mistakes: [mk(B, `Rechts ziehst du auch ${fmt(P.int)},${P.period}… ab – die Periode fällt weg, ${P.int ? `aber ${P.int} bleibt nicht stehen` : "übrig bleibt die Zahl vor dem Komma"}.`, undefined, "per.rechts")] });
    const line1 = { l: "x", r: x, label: "(1)" };
    const line2 = { l: m`${aGap}\,x`, r: m`${bGap}{,}${per}`, label: "(2)" };
    const line2f = { l: `${A}x`, r: `${B}{,}${per}`, label: "(2)" };
    const line3 = { l: m`${cGap}\,x`, r: m`${dGap}`, cmd: ["", "\\text{(2)} - \\text{(1)}"] as [string, string], label: "(3)" };
    const explain = `${A}x = ${B},${P.period}…; (2) − (1): ${C}x = ${Dn}, also x = ${Dn}/${C}${f.num !== Dn ? ` = ${frStr(f.num, f.den)}` : ""}.`;
    const worked = [wl("Faktor", `Die Periode hat ${k} Ziffer${k > 1 ? "n" : ""}: mal ${A}.`, `${A}x = ${B}{,}${per}`), wl("Differenz", "Die Perioden heben sich weg.", `${C}x = ${Dn}`), wl("Bruch", `Durch ${C} teilen und kürzen.`, `x = ${frTex(f.num, f.den)}`)];
    const hint = `Die Periode hat ${k} Ziffer${k > 1 ? "n" : ""}. Wie viele Stellen muss das Komma nach rechts wandern?`;
    if (level === 1) {
      return {
        steps: [
          { ...step("Multipliziere so, dass die Periode hinter dem Komma gleich bleibt.", [chainTex([line1, line2], { align: "left" })], hint, `${A}x = ${B},${P.period}${P.period}…`,
            [wl("Periode ansehen", `Die Periode „${P.period}“ hat ${k} Ziffer${k > 1 ? "n" : ""}. Das Komma muss um ${k} Stelle${k > 1 ? "n" : ""} nach rechts wandern, damit hinter dem Komma wieder genau dieselbe Periode steht.`, `x = ${x}`),
              wl("Faktor", `Mal ${A} (eine 1 mit ${k} Null${k > 1 ? "en" : ""}) verschiebt das Komma um ${k} Stelle${k > 1 ? "n" : ""}.`, `${A}x = ${B}{,}${per}`)]), hintRetry: `Die Periode hat ${k} Ziffer${k > 1 ? "n" : ""}, also wandert das Komma um ${k} Stelle${k > 1 ? "n" : ""} nach rechts. Schreibe die verschobene Zahl auf.` },
          { ...step("Ziehe (1) von (2) ab und gib x als vollständig gekürzten Bruch an.", [chainTex([line1, line2f, line3], { align: "left" }), withGroup(fracSlots(f.num, f.den), f.num, f.den)],
            `Bei (2) − (1) fällt die Periode mit ihren ${k} Ziffer${k > 1 ? "n" : ""} weg. Wodurch teilst du danach?`, explain, worked), hintRetry: `Bei (2) − (1) fällt die Periode mit ${k === 1 ? "ihrer 1 Ziffer" : `ihren ${k} Ziffern`} weg. Welche Gleichung bleibt für x?` },
        ],
      };
    }
    return {
      steps: [{ ...step("Wandle mit dem Differenzverfahren in einen vollständig gekürzten Bruch um.", [chainTex([line1, line2, line3], { align: "left" }), withGroup(fracSlots(f.num, f.den), f.num, f.den)], hint, explain, worked), hintRetry: `Die Periode hat ${k} Ziffer${k > 1 ? "n" : ""}, also wandert das Komma um ${k} Stelle${k > 1 ? "n" : ""} nach rechts. Schreibe die verschobene Zahl auf.` }],
    };
  }
  // gemischt-periodisch: x = I,p\overline{q}
  const pl = P.pre.length;
  const A1 = 10 ** pl, A2 = 10 ** (pl + k);
  const B1 = P.int * A1 + Number(P.pre), B2 = P.int * A2 + Number(P.pre + P.period);
  const C = A2 - A1, Dn = B2 - B1;
  const g1 = nGap(A1, { mistakes: [mk(A2, "Zuerst nur die Vorperiode vor das Komma schieben.", "Im ersten Schritt soll hinter dem Komma genau die Periode beginnen.", "per.vorperiode")] });
  const g2 = nGap(B1);
  const g3 = nGap(A2, { mistakes: [mk(A1 * 10 === A2 ? 0 : A1 * 10, "Die Periode muss einmal ganz vor das Komma.")].filter((q) => q.value) });
  const g4 = nGap(B2);
  const g5 = nGap(C, { mistakes: [mk(A2 - 1, `Du ziehst ${A1}x ab, nicht x.`, "Subtrahiert wird Zeile (2), in der schon die reine Periode hinter dem Komma steht.", "per.differenz")] });
  const g6 = nGap(Dn);
  const chain = chainTex([
    { l: "x", r: x, label: "(1)" },
    { l: m`${g1}\,x`, r: m`${g2}{,}${per}`, label: "(2)" },
    { l: m`${g3}\,x`, r: m`${g4}{,}${per}`, label: "(3)" },
    { l: m`${g5}\,x`, r: m`${g6}`, cmd: ["", "\\text{(3)} - \\text{(2)}"], label: "(4)" },
  ], { align: "left" });
  return {
    steps: [{ ...step("Wandle mit dem Differenzverfahren in einen vollständig gekürzten Bruch um.", [chain, withGroup(fracSlots(f.num, f.den), f.num, f.den)],
      `Vorperiode und Periode haben zusammen ${pl + k} Ziffern. Wie weit muss das Komma jeweils wandern?`,
      `${A1}x = ${B1},${P.period}…; ${A2}x = ${B2},${P.period}…; (3) − (2): ${C}x = ${Dn}, also x = ${Dn}/${C}${f.num !== Dn ? ` = ${frStr(f.num, f.den)}` : ""}.`,
      [wl("Vorperiode", `mal ${A1}`, `${A1}x = ${B1}{,}${per}`), wl("Eine Periode weiter", `mal ${A2}`, `${A2}x = ${B2}{,}${per}`), wl("Differenz", "Die Perioden heben sich weg.", `${C}x = ${Dn}`), wl("Bruch", "teilen und kürzen", `x = ${frTex(f.num, f.den)}`)]), hintRetry: `Die Vorperiode hat ${pl} Ziffer${pl > 1 ? "n" : ""}, also wandert das Komma zuerst um ${pl} Stelle${pl > 1 ? "n" : ""} nach rechts. Schreibe die verschobene Zahl auf.` }],
  };
}

// zahlbereich-fehler ------------------------------------------------------------------

interface Claim { claim: string; correct: string; wrong: Opt[]; why: string; hint?: string; s1?: string }

function fehlerClaim(level: Level, rng: Rng): Claim {
  const STIMMT = "Stimmt.";
  const truth = quota(rng, 1, 0.42)[0];
  if (level === 1) {
    if (truth && coin(rng)) {
      const r = randInt(rng, 2, 15);
      return { claim: `√${r * r} ist rational, weil √${r * r} = ${r} ist.`, correct: STIMMT, s1: `Prüfe, ob ${r} eine ganze Zahl ist. Ist die Begründung damit vollständig?`, why: `${r}² = ${r * r}, also √${r * r} = ${r} – eine natürliche Zahl und damit rational.`,
        wrong: [{ text: `Falsch: √${r * r} ist irrational, weil es eine Wurzel ist.`, msg: "Manche Wurzeln gehen auf – diese hier auch.", detail: { code: "zb.wurzel-irrational" } }, { text: `Falsch: √${r * r} = ${fmt(r * r / 2)}.`, msg: "Wurzelziehen ist nicht halbieren." }, { text: `Falsch: √${r * r} ist weder rational noch irrational.`, msg: "Jede reelle Zahl ist entweder rational oder irrational." }] };
    }
    if (truth) {
      const n = pick(rng, NON_SQUARES.slice(0, 22));
      return { claim: `√${n} ist irrational, weil ${n} keine Quadratzahl ist.`, correct: STIMMT, why: `${n} ist keine Quadratzahl, also geht √${n} nicht auf – √${n} ist irrational.`,
        wrong: [{ text: `Falsch: √${n} ist rational, weil ${n} eine natürliche Zahl ist.`, msg: `Prüfe: Gibt es einen Bruch, dessen Quadrat ${n} ist?` }, { text: `Falsch: √${n} = ${fmt(r6(Math.round(Math.sqrt(n) * 100) / 100))} ist rational.`, msg: "Das ist nur ein gerundeter Wert." }, { text: "Falsch: Jede Wurzel ist irrational.", msg: "√9 = 3 ist rational." }] };
    }
    const kind = pick(rng, ["int", "int", "dec", "frac"]);
    let num0: string, val0: string;
    if (kind === "int") { const r = randInt(rng, 2, 20); num0 = `√${r * r}`; val0 = String(r); }
    else if (kind === "dec") { const r = randInt(rng, 1, 9); num0 = `√${fmt(r * r / 100)}`; val0 = fmt(r / 10); }
    else { const a = randInt(rng, 1, 9), b = retry(() => { const x = randInt(rng, 2, 10); return gcd(a, x) === 1 ? x : null; }); num0 = `√(${a * a}/${b * b})`; val0 = `${a}/${b}`; }
    const L = lenPick(rng, [`Falsch: ${num0} = ${val0}, also rational.`, `Falsch: ${num0} = ${val0} lässt sich als Bruch schreiben, also rational.`],
      [[`Falsch: ${num0} ist rational, weil unter der Wurzel keine Primzahl steht.`, "Falsch: Unter der Wurzel steht keine Primzahl."], [`Falsch: ${num0} ist weder rational noch irrational.`, `Falsch: ${num0} ist weder rational noch irrational, weil es eine Wurzel ist.`]]);
    return { claim: `${num0} ist irrational, weil es eine Wurzel ist.`, correct: L.correct, why: `${num0} = ${val0}, denn ${val0}² ergibt den Radikanden. Eine Wurzel allein macht eine Zahl nicht irrational.`,
      wrong: [{ text: STIMMT, msg: `Rechne die Wurzel aus: Welche Zahl ergibt quadriert den Radikanden?`, detail: { code: "zb.wurzel-irrational" } }, { text: L.wrongs[0], msg: "Das ist nicht der Grund – rechne die Wurzel aus." }, { text: L.wrongs[1], msg: "Jede reelle Zahl ist entweder rational oder irrational." }] };
  }
  if (level === 2) {
    if (truth && coin(rng)) {
      const P0: Per = retry(() => { const den = pick(rng, [3, 9, 11, 33]); const nu = randInt(rng, 1, 2 * den); return gcd(nu, den) === 1 ? frToPer({ num: nu, den }) : null; });
      const f0 = perToFr(P0), t0 = perText(P0);
      return { claim: `${t0} ist rational, weil die Dezimalzahl periodisch ist.`, correct: STIMMT, why: `Periodische Dezimalzahlen lassen sich als Bruch schreiben: ${t0} = ${frStr(f0.num, f0.den)}.`,
        wrong: [{ text: `Falsch: ${t0} ist irrational, weil sie nie abbricht.`, msg: "Nicht abbrechend reicht nicht – periodische Zahlen sind rational.", detail: { code: "zb.unendlich-irrational" } }, { text: `Falsch: ${t0} ist rational, aber nur, weil sie kleiner als 10 ist.`, msg: "Die Größe spielt keine Rolle." }, { text: "Falsch: Periodische Zahlen sind weder rational noch irrational.", msg: "Jede reelle Zahl ist entweder rational oder irrational." }] };
    }
    if (truth) {
      const d = randInt(rng, 1, 7);
      let s = ""; for (let k = 1; s.length < 12; k++) s += String(d) + "0".repeat(k);
      const z = `0,${s.slice(0, 12)}…`;
      return { claim: `${z} ist irrational, weil die Dezimalzahl nicht abbricht und nicht periodisch ist.`, correct: STIMMT, why: "Die Nullen werden immer mehr – es gibt keine Periode. Unendlich und nichtperiodisch heißt irrational.",
        wrong: [{ text: "Falsch: Sie ist rational, weil sie nur aus den Ziffern 0 und " + d + " besteht.", msg: "Welche Ziffern vorkommen, entscheidet nicht." }, { text: "Falsch: Sie ist periodisch, also rational.", msg: "Suche den Block, der sich immer gleich wiederholt – gibt es ihn?" }, { text: "Falsch: Man kann es nicht entscheiden.", msg: "Das Muster ist klar: Es wird immer länger." }] };
    }
    const P: Per = retry(() => { const den = pick(rng, [3, 6, 9, 11, 12, 33]); const nu = randInt(rng, 1, 4 * den); return gcd(nu, den) === 1 ? frToPer({ num: nu, den }) : null; });
    const f = perToFr(P);
    const t = perText(P);
    return { claim: `${t} ist irrational, weil die Dezimalzahl nicht abbricht.`, correct: `Falsch: ${t} ist periodisch, also rational: ${t} = ${frStr(f.num, f.den)}.`, why: `Periodische Dezimalzahlen sind rational: ${t} = ${frStr(f.num, f.den)}. Irrational ist nur, was unendlich UND nichtperiodisch ist.`,
      wrong: [{ text: STIMMT, msg: "Nicht abbrechend reicht nicht – ist sie vielleicht periodisch?", detail: { code: "zb.unendlich-irrational" } }, { text: `Falsch: ${t} ist rational, weil man sie runden kann: ${t} ≈ ${fmt(r6(Math.round((f.num / f.den) * 100) / 100))}.`, msg: "Runden kann man jede Zahl – auch √2 ≈ 1,41." }, { text: `Falsch: ${t} ist eine ganze Zahl.`, msg: "Hinter dem Komma steht doch etwas." }] };
  }
  if (truth) {
    if (coin(rng)) {
      const len = randInt(rng, 5, 12);
      const digits = Array.from({ length: len }, (_, i) => (i === len - 1 ? randInt(rng, 1, 9) : randInt(rng, 0, 9))).join("");
      const z = `${randInt(rng, 0, 9)},${digits}`;
      return { hint: "Bricht die Zahl ab?", s1: `Wie viele Nachkommastellen hat ${z}? Endet die Zahl danach?`, claim: `${z} ist rational, weil die Dezimalzahl abbricht.`, correct: STIMMT, why: `${z} hat ${len} Nachkommastellen und endet dann – ein Bruch mit dem Nenner 10${sup(len)}, also rational.`,
        wrong: [{ text: "Falsch: So viele Nachkommastellen machen sie irrational.", msg: "Viele Stellen sind nicht unendlich viele.", detail: { code: "zb.viele-stellen" } }, { text: "Falsch: Sie ist periodisch, deshalb rational.", msg: "Das Ergebnis stimmt, aber die Zahl ist nicht periodisch – sie bricht ab." }, { text: "Falsch: Nur Brüche sind rational, Dezimalzahlen nicht.", msg: "Abbrechende Dezimalzahlen sind Zehnerbrüche." }] };
    }
    const [a, b] = pick(rng, [[22, 7], [355, 113], [157, 50]] as const);
    return { hint: `Ist ${a}/${b} dasselbe wie π?`, s1: `Rechne ${a} : ${b} auf mehrere Stellen aus. Ist das genau π?`, claim: `${a}/${b} ist rational, weil es ein Bruch ist – π ist aber nicht gleich ${a}/${b}.`, correct: STIMMT, why: `${a}/${b} ist ein Bruch ganzer Zahlen, also rational. π ist irrational, ${a}/${b} ist nur ein Näherungswert.`,
      wrong: [{ text: `Falsch: π = ${a}/${b}, also ist π rational.`, msg: `Rechne ${a} : ${b} aus und vergleiche mit π = 3,14159…`, detail: { code: "zb.naeherung" } }, { text: `Falsch: ${a}/${b} ist irrational, weil es fast π ist.`, msg: "Fast gleich heißt nicht gleich – jeder Bruch ist rational." }, { text: `Falsch: ${a}/${b} ist nur deshalb rational, weil man ${a}/${b} runden kann.`, msg: `Runden kann man jede Zahl – auch π ≈ 3,14. ${a}/${b} ist rational, weil es ein Bruch zweier ganzer Zahlen ist.` }] };
  }
  const kind = pick(rng, ["long", "long", "pi", "tr"]);
  if (kind === "long") {
    const len = randInt(rng, 9, 14);
    const digits = Array.from({ length: len }, (_, i) => (i === len - 1 ? randInt(rng, 1, 9) : randInt(rng, 0, 9))).join("");
    const z = `${randInt(rng, 0, 3)},${digits}`;
    return { claim: `${z} ist irrational, weil sie so viele Nachkommastellen hat.`, s1: `Hat ${z} eine letzte Stelle, oder geht sie endlos weiter?`, correct: `Falsch: Sie bricht nach ${len} Stellen ab – also ein Bruch mit Nenner 10${sup(len)}, rational.`, why: `${z} hat genau ${len} Nachkommastellen und endet dann. Jede abbrechende Dezimalzahl ist ein Zehnerbruch, also rational.`,
      wrong: [{ text: STIMMT, msg: "Viele Stellen sind nicht unendlich viele – bricht die Zahl ab?", detail: { code: "zb.viele-stellen" } }, { text: "Falsch: Sie ist rational, weil keine Wurzel vorkommt und auch π nicht darin steckt.", msg: "Auch ohne Wurzel gibt es irrationale Zahlen, z. B. 0,1010010001…" }, { text: `Falsch: Sie ist periodisch – der Block ${digits.slice(0, 3)} wiederholt sich, also rational.`, msg: "Wo soll sich hier ein Block wiederholen?" }] };
  }
  if (kind === "pi") {
    const [a, b] = pick(rng, [[22, 7], [355, 113], [157, 50], [314, 100]] as const);
    return { hint: `Rechne ${a} : ${b} aus und vergleiche mit π = 3,14159…`, s1: `Rechne ${a} : ${b} aus. Ab welcher Stelle unterscheidet sich das Ergebnis von π?`, claim: `π ist rational, weil π = ${a}/${b} ist.`, correct: `Falsch: ${a}/${b} ist nur ein Näherungswert von π – π ist irrational.`, why: `${a}/${b} = ${Number.isInteger((a / b) * 100) ? `${fmt(a / b)} (bricht ab)` : `${(Math.floor((a / b) * 1e7) / 1e7).toFixed(7).replace(".", ",")}…`}, π = 3,1415926…: Die Werte stimmen nicht überein. π ist unendlich und nichtperiodisch.`,
      wrong: [{ text: STIMMT, msg: `Vergleiche ${a}/${b} und π auf viele Stellen.`, detail: { code: "zb.naeherung" } }, { text: `Falsch: π ist rational, aber nicht gleich ${a}/${b} – der genaue Bruch hat größere Zahlen.`, msg: "π lässt sich überhaupt nicht als Bruch schreiben." }, { text: "Falsch: π ist eine ganze Zahl.", msg: "π ≈ 3,14 ist keine ganze Zahl." }] };
  }
  const n = pick(rng, [2, 3, 5, 6, 7, 10, 11]);
  const shown = (Math.floor(Math.sqrt(n) * 1e8) / 1e8).toFixed(8).replace(".", ",");
  return { hint: "Wie viele Stellen kann ein Taschenrechner anzeigen?", s1: `Quadriere ${shown} und vergleiche mit ${n}. Ist das Ergebnis genau ${n}?`, claim: `√${n} ist rational, weil der Taschenrechner √${n} = ${shown} anzeigt – das bricht ab.`, correct: `Falsch: Der Taschenrechner zeigt nur einen gerundeten Wert. √${n} ist irrational.`, why: `Der Taschenrechner hat nur Platz für wenige Stellen. ${shown}² ist nicht genau ${n} – √${n} ist unendlich und nichtperiodisch.`,
    wrong: [{ text: STIMMT, msg: `Rechne nach: Ist ${shown}² genau ${n}?`, detail: { code: "zb.naeherung" } }, { text: `Falsch: √${n} ist rational, aber der Taschenrechner rundet – der genaue Bruch ist nur länger.`, msg: `Rational wäre √${n} nur, wenn ${n} eine Quadratzahl wäre.` }, { text: `Falsch: √${n} ist eine reelle Zahl, also rational.`, msg: "Alle Zahlen auf der Zahlengeraden sind reell – aber reell heißt nicht rational." }] };
}

function zbFehler(level: Level, rng: Rng): Draft {
  const who = pick(rng, NAMES);
  const c = fehlerClaim(level, rng);
  const rule = c.hint ?? (level === 1 ? "Rechne die Wurzel aus: Geht sie auf, ist die Zahl rational. Eine Wurzel allein macht eine Zahl nicht irrational." : level === 2 ? "Rational: abbrechend oder periodisch. Irrational: unendlich UND nichtperiodisch." : "Bricht die Zahl ab, ist sie rational, egal wie viele Stellen sie hat. Ein gerundeter Wert oder ein Näherungsbruch ist nicht die Zahl selbst.");
  const s1 = c.s1 ?? (level === 1 ? `Geht in „${c.claim}“ die Wurzel auf? Welche Zahl ergibt quadriert den Radikanden?` : level === 2 ? `Wiederholt sich in „${c.claim}“ ein fester Block, oder wird das Muster immer länger?` : `Hat die Zahl in „${c.claim}“ eine letzte Stelle, oder geht sie endlos weiter?`);
  return {
    steps: [step("Stimmt die Begründung? Wähle die passende Korrektur.", [text(`${who} sagt: „${c.claim}“`), choiceOf(rng, c.correct, c.wrong)],
      s1,
      c.why,
      [ws("Behauptung lesen", `${who} sagt: „${c.claim}“ Prüfe, ob die Begründung wirklich zur Zahl passt.`),
        ws("Regel", rule),
        ws("Nachrechnen", c.why),
        ws("Passende Antwort", `Die richtige Auswahl ist: ${c.correct}`)])],
  };
}

// ===========================================================================
// 7.2 Grenzprozesse

const f6 = (v: number) => v.toFixed(6).replace(".", ",").replace("-", "−");
const t10 = (v: number) => Math.floor(v * 10 + 1e-9);

// heron-vergleich ---------------------------------------------------------------------

function heronRows(a: number, x0: number, count: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  let x = x0;
  for (let i = 0; i < count; i++) { out.push({ x, y: a / x }); x = (x + a / x) / 2; }
  return out;
}
const heronTable = (a: number, rows: { x: number; y: number }[]): Content =>
  table([["Schritt"], ["Seite x"], [`Seite ${a} : x`]], rows.map((r, i) => [[String(i)], [f6(r.x)], [f6(r.y)]]));
function intervalRows(a: number, count: number) {
  const r = Math.sqrt(a);
  return Array.from({ length: count }, (_, k) => { const lo = Math.floor(r * 10 ** k) / 10 ** k; return { lo, hi: r6(lo + 10 ** -k) }; });
}
const PLACES = ["Einer", "Zehntel", "Hundertstel", "Tausendstel", "Zehntausendstel"];
const intervalTable = (rows: { lo: number; hi: number }[]): Content =>
  table([["Schritt"], ["untere Grenze"], ["obere Grenze"]], rows.map((r, i) => [[`${i + 1} (${PLACES[i]})`], [r.lo.toFixed(i).replace(".", ",")], [r.hi.toFixed(i).replace(".", ",")]]));

function heronVergleich(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { a, rows, ans } = retry(() => {
      const a = pick(rng, NON_SQUARES);
      const x0 = pick(rng, [a, Math.ceil(a / 2), Math.ceil(Math.sqrt(a)) + randInt(rng, 1, 3), Math.max(1, Math.floor(Math.sqrt(a)) - 1)]);
      if (x0 <= 0) return null;
      const target = t10(Math.sqrt(a));
      const all = heronRows(a, x0, 9);
      let ans = -1;
      for (let n = 0; n < all.length; n++) if (all.slice(n).every((r) => t10(r.x) === target)) { ans = n; break; }
      if (ans < 1 || ans > 5) return null;
      return { a, rows: all.slice(0, Math.min(all.length, ans + 2 + randInt(rng, 0, 1))), ans };
    });
    const r = Math.sqrt(a);
    return {
      steps: [{ ...step(`Die Tabelle zeigt das Heron-Verfahren für √${a}. Ab welchem Schritt ändert sich die erste Nachkommastelle von x nicht mehr?`,
        [heronTable(a, rows), text("ab Schritt ", nGap(ans, { mistakes: [mk(ans - 1, "In diesem Schritt steht an der ersten Nachkommastelle noch eine andere Ziffer als danach.", undefined, "heron.stabil"), mk(ans + 1, "Schau einen Schritt früher: Steht dort schon dieselbe Ziffer?", undefined, "heron.stabil")] }))],
        `Schau in der Spalte x auf die Ziffer hinter dem Komma: Welche bleibt ab einem Schritt für √${a} gleich?`,
        `√${a} = ${f6(r)}… Ab Schritt ${ans} beginnt x immer mit ${fmt(t10(r) / 10)}…: Die Werte kommen √${a} beliebig nahe.`,
        [wl("Grenzwert", `√${a} ≈ ${f6(r)}`), wl("Vergleichen", rows.map((q, i) => `Schritt ${i}: ${f6(q.x)}`).join("; ")), wl("Ergebnis", `Ab Schritt ${ans} bleibt ${fmt(t10(r) / 10)}… stehen.`)]), hintRetry: `Schritt 0 hat ${f6(rows[0].x)}, Schritt 1 hat ${f6(rows[1].x)}. Vergleiche die erste Ziffer hinter dem Komma.` }],
    };
  }
  if (level === 2) {
    const a = pick(rng, NON_SQUARES.filter((x) => x <= 40));
    const x0 = Math.ceil(Math.sqrt(a)) + randInt(rng, 0, 1);
    const hRows = heronRows(a, x0, 3);
    const iRows = intervalRows(a, 4);
    const k = randInt(rng, 2, 4);
    const w = r6(10 ** -(k - 1));
    const correct = `Heron: von oben (alle x > √${a}). Intervalle: von beiden Seiten.`;
    const wrong: Opt[] = [
      { text: `Heron: von unten (alle x < √${a}). Intervalle: von beiden Seiten.`, msg: `Vergleiche die Werte von x mit √${a} ≈ ${fmt(r6(Math.round(Math.sqrt(a) * 1e4) / 1e4))}: Sind sie größer oder kleiner?` },
      { text: `Heron: abwechselnd um √${a}. Intervalle: nur von unten.`, msg: "Die Werte von x werden von Schritt zu Schritt nur kleiner – und beide Grenzen bewegen sich." },
      { text: `Heron: von oben (alle x > √${a}). Intervalle: erreichen √${a} genau.`, msg: `√${a} ist irrational – keine Grenze ist genau √${a}.`, detail: { code: "grenz.erreicht" } },
    ];
    return {
      steps: [
        { ...step(`Beide Tabellen nähern sich √${a}. Welche Beschreibung passt?`, [text("Heron-Verfahren:"), heronTable(a, hRows), text("Intervallschachtelung:"), intervalTable(iRows), choiceOf(rng, correct, wrong)],
          `Vergleiche jeden Wert mit √${a}: Liegt er darüber oder darunter?`, correct,
          [ws("Vergleichswert", `Zum Vergleichen brauchst du √${a} auf mehrere Stellen. Der Taschenrechner liefert:`, `√${a} ≈ ${f6(Math.sqrt(a))}`),
            ws("Heron-Verfahren", `Jeder x-Wert der Tabelle ist größer als √${a}. Die Werte sinken und nähern sich √${a} nur von oben.`, ...hRows.map((q, i) => `Schritt ${i}: ${f6(q.x)} > ${f6(Math.sqrt(a))}`)),
            ws("Intervallschachtelung", `Die untere Grenze liegt immer unter √${a}, die obere immer darüber. Das Intervall wird von beiden Seiten enger.`, ...iRows.map((q, i) => `${q.lo.toFixed(i).replace(".", ",")} < √${a} < ${q.hi.toFixed(i).replace(".", ",")}`)),
            ws("Passende Beschreibung", correct)]), hintRetry: `Vergleiche den ersten x-Wert ${f6(hRows[0].x)} mit √${a} ≈ ${f6(Math.sqrt(a))}. Liegt er darüber oder darunter?` },
        { ...step(`Um höchstens wie viel weicht die untere Grenze in Schritt ${k} der Intervallschachtelung von √${a} ab?`, [intervalTable(iRows), text("höchstens ", nGap(w, { mistakes: [mk(r6(w / 10), "Das ist schon die Genauigkeit des nächsten Schritts.", undefined, "grenz.breite"), mk(r6(w * 10), "Das ist die Breite des vorherigen Schritts.", undefined, "grenz.breite")] }))],
          `Ziehe in Zeile ${k} die untere Grenze von der oberen ab. Was ergibt diese Breite?`,
          `In Schritt ${k}: ${fmt(r6(iRows[k - 1].lo))} < √${a} < ${fmt(iRows[k - 1].hi)}. Die Breite ${fmt(w)} ist die größtmögliche Abweichung.`,
          [ws(`Zeile ${k} ablesen`, `In Schritt ${k} steht √${a} zwischen der unteren und der oberen Grenze.`, `${iRows[k - 1].lo.toFixed(k - 1).replace(".", ",")} < √${a} < ${iRows[k - 1].hi.toFixed(k - 1).replace(".", ",")}`),
            ws("Abweichung abschätzen", `√${a} liegt irgendwo im Intervall. Die untere Grenze ist also höchstens so weit entfernt wie die Intervallbreite, also obere minus untere Grenze.`, `${iRows[k - 1].hi.toFixed(k - 1).replace(".", ",")} − ${iRows[k - 1].lo.toFixed(k - 1).replace(".", ",")} = ${fmt(w)}`),
            ws("Ergebnis", `Die untere Grenze weicht um höchstens ${fmt(w)} von √${a} ab.`)]), hintRetry: `In Zeile ${k} steht die untere Grenze ${iRows[k - 1].lo.toFixed(k - 1).replace(".", ",")} und die obere ${iRows[k - 1].hi.toFixed(k - 1).replace(".", ",")}. Bilde die Differenz.` },
      ],
    };
  }
  // Stufe 3: Tabellenblatt-Formeln + Begründung „irrational“
  const a = pick(rng, NON_SQUARES.filter((x) => x <= 60));
  const x0 = Math.ceil(Math.sqrt(a)) + randInt(rng, 0, 2);
  const rows = heronRows(a, x0, 3);
  const cols = shuffle(rng, ["x", "y", "a"] as const);
  const L = (what: "x" | "y" | "a") => "ABC"[cols.indexOf(what)];
  const fX = `=(${L("x")}2+${L("y")}2)/2`, fY = `=${L("a")}3/${L("x")}3`, fA = `=${L("a")}2`;
  const decoy1 = `=${L("x")}2*${L("y")}2`, decoy2 = `=${L("x")}3/${L("a")}3`;
  const right = shuffle(rng, [fX, fY, fA, decoy1, decoy2]);
  const left = [`${L("x")}3 (Seite x)`, `${L("y")}3 (Seite ${a} : x)`, `${L("a")}3 (Flächeninhalt)`];
  const answer = [right.indexOf(fX), right.indexOf(fY), right.indexOf(fA)];
  const cell = (r: { x: number; y: number }, c: "x" | "y" | "a") => (c === "x" ? f6(r.x) : c === "y" ? f6(r.y) : String(a));
  const head: Inline[][] = [[""], ...cols.map((_, i) => ["ABC"[i]])];
  const headRow: Inline[][] = [["1"], ...cols.map((c) => [c === "x" ? "Seite x" : c === "y" ? `Seite ${a} : x` : "Flächeninhalt"])];
  const sheet = table(head, [headRow, ...rows.map((r, i) => [[String(i + 2)], ...cols.map((c) => [cell(r, c)])])], true);
  const correct = `Weil ${a} keine Quadratzahl ist – die Werte in der Tabelle erreichen √${a} nie.`;
  return {
    steps: [
      step("Ordne jeder Zelle die Formel zu, mit der sie berechnet wird.", [sheet, { t: "match", left, right, answer, mistakes: [
        { left: 0, right: right.indexOf(decoy1), message: "Das ist der Flächeninhalt a – die neue Seite ist der Mittelwert der beiden alten Seiten.", code: "heron.formel" },
        { left: 1, right: right.indexOf(decoy2), message: "Umgekehrt: Die zweite Seite ist Flächeninhalt geteilt durch Seite x.", code: "heron.formel" },
        { left: 0, right: right.indexOf(fY), message: "Die neue Seite x ist der Mittelwert der beiden Seiten aus der Zeile darüber.", code: "heron.formel" },
      ] }],
        `Welche Spalte hält den Flächeninhalt ${a}? In Zeile 3 entsteht die neue Seite aus den beiden Seiten darüber.`,
        `${left[0]}: ${fX} · ${left[1]}: ${fY} · ${left[2]}: ${fA}`,
        [ws("Heron-Idee", `Das Rechteck mit Flächeninhalt ${a} soll immer quadratischer werden. Die neue Seite x ist der Mittelwert der beiden Seiten der Zeile darüber, die zweite Seite ist der Flächeninhalt geteilt durch die neue Seite x.`),
          ws("Spalten zuordnen", `Die Spalten stehen in der Tabelle als ${cols.map((c, i) => `${"ABC"[i]} = ${c === "x" ? "Seite x" : c === "y" ? `Seite ${a} : x` : "Flächeninhalt"}`).join(", ")}. Die Zeile 3 rechnet mit der Zeile 2.`, `${L("x")}3: ${fX}`, `${L("y")}3: ${fY}`, `${L("a")}3: ${fA}`),
          ws("Falsche Formeln", "Das Produkt der beiden Seiten ist der Flächeninhalt a, nicht die neue Seite. Und Flächeninhalt : Seite x gibt die zweite Seite, nicht umgekehrt.", `${decoy1}: Produkt der alten Seiten`, `${decoy2}: auf den Kopf gestellt`)]),
      { ...step(`Warum hat das Heron-Verfahren für √${a} einen irrationalen Grenzwert?`, [choiceOf(rng, correct, [
        { text: "Weil die Tabelle nie aufhört – Verfahren ohne Ende haben irrationale Grenzwerte.", msg: "0,9; 0,99; 0,999; … hört auch nie auf und hat den Grenzwert 1.", detail: { code: "grenz.endlos-irrational" } },
        { text: "Weil die Werte in der Tabelle immer mehr Nachkommastellen bekommen.", msg: "Viele Nachkommastellen machen eine Zahl nicht irrational." },
        { text: `Weil das Verfahren ungenau ist – eigentlich ist √${a} eine rationale Zahl.`, msg: `√${a} lässt sich nicht als Bruch schreiben – ${a} ist keine Quadratzahl.` },
      ])], `Ist ${a} eine Quadratzahl? Prüfe, ob eine ganze Zahl quadriert genau ${a} ergibt.`, correct,
      [ws("Was wird gesucht?", `Das Heron-Verfahren nähert sich dem Grenzwert √${a}. Ob der Grenzwert rational oder irrational ist, hängt nur von ${a} ab, nicht vom Verfahren.`),
        ws("Quadratzahl?", `Liegt ${a} zwischen zwei Quadratzahlen und ist selbst keine?`, `${Math.floor(Math.sqrt(a))}² = ${Math.floor(Math.sqrt(a)) ** 2} < ${a} < ${(Math.floor(Math.sqrt(a)) + 1) ** 2} = ${Math.floor(Math.sqrt(a)) + 1}²`),
        ws("Ergebnis", `${a} ist keine Quadratzahl, also ist √${a} irrational. Die Werte der Tabelle kommen √${a} beliebig nahe, erreichen es aber nie.`)]), hintRetry: `Prüfe die Quadratzahlen um ${a}: ${Math.floor(Math.sqrt(a))}² = ${Math.floor(Math.sqrt(a)) ** 2} und ${Math.floor(Math.sqrt(a)) + 1}² = ${(Math.floor(Math.sqrt(a)) + 1) ** 2}.` },
    ],
  };
}

// Folgen: Bausteine ----------------------------------------------------------------------

type Dir = "oben" | "unten" | "abw" | null;
interface Seq { tex: string; f: (n: number) => number; fr?: (n: number) => [number, number]; lim: number | null; dir: Dir; txt: string }

/** aₙ = c ± k/n^p */
function invSeq(c: number, k: number, p: 1 | 2, sign: 1 | -1, v = "n"): Seq {
  const np = p === 1 ? v : `${v}^2`;
  const frac = `\\frac{${k}}{${np}}`;
  const cTex = c === 0 ? "" : decTex(c);
  const tex = c === 0 ? (sign > 0 ? frac : `-${frac}`) : `${cTex} ${sign > 0 ? "+" : "-"} ${frac}`;
  const txt = c === 0 ? `${sign > 0 ? "" : "−"}${k}/${p === 1 ? "n" : "n²"}` : `${fmt(c)} ${sign > 0 ? "+" : "−"} ${k}/${p === 1 ? "n" : "n²"}`;
  return { tex, txt, f: (n) => c + (sign * k) / n ** p, fr: Number.isInteger(c) ? (n) => [c * n ** p + sign * k, n ** p] : undefined, lim: c, dir: sign > 0 ? "oben" : "unten" };
}
/** aₙ = (pn + q)/(n + r) */
function ratioSeq(p: number, q: number, r: number): Seq {
  const num = `${p === 1 ? "" : p}n ${q < 0 ? "-" : "+"} ${Math.abs(q)}`.replace(/ [+-] 0$/, "");
  const den = `n ${r < 0 ? "-" : "+"} ${Math.abs(r)}`.replace(/ [+-] 0$/, "");
  const d = q - p * r;
  return { tex: `\\frac{${num}}{${den}}`, txt: `(${num.replace("-", "−")})/(${den.replace("-", "−")})`, f: (n) => (p * n + q) / (n + r), fr: (n) => [p * n + q, n + r], lim: p, dir: d > 0 ? "oben" : d < 0 ? "unten" : null };
}
/** aₙ = c + (−1)ⁿ · k/n^p */
function altSeq(c: number, k: number, p: 1 | 2): Seq {
  const np = p === 1 ? "n" : "n^2";
  const tex = `${c === 0 ? "" : `${decTex(c)} + `}(-1)^n \\cdot \\frac{${k}}{${np}}`;
  return { tex, txt: `${c === 0 ? "" : `${fmt(c)} + `}(−1)ⁿ · ${k}/${p === 1 ? "n" : "n²"}`, f: (n) => c + ((-1) ** n * k) / n ** p, fr: (n) => [c * n ** p + (-1) ** n * k, n ** p], lim: c, dir: "abw" };
}
function divSeq(rng: Rng): Seq {
  const kind = randInt(rng, 0, 3);
  const c = randInt(rng, -3, 5), k = randInt(rng, 2, 4);
  if (kind === 0) return { tex: `${c === 0 ? "" : decTex(c) + " + "}n^2`, txt: `${c === 0 ? "" : fmt(c) + " + "}n²`, f: (n) => c + n * n, lim: null, dir: null };
  if (kind === 1) return { tex: `${k}n ${c < 0 ? "-" : "+"} ${Math.abs(c)}`.replace(/ [+-] 0$/, ""), txt: `${k}n ${c < 0 ? "−" : "+"} ${Math.abs(c)}`, f: (n) => k * n + c, lim: null, dir: null };
  if (kind === 2) return { tex: `${k} \\cdot (-1)^n`, txt: `${k} · (−1)ⁿ`, f: (n) => k * (-1) ** n, lim: null, dir: null };
  const k2 = pick(rng, [2, 4]);
  return { tex: `${c === 0 ? "" : decTex(c) + " "}-\\frac{n}{${k2}}`, txt: `${c === 0 ? "" : fmt(c) + " "}− n/${k2}`, f: (n) => c - n / k2, lim: null, dir: null };
}

const aTex = (name: string, s: Seq) => `${name}_n = ${s.tex}`;

// folge-glieder ------------------------------------------------------------------------

function folgeGlieder(level: Level, rng: Rng): Draft {
  const name = pick(rng, ["a", "b", "c"]);
  let s: Seq;
  let plot = false;
  let retryHint = "";
  let shift = false;
  const ns = level !== 2 && coin(rng, 0.3) ? [1, 2, 3, 4, 10] : [1, 2, 3, 4, 5];
  const nonInt = (q: Seq) => ns.slice(1).every((n) => { const [x, y] = q.fr!(n); return x % y !== 0; });
  if (level === 1) {
    s = retry(() => {
      const c = randInt(rng, -2, 5), sg = c === 0 || coin(rng) ? 1 : -1;
      if (coin(rng, 0.45)) {
        const k = pick(rng, [1, 3, 5]);
        const q: Seq = { ...invSeq(c, k, 1, sg as 1 | -1), tex: `${c ? c + (sg > 0 ? " + " : " - ") : sg > 0 ? "" : "-"}\\frac{${k}}{2n}`, txt: `${c ? fmt(c) + (sg > 0 ? " + " : " − ") : sg > 0 ? "" : "−"}${k}/(2n)`, f: (n) => c + (sg * k) / (2 * n), fr: (n) => [2 * c * n + sg * k, 2 * n] };
        if (!nonInt(q)) return null;
        retryHint = c === 0
          ? "Bei n = 2 steht im Nenner 2 · 2. Kürze am Ende den Bruch."
          : "Bei n = 2 wird der Nenner 2 · 2. Bringe die ganze Zahl auf diesen Nenner.";
        return q;
      }
      const q = invSeq(c, pick(rng, [1, 1, 2, 3]), 1, sg as 1 | -1);
      if (!nonInt(q)) return null;
      retryHint = c === 0
        ? "Bei n = 2 steht im Nenner 2. Kürze am Ende den Bruch."
        : "Bei n = 2 steht im Nenner 2. Bringe die ganze Zahl auf diesen Nenner.";
      return q;
    });
    plot = s.tex.endsWith("\\frac{1}{n}");
  } else if (level === 2) {
    s = retry(() => {
      const kind = randInt(rng, 0, 2);
      const p = kind === 0 ? pick(rng, [1, 2, 3]) : 0;
      const qq = kind === 0 ? randInt(rng, -2, 7) : 0;
      const r = kind === 0 ? randInt(rng, 0, 4) : 0;
      const c2 = kind === 0 ? 0 : randInt(rng, kind === 1 ? 1 : -1, kind === 1 ? 6 : 4);
      const k = kind === 0 ? 0 : pick(rng, [1, 2, 3]);
      const q = kind === 0 ? ratioSeq(p, qq, r) : invSeq(c2, k, 2, kind === 1 ? -1 : 1);
      const [x0, y0] = q.fr!(1);
      if (!(y0 !== 0 && q.dir !== null && nonInt(q) && !(q.tex.includes("{n - 0}")) && x0 !== 0)) return null;
      if (kind === 0) {
        retryHint = qq === 0
          ? `Bei n = 2 wird der Zähler 2 · ${p}. Rechne dann den Nenner aus.`
          : `Bei n = 2 wird der Zähler 2 · ${p} ${qq < 0 ? "−" : "+"} ${Math.abs(qq)}. Rechne dann den Nenner aus.`;
      } else if (c2 === 0) {
        retryHint = "Bei n = 2 steht im Nenner 2². Kürze am Ende den Bruch.";
      } else {
        retryHint = "Bei n = 2 steht im Nenner 2². Bringe die ganze Zahl auf diesen Nenner.";
      }
      return q;
    });
  } else {
    s = retry(() => { const q = altSeq(randInt(rng, -3, 5), randInt(rng, 1, 5), pick(rng, [1, 1, 2])); return nonInt(q) ? q : null; });
    shift = coin(rng, 0.3);
    if (shift) s = { ...s, tex: s.tex.replace("(-1)^n", "(-1)^{n+1}"), txt: s.txt.replace("(−1)ⁿ", "(−1)ⁿ⁺¹"), f: ((g) => (n: number) => 2 * s.lim! - g(n))(s.f), fr: ((g) => (n: number) => { const [p, q] = g(n); return [2 * s.lim! * q - p, q] as [number, number]; })(s.fr!) };
    retryHint = shift
      ? "Beim zweiten Glied ist der Exponent ungerade. Der Bruch wird abgezogen."
      : "Beim zweiten Glied ist der Exponent gerade. Der Bruch bleibt positiv.";
  }
  const rows: Inline[][][] = ns.map((n, i) => {
    const [p, q] = s.fr!(n);
    if (i === 0) return [[String(n)], [$(frTex(p, q))]];
    return [[String(n)], [fracGap(p, q)]];
  });
  const vals = ns.map((n) => { const [p, q] = s.fr!(n); return `${name}${sub(n)} = ${frStr(p, q)}`; });
  const steps: Step[] = [{ ...step("Berechne die Glieder der Folge und gib sie als vollständig gekürzte Brüche an.", [m`${aTex(name, s)}`, table([["n"], [`${name}ₙ`]], rows)],
    level === 3 ? `Setze n = 2 und n = 3 in $${s.tex}$ ein: Wie ändert $${shift ? "(-1)^{n+1}" : "(-1)^n"}$ jeweils das Vorzeichen des Bruchs?` : level === 2 ? `Setze n = 2 in $${s.tex}$ ein. Achte darauf, Zähler und Nenner getrennt zu berechnen.` : `Setze n = 2 in $${s.tex}$ ein. Was ergibt der Zähler, was der Nenner?`,
    vals.join("; "), ns.slice(1).map((n) => { const [p, q] = s.fr!(n); return wl(`n = ${n}`, `${name}${sub(n)} = ${frStr(p, q)}`); })), hintRetry: retryHint }];
  if (plot) {
    const c = s.lim!;
    const lo = Math.floor(Math.min(s.f(1), c - 0.5) * 4) / 4 - 0.25, hi = Math.ceil(Math.max(s.f(1), c + 0.5) * 4) / 4 + 0.25;
    const P = (n: number): [number, number] => [n, r6(s.f(n))];
    steps.push(step(`Trage die Punkte für n = 2 und n = 4 in das Diagramm ein.`, [{ t: "coord", xMin: 0, xMax: 6, yMin: lo, yMax: hi, yStep: 0.25, yLabelEvery: 1, xLabel: "n", yLabel: `${name}ₙ`, dots: [P(1)],
      place: [{ gap: "gridpoint", label: `P${sub(2)}`, answer: P(2), mistakes: [{ at: [2, r6(c - (s.f(2) - c))], message: "Prüfe das Vorzeichen: Liegt der Punkt über oder unter der Linie auf Höhe " + fmt(c) + "?" }] }, { gap: "gridpoint", label: `P${sub(4)}`, answer: P(4) }] }],
      `Rechne ${name}₂ und ${name}₄ aus. Wo liegt der Punkt dann im Kästchenraster?`, `P₂(2 | ${fmt(r6(s.f(2)))}), P₄(4 | ${fmt(r6(s.f(4)))})`,
      [ws("Glied für n = 2", `Setze n = 2 in den Term ein. Der Punkt hat die Koordinaten (n | ${name}ₙ).`, `${name}₂ = ${frStr(...s.fr!(2))} = ${fmt(r6(s.f(2)))}`),
        ws("Glied für n = 4", "Dasselbe mit n = 4.", `${name}₄ = ${frStr(...s.fr!(4))} = ${fmt(r6(s.f(4)))}`),
        ws("Punkte eintragen", "Gehe auf der waagrechten Achse bis n und dann senkrecht bis zur Höhe des Gliedes. Ein Kästchen nach oben ist 0,25. Wandle dazu den Wert in eine Dezimalzahl um.", `P${sub(2)}(2 | ${fmt(r6(s.f(2)))})`, `P${sub(4)}(4 | ${fmt(r6(s.f(4)))})`)]));
  }
  return { steps };
}
const SUB = "₀₁₂₃₄₅₆₇₈₉";
const sub = (n: number) => String(n).split("").map((d) => SUB[Number(d)]).join("");

// folge-grenzwert-vermuten -------------------------------------------------------------------

function grenzwertVermuten(level: Level, rng: Rng): Draft {
  const name = pick(rng, ["a", "b", "c"]);
  if (level <= 2) {
    const div = level === 2 && coin(rng, 0.35);
    const s: Seq = div ? divSeq(rng) : level === 1
      ? invSeq(randInt(rng, -3, 6), pick(rng, [1, 2, 3, 5]), 1, coin(rng) ? 1 : -1)
      : invSeq(pick(rng, [0.5, 1, 1.5, 2, 2.5, 3, -1, -0.5, 4]), pick(rng, [1, 2, 3]), 2, coin(rng) ? 1 : -1);
    const graph = level === 1 && coin(rng, 0.4);
    const ns = level === 1 ? [1, 2, 5, 10, 100, 1000] : [1, 2, 5, 10, 100];
    const show: Content[] = graph
      ? [seqPlot([s.f], 12, { name })[0]]
      : [...(level === 2 ? [m`${aTex(name, s)}`] : []), table([["n"], ...ns.map((n) => [String(n)])], [[[`${name}ₙ`], ...ns.map((n) => [fmt(r6(s.f(n)))])]], true)];
    const last = r6(s.f(ns[ns.length - 1]));
    const lim = s.lim;
    const gap = lim === null
      ? { ...nGap(0), blank: true, blankMessage: "Diese Folge hat keinen Grenzwert – das Feld bleibt leer." }
      : nGap(lim, { mistakes: [mk(last, "Das ist nur ein Glied der Folge – gesucht ist die Zahl, der sich die Glieder immer weiter nähern.", undefined, "grenz.glied"), ...(lim !== 0 ? [mk(0, "Die Glieder kommen nicht der 0 nahe – schau, bei welcher Zahl sie sich sammeln.", undefined, "grenz.null")] : [])] });
    const content: Content[] = [...show];
    if (level === 2) content.push(text("Die Folge ", sel(["hat einen Grenzwert", "hat keinen Grenzwert"], lim === null ? 1 : 0, [{ option: lim === null ? 0 : 1, message: lim === null ? "Die Glieder wachsen (oder springen) immer weiter – sie nähern sich keiner festen Zahl." : "Die Glieder kommen einer festen Zahl immer näher." , code: "grenz.konvergenz" }]), "."));
    content.push(text("Grenzwert: ", gap, level === 2 ? " (leer lassen, wenn es keinen gibt)" : ""));
    const ex = lim === null ? `Die Glieder ${name}ₙ = ${s.txt} nähern sich keiner festen Zahl – kein Grenzwert.` : `Die Glieder kommen ${fmt(lim)} beliebig nahe: Grenzwert ${fmt(lim)}.`;
    return {
      steps: [{ ...step(level === 1 ? `Welchem Grenzwert nähert sich die Folge (${name}ₙ)?` : `Hat die Folge (${name}ₙ) einen Grenzwert? Gib ihn an.`, content,
        `Der Wert ${name}₁ = ${fmt(r6(s.f(1)))} ist nur ein Glied. Wohin laufen die späteren Werte?`, ex,
        [ws("Glieder ansehen", graph ? "Lies im Diagramm ab, wo die Punkte für größere n liegen." : "Betrachte, wie sich die Glieder für größer werdende n verhalten.", ...ns.map((n) => `${name}${sub(n)} = ${fmt(r6(s.f(n)))}`)),
          lim === null
            ? ws("Kein Grenzwert", `Die Glieder werden immer größer oder immer kleiner (oder springen zwischen festen Werten hin und her). Sie sammeln sich bei keiner festen Zahl, deshalb gibt es keinen Grenzwert.`)
            : ws("Muster erkennen", `Der Teil mit n im Nenner wird für große n immer kleiner und kommt der 0 beliebig nahe. Übrig bleibt ${lim === 0 ? "die 0" : "die feste Zahl " + fmt(lim)}.`),
          lim === null ? ws("Ergebnis", `${name}ₙ = ${s.txt} hat keinen Grenzwert; das Feld bleibt leer.`) : ws("Grenzwert", `Die Glieder kommen ${fmt(lim)} beliebig nahe. Das ist der Grenzwert.`, `lim ${name}ₙ = ${fmt(lim)}`)]), ...(lim !== null ? { hintRetry: `Für n = 10 ist ${name}${sub(10)} ${eqA(s.f(10), 3)}. Welcher festen Zahl kommen die Werte näher?` } : {}) }],
    };
  }
  // Stufe 3: Limes-Schreibweise + Richtung
  const s = retry(() => {
    const kind = randInt(rng, 0, 2);
    const q = kind === 0 ? ratioSeq(randInt(rng, 1, 5), randInt(rng, -6, 9), randInt(rng, 1, 5)) : kind === 1 ? invSeq(randInt(rng, -2, 6), randInt(rng, 1, 9), pick(rng, [1, 2]), coin(rng) ? 1 : -1) : altSeq(randInt(rng, -2, 5), randInt(rng, 1, 5), pick(rng, [1, 2]));
    return q.dir ? q : null;
  });
  const DIRS = ["von oben", "von unten", "abwechselnd von beiden Seiten"];
  const dIdx = s.dir === "oben" ? 0 : s.dir === "unten" ? 1 : 2;
  const lim = s.lim!;
  const gm: Mistake[] = [mk(r6(s.f(1)), `Das ist ${name}₁ – gesucht ist der Wert für sehr große n.`, undefined, "grenz.glied")];
  if (s.tex.startsWith("\\frac{") && s.fr) { const [p0] = s.fr(0); const [, d0] = s.fr(0); if (d0 !== 0) gm.push(mk(r6(p0 / d0), "Für große n zählen nur die Terme mit n – die Zahlen ohne n werden unwichtig.", undefined, "grenz.konstanten")); }
  return {
    steps: [{ ...step("Gib den Grenzwert an und beschreibe, wie sich die Folge ihm nähert.", [m`${aTex(name, s)}`, m`\lim_{n \to \infty} ${name}_n = ${nGap(lim, { mistakes: gm })}`,
      text("Die Folge nähert sich dem Grenzwert ", sel(DIRS, dIdx, DIRS.map((_, i) => i).filter((i) => i !== dIdx).map((i) => ({ option: i, message: i === 2 ? "Wechselt das Vorzeichen des Terms mit n? Dann erst abwechselnd." : `Setze n = 1, 2, 3 ein: Liegen die Glieder über oder unter ${fmt(lim)}?`, code: "grenz.richtung" }))), ".")],
      `Setze n = 10 und n = 100 in $${s.tex}$ ein. Welcher Teil des Terms verschwindet dabei?`,
      `${name}₁ ${eqA(s.f(1), 3)}, ${name}₁₀ ${eqA(s.f(10), 3)}, ${name}₁₀₀ ${eqA(s.f(100), 4)}: lim = ${fmt(lim)}, Annäherung ${DIRS[dIdx]}.`,
      [ws("Werte für große n", "Setze verschiedene n ein, auch sehr große. So siehst du, wohin die Glieder laufen.", `${name}₁ ${eqA(s.f(1), 3)}`, `${name}₁₀ ${eqA(s.f(10), 3)}`, `${name}₁₀₀ ${eqA(s.f(100), 4)}`, `${name}₁₀₀₀ ${eqA(s.f(1000), 5)}`),
        ws("Grenzwert", `Bei sehr großem n spielen Zahlen ohne n kaum noch eine Rolle, und Brüche mit n im Nenner werden fast 0. Die Glieder kommen ${fmt(lim)} beliebig nahe.`, `lim ${name}ₙ = ${fmt(lim)}`),
        ws("Richtung", dIdx === 2 ? `Die Glieder liegen mal über, mal unter ${fmt(lim)}, weil (−1)ⁿ das Vorzeichen wechselt: abwechselnd von beiden Seiten.` : `Alle Glieder liegen ${dIdx === 0 ? "über" : "unter"} ${fmt(lim)}, zum Beispiel ${name}₁ ${dIdx === 0 ? ">" : "<"} ${fmt(lim)}: ${DIRS[dIdx]}.`, `${name}₁ ${eqA(s.f(1), 3)}`, `${name}₂ ${eqA(s.f(2), 3)}`, `${name}₃ ${eqA(s.f(3), 3)}`)]), hintRetry: `Setze n = 100 ein: ${name}₁₀₀ ${eqA(s.f(100), 4)}. Welcher Teil des Terms wird für große n fast 0?` }],
  };
}

// folge-graph-zuordnen -----------------------------------------------------------------

function graphZuordnen(level: Level, rng: Rng): Draft {
  const names = ["a", "b", "c", "d"];
  const seqs: Seq[] = retry(() => {
    if (level === 1) {
      const cs = sample(rng, [0, 1, 2, 3, 4, -1, -2], 3);
      return cs.map((c) => invSeq(c, pick(rng, [1, 2, 3]), 1, coin(rng) ? 1 : -1));
    }
    if (level === 2) {
      const c = randInt(rng, -1, 3), k = pick(rng, [1, 2, 3]);
      const list = [invSeq(c, k, 1, 1), invSeq(c, k, 1, -1), altSeq(c, k, 1)];
      return coin(rng) ? list : [invSeq(c, k, 1, 1), invSeq(c, k, 1, -1), invSeq(c + pick(rng, [-2, 2]), k, 1, coin(rng) ? 1 : -1)];
    }
    const cs = sample(rng, [0, 1, 2, 3, -1], 3);
    const list = [invSeq(cs[0], pick(rng, [1, 2]), 1, 1), invSeq(cs[1], pick(rng, [1, 2]), 1, -1), altSeq(cs[2], pick(rng, [1, 2]), 1), divSeq(rng)];
    const d = list[3];
    const vals = Array.from({ length: 8 }, (_, i) => d.f(i + 1));
    return Math.max(...vals) - Math.min(...vals) <= 12 ? shuffle(rng, list) : null;
  });
  const n = seqs.length;
  const cards = seqPlot(seqs.map((s) => s.f), 8, { name: "Wert" });
  const order = shuffle(rng, seqs.map((_, i) => i));
  const rightCards = order.map((i) => cards[i]);
  const letters = ["A", "B", "C", "D"].slice(0, n);
  const left = seqs.map((s, i) => $(aTex(names[i], s)));
  const answer = seqs.map((_, i) => order.indexOf(i));
  const steps = [{ ...step("Ordne jeder Folge ihr Punktdiagramm zu.", [{ t: "match", left, right: letters, answer, rightCards } as Content],
    level === 2 ? "Setze n = 1 ein: Liegt der erste Punkt über oder unter dem Grenzwert? Wechseln die Punkte die Seite?" : "Wo liegen die Punkte für große n? Und wo liegt der erste Punkt (n = 1)?",
    seqs.map((_, i) => `${names[i]}ₙ → ${letters[order.indexOf(i)]}`).join(" · "),
    seqs.map((s, i) => wl(`${names[i]}ₙ`, `${names[i]}₁ = ${fmt(r6(Math.round(s.f(1) * 100) / 100))}, ${s.lim === null ? "kein Grenzwert" : `Grenzwert ${fmt(s.lim)}`} → Diagramm ${letters[order.indexOf(i)]}`))), hintRetry: `Für n = 1 ist ${names[0]}₁ = ${fmt(r6(seqs[0].f(1)))} und für n = 2 ${names[0]}₂ = ${fmt(r6(seqs[0].f(2)))}. Welches Diagramm hat beide Punkte?` }];
  if (level < 3) {
    steps.push({ ...step("Gib die Grenzwerte der Folgen an.", [table([["Folge"], ["Grenzwert"]], seqs.map((s, i) => [[$(`${names[i]}_n`)], [nGap(s.lim!, { mistakes: [mk(r6(s.f(1)), "Das ist das erste Glied, nicht der Grenzwert.", undefined, "grenz.glied")] })]]))],
      `Setze n = 100 in die Folge $${names[0]}_n$ ein. Welcher Wert bleibt fast übrig?`, seqs.map((s, i) => `${names[i]}ₙ → ${fmt(s.lim!)}`).join("; "),
      seqs.map((s, i) => ws(`${names[i]}ₙ`, `Für große n wird der Bruch mit n im Nenner fast 0. Es bleibt die feste Zahl.`, `${names[i]}${sub(10)} ${eqA(s.f(10), 3)}`, `${names[i]}${sub(100)} ${eqA(s.f(100), 4)}`, `lim ${names[i]}ₙ = ${fmt(s.lim!)}`))), hintRetry: `Für n = 10 ist ${names[0]}${sub(10)} ${eqA(seqs[0].f(10), 3)}. Welcher feste Wert bleibt für große n übrig?` });
  } else {
    const di = seqs.findIndex((q) => q.lim === null);
    const ci = pick(rng, [0, 1, 2, 3].filter((i) => i !== di));
    const [d0, d1, d2] = [seqs[di].f(10), seqs[di].f(11), seqs[di].f(12)];
    const diTrend = d1 > d0 && d2 > d1 ? "größer" : d1 < d0 && d2 < d1 ? "kleiner" : "";
    const diRetry = diTrend
      ? `Bei (${names[di]}ₙ) werden die Werte für n = 10, 11, 12 immer ${diTrend}. Was folgt daraus für einen Grenzwert?`
      : `Bei (${names[di]}ₙ) wechseln die Werte für n = 10, 11, 12 das Vorzeichen. Was folgt daraus für einen Grenzwert?`;
    const opts = seqs.map((_, i) => `(${names[i]}ₙ)`);
    steps.push({ ...step(`Welche Folge hat keinen Grenzwert? Gib dann den Grenzwert von (${names[ci]}ₙ) an.`, [
      { t: "choice", options: opts, answer: [di], mistakes: [0, 1, 2, 3].filter((i) => i !== di).map((i) => ({ option: i, message: seqs[i].dir === "abw" ? "Die Punkte springen – aber die Sprünge werden immer kleiner. Das ist konvergent." : "Diese Punkte sammeln sich bei einer festen Zahl.", code: "grenz.konvergenz" })) },
      text(`Grenzwert von (${names[ci]}ₙ): `, nGap(seqs[ci].lim!, { mistakes: [mk(r6(seqs[ci].f(1)), "Das ist das erste Glied.", undefined, "grenz.glied")] }))],
      `Vergleiche (${names[ci]}ₙ) bei n = 10 und n = 100 mit den anderen Folgen. Sammeln sich die Glieder?`,
      `(${names[di]}ₙ) mit ${names[di]}ₙ = ${seqs[di].txt} hat keinen Grenzwert. (${names[ci]}ₙ) → ${fmt(seqs[ci].lim!)}.`,
      [ws("Punkte betrachten", "Prüfe bei jedem Diagramm, ob sich die Punkte für große n bei einer festen Zahl sammeln. Springende Punkte sammeln sich trotzdem, wenn die Sprünge immer kleiner werden."),
        ws(`(${names[di]}ₙ) hat keinen Grenzwert`, `Die Punkte von ${names[di]}ₙ = ${seqs[di].txt} wachsen, fallen immer weiter oder springen immer gleich weit hin und her. Sie sammeln sich bei keiner Zahl.`, `${names[di]}${sub(5)} = ${fmt(r6(seqs[di].f(5)))}`, `${names[di]}${sub(6)} = ${fmt(r6(seqs[di].f(6)))}`, `${names[di]}${sub(7)} = ${fmt(r6(seqs[di].f(7)))}`),
        ws(`Grenzwert von (${names[ci]}ₙ)`, `Die Punkte von ${names[ci]}ₙ = ${seqs[ci].txt} sammeln sich bei einer festen Zahl, weil der Bruch fast 0 wird.`, `${names[ci]}${sub(100)} ${eqA(seqs[ci].f(100), 4)}`, `lim ${names[ci]}ₙ = ${fmt(seqs[ci].lim!)}`)]), hintRetry: diRetry });
  }
  return { steps };
}

// folge-abstand ---------------------------------------------------------------------------

const EPS = [0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001];

function folgeAbstand(level: Level, rng: Rng): Draft {
  const name = pick(rng, ["a", "b", "c"]);
  if (level === 1) {
    const [k, e] = retry(() => { const k = randInt(rng, 1, 9), e = pick(rng, EPS); return Number.isInteger(r6(k / e)) && k / e <= 9000 ? [k, e] : null; });
    const n0 = r6(k / e);
    const s = invSeq(0, k, 1, 1);
    return {
      steps: [
        step(`Die Folge hat den Grenzwert 0. Für welches n ist der Abstand |${name}ₙ − 0| genau ${fmt(e)}?`, [m`${aTex(name, s)}`, m`\frac{${k}}{n} = ${decTex(e)} \quad\Rightarrow\quad n = ${nGap(n0, { mistakes: [mk(r6(k * e), `Umgekehrt: n = ${k} : ${fmt(e)}.`, undefined, "abstand.umkehr")] })}`],
          `Löse ${k}/n = ${fmt(e)} nach n auf.`, `${k}/n = ${fmt(e)} ⇒ n = ${k} : ${fmt(e)} = ${fmt(n0)}`,
          [ws("Abstand aufschreiben", `Der Grenzwert ist 0. Der Abstand eines Gliedes zum Grenzwert ist der Betrag der Differenz: |${name}ₙ − 0|. Bei dieser Folge ist das ${k}/n.`, `|${name}ₙ − 0| = ${k}/n`),
            ws("Gleichung aufstellen", `Der Abstand soll genau ${fmt(e)} sein.`, `${k}/n = ${fmt(e)}`),
            ws("Nach n auflösen", `Wenn ${k} geteilt durch n den Wert ${fmt(e)} ergibt, dann ist n gleich ${k} geteilt durch ${fmt(e)}.`, `n = ${k} : ${fmt(e)} = ${fmt(n0)}`)]),
        step(`Ab welchem Glied ist der Abstand kleiner als ${fmt(e)}?`, [text("ab n = ", nGap(n0 + 1, { mistakes: [mk(n0, `Für n = ${fmt(n0)} ist der Abstand genau ${fmt(e)} – nicht kleiner.`, undefined, "abstand.grenze")] }))],
          `Vergleiche den Abstand bei zwei benachbarten n mit ${fmt(e)}. Zählt „genau gleich“ schon als kleiner?`, `Für n = ${fmt(n0)} ist der Abstand genau ${fmt(e)}, ab n = ${fmt(n0 + 1)} ist er kleiner.`,
          [ws("Abstand bei n = " + fmt(n0), "Das Ergebnis aus dem ersten Schritt: Hier ist der Abstand genau gleich der Schranke, aber nicht kleiner.", `${k}/${fmt(n0)} = ${fmt(e)}`),
            ws("Nächstes Glied", "Je größer n, desto kleiner ist k/n. Schon das nächste Glied liegt unter der Schranke.", `${k}/${fmt(n0 + 1)} ${eqA(k / (n0 + 1), 6)} < ${fmt(e)}`),
            ws("Ergebnis", `Ab n = ${fmt(n0 + 1)} ist der Abstand kleiner als ${fmt(e)}.`)]),
      ],
    };
  }
  if (level === 2) {
    const kind = randInt(rng, 0, 2);
    const c = randInt(rng, -3, 8);
    let s: Seq, ans: number, why: string, retryTxt: string;
    const e = pick(rng, EPS);
    if (kind === 0) {
      const k = retry(() => { const k = randInt(rng, 1, 9); return Number.isInteger(r6(k / e)) && k / e <= 9000 ? k : null; });
      s = invSeq(c, k, 1, coin(rng) ? 1 : -1); ans = r6(k / e) + 1; why = `|${name}ₙ − ${fmtP(c)}| = ${k}/n < ${fmt(e)} ⇔ n > ${fmt(r6(k / e))}`;
      retryTxt = `Der Abstand ist ${k}/n. Setze ihn kleiner als ${fmt(e)}.`;
    } else if (kind === 1) {
      const [k, e2] = retry(() => { const k = randInt(rng, 1, 9), e2 = pick(rng, [0.01, 0.04, 0.0001, 0.0004, 0.0025, 0.0016, 0.25, 0.09, 0.36]); const q = r6(k / e2); return isSquare(q) ? [k, e2] : null; });
      s = invSeq(c, k, 2, coin(rng) ? 1 : -1); ans = Math.sqrt(r6(k / e2)) + 1; why = `|${name}ₙ − ${fmtP(c)}| = ${k}/n² < ${fmt(e2)} ⇔ n² > ${fmt(r6(k / e2))} ⇔ n > ${Math.sqrt(r6(k / e2))}`;
      return absStep(name, s, e2, ans, why, `Der Abstand ist ${k}/n². Setze ihn kleiner als ${fmt(e2)}.`);
    } else {
      const k = retry(() => { const k = randInt(rng, 1, 9); return Number.isInteger(r6(k / e)) && k / e <= 9000 && k / e > 10 ? k : null; });
      const mm = randInt(rng, 1, 5);
      s = { tex: `${c === 0 ? "" : decTex(c) + " + "}\\frac{${k}}{n + ${mm}}`, txt: `${c === 0 ? "" : fmt(c) + " + "}${k}/(n + ${mm})`, f: (n) => c + k / (n + mm), lim: c, dir: "oben" };
      ans = r6(k / e) - mm + 1; why = `${k}/(n + ${mm}) < ${fmt(e)} ⇔ n + ${mm} > ${fmt(r6(k / e))} ⇔ n > ${fmt(r6(k / e) - mm)}`;
      return absStep(name, s, e, ans, why, `Der Abstand ist ${k}/(n + ${mm}). Setze ihn kleiner als ${fmt(e)}.`);
    }
    return absStep(name, s, e, ans, why, retryTxt);
  }
  // Stufe 3: exponentiell, Taschenrechner
  const S = pick(rng, [20, 50, 80, 100, 10, 30]), A = pick(rng, [10, 20, 30, 40, 5]), b = pick(rng, [0.5, 0.6, 0.7, 0.8, 0.4, 0.9]);
  const e = pick(rng, [0.1, 0.01, 0.001]);
  const up = coin(rng);
  let n = 0; while (A * b ** n >= e - 1e-12) n++;
  const s: Seq = { tex: `${S} ${up ? "-" : "+"} ${A} \\cdot ${decTex(b)}^n`, txt: `${S} ${up ? "−" : "+"} ${A} · ${fmt(b)}ⁿ`, f: (k) => S + (up ? -1 : 1) * A * b ** k, lim: S, dir: up ? "unten" : "oben" };
  const x = Math.log(e / A) / Math.log(b);
  return {
    steps: [{ ...step(`Ab welchem Glied ist der Abstand zum Grenzwert ${S} kleiner als ${fmt(e)}?`, [m`${aTex(name, s)}`, text("ab n = ", nGap(n, { mistakes: [...trMs(x, n), mk(n - 1, `Für n = ${n - 1} ist der Abstand noch ${eqA(A * b ** (n - 1), 5)} – nicht kleiner als ${fmt(e)}.`, undefined, "abstand.grenze")] }))],
      `Probiere größere n aus, oder löse $${A} · ${decTex(b)}^n < ${fmt(e)}$ mit dem Logarithmus.`,
      `${A} · ${fmt(b)}ⁿ < ${fmt(e)} ⇔ n > log(${fmt(e)} : ${A}) : log(${fmt(b)}) ≈ ${fmt(r6(Math.round(x * 100) / 100))}. Also ab n = ${n}.`,
      [wl("Abstand", `|${name}ₙ − ${S}| = ${A} · ${fmt(b)}ⁿ`), wl("Kontrolle", `n = ${n - 1}: Abstand ${eqA(A * b ** (n - 1), 5)}; n = ${n}: Abstand ${eqA(A * b ** n, 6)}`)]), hintRetry: `Für n = 0 ist der Abstand ${fmt(A)}. Bei jedem Schritt wird er mit ${fmt(b)} malgenommen.` }],
  };
}
function absStep(name: string, s: Seq, e: number, ans: number, why: string, retry: string): Draft {
  return {
    steps: [{ ...step(`Ab welchem Glied ist der Abstand zum Grenzwert kleiner als ${fmt(e)}?`, [m`${aTex(name, s)}`, text(`Grenzwert: ${fmt(s.lim!)}     ab n = `, nGap(ans, { mistakes: [mk(ans - 1, "Für dieses n ist der Abstand genau so groß – nicht kleiner.", undefined, "abstand.grenze")] }))],
      `Schreibe den Abstand als Term in n. Welche Ungleichung entsteht mit der Schranke ${fmt(e)}?`, `${why}. Also ab n = ${ans}.`,
      [ws("Abstand als Term", `Der Grenzwert ist ${fmt(s.lim!)}. Der Abstand eines Gliedes ist der Betrag der Differenz zum Grenzwert.`, `|${name}ₙ − ${fmtP(s.lim!)}|`),
        ws("Ungleichung lösen", `Der Abstand soll kleiner als ${fmt(e)} sein. Löse die Ungleichung nach n.`, why),
        ws("Erstes passendes n", `Die kleinste natürliche Zahl, die größer als die Grenze ist, ist ${ans}. Zur Kontrolle: ein Glied vorher ist der Abstand nicht kleiner.`, `n = ${ans - 1}: Abstand ${eqA(Math.abs(s.f(ans - 1) - s.lim!), 6)}`, `n = ${ans}: Abstand ${eqA(Math.abs(s.f(ans) - s.lim!), 6)} < ${fmt(e)}`)]), hintRetry: retry }],
  };
}

// grenzwert-null-komma-neun ------------------------------------------------------------------

const nines = (c: number, n: number) => r6(c + 1 - 0.1 ** n);

function nullKommaNeun(level: Level, rng: Rng): Draft {
  const c = coin(rng, level === 2 ? 0.45 : 0.7) ? 0 : randInt(rng, 1, 5);
  const L = c + 1;
  if (level === 1) {
    const s0 = randInt(rng, 1, 3);
    const ns = [s0, s0 + 1, s0 + 2, s0 + 3];
    const rows: Inline[][][] = ns.map((n, i) => {
      const v = nines(c, n), d = r6(0.1 ** n);
      if (i === 0) return [[String(n)], [fmt(v)], [fmt(d)]];
      const gapA = coin(rng);
      return [[String(n)],
        [gapA ? nGap(v, { width: 9, mistakes: [mk(r6(c + 0.9 * n), "Mit jedem Schritt kommt eine 9 dazu.")] }) : fmt(v)],
        [!gapA || coin(rng, 0.5) ? nGap(d, { width: 9, mistakes: [mk(r6(0.1 * n), `Der Abstand hat n − 1 Nullen hinter dem Komma.`, undefined, "neun.abstand")] }) : fmt(d)]];
    });
    return {
      steps: [{ ...step(`Ergänze die Glieder der Folge ${fmt(nines(c, 1))}; ${fmt(nines(c, 2))}; … und ihren Abstand zu ${L}.`, [table([["n"], ["aₙ"], [`${L} − aₙ`]], rows)],
        `Vergleiche die Zeilen zu n = ${ns[0]} und n = ${ns[0] + 1}. Wird der Abstand ${L} − aₙ dabei kleiner?`,
        ns.map((n) => `a${sub(n)} = ${fmt(nines(c, n))}, Abstand ${fmt(r6(0.1 ** n))}`).join("; ") + `. Der Abstand wird beliebig klein.`,
        [ws("Glieder ergänzen", `Bei jedem Schritt kommt hinter dem Komma eine 9 dazu: ${fmt(nines(c, 1))}; ${fmt(nines(c, 2))}; ${fmt(nines(c, 3))}; …`, ...ns.map((n) => `a${sub(n)} = ${fmt(nines(c, n))}`)),
          ws("Abstand zu " + L, `Ziehe jedes Glied von ${L} ab. Der Abstand bekommt mit jedem Schritt eine Null mehr, er wird also jedes Mal 10-mal kleiner.`, ...ns.map((n) => `${L} − a${sub(n)} = ${fmt(r6(0.1 ** n))}`)),
          ws("Folgerung", `Der Abstand wird kleiner als jede noch so kleine positive Zahl. Die Folge nähert sich ${L} also beliebig nahe: ${L} ist der Grenzwert.`)]), hintRetry: `Bei n = ${ns[0]} ist aₙ = ${fmt(nines(c, ns[0]))} und der Abstand ${fmt(r6(0.1 ** ns[0]))}. Bei der nächsten Zeile hat der Abstand eine Null mehr.` }],
    };
  }
  if (level === 2 && coin(rng, 0.4)) {
    const d = randInt(rng, 1, 8);
    const s0 = randInt(rng, 1, 3);
    const val = (n: number) => fmt(r6((d / 9) * (1 - 0.1 ** n)));
    const correct = `$a_n = \\frac{${d}}{9} \\cdot (1 - 0{,}1^n)$`;
    return {
      steps: [
        { ...step("Welche Bildungsvorschrift passt zur Tabelle?", [table([["n"], ...[0, 1, 2, 3].map((i) => [String(s0 + i)])], [[["aₙ"], ...[0, 1, 2, 3].map((i) => [val(s0 + i)])]], true),
          choiceOf(rng, correct, [
            { text: `$a_n = \\frac{${d}}{9} - 0{,}1^n$`, msg: `Setze n = 1 ein: ${frStr(d, 9)} − 0,1 ist nicht 0,${d}.` },
            { text: `$a_n = 0{,}${d}^n$`, msg: `0,${d}² = ${fmt(r6((d / 10) ** 2))} – nicht 0,${d}${d}.`, detail: { code: "neun.potenz" } },
            { text: `$a_n = 0{,}${d} \\cdot n$`, msg: `Für n = 2 ergibt das ${fmt(r6(0.2 * d))} – nicht 0,${d}${d}.` },
          ])],
          `Prüfe die Vorschriften mit der ersten Tabellenzeile: Welche ergibt für n = ${s0} den Wert ${val(s0)}?`,
          `Abstand zu ${frStr(d, 9)}: ${frStr(d, 9)} · 0,1ⁿ, also aₙ = ${frStr(d, 9)} · (1 − 0,1ⁿ).`,
          [ws("Wohin laufen die Glieder?", `0,${d}; 0,${d}${d}; 0,${d}${d}${d}; … nähern sich der periodischen Zahl 0,${d}̅. Das ist der Bruch ${frStr(d, 9)}.`),
            ws("Abstand zu " + frStr(d, 9), `Der Abstand wird mit jedem Schritt 10-mal kleiner: ${frStr(d, 9)} · 0,1; ${frStr(d, 9)} · 0,01; … also ${frStr(d, 9)} · 0,1ⁿ.`),
            ws("Vorschrift", `Das Glied ist der Grenzwert ${frStr(d, 9)} minus der Abstand. Ausklammern von ${frStr(d, 9)} gibt die Vorschrift.`, `aₙ = ${frStr(d, 9)} − ${frStr(d, 9)} · 0,1ⁿ = ${frStr(d, 9)} · (1 − 0,1ⁿ)`, `Kontrolle n = ${s0}: ${frStr(d, 9)} · (1 − 0,1${sup(s0)}) = ${val(s0)}`)]), hintRetry: `Bei n = ${s0} ist aₙ = ${val(s0)}, bei n = ${s0 + 1} ist aₙ = ${val(s0 + 1)}. Wie weit ist jeder Wert noch von ${frStr(d, 9)} entfernt, und wird dieser Abstand zehnmal kleiner?` },
        { ...step("Gib den Grenzwert der Folge als vollständig gekürzten Bruch an.", [text("Grenzwert: ", fracGap(d, 9))],
          `0,${d}; 0,${d}${d}; … nähert sich der periodischen Zahl 0,${d}̅.`, `0,${d}̅ = ${frStr(d, 9)} – genauso wie 0,9̅ = 9/9 = 1.`,
          [ws("Vorschrift auswerten", `In aₙ = ${frStr(d, 9)} · (1 − 0,1ⁿ) wird 0,1ⁿ für große n beliebig klein, es nähert sich 0.`, `0,1ⁿ → 0`, `1 − 0,1ⁿ → 1`),
            ws("Grenzwert", `Es bleibt ${frStr(d, 9)} mal 1. Der Grenzwert ist der Bruch ${frStr(d, 9)}.`, `lim aₙ = ${frStr(d, 9)}`),
            ws("Deutung", `Der Grenzwert 0,${d}̅ ist also genau ${frStr(d, 9)}. Das ist dasselbe Prinzip wie bei 0,9̅ = 9/9 = 1.`)]), hintRetry: `Bei n = 100 ist 0,1${sup(100)} schon fast 0. Was passiert dann mit dem Faktor (1 − 0,1ⁿ)?` },
      ],
    };
  }
  if (level === 2) {
    const correct = `$a_n = ${L} - 0{,}1^n$`;
    const s0 = randInt(rng, 1, 3);
    return {
      steps: [
        { ...step("Welche Bildungsvorschrift passt zur Tabelle?", [((s0: number) => table([["n"], ...[0, 1, 2, 3].map((i) => [String(s0 + i)])], [[["aₙ"], ...[0, 1, 2, 3].map((i) => [fmt(nines(c, s0 + i))])]], true))(s0),
          choiceOf(rng, correct, [
            { text: `$a_n = ${c === 0 ? "" : c + " + "}0{,}9^n$`, msg: `Für n = 2 ergibt das ${fmt(r6(c + 0.81))} – nicht ${fmt(r6(c + 0.99))}.`, detail: { code: "neun.potenz" } },
            { text: `$a_n = ${L} - 0{,}1 \\cdot n$`, msg: "Dann würde der Abstand gleichmäßig wachsen: 0,1; 0,2; 0,3 …" },
            { text: `$a_n = ${c === 0 ? "" : c + " + "}0{,}9 \\cdot n$`, msg: `Für n = 2 ergibt das ${fmt(r6(c + 1.8))} – nicht ${fmt(r6(c + 0.99))}.` },
          ])],
          `Vergleiche die ersten beiden Tabellenwerte ${fmt(nines(c, s0))} und ${fmt(nines(c, s0 + 1))}. Wird der Abstand dabei zehnmal kleiner?`,
          `Abstand: 0,1; 0,01; 0,001 = 0,1ⁿ, also aₙ = ${L} − 0,1ⁿ.`,
          [ws("Abstand zu " + L, `Ziehe die Glieder der Tabelle von ${L} ab. Rechne mit n = 1, 2, 3.`, `${L} − ${fmt(nines(c, 1))} = 0,1`, `${L} − ${fmt(nines(c, 2))} = 0,01`, `${L} − ${fmt(nines(c, 3))} = 0,001`),
            ws("Als Potenz schreiben", "0,1 = 0,1¹, 0,01 = 0,1², 0,001 = 0,1³ – der Abstand ist 0,1ⁿ.", "Abstand = 0,1ⁿ"),
            ws("Vorschrift", `Das Glied ist ${L} minus der Abstand.`, `aₙ = ${L} − 0,1ⁿ`, `Kontrolle n = 2: ${L} − 0,01 = ${fmt(nines(c, 2))}`)]), hintRetry: `Bei n = ${s0} fehlen ${fmt(r6(0.1 ** s0))} bis ${L}, bei n = ${s0 + 1} fehlen ${fmt(r6(0.1 ** (s0 + 1)))}. Welche Potenz von 0,1 ist das jeweils?` },
        (() => {
          const kind = randInt(rng, 0, 2);
          if (kind === 0) {
            const k = randInt(rng, 3, 6), d = r6(0.1 ** k);
            return { ...step(`Berechne den Abstand von a${sub(k)} zu ${L}.`, [m`${L} - a_{${k}} = 0{,}1^{${k}} = ${nGap(d, { width: 9, mistakes: [mk(r6(0.1 ** (k - 1)), "Zähle die Stellen: 0,1ⁿ hat die 1 an der n-ten Nachkommastelle.", undefined, "neun.abstand"), ...(k < 6 ? [mk(r6(0.1 ** (k + 1)), `Eine Null zu viel – die 1 steht an der ${k}. Nachkommastelle.`, undefined, "neun.abstand")] : [])] })}`],
              "0,1ⁿ: Die 1 steht an der n-ten Stelle hinter dem Komma.", `0,1${sup(k)} = ${fmt(d)} – der Abstand wird beliebig klein, darum ist ${L - 1},9̅ = ${L}.`,
              [ws("Potenz von 0,1", `0,1${sup(k)} hat die Ziffer 1 an der ${k}. Stelle hinter dem Komma, davor stehen ${k - 1} Nullen.`, `0,1${sup(k)} = ${fmt(d)}`),
                ws("Abstand", `Der Abstand von a${sub(k)} zu ${L} ist genau diese Potenz.`, `${L} − a${sub(k)} = ${fmt(d)}`)]), hintRetry: `0,1${sup(1)} = 0,1 und 0,1${sup(2)} = 0,01. Setze das Muster bis n = ${k} fort.` };
          }
          if (kind === 1) {
            const k = randInt(rng, 4, 9);
            const dTxt = "0," + "0".repeat(k - 1) + "1";
            return { ...step(`Für welches n ist der Abstand von aₙ zu ${L} genau ${dTxt}?`, [text("n = ", nGap(k, { mistakes: [mk(k - 1, "Zähle alle Stellen hinter dem Komma – auch die 1.", undefined, "neun.abstand"), mk(k + 1, "Zähle nur die Stellen hinter dem Komma.", undefined, "neun.abstand")] }))],
              "0,1ⁿ hat genau n Nachkommastellen.", `${dTxt} = 0,1${sup(k)}, also n = ${k}.`,
              [ws("Stellen zählen", `Der Abstand ist 0,1ⁿ. Diese Zahl hat genau n Nachkommastellen: n − 1 Nullen und dann die 1.`),
                ws("Abstand vergleichen", `${dTxt} hat hinter dem Komma ${k - 1} Nullen und dann die 1, also ${k} Stellen.`, `${dTxt} = 0,1${sup(k)}`, `n = ${k}`)]), hintRetry: `In ${dTxt} stehen hinter dem Komma ${k - 1} Nullen, danach die 1. Wie viele Stellen sind das zusammen?` };
          }
          const k = randInt(rng, 3, 6), v = nines(c, k);
          return { ...step(`Berechne a${sub(k)}.`, [m`a_{${k}} = ${L} - 0{,}1^{${k}} = ${nGap(v, { width: 9, mistakes: [mk(r6(L - 0.1 * k), "0,1ⁿ ist nicht 0,1 · n.", undefined, "neun.potenz")] })}`],
            `Berechne erst 0,1${sup(k)}, dann ziehe es von ${L} ab.`, `0,1${sup(k)} = ${fmt(r6(0.1 ** k))}, also a${sub(k)} = ${fmt(v)}.`,
            [ws("Potenz berechnen", `0,1${sup(k)} ist die Zahl mit ${k - 1} Nullen und dann der 1 hinter dem Komma.`, `0,1${sup(k)} = ${fmt(r6(0.1 ** k))}`),
              ws("Abziehen", `Setze in aₙ = ${L} − 0,1ⁿ für n = ${k} ein.`, `a${sub(k)} = ${L} − ${fmt(r6(0.1 ** k))} = ${fmt(v)}`)]), hintRetry: `0,1${sup(k)} = ${fmt(r6(0.1 ** k))}. Ziehe das von ${L} ab.` };
        })(),
      ],
    };
  }
  const lv = (a: string, b: string) => [a, b];
  const claims = [
    { c: "0,9̅ ist kleiner als 1, weil immer noch ein kleines Stück fehlt.", r: lv("Falsch: Der Abstand 0,1ⁿ wird kleiner als jede positive Zahl – also ist 0,9̅ = 1.", "Falsch: Es fehlt kein Stück – der Abstand 0,1ⁿ wird kleiner als jede positive Zahl, also ist 0,9̅ genau 1.") },
    { c: "Zwischen 0,9̅ und 1 liegt noch die Zahl 0,99…91.", r: lv("Falsch: 0,99…91 ist kleiner als 0,9̅ – dazwischen liegt nichts.", "Falsch: 0,99…91 bricht ab und ist kleiner als 0,9̅. Zwischen 0,9̅ und 1 liegt keine einzige Zahl, sie sind gleich.") },
    { c: "0,9̅ ist nur ungefähr 1.", r: lv("Falsch: 3 · 0,3̅ = 0,9̅ und 3 · 1/3 = 1 – also ist 0,9̅ genau 1.", "Falsch: 0,3̅ = 1/3, also 3 · 0,3̅ = 0,9̅ und zugleich 3 · 1/3 = 1 – deshalb ist 0,9̅ genau 1.") },
    { c: "1 − 0,9̅ = 0,0…01, also ist 0,9̅ kleiner als 1.", r: lv("Falsch: Eine letzte 1 gibt es nicht – der Abstand ist 0.", "Falsch: Eine letzte 1 nach unendlich vielen Nullen gibt es nicht – der Abstand ist kleiner als jede positive Zahl, also 0.") },
    { c: "0,9̅ ist gar keine Zahl, weil sie nie fertig wird.", r: lv("Falsch: 0,9̅ ist der Grenzwert von 0,9; 0,99; … – also genau 1.", "Falsch: 0,9̅ ist der Grenzwert der Folge 0,9; 0,99; 0,999; … – und dieser Grenzwert ist genau die Zahl 1.") },
  ];
  const cl0 = pick(rng, claims);
  const who = pick(rng, NAMES);
  const LP = lenPick(rng, cl0.r, [
    lv("Stimmt – nach jeder endlichen Zahl von Neunen fehlt noch 0,000…1, also bleibt 0,9̅ immer unter 1.", "Stimmt – der Abstand zu 1 ist 0,000…1."),
    lv("Falsch: 0,9̅ ist sogar größer als 1, weil unendlich viele Neunen mehr ergeben als eine einzige 1.", "Falsch: 0,9̅ ist sogar größer als 1."),
    lv("Stimmt – 0,9̅ ist die größte Zahl vor 1, deshalb liegt zwischen 0,9̅ und 1 keine andere Zahl mehr.", "Stimmt – 0,9̅ ist die größte Zahl vor 1."),
  ]);
  const cl = { c: cl0.c, r: LP.correct };
  const pre = randInt(rng, 1, 8);
  const z = randInt(rng, 0, 9);
  const digits = randInt(rng, 1, 2);
  const base = digits === 1 ? `${z},${pre}` : `${z},${randInt(rng, 0, 9)}${pre}`;
  const value = r6(Number(base.replace(",", ".")) + 0.1 ** digits);
  const baseTex = base.replace(",", "{,}");
  return {
    steps: [
      coin(rng, 0.35) ? step("Wende das Differenzverfahren auf 0,9̅ an.", [chainTex([
        { l: "x", r: "0{,}\\overline{9}", label: "(1)" },
        { l: m`${nGap(10, { mistakes: [mk(100, "Die Periode hat nur eine Ziffer – mal 10 reicht.", undefined, "per.faktor")] })}\,x`, r: m`${nGap(9)}{,}\overline{9}`, label: "(2)" },
        { l: m`${nGap(9, { mistakes: [mk(10, "10x − x = 9x.", undefined, "per.differenz")] })}\,x`, r: m`${nGap(9, { mistakes: [mk(9.9, "Die Perioden heben sich weg – rechts bleibt eine ganze Zahl.", undefined, "per.rechts")] })}`, cmd: ["", "\\text{(2)} - \\text{(1)}"], label: "(3)" },
        { l: "x", r: m`${nGap(1, { mistakes: [mk(0.9, "Teile 9 durch 9.", undefined, "neun.runden")] })}`, label: "(4)" },
      ], { align: "left" })], "Multipliziere so, dass hinter dem Komma dieselbe Periode steht. Ziehe dann Zeile (1) ab und teile.", "10x = 9,9̅; (2) − (1): 9x = 9, also x = 1. Das Verfahren zeigt: 0,9̅ = 1.", [wl("Mal 10", "Die Periode hat eine Ziffer, also mal 10. Hinter dem Komma steht wieder 9̅.", "10x = 9{,}\\overline{9}"), wl("Subtrahieren", "Zeile (2) minus Zeile (1): Die Perioden heben sich weg.", "9x = 9"), wl("Teilen", "Durch 9 teilen.", "x = 1")]) : { ...step("Stimmt das? Wähle die passende Antwort.", [text(`${who} sagt: „${cl.c}“`), choiceOf(rng, cl.r, [
        { text: LP.wrongs[0], msg: "Eine „letzte 1“ nach unendlich vielen Nullen gibt es nicht.", detail: { code: "neun.letzte-eins" } },
        { text: LP.wrongs[1], msg: "Kein Glied 0,9; 0,99; … ist größer als 1." },
        { text: LP.wrongs[2], msg: "Eine „größte Zahl vor 1“ gibt es nicht: Zwischen jeder Zahl kleiner 1 und der 1 liegt immer noch eine." },
      ])], `Prüfe die Aussage von ${who}: Wird der Abstand von 0,9̅ zu 1 kleiner als jede positive Zahl?`, cl.r,
      [ws("Folge hinschreiben", "0,9̅ bedeutet: die Neunen hören nie auf. Es ist der Grenzwert der Folge 0,9; 0,99; 0,999; …", "1 − 0,9 = 0,1", "1 − 0,99 = 0,01", "1 − 0,999 = 0,001"),
        ws("Abstand beurteilen", "Der Abstand zu 1 ist 0,1ⁿ. Er wird kleiner als jede noch so kleine positive Zahl. Eine letzte 1 nach unendlich vielen Nullen gibt es nicht."),
        ws("Antwort", cl.r)]), hintRetry: `Bei 0,999 ist der Abstand zu 1 schon ${fmt(0.001)}. Wie klein wird er bei unendlich vielen Neunen?` },
      { ...step("Schreibe die Zahl ohne Periode.", [m`${baseTex}\overline{9} = ${nGap(value, { mistakes: [mk(Number(base.replace(",", ".")), "Die Periode 9 erhöht die Stelle davor um 1.", undefined, "neun.runden")] })}`],
        `Welche Stelle von $${baseTex}$ erhöht die Neunerperiode um eins?`, `${base}9̅ = ${fmt(value)}, denn 0,${"0".repeat(digits)}9̅ = ${fmt(r6(0.1 ** digits))}.`,
        [ws("Neunerperiode zerlegen", `Teile die Zahl in den Teil vor der Periode und die Neunerperiode: ${base}9̅ = ${base} + 0,${"0".repeat(digits)}9̅.`),
          ws("Neunerperiode ersetzen", `Wie bei 0,9̅ = 1 gilt: 0,${"0".repeat(digits)}9̅ ist genau eine Einheit der letzten Stelle von ${base}.`, `0,${"0".repeat(digits)}9̅ = ${fmt(r6(0.1 ** digits))}`),
          ws("Addieren", "Addiere beide Teile. Die Neunerperiode erhöht die Stelle davor um 1.", `${base} + ${fmt(r6(0.1 ** digits))} = ${fmt(value)}`)]), hintRetry: `Teile ${base}9̅ in ${base} und 0,${"0".repeat(digits)}9̅. Was ist 0,${"0".repeat(digits)}9̅ in Einheiten der letzten Stelle?` },
    ],
  };
}

// grenzwert-exponentiell ---------------------------------------------------------------------

interface ExpCtx { ctx: string; intro: (S: number, k: number, b: string) => string; unit: string; S: number[]; k: number[]; b: number[]; up: boolean; ok: (S: number) => string; bad: ((S: number) => string)[] }

const EXP_CTX: ExpCtx[] = [
  { ctx: "tee", intro: (S, k, b) => `Tee kühlt in einem Raum ab. Seine Temperatur nach n Minuten ist ungefähr Tₙ = ${S} + ${k} · ${b}ⁿ (in °C).`, unit: "°C", S: [18, 20, 21, 22, 23], k: [55, 60, 65, 70, 75], b: [0.9, 0.95, 0.85, 0.8], up: false,
    ok: (S) => `Der Tee kühlt nicht unter ${S} °C ab – er nähert sich der Raumtemperatur.`, bad: [(S) => `Nach ${S} Minuten ist der Tee kalt.`, () => "Der Tee kühlt immer weiter ab, bis auf 0 °C.", (S) => `Nach einigen Minuten hat der Tee genau ${S} °C und kühlt dann weiter ab.`] },
  { ctx: "getraenk", intro: (S, k, b) => `Ein Getränk aus dem Kühlschrank erwärmt sich. Seine Temperatur nach n Minuten ist ungefähr Tₙ = ${S} − ${k} · ${b}ⁿ (in °C).`, unit: "°C", S: [20, 22, 24, 25], k: [12, 14, 16, 18], b: [0.9, 0.95, 0.85], up: true,
    ok: (S) => `Das Getränk wird nicht wärmer als ${S} °C – es nähert sich der Raumtemperatur.`, bad: [(S) => `Nach ${S} Minuten ist das Getränk warm.`, () => "Das Getränk wird immer wärmer, ohne Grenze.", (S) => `Das Getränk erreicht nach kurzer Zeit genau ${S} °C und wird dann wärmer.`] },
  { ctx: "akku", intro: (S, k, b) => `Ein Akku wird geladen. Sein Ladestand nach n Viertelstunden ist ungefähr Lₙ = ${S} − ${k} · ${b}ⁿ (in %).`, unit: "%", S: [100], k: [70, 80, 90], b: [0.7, 0.8, 0.75], up: true,
    ok: (S) => `Der Ladestand nähert sich ${S} % – voll geladen, aber nicht darüber.`, bad: [() => "Der Ladestand steigt immer weiter über 100 %.", () => "Der Akku ist nach genau einer Stunde voll.", () => "Der Ladestand nähert sich 0 %."] },
  { ctx: "fische", intro: (S, k, b) => `In einem Teich leben Fische. Ihre Anzahl nach n Jahren ist ungefähr Fₙ = ${S} − ${k} · ${b}ⁿ.`, unit: "Fische", S: [400, 500, 600, 800], k: [250, 300, 350, 400], b: [0.6, 0.7, 0.5, 0.8], up: true,
    ok: (S) => `Der Teich bietet Platz für etwa ${S} Fische – die Anzahl nähert sich dieser Grenze.`, bad: [() => "Die Anzahl der Fische wächst ohne Grenze.", (S) => `Nach ${S} Jahren gibt es keine Fische mehr.`, () => "Die Anzahl nimmt ab, bis alle Fische weg sind."] },
  { ctx: "vokabeln", intro: (S, k, b) => `Ella lernt eine Liste mit ${S} Vokabeln. Nach n Tagen kann sie ungefähr Vₙ = ${S} − ${k} · ${b}ⁿ Vokabeln.`, unit: "Vokabeln", S: [40, 50, 60, 80, 100], k: [40, 50, 60, 80, 100], b: [0.6, 0.7, 0.5, 0.8], up: true,
    ok: (S) => `Mit der Zeit kann Ella fast alle ${S} Vokabeln der Liste.`, bad: [() => "Ella lernt jeden Tag gleich viele neue Vokabeln dazu.", () => "Irgendwann kann Ella mehr Vokabeln, als auf der Liste stehen.", () => "Ella vergisst mit der Zeit alle Vokabeln."] },
  { ctx: "medikament", intro: (S, k, b) => `Ein Medikament wird täglich eingenommen. Die Menge im Körper nach n Tagen ist ungefähr Mₙ = ${S} − ${k} · ${b}ⁿ (in mg).`, unit: "mg", S: [40, 50, 60, 80], k: [20, 30, 40], b: [0.5, 0.4, 0.6], up: true,
    ok: (S) => `Die Menge im Körper pendelt sich bei ${S} mg ein.`, bad: [() => "Die Menge im Körper steigt jeden Tag weiter, ohne Grenze.", () => "Nach einigen Tagen ist kein Medikament mehr im Körper.", (S) => `Nach ${S} Tagen ist die Menge doppelt so groß.`] },
  { ctx: "pflanze", intro: (S, k, b) => `Eine Sonnenblume wächst. Ihre Höhe nach n Wochen ist ungefähr Hₙ = ${S} − ${k} · ${b}ⁿ (in cm).`, unit: "cm", S: [180, 200, 220, 250], k: [160, 170, 190, 200], b: [0.8, 0.75, 0.7], up: true,
    ok: (S) => `Die Sonnenblume wird fast ${S} cm hoch, aber nicht höher.`, bad: [() => "Die Sonnenblume wächst immer weiter, ohne Grenze.", (S) => `Nach ${S} Wochen ist die Sonnenblume ausgewachsen.`, () => "Die Sonnenblume wird mit der Zeit kleiner."] },
  { ctx: "kaffee", intro: (S, k, b) => `Frisch gebrühter Kaffee steht auf dem Tisch. Seine Temperatur nach n Minuten ist ungefähr Kₙ = ${S} + ${k} · ${b}ⁿ (in °C).`, unit: "°C", S: [19, 20, 22], k: [60, 65, 70], b: [0.9, 0.92, 0.88], up: false,
    ok: (S) => `Der Kaffee kühlt bis fast auf ${S} °C ab, aber nicht darunter.`, bad: [() => "Der Kaffee wird irgendwann eiskalt.", (S) => `Nach ${S} Minuten hat der Kaffee genau Raumtemperatur.`, () => "Der Kaffee kühlt jede Minute um gleich viel ab."] },
  { ctx: "fieber", intro: (S, k, b) => `Nach einem Fiebermittel sinkt die Körpertemperatur. Nach n Stunden beträgt sie ungefähr Tₙ = ${S} + ${k} · ${b}ⁿ (in °C).`, unit: "°C", S: [37], k: [2, 3], b: [0.5, 0.6, 0.7], up: false,
    ok: (S) => `Die Temperatur geht auf etwa ${S} °C zurück – die normale Körpertemperatur.`, bad: [() => "Die Temperatur sinkt immer weiter, auch unter 36 °C.", () => "Die Temperatur sinkt jede Stunde um genau 1 °C.", (S) => `Nach ${S} Stunden ist das Fieber wieder da.`] },
  { ctx: "geruecht", intro: (S, k, b) => `In einer Schule mit ${S} Kindern verbreitet sich eine Nachricht. Nach n Stunden kennen sie ungefähr Nₙ = ${S} − ${k} · ${b}ⁿ Kinder.`, unit: "Kinder", S: [600, 800, 900, 1200], k: [590, 780, 880, 1150], b: [0.5, 0.6, 0.7], up: true,
    ok: (S) => `Mit der Zeit kennen fast alle ${S} Kinder die Nachricht.`, bad: [() => "Die Nachricht erreicht jede Stunde gleich viele neue Kinder.", (S) => `Irgendwann kennen mehr als ${S} Kinder die Nachricht.`, () => "Die Nachricht wird mit der Zeit vergessen."] },
  { ctx: "zerfall", intro: (_S, k, b) => `Von einem radioaktiven Stoff ist nach n Tagen noch ungefähr Nₙ = ${k} · ${b}ⁿ (in g) vorhanden.`, unit: "g", S: [0], k: [80, 120, 200, 64], b: [0.5, 0.8, 0.9], up: false,
    ok: () => "Der Stoff zerfällt immer weiter – die Restmenge nähert sich 0 g.", bad: [() => "Nach einiger Zeit ist genau die Hälfte übrig und bleibt dann konstant.", () => "Die Restmenge nimmt jeden Tag um gleich viel ab.", () => "Der Stoff ist nach wenigen Tagen genau aufgebraucht."] },
];

function grenzwertExp(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [k, b] = pick(rng, [[64, 0.5], [32, 0.5], [128, 0.5], [100, 0.5], [80, 0.5], [40, 0.5], [20, 0.5], [12, 0.5], [100, 0.2], [50, 0.2], [500, 0.2], [250, 0.2], [25, 0.2], [1000, 0.1], [200, 0.1], [300, 0.1], [50, 0.1], [100, 0.4], [250, 0.4], [25, 0.4], [1, 0.5], [16, 0.5], [1, 0.1], [1, 0.2], [10, 0.3], [100, 0.3], [100, 0.6], [50, 0.6], [100, 0.8], [200, 0.9], [10, 0.9], [4, 0.5], [8, 0.5], [2, 0.1]] as [number, number][]);
    const S = coin(rng, 0.4) ? pick(rng, [1, 2, 3, 5, 10, 20, -1, -2]) : 0;
    const name = pick(rng, ["a", "b", "c"]);
    const pow = k === 1 ? `${decTex(b)}^n` : `${k} \\cdot ${decTex(b)}^n`;
    const tex = S === 0 ? pow : `${S} + ${pow}`;
    const ns = coin(rng) ? [1, 2, 3] : [2, 3, 4];
    const val = (n: number) => r6(S + k * b ** n);
    const rows: Inline[][][] = ns.map((n) => [[String(n)], [nGap(val(n), { mistakes: [mk(r6(S + k * b * n), "Potenz: Du musst mehrmals mit " + fmt(b) + " malnehmen, nicht mit n.", undefined, "exp.potenz-mal")] })]]);
    return {
      steps: [{ ...step("Berechne die Glieder und gib den Grenzwert an.", [m`${name}_n = ${tex}`, table([["n"], [`${name}ₙ`]], rows),
        text("Grenzwert: ", nGap(S, { mistakes: [mk(r6(S + k), "Das ist der Startwert – die Glieder werden immer kleiner.", undefined, "exp.startwert"), mk(b, "Die Basis ist nicht der Grenzwert. Was passiert, wenn man immer wieder mit " + fmt(b) + " malnimmt?", undefined, "exp.basis"), ...(S !== 0 ? [mk(0, `${fmt(b)}ⁿ geht gegen 0 – aber ${fmt(S)} bleibt stehen.`, undefined, "exp.null")] : [])] }))],
        `Mit jedem Schritt wird ${fmt(b)}ⁿ mit ${fmt(b)} multipliziert. Wohin führt das?`,
        `${ns.map((n) => `${name}${sub(n)} = ${fmt(val(n))}`).join("; ")}. Weil ${fmt(b)} < 1 ist, wird ${k === 1 ? "" : k + " · "}${fmt(b)}ⁿ beliebig klein: Grenzwert ${fmt(S)}.`,
        [ws("Glieder berechnen", `${fmt(b)}ⁿ bedeutet: n-mal mit ${fmt(b)} malnehmen (nicht n mal ${fmt(b)}). Setze n ein und rechne.`, ...ns.map((n) => `${name}${sub(n)} = ${S === 0 ? "" : fmt(S) + " + "}${k === 1 ? "" : k + " · "}${fmt(b)}${sup(n)} = ${fmt(val(n))}`)),
          ws("Entwicklung", `${fmt(b)} ist kleiner als 1. Bei jedem Schritt wird mit einer Zahl kleiner als 1 malgenommen, die Potenz ${fmt(b)}ⁿ wird also immer kleiner und kommt der 0 beliebig nahe.`),
          ws("Grenzwert", S === 0 ? "Der ganze Term kommt der 0 beliebig nahe." : `Die Potenz verschwindet, die feste Zahl ${fmt(S)} bleibt stehen.`, `lim ${name}ₙ = ${fmt(S)}`)]), ...(k !== 1 ? { hintRetry: `Rechne erst die Potenz, multipliziere dann mit ${k}${S === 0 ? "" : S > 0 ? ` und addiere ${S}` : ` und ziehe ${-S} ab`}. Für n = ${ns[0]}: ${fmt(b)}${sup(ns[0])} = ${fmt(r6(b ** ns[0]))}.` } : {}) }],
    };
  }
  if (level === 2) {
    const c = pick(rng, EXP_CTX);
    const S = pick(rng, c.S), b = pick(rng, c.b);
    const k = pick(rng, c.up ? c.k.filter((x) => x <= S).concat(c.k.every((x) => x > S) ? [S] : []) : c.k);
    const ok = c.ok(S);
    return {
      context: `grenz: ${c.ctx}`,
      intro: [text(c.intro(S, k, fmt(b)))],
      steps: [{ ...step("Gib den Grenzwert an und wähle die passende Deutung.", [
        text("Grenzwert: ", nGap(S, { mistakes: [mk(c.up ? S - k : S + k, "Das ist der Startwert für n = 0.", undefined, "exp.startwert"), ...(S !== 0 ? [mk(0, `${fmt(b)}ⁿ geht gegen 0 – aber ${S} bleibt stehen.`, undefined, "exp.null")] : []), ...(S !== 0 ? [mk(k, "Das ist der Faktor vor der Potenz.")] : [])] }), ` ${c.unit}`),
        choiceOf(rng, ok, c.bad.map((f) => ({ text: f(S), msg: "Setze große Werte für n ein: Was passiert mit dem Term?" })))],
        `${fmt(b)}ⁿ wird für große n beliebig klein. Was bleibt vom Term übrig?`,
        `${fmt(b)}ⁿ → 0, also ${S === 0 ? `${k} · ${fmt(b)}ⁿ → 0` : `${S} ${c.up ? "−" : "+"} ${k} · ${fmt(b)}ⁿ → ${S}`}. ${ok}`,
        [ws("Potenz untersuchen", `${fmt(b)} ist kleiner als 1. Mit jedem Schritt wird mit ${fmt(b)} malgenommen, deshalb wird ${fmt(b)}ⁿ für große n beliebig klein: ${fmt(b)}ⁿ → 0.`),
          ws("Grenzwert bestimmen", S === 0 ? `Auch das Vielfache ${k} · ${fmt(b)}ⁿ geht gegen 0.` : `Das Vielfache ${k} · ${fmt(b)}ⁿ geht gegen 0, die feste Zahl ${S} bleibt stehen.`, S === 0 ? "Grenzwert = 0" : `${S} ${c.up ? "−" : "+"} ${k} · ${fmt(b)}ⁿ → ${S} ${c.up ? "−" : "+"} 0 = ${S}`),
          ws("Deutung", ok)]), hintRetry: `${fmt(b)}${sup(1)} = ${fmt(b)}, ${fmt(b)}${sup(2)} = ${fmt(r6(b * b))}. Wird ${fmt(b)}ⁿ für große n kleiner?` }],
    };
  }
  const A = pick(rng, [8, 5, 12, 20, 3, 6]), b = pick(rng, [0.4, 0.5, 0.6, 0.7, 0.8]), c = pick(rng, [0, 0, 1, 2, -1, 3]);
  const e = pick(rng, [0.01, 0.1, 0.001]);
  let n = 0; while (A * b ** n >= e - 1e-12) n++;
  const fn = `${c === 0 ? "" : `${c} + `}${A} \\cdot ${decTex(b)}^x`.replace("-1 +", "-1 +");
  const big = c + A + 1 > 12;
  const graph: Content = { t: "coord", xMin: -1, xMax: 8, yMin: big ? -2 : Math.min(-1, c - 1), yMax: big ? 24 : 12, yStep: big ? 2 : 1, xLabel: "x", yLabel: "y", graphs: [{ fn: `${c}+${A}*${b}^x`, label: "f" }] };
  const x = Math.log(e / A) / Math.log(b);
  return {
    steps: [
      { ...step("Gib die Gleichung der waagerechten Asymptote an.", [m`f(x) = ${fn}`, graph, m`y = ${nGap(c, { mistakes: [mk(c + A, "Das ist f(0), der Schnittpunkt mit der y-Achse.", undefined, "exp.startwert"), ...(c !== 0 ? [mk(0, `${fmt(b)}ˣ geht gegen 0, aber der Summand ${fmt(c)} bleibt.`, undefined, "exp.null")] : [])] })}`],
        "Was passiert mit " + fmt(b) + "ˣ, wenn x immer größer wird?", `${fmt(b)}ˣ → 0, also f(x) → ${fmt(c)}: Asymptote y = ${fmt(c)}.`,
        [ws("Potenz untersuchen", `${fmt(b)} ist kleiner als 1. Für immer größeres x wird ${fmt(b)}ˣ beliebig klein, auch ${A} · ${fmt(b)}ˣ geht gegen 0.`, `${A} · ${fmt(b)}ˣ → 0`),
          ws("Asymptote", c === 0 ? "Der Graph nähert sich der x-Achse." : `Es bleibt die feste Zahl ${fmt(c)}. Der Graph nähert sich der waagerechten Geraden durch diesen Wert; im Bild siehst du das.`, `f(x) → ${fmt(c)}`, `y = ${fmt(c)}`)]), hintRetry: `Für x = 1 ist ${fmt(b)}${sup(1)} = ${fmt(b)}, für x = 3 ist ${fmt(b)}${sup(3)} = ${fmt(r6(b ** 3))}. Wohin geht ${fmt(b)}ˣ?` },
      { ...step(`Ab welcher natürlichen Zahl x ist der Abstand von f(x) zur Asymptote kleiner als ${fmt(e)}?`, [text("ab x = ", nGap(n, { mistakes: [...trMs(x, n, "x"), mk(n - 1, `Für x = ${n - 1} ist der Abstand ${eqA(A * b ** (n - 1), 5)} – noch nicht kleiner als ${fmt(e)}.`, undefined, "abstand.grenze")] }))],
        `Setze x = 1, 2, 3 ein und vergleiche den Abstand mit ${fmt(e)}. Wann wird er kleiner?`,
        `${A} · ${fmt(b)}ˣ < ${fmt(e)} ⇔ x > log(${fmt(e)} : ${A}) : log(${fmt(b)}) ≈ ${fmt(r6(Math.round(x * 100) / 100))}, also ab x = ${n}.`,
        [ws("Abstand", `Der Abstand von f(x) zur Asymptote y = ${fmt(c)} ist der Teil mit der Potenz.`, `|f(x) − ${fmtP(c)}| = ${A} · ${fmt(b)}ˣ`),
          ws("Ausprobieren", `Setze x = ${Math.max(1, n - 2)}, ${Math.max(2, n - 1)}, ${n}, … ein und prüfe, wann der Abstand unter ${fmt(e)} fällt (oder löse mit dem Logarithmus).`, `x = ${n - 1}: ${A} · ${fmt(b)}${sup(n - 1)} ${eqA(A * b ** (n - 1), 5)}`, `x = ${n}: ${A} · ${fmt(b)}${sup(n)} ${eqA(A * b ** n, 6)}`),
          ws("Ergebnis", `Bei x = ${n - 1} ist der Abstand noch nicht kleiner als ${fmt(e)}, bei x = ${n} schon. Das ist die erste natürliche Zahl, die passt.`, `ab x = ${n}`)]), ...(n > 1 ? { hintRetry: `Für x = 1 ist der Abstand ${fmt(r6(A * b))}. Vergleiche ihn mit ${fmt(e)}.` } : {}) },
    ],
  };
}

// asymptote-verhalten ------------------------------------------------------------------------

function asymptote(level: Level, rng: Rng): Draft {
  const k: 1 | 2 | 3 = level === 1 ? 1 : level === 2 ? pick(rng, [1, 2, 2]) as 1 | 2 : pick(rng, [3, 3, 1, 2]) as 1 | 2 | 3;
  const a = pick(rng, [1, 2, 3, 4, 5, 6, -1, -2, -3, -4, -5, -6]);
  const c = level === 1 ? pick(rng, [0, 0, 1, 2, 3, -1, -2, -3]) : level === 2 ? pick(rng, [0, 0, 1, -1, 2, -2, 3]) : pick(rng, [2, 1, -1, 3, -2]);
  const d = level === 3 ? pick(rng, [0, 0, 1, -1, 2]) : 0;
  const base = d === 0 ? "x" : `(x ${d > 0 ? "-" : "+"} ${Math.abs(d)})`;
  const baseT = d === 0 ? "x" : `(x ${d > 0 ? "−" : "+"} ${Math.abs(d)})`;
  const pw = k === 1 ? base : `${base}^${k}`;
  const pwT = k === 1 ? baseT : `${baseT}${sup(k)}`;
  const frac = `\\frac{${Math.abs(a)}}{${pw}}`;
  const tex = `${c === 0 ? "" : `${c} `}${a < 0 ? "-" : c === 0 ? "" : "+"} ${frac}`.trim();
  const fnStr = `${c}+${a}/(x-(${d}))^${k}`;
  const shiftY = c > 1 ? 2 : c < -1 ? -2 : 0;
  const graph: Content = { t: "coord", xMin: -5, xMax: 5, yMin: -5 + shiftY, yMax: 5 + shiftY, xLabel: "x", yLabel: "y", graphs: [{ fn: fnStr, domain: [-5, d - 0.05], label: "" }, { fn: fnStr, domain: [d + 0.05, 5], label: "f" }] };
  const nums = [...new Set([0, c, a, c + a])].slice(0, 3);
  const OPTS = ["wächst f(x) über alle Grenzen", "fällt f(x) unter alle Grenzen", ...nums.map((v) => `nähert sich f(x) der Zahl ${fmt(v)}`)];
  const idxNum = (v: number) => OPTS.indexOf(`nähert sich f(x) der Zahl ${fmt(v)}`);
  type W = "+inf" | "-inf" | "0+" | "0-";
  const behave = (where: W): number => {
    if (where === "+inf" || where === "-inf") return idxNum(c);
    const sgn = a * (where === "0-" && k % 2 === 1 ? -1 : 1);
    return sgn > 0 ? 0 : 1;
  };
  const dT = fmt(d);
  const WHERE: Record<W, string> = { "+inf": "Wenn x immer größer wird, ", "-inf": "Wenn x immer kleiner wird (x → −∞), ", "0+": `Wenn x sich von rechts der Zahl ${dT} nähert, `, "0-": `Wenn x sich von links der Zahl ${dT} nähert, ` };
  const list: W[] = level === 1 ? ["+inf", "-inf"] : level === 2 ? ["0+", "0-"] : ["+inf", "-inf", "0+", "0-"];
  const content: Content[] = [m`f(x) = ${tex}`, graph];
  const lines: string[] = [];
  for (const w of list) {
    const ans = behave(w);
    const ms = OPTS.map((_, i) => i).filter((i) => i !== ans).map((i) => ({
      option: i,
      message: w.startsWith("0") ? (i >= 2 ? `Nahe bei x = ${dT} wird ${pwT} winzig – der Bruch wird also riesig.` : `Achte auf das Vorzeichen: ${a < 0 ? "minus " : ""}${Math.abs(a)} geteilt durch ${w === "0-" && k % 2 === 1 ? "eine kleine negative Zahl" : "eine kleine positive Zahl"}.`)
        : i < 2 ? "Für große |x| wird der Bruch winzig – f(x) läuft nicht davon." : `Der Bruch wird fast 0 – übrig bleibt ${fmt(c)}.`,
      code: w.startsWith("0") ? "asym.pol" : "asym.unendlich",
    }));
    content.push(text(WHERE[w], sel(OPTS, ans, ms), "."));
    lines.push(`${WHERE[w]}${OPTS[ans]}`);
  }
  if (level >= 2) content.push(m`\text{senkrechte Asymptote: } x = ${nGap(d, { mistakes: [mk(c, "Die senkrechte Asymptote liegt da, wo der Nenner 0 wird.", undefined, "asym.senkrecht"), mk(-d, `${pwT} wird 0 für x = ${dT} – achte auf das Vorzeichen.`, undefined, "asym.senkrecht")].filter((q) => q.value !== d) })}`);
  content.push(m`\text{waagerechte Asymptote: } y = ${nGap(c, { mistakes: [mk(a, "Der Zähler ist nicht die Asymptote – der Bruch wird für große x fast 0.", undefined, "asym.zaehler"), ...(c !== 0 ? [mk(0, `Der Bruch geht gegen 0, aber ${fmt(c)} bleibt stehen.`, undefined, "asym.null")] : [])] })}`);
  const steps: Step[] = [{ ...step(level === 1 ? "Beschreibe das Verhalten von f und gib die waagerechte Asymptote an." : "Beschreibe das Verhalten von f und gib die Asymptoten an.", content,
    level === 1 ? `Setze x = 100 und x = −100 ein. Wie groß ist der Bruch ${a}/x jeweils?` : k % 2 === 1 ? `Prüfe links und rechts von ${dT}: Ist ${pwT} positiv oder negativ? Was macht das mit dem Bruch?` : `Prüfe links und rechts von ${dT}: ${pwT} ist immer positiv. Was macht dann ${a} mit dem Vorzeichen?`,
    `${lines.join(". ")}.${level >= 2 ? ` Senkrechte Asymptote x = ${dT}.` : ""} Waagerechte Asymptote y = ${fmt(c)}.`,
    [wl("Große |x|", `${fmt(a)}/${pwT} → 0, also f(x) → ${fmt(c)}.`), ...(level >= 2 ? [wl(`Nahe ${dT}`, `Der Nenner wird winzig, der Bruch riesig – das Vorzeichen kommt von ${fmt(a)} und ${k % 2 === 1 ? `davon, ob x größer oder kleiner als ${dT} ist` : `${pwT} > 0`}.`)] : [])]), hintRetry: level === 1 ? `Für x = 100 ist der Bruch ungefähr ${fmt(r6(a / (100 - d) ** k))}. Was bleibt für den ganzen Term übrig?` : `Setze x = ${fmt(r6(d + 0.1))} und x = ${fmt(r6(d - 0.1))} ein. Welches Vorzeichen hat der Bruch jeweils?` }];
  if (level === 3) {
    const q = randInt(rng, 1, 5), e = pick(rng, [1, 2, -1, 3]);
    const cT = (v: number) => (v < 0 ? `-${Math.abs(v)}` : String(v));
    const pl = (v: number) => (v < 0 ? `- ${Math.abs(v)}` : `+ ${v}`);
    const right = [
      `$f(x) = ${cT(c)} + \\frac{${q}}{x}$`, `$f(x) = ${cT(c)} - \\frac{${q}}{x^2}$`, `$f(x) = \\frac{${q}}{x ${pl(-e)}} ${pl(c)}$`, `$f(x) = \\frac{${c === 1 ? "" : c === -1 ? "-" : c}x ${pl(q)}}{x}$`,
    ];
    const wrong = [
      `$f(x) = ${cT(c)} \\cdot \\frac{${q}}{x}$`, `$f(x) = \\frac{${q}}{x} ${pl(-c)}$`, `$f(x) = \\frac{${q}}{x ${pl(-c)}}$`, `$f(x) = ${cT(c + q)} + \\frac{1}{x}$`,
    ];
    const mc = multiChoice(rng, right, wrong, 5, { min: 2, max: 3 })!;
    steps.push(step(`Welche Funktionen haben die waagerechte Asymptote y = ${fmt(c)}?`, [{ ...mc, mistakes: mc.options.map((o, i) => (wrong.includes(o) ? { option: i, message: "Setze ein sehr großes x ein: Welcher Zahl nähert sich der Funktionswert?", code: "asym.unendlich" } : { option: i, message: o === right[3] ? `(${fmt(c)}x ${q < 0 ? "−" : "+"} ${Math.abs(q)})/x = ${fmt(c)} + ${q}/x – der Rest ${q}/x wird fast 0, also nähert sich f(x) der Zahl ${fmt(c)}.` : "Diese Funktion hat die Asymptote auch – der Bruch wird für große x fast 0." })) }],
      "Für große x wird jeder Bruch mit x im Nenner (und fester Zahl im Zähler) fast 0. Was bleibt übrig?",
      `Richtig sind: ${mc.answer.map((i) => mc.options[i]).join("; ")}.`,
      [ws("Idee", "Die waagerechte Asymptote liest du ab, indem du x sehr groß wählst. Brüche mit x im Nenner und fester Zahl im Zähler werden dann fast 0."),
        ...mc.options.map((o, i) => ws(`Funktion ${i + 1}: ${mc.answer.includes(i) ? "ja" : "nein"}`, `${o} ${mc.answer.includes(i) ? `Der Bruch wird für große x fast 0, übrig bleibt ${fmt(c)}.` : "Hier nähert sich der Funktionswert einer anderen Zahl oder läuft davon."}`))]));
  }
  return { steps };
}

// grenzwert-vergleich --------------------------------------------------------------------------

interface Proc { txt: string; lim: string; key: string; dir: "oben" | "unten" | "abw" | "beide"; irr: boolean }

function procs(rng: Rng): Proc[] {
  const [a1, a2] = sample(rng, NON_SQUARES.filter((x) => x <= 30), 2);
  const S = pick(rng, [40, 50, 60, 80]), K = pick(rng, [20, 30]), b = pick(rng, [0.5, 0.6, 0.8]);
  const m0 = pick(rng, [60, 80, 100, 120]);
  const c = randInt(rng, 2, 6);
  const d = randInt(rng, 1, 4);
  const r3 = (v: number) => fmt(r6(Math.round(v * 1000) / 1000));
  const hx = heronRows(a1, Math.ceil(Math.sqrt(a1)) + 1, 3).map((q) => r3(q.x));
  const iv = intervalRows(a2, 3).map((q, i) => `[${q.lo.toFixed(i).replace(".", ",")}; ${q.hi.toFixed(i).replace(".", ",")}]`);
  const series = (f: (n: number) => number) => [0, 1, 2, 3].map((n) => r3(f(n))).join("; ") + "; …";
  return [
    { txt: `Heron-Verfahren, Seite x: ${hx.join("; ")}; …`, lim: `$\\sqrt{${a1}}$`, key: "w1", dir: "oben", irr: true },
    { txt: `Intervallschachtelung: ${iv.join(", ")}, …`, lim: `$\\sqrt{${a2}}$`, key: "w2", dir: "beide", irr: true },
    { txt: "Flächeninhalte regelmäßiger 6-, 12-, 24-, 48-Ecke im Kreis mit r = 1: 2,598; 3; 3,106; 3,133; …", lim: "$\\pi$", key: "pi", dir: "unten", irr: true },
    { txt: `0,${d}; 0,${String(d).repeat(2)}; 0,${String(d).repeat(3)}; …`, lim: `$${frTex(d, 9)}$`, key: "q", dir: "unten", irr: false },
    { txt: "0,9; 0,99; 0,999; …", lim: "$1$", key: "one", dir: "unten", irr: false },
    { txt: `Restmenge eines radioaktiven Stoffs in g: ${series((n) => m0 * b ** n)}`, lim: "$0$", key: "zero", dir: "oben", irr: false },
    { txt: `Höhe einer Pflanze in cm (begrenztes Wachstum): ${series((n) => S - K * b ** n)}`, lim: `$${S}$`, key: "S", dir: "unten", irr: false },
    { txt: `Folge: ${series((n) => c + (-1) ** n / (n + 1))}`, lim: `$${c}$`, key: "c", dir: "abw", irr: false },
  ];
}

const PROC_TITLE: Record<string, string> = { w1: "Heron-Verfahren", w2: "Intervallschachtelung", pi: "Vielecke im Kreis", q: "Dezimalzahlen mit Ziffer d", one: "0,9; 0,99; 0,999; …", zero: "Radioaktiver Zerfall", S: "Pflanzenwachstum", c: "Folge mit Vorzeichenwechsel" };
const PROC_WHY: Record<string, string> = {
  w1: "Quadriere die letzten Werte: Das Ergebnis kommt dem Flächeninhalt a immer näher, die Seite x nähert sich also der Wurzel aus a.",
  w2: "Die untere Grenze steigt, die obere sinkt, die gesuchte Wurzel liegt immer dazwischen. Das Intervall wird beliebig eng.",
  pi: "Je mehr Ecken, desto mehr gleicht das Vieleck dem Kreis. Der Flächeninhalt nähert sich dem Kreisinhalt π · r² = π.",
  q: "Hinter dem Komma kommt immer dieselbe Ziffer dazu. Die Werte nähern sich der periodischen Zahl, das ist der Bruch.",
  one: "Mit jedem Glied kommt eine 9 dazu, der Abstand zu 1 wird jedes Mal 10-mal kleiner.",
  zero: "Die Restmenge wird bei jedem Schritt mit einer Zahl kleiner als 1 malgenommen und nähert sich der 0.",
  S: "Die Höhe wächst, aber immer langsamer: Der abgezogene Teil mit der Potenz wird beliebig klein. Sie nähert sich der Obergrenze.",
  c: "Die Glieder liegen abwechselnd über und unter dem Grenzwert, die Sprünge werden immer kleiner.",
};
const PROC_DIR: Record<Proc["dir"], string> = { oben: "Alle Werte liegen über dem Grenzwert.", unten: "Alle Werte liegen unter dem Grenzwert.", abw: "Die Werte liegen abwechselnd über und unter dem Grenzwert.", beide: "Die untere Grenze liegt unter, die obere über dem Grenzwert: von beiden Seiten eingeschachtelt." };

function grenzVergleich(level: Level, rng: Rng): Draft {
  const all = procs(rng);
  if (level <= 2) {
    const n = level === 1 ? 3 : 5;
    const chosen = retry(() => { const s = sample(rng, all, n); return new Set(s.map((p) => p.lim)).size === n && (level === 1 || s.some((p) => p.irr)) ? s : null; });
    const chosenNums = chosen[0].txt.match(/\d+(?:,\d+)?/g) ?? [];
    const lastNum = chosenNums[chosenNums.length - 1] ?? "";
    const prevNum = chosenNums[chosenNums.length - 2] ?? lastNum;
    const near = chosen.flatMap((p) => { const mm = p.lim.match(/sqrt\{(\d+)\}/); return mm ? [Number(mm[1]) + 1, Number(mm[1]) - 1].filter((v) => !isSquare(v)).map((v) => `$\\sqrt{${v}}$`) : []; });
    const extra = retry(() => { const e = pick(rng, [...near, "$3{,}14$", "$0{,}9$", "$\\frac{1}{3}$", "$10$"]); return chosen.some((p) => p.lim === e) ? null : e; });
    const right = shuffle(rng, [...chosen.map((p) => p.lim), extra]);
    const answer = chosen.map((p) => right.indexOf(p.lim));
    const mistakes = chosen.flatMap((p, i) => {
      const out: { left: number; right: number; message: string; code?: string }[] = [];
      if (p.key === "pi" && right.includes("$3{,}14$")) out.push({ left: i, right: right.indexOf("$3{,}14$"), message: "3,14 ist nur ein Näherungswert – der Grenzwert ist π selbst.", code: "grenz.naeherung" });
      if (p.key === "one") { const j = right.findIndex((r) => r === "$\\frac{1}{3}$" || r === "$0$"); if (j >= 0 && right[j] !== p.lim) out.push({ left: i, right: j, message: "0,9; 0,99; … kommt der 1 beliebig nahe.", code: "grenz.neun" }); }
      return out;
    });
    const steps = [{ ...step("Ordne jedem Verfahren seinen Grenzwert zu.", [{ t: "match", left: chosen.map((p) => p.txt), right, answer, ...(mistakes.length ? { mistakes } : {}) } as Content],
      chosen[0].dir === "abw" ? `Vergleiche beim ersten Verfahren ${prevNum} und ${lastNum}. Springen die Werte um eine feste Zahl hin und her?` : `Vergleiche beim ersten Verfahren ${lastNum} mit dem Wert davor. Welcher Zahl nähern sich die Werte?`, chosen.map((p) => `${p.txt} → ${p.lim}`).join(" · "),
      [...chosen.map((p) => ws(PROC_TITLE[p.key], PROC_WHY[p.key], `Grenzwert: ${p.lim}`)), ws("Übriges Kärtchen", `${extra} passt zu keinem der Verfahren und bleibt übrig.`)]), hintRetry: `Beim ersten Verfahren sind die letzten beiden Werte ${prevNum} und ${lastNum}, die Differenz ist ${fmt(Math.abs(Number(lastNum.replace(",", ".")) - Number(prevNum.replace(",", "."))))}. Wird sie beim nächsten Wert kleiner?` }];
    if (level === 2) {
      const TRUE = ["Der Abstand zum Grenzwert wird beliebig klein.", "Der Abstand zum Grenzwert wird insgesamt immer kleiner.", "Der Grenzwert wird nach keinem endlichen Schritt genau erreicht."];
      const FALSE = ["Alle nähern sich ihrem Grenzwert von unten.", "Alle Grenzwerte sind irrationale Zahlen.", "Alle erreichen den Grenzwert nach wenigen Schritten.", "Die Werte werden bei allen immer größer."];
      const mc = multiChoice(rng, TRUE, FALSE, 5, { min: 1, max: 3 })!;
      const WHY: Record<string, string> = { [FALSE[0]]: "Der Zerfall und das Heron-Verfahren nähern sich von oben.", [FALSE[1]]: "0, 1 und Brüche wie 1/3 sind rational.", [FALSE[2]]: "0,99…9 ist nach jedem Schritt noch kleiner als 1.", [FALSE[3]]: "Beim Zerfall werden die Werte kleiner." };
      steps.push({ ...step("Welche Sätze gelten für alle diese Verfahren?", [{ ...mc, mistakes: mc.options.map((o, i) => ({ option: i, message: WHY[o] ?? "Dieser Satz gilt für alle Verfahren – prüfe ihn an zwei Beispielen.", ...(o === FALSE[2] ? { code: "grenz.erreicht" } : {}) })) }],
        "Prüfe jeden Satz an 2 Verfahren aus der ersten Aufgabe. Reicht ein Gegenbeispiel, um ihn zu verwerfen?",
        `Richtig: ${mc.answer.map((i) => mc.options[i]).join(" ")}`,
        [ws("So prüfst du", "Teste jeden Satz an zwei verschiedenen Verfahren. Ein einziges Gegenbeispiel genügt, damit ein Satz nicht für alle gilt."), ...mc.options.map((o, i) => ws(`Satz ${i + 1}: ${mc.answer.includes(i) ? "gilt" : "gilt nicht"}`, `${o} ${WHY[o] ?? "Das stimmt bei allen Verfahren: Die Werte kommen dem Grenzwert beliebig nahe, ohne ihn zu erreichen."}`))]), hintRetry: `Prüfe am Zerfall die Restmenge in g, sie lautet ${all.find((p) => p.key === "zero")!.txt.slice(all.find((p) => p.key === "zero")!.txt.indexOf(":") + 2)} Werden diese Werte immer größer?` });
    }
    return { steps };
  }
  const chosen = retry(() => { const s = sample(rng, all, 4); return s.some((p) => p.irr) && s.some((p) => !p.irr) && new Set(s.map((p) => p.dir)).size >= 3 ? s : null; });
  const chosenNums = chosen[0].txt.match(/\d+(?:,\d+)?/g) ?? [];
  const lastNum = chosenNums[chosenNums.length - 1] ?? "";
  const DIRS = ["von oben", "von unten", "abwechselnd", "von beiden Seiten eingeschachtelt"];
  const dIdx = (d: Proc["dir"]) => (d === "oben" ? 0 : d === "unten" ? 1 : d === "abw" ? 2 : 3);
  const RI = ["rational", "irrational"];
  const rows: Inline[][][] = chosen.map((p) => [[p.txt], [sel(DIRS, dIdx(p.dir), DIRS.map((_, i) => i).filter((i) => i !== dIdx(p.dir)).map((i) => ({ option: i, message: "Berechne die ersten zwei, drei Werte und vergleiche sie mit dem Grenzwert.", code: "grenz.richtung" })))],
    [sel(RI, p.irr ? 1 : 0, [{ option: p.irr ? 0 : 1, message: p.irr ? "Wurzeln aus Nicht-Quadratzahlen und π sind irrational." : "Dieser Grenzwert lässt sich als Bruch schreiben.", code: "grenz.irrational" }])]]);
  return {
    steps: [step("Wie nähern sich die Verfahren ihrem Grenzwert, und ist der Grenzwert rational oder irrational?", [table([["Verfahren"], ["Annäherung"], ["Grenzwert ist"]], rows)],
      `Vergleiche beim ersten Verfahren ${lastNum} mit dem Wert davor. Nähern sich die Werte von oben, von unten oder von beiden Seiten?`,
      chosen.map((p) => `${p.txt}: ${DIRS[dIdx(p.dir)]}, Grenzwert ${p.lim} ${p.irr ? "irrational" : "rational"}`).join(" · "),
      chosen.map((p) => ws(PROC_TITLE[p.key], `${PROC_DIR[p.dir]} Der Grenzwert ${p.lim} ist ${p.irr ? "irrational (eine Wurzel aus einer Nicht-Quadratzahl oder π)" : "rational (ganze Zahl oder Bruch)"}.`, `Annäherung: ${DIRS[dIdx(p.dir)]}`, `Grenzwert: ${p.lim}, ${p.irr ? "irrational" : "rational"}`)))],
  };
}

// folge-fehler ---------------------------------------------------------------------------------

function folgeFehler(level: Level, rng: Rng): Draft {
  const who = pick(rng, NAMES);
  const STIMMT = "Stimmt.";
  let claim: string, correct: string, wrong: Opt[], why: string, hint: string;
  const truth = quota(rng, 1, 0.42)[0];
  if (level === 1) {
    const k = randInt(rng, 2, 12), mm = randInt(rng, 0, 5);
    const den = mm === 0 ? "n" : `n + ${mm}`;
    const f = `${k}/${mm === 0 ? "n" : `(${den})`}`;
    const kind = truth ? 1 : pick(rng, [0, 2]);
    if (kind === 0) {
      claim = `Die Folge aₙ = ${f} hat keinen Grenzwert, weil der Nenner immer größer wird.`;
      correct = "Falsch: Wird der Nenner immer größer, wird der Bruch beliebig klein – der Grenzwert ist 0.";
      wrong = [{ text: STIMMT, msg: `Setze n = 1000 ein: ${k}/${1000 + mm} ist fast 0.`, detail: { code: "grenz.nenner-divergent" } }, { text: `Falsch: Der Grenzwert ist ${k}, weil der Zähler gleich bleibt und sich am Bruch deshalb nichts ändert.`, msg: "Der Zähler bleibt gleich, aber der Nenner wächst – der Bruch wird immer kleiner." }, { text: "Falsch: Der Grenzwert ist 1.", msg: `Für n = 100 ist aₙ ${eqA(k / (100 + mm), 4)} – weit weg von 1.` }];
      why = `${k}/${fmt(1000 + mm)} ${eqA(k / (1000 + mm), 5)}: Der Bruch kommt 0 beliebig nahe.`;
    } else if (kind === 1) {
      claim = `Die Folge aₙ = ${f} hat den Grenzwert 0, weil der Nenner immer größer wird und der Zähler gleich bleibt.`;
      correct = STIMMT;
      wrong = [{ text: "Falsch: Sie hat keinen Grenzwert, weil n immer größer wird.", msg: "n wächst – aber n steht im Nenner." }, { text: `Falsch: Der Grenzwert ist ${k}.`, msg: `${k} ist nur der Zähler.` }, { text: "Falsch: Der Grenzwert ist 0, aber nur, weil der Zähler positiv ist.", msg: "Auch mit negativem Zähler wäre der Grenzwert 0." }];
      why = `Konstanter Zähler, wachsender Nenner: aₙ → 0.`;
    } else {
      const c = randInt(rng, 1, 6);
      claim = `Die Folge aₙ = ${c} + ${f} hat den Grenzwert 0, weil der Bruch immer kleiner wird.`;
      correct = `Falsch: Der Bruch geht gegen 0, aber ${c} bleibt stehen – der Grenzwert ist ${c}.`;
      wrong = [{ text: STIMMT, msg: `Der Bruch wird fast 0 – aber was ist mit dem Summanden ${c}?`, detail: { code: "grenz.summand" } }, { text: "Falsch: Die Folge hat keinen Grenzwert, weil die Glieder immer weiter kleiner werden, ohne aufzuhören.", msg: "Die Glieder kommen einer festen Zahl beliebig nahe." }, { text: `Falsch: Der Grenzwert ist ${c + k}.`, msg: `Die Glieder kommen ${c} immer näher, nicht ${c + k}.` }];
      why = `${f} → 0, also aₙ → ${c}.`;
    }
    hint = "Setze große Zahlen für n ein, z. B. n = 1000.";
  } else if (level === 2) {
    const kind = truth ? pick(rng, [2, 3]) : pick(rng, [0, 1]);
    if (kind === 2) {
      const p = randInt(rng, 1, 5), q = randInt(rng, 1, 9);
      const f = `${p === 1 ? "" : p}n/(n² + ${q})`;
      claim = `Die Folge aₙ = ${f} hat den Grenzwert 0, weil der Nenner schneller wächst als der Zähler.`;
      correct = STIMMT;
      wrong = [{ text: "Falsch: Sie hat keinen Grenzwert, weil der Zähler immer größer wird.", msg: `Setze n = 100 ein: ${p * 100}/${fmt(10000 + q)} ist fast 0.`, detail: { code: "grenz.zaehler-divergent" } }, { text: `Falsch: Der Grenzwert ist ${p}.`, msg: "Im Nenner steht n², nicht n." }, { text: "Falsch: Der Grenzwert ist 1, weil Zähler und Nenner beide wachsen.", msg: "Beide wachsen – aber verschieden schnell." }];
      why = `a₁₀₀ = ${p * 100}/${fmt(10000 + q)} ${eqA((p * 100) / (10000 + q), 4)}: Der Nenner wächst mit n², der Zähler nur mit n – Grenzwert 0.`;
    } else if (kind === 3) {
      const p = randInt(rng, 2, 6), q = randInt(rng, 1, 5);
      claim = `Die Folge aₙ = ${p}n/(n + ${q}) hat den Grenzwert ${p}, weil für große n nur ${p}n/n = ${p} zählt.`;
      correct = STIMMT;
      wrong = [{ text: "Falsch: Unendlich durch unendlich geht nicht – kein Grenzwert.", msg: `Setze n = 1000 ein: ${fmt(p * 1000)}/${fmt(1000 + q)} ${eqA((p * 1000) / (1000 + q), 3)}.`, detail: { code: "grenz.unendlich-durch-unendlich" } }, { text: "Falsch: Der Grenzwert ist 1.", msg: `Zähler ≈ ${p}n, Nenner ≈ n.` }, { text: `Falsch: Der Grenzwert ist ${p}/${q}.`, msg: "Für große n zählen die Glieder mit n, nicht die Zahlen ohne n." }];
      why = `${p}n/(n + ${q}) = ${p} − ${p * q}/(n + ${q}) → ${p}.`;
    } else if (kind === 0) {
      const p = randInt(rng, 1, 5), q = randInt(rng, 1, 9);
      const f = `${p === 1 ? "" : p}n/(n² + ${q})`;
      claim = `Die Folge aₙ = ${f} hat keinen Grenzwert, weil der Zähler immer größer wird.`;
      correct = "Falsch: Der Nenner wächst schneller als der Zähler – Grenzwert 0.";
      wrong = [{ text: STIMMT, msg: `Setze n = 100 ein: ${p * 100}/${fmt(10000 + q)} ist fast 0.`, detail: { code: "grenz.zaehler-divergent" } }, { text: `Falsch: Der Grenzwert ist ${p}, weil man Zähler und Nenner durch n kürzen kann und ${p} übrig bleibt.`, msg: "Im Nenner steht n², nicht n – nach dem Kürzen bleibt ein n im Nenner." }, { text: "Falsch: Der Grenzwert ist 1, weil Zähler und Nenner beide wachsen.", msg: "Beide wachsen – aber verschieden schnell." }];
      why = `a₁₀₀ = ${p * 100}/${fmt(10000 + q)} ${eqA((p * 100) / (10000 + q), 4)}: Die Glieder kommen 0 beliebig nahe.`;
    } else {
      const p = randInt(rng, 2, 6), q = randInt(rng, 1, 5);
      claim = `Die Folge aₙ = ${p}n/(n + ${q}) hat keinen Grenzwert, denn ‚unendlich durch unendlich‘ geht nicht.`;
      correct = `Falsch: ${p}n/(n + ${q}) = ${p} − ${p * q}/(n + ${q}), also kommen die Glieder ${p} beliebig nahe.`;
      wrong = [{ text: STIMMT, msg: `Setze n = 1000 ein: ${fmt(p * 1000)}/${fmt(1000 + q)} ${eqA((p * 1000) / (1000 + q), 3)}.`, detail: { code: "grenz.unendlich-durch-unendlich" } }, { text: "Falsch: Der Grenzwert ist 1, weil Zähler und Nenner beide unendlich groß werden und sich wegkürzen.", msg: `Zähler ≈ ${p}n, Nenner ≈ n – der Quotient ist ungefähr ${p}.` }, { text: "Falsch: Der Grenzwert ist 0.", msg: "Der Zähler wächst genauso schnell wie der Nenner – der Bruch wird nicht klein." }];
      why = `a₁₀₀₀ = ${fmt(p * 1000)}/${fmt(1000 + q)} ${eqA((p * 1000) / (1000 + q), 3)}: Grenzwert ${p}.`;
    }
    hint = "Setze n = 100 oder n = 1000 ein und rechne aus.";
  } else {
    const kind = truth ? pick(rng, [1, 3]) : pick(rng, [0, 2]);
    const k = randInt(rng, 2, 20);
    if (kind === 3) {
      claim = `Die Folge aₙ = (−1)ⁿ · ${k}/n hat den Grenzwert 0, obwohl das Vorzeichen wechselt – der Abstand ${k}/n zu 0 wird beliebig klein.`;
      correct = STIMMT;
      wrong = [{ text: "Falsch: Wechselt das Vorzeichen, gibt es keinen Grenzwert.", msg: "Nur wenn die Sprünge nicht kleiner werden.", detail: { code: "grenz.vorzeichen-divergent" } }, { text: `Falsch: Die Folge hat zwei Grenzwerte, ${k} und −${k}.`, msg: "Eine Folge hat höchstens einen Grenzwert." }, { text: `Falsch: Der Grenzwert ist ${k}.`, msg: `${k} ist nur der Zähler.` }];
      why = `|aₙ| = ${k}/n → 0, also aₙ → 0.`;
    } else if (kind === 0) {
      claim = `Die Folge aₙ = (−1)ⁿ · ${k}/n hat keinen Grenzwert, weil das Vorzeichen immer wechselt.`;
      correct = `Falsch: Der Betrag ${k}/n geht gegen 0 – die Glieder springen immer weniger weit um 0. Grenzwert 0.`;
      wrong = [{ text: STIMMT, msg: `Die Sprünge werden immer kleiner: a₁₀₀ = ${fmt(r6(k / 100))}, a₁₀₁ = ${fmt(r6(-Math.round((k / 101) * 1e4) / 1e4))}…`, detail: { code: "grenz.vorzeichen-divergent" } }, { text: `Falsch: Die Folge hat zwei Grenzwerte, ${k} und −${k}, weil die Glieder zwischen beiden Seiten hin und her springen.`, msg: "Eine Folge hat höchstens einen Grenzwert – und die Glieder werden immer kleiner." }, { text: "Falsch: Der Grenzwert ist −1.", msg: "(−1)ⁿ ist nur das Vorzeichen." }];
      why = `|aₙ| = ${k}/n → 0, also aₙ → 0, obwohl das Vorzeichen wechselt.`;
    } else if (kind === 1) {
      claim = `Die Folge aₙ = ${k} · (−1)ⁿ hat keinen Grenzwert, weil die Glieder immer zwischen −${k} und ${k} springen.`;
      correct = STIMMT;
      wrong = [{ text: "Falsch: Der Grenzwert ist 0, weil der Mittelwert 0 ist.", msg: `Die Glieder sind immer ${k} oder −${k} – sie kommen 0 nie nahe.` }, { text: `Falsch: Der Grenzwert ist ${k}.`, msg: `Jedes zweite Glied ist −${k}.` }, { text: "Falsch: Jede Folge mit Vorzeichenwechsel hat den Grenzwert 0.", msg: "Nur wenn der Betrag der Glieder gegen 0 geht." }];
      why = `Die Glieder springen immer gleich weit: −${k}, ${k}, −${k}, … – kein Grenzwert.`;
    } else {
      const c = randInt(rng, 1, 6);
      claim = `Die Folge aₙ = ${c} + (−1)ⁿ/n² hat keinen Grenzwert, weil die Glieder abwechselnd über und unter ${c} liegen.`;
      correct = `Falsch: Der Abstand 1/n² zu ${c} wird beliebig klein – der Grenzwert ist ${c}.`;
      wrong = [{ text: STIMMT, msg: `Abwechselnd ja – aber der Abstand zu ${c} wird immer kleiner.`, detail: { code: "grenz.vorzeichen-divergent" } }, { text: "Falsch: Der Grenzwert ist 0, weil (−1)ⁿ/n² immer kleiner wird und am Ende nur 0 übrig bleibt.", msg: `Der Summand ${c} bleibt stehen.` }, { text: `Falsch: Der Grenzwert ist ${c + 1}.`, msg: `Die Glieder kommen ${c} immer näher – der Abstand 1/n² wird beliebig klein.` }];
      why = `|aₙ − ${c}| = 1/n² → 0, also aₙ → ${c}.`;
    }
    hint = "Schau auf den Abstand der Glieder zum vermuteten Grenzwert: Wird er beliebig klein?";
  }
  const s1 = level === 1 ? `Setze n = 1000 in aₙ = ${claim.match(/aₙ = (.+?) hat/)?.[1] ?? ""} ein. Was ergibt sich, und was heißt das für den Grenzwert?` : level === 2 ? "Setze n = 100 und n = 1000 ein. Welcher festen Zahl kommen die Werte näher?" : "Setze n = 1, 2 und 3 ein. Werden die Sprünge zwischen den Gliedern kleiner?";
  return {
    steps: [step("Stimmt die Begründung? Wähle die passende Korrektur.", [text(`${who} sagt: „${claim}“`), choiceOf(rng, correct, wrong)], s1, why,
      [ws("Behauptung lesen", `${who} sagt: „${claim}“ Prüfe, ob die Begründung zu der Folge passt.`),
        ws("Prüfmethode", hint),
        ws("Nachrechnen", why),
        ws("Passende Antwort", `Die richtige Auswahl ist: ${correct}`)])],
  };
}


export const k10ZahlbereicheBlocks: BlockDef[] = texFixBlocks([
  block("zahlbereich-rational-irrational", rationalIrrational),
  block("zahlbereich-einordnen", einordnen),
  block("zahlbereich-aussagen", aussagen),
  block("zahlbereich-beispiele", beispiele),
  block("zahlbereich-ordnen", ordnen),
  block("zahlbereich-widerspruchsbeweis", beweis),
  block("zahlbereich-wurzel-zahlengerade", zahlengerade),
  block("zahlbereich-periodisch-bruch", periodischBruch),
  block("zahlbereich-fehler", zbFehler),
  block("heron-vergleich", heronVergleich),
  block("folge-glieder", folgeGlieder),
  block("folge-grenzwert-vermuten", grenzwertVermuten),
  block("folge-graph-zuordnen", graphZuordnen),
  block("folge-abstand", folgeAbstand),
  block("grenzwert-null-komma-neun", nullKommaNeun),
  block("grenzwert-exponentiell", grenzwertExp),
  block("asymptote-verhalten", asymptote),
  block("grenzwert-vergleich", grenzVergleich),
  block("folge-fehler", folgeFehler),
], { units: false });
