// Klasse 11 · Kapitel 3 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu ganzrationalen Funktionen.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Nur vorhandene Formate: Zahlenlücken mit Bedingung (accept, distinct),
// Termfeld in Linearfaktorform, Auswahl je Zeile mit gezielter Rückmeldung, Tabellen mit Lücken.
// Die Eigenschaften-Kombinationen (knobel-k11-kombi) stecken in util-knobel-k11-ganzrational.ts.

import type { BlockDef, Level, Rng } from "../types";
import { type Combo, comboExample, comboText, comboVerdict, pickCombos, REASON_TEXT, type Rule, violations } from "./util-knobel-k11-ganzrational";
import { block, type Draft, fmt, line, mr, num, pick, pickOne, randInt, retry, S, shuffle, tab, text, wl } from "./util-knobel-k11";
import { sel } from "./util-k8-k4";
import { at, fromRoots, mul, polyTex, trim, type Poly } from "./util-k11-poly";
import { factorsInput, lf, tf } from "./util-k11-k3b";

const nz = (rng: Rng, lo: number, hi: number, not: number[] = []): number => retry(() => { const v = randInt(rng, lo, hi); return v === 0 || not.includes(v) ? null : v; });
const sortAsc = (v: number[]) => [...v].sort((x, y) => x - y);
const fmtP = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));
const aTxt = (a: number) => (a === 1 ? "" : a === -1 ? "−" : fmt(a));

// ===========================================================================
// knobel-k11-faktor: Faktor gesucht

/** Stufe 3: Grad 4 mit drei verschiedenen Nullstellen, die vierte Nullstelle c ist gesucht */
function faktorDrei(rng: Rng): Draft {
  const res = retry(() => {
    const rs = [nz(rng, -4, 4), nz(rng, -4, 4), nz(rng, -4, 4)];
    if (new Set(rs).size < 3) return null;
    const Q = -at(fromRoots(rs, 1), 0); // f(0) = Q · c für f(x) = (x − r)(x − s)(x − t)(x − c)
    const vals = rs.map((r) => Q * r).sort((x, y) => y - x);
    if (Math.abs(Q) < 2 || Math.abs(Q) > 36 || new Set(vals).size < 3 || vals.some((v) => v === 0)) return null;
    return { rs, Q, vals };
  });
  const { rs, Q, vals } = res;
  const T = vals[1]; // genau die zwei Nullstellen mit f(0) >= T passen
  const good = rs.filter((r) => Q * r >= T);
  const best = rs.reduce((m, r) => (Q * r > Q * m ? r : m), rs[0]);
  const sorted = sortAsc(rs);
  const rsTxt = sorted.map(fmt).join(", ");
  const cond = good.map((r) => `x = ${r}`).join(" or ");
  const fTex = `(x${sorted.map((r) => `${r < 0 ? "+" : "-"}${Math.abs(r)})(x`).join("")}-c)`;
  const ms = [
    mr(0, `Mit c = 0 hat f die vierte Nullstelle 0. Es sollen aber genau drei verschiedene sein.`, 0),
    ...rs.filter((r) => !good.includes(r)).map((r) => mr(r, `Dann ist f(0) = ${fmt(Q * r)}. Verlangt ist ein Wert von mindestens ${fmt(T)}.`, 1)),
    ...rs.filter((r) => !rs.includes(-r) && r !== 0).map((r) => mr(-r, "Dann hätte f eine vierte, neue Nullstelle. Es sollen genau drei verschiedene sein.", 0)),
  ];
  const gap = (v: number) => num(v, { width: 3, decimal: false, accept: cond, distinct: "c", mistakes: ms });
  const goodS = sortAsc(good);
  const s1 = S(
    "Finde zwei verschiedene Zahlen c.",
    [text(`Gegeben ist $f(x) = ${fTex}$. Der Graph von $f$ soll genau die drei Nullstellen ${rsTxt} haben, und es soll $f(0) \\geq ${T}$ gelten.`),
      line("erste Zahl c = ", gap(goodS[0])), line("zweite Zahl c = ", gap(goodS[1]))],
    "Hat f eine neue Nullstelle, sind es mehr als drei. Welche Werte von c führen auf keine neue Nullstelle?",
    "Prüfe die Kandidaten einzeln: Setze x = 0 und c ein und rechne f(0) aus.",
    [
      wl("Nur dreifach verschieden", `Der Faktor (x − c) bringt die Nullstelle c mit. Damit es bei drei verschiedenen Nullstellen bleibt, muss c schon eine davon sein, also c ∈ {${rsTxt}}.`, undefined, [`c ∈ {${rsTxt}}`]),
      wl("Wert bei x = 0", `Für jede Möglichkeit rechnest du f(0) aus. Es muss mindestens ${fmt(T)} sein.`, undefined, sorted.map((r) => `c = ${fmt(r)}: f(0) = ${fmt(Q * r)}${Q * r >= T ? " ≥ " + fmt(T) : " < " + fmt(T)}`)),
    ],
  );
  const roots4 = [...rs, best];
  const ms2 = [
    { term: factorsInput(rs, 1), message: "Dein Produkt hat nur drei Klammern. Welche Nullstelle zählt doppelt, wenn c der Wert mit dem größten f(0) ist?", row: 0 },
    { term: factorsInput(roots4.map((r) => -r), 1), message: "Setze eine Nullstelle in deinen Faktor ein: Wird er dann 0? Achte auf das Vorzeichen in jeder Klammer.", row: 0 },
  ];
  const s2 = S(
    "Wähle das c mit dem größten f(0) und schreibe f in Linearfaktorform.",
    [text("f(x) = ", tf(factorsInput(roots4, 1), { form: "linear-factors", mistakes: ms2 }))],
    "Aus jeder Nullstelle r wird die Klammer (x − r). Achte auf das Vorzeichen.",
    "Das gewählte c ist schon eine der drei Nullstellen. Ihre Klammer kommt deshalb zweimal vor, geschrieben mit Hochzahl.",
    [wl("Produkt aufschreiben", `Bei c = ${fmt(best)} hat f den größten Wert bei x = 0. Die Nullstelle ${fmt(best)} ist dann doppelt.`, undefined, [`f(x) = ${factorsText2(roots4, 1)}`])],
  );
  return { steps: [s1, s2] };
}

