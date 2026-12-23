// Qualifikationsphase · Kapitel 9 (Binomialverteilung) · Knobeln und Spielen (fakultativ).
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Offene Antworten (mehrere richtige Lösungen) prüft die App über Bedingungen
// (accept, distinct an Zahlenlücken). Begründungen sind Auswahlfragen mit eigener Rückmeldung je falscher Option.
// Rechnungen mit dem Taschenrechner (Einstufung in src/content/tools-table.ts).

import type { BlockDef, Content, Inline, Rng, SelectGap } from "../types";
import type { Draft } from "./util-k12-k2c";
import { W, blk, text, tn, fmt, pick, randInt, retry, shuffle, N, selGap } from "./util-k12-k6";
import { S, wl, choiceOf, mr, poolChoice } from "./util-knobel-k12b";
import { binomPmf, binomCdf, roundDec, safeRound } from "./util-k12-k9";

const d4 = (v: number): string => String(roundDec(v, 4)).replace(".", ",");
const pct2 = (v: number): string => `${String(Math.round(v * 10000) / 100).replace(".", ",")} %`;
const pct = (v: number): string => `${String(roundDec(v * 100, 1)).replace(".", ",")} %`;
const tab = (head: Inline[][], rows: Inline[][][]): Content => ({ t: "table", head, rows });
const tex = (v: number): string => tn(v);
/** Zahlfeld mit Rundungsvorgabe (Taschenrechner): answer ungerundet */
const rg = (v: number, round: number, mistakes: ReturnType<typeof mr>[] = [], extra = {}) => N(v, mistakes, { width: round + 2, signed: false, decimal: true, round, ...extra });

// ===========================================================================
// knobel-bin-mindestens: wie oft mindestens?

/** kleinstes n, sodass P(X ≥ k) > thr */
function minN(p: number, k: number, thr: number): number {
  let n = k;
  while (1 - binomCdf(n, p, k - 1) <= thr + 1e-12) n++;
  return n;
}

const CTX_MIN = [
  { id: "wuerfel", p: 1 / 6, pTex: "\\frac{1}{6}", q: "\\frac{5}{6}", unit: "Würfen", nom: "Würfe", hit1: "eine Sechs", hit2: "zwei Sechsen", sit: "Ein Würfel wird n-mal geworfen." },
  { id: "muenze", p: 1 / 2, pTex: "\\frac{1}{2}", q: "\\frac{1}{2}", unit: "Münzwürfen", nom: "Münzwürfe", hit1: "einmal Zahl", hit2: "zweimal Zahl", sit: "Eine Münze wird n-mal geworfen." },
  { id: "rad3", p: 1 / 3, pTex: "\\frac{1}{3}", q: "\\frac{2}{3}", unit: "Drehungen", nom: "Drehungen", hit1: "einmal Rot", hit2: "zweimal Rot", sit: "Ein Glücksrad hat drei gleich große Felder, eines davon ist rot. Es wird n-mal gedreht." },
  { id: "karte4", p: 1 / 4, pTex: "\\frac{1}{4}", q: "\\frac{3}{4}", unit: "Zügen", nom: "Züge", hit1: "ein Herz", hit2: "zwei Herzen", sit: "Aus einem Kartenspiel mit vier gleich großen Farben wird n-mal mit Zurücklegen eine Karte gezogen." },
  { id: "dart", p: 0.3, pTex: "0{,}3", q: "0{,}7", unit: "Würfen", nom: "Würfe", hit1: "ein Treffer", acc1: "einen Treffer", hit2: "zwei Treffer", sit: "{N} trifft beim Dartwurf mit Wahrscheinlichkeit 0,3 und wirft n-mal." },
  { id: "ziel", p: 0.2, pTex: "0{,}2", q: "0{,}8", unit: "Versuchen", nom: "Versuche", hit1: "ein Treffer", acc1: "einen Treffer", hit2: "zwei Treffer", sit: "{N} trifft beim Torwandschießen mit Wahrscheinlichkeit 0,2 und schießt n-mal." },
  { id: "los", p: 0.1, pTex: "0{,}1", q: "0{,}9", unit: "Losen", nom: "Lose", hit1: "ein Gewinn", acc1: "einen Gewinn", hit2: "zwei Gewinne", sit: "Bei einer Tombola ist jedes Los mit Wahrscheinlichkeit 0,1 ein Gewinn. Du ziehst n Lose, unabhängig voneinander." },
  { id: "keim", p: 0.05, pTex: "0{,}05", q: "0{,}95", unit: "Samen", nom: "Samen", hit1: "ein Same, der nicht keimt", acc1: "einen Samen, der nicht keimt", hit2: "zwei Samen, die nicht keimen", sit: "Ein Samenkorn keimt mit Wahrscheinlichkeit 0,95. Es werden n Samen ausgesät, unabhängig voneinander. Treffer heißt hier: Der Same keimt nicht." },
  { id: "pannen", p: 0.02, pTex: "0{,}02", q: "0{,}98", unit: "Teilen", nom: "Teile", hit1: "ein Ausschussteil", hit2: "zwei Ausschussteile", sit: "Jedes Teil einer Maschine ist mit Wahrscheinlichkeit 0,02 Ausschuss, unabhängig von den anderen. Man prüft n Teile." },
] as const;

function minGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const k = level === 3 ? 2 : 1;
    const pool = level === 1 ? CTX_MIN.slice(0, 4) : level === 2 ? CTX_MIN.slice(4) : CTX_MIN.slice(0, 7);
    const { c, thr, n } = retry(() => {
      const c = pick(rng, pool);
      const thr = pick(rng, [0.75, 0.8, 0.85, 0.9, 0.95, 0.99]);
      const n = minN(c.p, k, thr);
      const hi = 1 - binomCdf(n, c.p, k - 1), lo = 1 - binomCdf(n - 1, c.p, k - 1);
      return n >= 3 && n <= 160 && hi - thr > 0.003 && thr - lo > 0.003 ? { c, thr, n } : null;
    });
    const thrTxt = fmt(thr * 100);
    const hit = k === 1 ? c.hit1 : c.hit2;
    const comma = hit.includes(",") ? "," : ""; // Relativsatz schließen
    const hitAcc = k === 1 && "acc1" in c ? c.acc1 : hit;
    const askOld = `Wie viele ${c.nom} braucht man mindestens, damit mit einer Wahrscheinlichkeit von mehr als ${thrTxt} % mindestens ${hit} ${k === 1 ? "vorkommt" : "vorkommen"}?`;
    const ask = askOld.replace(`${hit} `, `${hit}${comma} `);
    const intro = text(c.sit.replace("{N}", pick(rng, ["Lea", "Tim", "Mia", "Jonas", "Aylin"])).replace("n-mal", pick(rng, ["n-mal", "n-mal nacheinander"])));
    const ge = (x: number) => 1 - binomCdf(x, c.p, k - 1);
    const nG = N(n, [mr(n - 1, `Bei ${n - 1} ${c.unit} beträgt die Wahrscheinlichkeit erst ${pct(ge(n - 1))}. Das reicht noch nicht über ${thrTxt} %.`, 1), mr(n + 1, `Mit ${n + 1} ${c.unit} wird die Schwelle überschritten. Das gelingt aber schon mit weniger. Gesucht ist die kleinste Zahl.`, 1)], { width: 3, signed: false });
    const steps = [];
    if (level === 1) {
      const right = `$1-\\left(${c.q}\\right)^{n}>${tex(thr)}$`;
      steps.push({ keyInstruction: `${askOld} Welche Ungleichung gehört dazu? Rechne mit dem Gegenereignis „kein Treffer“.`, ...S(`${ask} Welche Ungleichung gehört dazu? Rechne mit dem Gegenereignis „kein Treffer“.`, [intro, choiceOf(rng, right, [
        { text: `$\\left(${c.q}\\right)^{n}>${tex(thr)}$`, message: "Das ist die Wahrscheinlichkeit für „kein Treffer“. Gesucht ist die Wahrscheinlichkeit für „mindestens einen Treffer“, also das Gegenteil davon." },
        { text: `$1-\\left(${c.pTex}\\right)^{n}>${tex(thr)}$`, message: "Das Gegenereignis ist „kein Treffer“. Dafür gilt die Wahrscheinlichkeit 1 − p in jedem Versuch." },
        { text: `$1-\\left(${c.q}\\right)^{n}<${tex(thr)}$`, message: "Hier steht die Wahrscheinlichkeit für mindestens einen Treffer unter der Schwelle. Gefordert ist, dass sie darüber liegt." },
        { text: `$n\\cdot ${c.pTex}>${tex(thr)}$`, message: "Das wäre der Erwartungswert, nicht die Wahrscheinlichkeit. Die Wahrscheinlichkeit für mindestens einen Treffer ist keine Summe der Einzelwahrscheinlichkeiten." },
      ])],
        "Mindestens ein Treffer ist das Gegenteil von keinem Treffer. Wie wahrscheinlich ist es, dass in n Versuchen nie ein Treffer fällt?",
        "Bei einem Versuch ist „kein Treffer“ mit Wahrscheinlichkeit 1 − p. In n unabhängigen Versuchen multiplizieren sich diese Wahrscheinlichkeiten.", [
          W("Gegenereignis", "Mindestens ein Treffer ist das Gegenteil von „kein Treffer“.", `P(X\\ge 1)=1-P(X=0)=1-\\left(${c.q}\\right)^{n}`),
        ]) });
    }
    steps.push({ keyInstruction: askOld, ...S(ask, [intro, text("kleinste Anzahl ", nG, ` ${c.nom}`)],
      k === 1 ? "Probiere nacheinander größere Zahlen für n. Die Wahrscheinlichkeit für „kein Treffer“ wird mit jedem Versuch kleiner. Ab wann liegt sie unter " + fmt(Math.round((1 - thr) * 100)) + " %?" : "Probiere nacheinander größere Zahlen für n. Die Wahrscheinlichkeit für „höchstens ein Treffer“ wird mit jedem Versuch kleiner. Ab wann liegt sie unter " + fmt(Math.round((1 - thr) * 100)) + " %?",
      k === 1 ? "Rechne mit dem Taschenrechner (1 − p)ⁿ für verschiedene n aus. Oder löse die Ungleichung mit dem Logarithmus." : "Für „mindestens zwei“ ziehst du von 1 die Wahrscheinlichkeiten für null und für genau einen Treffer ab. Probiere mit dem Taschenrechner verschiedene n.", [
        k === 1
          ? W("Ansatz", "Die Wahrscheinlichkeit für mindestens einen Treffer soll über der Schwelle liegen.", `1-\\left(${c.q}\\right)^{n}>${tex(thr)}\\ \\Rightarrow\\ \\left(${c.q}\\right)^{n}<${tex(roundDec(1 - thr, 4))}`)
          : W("Ansatz", "Mindestens zwei Treffer: Von 1 werden „kein Treffer“ und „genau ein Treffer“ abgezogen.", `P(X\\ge 2)=1-P(X=0)-P(X=1)>${tex(thr)}`),
        wl("Ergebnis", `Bei ${n - 1} ${c.unit} ist die Wahrscheinlichkeit ${pct2(ge(n - 1))}, bei ${n} ${c.unit} ${pct2(ge(n))}. Erst ${n} ${c.nom} überschreiten die Schwelle.`),
      ]) });
    if (level >= 2) {
      const thr2 = thr === 0.99 ? 0.999 : 0.99;
      const n2 = minN(c.p, k, thr2);
      steps.push({ keyInstruction: `Wie viele ${c.nom} braucht man mindestens, wenn die Wahrscheinlichkeit für mindestens ${hit} sogar größer als ${fmt(thr2 * 100)} % sein soll?`, ...S(`Wie viele ${c.nom} braucht man mindestens, wenn die Wahrscheinlichkeit für mindestens ${hitAcc}${comma} sogar größer als ${fmt(thr2 * 100)} % sein soll?`, [intro, text("kleinste Anzahl ", N(n2, [mr(n, `Das ist die Zahl für ${thrTxt} %. Für die höhere Sicherheit braucht man mehr.`, 0)], { width: 3, signed: false }), ` ${c.nom}`)],
        "Die Schwelle ist höher geworden. Muss n größer oder kleiner werden? Probiere vom bisherigen Ergebnis aus nach oben.", "Rechne die Wahrscheinlichkeit für mehrere n aus und grenze die Lösung ein.", [
          wl("Ergebnis", `Bei ${n2 - 1} ${c.unit} sind es ${pct2(ge(n2 - 1))}, bei ${n2} ${c.unit} ${pct2(ge(n2))}.`),
        ]) });
    }
    if (level === 3) {
      const n1 = minN(c.p, 1, thr);
      steps.push(S("Für „mindestens zwei Treffer“ braucht man mehr Versuche als für „mindestens einen Treffer“. Warum?", [poolChoice(rng, ["Die Bedingung ist strenger: Zwei Treffer schließen mindestens einen ein.", "Mindestens zwei Treffer sind seltener, denn sie sind Teil von „mindestens einem“."], [
        { text: "Mit zwei Treffern wird die Trefferwahrscheinlichkeit p doppelt so groß.", message: "Die Trefferwahrscheinlichkeit p ändert sich nicht. Nur die Bedingung an die Zahl der Treffer ändert sich." },
        { text: "Die Zahl der nötigen Versuche verdoppelt sich immer genau.", message: "Rechne nach: Vergleiche die beiden Ergebnisse. Sie stehen nicht im Verhältnis 1 : 2." },
        { text: "Zwei Treffer sind doppelt so wahrscheinlich wie ein Treffer.", message: "Das Gegenteil trifft zu: Zwei Treffer sind weniger wahrscheinlich als mindestens ein Treffer." },
        { text: "Bei mehr geforderten Treffern kommen schneller genug Versuche zusammen.", message: "Mit mehr Versuchen steigt die Zahl der Treffer. Dann dauert es für mehr Treffer länger." },
        { text: "Beim zweiten Treffer ändert sich die Trefferwahrscheinlichkeit.", message: "Die Versuche sind unabhängig, p bleibt in jedem Versuch gleich." },
      ])], "Vergleiche die beiden Ereignisse: Welches schließt das andere ein?", `Für mindestens einen Treffer genügen ${n1} ${c.nom}. Warum reicht das für zwei Treffer nicht?`, [
        wl("Strengere Bedingung", `Für mindestens einen Treffer reichen ${n1} ${c.nom}, für mindestens zwei erst ${n}. Das Ereignis „mindestens zwei“ ist in „mindestens eins“ enthalten und daher weniger wahrscheinlich.`),
      ]));
    }
    return { steps };
  };
}

// ===========================================================================
// knobel-bin-wahrscheinlichster: der wahrscheinlichste Wert und der Erwartungswert

