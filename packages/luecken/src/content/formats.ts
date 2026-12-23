// Neue Formate Klasse 8–10 (Welle 2): Rundungsvorgabe, gemeinsam geprüfte Formel-Lücken (Bruch, Wurzel, Zehnerpotenz),
// Lösungsmengen-Feld, Baumdiagramm, Vierfeldertafel, Graph ziehen. Reine Logik ohne Oberfläche; check.ts ruft die
// Nachprüfungen nach der Einzelprüfung auf (wie checkFraction) und reicht die Zahlenprüfung als Funktion herein
// (keine Import-Schleife).

import { checkPoly, polySolution } from "./curvepoly";
import { compileFn, type Fn } from "./fn";
import { isZero as ratZero, mul as ratMul, eq as ratEq, lineRelation, parseDecimal, planeFromParam, planeLineRelation, ratEqProportional, rvCollinear, rvDot, rvEq, rvFactor, rvFrom, rvInSpan, rvIsZero, rvOnLine, rvOnPlane, rvRank, toNumber, fromNumber, rat, type Rat, type RV } from "./exact";
import { SPECIAL_ANGLES } from "./vec";
import { evaluateCondition } from "./term";
import type {
  Content, CurveGap, FourfoldContent, GapInput, GapVerdict, Inline, MathContent, MathGroup, MistakeDetail, NumberGap, Pt, SelectGap,
  SolutionSet, TreeBranch, TreeContent, FracTexts,
} from "./types";

const same = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** Zahl aus einer Zahleneingabe (Komma, Leerzeichen, Minuszeichen) – wie parseNumber in check.ts */
const THOUSANDS = /^-?[1-9]\d{0,2}(\.\d{3})+$/;
export function readNumber(text: string): number | null {
  let cleaned = text.replace(/[\s  ]/g, "").replace("−", "-").replace(/°$/, "");
  if (!cleaned) return null;
  if (cleaned.includes(",")) cleaned = cleaned.replace(/\./g, "").replace(",", ".");
  else if (THOUSANDS.test(cleaned)) cleaned = cleaned.replace(/\./g, "");
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  return Number(cleaned);
}

type Verdicts = GapVerdict[];
type IndexOf = ReadonlyMap<object, number>;
type CheckNumber = (gap: NumberGap, text: string) => GapVerdict;

const textOf = (input: GapInput | undefined) => (input?.kind === "number" ? input.text.trim() : "");

// ---------------------------------------------------------------------------
// Rundungsvorgabe

const ROUND_NAMES: Record<string, string> = {
  "-3": "Tausender", "-2": "Hunderter", "-1": "Zehner", "0": "Einer", "1": "Zehntel", "2": "Hundertstel", "3": "Tausendstel", "4": "Zehntausendstel",
};

/** „Hundertstel“, „Einer“, „Zehner“ */
export const roundName = (digits: number) => ROUND_NAMES[String(digits)] ?? `${digits} Nachkommastellen`;

/** kaufmännisch runden (Hälfte vom Betrag weg), ohne Gleitkomma-Reste */
export function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  const scaled = Number((Math.abs(value) * factor).toPrecision(12));
  return Number(((Math.sign(value) * Math.round(scaled)) / factor).toFixed(Math.max(0, digits)));
}

/** gerundeter Wert als Eingabetext („3,10“ bei round 2) */
export function roundedText(value: number, digits: number): string {
  return roundTo(value, digits).toFixed(Math.max(0, digits)).replace(".", ",");
}

/** Nachkommastellen, wie getippt */
const typedDecimals = (raw: string) => (raw.replace(/[\s  °]/g, "").split(",")[1] ?? "").length;

/**
 * Prüfung mit Rundungsvorgabe: ok/Anmerkung/Fehler – oder null (kein besonderer Befund, allgemeine Fehlerprüfung weiter).
 * value = gelesene Eingabe.
 */
export function checkRounded(gap: NumberGap & { round: number }, raw: string, value: number): GapVerdict | null {
  const d = gap.round;
  const unit = 10 ** -d;
  const want = roundTo(gap.answer, d);
  // Standard: streng (genau der gerundete Wert); Toleranz nur, wenn die Aufgabe sie ausdrücklich setzt
  const slack = (gap.roundSlack ?? 0) * unit + 1e-9;
  const decimals = typedDecimals(raw);
  const name = roundName(d);
  const rule = "Runden: Schau auf die Ziffer direkt hinter der Rundungsstelle – 0 bis 4 abrunden, 5 bis 9 aufrunden.";
  const factor = 10 ** d;
  const truncated = (Math.sign(gap.answer) * Math.floor(Number((Math.abs(gap.answer) * factor).toPrecision(12)))) / factor;
  // eigener Hinweis am Feld („auf cm genau“) auch in den Meldungen
  const target = gap.roundLabel ?? `auf ${name}`;
  const truncWhy = `Du hast die Stellen hinter der Rundungsstelle einfach weggelassen. Beim Runden entscheidet die nächste Ziffer, ob die letzte Stelle um 1 größer wird.`;
  const close = Math.abs(value - gap.answer) <= unit + slack;
  // mehr Stellen als verlangt (bei Zehnern/Hundertern: kein Vielfaches der Rundungsstelle)
  const tooFine = d > 0 ? decimals > d : decimals > 0 || !Number.isInteger(Number((value / unit).toPrecision(12)));
  // genauer als verlangt, aber richtig gerundet: nur bei Werkzeug-Ergebnissen (paste/roundLenient) richtig mit Hinweis
  // (Entscheidung der Lehrkraft) – in reinen Rundungsaufgaben bleibt es eine Anmerkung
  if (tooFine && (gap.paste || gap.roundLenient) && same(roundTo(value, d), want)) return { status: "ok", note: `Runde ${target}.` };
  // „Stimmt fast“ nur, wenn die Eingabe eine genauere Rundung oder Abschneidung des echten Werts ist (12,549 → 12,55 / 12,549 / 12,54),
  // nicht bei Werten, die auf die verlangte Stelle gerundet etwas anderes ergeben (12,58); mit roundSlack großzügiger
  const cutAt = (k: number) => (Math.sign(gap.answer) * Math.floor(Number((Math.abs(gap.answer) * 10 ** k).toPrecision(12)))) / 10 ** k;
  const finer = decimals > 0 ? same(value, roundTo(gap.answer, decimals)) || same(value, cutAt(decimals)) : same(value, gap.answer);
  if (tooFine) return finer || (gap.roundSlack && close) ? { status: "remark", message: `Stimmt fast – runde ${target}.`, code: "rund.zu-genau", tag: "nicht gerundet", rule } : null;
  // weniger Stellen als verlangt (Endnullen weggelassen ist in Ordnung: 10 statt 10,00)
  if (decimals < d && !same(value, want)) {
    // nur, wenn die Eingabe genau die auf die getippte Stellenzahl gerundete Lösung ist
    const coarse = roundTo(gap.answer, decimals);
    return same(value, coarse)
      ? { status: "remark", message: `Gib das Ergebnis ${target.replace(/ genau$/, "")} genau an.`, code: "rund.zu-grob", tag: "zu grob gerundet" }
      : null;
  }
  if (same(value, want)) return { status: "ok" };
  const cut = same(value, truncated) && !same(truncated, want);
  if (Math.abs(value - want) <= slack) {
    // innerhalb der Toleranz (Zwischenrundung) – abgeschnitten trotzdem ansprechen, kostet keinen Versuch
    return cut ? { status: "remark", message: "Stimmt ungefähr – aber runde, statt abzuschneiden.", code: "rund.abgeschnitten", tag: "abgeschnitten", rule, why: truncWhy } : { status: "ok" };
  }
  if (cut) return { status: "error", message: "Abgeschnitten statt gerundet?", code: "rund.abgeschnitten", tag: "abgeschnitten", rule, why: truncWhy };
  return null;
}

// ---------------------------------------------------------------------------
// Formel-Gruppen: Bruch, Wurzel, Zehnerpotenz (MathContent.groups)

/** größter Faktor k mit kⁿ | radicand (für „teilweise Wurzelziehen“) */
function rootFactor(radicand: number, n: number): number {
  let best = 1;
  for (let k = 2; k ** n <= radicand; k++) if (radicand % k ** n === 0) best = k;
  return best;
}

/** größte Zahl k mit kⁿ = radicand (vollständige n-te Potenz), sonst 0 */
function perfectRoot(radicand: number, n: number): number {
  const k = Math.round(radicand ** (1 / n));
  return k ** n === radicand ? k : 0;
}

const normalized = new WeakSet<MathContent>();
const blankCoefs = new WeakSet<NumberGap>();
/** Faktor 1 vor der Wurzel: bei „Lösung zeigen“ leer */
export const isBlankCoef = (gap: NumberGap) => blankCoefs.has(gap);

/**
 * Tasten in Formel-Gruppen einheitlich (der Ziffernblock verrät kein Vorzeichen und keine Form): Zehnerpotenz – Mantisse
 * mit Komma und Minus, Exponent mit Minus; Bruch und Wurzel – alle Felder bekommen dieselben Tasten; der Faktor vor der
 * Wurzel darf leer bleiben (= 1). Wird einmal je Formel beim Sammeln der Lücken angewandt.
 */
export function normalizeMathGroups(node: MathContent) {
  if (!node.groups?.length || normalized.has(node)) return;
  normalized.add(node);
  const slots = (node.slots ?? []) as NumberGap[];
  const unify = (indices: (number | undefined)[]) => {
    const gaps = indices.filter((i): i is number => i !== undefined).map((i) => slots[i]).filter((g) => g?.gap === "number");
    const signed = gaps.some((g) => g.signed), decimal = gaps.some((g) => g.decimal);
    for (const g of gaps) { if (signed) g.signed = true; if (decimal) g.decimal = true; }
  };
  for (const group of node.groups) {
    if (group.kind === "vec" || group.kind === "line" || group.kind === "plane" || group.kind === "lage") {
      // Vektorfelder: Minus und Komma an allen Feldern, gleiche Breite (verrät weder Größe noch Vorzeichen der Lösung)
      const indices = group.kind === "vec" ? group.v : group.kind === "line" || group.kind === "lage" ? [...group.p, ...group.u] : [...group.p, ...group.u, ...group.w];
      const fields = indices.map((i) => slots[i]).filter((g): g is NumberGap => g?.gap === "number");
      const width = Math.max(3, ...fields.map((g) => String(g.answer).replace(".", ",").length));
      for (const g of fields) { g.signed = true; g.decimal = true; g.width = width; }
      continue;
    }
    if (group.kind === "coordEq" || group.kind === "lageGE") {
      // Koeffizientenfelder bzw. Stütz-/Richtungsvektor: Minus und Komma an allen Feldern, gleiche Breite
      const indices = group.kind === "coordEq" ? [...group.n, group.d] : [...group.p, ...group.u];
      const fields = indices.map((i) => slots[i]).filter((g): g is NumberGap => g?.gap === "number");
      const width = Math.max(3, ...fields.map((g) => String(g.answer).replace(".", ",").length));
      for (const g of fields) { g.signed = true; g.decimal = true; g.width = width; }
      continue;
    }
    if (group.kind === "sci") {
      const mant = slots[group.mant], exp = slots[group.exp];
      if (mant?.gap === "number") { mant.decimal = true; mant.signed = true; }
      if (exp?.gap === "number") exp.signed = true;
    } else if (group.kind === "frac") {
      const num = slots[group.num], den = slots[group.den];
      if (num?.gap === "number" && den?.gap === "number" && !group.unsigned) { num.signed = true; den.signed = true; }
      unify([group.num, group.den]);
    } else {
      if (group.kind === "coefpow") { unify([group.coef, group.base, group.exp]); const e = slots[group.exp]; if (e?.gap === "number") e.signed = true; continue; }
      const coefs = group.kind === "rootsum" ? group.terms.map((term) => term.coef) : [group.coef];
      unify([...coefs, ...(group.kind === "rootsum" ? group.terms.map((term) => term.rad) : [group.rad]), ...(group.kind === "rootfrac" ? [group.den] : [])]);
      for (const index of coefs) {
        const coef = index === undefined ? undefined : slots[index];
        if (coef?.gap !== "number") continue;
        coef.optional = true;
        // Koeffizient 1 schreibt man nicht: „Lösung zeigen“ lässt das Feld leer
        if (coef.answer === 1) blankCoefs.add(coef);
      }
    }
  }
}

export function checkMathGroups(node: MathContent, indexOf: IndexOf, inputs: readonly GapInput[], verdicts: Verdicts, checkNumber: CheckNumber) {
  const slots = node.slots ?? [];
  for (const group of node.groups ?? []) checkMathGroup(group, slots, indexOf, inputs, verdicts, checkNumber);
}

