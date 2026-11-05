// Gemeinsame Helfer der Kapitel 2.6–2.9 (schriftliche Rechenverfahren): Lückenzahlen, Fehlerlisten, Auswahl mit Fehlerhinweisen, Überschlag.
// Aufgeteilt aus k2b-schriftlich.ts (Verfahrenswahl, PLAN AP0) – Verhalten unverändert.

import type { BlockDef, Content, Level, Mistake, NumberGap, Rng, SelectGap } from "../types";
import { fmt, num as rawNum, randInt, sel, shuffle } from "./util-k1a";
import { completeK2Draft } from "./util-k2a";
import { byMethod } from "@schule/luecken/src/content/methods";
import { addInfo, carryCount, dAt, digitsOf, divInfo, dgap, lenOf, mod10, partialProducts, PLACE, randDigits, roundTo, subInfo, sumOf, type Cell, type Draft, colName, mw } from "./util-k2b";

/** Zahlenlücke; Fehlerhinweise mit Kommazahlen entfallen (hier sind alle Antworten ganzzahlig). */
export const num = (answer: number, extra: Partial<NumberGap> = {}): NumberGap =>
  rawNum(answer, { ...extra, ...(extra.mistakes ? { mistakes: extra.mistakes.filter((m) => Number.isInteger(m.value)) } : {}) });

export const chance = (rng: Rng, p: number) => rng() < p;

export const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: [1, 2, 3], generate: (level, rng) => completeK2Draft(topUpDigitGaps(generate(level, rng))) });

/**
 * Lückenaufgaben mit nur wenigen Ziffernkästchen haben manchmal weniger als 4 typische Fehler. Dann bekommt jedes
 * Ziffernkästchen (in Reihenfolge) noch einen zweiten „Rechne noch einmal“-Hinweis – mit derselben Spalten-Erklärung wie
 * sein erster, bis es insgesamt 4 sind. Aufgaben mit genug echten Fehlern bleiben unverändert.
 */
export function topUpDigitGaps(draft: Draft): Draft {
  const digitGaps: NumberGap[] = [];
  let total = 0;
  const walk = (node: unknown) => {
    if (Array.isArray(node)) { node.forEach(walk); return; }
    if (!node || typeof node !== "object") return;
    const o = node as Record<string, unknown>;
    if (o.gap === "number") {
      const g = o as unknown as NumberGap;
      total += g.mistakes?.length ?? 0;
      if (g.width === 1 && !g.blank && !g.free) digitGaps.push(g);
      return;
    }
    if (o.gap === "select" || o.t === "choice" || o.t === "match") { total += (o.mistakes as unknown[] | undefined)?.length ?? 0; return; }
    for (const [k, v] of Object.entries(o)) if (k !== "mistakes" && k !== "worked") walk(v);
  };
  for (const st of draft.steps) walk(st.content);
  if (total >= 4 || !digitGaps.length) return draft;
  for (const g of [...digitGaps, ...digitGaps]) {
    if (total >= 4) break;
    const have = new Set((g.mistakes ?? []).map((m) => m.value));
    const v = [mod10(g.answer + 1), mod10(g.answer - 1), mod10(g.answer + 2), mod10(g.answer - 2)].find((x) => !have.has(x) && x !== g.answer);
    if (v === undefined) continue;
    const base = [...(g.mistakes ?? [])].reverse().find((m) => /noch einmal|Probe|Prüfe/.test(m.message)) ?? g.mistakes?.[0];
    g.mistakes = [...(g.mistakes ?? []), { value: v, kind: (base as { kind?: string } | undefined)?.kind ?? "sw.spalte-nachrechnen", message: base?.message ?? "Rechne diese Stelle noch einmal nach.", why: base?.why ?? "Rechne diese Stelle noch einmal Schritt für Schritt nach – mit dem Übertrag aus der Stelle rechts." } as Mistake];
    total++;
  }
  return draft;
}

export const plusJoin = (nums: readonly number[]) => nums.map(fmt).join(" + ");
/** Ergebnisschema: nur an den angegebenen Stellen (Index von rechts) Lücken, alle übrigen Ziffern fest anzeigen. */
export function hybridCells(gaps: Cell[], whole: number, gapCols: readonly number[]): Cell[] {
  const ds = digitsOf(whole);
  return gaps.map((cell, k) => (gapCols.includes(ds.length - 1 - k) ? cell : String(ds[k])));
}

