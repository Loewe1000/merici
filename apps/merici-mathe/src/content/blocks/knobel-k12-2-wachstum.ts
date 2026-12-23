// Qualifikationsphase · Kapitel 2 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu e-Funktion und Wachstum.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Muster: erst vermuten (Auswahl ohne Wertung), dann selbst forschen; offene Antworten
// werden mit Bedingung geprüft (Zahlen mit accept, Zahlenpaare).

import type { BlockDef, Content, Level, Rng, Step } from "../types";
import { S, blk, cl, fm, line, mr, num, pick, pickOne, shuffle, tab, text, wl, N, T, type Draft } from "./util-knobel-k12";
import { expInput } from "./util-k12-k2c";

const ln = Math.log;
const r1 = (v: number) => Math.round(v * 10) / 10;

/** Vermutung ohne Wertung: jede Wahl gilt */
const vermute = (frage: string, options: string[], richtig: number, pic: Content[] = []): Step => ({
  instruction: `Vermute zuerst: ${frage}`,
  content: [...pic, { t: "choice", options, answer: [richtig], free: true }],
  hint: "Hier gibt es noch kein Richtig oder Falsch. Rate ruhig, danach prüfst du selbst.",
  explanation: "Deine Vermutung wird nicht bewertet. In den nächsten Schritten prüfst du sie.",
});

/** Zahl, für die nur eine Bedingung gilt */
const frei = (beispiel: number, accept: string, msg: string, distinct?: string) =>
  num(beispiel, [], { accept, acceptMessage: msg, signed: true, decimal: true, width: 5, ...(distinct ? { distinct } : {}) });

// ===========================================================================
// knobel-qwachs-verdopplung: Wie lange, bis es sich verdoppelt?

