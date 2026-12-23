// Klasse 11 · Kapitel 3 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu ganzrationalen Funktionen.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Nur vorhandene Formate: Zahlenlücken mit Bedingung (accept, distinct),
// Termfeld in Linearfaktorform, Auswahl je Zeile mit gezielter Rückmeldung, Tabellen mit Lücken.
// Die Eigenschaften-Kombinationen (knobel-k11-kombi) stecken in util-knobel-k11-ganzrational.ts.

import type { BlockDef, Content, Level, Rng, Step } from "../types";
import { type Combo, comboExample, comboExampleParts, comboText, comboVerdict, pickCombos, REASON_TEXT, type Rule, symmetry, violations } from "./util-knobel-k11-ganzrational";
import { block, type Draft, fmt, line, mr, num, pick, pickMany, pickOne, randInt, retry, S, shuffle, tab, text, wl } from "./util-knobel-k11";
import { sel } from "./util-k8-k4";
import { add, at, fromRoots, mul, polyFn, polyTex, shiftX, sub, trim, type Poly } from "./util-k11-poly";
import { factorsInput, lf, polyCoord, polyWin, tf } from "./util-k11-k3b";

const nz = (rng: Rng, lo: number, hi: number, not: number[] = []): number => retry(() => { const v = randInt(rng, lo, hi); return v === 0 || not.includes(v) ? null : v; });
const sortAsc = (v: number[]) => [...v].sort((x, y) => x - y);
const fmtP = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));
const aTxt = (a: number) => (a === 1 ? "" : a === -1 ? "−" : fmt(a));
/** Faktor vor x in TeX und Funktionstermen: 1 → "", −1 → "-" */
const coefX = (a: number) => (a === 1 ? "" : a === -1 ? "-" : String(a));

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
      wl("Wert bei x = 0", `Für jede Möglichkeit rechnest du f(0) aus. Es muss mindestens ${fmt(T)} sein.`, undefined, sorted.map((r) => `c = ${fmt(r)} ergibt f(0) = ${fmt(Q * r)}${Q * r >= T ? " ≥ " + fmt(T) : " < " + fmt(T)}`)),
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
    [{ ...wl("Produkt aufschreiben", `Bei c = ${fmt(best)} hat f den größten Wert bei x = 0. Die Nullstelle ${fmt(best)} ist dann doppelt und der Graph berührt dort nur.`, undefined, [`f(x) = ${factorsText2(roots4, 1)}`]), show: [polyCoord([fromRoots(roots4, 1)], polyWin([fromRoots(roots4, 1)], Math.min(...rs) - 1, Math.max(...rs) + 1, 40), ["f"])] }],
  );
  return { steps: [s1, s2] };
}

// ---------------------------------------------------------------------------
// Stufe 1/2: Bildrätsel. Nullstellen am Graphen ablesen, der versteckte Punkt verrät die Zahl vor den Klammern.

