// Atomhülle, Paket B: Potenzialtopf, Orbitale, charakteristisches Röntgenspektrum und Fluoreszenz.
// Alle Aufgaben nutzen vorhandene Formate (choice, select, match, sort, number, groesse, table, coord mit Punkten und Sinuskurve, sketch, herleitung).
import { sortMatches } from "../check";
import type { BlockDef, Content, Rng, SketchItem, Step } from "../types";
import { intro, ordnen, rund, selectGap, step, tabelle, wahl, zahlGap, zahlText, zg, zuordnen } from "../physik/formatkit";
import { topfEnergie, HC_EV_NM, KONST } from "../physik/kernformate";
import { block, herleitungStufen, pick, pickN, sg, shuffled, type Frage, type Gen } from "./jg12-kit";

const komma = (n: number, stellen = 4) => zahlText(n, stellen).replace(",", "{,}");
const groesse = (answer: number, unit: string, label: string, units: string[], extra: { rel?: number; fehler?: { value: number; message: string }[] } = {}): Content =>
  ({ t: "groesse", draw: { gap: "groesse", answer, unit, unitMode: "any", relTolerance: extra.rel ?? 0.02, label, units, ...(extra.fehler ? { fehler: extra.fehler } : {}) } });
const satz = (...parts: Extract<Content, { t: "text" }>["parts"]): Content => ({ t: "text", parts });
const aufgabe = (intros: Content[], steps: Step[], context?: string) => ({ intro: intros, steps, ...(context ? { context } : {}) });
/** nur Fehlerwerte, die deutlich außerhalb der Toleranz der Lösung liegen */
const daneben = (answer: number, rel: number, fehler: { value: number; message: string }[]) =>
  fehler.filter((f) => Math.abs(f.value - answer) > 2 * rel * Math.abs(answer));
const einE = "$E_{1} = \\frac{h^{2}}{8\\cdot m\\cdot L^{2}}$";
const KONSTANTEN = "$h = 6{,}63\\cdot 10^{-34}\\,\\mathsf{J\\cdot s}$, $m = 9{,}11\\cdot 10^{-31}\\,\\mathsf{kg}$";

/** Liegen die Karten schon beim Start richtig? Vertauschbare Karten zählen dabei mit. */
const schonRichtig = (c: Content) => c.t === "sort" && sortMatches(c, c.items.map((_, i) => i));
/** wie ordnen, mischt aber neu, solange die Startreihenfolge schon als richtig gilt */
function gemischt(rng: Rng, karten: string[], richtung: string, gruppen?: number[][]): Content {
  let s = ordnen(rng, karten, richtung, gruppen);
  while (schonRichtig(s)) s = ordnen(rng, karten, richtung, gruppen);
  return s;
}

// ---------------------------------------------------------------------------
// Zustände im Potenzialtopf

/** Bild der Wellenfunktion (oder ihres Betragsquadrats) im Topf, Wände bei 0 und L */
function topfBild(fn: string, quadrat = false, negativ = !quadrat): Content {
  return {
    t: "coord", xMax: 1.125, yMin: negativ ? -1.5 : -0.25, yMax: 1.5, xStep: 0.125, yStep: negativ ? 0.5 : 0.25, yNumbers: false, grid: false,
    xLabel: "$x$", yLabel: quadrat ? "|ψ|²" : "ψ", xTicks: [{ at: 0, label: "0" }, { at: 1, label: "L" }],
    graphs: [{ fn, domain: [0, 1] }], vlines: [{ x: 0, solid: true }, { x: 1, solid: true }],
  };
}

const zustand1: Gen = (rng) => {
  const quadrat = rng() < 0.5;
  // bei n = 1 sähen ψ und |ψ|² gleich aus: im Quadratfall erst ab n = 2
  const n = pick(rng, quadrat ? [2, 3, 4] : [1, 2, 3, 4]);
  const andere = n === 1 ? 2 : pick(rng, [n - 1, n + 1].filter((m) => m <= 4));
  const teilchen = pick(rng, ["Elektron", "Proton", "Neutron"]);
  const karten = shuffled(rng, quadrat
    ? [
      { fn: `sin(${n}*pi*x)^2`, ok: true, grund: "" },
      { fn: `sin(${andere}*pi*x)^2`, ok: false, grund: "Zähle die Berge in diesem Bild. Wie viele gehören zu dieser Quantenzahl?" },
      { fn: `sin(${n}*pi*x)`, ok: false, grund: "Diese Kurve wird auch negativ. Kann eine Wahrscheinlichkeit so aussehen?" },
      { fn: `cos(${n}*pi*x)^2`, ok: false, grund: "Schau auf die Wände: Dort ist die Kurve nicht null. Darf das sein?" },
    ]
    : [
      { fn: `sin(${n}*pi*x)`, ok: true, grund: "" },
      { fn: `sin(${andere}*pi*x)`, ok: false, grund: "Zähle die Bäuche in diesem Bild. Wie viele Bäuche gehören zu dieser Quantenzahl?" },
      { fn: `cos(${n}*pi*x)`, ok: false, grund: "Schau auf die Wände: Dort ist die Welle in diesem Bild nicht null. Darf das sein?" },
      { fn: `0.5+0.5*cos(${2 * n}*pi*x)`, ok: false, grund: "An den Wänden ist diese Kurve nicht null. Was verlangt die Randbedingung?" },
    ]);
  const namen = ["A", "B", "C", "D"];
  const nenner = [2, 1, 2 / 3, 1 / 2];
  const lamText = ["$2L$", "$L$", "$\\frac{2}{3}L$", "$\\frac{1}{2}L$"];
  return aufgabe(intro(`Ein ${teilchen} ist in einem eindimensionalen Potenzialtopf der Länge $L$ eingesperrt. Es befindet sich im Zustand $n = ${n}$.`), [
    step(quadrat ? "Welches Bild zeigt die Nachweiswahrscheinlichkeit $|\\psi|^2$ dieses Zustands?" : "Welches Bild zeigt die Wellenfunktion $\\psi$ dieses Zustands?", [{ t: "choice", options: namen, cards: karten.map((k) => topfBild(k.fn, quadrat, true)), cardNames: false, answer: [karten.findIndex((k) => k.ok)], mistakes: karten.flatMap((k, option) => (k.grund ? [{ option, message: k.grund }] : [])) }],
      "Die Welle muss an beiden Wänden null sein. Wie viele halbe Wellenlängen passen bei dieser Quantenzahl in den Topf?", `${n === 1 ? "Zum Zustand $n = 1$ gehört ein Bauch" : `Zum Zustand $n = ${n}$ gehören ${n} Bäuche`}, an den Wänden ist $\\psi = 0$.`),
    step("Wie groß ist die Wellenlänge der Welle?", [wahl(rng, lamText[n - 1]!, lamText.filter((_, i) => i !== n - 1).slice(0, 3).map((t) => ({ text: t, grund: "Zähle, wie viele halbe Wellenlängen dieser Länge in den Topf passen. Passt das zur Quantenzahl?" })))],
      "In den Topf passen genau so viele halbe Wellenlängen, wie die Quantenzahl angibt.", `$${n}\\cdot\\frac{\\lambda}{2} = L$, also $\\lambda = \\frac{2L}{${n}}$${nenner[n - 1] === 1 ? " $= L$" : ""}.`),
  ]);
};

/** Sinuskurve zeichnen: x-Achse in Zwölfteln der Topflänge, Hochpunkt und Nulldurchgang als Anfasser */
const zeichneZustand = (m: number): Content => ({
  t: "coord", xMax: 13, yMin: -3, yMax: 3, xStep: 0.5, yStep: 1, grid: true,
  xLabel: "$x$", yLabel: "ψ", xTicks: [{ at: 0, label: "0" }, { at: 6, label: "0,5 L" }, { at: 12, label: "L" }],
  vlines: [{ x: 12, solid: true }],
  draw: [{ gap: "curve", kind: "sin", label: "ψ", answer: { a: 2, b: (m * Math.PI) / 12, d: 0, e: 0 }, snap: 0.5, tolerance: 0.3 }],
});

const zustand2: Gen = (rng) => {
  const n = pick(rng, [2, 3, 4, 5]);
  const quadrat = rng() < 0.5;
  const m = pick(rng, [1, 2, 3, 4].filter((x) => x !== n));
  const zahlen = (richtig: number, falsche: { wert: number; grund: string }[]) =>
    selectGap(rng, String(richtig), [1, 2, 3, 4, 5, 6].filter((w) => w !== richtig).map((w) => ({ text: String(w), grund: falsche.find((f) => f.wert === w)?.grund ?? "Zähle im Bild noch einmal nach." })));
  return aufgabe([...intro(`Das Bild zeigt ${quadrat ? "die Nachweiswahrscheinlichkeit $|\\psi|^2$" : "die Wellenfunktion $\\psi$"} eines Elektrons im Potenzialtopf.`), topfBild(quadrat ? `sin(${n}*pi*x)^2` : `sin(${n}*pi*x)`, quadrat)], [
    step("Wie viele Knoten hat dieser Zustand zwischen den Wänden, und welche Quantenzahl hat er?", [satz("Knoten: ", zahlen(n - 1, [{ wert: n + 1, grund: "Zähle nur die Nullstellen im Inneren. Gehören die Wände dazu?" }]), ", Quantenzahl $n =$ ", zahlen(n, [{ wert: n - 1, grund: "Die Quantenzahl zählt die Bäuche, nicht die Knoten." }]))],
      "Ein Knoten ist eine Stelle im Inneren, an der die Welle null ist. Die Quantenzahl zählt die Bäuche.", `Im Bild sind ${n} Bäuche und ${n === 2 ? "ein Knoten" : `${n - 1} Knoten`}.`),
    step(`Zeichne die Wellenfunktion des Zustands mit ${m - 1 === 0 ? "keinem Knoten" : m - 1 === 1 ? "einem Knoten" : `${m - 1} Knoten`} und der Höhe 2. Beginne links mit einem Wellenberg.`, [zeichneZustand(m)],
      "Wie viele Bäuche passen in den Topf, wenn er so viele Knoten hat? Der erste Bauch endet an der ersten Nullstelle.", m === 1 ? "Ohne Knoten gibt es einen einzigen Bauch. Sein Hochpunkt liegt in der Mitte bei der Höhe 2, die Welle endet an der rechten Wand." : `Mit ${m === 2 ? "einem" : m - 1} Knoten sind es ${m} Bäuche. Jeder Bauch ist $\\frac{L}{${m}}$ lang, der erste Hochpunkt liegt bei $\\frac{L}{${2 * m}}$ in der Höhe 2.`),
  ]);
};

/** Zeiger an zwölf Stellen: Länge = |ψ|, Richtung = Vorzeichen */
function zeigerBild(werte: number[]): Content {
  const items: SketchItem[] = [{ k: "line", from: [0, 2], to: [8, 2], color: "muted", dashed: true }, { k: "line", from: [0, 0.4], to: [0, 3.6], thick: true }, { k: "line", from: [8, 0.4], to: [8, 3.6], thick: true }];
  werte.forEach((w, i) => {
    const x = ((i + 0.5) * 8) / werte.length;
    items.push({ k: "mark", at: [x, 2] });
    if (Math.abs(w) > 0.02) items.push({ k: "line", from: [x, 2], to: [x, 2 + 1.5 * w], arrow: true, thick: true, color: "g1" });
  });
  return { t: "sketch", width: 8, height: 4, items, alt: "Zeiger an zwölf Stellen im Potenzialtopf." };
}
const STELLEN = Array.from({ length: 12 }, (_, i) => (i + 0.5) / 12);

const zustand3: Gen = (rng) => {
  const n = pick(rng, [2, 3, 4]);
  const k = pick(rng, [2, 3, 4, 5, 6, 7, 8]);
  const psi = STELLEN.map((x) => Math.sin(n * Math.PI * x));
  const karten = shuffled(rng, [
    { w: psi, ok: true, grund: "" },
    { w: psi.map(Math.abs), ok: false, grund: "Hier zeigen alle Zeiger nach oben. Was passiert mit der Richtung, wenn die Welle durch einen Knoten geht?" },
    { w: psi.map((v, i) => (i % 2 ? -1 : 1) * Math.abs(v)), ok: false, grund: "Hier wechselt die Richtung von Zeiger zu Zeiger. Wo darf sie bei einer stehenden Welle nur wechseln?" },
    { w: STELLEN.map((x) => Math.sin((n === 4 ? 3 : n + 1) * Math.PI * x)), ok: false, grund: "Zähle in diesem Bild, wie oft die Richtung wechselt. Passt das zur Quantenzahl?" },
  ]);
  return aufgabe(intro(`Die Zeiger beschreiben den Zustand $n = ${n}$ eines Elektrons im Potenzialtopf an zwölf Stellen. Die Länge eines Zeigers gibt an, wie stark die Welle dort schwingt, die Richtung gibt das Vorzeichen an.`), [
    step("Welches Zeigerbild gehört zu diesem Zustand?", [{ t: "choice", options: ["A", "B", "C", "D"], cards: karten.map((c) => zeigerBild(c.w)), cardNames: false, answer: [karten.findIndex((c) => c.ok)], mistakes: karten.flatMap((c, option) => (c.grund ? [{ option, message: c.grund }] : [])) }],
      "Zeichne dir die Welle dazu. Wo ist sie groß, wo klein, und wo wechselt das Vorzeichen?", `Die Zeiger folgen $\\psi$: Sie sind nahe den Knoten kurz und kippen nach jedem Knoten in die Gegenrichtung.`),
    step(`An einer Stelle P ist der Zeiger ${k}-mal so lang wie an der Stelle Q. Wievielmal so groß ist die Nachweiswahrscheinlichkeit um P?`, [satz(zahlGap(k * k, { fehler: [{ wert: k, frage: "Die Wahrscheinlichkeit hängt vom Quadrat der Zeigerlänge ab." }] }), "-mal so groß")],
      "Wie hängt die Nachweiswahrscheinlichkeit mit der Zeigerlänge zusammen?", `Die Wahrscheinlichkeit ist proportional zum Quadrat der Zeigerlänge: $${k}^{2} = ${k * k}$.`),
    step("Wo liegt von links aus die erste Stelle mit größter Nachweiswahrscheinlichkeit?", [satz("bei $x = L\\,$:$\\,$", zahlGap(2 * n, { fehler: [{ wert: n, frage: "Das ist die erste Nullstelle. Wo schwingt die Welle am stärksten?" }] }))],
      "Die größte Wahrscheinlichkeit liegt in der Mitte eines Bauchs. Wie lang ist ein Bauch?", `Ein Bauch ist $\\frac{L}{${n}}$ lang, die Mitte des ersten liegt bei $\\frac{L}{${2 * n}}$.`),
  ]);
};

// ---------------------------------------------------------------------------
// Gesamtenergie im Potenzialtopf

const BREITEN = [0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1.0, 1.2, 1.5];
const e1 = (L: number) => rund(topfEnergie(L, 1), 3);