// ---------------------------------------------------------------------------
// Stufe 1/2: gleiche Nullstellen, verschiedene Funktionen (mehrere Lösungen)

function faktorZwei(level: Level, rng: Rng): Draft {
  const res = retry(() => {
    let roots: number[];
    if (level === 1) roots = [nz(rng, -4, 4), nz(rng, -4, 4), nz(rng, -4, 4)];
    else { const r = nz(rng, -3, 3), t = nz(rng, -4, 4, [r]); roots = [r, r, t]; }
    const distinct = new Set(roots).size;
    if (level === 1 && distinct < 3) return null;
    const P = at(fromRoots(roots, 1), 0);
    return Math.abs(P) >= 2 && Math.abs(P) <= 36 ? { roots, P } : null;
  });
  const { roots, P } = res;
  const k = pick(rng, [2, 3]);
  const N = Math.abs(P) * k;
  const M = Math.abs(P) * (k + 2);
  const sorted = sortAsc(roots);
  const fac = factorsText2(sorted, 1);
  const facTex = (() => {
    const counts = new Map<number, number>();
    for (const r of sorted) counts.set(r, (counts.get(r) ?? 0) + 1);
    return [...counts.entries()].map(([r, n]) => `(x${r < 0 ? "+" : "-"}${Math.abs(r)})${n > 1 ? `^{${n}}` : ""}`).join("");
  })();
  const cond = `x * ${P < 0 ? `(${P})` : P} >= ${N} and x * ${P < 0 ? `(${P})` : P} <= ${M}`;
  const exA = P > 0 ? k : -k;
  const exB = P > 0 ? k + 1 + randInt(rng, 0, 1) : -(k + 1 + randInt(rng, 0, 1));
  const ms = [
    mr(0, "Mit a = 0 ist f die Nullfunktion und hat keine einzelnen Nullstellen.", 0),
    mr(1, `Dann ist f(0) = ${fmt(P)}. Verlangt ist ein Wert zwischen ${N} und ${M}.`, 0),
    mr(-1, `Dann ist f(0) = ${fmt(-P)}. Verlangt ist ein Wert zwischen ${N} und ${M}.`, 0),
    mr(100, `Dann ist f(0) = ${fmt(100 * P)}. Das liegt außerhalb von ${N} bis ${M}.`, 0),
    mr(-100, `Dann ist f(0) = ${fmt(-100 * P)}. Das liegt außerhalb von ${N} bis ${M}.`, 0),
  ].filter((m) => !(m.value * P >= N && m.value * P <= M));
  const gap = () => num(exA, { width: 3, decimal: false, accept: cond, distinct: "a", mistakes: ms });
  const gap2 = () => num(exB, { width: 3, decimal: false, accept: cond, distinct: "a", mistakes: ms });
  const s1 = S(
    "Finde zwei verschiedene Zahlen a.",
    [text(`Gegeben ist $f(x) = a${facTex}$ mit einer Zahl a ungleich 0. Der Graph von $f$ soll die y-Achse zwischen $y = ${N}$ und $y = ${M}$ schneiden.`),
      line("erste Zahl a = ", gap()), line("zweite Zahl a = ", gap2())],
    "Bei x = 0 hat f den Wert f(0). Setze 0 in f ein und lass a stehen.",
    "Das Ergebnis ist a mal eine feste Zahl. Diese Zahl und die Bedingung sagen dir, welche Zahlen a passen.",
    [
      wl("Wert bei x = 0", `Setzt du x = 0 ein, bleibt a mal das Produkt der Zahlen in den Klammern übrig.`, undefined, [`f(0) = a · ${sorted.map((r) => fmtP(-r)).join(" · ")} = ${fmt(P)}a`]),
      wl("Bedingung lösen", `Der Wert f(0) soll zwischen ${N} und ${M} liegen. Das gilt für jedes a von ${fmt(Math.min(N / P, M / P))} bis ${fmt(Math.max(N / P, M / P))}, zum Beispiel a = ${fmt(exA)} oder a = ${fmt(exB)}.`, undefined, [`${N} ≤ ${fmt(P)}a ≤ ${M}`]),
    ],
  );
  const right = "Die Nullstellen bleiben gleich, nur die Steilheit und der Wert bei x = 0 ändern sich.";
  const s2 = S(
    "Was haben alle deine Funktionen gemeinsam?",
    [pickOne(rng, right, [
      ["Die Nullstellen wandern mit, weil der Wert bei x = 0 größer oder kleiner wird.", "Die Nullstellen stehen in den Klammern, a steht davor. Setze eine Nullstelle ein: Was kommt für jedes a heraus?"],
      ["Der Graph bleibt gleich, weil nur eine Zahl vor den Klammern geändert wird.", "Ihr Wert bei x = 0 ist verschieden, also sind es verschiedene Graphen. Vergleiche f(0) für deine beiden Zahlen."],
      ["Die Anzahl der Nullstellen ändert sich, weil a mit jeder Nullstelle multipliziert wird.", "Ein Produkt wird 0, sobald ein Faktor 0 wird. Das gilt für jedes a ungleich 0 und ändert die Nullstellen nicht."],
    ], 0, 4)],
    "Setze eine Nullstelle in f ein und lass a stehen. Was kommt heraus, wie du auch a wählst?",
    "Die Nullstellen kommen aus den Klammern. Überlege, was die Zahl a vor den Klammern am Graphen verändert.",
    [wl("Gemeinsamkeit", `In ${fac} steht a nur als Faktor. Eine Nullstelle macht eine Klammer zu 0, das Produkt wird dann 0, egal welches a. Nur der Wert bei x = 0 und die Steilheit hängen von a ab.`)],
  );
  return { steps: [s1, s2] };
}
const faktor = (level: Level, rng: Rng): Draft => (level === 3 ? faktorDrei(rng) : faktorZwei(level, rng));
function factorsText2(roots: number[], a: number): string {
  const counts = new Map<number, number>();
  for (const r of roots) counts.set(r, (counts.get(r) ?? 0) + 1);
  const sup = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  return aTxt(a) + [...counts.entries()].sort((x, y) => x[0] - y[0]).map(([r, n]) => lf(r) + (n > 1 ? sup[n] : "")).join("");
}

