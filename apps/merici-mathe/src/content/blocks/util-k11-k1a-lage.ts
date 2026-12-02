// Klasse 11 · 1.2 Lagemaße: Median, Mittelwert und Median aus Tabellen, Lagemaß wählen, Ausreißer, Wert mit Bedingung.
import type { BlockDef, Content, Inline } from "../types";
import { sortContent } from "./util-k1a";
import {
  DATA, DEC, FREQ, G, decimalsAtMost, f1, P, S, W, block, clean, counts, dataCtx, distinctVals, fixedOne, fmt, lst, mean, median, pick, pickMany, pickOne, randInt, retry, sample, shuffle, sorted, sum, tbl,
  type DataCtx, type Draft, type FreqCtx, type Opt,
} from "./util-k11-k1a";

const T = (x: number) => fmt(x);
const lstAll = lst;
const tab = (heads: string[], rows: Inline[][][]): Content => tbl(heads.map((h) => [h]), rows);
/** „a, b, c“ für Rechenwege */
const plus = (v: readonly number[]) => v.map(T).join(" + ");

// ===========================================================================
// lagemass-median
// ===========================================================================

function sortStep(rng: () => number, vals: number[], fm: (x: number) => string): { content: Content } {
  const items = vals.map((v) => ({ text: fm(v), key: v }));
  const c = sortContent(rng, items, true);
  if (c.t === "sort") {
    const rev = [...c.answer].reverse();
    c.mistakes = [{ order: rev, message: "Die Liste soll mit dem kleinsten Wert beginnen.", why: "Geordnet wird von klein nach groß.", tag: "falsche Richtung" }];
  }
  return { content: c };
}

const medianBlock = block("lagemass-median", (level, rng) => {
  if (level === 1) {
    const n = pick(rng, [5, 7]);
    const ctx = dataCtx(rng, { noNeg: true });
    const vals = sorted(distinctVals(rng, n, ctx.lo, ctx.hi, n * 3));
    const pos = (n + 1) / 2, med = vals[pos - 1];
    const listLine = P(`${ctx.lead} `, { bold: lst(vals) });
    const s1 = S("Wie viele Werte hat die Liste?", [listLine, P("n = ", G(n, { wrong: [{ v: n - 1, msg: "Zähle noch einmal alle Werte.", why: "Jeder Wert der Liste zählt mit.", tag: "verzählt" }, { v: n + 1, msg: "Zähle noch einmal alle Werte.", why: "Jeder Wert der Liste zählt mit.", tag: "verzählt" }] }))],
      `Die Liste beginnt bei ${T(vals[0])} und endet bei ${T(vals[n - 1])}. Zähle alle Werte der Liste, auch den ersten und den letzten, genau einmal.`, `n = ${n}.`, [W("Zählen", "Zähle alle Werte der Liste.", `n = ${n}`), W("Kontrolle", "Die Liste ist schon nach Größe geordnet.")]);
    const s2 = { ...S("Auf welchem Platz steht der Median?", [listLine, P("Platz ", G(pos, { wrong: [
      { v: n, msg: "Das ist die Anzahl, nicht der Platz.", why: "Der Median steht in der Mitte der geordneten Liste.", tag: "Anzahl statt Platz", rule: "Platz des Medians bei ungeradem n: (n + 1) : 2" },
      { v: pos - 1, msg: "Zähle von vorn bis zum mittleren Wert: Wie viele Werte stehen links, wie viele rechts?", why: "Links und rechts vom Median stehen gleich viele Werte.", tag: "ein Platz daneben" },
      { v: pos + 1, msg: "Zähle von vorn bis zum mittleren Wert: Wie viele Werte stehen links, wie viele rechts?", why: "Links und rechts vom Median stehen gleich viele Werte.", tag: "ein Platz daneben" },
    ] }))],
      `Zähle von ${T(vals[0])} und ${T(vals[n - 1])} gleich viele Schritte zur Mitte. Wie viele sind es je Seite?`, `Platz (${n} + 1) : 2 = ${pos}.`,
      [W("Mitte finden", "Bei ungerader Anzahl steht der Median genau in der Mitte.", `(${n} + 1) : 2 = ${pos}`), W("Kontrolle", `Links stehen ${pos - 1} Werte, rechts ${pos - 1} Werte.`)]),
      hintRetry: `Links und rechts vom Median stehen je ${(n - 1) / 2} Werte. Der Median ist der nächste Platz.` };
    const s3 = { ...S("Gib den Median an.", [listLine, P("Median = ", G(med, { unit: ctx.unit, wrong: [
      { v: pos, msg: "Das ist der Platz, nicht der Wert.", why: "Gesucht ist der Wert, der auf diesem Platz steht.", tag: "Platz statt Wert" },
      { v: mean(vals), msg: "Das ist das Mittel, nicht der Median.", why: "Der Median ist ein Wert aus der Mitte der geordneten Liste.", tag: "Mittelwert" },
    ] }))],
      `Gehe von ${T(vals[0])} und ${T(vals[n - 1])} gleich viele Schritte zur Mitte. Welcher Wert steht dort?`, `Der ${pos}. Wert ist ${T(med)}.`,
      [W("Wert ablesen", `Zähle bis zum ${pos}. Platz.`, `Platz ${pos}: ${T(med)}`), W("Median", "Der Median ist der mittlere Wert der geordneten Liste.", `Median = ${T(med)}`)]),
      hintRetry: `Der Median steht auf Platz ${pos}. Zähle in der Liste von ${T(vals[0])} aus ${pos} Werte ab.` };
    return { context: `median-${ctx.key}`, steps: [s1, s2, s3] };
  }
  const isL3 = level === 3;
  const n = isL3 ? randInt(rng, 9, 12) : pick(rng, [6, 8, 10]);
  const ctx: DataCtx = isL3 ? (rng() < 0.45 ? dataCtx(rng, { neg: true }) : pick(rng, DEC)) : dataCtx(rng, { noNeg: true });
  const span = n * (isL3 && ctx.dec ? 3 : 2) + 2;
  let vals = distinctVals(rng, n, ctx.lo, ctx.hi, span, !!ctx.dec);
  if (isL3 && ctx.neg) for (let t = 0; t < 50 && Math.max(...vals) <= 0; t++) vals = distinctVals(rng, n, ctx.lo, ctx.hi, span, false);
  const sv = sorted(vals), med = median(vals);
  const dc = !!ctx.dec;
  const Tm = (x: number) => (dc ? f1(x) : fmt(x));
  const lstm = (v: readonly number[]) => lstAll(v, dc);
  const listLine = P(`${pick(rng, ctx.intros)(n)} `, { bold: lstm(vals) });
  const s1 = { ...S("Ordne die Werte der Größe nach.", [listLine, sortStep(rng, vals, Tm).content], `Vergleiche zwei Werte, etwa ${Tm(vals[0])} und ${Tm(vals[1])}. Welcher ist kleiner?`, `Geordnet: ${lstm(sv)}`,
    [W("Kleinsten Wert suchen", "Suche den kleinsten Wert und lege ihn zuerst.", `kleinster Wert: ${Tm(sv[0])}`), W("Weiter ordnen", "Ordne so alle Werte.", lstm(sv))]),
    hintRetry: `Beginne mit dem kleinsten Wert ${Tm(sv[0])}. Er gehört nach links, danach kommen die größeren.` };
  const ordered = P("Geordnet: ", { bold: lstm(sv) });
  let s2: ReturnType<typeof S>;
  if (n % 2 === 0) {
    const a = sv[n / 2 - 1], b = sv[n / 2];
    s2 = { ...S("Gib den Median an.", [ordered, P("Median = ", G(med, { unit: ctx.unit, wrong: [
      { v: a, msg: "Bei gerader Anzahl gibt es zwei mittlere Werte.", why: "Der Median ist der Mittelwert der beiden mittleren Werte.", tag: "nur ein mittlerer Wert", rule: "Gerade Anzahl: Median = Mittel der beiden mittleren Werte." },
      { v: b, msg: "Bei gerader Anzahl gibt es zwei mittlere Werte.", why: "Der Median ist der Mittelwert der beiden mittleren Werte.", tag: "nur ein mittlerer Wert", rule: "Gerade Anzahl: Median = Mittel der beiden mittleren Werte." },
      { v: mean(vals), msg: "Das ist das Mittel aller Werte, nicht der Median.", why: "Der Median hängt nur von den mittleren Werten ab.", tag: "Mittelwert" },
      { v: clean((vals[n / 2 - 1] + vals[n / 2]) / 2), msg: "Die Liste war nicht geordnet, als du die Mitte gewählt hast.", why: "Die Mitte der ungeordneten Liste ist nicht der Median.", tag: "ungeordnet", short: "Ordne zuerst, dann suche die Mitte." },
    ] }))],
      `Zähle von ${Tm(sv[0])} und ${Tm(sv[n - 1])} gleich viele Schritte zur Mitte. Welche zwei Werte stehen dort?`, `Mittlere Werte ${Tm(a)} und ${Tm(b)}: (${Tm(a)} + ${Tm(b)}) : 2 = ${fmt(med)}`,
      [W("Mitte finden", `Bei ${n} Werten stehen die Werte auf Platz ${n / 2} und ${n / 2 + 1} in der Mitte.`, `${Tm(a)} und ${Tm(b)}`), W("Mitteln", "Der Median ist der Mittelwert dieser beiden Werte.", `(${Tm(a)} + ${Tm(b)}) : 2 = ${fmt(med)}`)]),
      hintRetry: `Die Liste hat ${n} Werte, also liegen die Plätze ${n / 2} und ${n / 2 + 1} in der Mitte. Lies dort ${Tm(a)} und ${Tm(b)} ab.` };
  } else {
    const pos = (n + 1) / 2;
    s2 = { ...S("Gib den Median an.", [ordered, P("Median = ", G(med, { unit: ctx.unit, wrong: [
      { v: sv[pos - 2], msg: "Zähle von beiden Seiten: Links und rechts vom Median stehen gleich viele Werte.", why: "Die Mitte liegt einen Platz daneben.", tag: "ein Platz daneben" },
      { v: sv[pos], msg: "Zähle von beiden Seiten: Links und rechts vom Median stehen gleich viele Werte.", why: "Die Mitte liegt einen Platz daneben.", tag: "ein Platz daneben" },
      { v: mean(vals), msg: "Das ist das Mittel aller Werte, nicht der Median.", why: "Der Median ist der mittlere Wert der geordneten Liste.", tag: "Mittelwert" },
    ] }))],
      `Zähle von ${Tm(sv[0])} und ${Tm(sv[n - 1])} bis zur Mitte. Wie viele Werte bleiben links und rechts?`, `Median = ${Tm(med)} (Platz ${pos}).`,
      [W("Platz bestimmen", `Bei ${n} Werten steht der Median auf Platz (${n} + 1) : 2 = ${pos}.`), W("Wert ablesen", `Der ${pos}. Wert der geordneten Liste ist ${Tm(med)}.`)]),
      hintRetry: `Bei ${n} Werten steht der Median auf Platz ${pos}. Zähle von ${Tm(sv[0])} aus bis dorthin.` };
  }
  if (isL3) {
    const big = sv[sv.length - 1];
    const s3 = S("Was passiert mit Median und Mittelwert, wenn der größte Wert verzehnfacht wird?", [P("Geordnet: ", { bold: lstm(sv) }), P(`Der größte Wert ${Tm(big)} wird zu ${Tm(big * 10)}.`), pickOne(rng, "Der Median bleibt gleich, der Mittelwert steigt.", [
      { text: "Beide werden größer.", msg: "Der Median hängt nur von der Mitte der Liste ab.", why: "Der größte Wert liegt weit außerhalb der Mitte; die mittleren Werte bleiben.", tag: "Median mitgedacht" },
      { text: "Beide bleiben gleich.", msg: "Der Mittelwert nutzt alle Werte, auch den größten.", why: "Ein größerer Wert erhöht die Summe und damit den Mittelwert.", tag: "Mittelwert übersehen" },
      { text: "Der Median steigt, der Mittelwert bleibt gleich.", msg: "Prüfe, welches Lagemaß den größten Wert benutzt.", why: "Nur der Mittelwert summiert alle Werte.", tag: "vertauscht" },
    ], 4)], `Der größte Wert ${Tm(big)} wird verzehnfacht. Welches Lagemaß ändert sich dadurch?`, "Der Median bleibt in der Mitte; der Mittelwert wächst mit jedem größeren Wert.",
      [W("Median", "Der größte Wert gehört nicht zu den mittleren Werten.", `Median bleibt ${Tm(med)}.`), W("Mittelwert", "Der größte Wert geht in die Summe ein.", `Mittelwert steigt: (${plus(sv)}) : ${n} wird größer.`)]);
    return { context: `median-${ctx.key}`, steps: [s1, s2, s3] };
  }
  return { context: `median-${ctx.key}`, steps: [s1, s2] };
});

