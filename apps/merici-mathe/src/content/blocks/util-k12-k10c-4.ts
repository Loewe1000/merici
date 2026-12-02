// Jahrgang 12/13 · Kapitel 10 (Datei c): konfint-ueberdeckung, konfint-simulation (10.4).
// Siehe scratchpad q/DESIGN-KAP10.md. Bausteine: util-k12-k10.ts (nur importieren), util-k12-k10c.ts.

import type { BlockDef, Content, Rng } from "../types";
import { blk, choiceOpts, retry, text, wl, type MOpt } from "./util-k12-k8";
import { step } from "./util-k12-k9a";
import { cl } from "./util-k12-k2c";
import { coverageRun, coverCoord, zOfBeta } from "./util-k12-k10";
import { choiceBalPick, mis } from "./util-k12-k10a";
import { nfx as nf, bT, conceptStep, coverageExact, edge, edgeAll, pT, pX, zT, pick, sample, shuffle, type Concept, type Draft } from "./util-k12-k10c";

const dT = (v: number, d: number): string => cl(v, d).toFixed(d).replace(".", ",");
const dX = (v: number, d: number): string => cl(v, d).toFixed(d).replace(".", "{,}");
const bTex = (b: number): string => `${String(b).replace(".", "{,}")}\\,\\%`;
const BETAS = [75, 80, 85, 90, 95];

// ===========================================================================
// konfint-ueberdeckung