interface ModeData { n: number; p: number; pTex: string; modes: number[] }
const MODE_P = [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8];
function modeList(level: 1 | 2 | 3): ModeData[] {
  const out: ModeData[] = [];
  const [n0, n1] = level === 1 ? [4, 8] : level === 2 ? [6, 12] : [3, 15];
  for (let n = n0; n <= n1; n++) for (const p of MODE_P) {
    const pmf = Array.from({ length: n + 1 }, (_, k) => binomPmf(n, p, k));
    const mx = Math.max(...pmf);
    const modes = pmf.map((v, k) => (Math.abs(v - mx) < 1e-12 ? k : -1)).filter((k) => k >= 0);
    if (level === 3 ? modes.length !== 2 : modes.length !== 1) continue;
    if (level === 2 && Number.isInteger(Math.round(n * p * 1e6) / 1e6)) continue;
    if (level === 1 && p > 0.6) continue;
    out.push({ n, p, pTex: String(p).replace(".", "{,}"), modes });
  }
  return out;
}
const MODE_LISTS = { 1: modeList(1), 2: modeList(2), 3: modeList(3) };
function modeData(rng: Rng, level: 1 | 2 | 3): ModeData {
  return pick(rng, MODE_LISTS[level]);
}

function modeGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const { n, p, pTex, modes } = modeData(rng, level);
    const mu = n * p;
    const pt = pTex.replace("{,}", ",");
    const intro = text(`X ist binomialverteilt mit n = ${n} und p = ${pt}.`);
    const steps = [];
    const m0 = modes[0];
    const len = level === 3 ? 4 : 3;
    const start = level === 3 ? Math.max(0, Math.min(m0 - 1, n - len + 1)) : Math.max(0, Math.min(m0 - randInt(rng, 0, 2), n - len + 1));
    const ks = Array.from({ length: len }, (_, i) => start + i);
    const table = tab([["k"], ...ks.map((k) => [String(k)] as Inline[])], [[["P(X = k)"], ...ks.map((k) => [rg(binomPmf(n, p, k), 4)] as Inline[])]]);
    const fixedTable = tab([["k"], ...ks.map((k) => [String(k)] as Inline[])], [[["P(X = k)"], ...ks.map((k) => [d4(binomPmf(n, p, k))] as Inline[])]]);
    const bern = (title: string) => W(title, "Für jedes k wird die Formel von Bernoulli angewendet.", `P(X=k)=\\binom{${n}}{k}\\cdot ${pTex}^{k}\\cdot (1-${pTex})^{${n}-k}`);
    if (level === 1) {
      steps.push(S("Berechne den Erwartungswert von X.", [intro, text("μ = ", N(mu, [mr(n, "Das ist die Zahl der Versuche. Der Erwartungswert ist die Zahl der Versuche mal die Trefferwahrscheinlichkeit.", 0)], { width: 4, signed: false, decimal: true }))],
        "Wie viele Treffer erwartest du im Mittel bei n Versuchen und Trefferwahrscheinlichkeit p?", "Multipliziere die Zahl der Versuche mit der Trefferwahrscheinlichkeit.", [
          W("Erwartungswert", "Der Erwartungswert einer Binomialverteilung ist n mal p.", `\\mu=n\\cdot p=${n}\\cdot ${pTex}=${tex(mu)}`),
        ]));
    }
    steps.push(S(`Berechne ${ks.length === 4 ? "die Wahrscheinlichkeiten" : "die drei Wahrscheinlichkeiten"} in der Tabelle. Runde auf vier Stellen.`, [intro, table],
      "Wende die Formel von Bernoulli an: Anzahl der Pfade, Trefferwahrscheinlichkeit hoch k, Gegenwahrscheinlichkeit hoch (n − k).", "Rechne P(X = k) = (n über k) · pᵏ · (1 − p)ⁿ⁻ᵏ nacheinander für jedes k der Tabelle.", [
        bern("Bernoulli"),
        wl("Werte", ks.map((k) => `P(X = ${k}) = ${d4(binomPmf(n, p, k))}`).join(", ") + "."),
      ]));
    if (level < 3) {
      const wrongs = [];
      if (Math.round(mu) !== m0) wrongs.push(mr(Math.round(mu), "Gerundet auf die nächste ganze Zahl liegst du hier nicht richtig. Vergleiche die Wahrscheinlichkeiten benachbarter Werte.", 1));
      if (!Number.isInteger(mu)) wrongs.push(mr(mu, "X kann nur ganze Zahlen annehmen. Welche ganze Zahl ist am wahrscheinlichsten?", 1));
      steps.push(S(`Welcher Wert von X ist am wahrscheinlichsten?${Number.isInteger(mu) ? "" : " Der Erwartungswert ist keine ganze Zahl."}`, [intro, fixedTable, text("wahrscheinlichster Wert ", N(m0, wrongs, { width: 3, signed: false }))],
        "Vergleiche die Wahrscheinlichkeiten benachbarter Werte. Ab wann sinken sie wieder?", "Welcher Wert hat die größte Wahrscheinlichkeit? Liegen die Nachbarwerte dieses Werts beide darunter?", [
          wl("Größte Wahrscheinlichkeit", `Der Wert mit der größten Wahrscheinlichkeit ist ${m0}. Danach werden die Wahrscheinlichkeiten kleiner.`),
        ]));
    } else {
      const cond = `x = ${modes[0]} or x = ${modes[1]}`;
      const g = (v: number) => N(v, [], { width: 3, signed: false, accept: cond, distinct: "m", acceptMessage: "Dieser Wert hat nicht die größte Wahrscheinlichkeit. Vergleiche die Wahrscheinlichkeiten in der Tabelle." });
      steps.push(S("Welche Werte von X sind am wahrscheinlichsten? Gib alle an.", [intro, fixedTable, text("wahrscheinlichste Werte ", g(modes[0]), " und ", g(modes[1]))],
        "Welche Werte der Tabelle haben die größte Wahrscheinlichkeit? Vergleiche sie genau.", "Es gibt zwei solche Werte. Wie liegen sie zueinander?", [
          wl("Zwei Werte", `${modes[0]} und ${modes[1]} haben die gleiche größte Wahrscheinlichkeit, nämlich ${d4(binomPmf(n, p, modes[0]))}.`),
        ]));
      steps.push(S("Warum gibt es hier zwei wahrscheinlichste Werte?", [poolChoice(rng, [`Der Quotient P(X = ${modes[1]}) geteilt durch P(X = ${modes[0]}) ist genau 1.`], [
        { text: "Das ist ein Rechenfehler.", message: "Zwei gleich große Wahrscheinlichkeiten sind möglich, wenn der Quotient benachbarter Werte genau 1 ist." },
        { text: "Weil n gerade ist.", message: "Auch bei geraden n gibt es meist nur einen höchsten Wert. Entscheidend ist der Quotient benachbarter Wahrscheinlichkeiten." },
        { text: `Der Quotient P(X = ${modes[1]}) geteilt durch P(X = ${modes[0]}) ist gerade der Erwartungswert.`, message: "Der Quotient benachbarter Wahrscheinlichkeiten hat mit dem Erwartungswert nichts zu tun. Wann sind zwei Zahlen gleich groß?" },
        { text: `Der Quotient P(X = ${modes[0]}) geteilt durch P(X = ${modes[1]}) ist größer als 1 und wächst weiter.`, message: "Dann wäre der linke Wert größer. Beide Wahrscheinlichkeiten sind aber gleich." },
        { text: "Der Quotient benachbarter Wahrscheinlichkeiten ist bei jeder Binomialverteilung am Gipfel gleich 1.", message: "Meist springt der Quotient von einem Wert über 1 auf einen Wert unter 1, ohne genau 1 zu treffen. Hier ist es ein Sonderfall." },
        { text: "Das ist ein Rechenfehler, es kann nur einen wahrscheinlichsten Wert geben.", message: "Zwei gleich große Wahrscheinlichkeiten sind möglich, wenn der Quotient benachbarter Werte genau 1 ist." },
      ])], "Wie ändert sich P(X = k) von einem Wert zum nächsten? Wann wächst sie, wann sinkt sie?", "Der Quotient P(X = k + 1) geteilt durch P(X = k) fällt mit steigendem k. Wann ist er genau 1?", [
        W("Quotient", `Das ist der Quotient benachbarter Wahrscheinlichkeiten. Für k = ${modes[0]} ist er gleich 1. Dann sind beide Wahrscheinlichkeiten gleich.`, `\\frac{P(X=k+1)}{P(X=k)}=\\frac{${n}-k}{k+1}\\cdot\\frac{${pTex}}{1-${pTex}}`),
      ]));
    }
    if (level === 2) {
      steps.push(S("Der Erwartungswert ist keine ganze Zahl. Was sagt er dann aus?", [poolChoice(rng, ["Er ist der Mittelwert über viele Durchführungen, auch wenn er nie auftritt."], [
        { text: "Er ist ein Rechenfehler und muss auf eine ganze Zahl gerundet werden.", message: "Der Erwartungswert muss nicht ganzzahlig sein. Er beschreibt einen Durchschnitt über viele Durchführungen." },
        { text: "Er ist der wahrscheinlichste Wert und tritt deshalb am häufigsten auf.", message: "Vergleiche mit deinem Ergebnis: Der wahrscheinlichste Wert ist eine ganze Zahl, der Erwartungswert nicht." },
        { text: "Er kann nie eintreten, also hat er keinerlei Bedeutung für die Aufgabe.", message: "Er hat eine Bedeutung als Mittelwert über viele Durchführungen, auch wenn ein einzelnes Ergebnis ihn nie annimmt." },
        { text: "Er ist die kleinste Zahl, die mit Wahrscheinlichkeit über 50 % erreicht wird.", message: "Das beschreibt etwas anderes, nämlich einen Median. Der Erwartungswert ist ein Durchschnitt." },
        { text: "Er ist immer die ganze Zahl, die dem wahrscheinlichsten Wert am nächsten liegt.", message: "Der Erwartungswert ist ein genauer Durchschnittswert und wird nicht gerundet." },
      ])], "Wie berechnest du einen Durchschnitt aus vielen ganzzahligen Werten?", "Kann der Durchschnitt aus ganzen Zahlen eine Kommazahl sein?", [
        wl("Mittelwert", "Der Erwartungswert ist der Mittelwert auf lange Sicht. Ein Durchschnitt aus ganzen Zahlen muss keine ganze Zahl sein."),
      ]));
    }
    return { steps };
  };
}