// ===========================================================================
// Hilfen für Häufigkeitstabellen mit numerischen Ausprägungen
// ===========================================================================

const NOTE6: FreqCtx = { key: "note6", intro: "Noten einer Klausur", head: "Note", labels: ["1", "2", "3", "4", "5", "6"], values: [1, 2, 3, 4, 5, 6], weights: [1, 4, 6, 5, 3, 1], unit: "Kinder" };
const NUMERIC = [...FREQ.filter((f) => f.values), NOTE6];

/** Ausprägungen eines Kontexts (ab Start, k Stück) */
function window(f: FreqCtx, k: number, rng: () => number): { xs: number[]; w: number[] } {
  const total = f.values!.length;
  const start = k >= total ? 0 : Math.floor(rng() * (total - k + 1));
  return { xs: f.values!.slice(start, start + k), w: f.weights.slice(start, start + k) };
}

// ===========================================================================
// lagemass-mittel-tabelle
// ===========================================================================

const mittelTab = block("lagemass-mittel-tabelle", (level, rng) => {
  if (level === 1) {
    const f = pick(rng, NUMERIC.filter((x) => x.values!.length >= 4));
    const { xs, w } = window(f, 4, rng);
    const n = 20;
    const c = counts(rng, n, w, (x) => Math.max(...x) <= 10);
    const prod = xs.map((x, i) => x * c[i]);
    const total = sum(prod);
    const mu = clean(total / n);
    const rowsGap: Inline[][][] = xs.map((x, i) => [[T(x)], [T(c[i])], [G(prod[i], { wrong: [
      { v: x + c[i], msg: "Hier wird multipliziert, nicht addiert.", why: "Jede Ausprägung zählt so oft, wie sie vorkommt: Ausprägung mal Anzahl.", tag: "addiert" },
      { v: x, msg: "Das ist nur die Ausprägung.", why: "Sie kommt mehrmals vor – multipliziere mit der Anzahl.", tag: "Anzahl vergessen" },
    ] })]]);
    const rowsDone: Inline[][][] = xs.map((x, i) => [[T(x)], [T(c[i])], [T(prod[i])]]);
    const head = [f.head + " xᵢ", "Anzahl aᵢ", "xᵢ · aᵢ"];
    const s1 = { ...S("Berechne die Produkte xᵢ · aᵢ.", [P(`${f.intro}: ${n} ${f.unit}`), tab(head, rowsGap)], `Die Ausprägung ${T(xs[0])} kommt ${T(c[0])} Mal vor. Womit wird sie gewichtet?`, xs.map((x, i) => `${T(x)} · ${T(c[i])} = ${T(prod[i])}`).join("; "),
      [W("Gewichten", "Jede Ausprägung zählt so oft, wie sie vorkommt.", `${T(xs[0])} · ${T(c[0])} = ${T(prod[0])}`), W("Alle Zeilen", "Rechne so in jeder Zeile.", xs.map((x, i) => `${T(x)} · ${T(c[i])} = ${T(prod[i])}`).join("; "))]),
      hintRetry: `Multipliziere in jeder Zeile die Ausprägung mit ihrer Anzahl, zuerst ${T(xs[0])} · ${T(c[0])}.` };
    const s2 = { ...S("Berechne die Summe aller Werte.", [tab(head, rowsDone), P("Summe = ", G(total, { wrong: [{ v: sum(xs), msg: "Hier fehlt die Gewichtung mit der Anzahl.", why: "Addiere die Produkte, nicht die Ausprägungen.", tag: "ohne Gewichtung" }, { v: sum(c), msg: "Das ist n, nicht die Summe der Werte.", why: "Addiere die Produkte xᵢ · aᵢ.", tag: "n statt Summe" }] }))],
      `Addiere die Werte der dritten Spalte, zum Beispiel ${T(prod[0])} und ${T(prod[1])}.`, `Summe = ${plus(prod)} = ${T(total)}.`, [W("Addieren", "Addiere alle Produkte.", `${plus(prod)} = ${T(total)}`), W("Bedeutung", `Das ist die Summe aller ${n} Einzelwerte.`)]),
      hintRetry: `Das erste Produkt ist ${T(prod[0])}. Dazu kommen die Produkte der übrigen Zeilen.` };
    const s3 = S("Berechne den Mittelwert.", [P(`Summe = ${T(total)}, n = ${n}`), P("x̄ = ", G(mu, { wrong: [
      { v: clean(sum(xs) / xs.length), msg: "Hier wurde nicht gewichtet.", why: "Jeder Wert zählt so oft, wie er vorkommt.", tag: "ungewichtet", rule: "Mittelwert = Summe aller Werte : n" },
      { v: clean(total / xs.length), msg: "Durch die Anzahl der Zeilen geteilt.", why: "Es wird durch n geteilt, nicht durch die Anzahl der Ausprägungen.", tag: "falscher Nenner" },
    ] }))],
      `Die Summe aller ${n} Einzelwerte ist ${T(total)}. Durch welche Zahl teilst du sie?`, `x̄ = ${T(total)} : ${n} = ${T(mu)}.`, [W("Formel", "Mittelwert = Summe aller Werte : n.", `${T(total)} : ${n}`), W("Ergebnis", "Das Ergebnis muss zwischen kleinster und größter Ausprägung liegen.", `x̄ = ${T(mu)}`)]);
    return { context: `mittel-tab-${f.key}`, steps: [s1, s2, s3] };
  }
  if (level === 2) {
    const f = pick(rng, NUMERIC.filter((x) => x.values!.length === 6));
    const xs = f.values!;
    const n = pick(rng, [20, 50]);
    const c = counts(rng, n, f.weights, (x) => Math.max(...x) <= n * 0.4);
    const h = c.map((v) => clean(v / n));
    const prod = xs.map((x, i) => clean(x * h[i]));
    const mu = clean(sum(prod));
    const head = [f.head + " xᵢ", "rel. Häufigkeit hᵢ", "xᵢ · hᵢ"];
    const rowsGap: Inline[][][] = xs.map((x, i) => [[T(x)], [T(h[i])], [G(prod[i], { decimal: true, wrong: [
      { v: x, msg: "Der Anteil hᵢ fehlt im Produkt.", why: "Jede Ausprägung wird mit ihrem Anteil gewichtet: xᵢ · hᵢ.", tag: "Anteil vergessen" },
    ] })]]);
    const rowsDone: Inline[][][] = xs.map((x, i) => [[T(x)], [T(h[i])], [T(prod[i])]]);
    const s1 = { ...S("Berechne die Produkte xᵢ · hᵢ.", [P(`${f.intro}: relative Häufigkeiten`), tab(head, rowsGap)], `Nimm die Zeile mit ${T(xs[0])}. Mit welchem Anteil ${T(h[0])} musst du sie multiplizieren?`, xs.map((x, i) => `${T(x)} · ${T(h[i])} = ${T(prod[i])}`).join("; "),
      [W("Gewichten", "Multipliziere jede Ausprägung mit ihrer relativen Häufigkeit.", `${T(xs[0])} · ${T(h[0])} = ${T(prod[0])}`), W("Alle Zeilen", "Rechne so in jeder Zeile.", xs.map((x, i) => `${T(x)} · ${T(h[i])} = ${T(prod[i])}`).join("; "))]),
      hintRetry: `Multipliziere ${T(xs[0])} mit dem Anteil ${T(h[0])}. Danach kommt die nächste Zeile mit ihrem Anteil.` };
    const s2 = { ...S("Berechne den Mittelwert.", [tab(head, rowsDone), P("x̄ = ", G(mu, { decimal: true, wrong: [
      { v: clean(sum(xs) / xs.length), msg: "Hier wurde nicht gewichtet.", why: "Jede Ausprägung zählt mit ihrem Anteil.", tag: "ungewichtet" },
      { v: clean(mu / xs.length), msg: "Hier wurde noch einmal geteilt.", why: "Die Produkte xᵢ · hᵢ ergeben addiert schon den Mittelwert; eine weitere Division ist nicht nötig.", tag: "noch einmal geteilt", rule: "Mittelwert = Σ xᵢ · hᵢ" },
    ] }))],
      `Addiere die Produkte, etwa ${T(prod[0])} und ${T(prod[1])}. Ist danach noch eine Division nötig?`, `x̄ = ${plus(prod)} = ${T(mu)}.`, [W("Addieren", "Addiere alle Produkte.", `${plus(prod)} = ${T(mu)}`), W("Kontrolle", "Der Mittelwert liegt zwischen der kleinsten und der größten Ausprägung.")]),
      hintRetry: `Die Produkte ${plus(prod)} werden nur noch addiert.` };
    const s3 = { ...S("Warum muss der Mittelwert keine der Ausprägungen sein?", [P(`Ausprägungen: ${lst(xs)}   x̄ = ${T(mu)}`), pickOne(rng, "Jede Ausprägung zählt mit ihrem Anteil; der Mittelwert kann zwischen den Ausprägungen liegen.", [
      { text: "Weil der Mittelwert immer abgerundet wird.", msg: "Der Mittelwert wird nicht gerundet, er kann genau zwischen zwei Werten liegen.", why: "Rechnerisch entsteht er aus der gewichteten Summe.", tag: "gerundet" },
      { text: "Weil die Summe der relativen Häufigkeiten nicht 1 ist.", msg: "Die relativen Häufigkeiten ergeben zusammen 1.", why: "Die Gewichtung ist vollständig; trotzdem muss das Ergebnis keine Ausprägung sein.", tag: "falsche Summe" },
      { text: "Weil jede Ausprägung gleich oft vorkommt.", msg: "Die Ausprägungen kommen unterschiedlich oft vor.", why: "Gerade die unterschiedlichen Anteile verschieben den Mittelwert zwischen die Werte.", tag: "gleich oft" },
    ], 4)], `x̄ = ${T(mu)} liegt zwischen den Ausprägungen ${lst(xs)}. Wie entsteht ein Wert, der selbst nicht vorkommt?`, "Der Mittelwert ist ein rechnerischer Wert; er liegt zwischen den Ausprägungen, wenn die Anteile ihn dorthin ziehen.",
      [W("Gewichtung", "Jede Ausprägung geht mit ihrem Anteil ein.", plus(prod) + ` = ${T(mu)}`), W("Deutung", "Ein Wert zwischen den Ausprägungen kann kein in der Liste vorkommender Wert sein.")]),
      hintRetry: `Jede Ausprägung geht mit ihrem Anteil ein: ${T(xs[0])} mit ${T(h[0])}, ${T(xs[1])} mit ${T(h[1])}.` };
    return { context: `mittel-rel-${f.key}`, steps: [s1, s2, s3] };
  }
  // Stufe 3: fehlende relative Häufigkeit, Mittel gerundet
  const f = pick(rng, NUMERIC.filter((x) => x.values!.length >= 5));
  const { xs, w } = window(f, 5, rng);
  const n = 40;
  const c = counts(rng, n, w, (x) => Math.max(...x) <= 16 && !decimalsAtMost(clean(sum(x.map((v, i) => v * xs[i])) / n), 2));
  const h = c.map((v) => clean(v / n));
  const miss = randInt(rng, 0, xs.length - 1);
  const hMiss = clean(1 - sum(h.filter((_, i) => i !== miss)));
  const exact = clean(sum(xs.map((x, i) => x * h[i])));
  const head = [f.head + " xᵢ", "rel. Häufigkeit hᵢ"];
  const rows1: Inline[][][] = xs.map((x, i) => [[T(x)], i === miss ? [G(hMiss, { decimal: true, wrong: [{ v: c[miss], msg: "Das ist die Anzahl.", why: "Gesucht ist der Anteil; alle hᵢ ergeben zusammen 1.", tag: "Anzahl" }] })] : [T(h[i])]]);
  const rows2: Inline[][][] = xs.map((x, i) => [[T(x)], [T(h[i])]]);
  const s1 = { ...S("Ergänze die fehlende relative Häufigkeit.", [P(`${f.intro}`), tab(head, rows1)], `Ein bekannter Anteil ist ${T(h[(miss + 1) % h.length])}. Wie viel fehlt mit den übrigen bis zur Summe 1?`, `${T(hMiss)} = 1 − (${plus(h.filter((_, i) => i !== miss))})`,
    [W("Summe 1", "Alle relativen Häufigkeiten zusammen sind 1."), W("Fehlenden Wert bestimmen", "Subtrahiere die bekannten Häufigkeiten von 1.", `1 − ${T(clean(1 - hMiss))} = ${T(hMiss)}`)]),
    hintRetry: `Addiere zuerst die bekannten Anteile ${plus(h.filter((_, i) => i !== miss))}. Wie viel fehlt bis 1?` };
  const s2 = { ...S("Berechne den Mittelwert.", [tab(head, rows2), P("x̄ = ", G(exact, { round: 2, decimal: true, wrong: [
    { v: clean(sum(xs) / xs.length), msg: "Hier wurde nicht gewichtet.", why: "Jede Ausprägung zählt mit ihrem Anteil hᵢ.", tag: "ungewichtet", rule: "Mittelwert = Σ xᵢ · hᵢ" },
    { v: clean(exact / xs.length), msg: "Hier wurde noch einmal geteilt.", why: "Σ xᵢ · hᵢ ist schon der Mittelwert.", tag: "noch einmal geteilt" },
  ] }))],
    `Nimm den Anteil ${T(h[0])} aus der ersten Zeile. Womit multiplizierst du ihn?`, `x̄ = ${xs.map((x, i) => `${T(x)} · ${T(h[i])}`).join(" + ")} = ${T(exact)}`,
    [W("Gewichten", "Bilde die Produkte xᵢ · hᵢ.", xs.map((x, i) => `${T(x)} · ${T(h[i])} = ${T(clean(x * h[i]))}`).join("; ")), W("Addieren und runden", "Die Summe ist der Mittelwert; runde auf Hundertstel.", `x̄ = ${T(exact)} ≈ ${T(clean(Math.round(Number((exact * 100).toPrecision(12))) / 100))}`)]),
    hintRetry: `Bilde zuerst ${T(xs[0])} · ${T(h[0])}. Danach kommen die Produkte der anderen Zeilen dazu.` };
  return { context: `mittel-tab3-${f.key}`, steps: [s1, s2] };
});

