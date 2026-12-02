// Jahrgang 12/13 · Kapitel 8.3 (Teil 1): varianz-haeufigkeit-wahrscheinlichkeit, varianz-berechnen, varianz-deuten.
// Alle Rechnungen exakt über Brüche (util-k12-k8b: Q, Dist, eWorked, vWorked, sWorked).

import type { BlockDef, Content, Inline, Level, MathContent, MathSlot, Mistake, NumberGap, Rng } from "../types";
import {
  ALL, GAMES, coin, distE, distOf, distSq, distV, eArt, fgq, fh, mcq, mk, mq, ng, ngq, nText, nTex, pcell, pick, q, qadd, qcmp, qeq, qmul, qsq, qsub, qText, qTex, qv, qzero, randInt, retry, sample, sel, shuffle,
  sigmaOf, sigText, step, tabH, tabV, text, tex, utex, vWorked, eWorked, sWorked, withU, wl, roundTo, type Dist, type Opt, type Q, type Draft,
} from "./util-k12-k8b";
import { mcqMulti } from "./util-k12-k2";

// ===========================================================================
// Gemeinsam: Gruppenfelder für σ (Wurzel bzw. Wurzelbruch)

/** σ = coef·√rad (rootfrac: / den) als Formel-Baustein mit einer gemeinsam geprüften Gruppe; gleiche Feldzahl für alle Wertarten */
export function sigmaMath(lhs: string, v: Q, kind: "root" | "rootfrac", unit?: string): MathContent {
  const sg = sigmaOf(v);
  const slot = (answer: number, optional = false): NumberGap => ({ gap: "number", answer, width: 2, ...(optional ? { optional: true } : {}) });
  const slots: MathSlot[] = [slot(sg.coef, true), slot(sg.rad)];
  const u = unit ? `\\,${utex(unit)}` : "";
  if (kind === "root") {
    return { t: "math", tex: tex`${lhs}=\slot{0}\sqrt{\slot{1}}${u}`, slots, groups: [{ kind: "root", coef: 0, rad: 1, value: [sg.coef, sg.rad], simplify: "remark" }] };
  }
  slots.push(slot(sg.den));
  return { t: "math", tex: tex`${lhs}=\frac{\slot{0}\sqrt{\slot{1}}}{\slot{2}}${u}`, slots, groups: [{ kind: "rootfrac", coef: 0, rad: 1, den: 2, value: [sg.coef, sg.rad, sg.den] }] };
}

/** Text der Zufallsgröße-Verteilung im Spielkontext */
function gameLine(rng: Rng): { game: (typeof GAMES)[number]; line: string } {
  const game = pick(rng, GAMES);
  return { game, line: `${game.where} gibt es ${eArt(game.g, "akk")} ${game.noun}.` };
}

// ===========================================================================
// varianz-haeufigkeit-wahrscheinlichkeit

interface Sym { tex: string; data: boolean; def: string; math: string }
const SYMS: Sym[] = [
  { tex: "\\bar{x}", data: true, def: "Mittelwert der Versuchsreihe", math: tex`\bar{x}=x_1\cdot h_1+\dots+x_k\cdot h_k` },
  { tex: "s^{2}", data: true, def: "Varianz der Versuchsreihe", math: tex`s^{2}=\left(x_1-\bar{x}\right)^{2}\cdot h_1+\dots+\left(x_k-\bar{x}\right)^{2}\cdot h_k` },
  { tex: "s", data: true, def: "Standardabweichung der Versuchsreihe", math: tex`s=\sqrt{s^{2}}` },
  { tex: "\\mu", data: false, def: "Erwartungswert, aus dem Modell", math: tex`\mu=x_1\cdot P(X=x_1)+\dots+x_n\cdot P(X=x_n)` },
  { tex: "E(X)", data: false, def: "Erwartungswert, aus dem Modell", math: tex`E(X)=x_1\cdot P(X=x_1)+\dots+x_n\cdot P(X=x_n)` },
  { tex: "V(X)", data: false, def: "Varianz, aus dem Modell", math: tex`V(X)=\left(x_1-\mu\right)^{2}\cdot P(X=x_1)+\dots+\left(x_n-\mu\right)^{2}\cdot P(X=x_n)` },
  { tex: "\\sigma", data: false, def: "Standardabweichung, aus dem Modell", math: tex`\sigma=\sqrt{V(X)}` },
];
const FROM_DATA = "aus Daten (Versuchsreihe)";
const FROM_MODEL = "aus Wahrscheinlichkeiten (Modell)";

function symStep(rng: Rng): { list: Sym[]; step: ReturnType<typeof step> } {
  const nd = pick(rng, [1, 2, 2, 3]);
  const list = shuffle(rng, [...sample(rng, SYMS.filter((s) => s.data), nd), ...sample(rng, SYMS.filter((s) => !s.data), 4 - nd)]);
  const rows: Inline[][][] = list.map((s) => [[`$${s.tex}$`], [sel([FROM_DATA, FROM_MODEL], s.data ? 0 : 1, [{
    option: s.data ? 1 : 0,
    message: s.data ? "Dieses Zeichen steht für eine Größe, die man aus gemessenen Daten berechnet." : "Dieses Zeichen gehört zum Modell: Man berechnet es mit den Wahrscheinlichkeiten, nicht mit Messwerten.",
    why: s.data ? "Mittelwert und Streuung einer Versuchsreihe (x̄, s², s) kommen aus den relativen Häufigkeiten der beobachteten Werte." : "Erwartungswert, Varianz und Standardabweichung (μ, V, σ) werden mit den Wahrscheinlichkeiten der Verteilung berechnet.",
    tag: s.data ? "Daten als Modell" : "Modell als Daten",
  }])]]);
  return {
    list,
    step: step("Woher kommt die Größe: aus einer Versuchsreihe oder aus dem Wahrscheinlichkeitsmodell?", [tabV(["Größe", "wird berechnet …"], rows)],
      `Beginne bei $${list[0].tex}$ und $${list[1].tex}$: Steht in ihren Formeln h oder P?`,
      list.map((s) => `${s.def}.`).join(" "),
      list.map((s) => wl(s.def, s.data ? "Gewichtet wird mit den relativen Häufigkeiten h der Versuchsreihe." : "Gewichtet wird mit den Wahrscheinlichkeiten P der Verteilung.", s.math))),
  };
}