function checkMathGroup(group: MathGroup, slots: MathContent["slots"] & object, indexOf: IndexOf, inputs: readonly GapInput[], verdicts: Verdicts, checkNumber: CheckNumber) {
  const at = (slot: number | undefined) => (slot === undefined ? undefined : indexOf.get(slots[slot] as object));
  const read = (index: number | undefined) => (index === undefined ? null : readNumber(textOf(inputs[index])));
  const empty = (index: number | undefined) => index !== undefined && !textOf(inputs[index]);
  const setAll = (indices: (number | undefined)[], verdict: GapVerdict) => { for (const index of indices) if (index !== undefined) verdicts[index] = verdict; };

  if (group.kind === "vec" || group.kind === "line" || group.kind === "plane" || group.kind === "lage" || group.kind === "lageGE") { checkVecGroup(group, at, textOf, inputs, verdicts); return; }
  if (group.kind === "coordEq") { checkCoordEq(group, at, textOf, inputs, verdicts); return; }

  if (group.kind === "frac") {
    const ni = at(group.num), di = at(group.den);
    if (ni === undefined || di === undefined || empty(ni) || empty(di)) return;
    const n = read(ni), d = read(di);
    if (n === null || d === null) return;
    const [p, q] = group.value;
    // gezielte Fehlerwerte eines Feldes (mistakes am Zähler/Nenner) haben Vorrang vor den Gruppentexten, nicht vor „wertgleich“
    const targeted = (index: number, value: number) => { const gap = slots[index === ni ? group.num : group.den] as NumberGap; return !!gap?.mistakes?.some((m) => same(m.value, value)); };
    const text = (code: keyof FracTexts, fallback: string) => group.texts?.[code] ?? fallback;
    if (d === 0) { setAll([di], { status: "error", message: text("nenner-null", "Durch 0 kann man nicht teilen."), code: "bruch.nenner-null" }); return; }
    if (same(n * q, p * d)) {
      if (!Number.isInteger(n) || !Number.isInteger(d)) {
        setAll([ni, di], { status: "remark", message: text("ganzzahlig", "Stimmt – schreib Zähler und Nenner als ganze Zahlen."), code: "bruch.ganzzahlig", tag: "Dezimalzahl im Bruch" });
        return;
      }
      if (group.reduce && gcd(Math.abs(n), Math.abs(d)) !== 1) {
        setAll([ni, di], group.reduce === "remark"
          ? { status: "remark", message: text("kuerzen", "Stimmt – kürze noch vollständig."), code: "bruch.kuerzen", tag: "nicht gekürzt" }
          : { status: "error", message: text("kuerzen", "Kürze noch vollständig."), code: "bruch.kuerzen", tag: "nicht gekürzt" });
        return;
      }
      if (d < 0 && n < 0) { setAll([ni, di], { status: "remark", message: text("minus-minus", "Stimmt – Minus durch Minus ist Plus: schreib den Bruch ohne Minuszeichen."), code: "bruch.minus-minus", tag: "Minus durch Minus" }); return; }
      // Minus im Nenner ist richtig (1/(−27) = −1/27): zählt als gelöst, mit Hinweis auf die übliche Schreibweise. Hat die Gruppe
      // eigene Texte dafür (z. B. Wurzelexponent ⁿ√, der positiv sein muss), ist es dort fachlich falsch: Anmerkung wie bisher
      if (d < 0) {
        setAll([ni, di], group.texts?.["minus-nenner"]
          ? { status: "remark", message: group.texts["minus-nenner"], code: "bruch.minus-nenner", tag: "Minus im Nenner" }
          : { status: "ok", note: "Richtig – üblich schreibt man das Minus in den Zähler." });
        return;
      }
      setAll([ni, di], { status: "ok" });
      return;
    }
    // Reihenfolge: wertgleich (oben, z. B. „kürze noch“) → gezielte Feld-Fehlerwerte → Gruppentexte
    if (targeted(ni, n) || targeted(di, d)) return;
    if (p !== 0 && same(n * q, -p * d)) { setAll([ni, di], { status: "error", message: text("vorzeichen", "Achte auf das Vorzeichen."), code: "bruch.vorzeichen", tag: "Vorzeichen" }); return; }
    if (n !== 0 && same(d * q, p * n)) { setAll([ni, di], { status: "error", message: text("kehrwert", "Zähler und Nenner sind vertauscht."), code: "bruch.kehrwert", tag: "Kehrwert" }); return; }
    // falscher Wert: einzeln richtige Teile (z. B. der Zähler) bleiben unmarkiert – mindestens ein Feld wird falsch
    if (verdicts[ni].status !== "error" && verdicts[di].status !== "error") verdicts[di] = { status: "error" };
    return;
  }

  if (group.kind === "rootsum" || group.kind === "rootfrac") { checkRootExtras(group, at, read, empty, setAll, verdicts); return; }
  if (group.kind === "coefpow") {
    // Koeffizient · Basis^Exponent als Ganzes nach dem Wert (z. B. 3 · 2^☐ = 24, ☐ · 10^☐)
    const ci = at(group.coef), bi = at(group.base), ei = at(group.exp);
    if (empty(ei) || (bi !== undefined && empty(bi))) return;
    const a = ci === undefined || empty(ci) ? 1 : read(ci), base = bi === undefined ? group.baseValue ?? 10 : read(bi), k = read(ei);
    if (a === null || base === null || k === null) return;
    const fields = [ci, bi, ei];
    if (same(a * base ** k, group.value, 1e-9)) { setAll(fields, { status: "ok" }); return; }
    for (const index of fields) if (index !== undefined && verdicts[index].status !== "error") verdicts[index] = { status: "error" };
    return;
  }

  if (group.kind === "root") {
    const ci = at(group.coef), ri = at(group.rad);
    if (ri === undefined || empty(ri)) {
      // leerer Radikand = √1: richtig, wenn der Faktor allein den Wert trifft (Quadratzahl-Wert, z. B. 6·√☐ für √36)
      if (ci !== undefined && !empty(ci)) {
        const f = read(ci), nn = group.n ?? 2;
        const want = Math.sign(group.value[0]) * Math.abs(group.value[0]) ** nn * group.value[1];
        if (f !== null && Number.isInteger(f) && same(Math.sign(f) * Math.abs(f) ** nn, want)) setAll([ci, ri], { status: "ok" });
      }
      return;
    }
    const a = ci === undefined || empty(ci) ? 1 : read(ci);
    const b = read(ri);
    if (a === null || b === null) return;
    const n = group.n ?? 2;
    const power = n === 2 ? "Quadratzahl" : n === 3 ? "Kubikzahl" : `${n}-te Potenz`;
    const fields = [ci, ri];
    if (b < 0) { setAll([ri], { status: "error", message: n % 2 === 0 ? "Unter einer Quadratwurzel steht keine negative Zahl." : undefined, code: "wurzel.negativ" }); return; }
    const [a0, b0] = group.value;
    const own = Math.sign(a) * Math.abs(a) ** n * b;
    const want = Math.sign(a0) * Math.abs(a0) ** n * b0;
    if (same(own, want)) {
      // Radikand muss eine natürliche Zahl sein (2√12,5 ist wertgleich, aber keine Wurzel-Normalform)
      if (!Number.isInteger(b)) {
        setAll(fields, { status: "remark", message: "Stimmt vom Wert her – aber unter der Wurzel soll eine natürliche Zahl stehen.", code: "wurzel.radikand", tag: "Radikand keine natürliche Zahl" });
        return;
      }
      // Vereinfachen: Standard Anmerkung („noch teilweise Wurzel ziehen“); simplify: false = jeder wertgleiche exakte Wert gilt
      const mode = group.simplify === false ? null : group.simplify ?? "remark";
      if (mode && Math.abs(a0) !== 1 && Math.abs(a) === 1 && Number.isInteger(b) && rootFactor(b, n) > 1) {
        setAll(fields, mode === "remark"
          ? { status: "remark", message: "Stimmt – aber zieh noch teilweise die Wurzel: Ein Faktor passt vor die Wurzel.", code: "wurzel.unveraendert", tag: "nicht vereinfacht" }
          : { status: "error", message: "Zieh den passenden Faktor aus der Wurzel.", code: "wurzel.unveraendert", tag: "nicht vereinfacht" });
        return;
      }
      if (mode && Number.isInteger(b) && rootFactor(b, n) > 1) {
        setAll(fields, mode === "remark"
          ? { status: "remark", message: "Stimmt – zieh noch mehr aus der Wurzel.", code: "wurzel.teilweise", tag: "nicht vereinfacht", rule: `Zerlege den Radikanden so, dass eine ${power} als Faktor vorkommt; ihre Wurzel kommt vor die Wurzel.` }
          : { status: "error", message: "Zieh noch mehr aus der Wurzel.", code: "wurzel.teilweise", tag: "nicht vereinfacht" });
        return;
      }
      setAll(fields, { status: "ok" });
      return;
    }
    if (Number.isInteger(b) && Number.isInteger(a) && b0 !== 0 && same(a * b, a0 ** n * b0)) {
      // 2√36 bzw. 72√1: die volle Potenz steht unter der Wurzel, der Rest davor – vertauscht
      if (perfectRoot(b, n)) {
        setAll(fields, { status: "error", message: `Die ${power} gehört nicht unter die Wurzel – ihre Wurzel kommt davor.`, code: "wurzel.vertauscht", tag: "vertauscht" });
        return;
      }
      // 36√2 bzw. 4√18: Faktor vor die Wurzel gezogen, ohne ihn zu radizieren
      setAll(fields, { status: "error", message: "Den Faktor vor der Wurzel musst du noch radizieren.", code: "wurzel.nicht-radiziert", tag: "Faktor nicht radiziert", why: `Unter der Wurzel steckt ein Faktor, der eine ${power} ist. Vor die Wurzel kommt nur die Wurzel dieses Faktors.` });
      return;
    }
    if (Number.isInteger(b) && b > 1 && rootFactor(b, n) > 1) {
      setAll(fields, { status: "error", message: `Unter der Wurzel steht noch eine ${power}.`, code: "wurzel.rest-potenz", tag: "noch nicht vereinfacht" });
      return;
    }
    for (const index of fields) if (index !== undefined && verdicts[index].status !== "error") verdicts[index] = { status: "error", code: "wurzel.wert" };
    return;
  }

  // Zehnerpotenz m · 10^k
  const mi = at(group.mant), ei = at(group.exp);
  if (mi === undefined || ei === undefined || empty(mi) || empty(ei)) return;
  const m = read(mi), k = read(ei);
  if (m === null || k === null) return;
  const v = group.value;
  const mantGap = slots[group.mant] as NumberGap;
  const exponent = Math.floor(Math.log10(Math.abs(v)) + 1e-12);
  const mant = v / 10 ** exponent;
  const formVerdict = (): GapVerdict => {
    const mode = group.form ?? "remark";
    return mode === "remark"
      ? { status: "remark", message: "Stimmt – aber vor dem Komma steht genau eine Ziffer von 1 bis 9.", code: "zehnerpotenz.normform", tag: "keine Normform" }
      : { status: "error", message: "Vor dem Komma steht genau eine Ziffer von 1 bis 9.", code: "zehnerpotenz.normform", tag: "keine Normform" };
  };
  // gerundete Mantisse (Taschenrechner): die Mantisse zum getippten Exponenten wie ein Zahlenfeld prüfen
  if ((mantGap.round !== undefined || mantGap.tolerance !== undefined) && Number.isInteger(k)) {
    const probe = checkNumber({ ...mantGap, answer: v / 10 ** k, mistakes: undefined }, textOf(inputs[mi]));
    if (probe.status === "ok" || probe.status === "remark") {
      if (probe.status === "remark") { setAll([mi, ei], probe); return; }
      setAll([mi, ei], Math.abs(m) >= 1 && Math.abs(m) < 10 ? { status: "ok" } : formVerdict());
      return;
    }
  } else if (same(m * 10 ** k, v, 1e-9)) {
    setAll([mi, ei], Math.abs(m) >= 1 && Math.abs(m) < 10 ? { status: "ok" } : formVerdict());
    return;
  }
  const mantissaFits = mantGap.round !== undefined
    ? checkNumber({ ...mantGap, answer: mant, mistakes: undefined }, textOf(inputs[mi])).status !== "error"
    : same(Math.abs(m), Math.abs(mant), 1e-9);
  if (mantissaFits) {
    if (m !== 0 && Math.sign(m) !== Math.sign(mant)) { setAll([mi], { status: "error", message: "Achte auf das Vorzeichen der Zahl.", code: "zehnerpotenz.vorzeichen" }); verdicts[ei] = k === exponent ? { status: "ok" } : { status: "error" }; return; }
    verdicts[mi] = { status: "ok" };
    verdicts[ei] = k === -exponent && exponent !== 0
      ? { status: "error", message: "Achte auf das Vorzeichen des Exponenten.", code: "zehnerpotenz.exponent-vorzeichen", tag: "Vorzeichen", why: "Zahlen größer als 10 haben einen positiven Exponenten, Zahlen zwischen 0 und 1 einen negativen." }
      : { status: "error", message: "Der Exponent passt noch nicht.", code: "zehnerpotenz.exponent", tag: "Exponent", next: "Zähle, um wie viele Stellen das Komma wandert." };
    return;
  }
  for (const index of [mi, ei]) if (verdicts[index].status !== "error") verdicts[index] = { status: "error" };
}

/** vereinfachte Form a√b (b quadratfrei) */
function simplifyRoot(a: number, b: number): [number, number] {
  const k = rootFactor(b, 2);
  return [a * k, b / (k * k)];
}

function checkRootExtras(
  group: Extract<MathGroup, { kind: "rootsum" | "rootfrac" }>,
  at: (slot: number | undefined) => number | undefined,
  read: (index: number | undefined) => number | null,
  empty: (index: number | undefined) => boolean,
  setAll: (indices: (number | undefined)[], verdict: GapVerdict) => void,
  verdicts: Verdicts,
) {
  if (group.kind === "rootsum") {
    const fields = group.terms.flatMap((term) => [at(term.coef), at(term.rad)]);
    if (group.terms.some((term) => empty(at(term.rad)))) return;
    const own = group.terms.map((term) => {
      const ci = at(term.coef), ri = at(term.rad);
      const a = ci === undefined || empty(ci) ? 1 : read(ci), b = read(ri);
      return a === null || b === null || b < 0 || !Number.isInteger(b) ? null : [a, b] as [number, number];
    });
    if (own.some((term) => term === null)) return;
    const key = ([a, b]: [number, number]) => { const [x, y] = simplifyRoot(a, b); return `${Math.round(x * 1e9) / 1e9}√${y}`; };
    // gleiche Radikanden zusammenfassen (a√2 + b√2 = (a+b)√2), Glieder mit Faktor 0 fallen weg
    const collect = (terms: [number, number][]) => {
      const map = new Map<number, number>();
      for (const [a, b] of terms) { const [x, y] = simplifyRoot(a, b); map.set(y, (map.get(y) ?? 0) + x); }
      return [...map.entries()].filter(([, x]) => Math.abs(x) > 1e-9).map(([y, x]) => `${Math.round(x * 1e9) / 1e9}√${y}`).sort().join("+");
    };
    const ownTerms = own as [number, number][];
    if (collect(ownTerms) !== collect(group.value)) { for (const index of fields) if (index !== undefined && verdicts[index].status !== "error") verdicts[index] = { status: "error" }; return; }
    const wantKeys = group.value.map(key).sort().join("+");
    const ownKeys = ownTerms.map(key).sort().join("+");
    const simplified = ownTerms.every(([a, b]) => { const [x, y] = simplifyRoot(a, b); return x === a && y === b; });
    if (!simplified) { setAll(fields, { status: "remark", message: "Stimmt – zieh noch mehr aus der Wurzel.", code: "wurzel.teilweise", tag: "nicht vereinfacht" }); return; }
    if (ownKeys !== wantKeys) { setAll(fields, { status: "remark", message: "Stimmt – fasse gleichartige Wurzeln zusammen.", code: "wurzel.zusammenfassen", tag: "nicht zusammengefasst" }); return; }
    setAll(fields, { status: "ok" });
    return;
  }
  // Bruch mit Wurzel a√b / c
  const ci = at(group.coef), ri = at(group.rad), di = at(group.den);
  if (empty(ri) || empty(di)) return;
  const a = ci === undefined || empty(ci) ? 1 : read(ci), b = read(ri), c = read(di);
  if (a === null || b === null || c === null) return;
  const fields = [ci, ri, di];
  if (c === 0) { setAll([di], { status: "error", message: "Durch 0 kann man nicht teilen.", code: "bruch.nenner-null" }); return; }
  const [a0, b0, c0] = group.value;
  const n = group.n ?? 2;
  const root = (v: number) => Math.sign(v) * Math.abs(v) ** (1 / n);
  if ((b < 0 && n % 2 === 0) || !same((a * root(b)) / c, (a0 * root(b0)) / c0, 1e-9)) { for (const index of fields) if (index !== undefined && verdicts[index].status !== "error") verdicts[index] = { status: "error" }; return; }
  if (!Number.isInteger(b)) { setAll(fields, { status: "remark", message: "Stimmt vom Wert her – aber unter der Wurzel soll eine natürliche Zahl stehen.", code: "wurzel.radikand" }); return; }
  if (rootFactor(Math.abs(b), n) > 1) { setAll(fields, { status: "remark", message: "Stimmt – zieh noch mehr aus der Wurzel.", code: "wurzel.teilweise", tag: "nicht vereinfacht" }); return; }
  if (Number.isInteger(a) && Number.isInteger(c) && gcd(Math.abs(a), Math.abs(c)) > 1) { setAll(fields, { status: "remark", message: "Stimmt – kürze noch den Faktor vor der Wurzel mit dem Nenner.", code: "bruch.kuerzen", tag: "nicht gekürzt" }); return; }
  setAll(fields, { status: "ok" });
}

