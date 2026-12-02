// Klasse 11 · Kapitel 5.1 Monotonie (Blöcke monotonie-*). Siehe docs/AUFGABEN-LEITFADEN.md, KATALOG-KLASSE-11.md, scratchpad k11/DESIGN-KAP5.md.
// Mehrschrittig: je Schritt eigene Prüfung, eigener Tipp, eigene typische Fehler; Folgeschritte zeigen das richtige Vorergebnis als Anzeige.

import type { BlockDef, Content, Inline, Mistake, Rng } from "../types";
import {
  STRENG, M, add, at, bereichRows, blk, card, coin, derive, disp, emptyVz, famB, famK, famQ, famS4, famX3, fmt, fromRoots, winFor, graphCoord, lm, mis,
  multiChoice, nn, pickGap, pin, plainTable, polyTex, polyText, pick, randInt, retry, scale, shuffle, signGap, step, sup, text, tf, vzTable, wl, derivMistakes,
  type Draft, type Poly,
} from "./util-k11-k5";
import { integerRoots, polyFn } from "./util-k11-poly";

export const monoBlocks: BlockDef[] = [];
const xr = (xs: number[], pad = 2, lo = -3, hi = 3): [number, number] => [Math.min(lo, ...xs.map((x) => x - pad)), Math.max(hi, ...xs.map((x) => x + pad))];
const derivHint = (p: Poly, second = false) =>
  `Vor der höchsten Potenz von ${second ? "f′" : "f"} steht ${fmt(p[p.length - 1])}; ihr Exponent ist ${p.length - 1}. Was wird beim ${second ? "zweiten " : ""}Ableiten daraus?`;
/** erster Summand mit Koeffizient und Exponent (höchste Potenz zuerst) */
const leadTerm = (p: Poly): { c: number; e: number } => {
  for (let e = p.length - 1; e >= 0; e--) if (Math.abs(p[e]) > 1e-9) return { c: p[e], e };
  return { c: 0, e: 0 };
};
const monoTerm = (c: number, e: number): string =>
  e === 0 ? fmt(c) : `${c === 1 ? "" : c === -1 ? "−" : fmt(c)}x${e === 1 ? "" : sup(e)}`;
/** erster Ableitungsschritt mit Ergebnis */
const deriveRetry = (p: Poly): string => {
  const t = leadTerm(p);
  return `Der Summand ${monoTerm(t.c, t.e)} hat den Exponenten ${t.e}. Beim Ableiten wird daraus ${fmt(t.c)} · ${t.e} = ${fmt(t.c * t.e)}, die Potenz wird um 1 kleiner.`;
};
/** erster Lösungsschritt mit Ergebnis */
const solveRetry = (p: Poly): string => {
  const e = p.length - 1;
  if (e <= 1) return `Bringe die Zahl ohne x auf die andere Seite: ${monoTerm(p[1], 1)} = ${fmt(-p[0])}.`;
  if (e === 2) {
    if (Math.abs(p[0]) < 1e-9) return `Klammere x aus: x · (${polyText([p[1], 1])}) = 0.`;
    if (p[2] === 1) return `Bringe die Zahl ohne x auf die andere Seite: ${polyText([0, p[1], 1])} = ${fmt(-p[0])}.`;
    if (p[2] === -1) return `Multipliziere ${polyText(p)} = 0 mit −1: ${polyText([-p[0], -p[1], 1])} = 0.`;
    return `Teile ${polyText(p)} = 0 durch ${fmt(p[2])}: ${polyText([p[0] / p[2], p[1] / p[2], 1])} = 0.`;
  }
  return `Klammere x aus: x · (${polyText(p.slice(1))}) = 0.`;
};
/** erster Einsetzschritt mit Ergebnis */
const insertRetry = (p: Poly, x: number, name: string, others: number[] = []): string => {
  const t = leadTerm(p);
  const terms = p.filter((c) => Math.abs(c) > 1e-9).length;
  if (terms === 1) return "";
  const base = x < 0 ? `(${fmt(x)})` : fmt(x);
  const pow = `${base}${sup(t.e)}`;
  const pv = Math.pow(x, t.e);
  const tv = t.c * pv;
  const avoid = [at(p, x), ...others];
  const clash = (v: number) => avoid.some((a) => new RegExp(`(^|[^\\d,])${fmt(a).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\d,]|,\\d)`).test(fmt(v)));
  if (!clash(pv)) {
    const rest = t.c === 1 ? " Addiere die übrigen Summanden." : " Multipliziere mit dem Faktor davor und addiere die übrigen Summanden.";
    return `Setze x = ${fmt(x)} in die höchste Potenz von ${name} ein: ${pow} = ${fmt(pv)}.${rest}`;
  }
  if (t.c !== 1 && !clash(tv)) return `Setze x = ${fmt(x)} in die höchste Potenz von ${name} ein: ${fmt(t.c)} · ${pow} = ${fmt(tv)}. Addiere die übrigen Summanden.`;
  return "";
};
const MONO_T = ["steigend", "fallend"];
const words = (v: number) => (v > 0 ? "steigend" : "fallend");
const STRENG_MSG = "Schau von links nach rechts: Geht der Graph bergauf oder bergab?";

// ===========================================================================
// 1. monotonie-graph-ablesen

