// Jahrgang 12/13 · Kapitel 8.6 (Teil C, 4): simul-kenngroessen, simul-ergebnisse-beurteilen.
// Siehe scratchpad q/DESIGN-KAP8.md (8.6). Listen kommen aus dem Seed, eigene Simulationen werden mit Toleranzband (NumberGap.accept) geprüft.

import type { Content, Inline, Rng } from "../types";
import { blk, dist, E, V, sigma, binomDist, tabH, eurTex, type Dist } from "./util-k12-k8";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
/** Folgeschritt ohne erneutes Rad und Tabelle (stehen in Schritt 1): der Knoten zählt wie [...intro, node] (Fingerabdruck unverändert) */
const afterIntro = <T extends Content>(intro: Content[], node: T): T => keyLike(node, [...intro, node]);
import {
  type Draft, type MOpt,
  between, choiceOpts, dText, nf, pick, pm, randInt, rat, rText, rTex, rVal, shuffle, step, text, until, wl, sample, range,
} from "./util-k12-k8c";

const grp = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const num2 = (v: number): string => (Math.round(v * 100) / 100).toFixed(2).replace(".", ",");
const dTex2 = (v: number): string => num2(v).replace(",", "{,}");
const fx = (v: number, dec: number): string => (Math.round(v * 10 ** dec) / 10 ** dec).toFixed(dec).replace(".", "{,}");
const r2 = (v: number): number => Math.round(v * 100) / 100;
/** vierter zentraler Moment μ₄ = Σ (x − μ)⁴ P(x) */
const mu4 = (d: Dist): number => { const mu = rVal(E(d)); return d.xs.reduce((a, x, i) => a + (x - mu) ** 4 * rVal(d.ps[i]), 0); };
/** Band für den Mittelwert aus n Werten: μ ± 4σ/√n, nach außen auf Hundertstel */
function meanBand(d: Dist, n: number): { lo: number; hi: number } {
  const mu = rVal(E(d)), se = Math.sqrt(rVal(V(d))) / Math.sqrt(n);
  return { lo: Math.floor((mu - 4 * se) * 100 - 1e-9) / 100, hi: Math.ceil((mu + 4 * se) * 100 + 1e-9) / 100 };
}
/** Band für die Stichproben-Standardabweichung: σ ± 4·se(s), se(s) ≈ √((μ₄ − σ⁴)/n)/(2σ) */
function sdBand(d: Dist, n: number): { lo: number; hi: number } {
  const v = rVal(V(d)), sg = Math.sqrt(v);
  const se = Math.sqrt(Math.max(0, mu4(d) - v * v) / n) / (2 * sg);
  return { lo: Math.max(0, Math.floor((sg - 6 * se) * 100 - 1e-9) / 100), hi: Math.ceil((sg + 6 * se) * 100 + 1e-9) / 100 };
}
/** n Werte aus der Verteilung ziehen (Zufallsgenerator der Aufgabe) */
function draw(rng: Rng, d: Dist, n: number): number[] {
  const cum: number[] = [];
  d.ps.reduce((a, p, i) => { cum[i] = a + rVal(p); return cum[i]; }, 0);
  return Array.from({ length: n }, () => { const u = rng(); const i = cum.findIndex((c) => u < c); return d.xs[i < 0 ? d.xs.length - 1 : i]; });
}
const safe2 = (v: number): boolean => { const s = v * 100; return Math.abs(s - Math.floor(s) - 0.5) > 1e-6; };

/** Rad mit drei Gewinnen (ganze €) und Anteilen c/20 */
function wheel(rng: Rng): Dist {
  const t = until(() => {
    const xs = [...sample(rng, range(0, 9), 3)].sort((a, b) => a - b);
    const c1 = randInt(rng, 3, 12), c2 = randInt(rng, 3, 14);
    return { xs, cs: [c1, c2, 20 - c1 - c2] };
  }, (u) => u.cs[2] >= 3 && u.xs[2] - u.xs[0] >= 3 && new Set(u.cs).size >= 2 && safe2(Math.sqrt(rVal(V(dist(u.xs, u.cs.map((c) => rat(c, 20))))))), 20000);
  return dist(t.xs, t.cs.map((c) => rat(c, 20)));
}
const euro = (x: number): string => `${x} €`;
const wheelTable = (d: Dist): Content => tabH(d, { xHead: "Gewinn", pHead: "P", xCells: d.xs.map((x) => [euro(x)]) });
/** Glücksrad zur Tabelle: Sektoren so groß wie die Wahrscheinlichkeiten, Gewinne an den Feldern (zählt nicht zum Fingerabdruck) */
const wheelPic = (d: Dist): Content => keyless({ t: "wheel", pointer: true, sectors: d.xs.map((x, i) => ({ color: (["green", "yellow", "blue", "coral", "purple"] as const)[i % 5], weight: rVal(d.ps[i]), label: euro(x) })) });
const rangeTxt = (a: number, b: number, unit: string): string => `zwischen ${dText(a)} und ${dText(b)} ${unit}`.trim();

/** Vorab-Einschätzung für einen Mittelwert: genau eine Spanne enthält das Band */
function meanRangeOpts(rng: Rng, mu: number, lo: number, hi: number, unit: string): MOpt[] {
  const g = (v: number): number => Math.round(v * 2) / 2;
  const h = Math.max(0.5, Math.ceil(Math.max(mu - lo, hi - mu) * 2 + 0.4) / 2);
  const a = g(mu - h), b = g(mu + h);
  const w = b - a;
  const cands = [[b + 0.5, b + 0.5 + w], [a - 0.5 - w, a - 0.5], [b + 1 + w, b + 1 + 2 * w], [a - 1 - 2 * w, a - 1 - w]];
  const wrongs = cands.filter(([x, y]) => (mu < x - 0.3 || mu > y + 0.3) && y > x && x >= -0.01);
  return [{ text: rangeTxt(a, b, unit), ok: true }, ...shuffle(rng, wrongs).slice(0, 3).map(([x, y]): MOpt => ({ text: rangeTxt(x, y, unit), ok: false, msg: "Dieser Bereich liegt weit weg von dem, was zu erwarten ist.", why: "Der Mittelwert einer Liste liegt meist in der Nähe von μ.", next: "Berechne zuerst μ aus der Tabelle." }))];
}