const energie1: Gen = (rng) => {
  const L = pick(rng, BREITEN);
  const n = pick(rng, [2, 3, 4]);
  const E = e1(L);
  return aufgabe(intro(`Ein Elektron ist in einem Potenzialtopf der Breite ${zg(L, "nm", "L")} eingesperrt. Es gilt ${einE} mit ${KONSTANTEN}.`), [
    step("Berechne die Energie im Grundzustand.", [groesse(E, "eV", "$E_{1} =$", ["eV", "J", "nm"], { fehler: daneben(E, 0.02, [{ value: rund(E * L, 3), message: "Die Breite steht im Quadrat im Nenner. Hast du $L^2$ gerechnet?" }, { value: rund(E * 8, 3), message: "Prüfe den Faktor im Nenner: Dort steht eine Acht." }]) })],
      "Rechne die Breite in Meter um. Das Ergebnis in Joule teilst du durch $1{,}60\\cdot 10^{-19}$, um Elektronvolt zu erhalten.", `$E_{1} = \\frac{h^{2}}{8\\cdot m\\cdot L^{2}}$ ergibt ${zg(E, "eV", "E_1", 3)}.`),
    step(`Wie groß ist die Energie im Zustand $n = ${n}$?`, [groesse(rund(E * n * n, 3), "eV", `$E_{${n}} =$`, ["eV", "J", "nm"], { rel: 0.03, fehler: [{ value: rund(E * n, 3), message: "Die Energie wächst nicht einfach mit $n$. Wie steht $n$ in der Formel?" }] })],
      "Wie steht $n$ in der Formel für $E_n$?", `$E_{${n}} = ${n}^{2}\\cdot E_{1} = ${komma(E * n * n, 3)}\\,\\mathsf{eV}$.`),
  ]);
};

const PAARE: [number, number][] = [[2, 1], [3, 1], [3, 2], [4, 2], [4, 3], [4, 1], [5, 3]];
const energie2: Gen = (rng) => {
  const L = pick(rng, BREITEN);
  const [a, b] = pick(rng, PAARE);
  const k = pick(rng, [2, 3, 4]);
  const E = e1(L);
  const dE = rund((a * a - b * b) * E, 3);
  const neu = rund(dE / (k * k), 3);
  return aufgabe(intro(`Im Potenzialtopf der Breite ${zg(L, "nm", "L")} hat der Grundzustand die Energie ${zg(E, "eV", "E_1", 3)}. Ein Elektron springt vom Niveau $n = ${a}$ auf $n = ${b}$.`), [
    step("Welche Energie hat das ausgesendete Photon?", [groesse(dE, "eV", "$\\Delta E =$", ["eV", "J", "nm"], { fehler: [{ value: rund((a - b) * E, 3), message: "Die Niveaus liegen nicht in gleichen Abständen. Wie hängt $E_n$ von $n$ ab?" }, { value: rund((a - b) ** 2 * E, 3), message: "Erst beide Niveaus quadrieren, dann die Differenz bilden." }] })],
      "Berechne die Energien der beiden Niveaus einzeln mit $E_n = n^2\\cdot E_1$. Der Unterschied geht ins Photon.", `$\\Delta E = (${a}^{2} - ${b}^{2})\\cdot E_{1} = ${komma(dE, 3)}\\,\\mathsf{eV}$.`),
    step(`Der Topf wird ${k}-mal so breit. Welche Energie hat das Photon jetzt beim selben Übergang?`, [groesse(neu, "eV", "$\\Delta E_{\\mathrm{neu}} =$", ["eV", "J", "nm"], { rel: 0.03, fehler: [{ value: rund(dE / k, 3), message: "Die Breite steht quadratisch im Nenner." }, { value: rund(dE * k * k, 3), message: "Ein breiterer Topf gibt dem Elektron mehr Platz. Werden die Energien dadurch größer oder kleiner?" }] })],
      "Wie steht $L$ in der Formel für $E_1$? Was macht das mit dem Faktor?", `Alle Energien werden durch ${k * k} geteilt: $\\Delta E_{\\mathrm{neu}} = ${komma(neu, 3)}\\,\\mathsf{eV}$.`),
  ]);
};

const energie3: Gen = (rng) => {
  const L = pick(rng, [0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.2, 1.4]);
  const [a, b] = pick(rng, PAARE);
  const dE = (a * a - b * b) * topfEnergie(L, 1);
  const lam = rund(HC_EV_NM / dE, 3);
  const dEr = rund(HC_EV_NM / lam, 3);
  const E = rund(dEr / (a * a - b * b), 3);
  const Lr = rund((KONST.h / Math.sqrt(8 * KONST.me * E * KONST.e)) * 1e9, 3);
  return aufgabe(intro(`Ein Elektron in einem Potenzialtopf springt von $n = ${a}$ auf $n = ${b}$ und sendet Licht mit ${zg(lam, "nm", "λ", 3)} aus. Bestimme die Breite des Topfes.`), [
    step("Wie groß ist die Energie des Photons?", [groesse(dEr, "eV", "$\\Delta E =$", ["eV", "J", "nm"])],
      "Aus der Wellenlänge folgt die Frequenz und daraus die Energie. Es gilt $E\\cdot\\lambda = 1240\\,\\mathsf{eV}\\cdot\\mathsf{nm}$.", `$\\Delta E = \\frac{1240\\,\\mathsf{eV}\\cdot\\mathsf{nm}}{${komma(lam, 3)}\\,\\mathsf{nm}} = ${komma(dEr, 3)}\\,\\mathsf{eV}$.`),
    step("Wie groß ist die Energie des Grundzustands in diesem Topf?", [groesse(E, "eV", "$E_{1} =$", ["eV", "J", "nm"], { fehler: [{ value: rund(dEr / (a - b), 3), message: "Die Energien der Niveaus wachsen quadratisch mit $n$." }] })],
      "Der Unterschied der beiden Niveaus ist ein Vielfaches von $E_1$. Welches Vielfache?", `$\\Delta E = (${a}^{2} - ${b}^{2})\\cdot E_{1}$, also $E_{1} = ${komma(E, 3)}\\,\\mathsf{eV}$.`),
    step(`Berechne die Breite $L$. Es gilt ${einE} mit ${KONSTANTEN}.`, [groesse(Lr, "nm", "$L =$", ["nm", "µm", "m", "eV"], { rel: 0.03, fehler: daneben(Lr, 0.03, [{ value: rund(Lr * Lr, 3), message: "Am Ende fehlt noch die Wurzel." }]) })],
      "Stelle nach $L$ um. Rechne die Energie vorher in Joule um.", `$L = \\frac{h}{\\sqrt{8\\cdot m\\cdot E_{1}}} = ${komma(Lr, 3)}\\,\\mathsf{nm}$.`),
  ]);
};

// ---------------------------------------------------------------------------
// Herleitung

type HerleitungsArt = "energie" | "tempo" | "breite" | "verhaeltnis";
const herleitung = (stufe: 1 | 2 | 3): Gen => (rng) => {
  const teilchen = pick(rng, ["Elektron", "Proton", "Neutron", "Myon"]);
  const l = pick(rng, ["L", "a", "d"]);
  const art = pick(rng, ["energie", "tempo", "breite", "verhaeltnis"] as HerleitungsArt[]);
  const wand = { tex: `$${l} = n\\cdot\\frac{\\lambda}{2}$`, grund: "An beiden Wänden muss die Welle null sein." };
  const lam = { tex: `$\\lambda = \\frac{2${l}}{n}$`, grund: "Nach der Wellenlänge umgestellt" };
  const imp = { tex: `$p = \\frac{h}{\\lambda} = \\frac{n\\cdot h}{2${l}}$`, grund: "De-Broglie: Impuls aus Wellenlänge" };
  const eEnd = { tex: `$E_{n} = \\frac{n^{2}\\cdot h^{2}}{8\\cdot m\\cdot ${l}^{2}}$`, grund: "Ausmultipliziert und vereinfacht" };
  // dieselbe Gleichung als erste Zeile: dort wurde nichts umgeformt
  const eStart = { tex: eEnd.tex, grund: "Ausgangsgleichung: Energien im Potenzialtopf" };
  const varianten: Record<HerleitungsArt, { ziel: string; zeilen: { tex: string; grund: string }[]; kurz: number[]; gleich?: number[][] }> = {
    energie: { ziel: "seine Energien", kurz: [1, 2, 3], zeilen: [wand, lam, imp, { tex: `$E_{n} = \\frac{p^{2}}{2m} = \\frac{1}{2m}\\cdot\\left(\\frac{n\\cdot h}{2${l}}\\right)^{2}$`, grund: "Impuls in die Bewegungsenergie eingesetzt" }, eEnd] },
    tempo: { ziel: "seine Geschwindigkeiten", kurz: [1, 2, 3], zeilen: [wand, lam, imp, { tex: `$v_{n} = \\frac{p}{m} = \\frac{n\\cdot h}{2\\cdot m\\cdot ${l}}$`, grund: "Impuls durch die Masse geteilt" }] },
    breite: { ziel: "die Topflänge aus einer gemessenen Energie", kurz: [1, 2], zeilen: [eStart, { tex: `$${l}^{2} = \\frac{n^{2}\\cdot h^{2}}{8\\cdot m\\cdot E_{n}}$`, grund: "Mit der Länge zum Quadrat multipliziert, durch die Energie geteilt" }, { tex: `$${l} = \\frac{n\\cdot h}{\\sqrt{8\\cdot m\\cdot E_{n}}}$`, grund: "Auf beiden Seiten die Wurzel gezogen" }] },
    verhaeltnis: { ziel: "das Verhältnis $E_{n} : E_{1}$ seiner Energien", kurz: [0, 1, 2], gleich: [[0, 1]], zeilen: [eStart, { tex: `$E_{1} = \\frac{h^{2}}{8\\cdot m\\cdot ${l}^{2}}$`, grund: "Für den Grundzustand eingesetzt" }, { tex: "$\\frac{E_{n}}{E_{1}} = n^{2}$", grund: "Die beiden Gleichungen durcheinander geteilt" }] },
  };
  const v = varianten[art];
  const luecken = shuffled(rng, [
    { f: "Welche Randbedingung gilt an den Wänden des Topfes?", r: "$\\psi = 0$ an beiden Wänden", w: [{ text: "$\\psi$ ist an den Wänden am größten", grund: "Hinter den Wänden kann das Teilchen nicht sein. Was muss die Welle dann an der Wand tun?" }, { text: "$\\psi$ ist überall im Topf gleich", grund: "Eine konstante Welle hätte an der Wand keinen Übergang nach null." }, { text: "$\\psi = 0$ nur an der linken Wand", grund: "Die rechte Wand ist genauso unüberwindbar." }], h: "Wo kann das Teilchen nicht sein?", e: "Die Welle muss an beiden Wänden null sein." },
    { f: `Der Topf wird halb so breit (${l} halbiert). Was passiert mit allen Energien?`, r: "Sie werden 4-mal so groß", w: [{ text: "Sie werden doppelt so groß", grund: `$${l}$ steht im Nenner, und zwar im Quadrat.` }, { text: "Sie werden halb so groß", grund: "Weniger Platz bedeutet kürzere Wellen und größeren Impuls." }, { text: "Sie bleiben gleich", grund: `$${l}$ kommt in der Formel vor.` }], h: `Wie steht $${l}$ in der Formel für die Energie?`, e: `$E_n$ ist proportional zu $\\frac{1}{${l}^2}$.` },
    { f: `Der Topf wird dreimal so breit. Was passiert mit allen Energien?`, r: "Sie werden 9-mal so klein", w: [{ text: "Sie werden 3-mal so klein", grund: `Prüfe, wie $${l}$ in der Formel steht.` }, { text: "Sie werden 9-mal so groß", grund: "Mehr Platz bedeutet längere Wellen." }, { text: "Sie bleiben gleich", grund: `$${l}$ kommt in der Formel vor.` }], h: `Wie steht $${l}$ in der Formel für die Energie?`, e: "Das Quadrat von 3 ist 9." },
    { f: `Statt eines Elektrons sitzt ein schwereres Teilchen im selben Topf. Wie ändern sich die Energien?`, r: "Sie werden kleiner", w: [{ text: "Sie werden größer", grund: "Wo steht die Masse in der Energieformel?" }, { text: "Sie bleiben gleich", grund: "Die Masse kommt in der Formel vor." }, { text: "Sie werden null", grund: "Ein eingesperrtes Teilchen hat nie die Energie null." }], h: "Wo steht die Masse in der Energieformel?", e: "$E_n$ ist proportional zu $\\frac{1}{m}$." },
    { f: "Warum gibt es keinen Zustand mit $n = 0$?", r: "Die Welle wäre überall null", w: [{ text: "Die Energie wäre unendlich groß", grund: "Setze $n = 0$ in die Formel ein." }, { text: "Die Wände würden verschwinden", grund: "Die Wände bleiben, sie hängen nicht vom Zustand ab." }, { text: "Die Masse wäre dann null", grund: "Die Masse hängt nicht von $n$ ab." }], h: "Wie viele halbe Wellen passen dann in den Topf?", e: "Ohne halbe Welle gibt es keine Welle und damit kein Teilchen im Topf." },
    { f: "Wie verhalten sich die Abstände benachbarter Energien, wenn $n$ größer wird?", r: "Sie werden immer größer", w: [{ text: "Sie bleiben alle gleich", grund: "Vergleiche $E_2 - E_1$ mit $E_3 - E_2$." }, { text: "Sie werden immer kleiner", grund: "Rechne $n^2$ für $n = 1, 2, 3$ aus." }, { text: "Sie werden abwechselnd größer und kleiner", grund: "Die Quadratzahlen wachsen regelmäßig." }], h: "Rechne die ersten drei Werte von $n^2$ aus.", e: "Die Quadratzahlen 1, 4, 9 haben Abstände 3 und 5." },
    { f: "Welche Energie hat der Zustand $n = 4$, gemessen in $E_1$?", r: "$16\\,E_1$", w: [{ text: "$4\\,E_1$", grund: "Wie hängt die Energie von $n$ ab?" }, { text: "$8\\,E_1$", grund: "Quadrieren heißt nicht verdoppeln." }, { text: "$\\frac{1}{16}\\,E_1$", grund: "Höhere Zustände haben mehr Energie." }], h: "Wie steht $n$ in der Energieformel?", e: "$E_4 = 4^2\\cdot E_1$." },
    { f: "Welche Aussage über das Potenzial im Inneren des Topfes passt?", r: "Dort hat das Teilchen nur Bewegungsenergie", w: [{ text: "Dort hat das Teilchen keine Bewegungsenergie", grund: "Innen ist das Potenzial $0$. Wo steckt dann die Energie?" }, { text: "Dort wirkt eine Kraft zur Mitte", grund: "Innen ist das Potenzial überall gleich. Gibt es dann eine Kraft?" }, { text: "Dort wird das Teilchen abgebremst", grund: "Innen wirkt keine Kraft." }], h: "Was bedeutet Potenzial null im Inneren?", e: "Innen ist das Potenzial $0$, die Energie ist reine Bewegungsenergie." },
  ]).filter((x) => art !== "verhaeltnis" || !x.f.startsWith("Welche Energie hat der Zustand")).slice(0, 3);
  const bauen = () => herleitungStufen(rng, {
    aufgabe: `Ein ${teilchen} ist in einem Potenzialtopf der Länge $${l}$ gefangen. Du leitest ${v.ziel} her.`,
    zeilen: v.zeilen,
    ...(v.gleich ? { gleichrangig: v.gleich } : {}),
    kurzOrdnen: v.kurz,
    luecken,
  }, stufe);
  let roh = bauen();
  while (roh.steps.some((s) => s.content.some(schonRichtig))) roh = bauen();
  return roh;
};

// ---------------------------------------------------------------------------
// Aussagekraft und Grenzen

