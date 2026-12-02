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
  n: number;
  text: string;
  flags: Record<CondKey, boolean>;
  /** je Bedingung: Begründung, wenn erfüllt / wenn verletzt */
  yes: Record<CondKey, string>;
  no: Record<CondKey, string>;
  /** Behälter beim Ziehen ohne Zurücklegen: Gesamtzahl und Treffer */
  box?: { total: number; hits: number; noun: string; hitPl: string };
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
    return { n, text: t.text, flags: ALL_OK, yes: { two: t.two, ...same }, no: { two: "", same: "", indep: "" } };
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
  return { n, text: t.text, flags: fine({ two: false }), yes: { two: "", ...same }, no: { two: `${t.no} (notiert wird ${noted})`, same: "", indep: "" } };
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
    return { n: k === 2 ? n + 3 : n + 2, text: t.text, flags: ALL_OK, yes: { two: t.two, same: "Die Wahrscheinlichkeit bleibt bei jeder Durchführung gleich.", indep: "Die Durchführungen beeinflussen sich nicht." }, no: { two: "", same: "", indep: "" } };
  }
  const k = randInt(rng, 0, 2);
  const N = pick(rng, [20, 24, 30, 40]);
  const M = pick(rng, [4, 6, 8, 10]);
  const t = [
    { text: `Aus einem Skatblatt (32 Karten) werden ${n} Karten nacheinander ohne Zurücklegen gezogen. Notiert wird, ob die Karte ein Herz ist.` },
    { text: `In einer Urne liegen ${N} Kugeln, davon ${M} rote. Es werden ${n} Kugeln nacheinander ohne Zurücklegen gezogen. Notiert wird, ob die Kugel rot ist.` },
    { text: `Aus einer Losbude mit ${N} Losen, darunter ${M} Gewinne, werden ${n} Lose nacheinander gezogen und nicht zurückgelegt. Notiert wird, ob es ein Gewinn ist.` },
  ][k];
  const box = k === 0
    ? { total: 32, hits: 8, noun: "Karten", hitPl: "Herzkarten" }
    : k === 1
      ? { total: N, hits: M, noun: "Kugeln", hitPl: "rote Kugeln" }
      : { total: N, hits: M, noun: "Lose", hitPl: "Gewinne" };
  return {
    n, text: t.text, flags: fine({ same: false, indep: false }), yes: { two: ohne.two, same: "", indep: "" },
    no: { two: "", same: "Nach jedem Zug ändert sich, was noch im Behälter liegt: Die Trefferwahrscheinlichkeit wird kleiner oder größer.", indep: "Was vorher gezogen wurde, bestimmt, was noch gezogen werden kann." },
    box,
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
  const twoTxt = (s.flags.two ? s.yes.two : s.no.two.split(" (")[0]).replace(/\.$/, "");
  const s1 = {
    ...step(
      "Welche Bedingungen sind erfüllt?",
      [text(s.text), condOptions(rng, s, "ok")],
      `Prüfe bei jedem der ${s.n} Versuche, ob wirklich nur zwei Ergebnisse notiert werden.`,
      ja ? "Alle drei Bedingungen sind erfüllt." : `Nicht erfüllt: ${violated.join(", ")}.`,
      worked(s),
    ),
    hintRetry: `Bei den ${s.n} Versuchen gilt für einen einzelnen Versuch: ${twoTxt}. Prüfe damit die anderen beiden Bedingungen.`,
  };
  const s2 = {
    ...step(
      "Ist das eine Bernoulli-Kette?",
      [yesNo(ja, { ja: `Prüfe noch einmal die Bedingung „${violated[0]}?“: Sie ist hier nicht erfüllt.`, nein: "Alle drei Bedingungen sind erfüllt: Es gibt zwei Ergebnisse, die Wahrscheinlichkeit bleibt gleich, die Durchführungen sind unabhängig." })],
      `Nimm die drei Bedingungen: Welche davon kannst du an der Angabe direkt nachsehen?`,
      ja ? "Ja, eine Bernoulli-Kette." : "Nein, keine Bernoulli-Kette.",
      [wl("Entscheidung", ja ? "Alle drei Bedingungen gelten: ja." : "Eine Bedingung fehlt: nein.")],
    ),
    hintRetry: `Bei den ${s.n} Versuchen zählt zuerst, was ein einzelner Versuch liefert. Prüfe diesen Punkt, dann die Wahrscheinlichkeit und die Unabhängigkeit.`,
  };
  return { steps: [s1, s2], context: `kette1 ${ja}` };
}

