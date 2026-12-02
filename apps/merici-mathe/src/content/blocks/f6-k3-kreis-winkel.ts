// Klasse 6 · Kapitel 3 Kreis und Winkel (3.1 Kreis · 3.2 Winkel · 3.3 Winkel messen · 3.4 Winkel zeichnen).
// Siehe docs/AUFGABEN-LEITFADEN.md.
// Messen: Zeichnung exakt, Geodreieck einblendbar, Antwort mit Toleranz ±2°. Zeichnen: AngleGap (keine Gradanzeige).
// Rechnen: Skizzen sind absichtlich leicht verzerrt und als „nicht maßstäblich“ gekennzeichnet.
// kreis-zeichnen nutzt den Zirkel (CircleGap).

import type { BlockDef, Content, FigureItem, Inline, Level, Mistake, Pt, Rng, Step } from "../types";
import { formatNumber } from "../check";
import {
  angGap, angleAt, angleItems, arc, arcMark, arrange, circle, choiceOf, deg, dirOf, dist, figure, GREEK, jitter, matchNode, mid, mistake, mod360,
  NOT_TO_SCALE, num, pick, polar, poly, pt, randInt, randStep, range, sample, seg, sel, shuffle, sortNode, step, text, triangleFromAngles,
  truthTable, txt, multi, keepsType, type Draft,
} from "./util-f6-k3";
import { completeF6Blocks } from "./util-f6-explain";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";

const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: [1, 2, 3], generate });
const fmt = formatNumber;
const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Ida", "Noah", "Lina", "Ben", "Aylin", "Milan", "Sophie", "Can"];
const POINT_LETTERS = ["A", "B", "C", "D", "E", "F", "P", "Q", "R", "S", "T"];
const SEG_LETTERS = ["a", "b", "c", "e", "f", "s", "t", "u", "v"];
const TOL = 2;
const WRONG_SCALE = "Du hast an der falschen Skala abgelesen. Ist der Winkel spitz oder stumpf?";
const ANGLE_KINDS = "Spitzer Winkel: kleiner als 90°. Stumpfer Winkel: zwischen 90° und 180°.";
/** Fehlerkarte „falsche Skala“ (eigene Erklärung statt der automatischen) */
const scaleMistake = (value: number, message = WRONG_SCALE): Mistake => ({
  ...mistake(value, message), tag: "falsche Skala", code: "winkel.skala",
  why: "Das Geodreieck hat zwei Skalen. Du hast an der Skala abgelesen, die am anderen Schenkel mit 0° beginnt – dort steht die Ergänzung zu 180°.",
  rule: ANGLE_KINDS,
  next: "Schätze zuerst: Ist der Winkel spitz oder stumpf? Lies dann an der Skala ab, die an deinem Anlege-Schenkel mit 0° beginnt.",
});
/** „falsche Skala“ für 180° − v und die Nachbarwerte (Ablesen ±2°) */
const scaleMistakes = (v: number): Mistake[] => [-2, -1, 0, 1, 2].map((k) => scaleMistake(180 - v + k));
/** Fehler beim Umrechnen der Einheit */
const UNIT_RULE = "1 m = 100 cm und 1 cm = 10 mm.";
const unitMistake = (value: number, message: string): Mistake => ({
  ...mistake(value, message), tag: "Einheit vergessen", code: "kreis.einheit",
  why: "Radius bzw. Durchmesser stimmen, aber die Zahl steht noch in der Einheit aus der Aufgabe.", rule: UNIT_RULE,
  next: "Rechne dein Ergebnis in die gefragte Einheit um.",
});

type ChoiceNode = Extract<Content, { t: "choice" }>;
type MatchNode = Extract<Content, { t: "match" }>;
type ChoiceCard = NonNullable<ChoiceNode["mistakes"]>[number];
type MatchCard = NonNullable<MatchNode["mistakes"]>[number];

/** Einfach-/Mehrfachauswahl, deren falsche Optionen eine gezielte Karte erhalten. */
const choiceWith = (rng: Rng, correct: string[], wrong: string[], card: (option: string, index: number) => Omit<ChoiceCard, "option"> | null = () => null): ChoiceNode => {
  const node = choiceOf(rng, correct, wrong) as ChoiceNode;
  const cards: ChoiceCard[] = [];
  node.options.forEach((option, index) => { if (node.answer.includes(index)) return; const item = card(option, index); if (item) cards.push({ ...item, option: index }); });
  if (cards.length) node.mistakes = cards;
  return node;
};

/** Zuordnung, deren falsche Paare eine gezielte Karte erhalten. */
const matchWith = (
  rng: Rng, pairs: { left: string; right: string }[], extraRight: string[],
  card: (leftIndex: number, rightIndex: number, left: string, right: string, correctRight: string) => Omit<MatchCard, "left" | "right"> | null,
): MatchNode => {
  const node = matchNode(rng, pairs, extraRight) as MatchNode;
  const cards: MatchCard[] = [];
  node.left.forEach((left, li) => {
    const correctRight = node.right[node.answer[li]!]!;
    node.right.forEach((right, ri) => { if (node.answer[li] === ri) return; const item = card(li, ri, left, right, correctRight); if (item) cards.push({ ...item, left: li, right: ri }); });
  });
  if (cards.length) node.mistakes = cards;
  return node;
};

/** Maßlinie über die ganze Breite (mit Endstrichen), Maß darunter */
const dimLine = (x0: number, x1: number, y: number, label: string): FigureItem[] => [
  seg([x0, y], [x1, y], { color: "muted" }), seg([x0, y - 0.35], [x0, y + 0.35], { color: "muted" }), seg([x1, y - 0.35], [x1, y + 0.35], { color: "muted" }),
  txt([(x0 + x1) / 2, y + 0.9], label),
];

/** Zahl mit Komma */
const dn = (v: number) => fmt(Math.round(v * 100) / 100);
const cmGap = (answer: number, mistakes: Mistake[] = [], unitName = "cm") => num(answer, { unit: unitName, decimal: true, mistakes });

// ===========================================================================
// 3.1 Kreis
// ===========================================================================

// kreis-begriffe --------------------------------------------------------------

const BEGRIFF_WHY: Record<string, string> = {
  Mittelpunkt: "Der Mittelpunkt ist der eine Punkt in der Mitte – keine Strecke.",
  Radius: "Der Radius läuft vom Mittelpunkt bis zur Kreislinie.",
  Durchmesser: "Der Durchmesser läuft von Rand zu Rand durch den Mittelpunkt.",
  Sehne: "Eine Sehne verbindet zwei Punkte der Kreislinie, geht aber nicht durch den Mittelpunkt.",
  Kreislinie: "Die Kreislinie ist die Linie selbst (k).",
};

const AUSSAGE_WHY: Record<string, string> = {
  "Jeder Durchmesser ist eine Sehne.": "Ein Durchmesser hat beide Enden auf der Kreislinie und geht durch den Mittelpunkt – damit ist er eine Sehne.",
  "Die längste Sehne eines Kreises ist ein Durchmesser.": "Jede Sehne liegt ganz im Kreis; die längste reicht von Rand zu Rand durch den Mittelpunkt.",
  "Ein Durchmesser ist doppelt so lang wie ein Radius.": "Der Durchmesser besteht aus zwei Radien.",
  "Jeder Durchmesser geht durch den Mittelpunkt.": "Das gehört zur Definition des Durchmessers.",
  "Alle Radien eines Kreises sind gleich lang.": "Alle Punkte der Kreislinie sind gleich weit vom Mittelpunkt entfernt.",
  "Alle Punkte der Kreislinie sind gleich weit vom Mittelpunkt entfernt.": "Genau das bedeutet Kreis: fester Abstand vom Mittelpunkt.",
  "Ein Kreis hat unendlich viele Durchmesser.": "Zu jeder Richtung gibt es einen Durchmesser – es gibt unendlich viele Richtungen.",
  "Zwei Radien, die in entgegengesetzte Richtungen zeigen, bilden zusammen einen Durchmesser.": "Sie liegen auf einer Geraden durch den Mittelpunkt und erreichen beide die Kreislinie.",
  "Eine Sehne verbindet zwei Punkte der Kreislinie.": "Das ist die Definition der Sehne.",
  "Jede Sehne ist ein Durchmesser.": "Eine Sehne kann den Mittelpunkt verfehlen – dann ist sie kürzer als ein Durchmesser.",
  "Jede Sehne geht durch den Mittelpunkt.": "Nur die längste Sehne, der Durchmesser, geht durch den Mittelpunkt.",
  "Der Radius ist doppelt so lang wie der Durchmesser.": "Es ist umgekehrt: Der Durchmesser ist doppelt so lang wie der Radius.",
  "Ein Kreis hat genau zwei Radien.": "Vom Mittelpunkt gehen Radien in alle Richtungen – unendlich viele.",
  "Der Mittelpunkt liegt auf der Kreislinie.": "Der Mittelpunkt liegt in der Mitte; die Kreislinie hat von ihm überall denselben Abstand.",
  "Eine Sehne kann länger als ein Durchmesser sein.": "Der Durchmesser ist die längste Sehne.",
  "Ein Radius verbindet zwei Punkte der Kreislinie.": "Der Radius beginnt im Mittelpunkt, nicht auf der Kreislinie.",
  "Zwei verschiedene Durchmesser eines Kreises können verschieden lang sein.": "Beide sind doppelt so lang wie der Radius – also gleich lang.",
};

function kreisBegriffe(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const TRUE = [
      "Jeder Durchmesser ist eine Sehne.",
      "Die längste Sehne eines Kreises ist ein Durchmesser.",
      "Ein Durchmesser ist doppelt so lang wie ein Radius.",
      "Jeder Durchmesser geht durch den Mittelpunkt.",
      "Alle Radien eines Kreises sind gleich lang.",
      "Alle Punkte der Kreislinie sind gleich weit vom Mittelpunkt entfernt.",
      "Ein Kreis hat unendlich viele Durchmesser.",
      "Zwei Radien, die in entgegengesetzte Richtungen zeigen, bilden zusammen einen Durchmesser.",
      "Eine Sehne verbindet zwei Punkte der Kreislinie.",
    ];
    const FALSE = [
      "Jede Sehne ist ein Durchmesser.",
      "Jede Sehne geht durch den Mittelpunkt.",
      "Der Radius ist doppelt so lang wie der Durchmesser.",
      "Ein Kreis hat genau zwei Radien.",
      "Der Mittelpunkt liegt auf der Kreislinie.",
      "Eine Sehne kann länger als ein Durchmesser sein.",
      "Ein Radius verbindet zwei Punkte der Kreislinie.",
      "Zwei verschiedene Durchmesser eines Kreises können verschieden lang sein.",
    ];
    const nTrue = randInt(rng, 1, 3);
    const rows = shuffle(rng, [...sample(rng, TRUE, nTrue).map((t) => ({ text: t, ok: true })), ...sample(rng, FALSE, 4 - nTrue).map((t) => ({ text: t, ok: false }))]);
    const tb = truthTable(rows) as Extract<Content, { t: "table" }>;
    rows.forEach((r, i) => {
      const cell = tb.rows[i]![1]![0];
      if (cell && typeof cell === "object" && "gap" in cell && cell.gap === "select") {
        cell.mistakes = [{ option: r.ok ? 1 : 0, message: "Prüfe die Aussage an der Zeichnung noch einmal.", why: AUSSAGE_WHY[r.text], tag: "Aussage geprüft", next: "Suche das beschriebene Element im Kreis." }];
      }
    });
    return {
      steps: [{ ...step(
        "Stimmt die Aussage? Entscheide für jede Zeile.",
        [tb],
        "Zeichne einen Kreis mit Mittelpunkt, Radius, Durchmesser und Sehne. Lies jede Aussage und suche die Teile dazu in deiner Skizze.",
        rows.map((r) => `${r.text} – ${r.ok ? "stimmt" : "stimmt nicht"}`).join(" · "),
      ), hintRetry: `Prüfe zuerst die Zeile „${rows[0]!.text}“ Welchen Teil des Kreises beschreibt sie?` }],
    };
  }
  const R = randInt(rng, 4, 6);
  const M: Pt = [0, 0];
  const [centerName] = sample(rng, POINT_LETTERS.filter((l) => l !== "M"), 3);
  const [la, lb, lc] = sample(rng, SEG_LETTERS, 3);
  const t1 = randInt(rng, 0, 35) * 10;
  let t2 = 0;
  do t2 = randInt(rng, 0, 17) * 10; while (Math.min(Math.abs(mod360(t2 - t1)), Math.abs(mod360(t2 + 180 - t1)), 360 - Math.abs(mod360(t2 - t1)), 360 - Math.abs(mod360(t2 + 180 - t1))) < 40);
  // Namen neben die Strecken (Durchmesser bei ¾ der Länge, damit nichts auf dem Mittelpunkt liegt)
  const beside = (at: Pt, d: number, name: string) => txt(polar(at, 0.75, d + 90), name);
  const items: FigureItem[] = [
    circle(M, R),
    seg(M, polar(M, R, t1)), beside(polar(M, R * 0.55, t1), t1, la),
    seg(polar(M, R, t2), polar(M, R, t2 + 180)), beside(polar(M, R * 0.6, t2), t2, lb),
    pt(M, centerName),
  ];
  const used = [t1, t2, t2 + 180];
  const pairs = [
    { left: `Punkt ${centerName}`, right: "Mittelpunkt" },
    { left: `Strecke ${la}`, right: "Radius" },
    { left: `Strecke ${lb}`, right: "Durchmesser" },
  ];
  if (level === 2) {
    // Sehne: nicht durch den Mittelpunkt, weit weg von den anderen Strecken
    let s1 = 0, s2 = 0;
    for (let i = 0; i < 200; i++) {
      s1 = randInt(rng, 0, 35) * 10;
      s2 = s1 + randInt(rng, 6, 13) * 10;
      const midDir = (s1 + s2) / 2;
      const gapTo = (d: number, t: number) => Math.abs(((mod360(d - t) + 180) % 360) - 180);
      // Mitte der Sehne weit weg von den Strecken, Sehnenenden mindestens 25° neben den Enden von Radius und Durchmesser
      const far = [t1, t2, t2 + 180].every((t) => gapTo(midDir, t) > 50 && gapTo(s1, t) >= 25 && gapTo(s2, t) >= 25);
      if (far) break;
    }
    const c1 = polar(M, R, s1), c2 = polar(M, R, s2);
    const cm: Pt = [(c1[0] + c2[0]) / 2, (c1[1] + c2[1]) / 2];
    items.splice(5, 0, seg(c1, c2), txt(polar(cm, 0.7, (s1 + s2) / 2 + 180), lc));
    used.push(s1, s2);
    // Name der Kreislinie außen, weit weg von allen Strecken-Enden
    let best = 0, bestGap = -1;
    for (let d = 0; d < 360; d += 15) {
      const gap = Math.min(...used.map((u) => Math.abs(((mod360(d - u) + 180) % 360) - 180)));
      if (gap > bestGap) { bestGap = gap; best = d; }
    }
    items.push(txt(polar(M, R + 0.8, best), "k"));
    pairs.push({ left: `Strecke ${lc}`, right: "Sehne" }, { left: "Linie k", right: "Kreislinie" });
  }
  const shown = shuffle(rng, pairs);
  return {
    steps: [{ ...step(
      "Ordne jedem Teil der Zeichnung den richtigen Fachbegriff zu.",
      [figure(items, { margin: 1.8 }), matchWith(rng, shown, [], (_li, _ri, l, r, correctRight) => ({
        message: `„${l}“ und „${r}“ passen nicht zusammen.`,
        why: BEGRIFF_WHY[correctRight], tag: "Fachbegriff",
        next: `Suche ${correctRight === "Kreislinie" ? "die Linie" : "das Element"} direkt in der Zeichnung.`,
      }))],
      level === 1 ? `Welche der Strecken ${la} und ${lb} geht durch ${centerName}? Bei welcher liegen beide Enden auf der Kreislinie?` : `Welche der Strecken ${lb} und ${lc} geht durch den Punkt ${centerName}?`,
      pairs.map((p) => `${p.left}: ${p.right}`).join(" · "),
    ), hintRetry: level === 1 ? "Eine Strecke kann im Mittelpunkt beginnen oder durch ihn hindurchgehen. Prüfe bei jeder Strecke, wo ihre Enden liegen." : "Eine Strecke kann durch den Mittelpunkt gehen oder ihn verfehlen. Prüfe bei jeder Strecke, wo ihre Enden und der Mittelpunkt liegen." }],
  };
}

// kreis-radius-durchmesser ----------------------------------------------------

const R_TO_D = "Der Durchmesser ist doppelt so lang wie der Radius.";
const D_TO_R = "Der Radius ist halb so lang wie der Durchmesser.";

/** „Radius statt Durchmesser“ – ohne Ziffern, damit kein Lösungs-Leak entsteht */
const rToDCard = (value: number): Mistake => ({
  ...mistake(value, R_TO_D), tag: "Radius statt Durchmesser",
  why: "Du hast den Radius genommen. Der Durchmesser besteht aus zwei Radien.",
  next: "Verdopple den Radius.",
});
/** „Durchmesser statt Radius“ – ohne Ziffern, damit kein Lösungs-Leak entsteht */
const dToRCard = (value: number): Mistake => ({
  ...mistake(value, D_TO_R), tag: "Durchmesser statt Radius",
  why: "Du hast den Durchmesser genommen. Der Radius ist die Hälfte davon.",
  next: "Halbiere den Durchmesser.",
});

function rdRow(r: number, unitName: string, giveR: boolean): Inline[][] {
  const d = 2 * r;
  return giveR
    ? [[`${dn(r)} ${unitName}`], [cmGap(d, [rToDCard(r / 2), rToDCard(r)], unitName)]]
    : [[cmGap(r, [dToRCard(2 * d), dToRCard(d)], unitName)], [`${dn(d)} ${unitName}`]];
}

function kreisRadiusDurchmesser(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const rows: Inline[][][] = [];
    const entries: { v: number; unit: string; giveR: boolean }[] = [];
    const used = new Set<number>();
    const dirs = shuffle(rng, [true, false, rng() < 0.5]);
    for (let i = 0; i < 3; i++) {
      let r = 0, unitName = "cm";
      do {
        if (level === 1) r = randInt(rng, 1, 25);
        else {
          unitName = pick(rng, ["cm", "cm", "mm", "m"]);
          r = pick(rng, [randInt(rng, 1, 15) + 0.5, randInt(rng, 2, 40) / 2, randInt(rng, 11, 60)]);
          if (!dirs[i] && Number.isInteger(r) && rng() < 0.6) r += 0.5; // d ungerade → r mit Komma
        }
      } while (used.has(r));
      used.add(r);
      entries.push({ v: r, unit: unitName, giveR: dirs[i]! });
      rows.push(rdRow(r, unitName, dirs[i]));
    }
    const e0 = entries[0]!;
    const firstGiven = e0.giveR ? e0.v : 2 * e0.v;
    return {
      steps: [{ ...step(
        "Ergänze die Tabelle.",
        [{ t: "table", head: [["Radius r"], ["Durchmesser d"]], rows }],
        `In der ersten Zeile ist ${e0.giveR ? "r" : "d"} = ${dn(firstGiven)} ${e0.unit} gegeben. Wie kommst du damit auf ${e0.giveR ? "d" : "r"}?`,
        "d = 2 · r und r = d : 2",
      ), hintRetry: e0.giveR ? `Der Durchmesser ist doppelt so lang wie der Radius. Rechne 2 · ${dn(firstGiven)} ${e0.unit}.` : `Der Radius ist halb so lang wie der Durchmesser. Rechne ${dn(firstGiven)} ${e0.unit} : 2.` }],
    };
  }
  // Stufe 3: Einheit wechseln oder Kreise im Alltag
  const kim = choiceWith(rng, ["Kim hat halbiert statt verdoppelt."], ["Kim hat mit cm statt mm gerechnet.", "Nichts."], (option) => ({
    message: option === "Nichts." ? "Kim hat nicht richtig gerechnet." : "Die Einheit ist richtig gewählt.",
    why: option === "Nichts." ? "Der Durchmesser ist doppelt so lang wie der Radius; Kim hat den Radius geteilt." : "Kim rechnet durchgehend in Millimetern. Falsch ist die Rechenart.",
    tag: option === "Nichts." ? "Rechenart geprüft" : "Einheit geprüft",
    next: "Verdopple den Radius statt zu halbieren.",
  }));
  const kimStep = { ...step(
    "Kim rechnet bei r = 8 mm: d = 8 mm : 2 = 4 mm. Was ist falsch?",
    [kim],
    "Prüfe Kims Rechnung mit r = 8 mm. Muss d größer oder kleiner als 8 mm sein?",
    "Der Durchmesser ist doppelt so lang wie der Radius: d = 2 · 8 mm = 16 mm.",
  ), hintRetry: "Ein Kreis mit r = 8 mm hat zwei Radien nebeneinander: 8 mm und noch einmal 8 mm." };
  if (rng() < 0.45) {
    const kind = randInt(rng, 0, 2);
    const who = pick(rng, NAMES);
    if (kind === 0) {
      const rmm = rng() < 0.5 ? randInt(rng, 11, 75) : 5 * randInt(rng, 3, 16);
      const dcm = (2 * rmm) / 10;
      return {
        steps: [kimStep, { ...step(
          `${who} zeichnet einen Kreis mit dem Radius r = ${rmm} mm. Wie groß ist der Durchmesser in cm?`,
          [text("d = ", cmGap(dcm, [unitMistake(2 * rmm, "Das ist der Durchmesser in mm. Rechne noch in cm um."), { ...rToDCard(rmm / 10), why: "Du hast nur den Radius in Zentimeter umgerechnet. Gesucht ist der Durchmesser." }, { ...rToDCard(rmm / 20), why: "Du hast den Radius halbiert statt den Durchmesser zu berechnen." }]))],
          `Der Radius ist ${rmm} mm, gesucht ist d in cm. In welcher Einheit rechnest du zuerst?`,
          `d = 2 · ${rmm} mm = ${2 * rmm} mm = ${dn(dcm)} cm`,
        ), hintRetry: `Der Durchmesser in Millimetern ist 2 · ${rmm} mm = ${2 * rmm} mm. Danach rechnest du in Zentimeter um.` }],
        context: "zeichnen: r in mm",
      };
    }
    if (kind === 1) {
      const dcm = randInt(rng, 3, 30) + (rng() < 0.4 ? 0.2 * randInt(rng, 1, 4) : 0);
      const rmm = Math.round(dcm * 5);
      return {
        steps: [kimStep, { ...step(
          `${who} soll einen Kreis mit dem Durchmesser d = ${dn(dcm)} cm zeichnen. Wie weit muss der Zirkel geöffnet sein? Gib den Radius in mm an.`,
          [text("r = ", num(rmm, { unit: "mm", decimal: true, mistakes: [{ ...dToRCard(Math.round(dcm * 10)), why: "Du hast nur in Millimeter umgerechnet. Der Zirkel wird auf den halben Durchmesser eingestellt.", next: "Halbiere den Durchmesser." }, unitMistake(dcm / 2, "Das ist der Radius in cm. Rechne noch in mm um.")] }))],
          `Der Durchmesser ist ${dn(dcm)} cm, gesucht ist r in mm. In welcher Einheit rechnest du zuerst?`,
          `r = ${dn(dcm)} cm : 2 = ${dn(dcm / 2)} cm = ${rmm} mm`,
        ), hintRetry: `Halbiere zuerst den Durchmesser: ${dn(dcm)} cm : 2 = ${dn(dcm / 2)} cm. Danach rechnest du in Millimeter um.` }],
        context: "zeichnen: d in cm",
      };
    }
    const rcm = randInt(rng, 2, 15) + (rng() < 0.5 ? 0.5 : 0);
    return {
      steps: [kimStep, { ...step(
        `Ein Kreis hat den Radius r = ${dn(rcm)} cm. Wie groß ist der Durchmesser in mm?`,
        [text("d = ", num(rcm * 20, { unit: "mm", mistakes: [{ ...rToDCard(rcm * 10), why: "Das ist nur der Radius in Millimeter. Gesucht ist der Durchmesser.", next: "Verdopple den Radius." }, unitMistake(rcm * 2, "Das ist der Durchmesser in cm. Rechne noch in mm um.")] }))],
        `Der Radius ist ${dn(rcm)} cm, gesucht ist d in mm. In welcher Einheit rechnest du zuerst?`,
        `d = 2 · ${dn(rcm)} cm = ${dn(2 * rcm)} cm = ${rcm * 20} mm`,
      ), hintRetry: `Verdopple zuerst den Radius: 2 · ${dn(rcm)} cm = ${dn(2 * rcm)} cm. Danach rechnest du in Millimeter um.` }],
      context: "rechnen: r in cm",
    };
  }
  // Alltag: meist mit Einheitenwechsel
  type U = "mm" | "cm" | "m";
  const CONV: Record<U, number> = { mm: 1, cm: 10, m: 1000 };
  const CTX: { ctx: string; give: "r" | "d"; unit: U; values: number[]; ask: U[]; text: (v: string) => string }[] = [
    { ctx: "manege", give: "d", unit: "m", values: [9, 10, 11, 12, 13], ask: ["m", "cm"], text: (v) => `Die Manege eines Zirkus ist ein Kreis mit dem Durchmesser ${v}.` },
    { ctx: "riesenrad", give: "d", unit: "m", values: [40, 45, 48, 50, 55, 60, 64, 70], ask: ["m"], text: (v) => `Ein Riesenrad hat einen Durchmesser von ${v}. Die Speichen reichen von der Mitte bis zu den Gondeln.` },
    { ctx: "kreisverkehr", give: "r", unit: "m", values: [12, 14, 15, 16, 18, 20, 22, 25], ask: ["m"], text: (v) => `Die runde Mittelinsel eines Kreisverkehrs hat einen Radius von ${v}.` },
    { ctx: "pizza", give: "d", unit: "cm", values: [26, 28, 30, 32, 33, 36], ask: ["cm", "mm"], text: (v) => `Eine runde Pizza hat einen Durchmesser von ${v}.` },
    { ctx: "uhr", give: "r", unit: "cm", values: [9, 10, 12, 13, 15, 16, 18], ask: ["cm", "mm"], text: (v) => `Der Minutenzeiger einer Wanduhr reicht genau bis zum Rand des Zifferblatts und ist ${v} lang.` },
    { ctx: "beet", give: "r", unit: "m", values: [1.2, 1.5, 1.8, 2, 2.5, 3], ask: ["m", "cm"], text: (v) => `Ein rundes Blumenbeet im Schulgarten hat einen Radius von ${v}.` },
    { ctx: "trampolin", give: "d", unit: "m", values: [2.4, 3, 3.6, 4.2, 4.8], ask: ["cm", "m"], text: (v) => `Ein rundes Gartentrampolin hat einen Durchmesser von ${v}.` },
    { ctx: "cd", give: "d", unit: "cm", values: [8, 12], ask: ["mm"], text: (v) => `Eine CD hat einen Durchmesser von ${v}.` },
    { ctx: "muenze", give: "d", unit: "mm", values: [16, 19, 22, 23, 24, 26], ask: ["mm", "cm"], text: (v) => `Eine Münze hat einen Durchmesser von etwa ${v}.` },
    { ctx: "teller", give: "d", unit: "cm", values: [20, 22, 24, 26, 27, 28], ask: ["mm", "cm"], text: (v) => `Ein Teller hat einen Durchmesser von ${v}.` },
    { ctx: "brunnen", give: "r", unit: "m", values: [2.5, 3, 3.5, 4, 4.5, 5], ask: ["m", "cm"], text: (v) => `Ein runder Brunnen auf dem Marktplatz hat einen Radius von ${v}.` },
    { ctx: "dose", give: "d", unit: "cm", values: [7, 7.4, 8, 9, 10], ask: ["mm"], text: (v) => `Eine Konservendose hat einen Durchmesser von ${v}.` },
  ];
  const c = pick(rng, CTX);
  const v = pick(rng, c.values);
  const t = pick(rng, c.ask);
  const askR = c.give === "d";
  const same = c.give === "d" ? v / 2 : 2 * v; // in der Ausgangseinheit
  const ans = Math.round(((same * CONV[c.unit]) / CONV[t]) * 1000) / 1000;
  const wrongRel = Math.round((((c.give === "d" ? 2 * v : v / 2) * CONV[c.unit]) / CONV[t]) * 1000) / 1000;
  const mistakes: Mistake[] = [askR ? dToRCard(wrongRel) : rToDCard(wrongRel)];
  if (t !== c.unit) mistakes.push(unitMistake(same, `Das ist der ${askR ? "Radius" : "Durchmesser"} in ${c.unit}. Rechne noch in ${t} um.`));
  const name = askR ? "der Radius" : "der Durchmesser";
  return {
    intro: [text(c.text(`${dn(v)} ${c.unit}`))],
    steps: [kimStep, { ...step(
      `Wie groß ist ${name} in ${t}?`,
      [text("Antwort: ", cmGap(ans, mistakes, t))],
      `Ist der Radius oder der Durchmesser gegeben? ${t !== c.unit ? `Rechne am Ende in ${t} um (1 cm = 10 mm, 1 m = 100 cm).` : ""}`.trim(),
      `${askR ? "r" : "d"} = ${dn(v)} ${c.unit} ${askR ? ": 2" : "· 2"} = ${dn(same)} ${c.unit}${t !== c.unit ? ` = ${dn(ans)} ${t}` : ""}`,
    ), ...(t !== c.unit ? { hintRetry: askR ? `Halbiere zuerst den Durchmesser: ${dn(v)} ${c.unit} : 2 = ${dn(same)} ${c.unit}. Danach rechnest du in ${t} um.` : `Verdopple zuerst den Radius: 2 · ${dn(v)} ${c.unit} = ${dn(same)} ${c.unit}. Danach rechnest du in ${t} um.` } : {}) }],
    context: "alltag: " + c.ctx,
  };
}