const STAERKEN = [
  "Es erklärt, warum nur bestimmte Energien vorkommen.",
  "Nur bestimmte Wellenlängen im Spektrum werden damit verständlich.",
  "Ein eingesperrtes Elektron hat darin nie die Energie null.",
  "Kleinere Bereiche ergeben darin größere Energien, wie bei Atomen.",
  "Es liefert für Atomgröße Energien von einigen Elektronvolt.",
  "Es gibt höheren Zuständen mehr Knoten, wie beim Atom.",
];
const GRENZEN = [
  "Der Kern wirkt darin wie zwei harte Wände.",
  "Nur eine Raumrichtung kommt vor, ein Atom hat drei.",
  "Es sagt für Wasserstoff wachsende Niveauabstände voraus.",
  "Es behandelt das Elektron allein, auch bei vielen Elektronen.",
  "Eine nach außen schwächer werdende Anziehung fehlt darin.",
  "Es kennt keine Energie, bei der das Elektron frei wird.",
];
const grenzen1: Gen = (rng) => {
  const a = pickN(rng, STAERKEN, 3).map((t) => ({ t, korb: 0 }));
  const b = pickN(rng, GRENZEN, 3).map((t) => ({ t, korb: 1 }));
  const alle = shuffled(rng, [...a, ...b]);
  return aufgabe(intro("Der eindimensionale Potenzialtopf ist ein Modell für das Elektron im Atom."), [
    step("Sortiere die Aussagen: Stärke oder Grenze dieses Modells?", [{ t: "match", layout: "bins", left: alle.map((x) => x.t), right: ["Stärke des Modells", "Grenze des Modells"], answer: alle.map((x) => x.korb), mistakes: alle.map((x, left) => ({ left, right: 1 - x.korb, message: x.korb === 0 ? "Frag dich: Sagt das Modell hier etwas, das auch für echte Atome gilt?" : "Frag dich: Wo unterscheidet sich hier der Topf vom echten Atom?" })) }],
      "Stärke heißt: Das Modell erklärt etwas, das man wirklich beobachtet. Grenze heißt: Beim echten Atom ist es anders.", `Stärken: ${a.map((x) => x.t).join(" ")}\nGrenzen: ${b.map((x) => x.t).join(" ")}`),
  ]);
};

const SKALIERUNG: { at: number; u: number; ziel: number[] }[] = [
  { at: 1, u: 16, ziel: [2, 4] }, { at: 2, u: 4, ziel: [1, 4] }, { at: 4, u: 1, ziel: [2, 1] }, { at: 6, u: 1, ziel: [3, 2] },
  { at: 3, u: 4, ziel: [2, 6] }, { at: 2, u: 9, ziel: [3, 6] }, { at: 4, u: 4, ziel: [2, 8] },
];
const ATOMFRAGEN: Frage[] = [
  { f: "Warum liegen die Niveaus im Wasserstoff nach oben immer dichter, im Topf aber immer weiter auseinander?", r: "Die Anziehung des Kerns wird weiter außen schwächer.", w: [{ text: "Die Masse des Elektrons nimmt im Atom nach außen zu.", grund: "Die Masse ändert sich nicht." }, { text: "Der Kern stößt das Elektron weiter außen immer stärker ab.", grund: "Kern und Elektron ziehen sich an." }, { text: "Im Atom gibt es keine stehenden Wellen.", grund: "Auch im Atom gibt es stehende Wellen." }], h: "Was unterscheidet das Anziehen des Kerns von zwei harten Wänden?", e: "Die Kraft des Kerns nimmt mit dem Abstand ab, die Wände des Topfes wirken nur am Rand." },
  { f: "Was leistet der Potenzialtopf im Vergleich mit Messungen am Atom?", r: "Der Topf trifft die Größenordnung, nicht genaue Werte.", w: [{ text: "Der Topf liefert die Wasserstofflinien exakt.", grund: "Die Abstände der Niveaus passen nicht zu den Messwerten." }, { text: "Der Topf hat mit Atomen nichts zu tun.", grund: "Die Größenordnung in Elektronvolt stimmt." }, { text: "Der Topf passt nur zu Atomen mit vielen Elektronen.", grund: "Die Wechselwirkung der Elektronen untereinander fehlt im Modell ganz." }], h: "Vergleiche die Größenordnung und die Lage der Linien.", e: "Der Topf zeigt die Idee der Quantisierung, die Werte stimmen nur ungefähr." },
  { f: "Ein Atom ist etwa 0,1 nm groß. Welche Folgerung aus dem Modell passt dazu?", r: "Die Energien liegen im Bereich vieler Elektronvolt.", w: [{ text: "Die Energien liegen im Bereich einiger Joule.", grund: "Ein Joule ist für ein einzelnes Elektron riesig." }, { text: "Die Energien liegen im Bereich weniger Nanoelektronvolt.", grund: "Je kleiner der Bereich, desto größer die Energie." }, { text: "Das Elektron hat dort die Energie null.", grund: "Ein eingesperrtes Elektron kann nicht ruhen." }], h: "Setze für $L$ die Größe eines Atoms in die Idee $E_1$ proportional $\\frac{1}{L^2}$ ein.", e: "$E_1$ ist für $L = 0{,}1\\,\\mathsf{nm}$ rund $38\\,\\mathsf{eV}$." },
  { f: "Welche Eigenschaft des Atoms kann der eindimensionale Topf nicht zeigen?", r: "Die räumliche Form der Orbitale", w: [{ text: "Dass Energien gequantelt sind", grund: "Genau das zeigt der Topf." }, { text: "Dass es Knoten der Welle gibt", grund: "Knoten sieht man auch im Topf." }, { text: "Dass Photonen ausgesendet werden", grund: "Übergänge gibt es auch im Topf." }], h: "Wie viele Raumrichtungen hat der Topf?", e: "Eindimensional gibt es nur eine Richtung, die Form im Raum fehlt." },
];
const grenzen2: Gen = (rng) => {
  const s = pick(rng, SKALIERUNG);
  const E = (L: number) => (s.u * s.at * s.at) / (L * L);
  const ymax = Math.max(s.u, ...s.ziel.map(E)) + 2;
  const xmax = Math.max(s.at, ...s.ziel) + 1;
  const q = pick(rng, ATOMFRAGEN);
  const vorgabe: Content = {
    t: "coord", xMax: xmax, yMax: ymax, xStep: 1, yStep: 1, xLabelEvery: 1, yLabelEvery: 2, xLabel: "Breite in L₀", yLabel: "E₁ in E₀",
    points: [{ at: [s.at, s.u], label: "Start" }],
    place: s.ziel.map((L, i) => {
      const linear = (s.u * s.at) / L;
      return { gap: "gridpoint" as const, label: "AB"[i]!, answer: [L, E(L)] as [number, number], tolerance: 0.6, ...(Math.abs(linear - E(L)) > 0.7 && linear <= ymax ? { mistakes: [{ at: [L, linear] as [number, number], message: "Du hast die Energie nur im gleichen Verhältnis wie die Breite geändert. Wie steht $L$ in der Formel?" }] } : {}) };
    }),
  };
  return aufgabe(intro(`Bei der Breite $${s.at === 1 ? "" : s.at}L_{0}$ hat der Grundzustand die Energie $${s.u}\\,E_{0}$. Der Punkt ist schon eingetragen.`), [
    step(`Setze die Punkte für die Breiten $${s.ziel[0] === 1 ? "" : s.ziel[0]}L_{0}$ (A) und $${s.ziel[1] === 1 ? "" : s.ziel[1]}L_{0}$ (B).`, [vorgabe],
      "Wie ändert sich $E_1$, wenn du die Breite vervielfachst? Schau auf den Exponenten von $L$.", s.ziel.map((L) => `Breite ${L} $L_0$: $E_1 = ${komma(E(L))}\\,E_0$`).join("\n")),
    step(q.f, [wahl(rng, q.r, q.w)], q.h, q.e),
  ]);
};

const UNSCHARF = [0.1, 0.12, 0.14, 0.15, 0.16, 0.18, 0.2, 0.22, 0.24, 0.25, 0.28, 0.3, 0.32, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.7, 0.8];
const grenzen3: Gen = (rng) => {
  const L = pick(rng, UNSCHARF);
  const dp = rund(KONST.h / (4 * Math.PI * L * 1e-9), 3);
  const Emin = rund((dp * dp) / (2 * KONST.me) / KONST.e, 3);
  const E1 = e1(L);
  return aufgabe(intro(`Ein Elektron ist in einem Potenzialtopf der Breite ${zg(L, "nm", "L")}: Damit ist der Ort auf $\\Delta x \\approx L$ bekannt. Es gilt $\\Delta x\\cdot\\Delta p \\geq \\frac{h}{4\\pi}$.`), [
    step("Wie groß ist die Impulsunschärfe mindestens?", [satz("$\\Delta p =$ ", zahlGap(rund(dp * 1e25, 3), { decimal: true, tolerance: rund(dp * 1e25 * 0.02, 3), fehler: [{ wert: rund(dp * 1e25 * 4 * Math.PI, 3), frage: "Prüfe den Faktor im Nenner der Ungleichung." }, { wert: rund(dp * 1e25 * 2, 3), frage: "In der Ungleichung steht $4\\pi$ im Nenner." }] }), "$\\cdot 10^{-25}\\,\\mathsf{N\\cdot s}$")],
      "Stelle die Ungleichung nach $\\Delta p$ um und setze $\\Delta x = L$ in Metern ein.", `$\\Delta p = \\frac{h}{4\\pi\\cdot L}$ ergibt ${sg(dp, "N·s", undefined, 3)}.`),
    step("Welche Bewegungsenergie gehört mindestens dazu? Nimm $E = \\frac{(\\Delta p)^2}{2m}$ mit $m = 9{,}11\\cdot 10^{-31}\\,\\mathsf{kg}$.", [groesse(Emin, "eV", "$E_{\\mathrm{min}} =$", ["eV", "J", "N·s", "nm"], { rel: 0.04 })],
      "Quadriere den Impuls, teile durch die doppelte Masse und rechne in Elektronvolt um.", `$E_{\\mathrm{min}} = ${komma(Emin, 3)}\\,\\mathsf{eV}$.`),
    step(`Das Modell liefert für den Grundzustand ${zg(E1, "eV", "E_1", 3)}. Was folgt daraus?`, [wahl(rng, "Kein Widerspruch: $E_1$ liegt über der Untergrenze.", [
      { text: "Widerspruch: Beide Werte müssten exakt übereinstimmen.", grund: "Die Unbestimmtheitsrelation gibt nur eine untere Grenze an." },
      { text: "Das Elektron kann im Topf auch ganz ruhen.", grund: "Dann wäre der Impuls genau bekannt. Was verlangt die Relation bei bekanntem Ort?" },
      { text: "Die Rechnung gilt nur für angeregte Zustände.", grund: "Sie gilt gerade für den niedrigsten Zustand." },
    ])], "Ist $\\frac{h}{4\\pi}$ eine untere oder eine obere Grenze?", `Die Relation fordert nur $E \\geq E_{\\mathrm{min}}$. Das Modell liefert ${zg(E1, "eV", undefined, 3)}. Ein eingesperrtes Elektron hat deshalb nie die Energie null.`),
  ]);
};

// ---------------------------------------------------------------------------
// Quantisierung

const SAETZE: { vor: string; r: string; w: { text: string; grund: string }[]; mitte: string; r2: string; w2: { text: string; grund: string }[]; ende: string; h: string }[] = [
  { vor: "An den Wänden muss die Wellenfunktion ", r: "null", w: [{ text: "am größten", grund: "Hinter der Wand kann das Elektron nicht sein." }, { text: "beliebig groß", grund: "Die Welle darf an der Wand nicht springen." }], mitte: " sein. Deshalb passt nur eine ", r2: "ganze Zahl halber Wellenlängen", w2: [{ text: "ganze Zahl ganzer Wellenlängen", grund: "Schon eine halbe Welle endet auf beiden Seiten bei null." }, { text: "Welle mit fester Amplitude", grund: "Die Höhe der Welle legt die Länge nicht fest." }], ende: " in den Topf.", h: "Was verlangt die Null an beiden Rändern?" },
  { vor: "Weil nur bestimmte Wellenlängen möglich sind, sind auch nur bestimmte ", r: "Impulse", w: [{ text: "Amplituden", grund: "Welche Größe folgt nach de Broglie direkt aus der Wellenlänge?" }, { text: "Ladungen", grund: "Die Ladung des Elektrons ändert sich nicht." }], mitte: " möglich. Die Energie nimmt deshalb nur ", r2: "diskrete Werte", w2: [{ text: "stetige Werte", grund: "Wenn nicht jede Wellenlänge geht, was folgt für die Energie?" }, { text: "den Wert null", grund: "Ein eingesperrtes Elektron kann nicht ruhen." }], ende: " an.", h: "Welche Größe folgt nach de Broglie direkt aus der Wellenlänge?" },
  { vor: "Ein freies Elektron ist nicht eingesperrt. Seine Energie kann ", r: "jeden Wert", w: [{ text: "nur bestimmte Werte", grund: "Was schränkt eine Welle ohne Wände ein?" }, { text: "nur ganze Vielfache von $E_1$", grund: "Diese Formel gilt für den Topf mit zwei Wänden." }], mitte: " annehmen, denn es gibt keine ", r2: "Randbedingungen", w2: [{ text: "Messgeräte dafür", grund: "Die Energie hängt nicht davon ab, ob gemessen wird." }, { text: "Unbestimmtheit", grund: "Die Unbestimmtheitsrelation gilt auch für freie Elektronen." }], ende: ".", h: "Was fehlt, wenn keine Wand die Welle einschränkt?" },
  { vor: "Die Quantisierung entsteht durch das ", r: "Einsperren", w: [{ text: "Beschleunigen", grund: "Was macht aus einer freien Welle eine stehende Welle?" }, { text: "Messen", grund: "Die Energien stehen auch ohne Messung fest." }], mitte: " der Elektronenwelle. Je kleiner der Bereich, desto ", r2: "größer", w2: [{ text: "kleiner", grund: "Kürzerer Topf, kürzere Wellen: Was tun die Energien?" }, { text: "gleichmäßiger", grund: "Die Abstände werden durch die Breite nicht gleich." }], ende: " sind die Abstände der Energien.", h: "Was macht aus einer freien Welle eine stehende Welle?" },
  { vor: "Die Elektronenwelle im Topf ist eine ", r: "stehende Welle", w: [{ text: "fortlaufende Welle", grund: "Die Welle wird an beiden Wänden zurückgeworfen." }, { text: "gedämpfte Welle", grund: "Die Zustände bleiben erhalten." }], mitte: ". Im Grundzustand hat sie ", r2: "keinen Knoten", w2: [{ text: "einen Knoten", grund: "Wie viele Bäuche hat der Zustand mit $n = 1$?" }, { text: "zwei Knoten", grund: "Zähle die Nullstellen im Inneren des ersten Zustands." }], ende: " zwischen den Wänden.", h: "Wie sieht eine halbe Welle zwischen zwei festen Enden aus?" },
  { vor: "Macht man den Topf breiter, werden die passenden Wellenlängen ", r: "länger", w: [{ text: "kürzer", grund: "In einen breiten Topf passen längere halbe Wellen." }, { text: "unverändert", grund: "Die Wellenlänge hängt von der Breite ab." }], mitte: " und die Energien ", r2: "kleiner", w2: [{ text: "größer", grund: "Längere Wellen bedeuten kleineren Impuls." }, { text: "unverändert", grund: "Die Breite kommt in der Energieformel vor." }], ende: ".", h: "Wie hängt die Wellenlänge von der Breite ab?" },
];
const quant1: Gen = (rng) => {
  const s = pickN(rng, SAETZE, 2);
  return aufgabe(intro("Du erklärst, woher die Quantisierung kommt."), s.map((x, i) =>
    step(`Ergänze den ${i === 0 ? "ersten" : "zweiten"} Text.`, [satz(x.vor, selectGap(rng, x.r, x.w), x.mitte, selectGap(rng, x.r2, x.w2), x.ende)],
      x.h, `${x.vor}${x.r}${x.mitte}${x.r2}${x.ende}`)));
};

