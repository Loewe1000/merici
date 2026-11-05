// Jahrgang 12/13 · Kapitel 9.1 (Datei a): bernoulli-kette-erkennen, bernoulli-parameter-angeben,
// bernoulli-ergebnisse-notieren, bernoulli-pfadwahrscheinlichkeit, bernoulli-naehrung.
// Siehe scratchpad q/DESIGN-KAP9.md (9.1). Bausteine: util-k12-k9.ts, util-k12-k9a.ts, util-k12-k8.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import {
  type MOpt, type Rat, type WrongFrac,
  bf, blk, choiceFixed, choiceOpts, fml, nf, pick, pm, randInt, range, rMul, rPow, rSub, rat, R1,
  sample, shuffle,  text, until, wl, mt, rText,
} from "./util-k12-k8";
import { cnt, devOf, lifeOf, roundDec, safeRound } from "./util-k12-k9";
import { allSeqs, cntTex, dText, dTex, fr, frPow, frPowText, frText, mis, ones, seqTex, up, yesNo, step } from "./util-k12-k9a";

type Draft = ReturnType<BlockDef["generate"]>;

// ===========================================================================
// bernoulli-kette-erkennen

const COND = [
  { key: "two", text: "Jede Durchführung hat genau zwei Ergebnisse.", title: "Zwei Ergebnisse?" },
  { key: "same", text: "Die Trefferwahrscheinlichkeit ist immer gleich.", title: "Gleiche Trefferwahrscheinlichkeit?" },
  { key: "indep", text: "Die Durchführungen beeinflussen sich nicht.", title: "Unabhängig?" },
] as const;
type CondKey = (typeof COND)[number]["key"];

interface Sit {
  text: string;
  flags: Record<CondKey, boolean>;
  /** je Bedingung: Begründung, wenn erfüllt / wenn verletzt */
  yes: Record<CondKey, string>;
  no: Record<CondKey, string>;
}
const ALL_OK = { two: true, same: true, indep: true };
const fine = (flags: Partial<Record<CondKey, boolean>>): Record<CondKey, boolean> => ({ ...ALL_OK, ...flags });

function sit1(rng: Rng): Sit {
  const n = randInt(rng, 8, 20);
  const yes = rng() < 0.5;
  const same = { same: "Das Gerät bleibt gleich, die Wahrscheinlichkeit auch.", indep: "Das Gerät merkt sich keinen früheren Versuch." };
  if (yes) {
    const k = pick(rng, [0, 1, 2, 3, 4, 5]);
    const t = [
      { text: `Eine Münze wird ${n}-mal geworfen. Notiert wird, ob Zahl fällt.`, two: "Zahl oder Wappen." },
      { text: `Ein Würfel wird ${n}-mal geworfen. Notiert wird, ob eine Sechs fällt.`, two: "Sechs oder keine Sechs." },
      { text: `Ein Glücksrad mit einem roten, einem gelben und einem blauen Sektor gleicher Größe wird ${n}-mal gedreht. Notiert wird, ob der Zeiger auf Rot steht.`, two: "Rot oder nicht Rot." },
      { text: `Aus einer Urne mit roten und weißen Kugeln wird ${n}-mal eine Kugel gezogen und wieder zurückgelegt. Notiert wird, ob die Kugel rot ist.`, two: "Rot oder nicht rot." },
      { text: `Ein Kreisel mit den Feldern 1 bis 8 wird ${n}-mal gedreht. Notiert wird, ob eine gerade Zahl erscheint.`, two: "Gerade oder ungerade." },
      { text: `Ein Würfel wird ${n}-mal geworfen. Notiert wird, ob die Augenzahl größer als 4 ist.`, two: "Größer als 4 oder nicht." },
    ][k];
    return { text: t.text, flags: ALL_OK, yes: { two: t.two, ...same }, no: { two: "", same: "", indep: "" } };
  }
  const k = pick(rng, [0, 1, 2, 3, 4]);
  const t = [
    { text: `Ein Würfel wird ${n}-mal geworfen. Notiert wird die Augenzahl.`, no: "Es gibt sechs verschiedene Ergebnisse." },
    { text: `Ein Glücksrad mit einem roten, einem gelben und einem blauen Sektor wird ${n}-mal gedreht. Notiert wird die Farbe, auf der der Zeiger steht.`, no: "Es gibt drei verschiedene Ergebnisse." },
    { text: `Ein Kreisel mit den Feldern 1 bis 8 wird ${n}-mal gedreht. Notiert wird die Zahl.`, no: "Es gibt acht verschiedene Ergebnisse." },
    { text: `Aus einer Urne mit roten, weißen und grünen Kugeln wird ${n}-mal eine Kugel gezogen und zurückgelegt. Notiert wird die Farbe.`, no: "Es gibt drei verschiedene Ergebnisse." },
    { text: `Eine Münze wird ${n}-mal geworfen, notiert wird die Seite, die oben liegt, und die Zahl der Würfe bis zur ersten Zahl.`, no: "" },
  ][k];
  if (k === 4) return sit1(rng);
  const noted = k === 0 ? "die Augenzahl" : k === 2 ? "die Zahl" : "die Farbe";
  return { text: t.text, flags: fine({ two: false }), yes: { two: "", ...same }, no: { two: `${t.no} (notiert wird ${noted})`, same: "", indep: "" } };
}

function sit2(rng: Rng): Sit {
  const n = randInt(rng, 4, 8);
  const yes = rng() < 0.45;
  const ohne = { two: "Treffer oder kein Treffer.", same: "", indep: "" };
  if (yes) {
    const k = randInt(rng, 0, 3);
    const t = [
      { text: `Ein Glücksrad hat die Sektoren Rot (die Hälfte), Gelb und Blau (je ein Viertel). Es wird ${n + 2}-mal gedreht; notiert wird nur, ob Rot erscheint.`, two: "Rot oder nicht Rot." },
      { text: `Aus einem Skatblatt (32 Karten) wird eine Karte gezogen, notiert und wieder zurückgelegt; das Blatt wird neu gemischt. Das passiert ${n + 2}-mal, notiert wird, ob die Karte ein Herz ist.`, two: "Herz oder nicht Herz." },
      { text: `Ein Würfel wird ${n + 3}-mal geworfen. Notiert wird, ob die Augenzahl gerade ist.`, two: "Gerade oder ungerade." },
      { text: `Ein Schüler beantwortet ${n + 2} Fragen eines Tests durch reines Raten, jede Frage hat vier Antworten. Notiert wird, ob er richtig geraten hat.`, two: "Richtig oder falsch geraten." },
    ][k];
    return { text: t.text, flags: ALL_OK, yes: { two: t.two, same: "Die Wahrscheinlichkeit bleibt bei jeder Durchführung gleich.", indep: "Die Durchführungen beeinflussen sich nicht." }, no: { two: "", same: "", indep: "" } };
  }
  const k = randInt(rng, 0, 2);
  const N = pick(rng, [20, 24, 30, 40]);
  const M = pick(rng, [4, 6, 8, 10]);
  const t = [
    { text: `Aus einem Skatblatt (32 Karten) werden ${n} Karten nacheinander ohne Zurücklegen gezogen. Notiert wird, ob die Karte ein Herz ist.` },
    { text: `In einer Urne liegen ${N} Kugeln, davon ${M} rote. Es werden ${n} Kugeln nacheinander ohne Zurücklegen gezogen. Notiert wird, ob die Kugel rot ist.` },
    { text: `Aus einer Losbude mit ${N} Losen, darunter ${M} Gewinne, werden ${n} Lose nacheinander gezogen und nicht zurückgelegt. Notiert wird, ob es ein Gewinn ist.` },
  ][k];
  return {
    text: t.text, flags: fine({ same: false, indep: false }), yes: { two: ohne.two, same: "", indep: "" },
    no: { two: "", same: "Nach jedem Zug ändert sich, was noch im Behälter liegt: Die Trefferwahrscheinlichkeit wird kleiner oder größer.", indep: "Was vorher gezogen wurde, bestimmt, was noch gezogen werden kann." },
  };
}

const condOptions = (rng: Rng, s: Sit, mode: "ok" | "violated"): Content => {
  const target = (key: CondKey) => (mode === "ok" ? s.flags[key] : !s.flags[key]);
  const order = shuffle(rng, [...COND]);
  const msgs: Record<number, string> = {};
  order.forEach((c, i) => {
    if (target(c.key)) msgs[i] = mode === "ok" ? `Diese Bedingung ist erfüllt: ${s.yes[c.key]}` : `Diese Bedingung ist verletzt: ${s.no[c.key]}`;
    else msgs[i] = mode === "ok" ? `Diese Bedingung ist hier nicht erfüllt. ${s.no[c.key]}` : `Diese Bedingung ist hier erfüllt. ${s.yes[c.key]}`;
  });
  const opts: string[] = order.map((c) => c.text);
  const answer = order.flatMap((c, i) => (target(c.key) ? [i] : []));
  if (mode === "violated") {
    // „keine“ steht immer als letzte Option (bei einer Bernoulli-Kette richtig, wird dann nie angezeigt)
    opts.push("Keine, alle drei sind erfüllt.");
    if (answer.length === 0) answer.push(opts.length - 1);
    else msgs[opts.length - 1] = "Mindestens eine Bedingung ist verletzt.";
    if (answer.includes(opts.length - 1)) order.forEach((_, i) => { msgs[i] = "Diese Bedingung ist hier erfüllt."; });
  }
  return choiceFixed(opts, answer, msgs, true);
};