// ===========================================================================
// lagemass-median-tabelle
// ===========================================================================

const medianTab = block("lagemass-median-tabelle", (level, rng) => {
  const f = pick(rng, NUMERIC.filter((x) => x.values!.length >= 5));
  const { xs, w } = window(f, 5, rng);
  if (level === 1) {
    const n = 21;
    const c = counts(rng, n, w, (x) => Math.max(...x) <= 10);
    const cum = c.map((_, i) => sum(c.slice(0, i + 1)));
    const pos = 11;
    const med = xs[cum.findIndex((v) => v >= pos)];
    const head = [f.head, "Anzahl", "kumuliert"];
    const rowsGap: Inline[][][] = xs.map((x, i) => [[T(x)], [T(c[i])], [G(cum[i], { wrong: [{ v: c[i], msg: "Hier stehen nur die Anzahlen der Zeile.", why: "Kumuliert heißt: alle bisherigen Anzahlen zusammen.", tag: "nicht addiert", rule: "kumuliert = Summe der Anzahlen bis zu dieser Zeile" }] })]]);
    const rowsDone: Inline[][][] = xs.map((x, i) => [[T(x)], [T(c[i])], [T(cum[i])]]);
    const s1 = { ...S("Ergänze die Spalte „kumuliert“.", [P(`${f.intro}: ${n} ${f.unit}`), tab(head, rowsGap)], `Addiere die Anzahlen der Reihe nach, beginnend mit ${T(c[0])} und ${T(c[1])}.`, cum.map(T).join(", "),
      [W("Erste Zeile", "Die erste Zeile übernimmst du.", `${T(cum[0])}`), W("Weiter addieren", "Addiere in jeder Zeile die neue Anzahl dazu.", cum.map(T).join(", "))]),
      hintRetry: `Die erste kumulierte Zahl ist ${T(c[0])}. In der zweiten Zeile kommen ${T(c[1])} dazu, also ${T(c[0])} + ${T(c[1])}.` };
    const s2 = { ...S("Auf welchem Platz steht der Median?", [tab(head, rowsDone), P("Platz ", G(pos, { wrong: [{ v: n, msg: "Das ist die Anzahl aller Werte.", why: "Der Median steht in der Mitte der geordneten Liste.", tag: "n statt Platz" }, { v: 10, msg: "Zähle noch einmal: Links und rechts des Medians stehen gleich viele Werte.", why: "Bei ungeradem n gilt (n + 1) : 2.", tag: "ein Platz daneben" }] }))],
      `Die kumulierte Spalte endet bei ${T(cum[cum.length - 1])}, nicht bei der Anzahl ${T(c[c.length - 1])} der letzten Zeile. Wie viele Werte stehen links und rechts vom mittleren Platz?`, `Platz (${n} + 1) : 2 = ${pos}.`, [W("Mitte", "Bei ungerader Anzahl steht der Median auf Platz (n + 1) : 2.", `(${n} + 1) : 2 = ${pos}`), W("Kontrolle", `Je ${pos - 1} Werte stehen links und rechts.`)]),
      hintRetry: `Bei ${n} Werten stehen links und rechts je ${(n - 1) / 2} Werte.` };
    const s3 = { ...S("Gib den Median an.", [tab(head, rowsDone), P(`Der ${pos}. Wert ist `, G(med, { wrong: [
      { v: xs[2], msg: "Das ist die mittlere Zeile der Tabelle, nicht der mittlere Wert.", why: "Der Median hängt von den Anzahlen ab: Suche den Platz in der kumulierten Spalte.", tag: "mittlere Zeile", next: "Suche in der Spalte „kumuliert“ den ersten Wert ≥ " + pos + "." },
      { v: cum.find((v) => v >= pos)!, msg: "Das ist die kumulierte Anzahl, nicht die Ausprägung.", why: "Gesucht ist die Ausprägung, in deren Zeile der Platz liegt.", tag: "Anzahl statt Ausprägung" },
    ] }))],
      `Die zweite Zeile zählt ${T(c[1])} Werte. Suche in „kumuliert“ den ersten Wert ab Platz ${pos}.`, `Kumuliert erreicht ${T(cum.find((v) => v >= pos)!)} den Platz ${pos}: Median = ${T(med)}.`,
      [W("Zeile finden", `Suche den ersten kumulierten Wert ≥ ${pos}.`, `${T(cum.find((v) => v >= pos)!)} ≥ ${pos}`), W("Ablesen", "Die Ausprägung dieser Zeile ist der Median.", `Median = ${T(med)}`)]),
      hintRetry: `Die kumulierten Werte beginnen mit ${T(cum[0])} und ${T(cum[1])}. Vergleiche sie mit Platz ${pos}.` };
    const s4 = { ...S("Warum entscheidet nicht die mittlere Zeile der Tabelle über den Median?", [pickOne(rng, "Weil die Ausprägungen unterschiedlich oft vorkommen: Die kumulierten Häufigkeiten zeigen, in welcher Zeile die Mitte liegt.", [
      { text: "Weil die Tabelle nicht der Größe nach geordnet ist.", msg: "Die Tabelle ist nach Ausprägungen geordnet.", why: "Entscheidend ist nicht die Reihenfolge, sondern wie viele Werte bis zu einer Zeile zusammenkommen.", tag: "Reihenfolge" },
      { text: "Weil der Median immer die größte Ausprägung ist.", msg: "Der Median liegt in der Mitte, nicht am Rand.", why: "Erst die kumulierten Häufigkeiten zeigen, wo die Mitte der Werte liegt.", tag: "Randwert" },
      { text: "Weil es bei 21 Werten keinen Median gibt.", msg: "Bei ungeradem n gibt es genau einen mittleren Wert.", why: "Der Median ist der 11. Wert der geordneten Liste.", tag: "kein Median" },
    ], 4)], `Vergleiche die mittlere Zeile mit der Spalte kumuliert: Wo überschreitet sie die Mitte der ${n} Werte?`, "Nicht die Zeilenmitte zählt, sondern der Platz in der geordneten Liste.",
      [W("Platz", `Der Median ist der ${pos}. Wert.`), W("Kumuliert", "Die kumulierte Spalte zeigt, bis zu welcher Ausprägung die ersten 11 Werte reichen.", `Kumuliert ≥ ${pos} ab der Zeile ${T(med)}.`)]),
      hintRetry: `Die kumulierte Spalte endet bei ${T(cum[cum.length - 1])}. Die erste Zeile zählt ${T(c[0])} Werte.` };
    return { context: `median-tab-${f.key}`, steps: [s1, s2, s3, s4] };
  }
  if (level === 2) {
    const n = pick(rng, [20, 30, 40]);
    const wantDiff = rng() < 0.5;
    const c = retry(() => {
      const x = counts(rng, n, w, (z) => Math.max(...z) <= n * 0.4);
      const cm = x.map((_, i) => sum(x.slice(0, i + 1)));
      const idxA = cm.findIndex((v) => v >= n / 2), idxB = cm.findIndex((v) => v >= n / 2 + 1);
      return (idxA !== idxB) === wantDiff ? x : null;
    });
    const cum = c.map((_, i) => sum(c.slice(0, i + 1)));
    const pa = n / 2, pb = n / 2 + 1;
    const a = xs[cum.findIndex((v) => v >= pa)], b = xs[cum.findIndex((v) => v >= pb)];
    const med = clean((a + b) / 2);
    const head = [f.head, "Anzahl", "kumuliert"];
    const rowsGap: Inline[][][] = xs.map((x, i) => [[T(x)], [T(c[i])], [G(cum[i], { wrong: [{ v: c[i], msg: "Hier stehen nur die Anzahlen der Zeile.", why: "Kumuliert heißt: alle bisherigen Anzahlen zusammen.", tag: "nicht addiert" }] })]]);
    const rowsDone: Inline[][][] = xs.map((x, i) => [[T(x)], [T(c[i])], [T(cum[i])]]);
    const s1 = { ...S("Ergänze die Spalte „kumuliert“.", [P(`${f.intro}: ${n} ${f.unit}`), tab(head, rowsGap)], `Addiere die Anzahlen der Reihe nach, beginnend mit ${T(c[0])} und ${T(c[1])}.`, cum.map(T).join(", "),
      [W("Addieren", "Addiere in jeder Zeile die neue Anzahl zur Summe davor.", cum.map(T).join(", ")), W("Kontrolle", `Die letzte Zahl muss n = ${n} sein.`)]),
      hintRetry: `Die erste kumulierte Zahl ist ${T(c[0])}. In der zweiten Zeile kommen ${T(c[1])} dazu, also ${T(c[0])} + ${T(c[1])}.` };
    const s2 = { ...S("Auf welchen Plätzen stehen die mittleren Werte?", [tab(head, rowsDone), P("Platz ", G(pa, { wrong: [{ v: n, msg: "Das ist die Anzahl aller Werte.", why: "Bei gerader Anzahl stehen zwei Werte in der Mitte.", tag: "n statt Platz" }, { v: pa - 1, msg: "Prüfe die Hälfte von n.", why: "Die beiden mittleren Plätze sind n : 2 und n : 2 + 1.", tag: "daneben" }] }), " und Platz ", G(pb, { wrong: [{ v: pa, msg: "Die beiden mittleren Plätze sind verschieden.", why: "Sie liegen direkt nebeneinander.", tag: "derselbe Platz" }, { v: n, msg: "Das ist die Anzahl aller Werte.", why: "Bei gerader Anzahl stehen zwei Werte in der Mitte.", tag: "n statt Platz" }] }))],
      `Die letzte kumulierte Anzahl ist ${T(cum[cum.length - 1])}. Welche zwei Plätze liegen in der Mitte?`, `Plätze ${pa} und ${pb}.`, [W("Hälfte", `n : 2 = ${n} : 2 = ${pa}`), W("Zwei Plätze", `Die mittleren Plätze sind ${pa} und ${pb}.`)]),
      hintRetry: `Teile ${n} zuerst durch 2. Der erste mittlere Platz ist das Ergebnis, der zweite folgt direkt danach.` };
    const s3 = { ...S("Gib den Median an.", [tab(head, rowsDone), P("Median = ", G(med, { wrong: [
      { v: a, msg: "Der Median ist der Mittelwert beider mittlerer Werte.", why: "Bei gerader Anzahl werden die Werte auf Platz " + pa + " und " + pb + " gemittelt.", tag: "nur ein Wert" },
      { v: b, msg: "Der Median ist der Mittelwert beider mittlerer Werte.", why: "Bei gerader Anzahl werden die Werte auf Platz " + pa + " und " + pb + " gemittelt.", tag: "nur ein Wert" },
      { v: xs[2], msg: "Das ist die mittlere Zeile der Tabelle.", why: "Der Median hängt von den Anzahlen ab.", tag: "mittlere Zeile" },
    ] }))],
      `Die letzte kumulierte Anzahl ist ${T(cum[cum.length - 1])}. Liegen die beiden mittleren Plätze in derselben Zeile?`, `(${T(a)} + ${T(b)}) : 2 = ${T(med)}`,
      [W("Werte ablesen", `Platz ${pa}: ${T(a)}; Platz ${pb}: ${T(b)}.`, "kumuliert: " + cum.map(T).join(", ")), W("Mitteln", "Der Median ist der Mittelwert der beiden Werte.", `(${T(a)} + ${T(b)}) : 2 = ${T(med)}`)]),
      hintRetry: `Lies die beiden mittleren Plätze in der Spalte „kumuliert“ ab: ${T(a)} und ${T(b)}.` };
    return { context: `median-tab2-${f.key}`, steps: [s1, s2, s3] };
  }
  // Stufe 3: relative Häufigkeiten
  const h = retry(() => {
    const x = counts(rng, 100, w, (z) => Math.max(...z) <= 50).map((v) => clean(v / 100));
    const cm = x.map((_, i) => clean(sum(x.slice(0, i + 1))));
    return cm.every((v) => Math.abs(v - 0.5) > 1e-9) ? x : null;
  });
  const cum = h.map((_, i) => clean(sum(h.slice(0, i + 1))));
  const idx = cum.findIndex((v) => v > 0.5);
  const med = xs[idx];
  const head = [f.head, "rel. Häufigkeit", "kumuliert"];
  const rowsGap: Inline[][][] = xs.map((x, i) => [[T(x)], [T(h[i])], [G(cum[i], { decimal: true, wrong: [{ v: h[i], msg: "Hier steht nur der Anteil der Zeile.", why: "Kumuliert heißt: alle bisherigen Anteile zusammen.", tag: "nicht addiert" }] })]]);
  const rowsDone: Inline[][][] = xs.map((x, i) => [[T(x)], [T(h[i])], [T(cum[i])]]);
  const s1 = { ...S("Ergänze die Spalte „kumuliert“.", [P(`${f.intro}: relative Häufigkeiten`), tab(head, rowsGap)], `Addiere die Anteile der Reihe nach, beginnend mit ${T(h[0])}.`, cum.map(T).join("; "),
    [W("Addieren", "Addiere in jeder Zeile den neuen Anteil zur Summe davor.", cum.map(T).join("; ")), W("Kontrolle", "Die letzte Zahl muss 1 sein.")]),
    hintRetry: `Die erste kumulierte Zahl ist ${T(h[0])}. In der zweiten Zeile kommen ${T(h[1])} dazu, also ${T(h[0])} + ${T(h[1])}.` };
  const s2 = { ...S("Gib den Median an.", [tab(head, rowsDone), P("Median = ", G(med, { wrong: [
    { v: xs[h.indexOf(Math.max(...h))], msg: "Das ist die häufigste Ausprägung (Modalwert).", why: "Der Median liegt dort, wo die kumulierten Anteile 0,5 überschreiten.", tag: "Modalwert" },
    { v: xs[2], msg: "Das ist die mittlere Zeile der Tabelle.", why: "Der Median hängt von den Anteilen ab.", tag: "mittlere Zeile" },
    { v: cum[idx], msg: "Das ist der kumulierte Anteil, nicht die Ausprägung.", why: "Gesucht ist die Ausprägung, in deren Zeile 0,5 überschritten wird.", tag: "Anteil statt Ausprägung" },
  ] }))],
    `Die Anteile gehören zu 100 Werten; der erste ist ${T(h[0])}. Suche die Zeile, in der die kumulierten Anteile die Hälfte überschreiten.`, `Erstmals über 0,5: ${T(cum[idx])} in der Zeile ${T(med)}.`,
    [W("0,5 suchen", "Der Median liegt dort, wo die kumulierten Anteile erstmals über 0,5 steigen.", cum.map(T).join("; ")), W("Ablesen", `${T(cum[idx])} > 0,5: Median = ${T(med)}.`)]),
    hintRetry: `Vergleiche die kumulierten Anteile ${T(cum[0])} und ${T(cum[1])} mit 0,5.` };
  return { context: `median-tab3-${f.key}`, steps: [s1, s2] };
});