const KETTEN: { auftrag: string; zeilen: string[]; h: string }[] = [
  { auftrag: "Wie entstehen die festen Energien? Ordne die Gedankenkette.", h: "Womit beginnt die Erklärung: mit der Welle oder mit der Energie?", zeilen: [
    "Das Elektron wird durch eine Welle beschrieben.", "An den Wänden muss die Welle null sein.", "Nur bestimmte Wellenlängen passen in den Topf.", "Nur bestimmte Impulse sind möglich.", "Nur bestimmte Energien sind möglich."] },
  { auftrag: "Der Topf wird breiter. Ordne die Folgen.", h: "Was ändert sich zuerst, wenn die Wände auseinanderrücken?", zeilen: [
    "Der Topf wird breiter.", "Die passenden halben Wellen werden länger.", "Die zugehörigen Impulse werden kleiner.", "Die Energien werden kleiner.", "Die Niveaus liegen dichter zusammen."] },
  { auftrag: "Ein Proton ersetzt das Elektron im selben Topf. Ordne die Folgen.", h: "Was legen die Wände fest, und wo spielt erst die Masse eine Rolle?", zeilen: [
    "Ein Proton ersetzt das Elektron im selben Topf.", "Die passenden Wellenlängen bleiben gleich.", "Die Impulse bleiben gleich, die Masse ist größer.", "Die Energien werden kleiner.", "Die Niveaus liegen dichter zusammen."] },
];
const URSACHEN: Frage[] = [
  { f: "Was ist die eigentliche Ursache der Quantisierung im Topf?", r: "Die Bedingungen an den Wänden", w: [{ text: "Die kleine Masse des Elektrons", grund: "Die Masse bestimmt nur, wie groß die Abstände sind." }, { text: "Die negative Ladung des Elektrons", grund: "Die Ladung kommt in der Herleitung nicht vor." }, { text: "Die Beobachtung durch ein Messgerät", grund: "Die Energien sind auch ohne Messung festgelegt." }], h: "Was schränkt die Wellen ein?", e: "Die Wände erzwingen $\\psi = 0$, deshalb gibt es nur bestimmte Wellen." },
  { f: "Ein Elektron fliegt frei durch eine lange Röhre ohne Wände am Ende. Welche Energien kann es haben?", r: "Jede ist möglich.", w: [{ text: "Nur die Vielfachen von $E_1$.", grund: "Ohne Einschluss gibt es keine Bedingung an die Wellenlänge." }, { text: "Nur $n^2$-fache Werte von $E_1$.", grund: "Diese Formel gilt für den Topf mit zwei Wänden." }, { text: "Nur eine einzige Energie.", grund: "Die Bewegung kann schneller oder langsamer sein." }], h: "Gibt es Ränder, die die Welle auf null zwingen?", e: "Ohne Randbedingung ist jede Wellenlänge möglich." },
  { f: "Warum sieht man bei einem Atom nur scharfe Spektrallinien?", r: "Nur bestimmte Sprünge gibt es.", w: [{ text: "Das Gas filtert die anderen Farben heraus.", grund: "Die Atome senden die anderen Farben gar nicht aus." }, { text: "Das Prisma zeigt nur die hellsten Farben.", grund: "Auch ein gutes Gitter zeigt nur einzelne Linien." }, { text: "Die Elektronen bewegen sich nur langsam.", grund: "Die Geschwindigkeit allein macht keine Linien." }], h: "Was haben die Niveaus und die Photonen miteinander zu tun?", e: "Weil die Energien quantisiert sind, gibt es nur bestimmte Differenzen, also bestimmte Wellenlängen." },
  { f: "Zwei Töpfe sind gleich breit, in einem sitzt ein Elektron, im anderen ein Proton. Was unterscheidet die Energien?", r: "Beim Proton liegen sie dichter.", w: [{ text: "Beim Proton sind die Energien nicht quantisiert.", grund: "Auch das Proton ist eingesperrt und wird durch eine Welle beschrieben." }, { text: "Beim Proton liegen die Niveaus viel weiter auseinander.", grund: "Die Masse steht im Nenner der Energieformel." }, { text: "Die Energien sind in beiden Töpfen gleich.", grund: "Die Masse kommt in der Formel vor." }], h: "Wo steht die Masse in der Formel für $E_n$?", e: "$E_n$ ist proportional zu $\\frac{1}{m}$, die Quantisierung bleibt." },
  { f: "Der Topf wird immer breiter gemacht. Was passiert mit den Energieniveaus?", r: "Die Niveaus rücken zusammen.", w: [{ text: "Die Niveaus rücken auseinander.", grund: "Die Breite steht im Nenner." }, { text: "Es bleibt nur eine einzige Energie.", grund: "Es bleiben unendlich viele Zustände." }, { text: "Der Grundzustand steigt immer höher.", grund: "Ein größerer Topf erlaubt längere Wellen." }], h: "Wie hängt $E_n$ von $L$ ab?", e: "Bei großem $L$ liegen die Niveaus so dicht, dass sie fast wie ein Kontinuum wirken." },
  { f: "Warum gibt es im Topf keinen Zustand mit $n = 0$?", r: "Die Welle wäre überall null.", w: [{ text: "Weil $n$ eine negative Zahl sein muss.", grund: "Negative $n$ ergeben dieselben Wellen wie positive." }, { text: "Weil das Elektron dann zu schwer wäre.", grund: "Die Masse hängt nicht von $n$ ab." }, { text: "Weil die Wände dann verschwinden.", grund: "Die Wände bleiben, sie hängen nicht vom Zustand ab." }], h: "Setze $n = 0$ in $\\sin\\left(\\frac{n\\cdot\\pi\\cdot x}{L}\\right)$ ein.", e: "Für $n = 0$ ist $\\psi = 0$, es gäbe kein Elektron im Topf." },
  { f: "Ein Elektron springt zwischen zwei Niveaus. Welche Folge hat die Quantisierung für das Licht?", r: "Nur bestimmte Farben entstehen.", w: [{ text: "Es entstehen alle Wellenlängen gleichzeitig.", grund: "Die Energiedifferenzen sind fest." }, { text: "Das Licht wird heller, je größer $n$ ist.", grund: "Die Helligkeit hängt von der Zahl der Photonen ab." }, { text: "Es entsteht immer dieselbe Wellenlänge.", grund: "Verschiedene Sprünge haben verschiedene Differenzen." }], h: "Was ist beim Sprung zwischen zwei festen Niveaus festgelegt?", e: "Die Differenz zweier fester Energien bestimmt die Photonenenergie und damit die Wellenlänge." },
  { f: "Ein Schüler sagt: „Das Elektron darf jede Energie haben, wir messen nur manche.“ Was stimmt?", r: "Andere Energien gibt es nicht.", w: [{ text: "Er hat recht, die Messgeräte sind zu ungenau.", grund: "Die Linien bleiben auch bei genauen Geräten scharf." }, { text: "Er hat recht, wenn der Topf sehr schmal ist.", grund: "Schmal macht die Abstände größer, nicht beliebig." }, { text: "Er hat nur im Grundzustand recht.", grund: "Auch der Grundzustand hat eine feste Energie." }], h: "Gibt es Wellen, die die Wände nicht erfüllen?", e: "Wellen, die die Randbedingung nicht erfüllen, gibt es nicht." },
];
const quant2: Gen = (rng) => {
  const q = pick(rng, URSACHEN);
  const k = pick(rng, KETTEN);
  return aufgabe(intro("Wenn man ein Teilchen einsperrt, bleiben nur bestimmte Energien übrig."), [
    step(q.f, [wahl(rng, q.r, q.w)], q.h, q.e),
    step(k.auftrag, [ordnen(rng, k.zeilen, "von der Ursache zur Folge")], k.h, k.zeilen.join("\n")),
  ]);
};

const quant3: Gen = (rng) => {
  const paare = [
    { links: "feste Enden der Saite", rechts: "Wände des Topfes" },
    { links: "Auslenkung der Saite", rechts: "Wellenfunktion $\\psi$" },
    { links: "Frequenz $f_n$ des Obertons", rechts: "Energie $E_n$ des Zustands" },
    { links: "Grundschwingung", rechts: "Grundzustand" },
    { links: "Knoten der Saite", rechts: "Stellen ohne Nachweis" },
  ];
  const k = pick(rng, [2, 3, 4]);
  const m = pick(rng, [3, 4, 5, 6].filter((x) => x !== k));
  const f1 = pick(rng, [55, 65, 80, 110, 130]);
  const E1 = pick(rng, [0.4, 0.5, 1.5, 2]);
  const fk = k * f1, fm = m * f1, Ek = rund(k * k * E1, 6), Em = rund(m * m * E1, 6);
  const g = pickN(rng, paare, 4);
  return aufgabe(intro("Eine Saite und ein Elektron im Potenzialtopf bilden beide stehende Wellen."), [
    step("Ordne die Begriffe der Saite denen des Elektrons zu.", [zuordnen(rng, g.map((p) => ({ ...p, grund: "Überlege, welche Rolle dieser Teil bei der stehenden Welle spielt." })))], "Frage dich: Was spielt beim Elektron dieselbe Rolle?", g.map((p) => `${p.links}: ${p.rechts}`).join("\n")),
    step(`Eine Saite schwingt mit ${k} Bäuchen mit ${zg(fk, "Hz", `f_${k}`)}. Welche Frequenz hat sie mit ${m} Bäuchen?`, [satz(`$f_{${m}} =$ `, zahlGap(fm, { decimal: true, unit: "Hz", fehler: [{ wert: rund((fk * m * m) / (k * k), 4), frage: "Bei der Saite wächst die Frequenz gleichmäßig mit der Zahl der Bäuche." }] }))],
      "Bei der Saite ist jede Frequenz ein Vielfaches der Grundfrequenz. Welches Vielfache gehört zu welcher Zahl der Bäuche?", `$f_1 = \\frac{${fk}\\,\\mathsf{Hz}}{${k}} = ${f1}\\,\\mathsf{Hz}$\n$f_{${m}} = ${m}\\cdot f_1 = ${fm}\\,\\mathsf{Hz}$`),
    step(`Ein Elektron im Potenzialtopf hat im Zustand $n = ${k}$ die Energie ${zg(Ek, "eV", `E_${k}`, 3)}. Wie groß ist die Energie im Zustand $n = ${m}$?`, [satz(`$E_{${m}} =$ `, zahlGap(Em, { decimal: true, tolerance: 0.05, unit: "eV", fehler: [{ wert: rund((Ek * m) / k, 3), frage: "Beim Elektron wächst die Energie anders als die Saitenfrequenz." }] }))],
      "Beim Elektron ist $E = \\frac{p^2}{2m}$, und der Impuls folgt aus der Wellenlänge.", `$E_1 = \\frac{${komma(Ek, 3)}\\,\\mathsf{eV}}{${k * k}} = ${komma(E1, 3)}\\,\\mathsf{eV}$\n$E_{${m}} = ${m * m}\\cdot E_1 = ${komma(Em, 3)}\\,\\mathsf{eV}$`),
    step("Warum unterscheiden sich die beiden Faktoren?", [wahl(rng, "Nur die Saite hat eine feste Wellengeschwindigkeit.", [
      { text: "Die Saite hat andere Randbedingungen als der Topf.", grund: "Beide Enden sind in beiden Fällen fest, die Wellenlängen sind gleich." },
      { text: "Die Saite ist länger als der Topf, deshalb ist der Faktor kleiner.", grund: "Die Länge ändert $f_1$ und $E_1$, nicht den Faktor." },
      { text: "Beim Elektron passen mehr Wellenlängen in dieselbe Länge.", grund: "Die Wellenlängen sind in beiden Fällen $\\frac{2L}{n}$." },
    ])], "Vergleiche, wie man aus der Wellenlänge auf Frequenz oder Energie kommt.", "Gleiche Wellenlängen $\\frac{2L}{n}$, aber $f = \\frac{c}{\\lambda}$ ist linear und $E = \\frac{h^2}{2m\\cdot\\lambda^2}$ quadratisch in $n$."),
  ]);
};

// ---------------------------------------------------------------------------
// Orbitale

/** Drei Skizzen nebeneinander mit Namen darunter: groß genug zum Vergleichen (Karten in der Zuordnung wären winzig) */
function nebeneinander(bilder: Content[]): Content {
  const teile = bilder as Extract<Content, { t: "sketch" }>[];
  const breite = Math.max(...teile.map((b) => b.width)), hoehe = Math.max(...teile.map((b) => b.height));
  const schieben = ([x, y]: [number, number], dx: number): [number, number] => [rund(x + dx, 5), rund(y + 1.4, 5)];
  const items: SketchItem[] = teile.flatMap((b, i): SketchItem[] => {
    const dx = i * (breite + 0.2);
    return [...b.items.map((it): SketchItem => {
      if (it.k === "dots") return { ...it, points: it.points.map((p) => schieben(p, dx)) };
      if (it.k === "circle") return { ...it, center: schieben(it.center, dx) };
      if (it.k === "rect") return { ...it, at: schieben(it.at, dx) };
      if (it.k === "mark" || it.k === "text") return { ...it, at: schieben(it.at, dx) };
      if (it.k === "axes") return { ...it, at: schieben(it.at ?? [0, 0], dx) };
      return it;
    }), { k: "text", at: [dx + breite / 2, 0.4], text: `Bild ${"ABC"[i]}`, bold: true }];
  });
  return { t: "sketch", width: teile.length * breite + (teile.length - 1) * 0.2, height: hoehe + 1.4, items, alt: teile.map((b, i) => `Bild ${"ABC"[i]}: ${b.alt ?? ""}`).join(" ") };
}

type Orb = "1s" | "2s" | "2px" | "2py" | "2pz";
const ORB_NAME: Record<Orb, string> = { "1s": "1s", "2s": "2s", "2px": "2p (x-Richtung)", "2py": "2p (y-Richtung)", "2pz": "2p (z-Richtung)" };

/** Schnittebene durch den Kern: waagerechte und senkrechte Achse */
interface Ebene { h: "x" | "y"; v: "y" | "z"; orbs: Orb[] }
const EBENEN: Ebene[] = [
  { h: "x", v: "y", orbs: ["1s", "2s", "2px", "2py"] },
  { h: "x", v: "z", orbs: ["1s", "2s", "2px", "2pz"] },
  { h: "y", v: "z", orbs: ["1s", "2s", "2py", "2pz"] },
];
/** Form in der Ebene: s-Orbital, p waagerecht oder p senkrecht */
type Form = "1s" | "2s" | "ph" | "pv";
const form = (o: Orb, e: Ebene): Form => (o === "1s" || o === "2s" ? o : o === `2p${e.h}` ? "ph" : "pv");

const PUNKTZAHL = 420;
/** Punkte im Schnitt durch den Kern (Abstände in a₀). Die Dichte je Fläche folgt |ψ|², deshalb werden die Radien nach r·R(r)²
 *  verteilt (fest je Form, ohne Zufallsverbrauch). */