// kreis-masse-ablesen ---------------------------------------------------------

const BOX = "1 Kästchen = 0,5 cm";
const COUNT_BOX = "Ein Kästchen ist 0,5 cm lang, nicht 1 cm.";
/** „Kästchen statt cm“ mit Handgriff – „zwei“ als Wort, damit kein Lösungs-Leak entsteht */
const boxCountMistake = (value: number, which = "", message = COUNT_BOX): Mistake => ({
  ...mistake(value, message), tag: "Kästchen statt cm",
  why: `Du hast die Kästchenzahl${which ? ` von ${which}` : ""} als Zentimeter gelesen. Zwei Kästchen sind ein Zentimeter.`,
  next: "Teile die Kästchenzahl durch zwei.",
});

function kreisMasseAblesen(level: Level, rng: Rng): Draft {
  const W = 18, H = 14;
  if (level === 1) {
    const k = randInt(rng, 2, 7);
    const M: Pt = [randInt(rng, k + 1, W - k - 1), randInt(rng, k + 1, H - k - 1)];
    const askD = rng() < 0.5;
    const items: FigureItem[] = [circle(M, k), pt(M, "M")];
    const fig: Content = { t: "figure", width: W, height: H, grid: true, items };
    return {
      intro: [text(`Die Kästchen sind 5 mm groß: ${BOX}.`)],
      steps: [
        step(
          "Wie viele Kästchen ist die Kreislinie vom Mittelpunkt entfernt?",
          [fig, text("Radius: ", num(k, { unit: "Kästchen", mistakes: [{ ...mistake(2 * k, "Das ist der Durchmesser. Zähle nur von M bis zur Kreislinie."), tag: "Durchmesser statt Radius", why: "Der Durchmesser geht in beide Richtungen bis zur Kreislinie.", next: "Zähle nur von M bis zur Kreislinie." }] }))],
          "Suche den Punkt der Kreislinie rechts neben M. Zähle die Kästchen dazwischen.",
          `Von M bis zur Kreislinie sind es ${k} Kästchen.`,
        ),
        askD
          ? { ...step("Gib den Durchmesser in mm an.", [fig, text("d = ", num(10 * k, { unit: "mm", mistakes: [{ ...mistake(5 * k, "Das ist der Radius in mm. Der Durchmesser ist doppelt so lang."), tag: "Radius statt Durchmesser", why: "Du hast nur den Radius in Millimeter umgerechnet.", next: "Verdopple den Radius." }, { ...mistake(2 * k, "Das ist die Zahl der Kästchen. Ein Kästchen ist 5 mm lang."), tag: "Kästchen statt mm", why: "Du hast nur die Kästchen gezählt. Jedes Kästchen ist 5 mm lang.", next: "Rechne die Kästchenzahl mal fünf." }, { ...mistake(k, "Das ist der Durchmesser in cm. Rechne in mm um."), tag: "Einheit vergessen", why: "Der Wert in Zentimeter muss noch in Millimeter umgerechnet werden.", next: "Rechne in Millimeter um." }] }))], "Ein Kästchen ist 5 mm lang. Wie viele Kästchen hat der Durchmesser?", `d = 2 · ${k} Kästchen = ${2 * k} Kästchen = ${10 * k} mm`), hintRetry: `Der Durchmesser hat ${2 * k} Kästchen, denn ${k} Kästchen gehen von M bis zum Rand. Jedes Kästchen ist 5 mm lang.` }
          : { ...step("Gib den Radius in cm an.", [fig, text("r = ", cmGap(k / 2, [boxCountMistake(k), { ...mistake(5 * k, "Das ist der Radius in mm. Gesucht ist cm."), tag: "Einheit vergessen", why: "Der Wert in Millimeter muss noch in Zentimeter umgerechnet werden.", next: "Rechne in Zentimeter um." }]))], "2 Kästchen sind 1 cm.", `r = ${k} Kästchen = ${dn(k / 2)} cm`), hintRetry: `Von M bis zur Kreislinie sind es ${k} Kästchen. Zwei Kästchen sind ein Zentimeter.` },
      ],
    };
  }
  if (level === 2) {
    const n = rng() < 0.5 ? 2 : 3;
    let radii: number[] = [];
    do radii = sample(rng, range(1, 7), n).sort((a, b) => a - b); while (radii.some((r, i) => i > 0 && r - radii[i - 1] < 2));
    const R = radii[n - 1];
    const M: Pt = [randInt(rng, R + 2, W - R - 2), randInt(rng, R + 1, H - R - 1)];
    const names = ["k₁", "k₂", "k₃"];
    const angles = shuffle(rng, [40, 140, 220, 320]);
    const items: FigureItem[] = [...radii.map((r) => circle(M, r)), ...radii.map((r, i) => txt(polar(M, r + 0.55, angles[i]), names[i])), pt(M, "M")];
    const asks = sample(rng, range(0, n - 1), 2).sort((a, b) => a - b);
    const kinds = [rng() < 0.5, rng() < 0.5];
    const parts: Content[] = asks.map((i, j) => (kinds[j]
      ? text(`Durchmesser von ${names[i]}: d = `, cmGap(radii[i], [boxCountMistake(2 * radii[i], names[i]!, "Das sind Kästchen. Zwei Kästchen sind ein Zentimeter."), { ...mistake(radii[i] / 2, "Das ist der Radius."), tag: "Radius statt Durchmesser", why: "Der Durchmesser ist doppelt so lang wie der Radius.", next: "Verdopple den Radius." }]))
      : text(`Radius von ${names[i]}: r = `, cmGap(radii[i] / 2, [{ ...mistake(radii[i], "Das ist der Durchmesser – oder hast du Kästchen als cm gezählt?"), tag: "Durchmesser statt Radius", why: "Der Durchmesser ist doppelt so lang wie der Radius.", next: "Halbiere den Durchmesser." }, boxCountMistake(radii[i] * 2, names[i]!, "Das ist der Durchmesser in Kästchen.")]))));
    return {
      intro: [text(`Die Kreise haben denselben Mittelpunkt M. ${BOX}.`)],
      steps: [{ ...step(
        "Bestimme die gesuchten Maße in cm.",
        [{ t: "figure", width: W, height: H, grid: true, items }, ...parts],
        `Zähle die Kästchen von M bis zur Kreislinie von ${asks.map((i) => names[i]).join(" und ")}. Rechne sie dann in cm um.`,
        asks.map((i, j) => `${names[i]}: r = ${radii[i]} Kästchen = ${dn(radii[i] / 2)} cm${kinds[j] ? `, d = ${dn(radii[i])} cm` : ""}`).join(" · "),
      ), hintRetry: `Beginne mit ${names[asks[0]!]}. Ein Kästchen ist 0,5 cm lang, zähle ${kinds[0] ? "die Kästchen durch M von Rand zu Rand" : "die Kästchen von M bis zur Kreislinie"}.` }],
    };
  }
  // Stufe 3: Kästchenpapier, ein Teil ist abgerissen – der letzte Kreis ist nur über die Nachbarkreise erschließbar
  const cy = randInt(rng, 6, 7), ox = randInt(rng, 1, 2); // Lage auf dem Papier
  if (rng() < 0.5) {
    // drei Kreise in einer Reihe; k₁, k₂ ablesbar, von k₃ nur der Anfang (Papier rechts abgerissen)
    let a = 0, b = 0, c = 0;
    do { a = randInt(rng, 2, 4); b = randInt(rng, 2, 4); c = randInt(rng, 2, 5); } while (a === b && b === c);
    const L = a + b + c; // Gesamtlänge in cm (Durchmesser 2a Kästchen = a cm)
    const x3 = ox + 2 * a + 2 * b + c;
    const items: FigureItem[] = [
      circle([ox + a, cy], a), circle([ox + 2 * a + b, cy], b), arc([x3, cy], c, 125, 235),
      pt([ox + a, cy], "M₁"), pt([ox + 2 * a + b, cy], "M₂"),
      txt([ox + a, cy - a - 0.7], "k₁"), txt([ox + 2 * a + b, cy - b - 0.7], "k₂"), txt([x3 - c + 1.1, cy - 1.2], "k₃"),
    ];
    const FW = Math.ceil(x3 - c * Math.cos((55 * Math.PI) / 180)) + 1;
    const askD3 = rng() < 0.4;
    return {
      intro: [text(`Drei Kreise liegen in einer Reihe und berühren sich. Zusammen sind sie ${L} cm lang. Das Kästchenpapier ist rechts abgerissen. ${BOX}.`)],
      steps: [
        { ...step(
          "Lies die Durchmesser von k₁ und k₂ in cm ab.",
          [{ t: "figure", width: FW, height: 13, grid: true, items }, text("k₁: d = ", cmGap(a, [boxCountMistake(2 * a, "k₁"), { ...mistake(a / 2, "Das ist der Radius von k₁."), tag: "Radius statt Durchmesser", why: "Der Durchmesser geht von Rand zu Rand durch den Mittelpunkt.", next: "Verdopple den Radius von k₁." }]), "   k₂: d = ", cmGap(b, [boxCountMistake(2 * b, "k₂", "Das sind Kästchen. Zwei Kästchen sind ein Zentimeter."), { ...mistake(b / 2, "Das ist der Radius von k₂."), tag: "Radius statt Durchmesser", why: "Der Durchmesser geht von Rand zu Rand durch M₂.", next: "Verdopple den Radius von k₂." }]))],
          "Zähle die Kästchen von Rand zu Rand durch den Mittelpunkt. Wie viele cm sind 2 Kästchen?",
          `k₁: ${2 * a} Kästchen = ${a} cm, k₂: ${2 * b} Kästchen = ${b} cm`,
        ), hintRetry: "Zähle bei k₁ die Kästchen zwischen den Rändern durch M₁. Danach teilst du diese Zahl durch zwei." },
        askD3
          ? { ...step(
            "Wie groß ist der Durchmesser von k₃?",
            [{ t: "figure", width: FW, height: 13, grid: true, items }, text("k₃: d = ", cmGap(c, [{ ...mistake(c / 2, "Das ist der Radius von k₃."), tag: "Radius statt Durchmesser", why: "Der Durchmesser ist doppelt so lang wie der Radius.", next: "Verdopple den Radius von k₃." }, { ...mistake(L - a / 2 - b / 2, "Die Kreise k₁ und k₂ nehmen ihren ganzen Durchmesser ein, nicht nur den Radius."), tag: "Radius statt Durchmesser", why: "Die Gesamtlänge besteht aus den drei Durchmessern, nicht aus Radien.", next: "Rechne mit den Durchmessern von k₁ und k₂." }]))],
            `Die ${L} cm bestehen aus drei Durchmessern. Welche zwei kennst du schon?`,
            `d₃ = ${L} cm − ${a} cm − ${b} cm = ${c} cm`,
          ), hintRetry: `Die Gesamtlänge ${L} cm besteht aus den drei Durchmessern. Ziehe die beiden bekannten Durchmesser nacheinander ab.` }
          : { ...step(
            "Wie groß ist der Radius von k₃?",
            [{ t: "figure", width: FW, height: 13, grid: true, items }, text("k₃: r = ", cmGap(c / 2, [{ ...mistake(c, "Das ist der Durchmesser von k₃."), tag: "Durchmesser statt Radius", why: "Der Radius ist die Hälfte des Durchmessers.", next: "Halbiere den Durchmesser von k₃." }, { ...mistake(L - a / 2 - b / 2, "Die Kreise k₁ und k₂ nehmen ihren ganzen Durchmesser ein, nicht nur den Radius."), tag: "Radius statt Durchmesser", why: "Die Gesamtlänge besteht aus den drei Durchmessern, nicht aus Radien.", next: "Rechne mit den Durchmessern von k₁ und k₂." }]))],
            `Die ${L} cm bestehen aus drei Durchmessern. Welche zwei kennst du schon?`,
            `d₃ = ${L} cm − ${a} cm − ${b} cm = ${c} cm, also r = ${dn(c / 2)} cm`,
          ), hintRetry: `Die Gesamtlänge ${L} cm besteht aus den drei Durchmessern. Ziehe die beiden bekannten Durchmesser ab, danach halbierst du den Rest.` },
      ],
      context: "reihe",
    };
  }
  // zwei Kreise berühren sich von außen; k₁ ablesbar, von k₂ nur ein Bogen, Abstand der Mittelpunkte gegeben
  let a = 0, c = 0;
  do { a = randInt(rng, 2, 5); c = randInt(rng, 3, 8); } while (a === c);
  const D = (a + c) / 2; // Abstand M₁M₂ in cm
  const M1: Pt = [ox + a, cy];
  const x2 = M1[0] + a + c;
  const items: FigureItem[] = [circle(M1, a), pt(M1, "M₁"), txt([M1[0], cy - a - 0.7], "k₁"), arc([x2, cy], c, 145, 215), txt([x2 - c * Math.cos((35 * Math.PI) / 180) + 0.3, cy - c * Math.sin((35 * Math.PI) / 180) - 0.6], "k₂")];
  const FW = Math.ceil(x2 - c * Math.cos((35 * Math.PI) / 180)) + 1;
  return {
    intro: [text(`Die Kreise k₁ und k₂ berühren sich von außen. Ihre Mittelpunkte M₁ und M₂ sind ${dn(D)} cm voneinander entfernt. Das Kästchenpapier ist rechts abgerissen, M₂ fehlt. ${BOX}.`)],
    steps: [
      step(
        "Lies den Radius von k₁ in cm ab.",
        [{ t: "figure", width: FW, height: 13, grid: true, items }, text("k₁: r = ", cmGap(a / 2, [boxCountMistake(a, "k₁")]))],
        "Zähle die Kästchen von M₁ bis zur Kreislinie. 2 Kästchen sind 1 cm.",
        `${a} Kästchen = ${dn(a / 2)} cm`,
      ),
      { ...step(
        "Wie groß ist der Radius von k₂?",
        [{ t: "figure", width: FW, height: 13, grid: true, items }, text("k₂: r = ", cmGap(c / 2, [mistake(D, "Das ist der Abstand der Mittelpunkte. Ein Teil davon gehört zu k₁."), ...(D - a > 0 && D - a !== c / 2 ? [{ ...mistake(D - a, "Von k₁ liegt nur der Radius zwischen M₁ und dem Berührpunkt, nicht der Durchmesser."), tag: "Durchmesser statt Radius" }] : []), mistake(c, "Das ist der Durchmesser von k₂.")]))],
        "Von M₁ zum Berührpunkt ist es der Radius von k₁, vom Berührpunkt zu M₂ der Radius von k₂.",
        `r₂ = ${dn(D)} cm − ${dn(a / 2)} cm = ${dn(c / 2)} cm`,
      ), hintRetry: `Der Abstand ${dn(D)} cm ist die Summe der beiden Radien. Der Radius von k₁ ist ${dn(a / 2)} cm, also fehlt nur noch der Radius von k₂.` },
    ],
    context: "abstand",
  };
}

// Wellenlinie aus n Halbkreisen (Stufe 2 von kreis-radius-erschliessen)
function welleTask(rng: Rng): Draft {
  const n = randInt(rng, 3, 6);
  const r = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3, 4]);
  const W = 2 * n * r;
  const items: FigureItem[] = [...range(0, n - 1).map((i) => arc([1 + 2 * i, 2], 1, i % 2 ? 180 : 0, i % 2 ? 360 : 180)), seg([0, 2], [2 * n, 2], { dashed: true, color: "muted" }), txt([n, 4.4], `${dn(W)} cm`)];
  return {
    intro: [text(`Eine Wellenlinie besteht aus ${n} gleich großen Halbkreisbögen. Sie ist insgesamt ${dn(W)} cm breit.`)],
    steps: [{ ...step(
      "Wie groß ist der Radius eines Halbkreises?",
      [figure(items), text("r = ", cmGap(r, [mistake(2 * r, "Das ist der Durchmesser eines Halbkreises.")]))],
      "Wie viele Durchmesser liegen in der Gesamtbreite nebeneinander?",
      `d = ${dn(W)} cm : ${n} = ${dn(2 * r)} cm, also r = ${dn(r)} cm`,
    ), hintRetry: `Die Wellenlinie ist ${dn(W)} cm breit. Jeder Halbkreisbogen nimmt davon ein gleich großes Stück ein, und zwar seinen Durchmesser.` }],
    context: "halbkreise: welle",
  };
}