// ---------------------------------------------------------------------------
// Lösungsmengen-Feld

const solsetCache = new WeakMap<SolutionSet, { fields: NumberGap[]; mode: SelectGap; line: NumberGap[] }>();
const solsetExtras = new WeakSet<NumberGap>();
const solsetLines = new WeakSet<NumberGap>();
/** Geradenfelder (m, b): optional, aber „Lösung zeigen“ trägt auch eine 0 ein */
export const isSolsetLine = (gap: NumberGap) => solsetLines.has(gap);
const solsetModes = new WeakSet<SelectGap>();

/** Felder, die bei „Lösung zeigen“ leer bleiben (mehr Felder als Lösungen) */
export const isSolsetExtra = (gap: NumberGap) => solsetExtras.has(gap);
/** Umschalter „Zahlen / leere Menge / alle Zahlen“ – startet auf „Zahlen“ (zählt nicht als leeres Feld) */
export const isSolsetMode = (gap: SelectGap) => solsetModes.has(gap);

/** Toleranz für m und b: 0 bei abbrechenden Werten (bis Hundertstel), sonst gerundet auf Hundertstel eingebbar */
const lineTolerance = (line: { m: number; b: number }) => ([line.m, line.b].every((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9) ? 0 : 0.005);

const isLineAnswer = (answer: SolutionSet["answer"]): answer is { m: number; b: number } => typeof answer === "object" && !Array.isArray(answer);
const solsetValues = (node: SolutionSet): (number | Pt)[] => (node.answer === "all" || isLineAnswer(node.answer) ? [] : node.answer);

/** Lücken eines Lösungsmengen-Felds (stabil je Knoten): Zahlenfelder (bei Paaren je zwei), der Umschalter, ggf. die Geradenfelder */
export function solsetParts(node: SolutionSet): { fields: NumberGap[]; mode: SelectGap; line: NumberGap[] } {
  const cached = solsetCache.get(node);
  if (cached) return cached;
  const values = solsetValues(node);
  const count = Math.max(node.fields ?? (node.pairs ? 1 : 2), values.length);
  const flat = values.flatMap((value) => (Array.isArray(value) ? value : [value]));
  const decimal = node.decimal ?? (node.round !== undefined ? node.round > 0 : flat.some((v) => !Number.isInteger(v)));
  const fields: NumberGap[] = [];
  for (let i = 0; i < count; i++) {
    const value = values[i];
    const parts = node.pairs || node.elements ? (Array.isArray(value) ? value : [0, 0]) : [typeof value === "number" ? value : 0];
    for (const [k, part] of parts.entries()) {
      const gap: NumberGap = { gap: "number", answer: part, decimal: node.elements ? false : decimal, signed: node.signed ?? true, width: node.elements ? 2 : 3 };
      // Wurzel: Faktor darf leer bleiben (= 1); Faktor 1 bleibt bei „Lösung zeigen“ leer
      if (node.elements === "root" && k === 0) { gap.optional = true; if (part === 1) blankCoefs.add(gap); }
      if (node.round !== undefined) gap.round = node.round;
      if (node.tolerance !== undefined) gap.tolerance = node.tolerance;
      if (value === undefined) solsetExtras.add(gap);
      fields.push(gap);
    }
  }
  const options = ["Zahlen", ...(node.noEmpty ? [] : ["L = { }"]), ...(node.allLabel === false ? [] : [node.allLabel ?? (node.pairs ? "unendlich viele Lösungen" : "L = ℝ")])];
  const answer = node.answer === "all" || isLineAnswer(node.answer) ? options.length - 1 : values.length === 0 ? 1 : 0;
  const mode: SelectGap = { gap: "select", options, answer };
  solsetModes.add(mode);
  // „L = {(x | y) | y = ☐x + ☐}“: zwei Felder, nur sichtbar nach „unendlich viele“ (optional: zählen nicht als leere Felder)
  const line: NumberGap[] = node.pairs && node.lineForm
    ? (isLineAnswer(node.answer) ? [node.answer.m, node.answer.b] : [0, 0]).map((value) => {
      const gap: NumberGap = { gap: "number", answer: value, decimal: true, signed: true, optional: true, width: 3 };
      if (!isLineAnswer(node.answer)) solsetExtras.add(gap);
      else solsetLines.add(gap);
      return gap;
    })
    : [];
  const parts = { fields, mode, line };
  solsetCache.set(node, parts);
  return parts;
}

export function checkSolset(node: SolutionSet, indexOf: IndexOf, inputs: readonly GapInput[], verdicts: Verdicts, checkNumber: CheckNumber) {
  const { fields, mode, line } = solsetParts(node);
  const fi = fields.map((gap) => indexOf.get(gap)!);
  const mi = indexOf.get(mode)!;
  const li = line.map((gap) => indexOf.get(gap)!);
  if (mi === undefined || fi.some((index) => index === undefined) || li.some((index) => index === undefined)) return;
  for (const index of li) verdicts[index] = { status: "ok" };
  const modeInput = inputs[mi];
  const chosen = modeInput?.kind === "select" ? modeInput.index ?? 0 : 0;
  const option = mode.options[chosen] ?? "Zahlen";
  const texts = fi.map((index) => textOf(inputs[index]));
  const anyText = texts.some(Boolean);
  const ok: GapVerdict = { status: "ok" };
  const setFields = (verdict: GapVerdict) => { for (const index of fi) verdicts[index] = verdict; };
  verdicts[mi] = ok;

  if (chosen !== 0) {
    if (anyText) {
      setFields({ status: "error", message: `Entweder Zahlen eintragen oder „${option}“ wählen.`, code: "lm.widerspruch" });
      return;
    }
    setFields(ok);
    // Geradengleichung der unendlich vielen Lösungen
    if (li.length && chosen === mode.options.length - 1 && chosen === mode.answer && isLineAnswer(node.answer)) {
      const [m, b] = li.map((index) => readNumber(textOf(inputs[index])));
      const want = node.answer;
      // nicht abbrechende Werte (−⅔) dürfen auf Hundertstel gerundet eingegeben werden
      const tol = node.tolerance ?? lineTolerance(want);
      const eq = (a: number, c: number) => Math.abs(a - c) <= tol + 1e-9;
      if (m === null || b === null) {
        // leeres Feld: nur dieses als leer werten, das andere normal prüfen
        [[li[0], m, want.m], [li[1], b, want.b]].forEach(([index, own, target]) => {
          verdicts[index as number] = own === null ? (textOf(inputs[index as number]) ? { status: "error" } : { status: "empty" }) : eq(own as number, target as number) ? { status: "ok" } : { status: "error", message: "Stell eine der Gleichungen nach y um.", code: "lm.gerade" };
        });
        return;
      }
      if (eq(m, want.m) && eq(b, want.b)) return;
      if (eq(m, want.b) && eq(b, want.m)) { for (const index of li) verdicts[index] = { status: "error", message: "Steigung und y-Achsenabschnitt vertauscht?", code: "lm.gerade-vertauscht", tag: "vertauscht" }; return; }
      verdicts[li[0]] = eq(m, want.m) ? { status: "ok" } : { status: "error", message: "Stell eine der Gleichungen nach y um.", code: "lm.gerade" };
      verdicts[li[1]] = eq(b, want.b) ? { status: "ok" } : { status: "error", message: "Stell eine der Gleichungen nach y um.", code: "lm.gerade" };
      return;
    }
    if (chosen === mode.answer) return;
    verdicts[mi] = option.includes("{ }")
      ? { status: "error", message: "Prüfe noch einmal, ob es wirklich keine Lösung gibt.", code: "lm.hat-loesungen", tag: "Lösung übersehen" }
      : { status: "error", message: node.pairs ? "Nicht jedes Zahlenpaar ist eine Lösung – setz eins zur Probe ein." : "Nicht jede Zahl ist eine Lösung – setz eine Zahl zur Probe ein.", code: "lm.nicht-alle", tag: "zu viel" };
    return;
  }
  if (!anyText) { setFields({ status: "empty" }); return; }
  if (node.accept) { checkSolsetCondition(node, fi, inputs, verdicts, texts); return; }
  if (node.elements) { checkSolsetElements(node, fi, inputs, verdicts); return; }
  const want = solsetValues(node);
  if (node.answer === "all" || isLineAnswer(node.answer) || want.length === 0) {
    const infinite = node.answer === "all" || isLineAnswer(node.answer);
    // eine richtige Lösung gefunden, es gibt aber unendlich viele
    const line = isLineAnswer(node.answer) ? node.answer : null;
    const size = node.pairs ? 2 : 1;
    const isSolution = (k: number) => {
      if (node.answer === "all") return true;
      if (!line || size !== 2 || k % 2) return false;
      const x = readNumber(texts[k]), y = readNumber(texts[k + 1] ?? "");
      return x !== null && y !== null && Math.abs(line.m * x + line.b - y) <= lineTolerance(line) * (1 + Math.abs(x)) + 1e-9;
    };
    const code = infinite ? "lm.alle" : "lm.leer-falsch";
    fi.forEach((index, k) => { verdicts[index] = texts[k] ? { status: "error", code } : ok; });
    // typische falsche Lösungen auch bei leerer Lösungsmenge (x⁶ = −729 → 3 bzw. −3)
    const typical = node.mistakes?.find((item) => fi.some((_, k) => { const v = readNumber(texts[k]); return v !== null && !Array.isArray(item.value) && same(v, item.value); }));
    if (typical) { const k = fi.findIndex((_, i) => texts[i]); if (k >= 0) verdicts[fi[k]] = fromDetail(typical); return; }
    const first = fi.findIndex((_, k) => texts[k]);
    if (first >= 0) {
      const found = infinite && isSolution(first - (first % size));
      verdicts[fi[first]] = found
        ? { status: "error", message: `Das ist eine Lösung – aber es gibt noch mehr.`, code: "lm.nur-eine", tag: "nur eine Lösung" }
        : { status: "error", message: `Setz ${node.pairs ? "dein Zahlenpaar" : "deine Zahl"} zur Probe ein – stimmt die Gleichung?`, code };
    }
    return;
  }

  // Einträge je Element (Zahl bzw. Paar)
  const size = node.pairs ? 2 : 1;
  const elements = Array.from({ length: fi.length / size }, (_, e) => fi.slice(e * size, e * size + size));
  const used = new Set<number>();
  const probe = (value: number, text: string): GapVerdict => {
    const temp: NumberGap = { gap: "number", answer: value, decimal: true, signed: true };
    if (node.round !== undefined) temp.round = node.round;
    if (node.tolerance !== undefined) temp.tolerance = node.tolerance;
    return checkNumber(temp, text);
  };
  const matches = (element: number[], target: number | Pt): GapVerdict | null => {
    const parts = Array.isArray(target) ? target : [target];
    const results = element.map((index, k) => probe(parts[k], textOf(inputs[index])));
    if (results.some((r) => r.status === "error" || r.status === "empty")) return null;
    return results.find((r) => r.status === "remark") ?? ok;
  };
  let wrong = 0;
  let partial = 0;
  const emptyElements: number[][] = [];
  for (const element of elements) {
    const filled = element.map((index) => !!textOf(inputs[index]));
    if (!filled.some(Boolean)) { emptyElements.push(element); continue; }
    if (!filled.every(Boolean)) {
      partial++;
      for (const index of element) verdicts[index] = { status: "remark", message: "Im Zahlenpaar fehlt noch eine Zahl.", code: "lm.halbes-paar" };
      continue;
    }
    const hit = want.findIndex((target, t) => !used.has(t) && matches(element, target) !== null);
    if (hit >= 0) {
      used.add(hit);
      const verdict = matches(element, want[hit])!;
      for (const index of element) verdicts[index] = verdict;
      continue;
    }
    wrong++;
    let verdict: GapVerdict = { status: "error" };
    if (want.some((target) => matches(element, target) !== null)) verdict = { status: "error", message: "Diese Lösung steht schon da.", code: "lm.doppelt", tag: "doppelt" };
    else {
      const values = element.map((index) => readNumber(textOf(inputs[index])));
      const mistake = node.mistakes?.find((item) => {
        const parts = Array.isArray(item.value) ? item.value : [item.value];
        return values.every((v, k) => v !== null && same(v, parts[k]));
      });
      if (mistake) verdict = fromDetail(mistake);
      else if (!node.pairs && values[0] !== null && want.some((target) => typeof target === "number" && target !== 0 && same(values[0]!, -target))) {
        verdict = { status: "error", message: "Achte auf das Vorzeichen.", code: "lm.vorzeichen", tag: "Vorzeichen" };
      } else if (node.pairs && values.every((v) => v !== null) && want.some((target) => Array.isArray(target) && !same(target[0], target[1]) && same(values[0]!, target[1]) && same(values[1]!, target[0]))) {
        verdict = { status: "error", message: "Erst x, dann y.", code: "lm.paar-vertauscht", tag: "vertauscht", why: "Im Zahlenpaar (x | y) steht zuerst der x-Wert, dann der y-Wert." };
      } else if (node.pairs && values.every((v) => v !== null) && want.some((target) => Array.isArray(target) && target.some((t) => t !== 0) && target.every((t, k) => same(values[k]!, -t) || (t === 0 && values[k] === 0)))) {
        verdict = { status: "error", message: "Achte auf die Vorzeichen.", code: "lm.vorzeichen", tag: "Vorzeichen" };
      }
    }
    for (const index of element) verdicts[index] = verdict;
  }
  for (const element of emptyElements) for (const index of element) verdicts[index] = ok;
  // Lösungen fehlen (alle Einträge richtig, aber zu wenige): Hinweis am ersten leeren Feld
  if (!wrong && !partial && used.size < want.length) {
    const target = emptyElements[0]?.[0] ?? fi[fi.length - 1];
    verdicts[target] = { status: "error", message: "Es fehlt noch eine Lösung.", code: "lm.fehlt", tag: "Lösung fehlt", next: "Denk an beide Vorzeichen bzw. an alle Möglichkeiten und mach die Probe." };
  }
}

/** Lösungsmenge mit Wurzel- bzw. Bruch-Elementen: Vergleich nach Wert, Reihenfolge egal, Form als Anmerkung */
function checkSolsetElements(node: SolutionSet, fi: number[], inputs: readonly GapInput[], verdicts: Verdicts) {
  const want = (Array.isArray(node.answer) ? node.answer : []) as Pt[];
  const valueOf = ([a, b]: readonly number[]) => (node.elements === "root" ? a * Math.sqrt(b) : a / b);
  const used = new Set<number>();
  let wrong = 0, partial = 0;
  const empties: number[][] = [];
  for (let e = 0; e < fi.length / 2; e++) {
    const element = fi.slice(2 * e, 2 * e + 2);
    const raw = element.map((index) => textOf(inputs[index]));
    const set = (verdict: GapVerdict) => { for (const index of element) verdicts[index] = verdict; };
    // Wurzel: leerer Faktor = 1, „−“ allein = −1
    const first = node.elements === "root" && (raw[0] === "" || raw[0] === "-" || raw[0] === "−") ? (raw[1] ? (raw[0] ? -1 : 1) : null) : readNumber(raw[0]);
    const second = readNumber(raw[1]);
    if (!raw[0] && !raw[1]) { empties.push(element); continue; }
    if (first === null || second === null) { partial++; set({ status: "remark", message: node.elements === "root" ? "Hier fehlt noch die Zahl unter der Wurzel." : "Im Bruch fehlt noch eine Zahl." }); continue; }
    if (node.elements === "frac" && second === 0) { set({ status: "error", message: "Durch 0 kann man nicht teilen.", code: "bruch.nenner-null" }); wrong++; continue; }
    if (node.elements === "root" && second < 0) { set({ status: "error", message: "Unter einer Quadratwurzel steht keine negative Zahl.", code: "wurzel.negativ" }); wrong++; continue; }
    const value = valueOf([first, second]);
    const hit = want.findIndex((target, t) => !used.has(t) && same(valueOf(target), value, 1e-9));
    if (hit < 0) {
      wrong++;
      if (want.some((target) => same(valueOf(target), value, 1e-9))) set({ status: "error", message: "Diese Lösung steht schon da.", code: "lm.doppelt", tag: "doppelt" });
      else if (want.some((target) => same(valueOf(target), -value, 1e-9))) set({ status: "error", message: "Achte auf das Vorzeichen.", code: "lm.vorzeichen", tag: "Vorzeichen" });
      else set({ status: "error" });
      continue;
    }
    used.add(hit);
    if (node.elements === "root" && Number.isInteger(second) && rootFactor(second, 2) > 1) set({ status: "remark", message: "Stimmt – zieh noch mehr aus der Wurzel.", code: "wurzel.teilweise", tag: "nicht vereinfacht" });
    else if (node.elements === "frac" && Number.isInteger(first) && Number.isInteger(second) && gcd(Math.abs(first), Math.abs(second)) > 1) set({ status: "remark", message: "Stimmt – kürze noch vollständig.", code: "bruch.kuerzen", tag: "nicht gekürzt" });
    else if (node.elements === "frac" && second < 0) set({ status: "ok", note: "Richtig – üblich schreibt man das Minus in den Zähler." });
    else set({ status: "ok" });
  }
  for (const element of empties) for (const index of element) verdicts[index] = { status: "ok" };
  if (!wrong && !partial && used.size < want.length) {
    const target = empties[0]?.[0] ?? fi[fi.length - 1];
    verdicts[target] = { status: "error", message: "Es fehlt noch eine Lösung.", code: "lm.fehlt", tag: "Lösung fehlt", next: "Denk an beide Vorzeichen und mach die Probe." };
  }
}

/**
 * Frei gewählte Lösungen: jedes Element (Zahl bzw. Paar) muss die Bedingung node.accept erfüllen (in x bzw. x und y),
 * alle Elemente verschieden, alle Felder ausgefüllt.
 */
function checkSolsetCondition(node: SolutionSet, fi: number[], inputs: readonly GapInput[], verdicts: Verdicts, texts: string[]) {
  const size = node.pairs ? 2 : 1;
  const seen: string[] = [];
  for (let e = 0; e < fi.length / size; e++) {
    const element = fi.slice(e * size, e * size + size);
    const values = element.map((index) => readNumber(textOf(inputs[index])));
    const filled = element.map((index) => !!textOf(inputs[index]));
    const set = (verdict: GapVerdict) => { for (const index of element) verdicts[index] = verdict; };
    if (!filled.some(Boolean)) { set({ status: "empty" }); continue; }
    if (!filled.every(Boolean)) { set({ status: "remark", message: "Im Zahlenpaar fehlt noch eine Zahl.", code: "lm.halbes-paar" }); continue; }
    if (values.some((v) => v === null)) { set({ status: "error" }); continue; }
    const holds = evaluateCondition(node.accept!, values[0]!, node.pairs ? values[1]! : undefined);
    if (!holds) { set({ status: "error", message: node.pairs ? "Dieses Zahlenpaar erfüllt die Bedingung nicht – mach die Probe." : "Diese Zahl erfüllt die Bedingung nicht – mach die Probe.", code: "lm.bedingung", tag: "Probe falsch" }); continue; }
    const key = values.map((v) => String(Math.round(v! * 1e9) / 1e9)).join("|");
    if (seen.includes(key)) { set({ status: "error", message: node.pairs ? "Dieses Zahlenpaar steht schon da – finde ein anderes." : "Diese Zahl steht schon da – finde eine andere.", code: "lm.doppelt", tag: "doppelt" }); continue; }
    seen.push(key);
    set({ status: "ok" });
  }
  void texts;
}

const fromDetail = (detail: { message: string } & MistakeDetail): GapVerdict => {
  const { message, ...rest } = detail as { message: string; value?: unknown } & MistakeDetail;
  delete (rest as { value?: unknown }).value;
  return { status: "error", message, ...rest };
};

// ---------------------------------------------------------------------------
// Baumdiagramm

export interface TreeLeaf { branch: TreeBranch; path: TreeBranch[] }

/** Blätter von oben nach unten (ohne „…“-Äste), mit Pfad */
export function treeLeaves(node: TreeContent): TreeLeaf[] {
  const out: TreeLeaf[] = [];
  const walk = (branches: readonly TreeBranch[], path: TreeBranch[]) => {
    for (const branch of branches) {
      if (branch.more) continue;
      const next = [...path, branch];
      if (branch.children?.length) walk(branch.children, next);
      else out.push({ branch, path: next });
    }
  };
  walk(node.children, []);
  return out;
}

const plainOf = (parts: readonly Inline[] | undefined) => (parts ?? []).map((part) => (typeof part === "string" ? part : "bold" in (part as object) ? (part as { bold: string }).bold : "?")).join("").trim();

const treePickCache = new WeakMap<TreeContent, Extract<Content, { t: "choice" }>>();

/** Pfade antippen: als Mehrfachauswahl (Optionen = Pfadnamen „rot – blau“) */
export function treePick(node: TreeContent): Extract<Content, { t: "choice" }> | null {
  if (!node.pick) return null;
  const cached = treePickCache.get(node);
  if (cached) return cached;
  const options = treeLeaves(node).map((leaf, index) => leaf.path.map((branch) => plainOf(branch.label)).join(" – ") || `Pfad ${index + 1}`);
  // doppelte Namen eindeutig machen
  const seen = new Map<string, number>();
  const unique = options.map((name) => { const n = (seen.get(name) ?? 0) + 1; seen.set(name, n); return n > 1 ? `${name} (${n})` : name; });
  const choice: Extract<Content, { t: "choice" }> = { t: "choice", options: unique, answer: [...node.pick.answer], multiple: true };
  if (node.pick.mistakes) choice.mistakes = node.pick.mistakes;
  treePickCache.set(node, choice);
  return choice;
}

/** Wert einer Beschriftung (eine Zahl als Text „0,3“ / „1/4“ / „25 %“, eine Lücke oder ein Bruch); null = unbekannt */
function inlineValue(parts: readonly Inline[] | undefined, value: (gap: NumberGap) => number | null): number | null {
  const items = (parts ?? []).filter((part) => !(typeof part === "string" && !part.trim()));
  if (items.length !== 1) return null;
  const part = items[0];
  if (typeof part === "string") {
    const text = part.trim().replace(/\$/g, "");
    const frac = /^(-?\d+)\s*\/\s*(\d+)$/.exec(text);
    if (frac) return Number(frac[1]) / Number(frac[2]);
    const percent = /^(.+?)\s*%$/.exec(text);
    if (percent) { const v = readNumber(percent[1]); return v === null ? null : v / 100; }
    return readNumber(text);
  }
  if ("gap" in part) return part.gap === "number" ? value(part) : null;
  if ("frac" in part) {
    const piece = (p: number | NumberGap | undefined) => (p === undefined ? 0 : typeof p === "number" ? p : value(p));
    const w = piece(part.frac.whole), n = piece(part.frac.num), d = piece(part.frac.den);
    return w === null || n === null || d === null || d === 0 ? null : w + n / d;
  }
  return null;
}

/** Zähler und Nenner einer Beschriftung (ein Bruch bzw. „a/b“), sonst null */
function fracParts(parts: readonly Inline[] | undefined, value: (gap: NumberGap) => number | null): [number, number] | null {
  const items = (parts ?? []).filter((part) => !(typeof part === "string" && !part.trim()));
  if (items.length !== 1) return null;
  const part = items[0];
  if (typeof part === "string") { const m = /^(-?\d+)\s*\/\s*(\d+)$/.exec(part.trim()); return m ? [Number(m[1]), Number(m[2])] : null; }
  if (typeof part === "object" && "frac" in part && part.frac.whole === undefined) {
    const piece = (p: number | NumberGap) => (typeof p === "number" ? p : value(p));
    const n = piece(part.frac.num), d = piece(part.frac.den);
    return n === null || d === null ? null : [n, d];
  }
  return null;
}

/** Baum: Äste einer Verzweigung ergeben nicht 1 · Pfadende addiert statt multipliziert – nur als Hinweis an falschen Feldern */
export function checkTree(node: TreeContent, indexOf: IndexOf, inputs: readonly GapInput[], verdicts: Verdicts) {
  const own = (gap: NumberGap) => { const index = indexOf.get(gap); return index === undefined ? null : readNumber(textOf(inputs[index])); };
  const gapsIn = (parts: readonly Inline[] | undefined): number[] => {
    const out: number[] = [];
    for (const part of parts ?? []) {
      if (typeof part !== "object") continue;
      if ("gap" in part) { const index = indexOf.get(part); if (index !== undefined) out.push(index); }
      if ("frac" in part) for (const piece of [part.frac.whole, part.frac.num, part.frac.den]) if (piece && typeof piece === "object") { const index = indexOf.get(piece); if (index !== undefined) out.push(index); }
    }
    return out;
  };
  const plainError = (index: number) => verdicts[index].status === "error" && !("message" in verdicts[index] && verdicts[index].message);
  // Verzweigungen mit Wahrscheinlichkeiten an allen Ästen
  const walk = (branches: readonly TreeBranch[]) => {
    const values = branches.map((branch) => (branch.more ? null : inlineValue(branch.p, own)));
    const complete = branches.every((branch) => !branch.more) && values.every((v) => v !== null) && branches.every((branch) => branch.p?.length);
    if (complete && Math.abs(values.reduce((a, b) => a! + b!, 0)! - 1) > 1e-6) {
      for (const branch of branches) for (const index of gapsIn(branch.p)) {
        if (plainError(index)) verdicts[index] = { status: "error", message: "Die Äste an einer Verzweigung ergeben zusammen 1.", code: "baum.summe-1", tag: "Summe nicht 1", rule: "An jeder Verzweigung ist die Summe der Wahrscheinlichkeiten 1." };
      }
    }
    for (const branch of branches) if (branch.children?.length) walk(branch.children);
  };
  walk(node.children);
  // Pfadenden: addiert statt multipliziert, Bruch-Fehler, nur letzter Ast
  for (const leaf of treeLeaves(node)) {
    const ends = gapsIn(leaf.branch.end);
    if (!ends.length) continue;
    const ps = leaf.path.map((branch) => inlineValue(branch.p, own));
    if (ps.some((v) => v === null) || ps.length < 2) continue;
    const endValue = inlineValue(leaf.branch.end, own);
    const sum = ps.reduce((a, b) => a! + b!, 0)!;
    const rule = "Pfadregel: Die Wahrscheinlichkeit eines Pfades ist das Produkt der Wahrscheinlichkeiten entlang des Pfades.";
    // ein Fehler im Pfadende (auch wenn eine Hälfte des Bruchs zufällig stimmt): alle Felder des Pfadendes markieren
    const endWrong = ends.some((index) => verdicts[index].status === "error");
    const mark = (verdict: GapVerdict) => { if (endWrong) for (const index of ends) verdicts[index] = verdict; };
    if (endValue !== null && same(endValue, sum, 1e-6)) { mark({ status: "error", message: "Entlang eines Pfades wird multipliziert, nicht addiert.", code: "baum.pfad-addiert", tag: "addiert statt multipliziert", rule }); continue; }
    // Bruch-Fehler: Nenner addiert (3/5 · 3/5 → 9/10), Zähler und Nenner addiert (6/10)
    const fracs = leaf.path.map((branch) => fracParts(branch.p, own));
    const endFrac = fracParts(leaf.branch.end, own);
    if (endFrac && fracs.every(Boolean)) {
      const nProd = fracs.reduce((a, f) => a * f![0], 1), nSum = fracs.reduce((a, f) => a + f![0], 0), dSum = fracs.reduce((a, f) => a + f![1], 0);
      if (endFrac[1] === dSum && endFrac[0] === nProd) { mark({ status: "error", message: "Beim Multiplizieren von Brüchen werden auch die Nenner multipliziert.", code: "baum.nenner-addiert", tag: "Nenner addiert", rule }); continue; }
      if (endFrac[1] === dSum && endFrac[0] === nSum) { mark({ status: "error", message: "Brüche multipliziert man: Zähler mal Zähler, Nenner mal Nenner.", code: "baum.bruch-addiert", tag: "Zähler und Nenner addiert", rule }); continue; }
    }
    const last = ps[ps.length - 1]!;
    if (endValue !== null && same(endValue, last, 1e-6) && !same(last, ps.reduce((a, b) => a! * b!, 1)!, 1e-6)) {
      mark({ status: "error", message: "Das ist nur die Wahrscheinlichkeit am letzten Ast.", code: "baum.nur-letzter-ast", tag: "nur letzter Ast", rule });
    }
  }
}

// ---------------------------------------------------------------------------
// Vierfeldertafel

export function checkFourfold(node: FourfoldContent, indexOf: IndexOf, inputs: readonly GapInput[], verdicts: Verdicts) {
  const own = (gap: NumberGap) => { const index = indexOf.get(gap); return index === undefined ? null : readNumber(textOf(inputs[index])); };
  const rows = node.cells.length, cols = node.cells[0]?.length ?? 0;
  const value = (r: number, c: number) => inlineValue(node.cells[r]?.[c], own);
  const gapAt = (r: number, c: number): number | undefined => {
    const part = (node.cells[r]?.[c] ?? []).find((item) => typeof item === "object" && "gap" in item && item.gap === "number") as NumberGap | undefined;
    return part ? indexOf.get(part) : undefined;
  };
  const plainError = (index: number | undefined) => index !== undefined && verdicts[index].status === "error" && !("message" in verdicts[index] && verdicts[index].message);
  // absolut ↔ relativ verwechselt, Prozent statt Dezimalzahl
  if (node.total) {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const index = gapAt(r, c);
      if (index === undefined || verdicts[index].status !== "error") continue;
      const gap = (node.cells[r][c].find((item) => typeof item === "object" && "gap" in item) as NumberGap);
      const v = own(gap);
      if (v === null || gap.answer === 0) continue;
      if (gap.answer < 1 && same(v, gap.answer * 100, 1e-6)) verdicts[index] = { status: "error", message: "Das ist der Prozentwert – gesucht ist die Dezimalzahl.", code: "vft.prozent", tag: "Prozent statt Dezimalzahl", next: "Teile den Prozentwert durch 100." };
      else if (same(v, gap.answer * node.total, 1e-6)) verdicts[index] = { status: "error", message: "Das ist die Anzahl – gesucht ist der Anteil.", code: "vft.absolut-relativ", tag: "Anzahl statt Anteil", next: "Teile die Anzahl durch die Gesamtzahl." };
      else if (same(v * node.total, gap.answer, 1e-6)) verdicts[index] = { status: "error", message: "Das ist der Anteil – gesucht ist die Anzahl.", code: "vft.absolut-relativ", tag: "Anteil statt Anzahl", next: "Multipliziere den Anteil mit der Gesamtzahl." };
    }
  }
  // Zeilen und Spalten müssen aufgehen: falsche Felder in einer Zeile/Spalte, die nicht aufgeht
  // Fehler in mehreren Zeilen/Spalten: „diese Zeile“ wäre irreführend – dann allgemein „in der Tafel“
  const failing: { cells: [number, number][]; code: string; one: string }[] = [];
  const check = (cells: [number, number][], code: string, one: string) => {
    const values = cells.map(([r, c]) => value(r, c));
    if (values.some((v) => v === null)) return;
    const inner = values.slice(0, -1).reduce((a, b) => a! + b!, 0)!;
    if (same(inner, values[values.length - 1]!, 1e-6)) return;
    if (cells.some(([r, c]) => plainError(gapAt(r, c)))) failing.push({ cells, code, one });
  };
  for (let r = 0; r < rows; r++) check(Array.from({ length: cols }, (_, c) => [r, c] as [number, number]), "vft.zeilensumme", "Diese Zeile geht nicht auf.");
  for (let c = 0; c < cols; c++) check(Array.from({ length: rows }, (_, r) => [r, c] as [number, number]), "vft.spaltensumme", "Diese Spalte geht nicht auf.");
  for (const line of failing) {
    const message = failing.length > 1 ? "In der Tafel geht etwas nicht auf." : line.one;
    for (const [r, c] of line.cells) { const index = gapAt(r, c); if (plainError(index)) verdicts[index!] = { status: "error", message, code: line.code, tag: "Summe geht nicht auf", rule: "In jeder Zeile und jeder Spalte ergeben die inneren Felder zusammen das Summenfeld." }; }
  }
}

