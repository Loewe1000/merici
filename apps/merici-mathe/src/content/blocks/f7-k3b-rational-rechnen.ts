// Klasse 7 · Kapitel 3 (3.5–3.9, Streifzug) Rechnen mit rationalen Zahlen
// Siehe docs/AUFGABEN-LEITFADEN.md. Zahlen intern exakt als Brüche (util-f7-k3b). Negative Ergebnisse: Zahlenlücke mit
// Minus-Taste (signed); auf Stufe 1 der Grundblöcke als Gerüst erst Vorzeichen wählen, dann den Betrag eintragen.
// Alle Blöcke des Katalogs sind umgesetzt: rat-add-pfeile (Zahlengerade mit Pfeilen und Punktlücke), rat-mul-bedingung
// (offene Antworten mit accept-Bedingung), rechenspiel-kreuzzahl (Kreuzzahlgitter).

import { numberedRows } from "@schule/luecken/src/content/math";
import type { BlockDef, Content, Inline, Level, NumberGap, Rng, SelectGap, WorkedLine } from "../types";
import {
  abs, add, choice, choiceM, cmp, coin, type Draft, div, dq, eq, evalToks, ex, gq, isInt, isQ, mul, multiChoiceM, neg, num, type Op,
  pick, Q, qi, qm, type QMistake, qp, qs, randInt, rDec, rFrac, rInt, sample, sel, selectM, sgn, shuffle, signMag, SIGNS, step, sub, sum,
  type Sty, text, type Tok, toksText, val,
} from "./util-f7-k3b";
import { evalStepFull } from "./util-evalsteps";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });
const ALL: Level[] = [1, 2, 3];
const RF = ["richtig", "falsch"];
const TF = ["stimmt", "stimmt nicht"];

/** bis zu 400 Versuche, bis fn etwas liefert */
function retry<T>(fn: () => T | null | undefined): T {
  for (let i = 0; i < 400; i++) {
    const out = fn();
    if (out !== null && out !== undefined) return out;
  }
  throw new Error("kein passender Zufallswert gefunden");
}

const table = (head: string[] | null, rows: Inline[][][]): Content => (head ? { t: "table", head: head.map((h) => [h]), rows } : { t: "table", rows });

/** Zahl mit ausdrücklichem Vorzeichen in Klammern: „(+4)“, „(−3)“ */
const qpp = (a: Q, sty: Sty = "dec") => (a.n < 0 ? `(${qs(a, sty)})` : `(+${qs(a, sty)})`);

/** a op b als Text und Inline (erste Zahl ohne Klammer) */
const opS = (a: Q, op: string, b: Q, sty: Sty = "dec") => `${qs(a, sty)} ${op} ${qp(b, sty)}`;
const opI = (a: Q, op: string, b: Q, sty: Sty = "dec") => ex(qi(a, sty), ` ${op} `, qi(b, sty, true));

const absDiff = (a: Q, b: Q) => abs(sub(abs(a), abs(b)));
const absSum = (a: Q, b: Q) => add(abs(a), abs(b));
const withSign = (s: number, a: Q) => (s < 0 ? neg(abs(a)) : abs(a));

const M_SAME = "Gleiche Vorzeichen: Addiere die Beträge.";
const M_DIFF = "Verschiedene Vorzeichen: Subtrahiere den kleineren Betrag vom größeren.";
const M_LARGER = "Die Summe bekommt das Vorzeichen der Zahl mit dem größeren Betrag.";
const M_FRAC_ADD = "Zähler plus Zähler und Nenner plus Nenner geht nicht. Bringe die Brüche zuerst auf einen gemeinsamen Nenner.";
const M_GEGEN = "Die Gegenzahl hat den gleichen Betrag, aber das andere Vorzeichen.";
const M_TIMES = "Minus mal Minus ergibt Plus, Minus mal Plus ergibt Minus.";

/** typische Fehler bei a + b */
function addMistakes(a: Q, b: Q): QMistake[] {
  const r = add(a, b);
  if (sgn(a) === sgn(b)) {
    return [
      qm(withSign(sgn(a), absDiff(a, b)), M_SAME),
      qm(neg(r), sgn(a) < 0 ? "Beide Summanden sind negativ – also ist auch die Summe negativ." : "Beide Summanden sind positiv – also ist auch die Summe positiv."),
    ];
  }
  return [
    qm(withSign(sgn(r), absSum(a, b)), M_DIFF),
    qm(withSign(-sgn(r), absSum(a, b)), M_DIFF),
    qm(neg(r), M_LARGER),
  ];
}

/** typische Fehler bei a − b */
function subMistakes(a: Q, b: Q, sty: Sty): QMistake[] {
  const r = sub(a, b);
  return [
    qm(add(a, b), `Subtrahieren heißt: die Gegenzahl von ${qs(b, sty)} addieren, also ${qs(a, sty)} + ${qp(neg(b), sty)}.`),
    qm(sub(b, a), "Achte auf die Reihenfolge: Die erste Zahl ist der Minuend."),
    qm(neg(r), "Prüfe das Vorzeichen: Rechne a − b als a + (Gegenzahl von b)."),
  ];
}

/** Satz aus Zahlen zufällig und verschieden */
function distinctRows<T>(rng: Rng, count: number, make: () => T | null, key: (t: T) => string): T[] {
  void rng;
  const out: T[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < count && i < 400; i++) {
    const item = make();
    if (item === null) continue;
    const k = key(item);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(item);
  }
  return out;
}

const DENS: number[][] = [[2, 4, 8], [2, 3, 6], [3, 4, 12], [2, 5, 10], [4, 6, 12], [2, 3, 4, 6, 12], [2, 4, 5, 10, 20]];

// ===========================================================================
// 3.5 Rationale Zahlen addieren

// rat-add-gleiches-vz ------------------------------------------------------------

const sumShow = (a: Q, b: Q, sty: Sty): Inline[] => (a.n > 0 && b.n > 0 ? [`${qpp(a, sty)} + ${qpp(b, sty)}`] : opI(a, "+", b, sty));

const ADD_CONTEXTS: { ctx: string; intro: (a: string, b: string) => string; unit: string; money?: boolean }[] = [
  { ctx: "wetter", intro: (a, b) => `Um 20 Uhr zeigt das Thermometer ${a} °C. Bis Mitternacht sinkt die Temperatur um weitere ${b} °C.`, unit: "°C" },
  { ctx: "tauchen", intro: (a, b) => `Eine Taucherin ist bei ${a} m, also unter der Wasseroberfläche. Sie taucht noch ${b} m tiefer.`, unit: "m" },
  { ctx: "konto", intro: (a, b) => `Ein Konto steht bei ${a} €. Eine Abbuchung von ${b} € kommt dazu.`, unit: "€", money: true },
  { ctx: "hoehle", intro: (a, b) => `Eine Forschergruppe ist in einer Höhle bei ${a} m (also unter dem Eingang). Sie steigt noch ${b} m weiter ab.`, unit: "m" },
];

function addGleich(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const signs = shuffle(rng, [-1, coin(rng, 0.6) ? 1 : -1] as const);
    let k = 0;
    const rows = distinctRows(rng, 2, () => {
      const s = signs[k % 2];
      const row = { a: rInt(rng, 2, 19, s), b: rInt(rng, 2, 19, s) };
      k++;
      return row;
    }, ({ a, b }) => qs(a) + qs(b));
    return {
      steps: [{ ...step(
        "Wähle das Vorzeichen der Summe und trage ihren Betrag ein.",
        [table(["Summe", "Vorzeichen", "Betrag"], rows.map(({ a, b }) => {
          const [s, m] = signMag(add(a, b), "int", [qm(absDiff(a, b), M_SAME)], a.n < 0 ? "Beide Summanden sind negativ – auch die Summe ist negativ." : "Beide Summanden sind positiv – auch die Summe ist positiv.");
          return [sumShow(a, b, "int"), [s], [m]];
        }))],
        `Beide Summanden haben dasselbe Vorzeichen, etwa ${qs(rows[0].a)} und ${qs(rows[0].b)}. Welches Vorzeichen bekommt die Summe?`,
        rows.map(({ a, b }) => `${opS(a, "+", b, "int")}: Vorzeichen ${a.n < 0 ? "−" : "+"}, ${qs(abs(a))} + ${qs(abs(b))} = ${qs(absSum(a, b))} → ${qs(add(a, b))}`).join(" | "),
      ), hintRetry: `Bei ${opS(rows[0].a, "+", rows[0].b, "int")} haben beide Summanden dasselbe Vorzeichen. Schreibe ${qs(abs(rows[0].a))} + ${qs(abs(rows[0].b))} und setze das gemeinsame Vorzeichen davor.` }],
    };
  }
  if (level === 2) {
    const reason = choiceM(rng, "Beide Beträge kommen zusammen; das Ergebnis bleibt links von der 0.", ["Das Minus gewinnt immer.", "Der betragsmäßig größere Summand bestimmt das Vorzeichen.", "Man subtrahiert die Beträge."], (o) => o === "Das Minus gewinnt immer." ? "Nicht das Zeichen allein entscheidet: Bei gleichen Vorzeichen zählst du die Beträge zusammen." : o === "Der betragsmäßig größere Summand bestimmt das Vorzeichen." ? "Bei gleichen Vorzeichen gibt es keinen Gegenspieler – beide Summanden ziehen in dieselbe Richtung." : "Subtrahiert wird nur bei verschiedenen Vorzeichen.");
    if (coin(rng, 0.35)) {
      const c = pick(rng, ADD_CONTEXTS);
      const a = c.money ? rDec(rng, 1, 60, 2, -1) : rDec(rng, 0.5, 12, 1, -1);
      const b = c.money ? rDec(rng, 1, 40, 2, 1) : rDec(rng, 0.5, 9, 1, 1);
      const nb = neg(b);
      const r = add(a, nb);
      const f = (x: Q) => (c.money ? val(x).toFixed(2).replace(".", ",").replace("-", "−") : qs(x));
      return {
        context: "add-gleich: " + c.ctx,
        intro: [text(c.intro(f(a), f(b)))],
        steps: [{ ...step(
          "Berechne den neuen Stand und begründe das Vorzeichen.",
          [text(ex(`${f(a)} + (${f(nb)}) = `, gq(r, "dec", addMistakes(a, nb)), ` ${c.unit}`)), text("Warum hat die Summe dieses Vorzeichen?"), reason],
          `${f(a)} und ${f(nb)} sind beide negativ. Welches Vorzeichen bekommt die Summe?`,
          `${f(a)} + (${f(nb)}) = −(${f(abs(a))} + ${f(b)}) = ${f(r)} ${c.unit}`,
        ), hintRetry: `Schreibe ${f(a)} + (${f(nb)}) = −(${f(abs(a))} + ${f(b)}). Rechne zuerst die Klammer aus.` }],
      };
    }
    const rows = distinctRows(rng, 2, () => {
      const s = coin(rng, 0.8) ? -1 : 1;
      return { a: rDec(rng, 0.1, 15, coin(rng, 0.7) ? 1 : 2, s), b: rDec(rng, 0.1, 12, coin(rng, 0.7) ? 1 : 2, s) };
    }, ({ a, b }) => qs(a) + qs(b));
    return {
      steps: [{ ...step(
        "Berechne und begründe das Vorzeichen.",
        [...rows.map(({ a, b }) => text(ex(sumShow(a, b, "dec"), " = ", gq(add(a, b), "dec", addMistakes(a, b))))), text("Warum hat die Summe dieses Vorzeichen?"), reason],
        `Beide Summanden haben dasselbe Vorzeichen, etwa ${qs(rows[0].a)} und ${qs(rows[0].b)}. Addierst du die Beträge?`,
        rows.map(({ a, b }) => `${opS(a, "+", b)} = ${a.n < 0 ? "−" : ""}(${qs(abs(a))} + ${qs(abs(b))}) = ${qs(add(a, b))}`).join(" | "),
      ), hintRetry: `Schreibe ${opS(rows[0].a, "+", rows[0].b)} = ${rows[0].a.n < 0 ? "−" : ""}(${qs(abs(rows[0].a))} + ${qs(abs(rows[0].b))}). Rechne zuerst die Klammer aus.` }],
    };
  }
  const { a, b, r } = retry(() => {
    const dens = pick(rng, DENS);
    const a = rFrac(rng, dens, -1);
    const b = rFrac(rng, dens, -1);
    const r = add(a, b);
    if (a.d === b.d && coin(rng, 0.7)) return null;
    if (isInt(r) || r.d > 24) return null;
    return { a, b, r };
  });
  return {
    steps: [{ ...step(
      "Berechne. Kürze das Ergebnis vollständig.",
      [text(ex(opI(a, "+", b, "frac"), " = ", gq(r, "frac", [qm(Q(-(Math.abs(a.n) + Math.abs(b.n)), a.d + b.d), M_FRAC_ADD), qm(neg(r), "Beide Summanden sind negativ – also ist auch die Summe negativ.")])))],
      `Beide Summanden sind negativ, etwa ${qs(a, "frac")} und ${qs(b, "frac")}. Addierst du die Beträge oder ziehst du sie ab?`,
      `${opS(a, "+", b, "frac")} = −(${qs(abs(a), "frac")} + ${qs(abs(b), "frac")}) = ${qs(r, "frac")}`,
    ), hintRetry: (() => {
      if (a.d === b.d) return `Beide Brüche haben schon den Nenner ${qs(Q(a.d))}. Addiere die Zähler und behalte den Nenner bei.`;
      const gcd2 = (x: number, y: number): number => (y === 0 ? x : gcd2(y, x % y));
      const kgv = (a.d * b.d) / gcd2(a.d, b.d);
      const den = Q(kgv);
      const n1 = Q(a.n * (kgv / a.d));
      const n2 = Q(b.n * (kgv / b.d));
      const clash = [den, n1, n2].some((v) => eq(abs(v), abs(Q(r.n))) || eq(abs(v), Q(r.d)));
      return !clash
        ? `Bringe beide Brüche auf den kleinsten gemeinsamen Nenner ${qs(den)}: Dann stehen oben ${qs(n1)} und ${qs(n2)}. Addiere die Zähler.`
        : `Bringe beide Brüche auf den kleinsten gemeinsamen Nenner und addiere dann die Zähler.`;
    })() }],
  };
}

// rat-add-verschiedenes-vz -------------------------------------------------------

function addVerschieden(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const rows = distinctRows(rng, 2, () => {
      const [s1, s2] = coin(rng) ? [-1, 1] as const : [1, -1] as const;
      const a = rInt(rng, 1, 20, s1);
      const b = rInt(rng, 1, 20, s2);
      return eq(abs(a), abs(b)) ? { a, b: add(b, Q(s2)) } : { a, b };
    }, ({ a, b }) => qs(a) + qs(b));
    return {
      steps: [{ ...step(
        "Wähle das Vorzeichen der Summe und trage ihren Betrag ein.",
        [table(["Summe", "Vorzeichen", "Betrag"], rows.map(({ a, b }) => {
          const [s, m] = signMag(add(a, b), "int", [qm(absSum(a, b), M_DIFF)], `Verschiedene Vorzeichen: Vergleiche die Beträge von ${qs(a)} und ${qs(b)}. Sein Vorzeichen gewinnt die Zahl mit dem größeren Betrag.`);
          return [opI(a, "+", b, "int"), [s], [m]];
        }))],
        `Bei ${opS(rows[0].a, "+", rows[0].b, "int")} haben die Zahlen verschiedene Vorzeichen. Welche hat den größeren Betrag?`,
        rows.map(({ a, b }) => {
          const [big, small] = cmp(abs(a), abs(b)) > 0 ? [a, b] : [b, a];
          return `${opS(a, "+", b, "int")}: größerer Betrag bei ${qs(big)} → Vorzeichen ${big.n < 0 ? "−" : "+"}, ${qs(abs(big))} − ${qs(abs(small))} = ${qs(absDiff(a, b))} → ${qs(add(a, b))}`;
        }).join("; "),
      ), hintRetry: (() => {
        const [big, small] = cmp(abs(rows[0].a), abs(rows[0].b)) > 0 ? [rows[0].a, rows[0].b] : [rows[0].b, rows[0].a];
        return `Bei ${opS(rows[0].a, "+", rows[0].b, "int")} ist ${qs(abs(big))} größer als ${qs(abs(small))}. Das Vorzeichen kommt von ${qs(big)}.`;
      })() }],
    };
  }
  if (level === 2) {
    const rows = distinctRows(rng, 2, () => {
      const [s1, s2] = coin(rng) ? [-1, 1] as const : [1, -1] as const;
      const a = rDec(rng, 0.1, 15, coin(rng, 0.7) ? 1 : 2, s1);
      const b = rDec(rng, 0.1, 15, coin(rng, 0.7) ? 1 : 2, s2);
      return add(a, b).n === 0 ? null : { a, b };
    }, (x) => qs(x.a) + qs(x.b));
    const reason = choiceM(rng, "Die Zahl mit dem größeren Betrag gibt das Vorzeichen der Summe vor.", ["Die erste Zahl gibt immer das Vorzeichen vor.", "Die negative Zahl gibt immer das Vorzeichen vor.", "Die Summe ist bei verschiedenen Vorzeichen immer positiv."], (o) => o === "Die erste Zahl gibt immer das Vorzeichen vor." ? "Probiere 2 + (−7) = −5: Die erste Zahl ist positiv, die Summe negativ." : o === "Die negative Zahl gibt immer das Vorzeichen vor." ? "Probiere 7 + (−2) = 5: Die negative Zahl bestimmt das Vorzeichen hier nicht." : "Probiere 2 + (−7) = −5: Bei verschiedenen Vorzeichen kann die Summe negativ sein.");
    return {
      steps: [{ ...step(
        "Berechne und begründe das Vorzeichen.",
        [...rows.map(({ a, b }) => text(ex(opI(a, "+", b), " = ", gq(add(a, b), "dec", addMistakes(a, b))))), text("Wie bekommt die Summe ihr Vorzeichen?"), reason],
        `Bei ${opS(rows[0].a, "+", rows[0].b)} stehen verschiedene Vorzeichen. Welche Zahl liegt weiter von der 0 entfernt?`,
        rows.map(({ a, b }) => {
          const [big, small] = cmp(abs(a), abs(b)) > 0 ? [a, b] : [b, a];
          return `${opS(a, "+", b)} = ${big.n < 0 ? "−" : "+"}(${qs(abs(big))} − ${qs(abs(small))}) = ${qs(add(a, b))}`;
        }).join("; "),
      ), hintRetry: (() => {
        const [big, small] = cmp(abs(rows[0].a), abs(rows[0].b)) > 0 ? [rows[0].a, rows[0].b] : [rows[0].b, rows[0].a];
        return `Bei ${opS(rows[0].a, "+", rows[0].b)} hat ${qs(big)} den größeren Betrag. Rechne ${qs(abs(big))} − ${qs(abs(small))}.`;
      })() }],
    };
  }
  // Stufe 3: Brüche mit verschiedenen Vorzeichen, dazu eine Zeile Bruch + Dezimalzahl (manchmal Gegenzahlen)
  const { a, b, r } = retry(() => {
    const dens = pick(rng, DENS);
    const [s1, s2] = coin(rng) ? [-1, 1] as const : [1, -1] as const;
    const a = rFrac(rng, dens, s1);
    const b = rFrac(rng, dens, s2, coin(rng, 0.3) ? 2 : 1);
    const r = add(a, b);
    if (a.d === b.d || isInt(r) || r.d > 24) return null;
    return { a, b, r };
  });
  const f = retry(() => {
    const x = rFrac(rng, [2, 4, 5, 10, 20, 25], coin(rng) ? -1 : 1, coin(rng, 0.3) ? 2 : 1);
    return x.d <= 25 ? x : null;
  });
  const zero = coin(rng, 0.5);
  const d = zero ? neg(f) : retry(() => {
    const y = neg(add(f, pick(rng, [Q(1, 4), Q(-1, 4), Q(1, 2), Q(-1, 2), Q(1, 10), Q(-3, 10), Q(3, 4), Q(-3, 4)])));
    return sgn(y) !== sgn(f) && y.n !== 0 ? y : null;
  });
  const decFirst = coin(rng);
  const [p1, p2]: [Q, Q] = decFirst ? [d, f] : [f, d];
  const r2 = add(p1, p2);
  const show = (x: Q, first: boolean): Inline[] => (x === d ? [first ? qs(d) : qp(d)] : qi(f, "frac", !first));
  return {
    steps: [{ ...step(
      "Berechne. Kürze Brüche vollständig.",
      [
        text(ex(opI(a, "+", b, "frac"), " = ", gq(r, "frac", [qm(Q(a.n + b.n, a.d + b.d), M_FRAC_ADD), qm(neg(r), M_LARGER)]))),
        text(ex("Als Dezimalzahl: ", show(p1, true), " + ", show(p2, false), " = ", gq(r2, "dec", [qm(neg(r2), M_LARGER)]))),
      ],
      `Vergleiche zuerst die Beträge von ${qs(a, "frac")} und ${qs(b, "frac")}. Welches Vorzeichen hat die Summe, bevor du rechnest?`,
      `${opS(a, "+", b, "frac")} = ${qs(r, "frac")}; ${qs(f, "frac")} = ${qs(f)}, also ${decFirst ? `${qs(d)} + ${qp(f)}` : `${qs(f)} + ${qp(d)}`} = ${qs(r2)}${zero ? " (Gegenzahlen ergeben zusammen 0)" : ""}`,
    ), hintRetry: (() => {
      const den = Q(a.d * b.d);
      const n1 = Q(a.n * b.d);
      const n2 = Q(b.n * a.d);
      const clash = [den, n1, n2].some((v) => eq(abs(v), abs(Q(r.n))) || eq(abs(v), Q(r.d)) || eq(abs(v), abs(r2)));
      return !clash
        ? `Bringe beide Brüche auf den Nenner ${qs(den)}: Dann stehen oben ${qs(n1)} und ${qs(n2)}. Vergleiche die Zähler.`
        : `Bringe beide Brüche auf denselben Nenner und vergleiche dann die Zähler.`;
    })() }],
  };
}

// rat-add-luecke ---------------------------------------------------------------

/** Überlegung an der Zahlengeraden: „Von −5 bis −10 sind es 5 nach links, also x = −5.“ */
const walk = (a: Q, c: Q, x: Q) => `von ${qs(a)} bis ${qs(c)} sind es ${qs(abs(x))} nach ${x.n > 0 ? "rechts" : "links"}, also x = ${qs(x)}`;

function addLuecke(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const rows = distinctRows(rng, 2, () => {
      const a = rInt(rng, 1, 15);
      const x = rInt(rng, 1, 15);
      return { a, x, c: add(a, x), first: coin(rng, 0.3) };
    }, ({ a, x, first }) => qs(a) + qs(x) + first);
    return {
      steps: [{ ...step(
        "Welche Zahl x passt? Wähle ihr Vorzeichen und trage ihren Betrag ein.",
        [table(["Gleichung", "Vorzeichen von x", "Betrag von x"], rows.map(({ a, x, c, first }) => {
          const [s, m] = signMag(x, "int", [qm(add(c, a), `Stell dir die Zahlengerade vor: Wie viele Schritte sind es von ${qs(a)} bis ${qs(c)}?`)], `Gehe von ${qs(a)} aus ${qs(abs(x))} nach ${x.n > 0 ? "rechts" : "links"} – dort liegt ${qs(c)}.`);
          return [[first ? `x + ${qp(a)} = ${qs(c)}` : `${qs(a)} + x = ${qs(c)}`], [s], [m]];
        }))],
        `Von ${qs(rows[0].a)} bis ${qs(rows[0].c)}: Wie viele Schritte sind es, und in welche Richtung?`,
        rows.map(({ a, x, c }) => walk(a, c, x)).join(" | "),
      ), hintRetry: `Zur ersten Gleichung gehört die Umkehraufgabe x = ${qs(rows[0].c)} − ${qp(rows[0].a)}. Setze die Zahlen ein und achte auf das Vorzeichen.` }],
    };
  }
  if (level === 2) {
    if (coin(rng, 0.3)) {
      const kind = pick(rng, ["temp", "konto", "aufzug"] as const);
      if (kind === "temp") {
        const a = rDec(rng, 0.5, 9, 1, -1);
        const c = rDec(rng, 0.5, 12, 1);
        const x = sub(c, a);
        return {
          context: "add-luecke: temperatur",
          intro: [text(`Um 7 Uhr zeigt das Thermometer ${qs(a)} °C, um 13 Uhr ${qs(c)} °C.`)],
          steps: [{ ...step("Um wie viel Grad hat sich die Temperatur geändert? Ergänze die Gleichung.",
            [text(ex(`${qs(a)} + (`, gq(x, "dec", [qm(add(c, a), "Rechne Ergebnis minus Startwert."), qm(neg(x), "Ist die Temperatur gestiegen oder gefallen? Daran erkennst du das Vorzeichen.")]), `) = ${qs(c)}`))],
            `Von ${qs(a)} °C auf ${qs(c)} °C: Wird es wärmer oder kälter, und um wie viel Grad?`,
            `Von ${qs(a)} °C bis ${qs(c)} °C sind es ${qs(abs(x))} Grad nach ${x.n > 0 ? "oben" : "unten"}, also ${qs(x)} °C.`),
            hintRetry: `Rechne ${qs(c)} − (${qs(a)}): neuer Stand minus alter Stand. Das Ergebnis gehört mit seinem Vorzeichen in die Lücke.` }],
        };
      }
      if (kind === "konto") {
        const a = Q(-randInt(rng, 200, 9000), 100);
        const c = Q(randInt(rng, 100, 9000) * (coin(rng) ? 1 : -1), 100);
        const x = sub(c, a);
        const e = (q: Q) => val(q).toFixed(2).replace(".", ",").replace("-", "−");
        if (x.n <= 0) return addLuecke(2, rng);
        return {
          context: "add-luecke: konto",
          intro: [text(`Ein Konto steht bei ${e(a)} €. Nach einer Einzahlung steht es bei ${e(c)} €.`)],
          steps: [{ ...step("Wie viel wurde eingezahlt? Ergänze die Gleichung.",
            [text(ex(`${e(a)} + `, gq(x, "dec", [qm(add(c, a), "Rechne neuer Stand minus alter Stand.")]), ` = ${e(c)}`))],
            `Der alte Stand ist negativ: Wie weit ist es von ${e(a)} € bis 0 €, und wie weit von 0 € bis ${e(c)} €?`,
            `Von ${e(a)} € bis 0 € sind es ${e(abs(a))} €, dann noch ${e(c)} € weiter: ${e(abs(a))} € + ${e(c)} € = ${e(x)} €.`),
            hintRetry: `Rechne ${e(c)} − (${e(a)}): neuer Stand minus alter Stand. Zähle dabei zuerst von ${e(a)} € bis 0 €.` }],
        };
      }
      const a = Q(randInt(rng, -3, 6));
      const x = Q(randInt(rng, -8, 8) || -2);
      const c = add(a, x);
      if (x.n === 0) return addLuecke(2, rng);
      return {
        context: "add-luecke: aufzug",
        intro: [text(`Ein Aufzug steht im Stockwerk ${qs(a)} (0 = Erdgeschoss, negativ = Keller). Danach hält er im Stockwerk ${qs(c)}.`)],
        steps: [{ ...step("Um wie viele Stockwerke ist er gefahren? Nach unten zählt negativ.",
          [text(ex(`${qs(a)} + (`, gq(x, "int", [qm(neg(x), "Ist der Aufzug nach oben oder nach unten gefahren?")]), `) = ${qs(c)}`))],
          `Der Aufzug fährt von Stockwerk ${qs(a)} nach ${qs(c)}. Zählst du nach oben oder nach unten?`,
          `Von Stockwerk ${qs(a)} bis ${qs(c)} sind es ${qs(abs(x))} Stockwerke nach ${x.n > 0 ? "oben" : "unten"}, also ${qs(x)}.`),
          hintRetry: `Rechne ${qs(c)} − (${qs(a)}): neues Stockwerk minus altes Stockwerk. Ist das Ergebnis positiv oder negativ?` }],
      };
    }
    const rows = distinctRows(rng, 2, () => {
      const a = rDec(rng, 0.1, 12, 1);
      const x = rDec(rng, 0.1, 12, 1);
      return { a, x, c: add(a, x), first: coin(rng, 0.35) };
    }, ({ a, x, first }) => qs(a) + qs(x) + first);
    return {
      steps: [{ ...step(
        "Ergänze die fehlende Zahl.",
        rows.map(({ a, x, c, first }) => {
          const g = gq(x, "dec", [qm(add(c, a), `Wie weit ist es auf der Zahlengeraden von ${qs(a)} bis ${qs(c)}?`), qm(neg(x), "Musst du von der bekannten Zahl nach rechts oder nach links gehen?")]);
          return text(first ? ex(g, ` + ${qp(a)} = ${qs(c)}`) : ex(`${qs(a)} + (`, g, `) = ${qs(c)}`));
        }),
        `Von ${qs(rows[0].a)} bis ${qs(rows[0].c)}: Wie viele Schritte sind es, und in welche Richtung?`,
        rows.map(({ a, x, c }) => walk(a, c, x)).join(" | "),
      ), hintRetry: `Rechne für die erste Zeile ${qs(rows[0].c)} − (${qs(rows[0].a)}). Vergleiche dann mit der Zahlengeraden.` }],
    };
  }
  // Stufe 3: Paare mit vorgegebenen Vorzeichen und Summe T
  const T = pick(rng, [Q(-3), Q(-2), Q(-4), Q(-5), Q(-6), dq(-1.5), dq(-2.5), Q(-1)]);
  const kind = pick(rng, ["np", "pn", "nn"] as const);
  const okSigns = (a: Q, b: Q) => (kind === "np" ? a.n < 0 && b.n > 0 : kind === "pn" ? a.n > 0 && b.n < 0 : a.n < 0 && b.n < 0);
  const fits = (a: Q, b: Q) => okSigns(a, b) && eq(add(a, b), T);
  const pairText = (a: Q, b: Q) => `a = ${qs(a)} und b = ${qs(b)}`;
  const correct: [Q, Q][] = [];
  const seen = new Set<string>();
  retry(() => {
    let a: Q;
    if (kind === "nn") {
      const den = -val(T) < 2 ? 10 : 2;
      a = neg(Q(randInt(rng, 1, Math.round(-val(T) * den) - 1), den));
    }
    else if (kind === "np") a = sub(T, Q(randInt(rng, 1, 9)));
    else a = Q(randInt(rng, 1, 12));
    const b = sub(T, a);
    if (!fits(a, b)) return null;
    const k = pairText(a, b);
    if (!seen.has(k)) { seen.add(k); correct.push([a, b]); }
    return correct.length >= 2 ? true : null;
  });
  const wrong: string[] = [];
  const whyWrong = new Map<string, string>();
  const [a0, b0] = correct[0];
  const [a1, b1] = correct[1];
  const candidates: [Q, Q][] = [
    [b0, a0], [neg(a1), neg(b1)], [a0, add(b0, Q(1))], [add(a1, Q(-1)), b1], [a0, neg(b0)], [neg(b1), neg(a1)], [sub(a0, Q(2)), b0],
  ];
  for (const [a, b] of shuffle(rng, candidates)) {
    const k = pairText(a, b);
    if (fits(a, b) || seen.has(k) || a.n === 0 || b.n === 0 || wrong.includes(k)) continue;
    if (!okSigns(a, b)) whyWrong.set(k, `Die Vorzeichen passen nicht: ${kind === "np" ? "a muss negativ und b positiv sein." : kind === "pn" ? "a muss positiv und b negativ sein." : "a und b müssen beide negativ sein."}`);
    else whyWrong.set(k, `Die Summe ${opS(a, "+", b)} ergibt nicht ${qs(T)}.`);
    wrong.push(k);
    if (wrong.length === 3) break;
  }
  const rule = kind === "np" ? "a ist negativ, b ist positiv." : kind === "pn" ? "a ist positiv, b ist negativ." : "a und b sind beide negativ.";
  return {
    intro: [text(`Gesucht sind zwei Zahlen a und b mit a + b = ${qs(T)}. Dabei gilt: ${rule}`)],
    steps: [{ ...step(
      "Wähle alle Paare aus, die beide Bedingungen erfüllen.",
      [multiChoiceM(rng, correct.map(([a, b]) => pairText(a, b)), wrong, (o, ok) => ok ? "Dieses Paar erfüllt beide Bedingungen – prüfe Vorzeichen und Summe." : whyWrong.get(o) ?? "Prüfe beide Bedingungen.")],
      `Prüfe bei jedem Paar zuerst die Vorzeichen. Ergibt die Summe genau ${qs(T)}?`,
      correct.map(([a, b]) => `${opS(a, "+", b)} = ${qs(T)}`).join(" | ") + " – bei den anderen stimmt die Summe oder ein Vorzeichen nicht.",
    ) }],
  };
}