/** Zahl mit `digits` Stellen, die keine glatte Zahl ist (Einer ≠ 0) */
export function plainNumber(rng: Rng, digits: number): number {
  let n = randDigits(rng, digits);
  if (n % 10 === 0) n += randInt(rng, 1, 9);
  return n;
}

/** Stellenname der Spalte i (von rechts) */
export const placeName = (i: number) => PLACE[i] ?? `${i + 1}. Stelle`;
/** Dativ Plural: „bei den Zehnern“ */
export const placeDat = (i: number) => { const p = placeName(i); return p.endsWith("n") ? p : p + "n"; };

/** Ziffern mit Bedingung pro Stelle (Stelle 0 = Einer) */
export function numberWith(digits: number, digitAt: (i: number) => number): number {
  let n = 0;
  for (let i = 0; i < digits; i++) n += digitAt(i) * 10 ** i;
  return n;
}

// ---------------------------------------------------------------------------
// Erklärungen: typische falsche Ergebnisse (aus den Zahlen der Aufgabe simuliert), Auswahl-Fehler, Lösungswege

export interface KidSub { digits: number[]; carries: number[] }

export const fromDigits = (digitsLowFirst: number[]) => Number([...digitsLowFirst].reverse().join(""));

export type OptWhy = { message: string; why: string; kind?: string } | null;

/** Fehlerhinweise an eine Auswahl (choice) hängen – je falscher Option */
export function optMistakes(c: Content, of: (option: string, index: number) => OptWhy, _missed?: (option: string, index: number) => OptWhy): Content {
  if (c.t !== "choice") return c;
  const mistakes: { option: number; message: string; why: string; tag?: string; rule?: string; next?: string; short?: string }[] = [];
  c.options.forEach((o, i) => {
    // Eine ausgelassene richtige Option darf nicht schon im ersten Hinweis als richtig bestätigt werden.
    // Die knappe, konkrete Rückmeldung erscheint erst nach dem zweiten Fehlversuch.
    if (c.answer.includes(i)) {
      if (c.multiple) {
        const delayed = _missed?.(o, i);
        mistakes.push({ option: i,
          message: "Prüfe jede Option einzeln anhand der Aufgabenregel.",
          why: "Prüfe jede ausgewählte Möglichkeit für sich. Entscheide dann, ob sie zur Aufgabenregel passt.",
          tag: "Einzeln prüfen",
          rule: "Jede Möglichkeit muss einzeln zur Aufgabenregel passen.",
          next: "Vergleiche jede Möglichkeit einzeln mit der Aufgabenregel.",
          ...(delayed ? { short: delayed.message } : {}),
        });
      }
      return;
    }
    const m = of(o, i);
    if (m) mistakes.push({ option: i, ...m });
  });
  return mistakes.length ? { ...c, mistakes } : c;
}

/** Auswahl im Text mit Fehlerhinweisen je falscher Option */
export function selW(options: string[], answer: number, of: (option: string, index: number) => OptWhy): SelectGap {
  const gap = sel(options, answer);
  const mistakes: { option: number; message: string; why: string; kind?: string }[] = [];
  options.forEach((o, i) => {
    if (i === answer) return;
    const m = of(o, i);
    if (m) mistakes.push({ option: i, ...m });
  });
  return mistakes.length ? { ...gap, mistakes } : gap;
}

/** Einfachauswahl mit gemischten Optionen (rng am Ende der Aufgabe!) und eigener Rückmeldung je falscher Option */
export function mixedChoice(rng: Rng, correct: string, wrong: { text: string; message: string; why: string; kind?: string }[]): Content {
  const options = shuffle(rng, [correct, ...wrong.map((w) => w.text)]);
  return optMistakes({ t: "choice", options, answer: [options.indexOf(correct)] }, (o) => {
    const w = wrong.find((x) => x.text === o);
    return w ? { message: w.message, why: w.why, ...(w.kind ? { kind: w.kind } : {}) } : null;
  });
}