function graphStellen(f: Poly, xs: number[], rng: Rng, extra?: number): ReturnType<typeof graphCoord> {
  const [xLo, xHi] = xr(xs);
  void rng; void extra;
  return graphCoord([{ p: f, label: "f" }], winFor([f], xLo, xHi, xs, { cap: 10 }));
}

function bereichStep(stellen: number[], signsAt: number[], g: Content, intro: string): ReturnType<typeof step> {
  const rows = bereichRows(stellen);
  const gx = g as Extract<Content, { t: "coord" }>;
  const table = plainTable(["Bereich", "f ist …"], rows.map((r, i): (string | ReturnType<typeof pickGap>)[][] => [[r.text], [pickGap(MONO_T, signsAt[i] > 0 ? 0 : 1, STRENG_MSG, { tag: "vertauscht", code: "k11.bereich-vertauscht" })]]));
  return step("Ordne jedem Bereich zu, ob der Graph steigt oder fällt.", [g, text(intro), table],
    `Beginne am linken Rand x = ${fmt(gx.xMin!)} und geh bis zum rechten Rand x = ${fmt(gx.xMax)}: Geht der Graph in den Bereichen bergauf oder bergab?`,
    rows.map((r, i) => `${r.text}: ${words(signsAt[i])}`).join("; ") + ".",
    rows.map((r, i) => wl(r.text, `Hier ${signsAt[i] > 0 ? "geht der Graph bergauf" : "geht der Graph bergab"}: ${words(signsAt[i])}.`)),
    [{ ...(g as Extract<Content, { t: "coord" }>), vlines: stellen.map((x) => ({ x })) }]);
}

monoBlocks.push(blk("monotonie-graph-ablesen", (level, rng) => {
  if (level === 1) {
    const q = famQ(rng, { x0Lo: -3, x0Hi: 3, as: [1, -1, 2, -2, 0.5, -0.5], eLo: -5, eHi: 5, intCoef: false });
    const g = graphStellen(q.f, [q.x0], rng);
    const first = q.a > 0 ? 1 : 0, second = q.a > 0 ? 0 : 1;
    const [qLo, qHi] = xr([q.x0]);
    const m1: Mistake[] = q.e !== q.x0 ? [mis(q.e, "Gesucht ist die x-Koordinate, nicht der y-Wert.", "Du hast die Höhe des Punktes abgelesen statt seine Lage auf der x-Achse.", "Geh vom Punkt senkrecht nach unten zur x-Achse.", 0, undefined, "k11.xy-vertauscht")] : [];
    const s1 = step("Lies die Stelle ab, an der der Graph seine Richtung ändert.", [g, text("x = ", nn(q.x0, m1))],
      `Die x-Achse reicht von ${fmt(qLo)} bis ${fmt(qHi)}: An welcher Stelle hat die Kurve ihren höchsten oder tiefsten Punkt?`,
      `Der ${q.a > 0 ? "tiefste" : "höchste"} Punkt liegt bei x = ${fmt(q.x0)}.`,
      [wl("Richtungswechsel finden", `Der Graph ändert seine Richtung im ${q.a > 0 ? "tiefsten" : "höchsten"} Punkt.`), wl("Ablesen", `Senkrecht darunter auf der x-Achse: x = ${fmt(q.x0)}.`)]);
    const s2 = step("Wo steigt der Graph, wo fällt er?", [g, text(`Der Graph ändert seine Richtung bei x = ${fmt(q.x0)}.`),
      text(`Bis x = ${fmt(q.x0)} ist f `, pickGap(STRENG, first, STRENG_MSG, { tag: "vertauscht", code: "k11.bereich-vertauscht" }), ", danach ", pickGap(STRENG, second, STRENG_MSG, { tag: "vertauscht", code: "k11.bereich-vertauscht" }), ".")],
      `Geh links von x = ${fmt(q.x0)} ein Stück: Läuft der Graph dort nach oben oder nach unten?`,
      `Bis x = ${fmt(q.x0)} ist f ${STRENG[first]}, danach ${STRENG[second]}.`,
      [wl("Links der Stelle", `Der Graph ${first === 1 ? "fällt" : "steigt"}: ${STRENG[first]}.`), wl("Rechts der Stelle", `Der Graph ${second === 1 ? "fällt" : "steigt"}: ${STRENG[second]}.`)],
      [{ ...(g as Extract<Content, { t: "coord" }>), vlines: [{ x: q.x0 }] }]);
    return { context: "graph-q", steps: [s1, s2] };
  }
  if (level === 2) {
    const k = famK(rng, { ks: [3, -3, 1.5, -1.5, 0.75, -0.75], maxDen: 4, gapMin: 2, gapMax: 4, maxExt: 14, dLo: -4, dHi: 4 });
    const g = graphStellen(k.f, [k.p, k.q], rng);
    const ans = [k.p, k.q];
    const fvals = [at(k.f, k.p), at(k.f, k.q)];
    const [kLo, kHi] = xr([k.p, k.q]);
    const s1 = step("Lies die Stellen ab, an denen der Graph sein Steigen oder Fallen wechselt.", [g, { ...lm(ans, { fields: 3, lead: "x =", mistakes: fvals.map((v) => ({ value: v, message: "Gesucht sind x-Koordinaten, keine Höhen.", why: "Du hast y-Werte abgelesen.", next: "Geh von den Punkten, an denen die Richtung wechselt, senkrecht zur x-Achse.", code: "k11.xy-vertauscht" })) })}],
      `Die x-Achse reicht von ${fmt(kLo)} bis ${fmt(kHi)}: An welchen Stellen wechselt die Kurve ihre Richtung?`,
      `x = ${fmt(k.p)} und x = ${fmt(k.q)}.`,
      [wl("Punkte, an denen die Richtung wechselt", "Der Graph hat einen Hoch- und einen Tiefpunkt."), wl("Ablesen", `Senkrecht darunter: x = ${fmt(k.p)} und x = ${fmt(k.q)}.`)]);
    const signs = [at(derive(k.f), k.p - 1), at(derive(k.f), (k.p + k.q) / 2), at(derive(k.f), k.q + 1)];
    const s2 = bereichStep(ans, signs, g, `Stellen: x₁ = ${fmt(k.p)}, x₂ = ${fmt(k.q)}.`);
    return { context: "graph-k", steps: [s1, s2] };
  }
  // Stufe 3: Grad 4, vier Bereiche
  const useB = coin(rng);
  let f: Poly, roots: number[];
  if (useB) { const b = famB(rng, { maxDepth: 10 }); f = b.f; roots = [-b.m, 0, b.m]; } else { const x = famX3(rng, { ks: [0.25, 0.5, 0.75, -0.25, -0.5, -0.75], cLo: -4, cHi: 4 }); f = x.f; roots = [x.p, 0, x.q]; }
  const [xLo, xHi] = xr(roots, 1, -4, 4);
  const win = winFor([f], xLo, xHi, roots, { cap: 14 });
  const g = graphCoord([{ p: f, label: "f" }], win);
  const s1 = step("Lies die Stellen ab, an denen der Graph sein Steigen oder Fallen wechselt.", [g, lm(roots, { fields: 3, lead: "x =" })],
    `Im Bild von x = ${fmt(win.xMin)} bis x = ${fmt(win.xMax)}: Wo hat die Kurve ihre Hügel und Täler? Lies die x-Koordinaten ab.`,
    `x = ${roots.map(fmt).join(", ")}.`,
    [wl("Richtungswechsel", "Der Graph hat drei Punkte, an denen er von Steigen zu Fallen oder umgekehrt wechselt."), wl("Ablesen", `x = ${roots.map(fmt).join(", ")}.`)]);
  const d1 = derive(f);
  const signs = [at(d1, roots[0] - 1), at(d1, (roots[0] + roots[1]) / 2), at(d1, (roots[1] + roots[2]) / 2), at(d1, roots[2] + 1)];
  const s2 = bereichStep(roots, signs, g, `Stellen: x₁ = ${fmt(roots[0])}, x₂ = ${fmt(roots[1])}, x₃ = ${fmt(roots[2])}.`);
  return { context: useB ? "graph-b" : "graph-x3", steps: [s1, s2] };
}));

