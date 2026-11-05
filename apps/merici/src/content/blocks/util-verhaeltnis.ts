// Verhältnisgleichungen lösen (Kl. 7 „verhaeltnis-kreuz“, Kl. 8 „wdh-verhaeltnis-kreuz“).
// Verhältnisse stehen IMMER als Brüche: „x : 42“ bedeutet x/42 (Hinweis in der Aufgabe). Stufe 1: Verhältnis als Bruch schreiben,
// beide Seiten mit der Zahl unter x multiplizieren. Stufe 2/3: über Kreuz – zwei farbige Bögen (MathContent.arcs) verbinden die
// Kreuz-Paare, die Eingabezeile hat dieselbe Gestalt „[7] · x = [3] · [42]“. Vor dem Kreuzen steht die Begründung: beide Seiten mit beiden
// Nennern multiplizieren (Befehl wählen), die Nenner kürzen sich weg (\\cancel), übrig bleibt „über Kreuz“ – die Bögen fassen das zusammen.
// Kl. 8 Stufe 3: Weg frei wählbar (Umformungskette).

import { chainAnswerText, chainRows, opText, chainSolution, chainTex as eqChainTex, chainVar } from "../eqchain";
import { chainTex, m, texNum } from "@schule/luecken/src/content/math";
import type { Content, EqChain, Level, MathContent, Mistake, NumberGap, Rng, SelectGap, Step, WorkedLine } from "../types";
import { shuffle } from "./util-f7-k3b";
import { type Draft, div, eqChain, isInt, mul, num as baseNum, pick, qn, Q, qs, randInt, retry, step as step4, text, val } from "./util-f7-k7";