function kreisRadiusErschliessen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const CTX = [
      { ctx: "dosen", one: "einer Dose", text: (n: number, L: string) => `In einem Karton stehen ${n} gleich große Dosen dicht nebeneinander in einer Reihe. Der Karton ist innen ${L} lang.`, r: [3, 3.3, 3.5, 3.7, 4, 4.2, 4.5, 5] },
      { ctx: "teelichter", one: "eines Teelichts", text: (n: number, L: string) => `${n} Teelichter liegen in einer Reihe dicht nebeneinander in einer ${L} langen Schachtel.`, r: [1.8, 1.9, 2, 2.1, 2.2] },
      { ctx: "untersetzer", one: "eines Untersetzers", text: (n: number, L: string) => `${n} runde Untersetzer liegen dicht nebeneinander auf einem ${L} langen Regalbrett.`, r: [4, 4.5, 5, 5.5, 6, 7] },
      { ctx: "muffins", one: "einer Mulde", text: (n: number, L: string) => `In einer Reihe der Muffinform sind ${n} runde Mulden dicht nebeneinander. Die Reihe ist ${L} lang.`, r: [2.5, 3, 3.5, 4] },
      { ctx: "pizzen", one: "einer Pizza", text: (n: number, L: string) => `${n} gleich große Pizzen liegen dicht nebeneinander auf einem ${L} langen Blech.`, r: [12, 13, 14, 15] },
      { ctx: "knoepfe", one: "eines Knopfs", text: (n: number, L: string) => `${n} gleich große Knöpfe liegen dicht nebeneinander in einer ${L} langen Reihe.`, r: [0.5, 0.75, 1, 1.25] },
      { ctx: "streifen", one: "eines Kreises", text: (n: number, L: string) => `${n} gleich große Kreise passen genau in einen ${L} langen Streifen.`, r: [1, 1.5, 2, 2.5, 3, 3.5, 4] },
      { ctx: "baelle", one: "eines Balls", text: (n: number, L: string) => `${n} gleich große Bälle liegen dicht nebeneinander in einer ${L} langen Kiste.`, r: [5, 5.5, 6, 7.5, 8, 11] },
    ];
    const c = pick(rng, CTX);
    // höchstens 5 Kreise (sonst wird die Zeichnung so breit, dass die Schrift zu klein wird), Pizzen nur zu zweit (Blech)
    const n = c.ctx === "pizzen" ? 2 : randInt(rng, 2, 5);
    const r = pick(rng, c.r);
    const L = 2 * n * r;
    const s = 2; // Zeichen-Radius in Kästchen
    const items: FigureItem[] = [poly([[0, 0], [2 * n * s, 0], [2 * n * s, 2 * s], [0, 2 * s]]), ...range(0, n - 1).map((i) => circle([s + 2 * s * i, s], s)), txt([n * s, 2 * s + 1], `${dn(L)} cm`)];
    return {
      intro: [text(c.text(n, `${dn(L)} cm`))],
      steps: [
        { ...step(
          `Wie groß ist der Durchmesser ${c.one}?`,
          [figure(items), text("d = ", cmGap(2 * r, [mistake(r, "Das ist schon der Radius. Gesucht ist erst der Durchmesser."), mistake(L / 2, `Es liegen ${n} Kreise in der Reihe.`)]))],
          `Die ${n} Kreise sind gleich breit. Welche Rechnung mit ${dn(L)} cm und ${n} beschreibt einen Kreis?`,
          `d = ${dn(L)} cm : ${n} = ${dn(2 * r)} cm`,
        ), hintRetry: `Die Länge ${dn(L)} cm verteilt sich gleichmäßig auf alle Kreise. Teile die Länge durch die Zahl der Kreise.` },
        step(
          `Wie groß ist der Radius ${c.one}?`,
          [figure(items), text("r = ", cmGap(r, [mistake(2 * r, "Das ist der Durchmesser. Der Radius ist halb so lang."), mistake(4 * r, "Der Radius ist halb so lang wie der Durchmesser.")]))],
          "Was ist die Hälfte des Durchmessers, den du eben berechnet hast?",
          `r = ${dn(2 * r)} cm : 2 = ${dn(r)} cm`,
        ),
      ],
      context: "reihe: " + c.ctx,
    };
  }
  if (level === 2) {
    const kind = randInt(rng, 0, 4);
    if (kind === 4) return welleTask(rng);
    if (kind === 0) {
      const s = randInt(rng, 3, 30) + (rng() < 0.3 ? 0.5 : 0) * 2;
      const items: FigureItem[] = [poly([[0, 0], [6, 0], [6, 6], [0, 6]]), circle([3, 3], 3), txt([3, 7], `${dn(s)} cm`)];
      return {
        intro: [text(`Ein Kreis passt genau in ein Quadrat mit der Seitenlänge ${dn(s)} cm. Er berührt alle vier Seiten.`)],
        steps: [{ ...step(
          "Wie groß ist der Radius des Kreises?",
          [figure(items), text("r = ", cmGap(s / 2, [mistake(s, "Die Seitenlänge ist der Durchmesser des Kreises."), mistake(s / 4, "Das Quadrat ist so breit wie der Durchmesser, nicht wie zwei Durchmesser.")]))],
          `Das Quadrat ist ${dn(s)} cm breit. Wie breit ist der Kreis darin?`,
          `Der Durchmesser ist so lang wie die Seite: d = ${dn(s)} cm, also r = ${dn(s / 2)} cm.`,
        ), hintRetry: `Der Kreis berührt alle vier Seiten des Quadrats. Damit ist sein Durchmesser so lang wie eine Seite, nämlich ${dn(s)} cm.` }],
        context: "figur: quadrat",
      };
    }
    if (kind === 1) {
      const r = randInt(rng, 2, 15);
      const items: FigureItem[] = [poly([[0, 0], [6, 0], [6, 6], [0, 6]]), circle([3, 3], 3), seg([3, 3], [6, 3], { label: `${r} cm` }), pt([3, 3])];
      return {
        intro: [text(`Ein Kreis mit dem Radius ${r} cm passt genau in ein Quadrat.`)],
        steps: [{ ...step(
          "Wie lang ist eine Seite des Quadrats?",
          [figure(items), text("Seitenlänge: ", cmGap(2 * r, [mistake(r, "Das Quadrat ist so breit wie der Durchmesser, nicht wie der Radius.")]))],
          `Der Kreis hat den Radius ${r} cm. Wie weit liegen die beiden Seiten auseinander?`,
          `Seitenlänge = Durchmesser = 2 · ${r} cm = ${2 * r} cm`,
        ), hintRetry: `Der Kreis berührt alle vier Seiten. Vom Mittelpunkt bis zur Seite sind es ${r} cm, also zwei solche Strecken über die ganze Breite.` }],
        context: "figur: quadrat rueckwaerts",
      };
    }
    if (kind === 2) {
      const r = pick(rng, [1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7.5]);
      const a = 4 * r;
      const items: FigureItem[] = [poly([[0, 0], [8, 0], [8, 4], [0, 4]]), circle([2, 2], 2), circle([6, 2], 2), txt([4, 5], `${dn(a)} cm`)];
      return {
        intro: [text(`Zwei gleich große Kreise passen genau in ein Rechteck, das ${dn(a)} cm lang ist.`)],
        steps: [{ ...step(
          "Wie groß ist der Radius eines Kreises?",
          [figure(items), text("r = ", cmGap(r, [mistake(2 * r, "Das ist der Durchmesser eines Kreises."), mistake(a / 2, "Die Länge besteht aus zwei Durchmessern, also aus vier Radien.")]))],
          "Aus wie vielen Radien besteht die Länge des Rechtecks?",
          `${dn(a)} cm = 2 Durchmesser = 4 Radien, also r = ${dn(a)} cm : 4 = ${dn(r)} cm`,
        ), hintRetry: `Die Länge ${dn(a)} cm besteht aus zwei Durchmessern. Ein Durchmesser umfasst zwei Radien.` }],
        context: "figur: rechteck",
      };
    }
    const r = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5]);
    const s = 4 * r;
    const items: FigureItem[] = [poly([[0, 0], [8, 0], [8, 8], [0, 8]]), circle([2, 2], 2), circle([6, 2], 2), circle([2, 6], 2), circle([6, 6], 2), txt([4, 9], `${dn(s)} cm`)];
    return {
      intro: [text(`Vier gleich große runde Kekse liegen genau in einer quadratischen Dose mit der Seitenlänge ${dn(s)} cm.`)],
      steps: [{ ...step(
        "Wie groß ist der Radius eines Kekses?",
        [figure(items), text("r = ", cmGap(r, [mistake(2 * r, "Das ist der Durchmesser eines Kekses."), mistake(s / 2, "Eine Seite ist so lang wie zwei Durchmesser.")]))],
        "Wie viele Kekse liegen an einer Seite nebeneinander?",
        `${dn(s)} cm = 2 Durchmesser = 4 Radien, also r = ${dn(r)} cm`,
      ), hintRetry: "An einer Seite liegen zwei Kekse nebeneinander. Die Seite ist also so lang wie zwei Durchmesser." }],
      context: "figur: kekse",
    };
  }
  // Stufe 3: Figuren aus großen und kleinen Halbkreisen
  const kind = pick(rng, [0, 2, 2]);
  if (kind === 0) {
    // großer Halbkreis, darauf n kleine Halbkreise (nach unten)
    const n = randInt(rng, 2, 4);
    const r = pick(rng, [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7.5]);
    const W = 2 * n * r;
    const s = 6 / n; // Zeichen-Radius klein
    const items: FigureItem[] = [arc([6, 6], 6, 0, 180), seg([0, 6], [12, 6], { dashed: true, color: "muted" }), ...range(0, n - 1).map((i) => arc([s + 2 * s * i, 6], s, 0, 180)), txt([6, 6 + s + 1.2], `Gesamtbreite ${dn(W)} cm`)];
    rng(); // früher: Auswahl „auch den großen Radius fragen“ (Zufallsfolge bleibt gleich)
    return {
      intro: [text(`Die Figur besteht aus einem großen Halbkreis und ${n} gleich großen kleinen Halbkreisen. Sie ist ${dn(W)} cm breit.`)],
      steps: [
        step(
          "Wie groß ist der Radius des großen Halbkreises?",
          [figure(items), text("R = ", cmGap(W / 2, [mistake(W, "Das ist der Durchmesser des großen Halbkreises.")]))],
          "Die Gesamtbreite ist der Durchmesser des großen Halbkreises.",
          `R = ${dn(W)} cm : 2 = ${dn(W / 2)} cm`,
        ),
        { ...step(
          "Wie groß ist der Radius eines kleinen Halbkreises?",
          [figure(items), text("r = ", cmGap(r, [mistake(2 * r, "Das ist der Durchmesser eines kleinen Halbkreises."), mistake(W / n, "Das ist der Durchmesser eines kleinen Halbkreises.")]))],
          `Die Gesamtbreite besteht aus ${n} kleinen Durchmessern.`,
          `d = ${dn(W)} cm : ${n} = ${dn(2 * r)} cm, also r = ${dn(r)} cm`,
        ), hintRetry: `Teile die Gesamtbreite ${dn(W)} cm durch die Zahl der kleinen Halbkreise. Das Ergebnis ist der Durchmesser eines kleinen Halbkreises.` },
      ].slice(1), // nur der kleine Radius: alle Aufgaben der Stufe haben einen Schritt
      context: "halbkreise: gross-klein",
    };
  }
  // großer Halbkreis mit zwei verschieden großen Halbkreisen
  const r1 = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 4.5, 5]);
  const r2 = pick(rng, [1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7].filter((v) => v !== r1));
  const R = r1 + r2;
  const scale = 6 / R;
  const a1 = r1 * scale, a2 = r2 * scale;
  const items: FigureItem[] = [arc([6, 6], 6, 0, 180), seg([0, 6], [12, 6], { dashed: true, color: "muted" }), arc([a1, 6], a1, 180, 360), arc([2 * a1 + a2, 6], a2, 0, 180), ...dimLine(0, 12, 6 + a1 + 0.9, `${dn(2 * R)} cm`)];
  return {
    intro: [text(`Die Figur ist ${dn(2 * R)} cm breit. Der linke kleine Halbkreis hat den Radius ${dn(r1)} cm.`)],
    steps: [{ ...step(
      "Wie groß ist der Radius des rechten kleinen Halbkreises?",
      [figure(items), NOT_TO_SCALE, text("r = ", cmGap(r2, [mistake(2 * r2, "Das ist der Durchmesser."), mistake(2 * R - r1, "Rechne mit Durchmessern: Die Breite setzt sich aus den beiden kleinen Durchmessern zusammen."), mistake(R, "Das ist der Radius des großen Halbkreises.")]))],
      `Der linke kleine Halbkreis hat den Radius ${dn(r1)} cm. Wie lang ist sein Durchmesser?`,
      `${dn(2 * R)} cm − 2 · ${dn(r1)} cm = ${dn(2 * r2)} cm, also r = ${dn(r2)} cm`,
    ), hintRetry: `Der linke kleine Halbkreis hat den Radius ${dn(r1)} cm. Sein Durchmesser und der des rechten kleinen Halbkreises füllen zusammen die Gesamtbreite.` }],
    context: "halbkreise: zwei",
  };
}

// kreis-zeichnen ---------------------------------------------------------------
// Zirkel (CircleGap): Mittelpunkt antippen, Radius aufziehen (Rastung 1 mm), keine Maßanzeige. 1 Kästchen = 5 mm.

function kreisZeichnen(level: Level, rng: Rng): Draft {
  const W = 20, H = 18;
  if (level <= 2) {
    const M: Pt = [randInt(rng, 9, 11), randInt(rng, 8, 10)];
    const name = pick(rng, ["M", "Z", "P", "A"]);
    let rMm = 0, dMm = 0, task = "", expl = "";
    if (level === 1) {
      rMm = 10 * randInt(rng, 2, 4);
      task = `Zeichne einen Kreis um ${name} mit dem Radius r = ${rMm / 10} cm.`;
      expl = `r = ${rMm / 10} cm = ${rMm / 5} Kästchen`;
    } else {
      dMm = rng() < 0.4 ? 10 * randInt(rng, 3, 8) : 2 * randInt(rng, 13, 40); // gerade mm-Zahl → Radius in ganzen mm
      rMm = dMm / 2;
      task = `Zeichne einen Kreis um ${name} mit dem Durchmesser d = ${dn(dMm / 10)} cm.`;
      expl = `r = d : 2 = ${dn(dMm / 10)} cm : 2 = ${dn(rMm / 10)} cm = ${rMm} mm = ${dn(rMm / 5)} Kästchen`;
    }
    if (rMm / 5 > 8) return kreisZeichnen(level, rng);
    const drawStep = { ...step(
      task,
      [{ t: "figure", width: W, height: H, grid: true, items: [pt(M, name)], compass: [{ gap: "circle", center: M, r: rMm / 5, label: `Kreis um ${name}` }] }],
      level === 1 ? `Der Radius ist ${rMm / 10} cm. Wie viele Kästchen sind ${rMm / 10} cm bei 1 cm = 2 Kästchen?` : `Der Durchmesser ist ${dn(dMm / 10)} cm. Welche Zahl stellst du am Zirkel ein?`,
      expl,
    ), hintRetry: level === 1 ? "Stelle den Zirkel auf den Radius ein, nicht auf den Durchmesser." : `Halbiere zuerst den Durchmesser: ${dn(dMm / 10)} cm : 2 = ${dn(rMm / 10)} cm. Danach rechnest du den Radius in Kästchen um.` };
    if (level === 2) {
      drawStep.worked = [
        { title: "Radius berechnen", text: "Der Zirkel wird auf den Radius eingestellt; der Durchmesser ist doppelt so lang.", calc: [`r = d : 2 = ${dn(dMm / 10)} cm : 2 = ${dn(rMm / 10)} cm = ${rMm} mm`] },
        { title: "In Kästchen umrechnen", text: "1 cm sind 2 Kästchen.", calc: [`${rMm} mm = ${dn(rMm / 5)} Kästchen`] },
        { title: "Kreis zeichnen", text: `Zirkel bei ${name} einstechen und den Kreis mit r = ${dn(rMm / 10)} cm ziehen.` },
      ];
    }
    return { steps: [drawStep], context: level === 1 ? "radius" : "durchmesser" };
  }
  // Stufe 3: zwei Kreise mit gemeinsamem Mittelpunkt oder Mittelpunkt auf der Kreislinie eines anderen Kreises
  const dCheck = choiceWith(rng, ["Er wird doppelt so groß."], ["Er bleibt gleich.", "Er wird halb so groß."], (option) => ({
    message: option === "Er bleibt gleich." ? "Der Durchmesser ändert sich mit dem Radius." : "Halbieren und Verdoppeln sind entgegengesetzt.",
    why: option === "Er bleibt gleich." ? "Der Durchmesser hängt direkt vom Radius ab: d = 2 · r." : "Wird der Radius größer, wird auch der Durchmesser größer.",
    tag: "Durchmesser",
    next: "Setze den doppelten Radius in d = 2 · r ein.",
  }));
  const dCheckStep = step(
    "Du stellst den Zirkel auf den doppelten Radius ein. Wie ändert sich der Durchmesser?",
    [dCheck],
    "Was passiert mit d = 2 · r, wenn r doppelt so groß wird?",
    "Verdoppelst du den Radius, verdoppelt sich auch der Durchmesser.",
  );
  const M: Pt = [randInt(rng, 9, 11), randInt(rng, 8, 10)];
  if (rng() < 0.5) {
    const r1 = randInt(rng, 3, 8) * 5, d2 = randInt(rng, 2, 8) * 10; // Radien in ganzen mm
    if (d2 / 2 === r1) return kreisZeichnen(level, rng);
    return {
      steps: [dCheckStep, { ...step(
        `Zeichne um M zwei Kreise: k₁ mit r = ${dn(r1 / 10)} cm und k₂ mit d = ${dn(d2 / 10)} cm.`,
        [{ t: "figure", width: W, height: H, grid: true, items: [pt(M, "M")], compass: [{ gap: "circle", center: M, r: r1 / 5, label: "k₁" }, { gap: "circle", center: M, r: d2 / 10, label: "k₂" }] }],
        `Für k₂ ist d = ${dn(d2 / 10)} cm gegeben. Welche Zahl brauchst du am Zirkel für k₂?`,
        `k₁: r = ${dn(r1 / 10)} cm = ${r1 / 5} Kästchen · k₂: r = ${dn(d2 / 10)} cm : 2 = ${dn(d2 / 20)} cm = ${dn(d2 / 10)} Kästchen`,
      ), hintRetry: `Für k₂ ist der Durchmesser ${dn(d2 / 10)} cm gegeben. Der Zirkel braucht den halben Durchmesser, rechne ${dn(d2 / 10)} cm : 2.` }],
      context: "konzentrisch",
    };
  }
  const rk = randInt(rng, 4, 6) * 5; // mm
  const ang = randInt(rng, 0, 7) * 45;
  const P = polar(M, rk / 5, ang);
  const r2 = randInt(rng, 3, 8) * 5;
  // der Kreis um P muss ganz auf die Zeichenfläche passen
  if (P[0] - r2 / 5 < 0.5 || P[0] + r2 / 5 > W - 0.5 || P[1] - r2 / 5 < 0.5 || P[1] + r2 / 5 > H - 0.5) return kreisZeichnen(level, rng);
  return {
    intro: [text(`Der Kreis k um M hat den Radius ${dn(rk / 10)} cm. P liegt auf k.`)],
    steps: [dCheckStep, { ...step(
      `Zeichne einen Kreis um P mit dem Radius ${dn(r2 / 10)} cm.`,
      [{ t: "figure", width: W, height: H, grid: true, items: [circle(M, rk / 5, { color: "muted" }), txt(polar(M, rk / 5 + 0.7, ang + 135), "k"), pt(M, "M"), pt(P, "P")], compass: [{ gap: "circle", center: P, r: r2 / 5, label: "Kreis um P" }] }],
      `Der Radius ist ${dn(r2 / 10)} cm. Stich den Zirkel in P ein, nicht in M.`,
      `Mittelpunkt P, r = ${dn(r2 / 10)} cm = ${r2 / 5} Kästchen`,
    ), hintRetry: `Der neue Kreis hat den Radius ${dn(r2 / 10)} cm. Rechne ihn zuerst in Kästchen um, denn 1 cm sind 2 Kästchen.` }],
    context: "auf kreislinie",
  };
}

// kreis-abstand-punkte --------------------------------------------------------

const LAGE = ["innerhalb", "auf", "außerhalb"];

