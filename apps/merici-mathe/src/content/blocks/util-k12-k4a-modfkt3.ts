// Jahrgang 12/13 · Kapitel 4.2 (eA): modfkt-gedaempft, modfkt-modellkritik. Siehe scratchpad q/DESIGN-KAP4.md.

import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import type { BlockDef, Content, EquationGap, Rng, SketchItem } from "../types";
import { pr, sg, W, aligned, blk, byLevel, choiceOf, cl, coin, coordOf, fm, mcqMulti, N, pick, pm, retry, shuffle, slotMath, step, tm, tx, type Opt } from "./util-k12-k4a";
import { TG, Qn, qDiv, type Q } from "./util-k12-k3c";
import { piInp, piTex, piText } from "./util-k12-k4a-sin";

export const modfkt3Blocks: BlockDef[] = [];
const tN = (v: number) => fm(v).replace(/-/g, "−");
const rd = (v: number, d: number) => Number(v.toFixed(d)) + 0;
const nearHalfAt = (v: number, d: number, margin = 0.08) => { const f = Math.abs(v * 10 ** d) % 1; return Math.abs(f - 0.5) < margin; };

// ===========================================================================
// 13. modfkt-gedaempft: s(t) = a·e^(b·t)·cos(c·t), b < 0

interface PCtx { name: string; intro: (a: number, T: number) => string; fn: string; tUnit: string; yUnit: string }
const PCTX: PCtx[] = [
  { name: "Federpendel", fn: "s", tUnit: "s", yUnit: "cm", intro: (a, T) => `Ein Federpendel wird um ${tN(a)} cm ausgelenkt und losgelassen. Die Auslenkung s(t) in cm (t in s) schwingt mit abnehmender Ausschlagweite; eine Schwingung dauert ${tN(T)} s.` },
  { name: "Fadenpendel", fn: "s", tUnit: "s", yUnit: "cm", intro: (a, T) => `Ein Fadenpendel wird um ${tN(a)} cm zur Seite gezogen und losgelassen. Die Auslenkung s(t) in cm (t in s) schwingt mit abnehmender Ausschlagweite; eine Schwingung dauert ${tN(T)} s.` },
  { name: "Stoßdämpfer", fn: "s", tUnit: "s", yUnit: "cm", intro: (a, T) => `Der Kolben eines Stoßdämpfers wird ${tN(a)} cm eingedrückt und losgelassen. Seine Auslenkung s(t) in cm (t in s) schwingt mit abnehmender Ausschlagweite; eine Schwingung dauert ${tN(T)} s.` },
  { name: "Hochhaus", fn: "s", tUnit: "s", yUnit: "cm", intro: (a, T) => `Die Spitze eines Hochhauses wird durch einen Windstoß um ${tN(a)} cm ausgelenkt. Die Auslenkung s(t) in cm (t in s) schwingt mit abnehmender Ausschlagweite; eine Schwingung dauert ${tN(T)} s.` },
];
const KEYS = { pi: true, trig: true, exp: true, fraction: true };

/**
 * Sachskizze (keyless): beim Federpendel das angehobene Gewicht über der Ruhelage (gestrichelt), daneben der Zeit-Auslenkungs-Graph
 * mit abklingenden Ausschlägen (Faktor q je Periode) und einer markierten Periode; ohne Zahl an der Anfangsauslenkung.
 */
function schwingBild(feder: boolean, q: number, T: number): Content {
  const A = 1.6, y0 = 2.75, x0 = feder ? 3.3 : 0.8, k = Math.log(q).toFixed(4);
  const items: SketchItem[] = [];
  if (feder) items.push(
    { k: "ground", from: [0.4, 6.6], to: [2.6, 6.6], side: "above" },
    { k: "spring", from: [1.5, 6.6], to: [1.5, y0 + A + 0.45] },
    { k: "icon", name: "weight", at: [1.5, y0 + A - 0.45], h: 0.9 },
    { k: "rect", at: [1.05, y0 - 0.45], w: 0.9, h: 0.9, dashed: true, color: "muted" },
    { k: "text", at: [1.5, y0 - 0.55], text: "Ruhelage", place: "s", color: "muted" },
    { k: "line", from: [2.05, y0], to: [x0, y0], dashed: true, color: "muted" },
    { k: "line", from: [2.05, y0 + A], to: [x0, y0 + A], dashed: true, color: "muted" },
  );
  items.push(
    { k: "axes", at: [x0, y0], x: 5.4, y: A + 1, xLabel: "t", yLabel: "s" },
    { k: "curve", fn: `${y0}+${A}*exp(${k}*(x-${x0}))*cos(6.2832*(x-${x0}))`, domain: [x0, x0 + 5], thick: true },
    { k: "line", from: [x0 + 1, y0 - A - 0.4], to: [x0 + 1, y0 + A], dashed: true, color: "muted" },
    { k: "dim", from: [x0, y0 - A - 0.3], to: [x0 + 1, y0 - A - 0.3], label: `${tN(T)} s`, side: "right" },
  );
  // unten nur Platz für den Periodenpfeil mit Beschriftung (kein Leerraum bis zur Formel)
  return keyless({ t: "sketch", width: x0 + 5.9, height: feder ? 7 : y0 + A + 1.3, items });
}

