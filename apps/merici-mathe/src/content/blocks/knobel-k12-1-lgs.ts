// Qualifikationsphase · Kapitel 1 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu linearen Gleichungssystemen.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Muster: erst vermuten (Auswahl ohne Wertung), dann selbst bauen; offene Antworten
// werden mit Bedingung geprüft (Zahlenpaare, Lücken mit accept, Vektorfeld auf einer Geraden).

import type { BlockDef, Content, Level, Rng, Step } from "../types";
import {
  S, blk, fm, line, linEq, mr, mt, num, pick, pickOne, pt, randInt, retry, sample, tab, text, tf, tx,
  polyInput, wl, type Draft,
} from "./util-knobel-k12";

/** Vermutung ohne Wertung: jede Wahl gilt, sie soll nur neugierig machen */
const vermute = (frage: string, options: string[], richtig: number, pic: Content[] = []): Step => ({
  instruction: `Vermute zuerst: ${frage}`,
  content: [...pic, { t: "choice", options, answer: [richtig], free: true }],
  hint: "Hier gibt es noch kein Richtig oder Falsch. Rate ruhig, danach prüfst du selbst.",
  explanation: "Deine Vermutung wird nicht bewertet. In den nächsten Schritten prüfst du sie.",
});

/** Feld für beliebig wählbare Zahlenpaare, geprüft mit einer Bedingung in x (erste Zahl) und y (zweite Zahl) */
const pairs = (lead: string, answer: [number, number][], accept: string): Content => ({
  t: "solset", answer, pairs: true, fields: answer.length, accept, lead, signed: true, decimal: true, noEmpty: true, allLabel: false,
});

// ===========================================================================
// knobel-qlgs-dritte: Die dritte Gleichung entscheidet

