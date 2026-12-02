// Jahrgang 12/13 · Kapitel 10 (Datei a): normmod-glockenform-erkennen, normmod-histogramm-dichte (10.2).
// Siehe scratchpad q/DESIGN-KAP10.md. Bausteine: util-k12-k10.ts (histData, histBars), util-k12-k10a.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { blk, choiceOpts, nf, pick, randInt, retry, selGap, shuffle, tableOf, text, wl, type MOpt } from "./util-k12-k8";
import { roundDec } from "./util-k12-k9";
import { dText, step } from "./util-k12-k9a";
import { cl } from "./util-k12-k2c";
import { histBars, histData, normPdf, type HistClass, type HistKind } from "./util-k12-k10";
import { choiceBal, choiceBalPick, fmtD, mis } from "./util-k12-k10a";

type Draft = ReturnType<BlockDef["generate"]>;
const tN = (v: number): string => String(cl(v, 6)).replace(".", ",").replace("-", "−");
const tx = (v: number): string => String(cl(v, 6)).replace(".", "{,}");

// ===========================================================================
// normmod-glockenform-erkennen

/** Histogramm-Daten: Klassen [a0 + i·w; …) mit gemeinsamer Normierung Dichte = Anzahl : (n · w) */
function histClasses(counts: number[], a0: number, w: number): HistClass[] {
  const n = counts.reduce((s, c) => s + c, 0);
  return counts.map((c, i) => ({ a: a0 + i * w, b: a0 + (i + 1) * w, h: c / (n * w) }));
}
/** auf genau n Werte bringen (Differenz bei der höchsten Klasse) */
function fixSum(counts: number[], n: number): number[] {
  const out = [...counts];
  let d = n - out.reduce((s, c) => s + c, 0);
  const idx = out.indexOf(Math.max(...out));
  out[idx] = Math.max(1, out[idx] + d);
  d = n - out.reduce((s, c) => s + c, 0);
  if (d !== 0) { const j = out.findIndex((c, i) => i !== idx && c + d > 0); if (j >= 0) out[j] += d; }
  return out;
}
function gfStufe1(rng: Rng): Draft {
  const K = 8, w = pick(rng, [1, 2]), a0 = pick(rng, [10, 20, 30, 40]);
  const mu = a0 + (K * w) / 2 + pick(rng, [-0.5, 0, 0.5]) * w, sg = pick(rng, [1.3, 1.5, 1.7]) * w;
  const kinds: HistKind[] = shuffle(rng, ["normal", "skewed", "bimodal"]);
  const sets = kinds.map((k) => histData(k, { mu, sigma: sg, a0, w, k: K, n: 200 }, rng));
  const base = kinds.map((_k, i) => histClasses(sets[i], a0, w));
  const hMax = Math.max(...base.flatMap((b) => b.map((c) => c.h)));
  const ref = histBars(base[sets.findIndex((s) => Math.max(...s) === Math.max(...sets.map((x) => Math.max(...x))))], { hideY: true });
  const cards = base.map((cl0) => histBars(cl0, { hideY: true, yStep: ref.yStep, yMax: ref.yMax, xLabel: "Messwert" }));
  void hMax;
  const L = ["A", "B", "C"];
  const ans = kinds.indexOf("normal");
  const wrongMsg = (k: HistKind): string => (k === "skewed" ? "Die Verteilung ist nicht symmetrisch um den Gipfel." : "Zwei Gipfel passen nicht zu einer Glockenkurve.");
  const s1 = step("Welches Histogramm lässt sich am besten durch eine Normalverteilung beschreiben?", [{ t: "choice", options: L, answer: [ans], cards, mistakes: [0, 1, 2].filter((i) => i !== ans).map((i) => ({ option: i, message: wrongMsg(kinds[i]) })) }],
    `Vergleiche die 3 Histogramme A, B und C: Wo liegen die höchsten Säulen, und sind beide Seiten gleich?`, `Histogramm ${L[ans]}`,
    [wl("Form prüfen", "Eine Normalverteilung hat genau einen Gipfel und ist symmetrisch um ihn.", undefined, kinds.map((k, i) => `${L[i]}: ${k === "normal" ? "ein Gipfel, symmetrisch" : k === "skewed" ? "Gipfel am Rand, nicht symmetrisch" : "zwei Gipfel"}`))]);
  const okR: MOpt[] = [{ text: "Sie ist eingipflig und annähernd symmetrisch.", ok: true }, { text: "Die Säulen steigen bis zur Mitte und fallen dann etwa gleich steil ab.", ok: true }, { text: "Ein Gipfel in der Mitte, beide Seiten fallen ähnlich ab.", ok: true }, { text: "Sie ist eingipflig und annähernd symmetrisch: Beide Seiten fallen vom Gipfel ähnlich ab.", ok: true }];
  const badR: MOpt[] = [{ text: "Die Säulen fallen von links nach rechts ab, der Gipfel liegt am linken Rand.", ok: false, msg: "Dann ist die Verteilung schief; die Glockenkurve ist symmetrisch." },
    { text: "Es gibt zwei getrennte Gipfel mit einer Senke dazwischen.", ok: false, msg: "Eine Normalverteilung hat nur einen Gipfel." },
    { text: "Alle Säulen sind ungefähr gleich hoch, es gibt keinen Gipfel.", ok: false, msg: "Die Normalverteilung hat einen deutlichen Gipfel." },
    { text: "Der Gipfel liegt ganz am rechten Rand, links gibt es kaum Werte.", ok: false, msg: "Dann ist die Verteilung schief; die Glockenkurve ist symmetrisch." },
    { text: "Die Säulen werden nach rechts immer höher.", ok: false, msg: "Eine Glockenkurve fällt nach dem Gipfel wieder ab." },
    { text: "Es gibt keinen erkennbaren Gipfel.", ok: false, msg: "Die Normalverteilung hat einen deutlichen Gipfel." }];
  const rR = choiceBalPick(rng, okR, badR);
  const s2 = step("Wie begründest du deine Wahl?", [rR.content], `Eine Glockenkurve hat 1 Gipfel und ist symmetrisch: Welche der Begründungen nennt das?`, rR.ok.text,
    [wl("Begründung", "Die Glockenkurve hat einen Gipfel und ist symmetrisch zu x = μ.", "\\varphi_{\\mu{;}\\,\\sigma}(\\mu-x)=\\varphi_{\\mu{;}\\,\\sigma}(\\mu+x)")]);
  return { intro: [text("Drei Messreihen mit je 200 Werten sind als Histogramm dargestellt. Die Höhe der Säulen zeigt, wie viele Werte in der Klasse liegen.")], steps: [s1, s2], context: `form 1 ${kinds.join("")}` };
}
const PASST: string[] = ["Körpergröße der Jungen eines Jahrgangs", "Füllmenge von Saftkartons aus einer Anlage", "Messfehler einer Waage bei vielen Wägungen", "Gesamtpunktzahl in einem langen Test", "Durchmesser gefertigter Bolzen", "Schlafdauer Erwachsener in einer Nacht",
  "Länge von Schrauben aus einer Maschine", "Masse von Äpfeln einer Sorte", "Reaktionszeit gesunder Erwachsener", "Körpertemperatur gesunder Menschen am Morgen", "Brenndauer gleichartiger Lampen", "Körpergröße der Mädchen eines Jahrgangs"];
