// Jahrgang 12/13 · Kapitel 1 · Streifzug Mischungsrechnung (gemisch-lgs-aufstellen, gemisch-mischungskreuz, gemisch-drei-sorten)
// Siehe scratchpad q/DESIGN-KAP1.md. Gleichungen mit Einheit in jeder Lösungswegzeile (g, kg, l, €), Variablen x, y, z.

import type {
  BlockDef,
  Content,
  EquationGap,
  Mistake,
  Rng,
  Step,
} from "../types";
import {
  mb,
} from "./util-k9-k1";
import {
  equivalentEquations,
  parseEquation,
} from "@schule/luecken/src/content/term";
import {
  blk,
  coin,
  fmt,
  gaussWorked,
  gcd,
  isInt,
  isTerminating,
  lcm,
  mis,
  nn,
  pick,
  pickOne,
  r6,
  randInt,
  retry,
  rowInput,
  step,
  text,
  txf,
  wl,
  ratio,
  type Opt,
  type EqMistake,
} from "./util-k12-k1b";

export const k12Gemisch: BlockDef[] = [];
const def = (id: string, gen: (level: 1 | 2 | 3, rng: Rng) => ReturnType<BlockDef["generate"]>) => k12Gemisch.push(blk(id, gen));

const U = (u: string) => `\\,\\text{${u}}`;
/** Gleichungs-Feld mit Tasten x, y, z (feste Tasten für alle Felder eines Schritts) */
function eqXYZ(answer: string, ms: EqMistake[] = [], vars: string[] = ["x", "y", "z"]): EquationGap {
  return { gap: "equation", answer, vars, width: 16, ...(ms.length ? { mistakes: ms.map((m) => ({ equation: m.equation, message: m.message, why: m.why, next: m.next, row: m.row ?? 0, short: m.short })) } : {}) };
}
const eqXY = (answer: string, ms: EqMistake[] = []) => eqXYZ(answer, ms, ["x", "y"]);
const em = (equation: string, message: string, why: string, next: string, short: string, row = 0): EqMistake => ({ equation, message, why, next, short, row });
const dedupeEq = (answer: string, list: EqMistake[]): EqMistake[] => {
  const ans = parseEquation(answer);
  const kept: { eq: ReturnType<typeof parseEquation>; m: EqMistake }[] = [];
  for (const m of list) {
    const eq = parseEquation(m.equation);
    if (!eq.ok || !ans.ok || equivalentEquations(eq, ans) || kept.some((k) => k.eq.ok && equivalentEquations(eq, k.eq))) continue;
    kept.push({ eq, m });
  }
  return kept.map((k) => k.m);
};
const num2 = (v: number) => String(r6(v));

// ---------------------------------------------------------------------------
// Kontexte

interface Lsg { key: string; what: string; unit: string; inhalt: string; zero: string;
  /** „15 %iger und 30 %iger Salzlösung“ (nach „Aus“) */ aus: (p1: number, p2: number) => string;
  /** „40 %iger Salzlösung und Wasser“ (nach „Aus“) */ ausNull: (p: number) => string;
  /** „400 g Salzlösung mit 24 % Salz“ */ prod: (T: number, t: number) => string;
  /** Sorte als Nennform für Variablenwahl */ sorte: (p: number) => string }
const LOESUNGEN: Lsg[] = [
  { key: "salz", what: "Salzlösung", unit: "g", inhalt: "Salz", zero: "Wasser", aus: (p1, p2) => `${fmt(p1)} %iger und ${fmt(p2)} %iger Salzlösung`, ausNull: (p) => `Wasser und ${fmt(p)} %iger Salzlösung`, prod: (T, t) => `${fmt(T)} g Salzlösung mit ${fmt(t)} % Salz`, sorte: (p) => `${fmt(p)} %ige Salzlösung` },
  { key: "saft", what: "Saft", unit: "l", inhalt: "Fruchtsaft", zero: "Wasser", aus: (p1, p2) => `Getränken mit ${fmt(p1)} % und ${fmt(p2)} % Saftanteil`, ausNull: (p) => `Wasser und einem Getränk mit ${fmt(p)} % Saftanteil`, prod: (T, t) => `${fmt(T)} l Getränk mit ${fmt(t)} % Saftanteil`, sorte: (p) => `Getränk mit ${fmt(p)} % Saftanteil` },
  { key: "essig", what: "Essig", unit: "l", inhalt: "Essigsäure", zero: "Wasser", aus: (p1, p2) => `${fmt(p1)} %igem und ${fmt(p2)} %igem Essig`, ausNull: (p) => `Wasser und ${fmt(p)} %igem Essig`, prod: (T, t) => `${fmt(T)} l Essig mit ${fmt(t)} % Essigsäure`, sorte: (p) => `${fmt(p)} %iger Essig` },
  { key: "legierung", what: "Legierung", unit: "g", inhalt: "Silber", zero: "Kupfer", aus: (p1, p2) => `Legierungen mit ${fmt(p1)} % und ${fmt(p2)} % Silber`, ausNull: (p) => `reinem Kupfer und einer Legierung mit ${fmt(p)} % Silber`, prod: (T, t) => `${fmt(T)} g Legierung mit ${fmt(t)} % Silber`, sorte: (p) => `Legierung mit ${fmt(p)} % Silber` },
];

/** Prozentpaare (p1 < p2) und Ziel t mit schönen Anteilen */
function mixParams(rng: Rng, T: number[]) {
  return retry(() => {
    const p1 = pick(rng, [5, 10, 15, 20, 25, 30, 40, 50, 60]);
    const p2 = pick(rng, [30, 40, 50, 60, 70, 80, 90, 100]);
    if (p2 <= p1 + 10) return null;
    const share = pick(rng, [0.2, 0.25, 0.4, 0.5, 0.6, 0.75, 0.8]); // Anteil der p1-Lösung
    const t = r6(p1 * share + p2 * (1 - share));
    if (!isInt(t) || t <= p1 || t >= p2) return null;
    const total = pick(rng, T);
    const x = r6(total * share), y = r6(total - x);
    if (!isInt(x) || !isInt(y)) return null;
    return { p1, p2, t, total, x, y };
  });
}

// ===========================================================================
// gemisch-lgs-aufstellen