export const NEUTRAL_HINT = "Prüfe Schritt für Schritt: Stehen die Zahlen richtig untereinander? Stimmen die Überträge? Stimmt jede Spalte?";

export const EXACT_MSG = "Das ist das genaue Ergebnis. Beim Überschlag rechnest du mit den gerundeten Zahlen.";
export const EXACT_WHY = "Du hast genau gerechnet. Beim Überschlag rundest du zuerst und rechnest dann nur mit den gerundeten Zahlen im Kopf – das geht schnell und reicht, um ein Ergebnis zu prüfen.";

/** Ziffernsumme je Spalte ohne Überträge */
export function addNoCarry(nums: readonly number[]): number {
  const len = Math.max(...nums.map(lenOf));
  let v = 0;
  for (let i = 0; i < len; i++) v += (sumOf(nums.map((x) => dAt(x, i))) % 10) * 10 ** i;
  return v;
}

/** Typische falsche Summen einer schriftlichen Addition */
export function addWhole(nums: readonly number[]): Mistake[] {
  const info = addInfo(nums);
  const out: Mistake[] = [];
  if (carryCount(info) > 0) {
    out.push(mw(addNoCarry(nums), "Hast du die Überträge vergessen?",
      "Wird die Summe in einer Spalte 10 oder größer, schreibst du nur die Einerziffer hin. Die Zehnerziffer kommt als Übertrag in die nächste Spalte links und wird dort mitgezählt. Bei dir fehlen die Überträge.", "sw.uebertrag-vergessen"));
    const hi = Math.max(...info.carryIn.map((c, i) => (c > 0 && i < info.colSum.length ? i : -1)));
    if (hi > 0) out.push(mw(info.sum - info.carryIn[hi] * 10 ** hi, "Hast du einen Übertrag vergessen?",
      `Rechne die Spalten noch einmal von rechts nach links nach. In der ${colName(hi)} kommt ein Übertrag aus der ${colName(hi - 1)} dazu.`, "sw.uebertrag-vergessen"));
  }
  const maxLen = Math.max(...nums.map(lenOf));
  if (nums.some((x) => lenOf(x) < maxLen)) {
    out.push(mw(sumOf(nums.map((x) => x * 10 ** (maxLen - lenOf(x)))), "Stehen die Zahlen stellengerecht untereinander?",
      "Beim schriftlichen Addieren stehen Einer unter Einern – die Zahlen werden rechtsbündig geschrieben. Wer eine kürzere Zahl links beginnen lässt, addiert in Wahrheit eine viel größere Zahl.", "sw.stellengerecht"));
  }
  return out;
}

/** Subtraktion wie ein Kind: forgot = Spalten, in denen der Übertrag vergessen wird; flip = Spalten „kleinere von größerer Ziffer“ */
export function kidSubtract(m: number, s: number, forgot: number[], flip: number[]): KidSub | null {
  const n = lenOf(m);
  const digits: number[] = [];
  const carries = [0];
  for (let i = 0; i < n; i++) {
    const c = forgot.includes(i) ? 0 : carries[i];
    const mi = dAt(m, i);
    const need = dAt(s, i) + c;
    if (flip.includes(i)) {
      digits.push(Math.abs(mi - need));
      carries.push(0);
    } else {
      const r = mod10(mi - need);
      digits.push(r);
      carries.push((need + r - mi) / 10);
    }
  }
  if (carries[n] > 0) return null;
  // Überträge, die das Kind notiert hat: in vergessenen Spalten nichts
  const shownCarries = carries.map((c, i) => (forgot.includes(i) ? 0 : c));
  return { digits, carries: shownCarries };
}