// ===========================================================================
// simul-kenngroessen

function kenL1(rng: Rng): Draft {
  const d = wheel(rng);
  const mu = rVal(E(d));
  const muR = E(d);
  const intro: Content[] = [text(`Ein Glücksrad hat drei Felder. G ist der Gewinn bei einer Drehung. Die Tabelle zeigt, mit welcher Wahrscheinlichkeit welcher Gewinn fällt.`), wheelPic(d), wheelTable(d)];
  const mean3 = d.xs.reduce((a, b) => a + b, 0) / 3;
  const terms = d.xs.map((x, i) => `${eurTex(x)}\\cdot ${rTex(d.ps[i], "auto")}`).join("+");
  const s1 = step("Berechne den Erwartungswert μ = E(G).", [...intro, text("μ = ", nf(mu, { unit: "€", decimal: true, money: true, width: 6, mistakes: [pm(mean3, "Die Gewinne treten nicht gleich oft auf: Gewichte sie mit ihren Wahrscheinlichkeiten.", "Du hast die drei Gewinne einfach gemittelt.", "Multipliziere jeden Gewinn mit seiner Wahrscheinlichkeit.")] }))],
    `Die Tabelle zeigt die Gewinne ${d.xs.join(", ")} € mit ihren Wahrscheinlichkeiten. Was ergibt Gewinn mal Wahrscheinlichkeit?`, `μ = ${num2(mu)} €`,
    [wl("Erwartungswert", "Summe der Produkte aus Gewinn und Wahrscheinlichkeit.", `\\mu=E(G)=${terms}=${eurTex(mu)}`)]);
  s1.hintRetry = `Der erste Beitrag ist ${d.xs[0]} € · ${rText(d.ps[0], "frac")}. Addiere die drei Produkte.`;
  const list = until(() => draw(rng, d, 20), (l) => l.reduce((a, b) => a + b, 0) !== 20 * mu && new Set(l).size === 3);
  const S = list.reduce((a, b) => a + b, 0);
  const xbar = S / 20;
  const listTxt = list.join("; ");
  const s2 = step("Berechne den Mittelwert x̄ der Gewinne in dieser Liste.", [afterIntro(intro, text(`Gewinne in 20 Drehungen (in €): ${listTxt}`)), text("x̄ = ", nf(xbar, { unit: "€", decimal: true, money: true, width: 6, mistakes: [pm(S, "Das ist die Summe der Gewinne. Teile durch die Zahl der Drehungen.", "Du hast nicht durch 20 geteilt.", "Der Mittelwert ist die Summe durch die Anzahl."), pm(mu, "Das ist μ aus der Rechnung. Gefragt ist der Mittelwert dieser Liste.", "Du hast den Erwartungswert eingetragen.", "Addiere alle Werte der Liste und teile durch 20.")] }))],
    "In der Liste stehen 20 Gewinne. Wie groß ist ihre Summe?", `x̄ = ${num2(xbar)} €`,
    [wl("Mittelwert", "Summe aller Werte durch die Zahl der Drehungen.", `\\bar{x}=\\frac{${S}\\,€}{20}=${eurTex(xbar)}`)]);
  s2.hintRetry = `Die 20 Werte der Liste ergeben zusammen ${S} €.`;
  const rights = [
    "x̄ gehört zu dieser einen Liste und schwankt; μ ist der Wert, um den x̄ bei vielen Versuchen schwankt.",
    "x̄ beschreibt nur diese 20 Drehungen; μ gehört zur Verteilung und ändert sich nicht.",
    "Eine Liste ist ein Zufallsergebnis; μ ist ein fester Wert der Verteilung.",
  ];
  const wrongs = [
    "Die Liste enthält Zählfehler, denn bei einer richtigen Simulation müssten x̄ und μ gleich sein.",
    "μ ist nur ein ungenauer Näherungswert für x̄ und weicht deshalb immer etwas von ihm ab.",
    "x̄ ist immer größer als μ, weil in der Liste meistens mehr hohe Gewinne vorkommen.",
    "Beim Berechnen von μ wurde vermutlich mit falschen Wahrscheinlichkeiten gearbeitet.",
  ];
  const opts: MOpt[] = [{ text: pick(rng, rights), ok: true }, ...sample(rng, wrongs, 3).map((w): MOpt => ({ text: w, ok: false, msg: "Dass die Werte verschieden sind, ist bei Zufall normal.", why: `x̄ = ${num2(xbar)} €, μ = ${num2(mu)} €.`, next: "Bedenke: Eine Liste ist ein Zufallsergebnis." }))];
  const s3 = step("x̄ und μ sind nicht gleich. Warum?", [afterIntro(intro, choiceOpts(rng, opts))],
    "μ gehört fest zur Verteilung, x̄ kommt aus den 20 Drehungen. Warum streut x̄ um μ?", "x̄ schwankt, μ ist fest.",
    [wl("Deutung", "Der Mittelwert einer Liste ist zufällig; der Erwartungswert gehört zur Verteilung.", `\\bar{x}=${dTex2(xbar)}\\,€\\neq ${dTex2(mu)}\\,€=\\mu`)]);
  s3.hintRetry = `x̄ = ${num2(xbar)} € kommt aus dieser Liste. Wie groß ist μ aus der Verteilung?`;
  void muR;
  return { steps: [s1, s2, s3], context: "ken1" };
}

