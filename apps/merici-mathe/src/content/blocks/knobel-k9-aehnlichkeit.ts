// Klasse 9 · Kapitel 4 · Streifzug „Knobeln und Spielen“ (fakultativ, Förderung): Knobelaufgaben zur Ähnlichkeit.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Begründungen sind eine Auswahl („Welche Begründung stimmt?“) mit eigener
// Rückmeldung je falscher Option; offene Antworten (Stäbe) prüft die Auswahl über die Tabelle der richtigen Tripel.

import type { BlockDef, Content, Level, Rng, Step, WorkedLine } from "../types";
import { blk, cl, fd, num, pick, rd, sel, shuffle, stepW, text } from "./util-k9-k1";
import { choiceM, multiChoiceM, sample } from "./util-f7-k7";
import { table } from "./util-f7-k3a";
import { withRows } from "./knobel-k9-util";

const wl = (title: string, body: string, ...calc: string[]): WorkedLine => ({ title, text: body, ...(calc.length ? { calc } : {}) });
// erst cl: 6,749999999999999 soll wie in der Wertung als 6,75 gerundet werden
const r1 = (v: number) => fd(rd(cl(v), 1));
const r2 = (v: number) => fd(rd(cl(v), 2));

// ===========================================================================
// knobel-aehn-schatten: Schatten und Höhe

const STAB: { s: number; t: number }[] = [{ s: 1.2, t: 0.9 }, { s: 1.5, t: 1 }, { s: 2, t: 1.5 }, { s: 1, t: 0.8 }, { s: 1.6, t: 1.2 }, { s: 1.8, t: 1.2 }];

/** Schätzen: Welcher Messfehler wirkt stärker auf die berechnete Höhe? (Anteil des Fehlers an der Schattenlänge entscheidet)
 *  Genau genommen ändert sich die Höhe beim ersten Fehler um r1/(1−r1), beim zweiten um r2. Damit der Vergleich der Anteile
 *  sicher stimmt, ist der größere Anteil immer mindestens das 1,5-Fache des kleineren. */
function schaetzStep(rng: Rng, intro: string, nameS: string, lenS: number, nameL: string, lenL: number): Step {
  const want = pick(rng, ["kurz", "lang"] as const);
  const cand: [number, number][] = [];
  for (let a1 = 1; a1 <= 6; a1++) for (let a2 = 5; a2 <= 60; a2++) {
    const q = (a1 / lenS) / (a2 / lenL);
    if (want === "kurz" ? q >= 1.5 : q <= 1 / 1.5) cand.push([a1, a2]);
  }
  const [e1, e2] = pick(rng, cand);
  const rs = e1 / 100 / lenS, rl = e2 / 100 / lenL;
  const opts = shuffle(rng, [`beim ${nameS}`, `beim ${nameL}`, "bei beiden gleich stark"]);
  const ans = rs > rl ? `beim ${nameS}` : `beim ${nameL}`;
  const step = stepW(
    `${intro} Du misst den ${nameS} (${fd(lenS)} m) um ${e1} cm zu kurz oder den ${nameL} (${fd(lenL)} m) um ${e2} cm zu kurz. Schätze zuerst, ohne zu rechnen: Bei welchem Fehler ändert sich die berechnete Höhe stärker?`,
    [text("Die berechnete Höhe ändert sich stärker ", sel(opts, opts.indexOf(ans), Object.fromEntries(opts.map((_o, i) => [i, "Welchen Anteil der Schattenlänge macht der Fehler jeweils aus?"]).filter((_, i) => i !== opts.indexOf(ans)))), ".")],
    "Vergleiche, welchen Bruchteil der gemessenen Schattenlänge der Fehler jeweils ausmacht.",
    `Der Fehler macht beim ${rs > rl ? nameS : nameL} den größeren Anteil aus (${fd(rd(Math.max(rs, rl) * 100, 1))} % gegen ${fd(rd(Math.min(rs, rl) * 100, 1))} %).`,
    [wl("Anteile vergleichen", "Entscheidend ist der Anteil des Fehlers an der Schattenlänge.", `${e1} cm von ${fd(lenS)} m sind ${fd(rd(rs * 100, 1))} %`, `${e2} cm von ${fd(lenL)} m sind ${fd(rd(rl * 100, 1))} %`)],
  );
  step.keyInstruction = step.instruction.slice(intro.length + 1);
  return step;
}