function verdopplung(level: Level, rng: Rng): Draft {
  const story = pick(rng, [
    { who: "Eine Bankberaterin", was: "Ein Guthaben", dat: "Jahren", pro: "Jahr" },
    { who: "Ein Biologe", was: "Eine Algenfläche", dat: "Wochen", pro: "Woche" },
    { who: "Eine Stadtplanerin", was: "Die Einwohnerzahl einer Stadt", dat: "Jahren", pro: "Jahr" },
  ]);
  const factor = level === 2 ? 3 : 2;
  const verb = factor === 2 ? "verdoppelt" : "verdreifacht";
  const Tz = (p: number) => ln(factor) / ln(1 + p / 100);
  const p0 = level === 3 ? pick(rng, [4, 5, 6, 8, 10, 12, 15, 20]) : 0;
  const ps = level === 3 ? [p0, cl(p0 / 10), cl(p0 / 100)] : pick(rng, [[2, 5, 10], [3, 6, 8], [2, 4, 8], [1, 5, 9]]);
  const prod = ps.map((p) => p * r1(Tz(p)));
  const intro = [text(`${story.was} wächst jede${story.pro === "Woche" ? " Woche" : "s Jahr"} um p %. ${story.who} behauptet: „Wie lange es dauert, bis sich der Bestand ${verb} hat, rechne ich im Kopf.“ Ob da ein Trick dahintersteckt?`)];

  const ex = pick(rng, [2, 4]);
  const bet = [r1(Tz(ex)), r1(100 / ex), r1(200 / ex)].map((x) => Math.round(x));
  const s0 = level === 3
    ? vermute("Du rechnest p · T für immer kleinere p aus. Was passiert mit dem Produkt?", ["Es wird immer kleiner und geht gegen 0.", "Es nähert sich einer festen Zahl.", "Es wird immer größer."], 1)
    : vermute(`Bei ${ex} % pro ${story.pro}: Nach wie vielen ${story.dat} hat sich der Bestand etwa ${verb}?`,
      [...new Set(bet)].sort((a, b) => a - b).map((x) => `etwa ${fm(x)}`), [...new Set(bet)].sort((a, b) => a - b).indexOf(bet[0]));

  const gaps = ps.map((p, i) => [
    [fm(p) + " %"],
    [N(Tz(p), [mr(r1((factor - 1) * 100 / p), "So wäre es, wenn jedes Mal gleich viel dazukäme. Der Bestand wird aber jedes Mal mit demselben Faktor multipliziert.", 0)], { round: 1, width: 5 })],
    [N(prod[i], [], { decimal: true, tolerance: Math.max(0.6, p * 0.06), width: 5 })],
  ]);
  const s1 = S(`Forsche: Berechne für jedes p die Zeit T, bis sich der Bestand ${verb} hat (auf eine Dezimalstelle), und dann das Produkt p · T.`,
    [tab(["p", `T in ${story.dat}`, "p · T"], gaps)],
    "Pro Schritt wird mit 1 + p/100 multipliziert. Welche Gleichung mit dem Exponenten T gilt am Ziel?",
    `Aus (1 + p/100)^T = ${factor} folgt T = ln(${factor}) : ln(1 + p/100).`,
    [
      wl("Gleichung", "Die Unbekannte steht im Exponenten, der ln holt sie herunter.", undefined, [`T = ln(${factor}) : ln(1 + p/100)`]),
      ...ps.map((p, i) => wl(`p = ${fm(p)}`, "Einsetzen und mit p multiplizieren.", undefined, [`T ≈ ${fm(r1(Tz(p)))}`, `p · T ≈ ${fm(cl(prod[i], 1))}`])),
    ]);

  const rule = factor === 2 ? 70 : 115;
  let s2: Step, s3: Step;
  if (level === 3) {
    const lim = 100 * ln(2);
    s2 = S("Welcher Zahl nähert sich p · T, wenn p immer kleiner wird? Gib sie auf eine Dezimalstelle an.",
      [line("p · T → ", N(lim, [mr(70, "Das ist die gerundete Faustregel. Die Grenze liegt etwas darunter, rechne mit p = 0,001.", 0)], { round: 1, width: 5 }))],
      "Setze ein noch kleineres p ein, zum Beispiel 0,001.",
      "Für kleine p ist ln(1 + p/100) fast p/100. Was bleibt dann von ln(2) : ln(1 + p/100)?",
      [wl("Näherung", "Für kleine x ist ln(1 + x) ≈ x. Dann ist T ≈ ln(2) · 100 : p.", undefined, ["p · T → 100 · ln(2)", `≈ ${fm(r1(lim))}`])]);
    s3 = S("Ein Freund fragt, woher die Faustregel „70 geteilt durch p“ kommt. Welche Erklärung stimmt?",
      [pickOne(rng, "70 ist 100 · ln(2), gerundet. Die Regel passt für kleine p.", [
        ["70 ist 100 · log(2), gerundet. Die Regel passt für alle p.", "Der Zehnerlogarithmus von 2 ist nur etwa 0,3. Schau auf deine Grenze."],
        ["70 kommt von 10 % mal 7 Jahren. Die Regel passt nur für p = 10.", "Deine Tabelle zeigt: p · T ist auch bei kleinen p fast gleich groß."],
        ["70 ist der halbe Weg zu 140. Die Regel passt für jedes p exakt.", "Deine Produkte waren nicht alle gleich. Die Regel ist eine Näherung."],
      ], 0)],
      "Vergleiche deine Grenze mit 70.", "Welche Zahl steht nach der Näherung im Zähler?",
      [wl("Herkunft", "Der Zähler ist 100 · ln(2), also etwa 69,3, bequem gerundet auf 70.")]);
  } else {
    s2 = S(`Deine Produkte sehen fast gleich aus. Stelle deine eigene Regel auf: „Die Zeit ist eine Zahl geteilt durch p.“ Welche Zahl nimmst du?`,
      [line("T ≈ ", frei(rule, factor === 2 ? "x >= 69 and x <= 73" : "x >= 110 and x <= 117", "Diese Zahl liegt zu weit von deinen Produkten weg.", undefined), " : p")],
      "Welche gerundete Zahl liegt mitten zwischen deinen Produkten?",
      "Nimm den Mittelwert der Spalte p · T und runde auf eine bequeme Zahl.",
      [wl("Regel", "Die Produkte liegen dicht beieinander. Eine gerundete Zahl davon ergibt eine Kopfrechenregel.", undefined, [`T ≈ ${rule} : p`])]);
    const Ziel = pick(rng, factor === 2 ? [7, 10, 14] : [10, 15, 23]);
    const pz = 100 * (Math.pow(factor, 1 / Ziel) - 1);
    s3 = S(`Jetzt andersherum: Der Bestand soll sich in ${Ziel} ${story.dat} ${verb} haben. Welcher Prozentsatz ist nötig? Schätze mit deiner Regel (etwas mehr als 1 Prozentpunkt Spielraum).`,
      [line("p ≈ ", N(pz, [mr(100 * (factor - 1) / Ziel, "So würde jedes Mal gleich viel dazukommen. Nutze deine Regel.", 0)].filter((m) => Math.abs(m.value - pz) > 1.3), { decimal: true, tolerance: 1.2, width: 4 }), " %")],
      "Stelle deine Regel nach p um.",
      "p ≈ Regelzahl : T.",
      [wl("Umstellen", "Aus T ≈ Zahl : p folgt p ≈ Zahl : T.", undefined, [`p ≈ ${rule} : ${Ziel} ≈ ${fm(r1(rule / Ziel))}`, `genau: ${fm(r1(pz))}`])]);
  }
  return { intro, steps: [s0, s1, s2, s3] };
}