const SUB_WHOLE_EE = {
  flip: "Wenn unten die größere Ziffer steht, darf man die Ziffern nicht einfach umdrehen. Dann ergänzt du bis zur nächsten Zahl mit der oberen Einerziffer über 10 – und schreibst 1 als Übertrag in die nächste Spalte.",
  allMsg: "Hast du die Überträge vergessen?",
  allWhy: "Musst du in einer Spalte über 10 hinaus ergänzen, kommt 1 als Übertrag in die nächste Spalte links. Er wird dort zur unteren Ziffer dazugezählt. Bei dir fehlen die Überträge.",
  oneMsg: "Hast du einen Übertrag vergessen?",
  oneWhy: (col: string) => `Rechne die Spalten noch einmal von rechts nach links nach. In der ${col} kommt ein Übertrag dazu.`,
  zeroMsg: "Oben steht eine 0 – du musst trotzdem ergänzen.",
  zeroWhy: "Steht oben eine 0, ergänzt du von der unteren Ziffer bis zur nächsten Zehnerzahl. Danach kommt 1 als Übertrag in die nächste Spalte.",
};
const SUB_WHOLE_AE: typeof SUB_WHOLE_EE = {
  flip: "Wenn oben die kleinere Ziffer steht, darf man die Ziffern nicht einfach umdrehen. Dann entbündelst du: Links daneben nimmst du 1 weg, in dieser Spalte hast du dann 10 mehr.",
  allMsg: "Hast du beim Entbündeln die Ziffern links verringert?",
  allWhy: "Wenn du entbündelst, gibt die Stelle links daneben 1 ab. Du streichst ihre Ziffer durch und schreibst die kleinere Ziffer darüber. Bei dir sind die Ziffern links nicht kleiner geworden.",
  oneMsg: "Hast du einmal vergessen, die Ziffer links zu verringern?",
  oneWhy: (col: string) => `Rechne die Spalten noch einmal von rechts nach links nach. In der ${col} ist die obere Ziffer nach dem Entbündeln kleiner.`,
  zeroMsg: "Oben steht eine 0 – du musst trotzdem abziehen.",
  zeroWhy: "Steht oben eine 0, entbündelst du von links: Bei der nächsten Ziffer, die keine 0 ist, nimmst du 1 weg. Jede 0 dazwischen wird zur 9.",
};

/** Typische falsche Differenzen einer schriftlichen Subtraktion m − s */
export function subWhole(m: number, s: number): Mistake[] {
  const info = subInfo(m, [s]);
  // Texte je Subtraktionsverfahren (Werte gleich): Ergänzen (Schlüssel-Fassung) oder Entbündeln
  const T = byMethod<"sub", typeof SUB_WHOLE_EE>("sub", { ee: SUB_WHOLE_EE, ae: SUB_WHOLE_AE });
  const out: Mistake[] = [];
  const n = lenOf(m);
  const cols = Array.from({ length: n }, (_, i) => i);
  const carryCols = cols.filter((i) => info.carryIn[i] > 0);
  const flipCols = cols.filter((i) => dAt(s, i) > dAt(m, i));
  if (flipCols.length) {
    out.push(mw(sumOf(cols.map((i) => Math.abs(dAt(m, i) - dAt(s, i)) * 10 ** i)), "Hast du die kleinere von der größeren Ziffer abgezogen?",
      T.flip, "sw.kleinere-groessere"));
  }
  if (carryCols.length) {
    out.push(mw(sumOf(cols.map((i) => mod10(dAt(m, i) - dAt(s, i)) * 10 ** i)), T.allMsg,
      T.allWhy, "ss.uebertrag-vergessen"));
    const kid = kidSubtract(m, s, [carryCols[carryCols.length - 1]], []);
    if (kid) out.push(mw(fromDigits(kid.digits), T.oneMsg,
      T.oneWhy(colName(carryCols[carryCols.length - 1])), "ss.uebertrag-vergessen"));
  }
  // Null-Fehler: oben 0 → „0 − n = 0“ bzw. „0 − n = n“, ohne Übertrag
  if (cols.some((i) => dAt(m, i) === 0 && dAt(s, i) > 0)) {
    for (const mode of ["zero", "copy"] as const) {
      let carry = 0;
      let v = 0;
      for (const i of cols) {
        const top = dAt(m, i);
        const need = dAt(s, i) + carry;
        if (top === 0 && dAt(s, i) > 0) { v += (mode === "zero" ? 0 : dAt(s, i)) * 10 ** i; carry = 0; continue; }
        const r = mod10(top - need);
        v += r * 10 ** i;
        carry = (need + r - top) / 10;
      }
      out.push(mw(v, mode === "zero" ? T.zeroMsg : "Oben steht eine 0 – die untere Ziffer bleibt nicht einfach stehen.",
        T.zeroWhy, "sw.null-oben"));
    }
  }
  out.push(mw(m + s, "Du hast addiert statt subtrahiert.", "Gesucht ist ein Unterschied – also wird subtrahiert. Beim Addieren wird das Ergebnis größer als beide Zahlen.", "sw.plus-statt-minus"));
  return out;
}