function kreisAbstandPunkte(level: Level, rng: Rng): Draft {
  const N = 10;
  if (level <= 2) {
    const r = randInt(rng, 2, 4);
    const M: Pt = [randInt(rng, r + 1, N - r - 1), randInt(rng, r + 1, N - r - 1)];
    const dirs: Pt[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    if (level === 1) {
      const kinds = shuffle(rng, [0, 1, 2, pick(rng, [0, 1, 2])]);
      const labels = ["P", "Q", "R", "S"];
      const used = new Set<string>();
      const pts: { at: Pt; d: number; kind: number; label: string }[] = [];
      for (let i = 0; i < 4; i++) {
        for (let attempt = 0; attempt < 100; attempt++) {
          const d = kinds[i] === 0 ? randInt(rng, 1, r - 1) : kinds[i] === 1 ? r : randInt(rng, r + 1, r + 3);
          const v = pick(rng, dirs);
          const at: Pt = [M[0] + v[0] * d, M[1] + v[1] * d];
          if (at[0] < 0 || at[1] < 0 || at[0] > N || at[1] > N || used.has(at.join(","))) continue;
          used.add(at.join(","));
          pts.push({ at, d, kind: kinds[i], label: labels[i] });
          break;
        }
      }
      const lageCards = (p: { d: number; kind: number }) => LAGE.flatMap((_, option) => option === p.kind ? [] : [{
        option,
        message: "Vergleiche den Abstand mit dem Radius.",
        why: p.d === r ? `Der Abstand ${p.d} cm entspricht genau dem Radius ${r} cm.` : `Der Abstand ${p.d} cm ist ${p.d < r ? "kleiner" : "größer"} als der Radius ${r} cm.`,
        tag: "Abstand geprüft",
        next: `Vergleiche ${p.d} cm mit ${r} cm.`,
      }]);
      return {
        intro: [text(`Der Kreis k hat den Mittelpunkt M(${M[0]}|${M[1]}) und den Radius ${r} cm. Eine Einheit im Koordinatensystem ist 1 cm.`)],
        steps: [step(
          "Bestimme den Abstand der Punkte von M und entscheide, wo sie liegen.",
          [
            { t: "coord", xMax: N, yMax: N, points: [{ at: M, label: "M" }, ...pts.map((p) => ({ at: p.at, label: p.label }))] },
            {
              t: "table", head: [["Punkt"], ["Abstand von M"], ["Lage zum Kreis k"]],
              rows: pts.map((p) => [[p.label], [num(p.d, { unit: "cm" })], [{ ...sel(LAGE, p.kind), mistakes: lageCards(p) }]]),
            },
          ],
          `Zähle von M aus waagerecht oder senkrecht. Vergleiche den Abstand mit dem Radius ${r} cm.`,
          pts.map((p) => `${p.label}: ${p.d} cm → ${LAGE[p.kind]}`).join(" · "),
        )],
      };
    }
    // Stufe 2: drei Punkte setzen (auf den Gitterlinien durch M)
    const onLines: { at: Pt; d: number }[] = [];
    for (const v of dirs) for (let d = 1; d <= N; d++) {
      const at: Pt = [M[0] + v[0] * d, M[1] + v[1] * d];
      if (at[0] >= 0 && at[1] >= 0 && at[0] <= N && at[1] <= N) onLines.push({ at, d });
    }
    const make = (label: string, test: (d: number) => boolean) => {
      const list = onLines.filter((p) => test(p.d)).map((p) => p.at);
      return { gap: "gridpoint" as const, label, answer: list[0], accept: list.slice(1) };
    };
    const order = shuffle(rng, [0, 1, 2]);
    const [l1, l2, l3] = shuffle(rng, ["P", "Q", "R"]);
    const specs = [
      { label: l1, text: `${l1} liegt auf dem Kreis`, test: (d: number) => d === r },
      { label: l2, text: `${l2} liegt innerhalb des Kreises`, test: (d: number) => d < r },
      { label: l3, text: `${l3} liegt außerhalb des Kreises`, test: (d: number) => d > r },
    ];
    const place = order.map((i) => make(specs[i].label, specs[i].test));
    return {
      intro: [text(`Der Kreis k hat den Mittelpunkt M(${M[0]}|${M[1]}) und den Radius ${r} cm (1 Einheit = 1 cm).`)],
      steps: [{ ...step(
        "Setze die Punkte waagerecht oder senkrecht neben M: " + order.map((i) => specs[i].text).join(", ") + ".",
        [{ t: "coord", xMax: N, yMax: N, points: [{ at: M, label: "M" }], place }],
        `Der Punkt auf dem Kreis braucht ${r} cm Abstand zu M. Wie viele Kästchen sind das?`,
        `Auf dem Kreis: genau ${r} Einheiten von M entfernt, innerhalb: weniger, außerhalb: mehr.`,
      ), hintRetry: "Ein Kästchen entspricht 1 cm. Zähle die Kästchen vom Punkt M bis zur Kreislinie." }],
    };
  }
  // Stufe 3: Schatzsuche mit eingezeichneten Kreisen
  const PLACES = [["von der Eiche", "vom Brunnen"], ["vom Turm", "von der Brücke"], ["vom Leuchtturm", "vom Hafen"], ["von der Hütte", "vom Findling"], ["vom Spielplatz", "vom Teich"], ["von der Mühle", "von der Kirche"]];
  const [p1, p2] = pick(rng, PLACES);
  const scale = pick(rng, [10, 20, 50, 100]);
  for (let attempt = 0; attempt < 500; attempt++) {
    const r1 = randInt(rng, 3, 5), r2 = randInt(rng, 2, 5);
    const A: Pt = [randInt(rng, 5, 7), randInt(rng, 5, 7)];
    const B: Pt = [A[0] + randInt(rng, 3, 6), A[1] + randInt(rng, -3, 3)];
    if (dist(A, B) >= r1 + r2 - 1 || dist(A, B) < 2.5) continue;
    const mode = randInt(rng, 0, 2);
    const test = (p: Pt) => {
      const in1 = dist(p, A) <= r1, in2 = dist(p, B) <= r2;
      return mode === 0 ? in1 && !in2 : mode === 1 ? !in1 && in2 : in1 && in2;
    };
    const cands: Pt[] = [];
    for (let x = 1; x <= 16; x++) for (let y = 1; y <= 12; y++) {
      const p: Pt = [x, y];
      const on1 = Math.abs(dist(p, A) - r1) < 1e-9, on2 = Math.abs(dist(p, B) - r2) < 1e-9;
      if (on1 && on2) continue;
      if ((!on1 && Math.abs(dist(p, A) - r1) < 0.45) || (!on2 && Math.abs(dist(p, B) - r2) < 0.45) || dist(p, A) < 1.9 || dist(p, B) < 1.9) continue;
      if (dist(p, A) > r1 + 2.5 && dist(p, B) > r2 + 2.5) continue;
      cands.push(p);
    }
    // Punkte genau auf einer Kreislinie zuerst: Dort entscheidet „höchstens“ oder „mehr als“
    const onAny = (p: Pt) => Math.abs(dist(p, A) - r1) < 1e-9 || Math.abs(dist(p, B) - r2) < 1e-9;
    const front = (list: Pt[]) => { const sh = shuffle(rng, list); const i = sh.findIndex(onAny); if (i > 0 && rng() < 0.7) sh.unshift(...sh.splice(i, 1)); return sh; };
    const good = front(cands.filter(test));
    const bad = front(cands.filter((p) => !test(p)));
    if (good.length < 1 || bad.length < 3) continue;
    const nGood = randInt(rng, 1, Math.min(3, good.length));
    // mindestens 2 Kästchen Abstand zwischen allen Punkten, damit sich die Beschriftungen nicht überdecken
    const spaced = (list: Pt[], n: number, taken: Pt[]) => { const out: Pt[] = []; for (const p of list) if (out.length < n && [...taken, ...out].every((q) => dist(p, q) >= 1.99)) out.push(p); return out; };
    const goodPts = spaced(good, nGood, []);
    const badPts = spaced(bad, 5 - nGood, goodPts);
    if (goodPts.length < nGood || badPts.length < 5 - nGood) continue;
    const chosen = shuffle(rng, [...goodPts.map((p) => ({ p, ok: true })), ...badPts.map((p) => ({ p, ok: false }))]);
    const letters = ["A", "B", "C", "D", "E"];
    const items: FigureItem[] = [circle(A, r1, { dashed: true, color: "accent" }), circle(B, r2, { dashed: true, color: "coral" }), pt(A, "X"), pt(B, "Y"), ...chosen.map((c, i) => pt(c.p, letters[i]))];
    const cond = mode === 0
      ? `höchstens ${r1 * scale} m ${p1} (X) und mehr als ${r2 * scale} m ${p2} (Y) entfernt`
      : mode === 1
        ? `mehr als ${r1 * scale} m ${p1} (X) und höchstens ${r2 * scale} m ${p2} (Y) entfernt`
        : `höchstens ${r1 * scale} m ${p1} (X) und höchstens ${r2 * scale} m ${p2} (Y) entfernt`;
    const correct = chosen.map((c, i) => (c.ok ? `Punkt ${letters[i]}` : "")).filter(Boolean);
    const wrong = chosen.map((c, i) => (!c.ok ? `Punkt ${letters[i]}` : "")).filter(Boolean);
    const answer = multi(rng, correct, wrong) as ChoiceNode;
    const r1m = r1 * scale, r2m = r2 * scale;
    const condFail = (which: 0 | 1, value: number, limit: number) => {
      const name = which === 0 ? "X" : "Y";
      const place = which === 0 ? p1 : p2;
      const atMost = which === 0 ? mode !== 1 : mode !== 0;
      const m = dn(Math.round(value * 10) / 10);
      return atMost
        ? `Die ${m} m von ${name} sind mehr als die ${limit} m ${place}.`
        : `Die ${m} m von ${name} sind nicht mehr als die ${limit} m ${place}.`;
    };
    answer.mistakes = chosen.flatMap((c, i) => c.ok ? [] : [{
      option: answer.options.indexOf(`Punkt ${letters[i]}`),
      message: `Punkt ${letters[i]} erfüllt die Bedingung nicht.`,
      why: (() => {
        const in1 = dist(c.p, A) <= r1, more2 = dist(c.p, B) > r2;
        const first = mode === 1 ? !in1 : in1;
        const second = mode === 0 ? more2 : !more2;
        return [first ? "" : condFail(0, dist(c.p, A) * scale, r1m), second ? "" : condFail(1, dist(c.p, B) * scale, r2m)].filter(Boolean).join(" ");
      })(),
      tag: "Abstand geprüft",
      next: "Vergleiche den Abstand mit der Kreislinie.",
    }]);
    return {
      intro: [text(`Schatzsuche: Der Schatz liegt ${cond}. 1 Kästchen entspricht ${scale} m. Die Kreise um X und Y sind eingezeichnet.`)],
      steps: [{ ...step(
        "An welchen Punkten kann der Schatz liegen? Wähle alle passenden aus.",
        [{ t: "figure", width: 18, height: 14, grid: true, items }, answer],
        mode === 1 ? `X muss mehr als ${r1m} m entfernt sein. Zählt ein Punkt auf der Kreislinie noch dazu?` : `X darf höchstens ${r1m} m entfernt sein. Zählt ein Punkt auf der Kreislinie noch dazu?`,
        `Passend: ${correct.join(", ")}. Ein Punkt genau auf der Kreislinie ist „höchstens“ so weit entfernt, aber nicht „mehr als“.`,
      ), hintRetry: `Nimm zuerst den Punkt mit dem Buchstaben ${letters[0]} und prüfe seinen Abstand zu X. Danach vergleichst du ihn mit dem Kreis um Y.` }],
      context: "schatz: " + p1,
    };
  }
  return kreisAbstandPunkte(2, rng);
}

// kreis-lage-zweier-kreise ----------------------------------------------------

const LAGE2 = ["keinen gemeinsamen Punkt", "genau einen gemeinsamen Punkt", "zwei gemeinsame Punkte"];

function commonPoints(r1: number, r2: number, d: number): number {
  if (d > r1 + r2 || d < Math.abs(r1 - r2)) return 0;
  if (d === r1 + r2 || d === Math.abs(r1 - r2)) return 1;
  return 2;
}

const INSIDE = "Der Abstand ist zwar kleiner als die Summe der Radien. Vergleiche ihn noch mit der Differenz der Radien: Liegt ein Kreis im anderen?";
const CUT = "Zum Schneiden muss der Abstand kleiner als die Summe der Radien sein.";
/** gezielte Rückmeldungen je Lage (Optionen: 0 kein, 1 ein, 2 zwei gemeinsame Punkte) */
function lageMistakes(kind: number): { option: number; message: string; why?: string; tag?: string; next?: string }[] {
  const NEXT = "Vergleiche zuerst den Abstand mit der Summe, dann mit der Differenz der Radien.";
  const touch = { option: 1, message: "Berühren gibt es nur, wenn der Abstand genau so groß ist wie die Summe oder die Differenz der Radien.", tag: "Lage geprüft", next: NEXT };
  switch (kind) {
    case 0: return [touch, { option: 2, message: CUT, tag: "Lage geprüft", next: NEXT }];
    case 1: return [{ option: 0, message: "Vergleiche den Abstand genau mit der Summe der Radien: Reichen die beiden Radien zusammen bis zum anderen Mittelpunkt?", tag: "Lage geprüft", next: NEXT }, { option: 2, message: CUT, tag: "Lage geprüft", next: NEXT }];
    case 2: return [{ option: 0, message: "Der Abstand ist kleiner als die Summe der Radien und größer als ihre Differenz.", tag: "Lage geprüft", next: NEXT }, touch];
    case 3: return [{ option: 0, message: "Liegt ein Kreis im anderen? Vergleiche den Abstand genau mit der Differenz der Radien.", tag: "Lage geprüft", next: NEXT }, { option: 2, message: INSIDE, tag: "Lage geprüft", next: NEXT }];
    default: return [touch, { option: 2, message: INSIDE, tag: "Lage geprüft", next: NEXT }];
  }
}

/**
 * Lösungsweg-Bild zur Lage von Kreisen: Kreise mit ihren Mittelpunkten auf einer waagerechten Geraden, maßstäblich verkleinert
 * (gleicher Maßstab für alle Kreise). Nur im Lösungsweg – in der Aufgabe würde das Bild die Schnittpunkte zeigen.
 */
function circlesFig(rs: number[], xs: number[], names: string[], circleNames?: string[]): Content {
  const x0 = Math.min(...rs.map((r, i) => xs[i] - r)), x1 = Math.max(...rs.map((r, i) => xs[i] + r));
  const k = Math.min(1.2, 14 / (x1 - x0)), R = Math.max(...rs);
  const items: FigureItem[] = [];
  rs.forEach((r, i) => {
    const c: Pt = [(xs[i] - x0) * k + 1, R * k + 0.8];
    items.push({ k: "circle", center: c, r: Math.round(r * k * 1000) / 1000, ...(circleNames ? { label: circleNames[i] } : {}) });
  });
  // Mittelpunkte zuletzt, damit ihre Namen über den Kreislinien liegen; gleicher Mittelpunkt nur einmal
  // Name unter dem Mittelpunkt (rechts oben lief er bei kleinen Kreisen über die Kreislinie)
  rs.forEach((_, i) => {
    if (xs.indexOf(xs[i]) !== i) return;
    const c: Pt = [(xs[i] - x0) * k + 1, R * k + 0.8];
    items.push(pt(c), { k: "text", at: [c[0], c[1] + 0.75], text: names[i] });
  });
  // knapper Rand oben/unten (Höhe nicht auf ganze Kästchen aufgerundet): die Kreise füllen die Bildhöhe
  return { t: "figure", width: Math.ceil((x1 - x0) * k + 2), height: Math.round((2 * R * k + 1.6) * 10) / 10, items };
}

/** Lösungsweg mit maßstäblicher Zeichnung: die kurze Erklärung bleibt als Text, darunter das Bild */
function lageWorked(s: Step, fig: Content): Step {
  return { ...s, worked: [{ title: "Zeichnung (verkleinert)", text: s.explanation, show: [fig] }] };
}

function kreisLage(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const r = randInt(rng, 2, 9);
    const kind = randInt(rng, 0, 2);
    const d = kind === 0 ? 2 * r + randInt(rng, 1, 5) : kind === 1 ? 2 * r : randInt(rng, 1, 2 * r - 1);
    const n = commonPoints(r, r, d);
    return {
      intro: [text(`Zwei Kreise haben beide den Radius ${r} cm. Ihre Mittelpunkte liegen ${d} cm auseinander.`)],
      steps: [
        step(
          "Wie weit reichen die beiden Radien zusammen?",
          [text(`${r} cm + ${r} cm = `, num(2 * r, { unit: "cm" }))],
          `Addiere ${r} cm und ${r} cm. Was sagt die Summe über den Abstand ${d} cm aus?`,
          `${r} cm + ${r} cm = ${2 * r} cm`,
        ),
        lageWorked({ ...step(
          "Wie liegen die Kreise zueinander?",
          [text("Die Kreise haben ", { ...sel(LAGE2, n), mistakes: lageMistakes(kind) }, ".")],
          `Ist der Abstand ${d} cm größer, gleich oder kleiner als ${r} cm + ${r} cm?`,
          n === 0 ? `${d} cm > ${2 * r} cm: Die Kreise treffen sich nicht.` : n === 1 ? `${d} cm = ${2 * r} cm: Die Kreise berühren sich.` : `${d} cm < ${2 * r} cm: Die Kreise schneiden sich.`,
        ), hintRetry: `Die beiden Radien reichen zusammen ${2 * r} cm weit, der Abstand der Mittelpunkte ist ${d} cm. Vergleiche die beiden Zahlen.` }, circlesFig([r, r], [0, d], ["M₁", "M₂"])),
      ],
    };
  }
  if (level === 2) {
    let r1 = 0, r2 = 0;
    do { r1 = randInt(rng, 3, 12); r2 = randInt(rng, 1, 10); } while (r1 === r2);
    const [a, b] = r1 > r2 ? [r1, r2] : [r2, r1];
    const kind = pick(rng, [0, 1, 2, 2, 3, 4]); // je ein Drittel: kein, ein, zwei gemeinsame Punkte
    const d = [a + b + randInt(rng, 1, 5), a + b, randInt(rng, a - b + 1, a + b - 1), a - b, randInt(rng, 0, a - b - 1)][kind];
    if (kind === 4 && d === 0 && rng() < 0.7) return kreisLage(level, rng);
    const n = commonPoints(r1, r2, d);
    const explain = [
      `${d} cm > ${a} cm + ${b} cm: Die Kreise liegen nebeneinander und treffen sich nicht.`,
      `${d} cm = ${a} cm + ${b} cm: Die Kreise berühren sich von außen.`,
      `${a} cm − ${b} cm < ${d} cm < ${a} cm + ${b} cm: Die Kreise schneiden sich.`,
      `${d} cm = ${a} cm − ${b} cm: Der kleine Kreis berührt den großen von innen.`,
      `${d} cm < ${a} cm − ${b} cm: Der kleine Kreis liegt ganz im großen.`,
    ][kind];
    return {
      intro: [text(d === 0 ? `Zwei Kreise mit den Radien ${r1} cm und ${r2} cm haben denselben Mittelpunkt.` : `Zwei Kreise haben die Radien ${r1} cm und ${r2} cm. Ihre Mittelpunkte liegen ${d} cm auseinander.`)],
      steps: [lageWorked({ ...step(
        "Wie liegen die Kreise zueinander?",
        [text("Die Kreise haben ", { ...sel(LAGE2, n), mistakes: lageMistakes(kind) }, ".")],
        `Rechne ${a} cm + ${b} cm und ${a} cm minus ${b} cm. Vergleiche beide mit dem Abstand ${d} cm.`,
        explain,
      ), hintRetry: `${a} cm + ${b} cm = ${a + b} cm. Vergleiche diesen Wert mit dem Abstand ${d} cm.` }, circlesFig([r1, r2], [0, d], d === 0 ? ["M", "M"] : ["M₁", "M₂"]))],
    };
  }
  // Stufe 3
  if (rng() < 0.35) {
    const n = randInt(rng, 3, 6);
    return {
      steps: [{ ...step(
        `Wie viele Schnittpunkte können ${n} verschieden große Kreise höchstens haben?`,
        [text("höchstens ", num(n * (n - 1), { mistakes: [mistake(n, "Zwei Kreise können sich in zwei Punkten schneiden – jedes Paar zählt."), mistake((n * (n - 1)) / 2, "Jedes Kreispaar kann zwei Schnittpunkte haben, nicht nur einen."), mistake(2 * n, "Zähle die Kreispaare: Jeder Kreis kann jeden anderen schneiden.")] }), " Schnittpunkte")],
        `Wie viele Paare bilden ${n} Kreise? Wie viele Schnittpunkte hat ein Paar höchstens?`,
        `${(n * (n - 1)) / 2} Kreispaare mit je höchstens 2 Schnittpunkten: ${n * (n - 1)} Schnittpunkte`,
      ), hintRetry: `${n} Kreise bilden ${(n * (n - 1)) / 2} Paare. Jedes Paar kann sich in zwei Punkten schneiden.` }],
    };
  }
  for (let attempt = 0; attempt < 200; attempt++) {
    const rs = [randInt(rng, 2, 6), randInt(rng, 2, 6), randInt(rng, 2, 6)];
    const xs = [0, randInt(rng, 3, 10), 0];
    xs[2] = xs[1] + randInt(rng, 3, 10);
    const pairs = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => commonPoints(rs[i], rs[j], xs[j] - xs[i]));
    const total = pairs.reduce((a, b) => a + b, 0);
    if (total === 0 || new Set(pairs).size < 2) continue;
    const names = ["k₁", "k₂", "k₃"];
    const m2 = Math.round((1.5 + (10 * xs[1]) / xs[2]) * 100) / 100; // Abstände im Verhältnis, ohne Kreise
    return {
      intro: [text(`Die Mittelpunkte M₁, M₂ und M₃ von drei Kreisen liegen in dieser Reihenfolge auf einer Geraden: M₁M₂ = ${xs[1]} cm, M₂M₃ = ${xs[2] - xs[1]} cm. Die Radien sind ${names.map((n, i) => `${n}: ${rs[i]} cm`).join(", ")}.`),
        // Lageskizze nur der Mittelpunkte (ohne Kreise, nicht maßstäblich) – verrät keine Schnittpunkte; maßstäblich im Lösungsweg
        keyless({ t: "figure", width: 13, height: 1.5, items: [
          { k: "segment", from: [0.4, 1.1], to: [12.6, 1.1], dashed: true, color: "aux" },
          { k: "segment", from: [1.5, 1.1], to: [m2, 1.1], label: `${xs[1]} cm` }, { k: "segment", from: [m2, 1.1], to: [11.5, 1.1], label: `${xs[2] - xs[1]} cm` },
          { k: "point", at: [1.5, 1.1], label: "M₁" }, { k: "point", at: [m2, 1.1], label: "M₂" }, { k: "point", at: [11.5, 1.1], label: "M₃" },
        ] } as Content), keyless(text("Skizze, nicht maßstäblich"))],
      steps: [lageWorked({ ...step(
        "Wie viele Schnittpunkte bzw. Berührpunkte haben die drei Kreise insgesamt?",
        [text("k₁ und k₂: ", num(pairs[0]), ", k₁ und k₃: ", num(pairs[1]), ", k₂ und k₃: ", num(pairs[2])), text("insgesamt: ", num(total))],
        `Der Abstand von M₁ und M₂ ist ${xs[1]} cm. Vergleiche ihn mit der Summe ihrer Radien.`,
        `M₁M₃ = ${xs[2]} cm. Paare: ${pairs.join(" + ")} = ${total}`,
      ), hintRetry: `k₁ und k₂: Radien ${rs[0]} cm und ${rs[1]} cm, Abstand ${xs[1]} cm. Vergleiche den Abstand mit der Differenz ${Math.abs(rs[0] - rs[1])} cm und der Summe ${rs[0] + rs[1]} cm.` }, circlesFig(rs, xs, ["M₁", "M₂", "M₃"], names))],
    };
  }
  return kreisLage(2, rng);
}

// ===========================================================================
// 3.2 Winkel
// ===========================================================================

// winkel-teile-benennen -------------------------------------------------------

function winkelTeile(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const [S, A, B] = sample(rng, POINT_LETTERS, 3);
    const a = level === 1 ? randInt(rng, 25, 150) : randInt(rng, 35, 150);
    const d0 = randInt(rng, 0, 359);
    const V: Pt = [0, 0];
    const PA = polar(V, 4, d0), PB = polar(V, 4, d0 + a);
    const items: FigureItem[] = [seg(V, PA, { extend: "ray" }), seg(V, PB, { extend: "ray" }), pt(V, S), pt(PA, A), pt(PB, B)];
    if (level === 1) {
      items.push(arcMark(V, PA, PB));
      const optsS = [A, B, S].sort();
      return {
        steps: [
          { ...step("Wie heißt der Scheitelpunkt des Winkels?", [figure(items, { margin: 2.2 }), text("Scheitelpunkt: ", { ...sel(optsS, optsS.indexOf(S)), mistakes: optsS.flatMap((o, i) => o === S ? [] : [{ option: i, message: "Der Scheitelpunkt ist der gemeinsame Anfangspunkt der beiden Strahlen.", why: "An den anderen beschrifteten Punkten endet nur jeweils ein Strahl.", tag: "Scheitelpunkt", next: "Suche den Punkt, an dem beide Strahlen beginnen." }]) })], `Prüfe ${A}, ${B} und ${S}. Welcher ist Anfang beider Strahlen, welcher nur Ende?`, `Die beiden Strahlen beginnen in ${S}.`), hintRetry: "An zwei Punkten endet je ein Strahl, an einem dritten beginnen beide. Prüfe das an der Zeichnung." },
          { ...step(
            "Welche Strahlen sind die Schenkel des Winkels? Wähle beide aus.",
            [figure(items, { margin: 2.2 }), choiceWith(rng, [`Strahl ${S}${A}`, `Strahl ${S}${B}`], [`Strahl ${A}${S}`, `Strecke ${A}${B}`, `Strahl ${A}${B}`], (option) => ({
              message: option === `Strecke ${A}${B}` ? "Eine Strecke ist kein Schenkel." : "Dieser Strahl beginnt nicht im Scheitelpunkt.",
              why: option === `Strecke ${A}${B}` ? "Eine Strecke endet an beiden Enden; ein Schenkel beginnt im Scheitel und läuft weiter." : `Der Strahl beginnt in ${A}, nicht im Scheitelpunkt.`,
              tag: "Schenkel", next: "Suche die beiden Strahlen, die im Scheitelpunkt beginnen.",
            }))],
            `Welche Strahlen beginnen im Scheitelpunkt ${S}?`,
            `Die Schenkel sind die Strahlen ${S}${A} und ${S}${B}.`,
          ), hintRetry: `Ein Strahl wird von seinem Anfangspunkt aus benannt. Vergleiche bei jedem Angebot den ersten Buchstaben mit dem Scheitelpunkt ${S}.` },
        ],
      };
    }
    const alphaReflex = rng() < 0.4;
    const [small, big] = alphaReflex ? ["β", "α"] : ["α", "β"];
    items.push(arcMark(V, PA, PB, small, { color: "accent" }), arcMark(V, PA, PB, big, { reflex: true, color: "coral", r: 1.7 }));
    const POOL = [
      { text: `${small} und ${big} haben denselben Scheitelpunkt.`, ok: true, why: "Beide Bögen beginnen am gemeinsamen Schnittpunkt der Strahlen." },
      { text: `${small} und ${big} haben dieselben Schenkel.`, ok: true, why: "Beide Winkel werden von denselben zwei Strahlen begrenzt." },
      { text: `${big} ist größer als ${small}.`, ok: true, why: "Der äußere Bogen umfasst mehr als der innere." },
      { text: `Die Schenkel von ${big} sind die Strahlen ${S}${A} und ${S}${B}.`, ok: true, why: "Beide Winkel nutzen dieselben beiden Strahlen, nur der markierte Bogen ist ein anderer." },
      { text: `${small} ist größer als ${big}.`, ok: false, why: "Der innere Bogen ist immer der kleinere der beiden Winkel." },
      { text: `Zwei Strahlen mit gemeinsamem Anfangspunkt bilden nur einen Winkel.`, ok: false, why: "Die beiden Strahlen teilen die Ebene in zwei Winkel: einen kleineren und den Rest zum Vollwinkel." },
      { text: `Der Scheitelpunkt von ${big} ist ${A}.`, ok: false, why: "Der Scheitelpunkt ist der gemeinsame Anfangspunkt der Strahlen." },
      { text: `${small} und ${big} haben verschiedene Scheitelpunkte.`, ok: false, why: "Beide Winkel gehören zu denselben Strahlen und haben damit denselben Anfangspunkt." },
      { text: `Der Winkel ${big} hat längere Schenkel als ${small}.`, ok: false, why: "Die Schenkel sind dieselben Strahlen – nur der Bogen unterscheidet die Winkel." },
    ];
    let rows = sample(rng, POOL, 4);
    while (rows.every((r) => r.ok) || rows.every((r) => !r.ok)) rows = sample(rng, POOL, 4);
    const tb = truthTable(rows) as Extract<Content, { t: "table" }>;
    rows.forEach((r, i) => {
      const cell = tb.rows[i]![1]![0];
      if (cell && typeof cell === "object" && "gap" in cell && cell.gap === "select") {
        cell.mistakes = [{ option: r.ok ? 1 : 0, message: "Prüfe die Aussage an der Zeichnung noch einmal.", why: r.why, tag: "Aussage geprüft", next: "Vergleiche beide markierten Bögen." }];
      }
    });
    return {
      intro: [text(`Die Strahlen ${S}${A} und ${S}${B} bilden die Winkel ${small} (grün) und ${big} (Koralle).`)],
      steps: [{ ...step("Stimmt die Aussage? Entscheide für jede Zeile.", [figure(items, { margin: 2.6 }), tb], `Prüfe jede Aussage an den Bögen. Gehören ${small} und ${big} zu denselben Strahlen?`, rows.map((r) => `${r.text} – ${r.ok ? "stimmt" : "stimmt nicht"}`).join(" ")), hintRetry: `Die Strahlen ${S}${A} und ${S}${B} begrenzen beide markierten Bögen, prüfe zuerst die Zeile „${rows[0]!.text}“ Stimmt sie?` }],
    };
  }
  // Stufe 3: Winkel in Vielecken zuordnen und zählen
  const quad = rng() < 0.5;
  let P: Pt[];
  if (quad) {
    const w = randInt(rng, 7, 10), h = randInt(rng, 5, 7);
    P = [[0, h], [w, h], [w - randInt(rng, 0, 3), 0], [randInt(rng, 0, 3), randInt(rng, 0, 2)]];
    const cr = P.map((_, i) => (P[(i + 1) % 4][0] - P[i][0]) * (P[(i + 2) % 4][1] - P[(i + 1) % 4][1]) - (P[(i + 1) % 4][1] - P[i][1]) * (P[(i + 2) % 4][0] - P[(i + 1) % 4][0]));
    if (cr.some((c) => c > 0) && cr.some((c) => c < 0)) return winkelTeile(level, rng);
  } else {
    const w = randInt(rng, 8, 11), h = randInt(rng, 5, 7);
    P = [[0, h], [w, h], [randInt(rng, 2, w - 2), 0]];
  }
  const vn = quad ? ["A", "B", "C", "D"] : ["A", "B", "C"];
  const greek = shuffle(rng, GREEK.slice(0, P.length));
  const items: FigureItem[] = [poly(P)];
  P.forEach((V, i) => {
    items.push(arcMark(V, P[(i + 1) % P.length], P[(i + P.length - 1) % P.length], greek[i]));
    items.push(pt(V, vn[i]));
  });
  const pairs = P.map((_, i) => ({ left: greek[i], right: `Scheitelpunkt ${vn[i]}` }));
  // Zählen: an einer Ecke 1 bis 3 weitere Strecken zu Punkten auf den gegenüberliegenden Seiten (3 bis 5 Schenkel)
  const V = P[0];
  const extra = randInt(rng, 1, 3);
  const count2: FigureItem[] = [poly(P), ...P.map((p, i) => pt(p, vn[i]))];
  const targets: Pt[] = [];
  if (quad) {
    const cand: Pt[] = [mid(P[1], P[2]), P[2], mid(P[2], P[3])];
    targets.push(...(extra === 1 ? [P[2]] : extra === 2 ? pick(rng, [[cand[0], P[2]], [P[2], cand[2]], [cand[0], cand[2]]]) : cand));
  } else {
    const B = P[1], C = P[2];
    for (let i = 1; i <= extra; i++) targets.push([B[0] + ((C[0] - B[0]) * i) / (extra + 1), B[1] + ((C[1] - B[1]) * i) / (extra + 1)]);
  }
  // benachbarte Schenkel mindestens 7° auseinander, sonst neu würfeln
  const legDirs = [P[1], ...targets, P[P.length - 1]].map((q) => dirOf(V, q)).sort((x, y) => x - y);
  if (legDirs.some((d, i) => i > 0 && d - legDirs[i - 1] < 7)) return winkelTeile(level, rng);
  for (const t of targets) count2.push(seg(V, t));
  const nRays = 2 + targets.length;
  const nAngles = (nRays * (nRays - 1)) / 2;
  return {
    steps: [
      { ...step("Ordne jedem Winkel seinen Scheitelpunkt zu.", [figure(items, { margin: 1.8 }), matchWith(rng, shuffle(rng, pairs), [], (_li, _ri, l, r, correctRight) => ({
        message: `„${l}“ und „${r}“ passen nicht zusammen.`,
        why: `Der Bogen ${l} sitzt an der Ecke ${correctRight.slice(-1)}; dort treffen die beiden Schenkel zusammen.`,
        tag: "Scheitelpunkt", next: "Suche für jeden Buchstaben die Ecke, an der sein Bogen sitzt.",
      }))], `Beginne mit ${greek[0]}: An welcher Ecke sitzt sein Bogen?`, pairs.map((p) => `${p.left}: ${p.right.slice(-1)}`).join(" · ")), hintRetry: `Beginne mit ${greek[0]}, sein Bogen sitzt an einer Ecke des Vielecks. Welche beiden Seiten treffen sich dort?` },
      { ...step(
        "Wie viele Winkel (kleiner als 180°) mit dem Scheitelpunkt A siehst du in dieser Figur?",
        [figure(count2, { margin: 1.8 }), text(num(nAngles, { mistakes: [{ ...mistake(nRays - 1, "Zähle auch die Winkel, die aus mehreren kleinen Winkeln zusammengesetzt sind."), tag: "Winkel gezählt", why: "Es gibt kleine Winkel zwischen benachbarten Schenkeln und zusätzlich zusammengesetzte aus mehreren kleinen Winkeln.", next: "Zähle erst die kleinen Winkel, dann die zusammengesetzten." }, { ...mistake(nRays, "Du hast die Schenkel gezählt, nicht die Winkel."), tag: "Schenkel gezählt", why: "Gezählt werden Winkel, nicht Schenkel: Je zwei Linien bilden einen Winkel.", next: "Zähle erst die kleinen Winkel, dann die zusammengesetzten." }] }), " Winkel")],
        `Zähle bei A zuerst die kleinen Winkel zwischen benachbarten Linien. Welche Winkel kommen aus mehreren kleinen Winkeln dazu?`,
        `${nRays} Schenkel bei A: ${nRays - 1} kleine Winkel und zusammengesetzte, insgesamt ${nAngles}.`,
      ), hintRetry: "Bei A treffen mehrere Linien zusammen. Je zwei Linien bilden einen Winkel, auch wenn sie nicht nebeneinander liegen." },
    ],
  };
}