// ---------------------------------------------------------------------------
// Graph ziehen (coord.draw)

/** Fenster [xMin, xMax, yMin, yMax] je Kurve (aus dem Koordinatensystem, gesetzt in collectGaps) */
const curveWindows = new WeakMap<CurveGap, [number, number, number, number]>();
export const setCurveWindow = (gap: CurveGap, window: [number, number, number, number]) => curveWindows.set(gap, window);
export const curveWindow = (gap: CurveGap): [number, number, number, number] => curveWindows.get(gap) ?? [-10, 10, -10, 10];
/** Raster der Anfasser (x-Schritt, y-Schritt) wie in der Darstellung: xStep·snap, snapY ?? yStep·snap */
const curveGrids = new WeakMap<CurveGap, [number, number]>();
export const setCurveGrid = (gap: CurveGap, xStep: number, yStep: number) => curveGrids.set(gap, [xStep * (gap.snap ?? 1), gap.snapY ?? yStep * (gap.snap ?? 1)]);
export const curveGrid = (gap: CurveGap): [number, number] => curveGrids.get(gap) ?? [gap.snap ?? 1, gap.snapY ?? gap.snap ?? 1];

/** Abweichung einer Kurve zu den Messpunkten (fitTo) */
function fitError(gap: CurveGap, f: Fn): number {
  const pts = gap.fitTo!.points;
  const d = pts.map(([x, y]) => f(x) - y);
  if (d.some((v) => !Number.isFinite(v))) return Infinity;
  return gap.fitTo!.measure === "abs" ? d.reduce((s, v) => s + Math.abs(v), 0) / d.length : Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length);
}

