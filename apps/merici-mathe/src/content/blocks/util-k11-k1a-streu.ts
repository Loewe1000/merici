// Klasse 11 · 1.3 Streumaße: Abweichungen, Varianz, Standardabweichung, Vergleichen, Datenänderung, 68-%-Regel, Beurteilen.
// Varianz und Standardabweichung sind die empirischen Kennwerte (Division durch n).
import type { BlockDef, Content, Inline, MathContent, Rng } from "../types";
import { sortContent } from "./util-k1a";
import {
  DATA, DEC, FREQ, G, P, S, W, block, clean, decimalsAtMost, allDevs, devs, devsPick, f1, fixedOne, fmt, isSquare, lst, mean, pick, pickOne, randInt, retry, sample, shuffle, sorted, spanOf, sqSum, sum, tbl,
  type DataCtx, type Draft, type FreqCtx, type Opt,
} from "./util-k11-k1a";

const T = (x: number) => fmt(x);
const DC = DATA.filter((c) => !c.big && !c.neg && c.key !== "handy");
/** „−2 + 2 − 4 + 4“ */
const signedSum = (d: readonly number[]) => d.map((x, i) => (i === 0 ? T(x) : x < 0 ? `− ${T(-x)}` : `+ ${T(x)}`)).join(" ");
const tab = (heads: string[], rows: Inline[][][]): Content => tbl(heads.map((h) => [h]), rows);
const plus = (v: readonly number[]) => v.map(T).join(" + ");
const sq2 = (d: readonly number[]) => sum(d.map((x) => x * x));

/** Standardabweichung als √(Varianz) in einer Formel: ein Feld vor der Wurzel (leer = 1), eines darin, gemeinsam nach dem Wert geprüft */
function sRoot(variance: number): MathContent {
  return {
    t: "math", tex: "s = \\slot{0}\\sqrt{\\slot{1}}",
    slots: [{ gap: "number", answer: 1 }, { gap: "number", answer: variance }],
    groups: [{ kind: "root", coef: 0, rad: 1, value: [1, variance], simplify: false }],
  };
}

interface Series { m: number; d: number[]; vals: number[] }
function series(rng: Rng, ctx: DataCtx, n: number, maxDev: number, ok: (d: number[]) => boolean = () => true, strict = false): Series {
  const d = strict ? devsPick(rng, n, maxDev, ok) : devs(rng, n, maxDev, ok);
  const m = randInt(rng, ctx.lo + maxDev, ctx.hi - maxDev);
  return { m, d, vals: d.map((x) => m + x) };
}
const varOk = (n: number) => (d: number[]) => decimalsAtMost(sq2(d) / n, 2) && (n !== 6 || sq2(d) % 6 === 0);
const listP = (rng: Rng, ctx: DataCtx, vals: number[]) => P(`${pick(rng, ctx.intros)(vals.length)} `, { bold: lst(vals) });

// ===========================================================================
// streu-abweichungen
// ===========================================================================

const abweichungen = block("streu-abweichungen", (level, rng) => {
  if (level === 1) {
    const ctx = pick(rng, DC);
    const { m, d, vals } = series(rng, ctx, 4, 5);
    const intro = [listP(rng, ctx, vals), P(`Der Mittelwert ist x̄ = ${T(m)}.`)];
    const rows: Inline[][][] = vals.map((v, i) => [[T(v)], [G(d[i], { signed: true, wrong: d[i] !== 0 ? [{ v: -d[i], msg: "Die Abweichung ist xᵢ − x̄, nicht x̄ − xᵢ.", why: "Liegt ein Wert über dem Mittel, ist die Abweichung positiv.", tag: "Vorzeichen", rule: "Abweichung = Wert − Mittelwert", short: "Rechne Wert minus Mittelwert." }] : [] })]]);
    const s1 = S("Berechne die Abweichungen xᵢ − x̄.", [...intro, tab(["Wert xᵢ", "Abweichung xᵢ − x̄"], rows)], `Der Mittelwert ist ${T(m)}. Liegt ${T(vals[0])} darüber oder darunter?`, vals.map((v, i) => `${T(v)} − ${T(m)} = ${T(d[i])}`).join("; "),
      [W("Abweichung", "Ziehe von jedem Wert den Mittelwert ab.", `${T(vals[0])} − ${T(m)} = ${T(d[0])}`), W("Vorzeichen", "Werte über dem Mittel haben eine positive, Werte darunter eine negative Abweichung.")]);
    const s2 = { ...S("Addiere alle Abweichungen.", [tab(["Wert xᵢ", "Abweichung xᵢ − x̄"], vals.map((v, i) => [[T(v)], [T(d[i])]])), P("Summe der Abweichungen = ", G(0, { wrong: [{ v: sum(d.map(Math.abs)), msg: "Die negativen Abweichungen zählen negativ.", why: "Positive und negative Abweichungen gleichen sich aus.", tag: "Beträge addiert" }] }))],
      `Addiere die Abweichungen mit Vorzeichen, zum Beispiel ${T(d[0])} und ${T(d[1])}. Was ergibt die Summe?`, `${signedSum(d)} = 0`,
      [W("Addieren", "Addiere die Abweichungen mit ihren Vorzeichen.", signedSum(d) + " = 0"), W("Merke", "Die Summe der Abweichungen vom Mittelwert ist immer 0.")]),
      hintRetry: `Rechne zuerst ${T(d[0])} + ${T(d[1])} = ${T(clean(d[0] + d[1]))}. Danach kommen die übrigen Abweichungen dazu.` };
    return { context: `abw1-${ctx.key}`, steps: [s1, s2] };
  }
  if (level === 2) {
    const ctx = pick(rng, DC);
    const { m, d, vals } = series(rng, ctx, 6, 4);
    const intro = [listP(rng, ctx, vals), P(`Der Mittelwert ist x̄ = ${T(m)}.`)];
    const q = d.map((x) => x * x);
    const rows1: Inline[][][] = vals.map((v, i) => [[T(v)], [G(d[i], { signed: true, wrong: d[i] !== 0 ? [{ v: -d[i], msg: "Die Abweichung ist xᵢ − x̄, nicht x̄ − xᵢ.", why: "Liegt ein Wert über dem Mittel, ist die Abweichung positiv.", tag: "Vorzeichen", rule: "Abweichung = Wert − Mittelwert" }] : [] })]]);
    const s1 = S("Berechne die Abweichungen xᵢ − x̄.", [...intro, tab(["Wert xᵢ", "xᵢ − x̄"], rows1)], `Der Mittelwert ist ${T(m)}. Liegt ${T(vals[0])} darüber oder darunter?`, vals.map((v, i) => `${T(v)} − ${T(m)} = ${T(d[i])}`).join("; "),
      [W("Abweichungen", "Ziehe von jedem Wert den Mittelwert ab.", `${T(vals[0])} − ${T(m)} = ${T(d[0])}`), W("Kontrolle", "Alle Abweichungen zusammen ergeben 0.")]);
    const rows2: Inline[][][] = vals.map((v, i) => [[T(v)], [T(d[i])], [G(q[i], { signed: true, wrong: [
      { v: Math.abs(d[i]), msg: "Hier wurde noch nicht quadriert.", why: "Quadrieren heißt: die Abweichung mit sich selbst multiplizieren.", tag: "Quadrat vergessen", rule: "(xᵢ − x̄)² = (xᵢ − x̄) · (xᵢ − x̄)" },
      { v: 2 * Math.abs(d[i]), msg: "Quadrieren heißt nicht verdoppeln.", why: "Die Abweichung wird mit sich selbst multipliziert, nicht mit 2.", tag: "verdoppelt" },
      { v: -q[i], msg: "Ein Quadrat ist nie negativ.", why: "Minus mal Minus ergibt Plus.", tag: "negatives Quadrat" },
    ] })]]);
    const s2 = S("Berechne die Quadrate (xᵢ − x̄)².", [P(`x̄ = ${T(m)}`), tab(["Wert xᵢ", "xᵢ − x̄", "(xᵢ − x̄)²"], rows2)], `Nimm eine Abweichung aus der Tabelle, etwa ${T(d[0])}. Was ergibt sie mit sich selbst multipliziert?`, d.map((x, i) => `(${T(x)})² = ${T(q[i])}`).join("; "),
      [W("Quadrieren", "Multipliziere jede Abweichung mit sich selbst.", `(${T(d[0])})² = ${T(q[0])}`), W("Vorzeichen", "Alle Quadrate sind positiv oder 0.")]);
    const s3 = { ...S("Addiere die Quadrate.", [tab(["Wert xᵢ", "xᵢ − x̄", "(xᵢ − x̄)²"], vals.map((v, i) => [[T(v)], [T(d[i])], [T(q[i])]])), P("Summe der Quadrate = ", G(sum(q), { wrong: [{ v: 0, msg: "Die Summe der Abweichungen ist 0 – hier sind aber die Quadrate gemeint.", why: "Erst quadrieren, dann addieren.", tag: "Abweichungen addiert" }] }))],
      `Addiere die Quadrate der dritten Spalte, zum Beispiel ${T(q[0])} und ${T(q[1])}.`, `${plus(q)} = ${T(sum(q))}`, [W("Addieren", "Addiere alle Quadrate.", `${plus(q)} = ${T(sum(q))}`), W("Bedeutung", "Diese Summe geht später in die Varianz ein.")]),
      hintRetry: `Addiere zuerst ${T(q[0])} + ${T(q[1])} = ${T(q[0] + q[1])}. Danach kommen die übrigen Quadrate dazu.` };
    return { context: `abw2-${ctx.key}`, steps: [s1, s2, s3] };
  }
  // Stufe 3: Dezimalwerte, eine Abweichung fehlt
  const ctx = pick(rng, DC.filter((c) => ["punkte", "schulweg", "warte", "schraube", "puls"].includes(c.key)));
  const n = pick(rng, [5, 6]);
  const dh = devs(rng, n, 5, (x) => x.some((v) => v % 2 !== 0) && x.filter((v) => v === 0).length <= 1);
  const d = dh.map((x) => x / 2);
  const m = randInt(rng, ctx.lo + 4, ctx.hi - 4) + 0.5;
  const vals = d.map((x) => clean(m + x));
  const r = retry(() => { const i = randInt(rng, 0, n - 1); return d[i] !== 0 ? i : null; });
  const others = d.filter((_, i) => i !== r);
  const head = ["Wert xᵢ", "Abweichung xᵢ − x̄"];
  const intro = [P(`${pick(rng, ctx.intros)(n)} Mittelwert x̄ = ${T(m)}. In der Tabelle fehlt eine Zeile.`)];
  const rows1: Inline[][][] = vals.map((v, i) => (i === r ? [["?"], [G(d[r], { signed: true, decimal: true, wrong: [{ v: sum(others), msg: "Hier stimmt das Vorzeichen nicht.", why: "Alle Abweichungen zusammen ergeben 0: Die fehlende gleicht die übrigen aus.", tag: "Vorzeichen", rule: "Summe der Abweichungen = 0" }, { v: clean(m - 0), msg: "Das ist der Mittelwert.", why: "Gesucht ist die fehlende Abweichung.", tag: "Mittelwert" }] })]] : [[T(v)], [T(d[i])]]));
  const s1 = S("Ergänze die fehlende Abweichung.", [...intro, tab(head, rows1)], `Addiere die Abweichungen der anderen Zeilen, etwa ${T(others[0])}. Was muss die Summe aller Abweichungen ergeben?`, `${T(d[r])} = 0 − (${signedSum(others)})`,
    [W("Summe 0", "Die Abweichungen vom Mittelwert ergeben zusammen 0."), W("Fehlende Abweichung", "Sie gleicht die übrigen aus.", `Summe der anderen: ${T(sum(others))}`, `fehlt: ${T(d[r])}`)]);
  const rows2: Inline[][][] = vals.map((v, i) => (i === r ? [[G(vals[r], { decimal: true, wrong: [{ v: d[r], msg: "Das ist die Abweichung, nicht der Wert.", why: "Der Wert ergibt sich aus Mittelwert plus Abweichung.", tag: "Abweichung statt Wert" }, { v: clean(m - d[r]), msg: "Hier wurde die Abweichung abgezogen statt addiert.", why: "Abweichung = Wert − Mittelwert, also Wert = Mittelwert + Abweichung.", tag: "falsche Richtung" }] })], [T(d[r])]] : [[T(v)], [T(d[i])]]));
  const s2 = { ...S("Wie groß ist der fehlende Wert?", [...intro, tab(head, rows2)], `Der Mittelwert ist ${T(m)}. Liegt der gesuchte Wert über oder unter dem Mittelwert, wenn die Abweichung ${T(d[r])} beträgt?`, `${T(m)} + (${T(d[r])}) = ${T(vals[r])}`,
    [W("Umstellen", "Wert = Mittelwert + Abweichung.", `${T(m)} ${d[r] < 0 ? "−" : "+"} ${T(Math.abs(d[r]))} = ${T(vals[r])}`), W("Kontrolle", "Die Abweichung " + T(d[r]) + " stimmt zu " + T(vals[r]) + " − " + T(m) + ".")]),
    hintRetry: `Der gesuchte Wert liegt ${d[r] < 0 ? "unter" : "über"} dem Mittelwert ${T(m)}, weil die Abweichung ${d[r] < 0 ? "negativ" : "positiv"} ist.` };
  return { context: `abw3-${ctx.key}`, steps: [s1, s2] };
});