// rat-add-mauer ------------------------------------------------------------------

/** Mauer als Tabelle: rows[0] = Spitze (1 Stein) … rows[n−1] = unterste Reihe (n Steine) */
function wall(rows: Inline[][][]): Content {
  const n = rows.length;
  const cols = 2 * n - 1;
  return {
    t: "table",
    wall: true,
    rows: rows.map((bricks, r) => {
      const line: Inline[][] = Array.from({ length: cols }, () => [""]);
      bricks.forEach((brick, k) => { line[n - 1 - r + 2 * k] = brick; });
      return line;
    }),
  };
}

/** alle Reihen aus der untersten Reihe */
function wallValues(bottom: Q[]): Q[][] {
  const rows: Q[][] = [bottom];
  while (rows[0].length > 1) rows.unshift(rows[0].slice(1).map((x, i) => add(rows[0][i], x)));
  return rows;
}

function addMauer(level: Level, rng: Rng): Draft {
  const sty: Sty = level === 3 ? "dec" : "int";
  const rule = "Jeder Stein ist die Summe der beiden Steine darunter.";
  if (level === 1 || level === 2) {
    const bottom = retry(() => {
      const b = [rInt(rng, 1, 12), rInt(rng, 1, 12), rInt(rng, 1, 12)];
      return b.some((x) => x.n < 0) && b.some((x) => x.n > 0) ? b : null;
    });
    const V = wallValues(bottom);
    const [[top], [ab, bc], [a, b, c]] = V;
    const addG = (x: Q, y: Q) => gq(add(x, y), sty, addMistakes(x, y));
    const back = (whole: Q, part: Q) => gq(sub(whole, part), sty, [qm(add(whole, part), `Welche Zahl ergibt zusammen mit ${qs(part)} genau ${qs(whole)}? Prüfe durch Einsetzen.`), qm(sub(part, whole), "Prüfe durch Einsetzen: Ergeben die beiden Steine zusammen den Stein darüber?")]);
    /** Ergänzung als Additionsaufgabe: „−1 + (−6) = … “ – Subtrahieren kommt erst in 3.6 */
    const miss = (part: Q, whole: Q) => `${qs(part)} + ${qp(sub(whole, part))} = ${qs(whole)}`;
    /** Subtraktion so schreiben, dass ein negatives Vorzeichen in Klammern steht */
    const minus = (x: Q, y: Q) => `${qs(x)} − ${y.n < 0 ? `(${qs(y)})` : qs(y)}`;
    const s = (x: Q) => [qs(x)];
    if (level === 1) {
      return {
        intro: [text(rule)],
        steps: [{ ...step("Ergänze die Mauer von unten nach oben.",
          [wall([[addG(ab, bc)], [addG(a, b), addG(b, c)], [s(a), s(b), s(c)]])],
          `Unter dem linken leeren Stein liegen ${qs(a)} und ${qs(b)}. Welche Zahl schreibst du darüber?`,
          `${opS(a, "+", b, "int")} = ${qs(ab)}; ${opS(b, "+", c, "int")} = ${qs(bc)}; ${opS(ab, "+", bc, "int")} = ${qs(top)}`),
          hintRetry: `Unten stehen ${qs(a)}, ${qs(b)} und ${qs(c)}. Beginne links mit ${opS(a, "+", b, "int")}.` }],
      };
    }
    const variant = randInt(rng, 0, 2);
    if (variant === 2) {
      return {
        intro: [text(rule)],
        steps: [{ ...step("Ergänze die fehlenden Steine.",
          [wall([[addG(ab, bc)], [s(ab), s(bc)], [back(ab, b), s(b), back(bc, b)]])],
          `Unten links: ${qs(b)} plus welche Zahl ergibt ${qs(ab)}?`,
          `${miss(b, ab)}; ${miss(b, bc)}; ${opS(ab, "+", bc, "int")} = ${qs(top)}`),
          hintRetry: `Unten links rechnest du ${minus(ab, b)}, unten rechts ${minus(bc, b)}. Setze die Ergebnisse dann in die Zeile darüber ein.` }],
      };
    }
    const left = variant === 0;
    return {
      intro: [text(rule)],
      steps: [{ ...step("Ergänze die fehlenden Steine. Du musst rückwärts rechnen.",
        [wall(left
          ? [[s(top)], [s(ab), back(top, ab)], [s(a), back(ab, a), back(bc, b)]]
          : [[s(top)], [back(top, bc), s(bc)], [back(ab, b), back(bc, c), s(c)]])],
        left
          ? `Beginne links: ${qs(a)} plus welche Zahl ergibt ${qs(ab)}?`
          : `Beginne rechts: ${qs(c)} plus welche Zahl ergibt ${qs(bc)}?`,
        left
          ? `${miss(a, ab)}; ${miss(ab, top)}; ${miss(b, bc)}`
          : `${miss(c, bc)}; ${miss(bc, top)}; ${miss(b, ab)}`),
        hintRetry: left
          ? `Rechne zuerst ${minus(ab, a)}. Diesen Stein brauchst du für die Zeile darüber.`
          : `Rechne zuerst ${minus(bc, c)}. Diesen Stein brauchst du für die Zeile darüber.` }],
    };
  }
  // Stufe 3: 4 Ebenen, Dezimalzahlen
  const bottom = retry(() => {
    const b = [0, 1, 2, 3].map(() => rDec(rng, 0.1, 9.9, 1));
    return b.some((x) => x.n < 0) && b.some((x) => x.n > 0) ? b : null;
  });
  const V = wallValues(bottom);
  const missD = coin(rng);
  const g = (r: number, k: number) => gq(V[r][k], "dec", addMistakes(V[r + 1][k], V[r + 1][k + 1]));
  const s = (r: number, k: number) => [qs(V[r][k])];
  const d = V[3][3];
  const cd = V[2][2];
  const c = V[3][2];
  return {
    intro: [text(rule)],
    steps: [{ ...step("Ergänze die Mauer.",
      [wall([
        [g(0, 0)],
        [g(1, 0), g(1, 1)],
        [g(2, 0), g(2, 1), missD ? s(2, 2) : g(2, 2)],
        [s(3, 0), s(3, 1), s(3, 2), missD ? gq(d, "dec", [qm(add(cd, c), `Welche Zahl ergibt zusammen mit ${qs(c)} genau ${qs(cd)}? Prüfe durch Einsetzen.`)]) : s(3, 3)],
      ])],
      missD
        ? `Unten rechts fehlt eine Zahl: ${qs(c)} plus welche Zahl ergibt ${qs(cd)}?`
        : `Unten links stehen ${qs(V[3][0])} und ${qs(V[3][1])}. ${sgn(V[3][0]) === sgn(V[3][1]) ? "Addierst du ihre Beträge?" : "Welches Vorzeichen bekommt der Stein darüber?"}`,
      [2, 1, 0].flatMap((r) => V[r].map((x, k) => `${opS(V[r + 1][k], "+", V[r + 1][k + 1], "dec")} = ${qs(x)}`)).join("; ")),
      hintRetry: missD
        ? `Rechne unten rechts ${qs(cd)} − ${qs(c)}. Prüfe danach, ob die Probe mit ${qs(c)} stimmt.`
        : `Beginne unten links mit ${opS(V[3][0], "+", V[3][1], "dec")}. Von unten nach oben ergänzt du dann Stein für Stein.` }],
  };
}

// rat-add-fehler -----------------------------------------------------------------

interface Calc { show: Inline[]; plain: string; right: Q; shown: Q; sty: Sty }

function checkAndCorrect(calcs: Calc[], hint1: string, hint2: string, why: (c: Calc) => string, retry1?: string): Draft {
  const wrong = calcs.filter((c) => !eq(c.right, c.shown));
  const judge = step(
        "Ist die Rechnung richtig oder falsch?",
        [table(["Rechnung", "Urteil"], calcs.map((c) => {
          const ok = eq(c.right, c.shown);
          const gap: SelectGap = {
            ...sel(RF, ok ? 0 : 1),
            mistakes: ok
              ? [{ option: 1, message: `Diese Rechnung ist richtig. Rechne ${c.plain} Schritt für Schritt nach.` }]
              : [{ option: 0, message: `Hier steckt ein Fehler. ${why(c)}.` }],
          };
          return [ex(c.show, " = ", qi(c.shown, c.sty)), [gap]];
        }))],
        hint1,
        calcs.map((c) => (eq(c.right, c.shown) ? `${c.plain} = ${qs(c.right, c.sty)} stimmt` : `${c.plain} = ${qs(c.shown, c.sty)} ist falsch`)).join(" | "),
  );
  return {
    steps: [
      { ...judge, ...(retry1 ? { hintRetry: retry1 } : {}) },
      step(
        wrong.length > 1 ? "Berichtige die falschen Rechnungen." : "Berichtige die falsche Rechnung.",
        wrong.map((c) => text(ex(c.show, " = ", gq(c.right, c.sty, [qm(c.shown, "Das ist das falsche Ergebnis von oben.")])))),
        hint2,
        wrong.map((c) => `${c.plain} = ${qs(c.right, c.sty)} (${why(c)})`).join(" | "),
      ),
    ],
  };
}

function wrongPattern(rng: Rng, n = 3): boolean[] {
  return retry(() => {
    const p = Array.from({ length: n }, () => coin(rng, 0.5));
    return p.some((x) => x) && p.some((x) => !x) ? p : null;
  });
}

function addFehler(level: Level, rng: Rng): Draft {
  const pattern = wrongPattern(rng);
  const whyMap = new Map<Calc, string>();
  const retryMap = new Map<Calc, string>();
  const calcs = pattern.map((isWrong): Calc => {
    if (level === 1) {
      const [a, b] = retry(() => {
        const a = rInt(rng, 1, 20);
        const b = rInt(rng, 1, 20, a.n < 0 ? 1 : -1);
        return eq(abs(a), abs(b)) ? null : [a, b];
      });
      const r = add(a, b);
      const c: Calc = { show: opI(a, "+", b, "int"), plain: opS(a, "+", b, "int"), right: r, shown: isWrong ? neg(r) : r, sty: "int" };
      whyMap.set(c, "Bei verschiedenen Vorzeichen bekommt das Ergebnis das Vorzeichen der Zahl mit dem größeren Betrag.");
      const big = cmp(abs(a), abs(b)) > 0 ? abs(a) : abs(b);
      const small = cmp(abs(a), abs(b)) > 0 ? abs(b) : abs(a);
      retryMap.set(c, `${qs(abs(a))} und ${qs(abs(b))}: ${qs(big)} ist größer. Ziehe ${qs(small)} von ${qs(big)} ab.`);
      return c;
    }
    if (level === 2) {
      const same = coin(rng, 0.4);
      const [a, b] = retry(() => {
        const a = rDec(rng, 0.1, 12, 1);
        const b = rDec(rng, 0.1, 12, 1, same ? (a.n < 0 ? -1 : 1) : (a.n < 0 ? 1 : -1));
        if (same && a.n > 0 && coin(rng, 0.8)) return [neg(a), neg(b)];
        return eq(abs(a), abs(b)) ? null : [a, b];
      });
      const r = add(a, b);
      const bad = same ? withSign(sgn(a), absDiff(a, b)) : withSign(sgn(r), absSum(a, b));
      const c: Calc = { show: opI(a, "+", b), plain: opS(a, "+", b), right: r, shown: isWrong ? bad : r, sty: "dec" };
      whyMap.set(c, same ? "Hier wurden die Beträge subtrahiert statt addiert: Bei gleichen Vorzeichen werden die Beträge addiert." : "Hier wurden die Beträge addiert statt subtrahiert: Bei verschiedenen Vorzeichen werden die Beträge subtrahiert.");
      const big = cmp(abs(a), abs(b)) > 0 ? abs(a) : abs(b);
      const small = cmp(abs(a), abs(b)) > 0 ? abs(b) : abs(a);
      retryMap.set(c, same
        ? `Schreibe ${qs(abs(a))} + ${qs(abs(b))} und setze das gemeinsame Vorzeichen davor.`
        : `${qs(abs(a))} und ${qs(abs(b))}: ${qs(big)} ist größer. Ziehe ${qs(small)} von ${qs(big)} ab.`);
      return c;
    }
    const { a, b } = retry(() => {
      const dens = pick(rng, DENS);
      const a = rFrac(rng, dens);
      const b = rFrac(rng, dens);
      const r = add(a, b);
      return a.d === b.d || r.n === 0 || isInt(r) || r.d > 24 ? null : { a, b };
    });
    const r = add(a, b);
    const kind = pick(rng, ["nn", "sign"] as const);
    const bad = kind === "nn" ? Q(a.n + b.n, a.d + b.d) : neg(r);
    const c: Calc = { show: opI(a, "+", b, "frac"), plain: opS(a, "+", b, "frac"), right: r, shown: isWrong && !eq(bad, r) ? bad : r, sty: "frac" };
    whyMap.set(c, kind === "nn" ? "Zähler und Nenner wurden einzeln addiert: Erst gleichnamig machen, dann nur die Zähler addieren." : sgn(a) === sgn(b) ? "Beide Summanden haben dasselbe Vorzeichen: Beträge addieren und das gemeinsame Vorzeichen behalten." : "Bei verschiedenen Vorzeichen bekommt die Summe das Vorzeichen der Zahl mit dem größeren Betrag.");
    retryMap.set(c, `Mache ${qs(a, "frac")} und ${qs(b, "frac")} gleichnamig. Schreibe den gemeinsamen Nenner einmal unter den Bruchstrich.`);
    return c;
  });
  if (calcs.every((c) => eq(c.right, c.shown))) return addFehler(level, rng);
  const firstWrong = calcs.find((c) => !eq(c.right, c.shown)) ?? calcs[0];
  return checkAndCorrect(
    calcs,
    level === 3 ? `Rechne ${calcs[0].plain} nach: Welcher gemeinsame Nenner passt?` : `Nimm die Rechnung ${calcs[0].plain}. Welches Vorzeichen muss das Ergebnis haben?`,
    level === 2 ? `Bei ${firstWrong.plain}: Addierst du die Beträge oder ziehst du sie ab?` : level === 3 ? `Bei ${firstWrong.plain}: Mache die Brüche gleichnamig. Addierst du dann die Zähler oder die Nenner?` : `Bei ${firstWrong.plain}: Welche Zahl hat den größeren Betrag?`,
    (c) => whyMap.get(c) ?? "",
    retryMap.get(firstWrong) ?? (calcs[0] ? retryMap.get(calcs[0]) : undefined),
  );
}

// ===========================================================================
// 3.6 Rationale Zahlen subtrahieren

// rat-sub-gegenzahl ----------------------------------------------------------------

function subGegenzahl(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const rows = distinctRows(rng, 2, () => {
      const sty: Sty = coin(rng, 0.6) ? "int" : "dec";
      const r = () => (sty === "int" ? rInt(rng, 1, 15) : rDec(rng, 0.1, 9, 1));
      return { a: r(), b: r(), c: r(), sty };
    }, ({ a, b, c }) => qs(a) + qs(b) + qs(c));
    return {
      steps: [step(
        "Schreibe jede Subtraktion als Addition der Gegenzahl.",
        rows.map(({ a, b, c, sty }) => text(ex(
          `${qs(a, sty)} − ${qp(b, sty)} − ${qp(c, sty)} = ${qs(a, sty)} + (`,
          gq(neg(b), sty, [qm(b, M_GEGEN)]),
          ") + (",
          gq(neg(c), sty, [qm(c, M_GEGEN)]),
          ")",
        ))),
        `Aus ${qs(rows[0].a, rows[0].sty)} − ${qp(rows[0].b, rows[0].sty)} wird eine Addition. Welche Zahl steht dann hinter dem Plus?`,
        rows.map(({ a, b, c, sty }) => `${qs(a, sty)} − ${qp(b, sty)} − ${qp(c, sty)} = ${qs(a, sty)} + ${qp(neg(b), sty)} + ${qp(neg(c), sty)}`).join(" | "),
      )],
    };
  }
  const rows = distinctRows(rng, 3, () => {
    const sty: Sty = level === 2 && coin(rng, 0.4) ? "dec" : "int";
    const a = sty === "int" ? rInt(rng, 1, 20) : rDec(rng, 0.1, 12, 1);
    const negSub = level === 1 || coin(rng, 0.3);
    const b = sty === "int" ? rInt(rng, 1, 20, negSub ? -1 : 1) : rDec(rng, 0.1, 12, 1, negSub ? -1 : 1);
    return { a, b, sty };
  }, ({ a, b }) => qs(a) + qs(b));
  if (level === 2 && rows.every(({ b }) => b.n < 0)) rows[0].b = abs(rows[0].b);
  const reason = choiceM(rng, "Man addiert die Gegenzahl: Auf der Zahlengeraden geht es nach rechts.", ["Man zieht den Betrag der negativen Zahl ab.", "Das Ergebnis wird immer kleiner.", "Man rechnet Minus mal Minus."], (o) => o === "Man zieht den Betrag der negativen Zahl ab." ? "Probiere −3 − (−5): Richtig ist −3 + 5 = 2, das Ergebnis wächst." : o === "Das Ergebnis wird immer kleiner." ? "Probiere 2 − (−4) = 6: Das Ergebnis wird größer." : "Minus mal Minus gehört zum Multiplizieren – hier wird subtrahiert.");
  return {
    steps: [step(
      "Schreibe die Subtraktion als Addition der Gegenzahl.",
      [...rows.map(({ a, b, sty }) => {
        const g = gq(neg(b), sty, [qm(b, M_GEGEN)]);
        return text(level === 1 ? ex(`${opS(a, "−", b, sty)} = ${qs(a, sty)} + `, g) : ex(`${opS(a, "−", b, sty)} = ${qs(a, sty)} + (`, g, ")"));
      }), text("Was bedeutet es, eine negative Zahl zu subtrahieren?"), reason],
        `Bei ${opS(rows[0].a, "−", rows[0].b, rows[0].sty)} steht ein Minus vor ${qs(rows[0].b, rows[0].sty)}. Welche Zahl addierst du stattdessen?`,
        rows.map(({ a, b, sty }) => `${opS(a, "−", b, sty)} = ${qs(a, sty)} + ${qp(neg(b), sty)}`).join(" | "),
    )],
  };
}

// rat-sub-berechnen ----------------------------------------------------------------

function subBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { a, b } = retry(() => {
      const a = rInt(rng, 1, 15);
      const b = rInt(rng, 1, 15, coin(rng, 0.65) ? -1 : 1);
      return sub(a, b).n === 0 ? null : { a, b };
    });
    const r = sub(a, b);
    return {
      steps: [{ ...step(
        "Schreibe als Addition der Gegenzahl und berechne dann.",
        [text(ex(
          `${opS(a, "−", b, "int")} = ${qs(a)} + (`,
          gq(neg(b), "int", [qm(b, M_GEGEN)]),
          ") = ",
          signMag(r, "int", addMistakes(a, neg(b)), `Schreibe ${opS(a, "−", b, "int")} als ${qs(a)} + ${qp(neg(b))}. ${sgn(a) === sgn(neg(b)) ? M_SAME : M_LARGER}`),
        ))],
        `${opS(a, "−", b, "int")}: Schreibe ${qs(b)} zuerst als Gegenzahl. Welches Vorzeichen hat dann die Summe?`,
        `${opS(a, "−", b, "int")} = ${qs(a)} + ${qp(neg(b))} = ${qs(r)}; von ${qs(a)} aus ${qs(abs(b))} nach ${b.n > 0 ? "links" : "rechts"}`,
      ), hintRetry: `Bei ${opS(a, "−", b, "int")}: Aus dem Minus vor ${qs(b)} wird ein Plus. Schreibe dann ${qs(a)} plus die Gegenzahl von ${qs(b)}.` }],
    };
  }
  if (level === 2) {
    const rows = distinctRows(rng, 2, () => {
      const a = rDec(rng, 0.1, 15, coin(rng, 0.75) ? 1 : 2);
      const b = rDec(rng, 0.1, 15, coin(rng, 0.75) ? 1 : 2, coin(rng, 0.6) ? -1 : 1);
      return { a, b };
    }, ({ a, b }) => qs(a) + qs(b));
    const reason = choiceM(rng, "Weil die subtrahierte Zahl negativ ist und ihre Gegenzahl addiert wird – das Ergebnis wächst.", ["Weil Subtrahieren immer kleiner macht.", "Weil man die Beträge addiert.", "Weil b dann positiv ist."], (o) => o === "Weil Subtrahieren immer kleiner macht." ? "Probiere 3 − (−4) = 7: Das Ergebnis ist größer als 3." : o === "Weil man die Beträge addiert." ? "Addiert werden die Beträge nur bei gleichen Vorzeichen, nicht generell." : "Subtrahiert wird die negative Zahl selbst; addiert wird ihre Gegenzahl.");
    return {
      steps: [{ ...step(
        "Berechne.",
        [...rows.map(({ a, b }) => text(ex(opI(a, "−", b), " = ", gq(sub(a, b), "dec", subMistakes(a, b, "dec"))))), text("Warum kann a − b größer als a sein?"), reason],
        `Bei ${opS(rows[0].a, "−", rows[0].b)}: Wie lautet die Addition mit der Gegenzahl von ${qs(rows[0].b)}?`,
        rows.map(({ a, b }) => `${opS(a, "−", b)} = ${qs(a)} + ${qp(neg(b))} = ${qs(sub(a, b))}; von ${qs(a)} aus ${qs(abs(b))} nach ${b.n > 0 ? "links" : "rechts"}`).join(" | "),
      ), hintRetry: `Die Gegenzahl von ${qs(rows[0].b)} ist ${qs(neg(rows[0].b))}. Aus ${opS(rows[0].a, "−", rows[0].b)} wird ${qs(rows[0].a)} + ${qp(neg(rows[0].b))}.` }],
    };
  }
  const { a, b, r } = retry(() => {
    const dens = pick(rng, DENS);
    const a = rFrac(rng, dens, undefined, coin(rng, 0.25) ? 2 : 1);
    const b = rFrac(rng, dens);
    const r = sub(a, b);
    return a.d === b.d || isInt(r) || r.d > 24 || r.n === 0 ? null : { a, b, r };
  });
  return {
    steps: [{ ...step(
      "Berechne. Kürze das Ergebnis vollständig.",
      [text(ex(opI(a, "−", b, "frac"), " = ", gq(r, "frac", [...subMistakes(a, b, "frac"), qm(Q(a.n - b.n, a.d + b.d), M_FRAC_ADD)])))],
      `Mache die Brüche mit den Nennern ${a.d} und ${b.d} gleichnamig. Welche Zahl addierst du dann?`,
      `${opS(a, "−", b, "frac")} = ${qs(a, "frac")} + ${qp(neg(b), "frac")} = ${qs(r, "frac")}`,
    ), hintRetry: `Bilde zuerst die Gegenzahl des zweiten Bruchs. Mache dann beide Brüche mit den Nennern ${a.d} und ${b.d} gleichnamig.` }],
  };
}

// rat-sub-einsetzen -----------------------------------------------------------------

interface Expr2 { label: string; f: (a: Q, b: Q, c: Q) => Q; plain: (a: Q, b: Q, c: Q, sty: Sty) => string }

const EXPR_AB: Expr2[] = [
  { label: "a − b", f: (a, b) => sub(a, b), plain: (a, b, _c, y) => `${qs(a, y)} − ${qp(b, y)}` },
  { label: "b − a", f: (a, b) => sub(b, a), plain: (a, b, _c, y) => `${qs(b, y)} − ${qp(a, y)}` },
  { label: "a − (−b)", f: (a, b) => add(a, b), plain: (a, b, _c, y) => `${qs(a, y)} − ${qp(neg(b), y)}` },
  { label: "−a − b", f: (a, b) => sub(neg(a), b), plain: (a, b, _c, y) => `${qs(neg(a), y)} − ${qp(b, y)}` },
];

const EXPR_ABC: Expr2[] = [
  { label: "a − b − c", f: (a, b, c) => sub(sub(a, b), c), plain: (a, b, c, y) => `${qs(a, y)} − ${qp(b, y)} − ${qp(c, y)}` },
  { label: "a − (b − c)", f: (a, b, c) => sub(a, sub(b, c)), plain: (a, b, c, y) => `${qs(a, y)} − (${qs(b, y)} − ${qp(c, y)})` },
  { label: "−a + b − c", f: (a, b, c) => sub(add(neg(a), b), c), plain: (a, b, c, y) => `${qs(neg(a), y)} + ${qp(b, y)} − ${qp(c, y)}` },
  { label: "c − a − b", f: (a, b, c) => sub(sub(c, a), b), plain: (a, b, c, y) => `${qs(c, y)} − ${qp(a, y)} − ${qp(b, y)}` },
  { label: "b − (a + c)", f: (a, b, c) => sub(b, add(a, c)), plain: (a, b, c, y) => `${qs(b, y)} − (${qs(a, y)} + ${qp(c, y)})` },
];

function einsetzenRetry(label: string, a: Q, b: Q, c: Q, sty: Sty): string {
  switch (label) {
    case "a − b":
      return `Schreibe ${qs(a, sty)} − ${qp(b, sty)} als ${qs(a, sty)} + ${qp(neg(b), sty)}. Rechne dann die Summe aus.`;
    case "b − a":
      return `Schreibe ${qs(b, sty)} − ${qp(a, sty)} als ${qs(b, sty)} + ${qp(neg(a), sty)}. Rechne dann die Summe aus.`;
    case "a − (−b)":
      return `Schreibe ${qs(a, sty)} − ${qp(neg(b), sty)} als ${qs(a, sty)} + ${qp(b, sty)}. Rechne dann die Summe aus.`;
    case "−a − b":
      return `Schreibe ${qs(neg(a), sty)} − ${qp(b, sty)} als ${qs(neg(a), sty)} + ${qp(neg(b), sty)}. Rechne dann die Summe aus.`;
    case "a − b − c":
      return `Schreibe zuerst ${qs(a, sty)} − ${qp(b, sty)} als ${qs(a, sty)} + ${qp(neg(b), sty)}. Verrechne dann c = ${qs(c, sty)}.`;
    case "a − (b − c)":
      return `Beginne in der Klammer: ${qs(b, sty)} − ${qp(c, sty)} = ${qs(b, sty)} + ${qp(neg(c), sty)}. Verrechne das Ergebnis dann mit a.`;
    case "−a + b − c":
      return `Rechne zuerst ${qs(neg(a), sty)} + ${qp(b, sty)} = ${qs(add(neg(a), b), sty)}. Ziehe dann c = ${qs(c, sty)} ab.`;
    case "c − a − b":
      return `Schreibe zuerst ${qs(c, sty)} − ${qp(a, sty)} als ${qs(c, sty)} + ${qp(neg(a), sty)}. Verrechne dann b = ${qs(b, sty)}.`;
    case "b − (a + c)":
      return `Addiere zuerst in der Klammer: ${qs(a, sty)} + ${qp(c, sty)} = ${qs(add(a, c), sty)}. Ziehe die Summe dann von b ab.`;
    default:
      return `${qs(a, sty)}, ${qs(b, sty)}, ${qs(c, sty)}: Beginne mit der ersten Subtraktion.`;
  }
}