function worked(s: Sit): ReturnType<typeof wl>[] {
  return [
    ...COND.map((c) => wl(c.title, s.flags[c.key] ? `Ja. ${s.yes[c.key]}` : `Nein. ${s.no[c.key]}`)),
    wl("Ergebnis", Object.values(s.flags).every(Boolean) ? "Alle drei Bedingungen sind erfüllt: Es ist eine Bernoulli-Kette." : "Mindestens eine Bedingung ist verletzt: Es ist keine Bernoulli-Kette."),
  ];
}
const isKette = (s: Sit) => Object.values(s.flags).every(Boolean);

function ketteStufe1(rng: Rng): Draft {
  const s = sit1(rng);
  const ja = isKette(s);
  const violated = COND.filter((c) => !s.flags[c.key]).map((c) => c.title.replace("?", ""));
  const s1 = step(
    "Welche Bedingungen sind erfüllt?",
    [text(s.text), condOptions(rng, s, "ok")],
    "Prüfe jede Bedingung einzeln, an dem, was notiert wird, nicht an dem, was das Gerät kann.",
    ja ? "Alle drei Bedingungen sind erfüllt." : `Nicht erfüllt: ${violated.join(", ")}.`,
    worked(s),
  );
  const s2 = step(
    "Ist das eine Bernoulli-Kette?",
    [yesNo(ja, { ja: `Prüfe noch einmal die Bedingung „${violated[0]}?“: Sie ist hier nicht erfüllt.`, nein: "Alle drei Bedingungen sind erfüllt: Es gibt zwei Ergebnisse, die Wahrscheinlichkeit bleibt gleich, die Durchführungen sind unabhängig." })],
    "Eine Bernoulli-Kette braucht alle drei Bedingungen.",
    ja ? "Ja, eine Bernoulli-Kette." : "Nein, keine Bernoulli-Kette.",
    [wl("Entscheidung", ja ? "Alle drei Bedingungen gelten: ja." : "Eine Bedingung fehlt: nein.")],
  );
  return { steps: [s1, s2], context: `kette1 ${ja}` };
}

function ketteStufe2(rng: Rng): Draft {
  const s = sit2(rng);
  const ja = isKette(s);
  const s1 = step(
    "Ist das eine Bernoulli-Kette?",
    [text(s.text), yesNo(ja, { ja: "Prüfe die Bedingungen: Was liegt vor dem nächsten Zug noch im Behälter?", nein: "Alle drei Bedingungen sind erfüllt." })],
    "Prüfe die drei Bedingungen der Reihe nach.",
    ja ? "Ja, eine Bernoulli-Kette." : "Nein, keine Bernoulli-Kette.",
    worked(s),
  );
  const s2 = step(
    "Welche Voraussetzungen sind verletzt?",
    [condOptions(rng, s, "violated")],
    "Ändert sich nach dem ersten Zug, was im Behälter liegt?",
    "Verletzt sind die gleiche Trefferwahrscheinlichkeit und die Unabhängigkeit.",
    [wl("Gleiche Wahrscheinlichkeit?", `Nein. ${s.no.same}`), wl("Unabhängig?", `Nein. ${s.no.indep}`), wl("Zwei Ergebnisse?", `Ja. ${s.yes.two}`)],
  );
  s2.showIf = { step: 0, gap: 0, equals: [1] };
  return { steps: [s1, s2], context: `kette2 ${ja}` };
}

interface Sit3 { text: string; issue: "p" | "indep" | "two" | "ok"; why: string }
function ketteStufe3(rng: Rng): Draft {
  const n = randInt(rng, 10, 30);
  const pool: Sit3[] = [
    { text: `An ${n} aufeinanderfolgenden Tagen wird notiert, ob es regnet.`, issue: "indep", why: "Das Wetter von heute hängt vom Wetter von gestern ab." },
    { text: `Eine Spielerin wirft ${n} Freiwürfe nacheinander; nach einem Fehlwurf wird sie oft nervös.`, issue: "indep", why: "Ein Fehlwurf beeinflusst den nächsten Wurf." },
    { text: `Die ersten ${n} Teile nach dem Anfahren einer Maschine werden geprüft; die Maschine arbeitet am Anfang ungenauer.`, issue: "p", why: "Die Fehlerwahrscheinlichkeit sinkt im Verlauf." },
    { text: `Ein Kind übt ${n}-mal denselben Basketballwurf und wird dabei von Versuch zu Versuch besser.`, issue: "p", why: "Die Trefferwahrscheinlichkeit steigt im Verlauf." },
    { text: `In einem Wohnhaus werden ${Math.min(n, 12)} Personen nacheinander gefragt, ob sie sich in dieser Woche mit einer ansteckenden Grippe angesteckt haben; alle leben im selben Treppenhaus.`, issue: "indep", why: "Wer sich ansteckt, steckt die Nachbarn an." },
    { text: `Ein Fußballverein notiert in ${n} Spielen Sieg, Unentschieden oder Niederlage.`, issue: "two", why: "Es gibt drei mögliche Ergebnisse je Spiel." },
    { text: `Aus der laufenden Produktion von Leuchtdioden werden ${n} Stück zufällig entnommen und auf Fehler geprüft.`, issue: "ok", why: "Die Fehlerquote ist gleich, und die Teile sind unabhängig gefertigt." },
    { text: `Eine Schülerin beantwortet ${n} Fragen eines Tests mit je vier Antworten durch reines Raten.`, issue: "ok", why: "Jede Frage hat dieselbe Ratewahrscheinlichkeit, die Antworten beeinflussen sich nicht." },
    { text: `Aus einem sehr großen Lager mit Schrauben werden ${Math.min(n, 15)} Stück zufällig entnommen und ohne Zurücklegen geprüft.`, issue: "ok", why: "Das Lager ist so groß, dass sich die Wahrscheinlichkeit kaum ändert." },
    { text: `Eine Münze wird ${n}-mal geworfen. Notiert wird, ob Zahl fällt.`, issue: "ok", why: "Gleiche Münze, gleiche Wahrscheinlichkeit, unabhängige Würfe." },
  ];
  const s = pick(rng, rng() < 0.65 ? pool.filter((x) => x.issue !== "ok") : pool.filter((x) => x.issue === "ok"));
  const OPTS: { issue: Sit3["issue"]; text: string; msg: string }[] = [
    { issue: "p", text: "Die Trefferwahrscheinlichkeit ändert sich im Verlauf.", msg: "Hier bleibt die Wahrscheinlichkeit gleich. Prüfe, ob sich die Durchführungen beeinflussen." },
    { issue: "indep", text: "Die Durchführungen beeinflussen sich.", msg: "Hier sind die Durchführungen unabhängig voneinander. Prüfe, ob sich die Wahrscheinlichkeit ändert." },
    { issue: "two", text: "Es gibt mehr als zwei Ergebnisse.", msg: "Pro Durchführung gibt es genau zwei Ergebnisse. Prüfe die beiden anderen Bedingungen." },
    { issue: "ok", text: "Die Annahmen sind näherungsweise erfüllt.", msg: "Dieses Modell passt nicht gut: Eine Annahme ist fragwürdig." },
  ];
  const opts1: MOpt[] = OPTS.map((o) => {
    const msg = o.issue !== "p" || s.issue === "p" ? o.msg
      : s.issue === "indep" ? `Nicht die Trefferwahrscheinlichkeit, sondern die Abhängigkeit ist hier das Problem: ${s.why}`
        : s.issue === "two" ? "Hier gibt es mehr als zwei Ergebnisse; auf die Trefferwahrscheinlichkeit kommt es nicht an."
          : "Hier bleibt die Wahrscheinlichkeit gleich; alle drei Bedingungen sind erfüllt.";
    return { text: o.text, ok: o.issue === s.issue, msg };
  });
  const s1 = step(
    "Welche Aussage über das Modell der Bernoulli-Kette trifft hier zu?",
    [text(s.text), choiceOpts(rng, opts1)],
    "Was weißt du vor dem nächsten Versuch aus den bisherigen? Bleibt die Wahrscheinlichkeit gleich?",
    s.why,
    [wl("Prüfung", s.why), wl("Ergebnis", s.issue === "ok" ? "Die drei Bedingungen sind näherungsweise erfüllt." : "Eine Bedingung der Bernoulli-Kette ist hier fragwürdig.")],
  );
  const good = s.issue === "ok";
  const opts2: MOpt[] = [
    { text: "Die Werte sind brauchbar, weil das Modell gut passt.", ok: good, msg: "Das Modell passt hier nicht gut. Rechnen kann man, aber die Werte sind dann nur grobe Näherungen." },
    { text: "Die Werte sind nur grobe Näherungen, weil das Modell nicht gut passt.", ok: !good, msg: "Hier sind die Annahmen gut erfüllt: Die Werte sind brauchbar." },
    { text: "Die Werte sind in jedem Fall exakt.", ok: false, msg: "Die Rechnung gilt nur, wenn die Annahmen gelten." },
    { text: "Mit der Binomialverteilung kann man hier nicht rechnen.", ok: false, msg: "Rechnen kann man immer. Ob das Ergebnis zur Wirklichkeit passt, hängt vom Modell ab." },
  ];
  const s2 = step(
    "Was folgt für die Rechnung mit der Binomialverteilung?",
    [choiceOpts(rng, opts2)],
    "Eine Rechnung ist nur so gut wie die Annahmen des Modells.",
    good ? "Das Modell passt: Die Werte sind brauchbar." : "Das Modell passt schlecht: Die Werte sind nur Näherungen.",
    [wl("Folgerung", good ? "Alle Annahmen gelten näherungsweise: Die berechneten Wahrscheinlichkeiten sind brauchbar." : "Eine Annahme ist fragwürdig: Die berechneten Wahrscheinlichkeiten sind nur grobe Näherungen.")],
  );
  return { steps: [s1, s2], context: `kette3 ${s.issue}` };
}
export const ketteBlock: BlockDef = blk("bernoulli-kette-erkennen", (level, rng) => (level === 1 ? ketteStufe1(rng) : level === 2 ? ketteStufe2(rng) : ketteStufe3(rng)));