// ===========================================================================
// knobel-qwachs-glocke: Der Gipfel ohne Rechnen

function glocke(level: Level, rng: Rng): Draft {
  const k = level === 1 ? 0.5 : level === 2 ? 2 : pick(rng, [0.25, 0.4]);
  const big = level === 1 ? pick(rng, [10, 20, 50]) : level === 2 ? pick(rng, [30, 50, 80]) : pick(rng, [40, 100, 200]);
  const heights = shuffle(rng, [1, 1.5, 2]);
  const names = ["f₁", "f₂", "f₃"];
  const e = `e^(−${fm(k)}x)`;
  const xStep = k === 2 ? 0.5 : k === 0.5 ? 1 : k === 0.4 ? 2.5 : 2;
  const tol = k === 2 ? 0.15 : k === 0.5 ? 0.5 : k === 0.4 ? 0.6 : 0.9;
  const xe = (n: number) => n / k;
  // Achsenbereich muss ein Vielfaches des Schritts sein
  const xEnd = cl(Math.ceil((xe(3) * 2 + 3) / xStep) * xStep);
  const pic: Content = {
    t: "coord", xMin: -xStep, xMax: xEnd, yMin: -0.5, yMax: 2.5, xStep, yStep: 0.5,
    graphs: [1, 2, 3].map((n, i) => ({ fn: `${heights[i]}*(x/${xe(n)})^${n}*exp(-${k}*(x-${xe(n)}))`, label: names[i], domain: [0, xEnd] as [number, number], color: (["accent", "coral", "muted"] as const)[i] })),
  };
  const intro = [text(level === 3
    ? `Die Graphen gehören zu fₙ(x) = c · xⁿ · e^(−kx) für n = 1, 2, 3. Die Zahl k ist für alle gleich, aber unbekannt. Die Zahl c streckt nur, damit alle ins Bild passen.`
    : `Die Graphen gehören zu fₙ(x) = c · xⁿ · ${e} für n = 1, 2, 3. Die Zahl c streckt nur, damit alle ins Bild passen. Sie verschiebt den Gipfel nicht.`)];
  const s0 = vermute("n wird immer größer: 1, 2, 3 und so weiter. Was macht der Gipfel von fₙ?", ["Er bleibt fast an derselben Stelle.", "Er wandert bei jedem Schritt gleich weit nach rechts.", "Er wandert immer langsamer nach rechts."], 1);
  const s1 = S("Lies ab: Bei welchem x liegt der Gipfel von f₁, f₂ und f₃?",
    [pic, ...[1, 2, 3].map((n) => line(`f${"₁₂₃"[n - 1]}: x = `, N(xe(n), [], { decimal: true, tolerance: tol, width: 4 })))],
    "Suche bei jeder Kurve den höchsten Punkt und gehe senkrecht zur x-Achse.",
    "Die drei Stellen haben gleiche Abstände.",
    [wl("Ablesen", "Die Gipfel wandern gleichmäßig nach rechts.", undefined, [1, 2, 3].map((n) => `n = ${n}: x = ${fm(xe(n))}`))]);
  const steps: Step[] = [s0, s1];
  if (level === 3) {
    steps.push(S("Aus den Gipfeln kannst du k bestimmen.",
      [line("k = ", N(k, [mr(1 / k, "Du hast Gipfel durch n geteilt. Überlege, was k in der Ableitung bewirkt.", 0)], { decimal: true, width: 4 }))],
      "Die Gipfelstelle ist n geteilt durch eine Zahl. Welche Zahl passt zu deinen Ablesungen?",
      "Rechne n durch die abgelesene Gipfelstelle.",
      [wl("Muster", "Gipfelstelle = n : k.", undefined, [`k = 1 : ${fm(xe(1))} = ${fm(k)}`])]));
  }
  steps.push(S(`Ohne Graph: Wo liegt der Gipfel von f mit n = ${big}?`,
    [line("x = ", N(xe(big), [mr(big, "Der Faktor in der Hochzahl verändert die Stelle. Vergleiche mit deinen Ablesungen.", 0), mr(big * k, "Hier wurde mit k multipliziert statt geteilt.", 0)].filter((m) => m.value !== xe(big)), { decimal: true, width: 5 }))],
    "Setze dein Muster aus den drei abgelesenen Werten fort.",
    "Wie entsteht die Gipfelstelle aus n?",
    [wl("Muster", "Die Gipfelstelle wächst mit n gleichmäßig.", undefined, [`x = ${fm(big)} : ${fm(k)} = ${fm(xe(big))}`])]));
  steps.push(S(`Beweise dein Muster für n = ${big}: Ergänze die Ableitung (ohne den Streckfaktor c).`,
    [text(`f′(x) = x^${big - 1} · ${e} · (`, N(big, [], { width: 4 }), " − ", N(k, [mr(1, "Die innere Funktion der e-Funktion liefert beim Ableiten ihren eigenen Faktor.", 0)].filter((m) => m.value !== k), { decimal: true, width: 4 }), " · x)"),
      line("Für x > 0 ist f′(x) = 0 bei x = ", N(xe(big), [mr(k / big, "Löse die Klammer nach x auf: Erst den Teil mit x auf die andere Seite bringen.", 1)], { decimal: true, width: 5 }))],
    "Nimm die Produktregel und klammere die niedrigste Potenz von x und die e-Funktion aus. Ein Produkt ist 0, wenn ein Faktor 0 ist.",
    `(xⁿ)′ = n · xⁿ⁻¹ und (${e})′ bringt den Faktor −${fm(k)}.`,
    [
      wl("Produktregel", "Beide Summanden haben xⁿ⁻¹ und die e-Funktion.", undefined, [`f′(x) = ${big}x^${big - 1} · ${e} − ${fm(k)}x^${big} · ${e}`]),
      wl("Ausklammern", "Die Klammer ist 0 genau beim Gipfel.", undefined, [`x = ${big} : ${fm(k)} = ${fm(xe(big))}`]),
    ]));
  const X = pick(rng, [4, 6, 8, 12]);
  const ex: [number, number][] = [[cl(X * k), k], [cl(2 * X * k), cl(2 * k)]];
  steps.push(S(`Baue selbst: Finde zwei verschiedene Paare (n | k) mit n > 0 und k > 0, sodass c · xⁿ · e^(−kx) seinen Gipfel bei x = ${X} hat.`,
    [{ t: "solset", answer: ex, pairs: true, fields: 2, accept: `x = ${X}*y and x > 0 and y > 0`, lead: "(n | k) =", decimal: true, signed: true, noEmpty: true, allLabel: false }],
    "Welche Gleichung verbindet n, k und die Gipfelstelle?",
    "Wähle zuerst k beliebig und rechne dann n aus.",
    [wl("Bedingung", `Die Gipfelstelle n : k soll ${X} sein. k darf beliebig sein.`, undefined, [`n = ${X} · k`, `(${fm(ex[0][0])} | ${fm(ex[0][1])}), (${fm(ex[1][0])} | ${fm(ex[1][1])})`])]));
  return { intro, steps };
}