const NICHT: { t: string; why: string; short: string }[] = [
  { t: "Anzahl der Pannen eines Zuges pro Tag", why: "Es kommen nur wenige verschiedene ganze Zahlen vor, meist 0 oder 1: Die Verteilung ist schief.", short: "Es werden nur wenige ganze Zahlen gezählt." },
  { t: "Wartezeit bis zum nächsten Anruf in einer Hotline", why: "Kurze Wartezeiten sind am häufigsten: Die Verteilung fällt von links nach rechts ab.", short: "Kurze Wartezeiten überwiegen deutlich." },
  { t: "Monatliches Einkommen in einer Stadt", why: "Wenige sehr hohe Einkommen ziehen die Verteilung nach rechts: Sie ist stark schief.", short: "Sehr hohe Einkommen sind selten, aber vorhanden." },
  { t: "Schuhgröße in einer gemischten Gruppe aus Männern und Frauen", why: "Es gibt zwei Gruppen mit verschiedenen Mittelwerten: Die Verteilung hat zwei Gipfel.", short: "Zwei Gruppen mischen sich." },
  { t: "Anzahl der Geschwister von Schülerinnen und Schülern", why: "Es kommen nur wenige verschiedene ganze Zahlen vor, meist 0 bis 2: Die Verteilung ist schief.", short: "Es kommen nur wenige Werte vor." },
  { t: "Dauer eines Telefonats", why: "Kurze Gespräche sind am häufigsten, einzelne sind sehr lang: Die Verteilung ist schief.", short: "Wenige Gespräche dauern sehr lang." },
  { t: "Mietpreise in einer Großstadt", why: "Wenige sehr teure Wohnungen ziehen die Verteilung nach rechts: Sie ist schief.", short: "Wenige Wohnungen sind sehr teuer." },
  { t: "Körpergröße in einer Gruppe aus Kindern und Erwachsenen", why: "Es gibt zwei Gruppen mit verschiedenen Mittelwerten: Die Verteilung hat zwei Gipfel.", short: "Kinder und Erwachsene mischen sich." },
  { t: "Anzahl der Würfe bis zur ersten Sechs", why: "Kleine Zahlen sind am häufigsten: Die Verteilung fällt von links nach rechts ab.", short: "Kleine Zahlen überwiegen." },
  { t: "Anzahl der Tore pro Fußballspiel", why: "Es kommen nur wenige verschiedene ganze Zahlen vor, meist 0 bis 4: Die Verteilung ist schief.", short: "Es kommen nur wenige Werte vor." },
];
const FALSCH_GRUND = ["Die Werte liegen alle sehr dicht beieinander.", "Der Mittelwert ist zu groß für eine Normalverteilung, deshalb passt sie nicht.", "Normalverteilungen gibt es nur für Größen, die in Zentimetern gemessen werden.", "Die Stichprobe ist zu groß.", "Die Werte schwanken von Messung zu Messung viel zu wenig.", "Der Mittelwert ist keine ganze Zahl, daher ist eine Normalverteilung ausgeschlossen."];
function gfStufe2(rng: Rng): Draft {
  const k = pick(rng, [1, 2, 3]);
  const rows = shuffle(rng, [...shuffle(rng, PASST).slice(0, k).map((t) => ({ t, passt: true, why: "", short: "" })), ...shuffle(rng, NICHT).slice(0, 4 - k).map((x) => ({ t: x.t, passt: false, why: x.why, short: x.short }))]);
  const tab = tableOf([["Zufallsgröße"], ["Normalverteilung"]], rows.map((r) => [[r.t], [selGap(["passt", "passt nicht"], r.passt ? 0 : 1, { [r.passt ? 1 : 0]: r.passt ? "Diese Größe ist eingipflig und annähernd symmetrisch: Eine Normalverteilung passt." : "Die Verteilung ist nicht eingipflig und symmetrisch: Eine Normalverteilung passt nicht." })]]));
  const s1 = { ...step("Entscheide für jede Größe: Passt eine Normalverteilung als Modell?", [tab], `Prüfe die 4 Größen: Welche haben 1 Gipfel und sind annähernd symmetrisch?`, "Gemessene Größen mit einem Gipfel und symmetrischer Streuung passen; Zählungen mit wenigen Werten, Wartezeiten, Einkommen und gemischte Gruppen passen nicht.",
    [wl("Prüfung", "Eine Normalverteilung passt zu eingipfligen, annähernd symmetrischen Verteilungen.", undefined, rows.map((r) => `${r.t}: ${r.passt ? "passt" : "passt nicht"}`))]),
    hintRetry: `„${rows[0].t}“: Liegt der Gipfel in der Mitte oder fällt sie zur Seite ab? Prüfe so die nächste Zeile.` };
  const first = rows.find((r) => !r.passt)!;
  const bads = shuffle(rng, FALSCH_GRUND).slice(0, 3).map((t) => ({ text: t, ok: false, msg: "Das erklärt nicht, warum die Form der Verteilung nicht zur Glockenkurve passt." } as MOpt));
  const rW = choiceBalPick(rng, [{ text: first.why, ok: true }, { text: first.short, ok: true }], bads, 3);
  const s2 = step(`Warum passt eine Normalverteilung nicht zu „${first.t}“?`, [rW.content], `Bei „${first.t}“: Hat die Verteilung 1 Gipfel oder 2, und ist sie symmetrisch?`, rW.ok.text,
    [wl("Begründung", first.why)]);
  return { steps: [s1, s2], context: "form 2" };
}
const DAUER = [
  { t: "Dauer von Telefonaten", u: "min", p: "Die Dauer" }, { t: "Wartezeit am Schalter", u: "min", p: "Die Wartezeit" }, { t: "Reparaturdauer eines Fahrrads", u: "min", p: "Die Reparaturdauer" },
  { t: "Dauer einer Busfahrt in der Stadt", u: "min", p: "Die Fahrtdauer" }, { t: "Bearbeitungszeit einer Anfrage", u: "h", p: "Die Bearbeitungszeit" },
];
const AUSS3: { t: string; ok: boolean; msg: string }[] = [
  { t: "Eine Normalverteilung ist plausibler, wenn μ weit von der Grenze 0 entfernt ist (etwa μ > 3σ).", ok: true, msg: "Dann liegt kaum Fläche links von 0." },
  { t: "Die Normalverteilung mit denselben μ und σ wie die Daten hat nicht unbedingt auch dieselbe Form.", ok: true, msg: "μ und σ legen nur Lage und Breite fest, nicht die Form." },
  { t: "Bei einer Dauer ist ein Wert unter 0 unmöglich, im Normalverteilungsmodell aber möglich.", ok: true, msg: "Das Modell ordnet auch negativen Werten Wahrscheinlichkeit zu." },
  { t: "Alle Messdaten sind normalverteilt.", ok: false, msg: "Viele Messgrößen sind schief oder haben eine Grenze." },
  { t: "Eine Dauer ist immer normalverteilt, weil sie gemessen wird.", ok: false, msg: "Auch gemessene Größen können schief sein." },
  { t: "Mit x̄ und s ist die Form der Verteilung festgelegt.", ok: false, msg: "x̄ und s beschreiben nur Lage und Streuung." },
  { t: "Eine rechtsschiefe Verteilung wird durch die Normalverteilung gut beschrieben, wenn man genug Daten hat.", ok: false, msg: "Mehr Daten ändern die schiefe Form nicht." },
];
function gfStufe3(rng: Rng): Draft {
  const d = pick(rng, DAUER);
  const xm = Math.round((3 + rng() * 9) * 10) / 10, sMin = Math.ceil(xm * 8) / 10;
  const s = roundDec(sMin + Math.floor(rng() * (Math.floor((1.2 * xm - sMin) * 10) + 1)) / 10, 1);
  const val = cl(xm - 2 * s, 6);
  const s1 = { ...step(`Berechne x̄ − 2s für „${d.t}“. Es gilt x̄ = ${tN(xm)} ${d.u} und s = ${tN(s)} ${d.u} (s mit Division durch n).`, [text("x̄ − 2s = ", nf(val, { unit: d.u, mistakes: [mis(cl(xm + 2 * s, 6), "Es soll von x̄ abgezogen werden: x̄ − 2s.", "Die untere Grenze des 2σ-Bereichs ist x̄ − 2s.", "Ziehe 2s von x̄ ab."), mis(cl(xm - s, 6), "Es sind 2s abzuziehen, nicht nur s.", "Der 2s-Bereich reicht zwei Standardabweichungen nach links.", "Wie oft wird s abgezogen?")].filter((m) => m.value !== val) }))],
    `Mit x̄ = ${tN(xm)} und s = ${tN(s)}: Wie viel ist 2s, und was bleibt von x̄ übrig?`, `${tN(val)} ${d.u}`,
    [wl("Rechnen", `Mit x̄ = ${tN(xm)} ${d.u} und s = ${tN(s)} ${d.u}:`, `\\bar{x}-2s=${tx(xm)}\\,\\text{${d.u}}-2\\cdot ${tx(s)}\\,\\text{${d.u}}=${tx(val)}\\,\\text{${d.u}}`)]),
    hintRetry: `2s = 2 · ${tN(s)} = ${tN(cl(2 * s, 6))} ${d.u}. Diesen Wert ziehst du von x̄ = ${tN(xm)} ${d.u} ab.` };
  const okM: MOpt[] = [{ text: "Das Modell lässt negative Werte zu – bei einer Dauer ist das unmöglich.", ok: true }, { text: "Das Modell ordnet negativen Dauern Wahrscheinlichkeit zu, die es nicht geben kann.", ok: true }, { text: "Negative Dauern sind im Modell möglich, in Wirklichkeit aber nicht.", ok: true }];
  const badM: MOpt[] = [{ text: "Das Modell gilt für negative Zeiten besonders gut, weil der Mittelwert positiv ist.", ok: false, msg: "Negative Dauern gibt es nicht; das Modell passt dort nicht." }, { text: "Die Normalverteilung ist genau richtig, weil x̄ positiv ist.", ok: false, msg: "Ein positives x̄ allein reicht nicht; x̄ − 2s liegt unter 0." },
    { text: "Negative Dauern kommen im Modell nicht vor, es sind nur positive Werte möglich.", ok: false, msg: "Die Normalverteilung ordnet jedem Wert eine positive Dichte zu, auch negativen." }, { text: "Das Modell ist gut, weil s kleiner als x̄ ist.", ok: false, msg: "Hier ist s größer als x̄ : 2: Der 2s-Bereich reicht unter 0." }];
  const rM = choiceBalPick(rng, okM, badM);
  const s2 = step("Was folgt daraus für das Normalverteilungsmodell?", [rM.content], `Mit x̄ = ${tN(xm)} und s = ${tN(s)} ${d.u}: x̄ − 2s reicht unter 0. Was bedeutet das für die Annahme einer Normalverteilung?`, rM.ok.text,
    [wl("Folgerung", `x̄ − 2s liegt unter 0 (${tN(val)} ${d.u}): Der 2s-Bereich des Modells reicht in negative Werte.`, `\\bar{x}-2s=${tx(val)}<0`)]);
  const nk = pick(rng, [1, 2]);
  const sel = [...shuffle(rng, AUSS3.filter((a) => a.ok)).slice(0, nk), ...shuffle(rng, AUSS3.filter((a) => !a.ok)).slice(0, 3 - nk)];
  const s3 = step("Welche Aussagen sind richtig?", [choiceOpts(rng, sel.map((a) => ({ text: a.t, ok: a.ok, ...(a.ok ? {} : { msg: a.msg }) })), true)], `Von den 3 Aussagen: Welche beschreiben die Grenzen des Modells?`, "Richtig sind die Aussagen, die die Grenzen des Modells beschreiben.",
    [wl("Prüfung", "Jede Aussage wird am Modell geprüft.", undefined, sel.map((a) => `${a.t}: ${a.ok ? "richtig" : "falsch"}`))]);
  return { intro: [text(`${d.p} wird gemessen („${d.t}“). Die Messreihe hat den Mittelwert x̄ = ${tN(xm)} ${d.u} und die Standardabweichung s = ${tN(s)} ${d.u}. Man erwägt eine Normalverteilung mit μ = x̄ und σ = s als Modell.`)], steps: [s1, s2, s3], context: `form 3 ${d.t}` };
}
export const glockenformBlock: BlockDef = blk("normmod-glockenform-erkennen", (level, rng) => (level === 1 ? gfStufe1(rng) : level === 2 ? gfStufe2(rng) : gfStufe3(rng)));