function subEinsetzen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const vals = retry(() => {
      const dens = pick(rng, [[2, 3, 6], [2, 4, 8], [3, 4, 12], [2, 5, 10], [2, 3, 4, 6, 12]]);
      const [a, b, c] = [rFrac(rng, dens), rFrac(rng, dens), rFrac(rng, dens)];
      if (new Set([a, b, c].map((x) => qs(x))).size !== 3) return null;
      if ([a, b, c].every((x) => x.n > 0) || [a, b, c].every((x) => x.n < 0)) return null;
      const exprs = sample(rng, EXPR_ABC, 3);
      if (exprs.some((e) => { const r = e.f(a, b, c); return r.n === 0 || r.d > 24; })) return null;
      return { a, b, c, exprs };
    });
    const { a, b, c, exprs } = vals;
    return {
      intro: [text(ex("a = ", qi(a, "frac"), ", b = ", qi(b, "frac"), ", c = ", qi(c, "frac")))],
      // Pro Ausdruck ein Schritt mit Termwert-Kette (Bruchrechnung exakt, am Ende vollständig gekürzt)
      steps: exprs.map((e, i) => ({
        ...evalStepFull(e.label, { a, b, c }, {
          index: i,
          hint: `Setze a = ${qs(a, "frac")}, b = ${qs(b, "frac")} und c = ${qs(c, "frac")} in ${e.label} ein. Welche Zahl wird zuerst zur Gegenzahl?`,
          explanation: `${e.label} = ${e.plain(a, b, c, "frac")} = ${qs(e.f(a, b, c), "frac")}`,
        }),
        hintRetry: einsetzenRetry(e.label, a, b, c, "frac"),
      })),
    };
  }
  const exprs = level === 1 ? EXPR_AB.slice(0, 2) : EXPR_AB;
  const sty: Sty = level === 1 ? "int" : "dec";
  const rows = distinctRows(rng, 2, () => {
    const a = level === 1 ? rInt(rng, 1, 15) : rDec(rng, 0.1, 9.9, 1);
    const b = level === 1 ? rInt(rng, 1, 15) : rDec(rng, 0.1, 9.9, 1);
    if (a.n > 0 && b.n > 0) return { a: neg(a), b };
    return eq(a, b) ? { a, b: neg(b) } : { a, b };
  }, ({ a, b }) => qs(a) + qs(b));
  if (level === 2) {
    // Stufe 2 (Dezimalzahlen): je Zahlenpaar zwei der vier Ausdrücke, ein Schritt mit Termwert-Kette je Wert
    const picks = rows.flatMap((row) => sample(rng, exprs, 2).map((e) => ({ ...row, e })));
    return {
      steps: picks.map(({ a, b, e }, i) => ({
        ...evalStepFull(e.label, { a: qs(a, sty), b: qs(b, sty) }, {
          index: i,
          hint: `Setze a = ${qs(a, sty)} und b = ${qs(b, sty)} in ${e.label} ein. Beginne mit der Klammer um b.`,
          explanation: `a = ${qs(a, sty)}, b = ${qs(b, sty)}: ${e.plain(a, b, a, sty)} = ${qs(e.f(a, b, a), sty)}`,
        }),
        hintRetry: einsetzenRetry(e.label, a, b, a, sty),
      })),
    };
  }
  return {
    steps: [{ ...step(
      "Setze a und b ein und fülle die Tabelle aus.",
      [table(["a", "b", ...exprs.map((e) => e.label)], rows.map(({ a, b }) => [
        [qs(a, sty)], [qs(b, sty)],
        ...exprs.map((e) => {
          const r = e.f(a, b, a);
          const ms: QMistake[] = [qm(neg(r), "Setze die Zahlen mit ihrem Vorzeichen in Klammern ein.")];
          if (e.label === "a − b" || e.label === "b − a") ms.push(qm(add(a, b), "Subtrahieren heißt: die Gegenzahl addieren."));
          return gq(r, sty, ms);
        }),
      ]))],
      `Bei a = ${qs(rows[0].a, sty)} und b = ${qs(rows[0].b, sty)}: Setze beide Zahlen mit Klammern ein. Welches Vorzeichen hat b?`,
      rows.flatMap(({ a, b }) => exprs.map((e) => `a = ${qs(a, sty)}, b = ${qs(b, sty)}: ${e.plain(a, b, a, sty)} = ${qs(e.f(a, b, a), sty)}`)).join("; "),
    ), hintRetry: `Erste Zeile: ${qp(rows[0].a, sty)} − ${qp(rows[0].b, sty)}. Bilde dann die Gegenzahl von ${qs(rows[0].b, sty)}.` }],
  };
}

// rat-sub-luecke ----------------------------------------------------------------------

function subLuecke(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const rows = distinctRows(rng, 2, () => {
      const a = rInt(rng, 1, 15);
      const x = rInt(rng, 1, 15);
      const minuend = coin(rng, 0.5);
      return { a, x, minuend, c: minuend ? sub(x, a) : sub(a, x) };
    }, ({ a, x, minuend }) => qs(a) + qs(x) + minuend);
    const first = rows[0];
    const firstEq = first.minuend ? `x − ${qp(first.a)} = ${qs(first.c)}` : `${qs(first.a)} − x = ${qs(first.c)}`;
    return {
      steps: [{ ...step(
        "Welche Zahl x passt? Wähle ihr Vorzeichen und trage ihren Betrag ein.",
        [table(["Gleichung", "Vorzeichen von x", "Betrag von x"], rows.map(({ a, x, minuend, c }) => {
          const [s, m] = signMag(x, "int", [], `Rechne rückwärts: ${minuend ? `x = ${qs(c)} + ${qp(a)}` : `x = ${qs(a)} − ${qp(c)}`}.`);
          return [[minuend ? `x − ${qp(a)} = ${qs(c)}` : `${qs(a)} − x = ${qs(c)}`], [s], [m]];
        }))],
        `Bei ${firstEq}: Mit welcher Umkehraufgabe bekommst du x?`,
        rows.map(({ a, x, minuend, c }) => (minuend ? `x = ${qs(c)} + ${qp(a)} = ${qs(x)}` : `x = ${qs(a)} − ${qp(c)} = ${qs(x)}`)).join(" | "),
      ), hintRetry: `Erste Gleichung rückwärts: ${first.minuend ? `Addiere ${qs(first.c)} und ${qp(first.a)}` : `Ziehe ${qp(first.c)} von ${qs(first.a)} ab`}. Setze dann die beiden Zahlen zusammen.` }],
    };
  }
  if (level === 2) {
    const rows = distinctRows(rng, 2, () => {
      const a = rDec(rng, 0.1, 12, 1);
      const x = rDec(rng, 0.1, 12, 1);
      const minuend = coin(rng, 0.4);
      return { a, x, minuend, c: minuend ? sub(x, a) : sub(a, x) };
    }, ({ a, x, minuend }) => qs(a) + qs(x) + minuend);
    return {
      steps: [{ ...step(
        "Ergänze die fehlende Zahl.",
        rows.map(({ a, x, minuend, c }) => {
          if (minuend) {
            return text(ex(gq(x, "dec", [qm(sub(c, a), "Rückwärts: Zur Differenz wird die abgezogene Zahl addiert.")]), ` − ${qp(a)} = ${qs(c)}`));
          }
          return text(ex(`${qs(a)} − (`, gq(x, "dec", [qm(add(a, c), `Rechne ${qs(a)} − ${qp(c)}.`), qm(sub(c, a), `Rechne ${qs(a)} − ${qp(c)}, nicht umgekehrt.`)]), `) = ${qs(c)}`));
        }),
        rows[0].minuend
          ? `In der ersten Zeile wird ${qp(rows[0].a)} abgezogen. Welche Rechnung macht das Abziehen rückgängig?`
          : `In der ersten Zeile geht es von ${qs(rows[0].a)} zu ${qs(rows[0].c)}. Mit welcher Rechnung aus diesen zwei Zahlen findest du die abgezogene Zahl?`,
        rows.map(({ a, x, minuend, c }) => (minuend ? `${qs(c)} + ${qp(a)} = ${qs(x)}` : `${qs(a)} − ${qp(c)} = ${qs(x)}`)).join(" | "),
      ), hintRetry: rows[0].minuend ? `Erste Zeile rückwärts: Addiere ${qs(rows[0].c)} und ${qp(rows[0].a)}.` : `Erste Zeile: Ziehe ${qp(rows[0].c)} von ${qs(rows[0].a)} ab.` }],
    };
  }
  // Stufe 3: Vorzeichen in mehreren Klammern
  const line = (k: number) => retry(() => {
    const first = Q(randInt(rng, 2, 60) * (coin(rng, 0.3) ? -1 : 1));
    const mags = sample(rng, Array.from({ length: 38 }, (_, i) => i + 2), k).map((m) => Q(m));
    const ops = mags.map(() => (coin(rng, 0.65) ? "−" : "+"));
    const signs = mags.map(() => (coin(rng) ? 1 : -1));
    const value = (sg: number[]) => mags.reduce((acc, m, i) => (ops[i] === "−" ? sub(acc, Q(sg[i] * m.n)) : add(acc, Q(sg[i] * m.n))), first);
    const target = value(signs);
    let hits = 0;
    for (let mask = 0; mask < 2 ** k; mask++) {
      const sg = mags.map((_, i) => ((mask >> i) & 1 ? -1 : 1));
      if (eq(value(sg), target)) hits++;
    }
    if (hits !== 1 || !ops.includes("−")) return null;
    return { first, mags, ops, signs, target };
  });
  const lines = [line(2), line(3)];
  return {
    steps: [{ ...step(
      "Setze die fehlenden Vorzeichen in die Klammern ein.",
      lines.map(({ first, mags, ops, signs, target }) => text(ex(
        qs(first),
        ...mags.map((m, i): Inline[] => [` ${ops[i]} (`, sel(SIGNS, signs[i] < 0 ? 1 : 0), `${qs(m)})`]),
        ` = ${qs(target)}`,
      ))),
      `Bei ${qs(lines[0].first)} und der Zielzahl ${qs(lines[0].target)}: Probiere die erste Klammer mit Plus und mit Minus.`,
      lines.map(({ first, mags, ops, signs, target }) => `${qs(first)}${mags.map((m, i) => ` ${ops[i]} ${qpp(Q(signs[i] * m.n))}`).join("")} = ${qs(target)}`).join(" | "),
    ), hintRetry: `Rechne rückwärts: ${qs(lines[0].target)} − ${qp(lines[0].first)} = ${qs(sub(lines[0].target, lines[0].first))}. Diesen Wert müssen die beiden Klammern zusammen ergeben.` }],
  };
}

// rat-sub-betrag -----------------------------------------------------------------------

interface BetragTerm { show: string; value: Q; ms: QMistake[]; how: string; retry: string }

const bars = (s: string) => `|${s}|`;

function subBetrag(level: Level, rng: Rng): Draft {
  const make = (): BetragTerm => {
    const m = () => Q(randInt(rng, 2, 20));
    if (level === 1) {
      const a = m();
      const b = m();
      const kind = randInt(rng, 0, 3);
      if (kind === 0) return { show: `${bars(qs(neg(a)))} − ${qs(b)}`, value: sub(a, b), ms: [qm(sub(neg(a), b), "Der Betrag von " + qs(neg(a)) + " ist " + qs(a) + ".")], how: `${qs(a)} − ${qs(b)}`, retry: `|${qs(neg(a))}| = ${qs(a)}. Ziehe dann ${qs(b)} ab.` };
      if (kind === 1) return { show: `−${bars(qs(neg(a)))}`, value: neg(a), ms: [qm(a, "Der Betrag ist " + qs(a) + ", das Minus davor bleibt stehen.")], how: `−${qs(a)}`, retry: `|${qs(neg(a))}| = ${qs(a)}. Das Minus davor bleibt stehen.` };
      if (kind === 2) return { show: `${qs(b)} − ${bars(qs(neg(a)))}`, value: sub(b, a), ms: [qm(add(b, a), "Erst den Betrag bilden: " + bars(qs(neg(a))) + " = " + qs(a) + ". Dann subtrahieren.")], how: `${qs(b)} − ${qs(a)}`, retry: `|${qs(neg(a))}| = ${qs(a)}. Ziehe den Betrag dann von ${qs(b)} ab.` };
      return { show: `−${bars(qs(a))} + ${qs(b)}`, value: add(neg(a), b), ms: [qm(add(a, b), "Das Minus vor dem Betrag bleibt stehen: −" + bars(qs(a)) + " = −" + qs(a) + ".")], how: `−${qs(a)} + ${qs(b)}`, retry: `|${qs(a)}| = ${qs(a)}. Das Minus davor bleibt stehen, dann addierst du ${qs(b)}.` };
    }
    const x = rInt(rng, 2, 20);
    const y = rInt(rng, 2, 20);
    const inner = sub(x, y);
    if (level === 2) {
      const outerMinus = coin(rng, 0.3);
      const v = outerMinus ? neg(abs(inner)) : abs(inner);
      return {
        show: `${outerMinus ? "−" : ""}${bars(opS(x, "−", y, "int"))}`,
        value: v,
        ms: [
          qm(outerMinus ? abs(inner) : neg(abs(inner)), outerMinus ? "Das Minus vor dem Betrag bleibt stehen." : "Ein Betrag ist nie negativ."),
          qm(outerMinus ? neg(abs(sub(abs(x), abs(y)))) : abs(sub(abs(x), abs(y))), "Rechne zuerst innerhalb der Betragsstriche – mit den Vorzeichen."),
        ],
        how: `${outerMinus ? "−" : ""}${bars(qs(inner))} = ${qs(v)}`,
        retry: `Rechne zuerst ${opS(x, "−", y, "int")}. Nimm davon dann den Betrag${outerMinus ? ", das Minus davor bleibt stehen" : ""}.`,
      };
    }
    // Stufe 3
    const kind = randInt(rng, 0, 2);
    if (kind === 0) {
      const a = m();
      const b = rInt(rng, 2, 20);
      return { show: `−${bars(qs(a))} − ${bars(qs(b))}`, value: sub(neg(a), abs(b)), ms: [qm(sub(a, b), "Bilde zuerst die Beträge: Vor beiden Beträgen steht ein Minus – die Beträge werden addiert, nicht subtrahiert."), qm(add(a, abs(b)), "Das Minus vor dem ersten Betrag bleibt stehen.")], how: `−${qs(a)} − ${qs(abs(b))}`, retry: `|${qs(a)}| = ${qs(a)} und |${qs(b)}| = ${qs(b)}. Vor beiden Beträgen steht ein Minus.` };
    }
    const z = rInt(rng, 2, 15);
    const w = rInt(rng, 2, 15);
    const inner2 = sub(z, w);
    if (kind === 1) {
      return {
        show: `${bars(opS(x, "−", y, "int"))} − ${bars(opS(z, "−", w, "int"))}`,
        value: sub(abs(inner), abs(inner2)),
        ms: [qm(sub(inner, inner2), "Nimm von beiden Differenzen den Betrag, bevor du subtrahierst.")],
        how: `${bars(qs(inner))} − ${bars(qs(inner2))} = ${qs(abs(inner))} − ${qs(abs(inner2))}`,
        retry: `Nimm zuerst von ${bars(opS(x, "−", y, "int"))} und von ${bars(opS(z, "−", w, "int"))} den Betrag. Ziehe dann die beiden Beträge voneinander ab.`,
      };
    }
    return {
      show: `−${bars(opS(x, "−", y, "int"))} + ${bars(qs(z))}`,
      value: add(neg(abs(inner)), abs(z)),
      ms: [qm(add(abs(inner), abs(z)), "Das Minus vor dem ersten Betrag bleibt stehen."), qm(add(neg(inner), abs(z)), "Nimm zuerst den Betrag der Differenz.")],
      how: `−${bars(qs(inner))} + ${qs(abs(z))} = −${qs(abs(inner))} + ${qs(abs(z))}`,
      retry: `Nimm zuerst von ${bars(opS(x, "−", y, "int"))} den Betrag. Das Minus davor bleibt stehen, dann addierst du ${qs(abs(z))}.`,
    };
  };
  const rows = distinctRows(rng, level === 3 ? 2 : 3, make, (t) => t.show);
  const firstBar = rows[0].show.match(/\|([^|]*)\|/)?.[1] ?? "";
  const firstNeg = rows[0].show.startsWith("−");
  return {
    steps: [{ ...step(
      "Berechne.",
      rows.map((t) => text(ex(`${t.show} = `, gq(t.value, "int", t.ms)))),
      level === 1
        ? `In ${rows[0].show} steht ein Betrag. Wie groß ist der Abstand der Zahl in den Strichen zur 0?`
        : `In ${rows[0].show}: Bilde zuerst den Betrag von ${firstBar}.${firstNeg ? " Was bleibt vom Minus davor stehen?" : ""}`,
      rows.map((t) => (t.how === qs(t.value) || t.how.endsWith(" = " + qs(t.value)) ? `${t.show} = ${t.how}` : `${t.show} = ${t.how} = ${qs(t.value)}`)).join(";  "),
    ), hintRetry: rows[0].retry }],
  };
}

// rat-sub-fehler ------------------------------------------------------------------------

const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Ella", "Noah", "Aylin", "Ben", "Lina", "Emil"];

/**
 * Antwortoption = Urteil + Kernaussage + Rechenweg; alle Optionen gleich aufgebaut, die Kernaussage gibt es in vier
 * Formulierungen (Wer / Man / Hier / Beim), die für richtige und falsche Optionen gleich zufällig gewählt werden.
 * Jede falsche Option ist für alle Zahlen (a, b > 0) sicher falsch.
 */
interface SubOpt { v: "Richtig" | "Falsch"; h: [string, string, string, string]; t: string }
interface SubClaim { expr: string; value: Q; claim: string; correct: SubOpt; wrong: SubOpt[] }
const O = (v: SubOpt["v"], h: SubOpt["h"], t: string): SubOpt => ({ v, h, t });

/** Optionen, die immer gleiche Kernaussagen mit anderer Zahl haben */
function subScenario(scenario: number, a: Q, b: Q): SubClaim {
  const x = neg(a);
  const y = neg(b);
  const plusBoth = (v: SubOpt["v"]) => O(v, ["Wer zwei Minuszeichen sieht, rechnet einfach Plus.", "Man rechnet bei zwei Minuszeichen einfach Plus.", "Hier stehen zwei Minuszeichen, also rechnet man Plus.", "Beim Rechnen mit zwei Minuszeichen kommt einfach Plus."], `Also ${qs(a)} + ${qs(b)} = ${qs(add(a, b))}.`);
  const sumBeträge = (v: SubOpt["v"], t: string) => O(v, ["Wer subtrahiert, addiert die Beträge der beiden Zahlen.", "Man addiert die Beträge der beiden Zahlen.", "Hier addiert man die Beträge der beiden Zahlen.", "Beim Subtrahieren addiert man die Beträge der beiden Zahlen."], t);
  if (scenario === 0) {
    const expr = `${qs(x)} − ${qp(y)}`;
    return {
      expr, value: sub(x, y),
      claim: `${expr} = ${qs(add(x, y))}, weil Minus und Minus zusammen Minus bleibt.`,
      correct: O("Falsch", [`Wer ${qs(y)} subtrahiert, addiert die Gegenzahl ${qs(b)}.`, `Man addiert die Gegenzahl ${qs(b)}, denn ${qs(y)} wird subtrahiert.`, `Hier wird ${qs(y)} subtrahiert, also addiert man ${qs(b)}.`, `Beim Subtrahieren von ${qs(y)} addiert man die Gegenzahl ${qs(b)}.`], `Also ${qs(x)} + ${qs(b)} = ${qs(sub(x, y))}.`),
      wrong: [
        O("Richtig", ["Wer subtrahiert, bekommt immer ein kleineres Ergebnis.", "Man bekommt beim Subtrahieren immer ein kleineres Ergebnis.", "Hier wird subtrahiert, also wird das Ergebnis kleiner.", "Beim Subtrahieren wird das Ergebnis immer kleiner."], `Also liegt ${expr} unter ${qs(x)}.`),
        plusBoth("Falsch"),
        O("Richtig", ["Wer subtrahiert, addiert die Beträge und behält das Minus.", "Man addiert die Beträge und behält das Minus.", "Hier addiert man die Beträge und behält das Minus.", "Beim Subtrahieren addiert man die Beträge und behält das Minus."], `Also ${qs(neg(add(a, b)))}.`),
      ],
    };
  }
  if (scenario === 1) {
    const expr = `${qs(a)} − ${qp(y)}`;
    return {
      expr, value: add(a, b),
      claim: `${expr} ist kleiner als ${qs(a)}, weil Subtrahieren eine Zahl immer kleiner macht.`,
      correct: O("Falsch", ["Wer eine negative Zahl subtrahiert, addiert ihre Gegenzahl.", `Man addiert die Gegenzahl von ${qs(y)}.`, "Hier wird eine negative Zahl subtrahiert, also addiert man ihre Gegenzahl.", "Beim Subtrahieren einer negativen Zahl addiert man ihre Gegenzahl."], `Also ${qs(a)} + ${qs(b)} = ${qs(add(a, b))}, das ist größer als ${qs(a)}.`),
      wrong: [
        O("Richtig", ["Wer Minus rechnet, hat danach immer weniger.", "Man hat bei Minus immer weniger als vorher.", "Hier steht ein Minus, also wird es weniger.", "Beim Minusrechnen wird es immer weniger."], `Also ist ${expr} kleiner als ${qs(a)}.`),
        O("Falsch", ["Wer subtrahiert, zieht die kleinere Zahl von der größeren ab.", "Man zieht einfach die kleinere Zahl von der größeren ab.", "Hier zieht man einfach die kleinere Zahl von der größeren ab.", "Beim Subtrahieren zieht man einfach die kleinere Zahl von der größeren ab."], `Also ist das Ergebnis ${qs(abs(sub(a, b)))}.`),
        O("Richtig", ["Wer subtrahiert, macht jede Zahl kleiner.", "Man macht beim Subtrahieren jede Zahl kleiner.", "Hier wird subtrahiert, also wird die Zahl kleiner.", "Beim Subtrahieren wird jede Zahl kleiner."], `Denn ${expr} = ${qs(sub(a, b))}, das ist kleiner als ${qs(a)}.`),
      ],
    };
  }
  if (scenario === 2) {
    const expr = `${qs(x)} − ${qs(b)}`;
    return {
      expr, value: sub(x, b),
      claim: `${expr} = ${qs(add(a, b))}, weil zwei Minuszeichen Plus ergeben.`,
      correct: O("Falsch", [`Wer die positive Zahl ${qs(b)} subtrahiert, geht nach links.`, `Man geht nach links, denn die positive Zahl ${qs(b)} wird subtrahiert.`, `Hier wird die positive Zahl ${qs(b)} subtrahiert, also geht man nach links.`, `Beim Subtrahieren der positiven Zahl ${qs(b)} geht man nach links.`], `Also ${qs(x)} − ${qs(b)} = ${qs(sub(x, b))}.`),
      wrong: [
        plusBoth("Richtig"),
        O("Falsch", ["Wer subtrahiert, zieht die Beträge voneinander ab.", "Man zieht die Beträge voneinander ab.", "Hier zieht man die Beträge voneinander ab.", "Beim Subtrahieren zieht man die Beträge voneinander ab."], `Also ${expr} = ${qs(sub(b, a))}, denn man rechnet ${qs(b)} − ${qs(a)}.`),
        sumBeträge("Richtig", `Denn ${qs(a)} + ${qs(b)} = ${qs(add(a, b))}.`),
      ],
    };
  }
  if (scenario === 3) {
    const expr = `${qs(x)} − ${qp(y)}`;
    const value = sub(x, y);
    return {
      expr, value,
      claim: `${expr} = ${qs(value)}, weil man die Gegenzahl ${qs(b)} addiert.`,
      correct: O("Richtig", [`Wer ${qs(y)} subtrahiert, addiert die Gegenzahl ${qs(b)}.`, `Man addiert die Gegenzahl ${qs(b)}, denn ${qs(y)} wird subtrahiert.`, `Hier wird ${qs(y)} subtrahiert, also addiert man ${qs(b)}.`, `Beim Subtrahieren von ${qs(y)} addiert man die Gegenzahl ${qs(b)}.`], `Also ${qs(x)} + ${qs(b)} = ${qs(value)}.`),
      wrong: [
        sumBeträge("Richtig", `Also ${qs(neg(add(a, b)))}.`),
        plusBoth("Falsch"),
        O("Falsch", [`Wer subtrahiert, bekommt ein Ergebnis unter ${qs(x)}.`, `Man bekommt beim Subtrahieren ein Ergebnis unter ${qs(x)}.`, `Hier wird subtrahiert, also liegt das Ergebnis unter ${qs(x)}.`, `Beim Subtrahieren liegt das Ergebnis unter ${qs(x)}.`], "Denn es wird subtrahiert."),
      ],
    };
  }
  const yy = add(a, b);
  const expr = `${qs(a)} − ${qs(yy)}`;
  return {
    expr, value: sub(a, yy),
    claim: `${expr} = ${qs(b)}, weil man immer die kleinere von der größeren Zahl abzieht.`,
    correct: O("Falsch", ["Wer hier subtrahiert, zieht die größere Zahl ab.", "Man zieht hier die größere Zahl ab.", "Hier wird die größere Zahl abgezogen.", "Beim Subtrahieren wird hier die größere Zahl abgezogen."], `Also ${qs(a)} − ${qs(yy)} = ${qs(sub(a, yy))}.`),
    wrong: [
      O("Richtig", ["Wer subtrahiert, zieht immer die kleinere Zahl von der größeren ab.", "Man zieht immer die kleinere von der größeren Zahl ab.", "Hier zieht man die kleinere von der größeren Zahl ab.", "Beim Subtrahieren zieht man immer die kleinere von der größeren Zahl ab."], `Also ${qs(yy)} − ${qs(a)} = ${qs(b)}.`),
      O("Richtig", ["Wer subtrahiert, bekommt nie ein negatives Ergebnis.", "Man bekommt beim Subtrahieren nie ein negatives Ergebnis.", "Hier wird subtrahiert, also ist das Ergebnis nicht negativ.", "Beim Subtrahieren ist das Ergebnis nie negativ."], `Also ${expr} = ${qs(b)}.`),
      O("Falsch", ["Wer hier subtrahiert, addiert einfach die beiden Zahlen.", "Man addiert hier einfach die beiden Zahlen.", "Hier addiert man einfach die beiden Zahlen.", "Beim Subtrahieren addiert man hier einfach die beiden Zahlen."], `Denn ${qs(a)} + ${qs(yy)} = ${qs(add(a, yy))}.`),
    ],
  };
}

const SUB_RULE_NEG = "Beim Subtrahieren einer negativen Zahl addiert man ihre Gegenzahl.";
const SUB_RULE_POS = "Beim Subtrahieren einer positiven Zahl geht man nach links.";
const SUB_RULE_BIGGER = "Beim Subtrahieren einer größeren Zahl von einer kleineren wird es negativ.";
/** Fehlvorstellungen im gleichen Bau wie die Regeln (bedingt, ohne „immer“); jede ist für rationale Zahlen falsch. Gruppe = Bedingung */
const SUB_MYTHS: { s: string; g: "neg" | "pos" | "big" }[] = [
  { s: "Beim Subtrahieren einer negativen Zahl zieht man ihren Betrag ab.", g: "neg" },
  { s: "Beim Subtrahieren einer negativen Zahl wird das Ergebnis kleiner.", g: "neg" },
  { s: "Beim Subtrahieren einer negativen Zahl nimmt man von beiden Zahlen die Gegenzahl.", g: "neg" },
  { s: "Beim Subtrahieren zweier negativer Zahlen wird das Ergebnis negativ.", g: "neg" },
  { s: "Beim Subtrahieren einer positiven Zahl geht man nach rechts.", g: "pos" },
  { s: "Beim Subtrahieren einer positiven Zahl addiert man die Beträge.", g: "pos" },
  { s: "Beim Subtrahieren einer größeren Zahl von einer kleineren tauscht man die Zahlen.", g: "big" },
  { s: "Beim Subtrahieren einer größeren Zahl von einer kleineren wird es positiv.", g: "big" },
];

/** drei Ablenker: die Begründung der falschen Behauptung (echo), dazu bevorzugt Fehlvorstellungen mit derselben Bedingung wie die Regel */
function subMyths(rng: Rng, group: "neg" | "pos" | "big", echo?: number): string[] {
  const out: string[] = echo === undefined ? [] : [SUB_MYTHS[echo].s];
  const same = shuffle(rng, SUB_MYTHS.filter((m) => m.g === group && !out.includes(m.s)));
  const other = shuffle(rng, SUB_MYTHS.filter((m) => m.g !== group && !out.includes(m.s)));
  const nSame = Math.min(same.length, randInt(rng, 1, 2));
  return [...out, ...same.slice(0, nSame).map((m) => m.s), ...other.map((m) => m.s)].slice(0, 3);
}

/** gezielte Widerlegung jeder Fehlvorstellung aus SUB_MYTHS */
const MYTH_REFUTE: Record<string, string> = {
  "Beim Subtrahieren einer negativen Zahl zieht man ihren Betrag ab.": "Subtrahiert man eine negative Zahl, addiert man ihre Gegenzahl.",
  "Beim Subtrahieren einer negativen Zahl wird das Ergebnis kleiner.": "−2 − (−6) = 4: Das Ergebnis wird größer.",
  "Beim Subtrahieren einer negativen Zahl nimmt man von beiden Zahlen die Gegenzahl.": "Nur die subtrahierte Zahl wird zur Gegenzahl.",
  "Beim Subtrahieren zweier negativer Zahlen wird das Ergebnis negativ.": "−3 − (−5) = 2: Das Ergebnis kann positiv sein.",
  "Beim Subtrahieren einer positiven Zahl geht man nach rechts.": "Eine positive Zahl subtrahieren heißt: nach links gehen.",
  "Beim Subtrahieren einer positiven Zahl addiert man die Beträge.": "7 − 4 = 3: Der Betrag der subtrahierten Zahl wird abgezogen.",
  "Beim Subtrahieren einer größeren Zahl von einer kleineren tauscht man die Zahlen.": "3 − 7 = −4: Die Reihenfolge der Zahlen bleibt.",
  "Beim Subtrahieren einer größeren Zahl von einer kleineren wird es positiv.": "3 − 7 = −4: Das Ergebnis wird negativ.",
};

function subAsAddition(scenario: number, a: Q, b: Q): string {
  const x = neg(a), y = neg(b), yy = add(a, b);
  if (scenario === 1) return `${qs(a)} + ${qs(b)}`;
  if (scenario === 2) return `${qs(x)} + ${qp(y)}`;
  if (scenario === 4) return `${qs(a)} + ${qp(neg(yy))}`;
  return `${qs(x)} + ${qs(b)}`;
}