// ===========================================================================
// streu-varianz-urliste
// ===========================================================================

const varianzUrliste = block("streu-varianz-urliste", (level, rng) => {
  if (level === 3) {
    const n = pick(rng, [6, 8]);
    const ctx = pick(rng, DEC);
    const dt = devs(rng, n, 7, (x) => sq2(x) % n === 0 && !decimalsAtMost(Math.sqrt(sq2(x) / n / 100), 2) && sq2(x) / n >= 4);
    const mt = randInt(rng, ctx.lo + 7, ctx.hi - 7);
    const vals = dt.map((x) => clean((mt + x) / 10));
    const m = clean(mt / 10), v = clean(sq2(dt) / n / 100), s = Math.sqrt(v);
    const s1 = { ...S("Berechne den Mittelwert.", [P(`${pick(rng, ctx.intros)(n)} `, { bold: lst(vals, true) }), P("x̄ = ", G(m, { unit: ctx.unit, decimal: true, wrong: [{ v: clean(sum(vals) / (n - 1)), msg: "Es wird durch n geteilt.", why: "n ist die Anzahl aller Werte.", tag: "falscher Nenner" }, { v: clean(sum(vals)), msg: "Die Summe ist noch nicht durch n geteilt.", why: "Mittelwert = Summe : n.", tag: "nicht geteilt" }] }))],
      `Beginne mit ${T(vals[0])}: Was ergibt die Summe aller Werte, und durch welche Zahl teilst du?`, `x̄ = ${f1(clean(sum(vals)))} : ${n} = ${f1(m)}`, [W("Summe", "Addiere alle Werte.", `${vals.map(f1).join(" + ")} = ${f1(clean(sum(vals)))}`), W("Mittelwert", `Teile durch n = ${n}.`, `x̄ = ${T(m)}`)]),
      hintRetry: `Addiere zuerst ${f1(vals[0])} + ${f1(vals[1])} = ${f1(clean(vals[0] + vals[1]))}. Danach kommen die übrigen Werte dazu.` };
    const s2 = { ...S("Berechne die Varianz.", [P(`${pick(rng, ctx.intros)(n)} `, { bold: lst(vals, true) }), P(`x̄ = ${f1(m)} ${ctx.unit}`), P("Varianz = ", G(v, { decimal: true, wrong: [
      { v: clean(sq2(dt) / (n - 1) / 100), msg: "Hier wurde durch n − 1 geteilt.", why: "In diesem Kapitel wird durch n geteilt.", tag: "n − 1", rule: "Varianz = Summe der Abweichungsquadrate : n", short: "Teile durch n." },
      { v: clean(sq2(dt) / 100), msg: "Die Summe der Quadrate muss noch durch n geteilt werden.", why: "Varianz = Summe der Abweichungsquadrate : n.", tag: "nicht geteilt" },
    ] }))],
      `Der Mittelwert ist ${T(m)}. Wie weit liegt ${T(vals[0])} entfernt, und was machst du mit dieser Abweichung?`, `Varianz = ${T(clean(sq2(dt) / 100))} : ${n} = ${T(v)}`,
      [W("Abweichungen", "Bilde xᵢ − x̄ für jeden Wert.", vals.map((x) => f1(clean(x - m))).join("; ")), W("Quadrate addieren", "Quadriere und addiere.", `Summe = ${T(clean(sq2(dt) / 100))}`), W("Durch n teilen", `Varianz = ${T(clean(sq2(dt) / 100))} : ${n} = ${T(v)}`)]),
      hintRetry: `Beginne mit ${T(vals[0])}: Ziehe ${T(m)} ab und multipliziere das Ergebnis mit sich selbst.` };
    const s3 = S("Berechne die Standardabweichung.", [P(`Varianz = ${T(v)}`), P("s = ", G(s, { round: 2, decimal: true, wrong: [{ v: v, msg: "Das ist die Varianz. Die Wurzel fehlt noch.", why: "Die Standardabweichung ist die Wurzel der Varianz.", tag: "Wurzel vergessen", rule: "$s=\\sqrt{\\text{Varianz}}$" }] }))],
      `Die Varianz ist ${T(v)}. Welche Rechnung macht daraus s?`, `s = √${T(v)} ≈ ${T(clean(Math.round(Number((s * 100).toPrecision(12))) / 100))}`, [W("Wurzel", "Die Standardabweichung ist die Wurzel der Varianz.", `s = √${T(v)}`), W("Runden", "Runde auf Hundertstel.", `s ≈ ${T(clean(Math.round(Number((s * 100).toPrecision(12))) / 100))}`)]);
    return { context: `varianz3-${ctx.key}`, steps: [s1, s2, s3] };
  }
  const ctx = pick(rng, DC);
  const n = level === 1 ? pick(rng, [4, 5, 6]) : pick(rng, [5, 6]);
  const wantSq = rng() < 0.6;
  const { m, d, vals } = series(rng, ctx, n, level === 1 ? 4 : 5, level === 1 ? varOk(n) : (x) => sq2(x) % n === 0 && isSquare(sq2(x) / n) === wantSq && sq2(x) / n > 0, level !== 1);
  const q = d.map((x) => x * x), tot = sum(q), v = clean(tot / n);
  const s1 = { ...S("Berechne den Mittelwert.", [listP(rng, ctx, vals), P("x̄ = ", G(m, { unit: ctx.unit, wrong: [{ v: sum(vals), msg: "Die Summe ist noch nicht durch n geteilt.", why: "Mittelwert = Summe : n.", tag: "nicht geteilt" }, { v: clean(sum(vals) / (n - 1)), msg: "Es wird durch n geteilt.", why: "n ist die Anzahl aller Werte.", tag: "falscher Nenner" }] }))],
    `Beginne mit ${T(vals[0])}: Was ergibt die Summe aller Werte?`, `x̄ = ${T(sum(vals))} : ${n} = ${T(m)}`, [W("Summe", "Addiere alle Werte.", `${plus(vals)} = ${T(sum(vals))}`), W("Mittelwert", `Teile durch n = ${n}.`, `x̄ = ${T(m)}`)]),
    hintRetry: `Addiere zuerst ${T(vals[0])} + ${T(vals[1])} = ${T(clean(vals[0] + vals[1]))}. Danach kommen die übrigen Werte dazu.` };
  const rows: Inline[][][] = vals.map((x, i) => [[T(x)], [G(q[i], { wrong: d[i] !== 0 ? [
    { v: Math.abs(d[i]), msg: "Hier wurde noch nicht quadriert.", why: "Quadrieren heißt: die Abweichung mit sich selbst multiplizieren.", tag: "Quadrat vergessen", rule: "(xᵢ − x̄)² = (xᵢ − x̄) · (xᵢ − x̄)" },
    { v: -q[i], msg: "Ein Quadrat ist nie negativ.", why: "Minus mal Minus ergibt Plus.", tag: "negatives Quadrat" },
  ] : [] })]]);
  const s2 = { ...S("Berechne die Abweichungsquadrate (xᵢ − x̄)².", [P(`x̄ = ${T(m)}`), tab(["Wert xᵢ", "(xᵢ − x̄)²"], rows)], `Der Mittelwert ist ${T(m)}. Wie weit liegt ${T(vals[0])} davon entfernt?`, vals.map((x, i) => `(${T(x)} − ${T(m)})² = ${T(q[i])}`).join("; "),
    [W("Abweichung", "Ziehe den Mittelwert ab.", `${T(vals[0])} − ${T(m)} = ${T(d[0])}`), W("Quadrat", "Quadriere die Abweichung.", `(${T(d[0])})² = ${T(q[0])}`)]),
    hintRetry: `Beginne mit ${T(vals[0])}: Ziehe ${T(m)} ab und multipliziere das Ergebnis mit sich selbst.` };
  const done: Inline[][][] = vals.map((x, i) => [[T(x)], [T(q[i])]]);
  let s3;
  if (level === 1) {
    s3 = { ...S("Addiere die Abweichungsquadrate.", [tab(["Wert xᵢ", "(xᵢ − x̄)²"], done), P("Summe = ", G(tot, { wrong: [{ v: 0, msg: "Hier sind die Quadrate gemeint, nicht die Abweichungen.", why: "Die Abweichungen ergeben 0, ihre Quadrate nicht.", tag: "Abweichungen addiert" }] }))],
      `Addiere die Quadrate der zweiten Spalte, etwa ${T(q[0])} und ${T(q[1])}.`, `${plus(q)} = ${T(tot)}`, [W("Addieren", "Addiere alle Abweichungsquadrate.", `${plus(q)} = ${T(tot)}`), W("Bedeutung", "Diese Summe geht gleich in die Varianz ein.")]),
      hintRetry: `Addiere zuerst ${T(q[0])} + ${T(q[1])} = ${T(q[0] + q[1])}. Danach kommen die übrigen Quadrate dazu.` };
  } else {
    s3 = { ...S("Berechne die Varianz.", [tab(["Wert xᵢ", "(xᵢ − x̄)²"], done), P("Summe der Quadrate = ", G(tot), "   Varianz = ", G(v, { wrong: [
      { v: clean(tot / (n - 1)), msg: "Hier wurde durch n − 1 geteilt.", why: "In diesem Kapitel wird durch n geteilt.", tag: "n − 1", rule: "Varianz = Summe der Abweichungsquadrate : n" },
      { v: tot, msg: "Die Summe der Quadrate muss noch durch n geteilt werden.", why: "Varianz = Summe der Abweichungsquadrate : n.", tag: "nicht geteilt" },
    ] }))], `Durch wie viele Werte teilst du die Summe der Quadrate? Die letzte Zeile trägt ${T(q[q.length - 1])} bei.`, `Varianz = ${T(tot)} : ${n} = ${T(v)}`,
      [W("Summe", "Addiere die Abweichungsquadrate.", `${plus(q)} = ${T(tot)}`), W("Durch n teilen", `Die Varianz ist der Mittelwert der Quadrate: ${T(tot)} : ${n}.`, `Varianz = ${T(v)}`)]),
      hintRetry: `Addiere zuerst ${T(q[0])} + ${T(q[1])} = ${T(q[0] + q[1])}. Danach teilst du die Summe durch ${n}.` };
  }
  if (level === 1) {
    const s4 = S("Berechne die Varianz.", [P(`Summe der Abweichungsquadrate = ${T(tot)}, n = ${n}`), P("Varianz = ", G(v, { wrong: [
      { v: clean(tot / (n - 1)), msg: "Hier wurde durch n − 1 geteilt.", why: "In diesem Kapitel wird durch n geteilt.", tag: "n − 1", rule: "Varianz = Summe der Abweichungsquadrate : n", short: "Teile durch n." },
      { v: tot, msg: "Die Summe muss noch durch n geteilt werden.", why: "Varianz = Summe der Abweichungsquadrate : n.", tag: "nicht geteilt" },
    ] }))], `Die Summe der Quadrate ist ${T(tot)}. Durch welche Zahl teilst du sie bei ${n} Werten?`, `Varianz = ${T(tot)} : ${n} = ${T(v)}`, [W("Formel", "Varianz = Summe der Abweichungsquadrate : n.", `${T(tot)} : ${n}`), W("Ergebnis", `Varianz = ${T(v)}`)]);
    return { context: `varianz1-${ctx.key}`, steps: [s1, s2, s3, s4] };
  }
  const s4 = S("Berechne die Standardabweichung.", [P(`Varianz = ${T(v)}`), sRoot(v)], `Die Varianz ist ${T(v)}. Welche Rechnung führt zu s?`, `s = √${T(v)}${isSquare(v) ? ` = ${T(Math.sqrt(v))}` : ""}`,
    [W("Wurzel", "Die Standardabweichung ist die Wurzel der Varianz.", `s = √${T(v)}`), W("Vereinfachen", isSquare(v) ? `Die Varianz ist eine Quadratzahl: s = ${T(Math.sqrt(v))}.` : "Die Wurzel darf stehen bleiben.")]);
  const s5 = S("Zwei Reihen haben dieselbe Spannweite. Welche Aussage ist sicher?", [pickOne(rng, "Die Varianz kann verschieden sein: In die Varianz gehen alle Werte ein.", [
    { text: "Die Varianzen sind gleich.", msg: "Gleiche Spannweite heißt nicht gleiche Streuung.", why: "Die Spannweite nutzt nur den größten und den kleinsten Wert.", tag: "Spannweite = Varianz" },
    { text: "Die Mittelwerte sind gleich.", msg: "Über die Lage sagt die Spannweite nichts.", why: "Die Spannweite beschreibt nur den Abstand der beiden Extremwerte.", tag: "Lage" },
    { text: "Keine Aussage ist möglich.", msg: "Eine sichere Aussage gibt es.", why: "Die Varianz kann bei gleicher Spannweite verschieden sein – das ist sicher.", tag: "zu vorsichtig" },
  ], 4)], `Die Spannweite kennt nur zwei Werte, die Varianz alle. Was folgt daraus bei gleicher Spannweite?`, "Die Varianz berücksichtigt alle Werte und kann deshalb bei gleicher Spannweite verschieden groß sein.",
    [W("Spannweite", "Nur größter minus kleinster Wert."), W("Varianz", "Alle Abweichungen vom Mittelwert zählen mit.")]);
  return { context: `varianz2-${ctx.key}`, steps: [s1, s2, s3, s4, s5] };
});