// ===========================================================================
// lagemass-waehlen
// ===========================================================================

const MEASURES = ["Modalwert", "Median", "Mittelwert"] as const;
const REASON: Record<string, string> = {
  Modalwert: "Gesucht ist der Wert, der am häufigsten vorkommt.",
  Median: "Gesucht ist der mittlere Wert der Datenreihe.",
  Mittelwert: "Gesucht ist die Summe aller Werte durch die Anzahl.",
};
type M3 = (typeof MEASURES)[number];
const L1_SC: { key: string; m: M3; thing: string; text: (n: number) => string }[] = [
  ...([["Lieblingsfarbe", "der Lieblingsfarbe"], ["Lieblingstier", "dem Lieblingstier"], ["Lieblingsfach", "dem Lieblingsfach"], ["Lieblingsband", "der Lieblingsband"], ["Lieblingseissorte", "der Lieblingseissorte"], ["Lieblingsspiel", "dem Lieblingsspiel"]] as [string, string][]).map(([x, dat]) => ({ key: "modal-" + x.toLowerCase(), m: "Modalwert" as M3, thing: x, text: (n: number) => `In einer Klasse mit ${n} Kindern wird nach ${dat} gefragt. Welche Antwort ist für die Klasse typisch?` })),
  ...["Schuhgröße", "T-Shirt-Größe", "Brötchensorte", "Kleidergröße"].map((x) => ({ key: "modal-" + x.toLowerCase(), m: "Modalwert" as M3, thing: x, text: (n: number) => `Ein Geschäft hat in einem Monat ${n * 10} Artikel verkauft und möchte nachbestellen, was sich am häufigsten verkauft hat: Welche ${x} wird nachbestellt?` })),
  ...["Spendenbeträge", "Punktzahlen", "Kekse", "Tore"].map((x) => ({ key: "mittel-" + x.toLowerCase(), m: "Mittelwert" as M3, thing: x, text: (n: number) => ({ Spendenbeträge: `Bei einem Spendenlauf kommen von ${n} Läuferinnen und Läufern Spenden zusammen. Der Gesamtbetrag soll gleichmäßig auf alle verteilt werden: Wie hoch ist der Betrag pro Person?`, Punktzahlen: `Die Punkte aller ${n} Kinder einer Jahrgangsstufe werden zusammengelegt und gleichmäßig auf alle verteilt. Wie viele Punkte bekommt jedes Kind?`, Kekse: `${n} Kinder backen Kekse. Alle Kekse werden zusammengelegt und gerecht aufgeteilt. Wie viele Kekse bekommt jedes Kind?`, Tore: `Eine Mannschaft hat in ${n} Spielen Tore geschossen. Wie viele Tore waren es pro Spiel, wenn die Tore gleichmäßig auf alle Spiele verteilt werden?` } as Record<string, string>)[x] })),
  ...["Reisezeiten", "Wartezeiten", "Sprungweiten", "Laufzeiten"].map((x) => ({ key: "median-" + x.toLowerCase(), m: "Median" as M3, thing: x, text: (n: number) => ({ Reisezeiten: `Von ${n} Reisen zur Schule soll eine Zeit genannt werden, die die kürzere Hälfte von der längeren Hälfte trennt.`, Wartezeiten: `Bei ${n} Kundinnen und Kunden soll die Wartezeit angegeben werden, die genau die Hälfte überschritten hat.`, Sprungweiten: `Bei ${n} Sprüngen soll die Weite angegeben werden, die die bessere von der schlechteren Hälfte trennt.`, Laufzeiten: `Von ${n} Läufen soll die Zeit genannt werden, die genau in der Mitte aller Zeiten liegt.` } as Record<string, string>)[x] })),
];
const GENERIC_WRONG = "Es kommt nur auf den kleinsten und größten Wert an.";