function subFehler(level: Level, rng: Rng): Draft {
  if (level === 3) {
    // drei Schritte: (1) stimmt die Behauptung? (2) welche allgemeine Regel entscheidet es? (3) ähnliches Beispiel rechnen.
    // Jede Behauptung gibt es mit und ohne Zahl in der Begründung; Ablenker in Schritt 2 im gleichen Bau wie die Regel.
    const name = pick(rng, NAMES);
    const scenario = coin(rng, 0.45) ? 3 : pick(rng, [0, 1, 2, 4]);
    const [a, b, a2, b2] = retry(() => {
      const v = Array.from({ length: 4 }, () => Q(randInt(rng, 2, 12)));
      return eq(v[0], v[2]) && eq(v[1], v[3]) ? null : v;
    });
    const c = subScenario(scenario, a, b);
    const x = neg(a), y = neg(b), yy = add(a, b);
    // [Behauptung, Index der Fehlvorstellung, die ihre Begründung wiedergibt]
    const forms: [string, number | undefined][] =
      scenario === 0 ? [[`${c.expr} = ${qs(add(x, y))}, weil Minus und Minus zusammen Minus bleibt.`, 3], [`${c.expr} = ${qs(add(x, y))}, weil man den Betrag ${qs(b)} abzieht.`, 0]]
      : scenario === 1 ? [[`${c.expr} ist kleiner als ${qs(a)}, weil Subtrahieren eine Zahl kleiner macht.`, 1], [`${c.expr} ist kleiner als ${qs(a)}, weil man ${qs(b)} wegnimmt.`, 0]]
      : scenario === 2 ? [[`${c.expr} = ${qs(yy)}, weil zwei Minuszeichen Plus ergeben.`, undefined], [`${c.expr} = ${qs(yy)}, weil man die Beträge ${qs(a)} und ${qs(b)} addiert.`, 5]]
      : scenario === 4 ? [[`${c.expr} = ${qs(b)}, weil man die kleinere von der größeren Zahl abzieht.`, 6], [`${c.expr} = ${qs(b)}, weil ${qs(yy)} − ${qs(a)} = ${qs(b)} ist.`, 6]]
      : [[`${c.expr} = ${qs(c.value)}, weil man die Gegenzahl ${qs(b)} addiert.`, undefined], [`${c.expr} = ${qs(c.value)}, weil Minus vor einer negativen Zahl zu Plus wird.`, undefined], [`${c.expr} = ${qs(c.value)}, weil ${qs(x)} + ${qs(b)} = ${qs(c.value)} ist.`, undefined]];
    const [claim, echo] = pick(rng, forms);
    const ok = scenario === 3;
    const [rule, group] = scenario === 2 ? [SUB_RULE_POS, "pos" as const] : scenario === 4 ? [SUB_RULE_BIGGER, "big" as const] : [SUB_RULE_NEG, "neg" as const];
    const c2 = subScenario(scenario, a2, b2);
    return {
      intro: [text(`${name} sagt: „${claim}“`)],
      steps: [
        { ...step(`Hat ${name} recht?`, [text(`${name}s Behauptung `, {
          ...sel(TF, ok ? 0 : 1),
          mistakes: [ok
            ? { option: 1, message: "Rechne die Aufgabe selbst nach: Eine negative Zahl zu subtrahieren heißt, ihre Gegenzahl zu addieren." }
            : { option: 0, message: `So stimmt es nicht: ${rule}` }],
        }, ".")], `Rechne ${c.expr} selbst aus und vergleiche mit der Behauptung von ${name}.`, `${c.expr} = ${qs(c.value)}, die Behauptung ${ok ? "stimmt" : "stimmt nicht"}.`),
          hintRetry: `Schreibe ${c.expr} als ${subAsAddition(scenario, a, b)}. Addiere dann die beiden Zahlen.` },
        step(`Welche Regel entscheidet, ob ${name} recht hat?`, [choiceM(rng, rule, subMyths(rng, group, echo), (o) => MYTH_REFUTE[o] ?? "Diese Regel gilt nicht für alle Zahlen – prüfe sie an einem Beispiel.")], `Nimm eine Regel und prüfe sie an ${c.expr} und an einem zweiten Beispiel. Welche gilt für alle Zahlen?`, rule),
        { ...step("Rechne ein ähnliches Beispiel richtig.", [text(ex(`${c2.expr} = `, gq(c2.value, "int", [qm(neg(c2.value), "Schreibe als Addition der Gegenzahl und achte auf das Vorzeichen.")])))], `Schreibe ${c2.expr} als Addition der Gegenzahl. Welche Zahl addierst du?`, `${c2.expr} = ${qs(c2.value)}`),
          hintRetry: `Schreibe ${c2.expr} als ${subAsAddition(scenario, a2, b2)}. Addiere dann die beiden Zahlen.` },
      ],
    };
  }
  const pattern = wrongPattern(rng);
  const why = new Map<Calc, string>();
  const retryMap = new Map<Calc, string>();
  const calcs = pattern.map((isWrong): Calc => {
    const sty: Sty = level === 2 && coin(rng, 0.4) ? "dec" : "int";
    const r = () => (sty === "int" ? rInt(rng, 1, 15) : rDec(rng, 0.1, 9.9, 1));
    const [a, b] = level === 1
      ? retry(() => { const a = r(); const b = r(); return sub(a, b).n === 0 || (a.n > 0 && b.n > 0) ? null : [a, b]; })
      : retry(() => { const a = r(); const b = neg(abs(r())); return eq(a, b) || add(a, b).n === 0 ? null : [a, b]; });
    const v = sub(a, b);
    const nb = neg(b);
    const rule = sgn(a) === sgn(nb) ? "Gleiche Vorzeichen: Beträge addieren." : "Verschiedene Vorzeichen: Beträge subtrahieren; das Ergebnis bekommt das Vorzeichen der Zahl mit dem größeren Betrag.";
    const c: Calc = { show: opI(a, "−", b, sty), plain: opS(a, "−", b, sty), right: v, shown: isWrong ? (level === 1 ? neg(v) : add(a, b)) : v, sty };
    why.set(c, level === 1 ? `Das Vorzeichen des Ergebnisses stimmt nicht. Subtrahieren heißt Gegenzahl addieren: ${opS(a, "+", nb, sty)}. ${rule}` : `Statt die Gegenzahl ${qp(nb, sty)} zu addieren, wurde ihr Betrag abgezogen. ${opS(a, "+", nb, sty)}. ${rule}`);
    retryMap.set(c, sgn(a) === sgn(nb)
      ? `Schreibe ${opS(a, "−", b, sty)} als ${qs(a, sty)} + ${qp(nb, sty)}. Addiere dann die beiden Beträge.`
      : `Schreibe ${opS(a, "−", b, sty)} als ${qs(a, sty)} + ${qp(nb, sty)}. Vergleiche dann die Beträge ${qs(abs(a), sty)} und ${qs(abs(nb), sty)}.`);
    return c;
  });
  const firstWrong = calcs.find((c) => !eq(c.right, c.shown)) ?? calcs[0];
  return checkAndCorrect(
    calcs,
    `Nimm ${calcs[0].plain}. Schreibe sie als Addition der Gegenzahl; welches Vorzeichen hat dann die Summe?`,
    level === 1
      ? `Bei ${firstWrong.plain}: Bilde die Gegenzahl und vergleiche die Vorzeichen beider Summanden.`
      : `Schreibe ${firstWrong.plain} als Addition der Gegenzahl. Welche Zahl steht dann hinter dem Plus?`,
    (c) => why.get(c) ?? "",
    retryMap.get(firstWrong) ?? (calcs[0] ? retryMap.get(calcs[0]) : undefined),
  );
}

// ===========================================================================
// 3.7 Multiplizieren und dividieren

const SIGN_WORDS = ["positiv", "negativ", "gleich 0"];
const negWord = (k: number) => (k === 1 ? "1 negativer Faktor" : `${k} negative Faktoren`);
const signIdx = (x: Q) => (x.n > 0 ? 0 : x.n < 0 ? 1 : 2);

function mulVorzeichen(level: Level, rng: Rng): Draft {
  interface Row { show: string; value: Q; negs: number; zero: boolean }
  const rows = distinctRows(rng, level === 3 ? 3 : 4, (): Row => {
    if (level === 1) {
      const zero = coin(rng, 0.1);
      const a = zero ? Q(0) : rInt(rng, 2, 12);
      const b = rInt(rng, 2, 12, !zero && a.n > 0 && coin(rng, 0.7) ? -1 : undefined);
      const [x, y] = coin(rng) ? [a, b] : [b, a];
      return { show: opS(x, "·", y, "int"), value: mul(x, y), negs: [x, y].filter((q) => q.n < 0).length, zero };
    }
    if (level === 2) {
      const zero = coin(rng, 0.1);
      const dvs = coin(rng, 0.5) ? rInt(rng, 2, 12) : rDec(rng, 0.2, 5, 1);
      const q = rInt(rng, 2, 12);
      const dvd = zero ? Q(0) : mul(dvs, q);
      return { show: opS(dvd, ":", dvs), value: zero ? Q(0) : q, negs: [dvd, dvs].filter((x) => x.n < 0).length, zero };
    }
    const n = randInt(rng, 5, 8);
    const zero = coin(rng, 0.25);
    const facs = Array.from({ length: n }, () => (coin(rng, 0.6) ? rInt(rng, 2, 9) : rDec(rng, 0.1, 4, 1)));
    if (zero) facs[randInt(rng, 1, n - 1)] = Q(0);
    const ops: string[] = facs.slice(1).map(() => (coin(rng, 0.2) ? ":" : "·"));
    ops.forEach((op, i) => { if (op === ":" && facs[i + 1].n === 0) ops[i] = "·"; });
    const show = facs.map((f, i) => (i === 0 ? qs(f) : ` ${ops[i - 1]} ${qp(f)}`)).join("");
    const negs = facs.filter((f) => f.n < 0).length;
    return { show, value: zero ? Q(0) : Q(negs % 2 ? -1 : 1), negs, zero };
  }, (r) => r.show);
  if (level === 3 && rows.every((r) => signIdx(r.value) === signIdx(rows[0].value))) return mulVorzeichen(level, rng);
  const what = level === 2 ? "der Quotient" : level === 1 ? "das Produkt" : "das Ergebnis";
  return {
    steps: [{ ...step(
      `Ist ${what} positiv, negativ oder gleich 0? Du musst nicht ausrechnen.`,
      [table(["Term", "Vorzeichen"], rows.map((r) => [[r.show], [{ ...sel(SIGN_WORDS, signIdx(r.value)), mistakes: [0, 1, 2].filter((o) => o !== signIdx(r.value)).map((o) => ({
        option: o,
        message: o === 2 ? (level === 2 ? "Der Dividend ist nicht 0 – dann ist auch der Quotient nicht 0." : "Kein Faktor ist 0 – dann ist das Ergebnis nicht 0.")
          : r.zero ? (level === 2 ? "Der Dividend ist 0 – dann ist der Quotient 0." : "Ein Faktor ist 0 – dann ist das Produkt 0.")
          : level === 3 ? "Zähle die negativen Zahlen: gerade Anzahl ergibt Plus, ungerade Anzahl ergibt Minus." : "Gleiche Vorzeichen ergeben Plus, verschiedene Vorzeichen ergeben Minus. Wie sind sie hier?",
      })) }]]))],
      level === 3
        ? `In ${rows[0].show}: Zähle die negativen Faktoren. Kommt eine 0 vor?`
        : `Bei ${rows[0].show}: Wie viele negative Zahlen stehen im Term? ${rows[0].zero ? "Ist eine 0 dabei?" : "Was folgt daraus für das Vorzeichen?"}`,
      rows.map((r) => `${r.show}: ${r.zero ? (level === 2 ? "der Dividend ist 0 → gleich 0" : "ein Faktor ist 0 → gleich 0") : `${r.negs} negative ${r.negs === 1 ? "Zahl" : "Zahlen"} → ${SIGN_WORDS[signIdx(r.value)]}`}`).join(" | "),
    ), hintRetry: `In ${rows[0].show}: ${rows[0].negs === 0 ? "keine negative Zahl" : `${rows[0].negs} negative ${rows[0].negs === 1 ? "Zahl" : "Zahlen"}`}${rows[0].zero ? ", eine 0" : ""}. Bestimme das Vorzeichen.` }],
  };
}

function mulBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const rows = distinctRows(rng, 2, () => {
      const a = rInt(rng, 2, 10);
      const b = rInt(rng, 2, 10);
      return a.n > 0 && b.n > 0 ? { a: neg(a), b } : { a, b };
    }, ({ a, b }) => qs(a) + qs(b));
    return {
      steps: [{ ...step(
        "Wähle das Vorzeichen des Produkts und trage seinen Betrag ein.",
        [table(["Produkt", "Vorzeichen", "Betrag"], rows.map(({ a, b }) => {
          const [s, m] = signMag(mul(a, b), "int", [qm(absSum(a, b), "Hier wird multipliziert, nicht addiert.")], M_TIMES);
          return [[opS(a, "·", b, "int")], [s], [m]];
        }))],
        `Bei ${opS(rows[0].a, "·", rows[0].b, "int")}: Haben die beiden Zahlen dasselbe Vorzeichen?`,
        rows.map(({ a, b }) => `${opS(a, "·", b, "int")}: ${sgn(a) === sgn(b) ? "gleiche Vorzeichen → +" : "verschiedene Vorzeichen → −"}, ${qs(abs(a))} · ${qs(abs(b))} = ${qs(abs(mul(a, b)))} → ${qs(mul(a, b))}`).join(" | "),
      ), hintRetry: `Bei ${opS(rows[0].a, "·", rows[0].b, "int")}: ${sgn(rows[0].a) === sgn(rows[0].b) ? "Beide Zahlen haben dasselbe Vorzeichen" : "Die Zahlen haben verschiedene Vorzeichen"}. Rechne dann ${qs(abs(rows[0].a))} · ${qs(abs(rows[0].b))}.` }],
    };
  }
  if (level === 2) {
    const rows = distinctRows(rng, 2, () => {
      const a = rDec(rng, 0.1, 2.5, 1);
      const b = coin(rng, 0.6) ? rInt(rng, 2, 12) : rDec(rng, 0.1, 0.9, 1);
      return a.n > 0 && b.n > 0 ? { a, b: neg(b) } : { a, b };
    }, ({ a, b }) => qs(a) + qs(b));
    const base = coin(rng, 0.5) ? rInt(rng, 2, 15, -1) : rDec(rng, 0.1, 1.2, 1, -1);
    const sq = mul(base, base);
    const reason = choiceM(rng, "Die Gegenzahl der Gegenzahl ist wieder die Zahl; Minus mal Minus ergibt Plus.", ["Weil beide Zahlen einen Betrag haben.", "Weil ein Produkt immer positiv ist.", "Weil man die Beträge addiert."], (o) => o === "Weil beide Zahlen einen Betrag haben." ? "Jede Zahl hat einen Betrag – das entscheidet das Vorzeichen nicht." : o === "Weil ein Produkt immer positiv ist." ? "Probiere (−2) · 3 = −6: Ein Produkt kann negativ sein." : "Beim Addieren werden Beträge addiert; hier wird multipliziert.");
    return {
      steps: [{ ...step(
        "Berechne.",
        [
          ...rows.map(({ a, b }) => text(ex(`${opS(a, "·", b)} = `, gq(mul(a, b), "dec", [qm(neg(mul(a, b)), M_TIMES)])))),
          text(ex(`(${qs(base)})² = `, gq(sq, "dec", [qm(neg(sq), `(${qs(base)})² = (${qs(base)}) · (${qs(base)}): Minus mal Minus ergibt Plus.`), qm(mul(base, Q(2)), "Quadrieren heißt: die Zahl mit sich selbst multiplizieren, nicht mit 2."), qm(abs(mul(base, Q(2))), "Quadrieren heißt: die Zahl mit sich selbst multiplizieren, nicht mit 2.")]))),
          text("Warum ist das Produkt zweier negativer Zahlen positiv?"), reason,
        ],
        `Bei ${opS(rows[0].a, "·", rows[0].b)}: Bestimme zuerst das Vorzeichen. Wie viele Nachkommastellen haben die Beträge zusammen?`,
        [...rows.map(({ a, b }) => `${opS(a, "·", b)} = ${qs(mul(a, b))}`), `(${qs(base)})² = ${qp(base)} · ${qp(base)} = ${qs(sq)}`].join(" | "),
      ), hintRetry: `Bei ${opS(rows[0].a, "·", rows[0].b)}: ${sgn(rows[0].a) === sgn(rows[0].b) ? "Gleiche Vorzeichen, das Produkt wird positiv" : "Verschiedene Vorzeichen, das Produkt wird negativ"}. Multipliziere dann ${qs(abs(rows[0].a))} · ${qs(abs(rows[0].b))}.` }],
    };
  }
  const facs = retry(() => {
    const f = [rFrac(rng, [2, 3, 4, 5, 6, 8, 9, 10], undefined, 2), rFrac(rng, [2, 3, 4, 5, 6, 8, 9, 10], undefined, 2), coin(rng, 0.4) ? rInt(rng, 2, 6) : rFrac(rng, [2, 3, 4, 5, 6], undefined, 2)];
    const p = f.reduce(mul);
    if (Math.abs(p.n) > 20 || p.d > 20) return null;
    if (f.filter((x) => x.n < 0).length === 0) return null;
    return f;
  });
  const p = facs.reduce(mul);
  const show = facs.map((f, i) => (i === 0 ? qi(f, "frac") : ex(" · ", qi(f, "frac", true))));
  return {
    steps: [{ ...step(
      "Berechne. Kürze vollständig.",
      [text(ex(...show, " = ", gq(p, "frac", [qm(neg(p), "Zähle die negativen Faktoren: gerade Anzahl → positiv, ungerade → negativ.")])))],
      `Zähle zuerst bei ${facs.map((f, i) => (i === 0 ? qs(f, "frac") : qp(f, "frac"))).join(" · ")} die negativen Faktoren. Wie viele sind es?`,
      `${facs.map((f, i) => (i === 0 ? qs(f, "frac") : qp(f, "frac"))).join(" · ")} = ${qs(p, "frac")} (${negWord(facs.filter((f) => f.n < 0).length)})`,
    ), hintRetry: (() => {
      const negs = facs.filter((f) => f.n < 0).length;
      const word = ["", "eine", "zwei", "drei", "vier", "fünf", "sechs"][negs] ?? String(negs);
      const count = negs === 1 ? "Es ist ein negativer Faktor" : `Es sind ${word} negative Faktoren`;
      return `${count}. Multipliziere dann die Beträge ${facs.map((f) => qs(abs(f), "frac")).join(" · ")}.`;
    })() }],
  };
}

function divBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const rows = distinctRows(rng, 2, () => {
      const d = rInt(rng, 2, 10);
      const q = rInt(rng, 2, 10);
      const a = mul(d, q);
      return a.n > 0 && d.n > 0 ? { a: neg(a), d } : { a, d };
    }, ({ a, d }) => qs(a) + qs(d));
    return {
      steps: [{ ...step(
        "Wähle das Vorzeichen des Quotienten und trage seinen Betrag ein.",
        [table(["Quotient", "Vorzeichen", "Betrag"], rows.map(({ a, d }) => {
          const [s, m] = signMag(div(a, d), "int", [qm(mul(a, d), "Das ist mal gerechnet, nicht geteilt.")], "Für die Vorzeichen gilt dieselbe Regel wie beim Multiplizieren: gleiche Vorzeichen ergeben Plus, verschiedene ergeben Minus.");
          return [[opS(a, ":", d, "int")], [s], [m]];
        }))],
        `Bei ${opS(rows[0].a, ":", rows[0].d, "int")}: Haben Dividend und Divisor dasselbe Vorzeichen?`,
        rows.map(({ a, d }) => `${opS(a, ":", d, "int")}: ${sgn(a) === sgn(d) ? "gleiche Vorzeichen → +" : "verschiedene Vorzeichen → −"}, ${qs(abs(a))} : ${qs(abs(d))} = ${qs(abs(div(a, d)))} → ${qs(div(a, d))}`).join("; "),
      ), hintRetry: `Bei ${opS(rows[0].a, ":", rows[0].d, "int")}: ${sgn(rows[0].a) === sgn(rows[0].d) ? "Dividend und Divisor haben dasselbe Vorzeichen" : "Dividend und Divisor haben verschiedene Vorzeichen"}. Rechne dann ${qs(abs(rows[0].a))} : ${qs(abs(rows[0].d))}.` }],
    };
  }
  if (level === 2) {
    const rows = distinctRows(rng, 2, () => {
      const d = coin(rng, 0.6) ? rDec(rng, 0.1, 0.9, 1) : rDec(rng, 1.1, 3, 1);
      const q = coin(rng, 0.7) ? rInt(rng, 2, 15) : rDec(rng, 0.1, 2, 1);
      const a = mul(d, q);
      return (a.n > 0 && d.n > 0) || places(a) > 3 ? null : { a, d };
    }, (x) => qs(x.a) + qs(x.d));
    const fit = retry(() => {
      const d = rDec(rng, 0.2, 0.9, 1);
      const k = randInt(rng, 3, 9);
      const a = mul(d, Q(k));
      return places(a) <= 3 ? { d, k, a } : null;
    });
    return {
      steps: [{ ...step(
        "Berechne.",
        [
          ...rows.map(({ a, d }) => {
            const q = div(a, d);
            return text(ex(`${opS(a, ":", d)} = `, gq(q, "dec", [
              qm(neg(q), "Minus durch Minus ergibt Plus, Minus durch Plus ergibt Minus."),
              qm(div(q, Q(10)), "Das Komma steht eine Stelle zu weit links – prüfe die Größenordnung mit einem Überschlag."),
              qm(mul(q, Q(10)), "Das Komma steht eine Stelle zu weit rechts – prüfe die Größenordnung mit einem Überschlag."),
            ])));
          }),
          text(`Wie oft passt ${qs(fit.d)} in ${qs(fit.a)}? `, gq(Q(fit.k), "dec", [
            qm(Q(fit.k + 1), "Zähle die Schritte der Größe " + qs(fit.d) + " genau ab: Einer zu viel."),
            qm(Q(Math.max(1, fit.k - 1)), "Zähle die Schritte der Größe " + qs(fit.d) + " genau ab: Einer zu wenig."),
          ])),
          text("Wann ist ein Quotient positiv?"),
          choiceM(rng, "Wenn Dividend und Divisor dasselbe Vorzeichen haben.", ["Wenn der Dividend positiv ist.", "Wenn der Divisor positiv ist.", "Immer."], (o) => o === "Wenn der Dividend positiv ist." ? "Probiere 12 : (−3) = −4: Ein positiver Dividend allein reicht nicht." : o === "Wenn der Divisor positiv ist." ? "Probiere (−12) : 3 = −4: Ein positiver Divisor allein reicht nicht." : "Probiere (−12) : 3 = −4: Ein Quotient kann negativ sein."),
        ],
        `Bei ${opS(rows[0].a, ":", rows[0].d)}: Bestimme zuerst das Vorzeichen. Wie oft passt ${qs(rows[0].d)} in ${qs(rows[0].a)}?`,
        rows.map(({ a, d }) => `${opS(a, ":", d)} = ${qs(div(a, d))}`).join("; ") + `; ${qs(fit.d)} passt ${qs(Q(fit.k))}-mal in ${qs(fit.a)}`,
      ), hintRetry: `Bei ${opS(rows[0].a, ":", rows[0].d)}: ${sgn(rows[0].a) === sgn(rows[0].d) ? "Gleiche Vorzeichen, der Quotient wird positiv" : "Verschiedene Vorzeichen, der Quotient wird negativ"}. Dividiere dann ${qs(abs(rows[0].a))} : ${qs(abs(rows[0].d))}.` }],
    };
  }
  const { a, d } = retry(() => {
    const a = coin(rng, 0.35) ? rInt(rng, 2, 9) : rFrac(rng, [2, 3, 4, 5, 6, 8, 9, 10]);
    const d = rFrac(rng, [2, 3, 4, 5, 6, 8, 9, 10]);
    const q = div(a, d);
    if (sgn(a) > 0 && sgn(d) > 0) return null;
    return Math.abs(q.n) > 30 || q.d > 20 ? null : { a, d };
  });
  const q = div(a, d);
  const z = rInt(rng, 2, 15);
  const zeroDiv = coin(rng);
  const zOpts = ["Ergebnis 0", `Ergebnis ${qs(z)}`, "nicht erlaubt"];
  return {
    steps: [{ ...step(
      "Berechne bzw. entscheide.",
      [
        text(ex(qi(a, "frac"), " : ", qi(d, "frac", true), " = ", gq(q, "frac", [qm(neg(q), "Gleiche Vorzeichen → positiv, verschiedene → negativ."), qm(mul(a, d), "Durch einen Bruch teilt man, indem man mit dem Kehrwert multipliziert.")]))),
        text(ex(zeroDiv ? `${qs(z)} : 0` : `0 : ${qp(z)}`, ": ", { ...sel(zOpts, zeroDiv ? 2 : 0), mistakes: zeroDiv
          ? [{ option: 0, message: `Probe: Ergebnis mal Divisor muss den Dividenden ergeben. 0 · 0 = 0, nicht ${qs(z)}. Durch 0 kann man nicht teilen.` }, { option: 1, message: `Probe: Ergebnis mal Divisor muss den Dividenden ergeben. ${qs(z)} · 0 = 0, nicht ${qs(z)}. Durch 0 kann man nicht teilen.` }]
          : [{ option: 1, message: "Probe: Ergebnis mal Divisor muss den Dividenden ergeben. Was mal diese Zahl ergibt 0?" }, { option: 2, message: "Nicht erlaubt ist das Teilen durch 0. Hier wird die 0 geteilt – der Divisor ist nicht 0." }] })),
      ],
      zeroDiv
        ? `Bei ${qs(a, "frac")} : ${qp(d, "frac")}: Mit welchem Bruch multiplizierst du? Prüfe dann: Gibt es eine Zahl, die mal 0 den Wert ${qs(z)} ergibt?`
        : `Bei ${qs(a, "frac")} : ${qp(d, "frac")}: Mit welchem Bruch multiplizierst du? Prüfe dann: Welche Zahl mal ${qs(z)} ergibt 0?`,
      `${qs(a, "frac")} : ${qp(d, "frac")} = ${qs(a, "frac")} · ${qp(div(Q(1), d), "frac")} = ${qs(q, "frac")}; ${zeroDiv ? `${qs(z)} : 0 ist nicht erlaubt (keine Zahl mal 0 ergibt ${qs(z)})` : `0 : ${qp(z)} = 0`}`,
    ), hintRetry: `Drehe beim zweiten Bruch Zähler und Nenner: Der Nenner ${qs(Q(d.d))} steht danach oben. Multipliziere dann den ersten Bruch mit diesem gedrehten Bruch.` }],
  };
}

function places(a: Q): number {
  for (let k = 0; k <= 8; k++) if ((10 ** k) % a.d === 0) return k;
  return 99;
}

// rat-mul-luecke --------------------------------------------------------------------------

interface MulEq { show: (g: Inline[]) => Inline[]; plain: string; x: Q; how: string; ms: QMistake[] }

function mulEq(rng: Rng, x: Q, k: Q, sty: Sty): MulEq {
  // Formen: k · x = p · x · k = p · x : k = p · k : x = p
  const form = randInt(rng, 0, 3);
  const S = (q: Q) => qs(q, sty);
  const P = (q: Q) => qp(q, sty);
  const I = (q: Q, paren = false) => qi(q, sty, paren);
  if (form === 0) {
    const p = mul(k, x);
    return { show: (g) => ex(I(k), " · (", g, ") = ", I(p)), plain: `${S(k)} · x = ${S(p)}`, x, how: `x = ${S(p)} : ${P(k)} = ${S(x)}`, ms: [qm(mul(p, k), "Rückwärts rechnen: Hier musst du dividieren.")] };
  }
  if (form === 1) {
    const p = mul(k, x);
    return { show: (g) => ex(g, " · ", I(k, true), " = ", I(p)), plain: `x · ${P(k)} = ${S(p)}`, x, how: `x = ${S(p)} : ${P(k)} = ${S(x)}`, ms: [qm(mul(p, k), "Rückwärts rechnen: Hier musst du dividieren.")] };
  }
  if (form === 2) {
    // x : k = p mit p = gewählte Zahl, also x = p · k (Quotient bleibt „glatt“)
    const p = x;
    const xx = mul(p, k);
    return { show: (g) => ex(g, " : ", I(k, true), " = ", I(p)), plain: `x : ${P(k)} = ${S(p)}`, x: xx, how: `x = ${S(p)} · ${P(k)} = ${S(xx)}`, ms: [qm(div(p, k), "Rückwärts rechnen: Die Umkehrung von Dividieren ist Multiplizieren.")] };
  }
  const dvd = mul(k, x);
  return { show: (g) => ex(I(dvd), " : (", g, ") = ", I(k)), plain: `${S(dvd)} : x = ${S(k)}`, x, how: `x = ${S(dvd)} : ${P(k)} = ${S(x)}`, ms: [qm(mul(dvd, k), "Welche Zahl passt? Hier musst du dividieren.")] };
}

function mulLuecke(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const rows = distinctRows(rng, 2, () => mulEq(rng, rInt(rng, 2, 10), rInt(rng, 2, 10), "int"), (e) => e.plain);
    return {
      steps: [step(
        "Welche Zahl x passt? Wähle ihr Vorzeichen und trage ihren Betrag ein.",
        [table(["Gleichung", "Vorzeichen von x", "Betrag von x"], rows.map((e) => {
          const [s, m] = signMag(e.x, "int", [], `Prüfe durch Einsetzen: ${e.plain}. Ist das Ergebnis positiv, haben beide Faktoren dasselbe Vorzeichen; ist es negativ, verschiedene.`);
          return [[e.plain], [s], [m]];
        }))],
        `Bei ${rows[0].plain}: Welche Rechnung führt rückwärts zur gesuchten Zahl?`,
        rows.map((e) => e.how).join(" | "),
      )],
    };
  }
  if (level === 2) {
    const rows = distinctRows(rng, 2, () => {
      const x = coin(rng) ? rDec(rng, 0.01, 0.9, 2) : rDec(rng, 0.1, 3, 1);
      const k = coin(rng, 0.6) ? rInt(rng, 2, 9) : rDec(rng, 0.1, 0.9, 1);
      const e = mulEq(rng, x, k, "dec");
      return places(e.x) <= 3 && places(div(x, k)) <= 3 && places(mul(x, k)) <= 4 ? e : null;
    }, (e) => e.plain);
    const reason = choiceM(rng, "Ich setze x in die Gleichung ein und vergleiche beide Seiten.", ["Ich rechne die Gleichung genauso noch einmal.", "Ich vertausche das Vorzeichen.", "Ich verdopple die Zahl."], (o) => o === "Ich rechne die Gleichung genauso noch einmal." ? "Ein zweites Mal dasselbe zu rechnen prüft nichts – setze die Zahl ein." : o === "Ich vertausche das Vorzeichen." ? "Nur das Vorzeichen zu ändern ist kein Nachweis – die Gleichung muss aufgehen." : "Verdoppeln hat mit der Umkehraufgabe nichts zu tun.");
    return {
      steps: [step(
        "Ergänze die fehlende Zahl.",
        [...rows.map((e) => text(e.show(gq(e.x, "dec", [...e.ms, qm(neg(e.x), "Prüfe das Vorzeichen durch Einsetzen.")])))), text("Wie prüfst du eine gefundene Zahl x?"), reason],
        `Bei ${rows[0].plain}: Rechne rückwärts mit der Umkehraufgabe. Wo steht das Komma?`,
        rows.map((e) => e.how).join(" | "),
      )],
    };
  }
  const rows = distinctRows(rng, 2, () => {
    const x = rFrac(rng, [2, 3, 4, 5, 6, 8]);
    const k = rFrac(rng, [2, 3, 4, 5, 6, 8], undefined, 2);
    const e = mulEq(rng, x, k, "frac");
    const p = mul(x, k);
    return Math.abs(p.n) > 30 || p.d > 30 || isInt(div(x, k)) || div(x, k).d > 30 ? null : e;
  }, (e) => e.plain);
  const first = rows[0].plain;
  const hint = first.startsWith("x :")
    ? `Bei ${first}: Womit multiplizierst du beide Seiten, damit x allein steht?`
    : first.includes(" : x = ")
      ? `Bei ${first}: x steht als Divisor. Welche Umkehraufgabe löst die Gleichung nach x auf?`
      : `Bei ${first}: Mit welchem Kehrwert multiplizierst du beide Seiten?`;
  return {
    steps: [step(
      "Ergänze die fehlende Zahl. Kürze vollständig.",
      rows.map((e) => text(e.show(gq(e.x, "frac", [...e.ms, qm(neg(e.x), "Prüfe das Vorzeichen durch Einsetzen.")])))),
      hint,
      rows.map((e) => e.how).join(" | "),
    )],
  };
}

// rat-mul-fehler ----------------------------------------------------------------------------