// ===========================================================================
// 2. monotonie-begriffe

const OPT5 = ["streng monoton steigend", "monoton steigend, aber nicht streng", "streng monoton fallend", "monoton fallend, aber nicht streng", "nicht monoton"];
const FIVE = { x: 0, y: 0 };
void FIVE;

function begriffeL1(rng: Rng): Draft {
  const mUp = pick(rng, [0.5, 1, 2]), bUp = randInt(rng, -2, 2);
  const mDown = -pick(rng, [0.5, 1, 2]), bDown = randInt(rng, -2, 2);
  const a = pick(rng, [1, -1, 0.5, -0.5]), x0 = randInt(rng, -1, 1), e = randInt(rng, -2, 2);
  const par = add(scale(fromRoots([x0, x0]), a), [e]);
  const cards = [{ p: [bUp, mUp] as Poly, ans: 0 }, { p: [bDown, mDown] as Poly, ans: 1 }, { p: par, ans: 2 }];
  const order = shuffle(rng, [0, 1, 2]);
  const right = order.map((_, i) => "ABC"[i]);
  const rightCards = order.map((i) => card([{ fn: polyFn(cards[i].p) }]));
  const answer = [0, 1, 2].map((left) => order.indexOf(left));
  const mistakes = [
    { left: 0, right: answer[2], message: "Die Parabel steigt nur auf einer Seite des Scheitels." },
    { left: 1, right: answer[2], message: "Die Parabel fällt nur auf einer Seite des Scheitels." },
    { left: 2, right: answer[0], message: "Eine Gerade mit Steigung ungleich 0 steigt überall." },
    { left: 2, right: answer[1], message: "Eine fallende Gerade fällt überall." },
    { left: 0, right: answer[1], message: STRENG_MSG },
    { left: 1, right: answer[0], message: STRENG_MSG },
  ];
  const left = [...STRENG, "nicht monoton"];
  const s = step("Ordne jedem Begriff den passenden Graphen zu.", [{ t: "match", left, right, answer, rightCards, mistakes }],
    "Vom linken Rand x = −4 bis zum rechten Rand x = 4: Wo geht der Graph bergauf, wo bergab?",
    `steigend: ${right[answer[0]]}, fallend: ${right[answer[1]]}, nicht monoton: ${right[answer[2]]}.`,
    [wl("Nur bergauf", `Graph ${right[answer[0]]} steigt überall: streng monoton steigend.`), wl("Nur bergab", `Graph ${right[answer[1]]} fällt überall: streng monoton fallend.`), wl("Beides", `Graph ${right[answer[2]]} fällt und steigt: nicht monoton.`)]);
  return { context: "zuordnen", steps: [s] };
}