/** Division wie ein Kind, das nach einem Schritt den Rest vergisst (nur die heruntergeholte Ziffer teilt) */
export function kidDivForgetRest(d: number, v: number): number | null {
  const info = divInfo(d, v);
  const ds = digitsOf(d);
  if (!info.steps.some((st, k) => k < info.steps.length - 1 && st.rest > 0)) return null;
  let q = String(info.steps[0].q);
  for (let k = 1; k < info.steps.length; k++) q += String(Math.floor(ds[info.steps[k].pos] / v));
  return Number(q);
}

/** Typische falsche Quotienten d : v */
export function divWhole(d: number, v: number): Mistake[] {
  const info = divInfo(d, v);
  const out: Mistake[] = [];
  const qs = String(info.quotient);
  if (qs.includes("0")) {
    out.push(mw(Number(qs.replace(/0/g, "")), "Da fehlt eine 0 im Ergebnis.",
      `Passt der Divisor nach dem Herunterholen einer Ziffer nicht hinein, kommt eine 0 ins Ergebnis. Für jede heruntergeholte Ziffer steht genau eine Ziffer im Ergebnis. Ein Überschlag zeigt, wie viele Stellen das Ergebnis haben muss.`, "sw.div-null-ergebnis"));
  }
  const kid = kidDivForgetRest(d, v);
  if (kid !== null) out.push(mw(kid, "Hast du einen Rest vergessen?",
    "Bleibt bei einem Schritt ein Rest, hängst du die nächste Ziffer an diesen Rest an und teilst die so entstandene Zahl. Bei dir wurde nur die heruntergeholte Ziffer geteilt.", "sw.div-rest-fehlt"));
  out.push(mw(d * v, "Du hast multipliziert statt dividiert.", `Hier wird aufgeteilt – das ist Dividieren. Beim Multiplizieren wird das Ergebnis viel größer als ${fmt(d)}.`, "sw.div-mal-statt-geteilt"));
  return out;
}

/** Füllt eine Fehlerliste mit Probe-Hinweisen auf, falls es weniger als 4 verschiedene Fehlerwerte gibt */
export function atLeast4(list: Mistake[], answer: number, probe: string): Mistake[] {
  const distinct = new Set(list.filter((m) => m.value !== answer && m.value >= 0 && Number.isInteger(m.value)).map((m) => m.value));
  if (distinct.size >= 4) return list;
  // allgemeine Hinweise nur, bis 4 verschiedene Fehler da sind (echte Fehler stehen immer vorne)
  const extra = probeSlips(answer, probe).filter((m) => !distinct.has(m.value) && m.value !== answer);
  return [...list, ...extra.slice(0, 4 - distinct.size)];
}

/** Kleine Rechenfehler in einer Spalte (±1 bei den Einern, ±10 bei den Zehnern): mit der Probe zu finden */
export function probeSlips(x: number, probe: string): Mistake[] {
  const safe = new RegExp(`(^|[^\\d,])${fmt(x).replace(/\s/g, "\\s?")}(?![\\d]|,\\d)`).test(probe) ? "Setze dein Ergebnis in die Aufgabe ein und rechne rückwärts nach." : probe;
  const why = `Mache die Probe: ${safe} Geht sie nicht auf, rechne den Schritt noch einmal in kleinen Schritten nach.`;
  return [...new Set([x + 1, x >= 10 ? x + 10 : x + 2, x - 1, x + 3])].filter((v) => v >= 0).map((v) => mw(v, "Prüfe dein Ergebnis mit der Probe.", why, "gen.rechenfehler-probe"));
}