def("gemisch-lgs-aufstellen", (level, rng) => {
  if (level <= 2) {
    const ctx = pick(rng, LOESUNGEN);
    const u = ctx.unit;
    // Stufe 1: zwei Lösungen; Stufe 2: Verdünnen (Lösung + Wasser)
    const p = level === 1
      ? mixParams(rng, ctx.unit === "g" ? [100, 200, 250, 400, 500] : [20, 40, 50, 100, 200])
      : retry(() => {
        const pl = pick(rng, [20, 25, 30, 40, 50, 60, 80]);
        const t = pick(rng, [5, 10, 12.5, 15, 20, 25, 30, 40]);
        const total = pick(rng, ctx.unit === "g" ? [40, 60, 80, 100, 120, 160, 200, 250] : [10, 20, 40, 50, 100]);
        const x = r6((t * total) / pl);
        return t < pl && isInt(x) && x < total && isTerminating(t / 100, 3) ? { p1: 0, p2: pl, t, total, x: r6(total - x), y: x } : null;
      });
    const wasser = level === 2;
    const T = p.total;
    const fT = (v: number) => txf(v);
    // x: Menge der ersten Sorte (p1 bzw. Wasser), y: Menge der zweiten Sorte (p2)
    const sentence = wasser ? `Aus ${ctx.ausNull(p.p2)} sollen ${ctx.prod(T, p.t)} entstehen.` : `Aus ${ctx.aus(p.p1, p.p2)} sollen ${ctx.prod(T, p.t)} entstehen.`;
    const varOpts: Opt[] = [
      { text: `x: Menge ${wasser ? ctx.zero : "der " + fmt(p.p1) + " %igen Sorte"} in ${u}, y: Menge der ${fmt(p.p2)} %igen Sorte in ${u}` },
      { text: `x: Menge der ${fmt(p.p2)} %igen Sorte in ${u}, y: Menge ${wasser ? ctx.zero : "der " + fmt(p.p1) + " %igen Sorte"} in ${u}`, message: "Lege x für die zuerst genannte Zutat fest, y für die zweite.", why: "Jede Variable steht für eine feste Sorte; die Festlegung gilt für alle Gleichungen.", next: "Lege fest: x für die erste, y für die zweite Sorte.", short: "Variablen festlegen." },
      { text: `x: ${fmt(p.t)} %, y: ${fmt(T)} ${u}`, message: "Die Variablen stehen für die gesuchten Mengen der beiden Sorten.", why: "Gesucht sind die Mengen der beiden Ausgangsstoffe, nicht die Prozentzahl oder die Gesamtmenge.", next: "Was sollst du berechnen?", short: "Gesuchte Mengen wählen." },
    ].map((o) => ({ ...o, row: 0 }));
    const s1 = step("Lege die Variablen fest: x für die zuerst genannte Zutat, y für die zweite.", [text(sentence), pickOne(rng, varOpts[0], varOpts.slice(1))], (wasser ? `Lies den Satz noch einmal: Welche Zutat wird zuerst genannt, welche danach? Gesucht sind Mengen, gemessen in ${u}.` : `Aus ${fmt(p.p1)} % und ${fmt(p.p2)} % soll ${fmt(p.t)} % werden. Welche Sorte wird im Text zuerst genannt? Gesucht sind ihre Mengen in ${u}.`), varOpts[0].text,
      [wl("Gesucht", "Gesucht sind die Mengen der beiden Ausgangsstoffe.", undefined, [varOpts[0].text]), wl("Festlegung", `Alle Mengen in ${u}.`)]);
    const a1 = r6(p.p1 / 100), a2 = r6(p.p2 / 100);
    const rhs2 = r6((p.t * T) / 100);
    const I = { c: [1, 1, 0], r: T };
    const II = { c: [a1, a2, 0], r: rhs2 };
    const ansI = rowInput(I.c, I.r, ["x", "y", "z"]);
    const ansII = rowInput(II.c, II.r, ["x", "y", "z"]);
    const msI = dedupeEq(ansI, [
      em(`x+y=${num2(p.t)}`, "Die Summe der Mengen ist die Gesamtmenge, nicht die Prozentzahl.", "Gleichung I beschreibt die Menge der Mischung.", "Wie viel Mischung soll entstehen?", "Gesamtmenge beachten."),
      em(`x+y=${num2(rhs2)}`, `Das ist die Menge ${ctx.inhalt}, nicht die Gesamtmenge.`, "In Gleichung I stehen die Mengen der Lösungen, nicht der Inhaltsstoff.", "Wie viel Mischung soll entstehen?", "Gesamtmenge beachten."),
    ]);
    const msII = dedupeEq(ansII, [
      em(`${p.p1}x+${p.p2}y=${num2(rhs2)}`, "Rechne die Prozente als Dezimalzahl: 10 % = 0,1.", "Prozent heißt Hundertstel: Der Anteil ist die Prozentzahl geteilt durch 100.", "Teile die Prozentzahlen durch 100.", "Prozent als Dezimalzahl."),
      em(`${num2(a1)}x+${num2(a2)}y=${num2(p.t)}`, `Gemeint ist die Menge ${ctx.inhalt}, nicht die Prozentzahl.`, `Der Anteil ${fmt(p.t)} % bezieht sich auf die Gesamtmenge ${fmt(T)} ${u}.`, "Berechne den Anteil von der Gesamtmenge.", "Gemeint ist eine Menge."),
      em(`${num2(a2)}x+${num2(a1)}y=${num2(rhs2)}`, "Die Prozentzahlen gehören zu den Sorten in der Reihenfolge der Variablen.", "x und y stehen für feste Sorten; ihre Anteile gehören dazu.", "Welcher Anteil gehört zu x, welcher zu y?", "Anteile den Sorten zuordnen."),
    ].filter((m) => !wasser || !m.equation.includes(num2(a2) + "x+")));
    const ansII2 = wasser ? rowInput([0, a2, 0], rhs2, ["x", "y", "z"]) : ansII;
    // Bei Wasser: x ist Wasser (0 %), y die Lösung: Gleichung II enthält nur y
    const s2 = step("Stelle die Gleichung für die Gesamtmenge auf.", [text(sentence), text(`I: `, eqXYZ(ansI, msI))], `Beide Mengen zusammen ergeben ${fmt(T)} ${u}. Was steht also links in Gleichung I?`, `x + y = ${fmt(T)} ${u}`,
      [wl("Gesamtmenge", `Die Mengen der Sorten ergeben zusammen ${fmt(T)} ${u}.`, `x+y=${fT(T)}${U(u)}`), wl("Ergebnis", "Gleichung I: Menge", `x+y=${fT(T)}${U(u)}`)]);
    const lhsII = wasser ? `${fT(a2)}\\cdot y` : `${fT(a1)}\\cdot x+${fT(a2)}\\cdot y`;
    const s3 = step(`Stelle die Gleichung für den Gehalt an ${ctx.inhalt} auf.`, [text(sentence), text(`II: `, eqXYZ(ansII2, wasser ? dedupeEq(ansII2, [em(`${num2(a2)}x=${num2(rhs2)}`, `Der Gehalt kommt nur von der Lösung, nicht vom Zusatz (${ctx.zero}).`, "Die Menge der Lösung ist y, das Wasser x.", "Welche Variable steht für die Lösung?", "Gehalt nur von der Lösung."), em(`${num2(a2)}y=${num2(p.t)}`, `Gemeint ist die Menge ${ctx.inhalt}, nicht die Prozentzahl.`, `Der Anteil ${fmt(p.t)} % bezieht sich auf die Gesamtmenge ${fmt(T)} ${u}.`, "Berechne den Anteil von der Gesamtmenge.", "Gemeint ist eine Menge.")]) : msII))],
      `Der Anteil ${fmt(p.t)} % bezieht sich auf ${fmt(T)} ${u} Mischung. Wie viel ${ctx.inhalt} steckt darin?`, `${wasser ? fmt(a2) + "y" : fmt(a1) + "x + " + fmt(a2) + "y"} = ${fmt(rhs2)} ${u}`,
      [wl("Anteil", `${fmt(p.t)} % von ${fmt(T)} ${u} sind ${fmt(rhs2)} ${u} ${ctx.inhalt}.`, `${fT(p.t / 100)}\\cdot ${fT(T)}${U(u)}=${fT(rhs2)}${U(u)}`), wl("Gleichung II", `${ctx.inhalt} aus den Sorten: Anteil mal Menge.`, `${lhsII}=${fT(rhs2)}${U(u)}`)]);
    const s3r = wasser
      ? `Rechne zuerst ${fmt(p.t)} % von ${fmt(T)} ${u}: ${fmt(r6(p.t / 100))} · ${fmt(T)} ${u} = ${fmt(rhs2)} ${u}. Welcher Anteil von y ergibt ${fmt(rhs2)} ${u}?`
      : `Rechne zuerst ${fmt(p.t)} % von ${fmt(T)} ${u}: ${fmt(r6(p.t / 100))} · ${fmt(T)} ${u} = ${fmt(rhs2)} ${u}. Welche Anteile von x und y ergeben ${fmt(rhs2)} ${u}?`;
    // Lösen mit Einsetzen (Einheit in jeder Zeile)
    const x = p.x, y = p.y;
    const gwLines = [
      wl("Gleichung I umstellen", "Löse I nach x auf.", `\\begin{aligned}x&=${fT(T)}${U(u)}-y\\end{aligned}`),
      wl("Einsetzen", wasser ? "Setze in II ein: Hier steht nur y." : "Setze x in II ein.", wasser ? `\\begin{aligned}${fT(a2)}\\cdot y&=${fT(rhs2)}${U(u)}\\\\ y&=${fT(y)}${U(u)}\\end{aligned}` : `\\begin{aligned}${fT(a1)}\\cdot(${fT(T)}${U(u)}-y)+${fT(a2)}\\cdot y&=${fT(rhs2)}${U(u)}\\\\ ${fT(r6(a1 * T))}${U(u)}-${fT(a1)}\\cdot y+${fT(a2)}\\cdot y&=${fT(rhs2)}${U(u)}\\\\ ${fT(r6(a2 - a1))}\\cdot y&=${fT(r6(rhs2 - a1 * T))}${U(u)}\\\\ y&=${fT(y)}${U(u)}\\end{aligned}`),
      wl("x berechnen", "Setze y in I ein.", `x=${fT(T)}${U(u)}-${fT(y)}${U(u)}=${fT(x)}${U(u)}`),
    ];
    const s4 = step("Löse das System.", [text(`I: x + y = ${fmt(T)} ${u}`), text(`II: ${wasser ? fmt(a2) + "y" : fmt(a1) + "x + " + fmt(a2) + "y"} = ${fmt(rhs2)} ${u}`),
      text("x = ", nn(x, [mis(y, "x steht für die zuerst genannte Zutat, y für die zweite.", "Die Festlegung der Variablen gilt für die Lösung.", "Prüfe, welche Variable zu welcher Sorte gehört.", 0, "Variablen zuordnen.")].filter((m) => m.value !== x), { unit: u }), "   y = ", nn(y, [mis(x, "x steht für die zuerst genannte Zutat, y für die zweite.", "Die Festlegung der Variablen gilt für die Lösung.", "Prüfe, welche Variable zu welcher Sorte gehört.", 0, "Variablen zuordnen.")].filter((m) => m.value !== y), { unit: u }))],
      `Beide Gleichungen gelten für dieselben ${fmt(T)} ${u}. Welchen Ausdruck für y liefert I, den du in II einsetzen kannst?`, `x = ${fmt(x)} ${u}, y = ${fmt(y)} ${u}`,
      [...gwLines, wl("Probe", "Beide Gleichungen sind erfüllt.", `\\begin{aligned}${fT(x)}${U(u)}+${fT(y)}${U(u)}&=${fT(T)}${U(u)}\\\\ ${wasser ? "" : fT(a1) + "\\cdot " + fT(x) + U(u) + "+"}${fT(a2)}\\cdot ${fT(y)}${U(u)}&=${fT(rhs2)}${U(u)}\\end{aligned}`)]);
    const s4r = `Aus I folgt y = ${fmt(T)} ${u} − x. Setze das in II ein.`;
    return { context: `gemisch-lgs ${level} ${ctx.key}`, steps: [s1, s2, { ...s3, hintRetry: s3r }, { ...s4, hintRetry: s4r }] };
  }
  // Stufe 3: Preise (Mischung aus zwei Sorten); Variante B: Mischungsverhältnis
  const PREIS = [
    { key: "kaffee", what: "Kaffee", a: [6, 7, 8, 9], b: [12, 14, 16, 18], ziel: "Kaffeemischung" },
    { key: "tee", what: "Tee", a: [10, 12, 15, 20], b: [24, 30, 36, 40], ziel: "Teemischung" },
    { key: "nuesse", what: "Nüsse", dat: "Nüssen", a: [6, 8, 10], b: [14, 16, 20], ziel: "Nussmischung" },
    { key: "reis", what: "Reis", a: [2, 3, 4], b: [6, 8, 10], ziel: "Reismischung" },
  ].map((c) => ({ ...c, sorte: (t: string) => `${(c as { dat?: string }).dat ?? c.what} der Sorte ${t}` }));
  const ctx = pick(rng, PREIS);
  const par = retry(() => {
    const pa = pick(rng, ctx.a), pb = pick(rng, ctx.b);
    const share = pick(rng, [0.25, 0.4, 0.5, 0.6, 0.75]);
    const pt = r6(pa * share + pb * (1 - share));
    if (!isInt(pt) || pt <= pa || pt >= pb) return null;
    const G = pick(rng, [8, 10, 12, 16, 20, 25, 40, 50]);
    const x = r6(G * share), y = r6(G - x);
    return isInt(x) && isInt(y) ? { pa, pb, pt, G, x, y, share } : null;
  });
  const askRatio = coin(rng);
  if (!askRatio) {
    const sentence = `${par.G} kg ${ctx.ziel} zu ${par.pt} € je kg sollen aus ${ctx.sorte("A")} (${par.pa} € je kg) und ${ctx.sorte("B")} (${par.pb} € je kg) gemischt werden.`;
    const varOpts: Opt[] = [
      { text: "x: Menge der Sorte A in kg, y: Menge der Sorte B in kg" },
      { text: "x: Preis der Sorte A in €, y: Preis der Sorte B in €", message: "Die Preise sind gegeben; gesucht sind die Mengen.", why: "Variablen stehen für die gesuchten Größen.", next: "Was sollst du berechnen?", short: "Gesuchte Mengen wählen.", row: 0 },
      { text: `x: Menge der Mischung in kg, y: Preis der Mischung in €`, message: "Menge und Preis der Mischung sind gegeben.", why: "Gesucht sind die Mengen der beiden Sorten.", next: "Was sollst du berechnen?", short: "Gesuchte Mengen wählen.", row: 0 },
    ];
    const s1 = step("Lege die Variablen fest.", [text(sentence), pickOne(rng, varOpts[0], varOpts.slice(1))], `Die Preise ${fmt(par.pa)} € und ${fmt(par.pb)} € je kg stehen schon da. Was an Sorte A und B kennst du noch nicht?`, varOpts[0].text, [wl("Gesucht", "Gesucht sind die Mengen von A und B.", undefined, [varOpts[0].text]), wl("Einheit", "Mengen in kg, Preise in € je kg.")]);
    const ansI = rowInput([1, 1, 0], par.G, ["x", "y", "z"]);
    const rhsP = r6(par.pt * par.G);
    const ansII = rowInput([par.pa, par.pb, 0], rhsP, ["x", "y", "z"]);
    const s2 = step("Stelle die Gleichung für die Menge auf.", [text(sentence), text("I: ", eqXYZ(ansI, dedupeEq(ansI, [em(`x+y=${par.pt}`, "Die Summe der Mengen ist die Gesamtmenge, nicht der Preis.", "Gleichung I beschreibt die Menge der Mischung in kg.", "Wie viel Mischung soll entstehen?", "Gesamtmenge beachten."), em(`x+y=${rhsP}`, "Das sind die Gesamtkosten, nicht die Menge.", "Gleichung I beschreibt die Menge in kg.", "Wie viel Mischung soll entstehen?", "Gesamtmenge beachten.")])))], `Beide Mengen zusammen ergeben ${par.G} kg. Was steht damit links in Gleichung I?`, `x + y = ${par.G} kg`,
      [wl("Menge", `Die Mengen ergeben zusammen ${par.G} kg.`, `x+y=${par.G}${U("kg")}`), wl("Gleichung I", "Menge in kg", `x+y=${par.G}${U("kg")}`)]);
    const s3 = step("Stelle die Gleichung für die Kosten auf.", [text(sentence), text("II: ", eqXYZ(ansII, dedupeEq(ansII, [em(`${par.pa}x+${par.pb}y=${par.pt}`, "Gemeint sind die Gesamtkosten, nicht der Preis je kg.", `Die ${par.G} kg kosten zusammen ${fmt(rhsP)} €.`, "Rechne: Preis je kg mal Menge.", "Gesamtkosten beachten."), em(`${par.pb}x+${par.pa}y=${rhsP}`, "Die Preise gehören zu den Sorten in der Reihenfolge der Variablen.", "x steht für A, y für B.", "Welcher Preis gehört zu x, welcher zu y?", "Preise den Sorten zuordnen.")])))],
      `Was kosten x kg Sorte A und y kg Sorte B zusammen? Vergleiche mit dem Gesamtpreis der ${par.G} kg.`, `${fmt(par.pa)}x + ${fmt(par.pb)}y = ${fmt(rhsP)} €`,
      [wl("Gesamtkosten", `${par.G} kg zu ${par.pt} € je kg kosten ${fmt(rhsP)} €.`, `${par.G}${U("kg")}\\cdot ${par.pt}${U("€/kg")}=${fmt(rhsP)}${U("€")}`), wl("Gleichung II", "Kosten der Sorten: Preis je kg mal Menge.", `${par.pa}\\cdot x+${par.pb}\\cdot y=${fmt(rhsP)}${U("€")}`)]);
    const lines = [
      wl("Gleichung I umstellen", "Löse I nach x auf.", `x=${par.G}${U("kg")}-y`),
      wl("Einsetzen", "Setze x in II ein.", `\\begin{aligned}${par.pa}\\cdot(${par.G}${U("kg")}-y)+${par.pb}\\cdot y&=${fmt(rhsP)}${U("€")}\\\\ ${par.pb - par.pa}\\cdot y&=${fmt(rhsP - par.pa * par.G)}${U("€")}\\\\ y&=${par.y}${U("kg")}\\end{aligned}`),
      wl("x berechnen", "Setze y in I ein.", `x=${par.G}${U("kg")}-${par.y}${U("kg")}=${par.x}${U("kg")}`),
    ];
    const s4 = step("Löse das System.", [text(`I: x + y = ${par.G} kg`), text(`II: ${par.pa}x + ${par.pb}y = ${fmt(rhsP)} €`), text("x = ", nn(par.x, [mis(par.y, "x gehört zur Sorte A, y zur Sorte B.", "Die Festlegung der Variablen gilt für die Lösung.", "Prüfe, welche Variable zu welcher Sorte gehört.", 0, "Variablen zuordnen.")].filter((m) => m.value !== par.x), { unit: "kg" }), "   y = ", nn(par.y, [mis(par.x, "x gehört zur Sorte A, y zur Sorte B.", "Die Festlegung der Variablen gilt für die Lösung.", "Prüfe, welche Variable zu welcher Sorte gehört.", 0, "Variablen zuordnen.")].filter((m) => m.value !== par.y), { unit: "kg" }))],
      `Beide Gleichungen gelten für dieselben ${par.G} kg. Welchen Ausdruck für x liefert I, den du in II einsetzen kannst?`, `x = ${par.x} kg, y = ${par.y} kg`, [...lines, wl("Probe", "Beide Gleichungen sind erfüllt.", `\\begin{aligned}${par.x}${U("kg")}+${par.y}${U("kg")}&=${par.G}${U("kg")}\\\\ ${par.pa}\\cdot ${par.x}${U("kg")}+${par.pb}\\cdot ${par.y}${U("kg")}&=${fmt(rhsP)}${U("€")}\\end{aligned}`)]);
    const s3r = `Der Gesamtpreis ist ${fmt(par.pt)} € je kg · ${par.G} kg = ${fmt(rhsP)} €. Welche Terme mit x und y ergeben ${fmt(rhsP)} €?`;
    const s4r = `Aus I folgt x = ${par.G} kg − y. Setze das in II ein.`;
    return { context: `gemisch-lgs 3 preis ${ctx.key}`, steps: [{ ...s1, hintRetry: `Preis und Gesamtmenge (${par.G} kg) sind bekannt. Welche Angabe zu Sorte A und B fehlt, damit die ${par.G} kg entstehen?` }, s2, { ...s3, hintRetry: s3r }, { ...s4, hintRetry: s4r }] };
  }
  // Variante B: Verhältnis (Gesamtmenge unbekannt)
  const sentence = `Aus ${ctx.sorte("A")} (${par.pa} € je kg) und ${ctx.sorte("B")} (${par.pb} € je kg) soll eine ${ctx.ziel} zu ${par.pt} € je kg entstehen.`;
  const N = r6(par.pb - par.pt), M = r6(par.pt - par.pa); // x : y = N : M
  const g = gcd(N, M);
  const rn = N / g, rm = M / g;
  const eqAns = `${num2(par.pa)}x+${num2(par.pb)}y=${num2(par.pt)}x+${num2(par.pt)}y`;
  const s1 = step("Stelle die Gleichung für den Preis auf.", [text(sentence), text("x kg Sorte A und y kg Sorte B. Gleichung: ", eqXYZ(eqAns, dedupeEq(eqAns, [
    em(`${num2(par.pa)}x+${num2(par.pb)}y=${num2(par.pt)}`, "Die Kosten der Mischung sind der Preis je kg mal die Gesamtmenge x + y.", "Gemeint ist ein Preis für die ganze Mischung: Preis je kg mal (x + y).", "Wie viel kg hat die Mischung insgesamt?", "Gesamtmenge x + y beachten."),
    em(`${num2(par.pb)}x+${num2(par.pa)}y=${num2(par.pt)}x+${num2(par.pt)}y`, "Die Preise gehören zu den Sorten in der Reihenfolge der Variablen.", "x steht für A, y für B.", "Welcher Preis gehört zu x, welcher zu y?", "Preise den Sorten zuordnen."),
  ])))], `Die Mischung kostet ${fmt(par.pt)} € je kg; sie besteht aus x kg A und y kg B. Wie viele kg sind das zusammen?`, `${fmt(par.pa)}x + ${fmt(par.pb)}y = ${fmt(par.pt)}(x + y)`,
  [wl("Kosten", "Kosten der Sorten: Preis je kg mal Menge.", `${par.pa}\\cdot x+${par.pb}\\cdot y`), wl("Gleichung", `Die Mischung hat ${par.G === 0 ? "" : ""}x + y kg und kostet ${fmt(par.pt)} € je kg.`, `${par.pa}\\cdot x+${par.pb}\\cdot y=${par.pt}\\cdot (x+y)`)]);
  const lhs = r6(par.pt - par.pa), rhs = r6(par.pb - par.pt);
  const s2 = step("Forme die Gleichung um.", [text(`${fmt(par.pa)}x + ${fmt(par.pb)}y = ${fmt(par.pt)}x + ${fmt(par.pt)}y`), text("Sortiert gilt: ", eqXYZ(`${num2(lhs)}x=${num2(rhs)}y`, []))],
    `Auf beiden Seiten steht der Preis ${fmt(par.pt)} € je kg. Bringe x-Terme nach links, y-Terme nach rechts.`, `${fmt(lhs)}x = ${fmt(rhs)}y`,
    [wl("Sortieren", "x-Terme links, y-Terme rechts.", `\\begin{aligned}${par.pa}x-${par.pt}x&=${par.pt}y-${par.pb}y\\\\ ${par.pa - par.pt}x&=${par.pt - par.pb}y\\end{aligned}`), wl("Vorzeichen", "Multipliziere mit −1.", `${lhs}x=${rhs}y`)]);
  const grp = mb().t("\\frac{x}{y}=").frac(rn, rm, { decimal: false }).done();
  if (grp.groups?.[0] && grp.groups[0].kind === "frac") grp.groups[0].texts = { kehrwert: "Das Verhältnis ist vertauscht: Die Sorte, die näher am Zielpreis liegt, braucht den größeren Anteil." };
  const s3 = step("Gib das Mischungsverhältnis an.", [text(`${fmt(lhs)}x = ${fmt(rhs)}y`), text("Verhältnis x : y (Sorte A zu Sorte B) als Bruch, gekürzt:"), grp],
    `Welcher Bruch bleibt links, wenn du durch y und durch ${fmt(lhs)} teilst?`, `x : y = ${rn} : ${rm}`,
    [wl("Umformen", "Teile durch y und durch den Faktor vor x.", `\\frac{x}{y}=\\frac{${rhs}}{${lhs}}`), wl("Kürzen", `Kürze: x : y = ${rn} : ${rm}.`, `\\frac{x}{y}=\\frac{${rn}}{${rm}}`)]);
  return { context: `gemisch-lgs 3 verhaeltnis ${ctx.key}`, steps: [s1, s2, s3] };
});