interface Quest { q: string; right: string; wrong: string[]; why: string; hint: string }
function questions(rng: Rng): Quest {
  const list: Quest[] = [
    { q: "Welche Größe sagt voraus, welchen Mittelwert x̄ eine lange Versuchsreihe ungefähr hat?", right: "$\\mu$", wrong: ["$s$", "$\\sigma$", "$s^{2}$"], why: "Der Erwartungswert μ ist die Prognose für den Mittelwert x̄.", hint: "Von den 4 Antworten gehört eine zum Modell und beschreibt die Mitte. Welche?" },
    { q: "Welche Größe sagt voraus, welche Standardabweichung s eine lange Versuchsreihe ungefähr hat?", right: "$\\sigma$", wrong: ["$\\mu$", "$\\bar{x}$", "$V(X)$"], why: "Die Standardabweichung σ ist die Prognose für s.", hint: "Von den 4 Antworten beschreibt eine die Streuung im Modell. Welche?" },
    { q: "Welche der Größen wird aus den Daten einer Versuchsreihe berechnet?", right: pick(rng, ["$\\bar{x}$", "$s^{2}$", "$s$"]), wrong: sample(rng, ["$\\mu$", "$\\sigma$", "$V(X)$", "$E(X)$"], 3), why: "Nur x̄, s² und s gehören zur Versuchsreihe.", hint: "Welche der 4 Antworten hat in ihrer Formel h statt P?" },
    { q: "Welche der Größen wird aus der Wahrscheinlichkeitsverteilung berechnet?", right: pick(rng, ["$\\mu$", "$\\sigma$", "$V(X)$"]), wrong: sample(rng, ["$\\bar{x}$", "$s$", "$s^{2}$"], 3), why: "μ, V(X) und σ gehören zum Modell.", hint: "Welche der 4 Antworten hat in ihrer Formel P statt h?" },
  ];
  return pick(rng, list);
}

function hwL1(rng: Rng): Draft {
  const s1 = symStep(rng);
  const Q0 = questions(rng);
  const right = Q0.right, wrong = Q0.wrong;
  const s2 = step(Q0.q, [mcq(rng, right, wrong, 4)], Q0.hint, Q0.why,
    [wl("Zuordnung", Q0.why)]);
  return { context: "symbole", steps: [s1.step, s2] };
}

/** Rad mit Gewinn-Werten: Daten (h) und Modell (P) */
function hwData(rng: Rng): { xs: number[]; h: Q[]; p: Q[]; n: number; g: ReturnType<typeof gameLine> } {
  return retry(() => {
    const xs = pick(rng, [[0, 1, 2], [1, 2, 3], [0, 1, 3], [0, 2, 4], [1, 3, 5], [0, 5, 10], [2, 4, 6], [0, 2, 5]]);
    const tp = [randInt(rng, 1, 8), randInt(rng, 1, 8)];
    if (tp[0] + tp[1] > 9) return null;
    const ps = [...tp, 10 - tp[0] - tp[1]];
    // Versuchsreihe: relative Häufigkeiten in Zehnteln, je Wert höchstens 2 Zehntel neben P (plausible Stichprobe)
    const hs = ps.map((v) => v + randInt(rng, -2, 2));
    if (hs.some((v) => v < 0) || hs.reduce((x, y) => x + y, 0) !== 10 || hs.every((v, i) => v === ps[i])) return null;
    const h = hs.map((c) => q(c, 10)), p = ps.map((c) => q(c, 10));
    const xbar = distE({ xs, ps: h }), mu = distE({ xs, ps: p });
    if (qeq(xbar, mu)) return null;
    if (qeq(distV({ xs, ps: h }, xbar), distV({ xs, ps: p }, mu))) return null;
    return { xs, h, p, n: pick(rng, [50, 100, 200]), g: gameLine(rng) };
  });
}

function hwL2(rng: Rng): Draft {
  const { xs, h, p, n, g } = hwData(rng);
  const dh: Dist = { xs, ps: h }, dp: Dist = { xs, ps: p };
  const xbar = distE(dh), mu = distE(dp);
  const s2 = distV(dh, xbar), V = distV(dp, mu);
  const wrongV = distV(dp, xbar);
  const ex2 = distE({ xs: xs.map((x) => x * x), ps: h });
  const table = tabV(["Gewinn x in €", "rel. Häufigkeit h", "Wahrscheinlichkeit P"], xs.map((x, i) => [[nText(x)], [qText(h[i], "dec")], [qText(p[i], "dec")]]));
  const intro: Content[] = [text(`${g.line} Es wurde ${n}-mal gespielt (Gewinn x in €). Die Tabelle zeigt, wie oft jeder Gewinn auftrat (relative Häufigkeit h) und wie wahrscheinlich er laut Modell ist (P).`)];
  const unitSq = "€²";
  const i0 = Math.max(0, xs.findIndex((x) => x !== 0));
  const s1 = { ...step("Berechne aus den relativen Häufigkeiten h den Mittelwert x̄ und die Varianz s² der Versuchsreihe.",
    [table, text("$\\bar{x}=$", ngq(xbar, { unit: "€", mistakes: [mq(mu, "Das ist der Erwartungswert aus den Wahrscheinlichkeiten P. Hier sind die relativen Häufigkeiten h gefragt.", "Du hast mit P statt mit h gerechnet.", "haeufigkeit.modell-statt-daten", { tag: "P statt h" })] }), "$\\quad s^{2}=$", ngq(s2, {
      unit: unitSq,
      mistakes: [
        mq(V, "Das ist die Varianz aus den Wahrscheinlichkeiten P. Hier sind die relativen Häufigkeiten h gefragt.", "Du hast mit P und μ statt mit h und x̄ gerechnet.", "haeufigkeit.modell-statt-daten", { tag: "P statt h" }),
        mq(ex2, "Ziehe von jedem Wert x den Mittelwert x̄ ab, bevor du quadrierst.", "Du hast die Quadrate der Werte gemittelt, nicht die Quadrate der Abstände zu x̄.", "varianz.mittelwert-vergessen", { tag: "x̄ nicht abgezogen" }),
      ],
    }))],
    `Beginne mit ${xs[0]} € (h = ${qText(h[0], "dec")}): Welches Produkt gehört zum Mittelwert x̄?`,
    `x̄ = ${qText(xbar, "dec")} €, s² = ${qText(s2, "dec")} €².`,
    [wl("Mittelwert x̄", "Die Werte x mit ihren relativen Häufigkeiten h gewichten.", eWorked(dh, { unit: "€", sty: "dec", meanName: "\\bar{x}" })),
      wl("Varianz s²", "Abstände zu x̄ quadrieren und mit h gewichten.", vWorked(dh, { unit: "€", sty: "dec", varName: "s^{2}" }, xbar))]),
    hintRetry: `Der Beitrag der Zeile ${xs[i0]} € ist ${xs[i0]} · ${qText(h[i0], "dec")} = ${qText(qmul(q(xs[i0]), h[i0]), "dec")} €. Addiere die übrigen Beiträge.`,
  };
  const s2b = { ...step("Berechne aus den Wahrscheinlichkeiten P den Erwartungswert μ und die Varianz V des Modells.",
    [table, text("$\\mu=$", ngq(mu, { unit: "€", mistakes: [mq(xbar, "Das ist der Mittelwert x̄ der Versuchsreihe. Hier sind die Wahrscheinlichkeiten P gefragt.", "Du hast mit h statt mit P gerechnet.", "haeufigkeit.daten-statt-modell", { tag: "h statt P" })] }), "$\\quad V(X)=$", ngq(V, {
      unit: unitSq,
      mistakes: [
        mq(s2, "Das ist s², die Varianz der Versuchsreihe. Hier sind die Wahrscheinlichkeiten P gefragt.", "Du hast mit h und x̄ statt mit P und μ gerechnet.", "haeufigkeit.daten-statt-modell", { tag: "h statt P" }),
        mq(wrongV, "Für V brauchst du den Erwartungswert μ aus den Wahrscheinlichkeiten, nicht x̄.", "Du hast die Abstände zu x̄ statt zu μ gebildet.", "varianz.falscher-mittelwert", { tag: "x̄ statt μ" }),
      ],
    }))],
    `Jetzt mit P: Welches Produkt gehört für ${xs[0]} € (P = ${qText(p[0], "dec")}) zu μ?`, `μ = ${qText(mu, "dec")} €, V(X) = ${qText(V, "dec")} €².`,
    [wl("Erwartungswert μ", "Die Werte x mit den Wahrscheinlichkeiten P gewichten.", eWorked(dp, { unit: "€", sty: "dec", meanName: "\\mu" })),
      wl("Varianz V(X)", "Abstände zu μ quadrieren und mit P gewichten.", vWorked(dp, { unit: "€", sty: "dec" }, mu))]),
    hintRetry: `Der Beitrag der Zeile ${xs[i0]} € ist ${xs[i0]} · ${qText(p[i0], "dec")} = ${qText(qmul(q(xs[i0]), p[i0]), "dec")} €. Verfahre mit den übrigen Zeilen genauso.`,
  };
  return { context: `rad ${g.game.noun}`, intro, steps: [s1, s2b] };
}