function schatten(level: Level, rng: Rng) {
  const { s, t } = pick(rng, STAB);
  const r = s / t;
  // Baumschatten so, dass die Höhe eine Zahl mit höchstens einer Nachkommastelle ist
  let T = 6;
  for (let i = 0; i < 60; i++) {
    T = pick(rng, [3.6, 4.5, 4.8, 5.4, 6, 7.2, 7.5, 8.4, 9, 10.5, 12, 13.5, 15, 16.5]);
    if (Math.abs(r * T * 10 - Math.round(r * T * 10)) < 1e-6) break;
  }
  const Hn = cl(r * T, 6);
  const steps: Step[] = [];

  if (level === 1) {
    steps.push(schaetzStep(rng, "Du willst die Höhe eines Baums mit einem Stab und den beiden Schatten bestimmen.", "Stabschatten", t, "Baumschatten", T));
    steps.push(stepW(
      `Ein Stab ist ${fd(s)} m lang und wirft einen ${fd(t)} m langen Schatten. Zur gleichen Zeit wirft ein Baum einen ${fd(T)} m langen Schatten. Wie hoch ist der Baum?`,
      [text("Der Baum ist ", num(Hn, { width: 4, unit: "m", mistakes: [
        { value: cl(s + T - t), message: "Stab und Baum haben gleich geformte Dreiecke. Man addiert nicht, man vergleicht Verhältnisse: Wie oft passt der Stabschatten in den Baumschatten?" },
        { value: cl(T * t / s), message: "Der Baum ist höher als sein Schatten ist lang, so wie der Stab höher ist als sein Schatten. Vertausche Höhe und Schatten nicht." },
      ] }), " hoch.")],
      `Wie oft passt der Stabschatten (${fd(t)} m) in den Baumschatten (${fd(T)} m)? Die Höhe wächst mit demselben Faktor.`,
      `Höhe = ${fd(T)} m : ${fd(t)} m · ${fd(s)} m = ${fd(Hn)} m.`,
      [
        wl("Ähnliche Dreiecke", "Die Sonne trifft Stab und Baum im gleichen Winkel. Beide Dreiecke aus Höhe und Schatten sind ähnlich, ihre Seitenverhältnisse stimmen überein.", `Höhe : Schatten = ${fd(s)} : ${fd(t)}`),
        wl("Faktor bestimmen", `Der Baumschatten ist ${fd(T)} m lang, der Stabschatten ${fd(t)} m.`, `${fd(T)} : ${fd(t)} = ${fd(cl(T / t, 4))}`),
        wl("Höhe berechnen", "Mit demselben Faktor wächst auch die Höhe.", `${fd(cl(T / t, 4))} · ${fd(s)} m = ${fd(Hn)} m`),
      ],
    ));
    steps[1].hintRetry = `Der Baumschatten ist ${fd(cl(T / t, 4))} mal so lang wie der Stabschatten. Was folgt daraus für die Höhe?`;
    const tooLong = rng() < 0.5;
    const opts = shuffle(rng, ["zu groß", "zu klein", "trotzdem richtig"]);
    const ans = tooLong ? "zu klein" : "zu groß";
    const dt = tooLong ? 0.3 : -0.3;
    steps.push(stepW(
      `Du misst den Stabschatten aus Versehen ${tooLong ? "zu lang" : "zu kurz"}. Wie wirkt sich das auf die berechnete Baumhöhe aus?`,
      [text("Die berechnete Baumhöhe ist dann ", sel(opts, opts.indexOf(ans), Object.fromEntries(opts.map((_o, i) => [i, "Rechne probehalber mit einem anderen Stabschatten. Wird der Faktor T : t größer oder kleiner, und was folgt für die Höhe?"]).filter((_, i) => i !== opts.indexOf(ans)))), ".")],
      "Rechne probehalber mit einem anderen Stabschatten. Wird die Höhe größer oder kleiner?",
      tooLong ? "Ein zu langer Stabschatten gibt einen kleineren Faktor, also eine zu kleine Baumhöhe." : "Ein zu kurzer Stabschatten gibt einen größeren Faktor, also eine zu große Baumhöhe.",
      [wl("Probe", `Mit einem Stabschatten von ${fd(cl(t + dt))} m statt ${fd(t)} m ergibt sich`, `${fd(T)} m : ${fd(cl(t + dt))} m · ${fd(s)} m ≈ ${r1(T / (t + dt) * s)} m`), wl("Folgerung", tooLong ? "Ein größerer Teiler gibt ein kleineres Ergebnis. Die Höhe wird zu klein berechnet." : "Ein kleinerer Teiler gibt ein größeres Ergebnis. Die Höhe wird zu groß berechnet.")],
    ));
  } else if (level === 2) {
    const P = pick(rng, [1.5, 1.6, 1.7, 1.8, 1.75]);
    const ps = pick(rng, [2, 2.5, 3, 2.4]);
    const turmS = pick(rng, [24, 30, 36, 42, 27]);
    const turmH = P * turmS / ps;
    steps.push(schaetzStep(rng, "Du willst die Höhe eines Turms mit dem Schatten einer Person bestimmen.", "Personenschatten", ps, "Turmschatten", turmS));
    steps.push(stepW(
      `Eine ${fd(P)} m große Person wirft einen ${fd(ps)} m langen Schatten. Zur gleichen Zeit wirft ein Turm einen ${fd(turmS)} m langen Schatten. Wie hoch ist der Turm? Runde auf Zehntel.`,
      [text("Der Turm ist ", num(turmH, { round: 1, width: 5, unit: "m", mistakes: [{ value: cl(turmS * ps / P), message: `Prüfe die Reihenfolge: Bei der Person ist Höhe : Schatten = ${fd(P)} : ${fd(ps)}. Dasselbe Verhältnis gilt beim Turm.` }, { value: cl(P + turmS - ps), message: "Man addiert nicht. Man vergleicht Verhältnisse: Wie oft passt der Personenschatten in den Turmschatten?" }] }), " hoch.")],
      `Der Turmschatten ist so viel mal länger als der Personenschatten. Wie oft passt ${fd(ps)} m in ${fd(turmS)} m?`,
      `Höhe = ${fd(turmS)} : ${fd(ps)} · ${fd(P)} m ≈ ${r1(turmH)} m.`,
      [wl("Ähnliche Dreiecke", "Person und Turm bilden mit ihren Schatten ähnliche Dreiecke.", `Höhe : Schatten = ${fd(P)} : ${fd(ps)}`), wl("Rechnen", "Teile den Turmschatten durch den Personenschatten und multipliziere mit der Personengröße.", `${fd(turmS)} : ${fd(ps)} · ${fd(P)} m ≈ ${r1(turmH)} m`)],
    ));
    steps[1].hintRetry = `Der Turmschatten ist ${fd(rd(turmS / ps, 2))} mal so lang wie der Personenschatten. Was folgt für die Höhe?`;
    // Schritt 2: Schattenlänge zu gegebener Höhe
    const hh = pick(rng, [6, 7.5, 9, 10.5, 12]);
    const shadow = hh * t / s;
    steps.push(stepW(
      `Ein Stab ist ${fd(s)} m lang und wirft einen ${fd(t)} m langen Schatten. Wie lang ist zur gleichen Zeit der Schatten eines ${fd(hh)} m hohen Mastes? Runde auf Zehntel.`,
      [text("Der Schatten des Mastes ist ", num(shadow, { round: 1, width: 5, unit: "m" }), " lang.")],
      `Wie oft passt die Stablänge ${fd(s)} m in die Masthöhe ${fd(hh)} m? Um denselben Faktor ist der Schatten des Mastes länger als der Stabschatten.`,
      `Schatten = ${fd(hh)} : ${fd(s)} · ${fd(t)} m ≈ ${r1(shadow)} m.`,
      [wl("Faktor", `Der Mast ist ${fd(rd(hh / s, 2))} mal so hoch wie der Stab.`, `${fd(hh)} : ${fd(s)} ${Math.abs(rd(hh / s, 2) - hh / s) < 1e-9 ? "=" : "≈"} ${fd(rd(cl(hh / s), 2))}`), wl("Schatten", "Der Schatten ist um denselben Faktor länger.", `${fd(rd(hh / s, 2))} · ${fd(t)} m ≈ ${r1(shadow)} m`)],
    ));
  } else {
    const tL = t - 0.05, tH = t + 0.05;
    const hMin = s * T / tH, hMax = s * T / tL;
    steps.push(stepW(
      `Ein Stab ist ${fd(s)} m lang und wirft einen ${fd(t)} m langen Schatten. Ein Baum wirft zur gleichen Zeit einen ${fd(T)} m langen Schatten. Wie hoch ist der Baum?`,
      [text("Der Baum ist ", num(Hn, { width: 4, unit: "m" }), " hoch.")],
      `Wie oft passt der Stabschatten in den Baumschatten? Die Höhe wächst mit demselben Faktor.`,
      `Höhe = ${fd(T)} : ${fd(t)} · ${fd(s)} = ${fd(Hn)} m.`,
      [wl("Ähnliche Dreiecke", "Stab und Baum bilden mit ihren Schatten ähnliche Dreiecke.", `Höhe : Schatten = ${fd(s)} : ${fd(t)}`), wl("Rechnen", "Faktor mal Stablänge.", `${fd(T)} : ${fd(t)} · ${fd(s)} = ${fd(Hn)} m`)],
    ));
    steps.push(stepW(
      `Ein Stab ist ${fd(s)} m lang und wirft einen ${fd(t)} m langen Schatten. Ein Baum wirft zur gleichen Zeit einen ${fd(T)} m langen Schatten. Den Stabschatten hast du mit einer Genauigkeit von 5 cm gemessen. Er kann also zwischen ${fd(cl(tL))} m und ${fd(cl(tH))} m lang sein. Zwischen welchen Höhen liegt der Baum? Runde auf Zehntel.`,
      [text("Mindestens ", num(hMin, { round: 1, width: 5, unit: "m" })), text("Höchstens ", num(hMax, { round: 1, width: 5, unit: "m" }))],
      "Ein längerer Stabschatten gibt eine kleinere Baumhöhe. Welche Schattenlänge gehört zur kleinsten Höhe?",
      `Mindestens ${r1(hMin)} m, höchstens ${r1(hMax)} m.`,
      [wl("Kleinste Höhe", `Der längste Stabschatten (${fd(cl(tH))} m) ergibt die kleinste Höhe.`, `${fd(T)} : ${fd(cl(tH))} · ${fd(s)} ≈ ${r1(hMin)} m`), wl("Größte Höhe", `Der kürzeste Stabschatten (${fd(cl(tL))} m) ergibt die größte Höhe.`, `${fd(T)} : ${fd(cl(tL))} · ${fd(s)} ≈ ${r1(hMax)} m`)],
    ));
    const dStab = s * T / (t - 0.05) - Hn;
    const dBaum = r * 0.05;
    steps.push(stepW(
      `Jetzt vergleichst du die Messfehler. Wie viel Meter ändert sich die berechnete Baumhöhe, wenn nur der Stabschatten um 5 cm zu kurz gemessen wurde, und wie viel, wenn nur der Baumschatten um 5 cm zu lang gemessen wurde? Runde auf Hundertstel.`,
      [text("Fehler am Stabschatten ", num(dStab, { round: 2, roundSlack: 1, width: 5, unit: "m" })), text("Fehler am Baumschatten ", num(dBaum, { round: 2, roundSlack: 1, width: 5, unit: "m" }))],
      "Rechne zuerst die Höhe mit den gemessenen Schatten aus. Rechne sie dann mit dem veränderten Schatten und vergleiche.",
      `Stabschatten: ${r2(dStab)} m, Baumschatten: ${r2(dBaum)} m. Der Fehler am kurzen Stabschatten wirkt stärker.`,
      [wl("Fehler am Stabschatten", `Mit ${fd(cl(t - 0.05))} m statt ${fd(t)} m ergibt sich eine neue Höhe.`, `${fd(T)} : ${fd(cl(t - 0.05))} · ${fd(s)} − ${fd(Hn)} ≈ ${r2(dStab)} m`), wl("Fehler am Baumschatten", `Die Höhe wächst mit dem Faktor ${fd(rd(r, 3))}.`, `0,05 · ${fd(rd(r, 3))} ≈ ${r2(dBaum)} m`), wl("Vergleich", "Fünf Zentimeter wirken beim kurzen Stabschatten viel stärker, weil sie dort ein größerer Anteil sind.")],
    ));
    steps[steps.length - 1].keyInstruction = steps[steps.length - 1].instruction.replace("Baumhöhe, wenn", "Baumhöhe höchstens, wenn");
  }
  if (level === 3) steps.shift();
  return { steps };
}