/** Rundungsfehler beim Runden von n auf die Stelle `unit` (name = „Hunderter“ …) */
export function roundMistakes(n: number, unit: number, name: string): Mistake[] {
  const r = roundTo(n, unit);
  const down = Math.floor(n / unit) * unit;
  const other = r === down ? down + unit : down;
  const k = lenOf(unit) - 1;
  const rightName = PLACE[k - 1] ?? "Einer";
  const out: Mistake[] = [
    mw(other, `Schau auf die ${rightName}ziffer von ${fmt(n)}.`,
      `Beim Runden auf ${name} entscheidet nur die Ziffer direkt rechts neben der ${name}stelle, also die ${rightName}ziffer. Bei 0 bis 4 rundest du ab, bei 5 bis 9 rundest du auf. Schau nach, welche Ziffer bei ${fmt(n)} dort steht.`, "ue.rundungsziffer"),
  ];
  if (unit === 10) out.push(mw(n, "Du hast gar nicht gerundet.", `Beim Überschlag rundest du jede Zahl, hier auf Zehner. Dann ist die Einerziffer 0 und du kannst leicht im Kopf rechnen.`, "ue.nicht-gerundet"));
  else out.push(mw(roundTo(n, unit / 10), `Du hast auf eine andere Stelle gerundet. Runde auf ${name}.`,
    `Du hast auf ${PLACE[k - 1]} gerundet – das ist zu genau. Beim Runden auf ${name} bleiben nur die Stellen bis zur ${name}stelle stehen, alle Ziffern rechts davon werden zu Nullen.`, "ue.andere-stelle"));
  const coarse = roundTo(n, unit * 10);
  if (coarse > 0) out.push(mw(coarse, `Du hast zu grob gerundet. Runde auf ${name}.`,
    `Du hast auf ${PLACE[k + 1] ?? "eine höhere Stelle"} gerundet. Gefragt ist die ${name}stelle: Sie bleibt stehen oder wird um 1 größer, und nur die Ziffern rechts davon werden zu Nullen.`, "ue.zu-grob"));
  if (r / unit !== r) out.push(mw(r / unit, "Da fehlen die Nullen.",
    `Beim Runden bleibt eine Zahl ungefähr gleich groß. Die Ziffern rechts von der ${name}stelle werden zu Nullen – sie fallen aber nicht weg.`, "ue.nullen"));
  return out;
}

export const ROUND_RULE = (name: string) => `Beim Runden auf ${name} schaust du auf die Ziffer rechts neben der ${name}stelle: Bei 0 bis 4 rundest du ab, bei 5 bis 9 rundest du auf.`;

/** „318: Die Zehnerziffer ist 1, also abrunden: 318 ≈ 300.“ */
export function roundLine(n: number, unit: number, unitText = ""): string {
  const r = roundTo(n, unit);
  const k = lenOf(unit) - 1;
  return `${fmt(n)}${unitText}: Die ${PLACE[k - 1] ?? "Einer"}ziffer ist ${dAt(n, k - 1)}, also ${r > n ? "aufrunden" : "abrunden"}: ${fmt(n)}${unitText} ≈ **${fmt(r)}${unitText}**.`;
}