function dritte(level: Level, rng: Rng): Draft {
  // In der letzten Gleichung fehlen zwei Zahlen: a (vor einer Variablen) und r (rechts).
  const g = retry(() => {
    if (level === 1) {
      const p = pick(rng, [2, 3, 4]), k = pick(rng, [2, 3]), s = randInt(rng, 2, 7);
      return { V: ["x", "y"], c1: [1, p], c2: null as number[] | null, c3: [k, k * p], s1: s, s2: 0, d: k * s, j: 1, p: k, q: 0 };
    }
    const combos: [number, number][] = level === 2 ? [[1, 1], [1, -1], [2, 1], [1, 2]] : [[2, -1], [-1, 3], [3, -2], [2, 3], [-2, 1]];
    const P = [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)];
    const c1 = [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)];
    const c2 = [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)];
    if (c1.filter((c) => c === 0).length > 1 || c2.filter((c) => c === 0).length > 1) return null;
    const [p, q] = pick(rng, combos);
    const c3 = c1.map((c, i) => p * c + q * c2[i]);
    if (c3.some((c) => Math.abs(c) > 9) || c3.filter((c) => c === 0).length > 1) return null;
    const dot = (c: number[]) => c.reduce((a, b, i) => a + b * P[i], 0);
    const s1 = dot(c1), s2 = dot(c2), d = p * s1 + q * s2;
    if (Math.abs(s1) > 12 || Math.abs(s2) > 12 || Math.abs(d) > 40) return null;
    // Spalte j bekommt das a: die Unterdeterminante der übrigen Spalten ist nicht 0 und die Spalten sind nicht 0
    const cols = [0, 1, 2].filter((j) => { const o = [0, 1, 2].filter((i) => i !== j); return c1[o[0]] * c2[o[1]] - c1[o[1]] * c2[o[0]] !== 0 && c3[j] !== 0; });
    if (!cols.length) return null;
    return { V: ["x", "y", "z"], c1, c2, c3, s1, s2, d, j: pick(rng, cols), p, q };
  });
  const { V, c1, c2, c3, s1, s2, d, j, p, q } = g;
  const a0 = c3[j];
  const nr = level === 1 ? "II" : "III";
  const lastTex = `\\mathrm{${nr}}\\quad ${c3.map((c, i) => {
    if (i !== j && c === 0) return "";
    const first = i === 0 || c3.slice(0, i).every((x, k) => x === 0 && k !== j);
    if (i === j) return `${first ? "" : "+"}a\\cdot ${V[i]}`;
    return `${first ? (c < 0 ? "-" : "") : c < 0 ? "-" : "+"}${Math.abs(c) === 1 ? "" : tx(Math.abs(c))}${V[i]}`;
  }).join("")}=r`;
  const system: Content[] = [linEq(c1, V, s1, "\\mathrm{I}\\quad "), ...(c2 ? [linEq(c2, V, s2, "\\mathrm{II}\\quad ")] : []), { ...mt(lastTex), align: "left" }];
  const lead = "(a | r) =";
  const pic: Content[] = level === 1
    ? [{ t: "coord", xMin: -4, xMax: 10, yMin: -5, yMax: 6, graphs: [{ fn: `(${s1}-x)/${c1[1]}`, label: "I" }] }]
    : [];
  const intro = [text(`In Gleichung ${nr} fehlen zwei Zahlen, a und r. Du darfst sie frei wählen. Je nach Wahl hat das System keine, genau eine oder unendlich viele Lösungen.`), ...pic];

  const combo = level === 1 ? `${p} · I` : `${p === 1 ? "" : p === -1 ? "−" : `${fm(p)} · `}I ${q < 0 ? "−" : "+"} ${Math.abs(q) === 1 ? "" : `${fm(Math.abs(q))} · `}II`;
  const idea = level === 1
    ? "Jede Gleichung beschreibt eine Gerade. Wann liegen zwei Geraden parallel, aufeinander oder gekreuzt?"
    : "Kann man die linke Seite von III aus I und II zusammenbauen? Dann sagt III entweder nichts Neues oder etwas Falsches.";
  const how = level === 1
    ? `Vergleiche II mit I. In II steht vor x die ${fm(c3[0])}. Was müsste dann vor y und rechts stehen, damit II nur ein Vielfaches von I ist?`
    : `Suche Zahlen u und v mit u · I + v · II, die links genau die Zahlen vor ${V.filter((_, i) => i !== j).join(" und ")} aus III liefern.`;
  const why: ReturnType<typeof wl>[] = [
    wl("Bauplan", `${nr} passt zu I${level === 1 ? "" : " und II"}, wenn ${nr} = ${combo} ist. Dann stehen links dieselben Zahlen.`, undefined, [`a = ${fm(a0)}`, `rechts käme heraus: ${level === 1 ? `${p} · ${pt(s1)}` : `${fm(p)} · ${pt(s1)} ${q < 0 ? "−" : "+"} ${fm(Math.abs(q))} · ${pt(s2)}`} = ${fm(d)}`]),
  ];
  const n1 = retry(() => { const r = d + randInt(rng, 2, 9) * (rng() < 0.5 ? 1 : -1); const r2 = d + randInt(rng, 2, 9); return r !== r2 ? [r, r2] : null; });
  const a1 = retry(() => { const x = randInt(rng, -6, 6), y = randInt(rng, -6, 6); return x !== a0 && y !== a0 && x !== y ? [x, y] : null; });

  const s0 = vermute("Du setzt a und r blind ein, mit beliebigen ganzen Zahlen. Was kommt wohl am häufigsten heraus?",
    ["keine Lösung", "genau eine Lösung", "unendlich viele Lösungen"], 1);
  const sNone = S("Gib zwei verschiedene Paare (a | r) an, für die das System keine Lösung hat.",
    [...system, pairs(lead, [[a0, n1[0]], [a0, n1[1]]], `x = ${a0} and y != ${d}`)],
    idea, how,
    [...why, wl("Widerspruch", `Mit a = ${fm(a0)} und r ungleich ${fm(d)} steht links dasselbe wie bei ${combo}, rechts aber etwas anderes. Keine Zahlen erfüllen beides.`, undefined, [`(a | r) = (${fm(a0)} | ${fm(n1[0])})`])]);
  const sOne = S("Gib jetzt zwei verschiedene Paare (a | r) an, für die das System genau eine Lösung hat.",
    [...system, pairs(lead, [[a1[0], d + 1], [a1[1], d]], `x != ${a0}`)],
    "Wann liefert die letzte Gleichung eine wirklich neue Bedingung?",
    `Schau auf deine Paare ohne Lösung: Welche Zahl a hatten sie alle? Was passiert, wenn a anders ist?`,
    [wl("Neue Bedingung", `Ist a ungleich ${fm(a0)}, lässt sich die linke Seite von ${nr} nicht mehr aus den anderen bauen. Dann gibt es genau eine Lösung, egal welches r.`, undefined, [`a = ${fm(a1[0])}, r = ${fm(d + 1)}`])]);
  const sAll = S("Und unendlich viele Lösungen? Wie viele Paare (a | r) schaffen das? Gib eines an.",
    [...system, pairs(lead, [[a0, d]], `x = ${a0} and y = ${d}`)],
    "Vergleiche mit den Paaren ohne Lösung. Was war dort „falsch“?",
    `Nimm das passende a und rechne die rechte Seite mit ${combo} aus.`,
    [...why, wl("Genau ein Paar", `Nur (a | r) = (${fm(a0)} | ${fm(d)}) macht ${nr} überflüssig. Darum trifft man es beim Raten fast nie.`, undefined, [`(a | r) = (${fm(a0)} | ${fm(d)})`])]);
  return { intro, steps: [s0, sNone, sOne, sAll] };
}