// ===========================================================================
// knobel-k11-kombi: Welche Kombination geht nicht?

const POSSIBLE_HINT = {
  nullstellen: "Nullstellen können doppelt sein, und Faktoren wie (x² + 1) liefern keine reelle Nullstelle. Denke daran.",
  symmetrie: "Probiere eine einfache Funktion, die nur die passenden Hochzahlen hat, und zähle ihre Nullstellen.",
  enden: "Skizziere die beiden Enden. Wohin zeigen sie bei diesem Grad, wenn du das Vorzeichen vorn passend wählst?",
} as const;

const RULE_NUDGE: Record<Rule, string> = {
  zuviele: "Zähle mit: Wie viele Nullstellen kann ein Graph vom Grad n höchstens haben?",
  ungerade: "Skizziere die beiden Enden. Wohin zeigen sie bei ungeradem Grad? Was bedeutet das für die x-Achse?",
  achse: "Welche Hochzahlen kommen vor, wenn der Graph achsensymmetrisch zur y-Achse ist? Was folgt für den Grad?",
  punkt: "Welche Hochzahlen kommen vor, wenn der Graph punktsymmetrisch zum Ursprung ist? Was folgt für den Grad?",
  punktanzahl: "Bei Punktsymmetrie gehört zu jeder Stelle auch ihre Gegenzahl. Was ist mit der Stelle 0? Wie viele Nullstellen ergeben sich damit?",
  enden: "Vergleiche, wie die Enden des Graphen bei diesem Grad zeigen, mit dem, was die Kombination verlangt.",
};

const RULE_WHEN: Record<Rule, (c: Combo) => boolean> = {
  zuviele: (c) => c.k !== undefined,
  ungerade: (c) => c.k !== undefined && c.n % 2 === 1,
  achse: (c) => c.sym === "achse",
  punkt: (c) => c.sym === "punkt",
  punktanzahl: (c) => c.sym === "punkt" && c.k !== undefined,
  enden: (c) => c.ends !== undefined,
};
/** falsche Behauptungen (echte Fehlvorstellungen), nur wenn ihr Stichwort in der Kombination vorkommt */
const MYTHS: { text: string; why: string; when: (c: Combo) => boolean }[] = [
  { text: "Eine Funktion vom Grad n hat immer genau n Nullstellen, weniger kann es nicht geben.", why: "Doppelte Nullstellen zählen nur einmal, und Faktoren wie (x² + 1) liefern keine. Es können also weniger als n sein.", when: (c) => c.k !== undefined },
  { text: "Bei geradem Grad schneidet der Graph die x-Achse immer mindestens einmal, das ist sicher.", why: "Die Funktion mit x² + 1 hat geraden Grad und schneidet die x-Achse nie.", when: (c) => c.k !== undefined && c.n % 2 === 0 },
  { text: "Bei geradem Grad zeigen beide Enden immer nach oben, egal welches Vorzeichen vorn steht.", why: "Das Vorzeichen des höchsten Summanden entscheidet. Bei negativem Vorzeichen zeigen beide Enden nach unten.", when: (c) => c.ends !== undefined },
  { text: "Beginnt der Graph links oben, muss er rechts auch oben enden, sonst wäre er keine Funktion.", why: "Die Funktion mit −x³ beginnt links oben und endet rechts unten. Sie ist eine ganz normale Funktion.", when: (c) => c.ends !== undefined },
  { text: "Wie die Enden zeigen, hängt nur vom Grad ab. Das Vorzeichen des höchsten Summanden ist egal.", why: "Das Vorzeichen entscheidet mit: x³ und −x³ haben denselben Grad, aber verschiedene Enden.", when: (c) => c.ends !== undefined },
  { text: "Achsensymmetrische Graphen haben immer eine gerade Zahl von Nullstellen, so ist die Symmetrie gebaut.", why: "Die Funktion mit x⁴ ist achsensymmetrisch und hat nur die Nullstelle 0.", when: (c) => c.sym === "achse" && c.k !== undefined },
  { text: "Punktsymmetrische Graphen haben immer genau drei Nullstellen, weil sie dreimal die Achse treffen.", why: "Die Funktion mit x³ ist punktsymmetrisch und hat nur die Nullstelle 0.", when: (c) => c.sym === "punkt" },
];