// ===========================================================================
// streu-varianz-tabelle
// ===========================================================================

function quick(rng: Rng, n: number, w: readonly number[]): number[] {
  const tot = sum(w);
  const c = w.map((x) => Math.max(1, Math.round(((n * x) / tot) * (0.5 + rng()))));
  let diff = n - sum(c), guard = 0;
  while (diff !== 0 && guard++ < 200) {
    const i = randInt(rng, 0, c.length - 1);
    if (diff > 0) { c[i]++; diff--; } else if (c[i] > 1) { c[i]--; diff++; }
  }
  return c;
}

function win(f: FreqCtx, k: number, rng: Rng): { xs: number[]; w: number[] } {
  const total = f.values!.length;
  const start = k >= total ? 0 : randInt(rng, 0, total - k);
  return { xs: f.values!.slice(start, start + k), w: f.weights.slice(start, start + k) };
}

const NUM = FREQ.filter((f) => f.values && f.values.length >= 5);

/** Neue Datenreihe wählen, wenn eine Auswahl (Kontext, Fenster, n) keine passende Häufigkeitsverteilung hat */
function freqSet(rng: Rng, n: number, k: number, minVar: number, varOkay: (sq: number, n: number) => boolean, hideVar = true) {
  for (let attempt = 0; ; attempt++) {
    try { return freqSetOnce(rng, n, k, minVar, varOkay, hideVar); } catch (error) { if (attempt >= 20) throw error; }
  }
}

function freqSetOnce(rng: Rng, n: number, k: number, minVar: number, varOkay: (sq: number, n: number) => boolean, hideVar = true) {
  const f = pick(rng, k === 6 ? NUM.filter((x) => x.values!.length === 6) : NUM);
  const { xs, w: w0 } = win(f, k, rng);
  const r = retry(() => {
    const c = quick(rng, n, k === 6 ? w0.map((x) => x * (0.6 + 0.8 * rng())) : w0);
    if (sum(c) !== n || Math.max(...c) > n * 0.55) return null;
    if ((f.key === "buecher6" || f.key === "sporttage") && (c[4] > 0.15 * n || c[5] > 0.1 * n)) return null;
    if (k === 6) { const top = c.indexOf(Math.max(...c)); for (let i = 1; i <= top; i++) if (c[i] < c[i - 1]) return null; for (let i = top + 1; i < c.length; i++) if (c[i] > c[i - 1]) return null; }
    const sx = sum(xs.map((x, i) => x * c[i]));
    if (sx % n !== 0) return null;
    const m = sx / n;
    const sq = sum(xs.map((x, i) => c[i] * (x - m) ** 2));
    if (hideVar && xs.includes(clean(sq / n))) return null;
    return varOkay(sq, n) && sq / n >= minVar ? { c, m, sq } : null;
  }, 400000);
  return { f, xs, ...r };
}

const varianzTabelle = block("streu-varianz-tabelle", (level, rng) => {
  const n = level === 1 ? pick(rng, [10, 20, 40]) : level === 2 ? pick(rng, [20, 25, 50]) : pick(rng, [20, 25, 40, 50]);
  const k = level === 1 ? 4 : level === 2 ? 5 : 6;
  const { f, xs, c, m, sq } = freqSet(rng, n, k, level === 1 ? 0.7 : level === 2 ? 1.2 : 1.5, level === 3 ? (s, nn) => s % nn === 0 : (s, nn) => decimalsAtMost(s / nn, 2), level !== 3);
  const d = xs.map((x) => x - m), q = d.map((x) => x * x), w = q.map((x, i) => x * c[i]);
  const v = clean(sq / n);
  const varWrong = [
    { v: clean(sq / (n - 1)), msg: "Hier wurde durch n − 1 geteilt.", why: "In diesem Kapitel wird durch n geteilt.", tag: "n − 1", rule: "Varianz = gewichtete Summe : n" },
    { v: clean(sq / k), msg: "Es wird durch n geteilt, nicht durch die Anzahl der Zeilen.", why: "n ist die Anzahl aller Werte.", tag: "Zeilen statt n" },
  ];
  if (level === 1) {
    const head = [`${f.head} xᵢ`, "Anzahl aᵢ", "xᵢ − x̄", "(xᵢ − x̄)²", "aᵢ · (xᵢ − x̄)²"];
    const intro = P(`${f.intro}: ${n} ${f.unit}. Der Mittelwert ist x̄ = ${T(m)}.`);
    const col = (upTo: number): Inline[][][] => xs.map((x, i) => [[T(x)], [T(c[i])], upTo >= 1 ? [T(d[i])] : [], upTo >= 2 ? [T(q[i])] : [], upTo >= 3 ? [T(w[i])] : []].slice(0, 2 + upTo) as Inline[][]);
    const rowsWith = (gapStep: 1 | 2 | 3): Inline[][][] => xs.map((x, i) => {
      const cells: Inline[][] = [[T(x)], [T(c[i])]];
      if (gapStep >= 2) cells.push([T(d[i])]);
      if (gapStep >= 3) cells.push([T(q[i])]);
      cells.push(gapStep === 1 ? [G(d[i], { signed: true, wrong: d[i] !== 0 ? [{ v: -d[i], msg: "Die Abweichung ist xᵢ − x̄.", why: "Liegt ein Wert über dem Mittel, ist die Abweichung positiv.", tag: "Vorzeichen" }] : [] })] : gapStep === 2 ? [G(q[i], { signed: true, wrong: d[i] !== 0 ? [{ v: Math.abs(d[i]), msg: "Hier wurde noch nicht quadriert.", why: "Quadrieren heißt: mit sich selbst multiplizieren.", tag: "Quadrat vergessen" }, { v: -q[i], msg: "Ein Quadrat ist nie negativ.", why: "Minus mal Minus ergibt Plus.", tag: "negatives Quadrat" }] : [] })] : [G(w[i], { wrong: q[i] !== w[i] ? [{ v: q[i], msg: "Die Anzahl aᵢ fehlt: Jeder Wert zählt so oft, wie er vorkommt.", why: "Die Quadrate werden mit der Anzahl gewichtet.", tag: "Anzahl vergessen", rule: "gewichtete Quadrate: aᵢ · (xᵢ − x̄)²" }] : [] })]);
      return cells;
    });
    const hs = [head.slice(0, 3), head.slice(0, 4), head.slice(0, 5)];
    void col;
    const s1 = S("Berechne die Abweichungen xᵢ − x̄.", [intro, tab(hs[0], rowsWith(1))], `Liegt der Wert ${T(xs[0])} über oder unter dem Mittelwert ${T(m)}?`, xs.map((x, i) => `${T(x)} − ${T(m)} = ${T(d[i])}`).join("; "), [W("Abweichungen", "Ziehe von jeder Ausprägung den Mittelwert ab.", `${T(xs[0])} − ${T(m)} = ${T(d[0])}`), W("Kontrolle", "Positive Abweichungen über dem Mittel, negative darunter.")]);
    const s2 = S("Berechne die Quadrate (xᵢ − x̄)².", [intro, tab(hs[1], rowsWith(2))], `Multipliziere eine Abweichung wie ${T(d[0])} mit sich selbst.`, q.map(T).join("; "), [W("Quadrieren", "Quadriere jede Abweichung.", `(${T(d[0])})² = ${T(q[0])}`), W("Kontrolle", "Alle Quadrate sind ≥ 0.")]);
    const s3 = { ...S("Gewichte die Quadrate mit der Anzahl: aᵢ · (xᵢ − x̄)².", [intro, tab(hs[2], rowsWith(3))], `In der Zeile mit ${T(xs[0])} steht die Anzahl ${T(c[0])}. Womit multiplizierst du das Quadrat?`, xs.map((_, i) => `${T(c[i])} · ${T(q[i])} = ${T(w[i])}`).join("; "), [W("Gewichten", "Multipliziere jedes Quadrat mit der Anzahl.", `${T(c[0])} · ${T(q[0])} = ${T(w[0])}`), W("Bedeutung", "So zählt jede Abweichung so oft, wie der Wert vorkommt.")]),
      hintRetry: `In der ersten Zeile zählt das Quadrat ${T(q[0])} genau ${T(c[0])} Mal, also ${T(c[0])} · ${T(q[0])}.` };
    const s4 = { ...S("Berechne die Varianz.", [tab(head.slice(0, 5), xs.map((x, i) => [[T(x)], [T(c[i])], [T(d[i])], [T(q[i])], [T(w[i])]])), P("Summe = ", G(sq), "   Varianz = ", G(v, { wrong: varWrong }))], `Addiere die letzte Spalte, etwa ${T(w[0])} und ${T(w[1])}. Durch welche Zahl teilst du danach?`, `Summe ${T(sq)}; Varianz ${T(sq)} : ${n} = ${T(v)}`,
      [W("Summe", "Addiere die letzte Spalte.", `${plus(w)} = ${T(sq)}`), W("Durch n", `Varianz = ${T(sq)} : ${n}`, `= ${T(v)}`)]),
      hintRetry: `Die ersten beiden Werte der letzten Spalte ergeben ${T(clean(w[0] + w[1]))}. Dazu kommen die übrigen.` };
    return { context: `vartab1-${f.key}`, steps: [s1, s2, s3, s4] };
  }
  if (level === 2) {
    const head = [`${f.head} xᵢ`, "Anzahl aᵢ"];
    const intro = P(`${f.intro}: ${n} ${f.unit}`);
    const s1 = { ...S("Berechne den Mittelwert.", [intro, tab(head, xs.map((x, i) => [[T(x)], [T(c[i])]])), P("x̄ = ", G(m, { wrong: [{ v: clean(sum(xs) / k), msg: "Hier wurde nicht gewichtet.", why: "Jede Ausprägung zählt so oft, wie sie vorkommt.", tag: "ungewichtet" }, { v: clean(sum(xs.map((x, i) => x * c[i])) / k), msg: "Durch die Anzahl der Zeilen geteilt.", why: "Es wird durch n = " + n + " geteilt.", tag: "falscher Nenner" }] }))],
      `In der Tabelle steht der Wert ${T(xs[0])} mit der Anzahl ${T(c[0])}. Wie geht er in die Summe ein?`, `x̄ = ${T(sum(xs.map((x, i) => x * c[i])))} : ${n} = ${T(m)}`, [W("Summe", "Bilde xᵢ · aᵢ und addiere.", xs.map((x, i) => `${T(x)} · ${T(c[i])}`).join(" + ")), W("Mittelwert", `Teile durch n = ${n}.`, `x̄ = ${T(m)}`)]),
      hintRetry: `Bilde zuerst ${T(xs[0])} · ${T(c[0])} = ${T(clean(xs[0] * c[0]))}. Danach kommen die Produkte der anderen Zeilen dazu.` };
    const h3 = [`${f.head} xᵢ`, "Anzahl aᵢ", "(xᵢ − x̄)²"];
    const s2 = { ...S("Berechne die Quadrate (xᵢ − x̄)².", [intro, P(`x̄ = ${T(m)}`), tab(h3, xs.map((x, i) => [[T(x)], [T(c[i])], [G(q[i], { wrong: d[i] !== 0 ? [{ v: Math.abs(d[i]), msg: "Hier wurde noch nicht quadriert.", why: "Quadrieren heißt: mit sich selbst multiplizieren.", tag: "Quadrat vergessen" }, { v: -q[i], msg: "Ein Quadrat ist nie negativ.", why: "Minus mal Minus ergibt Plus.", tag: "negatives Quadrat" }] : [] })]]))], `Der Mittelwert ist ${T(m)}. Rechne ${T(xs[0])} minus ${T(m)} und quadriere das Ergebnis.`, q.map(T).join("; "),
      [W("Abweichung", "Ziehe den Mittelwert ab.", `${T(xs[0])} − ${T(m)} = ${T(d[0])}`), W("Quadrat", "Quadriere die Abweichung.", `(${T(d[0])})² = ${T(q[0])}`)]),
      hintRetry: `Bei ${T(xs[0])} ist die Abweichung ${T(xs[0])} − ${T(m)}. Quadriere sie danach.` };
    const h4 = [`${f.head} xᵢ`, "Anzahl aᵢ", "(xᵢ − x̄)²", "aᵢ · (xᵢ − x̄)²"];
    const s3 = { ...S("Gewichte die Quadrate mit der Anzahl.", [intro, tab(h4, xs.map((x, i) => [[T(x)], [T(c[i])], [T(q[i])], [G(w[i], { wrong: q[i] !== w[i] ? [{ v: q[i], msg: "Die Anzahl aᵢ fehlt.", why: "Jede Ausprägung kommt aᵢ-mal vor.", tag: "Anzahl vergessen" }] : [] })]]))], `Das Quadrat zur Ausprägung ${T(xs[0])} zählt ${T(c[0])} mal. Was rechnest du damit?`, xs.map((_, i) => `${T(c[i])} · ${T(q[i])} = ${T(w[i])}`).join("; "), [W("Gewichten", "Multipliziere jedes Quadrat mit der Anzahl.", `${T(c[0])} · ${T(q[0])} = ${T(w[0])}`), W("Kontrolle", "Die Summe dieser Spalte wird gleich durch n geteilt.")]),
      hintRetry: `Multipliziere zuerst ${T(c[0])} · ${T(q[0])}. Danach addierst du die gewichteten Quadrate der anderen Zeilen.` };
    const s4 = { ...S("Berechne die Varianz.", [tab(h4, xs.map((x, i) => [[T(x)], [T(c[i])], [T(q[i])], [T(w[i])]])), P("Summe = ", G(sq), "   Varianz = ", G(v, { wrong: varWrong }))], `Addiere die letzte Spalte, etwa ${T(w[0])} und ${T(w[1])}. Durch welche Zahl teilst du danach?`, `Varianz = ${T(sq)} : ${n} = ${T(v)}`, [W("Summe", "Addiere die letzte Spalte.", `${plus(w)} = ${T(sq)}`), W("Durch n", `Varianz = ${T(sq)} : ${n}`, `= ${T(v)}`)]),
      hintRetry: `Die ersten beiden Werte der letzten Spalte ergeben ${T(clean(w[0] + w[1]))}. Dazu kommen die übrigen.` };
    const s5 = S("Warum werden die Abweichungen quadriert?", [pickOne(rng, "Quadrate sind nie negativ, und große Abweichungen wiegen dadurch stärker.", [
      { text: "Damit die Summe der Abweichungen 0 wird.", msg: "Die Summe der Abweichungen ist auch ohne Quadrieren 0.", why: "Positive und negative Abweichungen gleichen sich schon vorher aus.", tag: "Summe 0" },
      { text: "Damit die Varianz dieselbe Einheit wie die Werte hat.", msg: "Die Varianz hat die quadrierte Einheit.", why: "Erst die Wurzel bringt die Einheit der Werte zurück.", tag: "Einheit" },
      { text: "Damit man nicht durch n teilen muss.", msg: "Auch die Varianz wird durch n geteilt.", why: "Das Quadrieren ändert nichts an der Division durch n.", tag: "Teilen" },
    ], 4)], `Was wird beim Quadrieren aus dem Vorzeichen? Warum wiegen große Abweichungen danach stärker?`, "Ohne Quadrieren würden sich positive und negative Abweichungen aufheben; Quadrate machen alle Beiträge positiv und gewichten große Abweichungen stärker.",
      [W("Vorzeichen", "Quadrate sind nie negativ.", "(−3)² = 9"), W("Gewicht", "Eine doppelt so große Abweichung trägt viermal so viel bei.", "2² = 4")]);
    return { context: `vartab2-${f.key}`, steps: [s1, s2, s3, s4, s5] };
  }
  // Stufe 3: relative Häufigkeiten
  const h = c.map((x) => clean(x / n));
  const hw = q.map((x, i) => clean(x * h[i]));
  const head = [`${f.head} xᵢ`, "rel. Häufigkeit hᵢ"];
  const tblBase: Inline[][][] = xs.map((x, i) => [[T(x)], [T(h[i])]]);
  const intro = P(`${f.intro}: relative Häufigkeiten`);
  const s1 = { ...S("Berechne den Mittelwert.", [intro, tab(head, tblBase), P("x̄ = ", G(m, { wrong: [{ v: clean(sum(xs) / k), msg: "Hier wurde nicht gewichtet.", why: "Jede Ausprägung zählt mit ihrem Anteil hᵢ.", tag: "ungewichtet" }] }))],
    `Nimm den Anteil ${T(h[0])} aus der ersten Zeile. Womit multiplizierst du ihn?`, `x̄ = ${xs.map((x, i) => `${T(x)} · ${T(h[i])}`).join(" + ")} = ${T(m)}`, [W("Gewichten", "Bilde xᵢ · hᵢ.", xs.map((x, i) => `${T(x)} · ${T(h[i])} = ${T(clean(x * h[i]))}`).join("; ")), W("Addieren", "Die Summe ist der Mittelwert.", `x̄ = ${T(m)}`)]),
    hintRetry: `Bilde zuerst ${T(xs[0])} · ${T(h[0])} = ${T(clean(xs[0] * h[0]))}. Danach kommen die Produkte der anderen Zeilen dazu.` };
  const h3 = [`${f.head} xᵢ`, "hᵢ", "hᵢ · (xᵢ − x̄)²"];
  const s2 = { ...S("Berechne die Werte hᵢ · (xᵢ − x̄)².", [intro, P(`x̄ = ${T(m)}`), tab(h3, xs.map((x, i) => [[T(x)], [T(h[i])], [G(hw[i], { decimal: true, wrong: d[i] !== 0 ? [{ v: q[i], msg: "Der Anteil hᵢ fehlt.", why: "Jedes Quadrat wird mit seinem Anteil gewichtet.", tag: "Gewicht vergessen" }, { v: clean(Math.abs(d[i]) * h[i]), msg: "Hier wurde die Abweichung nicht quadriert.", why: "Erst quadrieren, dann mit hᵢ multiplizieren.", tag: "Quadrat vergessen" }] : [] })]]))], `Der Mittelwert ist ${T(m)}. Quadriere die Abweichung von ${T(xs[0])} und multipliziere mit ${T(h[0])}.`, xs.map((_, i) => `${T(h[i])} · ${T(q[i])} = ${T(hw[i])}`).join("; "),
    [W("Quadrat", "Bilde (xᵢ − x̄)².", `(${T(xs[0])} − ${T(m)})² = ${T(q[0])}`), W("Gewichten", "Multipliziere mit hᵢ.", `${T(h[0])} · ${T(q[0])} = ${T(hw[0])}`)]),
    hintRetry: `Beginne mit ${T(xs[0])}: Ziehe ${T(m)} ab. Quadriere das Ergebnis und multipliziere mit ${T(h[0])}.` };
  const s3 = { ...S("Berechne die Varianz.", [tab(h3, xs.map((x, i) => [[T(x)], [T(h[i])], [T(hw[i])]])), P("Varianz = ", G(v, { wrong: [{ v: clean(v / k), msg: "Es wird nicht noch einmal geteilt.", why: "Die Anteile hᵢ enthalten die Division durch n schon.", tag: "noch einmal geteilt", rule: "Varianz = Σ hᵢ · (xᵢ − x̄)²" }] }))],
    `Addiere die dritte Spalte, etwa ${T(hw[0])} und ${T(hw[1])}.`, `Varianz = ${plus(hw)} = ${T(v)}`, [W("Addieren", "Addiere die Spalte.", `${plus(hw)} = ${T(v)}`), W("Bedeutung", "Die Anteile hᵢ enthalten die Division durch n schon.")]),
    hintRetry: `Die ersten beiden Werte der dritten Spalte ergeben ${T(clean(hw[0] + hw[1]))}. Dazu kommen die übrigen.` };
  const s4 = S("Berechne die Standardabweichung.", [P(`Varianz = ${T(v)}`), sRoot(v)], `Die Varianz ist ${T(v)}. Welche Rechnung führt zu s?`, `s = √${T(v)}${isSquare(v) ? ` = ${T(Math.sqrt(v))}` : ""}`,
    [W("Wurzel", "Die Standardabweichung ist die Wurzel der Varianz.", `s = √${T(v)}`), W("Vereinfachen", isSquare(v) ? `Die Varianz ist eine Quadratzahl: s = ${T(Math.sqrt(v))}.` : "Die Wurzel darf stehen bleiben.")]);
  return { context: `vartab3-${f.key}`, steps: [s1, s2, s3, s4] };
});