function begriffeL2(rng: Rng): Draft {
  const cls = pick(rng, ["pu", "pd", "su", "sd", "n"]);
  let graphs: { fn: string; domain?: [number, number] }[];
  let ans: number;
  if (cls === "pu" || cls === "pd") {
    const s = pick(rng, [1, 0.5, 2]) * (cls === "pu" ? 1 : -1);
    const u = randInt(rng, -2, 1), L = randInt(rng, 1, 3), h = randInt(rng, -1, 2);
    const line = (x0: number) => polyFn(add(scale([-x0, 1], s), [h]));
    graphs = [{ fn: line(u), domain: [-5, u] }, { fn: String(h), domain: [u, u + L] }, { fn: line(u + L), domain: [u + L, 5] }];
    ans = cls === "pu" ? 1 : 3;
  } else if (cls === "su" || cls === "sd") {
    const a = pick(rng, [0.25, 0.5]) * (cls === "su" ? 1 : -1), w = randInt(rng, -1, 1), v = randInt(rng, -1, 1);
    graphs = [{ fn: polyFn(add(scale(fromRoots([w, w, w]), a), [v])) }];
    ans = cls === "su" ? 0 : 2;
  } else {
    const q = famQ(rng, { x0Lo: -2, x0Hi: 2, as: [1, -1, 0.5, -0.5], eLo: -2, eHi: 2, intCoef: false });
    graphs = [{ fn: polyFn(q.f) }];
    ans = 4;
  }
  const g: Content = { t: "coord", xMin: -5, xMax: 5, yMin: -5, yMax: 5, graphs };
  const msgs: Record<number, string> = {};
  if (ans === 1 || ans === 3) { msgs[ans - 1] = "Gilt f(x₁) < f(x₂) (bzw. >) immer, wenn x₁ < x₂? Schau auf das waagerechte Stück."; msgs[ans === 1 ? 2 : 0] = STRENG_MSG; msgs[ans === 1 ? 3 : 1] = STRENG_MSG; msgs[4] = "Der Graph steigt (bzw. fällt) nie in die andere Richtung: Er bleibt höchstens waagerecht."; }
  else if (ans === 0 || ans === 2) { msgs[ans + 1] = "Hier gibt es kein waagerechtes Stück: Zu größerem x gehört immer ein größerer (bzw. kleinerer) Wert – auch an der Flachstelle."; msgs[ans === 0 ? 2 : 0] = STRENG_MSG; msgs[ans === 0 ? 3 : 1] = STRENG_MSG; msgs[4] = "Der Graph wird nur kurz flach, ändert aber nie seine Richtung."; }
  else { [0, 1, 2, 3].forEach((i) => { msgs[i] = "Der Graph steigt und fällt: Er ist nicht monoton."; }); }
  const mistakes = Object.entries(msgs).filter(([k]) => Number(k) !== ans).map(([k, message]) => ({ option: Number(k), message }));
  const s = step("Welche Aussage über f passt?", [g, { t: "choice", options: OPT5, answer: [ans], mistakes }],
    "Nimm zwei Stellen, etwa x = 0 und x = 1: Ist der Funktionswert dort größer, kleiner oder gleich? Prüfe dann, ob das überall gilt.",
    `${OPT5[ans]}.`,
    [wl("Richtung", ans === 4 ? "Der Graph steigt und fällt." : `Der Graph geht von links nach rechts nur ${ans <= 1 ? "bergauf" : "bergab"}.`), wl("Streng?", ans === 4 ? "Darum ist f nicht monoton." : ans === 1 || ans === 3 ? "Das waagerechte Stück bedeutet: Es gibt x₁ < x₂ mit gleichem Funktionswert. Also nicht streng." : "Nirgends gibt es ein waagerechtes Stück – auch die Flachstelle ist nur ein einzelner Punkt. Also streng monoton.")]);
  return { context: "auswahl-" + cls, steps: [s] };
}