// ===========================================================================
// normmod-histogramm-dichte

/** Normalverteilte Stichprobe mit n Werten (Summe genau n), Klassen [a0 + i·w; …) */
function sample(rng: Rng, n: number, w: number, K: number, a0: number, mu: number, sg: number, kind: HistKind = "normal"): number[] {
  return fixSum(histData(kind, { mu, sigma: sg, a0, w, k: K, n }, rng), n);
}
function hdStufe1(rng: Rng): Draft {
  const { cnt, a0, mu, sg } = retry(() => {
    const a00 = pick(rng, [10, 20, 30, 40]);
    const sgx = pick(rng, [1.8, 2.0, 2.2]);
    const mux = a00 + 4 + pick(rng, [-0.5, 0, 0.5]);
    const c = sample(rng, 50, 1, 8, a00, mux, sgx);
    return Math.max(...c) <= 9 && Math.min(...c) >= 0 && c.filter((x) => x >= 2).length >= 5 ? { cnt: c, a0: a00, mu: mux, sg: sgx } : null;
  });
  const cls = histClasses(cnt, a0, 1);
  const pic = histBars(cls, { overlay: { mu, sigma: sg }, yStep: 0.02, yMax: 0.2, xLabel: "Messwert", yLabel: "Dichte" });
  const idx = pick(rng, cnt.map((c, i) => (c >= 2 ? i : -1)).filter((i) => i >= 0));
  const h = cls[idx].h;
  const s1 = step(`Lies die relative Häufigkeit der Klasse [${a0 + idx}; ${a0 + idx + 1}) ab.`, [text("relative Häufigkeit = ", nf(cl(h, 4), { mistakes: [mis(cl(h * 100, 4), "Das ist der Wert in Prozent; hier ist der Anteil als Dezimalzahl gefragt.", `Der Anteil ${tN(h)} entspricht ${tN(cl(h * 100, 2))} %.`, "Gib den Anteil als Dezimalzahl an."), mis(cnt[idx], "Das ist die Anzahl der Werte; die relative Häufigkeit ist die Anzahl geteilt durch 50.", "Die Säulenhöhe ist schon die relative Häufigkeit (Breite 1).", "Lies die Höhe an der y-Achse ab.")].filter((m) => Math.abs(m.value - h) > 1e-9) }))],
    `Die Klasse [${a0 + idx}; ${a0 + idx + 1}) ist 1 breit: Was liest du für die Höhe an der y-Achse ab?`, dText(h),
    [wl("Ablesen", `Die Klasse hat die Breite 1 und die Höhe ${tN(h)}; die Fläche des Rechtecks ist die relative Häufigkeit.`, `A=b\\cdot h=1\\cdot ${tx(h)}=${tx(h)}`)]);
  const j0 = Math.min(idx, 7), len = pick(rng, [2, 3]);
  const jj = Math.min(j0, 8 - len);
  const sumH = cl(cls.slice(jj, jj + len).reduce((s, c) => s + c.h, 0), 4);
  const s2 = { ...step(`Wie groß ist der Anteil der Werte in [${a0 + jj}; ${a0 + jj + len})?`, [text("Anteil = ", nf(sumH, { mistakes: [mis(cl(cls[jj].h, 4), "Das ist nur die erste Klasse; die Klassen müssen addiert werden.", "Alle Klassen im Bereich gehören dazu.", "Addiere die Flächen der Rechtecke.")].filter((m) => Math.abs(m.value - sumH) > 1e-9) }))],
    `Bei Klassenbreite 1 ist jede Höhe schon ein Anteil: Welche Höhen addierst du für [${a0 + jj}; ${a0 + jj + len})?`, dText(sumH),
    [wl("Addieren", "Bei Klassenbreite 1 ist jede Höhe schon die relative Häufigkeit.", `${cls.slice(jj, jj + len).map((c) => tx(c.h)).join("+")}=${tx(sumH)}`)]),
    hintRetry: len === 3
      ? `${dText(cls[jj].h)} + ${dText(cls[jj + 1].h)} = ${dText(cl(cls[jj].h + cls[jj + 1].h, 6))}. Die Höhe der dritten Klasse kommt noch dazu.`
      : `Die erste Klasse im Bereich hat die Höhe ${dText(cls[jj].h)}. Addiere die Höhe der zweiten Klasse dazu.` };
  const q = pick(rng, [0, 1, 2]);
  const qs: { ins: string; ok: string[]; bads: string[]; ex: string; w: string }[] = [
    { ins: "Die Kurve gehört zu einer Normalverteilung. Wie groß ist die Fläche unter der ganzen Kurve?", ok: ["Die Fläche ist genau 1, wie bei jeder Verteilung.", "Die Fläche unter der ganzen Kurve ist 1, wie bei jeder Verteilung.", "Sie beträgt 1, denn alle Wahrscheinlichkeiten ergeben 1."], bads: ["Die Fläche ist 0,5, denn es zählt nur die Hälfte.", "Die Fläche ist 100, denn alle Werte zählen.", "Die Fläche hängt von σ ab und ist mal größer, mal kleiner.", "Die Fläche ist 50, so groß wie die Zahl der Werte."], ex: "1", w: "\\int_{-\\infty}^{\\infty}\\varphi(x)\\,\\mathrm{d}x=1" },
    { ins: "Wie groß ist die Fläche unter der Kurve links von μ?", ok: ["Die Fläche ist 0,5, denn die Kurve ist symmetrisch.", "Links von μ liegt die Hälfte der Fläche, also 0,5.", "Genau die Hälfte der Fläche, nämlich 0,5."], bads: ["Die Fläche ist 1, denn die ganze Kurve zählt.", "Die Fläche ist 0, denn bei μ liegt der Gipfel.", "Die Fläche hängt von σ ab und ist mal größer, mal kleiner.", "Die Fläche ist 0,25, denn es zählt nur ein Viertel."], ex: "0,5", w: "P(X\\le\\mu)=0{,}5" },
    { ins: "Wie groß ist die Summe der Flächen aller Rechtecke?", ok: ["Die Summe ist 1, denn alle Anteile ergeben zusammen 1.", "Alle relativen Häufigkeiten ergeben zusammen 1, also ist die Summe 1.", "Sie beträgt genau 1, denn jede Fläche ist ein Anteil."], bads: ["Die Summe ist 50, so groß wie die Zahl der Werte.", "Die Summe ist 0,5, denn nur die Hälfte der Werte zählt.", "Die Summe hängt von der Klassenzahl ab und ist mal größer, mal kleiner.", "Die Summe ist 100, denn alle Prozente zählen."], ex: "1", w: "\\text{Summe der relativen Häufigkeiten}=1" },
  ];
  const Q = qs[q];
  const s3 = step(Q.ins, [choiceBal(rng, Q.ok.map((t) => ({ text: t, ok: true })), Q.bads.map((t) => ({ text: t, ok: false, msg: t.includes("50") ? "Das ist die Zahl der Werte; die Flächen sind relative Häufigkeiten." : "Die Gesamtfläche ist 1; links von μ liegt die Hälfte." })), 3)], `Alle Anteile zusammen ergeben 1: Welche Fläche gehört dann zur ganzen Verteilung bzw. zu einer Hälfte?`, Q.ex,
    [wl("Fläche", q === 1 ? "Die Kurve ist symmetrisch zu x = μ: Links und rechts liegt je die Hälfte der Fläche." : "Die Gesamtfläche unter einer Dichtekurve bzw. aller Rechtecke ist 1.", Q.w)]);
  return { intro: [text(`50 Messwerte sind in Klassen der Breite 1 eingeteilt. Die Säulenhöhe ist die Dichte; die Kurve ist die Dichte der passenden Normalverteilung.`), pic], steps: [s1, s2, s3], context: `dichte 1 ${a0}` };
}
function hdStufe2(rng: Rng): Draft {
  const { cnt, a0, mu, sg } = retry(() => {
    const a00 = pick(rng, [10, 20, 30, 40]);
    const sgx = pick(rng, [3.6, 4.2, 4.8]);
    const mux = a00 + 8 + pick(rng, [-1, 0, 1]);
    const c = sample(rng, 50, 2, 8, a00, mux, sgx);
    return Math.max(...c) <= 9 && c.filter((x) => x >= 2).length >= 5 ? { cnt: c, a0: a00, mu: mux, sg: sgx } : null;
  });
  const cls = histClasses(cnt, a0, 2);
  const pic = histBars(cls, { overlay: { mu, sigma: sg }, yStep: 0.01, yMax: 0.1, xLabel: "Messwert", yLabel: "Dichte" });
  const idx = pick(rng, cnt.map((c, i) => (c >= 2 ? i : -1)).filter((i) => i >= 0 && i < 7));
  const h1 = cls[idx].h, a1 = cl(2 * h1, 4);
  const s1 = step(`Bestimme den Anteil der Klasse [${a0 + 2 * idx}; ${a0 + 2 * idx + 2}).`, [text("Anteil = ", nf(a1, { mistakes: [mis(cl(h1, 4), "Die Höhe ist die Dichte; Anteil = Höhe · Breite.", "Die Klasse ist 2 breit: Die Fläche ist Breite mal Höhe.", "Multipliziere die Höhe mit der Klassenbreite."), mis(cnt[idx], "Das ist die Anzahl der Werte; gefragt ist der Anteil.", "Der Anteil ist die Fläche des Rechtecks.", "Lies die Höhe ab und multipliziere mit der Breite.")].filter((m) => Math.abs(m.value - a1) > 1e-9) }))],
    `Die Klasse [${a0 + 2 * idx}; ${a0 + 2 * idx + 2}) ist 2 breit: Welche Höhe liest du ab?`, dText(a1),
    [wl("Fläche", `Die Klasse hat die Breite 2 und die Höhe ${tN(h1)}:`, `A=b\\cdot h=2\\cdot ${tx(h1)}=${tx(a1)}`)]);
  const len = 2, j = Math.min(idx, 8 - len);
  const sum2 = cl(cls.slice(j, j + len).reduce((s, c) => s + 2 * c.h, 0), 4);
  const s2 = { ...step(`Wie groß ist der Anteil der Werte in [${a0 + 2 * j}; ${a0 + 2 * j + 2 * len})?`, [text("Anteil = ", nf(sum2, { mistakes: [mis(cl(2 * cls[j].h, 4), "Das ist nur die erste Klasse; beide Klassen gehören dazu.", "Alle Klassen im Bereich gehören dazu.", "Addiere die Flächen der beiden Rechtecke.")].filter((m) => Math.abs(m.value - sum2) > 1e-9) }))],
    `Beide Klassen sind 2 breit: Welche zwei Flächen addierst du für [${a0 + 2 * j}; ${a0 + 2 * j + 2 * len})?`, dText(sum2),
    [wl("Addieren", "Jede Klasse hat die Breite 2:", `2\\cdot ${tx(cls[j].h)}+2\\cdot ${tx(cls[j + 1].h)}=${tx(sum2)}`)]),
    hintRetry: `2 · ${dText(cls[j].h)} = ${dText(cl(2 * cls[j].h, 6))}. Die Fläche der zweiten Klasse kommt noch dazu.` };
  const pool = [sum2, cl(sum2 / 2, 4), cl(cls[j].h, 4), cl(2 * sum2, 4), 1, cl(sum2 + 0.1, 4), cl(sum2 - 0.1, 4)].filter((v, i, a) => v > 0 && v !== sum2 && a.indexOf(v) === i);
  const s3 = step(`Die Fläche unter der Kurve von ${a0 + 2 * j} bis ${a0 + 2 * j + 2 * len} ist etwa …`, [choiceBal(rng, { text: dText(sum2), ok: true }, pool.map((v) => ({ text: dText(v), ok: false, msg: v === 1 ? "Die ganze Fläche ist 1; gefragt ist ein Teil davon." : v === cl(2 * sum2, 4) ? "Das ist doppelt so viel wie die Rechtecke." : "Die Fläche unter der Kurve ist etwa so groß wie die Fläche der Rechtecke in diesem Bereich." })), 3)],
    `Vergleiche die Fläche unter der Kurve von ${a0 + 2 * j} bis ${a0 + 2 * j + 2 * len} mit den beiden Rechtecken: gleich, größer oder kleiner?`, dText(sum2),
    [wl("Vergleich", "Die Kurve beschreibt die Rechtecke gut: Die Fläche unter ihr in diesem Bereich ist etwa so groß wie die Fläche der beiden Rechtecke.", `A\\approx ${tx(sum2)}`)]);
  return { intro: [text("50 Messwerte sind in Klassen der Breite 2 eingeteilt. Die Säulenhöhe ist die Dichte (Anteil je Einheit); die Kurve ist die passende Normalverteilung."), pic], steps: [s1, s2, s3], context: `dichte 2 ${a0}` };
}
function hdStufe3(rng: Rng): Draft {
  const okU: MOpt[] = [{ text: "Nur dann entspricht die Fläche der Rechtecke der relativen Häufigkeit.", ok: true }, { text: "Breitere Klassen enthalten mehr Werte; erst die Fläche (Höhe · Breite) macht Klassen vergleichbar.", ok: true }, { text: "Nur die Fläche, nicht die Höhe, zeigt den Anteil der Werte in einer Klasse.", ok: true }];
  const badU: MOpt[] = [{ text: "Damit die Säulen schöner aussehen und besser zu vergleichen sind.", ok: false, msg: "Es geht nicht um das Aussehen, sondern um den Vergleich der Klassen." }, { text: "Dann ist die Summe aller Höhen gleich 1, nicht die Summe der Flächen.", ok: false, msg: "Gleich 1 ist die Summe der Flächen, nicht der Höhen." }, { text: "Weil bei breiten Klassen die Höhen größer werden müssen, damit alles passt.", ok: false, msg: "Bei gleicher Anzahl sinkt die Höhe, wenn die Klasse breiter wird." }, { text: "Weil man sonst keine Normalverteilung einzeichnen kann, die zu den Säulen passt.", ok: false, msg: "Das hat mit der Normalverteilung nichts zu tun, sondern mit dem Vergleich der Klassen." }];
  const rU = choiceBalPick(rng, okU, badU);
  const s1 = step("Warum braucht man bei ungleichen Klassenbreiten ein Histogramm mit Dichte (Höhe = relative Häufigkeit : Breite)?", [rU.content], `Vergleiche 2 Klassen mit verschiedener Breite: Was soll die Fläche eines Rechtecks zeigen?`, rU.ok.text,
    [wl("Fläche", "Mit der Dichte als Höhe ist die Fläche eines Rechtecks gleich der relativen Häufigkeit; ohne Dichte täuschen breite Klassen große Häufigkeiten vor.", "\\text{Höhe}=\\frac{\\text{relative Häufigkeit}}{\\text{Breite}}")]);
  const b = pick(rng, [5, 10, 20]), hVals = b === 5 ? [0.02, 0.04, 0.06, 0.08, 0.1] : b === 10 ? [0.01, 0.02, 0.03, 0.04, 0.05] : [0.005, 0.01, 0.015, 0.02, 0.025];
  const hh = pick(rng, hVals), lo = pick(rng, [10, 20, 30, 40, 50]), an = cl(b * hh, 4);
  const s2 = step(`Eine Klasse [${lo}; ${lo + b}) hat die Höhe ${dText(hh)}. Welchen Anteil hat sie?`, [text("Anteil = ", nf(an, { mistakes: [mis(hh, "Die Höhe ist die Dichte; Anteil = Höhe · Breite.", "Die Klasse ist " + b + " breit.", "Multipliziere die Höhe mit der Breite."), mis(cl(hh * 100, 4), "Das wäre die Höhe in Prozent; gesucht ist Höhe mal Breite.", "Der Anteil ist die Fläche des Rechtecks.", "Multipliziere Höhe und Breite.")].filter((m) => Math.abs(m.value - an) > 1e-9) }))],
    `Die Klasse ist ${b} breit und die Höhe ${dText(hh)}: Welches Produkt ergibt den Anteil?`, dText(an), [wl("Fläche", `Die Klasse hat die Breite ${b} und die Höhe ${tN(hh)}:`, `A=b\\cdot h=${b}\\cdot ${tx(hh)}=${tx(an)}`)]);
  // schlecht passende Kurve
  const mode = pick(rng, ["right", "left", "narrow", "wide", "skew"] as const);
  const { cnt, a0, mu, sg } = retry(() => {
    const a00 = pick(rng, [10, 20, 30, 40]);
    const sgx = pick(rng, [3.6, 4.2, 4.8]);
    const mux = a00 + 8;
    const c = sample(rng, 50, 2, 8, a00, mux, sgx, mode === "skew" ? "skewed" : "normal");
    return Math.max(...c) <= (mode === "skew" ? 15 : 9) && c.filter((x) => x >= 2).length >= 4 ? { cnt: c, a0: a00, mu: mux, sg: sgx } : null;
  });
  const cls = histClasses(cnt, a0, 2);
  const wMean = cls.reduce((s, c) => s + 2 * c.h * ((c.a + c.b) / 2), 0);
  const wVar = cls.reduce((s, c) => s + 2 * c.h * (((c.a + c.b) / 2) - wMean) ** 2, 0);
  const mo = mode === "skew" ? { mu: wMean, sigma: Math.sqrt(wVar) } : mode === "right" ? { mu: mu + 1.3 * sg, sigma: sg } : mode === "left" ? { mu: mu - 1.3 * sg, sigma: sg } : mode === "narrow" ? { mu, sigma: sg / 1.7 } : { mu, sigma: sg * 1.7 };
  const pic = histBars(cls, { overlay: mo, yStep: 0.02, yMax: Math.max(0.1, Math.ceil((1.1 * Math.max(...cls.map((c) => c.h), 1 / (mo.sigma * 2.5066))) / 0.02) * 0.02), xLabel: "Messwert", yLabel: "Dichte" });
  const text3: Record<typeof mode, string> = { right: "Der Mittelwert der Kurve liegt zu weit rechts.", left: "Der Mittelwert der Kurve liegt zu weit links.", narrow: "Die Kurve ist zu schmal: ihr σ ist zu klein.", wide: "Die Kurve ist zu breit: ihr σ ist zu groß.", skew: "Die Daten sind schief, die Kurve ist symmetrisch." };
  const all = (Object.keys(text3) as (typeof mode)[]);
  const msgs: Record<typeof mode, string> = { right: "Vergleiche die Lage des Kurvengipfels mit der Mitte der Säulen.", left: "Vergleiche die Lage des Kurvengipfels mit der Mitte der Säulen.", narrow: "Vergleiche Höhe und Breite der Kurve mit den Säulen.", wide: "Vergleiche Höhe und Breite der Kurve mit den Säulen.", skew: "Prüfe, ob die Säulen symmetrisch um ihren Gipfel liegen." };
  const s3 = step("Die Kurve passt nicht gut zu den Säulen. Woran liegt das?", [choiceBal(rng, { text: text3[mode], ok: true }, all.filter((k) => k !== mode).map((k) => ({ text: text3[k], ok: false, msg: msgs[k] })), 3)],
    `Bei den 50 Werten: Vergleiche Gipfel und Breite der Kurve mit den Säulen, was passt nicht?`, text3[mode],
    [wl("Vergleich", text3[mode], undefined, ["Lage: Gipfel der Kurve und der Säulen vergleichen", "Breite und Höhe: σ der Kurve und der Daten vergleichen"])]);
  void [randInt, normPdf, fmtD, roundDec];
  return { intro: [text("Eine Stichprobe mit 50 Werten ist als Histogramm mit Klassenbreite 2 dargestellt, dazu eine Normalverteilungskurve."), pic], steps: [s1, s2, s3], context: `dichte 3 ${mode}` };
}
export const histogrammDichteBlock: BlockDef = blk("normmod-histogramm-dichte", (level, rng) => (level === 1 ? hdStufe1(rng) : level === 2 ? hdStufe2(rng) : hdStufe3(rng)));
void ([] as Mistake[]);
void ([] as Content[]);