// ===========================================================================
// knobel-qlgs-parabel: Spurensuche am Wasserstrahl

/** Werte (s, m, k): f(x) = (m² − (x − d)²) / s; A und B im Abstand k von der Achse, Landung bei d + m; alles ganzzahlig */
const STRAHL: [number, number, number][] = [
  [1, 3, 1], [1, 3, 2], [1, 4, 1], [1, 4, 2], [1, 4, 3], [2, 4, 2], [2, 6, 2], [2, 6, 4], [4, 6, 2], [4, 6, 4], [4, 8, 2], [4, 8, 4], [4, 8, 6],
];

function parabel(level: Level, rng: Rng): Draft {
  const [s, m, k] = pick(rng, STRAHL);
  const d = k + randInt(rng, 1, 3);
  const f = (x: number) => (m * m - (x - d) * (x - d)) / s;
  const e = f(d), h = f(d - k);
  const a = -1 / s;
  const poly = [a * d * d + e, -2 * a * d, a];
  const land = d + m;
  const j = retry(() => { const v = randInt(rng, 1, m - 1); return v !== k && Number.isInteger(f(d + v) * 2) ? v : null; });
  const slope = (2 * k) / s;
  const pic: Content = {
    t: "coord", xMin: -1, xMax: land + 2, yMin: e > 10 ? -2 : -1, yMax: e > 10 ? (Math.floor(e / 2) + 2) * 2 : Math.ceil(e) + 2, xStep: 1, yStep: e > 10 ? 2 : 1,
    xLabel: "x in m", yLabel: "y in m",
    graphs: [{ fn: polyFnOf(poly), domain: [d - k, d + k] }],
    points: [{ at: [d - k, h], label: "A", place: "nw" }, { at: [d + k, h], label: "B" },
      ...(level === 1 ? [{ at: [d, e] as [number, number], label: "S", place: "n" as const }] : []),
      ...(level === 2 ? [{ at: [d + j, f(d + j)] as [number, number], label: "C", place: "n" as const }] : [])],
  };
  const given = `Ein Wasserstrahl ist eine Parabel. Vom Foto ist nur das Stück zwischen A(${fm(d - k)} | ${fm(h)}) und B(${fm(d + k)} | ${fm(h)}) erhalten. ${level === 1
    ? `Der höchste Punkt S des Strahls liegt ${fm(e)} m hoch.`
    : level === 2 ? `Außerdem geht der Strahl durch C(${fm(d + j)} | ${fm(f(d + j))}).` : `Im Punkt A steigt der Strahl mit der Steigung ${fm(slope)}.`}`;
  const tipps = [...new Set([land, land - 1, land + 1, d + k + 1])].sort((x, y) => x - y);
  const s0 = vermute("Bei welchem x trifft das Wasser wieder auf den Boden (y = 0)?", tipps.map((x) => `x = ${fm(x)}`), tipps.indexOf(land));
  const step2 = S("Rekonstruiere den ganzen Strahl: Gib eine Gleichung der Parabel an.",
    [text("f(x) = ", tf(polyInput(poly), { fraction: true, mistakes: [{ term: polyInput(poly.map((c) => -c)), message: "Dein Strahl öffnet sich nach oben. Wasser fällt wieder herunter.", why: "Die Zahl vor x² ist bei einer fallenden Bahn negativ.", next: "Prüfe das Vorzeichen.", row: 1 }] }))],
    "A und B liegen gleich hoch. Was verrät das über den höchsten Punkt?",
    level === 1
      ? "Die Achse liegt genau zwischen A und B. Setze a · (x − d)² + e an und benutze A."
      : level === 2 ? "Die Achse liegt genau zwischen A und B. Setze a · (x − d)² + e an und setze A und C ein." : "Die Achse liegt genau zwischen A und B. Setze a · (x − d)² + e an. Die Steigung in A ist f′(x) an der Stelle von A.",
    [
      wl("Symmetrie", `A und B haben dieselbe Höhe, also liegt die Achse in ihrer Mitte bei x = ${fm(d)}.`, undefined, [`f(x) = a · (x − ${fm(d)})² + e`]),
      wl("Bestimmen", level === 1 ? "Die Höhe e steht schon fest, A liefert a." : level === 2 ? "A und C liefern zwei Gleichungen für a und e." : `Die Ableitung ist f′(x) = 2a · (x − ${fm(d)}). Mit der Steigung in A folgt a, danach e.`, undefined, level === 3 ? [`2a · (${fm(d - k)} − ${fm(d)}) = ${fm(slope)}`, `a = ${fm(a)}`, `e = ${fm(e)}`] : [`a = ${fm(a)}`, `e = ${fm(e)}`]),
      wl("Gleichung", "Fertig ist die Parabel.", undefined, [`f(x) = ${polyInput(poly)}`]),
    ]);
  const step3 = S("Wo landet das Wasser?",
    [line("x = ", num(land, [mr(m, "Das ist der Abstand zur Achse. Gefragt ist die Stelle auf der x-Achse.", 1), mr(d - m, "Das ist die andere Nullstelle, links vom Strahl.", 1), mr(d, "Dort ist der Strahl am höchsten, nicht am Boden.", 1)].filter((x) => x.value !== land)), " m")],
    "Am Boden ist y = 0. Welche der beiden Nullstellen liegt in Flugrichtung?",
    "Setze f(x) = 0. In der Scheitelform kannst du ohne Mitternachtsformel auflösen.",
    [wl("Nullstellen", "Löse f(x) = 0 und nimm die Stelle rechts vom Scheitel.", undefined, [`(x − ${fm(d)})² = ${fm(m * m)}`, `x = ${fm(land)}`])]);
  const s4 = vermute(`Lisa kennt nur A, B und die x-Koordinate ${fm(d)} des Scheitels. Kann sie damit den Strahl eindeutig bestimmen?`,
    ["Ja, es gibt genau einen Strahl.", "Nein, es gibt genau zwei Strahlen.", "Nein, es gibt unendlich viele Strahlen."], 2);
  const step5 = S(`Prüfe deine Vermutung. Lisa setzt f(x) = a · (x − ${fm(d)})² + e an. Gib zwei verschiedene Wasserstrahlen durch A und B an. Das Wasser fällt, also ist a < 0.`,
    [{ t: "solset", answer: [[-1, h + k * k], [-2, h + 2 * k * k]], pairs: true, fields: 2, accept: `x*${k * k} + y = ${h} and x < 0`, lead: "(a | e) =", decimal: true, signed: true, noEmpty: true, allLabel: false }],
    "Setze den Punkt A in den Ansatz ein. Welche Gleichung verbindet a und e?",
    "Wähle eine Zahl a, die kleiner als 0 ist. Rechne dann e aus.",
    [wl("Keine neue Angabe", `Dass die Achse bei x = ${fm(d)} liegt, folgt schon aus A und B. Darum bleibt eine Zahl frei wählbar.`, undefined, [`a · ${fm(k * k)} + e = ${fm(h)}`, `z. B. (−1 | ${fm(h + k * k)}), (−2 | ${fm(h + 2 * k * k)})`])]);
  // Eine dritte Angabe, die wirklich etwas Neues sagt: die Landestelle d + n
  const weiten = [m - 1, m + 1, m + 2].filter((n) => n > k && n !== m);
  const glatt = weiten.filter((n) => Number.isInteger((4 * h * n * n) / (n * n - k * k)));
  const n = pick(rng, glatt.length ? glatt : weiten);
  const e2 = (h * n * n) / (n * n - k * k);
  const step6 = S(`Jetzt kennt Lisa etwas Neues: Ihr Strahl durch A und B trifft bei x = ${fm(d + n)} auf den Boden. Wie hoch ist sein Scheitel? Runde, falls nötig, auf zwei Stellen.`,
    [line("e ≈ ", num(e2, [mr(h, "Das ist die Höhe von A und B. Der Scheitel liegt darüber.", 0), mr(e, "Das ist der Scheitel vom ersten Strahl. Dieser hier landet an einer anderen Stelle.", 0)].filter((x) => Math.abs(x.value - e2) > 0.05), { round: 2, width: 5 }), " m")],
    "Am Boden ist y = 0. Welche zweite Gleichung mit a und e liefert das?",
    "Du hast nun eine Gleichung aus A und eine aus der Landestelle. Ziehe sie voneinander ab.",
    [
      wl("Zwei Gleichungen", "A liefert die erste, die Landestelle die zweite.", undefined, [`a · ${fm(k * k)} + e = ${fm(h)}`, `a · ${fm(n * n)} + e = 0`]),
      wl("Auflösen", "Beim Abziehen fällt e weg. Jetzt ist der Strahl eindeutig.", undefined, [`a · ${fm(n * n - k * k)} = −${fm(h)}`, `e = −a · ${fm(n * n)} ≈ ${fm(Math.round(e2 * 100) / 100)}`]),
    ]);
  return { intro: [text(given), pic], steps: [s0, step2, step3, s4, step5, step6] };
}