// ===========================================================================
// gemisch-mischungskreuz

function kreuzTex(p1: number, p2: number, t: number, a: number | null, b: number | null) {
  return `\\begin{array}{ccc} ${txf(p1)}\\,\\% & \\searrow & ${a === null ? "\\slot{0}" : txf(a)} \\\\ & ${txf(t)}\\,\\% & \\\\ ${txf(p2)}\\,\\% & \\nearrow & ${b === null ? "\\slot{1}" : txf(b)} \\end{array}`;
}

def("gemisch-mischungskreuz", (level, rng) => {
  const ctx = pick(rng, LOESUNGEN);
  const par = retry(() => {
    if (level === 1) {
      const p1 = pick(rng, [10, 20, 25, 30, 40]); const p2 = pick(rng, [50, 60, 70, 80, 90]); const t = pick(rng, [30, 40, 50, 60, 70].filter((v) => v > p1 && v < p2));
      return t ? { p1, p2, t } : null;
    }
    if (level === 2) {
      const p2 = pick(rng, [20, 30, 40, 50, 60, 80]); const t = pick(rng, [5, 10, 15, 20, 25, 30, 40].filter((v) => v < p2));
      return t ? { p1: 0, p2, t } : null;
    }
    const p1 = pick(rng, [2.5, 7.5, 12.5, 17.5, 22.5]); const p2 = pick(rng, [30, 40, 50, 60]); const t = pick(rng, [15, 20, 25, 30, 35, 45].filter((v) => v > p1 && v < p2));
    return t ? { p1, p2, t } : null;
  });
  const wasser = level === 2;
  const d1 = r6(par.p2 - par.t), d2 = r6(par.t - par.p1); // Teile der p1- bzw. der p2-Sorte
  const scale = level === 3 ? 2 : 1;
  const g = gcd(d1 * scale, d2 * scale);
  const r1 = (d1 * scale) / g, r2 = (d2 * scale) / g;
  const sentence = wasser
    ? `Aus ${ctx.ausNull(par.p2)} soll eine Mischung mit ${fmt(par.t)} % ${ctx.inhalt} entstehen: In welchem Verhältnis wird gemischt?`
    : `Aus ${ctx.aus(par.p1, par.p2)} soll eine Mischung mit ${fmt(par.t)} % ${ctx.inhalt} entstehen: In welchem Verhältnis wird gemischt?`;
  const nameA = wasser ? ctx.zero : `${fmt(par.p1)} %ige Sorte`;
  const gapsK = (): { content: Content } => {
    const k = mb().t("\\begin{array}{ccc} ").t(`${txf(par.p1)}\\,\\% & \\searrow & `);
    k.g(nn(d1, [mis(d2, "Oben steht der Abstand zwischen dem Ziel und dem Wert unten.", "Im Mischungskreuz gehört zu jeder Zeile der Abstand des Ziels zum Wert der anderen Zeile.", "Rechne: Abstand zwischen dem Ziel und dem Wert in der unteren Zeile.", 1, "Abstand zum anderen Wert.")].filter((m) => m.value !== d1), { decimal: true }));
    k.t(` \\\\ & ${txf(par.t)}\\,\\% & \\\\ ${txf(par.p2)}\\,\\% & \\nearrow & `);
    k.g(nn(d2, [mis(d1, "Unten steht der Abstand zwischen dem Ziel und dem Wert oben.", "Im Mischungskreuz gehört zu jeder Zeile der Abstand des Ziels zum Wert der anderen Zeile.", "Rechne: Abstand zwischen dem Ziel und dem Wert in der oberen Zeile.", 1, "Abstand zum anderen Wert.")].filter((m) => m.value !== d2), { decimal: true }));
    k.t(" \\end{array}");
    return { content: k.done() };
  };
  const s1 = step("Fülle das Mischungskreuz aus.", [text(sentence), gapsK().content], `Rechts oben steht der Abstand zwischen ${fmt(par.t)} % und ${fmt(par.p2)} %. Welche der beiden Zahlen ist größer?`, `${fmt(d1)} und ${fmt(d2)}`,
    [wl("Unterschiede", `Ziel ${fmt(par.t)} % und Werte ${fmt(par.p1)} % bzw. ${fmt(par.p2)} %.`, `\\begin{aligned}${txf(par.p2)}-${txf(par.t)}&=${txf(d1)}\\\\ ${txf(par.t)}-${txf(par.p1)}&=${txf(d2)}\\end{aligned}`), wl("Kreuz", "Die Unterschiede stehen diagonal gegenüber.", kreuzTex(par.p1, par.p2, par.t, d1, d2))]);
  const s2 = step("Gib das Verhältnis gekürzt an.", [text(`Die Teile verhalten sich wie ${fmt(d1)} : ${fmt(d2)}.`), text(`${nameA} : ${fmt(par.p2)} %ige Sorte = `, nn(r1, [mis(d1 * scale, "Kürze das Verhältnis, so weit es geht.", "Ein Verhältnis ändert sich nicht, wenn man beide Zahlen durch dieselbe Zahl teilt.", "Teile beide Zahlen durch ihren größten gemeinsamen Teiler.", 1, "Vollständig kürzen."), mis(r2, "Prüfe die Reihenfolge: Die Sorte näher am Ziel braucht den größeren Anteil.", "Der erste Anteil gehört zur Sorte links oben.", "Welche Sorte ist links oben im Kreuz?", 1, "Reihenfolge beachten.")].filter((m) => m.value !== r1), { decimal: false }), " : ", nn(r2, [mis(d2 * scale, "Kürze das Verhältnis, so weit es geht.", "Ein Verhältnis ändert sich nicht, wenn man beide Zahlen durch dieselbe Zahl teilt.", "Teile beide Zahlen durch ihren größten gemeinsamen Teiler.", 1, "Vollständig kürzen."), mis(r1, "Prüfe die Reihenfolge: Die Sorte näher am Ziel braucht den größeren Anteil.", "Der zweite Anteil gehört zur Sorte links unten.", "Welche Sorte ist links unten im Kreuz?", 1, "Reihenfolge beachten.")].filter((m) => m.value !== r2), { decimal: false }))],
    level === 3 ? `Die Teile sind ${fmt(d1)} und ${fmt(d2)}. Mit welcher Zahl machst du beide ganzzahlig?` : `Die Teile sind ${fmt(d1)} und ${fmt(d2)}. Durch welche Zahl teilst du beide?`, `${r1} : ${r2}`,
    [wl("Verhältnis", `${fmt(d1)} : ${fmt(d2)}`, `${txf(d1)}:${txf(d2)}`), ...(level === 3 ? [wl("Erweitern", "Multipliziere mit 2, damit nur ganze Zahlen stehen.", `${txf(d1)}:${txf(d2)}=${txf(d1 * 2)}:${txf(d2 * 2)}`)] : []), wl("Kürzen", `Kürze: ${r1} : ${r2}.`, `${r1}:${r2}`)]);
  return { context: `mischungskreuz ${level} ${ctx.key}`, steps: [s1, s2] };
});

