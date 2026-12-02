// Differenzenverfahren für die Entladung eines Kondensators (Übung kond-differenzenverfahren, Jahrgang 12).
//
// Das Format rechnet die Schritte selbst: q_{n+1} = q_n − (q_n / (R · C)) · Δt. Die Aufgabe zeigt eine Tabelle mit
// Schrittnummer, Ladung und Zeit; das Kind trägt die Ladungen ein.
//
// Folgefehler-Prüfung: Die Tabelle trägt `chain` (Dreisatz-Kette, Prüfung in packages/luecken/src/content/dreisatz.ts).
// Die Kette vergleicht jede Zeile mit dem eigenen Wert der Zeile davor: Ist der Wert darüber falsch, der aktuelle Wert
// folgt aber aus diesem falschen Wert, wird die Zeile als Anmerkung „Mit deinem Wert darüber hast du richtig
// weitergerechnet, aber der Wert darüber stimmt noch nicht.“ bewertet (Status remark, kein Fehler). Der erste Fehler
// bleibt als Fehler stehen; die folgenden Zeilen kosten keinen Versuch. Damit reicht ein Rechenfehler in Zeile 1 nicht
// alle folgenden Zeilen durch. `showIf` und die übrigen Mechanismen greifen nur innerhalb eines Schritts bzw. nur für
// Auswahl-/Rechenketten; `table.chain` ist der vorhandene Mechanismus, der Zellen eines Schritts verbindet.
//
// Die Kettenprüfung nutzt ihr eigenes `close` (1e-7 relativ), nicht `relTolerance`. Die Zahlen sind deshalb so gewählt,
// dass alle Tabellenwerte höchstens zwei Nachkommastellen haben und exakt eingetragen werden können. Die Tabellenlücken
// tragen die vorhandene absolute Toleranz `tolerance: 0.01` (gleiche Toleranz in der Kette, Leitlinie 13); sie hält auch
// die Musterlösung beim Anzeigen auf zwei Nachkommastellen. Bei einer Kettenprüfung ersetzt die Kette die Einzelprüfung.
import type { Content, DreisatzChain, GroesseGap, Inline, Level, Mistake, Rng, Step } from "../types";
import { einheitTex, groesseMath } from "./formelLatex";
import { intro, rund, step, texZahl, wahl, zahlGap, zahlText } from "./formatkit";

/** Zahl ohne Gleitkomma-Reste (0,8 statt 0,8000000000000001) */
const sauber = (v: number) => Number(v.toPrecision(12));
/** Größe gesetzt: „τ = 0,2 s“ */
const sg = (n: number, unit: string, symbol?: string, stellen = 4) => groesseMath(zahlText(n, stellen), unit, symbol);
/** Größe als Teil einer bereits gesetzten Formel (ohne Dollarzeichen): „0,2\,\mathsf{s}“ */
const mIn = (n: number, unit: string, stellen = 4) => `${texZahl(n, stellen)}\\,${einheitTex(unit)}`;

export interface DiffSpec {
  /** Anfangsladung in µC */
  q0: number;
  /** Widerstand in kΩ */
  R: number;
  /** Kapazität in µF */
  C: number;
  /** Schrittweite als Bruchteil der Zeitkonstanten: 10 = τ/10, 5 = τ/5 */
  dtTeiler: 5 | 10;
}

export interface DiffWerte {
  /** Zeitkonstante in s */
  tau: number;
  /** Schrittweite in s */
  dt: number;
  /** Faktor je Schritt: 1 − 1/dtTeiler */
  f: number;
  /** Ladungen q_0 bis q_5 in µC */
  q: number[];
}

/** Werte des Differenzenverfahrens: q_{n+1} = q_n · (1 − Δt/(R·C)) */
export function diffWerte(spec: DiffSpec, schritte = 5): DiffWerte {
  const tau = sauber((spec.R * spec.C) / 1000);
  const dt = sauber(tau / spec.dtTeiler);
  const f = sauber(1 - 1 / spec.dtTeiler);
  const q = [spec.q0];
  for (let i = 1; i <= schritte; i++) q.push(sauber(q[i - 1]! * f));
  return { tau, dt, f, q };
}