function kenL2(rng: Rng): Draft {
  const d = wheel(rng);
  const n = pick(rng, [100, 150, 200]);
  const mu = rVal(E(d)), sg = sigma(d);
  const mb = meanBand(d, n), sb = sdBand(d, n);
  const intro: Content[] = [text(`Ein Glücksrad hat drei Felder. G ist der Gewinn bei einer Drehung. Die Tabelle zeigt die Wahrscheinlichkeiten.`), wheelPic(d), wheelTable(d)];
  const sim: Content = text(`Simuliere ${grp(n)} Drehungen des Rades. Berechne aus deiner Liste den Mittelwert x̄ und die Standardabweichung s (Stichprobe).`);
  const s1 = step("Schätze zuerst: In welchem Bereich liegt der Mittelwert x̄ ungefähr?", [...intro, sim, choiceOpts(rng, meanRangeOpts(rng, mu, mb.lo, mb.hi, "€"))],
    `Die Tabelle zeigt die Gewinne ${d.xs.join(", ")} €. Wo liegt μ ungefähr?`, "Bereich um μ",
    [wl("Einschätzung", "Der Mittelwert liegt meist nahe bei μ.", `\\bar{x}\\approx \\mu`)]);
  const s2 = step("Simuliere und trage den Mittelwert x̄ ein (auf Hundertstel).", [afterIntro(intro, sim), text("x̄ = ", nf(r2(mu), { unit: "€", decimal: true, width: 6, accept: between(mb.lo, mb.hi) }))],
    `Du drehst ${grp(n)}-mal. Wie groß ist die Summe deiner Gewinne?`, `etwa ${num2(mu)} €`,
    [wl("Mittelwert", "Er schwankt von Durchlauf zu Durchlauf, liegt aber nahe bei μ.", `\\bar{x}=\\frac{\\text{Summe der Gewinne}}{${n}}\\approx ${dTex2(mu)}\\,€`)]);
  const s3 = step("Trage auch die Standardabweichung s deiner Liste ein (auf Hundertstel).", [afterIntro(intro, sim), text("s = ", nf(r2(sg.val), { unit: "€", decimal: true, width: 6, accept: between(sb.lo, sb.hi) }))],
    `Du hast ${grp(n)} Werte. Wie streuen sie um ihren Mittelwert?`, `etwa ${num2(sg.val)} €`,
    [wl("Standardabweichung", "Das Programm rechnet mit der Stichprobe; der Wert liegt nahe bei σ.", `s\\approx \\sigma\\approx ${dTex2(sg.val)}\\,€`)]);
  const v = V(d);
  const vTerms = d.xs.map((x, i) => `\\left(${eurTex(x)}-${eurTex(mu)}\\right)^{2}\\cdot ${rTex(d.ps[i], "auto")}`).join("+");
  const s4 = step("Berechne die Standardabweichung σ aus der Tabelle (auf Hundertstel gerundet).", [keyLike(wheelTable(d), intro), text("σ = ", nf(sg.val, { unit: "€", decimal: true, round: 2, width: 6, mistakes: [pm(rVal(v), "Das ist die Varianz V(G). Ziehe noch die Wurzel.", "Du hast die Wurzel nicht gezogen.", "Die Standardabweichung ist die Wurzel aus der Varianz.")] }))],
    `Welche Abstände der Gewinne ${d.xs.join(", ")} € zu μ werden quadriert und mit welchen Wahrscheinlichkeiten gewichtet?`, `σ ≈ ${num2(sg.val)} €`,
    [wl("Varianz", "Quadrierte Abstände von μ, gewichtet.", `V(G)=${vTerms}=${rTex(v, "auto")}\\,€^{2}`), wl("Wurzel", "Exakt, dann gerundet.", `\\sigma=\\sqrt{${rTex(v, "auto")}\\,€^{2}}=${sg.tex}\\,€\\approx ${dTex2(sg.val)}\\,€`)]);
  s4.hintRetry = `Rechne für jedes Feld (Gewinn − ${num2(mu)} €)² · P und addiere die Werte. Danach fehlt noch ein Schritt.`;
  const O: { right: string; wrongs: string[] }[] = [
    { right: "s kommt aus einer Liste und schwankt; σ ist der feste Wert der Verteilung.", wrongs: ["σ wurde falsch berechnet, sonst müsste s genau gleich σ sein.", "s ist immer kleiner als σ, weil in der Liste nur ein Teil der Werte vorkommt.", "Das Rad hat zu wenige Felder, deshalb ist eine genaue Simulation nicht möglich."] },
    { right: "Die Liste ist ein Zufallsergebnis; σ gehört zur Verteilung und wird nicht gemessen.", wrongs: ["Bei der Simulation wurde vermutlich falsch gezählt, sonst wären s und σ gleich.", "σ kann man nur durch Simulation bestimmen, deshalb ist es ungenau.", "s ist ein exakter Wert und σ nur eine Näherung, daher die Abweichung."] },
  ];
  const sel = pick(rng, O);
  const s5 = step("s und σ stimmen nicht ganz überein. Warum?", [afterIntro(intro, choiceOpts(rng, [{ text: sel.right, ok: true }, ...sel.wrongs.map((w): MOpt => ({ text: w, ok: false, msg: "Kleine Abweichungen zwischen Simulation und Rechnung sind normal.", why: `s = ${num2(sg.val)} € ist der erwartete Wert; deine Liste weicht zufällig ab.`, next: "Denke an die Schwankung einer Stichprobe." }))]))],
    "s und σ weichen voneinander ab. Was davon ist fest, was schwankt?", sel.right,
    [wl("Deutung", "Eine Simulation liefert Schätzwerte, die um die Kenngrößen der Verteilung schwanken.")]);
  s5.hintRetry = `σ = ${num2(sg.val)} € gehört fest zur Verteilung. Dein s aus der Liste weicht zufällig davon ab.`;
  return { steps: [s1, s2, s3, s4, s5], context: "ken2" };
}