function kombi(level: Level, rng: Rng): Draft {
  const combos = pickCombos(rng, level);
  const rows = combos.map((c, i) => {
    const v = comboVerdict(c);
    const imp = v !== null;
    const msgs = imp
      ? [{ option: 0, message: RULE_NUDGE[v], row: i, tag: "möglich gewählt" }]
      : [{ option: 1, message: c.k !== undefined && c.sym === undefined && c.ends === undefined ? POSSIBLE_HINT.nullstellen : c.ends !== undefined ? POSSIBLE_HINT.enden : c.sym !== undefined ? POSSIBLE_HINT.symmetrie : POSSIBLE_HINT.nullstellen, row: i, tag: "unmöglich gewählt" }];
    return [[`${i + 1}`], [comboText(c)], [sel(["möglich", "unmöglich"], imp ? 1 : 0, msgs)]];
  });
  const table = tab(["", "Kombination von Eigenschaften", "Gibt es so eine Funktion?"], rows);
  const worked = combos.map((c, i) => {
    const v = comboVerdict(c);
    if (v) return wl(`Kombination ${i + 1}`, `Das geht nicht. ${REASON_TEXT[v]}`, undefined, [comboText(c)]);
    const ex = comboExample(c);
    return wl(`Kombination ${i + 1}`, "Das geht, denn die Angaben widersprechen sich nicht. Ein Beispiel zeigt es.", `f(x) = ${ex}`, [comboText(c)]);
  });

  const s1 = S(
    "Entscheide für jede Kombination, ob es eine ganzrationale Funktion mit diesen Eigenschaften gibt.",
    [text("Eine doppelte Nullstelle zählt dabei nur einmal. Nullstellen sind immer reelle Zahlen."), table],
    level === 1
      ? "Betrachte die Enden des Graphen und wie oft er die x-Achse höchstens trifft. Beispiele wie x³ oder x⁴ + 1 helfen."
      : level === 2
        ? "Überlege, welche Hochzahlen bei Achsen- bzw. Punktsymmetrie vorkommen. Zähle die Nullstellen einer Beispielfunktion damit."
        : "Prüfe jede Kombination einzeln: Wie zeigen die Enden bei diesem Grad, wie viele Nullstellen sind möglich, was verlangt die Symmetrie?",
    "Teste eine Kombination an einer einfachen Funktion. Findest du eine, gibt es die Kombination.",
    worked,
  );

  // Schritt 2: Begründung zu einer unmöglichen Kombination
  const imps = combos.filter((c) => comboVerdict(c) !== null);
  const target = pick(rng, imps);
  const rule = comboVerdict(target)!;
  const correct = REASON_TEXT[rule];
  const pool: { text: string; why: string }[] = [];
  // Regeln, die die Unmöglichkeit ebenfalls begründen, sind keine Ablenker. "ungerade" nennt auch die Richtung der Enden und
  // ließe sich bei der Regel "enden" immer als Begründung lesen (auch bei geradem Grad), deshalb dort nie als Ablenker.
  const alsoRight = new Set<Rule>([...violations(target), ...(rule === "enden" ? ["ungerade" as const] : [])]);
  for (const r of Object.keys(REASON_TEXT) as Rule[]) {
    if (!alsoRight.has(r) && RULE_WHEN[r](target)) pool.push({ text: REASON_TEXT[r], why: `Diese Regel stimmt zwar, erklärt hier aber nichts. In der Kombination steht: ${comboText(target)}. Prüfe, welche dieser Angaben sich widersprechen.` });
  }
  for (const m of MYTHS) if (m.when(target)) pool.push({ text: m.text, why: m.why });
  if (pool.length < 3) for (const r of Object.keys(REASON_TEXT) as Rule[]) if (!alsoRight.has(r) && !RULE_WHEN[r](target)) pool.push({ text: REASON_TEXT[r], why: `Diese Regel stimmt zwar, erklärt hier aber nichts. In der Kombination steht: ${comboText(target)}. Prüfe, welche dieser Angaben sich widersprechen.` });
  // Ein Ablenker muss etwa so lang sein wie die richtige Begründung. Gibt keine passende Regel das her
  // (meist bei "enden"), kommt eine lange, hier nicht zutreffende Regel dazu, sonst wäre die Aufgabe nicht erzeugbar.
  const longEnough = (t: string) => t.length >= correct.length - 3;
  if (!pool.some((o) => longEnough(o.text))) {
    const rules = Object.keys(REASON_TEXT) as Rule[];
    const extra = rules.find((r) => r !== rule && !alsoRight.has(r) && !violations(target).includes(r) && longEnough(REASON_TEXT[r]))
      ?? rules.find((r) => r !== rule && !violations(target).includes(r) && longEnough(REASON_TEXT[r]))!;
    pool.push({ text: REASON_TEXT[extra], why: `Diese Regel stimmt zwar, erklärt hier aber nichts. In der Kombination steht: ${comboText(target)}. Prüfe, welche dieser Angaben sich widersprechen.` });
  }
  const wrongs = retry(() => {
    const w = shuffle(rng, pool).slice(0, 3);
    return w.length === 3 && w.some((o) => longEnough(o.text)) ? w : null;
  }).map((o): [string, string] => [o.text, o.why]);
  const s2 = S(
    "Welche Begründung zeigt, warum diese Kombination nicht geht?",
    [text(`${comboText(target)}`), pickOne(rng, correct, wrongs, 0)],
    "Die Begründung muss zu den Angaben der Kombination passen. Eine Regel, die nur wahr ist, reicht nicht.",
    "Zwei Angaben der Kombination passen nicht zusammen. Welche Regel verbindet genau diese beiden?",
    [wl("Widerspruch finden", `Bei dieser Kombination gilt: ${correct}`, undefined, [comboText(target)])],
  );
  return { steps: [s1, s2] };
}

// ===========================================================================
// knobel-k11-endverhalten: Nur für große x gleich