// ===========================================================================
// streu-vergleichen
// ===========================================================================

interface Vg { key: string; intro: string; unit: string; lo: number; hi: number; item: string }
const VG: Vg[] = [
  { key: "maschine", intro: "Zwei Maschinen füllen Packungen ab. Gewicht von je fünf Packungen (in g):", unit: "g", lo: 490, hi: 510, item: "Maschine" },
  { key: "wurf", intro: "Zwei Kinder werfen je fünfmal auf eine Zielscheibe (Punkte pro Wurf):", unit: "Punkte", lo: 8, hi: 16, item: "Kind" },
  { key: "lauf", intro: "Zwei Läuferinnen absolvieren je fünf Trainingsläufe über 400 m (Zeit in s):", unit: "s", lo: 70, hi: 90, item: "Läuferin" },
  { key: "bolzen", intro: "Zwei Drehbänke fertigen Bolzen. Länge von je fünf Bolzen (in mm):", unit: "mm", lo: 48, hi: 62, item: "Drehbank" },
  { key: "akku", intro: "Zwei Akkutypen werden getestet. Laufzeit in fünf Versuchen (in Stunden):", unit: "h", lo: 9, hi: 18, item: "Akkutyp" },
  { key: "bus", intro: "Zwei Buslinien zum Bahnhof. Fahrzeit an fünf Tagen (in Minuten):", unit: "min", lo: 14, hi: 28, item: "Linie" },
  { key: "sprung", intro: "Zwei Kinder springen je fünfmal weit (Weite in dm):", unit: "dm", lo: 34, hi: 46, item: "Kind" },
];

function pairSeries(rng: Rng, vg: Vg, n: number, maxDev: number, okA: (d: number[]) => boolean, okB: (d: number[]) => boolean, relation: (a: number[], b: number[]) => boolean): { m: number; dA: number[]; dB: number[]; A: number[]; B: number[] } {
  const listA = allDevs(n, maxDev).filter(okA), listB = allDevs(n, maxDev).filter(okB);
  return retry(() => {
    const dA = shuffle(rng, pick(rng, listA)), dB = shuffle(rng, pick(rng, listB));
    if (!relation(dA, dB)) return null;
    const m = randInt(rng, vg.lo + maxDev, vg.hi - maxDev);
    return { m, dA, dB, A: dA.map((x) => m + x), B: dB.map((x) => m + x) };
  }, 40000);
}
const rng0 = (d: number[]) => Math.max(...d) - Math.min(...d);