interface BCtx { n: number; pq: [number, number]; text: (n: number) => string; unit: string }
const BCTX: BCtx[] = [
  ...[3, 4, 5, 6].map((n): BCtx => ({ n, pq: [1, 2], unit: "Wappen", text: () => `${n} Münzen werden geworfen. X ist die Zahl der Wappen.` })),
  ...[3, 4].flatMap((n): BCtx[] => [[1, 3], [3, 4]].map(([a, b]): BCtx => ({ n, pq: [a, b], unit: "Treffer", text: () => `Eine Spielerin wirft ${n}-mal auf einen Korb und trifft jedes Mal mit der Wahrscheinlichkeit ${a}/${b}. X ist die Zahl der Treffer.` }))),
  { n: 3, pq: [1, 6], unit: "Sechsen", text: () => "Drei Würfel werden geworfen. X ist die Zahl der Sechsen." },
  { n: 4, pq: [1, 6], unit: "Sechsen", text: () => "Vier Würfel werden geworfen. X ist die Zahl der Sechsen." },
];
const POOL_R = [
  "x̄ ist ein Schätzwert für μ und s ein Schätzwert für σ.",
  "Je mehr Würfe, desto näher liegen x̄ und s im Allgemeinen an μ und σ.",
  "μ und σ gehören zur Verteilung, x̄ und s zu einer konkreten Liste.",
  "Zwei Simulationen liefern im Allgemeinen verschiedene Werte für x̄ und s.",
];
const POOL_W = [
  "x̄ ist immer genau μ, wenn man die Simulation richtig durchführt.",
  "s ist immer kleiner als σ, weil die Liste nur einen Teil der Werte enthält.",
  "σ kann man nur durch Simulation bestimmen, die Rechnung ist dafür zu ungenau.",
  "Wenn x̄ von μ abweicht, ist die Verteilung bestimmt falsch berechnet worden.",
  "Die Simulation ersetzt die Berechnung von μ und σ vollständig.",
  "Mit 5 Würfen ist x̄ genauer als mit 500, weil weniger Werte weniger streuen.",
  "Wenn s größer ist als σ, wurde bei der Simulation sicher falsch gezählt.",
  "x̄ und s ändern sich nie, wenn man die Simulation noch einmal durchführt.",
];
function kenL3(rng: Rng): Draft {
  const c = pick(rng, BCTX);
  const p = rat(c.pq[0], c.pq[1]);
  const d = binomDist(c.n, p);
  const n = pick(rng, [200, 300, 400]);
  const mu = rVal(E(d)), sg = sigma(d);
  const mb = meanBand(d, n), sb = sdBand(d, n);
  const intro: Content[] = [text(`${c.text(c.n)} Es soll simuliert werden: ${grp(n)} Durchgänge, jedes Mal wird X notiert.`)];
  const sim: Content = text("Simuliere und berechne aus deiner Liste x̄ und s (Stichprobe).");
  const s1 = step("Trage den Mittelwert x̄ deiner Liste ein (auf Hundertstel).", [...intro, sim, text("x̄ = ", nf(r2(mu), { decimal: true, width: 6, unit: c.unit, accept: between(mb.lo, mb.hi) }))],
    `Bei ${c.n} Versuchen: Wie viele ${c.unit} sind im Mittel zu erwarten?`, `etwa ${num2(mu)}`,
    [wl("Mittelwert", "Er liegt nahe bei μ = n · p.", `\\mu=n\\cdot p=${c.n}\\cdot ${rTex(p, "frac")}=${rTex(E(d), "auto")}`)]);
  s1.hintRetry = `Der Erwartungswert ist ${c.n} · p. Setze p als Bruch ein und rechne aus.`;
  const s2 = step("Trage die Standardabweichung s deiner Liste ein (auf Hundertstel).", [...intro, sim, text("s = ", nf(r2(sg.val), { decimal: true, width: 6, accept: between(sb.lo, sb.hi) }))],
    `Du hast ${grp(n)} Durchgänge. Wie streuen die Werte um ihren Mittelwert?`, `etwa ${num2(sg.val)}`,
    [wl("Standardabweichung", "Sie liegt nahe bei σ.", `\\sigma=\\sqrt{n\\cdot p\\cdot(1-p)}=${sg.tex}\\approx ${dTex2(sg.val)}`)]);
  const small = rng() < 0.5;
  const n2 = small ? 20 : n * 10;
  const q3 = small ? `Bei nur ${n2} Durchgängen wären die Abweichungen von μ und σ im Allgemeinen …` : `Bei ${grp(n2)} Durchgängen statt ${grp(n)} wären die Abweichungen von μ und σ im Allgemeinen …`;
  const right = small ? "größer." : "kleiner.";
  const mk = (t: string): MOpt => ({ text: t, ok: t === right, msg: "Mit mehr Durchgängen schwanken x̄ und s weniger; mit weniger Durchgängen stärker.", why: "Die Schwankung nimmt mit der Zahl der Durchgänge ab.", next: "Wie ändert sich die Schwankung, wenn man mehr Durchgänge simuliert?" });
  const s3 = step(q3, [...intro, choiceOpts(rng, [mk("größer."), mk("kleiner."), mk("genau gleich."), mk("immer null.")])],
    `Vergleiche ${grp(n)} Durchgänge mit einer anderen Anzahl. Wird die Schwankung bei mehr Durchgängen größer oder kleiner?`, right,
    [wl("Schwankung", "Die Schwankung von x̄ ist etwa σ geteilt durch die Wurzel aus der Zahl der Durchgänge.", `\\frac{\\sigma}{\\sqrt{n}}`)]);
  const right4 = pick(rng, POOL_R);
  const s4 = step("Welche Aussage ist richtig?", [...intro, choiceOpts(rng, [{ text: right4, ok: true }, ...sample(rng, POOL_W, 3).map((w): MOpt => ({ text: w, ok: false, msg: "Das stimmt nicht: Eine Simulation liefert zufällig schwankende Schätzwerte.", why: "x̄ und s sind Schätzwerte aus einer Liste; μ und σ gehören zur Verteilung.", next: "Unterscheide die Kenngrößen der Verteilung und der Liste." }))])],
    "Welche Aussage trennt sauber zwischen μ und σ einerseits und x̄ und s andererseits?", right4,
    [wl("Unterschied", "μ und σ stehen fest, x̄ und s schwanken.")]);
  s4.hintRetry = `Prüfe bei jeder Aussage, ob sie x̄ und s mit μ und σ verwechselt. Nur eine trennt beide sauber.`;
  return { steps: [s1, s2, s3, s4], context: `ken3 n=${c.n} p=${rText(p, "frac")}` };
}
export const kenngroessenBlock = blk("simul-kenngroessen", (level, rng) => (level === 1 ? kenL1(rng) : level === 2 ? kenL2(rng) : kenL3(rng)));