function uebS1(rng: Rng): Draft {
  const g = retry(() => {
    const p = pick(rng, [0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7]);
    const n = pick(rng, [50, 80, 100, 120]);
    const beta = pick(rng, BETAS);
    const z = zOfBeta(beta / 100);
    const runs = coverageRun(p, n, z, 20, rng);
    const k = runs.filter((r) => r.covers).length;
    if (k < 11 || (k === 20 && rng() < 0.75)) return null;
    const x0 = Math.floor((p - 0.2) / 0.025 + 1e-9) * 0.025;
    if (runs.some((r) => Math.abs(r.lo - p) < 0.0125 || Math.abs(r.hi - p) < 0.0125 || r.lo < x0 + 0.006 || r.hi > x0 + 0.4 - 0.006)) return null;
    return { p, n, beta, z, runs, k };
  });
  const { p, n, beta, runs, k } = g;
  const pic = coverCoord(runs.map((r) => ({ lo: r.lo, hi: r.hi })), p);
  const intro = text(`Die Wahrscheinlichkeit p = ${pT(p)} ist bekannt (senkrechte Gerade). Zwanzig Stichproben vom Umfang n = ${n} liefern zwanzig Konfidenzintervalle zum Niveau ${bT(beta)} (waagerechte Linien).`);
  const s1 = step("Wie viele der 20 Intervalle überdecken p?", [text("Anzahl = ", nf(k, { mistakes: [mis(20 - k, "Das ist die Zahl der Intervalle, die p nicht überdecken. Gefragt sind die Intervalle, durch die die Gerade bei p verläuft.", "Ein Intervall überdeckt p, wenn die Gerade bei p die Linie schneidet.", "Zähle die Linien, die von der Geraden getroffen werden.")].filter((m) => m.value !== k) }))],
    `Die Gerade liegt bei p = ${pT(p)}. Welche der 20 Linien schneidet sie?`, String(k),
    [wl("Zählen", `Die Gerade bei p = ${pT(p)} schneidet ${k} der 20 Linien.`, `\\frac{${k}}{20}=${dX(k / 20, 2)}`)]);
  const frac = cl(k / 20, 4);
  const s2 = step("Wie groß ist der Anteil der überdeckenden Intervalle? Gib ihn als Dezimalzahl an.", [text("Anteil = ", nf(frac, { mistakes: [mis(cl(k, 4), "Das ist die Anzahl. Gefragt ist der Anteil an den 20 Intervallen.", "Der Anteil ist die Anzahl geteilt durch 20.", "Teile durch 20."), mis(cl(frac * 100, 4), "Das ist der Wert in Prozent. Gefragt ist die Dezimalzahl.", "Der Anteil 0,9 entspricht 90 %.", "Gib den Anteil als Dezimalzahl an.")].filter((m) => m.value !== frac) }))],
    `Bei p = ${pT(p)}: Teile die Zahl der geschnittenen Linien durch 20.`, dT(frac, 2),
    [wl("Anteil", "Der Anteil ist die relative Häufigkeit der überdeckenden Intervalle.", `\\frac{${k}}{20}=${dX(frac, 2)}=${dX(frac * 100, 0)}\\,\\%`)]);
  const exp = 20 * beta / 100;
  const s3 = { ...step(`Das Niveau war ${bT(beta)}. Wie viele der 20 Intervalle erwartet man ungefähr?`, [text("erwartet: ", nf(exp, { mistakes: [mis(k, "Das ist die Zahl aus deinem Bild. Gefragt ist, was man nach dem Niveau erwartet.", "Das Niveau gibt an, bei welchem Anteil der Stichproben das Verfahren p überdeckt.", "Rechne mit dem Niveau.")].filter((m) => m.value !== exp) }))],
    `Zum Niveau ${bT(beta)}: Welchen Anteil der 20 Intervalle erwartest du?`, String(exp),
    [wl("Erwartung", "Man erwartet, dass der Anteil der überdeckenden Intervalle etwa dem Niveau entspricht.", `20\\cdot ${bTex(beta)}=${dX(exp, 0)}`)]), hintRetry: `Das Niveau ${bT(beta)} entspricht dem Anteil ${dT(beta / 100, 2)}. Multipliziere mit 20.` };
  return { intro: [intro, pic], steps: [s1, s2, s3], context: `ueb 1 ${p} ${n} ${beta} ${k}` };
}
function uebS2(rng: Rng): Draft {
  const g = retry(() => {
    const beta = pick(rng, [90, 95, 99]);
    const N = pick(rng, [50, 100, 200, 500]);
    const P = beta / 100;
    const sd = Math.sqrt((P * (1 - P)) / N);
    const ja = rng() < 0.5;
    const dev = ja ? (Math.floor(rng() * 21) / 10 - 1) * 0.85 * sd : (rng() < 0.5 ? -1 : 1) * (2.7 + Math.floor(rng() * 8) / 10) * sd;
    const k = Math.round(N * (P + dev));
    if (k < 1 || k > N) return null;
    const share = k / N;
    const z = (share - P) / sd;
    if (ja ? Math.abs(z) > 1.8 : Math.abs(z) < 2.5) return null;
    if (Math.abs(share * 1000 - Math.round(share * 1000)) > 1e-9) return null;
    return { beta, N, P, k, share, ja };
  });
  const { beta, N, k, share, ja } = g;
  const intro = text(`Aus vielen Stichproben wurden ${N} Konfidenzintervalle zum Niveau ${bT(beta)} berechnet. Die wahre Wahrscheinlichkeit p ist bekannt. ${k} der ${N} Intervalle überdecken p.`);
  const s1 = step("Wie groß ist der Anteil der überdeckenden Intervalle? Gib ihn als Dezimalzahl an.", [text("Anteil = ", nf(share, { mistakes: [mis(cl(share * 100, 4), "Das ist der Wert in Prozent. Gefragt ist die Dezimalzahl.", "Ein Anteil von 0,5 entspricht 50 %.", "Gib den Anteil als Dezimalzahl an.")] }))],
    `Teile die ${k} überdeckenden Intervalle durch ${N}.`, dT(share, 3).replace(/0+$/, "").replace(/,$/, ""),
    [wl("Anteil", `Der Anteil ist ${k} von ${N}.`, `\\frac{${k}}{${N}}=${dX(share, 3).replace(/0+$/, "").replace(/\{,\}$/, "")}`)]);
  const s2 = { ...step(`Passt das Ergebnis zum Niveau ${bT(beta)}?`, [choiceOpts(rng, [{ text: "Ja, die Abweichung vom Niveau ist zufällig und nicht auffällig.", ok: ja, msg: "Der Anteil weicht stärker vom Niveau ab, als es bei dieser Anzahl von Intervallen zufällig zu erwarten ist." }, { text: "Nein, die Abweichung vom Niveau ist für diese Anzahl von Intervallen auffällig groß.", ok: !ja, msg: "Kleine Abweichungen sind bei Zufall normal: Der Anteil schwankt um das Niveau." }], false, true)],
    `Bei ${N} Intervallen und Niveau ${bT(beta)}: Wie viele Überdeckungen erwartest du, und wie weit darf ${k} davon abweichen?`, ja ? "ja" : "nein",
    [wl("Beurteilen", `Erwartet werden etwa ${dT(N * beta / 100, 1)} überdeckende Intervalle; die Streuung ist etwa ${dT(Math.sqrt(N * beta / 100 * (1 - beta / 100)), 1)}.`, `\\sigma=\\sqrt{${N}\\cdot ${dX(beta / 100, 2)}\\cdot ${dX(1 - beta / 100, 2)}}\\approx ${dX(Math.sqrt(N * beta / 100 * (1 - beta / 100)), 1)}`)]), hintRetry: `Erwartet werden ${dT(N * beta / 100, 1)} überdeckende Intervalle. Vergleiche ${k} mit diesem Wert.` };
  const e3 = retry(() => {
    const b2 = pick(rng, [68.3, 90, 95, 95.4, 99, 99.7]);
    const N2 = pick(rng, [100, 200, 500, 1000]);
    const v = (N2 * b2) / 100;
    return edge(v, 0) ? { b2, N2, v } : null;
  });
  const s3 = step(`Wie viele von ${e3.N2} Intervallen zum Niveau ${bT(e3.b2)} erwartest du? Runde auf ganze Intervalle.`, [text("erwartet: ", nf(e3.v, { round: 0, unit: "Intervalle" }))],
    `Rechne ${e3.N2} · ${dT(e3.b2 / 100, 4).replace(/0+$/, "").replace(/,$/, "")}.`, String(Math.round(e3.v)),
    [wl("Erwartung", "Erwartet wird die Anzahl der Intervalle mal das Niveau.", `${e3.N2}\\cdot ${bTex(e3.b2)}\\approx ${Math.round(e3.v)}\\,\\text{Intervalle}`)]);
  return { intro: [intro], steps: [s1, s2, s3], context: `ueb 2 ${beta} ${N} ${k} ${e3.b2} ${e3.N2}` };
}
interface DeutT { t: string; ok: boolean; msg: string }
function deutPool(b: string): DeutT[] {
  return [
    { t: `Bei etwa ${b} aller Stichproben überdeckt das berechnete Intervall die Wahrscheinlichkeit p.`, ok: true, msg: "Das ist die Bedeutung des Niveaus: Es beschreibt die Überdeckungsrate des Verfahrens." },
    { t: "Die Grenzen des Intervalls hängen von der gezogenen Stichprobe ab.", ok: true, msg: "Jede Stichprobe liefert eine andere relative Häufigkeit und damit andere Grenzen." },
    { t: "Je größer das Niveau, desto häufiger überdeckt das Verfahren p.", ok: true, msg: "Ein größeres Niveau gehört zu breiteren Intervallen, die p häufiger überdecken." },
    { t: "Bei größerer Stichprobe werden die Intervalle kürzer, die Überdeckungsrate bleibt etwa gleich.", ok: true, msg: "Das Niveau legt die Überdeckungsrate fest; n bestimmt die Länge." },
    { t: `Für ein berechnetes Intervall gilt: p liegt mit ${b} Wahrscheinlichkeit darin.`, ok: false, msg: "p ist eine feste Zahl. Das einzelne berechnete Intervall überdeckt p oder nicht; die Prozentangabe beschreibt das Verfahren." },
    { t: "Die Wahrscheinlichkeit p ändert sich von Stichprobe zu Stichprobe.", ok: false, msg: "p ist fest. Zufällig sind die Grenzen des Intervalls." },
    { t: `${b} der einzelnen Stichprobenwerte liegen im Intervall.`, ok: false, msg: "Das Intervall sagt etwas über p aus, nicht über einzelne Werte." },
    { t: "Bei einem größeren Niveau überdeckt das Verfahren p seltener.", ok: false, msg: "Bei größerem Niveau sind die Intervalle breiter und überdecken p häufiger." },
  ];
}
function uebS3(rng: Rng): Draft {
  const beta = pick(rng, [90, 95, 99]);
  const b = bT(beta);
  const pool = deutPool(b);
  const kOk = pick(rng, [1, 2, 3]);
  const sel = shuffle(rng, [...sample(rng, pool.filter((x) => x.ok), kOk), ...sample(rng, pool.filter((x) => !x.ok), 4 - kOk)]);
  const s1 = step(`Zu Konfidenzintervallen vom Niveau ${b}: Welche Deutungen sind richtig? Wähle alle aus.`, [{ t: "choice", options: sel.map((x) => x.t), answer: sel.flatMap((x, i) => (x.ok ? [i] : [])), multiple: true, mistakes: sel.map((x, i) => ({ option: i, message: x.msg })) }],
    `Beim Niveau ${b}: Was ist fest, p oder die Grenzen?`, `${kOk} richtig`,
    [wl("Prüfen", "Das Niveau beschreibt, wie oft das Verfahren ein Intervall liefert, das p überdeckt. p ist fest, die Grenzen sind zufällig.", undefined, sel.map((x) => `${x.t}: ${x.ok ? "richtig" : "falsch"}`))]);
  const b2 = pick(rng, [68.3, 90, 95, 99].filter((v) => v !== beta));
  const lower = b2 < beta;
  const ownOpts = [`sinkt auf etwa ${bT(b2)}`, `steigt auf etwa ${bT(b2)}`, `bleibt bei etwa ${bT(beta)}`, `sinkt auf etwa ${bT(Math.round((beta - b2) * 10) / 10 || 1)}`];
  const rightText = lower ? ownOpts[0] : ownOpts[1];
  const c2 = choiceBalPick(rng, { text: rightText, ok: true }, [lower ? ownOpts[1] : ownOpts[0], ownOpts[2], ownOpts[3]].map((t): MOpt => ({ text: t, ok: false, msg: t === ownOpts[2] ? "Ein anderes Niveau liefert andere Intervalle und eine andere Überdeckungsrate." : "Vergleiche die beiden Niveaus: Ein kleineres Niveau liefert kürzere Intervalle und damit eine kleinere Überdeckungsrate." })), 3);
  const s2 = step(`Statt des Niveaus ${b} wird das Niveau ${bT(b2)} gewählt. Wie ändert sich die erwartete Überdeckungsrate?`, [c2.content], `Vergleiche ${b} mit ${bT(b2)}: Wird das Intervall kürzer oder länger?`, rightText,
    [wl("Niveau und Rate", "Die erwartete Überdeckungsrate stimmt etwa mit dem Niveau überein.", `${bTex(beta)}\\;\\to\\;${bTex(b2)}`)]);
  const e = retry(() => { const N = pick(rng, [100, 200, 500, 1000]); const bb = pick(rng, [90, 95, 99]); const v = (N * bb) / 100; return Math.abs(v - Math.round(v)) < 1e-9 ? { N, bb, v } : null; });
  const s3 = { ...step(`Wie viele von ${e.N} Intervallen zum Niveau ${bT(e.bb)} erwartest du?`, [text("erwartet: ", nf(e.v, { unit: "Intervalle", mistakes: [mis(e.N - e.v, "Das ist die Zahl der Intervalle, die p nicht überdecken.", "Das Niveau gibt den Anteil der überdeckenden Intervalle an.", "Rechne mit dem Niveau.")] }))],
    `Bei ${e.N} Intervallen und Niveau ${bT(e.bb)}: Wie viele erwartest du?`, String(e.v),
    [wl("Erwartung", "Erwartet wird die Anzahl der Intervalle mal das Niveau.", `${e.N}\\cdot ${bTex(e.bb)}=${e.v}\\,\\text{Intervalle}`)]), hintRetry: `Das Niveau ${bT(e.bb)} entspricht dem Anteil ${dT(e.bb / 100, 2)}. Multipliziere mit ${e.N}.` };
  return { steps: [s1, s2, s3], context: `ueb 3 ${beta} ${b2} ${e.N}` };
}
export const ueberdeckungBlock: BlockDef = blk("konfint-ueberdeckung", (level, rng) => (level === 1 ? uebS1(rng) : level === 2 ? uebS2(rng) : uebS3(rng)));