/** kleinste Abweichung über alle Rasterlagen der Anfasser (einmal je Lücke berechnet) */
const bestFits = new WeakMap<CurveGap, number>();
export function bestFitError(gap: CurveGap): number {
  const cached = bestFits.get(gap);
  if (cached !== undefined) return cached;
  const [x0, x1, y0, y1] = curveWindow(gap);
  const [sx, sy] = curveGrid(gap);
  const clean = (v: number) => Number(v.toPrecision(12));
  const xs: number[] = [], ys: number[] = [];
  for (let x = x0; x <= x1 + 1e-9; x += sx) xs.push(clean(x));
  for (let y = y0; y <= y1 + 1e-9; y += sy) ys.push(clean(y));
  let best = gap.kind === "line" && "x" in gap.answer ? Infinity : fitError(gap, curveFn(gap.kind, gap.answer as Params));
  const tryPts = (points: Pt[], level: number | null) => { const p = curveParams(gap, points, level); if (p) best = Math.min(best, fitError(gap, curveFn(gap.kind, p))); };
  if (gap.kind === "exp") {
    const bx = gap.bAt ?? 1;
    const k = Math.max(1, Math.ceil(ys.length / 150));
    const yk = ys.filter((_, i) => i % k === 0);
    for (const c of yk) for (const ya of yk) for (const yb of yk) tryPts([[0, ya], [bx, yb]], c);
  } else {
    const full = xs.flatMap((x) => ys.map((y) => [x, y] as Pt));
    // sehr feine Raster: jede k-te Lage (höchstens ~2000² Paare); die Musterlösung ist immer dabei
    const k = Math.max(1, Math.ceil(full.length / 2000));
    const grid = full.filter((_, i) => i % k === 0);
    if (isOriginLine(gap)) for (const p of grid) tryPts([p], null);
    else for (const p of grid) for (const q of grid) tryPts([p, q], null);
  }
  bestFits.set(gap, best);
  return best;
}

/** Namen der Anfasser je Kurvenart */
export const CURVE_HANDLES: Record<CurveGap["kind"], [string, string]> = { line: ["P", "Q"], parabola: ["S", "P"], exp: ["A", "B"], sin: ["H", "N"], poly: ["A", "B"] };

/** Ursprungsgerade (line mit throughOrigin): nur ein Anfasser, der Ursprung ist immer der erste Punkt */
export const isOriginLine = (gap: CurveGap): boolean => gap.kind === "line" && !!gap.throughOrigin;
/** Punkte der Kurve: bei der Ursprungsgeraden (0 | 0) und der Anfasser P */
export const curvePoints = (gap: CurveGap, points: readonly Pt[]): Pt[] => (isOriginLine(gap) ? (points.length ? [[0, 0], points[0]] : []) : [...points]);

type Params = Record<string, number>;

export function curveFn(kind: CurveGap["kind"], p: Params): Fn {
  switch (kind) {
    case "line": return (x) => p.m * x + p.b;
    case "parabola": return (x) => p.a * (x - p.d) ** 2 + p.e;
    case "exp": return (x) => p.a * p.b ** x + p.c;
    case "sin": return (x) => p.a * Math.sin(p.b * (x - p.d)) + p.e;
    case "poly": return () => NaN; // nicht parametrisch: siehe curvepoly.ts
  }
}

/** Parameter aus den Anfassern; null = (noch) keine passende Kurve */
export function curveParams(gap: CurveGap, given: readonly Pt[], level: number | null): Params | null {
  const points = curvePoints(gap, given);
  if (points.length < 2 || gap.kind === "poly") return null;
  const [[x1, y1], [x2, y2]] = points;
  switch (gap.kind) {
    case "line": return x1 === x2 ? null : { m: (y2 - y1) / (x2 - x1), b: y1 - ((y2 - y1) / (x2 - x1)) * x1 };
    case "parabola": return x1 === x2 ? null : { a: (y2 - y1) / (x2 - x1) ** 2, d: x1, e: y1 };
    case "exp": {
      // A bei x₁ (y-Achse), B bei x₂ (Standard 1): a·b^x₁ + c = y₁, a·b^x₂ + c = y₂
      const c = level ?? 0;
      if (x1 === x2 || y1 === c) return null;
      const ratio = (y2 - c) / (y1 - c);
      if (!(ratio > 0) || ratio === 1) return null;
      const b = ratio ** (1 / (x2 - x1));
      return { a: (y1 - c) / b ** x1, b, c };
    }
    case "sin": {
      // H = Hochpunkt, N = Punkt auf der Mittellinie (Nulldurchgang); Abstand = Viertelperiode
      const q = x1 - x2;
      if (q === 0 || y1 === y2) return null;
      const b = Math.PI / (2 * Math.abs(q));
      return q > 0 ? { a: y1 - y2, b, d: x2, e: y2 } : { a: y1 - y2, b, d: x2 - Math.PI / b, e: y2 };
    }
  }
}

/** Anfasser der Musterlösung (für „Lösung zeigen“ und Selbsttest) */
export function curveSolution(gap: CurveGap): { points: Pt[]; level: number | null } {
  const [x0, x1] = curveWindow(gap);
  const inside = (x: number) => Math.min(x1, Math.max(x0, x));
  switch (gap.kind) {
    case "line": {
      if ("x" in gap.answer) { const [, , y0, y1] = curveWindow(gap); const k = gap.answer.x; const ya = Math.ceil(y0) + 1; return { points: [[k, ya], [k, Math.min(y1, ya + 2)]], level: null }; }
      const { m, b } = gap.answer;
      if (gap.throughOrigin) {
        // ein Rasterpunkt auf der Geraden (ganze Zahlen im Fenster), möglichst nah am Ursprung
        const [, , y0, y1] = curveWindow(gap);
        for (let x = 1; x <= x1; x++) { const y = m * x; if (Math.abs(y - Math.round(y)) < 1e-9 && y >= y0 && y <= y1) return { points: [[x, y]], level: null }; }
        const xs = Math.max(1, Math.min(x1, 1));
        return { points: [[xs, m * xs]], level: null };
      }
      // zwei Rasterpunkte (ganze Zahlen) auf der Geraden im Fenster, möglichst nah bei 0; sonst x = 0 und x = 1
      const [, , y0, y1] = curveWindow(gap);
      const grid: number[] = [];
      for (let x = Math.ceil(x0); x <= x1; x++) { const y = m * x + b; if (Math.abs(y - Math.round(y)) < 1e-9 && y >= y0 && y <= y1) grid.push(x); }
      grid.sort((p, q) => Math.abs(p) - Math.abs(q) || p - q);
      const [a, c] = grid.length >= 2 ? [grid[0], grid[1]].sort((p, q) => p - q) : [inside(0), inside(x1 >= 1 ? 1 : -1)];
      return { points: [[a, m * a + b], [c, m * c + b]], level: null };
    }
    case "parabola": { const { a, d, e } = gap.answer; return { points: [[d, e], [d + 1, e + a]], level: null }; }
    case "exp": { const { a, b, c } = gap.answer; const x2 = gap.bAt ?? 1; return { points: [[0, a + c], [x2, a * b ** x2 + c]], level: c }; }
    case "sin": { const { a, b, d, e } = gap.answer; return { points: [[d + Math.PI / (2 * b), e + a], [d, e]], level: null }; }
    case "poly": return { points: polySolution(gap, curveWindow(gap), curveGrid(gap)), level: null };
  }
}

/** Stellen, an denen verglichen wird: gleichmäßig im Fenster, nur wo die Lösung im (erweiterten) Fenster liegt */
function probeXs(gap: CurveGap, f: Fn): number[] {
  const [x0, x1, y0, y1] = curveWindow(gap);
  const span = y1 - y0;
  const xs = Array.from({ length: 41 }, (_, i) => x0 + ((x1 - x0) * i) / 40);
  const kept = xs.filter((x) => { const y = f(x); return Number.isFinite(y) && y >= y0 - span && y <= y1 + span; });
  return kept.length >= 2 ? kept : xs;
}

export function checkCurve(gap: CurveGap, input: GapInput): GapVerdict {
  if (gap.kind === "poly") return checkPoly(gap, input, curveWindow(gap));
  const verdict = checkCurveRaw(gap, input);
  // Parabel: Scheitel und Punkt vertauscht gesetzt?
  if (verdict.status === "error" && gap.kind === "parabola" && input.kind === "curve" && input.points.length === 2) {
    const swapped = checkCurveRaw(gap, { ...input, points: [input.points[1], input.points[0]] });
    if (swapped.status === "ok") return { status: "error", message: "Setz zuerst den Scheitel S, dann einen Punkt P.", code: "parabel.vertauscht", tag: "Punkte vertauscht" };
  }
  return verdict;
}