const STAT: { t: string; ok: boolean; msg: string; hint: string }[] = [
  { t: "f(x) = x³ ist streng monoton steigend.", ok: true, msg: "x³ steigt überall – auch bei x = 0: Zu größerem x gehört immer ein größerer Wert.", hint: "Prüfe x = −1 und x = 1 in x³: Welches x liefert den größeren Funktionswert?" },
  { t: "Wenn f′(x₀) = 0 ist, kann f nicht streng monoton steigen.", ok: false, msg: "Denke an x³ bei x = 0: Der Graph steigt trotz waagerechter Tangente.", hint: "Prüfe x³ bei x = 0: Was ist f′(0), und wie verläuft der Graph dort?" },
  { t: "f(x) = x² ist für x ≤ 0 streng monoton fallend.", ok: true, msg: "Für x ≤ 0 läuft die Parabel von links oben zum Scheitel nach unten.", hint: "Prüfe x = −2 und x = −1 in x²: Welcher Funktionswert ist größer?" },
  { t: "Jede streng monoton steigende Funktion ist auch monoton steigend.", ok: true, msg: "Streng ist die schärfere Bedingung: Was streng steigt, steigt auch (nicht streng).", hint: "Nimm y = 2x: Was verlangt „streng“ zusätzlich zu „monoton“?" },
  { t: "f(x) = x² ist auf ganz ℝ monoton steigend.", ok: false, msg: "Links vom Scheitel fällt die Parabel.", hint: "Prüfe x = −1 und x = 1 in x²: Wo ist der Funktionswert größer?" },
  { t: "Wenn f′(x) > 0 in einem Intervall gilt, ist f dort streng monoton steigend.", ok: true, msg: "Positive Tangentensteigung im ganzen Intervall heißt: Der Graph steigt dort überall.", hint: "Nimm f′(x) = 2: Was bedeutet dieses Vorzeichen für die Steigung von f?" },
  { t: "Wenn f streng monoton steigt, muss überall f′(x) > 0 gelten.", ok: false, msg: "Gegenbeispiel x³ bei x = 0: f′(0) = 0, trotzdem streng monoton.", hint: "Prüfe x³ bei x = 0: Was ist f′(0), und steigt x³ trotzdem?" },
  { t: "f(x) = x³ − 3x ist auf ganz ℝ streng monoton steigend.", ok: false, msg: "Die Funktion hat einen Hoch- und einen Tiefpunkt: Dazwischen fällt sie.", hint: "Prüfe x = 0 in f′(x) = 3x² − 3: Welches Vorzeichen hat f′ dort?" },
  { t: "f(x) = −x³ ist streng monoton fallend.", ok: true, msg: "−x³ fällt überall – auch bei x = 0 ohne waagerechtes Stück.", hint: "Prüfe x = −1 und x = 1 in −x³: Welcher Funktionswert ist größer?" },
  { t: "f(x) = x⁴ ist auf ganz ℝ streng monoton steigend.", ok: false, msg: "Links von 0 fällt x⁴.", hint: "Vergleiche x = −1 und x = 1 in x⁴: Sind die Funktionswerte verschieden?" },
  { t: "Wenn f′(x) < 0 in einem Intervall gilt, ist f dort streng monoton fallend.", ok: true, msg: "Negative Tangentensteigung im ganzen Intervall heißt: Der Graph fällt dort überall.", hint: "Nimm f′(x) = −2: Was bedeutet dieses Vorzeichen für die Steigung von f?" },
  { t: "f(x) = 2x + 1 ist streng monoton steigend.", ok: true, msg: "Die Steigung 2 ist positiv: Die Gerade steigt überall.", hint: "Prüfe x = 0 und x = 1 in 2x + 1: Welcher Funktionswert ist größer?" },
];

function begriffeL3(rng: Rng): Draft {
  const c = multiChoice(rng, STAT.filter((s) => s.ok).map((s) => s.t), STAT.filter((s) => !s.ok).map((s) => s.t), 4, { min: 1, max: 3 })!;
  const mistakes = c.options.map((o, i) => ({ option: i, message: STAT.find((s) => s.t === o)!.msg }));
  const hint = STAT.find((s) => s.t === c.options[0])!.hint;
  const s = step("Welche Aussagen sind wahr?", [{ ...c, mistakes }],
    hint,
    c.answer.map((i) => `„${c.options[i]}“`).join("; ") + ".",
    c.options.map((o, i) => wl(`Aussage ${i + 1}`, `${c.answer.includes(i) ? "wahr" : "falsch"}: ${STAT.find((s) => s.t === o)!.msg}`)));
  return { context: "aussagen", steps: [s] };
}

monoBlocks.push(blk("monotonie-begriffe", (level, rng) => (level === 1 ? begriffeL1(rng) : level === 2 ? begriffeL2(rng) : begriffeL3(rng))));

// ===========================================================================
// 3. monotonie-vorzeichen-f-strich

const ivText = (lo: number | null, hi: number | null) => (lo === null ? `x < ${fmt(hi!)}` : hi === null ? `x > ${fmt(lo)}` : `${fmt(lo)} < x < ${fmt(hi)}`);
const POSNEG = ["positiv", "negativ"];

function vzfStep(v: number, ivl: string) {
  return step("Was folgt für f im Intervall?", [text(`Im Intervall ${ivl} ist f′ ${v > 0 ? "positiv" : "negativ"}. Dort ist f `, pickGap(STRENG, v > 0 ? 0 : 1, "f′ > 0 bedeutet: Die Tangenten steigen, der Graph geht bergauf. f′ < 0: bergab.", { tag: "vertauscht", code: "k11.bereich-vertauscht" }), ".")],
    `Im Intervall ${ivl} ist die Steigung ${v > 0 ? "positiv" : "negativ"}: Geht der Graph dort bergauf oder bergab?`,
    `f′ ${v > 0 ? ">" : "<"} 0, also ist f ${STRENG[v > 0 ? 0 : 1]}.`, [wl("Monotoniesatz", `f′ ${v > 0 ? ">" : "<"} 0 im ganzen Intervall ⇒ f ist dort ${STRENG[v > 0 ? 0 : 1]}.`)]);
}

function ivFor(rng: Rng, roots: number[]): { lo: number | null; hi: number | null; test: number } {
  const n = roots.length, i = randInt(rng, 0, n);
  const lo = i === 0 ? null : roots[i - 1], hi = i === n ? null : roots[i];
  const test = i === 0 ? roots[0] - 1 : i === n ? roots[n - 1] + 1 : (roots[i - 1] + roots[i]) / 2;
  return { lo, hi, test };
}