// winkel-bezeichnen -----------------------------------------------------------

const GREEK_NAMES: [string, string][] = [["α", "Alpha"], ["β", "Beta"], ["γ", "Gamma"], ["δ", "Delta"], ["ε", "Epsilon"]];

/** Ist die Drehung von p nach q (gegen den Uhrzeigersinn) um v höchstens 180°? */
const ccwSmall = (v: Pt, p: Pt, q: Pt) => mod360(dirOf(v, q) - dirOf(v, p)) <= 180;

function winkelBezeichnen(level: Level, rng: Rng): Draft {
  /** Karten für die drei Lücken der Drei-Punkte-Schreibweise: Scheitelpunkt in die Mitte, Umlaufsinn prüfen */
  const namingCards = (opts: string[], first: string, mid: string, last: string) => {
    const card = (correct: string, message: (o: string) => string, why: (o: string) => string, midCard = false) => opts.flatMap((o, i) => i === opts.indexOf(correct) ? [] : [{
      option: i, message: message(o), why: why(o),
      tag: midCard || o === mid ? "Scheitelpunkt" : "Umlaufsinn",
      next: "Prüfe zuerst den Scheitelpunkt, dann den Umlaufsinn.",
    }]);
    return {
      first: card(first, (o) => o === mid ? "Der Scheitelpunkt gehört in die Mitte." : "Die Reihenfolge ist vertauscht.",
        (o) => o === mid ? "Der Scheitelpunkt ist der gemeinsame Anfangspunkt der beiden Schenkel." : "Der markierte Bogen beginnt am anderen Nachbarpunkt."),
      mid: card(mid, () => "Der Scheitelpunkt gehört in die Mitte.", () => "Der Scheitelpunkt ist der gemeinsame Anfangspunkt der beiden Schenkel.", true),
      last: card(last, (o) => o === mid ? "Der Scheitelpunkt gehört in die Mitte." : "Die Reihenfolge ist vertauscht.",
        (o) => o === mid ? "Der Scheitelpunkt ist der gemeinsame Anfangspunkt der beiden Schenkel." : "Der markierte Bogen endet am anderen Nachbarpunkt."),
    };
  };
  if (level === 1) {
    const [g, h] = sample(rng, ["g", "h", "k", "s", "t", "a", "b"], 2);
    const a = randInt(rng, 30, 150);
    const d0 = randInt(rng, 0, 359);
    const V: Pt = [0, 0];
    const P1 = polar(V, 5, d0), P2 = polar(V, 5, d0 + a);
    // markierter Winkel: von g nach h gegen den Uhrzeigersinn (≤ 180) → ∢(g, h)
    const gFirst = rng() < 0.5;
    const [pg, ph] = gFirst ? [P1, P2] : [P2, P1];
    // zwei markierte Winkel: α (bis 180°) und β (überstumpf, von denselben Schenkeln) – Raten lohnt nicht
    const items: FigureItem[] = [seg(V, pg, { extend: "ray", label: g }), seg(V, ph, { extend: "ray", label: h }), arcMark(V, P1, P2, "α", { color: "accent" }), arcMark(V, P1, P2, "β", { reflex: true, color: "coral", r: 1.7 }), pt(V, "S")];
    const correct = gFirst ? `∢(${g}, ${h})` : `∢(${h}, ${g})`;
    const opts = [`∢(${g}, ${h})`, `∢(${h}, ${g})`];
    const turn = "Gehe vom ersten Schenkel aus gegen den Uhrzeigersinn: Durch welchen Bogen drehst du zum zweiten Schenkel?";
    const turnWhy = "Der erste Schenkel steht vor der Klammer; von ihm aus läuft die Drehung gegen den Uhrzeigersinn durch den markierten Bogen.";
    const letters = sample(rng, GREEK_NAMES, 3);
    const ord = ["erste", "zweite", "dritte", "vierte", "fünfte"];
    return {
      steps: [
        step("Ordne jedem griechischen Buchstaben seinen Namen zu.", [matchWith(rng, letters.map(([l, n]) => ({ left: l, right: n })), [], (_li, _ri, l, r, correctRight) => ({
          message: `„${l}“ und „${r}“ passen nicht zusammen.`,
          why: `${l} ist der ${ord[GREEK_NAMES.findIndex(([x]) => x === l)]} Buchstabe: ${correctRight}. Die Reihe heißt Alpha, Beta, Gamma, Delta, Epsilon.`,
          tag: "griechischer Buchstabe", next: "Zähle die Buchstaben von Alpha aus durch.",
        }))], "Beginne bei Alpha und zähle weiter. Wie heißt der dritte Buchstabe?", letters.map(([l, n]) => `${l} = ${n}`).join(" · ")),
        step(
          "Wie schreibt man die markierten Winkel α und β mit ihren Schenkeln?",
          [figure(items, { margin: 2.2 }), text("α = ", { ...sel(opts, opts.indexOf(correct)), mistakes: [{ option: 1 - opts.indexOf(correct), message: turn, why: turnWhy, tag: "Umlaufsinn", next: "Probiere beide Reihenfolgen und vergleiche, welcher Bogen zuerst kommt." }] }, "   β = ", { ...sel(opts, 1 - opts.indexOf(correct)), mistakes: [{ option: opts.indexOf(correct), message: turn, why: turnWhy, tag: "Umlaufsinn", next: "Probiere beide Reihenfolgen und vergleiche, welcher Bogen zuerst kommt." }] })],
          `Drehe von ${g} gegen den Uhrzeigersinn. Kommst du zuerst durch α oder durch β?`,
          `Dreht man ${gFirst ? g : h} gegen den Uhrzeigersinn, kommt man durch α zu ${gFirst ? h : g}: α = ${correct}. Dreht man ${gFirst ? h : g} gegen den Uhrzeigersinn, kommt man durch β zu ${gFirst ? g : h}: β = ${opts.find((o) => o !== correct)}.`,
        ),
      ],
    };
  }
  if (level === 2) {
    const [S, A, B] = sample(rng, POINT_LETTERS, 3);
    const a = randInt(rng, 30, 160);
    const d0 = randInt(rng, 0, 359);
    const V: Pt = [0, 0];
    const PA = polar(V, 5, d0), PB = polar(V, 5, d0 + a);
    const aFirst = rng() < 0.5; // A liegt auf dem ersten Schenkel (gegen den Uhrzeigersinn)
    const [p1, p2] = aFirst ? [PA, PB] : [PB, PA];
    const items: FigureItem[] = [seg(V, p1, { extend: "ray" }), seg(V, p2, { extend: "ray" }), arcMark(V, PA, PB), pt(V, S), pt(p1, A), pt(p2, B)];
    const opts = [A, B, S].sort();
    const cards = namingCards(opts, aFirst ? A : B, S, aFirst ? B : A);
    return {
      steps: [{ ...step(
        "Bezeichne den markierten Winkel mit drei Punkten.",
        [figure(items, { margin: 2.2 }), text("∢ ", { ...sel(opts, opts.indexOf(aFirst ? A : B)), mistakes: cards.first }, " ", { ...sel(opts, opts.indexOf(S)), mistakes: cards.mid }, " ", { ...sel(opts, opts.indexOf(aFirst ? B : A)), mistakes: cards.last })],
        `Der Scheitelpunkt ist ${S}. Von welchem Nachbarpunkt drehst du gegen den Uhrzeigersinn zuerst?`,
        aFirst ? `Von ${S}${A} aus gegen den Uhrzeigersinn nach ${S}${B}: ∢${A}${S}${B}` : `Von ${S}${B} aus gegen den Uhrzeigersinn nach ${S}${A}: ∢${B}${S}${A}`,
      ), hintRetry: "Der Bogen beginnt am Nachbarpunkt, von dem aus du gegen den Uhrzeigersinn drehst. Lies dort zuerst." }],
    };
  }
  // Stufe 3: Innenwinkel in Dreiecken/Vierecken, Umlaufsinn zufällig
  const quad = rng() < 0.4;
  const n = quad ? 4 : 3;
  const cx = 5, cy = 4;
  const base = randInt(rng, 0, 359);
  const P: Pt[] = range(0, n - 1).map((i) => polar([cx, cy], randInt(rng, 35, 50) / 10, base + (360 / n) * i + randInt(rng, -18, 18)));
  const names = quad ? ["A", "B", "C", "D"] : ["A", "B", "C"];
  const cw = rng() < 0.5;
  const labels = cw ? [names[0], ...names.slice(1).reverse()] : names;
  const vi = randInt(rng, 0, n - 1);
  const V = P[vi], prev = P[(vi + n - 1) % n], next = P[(vi + 1) % n];
  const Ln = labels[vi], Lp = labels[(vi + n - 1) % n], Lq = labels[(vi + 1) % n];
  const [first, last] = ccwSmall(V, prev, next) ? [Lp, Lq] : [Lq, Lp];
  const items: FigureItem[] = [poly(P), arcMark(V, prev, next, "", { color: "coral" }), ...P.map((p, i) => pt(p, labels[i]))];
  const opts = [...names];
  const cards = namingCards(opts, first, Ln, last);
  return {
    steps: [{ ...step(
      "Bezeichne den markierten Innenwinkel mit drei Punkten.",
      [figure(items, { margin: 1.8 }), text("∢ ", { ...sel(opts, opts.indexOf(first)), mistakes: cards.first }, " ", { ...sel(opts, opts.indexOf(Ln)), mistakes: cards.mid }, " ", { ...sel(opts, opts.indexOf(last)), mistakes: cards.last })],
      `Der Scheitelpunkt ist ${Ln}. Welcher Nachbarpunkt beginnt die Drehung gegen den Uhrzeigersinn?`,
      `Gegen den Uhrzeigersinn von ${Ln}${first} nach ${Ln}${last}: ∢${first}${Ln}${last} (nicht ∢${last}${Ln}${first})`,
    ), hintRetry: "Der markierte Bogen beginnt am Nachbarpunkt, von dem aus du gegen den Uhrzeigersinn drehst. Lies dort zuerst." }],
  };
}

// winkel-groesse-vergleichen --------------------------------------------------

function angleGroup(rng: Rng, a: number, len1: number, len2: number, label: string): FigureItem[] {
  return angleItems([0, 0], randInt(rng, 0, 359), a, len1, len2, label);
}

function winkelVergleichen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const equal = rng() < 0.25;
    let a = 0, b = 0;
    if (equal) { a = randInt(rng, 30, 150); b = a; }
    else if (level === 1) { do { a = randInt(rng, 20, 170); b = randInt(rng, 20, 170); } while (Math.abs(a - b) < 35); }
    else { a = randInt(rng, 40, 150); b = a + (rng() < 0.5 ? -1 : 1) * randInt(rng, 15, 25); if (b < 25 || b > 165) return winkelVergleichen(level, rng); }
    const bigIsA = a > b;
    // Stufe 2: meist hat der größere Winkel kurze Schenkel, manchmal lange; gleich große Winkel mit verschieden langen Schenkeln
    const shortBig = equal || rng() < 0.7;
    const lens = (big: boolean): [number, number] => {
      if (level === 1 && !equal) return [randInt(rng, 4, 6), randInt(rng, 4, 6)];
      const short = big === shortBig;
      return short ? [randInt(rng, 25, 32) / 10, randInt(rng, 25, 32) / 10] : [randInt(rng, 7, 9), randInt(rng, 7, 9)];
    };
    const [la1, la2] = lens(bigIsA), [lb1, lb2] = lens(!bigIsA);
    // Bogengröße täuscht manchmal: der kleinere Winkel bekommt den größeren Bogen
    const bigArcSmall = level === 2 && rng() < 0.5;
    const rA = bigArcSmall && !bigIsA ? 2 : 1.1, rB = bigArcSmall && bigIsA ? 2 : 1.1;
    const d0a = equal ? 0 : randInt(rng, 0, 359), d0b = equal ? pick(rng, [0, 180 - b]) : randInt(rng, 0, 359);
    const groups = [angleItems([0, 0], d0a, a, la1, la2, "α", { color: "accent", r: rA }), angleItems([0, 0], d0b, b, lb1, lb2, "β", { color: "coral", r: rB })];
    const correct = equal ? "Beide sind gleich groß." : bigIsA ? "α ist größer." : "β ist größer.";
    return {
      steps: [step(
        "Welcher Winkel ist größer?",
        [figure(arrange(groups, 2, 2.5), { margin: 1.8 }), choiceWith(rng, [correct], ["α ist größer.", "β ist größer.", "Beide sind gleich groß."], (option) => ({
          message: option === "Beide sind gleich groß." ? "Die Öffnungen sind verschieden weit." : "Vergleiche die Öffnungen der beiden Winkel.",
          why: equal ? "Die Schenkel sind verschieden lang, aber beide Winkel sind gleich weit geöffnet." : "Vergleiche nur die Öffnung: Die Länge der Schenkel und die Größe des Bogens ändern die Winkelgröße nicht.",
          tag: "Öffnung verglichen", next: "Fixiere den Scheitel und vergleiche die Richtungen der Schenkel.",
        }))],
        level === 1 ? "Lege die Scheitel von α und β übereinander. Liegt ein Schenkel außen?" : "Vergleiche nur die Öffnung von α und β. Wie lang die Schenkel sind, zählt nicht.",
        equal ? "Beide Winkel sind gleich weit geöffnet – nur die Schenkel sind verschieden lang." : `${bigIsA ? "α" : "β"} ist weiter geöffnet${level === 2 ? " – egal, wie lang die Schenkel sind" : ""}.`,
      )],
    };
  }
  if (rng() < 0.6) {
    let vals: number[] = [];
    do vals = [0, 1, 2, 3].map(() => randInt(rng, 20, 170)); while (vals.some((v, i) => vals.some((w, j) => i !== j && Math.abs(v - w) < 12)));
    const names = ["α", "β", "γ", "δ"];
    const groups = vals.map((v, i) => angleGroup(rng, v, randInt(rng, 3, 7), randInt(rng, 3, 7), names[i]));
    return {
      steps: [step(
        "Ordne die Winkel der Größe nach.",
        [figure(arrange(groups, 2, 2.5), { margin: 1.8 }), sortNode(rng, vals.map((v, i) => ({ text: names[i], key: v })), true, "der kleinste zuerst")],
        `Beginne mit ${names[0]} und ${names[1]}: Welcher ist weiter geöffnet?`,
        names.map((n, i) => ({ n, v: vals[i] })).sort((x, y) => x.v - y.v).map((x) => x.n).join(" < "),
      )],
    };
  }
  // Torschusswinkel: Wer am nächsten am Tor steht, hat nicht unbedingt den größten Winkel
  for (let attempt = 0; attempt < 2000; attempt++) {
    const G1: Pt = [7, 1], G2: Pt = [11, 1];
    const pls = [0, 1, 2].map(() => [randInt(rng, 1, 17), randInt(rng, 3, 12)] as Pt);
    if (pls.some((p, i) => pls.some((q, j) => i < j && dist(p, q) < 3))) continue;
    // kein Kind (samt Namen) auf den Linien eines anderen Kindes zu den Pfosten
    const segDist = (p: Pt, a: Pt, b: Pt) => { const dx = b[0] - a[0], dy = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); return dist(p, [a[0] + t * dx, a[1] + t * dy]); };
    if (pls.some((p, i) => pls.some((q, j) => i !== j && (segDist(p, q, G1) < 1.6 || segDist(p, q, G2) < 1.6)))) continue;
    const ang = pls.map((p) => angleAt(p, G1, G2));
    const sorted = [...ang].sort((x, y) => y - x);
    if (sorted[0] - sorted[1] < 10 || sorted[1] - sorted[2] < 5) continue;
    const best = ang.indexOf(sorted[0]);
    const dists = pls.map((p) => dist(p, [9, 1]));
    if (dists.indexOf(Math.min(...dists)) === best) continue;
    const who = sample(rng, NAMES, 3);
    const items: FigureItem[] = [seg(G1, G2, { color: "accent" }), txt([9, 0.2], "Tor"), ...pls.flatMap((p, i) => [seg(p, G1, { color: "muted" }), seg(p, G2, { color: "muted" }), arcMark(p, G1, G2), pt(p, who[i])])];
    return {
      intro: [text("Drei Kinder schießen aufs Tor. Je größer der Winkel zwischen den Linien zu den Torpfosten ist, desto leichter trifft man.")],
      steps: [{ ...step(
        "Wer hat den größten Schusswinkel?",
        [{ t: "figure", width: 18, height: 13, items }, choiceWith(rng, [who[best]], who.filter((_, i) => i !== best), (option) => ({
          message: `${option} hat nicht den größten Schusswinkel.`,
          why: `${who[best]} steht weit seitlich; dadurch ist der Winkel zu den Pfosten größer als bei den anderen.`,
          tag: "Schusswinkel", next: "Vergleiche die Öffnung zwischen den beiden Linien zu den Pfosten.",
        }))],
        "Vergleiche bei jedem Kind die beiden Linien zum Tor. Bei wem gehen sie am weitesten auseinander?",
        `${who[best]} hat den größten Schusswinkel – auch wenn ein anderes Kind näher am Tor steht.`,
      ), hintRetry: `Vergleiche zuerst bei ${who[0]} die beiden Linien zu den Torpfosten. Je weiter sie auseinandergehen, desto größer ist der Winkel.` }],
      context: "sport: torschuss",
    };
  }
  return winkelVergleichen(2, rng);
}

// ===========================================================================
// 3.3 Winkel messen
// ===========================================================================

// winkel-arten-erkennen -------------------------------------------------------

const ARTEN = ["spitzer Winkel", "rechter Winkel", "stumpfer Winkel", "gestreckter Winkel", "überstumpfer Winkel", "Vollwinkel"];
const ART_BEREICH = ["kleiner als 90°", "genau 90°", "zwischen 90° und 180°", "genau 180°", "zwischen 180° und 360°", "genau 360°"];
const artOf = (v: number) => (v < 90 ? 0 : v === 90 ? 1 : v < 180 ? 2 : v === 180 ? 3 : v < 360 ? 4 : 5);
const valueOfArt = (rng: Rng, art: number) => [randInt(rng, 5, 85), 90, randInt(rng, 95, 175), 180, randInt(rng, 185, 355), 360][art];
const artKurz = (art: number) => ARTEN[art].replace("er Winkel", "");
const artWhy = (v: number, wrongArt: number) => `${v}° ist ${ART_BEREICH[artOf(v)]} – also ${artKurz(artOf(v))}, nicht ${artKurz(wrongArt)}.`;

/**
 * Winkelskizze je Winkelart (nur die Form: Schenkel am Scheitel, Bogen für die Öffnung) – feste typische Öffnungen, nicht die
 * Gradzahlen der Aufgabe, und ohne Gradzahl im Bild.
 */
const ART_FORM = [50, 90, 130, 180, 300, 360];
/** Rahmen der Winkelkarten (alle gleich groß): jede Form so groß wie möglich hineingesetzt und als Ganzes mittig */
const ART_BOX = { w: 5, h: 3.6, pad: 0.45 };
function artCard(art: number): Content {
  const a = ART_FORM[art];
  // Umriss bei Schenkellänge 1 (Bogen r = 1/3): Scheitel, beide Schenkelenden und der Bogen über die Öffnung 0° … a
  const dirs = [0, a % 360, ...range(0, 72).map((i) => (Math.min(a, 360) * i) / 72)];
  const unit: Pt[] = [[0, 0], polar([0, 0], 1, 0), polar([0, 0], 1, a % 360), ...dirs.map((d) => polar([0, 0], 1 / 3, d))];
  const bx = [Math.min(...unit.map((p) => p[0])), Math.max(...unit.map((p) => p[0]))];
  const by = [Math.min(...unit.map((p) => p[1])), Math.max(...unit.map((p) => p[1]))];
  const L = Math.min(ART_BOX.w / (bx[1] - bx[0]), ART_BOX.h / (by[1] - by[0]));
  const W = ART_BOX.w + 2 * ART_BOX.pad, H = ART_BOX.h + 2 * ART_BOX.pad;
  // Scheitel so, dass die Mitte des Umrisses in der Rahmenmitte liegt
  const V: Pt = [W / 2 - L * (bx[0] + bx[1]) / 2, H / 2 - L * (by[0] + by[1]) / 2];
  const r = L / 3, A = polar(V, L, 0);
  const items: FigureItem[] = art === 5
    ? [seg(V, A), { k: "arc", center: V, r, from: 4, to: 356 }]
    : art === 1
      ? [seg(V, A), seg(V, polar(V, L, 90)), { k: "right-angle", at: V, a: A, b: polar(V, L, 90) }]
      : art === 3
        ? [seg(V, A), seg(V, polar(V, L, 180)), { k: "arc", center: V, r, from: 0, to: 180 }]
        : angleItems(V, 0, a, L, L, undefined, { reflex: a > 180, r });
  return { t: "figure", width: W, height: H, items } as Content;
}