const vergleichen = block("streu-vergleichen", (level, rng) => {
  const vg = pick(rng, VG);
  const n = 5;
  const lab = ["Reihe A", "Reihe B"];
  if (level === 1) {
    const { m, A, B } = pairSeries(rng, vg, n, 4, () => true, () => true, (a, b) => rng0(a) !== rng0(b));
    const rA = spanOf(A), rB = spanOf(B);
    const intro = [P(vg.intro), P("Reihe A: ", { bold: lst(A) }), P("Reihe B: ", { bold: lst(B) }), P(`Beide Reihen haben den Mittelwert ${T(m)} ${vg.unit}.`)];
    const s1 = { ...S("Bestimme die Spannweiten.", [...intro, P("Reihe A: ", G(rA, { unit: vg.unit, wrong: [{ v: Math.max(...A), msg: "Das ist der größte Wert.", why: "Die Spannweite ist der Abstand zwischen größtem und kleinstem Wert.", tag: "größter Wert", rule: "Spannweite = größter − kleinster Wert" }] }), "   Reihe B: ", G(rB, { unit: vg.unit, wrong: [{ v: Math.max(...B), msg: "Das ist der größte Wert.", why: "Die Spannweite ist der Abstand zwischen größtem und kleinstem Wert.", tag: "größter Wert" }] }))],
      `Reihe A reicht von ${T(Math.min(...A))} bis ${T(Math.max(...A))}. Was musst du mit diesen beiden Werten tun?`, `A: ${T(Math.max(...A))} − ${T(Math.min(...A))} = ${T(rA)}; B: ${T(Math.max(...B))} − ${T(Math.min(...B))} = ${T(rB)}`,
      [W("Reihe A", "Größter minus kleinster Wert.", `${T(Math.max(...A))} − ${T(Math.min(...A))} = ${T(rA)}`), W("Reihe B", "Ebenso.", `${T(Math.max(...B))} − ${T(Math.min(...B))} = ${T(rB)}`)]),
      hintRetry: `Reihe B reicht von ${T(Math.min(...B))} bis ${T(Math.max(...B))}. Ziehe auch dort den kleineren vom größeren Wert ab.` };
    const better = rA < rB ? 0 : 1;
    const s2 = S("Welche Reihe ist gleichmäßiger?", [fixedOne(lab, better, { [lab[1 - better]]: { msg: "Vergleiche die Spannweiten noch einmal.", why: "Je kleiner die Spannweite, desto enger liegen die Werte beieinander.", tag: "verglichen" } })],
      `Vergleiche die beiden Spannweiten. Welche sagt die gleichmäßigeren Werte voraus?`, `${lab[better]}: Spannweite ${T(Math.min(rA, rB))} statt ${T(Math.max(rA, rB))}.`,
      [W("Vergleich", `Spannweiten ${T(rA)} und ${T(rB)}.`), W("Bewertung", "Die kleinere Spannweite bedeutet gleichmäßigere Werte.")]);
    return { context: `vergl1-${vg.key}`, steps: [s1, s2] };
  }
  if (level === 2) {
    const nn = pick(rng, [4, 6]);
    const okS = (d: number[]) => sq2(d) % nn === 0 && isSquare(sq2(d) / nn) && sq2(d) > 0;
    const { m, dA, dB, A, B } = pairSeries(rng, vg, nn, 4, okS, okS, (a, b) => sq2(a) !== sq2(b));
    const sA = Math.sqrt(sq2(dA) / nn), sB = Math.sqrt(sq2(dB) / nn);
    const intro = [P(vg.intro.replace("fünf", nn === 4 ? "vier" : "sechs")), P("Reihe A: ", { bold: lst(A) }), P("Reihe B: ", { bold: lst(B) }), P(`Beide Reihen haben den Mittelwert ${T(m)} ${vg.unit}.`)];
    const sGap = (d: number[], val: number) => G(val, { unit: vg.unit, wrong: [
      { v: clean(sq2(d) / nn), msg: "Das ist die Varianz. Die Wurzel fehlt noch.", why: "Die Standardabweichung ist die Wurzel der Varianz.", tag: "Wurzel vergessen", rule: "$s=\\sqrt{\\text{Varianz}}$" },
      { v: clean(sq2(d)), msg: "Die Summe der Quadrate muss noch durch n geteilt und die Wurzel gezogen werden.", why: "$s=\\sqrt{\\frac{\\text{Summe der Quadrate}}{n}}$", tag: "nur Summe" },
    ] });
    const s1 = { ...S("Berechne die Standardabweichungen von Reihe A und Reihe B.", [...intro, P("sA = ", sGap(dA, sA), "   sB = ", sGap(dB, sB))], `Beide Reihen haben den Mittelwert ${T(m)}. Beginne mit den Abweichungen eines Werts wie ${T(A[0])}.`, `sA = √(${T(sq2(dA))} : ${nn}) = ${T(sA)}; sB = √(${T(sq2(dB))} : ${nn}) = ${T(sB)}`,
      [W("Reihe A", "Abweichungen quadrieren, addieren, durch n teilen, Wurzel ziehen.", `${T(sq2(dA))} : ${nn} = ${T(sq2(dA) / nn)}`, `sA = √${T(sq2(dA) / nn)} = ${T(sA)}`), W("Reihe B", "Ebenso.", `${T(sq2(dB))} : ${nn} = ${T(sq2(dB) / nn)}`, `sB = √${T(sq2(dB) / nn)} = ${T(sB)}`)]),
      hintRetry: `Beginne bei Reihe A: Ziehe ${T(m)} von ${T(A[0])} ab und quadriere das Ergebnis.` };
    const better = sA < sB ? 0 : 1;
    const s2 = S("Welche Reihe streut stärker?", [...intro, fixedOne(lab, 1 - better, { [lab[better]]: { msg: "Vergleiche die Standardabweichungen noch einmal.", why: "Je größer die Standardabweichung, desto stärker streuen die Werte.", tag: "verglichen" } })],
      `Vergleiche die beiden Standardabweichungen aus dem vorigen Schritt. Welche sagt die stärkere Streuung voraus?`, `${lab[1 - better]} streut stärker: ${T(Math.max(sA, sB))} statt ${T(Math.min(sA, sB))}.`, [W("Vergleich", `sA = ${T(sA)}, sB = ${T(sB)}.`), W("Bewertung", "Die größere Standardabweichung bedeutet die stärkere Streuung.")]);
    return { context: `vergl2-${vg.key}`, steps: [s1, s2] };
  }
  // Stufe 3: Spannweite und Standardabweichung widersprechen sich
  const nn = 6;
  const okV = (d: number[]) => sq2(d) % nn === 0;
  const conflict = rng() < 2 / 3;
  const { m, dA, dB, A, B } = pairSeries(rng, vg, nn, 7, okV, okV, (a, b) => rng0(a) - rng0(b) >= 2 && (conflict ? sq2(b) >= 1.3 * sq2(a) : sq2(a) >= 1.3 * sq2(b)));
  const swap = rng() < 0.5;
  const SA = swap ? B : A, SB = swap ? A : B, dSA = swap ? dB : dA, dSB = swap ? dA : dB; // SA = Reihe A
  const rA = spanOf(SA), rB = spanOf(SB), vA = sq2(dSA) / nn, vB = sq2(dSB) / nn;
  const intro = [P(vg.intro.replace("fünf", "sechs")), P("Reihe A: ", { bold: lst(SA) }), P("Reihe B: ", { bold: lst(SB) }), P(`Beide Reihen haben den Mittelwert ${T(m)} ${vg.unit}.`)];
  const s1 = { ...S("Bestimme die Spannweiten.", [...intro, P("Reihe A: ", G(rA, { unit: vg.unit }), "   Reihe B: ", G(rB, { unit: vg.unit }))], `Die Spannweite ist der größte minus der kleinste Wert. Suche in Reihe A zuerst den größten und den kleinsten Wert.`, `A: ${T(rA)}; B: ${T(rB)}`, [W("Reihe A", "Größter minus kleinster Wert.", `${T(Math.max(...SA))} − ${T(Math.min(...SA))} = ${T(rA)}`), W("Reihe B", "Ebenso.", `${T(Math.max(...SB))} − ${T(Math.min(...SB))} = ${T(rB)}`)]),
    hintRetry: `In Reihe A ist der größte Wert ${T(Math.max(...SA))} und der kleinste ${T(Math.min(...SA))}. Ziehe den kleinsten vom größten ab und suche dann in Reihe B die beiden Werte selbst.` };
  const s2 = { ...S("Berechne die Varianzen.", [...intro, P("Reihe A: ", G(vA, { wrong: [{ v: sq2(dSA), msg: "Die Summe der Quadrate muss noch durch n geteilt werden.", why: "Varianz = Summe der Abweichungsquadrate : n.", tag: "nicht geteilt" }] }), "   Reihe B: ", G(vB, { wrong: [{ v: sq2(dSB), msg: "Die Summe der Quadrate muss noch durch n geteilt werden.", why: "Varianz = Summe der Abweichungsquadrate : n.", tag: "nicht geteilt" }] }))], `Beide Reihen haben den Mittelwert ${T(m)}. Quadriere die Abweichungen und addiere sie; was fehlt dann noch?`, `A: ${T(sq2(dSA))} : ${nn} = ${T(vA)}; B: ${T(sq2(dSB))} : ${nn} = ${T(vB)}`,
    [W("Abweichungen", `Mittelwert ${T(m)}.`, `A: ${dSA.map(T).join(", ")}`, `B: ${dSB.map(T).join(", ")}`), W("Varianz", `Summe der Quadrate durch ${nn}.`, `A: ${T(vA)}; B: ${T(vB)}`)]),
    hintRetry: `Beginne bei Reihe A: ${T(Math.max(...SA))} − ${T(m)} = ${T(clean(Math.max(...SA) - m))}. Quadriere diese Abweichung danach.` };
  const hi = rA > rB ? lab[0] : lab[1], lo = rA > rB ? lab[1] : lab[0];
  const good = conflict ? `${hi} ist gleichmäßiger: Die Varianz ist kleiner, obwohl die Spannweite größer ist.` : `${lo} ist gleichmäßiger: Spannweite und Varianz sind kleiner als bei ${hi}.`;
  const common = { text: "Beide sind gleich gleichmäßig: Der Mittelwert ist bei beiden gleich groß.", msg: "Der Mittelwert sagt nichts über die Streuung.", why: "Gleiche Mittelwerte können ganz verschieden streuen.", tag: "nur Mittelwert" };
  const wrongs: Opt[] = conflict ? [
    { text: `${lo} ist gleichmäßiger: Die Spannweite ist kleiner, und sie entscheidet hier allein.`, msg: "Die Spannweite nutzt nur zwei Werte.", why: "Ein einzelner Ausreißer vergrößert die Spannweite, sagt aber wenig über die übrigen Werte.", tag: "nur Spannweite", rule: "Die Varianz berücksichtigt alle Werte." },
    common,
    { text: `${hi} ist gleichmäßiger: Die Varianz ist größer, also streuen die Werte weniger.`, msg: "Prüfe die Varianzen noch einmal.", why: "Eine große Varianz bedeutet starke Streuung.", tag: "Varianz falsch gedeutet" },
  ] : [
    { text: `${hi} ist gleichmäßiger: Die Varianz ist größer, also streuen die Werte weniger.`, msg: "Prüfe die Varianzen noch einmal.", why: "Eine große Varianz bedeutet starke Streuung.", tag: "Varianz falsch gedeutet" },
    common,
    { text: "Das lässt sich nicht sagen: Spannweite und Varianz sind verschiedene Kennwerte.", msg: "Hier zeigen beide Kennwerte in dieselbe Richtung.", why: "Wenn Spannweite und Varianz übereinstimmen, ist die Antwort eindeutig.", tag: "zu vorsichtig" },
  ];
  const s3 = S("Welche Reihe ist gleichmäßiger?", [...intro, pickOne(rng, good, wrongs)], `Beide Reihen haben den Mittelwert ${T(m)}. Prüfe, ob Spannweite und Varianz dasselbe Urteil nahelegen.`, good, [W("Spannweite", `A: ${T(rA)}, B: ${T(rB)} – sie hängt nur von zwei Werten ab.`), W("Varianz", `A: ${T(vA)}, B: ${T(vB)} – sie berücksichtigt alle Werte.`), W("Urteil", good)]);
  return { context: `vergl3-${vg.key}`, steps: [s1, s2, s3] };
});

// ===========================================================================
// streu-aenderung
// ===========================================================================