function mulFehler(level: Level, rng: Rng): Draft {
  interface MCalc { plain: string; right: Q | null; shown: Q; why: string; sty: Sty; dvd?: Q; retry?: string }
  const pattern = wrongPattern(rng);
  const calcs = pattern.map((isWrong): MCalc => {
    if (level === 1) {
      const a = rInt(rng, 2, 12);
      const b = rInt(rng, 2, 12);
      const [x, y] = a.n > 0 && b.n > 0 ? [neg(a), b] : [a, b];
      const isDiv = coin(rng, 0.4);
      const dvd = isDiv ? mul(x, y) : x;
      const r = isDiv ? div(dvd, y) : mul(x, y);
      return { plain: isDiv ? opS(dvd, ":", y, "int") : opS(x, "·", y, "int"), right: r, shown: isWrong ? neg(r) : r, why: sgn(dvd) === sgn(y) ? "Beide Zahlen haben dasselbe Vorzeichen – das Ergebnis ist positiv." : "Die Zahlen haben verschiedene Vorzeichen – das Ergebnis ist negativ.", sty: "int", retry: isDiv
        ? `Bei ${opS(dvd, ":", y, "int")}: ${sgn(dvd) === sgn(y) ? "Gleiche Vorzeichen, der Quotient ist positiv" : "Verschiedene Vorzeichen, der Quotient ist negativ"}. Dividiere dann ${qs(abs(dvd), "int")} : ${qs(abs(y), "int")}.`
        : `Bei ${opS(x, "·", y, "int")}: ${sgn(x) === sgn(y) ? "Gleiche Vorzeichen, das Produkt ist positiv" : "Verschiedene Vorzeichen, das Produkt ist negativ"}. Multipliziere dann ${qs(abs(x), "int")} · ${qs(abs(y), "int")}.` };
    }
    if (level === 2) {
      const isDiv = coin(rng, 0.4);
      if (isDiv) {
        const d = rDec(rng, 0.2, 0.9, 1);
        const q = rInt(rng, 2, 12, sgn(d) > 0 ? -1 : undefined);
        const a = mul(d, q);
        return { plain: opS(a, ":", d), right: q, shown: isWrong ? div(q, Q(10)) : q, why: "Kommafehler: Beim Dividieren verschiebt man das Komma bei beiden Zahlen gleich weit.", sty: "dec", retry: `Bei ${opS(a, ":", d)}: Der Divisor ${qs(d)} hat 1 Nachkommastelle. Verschiebe bei beiden Zahlen das Komma um 1 Stelle und dividiere dann.` };
      }
      const a = rDec(rng, 0.1, 0.9, 1);
      const b = coin(rng) ? rDec(rng, 0.1, 0.9, 1) : rDec(rng, 1.1, 4, 1);
      const [x, y] = a.n > 0 && b.n > 0 ? [neg(a), b] : [a, b];
      const r = mul(x, y);
      return { plain: opS(x, "·", y), right: r, shown: isWrong ? mul(r, Q(10)) : r, why: "Kommafehler: Das Ergebnis hat so viele Nachkommastellen wie beide Faktoren zusammen.", sty: "dec", retry: `Bei ${opS(x, "·", y)}: 1 + 1 = 2 Nachkommastellen. Multipliziere dann ohne Komma und setze es wieder.` };
    }
    const kind = randInt(rng, 0, 2);
    if (kind === 0) {
      const b = coin(rng) ? rDec(rng, 0.1, 0.9, 1, -1) : rInt(rng, 2, 12, -1);
      const r = mul(b, b);
      const bad = coin(rng) ? neg(r) : mul(abs(b), Q(2));
      return { plain: `(${qs(b)})²`, right: r, shown: isWrong ? bad : r, why: `Die Basis wird mit sich selbst multipliziert: ${qp(b)} · ${qp(b)}; Minus mal Minus ergibt Plus.`, sty: "dec", retry: `Bei (${qs(b)})²: Die Basis steht zweimal als Faktor, das Vorzeichen wird positiv.` };
    }
    if (kind === 1) {
      const a = rDec(rng, 0.1, 9.9, 1);
      return { plain: `${qs(a)} : 0`, right: null, shown: isWrong ? a : Q(0), why: "Sonderfall: Durch 0 darf man nicht teilen.", sty: "dec", dvd: a };
    }
    const a = rDec(rng, 0.1, 9.9, 1);
    const zeroFirst = coin(rng);
    return zeroFirst
      ? { plain: `0 : ${qp(a)}`, right: Q(0), shown: isWrong ? a : Q(0), why: "Sonderfall: 0 geteilt durch eine Zahl ist 0.", sty: "dec", retry: `Bei 0 : ${qp(a)}: Der Dividend ist 0. Null geteilt durch eine Zahl ergibt 0.` }
      : { plain: `${qs(a)} · 0`, right: Q(0), shown: isWrong ? a : Q(0), why: "Sonderfall: Jede Zahl mal 0 ist 0.", sty: "dec", retry: `Bei ${qs(a)} · 0: Ein Faktor ist 0. Jede Zahl mal 0 ergibt 0.` };
  });
  // Division durch 0 wird immer als falsch angezeigt (eine Zahl als Ergebnis ist nie richtig)
  const isRight = (c: MCalc) => c.right !== null && eq(c.right, c.shown);
  if (calcs.every(isRight) || calcs.every((c) => !isRight(c))) return mulFehler(level, rng);
  const wrong = calcs.filter((c) => !isRight(c));
  const hasDivZero = calcs.some((c) => c.right === null);
  const startLine = calcs.find((c) => isRight(c))?.plain ?? calcs[0].plain;
  return {
    steps: [
      step(
        "Ist die Rechnung richtig oder falsch?",
        [table(["Rechnung", "Urteil"], calcs.map((c) => {
          const ok = isRight(c);
          const gap: SelectGap = {
            ...sel(RF, ok ? 0 : 1),
            mistakes: ok
              ? [{ option: 1, message: `Diese Rechnung ist richtig. Rechne ${c.plain} zur Kontrolle nach.` }]
              : [{ option: 0, message: `Hier steckt ein Fehler: ${c.why}` }],
          };
          return [[`${c.plain} = ${qs(c.shown, c.sty)}`], [gap]];
        }))],
        level === 1
          ? `Nimm ${calcs[0].plain}. Haben die beiden Zahlen dasselbe Vorzeichen?`
          : level === 2
            ? `Überschlage ${calcs[0].plain}: Wie groß muss das Ergebnis ungefähr sein?`
            : hasDivZero
              ? `Prüfe die ${calcs.length} Zeilen der Reihe nach, beginnend mit ${startLine}. Bei welcher ist die Probe nicht möglich, und warum?`
              : `Prüfe die ${calcs.length} Zeilen der Reihe nach, beginnend mit ${startLine}: Stimmen die Vorzeichen und die Kommastellen?`,
        calcs.map((c) => (isRight(c) ? `${c.plain} = ${qs(c.shown, c.sty)} stimmt` : `${c.plain} = ${qs(c.shown, c.sty)} ist falsch`)).join(" | "),
      ),
      { ...step(
        wrong.length > 1 ? "Berichtige die falschen Rechnungen." : "Berichtige die falsche Rechnung.",
        wrong.map((c) => (c.right === null
          ? text(`${c.plain} `, sel(["= 0", `= ${qs(c.dvd ?? Q(0))}`, "ist nicht erlaubt"], 2))
          : text(ex(`${c.plain} = `, gq(c.right, c.sty, [qm(c.shown, "Das ist das falsche Ergebnis von oben.")]))))),
        level === 2
          ? `Bei ${wrong[0].plain}: Wie viele Nachkommastellen hat das Ergebnis ungefähr?`
          : level === 1
            ? `Bei ${wrong[0].plain}: Welches Vorzeichen muss das Ergebnis haben?`
            : wrong[0].plain.includes("²")
              ? `Bei ${wrong[0].plain}: Multiplizierst du die Basis mit sich selbst oder mit 2?`
              : wrong[0].plain.includes("· 0")
                ? `Bei ${wrong[0].plain}: Was ergibt jede Zahl mal 0?`
                : wrong[0].plain.startsWith("0 :")
                  ? `Bei ${wrong[0].plain}: Was ergibt 0 geteilt durch eine Zahl?`
                  : `Bei ${wrong[0].plain}: Welche Zahl mal 0 ergibt ${qs(wrong[0].dvd ?? Q(0))}? Darf man durch 0 teilen?`,
        wrong.map((c) => `${c.plain} ${c.right === null ? "ist nicht erlaubt" : "= " + qs(c.right, c.sty)} (${c.why})`).join(" | "),
      ), hintRetry: wrong[0].retry },
    ],
  };
}

// ===========================================================================
// 3.8 Vereinfachte Schreibweise

function klammernWeglassen(level: Level, rng: Rng): Draft {
  if (level === 2) {
    const a = Q(randInt(rng, 2, 19));
    const b = Q(randInt(rng, 2, 19));
    if (eq(a, b)) return klammernWeglassen(2, rng);
    const combos = [
      { s1: 1, eff: "+" }, { s1: 1, eff: "−" }, { s1: -1, eff: "+" }, { s1: -1, eff: "−" },
    ];
    const left = combos.map(({ s1, eff }) => {
      const first = qpp(Q(s1 * a.n));
      const viaPlus = coin(rng);
      // eff "+": + (+b) oder − (−b); eff "−": + (−b) oder − (+b)
      const op = viaPlus ? "+" : "−";
      const sign = (eff === "+") === viaPlus ? "+" : "−";
      return `${first} ${op} (${sign}${qs(b)})`;
    });
    const right = combos.map(({ s1, eff }) => `${s1 < 0 ? "−" : ""}${qs(a)} ${eff} ${qs(b)}`);
    const order = shuffle(rng, [0, 1, 2, 3]);
    const rightShuffled = order.map((i) => right[i]);
    return {
      steps: [{ ...step(
        "Ordne jeder Aufgabe die kurze Schreibweise zu.",
        [{ t: "match", left, right: rightShuffled, answer: left.map((_, i) => order.indexOf(i)) }],
        `Bei ${left[0]}: Steht vor der Klammer ein Plus oder ein Minus? Welches Vorzeichen steht darin?`,
        left.map((l, i) => `${l} = ${right[i]}`).join(" | "),
      ), hintRetry: `Die erste Aufgabe wird zu ${right[0]}. Ordne sie zu und vergleiche dann die übrigen Zeichenpaare.` }],
    };
  }
  if (level === 1) {
    const forms = sample(rng, [["+", "+"], ["+", "−"], ["−", "+"], ["−", "−"]], 3);
    const rows = forms.map(([op, s]) => {
      const a = rInt(rng, 1, 20);
      const b = Q(randInt(rng, 2, 20));
      const eff = (op === "+") === (s === "+") ? 0 : 1;
      return { a, op, s, b, eff };
    });
    return {
      steps: [step(
        "Lass die Klammer weg: Setze das passende Rechenzeichen ein.",
        rows.map(({ a, op, s, b, eff }) => text(`${qs(a)} ${op} (${s}${qs(b)}) = ${qs(a)} `, { ...sel(SIGNS, eff), mistakes: [{ option: 1 - eff, message: `Hintereinander stehen ${op} und ${s}. ${op === s ? "Zwei gleiche Zeichen ergeben +." : "Zwei verschiedene Zeichen ergeben −."}` }] }, ` ${qs(b)}`)),
        `Bei ${qs(rows[0].a)} ${rows[0].op} (${rows[0].s}${qs(rows[0].b)}): Stehen hintereinander gleiche oder verschiedene Zeichen?`,
        rows.map(({ a, op, s, b, eff }) => `${qs(a)} ${op} (${s}${qs(b)}) = ${qs(a)} ${SIGNS[eff]} ${qs(b)}`).join(" | "),
      )],
    };
  }
  const chain = () => {
    const nums = Array.from({ length: 4 }, () => Q(randInt(rng, 2, 20) * (coin(rng) ? 1 : -1)));
    const ops = [0, 1, 2].map(() => (coin(rng) ? "+" : "−"));
    const effs = ops.map((op, i) => ((op === "+") === (nums[i + 1].n > 0) ? 0 : 1));
    return new Set(effs).size === 2 ? { nums, ops } : null;
  };
  const rows = distinctRows(rng, 2, chain, (c) => c.nums.map((n) => qs(n)).join() + c.ops.join());
  const effOf = (op: string, x: Q) => ((op === "+") === (x.n > 0) ? 0 : 1);
  return {
    steps: [{ ...step(
      "Schreibe ohne Klammern: Setze die passenden Rechenzeichen ein.",
      rows.map(({ nums, ops }) => text(ex(
        `${qpp(nums[0], "int")}${ops.map((op, i) => ` ${op} ${qpp(nums[i + 1], "int")}`).join("")} = ${qs(nums[0])}`,
        ...ops.map((op, i): Inline[] => [" ", { ...sel(SIGNS, effOf(op, nums[i + 1])), mistakes: [{ option: 1 - effOf(op, nums[i + 1]), message: `Hintereinander stehen ${op} und ${nums[i + 1].n > 0 ? "+" : "−"}. ${(op === "+") === (nums[i + 1].n > 0) ? "Zwei gleiche Zeichen ergeben +." : "Zwei verschiedene Zeichen ergeben −."}` }] }, ` ${qs(abs(nums[i + 1]))}`]),
      ))),
      `Bei ${qpp(rows[0].nums[0], "int")} ${rows[0].ops[0]} ${qpp(rows[0].nums[1], "int")}: Sind Rechenzeichen und Vorzeichen gleich oder verschieden?`,
      rows.map(({ nums, ops }) => `${qs(nums[0])}${ops.map((op, i) => ` ${SIGNS[effOf(op, nums[i + 1])]} ${qs(abs(nums[i + 1]))}`).join("")}`).join(" | "),
    ), hintRetry: `Bei ${qpp(rows[0].nums[0], "int")} ${rows[0].ops[0]} ${qpp(rows[0].nums[1], "int")}: Das Rechenzeichen und das ${rows[0].nums[1].n > 0 ? "Plus" : "Minus"} sind ${(rows[0].ops[0] === "+") === (rows[0].nums[1].n > 0) ? "gleich" : "verschieden"}, also steht dort ${SIGNS[effOf(rows[0].ops[0], rows[0].nums[1])]}.` }],
  };
}

/** Kette in kurzer Schreibweise: „−3 − 2 + 7“ */
const chainText = (terms: Q[], sty: Sty = "dec") => terms.map((t, i) => (i === 0 ? qs(t, sty) : ` ${t.n < 0 ? "−" : "+"} ${qs(abs(t), sty)}`)).join("");

/** Zweiter Tipp für Strichketten, wenn die Summen der Gruppen das Ergebnis verraten würden. */
const chainFallback = (t: Q[], chain: string, sty: Sty = "dec") => {
  const pos = t.filter((x) => x.n > 0);
  const negs = t.filter((x) => x.n < 0);
  const list = (xs: Q[]) => {
    const w = xs.map((x) => qs(abs(x), sty));
    return w.length > 1 ? `${w.slice(0, -1).join(", ")} und ${w[w.length - 1]}` : w.join("");
  };
  return pos.length === 0
    ? `In ${chain}: Alle Zahlen haben ein Minus. Addiere zuerst die Beträge ${list(negs)}.`
    : `In ${chain}: Die Pluszahlen sind ${list(pos)}, die Minuszahlen ${list(negs)}. Fasse jede Gruppe für sich zusammen.`;
};

function strichkette(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const rows = distinctRows(rng, 2, () => {
      const t = [rInt(rng, 1, 15), rInt(rng, 1, 15), rInt(rng, 1, 15)];
      return sum(t).n === 0 || (t[0].n > 0 && t.filter((x) => x.n < 0).length < 2) ? null : t;
    }, (t) => chainText(t));
    return {
      steps: [{ ...step(
        "Wähle das Vorzeichen des Ergebnisses und trage seinen Betrag ein.",
        [table(["Aufgabe", "Vorzeichen", "Betrag"], rows.map((t) => {
          const [s, m] = signMag(sum(t), "int", [], "Fasse zuerst alle Pluszahlen und alle Minuszahlen getrennt zusammen. Welche Gruppe hat den größeren Betrag?");
          return [[chainText(t, "int")], [s], [m]];
        }))],
        `In ${chainText(rows[0], "int")}: Welche Zahlen haben ein Plus, welche ein Minus?`,
        rows.map((t) => {
          const pos = sum(t.filter((x) => x.n > 0));
          const negs = sum(t.filter((x) => x.n < 0));
          return `${chainText(t, "int")} = ${qs(pos)} − ${qs(abs(negs))} = ${qs(sum(t))}`;
        }).join(" | "),
      ), hintRetry: (() => {
        const pos = sum(rows[0].filter((x) => x.n > 0));
        const negs = sum(rows[0].filter((x) => x.n < 0));
        const clash = rows.some((row) => { const m = abs(sum(row)); return eq(pos, m) || eq(abs(negs), m); });
        return !clash
          ? `In ${chainText(rows[0], "int")}: Die Pluszahlen ergeben ${qs(pos)}, die Minuszahlen ${qs(abs(negs))}. Ziehe die kleinere von der größeren ab.`
          : chainFallback(rows[0], chainText(rows[0], "int"), "int");
      })() }],
    };
  }
  if (level === 2) {
    const rows = distinctRows(rng, 2, () => {
      const n = randInt(rng, 4, 5);
      const t = Array.from({ length: n }, () => (coin(rng, 0.6) ? rDec(rng, 0.1, 9.9, 1) : rInt(rng, 1, 12)));
      const negs = t.filter((x) => x.n < 0).length;
      return sum(t).n === 0 || negs < 2 || negs === t.length ? null : t;
    }, (t) => chainText(t));
    const reason = choiceM(rng, "Weil man bei einer Strichkette Summanden vertauschen darf, wenn die Vorzeichen mitwandern.", ["Weil Minus vor Plus geht.", "Weil immer die kleinste Zahl zuerst kommt.", "Weil man die Vorzeichen weglassen darf."], (o) => o === "Weil Minus vor Plus geht." ? "Eine solche Rangfolge gibt es bei + und − nicht – beide werden von links nach rechts gerechnet." : o === "Weil immer die kleinste Zahl zuerst kommt." ? "Die Größe der Zahl bestimmt die Reihenfolge nicht." : "Die Vorzeichen gehören zu den Zahlen und dürfen nicht wegfallen.");
    return {
      steps: [{ ...step(
        "Berechne.",
        [...rows.map((t) => text(`${chainText(t)} = `, ...gq(sum(t), "dec", [qm(neg(sum(t)), "Prüfe das Vorzeichen: Fasse alle positiven und alle negativen Zahlen getrennt zusammen.")]))), text("Warum darf man die Reihenfolge ändern?"), reason],
        `In ${chainText(rows[0])}: Fasse zuerst alle Pluszahlen zusammen. Wie groß ist ihre Summe?`,
        rows.map((t) => {
          const pos = sum(t.filter((x) => x.n > 0));
          const negs = sum(t.filter((x) => x.n < 0));
          return `${chainText(t)} = ${qs(pos)} − ${qs(abs(negs))} = ${qs(sum(t))}`;
        }).join(" | "),
      ), hintRetry: (() => {
        const pos = sum(rows[0].filter((x) => x.n > 0));
        const negs = sum(rows[0].filter((x) => x.n < 0));
        const clash = rows.some((row) => { const m = abs(sum(row)); return eq(pos, m) || eq(abs(negs), m); });
        return !clash
          ? `In ${chainText(rows[0])}: Die Pluszahlen ergeben ${qs(pos)}, die Minuszahlen ${qs(abs(negs))}. Ziehe die kleinere von der größeren ab.`
          : chainFallback(rows[0], chainText(rows[0]));
      })() }],
    };
  }
  // geschickt zusammenfassen: Paare mit glatter Summe
  const t = retry(() => {
    const pairs: [Q, Q][] = [];
    const k = randInt(rng, 2, 3);
    for (let i = 0; i < k; i++) {
      const target = Q(pick(rng, [0, 0, 1, -1, 2, -2, 10, -10, 3]));
      const x = rDec(rng, 0.1, 9.9, pick(rng, [1, 1, 2] as const));
      pairs.push([x, sub(target, x)]);
    }
    const all = pairs.flat();
    const extra = coin(rng, 0.5) ? rInt(rng, 1, 12) : null;
    if (extra) all.push(extra);
    if (all.some((x) => x.n === 0)) return null;
    const order = shuffle(rng, all);
    // Paarpartner sollen nicht direkt nebeneinander stehen
    for (const [x, y] of pairs) if (Math.abs(order.indexOf(x) - order.indexOf(y)) === 1) return null;
    return { order, pairs, extra };
  });
  const r = sum(t.order);
  const safePair = t.pairs.find(([x, y]) => !eq(add(x, y), r)) ?? null;
  return {
    steps: [{ ...step(
      "Berechne geschickt.",
      [text(`${chainText(t.order)} = `, ...gq(r, "dec", [qm(neg(r), "Prüfe das Vorzeichen.")]))],
      `In ${chainText(t.order)}: Welche zwei Zahlen ergeben zusammen 0 oder eine glatte Zahl?`,
      `${t.pairs.map(([x, y]) => `(${chainText([x, y])}) = ${qs(add(x, y))}`).join("; ")}${t.extra ? `; dazu ${qs(t.extra)}` : ""} → Ergebnis ${qs(r)}`,
    ), hintRetry: safePair
      ? `Fasse zuerst ${chainText(safePair)} zusammen. Das ergibt ${qs(add(safePair[0], safePair[1]))}, rechne dann mit den übrigen Zahlen weiter.`
      : `Fasse zuerst zwei Zahlen zusammen, die eine glatte Zahl ergeben. Rechne dann mit den übrigen Zahlen weiter.` }],
  };
}

// rat-vorrang ------------------------------------------------------------------------

const T = (...toks: Tok[]) => toks;

function vorrang(level: Level, rng: Rng): Draft {
  const I = (lo = 2, hi = 9) => rInt(rng, lo, hi);
  if (level === 1) {
    const { toks, pa, pb, pop } = retry(() => {
      const kind = randInt(rng, 0, 3);
      const a = I(1, 15);
      const b = I();
      const c = I();
      const bc = kind % 2 ? mul(b, c) : b;
      if (kind === 0) return { toks: T(a, "+", b, "·", c), pa: b, pb: c, pop: "·" };
      if (kind === 1) return { toks: T(a, "−", bc, ":", c), pa: bc, pb: c, pop: ":" };
      if (kind === 2) return { toks: T(b, "·", c, "−", a), pa: b, pb: c, pop: "·" };
      return { toks: T(bc, ":", c, "+", a), pa: bc, pb: c, pop: ":" };
    });
    const p = pop === "·" ? mul(pa, pb) : div(pa, pb);
    const r = evalToks(toks)!;
    const wrongOrder = evalToks(leftToRight(toks));
    return {
      steps: [{ ...step(
        "Berechne. Trage zuerst das Zwischenergebnis ein.",
        [
          text(`${toksText(toks)}`),
          text(ex(`Zwischenergebnis: ${opS(pa, pop, pb)} = `, gq(p, "int"))),
          text(ex(`Ergebnis: ${toksText(toks)} = `, gq(r, "int", wrongOrder ? [qm(wrongOrder, "Punkt vor Strich: Rechne zuerst die Multiplikation bzw. Division.")] : []))),
        ],
        `In ${toksText(toks)}: Rechnest du zuerst ${opS(pa, pop, pb, "int")} oder von links nach rechts?`,
        `${opS(pa, pop, pb)} = ${qs(p)}, also ${toksText(toks)} = ${toksText(replaceOp(toks, p))} = ${qs(r)}`,
      ), hintRetry: `In ${toksText(toks)}: Rechne zuerst ${opS(pa, pop, pb, "int")}, denn Punktrechnung geht vor Strichrechnung.` }],
    };
  }
  if (level === 2) {
    const rows = distinctRows(rng, 2, () => {
      const a = I(1, 12);
      const b = I(1, 12);
      const c = I();
      const kind = randInt(rng, 0, 3);
      let toks: Tok[];
      if (kind === 0) toks = T("(", a, "+", b, ")", "·", c);
      else if (kind === 1) toks = T(c, "·", "(", a, "−", b, ")");
      else if (kind === 2) toks = T("(", a, "−", b, ")", "·", c, "+", I(1, 12));
      else toks = T(a, "−", "(", b, "+", c, ")", "·", I());
      const r = evalToks(toks);
      if (!r || !isInt(r) || Math.abs(r.n) > 150) return null;
      if (toks.filter((t) => isQ(t) && t.n < 0).length < 2) return null;
      return toks;
    }, (t) => toksText(t));
    return {
      steps: [{ ...step(
        "Berechne.",
        rows.map((toks) => {
          const r = evalToks(toks)!;
          const noBr = evalToks(toks.filter((t) => t !== "(" && t !== ")"));
          return text(ex(`${toksText(toks)} = `, gq(r, "int", noBr && !eq(noBr, r) ? [qm(noBr, "Was in Klammern steht, wird zuerst gerechnet.")] : [])));
        }),
        `In ${toksText(rows[0])}: Was rechnest du zuerst, die Klammer oder die Punktrechnung?`,
        rows.map((toks) => `${toksText(toks)} = ${stepsText(toks)}`).join(" | "),
      ), hintRetry: (() => {
        const [from, to] = innermost(rows[0]);
        return `In ${toksText(rows[0])}: Rechne zuerst die Klammer ${toksText(rows[0].slice(from, to))}. Das Ergebnis setzt du dann in die äußere Rechnung ein.`;
      })() }],
    };
  }
  // Stufe 3: Potenzen und verschachtelte Klammern
  interface PT { show: string; value: Q; ms: QMistake[]; how: string; first: string; safeFirst: string }
  const powTerm = (kind: number): PT => {
    const a = randInt(rng, 2, 6);
    const b = rInt(rng, 2, 6);
    const c = rInt(rng, 1, 9);
    const d = rInt(rng, 1, 9);
    const A = Q(a * a);
    if (kind === 0) {
      const v = sub(A, mul(b, sub(c, d)));
      const cd = sub(c, d);
      const safeFirst = `Bei (−${a})² − ${qp(b)} · (${opS(c, "−", d, "int")}): Rechne zuerst die Klammer ${opS(c, "−", d, "int")}.`;
      const first = eq(cd, v) ? safeFirst : `Bei (−${a})² − ${qp(b)} · (${opS(c, "−", d, "int")}): Rechne zuerst die Klammer: ${opS(c, "−", d, "int")} = ${qs(cd)}.`;
      return { show: `(−${a})² − ${qp(b)} · (${opS(c, "−", d, "int")})`, value: v, ms: [qm(sub(neg(A), mul(b, sub(c, d))), `(−${a})² = (−${a}) · (−${a}) ist positiv.`)], how: `${qs(A)} − ${qp(b)} · ${qp(sub(c, d))} = ${qs(v)}`, first, safeFirst };
    }
    if (kind === 1) {
      const v = add(neg(A), mul(b, c));
      const safeFirst = `Bei −${a}² + ${qp(b)} · ${qp(c)}: Rechne zuerst die Potenz −${a}², das Minus gehört nicht zur Basis.`;
      const first = eq(A, v) ? safeFirst : `Bei −${a}² + ${qp(b)} · ${qp(c)}: Rechne zuerst die Potenz: −${a}² = −${a * a}.`;
      return { show: `−${a}² + ${qp(b)} · ${qp(c)}`, value: v, ms: [qm(add(A, mul(b, c)), `−${a}² bedeutet −(${a} · ${a}) = −${a * a}. Das Minus wird nicht mitquadriert.`)], how: `−${a * a} + ${qp(mul(b, c))} = ${qs(v)}`, first, safeFirst };
    }
    const v = sub(mul(b, c), A);
    const safeFirst = `Bei ${qs(b)} · ${qp(c)} − (−${a})²: Rechne zuerst die Potenz (−${a})², das Quadrat ist positiv.`;
    const first = eq(A, v) ? safeFirst : `Bei ${qs(b)} · ${qp(c)} − (−${a})²: Rechne zuerst die Potenz: (−${a})² = ${a * a}.`;
    return { show: `${qs(b)} · ${qp(c)} − (−${a})²`, value: v, ms: [qm(add(mul(b, c), A), `(−${a})² = +${a * a}; davon ziehst du ${a * a} ab.`)], how: `${qs(mul(b, c))} − ${a * a} = ${qs(v)}`, first, safeFirst };
  };
  const nestTerm = (): PT => {
    const toks = retry(() => {
      const [a, b, c, d] = [I(1, 9), I(1, 9), I(1, 9), I(2, 5)];
      const kind = randInt(rng, 0, 2);
      const t = kind === 0 ? T(d, "·", "(", a, "−", "(", b, "−", c, ")", ")")
        : kind === 1 ? T("(", a, "−", "(", b, "+", c, ")", ")", "·", d)
          : T(a, "−", "(", b, "−", "(", c, "+", d, ")", ")");
      const r = evalToks(t);
      return r && Math.abs(r.n) <= 120 ? t : null;
    });
    const r = evalToks(toks)!;
    const noBr = evalToks(toks.filter((t) => t !== "(" && t !== ")"));
    const [from, to] = innermost(toks);
    const first = `Bei ${toksText(toks)}: Rechne zuerst die innerste Klammer ${toksText(toks.slice(from, to))}.`;
    return { show: toksText(toks), value: r, ms: noBr && !eq(noBr, r) ? [qm(noBr, "Beginne mit der innersten Klammer.")] : [], how: stepsText(toks), first, safeFirst: first };
  };
  const rows = [powTerm(1), powTerm(coin(rng) ? 0 : 2), nestTerm()];
  return {
    steps: [{ ...step(
      "Berechne.",
      rows.map((t) => text(ex(`${t.show} = `, gq(t.value, "int", t.ms)))),
      `Bei ${rows[0].show}: Was rechnest du zuerst, die Potenz oder die Punktrechnung?`,
      rows.map((t) => `${t.show} = ${t.how}`).join(" | "),
    ), hintRetry: (() => {
      const first = rows[0].first;
      const clash = rows.slice(1).some((t) => first.includes(qs(t.value)));
      return clash ? rows[0].safeFirst : first;
    })() }],
  };
}

/** Punktrechnung „vergessen“: alle Operationen von links nach rechts */
function leftToRight(toks: readonly Tok[]): Tok[] {
  const out: Tok[] = [];
  const nums = toks.filter(isQ);
  const ops = toks.filter((t) => !isQ(t) && t !== "(" && t !== ")") as Op[];
  out.push(nums[0]);
  ops.forEach((op, i) => {
    out.unshift("(");
    out.push(op, nums[i + 1], ")");
  });
  return out;
}

function replaceOp(toks: readonly Tok[], p: Q): Tok[] {
  const i = toks.findIndex((t) => t === "·" || t === ":");
  return [...toks.slice(0, i - 1), p, ...toks.slice(i + 2)];
}

// Schrittweises Rechnen (für Lösungswege und die Fehlersuche) ---------------------------

function cleanParens(toks: Tok[]): Tok[] {
  let out = [...toks];
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i + 2 < out.length; i++) {
      if (out[i] === "(" && isQ(out[i + 1]) && out[i + 2] === ")") {
        out = [...out.slice(0, i), out[i + 1], ...out.slice(i + 3)];
        changed = true;
        break;
      }
    }
  }
  return out;
}