const waehlenL1 = (rng: () => number): Draft => {
  const sc0 = pick(rng, L1_SC);
  const nn = randInt(rng, 20, 34);
  const sc = { ...sc0, text: sc0.text(nn) };
  const idx = MEASURES.indexOf(sc.m);
  const notes: Record<string, { msg: string; why: string; tag?: string }> = {};
  for (const m of MEASURES) if (m !== sc.m) notes[m] = { msg: "Lies die Situation noch einmal: Was wird verlangt?", why: REASON[m], tag: "anderes Lagemaß" };
  const s1 = S("Welches Lagemaß passt zur Situation?", [fixedOne([...MEASURES], idx, notes)], `Es geht um „${sc.thing}“. Soll der häufigste, der mittlere oder der gleichmäßig verteilte Wert gesucht sein?`, sc.m,
    [W("Situation", sc.text), W("Lagemaß", REASON[sc.m])]);
  const others: Opt[] = [...MEASURES.filter((m) => m !== sc.m).map((m) => ({ text: REASON[m], msg: "Das beschreibt ein anderes Lagemaß.", why: "Lies die Situation noch einmal.", tag: "anderes Lagemaß" })), { text: GENERIC_WRONG, msg: "Dafür braucht man mehr als die beiden Extremwerte.", why: "Die Extremwerte beschreiben die Spannweite, nicht die Lage der Daten.", tag: "Extremwerte" }];
  const s2 = S("Wähle die passende Begründung.", [pickOne(rng, REASON[sc.m], others)], `Die Situation nennt ${sc.text.match(/\d+/)![0]}. Was wird an den Daten gesucht: der häufigste, der mittlere oder der durchschnittliche Wert?`, REASON[sc.m], [W("Begründung", REASON[sc.m]), W("Merke", "Modalwert: häufigster Wert · Median: mittlerer Wert · Mittelwert: Summe durch Anzahl.")]);
  return { context: `waehlen-${sc.key}`, intro: [P(sc.text)], steps: [s1, s2] };
};

interface Out { key: string; head: (l: string) => string; unit: string; base: number[]; out: number[]; step: number; tag: string }
const OUT: Out[] = [
  { key: "gehalt", head: (l) => `In einer kleinen Firma verdienen fünf Beschäftigte pro Monat (in €): ${l}.`, unit: "€", base: [2000, 2800], out: [8000, 12000], step: 50, tag: "das typische Gehalt" },
  { key: "miete", head: (l) => `Fünf Wohnungen einer Straße werden für diese Preise angeboten (in 1000 €): ${l}.`, unit: "Tsd. €", base: [180, 280], out: [800, 1200], step: 10, tag: "den typischen Kaufpreis" },
  { key: "warte", head: (l) => `Fünf Kinder warten beim Kinderarzt so lange (in Minuten): ${l}.`, unit: "min", base: [10, 25], out: [60, 90], step: 5, tag: "die typische Wartezeit" },
  { key: "handy", head: (l) => `Die monatlichen Handykosten von fünf Familienmitgliedern (in €): ${l}.`, unit: "€", base: [8, 20], out: [60, 95], step: 1, tag: "die typischen Handykosten" },
  { key: "umsatz", head: (l) => `Der Tagesumsatz eines Kiosks an fünf Tagen (in €): ${l}.`, unit: "€", base: [120, 210], out: [600, 900], step: 10, tag: "den typischen Tagesumsatz" },
  { key: "spende", head: (l) => `Bei einer Sammelaktion spenden fünf Personen (in €): ${l}.`, unit: "€", base: [5, 20], out: [100, 200], step: 5, tag: "die typische Spende" },
];

function outlierList(rng: () => number, o: Out): { vals: number[]; outlier: number } {
  return retry(() => {
    const four = Array.from({ length: 4 }, () => o.base[0] + o.step * randInt(rng, 0, Math.floor((o.base[1] - o.base[0]) / o.step)));
    if (new Set(four).size < 4) return null;
    const out = o.out[0] + o.step * randInt(rng, 0, Math.floor((o.out[1] - o.out[0]) / o.step));
    const all = [...four, out];
    if (sum(all) % 5 !== 0) return null;
    return { vals: shuffle(rng, all), outlier: out };
  });
}

const waehlenL2 = (rng: () => number): Draft => {
  const o = pick(rng, OUT);
  const plain = rng() < 1 / 3;
  const { vals } = plain
    ? retry(() => {
        const v = Array.from({ length: 5 }, () => o.base[0] + o.step * randInt(rng, 0, Math.floor((o.base[1] - o.base[0]) / o.step)));
        return new Set(v).size >= 4 && sum(v) % 5 === 0 && Math.abs(mean(v) - median(v)) <= Math.max(0.06 * median(v), 1) ? { vals: v } : null;
      })
    : outlierList(rng, o);
  const mu = mean(vals), md = median(vals);
  const s1 = { ...S("Berechne Mittelwert und Median.", [P(o.head(lst(vals))), P("Mittelwert: ", G(mu, { unit: o.unit, wrong: [
    { v: md, msg: "Das ist der Median.", why: "Der Mittelwert ist Summe durch Anzahl.", tag: "Median" },
    { v: clean(sum(vals) / 4), msg: "Es sind fünf Werte.", why: "Teile durch die Anzahl aller Werte.", tag: "falsche Anzahl" },
  ] }), "   Median: ", G(md, { unit: o.unit, wrong: [
    { v: mu, msg: "Das ist der Mittelwert.", why: "Der Median ist der mittlere Wert der geordneten Liste.", tag: "Mittelwert" },
    { v: vals[2], msg: "Ordne zuerst, dann suche die Mitte.", why: "Die Mitte der ungeordneten Liste ist nicht der Median.", tag: "ungeordnet", short: "Ordne zuerst." },
  ] }))],
    `Beginne mit ${T(vals[0])}: Wohin gehört dieser Wert beim Ordnen, und wie oft zählt er für den Mittelwert?`, `Mittelwert ${T(sum(vals))} : 5 = ${T(mu)}; Median ${T(md)}.`,
    [W("Mittelwert", "Addiere alle Werte und teile durch 5.", `${plus(vals)} = ${T(sum(vals))}; ${T(sum(vals))} : 5 = ${T(mu)}`), W("Median", "Ordne die Werte; der dritte Wert ist der Median.", `${lst(sorted(vals))} → ${T(md)}`)]),
    hintRetry: `Addiere zuerst ${T(vals[0])} + ${T(vals[1])} = ${T(clean(vals[0] + vals[1]))}. Für den Median ordnest du die fünf Werte.` };
  const outl = "Der Median, weil der Ausreißer den Mittelwert stark hochzieht.";
  const both = "Beide passen gut, weil Mittelwert und Median fast gleich sind.";
  const good = plain ? both : outl;
  const wr: Opt[] = [
    { text: "Der Mittelwert, weil er alle Werte berücksichtigt und genauer ist.", msg: "Das gilt nicht immer.", why: plain ? "Hier stimmen beide fast überein – es gibt keinen Grund für nur eines." : "Ein Ausreißer zieht den Mittelwert stark mit.", tag: "Mittelwert bevorzugt" },
    { text: "Der Mittelwert, weil er auch den größten Wert vollständig enthält.", msg: "Der größte Wert ist nicht automatisch typisch.", why: "Vergleiche die beiden Ergebnisse.", tag: "Extremwert" },
    { text: "Der Median, weil er immer größer als der Mittelwert ist.", msg: "Das stimmt so nicht.", why: "Mittelwert und Median können in beide Richtungen auseinanderliegen.", tag: "falsche Regel" },
    ...(plain ? [{ text: "Der Median, weil der Ausreißer den Mittelwert stark hochzieht.", msg: "Hier gibt es keinen auffälligen Ausreißer.", why: "Mittelwert und Median liegen dicht beieinander.", tag: "kein Ausreißer" }] : [{ text: "Beide passen gut, weil Mittelwert und Median fast gleich sind.", msg: "Vergleiche die beiden Ergebnisse.", why: "Mittelwert und Median liegen weit auseinander.", tag: "kein Unterschied" }]),
  ];
  const s2 = { ...S(`Welches Lagemaß beschreibt ${o.tag} besser?`, [pickOne(rng, good, wr, 4)], `Vergleiche die 5 Werte und entscheide, was ${o.tag} besser beschreibt: ${plain ? "Liegen Mittelwert und Median nah beieinander oder weit auseinander?" : "Wie wirken sich die Werte auf Mittelwert und Median aus?"}`, good,
    [W("Vergleichen", `Mittelwert ${T(mu)}, Median ${T(md)}.`), W("Begründen", plain ? "Beide Kennwerte liegen dicht beieinander: Es gibt keinen Ausreißer." : "Ein Ausreißer verändert den Mittelwert stark, den Median kaum.")]),
    hintRetry: `Bilde die Differenz ${T(Math.max(mu, md))} − ${T(Math.min(mu, md))} = ${T(clean(Math.abs(mu - md)))}. Ist sie groß im Vergleich zu den Werten?` };
  return { context: `waehlen2-${o.key}-${plain ? "gleich" : "ausreisser"}`, steps: [s1, s2] };
};

// Stufe 3: zweigipflige Verteilung oder Aussagen
const STATEMENTS: { text: string; ok: boolean }[] = [
  { text: "Der Modalwert ist immer eindeutig.", ok: false },
  { text: "Der Median ist immer einer der Datenwerte.", ok: false },
  { text: "Das Mittel kann ein Wert sein, der in den Daten gar nicht vorkommt.", ok: true },
  { text: "Der Median ändert sich durch einen extrem großen Ausreißer kaum.", ok: true },
  { text: "Bei zwei Gipfeln liegt das Mittel immer in einem der Gipfel.", ok: false },
  { text: "Für Lieblingsfarben lässt sich nur der Modalwert bestimmen.", ok: true },
  { text: "Mittelwert und Median sind immer gleich.", ok: false },
  { text: "Es gibt Datensätze mit zwei Modalwerten.", ok: true },
  { text: "Der Median liegt immer zwischen dem kleinsten und dem größten Wert.", ok: true },
  { text: "Der Mittelwert liegt immer genau in der Mitte zwischen kleinstem und größtem Wert.", ok: false },
  { text: "Der Modalwert ist immer eine Zahl.", ok: false },
];