// ===========================================================================
// bernoulli-parameter-angeben

function xChoice(rng: Rng, right: string, trialPl: string, opposite: string): Content {
  const opts: MOpt[] = [
    { text: up(right), ok: true },
    { text: `Die Anzahl der ${trialPl}`, ok: false, msg: `Die Zahl der ${trialPl} steht von Anfang an fest: Das ist n, nicht X.` },
    { text: up(opposite), ok: false, msg: "X zählt die Treffer, nicht die Nieten." },
    { text: "Die Wahrscheinlichkeit, dass in einer einzelnen Durchführung ein Treffer eintritt", ok: false, msg: "X zählt Treffer. Eine Wahrscheinlichkeit ist eine Zahl zwischen 0 und 1, keine Anzahl." },
    { text: "Die Stelle der Kette, an der der erste Treffer vorkommt", ok: false, msg: "X zählt, wie viele Treffer es insgesamt gibt, nicht wann der erste kommt." },
    { text: "Die Reihenfolge der Treffer", ok: false, msg: "X zählt nur, wie viele Treffer es gibt, nicht wann sie kommen." },
  ];
  const wrongs = shuffle(rng, opts.slice(1)).slice(0, 3);
  return choiceOpts(rng, [opts[0], ...wrongs]);
}

function parameterStufe1(rng: Rng): Draft {
  const dev = devOf(rng);
  const n = randInt(rng, 5, 12);
  const intro = [text(`${dev.setup(n)} Treffer ist ${dev.hit}.`)];
  const s1 = step("Was zählt X?", [xChoice(rng, dev.xCount, dev.trialPl, `die Anzahl der ${dev.trialPl} ohne Treffer`)], "Was wird gezählt: die Treffer oder die Durchführungen?", `X zählt ${dev.xCount}.`,
    [wl("Treffer zählen", `X zählt, wie oft ein Treffer fällt: ${dev.xCount}.`)]);
  const s2 = step("Wie lang ist die Kette? Gib n an.", [text("n = ", nf(n))], `Wie oft wird der Versuch durchgeführt?`, `n = ${n}`,
    [wl("Länge", `Es gibt ${n} ${dev.trialPl}.`, `n=${n}\\,\\text{${dev.trialPl}}`)]);
  const q = rSub(R1, dev.p);
  const wrong: WrongFrac[] = [[rat(1, n), `1/${n} ist 1 durch die Zahl der ${dev.trialPl}. Die Trefferwahrscheinlichkeit gehört zu einer einzelnen Durchführung.`], [q, "Das ist die Wahrscheinlichkeit für keinen Treffer."]];
  const s3 = step("Wie groß ist die Trefferwahrscheinlichkeit p? Gib sie als Bruch an.", [text("p = ", bf(dev.p, wrong))],
    "Wie viele gleich wahrscheinliche Möglichkeiten gibt es bei einer Durchführung, wie viele davon sind Treffer?",
    `p = ${frText(dev.p)}`,
    [wl("Trefferwahrscheinlichkeit", "Günstige Möglichkeiten durch alle Möglichkeiten einer einzelnen Durchführung.", `p=${fr(dev.p)}`)]);
  return { intro, steps: [s1, s2, s3], context: `par1 ${dev.id}` };
}

function parameterStufe2(rng: Rng): Draft {
  if (rng() < 0.5) {
    const { c, p, n } = lifeOf(rng);
    const pd = p / 100;
    const intro = [text(`${c.rate(`${p} %`)} Man betrachtet ${n} ${c.unit}. X zählt ${c.xCount}.`)];
    const s1 = step("Welche Zahl ist die Länge n der Kette?", [text("n = ", nf(n))], "Wie viele Durchführungen werden betrachtet?", `n = ${n}`,
      [wl("Länge", `Es werden ${n} ${c.unit} betrachtet.`, `n=${n}\\,\\text{${c.unit}}`)]);
    const s2 = step("Wie groß ist die Trefferwahrscheinlichkeit p? Schreibe sie als Dezimalzahl.", [text("p = ", nf(pd, { decimal: true, mistakes: [
      pm(p, "Eine Wahrscheinlichkeit liegt zwischen 0 und 1.", "Prozent werden in eine Dezimalzahl umgerechnet.", "Teile den Prozentwert durch 100."),
      pm(1 - pd, "Das ist die Wahrscheinlichkeit für das Gegenteil.", "Treffer ist der Fall, den X zählt.", "Lies noch einmal, was X zählt."),
    ] }))], "Wie rechnet man Prozent in eine Dezimalzahl um?", `p = ${dText(pd)}`,
    [wl("Prozent umrechnen", "Prozent bedeutet „von hundert“.", `p=${p}\\,\\%=\\frac{${p}}{100}=${dTex(pd)}`)]);
    const sx = step("Was zählt X?", [xChoice(rng, c.xCount, c.unit, c.yCount)], "Was wird gezählt: die Treffer oder alle Durchführungen?", `X zählt ${c.xCount}.`,
      [wl("Treffer zählen", `X zählt ${c.xCount}.`)]);
    return { intro, steps: [sx, s1, s2], context: `par2 ${c.id}` };
  }
  const dev = devOf(rng, (d) => d.id === "rad");
  const n = randInt(rng, 5, 12);
  const intro = [text(`${dev.setup(n)} Treffer ist ${dev.hit}.`)];
  const sx = step("Was zählt X?", [xChoice(rng, dev.xCount, dev.trialPl, `die Anzahl der ${dev.trialPl} ohne Treffer`)], "Was wird gezählt: die Treffer oder alle Durchführungen?", `X zählt ${dev.xCount}.`,
    [wl("Treffer zählen", `X zählt ${dev.xCount}.`)]);
  const s1 = step("Wie lang ist die Kette? Gib n an.", [text("n = ", nf(n))], "Wie oft wird gedreht?", `n = ${n}`, [wl("Länge", `Es gibt ${n} ${dev.trialPl}.`, `n=${n}\\,\\text{${dev.trialPl}}`)]);
  const q = rSub(R1, dev.p);
  const deg = Number(/Mittelpunktswinkel (\d+)°/.exec(dev.setup(n))![1]);
  const s2 = step("Wie groß ist die Trefferwahrscheinlichkeit p? Gib sie als Bruch an.", [text("p = ", bf(dev.p, [[q, "Das ist die Wahrscheinlichkeit für das Gegenteil."], [rat(1, n), "Die Trefferwahrscheinlichkeit gehört zu einer einzelnen Drehung."]]))],
    "Der volle Kreis hat 360°. Welcher Anteil davon gehört zum Treffer-Sektor?", `p = ${frText(dev.p)}`,
    [wl("Anteil des Kreises", "Der Winkel des Sektors geteilt durch den Vollwinkel.", `p=\\frac{${deg}^\\circ}{360^\\circ}=${fr(dev.p)}`)]);
  return { intro, steps: [sx, s1, s2], context: "par2 rad" };
}