function winkelArten(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const arts = sample(rng, range(0, 5), 4);
    const values = arts.map((art) => valueOfArt(rng, art));
    const pairs = arts.map((art, i) => ({ left: deg(values[i]), right: ARTEN[art] }));
    return {
      steps: [{ ...step(
        "Ordne jeder Gradzahl die passende Winkelart zu.",
        [withArtCards(matchWith(rng, pairs, ARTEN, (li, _ri, l, r) => ({
          message: `„${l}“ und „${r}“ passen nicht zusammen.`,
          why: artWhy(values[li], ARTEN.indexOf(r)), tag: "Winkelart",
          next: "Vergleiche die Gradzahl mit 90° und 180°.",
        })))],
        `Nimm die ${deg(values[0]!)}. Ist sie unter 90°, genau 90°, dazwischen, genau 180° oder darüber?`,
        pairs.map((p) => `${p.left}: ${p.right}`).join(" · "),
      ), hintRetry: `Vergleiche zuerst ${deg(values[0]!)} mit 90°. Ist die Zahl kleiner, gleich oder größer?` }],
    };
  }
  if (level === 2) {
    const arts = sample(rng, range(0, 4), 4);
    const kinds = arts.map((art) => [randInt(rng, 78, 88), 90, rng() < 0.5 ? randInt(rng, 92, 102) : randInt(rng, 168, 177), 180, randInt(rng, 183, 195)][art]);
    const names = ["α", "β", "γ", "δ"];
    const groups = kinds.map((v, i) => angleItems([0, 0], randInt(rng, 0, 359), v, 4, 4, names[i], { reflex: v > 180 }));
    const pairs = kinds.map((v, i) => ({ left: names[i], right: ARTEN[artOf(v)] }));
    return {
      steps: [{ ...step(
        "Ordne jedem Winkel seine Winkelart zu. Prüfe knappe Fälle mit dem Geodreieck.",
        [{ ...figure(arrange(groups, 2, 3), { margin: 2.2 }), tool: "geodreieck" } as Content, matchWith(rng, pairs, ARTEN.slice(0, 5), (li, _ri, l, r) => ({
          message: `„${l}“ und „${r}“ passen nicht zusammen.`,
          why: `${names[li]} ist etwa ${kinds[li]}° groß – also ${artKurz(artOf(kinds[li]))}, nicht ${artKurz(ARTEN.indexOf(r))}.`,
          tag: "Winkelart", next: "Vergleiche mit einem rechten Winkel (90°) und einem gestreckten Winkel (180°).",
        }))],
        `Ist ${names[0]} kleiner als 90°, genau 90° oder zwischen 90° und 180°? Ist er genau 180° oder darüber?`,
        kinds.map((v, i) => `${names[i]} ≈ ${v}°: ${ARTEN[artOf(v)]}`).join(" · "),
      ), hintRetry: `Beginne mit ${names[0]}. Miss seine Öffnung zuerst mit dem Geodreieck.` }],
    };
  }
  // Stufe 3: Grenzfälle und Bereiche
  const art = pick(rng, [0, 2, 4]);
  const pool = [90, 180, 360, 0.5 * 0 + randInt(rng, 1, 89), randInt(rng, 91, 179), randInt(rng, 181, 359), 89, 91, 179, 181, 359];
  const values = [...new Set(sample(rng, pool, 6))];
  if (!values.some((v) => artOf(v) === art)) values[0] = art === 0 ? 89 : art === 2 ? 91 : 181;
  const correct = values.filter((v) => artOf(v) === art).map(deg);
  const wrong = values.filter((v) => artOf(v) !== art).map(deg);
  const SENT: { parts: Inline[]; expl: string; why: string }[] = [
    { parts: ["Ein Winkel von genau 90° ist ein ", sel(["spitzer", "rechter", "stumpfer"], 1), " Winkel."], expl: "90° ist ein rechter Winkel.", why: "Genau 90° liegt auf der Grenze zwischen den beiden anderen Möglichkeiten und hat einen eigenen Namen." },
    { parts: ["Ein Winkel, der größer als 90° und kleiner als 180° ist, heißt ", sel(["spitzer", "stumpfer", "überstumpfer"], 1), " Winkel."], expl: "Zwischen 90° und 180°: stumpf.", why: "Zwischen 90° und 180° liegt die mittlere Winkelart – größer als ein rechter, kleiner als ein gestreckter Winkel." },
    { parts: ["Ein überstumpfer Winkel ist größer als ", sel(["90°", "180°", "270°"], 1), " und kleiner als ", sel(["180°", "270°", "360°"], 2), "."], expl: "Überstumpf: zwischen 180° und 360°.", why: "Überstumpf heißt: mehr als die halbe Drehung, aber noch nicht die volle Drehung." },
    { parts: ["Ein spitzer Winkel ist kleiner als ", sel(["45°", "90°", "180°"], 1), "."], expl: "Spitz: kleiner als 90°.", why: "Spitz bleibt unter der rechten Öffnung." },
    { parts: ["Ein Winkel von 180° heißt ", sel(["stumpfer", "gestreckter", "überstumpfer"], 1), " Winkel."], expl: "180° ist ein gestreckter Winkel.", why: "Bei der halben vollen Drehung liegen die Schenkel auf einer Geraden – diese Winkelart hat einen eigenen Namen." },
    { parts: ["Ein Winkel von 360° heißt ", sel(["überstumpfer Winkel", "gestreckter Winkel", "Vollwinkel"], 2), "."], expl: "360° ist ein Vollwinkel.", why: "Die volle Drehung bringt den Schenkel zum Ausgangsstrahl zurück und hat einen eigenen Namen." },
    { parts: ["Die Schenkel eines gestreckten Winkels bilden zusammen eine ", sel(["Strecke", "Gerade", "Kreislinie"], 1), "."], expl: "Beim gestreckten Winkel liegen die Schenkel auf einer Geraden.", why: "Beim Übergang zu dieser Winkelart setzen sich beide Schenkel jenseits des Scheitels fort – es bleibt keine begrenzte Strecke." },
  ];
  const sents = sample(rng, SENT, 2);
  const sentHints = [
    "Der erste Satz fragt nach genau 90°. Zähle die Winkelarten von spitz aus weiter.",
    "Der erste Satz fragt nach dem Bereich zwischen 90° und 180°. Zähle die Winkelarten von recht aus weiter.",
    "Der erste Satz fragt nach dem Bereich von überstumpf. Vergleiche ihn mit der halben und der vollen Drehung.",
    "Der erste Satz fragt nach der Grenze von spitz. Vergleiche sie mit einem rechten Winkel.",
    "Der erste Satz fragt nach 180°. Welche Winkelart steht zwischen stumpf und überstumpf?",
    "Der erste Satz fragt nach 360°. Zähle die Winkelarten bis zur vollen Drehung weiter.",
    "Der erste Satz fragt nach den Schenkeln bei 180°. Verfolge beide über den Scheitel hinaus.",
  ];
  const withCards = (s: { parts: Inline[]; why: string }) => text(...s.parts.map((part) => {
    if (typeof part !== "object" || part === null || !("gap" in part) || part.gap !== "select") return part;
    return { ...part, mistakes: part.options.flatMap((_, option) => option === part.answer ? [] : [{ option, message: "Das passt noch nicht.", why: s.why, tag: "Winkelart", next: "Ordne die Winkelarten von klein nach groß." }]) };
  }));
  return {
    steps: [
      { ...step(`Welche Winkel sind ${ARTEN[art].replace("er Winkel", "")}? Wähle alle aus.`, [choiceWith(rng, correct, wrong, (option) => ({
        message: "Dieser Winkel gehört zu einer anderen Winkelart.",
        why: `${option} ist ${ART_BEREICH[artOf(Number(option.replace("°", "")))]} – also ${artKurz(artOf(Number(option.replace("°", ""))))}.`,
        tag: "Winkelart", next: "Prüfe die Grenzen 90° und 180°.",
      }))], art === 0 ? "Gesucht sind Winkel kleiner als 90°. Welche der Zahlen liegen darunter?" : art === 2 ? "Gesucht sind Winkel zwischen 90° und 180°. Welche der Zahlen liegen dazwischen?" : "Gesucht sind Winkel zwischen 180° und 360°. Welche der Zahlen liegen dazwischen?", `${ARTEN[art].replace("er Winkel", "")}: ${correct.join(", ")}`), hintRetry: art === 4 ? `Die Zahlen sind ${values.map(deg).join(", ")}. Genau 180° und genau 360° gehören nicht dazu, prüfe die Zahlen dazwischen.` : art === 2 ? `Die Zahlen sind ${values.map(deg).join(", ")}. Genau 90° und genau 180° gehören nicht dazu, prüfe die Zahlen dazwischen.` : `Die Zahlen sind ${values.map(deg).join(", ")}. Genau 90° gehört nicht dazu, prüfe die Zahlen darunter.`,
      // Tipp-Bild: die sechs Winkelarten als Form (Gradzahlen der Aufgabe sind nicht gezeichnet – sonst wäre die Auswahl schon getroffen)
      hintShow: [{ t: "figrow", cols: 3, items: ARTEN.map((name, i) => ({ content: artCard(i), label: name })) }] },
      { ...step("Ergänze die Sätze.", sents.map(withCards), sentHints[SENT.indexOf(sents[0]!)]!, sents.map((s) => s.expl).join(" ")), hintRetry: "Ein rechter Winkel hat 90°, ein gestreckter 180°. Vergleiche die gesuchte Winkelart mit diesen beiden Winkeln." },
    ],
  };
}

/** Zuordnung mit Winkelskizzen als Bildkarten rechts (Name bleibt darunter; Fingerabdruck wie ohne Bilder) */
function withArtCards(node: MatchNode): MatchNode {
  return keyLike({ ...node, rightCards: node.right.map((name) => artCard(ARTEN.indexOf(name))) }, node);
}

// winkel-schaetzen ------------------------------------------------------------

function winkelSchaetzen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    let vals: number[] = [];
    do vals = [0, 1, 2, 3].map(() => randStep(rng, 15, 175, 5)); while (vals.some((v, i) => vals.some((w, j) => i !== j && Math.abs(v - w) < 35)));
    const names = ["α", "β", "γ", "δ"];
    const groups = vals.map((v, i) => angleItems([0, 0], randInt(rng, 0, 359), v, 4, 4, names[i]));
    const pairs = vals.map((v, i) => ({ left: names[i], right: deg(v) }));
    return {
      steps: [{ ...step(
        "Schätze: Welche Gradzahl passt zu welchem Winkel?",
        [figure(arrange(groups, 2, 3), { margin: 2.2 }), matchWith(rng, pairs, [], (li, _ri, l, r, correctRight) => ({
          message: `„${l}“ und „${r}“ passen nicht zusammen.`,
          why: `${l} ist etwa ${correctRight} groß; ${r} wäre ${Number(r.replace("°", "")) < vals[li] ? "viel kleiner" : "viel größer"}.`,
          tag: "Schätzung", next: "Vergleiche die Öffnung mit 90° und 180°.",
        }))],
        "Beginne mit α: Ist α kleiner oder größer als 90°?",
        pairs.map((p) => `${p.left}: ${p.right}`).join(" · "),
      ), hintRetry: `Merke dir die Öffnung von ${names[0]} als Bezug. Welcher Winkel ist deutlich weiter geöffnet, welcher deutlich enger?` }],
    };
  }
  const tol = level === 2 ? 15 : 10;
  const kind = level === 2 ? 0 : randInt(rng, 0, 2);
  const v = kind === 0 ? randInt(rng, 15, 165) : kind === 1 ? randInt(rng, 100, 175) : randInt(rng, 190, 340);
  const items = angleItems([0, 0], randInt(rng, 0, 359), v, 5, 5, "α");
  const mistakes: Mistake[] = v > 180 ? [mistake(360 - v, "α ist überstumpf – größer als 180°.")] : [mistake(180 - v, v < 90 ? "α ist spitz – kleiner als 90°." : "α ist stumpf – größer als 90°.")];
  return {
    steps: [{ ...step(
      `Schätze die Größe von α. Richtig ist alles, was höchstens ${tol}° danebenliegt.`,
      [figure(items, { margin: 2.4 }), text("α ≈ ", angGap(v, mistakes, tol))],
      v > 180 ? "α ist überstumpf. Wie groß ist der kleine Winkel zwischen den Schenkeln?" : v > 135 ? "Vergleiche α mit dem gestreckten Winkel (180°). Wie viel fehlt noch?" : "Liegt α näher an 90° oder an 45°?",
      v > 180 ? `α ist etwa ${v}° groß – α ergänzt den kleinen Winkel zu 360°.` : v > 135 ? `α ist etwa ${v}° groß – fast ein gestreckter Winkel (180°).` : `α ist etwa ${v}° groß – ${v < 90 ? "kleiner" : "größer"} als ein rechter Winkel (90°).`,
    ), hintRetry: v > 180 ? "Schätze zuerst den kleinen Winkel zwischen den Schenkeln. Der Rest bis zum vollen Kreis ist α." : v > 135 ? "Stelle dir die gerade Linie bei 180° vor. Schätze den Abstand von α zu dieser Linie." : "Ein rechter Winkel hat 90°. Schätze, wie weit α darüber oder darunter liegt." }],
  };
}

// winkel-messen ---------------------------------------------------------------

function winkelMessen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    let v = 0, d0 = 0;
    if (level === 1) {
      do v = randStep(rng, 15, 165, 5); while (v === 90);
      d0 = rng() < 0.6 ? 0 : 180 - v; // erster Schenkel waagerecht nach rechts oder zweiter waagerecht nach links
    } else {
      do v = randInt(rng, 12, 168); while ((v % 5 === 0 && rng() < 0.7) || Math.abs(v - 90) < 3);
      d0 = randInt(rng, 0, 359);
    }
    const V: Pt = [0, 0];
    const names = sample(rng, POINT_LETTERS, 3) as [string, string, string];
    const items = angleItems(V, d0, v, randInt(rng, 7, 9), randInt(rng, 7, 9), "α", { names });
    const measureStep = step(
      "Miss den Winkel α mit dem Geodreieck.",
      [figure(items, { margin: 1.8, tool: true }), text("α = ", angGap(v, scaleMistakes(v), TOL))],
      "Lege den Nullpunkt auf den Scheitel und die lange Kante auf einen Schenkel. Beginne an der Skala, die an diesem Schenkel bei 0° anfängt.",
      `α ist ${v < 90 ? "spitz" : "stumpf"} und ${v}° groß.`,
    );
    measureStep.worked = [
      { title: "Geodreieck anlegen", text: "Nullpunkt auf den Scheitel, lange Kante auf einen Schenkel." },
      { title: "Skala wählen", text: `α ist ${v < 90 ? "spitz" : "stumpf"}: Lies an der Skala ab, die an deinem Schenkel mit 0° beginnt.` },
      { title: "Ablesen", text: `α = ${v}°`, calc: [`α = ${v}°`] },
    ];
    return { steps: [{ ...measureStep, hintRetry: "Prüfe deinen abgelesenen Wert: Ein spitzer Winkel ist kleiner als 90°, ein stumpfer liegt zwischen 90° und 180°." }] };
  }
  // Stufe 3: Dreieck im Gitter, zwei Innenwinkel messen und mit der Innenwinkelsumme prüfen
  for (let attempt = 0; attempt < 500; attempt++) {
    const P: Pt[] = [[randInt(rng, 0, 3), randInt(rng, 6, 9)], [randInt(rng, 9, 13), randInt(rng, 5, 9)], [randInt(rng, 2, 11), randInt(rng, 0, 2)]];
    const angs = P.map((p, i) => angleAt(p, P[(i + 1) % 3], P[(i + 2) % 3]));
    if (angs.some((a) => a < 25) || dist(P[0], P[1]) < 7 || dist(P[1], P[2]) < 6 || dist(P[0], P[2]) < 6) continue;
    const [ia, ib] = sample(rng, [0, 1, 2], 2).sort();
    const ic = [0, 1, 2].find((i) => i !== ia && i !== ib)!;
    const names = ["A", "B", "C"];
    const g = ["α", "β", "γ"];
    const items: FigureItem[] = [poly(P), ...P.map((p, i) => pt(p, names[i])), arcMark(P[ia], P[(ia + 1) % 3], P[(ia + 2) % 3], g[ia]), arcMark(P[ib], P[(ib + 1) % 3], P[(ib + 2) % 3], g[ib])];
    const va = Math.round(angs[ia]), vb = Math.round(angs[ib]);
    return {
      steps: [
        { ...step(
          `Miss die Innenwinkel ${g[ia]} und ${g[ib]} des Dreiecks.`,
          [figure(items, { margin: 1.5, grid: true, tool: true }), text(`${g[ia]} = `, angGap(va, [...scaleMistakes(va), { ...mistake(vb, `Das ist der Wert von ${g[ib]}.`), tag: "vertauscht", why: `Prüfe, welcher Bogen zu ${g[ia]} gehört – hier der am Scheitel ${names[ia]} markierte.`, next: "Ordne jedem Bogen seinen Scheitelpunkt zu." }], TOL), `   ${g[ib]} = `, angGap(vb, [...scaleMistakes(vb), { ...mistake(va, `Das ist der Wert von ${g[ia]}.`), tag: "vertauscht", why: `Prüfe, welcher Bogen zu ${g[ib]} gehört – hier der am Scheitel ${names[ib]} markierte.`, next: "Ordne jedem Bogen seinen Scheitelpunkt zu." }], TOL))],
          `Lege das Geodreieck an den Scheitel von ${g[ia]}. Welche Skala beginnt dort bei 0°?`,
          `${g[ia]} ≈ ${va}°, ${g[ib]} ≈ ${vb}°`,
        ), hintRetry: `Beginne mit ${g[ia]}. Lege den Nullpunkt auf ${names[ia]} und die lange Kante auf einen Schenkel.` },
        { ...step(
          `Prüfe mit der Innenwinkelsumme: ${g[ic]} = 180° − ${g[ia]} − ${g[ib]}`,
          [figure(items, { margin: 1.5, grid: true, tool: true }), text(`${g[ic]} = `, angGap(180 - va - vb, [], TOL))],
          `Gemessen: ${g[ia]} ≈ ${va}°, ${g[ib]} ≈ ${vb}°. Welche Summe ergänzt ${g[ic]} zu 180°?`,
          "Die Innenwinkel eines Dreiecks ergeben immer 180°.",
        ), hintRetry: `Addiere zuerst ${g[ia]} und ${g[ib]}. Danach ziehst du die Summe von 180° ab.` },
      ],
    };
  }
  return winkelMessen(2, rng);
}

// winkel-ueberstumpf-messen ---------------------------------------------------

function ueberstumpfMessen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const b = level === 1 ? randStep(rng, 20, 170, 5) : randInt(rng, 15, 170);
    const a = 360 - b;
    const d0 = randInt(rng, 0, 359);
    const V: Pt = [0, 0];
    const A = polar(V, 7, d0), B = polar(V, 7, d0 + b);
    const items: FigureItem[] = [seg(V, A), seg(V, B), arcMark(V, A, B, "α", { reflex: true, color: "accent", r: 1.5 }), pt(V, "S")];
    if (level === 1) {
      items.push(arcMark(V, A, B, `${b}°`, { color: "muted" }));
      return {
        steps: [step(
          "Berechne den überstumpfen Winkel α.",
          [figure(items, { margin: 2.6 }), text("α = ", angGap(a, [{ ...mistake(180 - b, "α ergänzt den kleinen Winkel zum Vollwinkel (360°), nicht zu 180°."), tag: "Ergänzungswinkel", why: "Der ganze Kreis misst 360°. Du hast nur bis zur halben Drehung gerechnet.", next: "Rechne 360° minus den kleinen Winkel." }, { ...mistake(b, "Gesucht ist der große, überstumpfe Winkel α."), tag: "kleiner Winkel", why: "Angegeben ist der kleine Winkel; α ist der Rest zum Vollwinkel.", next: "Ziehe den kleinen Winkel von 360° ab." }]))],
          `Ein voller Kreis hat 360°. Rechne 360° − ${b}°.`,
          `α = 360° − ${b}° = ${a}°`,
        )],
      };
    }
    items.push(arcMark(V, A, B, "β", { color: "muted" }));
    return {
      steps: [
        { ...step("Miss zuerst den kleinen Winkel β.", [figure(items, { margin: 2.6, tool: true }), text("β = ", angGap(b, scaleMistakes(b), TOL))], "Lege den Nullpunkt auf S. Welche Skala beginnt am Schenkel, den du anlegst?", `β ≈ ${b}°`), hintRetry: "Nimm die Skala, die an dem Schenkel, den du angelegt hast, bei 0° beginnt, und lies β dort ab." },
        { ...step("Berechne jetzt α.", [figure(items, { margin: 2.6, tool: true }), text("α = ", angGap(a, [{ ...mistake(180 - b, "α ergänzt β zum Vollwinkel (360°), nicht zu 180°."), tag: "Ergänzungswinkel", why: "Du hast bis zur halben Drehung gerechnet; der ganze Kreis misst 360°.", next: "Rechne 360° minus den kleinen Winkel β." }, { ...mistake(180 + b, "Rechne 360° − β."), tag: "180° + β", why: "Du hast β zur halben Drehung addiert. α ist der Rest zum vollen Kreis.", next: "Subtrahiere β von 360°." }], TOL))], `Du hast β ≈ ${b}° gemessen. Rechne 360° − ${b}°.`, `α = 360° − ${b}° = ${a}°`), hintRetry: "α ist der große Rest zum vollen Kreis. Sein Wert muss größer als 180° sein, denn β ist kleiner als 180°." },
      ],
    };
  }
  // Stufe 3: ∢ABC aus Gitterpunkten
  for (let attempt = 0; attempt < 400; attempt++) {
    const B: Pt = [randInt(rng, 5, 9), randInt(rng, 4, 7)];
    const P: Pt = [B[0] + randInt(rng, -5, 5), B[1] + randInt(rng, -4, 4)];
    const Q: Pt = [B[0] + randInt(rng, -5, 5), B[1] + randInt(rng, -4, 4)];
    if (dist(P, B) < 4 || dist(Q, B) < 4) continue;
    const small = angleAt(B, P, Q);
    if (small < 25 || small > 165) continue;
    // A so wählen, dass ∢ABC (gegen den Uhrzeigersinn von BA nach BC) überstumpf ist
    const [A, C] = ccwSmall(B, P, Q) ? [Q, P] : [P, Q];
    const val = Math.round(360 - small);
    const items: FigureItem[] = [seg(B, A, { extend: "ray" }), seg(B, C, { extend: "ray" }), arcMark(B, A, C, "", { reflex: true, color: "accent", r: 1.3 }), pt(A, "A"), pt(B, "B"), pt(C, "C")];
    return {
      steps: [{ ...step(
        "Bestimme den überstumpfen Winkel ∢ABC.",
        [figure(items, { margin: 1.5, grid: true, tool: true }), text("∢ABC = ", angGap(val, [mistake(Math.round(small), "Das ist der kleine Winkel. ∢ABC ist der überstumpfe."), mistake(Math.round(180 - small), "Miss den kleinen Winkel an der richtigen Skala und ziehe ihn von 360° ab."), mistake(Math.round(180 + small), "Prüfe den kleinen Winkel: Ist er spitz oder stumpf? Du hast wohl an der falschen Skala abgelesen.")], TOL))],
        "Miss zuerst den kleinen Winkel an der richtigen Skala. Was bleibt bis 360° übrig?",
        `kleiner Winkel ≈ ${Math.round(small)}°, also ∢ABC ≈ 360° − ${Math.round(small)}° = ${val}°`,
      ), hintRetry: "Miss zuerst den kleinen Winkel zwischen den Schenkeln. Er ist spitz oder stumpf, nie überstumpf, und ergänzt den großen Winkel zum vollen Kreis." }],
    };
  }
  return ueberstumpfMessen(2, rng);
}

// winkel-vollwinkel-berechnen -------------------------------------------------

function vollwinkelBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const straight = rng() < 0.5;
    const V: Pt = [0, 0];
    if (straight) {
      let a = 0;
      do a = randStep(rng, 15, 165, 5); while (Math.abs(a - 90) < 10);
      const d = randInt(rng, -20, 20);
      let drawn = a;
      for (let i = 0; i < 20 && drawn === a; i++) { const j = jitter(rng, a); if (keepsType(a, j)) drawn = j; }
      if (drawn < 20 || drawn > 160) return vollwinkelBerechnen(level, rng); // sehr spitze Skizzen: Gradzahl passt nicht in den Bogen
      const L1 = polar(V, 6, d), L2 = polar(V, 6, d + 180), R = polar(V, 5, d + drawn);
      const items: FigureItem[] = [seg(L2, L1), seg(V, R), arcMark(V, L1, R, `${a}°`, { color: "muted" }), arcMark(V, R, L2, "β", { color: "accent" }), pt(V, "S")];
      return {
        steps: [step("Berechne β, ohne zu messen.", [figure(items, { margin: 2.4 }), NOT_TO_SCALE, text("β = ", angGap(180 - a, [{ ...mistake(360 - a, "Die beiden Winkel liegen an einer Geraden: zusammen 180°, nicht 360°."), tag: "Vollwinkel statt gestreckt", why: "Die beiden Winkel liegen an einer Geraden; hier gilt die halbe Drehung.", next: "Rechne 180° minus den gegebenen Winkel." }]))], `Eine Gerade hat 180°. Rechne 180° − ${a}°.`, `β = 180° − ${a}° = ${180 - a}°`)],
      };
    }
    const a = randStep(rng, 20, 340, 5);
    if (Math.abs(a - 180) < 15) return vollwinkelBerechnen(level, rng);
    const d0 = randInt(rng, 0, 359);
    const A = polar(V, 6, d0), B = polar(V, 6, d0 + jitter(rng, a, 10, 350));
    const items: FigureItem[] = [seg(V, A), seg(V, B), arcMark(V, A, B, `${a}°`, { reflex: a > 180, color: "muted" }), arcMark(V, A, B, "β", { reflex: a < 180, color: "accent", r: 1.7 }), pt(V, "S")];
    return {
      steps: [step("Berechne β, ohne zu messen.", [figure(items, { margin: 2.8 }), NOT_TO_SCALE, text("β = ", angGap(360 - a, [{ ...mistake(Math.abs(180 - a), "Die beiden Winkel ergeben zusammen einen Vollwinkel (360°)."), tag: "Vollwinkel", why: "Die beiden Winkel liegen um den Scheitelpunkt; zusammen ergeben sie den ganzen Kreis.", next: "Rechne 360° minus den gegebenen Winkel." }]))], `Der gegebene Winkel ist ${a}°. Wie viel fehlt bis zum vollen Kreis?`, `β = 360° − ${a}° = ${360 - a}°`)],
    };
  }
  if (level === 2) {
    const CTX = [
      { ctx: "pizza", ns: [6, 8, 10, 12], text: (n: number) => `Eine Pizza wird in ${n} gleich große Stücke geschnitten.`, q: "Wie groß ist der Winkel an der Spitze eines Stücks?" },
      { ctx: "torte", ns: [8, 10, 12, 18, 20], text: (n: number) => `Eine runde Torte wird in ${n} gleich große Stücke geteilt.`, q: "Wie groß ist der Winkel an der Spitze eines Stücks?" },
      { ctx: "riesenrad", ns: [12, 18, 20, 24, 30, 36, 40], text: (n: number) => `Ein Riesenrad hat ${n} Gondeln in gleichen Abständen.`, q: "Wie groß ist der Winkel zwischen den Speichen zu zwei benachbarten Gondeln?" },
      { ctx: "gluecksrad", ns: [4, 5, 6, 8, 9, 10, 12, 15], text: (n: number) => `Ein Glücksrad hat ${n} gleich große Felder.`, q: "Wie groß ist der Winkel eines Feldes?" },
      { ctx: "stern", ns: [5, 6, 8, 9, 10], text: (n: number) => `Ein Stern hat ${n} gleich lange Strahlen in gleichen Abständen.`, q: "Wie groß ist der Winkel zwischen zwei benachbarten Strahlen?" },
      { ctx: "windrad", ns: [3, 4, 5, 6], text: (n: number) => `Ein Windrad hat ${n} Flügel in gleichen Abständen.`, q: "Wie groß ist der Winkel zwischen zwei benachbarten Flügeln?" },
      { ctx: "kreis", ns: [3, 4, 5, 6, 8, 9, 10, 12, 15, 18, 20, 24], text: (n: number) => `Ein Kreis ist in ${n} gleich große Teile geteilt.`, q: "Wie groß ist der Winkel eines Teils?" },
      { ctx: "rad", ns: [18, 20, 24, 30, 36], text: (n: number) => `Ein Rad hat ${n} Speichen in gleichen Abständen.`, q: "Wie groß ist der Winkel zwischen zwei benachbarten Speichen?" },
    ];
    const c = pick(rng, CTX);
    const n = pick(rng, c.ns);
    const rot = randInt(rng, 0, 359);
    const M: Pt = [0, 0];
    const items: FigureItem[] = [circle(M, 5), ...range(0, n - 1).map((i) => seg(M, polar(M, 5, rot + (360 / n) * i), { color: "muted" })), arcMark(M, polar(M, 5, rot), polar(M, 5, rot + 360 / n), "α", { color: "accent", r: n > 12 ? 3 : 1.6 })];
    return {
      intro: [text(c.text(n))],
      steps: [step(c.q, [...(n <= 24 ? [figure(items, { margin: 2.2 })] : []), text(`${n <= 24 ? "α" : "Winkel"} = `, angGap(360 / n, [{ ...mistake(180 / n, "Rundherum sind es 360°, nicht 180°."), tag: "halber Vollwinkel", why: "Alle Teile zusammen ergeben den ganzen Kreis; du hast nur mit der halben Drehung gerechnet.", next: "Teile 360° durch die Anzahl der Teile." }, { ...mistake(360 - 360 / n, "Teile den Vollwinkel durch die Anzahl der Teile."), tag: "Rest statt Teil", why: "Das ist der Rest zum Vollwinkel, nicht der Winkel eines Teils.", next: "Teile 360° durch die Anzahl der Teile." }]))], `Der ganze Kreis hat 360°. Wie viel gehört zu einem von ${n} Teilen?`, `α = 360° : ${n} = ${360 / n}°`)],
      context: "teilen: " + c.ctx,
    };
  }
  // Stufe 3
  if (rng() < 0.5) {
    const n = pick(rng, [5, 6, 8, 9, 10, 12, 15, 18, 20]);
    const k = randInt(rng, 2, Math.min(n - 2, Math.ceil(n / 2) + 1));
    if (k * 2 === n) return vollwinkelBerechnen(level, rng);
    const CTX = [
      { ctx: "pizza", t: `Eine Pizza ist in ${n} gleich große Stücke geschnitten. Mira isst ${k} Stücke.`, q: "Wie groß ist der Winkel aller Stücke, die Mira isst, zusammen?" },
      { ctx: "gluecksrad", t: `Ein Glücksrad hat ${n} gleich große Felder, ${k} davon sind grün.`, q: "Wie groß ist der Winkel aller grünen Felder zusammen?" },
      { ctx: "torte", t: `Eine Torte ist in ${n} gleich große Stücke geteilt. ${k} Stücke sind schon weg.`, q: "Wie groß ist der Winkel der fehlenden Stücke zusammen?" },
      { ctx: "kreis", t: `Ein Kreis ist in ${n} gleich große Teile geteilt.`, q: `Wie groß ist der Winkel von ${k} Teilen zusammen?` },
    ];
    const c = pick(rng, CTX);
    const one = 360 / n;
    return {
      intro: [text(c.t)],
      steps: [{ ...step(c.q, [text("Winkel eines Teils: ", angGap(one, [{ ...mistake(180 / n, "Rundherum sind es 360°."), tag: "halber Vollwinkel", why: "Der ganze Kreis misst 360°; du hast nur die halbe Drehung geteilt.", next: "Teile 360° durch die Anzahl der Teile." }])), text(`Winkel von ${k} Teilen: `, angGap(k * one, [{ ...mistake(360 - k * one, "Gesucht sind die Teile selbst, nicht der Rest."), tag: "Rest statt Teile", why: "Das ist der Winkel der übrigen Teile, nicht der gefragten Teile.", next: "Addiere die gefragten Teile." }]))], `Bei ${n} Teilen: Rechne zuerst 360° : ${n}. Wie viele solche Teile zählst du dann?`, `${360}° : ${n} = ${one}°, ${k} · ${one}° = ${k * one}°`), hintRetry: `Jedes der ${n} Teile ist gleich groß. Zähle dann ${k} gleiche Teile zusammen.` }],
      context: "teile: " + c.ctx,
    };
  }
  // gegebene Winkel + m gleich große Winkel am Punkt
  for (let attempt = 0; attempt < 200; attempt++) {
    const m = randInt(rng, 2, 4);
    const given = randInt(rng, 1, 2);
    const gv = range(1, given).map(() => randStep(rng, 40, 150, 5));
    const rest = 360 - gv.reduce((x, y) => x + y, 0);
    if (rest <= 0 || rest % m !== 0 || rest / m < 25 || rest / m > 150) continue;
    const x = rest / m;
    if (gv.includes(x)) continue;
    const all = shuffle(rng, [...gv.map((v) => ({ v, label: `${v}°` })), ...range(1, m).map(() => ({ v: x, label: "x" }))]);
    // nicht maßstäblich: gegebene Winkel leicht verzerrt, Summe bleibt 360°
    const drawnGiven = all.map((piece) => (piece.label === "x" ? 0 : piece.v + (rng() < 0.5 ? -1 : 1) * randInt(rng, 6, 12)));
    const xDrawn = (360 - drawnGiven.reduce((p, q) => p + q, 0)) / m;
    if (xDrawn < 20 || xDrawn > 160 || !keepsType(x, xDrawn) || all.some((q, i) => q.label !== "x" && !keepsType(q.v, drawnGiven[i]))) continue;
    const V: Pt = [0, 0];
    let d = randInt(rng, 0, 359);
    const items: FigureItem[] = [];
    all.forEach((piece, i) => {
      const w = piece.label === "x" ? xDrawn : drawnGiven[i];
      const A = polar(V, 6, d), B = polar(V, 6, d + w);
      items.push(seg(V, A), arcMark(V, A, B, piece.label, { color: piece.label === "x" ? "accent" : "muted" }));
      d += w;
    });
    items.push(pt(V, "S"));
    return {
      steps: [{ ...step(
        "Alle mit x markierten Winkel sind gleich groß. Berechne x.",
        [figure(items, { margin: 2.6 }), NOT_TO_SCALE, text("x = ", angGap(x, [{ ...mistake(rest, `Es gibt ${m} gleich große Winkel x.`), tag: "Rest nicht geteilt", why: "Der Rest gehört zu mehreren gleich großen Winkeln.", next: "Teile den Rest durch die Anzahl der x." }, ...(gv.reduce((p, q) => p + q, 0) < 180 ? [{ ...mistake((180 - gv.reduce((p, q) => p + q, 0)) / m, "Rundherum sind es 360°, nicht 180°."), tag: "halber Vollwinkel", why: "Alle Winkel um den Punkt ergeben den ganzen Kreis.", next: "Rechne mit 360°." }] : [])]))],
        `Ziehe die gegebenen Winkel von 360° ab. Wie viel bleibt für die ${m} x-Winkel?`,
        `360° − ${gv.map(deg).join(" − ")} = ${rest}°, ${rest}° : ${m} = ${x}°`,
      ), hintRetry: `Addiere zuerst die gegebenen Winkel ${gv.map(deg).join(" + ")}. Danach ziehst du die Summe von 360° ab.` }],
    };
  }
  return vollwinkelBerechnen(2, rng);
}

// winkel-uhr ------------------------------------------------------------------

const clockText = (h: number, m: number) => `${h}:${String(m).padStart(2, "0")} Uhr`;
function clockAngle(h: number, m: number, moving: boolean): number {
  const hour = 30 * (h % 12) + (moving ? m / 2 : 0);
  const d = Math.abs(hour - 6 * m) % 360;
  return d > 180 ? 360 - d : d;
}

const MINUTE_RULE = "In 60 Minuten dreht sich der Minutenzeiger einmal ganz herum: 360° : 60 = 6° je Minute.";
const MINUTE_30 = { tag: "30° je Minute", why: "Du hast mit 30° je Minute gerechnet. 30° sind ein Stundenschritt auf dem Zifferblatt – so weit kommt der Minutenzeiger erst in 5 Minuten.", rule: MINUTE_RULE, next: "Rechne mit 6° je Minute." };
const MINUTE_1 = { tag: "1° je Minute", why: "Du hast die Minuten direkt als Grad genommen. Der Minutenzeiger dreht sich aber in einer Minute um mehr als 1°.", rule: MINUTE_RULE, next: "Rechne mit 6° je Minute." };

function winkelUhr(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const SIT: [(t: number) => string, number, number][] = [
      [(t) => `Die Uhr zeigt ${t} Uhr.`, 1, 23], [(t) => `Der Wecker klingelt um ${t} Uhr.`, 5, 9], [(t) => `Um ${t} Uhr beginnt das Training.`, 14, 20],
      [(t) => `Der Bus fährt um ${t} Uhr ab.`, 6, 21], [(t) => `Um ${t} Uhr öffnet das Schwimmbad.`, 7, 10], [(t) => `Um ${t} Uhr beginnt die Geburtstagsfeier.`, 14, 19],
      [(t) => `Um ${t} Uhr ist die Schule aus.`, 13, 16], [(t) => `Um ${t} Uhr gibt es Abendessen.`, 17, 19],
      [(t) => `Um ${t} Uhr beginnt die erste Stunde.`, 7, 9], [(t) => `Um ${t} Uhr fängt der Film im Kino an.`, 14, 21], [(t) => `Um ${t} Uhr treffen sich die Freunde im Park.`, 14, 19],
    ];
    // Stunde gleichverteilt (nicht 6 und 12), danach eine passende Situation
    const h = pick(rng, [1, 2, 3, 4, 5, 7, 8, 9, 10, 11]);
    const fits = SIT.flatMap(([f, lo, hi]) => [h, h + 12].filter((t) => t >= lo && t <= hi).map((t) => [f, t] as const));
    const [sit, dh] = pick(rng, fits);
    const a = clockAngle(h, 0, false);
    return {
      intro: [text(sit(dh))],
      steps: [{ ...step(
        "Wie groß ist der kleinere Winkel zwischen den Zeigern?",
        [{ t: "clock", h: dh, m: 0 }, text("kleinerer Winkel: ", angGap(a, [mistake(360 - a, "Das ist der größere Winkel. Gesucht ist der kleinere."), mistake(Math.min(h, 12 - h) * 5, "Zwischen zwei Stundenzahlen liegen 30°, nicht 5°.")]))],
        "Das Zifferblatt ist in 12 gleiche Teile geteilt. Wie groß ist ein Teil?",
        `360° : 12 = 30°, ${Math.min(h, 12 - h)} · 30° = ${a}°`,
      ), hintRetry: `Teile zuerst 360° durch die 12 Teile des Zifferblatts. Zwischen den Zeigern liegen ${Math.min(h, 12 - h)} ${Math.min(h, 12 - h) === 1 ? "Stundenschritt" : "Stundenschritte"}.` }],
    };
  }
  if (level === 2) {
    const kind = randInt(rng, 0, 2);
    if (kind === 0) {
      let h = 0;
      do h = randInt(rng, 1, 11); while (h === 6);
      const a = clockAngle(h, 0, false);
      return {
        steps: [{ ...step(
          `Es ist ${h} Uhr. Bestimme beide Winkel zwischen den Zeigern.`,
          [{ t: "clock", h, m: 0 }, text("kleinerer Winkel α = ", angGap(a), "   größerer Winkel β = ", angGap(360 - a, [mistake(180 - a, "α und β ergeben zusammen 360°.")]))],
          "Ein Stundenschritt sind 30°. Beide Winkel zusammen ergeben einen Vollwinkel.",
          `α = ${Math.min(h, 12 - h)} · 30° = ${a}°, β = 360° − ${a}° = ${360 - a}°`,
        ), hintRetry: `Teile zuerst 360° durch die 12 Teile des Zifferblatts. Zwischen den Zeigern liegen ${Math.min(h, 12 - h)} ${Math.min(h, 12 - h) === 1 ? "Stundenschritt" : "Stundenschritte"}.` }],
      };
    }
    if (kind === 1) {
      const h = randInt(rng, 1, 12);
      const m1 = randStep(rng, 0, 40, 5);
      const dm = randStep(rng, 5, 55 - m1, 5);
      return {
        steps: [{ ...step(
          `Um wie viel Grad dreht sich der Minutenzeiger von ${clockText(h, m1)} bis ${clockText(h, m1 + dm)}?`,
          [{ t: "clock", h, m: m1 }, text("Drehung: ", angGap(6 * dm, [{ ...mistake(30 * dm, "In einer Minute dreht sich der Minutenzeiger nur um 6°."), ...MINUTE_30 }, { ...mistake(dm, "In 60 Minuten dreht er sich um 360°, also in einer Minute um 6°."), ...MINUTE_1 }]))],
          "In 60 Minuten dreht sich der Minutenzeiger einmal ganz herum (360°). Wie viel ist das in einer Minute?",
          `360° : 60 = 6° je Minute, ${dm} · 6° = ${6 * dm}°`,
        ), hintRetry: `Der Minutenzeiger dreht sich in einer Stunde um 360°. Rechne die Gradzahl pro Minute aus und multipliziere sie mit ${dm}.` }],
      };
    }
    const turn = randStep(rng, 30, 330, 30) + (rng() < 0.5 ? 0 : pick(rng, [6, 12, 18, 24]));
    return {
      steps: [{ ...step(
        `Der Minutenzeiger dreht sich um ${turn}°. Wie viele Minuten vergehen dabei?`,
        [text(num(turn / 6, { mistakes: [{ ...mistake(turn / 30, "Das wären Stundenschritte. In einer Minute dreht sich der Minutenzeiger um 6°."), ...MINUTE_30 }] }), " Minuten")],
        "Um wie viel Grad dreht sich der Minutenzeiger in einer Minute?",
        `${turn}° : 6° = ${turn / 6} Minuten`,
      ), hintRetry: `In einer Stunde dreht sich der Minutenzeiger um 360°. Rechne die Gradzahl pro Minute aus und teile dann ${turn}° dadurch.` }],
    };
  }
  // Stufe 3: Stundenzeiger wandert mit
  if (rng() < 0.65) {
    let h = 0, m = 0, a = 0;
    do {
      h = randInt(rng, 1, 12);
      m = rng() < 0.75 ? pick(rng, [10, 20, 30, 40, 50]) : randStep(rng, 2, 58, 2);
      a = clockAngle(h, m, true);
    } while (a === clockAngle(h, m, false) || a < 10);
    return {
      steps: [{ ...step(
        `Es ist ${clockText(h, m)}. Wie groß ist der kleinere Winkel zwischen den Zeigern?`,
        [{ t: "clock", h, m }, text("kleinerer Winkel: ", angGap(a, [mistake(clockAngle(h, m, false), "Der Stundenzeiger bleibt nicht auf der vollen Stunde stehen – er wandert in 60 Minuten um 30° weiter."), mistake(360 - a, "Das ist der größere Winkel.")]))],
        `Der Stundenzeiger wandert in ${m} Minuten mit. Wie viel Grad sind das?`,
        `Minutenzeiger: ${m} · 6° = ${6 * m}°, Stundenzeiger: ${h % 12} · 30° + ${m} · 0,5° = ${30 * (h % 12) + m / 2}° → Winkel ${a}°`,
      ), hintRetry: `Der Stundenzeiger wandert in einer Stunde bis zur nächsten Zahl weiter. In ${m} Minuten schafft er nur einen Teil davon.` }],
    };
  }
  // Uhrzeit zu einem Winkel wählen: volle, halbe und Viertelstunden gemischt
  for (let attempt = 0; attempt < 500; attempt++) {
    const all: [number, number][] = [];
    for (let h = 1; h <= 12; h++) for (const m of [0, 15, 30, 45]) all.push([h, m]);
    const ok = pick(rng, all.filter(([, m]) => m === 0 || m === 30 || rng() < 0.3));
    const target = clockAngle(ok[0], ok[1], true);
    if (!Number.isInteger(target) || target === 0 || target === 180) continue;
    const others = all.filter(([h, m]) => clockAngle(h, m, true) !== target);
    const naive = others.filter(([h, m]) => clockAngle(h, m, false) === target);
    const full = others.filter(([, m]) => m === 0);
    const pool = [...sample(rng, naive, 1), ...sample(rng, full, 2), ...sample(rng, others, 3)].map(([h, m]) => ({ h, m, t: clockText(h, m) }));
    const wrong = pool.filter((w, i, arr) => arr.findIndex((x) => x.t === w.t) === i && w.t !== clockText(ok[0], ok[1])).slice(0, 3);
    if (wrong.length < 3) continue;
    const mm = ok[1];
    return {
      steps: [{ ...step(
        `Zu welcher Uhrzeit bilden die Zeiger einen Winkel von ${target}°?`,
        [choiceWith(rng, [clockText(ok[0], ok[1])], wrong.map((w) => w.t), (option) => {
          const w = wrong.find((item) => item.t === option)!;
          const angle = clockAngle(w.h, w.m, true);
          const hr = w.h % 12 === 0 ? 12 : w.h % 12;
          const where = w.m === 0 ? `genau auf ${hr} Uhr` : `zwischen ${hr} und ${hr === 12 ? 1 : hr + 1} Uhr`;
          return {
            message: `${option} ergibt ${dn(angle)}°, nicht ${target}°.`,
            why: `Für ${option} steht der Stundenzeiger ${where}; daraus ergibt sich ein Winkel von ${dn(angle)}°.`,
            tag: "Uhrzeit geprüft", next: "Rechne für jede Uhrzeit beide Zeigerstellungen nach.",
          };
        })],
        `Gesucht sind ${target}°. Wie weit ist der Stundenzeiger seit der letzten vollen Stunde weitergewandert?`,
        `${clockText(ok[0], mm)}: Minutenzeiger bei ${6 * mm}°, Stundenzeiger bei ${30 * (ok[0] % 12) + mm / 2}° → ${target}°.`,
      ), hintRetry: "Der Stundenzeiger steht bei der gesuchten Uhrzeit nicht auf einer vollen Zahl. Prüfe, wie viel Grad er seit der letzten vollen Stunde dazubekommt." }],
    };
  }
  return winkelUhr(2, rng);
}

// ===========================================================================
// 3.4 Winkel zeichnen
// ===========================================================================

// winkel-zeichnen -------------------------------------------------------------

function winkelZeichnen(level: Level, rng: Rng): Draft {
  const vName = pick(rng, ["S", "A", "B", "P", "Q"]);
  const gName = pick(rng, GREEK);
  if (level <= 2) {
    const v = level === 1 ? randStep(rng, 10, 170, 10) : randInt(rng, 12, 168);
    if (level === 1) {
      const up = rng() < 0.7;
      const S: Pt = up ? [8, 8.5] : [8, 1.5];
      const from: Pt = up ? [15, 8.5] : [1, 1.5];
      return {
        steps: [{ ...step(
          `Zeichne am Scheitel ${vName} den Winkel ${gName} = ${v}° gegen den Uhrzeigersinn: Ziehe den zweiten Schenkel an seinem Griff.`,
          [{ t: "figure", width: 16, height: 10, tool: "geodreieck", items: [pt(S, vName)], angle: { gap: "angle", at: S, from, answer: v, label: gName } }],
          `Auf welcher Skala beginnt der feste Schenkel bei 0°? Welche Zahl steht dort bei ${v}°?`,
          `${gName} = ${v}° ist ${v < 90 ? "spitz" : v === 90 ? "ein rechter Winkel" : "stumpf"}; der zweite Schenkel dreht sich gegen den Uhrzeigersinn um ${v}°.`,
        ), hintRetry: `Der feste Schenkel beginnt bei 0° auf dem Geodreieck. Suche ${v}° auf derselben Skala und markiere dort.` }],
      };
    }
    const d0 = randInt(rng, 0, 359);
    const S: Pt = [8, 7];
    const from = polar(S, 6, d0);
    return {
      steps: [{ ...step(
        `Zeichne am Scheitel ${vName} den Winkel ${gName} = ${v}°, gegen den Uhrzeigersinn vom festen Schenkel aus.`,
        [{ t: "figure", width: 16, height: 14, tool: "geodreieck", items: [pt(S, vName)], angle: { gap: "angle", at: S, from: [Math.round(from[0] * 1000) / 1000, Math.round(from[1] * 1000) / 1000], answer: v, label: gName } }],
        `Der Winkel ist ${v}°. Auf welcher Skala suchst du die ${v}°?`,
        `Vom festen Schenkel aus gegen den Uhrzeigersinn ${v}° abtragen.`,
      ), hintRetry: `Der feste Schenkel zeigt nicht waagerecht. Lege die lange Kante trotzdem auf ihn und suche dort an der 0°-Skala die ${v}°.` }],
    };
  }
  // Stufe 3: an einer Strecke antragen, oberhalb oder unterhalb
  const v = randInt(rng, 20, 160);
  const tilt = randInt(rng, -12, 12);
  const bRight = rng() < 0.5;
  const M: Pt = [9, 6.5];
  const A = polar(M, 4, bRight ? 180 + tilt : tilt), B = polar(M, 4, bRight ? tilt : 180 + tilt);
  const above = rng() < 0.5;
  // ccw vom Schenkel BA: zeigt BA nach links (B rechts), läuft die Drehung nach unten
  // gegen den Uhrzeigersinn führt von BA aus nach unten, wenn B rechts liegt – sonst im Uhrzeigersinn antragen
  const cw = bRight ? above : !above;
  const items: FigureItem[] = [seg(A, B), pt(A, "A"), pt(B, "B")];
  const kind = v < 90 ? "spitz" : v === 90 ? "recht" : "stumpf";
  const kindStep = step(
    `Ist der Winkel ${v}° spitz, recht oder stumpf?`,
    [choiceWith(rng, [kind], ["spitz", "recht", "stumpf"], () => ({
      message: "Prüfe die Lage zur rechten Öffnung.",
      why: `${v}° liegt ${v < 90 ? "unter 90° – also spitz" : v === 90 ? "genau bei 90° – also ein rechter Winkel" : "zwischen 90° und 180° – also stumpf"}.`,
      tag: "Winkelart", next: "Vergleiche die Gradzahl mit 90°.",
    }))],
    `Ist ${v}° kleiner, gleich oder größer als 90°?`,
    `${v}° ist ${kind === "recht" ? "genau ein rechter Winkel" : kind}.`,
  );
  return {
    steps: [kindStep, { ...step(
      `Trage bei B an die Strecke BA den Winkel β = ${v}° an, und zwar ${above ? "oberhalb" : "unterhalb"} von AB.`,
      [{ t: "figure", width: 18, height: 13, tool: "geodreieck", items, angle: { gap: "angle", at: [Math.round(B[0] * 1000) / 1000, Math.round(B[1] * 1000) / 1000], from: [Math.round(A[0] * 1000) / 1000, Math.round(A[1] * 1000) / 1000], answer: v, label: "β", length: 6, ...(cw ? { clockwise: true } : {}) } }],
      `Lege den Nullpunkt auf B und die lange Kante auf BA. Wo trägst du ${v}° an?`,
      `${above ? "Oberhalb" : "Unterhalb"} von AB heißt hier: vom Schenkel BA aus ${cw ? "im" : "gegen den"} Uhrzeigersinn um ${v}° drehen.`,
    ), hintRetry: `An der Skala, die bei BA mit 0° beginnt, markierst du ${v}° ${above ? "oberhalb" : "unterhalb"} von BA.` }],
  };
}

