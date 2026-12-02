// Jahrgang 12/13 · Kapitel 9.2 (Datei a, Teil 1): binkoeff-pfade-zaehlen, binkoeff-herleitung, binkoeff-berechnen-formel, binkoeff-rechner.
// Siehe scratchpad q/DESIGN-KAP9.md (9.2). Bausteine: util-k12-k9.ts, util-k12-k9a.ts, util-k12-k8.ts.

import type { BlockDef, Content, Inline, Mistake, Rng } from "../types";
import { keyless } from "@schule/luecken/src/content/helpers";
import {
  type MOpt,
  blk, choiceOpts, fml, nf, pick, pm, randInt, sample,  tableOf, text, until, wl,
} from "./util-k12-k8";
import { binomCoef } from "./util-k12-k9";
import { cntTex, step } from "./util-k12-k9a";

type Draft = ReturnType<BlockDef["generate"]>;
const fact = (a: number): number => (a <= 1 ? 1 : a * fact(a - 1));
const spaced = (v: number): string => (v >= 10000 ? String(v).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,") : String(v));
const nbsp = (v: number): string => (v >= 10000 ? String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : String(v));

// ---------------------------------------------------------------------------
// Kontexte für 0-1-Folgen
const FOLGEN: ((n: number) => string)[] = [
  (n) => `Ein Würfel wird ${n}-mal geworfen: 1 steht für Sechs, 0 für keine Sechs.`,
  (n) => `Man prüft ${n} Teile: 1 steht für defekt, 0 für in Ordnung.`,
  (n) => `Ein Bus hält an ${n} Haltestellen: 1 steht für „jemand steigt aus“, 0 für „niemand steigt aus“.`,
  (n) => `Eine Lehrerin kontrolliert ${n} Hefte: 1 steht für vollständig, 0 für unvollständig.`,
  (n) => `Ein Briefkasten wird an ${n} Tagen geleert: 1 steht für Post, 0 für keine Post.`,
  (n) => `Ein Spieler wirft ${n}-mal auf einen Korb: 1 steht für Treffer, 0 für Fehlwurf.`,
  (n) => `Man notiert ${n} Schüsse: 1 steht für Treffer, 0 für Fehlschuss.`,
  (n) => `Eine Münze wird ${n}-mal geworfen: 1 steht für Zahl, 0 für Wappen.`,
  (n) => `Ein Test hat ${n} Fragen: 1 steht für richtig beantwortet, 0 für falsch.`,
  (n) => `Eine Reihe hat ${n} Schalter: 1 steht für an, 0 für aus.`,
  (n) => `In einer Reihe stehen ${n} Sitzplätze: 1 steht für besetzt, 0 für frei.`,
  (n) => `Man notiert an ${n} Tagen: 1 steht für Regen, 0 für trocken.`,
];

// ===========================================================================
// binkoeff-pfade-zaehlen

const LEFT_K = (k: number): string => String(k);
function tafel(n: number, gapAt: Map<number, Inline>, hide: Set<number> = new Set()): Content {
  return tableOf([["Einsen k"], ["Anzahl der Folgen"]], Array.from({ length: n + 1 }, (_, k) => [[LEFT_K(k)], hide.has(k) ? ["?"] : [gapAt.get(k) ?? String(binomCoef(n, k))]]));
}
const zahlHint = (n: number, k: number): string => (k === 1 ? `Bei ${n} Plätzen: Auf wie vielen kann die einzige Eins stehen?` : k === n - 1 ? `Bei ${n} Plätzen: Auf wie vielen kann die einzige Null stehen?` : `Bei ${n} Plätzen und ${k} Einsen: Wie viele Plätze bleiben jeweils für die nächste Eins?`);
function zahlLine(n: number, k: number): { title: string; text: string; math: string } {
  const v = binomCoef(n, k);
  if (k === 1) return { title: "Platz der Eins", text: `Die einzige Eins kann auf jedem der ${n} Plätze stehen.`, math: `${cntTex(v, "Folge", "Folgen")}` };
  if (k === n - 1) return { title: "Platz der Null", text: `Mit nur einer Null kann sie auf jedem der ${n} Plätze stehen.`, math: `${cntTex(v, "Folge", "Folgen")}` };
  const parts = Array.from({ length: k }, (_, i) => n - i).join("\\cdot ");
  return { title: `${k} Einsen verteilen`, text: `Für die erste Eins gibt es ${n} Plätze, für die nächste einen weniger. Jede Auswahl wurde dabei ${fact(k)}-mal gezählt, deshalb wird durch ${Array.from({ length: k }, (_, i) => k - i).join(" · ")} geteilt.`, math: `\\frac{${parts}}{${Array.from({ length: k }, (_, i) => k - i).join("\\cdot ")}}=${cntTex(v, "Folge", "Folgen")}` };
}
const ordered = (n: number, k: number): number => { let r = 1; for (let i = 0; i < k; i++) r *= n - i; return r; };
const orderedMsg = "Zähle jede Auswahl nur einmal: Dieselben Plätze in anderer Reihenfolge ergeben dieselbe Folge.";
const orderedMis = (n: number, k: number): Mistake[] => (k >= 2 && k <= n - 2 ? [pm(ordered(n, k), orderedMsg, "Dieselben Plätze in anderer Reihenfolge ergeben dieselbe Folge.", "Teile durch die Zahl der Reihenfolgen.")] : []);
const rowsOf = (n: number): number[] => Array.from({ length: n + 1 }, (_, i) => binomCoef(n, i));
const sumWorked = (n: number): ReturnType<typeof wl> => wl("Summe", "Alle Anzahlen zusammen: Jede Folge hat genau eine Trefferzahl.", `${rowsOf(n).join("+")}=${cntTex(2 ** n, "Folge", "Folgen")}=2^{${n}}\\,\\text{Folgen}`);

function pfadeStufe1(rng: Rng): Draft {
  const n = pick(rng, [3, 4]);
  const k = pick(rng, Array.from({ length: n - 1 }, (_, i) => i + 1));
  const v = binomCoef(n, k);
  const ctx = pick(rng, FOLGEN)(n);
  const zl = zahlLine(n, k);
  const s1 = {
    ...step(`Wie viele Folgen mit genau ${k === 1 ? "einer Eins" : `${k} Einsen`} gibt es?`, [tafel(n, new Map([[k, nf(v, { mistakes: orderedMis(n, k) })]]), new Set(n - k !== k ? [n - k] : []))], zahlHint(n, k), `${v} Folgen`, [wl(zl.title, zl.text, zl.math)]),
    ...(k > 1 && k < n - 1 ? { hintRetry: `Für die erste Eins gibt es ${n} Plätze, für die zweite noch ${n - 1}. Zähle so ${k} Faktoren herunter.` } : {}),
  };
  const total = 2 ** n;
  const s2 = {
    ...step("Wie viele Folgen gibt es insgesamt? Addiere alle Anzahlen der Tafel.", [tafel(n, new Map()), text("Summe: ", nf(total, { mistakes: [pm(total - v, "Die ergänzte Zahl gehört zur Summe dazu.", "Alle Anzahlen der Tafel werden addiert, auch die zuerst ergänzte.", `Addiere alle ${n + 1} Zahlen.`)] }))],
      `Die rechte Spalte hat ${n + 1} Zahlen. Welche zwei addierst du zuerst?`, `${total} Folgen`, [sumWorked(n)]),
    hintRetry: `Addiere zuerst ${binomCoef(n, 0)} + ${binomCoef(n, 1)} = ${binomCoef(n, 0) + binomCoef(n, 1)}. Zähle dann die übrigen Zahlen der Tafel dazu.`,
  };
  return { intro: [text(`${ctx} Gesucht ist die Zahl der Folgen mit genau k Einsen.`)], steps: [s1, s2], context: `pfade1 ${n},${k}` };
}

function pfadeStufe2(rng: Rng): Draft {
  const n = pick(rng, [5, 6]);
  const inner = Array.from({ length: n - 1 }, (_, i) => i + 1);
  const [a, b] = sample(rng, inner, 2).sort((x, y) => x - y);
  const total = 2 ** n;
  const gaps = new Map<number, Inline>([[a, nf(binomCoef(n, a), { mistakes: orderedMis(n, a) })], [b, nf(binomCoef(n, b), { mistakes: orderedMis(n, b) })]]);
  const ctx = pick(rng, FOLGEN)(n);
  const hintK = [a, b].find((k) => k !== 1 && k !== n - 1) ?? a;
  const s1 = {
    ...step("Ergänze die fehlenden Anzahlen der Tafel.", [tafel(n, gaps, new Set([a, b].map((g) => n - g).filter((m) => m !== a && m !== b)))], zahlHint(n, hintK), `k = ${a}: ${binomCoef(n, a)}; k = ${b}: ${binomCoef(n, b)}`,
      [a, b].map((k) => { const l = zahlLine(n, k); return wl(`k = ${k}`, l.text, l.math); })),
    ...(hintK !== 1 ? { hintRetry: `Für k = ${hintK}: ${Array.from({ length: hintK }, (_, i) => n - i).join(" · ")} = ${Array.from({ length: hintK }, (_, i) => n - i).reduce((x, y) => x * y, 1)} zählt jede Auswahl mehrfach, weil die Reihenfolge der Einsen egal ist. Wie oft kommt jede Auswahl vor?` } : {}),
  };
  const s2 = {
    ...step("Wie viele Folgen gibt es insgesamt?", [tafel(n, new Map()), text("Summe: ", nf(total, { mistakes: [pm(total - binomCoef(n, a) - binomCoef(n, b), "Die ergänzten Zahlen gehören zur Summe dazu.", "Alle Anzahlen der Tafel werden addiert.", `Addiere alle ${n + 1} Zahlen.`)] }))],
      `Die rechte Spalte hat ${n + 1} Zahlen. Welche zwei addierst du zuerst?`, `${total} Folgen`, [sumWorked(n)]),
    hintRetry: `Addiere zuerst ${binomCoef(n, 0)} + ${binomCoef(n, 1)} = ${binomCoef(n, 0) + binomCoef(n, 1)}. Zähle dann die übrigen Zahlen der Tafel dazu.`,
  };
  return { intro: [text(`${ctx} Die Tafel zeigt, wie viele Folgen genau k Einsen haben.`)], steps: [s1, s2], context: `pfade2 ${n} ${a},${b}` };
}

function pfadeStufe3(rng: Rng): Draft {
  const n = pick(rng, [6, 7]);
  const vals = rowsOf(n);
  const total = 2 ** n;
  const inner = Array.from({ length: n - 1 }, (_, i) => i + 1);
  const [x, y] = sample(rng, inner, 2);
  type Plan = { k: number; how: "sym" | "pair" | "mid" };
  let plan: Plan[];
  if (x + y === n) plan = [{ k: x, how: "pair" }, { k: y, how: "sym" }];
  else {
    const mid = n % 2 === 0 ? n / 2 : -1;
    const symFirst = [x, y].filter((k) => k !== mid).map((k) => ({ k, how: "sym" as const }));
    plan = [...symFirst, ...[x, y].filter((k) => k === mid).map((k) => ({ k, how: "mid" as const }))];
  }
  const ctx = pick(rng, FOLGEN)(n);
  const filledBefore = (i: number): Set<number> => new Set(plan.slice(0, i).map((q) => q.k));
  const hide = (i: number): Set<number> => new Set(plan.slice(i + 1).map((q) => q.k));
  const symHint = (kk: number): string => `Bei ${n} Plätzen und ${kk} ${kk === 1 ? "Eins" : "Einsen"}: Welche Zahl steht an der anderen Seite der Mitte?`;
  const sumHint = `Alle Anzahlen zusammen ergeben ${total}. Was bleibt nach Abzug der bekannten Zahlen übrig, und wie verteilt es sich?`;
  const steps = plan.map((q, i) => {
    const { k, how } = q;
    const known = (j: number) => !plan.some((z) => z.k === j) || filledBefore(i).has(j);
    const others = vals.map((v, j) => (known(j) && j !== k && !(how === "pair" && j === n - k) ? v : 0)).reduce((aa, bb) => aa + bb, 0);
    let mistakes: Mistake[] = [];
    let lines: ReturnType<typeof wl>[];
    let hintRetry: string;
    if (how === "sym") {
      lines = [wl("Symmetrie", `${k === 1 ? "Eine Eins bedeutet" : `${k} Einsen bedeuten`} ${n - k === 1 ? "eine Null" : `${n - k} Nullen`}: Es gibt genauso viele Folgen mit ${n - k === 1 ? "einer Eins" : `${n - k} Einsen`}.`, `\\text{Anzahl}_{k=${k}}=\\text{Anzahl}_{k=${n - k}}=${cntTex(vals[k], "Folge", "Folgen")}`)];
      hintRetry = `Bei ${k === 1 ? "einer Eins" : `${k} Einsen`} bleiben ${n} − ${k} = ${n - k} Nullen. Suche dazu die passende Zeile der Tafel.`;
    } else if (how === "pair") {
      mistakes = [pm(2 * vals[k], "Das ist die Summe beider gesuchten Zahlen.", "Die gesuchte Zahl steht links und rechts der Mitte.", "Teile durch 2.")];
      lines = [wl("Aus der Summe", `Alle Anzahlen ergeben zusammen ${total}. Die zwei gesuchten Zahlen sind gleich groß.`, `${total}-${others}=${2 * vals[k]},\\quad ${2 * vals[k]}:2=${cntTex(vals[k], "Folge", "Folgen")}`)];
      hintRetry = `Alle Anzahlen ergeben zusammen ${total}. Die zwei gesuchten Zahlen sind gleich groß, also zählt jede die Hälfte des Restes.`;
    } else {
      const left = vals.slice(0, k).reduce((aa, bb) => aa + bb, 0);
      mistakes = [pm(total - left, "Beide Seiten der Mitte sind gleich groß: Ziehe jede der gegebenen Zahlen zweimal ab.", "Die Anzahlen links und rechts der Mitte sind gleich.", "Ziehe die Zahlen beider Seiten ab.")];
      lines = [wl("Aus der Summe", `Alle Anzahlen ergeben zusammen ${total}. Die gegebenen Zahlen links und rechts der Mitte werden abgezogen.`, `${total}-2\\cdot(${vals.slice(0, k).join("+")})=${cntTex(vals[k], "Folge", "Folgen")}`)];
      hintRetry = `Links der Mitte stehen zusammen ${left} Folgen. Diese Summe zählt auf beiden Seiten.`;
    }
    const tab = tableOf([["Einsen k"], ["Anzahl der Folgen"]], vals.map((v, j) => [[String(j)], j === k ? [nf(v, { mistakes })] : hide(i).has(j) ? ["?"] : [String(v)]]));
    return { ...step(`Wie viele Folgen gibt es mit genau ${k === 1 ? "einer Eins" : `${k} Einsen`}?`, [tab], how === "sym" ? symHint(k) : sumHint, `${vals[k]} Folgen`, lines), hintRetry };
  });
  const q = rng() < 0.5;
  const opts: MOpt[] = q
    ? [
      { text: "Die Zahlen sind symmetrisch: k und n − k Einsen gehören zu gleich vielen Folgen.", ok: true },
      { text: "Die Zahlen wachsen mit k immer weiter, bis zur letzten Zeile der Tafel.", ok: false, msg: "Nach der Mitte werden sie wieder kleiner." },
      { text: "Jede Zahl ist doppelt so groß wie die Zahl in der Zeile unmittelbar davor in der Tafel.", ok: false, msg: "Vergleiche zwei Nachbarzeilen: Das ist nicht das Doppelte." },
      { text: "Die Summe aller Zahlen ist n², also die Zahl der Plätze mal sich selbst.", ok: false, msg: `Die Summe ist hier ${total}, und n² wäre ${n * n}.` },
    ]
    : [
      { text: `Jede der 2${n === 6 ? "⁶" : "⁷"} Folgen hat genau eine Trefferzahl und wird genau einmal gezählt.`, ok: true },
      { text: "Es gibt n Plätze mit je 2 Möglichkeiten, deshalb werden n und 2 zu n + 2 Folgen addiert.", ok: false, msg: "Bei n Plätzen mit je 2 Möglichkeiten werden die Möglichkeiten multipliziert, nicht addiert." },
      { text: "Die Summe ist immer das Doppelte der größten Zahl in der Tafel.", ok: false, msg: "Das Doppelte der größten Zahl ist kleiner als die Summe." },
      { text: `Die Summe ist ${n}², weil es ${n} Plätze gibt und jeder Platz einmal mitzählt.`, ok: false, msg: `${n}² ist ${n * n}, die Summe ist ${total}.` },
    ];
  const full = tableOf([["Einsen k"], ["Anzahl der Folgen"]], vals.map((v, k) => [[String(k)], [String(v)]]));
  const s3 = {
    ...step(q ? "Was fällt an der Tafel auf?" : `Warum ist die Summe aller Anzahlen ${total}?`, [full, choiceOpts(rng, opts)],
      q ? `Vergleiche in der Tafel mit ${n} Plätzen die Zahlen links und rechts der Mitte.` : `Wähle eine der ${total} Folgen und suche sie in der Tafel: Wie oft kommt sie in der Summe vor?`, q ? "Die Tafel ist symmetrisch." : "Jede Folge wird genau einmal gezählt.",
      [wl(q ? "Symmetrie" : "Summe", q ? "k Einsen bedeuten n − k Nullen: Folgen mit k und mit n − k Einsen lassen sich einander zuordnen." : `Zu jeder der 2^{${n}} Folgen gehört genau eine Trefferzahl.`.replace("2^{" + n + "}", "2" + (n === 6 ? "⁶" : "⁷")), q ? `\\text{Anzahl}_{k}=\\text{Anzahl}_{n-k}` : `${vals.join("+")}=${cntTex(total, "Folge", "Folgen")}=2^{${n}}\\,\\text{Folgen}`)]),
    hintRetry: q
      ? `Bei ${n} Plätzen haben 0 Treffer und ${n} Treffer je genau eine Folge. Prüfe, ob das Muster für weitere Paare gilt.`
      : `Die Zeile mit 0 Treffern hat eine Folge, die Zeile mit 1 Treffer hat ${n}. Jede Folge gehört zu genau einer Zeile.`,
  };
  return { intro: [text(`${ctx} Die Tafel zeigt, wie viele Folgen genau k Einsen haben. Alle Anzahlen zusammen ergeben ${total}.`)], steps: [...steps, s3], context: `pfade3 ${n} ${x},${y} ${q}` };
}
export const pfadeBlock: BlockDef = blk("binkoeff-pfade-zaehlen", (level, rng) => (level === 1 ? pfadeStufe1(rng) : level === 2 ? pfadeStufe2(rng) : pfadeStufe3(rng)));

// ===========================================================================
// binkoeff-herleitung

const PLAETZE: ((n: number, k: number) => string)[] = [
  (n, k) => `Auf einem Streifen mit ${n} Kästchen sollen ${k} Kästchen markiert werden.`,
  (n, k) => `Ein Schlüssel hat ${n} Stifte, ${k} davon sollen gesetzt sein.`,
  (n, k) => `In einer Reihe mit ${n} Sitzen sollen ${k} Sitze besetzt sein.`,
  (n, k) => `Von ${n} Lampen in einer Reihe sollen ${k} leuchten.`,
  (n, k) => `Von ${n} Schaltern in einer Reihe sollen ${k} angeschaltet werden.`,
  (n, k) => `Auf einem Zahlenband mit ${n} Feldern werden ${k} Felder rot gefärbt.`,
  (n, k) => `Auf ${n} Haltestellen einer Linie soll an ${k} Haltestellen ein Plakat hängen.`,
  (n, k) => `In einem Test mit ${n} Aufgaben sollen genau ${k} Aufgaben richtig gelöst werden.`,
];
/** Reihe der n Plätze, nummeriert und leer (keine fertige Folge eingezeichnet); bei Sitzen als Stühle */
const placesPic = (ctx: (n: number, k: number) => string, n: number, marks?: { at: number; color: "coral" | "blue"; text: string }[]): Content =>
  keyless({ t: "chance", devices: [{ k: "slots", n, numbered: true, ...(ctx === PLAETZE[2] ? { seats: true } : {}), ...(marks ? { marks } : {}) }] });
/** Beispielbelegung mit der roten und der blauen Eins (swap: vertauscht) – zeigt die Unterscheidbarkeit, nicht die Anzahl */
const redBlue = (n: number, swap = false): { at: number; color: "coral" | "blue"; text: string }[] => {
  const a = 2, b = Math.min(n, 4);
  return [{ at: a, color: swap ? "blue" : "coral", text: "1" }, { at: b, color: swap ? "coral" : "blue", text: "1" }];
};
const cond = (vals: number[]): string => `x = ${vals.join(" or x = ")}`;
const slotNum = (answer: number, accept: number[], group: string, mistakes: Mistake[] = []) => nf(answer, { accept: cond(accept), distinct: group, mistakes });
const prodDown = (n: number, k: number): number[] => Array.from({ length: k }, (_, i) => n - i);

function herleitungStufe1(rng: Rng): Draft {
  const n = randInt(rng, 4, 12);
  const ctx = pick(rng, PLAETZE);
  const intro = [text(`${ctx(n, 2)} Die beiden Einsen sind zuerst unterscheidbar (rot und blau).`), placesPic(ctx, n, redBlue(n))];
  const f = prodDown(n, 2);
  const val = binomCoef(n, 2);
  const s1 = step("Wie viele Möglichkeiten gibt es für die Plätze der roten und der blauen Eins? Ergänze die Zähler-Faktoren in beliebiger Reihenfolge.", [fml([`\\text{Möglichkeiten:}\\;`, nf(f[0], { accept: cond(f), distinct: "z" }), "\\cdot ", nf(f[1], { accept: cond(f), distinct: "z" })])],
    `Für die rote Eins gibt es ${n} Plätze. Wie viele bleiben für die blaue Eins?`, `${f[0]} · ${f[1]}`,
    [wl("Plätze zählen", `Für die rote Eins gibt es ${n} Plätze, für die blaue ${n - 1}.`, `${n}\\cdot ${n - 1}=${n * (n - 1)}`)]);
  const s2 = {
    ...step("Jede Folge wurde mehrfach gezählt. Ergänze den Nenner und den Wert.", [fml([`\\binom{${n}}{2}=\\frac{${n}\\cdot ${n - 1}}{`, nf(2), "}=", nf(val, { mistakes: [pm(n * (n - 1), "Fast: Jede Folge wurde noch doppelt gezählt.", "Rot und blau lassen sich vertauschen, ohne dass sich die Folge ändert.", "Teile durch die Zahl der Möglichkeiten, die zwei Einsen zu vertauschen.")] })])],
      `Bei ${n} Plätzen: Die beiden Einsen lassen sich auf wie viele Arten vertauschen?`, `(n über 2) = ${val}`,
      [{ ...wl("Vertauschen", "Rot und blau lassen sich auf 2 Arten vertauschen, die Folge bleibt gleich.", `\\binom{${n}}{2}=\\frac{${n}\\cdot ${n - 1}}{2\\cdot 1}=\\frac{${n * (n - 1)}}{2}=${cntTex(val, "Möglichkeit", "Möglichkeiten")}`), show: [placesPic(ctx, n, redBlue(n)), placesPic(ctx, n, redBlue(n, true))] }]),
    hintRetry: `Beginne mit ${n} · ${n - 1} = ${n * (n - 1)}. Danach teilst du durch die Zahl der Vertauschungen.`,
  };
  const opts: MOpt[] = [
    { text: "Die zwei Einsen kann man auf 2 Arten vertauschen, ohne dass sich die Folge ändert.", ok: true },
    { text: "Es gibt nur 2 Nullen, deshalb wird durch deren Zahl geteilt.", ok: false, msg: "Die Zahl der Nullen hängt von n ab, nicht von k." },
    { text: "Es sind k = 2 Plätze belegt, deshalb halbiert man das Ergebnis jedes Mal.", ok: false, msg: "Das ist keine Begründung: Warum sollte man bei jedem k durch 2 teilen?" },
    { text: "Die Summe aller Folgen ist immer 2ⁿ, und diese Zahl muss halbiert werden, damit sie zur Auswahl passt.", ok: false, msg: "Das ist eine andere Aussage: Sie erklärt die Division durch 2 nicht." },
  ];
  const s3 = step("Warum teilt man durch 2?", [choiceOpts(rng, opts)], `Bei ${n} Plätzen: Welche zwei Zählungen ergeben dieselbe Folge?`, "Weil rot und blau vertauschbar sind.",
    [wl("Begründung", "Jede Folge mit zwei Einsen wurde zweimal gezählt: einmal mit rot vorn, einmal mit blau vorn.")]);
  return { intro, steps: [s1, s2, s3], context: `herl1 ${n}` };
}

function herleitungStufe2(rng: Rng): Draft {
  const n = randInt(rng, 5, 12);
  const ctx = pick(rng, PLAETZE);
  const intro = [text(`${ctx(n, 3)} Die drei Einsen sind zuerst unterscheidbar.`), placesPic(ctx, n)];
  const f = prodDown(n, 3);
  const val = binomCoef(n, 3);
  const g = [3, 2, 1];
  const s1 = step("Wie viele Möglichkeiten gibt es für die Plätze der drei Einsen? Ergänze die Faktoren in beliebiger Reihenfolge.", [fml([`\\text{Möglichkeiten:}\\;`, slotNum(f[0], f, "z"), "\\cdot ", slotNum(f[1], f, "z"), "\\cdot ", slotNum(f[2], f, "z")])],
    `Für die erste Eins gibt es ${n} Plätze. Wie viele bleiben für die zweite, wie viele für die dritte?`, f.join(" · "),
    [wl("Plätze zählen", `Für die erste Eins ${n} Plätze, für die zweite ${n - 1}, für die dritte ${n - 2}.`, `${f.join("\\cdot ")}=${f[0] * f[1] * f[2]}`)]);
  const s2 = {
    ...step("Jede Folge wurde mehrfach gezählt. Ergänze den Nenner (beliebige Reihenfolge) und den Wert.", [fml([`\\binom{${n}}{3}=\\frac{${f.join("\\cdot ")}}{`, slotNum(3, g, "n", [pm(6, "Fast: Es sind 3 Faktoren, nicht ihr Produkt.", "Schreibe die drei Faktoren einzeln.", "Schreibe die Zahl der Reihenfolgen als Produkt.")]), "\\cdot ", slotNum(2, g, "n"), "\\cdot ", slotNum(1, g, "n"), "}=", nf(val, { mistakes: [pm(f[0] * f[1] * f[2], "Teile noch durch die Zahl der Reihenfolgen der drei Einsen.", "Drei unterscheidbare Einsen lassen sich auf mehrere Arten vertauschen.", "Teile durch 3 · 2 · 1.")] })])],
      `Bei ${n} Plätzen: Auf wie viele Arten lassen sich drei unterscheidbare Einsen anordnen?`, `(n über 3) = ${val}`,
      [wl("Vertauschen", "Drei Einsen lassen sich auf 3 · 2 · 1 = 6 Arten anordnen.", `\\binom{${n}}{3}=\\frac{${f.join("\\cdot ")}}{3\\cdot 2\\cdot 1}=\\frac{${f[0] * f[1] * f[2]}}{6}=${cntTex(val, "Möglichkeit", "Möglichkeiten")}`)]),
    hintRetry: `Beginne mit ${f[0]} · ${f[1]} · ${f[2]} = ${f[0] * f[1] * f[2]}. Danach teilst du durch die Zahl der Vertauschungen der drei Einsen.`,
  };
  return { intro, steps: [s1, s2], context: `herl2 ${n}` };
}

function herleitungStufe3(rng: Rng): Draft {
  const { n, k } = until(() => { const n0 = randInt(rng, 6, 12); return { n: n0, k: randInt(rng, 2, 4) }; }, ({ n: a, k: b }) => b <= a - 2);
  const ctx = pick(rng, PLAETZE);
  const intro = [text(`${ctx(n, k)} Die Zahl der Möglichkeiten ist (n über k). Schreibe sie mit Fakultäten.`), placesPic(ctx, n)];
  const f = prodDown(n, k);
  const val = binomCoef(n, k);
  const s1 = step("Wie viele Nieten (Nullen) hat eine Folge?", [text("Nullen: ", nf(n - k, { mistakes: [pm(k, "Das ist die Zahl der Einsen.", "Die Nullen sind die übrigen Plätze.", "Ziehe die Zahl der Einsen von n ab.")] }))], `Von ${n} Plätzen sind ${k} mit Einsen belegt. Wie viele bleiben für Nullen?`, `${n - k} Nullen`,
    [wl("Nieten", "Alle Plätze außer den Einsen.", `n-k=${n}-${k}=${cntTex(n - k, "Null", "Nullen")}`)]);
  const s2 = step("Ergänze die Fakultät im Nenner.", [fml([`\\binom{${n}}{${k}}=\\frac{${n}!}{${k}!\\cdot `, nf(n - k), "!}"])], `Im Nenner steht die Fakultät von ${k}. Welche Fakultät gehört zu den übrigen Plätzen von ${n}?`, `(n über k) = ${n}! / (${k}! · ${n - k}!)`,
    [wl("Fakultäten", "Im Nenner stehen die Fakultäten der Einsen und der Nullen.", `\\binom{${n}}{${k}}=\\frac{${n}!}{${k}!\\cdot ${n - k}!}`)]);
  const s3 = {
    ...step(`Kürze (n − k)! = ${n - k}!. Wie viele Faktoren bleiben im Zähler?`, [text("Faktoren: ", nf(k, { mistakes: [pm(n - k, "Das ist die Zahl der gekürzten Faktoren.", "Beim Kürzen von (n − k)! bleiben die Faktoren von n bis n − k + 1.", "Wie viele Faktoren hat n!, die nicht in (n − k)! stecken?")] }))],
      `Im Zähler steht die Fakultät von ${n}. Wie viele Faktoren bleiben nach dem Kürzen der Nieten-Fakultät?`, `${k} Faktoren`,
      [wl("Kürzen", `${n}! = ${n} · … · ${n - k + 1} · ${n - k}!, der Faktor ${n - k}! kürzt sich.`, `\\frac{${n}!}{${n - k}!}=${f.join("\\cdot ")}`)]),
    hintRetry: `Beim Kürzen verschwinden im Zähler die letzten ${n - k} Faktoren. Zähle, wie viele Faktoren davor stehen.`,
  };
  const kProd = Array.from({ length: k }, (_, i) => k - i).join(" · ");
  const firstProd = f[0] * f[1];
  const firstProdTxt = firstProd === val ? `${f[0]} · ${f[1]}` : `${f[0]} · ${f[1]} = ${firstProd}`;
  const s4 = {
    ...step("Berechne den Wert.", [text(`(${n} über ${k}) = `, nf(val, { mistakes: [pm(f.reduce((a, b) => a * b, 1), `Teile noch durch ${k}!.`, "Der Zähler allein zählt jede Auswahl mehrfach.", `Teile durch ${Array.from({ length: k }, (_, i) => k - i).join(" · ")}.`)] }))], `Im Zähler stehen ${k} Faktoren, im Nenner ${kProd}. Welche Zahl kürzt sich zuerst?`, `${val}`,
      [wl("Rechnen", "Zähler durch k! teilen.", `\\binom{${n}}{${k}}=\\frac{${n}!}{${k}!\\cdot ${n - k}!}=\\frac{${f.join("\\cdot ")}}{${Array.from({ length: k }, (_, i) => k - i).join("\\cdot ")}}=${cntTex(val, "Möglichkeit", "Möglichkeiten")}`)]),
    hintRetry: k === 2
      ? `Beginne mit ${firstProdTxt}. Danach fehlt noch der Nenner.`
      : `Beginne mit ${firstProdTxt} und multipliziere dann mit ${f.slice(2).join(" · ")}.`,
  };
  return { intro, steps: [s1, s2, s3, s4], context: `herl3 ${n},${k}` };
}
export const herleitungBlock: BlockDef = blk("binkoeff-herleitung", (level, rng) => (level === 1 ? herleitungStufe1(rng) : level === 2 ? herleitungStufe2(rng) : herleitungStufe3(rng)));

// ===========================================================================
// binkoeff-berechnen-formel

const factMis = (a: number): Mistake[] => [{ value: a * a, message: `${a}! ist nicht ${a} · ${a}.`, why: `Die Fakultät multipliziert alle ganzen Zahlen von 1 bis ${a}.`, next: `Multipliziere ${a} · ${a - 1} · … · 1.`, tag: "Fakultät", rule: "n! = n · (n − 1) · … · 1" }, { value: a * (a - 1) === fact(a) ? 0 : a * (a - 1), message: "Du hast nach zwei Faktoren aufgehört.", why: "Die Fakultät multipliziert bis 1 herunter.", next: "Multipliziere weiter bis zur 1.", tag: "zu früh gestoppt" }].filter((m) => m.value !== fact(a));

function formelStufe1(rng: Rng): Draft {
  const mode = randInt(rng, 0, 2);
  const a = pick(rng, [4, 5, 6, 7]);
  const n = randInt(rng, 5, 9);
  const s1 = {
    ...step(`Berechne $${a}!$.`, [text(`${a}! = `, nf(fact(a), { mistakes: factMis(a) }))], `Multipliziere alle ganzen Zahlen von 1 bis ${a}.`, `${a}! = ${fact(a)}`,
      [wl("Fakultät", `Das Produkt aller ganzen Zahlen von 1 bis ${a}.`, `${a}!=${Array.from({ length: a }, (_, i) => a - i).join("\\cdot ")}=${fact(a)}`)]),
    hintRetry: `Beginne mit ${a} · ${a - 1} = ${a * (a - 1)}. Multipliziere dann weiter bis zur 1.`,
  };
  const specialCases = [
    { tex: `\\binom{${n}}{0}`, v: 1, hint: `Bei (${n} über 0) wird nichts ausgewählt. Gibt es dafür mehr als eine Möglichkeit?`, msg: "Es gibt genau eine Möglichkeit: nichts auszuwählen.", why: "(n über 0) ist immer 1." },
    { tex: `\\binom{${n}}{${n}}`, v: 1, hint: `Aus ${n} Plätzen alle auswählen: Wie viele Möglichkeiten gibt es?`, msg: "Es gibt genau eine Möglichkeit: alle auszuwählen.", why: "(n über n) ist immer 1." },
    { tex: `\\binom{${n}}{1}`, v: n, hint: `Für die einzige Eins gibt es ${n} Plätze. Wie viele Möglichkeiten sind das?`, msg: "", why: "" },
  ];
  const sc = specialCases[mode];
  const s2 = step("Bestimme den Wert.", [fml([`${sc.tex}=`, nf(sc.v, { mistakes: sc.v === 1 ? [pm(0, "Es gibt immer mindestens eine Möglichkeit.", "Auch „nichts oder alles auswählen“ ist genau eine Möglichkeit.", "Wie viele Möglichkeiten gibt es, wenn die Auswahl feststeht?"), pm(n, "Bei diesem Sonderfall ist die Auswahl eindeutig.", "Es gibt genau eine Möglichkeit.", "Überlege, wie viele verschiedene Auswahlen es gibt.")] : [pm(1, "Es gibt n Plätze für die einzige Eins.", "Jeder der n Plätze ist eine eigene Möglichkeit.", "Zähle die Plätze.")] })])], sc.hint, `${sc.v}`,
    [wl("Sonderfall", sc.v === 1 ? sc.msg : `Eine Eins kann auf jedem der ${n} Plätze stehen.`, `${sc.tex}=${sc.v}`)]);
  const nn = pick(rng, [5, 6, 7, 8, 9]);
  const f = prodDown(nn, 2);
  const s3 = {
    ...step("Ergänze die Rechnung.", [fml([`\\binom{${nn}}{2}=\\frac{${nn}\\cdot `, nf(f[1]), "}{2\\cdot 1}=", nf(binomCoef(nn, 2))])], `Für ${nn} Plätze: Welche zwei Zahlen stehen im Zähler, wenn 2 ausgewählt werden?`, `${binomCoef(nn, 2)}`,
      [wl("Ansatz", "Zähler: n und der Vorgänger. Nenner: k!.", `\\binom{${nn}}{2}=\\frac{${nn}\\cdot ${nn - 1}}{2\\cdot 1}=\\frac{${nn * (nn - 1)}}{2}=${binomCoef(nn, 2)}`)]),
    hintRetry: `Der Zähler hat zwei Faktoren. Zusammen ergeben sie ${nn * (nn - 1)}.`,
  };
  return { steps: [s1, s2, s3], context: `form1 ${a} ${mode}` };
}

const AUSW: ((n: number, k: number) => string)[] = [
  (n, k) => `Aus ${n} Karten werden ${k} ausgewählt.`,
  (n, k) => `Ein Chor mit ${n} Mitgliedern schickt ${k} zu einem Wettbewerb.`,
  (n, k) => `Aus ${n} Spielerinnen einer Mannschaft werden ${k} für ein Turnier ausgewählt.`,
  (n, k) => `Auf einem Streifen mit ${n} Kästchen werden ${k} Kästchen markiert.`,
  (n, k) => `Aus ${n} Bewerbungen werden ${k} zu einem Gespräch eingeladen.`,
];
const PAIRS2: [number, number][] = [];
for (let n = 5; n <= 12; n++) for (let k = 2; k <= 6; k++) if (k <= n - k && binomCoef(n, k) <= 1000) PAIRS2.push([n, k]);
const kFact = (k: number): string => Array.from({ length: k }, (_, i) => k - i).join("\\cdot ");

function formelStufe2(rng: Rng): Draft {
  const [n, k] = pick(rng, PAIRS2);
  const f = prodDown(n, k);
  const val = binomCoef(n, k);
  const top = f.slice(1).map((x) => `\\cdot ${x}`).join("");
  const bottom = Array.from({ length: k - 1 }, (_, i) => `\\cdot ${k - 1 - i}`).join("");
  const intro = [text(`${pick(rng, AUSW)(n, k)} Die Zahl der Möglichkeiten ist $\\binom{${n}}{${k}}$.`)];
  const s1 = step("Ergänze n und k im Ansatz.", [fml([`\\binom{${n}}{${k}}=\\frac{`, nf(n, { mistakes: [pm(k, "Oben steht n: die Zahl der Plätze insgesamt.", "Der Zähler beginnt mit n.", "Lies n und k im Binomialkoeffizienten ab.")] }), top, "}{", nf(k, { mistakes: [pm(n, "Unten steht k: die Zahl der Einsen.", "Der Nenner beginnt mit k.", "Lies n und k im Binomialkoeffizienten ab.")] }), bottom, "}"])],
    `Bei ${n} Plätzen und ${k} Ausgewählten: Wie viele Faktoren stehen im Zähler?`, `(n über k) = ${f.join(" · ")} : ${Array.from({ length: k }, (_, i) => k - i).join(" · ")}`,
    [wl("Ansatz", "Der Zähler beginnt bei n und hat k Faktoren, der Nenner ist k!.", `\\binom{${n}}{${k}}=\\frac{${f.join("\\cdot ")}}{${kFact(k)}}`)]);
  const prod = f.reduce((a, b) => a * b, 1);
  const kf = fact(k);
  const firstProd = f[0] * f[1];
  const firstProdTxt = firstProd === val ? `${f[0]} · ${f[1]}` : `${f[0]} · ${f[1]} = ${firstProd}`;
  const mi: Mistake[] = [pm(prod, "Du hast noch nicht durch k! geteilt.", "Der Zähler allein zählt jede Auswahl mehrfach.", `Teile durch ${Array.from({ length: k }, (_, i) => k - i).join(" · ")}.`), pm(prod / k, "Du hast nur durch k geteilt.", "Es muss durch k · (k − 1) · … · 1 geteilt werden.", "Teile durch das ganze Produkt im Nenner."), pm(n * k, "(n über k) ist nicht n · k.", "Der Binomialkoeffizient zählt Auswahlen, nicht ein einfaches Produkt.", "Verwende die Formel mit Zähler und Nenner.")].filter((m) => Number.isInteger(m.value) && m.value !== val);
  const s2 = {
    ...step("Berechne den Wert.", [text(`(${n} über ${k}) = `, nf(val, { mistakes: mi }))], `Bei ${n} Plätzen und ${k} Ausgewählten: Was kannst du im Bruch vor dem Multiplizieren kürzen?`, `${val}`,
      [wl("Ausrechnen", "Zähler durch Nenner, möglichst vorher kürzen.", `\\binom{${n}}{${k}}=\\frac{${f.join("\\cdot ")}}{${kFact(k)}}=\\frac{${prod}}{${kf}}=${cntTex(val, "Möglichkeit", "Möglichkeiten")}`)]),
    hintRetry: k === 2
      ? `Beginne mit ${firstProdTxt}. Im Nenner steht ${Array.from({ length: k }, (_, i) => k - i).join(" · ")}.`
      : `Beginne mit ${firstProdTxt}, dann mit ${f.slice(2).join(" · ")}. Im Nenner steht ${Array.from({ length: k }, (_, i) => k - i).join(" · ")}.`,
  };
  return { intro, steps: [s1, s2], context: `form2 ${n},${k}` };
}

const PAIRS3: [number, number][] = [];
for (let n = 6; n <= 13; n++) for (const small of [2, 3, 4]) if (small < n - small && binomCoef(n, small) <= 800) PAIRS3.push([n, n - small]);
function formelStufe3(rng: Rng): Draft {
  const [n, k] = pick(rng, PAIRS3);
  const m = n - k;
  const val = binomCoef(n, k);
  const f = prodDown(n, m);
  const intro = [text(`${pick(rng, AUSW)(n, k)} Die Zahl der Möglichkeiten ist $\\binom{${n}}{${k}}$.`)];
  const optsTex = (a: number, b: number) => `$\\binom{${a}}{${b}}$`;
  const choices: MOpt[] = [
    { text: optsTex(n, m), ok: true },
    { text: `${optsTex(n, k)} direkt`, ok: false, msg: `Das geht, ist aber mehr Rechenaufwand: ${k} Faktoren im Zähler.` },
    { text: optsTex(n, m + 1), ok: false, msg: `Die zwei Zahlen unten müssen zusammen ${n} ergeben.` },
    { text: optsTex(n, m - 1 >= 1 ? m - 1 : m + 2), ok: false, msg: `Die zwei Zahlen unten müssen zusammen ${n} ergeben.` },
  ];
  const s1 = step(`Der Wert von $\\binom{${n}}{${k}}$ soll mit der Formel bestimmt werden. Mit welchem Binomialkoeffizienten rechnest du günstiger?`, [choiceOpts(rng, choices)],
    `Die untere Zahl ${k} soll mit einer zweiten zusammen ${n} ergeben. Welche ist das?`, `(${n} über ${m})`,
    [wl("Symmetrie", `Weil ${k} + ${m} = ${n}, haben beide Koeffizienten denselben Wert.`, `\\binom{${n}}{${k}}=\\binom{${n}}{${m}}`)]);
  const acc = (v: number) => nf(v, { accept: cond(f), distinct: "z" });
  const parts: (string | ReturnType<typeof acc>)[] = [`\\binom{${n}}{${m}}=\\frac{`];
  f.forEach((v, i) => { if (i > 0) parts.push("\\cdot "); parts.push(acc(v)); });
  parts.push(`}{${kFact(m)}}`);
  const s2 = {
    ...step(`Ergänze die Faktoren im Zähler (beliebige Reihenfolge) für $\\binom{${n}}{${m}}$.`, [fml(parts)], `Der Zähler beginnt bei ${n}. Wie viele Faktoren gehören zu ${m}?`, `${f.join(" · ")}`,
      [wl("Ansatz", `Im Zähler stehen ${m} Faktoren von ${n} abwärts.`, `\\binom{${n}}{${m}}=\\frac{${f.join("\\cdot ")}}{${kFact(m)}}`)]),
    hintRetry: `Der Zähler hat ${m} Faktoren. Der erste ist ${n}, jeder weitere ist um 1 kleiner.`,
  };
  const prod = f.reduce((a, b) => a * b, 1);
  const s3 = {
    ...step("Berechne den Wert.", [text(`(${n} über ${k}) = `, nf(val, { mistakes: [pm(prod, `Teile noch durch ${Array.from({ length: m }, (_, i) => m - i).join(" · ")}.`, "Der Zähler allein zählt jede Auswahl mehrfach.", "Teile durch das Produkt im Nenner.")] }))], `Im Zähler stehen ${m} Faktoren, im Nenner die Fakultät von ${m}. Was kannst du kürzen?`, `${val}`,
      [wl("Ausrechnen", "Zähler durch Nenner.", `\\binom{${n}}{${k}}=\\frac{${f.join("\\cdot ")}}{${kFact(m)}}=\\frac{${prod}}{${fact(m)}}=${cntTex(val, "Möglichkeit", "Möglichkeiten")}`)]),
    hintRetry: `Beginne mit ${f[0]} · ${f[1]}. Im Nenner steht ${Array.from({ length: m }, (_, i) => m - i).join(" · ")}.`,
  };
  return { intro, steps: [s1, s2, s3], context: `form3 ${n},${k}` };
}
export const formelBlock: BlockDef = blk("binkoeff-berechnen-formel", (level, rng) => (level === 1 ? formelStufe1(rng) : level === 2 ? formelStufe2(rng) : formelStufe3(rng)));

// ===========================================================================
// binkoeff-rechner

const RW: [number, number][] = [];
for (let n = 15; n <= 60; n++) for (let k = 3; k <= 10; k++) { try { if (binomCoef(n, k) <= 2 ** 30 && binomCoef(n, k) >= 1000) RW.push([n, k]); } catch { /* zu groß */ } }
const rechnerHint = (n: number, k: number): string => `Suche die nCr-Taste: In welcher Reihenfolge gibst du ${n} und ${k} ein?`;

function rechnerStufe1(rng: Rng): Draft {
  const [n, k] = pick(rng, RW.filter(([a, b]) => a <= 25 && b <= 5));
  const val = binomCoef(n, k);
  const prod = prodDown(n, k).reduce((a, b) => a * b, 1);
  const form = rng() < 0.5;
  const instr = form ? `Bestimme $\\binom{${n}}{${k}}$.` : `Aus ${n} Mitgliedern eines Vereins sollen ${k} für einen Ausflug ausgelost werden. Wie viele Möglichkeiten gibt es?`;
  const s1 = {
    ...step(instr, [text(form ? `(${n} über ${k}) = ` : "Anzahl: ", nf(val, { unit: form ? undefined : "Möglichkeiten", mistakes: [pm(prod, "Du hast noch nicht durch k! geteilt.", "Der Zähler allein zählt jede Auswahl mehrfach.", "Teile durch k!, oder nutze die nCr-Taste."), pm(n * k, "(n über k) ist nicht n · k.", "Der Binomialkoeffizient zählt Auswahlen.", "Nutze die nCr-Taste.")] }))],
      rechnerHint(n, k), `${nbsp(val)}`,
      [wl("Rechner", "Mit der Taste nCr (n, dann k eingeben).", `\\binom{${n}}{${k}}=\\frac{${n}!}{${k}!\\cdot ${n - k}!}=${spaced(val)}\\,\\text{Möglichkeiten}`)]),
    hintRetry: `Der Zähler beginnt mit ${n} · ${n - 1} = ${n * (n - 1)}. Mit nCr bekommst du den ganzen Wert.`,
  };
  return { steps: [s1], context: `rech1 ${form}` };
}

function approx(v: number): number { const p = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; }
function rechnerStufe2(rng: Rng): Draft {
  const [n, k] = pick(rng, RW.filter(([a, b]) => a >= 25 && a <= 50 && b >= 4 && b <= 6));
  const val = binomCoef(n, k);
  const ap = approx(val);
  const grp = (v: number) => `etwa ${v >= 1000 ? String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : v}`;
  const opts: MOpt[] = [
    { text: grp(ap), ok: true },
    { text: grp(ap / 10), ok: false, msg: "Das ist zu klein: Überschlage n · (n − 1) · … im Zähler und teile durch k!." },
    { text: grp(ap * 10), ok: false, msg: "Das ist zu groß: Überschlage den Zähler und teile durch k!." },
    { text: grp(n * k), ok: false, msg: "(n über k) ist viel größer als n · k." },
  ];
  const s1 = {
    ...step(`Schätze zuerst: Welcher Wert ist für $\\binom{${n}}{${k}}$ plausibel?`, [choiceOpts(rng, opts)], `Der Zähler hat ${k} Faktoren der Größe um ${n}. Wie groß ist das ungefähr, geteilt durch die Fakultät von ${k}?`, grp(ap),
      [wl("Überschlag", "Zähler grob abschätzen, durch k! teilen.", `\\frac{${prodDown(n, k).join("\\cdot ")}}{${kFact(k)}}\\approx ${spaced(ap)}`)]),
  };
  const prod = prodDown(n, k).reduce((a, b) => a * b, 1);
  const s2 = {
    ...step(`Bestimme $\\binom{${n}}{${k}}$ genau. Gib die ganze Zahl ohne Leerzeichen ein.`, [text(`(${n} über ${k}) = `, nf(val, { mistakes: [pm(prod, "Du hast noch nicht durch k! geteilt.", "Der Zähler allein zählt jede Auswahl mehrfach.", "Nutze die nCr-Taste."), pm(approx(val), "Das ist nur der gerundete Überschlag.", "Der Rechner liefert den genauen Wert.", "Nutze die nCr-Taste und gib alle Stellen ein.")] }))],
      rechnerHint(n, k), nbsp(val), [wl("Rechner", "Mit der Taste nCr (n, dann k eingeben).", `\\binom{${n}}{${k}}=${spaced(val)}`)]),
    hintRetry: `Der Zähler beginnt mit ${n} · ${n - 1} = ${n * (n - 1)}. Im Nenner steht ${Array.from({ length: k }, (_, i) => k - i).join(" · ")}.`,
  };
  return { steps: [s1, s2], context: `rech2 ${n},${k}` };
}

function rechnerStufe3(rng: Rng): Draft {
  const small = pick(rng, [3, 4]);
  const n = randInt(rng, 30, 60);
  const k = n - small;
  const val = binomCoef(n, small);
  const opts: MOpt[] = [
    { text: `$\\binom{${n}}{${small}}$`, ok: true },
    { text: `$\\binom{${n}}{${small + 1}}$`, ok: false, msg: `Die zwei Zahlen unten müssen zusammen ${n} ergeben.` },
    { text: `$\\binom{${n + small}}{${k}}$`, ok: false, msg: "Dieser Koeffizient hat ein anderes n." },
    { text: `$\\binom{${k}}{${n}}$`, ok: false, msg: `$\\binom{${k}}{${n}}$ ist nicht definiert: k darf nicht größer als n sein.` },
  ];
  const s1 = {
    ...step(`Bestimme $\\binom{${n}}{${k}}$. Gib die ganze Zahl ohne Leerzeichen ein.`, [text(`(${n} über ${k}) = `, nf(val))], rechnerHint(n, k), nbsp(val),
      [wl("Rechner", "Mit der Taste nCr.", `\\binom{${n}}{${k}}=${spaced(val)}`)]),
    hintRetry: `Rechne mit der kleinen Zahl ${small}: Der Zähler beginnt mit ${n} · ${n - 1} = ${n * (n - 1)}. Mit nCr bekommst du den ganzen Wert.`,
  };
  const s2 = step("Welcher Binomialkoeffizient hat denselben Wert?", [choiceOpts(rng, opts)], `Vergleiche bei den vier Möglichkeiten, welche beiden unteren Zahlen zusammen ${n} ergeben.`, `(${n} über ${small})`,
    [wl("Symmetrie", `${k} + ${small} = ${n}: Beide Koeffizienten zählen dieselben Auswahlen.`, `\\binom{${n}}{${k}}=\\binom{${n}}{${small}}`)]);
  const [n2, k2] = pick(rng, RW.filter(([a, b]) => a >= 40 && a <= 60 && b === 6 && binomCoef(a, b) <= 2 ** 30));
  const v2 = binomCoef(n2, k2);
  const s3 = {
    ...step(`Bestimme außerdem $\\binom{${n2}}{${k2}}$. Gib die ganze Zahl ohne Leerzeichen ein.`, [text(`(${n2} über ${k2}) = `, nf(v2))], rechnerHint(n2, k2), nbsp(v2),
      [wl("Rechner", "Mit der Taste nCr.", `\\binom{${n2}}{${k2}}=${spaced(v2)}`)]),
    hintRetry: `Der Zähler beginnt mit ${n2} · ${n2 - 1} = ${n2 * (n2 - 1)}. Mit nCr bekommst du den ganzen Wert.`,
  };
  return { steps: [s1, s2, s3], context: `rech3 ${n},${k}` };
}
export const rechnerBlock: BlockDef = blk("binkoeff-rechner", (level, rng) => (level === 1 ? rechnerStufe1(rng) : level === 2 ? rechnerStufe2(rng) : rechnerStufe3(rng)));