function gedL1(rng: Rng): ReturnType<BlockDef["generate"]> {
  const ctx = pick(rng, PCTX);
  const a = pick(rng, [4, 5, 6, 8, 10, 12]);
  const T = pick(rng, [1, 1.5, 2, 3, 4]);
  const cK: Q = qDiv(Qn(2), T === 1.5 ? Qn(3, 2) : Qn(T));
  const intro: Content[] = [{ t: "text", parts: [ctx.intro(a, T)] }, schwingBild(ctx.name === "Federpendel", 0.8, T), { t: "math", tex: "s(t)=a\\,\\mathrm{e}^{bt}\\cos(ct),\\qquad b<0", align: "left" }];
  const s1 = step("Bestimme a (Anfangsauslenkung).", [...intro, slotMath("a=\\slot{0}\\ \\text{cm}", [N(a, [pm(T, "Die Periodendauer ist nicht die Anfangsauslenkung.", "Du hast die Zeit als a eingetragen.", "Setze t = 0 ein: e⁰ = 1 und cos(0) = 1.", 0, "Anfangsauslenkung ist a.")].filter((x) => x.value !== a))])],
    "Bei t = 0 gilt e⁰ = 1 und cos(0) = 1; s(0) = a.", `a = ${tN(a)} cm`, [W("Anfangswert", "t = 0 einsetzen (s in cm).", `s(0)=a\\cdot\\mathrm{e}^{0}\\cdot\\cos(0)=a=${tx(a)}\\,\\text{cm}`)]);
  const cMis = [tm("2π", "c ist 2π geteilt durch die Periodendauer, nicht 2π selbst.", "Du hast die Division durch die Periodendauer vergessen.", "Eine Periode dauert 2π/c.", 0, "Durch T teilen."), tm(piInp(qDiv(Qn(1), T === 1.5 ? Qn(3, 2) : Qn(T))), "c ist 2π geteilt durch die Periodendauer, nicht π geteilt durch sie.", "Du hast mit π statt mit 2π gerechnet.", "Eine Periode dauert 2π/c.", 0, "2π nehmen.")];
  // das Bild (keyless) nur beim ersten Schritt – danach nur Text und Ansatz
  // ab Schritt 2 nur ein kurzer Verweis statt des ganzen Aufgabentexts (zählt wie die frühere Fassung)
  const again = keyLike<Content>({ t: "text", parts: [`Wie oben: Eine Schwingung dauert ${tN(T)} s.`] }, intro[0]);
  const s2 = step("Bestimme c als exakten Wert (Einheit 1/s).", [again, intro[2], { t: "text", parts: ["c = ", TG(piInp(cK), ["t"], cMis, KEYS, { exact: true })] }], `Eine Schwingung dauert ${tN(T)} s: Welches c macht 2π/c genau so lang?`, `c = ${piText(cK)}`,
    [W("Periodendauer", "Aus T = 2π/c folgt c.", `c=\\frac{2\\pi}{T}=\\frac{2\\pi}{${tx(T)}\\,\\text{s}}=${piTex(cK)}\\,\\frac{1}{\\text{s}}`)]);
  return { steps: [s1, s2], context: `gd1 ${ctx.name}` };
}

function gedL2(rng: Rng): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const ctx = pick(rng, PCTX);
    const a = pick(rng, [4, 5, 6, 8, 10, 12]);
    const T = pick(rng, [1, 1.5, 2, 3, 4]);
    const q = pick(rng, [0.5, 0.6, 0.7, 0.8]);
    const b = Math.log(q) / T;
    if (nearHalfAt(b, 3, 0.1)) return null;
    const m3 = a * q ** 3;
    if (nearHalfAt(m3, 1, 0.08)) return null;
    const pct = Math.round(q * 100);
    const intro: Content[] = [{ t: "text", parts: [`${ctx.intro(a, T)} Bei t = ${tN(T)} s (nach einer Periode) beträgt die Auslenkung noch ${pct} % der Anfangsauslenkung.`] }, schwingBild(ctx.name === "Federpendel", q, T), { t: "math", tex: `s(t)=${tx(a)}\\,\\mathrm{e}^{bt}\\cos(ct),\\qquad b<0`, align: "left" }];
    const eqAnswer = T === 1 ? `e^(b)=${q}` : `e^(${T}*b)=${q}`;
    const g1: EquationGap = { gap: "equation", answer: eqAnswer, vars: ["b"], exp: true, form: "model", mistakes: [{ equation: `${a}*e^(${T}*b)=${q}`, message: "Der Anfangswert kürzt sich: Es geht um das Verhältnis der Auslenkungen.", why: "Du hast die Anfangsauslenkung auf der linken Seite stehen lassen.", next: "Teile beide Seiten durch a.", short: "a kürzt sich." }] };
    const s1 = { ...step("Stelle die Gleichung für b auf. Nach einer Periode ist cos(c·t) wieder 1.", [...intro, { t: "text", parts: ["Gleichung: ", g1] }], "Nach einer Periode ist cos(c·t) wieder 1: Nur $\\mathrm{e}^{b·t}$ bestimmt den Wert.", eqAnswer.replace("=", " = "),
      [W("Verhältnis", "Nach einer Periode gilt cos(c·t) = 1 (t in s).", aligned([`\\cos\\left(c\\cdot ${tx(T)}\\right)&=\\cos(2\\pi)=1`, `\\frac{s(${tx(T)})}{s(0)}&=\\frac{${tx(a)}\\,\\text{cm}\\cdot\\mathrm{e}^{${T === 1 ? "b" : `${tx(T)}b`}}}{${tx(a)}\\,\\text{cm}}=\\mathrm{e}^{${T === 1 ? "b" : `${tx(T)}b`}}=${tx(q)}`]))]), hintRetry: `Nach einer Periode ist die Auslenkung von ${tN(a)} cm auf ${tN(cl(a * q, 6))} cm gesunken. Teile das durch die Anfangsauslenkung.` };
    const again = keyLike<Content>({ t: "text", parts: [`Wie oben: Anfangsauslenkung ${tN(a)} cm; nach einer Periode (${tN(T)} s) noch ${pct} % davon.`] }, intro[0]);
    const s2 = { ...step("Berechne b auf Tausendstel genau (Einheit 1/s).", [again, intro[2], slotMath("b=\\slot{0}", [N(b, [pm(-b, "Die Auslenkung nimmt ab: b muss negativ sein.", "Das Vorzeichen von b ging verloren.", "ln einer Zahl kleiner 1 ist negativ.", 0, "Vorzeichen.")], { round: 3, unit: "1/s" })])],
      `Wende ln(·) auf beide Seiten an; die Anfangsauslenkung ${tN(a)} cm kürzt sich dabei.`, `b ≈ ${tN(rd(b, 3))} 1/s`, [W("Logarithmieren", "Auf beide Seiten ln anwenden (Periodendauer in s).", `${T === 1 ? "" : `${tx(T)}\\,\\text{s}\\cdot `}b=\\ln(${tx(q)})\\Rightarrow b=\\frac{\\ln(${tx(q)})}{${tx(T)}\\,\\text{s}}\\approx ${tx(rd(b, 3))}\\,\\tfrac{1}{\\text{s}}`)]), hintRetry: T === 1 ? `Wende den Logarithmus auf beide Seiten an; links bleibt b. Der Logarithmus von ${tN(q)} ist negativ.` : `Wende den Logarithmus auf beide Seiten an; links bleibt ${tN(T)}·b. Der Logarithmus von ${tN(q)} ist negativ.` };
    const s3 = { ...step("Wie groß ist die Auslenkung nach drei Perioden (bei t = dreimal Periodendauer)? Runde auf Zehntel (in cm).", [again, intro[2], slotMath("s_{\\max}=\\slot{0}", [N(m3, [pm(a * q, "Nach drei Perioden wurde der Faktor q dreimal angewandt.", "Du hast nur eine Periode gerechnet.", "Rechne a·q³.", 0, "Dreimal q.")].filter((x) => Math.abs(x.value - m3) > 0.06), { round: 1, unit: "cm" })])],
      `In jeder Periode wird die Auslenkung mit ${pct} % multipliziert: Welcher Faktor bleibt nach drei Perioden?`, `${tN(rd(m3, 1))} cm`, [W("Drei Perioden", "Faktor q dreimal anwenden (s in cm).", `${tx(a)}\\,\\text{cm}\\cdot ${tx(q)}^{3}\\approx ${tx(rd(m3, 1))}\\,\\text{cm}`)]), hintRetry: `Der Faktor ${tN(q)} wird dreimal angewandt: ${tN(q)}³ ≈ ${tN(rd(q ** 3, 3))}. Multipliziere das mit den ${tN(a)} cm.` };
    return { steps: [s1, s2, s3], context: `gd2 ${ctx.name}` };
  });
}