// ===========================================================================
// knobel-aehn-din: Das Geheimnis von DIN A4

const DIN: { name: string; l: number; b: number }[] = [
  { name: "A2", l: 59.4, b: 42 }, { name: "A3", l: 42, b: 29.7 }, { name: "A4", l: 29.7, b: 21 }, { name: "A5", l: 21, b: 14.85 }, { name: "A6", l: 14.85, b: 10.5 },
];

function din(level: Level, rng: Rng) {
  const steps: Step[] = [];
  const mm = rng() < 0.5;
  const sc = mm ? 10 : 1;
  const un = mm ? "mm" : "cm";
  const v = (x: number) => fd(cl(x * sc));
  if (level === 1) {
    // zwei DIN-Blätter und zwei Fremdformate (eines mit fast gleichem Verhältnis): Welche sind ähnlich?
    const two = sample(rng, DIN, 2);
    const fremdPool = [{ name: "Schulheft", l: 29.7, b: 21.3 }, { name: "Heftumschlag", l: 30, b: 21 }, { name: "Foto", l: 15, b: 10 }, { name: "Postkarte", l: 15, b: 10.5 }, { name: "Plakat", l: 80, b: 60 }, { name: "Karteikarte", l: 21, b: 14.8 }];
    const near = pick(rng, fremdPool.filter((f) => Math.abs(f.l / f.b - Math.SQRT2) < 0.04 && Math.abs(rd(f.l / f.b, 2) - 1.41) > 0.005));
    const far = pick(rng, fremdPool.filter((f) => Math.abs(f.l / f.b - Math.SQRT2) > 0.07));
    const rows = shuffle(rng, [...two, near, far]);
    steps.push(stepW(
      "Berechne bei jedem Blatt, wie oft die Breite in die Länge passt (Länge : Breite). Runde auf Hundertstel.",
      [table(["Blatt", "Länge", "Breite", "Länge : Breite"], rows.map((f) => [f.name, `${v(f.l)} ${un}`, `${v(f.b)} ${un}`, num(f.l / f.b, { round: 2, width: 4, mistakes: [{ value: cl(f.b / f.l), message: "Du hast Breite durch Länge gerechnet. Gesucht ist Länge : Breite." }] })]))],
      "Die Länge ist die größere Zahl. Teile sie durch die Breite und runde das Ergebnis auf zwei Stellen nach dem Komma.",
      rows.map((f) => `${f.name} ergibt ${fd(rd(f.l / f.b, 2))}`).join("; "),
      rows.map((f) => wl(f.name, "Teile die Länge durch die Breite.", `${v(f.l)} : ${v(f.b)} ≈ ${fd(rd(f.l / f.b, 2))}`)),
    ));
    steps.push(stepW(
      `Zwei Blätter sind ähnlich, wenn ihre Seitenverhältnisse gleich sind. Welche Blätter aus der Tabelle sind zueinander ähnlich? Wähle alle aus.`,
      [multiChoiceM(rng, two.map((f) => f.name), [near.name, far.name], (_option, isCorrect) => isCorrect
        ? "Vergleiche das Verhältnis dieses Blatts mit den anderen Blättern aus der Tabelle. Welche Zahlen sind genau gleich?"
        : "Vergleiche das Verhältnis dieses Blatts genau mit den anderen. Sind die Zahlen wirklich gleich oder nur ähnlich groß?")],
      "Ähnliche Figuren haben dasselbe Verhältnis von Länge zu Breite. Welche Zahlen in deiner Tabelle sind gleich?",
      `Ähnlich sind ${two.map((f) => f.name).join(" und ")}.`,
      [wl("Verhältnisse vergleichen", "Zwei Blätter mit demselben Verhältnis sind ähnlich.", ...rows.map((f) => `${f.name} hat ${fd(rd(f.l / f.b, 2))}`))],
    ));
  } else if (level === 2) {
    const f = pick(rng, DIN.slice(0, 4));
    const half = { l: f.b, b: f.l / 2 };
    const how = pick(rng, ["Faltest du ein", "Schneidest du ein", "Halbierst du ein"]);
    steps.push(stepW(
      `${how} ${f.name}-Blatt (${v(f.l)} ${un} × ${v(f.b)} ${un}) in der Mitte${how.startsWith("Falt") ? "" : " quer durch"}, entsteht das nächste Format. Das halbe Blatt hat die Seiten ${v(half.l)} ${un} und ${v(half.b)} ${un}. Rechne bei beiden Blättern Länge : Breite aus. Runde auf Hundertstel.`,
      [text("Ganzes Blatt ≈ ", num(f.l / f.b, { round: 2, width: 4 })), text("Halbes Blatt ≈ ", num(half.l / half.b, { round: 2, width: 4 }))],
      "Teile bei jedem Blatt die längere Seite durch die kürzere.",
      `${v(f.l)} : ${v(f.b)} ≈ ${fd(rd(f.l / f.b, 2))} und ${v(half.l)} : ${v(half.b)} ≈ ${fd(rd(half.l / half.b, 2))}.`,
      [wl("Beide Verhältnisse", "Länge durch Breite, jeweils mit dem Taschenrechner.", `${v(f.l)} : ${v(f.b)} ≈ ${fd(rd(f.l / f.b, 2))}`, `${v(half.l)} : ${v(half.b)} ≈ ${fd(rd(half.l / half.b, 2))}`), wl("Vergleich", "Beide Zahlen sind gleich. Das halbe Blatt ist ähnlich zum ganzen.")],
    ));
    const right = "L : B = B : (L : 2)";
    const wr = ["L : B = (L : 2) : B", "L : B = (B : 2) : (L : 2)", "L : B = 2"];
    steps.push(stepW(
      "Das halbe Blatt soll zum ganzen Blatt ähnlich sein. Dann müssen die Seitenverhältnisse gleich sein. Welche Gleichung drückt das aus? L ist die Länge, B die Breite.",
      [choiceM(rng, right, wr, (option) => option === wr[0]
        ? `Beim halben Blatt ist die Länge B und die Breite L : 2. Prüfe mit ${f.name}: ${v(f.l / 2)} : ${v(f.b)} ≈ ${fd(rd(f.l / 2 / f.b, 2))}, aber das Verhältnis des ganzen Blatts ist ${fd(rd(f.l / f.b, 2))}.`
        : option === wr[2]
          ? `Prüfe mit ${f.name}: ${v(f.l)} : ${v(f.b)} ≈ ${fd(rd(f.l / f.b, 2))}, das ist nicht 2.`
          : `Prüfe mit ${f.name}: ${v(f.b / 2)} : ${v(f.l / 2)} ≈ ${fd(rd(f.b / f.l, 2))}, aber das ganze Blatt hat das Verhältnis ${fd(rd(f.l / f.b, 2))}.`, 4)],
      "Beim Falten wird die Länge halbiert. Welche Seite ist beim halben Blatt die längere, welche die kürzere?",
      right,
      [wl("Halbes Blatt", "Die längere Seite des halben Blatts ist B, die kürzere ist L : 2."), wl("Gleiche Verhältnisse", "Das ganze Blatt hat das Verhältnis L : B, das halbe Blatt das Verhältnis B : (L : 2). Beide sind gleich.", right)],
    ));
    const rightQ = "L² = 2 · B²";
    const wq = ["L = 2 · B", "L² = B² : 2", "L = B²"];
    steps.push(stepW(
      "Aus L : B = B : (L : 2) soll eine Gleichung ohne Brüche werden. Multipliziere beide Seiten kreuzweise. Welche Gleichung folgt?",
      [choiceM(rng, rightQ, wq, (option) => option === wq[0]
        ? `Prüfe mit ${f.name}: ${v(f.l)} ist nicht das Doppelte von ${v(f.b)}.`
        : option === wq[1]
          ? `Prüfe mit ${f.name}: ${v(f.l)}² ist nicht die Hälfte von ${v(f.b)}², sondern etwa das Doppelte.`
          : `Prüfe mit ${f.name}: ${v(f.b)}² ist etwas ganz anderes als ${v(f.l)}.`, 4)],
      "Kreuzweise malnehmen heißt: Zähler links mal Nenner rechts gleich Zähler rechts mal Nenner links.",
      `${rightQ}, also L : B = √2.`,
      [wl("Kreuzweise multiplizieren", "L · (L : 2) = B · B.", "L² : 2 = B²"), wl("Umformen", "Multipliziere beide Seiten mit 2.", "L² = 2 · B²"), wl("Folgerung", "Teilt man durch B², erhält man (L : B)² = 2, also L : B = √2 ≈ 1,41. Das ist die Verbindung zu den Wurzeln.")],
    ));
  } else {
    const nA = pick(rng, [0, 1, 2, 3, 4]);
    const inCm = rng() < 0.5;
    const area = inCm ? 10000 / 2 ** nA : 1 / 2 ** nA;
    const areaT = fd(area);
    const U = inCm ? "cm" : "m";
    const dig = inCm ? 1 : 3;
    const what = pick(rng, ["Ein Blatt", "Ein Plakat", "Eine Zeichenplatte"]);
    const eqRight = `√2 · B · B = ${areaT}`;
    const eqWrong = [`√2 · B = ${areaT}`, `B · B = √2 · ${areaT}`, `2 · B · B = ${areaT}`];
    steps.push(stepW(
      `${what} im Format A${nA} hat den Flächeninhalt ${areaT} ${U}². Die Länge ist √2 mal so groß wie die Breite B. Welche Gleichung stimmt?`,
      [choiceM(rng, eqRight, eqWrong, (option) => option === eqWrong[0]
        ? "Die Fläche ist Länge mal Breite. Hier steht nur ein Faktor B."
        : option === eqWrong[1]
          ? "Der Faktor √2 gehört zur Länge. Er steht also auf der Seite mit B, nicht bei der Fläche."
          : "Die Länge ist √2 mal die Breite, nicht 2 mal.", 4)],
      "Fläche gleich Länge mal Breite. Wie lang ist die Länge, wenn die Breite B ist?",
      eqRight,
      [wl("Fläche aufstellen", "Länge mal Breite ist die Fläche. Die Länge ist √2 · B.", eqRight)],
    ));
    const B = Math.sqrt(area / Math.SQRT2);
    const dd = (x: number) => fd(rd(x, dig));
    const roundWord = inCm ? "Zehntel" : "Tausendstel";
    steps.push(stepW(
      `Löse die Gleichung ${eqRight} nach B. Runde auf ${roundWord}.`,
      [text("B ≈ ", num(B, { round: dig, width: 5, unit: U }))],
      `Löse erst nach B² auf. Dann ziehst du die Wurzel.`,
      `B² = ${areaT} : √2 ≈ ${fd(rd(area / Math.SQRT2, 4))} und B ≈ ${dd(B)} ${U}.`,
      [wl("Nach B² auflösen", "Teile durch √2.", `B² = ${areaT} : √2 ≈ ${fd(rd(area / Math.SQRT2, 4))}`), wl("Wurzel ziehen", "Ziehe die Wurzel.", `B = √${fd(rd(area / Math.SQRT2, 4))} ≈ ${dd(B)} ${U}`)],
    ));
    steps[1].hintRetry = `Teile ${areaT} durch 1,414. Aus welcher Zahl ziehst du dann die Wurzel?`;
    steps.push(stepW(
      `Wie lang ist das Format A${nA}? Rechne mit der Länge L = √2 · B. Runde auf ${roundWord}.`,
      [text("L ≈ ", num(Math.SQRT2 * B, { round: dig, roundSlack: 1, width: 5, unit: U }))],
      `Multipliziere deine Breite (etwa ${dd(B)} ${U}) mit √2.`,
      `L = √2 · ${dd(B)} ${U} ≈ ${dd(Math.SQRT2 * B)} ${U}.`,
      [wl("Länge", "Länge gleich √2 mal Breite.", `L = 1,414 · ${dd(B)} ${U} ≈ ${dd(Math.SQRT2 * B)} ${U}`), wl("Probe", `Länge mal Breite muss ${areaT} ${U}² ergeben.`, `${dd(Math.SQRT2 * B)} ${U} · ${dd(B)} ${U} ≈ ${areaT} ${U}²`)],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-aehn-gulliver: Gulliver in Liliput

function gulliver(level: Level, rng: Rng) {
  const steps: Step[] = [];
  const ks = level === 1 ? [2, 3, 4, 5, 6, 7] : [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15];
  const k = pick(rng, ks);
  const mist2 = (kk: number) => [
    { value: 2 * kk, message: "Die Fläche wächst in zwei Richtungen: Länge und Breite wachsen beide mit dem Faktor k. Wie rechnest du dann?" },
    { value: kk ** 3, message: "Das ist der Faktor für das Volumen. Eine Fläche hat nur zwei Richtungen." },
  ];
  const mist3 = (kk: number) => [
    { value: 3 * kk, message: "Das Volumen wächst in drei Richtungen: Länge, Breite und Höhe wachsen alle mit dem Faktor k." },
    { value: kk * kk, message: "Das ist der Faktor für die Fläche. Ein Volumen hat drei Richtungen." },
  ];

  if (level === 1) {
    const kk = sample(rng, [2, 3, 4, 5, 6, 7], 3).sort((a, b) => a - b);
    steps.push(stepW(
      "Ein Körper wird mit dem Faktor k vergrößert. Alle Längen werden k mal so groß. Fülle aus, mit welchem Faktor die Fläche und das Volumen wachsen.",
      [table(["Faktor der Länge k", "Faktor der Fläche", "Faktor des Volumens"], kk.map((v) => [String(v), num(v * v, { width: 3, mistakes: mist2(v) }), num(v ** 3, { width: 4, mistakes: mist3(v) })]))],
      "Eine Fläche hat zwei Richtungen, ein Volumen hat drei. In jeder Richtung wird alles k mal so groß.",
      kk.map((v) => `k = ${v}: Fläche ${v * v}, Volumen ${v ** 3}`).join("; "),
      kk.map((v) => wl(`k = ${v}`, "Die Fläche wächst mit k², das Volumen mit k³.", `${v}² = ${v * v}`, `${v}³ = ${v ** 3}`)),
    ));
    steps[0].hintRetry = "Eine Fläche hat zwei Richtungen, in beiden wächst alles mit k. Wie rechnest du k mit sich selbst zusammen?";
    const items: [string, number, string][] = [
      ["Die Länge des Fußes wächst mit dem Faktor ", 0, "Eine Länge hat nur eine Richtung."],
      ["Der Stoff für ein Hemd wächst mit dem Faktor ", 1, "Stoff ist eine Fläche. Wie viele Richtungen hat eine Fläche?"],
      ["Das Gewicht des Frühstücks wächst mit dem Faktor ", 2, "Das Gewicht hängt vom Volumen ab. Wie viele Richtungen hat ein Volumen?"],
      ["Die Länge der Nase wächst mit dem Faktor ", 0, "Eine Länge hat nur eine Richtung."],
      ["Die Farbe für ein Schild wächst mit dem Faktor ", 1, "Farbe deckt eine Fläche. Wie viele Richtungen hat eine Fläche?"],
      ["Das Wasser in seinem Glas wächst mit dem Faktor ", 2, "Wasser füllt ein Volumen. Wie viele Richtungen hat ein Volumen?"],
      ["Die Glasfläche seiner Brille wächst mit dem Faktor ", 1, "Die Fläche des Glases hat zwei Richtungen."],
    ];
    const pickItems = sample(rng, items, 3);
    const rowOpts = pickItems.map(() => shuffle(rng, ["k", "k²", "k³"]));
    steps.push(stepW(
      "Gulliver ist k mal so groß wie ein Liliputaner. Mit welchem Faktor wächst jede Größe?",
      pickItems.map(([label, ans, why], r) => text(label, sel(rowOpts[r], rowOpts[r].indexOf(["k", "k²", "k³"][ans]), Object.fromEntries(rowOpts[r].map((_o, i) => [i, why]).filter(([i]) => i !== rowOpts[r].indexOf(["k", "k²", "k³"][ans])))), ".")),
      "Überlege bei jeder Größe, ob sie eine Länge, eine Fläche oder ein Volumen ist.",
      "Länge: k. Fläche: k². Volumen und Gewicht: k³.",
      [wl("Länge", "Eine Länge wächst nur in einer Richtung: Faktor k."), wl("Fläche", "Stoff, Farbe und Glas bedecken eine Fläche: Faktor k²."), wl("Volumen und Gewicht", "Gewicht und Wasser folgen dem Volumen: Faktor k³.")],
    ));
    const kInv = pick(rng, [3, 4, 5, 6, 7, 8, 9]);
    steps.push(stepW(
      `Bei einem anderen Körper wächst die Fläche auf das ${fd(kInv * kInv)}-Fache. Mit welchem Faktor k wurden alle Längen vergrößert, und auf das Wievielfache wächst dann das Volumen?`,
      [text("k = ", num(kInv, { width: 3, mistakes: [{ value: kInv * kInv, message: "Das ist der Faktor der Fläche. Gesucht ist der Faktor für die Längen." }] })), text("Das Volumen wächst auf das ", num(kInv ** 3, { width: 5, mistakes: [{ value: kInv * kInv, message: "Das ist der Faktor der Fläche. Ein Volumen wächst mit drei Richtungen." }] }), "-Fache.")],
      "Welche Zahl mit sich selbst malgenommen ergibt den Faktor der Fläche?",
      `k = ${kInv}, denn ${kInv}² = ${kInv * kInv}. Das Volumen wächst mit ${kInv}³ = ${kInv ** 3}.`,
      [wl("Faktor der Längen", "Die Fläche wächst mit k². Welche Zahl hat dieses Quadrat?", `${kInv}² = ${kInv * kInv}`), wl("Volumen", "Das Volumen wächst mit k³.", `${kInv}³ = ${kInv ** 3}`)],
    ));
    const invStep = steps[steps.length - 1];
    invStep.keyInstruction = invStep.instruction.replace("-Fache", "fache");
    const volume = invStep.content[1] as Extract<Content, { t: "text" }>;
    volume.keyAs = [text(...volume.parts.slice(0, -1) as Parameters<typeof text>, "fache.")];
  } else if (level === 2) {
    const cx = pick(rng, [
      { cloth: "ein Hemd", clothS: "für sein Hemd", meal: "Frühstück", meals: "Frühstücke" },
      { cloth: "einen Mantel", clothS: "für seinen Mantel", meal: "Mittagessen", meals: "Mittagessen" },
      { cloth: "ein Zelt", clothS: "für sein Zelt", meal: "Abendessen", meals: "Abendessen" },
    ]);
    steps.push(stepW(
      `Die Liliputaner sind ${k} mal kleiner als Gulliver, alle Maße von Gulliver sind ${k} mal so groß. Ein Liliputaner braucht für ${cx.cloth} 1 Einheit Stoff und isst 1 Einheit ${cx.meal}. Wie viele Einheiten braucht Gulliver?`,
      [text("Gulliver braucht ", num(k * k, { width: 4, mistakes: mist2(k) }), ` Einheiten Stoff ${cx.clothS}.`), text("Gulliver isst ", num(k ** 3, { width: 5, mistakes: mist3(k) }), ` Einheiten ${cx.meal}.`)],
      "Ist Stoff eine Länge, eine Fläche oder ein Volumen? Und das Essen? Wie wächst jede dieser Größen, wenn alle Längen k mal so groß werden?",
      `Stoff: ${k}² = ${k * k}. ${cx.meal}: ${k}³ = ${k ** 3}.`,
      [wl("Stoff", "Der Stoff bedeckt eine Fläche. Sie wächst mit k².", `${k}² = ${k * k}`), wl(cx.meal, "Das Essen entspricht dem Volumen. Es wächst mit k³.", `${k}³ = ${k ** 3}`)],
    ));
    steps[0].hintRetry = `Eine Fläche wächst in zwei Richtungen mit ${k}. Welche Rechnung ergibt das?`;
    const right = `Er ist ${k} mal so lang, breit und hoch, also wiegt er ${k} · ${k} · ${k} mal so viel.`;
    steps.push(stepW(
      `Warum braucht Gulliver nicht nur ${k} ${cx.meals}? Welche Begründung stimmt?`,
      [choiceM(rng, right, [
        `Er ist nur ${k} mal so lang, also wiegt er ${k} mal so viel.`,
        `Er ist ${k} mal so lang und breit, also wiegt er ${k} + ${k} = ${k * 2} mal so viel.`,
        `Er ist ${k} mal so lang, breit und hoch, also wiegt er ${k} · ${k} mal so viel, denn nur zwei Richtungen zählen beim Gewicht.`,
      ], (option) => option.startsWith(`Er ist nur ${k}`)
        ? "Nur die Länge wächst mit k. Auch Breite und Höhe werden k mal so groß. Wie viele Richtungen sind das?"
        : option.includes(`= ${k * 2} mal`)
          ? "Man addiert nicht, man multipliziert die drei Richtungen: Länge, Breite und Höhe."
          : "Das Gewicht hängt vom Volumen ab, und ein Volumen hat drei Richtungen, nicht zwei.", 4)],
      "Zähle, in wie vielen Richtungen Gulliver größer ist als ein Liliputaner.",
      right,
      [wl("Drei Richtungen", "Länge, Breite und Höhe sind jeweils k mal so groß.", `${k} · ${k} · ${k} = ${k ** 3}`), wl("Folgerung", `Gulliver braucht so viel Essen wie ${k ** 3} Liliputaner zusammen.`)],
    ));
  } else {
    const kk = pick(rng, [3, 4, 5, 6, 8, 10]);
    steps.push(stepW(
      `Ein Modellschiff ist im Maßstab 1 : ${kk} gebaut. Alle Längen sind ${kk} mal kleiner als beim echten Schiff. Welchen Teil der Farbe des echten Schiffs braucht das Modell?`,
      [text("1 : ", num(kk * kk, { width: 4, mistakes: [{ value: kk, message: "Die Farbe deckt eine Fläche. Eine Fläche schrumpft in zwei Richtungen." }, { value: kk ** 3, message: "Das wäre der Teil beim Gewicht. Die Farbe deckt aber nur die Oberfläche." }] }), "")],
      "Farbe deckt eine Fläche. Wie viele Richtungen schrumpfen, wenn alle Längen kleiner werden?",
      `1 : ${kk}² = 1 : ${kk * kk}`,
      [wl("Fläche", "Die Farbe bedeckt die Oberfläche. Eine Fläche schrumpft mit dem Faktor 1 : k².", `${kk}² = ${kk * kk}`)],
    ));
    steps[0].keyInstruction = steps[0].instruction.replace("Welchen Teil der Farbe des echten Schiffs braucht das Modell?", "Das Modell braucht den ... Teil der Farbe des echten Schiffs.");
    steps.push(stepW(
      `Das Modell ist aus dem gleichen Material wie das echte Schiff. Welchen Teil vom Gewicht des echten Schiffs hat das Modell?`,
      [text("1 : ", num(kk ** 3, { width: 5, mistakes: [{ value: kk * kk, message: "Das ist der Teil bei der Farbe. Das Gewicht hängt vom Volumen ab, das hat drei Richtungen." }, { value: kk, message: "Nicht nur die Länge schrumpft. Breite und Höhe auch." }] }), "")],
      "Das Gewicht folgt dem Volumen. Wie viele Richtungen schrumpfen?",
      `1 : ${kk}³ = 1 : ${kk ** 3}`,
      [wl("Volumen", "Das Gewicht ist proportional zum Volumen und schrumpft mit dem Faktor 1 : k³.", `${kk}³ = ${kk ** 3}`)],
    ));
    steps[1].keyInstruction = steps[1].instruction.replace("Welchen Teil vom Gewicht des echten Schiffs hat das Modell?", "Es wiegt den ... Teil des echten Schiffs.");
    const n = pick(rng, [2, 3, 4, 5, 6, 10].filter((v) => v !== kk));
    steps.push(stepW(
      `Ein anderes Modell aus demselben Material wiegt nur den ${n ** 3}. Teil des echten Schiffs. In welchem Maßstab 1 : n ist es gebaut?`,
      [text("Maßstab 1 : ", num(n, { width: 3, mistakes: [{ value: n ** 3, message: "Das ist der Gewichtsfaktor. Gesucht ist der Faktor für die Länge: Welche Zahl ergibt mit 3 als Hochzahl diesen Faktor?" }, { value: n * n, message: "Das wäre der Faktor für die Fläche. Das Gewicht folgt dem Volumen." }] }))],
      `Das Gewicht schrumpft mit n³. Welche Zahl mit sich selbst dreimal multipliziert ergibt ${n ** 3}?`,
      `n³ = ${n ** 3}, also n = ${n}.`,
      [wl("Gleichung", "Das Gewicht schrumpft mit dem Faktor 1 : n³.", `n³ = ${n ** 3}`), wl("Dritte Wurzel", "Suche die Zahl, die dreimal mit sich selbst multipliziert diesen Wert ergibt.", `${n} · ${n} · ${n} = ${n ** 3}, also n = ${n}`)],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-aehn-staebe: Stäbe und Dreiecke

type Tri = [number, number, number];
const isTriangle = (t: Tri) => t[0] + t[1] > t[2];
const similarTo = (t: Tri, base: Tri) => t[0] * base[1] === t[1] * base[0] && t[0] * base[2] === t[2] * base[0];
const triText = (t: Tri) => `(${t.join(" | ")})`;

function staebe(level: Level, rng: Rng) {
  for (let attempt = 0; attempt < 400; attempt++) {
    const base: Tri = pick(rng, level === 1 ? [[2, 3, 4], [3, 4, 5], [4, 5, 6], [3, 5, 7], [2, 4, 5], [4, 5, 7]] : level === 2 ? [[3, 4, 6], [4, 6, 7], [5, 6, 8], [3, 5, 7], [4, 5, 7], [2, 3, 4], [3, 4, 5]] : [[6, 8, 10], [6, 9, 12], [4, 6, 9], [8, 10, 12]]) as Tri;
    const factors = level === 3 ? [0.5, 1.5, 2] : level === 2 ? [2, 3, 4] : [2, 3];
    const similar: Tri[] = factors.map((f) => base.map((v) => v * f) as Tri).filter((t) => t.every((v) => Number.isInteger(v)));
    if (level === 3 && !similar.some((t) => t[0] < base[0])) continue;
    const take = level === 1 ? similar.slice(0, 2) : similar.slice(0, 3);
    const sticks = new Set<number>();
    for (const t of take) t.forEach((v) => sticks.add(v));
    // zusätzliche Stäbe: kurze und ein langer Stab, damit auch kein Dreieck entsteht
    const extras = level === 1 ? [pick(rng, [2, 3]), 12] : [pick(rng, [2, 3, 4]), pick(rng, [11, 13, 14, 16])];
    for (const e of extras) sticks.add(e);
    const list = [...sticks].sort((a, b) => a - b);
    if (list.length < 6 || list.length > 9) continue;
    const triples: Tri[] = [];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) for (let k = j + 1; k < list.length; k++) triples.push([list[i], list[j], list[k]]);
    const sim = triples.filter((t) => isTriangle(t) && similarTo(t, base));
    const near = triples.filter((t) => isTriangle(t) && !similarTo(t, base));
    const bad = triples.filter((t) => !isTriangle(t));
    if (sim.length < 2 || near.length < 3 || bad.length < 1) continue;
    const nCorrect = level === 1 ? 2 : Math.min(sim.length, 3);
    const rightTri = sim.slice(0, nCorrect);
    // Ablenker: gültige, nicht ähnliche Dreiecke, die mit einem richtigen möglichst viele Stäbe teilen
    const shared = (t: Tri) => Math.max(...sim.map((s) => t.filter((v) => s.includes(v)).length));
    const decoys = [...near].sort((a, b) => shared(b) - shared(a)).slice(0, 8);
    const wrongTri = sample(rng, decoys, 3);
    const baseText = triText(base);
    const factorText = (t: Tri) => t.map((v, i) => fd(rd(v / base[i], 2))).join("; ");
    const opts = (t: Tri) => triText(t);
    const msg = (option: string, isCorrect: boolean) => {
      const t = triples.find((x) => triText(x) === option)!;
      return isCorrect
        ? `Teile jede Seite von ${option} durch die passende Seite von ${baseText}. Kommt jedes Mal derselbe Faktor heraus?`
        : `Teile jede Seite von ${option} durch die passende Seite von ${baseText}: ${factorText(t)}. Die Faktoren sind nicht alle gleich.`;
    };
    const step1 = stepW(
      `Du hast Stäbe mit den Längen ${list.join(", ")} (jede Länge einmal). Aus je drei Stäben legst du ein Dreieck. Welche Dreiecke sind ähnlich zum Dreieck ${baseText}? Wähle alle aus.`,
      [multiChoiceM(rng, rightTri.map(opts), wrongTri.map(opts), msg)],
      `Bei ähnlichen Dreiecken haben alle drei Seiten denselben Faktor zum Dreieck ${baseText}. Teile die Seiten der Reihe nach.`,
      `Ähnlich zu ${baseText} sind ${rightTri.map(triText).join(", ")}.`,
      [
        wl("Faktor prüfen", `Ähnliche Dreiecke gehen durch einen gemeinsamen Faktor auseinander hervor. Teile jede Seite durch die passende Seite von ${baseText}.`),
        ...rightTri.map((t) => wl(triText(t), "Alle drei Faktoren sind gleich.", `${t[0]} : ${base[0]} = ${t[1]} : ${base[1]} = ${t[2]} : ${base[2]} = ${fd(rd(t[0] / base[0], 2))}`)),
      ],
    );
    step1.hintRetry = `Sortiere die Stäbe jedes Dreiecks der Größe nach. Teile die kürzeste Seite durch ${base[0]}. Welche Faktoren ergeben sich für die anderen Seiten?`;
    const badPick = pick(rng, bad);
    const withExtra = near.filter((t) => t.some((v) => extras.includes(v)));
    const goodDistract = [...sample(rng, withExtra, Math.min(2, withExtra.length)), ...sample(rng, [...sim, ...near], 4)].filter((t, i, all) => all.findIndex((u) => triText(u) === triText(t)) === i).slice(0, 3);
    const right2 = triText(badPick);
    const step2 = stepW(
      "Mit einem dieser Stabtripel lässt sich gar kein Dreieck legen. Mit welchem?",
      [choiceM(rng, right2, goodDistract.map(triText), (option) => {
        const t = triples.find((x) => triText(x) === option)!;
        return `Die beiden kürzeren Stäbe von ${option} sind zusammen ${t[0] + t[1]} lang, der längste ${t[2]}. ${t[0] + t[1]} ist größer als ${t[2]}, also schließt sich das Dreieck.`;
      }, 4)],
      "In einem Dreieck müssen die zwei kürzeren Seiten zusammen länger sein als die längste Seite. Prüfe das bei jeder Möglichkeit.",
      `Bei ${right2} sind die zwei kürzeren Seiten zusammen nicht länger als die längste: ${badPick[0]} + ${badPick[1]} = ${badPick[0] + badPick[1]}, aber ${badPick[2]}.`,
      [wl("Dreiecksungleichung", "Zwei Seiten zusammen müssen länger sein als die dritte.", `${badPick[0]} + ${badPick[1]} = ${badPick[0] + badPick[1]}  ≤  ${badPick[2]}`)],
    );
    step2.hintRetry = "Addiere bei jedem Tripel die zwei kleineren Zahlen und vergleiche mit der größten.";
    return { steps: [step1, step2] };
  }
  throw new Error("staebe: keine passende Stabauswahl");
}
export const knobelK9AehnlichkeitBlocks: BlockDef[] = [
  blk("knobel-aehn-schatten", schatten),
  blk("knobel-aehn-din", din),
  blk("knobel-aehn-gulliver", gulliver),
  blk("knobel-aehn-staebe", staebe),
].map(withRows);