// ===========================================================================
// knobel-qwachs-modell: Zwei Forschende, drei Werte

/** Punktdiagramm der Messwerte */
const plot = (v: number[]): Content => {
  const max = Math.max(...v);
  const ys = [1, 2, 5, 10, 20, 50, 100].find((s) => max / s <= 10) ?? 200;
  return { t: "coord", xMin: -1, xMax: v.length, yMin: 0, yMax: (Math.floor(max / ys) + 1) * ys, xStep: 1, yStep: ys, xLabel: "t", yLabel: "B", dots: v.map((y, t) => [t, y] as [number, number]) };
};
const messTab = (v: number[]): Content => tab(["t", ...v.map((_, i) => String(i))], [["B", ...v.map((x) => fm(x))]]);

/** Zwei eigene Paare (a | B(3)) für eine weitere Regel: B(3) = basis + 6a, a ≠ 0 */
const eigeneRegel = (einleitung: string, wessen: string, regel: string, basis: number, vorher: string): Step => {
  const ex: [number, number][] = [[1, basis + 6], [2, basis + 12]];
  return S(`${einleitung} ${wessen} Regel: ${regel} + a · t · (t − 1) · (t − 2). Finde zwei verschiedene Paare (a | B(3)) mit a ≠ 0.`,
    [{ t: "solset", answer: ex, pairs: true, fields: 2, accept: `y = ${basis} + 6*x and x != 0`, lead: "(a | B(3)) =", decimal: true, signed: true, noEmpty: true, allLabel: false }],
    "Wähle zuerst a. Setze dann t = 3 in die ganze Regel ein.",
    "Was ergibt der Zusatz bei t = 0, 1 und 2? Und was bei t = 3?",
    [wl("Zusatz", `Bei t = 0, 1, 2 ist der Zusatz 0, ${vorher}. Bei t = 3 ist er 6a.`, undefined, [`B(3) = ${fm(basis)} + 6a`, `(1 | ${fm(basis + 6)}), (2 | ${fm(basis + 12)})`])]);
};