function orbitalPunkte(f: Form): [number, number][] {
  const rad = (r: number) => (f === "1s" ? r * Math.exp(-2 * r) : f === "2s" ? r * (2 - r) ** 2 * Math.exp(-r) : r ** 3 * Math.exp(-r));
  const dr = 0.02, werte: number[] = [];
  let summe = 0;
  for (let r = dr / 2; r < 18; r += dr) { summe += rad(r); werte.push(summe); }
  const rVon = (u: number) => { const i = werte.findIndex((v) => v >= u * summe); return (i + 0.5) * dr; };
  const winkelDichte = (t: number) => (f === "ph" ? Math.cos(t) ** 2 : f === "pv" ? Math.sin(t) ** 2 : 1);
  const tw: number[] = [];
  let ts = 0;
  for (let k = 0; k < 720; k++) { ts += winkelDichte(((k + 0.5) * Math.PI) / 360); tw.push(ts); }
  const tVon = (u: number) => ((tw.findIndex((v) => v >= u * ts) + 0.5) * Math.PI) / 360;
  return Array.from({ length: PUNKTZAHL }, (_, i) => {
    const r = rVon((i + 0.5) / PUNKTZAHL), t = tVon((i * 0.6180339887 + 0.13) % 1);
    return [r * Math.cos(t), r * Math.sin(t)] as [number, number];
  });
}
/** Radius der Markierungskreise in a₀ */
const MARKE_R = 0.7;
interface Marke { name: string; x: number; y: number; dx: number; dy: number }
function orbitalBild(f: Form, e: Ebene, marken: Marke[] = [], skala = 0.5): Content {
  const mitte = 5.6;
  // Punkte außerhalb des Bildes weglassen (bei größerem Maßstab rund, damit keine Kanten entstehen)
  const aussen = (x: number, y: number) => (skala > 0.5 ? Math.hypot(x, y) > 5.4 / skala : Math.abs(x) > 10 || Math.abs(y) > 10);
  const items: SketchItem[] = [{ k: "dots", points: orbitalPunkte(f).filter(([x, y]) => !aussen(x, y)).map(([x, y]) => [rund(mitte + x * skala, 3), rund(mitte + y * skala, 3)]), r: 0.05, color: "g1" }];
  items.push({ k: "mark", at: [mitte, mitte], color: "coral" }, { k: "axes", at: [0.2, 0.2], x: 1.5, y: 1.5, xLabel: e.h, yLabel: e.v });
  for (const p of marken) {
    const c: [number, number] = [rund(mitte + p.x * skala, 3), rund(mitte + p.y * skala, 3)];
    items.push({ k: "circle", center: c, r: MARKE_R * skala, color: "ink" }, { k: "text", at: [c[0] + p.dx, c[1] + p.dy], text: p.name, bold: true });
  }
  return { t: "sketch", width: 10.8, height: 10.8, items, alt: `Punktwolke der Nachweise eines Elektrons um den Kern, Schnitt in der ${e.h}-${e.v}-Ebene.` };
}

/** Zweiter Schritt der Stufe 1: ordnen oder deuten */
const ORBITAL_SCHRITTE: ((rng: Parameters<Gen>[0]) => Step)[] = [
  (rng) => step("Ordne die drei Orbitale des Wasserstoffs nach ihrer Energie, das niedrigste zuerst.", [gemischt(rng, ["1s", "2s", "2p"], "von niedriger zu hoher Energie", [[1, 2]])],
    "Beim Wasserstoff hängt die Energie nur von der Zahl vor dem Buchstaben ab.", "Zuerst 1s, dann 2s und 2p mit gleicher Energie."),
  (rng) => step("Ordne die drei Orbitale nach ihrer Ausdehnung, das kleinste zuerst.", [ordnen(rng, ["1s", "2s", "3s"], "von klein nach groß")],
    "Was passiert mit dem Abstand zum Kern, wenn die Zahl vor dem Buchstaben wächst?", "Je größer die Zahl der Schale, desto weiter reicht die Wolke: 1s, 2s, 3s."),
  (rng) => step("Welche zwei Orbitale haben beim Wasserstoff dieselbe Energie?", [wahl(rng, "2s und 2p", [
    { text: "1s und 2s", grund: "Vergleiche die Zahlen vor dem Buchstaben." },
    { text: "1s und 2p", grund: "Vergleiche die Zahlen vor dem Buchstaben." },
    { text: "1s und 3s", grund: "Diese beiden gehören zu verschiedenen Schalen." },
  ])], "Die Energie hängt beim Wasserstoff nur von der Schale ab.", "2s und 2p gehören beide zur Schale 2."),
  (rng) => step("Du vergleichst das 1s- und das 2s-Orbital. Welches reicht weiter vom Kern weg?", [wahl(rng, "das 2s-Orbital", [
    { text: "das 1s-Orbital", grund: "Vergleiche die Zahlen vor dem Buchstaben: Zu welcher Schale gehört mehr Energie?" },
    { text: "beide gleich weit", grund: "Die beiden gehören zu verschiedenen Schalen." },
  ])], "Höhere Schalen gehören zu höheren Energien. Wo hält sich ein Elektron mit mehr Energie eher auf?", "Das 2s-Orbital gehört zur höheren Schale und reicht weiter nach außen."),
  (rng) => step("Worin unterscheiden sich die drei 2p-Orbitale?", [wahl(rng, "nur in der Richtung", [
    { text: "in der Energie", grund: "Alle drei gehören zur selben Schale." },
    { text: "in der Größe", grund: "Alle drei sind gleich groß. Schau auf ihre Namen." },
    { text: "in der Zahl der Knotenflächen", grund: "Jedes 2p-Orbital hat gleich viele Knotenflächen." },
  ])], "Die Namen nennen x, y und z. Was bezeichnen diese Buchstaben?", "Die drei 2p-Orbitale sind gleich geformt und zeigen in x-, y- und z-Richtung."),
  (rng) => step("Ein Elektron im Wasserstoffatom wechselt vom 2s- in ein 2p-Orbital. Wie ändert sich dabei seine Energie?", [wahl(rng, "Sie bleibt gleich.", [
    { text: "Sie wird größer.", grund: "Vergleiche die Zahlen vor den Buchstaben." },
    { text: "Sie wird kleiner.", grund: "Vergleiche die Zahlen vor den Buchstaben." },
  ])], "Die Energie hängt beim Wasserstoff nur von der Schale ab.", "2s und 2p gehören zur selben Schale und haben im Wasserstoff dieselbe Energie."),
];
const orbitale1: Gen = (rng) => {
  const e = pick(rng, EBENEN);
  const drei = pickN(rng, e.orbs, 3);
  const bilder = shuffled(rng, drei);
  const namen = bilder.map((_, i) => `Bild ${"ABC"[i]}`);
  const zweiter = pick(rng, ORBITAL_SCHRITTE)(rng);
  return aufgabe([...intro(`Die Punkte zeigen, wo ein Elektron im Wasserstoffatom nachgewiesen wurde, in einem Schnitt durch den Kern in der $${e.h}$-$${e.v}$-Ebene.`), nebeneinander(bilder.map((x) => orbitalBild(form(x, e), e, [], 0.6)))], [
    step("Ordne jedem Orbital sein Bild zu.", [{ t: "match", left: drei.map((x) => ORB_NAME[x]), right: namen, answer: drei.map((x) => bilder.indexOf(x)), mistakes: drei.flatMap((x, left) => bilder.map((b, right) => ({ x, b, left, right })).filter((z) => z.b !== x).map((z) => ({ left: z.left, right: z.right, message: x.startsWith("2p") && z.b.startsWith("2p") ? "Beide Bilder zeigen zwei Bereiche. In welche Richtung liegen sie?" : x.endsWith("s") && z.b.endsWith("s") ? "Beide Bilder sehen von allen Seiten gleich aus. Welches Orbital hat einen leeren Ring zwischen Kern und Schale?" : "Sieht diese Wolke von allen Seiten gleich aus oder hat sie eine Richtung?" }))) }],
      "Ein s-Orbital sieht von allen Seiten gleich aus. Ein p-Orbital hat zwei Bereiche in einer Richtung.", drei.map((x) => `${ORB_NAME[x]}: ${namen[bilder.indexOf(x)]}`).join(", ")),
    zweiter,
  ]);
};

/** Stellen in der Wolke (in a₀): dicht, dünn besetzt und ohne Nachweis; nachgezählt in pruefeStellen. dx/dy = Lage des Buchstabens */
type Stelle = [number, number, number, number];
const PUNKTE: Record<Form, { viel: Stelle; wenig: Stelle; nie: Stelle }> = {
  "1s": { viel: [0, 0, 0.6, -0.55], wenig: [0, 2.5, 0.6, 0.35], nie: [-6, -6, 0.6, 0.35] },
  "2s": { viel: [0, 0, 0.6, -0.55], wenig: [0, -5, 0.6, -0.3], nie: [-1.532, 1.286, -0.6, 0.45] },
  ph: { viel: [2.5, 0, 0.55, 0.5], wenig: [-6, 0, -0.55, 0.5], nie: [0, 5, 0.6, 0.35] },
  pv: { viel: [0, 2.5, 0.6, 0.35], wenig: [0, -6, 0.6, -0.35], nie: [5, 0, 0.55, 0.5] },
};
const anzahl = (f: Form, s: Stelle) => orbitalPunkte(f).filter(([x, y]) => Math.hypot(x - s[0], y - s[1]) <= MARKE_R).length;
/** Sichert, dass die Antwort am Bild sicher ablesbar ist */
function pruefeStellen(f: Form): void {
  const p = PUNKTE[f], viel = anzahl(f, p.viel), wenig = anzahl(f, p.wenig), nie = anzahl(f, p.nie);
  if (nie !== 0 || wenig < 3 || viel < 3 * wenig) throw new Error(`Orbital ${f}: Markierungen nicht eindeutig (${viel}/${wenig}/${nie})`);
}
interface Radial { fn: string; ymax: number; frage: string; antwort: number; hint: string; erkl: string }
const S1 = "4*x^2*exp(-2*x)", S2 = "x^2*(2-x)^2*exp(-x)/8", P2 = "x^4*exp(-x)/24";
const RADIAL: Record<"1s" | "2s" | "2p", Radial[]> = {
  "1s": [
    { fn: S1, ymax: 0.7, frage: "Bei welchem Abstand $r$ ist die Kurve am höchsten?", antwort: 1, hint: "Suche den höchsten Punkt der Kurve.", erkl: "Der höchste Punkt liegt bei $r = 1\\,a_0$." },
  ],
  "2s": [
    { fn: S2, ymax: 0.25, frage: "Bei welchem Abstand $r > 0$ ist die Kurve null?", antwort: 2, hint: "Suche die Stelle, an der die Kurve zwischen zwei Bergen die Achse berührt.", erkl: "Bei $r = 2\\,a_0$ liegt eine Kugelfläche ohne Nachweise." },
    { fn: S2, ymax: 0.25, frage: "Bei welchem Abstand $r$ ist die Kurve am höchsten?", antwort: 5.2, hint: "Vergleiche die beiden Berge und lies den höheren ab.", erkl: "Der höchste Punkt liegt bei etwa $r = 5{,}2\\,a_0$." },
  ],
  "2p": [
    { fn: P2, ymax: 0.25, frage: "Bei welchem Abstand $r$ ist die Kurve am höchsten?", antwort: 4, hint: "Suche den höchsten Punkt der Kurve.", erkl: "Der höchste Punkt liegt bei $r = 4\\,a_0$." },
  ],
};
const radialBild = (r: Radial): Content => ({ t: "coord", xMax: 12, yMax: r.ymax, xStep: 1, yStep: r.ymax > 0.5 ? 0.1 : 0.05, xLabelEvery: 2, yNumbers: false, xLabel: "$r$ in a₀", yLabel: "Wahrscheinlichkeit", graphs: [{ fn: r.fn, domain: [0, 12] }] });
const orbitale2: Gen = (rng) => {
  const e = pick(rng, EBENEN);
  const o = pick(rng, e.orbs);
  const f = form(o, e);
  pruefeStellen(f);
  const p = PUNKTE[f];
  const buchstaben = shuffled(rng, ["A", "B", "C"]);
  const marken: Marke[] = [p.viel, p.wenig, p.nie].map(([x, y, dx, dy], i) => ({ name: buchstaben[i]!, x, y, dx, dy }));
  const [viel, wenig, nie] = buchstaben as [string, string, string];
  const r = pick(rng, RADIAL[o === "1s" || o === "2s" ? o : "2p"]);
  return aufgabe([...intro(`Die Wolke gehört zum ${ORB_NAME[o]}-Orbital, die Kreise markieren drei gleich große Stellen.`), orbitalBild(f, e, marken)], [
    step("In welchem Kreis liegen die Nachweise am dichtesten, und in welchem praktisch keine?", [satz("am dichtesten: ", selectGap(rng, viel, [wenig, nie].map((t) => ({ text: t, grund: "Vergleiche, wie viele Punkte in den drei gleich großen Kreisen liegen." }))), ", praktisch keine: ", selectGap(rng, nie, [viel, wenig].map((t) => ({ text: t, grund: "In diesem Kreis liegen noch Punkte. Schau genau in jeden Kreis." }))))],
      "Alle Kreise sind gleich groß. Zähle grob, wie viele Punkte in jedem liegen.", `In Kreis ${viel} liegen die meisten Punkte, in Kreis ${nie} ${o === "1s" ? "weit außerhalb" : "auf einer Knotenfläche"} liegt keiner.`),
    step(r.frage, [{ t: "text", parts: ["Die Kurve zeigt für dasselbe Orbital, wie wahrscheinlich ein Abstand $r$ vom Kern ist, alle Richtungen zusammen."] }, radialBild(r), satz("$r \\approx$ ", zahlGap(r.antwort, { decimal: true, tolerance: 0.35, unit: "a₀" }))], r.hint, r.erkl),
  ]);
};

const SCHALENFRAGEN: { f: string; r: string; w: { text: string; grund: string }[]; h: string; e: string }[] = [
  { f: "Wie viele Knotenflächen hat ein Orbital der Schale $n$?", r: "$n - 1$", w: [{ text: "$n$", grund: "Prüfe die erste Schale: Hat das 1s-Orbital eine Knotenfläche?" }, { text: "$n^2 - 1$", grund: "Prüfe die zweite Schale: Wie viele Flächen hat das 2s-Orbital?" }, { text: "$2n - 1$", grund: "Zähle beim 1s-Orbital nach." }], h: "Vergleiche die Schalen 1 und 2.", e: "Ein Orbital der Schale $n$ hat $n - 1$ Knotenflächen." },
  { f: "Ein Orbital hat genau eine Knotenfläche. Zu welcher Schale gehört es?", r: "$n = 2$", w: [{ text: "$n = 1$", grund: "Hat das 1s-Orbital eine Knotenfläche?" }, { text: "$n = 3$", grund: "In Schale 3 wären es mehr Flächen." }, { text: "$n = 4$", grund: "Wie viele Flächen gehören zu Schale 2?" }], h: "Wie viele Knotenflächen hat die Schale $n$?", e: "$n - 1 = 1$ ergibt $n = 2$." },
  { f: "Wie viele Knotenflächen hat ein Orbital der Schale $n = 3$?", r: "2", w: [{ text: "3", grund: "Zähle bei Schale 1: Sie hat keine Fläche." }, { text: "1", grund: "So viele hat schon die Schale 2." }, { text: "4", grund: "Die Zahl wächst um eins je Schale." }], h: "Um wie viel wächst die Zahl von Schale zu Schale?", e: "$3 - 1 = 2$." },
  { f: "Worin unterscheiden sich die Knotenflächen von 2s und 2p?", r: "Kugelfläche gegen Ebene", w: [{ text: "2s hat keine, 2p hat eine", grund: "Beide gehören zur Schale 2." }, { text: "2s hat zwei, 2p hat eine", grund: "Beide Orbitale der Schale 2 haben gleich viele." }, { text: "Beide haben eine Ebene", grund: "Die 2s-Wolke ist rundum gleich." }], h: "Wie muss die leere Stelle aussehen, wenn die Wolke rundum gleich ist?", e: "2s hat eine Kugelfläche, 2p eine Ebene durch den Kern." },
  { f: "Welche Ebene ist beim 2p-Orbital in x-Richtung die Knotenfläche?", r: "die $y$-$z$-Ebene", w: [{ text: "die $x$-$y$-Ebene", grund: "In dieser Ebene liegt die x-Richtung selbst, dort sind Nachweise." }, { text: "die $x$-$z$-Ebene", grund: "Die Ebene enthält die x-Richtung." }, { text: "keine Ebene", grund: "Ein p-Orbital hat eine Knotenfläche." }], h: "In welcher Ebene durch den Kern kommt die x-Richtung nicht vor?", e: "Die Knotenebene steht senkrecht zur x-Richtung." },
];
const orbitale3: Gen = (rng) => {
  const s = pick(rng, ["1s", "2s"] as Orb[]);
  const drei = shuffled(rng, [s, ...pickN(rng, (["1s", "2s", "2px", "2py", "2pz"] as Orb[]).filter((o) => o !== s), 2)]);
  const art = (o: Orb) => (o === "1s" ? "keine" : o === "2s" ? "Kugelfläche" : "Ebene");
  const zahl = (o: Orb) => (o === "1s" ? 0 : 1);
  const q = pick(rng, SCHALENFRAGEN);
  const zeilen: Extract<Content, { t: "table" }>["rows"] = drei.map((o) => [[ORB_NAME[o]], [zahlGap(zahl(o))], [selectGap(rng, art(o), ["keine", "Kugelfläche", "Ebene"].filter((a) => a !== art(o)).map((t) => ({ text: t, grund: "Wie sieht die Stelle aus, an der die Wolke leer ist? Rund um den Kern oder flach durch ihn?" })))]]);
  return aufgabe(intro("Eine Knotenfläche ist eine Fläche im Atom, auf der das Elektron nie nachgewiesen wird."), [
    step("Wie viele Knotenflächen hat jedes Orbital, und welche Form haben sie?", [tabelle(["Orbital", "Anzahl", "Form"], zeilen, true)],
      "Wo ist die Wolke leer, und wie sieht diese Stelle aus? Hat sie eine Richtung oder liegt sie rundum?", drei.map((o) => `${ORB_NAME[o]}: ${zahl(o)}, ${art(o)}`).join("\n")),
    step(q.f, [wahl(rng, q.r, q.w)], q.h, q.e),
  ]);
};