function parameterStufe3(rng: Rng): Draft {
  const { c, p, n } = lifeOf(rng);
  const pd = p / 100;
  const k = randInt(rng, 2, n - 2);
  const intro = [text(`${c.rate(`${p} %`)} Man betrachtet ${n} ${c.unit}. X zählt ${c.xCount}, Y zählt ${c.yCount}.`)];
  const R = [
    { text: `n = ${n}, p = ${dText(pd)}`, ix: 0 },
    { text: `n = ${n}, p = ${dText(1 - pd)}`, ix: 1 },
    { text: `n = ${p}, p = ${dText(n / 100)}`, ix: 2 },
  ];
  if (new Set(R.map((r) => r.text)).size < 3) return parameterStufe3(rng);
  const sh = shuffle(rng, R);
  const posX = sh.findIndex((r) => r.ix === 0), posY = sh.findIndex((r) => r.ix === 1);
  const s1: Content = {
    t: "match", left: ["X", "Y"], right: sh.map((r) => r.text), answer: [posX, posY],
    mistakes: [
      { left: 0, right: posY, message: "X zählt die Treffer: Dazu gehört die Wahrscheinlichkeit aus dem Text." },
      { left: 1, right: posX, message: "Y zählt das Gegenteil von X: Seine Wahrscheinlichkeit ist 1 − p." },
      { left: 0, right: sh.findIndex((r) => r.ix === 2), message: "n ist die Zahl der betrachteten Fälle, nicht der Prozentwert." },
      { left: 1, right: sh.findIndex((r) => r.ix === 2), message: "n ist die Zahl der betrachteten Fälle, nicht der Prozentwert." },
    ],
  };
  const st1 = step("Ordne X und Y den passenden Parametern zu.", [s1], "X zählt Treffer. Y zählt das Gegenteil: Was ist dann seine Wahrscheinlichkeit?", `X: n = ${n}, p = ${dText(pd)}; Y: n = ${n}, p = ${dText(1 - pd)}`,
    [wl("X", `X zählt ${c.xCount}.`, `X\\sim B(${n};${dTex(pd)})`), wl("Y", `Y zählt ${c.yCount}: Treffer und Nicht-Treffer tauschen die Rollen.`, `p_Y=1-p_X=1-${dTex(pd)}=${dTex(1 - pd)}`)]);
  const st2 = step("Wie groß ist die Wahrscheinlichkeit p für Y?", [text("p für Y = ", nf(1 - pd, { decimal: true, mistakes: [pm(pd, "Y zählt das Gegenteil von X.", "Die Trefferwahrscheinlichkeit von Y ist die Gegenwahrscheinlichkeit zu der von X.", "Rechne 1 minus die Wahrscheinlichkeit von X.")] }))],
    "Y zählt das Gegenteil von X: Was ist 1 minus p?", `p für Y = ${dText(1 - pd)}`, [wl("Gegenwahrscheinlichkeit", "Treffer und Nicht-Treffer ergeben zusammen 1.", `p_Y=1-${dTex(pd)}=${dTex(1 - pd)}`)]);
  const st3 = step(`Wie groß ist Y, wenn X den Wert ${k} hat?`, [text(`Ist X = ${k}, dann ist Y = `, nf(n - k, { unit: c.unit, mistakes: [pm(k, "Y zählt das Gegenteil von X, nicht dasselbe.", `${k} der ${n} ${c.unit} sind Treffer, die übrigen gehören zu Y.`, "Ziehe die Zahl der Treffer von n ab.")] }))],
    "Treffer und Nicht-Treffer zusammen sind alle betrachteten Fälle.", `Y = ${n - k}`,
    [wl("Nicht-Treffer", "Alle Fälle abzüglich der Treffer.", `Y=n-X=${n}\\,\\text{${c.unit}}-${k}\\,\\text{${c.unit}}=${n - k}\\,\\text{${c.unit}}`)]);
  return { intro, steps: [st1, st2, st3], context: `par3 ${c.id}` };
}
export const parameterBlock: BlockDef = blk("bernoulli-parameter-angeben", (level, rng) => (level === 1 ? parameterStufe1(rng) : level === 2 ? parameterStufe2(rng) : parameterStufe3(rng)));

// ===========================================================================
// bernoulli-ergebnisse-notieren

interface Ev { words: string; test: (s: string) => boolean; /** Teilzählung für Fehlerhinweis */ part?: { value: (n: number) => number; msg: string } }
const TC = [
  { dev: "Eine Münze wird {n}-mal geworfen", one: "Zahl", zero: "Wappen" },
  { dev: "Ein Glücksrad wird {n}-mal gedreht", one: "Blau", zero: "nicht Blau" },
  { dev: "Ein Schütze gibt {n} Schüsse ab", one: "Treffer", zero: "Fehlschuss" },
  { dev: "Ein Würfel wird {n}-mal geworfen", one: "Sechs", zero: "keine Sechs" },
  { dev: "Aus einer Urne wird {n}-mal eine Kugel gezogen und zurückgelegt", one: "rot", zero: "nicht rot" },
  { dev: "Ein Basketballspieler wirft {n}-mal auf den Korb", one: "Treffer", zero: "Fehlwurf" },
  { dev: "Ein Kreisel wird {n}-mal gedreht", one: "Drei", zero: "keine Drei" },
  { dev: "Eine Schülerin beantwortet {n} Fragen durch Raten", one: "richtig", zero: "falsch" },
];
function seqCards(rng: Rng, n: number, test: (s: string) => boolean, total: number, near: (s: string) => boolean = () => false): { options: string[]; answer: number[] } {
  const all = allSeqs(n);
  const right = all.filter(test);
  const nearWrong = shuffle(rng, all.filter((s) => !test(s) && near(s)));
  const rest = shuffle(rng, all.filter((s) => !test(s) && !near(s)));
  const wrong = [...nearWrong, ...rest].slice(0, Math.max(0, total - right.length));
  const options = [...right, ...wrong].sort();
  return { options, answer: options.flatMap((o, i) => (test(o) ? [i] : [])) };
}
const onesTxt = (k: number): string => `${k} ${k === 1 ? "Eins" : "Einsen"}`;
function ergebnisseCard(rng: Rng, n: number, ev: Ev, total: number, near?: (s: string) => boolean, whyWrong?: (s: string) => string): Content {
  const { options, answer } = seqCards(rng, n, ev.test, total, near);
  const mistakes = options.flatMap((o, i) => answer.includes(i)
    ? [{ option: i, message: "Mindestens eine passende Folge fehlt.", why: `Die Folge ${o} erfüllt das Ereignis und gehört dazu.`, next: "Gehe die Stellen der Reihe nach durch.", tag: "Folge fehlt" }]
    : [{ option: i, message: `Die Folge ${o} gehört nicht zum Ereignis.`, ...(whyWrong ? { why: whyWrong(o) } : {}), next: "Zähle die Einsen der Folge.", tag: "Folge passt nicht" }]);
  return { t: "choice", options, answer, multiple: true, ...(mistakes.length ? { mistakes } : {}) };
}

function ergebnisseStufe1(rng: Rng): Draft {
  const n = 3;
  const tc = pick(rng, TC);
  const evs: { w: string; wd: string; t: (s: string) => boolean; kind: string }[] = [
    { w: "genau zwei Treffer", wd: "genau zwei Treffern", t: (s) => ones(s) === 2, kind: "g2" },
    { w: "genau ein Treffer", wd: "genau einem Treffer", t: (s) => ones(s) === 1, kind: "g1" },
    { w: "höchstens ein Treffer", wd: "höchstens einem Treffer", t: (s) => ones(s) <= 1, kind: "h1" },
    { w: "mindestens zwei Treffer", wd: "mindestens zwei Treffern", t: (s) => ones(s) >= 2, kind: "m2" },
    { w: "ein Treffer im ersten Versuch", wd: "einem Treffer im ersten Versuch", t: (s) => s[0] === "1", kind: "f1" },
    { w: "eine Niete im letzten Versuch", wd: "einer Niete im letzten Versuch", t: (s) => s[2] === "0", kind: "l0" },
    { w: "ein Treffer im mittleren Versuch", wd: "einem Treffer im mittleren Versuch", t: (s) => s[1] === "1", kind: "m1" },
  ];
  const e = pick(rng, evs);
  const right = allSeqs(n).filter(e.t);
  const whyWrong = (s: string): string => {
    const cnt = `Die Folge ${s} hat ${onesTxt(ones(s))}`;
    switch (e.kind) {
      case "g2": return `${cnt}, gefordert sind genau zwei Treffer.`;
      case "g1": return `${cnt}, gefordert ist genau ein Treffer.`;
      case "h1": return `${cnt}, gefordert ist höchstens ein Treffer.`;
      case "m2": return `${cnt}, gefordert sind mindestens zwei Treffer.`;
      case "f1": return `An der ersten Stelle steht eine ${s[0] === "1" ? "Eins" : "Null"}; gefordert ist dort ein Treffer.`;
      case "l0": return `An der letzten Stelle steht eine ${s[2] === "1" ? "Eins" : "Null"}; gefordert ist dort eine Niete.`;
      default: return `In der Mitte steht eine ${s[1] === "1" ? "Eins" : "Null"}; gefordert ist dort ein Treffer.`;
    }
  };
  const intro = [text(`${tc.dev.replace("{n}", String(n))}. Die Folge 1 0 1 steht für: ${tc.one}, ${tc.zero}, ${tc.one}. Gesucht sind alle Folgen mit ${e.wd}.`)];
  const s1 = step(`Wähle alle Folgen mit ${e.wd}.`, [ergebnisseCard(rng, n, { words: e.w, test: e.t }, 8, undefined, whyWrong)], "Zähle auf jeder Folge die Einsen.",
    `Passende Folgen: ${right.join(", ")}`,
    [wl("Einsen zählen", `Gesucht sind Folgen mit ${e.wd}.`), wl("Passende Folgen", "Das sind genau diese Folgen:", right.map(seqTex).join(",\\;"))]);
  const thr = e.kind === "g2" || e.kind === "m2" ? 2 : 1;
  const trefferEv = ["g2", "g1", "h1", "m2"].includes(e.kind);
  const s2 = step("Wie viele Folgen sind das?", [text("Anzahl: ", nf(right.length, { mistakes: trefferEv ? [pm(thr, `${thr} ist die Zahl der Treffer. Gefragt ist, wie viele Folgen es gibt.`, "Die Anzahl der Folgen ist nicht die Trefferzahl.", "Zähle die gewählten Folgen.")] : [] }))],
    "Zähle die gewählten Folgen.", cnt(right.length, "Folge", "Folgen"),
    [wl("Zählen", "Die passenden Folgen werden gezählt.", `${right.length}\\,\\text{${right.length === 1 ? "Folge" : "Folgen"}}`)]);
  return { intro, steps: [s1, s2], context: `erg1 ${e.kind}` };
}