/** Schritt mit ausführlichem Lösungsweg */
const step = (instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[], hintShow?: Content[]): Step => ({ ...step4(instruction, content, hint, explanation), ...(worked ? { worked } : {}), ...(hintShow ? { hintShow } : {}) });
const num = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => baseNum(answer, { signed: true, ...extra });
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const rd = (v: number) => Math.round(v * 1e6) / 1e6;
const T = (v: number) => texNum(rd(v));
const S = (v: number) => qs(qn(rd(v)));
const hasDec = (...v: number[]) => v.some((x) => !Number.isInteger(rd(x)));
const dgap = (a: number, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap =>
  num(rd(a), { decimal: hasDec(a, ...mistakes.map((x) => x.value)) || undefined, width: Math.max(3, S(a).length), mistakes, ...extra });

/** ein Verhältnisgleichungs-Fall: x/b = c/d (zaehler) bzw. b/x = c/d (sonst) */
interface Case { zaehler: boolean; b: number; c: number; d: number; x: number }

/** Partner von x beim Kreuzen und die beiden Faktoren der anderen Seite */
const pairs = (k: Case) => (k.zaehler ? { p: k.d, q: [k.b, k.c] as [number, number] } : { p: k.c, q: [k.b, k.d] as [number, number] });

/** Bruchgleichung mit benannten Stellen (nl, dl = links oben/unten, nr, dr = rechts) */
const fracTex = (k: Case, marks: boolean) => {
  const mk = (id: string, body: string) => (marks ? `\\mk{${id}}{${body}}` : body);
  return `\\frac{${mk("nl", k.zaehler ? "x" : T(k.b))}}{${mk("dl", k.zaehler ? T(k.b) : "x")}}${marks ? "\\qquad = \\qquad" : " ="} \\frac{${mk("nr", T(k.c))}}{${mk("dr", T(k.d))}}`;
};
/** Verhältnis-Schreibweise (nur Stufe 1 in der Aufgabe) */
const ratioTex = (k: Case) => `${k.zaehler ? "x" : T(k.b)} \\mathbin{:} ${k.zaehler ? T(k.b) : "x"} = ${T(k.c)} \\mathbin{:} ${T(k.d)}`;
const ratioDollar = (k: Case) => `$${k.zaehler ? "x" : T(k.b)} \\mathbin{:} ${k.zaehler ? T(k.b) : "x"}$ bedeutet $\\frac{${k.zaehler ? "x" : T(k.b)}}{${k.zaehler ? T(k.b) : "x"}}$`;

const crossArcs = (k: Case): NonNullable<MathContent["arcs"]> => [
  { from: k.zaehler ? "nl" : "dl", to: k.zaehler ? "dr" : "nr", tone: 1 },
  { from: k.zaehler ? "dl" : "nl", to: k.zaehler ? "nr" : "dr", tone: 2 },
];

/** Begründung des Kreuzens: beide Seiten mit beiden Nennern multiplizieren – links und rechts kürzt sich je ein Nenner weg */
const nenner = (k: Case) => ({ dl: k.zaehler ? T(k.b) : "x", dr: T(k.d), nl: k.zaehler ? "x" : T(k.b), nr: T(k.c) });
const cancelTex = (k: Case) => {
  const { dl, dr, nl, nr } = nenner(k);
  return `\\frac{${nl}}{\\cancel{${dl}}} \\cdot \\cancel{${dl}} \\cdot ${dr} = \\frac{${nr}}{\\cancel{${dr}}} \\cdot ${dl} \\cdot \\cancel{${dr}}`;
};
/** Gleichung vor dem Multiplizieren, Befehl „· Nenner · Nenner“, gekürzt und Ergebnis (nur Lösungsweg) */
const whyTex = (k: Case) => {
  const { dl, dr, nl, nr } = nenner(k);
  const lhsNum = k.zaehler ? `x \\cdot ${dr}` : `${nl} \\cdot ${dr}`;
  const rhsNum = k.zaehler ? `${nr} \\cdot ${dl}` : `${nr} \\cdot x`;
  return `\\begin{aligned}\\frac{${nl}}{${dl}} &= \\frac{${nr}}{${dr}} && \\cmd{\\cdot}{${dl} \\cdot ${dr}} \\\\ ${cancelTex(k).replace(" = ", " &= ")} && \\\\ ${lhsNum} &= ${rhsNum} &&\\end{aligned}`;
};

/** Lösungsweg-Zeile „Probe“: beide Seiten haben denselben Wert */
function probeLine(k: Case): WorkedLine {
  const left = k.zaehler ? `\\frac{${T(k.x)}}{${T(k.b)}}` : `\\frac{${T(k.b)}}{${T(k.x)}}`;
  return { title: "Probe", text: "Setze x in die Bruchgleichung ein: Beide Brüche müssen denselben Wert haben.", math: `${left} = \\frac{${T(k.c)}}{${T(k.d)}} \\quad (\\text{beide} = ${T(k.zaehler ? k.c / k.d : k.c / k.d)})` };
}

// ---------------------------------------------------------------------------
// Zahlen

function intCase(rng: Rng, zaehler: boolean): Case {
  return retry(() => {
    const c = randInt(rng, 2, 9), d = randInt(rng, 2, 12), kk = randInt(rng, 2, 9);
    if (c === d) return null;
    // Stufe 1: x/b = c/d mit b = d·k, x = c·k; Stufe 2: b/x = c/d mit b = c·k, x = d·k
    const b = zaehler ? d * kk : c * kk, x = zaehler ? c * kk : d * kk;
    if (new Set([b, c, d, x]).size < 4 || b > 99 || x > 99) return null;
    return { zaehler, b, c, d, x };
  });
}

function decCase(rng: Rng): Case {
  return retry(() => {
    const zaehler = rng() < 0.55;
    const b = qn(pick(rng, [2.5, 1.5, 0.4, 1.2, 2, 4])), c = qn(pick(rng, [1.2, 0.6, 1.5, 3, 0.9, 2.4])), d = qn(pick(rng, [0.8, 0.5, 2, 1.5, 0.3, 1.6]));
    const x = zaehler ? div(mul(b, c), d) : div(mul(b, d), c);
    if (!isInt(mul(x, Q(100)))) return null;
    const bv = val(b), cv = val(c), dv = val(d), xv = val(x);
    if (new Set([bv, cv, dv, xv]).size < 4) return null;
    const q = div(c, d);
    if (!isInt(mul(q, Q(100)))) return null;
    return { zaehler, b: bv, c: cv, d: dv, x: xv };
  });
}

// ---------------------------------------------------------------------------
// Stufe 1: x im Zähler, beide Seiten mit der Zahl unter x multiplizieren

function stufe1(rng: Rng): Draft {
  const k = intCase(rng, true);
  const { b, c, d, x } = k;
  const same = (value: number, why: string): Mistake => ({ value, message: "Das Verhältnis steht als Bruch: die erste Zahl oben, die zweite unten.", why, tag: "Zähler und Nenner vertauscht", rule: "a : b = a/b – der erste Wert steht im Zähler, der zweite im Nenner.", next: "Lies das Verhältnis von links nach rechts: Was steht vor dem Doppelpunkt?" });
  const line1 = m`\frac{x}{${num(b, { width: 2, mistakes: [{ ...same(c, `Bei $x : ${T(b)}$ steht ${S(b)} hinter dem Doppelpunkt, also im Nenner.`), value: d }] })}} = \frac{${num(c, { width: 2, mistakes: [{ ...same(d, `Bei $${T(c)} : ${T(d)}$ steht ${S(c)} vor dem Doppelpunkt, also im Zähler.`), value: d }] })}}{${num(d, { width: 2, mistakes: [{ ...same(c, `Bei $${T(c)} : ${T(d)}$ steht ${S(d)} hinter dem Doppelpunkt, also im Nenner.`), value: c }] })}}`;
  const pre = (what: string): Mistake[] => [{ value: d, message: `Multipliziere mit der Zahl unter x, also mit ${b}.`, why: `Auf der linken Seite steht ${what}. Mit dieser Zahl hebt sich die Division auf.`, tag: "falscher Faktor", rule: "Eine Division wird durch Multiplizieren mit derselben Zahl aufgehoben.", next: "Auf beiden Seiten mit derselben Zahl multiplizieren." }];
  const line2 = chainTex([
    { l: `\\frac{x}{${T(b)}}`, r: `\\frac{${T(c)}}{${T(d)}}`, cmd: ["\\cdot", String(b)] },
    { l: "x", r: m`\frac{${num(c, { width: 2, mistakes: [{ value: d, message: "Der Bruch bleibt, wie er ist: Zähler und Nenner nicht vertauschen.", tag: "vertauscht" }] })}}{${num(d, { width: 2, mistakes: [{ value: c, message: "Der Bruch bleibt, wie er ist: Zähler und Nenner nicht vertauschen.", tag: "vertauscht" }] })}} \cdot ${num(b, { width: 2, mistakes: pre(`${b} im Nenner`) })}` },
  ]);
  const kehr = (b * d) % c === 0 ? (b * d) / c : null;
  const wrongs: Mistake[] = [
    ...(kehr !== null && kehr !== x ? [{ value: kehr, message: "Der Bruch bleibt, wie er ist – nicht umdrehen.", why: `Du hast mit dem Kehrwert $\\frac{${d}}{${c}}$ gerechnet. Rechts steht aber $\\frac{${c}}{${d}}$.`, tag: "Kehrwert", rule: "Beim Multiplizieren mit der Zahl unter x bleibt der Bruch auf der rechten Seite unverändert.", next: `Rechne $\\frac{${c}}{${d}} \\cdot ${b}$ wirklich so, wie es dasteht.` } as Mistake] : []),
    { value: b * c, message: `Du hast noch nicht durch ${d} geteilt.`, why: `${b} · ${c} ist nur der Zähler von $\\frac{${c} \\cdot ${b}}{${d}}$.`, tag: "Teilen vergessen", rule: "Der Bruchstrich bedeutet: durch den Nenner teilen.", next: `Teile das Ergebnis noch durch ${d}.` },
    { value: b / d, message: `Das ist erst ${b} : ${d}. Der Zähler ${c} fehlt noch.`, why: `Du hast nur durch ${d} geteilt und nicht mit ${c} multipliziert.`, tag: "Zähler vergessen", rule: "$\\frac{c}{d} \\cdot b$ heißt: mal c und durch d.", next: `Nimm das Ergebnis noch mal ${c}.` },
    { value: x + 1, message: "Knapp daneben – rechne noch einmal.", tag: "verrechnet" },
    { value: x - 1, message: "Knapp daneben – rechne noch einmal.", tag: "verrechnet" },
  ];
  const line3 = m`x = ${num(x, { width: 3, work: true, mistakes: wrongs })}`;
  return {
    intro: [text(`Löse die Verhältnisgleichung. Zur Erinnerung: ${ratioDollar(k)}.`), { t: "math", tex: ratioTex(k) }],
    steps: [
      step("Schreibe beide Verhältnisse als Brüche.", [line1], "Ein Verhältnis $a : b$ ist ein Bruch: Die erste Zahl steht oben, die zweite unten.", `$\\frac{x}{${b}} = \\frac{${c}}{${d}}$`, [
        { title: "Verhältnis als Bruch", text: "Ein Verhältnis $a : b$ bedeutet $\\frac{a}{b}$.", math: `${ratioTex(k)} \\quad\\Rightarrow\\quad \\frac{x}{${b}} = \\frac{${c}}{${d}}` },
      ]),
      step(`Multipliziere beide Seiten mit ${b}.`, [line2], `Durch das Multiplizieren mit ${b} verschwindet der Nenner links. Rechts bleibt der Bruch stehen.`, `$x = \\frac{${c}}{${d}} \\cdot ${b}$`, [
        { title: "Beide Seiten mal " + b, text: `Auf der linken Seite hebt sich das : ${b} auf. Rechts wird der Bruch mit ${b} multipliziert.`, math: `\\frac{x}{${b}} \\cdot ${b} = \\frac{${c}}{${d}} \\cdot ${b} \\quad\\Rightarrow\\quad x = \\frac{${c}}{${d}} \\cdot ${b}` },
      ]),
      step("Rechne x aus.", [line3], `Du kannst erst durch ${d} teilen und dann mal ${c} nehmen – oder umgekehrt. Prüfe, was im Kopf einfacher ist.`, `$x = ${b} : ${d} \\cdot ${c} = ${x}$`, [
        { title: "Ausrechnen", text: `Erst ${b} : ${d}, dann mal ${c} (oder erst mal ${c}, dann durch ${d}).`, math: `x = \\frac{${c}}{${d}} \\cdot ${b} = ${b * c} : ${d} = ${x}` },
        probeLine({ ...k, x }),
      ]),
    ],
  };
}

// ---------------------------------------------------------------------------
// Stufe 2/3: über Kreuz (x im Nenner bzw. Dezimalzahlen)

function kreuz(k: Case, withProbe: boolean, rng: Rng): Draft {
  const { p, q } = pairs(k);
  const prod = rd(q[0] * q[1]);
  const x = k.x;
  const [n1, n2] = q;
  // Aufbau der Kreuz-Zeile: [p] · x = [q1] · [q2] (die beiden Faktoren rechts in beliebiger Reihenfolge)
  const wrongP = (value: number, why: string, tag: string): Mistake => ({ value, message: "Jeder Zähler mal den Nenner der anderen Seite – folge den Bögen.", why, tag, rule: "Über Kreuz: Jeder Zähler wird mit dem Nenner der anderen Seite multipliziert.", next: "Folge dem Bogen, der bei x beginnt." });
  const pMis: Mistake[] = k.zaehler
    ? [wrongP(k.b, `${S(k.b)} steht im selben Bruch wie x – über Kreuz gehört x aber zur anderen Seite.`, "selber Bruch"), wrongP(k.c, `${S(k.c)} steht neben x in derselben Zeile – über Kreuz geht es schräg.`, "gleiche Zeile")]
    : [wrongP(k.d, `${S(k.d)} steht neben x in derselben Zeile – über Kreuz geht es schräg.`, "gleiche Zeile"), wrongP(k.b, `${S(k.b)} steht im selben Bruch wie x – über Kreuz gehört x aber zur anderen Seite.`, "selber Bruch")];
  const qMis = (): Mistake[] => [
    { value: p, message: `Die ${S(p)} hat der Bogen schon mit x verbunden.`, why: `Jede Zahl gehört zu genau einem Bogen: ${S(p)} wird mit x multipliziert, die beiden anderen Zahlen miteinander.`, tag: "Zahl doppelt", rule: "Zwei Bögen: Der eine verbindet x mit einer Zahl, der andere die beiden übrigen Zahlen.", next: "Folge dem zweiten Bogen." },
  ];
  const accept = `x = ${rd(n1)} or x = ${rd(n2)}`;
  const qGap = (a: number): NumberGap => ({ ...dgap(a, qMis(), { accept, distinct: "q" }), width: Math.max(3, S(Math.max(n1, n2)).length) });
  const line1 = m`${dgap(p, pMis)} \cdot x = ${qGap(n1)} \cdot ${qGap(n2)}`;
  const line2 = m`${T(p)} \cdot x = ${dgap(prod, [
    { value: rd(n1 + n2), message: "Über Kreuz wird multipliziert, nicht addiert.", why: `${S(n1)} + ${S(n2)} ist die Summe. Der Bogen verlangt das Produkt ${S(n1)} · ${S(n2)}.`, tag: "addiert", rule: "Über Kreuz: Zahl mal Zahl.", next: "Multipliziere die beiden Zahlen rechts." },
    { value: rd(prod + 1), message: "Knapp daneben – rechne noch einmal.", tag: "verrechnet" },
    { value: rd(prod - 1), message: "Knapp daneben – rechne noch einmal.", tag: "verrechnet" },
  ], { work: true })}`;
  const wrongs: Mistake[] = [
    { value: rd(prod * p), message: `Vor x steht ${S(p)}: Teile durch ${S(p)}, nicht mal ${S(p)}.`, why: `Aus $${T(p)} \\cdot x = ${T(prod)}$ folgt $x = ${T(prod)} : ${T(p)}$.`, tag: "malgenommen", rule: "Eine Multiplikation wird durch Teilen aufgehoben.", next: `Teile beide Seiten durch ${S(p)}.` },
    { value: prod, message: `Das ist erst die rechte Seite. Teile noch durch ${S(p)}.`, why: `Auf der linken Seite steht noch ${S(p)} · x, nicht x allein.`, tag: "nicht geteilt", rule: "Zum Schluss steht x allein.", next: `Teile beide Seiten durch ${S(p)}.` },
    ...q.filter((f) => f !== p && rd(prod / f) !== x).map((f): Mistake => ({ value: rd(prod / f), message: `Durch ${S(p)} teilen – das steht vor x.`, why: `Du hast durch ${S(f)} geteilt. Vor x steht aber ${S(p)}.`, tag: "falsch geteilt", rule: "Man teilt durch die Zahl, die vor x steht.", next: `Teile beide Seiten durch ${S(p)}.` })),
    { value: rd(x + 1), message: "Knapp daneben – rechne noch einmal.", tag: "verrechnet" },
    { value: rd(x - 1), message: "Knapp daneben – rechne noch einmal.", tag: "verrechnet" },
  ];
  const line3 = m`x = ${dgap(x, wrongs, { work: true })}`;
  const arcsTex = fracTex(k, true);
  const arcsShow: Content = { t: "math", tex: arcsTex, arcs: crossArcs(k) };
  const lhs = `${T(p)} \\cdot x`;
  const { dl, dr, nl, nr } = nenner(k);
  // Schritt 1: Befehl „· Nenner · Nenner“ wählen – die Ablenker sind andere Zahlenpaare der Gleichung (v. a. die Zähler)
  const pl = (tex: string) => tex.replace("{,}", ",").replace("\\,", " ");
  const sym = [{ s: pl(nl), den: false }, { s: pl(dl), den: true }, { s: pl(nr), den: false }, { s: pl(dr), den: true }];
  const pairText = (a: string, b2: string) => (b2 === "x" ? `x · ${a}` : a === "x" ? `x · ${b2}` : `${a} · ${b2}`);
  const right = pairText(pl(dl), pl(dr));
  const wrongPairs = [[0, 2], [0, 1], [0, 3], [2, 1], [2, 3]].map(([i, j]) => ({ text: pairText(sym[i].s, sym[j].s), dens: Number(sym[i].den) + Number(sym[j].den) }));
  // Ablenker: die beiden Zähler, ein Paar mit x (damit „enthält x“ nichts verrät) und ein weiteres
  const rest = shuffle(rng, wrongPairs.slice(1));
  const withX = rest.find((o) => /(^|[^\d,])x/.test(o.text)) ?? rest[0];
  const picked = [wrongPairs[0], withX, rest.find((o) => o !== withX)!];
  const opts = shuffle(rng, [{ text: right, dens: 2 }, ...picked]);
  const cmdGap: SelectGap = {
    gap: "select", options: opts.map((o) => o.text), answer: opts.findIndex((o) => o.dens === 2),
    mistakes: opts.flatMap((o, index) => o.dens === 2 ? [] : [o.dens === 0
      ? { option: index, message: "Das sind die Zähler. Multipliziere beide Seiten mit beiden Nennern – das sind die Zahlen unter den Bruchstrichen.", why: "Mit den Zählern bleiben die Bruchstriche stehen.", tag: "Zähler statt Nenner", rule: "Beide Seiten mit beiden Nennern multiplizieren: Dann verschwinden die Bruchstriche.", next: "Suche die Zahlen unter den beiden Bruchstrichen." }
      : { option: index, message: "Multipliziere mit beiden Nennern, nicht nur mit einem. Welche Zahl steht noch unter einem Bruchstrich?", why: "Mit nur einem Nenner bleibt auf einer Seite ein Bruchstrich stehen.", tag: "nur ein Nenner", rule: "Beide Seiten mit beiden Nennern multiplizieren: Dann verschwinden beide Bruchstriche.", next: "Suche den Nenner, der noch fehlt." }]),
  };
  const why = chainTex([{ l: `\\frac{${nl}}{${dl}}`, r: `\\frac{${nr}}{${dr}}`, cmd: ["\\cdot", cmdGap] }]);
  const cancelShow: Content = { t: "math", tex: cancelTex(k) };
  const rule = "Jeder Zähler wird mit dem Nenner der anderen Seite multipliziert – das ist „über Kreuz“.";
  const cancelHint: Content[] = [text("Nach dem Multiplizieren kürzen sich die Nenner weg:"), cancelShow];
  const steps: Step[] = [
    step("Werde die Brüche los: Multipliziere beide Seiten mit beiden Nennern.", [why], "Die Nenner sind die Zahlen unter den Bruchstrichen. Wenn du mit beiden multiplizierst, verschwinden beide Bruchstriche.", `$| \\cdot ${dl} \\cdot ${dr}$ – dann kürzen sich beide Nenner weg.`, [
      { title: "Beide Nenner", text: `Die Nenner sind ${k.zaehler ? S(k.b) : "x"} und ${S(k.d)}. Wer beide Seiten mit beiden Nennern multipliziert, wird die Bruchstriche los.`, math: whyTex(k) },
    ]),
    step("Das ist „über Kreuz“: Jeder Zähler mal den Nenner der anderen Seite.", [
      arcsShow, line1,
    ], "Multipliziere jeweils die beiden Zahlen, die ein Bogen verbindet. Links steht die Zahl, die mit x verbunden ist.", `$${lhs} = ${T(n1)} \\cdot ${T(n2)}$`, [
      { title: "Nenner kürzen", text: "Nach dem Multiplizieren kürzen sich die Nenner weg.", show: [cancelShow] },
      { title: "Über Kreuz", text: `${rule} Der grüne Bogen verbindet x mit einer Zahl, der Koralle-Bogen die beiden anderen.`, show: [arcsShow], math: `${lhs} = ${T(n1)} \\cdot ${T(n2)}` },
    ], cancelHint),
    step("Rechne die rechte Seite aus.", [line2], `Multipliziere ${S(n1)} und ${S(n2)}.`, `${S(n1)} · ${S(n2)} = ${S(prod)}`, [
      { title: "Ausrechnen", text: "Multipliziere die beiden Zahlen rechts.", math: `${lhs} = ${T(n1)} \\cdot ${T(n2)} = ${T(prod)}` },
    ]),
    step("Löse die Gleichung nach x auf.", [line3], `Vor x steht ${S(p)}. Mit welcher Rechnung wird aus ${S(p)} · x wieder x?`, `x = ${S(prod)} : ${S(p)} = ${S(x)}`, [
      { title: "Nach x auflösen", text: `Teile beide Seiten durch ${S(p)}.`, math: `${lhs} = ${T(prod)} \\quad\\Rightarrow\\quad x = ${T(prod)} : ${T(p)} = ${T(x)}` },
    ]),
  ];
  if (withProbe) {
    const qv = rd(k.c / k.d);
    const left = k.zaehler ? `\\frac{${T(x)}}{${T(k.b)}}` : `\\frac{${T(k.b)}}{${T(x)}}`;
    const near: Mistake[] = [{ value: rd(qv + 0.1), message: "Knapp daneben – rechne noch einmal.", tag: "verrechnet" }, { value: rd(qv - 0.1), message: "Knapp daneben – rechne noch einmal.", tag: "verrechnet" }];
    const g = () => dgap(qv, near, { width: 4, decimal: true });
    steps.push(step("Mache die Probe: Berechne beide Seiten.", [m`${{ t: "math", tex: left } as MathContent} = ${g()}`, m`\frac{${T(k.c)}}{${T(k.d)}} = ${g()}`], "Beide Brüche müssen denselben Wert haben.", `Beide Seiten ergeben ${S(qv)}.`, [probeLine(k)]));
  }
  return {
    intro: [
      text(`Löse die Verhältnisgleichung. Zur Erinnerung: ${ratioDollar(k)}.`),
      { t: "math", tex: fracTex(k, false) },
    ],
    steps,
  };
}

// ---------------------------------------------------------------------------
// Klasse 8, Stufe 3: Term im Zähler, Weg frei wählbar

function stufe3Term(_level: Level, rng: Rng): Draft {
  const r = retry(() => {
    const kk = pick(rng, [1, 1, 1, 2]), a = ((): number => { let v = 0; while (v === 0) v = randInt(rng, -9, 9); return v; })();
    const d = pick(rng, [2, 3, 4, 5, 7]), t = pick(rng, [2, 2, 3, 4]), c = randInt(rng, 1, d * 2);
    const b = d * t;
    if (gcd(c, d) !== 1 || c % d === 0 || c === d) return null;
    const rhs = t * c;
    const inner = rhs - a;
    if (inner % kk !== 0) return null;
    const x = inner / kk;
    if (x === 0 || Math.abs(x) > 30) return null;
    return { kk, a, b, c, d, x };
  });
  const top = `${r.kk === 1 ? "" : r.kk}x ${r.a < 0 ? "−" : "+"} ${Math.abs(r.a)}`;
  const start = `(${top})/${r.b} = ${r.c}/${r.d}`;
  const node: EqChain = eqChain(start, 3, [text(start)], { frac: true });
  const sol = chainSolution(node);
  const { rows } = chainRows(node, sol);
  const topTex = `${r.kk === 1 ? "" : r.kk}x ${r.a < 0 ? "-" : "+"} ${Math.abs(r.a)}`;
  return {
    intro: [text(`Löse die Verhältnisgleichung. Dabei bedeutet $(${topTex}) \\mathbin{:} ${r.b}$ dasselbe wie $\\frac{${topTex}}{${r.b}}$.`)],
    steps: [
      step("Forme um, bis x allein steht. Den Weg wählst du selbst.", [node], `Mit welcher Zahl musst du beide Seiten multiplizieren, damit links kein Bruchstrich mehr steht? Oder multipliziere beide Seiten mit beiden Nennern – das ist das „Über-Kreuz-Multiplizieren“.`, `${chainAnswerText(node)} (z. B. ${sol.map((st) => opText(st.op).replace("| ", "")).join(", ")})`, [
        { title: "Umformen", text: "Eine mögliche Umformung: Multipliziere beide Seiten mit der Zahl unter dem Bruchstrich links, dann löse nach x auf.", math: eqChainTex(rows, sol, chainVar(node), undefined, true) },
      ]),
    ],
  };
}

// ---------------------------------------------------------------------------

/** Klasse 7 (und Klasse 8 Stufe 1/2): Stufe 1 x im Zähler, Stufe 2 x im Nenner (über Kreuz), Stufe 3 Dezimalzahlen mit Probe */
export function verhaeltnisKreuzK7(level: Level, rng: Rng): Draft {
  if (level === 1) return stufe1(rng);
  if (level === 2) return kreuz(intCase(rng, false), false, rng);
  return kreuz(decCase(rng), true, rng);
}

export { stufe3Term as verhaeltnisKreuzK8Stufe3 };