function bildraetsel(level: Level, rng: Rng): Draft {
  const res = retry(() => {
    let sicht: number[];
    let roots: number[];
    const h = pick(rng, [-8, -7, -6, -5, 5, 6, 7, 8]); // versteckte Nullstelle, nicht im Bild
    if (level === 1) {
      sicht = [nz(rng, -3, 3), nz(rng, -3, 3)];
      if (sicht[0] === sicht[1]) return null;
      roots = [...sicht, h];
    } else {
      const r = nz(rng, -3, 3), t = nz(rng, -3, 3, [r]);
      sicht = [r, r, t];
      roots = [...sicht, h];
    }
    const a = pick(rng, level === 1 ? [0.5, -0.5, 0.25, -0.25, 1, -1] : [0.25, -0.25, 0.5, -0.5]);
    const poly = fromRoots(roots, a);
    const y0 = at(poly, 0);
    const lo = Math.min(0, ...sicht) - 1, hi = Math.max(0, ...sicht) + 1;
    if (h >= lo - 1 && h <= hi + 1) return null;
    const qs = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((q) => q !== 0 && !roots.includes(q) && Number.isInteger(at(poly, q) * 2) && Math.abs(at(poly, q)) <= 30);
    if (!qs.length) return null;
    const q = pick(rng, qs);
    let top = 0;
    for (let x = lo; x <= hi; x += 0.25) top = Math.max(top, Math.abs(at(poly, x)));
    return Number.isInteger(y0 * 2) && top <= 36 && top >= 2 && Math.abs(y0) >= 1 && Math.abs(y0) <= 30 ? { roots: sortAsc(roots), sicht, a, poly, y0, lo, hi, h, q } : null;
  });
  const { roots, sicht, a, poly, y0, lo, hi, h, q } = res;
  const win = polyWin([poly], lo, hi, 40);
  const bild = polyCoord([poly], win, ["f"]);
  const yq = at(poly, q);
  const graph: Content = { ...bild, points: [{ at: [0, y0], label: "P", place: "ne" }, { at: [q, yq], label: "Q", place: "ne" }] };
  const grad = level === 1 ? 3 : 4;
  const ms = [
    { term: factorsInput(roots, 1), message: "Deine Nullstellen passen, aber der Graph geht nicht durch P. Was steht vor den Klammern?", row: 2 },
    { term: factorsInput(roots.map((r) => -r), a), message: "Setze eine Nullstelle aus dem Bild in deinen Term ein. Kommt 0 heraus?", row: 0 },
    { term: factorsInput(roots, -a), message: "Prüfe das Vorzeichen: Setze x = 0 ein. Kommt die Höhe von P heraus?", row: 2 },
  ];
  // Anteil der sichtbaren Klammern bei 0 und bei q
  const s0 = at(fromRoots(sicht, 1), 0), sq = at(fromRoots(sicht, 1), q);
  const s1 = S(
    "Welche Gleichung gehört zu diesem Graphen? Schreibe f(x) als Produkt.",
    [text(`Der Graph gehört zu einer ganzrationalen Funktion vom Grad ${grad}. Er geht durch P(0 | ${fmt(y0)}) und Q(${fmt(q)} | ${fmt(yq)}). Eine Nullstelle liegt außerhalb des Bildes.`), graph,
      text("f(x) = ", tf(factorsInput(roots, a), { form: "linear-factors", mistakes: ms }))],
    level === 1 ? "Zwei Nullstellen siehst du. Wie viele fehlen noch, und was weißt du durch P und Q?" : "Wo schneidet der Graph, wo berührt er nur? Wie viele Klammern fehlen dann noch?",
    "Setze für die fehlende Nullstelle einen Buchstaben ein. P und Q liefern je eine Gleichung. Teile die eine durch die andere.",
    [wl("Sichtbare Nullstellen", level === 1 ? "Zu jeder Nullstelle r gehört die Klammer (x − r). Die dritte Nullstelle c ist noch unbekannt." : "Zu jeder Nullstelle r gehört die Klammer (x − r). Wo der Graph nur berührt, kommt sie zweimal vor. Die letzte Nullstelle c ist noch unbekannt.", undefined, [`f(x) = a · ${factorsText2(sicht, 1)} · (x − c)`]),
      wl("Zwei Punkte", "P und Q eingesetzt ergeben zwei Gleichungen für a und c.", undefined, [`a · ${fmtP(s0)} · (−c) = ${fmt(y0)}`, `a · ${fmtP(sq)} · (${fmt(q)} − c) = ${fmt(yq)}`]),
      wl("Lösen", "Aus beiden Gleichungen folgen die versteckte Nullstelle und die Zahl davor.", undefined, [`c = ${fmt(h)}`, `a = ${fmt(a)}`])],
  );
  return { steps: [s1] };
}
const faktor = (level: Level, rng: Rng): Draft => (level === 3 ? faktorDrei(rng) : bildraetsel(level, rng));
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
  // ein bis drei unmögliche Zeilen, damit man nicht mitzählen kann
  const nNo = pick(rng, [1, 2, 3]);
  const six = pickCombos(rng, level, nNo === 3 ? 3 : 2);
  const no = six.filter((c) => comboVerdict(c) !== null).slice(0, nNo);
  const yes = six.filter((c) => comboVerdict(c) === null).slice(0, 4 - nNo);
  const combos = six.filter((c) => no.includes(c) || yes.includes(c));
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
    const p = comboExampleParts(c).p;
    return { ...wl(`Kombination ${i + 1}`, "Das geht, denn die Angaben widersprechen sich nicht. Ein Beispiel zeigt es.", `f(x) = ${ex}`, [comboText(c)]), show: [polyCoord([p], polyWin([p], -3, 3, 20), ["f"])] };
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

  const s2 = beispielWahl(rng, yes);

  // Schritt 3: Begründung zu einer unmöglichen Kombination
  const imps = combos.filter((c) => comboVerdict(c) !== null);
  const target = pick(rng, imps);
  const rule = comboVerdict(target)!;
  const correct = REASON_TEXT[rule];
  const pool: { text: string; why: string }[] = [];
  // Regeln, die die Unmöglichkeit ebenfalls begründen, sind keine Ablenker. "ungerade" nennt auch die Richtung der Enden und
  // ließe sich bei der Regel "enden" immer als Begründung lesen (auch bei geradem Grad), deshalb dort nie als Ablenker.
  // Stehen Symmetrie und Enden beide in der Kombination, ist auch die Regel zu den Enden vertretbar (sie passen nicht zusammen)
  const alsoRight = new Set<Rule>([...violations(target), ...(rule === "enden" ? ["ungerade" as const] : []), ...(target.sym && target.ends !== undefined ? ["enden" as const] : [])]);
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
      ?? rules.find((r) => r !== rule && !violations(target).includes(r) && !(r === "enden" && target.sym && target.ends !== undefined) && longEnough(REASON_TEXT[r]))!;
    pool.push({ text: REASON_TEXT[extra], why: `Diese Regel stimmt zwar, erklärt hier aber nichts. In der Kombination steht: ${comboText(target)}. Prüfe, welche dieser Angaben sich widersprechen.` });
  }
  const wrongs = retry(() => {
    const w = shuffle(rng, pool).slice(0, 3);
    return w.length === 3 && w.some((o) => longEnough(o.text)) ? w : null;
  }).map((o): [string, string] => [o.text, o.why]);
  const s3 = S(
    "Welche Begründung zeigt, warum diese Kombination nicht geht?",
    [text(`${comboText(target)}`), pickOne(rng, correct, wrongs, 0)],
    "Die Begründung muss zu den Angaben der Kombination passen. Eine Regel, die nur wahr ist, reicht nicht.",
    "Zwei Angaben der Kombination passen nicht zusammen. Welche Regel verbindet genau diese beiden?",
    [wl("Widerspruch finden", `Bei dieser Kombination gilt: ${correct}`, undefined, [comboText(target)])],
  );
  return { steps: [s1, s2, s3] };
}