function endverhalten(level: Level, rng: Rng): Draft {
  for (let i = 0; i < 50; i++) { try { return endverhaltenOnce(level, rng); } catch { /* neuer Versuch mit anderer Funktion */ } }
  return endverhaltenOnce(level, rng);
}
function endverhaltenOnce(level: Level, rng: Rng): Draft {
  // f: gegebene Funktion (Stufe 1 ausmultipliert, Stufe 2 und 3 als Produkt), g = a·x^n + mittlerer Summand + c
  let n: number, f: Poly, fTex: string, mid: number, lead: number, leadCalc: string;
  const sup = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  if (level === 1) {
    n = 2;
    const p = pick(rng, [2, 3, 4, -2, -3, 5]);
    const q = nz(rng, -5, 5);
    const r = nz(rng, -6, 6);
    f = [r, q, p];
    mid = nz(rng, -6, 6, [q]);
    const parts = [[p, "x^{2}"], [q, "x"], [r, ""]] as [number, string][];
    const mixed = shuffle(rng, parts);
    fTex = mixed.map(([c, b], i) => `${c < 0 ? "-" : i ? "+" : ""}${Math.abs(c) === 1 && b ? "" : Math.abs(c)}${b}`).join("");
    leadCalc = `Faktor vor x² in f: ${fmt(p)}`;
  } else if (level === 2) {
    n = 4;
    const res = retry(() => {
      const p = pick(rng, [2, 3, -1, -2, 4]);
      const q = nz(rng, -4, 4);
      const r = nz(rng, -4, 4);
      return Math.abs(q * r) >= 2 ? { p, q, r } : null;
    });
    f = mul([res.q, 0, res.p], [res.r, 0, 1]);
    mid = retry(() => { const v = nz(rng, -6, 6); return trim(f)[2] === v ? null : v; });
    fTex = `(${aTxt(res.p)}x^{2}${res.q < 0 ? "-" : "+"}${Math.abs(res.q)})(x^{2}${res.r < 0 ? "-" : "+"}${Math.abs(res.r)})`;
    leadCalc = `${fmt(res.p)}x² · x² = ${fmt(res.p)}x⁴`;
  } else {
    const res = retry(() => {
      const cubic = rng() < 0.5;
      const k = pick(rng, [1, 2, -1, -2, 3]);
      const m = pick(rng, [2, 3]);
      const s0 = nz(rng, -3, 3), t = nz(rng, -3, 3), u = nz(rng, 1, 4), c = pick(rng, [1, 2, 3]);
      if (s0 === t) return null;
      const pp = cubic ? mul(mul([k], [-s0, 1]), mul([-t, 1], [-u, m])) : mul(mul([k], [-s0, 1]), mul([-u, m], [c, 0, 1]));
      const z = Math.abs(at(pp, 0));
      return z >= 2 && z <= 40 ? { pp, cubic, k, m, s0, t, u, c } : null;
    });
    f = res.pp;
    n = trim(f).length - 1;
    mid = retry(() => { const v = nz(rng, -6, 6); return trim(f)[n - 1] === v ? null : v; });
    const par = (r0: number) => `(x${r0 < 0 ? "+" : "-"}${Math.abs(r0)})`;
    fTex = `${aTxt(res.k)}${par(res.s0)}${res.cubic ? par(res.t) : ""}(${res.m}x-${res.u})${res.cubic ? "" : `(x^{2}+${res.c})`}`;
    leadCalc = `${fmt(res.k)} · 1 · ${res.cubic ? "1 · " : ""}${res.m}${res.cubic ? "" : " · 1"} = ${fmt(res.k * res.m)}`;
  }
  lead = trim(f)[n];
  const f0 = at(f, 0);
  const midPow = level === 1 ? n - 1 : level === 2 ? n - 2 : n - 1;
  const gTex = (a: string, c: string) => `$g(x) = ${a}x^{${n}} ${mid < 0 ? "-" : "+"} ${Math.abs(mid)}${midPow === 1 ? "x" : `x^{${midPow}}`} + ${c}$`;
  void sup;

  // Fehlerwerte: Koeffizienten niedrigerer Hochzahlen und f(0) für a; Beinahe-Treffer für c
  const lowCoefs = trim(f).slice(0, n).filter((v, i) => i > 0 && v !== 0 && v !== lead);
  const aMs = [
    ...(f0 !== lead ? [mr(f0, "Das ist der Wert f(0), nicht der Faktor vor der höchsten Hochzahl. Welcher Summand wächst für große x am stärksten?", 0)] : []),
    ...(lead !== 0 ? [mr(-lead, "Dann zeigt g für große x in die entgegengesetzte Richtung wie f.", 0)] : []),
    ...lowCoefs.map((v) => mr(v, "Das ist der Faktor eines Summanden mit kleinerer Hochzahl. Für große x wird er vom höchsten Summanden überholt.", 0)),
  ];
  const up = rng() < 0.5;
  const dir = up ? 1 : -1;
  const lo = up ? f0 + 5 : f0 - 12;
  const hi = up ? f0 + 12 : f0 - 5;
  const cEx = f0 + dir * (5 + randInt(rng, 0, 7));
  const cCond = `x >= ${lo} and x <= ${hi}`;
  const cMs = [
    mr(f0, "Dann haben f und g denselben Achsenabschnitt. Sie sollen sich bei x = 0 unterscheiden.", 1),
    ...[1, 2, 3, 4].map((d) => mr(f0 + dir * d, `Dann unterscheiden sich f(0) und g(0) nur um ${d}. Verlangt sind mindestens 5.`, 1)),
    ...[5, 8, 12].map((d) => mr(f0 - dir * d, `Dieser Wert liegt ${up ? "unter" : "über"} f(0). Verlangt ist ein Wert ${up ? "über" : "unter"} f(0).`, 1)),
    mr(f0 + dir * 13, "Dann ist der Abstand größer als 12. Verlangt sind höchstens 12.", 1),
  ];
  const gapA = num(lead, { width: 3, decimal: false, accept: `x = ${lead}`, mistakes: aMs });
  const gapC = num(cEx, { width: 3, decimal: false, accept: cCond, mistakes: cMs });

  const s1 = S(
    `Finde a und c so, dass g für große |x| fast wie f verläuft und g(0) mindestens 5 und höchstens 12 ${up ? "über" : "unter"} f(0) liegt.`,
    [text(`Gegeben ist $f(x) = ${fTex}$.`), text(`Gesucht ist ${gTex("a\\,", "c")}.`),
      text("Für sehr große $|x|$ soll g fast genauso verlaufen wie f. Das Verhältnis $g(x) : f(x)$ kommt dann der 1 beliebig nahe."),
      line("a = ", gapA), line("c = ", gapC)],
    "Für sehr große |x| entscheidet nur der Summand mit der höchsten Hochzahl. Alle anderen werden davon überholt.",
    level >= 2
      ? "Nimm aus jeder Klammer nur den Summanden mit der höchsten Hochzahl. Die Zahl c ist der Wert von g bei x = 0."
      : "Welcher Summand von f ist für große |x| ausschlaggebend? Die Zahl c ist der Wert von g bei x = 0.",
    [
      wl("Verlauf für große x", `Für große |x| zählt nur der Summand mit der höchsten Hochzahl x${sup[n]}.${level === 1 ? "" : " Er entsteht, wenn du in jeder Klammer den höchsten Summanden nimmst und alles multiplizierst."} Damit g so verläuft wie f, braucht g denselben Faktor davor wie f.`, undefined, [leadCalc, `a = ${fmt(lead)}`]),
      wl("Wert bei x = 0", `f(0) = ${fmt(f0)}. Der Wert c = g(0) soll mindestens 5 und höchstens 12 ${up ? "über" : "unter"} f(0) liegen, zum Beispiel ${fmt(cEx)}.`, undefined, [`f(0) = ${fmt(f0)}`, `${fmt(lo)} ≤ c ≤ ${fmt(hi)}`]),
    ],
  );

  // Schritt 2: Prozentwerte an zwei Stellen (h hat denselben oder einen anderen höchsten Summanden)
  const same = rng() < 0.5;
  const xsList = n === 2 ? [[10, 100], [10, 50]] : n === 3 ? [[5, 20], [10, 50], [6, 30]] : [[5, 10], [4, 10], [6, 12]];
  const pct = (e: { fx: number; hx: number }) => Math.round((100 * Math.abs(e.hx - e.fx)) / Math.abs(e.fx) * 10) / 10;
  const dd = retry(() => {
    const xs = pick(rng, xsList);
    const u = nz(rng, -5, 5), v = nz(rng, -8, 8);
    const delta = same ? 0 : pick(rng, [1, -1, 2, -2]);
    if (!same && (lead + delta === 0 || Math.abs(delta) > Math.abs(lead) * 1.5)) return null;
    const dPoly: Poly = n === 2 || n === 3 ? [v, u] : [v, 0, u];
    const h = trim(f).map((c, i) => c + (dPoly[i] ?? 0));
    h[n] = (h[n] ?? 0) + delta;
    const val = xs.map((x) => ({ x, fx: at(f, x), hx: at(h, x) }));
    if (val.some((e) => Math.abs(e.fx) < 20 || e.hx === e.fx)) return null;
    const [p1, p2] = val.map(pct);
    if (same) return p1 > p2 && p2 >= 0.1 && p1 < 100 ? { h, val, p1, p2 } : null;
    return p1 < 250 && p2 < 250 && Math.abs(p1 - p2) < 0.5 * Math.max(p1, p2) ? { h, val, p1, p2 } : null;
  });
  const { h, val, p2 } = dd;
  const hTex = polyTex(h);
  const qTxt = fmt(Math.round((100 * Math.abs(h[n] - lead)) / Math.abs(lead) * 10) / 10);
  const gapsP = val.map((e) => {
    const ans = pct(e);
    const ms = [mr(Math.round((100 * Math.abs(e.hx - e.fx)) / Math.abs(e.hx) * 10) / 10, "Der Prozentsatz bezieht sich auf f(x), nicht auf h(x).", 1)].filter((m) => m.value !== ans);
    return num(ans, { width: 5, signed: false, round: 1, unit: "%", mistakes: ms });
  });
  const tableP = tab(["x", "f(x)", "h(x)", "Unterschied in % von f(x)"], val.map((e, i) => [[fmt(e.x)], [fmt(e.fx)], [fmt(e.hx)], [gapsP[i]]]));
  const s2 = S(
    "Vergleiche f mit h. Runde auf eine Nachkommastelle.",
    [text(`Gegeben ist außerdem $h(x) = ${hTex}$. Wie groß ist der Unterschied $|h(x) - f(x)|$ im Verhältnis zu f(x)?`), tableP],
    "Berechne zuerst den Unterschied der beiden Funktionswerte. Wie viel Prozent von f(x) ist das?",
    "Teile den Unterschied durch f(x) und rechne in Prozent um. Runde auf eine Stelle nach dem Komma.",
    [
      wl("Unterschied berechnen", "Ziehe die beiden Funktionswerte voneinander ab und nimm den Betrag.", undefined, val.map((e) => `|${fmtP(e.hx)} − ${fmtP(e.fx)}| = ${fmt(Math.abs(e.hx - e.fx))}`)),
      wl("In Prozent von f(x)", "Teile den Unterschied durch f(x) und multipliziere mit 100.", undefined, val.map((e) => `${fmt(Math.abs(e.hx - e.fx))} : ${fmt(Math.abs(e.fx))} · 100 ≈ ${fmt(pct(e))} %`)),
    ],
  );

  // Schritt 3: Auswahl, richtig hängt davon ab, ob die höchsten Summanden gleich sind
  const sinkt = "Die Prozentwerte sinken weiter gegen 0, weil bei f und h der höchste Summand gleich ist.";
  const bleibt = `Die Prozentwerte nähern sich ${qTxt} %, weil bei f und h die höchsten Summanden verschieden sind.`;
  // Bei verschiedenen höchsten Summanden können die Werte wirklich über p2 hinaus wachsen (Grenzwert q >= p2).
  // Dann wäre dieser Ablenker wahr, deshalb behauptet er dort Wachstum ohne Grenze.
  const x2 = val[val.length - 1].x;
  const q = (100 * Math.abs(h[n] - lead)) / Math.abs(lead);
  const ueberP2 = !same && (Math.round(q * 10) / 10 >= p2 || Array.from({ length: 2000 }, (_, i) => x2 + (i + 1) / 2)
    .some((x) => (100 * Math.abs(at(h, x) - at(f, x))) / Math.abs(at(f, x)) > p2 + 0.05));
  const wachsen: [string, string] = [
    ueberP2
      ? "Die Prozentwerte wachsen über jede Grenze, weil der Unterschied der Funktionswerte immer größer wird."
      : `Die Prozentwerte wachsen weiter über ${fmt(p2)} % hinaus, weil der Unterschied der Funktionswerte wächst.`,
    "Der Unterschied wächst zwar, aber f(x) wächst mit. Entscheidend ist, was mit dem Verhältnis passiert.",
  ];
  const schnitt: [string, string] = ["Die Prozentwerte werden ab einem bestimmten x genau 0, weil sich die Graphen von f und h dann schneiden.", "Ein Schnittpunkt gilt nur für ein einzelnes x. Für sehr große x entscheidet der höchste Summand."];
  const fremd: [string, string] = same
    ? [`Die Prozentwerte bleiben bei etwa ${fmt(p2)} %, weil die höchsten Summanden von f und h verschieden sind.`, "Vergleiche die höchsten Summanden von f und h. Sind sie wirklich verschieden?"]
    : [sinkt, "Vergleiche die höchsten Summanden von f und h. Sind sie wirklich gleich?"];
  const s3 = S(
    "Was geschieht mit den Prozentwerten, wenn x immer größer wird?",
    [pickOne(rng, same ? sinkt : bleibt, [wachsen, schnitt, fremd], 0, 4)],
    "Wie viel Prozent sind es bei der ersten Zeile, wie viel bei der zweiten? Welcher Summand bestimmt für große x den Wert?",
    "Vergleiche den höchsten Summanden von f mit dem von h. Sind sie gleich oder verschieden?",
    [wl("Verhältnis beobachten", same
      ? "Je größer x wird, desto mehr bestimmt der höchste Summand den Wert. Er ist bei f und h gleich, also werden die Funktionswerte im Verhältnis immer ähnlicher."
      : `Je größer x wird, desto mehr bestimmt der höchste Summand den Wert. Er ist bei f und h verschieden, deshalb bleibt ein fester Unterschied von etwa ${qTxt} %.`)],
  );
  return { steps: [s1, s2, s3] };
}