function checkCurveRaw(gap: CurveGap, input: GapInput): GapVerdict {
  if (input.kind !== "curve") return { status: "error" };
  if (isOriginLine(gap)) {
    if (!input.points.length) return { status: "empty" };
    const p = input.points[0];
    if (p[0] === 0 && p[1] === 0) return { status: "error", message: "Setz P nicht in den Ursprung. Die Gerade braucht noch einen zweiten Punkt, und der ist P.", code: "ursprung.p-im-ursprung", tag: "P im Ursprung" };
    if (p[0] === 0) return { status: "error", message: "P liegt auf der y-Achse. Dann wäre die Gerade senkrecht und kein Graph einer Funktion.", code: "ursprung.senkrecht", tag: "senkrecht" };
  } else if (input.points.length < 2) return input.points.length ? { status: "remark", message: "Setz noch den zweiten Punkt." } : { status: "empty" };
  const pts = curvePoints(gap, input.points);
  // senkrechte Gerade x = k
  if (gap.kind === "line") {
    const vertical = Math.abs(pts[0][0] - pts[1][0]) < 1e-9;
    if ("x" in gap.answer) {
      if (vertical && Math.abs(pts[0][0] - gap.answer.x) <= (gap.tolerance ?? 1e-6)) return { status: "ok" };
      if (vertical) return { status: "error", message: "Die senkrechte Gerade liegt noch an der falschen Stelle.", code: "gerade.senkrecht-stelle", tag: "Stelle" };
      return { status: "error", message: "Die Gerade stimmt noch nicht – bei x = k haben alle Punkte denselben x-Wert.", code: "gerade.senkrecht", tag: "senkrecht" };
    }
    if (vertical && pts[0][1] === pts[1][1]) return { status: "error", message: "Setz zwei verschiedene Punkte.", code: "graph.ungueltig" };
  }
  const own = curveParams(gap, input.points, input.level);
  if (!own) {
    const message = gap.kind === "line" ? "Eine senkrechte Linie ist kein Graph einer Funktion." : "Mit diesen Punkten gibt es keine passende Kurve.";
    return { status: "error", message, code: "graph.ungueltig" };
  }
  const want = gap.answer as Params;
  const f = curveFn(gap.kind, own), g = curveFn(gap.kind, want);
  // Anpassung an Messpunkte: jede Lage, die kaum schlechter passt als die beste Rasterlage, ist richtig
  if (gap.fitTo?.points.length) {
    const [, , wy0, wy1] = curveWindow(gap);
    const maxWorse = gap.fitTo.maxWorse ?? 0.05 * (wy1 - wy0);
    if (fitError(gap, f) <= bestFitError(gap) + maxWorse + 1e-9) return { status: "ok" };
  }
  // Skizze einer Parabel durch zwei Nullstellen: Öffnung und Nullstellen zählen, die Streckung nicht
  if (gap.kind === "parabola" && gap.zeros) {
    const zt = gap.tolerance ?? 0.05;
    if (Math.sign(own.a) !== Math.sign((want as { a: number }).a)) return { status: "error", message: "Nach oben oder nach unten geöffnet?", code: "parabel.oeffnung", tag: "Öffnung" };
    if (gap.zeros.every((z) => Math.abs(f(z)) <= zt + 1e-9)) return { status: "ok" };
    return { status: "error", message: "Die Parabel muss durch beide Nullstellen gehen.", code: "parabel.nullstellen", tag: "Nullstellen", next: "Setz den Scheitel mittig zwischen die Nullstellen. Zieh P dann auf eine der Nullstellen." };
  }
  if (gap.kind === "line" && gap.tangent) {
    const { at: P, tol = 0.3, slopeTol = 0.15 } = gap.tangent;
    const wantM = (want as { m: number }).m;
    const error = (message: string, code: string, tag: string): GapVerdict => ({ status: "error", message, code, tag });
    if (Math.abs(f(P[0]) - P[1]) > tol + 1e-9) return error("Die Gerade geht nicht durch den Berührpunkt P.", "tangente.durch-p", "nicht durch P");
    if (Math.abs(own.m - wantM) <= slopeTol + 1e-9) return { status: "ok" };
    if (wantM !== 0 && own.m * wantM <= 0 && Math.abs(own.m - wantM) > slopeTol) return error("Fällt der Graph in P oder steigt er? Prüfe das Vorzeichen der Steigung.", "tangente.vorzeichen", "Vorzeichen der Steigung");
    const steeper = Math.abs(own.m) > Math.abs(wantM);
    return error(steeper ? "Die Gerade ist zu steil: Sie schneidet den Graphen, statt ihn in P zu berühren." : "Die Gerade ist zu flach: Sie schneidet den Graphen, statt ihn in P zu berühren.", steeper ? "tangente.zu-steil" : "tangente.zu-flach", steeper ? "zu steil" : "zu flach");
  }
  if (gap.kind === "line" && gap.band) {
    const tol = gap.band.tol;
    const d = gap.band.at.map((x) => f(x) - g(x));
    if (d.every((v) => Math.abs(v) <= tol + 1e-9)) return { status: "ok" };
    const next = "Etwa gleich viele Punkte sollen über und unter der Geraden liegen.";
    // beide Stellen auf derselben Seite: zu hoch/zu tief; sonst stimmt die Richtung (Steigung) nicht
    if (d.every((v) => v > tol)) return { status: "error", message: "Die Gerade liegt insgesamt zu hoch.", code: "ausgleich.hoehe", tag: "zu hoch", next };
    if (d.every((v) => v < -tol)) return { status: "error", message: "Die Gerade liegt insgesamt zu tief.", code: "ausgleich.hoehe", tag: "zu tief", next };
    const steeper = Math.abs(own.m) > Math.abs((want as { m: number }).m);
    return { status: "error", message: steeper ? "Die Gerade ist zu steil." : "Die Gerade ist zu flach.", code: "ausgleich.steigung", tag: steeper ? "zu steil" : "zu flach", next };
  }
  const [, , y0, y1] = curveWindow(gap);
  const tol = gap.tolerance ?? (y1 - y0) * 1e-6;
  const xs = probeXs(gap, g);
  if (xs.every((x) => Math.abs(f(x) - g(x)) <= tol + 1e-9)) return { status: "ok" };
  if (isOriginLine(gap)) {
    const m = (want as { m: number }).m;
    if (m !== 0 && own.m * m < 0) return { status: "error", message: "Steigt die Gerade oder fällt sie?", code: "ursprung.vorzeichen", tag: "Vorzeichen der Steigung" };
    return { status: "error", message: `Die Gerade ist ${Math.abs(own.m) > Math.abs(m) ? "zu steil" : "zu flach"}. Sie geht durch den Ursprung, nur P liegt noch nicht richtig.`, code: "ursprung.steigung", tag: Math.abs(own.m) > Math.abs(m) ? "zu steil" : "zu flach", next: "Geh vom Ursprung eine Einheit nach rechts: Um wie viel steigt die Gerade dort?" };
  }
  return curveMistake(gap.kind, own, want, Math.max(tol, 1e-6), gap.kind === "exp" ? gap.bAt ?? 1 : 1);
}

function curveMistake(kind: CurveGap["kind"], own: Params, want: Params, tol: number, bAt = 1): GapVerdict {
  const eq = (a: number, b: number) => Math.abs(a - b) <= tol + 1e-9;
  const error = (message: string, code: string, tag: string, next?: string): GapVerdict => ({ status: "error", message, code, tag, ...(next ? { next } : {}) });
  switch (kind) {
    case "line":
      if (want.m !== 0 && eq(own.m, -want.m) && eq(own.b, want.b)) return error("Steigt die Gerade oder fällt sie?", "gerade.vorzeichen", "Vorzeichen der Steigung");
      if (!eq(want.m, want.b) && eq(own.m, want.b) && eq(own.b, want.m)) return error("Steigung und y-Achsenabschnitt vertauscht?", "gerade.vertauscht", "m und b vertauscht", "In y = mx + b steht m vor dem x, b ist der Schnittpunkt mit der y-Achse.");
      if (want.m !== 0 && Math.abs(want.m) !== 1 && eq(own.b, want.b) && eq(own.m, 1 / want.m)) return error("Kehrwert der Steigung? Steigung = senkrechter : waagerechter Unterschied.", "gerade.kehrwert", "Kehrwert");
      if (eq(own.m, want.m)) return error("Die Steigung stimmt – aber die Gerade schneidet die y-Achse woanders.", "gerade.achsenabschnitt", "y-Achsenabschnitt");
      if (eq(own.b, want.b)) return error("Der y-Achsenabschnitt stimmt – die Steigung noch nicht.", "gerade.steigung", "Steigung", "Geh vom Punkt auf der y-Achse eine Einheit nach rechts und so viele nach oben oder unten, wie die Steigung sagt.");
      return error("Die Gerade stimmt noch nicht.", "gerade.falsch", "Gerade");
    case "parabola":
      if (Math.sign(own.a) !== Math.sign(want.a)) return error("Nach oben oder nach unten geöffnet?", "parabel.oeffnung", "Öffnung");
      if (want.d !== 0 && eq(own.d, -want.d)) return error("Die Verschiebung in x-Richtung geht in die andere Richtung.", "parabel.scheitel-x", "Verschiebung in x-Richtung", "Bei (x − d)² liegt der Scheitel bei x = d.");
      if (!eq(own.d, want.d)) return error("Der Scheitel liegt noch nicht an der richtigen x-Stelle.", "parabel.scheitel-x", "Scheitel x");
      if (!eq(own.e, want.e)) return error("Der Scheitel liegt noch nicht in der richtigen Höhe.", "parabel.scheitel-y", "Scheitel y");
      return error("Der Scheitel stimmt – die Form (Streckung) noch nicht.", "parabel.streckung", "Streckung", "Geh vom Scheitel eine Einheit nach rechts: Um wie viel steigt oder fällt die Parabel dort?");
    case "exp":
      if (!eq(own.c, want.c)) return error("Die Asymptote liegt noch nicht richtig.", "exp.asymptote", "Asymptote");
      if (!eq(own.a + own.c, want.a + want.c)) return error("Der Schnittpunkt mit der y-Achse stimmt noch nicht.", "exp.startwert", "Startwert");
      return error("Der Wachstumsfaktor stimmt noch nicht.", "exp.faktor", "Wachstumsfaktor", `Vergleiche den Wert bei x = ${String(bAt).replace(".", ",")} mit dem Wert bei x = 0.`);
    case "sin": {
      if (!eq(own.e, want.e)) return error("Die Mittellinie liegt noch nicht richtig.", "sin.mittellinie", "Mittellinie");
      if (!eq(Math.abs(own.a), Math.abs(want.a))) return error("Die Amplitude stimmt noch nicht.", "sin.amplitude", "Amplitude");
      if (!eq((2 * Math.PI) / own.b, (2 * Math.PI) / want.b)) return error("Die Periode stimmt noch nicht.", "sin.periode", "Periode");
      // an der Mittellinie gespiegelt (a mit falschem Vorzeichen): Hoch- und Tiefpunkte vertauscht
      { const fo = curveFn("sin", own), fw = curveFn("sin", want), period = (2 * Math.PI) / want.b;
        if (Array.from({ length: 24 }, (_, i) => (i * period) / 24).every((x) => Math.abs(fo(x) - want.e + (fw(x) - want.e)) <= tol + 1e-9))
          return error("Die Kurve ist an der Mittellinie gespiegelt – wo ein Hochpunkt sein soll, liegt ein Tiefpunkt.", "sin.gespiegelt", "gespiegelt", "Setz H auf einen Hochpunkt der gesuchten Kurve."); }
      return error("Die Kurve ist noch verschoben.", "sin.verschiebung", "Verschiebung");
    }
    case "poly": return error("Der Verlauf stimmt noch nicht.", "poly.falsch", "Verlauf");
  }
}

/** Selbsttest-Hilfe: kann die Vorschrift gelesen werden? */
export const fnReadable = (src: string) => compileFn(src) !== null;


// ---------------------------------------------------------------------------
// Vektor-Eingaben (Spaltenvektoren in pmatrix): Bedingung statt fester Lösung. Alles exakt mit Brüchen (exact.ts):
// Eingaben sind Dezimalzahlen und werden als Bruch gelesen, kein Gleitkomma-Vergleich.

const fmtNum = (x: number) => String(Math.round(x * 1e6) / 1e6).replace(".", ",").replace("-", "−");
const vecText = (v: RV) => `(${v.map((x) => fmtNum(toNumber(x))).join(" | ")})ᵀ`;
const vecError = (message: string, code: string, extra: Partial<MistakeDetail> = {}): GapVerdict => ({ status: "error", message, code, groupMessage: message, ...extra });
const NULLVEK = "Der Nullvektor passt nicht: Gesucht ist ein Vektor, der nicht der Nullvektor ist.";