// ===========================================================================
// knobel-bin-lotto: Sechser im Lotto?

const LOTTO = [
  { name: "Lotto 6 aus 49", q: 13983816, draws: [1, 2], drawName: ["einmal pro Woche", "zweimal pro Woche"] },
  { name: "Lotto 6 aus 45", q: 8145060, draws: [1], drawName: ["einmal pro Woche"] },
  { name: "Eurojackpot (5 aus 50 und 2 aus 12)", q: 139838160, draws: [1, 2], drawName: ["einmal pro Woche", "zweimal pro Woche"] },
] as const;
const thin = (n: number): string => fmt(n);

/** Kleine Wahrscheinlichkeit als Zehnerpotenz statt in Computerschreibweise (7,4e-7) */
function klein(x: number): string {
  if (x >= 0.001) return tn(roundDec(x, 6));
  let k = -Math.floor(Math.log10(x));
  let m = roundDec(x * 10 ** k, 2);
  if (m >= 10) { m /= 10; k--; }
  return `${tn(m)}\\cdot 10^{-${k}}`;
}

function lottoGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const L = pick(rng, LOTTO);
    const di = randInt(rng, 0, L.draws.length - 1);
    const perWeek = L.draws[di];
    const years = level === 1 ? pick(rng, [1, 2, 3, 4]) : pick(rng, [5, 10, 20, 40]);
    const n = 52 * perWeek * years;
    const p = 1 / L.q;
    const pAny = 1 - Math.pow(1 - p, n);
    const who = pick(rng, ["Anna", "Ben", "Carla", "Deniz", "Eva", "Faruk"]);
    const intro = text(`Bei „${L.name}“ ist die Wahrscheinlichkeit für den Hauptgewinn bei einem Tipp 1 : ${thin(L.q)}. ${who} spielt ${L.drawName[di]}${level === 3 ? "" : years === 1 ? " ein Jahr lang" : ` ${years} Jahre lang`}, unabhängig von früheren Ziehungen. Ein Jahr hat 52 Wochen.`);
    const steps = [];
    if (level === 1) {
      steps.push(S("Welche Rechnung gibt die Wahrscheinlichkeit für mindestens einen Hauptgewinn?", [intro, choiceOf(rng, "$1-(1-p)^{n}$", [
        { text: "$n\\cdot p^{n}$", message: "Das wäre die Wahrscheinlichkeit, bei jeder Ziehung zu gewinnen. Gesucht ist mindestens ein Gewinn." },
        { text: "$(1-p)^{n}$", message: "Das ist die Wahrscheinlichkeit für keinen Gewinn. Gesucht ist das Gegenteil." },
        { text: "$p^{n}$", message: "Das ist die Wahrscheinlichkeit, bei allen Ziehungen zu gewinnen." },
      ])], "Mindestens ein Gewinn ist das Gegenteil von keinem Gewinn. Wie wahrscheinlich ist ein Verlust in einer Ziehung, wie in n Ziehungen?", "In jeder Ziehung gewinnt man mit Wahrscheinlichkeit p nicht. Wie berechnest du, dass das n-mal hintereinander geschieht?", [
        W("Gegenereignis", "Mindestens ein Gewinn ist das Gegenteil von keinem Gewinn in n Ziehungen.", "P(X\\ge 1)=1-(1-p)^{n}"),
      ]));
    }
    if (level < 3) {
      const ans = 1 / pAny;
      steps.push(S(`Die Wahrscheinlichkeit für mindestens einen Hauptgewinn in ${years === 1 ? "diesem Jahr" : `diesen ${years} Jahren`} lässt sich als 1 : ☐ schreiben. Gib die Zahl an.`, [intro, text("1 : ", N(Math.round(ans), [mr(n, "Das ist die Zahl der Ziehungen, nicht die Zahl hinter dem Doppelpunkt.", 1)], { width: 10, signed: false, relTolerance: 0.02 }))],
        `Berechne die Wahrscheinlichkeit für mindestens einen Hauptgewinn in ${thin(n)} Ziehungen. Wie schreibst du sie als 1 durch eine Zahl?`,
        "Rechne P = 1 − (1 − p)ⁿ aus. Mit so kleinem p ist das ungefähr n · p. Bilde dann den Kehrwert.", [
          W("Wahrscheinlichkeit", `Mit n = ${thin(n)} Ziehungen und p = 1 : ${thin(L.q)}.`, `P=1-\\left(1-\\frac{1}{${L.q}}\\right)^{${n}}\\approx ${klein(pAny)}`),
          W("Kehrwert", "1 durch die Wahrscheinlichkeit gibt die Zahl hinter dem Doppelpunkt.", `\\frac{1}{P}\\approx ${thin(Math.round(ans))}`),
        ]));
      steps.push(S("Warum darf man hier n · p als Näherung nehmen?", [poolChoice(rng, ["Weil p sehr klein ist, ist 1 − (1 − p)ⁿ fast n · p.", "Weil p winzig ist und die Glieder mit p² kaum zählen."], [
        { text: "Weil n sehr groß ist und dadurch alles gleichmäßig wird.", message: "Ein großes n allein reicht nicht. Entscheidend ist, dass das Produkt n · p klein bleibt, also p sehr klein ist." },
        { text: "Weil man bei jeder Ziehung gewinnen kann, wenn man Glück hat.", message: "Das erklärt die Näherung nicht. Es kommt auf die Größe von n · p an." },
        { text: "Weil die Ziehungen voneinander abhängen und sich ausgleichen.", message: "Die Ziehungen sind unabhängig. Das ist Voraussetzung der Binomialverteilung, nicht der Grund für die Näherung." },
        { text: "Weil die Wahrscheinlichkeit für einen Gewinn bei jeder Ziehung steigt.", message: "p bleibt bei jeder Ziehung gleich. Prüfe, was bei sehr kleinem p mit p² geschieht." },
        { text: "Weil man in jedem Fall höchstens einmal gewinnen kann.", message: "Man kann mehrmals gewinnen. Die Näherung hängt an der Kleinheit von p." },
      ])], "Was passiert mit den Gliedern, die mit p² und höheren Potenzen beginnen, wenn p winzig ist?", "Bei winzigem p ist p² noch viel kleiner. Die Näherung lässt diese Glieder weg.", [
        wl("Näherung", "Für sehr kleines p fallen die Glieder mit p² und höheren Potenzen kaum ins Gewicht. Dann gilt 1 − (1 − p)ⁿ ≈ n · p."),
      ]));
    } else {
      const thr3 = pick(rng, [0.5, 0.9, 0.99]);
      const nHalf = Math.log(1 - thr3) / Math.log(1 - p);
      const yrs = nHalf / (52 * perWeek);
      const thrTex = tn(thr3);
      steps.push(S(`Wie viele Jahre müsste man ${L.drawName[di]} spielen, damit die Wahrscheinlichkeit für mindestens einen Hauptgewinn über ${fmt(thr3 * 100)} % liegt? Runde auf ein Jahr.`, [intro, text("Jahre ", N(Math.round(yrs), [mr(Math.round(nHalf), "Das ist die Zahl der Ziehungen. Teile noch durch die Ziehungen pro Jahr.", 0)], { width: 9, signed: false, relTolerance: 0.01 }))],
        `Setze 1 − (1 − p)ⁿ gleich ${fmt(thr3)} und löse nach n auf. Wie holst du n aus dem Exponenten?`, `Löse (1 − p)ⁿ = ${fmt(roundDec(1 - thr3, 4))} mit dem Logarithmus. Der Taschenrechner kommt mit ln(1 − p) gut zurecht. Teile dann durch die Ziehungen pro Jahr.`, [
          W("Ansatz", "Mindestens ein Gewinn mit der gewünschten Wahrscheinlichkeit.", `1-(1-p)^{n}=${thrTex}\\ \\Rightarrow\\ (1-p)^{n}=${tn(roundDec(1 - thr3, 4))}`),
          W("Logarithmus", "Der Logarithmus holt n aus dem Exponenten.", `n=\\frac{\\ln(${tn(roundDec(1 - thr3, 4))})}{\\ln(1-p)}\\approx ${thin(Math.round(nHalf))}`),
          W("Jahre", `Pro Jahr gibt es ${52 * perWeek} Ziehungen.`, `\\frac{${thin(Math.round(nHalf))}}{${52 * perWeek}}\\approx ${thin(Math.round(yrs))}`),
        ]));
      steps.push(S("Das Ergebnis ist viel größer als ein Menschenleben. Was sagt das über den Hauptgewinn?", [poolChoice(rng, ["Ein Hauptgewinn ist praktisch nie zu erwarten, die Chance bleibt winzig."], [
        { text: `Nach so vielen Jahren gewinnt man mit Sicherheit einmal.`, message: `Auch nach dieser Zeit liegt die Wahrscheinlichkeit nur bei ${fmt(thr3 * 100)} %. Sicher ist der Gewinn nie.` },
        { text: "Die Rechnung kann nicht stimmen, weil die Zeitspanne zu lang ist.", message: "Die Rechnung stimmt. Die große Zahl zeigt, wie klein p ist." },
        { text: "Lotto lohnt sich langfristig, wenn man früh genug damit anfängt.", message: "Auch frühes Beginnen ändert die Wahrscheinlichkeit pro Ziehung nicht. Ein Hauptgewinn bleibt sehr unwahrscheinlich." },
        { text: "Mit mehr Tipps pro Ziehung erreicht man das Ziel ohne Weiteres in einem Leben.", message: "Mehr Tipps erhöhen n, aber die Zahl bleibt gewaltig. Rechne mit der Zahl der Tipps im Leben nach." },
        { text: "Wer lange spielt, gewinnt immer genau einmal.", message: "Auch das ist nicht so. Mehrere Gewinne oder kein Gewinn sind genauso möglich." },
      ])], "Vergleiche die Zahl der Jahre mit einem Menschenleben.", "Wie viele Ziehungen erlebt ein Mensch im Leben, und wie viele wären für die gewünschte Wahrscheinlichkeit nötig?", [
        wl("Größenordnung", "Ein Menschenleben hat nur wenige Tausend Ziehungen. Für die gewünschte Wahrscheinlichkeit sind Millionen nötig."),
      ]));
    }
    return { steps };
  };
}