function bimodal(rng: () => number): { xs: number[]; c: number[]; n: number; mu: number } {
  return retry(() => {
    const xs = [1, 2, 3, 4, 5, 6];
    const n = pick(rng, [20, 25, 40]);
    const p1 = pick(rng, [1, 2]), p2 = pick(rng, [5, 6]);
    const c = [0, 0, 0, 0, 0, 0];
    const peak1 = Math.round(n * (0.3 + 0.1 * rng())), peak2 = Math.round(n * (0.3 + 0.1 * rng()));
    c[p1 - 1] = peak1; c[p2 - 1] = peak2;
    let rest = n - peak1 - peak2;
    if (rest < 1) return null;
    while (rest > 0) { const i = randInt(rng, 0, 5); if (i !== p1 - 1 && i !== p2 - 1) { c[i]++; rest--; } }
    const mu = clean(sum(xs.map((x, i) => x * c[i])) / n);
    const near = c[Math.round(mu) - 1];
    if (near > n * 0.15 || peak1 === peak2 || !decimalsAtMost(mu, 2)) return null;
    return { xs, c, n, mu };
  });
}

function unimodal(rng: () => number): { xs: number[]; c: number[]; n: number; mu: number } {
  return retry(() => {
    const xs = [1, 2, 3, 4, 5, 6];
    const n = pick(rng, [20, 25, 40]);
    const p = pick(rng, [3, 4]);
    const w = xs.map((x) => Math.exp(-((x - p) ** 2) / (2 * 0.81)) * (0.85 + 0.3 * rng()));
    const tot = sum(w);
    const c = w.map((v) => Math.max(1, Math.round((n * v) / tot)));
    let diff = n - sum(c), g = 0;
    while (diff !== 0 && g++ < 100) { const i = p - 1; c[i] += diff > 0 ? 1 : -1; diff += diff > 0 ? -1 : 1; }
    const mu = clean(sum(xs.map((x, i) => x * c[i])) / n);
    return diff === 0 && decimalsAtMost(mu, 2) && Math.abs(mu - p) <= 0.5 && c[p - 1] >= 0.3 * n && c.every((v, i) => i === p - 1 || v < c[p - 1]) ? { xs, c, n, mu } : null;
  });
}

const waehlenL3 = (rng: () => number): Draft => {
  const uni = rng() < 1 / 3;
  const { xs, c, n, mu } = uni ? unimodal(rng) : bimodal(rng);
  const bc = pick(rng, [
    { key: "note", head: "Note", text: (k: number) => `Noten einer Klassenarbeit (${k} Kinder):`, what: "Note" },
    { key: "app", head: "Sterne", text: (k: number) => `Bewertungen einer App mit 1 bis 6 Sternen (${k} Nutzerinnen und Nutzer):`, what: "Bewertung" },
    { key: "schule", head: "Skala", text: (k: number) => `Antworten auf „Wie gern gehst du zur Schule?“ (1 = gar nicht, 6 = sehr gern; ${k} Kinder):`, what: "Antwort" },
    { key: "film", head: "Bewertung", text: (k: number) => `Bewertungen eines Films auf einer Skala von 1 bis 6 (${k} Zuschauende):`, what: "Bewertung" },
    { key: "aufgabe", head: "Stufe", text: (k: number) => `Einschätzung der Schwierigkeit einer Aufgabe von 1 bis 6 (${k} Kinder):`, what: "Einschätzung" },
  ]);
  const rows: Inline[][][] = xs.map((x, i) => [[T(x)], [T(c[i])]]);
  const s1 = { ...S("Berechne den Mittelwert.", [P(bc.text(n)), tab([bc.head, "Anzahl"], rows), P("x̄ = ", G(mu, { decimal: true, wrong: [
    { v: clean(sum(xs) / xs.length), msg: "Hier wurde nicht gewichtet.", why: "Jede Note zählt so oft, wie sie vorkommt.", tag: "ungewichtet" },
    { v: clean(sum(xs.map((x, i) => x * c[i])) / xs.length), msg: "Durch die Anzahl der Noten geteilt.", why: "Es wird durch n = " + n + " geteilt.", tag: "falscher Nenner" },
  ] }))],
    `Der Wert ${T(xs[0])} steht ${T(c[0])} mal in der Tabelle. Wie rechnest du ihn mit?`, `x̄ = ${T(sum(xs.map((x, i) => x * c[i])))} : ${n} = ${T(mu)}.`,
    [W("Summe", "Bilde Wert mal Anzahl und addiere.", xs.map((x, i) => `${T(x)} · ${T(c[i])}`).join(" + ")), W("Mittelwert", `Teile durch n = ${n}.`, `x̄ = ${T(mu)}`)]),
    hintRetry: `Beginne mit ${T(xs[0])} · ${T(c[0])} = ${T(clean(xs[0] * c[0]))}. Danach kommen die Produkte der anderen Zeilen dazu.` };
  const s2 = S("Beschreibt der Mittelwert die Verteilung gut?", [pickOne(rng, uni ? "ja" : "nein", [uni
    ? { text: "nein", msg: "Schau dir an, wo die meisten Werte liegen.", why: "Die Werte häufen sich in einem Gipfel, und das Mittel liegt mitten darin.", tag: "zu streng" }
    : { text: "ja", msg: "Schau dir an, wie viele tatsächlich einen Wert in der Nähe des Mittels haben.", why: "Die Werte häufen sich an zwei Stellen; das Mittel liegt dazwischen.", tag: "nur gerechnet" }], 2)],
    `Prüfe, ob sich die Werte um einen Gipfel oder um zwei Gipfel häufen. Was folgt daraus für das Mittel?`, uni ? "Ja: Die meisten Werte liegen nahe beim Mittel." : "Nein: Kaum ein Wert liegt in der Nähe des Mittels.",
    [W("Verteilung ansehen", uni ? "Die Werte häufen sich in der Mitte, es gibt nur einen Gipfel." : "Die meisten Werte sind entweder sehr niedrig oder sehr hoch."), W("Urteil", uni ? `Das Mittel ${T(mu)} liegt mitten im Gipfel.` : `Das Mittel ${T(mu)} liegt in der Lücke zwischen den beiden Gipfeln.`)]);
  const own = uni
    ? [{ text: "Das Mittel liegt im Gipfel der Verteilung, dort liegen die meisten Werte.", ok: true }, { text: "Das Mittel liegt zwischen zwei Gipfeln, dort liegen nur wenige Werte.", ok: false }]
    : [{ text: "Das Mittel liegt zwischen den beiden Gipfeln, dort liegen nur wenige Werte.", ok: true }, { text: "Das Mittel beschreibt diese Verteilung gut, weil es alle Werte berücksichtigt.", ok: false }];
  const chosen = retry(() => {
    const cand = [...own, ...sample(rng, STATEMENTS, 3)];
    const c4 = sample(rng, cand, 4);
    return c4.some((x) => x.ok) && c4.some((x) => !x.ok) && (c4.includes(own[0]) || c4.includes(own[1])) ? c4 : null;
  });
  const s3 = S("Welche Aussagen stimmen?", [pickMany(rng, chosen)], `Prüfe jede Aussage an diesem Datensatz oder mit einem kleinen Gegenbeispiel. Reicht ein Gegenbeispiel, um eine Aussage zu kippen?`,
    "Richtig sind: " + chosen.filter((x) => x.ok).map((x) => x.text).join(" "),
    [W("Aussagen prüfen", "Prüfe jede Aussage mit diesem Beispiel oder einem kleinen Zahlenbeispiel."), W("Ergebnis", "Stimmen: " + chosen.filter((x) => x.ok).map((x) => `„${x.text}“`).join("; "))]);
  return { context: `waehlen3-${bc.key}${uni ? "-eingipflig" : ""}`, steps: [s1, s2, s3] };
};

const waehlen = block("lagemass-waehlen", (level, rng) => (level === 1 ? waehlenL1(rng) : level === 2 ? waehlenL2(rng) : waehlenL3(rng)));

// ===========================================================================
// lagemass-ausreisser
// ===========================================================================