// ===========================================================================
// simul-ergebnisse-beurteilen

/** angenähert normalverteilte Zufallszahl (Summe von 12 Gleichverteilten) */
const gauss = (rng: Rng): number => { let s = 0; for (let i = 0; i < 12; i++) s += rng(); return s - 6; };
const fix = (v: number, dec: number): number => Math.round(v * 10 ** dec) / 10 ** dec;

function beuL1(rng: Rng): Draft {
  const p = pick(rng, [0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65]);
  const n = pick(rng, [50, 100, 200]);
  const sd = Math.sqrt((p * (1 - p)) / n);
  const [a, b] = until(() => [fix(p + gauss(rng) * sd * 0.9, 2), fix(p + gauss(rng) * sd * 0.9, 2)] as [number, number], ([x, y]) => x !== y && Math.abs(x - y) <= 0.12 && (x * n) % 1 === 0 && (y * n) % 1 === 0 && Math.abs(x - p) < 0.15 && Math.abs(y - p) < 0.15);
  const mid = (a + b) / 2;
  const intro: Content[] = [text(`Zu demselben Vorgang liefern zwei Simulationen mit je ${n} Wiederholungen die relativen Häufigkeiten ${num2(a)} und ${num2(b)}.`)];
  const R = ["Jede Simulation liefert andere Werte.", "Die Werte sind Schätzwerte für die Wahrscheinlichkeit.", "Beide Werte dürfen vom wahren Wert abweichen.", "Kleine Unterschiede zwischen zwei Simulationen sind normal."];
  const W = ["Eine der beiden Simulationen ist fehlerhaft.", `Die Wahrscheinlichkeit liegt genau in der Mitte, bei ${num2(mid)}.`.replace(/(\d),(\d)0\./, "$1,$2."), "Der größere Wert ist der richtige.", "Mit mehr Wiederholungen würden die Werte stärker voneinander abweichen.", "Die Werte müssten bei jeder Simulation gleich sein."];
  const nR = randInt(rng, 1, 3);
  const chosenR = sample(rng, R, nR), chosenW = sample(rng, W, 4 - nR);
  const all = shuffle(rng, [...chosenR.map((t) => ({ t, ok: true })), ...chosenW.map((t) => ({ t, ok: false }))]);
  const choice: Content = { t: "choice", multiple: true, options: all.map((o) => o.t), answer: all.flatMap((o, i) => (o.ok ? [i] : [])), mistakes: all.map((o, i) => (o.ok ? { option: i, message: "Diese Aussage stimmt: Zufall führt zu verschiedenen Werten.", why: "Du hast eine richtige Aussage nicht angekreuzt." } : { option: i, message: "Diese Aussage stimmt nicht: Eine Simulation ist ein Zufallsergebnis.", why: "Zufall liefert nie zweimal genau dasselbe, und der wahre Wert muss nicht in der Mitte liegen." })) };
  const s1 = step("Welche Aussagen sind richtig?", [...intro, choice],
    `Zwei Simulationen mit je ${n} Wiederholungen liefern ${num2(a)} und ${num2(b)}. Welche Aussagen passen zu dieser Schwankung?`, "Jede Simulation schwankt; die Werte sind Schätzungen.",
    [wl("Beurteilung", "Simulationsergebnisse schwanken um die Wahrscheinlichkeit.")]);
  const diff = fix(Math.abs(a - b), 2);
  const s2 = step("Um wie viel unterscheiden sich die beiden Werte? Gib den Unterschied als Dezimalzahl an.", [...intro, text("Unterschied: ", nf(diff, { decimal: true, width: 6 }))],
    `Vergleiche ${num2(a)} und ${num2(b)}. Wie weit liegen sie auseinander?`, `${num2(diff)}`,
    [wl("Unterschied", "Größerer minus kleinerer Wert.", `${dTex2(Math.max(a, b))}-${dTex2(Math.min(a, b))}=${dTex2(diff)}`)]);
  const hits = Math.round(a * n);
  const s3 = step(`Bei der ersten Simulation (${num2(a)}) wurden ${n} Versuche gemacht. Wie viele Treffer waren es?`, [...intro, text("Treffer: ", nf(hits, { unit: "Treffer", width: 4, mistakes: [pm(Math.round(a * 100), "So viele wären es bei 100 Versuchen.", "Du hast mit 100 statt mit der Zahl der Versuche gerechnet.", "Relative Häufigkeit mal Zahl der Versuche.")].filter((m) => m.value !== hits) }))],
    `Bei ${num2(a)} relativer Häufigkeit und ${n} Versuchen: Wie viele Treffer stecken dahinter?`, `${hits}`,
    [wl("Treffer", "h mal n.", `${dTex2(a)}\\cdot ${n}=${hits}`)]);
  return { steps: [s1, s2, s3], context: `beu1 n=${n}` };
}

