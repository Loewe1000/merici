// Klasse 6 · Kapitel 7 Daten (7.1 Absolute und relative Häufigkeit, 7.2 Diagramme, 7.3 Klasseneinteilung,
// 7.4 Kennwerte, Streifzug Tabellenkalkulation). Siehe docs/AUFGABEN-LEITFADEN.md.
//
// Alle Anteile, Winkel und Kennwerte werden aus den erzeugten Daten berechnet (exakt, siehe clean()).
// Prozentsätze sind ganzzahlig, außer wo die Stufe Kommaprozente verlangt; Rundungen stehen immer in der Anweisung.

import type { BlockDef, Content, Inline, Level, Mistake, Rng, Task, WorkedLine } from "../types";
import { startParts } from "../check";
import { choice, composition, multiChoice, sel, sum, text } from "./util-k1a";
import { fr } from "./util-k7b";
import {
  clean, CLASSES6, COLS, dg, dgap, fmt, fullSet, gcd, gen, list, mk, mkr, roundedRemarks, sameDigits, selNotes, stepR, stepW, W, withOptionNotes, type OptionNote, unroundedRemarks, NAMES6, ng, pc, pctOf, pctStep, pgap, pick, randInt, sample,
  sheet, shuffle, splitUnits, SURVEYS, surveyLabels, surveyTitle, twoNames, valueTable, type Survey,
} from "./util-f6-k7";
import { completeF6Blocks } from "./util-f6-explain";

type Draft = Omit<Task, "blockId" | "level" | "key">;

const LETTERS = ["A", "B", "C", "D", "E"];

/** Gruppen passend zur Gesamtzahl */
const GROUPS: Record<number, string[]> = {
  10: ["der Schach-AG", "der Robotik-AG", "der Garten-AG"],
  12: ["der Schach-AG", "der Garten-AG", "der Robotik-AG"],
  18: ["der Chor-AG", "der Mathe-AG", "der Schulsanitäter"],
  20: ["der Theater-AG", "der Fußball-AG", "der Zirkus-AG", "der Schulband"],
  24: ["der 6a", "der 6b", "der 6c", "der 6d"],
  25: ["der 6a", "der 6b", "der 6c", "der 6d", "der 6e"],
  28: ["der 6a", "der 6b", "der 6c", "der 6d"],
  30: ["der 6a", "der 6b", "der 6c", "der 6d"],
  36: ["der Mathe-AG und der Schach-AG", "der Schwimm-AG und der Tanz-AG"],
  40: ["im Schulchor", "im Schulorchester"],
  45: ["der Sport-AGs", "der Garten-AG und der Kunst-AG"],
  50: ["der 6a und 6b", "der 6c und 6d"],
  60: ["der 6a und 6b", "der 6c und 6d"],
  75: ["im 6. Jahrgang"],
  80: ["im 6. Jahrgang"],
  90: ["im 6. Jahrgang"],
  100: ["im 6. Jahrgang"],
  120: ["im 6. Jahrgang"],
  125: ["im 6. Jahrgang"],
  150: ["im 6. Jahrgang"],
  160: ["im 6. Jahrgang"],
  180: ["der Jahrgänge 5 und 6"],
  200: ["der Jahrgänge 5 und 6"],
  300: ["der Jahrgänge 5 bis 7"],
  360: ["der Jahrgänge 5 bis 7"],
};
const groupOf = (rng: Rng, n: number) => pick(rng, GROUPS[n] ?? ["der Schule"]);

/** Umfrage + Gruppe + Satz „Befragt wurden …“ */
function setup(rng: Rng, n: number, filter: (s: Survey) => boolean = () => true) {
  const survey = pick(rng, SURVEYS.filter(filter));
  const group = groupOf(rng, n);
  const title = surveyTitle(survey, group);
  const who = survey.group === false ? `Ein Würfel wurde ${n}-mal geworfen.` : `Befragt wurden alle ${n} Kinder ${group}.`;
  return { survey, group, title, who };
}

const noDice = (s: Survey) => s.group !== false;

/** Auswahl mit gemischter Reihenfolge; answer = Index in options (vor dem Mischen) */
function mixed(rng: Rng, options: string[], answer: number | number[], multiple = false): Content {
  const order = shuffle(rng, options.map((_, i) => i));
  const want = Array.isArray(answer) ? answer : [answer];
  return { t: "choice", options: order.map((i) => options[i]), answer: want.map((w) => order.indexOf(w)), ...(multiple ? { multiple: true } : {}) };
}
const one = (s: Survey) => (s.group === false ? "einem Wurf" : "einem Kind");

// ===========================================================================
// 7.1 Absolute und relative Häufigkeit
// ===========================================================================

// haeufigkeit-relativ-berechnen ----------------------------------------------

function relativBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = pick(rng, [10, 20, 25, 50, 100]);
    const { survey, title, who } = setup(rng, n, noDice);
    const k = fullSet(survey, n === 10 ? 3 : randInt(rng, 3, 4));
    const labels = surveyLabels(rng, survey, k);
    const counts = composition(rng, n, k, Math.max(1, Math.floor(n / 10)), Math.ceil(n * 0.6));
    const factorR1 = 100 / n;
    const clashR1 = labels.some((_, i) => sameDigits(pctOf(counts[i], n), factorR1) || sameDigits(pctOf(counts[i], n), n) || sameDigits(clean(counts[i] / n), factorR1) || sameDigits(pctOf(counts[i], n), 100));
    return {
      context: survey.key,
      intro: [text(`Umfrage „${title}“. ${who}`)],
      steps: [
        stepW(
          "Schreibe die relativen Häufigkeiten als Bruch mit der Gesamtzahl im Nenner.",
          [{
            t: "table",
            head: [[survey.head], ["absolute Häufigkeit"], ["relative Häufigkeit"]],
            rows: labels.map((label, i): Inline[][] => [[label], [String(counts[i])], [fr(
              ng(counts[i], { width: 3, mistakes: [mkr(n, "Oben steht die absolute Häufigkeit, unten die Gesamtzahl.", i + 1, { why: "Du hast die Gesamtzahl als Zähler genommen.", tag: "Zähler und Nenner", next: "Über dem Bruchstrich steht die absolute Häufigkeit dieser Zeile.", short: "Oben gehört die absolute Häufigkeit hin." })] }),
              ng(n, { width: 3, mistakes: [mkr(counts[i], "In den Nenner gehört die Gesamtzahl aller Befragten.", i + 1, { why: "Du hast die absolute Häufigkeit als Nenner genommen.", tag: "Nenner", next: "Unter dem Bruchstrich steht die Gesamtzahl aller Befragten.", short: "Unten gehört die Gesamtzahl hin." })] }),
            )]]),
          }],
          `In der Zeile „${labels[0]}“ steht die Anzahl ${counts[0]}. Welche Zahl gehört unter den Bruchstrich?`,
          labels.map((label, i) => `${label}: ${counts[i]}/${n}`).join(" · "),
          [
            W("Vorgehen", "Oben im Bruch steht die absolute Häufigkeit, unten die Gesamtzahl aller Befragten."),
            ...labels.map((label, i) => W(label, `${counts[i]} von ${n} Befragten haben „${label}“ gewählt.`, `${counts[i]}/${n}`)),
          ],
        ),
        stepW(
          "Schreibe die relativen Häufigkeiten als Dezimalzahl und in Prozent.",
          [{
            t: "table",
            head: [[survey.head], ["Bruch"], ["Dezimalzahl"], ["Prozent"]],
            rows: labels.map((label, i): Inline[][] => {
              const c = counts[i];
              const p = pctOf(c, n);
              return [[label], [fr(c, n)],
                [dgap(c / n, n === 10 || n === 100 ? [] : [mkr(clean(c / 100), `Du hast durch 100 statt durch ${n} geteilt.`, i + 1, { why: "Der Nenner ist die Gesamtzahl, nicht 100.", tag: "falsch geteilt", next: "Teile die absolute Häufigkeit durch die Gesamtzahl.", short: "Teile durch die Gesamtzahl." })])],
                [pgap(p, n === 100 ? [] : [mkr(c, `${c} ist die absolute Häufigkeit. Wie viele Hundertstel sind ${c}/${n}?`, i + 1, { why: "Du hast die absolute Häufigkeit stehen gelassen, statt sie in Hundertstel umzurechnen.", tag: "absolute Häufigkeit", next: "Erweitere den Bruch auf Hundertstel – der Zähler ist der Prozentsatz.", short: "Rechne in Hundertstel um." })])]];
            }),
          }],
          n === 100 ? `Der Nenner ist schon 100. Was steht dann im Zähler?` : `Unter dem Bruchstrich steht ${n}. Mit welcher Zahl erweiterst du, damit 100 daraus wird?`,
          labels.map((label, i) => `${label}: ${counts[i]}/${n} = ${pctOf(counts[i], n)}/100 = ${fmt(clean(counts[i] / n))} = ${pctOf(counts[i], n)} %`).join(" · "),
          [
            W("Vorgehen", n === 100 ? "Der Nenner ist schon 100: Prozent heißt Hundertstel." : `Erweitere jeden Bruch auf den Nenner 100 (${n} · ${100 / n} = 100). Die Zahl über dem Bruchstrich ist dann der Prozentsatz.`),
            ...labels.map((label, i) => W(label, n === 100 ? `${counts[i]}/100 sind ${fmt(clean(counts[i] / n))} und ${counts[i]} %.` : `Zähler und Nenner mit ${100 / n} multiplizieren.`,
              `${counts[i]}/${n} = ${pctOf(counts[i], n)}/100 = ${fmt(clean(counts[i] / n))} = ${pctOf(counts[i], n)} %`)),
          ],
          n === 100 ? "Der Nenner ist schon 100: Der Zähler des Bruchs ist direkt der Prozentsatz." : clashR1 ? undefined : `Der Faktor ist ${factorR1}, denn ${n} · ${factorR1} = 100. Rechne damit den Zähler jeder Zeile aus.`,
        ),
      ],
    };
  }
  if (level === 2) {
    const n = pick(rng, [20, 25, 50]);
    const { survey, title } = setup(rng, n);
    const dice = survey.group === false;
    const k = dice ? 6 : fullSet(survey, randInt(rng, 4, Math.min(5, survey.labels.length)));
    const labels = dice ? survey.labels : surveyLabels(rng, survey, k);
    const counts = composition(rng, n, k, 1, Math.ceil(n * 0.5));
    const factorR2 = 100 / n;
    const clashR2 = labels.some((_, i) => sameDigits(pctOf(counts[i], n), factorR2) || sameDigits(pctOf(counts[i], n), n) || sameDigits(clean(counts[i] / n), factorR2) || sameDigits(pctOf(counts[i], n), 100));
    const both = !dice;
    const thrower = pick(rng, NAMES6);
    return {
      context: survey.key,
      intro: [text(dice ? `${thrower} hat mehrmals gewürfelt und die Augenzahlen notiert.` : `Ergebnisse der Umfrage „${title}“:`)],
      steps: [
        stepW(
          dice ? `Wie oft hat ${thrower} insgesamt gewürfelt?` : "Wie viele Kinder wurden insgesamt befragt?",
          [
            { t: "table", head: [[survey.head], ["absolute Häufigkeit"]], rows: labels.map((label, i) => [[label], [String(counts[i])]]) },
            text("Gesamtzahl: ", ng(n, { width: 3, mistakes: [mkr(k, "Das ist die Anzahl der Antwortmöglichkeiten. Addiere die absoluten Häufigkeiten.", 1), mkr(n - 1, "Knapp daneben – addiere noch einmal.", 1), mkr(n + 1, "Knapp daneben – addiere noch einmal.", 1)] })),
          ],
          `In der Tabelle stehen ${k} Anzahlen, zum Beispiel ${counts[0]} und ${counts[1]}. Welche eine Zahl fasst sie zusammen?`,
          counts.join(" + ") + ` = ${n}`,
          [W("Vorgehen", "Die Gesamtzahl ist die Summe aller absoluten Häufigkeiten."), W("Addieren", "Alle Häufigkeiten aus der Tabelle zusammenzählen.", `${counts.join(" + ")} = ${n}`)],
          `Addiere zuerst ${counts[0]} + ${counts[1]} = ${counts[0] + counts[1]}. Dann zählst du die übrigen Häufigkeiten dazu.`,
        ),
        stepW(
          both ? "Berechne die relativen Häufigkeiten als Dezimalzahl und in Prozent." : "Berechne die relativen Häufigkeiten in Prozent.",
          [{
            t: "table",
            head: both ? [[survey.head], ["absolute Häufigkeit"], ["Dezimalzahl"], ["Prozent"]] : [[survey.head], ["absolute Häufigkeit"], ["Prozent"]],
            rows: labels.map((label, i): Inline[][] => {
              const c = counts[i];
              const p = pctOf(c, n);
              const pg = pgap(p, [mkr(c, `${c} ist die absolute Häufigkeit. Rechne ${c} : ${n}.`, i + 1, { why: "Du hast die absolute Häufigkeit eingetragen. Der Anteil entsteht erst durch Teilen durch die Gesamtzahl.", tag: "absolute Häufigkeit", next: "Teile die absolute Häufigkeit der Zeile durch die Gesamtzahl.", short: "Teile durch die Gesamtzahl." })]);
              return both ? [[label], [String(c)], [dgap(c / n, [mkr(clean(c / 100), `Du hast durch 100 statt durch ${n} geteilt.`, i + 1, { why: "Der Nenner ist die Gesamtzahl, nicht 100.", tag: "falsch geteilt", next: `Teile ${c} durch die Gesamtzahl.`, short: "Teile durch die Gesamtzahl." })])], [pg]] : [[label], [String(c)], [pg]];
            }),
          }],
          `In der Zeile „${labels[0]}“ steht ${counts[0]}. Mit welcher Zahl bringst du den Bruch auf Hundertstel?`,
          labels.map((label, i) => `${label}: ${counts[i]}/${n} = ${fmt(clean(counts[i] / n))} = ${pctOf(counts[i], n)} %`).join(" · "),
          [
            W("Vorgehen", `Relative Häufigkeit = absolute Häufigkeit : Gesamtzahl (${n}). Erweitere jeden Bruch auf den Nenner 100.`),
            ...labels.map((label, i) => W(label, `${counts[i]} von ${n}.`, `${counts[i]}/${n} = ${fmt(clean(counts[i] / n))} = ${pctOf(counts[i], n)} %`)),
          ],
          clashR2 ? undefined : `Der Faktor ist ${factorR2}, denn ${n} · ${factorR2} = 100. Rechne damit den Zähler jeder Zeile aus.`,
        ),
      ],
    };
  }
  // Stufe 3: Gesamtzahl 40, 80 oder 200 → Kommaprozente, Summenkontrolle
  const n = pick(rng, [40, 40, 80, 200, 200]);
  const { survey, title, who } = setup(rng, n, noDice);
  const k = fullSet(survey, randInt(rng, 3, 4));
  const labels = surveyLabels(rng, survey, k);
  let counts: number[];
  do counts = composition(rng, n, k, Math.max(1, Math.floor(n / 16)), Math.ceil(n * 0.55));
  while (!counts.some((c) => !Number.isInteger(pctOf(c, n))));
  const factor3 = 100 / n;
  const clash3 = labels.some((_, i) => sameDigits(factor3, pctOf(counts[i], n)) || sameDigits(n, pctOf(counts[i], n)) || sameDigits(100, pctOf(counts[i], n)));
  return {
    context: survey.key,
    intro: [text(`Umfrage „${title}“. ${who}`)],
    steps: [stepW(
      "Berechne die relativen Häufigkeiten genau in Prozent (ohne Runden).",
      [{
        t: "table",
        head: [[survey.head], ["absolute Häufigkeit"], ["relative Häufigkeit"]],
        rows: [
          ...labels.map((label, i): Inline[][] => {
            const c = counts[i];
            const p = pctOf(c, n);
            return [[label], [String(c)], [pgap(p, [mkr(c, `${c} ist die absolute Häufigkeit.`, i + 1), mkr(clean(c / n), "Das ist die Dezimalzahl – sie ist noch nicht in Prozent umgerechnet.", i + 1), ...roundedRemarks(p)], true)]];
          }),
          [[{ bold: "Summe" }], [String(n)], ["100 %"]],
        ],
      }],
      `Prozent heißt „von Hundert“. Wie viele Hundertstel sind ${counts[0]} von ${n}?`,
      labels.map((label, i) => `${label}: ${counts[i]} · ${pc(100 / n)} = ${pc(pctOf(counts[i], n))}`).join(" · ") + " · zusammen 100 %",
      [
        W("Vorgehen", `Erst ausrechnen, wie viel Prozent 1 von ${n} sind; dann mit der absoluten Häufigkeit malnehmen.`, `100 % : ${n} = ${pc(100 / n)}`),
        ...labels.map((label, i) => W(label, `${counts[i]}-mal so viel wie bei 1 von ${n}.`, `${counts[i]} · ${pc(100 / n)} = ${pc(pctOf(counts[i], n))}`)),
        W("Kontrolle", "Alle relativen Häufigkeiten zusammen müssen 100 % ergeben.", labels.map((_, i) => pc(pctOf(counts[i], n))).join(" + ") + " = 100 %"),
      ],
      clash3 ? undefined : `Rechne zuerst 100 % : ${n} = ${pc(100 / n)}. So viel Prozent ist 1 Kind; multipliziere dann mit der Anzahl in der Zeile.`,
    ),
    stepW(
      "Was bedeutet eine relative Häufigkeit von 50 %?",
      [withOptionNotes(choice(rng, "Die Hälfte der Befragten hat diese Antwort gewählt.", ["Genau 50 Kinder haben diese Antwort gewählt.", "Die Antwort wurde 50-mal genannt."]), {
        "Genau 50 Kinder haben diese Antwort gewählt.": "50 % sagt nichts über die Anzahl – nur der Anteil an der Gesamtzahl ist gemeint.",
        "Die Antwort wurde 50-mal genannt.": "50 % ist ein Anteil, keine Anzahl.",
      }, 1)],
      `Stelle dir 100 Kinder vor: Wie viele davon wären es bei 50 %?`,
      "50 % heißt: Die Hälfte der Befragten hat diese Antwort gewählt – unabhängig davon, wie viele Kinder insgesamt befragt wurden.",
      [W("Vorgehen", "Prozent heißt „von Hundert“."), W("Deuten", "50 % sind 50 von 100 und damit die Hälfte.", "50/100 = 1/2")],
    )],
  };
}

// haeufigkeit-tabelle-ergaenzen ----------------------------------------------

/** Prozentschritt für ganze Anzahlen, mindestens aber 4 bzw. 5 (kopfrechenfreundlich) */
const stepFor = (n: number) => (pctStep(n) === 1 ? 5 : pctStep(n) === 2 ? 10 : pctStep(n));

function tabelleErgaenzen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = pick(rng, [20, 25, 40, 50, 60, 80, 200, 300]);
    const { survey, title, who } = setup(rng, n, noDice);
    const k = fullSet(survey, randInt(rng, 3, 4));
    const labels = surveyLabels(rng, survey, k);
    const s = stepFor(n);
    const ps = splitUnits(rng, 100, k, s, Math.ceil(8 / s));
    const cs = ps.map((p) => (p * n) / 100);
    const tip = n >= 100 ? `1 % von ${n} sind ${fmt(clean(n / 100))}, 10 % sind ${fmt(clean(n / 10))}.` : `Rechne zuerst ${s} % von ${n} aus; so kommst du auf die anderen Anteile.`;
    return {
      context: survey.key,
      intro: [text(`Umfrage „${title}“. ${who}`)],
      steps: [stepW(
        "Berechne die absoluten Häufigkeiten.",
        [{
          t: "table",
          head: [[survey.head], ["relative Häufigkeit"], ["absolute Häufigkeit"]],
          rows: [
            ...labels.map((label, i): Inline[][] => [[label], [pc(ps[i])], [ng(cs[i], { width: 4, mistakes: [mkr(ps[i], `${ps[i]} % sind nicht ${ps[i]} Kinder. Berechne ${ps[i]} % von ${n}.`, i + 1)] })]]),
            [[{ bold: "Summe" }], ["100 %"], [String(n)]],
          ],
        }],
        `Der erste Anteil in der Tabelle ist ${ps[0]} %. Wie rechnest du ${ps[0]} % von ${n} Kindern aus?`,
        labels.map((label, i) => `${label}: ${ps[i]} % von ${n} = ${cs[i]}`).join(" · "),
        [
          W("Vorgehen", `Berechne von jeder Prozentangabe den Anteil an den ${n} Befragten.`, tip),
          ...labels.map((label, i) => W(label, `${ps[i]} % der ${n} Kinder.`, `${ps[i]} % von ${n} = ${cs[i]}`)),
        ],
        `Rechne zuerst 1 % von ${n}: ${n} : 100 = ${fmt(clean(n / 100))}. Dann multiplizierst du mit ${ps[0]}.`,
      )],
    };
  }
  if (level === 2) {
    const n = pick(rng, [20, 25, 40, 50, 60, 75, 80, 120, 150, 200]);
    const { survey, title } = setup(rng, n, noDice);
    const k = fullSet(survey, randInt(rng, 3, 4));
    const labels = surveyLabels(rng, survey, k);
    const s = stepFor(n);
    const ps = splitUnits(rng, 100, k, s, Math.ceil(8 / s));
    const cs = ps.map((p) => (p * n) / 100);
    const r = randInt(rng, 0, k - 1);
    const g = gcd(ps[r], 100);
    const perG = (n * g) / 100;
    const retryTotal = sameDigits(g, n) || sameDigits(100 / g, n) || sameDigits(perG, n)
      ? undefined
      : g === ps[r]
        ? `${ps[r]} % ≙ ${cs[r]} Kinder. So oft passen sie in 100 %: 100 : ${ps[r]} = ${100 / g}.`
        : `${ps[r]} % ≙ ${cs[r]} Kinder, also sind ${g} % davon ${perG} Kinder. Rechne dann auf 100 % hoch.`;
    const retryCounts2 = ps[r] === g
      ? (() => {
          const idx = labels.findIndex((_, i) => i !== r);
          const onePct = clean(n / 100);
          if (idx < 0 || sameDigits(onePct, cs[idx])) return undefined;
          return `1 % von ${n}: ${n} : 100 = ${fmt(onePct)}. Multipliziere das mit ${ps[idx]} für die Zeile „${labels[idx]}“.`;
        })()
      : [g, ps[r] / g, perG].some((x) => labels.some((_, i) => i !== r && sameDigits(x, cs[i])))
        ? undefined
        : `Teile ${cs[r]} durch ${ps[r] / g}: ${cs[r]} : ${ps[r] / g} = ${perG}. So viele Kinder gehören zu ${g} %.`;
    return {
      context: survey.key,
      intro: [text(`Umfrage „${title}“: ${cs[r]} Kinder haben „${labels[r]}“ gewählt. Das sind ${ps[r]} %.`)],
      steps: [
        stepW(
          "Wie viele Kinder wurden insgesamt befragt?",
          [text("Gesamtzahl: ", ng(n, { width: 4, mistakes: [mkr(100, `100 % sind alle Befragten – aber nicht unbedingt 100 Kinder.`, 1), mkr(cs[r] + ps[r], "Anzahl und Prozentsatz darf man nicht addieren.", 1)] }), " Kinder")],
          g === ps[r] ? `Zu ${ps[r]} % gehören ${cs[r]} Kinder. Wie oft passen diese ${ps[r]} % in 100 %?` : `Zu ${ps[r]} % gehören ${cs[r]} Kinder. Wie viele Kinder gehören dann zu ${g} %?`,
          g === ps[r] ? `${ps[r]} % ≙ ${cs[r]} Kinder → 100 % = ${100 / g} · ${g} % ≙ ${100 / g} · ${cs[r]} = ${n} Kinder` : `${ps[r]} % ≙ ${cs[r]} Kinder → ${g} % ≙ ${perG} → 100 % ≙ ${n} Kinder`,
          g === ps[r]
            ? [W("Vorgehen", `Frage dich, wie oft ${ps[r]} % in 100 % passen. So oft passt auch die Anzahl ${cs[r]} in die Gesamtzahl.`), W("Hochrechnen", `${ps[r]} % passen ${100 / g}-mal in 100 %.`, `${ps[r]} % ≙ ${cs[r]} Kinder`, `100 % = ${100 / g} · ${cs[r]} = ${n} Kinder`)]
            : [W("Vorgehen", `Rechne von ${ps[r]} % auf einen kleineren Schritt herunter, mit dem 100 % aufgehen.`), W(`${g} %`, `${ps[r]} % sind ${cs[r]} Kinder; ${g} % sind ein Teil davon.`, `${ps[r]} % ≙ ${cs[r]} Kinder`, `${g} % ≙ ${perG}`), W("100 %", `100 % sind ${100 / g}-mal ${g} %.`, `100 % ≙ ${100 / g} · ${perG} = ${n} Kinder`)],
          retryTotal,
        ),
        stepW(
          "Ergänze die fehlenden absoluten Häufigkeiten.",
          [{
            t: "table",
            head: [[survey.head], ["relative Häufigkeit"], ["absolute Häufigkeit"]],
            rows: [
              ...labels.map((label, i): Inline[][] => [[label], [pc(ps[i])], [i === r ? String(cs[i]) : ng(cs[i], { width: 4, mistakes: [mkr(ps[i], `${ps[i]} % sind nicht ${ps[i]} Kinder.`, i + 1)] })]]),
              [[{ bold: "Summe" }], ["100 %"], [String(n)]],
            ],
          }],
          `Die Gesamtzahl ist ${n}. Wie viel sind ${g} % von ${n} Kindern?`,
          labels.map((label, i) => `${label}: ${ps[i]} % von ${n} = ${cs[i]}`).join(" · "),
          [
            W("Vorgehen", `Rechne mit der Gesamtzahl ${n}: ${g} % sind ${perG} ${perG === 1 ? "Kind" : "Kinder"}.`),
            ...labels.map((label, i) => W(label, i === r ? "Diese Anzahl steht schon in der Aufgabe." : `${ps[i]} % der ${n} Kinder.`, `${ps[i]} % von ${n} = ${cs[i]}`)),
          ],
          retryCounts2,
        ),
      ],
    };
  }
  // Stufe 3: Klasse und Jahrgang nebeneinander, gemischte Lücken
  const survey = pick(rng, SURVEYS.filter(noDice));
  const k = fullSet(survey, randInt(rng, 3, 4));
  const labels = surveyLabels(rng, survey, k);
  const n1 = pick(rng, [20, 25]);
  const cls = pick(rng, CLASSES6);
  const n2 = pick(rng, [75, 80, 120, 125, 150, 160]);
  const s1 = stepFor(n1), s2 = stepFor(n2);
  let p1: number[], p2: number[], c1: number[], c2: number[];
  do {
    p1 = splitUnits(rng, 100, k, s1, Math.ceil(8 / s1));
    p2 = splitUnits(rng, 100, k, s2, Math.ceil(8 / s2));
    c1 = p1.map((p) => (p * n1) / 100);
    c2 = p2.map((p) => (p * n2) / 100);
  } while (p1.join() === p2.join() || c1.some((c, i) => c > c2[i]) || Math.max(...p1, ...p2) > 55);
  const known = randInt(rng, 0, k - 1);
  const hide1 = labels.map(() => rng() < 0.5);
  const hide2 = labels.map((_, i) => (i === known ? null : rng() < 0.5));
  const cntGap = (c: number, p: number, row: number) => ng(c, { width: 4, mistakes: [mkr(p, `${p} % sind nicht ${p} Kinder.`, row)] });
  const pGap = (p: number, c: number, row: number) => pgap(p, [mkr(c, `${c} ist die Anzahl. Welcher Anteil der Gesamtzahl ist das?`, row)]);
  const rowCalc = (i: number) => {
    const a = hide1[i] ? `${p1[i]} % von ${n1} = ${c1[i]}` : `${c1[i]}/${n1} = ${p1[i]} %`;
    const b = hide2[i] === true ? `${p2[i]} % von ${n2} = ${c2[i]}` : hide2[i] === false ? `${c2[i]}/${n2} = ${p2[i]} %` : `${c2[i]} ≙ ${p2[i]} %`;
    return [`${cls}: ${a}`, `Jahrgang: ${b}`];
  };
  return {
    context: survey.key,
    intro: [text(`Umfrage „${survey.topic}“ in der ${cls} (${n1} Kinder) und im ganzen 6. Jahrgang.`)],
    steps: [stepW(
      "Ergänze beide Tabellen.",
      [{
        t: "table",
        head: [[survey.head], [`${cls}: Anzahl`], [`${cls}: Anteil`], ["Jahrgang: Anzahl"], ["Jahrgang: Anteil"]],
        rows: [
          ...labels.map((label, i): Inline[][] => [
            [label],
            [hide1[i] ? cntGap(c1[i], p1[i], i + 2) : String(c1[i])],
            [hide1[i] ? pc(p1[i]) : pGap(p1[i], c1[i], i + 2)],
            [hide2[i] === true ? cntGap(c2[i], p2[i], i + 2) : String(c2[i])],
            [hide2[i] === false ? pGap(p2[i], c2[i], i + 2) : pc(p2[i])],
          ]),
          [[{ bold: "Summe" }], [String(n1)], ["100 %"], [ng(n2, { width: 4, mistakes: [mkr(100, "100 % sind alle Kinder des Jahrgangs – wie viele sind das?", 1)] })], ["100 %"]],
        ],
      }],
      `Die Zeile „${labels[known]}“ zeigt ${c2[known]} Kinder zu ${p2[known]} %. Wie oft passen ${p2[known]} % in 100 %?`,
      `${cls}: ` + labels.map((label, i) => `${label} ${c1[i]} = ${p1[i]} %`).join(", ") + ` · Jahrgang: ${c2[known]} ≙ ${p2[known]} % → ${n2} Kinder; ` + labels.map((label, i) => `${label} ${c2[i]} = ${p2[i]} %`).join(", "),
      [
        W("Vorgehen", `Die Gesamtzahl der Klasse (${n1}) ist bekannt. Die Gesamtzahl des Jahrgangs bekommst du aus der Zeile „${labels[known]}“, in der Anzahl und Anteil stehen.`),
        W("Gesamtzahl Jahrgang", `In der Zeile „${labels[known]}“ gehören ${c2[known]} Kinder zu ${p2[known]} %; daraus folgt die Gesamtzahl.`, `${c2[known]} ≙ ${p2[known]} % → 100 % ≙ ${n2} Kinder`),
        ...labels.map((label, i) => W(label, "Klasse und Jahrgang jeweils mit der eigenen Gesamtzahl.", ...rowCalc(i))),
      ],
    ),
    stepW(
      "Warum bedeuten Prozentangaben in Klasse und Jahrgang nicht dieselbe Anzahl?",
      [withOptionNotes(choice(rng, "Weil sich die Anteile auf verschiedene Gesamtzahlen beziehen.", ["Weil die Umfrage zweimal durchgeführt wurde.", "Weil Prozentangaben immer gerundet sind."]), {
        "Weil die Umfrage zweimal durchgeführt wurde.": "Die Zeilen stammen aus derselben Umfrage – der Unterschied liegt an den verschiedenen Gesamtzahlen.",
        "Weil Prozentangaben immer gerundet sind.": "Das Runden ist hier nicht der Grund: Derselbe Anteil ergibt bei größerer Gesamtzahl mehr Kinder.",
      })],
      `Die Klasse hat ${n1} Kinder. Warum ergeben dieselben Prozente dort andere Anzahlen als im Jahrgang?`,
      `Prozente beziehen sich einmal auf ${n1} Kinder und einmal auf ${n2} Kinder – deshalb ergeben sie verschiedene Anzahlen.`,
      [W("Vorgehen", "Ein Anteil bezieht sich immer auf seine Gesamtzahl."), W("Vergleichen", "Gleiche Prozentangaben ergeben bei verschiedenen Gesamtzahlen verschiedene Anzahlen.", `100 % ≙ ${n1} Kinder · 100 % ≙ ${n2} Kinder`)],
    )],
  };
}

// haeufigkeit-vergleichen ----------------------------------------------------

interface HitCtx { key: string; say: (name: string, a: number, t: number) => string; what: string; verb: string; noun: string; part?: string }
const HITS: HitCtx[] = [
  { key: "freiwurf", say: (n, a, t) => `${n} trifft ${a} von ${t} Freiwürfen.`, what: "Trefferquoten", verb: "hat", noun: "Treffer" },
  { key: "elfmeter", say: (n, a, t) => `${n} verwandelt ${a} von ${t} Elfmetern.`, what: "Trefferquoten", verb: "hat", noun: "Elfmeter", part: "verwandelt" },
  { key: "torwand", say: (n, a, t) => `${n} trifft beim Torwandschießen ${a}-mal bei ${t} Schüssen.`, what: "Trefferquoten", verb: "hat", noun: "Treffer" },
  { key: "tischtennis", say: (n, a, t) => `${n} gewinnt ${a} von ${t} Tischtennisspielen.`, what: "Anteile der gewonnenen Spiele", verb: "hat", noun: "Spiele", part: "gewonnen" },
  { key: "schach", say: (n, a, t) => `${n} gewinnt ${a} von ${t} Schachpartien.`, what: "Anteile der gewonnenen Partien", verb: "hat", noun: "Partien", part: "gewonnen" },
  { key: "vokabeln", say: (n, a, t) => `${n} kann im Vokabeltest ${a} von ${t} Wörtern.`, what: "Anteile der richtigen Wörter", verb: "kann", noun: "Wörter" },
  { key: "kopfrechnen", say: (n, a, t) => `${n} löst ${a} von ${t} Kopfrechenaufgaben richtig.`, what: "Anteile der richtigen Aufgaben", verb: "hat", noun: "Aufgaben", part: "gelöst" },
  { key: "bogen", say: (n, a, t) => `${n} trifft beim Bogenschießen mit ${a} von ${t} Pfeilen die Scheibe.`, what: "Trefferquoten", verb: "hat", noun: "Treffer" },
  { key: "dosen", say: (n, a, t) => `${n} trifft beim Dosenwerfen mit ${a} von ${t} Bällen.`, what: "Trefferquoten", verb: "hat", noun: "Treffer" },
];
const hitMore = (c: HitCtx) => `${c.verb} mehr ${c.noun}${c.part ? " " + c.part : ""}`;
const hitFewer = (c: HitCtx) => `${c.verb} zwar weniger ${c.noun}${c.part ? " " + c.part : ""}`;
const hitFewerSub = (c: HitCtx) => `weniger ${c.noun}${c.part ? " " + c.part : ""} ${c.verb}`;

function hitPair(rng: Rng, dens: number[], trap: boolean, equal = false): { a: number; t: number; p: number }[] {
  for (let guard = 0; guard < 800; guard++) {
    const [t1, t2] = sample(rng, dens, 2);
    const opts = (t: number) => Array.from({ length: t - 1 }, (_, i) => i + 1).filter((a) => Number.isInteger(pctOf(a, t)) && pctOf(a, t) >= 30 && pctOf(a, t) <= 95);
    const o1 = opts(t1), o2 = opts(t2);
    if (!o1.length || !o2.length) continue;
    const a1 = pick(rng, o1), a2 = pick(rng, o2);
    const p1 = pctOf(a1, t1), p2 = pctOf(a2, t2);
    if (a1 === a2) continue;
    if (equal) { if (p1 !== p2) continue; } else if (p1 === p2 || trap !== ((a1 - a2) * (p1 - p2) < 0)) continue;
    return [{ a: a1, t: t1, p: p1 }, { a: a2, t: t2, p: p2 }];
  }
  return [{ a: 7, t: 10, p: 70 }, { a: 6, t: 8, p: 75 }];
}

interface ClassItem { key: string; row: string; rel: string; lo: number; hi: number }
const CLASS_ITEMS: ClassItem[] = [
  { key: "urkunde", row: "mit Ehrenurkunde", rel: "bei den Bundesjugendspielen eine Ehrenurkunde bekommen haben", lo: 10, hi: 35 },
  { key: "schwimmen", row: "mit Schwimmabzeichen Silber", rel: "das Schwimmabzeichen in Silber haben", lo: 20, hi: 60 },
  { key: "rad", row: "mit dem Rad", rel: "mit dem Rad zur Schule kommen", lo: 20, hi: 70 },
  { key: "lesen", row: "beim Lesewettbewerb", rel: "beim Lesewettbewerb mitmachen", lo: 20, hi: 80 },
  { key: "instrument", row: "mit Instrument", rel: "ein Instrument spielen", lo: 20, hi: 60 },
  { key: "verein", row: "im Sportverein", rel: "in einem Sportverein sind", lo: 30, hi: 80 },
  { key: "ag", row: "in einer AG", rel: "in einer AG sind", lo: 30, hi: 85 },
];
const SIZES = [20, 24, 25, 28, 30, 32];

function classCounts(rng: Rng, m: number, trap: boolean, lo = 20, hi = 85): { n: number; c: number; p: number }[] {
  for (let guard = 0; guard < 800; guard++) {
    const sizes = sample(rng, SIZES, m);
    const rows = sizes.map((n) => {
      const s = pctStep(n);
      const ps = Array.from({ length: 100 / s }, (_, i) => i * s).filter((p) => p >= lo && p <= hi);
      const p = pick(rng, ps);
      return { n, c: (p * n) / 100, p };
    });
    if (new Set(rows.map((r) => r.p)).size < m || new Set(rows.map((r) => r.c)).size < m) continue;
    const best = rows.reduce((a, b) => (b.p > a.p ? b : a));
    const most = rows.reduce((a, b) => (b.c > a.c ? b : a));
    if (trap !== (best !== most)) continue;
    return rows;
  }
  return [{ n: 20, c: 12, p: 60 }, { n: 25, c: 13, p: 52 }, { n: 30, c: 15, p: 50 }].slice(0, m);
}

/** Rechenweg „a/n = … = p %“ mit Kürzen, wo nötig, danach Erweitern auf 100 */
function pctChain(a: number, n: number): string {
  const p = pctOf(a, n);
  const g = gcd(a, n);
  const parts = [`${a}/${n}`];
  if (g > 1 && n / g !== 100) parts.push(`${a / g}/${n / g}`);
  if (n / g !== 100 && n !== 100) parts.push(`${p}/100`);
  parts.push(`${fmt(p)} %`);
  return parts.join(" = ");
}

function vergleichen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ctx = pick(rng, HITS);
    const [n1, n2] = twoNames(rng);
    const r = rng();
    const [x, y] = hitPair(rng, [4, 5, 8, 10, 20, 25], r < 0.5, r > 0.8);
    const better = x.p > y.p ? n1 : x.p < y.p ? n2 : "beide gleich";
    const gx = gcd(x.a, x.t);
    const retryCmp1 = gx > 1
      ? [x.a / gx, x.t / gx].some((v) => sameDigits(v, x.p) || sameDigits(v, y.p))
        ? undefined
        : `Kürze zuerst: ${x.a}/${x.t} = ${x.a / gx}/${x.t / gx}. Dann auf Hundertstel erweitern.`
      : sameDigits(clean(100 / x.t), x.p) || sameDigits(clean(100 / x.t), y.p)
        ? undefined
        : `100 : ${x.t} = ${clean(100 / x.t)}. Mit diesem Faktor erweiterst du den Bruch.`;
    const cmpNote = "Vergleiche die Prozentsätze aus Schritt 1 – die Gesamtzahlen sind verschieden.";
    return {
      context: ctx.key,
      intro: [text(ctx.say(n1, x.a, x.t) + " " + ctx.say(n2, y.a, y.t))],
      steps: [
        stepW(
          `Berechne die ${ctx.what} in Prozent.`,
          [
            text(`${n1}: `, fr(x.a, x.t), " = ", pgap(x.p, [mkr(x.a, "Das ist die Anzahl. Wie viel Prozent sind das?", 1)])),
            text(`${n2}: `, fr(y.a, y.t), " = ", pgap(y.p, [mkr(y.a, "Das ist die Anzahl. Wie viel Prozent sind das?", 2)])),
          ],
          `Für ${n1} gilt ${x.a} von ${x.t}. Mit welcher Zahl bringst du den Bruch auf Hundertstel?`,
          `${x.a}/${x.t} = ${x.p}/100 = ${x.p} % · ${y.a}/${y.t} = ${y.p}/100 = ${y.p} %`,
          [W("Vorgehen", "Schreibe jede Quote als Bruch und bringe ihn auf den Nenner 100 (kürze zuerst, wenn es nötig ist)."), W(n1, `${x.a} von ${x.t}.`, pctChain(x.a, x.t)), W(n2, `${y.a} von ${y.t}.`, pctChain(y.a, y.t))],
          retryCmp1,
        ),
        stepW(
          "Wer war im Verhältnis erfolgreicher?",
          [withOptionNotes({ t: "choice", options: [n1, n2, "beide gleich"], answer: [better === n1 ? 0 : better === n2 ? 1 : 2] }, { [n1]: cmpNote, [n2]: cmpNote, "beide gleich": cmpNote }, 1)],
          `Die Versuchszahlen sind verschieden (${x.t} und ${y.t}). Was musst du deshalb vergleichen?`,
          better === "beide gleich" ? `Beide ${x.p} %: Im Verhältnis waren beide gleich erfolgreich.` : `${Math.max(x.p, y.p)} % > ${Math.min(x.p, y.p)} %: ${better} war erfolgreicher.`,
          [W("Vorgehen", "Vergleiche die Prozentsätze aus Schritt 1, nicht die Anzahlen."), W("Vergleichen", better === "beide gleich" ? "Beide Prozentsätze sind gleich groß." : "Der größere Prozentsatz gehört zur besseren Quote.", better === "beide gleich" ? `${x.p} % = ${y.p} %` : `${Math.max(x.p, y.p)} % > ${Math.min(x.p, y.p)} %`)],
        ),
      ],
    };
  }
  if (level === 2) {
    const item = pick(rng, CLASS_ITEMS);
    const rows = classCounts(rng, 3, rng() < 0.6, item.lo, item.hi);
    const names = sample(rng, CLASSES6, 3).sort();
    const bestIdx = rows.indexOf(rows.reduce((a, b) => (b.p > a.p ? b : a)));
    const g0 = gcd(rows[0].c, rows[0].n);
    const retryCmp2 = g0 > 1
      ? [rows[0].c / g0, rows[0].n / g0].some((v) => rows.some((r) => sameDigits(v, r.p)))
        ? undefined
        : `Kürze zuerst: ${rows[0].c}/${rows[0].n} = ${rows[0].c / g0}/${rows[0].n / g0}. Danach auf Hundertstel erweitern.`
      : rows.some((r) => sameDigits(clean(100 / rows[0].n), r.p))
        ? undefined
        : `100 : ${rows[0].n} = ${clean(100 / rows[0].n)}. Mit diesem Faktor erweiterst du den Bruch.`;
    const cmpNote = "Vergleiche die Prozentsätze aus Schritt 1 – die Klassen sind verschieden groß.";
    return {
      context: item.key,
      intro: [text(`In drei 6. Klassen wurde gezählt, wie viele Kinder ${item.rel}.`)],
      steps: [
        stepW(
          "Berechne für jede Klasse den Anteil in Prozent.",
          [{
            t: "table",
            head: [["Klasse"], ["Kinder insgesamt"], [`davon ${item.row}`], ["Anteil"]],
            rows: rows.map((r, i): Inline[][] => [[names[i]], [String(r.n)], [String(r.c)], [pgap(r.p, [mkr(r.c, "Das ist die Anzahl. Teile durch die Klassengröße.", i + 1)])]]),
          }],
          g0 > 1 ? `Kürze ${rows[0].c}/${rows[0].n} zuerst. Welcher Bruch bleibt?` : `Für die Klasse ${names[0]} gilt ${rows[0].c} von ${rows[0].n}. Mit welcher Zahl bringst du den Bruch auf Hundertstel?`,
          rows.map((r, i) => `${names[i]}: ${r.c}/${r.n} = ${r.p} %`).join(" · "),
          [W("Vorgehen", "Anteil = Anzahl : Klassengröße. Kürze, wenn nötig, zuerst und erweitere dann auf den Nenner 100."), ...rows.map((r, i) => W(names[i], `${r.c} von ${r.n} Kindern.`, pctChain(r.c, r.n)))],
          retryCmp2,
        ),
        stepW(
          "In welcher Klasse ist der Anteil am größten?",
          [withOptionNotes({ t: "choice", options: names, answer: [bestIdx] }, Object.fromEntries(names.map((nm) => [nm, cmpNote])), 1)],
          `Vergleiche die Anteile von ${names[0]}, ${names[1]} und ${names[2]}. Welcher kommt 100 % am nächsten?`,
          `${names[bestIdx]}: ${rows[bestIdx].p} % ist der größte Anteil${rows[bestIdx].c === Math.max(...rows.map((r) => r.c)) ? "." : " – obwohl es dort nicht die meisten Kinder sind."}`,
          [W("Vorgehen", "Vergleiche die Prozentsätze aus Schritt 1, nicht die Anzahlen."), W("Vergleichen", "Der größte Prozentsatz gehört zum größten Anteil.", rows.map((r, i) => `${names[i]}: ${r.p} %`).join(", "))],
        ),
      ],
    };
  }
  // Stufe 3: Behauptung prüfen – absolut und relativ führen zu verschiedenen Antworten
  let name = pick(rng, NAMES6);
  const useClasses = rng() < 0.6;
  let A: string, B: string, pa: number, pb: number, ca: number, cb: number, intro: string, ctxKey: string;
  let claims: { text: string; ok: boolean }[];
  let da: [number, number], db: [number, number];
  if (useClasses) {
    const item = pick(rng, CLASS_ITEMS);
    const rows = classCounts(rng, 2, true, item.lo, item.hi);
    // A = größerer Anteil, B = mehr Kinder
    const [ra, rb] = rows[0].p > rows[1].p ? rows : [rows[1], rows[0]];
    [A, B] = sample(rng, CLASSES6, 2);
    ({ p: pa, c: ca } = ra);
    ({ p: pb, c: cb } = rb);
    da = [ra.c, ra.n];
    db = [rb.c, rb.n];
    intro = `Kinder, die ${item.rel}: in der ${A} ${ra.c} von ${ra.n}, in der ${B} ${rb.c} von ${rb.n}.`;
    ctxKey = item.key;
    claims = [
      { text: `„In der ${B} sind es mehr Kinder. Also ist dort auch der Anteil größer.“`, ok: false },
      { text: `„In der ${A} sind es zwar weniger Kinder, aber der Anteil ist größer.“`, ok: true },
      { text: `„In der ${A} ist der Anteil kleiner, weil es dort weniger Kinder sind.“`, ok: false },
    ];
  } else {
    const ctx = pick(rng, HITS);
    const [x, y] = hitPair(rng, [20, 25, 40, 50], true);
    const [ra, rb] = x.p > y.p ? [x, y] : [y, x];
    [A, B] = twoNames(rng);
    ({ p: pa, a: ca } = ra);
    ({ p: pb, a: cb } = rb);
    da = [ra.a, ra.t];
    db = [rb.a, rb.t];
    intro = ctx.say(A, ra.a, ra.t) + " " + ctx.say(B, rb.a, rb.t);
    ctxKey = ctx.key;
    claims = [
      { text: `„${B} ${hitMore(ctx)}. Also ist ${B} auch im Verhältnis besser.“`, ok: false },
      { text: `„${A} ${hitFewer(ctx)}, ist im Verhältnis aber besser.“`, ok: true },
      { text: `„${A} ist im Verhältnis schlechter, weil ${A} ${hitFewerSub(ctx)}.“`, ok: false },
    ];
  }
  while (name === A || name === B) name = pick(rng, NAMES6);
  const subj = (x: string) => (useClasses ? `die ${x}` : x);
  // ausgeglichen: die Hälfte der Aufgaben zeigt die richtige Behauptung
  const claim = rng() < 0.5 ? claims[1] : pick(rng, [claims[0], claims[2]]);
  const reasonRight = `Weil ${subj(A)} den größeren Anteil hat.`;
  const reasonB = `Weil ${subj(B)} den größeren Anteil hat.`;
  const reasonAbs = "Weil man bei verschiedenen Gesamtzahlen die Anzahlen vergleichen muss.";
  const gd = gcd(da[0], da[1]);
  const retryCmp3 = gd > 1
    ? [da[0] / gd, da[1] / gd].some((v) => sameDigits(v, pa) || sameDigits(v, pb))
      ? undefined
      : `Kürze zuerst: ${da[0]}/${da[1]} = ${da[0] / gd}/${da[1] / gd}. Danach auf Hundertstel erweitern.`
    : sameDigits(clean(100 / da[1]), pa) || sameDigits(clean(100 / da[1]), pb)
      ? undefined
      : `100 : ${da[1]} = ${clean(100 / da[1])}. Mit diesem Faktor erweiterst du den Bruch.`;
  return {
    context: ctxKey,
    intro: [text(intro), text(`${name} sagt: ${claim.text}`)],
    steps: [
      stepW(
        "Berechne beide Anteile in Prozent.",
        [
          text(`${A}: `, pgap(pa, [mkr(ca, "Das ist die Anzahl, nicht der Anteil.", 1)])),
          text(`${B}: `, pgap(pb, [mkr(cb, "Das ist die Anzahl, nicht der Anteil.", 2)])),
        ],
        `Für ${A} gilt ${da[0]} von ${da[1]}. Mit welcher Zahl bringst du den Bruch auf Hundertstel?`,
        `${A}: ${pa} % · ${B}: ${pb} %`,
        [W("Vorgehen", "Anteil = Anzahl : Gesamtzahl. Kürze, wenn nötig, zuerst und erweitere dann auf den Nenner 100."), W(A, `${da[0]} von ${da[1]}.`, pctChain(da[0], da[1])), W(B, `${db[0]} von ${db[1]}.`, pctChain(db[0], db[1]))],
        retryCmp3,
      ),
      stepW(
        `Stimmt die Aussage von ${name}? Wähle auch die passende Begründung.`,
        [
          text(`Die Aussage `, selNotes(["stimmt", "stimmt nicht"], claim.ok ? 0 : 1, { [claim.ok ? "stimmt nicht" : "stimmt"]: "Vergleiche die Aussage mit den beiden Prozentsätzen aus Schritt 1: Was wird darin behauptet, und was zeigen die Anteile?" }, 1), "."),
          withOptionNotes(choice(rng, reasonRight, [reasonB, reasonAbs]), {
            [reasonB]: "Lies die beiden Prozentsätze aus Schritt 1 noch einmal – wer hat den größeren?",
            [reasonAbs]: "Bei verschiedenen Gesamtzahlen vergleicht man Anteile, nicht Anzahlen.",
          }, 2),
        ],
        `Die Gesamtzahlen sind ${da[1]} und ${db[1]}. Welche Angabe entscheidet dann über den größeren Anteil?`,
        `${B}: ${cb} sind mehr, aber nur ${pb} %. ${A}: ${ca}, das sind ${pa} %. Die Aussage ${claim.ok ? "stimmt" : "stimmt nicht"}.`,
        [
          W("Vorgehen", "Prüfe die Behauptung nicht mit den Anzahlen, sondern mit den Prozentsätzen aus Schritt 1."),
          W("Aussage prüfen", `${B} hat mit ${cb} die größere Anzahl, aber nur ${pb} %; ${A} hat ${ca}, das sind ${pa} %. Die Aussage ${claim.ok ? "stimmt" : "stimmt nicht"}.`),
          W("Begründung", `Bei verschiedenen Gesamtzahlen entscheidet der Anteil: ${pa} % > ${pb} %, also hat ${subj(A)} den größeren Anteil.`),
        ],
      ),
    ],
  };
}

// haeufigkeit-veraenderung ----------------------------------------------------

const CHANGE = ["Sie verdoppelt sich.", "Sie halbiert sich.", "Sie verdreifacht sich.", "Sie bleibt gleich."];

interface V1Ctx { key: string; before: (name: string, a: number, n: number) => string; after: (name: string, a: number, n: number) => string; what: string; ask?: string }
const V1: V1Ctx[] = [
  { key: "torwand", before: (x, a, n) => `${x} trifft beim Torwandschießen ${a}-mal bei ${n} Schüssen.`, after: (x, a, n) => `Nach dem Training trifft ${x} ${a}-mal bei ${n} Schüssen.`, what: "Trefferquote" },
  { key: "rad", before: (_, a, n) => `Im März kommen ${a} von ${n} Kindern ${n <= 20 ? "der Theater-AG" : n === 25 ? "der 6a" : "der 6a und 6b"} mit dem Rad.`, after: (_, a, n) => `Im Juni sind es ${a} von ${n} Kindern.`, what: "relative Häufigkeit der Radfahrer" },
  { key: "vokabeln", before: (x, a, n) => `${x} kann ${a} von ${n} neuen Vokabeln.`, after: (x, a, n) => `Eine Woche später kann ${x} ${a} von ${n}.`, what: "relative Häufigkeit der gewussten Vokabeln" },
  { key: "gummi", before: (_, a, n) => `In einer Tüte mit ${n} Gummibärchen sind ${a} rote.`, after: (_, a, n) => `In einer anderen Tüte mit ${n} Gummibärchen sind ${a} rote.`, what: "relative Häufigkeit der roten Gummibärchen", ask: "Wie unterscheidet sich die relative Häufigkeit der roten Gummibärchen in der zweiten Tüte von der in der ersten?" },
  { key: "freiwurf", before: (x, a, n) => `${x} trifft ${a} von ${n} Freiwürfen.`, after: (x, a, n) => `Beim nächsten Training trifft ${x} ${a} von ${n}.`, what: "Trefferquote" },
  { key: "sonne", before: (_, a, n) => `Bei einer Umfrage unter ${n} Kindern der 6c essen ${a} Kinder morgens Obst.`, after: (_, a, n) => `Nach der Projektwoche „Gesundes Frühstück“ sind es ${a} von ${n}.`, what: "relative Häufigkeit" },
];

interface V2Ctx { key: string; start: (n: number, a: number) => string; addOther: (k: number) => string; removeOther: (k: number) => string; addBoth: (k: number, b: number) => string; item: string }
const V2: V2Ctx[] = [
  { key: "lose", start: (n, a) => `In einer Lostrommel sind ${n} Lose, davon ${a} Gewinne.`, addOther: (k) => `Es kommen ${k} Nieten dazu.`, removeOther: (k) => `${k} Nieten werden herausgenommen.`, addBoth: (k, b) => `Es kommen ${k} weitere Lose dazu, davon ${b} Gewinne.`, item: "der Gewinne" },
  { key: "kugeln", start: (n, a) => `In einem Beutel sind ${n} Kugeln, davon ${a} rote.`, addOther: (k) => `Es kommen ${k} blaue Kugeln dazu.`, removeOther: (k) => `${k} blaue Kugeln werden herausgenommen.`, addBoth: (k, b) => `Es kommen ${k} weitere Kugeln dazu, davon ${b} rote.`, item: "der roten Kugeln" },
  { key: "gummi", start: (n, a) => `In einer Schale liegen ${n} Gummibärchen, davon ${a} grüne.`, addOther: (k) => `Lars legt ${k} gelbe Gummibärchen dazu.`, removeOther: (k) => `Lars isst ${k} gelbe Gummibärchen.`, addBoth: (k, b) => `Lars schüttet ${k} weitere Gummibärchen dazu, davon ${b} grüne.`, item: "der grünen Gummibärchen" },
  { key: "karten", start: (n, a) => `Ein Kartenstapel hat ${n} Karten, davon ${a} Joker.`, addOther: (k) => `Es kommen ${k} Karten ohne Joker dazu.`, removeOther: (k) => `${k} Karten ohne Joker werden aussortiert.`, addBoth: (k, b) => `Ein zweiter Stapel mit ${k} Karten, davon ${b} Joker, kommt dazu.`, item: "der Joker" },
  { key: "bonbons", start: (n, a) => `In einer Dose sind ${n} Bonbons, davon ${a} mit Kirschgeschmack.`, addOther: (k) => `Es kommen ${k} Zitronenbonbons dazu.`, removeOther: (k) => `${k} Zitronenbonbons werden gegessen.`, addBoth: (k, b) => `Es kommen ${k} weitere Bonbons dazu, davon ${b} mit Kirschgeschmack.`, item: "der Kirschbonbons" },
  { key: "murmeln", start: (n, a) => `In einem Glas sind ${n} Murmeln, davon ${a} gestreifte.`, addOther: (k) => `Es kommen ${k} einfarbige Murmeln dazu.`, removeOther: (k) => `${k} einfarbige Murmeln werden herausgenommen.`, addBoth: (k, b) => `Es kommen ${k} weitere Murmeln dazu, davon ${b} gestreifte.`, item: "der gestreiften Murmeln" },
];

interface V3Ctx { key: string; start: (x: string, a: number, n: number) => string; more: (x: string, k: number, b: number) => string; what: string; ask?: string }
const times = (b: number) => (b === 1 ? "einmal" : `${b}-mal`);
const V3: V3Ctx[] = [
  { key: "freiwurf", start: (x, a, n) => `${x} hat ${a} von ${n} Freiwürfen getroffen.`, more: (x, k, b) => `${x} wirft noch ${k}-mal und trifft ${b === k ? "jedes Mal" : b === 0 ? "keinmal" : times(b)}.`, what: "Trefferquote" },
  { key: "elfmeter", start: (x, a, n) => `${x} hat im Training ${a} von ${n} Elfmetern verwandelt.`, more: (x, k, b) => `Es kommen ${k} weitere Elfmeter dazu, ${x} verwandelt ${b === k ? "alle" : b === 0 ? "keinen" : b}.`, what: "Trefferquote" },
  { key: "vokabeln", start: (x, a, n) => `${x} kann ${a} von ${n} Vokabeln.`, more: (x, k, b) => `Es kommen ${k} neue Vokabeln dazu, ${x} kann ${b === k ? "alle neuen" : b === 0 ? "keine der neuen" : `${b} der neuen`}.`, what: "relative Häufigkeit der gewussten Vokabeln" },
  { key: "umfrage", start: (_, a, n) => `Von ${n} befragten Kindern fahren ${a} mit dem Rad zur Schule.`, more: (_, k, b) => `Es werden noch ${k} Kinder befragt, ${b === k ? "alle fahren" : b === 0 ? "keins davon fährt" : b === 1 ? "eins davon fährt" : `${b} davon fahren`} mit dem Rad.`, what: "relative Häufigkeit der Radfahrer" },
  { key: "kugeln", start: (_, a, n) => `In einem Beutel sind ${n} Kugeln, davon ${a} rote.`, more: (_, k, b) => `Es kommen ${k} Kugeln dazu, ${b === k ? "alle" : b === 0 ? "keine" : b} davon rot.`, what: "relative Häufigkeit der roten Kugeln" },
];

function veraenderung(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES6);
  if (level === 1) {
    const ctx = pick(rng, V1);
    const f = pick(rng, [2, 2, 0.5, 0.5, 3]);
    const n = pick(rng, [10, 20, 25, 50]);
    const opts = Array.from({ length: n }, (_, i) => i + 1).filter((a) => Number.isInteger(a * f) && a * f < n && a * f >= 1 && (f !== 0.5 || a >= 2));
    const a = pick(rng, opts.filter((v) => v <= n / 2) .length ? opts.filter((v) => v <= n / 2 || f === 0.5) : opts);
    const b = a * f;
    const vFactor1 = 100 / n;
    const vRetry1 = [vFactor1, n, 100].some((x) => sameDigits(x, pctOf(a, n)) || sameDigits(x, pctOf(b, n))) ? undefined : `Der Faktor ist ${vFactor1}, denn ${n} · ${vFactor1} = 100. Rechne damit beide Zeilen aus.`;
    const answer = f === 2 ? 0 : f === 0.5 ? 1 : 2;
    const word = f === 2 ? "verdoppelt" : f === 3 ? "verdreifacht" : "halbiert";
    const same = "Die Gesamtzahl ist gleich geblieben, die Anzahl aber nicht.";
    const cmp = "Vergleiche die absolute Häufigkeit vorher und nachher: Wie oft passt die kleinere Zahl in die größere?";
    return {
      context: ctx.key,
      intro: [text(ctx.before(name, a, n) + " " + ctx.after(name, b, n))],
      steps: [
        stepW(
          ctx.ask ?? `Wie ändert sich die ${ctx.what}?`,
          [withOptionNotes(mixed(rng, CHANGE, answer), { [CHANGE[3]]: same, [CHANGE[0]]: cmp, [CHANGE[1]]: cmp, [CHANGE[2]]: cmp }, 1)],
          `Die Gesamtzahl bleibt ${n}, aber die Anzahl ändert sich von ${a} auf ${b}. Wie wirkt das auf den Anteil?`,
          `${a} → ${b}: Die absolute Häufigkeit ${word} sich bei gleicher Gesamtzahl, also auch die relative Häufigkeit.`,
          [W("Vorgehen", "Die Gesamtzahl ist beide Male gleich. Deshalb genügt es, die absolute Häufigkeit vorher und nachher zu vergleichen."), W("Vergleichen", `Die absolute Häufigkeit ${word} sich bei gleicher Gesamtzahl – also auch die relative Häufigkeit.`, `${a} → ${b}`)],
        ),
        stepW(
          "Berechne die relativen Häufigkeiten in Prozent.",
          [text(ctx.key === "gummi" ? "1. Tüte: " : "vorher: ", fr(a, n), " = ", pgap(pctOf(a, n), [mkr(a, "Das ist die Anzahl. Wie viel Prozent sind das?", 1)])), text(ctx.key === "gummi" ? "2. Tüte: " : "nachher: ", fr(b, n), " = ", pgap(pctOf(b, n), [mkr(b, "Das ist die Anzahl. Wie viel Prozent sind das?", 2)]))],
          `Der Nenner ist ${n}. Wie oft passt ${n} in 100?`,
          `${a}/${n} = ${pctOf(a, n)} % · ${b}/${n} = ${pctOf(b, n)} %`,
          [W("Vorgehen", `Erweitere beide Brüche auf den Nenner 100 (${n} · ${100 / n} = 100).`), W(ctx.key === "gummi" ? "1. Tüte" : "vorher", `${a} von ${n}.`, `${a}/${n} = ${pctOf(a, n)}/100 = ${pctOf(a, n)} %`), W(ctx.key === "gummi" ? "2. Tüte" : "nachher", `${b} von ${n}.`, `${b}/${n} = ${pctOf(b, n)}/100 = ${pctOf(b, n)} %`)],
          vRetry1,
        ),
      ],
    };
  }
  if (level === 2) {
    const ctx = pick(rng, V2);
    const kind = pick(rng, ["double", "half", "both"] as const);
    const n = kind === "half" ? pick(rng, [20, 40, 50]) : pick(rng, [10, 20, 25, 50]);
    const a = randInt(rng, 2, Math.floor(n / 2) - 1);
    const [n2, a2] = kind === "double" ? [2 * n, a] : kind === "half" ? [n / 2, a] : [2 * n, 2 * a];
    const change = kind === "double" ? ctx.addOther(n) : kind === "half" ? ctx.removeOther(n / 2) : ctx.addBoth(n, a);
    const answer = kind === "double" ? 1 : kind === "half" ? 0 : 3;
    const p1 = pctOf(a, n), p2 = pctOf(a2, n2);
    const vFactorA = 100 / n, vFactorB = 100 / n2;
    const vRetry2 = [vFactorA, vFactorB, n, n2, 100].some((x) => sameDigits(x, p1) || sameDigits(x, p2)) ? undefined : `Vorher ist der Faktor 100 : ${n} = ${fmt(clean(vFactorA))}, nachher 100 : ${n2} = ${fmt(clean(vFactorB))}. Erweitere beide Brüche damit.`;
    const wrongNote = kind === "both"
      ? "Es kommen bei beiden Zahlen Teile dazu. Vergleiche die Brüche vorher und nachher."
      : "Nur die Gesamtzahl hat sich geändert, die Anzahl nicht. Wie wirkt sich das auf den Anteil aus?";
    const word = kind === "double" ? "verdoppelt" : "halbiert";
    return {
      context: ctx.key,
      intro: [text((ctx.start(n, a) + " " + change).replace("Lars", name))],
      steps: [
        stepW(
          `Wie ändert sich die relative Häufigkeit ${ctx.item}?`,
          [withOptionNotes(mixed(rng, CHANGE, answer), Object.fromEntries(CHANGE.map((c) => [c, kind === "both" && c === CHANGE[3] ? "" : wrongNote]).filter(([, m]) => m)), 1)],
          `Bisher ${a} von ${n}: Was passiert mit der Gesamtzahl? Und was mit der Anzahl ${ctx.item}?`,
          kind === "both" ? `Beide verdoppeln sich: ${a}/${n} = ${a2}/${n2} – die relative Häufigkeit bleibt gleich.` : `Die absolute Häufigkeit bleibt ${a}, die Gesamtzahl ${word} sich: Die relative Häufigkeit ${kind === "double" ? "halbiert" : "verdoppelt"} sich.`,
          [
            W("Vorgehen", "Vergleiche vorher und nachher: Wie hat sich die Gesamtzahl geändert, wie die absolute Häufigkeit?"),
            kind === "both"
              ? W("Vergleichen", "Anzahl und Gesamtzahl verdoppeln sich beide; der Bruch behält seinen Wert.", `${a}/${n} = ${a2}/${n2}`)
              : W("Vergleichen", `Die absolute Häufigkeit bleibt gleich, die Gesamtzahl ${word} sich. Dann ${kind === "double" ? "halbiert" : "verdoppelt"} sich der Anteil.`, `${a}/${n} → ${a2}/${n2}`),
          ],
        ),
        stepW(
          "Berechne die relativen Häufigkeiten in Prozent.",
          [text("vorher: ", fr(a, n), " = ", pgap(p1, [], true)), text("nachher: ", fr(a2, n2), " = ", pgap(p2, [mkr(p1, "Die Gesamtzahl hat sich geändert.", 2)], true))],
          `Vorher ${a} von ${n}, nachher ${a2} von ${n2}. Auf welchen Nenner bringst du beide Brüche?`,
          `${a}/${n} = ${pc(p1)} · ${a2}/${n2} = ${pc(p2)}`,
          [W("Vorgehen", "Erweitere oder kürze beide Brüche auf den Nenner 100."), W("vorher", `${a} von ${n}.`, `${a}/${n} = ${pc(p1)}`), W("nachher", `${a2} von ${n2}.`, `${a2}/${n2} = ${pc(p2)}`)],
          vRetry2,
        ),
      ],
    };
  }
  // Stufe 3: Gesamtzahl und absolute Häufigkeit steigen – steigt, sinkt oder bleibt gleich (je etwa ein Drittel)
  const ctx = pick(rng, V3);
  const target = pick(rng, [0, 1, 2]);
  for (;;) {
    const n = pick(rng, [10, 20, 25]);
    const n2 = pick(rng, [20, 25, 40, 50].filter((v) => v > n && v - n <= 15));
    const k = n2 - n;
    const a = randInt(rng, 2, n - 2);
    let b: number;
    if (target === 2) b = (k * a) / n;
    else if (rng() < 0.5) b = target === 0 ? k : 0;
    else b = randInt(rng, 1, k - 1);
    if (!Number.isInteger(b)) continue;
    const p1 = pctOf(a, n), p2 = pctOf(a + b, n2);
    const trend = p2 > p1 ? 0 : p2 < p1 ? 1 : 2;
    if (trend !== target || (target === 2 && (b === 0 || b === k))) continue;
    const TRENDS = ["Sie steigt.", "Sie sinkt.", "Sie bleibt gleich."];
    const generic = `Vergleiche den Anteil bei den neu Dazugekommenen (${b} von ${k}) mit dem bisherigen Anteil (${a} von ${n}).`;
    const sameNote = b === k ? "Anzahl und Gesamtzahl steigen um dieselbe Zahl – der Anteil bleibt dabei nicht automatisch gleich." : generic;
    const verdict = trend === 0 ? "größer als vorher" : trend === 1 ? "kleiner als vorher" : "genauso groß wie vorher";
    return {
      context: ctx.key,
      intro: [text(ctx.start(name, a, n) + " " + ctx.more(name, k, b))],
      steps: [
        stepW(
          ctx.ask ?? `Wie ändert sich die ${ctx.what}?`,
          [withOptionNotes(mixed(rng, TRENDS, trend), { [TRENDS[0]]: generic, [TRENDS[1]]: generic, [TRENDS[2]]: sameNote }, 1)],
          `Bisher ${a} von ${n}, neu ${b} von ${k}. Welcher der beiden Anteile ist größer?`,
          `Bei den neu dazugekommenen ist der Anteil ${verdict}` + (b === k ? " – obwohl Anzahl und Gesamtzahl um dieselbe Zahl steigen, bleibt der Anteil nicht gleich." : "."),
          [
            W("Vorgehen", "Die neu dazugekommenen sind ein eigener Teil. Ist ihr Anteil größer, kleiner oder genauso groß wie der bisherige Anteil, so verändert sich auch der Gesamtanteil in diese Richtung."),
            W("Vergleichen", `Bisher ${a} von ${n}, neu ${b} von ${k}: Bei den neuen ist der Anteil ${verdict}.` + (b === k ? " Dass Anzahl und Gesamtzahl um dieselbe Zahl wachsen, heißt nicht, dass der Anteil gleich bleibt." : "")),
          ],
        ),
        stepW(
          "Berechne die neue relative Häufigkeit in Prozent.",
          [text("nachher: ", fr(ng(a + b, { width: 3, mistakes: b ? [mkr(a, "Die neuen zählen auch mit.", 1)] : [] }), ng(n2, { width: 3, mistakes: [mkr(n, "Die Gesamtzahl ist gewachsen.", 2)] })), " = ", pgap(p2, trend === 2 ? [] : [mkr(p1, "Das ist der alte Anteil.", 3)], true))],
          `Bisher ${a} von ${n}, dazu kommen ${b} von ${k}. Welche neue Anzahl und welche neue Gesamtzahl trägst du ein?`,
          `$\\displaystyle \\frac{${a} + ${b}}{${n} + ${k}} = \\frac{${a + b}}{${n2}}$ = ${pc(p2)}`,
          [
            W("Vorgehen", "Zähle die neuen zur Anzahl und zur Gesamtzahl dazu und berechne dann den Anteil."),
            W("Anzahl", "Die neuen zählen zur Anzahl.", `${a} + ${b} = ${a + b}`),
            W("Gesamtzahl", "Die neuen zählen auch zur Gesamtzahl.", `${n} + ${k} = ${n2}`),
            W("Prozent", "Bruch auf den Nenner 100 bringen.", `${a + b}/${n2} = ${pc(p2)}`),
          ],
        ),
      ],
    };
  }
}

// haeufigkeit-fehler ------------------------------------------------------------

const ERR_OPTIONS = [
  "Die Rechnung ist richtig.",
  "Die Gesamtzahl wurde durch die absolute Häufigkeit geteilt – richtig ist es andersherum.",
  "Die Dezimalzahl wurde nicht in Prozent umgewandelt.",
  "Die absolute Häufigkeit wurde als Prozentsatz genommen.",
];

interface Phrase { w: string; p: number; plural: boolean; wrong: number; num: number; den: number }
const PHRASES: Phrase[] = [
  { w: "Jedes zweite Kind", p: 50, plural: false, wrong: 2, num: 1, den: 2 },
  { w: "Jedes vierte Kind", p: 25, plural: false, wrong: 4, num: 1, den: 4 },
  { w: "Jedes fünfte Kind", p: 20, plural: false, wrong: 5, num: 1, den: 5 },
  { w: "Jedes zehnte Kind", p: 10, plural: false, wrong: 1, num: 1, den: 10 },
  { w: "Jedes zwanzigste Kind", p: 5, plural: false, wrong: 20, num: 1, den: 20 },
  { w: "Jedes achte Kind", p: 12.5, plural: false, wrong: 8, num: 1, den: 8 },
  { w: "Drei von vier Kindern", p: 75, plural: true, wrong: 30, num: 3, den: 4 },
  { w: "Zwei von fünf Kindern", p: 40, plural: true, wrong: 20, num: 2, den: 5 },
  { w: "Neun von zehn Kindern", p: 90, plural: true, wrong: 9, num: 9, den: 10 },
  { w: "Drei von zehn Kindern", p: 30, plural: true, wrong: 3, num: 3, den: 10 },
];
/** Tätigkeit (Einzahl, Mehrzahl) mit plausiblem Anteilsbereich in Prozent */
const ACTS: [string, string, number, number][] = [
  ["hat ein Haustier", "haben ein Haustier", 25, 75],
  ["fährt mit dem Rad zur Schule", "fahren mit dem Rad zur Schule", 10, 50],
  ["spielt ein Instrument", "spielen ein Instrument", 10, 50],
  ["ist in einem Sportverein", "sind in einem Sportverein", 25, 90],
  ["trägt eine Brille", "tragen eine Brille", 10, 30],
  ["liest jeden Tag", "lesen jeden Tag", 10, 50],
  ["spielt Schach", "spielen Schach", 4, 20],
  ["war schon einmal am Meer", "waren schon einmal am Meer", 50, 90],
  ["kommt mit dem Bus zur Schule", "kommen mit dem Bus zur Schule", 10, 50],
  ["ist Linkshänder", "sind Linkshänder", 5, 12],
];

function fehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES6);
  if (level === 1) {
    const kind = pick(rng, ["rev", "hundred", "abs", "ok", "ok"] as const);
    let n = 20, a = 4;
    for (let guard = 0; guard < 200; guard++) {
      n = pick(rng, [20, 25, 40, 50]);
      a = randInt(rng, 2, Math.floor(n / 2));
      if (!Number.isInteger(pctOf(a, n)) || a === pctOf(a, n)) continue;
      if (kind === "rev" && ((n * 100) % a !== 0 || n === 10 * a || (n % a === 0 && rng() < 0.5))) continue;
      break;
    }
    const p = pctOf(a, n);
    const survey = pick(rng, SURVEYS.filter(noDice));
    const label = pick(rng, survey.labels);
    const calc = kind === "rev" ? `${n} : ${a} = ${fmt(clean(n / a))}, also ${fmt(clean(n / a))} %`
      : kind === "hundred" ? `${a} : ${n} = ${fmt(clean(a / n))}, also ${fmt(clean(a / n))} %`
        : kind === "abs" ? `Es sind ${a} Kinder, also ${a} %`
          : `${a} : ${n} = ${fmt(clean(a / n))} = ${p} %`;
    const answer = { ok: 0, rev: 1, hundred: 2, abs: 3 }[kind];
    const verdict = {
      ok: "Die Rechnung ist richtig: erst die absolute Häufigkeit durch die Gesamtzahl teilen, dann in Prozent umschreiben.",
      rev: "Die Zahlen sind beim Teilen vertauscht: Geteilt wird die absolute Häufigkeit durch die Gesamtzahl, nicht umgekehrt.",
      hundred: "Das Ergebnis des Teilens ist nur die Dezimalzahl. Für Prozent fehlt noch ein Schritt, bevor das Prozentzeichen stehen darf.",
      abs: "Die absolute Häufigkeit ist die Anzahl der Kinder und noch kein Prozentsatz. Erst durch die Gesamtzahl wird daraus ein Anteil.",
    }[kind];
    const notes: Record<string, string> = {
      [ERR_OPTIONS[0]]: `Rechne selbst nach: absolute Häufigkeit : Gesamtzahl – und dann in Prozent umschreiben. Kommt dasselbe heraus wie bei ${name}?`,
      [ERR_OPTIONS[1]]: `Prüfe in ${gen(name)} Rechnung: Welche Zahl wird durch welche geteilt – die absolute Häufigkeit durch die Gesamtzahl oder umgekehrt?`,
      [ERR_OPTIONS[2]]: `Prüfe, ob ${gen(name)} Ergebnis nur eine Dezimalzahl mit angehängtem Prozentzeichen ist.`,
      [ERR_OPTIONS[3]]: `Prüfe: Kann die Anzahl der Kinder schon der Prozentsatz sein? Ein Anteil braucht die Gesamtzahl.`,
    };
    return {
      context: survey.key,
      intro: [text(`Umfrage „${survey.topic}“: ${a} von ${n} Kindern haben „${label}“ gewählt. ${name} berechnet die relative Häufigkeit in Prozent:`), text(calc)],
      steps: [
        stepW(
          `Prüfe die Rechnung von ${name}.`,
          [withOptionNotes(mixed(rng, ERR_OPTIONS, answer), notes, 1)],
          `Prüfe zuerst: Welche der beiden Zahlen ${a} und ${n} ist die Gesamtzahl?`,
          verdict,
          [W("Vorgehen", "Relative Häufigkeit = absolute Häufigkeit : Gesamtzahl. Danach mal 100 für Prozent."), W("Prüfung", verdict)],
        ),
        stepW(
          "Gib die relative Häufigkeit richtig in Prozent an.",
          [text(`„${label}“: `, pgap(p, [...((n * 100) % a === 0 ? [mkr(clean(n / a), "Das ist Gesamtzahl : absolute Häufigkeit – andersherum!", 1)] : []), mkr(a, "Das ist die absolute Häufigkeit.", 1), mkr(clean(a / n), "Das ist die Dezimalzahl – sie ist noch nicht in Prozent umgerechnet.", 1)], true))],
          `${a} von ${n} Kindern: Wie viele Hundertstel sind das?`,
          `${a}/${n} = ${p}/100 = ${p} %`,
          [W("Vorgehen", `Rechne ${a} : ${n} oder erweitere ${a}/${n} auf den Nenner 100.`), W("Rechnung", `${a} von ${n} Kindern.`, `${a}/${n} = ${p}/100 = ${p} %`)],
          `Teile zuerst: ${a} : ${n} = ${fmt(clean(a / n))}. Das ist die Dezimalzahl, daraus machst du Prozent.`,
        ),
      ],
    };
  }
  if (level === 2) {
    const n = pick(rng, [20, 25, 50]);
    const { survey, title } = setup(rng, n, noDice);
    const k = fullSet(survey, randInt(rng, 4, Math.min(5, survey.labels.length)));
    const labels = surveyLabels(rng, survey, k);
    const counts = composition(rng, n, k, 2, Math.ceil(n * 0.45));
    const ps = counts.map((c) => pctOf(c, n));
    const shown = [...ps];
    const r = randInt(rng, 0, k - 1);
    const options: { v: number; why: string }[] = [];
    if (counts[r] !== ps[r]) options.push({ v: counts[r], why: "Dort steht die absolute Häufigkeit statt des Prozentsatzes." });
    const sw = Number(String(ps[r]).split("").reverse().join(""));
    if (ps[r] >= 10 && sw !== ps[r] && ps[r] % 10 !== 0) options.push({ v: sw, why: "Dort sind zwei Ziffern vertauscht." });
    options.push({ v: ps[r] + 10, why: "Dort wurde falsch gerechnet." });
    if (ps[r] > 10) options.push({ v: ps[r] - 10, why: "Dort wurde falsch gerechnet." });
    const wrong = pick(rng, options);
    shown[r] = wrong.v;
    const total = sum(shown);
    const rowNote = `Rechne für diese Zeile absolute Häufigkeit : ${n} nach – stimmt die Prozentangabe?`;
    return {
      context: survey.key,
      intro: [text(`${name} hat die Umfrage „${title}“ (${n} Kinder) ausgewertet:`), {
        t: "table", head: [[survey.head], ["absolute Häufigkeit"], ["relative Häufigkeit"]], rows: labels.map((label, i) => [[label], [String(counts[i])], [pc(shown[i])]]),
      }],
      steps: [
        stepW(
          "Addiere alle Prozentangaben.",
          [text("Summe: ", pgap(total, [mkr(100, "So sollte es sein – rechne die Angaben aus der Tabelle wirklich zusammen.", 1)]))],
          `Addiere zuerst zwei Angaben, zum Beispiel ${shown[0]} % und ${shown[1]} %. Was ergibt das?`,
          `${shown.join(" + ")} = ${total} – das ist nicht 100 %, also ist eine Angabe falsch.`,
          [W("Vorgehen", "Alle relativen Häufigkeiten zusammen müssten 100 % ergeben."), W("Addieren", "Die Prozentangaben aus der Tabelle zusammenzählen.", `${shown.join(" + ")} = ${total}`)],
          `Addiere zuerst ${shown[0]} % + ${shown[1]} % = ${shown[0] + shown[1]} %. Die weiteren Angaben kommen danach dazu.`,
        ),
        stepW(
          "Welche Angabe ist falsch? Berichtige sie.",
          [withOptionNotes(choice(rng, labels[r], labels, labels.length), Object.fromEntries(labels.map((l) => [l, rowNote])), 1), text("Richtig ist: ", pgap(ps[r], [mkr(wrong.v, "Das ist die falsche Angabe aus der Tabelle.", 2)]))],
          `Gehe die Zeilen der Reihe nach durch. Wie viel Prozent sind ${counts[1]} von ${n}?`,
          `${labels[r]}: ${counts[r]}/${n} = ${ps[r]} %, nicht ${wrong.v} %. ${wrong.why}`,
          [
            W("Vorgehen", `Rechne für jede Zeile absolute Häufigkeit : ${n} nach und vergleiche mit der Tabelle.`),
            W("Falsche Zeile", `Bei „${labels[r]}“ stimmt die Angabe ${wrong.v} % nicht. ${wrong.why}`),
            W("Berichtigen", `${counts[r]} von ${n} Kindern.`, `${counts[r]}/${n} = ${ps[r]}/100 = ${ps[r]} %`),
          ],
          `Für „${labels[(r + 1) % k]}“ stimmt die Angabe: ${counts[(r + 1) % k]} : ${n} · 100 = ${ps[(r + 1) % k]} %. Prüfe so auch die anderen Zeilen.`,
        ),
      ],
    };
  }
  // Stufe 3: „jedes fünfte“ ≠ 5 %
  let chosen: Phrase[], acts: [string, string, number, number][];
  for (;;) {
    chosen = sample(rng, PHRASES, 4);
    const pool = shuffle(rng, ACTS);
    acts = [];
    for (const ph of chosen) {
      const act = pool.find((x) => !acts.includes(x) && ph.p >= x[2] && ph.p <= x[3]);
      if (act) acts.push(act);
    }
    if (acts.length === 4) break;
  }
  let truth = chosen.map(() => rng() < 0.5);
  if (truth.every(Boolean)) truth[randInt(rng, 0, 3)] = false;
  if (!truth.some(Boolean)) truth[randInt(rng, 0, 3)] = true;
  const statements = chosen.map((ph, i) => `${ph.w} ${ph.plural ? acts[i][1] : acts[i][0]} – das sind ${fmt(truth[i] ? ph.p : ph.wrong)} %.`);
  const falseIdx = truth.map((t, i) => (t ? -1 : i)).filter((i) => i >= 0);
  const fix = pick(rng, falseIdx);
  const ph = chosen[fix];
  const fracOf = (c: Phrase) => `${c.num}/${c.den}`;
  const chainOf = (c: Phrase) => (100 % c.den === 0 ? `${fracOf(c)} = ${fmt(c.p)}/100 = ${fmt(c.p)} %` : `${fracOf(c)} = ${fmt(c.p / 100)} = ${fmt(c.p)} %`);
  const notes: Record<string, OptionNote> = {};
  chosen.forEach((c, i) => {
    if (!truth[i]) notes[statements[i]] = { message: `Schreibe „${c.w}“ als Bruch und rechne den Bruch in Prozent um – passt das zur genannten Zahl?`, why: `„${c.w}“ heißt ${fracOf(c)}; das passt nicht zur genannten Prozentzahl.`, next: `Vergleiche ${fracOf(c)} mit der genannten Prozentzahl.`, tag: "Prozentzahl passt nicht", row: i + 1 };
    else notes[statements[i]] = { message: "Diese Aussage stimmt.", why: `„${c.w}“ heißt ${fracOf(c)}; dazu passt die genannte Prozentzahl.`, next: `Rechne „${c.w}“ noch einmal als Bruch in Prozent um.`, tag: "Auswahl unvollständig" };
  });
  return {
    context: "zeitung",
    intro: [text(`In der Schülerzeitung stehen Ergebnisse einer Umfrage:`)],
    steps: [
      stepW(
        "Welche Aussagen stimmen?",
        [withOptionNotes(multiChoice(rng, statements.filter((_, i) => truth[i]), statements.filter((_, i) => !truth[i])), notes)],
        `„${chosen[0].w}“ heißt ${fracOf(chosen[0])}. Wie viel Prozent sind das?`,
        chosen.map((c, i) => (truth[i] ? `${c.w}: ${pc(c.p)} – stimmt` : `${c.w}: passt nicht zur genannten Prozentzahl`)).join(" · "),
        [
          W("Vorgehen", "Schreibe jede Redewendung als Bruch und rechne den Bruch in Prozent um."),
          ...chosen.map((c, i) => (truth[i]
            ? W(c.w, `Der Bruch ${fracOf(c)} passt zur genannten Prozentzahl.`, chainOf(c))
            : W(c.w, `Der Bruch ${fracOf(c)} passt nicht zur genannten Prozentzahl. Wie viel Prozent es wirklich sind, klärt Schritt 2.`, fracOf(c)))),
        ],
      ),
      stepW(
        "Berichtige diese Angabe:",
        [text(`${ph.w} ${ph.plural ? acts[fix][1] : acts[fix][0]}: `, pgap(ph.p, [mkr(ph.wrong, `„${ph.w}“ heißt nicht ${ph.wrong} %. Schreib den Anteil als Bruch und erweitere auf Hundertstel.`, 1)], true))],
        `„${ph.w}“ heißt ${fracOf(ph)}. Mit welcher Zahl erweiterst du auf 100?`,
        `${ph.w}: ${pc(ph.p)}`,
        [W("Vorgehen", "Schreibe den Anteil zuerst als Bruch und erweitere dann auf Hundertstel."), W("Umrechnen", `„${ph.w}“ heißt ${fracOf(ph)}.`, chainOf(ph))],
      ),
    ],
  };
}

// ===========================================================================
// 7.2 Diagramme
// ===========================================================================

type PieNode = Extract<Content, { t: "pie" }>;
const pie = (title: string | undefined, labels: string[], values: number[], extra: Partial<PieNode> = {}): Content =>
  ({ t: "pie", ...(title ? { title } : {}), labels, values, ...extra });

/** Anteile in Viertel- bzw. Drittel-Einheiten für leichtes Ablesen */
const QUARTER_SETS = [[2, 1, 1], [1, 2, 1], [1, 1, 2], [3, 1], [1, 3]];
const THIRD_SETS = [[2, 1], [1, 2]];

function shareWord(u: number, of: number): string {
  if (of === 3) return u === 1 ? "ein Drittel" : "zwei Drittel";
  return u === 2 ? "die Hälfte" : u === 1 ? "ein Viertel" : "drei Viertel";
}

// kreisdiagramm-anteile-ablesen ------------------------------------------------

function anteileAblesen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const thirds = rng() < 0.3;
    const units = pick(rng, thirds ? THIRD_SETS : QUARTER_SETS);
    const of = thirds ? 3 : 4;
    const survey = pick(rng, SURVEYS.filter((s) => noDice(s) && s.labels.length >= units.length));
    const group = groupOf(rng, 25);
    const labels = surveyLabels(rng, survey, units.length);
    const lines = labels.map((label, i) => {
      const u = units[i];
      if (thirds) {
        const p = u === 1 ? 33 : 67;
        return text(`${label}: `, ng(p, { unit: "%", width: 4, decimal: true, mistakes: [
          ...(u === 1
            ? [mkr(30, "Ein Drittel: Teile 100 % durch 3 – das Ergebnis ist etwas größer.", i + 1), mkr(3, "Ein Drittel ist nicht 3 %: Teile 100 % durch 3.", i + 1)]
            : [mkr(60, "Zwei Drittel sind zweimal ein Drittel – rechne genauer.", i + 1)]),
          ...unroundedRemarks(u === 1 ? 100 / 3 : 200 / 3, 0, "Richtig gerechnet – runde noch auf ganze Prozent."),
        ] }));
      }
      const p = u * 25;
      return text(`${label}: `, pgap(p, [
        mkr(u === 1 ? 4 : u === 2 ? 2 : 3, u === 2 ? "Die Hälfte: Teile 100 % durch 2." : u === 1 ? "Ein Viertel: Teile 100 % durch 4." : "Drei Viertel: Nimm dreimal ein Viertel.", i + 1),
        mkr(u === 1 ? 50 : u === 2 ? 25 : 50, "Schau genau hin: Ist der Teil eine Hälfte, ein Viertel oder drei Viertel?", i + 1),
      ]));
    });
    const wl = labels.map((label, i) => {
      const u = units[i];
      if (thirds) return W(label, u === 1 ? "Der Teil ist ein Drittel des Kreises: 100 % durch 3, auf ganze Prozent gerundet." : "Der Teil sind zwei Drittel: zweimal ein Drittel, auf ganze Prozent gerundet.", u === 1 ? "100 % : 3 ≈ 33 %" : "2 · 33,3 % ≈ 67 %");
      return W(label, `Der Teil ist ${shareWord(u, of)} des Kreises.`, u === 2 ? "100 % : 2 = 50 %" : u === 1 ? "100 % : 4 = 25 %" : "3 · 25 % = 75 %");
    });
    return {
      context: survey.key,
      intro: [pie(surveyTitle(survey, group), labels, units)],
      steps: [stepW(
        thirds ? "Lies die Anteile in Prozent ab. Runde auf ganze Prozent." : "Lies die Anteile in Prozent ab.",
        lines,
        `Der Kreis ist in ${of} gleich große Teile geteilt. Wie viel Prozent hat ein Teil?`,
        labels.map((label, i) => `${label}: ${shareWord(units[i], of)} ${thirds ? (units[i] === 1 ? "≈ 33 %" : "≈ 67 %") : "= " + pc(units[i] * 25)}`).join(" · "),
        [W("Vorgehen", thirds ? "Der kleine Teil passt dreimal in den Kreis: Er ist ein Drittel. Teile 100 % durch 3." : "Ein Halbkreis sind 50 %, ein Viertelkreis 25 %. Erkenne, welcher Bruchteil des Kreises jeder Teil ist."), ...wl],
      )],
    };
  }
  const d = level === 2 ? pick(rng, [10, 10, 20]) : pick(rng, [8, 8, 16]);
  const k = randInt(rng, 3, 4);
  let units: number[];
  do units = composition(rng, d, k, d >= 16 ? 2 : 1, d);
  while (new Set(units).size < 2 || (level === 3 && !units.some((u) => u % 2 === 1)));
  const survey = pick(rng, SURVEYS.filter((s) => noDice(s) && s.labels.length >= k));
  const labels = surveyLabels(rng, survey, k);
  const title = surveyTitle(survey, groupOf(rng, 25));
  const per = 100 / d;
  return {
    context: survey.key,
    intro: [text(`Die gestrichelten Linien teilen den Kreis in ${d} gleich große Teile.`), pie(title, labels, units, { guides: d })],
    steps: [stepW(
      level === 3 ? "Lies die Anteile genau in Prozent ab." : "Lies die Anteile in Prozent ab.",
      labels.map((label, i) => text(`${label}: `, pgap(clean(units[i] * per), [
        mkr(units[i], "Das ist die Anzahl der Hilfsteile. Wie viel Prozent ist ein Hilfsteil?", i + 1),
        ...(d === 20 ? [mkr(units[i] * 10, "Zähle die Hilfsteile des ganzen Kreises: Wie viel Prozent ist dann ein Hilfsteil?", i + 1)] : []),
        ...(d === 16 ? [mkr(clean(units[i] * 12.5), "Zähle die Hilfsteile des ganzen Kreises: Wie viel Prozent ist dann ein Hilfsteil?", i + 1)] : []),
        ...roundedRemarks(clean(units[i] * per)),
      ], level === 3))),
      `„${labels[0]}“ belegt ${units[0]} der ${d} gleich großen Teile. Wie viel Prozent ist ein Teil?`,
      labels.map((label, i) => `${label}: ${units[i]} · ${pc(per)} = ${pc(units[i] * per)}`).join(" · "),
      [
        W("Vorgehen", `Der Kreis hat ${d} gleich große Hilfsteile; ein Hilfsteil ist ${pc(per)}. Zähle für jeden Sektor die Hilfsteile und multipliziere.`, `100 % : ${d} = ${pc(per)}`),
        ...labels.map((label, i) => W(label, `Der Sektor umfasst ${units[i]} ${units[i] === 1 ? "Hilfsteil" : "Hilfsteile"}.`, `${units[i]} · ${pc(per)} = ${pc(units[i] * per)}`)),
      ],
    )],
  };
}

// kreisdiagramm-winkel-prozent --------------------------------------------------

function winkelProzent(level: Level, rng: Rng): Draft {
  const degMistakes = (p: number, row: number) => [mkr(p, "Prozent sind keine Grad: Rechne erst aus, wie viel Grad zu 1 % gehören.", row), mkr(clean(p * 3), "1 % entspricht etwas mehr als 3°: Rechne genauer.", row)];
  const pctMistakes = (a: number, row: number) => [mkr(a, "Grad sind keine Prozent: Rechne erst aus, wie viel Grad zu 1 % gehören, und teile dann durch diese Zahl.", row), mkr(clean(a / 360), "Das ist der Anteil als Dezimalzahl – er ist noch nicht in Prozent umgerechnet.", row)];
  const toDeg = (p: number) => `${fmt(p)} · 3,6° = ${dg(p * 3.6)}`;
  const toPct = (a: number) => `${fmt(a)} : 3,6 = ${fmt(clean(a / 3.6))}, also ${pc(a / 3.6)}`;
  const RULE = "Der ganze Kreis sind 100 % und 360°: 1 % entspricht 3,6°. Von Prozent zu Grad: mal 3,6. Von Grad zu Prozent: durch 3,6.";
  if (level === 1) {
    const ps = shuffle(rng, sample(rng, [1, 5, 10, 20, 25, 50, 75, 100], 5));
    let hideDeg = ps.map((p) => p !== 100 && rng() < 0.5);
    if (hideDeg.every(Boolean)) hideDeg[0] = false;
    if (!hideDeg.some(Boolean)) hideDeg[ps.findIndex((p) => p !== 100)] = true;
    const hid = ps.findIndex((_, i) => hideDeg[i]);
    return {
      steps: [stepW(
        "Ergänze die Tabelle: Anteil am Kreis und Mittelpunktswinkel.",
        [{
          t: "table",
          head: [["Anteil"], ["Winkel"]],
          rows: ps.map((p, i): Inline[][] => {
            const a = clean(p * 3.6);
            return hideDeg[i]
              ? [[pc(p)], [ng(a, { unit: "°", width: 4, decimal: true, mistakes: degMistakes(p, i + 1) })]]
              : [[ng(p, { unit: "%", width: 4, decimal: true, mistakes: pctMistakes(a, i + 1) })], [dg(a)]];
          }),
        }],
        `Für ${pc(ps[hid])} fehlt der Winkel. Wie viel Grad gehört zu einem Hundertstel?`,
        ps.map((p) => `${pc(p)} ≙ ${dg(p * 3.6)}`).join(" · "),
        [W("Vorgehen", RULE), ...ps.map((p, i) => (hideDeg[i] ? W(pc(p), "Von Prozent zu Grad: mal 3,6.", toDeg(p)) : W(dg(p * 3.6), "Von Grad zu Prozent: durch 3,6.", toPct(p * 3.6))))],
      ),
      stepW(
        "Kann ein Sektor in einem Kreisdiagramm 400° haben?",
        [withOptionNotes(choice(rng, "Nein – der ganze Kreis misst 360°.", ["Ja – bei einem Anteil über 100 %.", "Nein – ein Sektor misst höchstens 180°."]), {
          "Ja – bei einem Anteil über 100 %.": "Mehr als der ganze Kreis geht nicht: Kein Anteil ist größer als 100 %.",
          "Nein – ein Sektor misst höchstens 180°.": "Ein Sektor darf bis zu 360° groß sein – dann ist er der ganze Kreis.",
        }, 1)],
        "Ein Sektor ist ein Teil des Kreises. Kann ein Anteil größer als 100 % sein?",
        "Nein – der ganze Kreis misst 360°. Kein Sektor kann größer sein.",
        [W("Vorgehen", "Der ganze Kreis entspricht 100 % und misst 360°."), W("Prüfen", "Ein Sektor ist ein Teil des Kreises und kann höchstens 360° groß sein.", "0° < Winkel ≤ 360°")],
      )],
    };
  }
  if (level === 2) {
    const angles = sample(rng, Array.from({ length: 19 }, (_, i) => (i + 1) * 18).filter((a) => ![90, 180, 270].includes(a)), 3);
    return {
      steps: [stepW(
        "Rechne die Mittelpunktswinkel in Prozent um.",
        angles.map((a, i) => text(`${a}° ≙ `, ng(a / 3.6, { unit: "%", width: 4, decimal: true, mistakes: pctMistakes(a, i + 1) }))),
        `Der erste Winkel ist ${angles[0]}°. Wie viel Grad sind 1 %, wie viel sind 10 %?`,
        angles.map((a) => toPct(a)).join(" · "),
        [W("Vorgehen", RULE), ...angles.map((a) => W(dg(a), "Von Grad zu Prozent: durch 3,6.", toPct(a)))],
        "1 % entspricht 3,6°, denn 360° : 100 = 3,6°. Teile jeden Winkel durch 3,6.",
      )],
    };
  }
  const forward = sample(rng, [12.5, 15, 2.5, 7.5, 35, 12, 8, 45, 62.5, 37.5, 22.5, 17.5, 4, 6, 14, 1.5, 32, 65, 85, 42.5], 2);
  const back = pick(rng, [9, 27, 45, 63, 81, 99, 117, 135, 153, 171, 207, 225, 243, 261, 279, 297, 315]);
  const lines = shuffle(rng, [
    ...forward.map((p) => ({ mk: (row: number) => text(`${pc(p)} ≙ `, ng(p * 3.6, { unit: "°", width: 5, decimal: true, mistakes: degMistakes(p, row) })), ex: toDeg(p), t: "Von Prozent zu Grad: mal 3,6.", title: pc(p) })),
    { mk: (row: number) => text(`${back}° ≙ `, ng(back / 3.6, { unit: "%", width: 5, decimal: true, mistakes: pctMistakes(back, row) })), ex: toPct(back), t: "Von Grad zu Prozent: durch 3,6.", title: dg(back) },
  ]);
  return {
    steps: [stepW(
      "Rechne um.",
      lines.map((l, i) => l.mk(i + 1)),
      `Der Winkel ${back}° ist angegeben. Wie viel Grad gehören zu 1 %?`,
      lines.map((l) => l.ex).join(" · "),
      [W("Vorgehen", RULE), ...lines.map((l) => W(l.title, l.t, l.ex))],
      "1 % sind 3,6°, denn 360° : 100 = 3,6°. Rechne damit in beide Richtungen um.",
    )],
  };
}

// kreisdiagramm-winkel-berechnen --------------------------------------------------

const WETTER: Survey = { key: "wetter", topic: "Wetter im Juni", head: "Wetter", labels: ["sonnig", "wechselhaft", "bewölkt", "Regen"], unit: "Tage", group: false };

function angleRows(labels: string[], counts: number[], per: number, n: number, each = "Kind"): Inline[][][] {
  return [
    ...labels.map((label, i): Inline[][] => [[label], [String(counts[i])], [ng(counts[i] * per, {
      unit: "°", width: 4,
      mistakes: [
        ...(per !== 1 ? [mkr(counts[i], `Die Anzahl ist noch nicht der Winkel: Rechne erst aus, wie viel Grad zu einem ${each} gehören.`, i + 1)] : []),
        ...(Number.isInteger(pctOf(counts[i], n)) ? [mkr(pctOf(counts[i], n), "Das ist der Anteil in Prozent. Gesucht ist der Winkel.", i + 1)] : []),
      ],
    })]]),
    [[{ bold: "Summe" }], [String(n)], ["360°"]],
  ];
}

/** Lösungsweg zur Winkeltabelle: je Zeile Anzahl mal Winkel pro Einheit, dann die Summenkontrolle */
function angleWorked(labels: string[], counts: number[], per: number, n: number, lead: WorkedLine): WorkedLine[] {
  return [
    lead,
    ...labels.map((label, i) => W(label, `${counts[i]} von ${n}: ${counts[i]}-mal so viel Winkel wie für eines.`, `${counts[i]} · ${per}° = ${counts[i] * per}°`)),
    W("Kontrolle", "Alle Winkel zusammen müssen den Vollwinkel ergeben.", `${counts.map((c) => c * per).join("° + ")}° = 360°`),
  ];
}

function winkelBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = pick(rng, [36, 36, 60, 60, 360]);
    const per = 360 / n;
    const { survey, title, who } = setup(rng, n);
    const dice = survey.group === false;
    const k = dice ? 6 : fullSet(survey, randInt(rng, 3, Math.min(5, survey.labels.length)));
    const labels = dice ? survey.labels : surveyLabels(rng, survey, k);
    const counts = composition(rng, n, k, Math.max(1, Math.floor(n / 12)), Math.ceil(n * 0.5));
    return {
      context: survey.key,
      intro: [text(dice ? `${who} Die Ergebnisse sollen in ein Kreisdiagramm.` : `Umfrage „${title}“. ${who}`)],
      steps: [
        stepW(
          `Wie viel Grad des Kreises gehören zu ${one(survey)}?`,
          [text(`1 ${dice ? "Wurf" : "Kind"} ≙ `, ng(per, { unit: "°", width: 3, mistakes: [mkr(n, `Der Vollkreis hat 360°. Verteile ihn auf ${n}.`, 1)] }))],
          `Alle ${n} ${dice ? "Würfe" : "Kinder"} teilen sich 360°. Wie viel Grad bekommt ${dice ? "ein Wurf" : "ein Kind"}?`,
          `360° : ${n} = ${per}°`,
          [W("Vorgehen", `Der ganze Kreis (360°) steht für alle ${n} ${dice ? "Würfe" : "Kinder"}. Verteile ihn gleichmäßig.`), W("Rechnung", `Der Vollwinkel wird durch die Gesamtzahl geteilt.`, `360° : ${n} = ${per}°`)],
        ),
        stepW(
          "Berechne die Winkel für das Kreisdiagramm.",
          [{ t: "table", head: [[survey.head], ["Anzahl"], ["Winkel"]], rows: angleRows(labels, counts, per, n, survey.group === false ? "Wurf" : "Kind") }],
          `Nimm die Zeile „${labels[0]}“ mit ${counts[0]}. Wie viel Grad sind das?`,
          labels.map((label, i) => `${label}: ${counts[i]} · ${per}° = ${counts[i] * per}°`).join(" · "),
          angleWorked(labels, counts, per, n, W("Vorgehen", `Für jede Zeile: Anzahl mal ${per}°.`)),
        ),
      ],
    };
  }
  if (level === 2) {
    const weather = rng() < 0.25;
    const n = weather ? 30 : pick(rng, [20, 24, 40]);
    const per = 360 / n;
    let survey: Survey, labels: string[], intro: string;
    if (weather) {
      survey = WETTER;
      const k = randInt(rng, 3, 4);
      labels = k === 4 ? WETTER.labels : ["sonnig", "bewölkt", "Regen"];
      intro = `Das Wetter an den 30 Tagen im Juni:`;
    } else {
      const s = setup(rng, n);
      survey = s.survey;
      labels = survey.group === false ? survey.labels : surveyLabels(rng, survey, fullSet(survey, randInt(rng, 3, Math.min(5, survey.labels.length))));
      intro = survey.group === false ? s.who : `Umfrage „${s.title}“. ${s.who}`;
    }
    const counts = composition(rng, n, labels.length, 1, Math.ceil(n * 0.5));
    const each = survey.key === "wetter" ? "Tag" : survey.group === false ? "Wurf" : "Kind";
    return {
      context: survey.key,
      intro: [text(intro)],
      steps: [
        stepW(
          "Berechne die Winkel für das Kreisdiagramm.",
          [{ t: "table", head: [[survey.head], ["Anzahl"], ["Winkel"]], rows: angleRows(labels, counts, per, n, each) }],
          `Insgesamt ${n} ${each === "Tag" ? "Tage" : each === "Wurf" ? "Würfe" : "Kinder"}. Wie viel Grad gehören zu einem?`,
          `360° : ${n} = ${per}° · ` + labels.map((label, i) => `${label}: ${counts[i]} · ${per}° = ${counts[i] * per}°`).join(" · "),
          angleWorked(labels, counts, per, n, W("Vorgehen", `Zuerst: Wie viel Grad gehören zu einem ${each}? Dann für jede Zeile Anzahl mal Winkel.`, `360° : ${n} = ${per}°`)),
        ),
        stepW(
          "Warum ergeben alle Winkel zusammen 360°?",
          [withOptionNotes(choice(rng, "Weil die Winkel alle Teile des vollen Kreises abdecken.", ["Weil 360 eine runde Zahl ist.", "Weil jedes Kind einen Winkel von 360° bekommt."]), {
            "Weil 360 eine runde Zahl ist.": "Die 360° kommen daher, dass die Winkel zusammen den ganzen Kreis ausfüllen – nicht wegen der Zahl selbst.",
            "Weil jedes Kind einen Winkel von 360° bekommt.": "Jedes Kind bekommt nur einen kleinen Teil; alle Teile zusammen sind der Vollkreis.",
          }, 1)],
          `Die ${labels.length} Sektoren zusammen sind der ganze Kreis. Was ergibt ihre Winkelsumme?`,
          "Alle Sektoren zusammen sind der volle Kreis: Ihre Winkel ergeben zusammen 360°.",
          [W("Vorgehen", "Die Sektoren eines Kreisdiagramms sind die Teile des vollen Kreises."), W("Kontrolle", "Deshalb müssen alle Winkel zusammen 360° ergeben.", labels.map((_, i) => dg(counts[i] * per)).join(" + ") + " = 360°")],
        ),
      ],
    };
  }
  // Stufe 3: Werte aus dem Säulendiagramm übernehmen
  const n = pick(rng, [18, 20, 24, 30, 36, 40, 45, 60, 90]);
  const per = 360 / n;
  const axisStep = n <= 24 ? 1 : n <= 45 ? 2 : 5;
  const { survey, title } = setup(rng, n, noDice);
  const k = fullSet(survey, randInt(rng, 3, Math.min(5, survey.labels.length)));
  const labels = surveyLabels(rng, survey, k);
  const counts = axisStep === 5 ? splitUnits(rng, n, k, 5, 1) : composition(rng, n, k, 2, Math.ceil(n * 0.5));
  const max = Math.ceil(Math.max(...counts) / axisStep) * axisStep + axisStep * randInt(rng, 1, 2);
  return {
    context: survey.key,
    intro: [{ t: "bars", orientation: "vertical", title, labels, values: counts, axisStep, max, unit: "Kinder" }],
    steps: [
      stepW(
        "Lies die Anzahlen ab und bestimme die Gesamtzahl.",
        [{
          t: "table", head: [[survey.head], ["Anzahl"]],
          rows: [...labels.map((label, i): Inline[][] => [[label], [ng(counts[i], { width: 3 })]]), [[{ bold: "Gesamtzahl" }], [ng(n, { width: 3 })]]],
        }],
        `Jede Linie steht für ${axisStep}. Lies zuerst die Säule „${labels[0]}“ ab: Wie hoch ist sie?`,
        labels.map((label, i) => `${label}: ${counts[i]}`).join(" · ") + ` · zusammen ${n}`,
        [
          W("Ablesen", axisStep === 1 ? "Jede Linie steht für 1. Lies die Höhe jeder Säule ab." : `Jede Linie steht für ${axisStep}. Säulen zwischen zwei Linien liegen genau in der Mitte.`, ...labels.map((label, i) => `${label}: ${counts[i]}`)),
          W("Gesamtzahl", "Die Gesamtzahl ist die Summe aller Säulenhöhen.", `${counts.join(" + ")} = ${n}`),
        ],
      ),
      stepW(
        "Berechne die Winkel für ein Kreisdiagramm.",
        [{ t: "table", head: [[survey.head], ["Anzahl"], ["Winkel"]], rows: angleRows(labels, counts, per, n) }],
        `In der Tabelle steht „${labels[0]}“ mit ${counts[0]} Kindern. Wie viel Grad bekommt ein Kind?`,
        `360° : ${n} = ${per}° · ` + labels.map((label, i) => `${label}: ${counts[i] * per}°`).join(" · "),
        angleWorked(labels, counts, per, n, W("Vorgehen", `Zuerst: Wie viel Grad gehören zu einem Kind? Dann für jede Zeile Anzahl mal Winkel.`, `360° : ${n} = ${per}°`)),
        `360° : ${n} = ${per}° gehört zu einem Kind. Multipliziere damit die Anzahl in der Zeile.`,
      ),
    ],
  };
}

// kreisdiagramm-zeichnen ------------------------------------------------------------

/**
 * Kreisdiagramm einstellen, je nach Stufe mit Hilfe: Stufe 1 Prozentskala + Live-Prozent (Rastung 5 % = 18°),
 * Stufe 2 Gradskala + Live-Winkel, Stufe 3 nur Gradskala (Winkel rechnen und ablesen wie mit dem Geodreieck).
 * Rastung bei Gradskala: der größte Schritt aus 10°, 6°, 5°, 4°, 3°, 2°, 1°, auf dem alle Winkel liegen.
 */
function drawPie(labels: string[], answer: number[], title: string, scale: "percent" | "degree", live: boolean): Content {
  const fits = (step: number) => answer.every((a) => a % step === 0);
  const snap = scale === "percent" && fits(18) ? 18 : [10, 6, 5, 4, 3, 2, 1].find(fits) ?? 1;
  return { t: "pie", title, labels, draw: { gap: "pie", answer, snap, scale, live } };
}
const isStart = (answer: number[], snap: number) => startParts(answer.length, 360, snap).join() === answer.join();

function kreisZeichnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const units = pick(rng, QUARTER_SETS);
    const n = pick(rng, [8, 12, 16, 20, 24, 28, 32, 40]);
    const survey = pick(rng, SURVEYS.filter((s) => noDice(s) && s.labels.length >= units.length));
    const title = surveyTitle(survey, groupOf(rng, 25));
    const labels = surveyLabels(rng, survey, units.length);
    const counts = units.map((u) => (u * n) / 4);
    const words = ["die Hälfte", "ein Viertel", "drei Viertel"];
    const fracOf = (u: number) => (u === 2 ? "1/2" : u === 1 ? "1/4" : "3/4");
    const partNote = [`Die Hälfte von ${n} wären ${n / 2} Kinder.`, `Ein Viertel von ${n} wären ${n / 4} Kinder.`, `Drei Viertel von ${n} wären ${(3 * n) / 4} Kinder.`];
    return {
      context: survey.key,
      intro: [text(`Umfrage „${title}“ mit ${n} Kindern:`), { t: "table", head: [[survey.head], ["Anzahl"]], rows: labels.map((label, i) => [[label], [String(counts[i])]]) }],
      steps: [
        stepW(
          "Welcher Anteil ist das jeweils?",
          labels.map((label, i) => text(`${label}: `, selNotes(words, units[i] === 2 ? 0 : units[i] === 1 ? 1 : 2, Object.fromEntries(words.map((w, j) => [w, partNote[j]])), i + 1))),
          `Zu ${n} Kindern gehört der ganze Kreis. Wie oft passt „${labels[0]}“ mit ${counts[0]} hinein?`,
          labels.map((label, i) => `${label}: ${counts[i]} von ${n} = ${shareWord(units[i], 4)}`).join(" · "),
          [W("Vorgehen", `Vergleiche jede Anzahl mit der Gesamtzahl ${n}: Wie oft passt sie hinein?`), ...labels.map((label, i) => W(label, `${counts[i]} von ${n} Kindern ist ${shareWord(units[i], 4)}.`, `${counts[i]}/${n} = ${fracOf(units[i])}`))],
        ),
        stepW(
          "Stelle das Kreisdiagramm ein: Ziehe die Grenzen.",
          [drawPie(labels, units.map((u) => u * 90), title, "percent", true)],
          `Die Skala zeigt Prozent: „${labels[0]}“ hat ${counts[0]} von ${n} Kindern. Welchen Prozentwert stellst du ein?`,
          labels.map((label, i) => `${label}: ${pc(units[i] * 25)} (${units[i] * 90}°)`).join(" · "),
          [W("Vorgehen", "Die Hälfte ist ein Halbkreis (50 %), ein Viertel ein Viertelkreis (25 %). Die Teile folgen im Uhrzeigersinn aufeinander."), ...labels.map((label, i) => W(label, `${shareWord(units[i], 4)} vom Vollkreis, also ${pc(units[i] * 25)}.`, `${fracOf(units[i])} von 360° = ${units[i] * 90}°`)), { ...W("Bild", "So sehen die fertigen Kreisteile aus."), show: [pie(title, labels, units.map((u) => u * 90))] }],
        ),
      ],
    };
  }
  if (level === 2) {
    let units: number[];
    do units = composition(rng, 10, 4, 1, 5); while (isStart(units.map((u) => u * 36), 36) || new Set(units).size < 2);
    const survey = pick(rng, SURVEYS.filter((s) => noDice(s) && s.labels.length >= 4));
    const title = surveyTitle(survey, groupOf(rng, 100));
    const labels = surveyLabels(rng, survey, 4);
    return {
      context: survey.key,
      intro: [text(`Umfrage „${title}“:`), { t: "table", head: [[survey.head], ["Anteil"]], rows: labels.map((label, i) => [[label], [pc(units[i] * 10)]]) }],
      steps: [
        stepW(
          "Welche Anteile sind größer als ein Viertel?",
          [withOptionNotes(multiChoice(rng, labels.filter((_, i) => units[i] >= 3), labels.filter((_, i) => units[i] < 3)), Object.fromEntries(labels.map((l, i) => [l, units[i] >= 3
            ? { message: "Ein Viertel des Kreises sind 25 % – dieser Anteil ist größer.", why: `Der Anteil umfasst ${units[i]} Zehntel, also mehr als ein Viertel des Kreises.`, next: "Vergleiche diesen Teil mit einem Viertelkreis.", tag: "Auswahl unvollständig" }
            : { message: `Dieser Anteil umfasst ${units[i]} von 10 Zehnteln; ein Viertel wären 2,5 Zehntel.`, why: "Ein Viertel des Kreises sind 25 %, also 2,5 von 10 Zehnteln.", next: "Vergleiche diesen Teil mit einem Viertelkreis.", tag: "kein Viertel" }])))],
          `Die Anteile stehen in Prozent da, zum Beispiel ${pc(units[0] * 10)} für „${labels[0]}“. Wie viel ist ein Viertel von 100 %?`,
          labels.map((l, i) => ({ l, i })).filter(({ i }) => units[i] >= 3).map(({ l, i }) => `${l}: ${units[i] * 10} %`).join(" · ") + " – größer als ein Viertel (25 %).",
          [W("Vorgehen", "Ein Viertel des Kreises sind 25 %."), ...labels.map((l, i) => W(l, units[i] >= 3 ? "Dieser Teil ist größer als ein Viertel." : "Dieser Teil ist nicht größer als ein Viertel.", `${units[i]} · 10 % = ${units[i] * 10} %`))],
        ),
        stepW(
          "Berechne die Mittelpunktswinkel.",
          labels.map((label, i) => {
            const p = units[i] * 10;
            return text(`${label}: ${pc(p)} von 360° = `, ng(units[i] * 36, {
              unit: "°", width: 4,
              mistakes: [
                mkr(p, "Das ist noch der Prozentsatz. Gesucht ist der Winkel in Grad: Wie viel Grad ist 1 % von 360°?", i + 1, { tag: "Prozentsatz statt Winkel" }),
                mkr(p * 360, "Du hast mit 360 malgenommen, aber nicht durch 100 geteilt. Prozent heißt „von Hundert“.", i + 1, { tag: "durch 100 vergessen" }),
                mkr(p * 36, "1 % von 360° sind 3,6° – nicht 36°. 36° wären 10 %.", i + 1, { tag: "Kommafehler" }),
                ...(Number.isInteger(360 / p) ? [mkr(360 / p, "Du hast 360° durch den Prozentsatz geteilt. Rechne erst 1 % (360° : 100), dann mal den Prozentsatz.", i + 1, { tag: "falsch geteilt" })] : []),
              ],
            }));
          }),
          `Der erste Anteil ist ${pc(units[0] * 10)}. Wie viel Grad sind 1 % von 360°?`,
          labels.map((label, i) => `${label}: ${units[i] * 10} · 3,6° = ${units[i] * 36}°`).join(" · "),
          [W("Vorgehen", "Der ganze Kreis sind 100 % und 360°. Rechne erst, wie viel Grad 1 % sind.", "360° : 100 = 3,6°"), ...labels.map((label, i) => W(label, `${pc(units[i] * 10)} sind ${units[i] * 10}-mal so viel wie 1 %.`, `${pc(units[i] * 10)} von 360° = ${units[i] * 10} · 3,6° = ${units[i] * 36}°`)), W("Kontrolle", "Alle Winkel zusammen müssen den Vollwinkel ergeben.", `${units.map((u) => u * 36).join("° + ")}° = 360°`)],
          `1 % sind 3,6°, denn 360° : 100 = 3,6°. Multipliziere den Prozentwert der Zeile mit 3,6.`,
        ),
        stepW(
          "Stelle das Kreisdiagramm ein: Ziehe die Grenzen.",
          [drawPie(labels, units.map((u) => u * 36), title, "degree", true)],
          `Beginne oben bei 0°. Die Winkel kennst du aus dem letzten Schritt: Wo endet „${labels[0]}“?`,
          labels.map((label, i) => `${label}: ${units[i] * 10} % ≙ ${units[i] * 36}°`).join(" · "),
          [W("Vorgehen", "Übertrage die berechneten Winkel. Beginne oben und gehe im Uhrzeigersinn; beim Ziehen steht der Winkel im Teil."), ...labels.map((label, i) => W(label, `${pc(units[i] * 10)} von 360°.`, `${units[i] * 10} · 3,6° = ${units[i] * 36}°`)), { ...W("Bild", "So sehen die fertigen Kreisteile aus."), show: [pie(title, labels, units.map((u) => u * 36))] }],
        ),
      ],
    };
  }
  // Stufe 3: Winkel erst aus absoluten Häufigkeiten berechnen
  for (;;) {
    const n = pick(rng, [12, 18, 20, 24]);
    const per = 360 / n;
    const { survey, title, who } = setup(rng, n, noDice);
    const k = fullSet(survey, randInt(rng, 3, 4));
    const labels = surveyLabels(rng, survey, k);
    const counts = composition(rng, n, k, 1, Math.ceil(n * 0.6));
    const angles = counts.map((c) => c * per);
    if (isStart(angles, per) || new Set(counts).size < 2) continue;
    let from = 0;
    const bounds = angles.map((a) => { const b: [number, number] = [from, from + a]; from += a; return b; });
    return {
      context: survey.key,
      intro: [text(`Umfrage „${title}“. ${who}`), { t: "table", head: [[survey.head], ["Anzahl"]], rows: labels.map((label, i) => [[label], [String(counts[i])]]) }],
      steps: [
        stepW(
          "Berechne die Winkel.",
          [{ t: "table", head: [[survey.head], ["Anzahl"], ["Winkel"]], rows: angleRows(labels, counts, per, n) }],
          `Der ganze Kreis misst 360°. Wie viel Grad bekommt eines der ${n} Kinder?`,
          `360° : ${n} = ${per}° · ` + labels.map((label, i) => `${label}: ${angles[i]}°`).join(" · "),
          angleWorked(labels, counts, per, n, W("Vorgehen", `Zuerst: Wie viel Grad gehören zu einem Kind? Dann für jede Zeile Anzahl mal Winkel.`, `360° : ${n} = ${per}°`)),
        ),
        stepW(
          "Stelle das Kreisdiagramm ein: Ziehe die Grenzen.",
          [drawPie(labels, angles, title, "degree", false)],
          `Beginne oben bei 0°. Wo endet „${labels[0]}“, wenn du seinen Winkel aus Schritt 1 anträgst?`,
          labels.map((label, i) => `${label}: ${angles[i]}°`).join(" · "),
          [W("Vorgehen", "Übertrage die Winkel aus Schritt 1. Beginne oben und gehe im Uhrzeigersinn; jede Grenze liegt beim Winkel des vorherigen Teils dazu."), ...labels.map((label, i) => W(label, `Der Teil beginnt bei ${bounds[i][0]}° und endet bei ${bounds[i][1]}°.`, `${bounds[i][0]}° + ${angles[i]}° = ${bounds[i][1]}°`)), { ...W("Bild", "So sehen die fertigen Kreisteile aus."), show: [pie(title, labels, angles)] }],
        ),
      ],
    };
  }
}

// kreisdiagramm-anzahl-berechnen ---------------------------------------------------

function anzahlBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const units = pick(rng, QUARTER_SETS);
    const n = pick(rng, [40, 80, 40, 80, 20, 60, 100, 120, 200]);
    const survey = pick(rng, SURVEYS.filter((s) => noDice(s) && s.labels.length >= units.length));
    const group = groupOf(rng, n);
    const labels = surveyLabels(rng, survey, units.length);
    const alt = [n / 2, n / 4, (3 * n) / 4];
    return {
      context: survey.key,
      intro: [text(`Befragt wurden ${n} Kinder ${group}.`), pie(surveyTitle(survey, group), labels, units)],
      steps: [stepW(
        "Wie viele Kinder sind es jeweils?",
        labels.map((label, i) => text(`${label}: `, ng((units[i] * n) / 4, {
          width: 3, unit: "Kinder",
          mistakes: [...alt.map((v) => mkr(v, "Schau genau hin: Ist der Teil eine Hälfte, ein Viertel oder drei Viertel?", i + 1)), ...(n !== 100 ? [mkr(units[i] * 25, "Das ist der Anteil in Prozent. Wie viele Kinder sind das?", i + 1)] : [])],
        }))),
        `Befragt wurden ${n} Kinder. Welcher Bruchteil des Kreises gehört zu „${labels[0]}“?`,
        labels.map((label, i) => `${label}: ${shareWord(units[i], 4)} von ${n} = ${(units[i] * n) / 4}`).join(" · "),
        [W("Vorgehen", `Erkenne, welcher Anteil des Kreises jeder Teil ist, und nimm denselben Anteil von ${n}.`), ...labels.map((label, i) => W(label, `Der Teil ist ${shareWord(units[i], 4)} des Kreises.`, `${units[i] === 2 ? "1/2" : units[i] === 1 ? "1/4" : "3/4"} von ${n} = ${(units[i] * n) / 4}`))],
      )],
    };
  }
  for (;;) {
    const n = pick(rng, level === 2 ? [40, 60, 80, 90, 120, 180, 200, 360] : [40, 60, 80, 90, 120, 180, 200]);
    const unitC = n / gcd(n, 360);
    const k = randInt(rng, 3, 4);
    if (n / unitC < k + 1) continue;
    const counts = splitUnits(rng, n, k, unitC, Math.max(1, Math.round(n / unitC / 12)));
    const angles = counts.map((c) => (c * 360) / n);
    if (new Set(angles).size < k || angles.some((a) => a < 18 || a > 162)) continue;
    const survey = pick(rng, SURVEYS.filter((s) => noDice(s) && s.labels.length >= k));
    const group = groupOf(rng, n);
    const labels = surveyLabels(rng, survey, k);
    const shown = labels.map((label, i) => `${label} (${angles[i]}°)`);
    const cntGap = (i: number, row: number) => ng(counts[i], {
      width: 3, unit: "Kinder",
      mistakes: [mkr(angles[i], "Das ist der Winkel. Welcher Anteil von 360° ist das?", row), mkr(clean((angles[i] * n) / 100), "Grad sind keine Prozent: Der Vollkreis hat 360°.", row)],
    });
    if (level === 2) {
      return {
        context: survey.key,
        intro: [text(`Befragt wurden ${n} Kinder ${group}.`), pie(surveyTitle(survey, group), shown, counts)],
        steps: [
          stepW(
            "Wie viele Kinder sind es jeweils?",
            labels.map((label, i) => text(`${label}: `, cntGap(i, i + 1))),
            `Insgesamt ${n} Kinder. Wie viel Grad gehören zu einem Kind?`,
            `360° : ${n} = ${dg(360 / n)} pro Kind · ` + labels.map((label, i) => `${label}: ${angles[i]}° : ${dg(360 / n)} = ${counts[i]}`).join(" · "),
            [W("Vorgehen", `Rechne aus, wie viel Grad ein Kind bekommt; dann passt dieser Winkel in jeden Teil so oft, wie Kinder darin sind.`, `360° : ${n} = ${dg(360 / n)}`), ...labels.map((label, i) => W(label, `Wie oft passt ${dg(360 / n)} in ${angles[i]}°?`, `${angles[i]}° : ${dg(360 / n)} = ${counts[i]}`))],
            `360° : ${n} = ${dg(360 / n)} pro Kind. Zähle, wie oft dieser Winkel in den Sektor passt.`,
          ),
          stepW(
            "Was sagt der Winkel eines Kreisteils aus?",
            [withOptionNotes(choice(rng, "Er zeigt, welchen Anteil des ganzen Kreises der Teil hat.", ["Er ist die Anzahl der Kinder in diesem Teil.", "Er ist der Prozentwert des Teils."]), {
              "Er ist die Anzahl der Kinder in diesem Teil.": "Der Winkel ist eine Gradzahl; die Anzahl der Kinder liest man erst durch die Umrechnung.",
              "Er ist der Prozentwert des Teils.": "Prozent und Grad sind verschieden: 360° entsprechen 100 %.",
            }, 1)],
            `Der Winkel von „${labels[0]}“ ist ${angles[0]}°, nicht ${counts[0]} Kinder. Was beschreibt er dann?`,
            "Der Winkel beschreibt die Größe des Kreisteils, also den Anteil an allen Kindern – nicht deren Anzahl.",
            [W("Vorgehen", "Der Winkel beschreibt die Größe des Kreisteils."), W("Zusammenhang", "360° gehören zum ganzen Kreis, also zu allen Kindern.", `360° : ${n} pro Kind`)],
          ),
        ],
      };
    }
    const r = randInt(rng, 0, k - 1);
    const others = labels.map((_, i) => i).filter((i) => i !== r);
    return {
      context: survey.key,
      intro: [pie(surveyTitle(survey, group), shown, counts), text(`Der Teil „${labels[r]}“ steht für ${counts[r]} Kinder.`)],
      steps: [
        stepW(
          "Wie viele Kinder wurden insgesamt befragt?",
          [text("Gesamtzahl: ", ng(n, { width: 4, unit: "Kinder", mistakes: [mkr(counts[r] * angles[r], "Nicht Anzahl mal Winkel: Welcher Anteil des Kreises ist der Teil?", 1), mkr(360, "360° ist der ganze Kreis – aber nicht die Anzahl der Kinder.", 2)] }))],
          `${counts[r]} Kinder bekommen ${angles[r]}°. Wie viel Grad bekommt dann ein Kind?`,
          `${angles[r]}° : ${counts[r]} = ${dg(360 / n)} pro Kind → 360° : ${dg(360 / n)} = ${n} Kinder`,
          [W("Vorgehen", `Der Teil „${labels[r]}“ ist mit Anzahl und Winkel bekannt. Daraus folgt, wie viel Grad ein Kind bekommt.`), W("Grad pro Kind", `${counts[r]} Kinder bekommen ${angles[r]}°.`, `${angles[r]}° : ${counts[r]} = ${dg(360 / n)}`), W("Gesamtzahl", "Der Vollkreis passt so oft in den Winkel eines Kindes, wie es Kinder gibt.", `360° : ${dg(360 / n)} = ${n}`)],
          `Rechne ${angles[r]}° : ${counts[r]} = ${dg(360 / n)}. So viel Grad gehört zu einem Kind.`,
        ),
        stepW(
          "Berechne die anderen Anzahlen.",
          others.map((i, j) => text(`${labels[i]}: `, cntGap(i, j + 1))),
          `Nutze den Winkel pro Kind aus Schritt 1. Wie oft passt er in ${angles[others[0]]}°?`,
          labels.map((label, i) => `${label}: ${angles[i]}° : ${dg(360 / n)} = ${counts[i]}`).join(" · "),
          [W("Vorgehen", `Ein Kind bekommt ${dg(360 / n)}. Dieser Winkel passt in jeden Teil so oft, wie Kinder darin sind.`), ...others.map((i) => W(labels[i], `Wie oft passt ${dg(360 / n)} in ${angles[i]}°?`, `${angles[i]}° : ${dg(360 / n)} = ${counts[i]}`))],
        ),
      ],
    };
  }
}

// diagramm-passend-waehlen ------------------------------------------------------------

function passendWaehlen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const usePie = rng() < 0.5;
    for (;;) {
      const n = pick(rng, [20, 24, 25, 30]);
      const { survey, title } = setup(rng, n, noDice);
      const k = fullSet(survey, randInt(rng, 3, 4));
      const labels = surveyLabels(rng, survey, k);
      const counts = composition(rng, n, k, 2, Math.ceil(n * 0.55), true);
      const sorted = counts.map((c, i) => ({ c, i })).sort((a, b) => a.c - b.c);
      const lo = sorted[0], hi = sorted[k - 1];
      if (hi.c < 1.5 * lo.c) continue;
      const swapped = [...counts];
      [swapped[lo.i], swapped[hi.i]] = [hi.c, lo.c];
      const mid = sorted[1];
      const other = [...counts];
      [other[mid.i], other[hi.i]] = [hi.c, mid.c];
      if (other.join() === counts.join() || other.join() === swapped.join()) continue;
      if (usePie ? ((hi.c - mid.c) * 360) / n < 40 : hi.c - mid.c < 3) continue;
      const variants = shuffle(rng, [counts, swapped, other]);
      const correct = variants.indexOf(counts);
      const axisStep = 2;
      const max = Math.ceil(Math.max(...counts) / 2) * 2 + 2;
      const diagrams = variants.map((vals, i): Content => (usePie
        ? pie(`Diagramm ${LETTERS[i]}`, labels, vals)
        : { t: "bars", orientation: "vertical", title: `Diagramm ${LETTERS[i]}`, labels, values: vals, axisStep, max, unit: "Kinder" }));
      const notes: Record<string, OptionNote> = {};
      variants.forEach((vals, i) => {
        if (vals === swapped) notes[`Diagramm ${LETTERS[i]}`] = `Prüfe in diesem Diagramm „${labels[lo.i]}“ und „${labels[hi.i]}“: Passen die Werte zur Tabelle?`;
        if (vals === other) notes[`Diagramm ${LETTERS[i]}`] = `Prüfe in diesem Diagramm „${labels[mid.i]}“ und „${labels[hi.i]}“: Passen die Werte zur Tabelle?`;
      });
      return {
        context: survey.key,
        intro: [text(`Umfrage „${title}“ mit ${n} Kindern:`), { t: "table", head: [[survey.head], ["Anzahl"]], rows: labels.map((label, i) => [[label], [String(counts[i])]]) }],
        steps: [stepW(
          "Welches Diagramm passt zur Tabelle?",
          [...diagrams, withOptionNotes({ t: "choice", options: ["Diagramm A", "Diagramm B", "Diagramm C"], answer: [correct] }, notes, 1)],
          `In der Tabelle hat „${labels[hi.i]}“ die größte Anzahl (${hi.c}), „${labels[lo.i]}“ die kleinste (${lo.c}). Wo ist das im Diagramm?`,
          `Diagramm ${LETTERS[correct]}: ` + labels.map((label, i) => `${label} ${counts[i]}`).join(", ") + ". In den anderen sind Werte vertauscht.",
          [
            W("Vorgehen", usePie ? "Vergleiche die Größe der Kreisteile mit den Anzahlen in der Tabelle: größte und kleinste Anzahl zuerst." : "Vergleiche die Säulenhöhen mit den Anzahlen in der Tabelle."),
            { ...W("Prüfen", `Nur in Diagramm ${LETTERS[correct]} passt jeder Wert zur Tabelle; in den anderen beiden sind Werte vertauscht.`, labels.map((label, i) => `${label}: ${counts[i]}`).join(", ")), show: [diagrams[correct]] },
          ],
        )],
      };
    }
  }
  if (level === 2) {
    for (;;) {
      const n = pick(rng, [20, 24, 40]);
      const { survey, title } = setup(rng, n, noDice);
      const k = 4;
      if (survey.labels.length < k) continue;
      const labels = surveyLabels(rng, survey, fullSet(survey, k));
      const counts = composition(rng, n, k, 1, Math.ceil(n * 0.6));
      const order = counts.map((c, i) => ({ c, i })).sort((a, b) => b.c - a.c);
      const X = order[0].i;
      if (counts[order[0].i] === counts[order[3].i]) continue;
      const claims: { s: string; ok: boolean; note: string; calc: string }[] = [];
      claims.push({ s: `Mehr als die Hälfte hat „${labels[X]}“ gewählt.`, ok: counts[X] * 2 > n, note: `Die Hälfte von ${n} sind ${n / 2} Kinder: Ist die Anzahl größer?`, calc: `${counts[X]} ${counts[X] * 2 > n ? ">" : "≤"} ${n / 2}` });
      const Y = randInt(rng, 0, k - 1);
      claims.push({ s: `Genau ein Viertel hat „${labels[Y]}“ gewählt.`, ok: counts[Y] * 4 === n, note: `Ein Viertel von ${n} sind ${n / 4} Kinder: Vergleiche mit der Anzahl.`, calc: `${n} : 4 = ${n / 4}; „${labels[Y]}“: ${counts[Y]}` });
      const [p, q] = sample(rng, [0, 1, 2, 3], 2);
      claims.push({ s: `„${labels[p]}“ wurde doppelt so oft gewählt wie „${labels[q]}“.`, ok: counts[p] === 2 * counts[q], note: "Verdopple die Anzahl der zweiten Antwort und vergleiche mit der ersten.", calc: `2 · ${counts[q]} = ${2 * counts[q]}; „${labels[p]}“: ${counts[p]}` });
      const Wi = randInt(rng, 0, k - 1);
      const shownCount = rng() < 0.5 ? counts[Wi] : counts[Wi] + pick(rng, [-2, -1, 1, 2]);
      if (shownCount < 1) continue;
      claims.push({ s: `Genau ${shownCount} Kinder haben „${labels[Wi]}“ gewählt.`, ok: shownCount === counts[Wi], note: `Lies die Höhe der Säule „${labels[Wi]}“ noch einmal genau ab.`, calc: `„${labels[Wi]}“: ${counts[Wi]}` });
      const [u, v] = sample(rng, [0, 1, 2, 3], 2);
      if (counts[u] === counts[v]) continue;
      claims.push({ s: `„${labels[u]}“ wurde öfter gewählt als „${labels[v]}“.`, ok: counts[u] > counts[v], note: "Vergleiche die beiden Säulen (oder Kreisteile): Welche ist größer?", calc: `„${labels[u]}“: ${counts[u]}, „${labels[v]}“: ${counts[v]}` });
      const chosen = sample(rng, claims, 4);
      if (!chosen.some((c) => c.ok) || chosen.every((c) => c.ok)) continue;
      const axisStep = n <= 24 ? 1 : 2;
      const max = Math.ceil(Math.max(...counts) / axisStep) * axisStep + axisStep * randInt(rng, 1, 2);
      const notes: Record<string, OptionNote> = {};
      chosen.forEach((c, i) => {
        if (!c.ok) notes[c.s] = { message: c.note, row: i + 1 };
        else notes[c.s] = { message: "Diese Aussage stimmt.", why: `Das zeigen die Diagrammwerte: ${c.calc}.`, next: "Prüfe diese Aussage noch einmal an der Säule und am Kreisteil.", tag: "Auswahl unvollständig", row: i + 1 };
      });
      const pieFirst = "Anteile am Ganzen wie „die Hälfte“ oder „ein Viertel“ erkennt man am Kreisdiagramm schneller.";
      const barFirst = "Genaue Anzahlen und Unterschiede liest man an der Achse des Säulendiagramms ab.";
      const items = sample(rng, [
        { pre: `Ob mehr als die Hälfte „${labels[X]}“ gewählt hat, sieht man schneller am `, post: ".", ans: 0 },
        { pre: `Wie viele Kinder „${labels[Wi]}“ gewählt haben, liest man am `, post: " ab.", ans: 1 },
        { pre: `Ob etwa ein Viertel „${labels[Y]}“ gewählt hat, sieht man schneller am `, post: ".", ans: 0 },
        { pre: `Um wie viele Kinder „${labels[order[0].i]}“ öfter gewählt wurde als „${labels[order[3].i]}“, liest man am `, post: " ab.", ans: 1 },
      ], 2);
      return {
        context: survey.key,
        intro: [
          text(`Umfrage „${title}“ mit ${n} Kindern – einmal als Säulendiagramm, einmal als Kreisdiagramm:`),
          { t: "bars", orientation: "vertical", labels, values: counts, axisStep, max, unit: "Kinder" },
          pie(undefined, labels, counts),
        ],
        steps: [
          stepW(
            "Welche Aussagen stimmen?",
            [withOptionNotes(multiChoice(rng, chosen.filter((c) => c.ok).map((c) => c.s), chosen.filter((c) => !c.ok).map((c) => c.s)), notes)],
            `Vergleiche den Satz ‚${chosen[0].s}‘ mit den Diagrammen: Passen die Werte zu ${n} Kindern?`,
            labels.map((label, i) => `${label}: ${counts[i]}`).join(" · ") + ` (zusammen ${n})`,
            [{ ...W("Vorgehen", "Prüfe jede Aussage einzeln und lies dazu die Werte aus den Diagrammen ab."), show: [{ t: "bars", orientation: "vertical", labels, values: counts, axisStep, max, unit: "Kinder" }, pie(undefined, labels, counts)] }, ...chosen.map((c, i) => W(`Aussage ${i + 1}`, `${c.s} ${c.ok ? "Das stimmt." : "Das stimmt nicht."}`, c.calc))],
          ),
          stepW(
            "Welches Diagramm hilft hier schneller?",
            items.map((it, i) => text(it.pre, selNotes(["Kreisdiagramm", "Säulendiagramm"], it.ans, { [it.ans === 0 ? "Säulendiagramm" : "Kreisdiagramm"]: it.ans === 0 ? pieFirst : barFirst }, i + 1), it.post)),
            `Beim Satz zu „${labels[X]}“ (${counts[X]} von ${n}): Anteil oder Anzahl?`,
            "Anteile am Ganzen (Hälfte, Viertel): Kreisdiagramm. Genaue Anzahlen und Unterschiede: Säulendiagramm.",
            [W("Vorgehen", "Das Kreisdiagramm zeigt Anteile am Ganzen, das Säulendiagramm zeigt Anzahlen an einer Achse."), ...items.map((it) => W(it.ans === 0 ? "Anteil" : "Anzahl", it.ans === 0 ? pieFirst : barFirst))],
          ),
        ],
      };
    }
  }
  // Stufe 3: Mehrfachnennungen – Kreisdiagramm passt nicht
  const multi = rng() < 0.55;
  const n = pick(rng, [20, 25, 50]);
  const MULTI = [
    { key: "sport", q: "Welche Sportarten machst du in deiner Freizeit?", head: "Sportart", labels: ["Fußball", "Schwimmen", "Radfahren", "Tanzen", "Turnen"] },
    { key: "medien", q: "Welche Geräte nutzt du zu Hause?", head: "Gerät", labels: ["Handy", "Tablet", "Computer", "Spielkonsole", "Radio"] },
    { key: "haustier", q: "Welche Haustiere gibt es bei dir zu Hause?", head: "Haustier", labels: ["Hund", "Katze", "Fische", "Kaninchen", "Vogel"] },
    { key: "fach", q: "Welche Fächer magst du?", head: "Fach", labels: ["Mathe", "Deutsch", "Sport", "Kunst", "Musik"] },
    { key: "freizeit", q: "Was machst du am Wochenende?", head: "Beschäftigung", labels: ["Freunde treffen", "Sport", "Lesen", "Zocken", "Ausflüge"] },
  ];
  const SINGLE = [
    { key: "schulweg", q: "Wie kommst du meistens zur Schule?", head: "Schulweg", labels: ["Bus", "Fahrrad", "zu Fuß", "Auto"] },
    { key: "jahreszeit", q: "Welche Jahreszeit magst du am liebsten?", head: "Jahreszeit", labels: ["Frühling", "Sommer", "Herbst", "Winter"] },
    { key: "eis", q: "Welche Eissorte isst du am liebsten?", head: "Sorte", labels: ["Schoko", "Vanille", "Erdbeere", "Zitrone"] },
  ];
  const ctx = multi ? pick(rng, MULTI) : pick(rng, SINGLE);
  const k = randInt(rng, 3, 4);
  const labels = sample(rng, ctx.labels, k);
  const s = pctStep(n);
  let ps: number[];
  if (multi) {
    do ps = labels.map(() => s * randInt(rng, Math.ceil(15 / s), Math.floor(70 / s))); while (sum(ps) <= 110);
  } else ps = splitUnits(rng, 100, k, s, Math.ceil(8 / s));
  const counts = ps.map((p) => (p * n) / 100);
  const total = sum(ps);
  const yesOne = "Ja – jedes Kind hat genau eine Antwort gegeben, die Anteile ergeben 100 %.";
  const noMore = "Nein – die Anteile ergeben zusammen mehr als 100 %. Ein Säulendiagramm passt.";
  const right = multi ? noMore : yesOne;
  const alwaysYes = "Ja – ein Kreisdiagramm passt immer, wenn Anteile gegeben sind.";
  const noteWhole = "Ein Kreis ist immer genau ein Ganzes (100 %). Prüfe, ob die Anteile zu einem Ganzen passen.";
  const notes: Record<string, OptionNote> = multi
    ? {
      [yesOne]: "Addiere die Anteile aus Schritt 1: Kann jedes Kind genau eine Antwort gegeben haben?",
      "Ja – man muss die Teile nur etwas kleiner zeichnen.": "Ein Kreis ist immer genau 100 %. Mehr als das Ganze passt nicht hinein – kleiner zeichnen ändert daran nichts.",
      [alwaysYes]: noteWhole,
    }
    : {
      [noMore]: "Rechne die Anteile aus Schritt 1 noch einmal zusammen: Wie viel Prozent sind es zusammen?",
      "Nein – bei Umfragen passt nur ein Säulendiagramm.": "Ein Kreisdiagramm passt, wenn die Teile zusammen ein Ganzes (100 %) bilden.",
      [alwaysYes]: noteWhole,
    };
  return {
    context: ctx.key,
    intro: [
      text(`Umfrage mit ${n} Kindern: „${ctx.q}“`),
      { t: "table", head: [[ctx.head], ["Anzahl"], ["Anteil"]], rows: labels.map((label, i) => [[label], [String(counts[i])], [pc(ps[i])]]) },
    ],
    steps: [
      stepW(
        "Addiere alle Anteile.",
        [text("Summe: ", pgap(total, [mkr(100, "Rechne die Anteile wirklich zusammen.", 1)]))],
        `Beginne mit den beiden ersten Zeilen: ${ps[0]} % und ${ps[1]} %. Wie viel sind sie zusammen?`,
        `${ps.join(" % + ")} % = ${total} %`,
        [W("Vorgehen", "Addiere die Prozentangaben aus der Tabelle."), W("Addieren", "Alle Anteile zusammenzählen.", `${ps.join(" % + ")} % = ${total} %`)],
        `Addiere zuerst ${ps[0]} % + ${ps[1]} % = ${ps[0] + ps[1]} %. Die weiteren Anteile kommen danach dazu.`,
      ),
      stepW(
        "Kann man die Umfrage als Kreisdiagramm darstellen?",
        [withOptionNotes(choice(rng, right, [
          multi ? yesOne : noMore,
          multi ? "Ja – man muss die Teile nur etwas kleiner zeichnen." : "Nein – bei Umfragen passt nur ein Säulendiagramm.",
          alwaysYes,
        ]), notes, 1)],
        `Die Tabelle zeigt zum Beispiel ${ps[0]} % und ${ps[1]} %. Wie viel Prozent wären in einem Kreisdiagramm höchstens möglich?`,
        multi ? `Zusammen ${total} % – mehr als das Ganze, weil Kinder mehrere Antworten geben konnten. Das passt nicht in einen Kreis.` : "Zusammen 100 %: Die Teile bilden genau ein Ganzes, das Kreisdiagramm passt.",
        [W("Vorgehen", "Ein Kreisdiagramm teilt ein Ganzes (100 %) auf. Vergleiche die Summe aus Schritt 1 mit 100 %."), W("Entscheiden", multi ? `Zusammen ${total} % – mehr als das Ganze, weil Kinder mehrere Antworten geben konnten. Das passt nicht in einen Kreis; ein Säulendiagramm passt.` : "Zusammen 100 %: Die Teile bilden genau ein Ganzes, das Kreisdiagramm passt.")],
      ),
    ],
  };
}

// streifendiagramm ------------------------------------------------------------

type StripNode = Extract<Content, { t: "strip" }>;
const strip = (labels: string[], values: number[], extra: Partial<StripNode> = {}): Content => ({ t: "strip", labels, values, ...extra });

function streifen(level: Level, rng: Rng): Draft {
  const k = randInt(rng, 3, 4);
  const survey = pick(rng, SURVEYS.filter((s) => noDice(s) && s.labels.length >= k));
  const labels = surveyLabels(rng, survey, k);
  const title = surveyTitle(survey, groupOf(rng, 25));
  if (level === 1) {
    const cm = composition(rng, 10, k, 1, 6);
    return {
      context: survey.key,
      intro: [text(`Ein Streifendiagramm zu „${title}“ ist 10 cm lang. Die Abschnitte sind so lang:`), strip(labels, cm), { t: "table", head: [[survey.head], ["Länge"]], rows: labels.map((label, i) => [[label], [`${cm[i]} cm`]]) }],
      steps: [
        stepW(
          "Gib die Anteile in Prozent an.",
          labels.map((label, i) => text(`${label}: `, pgap(cm[i] * 10, [mkr(cm[i], "Das ist die Länge in cm, kein Prozentwert. Der ganze Streifen entspricht 100 %.", i + 1)]))),
          `Der erste Abschnitt „${labels[0]}“ ist ${cm[0]} cm lang. Wie viel Prozent sind 1 cm?`,
          labels.map((label, i) => `${label}: ${cm[i]} cm von 10 cm = ${cm[i] * 10} %`).join(" · "),
          [W("Vorgehen", "Der ganze Streifen (10 cm) sind 100 %. Also ist 1 cm genau 10 %.", "100 % : 10 = 10 %"), ...labels.map((label, i) => W(label, `Der Abschnitt ist ${cm[i]} cm lang.`, `${cm[i]} · 10 % = ${cm[i] * 10} %`)), { ...W("Bild", "So sieht der Streifen mit den Abschnitten aus."), show: [strip(labels, cm)] }],
        ),
        stepW(
          "Was bedeutet ein Abschnitt, der länger als die Hälfte des Streifens ist?",
          [withOptionNotes(choice(rng, "Der Anteil ist größer als 50 %.", ["Der Anteil ist genau 50 %.", "Es gibt mehr als 100 Kinder."]), {
            "Der Anteil ist genau 50 %.": "Genau die Hälfte wäre erst bei halber Streifenlänge erreicht – dieser Abschnitt ist länger.",
            "Es gibt mehr als 100 Kinder.": "Die Streifenlänge zeigt den Anteil, nicht die Gesamtzahl der Kinder.",
          }, 1)],
          "Der ganze Streifen ist 10 cm lang. Wie lang ist die Hälfte davon in cm?",
          "Länger als die halbe Streifenlänge heißt: Der Anteil ist größer als 50 %.",
          [W("Vorgehen", "Der ganze Streifen entspricht 100 %."), W("Vergleichen", "Die Hälfte des Streifens wären 50 %; ein längerer Abschnitt gehört zu einem größeren Anteil.")],
        ),
      ],
    };
  }
  if (level === 2) {
    const twenty = rng() < 0.5;
    const L = twenty ? 200 : 250;
    let mm: number[];
    do mm = composition(rng, L, k, Math.round(L / 10), Math.round(L * 0.55));
    while (twenty ? mm.every((v) => v % 2 === 0) : mm.every((v) => v % 5 === 0));
    const len = (v: number) => `${fmt(clean(v / 10))} cm`;
    const exact = mm.map((v) => clean((v * 100) / L));
    const answers = twenty ? exact : exact.map((x) => Math.round(x));
    const total = sum(answers);
    const per = twenty ? 5 : 4;
    return {
      context: survey.key,
      intro: [text(`Ein Streifendiagramm zu „${title}“ ist ${L / 10} cm lang. Die Abschnitte sind so lang:`), strip(labels, mm), { t: "table", head: [[survey.head], ["Länge"]], rows: labels.map((label, i) => [[label], [len(mm[i])]]) }],
      steps: [stepW(
        twenty ? "Gib die Anteile genau in Prozent an." : "Gib die Anteile in Prozent an. Runde auf ganze Prozent.",
        labels.map((label, i) => text(`${label}: `, pgap(answers[i], [
          mkr(clean(mm[i] / 10), "Das ist die Länge in cm, kein Prozentwert. Der ganze Streifen entspricht 100 %.", i + 1),
          ...(twenty ? [mkr(mm[i], "Ein Zentimeter ist hier weniger als 10 %: Der Streifen ist länger als 10 cm.", i + 1), ...roundedRemarks(exact[i])] : unroundedRemarks(exact[i], 0, "Richtig gerechnet – runde noch auf ganze Prozent.")),
        ], true))),
        `Der Streifen ist ${L / 10} cm lang, „${labels[0]}“ ist ${len(mm[0])}. Wie viel Prozent sind 1 cm?`,
        labels.map((label, i) => `${label}: ${len(mm[i])} → ${pc(exact[i])}${twenty || Number.isInteger(exact[i]) ? "" : ` ≈ ${answers[i]} %`}`).join(" · ") + (total !== 100 ? ` · Zusammen ${total} % statt 100 % – das liegt am Runden.` : ""),
        [
          W("Vorgehen", `Der ganze Streifen (${L / 10} cm) sind 100 %. Also ist 1 cm genau ${per} %.`, `100 % : ${L / 10} = ${per} %`),
          ...labels.map((label, i) => W(label, `Der Abschnitt ist ${len(mm[i])} lang.`, `${fmt(clean(mm[i] / 10))} · ${per} % = ${pc(exact[i])}${twenty || Number.isInteger(exact[i]) ? "" : ` ≈ ${answers[i]} %`}`)),
          ...(total !== 100 ? [W("Kontrolle", "Beim Runden auf ganze Prozent kann die Summe von 100 % abweichen.", `${answers.join(" + ")} = ${total}`)] : []),
          { ...W("Bild", "So sieht der Streifen mit den Abschnitten aus."), show: [strip(labels, mm)] },
        ],
        `1 cm sind ${per} %. Multipliziere damit die Länge des Abschnitts in cm.`,
      )],
    };
  }
  // Stufe 3: Streifen mit Skala ↔ Kreisdiagramm
  for (;;) {
    const ps = splitUnits(rng, 100, k, 5, 2, true);
    const sorted = ps.map((p, i) => ({ p, i })).sort((a, b) => a.p - b.p);
    const swapped = [...ps];
    [swapped[sorted[0].i], swapped[sorted[k - 1].i]] = [sorted[k - 1].p, sorted[0].p];
    const shifted = [...ps];
    const [a, b] = [sorted[1].i, sorted[k - 1].i];
    shifted[a] += 10; shifted[b] -= 10;
    if (shifted[b] <= 0 || shifted.join() === swapped.join()) continue;
    const variants = shuffle(rng, [ps, swapped, shifted]);
    const correct = variants.indexOf(ps);
    const [r1, r2] = sample(rng, labels.map((_, i) => i), 2).sort((x, y) => x - y);
    const notes: Record<string, OptionNote> = {};
    variants.forEach((vals, i) => {
      if (vals === swapped) notes[`Kreisdiagramm ${LETTERS[i]}`] = `Prüfe in diesem Kreisdiagramm „${labels[sorted[0].i]}“ und „${labels[sorted[k - 1].i]}“: Passen die Teile zum Streifen?`;
      if (vals === shifted) notes[`Kreisdiagramm ${LETTERS[i]}`] = `Prüfe in diesem Kreisdiagramm „${labels[a]}“ und „${labels[b]}“: Passen die Teile zum Streifen?`;
    });
    return {
      context: survey.key,
      intro: [text(`Streifendiagramm „${title}“:`), strip(labels, ps, { scale: true })],
      steps: [
        stepW(
          "Lies am Streifen ab.",
          [text(`${labels[r1]}: `, pgap(ps[r1])), text(`${labels[r2]}: `, pgap(ps[r2]))],
          `Die Skala reicht von 0 % bis 100 %. Wo beginnt „${labels[r1]}“ und wo endet er?`,
          `${labels[r1]}: ${ps[r1]} % · ${labels[r2]}: ${ps[r2]} %`,
          [W("Vorgehen", "Lies an der Skala unter dem Streifen die Grenzen des Abschnitts ab und bilde den Unterschied."), ...[r1, r2].map((r) => { const from = ps.slice(0, r).reduce((x, y) => x + y, 0); return W(labels[r], `Der Abschnitt reicht von ${from} % bis ${from + ps[r]} %.`, `${from + ps[r]} % − ${from} % = ${ps[r]} %`); }), { ...W("Bild", "So sieht der Streifen mit der Skala aus."), show: [strip(labels, ps, { scale: true })] }],
        ),
        stepW(
          "Welches Kreisdiagramm zeigt dieselben Daten?",
          [...variants.map((vals, i) => pie(`Kreisdiagramm ${LETTERS[i]}`, labels, vals)), withOptionNotes({ t: "choice", options: ["Kreisdiagramm A", "Kreisdiagramm B", "Kreisdiagramm C"], answer: [correct] }, notes, 1)],
          `„${labels[0]}“ hat im Streifen ${ps[0]} %. Wie groß ist dieser Teil im Kreis?`,
          `Kreisdiagramm ${LETTERS[correct]}: ` + labels.map((label, i) => `${label} ${ps[i]} %`).join(", "),
          [W("Vorgehen", "Vergleiche die Größe jedes Teils im Kreis mit dem Abschnitt im Streifen – zum Beispiel: Welcher Teil ist mehr als ein Viertel?"), W("Prüfen", `Nur Kreisdiagramm ${LETTERS[correct]} passt zu allen Abschnitten des Streifens.`, labels.map((label, i) => `${label} ${ps[i]} %`).join(", "))],
        ),
      ],
    };
  }
}

// ===========================================================================
// 7.3 Klasseneinteilung
// ===========================================================================

interface KlCtx {
  key: string;
  title: (g: string) => string;
  unit: string;
  /** Klassenbreiten und mögliche Startwerte */
  widths: number[];
  starts: number[];
  /** größter sinnvoller Wert */
  top: number;
  who: string;
}
const KL: KlCtx[] = [
  { key: "groesse", title: (g) => `Körpergrößen ${g}`, unit: "cm", widths: [5, 10], starts: [130, 135, 140], top: 170, who: "Kinder" },
  { key: "schulweg", title: (g) => `Dauer des Schulwegs ${g}`, unit: "min", widths: [5, 10], starts: [0], top: 45, who: "Kinder" },
  { key: "punkte", title: (g) => `Punkte im Mathetest ${g}`, unit: "Punkte", widths: [5, 10], starts: [0, 5, 10], top: 40, who: "Kinder" },
  { key: "seil", title: (g) => `Seilsprünge in einer Minute (${g.replace(/^der /, "")})`, unit: "Sprünge", widths: [10, 20], starts: [40, 50, 60], top: 150, who: "Kinder" },
  { key: "weitsprung", title: (g) => `Weitsprung beim Sportfest (${g.replace(/^der /, "")})`, unit: "cm", widths: [25, 50], starts: [250, 300], top: 425, who: "Kinder" },
  { key: "lesen", title: (g) => `Gelesene Seiten in den Ferien (${g.replace(/^der /, "")})`, unit: "Seiten", widths: [20, 50], starts: [0, 50], top: 300, who: "Kinder" },
  { key: "ballwurf", title: (g) => `Ballwurf beim Sportfest (${g.replace(/^der /, "")})`, unit: "m", widths: [5, 10], starts: [10, 15, 20], top: 50, who: "Kinder" },
];

interface KlSetup { ctx: KlCtx; w: number; s: number; c: number; title: string; bounds: number[] }
function klSetup(rng: Rng, c: number): KlSetup {
  for (;;) {
    const ctx = pick(rng, KL);
    const w = pick(rng, ctx.widths);
    const s = pick(rng, ctx.starts);
    if (s + c * w > ctx.top) continue;
    const g = pick(rng, ["der 6a", "der 6b", "der 6c", "der 6d"]);
    return { ctx, w, s, c, title: ctx.title(g), bounds: Array.from({ length: c + 1 }, (_, i) => s + i * w) };
  }
}

/** Werte in [lo, hi], jede Klasse (Breite w ab s) mindestens einmal */
function klValues(rng: Rng, n: number, st: KlSetup): number[] {
  for (;;) {
    const vals = Array.from({ length: n }, () => randInt(rng, st.ctx.key === "schulweg" ? Math.max(1, st.s) : st.s, st.s + st.c * st.w - 1));
    const cnt = st.bounds.slice(0, -1).map((b) => vals.filter((v) => v >= b && v < b + st.w).length);
    if (cnt.every((x) => x >= 1)) return vals;
  }
}

const incl = (a: number, b: number, unit = "") => `${fmt(a)} bis ${fmt(b)}${unit ? " " + unit : ""}`;
const MEASURE = ["cm", "m", "min", "s", "h", "kg", "€", "°C", "km/h", "km"];
/** „ (in cm)“ bei Maßeinheiten, sonst nichts (Punkte, Sprünge …) */
const inU = (u: string) => (MEASURE.includes(u) ? ` (in ${u})` : "");
const below = (a: number, b: number, unit = "") => `${fmt(a)} bis unter ${fmt(b)}${unit ? " " + unit : ""}`;

// klassen-zuordnen-zaehlen --------------------------------------------------------

/**
 * Gezielte Grenz-Hinweise für die Klasse [lo, hi): lo/hi nur angeben, wenn sie eine gemeinsame Grenze mit der Nachbarklasse sind.
 * Es werden nur Grenzwerte genannt, die in den Daten vorkommen.
 */
function boundaryMistakes(vals: number[], count: number, lo: number | null, hi: number | null, show: (v: number) => string, row: number): Mistake[] {
  const nLo = lo === null ? 0 : vals.filter((v) => v === lo).length;
  const nHi = hi === null ? 0 : vals.filter((v) => v === hi).length;
  const out: Mistake[] = [];
  if (nLo && nHi) out.push(mkr(count - nLo + nHi, `Achte auf beide Grenzen: ${show(lo!)} gehört in diese Klasse, ${show(hi!)} schon in die nächste.`, row));
  if (nLo) out.push(mkr(count - nLo, `${show(lo!)} gehört in diese Klasse – sie beginnt bei ${show(lo!)}.`, row));
  if (nHi) out.push(mkr(count + nHi, `„bis unter ${show(hi!)}“ heißt: ${show(hi!)} gehört schon in die nächste Klasse.`, row));
  return out;
}

interface DecCtx { key: string; title: string; unit: string; d: 1 | 2; base: number[]; w: number; spread: number }
const DEC: DecCtx[] = [
  { key: "sprint", title: "Zeiten im 50-m-Lauf", unit: "s", d: 1, base: [80, 85], w: 5, spread: 20 },
  { key: "weitsprung-m", title: "Weiten im Weitsprung", unit: "m", d: 2, base: [250, 300], w: 50, spread: 100 },
  { key: "tasche", title: "Gewicht der Schultaschen", unit: "kg", d: 1, base: [40, 50], w: 10, spread: 35 },
  { key: "zeit-1000", title: "Laufzeiten beim 1000-m-Lauf", unit: "min", d: 1, base: [45, 50], w: 5, spread: 25 },
];

function zuordnenZaehlen(level: Level, rng: Rng): Draft {
  if (level === 2) {
    const ctx = pick(rng, DEC);
    const b0 = pick(rng, ctx.base);
    const cuts = [b0, b0 + ctx.w, b0 + 2 * ctx.w];
    const n = randInt(rng, 15, 18);
    let vals: number[];
    let counts: number[];
    for (;;) {
      vals = Array.from({ length: n }, () => (rng() < 0.12 ? pick(rng, cuts) : randInt(rng, b0 - ctx.spread / 2, cuts[2] + ctx.spread / 2)));
      counts = [vals.filter((v) => v < cuts[0]).length, vals.filter((v) => v >= cuts[0] && v < cuts[1]).length, vals.filter((v) => v >= cuts[1] && v < cuts[2]).length, vals.filter((v) => v >= cuts[2]).length];
      if (counts.every((c) => c >= 1) && vals.filter((v) => cuts.includes(v)).length >= 2) break;
    }
    const fixed = (v: number) => (v / 10 ** ctx.d).toFixed(ctx.d).replace(".", ",");
    const names = [
      `unter ${fixed(cuts[0])} ${ctx.unit}`,
      `${fixed(cuts[0])} bis unter ${fixed(cuts[1])} ${ctx.unit}`,
      `${fixed(cuts[1])} bis unter ${fixed(cuts[2])} ${ctx.unit}`,
      `${fixed(cuts[2])} ${ctx.unit} und mehr`,
    ];
    const members = [
      vals.filter((v) => v < cuts[0]), vals.filter((v) => v >= cuts[0] && v < cuts[1]), vals.filter((v) => v >= cuts[1] && v < cuts[2]), vals.filter((v) => v >= cuts[2]),
    ];
    return {
      context: ctx.key,
      intro: [text(`${ctx.title} der 6${pick(rng, ["a", "b", "c", "d"])} (in ${ctx.unit}):`), valueTable(vals.map(fixed), 6)],
      steps: [stepW(
        "Zähle, wie viele Werte in jeder Klasse liegen.",
        [{ t: "table", head: [["Klasse"], ["Anzahl"]], rows: names.map((name, i): Inline[][] => [[name], [ng(counts[i], { width: 3, mistakes: [
          ...boundaryMistakes(vals, counts[i], i === 0 ? null : cuts[i - 1], i === 3 ? null : cuts[i], (v) => `${fixed(v)} ${ctx.unit}`, i + 1),
          mkr(counts[i] + 1, "Einer zu viel – zähle noch einmal.", i + 1), mkr(counts[i] - 1, "Einer zu wenig – zähle noch einmal.", i + 1),
        ] })]]) }],
        `„Unter ${fixed(cuts[0])} ${ctx.unit}“ heißt: ${fixed(cuts[0])} selbst gehört nicht dazu. Welche Werte der Liste liegen darunter?`,
        names.map((name, i) => `${name}: ${counts[i]}`).join(" · "),
        [
          W("Vorgehen", `„Bis unter“ heißt: Der obere Grenzwert gehört schon zur nächsten Klasse. Ordne jeden Wert genau einer Klasse zu und zähle. Kontrolle: Zusammen sind es ${n} Werte.`),
          ...names.map((name, i) => W(name, "Diese Werte gehören in die Klasse:", `${members[i].map(fixed).join("; ")} → ${counts[i]}`)),
        ],
      )],
    };
  }
  const c = level === 1 ? randInt(rng, 3, 4) : randInt(rng, 4, 5);
  const st = klSetup(rng, c);
  const n = level === 1 ? randInt(rng, 12, 15) : 25;
  let vals = klValues(rng, n, st);
  if (level === 3) {
    // mehrere Randwerte
    for (let guard = 0; guard < 50 && vals.filter((v) => st.bounds.slice(1, -1).includes(v)).length < 3; guard++) {
      const i = randInt(rng, 0, n - 1);
      vals[i] = pick(rng, st.bounds.slice(1, -1));
    }
    vals = [...vals];
  }
  const counts = st.bounds.slice(0, -1).map((b) => vals.filter((v) => v >= b && v < b + st.w).length);
  const names = st.bounds.slice(0, -1).map((b) => (level === 1 ? incl(b, b + st.w - 1) : below(b, b + st.w)));
  const members = st.bounds.slice(0, -1).map((b) => vals.filter((v) => v >= b && v < b + st.w));
  const u = st.ctx.unit;
  return {
    context: st.ctx.key,
    intro: [text(`${st.title}${inU(u)}:`), valueTable(vals.map((v) => fmt(v)), level === 1 ? 5 : 7)],
    steps: [
      stepW(
        level === 1 ? "Zähle, wie viele Werte in jeder Klasse liegen." : "Zähle, wie viele Werte in jeder Klasse liegen. Achte auf die Grenzen.",
        [{
          t: "table", head: [[`Klasse${inU(u)}`], ["Anzahl"]],
          rows: [
            ...names.map((name, i): Inline[][] => [[name], [ng(counts[i], { width: 3, mistakes: [
              ...(level === 3 ? boundaryMistakes(vals, counts[i], i === 0 ? null : st.bounds[i], i === c - 1 ? null : st.bounds[i + 1], (v) => fmt(v), i + 1) : []),
              mkr(counts[i] + 1, "Einer zu viel – zähle noch einmal.", i + 1), mkr(counts[i] - 1, "Einer zu wenig – zähle noch einmal.", i + 1),
            ] })]]),
            [[{ bold: "Summe" }], [String(n)]],
          ],
        }],
        level === 1 ? `In der Liste stehen ${n} Werte. Zähle zuerst die Klasse „${names[0]}“: wie viele sind es?` : `Ein Wert wie ${st.bounds[1]} gehört in die Klasse, die mit ${st.bounds[1]} beginnt.`,
        names.map((name, i) => `${name}: ${counts[i]}`).join(" · "),
        [
          W("Vorgehen", level === 1 ? `Ordne jeden Wert genau einer Klasse zu und streiche ihn ab. Kontrolle: Zusammen sind es ${n} Werte.` : `„Bis unter“ heißt: Der obere Grenzwert gehört schon zur nächsten Klasse. Kontrolle: Zusammen sind es ${n} Werte.`),
          ...names.map((name, i) => W(name, "Diese Werte gehören in die Klasse:", `${members[i].map((v) => fmt(v)).join("; ")} → ${counts[i]}`)),
        ],
      ),
      stepW(
        "Warum darf ein Wert nur in genau eine Klasse gehören?",
        [withOptionNotes(choice(rng, "Sonst würde er doppelt gezählt oder ganz vergessen.", ["Weil jede Klasse höchstens einen Wert enthält.", "Weil die Klassen gleich breit sein müssen."]), {
          "Weil jede Klasse höchstens einen Wert enthält.": "Eine Klasse enthält viele Werte – entscheidend ist, dass jeder Wert genau einmal zugeordnet wird.",
          "Weil die Klassen gleich breit sein müssen.": "Gleich breite Klassen sind praktisch, aber der Grund ist die eindeutige Zuordnung.",
        }, 1)],
        `Ein Wert an der Grenze ${st.bounds[1]}: In welche Klasse gehört er? Warum nur einmal?`,
        "Jeder Wert muss genau einmal gezählt werden: Er gehört in genau eine Klasse.",
        [W("Vorgehen", "Jeder Wert wird genau einer Klasse zugeordnet."), W("Prüfen", "Liegt ein Wert auf einer Grenze, entscheidet die Schreibweise der Klasse, wohin er gehört.")],
      ),
    ],
  };
}

// klassen-grenzen-pruefen --------------------------------------------------------------

interface GrCtx { key: string; noun: string; unit: string; widths: number[]; starts: number[]; val: (v: number) => string }
const GR: GrCtx[] = [
  { key: "gewicht", noun: "Körpergewichte", unit: "kg", widths: [5, 10], starts: [25, 30, 35, 40], val: (v) => `Ein Kind wiegt ${v} kg.` },
  { key: "groesse", noun: "Körpergrößen", unit: "cm", widths: [5, 10], starts: [120, 125, 130, 135, 140], val: (v) => `Ein Kind ist ${v} cm groß.` },
  { key: "schulweg", noun: "Schulwegzeiten", unit: "min", widths: [5, 10], starts: [0, 5], val: (v) => `Ein Kind braucht ${v} min zur Schule.` },
  { key: "punkte", noun: "Punktzahlen im Test", unit: "Punkte", widths: [5, 10], starts: [0, 5, 10], val: (v) => `Ein Kind hat ${v} Punkte.` },
  { key: "alter", noun: "Altersangaben der Zoobesucher", unit: "Jahre", widths: [5, 10, 20], starts: [0, 10, 20], val: (v) => `Ein Besucher ist ${v} Jahre alt.` },
  { key: "taschengeld", noun: "Taschengeldbeträge pro Monat", unit: "€", widths: [2, 5], starts: [0, 5, 10], val: (v) => `Ein Kind bekommt ${v} € im Monat.` },
  { key: "sprung", noun: "Sprungweiten", unit: "cm", widths: [25, 50], starts: [200, 250, 300], val: (v) => `Ein Sprung ist ${v} cm weit.` },
  { key: "seil", noun: "Seilsprünge in einer Minute", unit: "Sprünge", widths: [10, 20, 25], starts: [40, 50, 60, 75], val: (v) => `Ein Kind schafft ${v} Seilsprünge.` },
  { key: "lesen", noun: "Seitenzahlen der gelesenen Bücher", unit: "Seiten", widths: [20, 25, 50], starts: [0, 50, 100], val: (v) => `Ein Kind hat ${v} Seiten gelesen.` },
  { key: "wurf", noun: "Wurfweiten beim Ballwurf", unit: "m", widths: [5, 10], starts: [10, 15, 20], val: (v) => `Ein Ball fliegt ${v} m weit.` },
];

const PROBLEMS = ["Die Klassen überschneiden sich.", "Zwischen den Klassen gibt es eine Lücke.", "Die Einteilung ist in Ordnung."];

function grenzenPruefen(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, GR);
  const w = pick(rng, ctx.widths);
  const s = pick(rng, ctx.starts);
  const c = randInt(rng, 3, 4);
  const lows = Array.from({ length: c }, (_, i) => s + i * w);
  const who = pick(rng, NAMES6);
  if (level === 3) {
    const flaw = pick(rng, ["overlap", "gap"] as const);
    const shown = lows.map((lo) => (flaw === "overlap" ? incl(lo, lo + w, ctx.unit) : incl(lo, lo + w - 2, ctx.unit)));
    const probe = pick(rng, lows.slice(1).map((lo) => (flaw === "overlap" ? lo : lo - 1)));
    const right = lows.findIndex((lo) => probe >= lo && probe <= lo + w - 1);
    const fixedNames = lows.map((lo) => incl(lo, lo + w - 1, ctx.unit));
    const cmp = "Vergleiche den Wert mit dem Anfang und dem Ende jeder Klasse.";
    return {
      context: ctx.key,
      intro: [text(`${who} hat die ${ctx.noun} (ganze Zahlen) so in Klassen eingeteilt:`), text(shown.join("  ·  "))],
      steps: [
        stepW(
          `Berichtige die oberen Grenzen. Alle Klassen sind ${w} ${ctx.unit} breit, die unteren Grenzen bleiben.`,
          [{
            t: "table", head: [["von"], ["bis"]],
            rows: lows.map((lo, i): Inline[][] => [[`${lo} ${ctx.unit}`], [ng(lo + w - 1, { width: 3, unit: ctx.unit, mistakes: i < c - 1
              ? [mkr(lo + w, `Dann liegt der Wert ${lo + w} in zwei Klassen.`, i + 1), mkr(lo + w - 2, `Dann passt der Wert ${lo + w - 1} in keine Klasse.`, i + 1)]
              : [mkr(lo + w, `Dann wäre die letzte Klasse ${w + 1} ${ctx.unit} breit, nicht ${w}.`, i + 1), mkr(lo + w - 2, `Dann wäre die letzte Klasse nur ${w - 1} ${ctx.unit} breit.`, i + 1)] })]]),
          }],
          `Die erste Klasse beginnt bei ${lows[0]} und ist ${w} ${ctx.unit} breit. Welche größte ganze Zahl gehört noch dazu?`,
          fixedNames.join(" · "),
          [W("Vorgehen", `Jede Klasse ist ${w} ${ctx.unit} breit und endet direkt vor dem Anfang der nächsten Klasse.`), ...lows.map((lo, i) => W(`von ${lo} ${ctx.unit}`, `Die Klasse umfasst ${w} ganze Werte.`, `${lo} + ${w} − 1 = ${lo + w - 1}${i < c - 1 ? `; die nächste Klasse beginnt bei ${lows[i + 1]}` : ""}`))],
        ),
        stepW(
          ctx.val(probe) + " In welche Klasse gehört der Wert jetzt?",
          [withOptionNotes({ t: "choice", options: fixedNames, answer: [right] }, Object.fromEntries(fixedNames.map((nm) => [nm, cmp])), 1)],
          `Der Wert ${probe} ${ctx.unit}: In welcher Klasse liegt er zwischen Anfang und Ende?`,
          `${probe} ${ctx.unit} gehört zu „${fixedNames[right]}“.`,
          [W("Vorgehen", "Vergleiche den Wert mit dem Anfang und dem Ende jeder berichtigten Klasse."), W("Zuordnen", `${probe} ${ctx.unit} liegt in genau einer Klasse.`, `${fixedNames[right]}`)],
        ),
      ],
    };
  }
  // Stufe 1: Überschneidung (oder in Ordnung), Stufe 2: Lücke (oder in Ordnung)
  const r = rng();
  const kind = level === 1 ? (r < 0.6 ? "overlap" : "ok") : (r < 0.6 ? "gap" : "ok");
  const gapAt = randInt(rng, 0, c - 2);
  const uppers = lows.map((lo, i) => (kind === "overlap" ? lo + w : kind === "gap" && i === gapAt ? lo + w - 2 : lo + w - 1));
  const names = lows.map((lo, i) => incl(lo, uppers[i], ctx.unit));
  const answer = kind === "overlap" ? 0 : kind === "gap" ? 1 : 2;
  const check = kind === "overlap" ? "Eine Grenze gehört zu zwei Klassen: Ein Wert würde doppelt gezählt."
    : kind === "gap" ? "Zwischen zwei Klassen fehlt ein ganzer Wert: Er passt in keine Klasse."
      : "Jeder ganze Wert passt in genau eine Klasse.";
  const lookOverlap = "Vergleiche das Ende jeder Klasse mit dem Anfang der nächsten: Wird ein Wert doppelt gezählt?";
  const lookGap = "Suche einen ganzen Wert zwischen zwei Klassen: Passt er in eine der Klassen?";
  const lookOk = "Prüfe die Grenzen genau: Passt wirklich jeder ganze Wert in genau eine Klasse?";
  const first = stepW(
    `${who} hat die ${ctx.noun} (ganze Zahlen) so eingeteilt: ${names.join(" · ")}. Was stimmt?`,
    [withOptionNotes(mixed(rng, PROBLEMS, answer), { [PROBLEMS[0]]: kind === "ok" ? lookOk : lookOverlap, [PROBLEMS[1]]: kind === "ok" ? lookOk : lookGap, [PROBLEMS[2]]: kind === "overlap" ? lookOverlap : lookGap }, 1)],
    `Vergleiche „${names[0]}“ mit „${names[1]}“: Wo endet die eine, wo beginnt die nächste?`,
    check,
    [W("Vorgehen", "Vergleiche das Ende jeder Klasse mit dem Anfang der nächsten: Gehört ein Wert zu zwei Klassen? Gibt es einen ganzen Wert, der in keine Klasse passt?"), W("Prüfung", check)],
  );
  if (kind === "overlap") {
    const shared = lows.slice(1);
    return {
      context: ctx.key,
      steps: [first, stepW(
        "Welcher Wert passt in zwei Klassen? Gib einen an.",
        [text("Zum Beispiel: ", ng(shared[0], { width: 3, unit: ctx.unit, accept: shared.map((v) => `x = ${v}`).join(" or ") }))],
        `Die Grenze zwischen „${names[0]}“ und „${names[1]}“: Welcher Wert steht dort in beiden Klassen?`,
        `${shared.join(", ")} ${ctx.unit} gehören jeweils zu zwei Klassen.`,
        [W("Vorgehen", "Schau auf die Grenze, an der eine Klasse endet und die nächste beginnt."), W("Doppelter Wert", `${shared.join(", ")} ${ctx.unit} liegen jeweils am Ende einer und am Anfang der nächsten Klasse.`)],
      )],
    };
  }
  if (kind === "gap") {
    const miss = lows[gapAt] + w - 1;
    return {
      context: ctx.key,
      steps: [first, stepW(
        "Welcher Wert passt in keine Klasse?",
        [text("Wert: ", ng(miss, { width: 3, unit: ctx.unit, mistakes: [mkr(miss - 1, `${miss - 1} gehört noch zur Klasse „${names[gapAt]}“.`, 1), mkr(miss + 1, `${miss + 1} gehört schon zur nächsten Klasse.`, 1)] }))],
        `Wo endet die Klasse „${names[gapAt]}“, wo beginnt die nächste?`,
        `Zwischen ${uppers[gapAt]} und ${lows[gapAt + 1]} fehlt ${miss}.`,
        [W("Vorgehen", `Suche die Stelle, an der eine Klasse endet und die nächste nicht direkt anschließt.`), W("Fehlender Wert", `Die Klasse „${names[gapAt]}“ endet bei ${uppers[gapAt]}, die nächste beginnt bei ${lows[gapAt + 1]}.`, `Dazwischen fehlt ${miss}.`)],
      )],
    };
  }
  const probe = pick(rng, lows.slice(1));
  const idx = lows.indexOf(probe);
  return {
    context: ctx.key,
    steps: [first, stepW(
      ctx.val(probe) + " In welche Klasse gehört der Wert?",
      [withOptionNotes({ t: "choice", options: names, answer: [idx] }, Object.fromEntries(names.map((nm) => [nm, "Vergleiche den Wert mit dem Anfang und dem Ende jeder Klasse."])), 1)],
      `Vergleiche „${names[0]}“ mit „${names[1]}“: Passt jeder ganze Wert in genau eine der beiden?`,
      `${probe} ${ctx.unit} gehört zu „${names[idx]}“.`,
      [W("Vorgehen", "Vergleiche den Wert mit dem Anfang und dem Ende jeder Klasse."), W("Zuordnen", `${probe} ${ctx.unit} liegt in genau einer Klasse.`, names[idx])],
    )],
  };
}

// klassen-einteilung-waehlen ------------------------------------------------------------

interface FewCtx { key: string; title: string; lo: number; hi: number }
const FEW: FewCtx[] = [
  { key: "tore", title: "Tore pro Spiel der Fußball-AG", lo: 0, hi: 5 },
  { key: "geschwister", title: "Anzahl der Geschwister in der 6b", lo: 0, hi: 4 },
  { key: "noten", title: "Noten in der Mathearbeit", lo: 1, hi: 6 },
  { key: "schuhe", title: "Schuhgrößen in der 6c", lo: 34, hi: 40 },
  { key: "wuerfel", title: "Augenzahlen beim Würfeln", lo: 1, hi: 6 },
  { key: "haustiere", title: "Anzahl der Haustiere", lo: 0, hi: 3 },
  { key: "alter", title: "Alter der Kinder im Schwimmkurs (Jahre)", lo: 8, hi: 12 },
];

function einteilungWaehlen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const many = rng() < 0.5;
    const n = randInt(rng, 12, 15);
    let vals: number[], title: string, key: string;
    if (many) {
      for (;;) {
        const st = klSetup(rng, 4);
        vals = klValues(rng, n, st);
        title = st.title + inU(st.ctx.unit);
        key = st.ctx.key;
        if (new Set(vals).size >= Math.min(10, n - 2)) break;
      }
    } else {
      const ctx = pick(rng, FEW);
      vals = Array.from({ length: n }, () => randInt(rng, ctx.lo, ctx.hi));
      title = ctx.title;
      key = ctx.key;
    }
    const distinct = new Set(vals).size;
    const shownValue = vals.find((v) => !sameDigits(vals.filter((x) => x === v).length, distinct));
    const retryCount = shownValue === undefined ? undefined : `${fmt(shownValue)} kommt ${vals.filter((x) => x === shownValue).length}-mal vor. Zähle so jeden Wert nur einmal.`;
    const yes = "Ja – es gibt sehr viele verschiedene Werte, die meisten kommen nur ein- oder zweimal vor.";
    const no = "Nein – es gibt nur wenige verschiedene Werte. Eine Häufigkeitstabelle reicht.";
    const big = "Ja – die Zahlen sind groß.";
    const dec = "Nein – Klassen bildet man nur bei Kommazahlen.";
    const notes: Record<string, OptionNote> = many
      ? { [no]: "Vergleiche mit deiner Zahl aus Schritt 1: Kommen viele verschiedene Werte vor, die alle nur selten auftreten?", [big]: "Nicht die Größe der Zahlen entscheidet, sondern wie viele verschiedene Werte vorkommen.", [dec]: "Klassen fasst man bei vielen verschiedenen Werten zusammen – auch bei ganzen Zahlen." }
      : { [yes]: "Vergleiche mit deiner Zahl aus Schritt 1: Sind das wirklich viele verschiedene Werte?", [big]: "Nicht die Größe der Zahlen entscheidet, sondern wie viele verschiedene Werte vorkommen.", [dec]: "Klassen sind für viele verschiedene Werte da – Kommazahlen sind nicht nötig." };
    const verdict = many ? `${distinct} verschiedene Werte – eine Tabelle mit jedem Wert wäre unübersichtlich.` : `Nur ${distinct} verschiedene Werte – jeder bekommt eine eigene Zeile.`;
    return {
      context: key!,
      intro: [text(title! + ":"), valueTable(vals!.map((v) => fmt(v)), 6)],
      steps: [
        stepW(
          "Wie viele verschiedene Werte kommen vor?",
          [text("verschiedene Werte: ", ng(distinct, { width: 3, mistakes: [mkr(n, `${n} ist die Anzahl aller Werte. Zähle jeden Wert nur einmal.`, 1)] }))],
          `Beginne mit der ersten Zahl der Liste, ${fmt(vals[0])}. Wie oft kommt sie vor?`,
          `Es kommen ${distinct} verschiedene Werte vor.`,
          [W("Vorgehen", "Gehe die Liste durch und zähle jeden Wert nur beim ersten Auftauchen."), W("Ergebnis", `Von den ${n} Werten sind ${distinct} verschieden.`, `${[...new Set(vals!)].sort((a, b) => a - b).map((v) => fmt(v)).join("; ")} → ${distinct}`)],
          retryCount,
        ),
        stepW(
          "Ist hier eine Einteilung in Klassen sinnvoll?",
          [withOptionNotes(choice(rng, many ? yes : no, [many ? no : yes, big, dec]), notes, 1)],
          `Die Liste enthält zum Beispiel ${fmt(vals[0])}. Wie viele verschiedene Werte hast du in Schritt 1 gezählt?`,
          verdict,
          [W("Vorgehen", "Klassen fassen viele verschiedene, dicht beieinanderliegende Werte zusammen. Entscheide mit der Zahl aus Schritt 1."), W("Entscheiden", verdict)],
        ),
      ],
    };
  }
  if (level === 2) {
    const parts = rng() < 0.75 ? 3 : 4;
    for (;;) {
      const st = klSetup(rng, parts);
      const n = randInt(rng, 12, 15);
      const vals = klValues(rng, n, st);
      const S = st.s, E = st.s + parts * st.w, w = st.w;
      const u = st.ctx.unit;
      const word = parts === 3 ? "drei" : "vier";
      const mn = Math.min(...vals), mx = Math.max(...vals);
      if (mx - mn === E - S) continue;
      return {
        context: st.ctx.key,
        intro: [text(`${st.title}${inU(u)}:`), valueTable(vals.map((v) => fmt(v)), 5), text(`Die Werte sollen in ${word} gleich breite Klassen eingeteilt werden: von ${S} bis unter ${E}${inU(u)}.`)],
        steps: [
          stepW(
            "Wie breit ist jede Klasse?",
            [text("Klassenbreite: ", ng(w, { width: 3, unit: u, mistakes: [mkr(E - S, `Das ist die Breite aller Klassen zusammen. Teile noch durch ${parts}.`, 1), ...((mx - mn) % parts === 0 ? [mkr((mx - mn) / parts, `Die Klassen reichen von ${S} bis ${E}, nicht vom kleinsten bis zum größten Wert.`, 1)] : [])] }))],
            `Von ${S} bis ${E} ${u} reicht der ganze Bereich. Durch wie viele gleich breite Klassen teilst du ihn?`,
            `(${E} − ${S}) : ${parts} = ${w}`,
            [W("Vorgehen", `Die Klassen reichen zusammen von ${S} bis ${E}. Teile diese Gesamtbreite durch die Anzahl der Klassen.`), W("Klassenbreite", `${word} gleich breite Klassen.`, `(${E} − ${S}) : ${parts} = ${w}`)],
            `Der ganze Bereich ist ${E} − ${S} = ${E - S} ${u} breit. Teile ihn durch ${parts}.`,
          ),
          stepW(
            "Trage die Grenzen der Klassen ein.",
            st.bounds.slice(0, -1).map((b, i) => text(
              i === 0 ? `${b}` : "", ...(i === 0 ? [] : [ng(b, { width: 3 })]),
              " bis unter ", ...(i === parts - 1 ? [`${E}`] : [ng(b + w, { width: 3, mistakes: [mkr(b + w - 1, "Bei „bis unter“ ist die obere Grenze gleich der unteren Grenze der nächsten Klasse.", i + 1)] })]), ` ${u}`,
            )),
            `Die erste Klasse beginnt bei ${S} und ist ${w} ${u} breit. Wo liegt ihre obere Grenze?`,
            st.bounds.slice(0, -1).map((b) => below(b, b + w, u)).join(" · "),
            [W("Vorgehen", `Jede Klasse ist ${w} ${u} breit. Die nächste Klasse beginnt dort, wo die vorige endet.`), ...st.bounds.slice(0, -1).map((b, i) => W(`Klasse ${i + 1}`, "Untere Grenze plus Klassenbreite ergibt die obere Grenze.", `${b} + ${w} = ${b + w}`))],
          ),
        ],
      };
    }
  }
  // Stufe 3: Grenzen so wählen, dass vorgegebene Anzahlen entstehen
  for (;;) {
    const st = klSetup(rng, 4);
    const n = randInt(rng, 18, 22);
    const vals = klValues(rng, n, st).sort((a, b) => a - b);
    const n1 = randInt(rng, 5, n - 10);
    const n2 = randInt(rng, 4, n - n1 - 4);
    const n3 = n - n1 - n2;
    if (vals[n1 - 1] === vals[n1] || vals[n1 + n2 - 1] === vals[n1 + n2]) continue;
    const u = st.ctx.unit;
    const a = vals[n1], b = vals[n1 + n2];
    const lo1 = vals[n1 - 1], lo2 = vals[n1 + n2 - 1];
    return {
      context: st.ctx.key,
      intro: [text(`${st.title}${inU(u)}, der Größe nach geordnet:`), valueTable(vals.map((v) => fmt(v)), 6)],
      steps: [stepW(
        `Wähle die Grenzen a und b so: ${n1} Werte liegen unter a, ${n2} Werte von a bis unter b und ${n3} Werte bei b oder darüber.`,
        [
          text("a = ", ng(a, { width: 4, unit: u, decimal: true, accept: `x > ${lo1} and x <= ${a}`, mistakes: [mkr(lo1, `Mit a = ${lo1} liegt ${lo1} nicht mehr unter a – dann sind es nur ${n1 - 1} Werte.`, 1)] })),
          text("b = ", ng(b, { width: 4, unit: u, decimal: true, accept: `x > ${lo2} and x <= ${b}`, mistakes: [mkr(lo2, `Mit b = ${lo2} gehört ${lo2} schon zur Klasse ab b.`, 2)] })),
        ],
        `Unter a liegen ${n1} Werte: der letzte ist ${lo1}, der nächste ${a}. Wohin legst du dann a?`,
        `a liegt über ${lo1} und höchstens bei ${a}, z. B. a = ${a}. b liegt über ${lo2} und höchstens bei ${b}, z. B. b = ${b}.`,
        [
          W("Vorgehen", `Zähle die Werte von vorn ab; die Grenze muss hinter dem letzten Wert der Klasse liegen und darf nicht hinter dem nächsten Wert liegen.`),
          W("Grenze a", `${n1} Werte liegen unter a: Der ${n1}. Wert ist ${lo1}, der nächste ${a}.`, `a > ${lo1} und a ≤ ${a}, zum Beispiel a = ${a}`),
          W("Grenze b", `${n1 + n2} Werte liegen unter b: Der ${n1 + n2}. Wert ist ${lo2}, der nächste ${b}.`, `b > ${lo2} und b ≤ ${b}, zum Beispiel b = ${b}`),
        ],
      )],
    };
  }
}

// klassen-diagramm --------------------------------------------------------------------

function classBars(title: string, names: string[], values: (number | { gap: "bar"; answer: number; snap?: number })[], max: number, axisStep: number, unit: string): Content {
  return { t: "bars", orientation: "vertical", title, labels: names, values, axisStep, max, unit };
}

interface CmpCtx { key: string; title: string; unit: string; top: number; w: number; dir: "high" | "low"; who: string; effect: string; ask: (t: number) => string; n: () => number; q: string; say: string }
const CMP: CmpCtx[] = [
  { key: "sonne-juli", title: "Sonnenstunden pro Tag im Juli", unit: "h", top: 15, w: 5, dir: "high", who: "Tage", effect: "sonniger", ask: (t) => `An wie vielen Tagen schien die Sonne mindestens ${t} Stunden?`, n: () => 31, q: "In welchem Diagramm wirkt der Juli sonniger? Warum?", say: "Sonniger wirkt der Juli in Diagramm " },
  { key: "sonne-juni", title: "Sonnenstunden pro Tag im Juni", unit: "h", top: 15, w: 5, dir: "high", who: "Tage", effect: "sonniger", ask: (t) => `An wie vielen Tagen schien die Sonne mindestens ${t} Stunden?`, n: () => 30, q: "In welchem Diagramm wirkt der Juni sonniger? Warum?", say: "Sonniger wirkt der Juni in Diagramm " },
  { key: "punkte", title: "Punkte im Englischtest der 6c", unit: "Punkte", top: 30, w: 10, dir: "high", who: "Kinder", effect: "besser ausgefallen", ask: (t) => `Wie viele Kinder haben mindestens ${t} Punkte?`, n: () => 28, q: "In welchem Diagramm wirkt der Test besser ausgefallen? Warum?", say: "Besser ausgefallen scheint der Test in Diagramm " },
  { key: "mensa", title: "Wartezeit an der Mensakasse", unit: "min", top: 15, w: 5, dir: "low", who: "Kinder", effect: "kürzer", ask: (t) => `Wie viele Kinder haben weniger als ${t} Minuten gewartet?`, n: () => 30, q: "In welchem Diagramm wirken die Wartezeiten kürzer? Warum?", say: "Kürzer wirken die Wartezeiten in Diagramm " },
  { key: "schulweg", title: "Dauer des Schulwegs in der 6a", unit: "min", top: 30, w: 10, dir: "low", who: "Kinder", effect: "kürzer", ask: (t) => `Wie viele Kinder brauchen weniger als ${t} Minuten?`, n: () => 27, q: "In welchem Diagramm wirken die Schulwege kürzer? Warum?", say: "Kürzer wirken die Schulwege in Diagramm " },
];

function klassenDiagramm(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const c = randInt(rng, 4, 5);
    const st = klSetup(rng, c);
    const n = level === 1 ? randInt(rng, 18, 30) : randInt(rng, 16, 22);
    const vals = klValues(rng, n, st);
    const counts = st.bounds.slice(0, -1).map((b) => vals.filter((v) => v >= b && v < b + st.w).length);
    const names = st.bounds.slice(0, -1).map((b) => `${b}–${b + st.w - 1}`);
    const u = st.ctx.unit;
    const axisStep = Math.max(...counts) <= 10 ? 1 : 2;
    const max = Math.max(axisStep * 5, Math.ceil(Math.max(...counts) / axisStep) * axisStep + axisStep * randInt(rng, 1, 3));
    const drawStep = stepW(
      "Zeichne das Säulendiagramm: Ziehe jede Säule auf die richtige Höhe.",
      [classBars(`${st.title}${inU(u)}`, names, counts.map((v) => ({ gap: "bar" as const, answer: v, snap: 1 })), max, axisStep, st.ctx.who)],
      `Die Anzahl der Klasse „${names[0]}“ steht in der Tabelle. Wie viele Linien hoch wird ihre Säule bei ${axisStep} pro Linie?`,
      names.map((name, i) => `${name}: ${counts[i]}`).join(" · "),
      [W("Vorgehen", axisStep === 1 ? "Jede Linie steht für 1. Ziehe jede Säule bis zur Anzahl ihrer Klasse." : "Jede Linie steht für 2. Ungerade Werte liegen genau zwischen zwei Linien."), ...names.map((name, i) => W(`Klasse ${name}`, `Die Säule wird ${counts[i]} hoch gezogen.`)), { ...W("Bild", "So sieht das fertige Säulendiagramm aus."), show: [classBars(`${st.title}${inU(u)}`, names, counts, max, axisStep, st.ctx.who)] }],
    );
    if (level === 1) {
      return {
        context: st.ctx.key,
        intro: [text(`${st.title}, in Klassen eingeteilt:`), { t: "table", head: [[`Klasse${inU(u)}`], ["Anzahl"]], rows: names.map((name, i) => [[name], [String(counts[i])]]) }],
        steps: [drawStep],
      };
    }
    const members = st.bounds.slice(0, -1).map((b) => vals.filter((v) => v >= b && v < b + st.w));
    return {
      context: st.ctx.key,
      intro: [text(`${st.title}${inU(u)}:`), valueTable(vals.map((v) => fmt(v)), 6)],
      steps: [
        stepW(
          "Zähle die Werte in jeder Klasse.",
          [{ t: "table", head: [[`Klasse${inU(u)}`], ["Anzahl"]], rows: names.map((name, i): Inline[][] => [[name], [ng(counts[i], { width: 3, mistakes: [mkr(counts[i] + 1, "Einer zu viel – zähle noch einmal.", i + 1), mkr(counts[i] - 1, "Einer zu wenig – zähle noch einmal.", i + 1)] })]]) }],
          `Zähle zuerst die Werte der Klasse „${names[0]}“. Wie viele sind es?`,
          names.map((name, i) => `${name}: ${counts[i]}`).join(" · "),
          [W("Vorgehen", `Ordne jeden Wert genau einer Klasse zu und zähle. Kontrolle: Zusammen sind es ${n} Werte.`), ...names.map((name, i) => W(`Klasse ${name}`, "Diese Werte gehören in die Klasse:", `${members[i].map((v) => fmt(v)).join("; ")} → ${counts[i]}`))],
        ),
        drawStep,
      ],
    };
  }
  // Stufe 3: zwei Diagramme derselben Daten mit verschiedenen Klassen
  const ctx = pick(rng, CMP);
  const n = ctx.n();
  const w = ctx.w;
  const h = Math.ceil(w / 2);
  const vals = Array.from({ length: n }, () => randInt(rng, 0, ctx.top - 1));
  const count = (a: number, b: number) => vals.filter((v) => v >= a && v <= b).length;
  const fair = [[0, w - 1], [w, 2 * w - 1], [2 * w, 3 * w - 1]];
  const tricky = ctx.dir === "high" ? [[0, h - 1], [h, w - 1], [w, 3 * w - 1]] : [[0, 2 * w - 1], [2 * w, 2 * w + h - 1], [2 * w + h, 3 * w - 1]];
  const wide = ctx.dir === "high" ? tricky[2] : tricky[0];
  const t = ctx.dir === "high" ? w : 2 * w;
  const answer = ctx.dir === "high" ? count(w, 3 * w - 1) : count(0, 2 * w - 1);
  const trickyFirst = rng() < 0.5;
  const [cA, cB] = trickyFirst ? [tricky, fair] : [fair, tricky];
  const trickName = trickyFirst ? "A" : "B";
  const lab = (r: number[]) => `${r[0]}–${r[1]}`;
  const valuesOf = (cls: number[][]) => cls.map(([a, b]) => count(a, b));
  const all = [...valuesOf(cA), ...valuesOf(cB)];
  const max = Math.ceil(Math.max(...all) / 2) * 2 + 2;
  const reasonRight = pick(rng, [`Dort ist die Klasse ${lab(wide)} viel breiter als die anderen Klassen.`, `Die Klasse ${lab(wide)} fasst dort viel mehr Werte zusammen als die anderen.`]);
  const wrongReasons = sample(rng, [
    `Dort wurden mehr ${ctx.who} gezählt.`,
    "Im anderen Diagramm wurde falsch gezählt.",
    "Dort ist die Achse anders eingeteilt.",
    "Dort sind die Säulen breiter gezeichnet.",
    "Dort beginnt die Achse nicht bei 0.",
    `Dort wurden andere ${ctx.who} ausgewertet.`,
  ], 3);
  const reasonNote = "Beide Diagramme zeigen dieselben Daten. Vergleiche, wie breit die Klassen in beiden Diagrammen sind.";
  return {
    context: ctx.key,
    intro: [
      text(`${ctx.title} – zwei Diagramme zu denselben Daten${inU(ctx.unit)}:`),
      classBars("Diagramm A", cA.map(lab), valuesOf(cA), max, 2, ctx.who),
      classBars("Diagramm B", cB.map(lab), valuesOf(cB), max, 2, ctx.who),
    ],
    steps: [
      stepW(
        ctx.ask(t),
        [text("Anzahl: ", ng(answer, { width: 3, unit: ctx.who }))],
        `Die Frage betrifft ${t} ${ctx.unit}. Schaue in Diagramm A: Welche Säule passt?`,
        `${answer} ${ctx.who} – in Diagramm ${trickName} ist das eine Säule (${lab(wide)}), im anderen die Summe von zwei Säulen.`,
        [
          W("Vorgehen", "Lies die passenden Säulen ab. In einem der beiden Diagramme musst du zwei Säulen addieren."),
          W("Ergebnis", `In Diagramm ${trickName} ist es die Säule ${lab(wide)}; im anderen Diagramm ergibt die Summe der passenden Säulen dasselbe.`, `${answer} ${ctx.who}`),
        ],
      ),
      stepW(
        ctx.q,
        [
          text(ctx.say, selNotes(["A", "B"], trickyFirst ? 0 : 1, { [trickyFirst ? "B" : "A"]: "Vergleiche die Klassen in beiden Diagrammen: In welchem ist eine Klasse viel breiter als die anderen?" }, 1), "."),
          withOptionNotes(choice(rng, reasonRight, wrongReasons), Object.fromEntries(wrongReasons.map((r) => [r, reasonNote])), 2),
        ],
        `Vergleiche die Klassen in A (${cA.map(lab).join(", ")}) mit denen in B (${cB.map(lab).join(", ")}): Welche ist viel breiter?`,
        `In Diagramm ${trickName} fasst die Klasse ${lab(wide)} viel mehr Werte zusammen als die anderen – deshalb ist ihre Säule so hoch.`,
        [
          W("Vorgehen", "Beide Diagramme zeigen dieselben Daten. Vergleiche, wie breit die Klassen in beiden Diagrammen sind."),
          W("Diagramm", `In Diagramm ${trickName} ist die Klasse ${lab(wide)} viel breiter als die anderen – dort wirkt das Diagramm besonders eindrucksvoll.`),
          W("Begründung", `Die breite Klasse fasst viel mehr Werte zusammen als die anderen – deshalb ist ihre Säule so hoch.`),
        ],
      ),
    ],
  };
}

// ===========================================================================
// 7.4 Kennwerte
// ===========================================================================

interface KwCtx { key: string; title: (name: string) => string; unit: string; lo: number; hi: number; better: "high" | "low" | "none"; n?: [number, number] }
const KW: KwCtx[] = [
  { key: "dart", title: (x) => `${gen(x)} Punkte beim Dartwerfen`, unit: "Punkte", lo: 12, hi: 60, better: "high" },
  { key: "seil", title: (x) => `${gen(x)} Seilsprünge in einer Minute`, unit: "Sprünge", lo: 45, hi: 125, better: "high" },
  { key: "weitsprung", title: (x) => `${gen(x)} Weitsprünge`, unit: "cm", lo: 260, hi: 410, better: "high" },
  { key: "ballwurf", title: (x) => `${gen(x)} Weiten beim Ballwurf`, unit: "m", lo: 18, hi: 46, better: "high" },
  { key: "lesen", title: (x) => `Seiten, die ${x} an einzelnen Tagen gelesen hat`, unit: "Seiten", lo: 6, hi: 48, better: "none" },
  { key: "temperatur", title: () => "Höchsttemperaturen im Mai", unit: "°C", lo: 11, hi: 27, better: "none" },
  { key: "taschengeld", title: () => "Taschengeld in einer Freundesgruppe (pro Monat)", unit: "€", lo: 10, hi: 35, better: "none" },
  { key: "quiz", title: (x) => `${gen(x)} Punkte in den Quizrunden`, unit: "Punkte", lo: 4, hi: 20, better: "high" },
  { key: "schulweg", title: () => "Dauer des Schulwegs bei einigen Kindern", unit: "min", lo: 4, hi: 35, better: "none" },
  { key: "diktat", title: (x) => `${gen(x)} Fehler in den Diktaten`, unit: "Fehler", lo: 0, hi: 12, better: "low" },
];

const listLine = (values: number[], unit: string) => `${values.map((v) => fmt(clean(v))).join(";  ")}  ${MEASURE.includes(unit) ? `(in ${unit})` : `(${unit})`}`;
const vals = (rng: Rng, n: number, lo: number, hi: number) => Array.from({ length: n }, () => randInt(rng, lo, hi));
const mean = (v: number[]) => clean(sum(v) / v.length);

// kennwert-max-min-spannweite --------------------------------------------------------

function maxMin(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES6);
  if (level === 1) {
    const ctx = pick(rng, KW);
    const n = randInt(rng, 4, 6);
    let v: number[];
    do v = vals(rng, n, ctx.lo, ctx.hi); while (new Set(v).size < n - 1);
    const mx = Math.max(...v), mn = Math.min(...v);
    return {
      context: ctx.key,
      intro: [text(`${ctx.title(name)}:`), text(listLine(v, ctx.unit))],
      steps: [
        stepR(
          "Bestimme das Maximum und das Minimum.",
          [text("Maximum: ", ng(mx, { width: 3, unit: ctx.unit, mistakes: [mk(mn, "Das ist der kleinste Wert. Das Maximum ist der größte.")] })), text("Minimum: ", ng(mn, { width: 3, unit: ctx.unit, mistakes: [mk(mx, "Das ist der größte Wert. Das Minimum ist der kleinste.")] }))],
          `In der Liste stehen ${v[0]}, ${v[1]} und weitere. Welche Zahl ist die größte?`,
          `Maximum ${mx} ${ctx.unit}, Minimum ${mn} ${ctx.unit}`,
        ),
        stepR(
          "Bestimme die Spannweite.",
          [text("Spannweite: ", ng(mx - mn, { width: 3, unit: ctx.unit, mistakes: [mk(mx + mn, "Die Spannweite ist der Unterschied: Maximum − Minimum."), mk(mx, "Das ist das Maximum. Zieh noch das Minimum ab.")] }))],
          `Maximum ${mx} ${ctx.unit}, Minimum ${mn} ${ctx.unit}. Wie weit liegen sie auseinander?`,
          `${mx} ${ctx.unit} − ${mn} ${ctx.unit} = ${mx - mn} ${ctx.unit}`,
        ),
      ],
    };
  }
  if (level === 2) {
    const kind = pick(rng, ["temp", "sprint", "weit", "diagram"] as const);
    let v: number[], unit: string, intro: Content[], key: string, diagram: Content | undefined;
    if (kind === "diagram") {
      const days = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
      v = days.map(() => 2 * randInt(rng, 6, 15));
      unit = "°C"; key = "temp-diagramm";
      diagram = { t: "bars", orientation: "vertical", title: `Höchsttemperaturen einer Woche im ${pick(rng, ["Mai", "Juni", "September"])}`, labels: days, values: v, axisStep: 2, max: 32, unit: "°C" };
      intro = [diagram];
    } else {
      const spec = { temp: { lo: 80, hi: 269, d: 1, unit: "°C", title: `Höchsttemperaturen einer Woche im ${pick(rng, ["April", "Mai", "Juni", "September"])}`, n: 7 },
        sprint: { lo: 72, hi: 104, d: 1, unit: "s", title: `${gen(name)} Zeiten im 50-m-Lauf`, n: 5 },
        weit: { lo: 248, hi: 412, d: 2, unit: "m", title: `${gen(name)} Weitsprünge`, n: 5 } }[kind];
      v = vals(rng, spec.n, spec.lo, spec.hi).map((x) => clean(x / 10 ** spec.d));
      unit = spec.unit; key = kind;
      const show = (x: number) => x.toFixed(spec.d).replace(".", ",");
      intro = [text(`${spec.title}:`), text(`${v.map(show).join(";  ")}  (in ${unit})`)];
    }
    const mx = Math.max(...v), mn = Math.min(...v), r = clean(mx - mn);
    return {
      context: key,
      intro,
      steps: [stepW(
        "Bestimme Maximum, Minimum und Spannweite.",
        [
          text("Maximum: ", ng(mx, { width: 5, unit, decimal: true, mistakes: [mk(mn, "Das ist der kleinste Wert. Das Maximum ist der größte.")] })),
          text("Minimum: ", ng(mn, { width: 5, unit, decimal: true, mistakes: [mk(mx, "Das ist der größte Wert. Das Minimum ist der kleinste.")] })),
          text("Spannweite: ", ng(r, { width: 5, unit, decimal: true, mistakes: [mk(clean(mx + mn), "Die Spannweite ist der Unterschied: Maximum − Minimum.")] })),
        ],
        kind === "diagram" ? "Die Achse zeigt 2 °C pro Linie. Welche Werte zeigen die höchste und die niedrigste Säule?" : `Die Liste hat ${v.length} Werte. Gehe sie von vorn durch und merke dir den größten und den kleinsten Wert, den du bisher gesehen hast.`,
        `Maximum ${fmt(mx)} ${unit}, Minimum ${fmt(mn)} ${unit}, Spannweite ${fmt(mx)} ${unit} − ${fmt(mn)} ${unit} = ${fmt(r)} ${unit}`,
        [
          W("Vorgehen", kind === "diagram" ? "Die höchste Säule zeigt das Maximum, die niedrigste das Minimum. Jede Linie steht für 2 °C." : "Vergleiche zuerst die Stellen vor dem Komma, dann die nach dem Komma."),
          W("Extremwerte", kind === "diagram" ? "Maximum und Minimum an den Säulen ablesen." : "Maximum und Minimum aus der Liste ablesen.", `Maximum ${fmt(mx)} ${unit}, Minimum ${fmt(mn)} ${unit}`),
          W("Spannweite", "Spannweite = Maximum − Minimum.", `${fmt(mx)} ${unit} − ${fmt(mn)} ${unit} = ${fmt(r)} ${unit}`),
          ...(diagram ? [{ ...W("Bild", "Im Diagramm zeigt die höchste Säule das Maximum, die niedrigste das Minimum."), show: [diagram] }] : []),
        ],
      )],
    };
  }
  // Stufe 3: Wert ergänzen
  const ctx = pick(rng, KW.filter((c) => c.hi - c.lo >= 15));
  const n = randInt(rng, 4, 5);
  const v = vals(rng, n, ctx.lo + 3, ctx.hi - 3);
  const mx = Math.max(...v), mn = Math.min(...v), r = mx - mn;
  if (r < 4) v[0] = mn + 5;
  const MX = Math.max(...v), MN = Math.min(...v), R = MX - MN;
  if (rng() < 0.45) {
    const example = randInt(rng, MN, MX);
    return {
      context: ctx.key,
      intro: [text(`${ctx.title(name)}:`), text(listLine(v, ctx.unit))],
      steps: [stepR(
        "Ein weiterer Wert kommt dazu. Die Spannweite soll gleich bleiben. Gib einen passenden Wert an.",
        [text("neuer Wert: ", ng(example, { width: 3, unit: ctx.unit, accept: `x >= ${MN} and x <= ${MX}`, mistakes: [mk(R, `${R} ist die Spannweite, nicht der neue Wert.`), mk(MX + 1, "Dann wäre der neue Wert das neue Maximum – die Spannweite würde größer."), mk(MN - 1, "Dann wäre der neue Wert das neue Minimum – die Spannweite würde größer.")].filter((m) => m.value < MN || m.value > MX) }))],
        `Das Minimum ist ${MN}, das Maximum ${MX}. Wo muss der neue Wert liegen, damit die Spannweite gleich bleibt?`,
        `Jeder Wert von ${MN} bis ${MX} ${ctx.unit} passt – dann bleiben Maximum und Minimum gleich.`,
      )],
    };
  }
  const add = randInt(rng, 3, 12);
  const T = R + add;
  const up = MN + T;
  const down = MX - T;
  const sols = [up, ...(down >= Math.max(0, ctx.lo - 10) ? [down] : [])];
  return {
    context: ctx.key,
    intro: [text(`${ctx.title(name)}:`), text(listLine(v, ctx.unit))],
    steps: [stepR(
      `Ein weiterer Wert kommt dazu. Danach soll die Spannweite ${T} ${ctx.unit} betragen. Gib einen passenden Wert an.`,
      [text("neuer Wert: ", ng(up, { width: 3, unit: ctx.unit, accept: sols.map((s) => `x = ${s}`).join(" or "), mistakes: [mk(T, `${T} ist die neue Spannweite, nicht der neue Wert.`), mk(MX + T, "Die Spannweite rechnet vom Minimum aus: neues Maximum = Minimum + Spannweite.")].filter((m) => !sols.includes(m.value)) }))],
      `Die neue Spannweite soll ${T} ${ctx.unit} sein, das Minimum ist ${MN} ${ctx.unit}. Welcher Wert wäre dann das neue Maximum?`,
      `neues Maximum: ${MN} ${ctx.unit} + ${T} ${ctx.unit} = ${up} ${ctx.unit}` + (sols.length > 1 ? ` oder neues Minimum: ${MX} ${ctx.unit} − ${T} ${ctx.unit} = ${down} ${ctx.unit}` : ""),
    )],
  };
}

// kennwert-modalwert --------------------------------------------------------------------

interface ModCtx { key: string; title: string; lo: number; hi: number; head: string }
const MOD: ModCtx[] = [
  { key: "schuh", title: "Schuhgrößen in der 6b", lo: 34, hi: 41, head: "Schuhgröße" },
  { key: "noten", title: "Noten in der Englischarbeit", lo: 1, hi: 6, head: "Note" },
  { key: "geschwister", title: "Anzahl der Geschwister", lo: 0, hi: 4, head: "Geschwister" },
  { key: "tore", title: "Tore pro Spiel der Fußball-AG", lo: 0, hi: 6, head: "Tore" },
  { key: "wuerfel", title: "Augenzahlen beim Würfeln", lo: 1, hi: 6, head: "Augenzahl" },
  { key: "alter", title: "Alter der Kinder im Schwimmkurs (Jahre)", lo: 7, hi: 12, head: "Alter" },
  { key: "buecher", title: "Gelesene Bücher in den Sommerferien", lo: 0, hi: 7, head: "Bücher" },
  { key: "schlaf", title: "Schlafdauer in der Nacht (Stunden)", lo: 7, hi: 11, head: "Stunden" },
];

/** Häufigkeiten mit genau `modes` Modalwerten */
function modeCounts(rng: Rng, ctx: ModCtx, n: number, modes: number): Map<number, number> | null {
  const values = Array.from({ length: ctx.hi - ctx.lo + 1 }, (_, i) => ctx.lo + i);
  if (values.length < modes + 2) return null;
  // Messreihen sind glockenförmig: Modalwerte liegen nicht am Rand, Randwerte kommen selten vor (Würfeln: gleichverteilt)
  const bell = ctx.key !== "wuerfel";
  const inner = bell && values.length >= modes + 4 ? values.slice(1, -1) : values;
  const top = randInt(rng, 3, Math.max(3, Math.min(6, Math.floor(n / 3))));
  const ms = sample(rng, inner, modes);
  const counts = new Map<number, number>();
  ms.forEach((m) => counts.set(m, top));
  let rest = n - modes * top;
  const others = shuffle(rng, values.filter((v) => !ms.includes(v)));
  for (const v of others) {
    if (rest <= 0) break;
    const edge = bell && (v === ctx.lo || v === ctx.hi);
    const c = Math.min(rest, edge ? 1 : randInt(rng, 1, top - 1));
    counts.set(v, c);
    rest -= c;
  }
  if (rest !== 0) return null;
  return counts;
}

function modalwert(level: Level, rng: Rng): Draft {
  if (level === 2 && rng() < 0.3) {
    // Modalwert bei Wörtern (qualitatives Merkmal): auch hier gibt es einen häufigsten Wert
    const k = randInt(rng, 4, 5);
    const n = randInt(rng, 24, 30);
    const { survey, title } = setup(rng, 25, (x) => noDice(x) && x.labels.length >= k);
    const labels = surveyLabels(rng, survey, k);
    const counts = composition(rng, n, k, 2, 11, true);
    const top = counts.indexOf(Math.max(...counts));
    return {
      context: survey.key + "-wort",
      intro: [text(`Umfrage „${title}“:`), { t: "table", head: [[survey.head], ["Anzahl"]], rows: labels.map((label, i) => [[label], [String(counts[i])]]) }],
      steps: [stepR(
        "Welche Antwort ist der Modalwert?",
        [withOptionNotes({ t: "choice", options: labels, answer: [top] }, Object.fromEntries(labels.map((l, i) => [l, { message: `Der Modalwert ist die Antwort mit der größten Anzahl: Vergleiche ${counts[i]} mit den anderen Anzahlen.`, why: "Der Modalwert ist die Antwort, die am häufigsten genannt wurde.", next: "Suche in der Tabelle die größte Anzahl und lies die Antwort dieser Zeile ab.", tag: "häufigster Wert" }])))],
        `Vergleiche die Anzahlen der Antworten, zum Beispiel ${labels[0]} mit ${counts[0]} und ${labels[1]} mit ${counts[1]}. Welche ist größer?`,
        `„${labels[top]}“ wurde am häufigsten genannt (${counts[top]}-mal). Einen Mittelwert gibt es hier nicht.`,
      )],
    };
  }
  for (;;) {
    const ctx = pick(rng, MOD);
    const modes = level === 3 ? (rng() < 0.75 ? 2 : 1) : 1;
    const n = level === 1 ? randInt(rng, 8, 11) : level === 2 ? 20 : randInt(rng, 14, 18);
    const counts = modeCounts(rng, ctx, n, modes);
    if (!counts || (level === 3 && counts.size < 4)) continue;
    const list = shuffle(rng, [...counts].flatMap(([v, c]) => Array.from({ length: c }, () => v)));
    const top = Math.max(...counts.values());
    const ms = [...counts].filter(([, c]) => c === top).map(([v]) => v).sort((a, b) => a - b);
    const mistakes: Mistake[] = [
      { value: top, message: `Das ist, wie oft der häufigste Wert vorkommt. Gesucht ist der Wert selbst.`, why: "Die Anzahl gehört zur Antwort, nicht umgekehrt: Der Modalwert ist der Wert mit dieser Anzahl.", next: "Suche die Zeile mit der größten Anzahl und lies den Wert dieser Zeile ab.", tag: "Anzahl statt Wert" },
      { value: Math.max(...list), message: "Das ist das Maximum, nicht der häufigste Wert.", why: "Das Maximum ist der größte Wert; der Modalwert ist der, der am häufigsten vorkommt.", next: "Zähle mit einer Strichliste, welcher Wert am häufigsten vorkommt.", tag: "Maximum" },
    ];
    if (level === 3) {
      const opts = [...counts.keys()].sort((a, b) => a - b).map(String);
      return {
        context: ctx.key,
        intro: [text(`${ctx.title}:`), valueTable(list.map((v) => fmt(v)), 6)],
        steps: [stepR(
          "Wähle alle Modalwerte aus.",
          [withOptionNotes({ t: "choice", options: opts, answer: ms.map((m) => opts.indexOf(String(m))), multiple: true }, Object.fromEntries(opts.map((o) => [o, ms.includes(Number(o))
            ? { message: "Prüfe die Werte, die du nicht angekreuzt hast: Kommt einer davon genauso oft vor wie dein häufigster Wert?", why: "Zwei verschiedene Werte können gleich oft am häufigsten vorkommen – dann sind beide Modalwerte.", next: "Zähle die Werte, die du nicht angekreuzt hast, mit einer Strichliste aus.", tag: "Auswahl unvollständig" }
            : { message: `Dieser Wert kommt nur ${counts.get(Number(o))}-mal vor. Vergleiche mit der größten Anzahl in deiner Strichliste.`, why: "Der Modalwert ist der Wert mit der größten Anzahl.", next: "Zähle mit einer Strichliste, wie oft jeder Wert vorkommt.", tag: "seltener Wert" }])))],
          `Zähle, wie oft jeder Wert vorkommt, auch ${list[0]}. Welche Anzahlen sind am größten?`,
          `${ms.map((m) => `${m} kommt ${top}-mal vor`).join(", ")}${ms.length > 1 ? " – beide sind Modalwerte." : " – öfter als jeder andere Wert."}`,
        )],
      };
    }
    const m = ms[0];
    const table = level === 2 && rng() < 0.5;
    return {
      context: ctx.key,
      intro: table
        ? [text(`${ctx.title}:`), { t: "table", head: [[ctx.head], ["Anzahl"]], rows: [...counts].sort((a, b) => a[0] - b[0]).map(([v, c]) => [[String(v)], [String(c)]]) }]
        : [text(`${ctx.title}:`), valueTable(list.map((v) => fmt(v)), level === 1 ? 6 : 10)],
      steps: [stepR(
        "Bestimme den Modalwert.",
        [text("Modalwert: ", ng(m, { width: 3, mistakes }))],
        table ? `In der Tabelle steht die größte Anzahl ${top}-mal. Welcher Wert gehört zu dieser Zeile?` : `Zähle zuerst, wie oft ${list[0]} vorkommt. Kommt eine andere Zahl öfter vor?`,
        `${m} kommt ${top}-mal vor – öfter als jeder andere Wert.`,
        table ? undefined : `${list[0]} kommt ${counts.get(list[0])}-mal vor. Vergleiche damit die anderen Werte.`,
      )],
    };
  }
}

// kennwert-mittelwert ------------------------------------------------------------------

function mittelwert(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES6);
  if (level === 1) {
    const ctx = pick(rng, KW);
    const n = randInt(rng, 3, 5);
    let v: number[];
    do v = vals(rng, n, ctx.lo, ctx.hi); while (sum(v) % n !== 0);
    const s = sum(v), m = s / n;
    const firstSum = v[0] + v[1];
    const retrySum = [v[0], v[1], firstSum].some((x) => x === n || x === s) ? undefined : `${v[0]} + ${v[1]} = ${firstSum} ${ctx.unit}. Addiere dann die übrigen Werte.`;
    return {
      context: ctx.key,
      intro: [text(`${ctx.title(name)}:`), text(listLine(v, ctx.unit))],
      steps: [
        stepR(
          "Addiere alle Werte und zähle sie.",
          [text("Summe: ", ng(s, { width: 4 })), text("Anzahl der Werte: ", ng(n, { width: 2 }))],
          `Beginne mit ${v[0]} und addiere ${v[1]}. Wie viel hast du bis hier?`,
          `${v.join(` ${ctx.unit} + `)} ${ctx.unit} = ${s} ${ctx.unit}; es sind ${n} Werte.`,
          retrySum,
        ),
        stepR(
          "Berechne das arithmetische Mittel.",
          [text("Mittelwert: ", ng(m, { width: 4, unit: ctx.unit, decimal: true, mistakes: [mk(s, "Das ist die Summe. Teile sie noch durch die Anzahl.")] }))],
          `Es sind ${n} Werte. Wie verteilst du die Summe gleichmäßig auf sie?`,
          `${s} ${ctx.unit} : ${n} = ${m} ${ctx.unit}`,
        ),
      ],
    };
  }
  if (level === 2) {
    const ctx = pick(rng, KW);
    for (;;) {
      const n = randInt(rng, 6, 8);
      const v = vals(rng, n, ctx.lo, ctx.hi);
      const s = sum(v);
      if (s % n === 0 || (s * 100) % n !== 0) continue;
      const m = clean(s / n);
      const alt = (s * 100) % (n - 1) === 0 ? clean(s / (n - 1)) : -1;
      return {
        context: ctx.key,
        intro: [text(`${ctx.title(name)}:`), text(listLine(v, ctx.unit))],
        steps: [
          stepW(
            "Berechne das arithmetische Mittel.",
            [text("Mittelwert: ", ng(m, { width: 5, unit: ctx.unit, decimal: true, mistakes: [mk(s, "Das ist die Summe. Teile sie noch durch die Anzahl."), mk(alt, `Zähle die Werte noch einmal: Es sind ${n}.`), ...roundedRemarks(m)] }))],
            `Beginne mit ${v[0]} und ${v[1]}: Welche Summe ergibt sich aus allen Werten?`,
            `${v.join(` ${ctx.unit} + `)} ${ctx.unit} = ${s} ${ctx.unit}; ${s} ${ctx.unit} : ${n} = ${fmt(m)} ${ctx.unit}`,
            [
              W("Vorgehen", "Summe aller Werte : Anzahl der Werte."),
              W("Summe", `Alle ${n} Werte zusammenzählen.`, `${v.join(` ${ctx.unit} + `)} ${ctx.unit} = ${s} ${ctx.unit}`),
              W("Mittelwert", `Die Summe durch die Anzahl der Werte teilen.`, `${s} ${ctx.unit} : ${n} = ${fmt(m)} ${ctx.unit}`),
            ],
            `${v[0]} + ${v[1]} = ${v[0] + v[1]} ${ctx.unit}. Addiere dann die übrigen Werte dazu.`,
          ),
          stepW(
            "Kann der Mittelwert kleiner sein als der kleinste Wert der Liste?",
            [withOptionNotes(choice(rng, "Nein – der Mittelwert liegt zwischen dem kleinsten und dem größten Wert.", ["Ja – wenn viele kleine Werte dabei sind.", "Ja – der Mittelwert hängt nicht von den Werten ab."]), {
              "Ja – wenn viele kleine Werte dabei sind.": "Auch viele kleine Werte zusammen ergeben keinen Mittelwert unterhalb des kleinsten Werts.",
              "Ja – der Mittelwert hängt nicht von den Werten ab.": "Der Mittelwert entsteht aus den Werten – er kann nie außerhalb ihres Bereichs liegen.",
            })],
            `Der kleinste Wert ist ${Math.min(...v)} ${ctx.unit}, der größte ${Math.max(...v)}. Kann der Mittelwert außerhalb liegen?`,
            "Nein – der Mittelwert liegt immer zwischen dem kleinsten und dem größten Wert.",
            [W("Vorgehen", "Der Mittelwert wird aus allen Werten berechnet und liegt deshalb zwischen dem kleinsten und dem größten Wert."), W("Prüfen", "Kleiner als der kleinste Wert kann er nie sein.", "Minimum ≤ Mittelwert ≤ Maximum")],
          ),
        ],
      };
    }
  }
  // Stufe 3: m und cm gemischt oder sinnvoll runden
  if (rng() < 0.5) {
    const ctx = pick(rng, [
      { key: "weitsprung", title: `${gen(name)} Weitsprünge`, lo: 255, hi: 415 },
      { key: "hochsprung", title: "Beste Höhen der Hochsprung-AG", lo: 95, hi: 135 },
      { key: "groesse", title: "Körpergrößen einer Freundesgruppe", lo: 138, hi: 165 },
    ]);
    for (;;) {
      const n = randInt(rng, 4, 5);
      const v = vals(rng, n, ctx.lo, ctx.hi);
      const s = sum(v);
      if ((s * 10) % n !== 0) continue;
      const inM = v.map(() => rng() < 0.5);
      if (inM.every(Boolean) || !inM.some(Boolean)) continue;
      const shown = v.map((x, i) => (inM[i] ? `${(x / 100).toFixed(2).replace(".", ",")} m` : `${x} cm`));
      const raw = sum(v.map((x, i) => (inM[i] ? x / 100 : x)));
      const mi = inM.findIndex(Boolean);
      const retryConv = clean(s / n) === v[mi] ? undefined : `${shown[mi]} = ${v[mi]} cm. Rechne so alle Werte in cm um.`;
      return {
        context: ctx.key,
        intro: [text(`${ctx.title} (${n} Werte):`), text(shown.join(";  "))],
        steps: [stepR(
          "Berechne das arithmetische Mittel genau in cm.",
          [text("Mittelwert: ", ng(clean(s / n), { width: 5, unit: "cm", decimal: true, mistakes: [mk(clean(raw / n), "Rechne zuerst alle Werte in cm um: 1 m = 100 cm."), mk(s, "Das ist die Summe. Teile noch durch die Anzahl."), mk(clean(s / n / 100), "Stimmt – aber gib das Ergebnis in cm an.", true), ...roundedRemarks(clean(s / n))] }))],
          `In der Liste stehen ${shown[0]} und ${shown[1]}. Welche Einheit brauchst du für alle?`,
          `${v.join(" cm + ")} cm = ${s} cm; ${s} cm : ${n} = ${fmt(clean(s / n))} cm`,
          retryConv,
        )],
      };
    }
  }
  for (;;) {
    const temp = rng() < 0.5;
    const n = temp ? 7 : pick(rng, [6, 7, 9]);
    const v = temp ? vals(rng, n, 45, 165) : vals(rng, n, 4, 38);
    const s = sum(v);
    if (s % n === 0 || (2 * (s % n)) === n) continue;
    const exact = s / n;
    const r = Math.round(exact);
    const shownV = temp ? v.map((x) => (x / 10).toFixed(1).replace(".", ",")) : v.map(String);
    const answer = temp ? clean(r / 10) : r;
    const trunc = temp ? clean(Math.floor(exact) / 10) : Math.floor(exact);
    const part = temp ? clean((v[0] + v[1]) / 10) : v[0] + v[1];
    const retryPart = part === answer ? undefined : `${shownV[0]} + ${shownV[1]} = ${fmt(part)} ${temp ? "°C" : "min"}. Addiere dann die übrigen Werte.`;
    return {
      context: temp ? "temperatur-runden" : "schulweg-runden",
      intro: [text(temp ? `Tiefsttemperaturen einer Woche im Mai (in °C):` : `Schulweg von ${n} Kindern (in min):`), text(shownV.join(";  "))],
      steps: [stepR(
        temp ? "Berechne das arithmetische Mittel. Runde auf eine Stelle nach dem Komma." : "Berechne das arithmetische Mittel. Runde auf ganze Minuten.",
        [text("Mittelwert ≈ ", ng(answer, { width: 5, unit: temp ? "°C" : "min", decimal: true, mistakes: [
          ...(trunc !== answer ? [mk(trunc, "Runde richtig: Ist die nächste Ziffer 5 oder größer, wird aufgerundet.")] : []),
          ...unroundedRemarks(temp ? exact / 10 : exact, temp ? 1 : 0, temp ? "Richtig gerechnet – runde noch auf eine Stelle nach dem Komma." : "Richtig gerechnet – runde noch auf ganze Minuten."),
        ] }))],
        `Beginne mit den Werten ${shownV[0]} und ${shownV[1]}. Wie viel ergibt die Summe aller?`,
        temp ? `${fmt(clean(s / 10))} °C : ${n} = ${fmt(clean(Math.floor((s / n) * 100) / 1000))}… ≈ ${fmt(answer)} °C` : `${s} min : ${n} = ${fmt(clean(Math.floor((s / n) * 100) / 100))}… ≈ ${answer} min`,
        retryPart,
      )],
    };
  }
}

// kennwert-mittelwert-tabelle ------------------------------------------------------------

function freqTable(head: string, values: number[], counts: number[], products: boolean, prodMistake = true): Content {
  return {
    t: "table",
    head: products ? [[head], ["Anzahl"], [`${head} · Anzahl`]] : [[head], ["Anzahl"]],
    rows: values.map((v, i): Inline[][] => products
      ? [[String(v)], [String(counts[i])], [ng(v * counts[i], { width: 3, mistakes: prodMistake ? [{ value: v + counts[i], message: `Du hast ${v} und ${counts[i]} addiert. Multipliziere den Wert mit seiner Anzahl.`, why: `Der Wert ${v} kommt ${counts[i]}-mal vor und zählt deshalb ${counts[i]}-fach.`, next: `Rechne ${v} · ${counts[i]}.`, tag: "addiert statt multipliziert", row: i + 1 }] : [] })]]
      : [[String(v)], [String(counts[i])]]),
  };
}

/** Notenspiegel mit N Kindern, grob glockenförmig um eine Note zwischen 2 und 4 */
function bellGrades(rng: Rng, N: number): number[] {
  const center = 2 + 2 * rng();
  const raw = [1, 2, 3, 4, 5, 6].map((g) => Math.max(0.08, 1 - Math.abs(g - center) / 3) * (0.6 + 0.8 * rng()));
  const tot = sum(raw);
  const cs = raw.map((x) => Math.floor((x / tot) * N));
  let rest = N - sum(cs);
  while (rest > 0) { cs[Math.min(5, Math.max(0, Math.round(center) - 1 + randInt(rng, -1, 1)))]++; rest--; }
  return cs;
}

function mittelwertTabelle(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ctx = pick(rng, [
      { key: "tore", title: "Tore pro Spiel der Fußball-E-Jugend in der Hinrunde", head: "Tore", values: [1, 2, 3], unit: "Spiele" },
      { key: "geschwister", title: "Geschwister der Kinder in der 6d", head: "Geschwister", values: [0, 1, 2], unit: "Kinder" },
      { key: "haustiere", title: "Haustiere der Kinder in der Tier-AG", head: "Haustiere", values: [1, 2, 3], unit: "Kinder" },
      { key: "eis", title: "Eiskugeln pro Kind beim Ausflug", head: "Kugeln", values: [1, 2, 3], unit: "Kinder" },
      { key: "wurf", title: "Treffer mit 3 Würfen beim Basketball", head: "Treffer", values: [1, 2, 3], unit: "Kinder" },
      { key: "familie", title: "Kinder pro Familie bei den Kindern der 6a", head: "Kinder", values: [1, 2, 3], unit: "Familien" },
    ]);
    for (;;) {
      const counts = ctx.values.map(() => randInt(rng, 1, 10));
      const N = sum(counts);
      const S = sum(counts.map((c, i) => c * ctx.values[i]));
      if ((S * 10) % N !== 0 || counts[0] === counts[2]) continue;
      const plain = mean(ctx.values);
      const partialCount = counts[0] + counts[1];
      const meanVal = clean(S / N);
      const retryCounts = [counts[0], counts[1], partialCount].some((x) => sameDigits(x, S) || sameDigits(x, N) || sameDigits(x, meanVal)) ? undefined : `${counts[0]} + ${counts[1]} = ${partialCount}. Addiere dann die weiteren Anzahlen.`;
      return {
        context: ctx.key,
        intro: [text(`${ctx.title}:`)],
        steps: [
          stepW(
            "Multipliziere jeden Wert mit seiner Anzahl.",
            [freqTable(ctx.head, ctx.values, counts, true)],
            `Zur Zeile „${ctx.head}: ${ctx.values[0]}“ gehört die Anzahl ${counts[0]}. Was rechnest du mit den beiden Zahlen?`,
            ctx.values.map((v, i) => `${v} · ${counts[i]} = ${v * counts[i]}`).join(" · "),
            [W("Vorgehen", "Jeder Wert zählt so oft, wie er vorkommt: Wert mal Anzahl."), ...ctx.values.map((v, i) => W(`${ctx.head}: ${v}`, `${counts[i]}-mal der Wert ${v}.`, `${v} · ${counts[i]} = ${v * counts[i]}`))],
          ),
          stepW(
            "Berechne das arithmetische Mittel.",
            [
              text("Summe aller Werte: ", ng(S, { width: 3 })),
              text(`Anzahl (${ctx.unit}): `, ng(N, { width: 3, mistakes: [mkr(ctx.values.length, `Es gibt zwar ${ctx.values.length} Zeilen, aber mehr ${ctx.unit}. Addiere die Anzahlen.`, 1)] })),
              text("Mittelwert: ", ng(S / N, { width: 3, decimal: true, mistakes: [mkr(plain, "Du hast die Werte ohne ihre Häufigkeiten gemittelt. Jeder Wert zählt so oft, wie er vorkommt.", 3), { value: Math.round((S / ctx.values.length) * 100) / 100, message: `Teile durch die Anzahl aller ${ctx.unit}, nicht durch ${ctx.values.length}.`, row: 2, near: 0.01 }, ...roundedRemarks(clean(S / N))] })),
            ],
            `Addiere die Anzahlen in der Spalte, zum Beispiel ${counts[0]} und ${counts[1]}. Was ergibt das?`,
            `${S} : ${N} = ${fmt(clean(S / N))}`,
            [
              W("Summe", "Die Produkte aus Schritt 1 werden addiert: Das ist die Summe aller Werte.", `${ctx.values.map((v, i) => v * counts[i]).join(" + ")} = ${S}`),
              W("Anzahl", `Die Anzahlen werden addiert: Das ist die Zahl aller ${ctx.unit}.`, `${counts.join(" + ")} = ${N}`),
              W("Mittelwert", "Mittelwert = Summe aller Werte : Anzahl aller Werte.", `${S} : ${N} = ${fmt(clean(S / N))}`),
            ],
            retryCounts,
          ),
        ],
      };
    }
  }
  if (level === 2) {
    for (;;) {
      const N = pick(rng, [20, 25]);
      const cs = bellGrades(rng, N);
      const S = sum(cs.map((c, i) => c * (i + 1)));
      const m = clean(S / N);
      if (cs[0] === 0 && cs[5] === 0) continue;
      const cls = pick(rng, CLASSES6);
      const subject = pick(rng, ["der Mathearbeit", "der Englischarbeit", "der Deutscharbeit", "der Französischarbeit", "der Lateinarbeit", "des Biologietests"]);
      return {
        context: "noten-" + subject,
        intro: [text(`Notenspiegel ${subject} in der ${cls} (${N} Kinder):`)],
        steps: [
          stepW(
            "Berechne die Durchschnittsnote.",
            [freqTable("Note", [1, 2, 3, 4, 5, 6], cs, true), text("Durchschnitt: ", ng(m, { width: 5, decimal: true, mistakes: [mkr(3.5, "Du hast die Noten ohne ihre Häufigkeiten gemittelt. Jede Note zählt so oft, wie sie vorkommt.", 8), ...((S * 100) % 6 === 0 ? [mkr(clean(S / 6), `Teile durch die Anzahl der Kinder (${N}), nicht durch 6.`, 8)] : []), ...roundedRemarks(m)] }))],
            `Für Note 1 steht die Anzahl ${cs[0]}. Was rechnest du mit 1 und ${cs[0]}?`,
            `(${cs.map((c, i) => `${i + 1} · ${c}`).join(" + ")}) : ${N} = ${S} : ${N} = ${fmt(m)}`,
            [
              W("Vorgehen", `Multipliziere jede Note mit ihrer Anzahl, addiere alles und teile durch die Zahl der Kinder (${N}).`),
              ...cs.map((c, i) => W(`Note ${i + 1}`, `${c} ${c === 1 ? "Kind hat" : "Kinder haben"} diese Note.`, `${i + 1} · ${c} = ${(i + 1) * c}`)),
              W("Summe", "Die Produkte werden addiert.", `${cs.map((c, i) => (i + 1) * c).join(" + ")} = ${S}`),
              W("Durchschnitt", `Die Summe wird durch die Zahl der Kinder geteilt.`, `${S} : ${N} = ${fmt(m)}`),
            ],
          ),
          stepW(
            "Warum zählt jede Note so oft, wie sie vorkommt?",
            [withOptionNotes(choice(rng, "Weil der Notenspiegel angibt, wie viele Kinder diese Note haben.", ["Weil jede Note nur einmal vorkommen darf.", "Weil beim Mittelwert alle Noten gerundet werden."]), {
              "Weil jede Note nur einmal vorkommen darf.": "Genau umgekehrt: Jede Note darf mehrfach vorkommen und wird dann mehrfach gezählt.",
              "Weil beim Mittelwert alle Noten gerundet werden.": "Beim Mittelwert wird nicht gerundet – jede Note geht mit ihrer Häufigkeit ein.",
            }, 1)],
            `Die Note 1 hat die Anzahl ${cs[0]}. Warum zählt sie nicht nur einmal?`,
            "Jede Note zählt so oft, wie es die Anzahl in ihrer Zeile angibt.",
            [W("Vorgehen", "Die Anzahl in der Zeile gibt an, wie oft die Note vorkommt."), W("Bedeutung", "Deshalb wird jede Note mit ihrer Anzahl multipliziert.", "Note · Anzahl")],
          ),
        ],
      };
    }
  }
  const ctx = pick(rng, [
    { key: "dosen", title: "Dosenwerfen beim Schulfest: Punkte pro Kind (0 bis 10)", head: "Punkte", unit: "Kinder" },
    { key: "korb", title: "Treffer bei 10 Korbwürfen im Basketball-Training", head: "Treffer", unit: "Kinder" },
    { key: "quiz", title: "Richtige Antworten im Quiz mit 10 Fragen", head: "Richtige", unit: "Kinder" },
  ]);
  for (;;) {
    const N = pick(rng, [20, 25, 40, 50]);
    const values = Array.from({ length: 11 }, (_, i) => i);
    const center = randInt(rng, 4, 7);
    const raw = values.map((v) => Math.max(0.05, 1 - Math.abs(v - center) / 5) * (0.5 + rng()));
    const tot = sum(raw);
    const cs = raw.map((x) => Math.floor((x / tot) * N));
    let rest = N - sum(cs);
    while (rest > 0) { cs[Math.min(10, Math.max(0, center + randInt(rng, -2, 2)))]++; rest--; }
    const S = sum(cs.map((c, i) => c * i));
    if ((S * 100) % N !== 0) continue;
    const m = clean(S / N);
    const above = sum(cs.filter((_, i) => i > m));
    const atLeast = sum(cs.filter((_, i) => i >= m));
    const used = values.filter((_, i) => cs[i]);
    const firstRow = used.find((v) => v !== 0 && cs[v] > 1) ?? used.find((v) => v !== 0) ?? used[0];
    const prod = firstRow * cs[firstRow];
    const retryProd = sameDigits(prod, m) ? undefined : `${firstRow} · ${cs[firstRow]} = ${prod}. So rechnest du jede Zeile, dann addierst du.`;
    const retryAbove = [used[0], m].some((x) => sameDigits(x, above) || sameDigits(x, atLeast))
      ? undefined
      : used[0] === m
        ? `${used[0]} ist genau der Durchschnitt und zählt nicht mit. Prüfe so die anderen Zeilen.`
        : `${used[0]} ist ${used[0] > m ? "größer" : "kleiner"} als ${fmt(m)}. Zähle so die Anzahlen der Zeilen darüber.`;
    return {
      context: ctx.key,
      intro: [text(`${ctx.title}:`), freqTable(ctx.head, values, cs, false)],
      steps: [
        stepW(
          "Berechne das arithmetische Mittel.",
          [text("Mittelwert: ", ng(m, { width: 5, decimal: true, mistakes: [mkr(5, "Du hast die Werte 0 bis 10 ohne ihre Häufigkeiten gemittelt.", 3), ...((S * 100) % 11 === 0 ? [mkr(clean(S / 11), `Teile durch die Anzahl der ${ctx.unit} (${N}), nicht durch 11.`, 3)] : []), ...roundedRemarks(m)] }))],
          `Für den Wert ${used[0]} steht die Anzahl ${cs[used[0]]}. Was rechnest du mit beiden?`,
          `${used.map((v) => `${v} · ${cs[v]}`).join(" + ")} = ${S}; ${S} : ${N} = ${fmt(m)}`,
          [
            W("Vorgehen", `Multipliziere jeden Wert mit seiner Anzahl, addiere alles und teile durch ${N}.`),
            W("Produkte", "Jeder Wert zählt so oft, wie er vorkommt.", ...used.map((v) => `${v} · ${cs[v]} = ${v * cs[v]}`)),
            W("Summe", "Die Produkte werden addiert.", `${used.map((v) => v * cs[v]).join(" + ")} = ${S}`),
            W("Mittelwert", `Die Summe wird durch die Anzahl der ${ctx.unit} geteilt.`, `${S} : ${N} = ${fmt(m)}`),
          ],
          retryProd,
        ),
        stepW(
          `Wie viele ${ctx.unit} liegen über dem Durchschnitt?`,
          [text("Anzahl: ", ng(above, { width: 3, mistakes: [...(atLeast !== above ? [mkr(atLeast, `„Über dem Durchschnitt“ heißt: mehr als ${fmt(m)}. Wer genau ${fmt(m)} hat, zählt nicht.`, 1)] : []), mkr(N - above, "Das sind die Kinder, die nicht über dem Durchschnitt liegen.", 1)] }))],
          `Die Zeile „${ctx.head}: ${used[0]}“ hat die Anzahl ${cs[used[0]]}. Liegt dieser Wert über dem Mittelwert aus Schritt 1?`,
          `Werte über ${fmt(m)}: ${values.filter((v) => v > m && cs[v]).map((v) => cs[v]).join(" + ") || "0"} = ${above}`,
          [
            W("Vorgehen", `Suche die Zeilen mit einem Wert größer als der Mittelwert ${fmt(m)} und addiere ihre Anzahlen.`),
            W("Über dem Durchschnitt", `Nur Werte größer als ${fmt(m)} zählen, der Wert ${fmt(m)} selbst nicht.`, `${values.filter((v) => v > m && cs[v]).map((v) => cs[v]).join(" + ") || "0"} = ${above}`),
          ],
          retryAbove,
        ),
      ],
    };
  }
}

// kennwert-fehlender-wert ------------------------------------------------------------

function fehlenderWert(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES6);
  if (level === 1) {
    const ctx = pick(rng, [
      { key: "test", say: (x: string) => `${x} hat vier Vokabeltests geschrieben.`, what: "Punkte", lo: 8, hi: 24, unit: "Punkte", item: "im vierten Test" },
      { key: "kuchen", say: () => `Die 6c verkauft an vier Tagen Kuchen.`, what: "Einnahmen", lo: 18, hi: 60, unit: "€", item: "am vierten Tag" },
      { key: "wandern", say: () => `Auf der Klassenfahrt in den Harz wandert die 6a an vier Tagen.`, what: "Strecke", lo: 6, hi: 16, unit: "km", item: "am vierten Tag" },
      { key: "seil", say: (x: string) => `${x} springt viermal eine Minute Seil.`, what: "Sprünge", lo: 60, hi: 120, unit: "Sprünge", item: "beim vierten Versuch" },
      { key: "lesen", say: (x: string) => `${x} liest an vier Tagen in einem Buch.`, what: "Seiten", lo: 10, hi: 40, unit: "Seiten", item: "am vierten Tag" },
    ]);
    for (;;) {
      const known = vals(rng, 3, ctx.lo, ctx.hi);
      const m = randInt(rng, ctx.lo + 2, ctx.hi - 2);
      const x = 4 * m - sum(known);
      if (x < ctx.lo || x > ctx.hi || known.includes(x)) continue;
      return {
        context: ctx.key,
        intro: [text(`${ctx.say(name)} Im Durchschnitt waren es ${m} ${ctx.unit}. Die ersten drei Werte: ${known.join(", ")} ${ctx.unit}.`)],
        steps: [
          stepR(
            "Wie groß ist die Summe aller vier Werte?",
            [text("Summe: ", ng(4 * m, { width: 4, unit: ctx.unit, mistakes: [mk(sum(known), "Das ist nur die Summe der drei bekannten Werte."), mk(3 * m, "Es sind vier Werte, nicht drei.")] }))],
            `Der Durchschnitt ist ${m} ${ctx.unit}, es sind 4 Werte. Welche Summe gehört dazu?`,
            `4 · ${m} ${ctx.unit} = ${4 * m} ${ctx.unit}`,
          ),
          stepR(
            `Wie groß ist der Wert ${ctx.item}?`,
            [text(`${ctx.item.charAt(0).toUpperCase() + ctx.item.slice(1)}: `, ng(x, { width: 4, unit: ctx.unit, mistakes: [mk(m, "Das ist der Durchschnitt. Der fehlende Wert kann anders sein."), mk(4 * m, "Das ist die Summe aller vier Werte. Zieh die drei bekannten ab.")] }))],
            `Die drei bekannten Werte sind ${known.join(", ")}. Welche Summe ergibt sich daraus?`,
            `${4 * m} ${ctx.unit} − ${sum(known)} ${ctx.unit} = ${x} ${ctx.unit}`,
            known[0] + known[1] === x ? undefined : `${known[0]} + ${known[1]} = ${known[0] + known[1]} ${ctx.unit}. Ziehe dann alle drei bekannten Werte von der Summe ab.`,
          ),
        ],
      };
    }
  }
  if (level === 2) {
    const ctx = pick(rng, [
      { key: "basketball", start: (n: number, a: number) => `Die ${n} Kinder der Basketball-AG sind im Durchschnitt ${a} cm groß.`, add: "Ein neues Kind kommt dazu.", after: (b: number) => `Jetzt beträgt die Durchschnittsgröße ${b} cm.`, q: "Wie groß ist das neue Kind?", unit: "cm", lo: 140, hi: 165, span: [130, 175] },
      { key: "wandern", start: (n: number, a: number) => `Auf der Klassenfahrt ist die 6b an ${n} Tagen im Durchschnitt ${a} km gewandert.`, add: "Am nächsten Tag wandert sie noch einmal.", after: (b: number) => `Jetzt liegt der Durchschnitt bei ${b} km.`, q: "Wie weit ist sie am letzten Tag gewandert?", unit: "km", lo: 8, hi: 14, span: [3, 22] },
      { key: "quiz", start: (n: number, a: number) => `${name} hat in ${n} Quizrunden im Durchschnitt ${a} Punkte geholt.`, add: "Es folgt noch eine Runde.", after: (b: number) => `Danach liegt der Durchschnitt bei ${b} Punkten.`, q: "Wie viele Punkte hat die letzte Runde gebracht?", unit: "Punkte", lo: 8, hi: 14, span: [0, 20] },
      { key: "spendenlauf", start: (n: number, a: number) => `Beim Spendenlauf sind ${n} Kinder im Durchschnitt ${a} Runden gelaufen.`, add: "Ein Kind läuft nachträglich mit.", after: (b: number) => `Danach liegt der Durchschnitt bei ${b} Runden.`, q: "Wie viele Runden ist das Kind gelaufen?", unit: "Runden", lo: 10, hi: 18, span: [4, 30] },
      { key: "flohmarkt", start: (n: number, a: number) => `An ${n} Flohmarkt-Ständen der Klasse wurden im Durchschnitt ${a} € eingenommen.`, add: "Ein weiterer Stand rechnet ab.", after: (b: number) => `Jetzt beträgt der Durchschnitt ${b} €.`, q: "Wie viel hat der letzte Stand eingenommen?", unit: "€", lo: 20, hi: 45, span: [5, 80] },
    ]);
    for (;;) {
      const n = randInt(rng, 4, 9);
      const a = randInt(rng, ctx.lo, ctx.hi);
      const b = a + pick(rng, [-2, -1, 1, 2]);
      const x = (n + 1) * b - n * a;
      if (x < ctx.span[0] || x > ctx.span[1] || x === b) continue;
      return {
        context: ctx.key,
        intro: [text(`${ctx.start(n, a)} ${ctx.add} ${ctx.after(b)}`)],
        steps: [stepR(
          ctx.q,
          [text("neuer Wert: ", ng(x, { width: 4, unit: ctx.unit, mistakes: [mk(b, "Das ist der neue Durchschnitt, nicht der neue Wert."), mk((n + 1) * b, "Das ist die neue Summe. Zieh die alte Summe ab."), mk(b + (b - a), "Der neue Wert verändert den Durchschnitt aller Werte – rechne mit den Summen.")] }))],
          `Vorher: ${n} Werte mit Durchschnitt ${a} ${ctx.unit}. Welche Summe gehört dazu?`,
          `${n + 1} · ${b} ${ctx.unit} − ${n} · ${a} ${ctx.unit} = ${(n + 1) * b} ${ctx.unit} − ${n * a} ${ctx.unit} = ${x} ${ctx.unit}`,
          n * a === x ? undefined : `${n} · ${a} ${ctx.unit} = ${n * a} ${ctx.unit}. Rechne dann die neue Summe aus.`,
        )],
      };
    }
  }
  const ctx = pick(rng, [
    { key: "tempo", intro: (t: number, m: number, k: number, known: number[]) => `Vor der Schule wird bei ${t} Autos die Geschwindigkeit gemessen. Im Durchschnitt fuhren sie ${m} km/h. ${k} Autos fuhren ${known.join(", ")} km/h, die übrigen ${t - k} Autos waren alle gleich schnell.`, q: "Wie schnell waren diese Autos?", unit: "km/h", lo: 22, hi: 38 },
    { key: "spendenlauf", intro: (t: number, m: number, k: number, known: number[]) => `Beim Spendenlauf der Theater-AG laufen ${t} Kinder im Durchschnitt ${m} Runden. ${k} Kinder laufen ${known.join(", ")} Runden, die übrigen ${t - k} Kinder laufen gleich viele Runden.`, q: "Wie viele Runden laufen diese Kinder?", unit: "Runden", lo: 8, hi: 24 },
    { key: "pakete", intro: (t: number, m: number, k: number, known: number[]) => `Ein Paketbote hat ${t} Pakete dabei, im Durchschnitt wiegen sie ${m} kg. ${k} Pakete wiegen ${known.join(", ")} kg, die übrigen ${t - k} Pakete wiegen gleich viel.`, q: "Wie schwer ist jedes dieser Pakete?", unit: "kg", lo: 2, hi: 12 },
    { key: "taschengeld", intro: (t: number, m: number, k: number, known: number[]) => `${t} Freunde bekommen im Durchschnitt ${m} € Taschengeld im Monat. ${k} von ihnen bekommen ${known.join(", ")} €, die übrigen ${t - k} bekommen gleich viel.`, q: "Wie viel Taschengeld bekommen diese?", unit: "€", lo: 10, hi: 30 },
  ]);
  for (;;) {
    const t = randInt(rng, 7, 12);
    const k = randInt(rng, 3, 4);
    const u = t - k;
    const known = vals(rng, k, ctx.lo, ctx.hi);
    const m = randInt(rng, ctx.lo + 2, ctx.hi - 2);
    const rest = t * m - sum(known);
    if (rest % u !== 0) continue;
    const x = rest / u;
    if (x < ctx.lo || x > ctx.hi || x === m) continue;
    return {
      context: ctx.key,
      intro: [text(ctx.intro(t, m, k, known))],
      steps: [stepW(
        ctx.q,
        [text("jeweils: ", ng(x, { width: 4, unit: ctx.unit, mistakes: [mkr(rest, `Das ist die Summe für alle ${u} zusammen. Teile noch durch ${u}.`, 3), mkr(m, "Das ist der Durchschnitt aller Werte.", 3), ...(Number.isInteger(rest / t) ? [mkr(rest / t, `Teile durch die Zahl der gleichen Werte (${u}), nicht durch ${t}.`, 3)] : [])] }))],
        `Es sind ${t} Werte mit Durchschnitt ${m}. Welche Gesamtsumme ergibt sich?`,
        `${t} · ${m} ${ctx.unit} = ${t * m} ${ctx.unit}; ${t * m} ${ctx.unit} − ${sum(known)} ${ctx.unit} = ${rest} ${ctx.unit}; ${rest} ${ctx.unit} : ${u} = ${x} ${ctx.unit}`,
        [
          W("Vorgehen", `Aus dem Durchschnitt folgt die Gesamtsumme; davon werden die bekannten Werte abgezogen, der Rest wird auf die gleichen Werte verteilt.`),
          W("Gesamtsumme", `Summe = Durchschnitt · Anzahl aller Werte.`, `${t} · ${m} ${ctx.unit} = ${t * m} ${ctx.unit}`),
          W("Rest", `Von der Gesamtsumme zieht man die ${k} bekannten Werte ab.`, `${t * m} ${ctx.unit} − ${sum(known)} ${ctx.unit} = ${rest} ${ctx.unit}`),
          W("Gleiche Werte", `Der Rest verteilt sich gleichmäßig auf die ${u} übrigen Werte.`, `${rest} ${ctx.unit} : ${u} = ${x} ${ctx.unit}`),
        ],
        t * m === x ? undefined : `${t} · ${m} ${ctx.unit} = ${t * m} ${ctx.unit}. Ziehe dann die Summe der bekannten Werte ab.`,
      )],
    };
  }
}

// kennwert-deuten ------------------------------------------------------------------------

const EFFECT = ["wird größer", "wird kleiner", "bleibt gleich"];

interface Outlier { key: string; title: string; unit: string; lo: number; hi: number; out: [number, number]; noun: string }
const OUTLIERS: Outlier[] = [
  { key: "bus", title: "Verspätung des Schulbusses an # Tagen", unit: "min", lo: 0, hi: 5, out: [25, 45], noun: "Verspätung" },
  { key: "taschengeld", title: "Taschengeld im Monat in einer Freundesgruppe", unit: "€", lo: 10, hi: 25, out: [100, 150], noun: "Taschengeld" },
  { key: "test", title: "Punkte im Test (ein Kind war krank und hat abgebrochen)", unit: "Punkte", lo: 16, hi: 24, out: [1, 3], noun: "Punktzahl" },
  { key: "ballwurf", title: "Wurfweiten beim Ballwurf (ein Ball ist abgerutscht)", unit: "m", lo: 24, hi: 36, out: [3, 6], noun: "Wurfweite" },
  { key: "warten", title: "Wartezeit an der Eisdiele (einmal war der Automat kaputt)", unit: "min", lo: 2, hi: 6, out: [30, 40], noun: "Wartezeit" },
];

const POSSIBLE = [
  "Im Durchschnitt hat jede Familie 1,4 Kinder.",
  "Die Durchschnittsnote der Mathearbeit ist 2,75.",
  "Die Fußball-AG schießt im Durchschnitt 1,5 Tore pro Spiel.",
  "Eine App hat im Durchschnitt 4,3 von 5 Sternen.",
  "Der Mittelwert von 3, 5 und 10 ist 6.",
  "Im Mai lag die Höchsttemperatur im Durchschnitt bei 18,6 °C.",
  "Die Kinder der 6a lesen im Durchschnitt 12,5 Seiten pro Tag.",
  "In jedem Auto sitzen im Durchschnitt 1,3 Personen.",
  "Beim Würfeln war die durchschnittliche Augenzahl 3,4.",
  "Die Kinder der 6c haben im Durchschnitt 0,5 Haustiere.",
  "Der Mittelwert von 2, 2 und 5 ist 3.",
  "Die durchschnittliche Wartezeit an der Mensa lag bei 4,25 Minuten.",
];
const IMPOSSIBLE = [
  "Eine App hat im Durchschnitt 5,5 von 5 Sternen.",
  "Die Durchschnittsnote der Mathearbeit ist 0,9.",
  "Kein Kind hat mehr als zwei Geschwister, im Durchschnitt sind es aber 2,5.",
  "Im Test gab es höchstens 20 Punkte, der Durchschnitt lag bei 21 Punkten.",
  "Es war jeden Tag höchstens 20 °C warm, im Durchschnitt aber 23 °C.",
  "Der Mittelwert von 4, 6 und 8 ist 3.",
  "Beim Würfeln war die durchschnittliche Augenzahl 6,2.",
  "Das durchschnittliche Lieblingsfach der 6b ist Deutsch.",
  "Die durchschnittliche Lieblingsfarbe der Klasse ist Grün.",
  "Alle Kinder der Gruppe sind mindestens 140 cm groß, im Durchschnitt aber 135 cm.",
  "Der Mittelwert von 2, 2 und 2 ist 3.",
  "Niemand hat mehr als 10 Fehler gemacht, im Durchschnitt aber 11.",
];

const GENERIC_PAIR: Record<string, string> = {
  Maximum: "Suche in der Liste den größten Wert.",
  Minimum: "Suche in der Liste den kleinsten Wert.",
  Spannweite: "Rechne Maximum − Minimum.",
  Mittelwert: "Rechne Summe : Anzahl.",
  Modalwert: "Welcher Wert kommt in der Liste am häufigsten vor?",
};
const WORD_ITEMS = ["Das durchschnittliche Lieblingsfach der 6b ist Deutsch.", "Die durchschnittliche Lieblingsfarbe der Klasse ist Grün."];
function deuten(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES6);
  if (level === 1) {
    const ctx = pick(rng, KW.filter((c) => c.hi - c.lo <= 50));
    for (;;) {
      const n = randInt(rng, 6, 8);
      const counts = new Map<number, number>();
      const v = vals(rng, n, ctx.lo, ctx.hi);
      v.forEach((x) => counts.set(x, (counts.get(x) ?? 0) + 1));
      const top = Math.max(...counts.values());
      const modes = [...counts].filter(([, c]) => c === top).map(([x]) => x);
      if (top < 2 || modes.length !== 1 || sum(v) % n !== 0) continue;
      const kw = { Maximum: Math.max(...v), Minimum: Math.min(...v), Spannweite: Math.max(...v) - Math.min(...v), Mittelwert: sum(v) / n, Modalwert: modes[0] };
      const distractor = kw.Mittelwert + pick(rng, [-3, -2, -1, 1, 2, 3]);
      const nums = [...Object.values(kw), distractor];
      if (new Set(nums).size !== nums.length || distractor <= kw.Minimum || distractor >= kw.Maximum) continue;
      const right = [...nums].sort((x, y) => x - y).map(String);
      const left = Object.keys(kw) as (keyof typeof kw)[];
      const at = (key: keyof typeof kw) => left.indexOf(key);
      const val = (key: keyof typeof kw) => right.indexOf(String(kw[key]));
      const pairNotes: { left: keyof typeof kw; value: number; message: string }[] = [
        { left: "Maximum", value: kw.Minimum, message: "Das Maximum ist der größte Wert der Liste, nicht der kleinste." },
        { left: "Minimum", value: kw.Maximum, message: "Das Minimum ist der kleinste Wert der Liste, nicht der größte." },
        { left: "Spannweite", value: kw.Maximum, message: "Die Spannweite ist ein Unterschied (Maximum − Minimum), kein einzelner Wert der Liste." },
        { left: "Spannweite", value: kw.Minimum, message: "Die Spannweite ist ein Unterschied (Maximum − Minimum), kein einzelner Wert der Liste." },
        { left: "Mittelwert", value: distractor, message: "Der Mittelwert ist Summe : Anzahl – rechne noch einmal nach." },
        { left: "Mittelwert", value: kw.Modalwert, message: "Der Mittelwert ist nicht der häufigste Wert, sondern Summe : Anzahl." },
        { left: "Modalwert", value: kw.Mittelwert, message: "Der Modalwert ist der häufigste Wert – nicht Summe : Anzahl." },
        { left: "Modalwert", value: kw.Maximum, message: "Der Modalwert ist der Wert, der am häufigsten vorkommt, nicht der größte." },
      ];
      return {
        context: ctx.key,
        intro: [text(`${ctx.title(name)}:`), text(listLine(v, ctx.unit))],
        steps: [stepW(
          "Ordne jedem Kennwert seinen Wert zu. Eine Karte bleibt übrig.",
          [{
            t: "match", left, right, answer: left.map((key) => right.indexOf(String(kw[key]))),
            mistakes: left.flatMap((key) => right.map((_, r) => r).filter((r) => r !== val(key)).map((r) => ({
              left: at(key), right: r,
              message: pairNotes.find((p) => p.left === key && right.indexOf(String(p.value)) === r)?.message ?? GENERIC_PAIR[key],
            }))),
          }],
          `Beginne mit dem Maximum: Ist ${v[0]} der größte Wert der Liste?`,
          left.map((key) => `${key}: ${kw[key]}`).join(" · "),
          [
            W("Vorgehen", "Bestimme jeden Kennwert einzeln aus der Liste. Eine Karte passt zu keinem Kennwert."),
            W("Maximum", "Der größte Wert der Liste.", `Maximum: ${kw.Maximum}`),
            W("Minimum", "Der kleinste Wert der Liste.", `Minimum: ${kw.Minimum}`),
            W("Spannweite", "Maximum minus Minimum.", `${kw.Maximum} − ${kw.Minimum} = ${kw.Spannweite}`),
            W("Mittelwert", "Summe : Anzahl.", `${sum(v)} : ${n} = ${kw.Mittelwert}`),
            W("Modalwert", "Der Wert, der am häufigsten vorkommt.", `Modalwert: ${kw.Modalwert}`),
          ],
        )],
      };
    }
  }
  if (level === 2) {
    const ctx = pick(rng, KW.filter((c) => c.hi - c.lo >= 10 && c.hi - c.lo <= 60));
    for (;;) {
      const n = randInt(rng, 4, 6);
      const v = vals(rng, n, ctx.lo, ctx.hi);
      const m = sum(v) / n;
      const mx = Math.max(...v), mn = Math.min(...v);
      const kind = pick(rng, ["up", "down", "same"] as const);
      const cands = Array.from({ length: ctx.hi - ctx.lo + 11 }, (_, i) => ctx.lo - 5 + i).filter((x) => x >= 0 && (sum(v) + x) % (n + 1) === 0)
        .filter((x) => (kind === "up" ? x > m : kind === "down" ? x < m : x === m));
      if (!cands.length) continue;
      const x = pick(rng, cands);
      const m2 = (sum(v) + x) / (n + 1);
      const meanEff = x > m ? 0 : x < m ? 1 : 2;
      const spanEff = x > mx || x < mn ? 0 : 2;
      const retryMean2 = [sum(v), sum(v) + x].some((v0) => sameDigits(v0, m2))
        ? undefined
        : sameDigits(n + 1, m2)
          ? `Neu zusammen: ${sum(v)} + ${x} = ${sum(v) + x}. Teile dann durch die Anzahl aller Werte.`
          : `Neu zusammen: ${sum(v)} + ${x} = ${sum(v) + x}. Teile dann durch ${n + 1}.`;
      const meanNote = "Vergleiche den neuen Wert mit dem alten Mittelwert: Liegt er darüber, darunter oder genau darauf?";
      const spanNote = "Prüfe, ob der neue Wert außerhalb von Minimum und Maximum liegt – nur dann ändert sich die Spannweite.";
      return {
        context: ctx.key,
        intro: [text(`${ctx.title(name)}:`), text(listLine(v, ctx.unit)), text(`Es kommt noch der Wert ${x} ${ctx.unit} dazu.`)],
        steps: [stepR(
          "Wie ändern sich Mittelwert und Spannweite?",
          [
            text("Der Mittelwert ", selNotes(EFFECT, meanEff, Object.fromEntries(EFFECT.map((e) => [e, meanNote]))), "."),
            text("Die Spannweite ", selNotes(EFFECT, spanEff, Object.fromEntries(EFFECT.map((e) => [e, spanNote]))), "."),
            text("neuer Mittelwert: ", ng(m2, { width: 4, unit: ctx.unit, decimal: true, mistakes: [{ value: clean(Math.round(m * 10) / 10), message: "Das ist der alte Mittelwert (gerundet).", near: 0.05 }] })),
          ],
          `Vergleiche ${x} mit dem alten Mittelwert und mit Maximum und Minimum.`,
          `Alter Mittelwert ${Number.isInteger(m * 10) ? fmt(clean(m)) : "etwa " + fmt(Math.round(m * 10) / 10)}; ${x} ist ${x > m ? "größer" : x < m ? "kleiner" : "genauso groß"}. ${spanEff === 0 ? `${x} ist ein neues ${x > mx ? "Maximum" : "Minimum"}, die Spannweite wächst.` : `${x} liegt im Bereich von ${mn} bis ${mx}, die Spannweite bleibt.`} Neuer Mittelwert: ${sum(v) + x} : ${n + 1} = ${fmt(m2)}`,
          retryMean2,
        )],
      };
    }
  }
  if (rng() < 0.55) {
    const ctx = pick(rng, OUTLIERS);
    for (;;) {
      const n = randInt(rng, 7, 9);
      const v = vals(rng, n - 1, ctx.lo, ctx.hi);
      const o = randInt(rng, ctx.out[0], ctx.out[1]);
      const all = shuffle(rng, [...v, o]);
      const mAll = sum(all) / n, mRest = sum(v) / (n - 1);
      if (!Number.isInteger(mAll * 10) || !Number.isInteger(mRest * 10) || all.includes(mAll)) continue;
      const big = o > ctx.hi;
      const sumRest = sum(v);
      const retryRest = sameDigits(sumRest, mAll) || sameDigits(sumRest, mRest)
        ? undefined
        : sameDigits(n - 1, mAll) || sameDigits(n - 1, mRest)
          ? `Addiere die Werte ohne den Ausreißer: ${sumRest} ${ctx.unit}. Teile dann durch die Anzahl der verbleibenden Werte.`
          : `Ohne den Ausreißer bleiben ${n - 1} Werte. Addiere ihre Werte: ${sumRest}.`;
      const right = `Der Ausreißer ${o} ${ctx.unit} ${big ? "vergrößert" : "verkleinert"} den Mittelwert deutlich.`;
      const wrongA = `Ohne den Ausreißer wäre der Mittelwert ${big ? "größer" : "kleiner"}.`;
      const wrongB = "Die Spannweite ändert sich durch den Ausreißer nicht.";
      const wrongC = "Der Mittelwert ist einer der Werte aus der Liste.";
      return {
        context: ctx.key,
        intro: [text(`${ctx.title.replace("#", String(n))}:`), text(listLine(all, ctx.unit))],
        steps: [
          stepR(
            "Berechne den Mittelwert mit und ohne den Ausreißer.",
            [
              text("mit Ausreißer: ", ng(clean(mAll), { width: 5, unit: ctx.unit, decimal: true })),
              text("ohne Ausreißer: ", ng(clean(mRest), { width: 5, unit: ctx.unit, decimal: true, mistakes: [{ value: clean(Math.round((sum(v) / n) * 10) / 10), message: `Ohne den Ausreißer sind es nur noch ${n - 1} Werte.`, near: 0.05 }] })),
            ],
            `Der Ausreißer liegt weit weg von den anderen ${n} Werten. Wie viele bleiben ohne ihn?`,
            `${sum(all)} : ${n} = ${fmt(clean(mAll))} · ${sum(v)} : ${n - 1} = ${fmt(clean(mRest))}`,
            retryRest,
          ),
          stepR(
            "Welche Aussage stimmt?",
            [withOptionNotes(choice(rng, right, [wrongA, wrongB, wrongC]), {
              [wrongA]: "Vergleiche die beiden Mittelwerte aus Schritt 1: In welche Richtung verschiebt der Ausreißer den Mittelwert?",
              [wrongB]: "Der Ausreißer ist der größte oder der kleinste Wert der Liste: Was geschieht dann mit der Spannweite?",
              [wrongC]: "Ein Mittelwert muss kein Wert aus der Liste sein: Schau nach, ob dein Mittelwert in der Liste vorkommt.",
            })],
            `Vergleiche die Mittelwerte mit und ohne den Ausreißer ${o} ${ctx.unit}. Welcher ist größer?`,
            `${fmt(clean(mAll))} statt ${fmt(clean(mRest))}: Ein einzelner ${big ? "großer" : "kleiner"} Wert verschiebt den Mittelwert stark. Für eine typische ${ctx.noun} ist der Mittelwert ohne Ausreißer aussagekräftiger.`,
          ),
        ],
      };
    }
  }
  const nImp = pick(rng, [1, 2, 2, 3]);
  const imp = sample(rng, IMPOSSIBLE, nImp);
  const pos = sample(rng, POSSIBLE, 4 - nImp);
  const hasWords = imp.some((s) => WORD_ITEMS.includes(s));
  const posNote = "Diese Aussage ist möglich: Ein Mittelwert darf eine Kommazahl sein und liegt zwischen dem kleinsten und dem größten Wert.";
  const impNote = "Prüfe die Aussagen, die du nicht angekreuzt hast: Kann ein Mittelwert dort so aussehen?";
  const notes: Record<string, OptionNote> = {};
  pos.forEach((s) => { notes[s] = { message: posNote, row: 0 }; });
  imp.forEach((s, i) => { notes[s] = { message: impNote, row: i + 1 }; });
  return {
    context: "unmoeglich",
    steps: [
      stepW(
        "Welche Durchschnittswerte sind unmöglich?",
        [withOptionNotes(multiChoice(rng, imp, pos), notes)],
        "Prüfe die 4 Aussagen einzeln: Liegt der genannte Wert zwischen kleinstem und größtem Wert?",
        `Unmöglich: ${imp.map((s) => `„${s}“`).join(" ")} – ein Mittelwert liegt nie außerhalb von Minimum und Maximum${hasWords ? ", und von Wörtern (Fach, Farbe) kann man keinen Mittelwert bilden" : ""}.`,
        [
          W("Vorgehen", "Ein Mittelwert liegt immer zwischen dem kleinsten und dem größten Wert; Kommazahlen sind erlaubt. Einen Mittelwert gibt es nur von Zahlen."),
          ...imp.map((s) => W("Unmöglich", `„${s}“`, WORD_ITEMS.includes(s) ? "Wörter haben keinen Mittelwert." : "Der Mittelwert liegt außerhalb des möglichen Bereichs.")),
        ],
      ),
      stepW(
        "Was muss für jeden Mittelwert gelten?",
        [withOptionNotes(choice(rng, "Er liegt zwischen dem kleinsten und dem größten Wert.", ["Er muss selbst in der Datenliste vorkommen.", "Er ist immer eine ganze Zahl."]), {
          "Er muss selbst in der Datenliste vorkommen.": "Ein Mittelwert muss kein Wert aus der Liste sein – er kann zwischen den Werten liegen.",
          "Er ist immer eine ganze Zahl.": "Ein Mittelwert darf eine Kommazahl sein, zum Beispiel 1,5 Tore pro Spiel.",
        }, 1)],
        "Muss ein Mittelwert selbst in der Liste vorkommen? Kann er zwischen 2 Werten liegen?",
        "Der Mittelwert liegt immer zwischen dem kleinsten und dem größten Wert und darf eine Kommazahl sein.",
        [W("Vorgehen", "Der Mittelwert liegt immer zwischen dem kleinsten und dem größten Wert."), W("Merken", "Er darf eine Kommazahl sein und muss selbst nicht in der Liste vorkommen.")],
      ),
    ],
  };
}

// kennwert-vergleichen -----------------------------------------------------------------

function kwVergleichen(level: Level, rng: Rng): Draft {
  const [a, b] = twoNames(rng);
  if (level === 1) {
    const ctx = pick(rng, KW.filter((c) => c.better !== "none"));
    const same = rng() < 0.2;
    for (;;) {
      const n = randInt(rng, 4, 5);
      const va = vals(rng, n, ctx.lo, ctx.hi), vb = vals(rng, n, ctx.lo, ctx.hi);
      if (sum(va) % n || sum(vb) % n || (sum(va) === sum(vb)) !== same || va.join() === vb.join()) continue;
      const ma = sum(va) / n, mb = sum(vb) / n;
      const better = ma === mb ? "beide gleich gut" : (ctx.better === "high") === (ma > mb) ? a : b;
      const retryMean = sameDigits(sum(va), ma) || sameDigits(sum(va), mb) || sameDigits(sum(vb), ma) || sameDigits(sum(vb), mb)
        ? undefined
        : sameDigits(n, ma) || sameDigits(n, mb)
          ? `Für ${a} sind alle Werte zusammen ${sum(va)} ${ctx.unit}. Teile die Summe dann durch die Anzahl der Werte.`
          : `Für ${a} sind die ${n} Werte zusammen ${sum(va)} ${ctx.unit}. Teile die Summe dann durch ${n}.`;
      return {
        context: ctx.key,
        intro: [text(`${ctx.title(a)}: ${listLine(va, ctx.unit)}`), text(`${ctx.title(b)}: ${listLine(vb, ctx.unit)}`)],
        steps: [
          stepR(
            "Berechne für beide das arithmetische Mittel.",
            [text(`${a}: `, ng(ma, { width: 4, unit: ctx.unit, decimal: true, mistakes: [mk(sum(va), "Das ist die Summe. Teile noch durch die Anzahl.")] })), text(`${b}: `, ng(mb, { width: 4, unit: ctx.unit, decimal: true, mistakes: [mk(sum(vb), "Das ist die Summe. Teile noch durch die Anzahl.")] }))],
            `${a} hat ${n} Werte. Welche Summe ergeben sie?`,
            `${a}: ${sum(va)} ${ctx.unit} : ${n} = ${ma} ${ctx.unit} · ${b}: ${sum(vb)} ${ctx.unit} : ${n} = ${mb} ${ctx.unit}`,
            retryMean,
          ),
          stepR(
            "Wer war im Durchschnitt besser?",
            [withOptionNotes({ t: "choice", options: [a, b, "beide gleich gut"], answer: [better === a ? 0 : better === b ? 1 : 2] }, { [a]: ctx.better === "low" ? "Vergleiche die beiden Mittelwerte aus Schritt 1: Hier ist der kleinere besser." : "Vergleiche die beiden Mittelwerte aus Schritt 1: Hier ist der größere besser.", [b]: ctx.better === "low" ? "Vergleiche die beiden Mittelwerte aus Schritt 1: Hier ist der kleinere besser." : "Vergleiche die beiden Mittelwerte aus Schritt 1: Hier ist der größere besser.", "beide gleich gut": "Vergleiche die beiden Mittelwerte aus Schritt 1 noch einmal: Sind sie wirklich gleich?" })],
            `Vergleiche die Mittelwerte von ${a} und ${b} aus Schritt 1. Welcher ist größer?`,
            better === "beide gleich gut" ? "Beide haben denselben Mittelwert." : `${better} hat den ${ctx.better === "low" ? "kleineren" : "größeren"} Mittelwert.`,
          ),
        ],
      };
    }
  }
  if (level === 2) {
    const series = pick(rng, [
      { key: "quiz", title: "Punkte in fünf Quizrunden (höchstens 20 pro Runde):", head: "Runde" },
      { key: "korb", title: "Treffer bei fünf Trainings mit je 20 Korbwürfen:", head: "Training" },
      { key: "vokabeln", title: "Richtige Wörter in fünf Vokabeltests mit je 20 Wörtern:", head: "Test" },
      { key: "kopfrechnen", title: "Richtige Aufgaben in fünf Kopfrechenrunden mit je 20 Aufgaben:", head: "Runde" },
      { key: "torwand", title: "Treffer bei fünf Durchgängen mit je 20 Schüssen auf die Torwand:", head: "Durchgang" },
    ]);
    for (;;) {
      const m = randInt(rng, 9, 15);
      const same = rng() < 0.2;
      const spreadA = same ? randInt(rng, 3, 6) : randInt(rng, 1, 3), spreadB = same ? spreadA : randInt(rng, 5, 8);
      const mk5 = (s: number, inner: number) => { const d = [-s, -inner, 0, inner, s]; return shuffle(rng, d.map((x) => m + x)); };
      const [va, vb] = rng() < 0.5 ? [mk5(spreadA, Math.ceil(spreadA / 2)), mk5(spreadB, same ? 1 : Math.ceil(spreadB / 2))] : [mk5(spreadB, Math.ceil(spreadB / 2)), mk5(spreadA, same ? 1 : Math.ceil(spreadA / 2))];
      if (Math.max(...va, ...vb) > 20 || Math.min(...va, ...vb) < 0) continue;
      const ra = Math.max(...va) - Math.min(...va), rb = Math.max(...vb) - Math.min(...vb);
      const steady = ra < rb ? a : ra > rb ? b : "beide gleich";
      const retryFive = sameDigits(sum(va), m) || sameDigits(sum(va), ra) || sameDigits(sum(va), rb) || sameDigits(sum(vb), m) || sameDigits(sum(vb), ra) || sameDigits(sum(vb), rb)
        ? undefined
        : sameDigits(5, m) || sameDigits(5, ra) || sameDigits(5, rb)
          ? `Für ${a} sind alle Werte zusammen ${sum(va)}. Teile die Summe dann durch die Anzahl der Werte.`
          : `Für ${a} sind die 5 Werte zusammen ${sum(va)}. Teile die Summe dann durch 5.`;
      return {
        context: series.key,
        intro: [text(series.title), { t: "table", head: [["Name"], [`${series.head} 1`], ["2"], ["3"], ["4"], ["5"]], rows: [[[a], ...va.map((x): Inline[] => [String(x)])], [[b], ...vb.map((x): Inline[] => [String(x)])]] }],
        steps: [
          stepW(
            "Berechne Mittelwert und Spannweite.",
            [{ t: "table", head: [["Name"], ["Mittelwert"], ["Spannweite"]], rows: [
              [[a], [ng(m, { width: 3, mistakes: [mkr(sum(va), "Das ist die Summe. Teile noch durch die Anzahl.", 1)] })], [ng(ra, { width: 3, mistakes: [mkr(Math.max(...va), "Das ist der größte Wert. Zieh noch den kleinsten ab.", 1)] })]],
              [[b], [ng(m, { width: 3, mistakes: [mkr(sum(vb), "Das ist die Summe. Teile noch durch die Anzahl.", 2)] })], [ng(rb, { width: 3, mistakes: [mkr(Math.max(...vb), "Das ist der größte Wert. Zieh noch den kleinsten ab.", 2)] })]],
            ] }],
            `Für ${a}: Addiere zuerst die 5 Werte, zum Beispiel ${va[0]} und ${va[1]}. Welche Summe ergibt sich?`,
            `${a}: Mittelwert ${m}, Spannweite ${ra} · ${b}: Mittelwert ${m}, Spannweite ${rb}`,
            [
              W("Vorgehen", "Mittelwert = Summe : Anzahl (5 Werte). Spannweite = größter Wert − kleinster Wert."),
              W(a, `${va.join(", ")}`, `(${va.join(" + ")}) : 5 = ${sum(va)} : 5 = ${m}`, `${Math.max(...va)} − ${Math.min(...va)} = ${ra}`),
              W(b, `${vb.join(", ")}`, `(${vb.join(" + ")}) : 5 = ${sum(vb)} : 5 = ${m}`, `${Math.max(...vb)} − ${Math.min(...vb)} = ${rb}`),
            ],
            retryFive,
          ),
          stepR(
            "Wer war gleichmäßiger?",
            [withOptionNotes({ t: "choice", options: [a, b, "beide gleich"], answer: [steady === a ? 0 : steady === b ? 1 : 2] }, { [a]: "Vergleiche die Spannweiten aus Schritt 1: Die kleinere Spannweite heißt gleichmäßiger.", [b]: "Vergleiche die Spannweiten aus Schritt 1: Die kleinere Spannweite heißt gleichmäßiger.", "beide gleich": "Vergleiche die Spannweiten aus Schritt 1: Sind sie wirklich gleich?" })],
            `Vergleiche die 5 Werte von ${a} mit den 5 Werten von ${b}. Welche liegen enger beieinander?`,
            steady === "beide gleich" ? `Gleicher Mittelwert und gleiche Spannweite (${ra}) – nach diesen Kennwerten sind beide gleich gleichmäßig.` : `Gleicher Mittelwert, aber ${steady} hat die kleinere Spannweite (${Math.min(ra, rb)} statt ${Math.max(ra, rb)}) – die Ergebnisse schwanken weniger.`,
          ),
        ],
      };
    }
  }
  if (rng() < 0.5) {
    // Notenspiegel zweier Klassen
    for (;;) {
      const [A, B] = sample(rng, CLASSES6, 2).sort();
      const [NA, NB] = shuffle(rng, [20, 25]);
      const trap = rng() < 0.5;
      const ca = bellGrades(rng, NA), cb = bellGrades(rng, NB);
      const SA = sum(ca.map((c, i) => c * (i + 1))), SB = sum(cb.map((c, i) => c * (i + 1)));
      const ma = clean(SA / NA), mb = clean(SB / NB);
      if (Math.abs(ma - mb) < 0.1 || ca[0] === cb[0]) continue;
      const better = ma < mb ? A : B;
      const worse = better === A ? B : A;
      const moreOnes = ca[0] > cb[0] ? A : B;
      if (trap !== (moreOnes === worse)) continue; // Falle: mehr Einsen, aber schlechterer Durchschnitt
      const retryNote = (() => {
        for (let i = 0; i < ca.length; i++) {
          if (ca[i] === 0) continue;
          const product = ca[i] * (i + 1);
          if (Math.abs(product - ma) < 1e-9 || Math.abs(product - mb) < 1e-9) continue;
          return `Note ${i + 1} kommt ${ca[i]}-mal vor: ${ca[i]} · ${i + 1} = ${product}. Rechne so jede Note und addiere die Ergebnisse.`;
        }
        return undefined;
      })();
      return {
        context: "notenspiegel",
        intro: [text(`Notenspiegel derselben Mathearbeit in der ${A} (${NA} Kinder) und der ${B} (${NB} Kinder):`), { t: "table", head: [["Note"], ["1"], ["2"], ["3"], ["4"], ["5"], ["6"]], rows: [[[A], ...ca.map((c): Inline[] => [String(c)])], [[B], ...cb.map((c): Inline[] => [String(c)])]] }],
        steps: [
          stepR(
            "Berechne beide Durchschnittsnoten.",
            [text(`${A}: `, ng(ma, { width: 5, decimal: true, mistakes: [mk(3.5, "Jede Note zählt so oft, wie sie vorkommt."), ...roundedRemarks(ma)] })), text(`${B}: `, ng(mb, { width: 5, decimal: true, mistakes: [mk(3.5, "Jede Note zählt so oft, wie sie vorkommt."), ...roundedRemarks(mb)] }))],
            `In der ${A} hat Note 1 die Anzahl ${ca[0]}. Was rechnest du damit?`,
            `${A}: ${SA} : ${NA} = ${fmt(ma)} · ${B}: ${SB} : ${NB} = ${fmt(mb)}`,
            retryNote,
          ),
          stepR(
            "Welche Klasse hat im Durchschnitt besser abgeschnitten?",
            (() => {
              const optAlt = trap ? `Die ${worse}, denn dort gibt es mehr Einsen.` : `Die ${worse}, denn dort haben ${(worse === A ? NA : NB) === 25 ? "mehr" : "weniger"} Kinder mitgeschrieben.`;
              const optBig = `Die ${worse}, denn ihr Durchschnitt ist größer.`;
              const optSame = "Beide gleich gut, denn es war dieselbe Arbeit.";
              return [withOptionNotes(choice(rng, `Die ${better}, denn ihr Durchschnitt ist kleiner.`, [optAlt, optBig, optSame]), {
                [optAlt]: "Vergleiche die Durchschnittsnoten aus Schritt 1, nicht einzelne Noten oder die Anzahl der Kinder.",
                [optBig]: "Bei Noten ist ein kleinerer Durchschnitt besser – 1 ist die beste Note.",
                [optSame]: "Dieselbe Arbeit heißt nicht dasselbe Ergebnis – vergleiche die Durchschnitte aus Schritt 1.",
              }, 1)];
            })(),
            `Vergleiche die Notenspalten von ${A} und ${B}: Ist Note 1 besser oder Note 6?`,
            `${better}: ${fmt(Math.min(ma, mb))} ist besser als ${fmt(Math.max(ma, mb))}` + (trap ? ` – auch wenn die ${moreOnes} mehr Einsen hat.` : "."),
          ),
        ],
      };
    }
  }
  // Schätzungen zweier Gruppen
  const jar = pick(rng, [
    { key: "gummi", what: "Gummibärchen im Glas" },
    { key: "murmeln", what: "Murmeln im Glas" },
    { key: "bohnen", what: "Bohnen im Messbecher" },
  ]);
  for (;;) {
    const T = 10 * randInt(rng, 8, 25);
    const makeGroup = (spread: number, bias: number) => {
      const mode = T + bias;
      const others = Array.from({ length: 5 }, () => mode + 5 * randInt(rng, -spread, spread));
      return shuffle(rng, [mode, mode, mode, ...others]);
    };
    const ga = makeGroup(randInt(rng, 2, 4), 5 * randInt(rng, -2, 2));
    const gb = makeGroup(randInt(rng, 6, 10), 5 * randInt(rng, -6, 6));
    const modeOf = (g: number[]) => { const c = new Map<number, number>(); g.forEach((x) => c.set(x, (c.get(x) ?? 0) + 1)); const top = Math.max(...c.values()); const ms = [...c].filter(([, k]) => k === top); return ms.length === 1 ? ms[0][0] : null; };
    const moA = modeOf(ga), moB = modeOf(gb);
    if (moA === null || moB === null || moA === moB || Math.abs(moA - T) === Math.abs(moB - T)) continue;
    const ra = Math.max(...ga) - Math.min(...ga), rb = Math.max(...gb) - Math.min(...gb);
    if (ra === rb) continue;
    const cntA = (x: number) => ga.filter((y) => y === x).length;
    const jarAnswers = [moA, ra, moB, rb];
    const jarCount = (x: number) => (jarAnswers.some((v) => sameDigits(cntA(x), v)) ? undefined : cntA(x));
    const cnt0 = jarCount(ga[0]);
    const cnt1 = jarCount(ga[1]);
    const retryJar = ga[0] === ga[1]
      ? cnt0 === undefined
        ? `Zähle zuerst, wie oft ${ga[0]} vorkommt. Die häufigste Schätzung ist der Modalwert.`
        : `${ga[0]} kommt ${cnt0}-mal vor. Zähle so die übrigen Schätzungen.`
      : cnt0 === undefined || cnt1 === undefined
        ? `Zähle zuerst, wie oft ${ga[0]} und ${ga[1]} vorkommen. Die häufigste Schätzung ist der Modalwert.`
        : `${ga[0]} kommt ${cnt0}-mal vor, ${ga[1]} kommt ${cnt1}-mal vor. Zähle so die übrigen Schätzungen.`;
    const claims = [
      { s: `Der Modalwert von Gruppe A liegt näher an ${T} als der von Gruppe B.`, ok: Math.abs(moA - T) < Math.abs(moB - T) },
      ...(rng() < 0.5 ? [{ s: "Gruppe A hat einheitlicher geschätzt als Gruppe B.", ok: ra < rb }] : [{ s: "Gruppe B hat einheitlicher geschätzt als Gruppe A.", ok: rb < ra }]),
      { s: "Beide Gruppen haben dieselbe Spannweite.", ok: false },
      ...(() => { const g = pick(rng, ["A", "B"]); return [{ s: `In Gruppe ${g} hat mindestens ein Kind genau richtig geschätzt.`, ok: (g === "A" ? ga : gb).includes(T) }]; })(),
    ];
    if (!claims.some((c) => c.ok) || claims.every((c) => c.ok)) continue;
    return {
      context: jar.key,
      intro: [text(`Zwei Gruppen schätzen die Anzahl der ${jar.what}. Tatsächlich sind es ${T}.`), { t: "table", rows: [[["Gruppe A"], ...ga.map((x): Inline[] => [String(x)])], [["Gruppe B"], ...gb.map((x): Inline[] => [String(x)])]], rowHeads: true }],
      steps: [
        stepW(
          "Bestimme Modalwert und Spannweite beider Gruppen.",
          [{ t: "table", head: [["Gruppe"], ["Modalwert"], ["Spannweite"]], rows: [[["A"], [ng(moA, { width: 3, mistakes: [mkr(Math.max(...ga), "Das ist die größte Schätzung. Der Modalwert ist die häufigste.", 1)] })], [ng(ra, { width: 3, mistakes: [mkr(Math.max(...ga), "Das ist die größte Schätzung. Zieh noch die kleinste ab.", 1)] })]], [["B"], [ng(moB, { width: 3, mistakes: [mkr(Math.max(...gb), "Das ist die größte Schätzung. Der Modalwert ist die häufigste.", 2)] })], [ng(rb, { width: 3, mistakes: [mkr(Math.max(...gb), "Das ist die größte Schätzung. Zieh noch die kleinste ab.", 2)] })]]] }],
          `Beginne mit Gruppe A: Vergleiche die Schätzungen ${ga[0]} und ${ga[1]}. Kommt eine davon häufiger vor?`,
          `A: Modalwert ${moA}, Spannweite ${ra} · B: Modalwert ${moB}, Spannweite ${rb}`,
          [
            W("Vorgehen", "Modalwert: die häufigste Schätzung. Spannweite: größte Schätzung minus kleinste Schätzung."),
            W("Gruppe A", "Die häufigste Schätzung und der Abstand zwischen größter und kleinster.", `Modalwert: ${moA}`, `${Math.max(...ga)} − ${Math.min(...ga)} = ${ra}`),
            W("Gruppe B", "Die häufigste Schätzung und der Abstand zwischen größter und kleinster.", `Modalwert: ${moB}`, `${Math.max(...gb)} − ${Math.min(...gb)} = ${rb}`),
          ],
          retryJar,
        ),
        stepR(
          "Welche Aussagen stimmen?",
          [withOptionNotes(multiChoice(rng, claims.filter((c) => c.ok).map((c) => c.s), claims.filter((c) => !c.ok).map((c) => c.s)), Object.fromEntries(claims.map((c) => [c.s, c.ok
            ? "Prüfe die Aussagen, die du nicht angekreuzt hast, mit den Kennwerten aus Schritt 1."
            : /Spannweite/.test(c.s) ? "Vergleiche die beiden Spannweiten aus Schritt 1: Die kleinere heißt, die Schätzungen liegen enger beieinander."
              : /Modalwert/.test(c.s) ? "Vergleiche, wie weit jeder Modalwert von der richtigen Anzahl entfernt ist."
                : "Suche in der Tabelle: Kommt der richtige Wert in dieser Gruppe wirklich vor?"])))],
          `Nimm Gruppe A: Die Schätzungen reichen von ${Math.min(...ga)} bis ${Math.max(...ga)}. Wie breit ist die Spanne?`,
          `A: Modalwert ${moA} (${Math.abs(moA - T)} daneben), Spannweite ${ra} · B: Modalwert ${moB} (${Math.abs(moB - T)} daneben), Spannweite ${rb}`,
        ),
      ],
    };
  }
}

// ===========================================================================
// Streifzug: Mit Tabellenkalkulationen arbeiten
// ===========================================================================

interface SheetCtx { key: string; a: string; b: string; c: string; items: string[]; lo: number; hi: number; clo: number; chi: number; ordered?: boolean }
const SHEETS: SheetCtx[] = [
  { key: "ag", a: "AG", b: "Anmeldungen", c: "Plätze", items: ["Chor", "Theater", "Robotik", "Fußball", "Kunst", "Schach", "Tanz", "Garten"], lo: 6, hi: 28, clo: 12, chi: 30 },
  { key: "lesen", a: "Klasse", b: "Bücher", c: "Kinder", items: ["5a", "5b", "5c", "6a", "6b", "6c", "6d"], lo: 12, hi: 64, clo: 24, chi: 30, ordered: true },
  { key: "kiosk", a: "Ware", b: "verkauft", c: "Preis in ct", items: ["Brezel", "Apfel", "Brötchen", "Kakao", "Wasser", "Müsliriegel", "Banane"], lo: 8, hi: 45, clo: 40, chi: 150 },
  { key: "spendenlauf", a: "Name", b: "Runden", c: "Spende in €", items: NAMES6, lo: 6, hi: 24, clo: 5, chi: 40 },
  { key: "wetter", a: "Tag", b: "Temperatur in °C", c: "Regen in mm", items: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"], lo: 12, hi: 29, clo: 0, chi: 14, ordered: true },
  { key: "sportfest", a: "Name", b: "Punkte", c: "Weitsprung in cm", items: NAMES6, lo: 20, hi: 60, clo: 260, chi: 410 },
];

interface Sheet { ctx: SheetCtx; names: string[]; b: number[]; c: number[]; rows: (string | number)[][] }
function makeSheet(rng: Rng, k: number, distinct = true): Sheet {
  const ctx = pick(rng, SHEETS);
  const names = ctx.ordered ? ctx.items.slice(0, k) : sample(rng, ctx.items, k);
  let b: number[], c: number[];
  do {
    b = names.map(() => randInt(rng, ctx.lo, ctx.hi));
    c = names.map(() => randInt(rng, ctx.clo, ctx.chi));
  } while (distinct && (new Set([...b, ...c]).size < 2 * k));
  const rows: (string | number)[][] = [[ctx.a, ctx.b, ctx.c], ...names.map((name, i) => [name, b[i], c[i]])];
  return { ctx, names, b, c, rows };
}

// tabelle-zellbezug ---------------------------------------------------------------------

function zellbezug(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const sh = makeSheet(rng, randInt(rng, 5, 7));
    const col = pick(rng, ["B", "C"]);
    const i = randInt(rng, 0, sh.names.length - 1);
    const row = i + 2;
    const own = col === "B" ? sh.b : sh.c;
    const other = col === "B" ? sh.c : sh.b;
    return {
      context: sh.ctx.key,
      intro: [sheet(sh.rows)],
      steps: [
        stepR(
          `Welcher Wert steht in der Zelle ${col}${row}?`,
          [text(`${col}${row}: `, ng(own[i], { width: 4, mistakes: [mk(other[i], `Das steht in Spalte ${col === "B" ? "C" : "B"}. ${col}${row} heißt: Spalte ${col}, Zeile ${row}.`), ...(i > 0 ? [mk(own[i - 1], "Achte auf die Zeilennummer links.")] : []), ...(i < own.length - 1 ? [mk(own[i + 1], "Achte auf die Zeilennummer links.")] : [])] }))],
          `Gesucht ist ${col}${row}. Welche Spalte ist ${col}?`,
          `Spalte ${col}, Zeile ${row}: ${own[i]}`,
        ),
        stepW(
          `Was bedeutet die Angabe ${col}${row}?`,
          [withOptionNotes(choice(rng, `Spalte ${col}, Zeile ${row}.`, [`Zeile ${col}, Spalte ${row}.`, `Der ${row}. Buchstabe in Spalte ${col}.`]), {
            [`Zeile ${col}, Spalte ${row}.`]: "Der Buchstabe steht immer für die Spalte, die Zahl für die Zeile.",
            [`Der ${row}. Buchstabe in Spalte ${col}.`]: "Die Zahl ist keine Position im Alphabet, sondern die Zeilennummer.",
          }, 1)],
          `In ${col}${row}: Wofür steht ${col}, wofür steht ${row}?`,
          `${col}${row} heißt: Spalte ${col}, Zeile ${row}.`,
          [W("Vorgehen", "Der Buchstabe steht für die Spalte, die Zahl für die Zeile."), W("Beispiel", `${col}${row} liegt in Spalte ${col} und in Zeile ${row}.`)],
        ),
      ],
    };
  }
  if (level === 2) {
    const sh = makeSheet(rng, randInt(rng, 5, 7));
    const colIdx = randInt(rng, 0, 2);
    const i = randInt(rng, 0, sh.names.length - 1);
    const value = colIdx === 0 ? sh.names[i] : colIdx === 1 ? sh.b[i] : sh.c[i];
    const what = colIdx === 0 ? `„${value}“` : `die Zahl ${fmt(value as number)}`;
    return {
      context: sh.ctx.key,
      intro: [sheet(sh.rows)],
      steps: [stepR(
        `In welcher Zelle steht ${what}?`,
        [text("Zelle: Spalte ", sel(["A", "B", "C"], colIdx), ", Zeile ", ng(i + 2, { width: 2, mistakes: [mk(i + 1, "Die Kopfzeile ist Zeile 1 – zähle sie mit.")] }))],
        `Die Tabelle hat 3 Spalten. In welcher steht ${what}?`,
        `${what} steht in ${COLS[colIdx]}${i + 2}.`,
      )],
    };
  }
  const sh = makeSheet(rng, 7);
  const twoD = rng() < 0.35;
  let r1: number, r2: number, c1: number, c2: number;
  if (twoD) {
    c1 = 0; c2 = randInt(rng, 1, 2);
    r1 = randInt(rng, 2, 4); r2 = randInt(rng, r1 + 1, 8);
  } else {
    c1 = c2 = randInt(rng, 1, 2);
    r1 = randInt(rng, 2, 4); r2 = randInt(rng, r1 + 2, 8);
  }
  const range = `${COLS[c1]}${r1}:${COLS[c2]}${r2}`;
  const count = (c2 - c1 + 1) * (r2 - r1 + 1);
  const inCells: string[] = [];
  for (let c = c1; c <= c2; c++) for (let r = r1; r <= r2; r++) inCells.push(`${COLS[c]}${r}`);
  const outCells = [`${COLS[c1]}${r1 - 1}`, `${COLS[c2]}${r2 + 1}`, `${COLS[Math.min(c2 + 1, 3)]}${r1}`, `${COLS[c1]}${r2 + 2}`, `${COLS[c2]}${r1 - 1 >= 1 ? r1 - 1 : r2 + 3}`, ...(twoD ? [] : [`${COLS[c1 === 1 ? 2 : 1]}${r1 + 1}`])]
    .filter((x, idx, arr) => !inCells.includes(x) && arr.indexOf(x) === idx && Number(x.slice(1)) >= 1);
  const nRight = randInt(rng, 2, 4);
  const correct = sample(rng, inCells, nRight);
  const wrong = sample(rng, outCells, Math.min(6 - nRight, outCells.length));
  const cellOrder = (x: string) => COLS.indexOf(x[0]) * 100 + Number(x.slice(1));
  correct.sort((x, y) => cellOrder(x) - cellOrder(y));
  wrong.sort((x, y) => cellOrder(x) - cellOrder(y));
  return {
    context: sh.ctx.key,
    intro: [sheet(sh.rows)],
    steps: [
      stepR(
        `Wie viele Zellen gehören zum Bereich ${range}?`,
        [text("Anzahl: ", ng(count, { width: 3, mistakes: [mk((r2 - r1) * (c2 - c1 + 1), "Die erste und die letzte Zeile gehören auch dazu."), ...(twoD ? [mk(r2 - r1 + 1, "Der Bereich geht über mehrere Spalten.")] : [])] }))],
        `Der Bereich beginnt bei ${COLS[c1]}${r1} und endet bei ${COLS[c2]}${r2}. Wie viele Spalten und Zeilen sind es?`,
        twoD ? `${c2 - c1 + 1} Spalten · ${r2 - r1 + 1} Zeilen = ${count} Zellen` : `Zeilen ${r1} bis ${r2}: ${count} Zellen`,
        twoD ? `Der Bereich ist ${c2 - c1 + 1} Spalten breit. Zähle die Zeilen im Bereich und multipliziere beide Zahlen.` : undefined,
      ),
      stepR(
        `Welche Zellen gehören zum Bereich ${range}?`,
        [(() => {
          const opts = [...correct, ...wrong].sort((x, y) => cellOrder(x) - cellOrder(y));
          const notes: Record<string, string> = {};
          for (const x of wrong) notes[x] = `Der Bereich ${range} ist das Rechteck zwischen den beiden Eckzellen. Prüfe bei dieser Zelle Spalte und Zeile.`;
          for (const x of correct) notes[x] = "Es fehlt noch eine Zelle: Gehe alle Zellen im Rechteck zwischen den beiden Ecken durch.";
          return withOptionNotes({ t: "choice" as const, options: opts, answer: correct.map((x) => opts.indexOf(x)), multiple: true }, notes);
        })()],
        `Zähle vom Eck ${COLS[c1]}${r1} bis ${COLS[c2]}${r2}: Welche Zellen liegen auf dem Weg?`,
        `Dazu gehören ${list(correct)}; nicht dazu gehören ${list(wrong)}.`,
      ),
    ],
  };
}

// tabelle-formel-waehlen -------------------------------------------------------------------

interface CostCtx { key: string; title: string; total: string; count: string; each: string; eachQ: string; price: [number, number]; kids: [number, number] }
const COSTS: CostCtx[] = [
  { key: "kino", title: "Kinobesuch der 6b", total: "Kosten gesamt (€)", count: "Anzahl Kinder", each: "Eintritt pro Kind (€)", eachQ: "der Eintritt pro Kind", price: [5, 9], kids: [20, 30] },
  { key: "zoo", title: "Ausflug in den Zoo", total: "Kosten gesamt (€)", count: "Anzahl Kinder", each: "Eintritt pro Kind (€)", eachQ: "der Eintritt pro Kind", price: [6, 12], kids: [20, 30] },
  { key: "bus", title: "Busfahrt in den Harz", total: "Busfahrt gesamt (€)", count: "Anzahl Kinder", each: "Kosten pro Kind (€)", eachQ: "die Kosten pro Kind", price: [8, 15], kids: [20, 30] },
  { key: "hefte", title: "Hefte für die Klasse", total: "Kosten gesamt (€)", count: "Anzahl Hefte", each: "Preis pro Heft (€)", eachQ: "der Preis pro Heft", price: [1, 3], kids: [10, 40] },
  { key: "kletterhalle", title: "Besuch in der Kletterhalle", total: "Kosten gesamt (€)", count: "Anzahl Kinder", each: "Eintritt pro Kind (€)", eachQ: "der Eintritt pro Kind", price: [9, 14], kids: [15, 28] },
];

function formelWaehlen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ctx = pick(rng, COSTS);
    const p = randInt(rng, ctx.price[0], ctx.price[1]);
    const n = randInt(rng, ctx.kids[0], ctx.kids[1]);
    const start = randInt(rng, 1, 2);
    const divide = rng() < 0.45;
    const rows: (string | number)[][] = start === 2 ? [[ctx.title, ""]] : [];
    const r = (i: number) => start + i;
    let right: string, wrong: string[], question: string, ex: string;
    if (!divide) {
      rows.push([ctx.each, p], [ctx.count, n], [ctx.total, ""]);
      question = `Welche Formel gehört in B${r(2)}, damit die Gesamtkosten berechnet werden?`;
      right = `=B${r(0)}*B${r(1)}`;
      wrong = [`=B${r(0)}+B${r(1)}`, `=B${r(0)}/B${r(1)}`, `B${r(0)}*B${r(1)}`];
      ex = `Preis mal Anzahl: ${right}. In der Tabellenkalkulation ist * das Malzeichen, jede Formel beginnt mit =.`;
    } else {
      rows.push([ctx.total, p * n], [ctx.count, n], [ctx.each, ""]);
      question = `Welche Formel gehört in B${r(2)}, damit ${ctx.eachQ} berechnet wird?`;
      right = `=B${r(0)}/B${r(1)}`;
      wrong = [`=B${r(1)}/B${r(0)}`, `=B${r(0)}*B${r(1)}`, `B${r(0)}/B${r(1)}`];
      ex = `Gesamtkosten geteilt durch Anzahl: ${right}. Das Zeichen / bedeutet „geteilt durch“.`;
    }
    return {
      context: ctx.key,
      intro: [sheet(rows)],
      steps: [stepW(question, [withOptionNotes(choice(rng, right, wrong), Object.fromEntries(wrong.map((f, i) => [f, f.startsWith("=") ? (!divide ? [`Die Gesamtkosten sind Preis mal Anzahl, nicht Preis plus Anzahl.`, `Das Zeichen / heißt „geteilt durch“ – hier soll aber malgenommen werden.`][i] : [`Die Reihenfolge ist vertauscht: Was wird durch was geteilt?`, `Hier wird malgenommen. Gesucht ist ein Preis für eines: Wie kommt man vom Gesamtpreis auf den Einzelpreis?`][i]) : "Ohne = am Anfang rechnet die Zelle nicht, sie zeigt nur den Text."])), 1)], `In der Tabelle stehen ${p} und ${n}. Sollst du sie malnehmen oder teilen?`, ex,
        [W("Vorgehen", "In Formeln steht * für „mal“ und / für „geteilt durch“. Jede Formel beginnt mit =."), W("Formel", ex)])],
    };
  }
  if (level === 2) {
    const survey = pick(rng, SURVEYS.filter((s) => noDice(s) && s.labels.length >= 4));
    const k = randInt(rng, 4, Math.min(6, survey.labels.length));
    const labels = surveyLabels(rng, survey, k);
    const counts = labels.map(() => randInt(rng, 2, 12));
    const first = 2, last = k + 1, sumRow = k + 2;
    const rows: (string | number)[][] = [[survey.head, "Anzahl", "relative Häufigkeit"], ...labels.map((l, i) => [l, counts[i], ""]), ["Summe", "", ""]];
    const r = randInt(rng, first, last);
    return {
      context: survey.key,
      intro: [text(`Auswertung der Umfrage „${survey.topic}“:`), sheet(rows)],
      steps: [
        stepW(
          `Welche Formel berechnet in B${sumRow} die Summe?`,
          [withOptionNotes(choice(rng, `=SUMME(B${first}:B${last})`, [`=SUMME(B${first};B${last})`, `=SUMME(B${first}:B${sumRow})`, `=B${first}+B${last}`]), {
            [`=SUMME(B${first};B${last})`]: "Das Semikolon heißt „und“: Es werden nur diese zwei Zellen addiert.",
            [`=SUMME(B${first}:B${sumRow})`]: "Die Summenzelle darf nicht selbst im Bereich stehen – sie würde sich selbst addieren.",
            [`=B${first}+B${last}`]: "So werden nur zwei Zellen addiert. Wie gibst du einen ganzen Bereich an?",
          }, 1)],
          `Von B${first} bis B${last}: Wie viele Zellen umfasst der Bereich?`,
          `=SUMME(B${first}:B${last}) addiert alle Zellen von B${first} bis B${last}. Mit Semikolon würden nur zwei Zellen addiert.`,
          [W("Vorgehen", "Der Doppelpunkt heißt „bis“, das Semikolon heißt „und“."), W("Formel", `=SUMME(B${first}:B${last}) addiert alle Zellen von B${first} bis B${last}. Mit Semikolon würden nur zwei Zellen addiert.`)],
        ),
        stepW(
          `Welche Formel berechnet in C${r} die relative Häufigkeit von „${labels[r - 2]}“?`,
          [withOptionNotes(choice(rng, `=B${r}/B${sumRow}`, [`=B${sumRow}/B${r}`, `=B${r}*B${sumRow}`, `=B${r}/C${sumRow}`]), {
            [`=B${sumRow}/B${r}`]: "Zähler und Nenner sind vertauscht: Die Gesamtzahl steht unten.",
            [`=B${r}*B${sumRow}`]: "Ein Anteil entsteht durch Teilen, nicht durch Malnehmen.",
            [`=B${r}/C${sumRow}`]: `Die Gesamtzahl steht in Spalte B, nicht in Spalte C.`,
          }, 1)],
          `Die Anzahl steht in B${r}, die Gesamtzahl in B${sumRow}. Welche Zahl gehört in den Nenner?`,
          `=B${r}/B${sumRow}: Anzahl in B${r} geteilt durch die Summe in B${sumRow}.`,
          [W("Vorgehen", "Relative Häufigkeit = absolute Häufigkeit : Gesamtzahl."), W("Formel", `=B${r}/B${sumRow}: Anzahl in B${r} geteilt durch die Summe in B${sumRow}.`)],
        ),
        stepW(
          "Was bewirkt der Doppelpunkt in einem Bereich wie B2:B6?",
          [withOptionNotes(choice(rng, "Er umfasst alle Zellen von B2 bis B6.", ["Er umfasst nur die Zellen B2 und B6.", "Er teilt B2 durch B6."]), {
            "Er umfasst nur die Zellen B2 und B6.": "Für „und“ steht das Semikolon; der Doppelpunkt bedeutet „bis“.",
            "Er teilt B2 durch B6.": "Der Doppelpunkt beschreibt einen Bereich, das Geteilt-Zeichen ist /.",
          }, 1)],
          `Zwischen B${first} und B${last} liegen mehrere Zellen. Welche Zellen sind das?`,
          "B2:B6 umfasst alle Zellen von B2 bis B6.",
          [W("Vorgehen", "Der Doppelpunkt heißt „bis“."), W("Bereich", "Zwischen den beiden Eckzellen liegen alle Zellen des Bereichs.", "B2:B6 = B2, B3, B4, B5, B6")],
        ),
      ],
    };
  }
  const kind = pick(rng, ["copy", "copy", "fixed", "func", "func"] as const);
  if (kind === "func") {
    const ctx = pick(rng, [
      { key: "weitsprung", b: "Weite in cm", ask: [["den weitesten Sprung", "MAX"], ["den kürzesten Sprung", "MIN"], ["die durchschnittliche Weite", "MITTELWERT"]] },
      { key: "temperatur", b: "Temperatur in °C", ask: [["die höchste Temperatur", "MAX"], ["die niedrigste Temperatur", "MIN"], ["die Durchschnittstemperatur", "MITTELWERT"]] },
      { key: "spendenlauf", b: "Runden", ask: [["die meisten Runden", "MAX"], ["die wenigsten Runden", "MIN"], ["die durchschnittliche Rundenzahl", "MITTELWERT"]] },
    ]);
    const n = randInt(rng, 5, 8);
    const last = n + 1;
    const [what, fn] = pick(rng, ctx.ask);
    const others = ["MAX", "MIN", "MITTELWERT", "SUMME"].filter((f) => f !== fn);
    const gen1 = () => (ctx.key === "weitsprung" ? randInt(rng, 260, 410) : ctx.key === "temperatur" ? randInt(rng, 12, 29) : randInt(rng, 6, 24));
    const value = (f: string, xs: number[]) => (f === "MAX" ? Math.max(...xs) : f === "MIN" ? Math.min(...xs) : f === "MITTELWERT" ? sum(xs) / xs.length : sum(xs));
    let data: number[];
    // Keine Ablenker-Formel darf zufällig dasselbe Ergebnis liefern (z. B. =MAX(B2;B6), wenn das Maximum in B2 steht)
    do data = Array.from({ length: n }, gen1);
    while ([value(fn, [data[0], data[n - 1]]), ...others.map((f) => value(f, data))].some((x) => Math.abs(x - value(fn, data)) < 1e-9));
    const rows: (string | number)[][] = [["Nr.", ctx.b], ...data.map((d, i) => [i + 1, d])];
    return {
      context: ctx.key + "-" + fn,
      intro: [sheet(rows)],
      steps: [stepW(
        `Welche Formel liefert ${what}?`,
        (() => {
          const descr: Record<string, string> = { MAX: "den größten Wert", MIN: "den kleinsten Wert", MITTELWERT: "den Durchschnitt", SUMME: "die Summe" };
          const wrongFn = sample(rng, others, 2);
          const notes: Record<string, string> = { [`=${fn}(B2;B${last})`]: "Das Semikolon heißt „und“: Es werden nur die beiden Zellen B2 und B" + last + " betrachtet." };
          for (const f of wrongFn) notes[`=${f}(B2:B${last})`] = `${f} liefert ${descr[f]} – gesucht ist etwas anderes.`;
          return [withOptionNotes(choice(rng, `=${fn}(B2:B${last})`, [`=${fn}(B2;B${last})`, ...wrongFn.map((f) => `=${f}(B2:B${last})`)]), notes, 1)];
        })(),
        `Du brauchst ${fn === "MAX" ? "den größten Wert" : fn === "MIN" ? "den kleinsten Wert" : "den Durchschnitt"} aus B2 bis B${last}. Welche Tabellenfunktion liefert ihn?`,
        `=${fn}(B2:B${last}) wertet alle Zellen von B2 bis B${last} aus.`,
        [W("Vorgehen", "MAX liefert den größten Wert, MIN den kleinsten, MITTELWERT das arithmetische Mittel. Der Bereich wird mit : angegeben."), W("Formel", `=${fn}(B2:B${last}) wertet alle Zellen von B2 bis B${last} aus.`)],
      )],
    };
  }
  const k = randInt(rng, 4, 6);
  const sumRow = k + 2;
  const from = 2, to = randInt(rng, 3, k + 1);
  const survey = pick(rng, SURVEYS.filter((x) => noDice(x) && x.labels.length >= k));
  const labels = surveyLabels(rng, survey, k);
  const counts = labels.map(() => randInt(rng, 2, 12));
  const table = sheet([[survey.head, "Anzahl", "relative Häufigkeit"], ...labels.map((l, i) => [l, counts[i], ""]), ["Summe", sum(counts), ""]]);
  const D = "＄";
  if (kind === "copy") {
    return {
      context: "kopieren",
      intro: [table],
      steps: [stepW(
        `In C${from} steht die Formel =B${from}/B${D}${sumRow}. Sie wird nach unten kopiert. Welche Formel steht dann in C${to}?`,
        [withOptionNotes(choice(rng, `=B${to}/B${D}${sumRow}`, [`=B${to}/B${D}${sumRow + to - from}`, `=B${from}/B${D}${sumRow}`, `=B${to}/B${sumRow + to - from}`]), {
          [`=B${to}/B${D}${sumRow + to - from}`]: `Das Dollarzeichen hält die Zeile ${sumRow} fest – sie wandert beim Kopieren nicht mit.`,
          [`=B${from}/B${D}${sumRow}`]: `Der erste Bezug muss mitwandern: In C${to} gehört B${to} in den Zähler.`,
          [`=B${to}/B${sumRow + to - from}`]: "Hier fehlt das Dollarzeichen vor der Zeilennummer: Ohne Dollarzeichen wandert der Nenner mit nach unten.",
        }, 1)],
        `Die Formel steht in C${from} und wandert nach C${to}. Welche Zellbezüge sollen gleich bleiben?`,
        `B${from} wird zu B${to}, die Zeile ${sumRow} bleibt fest: =B${to}/B${D}${sumRow}.`,
        [W("Vorgehen", "Beim Kopieren ändern sich Bezüge ohne Dollarzeichen; ein Dollarzeichen vor der Zeilennummer hält die Zeile fest."), W("Kopieren", `B${from} wird zu B${to}, die Zeile ${sumRow} bleibt fest: =B${to}/B${D}${sumRow}.`)],
      )],
    };
  }
  return {
    context: "fester-bezug",
    intro: [table],
    steps: [stepW(
      `In B${sumRow} steht die Gesamtzahl. Welche Formel kann man in C${from} eintragen und für die relativen Häufigkeiten nach unten kopieren?`,
      [withOptionNotes(choice(rng, `=B${from}/B${D}${sumRow}`, [`=B${from}/B${sumRow}`, `=B${D}${from}/B${sumRow}`, `=B${sumRow}/B${D}${from}`]), {
        [`=B${from}/B${sumRow}`]: "Ohne Dollarzeichen wandert der Nenner beim Kopieren mit nach unten – er zeigt dann auf die falsche Zelle.",
        [`=B${D}${from}/B${sumRow}`]: "Hier ist der falsche Bezug fest: Es soll immer durch dieselbe Zelle geteilt werden.",
        [`=B${sumRow}/B${D}${from}`]: "Zähler und Nenner sind vertauscht: Die Gesamtzahl gehört in den Nenner.",
      }, 1)],
      `Die Gesamtzahl steht in Zeile ${sumRow}. Soll sie beim Kopieren mitwandern?`,
      `=B${from}/B${D}${sumRow}: B${from} wandert mit, die Gesamtzahl in Zeile ${sumRow} bleibt fest.`,
      [W("Vorgehen", "Beim Kopieren soll immer durch dieselbe Zelle geteilt werden; ein Dollarzeichen vor der Zeilennummer hält die Zeile fest."), W("Formel", `=B${from}/B${D}${sumRow}: B${from} wandert mit, die Gesamtzahl in Zeile ${sumRow} bleibt fest.`)],
    )],
  };
}

// tabelle-formel-ergebnis ------------------------------------------------------------------

function formelErgebnis(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const sh = makeSheet(rng, randInt(rng, 4, 5));
    const n = sh.names.length;
    const [i, j] = sample(rng, sh.names.map((_, x) => x), 2);
    const bi = sh.b[i], bj = sh.b[j];
    const op = pick(rng, ["+", "-", "+"] as const);
    const [x, y] = op === "-" && bi < bj ? [j, i] : [i, j];
    const vx = sh.b[x], vy = sh.b[y];
    const res = op === "+" ? vx + vy : vx - vy;
    const f = `=B${x + 2}${op}B${y + 2}`;
    const neighbor = sh.c[x];
    return {
      context: sh.ctx.key,
      intro: [sheet(sh.rows)],
      steps: [stepW(
        `In B${n + 3} steht die Formel ${f}. Welchen Wert zeigt die Zelle an?`,
        [text(`B${n + 3}: `, ng(res, { width: 4, mistakes: [mkr(op === "+" ? neighbor + sh.c[y] : Math.abs(neighbor - sh.c[y]), "Schau genau: Die Formel verwendet Zellen aus Spalte B, nicht aus Spalte C.", 1), mkr(op === "+" ? vx - vy : vx + vy, `Achte auf das Rechenzeichen ${op === "+" ? "+" : "−"}.`, 2)] }))],
        `Die Formel nennt B${x + 2} und B${y + 2}. Welche Zahlen stehen in diesen Zellen?`,
        `B${x + 2} = ${vx}, B${y + 2} = ${vy}: ${vx} ${op === "+" ? "+" : "−"} ${vy} = ${res}`,
        [
          W("Vorgehen", "Suche die Zellen aus der Formel in der Tabelle und rechne dann."),
          W("Zellen ablesen", `Die Formel verwendet B${x + 2} und B${y + 2}.`, `B${x + 2} = ${vx}`, `B${y + 2} = ${vy}`),
          W("Rechnen", `Die Formel verbindet die beiden Werte mit ${op === "+" ? "+" : "−"}.`, `${vx} ${op === "+" ? "+" : "−"} ${vy} = ${res}`),
        ],
        `Die Zellen enthalten ${vx} und ${vy}. Rechne damit ${vx} ${op === "+" ? "+" : "−"} ${vy}.`,
      )],
    };
  }
  if (level === 2) {
    for (;;) {
      const sh = makeSheet(rng, randInt(rng, 5, 7), false);
      const n = sh.names.length;
      const fn = pick(rng, ["SUMME", "MITTELWERT", "MAX", "MIN"] as const);
      let r1 = 2, r2 = n + 1;
      if (rng() < 0.5) { r1 = randInt(rng, 2, 3); r2 = randInt(rng, r1 + 2, n + 1); }
      const part = sh.b.slice(r1 - 2, r2 - 1);
      if (fn === "MITTELWERT") {
        const extra = sum(part) % part.length;
        if (extra) {
          const add = part.length - extra;
          if (sh.b[r2 - 2] + add > sh.ctx.hi) continue;
          sh.b[r2 - 2] += add;
          sh.rows[r2 - 1][1] = sh.b[r2 - 2];
        }
      }
      const p2 = sh.b.slice(r1 - 2, r2 - 1);
      const res = fn === "SUMME" ? sum(p2) : fn === "MITTELWERT" ? sum(p2) / p2.length : fn === "MAX" ? Math.max(...p2) : Math.min(...p2);
      const allB = sh.b;
      const a0 = p2[0], a1 = p2[1];
      const retryFn = fn === "MAX"
        ? a0 === a1
          ? `Die ersten beiden Werte sind beide ${a0}. Prüfe, ob ein anderer Wert größer ist.`
          : `${a0} und ${a1}: ${Math.max(a0, a1)} ist der größere. Prüfe so auch die übrigen Werte.`
        : fn === "MIN"
          ? a0 === a1
            ? `Die ersten beiden Werte sind beide ${a0}. Prüfe, ob ein anderer Wert kleiner ist.`
            : `${a0} und ${a1}: ${Math.min(a0, a1)} ist der kleinere. Prüfe so auch die übrigen Werte.`
          : a0 + a1 === res
            ? undefined
            : `${a0} + ${a1} = ${a0 + a1}. Addiere dann die übrigen Zahlen.`;
      return {
        context: sh.ctx.key + "-" + fn,
        intro: [sheet(sh.rows)],
        steps: [stepR(
          `Welchen Wert zeigt eine Zelle mit der Formel =${fn}(B${r1}:B${r2}) an?`,
          [text("Ergebnis: ", ng(res, { width: 4, decimal: fn === "MITTELWERT", mistakes: [
            ...(fn === "MITTELWERT" ? [mk(sum(p2), "Das ist die Summe. MITTELWERT teilt noch durch die Anzahl.")] : []),
            ...(r1 !== 2 || r2 !== n + 1 ? [mk(fn === "SUMME" ? sum(allB) : fn === "MAX" ? Math.max(...allB) : fn === "MIN" ? Math.min(...allB) : clean(sum(allB) / allB.length), `Nur die Zellen B${r1} bis B${r2} gehören dazu.`)] : []),
          ] }))],
          `In der Formel steht der Bereich B${r1}:B${r2}. Welche Zahlen stehen in diesen Zellen?`,
          `B${r1} bis B${r2}: ${p2.join(", ")} → ${fn === "SUMME" ? `Summe ${res}` : fn === "MITTELWERT" ? `${sum(p2)} : ${p2.length} = ${fmt(res)}` : fn === "MAX" ? `größter Wert ${res}` : `kleinster Wert ${res}`}`,
          retryFn,
        )],
      };
    }
  }
  for (;;) {
    const sh = makeSheet(rng, randInt(rng, 5, 6), false);
    const n = sh.names.length;
    const fn = pick(rng, ["SUMME", "SUMME", "MITTELWERT", "MAX"] as const);
    const target = n + 2;
    const i = randInt(rng, 0, n - 1);
    const old = sh.b[i];
    const nu = fn === "MAX" ? Math.max(...sh.b) + randInt(rng, 2, 9) : randInt(rng, sh.ctx.lo, sh.ctx.hi + 5);
    if (Math.abs(nu - old) < 3) continue;
    const after = [...sh.b]; after[i] = nu;
    const calc = (v: number[]) => (fn === "SUMME" ? sum(v) : fn === "MITTELWERT" ? sum(v) / v.length : Math.max(...v));
    const before = calc(sh.b), now = calc(after);
    if (!Number.isInteger(before * 10) || !Number.isInteger(now * 10) || before === now) continue;
    const who = sh.names[i];
    const diff = Math.abs(nu - old);
    const retryL3 = fn === "SUMME"
      ? diff === before || diff === now
        ? undefined
        : `${nu} ${nu > old ? "ist größer" : "ist kleiner"} als ${old}, die Summe ändert sich um ${diff}. Rechne damit den neuen Wert aus.`
      : fn === "MITTELWERT"
        ? [diff, sum(sh.b), sum(after), n].some((v0) => sameDigits(v0, before) || sameDigits(v0, now))
          ? undefined
          : `${sum(sh.b)} ${nu > old ? "+" : "−"} ${diff} = ${sum(after)}. Teile die neue Summe dann durch ${n}.`
        : undefined;
    return {
      context: sh.ctx.key + "-" + fn,
      intro: [sheet(sh.rows), text(`In B${target} steht =${fn}(B2:B${n + 1}).`)],
      steps: [stepR(
        `Der Wert für „${who}“ in B${i + 2} wird von ${old} auf ${nu} geändert. Was zeigt B${target} vorher und nachher?`,
        [
          text("vorher: ", ng(before, { width: 5, decimal: true })),
          text("nachher: ", ng(now, { width: 5, decimal: true, mistakes: [mk(before, "Die Formel rechnet nach der Änderung automatisch neu.")] })),
        ],
        fn === "SUMME" ? `B${i + 2}: ${old} wird zu ${nu}. Um wie viel ändert sich die Summe?` : fn === "MITTELWERT" ? `B${i + 2}: ${old} wird zu ${nu}. Welche neue Summe ergibt sich?` : `Ist ${nu} größer als alle anderen Werte?`,
        fn === "SUMME" ? `vorher ${before}; nachher ${before} ${nu > old ? "+" : "−"} ${Math.abs(nu - old)} = ${now}`
          : fn === "MITTELWERT" ? `vorher ${sum(sh.b)} : ${n} = ${fmt(clean(before))}; nachher ${sum(after)} : ${n} = ${fmt(clean(now))}`
            : `vorher ${before}; ${nu} ist größer als alle anderen Werte, also nachher ${now}`,
        retryL3,
      )],
    };
  }
}

// ===========================================================================

const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: [1, 2, 3], generate });

export const f6DatenBlocks: BlockDef[] = completeF6Blocks([
  block("haeufigkeit-relativ-berechnen", relativBerechnen),
  block("haeufigkeit-tabelle-ergaenzen", tabelleErgaenzen),
  block("haeufigkeit-vergleichen", vergleichen),
  block("haeufigkeit-veraenderung", veraenderung),
  block("haeufigkeit-fehler", fehler),
  block("kreisdiagramm-anteile-ablesen", anteileAblesen),
  block("kreisdiagramm-winkel-prozent", winkelProzent),
  block("kreisdiagramm-winkel-berechnen", winkelBerechnen),
  block("kreisdiagramm-zeichnen", kreisZeichnen),
  block("kreisdiagramm-anzahl-berechnen", anzahlBerechnen),
  block("diagramm-passend-waehlen", passendWaehlen),
  block("streifendiagramm", streifen),
  block("klassen-zuordnen-zaehlen", zuordnenZaehlen),
  block("klassen-grenzen-pruefen", grenzenPruefen),
  block("klassen-einteilung-waehlen", einteilungWaehlen),
  block("klassen-diagramm", klassenDiagramm),
  block("kennwert-max-min-spannweite", maxMin),
  block("kennwert-modalwert", modalwert),
  block("kennwert-mittelwert", mittelwert),
  block("kennwert-mittelwert-tabelle", mittelwertTabelle),
  block("kennwert-fehlender-wert", fehlenderWert),
  block("kennwert-deuten", deuten),
  block("kennwert-vergleichen", kwVergleichen),
  block("tabelle-zellbezug", zellbezug),
  block("tabelle-formel-waehlen", formelWaehlen),
  block("tabelle-formel-ergebnis", formelErgebnis),
]);