const ausreisser = block("lagemass-ausreisser", (level, rng) => {
  if (level === 1) {
    const o = pick(rng, OUT);
    const ctx = { key: o.key, unit: o.unit, intros: [(_n: number) => o.head("")] };
    const sym = rng() < 0.4;
    let vals: number[];
    if (sym) {
      const d = o.step * randInt(rng, 1, 3);
      const a = o.base[0] + o.step * randInt(rng, 0, Math.floor((o.base[1] - o.base[0]) / o.step));
      vals = [0, 1, 2, 3, 4].map((i) => a + i * d);
    } else {
      vals = retry(() => {
        const four = distinctVals(rng, 4, o.base[0], o.base[1], o.base[1] - o.base[0]).map((v) => Math.round(v / o.step) * o.step);
        if (new Set(four).size < 4) return null;
        const big = o.out[0] + o.step * randInt(rng, 0, Math.floor((o.out[1] - o.out[0]) / o.step));
        const all = [...four, big];
        return sum(all) % 5 === 0 && sum(four) % 2 === 0 ? all : null;
      });
    }
    const vs = sorted(vals);
    const cut = vs.slice(0, 4);
    const mu1 = mean(vs), md1 = median(vs), mu2 = mean(cut), md2 = median(cut);
    const shown = shuffle(rng, vals);
    const intro = [P(o.head(lst(shown))), P("Der größte Wert wird gestrichen.")];
    const s1 = { ...S("Berechne Mittelwert und Median der ursprünglichen Liste.", [...intro, P("Mittelwert: ", G(mu1, { unit: ctx.unit }), "   Median: ", G(md1, { unit: ctx.unit, wrong: [{ v: mu1, msg: "Das ist der Mittelwert.", why: "Der Median ist der mittlere Wert der geordneten Liste.", tag: "Mittelwert" }] }))],
      `Beginne mit ${T(vals[0])}: Wohin gehört dieser Wert in der geordneten Liste?`, `Mittelwert ${T(mu1)}, Median ${T(md1)}.`, [W("Mittelwert", "Summe durch Anzahl.", `${T(sum(vs))} : 5 = ${T(mu1)}`), W("Median", "Der mittlere Wert der geordneten Liste.", `${lst(vs)} → ${T(md1)}`)]),
      hintRetry: `Addiere zuerst ${T(vs[0])} + ${T(vs[1])} = ${T(clean(vs[0] + vs[1]))}. Danach kommen die übrigen drei Werte dazu.` };
    const s2 = { ...S("Berechne beide Werte ohne den größten Wert.", [P(`Ohne den größten Wert: ${lst(cut)}`), P("Mittelwert: ", G(mu2, { unit: ctx.unit, wrong: [{ v: clean(sum(cut) / 5), msg: "Jetzt sind es nur noch vier Werte.", why: "Teile durch die neue Anzahl.", tag: "alte Anzahl" }] }), "   Median: ", G(md2, { unit: ctx.unit, wrong: [{ v: md1, msg: "Bei vier Werten gibt es zwei mittlere.", why: "Mittle die beiden mittleren Werte.", tag: "alter Median" }] }))],
      `Zähle die Werte in ${lst(cut)}. Wie viele sind es jetzt?`, `Mittelwert ${T(mu2)}, Median ${T(md2)}.`, [W("Neuer Mittelwert", "Summe der vier Werte durch 4.", `${plus(cut)} = ${T(sum(cut))}; ${T(sum(cut))} : 4 = ${T(mu2)}`), W("Neuer Median", "Bei vier Werten wird der Mittelwert der beiden mittleren Werte gebildet.", `${T(cut[1])} und ${T(cut[2])} → ${T(md2)}`)]),
      hintRetry: `Addiere zuerst ${T(cut[0])} + ${T(cut[1])} = ${T(clean(cut[0] + cut[1]))}. Danach kommen die beiden übrigen Werte dazu.` };
    const dMu = Math.abs(clean(mu1 - mu2)), dMd = Math.abs(clean(md1 - md2));
    const answer = Math.abs(dMu - dMd) < 1e-9 ? 2 : dMu > dMd ? 0 : 1;
    const opts = ["der Mittelwert", "der Median", "beide gleich stark"];
    const why = [`Der Mittelwert ändert sich um ${T(dMu)}, der Median um ${T(dMd)}.`];
    const s3 = S("Welches Lagemaß ändert sich stärker?", [fixedOne(opts, answer, Object.fromEntries(opts.map((o) => [o, { msg: "Vergleiche die Änderungen der beiden Lagemaße.", why: why[0], tag: "verglichen" }]).filter((_, i) => i !== answer)))],
      `Es geht um ${o.tag} bei 5 Werten. Welches Lagemaß reagiert stärker, wenn der größte gestrichen wird?`, opts[answer] + ". " + why[0], [W("Änderungen", `Mittelwert: ${T(mu1)} → ${T(mu2)}; Median: ${T(md1)} → ${T(md2)}.`), W("Vergleich", why[0])]);
    return { context: `ausreisser1-${ctx.key}`, steps: [s1, s2, s3] };
  }
  if (level === 2) {
    const ctx = pick(rng, DATA.filter((c) => ["handy", "schulweg", "warte"].includes(c.key)));
    const r = retry(() => {
      const vals = distinctVals(rng, 5, ctx.lo, Math.min(ctx.hi, ctx.lo + 25), 10);
      const i = randInt(rng, 0, 4);
      const nv = vals.map((v, k) => (k === i ? v * 10 : v));
      return sum(nv) % 5 === 0 ? { vals, i, nv } : null;
    });
    const { vals, i, nv } = r;
    const mu1 = mean(vals), md1 = median(vals), mu2 = mean(nv), md2 = median(nv), tot = sum(nv);
    const intro = [P(`${pick(rng, ctx.intros)(5)} `, { bold: lst(vals) }), P(`Der Wert ${T(vals[i])} wird versehentlich als ${T(vals[i] * 10)} eingetippt.`)];
    const s1 = { ...S("Berechne die neue Summe.", [...intro, P("Neue Summe = ", G(tot, { wrong: [{ v: sum(vals), msg: "Das ist die alte Summe.", why: "Jetzt steht " + T(vals[i] * 10) + " in der Liste.", tag: "alte Summe" }, { v: sum(vals) + 10 * vals[i], msg: "Der alte Wert bleibt nicht in der Liste.", why: "Der Wert wird ersetzt, nicht ergänzt.", tag: "Wert ergänzt" }] }))],
      `Der Wert ${T(vals[i])} wird durch ${T(vals[i] * 10)} ersetzt. Was ändert sich in der Summe?`, `Neue Summe: ${plus(nv)} = ${T(tot)}.`, [W("Neue Liste", `${T(vals[i])} wird zu ${T(vals[i] * 10)}.`, lst(nv)), W("Summe", "Addiere alle fünf Werte.", `${plus(nv)} = ${T(tot)}`)]),
      hintRetry: `Ersetze ${T(vals[i])} durch ${T(vals[i] * 10)}: Die Summe wächst um ${T(clean(vals[i] * 10 - vals[i]))}.` };
    const s2 = S("Berechne den neuen Mittelwert.", [...intro, P(`Neue Summe = ${T(tot)}`), P("Mittelwert = ", G(mu2, { unit: ctx.unit, decimal: true, wrong: [{ v: mu1, msg: "Das ist der alte Mittelwert.", why: "Die neue Summe ist größer.", tag: "alter Mittelwert" }] }))],
      `Die neue Summe ist ${T(tot)}. Durch welche Zahl teilst du bei fünf Werten?`, `${T(tot)} : 5 = ${T(mu2)}.`, [W("Teilen", "Neue Summe durch 5.", `${T(tot)} : 5 = ${T(mu2)}`), W("Vergleich", `Vorher ${T(mu1)}, jetzt ${T(mu2)}.`)]);
    const s3 = { ...S("Berechne den neuen Median.", [...intro, P("Median = ", G(md2, { unit: ctx.unit, wrong: [{ v: mu2, msg: "Das ist der Mittelwert.", why: "Der Median ist der mittlere Wert der geordneten Liste.", tag: "Mittelwert" }, { v: md1 === md2 ? md1 + 1 : md1, msg: "Ordne die neue Liste noch einmal.", why: "Der neue Wert steht jetzt an anderer Stelle der geordneten Liste.", tag: "alte Ordnung" }] }))],
      `Der Wert ${T(vals[i])} ist jetzt ${T(vals[i] * 10)}. Wie ändert sich dadurch die Mitte der geordneten Liste?`, `Median: ${T(md2)} (vorher ${T(md1)}).`, [W("Ordnen", "Ordne die neue Liste.", lst(sorted(nv))), W("Median", "Der dritte Wert der geordneten Liste.", `Median = ${T(md2)}`)]),
      hintRetry: `Ordne zuerst die vier alten Werte: ${lst(sorted(vals.filter((_, k) => k !== i)))}. Der neue Wert ${T(vals[i] * 10)} steht ganz hinten.` };
    return { context: `ausreisser2-${ctx.key}`, steps: [s1, s2, s3] };
  }
  // Stufe 3: Grenze finden (x ist der größte Wert)
  const o = pick(rng, OUT);
  const r = retry(() => {
    const four = sorted(Array.from({ length: 4 }, () => o.base[0] + o.step * randInt(rng, 0, Math.floor((o.base[1] - o.base[0]) / o.step))));
    if (new Set(four).size < 4) return null;
    const [a, b, c, d] = four;
    const t = 4 * c - a - b - d;
    return t > d && t <= 5 * d ? { four, t } : null;
  });
  const { four, t } = r;
  const c = four[2];
  const shown = shuffle(rng, four);
  const intro = [P(o.head(`${lst(shown)} und x`)), P(`Der Wert x ist größer als alle anderen vier. Dann ist der Median ${T(c)}.`)];
  const s1 = { ...S("Für welchen Wert x sind Mittelwert und Median gleich?", [...intro, P("x = ", G(t, { unit: o.unit, wrong: [
    { v: clean(sum(four) / 4), msg: "Das ist der Mittelwert der vier bekannten Werte.", why: "Der Mittelwert aller fünf Werte soll " + T(c) + " sein; dafür muss x die Summe ausgleichen.", tag: "Mittel der vier" },
    { v: 5 * c, msg: "Das ist die Summe aller fünf Werte.", why: "Davon sind die vier bekannten Werte schon abzuziehen.", tag: "Gesamtsumme" },
  ] }))],
    "Wie groß muss die Summe aller fünf Werte sein, damit der Mittelwert " + T(c) + " ist?", `x = 5 · ${T(c)} − (${plus(four)}) = ${T(t)}.`,
    [W("Bedingung", `Mittelwert = Median = ${T(c)}, also Summe = 5 · ${T(c)} = ${T(5 * c)}.`), W("x bestimmen", "Subtrahiere die bekannten Werte.", `${T(5 * c)} − ${T(sum(four))} = ${T(t)}`)]),
    hintRetry: `Damit der Mittelwert ${T(c)} ist, muss die Summe der fünf Werte ${T(5 * c)} betragen.` };
  const s2 = { ...S("Nenne einen Wert x, bei dem der Mittelwert größer als der Median ist.", [...intro, P("x = ", G(t + o.step, { unit: o.unit, accept: `x > ${t}`, wrong: [{ v: t, msg: "Hier sind Mittelwert und Median gleich.", why: "Der Mittelwert soll größer sein: x muss noch größer werden.", tag: "gleich" }, { v: four[3] + o.step, msg: "Prüfe Mittelwert und Median für diesen Wert noch einmal.", why: "Dieses x ist größer als alle anderen, aber noch zu klein, um den Mittelwert über den Median zu heben.", tag: "zu klein" }] }))],
    `Bleibt der Median bei ${T(c)}, wenn x wächst? Was macht der Mittelwert?`, `Jedes x größer als ${T(t)} erfüllt die Bedingung.`, [W("Median bleibt", `Solange x der größte Wert ist, bleibt der Median ${T(c)}.`), W("Mittelwert wächst", `Für x > ${T(t)} ist der Mittelwert größer als ${T(c)}.`)]),
    hintRetry: `Der Median bleibt ${T(c)}, sobald x größer als ${T(four[3])} ist. Der Mittelwert steigt dagegen mit jedem größeren x.` };
  return { context: `ausreisser3-${o.key}`, steps: [s1, s2] };
});

// ===========================================================================
// lagemass-wert-bedingung
// ===========================================================================