function ergebnisseStufe2(rng: Rng): Draft {
  const n = 4;
  const tc = pick(rng, TC);
  const j = randInt(rng, 1, 4);
  const ord = ["ersten", "zweiten", "dritten", "vierten"][j - 1];
  const ordN = ["erste", "zweite", "dritte", "vierte"][j - 1];
  const kinds = [
    { w: `nur im ${ord} Versuch eine Niete (${tc.zero})`, t: (s: string) => s[j - 1] === "0" && ones(s) === 3, near: (s: string) => ones(s) === 3 || s[j - 1] === "0" && ones(s) === 2, why: (s: string) => s[j - 1] === "1" ? `An der ${ord} Stelle steht eine Eins; gefordert ist dort eine Niete (${tc.zero}).` : `Die Folge ${s} hat ${onesTxt(ones(s))}; gefordert sind genau drei Treffer und eine Niete an der ${ord} Stelle.` },
    { w: `nur im ${ord} Versuch ein Treffer (${tc.one})`, t: (s: string) => s[j - 1] === "1" && ones(s) === 1, near: (s: string) => ones(s) === 1 || s[j - 1] === "1" && ones(s) === 2, why: (s: string) => s[j - 1] === "0" ? `An der ${ord} Stelle steht eine Null; gefordert ist dort der einzige Treffer.` : `Die Folge ${s} hat ${onesTxt(ones(s))}; gefordert ist genau ein Treffer.` },
    { w: "genau ein Treffer", t: (s: string) => ones(s) === 1, near: (s: string) => ones(s) === 2, why: (s: string) => `Die Folge ${s} hat ${onesTxt(ones(s))}; gefordert ist genau ein Treffer.` },
    { w: `genau zwei Treffer, der ${ordN} Versuch ist ein Treffer`, t: (s: string) => ones(s) === 2 && s[j - 1] === "1", near: (s: string) => ones(s) === 2 || s[j - 1] === "1" && ones(s) === 3, why: (s: string) => s[j - 1] === "0" ? `An der ${ord} Stelle steht eine Null; gefordert ist dort ein Treffer.` : `Die Folge ${s} hat ${onesTxt(ones(s))}; gefordert sind genau zwei Treffer.` },
  ];
  const e = pick(rng, kinds);
  const right = allSeqs(n).filter(e.t);
  const intro = [text(`${tc.dev.replace("{n}", String(n))}. Eine 1 steht für ${tc.one}, eine 0 für ${tc.zero}. Gesucht ist das Ereignis: ${e.w}.`)];
  const s1 = step("Wähle alle passenden Folgen.", [ergebnisseCard(rng, n, { words: e.w, test: e.t }, 8, e.near, e.why)], "Prüfe bei jeder Folge Stelle für Stelle, ob sie zum Ereignis passt.",
    `Passende Folgen: ${right.join(", ")}`,
    [wl("Bedingung lesen", `Gesucht: ${e.w}.`), wl("Passende Folgen", "Alle Folgen, die die Bedingung erfüllen:", right.map(seqTex).join(",\\;"))]);
  const s2 = step("Wie viele Folgen gehören zu dem Ereignis?", [text("Anzahl: ", nf(right.length))], "Zähle die gewählten Folgen.", cnt(right.length, "Folge", "Folgen"),
    [wl("Zählen", "Die passenden Folgen werden gezählt.", `${right.length}\\,\\text{${right.length === 1 ? "Folge" : "Folgen"}}`)]);
  return { intro, steps: [s1, s2], context: `erg2 ${TC.indexOf(tc)}` };
}

function ergebnisseStufe3(rng: Rng): Draft {
  const n = 5;
  const tc = pick(rng, TC);
  const kinds: { w: string; t: (s: string) => boolean; near: (s: string) => boolean; split: string; why: (s: string) => string; mis?: Mistake }[] = [
    { w: "mindestens vier Treffer", t: (s) => ones(s) >= 4, near: (s) => ones(s) === 3, split: "5+1", why: (s) => `Die Folge ${s} hat ${onesTxt(ones(s))}; gefordert sind mindestens vier Treffer.`, mis: mis(5, "Das sind nur die Folgen mit genau vier Treffern.", "Zu „mindestens vier“ gehört auch die Folge mit fünf Treffern.", "Zerlege: genau vier, genau fünf.") },
    { w: "höchstens ein Treffer", t: (s) => ones(s) <= 1, near: (s) => ones(s) === 2, split: "1+5", why: (s) => `Die Folge ${s} hat ${onesTxt(ones(s))}; gefordert ist höchstens ein Treffer.`, mis: mis(5, "Das sind nur die Folgen mit genau einem Treffer.", "Zu „höchstens ein Treffer“ gehört auch die Folge ohne Treffer.", "Zerlege: kein Treffer, genau ein Treffer.") },
    { w: "die ersten beiden Versuche Treffer, von den übrigen drei höchstens ein Treffer", t: (s) => s.slice(0, 2) === "11" && ones(s.slice(2)) <= 1, near: (s) => s.slice(0, 2) === "11", split: "1+3", why: (s) => s.slice(0, 2) !== "11" ? "Die ersten beiden Stellen sind nicht beide Treffer." : `In den letzten drei Versuchen stehen ${onesTxt(ones(s.slice(2)))}; dort ist höchstens eine erlaubt.` },
    { w: "genau ein Treffer, aber nicht im ersten Versuch", t: (s) => ones(s) === 1 && s[0] === "0", near: (s) => ones(s) === 1, split: "4", why: (s) => s[0] === "1" && ones(s) === 1 ? "Der erste Versuch ist der einzige Treffer; gefordert ist ein Treffer erst später." : `Die Folge ${s} hat ${onesTxt(ones(s))}; gefordert ist genau ein Treffer.` },
    { w: "genau drei Treffer, und die ersten beiden Versuche sind Treffer", t: (s) => ones(s) === 3 && s.slice(0, 2) === "11", near: (s) => s.slice(0, 2) === "11", split: "3", why: (s) => s.slice(0, 2) !== "11" ? "Die ersten beiden Stellen sind nicht beide Treffer." : `Die Folge ${s} hat ${onesTxt(ones(s))}; gefordert sind genau drei Treffer.` },
  ];
  const e = pick(rng, kinds);
  const right = allSeqs(n).filter(e.t);
  const intro = [text(`${tc.dev.replace("{n}", String(n))}. Eine 1 steht für ${tc.one}, eine 0 für ${tc.zero}. Gesucht ist das Ereignis: ${e.w}.`)];
  const s1 = step("Wähle alle passenden Folgen.", [ergebnisseCard(rng, n, { words: e.w, test: e.t }, 10, e.near, e.why)], "Gehe die Folgen der Reihe nach durch und prüfe die Bedingung.",
    `Passende Folgen: ${right.join(", ")}`,
    [wl("Bedingung lesen", `Gesucht: ${e.w}.`), wl("Passende Folgen", "Alle Folgen, die die Bedingung erfüllen:", right.map(seqTex).join(",\\;"))]);
  const s2 = step("Wie viele Folgen gehören zu dem Ereignis?", [text("Anzahl: ", nf(right.length, { mistakes: e.mis ? [e.mis] : [] }))], "Zerlege das Ereignis in Teile, die du einzeln zählen kannst.", cnt(right.length, "Folge", "Folgen"),
    [wl("Zählen", "Die passenden Folgen werden gezählt.", `${right.length}\\,\\text{${right.length === 1 ? "Folge" : "Folgen"}}`)]);
  return { intro, steps: [s1, s2], context: `erg3 ${TC.indexOf(tc)}` };
}
export const ergebnisseBlock: BlockDef = blk("bernoulli-ergebnisse-notieren", (level, rng) => (level === 1 ? ergebnisseStufe1(rng) : level === 2 ? ergebnisseStufe2(rng) : ergebnisseStufe3(rng)));

// ===========================================================================
// bernoulli-pfadwahrscheinlichkeit