function reduceAt(toks: readonly Tok[], i: number): Tok[] {
  const a = toks[i - 1] as Q;
  const b = toks[i + 1] as Q;
  const op = toks[i] as Op;
  const v = op === "+" ? add(a, b) : op === "−" ? sub(a, b) : op === "·" ? mul(a, b) : div(a, b);
  return cleanParens([...toks.slice(0, i - 1), v, ...toks.slice(i + 2)]);
}

/** innerste Klammer (bzw. alles): Index-Bereich [from, to) */
function innermost(toks: readonly Tok[]): [number, number] {
  const close = toks.indexOf(")");
  if (close < 0) return [0, toks.length];
  const open = toks.lastIndexOf("(", close);
  return [open + 1, close];
}

function correctStep(toks: readonly Tok[]): Tok[] {
  const [from, to] = innermost(toks);
  for (const ops of [["·", ":"], ["+", "−"]]) {
    for (let i = from; i < to; i++) if (ops.includes(toks[i] as string) && isQ(toks[i - 1]) && isQ(toks[i + 1])) return reduceAt(toks, i);
  }
  throw new Error("kein Schritt");
}

/** Punktrechnung außerhalb von Klammern (mathematisch auch richtig) */
function outsideStep(toks: readonly Tok[]): Tok[] | null {
  let depth = 0;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t === "(") depth++;
    else if (t === ")") depth--;
    else if (depth === 0 && (t === "·" || t === ":") && isQ(toks[i - 1]) && isQ(toks[i + 1])) {
      const before = toks[i - 2];
      const after = toks[i + 2];
      if (before === "·" || before === ":" || after === "·" || after === ":") continue;
      return reduceAt(toks, i);
    }
  }
  return null;
}

function stepsText(toks: readonly Tok[]): string {
  const lines: string[] = [];
  let cur = [...toks];
  for (let guard = 0; guard < 12 && cur.length > 1; guard++) {
    cur = correctStep(cur);
    lines.push(toksText(cur));
  }
  return lines.join(" = ");
}

// rat-vorrang-fehler --------------------------------------------------------------------

/** Strich vor Punkt: erste +/−-Rechnung, deren rechte Zahl in einer Punktrechnung steckt */
function strichFirst(toks: readonly Tok[]): Tok[] | null {
  for (let i = 1; i < toks.length - 2; i++) {
    if ((toks[i] === "+" || toks[i] === "−") && isQ(toks[i - 1]) && isQ(toks[i + 1]) && (toks[i + 2] === "·" || toks[i + 2] === ":")) {
      const prev = toks[i - 2];
      if (prev === "·" || prev === ":" || prev === "−") continue;
      return reduceAt(toks, i);
    }
  }
  return null;
}

/** Klammer übersehen: erste Klammer weglassen und einen Schritt weiterrechnen */
function ignoreBracket(toks: readonly Tok[]): Tok[] | null {
  const open = toks.indexOf("(");
  if (open < 0) return null;
  let depth = 0;
  let close = -1;
  for (let i = open; i < toks.length; i++) {
    if (toks[i] === "(") depth++;
    if (toks[i] === ")") { depth--; if (depth === 0) { close = i; break; } }
  }
  const flat = [...toks.slice(0, open), ...toks.slice(open + 1, close), ...toks.slice(close + 1)];
  return correctStep(flat);
}

/** Position der neu berechneten Zahl in der nächsten Zeile */
function changedAt(before: readonly Tok[], after: readonly Tok[]): number {
  for (let i = 0; i < after.length; i++) {
    const a = after[i], b = before[i];
    const same = isQ(a) && isQ(b) ? eq(a, b) : a === b;
    if (!same) return i;
  }
  return after.length - 1;
}

/** TeX einer Zahl („−“ wird zum Rechenzeichen) */
const nTex = (q: Q) => qs(q).replace(/−/g, "-");

/** Aufgabe als TeX: hochgestellte 2 und Rechenzeichen */
const rowTex = (s: string) => s.replace(/−/g, "-").replace(/·/g, "\\cdot ").replace(/²/g, "^{2}");

/** TeX einer Zeile aus Toks; gapIdx wird durch \slot{0} ersetzt */
function toksTex(toks: readonly Tok[], gapIdx = -1): string {
  return toks.map((t, i) => {
    if (i === gapIdx) return "\\slot{0}";
    if (isQ(t)) {
      const prev = toks[i - 1];
      const raw = nTex(t);
      if (i === 0 || prev === "(") return raw;
      return t.n < 0 ? `\\left(${raw}\\right)` : raw;
    }
    if (t === "(") return "\\left(";
    if (t === ")") return "\\right)";
    return ` ${t === "·" ? "\\cdot" : t === "−" ? "-" : t} `;
  }).join("");
}

interface FehlerData {
  task: string;
  lea: Tok[][];
  err: number;
  fix: Tok[];
  fixAt: number;
  value: Q;
  bad: Q;
  leaVal: Q | null;
  why: string;
  hint: string;
}

/** Stufen 1/2: eine Zeile wird falsch weitergerechnet */
function vorrangFehler12(level: Level, rng: Rng): FehlerData {
  const I = (lo = 2, hi = 9) => rInt(rng, lo, hi);
  const kindL1 = randInt(rng, 0, 3);
  const kindL2 = randInt(rng, 0, 5);
  const slipMode = coin(rng, level === 2 ? 0.8 : 0.65);
  const slipKind = coin(rng);
  return retry(() => {
    const [a, b, c, d] = [I(1, 12), I(), I(), I()];
    let toks: Tok[];
    let wrongAt: number;
    const e = I();
    if (slipMode) {
      toks = level === 1
        ? (slipKind ? T(a, "·", b, "−", c, "·", d, "+", e) : T(a, "+", b, "·", c, "−", d, "·", e))
        : (slipKind ? T(a, "−", "(", b, "−", c, ")", "·", d, "+", e) : T(a, "·", "(", b, "+", c, ")", "−", d, "·", e));
      let n = 0;
      for (let cur: Tok[] = [...toks]; cur.length > 1 && n < 12; n++) cur = correctStep(cur);
      wrongAt = randInt(rng, 0, n - 1);
    } else if (level === 1) {
      const kind = kindL1;
      if (kind === 0) { toks = T(a, "+", b, "·", c, "−", d); wrongAt = 0; }
      else if (kind === 1) { toks = T(mul(c, I()), "+", mul(b, c), ":", c, "−", d); wrongAt = 0; }
      else if (kind === 2) { toks = T(a, "·", b, "+", c, "·", d); wrongAt = 1; }
      else { toks = T(mul(a, b), ":", b, "−", c, "·", d); wrongAt = 1; }
    } else {
      const kind = kindL2;
      if (kind === 0) { toks = T(a, "·", "(", b, "+", c, ")", "−", d, "+", e); wrongAt = 0; }
      else if (kind === 1) { toks = T(a, "·", b, "−", "(", c, "−", d, ")"); wrongAt = 1; }
      else if (kind === 2) { toks = T(a, "−", "(", b, "−", c, ")", "·", d, "+", e); wrongAt = 0; }
      else if (kind === 3) { toks = T(a, "−", "(", b, "+", c, ")", "·", d, "+", e); wrongAt = 0; }
      else if (kind === 4) { toks = T(d, "+", b, "·", "(", a, "−", c, ")", "−", e); wrongAt = 0; }
      else { toks = T(a, "·", b, "+", "(", c, "−", d, ")", "·", I()); wrongAt = 1; }
    }
    const value = evalToks(toks);
    if (!value || !isInt(value)) return null;
    const lines: Tok[][] = [];
    let cur: Tok[] = [...toks];
    let fix: Tok[] | null = null;
    let fixAt = -1;
    let leaLine: Tok[] | null = null;
    let why = "";
    for (let s = 0; s < 8 && cur.length > 1; s++) {
      let next: Tok[] | null;
      if (slipMode && s === wrongAt) {
        const ok = correctStep(cur);
        const at = changedAt(cur, ok);
        const changed = ok[at];
        if (!isQ(changed) || changed.n === 0) return null;
        next = cleanParens(ok.map((t, k) => (k === at ? neg(changed) : t)));
        fix = ok; fixAt = at; leaLine = next;
        why = "Beim Zusammenfassen wurde das Vorzeichen vertauscht.";
      } else if (slipMode) next = correctStep(cur);
      else if (s === wrongAt) {
        fix = outsideStep(cur) ?? correctStep(cur);
        fixAt = changedAt(cur, fix);
        next = level === 1 ? strichFirst(cur) : ignoreBracket(cur);
        leaLine = next;
        why = level === 1 ? "Hier wurde Strichrechnung vor Punktrechnung gerechnet." : "Hier wurde eine Klammer nicht beachtet.";
      } else if (s < wrongAt) next = outsideStep(cur) ?? correctStep(cur);
      else next = correctStep(cur);
      if (!next) return null;
      cur = next;
      lines.push(cur);
    }
    if (lines.length < 2 || !fix || !leaLine) return null;
    const vals = lines.map((l) => evalToks(l));
    if (vals.some((v) => v === null || !isInt(v))) return null;
    const firstWrong = vals.findIndex((v) => !eq(v!, value));
    if (firstWrong !== wrongAt) return null;
    const bad = vals[vals.length - 1]!;
    if (!isInt(bad) || Math.abs(bad.n) > 200 || Math.abs(value.n) > 200) return null;
    const texts = lines.map((l) => "= " + toksText(l));
    if (new Set(texts).size !== texts.length) return null;
    const leaAt = leaLine[fixAt];
    return {
      task: toksText(toks), lea: lines, err: wrongAt, fix, fixAt, value, bad,
      leaVal: leaAt !== undefined && isQ(leaAt) ? leaAt : null,
      why,
      hint: slipMode
        ? `Vergleiche in ${toksText(toks)} Zeile 1 mit Zeile 2: Entsteht die Zahl aus der Zeile davor?`
        : level === 1
          ? `In ${toksText(toks)}: Welche Punktrechnung müsste vor der Strichrechnung kommen?`
          : `In ${toksText(toks)}: Steht in der nächsten Zeile noch jede Klammer aus der Aufgabe?`,
    };
  });
}

/** Stufe 3: Vorzeichenfehler bei Potenzen */
function vorrangFehler3(rng: Rng): FehlerData {
  return retry(() => {
    const a = randInt(rng, 2, 5);
    const A = a * a;
    const b = rInt(rng, 2, 9);
    const c = rInt(rng, 2, 9);
    const p = mul(b, c);
    const kind = randInt(rng, 0, 2);
    const task = kind === 0 ? `−${a}² + ${qp(b)} · ${qp(c)}` : kind === 1 ? `(−${a})² − ${qp(b)} · ${qp(c)}` : `${qs(b)} · ${qp(c)} − (−${a})²`;
    const first: Tok[] = kind === 0 ? [Q(-A), "+", b, "·", c] : kind === 1 ? [Q(A), "−", b, "·", c] : [b, "·", c, "−", Q(A)];
    const chain: Tok[][] = [first];
    while (chain[chain.length - 1].length > 1) chain.push(correctStep(chain[chain.length - 1]));
    const value = evalToks(chain[chain.length - 1]);
    if (!value || value.n === 0) return null;
    const err = coin(rng, 0.3) ? chain.length - 1 : randInt(rng, 0, chain.length - 2);
    const power = Q(kind === 0 ? -A : A);
    const found = (t: Tok) => isQ(t) && eq(t, power);
    let at = chain[err].findIndex(found);
    if (kind === 2) for (let i = chain[err].length - 1; i >= 0; i--) if (found(chain[err][i])) { at = i; break; }
    if (at < 0) at = chain[err].length - 1;
    const wrongLine = chain[err].map((t, i) => (i === at && isQ(t) ? neg(t) : t));
    const lea: Tok[][] = [...chain.slice(0, err).map((l) => [...l]), wrongLine];
    while (lea.length < chain.length) lea.push(correctStep(lea[lea.length - 1]));
    const bad = evalToks(lea[lea.length - 1]);
    if (!bad || eq(value, bad)) return null;
    const why = err === chain.length - 1 ? "Beim letzten Schritt wurde das Vorzeichen vertauscht."
      : kind === 0 ? `−${a}² bedeutet −(${a} · ${a}) = −${A}; das Minus gehört nicht zur Basis.`
        : kind === 1 ? `(−${a})² = (−${a}) · (−${a}) = ${A}; Minus mal Minus ergibt Plus.`
          : `(−${a})² = ${A}, deshalb wird ${A} von ${qs(p)} abgezogen.`;
    const leaAt = wrongLine[at];
    return {
      task, lea, err, fix: chain[err], fixAt: at, value, bad,
      leaVal: leaAt !== undefined && isQ(leaAt) ? leaAt : null, why,
      hint: kind === 0
        ? `Vergleiche in −${a}² die Rechnung ${a} · ${a} mit dem Minus davor: Was wird zuerst berechnet?`
        : kind === 1
          ? `Bei (−${a})²: Wird die Zahl −${a} mit sich selbst multipliziert?`
          : `${qs(b)} · ${qp(c)} − (−${a})²: Wie groß ist (−${a})² zuerst?`,
    };
  });
}

function vorrangFehler(level: Level, rng: Rng): Draft {
  const data = level === 3 ? vorrangFehler3(rng) : vorrangFehler12(level, rng);
  if (eq(data.value, data.bad)) return vorrangFehler(level, rng);
  const name = pick(rng, NAMES);
  const leaRows = data.lea.map((l) => "= " + toksTex(l));
  const fixRows = data.lea.map((l, i) => (i === data.err ? "= " + toksTex(data.fix, data.fixAt) : "= " + toksTex(l)));
  const fixVal = data.fix[data.fixAt];
  if (!isQ(fixVal)) throw new Error("Fehlerzeile ohne Zahl");
  const ms: QMistake[] = [];
  if (data.leaVal && !eq(data.leaVal, fixVal)) ms.push(qm(data.leaVal, `Das ist der Wert aus der fehlerhaften Zeile ${data.err + 1}.`));
  if (!eq(data.bad, fixVal)) ms.push(qm(data.bad, "Das ist das Ergebnis mit dem Fehler."));
  const gap = num(val(fixVal), {
    signed: true,
    decimal: !isInt(fixVal),
    width: 3,
    mistakes: ms.filter((x) => Number.isFinite(val(x.q))).map((x): { value: number; message: string } => ({ value: val(x.q), message: x.m })),
  });
  const options = data.lea.map((_, i) => `Zeile ${i + 1}`);
  const selector = choiceM(rng, options[data.err], options.filter((_, i) => i !== data.err), (o) => {
    const i = options.indexOf(o);
    return i < data.err ? "Diese Zeile ist noch richtig gerechnet; der Fehler kommt später." : "Das ist schon die Folge des Fehlers. Suche die Zeile, in der es zuerst falsch wird.";
  });
  const worked: WorkedLine[] = [
    { title: "Fehlerzeile", text: `In Zeile ${data.err + 1} steckt der erste Fehler. ${data.why}`, calc: ["= " + toksText(data.lea[data.err])] },
    { title: "Richtige Zeile", text: `So lautet Zeile ${data.err + 1} richtig:`, calc: ["= " + toksText(data.fix)] },
    { title: "Kontrolle", text: `Die richtige Rechnung ergibt ${qs(data.value)}.`, calc: [`${data.task} = ${qs(data.value)}`] },
  ];
  return {
    intro: [text(`So hat ${name} gerechnet:`), { t: "math", tex: rowTex(data.task), align: "left" }],
    steps: [
      step("In welcher Zeile steckt der erste Fehler?",
        [{ t: "math", tex: numberedRows(leaRows), align: "left" }, selector],
        data.hint, `Fehler in Zeile ${data.err + 1}: ${data.why}`),
      {
        ...step(`Korrigiere genau Zeile ${data.err + 1}: Setze die richtige Zahl ein.`,
          [{ t: "math", tex: numberedRows(fixRows), slots: [gap], align: "left" }],
          data.err === 0
            ? `In ${data.task}: Welche Zahl entsteht im ersten Schritt?`
            : `Rechne in ${data.task} Zeile ${data.err} nach. Welche Zahl gehört dann in Zeile ${data.err + 1}?`,
          `Fehler in Zeile ${data.err + 1}: ${data.why} So lautet die Zeile richtig: ${toksText(data.fix)}.`),
        worked,
      },
    ],
  };
}

// rat-magisches-quadrat --------------------------------------------------------------------

const LINES_3x3: number[][] = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

/** Reihenfolge, in der die Lücken über Linien mit nur einer Lücke gefüllt werden (null = so nicht lösbar) */
function solveOrder(gaps: Set<number>, sumKnown: boolean): { cell: number; line: number[] }[] | null {
  const open = new Set(gaps);
  const order: { cell: number; line: number[] }[] = [];
  if (!sumKnown && !LINES_3x3.some((l) => l.every((i) => !open.has(i)))) return null;
  for (let guard = 0; guard < 12 && open.size; guard++) {
    const line = LINES_3x3.find((l) => l.filter((i) => open.has(i)).length === 1);
    if (!line) return null;
    const cell = line.find((i) => open.has(i))!;
    open.delete(cell);
    order.push({ cell, line });
  }
  return open.size ? null : order;
}

function magischesQuadrat(level: Level, rng: Rng): Draft {
  const sty: Sty = level === 3 ? "dec" : "int";
  const cells = retry(() => {
    const c = level === 3 ? rDec(rng, 0.1, 3, 1) : Q(randInt(rng, -6, 4));
    const a = level === 3 ? Q(randInt(rng, 1, 30) * (coin(rng) ? 1 : -1), 10) : rInt(rng, 1, 6);
    const b = level === 3 ? Q(randInt(rng, 1, 30) * (coin(rng) ? 1 : -1), 10) : rInt(rng, 1, 6);
    const m = [
      add(c, a), sub(sub(c, a), b), add(c, b),
      add(sub(c, a), b), c, sub(add(c, a), b),
      sub(c, b), add(add(c, a), b), sub(c, a),
    ];
    const keys = new Set(m.map((x) => qs(x)));
    if (keys.size !== 9) return null;
    if (m.filter((x) => x.n < 0).length < 3) return null;
    return m;
  });
  const S = mul(cells[4], Q(3));
  const gapCount = level === 1 ? 2 : level === 2 ? 4 : 5;
  const gaps = retry(() => {
    const g = new Set(sample(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8], gapCount));
    return solveOrder(g, level !== 3) ? g : null;
  });
  const order = solveOrder(gaps, level !== 3)!;
  const shownCell = cells.find((_, i) => !gaps.has(i))!;
  const grid = (withGaps = true): Content => ({
    t: "table",
    rows: [0, 1, 2].map((r) => [0, 1, 2].map((k) => {
      const i = r * 3 + k;
      if (gaps.has(i) && !withGaps) return [""];
      return gaps.has(i) ? gq(cells[i], sty, [qm(neg(cells[i]), "Prüfe das Vorzeichen: Rechne die Summe der Reihe nach.")]) : [qs(cells[i])];
    })),
  });
  const how = `Magische Summe ${qs(S)}: ` + order.map(({ cell, line }) => `${qs(S)}${line.filter((i) => i !== cell).map((i) => ` − ${qp(cells[i])}`).join("")} = ${qs(cells[cell])}`).join(" | ");
  if (level === 3) {
    const full = LINES_3x3.find((l) => l.every((i) => !gaps.has(i)))!;
    return {
      intro: [text("In einem magischen Quadrat haben alle Zeilen, Spalten und beide Diagonalen dieselbe Summe.")],
      steps: [
        step("Bestimme zuerst die magische Summe.",
          [grid(false), text("Magische Summe: ", ...gq(S, "dec"))],
          `Addiere die drei Zahlen der vollständigen Linie ${full.map((i, k) => (k === 0 ? qs(cells[i]) : qp(cells[i]))).join(" + ")}. Welche Summe ergibt sich?`,
          `${full.map((i) => qs(cells[i])).join(" + ")} = ${qs(S)}`.replace(/\+ −/g, "− ")),
        step("Ergänze jetzt die fehlenden Zahlen.", [grid()], `Die Zahl ${qs(shownCell)} steht schon im Quadrat. In welcher Linie fehlt nur noch eine Zahl?`, how),
      ],
    };
  }
  return {
    intro: [text(`In diesem magischen Quadrat ist die Summe jeder Zeile, jeder Spalte und beider Diagonalen ${qs(S)}.`)],
    steps: [step("Ergänze die fehlenden Zahlen.", [grid()],
      `Die magische Summe ist ${qs(S)}. In welcher Linie fehlt nur noch eine Zahl?`,
      how)],
  };
}

// ===========================================================================
// 3.9 Rechengesetze

function gesetzErkennen(level: Level, rng: Rng): Draft {
  const r = () => (coin(rng, 0.5) ? rInt(rng, 2, 15) : rDec(rng, 0.1, 9.9, 1));
  const P = (x: Q) => qp(x);
  const S = (x: Q) => qs(x);
  /** drei verschiedene Zahlen (keine Umformung mit gleichen Seiten) */
  const r3 = (): [Q, Q, Q] => retry(() => {
    const v: [Q, Q, Q] = [r(), r(), r()];
    return new Set(v.map((x) => qs(x))).size === 3 ? v : null;
  });
  const make: Record<string, () => string> = {
    kga: () => { const [a, b] = r3(); return `${S(a)} + ${P(b)} = ${S(b)} + ${P(a)}`; },
    kgm: () => { const [a, b] = r3(); return `${S(a)} · ${P(b)} = ${S(b)} · ${P(a)}`; },
    aga: () => { const [a, b, c] = r3(); return `(${S(a)} + ${P(b)}) + ${P(c)} = ${S(a)} + (${S(b)} + ${P(c)})`; },
    agm: () => { const [a, b, c] = r3(); return `(${S(a)} · ${P(b)}) · ${P(c)} = ${S(a)} · (${S(b)} · ${P(c)})`; },
    kga2: () => { const [a, b, c] = r3(); return `(${S(a)} + ${P(b)}) + ${P(c)} = (${S(b)} + ${P(a)}) + ${P(c)}`; },
    dgm: () => { const [a, b, c] = r3(); const op = coin(rng) ? "+" : "−"; return `${S(a)} · (${S(b)} ${op} ${P(c)}) = ${S(a)} · ${P(b)} ${op} ${P(a)} · ${P(c)}`; },
    dgk: () => { const [a, b, c] = r3(); const op = coin(rng) ? "+" : "−"; return `${S(a)} · ${P(b)} ${op} ${P(a)} · ${P(c)} = ${S(a)} · (${S(b)} ${op} ${P(c)})`; },
  };
  let options: string[];
  let kinds: { key: string; ans: number }[];
  if (level === 1) {
    options = ["Kommutativgesetz der Addition", "Kommutativgesetz der Multiplikation"];
    const ks = ["kga", "kgm", pick(rng, ["kga", "kgm"])]; // Katalog: leicht = nur Kommutativgesetz
    const ansOf: Record<string, number> = { kga: 0, kgm: 1 };
    kinds = shuffle(rng, ks).map((k) => ({ key: k, ans: ansOf[k] }));
  } else if (level === 2) {
    options = ["Kommutativgesetz der Addition", "Kommutativgesetz der Multiplikation", "Assoziativgesetz der Addition", "Assoziativgesetz der Multiplikation"];
    const pool = [{ key: "aga", ans: 2 }, { key: "agm", ans: 3 }, { key: "kga", ans: 0 }, { key: "kgm", ans: 1 }, { key: "kga2", ans: 0 }];
    kinds = shuffle(rng, [pool[0], pool[1], pick(rng, pool.slice(2))]);
  } else {
    options = ["Kommutativgesetz", "Assoziativgesetz", "Distributivgesetz (ausmultiplizieren)", "Distributivgesetz (ausklammern)"];
    const pool = [{ key: "dgm", ans: 2 }, { key: "dgk", ans: 3 }, pick(rng, [{ key: "kga", ans: 0 }, { key: "kgm", ans: 0 }, { key: "kga2", ans: 0 }]), pick(rng, [{ key: "aga", ans: 1 }, { key: "agm", ans: 1 }])];
    // manchmal kommt ein Gesetz zweimal vor (kein Raten per Ausschluss)
    if (coin(rng, 0.5)) {
      const i = randInt(rng, 0, 3);
      const j = (i + randInt(rng, 1, 3)) % 4;
      pool[i] = { ...pool[j] };
      if (pool[i].key === "kga" || pool[i].key === "kgm" || pool[i].key === "kga2") pool[i] = { key: pick(rng, ["kga", "kgm"]), ans: 0 };
    }
    kinds = shuffle(rng, pool);
  }
  const msg = (correct: number, chosen: number): string => {
    if (level === 1) return correct === 0 ? "Zwischen den Zahlen steht ein Plus – es wurden nur die Summanden vertauscht (Kommutativgesetz der Addition)." : "Zwischen den Zahlen steht ein Mal – es wurden nur die Faktoren vertauscht (Kommutativgesetz der Multiplikation).";
    if (level === 2) return correct < 2
      ? "Die Zahlen wurden vertauscht, nicht neu geklammert – das ist das Kommutativgesetz."
      : "Die Reihenfolge der Zahlen blieb gleich; nur die Klammern wurden verschoben – das ist das Assoziativgesetz.";
    if (correct === 0) return chosen === 1 ? "Die Zahlen wurden vertauscht, nicht neu geklammert." : chosen === 2 ? "Die Zahlen wurden nur vertauscht – kein Faktor wird auf eine Summe verteilt." : "Hier wird nichts ausgeklammert – die Faktoren wurden vertauscht.";
    if (correct === 1) return chosen === 0 ? "Die Reihenfolge blieb gleich; nur die Klammern wurden verschoben." : chosen === 2 ? "Kein Faktor wird auf eine Summe verteilt – nur die Klammern wurden anders gesetzt." : "Nichts wird ausgeklammert – nur die Klammern wurden verschoben.";
    if (correct === 2) return chosen === 3 ? "Hier wird ausmultipliziert, nicht ausgeklammert: Der Faktor steht vor der Klammer." : "Der Faktor wird auf beide Summanden verteilt – das ist das Distributivgesetz.";
    return chosen === 2 ? "Hier wird ausgeklammert, nicht ausmultipliziert: Der gemeinsame Faktor wird vor die Klammer gezogen." : "Der gemeinsame Faktor wird ausgeklammert – das ist das Distributivgesetz.";
  };
  const rows = kinds.map((k) => ({ s: make[k.key](), ans: k.ans }));
  const firstRetry = (() => {
    if (level === 3) return undefined;
    const s = rows[0].s;
    const a = rows[0].ans;
    if (level === 1) return `Bei ${s}: Links und rechts stehen dieselben zwei Zahlen, nur in anderer Reihenfolge.`;
    return a < 2
      ? `Bei ${s}: Links und rechts stehen dieselben zwei Zahlen, nur in anderer Reihenfolge.`
      : `Bei ${s}: Die Reihenfolge der Zahlen bleibt gleich, nur die Klammern sitzen anders.`;
  })();
  const first = {
    ...step(
      "Welches Rechengesetz wurde angewendet?",
      [table(["Umformung", "Gesetz"], rows.map((row) => [[row.s], [selectM(options, row.ans, (_, i) => msg(row.ans, i))]]))],
      level === 3
        ? `Bei ${rows[0].s}: Wurde vertauscht, umgeklammert oder ein Faktor auf eine Summe verteilt?`
        : level === 1
          ? `Bei ${rows[0].s}: Welche zwei Zahlen wurden vertauscht? Steht dazwischen ein Plus oder ein Mal?`
          : `Bei ${rows[0].s}: Wurden Zahlen vertauscht oder nur die Klammern verschoben?`,
      rows.map((row) => `${row.s}: ${options[row.ans]}`).join(" | "),
    ),
    hintRetry: firstRetry,
  };
  if (level !== 3) return { steps: [first] };
  const [ea, eb, ec] = r3();
  const eop = coin(rng) ? "+" : "−";
  const badKind = retry(() => {
    const k = randInt(rng, 0, 2);
    const va = val(ea), vb = val(eb), vc = val(ec);
    const sg = eop === "+" ? 1 : -1;
    const correct = va * (vb + sg * vc);
    const cand = k === 0 ? va * vb + sg * vc : k === 1 ? vb + va * vc : va * vb + va + sg * vc;
    return Math.abs(cand - correct) < 1e-9 ? null : k;
  });
  const showBad = badKind === 0
    ? `${S(ea)} · (${S(eb)} ${eop} ${P(ec)}) = ${S(ea)} · ${P(eb)} ${eop} ${P(ec)}`
    : badKind === 1
      ? `${S(ea)} · (${S(eb)} ${eop} ${P(ec)}) = ${S(eb)} ${eop} ${S(ea)} · ${P(ec)}`
      : `${S(ea)} · (${S(eb)} ${eop} ${P(ec)}) = ${S(ea)} · ${P(eb)} ${eop} ${S(ea)} ${eop} ${P(ec)}`;
  const showFix = `${S(ea)} · (${S(eb)} ${eop} ${P(ec)}) = ${S(ea)} · ${P(eb)} ${eop} ${S(ea)} · ${P(ec)}`;
  const good = coin(rng);
  const item = good ? showFix : showBad;
  const right = good ? `Richtig: Der Faktor ${S(ea)} wird mit beiden Summanden multipliziert.` : `Falsch: Der Faktor ${S(ea)} muss mit beiden Summanden multipliziert werden.`;
  const wrongs = good
    ? [`Falsch: Der Faktor ${S(ea)} wurde nicht mit beiden Summanden multipliziert.`, "Richtig: Man darf die Klammer beim Multiplizieren einfach weglassen.", "Falsch: Das Distributivgesetz gilt nur für die Addition."]
    : ["Richtig: Die Klammer wurde richtig aufgelöst.", `Falsch: Der Faktor gehört nur zum zweiten Summanden.`, "Richtig: Das Distributivgesetz gilt hier nicht."];
  const inner = eop === "+" ? add(eb, ec) : sub(eb, ec);
  const extra = { ...step(
    "Ist diese Umformung mit dem Distributivgesetz richtig?",
    [text(item), choiceM(rng, right, wrongs, (o) => o.startsWith("Richtig") ? "Setze Zahlen ein und multipliziere aus: Der Faktor vor der Klammer gehört zu jedem Summanden." : "Prüfe die rechte Seite: Wurde der Faktor vor der Klammer auf beide Summanden verteilt?")],
    `Setze für die erste Zahl ${S(ea)} ein. Ergibt die rechte Seite dasselbe wie die linke?`,
    `${item} – das ist ${good ? "richtig" : "falsch"}: ${showFix}`,
  ), hintRetry: `Rechne zuerst die Klammer: ${S(eb)} ${eop} ${P(ec)} = ${qs(inner)}. Multipliziere dann mit ${S(ea)}.` };
  return { steps: [first, extra] };
}