// ---------------------------------------------------------------------------
// Dreidimensionaler Potenzialtopf

type Tripel = [number, number, number];
const tripelText = (t: Tripel) => `(${t[0]}, ${t[1]}, ${t[2]})`;

/** Punktwolke im Würfel (Schnitt in einer Ebene), fest je Zustand; a und b = Quantenzahlen entlang der Achsen h und v */
function kastenBild(a: number, b: number, h: string, v: string): Content {
  const inv = (n: number, u: number) => {
    // Umkehrfunktion der Verteilung sin²(nπx) auf [0,1]
    let lo = 0, hi = 1;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (m - Math.sin(2 * n * Math.PI * m) / (2 * n * Math.PI) < u) lo = m; else hi = m; }
    return lo;
  };
  const items: SketchItem[] = [{ k: "rect", at: [1.6, 1.6], w: 8, h: 8 }, { k: "axes", at: [0.2, 0.2], x: 1.2, y: 1.2, xLabel: h, yLabel: v }];
  items.push({ k: "dots", points: Array.from({ length: 220 }, (_, i) => [rund(1.6 + 8 * inv(a, (i + 0.5) / 220), 3), rund(1.6 + 8 * inv(b, (i * 0.6180339887 + 0.21) % 1), 3)]), r: 0.07, color: "g1" });
  return { t: "sketch", width: 9.8, height: 9.8, items, alt: `Punktwolke im Würfel, Schnitt in der ${h}-${v}-Ebene.` };
}
interface Kasten { a: number; b: number; name: string }
const KAESTEN: { h: string; v: string; dritte: string; zustaende: Kasten[] }[] = [
  { h: "x", v: "y", dritte: "z", zustaende: [{ a: 1, b: 1, name: "1s" }, { a: 2, b: 1, name: "2p (x-Richtung)" }, { a: 1, b: 2, name: "2p (y-Richtung)" }] },
  { h: "x", v: "z", dritte: "y", zustaende: [{ a: 1, b: 1, name: "1s" }, { a: 2, b: 1, name: "2p (x-Richtung)" }, { a: 1, b: 2, name: "2p (z-Richtung)" }] },
  { h: "y", v: "z", dritte: "x", zustaende: [{ a: 1, b: 1, name: "1s" }, { a: 2, b: 1, name: "2p (y-Richtung)" }, { a: 1, b: 2, name: "2p (z-Richtung)" }] },
];
const GEMEINSAM: Frage[] = [
  { f: "Was haben der Würfel und das Wasserstoffatom gemeinsam?", r: "Stehende Wellen mit festen Energien", w: [{ text: "Die Energien folgen in beiden derselben Formel.", grund: "Im Atom wirkt der Kern, im Würfel nur die Wände." }, { text: "Beide haben Kugelflächen als Wände.", grund: "Der Würfel hat ebene Wände." }, { text: "Beide brauchen mehrere Elektronen.", grund: "Schon ein Elektron reicht." }], h: "Vergleiche Wellen, Knoten und Energien.", e: "In beiden entstehen stehende Wellen mit Knotenflächen und nur bestimmten Energien." },
  { f: "Welche Eigenschaft haben das 1s-Orbital und der Grundzustand im Würfel gemeinsam?", r: "Keine Knotenfläche", w: [{ text: "Genau eine ebene Knotenfläche", grund: "Sieh dir die Wolke des Grundzustands an." }, { text: "Eine exakt kugelförmige Wolke", grund: "Im Würfel ist die Verteilung an den Ecken anders." }, { text: "Größte Energie aller Zustände", grund: "Der Grundzustand hat die kleinste Energie." }], h: "Wo ist im Grundzustand die Wolke leer?", e: "Beide Grundzustände haben keine Knotenfläche im Inneren." },
  { f: "Warum haben die Zustände (2, 1, 1), (1, 2, 1) und (1, 1, 2) im Würfel dieselbe Energie?", r: "Die Knotenebene hat drei mögliche Lagen.", w: [{ text: "Jedes Elektron zählt dreimal.", grund: "Es ist von einem Zustand die Rede, nicht von Elektronen." }, { text: "Die Wände des Würfels sind unterschiedlich weich.", grund: "Alle Wände sind gleich." }, { text: "Die Energie hängt nicht von den Quantenzahlen ab.", grund: "Sie hängt von der Summe der Quadrate ab." }], h: "Was ändert sich an den Zahlen, wenn man sie nur vertauscht?", e: "Wie bei den drei p-Orbitalen: gleiche Energie, andere Richtung." },
  { f: "Was entspricht im Würfel der Knotenfläche eines p-Orbitals?", r: "Eine Ebene ohne Nachweise", w: [{ text: "Eine der Seitenwände des Würfels", grund: "An den Wänden ist die Welle immer $0$. Das gilt auch im Grundzustand." }, { text: "Eine Kugel um die Mitte", grund: "Welche Form hat die leere Stelle in den Bildern?" }, { text: "Ein leerer Würfel", grund: "Ein Zustand hat immer Nachweise." }], h: "Wo liegt in den Bildern die leere Stelle?", e: "Im Würfel liegt eine Ebene ohne Nachweise, beim p-Orbital eine Ebene durch den Kern." },
  { f: "Welcher Zustand im Würfel hat die kleinste Energie?", r: "der mit drei Einsen", w: [{ text: "der mit einer 2", grund: "Jede Quantenzahl geht im Quadrat in die Energie ein." }, { text: "der mit drei Nullen", grund: "Mit einer Null wäre die Welle überall null." }, { text: "alle gleich", grund: "Die Energie hängt von den Quantenzahlen ab." }], h: "Welche Quantenzahlen machen die Summe der Quadrate am kleinsten?", e: "(1, 1, 1) ergibt die kleinste Summe." },
  { f: "Was bestimmt die Energie eines Zustands im Würfel?", r: "die Quadrate der drei Zahlen", w: [{ text: "die Zahl der Punkte in der Wolke", grund: "Die Punkte zeigen nur, wo man das Elektron findet." }, { text: "nur die größte Zahl", grund: "Alle drei Richtungen zählen." }, { text: "die Lage der Ebene", grund: "Gleiche Zahlen in anderer Reihenfolge ergeben gleiche Energie." }], h: "Wie steht es in der Formel für $E$?", e: "$E$ ist proportional zu $n_x^2 + n_y^2 + n_z^2$." },
  { f: "Warum gibt es im Würfel und im Atom nur bestimmte Energien?", r: "Die Welle ist eingesperrt", w: [{ text: "Die Elektronen stoßen sich ab", grund: "Schon ein einzelnes Elektron hat nur bestimmte Energien." }, { text: "Die Messgeräte sind grob", grund: "Die Energien stehen unabhängig vom Messen fest." }, { text: "Das Elektron ist sehr klein", grund: "Die Größe allein erzeugt keine Stufen." }], h: "Was haben Würfel und Atom mit stehenden Wellen gemeinsam?", e: "In beiden ist die Elektronenwelle eingesperrt und bildet stehende Wellen." },
  { f: "Ein Atom ist rundum gleich, ein Würfel nicht. Was heißt das für die s-Wolke?", r: "Nur im Atom ist sie kugelförmig", w: [{ text: "Beide sind genau kugelförmig", grund: "Der Würfel hat Ecken und ebene Wände." }, { text: "Beide sind würfelförmig", grund: "Der Kern zieht nach allen Seiten gleich." }, { text: "Nur im Würfel ist sie kugelförmig", grund: "Der Würfel hat keine runde Form." }], h: "Welche Form hat die Umgebung des Elektrons jeweils?", e: "Die Form der Umgebung prägt die Wolke: im Atom Kugel, im Würfel Ecken." },
];
const kasten1: Gen = (rng) => {
  const k = pick(rng, KAESTEN);
  const drei = shuffled(rng, k.zustaende);
  const bilder = shuffled(rng, drei);
  const namen = bilder.map((_, i) => `Bild ${"ABC"[i]}`);
  const q = pick(rng, GEMEINSAM);
  return aufgabe([...intro(`Ein Elektron ist in einem Würfel gefangen. Die Bilder zeigen die Nachweise in einem Schnitt durch die $${k.h}$-$${k.v}$-Ebene, die Quantenzahl in $${k.dritte}$-Richtung ist 1.`), nebeneinander(bilder.map((z) => kastenBild(z.a, z.b, k.h, k.v)))], [
    step("Ordne jedem Orbital des Wasserstoffs das Bild mit den gleichen Knotenflächen zu.", [{ t: "match", left: drei.map((z) => z.name), right: namen, answer: drei.map((z) => bilder.indexOf(z)), mistakes: drei.flatMap((z, left) => bilder.map((b, right) => ({ b, left, right })).filter((x) => x.b !== z).map((x) => ({ left: x.left, right: x.right, message: "Suche die leeren Linien im Bild. Liegen sie dort, wo das Orbital seine Knotenfläche hat?" }))) }],
      "Ein s-Orbital hat keine Knotenfläche. Ein p-Orbital hat eine Ebene, die senkrecht zu seiner Richtung liegt.", drei.map((z) => `${z.name}: ${namen[bilder.indexOf(z)]}`).join(", ")),
    step(q.f, [wahl(rng, q.r, q.w)], q.h, q.e),
  ]);
};

/** alle Zustände mit Quantenzahlen 1 bis 3, nach Energie (in E₀) geordnet; bis 14 E₀ vollständig */
const eq = (t: Tripel) => t[0] ** 2 + t[1] ** 2 + t[2] ** 2;
const TRIPEL: Tripel[] = [1, 2, 3].flatMap((a) => [1, 2, 3].flatMap((b) => [1, 2, 3].map((c): Tripel => [a, b, c]))).sort((p, q) => eq(p) - eq(q));
const NIVEAUS = [3, 6, 9, 11, 12, 14].map((e) => ({ e, z: TRIPEL.filter((t) => eq(t) === e).length }));
const kasten2: Gen = (rng) => {
  const stufe = pick(rng, NIVEAUS);
  const drei = pickN(rng, TRIPEL.filter((t) => eq(t) <= 14 && eq(t) !== stufe.e), 3);
  return aufgabe(intro("Im Würfel hat der Zustand mit den Quantenzahlen $(n_x, n_y, n_z)$ die Energie $E = (n_x^2 + n_y^2 + n_z^2)\\cdot E_0$."), [
    step("Berechne die Energien der drei Zustände in Vielfachen von $E_0$.", [tabelle(["Zustand", "Energie in $E_0$"], drei.map((t) => [[tripelText(t)], [zahlGap(eq(t), { fehler: t[0] + t[1] + t[2] === eq(t) || drei.some((x) => eq(x) === t[0] + t[1] + t[2]) ? [] : [{ wert: t[0] + t[1] + t[2], frage: "Jede Quantenzahl geht im Quadrat ein." }] })]]), true)],
      "Quadriere jede der drei Zahlen und addiere dann.", drei.map((t) => `${tripelText(t)}: $${eq(t)}\\,E_0$`).join("\n")),
    step(`Wie viele verschiedene Zustände haben die Energie $${stufe.e}\\,E_0$? Die Quantenzahlen sind natürliche Zahlen.`, [satz(zahlGap(stufe.z, { fehler: stufe.z === 1 ? [] : [{ wert: 1, frage: "Vertausche die Quantenzahlen auf die drei Richtungen." }] }), " Zustände")],
      "Suche drei Quadratzahlen mit dieser Summe. Die Reihenfolge der Zahlen steht für x, y und z.", `Zu $${stufe.e}\\,E_0$ ${stufe.z === 1 ? "gehört" : "gehören"} ${TRIPEL.filter((t) => eq(t) === stufe.e).map(tripelText).join(", ")}.`),
  ]);
};