/** Rückmeldung zu einem Vektor v, der die Regel verletzt – oder null (erfüllt) */
function vecRuleVerdict(v: RV, group: Extract<MathGroup, { kind: "vec" }>): GapVerdict | null {
  const rule = group.rule;
  const name = group.name ?? "dem gegebenen Vektor";
  for (const other of group.not ?? []) if (rvEq(v, rvFrom(other))) return vecError("Das ist schon gegeben. Gib einen anderen Vektor an.", "vek.schon-gegeben", { tag: "schon gegeben" });
  const zero = rvIsZero(v);
  if (!zero) for (const other of group.notParallel ?? []) if (rvCollinear(v, rvFrom(other))) return vecError("Das ist ein Vielfaches des gegebenen Vektors. Gib eine andere Richtung an.", "vek.kollinear", { tag: "kollinear", why: "Ein Vielfaches beschreibt dieselbe Richtung, also keine zweite Gerade." });
  switch (rule.is) {
    case "collinear": {
      const to = rvFrom(rule.to);
      if (zero) return vecError(NULLVEK, "vek.nullvektor", { tag: "Nullvektor", why: "Der Nullvektor hat keine Richtung. Gesucht ist ein Vektor, der in dieselbe oder die entgegengesetzte Richtung zeigt.", next: "Wähle einen Faktor r ≠ 0 und multipliziere jede Komponente damit." });
      if (rvIsZero(to) || rvFactor(v, to) !== null) return null;
      if (to.some((x, i) => ratZero(x) && !ratZero(v[i]))) return vecError("Eine Komponente muss 0 bleiben – sonst zeigt der Vektor nicht in dieselbe Richtung.", "vek.nicht-kollinear", { tag: "nicht kollinear", why: "Bei einem Vielfachen wird jede Komponente mit derselben Zahl multipliziert; aus 0 wird wieder 0." });
      const ratios = to.map((x, i) => (ratZero(x) ? null : v[i])).map((x, i) => (x === null ? null : toNumber(x) / toNumber(to[i]))).filter((r): r is number => r !== null);
      const nearly = ratios.length === 3 && (Math.abs(ratios[0] - ratios[1]) < 1e-9 || Math.abs(ratios[0] - ratios[2]) < 1e-9 || Math.abs(ratios[1] - ratios[2]) < 1e-9);
      return vecError(nearly ? "Eine Komponente passt nicht zum gleichen Faktor." : "Nicht jede Komponente ist mit demselben Faktor multipliziert.", "vek.nicht-kollinear", { tag: "nicht kollinear", why: `Ein Vielfaches von ${name} entsteht, wenn man alle Komponenten mit derselben Zahl r multipliziert.`, next: "Bestimme r aus einer Komponente und prüfe die anderen." });
    }
    case "notCollinear": {
      const to = rvFrom(rule.to);
      if (zero) return vecError(NULLVEK, "vek.nullvektor", { tag: "Nullvektor", why: "Der Nullvektor ist zu jedem Vektor kollinear (0 · u = o). Gesucht ist ein Vektor, der nicht parallel ist." });
      if (!rvCollinear(v, to)) return null;
      return vecError("Dieser Vektor ist ein Vielfaches – er ist kollinear. Gesucht ist ein nicht kollinearer Vektor.", "vek.kollinear", { tag: "kollinear", why: "Kollinear heißt: Es gibt eine Zahl r mit v = r · u.", next: "Ändere eine Komponente so, dass die Verhältnisse nicht mehr alle gleich sind." });
    }
    case "orthogonal": {
      const targets = (Array.isArray(rule.to[0]) ? rule.to : [rule.to]) as number[][];
      if (zero) return vecError(NULLVEK, "vek.nullvektor", { tag: "Nullvektor", why: "Der Nullvektor steht zwar auf jedem Vektor senkrecht, hat aber keine Richtung. Gesucht ist ein Vektor, der nicht der Nullvektor ist." });
      for (let k = 0; k < targets.length; k++) {
        const target = rvFrom(targets[k]);
        if (rvIsZero(target)) continue;
        const d = rvDot(v, target);
        if (d.n === 0n) continue;
        const which = targets.length > 1 ? (k === 0 ? " zum ersten Vektor" : " zum zweiten Vektor") : "";
        if (rvCollinear(v, target)) return vecError(`Dein Vektor ist parallel${which}, nicht senkrecht.`, "vek.parallel-statt-senkrecht", { tag: "parallel statt senkrecht", why: "Senkrecht heißt: das Skalarprodukt ist 0. Parallele Vektoren haben ein Skalarprodukt ≠ 0.", next: "Rechne das Skalarprodukt aus und setze es gleich 0." });
        return vecError(`Das Skalarprodukt${which} ist nicht 0.`, "vek.nicht-orthogonal", { tag: "Skalarprodukt ≠ 0", why: `Für deinen Vektor ${vecText(v)} ergibt das Skalarprodukt ${fmtNum(toNumber(d))}. Es muss 0 sein.`, rule: "Zwei Vektoren stehen senkrecht aufeinander, wenn ihr Skalarprodukt 0 ist.", next: "Rechne das Skalarprodukt Komponente für Komponente aus und passe eine Komponente an." });
      }
      return null;
    }
    case "onLine": {
      const p = rvFrom(rule.p), u = rvFrom(rule.u);
      if (rvOnLine(v, p, u)) return null;
      if (rvCollinear(v, u) && !zero) return vecError("Das ist ein Richtungsvektor, aber kein Punkt der Geraden.", "vek.richtung-statt-punkt", { tag: "Richtung statt Punkt", why: "Ein Punkt der Geraden entsteht, wenn man für t eine Zahl in p + t · u einsetzt.", next: "Setze für t eine Zahl ein und rechne p + t · u aus." });
      return vecError("Dieser Punkt liegt nicht auf der Geraden.", "vek.punkt-nicht-auf-gerade", { tag: "nicht auf der Geraden", why: "Zu einem Punkt der Geraden gehört ein Parameterwert t, der in allen drei Zeilen passt.", next: "Setze für t eine Zahl ein und rechne p + t · u aus." });
    }
    case "notOnLine": {
      if (!rvOnLine(v, rvFrom(rule.p), rvFrom(rule.u))) return null;
      return vecError("Dieser Punkt liegt auf der Geraden. Gesucht ist ein Punkt, der nicht auf ihr liegt.", "vek.punkt-auf-gerade", { tag: "liegt auf der Geraden", why: "Ein Punkt liegt auf g, wenn es ein t gibt, das in allen drei Zeilen passt.", next: "Ändere eine Koordinate so, dass die Zeilen nicht mehr zu demselben t gehören." });
    }
    case "onPlane": {
      if (rvOnPlane(v, rvFrom(rule.p), rvFrom(rule.u), rvFrom(rule.w))) return null;
      return vecError("Dieser Punkt liegt nicht auf der Ebene.", "vek.punkt-nicht-auf-ebene", { tag: "nicht auf der Ebene", why: "Ein Punkt der Ebene entsteht, wenn man für r und s Zahlen in p + r · u + s · w einsetzt.", next: "Wähle r und s und rechne p + r · u + s · w aus." });
    }
    case "notOnPlane": {
      if (!rvOnPlane(v, rvFrom(rule.p), rvFrom(rule.u), rvFrom(rule.w))) return null;
      return vecError("Dieser Punkt liegt auf der Ebene. Gesucht ist ein Punkt, der nicht auf ihr liegt.", "vek.punkt-auf-ebene", { tag: "liegt auf der Ebene" });
    }
    case "inSpan": {
      if (zero) return vecError(NULLVEK, "vek.nullvektor", { tag: "Nullvektor" });
      if (rvInSpan(v, rule.of.map(rvFrom))) return null;
      return vecError(rule.of.length > 1 ? "Dieser Vektor liegt nicht in der Ebene (er ist keine Linearkombination der beiden Vektoren)." : "Dieser Vektor ist nicht parallel zu den gegebenen.", "vek.nicht-in-ebene", { tag: "nicht passend" });
    }
    case "angle": {
      if (zero) return vecError(NULLVEK, "vek.nullvektor", { tag: "Nullvektor", why: "Der Nullvektor hat keine Richtung, also auch keinen Winkel." });
      const to = rvFrom(rule.to);
      if (rvIsZero(to)) return null;
      const dot = rvDot(v, to), vv = rvDot(v, v), tt = rvDot(to, to);
      const lhs = ratMul(dot, dot), rhs = ratMul(vv, tt);
      const sign = dot.n > 0n ? 1 : dot.n < 0n ? -1 : 0;
      /** Winkel w (Sonderwinkel) liegt exakt vor */
      const exactly = (w: number) => { const sp = SPECIAL_ANGLES[w]; return !!sp && sign === sp.sign && ratEq(lhs, ratMul(rhs, rat(BigInt(sp.cos2[0]), BigInt(sp.cos2[1])))); };
      const cos = toNumber(dot) / Math.sqrt(toNumber(vv) * toNumber(tt));
      const own = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
      const tol = rule.tol ?? 0.05;
      const hit = (w: number) => (SPECIAL_ANGLES[w] ? exactly(w) : Math.abs(own - w) <= tol);
      if (hit(rule.deg) || (rule.acute && hit(180 - rule.deg))) return null;
      const ownText = fmtNum(Math.round(own * 10) / 10);
      if (hit(180 - rule.deg)) return vecError("Das ist der Nebenwinkel (Ergänzung zu 180°), nicht der gesuchte Winkel.", "vek.winkel-nebenwinkel", { tag: "Nebenwinkel", why: `Dein Vektor bildet mit dem gegebenen einen Winkel von ${ownText}°.`, next: "Prüfe das Vorzeichen des Skalarprodukts: Es entscheidet, ob der Winkel spitz oder stumpf ist." });
      return vecError(`Der Winkel ist nicht richtig: Dein Vektor bildet mit ${name} etwa ${ownText}°.`, "vek.winkel-falsch", { tag: "falscher Winkel", why: `Gerechnet mit cos(α) = (a · b) / (|a| · |b|) ergibt dein Vektor ${ownText}°.`, rule: "Der Winkel folgt aus cos(α) = (a · b) / (|a| · |b|).", next: "Rechne den Winkel deines Vektors mit dieser Formel nach und passe den Vektor an." });
    }
    case "equal":
      return rvEq(v, rvFrom(rule.to)) ? null : vecError("Dieser Vektor ist nicht der gesuchte.", "vek.nicht-gleich", { tag: "andere Komponenten" });
  }
}

const LAGE_NAME = { intersect: "schneidend", skew: "windschief", parallel: "echt parallel", identical: "identisch" } as const;

/** Vektor-, Geraden-, Ebenen- und Lagefelder gemeinsam prüfen (alle Felder gefüllt) */
function checkVecGroup(
  group: Extract<MathGroup, { kind: "vec" | "line" | "plane" | "lage" | "lageGE" }>,
  at: (slot: number | undefined) => number | undefined,
  text: (input: GapInput | undefined) => string,
  inputs: readonly GapInput[],
  verdicts: Verdicts,
) {
  const fieldsOf = (slotIndices: number[]) => slotIndices.map(at);
  /** exakt gelesene Felder (Dezimalzahlen als Bruch); null = unvollständig oder unlesbar */
  const readVec = (fields: (number | undefined)[]): Rat[] | null => {
    const values = fields.map((index) => (index === undefined || !text(inputs[index]) ? null : parseDecimal(text(inputs[index]))));
    return values.every((x): x is Rat => x !== null) ? values : null;
  };
  const setAll = (fields: (number | undefined)[], verdict: GapVerdict) => { for (const index of fields) if (index !== undefined) verdicts[index] = verdict; };
  const ok = (fields: (number | undefined)[]) => setAll(fields, { status: "ok" });

  if (group.kind === "vec") {
    const fields = fieldsOf(group.v);
    const v = readVec(fields);
    if (!v) return;
    const verdict = vecRuleVerdict(group.fest ? [...rvFrom(group.fest), ...v] : v, group);
    if (verdict) setAll(fields, verdict); else ok(fields);
    return;
  }

  const pf = fieldsOf(group.p), uf = fieldsOf(group.u);
  const p = readVec(pf), u = readVec(uf);
  if (!p || !u) return;

  if (group.kind === "lage") {
    const all = [...pf, ...uf];
    if (rvIsZero(u)) { setAll(uf, vecError("Der Richtungsvektor darf nicht der Nullvektor sein.", "gerade.nullvektor", { tag: "Nullvektor", why: "Mit dem Nullvektor als Richtung ist h nur ein einziger Punkt, keine Gerade." })); ok(pf); return; }
    const gp = rvFrom(group.g.p), gu = rvFrom(group.g.u);
    const { rel, point } = lineRelation(gp, gu, p, u);
    const pointOk = !group.at || (point !== undefined && rvEq(point, rvFrom(group.at)));
    if (rel === group.rel && pointOk) { ok(all); return; }
    const code = (suffix: string) => `lage.${group.rel}.${suffix}`;
    if (rel === group.rel) {
      // schneidet g, aber im falschen Punkt
      setAll(all, vecError("Deine Gerade schneidet g, aber nicht im verlangten Punkt.", code("anderer-punkt"), { tag: "anderer Schnittpunkt", why: "Der gesuchte Punkt muss auf deiner Geraden liegen: Setze ihn in deine Gleichung ein.", next: "Wähle den verlangten Punkt als Stützpunkt oder rechne für ein s nach, ob er herauskommt." }));
      return;
    }
    const wrong = (message: string, suffix: string, fields: (number | undefined)[] = all, why?: string) => setAll(fields, vecError(message, code(suffix), { tag: `ist ${LAGE_NAME[rel]}`, ...(why ? { why } : {}) }));
    switch (group.rel) {
      case "intersect":
        if (rel === "skew") wrong("Deine Gerade ist windschief zu g – sie schneidet g nicht.", "windschief", all, "Bei einem Schnittpunkt gibt es Zahlen r und s, für die beide Geraden denselben Punkt erreichen, in allen drei Zeilen.");
        else if (rel === "parallel") wrong("Deine Gerade ist parallel zu g (die Richtungsvektoren sind Vielfache) – sie schneidet g nicht.", "parallel");
        else wrong("Deine Gerade ist identisch mit g – gesucht ist eine, die g nur in einem Punkt trifft.", "identisch");
        return;
      case "skew":
        if (rel === "intersect") wrong("Deine Gerade schneidet g – gesucht ist eine windschiefe.", "schneidet", all, "Windschief heißt: nicht parallel und kein gemeinsamer Punkt.");
        else if (rel === "parallel") wrong("Deine Gerade ist parallel zu g – windschiefe Geraden sind nie parallel.", "parallel");
        else wrong("Deine Gerade ist identisch mit g.", "identisch");
        return;
      case "parallel":
        if (rel === "identical") wrong("Deine Gerade ist identisch mit g, nicht nur parallel. Wähle einen Stützpunkt, der nicht auf g liegt.", "identisch", pf);
        else wrong("Die Richtungsvektoren sind nicht kollinear – deine Gerade ist nicht parallel zu g.", rel === "intersect" ? "schneidet" : "windschief", uf, "Parallele Geraden haben Richtungsvektoren, die Vielfache voneinander sind.");
        if (rel === "identical") ok(uf);
        return;
      case "identical":
        if (rel === "parallel") { wrong("Deine Gerade ist parallel zu g, aber nicht identisch: Der Stützpunkt liegt nicht auf g.", "parallel", pf, "Identisch heißt: gleiche Richtung und ein Punkt von h liegt auf g."); ok(uf); }
        else wrong("Die Richtungsvektoren sind nicht kollinear – deine Gerade ist nicht identisch mit g.", rel === "intersect" ? "schneidet" : "windschief", uf);
        return;
    }
  }

  if (group.kind === "lageGE") {
    const all = [...pf, ...uf];
    if (rvIsZero(u)) { setAll(uf, vecError("Der Richtungsvektor darf nicht der Nullvektor sein.", "gerade.nullvektor", { tag: "Nullvektor", why: "Mit dem Nullvektor als Richtung ist h nur ein einziger Punkt, keine Gerade." })); ok(pf); return; }
    const E = "n" in group.E ? { n: rvFrom(group.E.n), d: fromNumber(group.E.d) } : planeFromParam(rvFrom(group.E.p), rvFrom(group.E.u), rvFrom(group.E.w));
    const res = planeLineRelation(E.n, E.d, p, u);
    const actual = res.rel === "intersect" ? (res.orthogonal ? "schneidet-orthogonal" : "schneidet-schief") : res.rel === "parallel" ? "parallel" : "liegt-in";
    const NAME: Record<string, string> = { "schneidet-orthogonal": "schneidet E senkrecht", "schneidet-schief": "schneidet E schräg (nicht senkrecht)", parallel: "ist echt parallel zu E", "liegt-in": "liegt in E" };
    const code = (suffix: string) => `lageGE.${group.rel}.${suffix}`;
    const wanted = group.rel === "intersect" ? res.rel === "intersect" : group.rel === "intersectOrthogonal" ? actual === "schneidet-orthogonal" : group.rel === "intersectSlant" ? actual === "schneidet-schief" : group.rel === "parallel" ? actual === "parallel" : actual === "liegt-in";
    if (wanted) {
      if (group.at && !(res.point && rvEq(res.point, rvFrom(group.at)))) {
        setAll(all, vecError("Deine Gerade durchstößt E, aber nicht im verlangten Punkt.", code("anderer-punkt"), { tag: "anderer Durchstoßpunkt", why: "Der verlangte Punkt muss auf deiner Geraden liegen: Setze ihn in deine Gleichung ein.", next: "Wähle den verlangten Punkt als Stützpunkt oder rechne für ein t nach, ob er herauskommt." }));
        return;
      }
      ok(all);
      return;
    }
    const fail = (message: string, fields: (number | undefined)[], why?: string) => setAll(fields, vecError(message, code(actual), { tag: NAME[actual], ...(why ? { why } : {}) }));
    switch (group.rel) {
      case "parallel":
        if (actual === "liegt-in") { fail("Deine Gerade liegt in E, nicht nur parallel dazu. Wähle einen Stützpunkt, der nicht auf E liegt.", pf); ok(uf); }
        else fail("Der Richtungsvektor ist nicht parallel zu E: Deine Gerade schneidet E.", uf, "Parallel zu E heißt: Der Richtungsvektor steht senkrecht auf dem Normalenvektor (Skalarprodukt 0).");
        return;
      case "inside":
        if (actual === "parallel") { fail("Deine Gerade ist parallel zu E, liegt aber nicht in E: Der Stützpunkt liegt nicht in E.", pf, "In E liegt die Gerade, wenn der Richtungsvektor senkrecht auf n steht und ein Punkt in E liegt."); ok(uf); }
        else fail("Der Richtungsvektor steht nicht senkrecht auf dem Normalenvektor: Deine Gerade schneidet E.", uf);
        return;
      case "intersectOrthogonal":
        fail(actual === "schneidet-schief" ? "Deine Gerade schneidet E, aber nicht senkrecht." : actual === "parallel" ? "Deine Gerade ist parallel zu E, sie schneidet E nicht." : "Deine Gerade liegt in E, sie schneidet E nicht senkrecht.", uf, "Senkrecht zu E heißt: Der Richtungsvektor ist ein Vielfaches des Normalenvektors.");
        return;
      case "intersectSlant":
        fail(actual === "schneidet-orthogonal" ? "Deine Gerade schneidet E senkrecht – gesucht ist eine schräge." : actual === "parallel" ? "Deine Gerade ist parallel zu E, sie schneidet E nicht." : "Deine Gerade liegt in E, sie schneidet E nicht schräg.", uf);
        return;
      case "intersect":
        fail(actual === "parallel" ? "Deine Gerade ist parallel zu E, sie schneidet E nicht." : "Deine Gerade liegt in E – gesucht ist eine, die E in einem Punkt trifft.", uf, "Eine Gerade schneidet E in einem Punkt, wenn der Richtungsvektor nicht senkrecht auf dem Normalenvektor steht.");
        return;
    }
  }

  const supVerdictFor = (onSurface: boolean, kind: "g" | "E") => (onSurface ? ok(pf) : setAll(pf, vecError(`Dieser Stützpunkt liegt nicht auf ${kind === "g" ? "der Geraden" : "der Ebene"}.`, kind === "g" ? "gerade.stuetz" : "ebene.stuetz", { tag: kind === "g" ? "Stützpunkt nicht auf g" : "Stützpunkt nicht auf E", why: `Als Stützvektor dient der Ortsvektor eines Punktes ${kind === "g" ? "der Geraden" : "der Ebene"}.`, next: kind === "g" ? "Setze für t eine Zahl in die gegebene Gleichung ein." : "Setze für r und s Zahlen in die gegebene Gleichung ein." })));

  if (group.kind === "line") {
    const all = [...pf, ...uf];
    const gp = rvFrom(group.of.p), gu = rvFrom(group.of.u);
    const supOk = rvOnLine(p, gp, gu);
    if (rvIsZero(u)) { setAll(uf, vecError("Der Richtungsvektor darf nicht der Nullvektor sein.", "gerade.nullvektor", { tag: "Nullvektor", why: "Mit dem Nullvektor als Richtung ist g nur ein einziger Punkt, keine Gerade." })); supVerdictFor(supOk, "g"); return; }
    const dirOk = rvCollinear(u, gu);
    if (dirOk && supOk) {
      if (group.differ && rvEq(p, gp) && rvEq(u, gu)) { setAll(all, vecError("Das ist die gegebene Gleichung. Gib eine andere an.", "gerade.schon-gegeben", { tag: "schon gegeben" })); return; }
      ok(all);
      return;
    }
    if (!dirOk) setAll(uf, vecError("Dieser Richtungsvektor passt nicht zur Geraden.", "gerade.richtung", { tag: "andere Richtung", why: "Der Richtungsvektor muss ein Vielfaches (≠ 0) des Richtungsvektors der Geraden sein." }));
    else ok(uf);
    supVerdictFor(supOk, "g");
    return;
  }

  // Ebene
  const wf = fieldsOf(group.w);
  const w = readVec(wf);
  if (!w) return;
  const all = [...pf, ...uf, ...wf];
  const rp = rvFrom(group.of.p), ru = rvFrom(group.of.u), rw = rvFrom(group.of.w);
  const supOk = rvOnPlane(p, rp, ru, rw);
  if (rvRank([u, w]) < 2) {
    supVerdictFor(supOk, "E");
    setAll([...uf, ...wf], vecError(rvIsZero(u) || rvIsZero(w) ? "Ein Spannvektor ist der Nullvektor – dann entsteht keine Ebene." : "Die beiden Richtungsvektoren sind parallel – dann entsteht nur eine Gerade.", "ebene.spannvektoren", { tag: "keine zwei Richtungen", why: "Für eine Ebene braucht man zwei Richtungsvektoren, die nicht parallel sind." }));
    return;
  }
  const inPlane = (x: Rat[]) => rvInSpan(x, [ru, rw]);
  const dirOk = inPlane(u) && inPlane(w);
  if (dirOk && supOk) {
    if (group.differ && rvEq(p, rp) && rvEq(u, ru) && rvEq(w, rw)) { setAll(all, vecError("Das ist die gegebene Gleichung. Gib eine andere an.", "ebene.schon-gegeben", { tag: "schon gegeben" })); return; }
    ok(all);
    return;
  }
  if (!dirOk) setAll([...uf, ...wf], vecError("Ein Richtungsvektor liegt nicht in der Ebene (er ist keine Linearkombination der gegebenen).", "ebene.richtung", { tag: "Richtung nicht in E", why: "Beide Richtungsvektoren müssen parallel zur Ebene sein." }));
  else ok([...uf, ...wf]);
  supVerdictFor(supOk, "E");
}