/** Fehler beim Rechnen mit gerundeten Zahlen (Überschlag); op = Rechenart, unit = Rundungsstelle (für „falsch gerundet“) */
export function estMistakes(orig: readonly number[], rounded: readonly number[], name: string, op: "+" | "−", unit?: number): Mistake[] {
  const calc = (vals: readonly number[]) => (op === "+" ? sumOf(vals) : vals[0] - sumOf(vals.slice(1)));
  const est = calc(rounded);
  const out: Mistake[] = [mw(calc(orig), EXACT_MSG, EXACT_WHY, "ue.exakt")];
  orig.slice(0, 2).forEach((n, k) => {
    const vals = [...rounded];
    vals[k] = n;
    out.push(mw(calc(vals), `Du hast ${fmt(n)} nicht gerundet.`,
      `Beim Überschlag rundest du jede Zahl auf ${name} und rechnest dann nur mit den gerundeten Zahlen. Auch ${fmt(n)} wird gerundet.`, "ue.nicht-gerundet"));
  });
  if (op === "−") out.push(mw(sumOf(rounded), "Hier wird subtrahiert, nicht addiert.", "Das Minuszeichen gilt auch beim Überschlag: Von der ersten gerundeten Zahl ziehst du die anderen ab.", "op.plus-minus"));
  if (orig.length > 2) {
    const last = rounded[rounded.length - 1];
    out.push(mw(op === "+" ? est - last : est + last, "Hast du eine Zahl vergessen?",
      `Beim Überschlag gehören alle ${orig.length} gerundeten Zahlen in die Rechnung. Zähle nach, ob du jede Zahl verwendet hast.`, "ue.zahl-vergessen"));
  }
  if (unit) {
    const k = orig.findIndex((n, idx) => Math.abs(n - rounded[idx]) * 2 > unit * 0.6);
    const idx = k >= 0 ? k : 0;
    const wrongDir = rounded[idx] > orig[idx] ? rounded[idx] - unit : rounded[idx] + unit;
    const vals = [...rounded];
    vals[idx] = wrongDir;
    out.push(mw(calc(vals), "Prüfe, ob du jede Zahl richtig gerundet hast.",
      `Eine der Zahlen ist in die falsche Richtung gerundet. Schau bei jeder Zahl auf die Ziffer rechts neben der ${name}stelle und rechne dann mit den richtig gerundeten Zahlen.`, "ue.rundung-pruefen"));
  }
  return out;
}

/** „Nullen vergessen“ beim Rechnen mit gerundeten Zahlen */
export const zerosMistake = (value: number, name: string): Mistake => mw(value, "Da fehlen die Nullen.",
  `Du hast nur mit den ${name}ziffern gerechnet. Das Ergebnis sind ${name} – die Nullen am Ende gehören dazu.`, "ue.nullen");


/** Anzahl der Belegungen von Unbekannten (Ziffern 0–9), für die check gilt – Abbruch ab 2 */
export function countSolutions(unknowns: number, check: (vals: number[]) => boolean, distinct = false): number {
  let found = 0;
  const vals: number[] = Array.from({ length: unknowns }, () => 0);
  const total = 10 ** unknowns;
  for (let code = 0; code < total && found < 2; code++) {
    let c = code;
    for (let k = 0; k < unknowns; k++) { vals[k] = c % 10; c = Math.floor(c / 10); }
    if (distinct && new Set(vals).size !== unknowns) continue;
    if (check(vals)) found++;
  }
  return found;
}

/** Ersetzt in einer Zahl die Stellen `holes` (von rechts) durch Werte */
export function withDigits(n: number, holes: number[], vals: number[]): number {
  let out = n;
  holes.forEach((i, k) => { out += (vals[k] - dAt(n, i)) * 10 ** i; });
  return out;
}

/** Fehler bei einer fehlenden Ziffer x in Summand k, Spalte i (Addition) */
/** „Zehner: …“ */
export const at2 = (i: number, t: string) => `${PLACE[i] ?? `${i + 1}. Stelle`}: ${t}`;

/** Zellen einer Zahl mit Lücken an den Stellen holes */
export function cellsWithHoles(n: number, holes: number[], mistakesAt?: (i: number, d: number) => Mistake[]): Cell[] {
  const ds = digitsOf(n);
  return ds.map((d, k) => {
    const i = ds.length - 1 - k;
    return holes.includes(i) ? dgap(d, mistakesAt?.(i, d) ?? []) : String(d);
  });
}

/** Lösungsweg mit Teilprodukten */
export function mulPartsExplain(a: number, b: number): string {
  const parts = partialProducts(a, b);
  return `Teilprodukte: ${parts.map((p) => `${fmt(a)} · ${p.digit} = ${fmt(p.value)}`).join(", ")} – jedes endet unter seiner Ziffer. Summe: ${fmt(a * b)}`;
}

export const trailingZeros = (n: number) => { let z = 0; while (n % 10 === 0 && n > 0) { n /= 10; z++; } return z; };

export function niceMultiples(d: number, v: number): number[] {
  const out: number[] = [];
  for (let e = 0; e <= 5; e++) for (let k = 1; k <= 9; k++) out.push(v * k * 10 ** e);
  return [...new Set(out)].sort((x, y) => Math.abs(x - d) - Math.abs(y - d));
}