function gedL3(rng: Rng): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const ctx = pick(rng, PCTX);
    const a = pick(rng, [4, 6, 8, 10]);
    const T = pick(rng, [2, 3, 4]);
    const kk = pick(rng, [0.1, 0.15, 0.2, 0.25, 0.3]);
    const kB = pick(rng, [0.1, 0.15, 0.2, 0.25, 0.3, 0.05].filter((x) => x !== kk));
    const damp = Math.exp(-kk * T);
    if (damp > 0.75 || damp < 0.25) return null;
    const cK = qDiv(Qn(2), Qn(T));
    const cT = piTex(cK);
    const cFn = `${cl(2 / T, 6)}*pi*x`;
    const trueFn = `${a}*exp(${-kk}*x)*cos(${cFn})`;
    const xMax = 3 * T;
    const yStep = a <= 6 ? 1 : 2;
    const yB = Math.ceil(a / yStep) * yStep;
    const cd = coordOf({ xMin: 0, xMax, yMin: -yB, yMax: yB, xStep: 1, yStep }, { xLabelEvery: xMax > 9 ? 2 : 1, yLabelEvery: yStep > 1 ? yStep : yB > 6 ? 2 : 1, graphs: [{ fn: trueFn, domain: [0, xMax] }], xLabel: "t in s", yLabel: "s in cm" }) as Content;
    const cE = piTex(qDiv(Qn(2), Qn(T + 1)));
    const opts: { id: "A" | "B" | "C" | "D" | "E"; tex: string }[] = [
      { id: "A", tex: `${tx(a)}\\cos\\left(${cT}t\\right)` },
      { id: "B", tex: `${tx(a)}\\,\\mathrm{e}^{${tx(kB)}t}\\cos\\left(${cT}t\\right)` },
      { id: "C", tex: `${tx(a)}\\,\\mathrm{e}^{-${tx(kk)}t}\\cos\\left(${cT}t\\right)` },
      { id: "D", tex: `\\frac{${tx(a)}\\cos\\left(${cT}t\\right)}{t}` },
      { id: "E", tex: `${tx(a)}\\,\\mathrm{e}^{-${tx(kk)}t}\\cos\\left(${cE}t\\right)` },
    ];
    const wrongs: Opt[] = shuffle(rng, opts.filter((o) => o.id !== "C")).slice(0, 3).map((o) => ({ text: `$${o.tex}$`, message: o.id === "E" ? "Hier ist die Periodendauer eine andere: Die Hochpunkte im Bild liegen woanders." : o.id === "A" ? "Hier bleiben die Höchstwerte gleich hoch; im Graphen werden sie kleiner." : o.id === "B" ? "Hier wachsen die Ausschläge; im Graphen werden sie kleiner." : "Diese Funktion ist bei t = 0 nicht definiert; der Graph beginnt aber bei der Anfangsauslenkung.", why: "Die Funktion passt nicht zum Verlauf der Hochpunkte im Bild.", next: "Vergleiche die Höhe der aufeinanderfolgenden Hochpunkte und den Start bei t = 0.", short: "Hochpunkte vergleichen." }));
    const s1 = { ...step("Welche Funktion beschreibt den Graphen?", [{ t: "text", parts: [ctx.intro(a, T)] }, cd, choiceOf(rng, `$${opts[2].tex}$`, wrongs)], "Wie verändern sich die Hochpunkte? Wie groß ist s bei t = 0?", `Passend ist ${opts[2].id}.`,
      [W("Bild lesen", "Die Hochpunkte werden kleiner, der Start liegt bei der Anfangsauslenkung (s in cm).", `s(0)=${tx(a)}\\,\\text{cm},\\quad \\text{Hochpunkte nehmen ab}\\Rightarrow ${opts[2].tex}`)]), hintRetry: `Die Periode von cos(c·t) ist 2π/c; im Graphen beträgt sie ${tN(T)} s. Bei t = 0 gilt e^(0) = 1 und cos(0) = 1: Die Kurve startet bei ${tN(a)} cm, danach werden die Hochpunkte kleiner.` };
    const X =pick(rng, ["A", "B", "D", "E"] as const);
    const xo = opts.find((o) => o.id === X)!;
    const reasons: Record<string, string> = { E: "Die Periodendauer stimmt nicht: Im Graphen liegt der zweite Hochpunkt bei einem anderen t.", A: "Die Höchstwerte bleiben gleich hoch; im Graphen werden sie kleiner.", B: "Der Faktor $\\mathrm{e}^{kt}$ wächst für t → ∞ über alle Grenzen; im Graphen werden die Ausschläge kleiner.", D: "Bei t = 0 ist die Funktion nicht definiert; im Graphen beginnt die Kurve bei der Anfangsauslenkung." };
    const wrong2: Opt[] = shuffle(rng, (["A", "B", "D", "E"] as const).filter((o) => o !== X)).slice(0, 2).map((o) => ({ text: reasons[o], message: "Das trifft auf eine andere Funktion zu: Vergleiche die Hochpunkte im Bild.", why: "Die Begründung gehört zu einer anderen Funktion.", next: "Prüfe, was genau an dieser Funktion nicht zum Bild passt.", short: "Begründung zur Funktion wählen." }));
    wrong2.push({ text: "Der Kosinus kann nicht mit einer e-Funktion verbunden werden.", message: "Das ist kein Grund: Das Produkt ist eine gültige Funktion.", why: "Die Aussage ist falsch.", next: "Prüfe, was am Graphen nicht passt.", short: "Falsche Aussage." });
    const s2Retry: Record<string, string> = {
      A: `Bei t = 0 liefert $${tx(a)}\\cdot\\cos(0)$ den Wert ${tN(a)} cm. Die Hochpunkte bleiben aber gleich hoch statt zu sinken.`,
      B: `Bei t = 0 liefert der Term ${tN(a)} cm. Wegen $\\mathrm{e}^{${tx(kB)}t}$ werden die Hochpunkte aber größer statt kleiner.`,
      D: `Bei t = 0 steht im Nenner 0: Der Term ist dort nicht definiert. Im Bild startet die Kurve bei ${tN(a)} cm.`,
      E: `Der Abstand zweier Hochpunkte wäre ${tN(T + 1)} s, im Bild sind es ${tN(T)} s.`,
    };
    const s2 = { ...step("Warum passt die folgende Funktion nicht zum Graphen?", [{ t: "text", parts: [ctx.intro(a, T)] }, cd, { t: "math", tex: xo.tex, align: "left" }, choiceOf(rng, reasons[X], wrong2)], "Vergleiche die Funktion mit dem Graphen: Hochpunkte und Start bei t = 0.", reasons[X],
      [W("Begründung", reasons[X], xo.tex)]), hintRetry: s2Retry[X] };
    void coin; void shuffle; void aligned;
    return { steps: [s1, s2], context: `gd3 ${X}` };
  });
}
modfkt3Blocks.push(blk("modfkt-gedaempft", byLevel((_l, r) => gedL1(r), (_l, r) => gedL2(r), (_l, r) => gedL3(r))));