interface Claim { text: string; ok: boolean; why: string }
const CLAIMS: Claim[] = [
  { text: "Der Mittelwert x̄ einer Versuchsreihe ist ein Schätzwert für μ.", ok: true, why: "x̄ liegt meist in der Nähe von μ." },
  { text: "Bei mehr Versuchen liegt x̄ im Allgemeinen näher an μ.", ok: true, why: "Die zufälligen Schwankungen gleichen sich mit der Zeit aus." },
  { text: "Die Standardabweichung s einer Versuchsreihe ist ein Schätzwert für σ.", ok: true, why: "s liegt meist in der Nähe von σ." },
  { text: "Wiederholt man die Versuchsreihe, kann sich x̄ ändern, μ aber nicht.", ok: true, why: "μ gehört zum Modell und hängt nicht vom Zufall ab." },
  { text: "σ wird mit den Wahrscheinlichkeiten der Verteilung berechnet.", ok: true, why: "σ = √V(X), und V(X) gewichtet mit P." },
  { text: "x̄ ist immer genau gleich μ.", ok: false, why: "x̄ schwankt zufällig um μ." },
  { text: "Die Standardabweichung s ist immer genau gleich σ.", ok: false, why: "s schwankt zufällig um σ." },
  { text: "s kann nie kleiner als σ sein.", ok: false, why: "s kann größer oder kleiner als σ sein." },
  { text: "μ ändert sich bei jeder neuen Versuchsreihe.", ok: false, why: "μ gehört zum Modell und bleibt gleich." },
  { text: "Bei sehr vielen Versuchen ist x̄ garantiert genau μ.", ok: false, why: "x̄ kommt μ nur näher, trifft es aber nicht garantiert." },
  { text: "Die Varianz s² einer Versuchsreihe wird mit den Wahrscheinlichkeiten P berechnet.", ok: false, why: "s² nutzt die relativen Häufigkeiten h der Versuchsreihe." },
];

function hwL3(rng: Rng): Draft {
  const ok = CLAIMS.filter((c) => c.ok), bad = CLAIMS.filter((c) => !c.ok);
  const o = (c: Claim): Opt => ({ text: c.text, message: c.ok ? "Diese Aussage stimmt. Mehr noch: " + c.why : "Das stimmt nicht: " + c.why, why: c.why });
  const multi = retry(() => mcqMulti(rng, ok.map(o), bad.map(o), 4, 1, 3));
  const rightTexts = multi.answer.map((i) => multi.options[i]);
  const s1 = step("Welche Aussagen stimmen? Wähle alle richtigen aus.", [multi],
    "Welche Aussage beschreibt eine Beobachtung aus der Versuchsreihe, welche eine feste Eigenschaft des Modells?",
    `Richtig: ${rightTexts.join(" ")}`,
    multi.options.map((opt) => { const c = CLAIMS.find((x) => x.text === opt)!; return wl(c.ok ? "stimmt" : "stimmt nicht", `${opt} ${c.why}`); }));
  // Zwei Reihen mit verschieden vielen Versuchen
  const [a, b] = pick(rng, [[10, 1000], [20, 500], [30, 3000], [50, 5000], [25, 400], [100, 2000]]);
  const bigFirst = coin(rng);
  const nA = bigFirst ? b : a, nB = bigFirst ? a : b;
  const ctxPool = [["Würfe mit einem Glücksrad", "Gruppe"], ["Spielrunden", "Gruppe"], ["Drehungen", "Gruppe"]];
  const [what] = pick(rng, ctxPool);
  const s2 = step(`Gruppe A macht ${nA} ${what}, Gruppe B macht ${nB}. Beide berechnen den Mittelwert x̄ ihrer Gewinne. Wessen Mittelwert ist im Allgemeinen die bessere Prognose für μ?`,
    [mcq(rng, bigFirst ? "Der von Gruppe A" : "Der von Gruppe B", [bigFirst ? "Der von Gruppe B" : "Der von Gruppe A", "Beide gleich gut", "Das lässt sich nicht sagen"], 4)],
    `Vergleiche ${nA} und ${nB} Versuche: Bei welcher Gruppe mittelt sich der Zufall stärker weg?`, `Die Gruppe mit ${Math.max(nA, nB)} Versuchen liegt im Allgemeinen näher an μ.`,
    [wl("Mehr Versuche", `Die Gruppe mit ${Math.max(nA, nB)} statt ${Math.min(nA, nB)} Versuchen mittelt mehr Zufall weg: x̄ schwankt weniger um μ.`)]);
  return { context: "aussagen", steps: [s1, s2] };
}