/** Schritt 2: zu einer möglichen Kombination den passenden Graphen finden. Die anderen Graphen verletzen sichtbar eine Angabe */
function beispielWahl(rng: Rng, yes: Combo[]): Step {
  const target = [...yes].sort((x, y) => Object.keys(y).length - Object.keys(x).length)[0];
  const right = comboExampleParts(target).p;
  const n = target.n;
  const zeros = (p: Poly) => {
    // verschiedene reelle Nullstellen: ganzzahlige (auch Berührstellen) und dazu Vorzeichenwechsel dazwischen
    const stellen: number[] = [];
    for (let x = -12; x <= 12; x++) if (Math.abs(at(p, x)) < 1e-9) stellen.push(x);
    for (let i = -240; i < 240; i++) {
      const a = i / 20 + 0.0137, b = a + 0.05;
      if (at(p, a) * at(p, b) < 0 && !stellen.some((x) => x >= a && x <= b)) stellen.push(a);
    }
    return stellen.length;
  };
  const passt = (p: Poly) => {
    const q = trim(p), top = q[q.length - 1];
    if (target.sym && symmetry(q) !== (target.sym === "achse" ? "achse" : "ursprung")) return false;
    if (target.ends !== undefined && ((top < 0) !== (target.ends === 1 || target.ends === 3))) return false;
    if (target.k !== undefined && zeros(q) !== target.k) return false;
    return true;
  };
  const kand: Poly[] = [right.map((v) => -v), shiftX(right, 1), shiftX(right, -1), add(right, [6]), add(right, [-6])];
  for (let k = 0; k <= n; k++) {
    if (k === 0 && n % 2 === 1) continue;
    const p = comboExampleParts({ n, k }).p;
    kand.push(p, p.map((v) => -v));
  }
  const gleich = (a: Poly, b: Poly) => [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].every((x) => Math.abs(at(a, x) - at(b, x)) < 1e-9);
  const falsch: Poly[] = [];
  for (const p of shuffle(rng, kand)) if (falsch.length < 3 && !passt(p) && !falsch.some((o) => gleich(o, p))) falsch.push(p);
  const alle = shuffle(rng, [right, ...falsch]);
  const win = polyWin(alle, -5, 5, 20);
  const answer = alle.indexOf(right);
  return S(
    "Diese Kombination gibt es. Welcher Graph zeigt ein Beispiel dafür?",
    [text(comboText(target)), {
      t: "choice", options: alle.map((_, i) => "ABCD"[i]), answer: [answer], cards: alle.map((p) => polyCoord([p], win)),
      mistakes: alle.map((_, i) => i).filter((i) => i !== answer).map((i) => ({ option: i, message: "Prüfe jede Angabe der Kombination einzeln an diesem Graphen. Eine passt nicht.", row: 0 })),
    }],
    "Gehe die Angaben nacheinander durch und streiche alle Graphen, bei denen eine nicht stimmt.",
    "Zähle die Stellen auf der x-Achse, prüfe die Spiegelung und schau, wohin die beiden Enden zeigen.",
    [{ ...wl("Angaben prüfen", "Nur dieser Graph erfüllt alle Angaben der Kombination.", `f(x) = ${comboExample(target)}`, [comboText(target)]), show: [polyCoord([right], win, ["f"])] }],
  );
}