// ===========================================================================
// 14. modfkt-modellkritik

function multi(rng: Rng, rights: string[], wrongs: { text: string; message: string; why?: string }[], sentence: string, hint: string, worked: string): ReturnType<typeof step> {
  const R: Opt[] = rights.map((t) => ({ text: t }));
  const Wr: Opt[] = wrongs.map((w) => ({ text: w.text, message: w.message, ...(w.why ? { why: w.why } : {}), next: "Prüfe die Aussage mit dem Term des Modells.", short: "Aussage prüfen." }));
  const ch = mcqMulti(rng, R, Wr, 4, 1, 3);
  if (!ch) throw new Error("mcqMulti");
  return step(sentence, [ch], hint, `${ch.answer.length} richtig`, [W("Prüfung", worked, "")]);
}

interface KS { id: string; intro: (hi: number, lo: number, per: number) => string; unit: string; valueUnit: string; per: number[]; range: number; rangeNote: string; hi: [number, number]; lo: [number, number]; notModel: string; extra: string; other: string }
const KSC: KS[] = [
  { id: "temp", unit: "h", valueUnit: "°C", per: [24], range: 24, rangeNote: "ein Tag", hi: [14, 24], lo: [4, 12], notModel: "Das Modell berücksichtigt die Jahreszeiten.", extra: "Bei Regen oder Bewölkung ändert das Modell seine Werte von selbst.", other: "Das Modell ist für die Temperatur in drei Monaten geeignet.",
    intro: (hi, lo, per) => `Eine Wetterstation beschreibt die Temperatur an einem Sommertag (t in h seit 0 Uhr, T in °C) durch ein Sinusmodell mit Periode ${per} h, Höchstwert ${hi} °C und Tiefstwert ${lo} °C.` },
  { id: "gezeiten", unit: "h", valueUnit: "m", per: [12], range: 48, rangeNote: "zwei Tage", hi: [4, 6], lo: [0, 2], notModel: "Das Modell berücksichtigt Sturmfluten.", extra: "Bei Wind ändert das Modell seine Werte von selbst.", other: "Das Modell ist für den Wasserstand in einem Jahr geeignet.",
    intro: (hi, lo, per) => `Ein Pegel beschreibt den Wasserstand h(t) in m an einer Küste durch ein Sinusmodell (t in h seit Beobachtungsbeginn) mit Periode ${per} h, Höchststand ${hi} m und Niedrigststand ${lo} m. Es wurde an zwei Tagen (48 h) überprüft.` },
  { id: "rad", unit: "min", valueUnit: "m", per: [4, 5, 6], range: 15, rangeNote: "die Fahrtdauer", hi: [30, 48], lo: [2, 4], notModel: "Das Modell berücksichtigt das Anhalten zum Aussteigen.", extra: "Bei Wind ändert das Modell seine Werte von selbst.", other: "Das Modell beschreibt auch die Zeit nach dem Ende der Fahrt.",
    intro: (hi, lo, per) => `Die Höhe h(t) in m einer Gondel am Riesenrad (t in min seit dem Start) wird durch ein Sinusmodell mit Periode ${per} min beschrieben: höchster Punkt ${hi} m, tiefster Punkt ${lo} m. Die Fahrt dauert 15 Minuten.` },
];
function kritL1(rng: Rng): ReturnType<BlockDef["generate"]> {
  const sc = pick(rng, KSC);
  const per = pick(rng, sc.per), hi = pick(rng, [sc.hi[0], sc.hi[1], Math.round((sc.hi[0] + sc.hi[1]) / 2)]), lo = pick(rng, [sc.lo[0], sc.lo[1]]);
  const model: Content[] = [{ t: "text", parts: [sc.intro(hi, lo, per)] }];
  const R: string[] = [`Das Modell nimmt an, dass sich der Verlauf immer wiederholt.`], Wr: { text: string; message: string }[] = [{ text: sc.notModel, message: "Das Modell kennt nur die Zeit t, sonst nichts." }, { text: sc.extra, message: "Die Werte hängen nur von t ab." }, { text: sc.other, message: "Das Modell ist nur für den beschriebenen Zeitraum überprüft." }];
  // zahlabhängige Aussagen
  const mult = pick(rng, [2, 3]) * per, off = per + pick(rng, [1, 2, 3].filter((x) => x < per));
  const numeric: { text: string; ok: boolean; message: string }[] = [
    { text: `Nach ${mult} ${sc.unit} liefert das Modell denselben Wert wie bei t = 0.`, ok: true, message: "" },
    { text: `Nach ${off} ${sc.unit} liefert das Modell denselben Wert wie bei t = 0.`, ok: false, message: `Die Periode ist ${per} ${sc.unit}: Gleiche Werte gibt es nach ${per}, ${2 * per}, … ${sc.unit}.` },
    { text: `Die Werte liegen nach dem Modell immer zwischen ${lo} und ${hi}.`, ok: true, message: "" },
    { text: `Die Werte erreichen nach dem Modell auch ${hi + Math.ceil((hi - lo) / 2)}.`, ok: false, message: "Der Höchstwert des Modells ist kleiner." },
  ];
  const picked = shuffle(rng, numeric).slice(0, 3);
  const rights: Opt[] = [...R.map((t) => ({ text: t })), ...picked.filter((x) => x.ok).map((x) => ({ text: x.text }))];
  const wrongs: Opt[] = [...Wr.map((w) => ({ text: w.text, message: w.message })), ...picked.filter((x) => !x.ok).map((x) => ({ text: x.text, message: x.message }))].map((o) => ({ ...o, why: o.message, next: "Prüfe die Aussage mit den Angaben zum Modell.", short: "Aussage prüfen." }));
  const ch = mcqMulti(rng, rights, wrongs, 4, 1, 3);
  if (!ch) return kritL1(rng);
  const s1 = { ...step("Welche Aussagen über das Modell sind richtig?", [...model, ch], `Welche Aussagen halten der Periode ${per} ${sc.unit} und dem Bereich ${lo} ${sc.valueUnit} bis ${hi} ${sc.valueUnit} stand?`, `${ch.answer.length} richtig`, [W("Prüfung", `Periode ${per} ${sc.unit}; Werte zwischen ${lo} und ${hi}.`, "")]), hintRetry: `Prüfe eine Aussage mit der Periode: Nach welchen Zeiten muss der Wert wieder gleich sein?` };
  const note = (t: string, n: string, all: boolean) => (all ? `${t} (${n})` : t);
  const all = coin(rng);
  const Rg = sc.range;
  const optsW: Opt[] = [
    { text: note(`0 ≤ t ≤ ${Rg * 50}`, "viel zu lang", all), message: "Über so lange Zeiträume ist das Modell nicht überprüft.", why: "Der Sinus wiederholt sich, die Wirklichkeit nicht.", next: "Für welchen Zeitraum wurde das Modell beschrieben?", short: "Beschriebener Zeitraum." },
    { text: note("t beliebig reell", "auch negative Zeiten", all), message: "Negative Zeiten gibt es hier nicht, und lange Zeiträume sind nicht brauchbar.", why: "Das Modell gilt nur für einen sinnvollen Zeitraum.", next: "Welcher Zeitraum ist beschrieben?", short: "Beschriebener Zeitraum." },
    { text: note(`0 ≤ t ≤ ${Math.max(per, Math.round(Rg / 4))}`, "nur ein Teil", all), message: "Das ist nur ein Teil des beschriebenen Zeitraums.", why: "Der Zeitraum ist zu kurz.", next: "Wie lange läuft der Vorgang?", short: "Ganzer Zeitraum." },
    { text: note(`−${Rg} ≤ t ≤ 0`, "davor", all), message: "t zählt ab dem Beginn.", why: "t = 0 ist der Beginn.", next: "Wähle den Zeitraum ab t = 0.", short: "Ab t = 0." },
  ];
  const s2 = step("Für welchen Zeitraum ist das Modell sinnvoll?", [...model, choiceOf(rng, note(`0 ≤ t ≤ ${Rg}`, sc.rangeNote, all), shuffle(rng, optsW).slice(0, 3))], `${sc.id === "rad" ? `Die Fahrt dauert ${sc.range} min` : `Der Vorgang ist auf ${sc.id === "temp" ? "einen Tag" : "zwei Tage"} (${sc.range} h) beschrieben`}: Welcher Zeitraum ab t = 0 passt?`, `0 ≤ t ≤ ${Rg}`, [W("Zeitraum", `Gültig für ${sc.rangeNote} (t in ${sc.unit}).`, `0\\le t\\le ${Rg}`)]);
  return { steps: [s1, s2], context: `mk1 ${sc.id} per=${per}` };
}