// ===========================================================================
// knobel-k11-differenzen: Punkte bestimmen den Grad

const orderName = (m: number) => (m === 0 ? "y-Werte" : `${m}. Differenzen`);

function differenzen(level: Level, rng: Rng): Draft {
  const degs = level === 1 ? [1, 2] : level === 2 ? [2, 3] : [3, 4];
  const d = pick(rng, degs);
  const L = level === 3 ? 6 : 5;
  const x0 = level === 3 ? pick(rng, [-2, -1, 0]) : 0;
  const xs = Array.from({ length: L }, (_, i) => x0 + i);
  const rowsCount = level === 1 ? 2 : level === 2 ? 3 : 4; // Zeilen mit Differenzen

  const p = retry(() => {
    const coef = Array.from({ length: d + 1 }, (_, i) => (i === d ? nz(rng, -3, 3) : randInt(rng, -4, 4)));
    if (d >= 3 && Math.abs(coef[d]) > 2) return null;
    if (coef.filter((c) => c !== 0).length < (d === 1 ? 2 : 3)) return null;
    const ys = xs.map((x) => at(coef, x));
    if (Math.max(...ys.map(Math.abs)) > 60) return null;
    return coef;
  });
  const ys = xs.map((x) => at(p, x));
  const next = at(p, x0 + L);
  // Differenzenschema
  const diffs: number[][] = [ys];
  for (let k = 1; k <= rowsCount; k++) { const prev = diffs[k - 1]; diffs.push(prev.slice(1).map((v, i) => v - prev[i])); }
  // Fortsetzung: gleichbleibende d-te Differenz, dann nach unten aufbauen
  const cont: number[] = diffs.map((r) => r[r.length - 1]);
  const lastConst = cont[d];
  const contNext: number[] = [];
  contNext[d] = lastConst;
  for (let k = d - 1; k >= 0; k--) contNext[k] = cont[k] + contNext[k + 1];

  const startRow = level === 3 ? 2 : 1; // Stufe 3: erste Differenzen sind gegeben
  const cell = (k: number, j: number) => {
    const v = diffs[k][j];
    return num(v, { width: 4, decimal: false, mistakes: v !== 0 ? [mr(-v, "Ziehe den linken Wert vom rechten ab, nicht umgekehrt.", k - startRow)] : [] });
  };
  const blank: string[] = [""];
  const rowsT = [
    [["y"], ...ys.map((v) => [fmt(v)])],
    ...Array.from({ length: rowsCount }, (_, i) => {
      const k = i + 1;
      const cells = Array.from({ length: L }, (_, j) => (j < k ? blank : k < startRow ? [fmt(diffs[k][j - k])] : [cell(k, j - k)]));
      return [[`${k}. Differenzen`], ...cells];
    }),
  ];
  const pointsText = xs.map((x, i) => `(${fmt(x)} | ${fmt(ys[i])})`).join(", ");
  const head = ["x", ...xs.map((x) => fmt(x))];
  const table = tab(head, rowsT as never);
  const s1 = S(
    "Fülle die Differenzentabelle aus.",
    [text(`Eine ganzrationale Funktion läuft durch die Punkte ${pointsText}.`),
      text("Eine Differenz ist der Unterschied zweier benachbarter Werte: rechter Wert minus linker Wert. Sie steht unter dem rechten der beiden Werte. Jede Zeile entsteht aus der Zeile darüber."), table],
    "Rechne in jeder Zeile von links nach rechts: rechter Wert minus linker Wert. Die nächste Zeile berechnest du aus der Zeile darüber.",
    "Ziehe bei den ersten beiden Werten den linken vom rechten ab. Mache das mit allen Nachbarn, dann mit der neuen Zeile.",
    Array.from({ length: rowsCount - (startRow - 1) }, (_, i) => {
      const k = i + startRow;
      return wl(`${k}. Differenzen`, k === 1 ? "Ziehe bei je zwei benachbarten y-Werten den linken vom rechten ab." : `Ziehe bei je zwei benachbarten Werten der ${orderName(k - 1)} den linken vom rechten ab.`, undefined, [diffs[k].map(fmt).join(", ")]);
    }),
  );

  // Schritt 2: Mindestgrad
  const gradMs = [
    mr(d + 1, "Eine Zeile früher waren die Werte schon alle gleich. Der Grad hängt mit dieser Zeile zusammen.", 1),
    mr(d - 1, `Bei Grad ${d - 1} müssten schon die ${orderName(d - 1)} alle gleich sein. Das ist nicht der Fall.`, 1),
  ].filter((m) => m.value >= 0);
  const s2 = S(
    "Untersuche die Tabelle und bestimme den Grad.",
    [text("Schau dir die Zeilen an. In Zeile ", num(d, { width: 2, signed: false, decimal: false, mistakes: [mr(d + 1, "In der Zeile davor waren die Werte schon alle gleich.", 0), ...(d - 1 >= 0 ? [mr(d - 1, "In dieser Zeile sind noch nicht alle Werte gleich. Schau noch einmal hin.", 0)] : [])] }), " stehen zum ersten Mal lauter gleiche Werte."),
      text("Die Funktion hat mindestens den Grad ", num(d, { width: 2, signed: false, decimal: false, mistakes: gradMs }), ".")],
    "Eine Gerade hat schon in der ersten Zeile lauter gleiche Werte. Was ist bei einer Parabel?",
    "Probiere die Tabelle für eine einfache Funktion aus, zum Beispiel y = x² mit fünf Punkten. Wie hängen die Zeile und der Grad zusammen?",
    [
      wl("Erste konstante Zeile", `In der Zeile ${d} stehen zum ersten Mal lauter gleiche Werte: ${diffs[d].map(fmt).join(", ")}.`, undefined, [`Zeile ${d}`]),
      wl("Zeile und Grad", `Bei einer Geraden sind die 1. Differenzen konstant, bei einer Parabel die 2. Allgemein gehört zu den konstanten ${d}. Differenzen der Grad ${d}.`, undefined, [`Grad ${d}`]),
    ],
  );

  // Schritt 3: Fortsetzen
  const yMs = d >= 2 ? [mr(ys[L - 1] + diffs[1][diffs[1].length - 1], "So rechnest du mit gleichbleibender 1. Differenz weiter. Die 1. Differenzen ändern sich aber von Zeile zu Zeile.", 0)] : [];
  const nextLines = Array.from({ length: d }, (_, i) => {
    const k = d - 1 - i;
    return `Die ${orderName(k)} gehen von ${fmt(cont[k])} auf ${fmt(contNext[k])}.`;
  });
  const s3 = S(
    `Setze die Tabelle nach rechts fort. Welchen y-Wert hat die Funktion bei x = ${fmt(x0 + L)}?`,
    [text(`Die ${orderName(d)} bleiben bei jedem weiteren Punkt gleich. Daraus entstehen von unten nach oben die nächsten Werte.`), text(`Bei x = ${fmt(x0 + L)} hat die Funktion den y-Wert `, num(next, { width: 4, decimal: false, mistakes: yMs.filter((m) => m.value !== next) }), ".")],
    "Die konstante Zeile bekommt einen weiteren gleichen Wert. Rechne dann Zeile für Zeile nach oben.",
    "Der neue Wert einer Zeile ist ihr letzter Wert plus der neue Wert der Zeile darunter.",
    [wl("Tabelle verlängern", `Die ${orderName(d)} bleiben gleich. Von dort aus rechnest du Zeile für Zeile nach oben: neuer Wert = letzter Wert der Zeile + neuer Wert der Zeile darunter.`, undefined, nextLines)],
  );

  // Schritt 4: Begründung
  const m = d - 1;
  const right = `Die ${orderName(m)} sind nicht alle gleich. Bei Grad ${m} wären sie es.`;
  const s4 = S(
    `Warum reicht eine Funktion vom Grad ${m} nicht aus?`,
    [pickOne(rng, right, [
      [`Bei ${L} Punkten braucht man immer Grad ${L - 1}, das ist Pflicht.`, "Die Zahl der Punkte allein entscheidet nicht. Durch viele Punkte kann auch ein viel kleinerer Grad reichen, wenn die Differenzen passen."],
      // bei m = 1 wäre ungleichmäßiges Wachstum eine richtige Begründung, deshalb dort ein anderer Ablenker
      m === 1
        ? ["Die y-Werte sind nicht alle gleich, deshalb muss der Grad höher sein.", "Auch bei einer Geraden sind die y-Werte meist verschieden. Entscheidend ist, in welcher Differenzenzeile alle Werte gleich werden."]
        : ["Die y-Werte wachsen nicht gleichmäßig an, deshalb muss der Grad höher sein.", "Ungleichmäßiges Wachstum sagt noch nicht den Grad. Entscheidend ist, in welcher Differenzenzeile alle Werte gleich werden."],
      ["Der Graph geht nicht durch den Ursprung, deshalb muss der Grad höher sein.", "Ob der Ursprung dabei ist, hat mit dem Grad nichts zu tun. Eine Verschiebung ändert die Differenzen nicht."],
    ], 0, 4)],
    "Denke an die Zeile, in der alle Werte gleich sind. In welcher Zeile müsste das bei dem kleineren Grad schon der Fall sein?",
    "Prüfe diese Zeile in deiner Tabelle. Sind dort alle Werte gleich?",
    [wl("Warum nicht kleiner?", `Bei einer Funktion vom Grad ${m} wären die ${orderName(m)} alle gleich. Das ist hier nicht so: ${m === 0 ? diffs[0].map(fmt).join(", ") : diffs[m].map(fmt).join(", ")}.`)],
  );
  return { steps: [s1, s2, s3, s4] };
}

export const knobelK11GanzrationalBlocks: BlockDef[] = [
  block("knobel-k11-faktor", faktor),
  block("knobel-k11-kombi", kombi),
  block("knobel-k11-endverhalten", endverhalten),
  block("knobel-k11-differenzen", differenzen),
];