// ===========================================================================
// knobel-k11-endverhalten: Nur für große x gleich

function endverhalten(level: Level, rng: Rng): Draft {
  for (let i = 0; i < 50; i++) { try { return endverhaltenOnce(level, rng); } catch { /* neuer Versuch mit anderer Funktion */ } }
  return endverhaltenOnce(level, rng);
}
function endverhaltenOnce(level: Level, rng: Rng): Draft {
  // f: gegebene Funktion (Stufe 1 ausmultipliert, Stufe 2 und 3 als Produkt), g = a·x^n + mittlerer Summand + c
  let n: number, f: Poly, fTex: string, lead: number, leadCalc: string;
  const sup = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  if (level === 1) {
    n = 2;
    const p = pick(rng, [2, 3, 4, -2, -3, 5]);
    const q = nz(rng, -5, 5);
    const r = nz(rng, -6, 6);
    f = [r, q, p];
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
    fTex = `(${aTxt(res.p)}x^{2}${res.q < 0 ? "-" : "+"}${Math.abs(res.q)})(x^{2}${res.r < 0 ? "-" : "+"}${Math.abs(res.r)})`;
    leadCalc = `${aTxt(res.p)}x² · x² = ${aTxt(res.p)}x⁴`;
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
    const par = (r0: number) => `(x${r0 < 0 ? "+" : "-"}${Math.abs(r0)})`;
    fTex = `${aTxt(res.k)}${par(res.s0)}${res.cubic ? par(res.t) : ""}(${res.m}x-${res.u})${res.cubic ? "" : `(x^{2}+${res.c})`}`;
    leadCalc = `${fmt(res.k)} · 1 · ${res.cubic ? "1 · " : ""}${res.m}${res.cubic ? "" : " · 1"} = ${fmt(res.k * res.m)}`;
  }
  lead = trim(f)[n];
  const f0 = at(f, 0);
  const midPow = level === 1 ? n - 1 : level === 2 ? n - 2 : n - 1;
  // größer als der Faktor in f, damit g(x) − f(x) in der Tabelle positiv ist und wächst
  const mid = retry(() => { const v = (trim(f)[midPow] ?? 0) + randInt(rng, 1, 6); return v !== 0 && Math.abs(v) <= 20 ? v : null; });
  const gTex = (a: string, c: string) => `$g(x) = ${a}x^{${n}} ${mid < 0 ? "-" : "+"} ${coefX(Math.abs(mid))}${midPow === 1 ? "x" : `x^{${midPow}}`} + ${c}$`;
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

  // Schritt 2: nah und fern sehen. Der Abstand wächst, das Verhältnis geht trotzdem gegen 1.
  const g: number[] = [];
  while (g.length <= n) g.push(0);
  g[0] = cEx; g[midPow] = mid; g[n] = lead;
  const zoom = (X: number, name: string): Content => {
    let top = 1;
    for (let x = -X; x <= X; x += X / 50) top = Math.max(top, Math.abs(at(f, x)), Math.abs(at(g, x)));
    const mag = 10 ** Math.floor(Math.log10(top / 4));
    const yStep = mag * (top / 4 / mag > 5 ? 10 : top / 4 / mag > 2 ? 5 : top / 4 / mag > 1 ? 2 : 1);
    const yMax = Math.ceil(top / yStep) * yStep;
    return { t: "coord", xMin: -X, xMax: X, yMin: -yMax, yMax, xStep: X / 4, yStep, yNumbers: false, xLabel: name, graphs: [{ fn: polyFn(f), label: "f" }, { fn: polyFn(g), label: "g", color: "coral", dashed: true }] };
  };
  // Tabelle mit zwei bzw. drei kleinen x; gesucht ist die erste Zehnerpotenz, ab der das Verhältnis nah genug an 1 liegt (weiter rechts als die Tabelle)
  const diff = sub(g, f);
  const xs = midPow === n - 2 ? [10, 100] : [10, 100, 1000];
  if (at(diff, 10) <= 0 || at(diff, 100) <= at(diff, 10)) throw new Error("Abstand nicht positiv");
  const dev = (x: number) => Math.abs(at(diff, x) / at(f, x));
  const exps = Array.from({ length: 9 }, (_, i) => i + 1);
  const passend = [2, 3, 4, 5, 6, 7, 8].flatMap((m) => {
    const tol = 10 ** -m;
    const k = exps.find((e) => dev(10 ** e) < tol);
    // jenseits der Tabelle, nicht knapp an der Grenze
    return k !== undefined && k > xs.length && k <= 7 && dev(10 ** k) < 0.8 * tol && dev(10 ** (k - 1)) > 1.25 * tol ? [{ m, k }] : [];
  });
  if (!passend.length) throw new Error("keine Schranke");
  const { m: stellen, k: hoch } = pick(rng, passend);
  const tolTxt = `0,${"0".repeat(stellen - 1)}1`;
  const grenze = 10 ** hoch;
  const nah = (v: number) => (Math.round(v * 1e8) / 1e8).toFixed(8).replace(/0+$/, "").replace(/\.$/, "").replace(".", ",").replace("-", "−");
  const rows = xs.map((x) => [[fmt(x)], [fmt(at(diff, x))], [nah(at(g, x) / at(f, x))]]);
  const gShow = polyTex(g);
  const s2 = S(
    `Ab welcher Zahl x = 10, 100, 1000, … liegt g(x) : f(x) näher als ${tolTxt} an 1?`,
    [text(`Nimm die Lösung $g(x) = ${gShow}$. Die Bilder zeigen f und g (gestrichelt), oben nah und unten weit weg. Die Tabelle zeigt den Abstand und das Verhältnis.`), zoom(3, "nah"), zoom(n >= 4 ? 20 : 100, "fern"),
      tab(["x", "g(x) − f(x)", "g(x) : f(x)"], rows as never),
      text("Ab x = ", num(grenze, { width: 9, decimal: false, signed: false, mistakes: [mr(grenze / 10, `Hier liegt das Verhältnis noch nicht näher als ${tolTxt} an 1.`, 0), mr(grenze * 10, "Dort passt es, aber schon früher reicht es.", 0)] }), ".")],
    "Der Abstand wird immer größer. Schau stattdessen, wie weit das Verhältnis von 1 entfernt ist.",
    "Was passiert mit dem Unterschied zu 1, wenn x zehnmal so groß wird? Setze das Muster über die Tabelle hinaus fort.",
    [wl("Muster erkennen", `Der Abstand wächst, der Unterschied des Verhältnisses zu 1 wird trotzdem bei jedem Schritt ungefähr ${midPow === n - 2 ? "hundertmal" : "zehnmal"} kleiner.`, undefined, xs.map((x) => `x = ${fmt(x)}: Unterschied zu 1 etwa ${nah(dev(x))}`)),
      wl("Fortsetzen", `Bei x = ${fmt(grenze)} ist der Unterschied zum ersten Mal kleiner als ${tolTxt}.`)],
  );

  // Schritt 3: bei welchen anderen g passiert dasselbe?
  type Kand = { tex: string; ok: boolean; why: string };
  const k1 = pick(rng, [3, 5, 7, 20]), k2 = pick(rng, [10, 50, 100]), c2 = pick(rng, [1, 4, 9]);
  const pw = (e: number) => (e === 1 ? "x" : `x^{${e}}`);
  const ja: Kand[] = [
    { tex: `g(x) = f(x) + ${k1}${pw(n - 1)}`, ok: true, why: `Der Abstand ist ${k1}x${n - 1 === 1 ? "" : sup[n - 1]} und wächst über jede Grenze. Seine Hochzahl ist aber kleiner als die von f.` },
    { tex: `g(x) = f(x) - ${k2}x + ${c2}`, ok: true, why: `Auch ein abgezogener Summand mit kleinerer Hochzahl lässt den Abstand wachsen, aber viel langsamer als f.` },
  ];
  const neinK: Kand[] = [
    { tex: `g(x) = f(x) + ${pick(rng, [500, 1000, 5000])}`, ok: false, why: "Der Abstand ist immer diese eine Zahl. Er wächst nicht." },
    { tex: "g(x) = 2 \\cdot f(x)", ok: false, why: "Das Verhältnis g(x) : f(x) ist immer 2." },
    { tex: "g(x) = 1{,}01 \\cdot f(x)", ok: false, why: "Das Verhältnis g(x) : f(x) ist immer 1,01. Es kommt der 1 nicht beliebig nahe." },
    { tex: `g(x) = f(x) + ${pw(n)}`, ok: false, why: "Der Summand hat dieselbe Hochzahl wie f. Er ändert den Faktor vor der höchsten Hochzahl." },
  ];
  const nJa = pick(rng, [1, 2]);
  const shown = [...shuffle(rng, ja).slice(0, nJa), ...shuffle(rng, neinK).slice(0, 4 - nJa)];
  const by = new Map(shown.map((v) => [`$${v.tex}$`, v]));
  const choice = pickMany(rng, shown.filter((v) => v.ok).map((v) => `$${v.tex}$`), shown.filter((v) => !v.ok).map((v) => `$${v.tex}$`),
    (_, missed) => (missed ? "Eine passende Funktion fehlt. Prüfe den Abstand und das Verhältnis getrennt." : "Prüfe beides einzeln: Wächst der Abstand wirklich? Und geht das Verhältnis wirklich gegen 1?"), 0);
  if (choice.t === "choice") choice.mistakes = choice.mistakes?.map((v) => ({ ...v, row: v.option }));
  const options = choice.t === "choice" ? choice.options : [];
  const s3 = S(
    "Bei welchen g geht g(x) : f(x) gegen 1, obwohl der Abstand zwischen g und f über jede Grenze wächst?",
    [text(`Weiterhin ist $f(x) = ${fTex}$. Gemeint sind immer größere x. Wähle alle passenden.`), choice],
    "Zwei Fragen für jede Funktion: Wie groß ist der Abstand? Wie groß ist er im Vergleich zu f(x)?",
    "Setze eine große Zahl ein und teile den Abstand durch f(x). Was passiert für noch größere Zahlen?",
    options.map((o) => { const v = by.get(o)!; return wl(v.ok ? "Passt" : "Passt nicht", v.why, v.tex); }),
  );
  return { steps: [s1, s2, s3] };
}