const ATOMSCHALEN: { f: string; n: number; fehler: { wert: number; frage: string }[]; h: string; e: string }[] = [
  { f: "Wie viele Elektronen passen beim Wasserstoffmodell in die Schale $n = 1$ (nur 1s)?", n: 2, fehler: [{ wert: 1, frage: "Bedenke den Spin." }], h: "Zähle die Orbitale und bedenke den Spin.", e: "1 Orbital mal 2 Elektronen sind 2." },
  { f: "Wie viele Elektronen passen beim Wasserstoffmodell in die Schale $n = 2$ (2s und drei 2p)?", n: 8, fehler: [{ wert: 4, frage: "Jedes Orbital fasst zwei Elektronen." }], h: "Zähle die Orbitale und bedenke den Spin.", e: "4 Orbitale mal 2 Elektronen sind 8." },
  { f: "Wie viele Elektronen passen in die drei 2p-Orbitale zusammen?", n: 6, fehler: [{ wert: 3, frage: "Jedes Orbital fasst zwei Elektronen." }, { wert: 8, frage: "Gefragt ist nur nach den p-Orbitalen." }], h: "Zähle die Orbitale und bedenke den Spin.", e: "3 Orbitale mal 2 Elektronen sind 6." },
  { f: "Wie viele Elektronen passen in 1s und 2s zusammen?", n: 4, fehler: [{ wert: 2, frage: "Es sind zwei Orbitale." }], h: "Zähle die Orbitale und bedenke den Spin.", e: "2 Orbitale mal 2 Elektronen sind 4." },
  { f: "Wie viele Elektronen passen in die Schalen $n = 1$ und $n = 2$ zusammen?", n: 10, fehler: [{ wert: 8, frage: "Auch die erste Schale zählt mit." }, { wert: 5, frage: "Jedes Orbital fasst zwei Elektronen." }], h: "Addiere die Orbitale beider Schalen.", e: "5 Orbitale mal 2 Elektronen sind 10." },
];
const kasten3: Gen = (rng) => {
  const niveau = pick(rng, NIVEAUS);
  const bis = NIVEAUS.filter((x) => x.e <= niveau.e);
  const voll = bis.reduce((s, x) => s + 2 * x.z, 0);
  const N = pick(rng, Array.from({ length: 21 }, (_, i) => i + 2));
  let rest = N;
  const besetzt: { e: number; z: number; n: number }[] = [];
  for (const nv of NIVEAUS) { if (rest <= 0) break; const n = Math.min(rest, 2 * nv.z); besetzt.push({ e: nv.e, z: nv.z, n }); rest -= n; }
  const hoechst = besetzt[besetzt.length - 1]!.e;
  const q = pick(rng, ATOMSCHALEN);
  return aufgabe(intro("Nach dem Pauli-Prinzip passen in jeden Zustand höchstens zwei Elektronen mit entgegengesetztem Spin. Im Würfel ist $E = (n_x^2 + n_y^2 + n_z^2)\\cdot E_0$."), [
    step(`Wie viele Elektronen passen höchstens in alle Zustände bis einschließlich $${niveau.e}\\,E_0$?`, [satz(zahlGap(voll, { fehler: [{ wert: voll / 2, frage: "Jeder Zustand nimmt zwei Elektronen auf." }, ...(2 * niveau.z === voll || 2 * niveau.z === voll / 2 ? [] : [{ wert: 2 * niveau.z, frage: "Alle Zustände darunter gehören auch dazu." }])] }), " Elektronen")],
      "Liste alle Zustände auf, deren Energie höchstens so groß ist. Jeder nimmt zwei Elektronen.", `Bis $${niveau.e}\\,E_0$ gibt es ${voll / 2} ${voll === 2 ? "Zustand" : "Zustände"}, also ${voll} Elektronen.`),
    step(`${N} Elektronen sollen in den Würfel. Welche Energie hat das höchste besetzte Niveau, wenn alle von unten aufgefüllt werden?`, [satz(zahlGap(hoechst), "$\\,E_0$")],
      "Fülle das unterste Niveau zuerst. Wie viele Zustände gehören zu jedem Niveau?", `${besetzt.map((b) => `$${b.e}\\,E_0$: ${b.z} ${b.z === 1 ? "Zustand" : "Zustände"}, ${b.n} Elektronen`).join("\n")}\nDas höchste besetzte Niveau ist $${hoechst}\\,E_0$.`),
    step(q.f, [satz(zahlGap(q.n, { fehler: q.fehler }), " Elektronen")], q.h, q.e),
  ]);
};

// ---------------------------------------------------------------------------
// Charakteristisches Röntgenspektrum

interface Element { name: string; sym: string; Z: number; K: number; L: number; M: number }
const ELEMENTE: Element[] = [
  { name: "Vanadium", sym: "V", Z: 23, K: 5.47, L: 0.52, M: 0.04 },
  { name: "Chrom", sym: "Cr", Z: 24, K: 5.99, L: 0.58, M: 0.05 },
  { name: "Mangan", sym: "Mn", Z: 25, K: 6.54, L: 0.64, M: 0.05 },
  { name: "Eisen", sym: "Fe", Z: 26, K: 7.11, L: 0.71, M: 0.06 },
  { name: "Cobalt", sym: "Co", Z: 27, K: 7.71, L: 0.78, M: 0.06 },
  { name: "Nickel", sym: "Ni", Z: 28, K: 8.33, L: 0.86, M: 0.07 },
  { name: "Kupfer", sym: "Cu", Z: 29, K: 8.98, L: 0.94, M: 0.08 },
  { name: "Zink", sym: "Zn", Z: 30, K: 9.66, L: 1.03, M: 0.09 },
  { name: "Molybdän", sym: "Mo", Z: 42, K: 20.0, L: 2.56, M: 0.41 },
  { name: "Silber", sym: "Ag", Z: 47, K: 25.51, L: 3.44, M: 0.57 },
  { name: "Wolfram", sym: "W", Z: 74, K: 69.5, L: 10.2, M: 2.3 },
];
const element = (name: string) => ELEMENTE.find((e) => e.name === name)!;
const kA = (e: Element) => rund(e.K - e.L, 3);
const kB = (e: Element) => rund(e.K - e.M, 3);

type Schale = "K" | "L" | "M" | "N";
interface Linie { name: string; von: Schale; nach: Schale; rang: number }
/** rang: größere Zahl = größere Photonenenergie (gilt für jedes Element) */
const LINIEN: Linie[] = [
  { name: "$K_\\alpha$", von: "L", nach: "K", rang: 3 }, { name: "$K_\\beta$", von: "M", nach: "K", rang: 4 },
  { name: "$L_\\alpha$", von: "M", nach: "L", rang: 1 }, { name: "$L_\\beta$", von: "N", nach: "L", rang: 2 },
];
/** Schalenschema mit drei nummerierten Übergängen */
function schalenBild(linien: Linie[], nummer: number[]): Content {
  const y: Record<Schale, number> = { K: 0.8, L: 3.8, M: 5.4, N: 6.6 };
  const items: SketchItem[] = (["K", "L", "M", "N"] as const).flatMap((s): SketchItem[] => [{ k: "line", from: [1, y[s]], to: [8, y[s]], thick: true }, { k: "text", at: [0.5, y[s]], text: s, bold: true }]);
  linien.forEach((l, i) => { const x = 2.5 + 2 * i; items.push({ k: "line", from: [x, y[l.von]], to: [x, y[l.nach]], arrow: true, color: "g1" }, { k: "text", at: [x + 0.4, (y[l.von] + y[l.nach]) / 2], text: String(nummer[i]), bold: true }); });
  return { t: "sketch", width: 8.6, height: 7.2, items, alt: "Energieniveaus der Schalen K, L, M und N mit drei nummerierten Pfeilen." };
}

const roentgen1: Gen = (rng) => {
  const e = pick(rng, ELEMENTE);
  const linien = shuffled(rng, pickN(rng, LINIEN, 3));
  const nummer = shuffled(rng, [1, 2, 3]);
  const zeilen = linien.map((l, i) => ({ n: nummer[i]!, l })).sort((a, b) => a.n - b.n);
  const paar = pickN(rng, linien, 2);
  const groesser = paar[0]!.rang > paar[1]!.rang ? paar[0]! : paar[1]!;
  const kleiner = groesser === paar[0] ? paar[1]! : paar[0]!;
  return aufgabe([...intro(`Beim ${e.name} wurde ein Elektron aus einer inneren Schale herausgeschlagen. Die Pfeile zeigen Elektronen, die nachrücken und dabei Röntgenstrahlung aussenden.`), schalenBild(linien, nummer)], [
    step("Welche Linie gehört zu welchem Pfeil?", [{ t: "text", parts: zeilen.flatMap((z, k) => [`${k ? ", " : ""}Pfeil ${z.n}: `, selectGap(rng, z.l.name, linien.filter((x) => x !== z.l).map((x) => ({ text: x.name, grund: x.nach !== z.l.nach ? `Auf welcher Schale endet Pfeil ${z.n}? Welcher große Buchstabe gehört dazu?` : `Von welcher Schale kommt Pfeil ${z.n}? Ist es die nächste Schale oder die übernächste?` })))]) }],
      "Der große Buchstabe nennt die Schale, auf der das Elektron landet. Alpha ist der Sprung von der nächsten Schale.", zeilen.map((z) => `Pfeil ${z.n}: ${z.l.name}`).join(", ")),
    step(`Welche der Linien ${paar[0]!.name} und ${paar[1]!.name} hat die größere Energie?`, [wahl(rng, groesser.name, [{ text: kleiner.name, grund: "Vergleiche die Länge der Pfeile im Schema. Welcher Sprung ist tiefer?" }, { text: "beide gleich", grund: "Vergleiche Start und Ziel der beiden Pfeile." }])],
      "Die Energie des Photons ist der Unterschied der beiden Niveaus.", `Der Sprung von ${groesser.name} überbrückt den größeren Energieunterschied.`),
  ]);
};

const niveauTabelle = (e: Element) => tabelle(["Schale", "Bindungsenergie"], [["K", e.K], ["L", e.L], ["M", e.M]].map(([s, v]) => [[`${s as string}-Schale`], [`$-${komma(v as number, 3)}\\,\\mathsf{keV}$`]]), true);
const roentgen2: Gen = (rng) => {
  const e = pick(rng, ELEMENTE);
  const linie = pick(rng, ["α", "β"] as const);
  const E = linie === "α" ? kA(e) : kB(e);
  const von = linie === "α" ? "L" : "M";
  const lam = rund(HC_EV_NM / E, 4);
  return aufgabe([...intro(`Bei ${e.name} rückt ein Elektron von der ${von}-Schale in die leere K-Schale nach. Die Tabelle gibt die Energien der Schalen an.`), niveauTabelle(e)], [
    step(`Welche Energie hat die Linie $K_\\${linie === "α" ? "alpha" : "beta"}$?`, [groesse(E, "keV", "$E =$", ["keV", "eV", "nm", "J"], { rel: 0.003, fehler: [{ value: e.K, message: "Das Elektron kommt nicht von außen, sondern aus einer Schale. Welche Energie hat es vorher schon?" }, { value: rund(e.K + (linie === "α" ? e.L : e.M), 3), message: "Beide Energien sind negativ. Bilde den Unterschied, nicht die Summe." }].filter((f) => Math.abs(f.value - E) > 0.004 * E) })],
      "Die Photonenenergie ist der Unterschied zwischen Start- und Zielschale.", `$E = (-${komma(von === "L" ? e.L : e.M, 3)}) - (-${komma(e.K, 3)})\\,\\mathsf{keV} = ${komma(E, 3)}\\,\\mathsf{keV}$.`),
    step("Welche Wellenlänge hat diese Strahlung? Nutze $E\\cdot\\lambda = 1240\\,\\mathsf{eV}\\cdot\\mathsf{nm}$.", [groesse(lam, "pm", "$\\lambda =$", ["pm", "nm", "keV", "m"], { rel: 0.006 })],
      "Rechne die Energie zuerst in Elektronvolt um.", `$\\lambda = \\frac{1240\\,\\mathsf{eV}\\cdot\\mathsf{nm}}{${komma(E * 1000, 4)}\\,\\mathsf{eV}} = ${komma(lam, 4)}\\,\\mathsf{pm}$.`),
  ]);
};

/** Bremsspektrum mit zwei charakteristischen Linien; Energie in keV */
function spektrumBild(U: number, e: Element, xMax: number, xStep: number): Content {
  const bremsen = (x: number) => (x >= U ? 0 : 2.2 * ((U - x) / U) * (1 - Math.exp(-x / (U / 8))));
  const linien = [{ x: kA(e), h: 9 }, { x: kB(e), h: 5 }];
  const b = xMax / 130;
  const pts: [number, number][] = Array.from({ length: 201 }, (_, i) => rund((U * i) / 200, 4))
    .filter((x) => !linien.some((l) => Math.abs(x - l.x) < b))
    .map((x) => [x, rund(bremsen(x), 4)]);
  for (const l of linien) pts.push([l.x - b, rund(bremsen(l.x - b), 4)], [l.x, l.h], [l.x + b, rund(bremsen(l.x + b), 4)]);
  pts.sort((p, q) => p[0] - q[0]);
  return { t: "coord", xMax, yMax: 10, xStep, yStep: 1, yNumbers: false, xLabel: "$E$ in keV", yLabel: "Intensität", xLabelEvery: xStep * 2, lines: [{ points: pts }] };
}
const ANODEN: { e: Element; U: number; xMax: number; step: number }[] = (
  [["Vanadium", 10, 12, 1], ["Chrom", 10, 12, 1], ["Chrom", 12, 14, 1], ["Mangan", 12, 14, 1], ["Eisen", 14, 16, 1], ["Eisen", 18, 20, 1],
    ["Nickel", 16, 18, 1], ["Nickel", 20, 22, 1], ["Kupfer", 16, 18, 1], ["Kupfer", 22, 24, 1], ["Zink", 18, 20, 1], ["Molybdän", 30, 34, 2], ["Molybdän", 40, 44, 2]] as const
).map(([n, U, xMax, step]) => ({ e: element(n), U, xMax, step }));
const roentgen3: Gen = (rng) => {
  const a = pick(rng, ANODEN);
  const E = kA(a.e);
  // Tabelle: das Element und drei weitere, deren K_α-Werte sich deutlich unterscheiden
  const wahl4 = [a.e];
  for (const x of shuffled(rng, ELEMENTE.filter((x) => x.name !== "Wolfram"))) if (wahl4.length < 4 && wahl4.every((w) => Math.abs(kA(w) - kA(x)) >= 1.1)) wahl4.push(x);
  const wahlE = shuffled(rng, wahl4);
  const liste = tabelle(["Element", "$K_\\alpha$ in keV"], wahlE.map((x) => [[x.name], [komma(kA(x), 3).replace("{,}", ",")]]), true);
  return aufgabe([...intro("Du siehst das Spektrum einer Röntgenröhre mit unbekannter Anode."), spektrumBild(a.U, a.e, a.xMax, a.step)], [
    step("Mit welcher Beschleunigungsspannung wird die Röhre betrieben?", [satz("$U_B =$ ", zahlGap(a.U, { decimal: true, tolerance: a.step / 2 + 0.1, unit: "kV", fehler: [{ wert: E, frage: "Du hast eine Linie abgelesen. Wo endet das Spektrum ganz rechts?" }] }))],
      "Die höchste Energie im Spektrum gehört zu Elektronen, die ihre ganze Energie auf einmal abgeben.", `Das Spektrum endet bei ${a.U} keV, also ist $U_B = ${a.U}\\,\\mathsf{kV}$.`),
    step("Aus welchem Element besteht die Anode? Nutze die größte Linie und die Tabelle.", [liste, wahl(rng, a.e.name, wahlE.filter((x) => x !== a.e).map((x) => ({ text: x.name, grund: "Lies die Energie der höchsten Linie ab und vergleiche sie mit der Tabelle." })))],
      "Die höchste Linie ist $K_\\alpha$. Lies ihre Energie an der x-Achse ab.", `Die große Linie liegt bei etwa ${zahlText(E, 2)} keV, das ist ${a.e.name}.`),
    step(`Nach Moseley gilt für die $K_\\alpha$-Linie $E = 10{,}2\\,\\mathsf{eV}\\cdot(Z - 1)^2$. Welche Ordnungszahl folgt aus dem Tabellenwert für ${a.e.name}?`, [satz("$Z =$ ", zahlGap(a.e.Z, { decimal: true, tolerance: 0.6, fehler: [{ wert: a.e.Z - 1, frage: "Die Wurzel liefert erst $Z - 1$." }] }))],
      "Rechne die Energie in Elektronvolt um, teile durch 10,2 eV und ziehe die Wurzel. Dann fehlt noch ein Schritt.", `$Z = \\sqrt{\\frac{${komma(E * 1000, 4)}\\,\\mathsf{eV}}{10{,}2\\,\\mathsf{eV}}} + 1 \\approx ${a.e.Z}$.`),
    step("Die Spannung wird erhöht. Was ändert sich?", [wahl(rng, "Die Grenze rückt nach rechts, die Linien bleiben.", [
      { text: "Die Linien wandern nach rechts, die Grenze bleibt.", grund: "Die Linienenergien hängen nur vom Element ab, nicht von der Spannung." },
      { text: "Grenze und Linien wandern gemeinsam nach rechts.", grund: "Die Schalenenergien ändern sich durch die Röhrenspannung nicht." },
      { text: "Die Grenze und die Linien verschwinden.", grund: "Mit mehr Energie lassen sich die Atome erst recht anregen." },
    ])], "Was bestimmt die Grenze, was bestimmt die Lage der Linien?", "Die Grenze ist $e\\cdot U_B$, die Linien sind Schalendifferenzen des Elements."),
  ]);
};

// ---------------------------------------------------------------------------
// Fluoreszenz