function vzfL1(rng: Rng): Draft {
  const c = randInt(rng, 1, 3), a = randInt(rng, -2, 2), k = pick(rng, [1, 1, -1, 2]);
  const roots = [a - c, a + c];
  const d1: Poly = fromRoots(roots, k);
  const iv = ivFor(rng, roots);
  const tv = iv.test;
  const val = at(d1, tv);
  const ivl = ivText(iv.lo, iv.hi);
  const tex = `f'(x)=${polyTex(d1)}`;
  const wrong: Mistake[] = [];
  if (tv !== 0 && at(d1, -tv) !== val) wrong.push(mis(at(d1, -tv), "Achte beim Einsetzen auf das Vorzeichen des Testwerts.", "Du hast mit dem Gegenwert des Testwerts gerechnet.", "Setze den Testwert genau so ein, wie er dasteht – negative Zahlen in Klammern.", 0, undefined, "k11.vz-testwert"));
  if (d1[0] !== 0) wrong.push(mis(val - d1[0], "Der Summand ohne x gehört zum Wert dazu.", "Du hast den Summanden ohne x weggelassen.", "Die Zahl ohne x bleibt beim Einsetzen stehen.", 0, undefined, "k11.einsetzen-konstante"));
  const s1 = { ...step(`Berechne f′(${fmt(tv)}).`, [disp(tex), text(`Intervall: ${ivl}`), text(`f′(${fmt(tv)}) = `, nn(val, wrong))],
    `Setze x = ${fmt(tv)} in f′ ein, nicht in f.`, `f′(${fmt(tv)}) = ${fmt(val)}.`,
    [wl("Einsetzen", `In f′ ersetze ich x durch ${fmt(tv)}.`, undefined, [`f′(${fmt(tv)}) = ${fmt(val)}`])]), hintRetry: insertRetry(d1, tv, "f′") };
  const s2 = step("Welches Vorzeichen hat f′ im Intervall?", [text(`Intervall ${ivl}, Testwert x = ${fmt(tv)}: f′(${fmt(tv)}) = ${fmt(val)}.`), text("Das Vorzeichen von f′ im Intervall ist ", pickGap(POSNEG, val > 0 ? 0 : 1, "Vergleiche den Wert von f′ mit 0.", { tag: "Vorzeichen", code: "k11.vz-testwert" }), ".")],
    `Vergleiche f′(${fmt(tv)}) mit 0: Liegt der Wert darüber oder darunter?`,
    `Das Vorzeichen ist ${POSNEG[val > 0 ? 0 : 1]}.`, [wl("Vorzeichen", `f′(${fmt(tv)}) = ${fmt(val)} ist ${POSNEG[val > 0 ? 0 : 1]}. Zwischen den Nullstellen ${fmt(roots[0])} und ${fmt(roots[1])} wechselt f′ das Vorzeichen nicht.`)]);
  return { context: "vzf1", steps: [s1, s2, vzfStep(val, ivl)] };
}

function vzfL2(rng: Rng): Draft {
  const k = famK(rng, { ks: [3, -3, 6, -6], gapMin: 2, gapMax: 6, dLo: -4, dHi: 4, maxExt: 40 });
  if (((k.p + k.q) % 2 + 2) % 2 !== 0) return vzfL2(rng);
  const roots = [k.p, k.q];
  const iv = ivFor(rng, roots);
  const tv = iv.test;
  const d1 = derive(k.f);
  const val = at(d1, tv);
  const ivl = ivText(iv.lo, iv.hi);
  const fexpr = M(`f(x)=${polyTex(k.f)}`);
  const w1: Mistake[] = [];
  void w1;
  const s1 = { ...step("Bilde f′.", [text(`${fexpr}   Intervall: ${ivl}`), text("f′(x) = ", tf(pin(d1), { mistakes: derivMistakes(k.f, 1), fraction: true }))],
    derivHint(k.f), `f′(x) = ${polyText(d1)}.`, [wl("Ableiten", "Exponent als Faktor nach vorn, Exponent um 1 kleiner; ein Summand ohne x fällt weg.", `f'(x)=${polyTex(d1)}`)]), hintRetry: deriveRetry(k.f) };
  const fValue = at(k.f, tv);
  const s2 = { ...step(`Berechne f′(${fmt(tv)}).`, [text(`Intervall ${ivl}.`), disp(`f'(x)=${polyTex(d1)}`), text(`f′(${fmt(tv)}) = `, nn(val, [
    ...(Math.abs(fValue - val) > 1e-9 ? [mis(fValue, `Du hast f(${fmt(tv)}) berechnet. Gesucht ist f′(${fmt(tv)}).`, "Du hast den Testwert in f statt in f′ eingesetzt.", "Setze in den Term f′ ein.", 0, undefined, "k11.f-statt-fs")] : []),
  ]))], `Setze x = ${fmt(tv)} in f′ ein, nicht in f.`, `f′(${fmt(tv)}) = ${fmt(val)}.`, [wl("Einsetzen", `f′(${fmt(tv)}) = ${fmt(val)}.`)]), hintRetry: insertRetry(d1, tv, "f′") };
  const s3 = step("Welches Vorzeichen hat f′ im Intervall?", [text(`Intervall ${ivl}, Testwert x = ${fmt(tv)}: f′(${fmt(tv)}) = ${fmt(val)}.`), text("Das Vorzeichen von f′ im Intervall ist ", pickGap(POSNEG, val > 0 ? 0 : 1, "Vergleiche den Wert von f′ mit 0.", { tag: "Vorzeichen", code: "k11.vz-testwert" }), ".")],
    `Vergleiche f′(${fmt(tv)}) mit 0: Liegt der Wert darüber oder darunter?`, `${POSNEG[val > 0 ? 0 : 1]}.`, [wl("Vorzeichen", `f′(${fmt(tv)}) = ${fmt(val)} ist ${POSNEG[val > 0 ? 0 : 1]}.`)]);
  return { context: "vzf2", steps: [s1, s2, s3, vzfStep(val, ivl)] };
}