// ===========================================================================
// knobel-k11-differenzen: Punkte bestimmen den Grad

const orderName = (m: number) => (m === 0 ? "y-Werte" : `${m}. Differenzen`);

function differenzen(level: Level, rng: Rng): Draft {
  const d = level === 1 ? 2 : level === 2 ? 3 : pick(rng, [3, 4]);
  const L = level === 3 ? 6 : 5;
  const xs = Array.from({ length: L }, (_, i) => i);
  const p = retry(() => {
    const coef = Array.from({ length: d + 1 }, (_, i) => (i === d ? (d === 4 ? 1 : pick(rng, [1, 2, -1])) : randInt(rng, -4, 4)));
    if (coef.filter((c) => c !== 0).length < 3) return null;
    const ys = xs.map((x) => at(coef, x));
    return Math.max(...ys.map(Math.abs)) <= 90 && new Set(ys).size >= 3 ? coef : null;
  });
  const ys = xs.map((x) => at(p, x));
  const next = at(p, L);
  const diffs: number[][] = [ys];
  for (let k = 1; k <= d; k++) { const prev = diffs[k - 1]; diffs.push(prev.slice(1).map((v, i) => v - prev[i])); }
  const fak = Array.from({ length: L }, (_, i) => L - i).reduce((a, b) => a * b, 1);
  const k = pick(rng, level === 1 ? [1, 2] : [1, 2, -1, -2]);
  const wish = next + k * fak;
  const produkt = `x · ${xs.slice(1).map((v) => `(x − ${v})`).join(" · ")}`;
  const reihe = ys.map(fmt).join(",  ");
  const pyramide = Array.from({ length: d }, (_, i) => `${orderName(i + 1)} ${diffs[i + 1].map(fmt).join(", ")}`);
  const weiter = [`${orderName(d)} bleiben ${fmt(diffs[d][0])}`, ...Array.from({ length: d }, (_, i) => {
    const row = d - 1 - i;
    let v = diffs[d][0];
    for (let j = d - 1; j >= row; j--) v = diffs[j][diffs[j].length - 1] + v;
    return `dann geht es in den ${orderName(row)} mit ${fmt(v)} weiter`;
  })];
  const s1 = S(
    "Was kommt bei der Funktion mit möglichst kleinem Grad als Nächstes?",
    [text(`Eine geheime ganzrationale Funktion hat für x = 0, 1, 2 und so weiter diese Werte. Nimm die Funktion mit möglichst kleinem Grad.`), text(reihe + ",  …"),
      text("Als Nächstes kommt ", num(next, { width: 5, decimal: false, mistakes: d >= 2 ? [mr(ys[L - 1] + diffs[1][diffs[1].length - 1], "So rechnest du mit gleichem Unterschied weiter. Die Unterschiede ändern sich aber.", 0)].filter((m) => m.value !== next) : [] }), ".")],
    "Wie groß sind die Unterschiede zwischen Nachbarn?",
    "Bilde auch die Unterschiede der Unterschiede, so lange, bis alle gleich sind.",
    [wl("Unterschiede", "Schreibe unter je zwei Nachbarn ihren Unterschied und wiederhole das, bis alle Zahlen gleich sind.", undefined, pyramide),
      wl("Weiterrechnen", "Die letzte Zeile bleibt gleich. Von dort aus rechnest du Zeile für Zeile nach oben.", undefined, weiter)],
  );
  const s2 = S(
    "Welchen Grad hat die einfachste Funktion, die so weitergeht?",
    [text("Der Grad ist ", num(d, { width: 2, signed: false, decimal: false, mistakes: [mr(d + 1, "In der Zeile davor waren die Werte schon alle gleich.", 0), mr(d - 1, "In dieser Zeile sind noch nicht alle Werte gleich.", 0)] }), ".")],
    "In welcher Zeile der Unterschiede werden alle Zahlen gleich?",
    "Vergleiche mit y = x². Welche Zeile wird dort gleich?",
    [wl("Zeile und Grad", `In den ${d}. Differenzen sind alle Zahlen gleich. Dazu gehört der Grad ${d}.`, undefined, pyramide)],
  );
  const s3 = S(
    "Jetzt die Überraschung: Jede Zahl kann als Nächstes kommen. Welches k passt?",
    [text(`Ein Kind behauptet: Nein, als Nächstes kommt ${fmt(wish)}! Es nimmt g(x) = f(x) + k · ${produkt}. Dabei ist f deine Funktion von oben.`),
      text("k = ", num(k, { width: 4, decimal: false, mistakes: [mr(wish - next, "Das ist der ganze Unterschied. Was liefert das Produkt an dieser Stelle?", 1)].filter((m) => m.value !== k) }))],
    "Was passiert mit dem Produkt bei x = 0, 1, 2 und so weiter?",
    `Setze x = ${L} in das Produkt ein. Wie groß ist es dort, und wie groß ist f(${L})?`,
    [wl("Dieselben Werte", `Für x = 0 bis ${L - 1} ist ein Faktor 0. Dort ist g genau wie f.`),
      wl("Neue Stelle", `Bei x = ${L} ist das Produkt ${fmt(fak)}. Damit g(${L}) = ${fmt(wish)} gilt, muss k die Lücke füllen.`, undefined, [`${fmt(next)} + k · ${fmt(fak)} = ${fmt(wish)}`, `k = ${fmt(k)}`])],
  );
  return { steps: [s1, s2, s3] };
}

export const knobelK11GanzrationalBlocks: BlockDef[] = [
  block("knobel-k11-faktor", faktor),
  block("knobel-k11-kombi", kombi),
  block("knobel-k11-endverhalten", endverhalten),
  block("knobel-k11-differenzen", differenzen),
];