function seqWithOnes(rng: Rng, n: number, k: number): string {
  const idx = sample(rng, range(0, n - 1), k);
  return Array.from({ length: n }, (_, i) => (idx.includes(i) ? "1" : "0")).join("");
}
function pfadWorked(seq: string, p: Rat): ReturnType<typeof wl>[] {
  const q = rSub(R1, p);
  const n = seq.length, k = ones(seq);
  const val = rMul(rPow(p, k), rPow(q, n - k));
  const factors = [...seq].map((c) => fr(c === "1" ? p : q)).join("\\cdot ");
  const rawNum = p.n ** k * q.n ** (n - k), rawDen = p.d ** k * q.d ** (n - k);
  const pw = (b: number, e: number): string => (b === 1 ? "1" : e === 1 ? String(b) : `${b}^{${e}}`);
  const raw = `\\frac{${pw(p.n, k)}\\cdot ${pw(q.n, n - k)}}{${pw(p.d, k)}\\cdot ${pw(q.d, n - k)}}`;
  return [
    wl("Treffer und Nieten zählen", "Jede 1 ist ein Treffer, jede 0 eine Niete.", `k=${cntTex(k, "Treffer", "Treffer")},\\quad n-k=${cntTex(n - k, "Niete", "Nieten")}`),
    wl("Pfadregel", "Jeder Treffer bringt den Faktor p, jede Niete den Faktor 1 − p.", `P(${seqTex(seq)})=${factors}`),
    wl("Zusammenfassen", "Gleiche Faktoren werden als Potenz geschrieben.", `=${frPow(p, k)}\\cdot ${frPow(q, n - k)}`),
    wl("Ausrechnen", "Zähler und Nenner getrennt potenzieren und multiplizieren.", rawNum === val.n && rawDen === val.d ? `=${raw}=${fr(val)}` : `=${raw}=\\frac{${rawNum}}{${rawDen}}=${fr(val)}`),
  ];
}
/** wie potFm, aber mit konkreten Basen und Exponenten in den Rückmeldungen */
function potFmPfad(prefix: string, p: Rat, k: number, n: number): ReturnType<typeof fml> {
  const q = rSub(R1, p);
  const msg = "Welche Zahl gehört zu den Treffern, welche zu den Nieten?";
  const swapExp = (x: number, y: number): Mistake[] => (x === y ? [] : [pm(y, msg, `Der Exponent im Treffer-Feld ist die Trefferzahl k = ${k}, im Nieten-Feld n − k = ${n - k}.`, "Zähle erst die Treffer und die Nieten.")]);
  return fml([`${prefix}\\text{Treffer: }\\left(`, { fg: p, wrong: [[q, `Im Treffer-Feld steht die Basis p = ${frText(p)}, nicht 1 − p = ${frText(q)}.`]] }, "\\right)^{", nf(k, { mistakes: swapExp(k, n - k) }), "}\\cdot\\text{ Nieten: }\\left(", { fg: q, wrong: [[p, `Im Nieten-Feld steht die Basis 1 − p = ${frText(q)}, nicht p = ${frText(p)}.`]] }, "\\right)^{", nf(n - k, { mistakes: swapExp(n - k, k) }), "}"]);
}
function pfadStufe(rng: Rng, n: number, level: 1 | 2): Draft {
  const dev = devOf(rng);
  const p = dev.p;
  const q = rSub(R1, p);
  const k = randInt(rng, 1, n - 1);
  const seq = seqWithOnes(rng, n, k);
  const val = rMul(rPow(p, k), rPow(q, n - k));
  const intro = [text(`${dev.setup(n)} Eine 1 steht für ${dev.hit} (Wahrscheinlichkeit $p=${fr(p)}$), eine 0 für ${dev.miss}. Gesucht ist die Wahrscheinlichkeit der Folge ${seq}.`)];
  const wk = pfadWorked(seq, p);
  const s1 = step("Wie viele Treffer hat die Folge?", [text("Treffer: ", nf(k, { mistakes: [pm(n - k, "Das ist die Zahl der Nullen.", "Treffer sind die Einsen der Folge.", "Zähle die Einsen.")] }))], "Zähle die Einsen der Folge.", `k = ${k}`, [wk[0]]);
  const s2 = step("Ergänze die Potenzen mit den Wahrscheinlichkeiten.", [potFmPfad(`P(${seqTex(seq)})=`, p, ones(seq), seq.length)], "Jeder Treffer bringt den Faktor p, jede Niete den Faktor 1 − p.", `P = ${frPowText(p, k)} · ${frPowText(q, n - k)}`, [wk[1], wk[2]]);
  const wrongV: WrongFrac[] = [[rMul(rPow(p, k), rPow(p, n - k)), "Jede Niete bringt den Faktor 1 − p, nicht p."], [rPow(p, k), "Die Nieten fehlen noch: Auch sie gehören zur Folge."]];
  const s3 = step("Berechne die Wahrscheinlichkeit als Bruch.", [text(`P(${seq}) = `, bf(val, wrongV))], "Potenziere Zähler und Nenner getrennt, dann multipliziere.", `P = ${frText(val)}`, [wk[3]]);
  const steps = [s1, s2, s3];
  if (level === 2) {
    const same = rng() < 0.5;
    const other = until(() => seqWithOnes(rng, n, same ? k : (k === 1 ? 2 : k - 1)), (s) => s !== seq);
    steps.push(step(`Hat die Folge ${other} dieselbe Wahrscheinlichkeit?`, [yesNo(same, { ja: "Zähle die Treffer: Es kommt auf deren Anzahl an, nicht auf die Stellen.", nein: "Zähle die Treffer: Beide Folgen haben gleich viele Treffer." })],
      "Zähle die Treffer in der anderen Folge.", same ? "Ja: gleich viele Treffer." : "Nein: andere Trefferzahl.",
      [wl("Vergleich", `Die Folge ${other} hat ${ones(other)} Treffer, die Folge ${seq} hat ${k} Treffer.`, `${ones(other)}\\,\\text{Treffer}${same ? "=" : "\\ne"}${k}\\,\\text{Treffer}`), wl("Urteil", same ? "Gleiche Trefferzahl: dieselbe Wahrscheinlichkeit, die Reihenfolge spielt keine Rolle." : "Andere Trefferzahl: andere Wahrscheinlichkeit.")]));
  }
  return { intro, steps, context: `pfad${level} ${frText(p)} ${n}` };
}
function pfadStufe3(rng: Rng): Draft {
  const p = pick(rng, [0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9]);
  const n = randInt(rng, 6, 8);
  const k = randInt(rng, 2, n - 2);
  const intro = [text("In einer Bernoulli-Kette steht eine 1 für Treffer (Wahrscheinlichkeit $p=" + dTex(p) + "$) und eine 0 für Niete. Die Wahrscheinlichkeit eines Ergebnisses ist"), mt(`P=${dTex(p)}^{${k}}\\cdot ${dTex(1 - p)}^{${n - k}}`)];
  const s1 = step("Wie viele Treffer hat das Ergebnis?", [text("Treffer: ", nf(k, { mistakes: [pm(n - k, "Das ist die Zahl der Nieten.", `Die Potenz mit ${dText(p)} gehört zu den Treffern.`, "Welche Basis ist die Trefferwahrscheinlichkeit?")] }))], "Welche Basis gehört zu den Treffern?", `k = ${k}`,
    [wl("Treffer", `Die Basis ${dText(p)} ist die Trefferwahrscheinlichkeit, ihr Exponent die Trefferzahl.`, `k=${k}\\,\\text{Treffer}`)]);
  const s2 = step("Wie lang ist die Kette?", [text("n = ", nf(n, { mistakes: [pm(k, "Das ist nur die Zahl der Treffer.", "Die Nieten gehören auch zur Kette.", "Addiere die Exponenten."), pm(n - k, "Das ist nur die Zahl der Nieten.", "Die Treffer gehören auch zur Kette.", "Addiere die Exponenten.")] }))], "Wie viele Faktoren stehen insgesamt im Produkt?", `n = ${n}`,
    [wl("Länge", "Jeder Versuch liefert genau einen Faktor.", `n=${k}+${n - k}=${n}\\,\\text{Versuche}`)]);
  const mkSeq = (kk: number) => seqWithOnes(rng, n, kk);
  const nRight = pick(rng, [2, 3]);
  const seqs: { s: string; ok: boolean }[] = [];
  while (seqs.length < nRight) { const s = mkSeq(k); if (!seqs.some((x) => x.s === s)) seqs.push({ s, ok: true }); }
  const wrongK = [k - 1, k + 1, k - 1, k + 1, k + 2].filter((x) => x >= 1 && x <= n - 1);
  let wi = 0;
  while (seqs.length < 5) { const s = mkSeq(wrongK[wi % wrongK.length]); wi++; if (!seqs.some((x) => x.s === s)) seqs.push({ s, ok: false }); }
  const sh = shuffle(rng, seqs);
  const msgs: Record<number, string> = {};
  sh.forEach((x, i) => { msgs[i] = x.ok ? "Mehrere Folgen passen. Die Reihenfolge der Treffer ändert den Wert nicht." : `Die Folge ${x.s} hat ${ones(x.s)} Treffer, nicht ${k}.`; });
  const s3 = step("Welche Folgen haben genau diese Wahrscheinlichkeit?", [choiceFixed(sh.map((x) => x.s), sh.flatMap((x, i) => (x.ok ? [i] : [])), msgs, true)], "Zähle in jeder Folge die Einsen. Auf die Stellen kommt es nicht an.", `Folgen mit ${k} Einsen`,
    [wl("Trefferzahl vergleichen", `Gesucht sind Folgen mit ${k} Einsen und ${n - k} Nullen.`, `${k}+${n - k}=${n}`), wl("Auswahl", "Das sind genau diese Folgen:", sh.filter((x) => x.ok).map((x) => seqTex(x.s)).join(",\\;"))]);
  return { intro, steps: [s1, s2, s3], context: `pfad3 ${p} ${n}` };
}
export const pfadBlock: BlockDef = blk("bernoulli-pfadwahrscheinlichkeit", (level, rng) => (level === 1 ? pfadStufe(rng, 4, 1) : level === 2 ? pfadStufe(rng, 5, 2) : pfadStufe3(rng)));