function ketteStufe2(rng: Rng): Draft {
  const s = sit2(rng);
  const ja = isKette(s);
  const s1 = {
    ...step(
      "Ist das eine Bernoulli-Kette?",
      [text(s.text), yesNo(ja, { ja: "Prüfe die Bedingungen: Was liegt vor dem nächsten Zug noch im Behälter?", nein: "Alle drei Bedingungen sind erfüllt." })],
      `Was liegt bei den ${s.n} Zügen vor dem zweiten Zug noch im Behälter?`,
      ja ? "Ja, eine Bernoulli-Kette." : "Nein, keine Bernoulli-Kette.",
      worked(s),
    ),
    hintRetry: ja
      ? `Bei den ${s.n} Versuchen liegt vor jedem Zug wieder alles wie am Anfang. Prüfe, ob damit die Trefferwahrscheinlichkeit gleich bleibt.`
      : s.box
        ? `Vor dem zweiten Zug sind nach einem Treffer ${s.box.total - 1} statt ${s.box.total} ${s.box.noun} und ${s.box.hits - 1} statt ${s.box.hits} ${s.box.hitPl} da. Bleibt p gleich?`
        : `Nach dem ersten Zug ist ein Stück weg: Aus ${s.n} werden ${s.n - 1}. Bleibt die Trefferwahrscheinlichkeit dann gleich?`,
  };
  const s2 = {
    ...step(
      "Welche Voraussetzungen sind verletzt?",
      [condOptions(rng, s, "violated")],
      "Vergleiche alle 3 Bedingungen mit dem, was nach dem ersten Zug im Behälter liegt.",
      "Verletzt sind die gleiche Trefferwahrscheinlichkeit und die Unabhängigkeit.",
      [wl("Gleiche Wahrscheinlichkeit?", `Nein. ${s.no.same}`), wl("Unabhängig?", `Nein. ${s.no.indep}`), wl("Zwei Ergebnisse?", `Ja. ${s.yes.two}`)],
    ),
    hintRetry: ja
      ? `Bei den ${s.n} Versuchen liegt vor jedem Zug wieder alles wie am Anfang. Prüfe, ob deshalb alle drei Bedingungen gelten.`
      : s.box
        ? `Im ersten Zug ist p = ${s.box.hits}/${s.box.total}, nach einem Treffer im zweiten ${s.box.hits - 1}/${s.box.total - 1}. Vergleiche die beiden Brüche.`
        : `Vor dem zweiten Zug sind nur noch ${s.n - 1} Stücke da statt ${s.n}. Prüfe, ob die Trefferwahrscheinlichkeit dadurch anders wird.`,
  };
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
  const s1 = {
    ...step(
      "Welche Aussage über das Modell der Bernoulli-Kette trifft hier zu?",
      [text(s.text), choiceOpts(rng, opts1)],
      `Prüfe bei den ${n} Durchführungen, ob gleiche Wahrscheinlichkeit und Unabhängigkeit gelten.`,
      s.why,
      [wl("Prüfung", s.why), wl("Ergebnis", s.issue === "ok" ? "Die drei Bedingungen sind näherungsweise erfüllt." : "Eine Bedingung der Bernoulli-Kette ist hier fragwürdig.")],
    ),
    hintRetry: s.issue === "indep"
      ? `Prüfe, ob ein Versuch den nächsten beeinflusst: Hängt das Ergebnis des zweiten vom ersten ab?`
      : s.issue === "p"
        ? `Vergleiche die Trefferwahrscheinlichkeit am Anfang und am Ende der ${n} Durchführungen: Bleibt sie gleich?`
        : s.issue === "two"
          ? `Zähle die möglichen Ergebnisse einer einzelnen Durchführung: Sind es genau zwei?`
          : `Bleibt die Trefferwahrscheinlichkeit in allen ${n} Durchführungen gleich?`,
  };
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
    "Wie verlässlich sind die Werte, wenn eine der 3 Annahmen nicht gilt?",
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
  const s1 = {
    ...step("Was zählt X?", [xChoice(rng, dev.xCount, dev.trialPl, `die Anzahl der ${dev.trialPl} ohne Treffer`)], `X zählt, wie oft etwas passiert. Welches Ereignis ist das bei den ${n} Versuchen?`, `X zählt ${dev.xCount}.`,
      [wl("Treffer zählen", `X zählt, wie oft ein Treffer fällt: ${dev.xCount}.`)]),
    hintRetry: `In der Angabe stehen ${n} ${dev.trialPl}. Zählt X sie alle oder nur die ${dev.trialPl} mit einem Treffer?`,
  };
  const s2 = step("Wie lang ist die Kette? Gib n an.", [text("n = ", nf(n))], `In der Angabe steht ${n}-mal: Welche Zahl ist damit n?`, `n = ${n}`,
    [wl("Länge", `Es gibt ${n} ${dev.trialPl}.`, `n=${n}\\,\\text{${dev.trialPl}}`)]);
  const q = rSub(R1, dev.p);
  const wrong: WrongFrac[] = [[rat(1, n), `1/${n} ist 1 durch die Zahl der ${dev.trialPl}. Die Trefferwahrscheinlichkeit gehört zu einer einzelnen Durchführung.`], [q, "Das ist die Wahrscheinlichkeit für keinen Treffer."]];
  const s3 = step("Wie groß ist die Trefferwahrscheinlichkeit p? Gib sie als Bruch an.", [text("p = ", bf(dev.p, wrong))],
    `Bei den ${n} Versuchen: Wie viele gleich wahrscheinliche Möglichkeiten hat eine einzelne Durchführung, wie viele davon sind Treffer?`,
    `p = ${frText(dev.p)}`,
    [wl("Trefferwahrscheinlichkeit", "Günstige Möglichkeiten durch alle Möglichkeiten einer einzelnen Durchführung.", `p=${fr(dev.p)}`)]);
  return { intro, steps: [s1, s2, s3], context: `par1 ${dev.id}` };
}