/** Aufgabe zum Differenzenverfahren; Stufe 1 ein Schritt, Stufe 2 Tabelle und Deutung, Stufe 3 Schrittweite und exakte Lösung */
export function differenzenverfahren(spec: DiffSpec, level: Level, rng: Rng): { intro: Content[]; steps: Step[]; context?: string } {
  const { tau, dt, f, q } = diffWerte(spec, 5);
  const kopf =
    `Ein Kondensator mit ${sg(spec.C, "µF", "C")} entlädt sich über einen Widerstand ${sg(spec.R, "kΩ", "R")}. ` +
    `Die Anfangsladung beträgt ${sg(spec.q0, "µC", "q_0")}, die Zeitkonstante ist ${sg(tau, "s", "τ")}.`;

  if (level === 1) {
    const q1 = q[1]!;
    const delta = sauber(spec.q0 - q1);
    const falscherTeiler = spec.dtTeiler === 10 ? 5 : 10;
    const fehler: NonNullable<GroesseGap["fehler"]> = [
      { value: spec.q0, message: "Die Ladung bleibt nicht gleich. In jedem Schritt fließt Ladung ab, deshalb ist $q_1$ kleiner als $q_0$." },
      { value: sauber(spec.q0 + delta), message: "Beim Entladen wird die Ladung kleiner. Du hast den Betrag der Änderung addiert statt abgezogen." },
      { value: delta, message: "Das ist die abgeflossene Ladung. Gefragt ist die Ladung, die noch auf dem Kondensator ist." },
      { value: sauber(spec.q0 * (1 - 1 / falscherTeiler)), message: `Prüfe die Schrittweite: Im Text steht $\\Delta t = \\frac{\\tau}{${spec.dtTeiler}}$.` },
    ];
    return {
      intro: intro(`${kopf} Für einen Schritt der Weite ${sg(dt, "s", "Δt")} gilt $\\Delta q = -\\frac{q}{R \\cdot C} \\cdot \\Delta t$.`),
      steps: [
        step(
          "Wie viel Ladung ist nach dem ersten Schritt noch auf dem Kondensator?",
          [{ t: "groesse", draw: { gap: "groesse", answer: q1, unit: "µC", unitMode: "any", relTolerance: 0.01, units: ["µC", "mC", "C", "nC"], label: "$q_1 =$", fehler } }],
          "Setze $q_0$, $R$, $C$ und $\\Delta t$ in die Rekursion ein:\n$q_1 = q_0 - q_0 \\cdot \\frac{\\Delta t}{R \\cdot C}$.",
          `$q_1 = ${mIn(spec.q0, "µC")} - ${mIn(spec.q0, "µC")} \\cdot \\frac{${mIn(dt, "s")}}{${mIn(spec.R, "kΩ")} \\cdot ${mIn(spec.C, "µF")}} = ${mIn(q1, "µC")}$`,
        ),
      ],
      context: "Differenzenverfahren, ein Schritt",
    };
  }

  if (level === 2) {
    const q1 = q[1]!;
    const delta1 = sauber(spec.q0 - q1);
    // Nur die erste Zeile trägt gezielte Fehlerhinweise. Ab Zeile 2 übernimmt die Kette die Rückmeldung; eigene
    // mistakes würden dort die Folgefehler-Anmerkung verdrängen.
    const slips: Mistake[] = [
      { value: spec.q0, message: "Die Ladung bleibt nicht gleich. In jedem Schritt fließt Ladung ab." },
      { value: sauber(spec.q0 + delta1), message: "Beim Entladen wird die Ladung kleiner. Du hast den Betrag der Änderung addiert statt abgezogen." },
      { value: delta1, message: "Das ist die abgeflossene Ladung. Gefragt ist die restliche Ladung auf dem Kondensator." },
      { value: sauber(spec.q0 * 0.9), message: "Prüfe die Schrittweite: Die Tabelle rechnet mit $\\Delta t = \\frac{\\tau}{5}$, also mit dem Faktor $1 - 0{,}2 = 0{,}8$." },
    ];
    const head: Inline[][] = [["Schritt $n$"], ["$q$ in $\\mathsf{\\mu C}$"], ["$t$ in $\\mathsf{s}$"]];
    const rows: Inline[][][] = [];
    for (let n = 0; n <= 5; n++) {
      const qZelle: Inline[] = n === 0
        ? [zahlText(spec.q0)]
        : [zahlGap(q[n]!, { tolerance: 0.01, ...(n === 1 ? { mistakes: slips } : {}) })];
      rows.push([[String(n)], qZelle, [zahlText(sauber(n * dt))]]);
    }
    const chain: DreisatzChain = {
      x: q,
      y: q,
      ops: Array.from({ length: 5 }, () => ({ op: "·" as const, n: f })),
    };
    const table: Extract<Content, { t: "table" }> = { t: "table", head, rows, chain };
    const rest = q[5]!;
    const geflossen = sauber(spec.q0 - rest);
    const fehler3: NonNullable<GroesseGap["fehler"]> = [
      { value: rest, message: "Das ist die restliche Ladung. Gefragt ist die Ladung, die abgeflossen ist." },
      { value: spec.q0, message: "Nach fünf Schritten ist Ladung abgeflossen. Ziehe die restliche Ladung von der Anfangsladung ab." },
      { value: sauber(spec.q0 - q[4]!), message: "Das ist die Ladung nach vier Schritten. Gefragt ist die Ladung nach fünf Schritten." },
    ];
    return {
      intro: intro(`${kopf} Die Tabelle rechnet in Schritten von ${sg(dt, "s", "Δt")}.`),
      steps: [
        step(
          "Trage die Ladung nach jedem Schritt ein. Rechne mit dem Wert aus der Zeile davor weiter und gib die Zahl auf zwei Nachkommastellen genau an.",
          [table],
          "In jedem Schritt gilt $q_{n+1} = q_n - q_n \\cdot \\frac{\\Delta t}{R \\cdot C}$. Setze für $q_n$ deinen Wert aus der Zeile davor ein.",
          `Die Werte sind ${q.slice(1).map((v, i) => `$q_{${i + 1}} = ${mIn(v, "µC", 6)}$`).join(", ")}.`,
        ),
        step(
          "Warum werden die Abnahmen von Schritt zu Schritt kleiner?",
          [wahl(rng, "Weil die Ladung von Schritt zu Schritt sinkt und damit auch der Betrag von $\\Delta q$.", [
            { text: "Weil die Schrittweite $\\Delta t$ von Schritt zu Schritt kleiner wird und dadurch jede Änderung weniger Ladung umfasst.", grund: "Die Schrittweite bleibt in der Tabelle gleich. Kleiner wird die Ladung, und mit ihr der Strom $q/(R \\cdot C)$." },
            { text: "Weil der Widerstand $R$ mit der Zeit wächst und den Strom immer stärker bremst.", grund: "Der Widerstand bleibt konstant. Die Ladung sinkt, deshalb wird die Änderung pro Schritt kleiner." },
            { text: "Weil die Kapazität $C$ beim Entladen kleiner wird und weniger Ladung speichern kann.", grund: "Die Kapazität ist eine feste Eigenschaft des Kondensators. Sie ändert sich beim Entladen nicht." },
          ])],
          "Die Änderung pro Schritt ist $\\Delta q = -q \\cdot \\frac{\\Delta t}{R \\cdot C}$. Welche Größe in dieser Formel wird von Schritt zu Schritt kleiner?",
          "Die Ladung $q$ sinkt, also sinkt auch der Betrag der Änderung. $R$, $C$ und $\\Delta t$ bleiben gleich.",
        ),
        step(
          "Wie viel Ladung ist nach den fünf Schritten insgesamt abgeflossen?",
          [{ t: "groesse", draw: { gap: "groesse", answer: geflossen, unit: "µC", unitMode: "any", relTolerance: 0.01, units: ["µC", "mC", "C", "nC"], label: "$q_{\\mathrm{ab}} =$", fehler: fehler3 } }],
          "Die abgeflossene Ladung ist die Differenz aus Anfangsladung und restlicher Ladung.",
          `$q_{\\mathrm{ab}} = ${mIn(spec.q0, "µC", 6)} - ${mIn(rest, "µC", 6)} = ${mIn(geflossen, "µC", 6)}$`,
        ),
      ],
      context: "Differenzenverfahren, Tabelle",
    };
  }

  // Stufe 3: Schrittweite beurteilen, Vergleich mit der exakten Exponentiallösung
  const exact = rund(spec.q0 * Math.exp(-1), 3);
  const halb = rund(spec.q0 * 0.9 ** 10, 3);
  const voll = rund(spec.q0 * 0.8 ** 5, 3);
  const fuenfHalb = rund(spec.q0 * 0.9 ** 5, 3);
  const vollFaktor = texZahl(0.328);
  return {
    intro: intro(`${kopf} Ein Mitschüler modelliert die Entladung mit ${sg(dt, "s", "Δt")} und erhält nach der Zeit $\\tau$ den Wert $${vollFaktor} \\cdot q_0$.`),
    steps: [
      step(
        "Berechne die exakte Ladung nach der Zeit $\\tau$ mit $q(t) = q_0 \\cdot e^{-\\frac{t}{\\tau}}$.",
        [{ t: "groesse", draw: { gap: "groesse", answer: exact, unit: "µC", unitMode: "any", relTolerance: 0.01, units: ["µC", "mC", "C", "nC"], label: "$q(\\tau) =$", fehler: [
          { value: voll, message: "Das ist der Wert mit der Schrittweite $\\Delta t = \\frac{\\tau}{5}$, nicht die exakte Lösung." },
          { value: halb, message: "Das ist der Wert mit halber Schrittweite, nicht die exakte Lösung." },
        ] } }],
        "Setze $t = \\tau$ in die Exponentialfunktion ein. Dann bleibt $e^{-1} \\approx 0{,}368$.",
        `$q(\\tau) = ${mIn(spec.q0, "µC")} \\cdot e^{-1} = ${mIn(exact, "µC")}$`,
      ),
      step(
        "Berechne die Ladung nach der Zeit $\\tau$ mit der halben Schrittweite. Zehn halbe Schritte führen von 0 bis $\\tau$.",
        [{ t: "groesse", draw: { gap: "groesse", answer: halb, unit: "µC", unitMode: "any", relTolerance: 0.01, units: ["µC", "mC", "C", "nC"], label: "$q_{10} =$", fehler: [
          { value: voll, message: "Das ist der Wert mit der vollen Schrittweite $\\Delta t = \\frac{\\tau}{5}$, nicht mit der halben." },
          { value: fuenfHalb, message: "Mit fünf halben Schritten erreichst du erst die halbe Zeit $\\frac{\\tau}{2}$. Für $\\tau$ brauchst du zehn halbe Schritte." },
        ] } }],
        "Ein halber Schritt ist $\\frac{\\tau}{10}$. In jedem halben Schritt wird die Ladung mit $1 - 0{,}1 = 0{,}9$ multipliziert.",
        `$q_{10} = ${mIn(spec.q0, "µC")} \\cdot 0{,}9^{10} \\approx ${mIn(halb, "µC")}$`,
      ),
      step(
        "Wie liegen die drei Werte der Größe nach: der Wert mit voller Schrittweite, der Wert mit halber Schrittweite und die exakte Lösung?",
        [wahl(rng, "Der Wert mit halber Schrittweite liegt zwischen dem Wert mit voller Schrittweite und der exakten Lösung.", [
          { text: "Der Wert mit halber Schrittweite liegt unter dem Wert mit voller Schrittweite, weil kleinere Schritte die Ladung stärker abfallen lassen.", grund: "Kleinere Schritte treffen die Kurve besser: Der Wert mit halber Schrittweite liegt über dem mit voller Schrittweite und unter der exakten Lösung." },
          { text: "Der Wert mit halber Schrittweite liegt über der exakten Lösung, weil das Verfahren die Kurve nach oben verschiebt.", grund: "Das Verfahren nähert sich der exakten Lösung von unten: Mit halber Schrittweite bleibt der Wert noch unter der exakten Lösung." },
          { text: "Alle drei Werte sind gleich, weil die Zeit bis zur Messung gleich bleibt.", grund: "Die Zeit ist gleich, aber die Schrittweite ändert die Näherung: Die drei Werte liegen verschieden hoch." },
        ])],
        `Vergleiche den Wert mit voller Schrittweite $${vollFaktor} \\cdot q_0$, deinen Wert mit halber Schrittweite und die exakte Lösung.`,
        "Mit voller Schrittweite ist der Wert am kleinsten, mit halber Schrittweite liegt er darüber, die exakte Lösung ist am größten.",
      ),
      step(
        "Warum ist die halbe Schrittweite genauer?",
        [wahl(rng, "Mit halber Schrittweite kommt der Wert näher an die exakte Lösung, weil kleinere Schritte die Kurve besser treffen.", [
          { text: "Mit halber Schrittweite wird der Wert genauer, weil dann auch die Zeitkonstante $\\tau$ kleiner wird und die Entladung schneller abläuft.", grund: "Die Zeitkonstante $\\tau = R \\cdot C$ ändert sich nicht. Kleiner wird nur die Schrittweite $\\Delta t$." },
          { text: "Die Schrittweite ändert den Wert nicht, weil die Zeit bis zur Messung gleich bleibt.", grund: "Die Zeit bleibt gleich, aber die Steigung wird in jedem Schritt am Anfang genommen. Kleinere Schritte folgen der Kurve besser." },
          { text: "Mit voller Schrittweite ist der Wert genauer, weil weniger Rechenschritte nötig sind.", grund: "Weniger Schritte bedeuten hier größere Geradenstücke. Die treffen die Kurve schlechter als viele kleine Schritte." },
        ])],
        "Was passiert mit dem Fehler des Verfahrens, wenn $\\Delta t$ kleiner wird?",
        "Der Fehler des Differenzenverfahrens sinkt mit kleinerer Schrittweite. Das Verfahren nähert die Exponentialfunktion mit Geradenstücken an.",
      ),
    ],
    context: "Differenzenverfahren, Schrittweite",
  };
}