const hwBlock = (level: Level, rng: Rng): Draft => (level === 1 ? hwL1(rng) : level === 2 ? hwL2(rng) : hwL3(rng));

// ===========================================================================
// varianz-berechnen

function perfectSquare(n: number): boolean { const r = Math.round(Math.sqrt(n)); return r * r === n; }

/** größter Teiler a ≥ 1 mit a² | n */
function squareDivisor(n: number): number {
  let a = 1;
  for (let f = 2; f * f <= n; f++) while (n % (f * f) === 0) { n /= f * f; a *= f; }
  return a;
}

/** hintRetry für den σ-Schritt: erst den Nenner auf eine Quadratzahl bringen, sonst den Zähler zerlegen */
export function sigmaRetryHint(v: Q, frac: boolean): string {
  const den = v[1];
  const denRest = den / squareDivisor(den) ** 2;
  if (frac && denRest !== 1) {
    return `Der Nenner ${den} ist keine Quadratzahl. Erweitere ${qText(v, "frac")} mit ${denRest}, das ergibt ${v[0] * denRest}/${den * denRest}.`;
  }
  const a = squareDivisor(v[0]);
  if (a > 1) return `${frac ? "Zerlege den Zähler" : "Zerlege"} ${v[0]} in ${a * a} · ${v[0] / (a * a)}. Welche Wurzel hat ${a * a}?`;
  return frac
    ? `Der Zähler ${v[0]} hat außer 1 keinen Quadratteiler; nur der Nenner ${den} ist eine Quadratzahl.`
    : `Hat ${v[0]} außer 1 noch einen Quadratteiler? Wenn nicht, bleibt die Wurzel stehen.`;
}

/** Stufe 1: drei Werte, P in Vierteln, μ und V ganzzahlig */
function vbL1(rng: Rng): Draft {
  const { d, mu, V } = retry(() => {
    const perm = pick(rng, [[1, 2, 1], [2, 1, 1], [1, 1, 2], [1, 2, 1]]);
    const xs = sample(rng, Array.from({ length: 17 }, (_, i) => i), 3).sort((a, b) => a - b);
    const dd = distOf(xs, perm);
    const m = distE(dd), v = distV(dd, m);
    if (m[1] !== 1 || v[1] !== 1 || v[0] < 2 || v[0] > 90 || perfectSquare(v[0])) return null;
    return { d: dd, mu: m, V: v };
  });
  return varianzKette(rng, d, mu, V, { level: 1 });
}

function vbL2(rng: Rng): Draft {
  const { d, mu, V } = retry(() => {
    const xs = sample(rng, Array.from({ length: 9 }, (_, i) => (i - 4) * 5), 4).sort((a, b) => a - b);
    const cnt = [randInt(rng, 1, 5), randInt(rng, 1, 5), randInt(rng, 1, 5)];
    const last = 10 - cnt[0] - cnt[1] - cnt[2];
    if (last < 1 || last > 6) return null;
    const dd = distOf(xs, [...cnt, last]);
    const m = distE(dd), v = distV(dd, m);
    if (m[1] !== 1 || v[1] !== 1 || perfectSquare(v[0]) || v[0] > 200) return null;
    return { d: dd, mu: m, V: v };
  });
  return varianzKette(rng, d, mu, V, { level: 2, unit: "€" });
}

function vbL3(rng: Rng): Draft {
  const { d, mu, V } = retry(() => {
    const k = pick(rng, [3, 4]);
    const dens = pick(rng, [8, 12, 12, 8]);
    const xs = sample(rng, Array.from({ length: 11 }, (_, i) => i - 4), k).sort((a, b) => a - b);
    const cnt: number[] = [];
    let rest = dens;
    for (let i = 0; i < k - 1; i++) { const c = randInt(rng, 1, Math.max(1, rest - (k - 1 - i))); cnt.push(c); rest -= c; }
    if (rest < 1) return null;
    const dd = distOf(xs, [...cnt, rest], dens);
    const m = distE(dd), v = distV(dd, m);
    if (m[1] === 1 || v[1] > 48 || v[1] === 1 || v[0] * v[1] > 400) return null;
    if (sigmaOf(v).rational) return null;
    if (dd.ps.some((p) => p[1] > 12)) return null;
    return { d: dd, mu: m, V: v };
  });
  return varianzKette(rng, d, mu, V, { level: 3, unit: "€" });
}