/** Erster Zeitpunkt, an dem sich zwei Modelle um mehr als G unterscheiden */
const trennZeit = (A: (t: number) => number, B: (t: number) => number, G: number, tStern: number): Step =>
  S(`Man kann nur auf etwa ${fm(G)} genau messen. Ab welchem t unterscheiden sich die beiden Voraussagen zum ersten Mal um mehr als ${fm(G)}?`,
    [line("t = ", N(tStern, [mr(tStern - 1, "Rechne den Unterschied bei diesem t noch einmal nach. Ist er wirklich schon groß genug?", 0), mr(3, "Bei t = 3 unterscheiden sie sich zwar, aber noch nicht deutlich genug.", 0)].filter((m, i) => m.value !== tStern && (i === 0 || tStern > 4)), { width: 3 }))],
    "Setze beide Regeln fort, Schritt für Schritt: t = 3, 4, 5, …",
    "Schreibe unter jedes t beide Werte und ihren Unterschied.",
    [wl("Vergleichen", "Unterschied der beiden Voraussagen für jedes t.", undefined, Array.from({ length: tStern - 2 }, (_, i) => i + 3).map((t) => `t = ${t}: ${fm(A(t))} − ${fm(B(t))} = ${fm(A(t) - B(t))}`))]);

function modell(level: Level, rng: Rng): Draft {
  if (level === 2) {
    const c = 16 * pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const given = [c, 2 * c];
    const S0 = 5 * c;
    const lin = 3 * c, exp = 4 * c, beg = 2.75 * c;
    const truth = pick(rng, ["lin", "exp", "beg"] as const);
    const B2 = truth === "lin" ? lin : truth === "exp" ? exp : beg;
    const B3 = truth === "lin" ? 4 * c : truth === "exp" ? 8 * c : S0 - (S0 - beg) * 0.75;
    const all = [c, 2 * c, B2];
    const NAMES = { lin: "Ada", exp: "Ben", beg: "Cem" };
    const s0 = vermute("Wem glaubst du nach nur zwei Messwerten?", ["Ada (gleichmäßig)", "Ben (exponentiell)", "Cem (begrenzt)"], ["lin", "exp", "beg"].indexOf(truth), [messTab(given), plot(given)]);
    const s1 = S(`Jedes Modell sagt B(2) anders voraus. Ada: gleichmäßig. Ben: exponentiell. Cem: begrenzt mit der Grenze ${fm(S0)}, der Abstand zur Grenze schrumpft jedes Mal mit demselben Faktor.`,
      [line("Ada: B(2) = ", N(lin, [mr(exp, "Das wäre ein fester Faktor. Ada addiert immer dasselbe.", 0)], { decimal: true, width: 5 })),
        line("Ben: B(2) = ", N(exp, [mr(lin, "Ben multipliziert jedes Mal mit demselben Faktor.", 0)], { decimal: true, width: 5 })),
        line("Cem: B(2) = ", N(beg, [mr(exp, "Bei Cem schrumpft der Abstand zur Grenze, nicht der Wert selbst.", 0)], { decimal: true, width: 5 }))],
      `Schau auf den Schritt von ${fm(c)} zu ${fm(2 * c)}: als Summe, als Faktor, und als Abstand zur Grenze.`,
      `Cem: Der Abstand zur Grenze war erst ${fm(S0 - c)}, dann ${fm(S0 - 2 * c)}. Welcher Faktor ist das?`,
      [wl("Drei Voraussagen", "Jedes Modell führt den ersten Schritt anders fort.", undefined, [`Ada: ${fm(2 * c)} + ${fm(c)} = ${fm(lin)}`, `Ben: ${fm(2 * c)} · 2 = ${fm(exp)}`, `Cem: ${fm(S0)} − 0,75 · ${fm(S0 - 2 * c)} = ${fm(beg)}`])]);
    const names = [NAMES.lin, NAMES.exp, NAMES.beg];
    const s2 = S("Jetzt wurde ein dritter Wert gemessen. Wessen Voraussage passt?",
      [messTab(all), plot(all), pickOne(rng, NAMES[truth], names.filter((n) => n !== NAMES[truth]).map((n) => [n, "Vergleiche seine Voraussage für B(2) mit dem Messwert."] as [string, string]), 0)],
      "Vergleiche den Messwert bei t = 2 mit den drei Voraussagen.", "Schau auf deine drei Zahlen aus dem Schritt davor.",
      [wl("Vergleich", `Der Messwert B(2) = ${fm(B2)} passt nur zu ${NAMES[truth]}.`)]);
    const s3 = eigeneRegel(`Ist ${NAMES[truth]} damit bewiesen? Dora widerspricht: Sie trifft alle drei Messwerte und sagt trotzdem etwas anderes voraus.`,
      "Ihre", `B(t) = ${NAMES[truth]}s Regel`, B3, `die drei Werte bleiben. ${NAMES[truth]} sagt B(3) = ${fm(B3)} voraus`);
    return { intro: [text("Von einem Vorgang gibt es bisher nur zwei Messwerte. Drei Forschende streiten, wie es weitergeht.")], steps: [s0, s1, s2, s3] };
  }

  const b = pick(rng, level === 1 ? [5, 10, 15, 20, 25, 30, 40, 50] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 20, 25, 30, 40, 50, 60, 100]);
  if (level === 1) {
    const q = pick(rng, [2, 3]);
    const given = [b, b * q, b * q * q];
    const A = (t: number) => b * q ** t;
    const step = b * q * q - b * q;
    const B = (t: number) => b * q * q + (t - 2) * step;
    const [tStern, faktor] = pick(rng, q === 2 ? [[4, 5], [5, 15], [6, 35]] : [[4, 30], [5, 100]]);
    const G = faktor * b;
    const truthExp = rng() < 0.5;
    const mess = (truthExp ? A(tStern) : B(tStern)) + pick(rng, [-1, 1]) * Math.max(1, Math.round(G / 5));
    const s0 = vermute("Wer behält recht?", ["Ada: Es geht exponentiell weiter.", "Ben: Ab jetzt wächst es gleichmäßig."], truthExp ? 0 : 1);
    const s1 = S("Ada: Jedes Mal derselbe Faktor. Ben: Von jetzt an kommt jedes Mal so viel dazu wie zuletzt. Was sagen beide für B(3) voraus?",
      [line("Ada: B(3) = ", N(A(3), [mr(B(3), "Das addiert die letzte Zunahme. Ada multipliziert mit einem festen Faktor.", 0)], { width: 5 })),
        line("Ben: B(3) = ", N(B(3), [mr(A(3), "Das ist der feste Faktor. Ben addiert die letzte Zunahme.", 0)], { width: 5 }))],
      "Vergleiche die letzten beiden Werte: einmal als Faktor, einmal als Differenz.",
      `Der Faktor war ${q}, die letzte Zunahme ${fm(step)}.`,
      [wl("Voraussagen", "Ada führt den Faktor fort, Ben die letzte Zunahme.", undefined, [`Ada: ${fm(A(2))} · ${q} = ${fm(A(3))}`, `Ben: ${fm(B(2))} + ${fm(step)} = ${fm(B(3))}`])]);
    const s2 = trennZeit(A, B, G, tStern);
    const s3 = S(`Zum Zeitpunkt t = ${tStern} misst man B(${tStern}) = ${fm(mess)}. Wer passt zu diesem Messwert?`,
      [pickOne(rng, truthExp ? "Ada" : "Ben", [
        [truthExp ? "Ben" : "Ada", "Vergleiche den Messwert mit beiden Voraussagen. Von welcher ist er weiter entfernt als die Messgenauigkeit?"],
        ["beide gleich gut", `Die Voraussagen liegen hier weiter auseinander als ${fm(G)}.`],
      ], 0)],
      "Welche Voraussage liegt nahe genug am Messwert?", "Deine Rechnung aus dem Schritt davor enthält beide Voraussagen.",
      [wl("Entscheidung", "Erst spätere Werte trennen die Modelle deutlich.", undefined, [`Ada: ${fm(A(tStern))}`, `Ben: ${fm(B(tStern))}`, `gemessen: ${fm(mess)}`])]);
    return { intro: [text("Von einem Vorgang gibt es drei Messwerte. Ada und Ben streiten, wie es weitergeht."), messTab(given), plot(given)], steps: [s0, s1, s2, s3] };
  }

  // Stufe 3: 1, 2, 4 muss nicht 8 ergeben
  const given = [b, 2 * b, 4 * b];
  const A = (t: number) => b * 2 ** t;
  const D = (t: number) => b * (1 + (t * (t + 1)) / 2);
  const [tStern, faktor] = pick(rng, [[4, 3], [5, 10], [6, 30]]);
  const s0 = vermute(`Wie heißt wohl der nächste Wert nach ${given.map(fm).join(", ")}?`, [`${fm(8 * b)}`, `${fm(7 * b)}`, `${fm(6 * b)}`], 1);
  const s1 = S("Ada: Jedes Mal derselbe Faktor. Dora: Die Zunahmen wachsen jedes Mal um gleich viel. Was sagen beide für B(3) voraus?",
    [line("Ada: B(3) = ", N(8 * b, [mr(6 * b, "Das addiert nur die letzte Zunahme. Ada multipliziert.", 0)], { width: 5 })),
      line("Dora: B(3) = ", N(7 * b, [mr(8 * b, "Das wäre Adas Faktor. Dora schaut auf die Zunahmen.", 0), mr(6 * b, "Die Zunahme bleibt nicht gleich, sie wächst.", 0)], { width: 5 }))],
    "Schreibe die Zunahmen zwischen den Werten auf.",
    `Die Zunahmen sind ${fm(b)} und ${fm(2 * b)}. Wie groß wäre die nächste bei Dora?`,
    [wl("Zwei Regeln", "Beide Regeln treffen die ersten drei Werte.", undefined, [`Ada: ${fm(4 * b)} · 2 = ${fm(8 * b)}`, `Dora: ${fm(4 * b)} + ${fm(3 * b)} = ${fm(7 * b)}`])]);
  const s2 = eigeneRegel("Ein dritter Forscher ändert Doras Regel D(t).", "Seine", "B(t) = D(t)", 7 * b, "die drei Messwerte bleiben");
  const s3 = trennZeit(A, D, faktor * b, tStern);
  return { intro: [text("Von einem Vorgang gibt es drei Messwerte. Wie geht es weiter?"), messTab(given), plot(given)], steps: [s0, s1, s2, s3] };
}