function vorteilhaftOrdnen(level: Level, rng: Rng): Draft {
  const PAIRS: [number, number][] = [[-0.25, 4], [0.25, -4], [-2.5, 4], [2.5, -4], [-0.5, 2], [0.5, -2], [0.2, -5], [-0.2, 5], [-1.25, 8], [-0.4, 25], [0.75, -4]];
  if (level === 1) {
    const [p, q] = pick(rng, PAIRS).map(dq);
    // eindeutig günstigstes Paar: p · m nicht ganzzahlig, m · q keine glatte Zahl
    const round = (x: Q) => isInt(x) && (Math.abs(x.n) % 10 === 0 || [1, 2, 5].includes(Math.abs(x.n)));
    const m = retry(() => {
      const m = coin(rng, 0.7) ? rInt(rng, 3, 19) : rDec(rng, 1.1, 9.9, 1);
      if (eq(abs(m), abs(p)) || eq(abs(m), abs(q))) return null;
      return isInt(mul(p, m)) || round(mul(m, q)) ? null : m;
    });
    const order = pick(rng, [[p, m, q], [m, p, q], [m, q, p], [q, m, p]]);
    const show = order.map((x, i) => (i === 0 ? qs(x) : qp(x))).join(" · ");
    const r = mul(mul(p, q), m);
    const best = `zuerst ${qs(p)} · ${qp(q)}`;
    const others = [`zuerst ${qs(p)} · ${qp(m)}`, `zuerst ${qs(m)} · ${qp(q)}`];
    return {
      steps: [
        step("Welche Rechnung ist am günstigsten?", [text(show), choiceM(rng, best, others, (o) => `Prüfe diese Reihenfolge: ${o} ergibt keine glatte Zahl – dann wird der Rest im Kopf unhandlich.`)],
          `In ${show}: Welche zwei Faktoren ergeben zusammen eine glatte Zahl?`,
          `${qs(p)} · ${qp(q)} = ${qs(mul(p, q))} – damit geht der Rest im Kopf.`),
        { ...step("Berechne.", [text(ex(`${show} = `, gq(r, "dec", [qm(neg(r), "Zähle die negativen Faktoren.")])))],
          `In ${show}: Welche zwei Faktoren stellst du nebeneinander, damit die Rechnung einfach wird?`,
          `${qs(p)} · ${qp(q)} · ${qp(m)} = ${qs(mul(p, q))} · ${qp(m)} = ${qs(r)}`), hintRetry: `Fasse zuerst ${qs(p)} · ${qp(q)} zusammen: ${qs(mul(p, q))}. Multipliziere dann mit ${qp(m)}.` },
      ],
    };
  }
  if (level === 2) {
    const data = retry(() => {
      const x = rDec(rng, 0.1, 9.9, pick(rng, [1, 1, 2] as const));
      const y = rInt(rng, 2, 20);
      const z = rDec(rng, 0.1, 9.9, 1);
      const w = sub(Q(pick(rng, [0, 10, -10, 5, -5, 1])), z);
      const five = coin(rng);
      const terms = five ? [x, neg(x), y, z, w] : [x, neg(x), y, z];
      if (terms.some((v) => v.n === 0) || new Set(terms.map((v) => qs(v))).size !== terms.length) return null;
      const order = shuffle(rng, terms);
      if (Math.abs(order.indexOf(terms[0]) - order.indexOf(terms[1])) === 1) return null;
      return { order, x, y, z, w, five };
    });
    const { order, x, y, z, w, five } = data;
    const r = sum(order);
    const show = order.map((v, i) => (i === 0 ? qs(v) : ` + ${qp(v)}`)).join("");
    return {
      steps: [{ ...step("Berechne vorteilhaft.", [text(ex(`${show} = `, gq(r, "dec", [qm(neg(r), "Prüfe das Vorzeichen.")])))],
        `In ${show}: Welche zwei Summanden ergeben zusammen 0 oder eine glatte Zahl?`,
        `${qs(x)} + ${qp(neg(x))} = 0` + (five ? `; ${qs(z)} + ${qp(w)} = ${qs(add(z, w))}; ${qs(add(z, w))} + ${qp(y)} = ${qs(r)}` : `; ${qs(y)} + ${qp(z)} = ${qs(r)}`)), hintRetry: eq(r, Q(0))
        ? `In ${show}: Fasse zuerst ${qs(x)} und ${qp(neg(x))} zusammen, danach die übrigen Summanden.`
        : `In ${show}: Fasse zuerst ${qs(x)} und ${qp(neg(x))} zusammen, das ergibt 0. Addiere dann die übrigen Summanden.` }],
    };
  }
  if (coin(rng)) {
    const [p, q] = pick(rng, PAIRS).map(dq);
    const [u, v] = pick(rng, PAIRS.filter((x) => x[0] !== val(p))).map(dq);
    const m = rInt(rng, 2, 13);
    const facs = shuffle(rng, [p, q, u, v, m]);
    const r = prodQ(facs);
    const show = facs.map((x, i) => (i === 0 ? qs(x) : qp(x))).join(" · ");
    const pairProd = mul(p, q);
    return {
      steps: [{ ...step("Berechne vorteilhaft.", [text(ex(`${show} = `, gq(r, "dec", [qm(neg(r), "Zähle die negativen Faktoren: gerade Anzahl → positiv.")])))],
        `In ${show}: Welche zwei Faktoren ergeben zusammen eine glatte Zahl?`,
        `(${qs(p)} · ${qp(q)}) · (${qs(u)} · ${qp(v)}) · ${qp(m)} = ${qs(mul(p, q))} · ${qp(mul(u, v))} · ${qp(m)} = ${qs(r)}`), hintRetry: eq(pairProd, r)
        ? `In ${show}: Fasse zuerst ${qs(p)} und ${qp(q)} zu einem Produkt zusammen, dann die übrigen Faktoren.`
        : `Fasse zuerst ${qs(p)} · ${qp(q)} zusammen: ${qs(pairProd)}. Multipliziere dann die übrigen Faktoren.` }],
    };
  }
  const pairs: [Q, Q][] = [];
  const t = retry(() => {
    pairs.length = 0;
    for (let i = 0; i < 3; i++) {
      const x = rDec(rng, 0.1, 9.9, pick(rng, [1, 2] as const));
      const target = Q(pick(rng, [0, 0, 10, -10, 1, -1, 5, -5]));
      pairs.push([x, sub(target, x)]);
    }
    const terms = pairs.flat();
    if (terms.some((v) => v.n === 0) || new Set(terms.map((v) => qs(v))).size !== terms.length) return null;
    const order = shuffle(rng, terms);
    for (const [x, y] of pairs) if (Math.abs(order.indexOf(x) - order.indexOf(y)) === 1) return null;
    return order;
  });
  const r = sum(t);
  const safePair = pairs.find(([x, y]) => !eq(add(x, y), r)) ?? null;
  return {
    steps: [{ ...step("Berechne vorteilhaft.", [text(ex(`${chainText(t)} = `, gq(r, "dec", [qm(neg(r), "Prüfe das Vorzeichen.")])))],
      `In ${chainText(t)}: Welche zwei Summanden ergeben zusammen 0 oder eine glatte Zahl?`,
      `${pairs.map(([x, y]) => `(${chainText([x, y])}) = ${qs(add(x, y))}`).join("; ")} → Ergebnis ${qs(r)}`), hintRetry: safePair
      ? `Fasse zuerst ${chainText(safePair)} zusammen. Das ergibt ${qs(add(safePair[0], safePair[1]))}, addiere dann die übrigen Summanden.`
      : `Fasse zuerst zwei Summanden zusammen, die eine glatte Zahl ergeben. Addiere dann die übrigen Summanden.` }],
  };
}

const prodQ = (list: readonly Q[]) => list.reduce(mul, Q(1));

function ausklammern(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const data = retry(() => {
      const d1 = pick(rng, [2, 3, 4, 6, 8]);
      const d2 = pick(rng, [2, 3, 4, 6, 8].filter((d) => d !== d1));
      const l = (d1 * d2) / gcdN(d1, d2);
      const negAt = randInt(rng, 0, 2);
      const f = Q(l * randInt(rng, 1, 2) * (negAt === 0 ? -1 : 1));
      const a = rFrac(rng, [d1], negAt === 1 ? -1 : 1);
      const b = rFrac(rng, [d2], negAt === 2 ? -1 : 1);
      const op = coin(rng) ? "−" : "+";
      const pa = mul(f, a);
      const pb = mul(f, b);
      const r = op === "−" ? sub(pa, pb) : add(pa, pb);
      if (!isInt(pa) || !isInt(pb) || r.n === 0 && coin(rng, 0.7)) return null;
      return { f, a, b, op, pa, pb, r };
    });
    const { f, a, b, op, pa, pb, r } = data;
    return {
      steps: [step("Multipliziere aus und berechne.",
        [text(ex(qi(f, "int", true), " · (", qi(a, "frac"), ` ${op} `, qi(b, "frac", true), ") = ", gq(pa, "int", [qm(neg(pa), "Achte auf die Vorzeichen der beiden Faktoren.")]), ` ${op} (`, gq(pb, "int", [qm(neg(pb), "Achte auf die Vorzeichen der beiden Faktoren.")]), ") = ", gq(r, "int", [qm(mul(f, op === "−" ? add(a, b) : sub(a, b)), "Achte auf das Rechenzeichen in der Klammer.")])))],
        `Beim Ausmultiplizieren von ${qp(f, "int")} mit der Klammer: Womit multiplizierst du den ersten Bruch?`,
        `${qp(f)} · ${qp(a, "frac")} = ${qs(pa)} | ${qp(f)} · ${qp(b, "frac")} = ${qs(pb)} | ${qs(pa)} ${op} ${qp(pb)} = ${qs(r)}`)],
    };
  }
  if (level === 1 && coin(rng, 0.5)) {
    const COPRIME: [number, number][] = [[2, 3], [2, 5], [3, 4], [3, 5], [4, 5], [2, 7], [3, 7], [4, 7], [5, 6], [3, 8], [5, 8], [7, 8], [2, 9], [4, 9], [5, 9], [7, 9], [8, 9], [2, 11], [3, 11], [4, 11], [5, 11], [6, 11], [7, 11], [8, 11], [9, 11], [10, 11]];
    const { f, a, b, op, pa, pb, r } = retry(() => {
      const [a0, b0] = pick(rng, COPRIME);
      let a = Q(b0);
      let b = Q(a0);
      if (coin(rng) && a.n < b.n) [a, b] = [b, a];
      const f = Q(randInt(rng, 3, 9));
      const op = coin(rng) ? "+" : "−";
      let pa = mul(f, a);
      let pb = mul(f, b);
      if (op === "−" && cmp(pa, pb) < 0) { [a, b] = [b, a]; [pa, pb] = [pb, pa]; }
      const r = op === "+" ? add(pa, pb) : sub(pa, pb);
      return { f, a, b, op, pa, pb, r };
    });
    return {
      steps: [step(
        "Klammere den größten gemeinsamen Faktor aus und berechne.",
        [text(ex(
          `${qs(pa)} ${op} ${qs(pb)} = `,
          gq(f, "int", [qm(neg(f), "Der gemeinsame Faktor ist positiv.")]),
          " · (",
          gq(a, "int", [qm(b, "Das ist der andere Faktor der zweiten Zahl.")]),
          ` ${op} `,
          gq(b, "int", [qm(a, "Das ist der andere Faktor der ersten Zahl.")]),
          ") = ",
          gq(r, "int", [qm(neg(r), "Prüfe das Vorzeichen des Produkts.")]),
        ))],
        `In ${qs(pa)} ${op} ${qs(pb)}: Welche Zahl steckt als Faktor in beiden Zahlen?`,
        `${qs(f)} · (${qs(a)} ${op} ${qs(b)}) = ${qs(f)} · ${qs(op === "+" ? add(a, b) : sub(a, b))} = ${qs(r)}`,
      )],
    };
  }
  const data = retry(() => {
    const decimal = coin(rng, 0.4);
    const f = decimal ? rDec(rng, 0.1, 2.5, 1, level === 2 ? -1 : 1) : rInt(rng, 2, 19, level === 2 ? -1 : 1);
    const target = Q(pick(rng, decimal ? [10, -10, 1, -1] : level === 1 ? [10, -10, 20, -20] : [10, -10, 20, -20, 100, -100]));
    const a = decimal ? rDec(rng, 0.1, 9.9, 1) : rInt(rng, 2, Math.abs(target.n) >= 100 ? 60 : 30);
    const op = coin(rng) ? "+" : "−";
    const b = op === "+" ? sub(target, a) : sub(a, target);
    if (b.n === 0 || eq(abs(a), abs(b)) || Math.abs(val(b)) > (decimal ? 20 : 150)) return null;
    return { f, a, b, op, target, r: mul(f, target) };
  });
  const { f, a, b, op, target, r } = data;
  const fs = qp(f);
  return {
    steps: [{ ...step(
      level === 1 ? "Klammere den gemeinsamen Faktor aus und berechne." : "Klammere den gemeinsamen Faktor mit seinem Vorzeichen aus und berechne.",
      [text(ex(
        `${fs} · ${qp(a)} ${op} ${fs} · ${qp(b)} = `,
        gq(f, "dec", [qm(neg(f), "Der gemeinsame Faktor behält sein Vorzeichen.")]),
        ` · (${qs(a)} ${op} ${qp(b)}) = `,
        gq(r, "dec", [qm(neg(r), "Prüfe das Vorzeichen des Produkts.")]),
      ))],
      `In ${fs} · ${qp(a)} ${op} ${fs} · ${qp(b)}: Welcher Faktor steht vor beiden Produkten?`,
      `${fs} · (${qs(a)} ${op} ${qp(b)}) = ${fs} · ${qp(target)} = ${qs(r)}`,
    ), hintRetry: eq(target, r)
      ? `Rechne zuerst die Klammer aus. Multipliziere das Ergebnis dann mit ${fs}.`
      : `Vor beiden Produkten steht derselbe Faktor. Schreibe ihn einmal vor die Klammer und rechne dann die Klammer aus.` }],
  };
}

const gcdN = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdN(b, a % b));

// rat-klammern-setzen ------------------------------------------------------------------------

type Span = [number, number];

function withSpans(nums: Q[], ops: Op[], spans: Span[]): Tok[] {
  const toks: Tok[] = [];
  nums.forEach((n, i) => {
    const opens = spans.filter((s) => s[0] === i).sort((x, y) => y[1] - x[1]);
    const closes = spans.filter((s) => s[1] === i);
    if (i > 0) toks.push(ops[i - 1]);
    opens.forEach(() => toks.push("("));
    toks.push(n);
    closes.forEach(() => toks.push(")"));
  });
  return toks;
}

function klammernSetzen(level: Level, rng: Rng): Draft {
  const n = level === 1 ? 3 : level === 2 ? 4 : 5;
  const allSpans: Span[] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (!(i === 0 && j === n - 1)) allSpans.push([i, j]);
  const candidates: Span[][] = [[]];
  if (level === 3) {
    allSpans.forEach((s, i) => allSpans.slice(i + 1).forEach((t) => {
      const disjoint = s[1] < t[0] || t[1] < s[0];
      const nested = (s[0] <= t[0] && t[1] <= s[1]) || (t[0] <= s[0] && s[1] <= t[1]);
      if (disjoint || nested) candidates.push([s, t]);
    }));
    allSpans.forEach((s) => candidates.push([s]));
  } else allSpans.forEach((s) => candidates.push([s]));
  const data = retry(() => {
    const nums = Array.from({ length: n }, (_, i) => Q(randInt(rng, 2, 9) * (i === 0 && coin(rng, level === 1 ? 0.7 : 0.5) ? -1 : 1)));
    const ops = Array.from({ length: n - 1 }, () => pick(rng, ["+", "−", "·", "·", "−"] as Op[]));
    if (!ops.includes("·") || !(ops.includes("+") || ops.includes("−"))) return null;
    const plain = evalToks(withSpans(nums, ops, []));
    const scored = candidates.map((sp) => ({ sp, v: evalToks(withSpans(nums, ops, sp)), s: toksText(withSpans(nums, ops, sp)) }));
    const pickC = scored.filter((c) => c.v && isInt(c.v) && Math.abs(c.v.n) <= 150 && (!plain || !eq(c.v, plain)) && scored.filter((d) => d.v && eq(d.v, c.v!)).length === 1);
    if (!pickC.length) return null;
    const correct = pick(rng, pickC);
    const distract = shuffle(rng, scored.filter((c) => c !== correct && (!c.v || !eq(c.v, correct.v!))));
    const seen = new Set([correct.s]);
    const wrong: string[] = [];
    for (const d of distract) { if (!seen.has(d.s)) { seen.add(d.s); wrong.push(d.s); } if (wrong.length === 3) break; }
    if (wrong.length < 2) return null;
    return { nums, ops, correct, wrong, plain };
  });
  const bare = toksText(withSpans(data.nums, data.ops, []));
  return {
    intro: [text(`${bare}`)],
    steps: [{ ...step(
      `Wo müssen Klammern stehen, damit das Ergebnis ${qs(data.correct.v!)} ist?`,
      [choice(rng, data.correct.s, data.wrong)],
      `Rechne ${bare} zuerst ohne Klammern aus. Wie weit ist das Ergebnis von ${qs(data.correct.v!)} entfernt?`,
      `${data.correct.s} = ${qs(data.correct.v!)}${data.plain ? ` (ohne Klammern: ${qs(data.plain)})` : ""}`,
    ), hintRetry: data.plain
      ? `Rechne zuerst ohne Klammern: ${bare} = ${qs(data.plain)}. Vergleiche das Ergebnis dann mit ${qs(data.correct.v!)}.`
      : `Rechne die Aufgabe zuerst ohne Klammern aus. Vergleiche das Ergebnis dann mit ${qs(data.correct.v!)}.` }],
  };
}

// rat-aussagen-pruefen ---------------------------------------------------------------------------

interface Claim { s: string; ok: boolean; hint: string; counter?: () => { right: string; wrong: string[] } }

function claims(level: Level, rng: Rng): Claim[] {
  const n = () => randInt(rng, 2, 12);
  const f = (x: number) => qs(Q(x));
  if (level === 1) {
    return [
      { s: "Die Summe zweier negativer Zahlen ist immer negativ.", ok: true, hint: "Addiere zwei negative Zahlen: Beide Beträge kommen zusammen, das Ergebnis bleibt links von der 0." },
      { s: "Die Summe dreier negativer Zahlen ist immer negativ.", ok: true, hint: "Auch bei drei negativen Summanden kommen nur Beträge zusammen – das Ergebnis bleibt negativ." },
      { s: "Eine Zahl plus ihre Gegenzahl ergibt immer 0.", ok: true, hint: "Gegenzahlen heben sich auf: −a + a = 0." },
      { s: "Addiert man eine negative Zahl, wird das Ergebnis kleiner.", ok: true, hint: "Eine negative Zahl addieren heißt auf der Zahlengeraden nach links gehen – das Ergebnis wird kleiner." },
      {
        s: "Die Summe einer positiven und einer negativen Zahl ist immer positiv.", ok: false,
        hint: "Probiere 2 + (−5): Die Summe kann negativ sein, wenn der negative Betrag größer ist.",
        counter: () => { const a = n(); const b = a + randInt(rng, 1, 8); const c = n(); const d = c + randInt(rng, 1, 8); return { right: `${a} + (−${b}) = ${f(a - b)}`, wrong: [`${d} + (−${c}) = ${f(d - c)}`, `−${a} + (−${b}) = −${f(a + b)}`, `${a} + ${b} = ${f(a + b)}`] }; },
      },
      {
        s: "Die Summe einer positiven und einer negativen Zahl ist immer negativ.", ok: false,
        hint: "Probiere 5 + (−2): Die Summe kann positiv sein, wenn der positive Betrag größer ist.",
        counter: () => { const a = n(); const b = a + randInt(rng, 1, 8); return { right: `${b} + (−${a}) = ${f(b - a)}`, wrong: [`${a} + (−${b}) = ${f(a - b)}`, `−${a} + (−${b}) = −${f(a + b)}`, `−${b} + ${a} = ${f(a - b)}`] }; },
      },
      {
        s: "Die Summe zweier Zahlen ist immer größer als jeder der beiden Summanden.", ok: false,
        hint: "Probiere 2 + (−3) = −1: Das Ergebnis ist kleiner als 2.",
        counter: () => { const a = n(); const b = n(); return { right: `${a} + (−${b}) = ${f(a - b)}`, wrong: [`${a} + ${b} = ${f(a + b)}`, `${a} + ${f(b + 1)} = ${f(a + b + 1)}`, `${b} + ${f(a + 2)} = ${f(a + b + 2)}`] }; },
      },
    ];
  }
  if (level === 2) {
    return [
      { s: "Subtrahiert man eine negative Zahl, wird das Ergebnis größer.", ok: true, hint: "−(−3) = +3: Eine negative Zahl zu subtrahieren heißt, ihre Gegenzahl zu addieren." },
      { s: "a − b und b − a sind Gegenzahlen.", ok: true, hint: "Setze Zahlen ein: 5 − 3 = 2 und 3 − 5 = −2 sind Gegenzahlen." },
      { s: "Eine negative Zahl minus eine positive Zahl ergibt immer eine negative Zahl.", ok: true, hint: "−3 − 4 = −7: Von einer negativen Zahl gehst du weiter nach links." },
      { s: "Eine positive Zahl minus eine negative Zahl ergibt immer eine positive Zahl.", ok: true, hint: "3 − (−4) = 7: Du addierst die Gegenzahl, das Ergebnis ist positiv." },
      {
        s: "Die Differenz zweier negativer Zahlen ist immer negativ.", ok: false,
        hint: "Probiere −3 − (−5) = 2: Das Ergebnis kann positiv sein.",
        counter: () => { const a = n(); const b = a + randInt(rng, 1, 8); return { right: `−${a} − (−${b}) = ${f(b - a)}`, wrong: [`−${b} − (−${a}) = −${f(b - a)}`, `−${a} − ${b} = −${f(a + b)}`, `${a} − ${b} = ${f(a - b)}`] }; },
      },
      {
        s: "Eine Differenz ist immer kleiner als die erste Zahl.", ok: false,
        hint: "Probiere 3 − (−2) = 5: Das Ergebnis ist größer als 3.",
        counter: () => { const a = n(); const b = n(); return { right: `${a} − (−${b}) = ${f(a + b)}`, wrong: [`${a} − ${b} = ${f(a - b)}`, `−${a} − ${b} = −${f(a + b)}`, `${f(a + b)} − ${a} = ${b}`] }; },
      },
      {
        s: "Die Differenz zweier positiver Zahlen ist immer positiv.", ok: false,
        hint: "Probiere 2 − 5 = −3: Das Ergebnis kann negativ sein.",
        counter: () => { const a = n(); const b = a + randInt(rng, 1, 8); return { right: `${a} − ${b} = ${f(a - b)}`, wrong: [`${b} − ${a} = ${f(b - a)}`, `${a} − (−${b}) = ${f(a + b)}`, `−${a} − ${b} = −${f(a + b)}`] }; },
      },
    ];
  }
  return [
    { s: "Ein Produkt aus drei negativen Faktoren ist negativ.", ok: true, hint: "Zähle die negativen Faktoren: drei ist ungerade, also ist das Produkt negativ." },
    { s: "Der Quotient zweier negativer Zahlen ist positiv.", ok: true, hint: "Minus durch Minus ergibt Plus." },
    { s: "Das Quadrat einer Zahl ist nie negativ.", ok: true, hint: "Eine Zahl mit sich selbst multipliziert: Minus mal Minus ergibt Plus." },
    { s: "Multipliziert man eine Zahl mit −1, erhält man ihre Gegenzahl.", ok: true, hint: "3 · (−1) = −3: Der Betrag bleibt, das Vorzeichen dreht sich." },
    {
      s: "Ein Produkt aus vier negativen Faktoren ist negativ.", ok: false,
      hint: "Probiere (−1) · (−1) · (−2) · (−2) = 4: Vier negative Faktoren ergeben Plus.",
      counter: () => { const a = n(); const b = randInt(rng, 2, 3); return { right: `(−${a}) · (−1) · (−${b}) · (−1) = ${f(a * b)}`, wrong: [`(−${a}) · (−1) · (−${b}) = −${f(a * b)}`, `(−${a}) · 1 · ${b} · (−1) = ${f(a * b)}`, `(−${a}) · (−${b}) · 1 · (−1) = −${f(a * b)}`] }; },
    },
    {
      s: "Das Produkt zweier Zahlen ist immer größer als jeder der beiden Faktoren.", ok: false,
      hint: "Probiere 3 · (−4) = −12: Das Produkt ist kleiner als 3.",
      counter: () => { const a = n(); const b = n(); return { right: `${a} · (−${b}) = −${f(a * b)}`, wrong: [`${a} · ${b} = ${f(a * b)}`, `(−${a}) · (−${b}) = ${f(a * b)}`, `${f(a + 1)} · ${b} = ${f((a + 1) * b)}`] }; },
    },
    {
      s: "Teilt man eine Zahl durch eine negative Zahl, wird das Ergebnis kleiner.", ok: false,
      hint: "Probiere (−12) : (−3) = 4: Das Ergebnis ist größer als −12.",
      counter: () => { const b = randInt(rng, 2, 6); const q = randInt(rng, 2, 9); return { right: `(−${f(b * q)}) : (−${b}) = ${q}`, wrong: [`${f(b * q)} : (−${b}) = −${q}`, `${f(b * q)} : ${b} = ${q}`, `(−${f(b * q)}) : ${b} = −${q}`] }; },
    },
    {
      s: "Das Quadrat einer Zahl ist immer größer als die Zahl selbst.", ok: false,
      hint: "Probiere 0,5² = 0,25: Das Quadrat ist kleiner als 0,5.",
      counter: () => { const k = pick(rng, [["0,5", "0,25"], ["0,1", "0,01"], ["0,2", "0,04"], ["0,3", "0,09"]]); const m = randInt(rng, 2, 9); return { right: `${k[0]}² = ${k[1]}`, wrong: [`${m}² = ${f(m * m)}`, `(−${m})² = ${f(m * m)}`, `(−${k[0]})² = ${k[1]}`] }; },
    },
  ];
}

function aussagenPruefen(level: Level, rng: Rng): Draft {
  const pool = claims(level, rng);
  const chosen = retry(() => {
    const c = sample(rng, pool, 3);
    return c.some((x) => !x.ok) ? c : null;
  });
  const falseOne = pick(rng, chosen.filter((c) => !c.ok));
  const cx = falseOne.counter!();
  return {
    steps: [
      step(
        "Stimmt die Aussage?",
        [table(["Aussage", "Urteil"], chosen.map((c) => [[c.s], [{ ...sel(TF, c.ok ? 0 : 1), mistakes: [{ option: c.ok ? 1 : 0, message: c.hint }] }]]))],
        `„${chosen[0].s}“: Nimm 2 Zahlen, die zur Voraussetzung passen. Prüfe so auch die anderen Aussagen.`,
        chosen.map((c) => `${c.s} → ${c.ok ? "stimmt" : "stimmt nicht"}`).join(" | "),
      ),
      step(
        `Welches Beispiel widerlegt die Aussage „${falseOne.s}“?`,
        [choiceM(rng, cx.right, cx.wrong, (o) => `Prüfe ${o}: Erfüllt das Beispiel die Voraussetzung und widerspricht trotzdem der Behauptung?`)],
        `„${falseOne.s}“ Prüfe mit 1 und −1.`,
        `${cx.right} – das passt zur Voraussetzung, aber nicht zur Behauptung.`,
      ),
    ],
  };
}

// ===========================================================================
// Streifzug: Rechenspiele

function rekord(level: Level, rng: Rng): Draft {
  const n = level === 1 ? 3 : level === 2 ? 4 : 5;
  const opsAll: Op[] = level === 3 ? ["+", "−", "·", ":"] : ["+", "−"];
  const goals = [
    { key: "max", text: "möglichst groß" },
    { key: "min", text: "möglichst klein" },
    { key: "zero", text: "möglichst nah an 0" },
  ] as const;
  const scoreOf = (v: Q, key: string) => (key === "max" ? val(v) : key === "min" ? -val(v) : -Math.abs(val(v)));
  const data = retry(() => {
    const nums = Array.from({ length: n }, () => Q(randInt(rng, 2, level === 3 ? 5 : 15) * (coin(rng) ? 1 : -1)));
    if (!nums.some((x) => x.n < 0)) return null;
    const goal = pick(rng, goals);
    const combos: Op[][] = [];
    const rec = (acc: Op[]) => { if (acc.length === n - 1) { combos.push(acc); return; } for (const o of opsAll) rec([...acc, o]); };
    rec([]);
    const scored = combos.map((ops) => {
      const toks: Tok[] = [nums[0]];
      ops.forEach((o, i) => toks.push(o, nums[i + 1]));
      return { ops, v: evalToks(toks) };
    }).filter((c) => c.v !== null) as { ops: Op[]; v: Q }[];
    const score = (v: Q) => scoreOf(v, goal.key);
    const best = Math.max(...scored.map((c) => score(c.v)));
    const winners = scored.filter((c) => Math.abs(score(c.v) - best) < 1e-9);
    if (winners.length !== 1 || !isInt(winners[0].v) || Math.abs(winners[0].v.n) > 300) return null;
    return { nums, goal, win: winners[0], all: scored };
  });
  const { nums, goal, win, all } = data;
  const optIdx = (o: Op) => opsAll.indexOf(o);
  const changeWord = goal.key === "max" ? "größer" : goal.key === "min" ? "kleiner" : "näher an 0";
  const bestWord = goal.key === "max" ? "größte" : goal.key === "min" ? "kleinste" : "am nächsten an 0 liegende";
  const gapMistakes: QMistake[] = [];
  const seen = new Set<number>([val(win.v)]);
  for (const c of all) {
    if (gapMistakes.length >= 24) break;
    const x = val(c.v);
    if (!isInt(c.v) || !Number.isFinite(x) || seen.has(x) || Math.abs(x) > 500) continue;
    seen.add(x);
    gapMistakes.push(qm(c.v, `Deine Rechenzeichen ergeben ${qs(c.v)}. Für „${goal.text}“ geht es noch ${changeWord}.`));
  }
  const bestWith = (i: number, op: Op): Q => {
    const candidates = all.filter((c) => c.ops[i] === op);
    let bestV = candidates[0].v;
    for (const c of candidates) if (scoreOf(c.v, goal.key) > scoreOf(bestV, goal.key)) bestV = c.v;
    return bestV;
  };
  return {
    intro: [text(level === 3
      ? "Setze zwischen die Zahlen +, −, · oder :. Die Reihenfolge der Zahlen bleibt. Es gilt Punkt vor Strich."
      : "Setze zwischen die Zahlen + oder −. Die Reihenfolge der Zahlen bleibt.")],
    steps: [step(
      `Setze die Rechenzeichen so, dass das Ergebnis ${goal.text} wird.`,
      [
        text(qs(nums[0]), ...win.ops.flatMap((o, i): Inline[] => [" ", selectM(opsAll, optIdx(o), (op) => `Mit ${op} an dieser Stelle ist das ${bestWord} erreichbare Ergebnis ${qs(bestWith(i, op as Op))} – das wird nicht ${goal.text}.`), ` ${qp(nums[i + 1])}`])),
        text("Ergebnis: ", ...gq(win.v, "int", gapMistakes)),
      ],
      level === 3
        ? `Beginne mit ${qs(nums[0])} und ${qp(nums[1])}. Welches Rechenzeichen bringt das Ergebnis näher an dein Ziel?`
        : `Beginne mit ${qs(nums[0])}. Wird das Ergebnis mit + ${qp(nums[1])} oder mit − ${qp(nums[1])} ${goal.key === "max" ? "größer" : goal.key === "min" ? "kleiner" : "näher an 0"}?`,
      `${qs(nums[0])}${win.ops.map((o, i) => ` ${o} ${qp(nums[i + 1])}`).join("")} = ${qs(win.v)}`,
    )],
  };
}