function parameterStufe2(rng: Rng): Draft {
  if (rng() < 0.5) {
    const { c, p, n } = lifeOf(rng);
    const pd = p / 100;
    const intro = [text(`${c.rate(`${p} %`)} Man betrachtet ${n} ${c.unit}. X zählt ${c.xCount}.`)];
    const s1 = step("Welche Zahl ist die Länge n der Kette?", [text("n = ", nf(n))], `Bei ${p} % Trefferwahrscheinlichkeit: Wie viele ${c.unit} werden in der Angabe betrachtet?`, `n = ${n}`,
      [wl("Länge", `Es werden ${n} ${c.unit} betrachtet.`, `n=${n}\\,\\text{${c.unit}}`)]);
    const s2 = step("Wie groß ist die Trefferwahrscheinlichkeit p? Schreibe sie als Dezimalzahl.", [text("p = ", nf(pd, { decimal: true, mistakes: [
      pm(p, "Eine Wahrscheinlichkeit liegt zwischen 0 und 1.", "Prozent werden in eine Dezimalzahl umgerechnet.", "Teile den Prozentwert durch 100."),
      pm(1 - pd, "Das ist die Wahrscheinlichkeit für das Gegenteil.", "Treffer ist der Fall, den X zählt.", "Lies noch einmal, was X zählt."),
    ] }))], `Wie schreibst du die ${p} % aus der Angabe als Dezimalzahl?`, `p = ${dText(pd)}`,
    [wl("Prozent umrechnen", "Prozent bedeutet „von hundert“.", `p=${p}\\,\\%=\\frac{${p}}{100}=${dTex(pd)}`)]);
    const sx = step("Was zählt X?", [xChoice(rng, c.xCount, c.unit, c.yCount)], `Bei ${p} % Trefferwahrscheinlichkeit und ${n} ${c.unit}: Zählt X die Treffer oder alle ${c.unit}?`, `X zählt ${c.xCount}.`,
      [wl("Treffer zählen", `X zählt ${c.xCount}.`)]);
    return { intro, steps: [sx, s1, s2], context: `par2 ${c.id}` };
  }
  const dev = devOf(rng, (d) => d.id === "rad");
  const n = randInt(rng, 5, 12);
  const intro = [text(`${dev.setup(n)} Treffer ist ${dev.hit}.`)];
  const sx = step("Was zählt X?", [xChoice(rng, dev.xCount, dev.trialPl, `die Anzahl der ${dev.trialPl} ohne Treffer`)], `Bei ${n} Versuchen: Zählt X die Treffer oder alle ${dev.trialPl}?`, `X zählt ${dev.xCount}.`,
    [wl("Treffer zählen", `X zählt ${dev.xCount}.`)]);
  const deg = Number(/Mittelpunktswinkel (\d+)°/.exec(dev.setup(n))![1]);
  const s1 = step("Wie lang ist die Kette? Gib n an.", [text("n = ", nf(n))], `Der Treffer-Sektor hat ${deg}°. Wie oft wird in der Angabe gedreht?`, `n = ${n}`, [wl("Länge", `Es gibt ${n} ${dev.trialPl}.`, `n=${n}\\,\\text{${dev.trialPl}}`)]);
  const q = rSub(R1, dev.p);
  const s2 = step("Wie groß ist die Trefferwahrscheinlichkeit p? Gib sie als Bruch an.", [text("p = ", bf(dev.p, [[q, "Das ist die Wahrscheinlichkeit für das Gegenteil."], [rat(1, n), "Die Trefferwahrscheinlichkeit gehört zu einer einzelnen Drehung."]]))],
    `Der Sektor hat ${deg}° von 360°. Welchen Anteil des Kreises deckt er ab?`, `p = ${frText(dev.p)}`,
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
  const st1 = {
    ...step("Ordne X und Y den passenden Parametern zu.", [s1], `Bei ${p} % Trefferwahrscheinlichkeit: Welche Wahrscheinlichkeit gehört zu Y, das die Nieten zählt?`, `X: n = ${n}, p = ${dText(pd)}; Y: n = ${n}, p = ${dText(1 - pd)}`,
      [wl("X", `X zählt ${c.xCount}.`, `X\\sim B(${n};${dTex(pd)})`), wl("Y", `Y zählt ${c.yCount}: Treffer und Nicht-Treffer tauschen die Rollen.`, `p_Y=1-p_X=1-${dTex(pd)}=${dTex(1 - pd)}`)]),
    hintRetry: `X zählt ${c.xCount}. Welche Wahrscheinlichkeit aus der Angabe gehört zu X?`,
  };
  const st2 = {
    ...step("Wie groß ist die Wahrscheinlichkeit p für Y?", [text("p für Y = ", nf(1 - pd, { decimal: true, mistakes: [pm(pd, "Y zählt das Gegenteil von X.", "Die Trefferwahrscheinlichkeit von Y ist die Gegenwahrscheinlichkeit zu der von X.", "Rechne 1 minus die Wahrscheinlichkeit von X.")] }))],
      `X hat p = ${p} %. Wie kommst du von dieser Zahl zur Wahrscheinlichkeit von Y?`, `p für Y = ${dText(1 - pd)}`, [wl("Gegenwahrscheinlichkeit", "Treffer und Nicht-Treffer ergeben zusammen 1.", `p_Y=1-${dTex(pd)}=${dTex(1 - pd)}`)]),
    hintRetry: `Zu X gehört p = ${dText(pd)}. Was ergänzt diesen Wert zu 1?`,
  };
  const st3 = {
    ...step(`Wie groß ist Y, wenn X den Wert ${k} hat?`, [text(`Ist X = ${k}, dann ist Y = `, nf(n - k, { unit: c.unit, mistakes: [pm(k, "Y zählt das Gegenteil von X, nicht dasselbe.", `${k} der ${n} ${c.unit} sind Treffer, die übrigen gehören zu Y.`, "Ziehe die Zahl der Treffer von n ab.")] }))],
      `Wenn ${k} der ${n} ${c.unit} Treffer sind, wie viele gehören dann zu Y?`, `Y = ${n - k}`,
      [wl("Nicht-Treffer", "Alle Fälle abzüglich der Treffer.", `Y=n-X=${n}\\,\\text{${c.unit}}-${k}\\,\\text{${c.unit}}=${n - k}\\,\\text{${c.unit}}`)]),
    hintRetry: `${k} der ${n} ${c.unit} sind Treffer. Ziehe diese ${k} von ${n} ab.`,
  };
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
  const evStep: Record<string, string> = {
    g2: "Zwei Stellen tragen eine 1, die dritte eine 0.",
    g1: "Eine Stelle trägt eine 1, die beiden anderen eine 0.",
    h1: "Keine Stelle oder genau eine Stelle trägt eine 1.",
    m2: "Zwei Stellen oder alle drei tragen eine 1.",
    f1: "Die erste Stelle ist eine 1, die beiden anderen sind frei.",
    l0: "Die letzte Stelle ist eine 0, die beiden anderen sind frei.",
    m1: "Die mittlere Stelle ist eine 1, die beiden anderen sind frei.",
  };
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
  const s1 = {
    ...step(`Wähle alle Folgen mit ${e.wd}.`, [ergebnisseCard(rng, n, { words: e.w, test: e.t }, 8, undefined, whyWrong)], `Zähle bei jeder Folge mit ${n} Stellen die Einsen. Wie viele Einsen verlangt „${e.w}“?`,
      `Passende Folgen: ${right.join(", ")}`,
      [wl("Einsen zählen", `Gesucht sind Folgen mit ${e.wd}.`), wl("Passende Folgen", "Das sind genau diese Folgen:", right.map(seqTex).join(",\\;"))]),
    hintRetry: `${evStep[e.kind]} Prüfe damit jede Folge der Auswahl.`,
  };
  const thr = e.kind === "g2" || e.kind === "m2" ? 2 : 1;
  const trefferEv = ["g2", "g1", "h1", "m2"].includes(e.kind);
  const s2 = {
    ...step("Wie viele Folgen sind das?", [text("Anzahl: ", nf(right.length, { mistakes: trefferEv ? [pm(thr, `${thr} ist die Zahl der Treffer. Gefragt ist, wie viele Folgen es gibt.`, "Die Anzahl der Folgen ist nicht die Trefferzahl.", "Zähle die gewählten Folgen.")] : [] }))],
      `Zähle, wie viele der Folgen mit ${n} Stellen „${e.w}“ erfüllen.`, cnt(right.length, "Folge", "Folgen"),
      [wl("Zählen", "Die passenden Folgen werden gezählt.", `${right.length}\\,\\text{${right.length === 1 ? "Folge" : "Folgen"}}`)]),
    hintRetry: `Die Folge ${right[0]} passt. Zähle alle passenden Folgen aus Schritt 1.`,
  };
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
  const hasPos = e.w.includes("Versuch");
  const positionHint = hasPos
    ? `Prüfe bei jeder Folge mit ${n} Stellen die ${ordN} Stelle und die Zahl der Einsen.`
    : `Zähle in jeder Folge mit ${n} Stellen die Einsen.`;
  const targetOnes = e.w.includes("Niete") ? n - 1 : e.w.startsWith("nur") ? 1 : 2;
  const countHint = hasPos
    ? `Zähle zuerst die Folgen mit einer ${e.w.includes("Niete") ? "0" : "1"} an der ${ord} Stelle. Welche davon haben genau ${targetOnes === 1 ? "eine Eins" : `${targetOnes} Einsen`}?`
    : `Zähle die Folgen mit ${n} Stellen, in denen genau eine Stelle eine 1 trägt.`;
  const s1 = {
    ...step("Wähle alle passenden Folgen.", [ergebnisseCard(rng, n, { words: e.w, test: e.t }, 8, e.near, e.why)], positionHint,
      `Passende Folgen: ${right.join(", ")}`,
      [wl("Bedingung lesen", `Gesucht: ${e.w}.`), wl("Passende Folgen", "Alle Folgen, die die Bedingung erfüllen:", right.map(seqTex).join(",\\;"))]),
    hintRetry: hasPos
      ? `An der ${ord} Stelle steht eine ${e.w.includes("Niete") ? "0" : "1"}. Prüfe dann die Zahl der Einsen.`
      : "Genau ein Treffer heißt: eine Stelle trägt eine 1, die anderen drei eine 0.",
  };
  const s2 = {
    ...step("Wie viele Folgen gehören zu dem Ereignis?", [text("Anzahl: ", nf(right.length))], countHint, cnt(right.length, "Folge", "Folgen"),
      [wl("Zählen", "Die passenden Folgen werden gezählt.", `${right.length}\\,\\text{${right.length === 1 ? "Folge" : "Folgen"}}`)]),
    hintRetry: `Die Folge ${right[0]} passt. Zähle die passenden Folgen aus Schritt 1.`,
  };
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
  const splitStep: Record<string, string> = {
    "5+1": "Beginne mit den Folgen, in denen alle fünf Stellen eine Eins tragen. Zähle dann die Folgen mit genau vier Einsen dazu.",
    "1+5": "Beginne mit der Folge ohne Eins. Zähle dann die Folgen mit genau einer Eins dazu.",
    "1+3": "Schreibe alle Folgen der Länge 5 auf, die mit 11 beginnen, und prüfe bei jeder die Zahl der Einsen.",
    "4": "Prüfe für jede Stelle von zwei bis fünf: Was ergibt sich, wenn dort die einzige Eins steht?",
    "3": "Beginne mit den Folgen, die an den ersten beiden Stellen eine Eins tragen. Verteile die dritte Eins auf die letzten drei Stellen.",
  };
  const splitCount: Record<string, string> = {
    "5+1": "Die Folge mit fünf Treffern ist genau eine. Zähle dann die Folgen mit genau vier Treffern dazu.",
    "1+5": "Ohne Treffer gibt es genau eine Folge, mit genau einem Treffer sind es fünf. Zähle beide Teile zusammen.",
    "1+3": "Ohne weitere Eins bleibt genau eine Folge. Zähle dann die Fälle mit genau einer weiteren Eins dazu.",
    "4": "Auf der zweiten Stelle steht die einzige Eins bei genau einer Folge. Prüfe so die übrigen Stellen.",
    "3": "Die ersten beiden Stellen sind fest. Für die dritte Eins bleiben drei Stellen, jede ergibt eine Folge.",
  };
  const intro = [text(`${tc.dev.replace("{n}", String(n))}. Eine 1 steht für ${tc.one}, eine 0 für ${tc.zero}. Gesucht ist das Ereignis: ${e.w}.`)];
  const s1 = {
    ...step("Wähle alle passenden Folgen.", [ergebnisseCard(rng, n, { words: e.w, test: e.t }, 10, e.near, e.why)], `Vergleiche jede Folge mit ${n} Stellen mit der Bedingung „${e.w}“.`,
      `Passende Folgen: ${right.join(", ")}`,
      [wl("Bedingung lesen", `Gesucht: ${e.w}.`), wl("Passende Folgen", "Alle Folgen, die die Bedingung erfüllen:", right.map(seqTex).join(",\\;"))]),
    hintRetry: splitStep[e.split],
  };
  const s2 = {
    ...step("Wie viele Folgen gehören zu dem Ereignis?", [text("Anzahl: ", nf(right.length, { mistakes: e.mis ? [e.mis] : [] }))], `Zerlege „${e.w}“ in Teile und zähle die passenden Folgen mit ${n} Stellen.`, cnt(right.length, "Folge", "Folgen"),
      [wl("Zählen", "Die passenden Folgen werden gezählt.", `${right.length}\\,\\text{${right.length === 1 ? "Folge" : "Folgen"}}`)]),
    hintRetry: splitCount[e.split],
  };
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
  const s1 = step("Wie viele Treffer hat die Folge?", [text("Treffer: ", nf(k, { mistakes: [pm(n - k, "Das ist die Zahl der Nullen.", "Treffer sind die Einsen der Folge.", "Zähle die Einsen.")] }))], `Zähle in der Folge ${seq} die Einsen.`, `k = ${k}`, [wk[0]]);
  const s2 = {
    ...step("Ergänze die Potenzen mit den Wahrscheinlichkeiten.", [potFmPfad(`P(${seqTex(seq)})=`, p, ones(seq), seq.length)], `In der Folge ${seq}: Welche Basis gilt an einer Eins, welche an einer Null?`, `P = ${frPowText(p, k)} · ${frPowText(q, n - k)}`, [wk[1], wk[2]]),
    hintRetry: `Jede Stelle der Folge ${seq} liefert einen Faktor: Eine Eins wird p, eine Null wird 1 − p. Zähle so die Hochzahlen.`,
  };
  const wrongV: WrongFrac[] = [[rMul(rPow(p, k), rPow(p, n - k)), "Jede Niete bringt den Faktor 1 − p, nicht p."], [rPow(p, k), "Die Nieten fehlen noch: Auch sie gehören zur Folge."]];
  const s3 = {
    ...step("Berechne die Wahrscheinlichkeit als Bruch.", [text(`P(${seq}) = `, bf(val, wrongV))], `Rechne für die Folge ${seq} die Treffer-Potenz und die Nieten-Potenz getrennt aus.`, `P = ${frText(val)}`, [wk[3]]),
    hintRetry: k === 0
      ? `Die Treffer-Potenz ist 1, denn die Folge hat keinen Treffer. Multipliziere dann mit der Nieten-Potenz.`
      : k === 1
        ? `Der Treffer-Faktor ist ${frText(p)}. Multipliziere dann mit der Nieten-Potenz.`
        : `Rechne zuerst ${frPowText(p, k)} = ${frText(rPow(p, k))} für die Treffer. Multipliziere dann mit der Nieten-Potenz.`,
  };
  const steps = [s1, s2, s3];
  if (level === 2) {
    const same = rng() < 0.5;
    const other = until(() => seqWithOnes(rng, n, same ? k : (k === 1 ? 2 : k - 1)), (s) => s !== seq);
    steps.push({
      ...step(`Hat die Folge ${other} dieselbe Wahrscheinlichkeit?`, [yesNo(same, { ja: "Zähle die Treffer: Es kommt auf deren Anzahl an, nicht auf die Stellen.", nein: "Zähle die Treffer: Beide Folgen haben gleich viele Treffer." })],
        `Zähle in ${other} und in ${seq} die Einsen und vergleiche.`, same ? "Ja: gleich viele Treffer." : "Nein: andere Trefferzahl.",
        [wl("Vergleich", `Die Folge ${other} hat ${ones(other)} Treffer, die Folge ${seq} hat ${k} Treffer.`, `${ones(other)}\\,\\text{Treffer}${same ? "=" : "\\ne"}${k}\\,\\text{Treffer}`), wl("Urteil", same ? "Gleiche Trefferzahl: dieselbe Wahrscheinlichkeit, die Reihenfolge spielt keine Rolle." : "Andere Trefferzahl: andere Wahrscheinlichkeit.")]),
      hintRetry: `Die Folge ${other} hat ${ones(other)} Treffer. Zähle genauso in der Folge ${seq}.`,
    });
  }
  return { intro, steps, context: `pfad${level} ${frText(p)} ${n}` };
}
function pfadStufe3(rng: Rng): Draft {
  const p = pick(rng, [0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9]);
  const n = randInt(rng, 6, 8);
  const k = randInt(rng, 2, n - 2);
  const intro = [text("In einer Bernoulli-Kette steht eine 1 für Treffer (Wahrscheinlichkeit $p=" + dTex(p) + "$) und eine 0 für Niete. Die Wahrscheinlichkeit eines Ergebnisses ist"), mt(`P=${dTex(p)}^{${k}}\\cdot ${dTex(1 - p)}^{${n - k}}`)];
  const s1 = step("Wie viele Treffer hat das Ergebnis?", [text("Treffer: ", nf(k, { mistakes: [pm(n - k, "Das ist die Zahl der Nieten.", `Die Potenz mit ${dText(p)} gehört zu den Treffern.`, "Welche Basis ist die Trefferwahrscheinlichkeit?")] }))], `Die Basis ${dText(p)} gehört zu den Treffern. Was sagt dann die Hochzahl über die Folge aus?`, `k = ${k}`,
    [wl("Treffer", `Die Basis ${dText(p)} ist die Trefferwahrscheinlichkeit, ihr Exponent die Trefferzahl.`, `k=${k}\\,\\text{Treffer}`)]);
  const s2 = step("Wie lang ist die Kette?", [text("n = ", nf(n, { mistakes: [pm(k, "Das ist nur die Zahl der Treffer.", "Die Nieten gehören auch zur Kette.", "Addiere die Exponenten."), pm(n - k, "Das ist nur die Zahl der Nieten.", "Die Treffer gehören auch zur Kette.", "Addiere die Exponenten.")] }))], `Die Hochzahlen ${k} und ${n - k} gehören zu Treffern und Nieten. Was ergibt ihre Summe?`, `n = ${n}`,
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
  const s3 = step("Welche Folgen haben genau diese Wahrscheinlichkeit?", [choiceFixed(sh.map((x) => x.s), sh.flatMap((x, i) => (x.ok ? [i] : [])), msgs, true)], `Vergleiche in den fünf Folgen die Zahl der Einsen mit den ${k} Treffern.`, `Folgen mit ${k} Einsen`,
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
  const hint1 = mit
    ? `Nach dem Zurücklegen: Wie viele der ${N} ${u.noun} liegen vor dem zweiten Zug wieder da?`
    : `Nach dem ersten Zug: Wie viele der ${N} ${u.noun} liegen vor dem zweiten Zug noch da?`;
  const hint2 = mit
    ? `Zurückgelegt: Wie viele der ${N} ${u.noun} liegen jetzt vor dem zweiten Zug da?`
    : `Der erste Zug war kein Treffer: Wie viele der verbleibenden ${N - 1} ${u.noun} sind noch ${u.hit}?`;
  const s1 = {
    ...step(`Der erste Zug ist ${u.hit}. Wie groß ist die Wahrscheinlichkeit, dass auch der zweite ${u.hit} ist?`, [text("P = ", bf(a1, w1))], hint1, `P = ${frText(a1)}`, wk1),
    ...(mit ? {} : { hintRetry: `Nach dem ersten Zug ist eines der ${M} ${u.hit}en ${u.noun} weg. Prüfe, wie viele ${u.hit}e ${u.noun} und wie viele ${u.noun} insgesamt bleiben.` }),
  };
  const s2 = {
    ...step(`Der erste Zug ist nicht ${u.hit}. Wie groß ist die Wahrscheinlichkeit, dass der zweite ${u.hit} ist?`, [text("P = ", bf(a2, w2))], hint2, `P = ${frText(a2)}`, wk2),
    ...(mit ? {} : { hintRetry: `Der erste Zug ist nicht ${u.hit}: Die ${M} ${u.hit}en ${u.noun} sind noch alle da. Die Gesamtzahl ist um eines kleiner.` }),
  };
  const s3 = step(`Vor dem ersten Zug ist die Wahrscheinlichkeit für ${u.hit} gleich ${frText(base)}. Bleibt sie für den zweiten Zug immer ${frText(base)}?`, [yesNo(mit, { ja: "Vergleiche die Ergebnisse der beiden Fragen.", nein: "Nach dem Zurücklegen liegt wieder alles wie am Anfang." })],
    `Vergleiche die Werte oben mit ${frText(base)}: Bleibt die Wahrscheinlichkeit gleich?`, mit ? "Ja: mit Zurücklegen bleibt p gleich." : "Nein: ohne Zurücklegen ändert sich p.",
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
  const s1 = {
    ...step("Das erste Los ist ein Gewinn. Wie groß ist die Wahrscheinlichkeit, dass auch das zweite ein Gewinn ist? Runde auf Zehntausendstel.", [text("P = ", nf(a1, { round: 4, mistakes: [pm(p, "Nach dem ersten Zug ist ein Los weniger in der Trommel.", "Die Trommel hat nun ein Los weniger, darunter einen Gewinn weniger.", "Verkleinere Zähler und Nenner jeweils um 1.")] }))],
      `Von ${N} Losen und ${g} Gewinnen ist ein Gewinn weg: Was liegt jetzt noch in der Trommel?`, `P ≈ ${dec4(a1)}`,
      [wl("Nach dem ersten Zug", `Ein Gewinn ist weg: ${g - 1} Gewinne unter ${N - 1} Losen.`, `${g}-1=${g - 1}\\,\\text{Gewinne},\\quad ${N}-1=${N - 1}\\,\\text{Lose}`), wl("Wahrscheinlichkeit", "Günstige durch mögliche, auf vier Stellen gerundet.", `P=\\frac{${g - 1}}{${N - 1}}\\approx ${dTex(roundDec(a1, 4))}`)]),
    hintRetry: `Rechne zuerst ${g} − 1 = ${g - 1}: So viele Gewinne sind noch da. Wie viele Lose sind überhaupt noch da?`,
  };
  const s2 = {
    ...step("Das erste Los ist eine Niete. Wie groß ist die Wahrscheinlichkeit, dass das zweite ein Gewinn ist? Runde auf Zehntausendstel.", [text("P = ", nf(a2, { round: 4, mistakes: [pm(p, "Nach dem ersten Zug ist ein Los weniger in der Trommel.", "Die Trommel hat nun ein Los weniger.", "Verkleinere den Nenner um 1.")] }))],
      `Von ${N} Losen ist eine Niete weg: Wie viele Gewinne liegen noch in der Trommel?`, `P ≈ ${dec4(a2)}`,
      [wl("Nach dem ersten Zug", `Eine Niete ist weg: ${g} Gewinne unter ${N - 1} Losen.`, `${N}-1=${N - 1}\\,\\text{Lose}`), wl("Wahrscheinlichkeit", "Günstige durch mögliche, auf vier Stellen gerundet.", `P=\\frac{${g}}{${N - 1}}\\approx ${dTex(roundDec(a2, 4))}`)]),
    hintRetry: `Rechne zuerst ${N} − 1 = ${N - 1}: So viele Lose sind noch in der Trommel. Wie viele Gewinne liegen noch darin?`,
  };
  const opts: MOpt[] = [
    { text: "brauchbar: Die Abweichung zum Wert am Anfang ist sehr klein.", ok: useful, msg: "Vergleiche die beiden Werte mit der Gewinnwahrscheinlichkeit am Anfang: Der Unterschied ist deutlich." },
    { text: "nicht brauchbar: Die Abweichung zum Wert am Anfang ist deutlich.", ok: !useful, msg: "Der Unterschied zur Anfangswahrscheinlichkeit ist sehr klein." },
    { text: "nicht brauchbar: Beim Ziehen ohne Zurücklegen ist die Näherung nie erlaubt.", ok: false, msg: "Bei einer großen Menge ändert sich die Wahrscheinlichkeit kaum, die Näherung ist dort gut." },
    { text: "brauchbar: Beim Ziehen ohne Zurücklegen ändert sich nichts.", ok: false, msg: "Die Wahrscheinlichkeit ändert sich, aber bei großer Menge kaum." },
  ];
  const s3 = step(`Man rechnet für beide Züge mit der Gewinnwahrscheinlichkeit p = ${pShow} vom Anfang. Diese Näherung ist …`, [choiceOpts(rng, opts)],
    `Vergleiche die beiden Werte oben mit ${pShow}. Wie stark weichen sie bei ${N} Losen ab?`, useful ? "brauchbar: Die Abweichung zum Wert am Anfang ist sehr klein." : "nicht brauchbar: Die Abweichung zum Wert am Anfang ist deutlich.",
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
  const s1 = {
    ...step(`Alle 19 vorher gezogenen Kinder kommen ${how.rate}. Wie groß ist dann die Wahrscheinlichkeit für das 20. Kind? Runde auf Tausendstel.`, [text("P = ", nf(lo, { round: 3, mistakes: [pm(share / 100, "Bis zum 20. Zug sind schon 19 Kinder weg.", "Es bleiben weniger Kinder und weniger Treffer übrig.", "Ziehe 19 von Zähler und Nenner ab."), pm(hi, "Sind alle 19 gezogenen Kinder Treffer, fehlen sie auch im Zähler.", "Die 19 gezogenen Kinder gehören zu den Kindern mit dem Merkmal.", "Ziehe 19 vom Zähler und vom Nenner ab.")] }))],
      `Von den ${M1} Kindern, die ${how.rate} kommen, sind 19 weg: Wie viele bleiben übrig?`, `P ≈ ${fmt3(lo)}`,
      [wl("Nach 19 Zügen", `Alle 19 gezogenen Kinder kommen ${how.rate}: Es bleiben ${M1 - 19} solche Kinder unter ${N1 - 19} Kindern.`, `${M1}-19=${M1 - 19}\\,\\text{Kinder},\\quad ${N1}-19=${N1 - 19}\\,\\text{Kinder}`), wl("Wahrscheinlichkeit", "Günstige durch mögliche.", `P=\\frac{${M1 - 19}}{${N1 - 19}}\\approx ${dTex(roundDec(lo, 3))}`)]),
    hintRetry: `Rechne zuerst ${M1} − 19 = ${M1 - 19}: So viele Kinder kommen noch ${how.rate} zur Schule. Wie viele Kinder sind insgesamt noch da?`,
  };
  const s2 = {
    ...step(`Keines der 19 vorher gezogenen Kinder kommt ${how.rate}. Wie groß ist dann die Wahrscheinlichkeit für das 20. Kind? Runde auf Tausendstel.`, [text("P = ", nf(hi, { round: 3, mistakes: [pm(share / 100, "Bis zum 20. Zug sind schon 19 Kinder weg.", "Der Nenner wird um 19 kleiner, der Zähler bleibt.", "Ziehe 19 nur vom Nenner ab."), pm(lo, "Hier hat keines der 19 gezogenen Kinder das Merkmal: Der Zähler bleibt.", "Nur die Zahl aller Kinder wird um 19 kleiner.", "Ziehe 19 nur vom Nenner ab.")] }))],
      `Wenn keines der 19 gezogenen Kinder ${how.rate} kommt, wie viele der ${M1} bleiben dann übrig?`, `P ≈ ${fmt3(hi)}`,
      [wl("Nach 19 Zügen", `Keines der 19 gezogenen Kinder kommt ${how.rate}: Es bleiben ${M1} solche Kinder unter ${N1 - 19} Kindern.`, `${N1}-19=${N1 - 19}\\,\\text{Kinder}`), wl("Wahrscheinlichkeit", "Günstige durch mögliche.", `P=\\frac{${M1}}{${N1 - 19}}\\approx ${dTex(roundDec(hi, 3))}`)]),
    hintRetry: `Rechne zuerst ${N1} − 19 = ${N1 - 19}: So viele Kinder sind noch da. Die ${M1} Kinder mit dem Merkmal bleiben alle.`,
  };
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
  const s3 = step("Welche Aussage stimmt?", [text(line2), choiceOpts(rng, optsA)], `Vergleiche bei ${N1} und ${N2} Kindern, wie stark die Werte um ${share} % schwanken.`,
    klasseVar ? "Nur bei der großen Gruppe ist die Näherung brauchbar." : "In beiden Gruppen ist die Näherung brauchbar.",
    [wl("Schule", `Die Werte liegen zwischen ${fmt3(lo)} und ${fmt3(hi)}, also nahe bei ${dText(share / 100)}.`), wl("Zweite Gruppe", klasseVar ? `Die Werte liegen zwischen ${fmt3(lo2)} und ${fmt3(hi2)}: Die Wahrscheinlichkeit schwankt sehr stark.` : `Die Werte liegen zwischen ${fmt3(lo2)} und ${fmt3(hi2)}, also nahe bei ${dText(share / 100)}.`)]);
  return { intro, steps: [s1, s2, s3], context: `naeh3 ${klasseVar}` };
}
export const naehrungBlock: BlockDef = blk("bernoulli-naehrung", (level, rng) => (level === 1 ? naehrungStufe1(rng) : level === 2 ? naehrungStufe2(rng) : naehrungStufe3(rng)));