// ===========================================================================
// knobel-bin-bernoulli: Bernoulli-Kette oder nicht?

interface Sit { text: string; kind: "ja" | "nein" | "naehe"; why: string }
const SITS: Sit[] = [
  { text: "Eine Münze wird 20-mal geworfen. X zählt, wie oft Zahl fällt.", kind: "ja", why: "Jeder Wurf hat zwei Ausgänge, p bleibt 0,5, die Würfe sind unabhängig." },
  { text: "Aus einer Urne mit 5 roten und 5 blauen Kugeln wird viermal mit Zurücklegen gezogen. X zählt die roten Kugeln.", kind: "ja", why: "Durch das Zurücklegen bleibt p bei jedem Zug 0,5 und die Züge sind unabhängig." },
  { text: "Aus einer Urne mit 5 roten und 5 blauen Kugeln wird viermal ohne Zurücklegen gezogen. X zählt die roten Kugeln.", kind: "nein", why: "Ohne Zurücklegen ändert sich die Wahrscheinlichkeit für Rot von Zug zu Zug." },
  { text: "Ein Würfel wird so lange geworfen, bis die erste Sechs fällt. X zählt die Würfe.", kind: "nein", why: "Die Zahl der Versuche steht nicht von vornherein fest." },
  { text: "Zwei Würfel werden 12-mal geworfen. X zählt, wie oft die Summe 7 ist.", kind: "ja", why: "Bei jedem Wurf ist die Summe 7 mit Wahrscheinlichkeit 1/6, die Würfe sind unabhängig." },
  { text: "Eine Maschine liefert Teile, jedes ist mit 3 % Wahrscheinlichkeit defekt, unabhängig von den anderen. Man prüft 50 Teile. X zählt die defekten.", kind: "ja", why: "Zwei Ausgänge, gleichbleibende Wahrscheinlichkeit und Unabhängigkeit sind gegeben." },
  { text: "Aus einem Skatblatt mit 32 Karten werden drei Karten ohne Zurücklegen gezogen. X zählt die Asse.", kind: "nein", why: "Ohne Zurücklegen und bei nur 32 Karten ändert sich die Wahrscheinlichkeit für ein Ass merklich." },
  { text: "Eine Münze wird 8-mal geworfen. X zählt, wie oft zweimal hintereinander Kopf fällt.", kind: "nein", why: "Benachbarte Paare teilen sich einen Wurf. Ob ein Paar zählt, hängt davon ab, ob das Nachbarpaar zählt." },
  { text: "Eine Schützin trifft mit Wahrscheinlichkeit 0,7 und schießt 15-mal, jeder Schuss unabhängig. X zählt die Treffer.", kind: "ja", why: "Zwei Ausgänge, p bleibt 0,7, die Schüsse sind unabhängig." },
  { text: "Ein Glücksrad hat drei gleich große Felder, eines davon ist rot. Es wird 9-mal gedreht. X zählt, wie oft Rot erscheint.", kind: "ja", why: "Bei jeder Drehung ist die Wahrscheinlichkeit für Rot 1/3, die Drehungen sind unabhängig." },
  { text: "Eine Münze wird geworfen, bis zum dritten Mal Zahl gefallen ist. X zählt die Würfe.", kind: "nein", why: "Die Zahl der Versuche steht nicht von vornherein fest." },
  { text: "Drei Freunde würfeln nacheinander. Jeder wirft nur, wenn der Vorige keine Sechs hatte. X zählt die Sechsen.", kind: "nein", why: "Ob ein Freund überhaupt würfelt, hängt vom Ergebnis des Vorigen ab. Die Zahl der Versuche ist nicht fest." },
  { text: "Aus einer Stadt mit 12 000 Einwohnern, davon 30 % Raucher, werden 8 zufällig ohne Zurücklegen befragt. X zählt die Raucher.", kind: "naehe", why: "Ohne Zurücklegen ändert sich p nur minimal, weil 8 gegenüber 12 000 winzig ist." },
  { text: "Ein Basketballspieler wirft 10 Freiwürfe und trifft jeden unabhängig mit Wahrscheinlichkeit 0,8. X zählt die Treffer.", kind: "ja", why: "Zwei Ausgänge, p bleibt 0,8, unabhängig." },
  { text: "Aus einer Lieferung von 20 000 Schrauben mit 4 % Ausschuss werden 5 ohne Zurücklegen geprüft. X zählt den Ausschuss.", kind: "naehe", why: "Genau genommen ändert sich p, aber bei so großer Menge kaum. Die Binomialverteilung ist eine gute Näherung." },
  { text: "Aus 5 000 Wählern mit 40 % Zustimmung werden 10 ohne Zurücklegen befragt. X zählt die Zustimmenden.", kind: "naehe", why: "Ohne Zurücklegen ändert sich p nur minimal, weil 10 gegenüber 5 000 winzig ist. Näherungsweise binomialverteilt." },
  { text: "Eine Familie hat vier Kinder. X zählt die Mädchen (Wahrscheinlichkeit 0,5, unabhängig).", kind: "ja", why: "Zwei Ausgänge je Kind, gleichbleibende Wahrscheinlichkeit, unabhängig." },
  { text: "10 Schüler werden nacheinander gefragt, ob sie ein Handy haben. Das Ergebnis eines Schülers beeinflusst die anderen nicht, 90 % haben eins. X zählt die mit Handy.", kind: "ja", why: "Zwei Ausgänge, p bleibt 0,9, unabhängig." },
];
const nudge = (s: Sit): string => /bis die erste/.test(s.text) ? "Steht die Zahl der Versuche von Anfang an fest?" : /hintereinander Kopf/.test(s.text) ? "Teilen sich benachbarte Paare einen Wurf? Was bedeutet das für die Unabhängigkeit?" : /bis zum dritten|wirft nur/.test(s.text) ? "Steht die Zahl der Versuche von Anfang an fest?" : "Wie ändert sich die Wahrscheinlichkeit für einen Treffer nach dem ersten Zug?";
const OPT_JA = "Bernoulli-Kette";
const OPT_NEIN = "Keine Bernoulli-Kette";
const OPT_NAEHE = "Keine Bernoulli-Kette, aber gute binomiale Näherung";

function bernGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const need = level === 1 ? { ja: 2, nein: 2, naehe: 0 } : level === 2 ? { ja: 2, nein: 2, naehe: 1 } : { ja: 1, nein: 2, naehe: 2 };
    const pickKind = (kind: Sit["kind"], count: number): Sit[] => shuffle(rng, SITS.filter((s) => s.kind === kind && (level >= 2 || kind !== "nein" || (!/hintereinander Kopf/.test(s.text) && !/Skat/.test(s.text) && !/wirft nur/.test(s.text))))).slice(0, count);
    const rows = shuffle(rng, [...pickKind("ja", need.ja), ...pickKind("nein", need.nein), ...pickKind("naehe", need.naehe)]);
    const options = level >= 2 ? [OPT_JA, OPT_NEIN, OPT_NAEHE] : [OPT_JA, OPT_NEIN];
    const label = (k: Sit["kind"]) => (k === "ja" ? OPT_JA : k === "nein" ? OPT_NEIN : OPT_NAEHE);
    const msgFor = (s: Sit, chosen: string): string => {
      if (s.kind === "ja") return `Hier sind alle Bedingungen erfüllt: Zwei Ausgänge je Versuch, feste Zahl der Versuche, gleichbleibende Wahrscheinlichkeit und Unabhängigkeit. ${chosen === OPT_NAEHE ? "Eine Näherung ist nicht nötig." : ""}`.trim();
      if (s.kind === "nein") return chosen === OPT_JA ? nudge(s) : "Hier ist die Abweichung von einer Bernoulli-Kette zu groß, als dass die Binomialverteilung eine brauchbare Näherung wäre.";
      return chosen === OPT_JA ? "Die Wahrscheinlichkeit ändert sich ohne Zurücklegen von Zug zu Zug. Genau genommen liegt keine Bernoulli-Kette vor. Wie groß ist die Gesamtmenge im Vergleich zur Stichprobe?" : "Die Menge ist im Vergleich zur Stichprobe so groß, dass sich p kaum ändert. Dann ist die Näherung brauchbar.";
    };
    const cells = rows.map((s, si) => {
      const msgs: Record<number, string> = {};
      options.forEach((o, j) => { if (o !== label(s.kind)) msgs[j] = msgFor(s, o); });
      const g: SelectGap = selGap(options, options.indexOf(label(s.kind)), msgs);
      g.mistakes = g.mistakes?.map((m) => ({ ...m, row: 1 + si }));
      return [[s.text], [g]] as Inline[][];
    });
    const s1 = S("Entscheide bei jeder Situation, ob eine Bernoulli-Kette vorliegt. Dann ist X binomialverteilt.", [tab([["Situation"], ["Einordnung"]], cells)],
      "Prüfe jeweils vier Bedingungen: Wie viele Versuche gibt es, wie viele Ausgänge hat jeder Versuch, bleibt die Wahrscheinlichkeit gleich, sind die Versuche unabhängig?",
      "Frage dich bei jedem Beispiel: Ändert sich die Wahrscheinlichkeit zwischen den Versuchen? Steht die Zahl der Versuche von Anfang an fest?", [
        wl("Bernoulli-Kette", "Eine Bernoulli-Kette hat eine feste Zahl von Versuchen mit je zwei Ausgängen (Treffer oder Niete). Die Trefferwahrscheinlichkeit p bleibt gleich und die Versuche sind unabhängig."),
        ...rows.map((s, i) => wl(`Situation ${i + 1}`, s.why)),
      ]);
    const steps = [s1];
    if (level < 3) {
      const rights = ["Die Zahl der Versuche steht von Anfang an fest.", "Jeder Versuch hat nur zwei mögliche Ausgänge, Treffer oder Niete.", "Die Trefferwahrscheinlichkeit ist in jedem Versuch gleich.", "Die Versuche beeinflussen sich nicht gegenseitig."];
      const wrongPool: [string, string][] = [
        ["Die Trefferwahrscheinlichkeit muss genau 0,5 sein.", "Die Trefferwahrscheinlichkeit darf jeden Wert haben. Sie muss nur gleich bleiben."],
        ["Es muss mindestens 10-mal wiederholt werden.", "Eine feste Zahl von Versuchen genügt. Wie viele es sind, ist egal."],
        ["Die Ergebnisse müssen abwechselnd Treffer und Niete sein.", "Die Reihenfolge von Treffern und Nieten ist beliebig."],
        ["Die Trefferwahrscheinlichkeit muss klein sein.", "Auch große Wahrscheinlichkeiten wie 0,8 sind erlaubt. Sie muss nur gleich bleiben."],
        ["Man darf nur ohne Zurücklegen ziehen.", "Ohne Zurücklegen ändert sich die Wahrscheinlichkeit von Zug zu Zug. Das passt nicht zur Bernoulli-Kette."],
      ];
      const wrongs = shuffle(rng, wrongPool).slice(0, 2);
      const opts = shuffle(rng, [...shuffle(rng, rights).slice(0, 2).map((t) => ({ t, ok: true, m: "" })), ...wrongs.map(([t, m]) => ({ t, ok: false, m }))]);
      steps.push(S("Welche zwei Aussagen gehören zu den Bedingungen einer Bernoulli-Kette?", [{ t: "choice", multiple: true, options: opts.map((o) => o.t), answer: opts.flatMap((o, i) => (o.ok ? [i] : [])), mistakes: opts.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m, row: 0 }])) } as Content],
        "Beachte die Situationen oben. Woran lag es, wenn keine Bernoulli-Kette vorlag?", "Nenne die Eigenschaften eines Beispiels, das eine Bernoulli-Kette ist.", [
          wl("Bedingungen", "Feste Zahl der Versuche, zwei Ausgänge je Versuch, gleichbleibende Wahrscheinlichkeit und Unabhängigkeit gehören dazu."),
        ]));
    } else {
      const N0 = pick(rng, [1000, 2000, 5000]);
      const M = pick(rng, [N0 * 0.04, N0 * 0.05, N0 * 0.06]);
      const nn = 5;
      const bin = Math.pow(1 - M / N0, nn);
      steps.push(S(`Aus ${thin(N0)} Teilen sind ${thin(M)} defekt. Man prüft ${nn} Teile ohne Zurücklegen. Wie groß ist die Wahrscheinlichkeit, dass keines defekt ist, wenn man die Binomialverteilung als Näherung nutzt? Runde auf vier Stellen.`,
        [text("P(X = 0) ≈ ", rg(bin, 4, [mr(M / N0, "Das ist die Wahrscheinlichkeit für ein defektes Teil. Gefragt ist die Wahrscheinlichkeit, dass keines von fünf defekt ist.", 0)]))],
        `Mit der Binomialverteilung ist p = ${M} : ${N0} der Anteil der defekten Teile. Wie groß ist die Wahrscheinlichkeit, dass ein einzelnes Teil nicht defekt ist? Wie oft muss das passieren?`,
        "Rechne (1 − p) hoch fünf mit dem Taschenrechner und runde auf vier Stellen.", [
          W("Näherung", "Als Näherung wird mit gleichbleibendem p gerechnet.", `P(X=0)\\approx (1-p)^{5}=\\left(1-\\frac{${M}}{${N0}}\\right)^{5}\\approx ${d4(bin)}`),
        ]));
    }
    return { steps };
  };
}