// ===========================================================================
// bernoulli-naehrung

interface Urn { noun: string; what: string; hit: string; gone: string; goneNot: string }
const URNS: Urn[] = [
  { noun: "Kugeln", what: "In einer Urne liegen {N} Kugeln, davon {M} rot.", hit: "rot", gone: "Eine rote Kugel", goneNot: "Eine Kugel einer anderen Farbe" },
  { noun: "Stifte", what: "In einer Schachtel liegen {N} Stifte, davon {M} blau.", hit: "blau", gone: "Ein blauer Stift", goneNot: "Ein Stift einer anderen Farbe" },
  { noun: "Murmeln", what: "In einem Beutel liegen {N} Murmeln, davon {M} grün.", hit: "grün", gone: "Eine grüne Murmel", goneNot: "Eine Murmel einer anderen Farbe" },
];
function naehrungStufe1(rng: Rng): Draft {
  const u = pick(rng, URNS);
  const N = randInt(rng, 8, 20);
  const M = randInt(rng, 2, Math.floor(N / 2));
  const mit = rng() < 0.35;
  const given = rat(M - 1, N - 1);
  const notGiven = rat(M, N - 1);
  const base = rat(M, N);
  const a1 = mit ? base : given, a2 = mit ? base : notGiven;
  const intro = [text(`${u.what.replace("{N}", String(N)).replace("{M}", String(M))} Es werden zwei ${u.noun} nacheinander gezogen, ${mit ? "und die erste wird vor dem zweiten Zug wieder zurückgelegt" : "ohne Zurücklegen"}.`)];
  const w1: WrongFrac[] = mit ? [[rat(M - 1, N - 1), "Nach dem Zurücklegen ist wieder alles wie am Anfang."]] : [[base, "Nach dem ersten Zug ist ein Stück weniger da."], [rat(M - 1, N), "Auch die Gesamtzahl ändert sich nach dem ersten Zug."]];
  const w2: WrongFrac[] = mit ? [[rat(M, N - 1), "Nach dem Zurücklegen ist wieder alles wie am Anfang."]] : [[base, "Nach dem ersten Zug ist ein Stück weniger da."], [given, `Das gilt, wenn das erste Stück auch ${u.hit} war.`]];
  const wk1 = mit
    ? [wl("Nach dem Zurücklegen", "Alles liegt wieder wie am Anfang.", `P=\\frac{${M}}{${N}}`)]
    : [wl("Nach dem ersten Zug", `${u.gone} ist weg: Es bleiben ${N - 1} ${u.noun}, davon ${M - 1} ${u.hit}.`, `${M}-1=${M - 1},\\quad ${N}-1=${N - 1}\\,\\text{${u.noun}}`), wl("Wahrscheinlichkeit", "Günstige durch mögliche.", `P=\\frac{${M - 1}}{${N - 1}}`)];
  const wk2 = mit
    ? [wl("Nach dem Zurücklegen", "Alles liegt wieder wie am Anfang.", `P=\\frac{${M}}{${N}}`)]
    : [wl("Nach dem ersten Zug", `${u.goneNot} ist weg: Es bleiben ${N - 1} ${u.noun}, davon ${M} ${u.hit}.`, `${N}-1=${N - 1}\\,\\text{${u.noun}}`), wl("Wahrscheinlichkeit", "Günstige durch mögliche.", `P=\\frac{${M}}{${N - 1}}`)];
  const hint = mit ? "Was liegt vor dem zweiten Zug wieder da?" : `Wie viele ${u.noun} liegen nach dem ersten Zug noch da, wie viele davon sind ${u.hit}?`;
  const s1 = step(`Der erste Zug ist ${u.hit}. Wie groß ist die Wahrscheinlichkeit, dass auch der zweite ${u.hit} ist?`, [text("P = ", bf(a1, w1))], hint, `P = ${frText(a1)}`, wk1);
  const s2 = step(`Der erste Zug ist nicht ${u.hit}. Wie groß ist die Wahrscheinlichkeit, dass der zweite ${u.hit} ist?`, [text("P = ", bf(a2, w2))], hint, `P = ${frText(a2)}`, wk2);
  const s3 = step(`Vor dem ersten Zug ist die Wahrscheinlichkeit für ${u.hit} gleich ${frText(base)}. Bleibt sie für den zweiten Zug immer ${frText(base)}?`, [yesNo(mit, { ja: "Vergleiche die Ergebnisse der beiden Fragen.", nein: "Nach dem Zurücklegen liegt wieder alles wie am Anfang." })],
    "Vergleiche die beiden Wahrscheinlichkeiten oben.", mit ? "Ja: mit Zurücklegen bleibt p gleich." : "Nein: ohne Zurücklegen ändert sich p.",
    [wl("Vergleich", mit ? `Beide Wahrscheinlichkeiten sind ${frText(base)}.` : `Die beiden Wahrscheinlichkeiten ${frText(a1)} und ${frText(a2)} sind verschieden: Die Wahrscheinlichkeit ändert sich.`)]);
  return { intro, steps: [s1, s2, s3], context: `naeh1 ${mit}` };
}

const dec4 = (v: number): string => String(roundDec(v, 4)).replace(".", ",");
function naehrungStufe2(rng: Rng): Draft {
  const klein = rng() < 0.4;
  const { N, g } = until(() => {
    if (klein) { const N0 = pick(rng, [10, 12, 14, 16]); return { N: N0, g: randInt(rng, 3, Math.floor(N0 / 2)) }; }
    const N0 = pick(rng, [400, 500, 600, 700, 800, 900, 1000, 1200, 1500]);
    return { N: N0, g: (N0 * pick(rng, [4, 5, 6, 8, 10, 12])) / 100 };
  }, ({ N: n0, g: g0 }) => {
    const d0 = Math.max(Math.abs((g0 - 1) / (n0 - 1) - g0 / n0), Math.abs(g0 / (n0 - 1) - g0 / n0));
    return Number.isInteger(g0) && safeRound((g0 - 1) / (n0 - 1), 4) && safeRound(g0 / (n0 - 1), 4) && (d0 <= 0.01 || d0 >= 0.05);
  });
  const p = g / N;
  const pr = rat(g, N);
  const pShow = rText(pr);
  const a1 = (g - 1) / (N - 1), a2 = g / (N - 1);
  const dev = Math.max(Math.abs(a1 - p), Math.abs(a2 - p));
  const useful = dev <= 0.01;
  const intro = [text(`In einer Lostrommel liegen ${N} Lose, davon ${g} Gewinne. Es werden zwei Lose nacheinander gezogen und nicht zurückgelegt.`)];
  const s1 = step("Das erste Los ist ein Gewinn. Wie groß ist die Wahrscheinlichkeit, dass auch das zweite ein Gewinn ist? Runde auf Zehntausendstel.", [text("P = ", nf(a1, { round: 4, mistakes: [pm(p, "Nach dem ersten Zug ist ein Los weniger in der Trommel.", "Die Trommel hat nun ein Los weniger, darunter einen Gewinn weniger.", "Verkleinere Zähler und Nenner jeweils um 1.")] }))],
    "Wie viele Lose und wie viele Gewinne liegen nach dem ersten Zug noch in der Trommel?", `P ≈ ${dec4(a1)}`,
    [wl("Nach dem ersten Zug", `Ein Gewinn ist weg: ${g - 1} Gewinne unter ${N - 1} Losen.`, `${g}-1=${g - 1}\\,\\text{Gewinne},\\quad ${N}-1=${N - 1}\\,\\text{Lose}`), wl("Wahrscheinlichkeit", "Günstige durch mögliche, auf vier Stellen gerundet.", `P=\\frac{${g - 1}}{${N - 1}}\\approx ${dTex(roundDec(a1, 4))}`)]);
  const s2 = step("Das erste Los ist eine Niete. Wie groß ist die Wahrscheinlichkeit, dass das zweite ein Gewinn ist? Runde auf Zehntausendstel.", [text("P = ", nf(a2, { round: 4, mistakes: [pm(p, "Nach dem ersten Zug ist ein Los weniger in der Trommel.", "Die Trommel hat nun ein Los weniger.", "Verkleinere den Nenner um 1.")] }))],
    "Wie viele Lose liegen nach dem ersten Zug noch in der Trommel, wie viele Gewinne?", `P ≈ ${dec4(a2)}`,
    [wl("Nach dem ersten Zug", `Eine Niete ist weg: ${g} Gewinne unter ${N - 1} Losen.`, `${N}-1=${N - 1}\\,\\text{Lose}`), wl("Wahrscheinlichkeit", "Günstige durch mögliche, auf vier Stellen gerundet.", `P=\\frac{${g}}{${N - 1}}\\approx ${dTex(roundDec(a2, 4))}`)]);
  const opts: MOpt[] = [
    { text: "brauchbar: Die Abweichung zum Wert am Anfang ist sehr klein.", ok: useful, msg: "Vergleiche die beiden Werte mit der Gewinnwahrscheinlichkeit am Anfang: Der Unterschied ist deutlich." },
    { text: "nicht brauchbar: Die Abweichung zum Wert am Anfang ist deutlich.", ok: !useful, msg: "Der Unterschied zur Anfangswahrscheinlichkeit ist sehr klein." },
    { text: "nicht brauchbar: Beim Ziehen ohne Zurücklegen ist die Näherung nie erlaubt.", ok: false, msg: "Bei einer großen Menge ändert sich die Wahrscheinlichkeit kaum, die Näherung ist dort gut." },
    { text: "brauchbar: Beim Ziehen ohne Zurücklegen ändert sich nichts.", ok: false, msg: "Die Wahrscheinlichkeit ändert sich, aber bei großer Menge kaum." },
  ];
  const s3 = step(`Man rechnet für beide Züge mit der Gewinnwahrscheinlichkeit p = ${pShow} vom Anfang. Diese Näherung ist …`, [choiceOpts(rng, opts)],
    "Vergleiche die beiden berechneten Werte mit p am Anfang.", useful ? "brauchbar: Die Abweichung zum Wert am Anfang ist sehr klein." : "nicht brauchbar: Die Abweichung zum Wert am Anfang ist deutlich.",
    [wl("Abweichung", `Die Werte ${dec4(a1)} und ${dec4(a2)} liegen ${useful ? "sehr nahe bei" : "deutlich neben"} p = ${pShow}.`, `\\left|p-${dTex(roundDec(a1, 4))}\\right|\\approx ${dTex(roundDec(Math.abs(p - a1), 4))}`)]);
  return { intro, steps: [s1, s2, s3], context: `naeh2 ${klein}` };
}