const aenderung = block("streu-aenderung", (level, rng) => {
  if (level === 1) {
    const ctx = pick(rng, DC);
    const { m, vals } = series(rng, ctx, 5, 5, (d) => d.length === 5 && rng0(d) >= 4);
    const c = pick(rng, [2, 3, 4, 5, -2, -3, 10]);
    const stat = { mean: { name: "Mittelwert", acc: "den neuen Mittelwert", old: m, nw: m + c, wrong: m }, median: { name: "Median", acc: "den neuen Median", old: mean(sorted(vals).slice(2, 3)), nw: sorted(vals)[2] + c, wrong: sorted(vals)[2] }, span: { name: "Spannweite", acc: "die neue Spannweite", old: spanOf(vals), nw: spanOf(vals), wrong: spanOf(vals) + c } };
    const pair = pick(rng, [["mean", "span"], ["median", "span"], ["mean", "median"], ["span", "mean"], ["span", "median"]] as const);
    const sign = c > 0 ? "erhöht" : "verringert";
    const intro = [listP(rng, ctx, vals), P(`Alle Werte werden um ${T(Math.abs(c))} ${sign}.`)];
    const mk = (k: "mean" | "median" | "span") => {
      const st = stat[k];
      const wr = k === "span" ? [{ v: st.old + c, msg: "Die Spannweite ändert sich nicht.", why: "Alle Werte rücken gleich weit: Der Abstand zwischen größtem und kleinstem Wert bleibt.", tag: "mitverschoben", rule: "Verschieben ändert die Spannweite nicht." }] : [{ v: st.old, msg: "Der alte Wert gilt nicht mehr.", why: "Der Wert verschiebt sich mit.", tag: "alter Wert" }, { v: c, msg: "Das ist nur die Verschiebung.", why: "Der neue Wert ist der alte plus die Verschiebung.", tag: "nur Verschiebung" }];
      return { ...S(`Bestimme ${st.acc}.`, [...intro, P(`${st.name} vorher: ${T(st.old)}`), P(`${st.name} neu = `, G(st.nw, { unit: ctx.unit, wrong: wr }))], k === "span" ? `Bleibt die Spannweite gleich, wenn alle Werte um ${T(Math.abs(c))} ${sign} werden?` : `Der alte ${st.name} ist ${T(st.old)}. Wie wirkt die Verschiebung um ${T(Math.abs(c))} auf ihn?`,
        `${st.name} neu: ${T(st.nw)}.`, [W("Verschiebung", `Jeder Wert wird um ${T(Math.abs(c))} ${sign}.`), W(st.name, k === "span" ? "Die Abstände zwischen den Werten bleiben gleich." : "Der " + st.name + " verschiebt sich um denselben Betrag.", `${st.name}: ${T(st.nw)}`)]),
        ...(k === "span" ? {} : { hintRetry: `Der neue ${st.name} ist der alte plus die Verschiebung: ${T(st.old)} ${c > 0 ? "+" : "−"} ${T(Math.abs(c))}.` }) };
    };
    return { context: `aend1-${ctx.key}`, steps: [mk(pair[0]), mk(pair[1])] };
  }
  if (level === 2) {
    const sc = pick(rng, [
      { key: "cm-mm", text: (m: number, s: number) => `Die Längen von Bleistiften wurden in cm gemessen: Mittelwert ${T(m)} cm, Standardabweichung ${T(s)} cm. Jetzt werden alle Werte in mm angegeben.`, k: 10, u: "mm", u0: "cm", m: [15, 20], s: [1, 3] },
      { key: "h-min", text: (m: number, s: number) => `Fahrzeiten wurden in Stunden gemessen: Mittelwert ${T(m)} h, Standardabweichung ${T(s)} h. Jetzt werden alle Werte in Minuten angegeben.`, k: 60, u: "min", u0: "h", m: [2, 6], s: [1, 2] },
      { key: "preis", text: (m: number, s: number) => `Die Preise von Artikeln haben den Mittelwert ${T(m)} € und die Standardabweichung ${T(s)} €. Alle Preise werden verdoppelt.`, k: 2, u: "€", u0: "€", m: [10, 40], s: [2, 6] },
      { key: "punkte", text: (m: number, s: number) => `In einem Test haben die Punkte den Mittelwert ${T(m)} und die Standardabweichung ${T(s)}. Alle Punktzahlen werden verdreifacht.`, k: 3, u: "Punkte", u0: "Punkte", m: [8, 20], s: [1, 4] },
      { key: "euro-cent", text: (m: number, s: number) => `Beträge haben den Mittelwert ${T(m)} € und die Standardabweichung ${T(s)} €. Alle Beträge werden in Cent angegeben.`, k: 100, u: "Cent", u0: "€", m: [2, 9], s: [1, 2] },
      { key: "halbiert", text: (m: number, s: number) => `Messwerte haben den Mittelwert ${T(m)} und die Standardabweichung ${T(s)}. Alle Werte werden halbiert.`, k: 0.5, u: "", u0: "", m: [10, 40], s: [2, 6] },
    ]);
    const s0 = sc.k === 0.5 ? randInt(rng, sc.s[0], sc.s[1]) * 2 : randInt(rng, sc.s[0], sc.s[1]);
    const m0 = sc.k === 0.5 ? randInt(rng, sc.m[0], sc.m[1]) * 2 : randInt(rng, sc.m[0], sc.m[1]);
    const k = sc.k, m1 = clean(m0 * k), s1v = clean(s0 * k), v1 = clean(s1v * s1v), v0 = s0 * s0;
    const intro = [P(sc.text(m0, s0))];
    const st1 = { ...S("Berechne den neuen Mittelwert.", [...intro, P("Mittelwert neu = ", G(m1, { unit: sc.u, wrong: [{ v: m0, msg: "Der Mittelwert verändert sich mit.", why: "Jeder Wert wird mit dem Faktor multipliziert – auch der Mittelwert.", tag: "unverändert" }] }))], `Der alte Mittelwert ist ${T(m0)}. Mit welchem Faktor ändert sich jeder Wert?`, `${T(m0)} · ${T(k)} = ${T(m1)}`, [W("Faktor", `Alle Werte werden mit ${T(k)} multipliziert.`), W("Mittelwert", "Der Mittelwert wird mit demselben Faktor multipliziert.", `${T(m0)} · ${T(k)} = ${T(m1)}`)]),
      hintRetry: `Der alte Mittelwert ${T(m0)} wird mit ${T(k)} multipliziert, weil alle Werte mit diesem Faktor wachsen.` };
    const st2 = { ...S("Berechne die neue Standardabweichung.", [...intro, P("s neu = ", G(s1v, { unit: sc.u, wrong: [{ v: s0, msg: "Die Standardabweichung ändert sich mit.", why: "Die Streuung wächst mit dem Faktor.", tag: "unverändert" }, { v: clean(s0 * k * k), msg: "Die Standardabweichung wird nur mit dem Faktor multipliziert, nicht mit dem Quadrat.", why: "Der Faktor " + T(k) + " wirkt einmal auf s.", tag: "Faktor quadriert", rule: "s neu = |k| · s" }] }))], `Der alte Wert der Standardabweichung ist ${T(s0)}. Ändert sich der Abstand der Werte zum Mittel um denselben Faktor?`, `${T(s0)} · ${T(k)} = ${T(s1v)}`, [W("Abstände", `Die Abstände zwischen den Werten werden mit ${T(k)} multipliziert.`), W("Standardabweichung", "Die Standardabweichung wird mit demselben Faktor multipliziert.", `${T(s0)} · ${T(k)} = ${T(s1v)}`)]),
      hintRetry: `Der alte Wert ${T(s0)} und jeder Abstand zum Mittel werden mit ${T(k)} multipliziert.` };
    const st3 = { ...S("Berechne die neue Varianz.", [...intro, P(`Die alte Varianz ist ${T(v0)}.`), P("Varianz neu = ", G(v1, { wrong: [{ v: clean(v0 * k), msg: "Die Varianz wird mit dem Quadrat des Faktors multipliziert.", why: "Die Varianz ist das Quadrat der Standardabweichung.", tag: "Faktor nicht quadriert", rule: "Varianz neu = k² · Varianz", short: "Quadriere den Faktor." }, { v: v0, msg: "Die Varianz ändert sich.", why: "Die Streuung wächst, also auch die Varianz.", tag: "unverändert" }] }))], `Die alte Varianz ist ${T(v0)}. Wie hängt sie mit der neuen Standardabweichung zusammen?`, `${T(s1v)}² = ${T(v1)}`, [W("Über s", "Die Varianz ist s².", `${T(s1v)}² = ${T(v1)}`), W("Über den Faktor", `Varianz neu = ${T(k)}² · ${T(v0)} = ${T(v1)}`)]),
      hintRetry: `Die alte Varianz ${T(v0)} wird mit dem Quadrat des Faktors ${T(k)} multipliziert.` };
    return { context: `aend2-${sc.key}`, steps: [st1, st2, st3] };
  }
  // Stufe 3: ein Wert ändert sich
  type Kind = "max-up" | "toward" | "mean-up" | "swap";
  const kind = pick(rng, ["max-up", "toward", "mean-up", "swap"] as Kind[]);
  const ctx = pick(rng, DC);
  const r = retry(() => {
    const ser = series(rng, ctx, 5, 5, (d) => (kind === "mean-up" ? d.includes(0) : true) && new Set(d).size >= 4);
    const vals = ser.vals;
    const srt = sorted(vals);
    const before = sq2(ser.d) / 5;
    let nv = [...vals];
    let text = "";
    if (kind === "max-up") {
      const delta = pick(rng, [5, 6, 8, 10]);
      const i = vals.indexOf(Math.max(...vals));
      nv[i] += delta;
      text = `Der größte Wert wird um ${delta} größer.`;
    } else if (kind === "toward") {
      const i = vals.indexOf(srt[0]);
      const gap = ser.m - vals[i];
      if (gap < 3) return null;
      const delta = gap - 1;
      nv[i] += delta;
      text = `Der kleinste Wert wird um ${delta} größer.`;
    } else if (kind === "mean-up") {
      const i = vals.indexOf(ser.m);
      const delta = pick(rng, [4, 5, 6]);
      nv[i] += delta;
      text = `Der Wert, der genau dem Mittelwert entspricht, wird um ${delta} größer.`;
    } else {
      const [i, j] = sample(rng, [0, 1, 2, 3, 4], 2);
      if (vals[i] === vals[j]) return null;
      [nv[i], nv[j]] = [nv[j], nv[i]];
      text = `Zwei Werte werden vertauscht: Im Protokoll wurden zwei Messwerte verwechselt.`;
    }
    const after = variance(nv);
    const verdict = after > before + 1e-9 ? 0 : after < before - 1e-9 ? 1 : 2;
    const expect = kind === "max-up" || kind === "mean-up" ? 0 : kind === "toward" ? 1 : 2;
    return verdict === expect ? { vals, text, verdict, before, after } : null;
  });
  const { vals, text, verdict } = r;
  const opts = ["sie steigt", "sie sinkt", "sie bleibt gleich"];
  const reasons = [
    "Der Wert liegt danach weiter vom Mittelwert entfernt.",
    "Der Wert liegt danach näher am Mittelwert.",
    "Es sind dieselben Werte, nur in anderer Reihenfolge.",
  ];
  const s1 = { ...S("Wie verändert sich die Varianz?", [listP(rng, ctx, vals), P(text), fixedOne(opts, verdict, Object.fromEntries(opts.map((o) => [o, { msg: "Überlege, wie sich die Abweichungen vom Mittelwert verändern.", why: "Die Varianz misst, wie weit die Werte im Schnitt vom Mittelwert entfernt sind.", tag: "Streuung nicht bedacht" }]).filter((_, i) => i !== verdict)))],
    kind === "swap" ? `Vergleiche die Werte vor und nach dem Vertauschen: Ändert sich etwas an den Abständen zum Mittelwert?` : `Liegt der geänderte Wert danach weiter vom Mittelwert entfernt oder näher?`, opts[verdict], [W("Situation", text), W("Wirkung", reasons[verdict])]),
    hintRetry: kind === "swap" ? `Der Mittelwert der Liste ist ${T(mean(vals))}. Vergleiche damit die Abstände der vertauschten Werte vor und nach dem Vertauschen.` : `Der Mittelwert vor der Änderung ist ${T(mean(vals))}. Prüfe, ob der geänderte Wert danach näher an dieser Zahl liegt oder weiter weg.` };
  const others: Opt[] = [
    { text: "Die Varianz hängt nur von der Spannweite ab.", msg: "Die Varianz berücksichtigt alle Werte.", why: "Sie misst die Abweichungen aller Werte vom Mittelwert.", tag: "nur Spannweite" },
    { text: "Der Mittelwert ändert sich nicht, also ändert sich auch die Varianz nicht.", msg: "Auch bei gleichem Mittelwert kann sich die Streuung ändern.", why: "Die Abweichungen der einzelnen Werte können sich verändern.", tag: "nur Mittelwert" },
    ...reasons.filter((_, i) => i !== verdict).map((t) => ({ text: t, msg: "Das passt nicht zu dieser Änderung.", why: "Prüfe, wie sich der Abstand des geänderten Werts zum Mittelwert verändert.", tag: "andere Wirkung" })),
  ];
  const s2 = S("Wähle die passende Begründung.", [pickOne(rng, reasons[verdict], others)], `Der geänderte Wert hat jetzt einen anderen Abstand zum Mittelwert. Wie wirkt sich das auf die Varianz aus?`, reasons[verdict], [W("Begründung", reasons[verdict]), W("Merke", "Die Varianz steigt, wenn die Werte weiter um den Mittelwert streuen.")]);
  return { context: `aend3-${kind}`, steps: [s1, s2] };
});
const variance = (v: readonly number[]) => clean(sqSum(v) / v.length);

// ===========================================================================
// streu-68-regel
// ===========================================================================