function kritL2(rng: Rng): ReturnType<BlockDef["generate"]> {
  const sc = pick(rng, ["wirk", "wurf", "kosten"] as const);
  const O = (text: string, message: string, next: string): Opt => ({ text, message, why: "Der Bereich passt nicht zum Vorgang.", next, short: "Bereich prüfen." });
  if (sc === "wirk") {
    const A = pick(rng, [4, 6, 8, 10]), k = pick(rng, [0.25, 0.5, 1]);
    const tm_ = 1 / k;
    const other = pick(rng, [0.5, 1, 2, 4].filter((x) => x !== tm_));
    const ex = k === 1 ? "e^{-t}" : `e^{-${tx(k)}t}`;
    const model: Content[] = [{ t: "text", parts: ["Die Wirkstoffkonzentration c(t) in mg/l im Blut nach einer Einnahme (t in h) wird durch dieses Modell beschrieben:"] }, { t: "math", tex: `c(t)=${tx(A)}\\,t\\,\\mathrm{${ex.charAt(0)}}${ex.slice(1)}`, align: "left" }];
    const s1 = { ...multi(rng,
      ["Für t < 0 sind die Werte negativ und nicht sinnvoll.", "Das Modell erreicht nie genau den Wert 0, obwohl der Wirkstoff irgendwann vollständig abgebaut ist.", "Zu Beginn (t = 0) beträgt die Konzentration 0 mg/l.", `Die Konzentration ist nach ${tN(tm_)} h am größten.`],
      [{ text: "Die Konzentration ist nach 12 h negativ.", message: "Für t > 0 ist t·e^(−kt) immer positiv." }, { text: "Die Konzentration wächst für alle t > 0.", message: "Nach dem Maximum fällt die Konzentration wieder." }, { text: `Die Konzentration ist nach ${tN(other)} h am größten.`, message: `Das Maximum liegt bei t = −1/b = ${tN(tm_)} h.` }],
      "Welche Aussagen über das Modell sind richtig?", "Setze Werte ein: t < 0, t = 0, großes t. Bei Aussagen zum größten Wert: Vergleiche c(t) an den genannten Zeiten.", "Prüfung mit dem Term t·e^(−kt) für verschiedene t."), hintRetry: `Bei t = 0 steht der Faktor t vor e^(−kt): c(0) = 0. Für das Maximum leitest du c(t) = ${tx(A)}·t·e^(−${k === 1 ? "" : tN(k)}t) mit der Produktregel ab und setzt c′(t) = 0.` };
    const s2 = step("Welcher Definitionsbereich ist sinnvoll?", [choiceOf(rng, "t ≥ 0 (ab der Einnahme)", [O("t ∈ ℝ (auch vor der Einnahme)", "Für negative t ergäbe das Modell negative Konzentrationen.", "Ab wann wird eingenommen?"), O("t ≤ 0 (vor der Einnahme)", "Das Modell beschreibt die Zeit nach der Einnahme.", "Wähle den Bereich ab der Einnahme."), O("0 ≤ t ≤ 1 (nur die erste Stunde)", "Auch später gibt es noch Wirkstoff im Blut.", "Wie lange wirkt der Vorgang?")])], "Die Einnahme ist bei t = 0: Ab wann ist der Vorgang sinnvoll definiert?", "t ≥ 0", [W("Definitionsbereich", "Der Vorgang beginnt bei der Einnahme (t in h).", "t\\ge 0")]);
    return { intro: model, steps: [s1, s2], context: `mk2 wirk` };
  }
  if (sc === "wurf") {
    const v = pick(rng, [10, 15, 20, 25]);
    const T = v / 5;
    const model: Content[] = [{ t: "text", parts: ["Die Höhe h(t) in m eines senkrecht geworfenen Balls (t in s nach dem Abwurf, Abwurf vom Boden) wird durch dieses Modell beschrieben:"] }, { t: "math", tex: `h(t)=-5t^{2}+${tx(v)}t`, align: "left" }];
    const s1 = { ...multi(rng,
      [`Der Ball landet nach ${tN(T)} s wieder auf dem Boden.`, `Für t > ${tN(T)} liefert das Modell negative Höhen, die es nicht gibt.`, `Der höchste Punkt wird nach ${tN(T / 2)} s erreicht.`],
      [{ text: `Die Höhe ist nach ${tN(T)} s am größten.`, message: `Bei t = ${tN(T)} ist die Höhe 0; das Maximum liegt in der Mitte.` }, { text: "Das Modell liefert für alle t ≥ 0 sinnvolle Höhen.", message: `Für t > ${tN(T)} wird h negativ.` }, { text: "Der Ball steigt für alle t immer weiter.", message: "Die Parabel ist nach unten geöffnet: Die Höhe fällt wieder." }],
      "Welche Aussagen über das Modell sind richtig?", `Vergleiche die Nullstellen 0 und ${tN(T)} s sowie den Scheitel des Modells.`, "Nullstellen bei 0 und T, Scheitel in der Mitte."), hintRetry: `Setze h(t) = 0: −5t² + ${tx(v)}t = t(${tx(v)} − 5t). Eine Nullstelle ist t = 0; die zweite folgt aus ${tx(v)} − 5t = 0.` };
    const s2 = step("Welcher Definitionsbereich ist sinnvoll?", [choiceOf(rng, `0 ≤ t ≤ ${tN(T)} (bis zur Landung)`, [O("t ≥ 0 (beliebig lange)", "Nach der Landung liefert das Modell negative Höhen.", "Wann landet der Ball?"), O(`0 ≤ t ≤ ${tN(2 * T)} (doppelt so lang)`, "Nach der Landung ist das Modell nicht mehr brauchbar.", "Wann landet der Ball?"), O(`−${tN(T)} ≤ t ≤ ${tN(T)} (auch davor)`, "Vor dem Abwurf gibt es den Vorgang nicht.", "Ab wann gibt es den Vorgang?")])], `Der Ball startet bei t = 0 und landet bei t = ${tN(T)} s: Welcher Bereich passt?`, `0 ≤ t ≤ ${tN(T)}`, [W("Definitionsbereich", "Vom Abwurf bis zur Landung (t in s).", `0\\le t\\le ${tx(T)}`)]);
    return { intro: model, steps: [s1, s2], context: `mk2 wurf` };
  }
  const F = pick(rng, [120, 200, 300, 600]), c = pick(rng, [2, 3, 4, 5]);
  const model: Content[] = [{ t: "text", parts: ["Eine Werkstatt beschreibt die Stückkosten K(x) in € bei x gefertigten Stücken durch dieses Modell (Fixkosten und Materialkosten je Stück):"] }, { t: "math", tex: `K(x)=\\frac{${tx(F)}}{x}+${tx(c)}`, align: "left" }];
  const s1 = { ...multi(rng,
    ["Für x = 0 ist das Modell nicht definiert.", `Mit wachsender Stückzahl nähern sich die Stückkosten ${tN(c)} €.`, "Die Stückkosten sinken, wenn mehr Stücke gefertigt werden."],
    [{ text: `Für x = 0 betragen die Stückkosten ${tN(c)} €.`, message: "Durch 0 kann man nicht teilen." }, { text: "Die Stückkosten wachsen mit der Stückzahl.", message: "Der Bruch wird mit wachsendem x kleiner." }, { text: `Die Stückkosten fallen unter ${tN(c)} €.`, message: `Der Bruch ist positiv: K bleibt über ${tN(c)} €.` }],
    "Welche Aussagen über das Modell sind richtig?", "Setze x = 0 und sehr große x ein.", "Bruch durch x: nicht definiert bei 0, nähert sich 0 für große x."), hintRetry: `Setze x = 0 ein: Im Term steht dann ${tx(F)}/0. Diese Stelle ist nicht definiert.` };
  const s2 = step("Welcher Definitionsbereich ist sinnvoll?", [choiceOf(rng, "x > 0 (mindestens ein Stück)", [O("x ≥ 0 (auch null Stücke)", "Für x = 0 ist K nicht definiert.", "Was ergibt der Bruch bei x = 0?"), O("x ∈ ℝ (auch negative Zahlen)", "Negative Stückzahlen gibt es nicht.", "Was bedeutet x?"), O("x ≤ 0 (keine Stücke)", "Gefertigt werden Stücke: x ist positiv.", "Was bedeutet x?")])], "Was bedeutet x, und was passiert bei x = 0?", "x > 0", [W("Definitionsbereich", "Die Stückzahl ist positiv; bei x = 0 ist K nicht definiert.", "x>0")]);
  return { intro: model, steps: [s1, s2], context: "mk2 kosten" };
}