// ===========================================================================
// knobel-qwachs-dgl: Wie die Funktion, so die Ableitung

/** e^(mx) als Text, ohne die Ziffer 1 */
const eHoch = (m: number) => (m === 1 ? "e^x" : m === -1 ? "e^(−x)" : `e^(${fm(m)}x)`);

function dgl(level: Level, rng: Rng): Draft {
  const P = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, -2, -3, -4, -5, -6, -7, -8, -9, -10, -11, -12]);
  const k = level === 1 ? 1 : pick(rng, [2, 3, -1, -2]);
  const w = level === 3 ? pick(rng, [2, 3, 4].filter((x) => x !== P)) : 0; // Ruhelage
  const b = -k * w; // f′ = k·f + b
  const rhs = `${k === 1 ? "" : k === -1 ? "−" : `${fm(k)} · `}f(x)${b === 0 ? "" : ` ${b < 0 ? "−" : "+"} ${fm(Math.abs(b))}`}`;
  const c = P - w;
  const sol = `${w === 0 ? "" : w}${w !== 0 && c > 0 ? "+" : ""}${c === 1 ? "" : c === -1 ? "-" : c}${expInput(k)}`;
  const intro = [text(`Gesucht sind Funktionen mit f′(x) = ${rhs}. Die Ableitung wird also allein aus dem Funktionswert gebildet.`)];
  const s0 = vermute(`Wie viele Funktionen erfüllen das und gehen durch den Punkt (0 | ${fm(P)})?`, ["keine", "genau eine", "genau zwei", "unendlich viele"], 1);
  const s1 = S(level === 3 ? `Jetzt eine Funktion durch den Punkt (0 | ${fm(P)}): Finde f mit f′(x) = ${rhs} und f(0) = ${fm(P)}.` : `Finde eine Funktion mit f′(x) = ${rhs} und f(0) = ${fm(P)}.`,
    [text("f(x) = ", T(sol, [{ term: expInput(k), message: "Prüfe f(0). Hier kommt nicht die verlangte Zahl heraus.", why: "Die Bedingung f(0) legt den Vorfaktor fest.", next: "Setze x = 0 ein.", row: 1 }]))],
    level === 3 ? "Du kennst schon eine Lösung. Was fehlt noch, damit f(0) stimmt? Denke an die e-Funktion." : "Welche Funktion bringt beim Ableiten sich selbst (mal eine Zahl) hervor?",
    level === 3 ? "Addiere zu deiner Lösung aus dem Schritt davor einen Term c · e^(kx). Welches k und welches c passen?" : "Setze c · e^(kx) an. Welches k und welches c passen?",
    [
      wl("Ansatz", level === 3 ? "Zur unveränderlichen Lösung kommt ein Teil, der sich beim Ableiten selbst hervorbringt." : "Die e-Funktion reproduziert sich beim Ableiten.", undefined, [level === 3 ? `f(x) = ${fm(w)} + c · ${eHoch(k)}` : `f(x) = c · ${eHoch(k)}`]),
      wl("Anfangswert", "Mit x = 0 ist der e-Faktor gleich 1.", undefined, [`c = ${fm(c)}`]),
    ]);
  const konstant = level === 3
    ? S(`Gibt es eine Lösung von f′(x) = ${rhs}, bei der sich der Funktionswert nie ändert? Gib sie an.`,
      [text("f(x) = ", T(String(w), [{ term: expInput(k), message: "Diese Funktion ändert sich. Gesucht ist eine, die immer gleich bleibt.", why: "Eine e-Funktion wächst oder fällt.", next: "Welche Ableitung hat eine Funktion, die sich nie ändert?", row: 0 }]))],
      "Welche Ableitung hat eine Funktion, die sich nie ändert?",
      "Setze f′(x) = 0 in die Gleichung ein und löse nach f(x) auf.",
      [wl("Unveränderlich", "Die Ableitung ist 0, also muss auch die rechte Seite 0 sein.", undefined, [`f(x) = ${fm(w)}`])])
    : S(`Jetzt die Überraschung: Finde eine Funktion, die f′(x) = ${rhs} erfüllt und f(0) = 0 hat.`,
      [text("f(x) = ", T("0", [{ term: expInput(k), message: "Prüfe f(0). Eine e-Funktion ist bei x = 0 nicht 0.", why: "e^0 = 1.", next: "Welchen Vorfaktor brauchst du?", row: 0 }]))],
      "Setze f(x) = c · e^(kx) an. Welches c passt?",
      "Ein Vorfaktor 0 ist auch erlaubt.",
      [wl("Die unscheinbare Lösung", "Die Nullfunktion erfüllt die Gleichung: Ableitung 0 und rechte Seite 0.", undefined, ["f(x) = 0"])]);
  const x0 = pick(rng, [3, 5, 7, 10]);
  const diff = w === 0 ? "f(x)" : `(f(x) − ${fm(w)})`;
  const kf = `${Math.abs(k) === 1 ? "" : `${fm(Math.abs(k))} · `}${w === 0 ? "f" : `(f − ${fm(w)})`}`;
  const s3 = S(`Sei f irgendeine Lösung mit f(0) = ${fm(P)} und h(x) = ${diff} · ${eHoch(-k)}. Wie groß ist h(${x0})?`,
    [line(`h(${x0}) = `, num(c, [
      mr(0, "Das passt zur Ableitung von h. Gefragt ist aber der Wert von h selbst.", 1),
      ...(w !== 0 ? [mr(P, "Schau dir h genau an. Vor dem e-Faktor wird noch etwas abgezogen.", 1)] : []),
    ].filter((m) => m.value !== c), { signed: true }))],
    "Du kennst f nicht. Leite h ab und ersetze f′ durch die rechte Seite der Gleichung.",
    "Was bedeutet dein Ergebnis für den Verlauf von h? Welchen Wert kennst du an der Stelle 0?",
    [
      wl("Ableiten", "Beide Summanden heben sich auf.", undefined, [`h′ = (f′ ${k > 0 ? "−" : "+"} ${kf}) · ${eHoch(-k)}`, "h′ = 0"]),
      wl("Konstant", "h ändert sich nie, also reicht der Wert bei 0.", undefined, [`h(${x0}) = h(0) = ${fm(c)}`]),
    ]);
  const form = `f(x) = ${w === 0 ? "" : `${fm(w)} + `}c · ${eHoch(k)}`;
  const s4 = S("Was folgt daraus für die Frage vom Anfang?",
    [pickOne(rng, `Jede Lösung hat die Form ${form}. Durch (0 | ${fm(P)}) geht genau eine.`, [
      [`Jede Lösung hat die Form ${form}. Durch (0 | ${fm(P)}) gehen unendlich viele.`, "Setze x = 0 ein. Wie viele Werte von c passen dann?"],
      [`Jede Lösung ist eine konstante Funktion, denn h ist konstant.`, "Konstant ist h, nicht f. Löse h(x) = c nach f(x) auf."],
    ], 0)],
    "h(x) ist für jedes f eine feste Zahl c. Löse diese Gleichung nach f(x) auf.", "Wie viele Werte von c passen zum Punkt?",
    [wl("Eindeutig", "h ist konstant, gleich c. Auflösen nach f zeigt: Es gibt keine anderen Lösungen, und der Punkt legt c fest.", undefined, [form])]);
  return { intro, steps: level === 3 ? [s0, konstant, s1, s3, s4] : [s0, s1, konstant, s3, s4] };
}

export const knobelK12WachstumBlocks: BlockDef[] = [
  blk("knobel-qwachs-verdopplung", verdopplung),
  blk("knobel-qwachs-glocke", glocke),
  blk("knobel-qwachs-modell", modell),
  blk("knobel-qwachs-dgl", dgl),
];