const regel68 = block("streu-68-regel", (level, rng) => {
  if (level === 3) return regel68L3(rng);
  const ctx = pick(rng, DC);
  const s = randInt(rng, 2, Math.min(9, Math.floor((ctx.hi - ctx.lo) / 6)));
  const m = randInt(rng, ctx.lo + 2 * s, ctx.hi - 2 * s);
  const info = P(`${ctx.key === "punkte" ? "Die Punkte" : ctx.key === "groesse" ? "Die Körpergrößen" : ctx.key === "schulweg" ? "Die Schulwege" : ctx.key === "handy" ? "Die Handyzeiten" : ctx.key === "sprung" ? "Die Sprungweiten" : ctx.key === "warte" ? "Die Wartezeiten" : ctx.key === "puls" ? "Die Pulswerte" : "Die Längen"} sind ungefähr glockenförmig verteilt mit x̄ = ${T(m)} ${ctx.unit} und s = ${T(s)} ${ctx.unit}.`);
  const interval = (extra: Inline[]) => P("Intervall [ ", G(m - s, { unit: undefined, wrong: [{ v: m - 2 * s, msg: "Hier wurde 2 · s abgezogen.", why: "Die 68-%-Regel gilt für das Intervall [x̄ − s; x̄ + s].", tag: "2 · s", rule: "≈ 68 % der Werte liegen in [x̄ − s; x̄ + s]" }, { v: s, msg: "Das ist s, nicht die Grenze.", why: "Die Grenze ist x̄ minus s.", tag: "nur s" }] }), " ; ", G(m + s, { wrong: [{ v: m + 2 * s, msg: "Hier wurde 2 · s addiert.", why: "Die 68-%-Regel gilt für das Intervall [x̄ − s; x̄ + s].", tag: "2 · s" }] }), " ] ", ...extra);
  const s1 = { ...S("Gib das Intervall [x̄ − s; x̄ + s] an.", [info, interval([])], `Der Mittelwert ist ${T(m)} und s = ${T(s)}. Welche Grenzen ergeben sich mit plus und minus s?`, `[${T(m)} − ${T(s)}; ${T(m)} + ${T(s)}] = [${T(m - s)}; ${T(m + s)}]`,
    [W("Untere Grenze", "Ziehe s vom Mittelwert ab.", `${T(m)} − ${T(s)} = ${T(m - s)}`), W("Obere Grenze", "Addiere s zum Mittelwert.", `${T(m)} + ${T(s)} = ${T(m + s)}`)]),
    hintRetry: `Beginne mit der unteren Grenze: ${T(m)} − ${T(s)}. Danach addierst du s für die obere Grenze.` };
  if (level === 1) {
    const s2 = S("Wie viel Prozent der Werte liegen ungefähr in diesem Intervall?", [info, P(`Intervall [${T(m - s)}; ${T(m + s)}]: etwa `, G(68, { unit: "%", wrong: [{ v: 95, msg: "Das gilt für [x̄ − 2s; x̄ + 2s].", why: "Für [x̄ − s; x̄ + s] sind es etwa 68 %.", tag: "zwei s" }, { v: 34, msg: "Das wäre nur eine Seite des Mittelwerts.", why: "Das Intervall reicht auf beiden Seiten um s.", tag: "halbe Seite" }] }))],
      `Das Intervall reicht von ${T(m - s)} bis ${T(m + s)}. Welcher Anteil der Werte liegt laut Regel darin?`, "Etwa 68 %.", [W("Regel", "In einer glockenförmigen Verteilung liegen etwa 68 % der Werte in [x̄ − s; x̄ + s]."), W("Anwendung", `Im Intervall [${T(m - s)}; ${T(m + s)}] liegen etwa 68 % der Werte.`)]);
    return { context: `r68-1-${ctx.key}`, steps: [s1, s2] };
  }
  const N = pick(rng, [100, 200, 250, 500, 1000]);
  const out = rng() < 0.4;
  const ans = out ? (N * 32) / 100 : (N * 68) / 100;
  const s2 = { ...S(out ? `Etwa wie viele von ${T(N)} Werten liegen außerhalb dieses Intervalls?` : `Etwa wie viele von ${T(N)} Werten liegen in diesem Intervall?`, [info, P(`Bei ${T(N)} Werten: etwa `, G(ans, { wrong: out
    ? [{ v: (N * 68) / 100, msg: "Das sind die Werte innerhalb des Intervalls.", why: "Gefragt sind die Werte außerhalb.", tag: "innen statt außen" }, { v: 32, msg: "Das ist der Anteil in Prozent, nicht die Anzahl.", why: "Rechne den Anteil auf " + T(N) + " Werte um.", tag: "Prozent statt Anzahl" }]
    : [{ v: 68, msg: "Das ist der Anteil in Prozent, nicht die Anzahl.", why: "Rechne den Anteil auf " + T(N) + " Werte um.", tag: "Prozent statt Anzahl" }, { v: (N * 95) / 100, msg: "Das gilt für [x̄ − 2s; x̄ + 2s].", why: "Für [x̄ − s; x̄ + s] sind es etwa 68 %.", tag: "zwei s" }] }))],
    `Bei ${T(N)} Werten: ${out ? "Welcher Anteil liegt außerhalb, und wie viele Werte sind das?" : "Welcher Anteil liegt im Intervall, und wie viele Werte sind das?"}`, out ? `32 % von ${T(N)} = ${T(ans)}` : `68 % von ${T(N)} = ${T(ans)}`,
    [W("Anteil", out ? "Außerhalb liegen etwa 100 % − 68 % = 32 %." : "Innerhalb liegen etwa 68 %."), W("Anzahl", `${out ? 32 : 68} % von ${T(N)}`, `= ${T(ans)}`)]),
    hintRetry: out ? `Außerhalb liegen etwa ein Drittel der Werte. Rechne diesen Anteil auf ${T(N)} Werte um.` : `Im Intervall liegen etwas mehr als zwei Drittel. Rechne diesen Anteil auf ${T(N)} Werte um.` };
  return { context: `r68-2-${ctx.key}`, steps: [s1, s2] };
});

function regel68L3(rng: Rng): Draft {
  const n = 50;
  const sj = 2;
  const sp = pick(rng, [1, 2, 3]);
  const ctx = pick(rng, DC.filter((c) => c.hi - c.lo >= 8 * sp + 4));
  const js = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
  const wantYes = rng() < 0.55;
  const unimodal = (c: number[]) => {
    const top = c.indexOf(Math.max(...c));
    if (c.filter((v) => v === c[top]).length > 1) return false;
    for (let i = 1; i <= top; i++) if (c[i] < c[i - 1]) return false;
    for (let i = top + 1; i < c.length; i++) if (c[i] > c[i - 1]) return false;
    return true;
  };
  const cnt = retry(() => {
    const wts = js.map((j) => Math.exp(-(j * j) / (2 * sj * sj)));
    const tot = sum(wts);
    const c = wts.map((w) => Math.max(1, Math.round(((n * w) / tot) * (0.85 + 0.3 * rng()))));
    let diff = n - sum(c), g = 0;
    while (diff !== 0 && g++ < 300) { const i = randInt(rng, 2, 6); if (diff > 0) { c[i]++; diff--; } else if (c[i] > 1) { c[i]--; diff++; } }
    if (diff !== 0) return null;
    const err = (v: number[]) => Math.abs(sum(js.map((j, i) => j * v[i]))) + Math.abs(sum(js.map((j, i) => j * j * v[i])) - n * sj * sj);
    let e = err(c);
    for (let it = 0; it < 400 && e > 0; it++) {
      const i = randInt(rng, 0, 8), j = randInt(rng, 0, 8);
      if (i === j || c[i] <= 1) continue;
      c[i]--; c[j]++;
      const e2 = err(c);
      if (e2 <= e && unimodal(c)) e = e2; else { c[i]++; c[j]--; }
    }
    if (e !== 0 || !unimodal(c)) return null;
    const inside = sum(c.filter((_, i) => Math.abs(js[i]) <= sj));
    const p = 2 * inside;
    return (wantYes ? Math.abs(p - 68) <= 6 : Math.abs(p - 68) >= 10) ? c : null;
  }, 20000);
  const s = sp * sj;
  const m = randInt(rng, ctx.lo + 4 * sp, ctx.hi - 4 * sp);
  const xs = js.map((j) => m + j * sp);
  const inside = sum(cnt.filter((_, i) => Math.abs(js[i]) <= sj)), p = 2 * inside;
  const info = P(`Eine Messreihe mit ${n} Werten (${ctx.unit}) hat den Mittelwert x̄ = ${T(m)} und die Standardabweichung s = ${T(s)}.`);
  const table = tab(["Wert", "Anzahl"], xs.map((x, i) => [[T(x)], [T(cnt[i])]]));
  const s1 = { ...S("Gib das Intervall [x̄ − s; x̄ + s] an.", [info, table, P("Intervall [ ", G(m - s, { wrong: [{ v: m - 2 * s, msg: "Hier wurde 2 · s abgezogen.", why: "Gefragt ist [x̄ − s; x̄ + s].", tag: "2 · s" }] }), " ; ", G(m + s, { wrong: [{ v: m + 2 * s, msg: "Hier wurde 2 · s addiert.", why: "Gefragt ist [x̄ − s; x̄ + s].", tag: "2 · s" }] }), " ]")], `Der Mittelwert ist ${T(m)} und s = ${T(s)}. Welche Grenzen ergeben plus und minus s?`, `[${T(m - s)}; ${T(m + s)}]`, [W("Grenzen", "x̄ − s und x̄ + s.", `${T(m)} − ${T(s)} = ${T(m - s)}`, `${T(m)} + ${T(s)} = ${T(m + s)}`), W("Intervall", `Werte von ${T(m - s)} bis ${T(m + s)} liegen im Intervall.`)]),
    hintRetry: `Beginne mit der unteren Grenze: ${T(m)} − ${T(s)}. Danach addierst du s für die obere Grenze.` };
  const s2 = S("Wie viele Werte liegen im Intervall (Grenzen eingeschlossen)?", [info, table, P(`Im Intervall [${T(m - s)}; ${T(m + s)}] liegen `, G(inside, { wrong: [{ v: cnt[3], msg: "Das ist nur die Anzahl beim Mittelwert.", why: "Zähle alle Werte zwischen den Grenzen mit.", tag: "nur Mitte" }, { v: n - inside, msg: "Das sind die Werte außerhalb.", why: "Gefragt sind die Werte im Intervall.", tag: "außerhalb gezählt" }] }), " Werte.")], `Zähle die Anzahlen der Werte zwischen ${T(m - s)} und ${T(m + s)}.`, `${xs.filter((_, i) => Math.abs(js[i]) <= sj).map((x) => T(x)).join(", ")}: ${T(inside)} Werte.`,
    [W("Werte im Intervall", "Wähle die Zeilen zwischen den Grenzen (einschließlich).", xs.filter((_, i) => Math.abs(js[i]) <= sj).map((x) => T(x)).join(", ")), W("Anzahl", "Addiere die zugehörigen Anzahlen.", `${T(inside)} von ${n}`)]);
  const s3 = { ...S("Wie groß ist dieser Anteil in Prozent?", [info, P(`${T(inside)} von ${n} Werten: `, G(p, { unit: "%", wrong: [{ v: inside, msg: "Das ist die Anzahl.", why: "Gesucht ist der Anteil an allen " + n + " Werten in Prozent.", tag: "Anzahl statt Anteil" }, { v: clean(inside / n), msg: "Das ist der Anteil als Dezimalzahl.", why: "Verlangt ist Prozent.", tag: "Dezimalzahl" }] }))], `Teile die ${T(inside)} Werte durch ${n} und rechne in Prozent um.`, `${T(inside)} : ${n} = ${T(p)} %`, [W("Anteil", `${T(inside)} von ${n}`, `${T(inside)} : ${n} = ${T(clean(inside / n))}`), W("Prozent", "Mit 100 multiplizieren.", `= ${T(p)} %`)]),
    hintRetry: `Teile zuerst ${T(inside)} durch ${n}. Danach multiplizierst du das Ergebnis mit 100.` };
  const s4 = S("Ist die 68-%-Regel näherungsweise erfüllt? (Abweichung höchstens 8 Prozentpunkte)", [info, P(`Anteil im Intervall: ${T(p)} %`), fixedOne(["ja", "nein"], wantYes ? 0 : 1, { [wantYes ? "nein" : "ja"]: { msg: "Vergleiche den Anteil mit 68 %.", why: `Der Anteil ${T(p)} % weicht um ${T(Math.abs(p - 68))} Prozentpunkte von 68 % ab.`, tag: "Abweichung falsch beurteilt" } })],
    `Der Anteil ist ${T(p)} %. Wie weit liegt er von 68 % entfernt?`, wantYes ? `Ja: Abweichung ${T(Math.abs(p - 68))} Prozentpunkte.` : `Nein: Abweichung ${T(Math.abs(p - 68))} Prozentpunkte.`,
    [W("Abweichung", `|${T(p)} − 68| = ${T(Math.abs(p - 68))}`), W("Urteil", wantYes ? "Höchstens 8 Prozentpunkte: Die Regel ist näherungsweise erfüllt." : "Mehr als 8 Prozentpunkte: Die Regel ist hier nicht erfüllt.")]);
  return { context: `r68-3-${ctx.key}`, steps: [s1, s2, s3, s4] };
}

// ===========================================================================
// streu-beurteilen
// ===========================================================================