// ===========================================================================
// konfint-simulation

const betaRound = (v: number): number => cl(v, 3);
/** Toleranzband der Überdeckungsrate bei N Wiederholungen: Vereinigung beider exakter Raten ± 4 Standardfehler */
function covBand(p: number, n: number, z: number, N: number): { band: [number, number]; P1: number; P2: number } {
  const P1 = coverageExact(p, n, z, "approx"), P2 = coverageExact(p, n, z, "wilson");
  const lo = Math.min(P1, P2) - 4 * Math.sqrt((Math.min(P1, P2) * (1 - Math.min(P1, P2))) / N);
  const hi = Math.max(P1, P2) + 4 * Math.sqrt((Math.max(P1, P2) * (1 - Math.max(P1, P2))) / N);
  return { band: [Math.floor(lo * 1000) / 1000, Math.min(1, Math.ceil(hi * 1000) / 1000)], P1, P2 };
}
const SORT_CARDS = (n: number, p: number, v: number): string[] => v === 0
  ? [`Eine zufällige Trefferzahl für n = ${n} und p = ${pT(p)} erzeugen`, "Die relative Häufigkeit h = Treffer : n berechnen", "Das Intervall $h\\pm z\\cdot\\sqrt{\\frac{h\\,(1-h)}{n}}$ bilden", "Prüfen, ob p im Intervall liegt", "Den Anteil der überdeckenden Intervalle bestimmen"]
  : [`Für n = ${n} und p = ${pT(p)} eine Stichprobe zufällig ziehen und die Treffer zählen`, "Aus der Trefferzahl die relative Häufigkeit h bestimmen", "Daraus das Konfidenzintervall $h\\pm z\\cdot\\sqrt{\\frac{h\\,(1-h)}{n}}$ berechnen", "Feststellen, ob p im Intervall liegt", "Auswerten, bei welchem Anteil der Wiederholungen das der Fall war"];