function kritL3Park(rng: Rng): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const r1 = pick(rng, [-1, -2, -3]), r2 = pick(rng, [6, 8, 10, 12]);
    const a = pick(rng, [0.25, 0.5, 1]);
    const c0 = -a * r1 * r2;
    if (Math.abs(c0 - Math.round(c0 * 4) / 4) > 1e-9) return null;
    const b1 = a * (r1 + r2);
    const vertex = (r1 + r2) / 2;
    const B = (t: number) => -a * t * t + b1 * t + c0;
    const poly = `B(t)=${a === 1 ? "-" : `-${tx(a)}`}t^{2}${b1 < 0 ? "" : "+"}${tx(b1)}t${c0 < 0 ? "" : "+"}${tx(c0)}`;
    const model: Content[] = [{ t: "text", parts: ["Ein Freizeitpark beschreibt die Besucherzahl pro Stunde B(t) (in Hundert) t Stunden nach Öffnung durch das Modell:"] }, { t: "math", tex: poly, align: "left" }];
    const s1 = { ...step("Ab welcher Zeit t (in h nach Öffnung) liefert das Modell negative Besucherzahlen?", [...model, slotMath("t=\\slot{0}\\ \\text{h}", [N(r2, [pm(r1, "Nur positive t sind hier sinnvoll: t zählt ab der Öffnung.", "Du hast die negative Nullstelle genommen.", "Suche die positive Nullstelle.", 0, "Positive Nullstelle.")])])],
      "Berechne die Nullstellen von B; nur t > 0 ist sinnvoll.", `ab t = ${tN(r2)} h`, [W("Nullstelle", "B(t) = 0 lösen; die positive Lösung zählt (t in h).", `B\\left(${tx(r2)}\\right)=${pr(-a, `${tx(r2)}^{2}`)}${b1 < 0 ? "-" : "+"}${pr(Math.abs(b1), r2)}${sg(c0)}=0\\;(t\\text{ in h})`)]), hintRetry: `Eine Nullstelle liegt bei t = ${tN(r1)} h und ist negativ. Löse B(t) = 0 für die zweite.` };
    const s2 = { ...multi(rng,
      [`Für t > ${tN(r2)} ist das Modell nicht mehr brauchbar.`, `Zu Beginn kommen ${tN(cl(B(0) * 100, 6))} Besucher pro Stunde.`, `Die Besucherzahl pro Stunde ist nach ${tN(vertex)} h am größten.`],
      [{ text: `Die Besucherzahl ist nach ${tN(r2)} h am größten.`, message: `Bei t = ${tN(r2)} ist die Besucherzahl 0; das Maximum liegt in der Mitte der Nullstellen.` }, { text: "Das Modell liefert für alle t ≥ 0 sinnvolle Besucherzahlen.", message: `Ab t > ${tN(r2)} wird B negativ.` }, { text: "Die Besucherzahl nimmt von Beginn an ab.", message: `Die Besucherzahl steigt zuerst bis t = ${tN(vertex)} h.` }],
      "Welche Aussagen über das Modell sind richtig?", "Vergleiche B(0), den Scheitel und die positive Nullstelle von B(t).", "Anfangswert B(0), Scheitel in der Mitte der Nullstellen, negative Werte nach der positiven Nullstelle."), hintRetry: `Setze t = 0 ein: B(0)·100 = ${tN(cl(B(0) * 100, 6))} Besucher pro Stunde.` };
    const sl = (short: string, long: string) => (coin(rng) ? long : short);
    const Vall: Opt[] = [{ text: sl("Es berücksichtigt Wetter und Wochentag.", "Es berücksichtigt Wetter, Wochentag, Ferien und besondere Veranstaltungen im Park."), message: "Das Modell hängt nur von t ab; es kennt keine äußeren Einflüsse.", why: "Im Term kommt nur die Zeit vor.", next: "Was steckt im Term?", short: "Nur t." }, { text: sl("Es liefert die Besucherzahl genau.", "Es liefert für jede Stunde nach der Öffnung die genaue Besucherzahl ohne jede Abweichung."), message: "Ein Modell ist eine Vereinfachung und liefert Näherungen.", why: "Ein Modell ist eine Vereinfachung.", next: "Welche Annahmen stecken im Term?", short: "Näherung." }, { text: sl("Es nimmt an, dass die Besucherzahl linear wächst.", "Es nimmt an, dass die Besucherzahl nach der Öffnung immer weiter gleichmäßig wächst."), message: "Der Term ist quadratisch: Die Zahl nimmt erst zu und dann ab.", why: "Der Graph ist eine Parabel.", next: "Welche Form hat der Graph?", short: "Parabel." }];
    const s3 = step("Welche Vereinfachung steckt im Modell?", [...model, choiceOf(rng, sl("Es nimmt an, dass die Besucherzahl erst steigt und dann sinkt.", "Es nimmt an, dass die Besucherzahl gleichmäßig zu- und dann wieder abnimmt."), Vall)], `Welche Form hat der Graph von ${poly}?`, "Der Graph ist eine nach unten geöffnete Parabel.", [W("Vereinfachung", "Eine Parabel steigt gleichmäßig an und fällt symmetrisch ab.", "B(t)\\text{ ist eine nach unten geöffnete Parabel}")]);
    return { steps: [s1, s2, s3], context: `mk3 r2=${r2} a=${a}` };
  });
}
function kritL3Other(rng: Rng, kind: "tank" | "bakt"): ReturnType<BlockDef["generate"]> {
  const V: Opt = { text: "", message: "", why: "Die Aussage passt nicht zum Term des Modells.", next: "Was steckt im Term?", short: "Term prüfen." };
  const mk = (text: string, message: string): Opt => ({ ...V, text, message, why: message });
  if (kind === "tank") {
    const v0 = pick(rng, [80, 120, 160, 200]), q = pick(rng, [8, 10, 16, 20]);
    const T0 = v0 / q;
    if (!Number.isInteger(T0)) return kritL3Other(rng, kind);
    const model: Content[] = [{ t: "text", parts: ["Ein Tank wird geleert. Das Modell gibt die Füllmenge V(t) in Litern t Stunden nach dem Öffnen an:"] }, { t: "math", tex: `V(t)=${tx(v0)}-${tx(q)}t`, align: "left" }];
    const s1 = { ...step("Ab welcher Zeit t (in h nach dem Öffnen) liefert das Modell negative Füllmengen?", [...model, slotMath("t=\\slot{0}\\ \\text{h}", [N(T0, [pm(v0, "Das ist die Anfangsmenge, keine Zeit.", "Du hast den Anfangswert genommen.", "Löse V(t) = 0.", 0, "Nullstelle suchen.")])])], `Löse ${tx(v0)} − ${tx(q)}t = 0 nach t auf.`, `ab t = ${tN(T0)} h`, [W("Nullstelle", "V(t) = 0 lösen (t in h).", `${tx(v0)}-${tx(q)}t=0\\Rightarrow t=${tx(T0)}\\,\\text{h}`)]), hintRetry: `Bringe ${tx(q)}t auf die andere Seite: ${tx(v0)} = ${tx(q)}t. Teile dann durch ${tx(q)}.` };
    const s2 = { ...multi(rng, [`Nach ${tN(T0)} h ist der Tank nach dem Modell leer.`, `Für t > ${tN(T0)} ist das Modell nicht mehr brauchbar.`, `Zu Beginn sind ${tN(v0)} l im Tank.`], [{ text: `Nach ${tN(2 * T0)} h sind noch ${tN(v0)} l im Tank.`, message: "Nach der Leerung liefert das Modell negative Werte." }, { text: "Das Modell liefert für alle t ≥ 0 sinnvolle Füllmengen.", message: `Ab t > ${tN(T0)} wird V negativ.` }, { text: "Der Tank wird im Modell erst schneller und dann langsamer geleert.", message: "Der Term ist linear: Es fließt immer gleich viel ab." }], "Welche Aussagen über das Modell sind richtig?", "Vergleiche V(0), die Nullstelle und das Verhalten für große t.", "V(0) und die Nullstelle bestimmen."), hintRetry: `Setze t = 0 ein: V(0) = ${tx(v0)} l. Danach sinkt V in jeder Stunde um ${tx(q)} l.` };
    const s3 = { ...step("Welche Vereinfachung steckt im Modell?", [...model, choiceOf(rng, "Es nimmt an, dass in jeder Stunde gleich viel abfließt.", [mk("Es berücksichtigt, dass bei geringerem Füllstand weniger abfließt.", "Der Term ist linear: Der Abfluss ist konstant."), mk("Es gilt auch vor dem Öffnen des Tanks.", "t = 0 ist der Zeitpunkt des Öffnens."), mk("Es liefert negative Mengen, die es wirklich gibt.", "Negative Füllmengen gibt es nicht; das Modell endet bei der Leerung.")])], `Welche Form hat der Graph von V(t) = ${tx(v0)}-${tx(q)}t?`, "Der Graph ist eine fallende Gerade.", [W("Vereinfachung", "Eine Gerade fällt gleichmäßig.", "V(t)\\text{ ist linear}")]), hintRetry: `Der Term ${tx(v0)} − ${tx(q)}t ist linear: Pro Stunde fließen immer ${tx(q)} l ab.` };
    return { steps: [s1, s2, s3], context: "mk3 tank" };
  }
  const N0 = pick(rng, [20, 50, 100]), k = pick(rng, [4, 5, 6]);
  const cap = N0 * 2 ** k;
  const model: Content[] = [{ t: "text", parts: [`Eine Bakterienkultur wächst nach dem Modell N(t) = ${N0} · 2^t (t in h, N Anzahl der Bakterien). Die Schale fasst höchstens ${cap} Bakterien.`] }];
  const s1 = { ...step("Nach wie vielen Stunden erreicht das Modell die Kapazität der Schale?", [...model, slotMath("t=\\slot{0}\\ \\text{h}", [N(k, [pm(cap, "Das ist die Kapazität, keine Zeit.", "Du hast die Zahl der Bakterien eingetragen.", `Löse ${N0}·2^t = ${cap}.`, 0, "Gleichung lösen.")])])], `Löse ${N0}·2^t = ${cap}: Wie oft muss man ${N0} verdoppeln?`, `nach ${k} h`, [W("Verdoppeln", "Wie oft muss verdoppelt werden (t in h)?", `${tx(N0)}\\cdot 2^{${k}}=${tx(cap)}\\Rightarrow t=${k}\\,\\text{h}`)]), hintRetry: `Teile ${tx(cap)} durch den Startwert ${tx(N0)}. Die Gleichung hat dann die Form 2^t = …; welche Hochzahl ergibt den Wert?` };
  const s2 = { ...multi(rng, ["Das Modell wächst für alle t über alle Grenzen.", `Nach ${k + 1} h überschreitet das Modell die Kapazität.`, `Zu Beginn sind ${tN(N0)} Bakterien vorhanden.`], [{ text: "Nach Erreichen der Kapazität flacht das Modell ab.", message: "Der Term 2^t wächst immer weiter." }, { text: "Das Modell ist für alle t ≥ 0 realistisch.", message: "Über die Kapazität hinaus ist es nicht mehr realistisch." }, { text: "Die Zahl der Bakterien wächst jede Stunde um gleich viele.", message: "Sie verdoppelt sich: Der Zuwachs wird immer größer." }], "Welche Aussagen über das Modell sind richtig?", "Setze $t=0$ und ein sehr großes $t$ in das Modell ein: Bleiben die Werte im Rahmen der Schale?", "2^t wächst unbegrenzt; die Schale ist aber begrenzt."), hintRetry: `Setze t = 0 ein: N(0) = ${N0}. Nach ${k} h sind es ${cap}, danach wächst 2^t weiter.` };
  const s3 = { ...step("Welche Vereinfachung steckt im Modell?", [...model, choiceOf(rng, "Es nimmt an, dass sich die Zahl immer weiter in gleichen Zeitabständen verdoppelt.", [mk("Es berücksichtigt, dass der Platz in der Schale begrenzt ist.", "Im Term kommt keine Grenze vor."), mk("Es nimmt an, dass pro Stunde gleich viele Bakterien hinzukommen.", "Der Zuwachs wird mit der Zahl immer größer."), mk("Es gilt nur für die ersten beiden Stunden.", "Das Modell sagt selbst nichts über einen Gültigkeitsbereich.")])], `Der Term ist ${N0}·2^t: Wie verändert sich der Zuwachs von Stunde zu Stunde?`, "Die Zahl verdoppelt sich in gleichen Zeitabständen.", [W("Vereinfachung", "Exponentielles Wachstum ohne Grenze.", "N(t)=N_{0}\\cdot 2^{t}")]), hintRetry: `Der Term ${N0}·2^t verdoppelt die Zahl in jeder Stunde: Der Zuwachs wird mit jeder Stunde größer.` };
  return { steps: [s1, s2, s3], context: "mk3 bakt" };
}
const kritL3 = (rng: Rng): ReturnType<BlockDef["generate"]> => { const x = rng(); return x < 0.4 ? kritL3Park(rng) : x < 0.7 ? kritL3Other(rng, "tank") : kritL3Other(rng, "bakt"); };
modfkt3Blocks.push(blk("modfkt-modellkritik", byLevel((_l, r) => kritL1(r), (_l, r) => kritL2(r), (_l, r) => kritL3(r))));