function beuL2(rng: Rng): Draft {
  const p = pick(rng, [0.25, 0.3, 0.35, 0.4, 0.45, 0.55, 0.6, 0.65]);
  const [n1, n2] = pick(rng, [[50, 500], [100, 1000], [200, 2000]]);
  const mkVals = (n: number, dec: number): number[] => Array.from({ length: 5 }, () => fix(p + gauss(rng) * Math.sqrt((p * (1 - p)) / n), dec));
  const spread = (v: number[]): number => Math.max(...v) - Math.min(...v);
  const { v1, v2 } = until(() => ({ v1: mkVals(n1, 2), v2: mkVals(n2, 3) }), (t) => spread(t.v1) >= 0.06 && spread(t.v1) >= 1.6 * spread(t.v2) && spread(t.v2) > 0.004 && new Set(t.v1).size >= 4 && new Set(t.v2).size >= 4);
  const rows: Inline[][][] = v1.map((x, i) => [[String(i + 1)], [num2(x)], [(Math.round(v2[i] * 1000) / 1000).toFixed(3).replace(".", ",")]]);
  const tbl: Content = { t: "table", head: [["Durchgang"], [`n = ${grp(n1)}`], [`n = ${grp(n2)}`]], rows };
  const intro: Content[] = [text(`Ein Vorgang wird in fünf Durchgängen mit ${grp(n1)} und in fünf Durchgängen mit ${grp(n2)} Wiederholungen simuliert. Die Tabelle zeigt die relativen Häufigkeiten.`), tbl];
  const askMore = rng() < 0.5;
  const q1 = askMore ? "Welche Werte schwanken stärker?" : "Welche Werte liegen enger beieinander?";
  const rightN = askMore ? n1 : n2;
  const mk = (t: string, ok: boolean): MOpt => ({ text: t, ok, msg: "Vergleiche, wie weit die größten und kleinsten Werte der beiden Spalten auseinanderliegen.", why: `Spannweite n = ${grp(n1)}: ${num2(spread(v1))}, n = ${grp(n2)}: ${(Math.round(spread(v2) * 1000) / 1000).toFixed(3).replace(".", ",")}.`, next: "Bilde in jeder Spalte größten minus kleinsten Wert." });
  const s1 = step(q1, [...intro, choiceOpts(rng, [mk(`die mit n = ${grp(rightN)}`, true), mk(`die mit n = ${grp(rightN === n1 ? n2 : n1)}`, false), mk("beide gleich stark", false), mk("das lässt sich nicht erkennen", false)])],
    `Vergleiche die Spannweiten der Spalten mit n = ${grp(n1)} und n = ${grp(n2)}. Welche Werte liegen weiter auseinander?`, `die mit n = ${grp(rightN)}`,
    [wl("Vergleich", "Die Werte mit weniger Wiederholungen liegen weiter auseinander.", `\\text{Spannweite}(n=${n1})=${fx(spread(v1), 2)},\\ \\text{Spannweite}(n=${n2})=${fx(spread(v2), 3)}`)]);
  const colBig = rng() < 0.6;
  const vv = colBig ? v2 : v1;
  const nn = colBig ? n2 : n1;
  const rg = fix(spread(vv), colBig ? 3 : 2);
  const s2 = step(`Berechne die Spannweite der fünf Werte für n = ${grp(nn)}.`, [...intro, text("Spannweite: ", nf(rg, { decimal: true, width: 6, mistakes: [pm(fix(Math.max(...vv), colBig ? 3 : 2), "Das ist der größte Wert. Die Spannweite ist größter minus kleinster Wert.", "Du hast nur den größten Wert angegeben.", "Ziehe den kleinsten vom größten Wert ab.")] }))],
    `Für n = ${grp(nn)}: Welcher Wert ist der größte, welcher der kleinste?`, `${rg}`.replace(".", ","),
    [wl("Spannweite", "Größter minus kleinster Wert.", `${fx(Math.max(...vv), colBig ? 3 : 2)}-${fx(Math.min(...vv), colBig ? 3 : 2)}=${fx(rg, colBig ? 3 : 2)}`)]);
  s2.hintRetry = `In der Spalte n = ${grp(nn)} ist der größte Wert ${Math.max(...vv).toFixed(colBig ? 3 : 2).replace(".", ",")} und der kleinste ${Math.min(...vv).toFixed(colBig ? 3 : 2).replace(".", ",")}.`;
  const Q: { q: string; right: string; wrongs: string[] }[] = [
    { q: "Welche Simulation sollte man für eine genauere Schätzung der Wahrscheinlichkeit wählen?", right: `die mit n = ${grp(n2)}, denn die Schätzung schwankt weniger`, wrongs: [`die mit n = ${grp(n1)}, denn sie ist schneller durchgeführt`, "beide sind gleich gut, denn die Wahrscheinlichkeit ist bei beiden dieselbe", "keine, denn eine Simulation kann nie genau sein und liefert nur Zufall"] },
    { q: `Die Zahl der Wiederholungen wird von ${grp(n1)} auf ${grp(n2)} erhöht. Wie ändert sich im Allgemeinen die Schwankung der relativen Häufigkeit?`, right: "Sie wird kleiner.", wrongs: ["Sie wird größer.", "Sie bleibt gleich.", "Sie verschwindet vollständig."] },
  ];
  const sm = pick(rng, Q);
  const s3 = step(sm.q, [...intro, choiceOpts(rng, [{ text: sm.right, ok: true }, ...sm.wrongs.map((w): MOpt => ({ text: w, ok: false, msg: "Mehr Wiederholungen verringern die Schwankung im Allgemeinen, ohne sie ganz aufzuheben.", why: "Die Spalte mit mehr Wiederholungen zeigt eng beieinanderliegende Werte.", next: "Vergleiche die Spannweiten der beiden Spalten." }))])],
    `Vergleiche die Spannweiten für n = ${grp(n1)} und n = ${grp(n2)}. Was folgt daraus für die Genauigkeit?`, sm.right,
    [wl("Folgerung", "Mehr Wiederholungen: weniger Schwankung.")]);
  s3.hintRetry = `Die Spannweite bei n = ${grp(n1)} ist ${spread(v1).toFixed(2).replace(".", ",")}, bei n = ${grp(n2)} ${spread(v2).toFixed(3).replace(".", ",")}. Vergleiche die beiden.`;
  return { steps: [s1, s2, s3], context: `beu2 n=${n1}/${n2}` };
}

