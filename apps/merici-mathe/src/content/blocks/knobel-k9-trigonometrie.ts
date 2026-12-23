// Klasse 9 · Kapitel 5 · Streifzug „Knobeln und Spielen“ (fakultativ, Förderung): Knobelaufgaben zur Trigonometrie.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Muster: erst vermuten (ohne Wertung), dann prüfen; Bilder tragen das Aha
// (Steigungsdreieck, Gelände, Zirkelbogen mit Regler, Gitter). Winkel im Gradmaß (Taschenrechner).

import type { BlockDef, Content, Level, Pt, Rng, SketchItem, Step, WorkedLine } from "../types";
import { blk, cl, fd, num, pick, randInt, rd, stepW, text } from "./util-k9-k1";
import { skizze, vermute, withRows } from "./knobel-k9-util";
import { choiceM, multiChoiceM, sample } from "./util-f7-k7";

const wl = (title: string, body: string, ...calc: string[]): WorkedLine => ({ title, text: body, ...(calc.length ? { calc } : {}) });
const sq = (n: number) => n * n;
const RAD = Math.PI / 180;
const sinD = (a: number) => Math.sin(a * RAD);
const cosD = (a: number) => Math.cos(a * RAD);
const tanD = (a: number) => Math.tan(a * RAD);
const asinD = (v: number) => Math.asin(v) / RAD;
const atanD = (v: number) => Math.atan(v) / RAD;
const r1 = (v: number) => fd(rd(cl(v), 1));
const r2 = (v: number) => fd(rd(cl(v), 2));

// ===========================================================================
// knobel-trig-steigung: 200 % Steigung

/** Steigungsschild als Bild: waagerechte Strecke, Straße, Winkel α (bei steilen Straßen gestaucht, maßstäblich) */
function schild(p: number): Content {
  const base = p <= 70 ? 10 : 700 / p;
  const h = (base * p) / 100;
  return skizze(base + 4, h + 3, [
    { k: "poly", points: [[1, 1], [1 + base, 1], [1 + base, 1 + h]], fill: true },
    { k: "line", from: [1, 1], to: [1 + base, 1 + h], thick: true },
    { k: "angle", at: [1, 1], a: [1 + base, 1], b: [1 + base, 1 + h], label: "α" },
    { k: "angle", at: [1 + base, 1], a: [1, 1], b: [1 + base, 1 + h], right: true },
    { k: "text", at: [1 + base / 2, 0.2], text: "100 m" },
    { k: "text", at: [1 + base + 1.3, 1 + h / 2], text: `${fd(p)} m` },
  ], `Steigungsdreieck: 100 m waagerecht, ${fd(p)} m hoch`);
}

const winkelStep = (p: number, intro: string): Step => {
  const alpha = atanD(p / 100);
  const s = stepW(
    `${intro} Auf 100 m waagerechter Strecke steigt der Weg um ${fd(p)} m. Welchen Winkel α hat der Weg zur Waagerechten? Runde auf Zehntel.`,
    [schild(p), text("α ≈ ", num(alpha, { round: 1, width: 5, unit: "°", mistakes: [{ value: p, message: "Die Prozentzahl ist keine Gradzahl. Sie gibt Höhe geteilt durch waagerechte Strecke an." }, { value: asinD(p / 100), message: "Gegeben ist die waagerechte Strecke, nicht die Länge der Straße. Welche Winkelfunktion verbindet die zwei Katheten?" }] }))],
    "Welche zwei Seiten des Dreiecks kennst du, und welche Winkelfunktion verbindet sie?",
    `tan(α) = ${fd(p / 100)}, also α ≈ ${r1(alpha)}°.`,
    [
      wl("Steigungsdreieck", "Höhe und waagerechte Strecke sind die beiden Katheten.", `tan(α) = ${fd(p)} m : 100 m = ${fd(p / 100)}`),
      wl("Winkel bestimmen", "Mit der Umkehrfunktion tan⁻¹ (Gradmaß).", `α = tan⁻¹(${fd(p / 100)}) ≈ ${r1(alpha)}°`),
    ],
  );
  s.hintRetry = `Teile ${fd(p)} durch 100. Welche Taste liefert zu diesem tan-Wert den Winkel?`;
  return s;
};

const wandStep = (rng: Rng): Step => {
  const right = "Keine. Je steiler die Wand, desto größer die Zahl, ohne Ende.";
  const wr: [string, string][] = [
    ["100 %, denn mehr als die ganze Strecke kann nicht ansteigen.", "Du hast schon Winkel zu mehr als 100 % berechnet. 100 % gehört zu 45°."],
    ["90 %, denn eine senkrechte Wand bildet genau 90° mit dem Boden.", "Prozent und Grad sind verschiedene Maße. Zu welchem Winkel gehört 90 %?"],
    ["200 %, denn 90° ist das Doppelte von 45°, also von 100 %.", "Berechne den Winkel zu 200 %. Ist er schon 90°?"],
  ];
  return stepW(
    "Welche Steigung in Prozent hat eine senkrechte Wand?",
    [choiceM(rng, right, wr.map(([o]) => o), (option) => wr.find(([o]) => o === option)?.[1] ?? "", 4)],
    "Schau, wie sich der Winkel ändert, wenn die Prozentzahl riesig wird. Erreicht er 90°?",
    right,
    [wl("Ganz steil", "Bei einer senkrechten Wand ist die waagerechte Strecke 0. Durch 0 kann man nicht teilen."), wl("Folgerung", "Die Winkel zu 1 000 % oder 10 000 % kommen 90° immer näher, erreichen 90° aber nie.", "tan⁻¹(10) ≈ 84,3°", "tan⁻¹(100) ≈ 89,4°")],
  );
};