/** Kette μ → (x−μ)² → V → σ (Stufe 1 und 2 Dezimalfelder bzw. ganze Zahlen, Stufe 3 Bruchfelder) */
function varianzKette(rng: Rng, d: Dist, mu: Q, V: Q, o: { level: Level; unit?: string }): Draft {
  const { level, unit } = o;
  const sty = level === 3 ? "frac" : "dec";
  const wo = { name: unit ? "G" : "X", unit, sty } as const;
  const g = unit ? gameLine(rng) : null;
  const sqs = distSq(d, mu);
  const nm = unit ? "G" : "X";
  const sg = sigmaOf(V);
  const intro: Content[] = [text(unit
    ? `${g!.line} Die Zufallsgröße G gibt den Gewinn in € an.`
    : "Eine Zufallsgröße X hat die folgende Wahrscheinlichkeitsverteilung.")];
  const frac = level === 3;
  const pCell = (i: number): Inline[] => [frac ? pcell(d.ps[i], "frac") : pcell(d.ps[i], "auto")];
  // Fehlerwerte
  const plain = q(d.xs.reduce((a, b) => a + b, 0), d.xs.length);
  const i0 = Math.max(0, d.xs.findIndex((x) => x !== 0));
  const muMis: Mistake[] = qeq(plain, mu) ? [] : [mq(plain, "Jeder Wert zählt so oft, wie er wahrscheinlich ist: gewichte mit den Wahrscheinlichkeiten.", "Du hast den gewöhnlichen Mittelwert der Werte gebildet.", "erwwert.ungewichtet", { tag: "nicht gewichtet" })];
  const s1 = { ...step(`Berechne den Erwartungswert ${nm === "G" ? "μ = E(G)" : "μ = E(X)"}.`,
    [tabH(d, pCell, { xHead: unit ? "g in €" : "x", pHead: "P" }), frac ? text("$\\mu=$", fgq(mu, fh([plain, "Jeder Wert zählt so oft, wie er wahrscheinlich ist: gewichte mit den Wahrscheinlichkeiten."]), { signed: true })) : text("$\\mu=$", ngq(mu, { unit, mistakes: muMis }))],
    `Welches Produkt aus Wert und Wahrscheinlichkeit gehört zur Zeile ${nText(d.xs[0])}?`, `μ = ${qText(mu, sty)}${unit ? " €" : ""}.`,
    [wl("Erwartungswert", "Werte mit Wahrscheinlichkeiten gewichten und addieren.", eWorked(d, { ...wo, meanName: "\\mu" }))]),
    hintRetry: `Der Beitrag der Zeile ${nText(d.xs[i0])}${unit ? " €" : ""} ist das Produkt aus ${nText(d.xs[i0])}${unit ? " €" : ""} und ${qText(d.ps[i0], sty)}. Addiere die Beiträge aller Zeilen.`,
  };
  // Tabelle der Abstandsquadrate
  const sqGap = (i: number): Inline => {
    const x = d.xs[i];
    const diff = qsub(q(x), mu);
    const own = frac
      ? fgq(sqs[i], fh([diff, "Quadriere: Der Abstand zu μ wird mit sich selbst multipliziert."], ...(qeq(qsq(q(x)), sqs[i]) ? [] : [[qsq(q(x)), "Zieh μ zuerst ab, dann quadriere."] as [Q, string]])))
      : ngq(sqs[i], { mistakes: [
        ...(qeq(diff, sqs[i]) ? [] : [mq(diff, "Quadriere: Der Abstand zu μ wird mit sich selbst multipliziert.", "Du hast nur die Differenz x − μ eingetragen.", "varianz.nicht-quadriert", { tag: "nicht quadriert" })]),
        ...(qeq(qsq(q(x)), sqs[i]) ? [] : [mq(qsq(q(x)), "Zieh μ zuerst ab, dann quadriere.", "Du hast x quadriert, ohne μ abzuziehen.", "varianz.mu-vergessen", { tag: "μ nicht abgezogen" })]),
      ] });
    return own as Inline;
  };
  const xLabel = (i: number): Inline[] => [nText(d.xs[i])];
  const sqTable = tabV([unit ? "g in €" : "x", "P", unit ? "(g − μ)²" : "(x − μ)²"], d.xs.map((_, i) => [xLabel(i), pCell(i), [sqGap(i)]]));
  const s2 = { ...step("Berechne zu jedem Wert den quadrierten Abstand zu μ.", [sqTable],
    `Nimm die Zeile ${nText(d.xs[0])}: Wie weit liegt dieser Wert von μ entfernt?`, `Quadrate: ${sqs.map((s) => qText(s, sty)).join("; ")}${unit ? "" : ""}.`,
    d.xs.map((x, i) => wl(`Wert ${nText(x)}${unit ? " €" : ""}`, "Abstand zu μ, dann quadrieren.", `\\left(${withU(nTex(x), unit)}${qzero(mu) ? "" : (mu[0] > 0 ? "-" : "+") + withU(qTex(q(Math.abs(mu[0]), mu[1]), sty), unit)}\\right)^{2}=${withU(qTex(sqs[i], sty), unit ? "€²" : undefined)}`))),
    hintRetry: `Der Abstand der Zeile ${nText(d.xs[0])}${unit ? " €" : ""} zu μ ist ${nText(d.xs[0])} − (${qText(mu, sty)}) = ${qText(qsub(q(d.xs[0]), mu), sty)}. In der Spalte (x − μ)² steht deshalb eine positive Zahl.`,
  };
  const prodMis: Mistake[] = [];
  const sumSq = qadd(q(0), sqs.reduce((a, b) => qadd(a, b), q(0)));
  if (!qeq(sumSq, V)) prodMis.push(mq(sumSq, "Jedes Quadrat zählt so oft, wie sein Wert wahrscheinlich ist: gewichte mit P.", "Du hast die Quadrate ohne ihre Wahrscheinlichkeiten addiert.", "varianz.nicht-gewichtet", { tag: "nicht gewichtet" }));
  if (!qeq(mu, V)) prodMis.push(mq(mu, "Das ist μ. Gesucht ist die Varianz V(X): die gewichtete Summe der Abstandsquadrate.", "Du hast μ statt V eingetragen.", "varianz.mu-statt-v", { tag: "μ statt V" }));
  const s3 = { ...step(`Berechne die Varianz ${nm === "G" ? "V(G)" : "V(X)"}.`,
    [tabV([unit ? "g in €" : "x", "P", unit ? "(g − μ)²" : "(x − μ)²"], d.xs.map((_, i) => [xLabel(i), pCell(i), [fq2(sqs[i], frac)]])),
      frac ? text("$V=$", fgq(V, fh(...(prodMis.length ? ([[sumSq, "Jedes Quadrat zählt so oft, wie sein Wert wahrscheinlich ist: gewichte mit P."]] as [Q, string][]) : [])))) : text("$V=$", ngq(V, { unit: unit ? "€²" : undefined, mistakes: prodMis }))],
    `Das Quadrat zur Zeile ${nText(d.xs[0])}: Mit welcher Wahrscheinlichkeit zählt es?`, `V = ${qText(V, sty)}${unit ? " €²" : ""}.`,
    [wl("Varianz", "Quadrierte Abstände mit P gewichten und addieren.", vWorked(d, { ...wo }, mu))]),
    hintRetry: `Die Zeile ${nText(d.xs[0])}${unit ? " €" : ""} trägt ${qText(sqs[0], sty)} · ${qText(d.ps[0], sty)} = ${qText(qmul(sqs[0], d.ps[0]), sty)}. Addiere die gewichteten Quadrate aller Zeilen.`,
  };
  const kind: "root" | "rootfrac" = frac ? "rootfrac" : "root";
  const sigTexLine = sWorked(V, wo, level === 1 ? undefined : 2);
  const s4 = { ...step("Berechne die Standardabweichung σ exakt (Wurzel so weit wie möglich vereinfachen).",
    [sigmaMath("\\sigma=\\sqrt{V}", V, kind, unit)],
    `V = ${qText(V, sty)}: Erweitere den Bruch, bis der Nenner eine Quadratzahl ist. Was bleibt unter der Wurzel?`, `σ = ${sigText(sg)}${unit ? " " + unit : ""}`,
    [wl("Standardabweichung", "σ ist die Wurzel aus der Varianz; ein Faktor, der eine Quadratzahl ist, kommt vor die Wurzel.", sigTexLine)]),
    hintRetry: sigmaRetryHint(V, frac),
  };
  const steps: ReturnType<typeof step>[] = [s1, s2, s3, s4];
  if (level >= 2 && !sg.rational) {
    const digits = level === 2 ? 1 : 2;
    steps.push(step(`Gib σ als Dezimalzahl an (auf ${digits === 1 ? "Zehntel" : "Hundertstel"} gerundet).`,
      [text("$\\sigma\\approx$", ng(sg.val, { unit, round: digits, width: 5, mistakes: [mq(V, "Das ist V (in €²). σ ist die Wurzel daraus.", "Du hast die Varianz statt der Standardabweichung eingetragen.", "varianz.v-statt-sigma", { tag: "V statt σ" })] }))],
      "Wie viele Stellen nach dem Komma verlangt die Aufgabe? Runde dein exaktes σ darauf.", `σ ≈ ${nText(roundTo(sg.val, digits))}${unit ? " " + unit : ""}.`,
      [wl("Näherung", `Auf ${digits === 1 ? "Zehntel" : "Hundertstel"} gerundet.`, sWorked(V, wo, digits))]));
  }
  return { context: `varianz ${unit ? "spiel" : "x"} L${level}`, intro, steps };
}
const fq2 = (a: Q, frac: boolean): Inline => (frac ? pcell(a, "frac") : qText(a));