/** Polynom (Koeffizienten aufsteigend) als Graphvorschrift */
const polyFnOf = (p: number[]): string => `(${p[2]})*x^2+(${p[1]})*x+(${p[0]})`;

// ===========================================================================
// knobel-qlgs-legierung: Wie viel von der billigen Sorte passt hinein?

function mischung(level: Level, rng: Rng): Draft {
  const m = retry(() => {
    const T = pick(rng, [60, 80, 100, 120]);
    const p1 = pick(rng, [20, 25, 30, 35]), p2 = p1 + pick(rng, [20, 25, 30]);
    const p = p1 + pick(rng, [5, 10, 15]);
    const p3 = pick(rng, [p - 5, p + 5, p + 10]);
    if (p >= p2 || p3 <= p1 || p3 >= p2) return null;
    const hiB = (T * (p - p1)) / (p3 - p1), hiA = (T * (p2 - p)) / (p2 - p3);
    const hi = Math.min(hiA, hiB);
    if (!Number.isInteger(hi) || hi < 20 || hi > T - 10 || Math.abs(hiA - hiB) < 1) return null;
    const ok: [number, number][] = [];
    for (let c = 1; c < hi; c++) {
      const b = (T * (p - p1) - c * (p3 - p1)) / (p2 - p1);
      const a = T - c - b;
      if (Number.isInteger(b) && a > 0 && b > 0) ok.push([a, c]);
    }
    if (ok.length < 4) return null;
    return { T, p1, p2, p, p3, hi, hiA, hiB, ok };
  });
  const { T, p1, p2, p, p3, hi, hiA, hiB } = m;
  const gone = hiB < hiA ? "B" : "A";
  const sorten: Content = tab(["Sorte", "Kupfer"], [["A", `${fm(p1)} %`], ["B", `${fm(p2)} %`], ["C", `${fm(p3)} %`]]);
  const intro = [text(`Eine Gießerei mischt ${fm(T)} kg Legierung mit genau ${fm(p)} % Kupfer. Im Lager liegen drei Sorten. Sorte C ist Schrott, davon soll möglichst viel weg.`), sorten];
  const bet = [...new Set([hi, Math.round(T / 2), Math.round(T / 4), T])].sort((x, y) => x - y);
  const s0 = vermute("Wie viel kg von Sorte C passen höchstens in die Mischung?", bet.map((x) => `${fm(x)} kg`), bet.indexOf(hi));
  const ex = sample(rng, m.ok, 2) as [number, number][];
  const cond = `${p1}*x + ${p2}*(${T} - x - y) + ${p3}*y = ${p * T} and x > 0 and y > 0 and x + y < ${T}`;
  const s1 = S("Finde zwei verschiedene Mischungen mit allen drei Sorten. Gib jeweils die kg von A und von C an, den Rest liefert B.",
    [pairs("(A | C) =", ex, cond)],
    "Du hast drei Mengen, aber nur zwei Bedingungen (Gesamtmenge und Kupfer). Eine Menge darfst du also selbst wählen.",
    "Wähle eine Menge für C so, dass es aufgeht. Dann bleiben zwei Gleichungen für A und B.",
    [
      wl("Zwei Gleichungen", "Gesamtmenge und Kupfermenge müssen stimmen.", undefined, [`a + b + c = ${fm(T)}`, `${fm(p1)}a + ${fm(p2)}b + ${fm(p3)}c = ${fm(p * T)}`]),
      wl("Beispiele", "Wähle c, rechne a und b aus.", undefined, ex.map(([a, c]) => `c = ${fm(c)}: a = ${fm(a)}, b = ${fm(T - a - c)}`)),
    ]);
  const s2 = S("Jetzt das Maximum: Wie viel kg von Sorte C gehen höchstens? Eine der anderen Sorten darf dabei auch ganz wegfallen.",
    [line("C höchstens: ", num(hi, [mr(Math.max(hiA, hiB), "Bei dieser Menge wäre eine der anderen Sorten schon negativ. Welche Sorte geht zuerst aus?", 1), mr(T, "Dann wäre es reiner Schrott. Stimmt der Kupferanteil dann?", 1)].filter((x) => Number.isInteger(x.value) && x.value !== hi), { decimal: true }), " kg")],
    "Erhöhe in Gedanken C immer weiter. Was passiert mit A und mit B?",
    "Löse die beiden Gleichungen nach a und b auf, mit c als Parameter. Welche Menge wird zuerst 0?",
    [
      wl("Nach a und b auflösen", "a und b hängen linear von c ab.", undefined, [`b = (${fm(T * (p - p1))} − ${fm(p3 - p1)}c) : ${fm(p2 - p1)}`, `a = ${fm(T)} − b − c`]),
      wl("Grenze", `Zuerst wird Sorte ${gone} leer, bei c = ${fm(hi)}. Mehr C geht nicht.`, undefined, [`c = ${fm(hi)}`]),
    ]);
  const steps: Step[] = [s0, s1, s2];
  if (level >= 2) {
    // Der Kupferanteil der Grenzmischung: die andere Sorte hat die Menge T − hi
    steps.push(S(`Bei ${fm(hi)} kg von C ist Sorte ${gone} leer. Wie viel kg nimmt die Gießerei dann von der übrigen Sorte ${gone === "A" ? "B" : "A"}?`,
      [line(`${gone === "A" ? "B" : "A"}: `, num(T - hi, [mr(T, "C liegt auch noch im Topf.", 0)], { decimal: true }), " kg")],
      "Alle Mengen zusammen ergeben die Gesamtmenge.",
      "Prüfe zur Kontrolle auch den Kupferanteil dieser Zweiermischung.",
      [wl("Probe", "Die Zweiermischung hat den verlangten Kupferanteil.", undefined, [`${fm(T)} − ${fm(hi)} = ${fm(T - hi)}`])]));
  }
  if (level === 3) {
    const b0 = (T * (p - p1)) / (p2 - p1);
    const prices = retry(() => {
      const A = randInt(rng, 6, 12), B = randInt(rng, A + 2, 18), C = randInt(rng, 3, 17);
      const cost = (c: number) => { const b = (T * (p - p1) - c * (p3 - p1)) / (p2 - p1); return A * (T - c - b) + B * b + C * c; };
      return Number.isInteger(b0) && Math.abs(cost(hi) - cost(0)) >= 20 ? { A, B, C, c0: cost(0), c1: cost(hi) } : null;
    });
    const best = prices.c1 < prices.c0 ? hi : 0;
    steps.push(S(`Die Preise je kg: A ${fm(prices.A)} €, B ${fm(prices.B)} €, C ${fm(prices.C)} €. Mit wie viel kg C wird die Mischung am billigsten (0 kg ist erlaubt)?`,
      [line("C: ", num(best, [mr(best === 0 ? hi : 0, "Rechne die Kosten an beiden Enden aus und vergleiche.", 1)], { decimal: true }), " kg"),
        line("Kosten dann: ", num(Math.min(prices.c0, prices.c1), [mr(Math.max(prices.c0, prices.c1), "Das ist die teurere der beiden Randmischungen.", 1)], { decimal: true, width: 5 }), " €")],
      "Wie ändern sich die Kosten, wenn C um 1 kg wächst? Ist diese Änderung immer gleich?",
      "Die Kosten hängen linear von c ab. Wo kann eine lineare Funktion auf einem Intervall am kleinsten sein?",
      [
        wl("Linear", "A und B hängen linear von c ab, also auch die Kosten. Das Kleinste liegt deshalb an einem Ende.", undefined, [`Kosten(0) = ${fm(prices.c0)} €`, `Kosten(${fm(hi)}) = ${fm(prices.c1)} €`]),
        wl("Entscheidung", best === 0 ? "Obwohl C Schrott ist, lohnt er sich hier nicht." : "Hier lohnt es sich, so viel Schrott wie möglich zu nehmen.", undefined, [`c = ${fm(best)}`]),
      ]));
  }
  return { intro, steps };
}