function steigung(level: Level, rng: Rng) {
  const steps: Step[] = [];
  const ctx = pick(rng, ["Ein Verkehrsschild zeigt eine Steigung.", "Ein Schild am Radweg zeigt eine Steigung.", "An einer Bergstraße steht ein Schild."]);
  if (level === 1) {
    const p = pick(rng, [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 25, 28]);
    const q = pick(rng, [200, 300, 400]);
    const big = pick(rng, [1000, 2000, 5000]);
    steps.push(winkelStep(p, `${ctx} Es steht ${p} % darauf.`));
    steps.push(vermute("Jetzt ohne zu rechnen. Welchen Winkel schätzt du für eine Straße mit 100 % Steigung?", ["30°", "45°", "60°", "90°"], 1));
    steps.push(stepW(
      `Rechne nach. Welche Winkel gehören zu 100 % und zu ${q} %? Runde auf Zehntel.`,
      [text("Bei 100 % ist α ≈ ", num(45, { round: 1, width: 5, unit: "°", mistakes: [{ value: 90, message: "Bei 90° wäre die Straße senkrecht. 100 % heißt: 100 m hoch auf 100 m waagerecht." }] })), text(`Bei ${fd(q)} % ist α ≈ `, num(atanD(q / 100), { round: 1, width: 5, unit: "°" }))],
      "Wie hoch geht es bei 100 % auf 100 m waagerechter Strecke?",
      `100 % gehört zu 45°, ${fd(q)} % zu etwa ${r1(atanD(q / 100))}°.`,
      [wl("100 %", "Höhe und waagerechte Strecke sind gleich lang.", "α = tan⁻¹(1) = 45°"), wl(`${fd(q)} %`, "Die Höhe ist ein Vielfaches der waagerechten Strecke.", `α = tan⁻¹(${fd(q / 100)}) ≈ ${r1(atanD(q / 100))}°`)],
    ));
    steps.push(stepW(
      `Treib es weiter. Welcher Winkel gehört zu ${fd(big)} %? Runde auf Zehntel.`,
      [text("α ≈ ", num(atanD(big / 100), { round: 1, width: 5, unit: "°", mistakes: [{ value: 90, message: "Ganz 90° wird nie erreicht. Rechne mit tan⁻¹ nach." }] }))],
      "Rechne die Prozentzahl in eine Kommazahl um und benutze tan⁻¹.",
      `α ≈ ${r1(atanD(big / 100))}°.`,
      [wl("Riesige Steigung", "Auch eine riesige Prozentzahl gibt einen Winkel unter 90°.", `α = tan⁻¹(${fd(big / 100)}) ≈ ${r1(atanD(big / 100))}°`)],
    ));
    steps.push(wandStep(rng));
  } else if (level === 2) {
    const p = pick(rng, [30, 35, 40, 45, 50, 60, 70, 75, 80]);
    const alpha = atanD(p / 100);
    const double = tanD(2 * alpha) * 100;
    steps.push(winkelStep(p, p === 35 ? "Die steilste Straße der Welt in Neuseeland steigt etwa so." : `${ctx} Es steht ${p} % darauf.`));
    steps.push(vermute(`Bei einer zweiten Straße ist der Winkel α doppelt so groß. Steht dann auf ihrem Schild genau die doppelte Zahl von ${fd(p)} %?`, ["Ja, genau verdoppelt", "Nein, sie wird mehr als doppelt so groß", "Nein, sie wird weniger als doppelt so groß"], 1));
    steps.push(stepW(
      "Prüfe es. Welche Steigung in Prozent hat die zweite Straße? Ihr Winkel ist doppelt so groß wie dein α aus Schritt 1. Runde auf ganze Prozent.",
      [text("Steigung ≈ ", num(double, { round: 0, roundSlack: 5, width: 5, unit: "%", mistakes: [{ value: 2 * p, message: "Das wäre die doppelte Prozentzahl. Verdopple den Winkel und rechne dann tan." }] }))],
      "Verdopple zuerst den Winkel. Wie kommst du vom Winkel zur Prozentzahl?",
      `tan(${r1(2 * alpha)}°) ≈ ${fd(rd(double / 100, 2))}, also etwa ${fd(rd(double, 0))} %.`,
      [wl("Winkel verdoppeln", "Rechne mit dem ungerundeten Winkel weiter.", `2 · α ≈ ${r1(2 * alpha)}°`), wl("Prozentzahl", "tan mal 100 ergibt die Prozentzahl.", `tan(${r1(2 * alpha)}°) · 100 ≈ ${fd(rd(double, 0))}`), wl("Vergleich", `Das sind mehr als die ${fd(2 * p)} %. Winkel und Prozentzahl wachsen nicht im gleichen Takt.`)],
    ));
    steps.push(wandStep(rng));
  } else {
    const sinv = pick(rng, [0.3, 0.35, 0.4, 0.5, 0.6]);
    const L = pick(rng, [500, 800, 1000, 1200]);
    const hh = cl(L * sinv);
    const alpha = asinD(sinv);
    const pct = tanD(alpha) * 100;
    const base = Math.sqrt(sq(L) - sq(hh));
    const bild: Content = skizze(14, 4 + 10 * (hh / base), [
      { k: "poly", points: [[1, 1], [11, 1], [11, 1 + 10 * (hh / base)]], fill: true },
      { k: "line", from: [1, 1], to: [11, 1 + 10 * (hh / base)], thick: true, label: `${fd(L)} m`, side: "left" },
      { k: "angle", at: [1, 1], a: [11, 1], b: [11, 1 + 10 * (hh / base)], label: "α" },
      { k: "text", at: [12.3, 1 + 5 * (hh / base)], text: `${fd(hh)} m` },
    ], `Straße ${fd(L)} m lang, ${fd(hh)} m Höhenunterschied`);
    steps.push(vermute(`Eine Straße ist ${fd(L)} m lang und steigt dabei um ${fd(hh)} m. Jemand rechnet ${fd(hh)} : ${fd(L)} und sagt: Das Schild zeigt ${fd(sinv * 100)} %. Was vermutest du?`, [`Es stimmt genau`, "Die Steigung ist größer", "Die Steigung ist kleiner"], 1, [bild]));
    steps.push(stepW(
      "Welche Steigung in Prozent muss wirklich auf dem Schild stehen? Runde auf Zehntel.",
      [text("Steigung ≈ ", num(pct, { round: 1, roundSlack: 1, width: 5, unit: "%", mistakes: [{ value: sinv * 100, message: "Das ist Höhe geteilt durch die Straßenlänge. Die Steigung teilt durch die waagerechte Strecke." }] }))],
      "Wodurch wird bei der Steigung geteilt? Ist das die Straße?",
      `Waagerecht sind es etwa ${fd(rd(base, 1))} m, die Steigung ist etwa ${r1(pct)} %.`,
      [wl("Waagerechte Strecke", "Satz des Pythagoras im Steigungsdreieck.", `√(${fd(L)}² − ${fd(hh)}²) ≈ ${fd(rd(base, 1))} m`), wl("Steigung", "Höhe durch waagerechte Strecke, mal 100.", `${fd(hh)} m : ${fd(rd(base, 1))} m ≈ ${fd(rd(hh / base, 4))}`, `${fd(rd(hh / base, 4))} · 100 % ≈ ${r1(pct)} %`)],
    ));
    steps.push(stepW(
      "Welchen Winkel α hat die Straße zur Waagerechten? Runde auf Zehntel.",
      [text("α ≈ ", num(alpha, { round: 1, width: 5, unit: "°", mistakes: [{ value: atanD(sinv), message: "Die Straße ist die schräge Seite, nicht die waagerechte Strecke." }] }))],
      "Welche Seiten sind am Winkel α gegeben, und welche Funktion passt dazu?",
      `sin(α) = ${fd(sinv)}, also α ≈ ${r1(alpha)}°.`,
      [wl("Sinus", "Die Straße ist die Hypotenuse, die Höhe die Gegenkathete.", `sin(α) = ${fd(hh)} m : ${fd(L)} m = ${fd(sinv)}`), wl("Winkel", "Umkehrfunktion sin⁻¹.", `α = sin⁻¹(${fd(sinv)}) ≈ ${r1(alpha)}°`)],
    ));
    const L2 = pick(rng, [200, 300, 400, 600]);
    steps.push(stepW(
      `Ein anderer Weg hat 100 % Steigung und ist ${fd(L2)} m lang. Wie viele Meter Höhe gewinnt man auf ihm? Runde auf ganze Meter.`,
      [text("Höhe ≈ ", num(L2 / Math.SQRT2, { round: 0, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: L2, message: "100 % heißt Höhe gleich waagerechte Strecke, nicht Höhe gleich Weglänge. Der Weg ist länger als beide." }, { value: L2 / 2, message: "Berechne zuerst den Winkel zu 100 %. Welche Funktion verbindet ihn mit Höhe und Weglänge?" }] }))],
      "Welcher Winkel gehört zu 100 %? Die Weglänge ist die schräge Seite.",
      `Bei 45° ist die Höhe ${fd(L2)} m · sin(45°) ≈ ${fd(rd(L2 / Math.SQRT2, 0))} m.`,
      [wl("Winkel", "100 % Steigung gehört zu 45°."), wl("Höhe", "Die Höhe ist die Gegenkathete.", `${fd(L2)} m · sin(45°) ≈ ${fd(rd(L2 / Math.SQRT2, 0))} m`)],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-trig-aussagen: Stimmt das immer?

interface Statement {
  text: string;
  ok: boolean;
  /** Seiten für das Gegenbeispiel (nur falsche Aussagen mit einem Winkel) */
  lhs?: [string, (a: number) => number];
  rhs?: [string, (a: number) => number];
  /** Rückmeldung, wenn die falsche Aussage angekreuzt wurde */
  counter?: string;
  /** Rückmeldung, wenn die wahre Aussage fehlt */
  hint?: string;
}

const SEL = (t: string, ok: boolean, extra: Partial<Statement>): Statement => ({ text: t, ok, ...extra });
const STATEMENTS: Record<string, Statement> = {
  T1: SEL("(sin(α))² + (cos(α))² = 1", true, { hint: "Prüfe mit α = 30° und α = 60° mit dem Taschenrechner." }),
  T2: SEL("tan(α) = sin(α) : cos(α)", true, { hint: "Prüfe mit α = 30°: Rechne sin, cos und tan einzeln aus." }),
  T3: SEL("sin(90° − α) = cos(α)", true, { hint: "Prüfe mit α = 30°: sin(60°) und cos(30°) mit dem Taschenrechner." }),
  T4: SEL("cos(90° − α) = sin(α)", true, { hint: "Prüfe mit α = 30°: cos(60°) und sin(30°) mit dem Taschenrechner." }),
  T5: SEL("tan(α) · tan(90° − α) = 1", true, { hint: "Prüfe mit α = 30°: tan(30°) und tan(60°) mit dem Taschenrechner multiplizieren." }),
  T6: SEL("sin(α) < tan(α) für 0° < α < 90°", true, { hint: "Prüfe mit α = 30°: sin(30°) und tan(30°) vergleichen. Ist tan(α) = sin(α) : cos(α) immer größer?" }),
  F1: SEL("sin(2 · α) = 2 · sin(α)", false, { lhs: ["sin(2 · α)", (a) => sinD(2 * a)], rhs: ["2 · sin(α)", (a) => 2 * sinD(a)], counter: "Für α = 30° ist sin(60°) ≈ 0,87, aber 2 · sin(30°) = 1." }),
  F2: SEL("sin(α) + cos(α) = 1", false, { lhs: ["sin(α) + cos(α)", (a) => sinD(a) + cosD(a)], rhs: ["1", () => 1], counter: "Für α = 30° ist sin(30°) + cos(30°) ≈ 0,5 + 0,87 = 1,37." }),
  F3: SEL("sin(α) = cos(α)", false, { lhs: ["sin(α)", (a) => sinD(a)], rhs: ["cos(α)", (a) => cosD(a)], counter: "Für α = 30° ist sin(30°) = 0,5, aber cos(30°) ≈ 0,87." }),
  F5: SEL("tan(α) = 1 : sin(α)", false, { lhs: ["tan(α)", (a) => tanD(a)], rhs: ["1 : sin(α)", (a) => 1 / sinD(a)], counter: "Für α = 30° ist tan(30°) ≈ 0,58, aber 1 : sin(30°) = 2." }),
  F6: SEL("cos(2 · α) = 2 · cos(α)", false, { lhs: ["cos(2 · α)", (a) => cosD(2 * a)], rhs: ["2 · cos(α)", (a) => 2 * cosD(a)], counter: "Für α = 30° ist cos(60°) = 0,5, aber 2 · cos(30°) ≈ 1,73." }),
  F7: SEL("sin(α) · cos(α) = 1", false, { lhs: ["sin(α) · cos(α)", (a) => sinD(a) * cosD(a)], rhs: ["1", () => 1], counter: "Für α = 30° ist sin(30°) · cos(30°) ≈ 0,43. Beide Werte sind kleiner als 1, das Produkt auch." }),
  F4: SEL("sin(α + β) = sin(α) + sin(β)", false, { counter: "Für α = β = 30° ist sin(60°) ≈ 0,87, aber sin(30°) + sin(30°) = 1." }),
};

/** falsche Aussagen, die für genau einen Winkel zwischen 0° und 90° stimmen; li/re = Verhalten beider Seiten, wenn α wächst */
const TREFFER: { t: string; a: number; links: (x: number) => number; rechts: (x: number) => number; li: string; re: string }[] = [
  { t: "sin(α) = cos(α)", a: 45, links: sinD, rechts: cosD, li: "wird sin(α) immer größer", re: "cos(α) immer kleiner" },
  { t: "cos(2 · α) = sin(α)", a: 30, links: (x) => cosD(2 * x), rechts: sinD, li: "wird cos(2 · α) immer kleiner", re: "sin(α) immer größer" },
  { t: "tan(α) · cos(α) = 0,5", a: 30, links: (x) => tanD(x) * cosD(x), rechts: () => 0.5, li: "wird die linke Seite (sie ist sin(α)) immer größer", re: "die rechte bleibt 0,5" },
  { t: "cos(2 · α) = 0,5", a: 30, links: (x) => cosD(2 * x), rechts: () => 0.5, li: "wird cos(2 · α) immer kleiner", re: "die rechte Seite bleibt 0,5" },
  { t: "tan(α) · tan(α) = 3", a: 60, links: (x) => tanD(x) * tanD(x), rechts: () => 3, li: "wird die linke Seite immer größer", re: "die rechte bleibt 3" },
  { t: "sin(α) = 1 − sin(α)", a: 30, links: sinD, rechts: (x) => 1 - sinD(x), li: "wird die linke Seite immer größer", re: "die rechte immer kleiner" },
  { t: "cos(α) = 1 : (4 · cos(α))", a: 60, links: cosD, rechts: (x) => 1 / (4 * cosD(x)), li: "wird die linke Seite immer kleiner", re: "die rechte immer größer" },
];

/** rechtwinkliges Dreieck mit den Namen g (Gegenkathete), a (Ankathete), h (Hypotenuse) */
const dreieck = (): Content => skizze(12, 7, [
  { k: "poly", points: [[1, 1], [10, 1], [10, 6]], fill: true, sideLabels: ["a", "g", "h"] },
  { k: "angle", at: [1, 1], a: [10, 1], b: [10, 6], label: "α" },
  { k: "angle", at: [10, 1], a: [1, 1], b: [10, 6], right: true },
], "Rechtwinkliges Dreieck mit Winkel α, Ankathete a, Gegenkathete g und Hypotenuse h");

function grundStep(rng: Rng): Step {
  const G = [
    { s: "(sin(α))² + (cos(α))² = 1", right: "Aus g² + a² = h² wird nach Teilen durch h² genau 1.", wr: [["Sinus und Kosinus ergänzen sich zu 1, weil sie zusammen das Dreieck bilden.", "Prüfe mit 30°: sin(30°) + cos(30°) ist nicht 1."], ["Die beiden Katheten sind zusammen so lang wie die Hypotenuse, also 1.", "Die Katheten sind zusammen länger als die Hypotenuse."], ["Bei jedem Winkel ist einer der Werte 0 und der andere Wert gleich 1.", "Bei 30° ist keiner der Werte 0."]] },
    { s: "sin(90° − α) = cos(α)", right: "Die Ankathete von α ist beim Winkel 90° − α die Gegenkathete.", wr: [["Beim Winkel 90° − α wird die Hypotenuse kürzer, so wird Sinus zu Kosinus.", "Das Dreieck bleibt dasselbe. Nur der Blickwinkel wechselt."], ["Sinus und Kosinus sind eigentlich dieselbe Funktion mit zwei Namen.", "Bei 30° sind sin und cos verschieden."], ["Alle rechtwinkligen Dreiecke sind gleich groß, deshalb passt es immer.", "Rechtwinklige Dreiecke können ganz verschieden groß sein."]] },
    { s: "tan(α) = sin(α) : cos(α)", right: "Bei g : h geteilt durch a : h kürzt sich h weg, es bleibt g : a.", wr: [["Die Hypotenuse ist beim Tangens die Gegenkathete, deshalb teilt man so.", "Die Hypotenuse ist nie eine Kathete."], ["Der Tangens ist die Summe aus Sinus und Kosinus, nur anders geschrieben.", "Prüfe mit 30°: Addiere sin und cos und vergleiche mit tan."], ["Sinus und Kosinus haben verschiedene Hypotenusen, die sich ausgleichen.", "Alle drei Funktionen gehören zum selben Dreieck."]] },
  ];
  const g = pick(rng, G);
  return stepW(
    `Die Aussage ${g.s} gilt für jeden Winkel. Woran liegt das? Schau auf das Dreieck mit g (Gegenkathete), a (Ankathete) und h (Hypotenuse).`,
    [dreieck(), choiceM(rng, g.right, g.wr.map(([o]) => o), (option) => g.wr.find(([o]) => o === option)?.[1] ?? "", 4)],
    "Schreibe Sinus und Kosinus als Bruch aus g, a und h. Was passiert damit?",
    g.right,
    [wl("Am Dreieck", "Setze für Sinus, Kosinus und Tangens die Seitenverhältnisse ein.", "sin(α) = g : h", "cos(α) = a : h"), wl("Grund", g.right)],
  );
}

function aussagen(level: Level, rng: Rng) {
  const trueKeys = level === 3 ? ["T1", "T2", "T3", "T4", "T5", "T6"] : ["T1", "T2", "T3", "T4"];
  const falseKeys = level === 1 ? ["F1", "F2", "F3", "F5"] : level === 2 ? ["F1", "F2", "F3", "F5", "F6", "F7"] : ["F1", "F2", "F3", "F5", "F6", "F7", "F4"];
  const total = level === 1 ? 4 : 6;
  const nTrue = level === 1 ? 2 : pick(rng, [2, 3]);
  let trues = sample(rng, trueKeys, nTrue);
  const falses = sample(rng, falseKeys, total - nTrue);
  if (level === 3 && !trues.some((k) => k === "T5" || k === "T6") && !falses.includes("F4")) trues = [...trues.slice(1), pick(rng, ["T5", "T6"])];
  const tText = trues.map((k) => STATEMENTS[k].text);
  const fText = falses.map((k) => STATEMENTS[k].text);
  const steps: Step[] = [];
  steps.push(stepW(
    "Welche dieser Aussagen gelten immer, für jeden Winkel α (und β) zwischen 0° und 90°? Wähle alle aus.",
    [multiChoiceM(rng, tText, fText, (_option, isCorrect) => (isCorrect ? "Setze zwei verschiedene Winkel ein und vergleiche beide Seiten. Stimmt die Aussage jedes Mal?" : "Setze einen Winkel wie 30° ein und vergleiche beide Seiten mit dem Taschenrechner. Stimmen sie überein?"))],
    "Probiere bei jeder Aussage einen Winkel mit dem Taschenrechner aus. Stimmt sie schon dort nicht, gilt sie nicht immer.",
    `Immer wahr sind ${tText.join(" und ")}.`,
    [wl("Beispiele ausprobieren", "Setze einen Winkel ein und vergleiche beide Seiten. Eine Aussage, die dort nicht stimmt, ist widerlegt."),
      wl("Immer wahr", "Diese Aussagen gelten für jeden Winkel.", ...tText), wl("Nicht immer", "Diese Aussagen werden schon durch ein Beispiel widerlegt.", ...fText)],
  ));
  steps[0].hintRetry = "Rechne bei jeder Aussage links und rechts mit α = 30° aus. Sind beide Werte gleich?";

  if (level < 3) {
    const withGap = falses.filter((k) => STATEMENTS[k].lhs && STATEMENTS[k].rhs![0] !== "1");
    const fk = pick(rng, withGap.length ? withGap : ["F1", "F3", "F5"]);
    const f = STATEMENTS[fk];
    const a0 = pick(rng, [30, 60]);
    const lhsV = f.lhs![1](a0), rhsV = f.rhs![1](a0);
    steps.push(stepW(
      `Widerlege die Aussage „${f.text}“ mit α = ${a0}°. Berechne beide Seiten mit dem Taschenrechner (Gradmaß). Runde auf Hundertstel.`,
      [text(`Linke Seite = ${f.lhs![0]} ≈ `, num(lhsV, { round: 2, width: 5 })), text(`Rechte Seite = ${f.rhs![0]} ≈ `, num(rhsV, { round: 2, width: 5 }))],
      `Setze α = ${a0}° auf beiden Seiten ein. Stelle den Taschenrechner auf DEG (Gradmaß).`,
      `Links ≈ ${r2(lhsV)}, rechts ≈ ${r2(rhsV)}. Die Seiten sind verschieden, die Aussage gilt also nicht immer.`,
      [wl("Linke Seite", `Setze α = ${a0}° ein.`, `${f.lhs![0].replace(/α/g, `${a0}°`)} ≈ ${r2(lhsV)}`), wl("Rechte Seite", `Setze α = ${a0}° ein.`, `${f.rhs![0].replace(/α/g, `${a0}°`)} ≈ ${r2(rhsV)}`), wl("Folgerung", "Ein einziges solches Gegenbeispiel genügt, um die Aussage zu widerlegen.")],
    ));
    steps[1].hintRetry = `Tippe zum Beispiel ${f.lhs![0].replace(/α/g, `${a0}°`)} in den Taschenrechner. Steht er auf DEG?`;
  }
  if (level >= 2) {
    const z = pick(rng, TREFFER.filter((c) => !tText.includes(c.t)));
    const probe = z.a === 45 ? 20 : 45;
    const grund = `Wird α größer, ${z.li} und ${z.re}. So können sie nur einmal gleich sein.`;
    const falsch: [string, string][] = [
      ["Jede Gleichung mit einem Winkel hat zwischen 0° und 90° immer genau eine Lösung.", "Es gibt Gleichungen, die für jeden Winkel stimmen, und solche, die nie stimmen."],
      ["Beim Treffer ist eine Seite gleich 0, und das passiert nur bei einem Winkel.", "Setze deinen Winkel ein. Ist eine Seite wirklich 0?"],
      ["Bei jedem anderen Winkel ist eine der beiden Seiten negativ.", "Probiere einen anderen Winkel. Sind die Werte negativ?"],
    ];
    const trefferStep = stepW(
      `Die Aussage „${z.t}“ ist fast immer falsch. Aber für genau einen Winkel α zwischen 0° und 90° stimmt sie zufällig. Finde ihn und begründe, warum es keinen zweiten gibt.`,
      [text("α = ", num(z.a, { width: 3, unit: "°" })), choiceM(rng, grund, falsch.map(([o]) => o), (option) => falsch.find(([o]) => o === option)?.[1] ?? "", 4)],
      "Probiere einige Winkel. Welche Seite ist größer, und bei welchem Winkel wechselt das?",
      `Bei α = ${z.a}° sind beide Seiten gleich.`,
      [wl("Probieren", `Bei ${probe}° sind die Seiten noch verschieden.`, `links ≈ ${r2(z.links(probe))}`, `rechts ≈ ${r2(z.rechts(probe))}`), wl("Treffer", "Hier stimmen beide Seiten überein.", `α = ${z.a}°: beide Seiten ≈ ${r2(z.links(z.a))}`), wl("Nur einer", grund), wl("Folgerung", "Ein einzelner Treffer macht die Aussage nicht wahr. Sie soll für alle Winkel gelten.")],
    );
    trefferStep.hintMore = ["Rechne bei 10° und bei 80° beide Seiten aus. Welche Seite ist jeweils größer?", "Irgendwo dazwischen wechselt das. Grenze den Winkel immer weiter ein."];
    steps.push(trefferStep);
    steps.push(grundStep(rng));
  }
  return { steps };
}

// ===========================================================================
// knobel-trig-turm: Wie hoch ist der Turm?

/** Gelände mit Fluss, Turm und den Messpunkten A und B (maßstäblich) */
function gelaende(h: number, al: number, be: number, d: number, eye: number, sight?: string): Content {
  const dB = h / tanD(be), dA = dB + d;
  const k = 14 / Math.max(dA, h + eye);
  // Augenhöhe mindestens so hoch zeichnen, dass man sie sieht
  const ey = eye ? Math.max(eye * k, 0.9) : 0;
  const ax = 1, bx = 1 + d * k, tx = 1 + dA * k, y0 = 1 + ey, top = y0 + h * k;
  const items: SketchItem[] = [
    { k: "rect", at: [bx + (tx - bx) * 0.2, 0.4], w: (tx - bx) * 0.6, h: 0.6, fill: "water", color: "muted" },
    { k: "ground", from: [0.2, 1], to: [tx + 1.2, 1] },
    { k: "rect", at: [tx - 0.3, 1], w: 0.6, h: top - 1, fill: true },
    ...(eye ? [
      { k: "line", from: [ax, 1], to: [ax, y0], thick: true },
      { k: "line", from: [bx, 1], to: [bx, y0], thick: true },
      { k: "line", from: [ax, y0], to: [tx, y0], dashed: true, color: "coral" },
      { k: "text", at: [tx + 1.4, 1 + ey / 2], text: `${fd(eye)} m` },
    ] as SketchItem[] : []),
    { k: "line", from: [ax, y0], to: [tx, top], dashed: true },
    { k: "line", from: [bx, y0], to: [tx, top], dashed: true, ...(sight ? { label: sight, side: "left" as const } : {}) },
    { k: "angle", at: [ax, y0], a: [tx, y0], b: [tx, top], label: `${al}°`, r: 1.6 },
    { k: "angle", at: [bx, y0], a: [tx, y0], b: [tx, top], label: `${be}°`, r: 1.2 },
    { k: "mark", at: [ax, y0], label: "A", place: "n" },
    { k: "mark", at: [bx, y0], label: "B", place: "n" },
    { k: "dim", from: [ax, 0.1], to: [bx, 0.1], label: `${d} m` },
    { k: "text", at: [tx + 1, y0 + (h * k) / 2], text: eye ? "h" : "h = ?" },
  ];
  return skizze(tx + 3, top + 1.2, items, `Turm hinter einem Fluss, Höhenwinkel ${al}° bei A und ${be}° bei B, A und B liegen ${d} m auseinander${eye ? `, gepeilt aus ${fd(eye)} m Augenhöhe` : ""}`);
}

function turm(level: Level, rng: Rng) {
  const pairs: [number, number][] = level === 1 ? [[30, 60], [20, 40], [25, 50], [35, 70]] : [[25, 40], [20, 35], [35, 55], [30, 50], [40, 65], [32, 48]];
  const [al, be] = pick(rng, pairs);
  const d = pick(rng, level === 1 ? [20, 25, 30, 40, 50, 60] : [15, 20, 25, 30, 35, 40, 45, 50]);
  const e = level === 3 ? pick(rng, [1.5, 1.6, 1.7, 1.8]) : 0;
  const h = d / (1 / tanD(al) - 1 / tanD(be));
  const steps: Step[] = [];
  const setting = `Ein Fluss versperrt den Weg zum Turm. Du peilst die Spitze erst bei A an (Höhenwinkel ${al}°), gehst ${d} m auf den Turm zu und peilst bei B noch einmal (${be}°).`;
  steps.push(vermute(
    `${setting} Braucht man die zweite Messung wirklich, um die Höhe zu bekommen?`,
    ["Eine Messung bei A reicht", "Man braucht beide Messungen und die Strecke d", "Die Höhe lässt sich gar nicht bestimmen"], 1,
    [gelaende(h, al, be, d, e)],
  ));
  if (level === 1) {
    steps.push(stepW(
      "Knobeln ohne Taschenrechner. Wie lang ist die Sichtlinie s von B zur Turmspitze?",
      [gelaende(h, al, be, d, 0, "s"), text("s = ", num(d, { width: 3, unit: "m", mistakes: [{ value: d / 2, message: "Schau auf das Dreieck A, B und Turmspitze. Welche Winkel hat es?" }] }))],
      "Betrachte das Dreieck aus A, B und der Turmspitze. Welche Winkel kannst du ausrechnen?",
      `Das Dreieck ist gleichschenklig, also s = ${d} m.`,
      [wl("Winkel bei B", "Im Dreieck A, B, Spitze liegt bei B der Nebenwinkel.", `180° − ${be}° = ${180 - be}°`), wl("Dritter Winkel", "Die Winkelsumme ist 180°.", `180° − ${al}° − ${180 - be}° = ${be - al}°`), wl("Gleichschenklig", `Zwei Winkel sind ${al}°. Gegenüber gleichen Winkeln liegen gleich lange Seiten.`, `s = ${d} m`)],
    ));
    steps[1].hintMore = [`Der Winkel im Dreieck bei B ist der Nebenwinkel zu ${be}°. Wie groß ist er?`, "Berechne den dritten Winkel an der Spitze. Vergleiche ihn mit dem Winkel bei A."];
    steps.push(stepW(
      `Jetzt die Höhe. Wie hoch ist der Turm? Runde auf Zehntel.`,
      [text("h ≈ ", num(h, { round: 1, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: d, message: "s ist die schräge Sichtlinie, nicht die Höhe." }, { value: d * tanD(be), message: "Die Strecke d liegt nicht am Fuß des Turms. Benutze die Sichtlinie s." }] }))],
      "Im rechtwinkligen Dreieck bei B ist s die Hypotenuse. Welche Funktion passt zum Winkel bei B?",
      `h = ${d} m · sin(${be}°) ≈ ${r1(h)} m.`,
      [wl("Dreieck bei B", "Die Sichtlinie ist die Hypotenuse, die Höhe die Gegenkathete.", `sin(${be}°) = h : ${d} m`), wl("Höhe", "Nach h auflösen.", `h = ${d} m · sin(${be}°) ≈ ${r1(h)} m`)],
    ));
  } else {
    const total = h + e;
    const q = `${e ? `Deine Augen sind ${fd(e)} m über dem Boden. Wie hoch ist der Turm insgesamt?` : "Wie hoch ist der Turm?"} Runde auf Zehntel.`;
    steps.push(stepW(
      q,
      [gelaende(h, al, be, d, e), text("Höhe ≈ ", num(total, { round: 1, roundSlack: 1, width: 5, unit: "m", mistakes: [
        ...(e ? [{ value: h, message: "Das ist die Höhe über deinen Augen. Der Boden liegt noch tiefer." }] : []),
        { value: d * tanD(be) + e, message: "Die Strecke d reicht nicht bis zum Turm. Nenne die Strecke von B zum Turm x." },
        { value: d * tanD(al) + e, message: "Die Strecke d reicht nicht bis zum Turm. Nenne die Strecke von B zum Turm x." },
      ] }))],
      "Du siehst zwei rechtwinklige Dreiecke. Welche Seite haben sie gemeinsam?",
      `h ≈ ${r1(h)} m${e ? `, mit Augenhöhe etwa ${r1(total)} m` : ""}.`,
      [wl("Zwei Dreiecke", "x ist die Strecke von B bis zum Turm. Beide Dreiecke haben die Höhe h.", `h = x · tan(${be}°)`, `h = (x + ${d}) · tan(${al}°)`),
        wl("Gleichsetzen", "Beide Ausdrücke für h sind gleich.", `x · tan(${be}°) = (x + ${d}) · tan(${al}°)`),
        wl("x bestimmen", "Nach x auflösen.", `x = ${d} · tan(${al}°) : (tan(${be}°) − tan(${al}°)) ≈ ${r1(h / tanD(be))} m`),
        wl("Höhe", e ? "Augenhöhe dazuzählen." : "x in eine Gleichung einsetzen.", `h = x · tan(${be}°) ≈ ${r1(h)} m`, ...(e ? [`${r1(h)} m + ${fd(e)} m ≈ ${r1(total)} m`] : []))],
    ));
    steps[1].hintMore = ["Nenne die Strecke von B zum Turm x. Wie lang ist dann die Strecke von A zum Turm?", "Schreibe für beide Dreiecke h mit tan auf. Dann setze die beiden Ausdrücke gleich."];
    const dist = h / tanD(be);
    steps.push(stepW(
      "Zur Probe. Wie weit ist Punkt B vom Turmfuß entfernt? Runde auf Zehntel.",
      [text("Entfernung ≈ ", num(dist, { round: 1, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: h / tanD(al), message: "Das ist die Entfernung von A. Gesucht ist die von B." }] }))],
      "Welches Dreieck hat den Winkel bei B, und welche Seiten kennst du darin?",
      `Entfernung ≈ ${r1(dist)} m.`,
      [wl("Entfernung", "Im Dreieck bei B ist die Entfernung die Ankathete.", `${r1(h)} m : tan(${be}°) ≈ ${r1(dist)} m`), wl("Probe", `Von A sind es ${d} m mehr.`, `(${r1(dist)} m + ${d} m) · tan(${al}°) ≈ ${r1(h)} m`)],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-trig-sinus: Wie viele Dreiecke passen zu a, b und α?

interface Kon { alpha: number; b: number; cx: number; cy: number; xMax: number; yMax: number }

/** Zirkelbild: A, Strecke b unter α, Grundlinie; wahlweise Regler für a (Bogen um C) oder feste Dreiecke */
function konstruktion(k: Kon, extra: { slider?: { answer: number; tolerance: number; low: string; high: string; min?: number }; a?: number }): Content {
  const { cx, cy, xMax, yMax } = k;
  const bs = cy;
  const d = extra.a !== undefined ? Math.sqrt(Math.max(0, sq(extra.a) - sq(bs))) : 0;
  const fn = (p: string) => `${fd4(cy)} - sqrt(${p}^2 - (x - ${fd4(cx)})^2)`;
  const node: Content = {
    t: "coord", xMin: -1, yMin: -1, xMax, yMax, xLabel: " ", yLabel: " ", grid: false, yNumbers: false, yAxis: false, xTicks: [],
    points: [{ at: [0, 0], label: "A", place: "sw" }, { at: [cx, cy], label: "C", place: "n" }, ...(extra.a !== undefined ? [{ at: [cl(cx - d, 3), 0] as Pt, label: "B₁", place: "s" as const }, { at: [cl(cx + d, 3), 0] as Pt, label: "B₂", place: "s" as const }] : [])],
    lines: [
      { points: [[0, 0], [cx, cy]], label: undefined },
      { points: [[0, 0], [xMax, 0]] },
      ...(extra.a !== undefined ? [{ points: [[cl(cx - d, 3), 0], [cx, cy], [cl(cx + d, 3), 0]] as Pt[], color: "accent" as const }] : []),
    ],
    circles: [{ center: [cx, cy], r: 0.12 }],
    angles: [{ at: [0, 0], a: [xMax, 0], b: [cx, cy], label: "α" }],
    ...(extra.a !== undefined ? { graphs: [{ fn: fn(fd4(extra.a)), dashed: true }] } : {}),
    ...(extra.slider ? { sliders: [{ gap: "slider" as const, fn: fn("p"), min: extra.slider.min ?? 1, max: cl(k.b + 3), step: 0.1, start: extra.slider.min ?? 1, answer: extra.slider.answer, tolerance: extra.slider.tolerance, label: "a", hintLow: extra.slider.low, hintHigh: extra.slider.high }] } : {}),
  };
  return node;
}
const fd4 = (v: number) => String(cl(v, 4));

function sinus(level: Level, rng: Rng) {
  let alpha = 40, b = 9;
  for (let i = 0; i < 200; i++) {
    alpha = randInt(rng, 30, 50);
    b = randInt(rng, 7, 12);
    if (b * (1 - sinD(alpha)) >= 1.8) break;
  }
  const bs = b * sinD(alpha);
  const cx = cl(b * cosD(alpha), 4), cy = cl(bs, 4);
  const k: Kon = { alpha, b, cx, cy, xMax: Math.ceil(cx + b) + 1, yMax: Math.ceil(cy) + 2 };
  const given = `Von einem Dreieck ABC sind α = ${alpha}° und die Seite b = ${b} cm (von A nach C) bekannt. Die Seite a von C nach B ist noch offen: B liegt auf einem Bogen um C.`;
  const lo = Math.ceil((bs + 0.3) * 2) / 2, hi = Math.floor((b - 0.3) * 2) / 2;
  const opts: number[] = [];
  for (let v = lo; v <= hi + 1e-9; v += 0.5) opts.push(cl(v));
  const a = pick(rng, opts);
  const beta1 = asinD(bs / a), beta2 = 180 - beta1;
  const cAt = (x: number) => [b * cosD(alpha) - Math.sqrt(sq(x) - sq(bs)), b * cosD(alpha) + Math.sqrt(sq(x) - sq(bs))];
  const steps: Step[] = [];
  // richtig sind genau die Reglerwerte zwischen Abstand und b; das Raster geht durch die Mitte des Bereichs
  const mid = cl((bs + b) / 2, 4);
  const twoRange = { answer: mid, tolerance: cl((b - bs) / 2 - 0.001, 4), min: cl(mid - Math.floor((mid - 1) * 10) / 10, 4), low: "Der Bogen schneidet die Grundlinie noch nicht zweimal. Mach a länger.", high: "Der zweite Schnittpunkt liegt nicht mehr rechts von A. Mach a kürzer." };
  const sinusWl = (x: number) => wl("Sinussatz", "Seite und gegenüberliegender Winkel stehen im gleichen Verhältnis.", `sin(β) = ${b} · sin(${alpha}°) : ${fd(x)} ≈ ${fd(rd(bs / x, 4))}`);

  if (level === 1) {
    steps.push(stepW(
      `${given} Stelle a so ein, dass zwei verschiedene Dreiecke entstehen. B muss rechts von A auf der Grundlinie liegen.`,
      [konstruktion(k, { slider: twoRange })],
      "Zähle, wie oft der Bogen die Grundlinie rechts von A schneidet.",
      "Der Bogen schneidet die Grundlinie zweimal, wenn a größer als der Abstand von C zur Grundlinie und kleiner als b ist.",
      [wl("Zwei Schnittpunkte", "Der Bogen muss die Grundlinie zweimal rechts von A treffen. Zu kurz trifft er gar nicht, zu lang liegt ein Punkt links von A.")],
    ));
    steps.push(stepW(
      `Jetzt ist a = ${fd(a)} cm. Berechne die beiden möglichen Winkel β bei B (gegenüber von b). Runde auf Zehntel.`,
      [konstruktion(k, { a }), text("spitzer Winkel β ≈ ", num(beta1, { round: 1, width: 5, unit: "°" })), text("stumpfer Winkel β ≈ ", num(beta2, { round: 1, roundSlack: 1, width: 5, unit: "°", mistakes: [{ value: -beta1, message: "Ein Winkel im Dreieck ist nicht negativ." }] }))],
      "Der Sinussatz liefert zuerst den spitzen Winkel. Wie sind im Bild die Dreiecke mit B₁ und B₂ verwandt?",
      `β ≈ ${r1(beta1)}° oder β ≈ ${r1(beta2)}°.`,
      [sinusWl(a), wl("Spitzer Winkel", "Umkehrfunktion sin⁻¹.", `β ≈ ${r1(beta1)}°`), wl("Stumpfer Winkel", "Das Dreieck B₁ C B₂ ist gleichschenklig. Der andere Winkel ergänzt den ersten zu 180°.", `180° − ${r1(beta1)}° = ${r1(beta2)}°`)],
    ));
  } else if (level === 2) {
    // Regler so starten, dass die Höhe genau auf dem Raster liegt: nur dieser Wert berührt
    const tMin = cl(cy - Math.floor((cy - 1) * 10) / 10, 4);
    steps.push(stepW(
      `${given} Stelle a so ein, dass es genau ein Dreieck gibt und a kürzer als b ist.`,
      [konstruktion(k, { slider: { answer: cy, tolerance: 0.02, min: tMin, low: "Der Bogen erreicht die Grundlinie nicht. Mach a länger.", high: "Der Bogen schneidet die Grundlinie zweimal. Mach a kürzer." } })],
      "Wann trifft ein Bogen eine Gerade genau einmal?",
      `Der Bogen berührt die Grundlinie nur, wenn a so lang ist wie der Abstand von C.`,
      [wl("Berühren", "Ein Bogen, der die Gerade nur berührt, hat genau einen gemeinsamen Punkt. Dort steht a senkrecht auf der Grundlinie.")],
    ));
    steps.push(stepW(
      "Berechne diesen Wert für a genau. Runde auf Hundertstel.",
      [text("a ≈ ", num(bs, { round: 2, width: 5, unit: "cm", mistakes: [{ value: b * cosD(alpha), message: "Das ist die Strecke entlang der Grundlinie. Gesucht ist der senkrechte Abstand." }] }))],
      "Beim Berühren entsteht ein rechtwinkliges Dreieck. Welche Seite ist die Hypotenuse?",
      `a = ${b} cm · sin(${alpha}°) ≈ ${r2(bs)} cm.`,
      [wl("Rechtwinkliges Dreieck", "b ist die Hypotenuse, a liegt α gegenüber.", `a = ${b} cm · sin(${alpha}°) ≈ ${r2(bs)} cm`)],
    ));
    steps.push(stepW(
      "Für welche Längen a gibt es genau zwei Dreiecke? Gib die Grenzen an. Runde auf Hundertstel.",
      [text("a liegt zwischen ", num(bs, { round: 2, width: 5, unit: "cm" }), " und ", num(b, { width: 3, unit: "cm", mistakes: [{ value: b + 3, message: "Ist a länger als b, liegt ein Schnittpunkt links von A." }] }), ".")],
      "Bei welcher Länge von a rutscht ein Schnittpunkt genau auf A?",
      `Zwischen ${r2(bs)} cm und ${b} cm.`,
      [wl("Untere Grenze", "Unter diesem Wert erreicht der Bogen die Grundlinie nicht.", `${b} cm · sin(${alpha}°) ≈ ${r2(bs)} cm`), wl("Obere Grenze", "Bei a = b fällt B₁ auf A. Ab dann bleibt nur ein Dreieck.", `a = ${b} cm`)],
    ));
    const longer = b + pick(rng, [1, 2, 3]);
    steps.push(stepW(
      `Und bei a = ${longer} cm? Berechne den Winkel β. Runde auf Zehntel.`,
      [text("β ≈ ", num(asinD(bs / longer), { round: 1, width: 5, unit: "°", mistakes: [{ value: 180 - asinD(bs / longer), message: "Der stumpfe Winkel passt nicht: Mit α zusammen wäre er über 180°." }] }))],
      "Rechne mit dem Sinussatz. Passt der zweite Winkel noch in ein Dreieck?",
      `β ≈ ${r1(asinD(bs / longer))}°, ein zweites Dreieck gibt es nicht.`,
      [sinusWl(longer), wl("Nur ein Winkel", "Der stumpfe Winkel wäre mit α zusammen größer als 180°.", `${alpha}° + ${r1(180 - asinD(bs / longer))}° > 180°`)],
    ));
  } else {
    const others = opts.filter((v) => v !== a);
    const a2 = others.length ? pick(rng, others) : cl(a - 0.25);
    const [c1, c2] = cAt(a);
    const [d1, d2] = cAt(a2);
    const sum = 2 * b * cosD(alpha);
    const cStep = (x: number, p: number, q: number, intro: string): Step => stepW(
      `${intro} Berechne die beiden Seiten c (von A bis B₁ und von A bis B₂). Runde auf Zehntel.`,
      [konstruktion(k, { a: x }), text("c₁ ≈ ", num(p, { round: 1, roundSlack: 1, width: 5, unit: "cm" })), text("c₂ ≈ ", num(q, { round: 1, roundSlack: 1, width: 5, unit: "cm" }))],
      "Berechne erst β, dann den dritten Winkel, dann mit dem Sinussatz c. Oder fälle das Lot von C auf die Grundlinie.",
      `c₁ ≈ ${r1(p)} cm, c₂ ≈ ${r1(q)} cm.`,
      [sinusWl(x), wl("Lot von C", "Der Fußpunkt F teilt die Grundlinie. Die Strecke AF ist b · cos(α), von F bis B geht es nach Pythagoras.", `AF = ${b} · cos(${alpha}°) ≈ ${r2(b * cosD(alpha))} cm`, `FB = √(${fd(x)}² − ${r2(bs)}²) ≈ ${r2(Math.sqrt(sq(x) - sq(bs)))} cm`), wl("Beide Seiten", "Einmal abziehen, einmal dazuzählen.", `c₁ ≈ ${r1(p)} cm`, `c₂ ≈ ${r1(q)} cm`)],
    );
    steps.push(vermute(`${given} Es gibt zwei Dreiecke mit den Seiten c₁ und c₂. Was passiert mit der Summe c₁ + c₂, wenn man a länger macht (aber kürzer als b)?`, ["Sie wird größer", "Sie bleibt gleich", "Sie wird kleiner"], 1, [konstruktion(k, { a })]));
    steps.push(cStep(a, c1, c2, `Zuerst ist a = ${fd(a)} cm.`));
    steps.push(cStep(a2, d1, d2, `Nun ist a = ${fd(a2)} cm.`));
    steps.push(stepW(
      "Addiere beide Male c₁ und c₂ und entdecke das Muster. Welchen Wert hat c₁ + c₂ für jedes a mit zwei Dreiecken? Runde auf Zehntel.",
      [text("c₁ + c₂ ≈ ", num(sum, { round: 1, roundSlack: 2, width: 5, unit: "cm", mistakes: [{ value: b, message: "Prüfe deine beiden Summen. Sie sind nicht so groß wie b." }, { value: b * cosD(alpha), message: "Das ist die halbe Summe, nämlich die Strecke bis zum Lotfußpunkt." }] }))],
      "Vergleiche die beiden Summen. Wo liegt der Fußpunkt des Lots von C zwischen B₁ und B₂?",
      `c₁ + c₂ = 2 · ${b} cm · cos(${alpha}°) ≈ ${r1(sum)} cm.`,
      [wl("Muster", "B₁ liegt so weit links vom Lotfußpunkt wie B₂ rechts davon. Beim Addieren hebt sich das auf.", `c₁ + c₂ = 2 · ${b} cm · cos(${alpha}°) ≈ ${r1(sum)} cm`)],
    ));
    const right = "B₁ und B₂ liegen gleich weit links und rechts vom Lotfußpunkt.";
    const wr: [string, string][] = [
      ["c₁ und c₂ sind immer gleich lang, also ist die Summe 2 · c₁.", "Deine berechneten c₁ und c₂ sind verschieden."],
      ["Die Summe hängt nur vom Radius a ab, und der bleibt gleich.", "a wurde geändert, die Summe trotzdem nicht."],
      ["Die Summe ist stets doppelt so lang wie die bekannte Seite b.", "Vergleiche deine Summe mit 2 · b."],
    ];
    steps.push(stepW(
      "Warum bleibt die Summe gleich? Welche Begründung stimmt?",
      [konstruktion(k, { a }), choiceM(rng, right, wr.map(([o]) => o), (option) => wr.find(([o]) => o === option)?.[1] ?? "", 4)],
      "Zeichne in Gedanken das Lot von C auf die Grundlinie. Wo liegen B₁ und B₂ davon aus?",
      right,
      [wl("Symmetrie", "Das Dreieck B₁ C B₂ ist gleichschenklig, denn beide Schenkel sind a. Das Lot halbiert seine Grundseite.", right)],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-trig-gitter: Winkel auf dem Kästchengitter bauen

interface Gitter { cols: number; rows: number; A: Pt; B: Pt; C: Pt; C2: Pt; wrong: Pt[] }

/** Punkte in Rechenkoordinaten (y nach oben) auf ein Gitter mit Rand 1 legen (y nach unten) */
function lege(B: Pt, C: Pt, C2: Pt, wrong: Pt[], mirror: boolean, pad = 1): Gitter {
  const sx = mirror ? -1 : 1;
  const all: Pt[] = [[0, 0], B, C, C2].map(([x, y]) => [sx * x, y] as Pt);
  const minX = Math.min(...all.map((p) => p[0])) - pad, maxX = Math.max(...all.map((p) => p[0])) + 1;
  const minY = Math.min(...all.map((p) => p[1])) - 1, maxY = Math.max(...all.map((p) => p[1])) + 1;
  const to = ([x, y]: Pt): Pt => [sx * x - minX, maxY - y];
  const cols = maxX - minX, rows = maxY - minY;
  return { cols, rows, A: to([0, 0]), B: to(B), C: to(C), C2: to(C2), wrong: wrong.map(to).filter(([x, y]) => x >= 0 && x <= cols && y >= 0 && y <= rows) };
}

const gitterBild = (g: Gitter, place: boolean, both: boolean, base = false, msg = ""): Content => ({
  t: "grid", cols: g.cols, rows: g.rows,
  lines: [{ from: g.A, to: g.B }, ...(base ? [{ from: g.A, to: [g.B[0] < g.A[0] ? 0 : g.cols, g.A[1]] as Pt, dashed: true }] : [])],
  points: [{ at: g.A, label: "A" }, { at: g.B, label: "B" }],
  ...(place ? { place: [{ gap: "gridpoint" as const, label: "C", answer: g.C, ...(both ? { accept: [g.C2] } : {}), mistakes: g.wrong.filter((p) => String(p) !== String(g.C) && (!both || String(p) !== String(g.C2))).map((at) => ({ at, message: msg })) }] } : {
    polygons: [{ points: [g.A, g.B, g.C] }],
  }),
});

function gitterTrig(level: Level, rng: Rng) {
  const steps: Step[] = [];
  const mirror = rng() < 0.5;
  const turn = (v: Pt): Pt => [-v[1], v[0]];
  const add = (p: Pt, q: Pt, k = 1): Pt => [p[0] + k * q[0], p[1] + k * q[1]];
  if (level < 3) {
    const specs: { n: number; d: number; ab: Pt }[] = level === 1
      ? [{ n: 1, d: 2, ab: [4, 2] }, { n: 1, d: 2, ab: [2, 4] }, { n: 2, d: 1, ab: [2, 1] }, { n: 2, d: 1, ab: [3, 1] }, { n: 1, d: 3, ab: [3, 6] }, { n: 3, d: 2, ab: [4, 2] }, { n: 1, d: 2, ab: [6, 2] }, { n: 1, d: 2, ab: [4, 6] }, { n: 2, d: 1, ab: [3, 2] }, { n: 3, d: 1, ab: [2, 1] }, { n: 1, d: 3, ab: [6, 3] }]
      : [{ n: 2, d: 3, ab: [6, 3] }, { n: 3, d: 4, ab: [4, 4] }, { n: 3, d: 4, ab: [8, 4] }, { n: 2, d: 5, ab: [5, 5] }, { n: 3, d: 2, ab: [2, 4] }, { n: 4, d: 3, ab: [3, 6] }, { n: 2, d: 3, ab: [3, 6] }, { n: 3, d: 4, ab: [4, 8] }, { n: 4, d: 3, ab: [6, 3] }, { n: 3, d: 2, ab: [4, 4] }, { n: 3, d: 2, ab: [6, 2] }];
    const s = pick(rng, specs);
    const q = s.n / s.d;
    const AB = s.ab;
    const bc: Pt = [(turn(AB)[0] * s.n) / s.d, (turn(AB)[1] * s.n) / s.d];
    const inv: Pt = [turn(AB)[0] / q, turn(AB)[1] / q];
    const wrong = Number.isInteger(inv[0]) && Number.isInteger(inv[1]) ? [add(AB, inv), add(AB, inv, -1)] : [];
    const g = lege(AB, add(AB, bc), add(AB, bc, -1), wrong, mirror);
    const tanText = `tan(α) = ${s.d === 1 ? s.n : `${s.n} : ${s.d}`}`;
    const AB2 = sq(AB[0]) + sq(AB[1]);
    steps.push(stepW(
      `Die Strecke AB liegt schräg auf dem Gitter. Setze C so, dass das Dreieck ABC bei B einen rechten Winkel hat und bei A gilt ${tanText}.`,
      [gitterBild(g, true, true, false, "Hier ist das Verhältnis der Katheten vertauscht. Welche liegt α gegenüber?")],
      "Wie kommst du auf dem Gitter von A nach B? Ein rechter Winkel entsteht, wenn du diesen Weg um 90° drehst.",
      `BC steht senkrecht auf AB und ist ${s.d === 1 ? `${s.n}-mal` : `${s.n}/${s.d}-mal`} so lang.`,
      [wl("Weg nach B", "Zähle von A nach B die Kästchen waagerecht und senkrecht.", `${Math.abs(AB[0])} waagerecht und ${Math.abs(AB[1])} senkrecht`), wl("Drehen und strecken", `Drehe den Weg um 90°: aus waagerecht wird senkrecht. Nimm dann ${s.n}/${s.d} davon.`, `von B aus ${Math.abs(bc[0])} waagerecht und ${Math.abs(bc[1])} senkrecht`)],
    ));
    steps[0].hintMore = ["Von A nach B gehst du eine Anzahl Kästchen nach rechts oder links und nach oben. Beim Drehen um 90° tauschst du die beiden Zahlen.", `Der zweite Weg ist ${s.n}/${s.d} so lang wie AB. Teile beide Zahlen durch ${s.d} und nimm sie mit ${s.n} mal.`];
    const alpha = atanD(q);
    steps.push(stepW(
      "Wie groß ist α? Runde auf Zehntel.",
      [gitterBild(g, false, false), text("α ≈ ", num(alpha, { round: 1, width: 5, unit: "°", mistakes: [{ value: atanD(1 / q), message: "Das ist der andere spitze Winkel. Welche Kathete liegt α gegenüber?" }] }))],
      "Du kennst das Verhältnis der Katheten. Welche Umkehrfunktion passt?",
      `α = tan⁻¹(${fd(rd(q, 4))}) ≈ ${r1(alpha)}°.`,
      [wl("Umkehrfunktion", "Der Tangens ist Gegenkathete durch Ankathete. Die Drehung des Dreiecks ändert daran nichts.", `α = tan⁻¹(${fd(rd(q, 4))}) ≈ ${r1(alpha)}°`)],
    ));
    if (level === 1) {
      const area = (q * AB2) / 2;
      steps.push(stepW(
        "Ohne eine einzige Länge zu messen: Wie viele Kästchen groß ist die Fläche des Dreiecks ABC?",
        [gitterBild(g, false, false), text("A = ", num(area, { width: 4, decimal: true, mistakes: [{ value: q * AB2, message: "Vom Rechteck aus den Katheten ist das Dreieck nur die Hälfte." }] }), " Kästchen")],
        "Die Katheten sind AB und BC. Wie lang ist AB im Quadrat?",
        `AB² = ${AB2}, also ist die Fläche ${fd(area)} Kästchen.`,
        [wl("AB²", "Satz des Pythagoras auf dem Gitter.", `AB² = ${Math.abs(AB[0])}² + ${Math.abs(AB[1])}² = ${AB2}`), wl("Fläche", `BC ist ${s.n}/${s.d} mal AB.`, `${fd(AB2)} · ${s.n} : ${s.d} : 2 = ${fd(area)}`)],
      ));
    } else {
      const sinv = q / Math.sqrt(1 + q * q);
      steps.push(stepW(
        "Wie groß ist sin(α) in diesem Dreieck? Runde auf Hundertstel.",
        [gitterBild(g, false, false), text("sin(α) ≈ ", num(sinv, { round: 2, width: 5, mistakes: [{ value: q, message: "Das ist der Tangens. Beim Sinus teilst du durch die Hypotenuse AC." }] }))],
        "Die Hypotenuse ist AC. Wie bekommst du ihre Länge aus den beiden Katheten?",
        `sin(α) ≈ ${r2(sinv)}.`,
        [wl("Kästchen zählen", "Nimm das Verhältnis der Katheten als Längen.", `√(${s.n}² + ${s.d}²) = √${s.n * s.n + s.d * s.d}`), wl("Sinus", "Gegenkathete durch Hypotenuse.", `sin(α) = ${s.n} : √${s.n * s.n + s.d * s.d} ≈ ${r2(sinv)}`)],
      ));
    }
  } else {
    const specs: { a: [number, number]; b: [number, number]; ab: Pt }[] = [
      { a: [1, 2], b: [1, 3], ab: [6, 3] }, { a: [1, 3], b: [1, 2], ab: [6, 2] }, { a: [2, 3], b: [1, 5], ab: [15, 10] }, { a: [1, 5], b: [2, 3], ab: [15, 3] }, { a: [1, 2], b: [1, 3], ab: [12, 6] }, { a: [1, 3], b: [1, 2], ab: [12, 4] },
    ];
    const s = pick(rng, specs);
    const AB = s.ab;
    const bc: Pt = [(turn(AB)[0] * s.b[0]) / s.b[1], (turn(AB)[1] * s.b[0]) / s.b[1]];
    const g = lege(AB, add(AB, bc), add(AB, bc), [add(AB, bc, -1)], mirror, pick(rng, [1, 2]));
    const fr = ([n, d]: [number, number]) => `${n} : ${d}`;
    const alpha = atanD(s.a[0] / s.a[1]), beta = atanD(s.b[0] / s.b[1]);
    steps.push(vermute(`α und β sind spitze Winkel mit tan(α) = ${fr(s.a)} und tan(β) = ${fr(s.b)}. Was vermutest du für α + β?`, ["etwas unter 45°", "genau 45°", "etwas über 45°", "man kann es nicht wissen"], 1));
    steps.push(stepW(
      `AB bildet mit der gestrichelten Linie den Winkel α. Lege β oben darauf. Setze C so, dass bei B ein rechter Winkel ist, bei A zwischen AB und AC der Winkel β liegt und C über AB liegt.`,
      [gitterBild(g, true, false, true, "C liegt auf der falschen Seite. β soll zu α dazukommen.")],
      "tan(β) sagt dir, wie lang BC im Vergleich zu AB ist. Und BC steht senkrecht auf AB.",
      `BC ist ${s.b[0]}/${s.b[1]} so lang wie AB und steht senkrecht darauf.`,
      [wl("Länge", "Im Dreieck ABC ist BC die Gegenkathete zu β.", `BC : AB = ${fr(s.b)}`), wl("Drehen", "Drehe den Weg von A nach B um 90° und nimm den passenden Anteil.")],
    ));
    steps[1].hintMore = ["Zähle von A nach B die Kästchen waagerecht und senkrecht. Beim Drehen um 90° tauschen die Zahlen den Platz.", `Teile beide Zahlen durch ${s.b[1]} und nimm sie mit ${s.b[0]} mal.`];
    const right = "AC läuft durch die Kästchenecken diagonal, gleich weit waagerecht wie senkrecht.";
    const wr: [string, string][] = [
      ["Die beiden Dreiecke sind gleich groß, deshalb halbiert AB den Winkel.", "Die Dreiecke sind nicht gleich groß, und AB halbiert den Winkel nicht."],
      ["Die Winkel kann man addieren, indem man die beiden Tangenswerte addiert.", "Prüfe mit dem Taschenrechner, welcher Winkel zur Summe der Tangenswerte gehört."],
      ["AC ist genauso lang wie AB, deshalb sind beide Winkel zusammen 45°.", "AC ist die Hypotenuse, also länger als AB."],
    ];
    steps.push(stepW(
      "Schau auf die Strecke AC und die gestrichelte Linie. Wie groß ist α + β, und woran sieht man das?",
      [gitterBild(g, false, false, true), text("α + β = ", num(45, { width: 3, unit: "°" })), choiceM(rng, right, wr.map(([o]) => o), (option) => wr.find(([o]) => o === option)?.[1] ?? "", 4)],
      "Zähle von A nach C, wie weit es waagerecht und wie weit senkrecht geht.",
      `α + β = 45°, denn AC ist eine Diagonale.`,
      [wl("Von A nach C", "Von A nach C geht es genauso viele Kästchen zur Seite wie nach oben."), wl("Winkel", "Eine Diagonale bildet mit der Grundlinie 45°.", "α + β = 45°"), wl("Probe mit dem Taschenrechner", "Beide Winkel einzeln.", `${r2(alpha)}° + ${r2(beta)}° = 45°`)],
    ));
  }
  return { steps };
}

export const knobelK9TrigBlocks: BlockDef[] = [
  blk("knobel-trig-steigung", steigung),
  blk("knobel-trig-aussagen", aussagen),
  blk("knobel-trig-turm", turm),
  blk("knobel-trig-sinus", sinus),
  blk("knobel-trig-gitter", gitterTrig),
].map(withRows);