const vbBlock = (level: Level, rng: Rng): Draft => (level === 1 ? vbL1(rng) : level === 2 ? vbL2(rng) : vbL3(rng));

// ===========================================================================
// varianz-deuten

interface UCtx { sym: string; unit: string; what: string; article: "der" | "die" | "das" }
const UCTX: UCtx[] = [
  { sym: "G", unit: "€", what: "Gewinn bei einem Spiel", article: "der" },
  { sym: "W", unit: "min", what: "Wartezeit an einer Haltestelle", article: "die" },
  { sym: "M", unit: "kg", what: "Masse eines Pakets", article: "die" },
  { sym: "L", unit: "mm", what: "Länge einer produzierten Schraube", article: "die" },
  { sym: "D", unit: "min", what: "Dauer eines Telefonats", article: "die" },
  { sym: "T", unit: "s", what: "Ladezeit einer Seite", article: "die" },
];

const sqU = (u: string) => (u.endsWith("²") ? u : u + "²");

function vdL1(rng: Rng): Draft {
  const c = pick(rng, UCTX);
  const typ = pick(rng, ["einheit", "einheit", "einheit", "null"] as const);
  if (typ === "null") {
    const intro: Content[] = [text(`Für ${c.article === "der" ? "den" : c.article === "die" ? "die" : "das"} ${c.what} (${c.sym}, in ${c.unit}) gilt: Die Varianz ist V(${c.sym}) = 0.`)];
    const opts = mcq(rng, `${c.sym} nimmt immer denselben Wert an.`, [`${c.sym} ist immer 0 ${c.unit}.`, `${c.sym} nimmt genau zwei Werte an.`, `Der Erwartungswert ${c.sym === "G" ? "von G" : "von " + c.sym} ist 0.`], 4);
    const s1 = step("Was bedeutet V = 0 für die Zufallsgröße?", [opts],
      "Die Varianz ist die gewichtete Summe der quadrierten Abstände zu μ. Wann ist so eine Summe 0?", "Alle Abstände zu μ sind 0: Es gibt nur einen Wert.",
      [wl("Varianz null", "Jedes Quadrat (x − μ)² ist größer oder gleich 0. Die Summe ist nur 0, wenn jeder Summand 0 ist.", tex`V=\sum\left(x_i-\mu\right)^{2}\cdot P(X=x_i)=0\;\Rightarrow\;x_i=\mu`)]);
    const s2 = step("Wie groß ist die Standardabweichung?", [text(`$\\sigma=$`, ng(0, { unit: c.unit }))],
      "σ ist die Wurzel aus V.", "σ = 0.", [wl("Standardabweichung", "Die Wurzel aus 0 ist 0.", tex`\sigma=\sqrt{0\,${utex(sqU(c.unit))}}=0\,${utex(c.unit)}`)]);
    return { context: `null ${c.sym}`, intro, steps: [s1, s2] };
  }
  const k = randInt(rng, 2, 14);
  const intro: Content[] = [text(`Für ${c.article === "der" ? "den" : c.article === "die" ? "die" : "das"} ${c.what} (${c.sym}, in ${c.unit}) wurde die Varianz V(${c.sym}) = ${k * k} ${sqU(c.unit)} berechnet.`)];
  const s1 = step(`Welche Einheit hat die Standardabweichung σ?`, [mcq(rng, { text: `die Einheit ${c.unit}` }, [
    { text: `die Einheit ${sqU(c.unit)}`, message: `${sqU(c.unit)} ist die Einheit der Varianz. σ ist die Wurzel daraus.`, why: "Du hast die Einheit der Varianz genannt.", tag: "Einheit von V" },
    { text: `die Einheit 1/${c.unit}`, message: "Die Standardabweichung hat dieselbe Einheit wie die Zufallsgröße selbst.", tag: "Kehrwert" },
    { text: "keine Einheit", message: "σ misst die Streuung in der Einheit der Zufallsgröße.", tag: "ohne Einheit" },
  ], 4)],
    `V(${c.sym}) hat die Einheit ${sqU(c.unit)}. Welche Einheit bleibt dann für σ = √V?`, `σ hat die Einheit ${c.unit}.`,
    [wl("Einheiten", `V entsteht aus Quadraten der Abstände (in ${c.unit}), also in ${sqU(c.unit)}. Die Wurzel zieht die Einheit mit.`, tex`\sigma=\sqrt{${k * k}\,${utex(sqU(c.unit))}}=${k}\,${utex(c.unit)}`)]);
  const s2 = step("Berechne σ.", [text("$\\sigma=$", ng(k, { unit: c.unit, mistakes: [mk(k * k, `Das ist V (in ${sqU(c.unit)}). σ ist die Wurzel daraus.`, "Du hast die Varianz statt der Standardabweichung eingetragen.", "varianz.v-statt-sigma", { tag: "V statt σ" })] }))],
    `V(${c.sym}) = ${k * k} ${sqU(c.unit)}. Welche Zahl ergibt sich als Wurzel?`, `σ = ${k} ${c.unit}.`, [wl("Standardabweichung", "Wurzel aus der Varianz, mit Einheit.", tex`\sigma=\sqrt{V(${c.sym})}=\sqrt{${k * k}\,${utex(sqU(c.unit))}}=${k}\,${utex(c.unit)}`)]);
  return { context: `einheit ${c.sym}`, intro, steps: [s1, s2] };
}