// ===========================================================================
// gemisch-drei-sorten

interface Drei { key: string; what: string; ziel: string; items: { n: string; dat?: string; pl?: boolean; price: number; fat: number }[] }
const DREI: Drei[] = [
  { key: "muesli", what: "Müsli", ziel: "Müslimischung", items: [{ n: "Haferflocken", pl: true, price: 2, fat: 7 }, { n: "Nüsse", dat: "Nüssen", pl: true, price: 12, fat: 50 }, { n: "Rosinen", pl: true, price: 5, fat: 1 }] },
  { key: "tee", what: "Tee", ziel: "Teemischung", items: [{ n: "Schwarztee", price: 20, fat: 0 }, { n: "Grüntee", price: 30, fat: 0 }, { n: "Früchtetee", price: 12, fat: 0 }] },
  { key: "duenger", what: "Dünger", ziel: "Düngemischung", items: [{ n: "Sorte A", price: 4, fat: 10 }, { n: "Sorte B", price: 8, fat: 30 }, { n: "Sorte C", price: 14, fat: 5 }] },
];

def("gemisch-drei-sorten", (level, rng) => {
  const ctx = pick(rng, level === 3 ? DREI.filter((d) => d.key !== "tee") : DREI);
  const [A, B, C] = ctx.items;
  const nm = (i: number) => ctx.items[i].n;
  const sol = retry(() => {
    const pick3 = () => (level === 3 ? randInt(rng, 2, 14) / 2 : randInt(rng, 1, 8));
    const x = pick3(), y = pick3(), z = pick3();
    const G = r6(x + y + z);
    if (new Set([x, y, z]).size < 2) return null;
    const P = r6(A.price * x + B.price * y + C.price * z);
    const F = r6(A.fat * x + B.fat * y + C.fat * z); // Fett in kg·%
    const det = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const q = r6((z / G) * 100);
    const rows = level === 3 ? [[1, 1, 1], [A.price, B.price, C.price], [A.fat, B.fat, C.fat]] : [[1, 1, 1], [A.price, B.price, C.price], [-q / 100, -q / 100, 1 - q / 100]];
    if (Math.abs(det(rows)) < 1e-6) return null;
    if (level === 3 && (A.fat === B.fat || F / G > 60 || !isTerminating(F / G, 1))) return null;
    if (level === 2 && (!isInt(q) || q > 40)) return null;
    if (level === 1 && (z < 1 || z > 4)) return null;
    return { x, y, z, G, P, F, q };
  });
  const dt = (i: number) => ctx.items[i].dat ?? ctx.items[i].n;
  const sentenceBase = `Eine ${ctx.ziel} besteht aus ${dt(0)} (${fmt(A.price)} € je kg), ${dt(1)} (${fmt(B.price)} € je kg) und ${dt(2)} (${fmt(C.price)} € je kg).`;
  const varTxt = `x: Menge ${nm(0)} in kg, y: Menge ${nm(1)} in kg, z: Menge ${nm(2)} in kg`;
  const solLine = (xs: number[], names: string[]) => names.map((nme, i) => `${nme} = ${fmt(xs[i])} kg`).join(", ");
  const R = (c: number[], r: number) => rowInput(c, r, ["x", "y", "z"]);
  if (level === 1) {
    const sentence = `${sentenceBase} ${fmt(sol.G)} kg der Mischung kosten ${fmt(sol.P)} €. Davon sind ${fmt(sol.z)} kg ${nm(2)}.`;
    const ansI = R([1, 1, 0], r6(sol.G - sol.z));
    const rhs2 = r6(sol.P - C.price * sol.z);
    const ansII = R([A.price, B.price, 0], rhs2);
    const s1 = step("Stelle die Gleichung für die Menge auf.", [text(sentence), text(`x: Menge ${nm(0)} in kg, y: Menge ${nm(1)} in kg`), text("I: ", eqXY(ansI, dedupeEq(ansI, [em(`x+y=${num2(sol.G)}`, `Die ${fmt(sol.z)} kg ${nm(2)} gehören auch zur Gesamtmenge: Sie fehlen hier.`, `Die Gesamtmenge ${fmt(sol.G)} kg besteht aus drei Teilen, x und y sind nur zwei davon.`, `Ziehe die ${fmt(sol.z)} kg ${nm(2)} ab.`, "Menge von z abziehen.")])))],
      
      `Die drei Mengen ergeben zusammen ${fmt(sol.G)} kg; ${fmt(sol.z)} kg davon sind ${nm(2)}. Was bleibt für x und y?`, `x + y = ${fmt(r6(sol.G - sol.z))} kg`,
      [wl("Gesamtmenge", `Alle drei Sorten zusammen: ${fmt(sol.G)} kg.`, `x+y+${txf(sol.z)}${U("kg")}=${txf(sol.G)}${U("kg")}`), wl("Gleichung I", `${nm(2)} bekannt: ${fmt(sol.z)} kg.`, `x+y=${txf(r6(sol.G - sol.z))}${U("kg")}`)]);
    const s2 = step("Stelle die Gleichung für die Kosten auf.", [text(sentence), text("II: ", eqXY(ansII, dedupeEq(ansII, [em(`${num2(A.price)}x+${num2(B.price)}y=${num2(sol.P)}`, `Die Kosten für ${nm(2)} gehören auch zu den Gesamtkosten: Sie fehlen hier.`, `Von den ${fmt(sol.P)} € entfallen ${fmt(r6(C.price * sol.z))} € auf ${nm(2)}.`, `Ziehe die Kosten für ${nm(2)} ab.`, "Kosten von z abziehen."), em(`${num2(B.price)}x+${num2(A.price)}y=${num2(rhs2)}`, "Die Preise gehören zu den Sorten in der Reihenfolge der Variablen.", "x steht für " + nm(0) + ", y für " + nm(1) + ".", "Welcher Preis gehört zu x?", "Preise zuordnen.")])))],
      `Preis je kg mal Menge: Die ${fmt(sol.P)} € gelten für alle drei Sorten. Was bleibt für x und y übrig?`, `${fmt(A.price)}x + ${fmt(B.price)}y = ${fmt(rhs2)} €`,
      [wl("Kosten von z", `${fmt(sol.z)} kg ${nm(2)} kosten ${fmt(r6(C.price * sol.z))} €.`, `${txf(sol.z)}${U("kg")}\\cdot ${txf(C.price)}${U("€/kg")}=${txf(r6(C.price * sol.z))}${U("€")}`), wl("Gleichung II", "Übrige Kosten für x und y.", `${txf(A.price)}x+${txf(B.price)}y=${txf(rhs2)}${U("€")}`)]);
    const lines = [wl("I umstellen", "Löse I nach x auf.", `x=${txf(r6(sol.G - sol.z))}${U("kg")}-y`), wl("Einsetzen", "Setze in II ein.", `\\begin{aligned}${txf(A.price)}\\cdot(${txf(r6(sol.G - sol.z))}${U("kg")}-y)+${txf(B.price)}\\cdot y&=${txf(rhs2)}${U("€")}\\\\ ${txf(r6(B.price - A.price))}\\cdot y&=${txf(r6(rhs2 - A.price * (sol.G - sol.z)))}${U("€")}\\\\ y&=${txf(sol.y)}${U("kg")}\\end{aligned}`), wl("x berechnen", "Setze y in I ein.", `x=${txf(r6(sol.G - sol.z))}${U("kg")}-${txf(sol.y)}${U("kg")}=${txf(sol.x)}${U("kg")}`)];
    const s3 = step("Löse das System.", [text(`I: x + y = ${fmt(r6(sol.G - sol.z))} kg`), text(`II: ${fmt(A.price)}x + ${fmt(B.price)}y = ${fmt(rhs2)} €`), text("x = ", nn(sol.x, [mis(sol.y, "x gehört zu " + dt(0) + ", y zu " + dt(1) + ".", "Die Festlegung der Variablen gilt für die Lösung.", "Welche Variable gehört zu welcher Sorte?", 0, "Variablen zuordnen.")].filter((m) => m.value !== sol.x), { unit: "kg" }), "   y = ", nn(sol.y, [mis(sol.x, "x gehört zu " + dt(0) + ", y zu " + dt(1) + ".", "Die Festlegung der Variablen gilt für die Lösung.", "Welche Variable gehört zu welcher Sorte?", 0, "Variablen zuordnen.")].filter((m) => m.value !== sol.y), { unit: "kg" }))],
      `I und II gelten für dieselben ${fmt(r6(sol.G - sol.z))} kg. Welchen Ausdruck für x liefert I, den du in II einsetzen kannst?`, solLine([sol.x, sol.y], [nm(0), nm(1)]), [...lines, wl("Probe", "Beide Gleichungen sind erfüllt.", `${txf(sol.x)}${U("kg")}+${txf(sol.y)}${U("kg")}=${txf(r6(sol.G - sol.z))}${U("kg")}`)]);
    const s1r = `Rechne zuerst ${fmt(sol.G)} kg − ${fmt(sol.z)} kg = ${fmt(r6(sol.G - sol.z))} kg. Welche Menge bleibt für x und y?`;
    const s2r = `Rechne zuerst ${fmt(sol.z)} kg · ${fmt(C.price)} € je kg = ${fmt(r6(C.price * sol.z))} € für ${nm(2)}. Welche Kosten bleiben dann für x und y?`;
    const s3r = `Aus I folgt x = ${fmt(r6(sol.G - sol.z))} kg − y. Setze das in II ein.`;
    return { context: `drei-sorten 1 ${ctx.key}`, steps: [{ ...s1, hintRetry: s1r }, { ...s2, hintRetry: s2r }, { ...s3, hintRetry: s3r }] };
  }
  const rowsMenge = { c: [1, 1, 1], r: sol.G };
  const rowsPreis = { c: [A.price, B.price, C.price], r: sol.P };
  let sentence: string, third: { c: number[]; r: number; label: string; ans: string; wrong: EqMistake[]; unit: string };
  if (level === 2) {
    const q = sol.q;
    const ansIII = `z=${num2(q / 100)}*(x+y+z)`;
    sentence = `${sentenceBase} ${fmt(sol.G)} kg der Mischung kosten ${fmt(sol.P)} €. ${nm(2)} ${C.pl ? "machen" : "macht"} ${fmt(q)} % der Mischung aus.`;
    third = { c: [-q / 100, -q / 100, 1 - q / 100], r: 0, label: "Anteil", ans: ansIII, unit: "kg", wrong: [em(`z=${num2(q / 100)}`, `Der Anteil gilt für die ganze Mischung ${fmt(sol.G)} kg, nicht für 1 kg.`, `${fmt(q)} % von der Gesamtmenge x + y + z sind ${nm(2)}.`, "Multipliziere den Anteil mit der Gesamtmenge.", "Anteil von der Gesamtmenge."), em(`z=${num2(q)}*(x+y+z)`, "Rechne die Prozentzahl als Dezimalzahl.", "Prozent heißt Hundertstel.", "Teile durch 100.", "Prozent als Dezimalzahl.")] };
  } else {
    const fp = r6((sol.F / sol.G));
    const ansIII = R([r6((A.fat - fp) * 10), r6((B.fat - fp) * 10), r6((C.fat - fp) * 10)], 0);
    sentence = `${sentenceBase} Die Mischung wiegt ${fmt(sol.G)} kg und kostet ${fmt(sol.P)} €. Sie enthält ${fmt(fp)} % ${ctx.key === "muesli" ? "Fett" : "Stickstoff"} (${nm(0)}: ${fmt(A.fat)} %, ${nm(1)}: ${fmt(B.fat)} %, ${nm(2)}: ${fmt(C.fat)} %).`;
    third = { c: [A.fat, B.fat, C.fat], r: r6(fp * sol.G), label: "Anteil", ans: ansIII, unit: "kg", wrong: [em(`${num2(A.fat / 100)}x+${num2(B.fat / 100)}y+${num2(C.fat / 100)}z=${num2(fp / 100)}`, "Gemeint ist der Anteil von der Gesamtmenge, nicht von einem kg.", `${fmt(fp)} % der ganzen Mischung ${fmt(sol.G)} kg.`, "Multipliziere mit der Gesamtmenge.", "Anteil von der Gesamtmenge."), em(`${num2(A.fat)}x+${num2(B.fat)}y+${num2(C.fat)}z=${num2(fp)}*(x+y+z)`, "Rechne die Prozentzahlen als Dezimalzahlen.", "Prozent heißt Hundertstel.", "Teile durch 100.", "Prozent als Dezimalzahl.")] };
  }
  const ansI = R(rowsMenge.c, rowsMenge.r), ansII = R(rowsPreis.c, rowsPreis.r);
  const labels = ["Gesamtmenge", "Gesamtkosten", level === 2 ? `Anteil ${nm(2)}` : "Anteil Inhaltsstoff"];
  const gapIII = eqXYZ(third.ans, dedupeEq(third.ans, third.wrong));
  const fields: Content[] = [text(`I (${labels[0]}): `, eqXYZ(ansI, dedupeEq(ansI, [em(`x+y+z=${num2(sol.P)}`, "Das sind die Kosten, nicht die Menge.", "Gleichung I beschreibt die Menge in kg.", "Wie viel kg Mischung entstehen?", "Menge in kg.")]))), text(`II (${labels[1]}): `, eqXYZ(ansII, dedupeEq(ansII, [em(`${num2(A.price)}x+${num2(B.price)}y+${num2(C.price)}z=${num2(sol.G)}`, "Gemeint sind die Gesamtkosten, nicht die Menge.", `Die ${fmt(sol.G)} kg kosten ${fmt(sol.P)} €.`, "Rechne: Preis je kg mal Menge.", "Gesamtkosten beachten."), em(`${num2(C.price)}x+${num2(B.price)}y+${num2(A.price)}z=${num2(sol.P)}`, "Die Preise gehören zu den Sorten in der Reihenfolge der Variablen.", "x: " + nm(0) + ", y: " + nm(1) + ", z: " + nm(2) + ".", "Welcher Preis gehört zu welcher Variable?", "Preise zuordnen.")]))), text(`III (${labels[2]}): `, gapIII)];
  const s1 = step("Stelle die drei Gleichungen auf.", [text(sentence), text(varTxt), ...fields], `Die ${fmt(sol.G)} kg und ${fmt(sol.P)} € stehen im Text. Welche Gleichung liefert jede Angabe für x, y und z?`, `I: x + y + z = ${fmt(sol.G)}; II: ${fmt(A.price)}x + ${fmt(B.price)}y + ${fmt(C.price)}z = ${fmt(sol.P)}; III: ${third.ans.replace(/-/g, "−").replace("*", " · ").replace(/\./g, ",")}`,
    [wl("Menge", `Alle Mengen zusammen: ${fmt(sol.G)} kg.`, `x+y+z=${txf(sol.G)}${U("kg")}`), wl("Kosten", "Preis je kg mal Menge, für jede Sorte.", `${txf(A.price)}x+${txf(B.price)}y+${txf(C.price)}z=${txf(sol.P)}${U("€")}`), wl("Anteil", level === 2 ? `${nm(2)} ist ${fmt(sol.q)} % der Mischung.` : "Der Anteil bezieht sich auf die ganze Mischung.", level === 2 ? `z=${txf(sol.q / 100)}\\cdot (x+y+z)` : `${txf(A.fat / 100)}x+${txf(B.fat / 100)}y+${txf(C.fat / 100)}z=${txf(r6(sol.F / sol.G / 100))}\\cdot (x+y+z)`)]);
  // System in ganzen Zahlen (Preise in ct, Anteile in %)
  const scaleRow = (c: number[], r: number): { c: number[]; r: number } => { const k = c.concat(r).reduce((acc, v) => { const q = ratio(Math.abs(v), 100); return q ? lcm(acc, q[1]) : acc; }, 1); return { c: c.map((v) => r6(v * k)), r: r6(r * k) }; };
  const rows3 = [rowsMenge, rowsPreis, scaleRow(third.c, third.r)].map((r) => ({ c: r.c, r: r.r }));
  const rowsInt = [rows3[0], rows3[1], rows3[2]];
  const gw = gaussWorked(["x", "y", "z"], rowsInt);
  const xs = [sol.x, sol.y, sol.z];
  const mk3 = (i: number): Mistake[] => [0, 1, 2].filter((j) => j !== i && xs[j] !== xs[i]).slice(0, 2).map((j) => mis(xs[j], "Prüfe die Zuordnung: Welcher Wert gehört zu welcher Sorte?", "Der Wert passt zu einer anderen Sorte.", "Setze deine Werte in die Gleichungen ein: Stimmen alle?", gw.lines.length, "Sorten zuordnen."));
  const s2 = step(level === 3 ? "Löse das System." : "Löse das System.", [text(`I: x + y + z = ${fmt(sol.G)}`), text(`II: ${fmt(A.price)}x + ${fmt(B.price)}y + ${fmt(C.price)}z = ${fmt(sol.P)}`), text(`III: ${level === 2 ? `z = ${fmt(sol.q / 100)} · (x + y + z)` : `${fmt(A.fat / 100)}x + ${fmt(B.fat / 100)}y + ${fmt(C.fat / 100)}z = ${fmt(r6(sol.F / sol.G / 100))} · (x + y + z)`}`),
    text("x = ", nn(sol.x, mk3(0), { unit: "kg" }), "   y = ", nn(sol.y, mk3(1), { unit: "kg" }), "   z = ", nn(sol.z, mk3(2), { unit: "kg" }))],
    level === 3
      ? `In III steht ${fmt(A.fat / 100)}x + ${fmt(B.fat / 100)}y + ${fmt(C.fat / 100)}z = ${fmt(r6(sol.F / sol.G / 100))} · (x + y + z). Welchen Term bringst du zuerst auf die andere Seite?`
      : `In III steht z allein. Setze für x + y + z den Wert ${fmt(sol.G)} kg aus I ein.`, solLine(xs, [nm(0), nm(1), nm(2)]),
    [wl("Hinweis", level === 2 ? "Gleichung III ist mit dem Faktor 100 und der Gesamtmenge auf ganze Zahlen gebracht." : "In Gleichung III stehen die Anteile in Prozent; die Gesamtmenge ist bekannt.", undefined, ["I: Menge in kg", "II: Kosten in €", level === 2 ? "III: Anteil von z an der Mischung" : "III: Prozentanteil mal Menge"]), ...gw.lines, wl("Probe", `Alle Gleichungen sind erfüllt (Mengen in kg).`, `\\begin{aligned}${txf(sol.x)}${U("kg")}+${txf(sol.y)}${U("kg")}+${txf(sol.z)}${U("kg")}&=${txf(sol.G)}${U("kg")}\\\\ ${txf(A.price)}\\cdot ${txf(sol.x)}+${txf(B.price)}\\cdot ${txf(sol.y)}+${txf(C.price)}\\cdot ${txf(sol.z)}&=${txf(sol.P)}${U("€")}\\end{aligned}`)]);
  const cIII = r6(sol.F / sol.G / 100);
  const s2r = level === 2
    ? `Setze in III die Gesamtmenge ein: z = ${fmt(sol.q / 100)} · ${fmt(sol.G)} kg. Wie viel ist z?`
    : `Multipliziere rechts aus: ${fmt(cIII)} · (x + y + z) = ${fmt(cIII)}x + ${fmt(cIII)}y + ${fmt(cIII)}z. Welchen Term bringst du zuerst nach links?`;
  const steps: Step[] = [s1, { ...s2, hintRetry: s2r }];
  if (level === 3) {
    const order = xs.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]);
    const big = order[0], small = order[2];
    const d3 = r6(big[0] - small[0]);
    steps.push(step("Beantworte die Kontrollfrage.", [text(`Wie viel kg mehr ${nm(big[1])} als ${nm(small[1])} enthält die Mischung?`), text(`Unterschied: `, nn(d3, [mis(big[0], "Gefragt ist der Unterschied, nicht die Menge einer Sorte.", "Der Unterschied ist die Differenz der beiden Mengen.", "Ziehe die kleinere von der größeren Menge ab.", 0, "Differenz bilden.")].filter((m) => m.value !== d3 && d3 !== 0), { unit: "kg" }))],
      `Bei ${nm(big[1])}: ${fmt(big[0])} kg, bei ${nm(small[1])}: ${fmt(small[0])} kg. Wie groß ist der Unterschied?`, `${fmt(d3)} kg`, [wl("Mengen", `${nm(big[1])}: ${fmt(big[0])} kg, ${nm(small[1])}: ${fmt(small[0])} kg.`), wl("Differenz", `${fmt(big[0])} kg − ${fmt(small[0])} kg = ${fmt(d3)} kg`, `${txf(big[0])}${U("kg")}-${txf(small[0])}${U("kg")}=${txf(d3)}${U("kg")}`)]));
  }
  return { context: `drei-sorten ${level} ${ctx.key}`, steps };
});