function vzfL3(rng: Rng): Draft {
  const roots = retry(() => { const r = [randInt(rng, -3, 4), randInt(rng, -3, 4), randInt(rng, -3, 4)]; return new Set(r).size === 3 ? r.sort((a, b) => a - b) : null; });
  const sq = coin(rng, 0.45) ? randInt(rng, 0, 2) : -1; // Index des Quadratfaktors
  const neg = coin(rng, 0.3);
  const factors = roots.map((r, i) => ({ r, pw: i === sq ? 2 : 1 }));
  const i = randInt(rng, 1, 2); // Intervall zwischen zwei Nullstellen
  const lo = roots[i - 1], hi = roots[i], t = (lo + hi) / 2;
  const ivl = ivText(lo, hi);
  const fac = (r: number, pw: number) => (r === 0 ? (pw === 2 ? "x²" : "x") : `(x ${r > 0 ? "−" : "+"} ${fmt(Math.abs(r))})${pw === 2 ? "²" : ""}`);
  const facTex = (r: number, pw: number) => (r === 0 ? `x${pw === 2 ? "^{2}" : ""}` : `(x${r > 0 ? "-" : "+"}${Math.abs(r)})${pw === 2 ? "^{2}" : ""}`);
  const prod = `f'(x)=${neg ? "-" : ""}${factors.map((f) => facTex(f.r, f.pw)).join("")}`;
  const vs = factors.map((f) => at(fromRoots(f.pw === 2 ? [f.r, f.r] : [f.r]), t));
  const rowSign = (v: number, isSq: boolean) => signGap(v, isSq ? "Ein Quadrat ist nie negativ." : "Setze eine Zahl aus dem Bereich ein: Ist der Faktor positiv oder negativ?", { tag: "Vorzeichen", code: "k11.vz-testwert" });
  const rows: Inline[][][] = factors.map((f, j) => [[fac(f.r, f.pw)], [rowSign(vs[j], f.pw === 2)]]);
  if (neg) rows.unshift([["−1"], ["−"]]);
  const tab = plainTable(["Faktor", ivl], rows);
  const total = (neg ? -1 : 1) * vs.reduce((a, b) => a * Math.sign(b), 1);
  const s1 = step("Bestimme das Vorzeichen jedes Faktors im Intervall.", [disp(prod), text(`Intervall: ${ivl}`), tab],
    `Im Intervall ${ivl}: Welche Faktoren sind dort immer negativ?`,
    factors.map((f, j) => `${fac(f.r, f.pw)}: ${vs[j] > 0 ? "+" : "−"}`).join(", ") + ".",
    factors.map((f, j) => wl(fac(f.r, f.pw), `Bei x = ${fmt(t)} ist der Faktor ${vs[j] > 0 ? "positiv" : "negativ"}.`)));
  const vsTxt = `${neg ? "−1: −, " : ""}${factors.map((f, j) => `${fac(f.r, f.pw)}: ${vs[j] > 0 ? "+" : "−"}`).join(", ")}`;
  const s2 = step("Welches Vorzeichen hat f′ im Intervall?", [disp(prod), text(`Vorzeichen der Faktoren im Intervall ${ivl}: ${vsTxt}.`), text("f′ ist im Intervall ", pickGap(POSNEG, total > 0 ? 0 : 1, "Zähle die Faktoren mit Minus: Bei einer geraden Anzahl ist das Produkt positiv.", { tag: "Vorzeichen", code: "k11.vz-produkt" }), ".")],
    `Zähle die Minuszeichen der Faktoren im Intervall ${ivl}: Gerade oder ungerade Anzahl?`, `f′ ist ${POSNEG[total > 0 ? 0 : 1]}.`, [wl("Produkt", `Anzahl der negativen Faktoren: ${vs.filter((v) => v < 0).length + (neg ? 1 : 0)}. Das Produkt ist ${POSNEG[total > 0 ? 0 : 1]}.`)]);
  return { context: "vzf3", steps: [s1, s2, vzfStep(total, ivl)] };
}

monoBlocks.push(blk("monotonie-vorzeichen-f-strich", (level, rng) => (level === 1 ? vzfL1(rng) : level === 2 ? vzfL2(rng) : vzfL3(rng))));

// ===========================================================================
// 4. monotonie-intervalle-rechnen

function hintSolve(d1: Poly): string {
  const deg = d1.length - 1;
  return deg <= 1
    ? `f′ hat Grad 1: Welche Stelle macht ${polyText(d1)} = 0 wahr?`
    : deg === 2
      ? `Vor x² steht ${fmt(d1[2])}: Wie teilst du ${polyText(d1)} = 0 zuerst?`
      : `f′ hat Grad ${deg}: Welchen gemeinsamen Faktor klammerst du aus?`;
}

