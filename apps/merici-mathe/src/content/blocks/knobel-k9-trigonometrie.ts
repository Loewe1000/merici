// Klasse 9 · Kapitel 5 · Streifzug „Knobeln und Spielen“ (fakultativ, Förderung): Knobelaufgaben zur Trigonometrie.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Offene Antworten (mehrere richtige Dreiecke) prüft das Lösungsmengen-Feld mit
// Bedingung; Begründungen sind eine Auswahl mit eigener Rückmeldung je falscher Option. Winkel im Gradmaß (Taschenrechner).

import type { BlockDef, Content, Level, Pt, Rng, Step, WorkedLine } from "../types";
import { blk, cl, fd, num, pick, randInt, rd, sel, shuffle, stepW, text } from "./util-k9-k1";
import { withRows } from "./knobel-k9-util";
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

function steigung(level: Level, rng: Rng) {
  const steps: Step[] = [];
  if (level < 3) {
    const p = level === 1 ? pick(rng, [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 25, 28]) : pick(rng, [30, 35, 40, 45, 50, 60, 70, 75, 80, 90]);
    const alpha = atanD(p / 100);
    const ctx = pick(rng, ["Ein Verkehrsschild zeigt eine Steigung von", "Ein Schild am Radweg zeigt eine Steigung von", "Eine Bergstraße hat laut Schild eine Steigung von"]);
    steps.push(stepW(
      `${ctx} ${p} %. Das heißt: Auf 100 m waagerechter Strecke steigt der Weg um ${p} m. Welchen Winkel α hat der Weg zur Waagerechten? Runde auf Zehntel.`,
      [text("α ≈ ", num(alpha, { round: 1, width: 5, unit: "°", mistakes: [{ value: p, message: "Die Zahl auf dem Schild ist keine Gradzahl. Sie gibt das Verhältnis Höhe zu waagerechter Strecke an." }, { value: asinD(p / 100), message: "Hier ist die waagerechte Strecke gegeben, nicht die Länge der Straße. Welche Winkelfunktion verbindet die zwei Katheten?" }] }))],
      `Im Steigungsdreieck sind Höhe und waagerechte Strecke die Katheten. Welche Winkelfunktion verbindet sie, und wie lautet ihre Umkehrung?`,
      `tan(α) = ${fd(p / 100)}, also α = tan⁻¹(${fd(p / 100)}) ≈ ${r1(alpha)}°.`,
      [
        wl("Steigungsdreieck", `Auf 100 m waagerecht steigt die Straße um ${p} m. Beide sind Katheten, α liegt zwischen der Waagerechten und der Straße.`, `tan(α) = Gegenkathete : Ankathete = ${p} m : 100 m = ${fd(p / 100)}`),
        wl("Winkel bestimmen", "Mit der Umkehrfunktion tan⁻¹ des Taschenrechners (Gradmaß).", `α = tan⁻¹(${fd(p / 100)}) ≈ ${r1(alpha)}°`),
      ],
    ));
    steps[0].hintRetry = `Rechne ${p} : 100. Welche Taste am Taschenrechner liefert zu diesem tan-Wert den Winkel?`;
    if (level === 1) {
      const q = pick(rng, [25, 50, 75, 100, 100, 150]);
      const aq = atanD(q / 100);
      steps.push(stepW(
        `Ein anderes Schild zeigt ${q} %. Welchen Winkel hat diese Straße zur Waagerechten? Runde auf Zehntel.`,
        [text("α ≈ ", num(aq, { round: 1, width: 5, unit: "°", mistakes: [{ value: 90, message: "Bei einer senkrechten Straße gäbe es keine waagerechte Strecke. Rechne mit tan(α) = Höhe : waagerechte Strecke." }, { value: q, message: "Die Prozentzahl ist keine Gradzahl. Prozent und Grad sind verschiedene Maße." }] }))],
        `Auf 100 m waagerecht steigt die Straße um ${q} m. Wie groß ist tan(α)?`,
        `α = tan⁻¹(${fd(q / 100)}) ≈ ${r1(aq)}°.`,
        [wl("Steigungsdreieck", `Auf 100 m waagerecht steigt die Straße um ${q} m.`, `tan(α) = ${q} m : 100 m = ${fd(q / 100)}`, `α = tan⁻¹(${fd(q / 100)}) ≈ ${r1(aq)}°`)],
      ));
    } else {
      const q = pick(rng, [40, 60, 80, 100, 150, 200, 300]);
      const words = shuffle(rng, ["steiler als 45°", "genau 45°", "flacher als 45°"]);
      const ans = q > 100 ? "steiler als 45°" : q === 100 ? "genau 45°" : "flacher als 45°";
      steps.push(stepW(
        `Ein Schild zeigt eine Steigung von ${q} %. Ist die Straße steiler oder flacher als 45°?`,
        [text("Die Straße ist ", sel(words, words.indexOf(ans), Object.fromEntries(words.map((_o, i) => [i, "Welche Steigung in Prozent gehört zu 45°? Vergleiche damit."]).filter((_, i) => i !== words.indexOf(ans)))), ".")],
        "Welche Steigung in Prozent gehört zu 45°? Auf 100 m waagerecht steigt die Straße dann um wie viele Meter?",
        `Bei 45° sind Höhe und waagerechte Strecke gleich lang, also 100 %. ${q} % ist ${ans}.`,
        [wl("45° als Prozent", "Bei 45° sind Höhe und waagerechte Strecke gleich lang.", "tan(45°) = 1, also 100 %"), wl("Vergleich", `${q} % ist ${q > 100 ? "mehr als" : q === 100 ? "genau" : "weniger als"} 100 %. Die Straße ist ${ans}.`)],
      ));
    }
  } else {
    // Winkel/Länge der Straße → Prozent
    const sinv = pick(rng, [0.2, 0.25, 0.3, 0.35, 0.4]);
    const L = pick(rng, [500, 800, 1000, 1200]);
    const hh = L * sinv;
    const alpha = asinD(sinv);
    const pct = tanD(alpha) * 100;
    steps.push(stepW(
      `Eine Straße ist ${fd(L)} m lang und steigt dabei um ${fd(hh)} m. Welchen Winkel α hat sie zur Waagerechten? Runde auf Zehntel.`,
      [text("α ≈ ", num(alpha, { round: 1, width: 5, unit: "°", mistakes: [{ value: atanD(hh / L), message: "Die Länge der Straße ist die schräge Seite, also die Hypotenuse. Nicht die waagerechte Strecke." }] }))],
      `Die Länge der Straße ist die Hypotenuse, die Höhe ist die Gegenkathete. Welche Winkelfunktion verbindet beide?`,
      `sin(α) = ${fd(hh)} : ${fd(L)} = ${fd(sinv)}, also α ≈ ${r1(alpha)}°.`,
      [wl("Dreieck", "Die Straße ist die Hypotenuse, die Höhe die Gegenkathete.", `sin(α) = ${fd(hh)} : ${fd(L)} = ${fd(sinv)}`), wl("Winkel", "Umkehrfunktion sin⁻¹ des Taschenrechners.", `α = sin⁻¹(${fd(sinv)}) ≈ ${r1(alpha)}°`)],
    ));
    steps.push(stepW(
      "Auf einem Schild steht die Steigung in Prozent. Welche Steigung ergibt sich? Runde auf Zehntel.",
      [text("Steigung ≈ ", num(pct, { round: 1, roundSlack: 1, width: 5, unit: "%", mistakes: [{ value: sinv * 100, message: "Das wäre Höhe geteilt durch die Länge der Straße. Die Steigung teilt die Höhe durch die waagerechte Strecke." }] }))],
      "Die Steigung in Prozent ist tan(α) · 100. Berechne tan(α) mit dem Winkel aus Schritt 1 oder direkt aus Höhe und waagerechter Strecke.",
      `tan(α) = tan(${r1(alpha)}°) ≈ ${fd(rd(tanD(alpha), 3))}, also ca. ${r1(pct)} %.`,
      [wl("Tangens", "Steigung in Prozent ist tan(α), mal 100.", `tan(${r1(alpha)}°) ≈ ${fd(rd(tanD(alpha), 3))}`), wl("Prozent", "Mal 100 ergibt die Prozentangabe.", `${fd(rd(tanD(alpha), 3))} · 100 % ≈ ${r1(pct)} %`)],
    ));
    steps[1].hintRetry = `Rechne tan(${r1(alpha)}°) mit dem Taschenrechner. Mit welcher Zahl rechnest du es in Prozent um?`;
    const right = "Man teilt durch die waagerechte Strecke, und die ist kürzer als die Straße.";
    const wrongs: [string, string][] = [
      ["Die waagerechte Strecke ist so lang wie die Straße.", `Prüfe: Die waagerechte Strecke ist √(${fd(L)}² − ${fd(hh)}²) ≈ ${fd(rd(Math.sqrt(sq(L) - sq(hh)), 1))} m, kürzer als ${fd(L)} m.`],
      ["Prozent und Grad sind dasselbe, nur anders geschrieben.", `Prüfe: ${r1(alpha)}° und ${r1(pct)} % sind verschiedene Zahlen. Prozent bezieht sich auf das Verhältnis der Katheten.`],
      [`Man teilt durch die Straße, weil Prozent sich immer auf die längste Seite im Dreieck beziehen, also sind ${fd(sinv * 100)} % richtig und die Rechnung mit tan(α) ist falsch.`, "Die Steigung bezieht sich auf die waagerechte Strecke, nicht auf die längste Seite."],
    ];
    steps.push(stepW(
      `Warum ist die Steigung (${r1(pct)} %) nicht einfach ${fd(hh)} : ${fd(L)} = ${fd(sinv * 100)} %? Welche Begründung stimmt?`,
      [choiceM(rng, right, wrongs.map(([o]) => o), (option) => wrongs.find(([o]) => o === option)?.[1] ?? "", 4)],
      "Durch welche Strecke wird bei der Steigung geteilt? Ist sie genauso lang wie die Straße?",
      right,
      [wl("Waagerechte Strecke", `Die waagerechte Strecke ist kürzer als die Straße.`, `√(${fd(L)}² − ${fd(hh)}²) ≈ ${fd(rd(Math.sqrt(sq(L) - sq(hh)), 1))} m`), wl("Steigung", "Höhe geteilt durch waagerechte Strecke ist etwas größer als Höhe geteilt durch die Straßenlänge.", `${fd(hh)} : ${fd(rd(Math.sqrt(sq(L) - sq(hh)), 1))} ≈ ${fd(rd(hh / Math.sqrt(sq(L) - sq(hh)), 3))}`)],
    ));
    const reason = steps[steps.length - 1].content[0] as Extract<Content, { t: "choice" }>;
    reason.keyAs = [{ ...reason, options: reason.options.map((o) => o.replace(/also sind (.*) % richtig und die Rechnung mit tan\(α\) ist falsch\./, "also ist $1 % falsch gerechnet.")) }];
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

function aussagen(level: Level, rng: Rng) {
  const trueKeys = level === 1 ? ["T1", "T2", "T3", "T4"] : level === 2 ? ["T1", "T2", "T3", "T4"] : ["T1", "T2", "T3", "T4", "T5", "T6"];
  const falseKeys = level === 1 ? ["F1", "F2", "F3", "F5"] : level === 2 ? ["F1", "F2", "F3", "F5", "F6", "F7"] : ["F1", "F2", "F3", "F5", "F6", "F7", "F4"];
  const total = level === 1 ? 4 : 6;
  const nTrue = level === 1 ? 2 : pick(rng, [2, 3]);
  let trues = sample(rng, trueKeys, nTrue);
  let falses = sample(rng, falseKeys, total - nTrue);
  if (level === 3 && !trues.some((k) => k === "T5" || k === "T6") && !falses.includes("F4")) { trues = [...trues.slice(1), pick(rng, ["T5", "T6"])]; }
  const tText = trues.map((k) => STATEMENTS[k].text);
  const fText = falses.map((k) => STATEMENTS[k].text);
  const byText = (t: string) => Object.values(STATEMENTS).find((x) => x.text === t)!;
  const steps: Step[] = [];
  steps.push(stepW(
    "Welche dieser Aussagen gelten immer, für jeden Winkel α (und β) zwischen 0° und 90°? Wähle alle aus.",
    [multiChoiceM(rng, tText, fText, (option, isCorrect) => {
      const st = byText(option);
      void st;
      return isCorrect ? "Setze zwei verschiedene Winkel ein und vergleiche beide Seiten. Stimmt die Aussage jedes Mal?" : "Setze einen Winkel wie 30° ein und vergleiche beide Seiten mit dem Taschenrechner. Stimmen sie überein?";
    })],
    "Probiere jede Aussage mit α = 30° (und β = 30°) aus. Stimmt sie schon dort nicht, gilt sie nicht immer.",
    `Immer wahr sind: ${tText.join("; ")}.`,
    [wl("Beispiele ausprobieren", "Setze α = 30° ein und vergleiche beide Seiten mit dem Taschenrechner. Eine Aussage, die dort nicht stimmt, ist widerlegt."),
      wl("Immer wahr", "Diese Aussagen gelten für jeden Winkel:", ...tText), wl("Nicht immer", "Diese Aussagen werden schon durch ein Beispiel widerlegt:", ...fText)],
  ));
  steps[0].hintRetry = "Rechne bei jeder Aussage links und rechts mit α = 30° aus. Sind beide Werte gleich?";

  // Schritt 2: Gegenbeispiel mit Zahlen
  const EXPR: Record<string, [string, string]> = {
    F1: ["sin(2*x*pi/180)", "2*sin(x*pi/180)"], F2: ["sin(x*pi/180)+cos(x*pi/180)", "1"], F3: ["sin(x*pi/180)", "cos(x*pi/180)"],
    F5: ["sin(x*pi/180)/cos(x*pi/180)", "1/sin(x*pi/180)"], F6: ["cos(2*x*pi/180)", "2*cos(x*pi/180)"], F7: ["sin(x*pi/180)*cos(x*pi/180)", "1"],
  };
  const withGap = falses.filter((k) => STATEMENTS[k].lhs && STATEMENTS[k].rhs![0] !== "1");
  let fk = pick(rng, withGap.length ? withGap : (["F1", "F3", "F5", "F6"] as string[]));
  if (level === 3) fk = falses.includes("F3") && rng() < 0.6 ? "F3" : pick(rng, falses.filter((k) => EXPR[k]).length ? falses.filter((k) => EXPR[k]) : ["F1", "F3"]);
  const f = STATEMENTS[fk];
  const a0 = level === 3 ? 30 : pick(rng, [30, 60]);
  const lhsV = f.lhs![1](a0), rhsV = f.rhs![1](a0);
  if (level === 3) {
    steps.push(stepW(
      `Die Aussage „${f.text}“ gilt nicht für alle Winkel. Nenne einen ganzzahligen Winkel α zwischen 1° und 89°, bei dem beide Seiten verschieden sind.`,
      [text("α = ", num(a0, { width: 3, accept: `(${EXPR[fk][0]}) != (${EXPR[fk][1]}) and x >= 1 and x <= 89`, acceptMessage: "Bei diesem Winkel sind beide Seiten gleich (oder der Winkel liegt nicht zwischen 1° und 89°). Probiere einen anderen Winkel.", unit: "°" }))],
      "Wähle einen Winkel, rechne beide Seiten mit dem Taschenrechner (Gradmaß) aus und vergleiche. Stimmen sie überein?",
      `Zum Beispiel α = ${a0}°: links ≈ ${r2(lhsV)}, rechts ≈ ${r2(rhsV)}.`,
      [wl("Winkel ausprobieren", "Rechne bei einem Winkel beide Seiten aus. Sind sie verschieden, ist das ein Gegenbeispiel.", `α = ${a0}°: links ≈ ${r2(lhsV)}`, `α = ${a0}°: rechts ≈ ${r2(rhsV)}`), wl("Folgerung", "Ein einziges solches Gegenbeispiel genügt, um die Aussage zu widerlegen.")],
    ));
  } else {
  steps.push(stepW(
    `Widerlege die Aussage „${f.text}“ mit α = ${a0}°. Berechne beide Seiten mit dem Taschenrechner (Gradmaß). Runde auf Hundertstel.`,
    [text(`Linke Seite = ${f.lhs![0]} ≈ `, num(lhsV, { round: 2, width: 5 })), text(`Rechte Seite = ${f.rhs![0]} ≈ `, num(rhsV, { round: 2, width: 5 }))],
    `Setze α = ${a0}° auf beiden Seiten ein. Stelle den Taschenrechner auf DEG (Gradmaß).`,
    `Links ≈ ${r2(lhsV)}, rechts ≈ ${r2(rhsV)}. Die Seiten sind verschieden, die Aussage gilt also nicht immer.`,
    [wl("Linke Seite", `Setze α = ${a0}° ein.`, `${f.lhs![0].replace(/α/g, `${a0}°`)} ≈ ${r2(lhsV)}`), wl("Rechte Seite", `Setze α = ${a0}° ein.`, `${f.rhs![0].replace(/α/g, `${a0}°`)} ≈ ${r2(rhsV)}`), wl("Folgerung", "Die beiden Werte sind verschieden. Ein einziges solches Gegenbeispiel genügt, um die Aussage zu widerlegen.")],
  ));
  }
  steps[1].hintRetry = level === 3 ? `Probiere zum Beispiel ${a0}° aus und stelle den Taschenrechner auf DEG. Sind beide Seiten verschieden?` : `Tippe zum Beispiel ${f.lhs![0].replace(/α/g, `${a0}°`)} in den Taschenrechner. Steht er auf DEG?`;

  if (level >= 2) {
    // Jemand prüft eine Aussage an einem einzelnen Winkel: Was folgt daraus?
    type Sz = { claim: string; angle: number; calc: string; right: string; wrongs: [string, string][]; way: string };
    const SZ: Sz[] = [
      { claim: "sin(α) = cos(α)", angle: 45, calc: "links und rechts denselben Wert 0,71", right: "Das beweist nichts: Bei 45° stimmt es zufällig, bei 30° nicht.",
        wrongs: [["Damit ist sie bewiesen.", "Ein einzelnes Beispiel kann eine Aussage über alle Winkel nicht beweisen."], ["Damit ist die Aussage bewiesen, weil beide Seiten bei 45° übereinstimmen und 45° ein typischer Winkel ist.", "Ein einzelnes Beispiel kann eine Aussage über alle Winkel nicht beweisen."], ["Damit ist sie widerlegt.", "Dass beide Seiten bei diesem Winkel gleich sind, widerlegt nichts."]],
        way: "Bei 45° sind Sinus und Kosinus gleich. Bei 30° nicht: sin(30°) = 0,5 und cos(30°) ≈ 0,87." },
      { claim: "sin(2 · α) = 2 · sin(α)", angle: 30, calc: "links 0,87 und rechts 1", right: "Damit ist sie widerlegt: Ein Gegenbeispiel genügt.",
        wrongs: [["Damit ist nichts gezeigt.", "Die beiden Seiten sind hier verschieden. Das ist schon ein Gegenbeispiel."], ["Man muss erst weitere Winkel prüfen, bevor man sie widerlegen darf, weil ein Beispiel Zufall sein kann.", "Die beiden Seiten sind hier verschieden. Das ist schon ein Gegenbeispiel."], ["Damit ist sie bewiesen, weil bei 30° eine Seite den Wert 1 hat.", "Ein einzelnes Beispiel kann eine Aussage nicht beweisen, und hier sind die Seiten sogar verschieden."]],
        way: "Bei 30° gilt sin(60°) ≈ 0,87, aber 2 · sin(30°) = 1. Die Seiten sind verschieden." },
      { claim: "(sin(α))² + (cos(α))² = 1", angle: 30, calc: "links und rechts den Wert 1", right: "Das beweist die Aussage nicht: Ein Beispiel prüft nur einen Winkel.",
        wrongs: [["Damit ist sie bewiesen.", "Ein einzelnes Beispiel kann eine Aussage über alle Winkel nicht beweisen."], ["Damit ist sie widerlegt, weil sie zwar bei 30° stimmt, aber nicht bei allen Winkeln gelten muss.", "Dass beide Seiten bei diesem Winkel gleich sind, widerlegt nichts."], ["Sie ist bewiesen, sobald man zwei Winkel geprüft hat.", "Auch zwei Beispiele beweisen nichts, es gibt unendlich viele Winkel."]],
        way: "Bei 30° gilt 0,25 + 0,75 = 1. Das ist ein Beispiel, aber kein Beweis für alle Winkel." },
    ];
    const sz = pick(rng, SZ);
    steps.push(stepW(
      `Jemand behauptet: „${sz.claim} gilt immer.“ Er prüft nur α = ${sz.angle}° und rechnet ${sz.calc} aus. Was folgt daraus?`,
      [choiceM(rng, sz.right, sz.wrongs.map(([o]) => o), (option) => sz.wrongs.find(([o]) => o === option)?.[1] ?? "", 4)],
      "Was behauptet die Aussage, und was zeigt dein einzelnes Beispiel?",
      sz.right,
      [wl("Beispiel prüfen", sz.way)],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-trig-turm: Wie hoch ist der Turm?

function turm(level: Level, rng: Rng) {
  const pairs: [number, number][] = level === 1 ? [[30, 60], [45, 60], [40, 60], [35, 60]] : [[25, 40], [20, 35], [35, 55], [30, 50], [40, 65], [25, 50]];
  const [al, be] = pick(rng, pairs);
  const d = pick(rng, level === 1 ? [20, 25, 30, 40, 50, 60] : [15, 20, 25, 30, 35, 40, 45, 50]);
  const e = level === 3 ? pick(rng, [1.5, 1.6, 1.7, 1.8]) : 0;
  const h = d / (1 / tanD(al) - 1 / tanD(be));
  const total = h + e;
  const steps: Step[] = [];
  const setting = `Du willst die Höhe eines Turms bestimmen. Du kannst nicht bis zum Fuß gehen, weil ein Fluss im Weg ist. Von einem Punkt A aus siehst du die Turmspitze unter dem Höhenwinkel α = ${al}°. Du gehst ${d} m auf den Turm zu und siehst die Spitze von Punkt B aus unter β = ${be}°.${e ? ` Deine Augen sind ${fd(e)} m über dem Boden.` : ""}`;
  const T = (x: number) => `tan(${x}°)`;
  const right = `h : ${T(al)} = h : ${T(be)} + ${d}`;
  const wrongs: [string, string][] = [
    [`h : ${T(al)} + ${d} = h : ${T(be)}`, "Punkt A ist weiter vom Turm entfernt als Punkt B. Deshalb ist die Entfernung von A die größere. Auf welcher Seite steht sie?"],
    [`h · ${T(al)} = h · ${T(be)} + ${d}`, "Die Entfernung zum Turm ist h : tan(Winkel), nicht h · tan(Winkel). Prüfe mit dem Steigungsdreieck: tan(Winkel) = Gegenkathete : Ankathete."],
    [`${T(al)} − ${T(be)} = ${d}`, "Hier fehlt die Höhe h. Die Entfernung zum Turm ist h : tan(Winkel)."],
    [`h : ${T(al)} = (h − ${d}) : ${T(be)}`, "Die Strecke d liegt auf dem Boden, sie wird nicht von der Höhe h abgezogen."],
  ];
  steps.push(stepW(
    `${setting}${e ? " Dabei ist h die Höhe des Turms über deiner Augenhöhe." : " Dabei ist h die Höhe des Turms."} Welche Gleichung stimmt?`,
    [choiceM(rng, right, sample(rng, wrongs, 3).map(([o]) => o), (option) => wrongs.find(([o]) => o === option)?.[1] ?? "", 4)],
    "Die Entfernung zum Turmfuß ist bei A größer als bei B. Wie hängt sie mit h und dem Winkel zusammen? Benutze tan(Winkel) = Gegenkathete : Ankathete.",
    right,
    [wl("Entfernungen", "Im rechtwinkligen Dreieck aus Turmhöhe, Boden und Sichtlinie gilt tan(Winkel) = h : Entfernung. Also ist die Entfernung h : tan(Winkel).", `Entfernung von A gleich h : ${T(al)}`, `Entfernung von B gleich h : ${T(be)}`),
      wl("Gleichung", `A liegt ${d} m weiter vom Turm weg als B.`, right)],
  ));

  steps.push(stepW(
    level === 3
      ? `Löse die Gleichung aus Schritt 1 mit deinen Zahlen nach h. Wie hoch ist der Turm über deiner Augenhöhe? Runde auf Zehntel.`
      : `Löse die Gleichung h : tan(${al}°) = h : tan(${be}°) + ${d} nach h. Wie hoch ist der Turm? Runde auf Zehntel.`,
    [text("h ≈ ", num(h, { round: 1, width: 5, unit: "m", mistakes: [{ value: d, message: "Das ist der Abstand zwischen A und B. Gesucht ist die Höhe des Turms." }] }))],
    "Beide Brüche enthalten h. Wie kannst du h herausziehen (ausklammern), wenn die h-Terme auf einer Seite stehen?",
    `h = ${d} : (1 : tan(${al}°) − 1 : tan(${be}°)) ≈ ${r1(h)} m.`,
    [
      wl("Terme sortieren", "Ziehe h : tan(β) auf die linke Seite.", `h : tan(${al}°) − h : tan(${be}°) = ${d}`),
      wl("h ausklammern", "Klammere h aus.", `h · (1 : tan(${al}°) − 1 : tan(${be}°)) = ${d}`),
      wl("Klammer ausrechnen", "Mit dem Taschenrechner.", `1 : tan(${al}°) − 1 : tan(${be}°) ≈ ${fd(rd(1 / tanD(al) - 1 / tanD(be), 4))}`),
      wl("Teilen", "Teile durch die Klammer.", `h = ${d} : ${fd(rd(1 / tanD(al) - 1 / tanD(be), 4))} ≈ ${r1(h)} m`),
    ],
  ));
  steps[1].hintRetry = `Nach dem Ausklammern steht h · (1 : tan(${al}°) − 1 : tan(${be}°)) = ${d} da. Rechne die Klammer aus. Durch welche Zahl teilst du dann ${d}?`;

  if (level === 3) {
    steps.push(stepW(
      `Deine Augen sind ${fd(e)} m über dem Boden. Wie hoch ist der Turm insgesamt? Runde auf Zehntel.`,
      [text("Turmhöhe ≈ ", num(total, { round: 1, width: 5, unit: "m", mistakes: [{ value: h, message: "Die Höhe h misst von deiner Augenhöhe nach oben. Der Boden liegt noch tiefer." }] }))],
      "Die Höhe h beginnt auf Augenhöhe, nicht am Boden.",
      `${r1(h)} m + ${fd(e)} m ≈ ${r1(total)} m.`,
      [wl("Augenhöhe addieren", "Der Turm reicht von Augenhöhe bis zur Spitze und zusätzlich vom Boden bis zur Augenhöhe.", `${r1(h)} m + ${fd(e)} m ≈ ${r1(total)} m`)],
    ));
  } else {
    const dist = h / tanD(be);
    steps.push(stepW(
      "Wie weit ist Punkt B vom Turmfuß entfernt? Runde auf Zehntel.",
      [text("Entfernung ≈ ", num(dist, { round: 1, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: h / tanD(al), message: "Das ist die Entfernung von A. Gesucht ist die von B." }] }))],
      `Im Dreieck aus Turm, Boden und Sichtlinie von B gilt tan(${be}°) = h : Entfernung. Stelle nach der Entfernung um.`,
      `Entfernung = h : tan(${be}°) ≈ ${r1(dist)} m. Von A aus wären es ${r1(dist + d)} m.`,
      [wl("Entfernung", `Aus tan(${be}°) = h : Entfernung folgt Entfernung = h : tan(${be}°).`, `${r1(h)} m : tan(${be}°) ≈ ${r1(dist)} m`), wl("Kontrolle", `Von A aus sind es ${d} m mehr.`, `${r1(dist)} m + ${d} m = ${r1(dist + d)} m = h : tan(${al}°)`)],
    ));
    steps[steps.length - 1].keyInstruction = "Zur Probe: Wie weit ist Punkt B vom Turmfuß entfernt? Runde auf Zehntel.";
  }
  return { steps };
}

// ===========================================================================
// knobel-trig-sinus: Zwei Dreiecke, eine Angabe

function sinus(level: Level, rng: Rng) {
  const scenario: "zwei" | "eins" | "keins" = level === 1 ? (rng() < 0.6 ? "zwei" : "eins") : level === 2 ? (rng() < 0.6 ? "zwei" : "eins") : pick(rng, ["zwei", "zwei", "eins", "keins"] as const);
  let alpha = 40, a = 5, b = 7;
  for (let i = 0; i < 600; i++) {
    alpha = randInt(rng, 28, 52);
    b = randInt(rng, 7, 14);
    const bs = b * sinD(alpha);
    if (scenario === "zwei") a = Math.round((bs + (b - bs) * (0.35 + rng() * 0.4)) * 2) / 2;
    else if (scenario === "eins") a = b + randInt(rng, 1, 3);
    else a = Math.floor(bs - 0.5);
    const ok = scenario === "zwei" ? a > bs + 0.4 && a < b - 0.6 && a >= 3 : scenario === "eins" ? true : a >= 2 && a < bs - 0.3;
    if (ok) break;
  }
  const beta1 = asinD((b * sinD(alpha)) / a);
  const beta2 = 180 - beta1;
  const gamma1 = 180 - alpha - beta1, gamma2 = 180 - alpha - beta2;
  const c1 = (a * sinD(gamma1)) / sinD(alpha), c2 = (a * sinD(gamma2)) / sinD(alpha);
  const given = `In einem Dreieck sind a = ${fd(a)} cm, b = ${fd(b)} cm und der Winkel α = ${alpha}° gegeben. α liegt der Seite a gegenüber.`;
  const bs = b * sinD(alpha);
  const ORDER = "Dreieck 1 hat den spitzen Winkel β, Dreieck 2 den stumpfen.";
  const steps: Step[] = [];
  const countWords = shuffle(rng, ["kein Dreieck", "genau ein Dreieck", "zwei Dreiecke"]);
  const countAns = scenario === "zwei" ? "zwei Dreiecke" : scenario === "eins" ? "genau ein Dreieck" : "kein Dreieck";
  const again = `Es gilt weiter a = ${fd(a)} cm, b = ${fd(b)} cm und α = ${alpha}°.`;
  const countLong = `${given} Wie viele verschiedene Dreiecke gibt es mit diesen drei Angaben?`;
  const countStep = (repeat = false): Step => ({ ...stepW(
    repeat ? `${again} Wie viele verschiedene Dreiecke gibt es mit diesen drei Angaben?` : countLong,
    [text("Es gibt ", sel(countWords, countWords.indexOf(countAns), Object.fromEntries(countWords.map((w, i) => [i, w === "kein Dreieck" ? "Rechne sin(β) = b · sin(α) : a aus. Ist der Wert größer als 1? Nur dann gäbe es kein Dreieck." : w === "genau ein Dreieck" ? "Zu einem Sinuswert gehören zwei Winkel zwischen 0° und 180°. Passt auch der zweite mit α in ein Dreieck?" : "Zwei Dreiecke gibt es nur, wenn auch der stumpfe Winkel 180° − β mit α zusammen unter 180° bleibt. Prüfe das."]).filter((_, i) => i !== countWords.indexOf(countAns)))), ".")],
    "Rechne sin(β) = b · sin(α) : a aus. Wie viele Winkel zwischen 0° und 180° haben diesen Sinuswert? Passt jeder zu α in ein Dreieck?",
    scenario === "zwei" ? "Es gibt zwei Dreiecke: β₁ spitz und β₂ = 180° − β₁ stumpf. Beide ergeben mit α eine Winkelsumme unter 180°." : scenario === "eins" ? "Es gibt genau ein Dreieck: Der stumpfe Winkel wäre mit α zusammen über 180°." : "Es gibt kein Dreieck: Die Seite a ist zu kurz, sin(β) wäre größer als 1.",
    [wl("Sinus berechnen", "Mit dem Sinussatz.", `sin(β) = ${fd(b)} · sin(${alpha}°) : ${fd(a)} ≈ ${fd(rd(bs / a, 4))}`), wl("Auswerten", scenario === "keins" ? "Der Wert ist größer als 1. Das gibt es nicht, also existiert kein Dreieck." : "Zu diesem Sinuswert gehören ein spitzer und ein stumpfer Winkel. Der stumpfe passt nur, wenn α + β < 180° bleibt.", scenario === "keins" ? "sin(β) > 1" : `β₁ ≈ ${r1(beta1)}°, β₂ ≈ ${r1(beta2)}°`)],
  ), ...(repeat ? { keyInstruction: countLong } : {}) });
  const betaLong = `${given} Berechne mit dem Sinussatz den spitzen Winkel β, der der Seite b gegenüberliegt. Runde auf Zehntel.`;
  const betaStep = (both: boolean, repeat = false): Step => ({ ...stepW(
    both ? `Bestimme die Winkel β beider Dreiecke, die der Seite b gegenüberliegen. ${ORDER} Runde auf Zehntel.` : repeat ? betaLong.replace(given, again) : betaLong,
    both ? [text("β₁ ≈ ", num(beta1, { round: 1, width: 5, unit: "°" })), text("β₂ ≈ ", num(beta2, { round: 1, width: 5, unit: "°", mistakes: [{ value: -beta1, message: "Ein Winkel im Dreieck ist nicht negativ. Der Sinus ist symmetrisch zu 90°." }] }))] : [text("β ≈ ", num(beta1, { round: 1, width: 5, unit: "°", mistakes: [{ value: asinD(a * sinD(alpha) / b), message: "Prüfe die Verhältnisse: sin(β) : b = sin(α) : a. Welche Seite steht bei welchem Winkel?" }] }))],
    "Sinussatz: sin(β) : b = sin(α) : a. Stelle nach sin(β) um und benutze dann die Umkehrfunktion sin⁻¹.",
    both ? `β₁ ≈ ${r1(beta1)}°, β₂ = 180° − β₁ ≈ ${r1(beta2)}°.` : `β ≈ ${r1(beta1)}°.`,
    [wl("Sinussatz", "Seite und gegenüberliegender Winkel stehen im gleichen Verhältnis.", `sin(β) : ${fd(b)} = sin(${alpha}°) : ${fd(a)}`), wl("Nach sin(β) umstellen", "Mit b malnehmen.", `sin(β) = ${fd(b)} · sin(${alpha}°) : ${fd(a)} ≈ ${fd(rd(bs / a, 4))}`), wl("Winkel bestimmen", "Umkehrfunktion sin⁻¹ des Taschenrechners.", both ? `β₁ ≈ ${r1(beta1)}°, β₂ = 180° − β₁ ≈ ${r1(beta2)}°` : `β ≈ ${r1(beta1)}°`)],
  ), ...(repeat && !both ? { keyInstruction: betaLong } : {}) });
  const reasonTwo = (): Step => {
    const right = "sin⁻¹ liefert nur Winkel bis 90°, den zweiten findest du mit 180° minus dem ersten.";
    const wr: [string, string][] = [
      ["Er gibt immer den größeren der beiden Winkel aus.", `Er gibt ${r1(beta1)}° aus, den kleineren der beiden Winkel.`],
      ["Der Sinus ist über 90° negativ, deshalb gibt es keinen zweiten Winkel.", "Der Sinus ist zwischen 0° und 180° nie negativ. Zum Beispiel ist sin(150°) = 0,5, genau wie sin(30°)."],
      ["Es gibt nur ein Dreieck, weil der zweite Winkel zusammen mit α mehr als 180° ergäbe.", `Prüfe: Mit β₂ = ${r1(beta2)}° ist α + β₂ = ${r1(alpha + beta2)}° kleiner als 180°. Das zweite Dreieck existiert.`],
    ];
    return stepW(
      "Warum liefert der Taschenrechner nur einen der beiden Winkel? Welche Begründung stimmt?",
      [choiceM(rng, right, wr.map(([o]) => o), (option) => wr.find(([o]) => o === option)?.[1] ?? "", 4)],
      "Schau, welchen Wertebereich die Umkehrfunktion sin⁻¹ am Taschenrechner hat.",
      right,
      [wl("Umkehrfunktion", "Die Taste sin⁻¹ gibt nur Winkel von −90° bis 90°. Für die Dreieckswinkel kommt der Bereich 0° bis 90° in Frage."), wl("Zweiter Winkel", "Der Sinus ist symmetrisch zu 90°. Es gilt sin(β) gleich sin(180° minus β).", `${r1(beta1)}° und ${r1(beta2)}°`)],
    );
  };
  const reasonOne = (): Step => {
    const right = "Der größeren Seite liegt der größere Winkel gegenüber, ein stumpfes β passt mit α nicht.";
    const wr = [
      "Der Taschenrechner gibt nur einen Winkel aus.",
      "Der Sinus ist über 90° negativ, deshalb gibt es keinen zweiten Winkel.",
      "Es gibt immer zwei Dreiecke, aber das zweite ist nur ein Spiegelbild des ersten Dreiecks, also zählt es nicht.",
    ];
    return stepW(
      "Zu sin(β) gehören zwei Winkel. Warum gibt es hier trotzdem nur ein Dreieck? Welche Begründung stimmt?",
      [choiceM(rng, right, wr, (option) => option.startsWith("Der Taschenrechner")
        ? "Der Taschenrechner gibt immer nur einen der beiden Winkel aus. Das sagt nichts über die Zahl der Dreiecke."
        : option.startsWith("Der Sinus")
          ? "Der Sinus ist zwischen 0° und 180° nie negativ."
          : "Ein Spiegelbild ist kein anderes Dreieck. Prüfe stattdessen die Winkelsumme.", 4)],
      `Berechne α + (180° − β) mit α = ${alpha}° und β ≈ ${r1(beta1)}°. Ist die Summe kleiner als 180°?`,
      right,
      [wl("Winkelsumme prüfen", "Der stumpfe Winkel wäre 180° − β.", `${alpha}° + ${r1(beta2)}° = ${r1(alpha + beta2)}° > 180°`), wl("Folgerung", "Das stumpfe β passt nicht. Es gibt nur das Dreieck mit dem spitzen β.")],
    );
  };
  const gammaStep = (both: boolean): Step => stepW(
    both ? `Bestimme für beide Dreiecke den dritten Winkel γ. ${ORDER} Runde auf Zehntel.` : "Bestimme den dritten Winkel γ. Runde auf Zehntel.",
    both ? [text("γ₁ ≈ ", num(gamma1, { round: 1, roundSlack: 1, width: 5, unit: "°" })), text("γ₂ ≈ ", num(gamma2, { round: 1, roundSlack: 1, width: 5, unit: "°" }))] : [text("γ ≈ ", num(gamma1, { round: 1, roundSlack: 1, width: 5, unit: "°" }))],
    "Die Winkelsumme im Dreieck ist 180°. Rechne mit α und dem jeweiligen β.",
    both ? `γ₁ ≈ ${r1(gamma1)}°, γ₂ ≈ ${r1(gamma2)}°.` : `γ ≈ ${r1(gamma1)}°.`,
    [wl("Winkelsumme", "α + β + γ = 180°.", `γ = 180° − ${alpha}° − ${r1(beta1)}° = ${r1(gamma1)}°`, ...(both ? [`γ = 180° − ${alpha}° − ${r1(beta2)}° = ${r1(gamma2)}°`] : []))],
  );

  if (level === 1) {
    steps.push(betaStep(false), countStep(true));
    if (scenario === "zwei") {
      steps.push(stepW(
        "Bestimme den zweiten möglichen Winkel β zwischen 0° und 180°. Runde auf Zehntel.",
        [text("β ≈ ", num(beta2, { round: 1, width: 5, unit: "°", mistakes: [{ value: -beta1, message: "Ein Winkel im Dreieck ist nicht negativ. Der Sinus ist symmetrisch zu 90°." }] }))],
        "Schau auf den Verlauf des Sinus: Zwei Winkel haben denselben Wert, einer links von 90°, einer rechts davon.",
        `β ≈ 180° − ${r1(beta1)}° = ${r1(beta2)}°.`,
        [wl("Symmetrie des Sinus", "Der Sinus ist symmetrisch zu 90°, deshalb gilt sin(β) gleich sin(180° minus β).", `180° − ${r1(beta1)}° = ${r1(beta2)}°`), wl("Prüfen", `Die Winkelsumme bleibt kleiner als 180°: ${alpha}° + ${r1(beta2)}° = ${r1(alpha + beta2)}°.`)],
      ), reasonTwo());
    } else steps.push(reasonOne());
  } else if (level === 2) {
    steps.push(betaStep(false), countStep(true));
    if (scenario === "zwei") {
      steps.push(stepW(
        "Bestimme den zweiten möglichen Winkel β zwischen 0° und 180°. Runde auf Zehntel.",
        [text("β ≈ ", num(beta2, { round: 1, width: 5, unit: "°" }))],
        "Zwischen 0° und 180° gilt sin(β) gleich sin(180° minus β).",
        `β ≈ ${r1(beta2)}°.`,
        [wl("Symmetrie des Sinus", "Der Sinus ist symmetrisch zu 90°.", `180° − ${r1(beta1)}° = ${r1(beta2)}°`)],
      ), gammaStep(true), reasonTwo());
    } else steps.push(gammaStep(false), reasonOne());
  } else if (scenario === "zwei") {
    steps.push(countStep(), betaStep(true), stepW(
      `Bestimme für beide Dreiecke die dritte Seite c. Sie liegt dem dritten Winkel γ gegenüber. ${ORDER} Runde auf Zehntel.`,
      [text("c₁ ≈ ", num(c1, { round: 1, roundSlack: 1, width: 5, unit: "cm" })), text("c₂ ≈ ", num(c2, { round: 1, roundSlack: 1, width: 5, unit: "cm" }))],
      "Berechne zuerst γ = 180° − α − β. Dann Sinussatz: c : sin(γ) = a : sin(α).",
      `c₁ ≈ ${r1(c1)} cm, c₂ ≈ ${r1(c2)} cm.`,
      [wl("Dritter Winkel", "Die Winkelsumme ist 180°.", `γ₁ = 180° − ${alpha}° − ${r1(beta1)}° = ${r1(gamma1)}°`, `γ₂ = 180° − ${alpha}° − ${r1(beta2)}° = ${r1(gamma2)}°`), wl("Sinussatz für c", "c : sin(γ) = a : sin(α)", `c₁ = ${fd(a)} · sin(${r1(gamma1)}°) : sin(${alpha}°) ≈ ${r1(c1)} cm`, `c₂ = ${fd(a)} · sin(${r1(gamma2)}°) : sin(${alpha}°) ≈ ${r1(c2)} cm`)],
    ), reasonTwo());
    steps[2].hintRetry = `Der dritte Winkel ist 180° − ${alpha}° − β. Welche Gleichung gibt dann c?`;
    const right3 = "Ist a größer oder gleich b, gibt es nur ein Dreieck.";
    steps.push(stepW(
      `Jetzt bleiben b = ${fd(b)} cm und α = ${alpha}° gleich, a wird verändert. Es gilt dabei a > b · sin(α), sodass zu sin(β) zwei Winkel gehören. Wann gibt es trotzdem nur ein Dreieck?`,
      [choiceM(rng, right3, [
        "Ist a größer als b, gibt es immer genau zwei Dreiecke.",
        `Ist a kürzer als ${r1(bs)} cm, gibt es zwei Dreiecke.`,
        "Es gibt immer zwei Dreiecke, solange α kleiner als 90° ist.",
      ], (option) => option.startsWith("Ist a größer als b")
        ? "Wenn a größer als b ist, liegt der größeren Seite der größere Winkel gegenüber, also ist β kleiner als α. Der stumpfe Winkel passt dann nicht mehr."
        : option.startsWith("Ist a kürzer")
          ? `${r1(bs)} cm ist b · sin(α). Ist a kürzer, erreicht die Seite a die Grundlinie nicht, und es gibt gar kein Dreieck.`
          : `Mit a = ${fd(b)} cm (gleich b) gäbe es nur ein Dreieck. Es kommt also auf a an, nicht nur auf α.`, 4)],
      "Vergleiche a mit b. Welcher Winkel liegt der größeren Seite gegenüber? Was folgt für die Winkelsumme?",
      right3,
      [wl("Größere Seite, größerer Winkel", "Ist a ≥ b, dann ist α ≥ β. Der zweite Winkel 180° − β wäre größer als 90° und mit α zusammen über 180°."), wl("Folgerung", "Zwei Dreiecke gibt es nur, wenn b · sin(α) < a < b.")],
    ));
  } else if (scenario === "eins") {
    steps.push(countStep(), betaStep(false, true), stepW(
      "Bestimme die dritte Seite c. Sie liegt dem dritten Winkel γ gegenüber. Runde auf Zehntel.",
      [text("c ≈ ", num(c1, { round: 1, roundSlack: 1, width: 5, unit: "cm" }))],
      "Berechne zuerst γ = 180° − α − β. Dann Sinussatz: c : sin(γ) = a : sin(α).",
      `c ≈ ${r1(c1)} cm.`,
      [wl("Dritter Winkel", "Die Winkelsumme ist 180°.", `γ = 180° − ${alpha}° − ${r1(beta1)}° = ${r1(gamma1)}°`), wl("Sinussatz für c", "c : sin(γ) = a : sin(α)", `c = ${fd(a)} · sin(${r1(gamma1)}°) : sin(${alpha}°) ≈ ${r1(c1)} cm`)],
    ), reasonOne());
  } else {
    steps.push(countStep(), stepW(
      `Berechne b · sin(α), den kleinsten Abstand der Ecke von der gegenüberliegenden Grundlinie. Runde auf Zehntel.`,
      [text("b · sin(α) ≈ ", num(bs, { round: 1, width: 5, unit: "cm", mistakes: [{ value: a, message: "Das ist die gegebene Seite a. Gesucht ist, wie weit die Ecke von der Grundlinie entfernt ist." }] }))],
      `Im rechtwinkligen Hilfsdreieck ist b die Hypotenuse und der gesuchte Abstand liegt α gegenüber.`,
      `b · sin(α) = ${fd(b)} · sin(${alpha}°) ≈ ${r1(bs)} cm. Das ist mehr als a = ${fd(a)} cm.`,
      [wl("Abstand", "Der Abstand der Ecke von der Grundlinie ist b · sin(α).", `${fd(b)} cm · sin(${alpha}°) ≈ ${r1(bs)} cm`), wl("Vergleich", `Die Seite a = ${fd(a)} cm ist kürzer. Sie reicht nicht bis zur Grundlinie, es gibt kein Dreieck.`)],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-trig-gitter: sin(α) = 0,6, aber welches Dreieck?

function gitterTrig(level: Level, rng: Rng) {
  type Spec = { fn: string; v: number; frac?: string; base: [number, number]; desc: string };
  const spec: Spec = level === 1
    ? pick(rng, [
      { fn: "tan", v: 0.75, base: [3, 4], desc: "tan(α) = 0,75" }, { fn: "tan", v: 1.5, base: [3, 2], desc: "tan(α) = 1,5" },
      { fn: "tan", v: 4 / 3, frac: "4 / 3", base: [4, 3], desc: "tan(α) = 4 : 3" }, { fn: "tan", v: 2.4, base: [12, 5], desc: "tan(α) = 2,4" },
      { fn: "tan", v: 0.5, base: [1, 2], desc: "tan(α) = 0,5" }, { fn: "tan", v: 2.5, base: [5, 2], desc: "tan(α) = 2,5" },
    ] as Spec[])
    : level === 2
      ? pick(rng, [
        { fn: "sin", v: 0.6, base: [3, 4], desc: "sin(α) = 0,6" }, { fn: "sin", v: 0.8, base: [4, 3], desc: "sin(α) = 0,8" },
        { fn: "cos", v: 0.6, base: [4, 3], desc: "cos(α) = 0,6" }, { fn: "cos", v: 0.8, base: [3, 4], desc: "cos(α) = 0,8" },
      ] as Spec[])
      : pick(rng, [
        { fn: "sin", v: 5 / 13, frac: "5 / 13", base: [5, 12], desc: "sin(α) = 5 : 13" }, { fn: "cos", v: 12 / 13, frac: "12 / 13", base: [5, 12], desc: "cos(α) = 12 : 13" },
        { fn: "sin", v: 8 / 17, frac: "8 / 17", base: [8, 15], desc: "sin(α) = 8 : 17" }, { fn: "sin", v: 7 / 25, frac: "7 / 25", base: [7, 24], desc: "sin(α) = 7 : 25" },
        { fn: "cos", v: 15 / 17, frac: "15 / 17", base: [8, 15], desc: "cos(α) = 15 : 17" }, { fn: "cos", v: 20 / 29, frac: "20 / 29", base: [21, 20], desc: "cos(α) = 20 : 29" },
      ] as Spec[]);
  const need = 3;
  const ks = sample(rng, [1, 2, 3, 4, 5, 6], need).sort((p, q) => p - q);
  const sols: Pt[] = ks.map((k) => [spec.base[0] * k, spec.base[1] * k] as Pt);
  const cond = spec.fn === "sin" ? "x / sqrt(x^2 + y^2)" : spec.fn === "cos" ? "y / sqrt(x^2 + y^2)" : "x / y";
  const accept = `${cond} = ${spec.frac ?? String(spec.v)} and x >= 1 and y >= 1`;
  const alpha = spec.fn === "sin" ? asinD(spec.v) : spec.fn === "cos" ? Math.acos(spec.v) / RAD : atanD(spec.v);
  const [b0a, b0b] = spec.base;
  const steps: Step[] = [];
  steps.push(stepW(
    `In einem rechtwinkligen Dreieck soll ${spec.desc} gelten. Das Dreieck hat die Gegenkathete a (liegt α gegenüber) und die Ankathete b (liegt an α an). Finde ${need === 3 ? "drei" : "zwei"} verschiedene Dreiecke mit ganzzahligen Katheten. Gib die Katheten als (a | b) an.`,
    [{ t: "solset", answer: sols, pairs: true, fields: need, noEmpty: true, allLabel: false, accept, lead: "(a | b)" } as Content],
    spec.fn === "tan"
      ? "Der Tangens ist Gegenkathete durch Ankathete. Suche zwei ganze Zahlen, deren Verhältnis dem Wert gleicht."
      : `Die Hypotenuse ist √(a² + b²). ${spec.fn === "sin" ? "Der Sinus ist a durch Hypotenuse." : "Der Kosinus ist b durch Hypotenuse."} Probiere kleine Zahlen für ${spec.fn === "sin" ? "a" : "b"}.`,
    `Zum Beispiel (${sols[0][0]} | ${sols[0][1]}) und seine Vielfachen.`,
    [
      wl("Bedingung", spec.fn === "tan" ? "tan(α) = a : b muss den vorgegebenen Wert ergeben." : `${spec.fn}(α) = ${spec.fn === "sin" ? "a" : "b"} : Hypotenuse mit Hypotenuse = √(a² + b²).`),
      wl("Dreieck finden", `Ein passendes Dreieck ist (${b0a} | ${b0b}).`, spec.fn === "tan" ? `${b0a} : ${b0b} = ${fd(rd(b0a / b0b, 4))}` : `Hypotenuse = √(${b0a}² + ${b0b}²) = ${fd(Math.hypot(b0a, b0b))}`, ...(spec.fn === "tan" ? [] : [`${spec.fn}(α) = ${spec.fn === "sin" ? b0a : b0b} : ${fd(Math.hypot(b0a, b0b))} = ${fd(rd(spec.v, 4))}`])),
      wl("Weitere Dreiecke", "Multipliziere beide Katheten mit derselben Zahl: Das Verhältnis ändert sich nicht.", ...sols.map(([a, b]) => `(${a} | ${b})`)),
    ],
  ));
  steps[0].hintRetry = spec.fn === "tan"
    ? `Suche zuerst ein Paar mit ${spec.desc}, zum Beispiel mit der kleinsten Ankathete. Dann kannst du beide Zahlen mit derselben Zahl multiplizieren.`
    : `Probiere kleine ganze Zahlen für ${spec.fn === "sin" ? "a" : "b"}. Berechne die andere Kathete so, dass ${spec.desc} wird. Die Hypotenuse ist √(a² + b²).`;
  steps.push(stepW(
    `Wie groß ist der Winkel α, für den ${spec.desc} gilt? Runde auf Zehntel.`,
    [text("α ≈ ", num(alpha, { round: 1, width: 5, unit: "°" }))],
    `Benutze die Umkehrfunktion ${spec.fn}⁻¹ des Taschenrechners (Gradmaß).`,
    `α = ${spec.fn}⁻¹(${fd(rd(spec.v, 4))}) ≈ ${r1(alpha)}°.`,
    [wl("Umkehrfunktion", `Mit ${spec.fn}⁻¹ am Taschenrechner.`, `α = ${spec.fn}⁻¹(${fd(rd(spec.v, 4))}) ≈ ${r1(alpha)}°`)],
  ));
  const hyps = sols.map(([sa, sb]) => fd(rd(Math.hypot(sa, sb), 2))).join(", ");
  const right = "Alle Seitenverhältnisse stimmen überein: Die Dreiecke sind ähnlich.";
  const wrongG: [string, string][] = [
    ["Alle haben dieselbe Hypotenuse.", `Die Hypotenusen sind ${hyps}. Das sind verschiedene Längen.`],
    ["Die Dreiecke sind kongruent, weil sie im Winkel α und im rechten Winkel übereinstimmen.", `Die Katheten sind verschieden, zum Beispiel (${sols[0][0]} | ${sols[0][1]}) und (${sols[1][0]} | ${sols[1][1]}). Gleiche Winkel genügen nicht für gleiche Größe.`],
    ["Alle haben denselben Flächeninhalt.", `Die Flächen sind ${sols.map(([sa, sb]) => fd(sa * sb / 2)).join(", ")}. Das sind verschiedene Werte.`],
  ];
  steps.push(stepW(
    "Was haben alle diese Dreiecke gemeinsam? Welche Aussage stimmt?",
    [choiceM(rng, right, wrongG.map(([o]) => o), (option) => wrongG.find(([o]) => o === option)?.[1] ?? "", 4)],
    "Vergleiche die Katheten der Dreiecke: Welche Zahl verbindet sie? Was gilt für die Winkel?",
    right,
    [wl("Gemeinsamer Faktor", "Die Katheten gehen durch einen gemeinsamen Faktor auseinander hervor. Deshalb stimmen alle Seitenverhältnisse und alle Winkel überein: Die Dreiecke sind ähnlich.")],
  ));
  return { steps };
}

export const knobelK9TrigBlocks: BlockDef[] = [
  blk("knobel-trig-steigung", steigung),
  blk("knobel-trig-aussagen", aussagen),
  blk("knobel-trig-turm", turm),
  blk("knobel-trig-sinus", sinus),
  blk("knobel-trig-gitter", gitterTrig),
].map(withRows);