function simS1(rng: Rng): Draft {
  const n = pick(rng, [50, 80, 100, 150, 200]);
  const p = pick(rng, [0.3, 0.4, 0.5, 0.6, 0.7]);
  const v = pick(rng, [0, 1]);
  const beta = pick(rng, [68.3, 90, 95, 95.4, 99, 99.7]);
  const cards = SORT_CARDS(n, p, v);
  const order = retry(() => { const o = shuffle(rng, cards.map((_, i) => i)); return o.some((x, i) => x !== i) && o[0] !== 0 ? o : null; });
  const sortC: Content = { t: "sort", items: order.map((i) => cards[i]), answer: [0, 1, 2, 3, 4].map((i) => order.indexOf(i)), direction: "Der Ablauf der Simulation von oben (zuerst) nach unten (zuletzt)" };
  const intro = text(`Man will mit dem eigenen Gerät die Überdeckungsrate des Konfidenzintervalls zum Niveau ${bT(beta)} simulieren: Eine Stichprobe vom Umfang n = ${n} wird mit der Trefferwahrscheinlichkeit p = ${pT(p)} gezogen, das Konfidenzintervall wird berechnet. Dies wird oft wiederholt.`);
  const s1 = { ...step("Bringe den Ablauf einer Wiederholung und der Auswertung in die richtige Reihenfolge.", [sortC], `Bei n = ${n} und p = ${pT(p)}: Was entsteht zuerst, die Trefferzahl oder das Intervall?`, "erzeugen, h, Intervall, prüfen, Anteil",
    [wl("Ablauf", "Aus der zufälligen Trefferzahl entsteht h, daraus das Intervall; dann wird geprüft, ob p darin liegt, und zum Schluss ausgezählt.", undefined, cards.map((c, i) => `${i + 1}. ${c.replace(/\$[^$]*\$/g, "h ± z · √(h(1 − h) : n)")}`))]), hintRetry: `Zuerst wird für n = ${n} und p = ${pT(p)} eine Stichprobe gezogen und die Treffer gezählt. Was rechnest du daraus aus?` };
  const exp = betaRound(beta / 100);
  const s2 = step("Welchen Anteil überdeckender Intervalle erwartest du ungefähr? Gib ihn als Dezimalzahl an.", [text("erwarteter Anteil ≈ ", nf(exp, { tolerance: 0.03, mistakes: [mis(cl(1 - exp, 4), "Das ist der Anteil der Intervalle, die p nicht überdecken.", "Das Niveau ist der Anteil der überdeckenden Intervalle.", "Rechne mit dem Niveau.")].filter((m) => Math.abs(m.value - exp) > 0.04) }))],
    `Niveau ${bT(beta)}: Welchen Anteil überdeckender Intervalle erwartest du?`, dT(exp, 3).replace(/0+$/, "").replace(/,$/, ""),
    [wl("Erwartung", "Das Niveau ist die erwartete Überdeckungsrate des Verfahrens.", `${bTex(beta)}=${dX(exp, 3).replace(/0+$/, "").replace(/\{,\}$/, "")}`)]);
  return { intro: [intro], steps: [s1, s2], context: `sim 1 ${n} ${p} ${beta} ${v}` };
}
function simS2(rng: Rng): Draft {
  const g = retry(() => {
    const p = pick(rng, [0.3, 0.4, 0.5, 0.6, 0.7]);
    const n = pick(rng, [50, 80, 100, 150, 200]);
    const z = pick(rng, [1.64, 1.96, 2]);
    const N = pick(rng, [500, 1000, 2000]);
    const b = covBand(p, n, z, N);
    if (b.band[1] - b.band[0] > 0.06 || b.band[1] - b.band[0] < 0.015) return null;
    return { p, n, z, N, ...b };
  });
  const { p, n, z, N, band, P1 } = g;
  const beta = zT(z) === "1,64" ? 90 : zT(z) === "1,96" ? 95 : 95.4;
  const intro = text(`Simuliere ${N} Stichproben vom Umfang n = ${n} mit der Trefferwahrscheinlichkeit p = ${pT(p)}. Berechne zu jeder Stichprobe das Konfidenzintervall nach der Näherungsformel h ± z · √(h(1 − h) : n) mit z = ${zT(z)} (Niveau ${bT(beta)}).`);
  const s1 = step(`Bestimme den Anteil der ${N} Intervalle, die p überdecken. Gib den Anteil als Dezimalzahl an.`, [text("Anteil = ", nf(cl(P1, 4), { accept: `x >= ${band[0]} and x <= ${band[1]}`, mistakes: [mis(cl(1 - P1, 4), "Das ist der Anteil der Intervalle, die p nicht überdecken.", "Gefragt ist der Anteil derjenigen, die p überdecken.", "Zähle die Intervalle mit p im Intervall.")] }))],
    `Bei ${N} Wiederholungen mit n = ${n}: Wie nah am Niveau ${bT(beta)} darf der Anteil liegen?`, `etwa ${dT(P1, 3)}`,
    [wl("Ergebnis", `Erwartet wird etwa ${dT(P1, 3)}. Das Ergebnis deiner Simulation darf im Bereich von ${dT(band[0], 3)} bis ${dT(band[1], 3)} liegen.`)]);
  const mkOpts = (): MOpt[] => {
    const lo = band[0], hi = band[1];
    const below = [cl(lo - 0.045, 3), cl(lo - 0.1, 3)].filter((v) => v > 0.3);
    const above = hi < 0.985 ? [1] : [];
    const okV = cl((lo + hi) / 2 + (rng() - 0.5) * (hi - lo) * 0.5, 3);
    const bad = shuffle(rng, [...below.map((v) => ({ v, hi: false })), ...above.map((v) => ({ v, hi: true })), { v: cl(lo - 0.07, 3), hi: false }]).slice(0, 3);
    return [{ text: dT(okV, 3), ok: true }, ...bad.map((x): MOpt => ({ text: dT(x.v, 3), ok: false, msg: x.hi ? "Ein Anteil von 1 ist praktisch ausgeschlossen: Das Niveau liegt unter 100 %, einzelne Intervalle verfehlen p." : "Das liegt deutlich unter dem Anteil, der bei dieser Anzahl von Wiederholungen zu erwarten ist." }))];
  };
  const opts = mkOpts();
  const s2 = step(`Bei ${N} Wiederholungen: Welches Ergebnis ist für den Anteil der überdeckenden Intervalle plausibel?`, [choiceOpts(rng, opts)], `Bei ${N} Wiederholungen: Wie weit darf der Anteil vom Niveau ${bT(beta)} abweichen?`, opts[0].text,
    [wl("Plausibel", `Plausibel sind Werte nahe der Überdeckungsrate ${dT(P1, 3)} (Bereich ${dT(band[0], 3)} bis ${dT(band[1], 3)}).`)]);
  return { intro: [intro], steps: [s1, s2], context: `sim 2 ${p} ${n} ${z} ${N}` };
}
const SIM_C: Concept[] = [
  { q: "Warum liegt die Überdeckungsrate der Näherungsformel bei kleinem n oder bei p nahe 0 oder 1 oft unter dem Niveau?", ok: ["Dort ist die Näherung mit h statt p unter der Wurzel zu ungenau.", "Die Näherungsformel setzt h statt p unter die Wurzel; dort ist das ungenau und die Intervalle sind zu kurz.", "Mit h statt p werden die Intervalle dort zu kurz und verfehlen p öfter als erlaubt."], bad: [{ t: "Dort ist die Simulation falsch programmiert, weil das Gerät zu wenige Stellen rechnet.", msg: "Die Abweichung liegt an der Näherungsformel, nicht an einem Programmierfehler." }, { t: "Dort wird das Niveau von der Formel automatisch auf einen kleineren Wert gesetzt.", msg: "Das Niveau ist vorgegeben und ändert sich nicht." }, { t: "Dort liefert der Zufallsgenerator schlechtere Zufallszahlen.", msg: "Der Zufallsgenerator arbeitet überall gleich gut." }, { t: "Dort sind die Stichproben zu klein für Intervalle.", msg: "Intervalle lassen sich auch bei kleinem n berechnen; sie sind nur weniger zuverlässig." }], hint: "Was steht bei der Näherung unter der Wurzel, h oder p?", why: "Die Näherungsformel setzt h statt p unter die Wurzel. Bei kleinem n und extremem p ist das ungenau." },
  { q: "Bei nur zehn Wiederholungen schwankt der Anteil der überdeckenden Intervalle …", ok: ["stark: Er kann deutlich vom Niveau abweichen.", "stark von Durchgang zu Durchgang, denn zehn Werte sind wenig."], bad: [{ t: "gar nicht: Er ist dann bei jedem Durchgang genau das Niveau.", msg: "Bei zehn Zufallswerten ist der Anteil ein Bruch mit Nenner 10 und kann nicht genau das Niveau sein." }, { t: "kaum, denn jedes Intervall enthält p.", msg: "Nicht jedes Intervall überdeckt p; das Niveau liegt unter 100 %." }, { t: "nie nach oben, nur nach unten, weil das Niveau eine Obergrenze ist.", msg: "Er kann nach oben und nach unten abweichen." }, { t: "nur wenig, weil das Niveau es festlegt.", msg: "Das Niveau legt nur die erwartete Überdeckungsrate fest, nicht das einzelne Ergebnis." }], hint: "Wie viele verschiedene Anteile sind bei zehn Wiederholungen möglich?", why: "Bei wenigen Wiederholungen streut der Anteil stark." },
  { q: "Was bewirkt es, die Zahl der Wiederholungen zu erhöhen?", ok: ["Das Ergebnis wird stabiler und nähert sich der Überdeckungsrate.", "Der Anteil schwankt weniger und liegt näher an der Überdeckungsrate des Verfahrens."], bad: [{ t: "Die Überdeckungsrate des Verfahrens steigt dadurch immer weiter an, bis sie 100 % erreicht.", msg: "Die Überdeckungsrate hängt von n, p und z ab, nicht von der Zahl der Wiederholungen." }, { t: "Die einzelnen Intervalle werden dadurch kürzer und genauer.", msg: "Die Länge der Intervalle hängt vom Stichprobenumfang n ab, nicht von der Zahl der Wiederholungen." }, { t: "Das Niveau sinkt, weil mehr Intervalle p verfehlen.", msg: "Das Niveau ist eine Vorgabe und ändert sich nicht." }, { t: "Die Simulation dauert länger, ändert aber am Ergebnis nichts.", msg: "Mehr Wiederholungen machen das Ergebnis zuverlässiger." }], hint: "Was ändert sich, wenn man öfter wiederholt, und was nicht?", why: "Mehr Wiederholungen verringern die Streuung des Anteils um die Überdeckungsrate." },
];
function simS3(rng: Rng): Draft {
  const [c1, c2] = sample(rng, SIM_C, 2);
  const e = retry(() => {
    const P = pick(rng, [0.9, 0.95, 0.99]);
    const N = pick(rng, [100, 400, 1000, 2500]);
    const v = Math.sqrt((P * (1 - P)) / N);
    return edge(v, 3) ? { P, N, v } : null;
  });
  const s3 = { ...step(`Der Anteil der überdeckenden Intervalle hat die Streuung √(P(1 − P) : N) mit der Überdeckungsrate P = ${pT(e.P)} und N = ${e.N} Wiederholungen. Berechne sie. Runde auf Tausendstel.`, [text("Streuung ≈ ", nf(e.v, { round: 3, mistakes: [mis(cl(e.P * (1 - e.P) / e.N, 4), "Das ist die Varianz. Die Wurzel fehlt noch.", "Die Streuung ist die Wurzel aus P(1 − P) : N.", "Ziehe die Wurzel.")] }))],
    `Mit P = ${pT(e.P)} und N = ${e.N}: Wie groß ist P(1 − P) : N?`, dT(e.v, 3),
    [wl("Streuung", "Mit P und N eingesetzt:", `\\sqrt{\\frac{${dX(e.P, 2)}\\cdot ${dX(1 - e.P, 2)}}{${e.N}}}\\approx ${dX(e.v, 3)}`)]), hintRetry: `P · (1 − P) = ${pT(e.P)} · ${pT(cl(1 - e.P, 6))} = ${pT(cl(e.P * (1 - e.P), 6))}. Teile das durch N = ${e.N}.` };
  void [pX, edgeAll];
  return { steps: [conceptStep(rng, c1), conceptStep(rng, c2), s3], context: `sim 3 ${c1.q.slice(0, 12)} ${c2.q.slice(0, 12)} ${e.P} ${e.N}` };
}
export const simulationBlock: BlockDef = blk("konfint-simulation", (level, rng) => (level === 1 ? simS1(rng) : level === 2 ? simS2(rng) : simS3(rng)));