// ===========================================================================
// knobel-qlgs-raetsel: Summen im Kreis

const WER = ["A", "B", "C", "D", "E", "F"];

function raetsel(level: Level, rng: Rng): Draft {
  const distinct = (n: number, lo: number, hi: number) => sample(rng, Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), n) as number[];
  const sums = (v: number[]) => v.map((x, i) => x + v[(i + 1) % v.length]);
  const namen = (n: number) => WER.slice(0, n);
  const sumTab = (s: (number | string)[]): Content => {
    const n = s.length;
    return tab(["Paar", "Summe"], s.map((x, i) => [`${WER[i]} und ${WER[(i + 1) % n]}`, typeof x === "number" ? fm(x) : x]));
  };
  const intro = [text("Einige Personen sitzen im Kreis. Jede hat sich eine ganze Zahl gemerkt. Jedes Nachbarpaar verrät nur die Summe seiner beiden Zahlen. Kann man daraus die einzelnen Zahlen zurückholen?")];

  /** Alle Zahlen aus den Summen (ungerade Personenzahl) */
  const solveStep = (n: number): Step => {
    const v = distinct(n, 2, 19);
    const s = sums(v);
    const total = v.reduce((x, y) => x + y, 0);
    return S(`${n} Personen sitzen im Kreis (${namen(n).join(", ")}). Bestimme alle Zahlen.`,
      [sumTab(s), ...v.map((x, i) => line(`${WER[i]} = `, num(x, [mr(s[i], "Das ist die Summe eines Paares, nicht die Zahl einer Person.", 0)].filter((m) => m.value !== x), { signed: true })))],
      "Addiere einmal alle Summen. Wie oft kommt dabei jede Zahl vor?",
      "Die Hälfte davon ist die Summe aller Zahlen. Ziehe dann passende Paarsummen ab.",
      [
        wl("Alle addieren", "Jede Zahl steckt in genau zwei Summen.", undefined, [`${s.map(fm).join(" + ")} = ${fm(2 * total)}`, `Summe aller Zahlen: ${fm(total)}`]),
        wl("Abziehen", n === 3 ? "Ziehe die Summe der beiden anderen ab, dann bleibt eine Zahl." : "Ziehe zwei Paarsummen ab, die die vier anderen Personen abdecken. Dann bleibt eine Zahl.", undefined, v.map((x, i) => `${WER[i]} = ${fm(x)}`)),
      ]);
  };

  /** Gerade Personenzahl: zwei verschiedene Belegungen über zwei Personen */
  const manyStep = (n: 4 | 6): Step => {
    const { v, v2 } = retry(() => {
      const v = distinct(n, 2, 15);
      const t = pick(rng, [1, 2, 3, -1]);
      const v2 = v.map((x, i) => x + (i % 2 ? -t : t));
      return v[0] !== v[n - 2] ? { v, v2 } : null;
    });
    const s = sums(v);
    const other = n === 4 ? 2 : 4;
    const diff = v[0] - v[other];
    return S(`Jetzt sitzen ${n} im Kreis. Gib zwei verschiedene Belegungen an, jeweils nur die Zahlen von A und ${WER[other]}. Die anderen folgen daraus.`,
      [sumTab(s), pairs(`(A | ${WER[other]}) =`, [[v[0], v[other]], [v2[0], v2[other]]], `x - y = ${diff}`)],
      `Wähle eine Zahl für A. Rechne dann reihum die Nachbarn aus. Passt am Ende die letzte Summe?`,
      `Von A aus folgt B, dann C und so weiter. Was fällt an A − ${WER[other]} auf, wenn du A änderst?`,
      [
        wl("Reihum rechnen", "Mit A folgt B = Summe AB minus A, dann C und so weiter.", undefined, [`B = ${fm(s[0])} − A`, `C = ${fm(s[1])} − B = A − ${pt(s[0] - s[1])}`]),
        wl("Frei wählbar", `A darf alles sein. Die letzte Summe passt von selbst, weil die abwechselnden Summen gleich groß sind. Fest ist nur A − ${WER[other]} = ${fm(diff)}.`, undefined, [`(${fm(v[0])} | ${fm(v[other])}), (${fm(v2[0])} | ${fm(v2[other])})`]),
      ]);
  };

  if (level === 1) {
    const s0 = vermute("Bei 3 Personen kann man alle Zahlen zurückholen. Gilt das auch für 4?", ["Ja, genauso eindeutig", "Nein, es gibt mehrere Möglichkeiten", "Nein, es gibt nie eine Lösung"], 1);
    const s3 = (() => {
      const lists = retry(() => {
        const mk = () => sums(distinct(4, 2, 12));
        const good = [mk(), mk(), mk()];
        const bad = mk();
        bad[pick(rng, [0, 1, 2, 3])] += pick(rng, [1, 2, 3]);
        const all = [...good, bad].map((l) => l.map(fm).join(", "));
        return new Set(all).size === 4 ? { all, bad: all[3] } : null;
      });
      return S("Nicht jede Liste von 4 Summen ist möglich. Welche Liste (Reihenfolge AB, BC, CD, DA) kann nicht stimmen?",
        [pickOne(rng, lists.bad, lists.all.slice(0, 3).map((l) => [l, "Für diese Liste findest du eine Belegung: Wähle A und rechne reihum."] as [string, string]))],
        "Zähle AB + CD zusammen und auch BC + DA. Welche Personen kommen jeweils vor?",
        "Beide Rechnungen zählen jede der vier Zahlen genau einmal.",
        [wl("Probe mit der Summe", "AB + CD und BC + DA sind beide die Summe aller vier Zahlen. Stimmt das nicht, gibt es keine Lösung.", undefined, [lists.bad])]);
    })();
    return { intro, steps: [solveStep(3), s0, manyStep(4), s3] };
  }
  if (level === 2) {
    const s0 = vermute("Für welche Personenzahl kann man die Zahlen wohl eindeutig zurückholen?", ["nur für 3", "für 5, aber nicht für 4", "für 4, aber nicht für 5", "für jede Zahl"], 1);
    const v = distinct(4, 2, 15);
    const s = sums(v);
    const s2 = S("4 Personen: Drei Summen sind bekannt. Welche vierte Summe macht die Liste möglich?",
      [sumTab([s[0], s[1], s[2], "?"]), line("D und A: ", num(s[3], [mr(s[0] + s[1] - s[2], "Prüfe, welche Paare zusammen alle vier Personen abdecken.", 0)].filter((m) => m.value !== s[3]), { signed: true }))],
      "Welche zwei Paare decken zusammen alle vier Personen genau einmal ab?",
      "Es gibt zwei solche Aufteilungen. Beide ergeben die Summe aller Zahlen.",
      [wl("Zwei Aufteilungen", "AB + CD = BC + DA, denn beide sind die Summe aller Zahlen.", undefined, [`${fm(s[0])} + ${fm(s[2])} − ${fm(s[1])} = ${fm(s[3])}`])]);
    return { intro, steps: [s0, solveStep(5), s2, manyStep(4)] };
  }
  const s0 = vermute("6 Personen: Sind die Zahlen durch die 6 Summen eindeutig festgelegt?", ["Ja, mehr Summen helfen", "Nein, es gibt mehrere Möglichkeiten"], 1);
  const v = distinct(6, 2, 15);
  const s = sums(v);
  const s2 = S("5 der 6 Summen sind bekannt. Welche sechste Summe macht die Liste möglich?",
    [sumTab([s[0], s[1], s[2], s[3], s[4], "?"]), line("F und A: ", num(s[5], [mr(s[0] + s[1] + s[2] - s[3] - s[4], "Prüfe, welche Summen zusammen jede Person genau einmal enthalten.", 0)].filter((m) => m.value !== s[5]), { signed: true }))],
    "Welche Paare decken zusammen alle sechs Personen genau einmal ab?",
    "Nimm jedes zweite Paar. Das geht auf zwei Arten.",
    [wl("Abwechselnd addieren", "AB + CD + EF = BC + DE + FA.", undefined, [`${fm(s[0])} + ${fm(s[2])} + ${fm(s[4])} − ${fm(s[1])} − ${fm(s[3])} = ${fm(s[5])}`])]);
  const s4 = S("Für welche Personenzahlen legen die Summen die Zahlen immer eindeutig fest?",
    [pickOne(rng, "für jede ungerade Anzahl ab 3", [["für jede gerade Anzahl ab 4", "Bei 4 und 6 hast du mehrere Belegungen gefunden."], ["nur für 3 und 5 Personen", "Probiere gedanklich 7: Die abwechselnden Summen gehen wieder auf."], ["für jede Primzahl ab 2", "Überlege, was beim Reihumrechnen nach einer vollen Runde passiert. Es zählt nur gerade oder ungerade."]])],
    "Rechne reihum und vergleiche nach einer vollen Runde: Kommt A mit Plus oder mit Minus zurück?",
    "Die Zahl der Schritte bestimmt das Vorzeichen: B = s − A, C = … + A, und so weiter.",
    [wl("Vorzeichen", "Nach einer ungeraden Anzahl Schritte erhält man eine Gleichung 2A = …, also genau ein A. Bei gerader Anzahl fällt A heraus: keine oder unendlich viele Lösungen.")]);
  return { intro, steps: [s0, s2, manyStep(6), s4] };
}

export const knobelK12LgsBlocks: BlockDef[] = [
  blk("knobel-qlgs-dritte", dritte),
  blk("knobel-qlgs-parabel", parabel),
  blk("knobel-qlgs-legierung", mischung),
  blk("knobel-qlgs-raetsel", raetsel),
];