function naehrungStufe3(rng: Rng): Draft {
  const klasseVar = rng() < 0.65;
  const n = 20;
  const share = pick(rng, [25, 30, 40]);
  const { N1, lo, hi } = until(() => {
    const N1 = pick(rng, [800, 1000, 1200, 1500]);
    const M1 = (N1 * share) / 100;
    return { N1, lo: (M1 - (n - 1)) / (N1 - (n - 1)), hi: M1 / (N1 - (n - 1)) };
  }, (x) => safeRound(x.lo, 3) && safeRound(x.hi, 3));
  const M1 = (N1 * share) / 100;
  const how = pick(rng, [{ rate: "mit dem Bus", ctx: "Bus" }, { rate: "mit dem Fahrrad", ctx: "Fahrrad" }]);
  const N2 = klasseVar
    ? pick(rng, [28, 30, 32, 36, 40].filter((v) => (v * share) % 100 === 0 && v - (v * share) / 100 >= 19))
    : pick(rng, [8000, 12000, 20000]);
  const M2 = (N2 * share) / 100;
  const lo2 = (M2 - Math.min(19, M2)) / (N2 - 19), hi2 = (M2 - Math.max(0, 19 - (N2 - M2))) / (N2 - 19);
  const fmt3 = (v: number) => String(roundDec(v, 3)).replace(".", ",");
  const intro = [text(`An einer Schule mit ${N1} Kindern kommen ${M1} ${how.rate} zur Schule (${share} %). Es werden 20 Kinder zufällig nacheinander ohne Zurücklegen ausgewählt. Betrachtet wird das 20. ausgewählte Kind: Wie wahrscheinlich ist es, dass es ${how.rate} kommt – je nachdem, welche 19 Kinder vorher gezogen wurden?`)];
  const s1 = step(`Alle 19 vorher gezogenen Kinder kommen ${how.rate}. Wie groß ist dann die Wahrscheinlichkeit für das 20. Kind? Runde auf Tausendstel.`, [text("P = ", nf(lo, { round: 3, mistakes: [pm(share / 100, "Bis zum 20. Zug sind schon 19 Kinder weg.", "Es bleiben weniger Kinder und weniger Treffer übrig.", "Ziehe 19 von Zähler und Nenner ab."), pm(hi, "Sind alle 19 gezogenen Kinder Treffer, fehlen sie auch im Zähler.", "Die 19 gezogenen Kinder gehören zu den Kindern mit dem Merkmal.", "Ziehe 19 vom Zähler und vom Nenner ab.")] }))],
    "Wie viele Kinder sind nach 19 Zügen noch übrig, wie viele davon mit dem Merkmal?", `P ≈ ${fmt3(lo)}`,
    [wl("Nach 19 Zügen", `Alle 19 gezogenen Kinder kommen ${how.rate}: Es bleiben ${M1 - 19} solche Kinder unter ${N1 - 19} Kindern.`, `${M1}-19=${M1 - 19}\\,\\text{Kinder},\\quad ${N1}-19=${N1 - 19}\\,\\text{Kinder}`), wl("Wahrscheinlichkeit", "Günstige durch mögliche.", `P=\\frac{${M1 - 19}}{${N1 - 19}}\\approx ${dTex(roundDec(lo, 3))}`)]);
  const s2 = step(`Keines der 19 vorher gezogenen Kinder kommt ${how.rate}. Wie groß ist dann die Wahrscheinlichkeit für das 20. Kind? Runde auf Tausendstel.`, [text("P = ", nf(hi, { round: 3, mistakes: [pm(share / 100, "Bis zum 20. Zug sind schon 19 Kinder weg.", "Der Nenner wird um 19 kleiner, der Zähler bleibt.", "Ziehe 19 nur vom Nenner ab."), pm(lo, "Hier hat keines der 19 gezogenen Kinder das Merkmal: Der Zähler bleibt.", "Nur die Zahl aller Kinder wird um 19 kleiner.", "Ziehe 19 nur vom Nenner ab.")] }))],
    "Wie viele Kinder bleiben übrig, wenn keines der gezogenen das Merkmal hatte?", `P ≈ ${fmt3(hi)}`,
    [wl("Nach 19 Zügen", `Keines der 19 gezogenen Kinder kommt ${how.rate}: Es bleiben ${M1} solche Kinder unter ${N1 - 19} Kindern.`, `${N1}-19=${N1 - 19}\\,\\text{Kinder}`), wl("Wahrscheinlichkeit", "Günstige durch mögliche.", `P=\\frac{${M1}}{${N1 - 19}}\\approx ${dTex(roundDec(hi, 3))}`)]);
  const second = klasseVar ? `einer Klasse mit ${N2} Kindern` : `einer Stadt mit ${N2} Kindern`;
  const line2 = `In ${second}, davon ${M2} ${how.rate}, liegt die Wahrscheinlichkeit für das 20. Kind je nach Verlauf zwischen ${fmt3(lo2)} und ${fmt3(hi2)}.`;
  const nm = klasseVar ? "die Klasse" : "die Stadt";
  const optsA: MOpt[] = klasseVar
    ? [
      { text: "Für die Schule ist die Näherung brauchbar, für die Klasse nicht.", ok: true },
      { text: "Für beide ist die Näherung brauchbar.", ok: false, msg: "In der kleinen Gruppe schwankt die Wahrscheinlichkeit sehr stark." },
      { text: "Für die Klasse ist die Näherung brauchbar, für die Schule nicht.", ok: false, msg: "In der großen Gruppe ändert sich die Wahrscheinlichkeit kaum." },
      { text: "Für keine von beiden ist die Näherung brauchbar.", ok: false, msg: "In der großen Gruppe ändert sich die Wahrscheinlichkeit nur wenig." },
    ]
    : [
      { text: "Für beide ist die Näherung brauchbar.", ok: true },
      { text: `Für die Schule ist die Näherung brauchbar, für ${nm} nicht.`, ok: false, msg: "In beiden Gruppen ändert sich die Wahrscheinlichkeit nur wenig." },
      { text: `Für ${nm} ist die Näherung brauchbar, für die Schule nicht.`, ok: false, msg: "In beiden Gruppen ändert sich die Wahrscheinlichkeit nur wenig." },
      { text: "Für keine von beiden ist die Näherung brauchbar.", ok: false, msg: "In beiden Gruppen sind die Schwankungen klein." },
    ];
  const s3 = step("Welche Aussage stimmt?", [text(line2), choiceOpts(rng, optsA)], "Vergleiche, wie weit die beiden Grenzen von der Anfangswahrscheinlichkeit entfernt liegen.",
    klasseVar ? "Nur bei der großen Gruppe ist die Näherung brauchbar." : "In beiden Gruppen ist die Näherung brauchbar.",
    [wl("Schule", `Die Werte liegen zwischen ${fmt3(lo)} und ${fmt3(hi)}, also nahe bei ${dText(share / 100)}.`), wl("Zweite Gruppe", klasseVar ? `Die Werte liegen zwischen ${fmt3(lo2)} und ${fmt3(hi2)}: Die Wahrscheinlichkeit schwankt sehr stark.` : `Die Werte liegen zwischen ${fmt3(lo2)} und ${fmt3(hi2)}, also nahe bei ${dText(share / 100)}.`)]);
  return { intro, steps: [s1, s2, s3], context: `naeh3 ${klasseVar}` };
}
export const naehrungBlock: BlockDef = blk("bernoulli-naehrung", (level, rng) => (level === 1 ? naehrungStufe1(rng) : level === 2 ? naehrungStufe2(rng) : naehrungStufe3(rng)));