/** symmetrische Dreipunktverteilung μ−a, μ, μ+a mit äußerem Gewicht p */
function sym3(mu: number, a: number, p: Q): Dist {
  const mid = qsub(q(1), qmul(q(2), p));
  return qzero(mid) ? { xs: [mu - a, mu + a], ps: [p, p] } : { xs: [mu - a, mu, mu + a], ps: [p, mid, p] };
}

/** Säulendiagramm als Koordinatensystem mit μ-Marke (nur Anzeige) */
export function distCoord(d: Dist, mu: Q, win: { xMin: number; xMax: number; yMax: number }): Content {
  return {
    t: "coord", xMin: win.xMin, xMax: win.xMax, yMin: 0, yMax: win.yMax, xStep: 1, yStep: 0.2, xLabelEvery: 1, yLabelEvery: 0.2, xLabel: "Wert", yLabel: "Wahrscheinlichkeit",
    polygons: d.xs.map((x, i) => ({ points: [[x - 0.4, 0], [x - 0.4, qv(d.ps[i])], [x + 0.4, qv(d.ps[i])], [x + 0.4, 0]] as [number, number][] })),
    vlines: [{ x: qv(mu), label: "μ", color: "coral", solid: true }],
  };
}

function vdL2(rng: Rng): Draft {
  const { dA, dB, mu } = retry(() => {
    const m = randInt(rng, 3, 8);
    const a1 = pick(rng, [1, 1, 2]), a2 = pick(rng, [1, 2, 2]);
    const p1 = pick(rng, [q(1, 10), q(1, 5), q(1, 4), q(3, 10), q(2, 5), q(1, 2)]), p2 = pick(rng, [q(1, 10), q(1, 5), q(1, 4), q(3, 10), q(2, 5), q(1, 2)]);
    const A = sym3(m, a1, p1), B = sym3(m, a2, p2);
    const vA = distV(A), vB = distV(B);
    const ratio = qv(vA) / qv(vB);
    if (ratio > 0.67 && ratio < 1.5) return null;
    if (qv(vA) > 4 || qv(vB) > 4) return null;
    if (A.xs.length === 2 && B.xs.length === 2 && coin(rng, 0.5)) return null;
    return { dA: A, dB: B, mu: q(m) };
  });
  const vA = distV(dA), vB = distV(dB);
  const aWins = qcmp(vA, vB) > 0;
  const win = { xMin: Math.min(...dA.xs, ...dB.xs) - 1, xMax: Math.max(...dA.xs, ...dB.xs) + 1, yMax: Math.round(100 * Math.max(0.6, Math.ceil(Math.max(...[...dA.ps, ...dB.ps].map(qv)) / 0.2 - 1e-9) * 0.2 + (Math.max(...[...dA.ps, ...dB.ps].map(qv)) % 0.2 < 1e-9 ? 0.2 : 0))) / 100 };
  const intro: Content[] = [text("Zwei Zufallsgrößen X und Y haben denselben Erwartungswert μ (rote Linie). Die Diagramme zeigen ihre Verteilungen."), text("**Diagramm von X**"), distCoord(dA, mu, win), text("**Diagramm von Y**"), distCoord(dB, mu, win)];
  const s1 = step("Welche der beiden Zufallsgrößen streut stärker um μ? Entscheide am Diagramm.",
    [mcq(rng, aWins ? "X" : "Y", [aWins ? "Y" : "X", "Beide streuen gleich stark."], 3)],
    `Nimm die äußerste linke Säule: Wie weit liegt sie von μ = ${qText(mu)} entfernt, und wie hoch ist sie?`, `${aWins ? "X" : "Y"} hat mehr Gewicht weit weg von μ.`,
    [wl("Streuung", "Je größer die Abstände zu μ und je mehr Wahrscheinlichkeit weit außen, desto größer die Varianz.")]);
  const tabOf = (d: Dist) => tabH(d, (i) => [pcell(d.ps[i], "frac")], { xHead: "x", pHead: "P" });
  const vMis = (d: Dist, v: Q): Mistake[] => {
    const un = qsum2(distSq(d, mu));
    return [mq(un, "Jedes Quadrat wird mit seiner Wahrscheinlichkeit gewichtet; die mittlere Säule trägt mit (μ − μ)² = 0 nichts bei.", "Du hast die Quadrate der Abstände ohne ihre Wahrscheinlichkeiten addiert.", "varianz.nicht-gewichtet", { tag: "nicht gewichtet" })].filter((x) => x.value !== qv(v));
  };
  const s2 = { ...step("Bestätige durch Rechnung: Berechne V(X) und V(Y).",
    [text("**Verteilung von X**"), tabOf(dA), text("**Verteilung von Y**"), tabOf(dB), text("$V(X)=$", ngq(vA, { mistakes: vMis(dA, vA) }), "$\\quad V(Y)=$", ngq(vB, { mistakes: vMis(dB, vB) }))],
    `Nimm den äußeren Wert ${dA.xs[0]}: Wie groß ist sein Abstand zu μ?`, `V(X) = ${qText(vA, "dec")}, V(Y) = ${qText(vB, "dec")}.`,
    [wl("Varianz von X", "Abstände zu μ quadrieren, mit P gewichten, addieren.", vWorked(dA, { name: "X", sty: "dec" }, mu)), wl("Varianz von Y", "Dieselbe Rechnung für Y.", vWorked(dB, { name: "Y", sty: "dec" }, mu))]),
    hintRetry: `Der Abstand des äußeren Werts ${dA.xs[0]} zu μ ist ${dA.xs[0]} − (${qText(mu)}) = ${qText(qsub(q(dA.xs[0]), mu), "dec")}. Quadriere ihn und gewichte mit seiner Wahrscheinlichkeit.`,
  };
  return { context: "streuung diagramm", intro, steps: [s1, s2] };
}
const qsum2 = (xs: Q[]): Q => xs.reduce((a, b) => qadd(a, b), q(0));