const UNITS = ["kg", "cm", "min", "g", "m", "s", "l", "km"];
const beurteilen = block("streu-beurteilen", (level, rng) => {
  if (level === 1) {
    const u = pick(rng, UNITS);
    const mean0 = randInt(rng, 3, 12), v = pick(rng, [4, 9, 16, 25]);
    const info = P(`Bei einer Messreihe ist der Mittelwert ${T(mean0)} ${u} und die Varianz ${T(v)}.`);
    const opts = (good: string, extra: Opt[]) => pickOne(rng, good, extra);
    const s1 = S("Welche Einheit hat die Varianz?", [info, opts(`${u}²`, [
      { text: u, msg: "Die Abweichungen werden quadriert – das gilt auch für die Einheit.", why: "Quadrieren wirkt auch auf die Einheit der Werte.", tag: "Einheit vergessen zu quadrieren", rule: "Einheit der Varianz = (Einheit der Werte)²" },
      { text: "keine Einheit", msg: "Die Einheit fällt nicht weg.", why: "Die Varianz hat die quadrierte Einheit der Werte.", tag: "Einheit verloren" },
      { text: "Prozent", msg: "Prozent ist keine Einheit der Messwerte.", why: "Die Varianz hat die quadrierte Einheit der Werte.", tag: "Prozent" },
    ])], `Die Werte haben die Einheit ${u}, die Varianz ist ${T(v)}. Welche Einheit muss sie dann haben?`, `$\\text{${u}}^{2}$`, [W("Quadrieren", `Die Abweichungen haben die Einheit ${u}; sie werden quadriert.`), W("Einheit", `Die Varianz hat die Einheit $\\text{${u}}^{2}$.`)]);
    const s2 = S("Welche Einheit hat die Standardabweichung?", [info, opts(u, [
      { text: `${u}²`, msg: "Die Wurzel macht das Quadrieren rückgängig.", why: "Die Standardabweichung ist die Wurzel der Varianz.", tag: "Wurzel vergessen" },
      { text: "keine Einheit", msg: "Die Einheit bleibt erhalten.", why: "Die Standardabweichung hat dieselbe Einheit wie die Werte.", tag: "Einheit verloren" },
      { text: "Prozent", msg: "Prozent ist keine Einheit der Messwerte.", why: "Die Standardabweichung hat dieselbe Einheit wie die Werte.", tag: "Prozent" },
    ])], `Die Varianz hat die Einheit ${u}². Welche Einheit bekommt die Standardabweichung?`, u, [W("Wurzel", "Die Standardabweichung ist die Wurzel der Varianz."), W("Einheit", `Sie hat dieselbe Einheit wie die Werte: ${u}.`)]);
    return { context: `einheit-${u}`, steps: [s1, s2] };
  }
  if (level === 2) {
    const sc = pick(rng, [
      { key: "abfuell", t: (soll: number) => `Zwei Abfüllmaschinen sollen Packungen mit ${T(soll)} g füllen. Bei beiden liegt der Mittelwert bei ${T(soll)} g.`, u: "g", soll: [250, 500, 1000], ss: [1, 2, 3, 4, 6, 8, 9] },
      { key: "dreh", t: (soll: number) => `Zwei Drehbänke sollen Bolzen der Länge ${T(soll)} mm fertigen. Bei beiden liegt der Mittelwert bei ${T(soll)} mm.`, u: "mm", soll: [40, 60, 80], ss: [0.1, 0.2, 0.3, 0.4, 0.6, 0.8, 0.9] },
      { key: "thermo", t: (soll: number) => `Zwei Thermostate sollen ${T(soll)} °C halten. Bei beiden liegt der Mittelwert bei ${T(soll)} °C.`, u: "°C", soll: [20, 37, 60], ss: [0.2, 0.3, 0.5, 0.6, 1, 1.5, 2] },
      { key: "brief", t: (soll: number) => `Zwei Waagen werden mit einem Prüfgewicht von ${T(soll)} g getestet. Bei beiden liegt der Mittelwert bei ${T(soll)} g.`, u: "g", soll: [100, 200, 500], ss: [0.5, 1, 1.5, 2, 3, 4] },
      { key: "zug", t: (soll: number) => `Zwei Bahnlinien sollen ${T(soll)} Minuten brauchen. Bei beiden liegt die mittlere Fahrzeit bei ${T(soll)} Minuten.`, u: "min", soll: [25, 40, 55], ss: [1, 2, 3, 4, 5, 6] },
      { key: "akku", t: (soll: number) => `Zwei Akkus sollen ${T(soll)} Stunden halten. Bei beiden liegt die mittlere Laufzeit bei ${T(soll)} Stunden.`, u: "h", soll: [8, 10, 12], ss: [0.2, 0.3, 0.5, 0.8, 1, 1.5] },
    ]);
    const soll = pick(rng, sc.soll);
    const [sa, sb] = retry(() => { const i = randInt(rng, 0, sc.ss.length - 2), j = randInt(rng, i + 1, sc.ss.length - 1); return sc.ss[j] / sc.ss[i] >= 2 ? [sc.ss[i], sc.ss[j]] : null; });
    const swap = rng() < 0.5;
    const sA = swap ? sb : sa, sB = swap ? sa : sb;
    const intro = [P(sc.t(soll)), P(`Standardabweichung Gerät A: ${T(sA)} ${sc.u}; Gerät B: ${T(sB)} ${sc.u}.`)];
    const labs = ["Gerät A", "Gerät B"];
    const better = sA < sB ? 0 : 1;
    const s1 = S("Welches Gerät arbeitet zuverlässiger?", [...intro, fixedOne(labs, better, { [labs[1 - better]]: { msg: "Vergleiche die Standardabweichungen.", why: "Eine größere Standardabweichung heißt: Die Werte liegen im Schnitt weiter vom Sollwert entfernt.", tag: "größere Streuung bevorzugt" } })],
      `Gerät A hat s = ${T(sA)} ${sc.u}, Gerät B s = ${T(sB)} ${sc.u}. Bei welchem streuen die Werte weniger?`, `${labs[better]}: s = ${T(Math.min(sA, sB))} ${sc.u}`, [W("Vergleich", `sA = ${T(sA)}, sB = ${T(sB)}.`), W("Urteil", "Die kleinere Standardabweichung bedeutet zuverlässigere Werte.")]);
    const bt = labs[better], wt = labs[1 - better];
    const good = pick(rng, [`${bt} hat die kleinere Standardabweichung und streut daher weniger.`, `Bei ${bt} liegen die Werte näher am Sollwert als bei ${wt}.`, `${bt} ist genauer, weil seine Standardabweichung kleiner ist.`]);
    const pool: Opt[] = [
      { text: "Beide haben denselben Mittelwert, also arbeiten sie gleich genau.", msg: "Der Mittelwert sagt nichts über die Streuung.", why: "Gleiche Mittelwerte können ganz verschieden streuen.", tag: "nur Mittelwert" },
      { text: `${wt} hat die größere Standardabweichung und ist deshalb genauer.`, msg: "Große Streuung heißt: starke Abweichungen.", why: "Die Standardabweichung misst die Abweichung vom Mittelwert.", tag: "falsch gedeutet" },
      { text: `${wt} ist genauer, weil seine Werte stärker um den Sollwert streuen.`, msg: "Starke Streuung heißt: weniger genau.", why: "Die Standardabweichung misst, wie weit die Werte vom Mittelwert entfernt liegen.", tag: "falsch gedeutet" },
      { text: "Die Standardabweichung zählt nur, wenn die Mittelwerte verschieden sind.", msg: "Sie ist hier das entscheidende Kennmaß.", why: "Bei gleichem Mittelwert zeigt sie, wie genau die Geräte arbeiten.", tag: "zu pauschal" },
      { text: `${bt} hat die größere Standardabweichung, also ist es ungenauer als ${wt}.`, msg: "Prüfe, welche Standardabweichung die kleinere ist.", why: "Die kleinere Standardabweichung gehört zum genaueren Gerät.", tag: "Zahlen vertauscht" },
      { text: "Man kann nichts sagen, weil die Mittelwerte gleich sind.", msg: "Gerade dann hilft die Standardabweichung.", why: "Sie zeigt, wie stark die Werte um den Mittelwert streuen.", tag: "zu vorsichtig" },
    ];
    const s2 = S("Wähle die passende Begründung.", [...intro, pickOne(rng, good, pool)], `Vergleiche ${T(sA)} ${sc.u} mit ${T(sB)} ${sc.u}. Was sagt die kleinere Standardabweichung über die Genauigkeit?`, good, [W("Begründung", good), W("Merke", "Beim selben Mittelwert entscheidet die Streuung über die Zuverlässigkeit.")]);
    return { context: `beurt2-${sc.key}`, steps: [s1, s2] };
  }
  // Stufe 3: Spannweite nicht aussagekräftig
  const ctx = pick(rng, DC.filter((c) => ["sprung", "punkte", "schulweg", "warte", "puls"].includes(c.key)));
  const r = retry(() => {
    const base = randInt(rng, ctx.lo, ctx.hi - 14);
    const R = randInt(rng, 10, 14);
    const mid = () => Array.from({ length: 3 }, () => base + randInt(rng, 1, R - 1));
    const A = [base, base + R, ...mid()], B = [base, base + R, ...mid()];
    const sA = Math.sqrt(sq2(A.map((x) => x - mean(A))) / 5), sB = Math.sqrt(sq2(B.map((x) => x - mean(B))) / 5);
    if (Math.max(sA, sB) / Math.min(sA, sB) < 1.3 || Math.abs(sA - sB) < 1.2) return null;
    return { A: shuffle(rng, A), B: shuffle(rng, B), sA: Math.round(sA * 10) / 10, sB: Math.round(sB * 10) / 10, R };
  });
  const { A, B, sA, sB, R } = r;
  const labs = ["Serie A", "Serie B"];
  const better = sA < sB ? 0 : 1;
  const intro = [P(`Zwei Serien mit je fünf Werten (${ctx.unit}):`), P("Serie A: ", { bold: lst(A) }), P("Serie B: ", { bold: lst(B) }), P(`Die Standardabweichungen (auf Zehntel gerundet): sA = ${T(sA)} und sB = ${T(sB)}.`)];
  const s1 = { ...S("Bestimme die Spannweiten beider Serien.", [...intro, P("Serie A: ", G(R, { unit: ctx.unit, wrong: [{ v: Math.max(...A), msg: "Das ist der größte Wert.", why: "Die Spannweite ist größter minus kleinster Wert.", tag: "größter Wert" }] }), "   Serie B: ", G(R, { unit: ctx.unit, wrong: [{ v: Math.max(...B), msg: "Das ist der größte Wert.", why: "Die Spannweite ist größter minus kleinster Wert.", tag: "größter Wert" }] }))],
    `Die Spannweite ist der größte minus der kleinste Wert. Suche in Serie A zuerst den größten und den kleinsten Wert.`, `Beide Serien: ${T(R)} ${ctx.unit}.`, [W("Serie A", "Größter minus kleinster Wert.", `${T(Math.max(...A))} − ${T(Math.min(...A))} = ${T(R)}`), W("Serie B", "Ebenso.", `${T(Math.max(...B))} − ${T(Math.min(...B))} = ${T(R)}`)]),
    hintRetry: `In Serie A ist der größte Wert ${T(Math.max(...A))} und der kleinste ${T(Math.min(...A))}. Ziehe den kleinsten vom größten ab und suche dann in Serie B die beiden Werte selbst.` };
  const s2 = S("Welche Serie ist gleichmäßiger?", [...intro, fixedOne([...labs, "Das lässt sich nicht sagen."], better, {
    [labs[1 - better]]: { msg: "Vergleiche die Standardabweichungen.", why: "Die kleinere Standardabweichung bedeutet, dass die Werte näher am Mittel liegen.", tag: "größere Streuung bevorzugt" },
    "Das lässt sich nicht sagen.": { msg: "Die Spannweite ist gleich, aber es gibt noch die Standardabweichung.", why: "Sie berücksichtigt alle Werte.", tag: "zu schnell aufgegeben" },
  })], `sA = ${T(sA)}, sB = ${T(sB)}: Wie unterscheiden sich die beiden Werte?`, `${labs[better]}: s = ${T(Math.min(sA, sB))}.`, [W("Spannweite", "Sie ist bei beiden gleich."), W("Standardabweichung", `sA = ${T(sA)}, sB = ${T(sB)}: ${labs[better]} ist kleiner.`)]);
  const good = "Gleiche Spannweite, aber andere Streuung: Die Standardabweichung nutzt alle Werte.";
  const s3 = S("Was zeigt dieses Beispiel?", [pickOne(rng, good, [
    { text: "Die Spannweite ist das beste Streumaß, weil sie am leichtesten zu berechnen ist.", msg: "Leicht ist nicht automatisch aussagekräftig.", why: "Die Spannweite nutzt nur zwei Werte.", tag: "Spannweite bevorzugt" },
    { text: "Gleiche Spannweite bedeutet gleiche Streuung.", msg: "Das stimmt hier nicht.", why: "Die Standardabweichungen unterscheiden sich deutlich.", tag: "Schluss von der Spannweite" },
    { text: "Die Standardabweichung ist nur dann sinnvoll, wenn die Spannweiten verschieden sind.", msg: "Gerade bei gleicher Spannweite hilft sie.", why: "Sie berücksichtigt alle Werte.", tag: "falsche Bedingung" },
  ])], `Beide Serien haben je 5 Werte in ${ctx.unit} und dieselbe Spannweite. Worin unterscheiden sie sich dann noch?`, good, [W("Spannweite", "Sie hängt nur vom größten und kleinsten Wert ab."), W("Standardabweichung", "Sie berücksichtigt alle Werte und unterscheidet die Serien.")]);
  return { context: `beurt3-${ctx.key}`, steps: [s1, s2, s3] };
});

export const streuBlocks: BlockDef[] = [abweichungen, varianzUrliste, varianzTabelle, vergleichen, aenderung, regel68, beurteilen];
void sortContent; void f1; void tbl;