/** Zerlegungen der Summe s in k Würfelzahlen (nicht absteigend) und Anzahl der Anordnungen */
function decomps(k: number, m: number, s: number): { parts: number[]; arr: number }[] {
  const out: { parts: number[]; arr: number }[] = [];
  const rec = (cur: number[], from: number): void => {
    if (cur.length === k) { if (cur.reduce((a, b) => a + b, 0) === s) { const f = (n: number): number => (n <= 1 ? 1 : n * f(n - 1)); const cnt = new Map<number, number>(); cur.forEach((v) => cnt.set(v, (cnt.get(v) ?? 0) + 1)); out.push({ parts: [...cur], arr: f(k) / [...cnt.values()].reduce((a, c) => a * f(c), 1) }); } return; }
    for (let v = from; v <= m; v++) rec([...cur, v], v);
  };
  rec([], 1);
  return out;
}
const total = (k: number, m: number, s: number): number => decomps(k, m, s).reduce((a, d) => a + d.arr, 0);

function beuL3(rng: Rng): Draft {
  const k = pick(rng, [3, 3, 2]);
  const m = 6;
  const all = k === 3 ? range(4, 17) : range(3, 11);
  const wantBig = rng() < 0.5;
  const pair = until(() => { const [x, y] = sample(rng, all, 2); return { hi: total(k, m, x) >= total(k, m, y) ? x : y, lo: total(k, m, x) >= total(k, m, y) ? y : x }; }, (t) => {
    const c1 = total(k, m, t.hi), c2 = total(k, m, t.lo), N0 = 6 ** k;
    if (!(c1 > c2) || decomps(k, m, t.hi).length < 3 || decomps(k, m, t.hi).length > 6) return false;
    const z0 = (100 * (c1 - c2) / N0) / Math.sqrt(100 * (c1 / N0 + c2 / N0 - ((c1 - c2) / N0) ** 2));
    return wantBig ? z0 >= 2.2 : z0 <= 0.9;
  });
  const ds = decomps(k, m, pair.hi);
  const cHi = total(k, m, pair.hi), cLo = total(k, m, pair.lo);
  const N = 6 ** k;
  const nn = 100;
  const eHi = (nn * cHi) / N, eLo = (nn * cLo) / N;
  const sd = Math.sqrt(nn * (cHi / N + cLo / N - ((cHi - cLo) / N) ** 2));
  const big = wantBig;
  const intro: Content[] = [text(`${k === 3 ? "Drei" : "Zwei"} Würfel werden geworfen. Zu jeder Augensumme gehören mehrere Möglichkeiten; die Reihenfolge der Würfel zählt (z. B. ${k === 3 ? "1, 2 und 3" : "1 und 2"} lassen sich auf mehrere Arten anordnen). Von den ${N} gleich wahrscheinlichen Ergebnissen gehören ${cLo} zur Summe ${pair.lo}.`)];
  const fieldRows: Inline[][][] = ds.map((d) => [[d.parts.join(", ")], [nf(d.arr, { width: 3, mistakes: d.arr !== 1 ? [pm(1, "Zähle die Anordnungen: Gleiche Zahlen lassen sich weniger oft vertauschen.", "Du hast nur eine Anordnung gezählt.", "Wie oft kann man die Zahlen auf die Würfel verteilen?")] : [] })]]);
  const tbl: Content = { t: "table", head: [["Zerlegung"], ["Anordnungen"]], rows: fieldRows };
  const s1 = step(`Wie viele Anordnungen gibt es zu jeder Zerlegung der Summe ${pair.hi}?`, [...intro, tbl],
    `Zur Summe ${pair.hi} gehören verschiedene Zerlegungen. Wie oft lässt sich eine Zerlegung mit gleichen Zahlen anordnen?`, `${ds.map((d) => d.arr).join(", ")}`,
    [wl("Anordnungen", "Verschiedene Zahlen können vertauscht werden, gleiche nicht.", undefined, ds.map((d) => `${d.parts.join(", ")}: ${d.arr}`))]);
  const shown: Content = { t: "table", head: [["Zerlegung"], ["Anordnungen"]], rows: ds.map((d) => [[d.parts.join(", ")], [String(d.arr)]]) };
  const s2 = step(`Wie viele Möglichkeiten gibt es insgesamt für die Summe ${pair.hi}?`, [...intro, shown, text("Anzahl: ", nf(cHi, { width: 4, mistakes: [pm(ds.length, "Das ist die Zahl der Zerlegungen. Addiere die Anordnungen.", "Du hast die Zerlegungen gezählt, nicht die Anordnungen.", "Addiere die Zahlen der Spalte „Anordnungen“.")] }))],
    `Die Tabelle zeigt die Anordnungen je Zerlegung. Wie viele sind es für die Summe ${pair.hi} zusammen?`, `${cHi}`,
    [wl("Summe", "Alle Anordnungen zusammen.", `${ds.map((d) => d.arr).join("+")}=${cHi}`)]);
  const eHiT = dTex2(eHi), eLoT = dTex2(eLo);
  const O: MOpt[] = big
    ? [{ text: pick(rng, ["Ja: Der erwartete Unterschied ist deutlich größer als die zufällige Schwankung.", "Ja: Der erwartete Unterschied ist deutlich größer als die Schwankung."]), ok: true },
      { text: `Nein: Beide Summen sind gleich wahrscheinlich, deshalb sieht man keinen Unterschied.`, ok: false, msg: `Die Summen haben ${cHi} und ${cLo} Möglichkeiten, sind also nicht gleich wahrscheinlich.`, why: "Die Zahlen der Möglichkeiten sind verschieden.", next: "Rechne die erwartete Anzahl in 100 Würfen aus." },
      { text: "Nein: Beim Würfeln lässt sich nie etwas sicher beobachten, alles hängt vom Zufall ab.", ok: false, msg: "Ein großer Unterschied in den Wahrscheinlichkeiten zeigt sich auch bei 100 Würfen deutlich.", why: `Erwartet werden etwa ${num2(eHi)} gegen ${num2(eLo)}.`, next: "Vergleiche den erwarteten Unterschied mit der Schwankung." },
      { text: "Ja, aber nur, wenn man mehr als 10 000-mal würfelt und alle Ergebnisse notiert.", ok: false, msg: "Der Unterschied ist so groß, dass 100 Würfe genügen.", why: `Erwartet werden etwa ${num2(eHi)} gegen ${num2(eLo)}.`, next: "Vergleiche den erwarteten Unterschied mit der Schwankung." }]
    : [{ text: pick(rng, ["Nein: Der erwartete Unterschied ist kleiner als die zufällige Schwankung.", "Nein: Die zufällige Schwankung ist größer als der erwartete Unterschied."]), ok: true },
      { text: `Ja, denn ${cHi} ist größer als ${cLo}, also fällt diese Summe häufiger.`, ok: false, msg: "Der Unterschied der Zahlen ist klein im Vergleich zur Schwankung bei 100 Würfen.", why: `Erwartet werden etwa ${num2(eHi)} gegen ${num2(eLo)}; die Schwankung der Differenz beträgt etwa ±${Math.round(sd)}.`, next: "Vergleiche den erwarteten Unterschied mit der Schwankung." },
      { text: "Nein, denn beide Summen sind gleich wahrscheinlich, es gibt keinen Unterschied.", ok: false, msg: `Die Summen haben ${cHi} und ${cLo} Möglichkeiten, sind also nicht gleich wahrscheinlich.`, why: "Der Unterschied ist klein, aber vorhanden.", next: "Rechne die erwartete Anzahl in 100 Würfen aus." },
      { text: "Ja: Die Summe mit mehr Möglichkeiten tritt in 100 Würfen immer öfter auf.", ok: false, msg: "Auch bei einer kleinen Wahrscheinlichkeitsdifferenz kann die andere Summe in 100 Würfen öfter fallen.", why: "Zufallsschwankung kann den kleinen Unterschied überdecken.", next: "Vergleiche den erwarteten Unterschied mit der Schwankung." }];
  void eHiT; void eLoT;
  const s3 = step(`Die Summe ${pair.hi} fällt in 100 Würfen erwartungsgemäß öfter als die Summe ${pair.lo}. Ist der Unterschied sicher zu sehen?`, [...intro, shown, choiceOpts(rng, O)],
    `Wie oft erwartest du die Summen ${pair.hi} und ${pair.lo} in 100 Würfen, und wie stark schwankt das?`, big ? "Ja, der Unterschied ist deutlich größer als die Schwankung." : "Nein, die Schwankung ist größer.",
    [wl("Erwartung", "Zahl der Möglichkeiten durch alle Ergebnisse, mal 100.", `100\\cdot\\frac{${cHi}}{${N}}\\approx ${eHiT},\\qquad 100\\cdot\\frac{${cLo}}{${N}}\\approx ${eLoT}`), wl("Schwankung", "Streuung der Differenz der beiden Anzahlen (σ der Differenz) im Vergleich zum erwarteten Unterschied.", `\\sigma_{\\text{Diff}}=\\sqrt{100\\cdot\\left(p_1+p_2-(p_1-p_2)^{2}\\right)}\\approx ${dTex2(sd)},\\qquad \\text{Unterschied}\\approx ${dTex2(eHi - eLo)}`)]);
  s3.hintRetry = `Erwartet werden in 100 Würfen etwa ${num2(eHi)} und ${num2(eLo)}. Vergleiche den Unterschied mit der Schwankung von etwa ±${Math.round(sd)}.`;
  return { steps: [s1, s2, s3], context: `beu3 k=${k} ${big ? "gross" : "klein"}` };
}
export const beurteilenBlock = blk("simul-ergebnisse-beurteilen", (level, rng) => (level === 1 ? beuL1(rng) : level === 2 ? beuL2(rng) : beuL3(rng)));