function vdL3(rng: Rng): Draft {
  const { a, b, c, p, dA, dB } = retry(() => {
    const aa = randInt(rng, 1, 4);
    const pc = pick(rng, [[q(1, 4), 3], [q(1, 5), 4], [q(1, 3), 2], [q(1, 10), 9]] as [Q, number][]);
    const bb = randInt(rng, 1, 3);
    const cc = pc[1] * bb;
    const A: Dist = { xs: [-aa, aa], ps: [q(1, 2), q(1, 2)] };
    const B: Dist = { xs: [-bb, cc], ps: [qsub(q(1), pc[0]), pc[0]] };
    if (!qzero(distE(B)) || perfectSquare(bb * cc) || qeq(distV(A), distV(B))) return null;
    if (cc > 12) return null;
    return { a: aa, b: bb, c: cc, p: pc[0], dA: A, dB: B };
  });
  const vB = distV(dB), sB = Math.sqrt(qv(vB));
  const bHigher = qcmp(vB, distV(dA)) > 0;
  void p;
  const intro: Content[] = [text(`Zwei Spiele haben denselben Erwartungswert E(G) = 0 €. Spiel A: Man gewinnt oder verliert mit gleicher Wahrscheinlichkeit ${a} €. Spiel B: Man verliert ${b} € mit der Wahrscheinlichkeit ${qText(qsub(q(1), p), "frac")} und gewinnt ${c} € mit der Wahrscheinlichkeit ${qText(p, "frac")}.`)];
  const s1 = { ...step("Berechne die Standardabweichung σ von Spiel B (auf Zehntel gerundet).",
    [text("$\\sigma_B=$", ng(sB, { unit: "€", round: 1, mistakes: [mq(vB, "Das ist die Varianz V (in €²). σ ist die Wurzel daraus.", "Du hast die Varianz statt der Standardabweichung eingetragen.", "varianz.v-statt-sigma", { tag: "V statt σ" })] }))],
    `Welchen Abstand haben die Werte ${-b} € und ${c} € zu μ = 0 €?`, `σ_B ≈ ${nText(roundTo(sB, 1))} €.`,
    [wl("Varianz", "μ ist 0 €: Die Abstände zu μ sind die Gewinne selbst.", vWorked(dB, { name: "B", unit: "€", sty: "frac", varName: "V(B)" }, q(0))), wl("Standardabweichung", "Wurzel ziehen, dann auf Zehntel runden.", sWorked(vB, { name: "B", unit: "€", sty: "frac" }, 1))]),
    hintRetry: `Die Abstände von ${nText(-b)} € und ${nText(c)} € zu 0 € sind ${nText(b)} € und ${nText(c)} €. Quadriere sie und gewichte mit den Wahrscheinlichkeiten.`,
  };
  const sA = a;
  const pool: { text: string; ok: boolean; msg: string }[] = [
    { text: "Im Mittel ist der Gewinn pro Spiel bei A und B gleich.", ok: true, msg: "Beide Erwartungswerte sind 0 €." },
    { text: "Auf lange Sicht gewinnt man bei A mehr als bei B.", ok: false, msg: "Beide Spiele haben denselben Erwartungswert." },
    { text: "Die Gewinne von B schwanken stärker als die von A.", ok: bHigher, msg: bHigher ? `σ_B ≈ ${nText(roundTo(sB, 1))} € ist größer als σ_A = ${sA} €.` : `σ_B ≈ ${nText(roundTo(sB, 1))} € ist kleiner als σ_A = ${sA} €.` },
    { text: "Die Gewinne von A schwanken stärker als die von B.", ok: !bHigher, msg: bHigher ? `σ_A = ${sA} € ist kleiner als σ_B ≈ ${nText(roundTo(sB, 1))} €.` : `σ_A = ${sA} € ist größer als σ_B ≈ ${nText(roundTo(sB, 1))} €.` },
    { text: "Bei B verliert man in den meisten Spielen.", ok: qcmp(qsub(q(1), p), q(1, 2)) > 0, msg: `Die Verlustwahrscheinlichkeit bei B ist ${qText(qsub(q(1), p), "frac")}.` },
    { text: "Bei A verliert man in der Hälfte der Spiele.", ok: true, msg: "Verlust und Gewinn haben bei A je die Wahrscheinlichkeit 1/2." },
    { text: `Bei B ist ein größerer einzelner Gewinn möglich als bei A.`, ok: c > a, msg: `Bei B beträgt der größte Gewinn ${c} €, bei A ${a} €.` },
    { text: "Beide Spiele haben dieselbe Standardabweichung.", ok: false, msg: "Die Standardabweichungen sind verschieden." },
    { text: "Bei A sind Verlust und Gewinn gleich groß.", ok: true, msg: "A: −" + a + " € und +" + a + " €." },
  ];
  const rights = pool.filter((x) => x.ok), wrongs = pool.filter((x) => !x.ok);
  const toOpt = (x: (typeof pool)[number]): Opt => ({ text: x.text, message: x.ok ? undefined : x.msg + " Die Aussage stimmt also nicht." });
  const multi = retry(() => mcqMulti(rng, rights.map(toOpt), wrongs.map(toOpt), 4, 1, 3));
  void b;
  const s2 = step("Welche Aussagen über die beiden Spiele stimmen? Wähle alle richtigen aus.", [multi],
    `Beide haben E(G) = 0 €. Vergleiche die möglichen Gewinne ${a} €, ${-b} € und ${c} €.`, "Vergleiche E(G), σ und die Gewinne einzeln.",
    multi.options.map((o) => { const x = pool.find((y) => y.text === o)!; return wl(x.ok ? "stimmt" : "stimmt nicht", `${x.text} ${x.msg}`); }));
  return { context: "spiele vergleichen", intro, steps: [s1, s2] };
}

const vdBlock = (level: Level, rng: Rng): Draft => (level === 1 ? vdL1(rng) : level === 2 ? vdL2(rng) : vdL3(rng));

export const k8bVar1: BlockDef[] = [
  { id: "varianz-haeufigkeit-wahrscheinlichkeit", levels: ALL, generate: hwBlock },
  { id: "varianz-berechnen", levels: ALL, generate: vbBlock },
  { id: "varianz-deuten", levels: ALL, generate: vdBlock },
];