// ===========================================================================
// knobel-bin-verdaechtig: das verdächtige Los

const CTX_V = [
  { claim: (p: string) => `Ein Hersteller behauptet, höchstens ${p} % seiner Teile seien defekt.`, obs: (n: number, k: number) => `In einer Stichprobe aus ${n} Teilen sind ${k} Teile defekt.`, sample: (n: number) => `Man prüft eine Stichprobe aus ${n} Teilen.`, count: "X zählt die defekten Teile." },
  { claim: (p: string) => `Ein Saatguthändler behauptet, höchstens ${p} % seiner Samen keimten nicht.`, obs: (n: number, k: number) => `Von ${n} ausgesäten Samen keimen ${k} nicht.`, sample: (n: number) => `Man sät ${n} Samen aus.`, count: "X zählt die Samen, die nicht keimen." },
  { claim: (p: string) => `Eine Bäckerei behauptet, höchstens ${p} % ihrer Brötchen seien zu leicht.`, obs: (n: number, k: number) => `Von ${n} gewogenen Brötchen sind ${k} zu leicht.`, sample: (n: number) => `Man wiegt ${n} Brötchen.`, count: "X zählt die zu leichten Brötchen." },
] as const;

function verdGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const c = pick(rng, CTX_V);
    const data = retry(() => {
      const p0 = pick(rng, [0.02, 0.03, 0.05, 0.1]);
      const n = pick(rng, level === 1 ? [50, 100] : level === 2 ? [150, 200, 300] : [50, 80, 100, 200]);
      const k = randInt(rng, Math.max(2, Math.round(n * p0) + 1), Math.round(n * p0) + 5);
      const upper = 1 - binomCdf(n, p0, k - 1);
      if (level < 3) return upper > 0.003 && upper < 0.3 && Math.abs(upper - 0.05) > 0.012 && safeRound(upper, 4) ? { p0, n, k, upper } : null;
      // Stufe 3: kleinste Zahl, ab der man ablehnt (Irrtumsrisiko höchstens 5 %)
      let kk = Math.ceil(n * p0);
      while (1 - binomCdf(n, p0, kk - 1) > 0.05) kk++;
      const u = 1 - binomCdf(n, p0, kk - 1), uPrev = 1 - binomCdf(n, p0, kk - 2);
      return kk >= 3 && 0.05 - u > 0.004 && uPrev - 0.05 > 0.004 ? { p0, n, k: kk, upper: u } : null;
    });
    const { p0, n, k, upper } = data;
    const intro = text(`${c.claim(fmt(p0 * 100))} ${c.obs(n, k)} Man nimmt an, die Behauptung stimmt (p = ${String(p0).replace(".", ",")}). ${c.count}`);
    const steps = [];
    if (level < 3) {
      steps.push(S(`Berechne P(X ≥ ${k}) unter der Annahme der Behauptung. Runde auf vier Stellen.`, [intro, text(`P(X ≥ ${k}) = `, rg(upper, 4, [mr(binomPmf(n, p0, k), `Das ist die Wahrscheinlichkeit für genau ${k}. Gefragt ist die Wahrscheinlichkeit für ${k} oder mehr.`, 1), mr(binomCdf(n, p0, k), `Das ist P(X ≤ ${k}), das Gegenteil der Richtung. Gesucht ist P(X ≥ ${k}).`, 1)]))],
        `„${k} oder mehr“ ist das Gegenteil von „höchstens ${k - 1}“. Wie berechnest du die Wahrscheinlichkeit für „höchstens ${k - 1}“?`,
        `Bestimme P(X ≤ ${k - 1}) mit der kumulierten Binomialverteilung und ziehe von 1 ab.`, [
          W("Gegenereignis", `Mehr als ${k - 1} ist das Gegenteil von höchstens ${k - 1}.`, `P(X\\ge ${k})=1-P(X\\le ${k - 1})`),
          W("Ergebnis", "Mit dem Taschenrechner (kumulierte Binomialverteilung).", `1-${d4(binomCdf(n, p0, k - 1))}=${d4(upper)}`),
        ]));
      const reject = upper < 0.05;
      const dec = (rej: boolean, under: boolean) => `${rej ? "Ablehnen" : "Nicht ablehnen"}, denn die Wahrscheinlichkeit liegt ${under ? "unter" : "über"} 5 %.`;
      steps.push(S("Wie entscheidest du, wenn du ein Irrtumsrisiko von höchstens 5 % zulässt?", [poolChoice(rng, [dec(reject, reject)], [
        { text: dec(!reject, reject), message: "Wie passt ein Ergebnis mit dieser Wahrscheinlichkeit zur wahren Behauptung? Ist es selten oder nicht?" },
        { text: dec(reject, !reject), message: "Vergleiche die berechnete Wahrscheinlichkeit noch einmal mit 5 %. Liegt sie darunter oder darüber?" },
        { text: dec(!reject, !reject), message: "Prüfe, wie die Entscheidungsregel lautet: Ablehnen, wenn das Ergebnis bei wahrer Behauptung sehr selten wäre." },
        { text: "Die Behauptung ist damit bewiesen richtig und kann nicht mehr fallen.", message: "Ein Test kann eine Behauptung nicht beweisen. Er kann sie nur ablehnen oder nicht ablehnen." },
        { text: "Die Behauptung ist damit bewiesen falsch, das Risiko ist null.", message: "Auch eine Ablehnung ist kein Beweis. Es bleibt ein Irrtumsrisiko." },
      ])], "Vergleiche die berechnete Wahrscheinlichkeit mit 5 %. Ist sie kleiner oder größer?", "Wenn die Wahrscheinlichkeit für dieses Ergebnis klein ist, wie passt es dann zur Behauptung?", [
        wl("Entscheidung", `Die Wahrscheinlichkeit ${pct(upper)} liegt ${reject ? "unter" : "über"} 5 %. ${reject ? "Das Ergebnis passt schlecht zur Behauptung, sie wird abgelehnt." : "Das Ergebnis ist mit der Behauptung verträglich, sie wird nicht abgelehnt."}`),
      ]));
    } else {
      steps.push(S(`Ab welcher Anzahl k lehnst du die Behauptung ab, wenn das Irrtumsrisiko höchstens 5 % sein soll? Gesucht ist das kleinste solche k.`, [{ ...text(`${c.claim(fmt(p0 * 100))} ${c.sample(n)} ${c.count} Geprüft wird die Behauptung mit p = ${String(p0).replace(".", ",")}. Sie wird abgelehnt, wenn X ≥ k.`), keyAs: [text(`${c.claim(fmt(p0 * 100))} ${c.sample(n)} ${c.count} Sie soll gelten, solange p = ${String(p0).replace(".", ",")} ist. Die Behauptung wird abgelehnt, wenn X ≥ k.`)] }, text("k = ", N(k, [mr(k - 1, `Bei k = ${k - 1} wäre P(X ≥ ${k - 1}) = ${pct(1 - binomCdf(n, p0, k - 2))}. Das ist größer als 5 %.`, 0), mr(k + 1, `Mit k = ${k + 1} liegt das Irrtumsrisiko unter 5 %, aber es gibt ein kleineres k mit derselben Eigenschaft. Gesucht ist das kleinste.`, 0)], { width: 3, signed: false }))],
        "Das Irrtumsrisiko ist die Wahrscheinlichkeit für „k oder mehr“ unter der Annahme der Behauptung. Sie soll höchstens 5 % betragen. Wie wächst sie, wenn k kleiner wird?",
        "Berechne P(X ≥ k) mit dem Taschenrechner für verschiedene k, beginnend beim Erwartungswert. Suche das kleinste k, bei dem sie unter 5 % liegt.", [
          W("Ansatz", "Die Wahrscheinlichkeit für k oder mehr darf höchstens 5 % sein.", "P(X\\ge k)=1-P(X\\le k-1)\\le 0{,}05"),
          wl("Ergebnis", `Für k = ${k} ist P(X ≥ k) = ${pct(upper)}, für k = ${k - 1} dagegen ${pct(1 - binomCdf(n, p0, k - 2))}.`),
        ]));
      steps.push(S("Was bedeutet das Irrtumsrisiko von höchstens 5 % hier?", [poolChoice(rng, ["Eine wahre Behauptung wird höchstens in 5 % der Fälle fälschlich abgelehnt."], [
        { text: "In höchstens 5 % der Stichproben liegt k oder mehr bei einer falschen Behauptung.", message: "Das Irrtumsrisiko bezieht sich auf den Fall, dass die Behauptung stimmt, nicht auf den Fall, dass sie falsch ist." },
        { text: "Der Hersteller liefert in 5 % der Fälle absichtlich zu viel Ausschuss.", message: "Das Irrtumsrisiko sagt nichts über die Absicht des Herstellers. Es geht um die Entscheidungsregel." },
        { text: "Die Behauptung ist mit einer Wahrscheinlichkeit von 95 % richtig.", message: "Das Irrtumsrisiko sagt nichts über die Wahrscheinlichkeit der Behauptung selbst. Es bezieht sich auf das Verfahren." },
        { text: "Die Stichprobe weicht in 5 % der Fälle vom wahren Anteil ab.", message: "Die Stichprobe liegt nicht falsch. Sie schwankt zufällig. Entscheidend ist, wie oft das Verfahren zu einer falschen Ablehnung führt." },
        { text: "Ist die Behauptung falsch, wird sie in 95 % der Fälle abgelehnt.", message: "Das wäre die Wahrscheinlichkeit, eine falsche Behauptung zu erkennen. Das Irrtumsrisiko meint den anderen Fall: Die Behauptung stimmt." },
      ])], "Wann irrst du dich beim Ablehnen: wenn die Behauptung stimmt oder wenn sie nicht stimmt?", "Wie oft passiert es bei wahrer Behauptung, dass k oder mehr gezählt werden?", [
        wl("Irrtum erster Art", "Das Irrtumsrisiko ist die Wahrscheinlichkeit, eine wahre Behauptung fälschlich abzulehnen."),
      ]));
    }
    return { steps };
  };
}

export const knobelK12BinomialBlocks: BlockDef[] = [
  blk("knobel-bin-mindestens", (l, r) => minGen(l as 1 | 2 | 3)(r)),
  blk("knobel-bin-wahrscheinlichster", (l, r) => modeGen(l as 1 | 2 | 3)(r)),
  blk("knobel-bin-lotto", (l, r) => lottoGen(l as 1 | 2 | 3)(r)),
  blk("knobel-bin-bernoulli", (l, r) => bernGen(l as 1 | 2 | 3)(r)),
  blk("knobel-bin-verdaechtig", (l, r) => verdGen(l as 1 | 2 | 3)(r)),
];