const wertBedingung = block("lagemass-wert-bedingung", (level, rng) => {
  if (level === 1) {
    const sc = pick(rng, [
      { key: "test", sg: "Test", pl: "Tests", unit: "Punkte", lo: 14, hi: 26, dev: 5, ord: ["fünften", "sechsten"] },
      { key: "sprung", sg: "Sprung", pl: "Sprünge", unit: "cm", lo: 360, hi: 440, dev: 10, ord: ["fünften", "sechsten"] },
      { key: "messung", sg: "Messung", pl: "Messungen", unit: "mm", lo: 44, hi: 56, dev: 4, ord: ["fünften", "sechsten"] },
      { key: "lauf", sg: "Lauf", pl: "Läufe", unit: "s", lo: 14, hi: 20, dev: 3, ord: ["fünften", "sechsten"] },
    ]);
    const n = pick(rng, [5, 6]);
    const target = randInt(rng, sc.lo, sc.hi);
    const others = retry(() => {
      const v = Array.from({ length: n - 1 }, () => target + randInt(rng, -sc.dev, sc.dev));
      const last = n * target - sum(v);
      return Math.abs(last - target) <= 2 * sc.dev && last > 0 && v.every((x) => x > 0) ? v : null;
    });
    const x = n * target - sum(others);
    const total = n * target;
    const word = n === 5 ? "fünf" : "sechs";
    const ord = n === 5 ? "fünften" : "sechsten";
    const ordN = n === 5 ? "fünfte" : "sechste";
    const tt = P(`Die ersten ${n - 1} ${sc.pl}: ${lst(others)} (${sc.unit}). Nach dem ${ord} ${sc.sg} soll der Mittelwert aller ${word} ${sc.pl} ${T(target)} ${sc.unit} betragen.`);
    const s1 = S("Wie groß muss die Summe aller Werte sein?", [tt, P("Summe = ", G(total, { wrong: [{ v: target, msg: "Das ist der Mittelwert.", why: "Mittelwert mal Anzahl der Werte ergibt die Summe.", tag: "Mittelwert" }, { v: target * (n - 1), msg: "Es sind " + word + " Werte, nicht " + (n - 1) + ".", why: "Der neue Wert zählt mit.", tag: "falsche Anzahl" }] }))],
      `Es sind ${word} ${sc.pl}, der Mittelwert soll ${T(target)} ${sc.unit} sein. Was ergibt Mittelwert mal Anzahl?`, `${n} · ${T(target)} = ${T(total)}.`, [W("Zusammenhang", "Mittelwert = Summe : n, also Summe = Mittelwert · n."), W("Rechnen", `Es sind ${n} Werte.`, `${n} · ${T(target)} = ${T(total)}`)]);
    const s2 = { ...S(`Wie groß ist die Summe der ersten ${n - 1} Werte?`, [tt, P("Summe = ", G(sum(others), { wrong: [{ v: total, msg: "Das ist die Summe aller Werte.", why: "Hier werden nur die bekannten Werte addiert.", tag: "Gesamtsumme" }] }))],
      `Addiere nur die ${n - 1} bekannten Werte, nicht die Gesamtsumme. Beginne mit ${T(others[0])}.`, `${plus(others)} = ${T(sum(others))}`, [W("Addieren", "Addiere die bekannten Werte.", `${plus(others)} = ${T(sum(others))}`), W("Kontrolle", "Die Summe ist kleiner als die Gesamtsumme, denn ein Wert fehlt noch.")]),
      hintRetry: `Die ersten beiden bekannten Werte ergeben ${T(clean(others[0] + others[1]))}. Dazu kommen die übrigen.` };
    const s3 = { ...S(`Wie muss der ${ordN} Wert lauten?`, [tt, P("Wert = ", G(x, { unit: sc.unit, wrong: [{ v: target, msg: "Das ist der gewünschte Mittelwert.", why: "Der letzte Wert gleicht die Summe aus.", tag: "Mittelwert" }, { v: total, msg: "Das ist die Gesamtsumme.", why: "Der letzte Wert ist nur der Rest.", tag: "Gesamtsumme" }] }))],
      `Nach den bekannten Werten fehlt noch ein Wert. Wie viel fehlt bis zur Gesamtsumme aus ${word} · ${T(target)}?`, `${T(total)} − ${T(sum(others))} = ${T(x)}`, [W("Differenz", "Gesamtsumme minus Summe der bekannten Werte.", `${T(total)} − ${T(sum(others))} = ${T(x)}`), W("Probe", "Der neue Mittelwert ist wieder der gewünschte.", `${T(total)} : ${n} = ${T(target)}`)]),
      hintRetry: `${plus(others)} = ${T(sum(others))}. Diese Summe zählt schon zur Gesamtsumme von ${T(total)}.` };
    return { context: `wert1-${sc.key}`, steps: [s1, s2, s3] };
  }
  if (level === 2) {
    // fünf Werte, x als Median: Median = x genau für b ≤ x ≤ c (b, c die mittleren der vier bekannten Werte)
    const variant = rng() < 0.5 ? "gleich" : "groesser";
    const r = retry(() => {
      const four = sorted(distinctVals(rng, 4, 1, 30, 18));
      const [, b, c] = four;
      if (c - b < 3) return null;
      const m = variant === "gleich" ? randInt(rng, b + 1, c - 1) : randInt(rng, b, c - 1);
      for (let x = -10; x <= 80; x++) {
        const med = median([...four, x]);
        if (variant === "gleich" ? (med === m) !== (x === m) : (med > m) !== (x > m)) return null;
      }
      return { four, b, c, m };
    });
    const { four, b, c, m } = r;
    const shown = shuffle(rng, [...four]);
    const dd = randInt(rng, 1, Math.min(6, m - 1));
    const cond = variant === "gleich" ? `Der Median der fünf Zahlen soll so groß sein wie der Mittelwert von ${T(m - dd)} und ${T(m + dd)}.` : `Der Median der fünf Zahlen soll größer als ${T(m)} sein.`;
    const tt = P(`Die Zahlen ${lst(shown)} und x sind gegeben. ${cond}`);
    const s1 = S("Auf welchem Platz steht der Median?", [tt, P("Platz ", G(3, { wrong: [{ v: 5, msg: "Das ist die Anzahl der Werte.", why: "Bei fünf Werten steht der Median in der Mitte.", tag: "Anzahl" }, { v: 2, msg: "Zähle von beiden Seiten.", why: "Links und rechts stehen je zwei Werte.", tag: "daneben" }] }))], `Der Median soll ${variant === "gleich" ? `der Mittelwert von ${T(m - dd)} und ${T(m + dd)} sein` : `größer als ${T(m)} sein`}. Welcher Platz in der geordneten Liste entscheidet darüber?`, "Platz 3.", [W("Mitte", "Bei fünf Werten steht der Median auf Platz (5 + 1) : 2 = 3."), W("Folgerung", "Zwei Werte sind kleiner, zwei größer.")]);
    const s2 = variant === "gleich"
      ? { ...S("Welchen Wert muss x haben?", [tt, P("x = ", G(m, { wrong: [{ v: dd, msg: "Das ist der Abstand, nicht der Mittelwert.", why: "Der Mittelwert von zwei Zahlen liegt in ihrer Mitte.", tag: "Abstand" }, { v: b, msg: "Dann wäre " + T(b) + " der Median, nicht " + T(m) + ".", why: "Der Median steht auf Platz 3; x muss dort liegen.", tag: "falsche Lücke" }, { v: c, msg: "Dann wäre " + T(c) + " der Median, nicht " + T(m) + ".", why: "Der Median steht auf Platz 3; x muss dort liegen.", tag: "falsche Lücke" }] }))],
        `Der Median soll der Mittelwert von ${T(m - dd)} und ${T(m + dd)} sein. Welcher Wert gehört dann auf Platz 3?`, `Mittelwert von ${T(m - dd)} und ${T(m + dd)} = ${T(m)}; x = ${T(m)} steht auf Platz 3 der geordneten Liste ${lst(sorted([...four, m]))}.`,
        [W("Zielwert", `Der Mittelwert von ${T(m - dd)} und ${T(m + dd)} ist ${T(m)}.`, `(${T(m - dd)} + ${T(m + dd)}) : 2 = ${T(m)}`), W("Bedingung", `Der Median ist der Wert auf Platz 3; er soll ${T(m)} sein.`), W("x bestimmen", `Zwischen ${T(b)} und ${T(c)} kann x den Platz 3 einnehmen.`, `x = ${T(m)}`)]),
        hintRetry: `${T(m - dd)} + ${T(m + dd)} = ${T(2 * m)}. Danach teilst du durch 2.` }
      : S("Nenne einen Wert für x, der die Bedingung erfüllt.", [tt, P("x = ", G(m + 1, { accept: `x > ${m}`, wrong: [{ v: m, msg: "Dann ist der Median gleich " + T(m) + ", nicht größer.", why: "Größer als " + T(m) + " heißt: x muss darüber liegen.", tag: "gleich" }, { v: b, msg: "Dann ist der Median kleiner als " + T(m) + ".", why: "Mit kleinem x rückt ein kleinerer Wert auf Platz 3.", tag: "zu klein" }] }))],
        `Der Median soll größer als ${T(m)} sein. Welcher Wert auf Platz 3 erfüllt das?`, `Jedes x > ${T(m)} erfüllt die Bedingung.`,
        [W("Bedingung", `Der Wert auf Platz 3 soll größer als ${T(m)} sein.`), W("x wählen", `Für x > ${T(m)} ist der Median größer als ${T(m)}.`)]);
    return { context: `wert2-${variant}`, steps: [s1, s2] };
  }
  // Stufe 3: Mittel = Median (fünf Zahlen, x steht in der Mitte)
  const r = retry(() => {
    const x = randInt(rng, 12, 32);
    const b = x - randInt(rng, 1, 8), c = x + randInt(rng, 1, 8);
    const a = b - randInt(rng, 1, 14);
    const d = 4 * x - a - b - c;
    if (!(d > c && d <= x + 26) || a < 1) return null;
    return { vals: [a, b, c, d], x, S4: a + b + c + d };
  });
  const { vals, x, S4 } = r;
  const m = 5;
  const shown = shuffle(rng, vals);
  const tt = P(`Die Zahlen ${lst(shown)} und x sind gegeben. Nach dem Ordnen steht x in der Mitte, x ist also der Median. Der Mittelwert aller ${m} Zahlen soll gleich dem Median sein.`);
  const s1 = { ...S("Wie groß ist die Summe der vier bekannten Zahlen?", [tt, P("Summe = ", G(S4, { wrong: [{ v: S4 + x, msg: "Das ist die Summe mit x.", why: "x ist noch unbekannt.", tag: "x mitgezählt" }] }))], `Addiere nur ${lst(vals)}, nicht x.`, `${plus(vals)} = ${T(S4)}.`, [W("Addieren", "Addiere die bekannten Zahlen.", `${plus(vals)} = ${T(S4)}`), W("Bedeutung", "Dazu kommt noch x.")]),
    hintRetry: `${T(vals[0])} + ${T(vals[1])} = ${T(vals[0] + vals[1])}. Dazu kommen die beiden anderen bekannten Zahlen.` };
  const s2 = { ...S("Welchen Wert muss x haben?", [tt, P(`Mittelwert = Median bedeutet: (${T(S4)} + x) : ${m} = x.`), P("x = ", G(x, { wrong: [{ v: clean(S4 / m), msg: "Hier wurde durch " + m + " geteilt, aber x steht auch rechts.", why: "Löse (Summe + x) : " + m + " = x nach x auf.", tag: "x vergessen" }, { v: mean(vals), msg: "Das ist der Mittelwert der bekannten Zahlen.", why: "x soll dafür sorgen, dass sich Mittelwert und Median treffen.", tag: "Mittelwert" }] }))],
    `In (${T(S4)} + x) : ${m} = x steht x auf beiden Seiten. Wie oft kommt x nach dem Ausmultiplizieren vor?`, `${T(S4)} + x = ${m}x ⇒ ${T(S4)} = ${m - 1}x ⇒ x = ${T(x)}.`,
    [W("Gleichung", `Mittelwert = Median = x, also (${T(S4)} + x) : ${m} = x.`), W("Umformen", `${T(S4)} + x = ${m}x, also ${T(S4)} = ${m - 1}x.`), W("Lösen", `x = ${T(S4)} : ${m - 1} = ${T(x)}`), W("Probe", `Geordnet: ${lst(sorted([...vals, x]))}; Median und Mittelwert sind ${T(x)}.`)]),
    hintRetry: `Nimm zuerst beide Seiten mal ${m}: ${T(S4)} + x = ${m}x.` };
  return { context: `wert3-${pick(rng, ["zahlen", "messwerte", "punkte", "preise", "zeiten", "gewichte"])}`, steps: [s1, s2] };
});

export const lageBlocks: BlockDef[] = [medianBlock, mittelTab, medianTab, waehlen, ausreisser, wertBedingung];