interface Leuchtstoff { E2: number; E1: number }
const STOFFE: Leuchtstoff[] = [
  { E2: 4.88, E1: 2.27 }, { E2: 4.88, E1: 2.03 }, { E2: 4.88, E1: 2.75 }, { E2: 3.4, E1: 2.34 }, { E2: 3.4, E1: 2.1 },
  { E2: 3.26, E1: 2.48 }, { E2: 4.0, E1: 2.18 }, { E2: 3.1, E1: 1.91 }, { E2: 3.65, E1: 2.6 }, { E2: 4.4, E1: 2.4 },
  { E2: 4.88, E1: 2.5 }, { E2: 4.88, E1: 1.95 }, { E2: 3.4, E1: 2.55 }, { E2: 3.26, E1: 2.2 }, { E2: 4.0, E1: 2.8 }, { E2: 3.1, E1: 2.33 },
  { E2: 3.65, E1: 2.07 }, { E2: 4.4, E1: 2.85 }, { E2: 3.8, E1: 2.29 }, { E2: 4.2, E1: 2.63 }, { E2: 3.55, E1: 2.38 },
];
type Art = 0 | 1 | 2; // Index in ARTEN
/** Pfeile eines Schemas in zeitlicher Reihenfolge: Startniveau, Zielniveau, Art */
interface Schema { niveaus: number; pfeile: [number, number, Art][]; stoffe: string[] }
const FEST = ["ein Textmarker", "ein Leuchtstoff", "ein Mineral unter UV-Licht", "eine Sicherheitsfaser im Geldschein", "ein Waschmittel unter UV-Licht"];
const SCHEMATA: Schema[] = [
  { niveaus: 3, pfeile: [[0, 2, 0], [2, 1, 1], [1, 0, 2]], stoffe: FEST },
  { niveaus: 4, pfeile: [[0, 3, 0], [3, 2, 1], [2, 1, 2], [1, 0, 1]], stoffe: FEST },
  { niveaus: 4, pfeile: [[0, 3, 0], [3, 1, 2], [1, 0, 1]], stoffe: FEST },
  { niveaus: 4, pfeile: [[0, 3, 0], [3, 2, 1], [2, 1, 2], [1, 0, 2]], stoffe: FEST },
  { niveaus: 3, pfeile: [[0, 2, 0], [2, 0, 2]], stoffe: ["Natriumdampf im Licht einer Natriumlampe", "Quecksilberdampf unter UV-Licht", "ein dünnes Gas, das mit passendem Licht bestrahlt wird"] },
];
const NIVEAUHOEHEN: Record<number, number[]> = { 3: [0.6, 4.2, 6.0], 4: [0.6, 2.8, 4.8, 6.4] };
/** Niveauschema mit nummerierten Pfeilen; Übergänge ohne Licht gestrichelt */
function fluoBild(schema: Schema, nummer: number[], platz: number[]): Content {
  const y = NIVEAUHOEHEN[schema.niveaus]!;
  const items: SketchItem[] = y.flatMap((v, i): SketchItem[] => [{ k: "line", from: [1.2, v], to: [8.6, v], thick: i === 0 }, { k: "text", at: [0.4, v], text: `E${"₀₁₂₃"[i]}` }]);
  schema.pfeile.forEach(([von, nach, art], i) => {
    const x = 2.2 + 1.7 * platz[i]!, a = y[von]!, b = y[nach]!;
    items.push({ k: "line", from: [x, a], to: [x, b], arrow: true, dashed: art === 1, color: "g1" }, { k: "text", at: [x + 0.4, (a + b) / 2], text: String(nummer[i]), bold: true });
  });
  return { t: "sketch", width: 9, height: 7, items, alt: `${schema.niveaus} Energieniveaus mit ${schema.pfeile.length} nummerierten Pfeilen.` };
}
const ARTEN = ["Absorption eines Photons", "Abgabe ohne Licht (Wärme)", "Aussendung eines Photons"];
const fluo1: Gen = (rng) => {
  const schema = pick(rng, SCHEMATA);
  const nummer = shuffled(rng, schema.pfeile.map((_, i) => i + 1));
  const stoff = pick(rng, schema.stoffe);
  const platz = shuffled(rng, schema.pfeile.map((_, i) => i));
  const sortiert = schema.pfeile.map(([, , art], i) => ({ n: nummer[i]!, art })).sort((a, b) => a.n - b.n);
  const zeitlich = schema.pfeile.map((_, i) => `Pfeil ${nummer[i]}`);
  // ohne Verlust hat das ausgesendete Photon die Energie des aufgenommenen
  const resonanz = schema.pfeile.length === 2;
  const gleich = "gleich lang wie beim aufgenommenen Licht", laenger = "länger als beim aufgenommenen Licht";
  return aufgabe([...intro(`Das Schema zeigt, wie ${stoff} leuchtet. Gestrichelte Pfeile stehen für Übergänge ohne Licht.`), fluoBild(schema, nummer, platz)], [
    step("Bringe die Pfeile in die zeitliche Reihenfolge.", [ordnen(rng, zeitlich, "vom ersten bis zum letzten Übergang")],
      "Zuerst muss das Elektron Energie aufnehmen. Jeder weitere Pfeil beginnt dort, wo der vorige endet.", zeitlich.join(", ")),
    step("Was passiert bei jedem Pfeil?", [{ t: "text", parts: sortiert.flatMap((s, k) => [`${k ? ", " : ""}Pfeil ${s.n}: `, selectGap(rng, ARTEN[s.art]!, ARTEN.filter((_, j) => j !== s.art).map((t) => ({ text: t, grund: "Schau auf die Richtung des Pfeils und darauf, ob er gestrichelt ist." })))]) }],
      "Ein Pfeil nach oben braucht Energie, ein Pfeil nach unten gibt Energie ab. Gestrichelt heißt ohne Licht.", sortiert.map((s) => `Pfeil ${s.n}: ${ARTEN[s.art]}`).join("\n")),
    step("Vergleiche die Wellenlängen: Wie ist die Wellenlänge beim ausgesendeten Licht?", [wahl(rng, resonanz ? gleich : laenger, [
      { text: resonanz ? laenger : gleich, grund: "Vergleiche die Länge des Pfeils nach oben mit der Länge jedes leuchtenden Pfeils nach unten." },
      { text: "kürzer als beim aufgenommenen Licht", grund: "Kürzere Wellen heißen mehr Energie. Kann ein Photon mehr Energie haben, als aufgenommen wurde?" },
    ])], "Die Länge eines Pfeils gibt die Energie an. Mehr Energie bedeutet kürzere Wellen.",
      resonanz ? "Der Sprung zurück ist so groß wie der Sprung nach oben, also ist die Wellenlänge gleich." : "Jeder leuchtende Sprung nach unten ist kleiner als der Sprung nach oben, also ist die Wellenlänge länger."),
  ]);
};

const fluo2: Gen = (rng) => {
  const s = pick(rng, STOFFE);
  const lAn = rund(HC_EV_NM / s.E2, 3), lAb = rund(HC_EV_NM / s.E1, 3);
  return aufgabe(intro(`Ein Leuchtstoff nimmt ein Photon auf und hebt ein Elektron von ${zg(0, "eV", "E_0")} auf ${zg(s.E2, "eV", "E_2", 3)}. Es gelangt auf ${zg(s.E1, "eV", "E_1", 3)} und fällt von dort leuchtend zurück.`), [
    step("Welche Wellenlänge hat das aufgenommene Licht, welche das ausgesendete? Nutze $E\\cdot\\lambda = 1240\\,\\mathsf{eV}\\cdot\\mathsf{nm}$.", [
      groesse(lAn, "nm", "$\\lambda_{\\mathrm{auf}} =$", ["nm", "µm", "eV", "Hz"]),
      groesse(lAb, "nm", "$\\lambda_{\\mathrm{ab}} =$", ["nm", "µm", "eV", "Hz"], { fehler: [{ value: rund(HC_EV_NM / (s.E2 - s.E1), 3), message: "Das Licht entsteht beim Sprung von $E_1$ nach $E_0$, nicht beim Schritt ohne Licht." }] }),
    ], "Teile 1240 durch die Energie des jeweiligen Sprungs in Elektronvolt.", `$\\lambda_{\\mathrm{auf}} = \\frac{1240}{${komma(s.E2, 3)}}\\,\\mathsf{nm} = ${komma(lAn, 3)}\\,\\mathsf{nm}$\n$\\lambda_{\\mathrm{ab}} = \\frac{1240}{${komma(s.E1, 3)}}\\,\\mathsf{nm} = ${komma(lAb, 3)}\\,\\mathsf{nm}$`),
    step("Warum ist das ausgesendete Licht langwelliger als das aufgenommene?", [wahl(rng, "Ein Teil der Energie geht vorher ohne Licht ab.", [
      { text: "Es werden weniger Photonen ausgesendet als aufgenommen.", grund: "Die Zahl der Photonen ändert die Wellenlänge nicht. Was bestimmt die Wellenlänge eines Photons?" },
      { text: "Der Stoff nimmt nur einen Teil jedes Photons auf.", grund: "Ein Photon wird immer als Ganzes aufgenommen." },
      { text: "Das Elektron kehrt nicht bis zum Grundzustand zurück.", grund: "Schau nach, auf welches Niveau das Elektron zurückfällt." },
    ])], "Vergleiche den Sprung nach oben mit dem leuchtenden Sprung nach unten.", `Aufgenommen werden ${zahlText(s.E2, 3)} eV, ausgesendet nur ${zahlText(s.E1, 3)} eV. Weniger Energie bedeutet längere Wellen.`),
  ]);
};

/** Spektrum als Funktion von x in nm: Linien bzw. breiter Buckel */
const lampenSpektrum = (art: "roehre" | "led", v: number) => (art === "roehre"
  ? `0.9*exp(-((x-${436 + v})/6)^2)+0.8*exp(-((x-${546 + v})/6)^2)+exp(-((x-${611 + v})/6)^2)`
  : `0.95*exp(-((x-${455 + v})/14)^2)+0.6*exp(-((x-${570 + v})/60)^2)`);
/** beide Spektren in einem Diagramm, A oben, B unten: ohne Scrollen vergleichbar */
function spektrenBild(oben: string, unten: string): Content {
  return { t: "coord", xMin: 350, xMax: 800, yMax: 2.6, xStep: 25, yStep: 0.65, xLabelEvery: 100, yNumbers: false, xLabel: "λ in nm", yLabel: "Intensität",
    graphs: [{ fn: `1.3+${oben}`, domain: [350, 800], label: "A" }, { fn: unten, domain: [350, 800], label: "B" }] };
}
const AUSSAGEN: { t: string; korb: number }[] = [
  { t: "UV-Strahlung entsteht durch eine Gasentladung mit Quecksilber.", korb: 0 },
  { t: "Der Leuchtstoff sitzt innen auf dem Glasrohr.", korb: 0 },
  { t: "Die Lampe enthält Quecksilber und muss besonders entsorgt werden.", korb: 0 },
  { t: "Ein Halbleiterchip sendet blaues Licht aus.", korb: 1 },
  { t: "Ein Teil des blauen Lichts bleibt sichtbar.", korb: 1 },
  { t: "Der Leuchtstoff auf dem Chip macht aus Blau gelbes Licht.", korb: 1 },
  { t: "Ein Leuchtstoff wandelt energiereiches in energieärmeres Licht.", korb: 2 },
  { t: "Bei der Umwandlung geht ein Teil der Energie als Wärme ab.", korb: 2 },
];
const fluo3: Gen = (rng) => {
  const v = pick(rng, [-8, 0, 8]);
  const karten = shuffled(rng, ["roehre", "led"] as const);
  const aussagen = shuffled(rng, [...pickN(rng, AUSSAGEN.filter((x) => x.korb === 0), 2), ...pickN(rng, AUSSAGEN.filter((x) => x.korb === 1), 2), ...pickN(rng, AUSSAGEN.filter((x) => x.korb === 2), 1)]);
  const [an, ab] = pick(rng, [[254, 450], [254, 546], [254, 611], [365, 550], [450, 560], [450, 600]] as const);
  const eta = rund((100 * an) / ab, 3);
  return aufgabe(intro("Leuchtstoffröhre und weiße LED erzeugen ihr Licht beide mit Hilfe eines Leuchtstoffs."), [
    step("Welches Spektrum gehört zur Leuchtstoffröhre?", [
      spektrenBild(lampenSpektrum(karten[0]!, v), lampenSpektrum(karten[1]!, v)),
      { t: "choice", options: ["A", "B"], answer: [karten.indexOf("roehre")], mistakes: [{ option: karten.indexOf("led"), message: "Was regt in dieser Lampe den Leuchtstoff an, und wie sieht das Licht davon im Spektrum aus?" }] },
    ], "Was regt in jeder Lampe den Leuchtstoff an, und wie sieht das Licht davon im Spektrum aus?", "Die scharfen Linien gehören zur Röhre mit ihrem Gas und den Leuchtstoffen."),
    step("Sortiere die Aussagen.", [{ t: "match", layout: "bins", left: aussagen.map((x) => x.t), right: ["Leuchtstoffröhre", "weiße LED", "beide"], answer: aussagen.map((x) => x.korb), mistakes: aussagen.flatMap((x, left) => [0, 1, 2].filter((k) => k !== x.korb).map((right) => ({ left, right, message: x.korb === 2 ? "Überlege, ob diese Aussage für jeden Leuchtstoff gilt." : "Überlege, woher bei dieser Lampe das Anregungslicht kommt." }))) }],
      "Frage bei jeder Aussage: Was regt den Leuchtstoff an?", ["Leuchtstoffröhre: " + aussagen.filter((x) => x.korb === 0).map((x) => x.t).join(" "), "weiße LED: " + aussagen.filter((x) => x.korb === 1).map((x) => x.t).join(" "), "beide: " + aussagen.filter((x) => x.korb === 2).map((x) => x.t).join(" ")].join("\n")),
    step(`Ein Leuchtstoff wird mit ${zg(an, "nm")} angeregt und sendet ${zg(ab, "nm")} aus. Welcher Anteil der Energie eines Photons steckt noch im ausgesendeten Licht?`, [satz(zahlGap(eta, { decimal: true, tolerance: 0.6, unit: "%", fehler: [{ wert: rund((100 * ab) / an, 3), frage: "Mehr als 100 Prozent kann es nicht sein. Welche Wellenlänge gehört zur größeren Energie?" }] }))],
      "Die Energie eines Photons ist umgekehrt proportional zur Wellenlänge.", `$\\frac{E_{\\mathrm{ab}}}{E_{\\mathrm{auf}}} = \\frac{\\lambda_{\\mathrm{auf}}}{\\lambda_{\\mathrm{ab}}} = \\frac{${an}}{${ab}} \\approx ${komma(eta, 3)}\\,\\%$`),
  ]);
};

// ---------------------------------------------------------------------------

const WTR: BlockDef["tools"] = { 1: "wtr", 2: "wtr", 3: "wtr" };

export const atomBBlocks: BlockDef[] = [
  block("atomh-topf-zustaende", zustand1, zustand2, zustand3),
  block("atomh-topf-energie", energie1, energie2, energie3, WTR),
  block("atomh-topf-herleitung", herleitung(1), herleitung(2), herleitung(3)),
  block("atomh-topf-grenzen", grenzen1, grenzen2, grenzen3, WTR),
  block("atomh-quantisierung", quant1, quant2, quant3),
  block("atomh-orbitale", orbitale1, orbitale2, orbitale3),
  block("atomh-topf-3d", kasten1, kasten2, kasten3),
  block("atomh-roentgen-char", roentgen1, roentgen2, roentgen3, WTR),
  block("atomh-fluoreszenz", fluo1, fluo2, fluo3, WTR),
];