function intervalleKette(f: Poly, famText: string): Draft {
  const d1 = derive(f);
  const roots = integerRoots(d1).filter((x, i, a) => a.indexOf(x) === i);
  const fexpr = M(`f(x)=${polyTex(f)}`);
  const ftRoots = integerRoots(f).filter((x, i, a) => a.indexOf(x) === i).filter((x) => !roots.includes(x));
  const rootMist = [
    ...ftRoots.map((x) => ({ value: x, message: "Du hast f gleich null gesetzt. Setze f′ gleich null.", why: "Das sind Nullstellen von f, nicht von f′.", next: "Bei einer waagerechten Tangente gilt f′(x) = 0.", code: "k11.f-statt-fs" })),
    ...roots.filter((r) => r !== 0).map((r) => ({ value: -r, message: "Aus x − a = 0 folgt x = a: Prüfe das Vorzeichen.", why: "Du hast das Vorzeichen der Lösung vertauscht.", next: "Setze die Lösung in f′ ein: Kommt 0 heraus?", code: "k11.nullfaktor" })),
  ];
  const s1 = { ...step("Bilde die Ableitung f′.", [text(`${fexpr}`), text("f′(x) = ", tf(pin(d1), { mistakes: derivMistakes(f, 1), fraction: true }))],
    derivHint(f), `f′(x) = ${polyText(d1)}.`, [wl("Ableiten", "Exponent als Faktor nach vorn, Exponent um 1 kleiner; ein Summand ohne x fällt weg.", `f'(x)=${polyTex(d1)}`)]), hintRetry: deriveRetry(f) };
  const fac = `f'(x)=${polyTex(d1)}`;
  const s2 = { ...step("Löse f′(x) = 0.", [disp(fac), lm(roots, { fields: 3, lead: "x =", mistakes: rootMist })],
    hintSolve(d1),
    `x = ${roots.map(fmt).join(", ")}.`, [wl("Gleichung", "f′ gleich null setzen.", `${polyTex(d1)}=0`), wl("Lösen", `Die Lösungen sind ${roots.map(fmt).join(" und ")}.`)]), hintRetry: solveRetry(d1) };
  const rowLabel = "f′(x)";
  const vz = vzTable({ roots, rootCols: false, rows: [{ label: rowLabel, poly: d1, ask: true, msg: "Setze eine Zahl aus dem Bereich in f′ ein und achte auf das Vorzeichen." }] });
  const areas = [`links von ${fmt(roots[0])}`, ...roots.slice(0, -1).map((r, i) => `zwischen ${fmt(r)} und ${fmt(roots[i + 1])}`), `rechts von ${fmt(roots[roots.length - 1])}`].join(", ");
  const s3 = step("Bestimme das Vorzeichen von f′ in jedem Bereich.", [disp(fac), text(`Stellen mit f′(x) = 0: ${roots.map((r, i) => `x${"₁₂₃"[i]} = ${fmt(r)}`).join(", ")}.`), vz.content],
    `Nimm je eine Zahl ${areas}: Welches Vorzeichen hat f′ dort?`, "Vorzeichen: " + vz.signs[0].map((s) => (s > 0 ? "+" : s < 0 ? "−" : "0")).join(", ") + ".",
    vz.heads.map((h, j) => wl(h, `Testwert x = ${fmt(vz.tests[j])}: f′ ${vz.signs[0][j] > 0 ? "> 0" : vz.signs[0][j] < 0 ? "< 0" : "= 0"}.`)),
    [emptyVz(roots, [rowLabel], false)]);
  const vz2 = vzTable({ roots, rootCols: false, rows: [{ label: rowLabel, poly: d1, ask: false }], verlauf: { label: "Verlauf von f", ask: true } });
  const s4 = step("Wie verläuft f?", [vz2.content],
    `Links von x = ${fmt(roots[0])} ist f′ ${vz2.signs[0][0] > 0 ? "positiv" : "negativ"}: Steigt oder fällt der Graph dort?`, vz2.signs[0].map((s, j) => `${vz2.heads[j]}: ${s === 0 ? "–" : s > 0 ? "steigt" : "fällt"}`).join("; ") + ".",
    vz2.heads.map((h, j) => wl(h, vz2.signs[0][j] === 0 ? "An der Stelle selbst ist f′ = 0." : `f′ ${vz2.signs[0][j] > 0 ? "> 0: der Graph steigt" : "< 0: der Graph fällt"}.`)));
  return { context: famText, steps: [s1, s2, s3, s4] };
}

monoBlocks.push(blk("monotonie-intervalle-rechnen", (level, rng) => {
  if (level === 1) { const q = famQ(rng, { x0Lo: -4, x0Hi: 4, as: [1, -1, 2, -2, 3, -3], eLo: -6, eHi: 6 }); return intervalleKette(q.f, "q"); }
  if (level === 2) { const k = famK(rng, { maxExt: 30 }); return intervalleKette(k.f, "k"); }
  // Stufe 3: Quartik mit Doppelnullstelle (S4) bzw. drei Nullstellen (B)
  return intervalleKette(coin(rng) ? famS4(rng).f : famB(rng, { maxDepth: 20 }).f, "q4");
}));