// ---------------------------------------------------------------------------
// Koordinatengleichung ☐x₁ + ☐x₂ + ☐x₃ = ☐ (coordEq): Bedingungen statt fester Lösung, exakt mit Brüchen

function checkCoordEq(
  group: Extract<MathGroup, { kind: "coordEq" }>,
  at: (slot: number | undefined) => number | undefined,
  text: (input: GapInput | undefined) => string,
  inputs: readonly GapInput[],
  verdicts: Verdicts,
) {
  const nf = group.n.map(at), df = at(group.d);
  const read = (index: number | undefined) => (index === undefined || !text(inputs[index]) ? null : parseDecimal(text(inputs[index])));
  const nv = nf.map(read), dv = read(df);
  if (!nv.every((x): x is Rat => x !== null) || dv === null) return;
  const n = nv as Rat[], d = dv;
  const all = [...nf, df];
  const setAll = (fields: (number | undefined)[], verdict: GapVerdict) => { for (const index of fields) if (index !== undefined) verdicts[index] = verdict; };
  const ok = (fields: (number | undefined)[]) => setAll(fields, { status: "ok" });
  const name = group.name ?? "dieser Ebene";
  /** Fehler auf den Koeffizienten (dann ist d ok) bzw. auf d (dann sind die Koeffizienten ok) bzw. auf allen vier Feldern */
  const onN = (message: string, code: string, extra: Partial<MistakeDetail> = {}) => { setAll(nf, vecError(message, code, extra)); ok([df]); };
  const onD = (message: string, code: string, extra: Partial<MistakeDetail> = {}) => { setAll([df], vecError(message, code, extra)); ok(nf); };
  const onAll = (message: string, code: string, extra: Partial<MistakeDetail> = {}) => setAll(all, vecError(message, code, extra));

  if (rvIsZero(n)) { onN("Alle drei Koeffizienten sind 0 – das ist keine Ebene.", "ebene.nullvektor", { tag: "keine Ebene", why: "Vor x₁, x₂ und x₃ muss mindestens eine Zahl stehen, die nicht 0 ist (sie ist der Normalenvektor)." }); return; }

  const rules = Array.isArray(group.rule) ? group.rule : [group.rule];
  for (const rule of rules) {
    switch (rule.is) {
      case "sameAs": {
        const gn = rvFrom(rule.n), gd = fromNumber(rule.d);
        if (!rvCollinear(n, gn)) { onN(`Der Normalenvektor passt nicht zu ${name}.`, "ebene.normale-falsch", { tag: "Normalenvektor falsch", why: "Die Koeffizienten vor x₁, x₂, x₃ sind der Normalenvektor der Ebene – bis auf einen Faktor müssen sie zu ihm passen." }); return; }
        const r = rvFactor(n, gn)!;
        if (!ratEq(d, ratMul(r, gd))) {
          if (ratEq(d, gd) && !ratEq(r, rat(1n))) onD("Du hast die Koeffizienten verändert, aber d nicht mit.", "ebene.d-nicht-mitgeaendert", { tag: "d nicht mitgeändert", why: "Wird die Gleichung mit einer Zahl multipliziert, muss die rechte Seite mit derselben Zahl multipliziert werden.", next: "Multipliziere d mit demselben Faktor wie die Koeffizienten." });
          else if (!ratZero(gd) && ratEq(d, ratMul(ratMul(r, gd), rat(-1n)))) onD("Das Vorzeichen von d passt nicht.", "ebene.d-vorzeichen", { tag: "Vorzeichen von d", next: "Setze einen Punkt der Ebene in deine linke Seite ein und vergleiche mit d." });
          else onD(`Die Ebene hat den richtigen Normalenvektor, liegt aber parallel verschoben.`, "ebene.parallel-verschieden", { tag: "parallel verschoben", why: "Setze einen Punkt der Ebene in deine Gleichung ein: Die linke Seite muss d ergeben.", next: "Berechne d aus einem Punkt der Ebene." });
          return;
        }
        if (rule.differ && rvEq(n, gn) && ratEq(d, gd)) { onAll("Das ist die gegebene Gleichung. Gib eine andere an.", "ebene.schon-gegeben", { tag: "schon gegeben" }); return; }
        break;
      }
      case "contains": {
        const P = rvFrom(rule.point), lhs = rvDot(n, P);
        if (!ratEq(lhs, d)) { onD(`Der Punkt liegt nicht auf deiner Ebene: Für ihn ergibt die linke Seite ${fmtNum(toNumber(lhs))}, rechts steht ${fmtNum(toNumber(d))}.`, "ebene.punkt-nicht-enthalten", { tag: "Punkt nicht enthalten", why: "Setze die Koordinaten des Punktes in die linke Seite ein: Das Ergebnis muss die rechte Seite sein." }); return; }
        break;
      }
      case "containsLine": {
        const p = rvFrom(rule.p), u = rvFrom(rule.u), nu = rvDot(n, u);
        if (!ratZero(nu)) { onN(`Der Normalenvektor steht nicht senkrecht auf dem Richtungsvektor der Geraden (Skalarprodukt ${fmtNum(toNumber(nu))}).`, "ebene.richtung-nicht-orthogonal", { tag: "Richtung nicht in E", why: "Liegt eine Gerade in der Ebene, so ist ihr Richtungsvektor senkrecht zum Normalenvektor: n · u = 0." }); return; }
        if (!ratEq(rvDot(n, p), d)) { onD("Der Stützpunkt der Geraden erfüllt die Gleichung nicht.", "ebene.gerade-nicht-enthalten", { tag: "Gerade nicht enthalten", why: "Die Gerade liegt parallel verschoben neben der Ebene. Setze ihren Stützpunkt in die linke Seite ein." }); return; }
        if (rule.differ && ratEqProportional(rvFrom(rule.differ.n), fromNumber(rule.differ.d), n, d)) { onAll("Das ist dieselbe Ebene wie die gegebene – dann ist g nicht ihre Schnittgerade.", "ebene.schon-gegeben-ebene", { tag: "dieselbe Ebene", why: "Gesucht ist eine zweite, andere Ebene durch g." }); return; }
        break;
      }
      case "parallelTo": {
        const gn = rvFrom(rule.n);
        if (!rvCollinear(n, gn)) { onN("Die Ebene ist nicht parallel: Der Normalenvektor ist kein Vielfaches des gegebenen.", "ebene.nicht-parallel", { tag: "nicht parallel", why: "Parallele Ebenen haben Normalenvektoren, die Vielfache voneinander sind." }); return; }
        if ((rule.notSame ?? rule.d !== undefined) && rule.d !== undefined && ratEqProportional(gn, fromNumber(rule.d), n, d)) { onD("Das ist dieselbe Ebene, nicht nur eine parallele.", "ebene.identisch-statt-parallel", { tag: "identisch statt parallel", why: "Eine parallele Ebene hat dieselbe Richtung, aber eine andere rechte Seite d." }); return; }
        break;
      }
      case "orthogonalTo": {
        const gn = rvFrom(rule.n), dp = rvDot(n, gn);
        if (!ratZero(dp)) {
          if (rvCollinear(n, gn)) onN("Die Ebene ist parallel zur gegebenen, nicht senkrecht dazu.", "ebene.parallel-statt-orthogonal", { tag: "parallel statt senkrecht", why: "Senkrechte Ebenen haben Normalenvektoren mit Skalarprodukt 0." });
          else onN(`Die Ebenen stehen nicht senkrecht aufeinander: Das Skalarprodukt der Normalenvektoren ist ${fmtNum(toNumber(dp))}.`, "ebene.nicht-orthogonal", { tag: "Skalarprodukt ≠ 0", why: "Zwei Ebenen stehen senkrecht aufeinander, wenn das Skalarprodukt ihrer Normalenvektoren 0 ist." });
          return;
        }
        break;
      }
      case "normalCollinear": {
        if (!rvCollinear(n, rvFrom(rule.to))) { onN("Der Normalenvektor ist nicht parallel zur Richtung der Geraden.", "ebene.normale-nicht-parallel-zur-geraden", { tag: "Normale passt nicht", why: "Steht die Ebene senkrecht auf der Geraden, so ist deren Richtungsvektor ein Normalenvektor der Ebene." }); return; }
        break;
      }
      case "parallelToLine": {
        const dp = rvDot(n, rvFrom(rule.u));
        if (!ratZero(dp)) { onN(`Die Ebene ist nicht parallel zur Geraden: n · u ergibt ${fmtNum(toNumber(dp))}, nicht 0.`, "ebene.nicht-parallel-zur-geraden", { tag: "n · u ≠ 0", why: "Eine Gerade ist parallel zur Ebene, wenn ihr Richtungsvektor senkrecht auf dem Normalenvektor steht." }); return; }
        break;
      }
    }
  }
  ok(all);
}