// winkel-ueberstumpf-zeichnen -------------------------------------------------

function ueberstumpfZeichnen(level: Level, rng: Rng): Draft {
  const gName = pick(rng, GREEK);
  if (level === 1) {
    const a = randInt(rng, 185, 355);
    return {
      steps: [step(
        `Du sollst ${gName} = ${a}° zeichnen. Wie groß ist der Ergänzungswinkel zu 360°, den du mit dem Geodreieck zeichnest?`,
        [text("Ergänzungswinkel: ", angGap(360 - a, [mistake(a - 180, "Das ist der Rest über 180° – der Ergänzungswinkel ergänzt zu 360°.")]))],
        `Ein voller Kreis hat 360°. Rechne 360° − ${a}°.`,
        `360° − ${a}° = ${360 - a}°`,
      )],
    };
  }
  const a = level === 2 ? randStep(rng, 190, 350, 5) : randInt(rng, 185, 355);
  const S: Pt = [8, 7];
  const d0 = level === 2 ? 0 : randInt(rng, 0, 359);
  const from = polar(S, 6, d0);
  const fig: Content = { t: "figure", width: 16, height: 14, tool: "geodreieck", items: [pt(S, "S")], angle: { gap: "angle", at: S, from: [Math.round(from[0] * 1000) / 1000, Math.round(from[1] * 1000) / 1000], answer: a, label: gName, tolerance: 2 } };
  const drawStep = { ...step(
    `Zeichne am Scheitel S den überstumpfen Winkel ${gName} = ${a}°, gegen den Uhrzeigersinn vom festen Schenkel aus.`,
    [fig],
    level === 2 ? `${gName} ist ${a}°. Wie viel Grad zeichnest du im Uhrzeigersinn?` : `Verlängere den festen Schenkel über S hinaus. Wie viel Grad fehlen von dort bis ${a}°?`,
    level === 2 ? `360° − ${a}° = ${360 - a}°: Der zweite Schenkel liegt ${360 - a}° im Uhrzeigersinn vom festen Schenkel.` : `${a}° = 180° + ${a - 180}°: erst die Verlängerung des festen Schenkels (180°), dann noch ${a - 180}° gegen den Uhrzeigersinn weiter.`,
  ), hintRetry: `Ein voller Kreis hat 360°. Der Winkel ${a}° ist größer als 180°, der Rest bis 360° ist kleiner als 180°.` };
  if (level === 2) return { steps: [drawStep] };
  return {
    steps: [
      { ...step(`Zerlege ${gName} = ${a}° in einen gestreckten Winkel und einen Rest.`, [text(`${a}° = 180° + `, angGap(a - 180, [mistake(360 - a, "Das ist die Ergänzung zu 360°. Gesucht ist der Rest über 180°.")]))], `${gName} ist ${a}°. Wie viel bleibt nach einem gestreckten Winkel übrig?`, `${a}° = 180° + ${a - 180}°`), hintRetry: `Ein gestreckter Winkel hat 180°. ${a}° geht darüber hinaus, der Rest kommt zu den 180° dazu.` },
      drawStep,
    ],
  };
}

// winkel-zusammensetzen -------------------------------------------------------

function winkelZusammensetzen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    // ab 20° und zusammen ab 50°, sonst passen die Gradzahlen nicht in die Bögen
    let a = 0, b = 0;
    do { a = randStep(rng, 20, 85, 5); b = randStep(rng, 20, 85, 5); } while (a + b < 50);
    const d0 = randInt(rng, 0, 359);
    const V: Pt = [0, 0];
    const A = polar(V, 6, d0), B = polar(V, 6, d0 + a), C = polar(V, 6, d0 + a + b);
    const [nA, nB, nC] = sample(rng, ["A", "B", "C", "D", "P", "Q"], 3);
    const items: FigureItem[] = [seg(V, A), seg(V, B), seg(V, C), arcMark(V, A, B, `${a}°`, { color: "muted" }), arcMark(V, B, C, `${b}°`, { color: "muted", r: 1.9 }), pt(V, "S"), pt(A, nA), pt(B, nB), pt(C, nC)];
    return {
      steps: [step(
        `Wie groß ist der Winkel ∢${nA}S${nC}?`,
        [figure(items, { margin: 2.2 }), text(`∢${nA}S${nC} = `, angGap(a + b, [mistake(Math.abs(a - b), "Die Winkel liegen nebeneinander – addiere sie.")]))],
        `Die Winkel ${a}° und ${b}° liegen nebeneinander. Welche Rechnung verbindet sie?`,
        `${a}° + ${b}° = ${a + b}°`,
      )],
    };
  }
  if (level === 2) {
    for (let attempt = 0; attempt < 500; attempt++) {
      const vals = [...new Set(range(1, 6).map(() => randStep(rng, 5, 65, 5)))];
      if (vals.length < 6) continue;
      const triples: number[][] = [];
      for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) for (let k = j + 1; k < 6; k++) if (vals[i] + vals[j] + vals[k] === 90) triples.push([vals[i], vals[j], vals[k]]);
      if (triples.length !== 1) continue;
      const t = triples[0];
      return {
        steps: [{ ...step(
          "Welche drei Winkel ergeben aneinandergelegt einen rechten Winkel? Wähle sie aus.",
          [choiceWith(rng, t.map(deg), vals.filter((v) => !t.includes(v)).map(deg), (option) => ({
            message: "Mit diesem Winkel geht die Summe nicht auf 90°.",
            why: `${t.map(deg).join(" + ")} = 90°. Zusammen mit ${option} wären es ${90 + Number(option.replace("°", ""))}°.`,
            tag: "Summe geprüft", next: "Suche zwei Winkel und prüfe, welcher dritte zu 90° ergänzt.",
          }))],
          "Ein rechter Winkel hat 90°. Welche zwei Winkel ergeben zusammen schon fast 90°?",
          `${t.map(deg).join(" + ")} = 90°`,
        ), hintRetry: "Addiere zwei Winkel. Ist die Summe kleiner als 90°, fehlt bis 90° noch ein dritter Winkel." }],
      };
    }
  }
  // Stufe 3: Beziehungen
  for (let attempt = 0; attempt < 500; attempt++) {
    const total = pick(rng, [90, 180, 180, 360]);
    const rels = [
      { p: 2, q: 0, t: "doppelt so groß wie α" }, { p: 3, q: 0, t: "dreimal so groß wie α" }, { p: 4, q: 0, t: "viermal so groß wie α" },
      { p: 1, q: randStep(rng, 10, 40, 5), t: "" }, { p: 1, q: -randStep(rng, 5, 20, 5), t: "" },
    ];
    const rb = pick(rng, rels), rc = pick(rng, rels);
    if (rb === rc) continue;
    const desc = (r: typeof rb) => r.t || (r.q > 0 ? `${r.q}° größer als α` : `${-r.q}° kleiner als α`);
    const x = (total - rb.q - rc.q) / (1 + rb.p + rc.p);
    // mit Abweichungen („10° größer als α“) nur runde Ergebnisse, damit Probieren in 5er-Schritten zum Ziel führt
    if (!Number.isInteger(x) || x < 15 || ((rb.q || rc.q) && x % 5 !== 0)) continue;
    const b = rb.p * x + rb.q, c = rc.p * x + rc.q;
    if (b < 15 || c < 15 || new Set([x, b, c]).size < 3 || Math.max(x, b, c) > (total === 360 ? 165 : total - 10)) continue;
    const whole = total === 90 ? "einen rechten Winkel" : total === 180 ? "einen gestreckten Winkel" : "einen Vollwinkel";
    const V: Pt = [0, 0];
    const d0 = total === 180 ? randInt(rng, -10, 10) : randInt(rng, 0, 359);
    const draw = [x, b, c].map((v) => v * (1 + (rng() - 0.5) * 0.15));
    const scale = total / (draw[0] + draw[1] + draw[2]);
    const dirs = [d0, d0 + draw[0] * scale, d0 + (draw[0] + draw[1]) * scale, d0 + total];
    const items: FigureItem[] = [];
    const legs = total === 360 ? dirs.slice(0, 3) : dirs;
    for (const d of legs) items.push(seg(V, polar(V, 6, d)));
    ["α", "β", "γ"].forEach((g, i) => items.push(arcMark(V, polar(V, 6, dirs[i]), polar(V, 6, dirs[i + 1]), g, { r: 1.3 + 0.3 * i })));
    items.push(pt(V, "S"));
    const sumCoef = 1 + rb.p + rc.p, sumQ = rb.q + rc.q;
    // Teile-Modell statt Gleichung: α ist ein Teil, „doppelt so groß“ sind zwei Teile …
    const parts = `α ist 1 Teil, β ${rb.p === 1 ? "1 Teil" : `${rb.p} Teile`}${rb.q ? (rb.q > 0 ? ` und ${rb.q}° mehr` : ` und ${-rb.q}° weniger`) : ""}, γ ${rc.p === 1 ? "1 Teil" : `${rc.p} Teile`}${rc.q ? (rc.q > 0 ? ` und ${rc.q}° mehr` : ` und ${-rc.q}° weniger`) : ""}.`;
    const adjust = sumQ > 0 ? ` Nimm die ${sumQ}° weg, die zusätzlich dazukommen: ${total}° − ${sumQ}° = ${total - sumQ}°.` : sumQ < 0 ? ` Denke dir die fehlenden ${-sumQ}° dazu: ${total}° + ${-sumQ}° = ${total - sumQ}°.` : "";
    const way = `${parts}${adjust} Das sind ${sumCoef} gleiche Teile: ${total - sumQ}° : ${sumCoef} = ${x}°, also α = ${x}°.`;
    return {
      intro: [text(`Die Winkel α, β und γ bilden zusammen ${whole}. β ist ${desc(rb)}, γ ist ${desc(rc)}.`)],
      steps: [
        { ...step("Berechne α.", [figure(items, { margin: 2.4 }), NOT_TO_SCALE, text("α = ", angGap(x, [mistake(total / 3, "Die drei Winkel sind nicht gleich groß."), mistake(total / sumCoef, sumQ ? `Denke auch an die ${Math.abs(sumQ)}°, die ${sumQ > 0 ? "dazukommen" : "fehlen"}.` : "Zähle, wie oft α insgesamt vorkommt.")]))], sumQ ? `Gleiche zuerst die ${Math.abs(sumQ)}° Unterschied aus. Wie viele gleiche α-Teile bleiben dann?` : `Drücke β und γ in α-Teilen aus. Wie viele Teile ergeben zusammen ${total}°?`, way), hintRetry: sumQ ? `α zählt als 1 Teil, β als ${rb.p === 1 ? "1 Teil" : `${rb.p} Teile`} und γ als ${rc.p === 1 ? "1 Teil" : `${rc.p} Teile`}. Die genannten Gradzahlen kommen zusätzlich dazu.` : `α zählt als 1 Teil, β als ${rb.p === 1 ? "1 Teil" : `${rb.p} Teile`} und γ als ${rc.p === 1 ? "1 Teil" : `${rc.p} Teile`}. Zusammen sind das ${sumCoef} gleiche Teile.` },
        { ...step("Berechne β und γ.", [figure(items, { margin: 2.4 }), text("β = ", angGap(b), "   γ = ", angGap(c))], `Setze α in die Beziehung für β ein: β ist ${desc(rb)}.`, `β = ${b}°, γ = ${c}° (Probe: ${x}° + ${b}° + ${c}° = ${total}°)`), hintRetry: `α ist ${x}°. Setze diesen Wert in die Beziehungen für β und γ ein.` },
      ],
    };
  }
  return winkelZusammensetzen(1, rng);
}

// winkel-fehler-finden --------------------------------------------------------

function winkelFehler(level: Level, rng: Rng): Draft {
  const [n1, n2] = sample(rng, NAMES, 2);
  if (level === 1) {
    let v = 0;
    do v = randStep(rng, 20, 160, 5); while (Math.abs(v - 90) < 15);
    const items = angleItems([0, 0], randInt(rng, 0, 359), v, 7, 7, "α");
    const neither = rng() < 0.3;
    // Fehlerarten: 0 falsche Skala (180° − α), 1 Nullpunkt nicht auf dem Scheitel (α ± 5…8°), 2 überstumpfen Winkel gemessen (360° − α)
    const ERR = ["an der falschen Skala abgelesen", "den Nullpunkt nicht auf den Scheitel gelegt", "den überstumpfen Winkel gemessen"];
    const wrongValue = (kind: number) => (kind === 0 ? 180 - v : kind === 2 ? 360 - v : v + (rng() < 0.5 ? -1 : 1) * randInt(rng, 5, 8));
    const e1 = pick(rng, [0, 0, 1, 2]);
    const e2 = pick(rng, [0, 1, 2].filter((k) => k !== e1));
    const firstWrong = rng() < 0.5;
    // Wer hat sich vertan (und welcher Fehler wird in Schritt 2 erfragt)?
    const values = neither ? [wrongValue(e1), wrongValue(e2)] : firstWrong ? [wrongValue(e1), v] : [v, wrongValue(e1)];
    const [r1, r2] = values;
    const askFirst = neither ? rng() < 0.5 : firstWrong;
    const askName = askFirst ? n1 : n2;
    const askKind = neither && !askFirst ? e2 : e1;
    const askValue = askFirst ? r1 : r2;
    const correct = neither ? "keiner" : firstWrong ? n2 : n1;
    const why = [`180° − ${v}° = ${180 - v}°: an der anderen Skala abgelesen.`, `${askValue}° passt zu keiner Skala: Der Nullpunkt lag nicht genau auf dem Scheitel.`, `360° − ${v}° = ${360 - v}°: Das ist der überstumpfe Winkel auf der anderen Seite.`][askKind];
    return {
      intro: [text(`${n1} hat α = ${r1}° gemessen, ${n2} hat α = ${r2}° gemessen.`)],
      steps: [
        { ...step("Wer hat richtig gemessen? Prüfe mit dem Geodreieck.", [figure(items, { margin: 2.2, tool: true }), choiceWith(rng, [correct], [n1, n2, "beide", "keiner"], (option) => ({
          message: option === "beide" ? "Beide Messwerte können nicht gleichzeitig passen." : option === "keiner" ? "Einer der Messwerte kann zum Winkel passen." : `${option} hat einen Wert gemessen, der geprüft werden muss.`,
          why: option === n1 ? `Vergleiche den Messwert ${r1}° mit α.` : option === n2 ? `Vergleiche den Messwert ${r2}° mit α.` : "Vergleiche jeden Messwert einzeln mit dem Winkel.",
          tag: "Messwerte geprüft", next: "Miss α selbst und vergleiche die Messwerte.",
        }))], `Miss α selbst und notiere den Wert. Vergleiche ihn mit ${r1}° und ${r2}°.`, `α ist ${v}° groß. ${neither ? `Keiner hat richtig gemessen: ${r1}° und ${r2}° passen beide nicht.` : `Also stimmt ${v}°.`}`), hintRetry: `Lies α an beiden Skalen des Geodreiecks ab: Die beiden Werte ergeben zusammen 180°. Steht ${r1}° oder ${r2}° unter deinen abgelesenen Werten?` },
        { ...step(`Welchen Fehler hat ${askName} wahrscheinlich gemacht?`, [choiceWith(rng, [ERR[askKind]], [...ERR.filter((_, k) => k !== askKind), "falsch gerechnet"], () => ({
          message: "Dieser Fehler passt nicht zum Messwert.",
          why: "Vergleiche den falschen Messwert mit α: Die typischen Verwechslungen sind 180° − α und 360° − α.",
          tag: "Fehlerart geprüft", next: "Rechne 180° − α und 360° − α nach.",
        }))], "Wie hängt der falsche Messwert mit dem richtigen zusammen? Rechne 180° − α und 360° − α.", `${askName}: ${why}`), hintRetry: askKind === 0 ? `Der falsche Messwert ist ${askValue}°. Prüfe, ob 180° − α diesen Wert ergibt.` : askKind === 2 ? `Der falsche Messwert ist ${askValue}°. Prüfe, ob 360° − α diesen Wert ergibt.` : `Der falsche Messwert ist ${askValue}°. Vergleiche ihn mit α und schau, wie weit er danebenliegt.` },
      ],
      context: neither ? "fehler1: keiner" : "fehler1: einer",
    };
  }
  const OPTS = ["Gradzahl falsch: an der falschen Skala abgelesen", "Gradzahl richtig, aber falsche Winkelart genannt", "Gradzahl falsch: Geodreieck nicht richtig angelegt", "Gradzahl und Winkelart stimmen"];
  if (level === 2) {
    const kind = pick(rng, [0, 1, 2, 3, 3]); // „stimmt“ in 40 % der Aufgaben
    let v = 0, claimV = 0;
    for (;;) {
      v = randInt(rng, 20, 160);
      if (Math.abs(v - 90) < 12) continue;
      claimV = kind === 0 ? 180 - v : kind === 2 ? v + (rng() < 0.5 ? -1 : 1) * randInt(rng, 6, 10) : v;
      // beim falsch angelegten Geodreieck: Messwert passt weder zu v noch zur Gegenskala und hat dieselbe Winkelart
      if (kind === 2 && (Math.abs(claimV - (180 - v)) < 6 || (claimV < 90) !== (v < 90))) continue;
      break;
    }
    const items = angleItems([0, 0], randInt(rng, 0, 359), v, 7, 7, "α");
    const claimArt = kind === 1 ? (v < 90 ? "stumpf" : "spitz") : claimV < 90 ? "spitz" : "stumpf";
    const answer = OPTS[kind];
    return {
      intro: [text(`${n1} hat gemessen und sagt: „α ist ${claimV}° groß, also ein ${claimArt}er Winkel.“`)],
      steps: [{ ...step(
        "Prüfe mit dem Geodreieck. Welcher Fehler ist passiert?",
        [figure(items, { margin: 2.2, tool: true }), choiceWith(rng, [answer], OPTS.filter((o) => o !== answer), () => ({
          message: "Das beschreibt den gemessenen Winkel nicht.",
          why: "Vergleiche Gradzahl und Winkelart der Aussage mit dem Winkel am Geodreieck.",
          tag: "Messung geprüft", next: "Miss α selbst und vergleiche Gradzahl und Winkelart.",
        }))],
        "Miss α selbst. Vergleiche die Gradzahl und prüfe, ob die Winkelart dazu passt.",
        [
          `α ist ${v}° groß. ${claimV}° = 180° − ${v}°: an der falschen Skala abgelesen.`,
          `α ist wirklich ${v}° groß, aber ${v}° ist ${v < 90 ? "spitz" : "stumpf"}, nicht ${claimArt}.`,
          `α ist ${v}° groß. ${claimV}° passt zu keiner Skala – das Geodreieck lag nicht richtig (Nullpunkt nicht auf dem Scheitel).`,
          `α ist ${v}° groß und ${claimArt} – alles richtig.`,
        ][kind],
      ), hintRetry: `Stimmt dein Messwert mit ${claimV}° überein? Wenn nicht, rechne 180° − deinen Messwert und vergleiche mit ${claimV}°; wenn doch, prüfe, ob zu ${claimV}° die Winkelart „${claimArt}“ passt.` }],
      context: "fehler: " + kind,
    };
  }
  // Stufe 3: überstumpf und stumpf verwechselt
  const kind = pick(rng, [0, 0, 1, 2, 3]); // „richtig gezeichnet“ in 40 % der Aufgaben
  const OPT3 = ["richtig gezeichnet", "den kleinen Winkel statt des überstumpfen markiert", "den überstumpfen statt des kleinen Winkels markiert", "an der falschen Skala abgelesen"];
  let target = 0, legs = 0, reflexMark = false;
  if (kind === 0) { target = randInt(rng, 190, 340); legs = 360 - target; reflexMark = true; }
  if (kind === 1) { target = randInt(rng, 190, 340); legs = 360 - target; reflexMark = false; }
  if (kind === 2) { target = randInt(rng, 25, 165); legs = target; reflexMark = true; }
  if (kind === 3) { do target = randInt(rng, 30, 150); while (Math.abs(target - 90) < 12); legs = 180 - target; reflexMark = false; }
  const V: Pt = [0, 0];
  const d0 = randInt(rng, 0, 359);
  const A = polar(V, 7, d0), B = polar(V, 7, d0 + legs);
  const items: FigureItem[] = [seg(V, A), seg(V, B), arcMark(V, A, B, "α", { reflex: reflexMark, r: reflexMark ? 1.5 : 1.2 }), pt(V, "S")];
  const expl = [
    `Die Schenkel schließen ${legs}° ein, der überstumpfe Winkel ist 360° − ${legs}° = ${target}° und ist markiert – richtig.`,
    `Die Schenkel schließen ${legs}° ein. ${target}° ist aber der überstumpfe Winkel, der markiert sein muss.`,
    `Der markierte überstumpfe Winkel ist ${360 - target}° groß. ${target}° ist der kleine Winkel.`,
    `Gezeichnet sind ${legs}° = 180° − ${target}°: an der falschen Skala abgelesen.`,
  ][kind];
  return {
    intro: [text(`Aufgabe: Zeichne α = ${target}°. So hat ${n1} gezeichnet:`)],
    steps: [{ ...step(
      `Hat ${n1} richtig gezeichnet? Prüfe mit dem Geodreieck.`,
      [figure(items, { margin: 2.6, tool: true }), choiceWith(rng, [OPT3[kind]], OPT3.filter((_, i) => i !== kind), () => ({
        message: "Diese Beschreibung passt nicht zur markierten Winkelart.",
        why: expl, tag: "Winkel geprüft", next: "Miss den markierten Winkel und vergleiche ihn mit der Aufgabe.",
      }))],
      "Miss den markierten Winkel. Ist α spitz, stumpf oder überstumpf?",
      expl,
    ), hintRetry: `Schau zuerst, welcher Bogen markiert ist, der kleine oder der überstumpfe. Vergleiche ihn dann mit der Aufgabe α = ${target}°.` }],
    context: "fehler3: " + kind,
  };
}

// ===========================================================================

export const f6KreisWinkelBlocks: BlockDef[] = completeF6Blocks([
  block("kreis-begriffe", kreisBegriffe),
  block("kreis-radius-durchmesser", kreisRadiusDurchmesser),
  block("kreis-masse-ablesen", kreisMasseAblesen),
  block("kreis-radius-erschliessen", kreisRadiusErschliessen),
  block("kreis-zeichnen", kreisZeichnen),
  block("kreis-abstand-punkte", kreisAbstandPunkte),
  block("kreis-lage-zweier-kreise", kreisLage),
  block("winkel-teile-benennen", winkelTeile),
  block("winkel-bezeichnen", winkelBezeichnen),
  block("winkel-groesse-vergleichen", winkelVergleichen),
  block("winkel-arten-erkennen", winkelArten),
  block("winkel-schaetzen", winkelSchaetzen),
  block("winkel-messen", winkelMessen),
  block("winkel-ueberstumpf-messen", ueberstumpfMessen),
  block("winkel-vollwinkel-berechnen", vollwinkelBerechnen),
  block("winkel-uhr", winkelUhr),
  block("winkel-zeichnen", winkelZeichnen),
  block("winkel-ueberstumpf-zeichnen", ueberstumpfZeichnen),
  block("winkel-zusammensetzen", winkelZusammensetzen),
  block("winkel-fehler-finden", winkelFehler),
]);

// (keine weiteren Exporte)
void triangleFromAngles;