function jongleur(level: Level, rng: Rng): Draft {
  const data = retry(() => {
    const sty: Sty = level === 3 && coin(rng, 0.3) ? "dec" : "int";
    const r = () => (sty === "dec" ? pick(rng, [dq(0.5), dq(-0.5), dq(2.5), dq(-2.5), dq(0.2), dq(-0.2), dq(1.5), dq(-1.5)]) : rInt(rng, 1, level === 1 ? 15 : 12));
    const balls = distinctRows(rng, 6, r, (x) => qs(x));
    if (balls.length < 6 || balls.some((x) => x.n === 0)) return null;
    const kind = level === 1 ? "sum" : level === 2 ? pick(rng, ["diff", "prod"] as const) : pick(rng, ["quot", "square"] as const);
    let a = balls[0];
    let b = balls[1];
    if (kind === "square") { const base = rInt(rng, 2, 6, -1); a = base; b = mul(base, base); balls[0] = a; balls[1] = b; if (new Set(balls.map((x) => qs(x))).size < 6) return null; }
    if (kind === "quot") { const q = rInt(rng, 2, 6); b = balls[1]; a = mul(b, q); balls[0] = a; if (new Set(balls.map((x) => qs(x))).size < 6) return null; }
    const target = kind === "sum" ? add(a, b) : kind === "diff" ? sub(a, b) : kind === "prod" ? mul(a, b) : kind === "quot" ? div(a, b) : b;
    const fits = (x: Q, y: Q) => {
      if (kind === "sum") return eq(add(x, y), target);
      if (kind === "diff") return eq(sub(x, y), target) || eq(sub(y, x), target);
      if (kind === "prod") return eq(mul(x, y), target);
      if (kind === "quot") return (y.n !== 0 && eq(div(x, y), target)) || (x.n !== 0 && eq(div(y, x), target));
      return eq(mul(x, x), y) || eq(mul(y, y), x);
    };
    let hits = 0;
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (fits(balls[i], balls[j])) hits++;
    if (hits !== 1) return null;
    if (kind === "square" && !balls.some((x) => eq(x, neg(b)))) {
      // Falle: die negative Zahl −b soll als Ablenker auftauchen
      const k = balls.findIndex((x, i) => i > 1 && !eq(x, neg(a)));
      balls[k] = neg(b);
      let h2 = 0;
      for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (fits(balls[i], balls[j])) h2++;
      if (h2 !== 1 || new Set(balls.map((x) => qs(x))).size < 6) return null;
    }
    return { balls, a, b, kind, target, sty };
  });
  const { balls, a, b, kind, target } = data;
  const task = kind === "sum" ? `deren Summe ${qs(target)} ist`
    : kind === "diff" ? `bei denen die eine minus die andere ${qs(target)} ergibt`
      : kind === "prod" ? `deren Produkt ${qs(target)} ist`
        : kind === "quot" ? `bei denen die eine geteilt durch die andere ${qs(target)} ergibt`
          : "bei denen die eine das Quadrat der anderen ist";
  const how = kind === "sum" ? `${opS(a, "+", b)} = ${qs(target)}`
    : kind === "diff" ? `${opS(a, "−", b)} = ${qs(target)}`
      : kind === "prod" ? `${opS(a, "·", b)} = ${qs(target)}`
        : kind === "quot" ? `${opS(a, ":", b)} = ${qs(target)}`
          : `(${qs(a)})² = ${qs(b)}`;
  const msg = (o: string, isCorrect: boolean): string => {
    if (isCorrect) return kind === "square" ? "Eine passende Zahl fehlt noch: Prüfe jede nicht gewählte Zahl darauf, ob sie die Basis oder das Quadrat einer anderen ist." : "Eine passende Zahl fehlt noch – prüfe jede nicht gewählte Zahl im Paar.";
    if (kind === "square") return `Prüfe ${o}: Das Quadrat ist das Produkt der Zahl mit sich selbst – nicht ihr Doppeltes oder ihre Gegenzahl.`;
    if (kind === "sum") return `Bilde mit ${o} und einer weiteren Zahl die Summe und vergleiche mit ${qs(target)}.`;
    if (kind === "diff") return `Bilde mit ${o} und einer weiteren Zahl die Differenz und vergleiche mit ${qs(target)}.`;
    if (kind === "prod") return `Bilde mit ${o} und einer weiteren Zahl das Produkt und vergleiche mit ${qs(target)}.`;
    return `Bilde mit ${o} und einer weiteren Zahl den Quotienten und vergleiche mit ${qs(target)}.`;
  };
  return {
    steps: [step(
      `Wähle die zwei Zahlen, ${task}.`,
      [multiChoiceM(rng, [qs(a), qs(b)], balls.filter((x) => !eq(x, a) && !eq(x, b)).map((x) => qs(x)), msg)],
      kind === "square"
        ? `Eine der sechs Zahlen ist das Quadrat einer anderen. Prüfe die Karten: Welche Zahl entsteht, wenn du eine Karte mit sich selbst multiplizierst?`
        : `Die Zielzahl ist ${qs(target)}. Welche Vorzeichen brauchen die beiden Zahlen dann?`,
      how,
    )],
  };
}

function domino(level: Level, rng: Rng): Draft {
  const n = level === 1 ? 4 : level === 2 ? 6 : 8;
  const sty: Sty = level === 3 ? "frac" : "int";
  const makeTask = (): { s: string; v: Q } | null => {
    if (level === 3) {
      const a = rFrac(rng, [2, 3, 4, 6]);
      const b = coin(rng) ? rFrac(rng, [2, 3, 4, 6]) : rInt(rng, 2, 6);
      const op = pick(rng, ["+", "−", "·"] as const);
      const v = op === "+" ? add(a, b) : op === "−" ? sub(a, b) : mul(a, b);
      if (v.d > 12 || Math.abs(v.n) > 20) return null;
      return { s: opS(a, op, b, "frac"), v };
    }
    const op = pick(rng, level === 1 ? ["+", "−"] : ["+", "−", "·", ":"]);
    const a = rInt(rng, 1, level === 1 ? 12 : 9);
    const b = rInt(rng, 1, level === 1 ? 12 : 9);
    if (op === ":") return { s: opS(mul(a, b), ":", b, "int"), v: a };
    const v = op === "+" ? add(a, b) : op === "−" ? sub(a, b) : mul(a, b);
    return { s: opS(a, op, b, "int"), v };
  };
  const chain = retry(() => {
    const tasks = Array.from({ length: n - 1 }, makeTask);
    if (tasks.some((t) => !t)) return null;
    const ts = tasks as { s: string; v: Q }[];
    const results = ts.map((t) => qs(t.v, sty));
    if (new Set(results).size !== results.length || new Set(ts.map((t) => t.s)).size !== ts.length) return null;
    return ts;
  });
  const cards = [`Start  ▸  ${chain[0].s}`, ...chain.slice(1).map((t, i) => `${qs(chain[i].v, sty)}  ▸  ${t.s}`), `${qs(chain[n - 2].v, sty)}  ▸  Ziel`];
  let order = shuffle(rng, cards.map((_, i) => i));
  for (let i = 0; i < 20 && order.every((x, k) => x === k); i++) order = shuffle(rng, order);
  const items = order.map((i) => cards[i]);
  const answer = cards.map((_, i) => order.indexOf(i));
  const reversed = [...answer].reverse();
  const sortMistakes = reversed.some((v, i) => v !== answer[i])
    ? [{ order: reversed, message: "Beginne mit der Start-Karte: Auf jeder Karte steht links das Ergebnis der Aufgabe, die davor gerechnet wurde." }]
    : [];
  return {
    intro: [text("Auf jeder Karte steht links vom ▸ ein Ergebnis, rechts davon eine Aufgabe. Das Ergebnis der Aufgabe steht links auf der nächsten Karte.")],
    steps: [{ ...step(
      "Lege die Karten in die richtige Reihenfolge.",
      [{ t: "sort", items, answer, direction: "beginne mit der Start-Karte", mistakes: sortMistakes }],
      `Auf der Start-Karte steht ${chain[0].s}. Welches Ergebnis suchst du auf der nächsten Karte links?`,
      chain.map((t) => `${t.s} = ${qs(t.v, sty)}`).join("; "),
    ), hintRetry: `Auf der Start-Karte: ${chain[0].s} = ${qs(chain[0].v, sty)}. Suche diesen Wert links auf der nächsten Karte.` }],
  };
}

// rat-add-pfeile ---------------------------------------------------------------------------

/** Zahlengerade passend zu den Zahlen (mindestens 12 Einheiten breit) */
function lineFor(values: number[], step: number): { start: number; end: number; step: number; labelEvery: number } {
  let start = Math.floor(Math.min(0, ...values)) - 1;
  let end = Math.ceil(Math.max(0, ...values)) + 1;
  while (end - start < 12) { if ((end - start) % 2) end++; else start--; }
  const width = end - start;
  return { start, end, step, labelEvery: width <= 14 && step === 1 ? 1 : width <= 16 ? 1 : 2 };
}

function addPfeile(level: Level, rng: Rng): Draft {
  const half = level === 2;
  const { a, b } = retry(() => {
    const a = half ? Q(randInt(rng, -12, 12) || 3, 2) : Q(randInt(rng, -8, 8));
    const b = half ? Q(randInt(rng, -14, 14), 2) : Q(randInt(rng, -9, 9));
    const r = add(a, b);
    if (a.n === 0 || b.n === 0 || r.n === 0 || Math.abs(val(r)) > 10 || (half && isInt(a) && isInt(b))) return null;
    if (a.n > 0 && b.n > 0) return null; // mindestens eine negative Zahl
    if (level === 1 && sgn(a) === sgn(b) && coin(rng, 0.5)) return null; // öfter über die Null
    return { a, b };
  });
  const r = add(a, b);
  const line = lineFor([val(a), val(r)], half ? 0.5 : 1);
  const sty: Sty = half ? "dec" : "int";
  const task = opS(a, "+", b, sty);
  const bw = b.n > 0 ? `${qs(b, sty)} nach rechts` : `${qs(abs(b), sty)} nach links`;
  if (level === 3) {
    const opts = [
      opS(neg(a), "+", neg(b)), opS(a, "+", neg(b)), opS(a, "+", r), opS(r, "+", b), opS(b, "+", a),
    ].filter((o) => o !== task);
    const wrong = [...new Set(opts)].filter((o) => o !== opS(b, "+", a));
    const hintFor = (o: string): string => {
      if (o === opS(neg(a), "+", neg(b))) return `Der erste Pfeil beginnt bei 0 und endet bei ${qs(a)} – nicht bei ${qs(neg(a))}.`;
      if (o === opS(a, "+", neg(b))) return `Der zweite Pfeil zeigt ${bw} – es wird also ${b.n > 0 ? `+${qs(b)}` : `−${qs(abs(b))}`} gerechnet.`;
      if (o === opS(a, "+", r)) return `Der zweite Pfeil zeigt die Zahl ${qs(b)}, nicht das Ergebnis ${qs(r)}.`;
      if (o === opS(r, "+", b)) return `Der erste Pfeil beginnt bei 0 und endet bei ${qs(a)} – nicht bei ${qs(r)}.`;
      return `Lies die Pfeile von links nach rechts: erst die Zahl ${qs(a)} ab 0, dann ${bw}.`;
    };
    return {
      steps: [
        { ...step("Welche Aufgabe zeigen die Pfeile?",
          [{ t: "numberline", line, arrows: [{ from: 0, to: val(a) }, { from: val(a), to: val(r) }] }, choiceM(rng, task, wrong, hintFor)],
          `Der erste Pfeil endet bei ${qs(a)}. Wohin zeigt der zweite Pfeil von dort, und wie weit?`,
          `Erster Pfeil: von 0 bis ${qs(a)}. Zweiter Pfeil: ${bw}. Also ${task}.`),
          hintRetry: `Der zweite Pfeil führt von ${qs(a)} um ${qs(abs(b))} nach ${b.n > 0 ? "rechts" : "links"}. Wie schreibst du das mit einer negativen Zahl?` },
        { ...step("Wie lautet das Ergebnis?",
          [text(ex(`${task} = `, gq(r, sty, addMistakes(a, b))))],
          `Der zweite Pfeil beginnt bei ${qs(a)} und geht ${bw}. ${sgn(a) !== sgn(r) ? "Wie viele Schritte sind es bis zur 0, und wie viele danach?" : "Wird die Zahl dabei größer oder kleiner?"}`,
          `${task} = ${qs(r)}`),
          hintRetry: `Von ${qs(a)} aus ${qs(abs(b))} nach ${b.n > 0 ? "rechts" : "links"}: ${qs(a)} ${b.n > 0 ? "+" : "−"} ${qs(abs(b))}. Welche Zahl erreichst du?` },
      ],
    };
  }
  const place = step(
    `Rechne ${task} an der Zahlengeraden. Setze den Punkt für das Ergebnis der Rechnung.`,
    [{ t: "numberline", line, arrows: [{ from: 0, to: val(a), label: qs(a, sty) }], point: { gap: "point", answer: val(r), tolerance: 0 } }],
    `Der erste Pfeil endet bei ${qs(a, sty)}. Der zweite zeigt ${qs(abs(b), sty)} nach ${b.n > 0 ? "rechts" : "links"}; wo landest du dann?`,
    `Von ${qs(a)} aus ${bw}: Du landest bei ${qs(r)}.`,
  );
  if (level === 2) return { steps: [place] };
  return {
    steps: [
      place,
      step("Schreibe die Rechnung mit Ergebnis auf.",
        [{ t: "numberline", line, arrows: [{ from: 0, to: val(a), label: qs(a) }, { from: val(a), to: val(r), label: b.n > 0 ? `+${qs(b)}` : qs(b) }] },
          text(ex(`${task} = `, gq(r, "int", addMistakes(a, b))))],
        `Der zweite Pfeil startet bei ${qs(a)} und ist ${qs(abs(b))} lang. Welche Zahl steht am Ende?`,
        `${task} = ${qs(r)}`),
    ],
  };
}

// rat-mul-bedingung ---------------------------------------------------------------------------

interface Cond { show: string; accept: string; test: (x: number) => boolean; desc: string; retry: string }

function mulBedingung(level: Level, rng: Rng): Draft {
  const cond: Cond = retry((): Cond | null => {
    const k = randInt(rng, 2, 9) * (coin(rng) ? -1 : 1);
    const K = qs(Q(k));
    const KP = qp(Q(k));
    if (level === 1) {
      const gt = coin(rng);
      const xFirst = coin(rng);
      const pos = (k > 0) === gt;
      return {
        show: `${xFirst ? `x · ${KP}` : `${K} · x`} ${gt ? ">" : "<"} 0`,
        accept: `(${k})*x ${gt ? ">" : "<"} 0`,
        test: (x) => (gt ? k * x > 0 : k * x < 0),
        desc: `Das Produkt ist ${gt ? "positiv" : "negativ"}, also muss x ${pos ? "positiv" : "negativ"} sein: alle x ${pos ? ">" : "<"} 0.`,
        retry: `Bei ${xFirst ? `x · ${KP}` : `${K} · x`} ${gt ? ">" : "<"} 0: Multipliziere die Vorzeichen der beiden Faktoren. Das Produkt soll ${gt ? "positiv" : "negativ"} sein.`,
      };
    }
    if (level === 2) {
      const kk = randInt(rng, 2, 5) * (coin(rng) ? -1 : 1);
      const c = randInt(rng, 1, 15) * (coin(rng) ? -1 : 1);
      if (c % kk === 0 && coin(rng, 0.6)) return null;
      const gt = coin(rng);
      const t = Q(c, kk);
      const right = (kk > 0) === gt; // Lösungen rechts von t
      return {
        show: `${qs(Q(kk))} · x ${gt ? ">" : "<"} ${qs(Q(c))}`,
        accept: `(${kk})*x ${gt ? ">" : "<"} ${c}`,
        test: (x) => (gt ? kk * x > c : kk * x < c),
        desc: `Grenze: ${qs(Q(c))} : ${qp(Q(kk))} = ${qs(t)}.${kk < 0 ? " Weil der Faktor negativ ist, liegen die Lösungen auf der anderen Seite." : ""} Alle x ${right ? ">" : "<"} ${qs(t)} passen.`,
        retry: `Bei ${qs(Q(kk))} · x ${gt ? ">" : "<"} ${qs(Q(c))}: Teile ${qs(Q(c))} durch ${qp(Q(kk))}${kk < 0 ? " und drehe dabei das Vergleichszeichen" : ""}. Die Grenze ist ${qs(t)}.`,
      };
    }
    const kind = randInt(rng, 0, 2);
    const gt = coin(rng);
    if (kind === 0) {
      const pos = (k > 0) === gt;
      return {
        show: `${K} : x ${gt ? ">" : "<"} 0`, accept: `${k}/x ${gt ? ">" : "<"} 0 and x != 0`,
        test: (x) => x !== 0 && (gt ? k / x > 0 : k / x < 0),
        desc: `Der Quotient ist ${gt ? "positiv" : "negativ"}, also hat x ${pos ? "dasselbe" : "das andere"} Vorzeichen wie ${K}: alle x ${pos === k > 0 ? ">" : "<"} 0.`,
        retry: `Bei ${K} : x ${gt ? ">" : "<"} 0: ${K} ist ${k > 0 ? "positiv" : "negativ"}, der Quotient soll ${gt ? "positiv" : "negativ"} sein. Daraus folgt das Vorzeichen von x.`,
      };
    }
    if (kind === 1) {
      const pos = (k > 0) === gt;
      return {
        show: `${K} : (−x) ${gt ? ">" : "<"} 0`, accept: `${k}/(-x) ${gt ? ">" : "<"} 0 and x != 0`,
        test: (x) => x !== 0 && (gt ? k / -x > 0 : k / -x < 0),
        desc: `Der Quotient ist ${gt ? "positiv" : "negativ"}, also hat −x ${pos ? "dasselbe" : "das andere"} Vorzeichen wie ${K}. Dann ist x ${(pos === k > 0) ? "negativ" : "positiv"}: alle x ${(pos === k > 0) ? "<" : ">"} 0.`,
        retry: `Bei ${K} : (−x) ${gt ? ">" : "<"} 0: −x hat das andere Vorzeichen als x. Der Quotient ist ${gt ? "positiv" : "negativ"}, also hat −x ${gt ? "dasselbe" : "das andere"} Vorzeichen wie ${K}.`,
      };
    }
    const kk = randInt(rng, 2, 5) * (coin(rng) ? -1 : 1);
    const c = randInt(rng, 1, 6) * (coin(rng) ? -1 : 1);
    const t = Q(c * kk);
    const right = (kk > 0) === gt;
    return {
      show: `x : ${qp(Q(kk))} ${gt ? ">" : "<"} ${qs(Q(c))}`, accept: `x/(${kk}) ${gt ? ">" : "<"} ${c}`,
      test: (x) => (gt ? x / kk > c : x / kk < c),
      desc: `Grenze: ${qs(Q(c))} · ${qp(Q(kk))} = ${qs(t)}.${kk < 0 ? " Weil der Divisor negativ ist, liegen die Lösungen auf der anderen Seite." : ""} Alle x ${right ? ">" : "<"} ${qs(t)} passen.`,
      retry: `Bei x : ${qp(Q(kk))} ${gt ? ">" : "<"} ${qs(Q(c))}: Multipliziere beide Seiten mit ${qp(Q(kk))}${kk < 0 ? " und drehe dabei das Vergleichszeichen" : ""}. Die Grenze ist ${qs(t)}.`,
    };
  });
  const cands: number[] = [];
  for (let n = -80; n <= 80; n++) if (n !== 0) cands.push(n);
  const good = cands.filter((x) => cond.test(x)).sort((u, v) => Math.abs(u) - Math.abs(v)).slice(0, 12);
  const ex3 = sample(rng, good, 3).sort((u, v) => u - v);
  const gap = (x: number) => num(x, { signed: true, decimal: true, width: 4, accept: cond.accept, distinct: "x" });
  return {
    steps: [{ ...step(
      `Gib drei verschiedene Zahlen x an, für die ${cond.show} gilt.`,
      [text("x = ", gap(ex3[0]), "   x = ", gap(ex3[1]), "   x = ", gap(ex3[2]))],
      level === 1
        ? `${cond.show}: Probiere x = 1 und x = −1. Welches Vorzeichen braucht x?`
        : level === 2
          ? `${cond.show}: Durch welche Zahl teilst du beide Seiten? Was wird aus dem Vergleichszeichen, wenn diese Zahl negativ ist?`
          : `${cond.show}: Probiere x = 1 und x = −1. Auf welcher Seite der Grenze liegen die Lösungen?`,
      `${cond.desc} Zum Beispiel ${ex3.map((x) => qs(dq(x))).slice(0, 2).join(", ")} und ${qs(dq(ex3[2]))}.`,
    ), hintRetry: cond.retry }],
  };
}

// rechenspiel-kreuzzahl ---------------------------------------------------------------------------

interface CWord { r: number; c: number; down: boolean; chars: string[]; clue: string; v: Q }

function kreuzzahl(level: Level, rng: Rng): Draft {
  const count = level === 1 ? 4 : level === 2 ? 6 : 5;
  const sty: Sty = level === 3 ? "dec" : "int";
  const makeTask = (): { clue: string; v: Q } | null => {
    if (level === 1) {
      const a = rInt(rng, 20, 250);
      const b = rInt(rng, 20, 250);
      const op = coin(rng) ? "+" : "−";
      const v = op === "+" ? add(a, b) : sub(a, b);
      return { clue: opS(a, op, b, "int"), v };
    }
    if (level === 2) {
      const op = pick(rng, ["+", "−", "·", ":"] as const);
      const a = op === "·" ? rInt(rng, 11, 40) : op === ":" ? rInt(rng, 11, 60) : rInt(rng, 20, 250);
      const b = op === "·" || op === ":" ? rInt(rng, 3, 9) : rInt(rng, 20, 250);
      if (op === ":") return { clue: opS(mul(a, b), ":", b, "int"), v: a };
      return { clue: opS(a, op, b, "int"), v: op === "+" ? add(a, b) : op === "−" ? sub(a, b) : mul(a, b) };
    }
    const op = pick(rng, ["+", "−", "·"] as const);
    const a = rDec(rng, 0.1, 30, 1);
    const b = op === "·" ? rInt(rng, 2, 9) : rDec(rng, 0.1, 30, 1);
    const v = op === "+" ? add(a, b) : op === "−" ? sub(a, b) : mul(a, b);
    return isInt(v) ? null : { clue: opS(a, op, b), v };
  };
  const charsOf = (v: Q) => [v.n < 0 ? "−" : "+", ...qs(abs(v)).replace(/\s/g, "")];
  const isDigit = (ch: string) => /\d/.test(ch);
  const N = 10;
  const words = retry(() => {
    const grid: (string | null)[][] = Array.from({ length: N }, () => Array(N).fill(null));
    const owners: number[][] = Array.from({ length: N }, () => Array(N).fill(0));
    const list: CWord[] = [];
    const cellsOf = (w: { r: number; c: number; down: boolean; chars: string[] }) => w.chars.map((ch, i) => ({ r: w.r + (w.down ? i : 0), c: w.c + (w.down ? 0 : i), ch }));
    const fits = (w: { r: number; c: number; down: boolean; chars: string[] }, cross: number) => {
      const cells = cellsOf(w);
      if (cells.some(({ r, c }) => r < 0 || c < 0 || r >= N || c >= N)) return false;
      const [dr, dc] = w.down ? [1, 0] : [0, 1];
      const before = [w.r - dr, w.c - dc];
      const after = [cells[cells.length - 1].r + dr, cells[cells.length - 1].c + dc];
      for (const [r, c] of [before, after]) if (r >= 0 && c >= 0 && r < N && c < N && grid[r][c] !== null) return false;
      return cells.every(({ r, c, ch }, i) => {
        if (i === cross) return grid[r][c] === ch && owners[r][c] === 1;
        if (grid[r][c] !== null) return false;
        const side = w.down ? [[r, c - 1], [r, c + 1]] : [[r - 1, c], [r + 1, c]];
        return side.every(([sr, sc]) => sr < 0 || sc < 0 || sr >= N || sc >= N || grid[sr][sc] === null);
      });
    };
    const put = (w: CWord) => {
      for (const { r, c, ch } of cellsOf(w)) { grid[r][c] = ch; owners[r][c]++; }
      list.push(w);
    };
    const first = retry(() => { const t = makeTask(); return t && Math.abs(val(t.v)) >= 100 ? t : null; });
    put({ r: randInt(rng, 3, 5), c: randInt(rng, 1, 3), down: false, chars: charsOf(first.v), clue: first.clue, v: first.v });
    for (let attempt = 0; attempt < 600 && list.length < count; attempt++) {
      const host = pick(rng, list);
      const hostCells = cellsOf(host).filter(({ r, c, ch }) => isDigit(ch) && owners[r][c] === 1);
      if (!hostCells.length) continue;
      const hc = pick(rng, hostCells);
      const t = makeTask();
      if (!t) continue;
      const chars = charsOf(t.v);
      const pos = chars.map((ch, i) => (ch === hc.ch ? i : -1)).filter((i) => i > 0);
      if (!pos.length) continue;
      const j = pick(rng, pos);
      const down = !host.down;
      const w: CWord = { r: hc.r - (down ? j : 0), c: hc.c - (down ? 0 : j), down, chars, clue: t.clue, v: t.v };
      if (list.some((x) => x.clue === w.clue || eq(x.v, w.v))) continue;
      if (fits(w, j)) put(w);
    }
    return list.length === count && list.some((w) => w.down) ? { list, grid } : null;
  });
  const { list, grid } = words;
  // zuschneiden
  const used = grid.flatMap((row, r) => row.map((ch, c) => (ch !== null ? [r, c] : null)).filter((x): x is number[] => x !== null));
  const r0 = Math.min(...used.map((u) => u[0])), r1 = Math.max(...used.map((u) => u[0]));
  const c0 = Math.min(...used.map((u) => u[1])), c1 = Math.max(...used.map((u) => u[1]));
  const cells: (string | NumberGap | SelectGap | null)[][] = [];
  for (let r = r0; r <= r1; r++) {
    const row: (string | NumberGap | SelectGap | null)[] = [];
    for (let c = c0; c <= c1; c++) {
      const ch = grid[r][c];
      row.push(ch === null ? null : ch === "," ? "," : isDigit(ch) ? num(Number(ch), { width: 1 }) : sel(SIGNS, ch === "−" ? 1 : 0));
    }
    cells.push(row);
  }
  // Nummern: Startfelder zeilenweise
  const starts = [...new Set(list.map((w) => `${w.r},${w.c}`))].map((k) => k.split(",").map(Number)).sort((u, v) => u[0] - v[0] || u[1] - v[1]);
  const numOf = (w: CWord) => starts.findIndex(([r, c]) => r === w.r && c === w.c) + 1;
  const across = list.filter((w) => !w.down).sort((u, v) => numOf(u) - numOf(v));
  const down = list.filter((w) => w.down).sort((u, v) => numOf(u) - numOf(v));
  return {
    intro: [text("Jede Zahl beginnt mit einem Kästchen für das Vorzeichen (+ oder −). Das Komma bekommt ein eigenes Kästchen.")],
    steps: [step(
      "Löse die Aufgaben und trage die Ergebnisse in das Rätsel ein.",
      [{
        t: "crossnumber", cells,
        numbers: starts.map(([r, c], i) => ({ at: [r - r0, c - c0] as [number, number], n: i + 1 })),
        across: across.map((w) => `${numOf(w)}: ${w.clue}`),
        down: down.map((w) => `${numOf(w)}: ${w.clue}`),
      }],
      `Rechne ${across[0].clue} zuerst aus. Stimmen die Ziffern an den Kreuzungen mit den senkrechten Aufgaben überein?`,
      [...across.map((w) => `waagerecht ${numOf(w)}: ${w.clue} = ${qs(w.v, sty)}`), ...down.map((w) => `senkrecht ${numOf(w)}: ${w.clue} = ${qs(w.v, sty)}`)].join(" | "),
    )],
  };
}

// ---------------------------------------------------------------------------

export const f7RationalRechnenBlocks: BlockDef[] = [
  block("rat-add-pfeile", ALL, addPfeile),
  block("rat-add-gleiches-vz", ALL, addGleich),
  block("rat-add-verschiedenes-vz", ALL, addVerschieden),
  block("rat-add-luecke", ALL, addLuecke),
  block("rat-add-mauer", ALL, addMauer),
  block("rat-add-fehler", ALL, addFehler),
  block("rat-sub-gegenzahl", ALL, subGegenzahl),
  block("rat-sub-berechnen", ALL, subBerechnen),
  block("rat-sub-einsetzen", ALL, subEinsetzen),
  block("rat-sub-luecke", ALL, subLuecke),
  block("rat-sub-betrag", ALL, subBetrag),
  block("rat-sub-fehler", ALL, subFehler),
  block("rat-mul-vorzeichen", ALL, mulVorzeichen),
  block("rat-mul-berechnen", ALL, mulBerechnen),
  block("rat-div-berechnen", ALL, divBerechnen),
  block("rat-mul-luecke", ALL, mulLuecke),
  block("rat-mul-bedingung", ALL, mulBedingung),
  block("rat-mul-fehler", ALL, mulFehler),
  block("rat-klammern-weglassen", ALL, klammernWeglassen),
  block("rat-strichkette", ALL, strichkette),
  block("rat-vorrang", ALL, vorrang),
  block("rat-vorrang-fehler", ALL, vorrangFehler),
  block("rat-magisches-quadrat", ALL, magischesQuadrat),
  block("rat-gesetz-erkennen", ALL, gesetzErkennen),
  block("rat-vorteilhaft-ordnen", ALL, vorteilhaftOrdnen),
  block("rat-ausklammern", ALL, ausklammern),
  block("rat-klammern-setzen", ALL, klammernSetzen),
  block("rat-aussagen-pruefen", ALL, aussagenPruefen),
  block("rechenspiel-kreuzzahl", ALL, kreuzzahl),
  block("rechenspiel-rekord", ALL, rekord),
  block("rechenspiel-jongleur", ALL, jongleur),
  block("rechenspiel-domino", ALL, domino),
];
