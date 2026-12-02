// Klasse 8 · Kapitel 3 Terme, Abschnitte 3.1–3.5
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-8.md.
// Terme mit mehreren Variablen und Potenzen: Termlücken mit Form „combined“ (xy = yx, x·x = x² wird erkannt), Taste xⁿ
// (powers) wo Hochzahlen > 2 vorkommen, maxTerms 1 bei Produkten. Variablen-Tasten immer für ALLE Variablen der Aufgabe.
// Weggelassen: termrech-rechenbaum (Rechenbaum `calctree` gibt es noch nicht).
// Ersatzformen: termadd-gleichartig als Mehrfachauswahl, termrech-struktur als Tabelle mit Auswahl je Term (Zuordnen in
// Gruppen gibt es nicht; match ist eins-zu-eins), ausmult-flaechenmodell mit Lücken unter statt in der Figur
// (figure.labelGaps fehlt).

import { formatNumber as fmtN } from "../check";
import { equivalentTerms, evaluateTerm, parseTerm } from "@schule/luecken/src/content/term";
import type { BlockDef, Content, FigureItem, Inline, Level, NumberGap, Rng, SelectGap, Step, Task, WorkedLine } from "../types";
import {
  coin, deg, fac, mn, type Mn, mnMul, mnNeg, mnProd, mnText, mnTex, NAMES8, nz, PAIRS, pick, type Pl, plCollect, plNeg,
  plSort, plTex, plText, plTimes, plTip, plVars, Q, randInt, retry, shuffle, st, SUP, tgap, type TermMistake, TRIPLES, varText, wl,
} from "./util-k8-k3";
import { texFixBlocks } from "./util-texfix";
import { evalStepFull } from "./util-evalsteps";

type Draft = Omit<Task, "blockId" | "level" | "key">;
const ALL: Level[] = [1, 2, 3];

const tx = (...parts: Inline[]): Content => ({ t: "text", parts });

/** Zahlenlücke; Fehlerwerte = Lösung oder doppelt fallen weg */
function ng(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const gap: NumberGap = { gap: "number", answer, ...extra };
  if (!Number.isInteger(answer)) gap.decimal = true;
  if (extra.mistakes) {
    const seen = new Set<number>();
    gap.mistakes = extra.mistakes.filter((m) => {
      if (Math.abs(m.value - answer) < 1e-9 || seen.has(m.value) || !Number.isFinite(m.value)) return false;
      if (m.value < 0 && !gap.signed) return false;
      seen.add(m.value);
      return true;
    });
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}
const mk = (value: number, message: string) => ({ value: Math.round(value * 1e6) / 1e6, message });

/** zwei Tipp-Terme gleichwertig? */
function eqTip(a: string, b: string): boolean {
  const p = parseTerm(a), q = parseTerm(b);
  return p.ok && q.ok && equivalentTerms(p.node, q.node);
}

/** Einfachauswahl: richtige Option + Ablenker mit Hinweis */
function single(rng: Rng, right: string, wrong: { text: string; msg: string }[]): Content {
  const seen = new Set<string>([right]);
  const list = wrong.filter((w) => !seen.has(w.text) && (seen.add(w.text), true));
  const opts = shuffle(rng, [{ text: right, msg: "" }, ...list]);
  return {
    t: "choice", options: opts.map((o) => o.text), answer: [opts.findIndex((o) => o.text === right)],
    mistakes: opts.flatMap((o, i) => (o.text === right ? [] : [{ option: i, message: o.msg }])),
  };
}

interface Card { text: string; ok: boolean; msg?: string }
/** Mehrfachauswahl; vergessene richtige Kärtchen bekommen einen allgemeinen Hinweis (nennt das Kärtchen nicht) */
function multi(rng: Rng, cards: Card[], forgot: string): Content {
  const seen = new Set<string>();
  const list = shuffle(rng, cards.filter((c) => !seen.has(c.text) && (seen.add(c.text), true)));
  return {
    t: "choice", options: list.map((c) => c.text), answer: list.flatMap((c, i) => (c.ok ? [i] : [])), multiple: true,
    mistakes: list.flatMap((c, i) => (c.ok ? [{ option: i, message: forgot }] : c.msg ? [{ option: i, message: c.msg }] : [])),
  };
}

const sel = (options: string[], answer: number, mistakes: { option: number; message: string }[] = []): SelectGap =>
  ({ gap: "select", options, answer, ...(mistakes.length ? { mistakes: mistakes.filter((m) => m.option !== answer) } : {}) });

const fig = (width: number, height: number, items: FigureItem[]): Content => ({ t: "figure", width, height, items });

/** Zeile des Lösungswegs mit Rechnung(en) in der Spalte „Rechnung“ */
const wk = (title: string, text: string, calc?: string[]): WorkedLine => ({ title, text, ...(calc && calc.length ? { calc } : {}) });

/** k·v mit weggelassener 1 als Anzeige („3x“, „x“) */
const kv = (k: number, v: string) => mnText(mn(k, v));

// ===========================================================================
// 3.1 Terme mit mehreren Variablen aufstellen

// termaufst-text-zuordnen ----------------------------------------------------------

interface TzPair { ctx: string; desc: string; show: string; tip: string; retry: string; wrong: { show: string; tip: string; msg: string }[] }

function tzSums(rng: Rng): TzPair[] {
  const r = (lo: number, hi: number) => randInt(rng, lo, hi);
  const two = <T,>(list: T[]): [T, T] => { const s = shuffle(rng, list); return [s[0], s[1]]; };
  const swap = (k: number, m: number, what: string) => ({ show: `${m}x + ${k}y`, tip: `${m}x+${k}y`, msg: `Prüfe, welche Zahl zu x und welche zu y gehört: ${what}` });
  const k1 = pick(rng, [3, 4]);
  const [k2, m2] = two([6, 12, 20, 24]);
  const k3 = r(9, 16), m3 = r(4, k3 - 3);
  const k7 = pick(rng, [4, 6, 8]), m7 = pick(rng, [2, 3, 5]);
  const k8 = r(1, 3);
  const k9 = r(3, 6);
  const [k10, m10] = two([5, 10, 25, 2, 3, 15]);
  return [
    { ctx: "baelle", desc: `x Dosen mit je ${k1} Tennisbällen, dazu y einzelne Bälle: Anzahl der Bälle`, show: `${k1}x + y`, tip: `${k1}x+y`, retry: `Rechne zuerst ${k1} · x = ${k1}x, die Bälle in den Dosen. Was zählst du dann bei den einzelnen Bällen?`, wrong: [{ show: `${k1} · (x + y)`, tip: `${k1}(x+y)`, msg: `Nur die Dosen enthalten je ${k1} Bälle – die einzelnen Bälle zählen einfach.` }] },
    { ctx: "kaesten", desc: `x Kästen mit je ${k2} Flaschen und y Kästen mit je ${m2} Flaschen: Anzahl der Flaschen`, show: `${k2}x + ${m2}y`, tip: `${k2}x+${m2}y`, retry: `Rechne zuerst ${k2} · x = ${k2}x, die Flaschen in den x Kästen. Was rechnest du für die y Kästen?`, wrong: [swap(k2, m2, `x zählt die Kästen mit je ${k2} Flaschen.`)] },
    { ctx: "eintritt", desc: `x Erwachsene zahlen je ${k3} €, y Kinder je ${m3} €: Eintritt in €`, show: `${k3}x + ${m3}y`, tip: `${k3}x+${m3}y`, retry: `Rechne zuerst ${k3} · x = ${k3}x, den Eintritt der Erwachsenen. Was zahlst du für die y Kinder?`, wrong: [swap(k3, m3, `x zählt die Erwachsenen, sie zahlen ${k3} €.`)] },
    { ctx: "fahrraeder", desc: "x Fahrräder und y Dreiräder: Anzahl der Räder", show: "2x + 3y", tip: "2x+3y", retry: "Jedes Fahrrad hat 2 Räder, rechne also zuerst 2 · x = 2x. Was zählst du bei den Dreirädern?", wrong: [swap(2, 3, "Ein Fahrrad hat 2 Räder.")] },
    { ctx: "parkplatz", desc: "x Autos und y Motorräder: Anzahl der Räder", show: "4x + 2y", tip: "4x+2y", retry: "Jedes Auto hat 4 Räder, rechne also zuerst 4 · x = 4x. Was zählst du bei den Motorrädern?", wrong: [swap(4, 2, "Ein Auto hat 4 Räder."), { show: "6xy", tip: "6xy", msg: "Die Räder von Autos und Motorrädern werden addiert, nicht multipliziert." }] },
    { ctx: "terrarium", desc: "x Spinnen und y Käfer: Anzahl der Beine", show: "8x + 6y", tip: "8x+6y", retry: "Jede Spinne hat 8 Beine, rechne also zuerst 8 · x = 8x. Was zählst du bei den Käfern?", wrong: [swap(8, 6, "Eine Spinne hat 8 Beine.")] },
    { ctx: "saal", desc: `x Tische mit je ${k7} Plätzen und y Bänke mit je ${m7} Plätzen: Anzahl der Sitzplätze`, show: `${k7}x + ${m7}y`, tip: `${k7}x+${m7}y`, retry: `Rechne zuerst ${k7} · x = ${k7}x, die Plätze an den Tischen. Was rechnest du für die y Bänke?`, wrong: [swap(k7, m7, `An einem Tisch sind ${k7} Plätze.`)] },
    { ctx: "bus", desc: `x Kinder, y Erwachsene und ${k8} ${k8 === 1 ? "Busfahrer" : "Busfahrer"}: Anzahl der Personen im Bus`, show: `x + y + ${k8}`, tip: `x+y+${k8}`, retry: `Beginne mit x + y, den Kindern und Erwachsenen. Wie viele Busfahrer kommen dann noch dazu?`, wrong: [{ show: `${k8}xy`, tip: `${k8}xy`, msg: "Personen werden gezählt, also addiert." }] },
    { ctx: "gruppen", desc: `${k9} Gruppen mit je x Kindern, dazu insgesamt y Betreuer: Anzahl der Personen`, show: `${k9}x + y`, tip: `${k9}x+y`, retry: `Rechne zuerst ${k9} · x = ${k9}x, die Kinder in den Gruppen. Wie viele Betreuer kommen dann dazu?`, wrong: [{ show: `${k9} · (x + y)`, tip: `${k9}(x+y)`, msg: "Es gibt nur y Betreuer insgesamt, nicht in jeder Gruppe." }] },
    { ctx: "saecke", desc: `x Säcke zu je ${k10} kg und y Säcke zu je ${m10} kg: Gewicht in kg`, show: `${k10}x + ${m10}y`, tip: `${k10}x+${m10}y`, retry: `Rechne zuerst ${k10} · x = ${k10}x, das Gewicht der x Säcke. Was wiegen die y Säcke?`, wrong: [swap(k10, m10, `Die x Säcke wiegen je ${k10} kg.`)] },
    { ctx: "eier", desc: "x Kartons mit je 6 Eiern und y Kartons mit je 10 Eiern: Anzahl der Eier", show: "6x + 10y", tip: "6x+10y", retry: "Rechne zuerst 6 · x = 6x, die Eier in den x Kartons. Was rechnest du für die y Kartons?", wrong: [swap(6, 10, "In den x Kartons sind je 6 Eier.")] },
  ];
}

function tzBrackets(rng: Rng): TzPair[] {
  const k1 = randInt(rng, 2, 5), k2 = randInt(rng, 4, 9), k3 = pick(rng, [2, 3]);
  return [
    { ctx: "baeckerei", desc: `${k1} Kinder, jedes kauft x Brötchen und y Brezeln: Anzahl der Backwaren`, show: `${k1} · (x + y)`, tip: `${k1}(x+y)`, retry: `Jedes der ${k1} Kinder kauft x Brötchen und y Brezeln, zusammen x + y. Wie oft zählt dieser Betrag?`, wrong: [{ show: `${k1}x + y`, tip: `${k1}x+y`, msg: `Jedes der ${k1} Kinder kauft auch y Brezeln.` }] },
    { ctx: "kletterhalle", desc: `x Kinder und y Erwachsene, jede Person zahlt ${k2} €: Eintritt in €`, show: `${k2} · (x + y)`, tip: `${k2}(x+y)`, retry: `Zuerst zählst du die Personen: x + y. Wie oft zählt dann der Preis ${k2} €?`, wrong: [{ show: `${k2}x + y`, tip: `${k2}x+y`, msg: `Auch jeder Erwachsene zahlt ${k2} €.` }] },
    { ctx: "trikots", desc: `x Spielerinnen und y Trainerinnen, jede bekommt ${k3} Trikots: Anzahl der Trikots`, show: `${k3} · (x + y)`, tip: `${k3}(x+y)`, retry: `Zuerst zählst du alle Personen: x + y. Wie oft zählt dann ${k3} Trikots?`, wrong: [{ show: `x + ${k3}y`, tip: `x+${k3}y`, msg: `Auch jede Spielerin bekommt ${k3} Trikots.` }] },
  ];
}

function tzProducts(rng: Rng): TzPair[] {
  const k = randInt(rng, 2, 4), j = randInt(rng, 2, 5);
  const [a, b, c] = pick(rng, [["a", "b", "c"], ["x", "y", "z"], ["p", "q", "r"]] as [string, string, string][]);
  return [
    { ctx: "p1", desc: `Flächeninhalt eines Rechtecks mit den Seiten ${a} und ${b}`, show: `${a}${b}`, tip: `${a}${b}`, retry: "Bei einem Rechteck ist die Fläche Seite mal Seite. Prüfe, ob der Term die zwei Seiten multipliziert.", wrong: [{ show: `2${a} + 2${b}`, tip: `2${a}+2${b}`, msg: "Das ist der Umfang, nicht der Flächeninhalt." }] },
    { ctx: "p2", desc: `Flächeninhalt von ${k} gleichen Rechtecken mit den Seiten ${a} und ${b}`, show: `${k}${a}${b}`, tip: `${k}${a}${b}`, retry: `Rechne zuerst ${a} · ${b}, die Fläche eines Rechtecks. Wie oft kommt diese Fläche vor?`, wrong: [{ show: `${k}${a} + ${b}`, tip: `${k}${a}+${b}`, msg: "Die Fläche eines Rechtecks ist ein Produkt der Seiten." }] },
    { ctx: "p3", desc: `Flächeninhalt eines Quadrats mit der Seite ${a} und eines Rechtecks mit den Seiten ${a} und ${b}`, show: `${a}² + ${a}${b}`, tip: `${a}^2+${a}${b}`, retry: `Beginne mit dem Quadrat: ${a} · ${a} = ${a}². Was kommt dann vom Rechteck dazu?`, wrong: [{ show: `${a}² · ${a}${b}`, tip: `${a}^2*${a}${b}`, msg: "Die beiden Flächen werden addiert." }] },
    { ctx: "p4", desc: `Flächeninhalt zweier Rechtecke mit den Seiten ${a} und ${b} bzw. ${a} und ${c}`, show: `${a}${b} + ${a}${c}`, tip: `${a}${b}+${a}${c}`, retry: `Beginne mit dem ersten Rechteck: ${a} · ${b}. Welche Fläche kommt dann beim zweiten dazu?`, wrong: [{ show: `${a}${b}${c}`, tip: `${a}${b}${c}`, msg: "Die beiden Flächen werden addiert, nicht multipliziert." }] },
    { ctx: "p5", desc: `Volumen eines Quaders mit den Kanten ${a}, ${b} und ${c}`, show: `${a}${b}${c}`, tip: `${a}${b}${c}`, retry: `Volumen ist Länge mal Breite mal Höhe, rechne also zuerst ${a} · ${b}, die Grundfläche. Was fehlt dann noch?`, wrong: [{ show: `${a} + ${b} + ${c}`, tip: `${a}+${b}+${c}`, msg: "Das Volumen ist das Produkt der drei Kanten." }] },
    { ctx: "p6", desc: `Flächeninhalt zweier Quadrate mit den Seiten ${a} und ${b}`, show: `${a}² + ${b}²`, tip: `${a}^2+${b}^2`, retry: `Bei zwei Quadraten rechnest du jede Fläche für sich. Beginne mit ${a} · ${a} = ${a}².`, wrong: [{ show: `(${a} + ${b})²`, tip: `(${a}+${b})^2`, msg: "Hier liegen zwei einzelne Quadrate – nicht ein großes mit der Seite a + b." }] },
    { ctx: "p7", desc: `Flächeninhalt eines Rechtecks mit den Seiten ${a} und ${b}, aus dem ein Quadrat mit der Seite ${c} ausgeschnitten ist`, show: `${a}${b} − ${c}²`, tip: `${a}${b}-${c}^2`, retry: `Rechne zuerst die Rechteckfläche ${a} · ${b}. Was ziehst du dann für das Quadrat ab?`, wrong: [{ show: `${a}${b} − 2${c}`, tip: `${a}${b}-2${c}`, msg: `Die Fläche des Quadrats ist ${c} · ${c}.` }] },
    { ctx: "p8", desc: `Flächeninhalt eines Quadrats mit der Seite ${a} + ${b}`, show: `(${a} + ${b})²`, tip: `(${a}+${b})^2`, retry: `Die ganze Seite ist ${a} + ${b}. Die Fläche ist diese Summe mal sich selbst.`, wrong: [{ show: `${a}² + ${b}²`, tip: `${a}^2+${b}^2`, msg: "Die ganze Seite a + b wird mit sich selbst multipliziert." }] },
    { ctx: "p9", desc: `Flächeninhalt von ${j} gleichen Rechtecken mit den Seiten ${a} und ${c}`, show: `${j}${a}${c}`, tip: `${j}${a}${c}`, retry: `Rechne zuerst ${a} · ${c}, die Fläche eines Rechtecks. Wie oft kommt sie vor?`, wrong: [{ show: `${j}${a} + ${c}`, tip: `${j}${a}+${c}`, msg: "Die Fläche eines Rechtecks ist ein Produkt der Seiten." }] },
  ];
}

function termaufstTextZuordnen(level: Level, rng: Rng): Draft {
  return retry(() => {
    let pairs: TzPair[];
    if (level === 1) pairs = shuffle(rng, tzSums(rng)).slice(0, 3);
    else if (level === 2) pairs = [...shuffle(rng, tzSums(rng)).slice(0, 3), pick(rng, tzBrackets(rng))];
    else pairs = shuffle(rng, tzProducts(rng)).slice(0, 4);
    // Terme paarweise nicht gleichwertig
    for (let i = 0; i < pairs.length; i++) for (let j = i + 1; j < pairs.length; j++) if (eqTip(pairs[i].tip, pairs[j].tip)) return null;
    const rights = pairs.map((p) => p.show);
    const distract: { show: string; from: number; msg: string }[] = [];
    if (level >= 2) {
      const cands = shuffle(rng, pairs.flatMap((p, i) => p.wrong.map((w) => ({ ...w, from: i }))))
        .filter((w) => !pairs.some((p) => eqTip(p.tip, w.tip)));
      // Stufe 2: mindestens ein Klammer-Term als Ablenker
      const first = level === 2 ? cands.find((w) => w.show.includes("(")) ?? cands[0] : cands[0];
      if (!first) return null;
      distract.push(first);
      const second = cands.find((w) => w !== first && !eqTip(w.tip, first.tip) && w.show !== first.show);
      if (level === 2 && second) distract.push(second);
    }
    const right = shuffle(rng, [...rights, ...distract.map((d) => d.show)]);
    if (new Set(right).size !== right.length) return null;
    const left = pairs.map((p) => p.desc);
    const mistakes = distract.map((d) => ({ left: d.from, right: right.indexOf(d.show), message: d.msg }));
    const vars = level === 3 ? "Alle Längen sind in derselben Einheit angegeben." : "x und y stehen jeweils für eine Anzahl.";
    const desc0 = pairs[0].desc;
    const short0 = desc0.split(/\s+/).length <= 14;
    return {
      ...(level === 3 ? {} : { context: pairs.map((p) => p.ctx).sort().join("+") }),
      intro: [tx(vars)],
      steps: [{ ...st(
        "Ordne jeder Beschreibung den passenden Term zu.",
        [{ t: "match", left, right, answer: pairs.map((p) => right.indexOf(p.show)), ...(mistakes.length ? { mistakes } : {}) }],
        level === 3
          ? short0
            ? `Bei den ${pairs.length} Aufgaben, etwa „${desc0}“: Welche Längen werden malgenommen?`
            : `Bei den ${pairs.length} Aufgaben: Welche Längen werden in der ersten Aufgabe malgenommen?`
          : `Bei den ${pairs.length} Beschreibungen, in „${pairs[0].desc.split(":")[0]}“: Was zählst du mehrfach, was nur einmal?`,
        pairs.map((p) => `${p.desc.split(":")[0]} → ${p.show}`).join("; "),
        [
          wl("Bedeutung klären", level === 3 ? "Für jede Fläche multipliziere ich zwei Seiten, beim Quader drei Kanten." : "Ein Vielfaches entsteht, wenn jedes Stück gleich viel enthält; verschiedene Sorten werden addiert."),
          wl("Zuordnen", pairs.map((p) => `${p.show}: ${p.desc.split(":")[0]}`).join(" · ")),
        ],
      ), hintRetry: pairs[0].retry }],
    };
  });
}

// termaufst-sachsituation ---------------------------------------------------------

function termaufstSachsituation(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES8);
  if (level === 1) {
    const place = pick(rng, [
      { ctx: "zoo", where: "in den Zoo", ad: [16, 22], ch: [8, 12] },
      { ctx: "schwimmbad", where: "ins Schwimmbad", ad: [5, 8], ch: [3, 4] },
      { ctx: "kino", where: "ins Kino", ad: [10, 13], ch: [7, 8] },
      { ctx: "museum", where: "ins Museum", ad: [8, 12], ch: [3, 5] },
      { ctx: "kletterhalle", where: "in die Kletterhalle", ad: [14, 18], ch: [9, 11] },
      { ctx: "freizeitpark", where: "in den Freizeitpark", ad: [38, 45], ch: [28, 34] },
      { ctx: "minigolf", where: "zum Minigolf", ad: [5, 7], ch: [3, 4] },
      { ctx: "planetarium", where: "ins Planetarium", ad: [9, 12], ch: [5, 7] },
    ]);
    const a = randInt(rng, place.ad[0], place.ad[1]), c = randInt(rng, place.ch[0], place.ch[1]);
    const [x, y] = pick(rng, [["x", "y"], ["e", "k"], ["a", "b"]]);
    if (coin(rng, 0.35)) {
      // Kinderpreis steht noch nicht fest → drei Variablen
      const q = "p";
      return {
        context: place.ctx,
        intro: [tx(`Eine Gruppe um ${name} geht ${place.where}. Erwachsene zahlen ${a} €. Der Preis für Kinder wird gerade neu festgelegt. Die Kasse soll für jede Gruppe den Gesamtpreis ausrechnen.`)],
        steps: [
          { ...st("Welche Größen ändern sich von Gruppe zu Gruppe oder stehen noch nicht fest? Wähle alle, die eine Variable brauchen.", [multi(rng, [
            { text: "Anzahl der Erwachsenen", ok: true },
            { text: "Anzahl der Kinder", ok: true },
            { text: "Preis für ein Kind", ok: true },
            { text: `Preis für einen Erwachsenen (${a} €)`, ok: false, msg: "Dieser Preis steht fest – er gilt für jede Gruppe." },
          ], "Überlege: Was steht fest, was ändert sich oder ist noch offen?")],
          "Der Erwachsenenpreis ist " + a + " €. Welche Größen sind bei jeder Gruppe anders oder noch offen?", "Fest ist nur der Erwachsenenpreis. Offen sind die beiden Anzahlen und der Kinderpreis.",
          [
            wk("Fest oder offen?", `Ich gehe jede Größe durch und frage: Steht sie fest, oder kann sie sich ändern oder ist noch unbekannt? Nur dann brauche ich eine Variable.`),
            wk("Preise", `Der Erwachsenenpreis steht fest: immer ${a} €. Der Kinderpreis wird gerade neu festgelegt, ist also noch offen.`, [`Erwachsenenpreis: ${a} € → fest, keine Variable`, `Kinderpreis: noch offen → Variable`]),
            wk("Anzahlen", `Jede Gruppe ist anders groß. Die Anzahl der Erwachsenen und die Anzahl der Kinder ändern sich also.`, [`Anzahl Erwachsene → Variable`, `Anzahl Kinder → Variable`]),
            wk("Ergebnis", `Drei Variablen: Anzahl der Erwachsenen, Anzahl der Kinder und Preis für ein Kind. Der Preis von ${a} € ist eine feste Zahl.`),
          ]), hintRetry: `Prüfe bei ${a} €: Gilt dieser Preis für jede Gruppe gleich? Gehe dann die Anzahlen und den Kinderpreis genauso durch.` },
          { ...st(`Mit ${x} = Anzahl der Erwachsenen, ${y} = Anzahl der Kinder und ${q} = Preis für ein Kind in €: Gib einen Term für den Gesamtpreis an.`, [tx("Gesamtpreis: ", tgap(`${a}${x}+${q}${y}`, [x, y, q], { mistakes: [
            { term: `${a}${y}+${q}${x}`, message: `Prüfe, welcher Preis zu ${x} gehört.` },
            { term: `${a}${x}+${q}+${y}`, message: "Preis mal Anzahl: Jedes Kind zahlt p €, also wird multipliziert." },
            { term: `${a}${x}+${y}`, message: "Auch jedes Kind zahlt einen Preis." },
          ] }), " €")],
          `Jeder Erwachsene zahlt ${a} €, jedes Kind ${q} €. Wie viel kosten ${x} Erwachsene?`, `${a}${x} + ${q}${y}`,
          [wl("Erwachsene", `${a} · ${x} = ${a}${x}`), wl("Kinder und Summe", `${q} · ${y} = ${q}${y}. Zusammen: ${a}${x} + ${q}${y}`)]), hintRetry: `Für die Erwachsenen rechnest du ${a} · ${x}. Wie oft kommt der Kinderpreis ${q} vor?` },
        ],
      };
    }
    return {
      context: place.ctx,
      intro: [tx(`Eine Gruppe um ${name} geht ${place.where}. Erwachsene zahlen ${a} €, Kinder ${c} €. Die Kasse soll für jede Gruppe den Gesamtpreis ausrechnen.`)],
      steps: [
        { ...st("Welche Größen ändern sich von Gruppe zu Gruppe oder stehen noch nicht fest? Wähle alle, die eine Variable brauchen.", [multi(rng, [
          { text: "Anzahl der Erwachsenen", ok: true },
          { text: "Anzahl der Kinder", ok: true },
          { text: `Preis für einen Erwachsenen (${a} €)`, ok: false, msg: "Dieser Preis steht fest – er gilt für jede Gruppe." },
          { text: `Preis für ein Kind (${c} €)`, ok: false, msg: "Dieser Preis steht fest – er gilt für jede Gruppe." },
        ], "Überlege: Was kann sich von Gruppe zu Gruppe ändern?")],
        `Die Preise ${a} € und ${c} € gelten für jede Gruppe. Welche zwei Angaben sind dann von Gruppe zu Gruppe verschieden?`, "Die Preise stehen fest. Veränderlich sind nur die Anzahlen der Erwachsenen und der Kinder.",
        [
          wk("Fest oder veränderlich?", `Ich gehe jede Größe durch und frage: Ist sie bei jeder Gruppe gleich, oder ändert sie sich? Nur was sich ändern kann, bekommt eine Variable.`),
          wk("Preise", `Beide Preise stehen auf der Preistafel und gelten für jede Gruppe. Das sind feste Zahlen.`, [`Erwachsene: ${a} € → fest`, `Kinder: ${c} € → fest`]),
          wk("Anzahlen", `Jede Gruppe hat andere Anzahlen von Erwachsenen und Kindern.`, [`Anzahl Erwachsene → Variable`, `Anzahl Kinder → Variable`]),
          wk("Ergebnis", `Variablen brauchen nur die Anzahl der Erwachsenen und die Anzahl der Kinder.`),
        ]), hintRetry: `Vergleiche zwei verschiedene Gruppen: Kommen bei beiden gleich viele Erwachsene und gleich viele Kinder? Was sich ändern kann, braucht eine Variable.` },
        { ...st(`Mit ${x} = Anzahl der Erwachsenen und ${y} = Anzahl der Kinder: Gib einen Term für den Gesamtpreis in € an.`, [tx("Gesamtpreis: ", tgap(`${a}${x}+${c}${y}`, [x, y], { mistakes: [
          { term: `${c}${x}+${a}${y}`, message: `Prüfe, welcher Preis zu ${x} gehört.`, why: `${x} zählt die Erwachsenen – jeder zahlt ${a} €.` },
          { term: `(${a}+${c})(${x}+${y})`, message: "Jede Person zahlt nur ihren eigenen Preis." },
          { term: `${a}${x}+${y}`, message: `Auch jedes Kind zahlt ${c} €.` },
          { term: `${a}+${c}+${x}+${y}`, message: "Preis mal Anzahl: Jeder Erwachsene zahlt, also wird multipliziert." },
        ] }), " €")],
        `Wie viel zahlen ${x} Erwachsene zu ${a} €, wie viel ${y} Kinder zu ${c} €?`, `${x} Erwachsene zahlen ${a}${x} €, ${y} Kinder zahlen ${c}${y} €. Gesamtpreis: ${a}${x} + ${c}${y}`,
        [wl("Erwachsene", `${x} Erwachsene zu je ${a} €: ${a} · ${x} = ${a}${x}`), wl("Kinder und Summe", `${y} Kinder zu je ${c} €: ${c}${y}. Zusammen: ${a}${x} + ${c}${y}`)]), hintRetry: `Für die Erwachsenen rechnest du ${a} · ${x} = ${a}${x}. Was rechnest du für die ${y} Kinder?` },
      ],
    };
  }
  if (level === 2) {
    const d = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ","));
    const dt = (n: number) => String(n).replace(".", ",");
    const cases = [
      () => { const g = randInt(rng, 3, 6), p = randInt(rng, 2, 4), q = randInt(rng, 5, 8); return { ctx: "radverleih", base: "Die Grundgebühr", baseNew: "neue Grundgebühr", text: `Ein Fahrradverleih an der Nordsee verlangt einmalig ${g} € Grundgebühr, dazu ${p} € je Stunde für ein Stadtrad und ${q} € je Stunde für ein E-Bike.`, what: "den Preis in €", vx: "Stunden mit dem Stadtrad", vy: "Stunden mit dem E-Bike", g, p, q, fixed: [`Grundgebühr (${g} €)`, `Preis je Stunde Stadtrad (${p} €)`] }; },
      () => { const g = pick(rng, [1, 2]), p = pick(rng, [0.1, 0.05]), q = pick(rng, [0.5, 0.4]); return { ctx: "copyshop", base: "Der Grundpreis", baseNew: "neuer Grundpreis", text: `Ein Copyshop verlangt für einen Auftrag ${g} € Grundpreis, dazu ${d(p)} € je Schwarz-Weiß-Seite und ${d(q)} € je Farbseite.`, what: "den Preis in €", vx: "Schwarz-Weiß-Seiten", vy: "Farbseiten", g, p, q, fixed: [`Grundpreis (${g} €)`, `Preis je Farbseite (${d(q)} €)`] }; },
      () => { const g = randInt(rng, 6, 8), p = 1, q = pick(rng, [1.5, 2]); return { ctx: "pizza", base: "Der Preis ohne Belag", baseNew: "neuer Preis ohne Belag", text: `Eine Pizza kostet ${g} € ohne Belag. Jeder Gemüsebelag kostet ${p} €, jeder Fleisch- oder Käsebelag ${d(q)} €.`, what: "den Preis einer Pizza in €", vx: "Gemüsebeläge", vy: "Fleisch- und Käsebeläge", g, p, q, fixed: [`Preis ohne Belag (${g} €)`, `Preis je Gemüsebelag (${p} €)`] }; },
      () => { const g = pick(rng, [40, 50, 60]), p = randInt(rng, 7, 10), q = randInt(rng, 11, 15); return { ctx: "klassenfest", base: "Die Raummiete", baseNew: "neue Raummiete", text: `Für ein Klassenfest kostet der Raum ${g} € Miete. Jede Pizza kostet ${p} €, jede Getränkekiste ${q} €.`, what: "die Kosten in €", vx: "Pizzen", vy: "Getränkekisten", g, p, q, fixed: [`Raummiete (${g} €)`, `Preis je Pizza (${p} €)`] }; },
      () => { const g = pick(rng, [8, 10, 12]), p = randInt(rng, 5, 7), q = randInt(rng, 8, 11); return { ctx: "kanu", base: "Die Grundgebühr", baseNew: "neue Grundgebühr", text: `Ein Kanuverleih in der Heide verlangt ${g} € Grundgebühr, dazu ${p} € je Stunde für ein Kajak und ${q} € je Stunde für einen Kanadier.`, what: "den Preis in €", vx: "Kajak-Stunden", vy: "Kanadier-Stunden", g, p, q, fixed: [`Grundgebühr (${g} €)`, `Preis je Kajak-Stunde (${p} €)`] }; },
      () => { const g = pick(rng, [0.5, 1]), p = pick(rng, [1.2, 1.5]), q = pick(rng, [0.5, 0.8]); return { ctx: "eis", base: "Der Becherpreis", baseNew: "neuer Becherpreis", text: `In der Eisdiele kostet der Becher ${d(g)} €, jede Kugel ${d(p)} € und jede Portion Sahne ${d(q)} €.`, what: "den Preis eines Eisbechers in €", vx: "Kugeln", vy: "Portionen Sahne", g, p, q, fixed: [`Preis für den Becher (${d(g)} €)`, `Preis je Kugel (${d(p)} €)`] }; },
      () => { const g = randInt(rng, 3, 5), p = 2, q = pick(rng, [0.5, 0.4]); return { ctx: "taxi", base: "Der Grundpreis", baseNew: "neuer Grundpreis", text: `Ein Taxi kostet ${g} € Grundpreis, dazu ${p} € je Kilometer und ${d(q)} € je Minute Wartezeit.`, what: "den Fahrpreis in €", vx: "gefahrenen Kilometer", vy: "Minuten Wartezeit", g, p, q, fixed: [`Grundpreis (${g} €)`, `Preis je Kilometer (${p} €)`] }; },
    ];
    const s = pick(rng, cases)();
    const [x, y] = pick(rng, [["x", "y"], ["a", "b"], ["m", "n"]]);
    const tip = (g: number, p: number, q: number) => `${g}+${p}${x}+${q}${y}`;
    if (coin(rng, 0.35)) {
      const g = "g";
      return {
        context: s.ctx,
        intro: [tx(`${s.text} ${s.base} wird bald geändert – wie hoch ${s.base.startsWith("Die") ? "sie" : "er"} dann ist, steht noch nicht fest.`)],
        steps: [
          { ...st("Welche Größen ändern sich von Mal zu Mal oder stehen noch nicht fest? Wähle alle, die eine Variable brauchen.", [multi(rng, [
            { text: `Anzahl der ${s.vx}`, ok: true },
            { text: `Anzahl der ${s.vy}`, ok: true },
            { text: `${s.baseNew.startsWith("neuer ") ? "der neue " + s.baseNew.slice(6) : "die " + s.baseNew}`, ok: true },
            { text: s.fixed[1], ok: false, msg: "Dieser Preis steht fest." },
          ], "Überlege: Was bleibt fest, was ändert sich oder ist noch offen?")],
          `Der Preis von ${d(s.p)} € steht fest. Sind die Anzahlen der ${s.vx} und der ${s.vy} bei jedem Mal gleich?`, `Variablen brauchen: Anzahl der ${s.vx}, Anzahl der ${s.vy} und ${s.baseNew.startsWith("neuer ") ? "der neue " + s.baseNew.slice(6) : "die " + s.baseNew}.`,
          [
            wk("Fest oder offen?", `Ich gehe jede Größe durch: Steht sie fest, oder ändert sie sich oder ist sie noch unbekannt? Nur dann brauche ich eine Variable.`),
            wk("Feste Preise", `Der Stückpreis steht fest und gilt jedes Mal.`, [`${s.fixed[1]} → fest, keine Variable`]),
            wk("Offener Betrag", `${s.base} wird bald geändert und steht noch nicht fest. Dafür brauche ich eine Variable.`, [`${s.baseNew} → Variable`]),
            wk("Anzahlen", `Wie viele ${s.vx} und wie viele ${s.vy} es sind, ist jedes Mal anders.`, [`Anzahl der ${s.vx} → Variable`, `Anzahl der ${s.vy} → Variable`]),
            wk("Ergebnis", `Drei Variablen: ${s.baseNew}, Anzahl der ${s.vx} und Anzahl der ${s.vy}.`),
          ]), hintRetry: `${s.base} wird laut Text bald geändert: Steht diese Größe fest? Frage dich genauso bei der Anzahl der ${s.vx} und der Anzahl der ${s.vy}.` },
          { ...st(`Mit ${g} = ${s.baseNew} in €, ${x} = Anzahl der ${s.vx} und ${y} = Anzahl der ${s.vy}: Gib einen Term für ${s.what} an.`, [tx("Preis: ", tgap(`${g}+${s.p}${x}+${s.q}${y}`, [g, x, y], { width: 12, mistakes: [
            { term: `${s.p}${x}+${s.q}${y}`, message: "Der Grundbetrag kommt einmal dazu." },
            { term: `${g}${x}+${s.p}${x}+${s.q}${y}`, message: "Der Grundbetrag fällt nur einmal an – nicht für jedes Stück." },
            { term: `${g}+${s.q}${x}+${s.p}${y}`, message: `Prüfe, welcher Preis zu ${x} gehört.` },
          ] }), " €")],
          `Der Grundbetrag kommt einmal dazu. Was rechnest du für ${x} ${s.vx} zu ${d(s.p)} €?`, `${g} + ${dt(s.p)}${x} + ${dt(s.q)}${y}`,
          [wl("Grundbetrag", `${g} € fallen einmal an.`), wl("Stückpreise", `${dt(s.p)} · ${x} + ${dt(s.q)} · ${y}, zusammen: ${g} + ${dt(s.p)}${x} + ${dt(s.q)}${y}`)]), hintRetry: `Für die ${x} ${s.vx} rechnest du ${dt(s.p)} · ${x}. Dazu kommt der Grundbetrag ${g} € einmal.` },
        ],
      };
    }
    return {
      context: s.ctx,
      intro: [tx(s.text)],
      steps: [
        { ...st("Welche Größen ändern sich von Mal zu Mal oder stehen noch nicht fest? Wähle alle, die eine Variable brauchen.", [multi(rng, [
          { text: `Anzahl der ${s.vx}`, ok: true },
          { text: `Anzahl der ${s.vy}`, ok: true },
          { text: s.fixed[0], ok: false, msg: "Dieser Betrag steht fest – er fällt immer genau einmal an." },
          { text: s.fixed[1], ok: false, msg: "Dieser Preis steht fest." },
        ], "Überlege: Was steht in der Preisliste fest, was ist jedes Mal anders?")],
        `${s.fixed[0]} steht fest. Welche Anzahlen sind bei jedem Mal anders?`, `Veränderlich sind die Anzahl der ${s.vx} und die Anzahl der ${s.vy}.`,
        [
          wk("Fest oder veränderlich?", `Ich gehe jede Größe durch: Ist sie jedes Mal gleich, oder ändert sie sich? Nur was sich ändert, bekommt eine Variable.`),
          wk("Feste Beträge", `Diese Beträge stehen in der Preisliste. Sie sind jedes Mal gleich.`, [`${s.fixed[0]} → fest`, `${s.fixed[1]} → fest`]),
          wk("Anzahlen", `Wie viele ${s.vx} und wie viele ${s.vy} es sind, ist jedes Mal anders.`, [`Anzahl der ${s.vx} → Variable`, `Anzahl der ${s.vy} → Variable`]),
          wk("Ergebnis", `Variablen brauchen nur die Anzahl der ${s.vx} und die Anzahl der ${s.vy}.`),
        ]), hintRetry: `Der Text nennt keine feste Zahl für die ${s.vx} und die ${s.vy}. Was heißt das für ihre Anzahlen?` },
        { ...st(`Mit ${x} = Anzahl der ${s.vx} und ${y} = Anzahl der ${s.vy}: Gib einen Term für ${s.what} an.`, [tx("Preis: ", tgap(tip(s.g, s.p, s.q), [x, y], { width: 12, mistakes: [
          { term: `${s.p}${x}+${s.q}${y}`, message: "Der Grundbetrag kommt einmal dazu." },
          { term: `${s.g}${x}+${s.p}${x}+${s.q}${y}`, message: "Der Grundbetrag fällt nur einmal an – nicht für jedes Stück." },
          { term: tip(s.g, s.q, s.p), message: `Prüfe, welcher Preis zu ${x} gehört.` },
          { term: `${s.g}+${s.p}+${s.q}+${x}+${y}`, message: "Preis mal Anzahl: Die Stückpreise werden mit der Anzahl multipliziert." },
        ] }), " €")],
        `Der Grundbetrag ${d(s.g)} € kommt einmal dazu. Was rechnest du für ${y} ${s.vy} zu ${d(s.q)} €?`, `${dt(s.g)} + ${dt(s.p)}${x} + ${dt(s.q)}${y}`,
        [wl("Grundbetrag", `${d(s.g)} € fallen einmal an.`), wl("Stückpreise", `${dt(s.p)} · ${x} + ${dt(s.q)} · ${y}, zusammen: ${dt(s.g)} + ${dt(s.p)}${x} + ${dt(s.q)}${y}`)]), hintRetry: `Für die ${y} ${s.vy} rechnest du ${dt(s.q)} · ${y} = ${dt(s.q)}${y}. Dazu kommt der Grundbetrag ${dt(s.g)} € einmal.` },
      ],
    };
  }
  // Stufe 3: Preis für Erwachsene als Variable, Kinder mit Rabatt
  const place = pick(rng, [
    { ctx: "faehre", text: "Die Fähre nach Norderney" }, { ctx: "zoo", text: "Der Zoo" }, { ctx: "theater", text: "Das Theater" },
    { ctx: "seilbahn", text: "Die Seilbahn im Harz" }, { ctx: "konzert", text: "Die Konzerthalle" }, { ctx: "schwimmbad", text: "Das Schwimmbad" }, { ctx: "kino", text: "Das Kino" }, { ctx: "museum", text: "Das Museum" },
  ]);
  const half = coin(rng, 0.6);
  const k = randInt(rng, 2, 5);
  const [p, x, y] = pick(rng, [["p", "x", "y"], ["p", "e", "k"], ["a", "m", "n"]]);
  const rule = half ? "Kinder zahlen die Hälfte." : `Kinder zahlen ${k} € weniger.`;
  const fixedAd = coin(rng, 0.35);
  const PX = fixedAd ? `2${p}` : `${p}${x}`;
  const ans = half ? `${PX}+${p}${y}/2` : `${PX}+(${p}-${k})${y}`;
  const mistakes: TermMistake[] = half
    ? [
      { term: `${PX}+${p}${y}`, message: "Die Kinder zahlen nicht den vollen Preis." },
      { term: `${PX}+2${p}${y}`, message: `Die Hälfte des Preises ist ${p} : 2, nicht 2${p}.` },
      { term: `${PX}+${y}/2`, message: `Die Hälfte des Preises ist gemeint – nicht die Hälfte der Kinder.` },
      { term: fixedAd ? `${p}(2+${y})/2` : `${p}(${x}+${y})/2`, message: "Nur die Kinder zahlen die Hälfte, die Erwachsenen den vollen Preis." },
    ]
    : [
      { term: `${PX}+${p}${y}-${k}`, message: `Jedes Kind zahlt ${k} € weniger – nicht nur eines.` },
      { term: `${PX}+${p}${y}`, message: "Die Kinder zahlen weniger." },
      { term: `${PX}-${k}${y}`, message: `Ein Kind zahlt ${p} − ${k} €, also (${p} − ${k}) · ${y} für alle Kinder.` },
    ];
  return {
    context: place.ctx,
    intro: [tx(`${place.text} erhöht bald die Preise. Wie hoch der Preis für Erwachsene wird, steht noch nicht fest. ${rule}${fixedAd ? " Jede Kindergruppe kommt mit genau 2 Erwachsenen." : ""} Die Kasse braucht einen Term für den Gesamtpreis einer Gruppe.`)],
    steps: [
      { ...st("Welche Größen brauchen eine eigene Variable?", [multi(rng, [
        { text: "Preis für einen Erwachsenen", ok: true },
        fixedAd ? { text: "Anzahl der Erwachsenen", ok: false, msg: "Es sind immer genau 2 Erwachsene – dafür brauchst du keine Variable." } : { text: "Anzahl der Erwachsenen", ok: true },
        { text: "Anzahl der Kinder", ok: true },
        { text: "Preis für ein Kind", ok: false, msg: "Der Kinderpreis hängt vom Erwachsenenpreis ab – dafür brauchst du keine neue Variable." },
      ], "Überlege: Welche Größen stehen noch nicht fest oder ändern sich von Gruppe zu Gruppe?")],
      half ? `Kinder zahlen die Hälfte des Erwachsenenpreises. Braucht der Kinderpreis eine eigene Variable?` : `Kinder zahlen ${k} € weniger als Erwachsene. Braucht der Kinderpreis eine eigene Variable?`, `Eigene Variablen brauchen: Erwachsenenpreis${fixedAd ? "" : ", Anzahl der Erwachsenen"}, Anzahl der Kinder. Der Kinderpreis ergibt sich aus dem Erwachsenenpreis.`,
      [
        wk("Fest, offen oder abhängig?", `Ich gehe jede Größe durch. Eine Variable brauche ich nur für Größen, die sich ändern oder noch unbekannt sind und sich nicht aus einer anderen berechnen lassen.`),
        wk("Erwachsenenpreis", `Der Preis für Erwachsene steht noch nicht fest. Dafür brauche ich eine Variable.`, [`Erwachsenenpreis → Variable ${p}`]),
        wk("Kinderpreis", half ? `Kinder zahlen die Hälfte vom Erwachsenenpreis. Ich kann ihn also aus ${p} ausrechnen: ${p} : 2. Eine eigene Variable wäre überflüssig.` : `Kinder zahlen ${k} € weniger als Erwachsene. Ich kann ihn also aus ${p} ausrechnen: ${p} − ${k}. Eine eigene Variable wäre überflüssig.`, [half ? `Kinderpreis = ${p} : 2 → keine neue Variable` : `Kinderpreis = ${p} − ${k} → keine neue Variable`]),
        wk("Anzahlen", fixedAd ? `Es sind immer genau 2 Erwachsene, das ist eine feste Zahl. Wie viele Kinder kommen, ändert sich.` : `Wie viele Erwachsene und wie viele Kinder kommen, ändert sich von Gruppe zu Gruppe.`, fixedAd ? [`2 Erwachsene → fest`, `Anzahl Kinder → Variable ${y}`] : [`Anzahl Erwachsene → Variable ${x}`, `Anzahl Kinder → Variable ${y}`]),
        wk("Ergebnis", fixedAd ? `Variablen: Erwachsenenpreis ${p} und Anzahl der Kinder ${y}.` : `Variablen: Erwachsenenpreis ${p}, Anzahl der Erwachsenen ${x} und Anzahl der Kinder ${y}.`),
      ]), hintRetry: `Der Erwachsenenpreis steht noch nicht fest. Prüfe die Anzahlen: Ändern sie sich von Gruppe zu Gruppe?` },
      { ...st(fixedAd ? `Mit ${p} = Preis für einen Erwachsenen in € und ${y} = Anzahl der Kinder: Gib einen Term für den Gesamtpreis an.` : `Mit ${p} = Preis für einen Erwachsenen in €, ${x} = Anzahl der Erwachsenen und ${y} = Anzahl der Kinder: Gib einen Term für den Gesamtpreis an.`,
        [tx("Gesamtpreis: ", tgap(ans, fixedAd ? [p, y] : [p, x, y], { fraction: true, width: 12, mistakes }), " €")],
        half ? `Was ergibt ${p} € geteilt durch 2, und wie oft zählt ${y} diesen Preis?` : `Ein Kinderticket kostet ${k} € weniger als ${p} €. Wie schreibst du diesen Preis für ${y} Kinder?`,
        half ? `Ein Kind zahlt ${p} : 2 €. Gesamtpreis: ${fixedAd ? `2 · ${p}` : `${p} · ${x}`} + ${p} : 2 · ${y} = ${PX} + 0,5${p}${y}` : `Ein Kind zahlt (${p} − ${k}) €. Gesamtpreis: ${PX} + (${p} − ${k}) · ${y}`,
        [wl("Kinderpreis", half ? `Die Hälfte von ${p}: ${p} : 2 = 0,5${p}` : `${k} € weniger: ${p} − ${k}`), wl("Gesamtpreis", half ? `${PX} + 0,5${p} · ${y} = ${PX} + 0,5${p}${y}` : `${PX} + (${p} − ${k}) · ${y}`)]), hintRetry: half ? `Der Kinderpreis ist ${p} : 2. Für die ${y} Kinder rechnest du diesen Preis mal ${y}.` : `Der Kinderpreis ist ${p} − ${k}. Für die ${y} Kinder rechnest du diesen Preis mal ${y}.` },
    ],
  };
}

// termaufst-figur ------------------------------------------------------------------

function termaufstFigur(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [a, b, c] = pick(rng, TRIPLES);
    const k = randInt(rng, 1, 3);
    const L = pick(rng, [mn(k, a), mn(1, a)]), W = pick(rng, [mn(1, b), mn(randInt(rng, 2, 3), b)]);
    const rectU = plCollect([L, W, L, W]);
    const triKind = randInt(rng, 0, 2);
    const tri: Mn[] = triKind === 0 ? [mn(1, a), mn(1, b), mn(1, c)] : triKind === 1 ? [mn(1, b), mn(1, a), mn(1, a)] : [mn(1, a), mn(2, b), mn(2, b)];
    const triU = plCollect(tri);
    const vars = plVars([L, W, ...tri]);
    const w = randInt(rng, 9, 12), h = randInt(rng, 4, 6);
    const top = randInt(rng, 3, 7);
    const iso = triKind > 0;
    const triPts: [number, number][] = iso ? [[1, h + 1], [w + 1, h + 1], [(w + 2) / 2, 1]] : [[1, h + 1], [w + 1, h + 1], [top, 1]];
    return {
      steps: [{ ...st("Gib für beide Figuren einen Term für den Umfang an.", [
        fig(w + 2, h + 2, [{ k: "polygon", points: [[1, 1], [w + 1, 1], [w + 1, h + 1], [1, h + 1]], fill: true, sideLabels: [mnText(L), mnText(W), null, null] }]),
        tx("Rechteck: u = ", tgap(rectU, vars, { width: 8, mistakes: [{ term: [L, W], message: "Ein Rechteck hat vier Seiten – je zwei gegenüberliegende sind gleich lang." }] })),
        fig(w + 2, h + 2, [{ k: "polygon", points: triPts, fill: true, sideLabels: [mnText(tri[0]), mnText(tri[1]), mnText(tri[2])] }]),
        tx("Dreieck: u = ", tgap(triU, vars, { width: 8, mistakes: [{ term: tri.slice(0, 2), message: "Das Dreieck hat drei Seiten – addiere alle drei." }] })),
      ],
      `Ein Rechteck hat 4 Seiten: Wie oft zählst du ${mnText(L)}, wie oft ${mnText(W)}?`,
      `Rechteck: u = ${plText([L, W, L, W])} = ${plText(rectU)}; Dreieck: u = ${plText(tri)} = ${plText(triU)}`,
      [wl("Rechteck", `Zwei Seiten ${mnText(L)} und zwei Seiten ${mnText(W)}: u = ${plText(rectU)}`), wl("Dreieck", `Alle drei Seiten addieren: ${plText(tri)} = ${plText(triU)}`)]), hintRetry: `Beim Rechteck kommt ${mnText(L)} zweimal und ${mnText(W)} zweimal vor. Beim Dreieck zählst du jede beschriftete Seite genau einmal.` }],
    };
  }
  if (level === 2) {
    // L-Figur: unten Breite W, rechts Höhe H, Stufe R, oben Breite T
    const letters4 = coin(rng, 0.35);
    let W: Mn, H: Mn, T: Mn, R: Mn;
    if (letters4) {
      const [a, b, c, d] = pick(rng, [["a", "b", "c", "d"], ["p", "q", "r", "s"], ["w", "x", "y", "z"], ["e", "f", "g", "h"]]);
      const k = () => (coin(rng, 0.5) ? 1 : randInt(rng, 2, 3));
      W = mn(k(), a); H = mn(k(), b); R = mn(k(), c); T = mn(k(), d);
    } else {
      const [x, y] = pick(rng, PAIRS);
      const w = randInt(rng, 3, 5), t = randInt(rng, 1, w - 1), h = randInt(rng, 1, 3), r = randInt(rng, 1, 3);
      W = mn(w, x); T = mn(t, x); H = mn(h, y); R = mn(r, y);
    }
    const u = plCollect([W, H, W, H, R, R]);
    const A = plCollect([mnMul(W, H), mnMul(T, R)]);
    const vars = plVars([W, H, T, R]);
    const X = randInt(rng, 10, 13), X2 = randInt(rng, Math.floor(X / 2) + 1, X - 4), Y1 = randInt(rng, 3, 5), Y2 = randInt(rng, 3, 5);
    const mirror = coin(rng);
    const labelsL: (string | null)[] = [mnText(W), mnText(H), null, mnText(R), mnText(T), null];
    const pts: [number, number][] = ([[1, Y1 + Y2 + 1], [X + 1, Y1 + Y2 + 1], [X + 1, Y2 + 1], [X2 + 1, Y2 + 1], [X2 + 1, 1], [1, 1]] as [number, number][]).map(([px, py]) => [mirror ? X + 2 - px : px, py]);
    return {
      steps: [{ ...st("Gib Terme für den Umfang und den Flächeninhalt der Figur an.", [
        fig(X + 3, Y1 + Y2 + 2, [{ k: "polygon", points: pts, fill: true, sideLabels: labelsL }]),
        tx("u = ", tgap(u, vars, { width: 11, mistakes: [
          { term: [W, H, R, T], message: "Zwei Seiten der Figur sind nicht beschriftet – sie gehören auch zum Umfang." },
          { term: [W, H, W, H], message: `Die senkrechte Stufe kommt zweimal vor: ${mirror ? "rechts" : "links"} und in der Mitte.` },
        ] })),
        tx("A = ", tgap(A, vars, { width: 11, mistakes: [
          { term: [mnMul(W, H), mnMul(W, R)], message: `${mirror ? "Oben links" : "Oben rechts"} fehlt ein Stück – es gehört nicht zur Figur.` },
          { term: [W, H, T, R], message: "Flächen sind Produkte aus zwei Seiten." },
        ] })),
      ],
      `Die untere Seite ist ${mnText(W)} lang, die Stufe ${mnText(R)}. Welche zwei Rechtecke ergeben die Fläche?`,
      `u = ${plText(u)}; A = ${fac(W, true)} · ${fac(H)} + ${fac(T, true)} · ${fac(R)} = ${plText(A)}`,
      [
        wl("Unbeschriftete Seiten", `Die ${mirror ? "rechte" : "linke"} Seite ist ${plText(plCollect([H, R]))} lang, das obere ${mirror ? "linke" : "rechte"} Stück ist ${plText(plCollect([W, mnNeg(T)]))} lang.`),
        wl("Umfang", `u = ${plText([W, H])} + (${plText([W, mnNeg(T)])}) + ${plText([R, T])} + (${plText([H, R])}) = ${plText(u)}`),
        wl("Flächeninhalt", `Unteres Rechteck ${mnText(W)} · ${mnText(H)}, oberes ${mnText(T)} · ${mnText(R)}: A = ${plText(A)}`),
      ]), hintRetry: `Das untere Rechteck: ${mnText(W)} · ${mnText(H)} = ${mnText(mnMul(W, H))}. Welche Seiten hat das obere Rechteck?` }],
    };
  }
  // Stufe 3: Figur mit Aussparung (Einschnitt oben), zwei gleichwertige Terme
  const [a, b, c, d] = pick(rng, [["a", "b", "c", "d"], ["p", "q", "r", "s"], ["w", "x", "y", "z"], ["e", "f", "g", "h"]]);
  const X = randInt(rng, 11, 14), Y = randInt(rng, 7, 9), n1 = randInt(rng, 3, X - 7), nw = randInt(rng, 3, 4), nd = randInt(rng, 2, Y - 3);
  const pts: [number, number][] = [[1, Y + 1], [X + 1, Y + 1], [X + 1, 1], [n1 + nw + 1, 1], [n1 + nw + 1, nd + 1], [n1 + 1, nd + 1], [n1 + 1, 1], [1, 1]];
  const vars = [a, b, c, d];
  const ans = `${a}${b}-${c}${d}`;
  const cards: Card[] = [
    { text: `${b}${a} − ${d}${c}`, ok: true },
    { text: `(${a} − ${c}) · ${b} + ${c} · (${b} − ${d})`, ok: true },
    { text: `${a} · ${b} − ${c} · ${d}`, ok: true },
    { text: `(${a} − ${c}) · (${b} − ${d})`, ok: false, msg: "Dieser Term lässt Teile der Figur weg." },
    { text: `${a}${b} + ${c}${d}`, ok: false, msg: "Der Einschnitt fehlt – seine Fläche wird abgezogen." },
    { text: `${a}${b} − ${c} − ${d}`, ok: false, msg: "Die Fläche des Einschnitts ist ein Produkt." },
    { text: `${a}${b} − ${b}${c}`, ok: false, msg: "Der Einschnitt ist nicht so tief wie die ganze Figur." },
  ];
  const nOk = randInt(rng, 1, 3);
  const chosen = [...shuffle(rng, cards.filter((x) => x.ok)).slice(0, nOk), ...shuffle(rng, cards.filter((x) => !x.ok)).slice(0, 5 - nOk)];
  return {
    intro: [fig(X + 2, Y + 2, [{ k: "polygon", points: pts, fill: true, sideLabels: [a, b, null, d, c, null, null, null] }])],
    steps: [
      { ...st("Gib einen Term für den Flächeninhalt der Figur an.", [tx("A = ", tgap(ans, vars, { width: 10, mistakes: [
        { term: `${a}${b}+${c}${d}`, message: "Der Einschnitt gehört nicht zur Figur – ziehe seine Fläche ab." },
        { term: `${a}${b}-${c}-${d}`, message: "Die Fläche des Einschnitts ist ein Produkt aus seinen Seiten." },
        { term: `${a}${b}`, message: "Der Einschnitt oben gehört nicht zur Figur." },
      ] }))],
      `Das große Rechteck hat die Seiten ${a} und ${b}. Welche Seiten hat der Einschnitt oben?`, `A = ${a} · ${b} − ${c} · ${d} = ${a}${b} − ${c}${d}`,
      [wl("Großes Rechteck", `${a} · ${b} = ${a}${b}`), wl("Einschnitt abziehen", `${c} · ${d} = ${c}${d}, also A = ${a}${b} − ${c}${d}`)]), hintRetry: `Das große Rechteck: ${a} · ${b} = ${a}${b}. Der Einschnitt oben hat die Seiten ${c} und ${d}.` },
      { ...st("Welche Terme beschreiben den Flächeninhalt ebenfalls?", [multi(rng, chosen, "Prüfe jeden Term: Zerlege die Figur passend oder forme den Term um.")],
        `Zerlege in Streifen: Wie breit ist der Teil links neben dem Einschnitt ${a} − ${c}, wie breit der darunter?`,
        `Gleichwertig zu ${a}${b} − ${c}${d}: ${chosen.filter((x) => x.ok).map((x) => x.text).join(" und ")}.`,
        [
          wk("Mein Term", `Ich vergleiche jeden Term mit meinem Term für die Fläche und schaue, ob er dieselbe Fläche beschreibt.`, [`A = ${a}${b} − ${c}${d}`]),
          ...chosen.map((x) => {
            const why: Record<string, string> = {
              [`${b}${a} − ${d}${c}`]: `Beim Multiplizieren darf man vertauschen: ${b}${a} = ${a}${b} und ${d}${c} = ${c}${d}. Der Term ist gleich.`,
              [`(${a} − ${c}) · ${b} + ${c} · (${b} − ${d})`]: `Zerlegung in Rechtecke: Links und rechts vom Einschnitt ist die Figur ${b} hoch und zusammen ${a} − ${c} breit. Darunter liegt ein Streifen, der ${c} breit und ${b} − ${d} hoch ist. Das passt zur Figur.`,
              [`${a} · ${b} − ${c} · ${d}`]: `Das ist genau mein Term, nur mit Malpunkten geschrieben.`,
              [`(${a} − ${c}) · (${b} − ${d})`]: `Das wäre nur ein Rechteck der Breite ${a} − ${c} und der Höhe ${b} − ${d}. Teile der Figur fehlen.`,
              [`${a}${b} + ${c}${d}`]: `Der Einschnitt gehört nicht zur Figur. Seine Fläche muss man abziehen, nicht addieren.`,
              [`${a}${b} − ${c} − ${d}`]: `${c}${d} ist ein Produkt aus den Seiten des Einschnitts. Ich darf nicht einzeln ${c} und ${d} abziehen.`,
              [`${a}${b} − ${b}${c}`]: `Der Einschnitt ist nur ${d} tief, nicht ${b}. Die abgezogene Fläche stimmt nicht.`,
            };
            return wk(x.ok ? "Gleichwertig" : "Nicht gleichwertig", `${x.text}: ${why[x.text] ?? ""}`);
          }),
          wk("Ergebnis", `Gleichwertig zu ${a}${b} − ${c}${d} sind: ${chosen.filter((x) => x.ok).map((x) => x.text).join(" und ")}.`),
        ]), hintRetry: `Der Einschnitt hat die Fläche ${c} · ${d} = ${c}${d}. Prüfe bei jedem Term, ob diese Fläche abgezogen wird.` },
    ],
  };
}

// termaufst-wert -------------------------------------------------------------------

/** Zahl mit Minuszeichen − */
const fmtV = (n: number) => String(n).replace("-", "−");
/** Zahlen in einen Termtext einsetzen: negative Werte in Klammern, Malpunkte wo nötig ("2ab" → "2 · 3 · (−4)") */
function plug(show: string, a: string, b: string, x: number, y: number): string {
  const v = (n: number) => (n < 0 ? `(${fmtV(n)})` : String(n));
  const L = `[${a}${b}]`;
  const spaced = show.replace(new RegExp(`(\\d|${L})(?=${L}|\\()`, "g"), "$1 · ").replace(new RegExp(`(\\d)(?=${L})`, "g"), "$1 · ");
  return spaced.replace(new RegExp(L, "g"), (ch) => v(ch === a ? x : y)).replace(/-/g, "−");
}

/** Welche Rechnungen im eingesetzten Term zuerst dran sind (Potenzen, Produkte oder beides). */
function firstOps(show: string): string {
  const withPow = show.includes("²");
  const rest = show.replace(/²/g, "");
  const withProd = /\d[a-z]|[a-z]{2}/.test(rest);
  if (withPow && withProd) return "die Potenzen und Produkte";
  if (withPow) return "die Potenzen";
  if (withProd) return "die Produkte";
  return "die Rechnung";
}

function termaufstWert(level: Level, rng: Rng): Draft {
  const [a, b] = pick(rng, PAIRS);
  if (level <= 2) {
    type T = { show: string; f: (x: number, y: number) => number; wrong: (x: number, y: number) => { value: number; message: string }[] };
    let t: T;
    if (level === 1) {
      const k = randInt(rng, 2, 9), m = randInt(rng, 2, 9), c = randInt(rng, 1, 9);
      t = pick(rng, [
        { show: `${k}${a} + ${m}${b}`, f: (x: number, y: number) => k * x + m * y, wrong: (x: number, y: number) => [mk(k + x + m + y, `${k}${a} bedeutet ${k} · ${a}.`), mk(Number(`${k}${x}`) + Number(`${m}${y}`), `${k}${a} bedeutet ${k} · ${a} – nicht die Ziffern nebeneinander.`)] },
        { show: `${k}${a} + ${b} + ${c}`, f: (x: number, y: number) => k * x + y + c, wrong: (x: number, y: number) => [mk(k * (x + y + c), `Nur ${a} wird mit ${k} multipliziert.`)] },
        { show: `${a}${b} + ${k}`, f: (x: number, y: number) => x * y + k, wrong: (x: number, y: number) => [mk(x + y + k, `${a}${b} bedeutet ${a} · ${b}.`)] },
      ]);
    } else {
      const k = randInt(rng, 2, 4);
      const sq = (v: number) => -(v * v);
      t = pick(rng, [
        { show: `${a}${b} − ${b}²`, f: (x: number, y: number) => x * y - y * y, wrong: (x: number, y: number) => [mk(x * y - sq(y), `Das Quadrat einer negativen Zahl ist positiv – ${b}² ist nie negativ.`), mk(x * y - 2 * y, `${b}² bedeutet ${b} · ${b}, nicht 2 · ${b}.`)] },
        { show: `${a}² + ${k}${b}`, f: (x: number, y: number) => x * x + k * y, wrong: (x: number, y: number) => [mk(sq(x) + k * y, `(−3)² = (−3) · (−3) ist positiv.`), mk(2 * x + k * y, `${a}² bedeutet ${a} · ${a}.`)] },
        { show: `${k}${a} − ${a}${b}`, f: (x: number, y: number) => k * x - x * y, wrong: (x: number, y: number) => [mk(k * x + x * y, "Achte auf das Vorzeichen: Minus mal Minus ergibt Plus.")] },
        { show: `${a}² − ${b}²`, f: (x: number, y: number) => x * x - y * y, wrong: (x: number, y: number) => [mk(x * x + y * y, `Vor ${b}² steht ein Minus.`), mk((x - y) * (x - y), `Zuerst quadrieren, dann subtrahieren.`)] },
        { show: `${a}${b} + ${b}²`, f: (x: number, y: number) => x * y + y * y, wrong: (x: number, y: number) => [mk(x * y + sq(y), `Das Quadrat einer negativen Zahl ist positiv.`)] },
      ]);
    }
    const rows = retry(() => {
      const list: [number, number][] = [];
      for (let i = 0; i < 3; i++) list.push(level === 1 ? [randInt(rng, 1, 10), randInt(rng, 1, 10)] : [nz(rng, -6, 6), nz(rng, -6, 6)]);
      const keys = new Set(list.map((r) => r.join()));
      if (keys.size < 3) return null;
      if (level === 2 && !list.some((r) => r[0] < 0) ) return null;
      if (level === 2 && !list.some((r) => r[1] < 0)) return null;
      return list;
    });
    const signed = level === 2;
    // Stufe 2 (negative Zahlen): ein Schritt je Zahlenpaar mit Termwert-Kette; Stufe 1 (nur positive Zahlen) bleibt die Tabelle
    if (level === 2) {
      return {
        steps: rows.map(([x, y], i) => {
          const step = evalStepFull(t.show, { [a]: String(x), [b]: String(y) }, {
            index: i,
            hint: `Setze ${a} = ${fmtV(x)} und ${b} = ${fmtV(y)} in Klammern ein. Welche Rechnung kommt zuerst?`,
            explanation: `${a} = ${x}, ${b} = ${y}: ${t.f(x, y)}`.replace(/-/g, "−"),
          });
          return { ...step, hintRetry: `Setze ${a} = ${fmtV(x)} und ${b} = ${fmtV(y)} ein: ${plug(t.show, a, b, x, y)}. Rechne darin zuerst ${firstOps(t.show)} aus.` };
        }),
      };
    }
    return {
      steps: [{ ...st(`Berechne die Werte des Terms $${dispTex(t.show)}$.`, [{
        t: "table", head: [[a], [b], [`$${dispTex(t.show)}$`]],
        rows: rows.map(([x, y]) => [[String(x).replace("-", "−")], [String(y).replace("-", "−")], [ng(t.f(x, y), { signed, width: 4, mistakes: t.wrong(x, y) })]]),
      }], level === 1 ? `Setze ${a} = ${rows[0][0]} und ${b} = ${rows[0][1]} in $${dispTex(t.show)}$ ein. Welches Produkt rechnest du zuerst?` : "Setze negative Zahlen in Klammern ein. Potenz vor Punkt vor Strich.",
      rows.map(([x, y]) => `${a} = ${x}, ${b} = ${y}: ${t.f(x, y)}`).join("; ").replace(/-/g, "−"),
      [wl("Einsetzen", `Für ${a} und ${b} setze ich die Zahlen ein, negative in Klammern.`), wl("Ausrechnen", rows.map(([x, y]) => `${a} = ${x}, ${b} = ${y} ergibt ${t.f(x, y)}`).join("; ").replace(/-/g, "−"))]), hintRetry: `Bei ${a} = ${rows[0][0]} und ${b} = ${rows[0][1]}: ${plug(t.show, a, b, rows[0][0], rows[0][1])}. Rechne darin zuerst das Produkt aus.` }],
    };
  }
  // Stufe 3: gleichwertige Terme an der Tabelle
  const k = randInt(rng, 2, 4);
  const sets = [
    { t1: `${k}(${a} + ${b}) − ${a}`, eq: `${k - 1}${a} + ${k}${b}`.replace(/^1(?=[a-z])/, ""), neq: `${k}${a} + ${k - 1}${b}`.replace(/(\+ )1(?=[a-z])/, "$1"), f1: (x: number, y: number) => k * (x + y) - x, fe: (x: number, y: number) => (k - 1) * x + k * y, fn: (x: number, y: number) => k * x + (k - 1) * y },
    { t1: `${a} · ${b} + ${k}${a}`, eq: `${a} · (${b} + ${k})`, neq: `${a} · ${b} + ${k}${b}`, f1: (x: number, y: number) => x * y + k * x, fe: (x: number, y: number) => x * (y + k), fn: (x: number, y: number) => x * y + k * y },
    { t1: `${a}² + ${a}${b}`, eq: `${a} · (${a} + ${b})`, neq: `${a}² + ${b}²`, f1: (x: number, y: number) => x * x + x * y, fe: (x: number, y: number) => x * (x + y), fn: (x: number, y: number) => x * x + y * y },
    { t1: `${k}${a} − (${a} − ${b})`, eq: `${k - 1}${a} + ${b}`.replace(/^1(?=[a-z])/, ""), neq: `${k - 1}${a} − ${b}`.replace(/^1(?=[a-z])/, ""), f1: (x: number, y: number) => k * x - (x - y), fe: (x: number, y: number) => (k - 1) * x + y, fn: (x: number, y: number) => (k - 1) * x - y },
    { t1: `${k + 2}${a}${b} − ${k}${a}${b}`, eq: `2${a}${b}`, neq: `2${a} + 2${b}`, f1: (x: number, y: number) => 2 * x * y, fe: (x: number, y: number) => 2 * x * y, fn: (x: number, y: number) => 2 * x + 2 * y },
  ];
  const s = pick(rng, sets);
  const rows = retry(() => {
    const list: [number, number][] = [];
    // eine Zeile mit a = b (dort stimmen oft auch ungleichwertige Terme überein)
    const v = randInt(rng, 1, 4);
    list.push([v, v]);
    for (let i = 0; i < 2; i++) list.push([nz(rng, -4, 5), nz(rng, -4, 5)]);
    if (new Set(list.map((r) => r.join())).size < 3) return null;
    if (!list.some(([x, y]) => s.fn(x, y) !== s.f1(x, y))) return null;
    return shuffle(rng, list);
  });
  const eqFirst = coin(rng);
  const jj = rows.findIndex(([x, y]) => s.fn(x, y) !== s.f1(x, y));
  const kk = jj === 0 ? 1 : 0;
  const T2 = eqFirst ? { show: s.eq, f: s.fe } : { show: s.neq, f: s.fn };
  const T3 = eqFirst ? { show: s.neq, f: s.fn } : { show: s.eq, f: s.fe };
  const neqName = eqFirst ? "T₃" : "T₂";
  return {
    intro: [tx(`$T_1 = ${dispTex(s.t1)} \\quad \\cdot \\quad T_2 = ${dispTex(T2.show)} \\quad \\cdot \\quad T_3 = ${dispTex(T3.show)}$`)],
    steps: [
      { ...st("Berechne die Werte von T₂ und T₃.", [{
        t: "table", head: [[a], [b], ["T₁"], ["T₂"], ["T₃"]],
        rows: rows.map(([x, y]) => [[String(x).replace("-", "−")], [String(y).replace("-", "−")], [String(s.f1(x, y)).replace("-", "−")], [ng(T2.f(x, y), { signed: true, width: 4 })], [ng(T3.f(x, y), { signed: true, width: 4 })]]),
      }], `Setze in Zeile 1 ${a} = ${fmtV(rows[0][0])} und ${b} = ${fmtV(rows[0][1])} ein${rows[0].some((v) => v < 0) ? ", negative Zahlen in Klammern" : ""}. Was rechnest du zuerst?`, rows.map(([x, y]) => `${a} = ${x}, ${b} = ${y}: T₂ = ${T2.f(x, y)}, T₃ = ${T3.f(x, y)}`).join("; ").replace(/-/g, "−"),
      [
        wk("Einsetzen", `In T₂ und T₃ ersetze ich ${a} und ${b} durch die Zahlen der Zeile. Negative Zahlen setze ich in Klammern. Dann rechne ich: Potenz vor Punkt vor Strich.`),
        ...rows.map(([x, y], i) => wk(`Zeile ${i + 1}`, `${a} = ${fmtV(x)} und ${b} = ${fmtV(y)} einsetzen und ausrechnen.`, [
          `T₂ = ${plug(T2.show, a, b, x, y)} = ${fmtV(T2.f(x, y))}`,
          `T₃ = ${plug(T3.show, a, b, x, y)} = ${fmtV(T3.f(x, y))}`,
        ])),
        wk("Ergebnis", `Die Tabelle ist ausgefüllt. Beim Vergleichen mit T₁ hilft sie im nächsten Schritt.`),
      ]), hintRetry: `In Zeile 1: ${plug(T2.show, a, b, rows[0][0], rows[0][1])}. Rechne darin zuerst ${firstOps(T2.show)} aus.` },
      { ...st("Welcher Term ist sicher nicht gleichwertig zu T₁?", [single(rng, neqName, [
        { text: neqName === "T₂" ? "T₃" : "T₂", msg: "Vergleiche jede Zeile: Dieser Term stimmt überall mit T₁ überein." },
        { text: "keiner von beiden", msg: "Suche eine Zeile, in der ein Wert von T₁ abweicht." },
      ])], `Vergleiche Zeile ${jj + 1} mit Zeile ${kk + 1}: Sind die Werte von T₂ und T₃ in beiden Zeilen gleich?`,
      `${neqName} weicht in mindestens einer Zeile von T₁ ab. Die Zeile mit ${a} = ${b} reicht dafür nicht – dort stimmen die Werte oft überein.`,
      [
        wk("Idee", `Gleichwertige Terme haben bei jeder Einsetzung denselben Wert. Findet man eine Zeile mit verschiedenen Werten, sind die Terme nicht gleichwertig. Ein einziges Gegenbeispiel genügt.`),
        wk("Werte vergleichen", `Ich lese die drei Werte jeder Zeile nebeneinander ab.`, rows.map(([x, y], i) => `Zeile ${i + 1}: T₁ = ${fmtV(s.f1(x, y))}, T₂ = ${fmtV(T2.f(x, y))}, T₃ = ${fmtV(T3.f(x, y))}`)),
        (() => {
          const j = rows.findIndex(([x, y]) => s.fn(x, y) !== s.f1(x, y));
          const [x, y] = rows[j];
          return wk("Gegenbeispiel", `In Zeile ${j + 1} ist der Wert von ${neqName} anders als der von T₁.`, [`${neqName} = ${fmtV(s.fn(x, y))}, aber T₁ = ${fmtV(s.f1(x, y))}`]);
        })(),
        wk("Der andere Term", `${neqName === "T₂" ? "T₃" : "T₂"} stimmt in allen Zeilen mit T₁ überein. Das spricht dafür, dass er gleichwertig ist.`),
        wk("Ergebnis", `${neqName} ist sicher nicht gleichwertig zu T₁. Eine Zeile mit ${a} = ${b} kann täuschen, weil dort auch ungleiche Terme oft denselben Wert haben.`),
      ]), hintRetry: `Setze in Zeile ${jj + 1} ${a} = ${fmtV(rows[jj][0])} und ${b} = ${fmtV(rows[jj][1])} in beide Terme ein. Vergleiche jeden Wert mit T₁.` },
    ],
  };
}

// termaufst-deuten -----------------------------------------------------------------

interface DeutCtx { ctx: string; intro: (k: number, m: number, x: string, y: string) => string; k: number[]; m: number[]; all: string; count: string; px: string; per: string }
const DEUT: DeutCtx[] = [
  { ctx: "restaurant", intro: (k, m, x, y) => `Ein Restaurant hat ${x} Tische mit je ${k} Plätzen und ${y} Tische mit je ${m} Plätzen.`, k: [4, 6], m: [2, 3], all: "die Anzahl aller Sitzplätze", count: "die Anzahl aller Tische", px: "die Plätze an den größeren Tischen", per: "die Plätze an einem Tisch" },
  { ctx: "parkplatz", intro: (k, m, x, y) => `Auf einem Parkplatz stehen ${x} Autos und ${y} Motorräder. Ein Auto hat ${k} Räder, ein Motorrad ${m}.`, k: [4], m: [2], all: "die Anzahl aller Räder", count: "die Anzahl aller Fahrzeuge", px: "die Räder der Autos", per: "die Räder an einem Fahrzeug" },
  { ctx: "eintritt", intro: (k, m, x, y) => `Ins Museum gehen ${x} Erwachsene und ${y} Kinder. Erwachsene zahlen ${k} €, Kinder ${m} €.`, k: [8, 10, 12], m: [3, 4, 5], all: "den Eintritt für alle in €", count: "die Anzahl aller Personen", px: "den Eintritt der Erwachsenen in €", per: "den Eintritt für eine Person in €" },
  { ctx: "bauernhof", intro: (k, m, x, y) => `Auf einem Hof leben ${x} Kühe und ${y} Hühner. Eine Kuh hat ${k} Beine, ein Huhn ${m}.`, k: [4], m: [2], all: "die Anzahl aller Beine", count: "die Anzahl aller Tiere", px: "die Beine der Kühe", per: "die Beine eines Tiers" },
  { ctx: "getraenke", intro: (k, m, x, y) => `Für das Sportfest kommen ${x} Kisten mit je ${k} Flaschen und ${y} Kisten mit je ${m} Flaschen.`, k: [20, 24], m: [6, 12], all: "die Anzahl aller Flaschen", count: "die Anzahl aller Kisten", px: "die Flaschen in den großen Kisten", per: "die Flaschen in einer Kiste" },
  { ctx: "zug", intro: (k, m, x, y) => `Ein Zug hat ${x} Wagen mit je ${k} Sitzplätzen und ${y} Wagen mit je ${m} Sitzplätzen.`, k: [80, 64], m: [48, 56], all: "die Anzahl aller Sitzplätze im Zug", count: "die Anzahl aller Wagen", px: "die Sitzplätze in den größeren Wagen", per: "die Sitzplätze in einem Wagen" },
  { ctx: "turnier", intro: (k, m, x, y) => `Zu einem Turnier kommen ${x} Basketballteams mit je ${k} Spielern und ${y} Fußballteams mit je ${m} Spielern.`, k: [5], m: [11], all: "die Anzahl aller Spieler", count: "die Anzahl aller Teams", px: "die Spieler der Basketballteams", per: "die Spieler in einem Team" },
  { ctx: "schreibwaren", intro: (k, m, x, y) => `Für die Klasse werden ${x} Hefte zu je ${k} € und ${y} Mappen zu je ${m} € gekauft.`, k: [2, 3], m: [4, 5], all: "den Preis für alles in €", count: "die Anzahl aller gekauften Dinge", px: "den Preis der Hefte in €", per: "den Preis eines Heftes in €" },
];

function termaufstDeuten(level: Level, rng: Rng): Draft {
  const c = pick(rng, DEUT);
  const k = pick(rng, c.k), m = pick(rng, c.m);
  const [x, y] = pick(rng, [["x", "y"], ["a", "b"], ["m", "n"], ["p", "q"]]);
  const T = `${k}${x} + ${m}${y}`;
  if (level === 1) {
    const partQ = coin(rng, 0.4);
    const q = partQ ? `${k}${x}` : T;
    const right = partQ ? c.px : c.all;
    return {
      context: c.ctx,
      intro: [tx(c.intro(k, m, x, y))],
      steps: [{ ...st(`Was gibt der Term $${dispTex(q)}$ an?`, [single(rng, right, [
        { text: partQ ? c.all : c.px, msg: partQ ? `Im Term fehlt der Teil mit ${y}.` : `Der Term enthält auch den Teil mit ${y}.` },
        { text: c.count, msg: `Dafür würde man ${x} + ${y} rechnen.` },
        { text: c.per, msg: `Der Term enthält ${x}${partQ ? "" : ` und ${y}`} – es geht um mehrere Stücke.` },
      ])], `Was bedeutet ${x}? Was bedeutet ${k} · ${x}?`, `${k}${x} = ${k} · ${x} gibt ${c.px} an.${partQ ? "" : ` ${T} gibt ${c.all} an.`}`,
      [wl("Variablen", `${x} und ${y} zählen die beiden Sorten.`), wl("Deuten", `${k} · ${x} gibt ${c.px} an. Zusammen mit ${m} · ${y} ergibt sich ${c.all}.`)]), hintRetry: `Der Teil ${k}${x} beschreibt ${x} Stücke mit je ${k}. Prüfe, ob der Term auch den Teil mit ${y} enthält.` }],
    };
  }
  if (level === 2) {
    const g = k % 2 === 0 && m % 2 === 0 ? 2 : 0;
    const cards: Card[] = [
      { text: `${m}${y} + ${k}${x}`, ok: true },
      { text: `${x} · ${k} + ${y} · ${m}`, ok: true },
      ...(g ? [{ text: `2 · (${kv(k / 2, x)} + ${kv(m / 2, y)})`, ok: true }] : []),
      { text: `${k}${x} + ${y} · ${m}`, ok: true },
      { text: `${k + m}${x}${y}`, ok: false, msg: "Verschiedene Sorten darf man nicht zu einem Produkt zusammenfassen." },
      { text: `${k} + ${m} + ${x} + ${y}`, ok: false, msg: `${k} gehört zu jedem der ${x} Stücke – es wird multipliziert.` },
      { text: `${k} · (${x} + ${y})`, ok: false, msg: `Die zweite Sorte gehört zu ${m}, nicht zu ${k}.` },
      { text: `${m}${x} + ${k}${y}`, ok: false, msg: `Prüfe, welche Zahl zu ${x} gehört.` },
    ];
    const nOk = randInt(rng, 1, Math.min(4, cards.filter((q) => q.ok).length));
    const pickCards = [...shuffle(rng, cards.filter((q) => q.ok)).slice(0, nOk), ...shuffle(rng, cards.filter((q) => !q.ok)).slice(0, randInt(rng, Math.max(2, 4 - nOk), 4))];
    return {
      context: c.ctx,
      intro: [tx(c.intro(k, m, x, y))],
      steps: [{ ...st(`Welche Terme geben ${c.all} an?`, [multi(rng, pickCards, "Prüfe jeden Term: Vertauschen und Ausklammern ändern den Wert nicht.")],
        `Vergleiche jeden Term mit ${T}. Vertauschen ist erlaubt.`, `Gleichwertig zu ${T}: ${pickCards.filter((q) => q.ok).map((q) => q.text).join("; ")}`,
        [wl("Passender Term", `${c.all}: ${T}`), wl("Gleichwertige Terme", "Summanden und Faktoren darf man vertauschen, gemeinsame Faktoren ausklammern.")]), hintRetry: `Rechne ${k} · ${x} und ${m} · ${y} getrennt. Prüfe dann, ob ein Term beide Teile enthält.` }],
    };
  }
  // Stufe 3: Term mit Klammer deuten
  const L3 = pick(rng, [
    { ctx: "kino", p: randInt(rng, 7, 9), text: (p: number) => `Ein Kinoticket kostet ${p} €. Aus der Klasse gehen ${x} Mädchen und ${y} Jungen ins Kino.`, unit: "", all: "den Preis für alle Tickets in €", sum: "die Anzahl der Kinder, die ins Kino gehen", one: "den Preis für die Mädchen in €" },
    { ctx: "bus", p: pick(rng, [2, 3]), text: (p: number) => `Eine Busfahrt kostet ${p} € pro Person. ${x} Kinder und ${y} Erwachsene fahren mit.`, unit: "", all: "den Fahrpreis für alle in €", sum: "die Anzahl der Personen im Bus", one: "den Fahrpreis der Kinder in €" },
    { ctx: "basteln", p: randInt(rng, 3, 6), text: (p: number) => `Für eine Bastelstunde bekommt jedes Kind ${p} Bögen Papier. In Gruppe A sind ${x} Kinder, in Gruppe B ${y} Kinder.`, unit: "Bögen", all: "die Anzahl aller Bögen", sum: "die Anzahl aller Kinder", one: "die Anzahl der Bögen für Gruppe A" },
    { ctx: "trikots", p: randInt(rng, 15, 25), text: (p: number) => `Ein Trikot kostet ${p} €. Der Verein kauft Trikots für ${x} Spielerinnen und ${y} Spieler.`, unit: "", all: "den Preis für alle Trikots in €", sum: "die Anzahl aller Trikots", one: "den Preis für die Trikots der Spielerinnen in €" },
    { ctx: "fahrradtour", p: randInt(rng, 2, 3), text: (p: number) => `Auf einer Fahrradtour bekommt jede Person ${p} Äpfel. ${x} Mädchen und ${y} Jungen fahren mit.`, unit: "Äpfel", all: "die Anzahl aller Äpfel", sum: "die Anzahl der Personen auf der Tour", one: "die Anzahl der Äpfel für die Mädchen" },
    { ctx: "schwimmbad", p: randInt(rng, 3, 5), text: (p: number) => `Der Eintritt ins Schwimmbad kostet ${p} €. Aus der 8a kommen ${x} Kinder, aus der 8b ${y} Kinder.`, unit: "", all: "den Eintritt für alle in €", sum: "die Anzahl aller Kinder im Bad", one: "den Eintritt für die 8a in €" },
  ]);
  const p = L3.p;
  const bra = `${p} · (${x} + ${y})`;
  const askSum = coin(rng, 0.4);
  const cards: Card[] = [
    { text: `${p}${x} + ${p}${y}`, ok: true },
    { text: `(${y} + ${x}) · ${p}`, ok: true },
    { text: `${p}${y} + ${p}${x}`, ok: true },
    ...(askSum ? [{ text: bra, ok: true }] : []),
    { text: `${p}${x} + ${y}`, ok: false, msg: L3.all.includes("€") ? `Auch jede Person aus der zweiten Gruppe zahlt ${p} €.` : `Auch jede Person aus der zweiten Gruppe bekommt ${p} ${L3.unit}.` },
    { text: `${p} + ${x} + ${y}`, ok: false, msg: "Hier wird addiert statt multipliziert – das ergibt keinen Sinn." },
    { text: `(${p} + ${x}) · ${y}`, ok: false, msg: `${p} + ${x} hat hier keine Bedeutung.` },
    { text: `${p}${x}${y}`, ok: false, msg: `Das Produkt der beiden Anzahlen hat hier keine Bedeutung.` },
  ];
  const nOk = randInt(rng, 1, 3);
  const chosen = [...shuffle(rng, cards.filter((q) => q.ok)).slice(0, nOk), ...shuffle(rng, cards.filter((q) => !q.ok)).slice(0, randInt(rng, 5 - nOk - 1, 5 - nOk))];
  return {
    context: L3.ctx,
    intro: [tx(L3.text(p))],
    steps: [
      { ...st(askSum ? `Was gibt der Term $${dispTex(`${x} + ${y}`)}$ an?` : `Welche Terme geben ${L3.all} genauso an wie $${dispTex(bra)}$?`, [single(rng, askSum ? L3.sum : L3.all, [
        { text: askSum ? L3.all : L3.sum, msg: askSum ? `Hier fehlt der Faktor ${p}.` : `Die Summe ${x} + ${y} wird noch mit ${p} multipliziert.` },
        { text: L3.one, msg: askSum ? `${x} + ${y} enthält beide Gruppen, nicht nur eine.` : `Die Klammer enthält beide Gruppen.` },
      ])], askSum ? `Rechne nur ${x} + ${y}, ohne den Faktor ${p}. Was zählst du damit?` : `Was bedeutet die Klammer (${x} + ${y}) vor dem Faktor ${p}?`, `${x} + ${y} gibt ${L3.sum} an, ${bra} gibt ${L3.all} an.`,
      askSum ? [
        wk("Variablen", `${x} zählt die erste Gruppe, ${y} die zweite Gruppe.`),
        wk("Summe", `Addiere ich beide Anzahlen, erhalte ich alle zusammen. Der Faktor ${L3.p} kommt nicht vor.`, [`${x} + ${y}`]),
        wk("Ergebnis", `${x} + ${y} gibt ${L3.sum} an.`),
      ] : [
        wk("Klammer deuten", `In der Klammer stehen beide Gruppen. Ihre Summe ist ${L3.sum}.`, [`${x} + ${y} = ${L3.sum}`]),
        wk(`Mal ${L3.p}`, `Jedes davon ${L3.unit ? "bekommt" : "zahlt"} ${L3.p}${L3.unit ? " " + L3.unit : " €"}. Deshalb wird die ganze Summe mit ${L3.p} multipliziert.`, [`${L3.p} · (${x} + ${y})`]),
        wk("Ergebnis", `${bra} gibt ${L3.all} an. Die Summe in der Klammer allein wäre es nicht, auch nicht nur eine Gruppe.`),
      ]), hintRetry: askSum ? `${x} zählt die erste Gruppe, ${y} die zweite. Kommt in ${x} + ${y} schon der Faktor ${p} vor?` : `Vor der Klammer steht ${p}, in der Klammer ${x} + ${y}. Prüfe, ob der Term den Faktor ${p} auf beide Gruppen anwendet.` },
      { ...st(askSum ? `Welche Terme geben ${L3.all} an?` : `Welche Terme geben ${L3.all} genauso an wie $${dispTex(bra)}$?`, [multi(rng, chosen, "Prüfe jeden Term: Passt er zur Situation?")],
        `Prüfe jeden Term: Wird ${p} mit jeder Person aus ${x} und ${y} multipliziert?`, `Sinnvoll und gleichwertig zu ${bra}: ${chosen.filter((q) => q.ok).map((q) => q.text).join("; ")}`,
        [
          wk("Meinen Term umformen", `${bra} gibt ${L3.all} an. Ausmultipliziert bekomme ich zwei Teile: einen für jede Gruppe.`, [`${bra} = ${p}${x} + ${p}${y}`]),
          ...chosen.map((q) => {
            const why: Record<string, string> = {
              [`${p}${x} + ${p}${y}`]: `Das ist der ausmultiplizierte Term. Jede Gruppe wird einzeln mit ${p} multipliziert und dann addiert.`,
              [`(${y} + ${x}) · ${p}`]: `Die Summanden in der Klammer darf man vertauschen und die Faktoren auch. Der Wert bleibt gleich.`,
              [`${p}${y} + ${p}${x}`]: `Die Summanden darf man vertauschen. Der Wert bleibt gleich.`,
              [bra]: `Das ist genau der Term, der in der Frage steht.`,
              [`${p}${x} + ${y}`]: `Die zweite Gruppe wird nicht mit ${p} multipliziert, obwohl sie dasselbe bekommt oder zahlt.`,
              [`${p} + ${x} + ${y}`]: `Hier wird ${p} addiert. Die Anzahlen und ${p} gehören aber zusammen: Es wird multipliziert.`,
              [`(${p} + ${x}) · ${y}`]: `${p} + ${x} verbindet einen Preis (oder eine Menge) mit einer Anzahl. Das ergibt keine sinnvolle Größe.`,
              [`${p}${x}${y}`]: `${x} mal ${y} verbindet zwei Anzahlen miteinander. Das gibt hier nichts an.`,
            };
            return wk(q.ok ? "Passt" : "Passt nicht", `${q.text}: ${why[q.text] ?? ""}`);
          }),
          wk("Ergebnis", `Gleichwertig und sinnvoll: ${chosen.filter((q) => q.ok).map((q) => q.text).join("; ")}.`),
        ]), hintRetry: `Multipliziere ${p} zuerst mit ${x}: ${p} · ${x} = ${p}${x}. Prüfe, ob der Term auch den Teil mit ${y} hat.` },
    ],
  };
}

// ===========================================================================
// 3.2 Terme vereinfachen – Addieren und Subtrahieren

/** Lösungsweg „(3 + 2)a + (4 − 1)b = 5a + 3b“ */
function groupedText(p: Pl): string {
  const kinds = plSort(plCollect(p)).map((t) => varText(t));
  const all = [...new Set([...kinds, ...p.map((t) => varText(t))])];
  const parts = all.map((v) => {
    const cs = p.filter((t) => varText(t) === v).map((t) => t.c);
    if (cs.length === 1) return { v, text: mnText({ c: cs[0], e: mn(1, v).e }) };
    const inner = cs.map((c, i) => (i === 0 ? qs0(c) : (c.n < 0 ? " − " : " + ") + qs0(Q(Math.abs(c.n), c.d)))).join("");
    return { v, text: `(${inner})${v}` };
  });
  return parts.map((x, i) => (i === 0 ? x.text : x.text.startsWith("−") ? " − " + x.text.slice(1) : " + " + x.text)).join("") + " = " + plText(plSort(plCollect(p)));
}
const qs0 = (c: { n: number; d: number }) => mnText({ c, e: {} });

/** Glied mit eigener Reihenfolge der Variablen (für „vertauschte Reihenfolge“): disp(3, [["y", 1], ["x", 2]]) = „3yx²“ */
function disp(c: number, parts: [string, number][]): string {
  const body = parts.map(([v, e]) => v + (e === 1 ? "" : "²³⁴"[e - 2])).join("");
  return (c < 0 ? "−" : "") + (Math.abs(c) === 1 ? "" : String(Math.abs(c)).replace(".", ",")) + body;
}

/** Anzeigetext (hochgestellte Ziffern, „−“, „·“) als TeX-Teilmenge */
function dispTex(s: string): string {
  return s
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `^{${[...m].map((ch) => SUP.indexOf(ch)).join("")}}`)
    .replace(/−/g, "-")
    .replace(/ · /g, " \\cdot ");
}

// termadd-gleichartig --------------------------------------------------------------

function termaddGleichartig(level: Level, rng: Rng): Draft {
  const coefs = () => shuffle(rng, [-1, 1, 2, 3, 4, 5, 6, 7, 8, 9, -2, -3, -4, -5, -6, -7]);
  const forgot = "Es fehlt noch ein gleichartiges Glied. Prüfe Variablen und Hochzahlen – Zahl davor und Reihenfolge der Variablen spielen keine Rolle.";
  if (level === 1) {
    const [a, b] = pick(rng, PAIRS);
    const kinds: [string, number][][] = [[[a, 1]], [[b, 1]], [[a, 1], [b, 1]], []];
    const ti = randInt(rng, 0, 2);
    const target = kinds[ti];
    const cs = coefs();
    const tc = randInt(rng, 2, 9);
    const correct = cs.slice(0, 3).filter((c) => c !== tc).slice(0, randInt(rng, 2, 3)).map((c) => ({ text: disp(c, target), ok: true }));
    const wrong = shuffle(rng, kinds.filter((_, i) => i !== ti)).map((kind, i) => ({
      text: kind.length ? disp(cs[5 + i], kind) : String(Math.abs(cs[5 + i])),
      ok: false,
      msg: kind.length === 0 ? "Eine Zahl ohne Variable ist nicht gleichartig zu einem Glied mit Variable." : kind.length > target.length ? "Hier steht eine Variable zu viel." : kind.length < target.length ? "Hier fehlt eine Variable." : "Hier steht eine andere Variable.",
    }));
    const extra = { text: disp(cs[9], [[pick(rng, ["c", "z", "d"].filter((v) => v !== a && v !== b)), 1]]), ok: false, msg: "Hier steht eine andere Variable." };
    const tText = disp(tc, target);
    const retryTip = target.length
      ? `Bei ${tText} zählt allein der Variablenteil ${target.map(([v]) => v).join("")}. Die Zahl ${tc} davor spielt keine Rolle.`
      : `Bei ${tText} steht nur eine Zahl. Dazu passt nur ein Kärtchen ohne Buchstaben.`;
    return {
      steps: [{ ...st(`Welche Glieder sind gleichartig zu ${tText}?`, [multi(rng, [...correct, ...wrong, extra], forgot)],
        `Vergleiche ${tText} mit den Kärtchen: Welche haben genau denselben Variablenteil?`,
        `Gleichartig zu ${tText} sind: ${correct.map((c) => c.text).join(", ")}.`,
        [wl("Variablenteil ansehen", `${tText} hat den Variablenteil ${target.map(([v]) => v).join("")}.`), wl("Vergleichen", `Gleichartig: ${correct.map((c) => c.text).join(", ")}. Die anderen Glieder haben einen anderen Variablenteil.`)]), hintRetry: retryTip }],
    };
  }
  if (level === 2) {
    const v = pick(rng, ["a", "x", "y", "b", "z", "n"]);
    const w = pick(rng, ["b", "c", "k", "m"].filter((q) => q !== v));
    const kinds: [string, number][][] = [[[v, 2]], [[v, 1]], [[v, 3]], [], [[v, 2], [w, 1]]];
    const ti = randInt(rng, 0, 2);
    const target = kinds[ti];
    const cs = coefs();
    const tc = randInt(rng, 2, 9);
    const correct = cs.slice(0, 4).filter((c) => c !== tc).slice(0, randInt(rng, 2, 3)).map((c) => ({ text: disp(c, target), ok: true }));
    const wrong = shuffle(rng, kinds.filter((_, i) => i !== ti)).slice(0, 3).map((kind, i) => ({
      text: kind.length ? disp(cs[6 + i], kind) : String(Math.abs(cs[6 + i])),
      ok: false,
      msg: kind.length === 0 ? "Eine Zahl ohne Variable ist nicht gleichartig." : kind.length === 2 ? `Hier steht zusätzlich ${w}.` : "Gleiche Variable, aber eine andere Hochzahl – das ist nicht gleichartig.",
    }));
    const tText = disp(tc, target);
    return {
      steps: [{ ...st(`Welche Glieder sind gleichartig zu ${tText}?`, [multi(rng, [...correct, ...wrong], forgot)],
        `Vergleiche ${tText}: Welche Kärtchen haben dieselbe Variable mit derselben Hochzahl?`,
        `Gleichartig zu ${tText} sind: ${correct.map((c) => c.text).join(", ")}.`,
        [wl("Variablenteil ansehen", `Bei ${tText} zählt ${disp(1, target)} – Variable und Hochzahl.`), wl("Vergleichen", `Gleichartig: ${correct.map((c) => c.text).join(", ")}.`)]), hintRetry: `Bei ${tText} zählen Variable und Hochzahl. ${target.map(([v, e]) => `${v} hat die Hochzahl ${e}`).join(", ")}.` }],
    };
  }
  // Stufe 3: vertauschte Reihenfolge und x²y gegen xy²
  const [x, y] = pick(rng, PAIRS);
  const cs = coefs();
  const tc = randInt(rng, 2, 9);
  const target: [string, number][] = coin(rng) ? [[x, 2], [y, 1]] : [[x, 1], [y, 2]];
  const swapped = [...target].reverse() as [string, number][];
  const other: [string, number][] = target.map(([v, e]) => [v, e === 2 ? 1 : 2]);
  const correct = [
    { text: disp(cs[0], swapped), ok: true },
    { text: disp(cs[1] === tc ? -tc : cs[1], target), ok: true },
    ...(coin(rng) ? [{ text: disp(cs[2], swapped), ok: true }] : []),
  ];
  const wrong = [
    { text: disp(tc, other), ok: false, msg: "Achte darauf, bei welcher Variablen die Hochzahl steht." },
    { text: disp(cs[3], [...other].reverse() as [string, number][]), ok: false, msg: "Achte darauf, bei welcher Variablen die Hochzahl steht." },
    { text: disp(cs[4], [[x, 2], [y, 2]]), ok: false, msg: "Hier haben beide Variablen die Hochzahl 2." },
    { text: disp(cs[5], [[x, 1], [y, 1]]), ok: false, msg: "Hier fehlt die Hochzahl." },
    { text: disp(tc, [target[0][1] === 2 ? target[0] : target[1]]), ok: false, msg: "Hier fehlt eine Variable." },
  ];
  const tText = disp(tc, target);
  const cards = [...correct, ...shuffle(rng, wrong).slice(0, 6 - correct.length)];
  return {
    steps: [{ ...st(`Welche Glieder sind gleichartig zu ${tText}?`, [multi(rng, cards, forgot)],
      `Vergleiche ${tText} mit den Kärtchen: Welche haben dieselben Hochzahlen, auch in anderer Reihenfolge?`,
      `Gleichartig zu ${tText} sind: ${correct.map((c) => c.text).join(", ")}.`,
      [wl("Variablenteil ansehen", `${tText}: ${target.map(([v, e]) => `${v} mit Hochzahl ${e}`).join(", ")}.`), wl("Vergleichen", `${disp(1, swapped)} = ${disp(1, target)}, denn beim Multiplizieren darf man vertauschen. Gleichartig: ${correct.map((c) => c.text).join(", ")}.`)]), hintRetry: `Bei ${tText}: ${target.map(([v, e]) => `${v} mit Hochzahl ${e}`).join(", ")}. Die Reihenfolge der Buchstaben ist egal.` }],
  };
}

// termadd-zusammenfassen -----------------------------------------------------------

function termaddZusammenfassen(level: Level, rng: Rng): Draft {
  const make = (): { shown: Pl; vars: string[]; mistakes: TermMistake[] } => retry(() => {
    if (level === 1) {
      const [a, b] = pick(rng, PAIRS);
      const c = () => (coin(rng, 0.2) ? 1 : randInt(rng, 2, 9));
      const shown = shuffle(rng, [mn(c(), a), mn(c(), a), mn(c(), b), mn(c(), b)].slice(0, randInt(rng, 3, 4)));
      if (new Set(shown.map((t) => vkey(t))).size < 2) return null;
      if (shown.filter((t) => t.c.n === 1).length > 1) return null;
      const res = plCollect(shown);
      const sum = shown.reduce((s, t) => s + t.c.n, 0);
      return { shown, vars: [a, b], mistakes: [
        { term: `${sum}${a}${b}`, message: `${a} und ${b} sind nicht gleichartig – fasse sie getrennt zusammen.` },
        { term: `${sum}${a}`, message: `${a} und ${b} sind nicht gleichartig – fasse sie getrennt zusammen.` },
        { term: plTip(shown.map((t) => (t.c.n === 1 ? mn(0, varText(t)) : t))), message: `Ein Glied ohne Zahl davor zählt einfach: ${varText(shown.find((t) => t.c.n === 1) ?? shown[0])} = 1${varText(shown.find((t) => t.c.n === 1) ?? shown[0])}.` },
      ].filter(() => res.length > 0) };
    }
    if (level === 2) {
      const [a, b] = pick(rng, PAIRS);
      const withConst = coin(rng, 0.4);
      const list = [mn(nz(rng, -9, 9), a), mn(nz(rng, -9, 9), a), mn(nz(rng, -9, 9), b), mn(nz(rng, -9, 9), b), ...(withConst ? [mn(nz(rng, -9, 9))] : [])];
      if (list.every((t) => Math.abs(t.c.n) !== 1)) list[randInt(rng, 0, 3)].c = Q(coin(rng) ? 1 : -1);
      const shown = shuffle(rng, list);
      if (shown[0].c.n < 0) return null;
      if (shown.filter((t) => t.c.n < 0).length < 1) return null;
      const res = plCollect(shown);
      if (res.length < 2 + (withConst ? 1 : 0)) return null;
      const absAll = shown.map((t) => ({ c: Q(Math.abs(t.c.n)), e: t.e }));
      return { shown, vars: [a, b], mistakes: [
        { term: absAll, message: "Das Rechenzeichen vor einem Glied gehört zu diesem Glied." },
        { term: [mn(shown.filter((t) => vkey(t)).reduce((s, t) => s + t.c.n, 0), a + b), ...shown.filter((t) => !vkey(t))], message: `${a} und ${b} sind nicht gleichartig.` },
      ] };
    }
    const [a, b] = pick(rng, PAIRS);
    const d = () => pick(rng, [0.5, 1.5, 2.5, 0.2, 1.2, 3.5, 0.8, 2, 3, 4]) * (coin(rng, 0.35) ? -1 : 1);
    const list = [mn(Math.abs(d()), a + b), mn(d(), a), mn(d(), a + b), mn(d(), b), mn(d(), a), ...(coin(rng) ? [mn(d(), b)] : [])];
    const shown = [list[0], ...shuffle(rng, list.slice(1))];
    const res = plCollect(shown);
    if (res.length < 3) return null;
    if (shown.every((t) => isIntQ(t.c))) return null;
    const abC = shown.filter((t) => vkey(t) === a + b).reduce((s, t) => s + t.c.n / t.c.d, 0);
    const aC = shown.filter((t) => vkey(t) === a).reduce((s, t) => s + t.c.n / t.c.d, 0);
    const bC = shown.filter((t) => vkey(t) === b).reduce((s, t) => s + t.c.n / t.c.d, 0);
    return { shown, vars: [a, b], mistakes: [
      { term: plTip([mn(abC + aC, a + b), mn(bC, b)]), message: `${a}${b} und ${a} sind nicht gleichartig.` },
      { term: plTip([mn(abC, a + b), mn(aC + bC, a)]), message: `${a} und ${b} sind nicht gleichartig.` },
      { term: plTip([mn(abC + aC + bC, a + b)]), message: `Nur gleichartige Glieder lassen sich zusammenfassen: ${a}${b}, ${a} und ${b} getrennt.` },
    ] };
  });
  const count = level === 3 ? 1 : 2;
  const items = retry(() => { const list = Array.from({ length: count }, make); return new Set(list.map((it) => plText(it.shown))).size === count ? list : null; });
  const vars = plVars(...items.map((it) => it.shown));
  const steps = [st(count === 1 ? "Fasse zusammen." : "Fasse die Terme zusammen.",
    items.map((it) => tx(`$${plTex(it.shown)}$ = `, tgap(plSort(plCollect(it.shown)), vars, { form: "combined", width: 12, mistakes: it.mistakes }))),
    level === 1 ? `In ${plText(items[0].shown)}: Welche Glieder haben denselben Buchstaben?` : level === 2 ? `In ${plText(items[0].shown)}: Welches Rechenzeichen gehört zu welchem Glied?` : `In ${plText(items[0].shown)}: Welche Glieder passen zusammen, welche bleiben getrennt?`,
    items.map((it) => `${plText(it.shown)} = ${groupedText(it.shown)}`).join("; "),
    [wl("Sortieren", "Gleichartige Glieder haben denselben Variablenteil. Ich ordne sie nach Sorten, das Vorzeichen wandert mit."), wl("Zusammenfassen", items.map((it) => groupedText(it.shown)).join("; "))])];
  const pair = (() => {
    for (let i = 0; i < items[0].shown.length; i++) {
      for (let j = i + 1; j < items[0].shown.length; j++) {
        if (vkey(items[0].shown[i]) !== vkey(items[0].shown[j])) continue;
        const sum = plCollect([items[0].shown[i], items[0].shown[j]]);
        if (sum.length) return { a: items[0].shown[i], b: items[0].shown[j], sum };
      }
    }
    return null;
  })();
  if (pair) steps[0].hintRetry = `In ${plText(items[0].shown)}: ${plText([pair.a, pair.b])} = ${plText(pair.sum)}. Fasse dann die übrigen Glieder genauso zusammen.`;
  if (level === 3) {
    steps.push({ ...st("Warum lässt sich $3rs + 4r$ nicht zusammenfassen?", [single(rng, "rs und r sind nicht gleichartig.", [
      { text: "Weil vor dem $r$ keine Zahl steht.", msg: "Auch das Glied mit $rs$ hat eine Zahl. Entscheidend ist der Variablenteil." },
      { text: "Weil nur zwei Glieder zusammenpassen.", msg: "Die Anzahl der Glieder ist egal – gleichartig müssen sie sein." },
      { text: "Weil $3rs$ ein Produkt ist.", msg: "Auch $4r$ ist ein Produkt. Der Unterschied liegt im Variablenteil." },
    ])], "Welche Buchstaben stehen in $3rs$, welche in $4r$?", "$3rs$ enthält die Variablen $r$ und $s$, $4r$ nur $r$ – die Variablenteile sind verschieden.",
      [
        wk("Idee", "Man darf nur gleichartige Glieder zusammenfassen. Gleichartig heißt: derselbe Variablenteil, also dieselben Variablen mit denselben Hochzahlen. Die Zahl davor spielt dabei keine Rolle."),
        wk("Variablenteile ansehen", "Ich schaue bei beiden Gliedern nur auf die Variablen.", ["3rs hat den Variablenteil rs", "4r hat den Variablenteil r"]),
        wk("Vergleichen", "rs und r sind verschieden: Im ersten Glied kommt noch die Variable s vor. Mit rs ist r · s gemeint, nicht r allein.", ["rs ≠ r"]),
        wk("Ergebnis", "3rs + 4r lässt sich nicht zusammenfassen, weil rs und r nicht gleichartig sind."),
      ]), hintRetry: "In $rs$ stecken die Buchstaben $r$ und $s$, in $4r$ nur $r$. Die Variablenteile müssen gleich sein." });
  }
  return { steps };
}
const isIntQ = (q: { n: number; d: number }) => q.d === 1;
const vkey = (m: Mn) => varText(m);

// termadd-potenzen -----------------------------------------------------------------

function termaddPotenzen(level: Level, rng: Rng): Draft {
  interface Item { shown: string; value: Pl; mistakes: TermMistake[] }
  const make = (): Item => retry(() => {
    if (level === 1) {
      const v = pick(rng, ["x", "a", "y", "b", "z"]);
      const list = shuffle(rng, [mn(nz(rng, 1, 7), v + "2"), mn(nz(rng, -6, 6), v + "2"), mn(nz(rng, -8, 9), v), ...(coin(rng) ? [mn(nz(rng, -9, 9))] : [mn(nz(rng, -8, 9), v)])]);
      if (list[0].c.n < 0) return null;
      const res = plCollect(list);
      if (res.length < 2) return null;
      const sq = list.filter((t) => deg(t) === 2);
      const lin = list.filter((t) => deg(t) === 1);
      const sqC = sq.reduce((s, t) => s + t.c.n, 0), linC = lin.reduce((s, t) => s + t.c.n, 0);
      const cst = list.filter((t) => deg(t) === 0).reduce((s, t) => s + t.c.n, 0);
      return { shown: plText(list), value: list, mistakes: [
        { term: plTip([mn(sqC + linC, v + "3"), mn(cst)]), message: `${v}² und ${v} sind nicht gleichartig – ${v}² + ${v} ist nicht ${v}³.` },
        { term: plTip([mn(sqC, v + "4"), mn(linC, v), mn(cst)]), message: `Beim Addieren bleibt die Hochzahl gleich: ${v}² + ${v}² = 2${v}².` },
        { term: plTip([mn(sqC + linC, v + "2"), mn(cst)]), message: `${v} und ${v}² sind nicht gleichartig.` },
      ] };
    }
    if (level === 2) {
      const [a, b] = pick(rng, PAIRS);
      // leichterer Einstieg: vier Glieder mit zwei Sorten (a², ab, b²), sonst fünf Glieder mit drei Sorten
      const easy = coin(rng, 0.4);
      const kinds = shuffle(rng, easy ? [a + "2", b + "2", a + b] : [a + "2", b + "2", a + b, a + "2" + b, a + b + "2"]).slice(0, 3);
      const list = shuffle(rng, [mn(nz(rng, 1, 8), kinds[0]), mn(nz(rng, -7, 7), kinds[0]), mn(nz(rng, -8, 8), kinds[1]), mn(nz(rng, -8, 8), kinds[1]), ...(easy ? [] : [mn(nz(rng, -8, 8), kinds[2])])]);
      if (list[0].c.n < 0) return null;
      const res = plCollect(list);
      if (res.length < 2) return null;
      const hasSwap = kinds.includes(a + "2" + b) && kinds.includes(a + b + "2");
      return { shown: plText(list), value: list, mistakes: [
        ...(hasSwap ? [{ term: plTip(list.map((t) => (vkey(t) === varText(mn(1, a + b + "2")) ? mn(t.c, a + "2" + b) : t))), message: `${a}²${b} und ${a}${b}² sind nicht gleichartig – die Hochzahl steht bei verschiedenen Variablen.` }] : []),
        { term: plTip(list.map((t) => mn(t.c, varText(t).replace(/²/g, "")))), message: "Die Hochzahlen gehören zum Glied – sie bleiben beim Zusammenfassen stehen." },
      ] };
    }
    // Stufe 3: Produkte, die erst als Potenz geschrieben werden
    const v = pick(rng, ["x", "a", "y", "b"]);
    const k1 = randInt(rng, 2, 6), k2 = nz(rng, -8, 8), k3 = nz(rng, -7, 7), k4 = nz(rng, -5, 5);
    if (k3 === k4) return null;
    const prod = pick(rng, [
      { show: `${v} · ${v}`, val: mn(1, v + "2"), wrong: mn(2, v), msg: `${v} · ${v} = ${v}², nicht 2${v}.` },
      { show: `${k1}${v} · ${v}`, val: mn(k1, v + "2"), wrong: mn(k1, v), msg: `${k1}${v} · ${v} = ${k1}${v}² – das zweite ${v} darf nicht verschwinden.` },
      { show: `${v} · ${k1}${v}`, val: mn(k1, v + "2"), wrong: mn(k1 + 1, v), msg: `${v} · ${k1}${v} ist ein Produkt: ${k1}${v}².` },
    ]);
    const rest = shuffle(rng, [
      { show: mnText(mn(k2, v + "2"), false), val: mn(k2, v + "2") },
      { show: mnText(mn(k3, v), false), val: mn(k3, v) },
      coin(rng) ? { show: ` − ${v} · ${v} · ${v}`, val: mn(-1, v + "3") } : { show: mnText(mn(k4, v), false), val: mn(k4, v) },
    ]);
    const shown = prod.show + rest.map((p) => p.show).join("");
    const value = [prod.val, ...rest.map((p) => p.val)];
    if (plCollect(value).length < 2) return null;
    const sqC = value.filter((t) => deg(t) === 2).reduce((s, t) => s + t.c.n, 0);
    return { shown, value, mistakes: [
      { term: [prod.wrong, ...rest.map((p) => p.val)], message: prod.msg },
      { term: plTip([mn(sqC, v + "4"), ...value.filter((t) => deg(t) !== 2)]), message: "Beim Addieren bleibt die Hochzahl gleich." },
    ] };
  });
  const items = retry(() => { const list = [make(), make()]; return list[0].shown !== list[1].shown ? list : null; });
  const vars = plVars(...items.map((it) => it.value));
  const steps = [st(level === 3 ? "Schreibe Produkte als Potenz und fasse zusammen." : "Fasse zusammen.",
    items.map((it) => tx(`$${dispTex(it.shown)}$ = `, tgap(plSort(plCollect(it.value)), vars, { form: "combined", powers: true, width: 12, mistakes: it.mistakes }))),
    level === 3 ? `Schreibe in ${items[0].shown} zuerst jedes Produkt als Potenz. Welche Glieder sind dann gleichartig?` : `In ${items[0].shown}: Welche Glieder haben gleiche Variable und gleiche Hochzahl?`,
    items.map((it) => `${it.shown} = ${groupedText(it.value)}`).join("; "),
    [wl("Sorten bilden", level === 3 ? "Jedes Produkt schreibe ich als Potenz. Dann ordne ich nach Hochzahlen." : "Ich ordne nach Variablenteil (Variable und Hochzahl)."), wl("Zusammenfassen", items.map((it) => groupedText(it.value)).join("; "))])];
  const pair = (() => {
    for (let i = 0; i < items[0].value.length; i++) {
      for (let j = i + 1; j < items[0].value.length; j++) {
        if (vkey(items[0].value[i]) !== vkey(items[0].value[j])) continue;
        const sum = plCollect([items[0].value[i], items[0].value[j]]);
        if (sum.length) return { a: items[0].value[i], b: items[0].value[j], sum };
      }
    }
    return null;
  })();
  if (pair) steps[0].hintRetry = `In ${items[0].shown}: Fasse die Glieder mit ${varText(pair.a)} zusammen: ${plText([pair.a, pair.b])} = ${plText(pair.sum)}.`;
  if (level === 2) {
    steps.push({ ...st("Stimmt $3x^2 + 2x = 5x^3$?", [single(rng, "Nein: $x^2$ und $x$ sind nicht gleichartig.", [
      { text: "Ja: $3 + 2 = 5$, und die Hochzahlen werden addiert.", msg: "Beim Addieren bleibt die Hochzahl gleich: $x^2$ und $x$ sind nicht gleichartig." },
      { text: "Ja, denn $2 + 1 = 3$.", msg: "So entsteht keine Potenz: $x^2$ und $x$ lassen sich nicht zusammenfassen." },
    ])], "Welche Hochzahl hat in $3x^2 + 2x$ der erste Teil, welche der zweite?", "$x^2$ und $x$ sind nicht gleichartig – $3x^2 + 2x$ lässt sich nicht weiter zusammenfassen.",
      [
        wk("Idee", "Beim Zusammenfassen addiere ich nur die Zahlen vor gleichartigen Gliedern. Die Variable mit ihrer Hochzahl bleibt dabei unverändert stehen."),
        wk("Gleichartig?", "Ich vergleiche die Variablenteile: x² und x haben verschiedene Hochzahlen, sind also nicht gleichartig.", ["3x² hat den Variablenteil x²", "2x hat den Variablenteil x", "x² ≠ x"]),
        wk("Probe mit einer Zahl", "Ich setze x = 2 ein. Wenn die Gleichung stimmt, müsste auf beiden Seiten dasselbe herauskommen.", ["3 · 2² + 2 · 2 = 3 · 4 + 4 = 16", "5 · 2³ = 5 · 8 = 40", "16 ≠ 40"]),
        wk("Ergebnis", "Nein, die Gleichung stimmt nicht. 3x² + 2x lässt sich nicht weiter zusammenfassen."),
      ]), hintRetry: "Setze x = 2 ein: 3 · 2² + 2 · 2 = 16. Rechne auch 5 · 2³." });
  }
  return { steps };
}

// termadd-klammern -----------------------------------------------------------------

function termaddKlammern(level: Level, rng: Rng): Draft {
  interface Item { shown: string; value: Pl; mistakes: TermMistake[]; expl: string }
  const make = (): Item => retry(() => {
    const [a, b] = pick(rng, PAIRS);
    if (level <= 2) {
      const A = mn(randInt(rng, 2, 9), pick(rng, [a, b]));
      const B = mn(randInt(rng, 1, 8), pick(rng, [a, b])), C = mn(nz(rng, -8, 8), pick(rng, [a, b, ""]));
      if (vkey(B) === vkey(C)) return null;
      const inner = coin(rng) ? [B, C] : [C.c.n > 0 ? C : null, B].filter(Boolean) as Mn[];
      if (inner.length < 2) return null;
      const minus = level === 2;
      const front = coin(rng, 0.75);
      const shown = front ? `${mnText(A)} ${minus ? "−" : "+"} (${plText(inner)})` : `(${plText(inner)}) ${minus ? "−" : "+"} ${mnText(A)}`;
      if (!front && minus) return null;
      const value = front ? [A, ...(minus ? plNeg(inner) : inner)] : [...inner, A];
      const res = plCollect(value);
      if (res.length < 2 || res.length === value.length) return null;
      const mistakes: TermMistake[] = minus
        ? [
          { term: [A, mnNeg(inner[0]), inner[1]], message: "Beim Auflösen einer Minusklammer kehrt sich das Vorzeichen JEDES Glieds um." },
          { term: [A, ...inner], message: "Vor der Klammer steht ein Minus: Alle Vorzeichen in der Klammer kehren sich um." },
        ]
        : [{ term: [A, ...inner.slice(0, 1)], message: "Alle Glieder aus der Klammer gehören dazu." }];
      const open = plText(value);
      return { shown, value, mistakes, expl: `${shown} = ${open} = ${plText(plSort(res))}` };
    }
    // Stufe 3: zwei Klammern, auch Potenzen
    const pow = coin(rng);
    const [k1, k2] = pow ? [a + "2", a] : [a, b];
    const P = [mn(randInt(rng, 1, 6), k1), mn(nz(rng, -6, 6), k2)];
    const Qp = [mn(randInt(rng, 1, 6), k1), mn(nz(rng, -6, 6), k2)];
    const signFirst = coin(rng, 0.3) ? "−" : "";
    const value = [...(signFirst ? plNeg(P) : P), ...plNeg(Qp)];
    const res = plCollect(value);
    if (res.length < 1 || eqPl(P, Qp)) return null;
    const shown = `${signFirst}(${plText(P)}) − (${plText(Qp)})`;
    return { shown, value, mistakes: [
      { term: [...(signFirst ? plNeg(P) : P), mnNeg(Qp[0]), Qp[1]], message: "Die Minusklammer: Das Vorzeichen jedes Glieds kehrt sich um – auch beim zweiten." },
      { term: [...(signFirst ? plNeg(P) : P), ...Qp], message: "Vor der zweiten Klammer steht ein Minus." },
      ...(pow ? [{ term: plTip(plCollect(value).map((t) => mn(t.c, varText(t).replace("²", "")))), message: `${a}² und ${a} sind nicht gleichartig.` }] : []),
    ], expl: `${shown} = ${plText(value)} = ${plText(plSort(res))}` };
  });
  const items = retry(() => { const list = [make(), make()]; return list[0].shown !== list[1].shown ? list : null; });
  const vars = plVars(...items.map((it) => it.value));
  const steps = [st("Löse die Klammern auf und fasse zusammen.",
    items.map((it) => tx(`$${dispTex(it.shown)}$ = `, tgap(plSort(plCollect(it.value)), vars, { form: "combined", width: 11, mistakes: it.mistakes }))),
    level === 1 ? `In ${items[0].shown}: Welche Vorzeichen in der Klammer bleiben unverändert?` : `Prüfe in ${items[0].shown} das Zeichen vor der Klammer: Was passiert mit den Vorzeichen darin?`,
    items.map((it) => it.expl).join("; "),
    [wl("Klammern auflösen", level === 1 ? "Plusklammer: Klammer weglassen, Vorzeichen bleiben." : "Minusklammer: Klammer und Minus weglassen, jedes Vorzeichen in der Klammer umkehren."), wl("Zusammenfassen", items.map((it) => it.expl).join("; "))])];
  steps[0].hintRetry = level === 1
    ? `In ${items[0].shown}: Die Klammer fällt weg, also ${plText(items[0].value)}. Was fasst du zusammen?`
    : level === 2
      ? `In ${items[0].shown}: Klammer weg, Vorzeichen umkehren, also ${plText(items[0].value)}. Was fasst du zusammen?`
      : `In ${items[0].shown}: Klammern weg, Vorzeichen umkehren, also ${plText(items[0].value)}. Was fasst du zusammen?`;
  if (level === 2) {
    steps.push({ ...st("Warum wird in $8 - (3 + 2b)$ aus $+2b$ ein $-2b$?", [single(rng, "Weil vor der Klammer ein Minus steht: Beim Auflösen kehrt sich jedes Vorzeichen in der Klammer um.", [
      { text: "Weil $2b$ negativ ist.", msg: "Aus $+2b$ wird erst durch das Minus vor der Klammer ein $-2b$." },
      { text: "Weil nur das erste Glied der Klammer sein Vorzeichen wechselt.", msg: "Das Minus vor der Klammer gilt für jedes Glied in der Klammer." },
    ])], "Was macht das Minus vor der Klammer in $8 - (3 + 2b)$ mit den Vorzeichen von $3$ und $2b$?", "Minusklammer: $8 - (3 + 2b) = 8 - 3 - 2b = 5 - 2b$.",
      [
        wk("Was steht vor der Klammer?", "Vor der Klammer steht ein Minus. Ich ziehe also die ganze Klammer ab, nicht nur das erste Glied.", ["8 − (3 + 2b)"]),
        wk("Klammer abziehen", "Wer 3 + 2b abzieht, zieht erst 3 ab und dann auch 2b. Beide Glieder bekommen ein Minus.", ["8 − 3 − 2b"]),
        wk("Warum ein Vorzeichenwechsel?", "Das Minus vor der Klammer dreht jedes Vorzeichen in der Klammer um: aus + wird −, aus − wird +. Aus +2b wird so −2b.", ["+3 → −3", "+2b → −2b"]),
        wk("Zusammenfassen", "Jetzt kann ich die Zahlen zusammenfassen.", ["8 − 3 − 2b = 5 − 2b"]),
        wk("Ergebnis", "Aus +2b wird −2b, weil vor der Klammer ein Minus steht und es für jedes Glied in der Klammer gilt."),
      ]), hintRetry: "In 8 − (3 + 2b) ziehst du zuerst die 3 ab: 8 − 3 = 5. Was passiert dann mit dem Plus vor 2b?" });
  }
  return { steps };
}
const eqPl = (p: Pl, q: Pl) => plTip(p) === plTip(q);

// termadd-laengen ------------------------------------------------------------------

const STICKS = [
  { v: "a", color: "accent" as const, vis: 4 },
  { v: "b", color: "coral" as const, vis: 2 },
  { v: "c", color: undefined, vis: 3 },
];
const STICK_CTX = [
  { ctx: "leisten", text: "Holzleisten werden aneinandergelegt.", unit: "cm", len: { a: [40, 45, 50, 60], b: [10, 15, 20], c: [25, 30, 35] } },
  { ctx: "rohre", text: "Ein Klempner verbindet Rohrstücke.", unit: "cm", len: { a: [50, 60, 80], b: [15, 20, 25], c: [30, 35, 40] } },
  { ctx: "zaun", text: "Für einen Zaun werden Latten aneinandergelegt.", unit: "cm", len: { a: [90, 100, 120], b: [30, 40, 50], c: [60, 70, 80] } },
  { ctx: "strohhalme", text: "Beim Basteln werden Strohhalmstücke aneinandergelegt.", unit: "cm", len: { a: [12, 14, 16], b: [4, 5, 6], c: [8, 9, 10] } },
  { ctx: "regal", text: "Ein Regal wird aus Metallstangen zusammengesteckt.", unit: "cm", len: { a: [80, 90, 100], b: [20, 25, 30], c: [40, 45, 50] } },
  { ctx: "bahn", text: "Aus Schienen wird eine Spielzeugbahn gebaut.", unit: "cm", len: { a: [18, 20, 24], b: [6, 8], c: [10, 12, 15] } },
  { ctx: "kabel", text: "Kabelstücke werden zu einer Lichterkette verbunden.", unit: "cm", len: { a: [70, 75, 80], b: [20, 25], c: [40, 50] } },
];

/** Stäbe als Linie oder Rahmen; liefert Zeichenelemente und die Anzahl je Sorte */
function stickFigure(rng: Rng, sorts: number, frame: boolean, x0: number, y0: number): { items: FigureItem[]; counts: number[]; w: number; h: number } {
  const counts = [0, 0, 0];
  const items: FigureItem[] = [];
  const seg = (from: [number, number], to: [number, number], s: number) => {
    counts[s]++;
    const st0 = STICKS[s];
    items.push({ k: "segment", from, to, label: st0.v, ...(st0.color ? { color: st0.color } : {}) });
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const len = Math.hypot(dx, dy);
    const [nx, ny] = [(-dy / len) * 0.35, (dx / len) * 0.35];
    for (const p of [from, to]) items.push({ k: "segment", from: [p[0] - nx, p[1] - ny], to: [p[0] + nx, p[1] + ny], color: "muted" });
  };
  if (!frame) {
    const n = randInt(rng, 4, 6);
    const seq = retry(() => { const s = Array.from({ length: n }, () => randInt(rng, 0, sorts - 1)); return new Set(s).size === sorts ? s : null; });
    let x = x0;
    for (const s of seq) { seg([x, y0], [x + STICKS[s].vis, y0], s); x += STICKS[s].vis; }
    return { items, counts, w: x - x0, h: 1 };
  }
  // Rahmen: oben und unten dieselben Stäbe (a, b), links und rechts Stäbe der Sorte c (bzw. b bei zwei Sorten)
  const horiz = retry(() => { const s = Array.from({ length: randInt(rng, 2, 3) }, () => randInt(rng, 0, 1)); return sorts === 2 || new Set(s).size >= 1 ? s : null; });
  const side = sorts === 3 ? 2 : 1;
  const nSide = randInt(rng, 1, 2);
  const W = horiz.reduce((s, i) => s + STICKS[i].vis, 0), H = nSide * STICKS[side].vis;
  let x = x0;
  for (const s of horiz) { seg([x, y0], [x + STICKS[s].vis, y0], s); x += STICKS[s].vis; }
  x = x0;
  for (const s of shuffle(rng, horiz)) { seg([x, y0 + H], [x + STICKS[s].vis, y0 + H], s); x += STICKS[s].vis; }
  for (let i = 0; i < nSide; i++) {
    const yA = y0 + i * STICKS[side].vis, yB = yA + STICKS[side].vis;
    seg([x0, yA], [x0, yB], side);
    seg([x0 + W, yA], [x0 + W, yB], side);
  }
  return { items, counts, w: W, h: H };
}

function termaddLaengen(level: Level, rng: Rng): Draft {
  const c = pick(rng, STICK_CTX);
  const len = { a: pick(rng, c.len.a), b: pick(rng, c.len.b), c: pick(rng, c.len.c) };
  const termOf = (counts: number[]): Pl => counts.map((n, i) => mn(n, STICKS[i].v)).filter((t) => t.c.n !== 0);
  const valueOf = (counts: number[]) => counts[0] * len.a + counts[1] * len.b + counts[2] * len.c;
  if (level <= 2) {
    const sorts = level === 1 ? 2 : 3;
    const f = retry(() => { const r = stickFigure(rng, sorts, level === 2 || coin(rng, 0.3), 1, 1.5); return r.counts.filter((n) => n > 0).length === sorts && r.w <= 20 ? r : null; });
    const vars = STICKS.slice(0, sorts).map((s) => s.v);
    const T = termOf(f.counts);
    const total = valueOf(f.counts);
    const given = vars.map((v) => `${v} = ${len[v as "a" | "b" | "c"]} ${c.unit}`).join(", ");
    const nStick = f.counts.reduce((s, n) => s + n, 0);
    return {
      context: c.ctx,
      intro: [tx(`${c.text} Stücke mit gleichem Buchstaben und gleicher Farbe sind gleich lang.`), fig(f.w + 2, f.h + 3, f.items)],
      steps: [
        { ...st("Gib einen Term für die Gesamtlänge an. Fasse zusammen.", [tx("Gesamtlänge: ", tgap(T, vars, { form: "combined", width: 10, mistakes: [
          { term: `${nStick}${vars[0]}`, message: "Die Stücke sind verschieden lang – zähle jede Sorte einzeln." },
          { term: plTip([mn(nStick, vars.join(""))]), message: "Verschiedene Sorten werden addiert, nicht zu einem Glied zusammengefasst." },
        ] }))],
        `Die Figur hat ${nStick} Stücke aus ${vars.length} Sorten. Wie viele Stücke sind es je Sorte?`, `Gesamtlänge = ${plText(T)}`,
        [wl("Zählen", STICKS.slice(0, sorts).map((s, i) => `${f.counts[i]}-mal ${s.v}`).join(", ")), wl("Term", `Gesamtlänge = ${plText(T)}`)]), hintRetry: `In der Figur: ${f.counts[0]}-mal ${vars[0]}. Zähle dann die anderen Sorten genauso.` },
        { ...st(`Berechne die Gesamtlänge für ${given}.`, [tx("Gesamtlänge = ", ng(total, { width: 4, mistakes: [
          mk(nStick * len.a, "Setze für jede Sorte ihre eigene Länge ein."),
          mk(vars.reduce((s, v) => s + len[v as "a" | "b" | "c"], 0), "Multipliziere jede Länge mit der Anzahl der Stücke."),
        ] }), ` ${c.unit}`)],
        `Setze ${given} ein. Welches Produkt deines Terms rechnest du zuerst?`, `$${T.map((t) => `${t.c.n} \\cdot ${len[varText(t) as "a" | "b" | "c"]}\\,\\text{${c.unit}}`).join(" + ")} = ${total}\\,\\text{${c.unit}}$`,
        [
          wk("Einsetzen", `In meinem Term ${plText(T)} ersetze ich jeden Buchstaben durch seine Länge. Die Zahl davor sagt, wie oft das Stück vorkommt, also wird multipliziert.`, [`Gesamtlänge = ${T.map((t) => `${t.c.n} · ${len[varText(t) as "a" | "b" | "c"]}`).join(" + ")}`]),
          wk("Punkt vor Strich", `Zuerst rechne ich jedes Produkt aus.`, T.map((t) => `${t.c.n} · ${len[varText(t) as "a" | "b" | "c"]} = ${t.c.n * len[varText(t) as "a" | "b" | "c"]}`)),
          wk("Addieren", `Dann addiere ich die Teillängen.`, [`${T.map((t) => t.c.n * len[varText(t) as "a" | "b" | "c"]).join(" + ")} = ${total}`]),
          wk("Ergebnis", `Die Gesamtlänge ist ${total} ${c.unit}.`),
        ]), hintRetry: `Setze ${given} ein. Beginne mit dem Produkt ${T[0].c.n} · ${len[varText(T[0]) as "a" | "b" | "c"]} = ${T[0].c.n * len[varText(T[0]) as "a" | "b" | "c"]}.` },
      ],
    };
  }
  // Stufe 3: zwei Figuren vergleichen – Ergebnis (länger, kürzer, gleich) gleich verteilt, keine Figur in jeder Sorte größer
  const build = (target: number) => retry(() => {
    const a0 = stickFigure(rng, 3, false, 1, 1.5);
    const b0 = stickFigure(rng, 3, true, 1, 1.5);
    if (!a0.counts.every((n) => n > 0) || a0.w > 20 || b0.w > 14 || !b0.counts.every((n) => n > 0)) return null;
    const more = a0.counts.some((n, i) => n > b0.counts[i]), less = a0.counts.some((n, i) => n < b0.counts[i]);
    if (!more || !less) return null;
    const l = { a: pick(rng, c.len.a), b: pick(rng, c.len.b), c: pick(rng, c.len.c) };
    const va = a0.counts[0] * l.a + a0.counts[1] * l.b + a0.counts[2] * l.c;
    const vb = b0.counts[0] * l.a + b0.counts[1] * l.b + b0.counts[2] * l.c;
    const got = va > vb ? 0 : va < vb ? 1 : 2;
    return got === target ? { fa: a0, fb: b0, lenX: l, target } : null;
  });
  let built: ReturnType<typeof build>;
  try { built = build(coin(rng, 0.2) ? 2 : randInt(rng, 0, 1)); } catch { built = build(randInt(rng, 0, 1)); }
  const { fa, fb, lenX, target } = built;
  Object.assign(len, lenX);
  const TA = termOf(fa.counts), TB = termOf(fb.counts);
  const vA = valueOf(fa.counts), vB = valueOf(fb.counts);
  const cmpIdx = target;
  const vars = ["a", "b", "c"];
  const given = vars.map((v) => `${v} = ${len[v as "a" | "b" | "c"]} ${c.unit}`).join(", ");
  return {
    context: c.ctx,
    intro: [tx(`${c.text} Stücke mit gleichem Buchstaben und gleicher Farbe sind gleich lang.`), tx("Figur A:"), fig(fa.w + 2, 3, fa.items), tx("Figur B:"), fig(fb.w + 2, fb.h + 3, fb.items)],
    steps: [
      { ...st("Gib für beide Figuren einen Term für die Gesamtlänge an. Fasse zusammen.", [
        tx("Figur A: ", tgap(TA, vars, { form: "combined", width: 10, mistakes: [{ term: `${fa.counts.reduce((x, y) => x + y, 0)}a`, message: "Die Stücke sind verschieden lang – zähle jede Sorte einzeln." }, { term: [mn(fa.counts.reduce((x, y) => x + y, 0), "abc")], message: "Verschiedene Sorten werden addiert, nicht zu einem Glied zusammengefasst." }] })),
        tx("Figur B: ", tgap(TB, vars, { form: "combined", width: 10, mistakes: [{ term: `${fb.counts.reduce((x, y) => x + y, 0)}a`, message: "Die Stücke sind verschieden lang – zähle jede Sorte einzeln." }, { term: [mn(fb.counts.reduce((x, y) => x + y, 0), "abc")], message: "Verschiedene Sorten werden addiert, nicht zu einem Glied zusammengefasst." }] })),
      ], `Figur A hat ${fa.counts.reduce((x, y) => x + y, 0)} Stücke, Figur B ${fb.counts.reduce((x, y) => x + y, 0)}. Welche Sorte kommt wo wie oft vor?`, `A: ${plText(TA)}; B: ${plText(TB)}`,
      [
        wk("Figur A zählen", "Ich gehe alle Stücke der Figur durch und zähle jede Sorte für sich. Gleiche Buchstaben und gleiche Farbe bedeuten gleich lange Stücke.", fa.counts.map((n, i) => `${n}-mal ${STICKS[i].v}`)),
        wk("Figur A als Term", "Verschiedene Sorten sind verschieden lang, deshalb addiere ich die Sorten, statt sie zusammenzufassen.", [`Figur A: ${plText(TA)}`]),
        wk("Figur B zählen", "Bei Figur B zähle ich ebenso alle Stücke, auch oben, unten und an den Seiten des Rahmens.", fb.counts.map((n, i) => `${n}-mal ${STICKS[i].v}`)),
        wk("Figur B als Term", "Wieder jede Sorte einzeln.", [`Figur B: ${plText(TB)}`]),
      ]), hintRetry: `Figur A: ${fa.counts[0]}-mal a. Zähle dann b und c bei A und ebenso bei B.` },
      { ...st(`Setze ${given} ein und vergleiche.`, [
        tx("Figur A: ", ng(vA, { width: 4 }), ` ${c.unit}`),
        tx("Figur B: ", ng(vB, { width: 4 }), ` ${c.unit}`),
        tx("Figur A ist ", sel(["länger als", "kürzer als", "genauso lang wie"], cmpIdx, [0, 1, 2].filter((o) => o !== cmpIdx).map((o) => ({ option: o, message: "Vergleiche deine beiden Ergebnisse noch einmal." }))), " Figur B."),
      ], `${given}: Rechne erst für Figur A, dann für Figur B. Welche Zahl ist größer?`,
      `A: $${TA.map((t) => `${t.c.n} \\cdot ${len[varText(t) as "a" | "b" | "c"]}\\,\\text{${c.unit}}`).join(" + ")} = ${vA}\\,\\text{${c.unit}}$; B: $${TB.map((t) => `${t.c.n} \\cdot ${len[varText(t) as "a" | "b" | "c"]}\\,\\text{${c.unit}}`).join(" + ")} = ${vB}\\,\\text{${c.unit}}$`,
      [
        wk("Einsetzen", `Ich ersetze jeden Buchstaben durch seine Länge (${given}). Die Zahl davor sagt, wie oft das Stück vorkommt.`),
        wk("Figur A", `Zuerst die Produkte, dann die Summe (Punkt vor Strich).`, [
          `${TA.map((t) => `${t.c.n} · ${len[varText(t) as "a" | "b" | "c"]}`).join(" + ")}`,
          `${TA.map((t) => t.c.n * len[varText(t) as "a" | "b" | "c"]).join(" + ")} = ${vA}`,
        ]),
        wk("Figur B", `Genauso für Figur B.`, [
          `${TB.map((t) => `${t.c.n} · ${len[varText(t) as "a" | "b" | "c"]}`).join(" + ")}`,
          `${TB.map((t) => t.c.n * len[varText(t) as "a" | "b" | "c"]).join(" + ")} = ${vB}`,
        ]),
        wk("Vergleichen", `Ich vergleiche die beiden Längen.`, [`${vA} ${c.unit} ${vA > vB ? ">" : vA < vB ? "<" : "="} ${vB} ${c.unit}`]),
        wk("Ergebnis", `Figur A ist ${vA > vB ? "länger als" : vA < vB ? "kürzer als" : "genauso lang wie"} Figur B (${vA} ${c.unit} und ${vB} ${c.unit}).`),
      ]), hintRetry: `Figur A: ${TA[0].c.n} · ${len[varText(TA[0]) as "a" | "b" | "c"]} = ${TA[0].c.n * len[varText(TA[0]) as "a" | "b" | "c"]}. Rechne dann Figur B genauso und vergleiche.` },
    ],
  };
}

// termadd-fehler -------------------------------------------------------------------

interface FehlerCase { lhs: string; lhsTex?: string; rhs: string; rhsTex?: string; right: Pl; parts?: Pl; factors?: Mn[]; wrongRhs: Pl | null; why: string; vars: string[]; powers?: boolean; more?: TermMistake[] }

function fehlerDraft(rng: Rng, c: FehlerCase, rule: string, hint: string, ask = "Schreibe das richtige Ergebnis.", hintFix = rule): Draft {
  const name = pick(rng, NAMES8);
  const isRight = c.wrongRhs === null;
  const judge = single(rng, isRight ? "Richtig" : "Falsch", [{
    text: isRight ? "Falsch" : "Richtig",
    msg: isRight ? "Rechne selbst nach – das Ergebnis stimmt." : "Rechne selbst nach und vergleiche.",
  }]);
  const rightText = plText(plSort(c.right));
  const steps: Step[] = [st(`Stimmt die Rechnung?`, [judge], hint, isRight ? `Die Rechnung stimmt: ${c.lhs} = ${plText(c.right)}.` : `Falsch. ${c.why}`,
    [
      wk("Selbst rechnen", `Ich rechne die Aufgabe selbst richtig aus: ${rule}`, [`${c.lhs} = ${rightText}`]),
      wk("Vergleichen", isRight ? `Mein Ergebnis und das Ergebnis aus der Aufgabe sind gleich.` : `Aus der Aufgabe kam ${c.rhs}, ich bekomme ${rightText}. Die beiden Ergebnisse sind verschieden.`, [isRight ? `${rightText} = ${c.rhs}` : `${rightText} ≠ ${c.rhs}`]),
      ...(isRight ? [] : [wk("Fehler finden", c.why)]),
      wk("Ergebnis", isRight ? `Die Rechnung ist richtig.` : `Die Rechnung ist falsch.`),
    ])];
  // Korrekturschritt immer mit, aber nur nach „Falsch“ (showIf) – sonst verrät die Schrittzahl das Urteil
  const falsch = judge.t === "choice" ? judge.options.indexOf("Falsch") : -1;
  steps.push({ ...st(ask, [tx(`${c.lhs} = `, tgap(plSort(c.right), c.vars, { form: "combined", powers: c.powers, width: 11, mistakes: [
    ...(isRight ? [] : [{ term: c.wrongRhs!, message: "Das ist das falsche Ergebnis aus der Aufgabe." }]),
    ...(c.more ?? []),
  ] }))], hintFix, `${c.lhs} = ${plText(plSort(c.right))}`,
  [wl("Fehler finden", isRight ? "Die Rechnung stimmt." : c.why), wl("Richtig rechnen", `${c.lhs} = ${plText(plSort(c.right))}`)]), showIf: { step: 0, equals: [falsch] } });
  return { intro: [tx(`${name} rechnet: $${c.lhsTex ?? dispTex(c.lhs)}$ = $${c.rhsTex ?? dispTex(c.rhs)}$`)], steps };
}

function termaddFehler(level: Level, rng: Rng): Draft {
  const [a, b] = pick(rng, PAIRS);
  const k = randInt(rng, 2, 9), m = randInt(rng, 2, 9), n = randInt(rng, 2, 6);
  const correct = coin(rng, 0.4);
  const make = (lhs: Pl | string, wrong: Pl | null, why: string, value: Pl, extra: Partial<FehlerCase> = {}): FehlerCase => {
    const rhsP = wrong ?? plSort(plCollect(value));
    return {
      lhs: typeof lhs === "string" ? lhs : plText(lhs), lhsTex: typeof lhs === "string" ? undefined : plTex(lhs),
      rhs: plText(rhsP), rhsTex: plTex(rhsP), right: plCollect(value), parts: value, wrongRhs: wrong, why, vars: [a, b], ...extra,
    };
  };
  let c: FehlerCase;
  if (level === 1) {
    const cases = correct ? [
      () => { const p = [mn(k, a), mn(m, a)]; return make(p, null, "", p); },
      () => { const p = [mn(k, a), mn(m, b), mn(n, a)]; return make(p, null, "", p); },
      () => { const p = [mn(k, a + b), mn(m, a + b)]; return make(p, null, "", p); },
    ] : [
      () => { const p = [mn(k, a), mn(m, b)]; return make(p, [mn(k + m, a + b)], `${a} und ${b} sind nicht gleichartig – ${plText(p)} lässt sich nicht zusammenfassen.`, p, { more: [{ term: [mn(k + m, a)], message: `${b} ist nicht gleichartig zu ${a}.` }, { term: [mn(k * m, a + b)], message: "Addieren ist kein Multiplizieren – und hier lässt sich gar nichts zusammenfassen." }] }); },
      () => { const p = [mn(k, a), mn(m)]; return make(p, [mn(k + m, a)], `${m} hat keine Variable – ${plText(p)} lässt sich nicht zusammenfassen.`, p, { more: [{ term: [mn(k + m)], message: `Die Variable ${a} darf nicht verschwinden.` }] }); },
      () => { const p = [mn(k, a), mn(m, a + b)]; return make(p, [mn(k + m, a + b)], `${a} und ${a}${b} sind nicht gleichartig.`, p, { more: [{ term: [mn(k + m, a)], message: `${a}${b} ist nicht gleichartig zu ${a}.` }, { term: [mn(k * m, a + "2" + b)], message: "Das ist eine Summe, kein Produkt." }] }); },
      () => { const p = [mn(k, a), mn(m, b), mn(n, a)]; return make(p, [mn(k + m + n, a + b)], `Nur die Glieder mit ${a} sind gleichartig.`, p, { more: [{ term: [mn(k + n, a)], message: `Vergiss ${kv(m, b)} nicht – es bleibt stehen.` }, { term: [mn(k + m + n, a)], message: `${b} ist nicht gleichartig zu ${a}.` }] }); },
    ];
    c = pick(rng, cases)();
    const d = fehlerDraft(rng, c, "Nur gleichartige Glieder (gleiche Variablen) lassen sich zusammenfassen.", `Sind in ${c.lhs} alle Glieder gleichartig?`, "Fasse richtig zusammen, so weit es geht.", `Welche Glieder in ${c.lhs} haben dieselbe Variable?`);
    d.steps[0].hintRetry = `In ${c.lhs}: Prüfe zuerst, welche Glieder dieselbe Variable haben. Nur diese lassen sich zusammenfassen.`;
    if (plCollect(c.right).length > 1) d.steps[1].hintRetry = `Fasse zuerst die Glieder mit ${varText(c.right[0])} zusammen: Sie ergeben ${mnText(c.right[0])}. Dann die übrigen Sorten.`;
    return d;
  }
  if (level === 2) {
    const v = a;
    const cases = correct ? [
      () => { const p = [mn(k, v + "2"), mn(m, v + "2")]; return make(p, null, "", p, { vars: [v], powers: true }); },
      () => { const p = [mn(k, v + "2"), mn(m, v), mn(-1, v + "2")]; return make(p, null, "", p, { vars: [v], powers: true }); },
    ] : [
      () => { const p = [mn(k, v + "2"), mn(m, v)]; return make(p, [mn(k + m, v + "3")], `${v}² und ${v} sind nicht gleichartig – man darf sie nicht zusammenfassen.`, p, { vars: [v], powers: true, more: [{ term: [mn(k + m, v + "2")], message: `${v} ist nicht gleichartig zu ${v}².` }, { term: [mn(k + m, v)], message: `${v}² ist nicht gleichartig zu ${v}.` }] }); },
      () => { const p = [mn(k, v + "2"), mn(m, v + "2")]; return make(p, [mn(k + m, v + "4")], `Beim Addieren bleibt die Hochzahl gleich.`, p, { vars: [v], powers: true, more: [{ term: [mn(k * m, v + "2")], message: "Die Zahlen werden addiert, nicht multipliziert." }, { term: [mn(k * m, v + "4")], message: "Das ist eine Summe: Zahlen addieren, die Hochzahl bleibt." }] }); },
      () => { const p = [mn(k + m, v + "3"), mn(-m, v + "3")]; return make(p, [mn(k)], `Beim Subtrahieren bleibt die Variable stehen.`, p, { vars: [v], powers: true, more: [{ term: [mn(k, v)], message: `Die Hochzahl bleibt: Es bleibt ${v}³.` }] }); },
      () => { const p = [mn(1, v + "2"), mn(1, v + "2")]; return make(p, [mn(1, v + "4")], `Zwei gleiche Glieder ergeben das Doppelte – die Hochzahl bleibt gleich.`, p, { vars: [v], powers: true, more: [{ term: [mn(2, v + "4")], message: "Die Hochzahl bleibt beim Addieren gleich." }] }); },
    ];
    c = pick(rng, cases)();
    const d = fehlerDraft(rng, c, "Beim Addieren und Subtrahieren ändert sich die Hochzahl nicht. Nur Glieder mit gleicher Hochzahl sind gleichartig.", `Prüfe die 2 Glieder in ${c.lhs}: Welche Hochzahlen stehen daran?`, "Fasse richtig zusammen, so weit es geht.", `In ${c.lhs}: Wie oft steht ${varText(c.right[0])}, was ergibt die Summe der Zahlen davor?`);
    const parts = c.parts ?? c.right;
    const sorts = [...new Set(parts.map(varText))];
    d.steps[0].hintRetry = sorts.length === 1
      ? (() => {
          const coefs = parts.map((t) => mnText({ c: t.c, e: {} }));
          return parts.some((t) => t.c.n < 0)
            ? `In ${c.lhs}: Beide Glieder haben ${sorts[0]}. Rechne mit den Zahlen davor samt Vorzeichen: ${coefs.join(" und ")}.`
            : `In ${c.lhs}: Beide Glieder haben ${sorts[0]}. Addiere die Zahlen davor: ${coefs.join(" + ")}.`;
        })()
      : `In ${c.lhs}: ${sorts[0]} und ${sorts[1]} sind zwei verschiedene Sorten.`;
    if (plCollect(c.right).length > 1) d.steps[1].hintRetry = `Fasse zuerst die Glieder mit ${varText(c.right[0])} zusammen: Sie ergeben ${mnText(c.right[0])}. Dann die übrigen Sorten.`;
    return d;
  }
  // Stufe 3: Minusklammer
  const q = randInt(rng, 1, 6);
  const cases = correct ? [
    () => { const lhs = `${kv(k, a)} − (${kv(m, b)} − ${kv(n, a)})`; return make(lhs, null, "", [mn(k, a), mn(-m, b), mn(n, a)], { lhsTex: `${mnTex(mn(k, a))} - (${mnTex(mn(m, b))} - ${mnTex(mn(n, a))})` }); },
    () => { const lhs = `${kv(k + m, a)} − (${kv(m, a)} + ${kv(n, b)})`; return make(lhs, null, "", [mn(k + m, a), mn(-m, a), mn(-n, b)], { lhsTex: `${mnTex(mn(k + m, a))} - (${mnTex(mn(m, a))} + ${mnTex(mn(n, b))})` }); },
  ] : [
    () => { const lhs = `${kv(k, a)} − (${kv(m, b)} − ${kv(n, a)})`; const v = [mn(k, a), mn(-m, b), mn(n, a)]; return make(lhs, plCollect([mn(k, a), mn(-m, b), mn(-n, a)]), `Vor der Klammer steht ein Minus: Auch aus − ${kv(n, a)} wird + ${kv(n, a)}.`, v, { lhsTex: `${mnTex(mn(k, a))} - (${mnTex(mn(m, b))} - ${mnTex(mn(n, a))})`, more: [{ term: plCollect([mn(k, a), mn(m, b), mn(n, a)]), message: `Auch ${kv(m, b)} wechselt das Vorzeichen.` }, { term: plCollect([mn(k, a), mn(m, b), mn(-n, a)]), message: "Vor der Klammer steht ein Minus: Jedes Vorzeichen in der Klammer kehrt sich um." }] }); },
    () => { const lhs = `${kv(k + m, a)} − (${kv(m, a)} + ${kv(n, b)})`; const v = [mn(k + m, a), mn(-m, a), mn(-n, b)]; return make(lhs, plCollect([mn(k, a), mn(n, b)]), `Aus + ${kv(n, b)} in der Klammer wird − ${kv(n, b)}.`, v, { lhsTex: `${mnTex(mn(k + m, a))} - (${mnTex(mn(m, a))} + ${mnTex(mn(n, b))})`, more: [{ term: plCollect([mn(k + 2 * m, a), mn(-n, b)]), message: `Auch ${kv(m, a)} bekommt ein Minus.` }, { term: plCollect([mn(k + 2 * m, a), mn(n, b)]), message: "Vor der Klammer steht ein Minus: Jedes Vorzeichen in der Klammer kehrt sich um." }] }); },
    () => { const lhs = `(${kv(k, a)} + ${kv(m, b)}) − (${kv(n, a)} − ${kv(q, b)})`; const v = [mn(k, a), mn(m, b), mn(-n, a), mn(q, b)]; return make(lhs, plCollect([mn(k, a), mn(m, b), mn(-n, a), mn(-q, b)]), `Vor der zweiten Klammer steht ein Minus: Aus − ${kv(q, b)} wird + ${kv(q, b)}.`, v, { lhsTex: `(${mnTex(mn(k, a))} + ${mnTex(mn(m, b))}) - (${mnTex(mn(n, a))} - ${mnTex(mn(q, b))})`, more: [{ term: plCollect([mn(k, a), mn(m, b), mn(n, a), mn(-q, b)]), message: "Vor der zweiten Klammer steht ein Minus: Jedes Vorzeichen darin kehrt sich um." }] }); },
    () => { const lhs = `${kv(k, a + b)} − (${kv(m, a)} − ${kv(n, a + b)})`; const v = [mn(k, a + b), mn(-m, a), mn(n, a + b)]; return make(lhs, plCollect([mn(k, a + b), mn(-m, a), mn(-n, a + b)]), `Aus − ${kv(n, a + b)} in der Klammer wird + ${kv(n, a + b)}.`, v, { lhsTex: `${mnTex(mn(k, a + b))} - (${mnTex(mn(m, a))} - ${mnTex(mn(n, a + b))})`, more: [{ term: plCollect([mn(k, a + b), mn(m, a), mn(n, a + b)]), message: `Auch ${kv(m, a)} wechselt das Vorzeichen.` }] }); },
  ];
  c = pick(rng, cases)();
  const d = fehlerDraft(rng, c, "Steht vor der Klammer ein Minus, kehren sich ALLE Vorzeichen in der Klammer um.", `In ${c.lhs}: Welches Zeichen steht vor der Klammer?`, "Löse die Klammer richtig auf und fasse zusammen.", `Löse in ${c.lhs} die Klammer auf: Welche Vorzeichen ändern sich?`);
  d.steps[0].hintRetry = `In ${c.lhs}: Löse zuerst die Klammer auf. Ein Minus davor dreht jedes Vorzeichen darin um.`;
  if (plCollect(c.right).length > 1) d.steps[1].hintRetry = `Fasse zuerst die Glieder mit ${varText(c.right[0])} zusammen: Sie ergeben ${mnText(c.right[0])}. Dann die übrigen Sorten.`;
  return d;
}

// ===========================================================================
// 3.3 Terme vereinfachen – Multiplizieren

/** Produkt aus Gliedern als Anzeige: „−3 · 8x“, „4a · (−2b)“ */
const prodText = (fs: Mn[]) => fs.map((f, i) => fac(f, i === 0)).join(" · ");
/** Produkt als TeX */
const prodTex = (fs: Mn[]) => fs.map((f, i) => (f.c.n < 0 && i > 0 ? `\\left(${mnTex(f)}\\right)` : mnTex(f))).join(" \\cdot ");

interface MulItem { factors: Mn[]; mistakes: TermMistake[]; tex?: boolean; texStr?: string }

function mulDraft(items: MulItem[], instruction: string, hint: string, rule: string, extra: { fraction?: boolean } = {}): Draft {
  const vars = plVars(...items.map((it) => it.factors));
  return {
    steps: [st(instruction,
      items.map((it) => {
        const res = mnProd(it.factors);
        const left = `$${it.texStr ?? prodTex(it.factors)}$ = `;
        return tx(left, tgap([res], vars, { form: "combined", powers: true, maxTerms: 1, width: 7, mistakes: it.mistakes, ...(extra.fraction ? { fraction: true } : {}) }));
      }),
      hint,
      items.map((it) => `${it.tex ? `$${it.texStr ?? prodTex(it.factors)}$` : prodText(it.factors)} = ${it.tex ? `$${mnTex(mnProd(it.factors))}$` : mnText(mnProd(it.factors))}`).join("; "),
      [wl("Regel", rule), wl("Rechnen", items.map((it) => {
        const res = mnProd(it.factors);
        const nums = it.factors.map((f) => f.c);
        const numProd = nums.map((c) => mnText({ c, e: {} })).map((t, i) => (i > 0 && t.startsWith("−") ? `(${t})` : t)).join(" · ");
        if (it.tex) return `$${it.texStr ?? prodTex(it.factors)} = ${mnTex(res)}$`;
        if (nums.every((c) => c.n === 1 && c.d === 1)) return `Variablen: ${prodText(it.factors)} = ${mnText(res)}`;
        return `Zahlen: ${numProd} = ${mnText({ c: res.c, e: {} })}; Variablen: ${varText(res) || "–"} → ${mnText(res)}`;
      }).join("; "))])],
  };
}

function distinctItems(make: () => MulItem, n: number, rng: Rng): MulItem[] {
  void rng;
  return retry(() => {
    const list = Array.from({ length: n }, make);
    const keys = list.map((it) => prodText(it.factors));
    const results = list.map((it) => mnText(mnProd(it.factors)));
    return new Set(keys).size === n && new Set(results).size === n ? list : null;
  });
}

// termmul-zahl ---------------------------------------------------------------------

function termmulZahl(level: Level, rng: Rng): Draft {
  const [a, b] = pick(rng, PAIRS);
  const vparts = [a, b, a + b, a + "2", a + b + "2"].filter((v) => level === 3 || !v.includes("2") || coin(rng, 0.5));
  if (level <= 2) {
    const make = (): MulItem => {
      const k = level === 1 ? randInt(rng, 2, 9) : nz(rng, -9, 9);
      const m = level === 1 ? randInt(rng, 2, 9) : nz(rng, -9, 9);
      if (level === 2 && k > 0 && m > 0) return make();
      if (Math.abs(k) === 1 || Math.abs(m) === 1) return make();
      const v = pick(rng, vparts);
      const numFirst = coin(rng, 0.7);
      const factors = numFirst ? [mn(k), mn(m, v)] : [mn(m, v), mn(k)];
      const res = mnProd(factors);
      return { factors, mistakes: [
        { term: [mn(k + m, v)], message: "Die Zahlen werden multipliziert, nicht addiert." },
        { term: [mnNeg(res)], message: "Prüfe das Vorzeichen: Minus mal Minus ergibt Plus, Minus mal Plus ergibt Minus." },
        { term: `${k * m}+${varTipOf(v)}`, message: "Die Variable ist ein Faktor – sie bleibt im Produkt stehen." },
      ] };
    };
    const its = distinctItems(make, 3, rng);
    const d = mulDraft(its, "Vereinfache.", level === 1 ? `Bei ${prodText(its[0].factors)}: Welche Zahlen multiplizierst du, was schreibst du von der Variable dahinter?` : `Bei ${prodText(its[0].factors)}: Was ergibt die Zahl mal der Zahl, welches Vorzeichen bleibt?`, "Zahl mal Zahl, die Variablen bleiben stehen.");
    const f0 = its[0].factors;
    const res0 = mnProd(f0);
    const numProd0 = f0.map((f) => mnText({ c: f.c, e: {} })).map((t, i) => (i > 0 && t.startsWith("−") ? `(${t})` : t)).join(" · ");
    d.steps[0].hintRetry = `Bei ${prodText(f0)}: Rechne zuerst ${numProd0} = ${mnText({ c: res0.c, e: {} })}. Die Variablen bleiben als Faktor stehen.`;
    if (level === 2) {
      d.steps.push({ ...st("Vergleiche $3 \\cdot 4x$ und $3 + 4x$ für $x = 2$.", [single(rng, "$3 \\cdot 4x = 24$, aber $3 + 4x = 11$ – Multiplizieren und Addieren sind verschieden.", [
        { text: "Beide ergeben $11$.", msg: `Rechne $3 \\cdot 4x$ für $x = 2$: $3 \\cdot 8 = 24$.` },
        { text: "Beide ergeben $24$.", msg: `Rechne $3 + 4x$ für $x = 2$: $3 + 8 = 11$.` },
      ])], "Setze $x = 2$ ein: Was ergibt $3 \\cdot 4x$, was $3 + 4x$?", "$3 \\cdot 4x = 3 \\cdot 8 = 24$ und $3 + 4x = 3 + 8 = 11$ – die Terme sind nicht gleichwertig.",
        [
          wk("Zahl einsetzen", "Ich ersetze in beiden Termen x durch 2, damit ich beide Werte vergleichen kann.", ["x = 2"]),
          wk("Produkt", "In 3 · 4x sind 3 und 4x Faktoren. Erst 4x ausrechnen, dann mal 3 (Punkt vor Strich).", ["3 · 4x = 3 · (4 · 2)", "= 3 · 8 = 24"]),
          wk("Summe", "In 3 + 4x wird addiert. Erst 4x ausrechnen, dann 3 dazu.", ["3 + 4x = 3 + (4 · 2)", "= 3 + 8 = 11"]),
          wk("Vergleichen", "Die Werte sind verschieden. Multiplizieren und Addieren führen also zu verschiedenen Termen.", ["24 ≠ 11"]),
          wk("Ergebnis", "3 · 4x = 24, aber 3 + 4x = 11. Die Terme sind nicht gleichwertig."),
        ]), hintRetry: "Setze x = 2 ein: Rechne zuerst 4 · 2 = 8. Prüfe dann, ob 3 · 8 und 3 + 8 gleich sind." });
    }
    return d;
  }
  // Stufe 3: Dezimalzahlen und Brüche
  const make = (): MulItem => {
    const v = pick(rng, vparts);
    const kind = randInt(rng, 0, 3);
    if (kind === 0) {
      const [k, m] = pick(rng, [[0.5, 6], [0.5, 8], [1.5, 4], [0.2, 15], [0.25, 8], [2.5, 4], [0.5, 14], [1.5, 6], [0.2, 25]]);
      const s = coin(rng, 0.3) ? -1 : 1;
      return { tex: true, factors: [mn(k * s), mn(m, v)], mistakes: [{ term: [mn(k * s + m, v)], message: "Die Zahlen werden multipliziert, nicht addiert." }] };
    }
    if (kind === 1) {
      const [p, q, m] = pick(rng, [[1, 3, 9], [2, 3, 9], [3, 4, 8], [1, 2, 10], [2, 5, 15], [1, 4, 12], [3, 5, 10], [5, 6, 12]]);
      return { tex: true, texStr: `\\frac{${p}}{${q}} \\cdot ${mnTex(mn(m, v))}`, factors: [mn(Q(p, q)), mn(m, v)], mistakes: [{ term: [mn(Q(p * m, q * m), v)], message: "Multipliziere nur den Zähler mit der ganzen Zahl, der Nenner bleibt." }] };
    }
    if (kind === 2) {
      const [p, q] = pick(rng, [[1, 2], [1, 3], [1, 4], [2, 3], [3, 4], [1, 5]]);
      const [r, s] = pick(rng, [[1, 2], [1, 3], [3, 5], [1, 4], [2, 5], [3, 4], [2, 3], [3, 2], [4, 3]]);
      // Ergebnis mit Zähler 1 (z. B. a²/6): „2uv²/9“ würde die Formprüfung als „nicht zusammengefasst“ melden
      if (Q(p * r, q * s).n !== 1) return make();
      const vT = mnTex(mn(1, v));
      return { tex: true, texStr: `\\frac{${p}}{${q}}${vT} \\cdot \\frac{${r}}{${s}}`, factors: [mn(Q(p, q), v), mn(Q(r, s))], mistakes: [{ term: [mn(Q(p + r, q + s), v)], message: "Bei Brüchen multiplizierst du Zähler mit Zähler und Nenner mit Nenner." }] };
    }
    const [k, m] = pick(rng, [[0.5, 0.4], [1.5, 2], [0.3, 3], [0.2, 0.5], [2.5, 0.4], [1.2, 5]]);
    return { tex: true, factors: [mn(k, v), mn(m)], mistakes: [{ term: [mn(k + m, v)], message: "Die Zahlen werden multipliziert, nicht addiert." }] };
  };
  const its = distinctItems(make, 3, rng);
  const d = mulDraft(its, "Vereinfache.", `Bei ${prodText(its[0].factors)}: Was rechnest du mit den Zahlen, was bleibt von ${varText(mnProd(its[0].factors))} stehen?`, "Zahl mal Zahl, die Variablen bleiben stehen.", { fraction: true });
  const f0 = its[0].factors;
  const res0 = mnProd(f0);
  const numProd0 = f0.map((f) => mnText({ c: f.c, e: {} })).map((t, i) => (i > 0 && t.startsWith("−") ? `(${t})` : t)).join(" · ");
  d.steps[0].hintRetry = `Bei ${prodText(f0)}: Rechne zuerst ${numProd0} = ${mnText({ c: res0.c, e: {} })}. Die Variablen bleiben als Faktor stehen.`;
  return d;
}
const varTipOf = (v: string) => plTip([mn(1, v)]);

// termmul-produkte -----------------------------------------------------------------

function termmulProdukte(level: Level, rng: Rng): Draft {
  const [a, b] = pick(rng, PAIRS);
  const make = (): MulItem => {
    if (level === 1) {
      const [v, w] = coin(rng) ? [a, b] : [b, a];
      const k = randInt(rng, 2, 9), m = randInt(rng, 2, 9);
      const factors = [mn(k, v), mn(m, w)];
      return { factors, mistakes: [
        { term: [mn(k + m, v + w)], message: "Die Zahlen werden multipliziert, nicht addiert." },
        { term: [mn(k, v), mn(m, w)], message: "Das ist ein Produkt – multipliziere Zahlen mit Zahlen und Variablen mit Variablen." },
      ] };
    }
    if (level === 2) {
      const k = randInt(rng, 2, 9), m = randInt(rng, 1, 9);
      const [v1, v2] = pick(rng, [[a, a], [a, a + b], [b, a + b], [b, b], [a + b, a]]);
      const factors = [mn(k, v1), mn(m, v2)];
      const res = mnProd(factors);
      return { factors, mistakes: [
        { term: [mn(k * m, v1.length > v2.length ? v1 : v2)], message: `Gleiche Variablen werden zur Potenz: ${v1[0]} · ${v1[0]} = ${v1[0]}².` },
        { term: [mn(k + m, varText(res))], message: "Die Zahlen werden multipliziert, nicht addiert." },
      ] };
    }
    const vs = shuffle(rng, [a, b, pick(rng, [a, b])]);
    const cs = [nz(rng, -5, 5), nz(rng, -4, 4), nz(rng, -3, 3)];
    if (!cs.some((c) => c < 0)) cs[randInt(rng, 0, 2)] *= -1;
    if (cs.filter((c) => Math.abs(c) === 1).length > 1) return make();
    const factors = vs.map((v, i) => mn(cs[i], v));
    const res = mnProd(factors);
    return { factors, mistakes: [
      { term: [mnNeg(res)], message: "Zähle die Minuszeichen: gerade Anzahl → plus, ungerade Anzahl → minus." },
      { term: [mn(res.c, [...new Set(vs)].join(""))], message: "Gleiche Variablen werden zur Potenz: a · a = a²." },
    ] };
  };
  const its = distinctItems(make, 3, rng);
  const d = mulDraft(its, "Vereinfache die Produkte.",
    level === 1 ? `Bei ${prodText(its[0].factors)}: Welche Zahlen multiplizierst du, wie ordnest du die Variablen?` : level === 2 ? `Bei ${prodText(its[0].factors)}: Welche Variable steht doppelt, welche wird zur Potenz?` : `Bei ${prodText(its[0].factors)}: Wie viele Minuszeichen zählst du?`,
    "Zahlen multiplizieren, Variablen alphabetisch dahinter, gleiche Variablen als Potenz.");
  const f0 = its[0].factors;
  const res0 = mnProd(f0);
  const numProd0 = f0.map((f) => mnText({ c: f.c, e: {} })).map((t, i) => (i > 0 && t.startsWith("−") ? `(${t})` : t)).join(" · ");
  const coef0 = mnText({ c: res0.c, e: {} });
  d.steps[0].hintRetry = level === 1
    ? `Bei ${prodText(f0)}: Rechne zuerst ${numProd0} = ${coef0}. Die Variablen schreibst du alphabetisch dahinter.`
    : level === 2
      ? `Bei ${prodText(f0)}: Rechne zuerst ${numProd0} = ${coef0}. Gleiche Variablen werden zur Potenz.`
      : `Bei ${prodText(f0)}: Rechne zuerst ${numProd0} = ${coef0}. Zähle dann die Minuszeichen.`;
  if (level === 2) {
    d.steps.push({ ...st(`Warum ist $${a} \\cdot ${a} = ${a}^2$ und nicht $2${a}$?`, [single(rng, `$${a} \\cdot ${a}$ ist ein Produkt aus zwei Faktoren $${a}$, also $${a}^2$. $2${a}$ wäre $${a} + ${a}$.`, [
      { text: "Weil man die 2 vor die Variable schreibt.", msg: `$2${a}$ bedeutet $${a} + ${a}$ – hier werden aber zwei Faktoren multipliziert.` },
      { text: "Weil die Variable den Wert 2 hat.", msg: `Der Wert von $${a}$ ist beliebig. Entscheidend ist: $${a} \\cdot ${a} = ${a}^2$.` },
    ])], `Vergleiche $${a} \\cdot ${a}$ mit 2${a}: Bei welchem Term stehen 2 Faktoren ${a}?`, `$${a} \\cdot ${a} = ${a}^2$; $${a} + ${a} = 2${a}$.`,
      [
        wk("Was bedeutet das Mal?", `${a} · ${a} bedeutet: Der Faktor ${a} steht zweimal da. Das schreibt man kurz als Potenz.`, [`${a} · ${a} = ${a}²`]),
        wk("Was bedeutet 2" + a + "?", `2${a} bedeutet 2 · ${a}, also zweimal ${a} zusammengezählt.`, [`2${a} = ${a} + ${a}`]),
        wk("Probe mit einer Zahl", `Ich setze ${a} = 5 ein.`, [`${a} · ${a} = 5 · 5 = 25`, `2${a} = 2 · 5 = 10`, "25 ≠ 10"]),
        wk("Ergebnis", `${a} · ${a} ist ein Produkt aus zwei gleichen Faktoren, also ${a}². 2${a} würde ${a} + ${a} bedeuten.`),
      ]), hintRetry: `Setze ${a} = 5 ein: ${a} · ${a} = 5 · 5 = 25. Rechne auch 2${a} = 2 · 5.` });
  }
  return d;
}

// termmul-potenzen -----------------------------------------------------------------

function termmulPotenzen(level: Level, rng: Rng): Draft {
  const [a, b] = pick(rng, PAIRS);
  const make = (): MulItem => {
    if (level === 1) {
      const v = pick(rng, [a, b]);
      const [e1, e2] = pick(rng, [[1, 2], [2, 1], [2, 2], [1, 3], [3, 1], [2, 1]]);
      const three = coin(rng, 0.25) && e1 + e2 < 4;
      const factors = three ? [mn(1, v + e1), mn(1, v + e2), mn(1, v)] : [mn(1, v + e1), mn(1, v + e2)];
      return { factors, mistakes: [
        ...(e1 * e2 !== e1 + e2 && !three ? [{ term: [mn(1, v + e1 * e2)], message: "Beim Multiplizieren von Potenzen mit gleicher Basis werden die Hochzahlen addiert." }] : []),
        { term: [mn(factors.length, v + Math.max(e1, e2))], message: "Das ist ein Produkt, keine Summe – es entsteht keine Zahl davor." },
      ] };
    }
    if (level === 2) {
      const v = pick(rng, [a, b]);
      const [e1, e2] = pick(rng, [[2, 1], [1, 2], [3, 1], [2, 2], [1, 3]]);
      const k = randInt(rng, 2, 7), m = randInt(rng, 2, 6);
      const factors = [mn(k, v + e1), mn(m, v + e2)];
      return { factors, mistakes: [
        ...(e1 * e2 !== e1 + e2 ? [{ term: [mn(k * m, v + e1 * e2)], message: "Die Hochzahlen werden addiert, nicht multipliziert." }] : []),
        { term: [mn(k + m, v + (e1 + e2))], message: "Die Zahlen davor werden multipliziert." },
      ] };
    }
    return retry(() => {
      const ea = [randInt(rng, 1, 2), randInt(rng, 1, 3)], eb = [randInt(rng, 1, 2), randInt(rng, 1, 3)];
      if (ea[0] + ea[1] > 4 || eb[0] + eb[1] > 4) return null;
      const k = nz(rng, -5, 5), m = nz(rng, -5, 5);
      if (k > 0 && m > 0) return null;
      const f1 = mn(k, `${a}${ea[0]}${b}${eb[0]}`), f2 = mn(m, `${a}${ea[1]}${b}${eb[1]}`);
      const factors = coin(rng) ? [f1, f2] : [f2, f1];
      const res = mnProd(factors);
      return { factors, mistakes: [
        { term: [mnNeg(res)], message: "Prüfe das Vorzeichen." },
        { term: [mn(res.c, `${a}${ea[0] * ea[1]}${b}${eb[0] * eb[1]}`)], message: "Die Hochzahlen werden addiert, nicht multipliziert." },
      ] };
    });
  };
  const its = distinctItems(make, 3, rng);
  const d = mulDraft(its, "Vereinfache.",
    level === 1 ? `Bei ${prodText(its[0].factors)}: Wie viele gleiche Faktoren zählst du in den ${its[0].factors.length} Potenzen zusammen?` : `Bei ${prodText(its[0].factors)}: Welche Zahlen multiplizierst du, welche Hochzahlen addierst du?`,
    "Gleiche Basis: Hochzahlen addieren, z. B. a² · a³ = a⁵.");
  const f0 = its[0].factors;
  const res0 = mnProd(f0);
  const vars0 = Object.keys(res0.e).filter((v) => res0.e[v] > 0);
  const exps0 = vars0.map((v) => `${v}: ${f0.map((f) => f.e[v] ?? 0).filter((e) => e > 0).join(" + ")}`).join(", ");
  const numProd0 = f0.map((f) => mnText({ c: f.c, e: {} })).map((t, i) => (i > 0 && t.startsWith("−") ? `(${t})` : t)).join(" · ");
  d.steps[0].hintRetry = level === 1
    ? `Bei ${prodText(f0)}: Hochzahlen addieren: ${exps0}. Die Basis bleibt gleich.`
    : `Bei ${prodText(f0)}: ${numProd0} = ${mnText({ c: res0.c, e: {} })}. Hochzahlen addieren: ${exps0}.`;
  if (level === 2) {
    d.steps.push({ ...st("Warum werden bei $a^2 \\cdot a^3$ die Hochzahlen addiert?", [single(rng, "$a^2 \\cdot a^3 = a \\cdot a \\cdot a \\cdot a \\cdot a$ – insgesamt fünf Faktoren $a$.", [
      { text: "Weil $2 + 3 = 5$ bequemer ist als Multiplizieren.", msg: "Die Hochzahlen werden nicht addiert, weil es bequem ist, sondern weil Faktoren gezählt werden." },
      { text: "Weil $2 \\cdot 3 = 6$ die neue Hochzahl ist.", msg: "$a^2 \\cdot a^3$ hat fünf Faktoren $a$: zweimal $a$ und dreimal $a$." },
    ])], "Schreibe $a^2$ und $a^3$ als Produkt. Wie viele Faktoren $a$ sind es zusammen?", "$a^2 \\cdot a^3 = a^{2+3} = a^5$.",
      [
        wk("Potenzen ausschreiben", "Eine Hochzahl sagt, wie oft die Basis als Faktor vorkommt. Ich schreibe beide Potenzen als Produkt aus.", ["a² = a · a", "a³ = a · a · a"]),
        wk("Zusammensetzen", "Beim Multiplizieren stehen alle Faktoren hintereinander.", ["a² · a³ = (a · a) · (a · a · a)"]),
        wk("Zählen", "Ich zähle, wie oft a als Faktor vorkommt: 2 + 3 = 5 Mal. Die Hochzahlen werden also addiert, weil Faktoren gezählt werden.", ["= a · a · a · a · a", "= a⁵"]),
        wk("Ergebnis", "a² · a³ = a⁵. Wer 2 · 3 = 6 rechnen würde, hätte a⁶, das sind sechs Faktoren a. Das wären zu viele."),
      ]), hintRetry: "In $a^2$ stehen 2 Faktoren $a$, in $a^3$ stehen 3. Zähle beim Malnehmen beide zusammen." });
  }
  return d;
}

// termmul-faktor-finden ------------------------------------------------------------

function termmulFaktorFinden(level: Level, rng: Rng): Draft {
  const [a, b] = pick(rng, PAIRS);
  const make = () => retry(() => {
    let X: Mn, K: Mn;
    if (level === 1) {
      X = mn(randInt(rng, 2, 9));
      K = mn(randInt(rng, 2, 9), pick(rng, [a, b, a + b, a + "2", a + b + "2"]));
    } else if (level === 2) {
      X = mn(randInt(rng, 2, 8), pick(rng, [a, b]));
      K = mn(randInt(rng, 2, 7), pick(rng, [a, b, a + b]));
    } else {
      // etwa zur Hälfte positive Antworten, der bekannte Faktor ist dann negativ oder positiv
      X = mn((coin(rng) ? -1 : 1) * randInt(rng, 2, 6), pick(rng, [a + "2", b + "2", a + "2" + b, a + b + "2"]));
      K = mn(nz(rng, -5, 5), pick(rng, [a, b, a + b]));
      if (X.c.n > 0 && K.c.n > 0 && coin(rng, 0.7)) K = mnNeg(K);
    }
    const P = mnMul(X, K);
    if (Object.values(P.e).some((e) => e > 4)) return null;
    const left = coin(rng, 0.6);
    const kTex = K.c.n < 0 ? `\\left(${mnTex(K)}\\right)` : mnTex(K);
    const gap = tgap([X], [a, b], { form: "combined", powers: true, maxTerms: 1, width: 6, mistakes: [
      { term: [mn(P.c.n - K.c.n, varText(X))], message: "Gesucht ist ein Faktor: Teile, statt zu subtrahieren." },
      { term: [mn(X.c)], message: "Die Variablen stimmen noch nicht: Welche Variablen braucht der gesuchte Faktor noch?" },
      { term: [mnNeg(X)], message: "Prüfe das Vorzeichen." },
      { term: [P], message: "Das ist schon das Ergebnis – gesucht ist der fehlende Faktor." },
    ] });
    return { X, K, P, content: left ? mInline(gap, `\\cdot ${kTex} = ${mnTex(P)}`, true) : mInline(gap, `${mnTex(K)} \\cdot `, false, ` = ${mnTex(P)}`) };
  });
  const items = retry(() => { const list = [make(), make()]; return mnText(list[0].P) !== mnText(list[1].P) ? list : null; });
  const draft: Draft = {
    steps: [st("Ergänze den fehlenden Faktor.", items.map((it) => it.content),
      level === 1 ? `Bei ${mnText(items[0].P)}: Welche Zahl mal ${items[0].K.c.n} ergibt ${items[0].P.c.n}?` : `Bei ${mnText(items[0].P)}: Welche Zahl mal ${items[0].K.c.n} ergibt ${items[0].P.c.n}, welche Variable mit welcher Hochzahl fehlt?`,
      items.map((it) => `${mnText(it.X)} · ${fac(it.K)} = ${mnText(it.P)}`).join("; "),
      [wl("Zahl", items.map((it) => `${mnText({ c: it.P.c, e: {} })} : ${fac(mn(it.K.c))} = ${mnText({ c: it.X.c, e: {} })}`).join("; ")), wl("Variablen", items.map((it) => `${mnText(it.X)} · ${fac(it.K)} = ${mnText(it.P)}`).join("; "))])],
  };
  if (level > 1) {
    const first = items[0];
    draft.steps[0].hintRetry = `Im ersten Beispiel: Teile ${mnText({ c: first.P.c, e: {} })} durch ${fac(mn(first.K.c))}${level === 3 ? " und achte auf die Vorzeichen" : ""}. Vergleiche dann die Variablen in ${fac(first.K)} und ${mnText(first.P)}.`;
  }
  return draft;
}
/** Formel mit einer Termlücke: vorne (gapFirst) oder in der Mitte */
function mInline(gap: import("../types").TermGap, texA: string, gapFirst: boolean, texB = ""): Content {
  return gapFirst ? { t: "math", tex: `\\slot{0} ${texA}`, slots: [gap] } : { t: "math", tex: `${texA}\\slot{0}${texB}`, slots: [gap] };
}

// termmul-figuren ------------------------------------------------------------------

function termmulFiguren(level: Level, rng: Rng): Draft {
  type D = { text: string; left: number; msg: string };
  const [x, y] = pick(rng, PAIRS);
  const figs: Content[] = [];
  const left: string[] = [];
  const rightOk: string[] = [];
  const wrong: D[] = [];
  const square = (name: string, k: number, v: string) => {
    const w = randInt(rng, 5, 7);
    figs.push(tx(name + ":"), fig(w + 5, w + 2, [{ k: "polygon", points: [[1, 1], [w + 1, 1], [w + 1, w + 1], [1, w + 1]], fill: true, sideLabels: [kv(k, v), null, null, null] }, { k: "right-angle", at: [1, w + 1], a: [2, w + 1], b: [1, w] }]));
    const iu = left.push(`Umfang von ${name}`) - 1, ia = left.push(`Flächeninhalt von ${name}`) - 1;
    rightOk.push(kv(4 * k, v), kv(k * k, v + "2"));
    wrong.push(
      { text: kv(2 * k, v), left: iu, msg: "Ein Quadrat hat vier gleich lange Seiten." },
      { text: kv(k, v + "2"), left: ia, msg: `(${kv(k, v)})² = ${kv(k, v)} · ${kv(k, v)} – auch die Zahl wird quadriert.` },
      { text: kv(2 * k, v + "2"), left: ia, msg: "Quadrieren heißt mit sich selbst multiplizieren, nicht verdoppeln." },
    );
  };
  const rect = (name: string, p: number, q: number) => {
    const W = randInt(rng, 8, 11), H = randInt(rng, 4, 6);
    figs.push(tx(name + ":"), fig(W + 5, H + 2, [{ k: "polygon", points: [[1, 1], [W + 1, 1], [W + 1, H + 1], [1, H + 1]], fill: true, sideLabels: [kv(p, x), kv(q, y), null, null] }]));
    const iu = left.push(`Umfang von ${name}`) - 1, ia = left.push(`Flächeninhalt von ${name}`) - 1;
    rightOk.push(`${kv(2 * p, x)} + ${kv(2 * q, y)}`, kv(p * q, x + y));
    wrong.push(
      { text: `${kv(p, x)} + ${kv(q, y)}`, left: iu, msg: "Das Rechteck hat vier Seiten – je zwei sind gleich lang." },
      { text: kv(p + q, x + y), left: ia, msg: "Beim Flächeninhalt werden die Zahlen multipliziert." },
      { text: kv(2 * p * q, x + y), left: ia, msg: "Für den Flächeninhalt multiplizierst du nur zwei Seiten." },
    );
  };
  let hint = "";
  if (level === 1) {
    const k1 = randInt(rng, 2, 9), k2 = retry(() => { const r = randInt(rng, 2, 9); return r !== k1 ? r : null; });
    square("Quadrat A", k1, x);
    square("Quadrat B", k2, y);
    hint = `Quadrat A hat die Seite ${k1}${x}: Wie viele gleich lange Seiten zählst du beim Umfang, welche zwei Seiten multiplizierst du für die Fläche?`;
  } else if (level === 2) {
    const p = randInt(rng, 2, 5), q = retry(() => { const r = randInt(rng, 2, 6); return r !== p ? r : null; });
    rect("Rechteck R", p, q);
    square("Quadrat Q", randInt(rng, 2, 9), pick(rng, [x, y]));
    hint = `Rechteck R: Seiten ${kv(p, x)} und ${kv(q, y)}. Quadrat Q: Wie viele gleich lange Seiten zählst du, was ergibt Seite mal Seite?`;
  } else {
    const [p, q] = pick(rng, [[2, 3], [4, 3], [2, 5], [4, 5], [6, 1], [2, 1], [3, 2], [6, 5]]);
    const r = randInt(rng, 2, 4), t = randInt(rng, 2, 3);
    figs.push(tx("Dreieck:"), fig(12, 9, [
      { k: "polygon", points: [[1, 8], [10, 8], [1, 2]], fill: true, sideLabels: [kv(p, x), null, kv(q, y)] },
      { k: "right-angle", at: [1, 8], a: [2, 8], b: [1, 7] },
    ]));
    figs.push(tx("Quader:"), fig(14, 10, [{ k: "cuboid", at: [3.5, 8], a: 3 + r, b: 2 + t, c: 3, labels: { a: kv(r, x), b: kv(t, x), c: x } }]));
    left.push("Flächeninhalt des Dreiecks", "Volumen des Quaders", "Grundfläche des Quaders (unten)");
    rightOk.push(mnText(mn(Q(p * q, 2), x + y)), kv(r * t, x + "3"), kv(r * t, x + "2"));
    hint = `Beim Dreieck mit den Katheten ${kv(p, x)} und ${kv(q, y)}: Warum ist es die Hälfte eines Rechtecks? Beim Quader: Welche drei Kanten multiplizierst du?`;
    wrong.push(
      { text: mnText(mn(p * q, x + y)), left: 0, msg: "Das Dreieck ist die Hälfte eines Rechtecks." },
      { text: kv(r + t + 1, x), left: 1, msg: "Beim Volumen werden die Kanten multipliziert." },
      { text: kv(r + t, x + "2"), left: 2, msg: "Die Grundfläche ist ein Rechteck: Länge mal Breite, die Zahlen werden multipliziert." },
    );
  }
  const seen = new Set(rightOk);
  const dis = shuffle(rng, wrong).filter((d) => !seen.has(d.text) && (seen.add(d.text), true)).slice(0, level === 3 ? 3 : 2);
  const right = shuffle(rng, [...rightOk, ...dis.map((d) => d.text)]);
  const retryTip = level === 1
    ? "Bei Quadrat A zählst du 4 gleich lange Seiten für den Umfang. Für die Fläche multiplizierst du zwei Seiten."
    : level === 2
      ? "Beim Rechteck R: Der Umfang ist zweimal die eine Seite plus zweimal die andere. Beim Quadrat Q sind alle vier Seiten gleich lang."
      : "Beim Dreieck hilft ein Rechteck aus den beiden Katheten. Beim Quader multiplizierst du drei Kanten.";
  return {
    intro: figs,
    steps: [{ ...st("Ordne jeder Größe den passenden Term zu.", [{
      t: "match", left, right, answer: rightOk.map((r0) => right.indexOf(r0)),
      mistakes: dis.map((d) => ({ left: d.left, right: right.indexOf(d.text), message: d.msg })),
    }], hint,
    left.map((l, i) => `${l}: ${rightOk[i]}`).join("; "),
    [wl("Formeln", level === 3 ? "A = ½ · g · h (rechtwinkliges Dreieck: die Katheten), V = a · b · c, Grundfläche = a · b" : "Quadrat: u = 4 · s, A = s · s. Rechteck: u = 2 · a + 2 · b, A = a · b"), wl("Einsetzen", left.map((l, i) => `${l}: ${rightOk[i]}`).join("; "))]), hintRetry: retryTip }],
  };
}

// termmul-fehler -------------------------------------------------------------------

function termmulFehler(level: Level, rng: Rng): Draft {
  const [a, b] = pick(rng, PAIRS);
  const k = randInt(rng, 2, 9), m = randInt(rng, 2, 9);
  const correct = coin(rng, 0.4);
  const caseOf = (fs: Mn[], wrong: Mn | null, why: string): FehlerCase => {
    const res = mnProd(fs);
    const sumC = fs.reduce((x, f) => x + f.c.n, 0);
    const flat = [...new Set(fs.flatMap((f) => Object.keys(f.e)))].sort().join("");
    return {
      lhs: prodText(fs), lhsTex: prodTex(fs), rhs: wrong ? mnText(wrong) : mnText(res), rhsTex: mnTex(wrong ?? res), right: [res], factors: fs, wrongRhs: wrong ? [wrong] : null, why, vars: [a, b], powers: true,
      more: [
        { term: [mn(sumC, varText(res))], message: "Die Zahlen werden multipliziert, nicht addiert." },
        { term: [mn(res.c, flat)], message: "Gleiche Variablen werden zur Potenz: a · a = a²." },
        ...(fs.some((f) => f.c.n < 0) ? [{ term: [mnNeg(res)], message: "Prüfe das Vorzeichen: Zähle die Minuszeichen." }] : []),
      ],
    };
  };
  let c: FehlerCase;
  if (level === 1) {
    const cases = correct
      ? [() => caseOf([mn(k, a), mn(m, b)], null, ""), () => caseOf([mn(k, a), mn(m, a)], null, "")]
      : [
        () => caseOf([mn(k, a), mn(m, a)], mn(k * m, a), `${a} · ${a} = ${a}² – die Potenz fehlt.`),
        () => caseOf([mn(k, a + b), mn(m, b)], mn(k * m, a + b), `${b} · ${b} = ${b}² – die Potenz fehlt.`),
        () => caseOf([mn(k, a + "2"), mn(m, a)], mn(k * m, a + "2"), `${a}² · ${a} = ${a}³ – die Hochzahlen werden addiert.`),
      ];
    c = pick(rng, cases)();
  } else if (level === 2) {
    const cases = correct
      ? [() => caseOf([mn(k), mn(m, a)], null, ""), () => caseOf([mn(k, a), mn(m, b)], null, "")]
      : [
        () => caseOf([mn(k), mn(m, a)], mn(k + m, a), `Das ist ein Produkt: ${k} · ${m}${a} = ${k * m}${a}.`),
        () => caseOf([mn(k, a), mn(m, b)], mn(k + m, a + b), `Die Zahlen werden multipliziert: ${k} · ${m} = ${k * m}.`),
        () => caseOf([mn(k, a), mn(m, a)], mn(k + m, a + "2"), `Die Zahlen werden multipliziert, nicht addiert.`),
      ];
    c = pick(rng, cases)();
  } else {
    const fs = shuffle(rng, [mn(-k, a), mn(-m, b), mn(-1, a)]).map((f, i) => (i === 2 && coin(rng) ? mnNeg(f) : f));
    const res = mnProd(fs);
    const negs = fs.filter((f) => f.c.n < 0).length;
    c = correct ? caseOf(fs, null, "") : caseOf(fs, mnNeg(res), `Es sind ${negs} Minuszeichen – eine ${negs % 2 ? "ungerade" : "gerade"} Anzahl, also ist das Ergebnis ${res.c.n < 0 ? "negativ" : "positiv"}.`);
  }
  const draft = fehlerDraft(rng, c, level === 3 ? "Gerade Anzahl Minuszeichen → plus, ungerade Anzahl → minus." : "Zahlen multiplizieren, gleiche Variablen als Potenz.",
    level === 3 ? `Zähle in ${c.lhs} die Minuszeichen: gerade oder ungerade?` : `Rechne ${c.lhs} Schritt für Schritt nach: erst die Zahlen, dann die Variablen.`,
    "Schreibe das richtige Ergebnis.",
    level === 3 ? `Schreibe zu ${c.lhs} erst die Zahl mit Vorzeichen, dann die Variablen.` : `Schreibe zu ${c.lhs} erst die Zahl, dann die Variablen als Potenz.`);
  const cFactors = c.factors ?? [];
  const negCount = cFactors.filter((f) => f.c.n < 0).length;
  const varCount: Record<string, number> = {};
  for (const f of cFactors) for (const v of Object.keys(f.e)) varCount[v] = (varCount[v] ?? 0) + 1;
  const repeated = Object.keys(varCount).filter((v) => varCount[v] > 1);
  const numsText = cFactors.map((f) => String(Math.abs(f.c.n))).join(" · ");
  const absProd = cFactors.reduce((p, f) => p * Math.abs(f.c.n), 1);
  draft.steps[0].hintRetry = level === 3
    ? `In ${c.lhs} stehen ${negCount} Minuszeichen, das ergibt ${negCount % 2 ? "ein Minus" : "ein Plus"}. Rechne dann ${numsText} = ${absProd}.`
    : repeated.length
      ? `In ${c.lhs}: Rechne zuerst ${k} · ${m} = ${k * m}. Welche Variable steht in beiden Faktoren?`
      : `In ${c.lhs}: Rechne zuerst ${k} · ${m} = ${k * m}. Die Variablen schreibst du dann dahinter.`;
  return draft;
}

// ===========================================================================
// 3.4 Rechnen mit Termen

// termrech-vorrang -----------------------------------------------------------------

function termrechVorrang(level: Level, rng: Rng): Draft {
  interface It { shown: string; value: Pl; steps: string; mistakes: TermMistake[] }
  const [a, b] = pick(rng, PAIRS);
  const make = (): It => retry(() => {
    const k = randInt(rng, 2, 9), m = randInt(rng, 2, 9), n = randInt(rng, 2, 12);
    if (level === 1) {
      const t = randInt(rng, 0, 3);
      if (t === 0) return { shown: `${k}${a} · ${m}${b} + ${n}${a}${b}`, value: [mn(k * m, a + b), mn(n, a + b)], steps: `${k * m}${a}${b} + ${n}${a}${b}`, mistakes: [{ term: [mn(k + m + n, a + b)], message: "Punkt vor Strich: Zuerst multiplizieren." }] };
      if (t === 1) return { shown: `${n}${a}${b} + ${k}${a} · ${m}${b}`, value: [mn(n, a + b), mn(k * m, a + b)], steps: `${n}${a}${b} + ${k * m}${a}${b}`, mistakes: [{ term: [mn((n + k) * m, a + b)], message: "Punkt vor Strich: Rechne zuerst das Produkt aus." }] };
      if (t === 2) { const nn = randInt(rng, 1, k * m - 1); return { shown: `${k}${a} · ${m} − ${kv(nn, a)}`, value: [mn(k * m, a), mn(-nn, a)], steps: `${k * m}${a} − ${kv(nn, a)}`, mistakes: [{ term: [mn(k * (m - nn), a)], message: "Punkt vor Strich: Zuerst multiplizieren, dann subtrahieren." }] }; }
      const p = randInt(rng, 2, 6);
      return { shown: `${k}${a} · ${m} + ${p} · ${n}${a}`, value: [mn(k * m, a), mn(p * n, a)], steps: `${k * m}${a} + ${p * n}${a}`, mistakes: [{ term: [mn((k * m + p) * n, a)], message: "Punkt vor Strich: Rechne beide Produkte zuerst aus." }] };
    }
    if (level === 2) {
      const r = randInt(rng, 2, 5);
      const t = randInt(rng, 0, 3);
      if (t === 3) return { shown: `${k}${a} · ${m} + ${n}${a} · (−${r})`, value: [mn(k * m, a), mn(-n * r, a)], steps: `${k * m}${a} − ${n * r}${a}`, mistakes: [
        { term: [mn((k * m + n) * -r, a)], message: "Punkt vor Strich: Rechne zuerst beide Produkte aus." },
        { term: [mn(k * m + n * r, a)], message: "Plus mal Minus ergibt Minus." },
      ] };
      if (t === 0) return { shown: `${n}${b} − ${k}${b} · (−${r})`, value: [mn(n, b), mn(k * r, b)], steps: `${n}${b} + ${k * r}${b}`, mistakes: [
        { term: [mn((n - k) * -r, b)], message: "Punkt vor Strich: Zuerst multiplizieren, dann subtrahieren." },
        { term: [mn(n - k * r, b)], message: "Minus mal Minus ergibt Plus." },
      ] };
      if (t === 1) return { shown: `${n}${a} + ${k}${a} · (−${r})`, value: [mn(n, a), mn(-k * r, a)], steps: `${n}${a} − ${k * r}${a}`, mistakes: [
        { term: [mn((n + k) * -r, a)], message: "Punkt vor Strich: Zuerst multiplizieren, dann addieren." },
        { term: [mn(n + k * r, a)], message: "Plus mal Minus ergibt Minus." },
      ] };
      return { shown: `−${k} · ${m}${a} − ${n}${a} · (−${r})`, value: [mn(-k * m, a), mn(n * r, a)], steps: `−${k * m}${a} + ${n * r}${a}`, mistakes: [
        { term: [mn(-k * m - n * r, a)], message: "Minus mal Minus ergibt Plus." },
      ] };
    }
    const t = randInt(rng, 0, 3);
    const p = randInt(rng, 2, 5), q = randInt(rng, 2, 9), r = randInt(rng, 1, 8);
    if (t === 0) {
      const s = randInt(rng, 1, 9);
      if (q === r) return null;
      return { shown: `${p}${a} · (${q}${b} − ${kv(r, b)}) + ${kv(s, a + b)}`, value: [mn(p * (q - r), a + b), mn(s, a + b)], steps: `${p}${a} · ${fac(mn(q - r, b))} + ${kv(s, a + b)} = ${mnText(mn(p * (q - r), a + b))} + ${kv(s, a + b)}`, mistakes: [
        { term: [mn(p * q - r + s, a + b)], message: "Klammern zuerst: Rechne erst die Klammer aus." },
      ] };
    }
    if (t === 1) {
      const kk = randInt(rng, 2, 5), mm = randInt(rng, 1, 9);
      return { shown: `(${kk}${a})² − ${kv(mm, a)} · ${a}`, value: [mn(kk * kk, a + "2"), mn(-mm, a + "2")], steps: `${kk * kk}${a}² − ${kv(mm, a + "2")}`, mistakes: [
        { term: [mn(kk - mm, a + "2")], message: `(${kk}${a})² = ${kk}${a} · ${kk}${a} – auch die ${kk} wird quadriert.` },
      ] };
    }
    if (t === 2) {
      const s = randInt(rng, 1, 5);
      return { shown: `${p}${a} · ${q}${a} − (${kv(r, a + "²")} − ${kv(s, a + "²")})`.replace(/²²/g, "²"), value: [mn(p * q, a + "2"), mn(-r, a + "2"), mn(s, a + "2")], steps: `${p * q}${a}² − ${kv(r - s, a + "2")}`.replace("− −", "+ "), mistakes: [
        { term: [mn(p * q - r - s, a + "2")], message: "Minusklammer: Auch das zweite Vorzeichen kehrt sich um." },
      ] };
    }
    const kk = randInt(rng, 2, 4), mm = randInt(rng, 2, 5), nn = randInt(rng, 1, 4);
    return { shown: `(${kk}${a})² + ${mm}${a} · (−${kv(nn, a)})`, value: [mn(kk * kk, a + "2"), mn(-mm * nn, a + "2")], steps: `${kk * kk}${a}² − ${mm * nn}${a}²`, mistakes: [
      { term: [mn(kk * kk + mm * nn, a + "2")], message: "Plus mal Minus ergibt Minus." },
      { term: [mn(kk - mm * nn, a + "2")], message: `(${kk}${a})² = ${kk * kk}${a}².` },
    ] };
  });
  const items = retry(() => { const list = [make(), make()]; return list[0].shown !== list[1].shown && plCollect(list[0].value).length > 0 && plCollect(list[1].value).length > 0 ? list : null; });
  const vars = plVars(...items.map((it) => it.value), [mn(1, a + b)]);
  const steps = [st("Vereinfache. Beachte die Vorrangregeln.",
    items.map((it) => tx(`$${dispTex(it.shown)}$ = `, tgap(plCollect(it.value), vars, { form: "combined", powers: level === 3, width: 8, mistakes: it.mistakes }))),
    level === 3 ? `In ${items[0].shown}: Welche Klammer oder Potenz rechnest du zuerst?` : level === 2 ? `In ${items[0].shown}: Welches Produkt rechnest du zuerst aus, welches Vorzeichen bekommt es?` : `In ${items[0].shown}: Welche Produkte rechnest du zuerst aus?`,
    items.map((it) => `${it.shown} = ${it.steps} = ${plText(plCollect(it.value))}`).join("; "),
    [wl("Reihenfolge", "Klammern → Potenzen → Punkt → Strich."), wl("Rechnen", items.map((it) => `${it.shown} = ${it.steps} = ${plText(plCollect(it.value))}`).join("; "))])];
  steps[0].hintRetry = level === 1
    ? `In ${items[0].shown}: Rechne zuerst die Produkte. Dann steht ${items[0].steps} da.`
    : level === 2
      ? `In ${items[0].shown}: Achte bei den Produkten auf die Vorzeichen. Dann steht ${items[0].steps} da.`
      : `In ${items[0].shown}: Zuerst Klammer und Potenz. Danach steht ${items[0].steps} da.`;
  if (level === 2) {
    steps.push({ ...st("Warum ist $8b - 6b \\cdot (-2) = 20b$ und nicht $(8b - 6b) \\cdot (-2)$?", [single(rng, "Punkt vor Strich: Zuerst $6b \\cdot (-2) = -12b$, dann $8b - (-12b) = 20b$.", [
      { text: "Weil die Klammer stärker ist als das Minus.", msg: "Hier gibt es keine Klammer um $8b - 6b$ – die Multiplikation wird zuerst gerechnet." },
      { text: "Weil $8b - 6b = 2b$ zuerst gerechnet wird.", msg: "Punktrechnung vor Strichrechnung: $6b \\cdot (-2)$ wird zuerst berechnet." },
    ])], "Bei $8b - 6b \\cdot (-2)$: Steht eine Klammer um $8b - 6b$? Was folgt daraus für die Reihenfolge?", "Punkt vor Strich: $8b - 6b \\cdot (-2) = 8b + 12b = 20b$.",
      [
        wk("Was steht da?", "In 8b − 6b · (−2) gibt es keine Klammer um 8b − 6b. Die Klammer steht nur um die −2. Also gilt die Regel Punkt vor Strich.", ["8b − 6b · (−2)"]),
        wk("Produkt zuerst", "Ich rechne zuerst das Produkt 6b · (−2) aus. Plus mal Minus ergibt Minus.", ["6b · (−2) = −12b"]),
        wk("Dann subtrahieren", "Jetzt steht 8b − (−12b) da. Minus mal Minus ergibt Plus, ich ziehe also eine negative Zahl ab und das heißt addieren.", ["8b − (−12b) = 8b + 12b", "= 20b"]),
        wk("Vergleich mit Klammer", "Nur wenn (8b − 6b) in einer Klammer stünde, würde man zuerst 8b − 6b = 2b rechnen und dann 2b · (−2) = −4b erhalten. Das ist hier nicht gemeint.", ["(8b − 6b) · (−2) = 2b · (−2) = −4b"]),
        wk("Ergebnis", "8b − 6b · (−2) = 20b, weil zuerst multipliziert wird."),
      ]), hintRetry: "Ohne Klammer rechnest du zuerst 6b · (−2) = −12b. Danach steht 8b − (−12b) da." });
  }
  return { steps };
}

// termrech-struktur ----------------------------------------------------------------

const STRUKTUR = ["Summe", "Produkt", "Quadrat"];
const STRUKTUR_MSG: Record<string, string> = {
  "0>1": "Punkt vor Strich: Das Produkt wird vorher berechnet – zuletzt wird addiert.",
  "0>2": "Die Potenz wird vorher berechnet – zuletzt wird addiert.",
  "1>0": "Die Klammer wird zuerst berechnet – zuletzt wird multipliziert.",
  "1>2": "Das Quadrat wird vor dem Multiplizieren berechnet – zuletzt wird multipliziert.",
  "2>0": "Die ganze Klammer wird zuletzt quadriert.",
  "2>1": "Die ganze Klammer wird zuletzt quadriert.",
};

function termrechStruktur(level: Level, rng: Rng): Draft {
  const [x, y] = pick(rng, PAIRS);
  const k = randInt(rng, 2, 9), m = randInt(rng, 2, 9);
  const pools: [string, number][][] = [
    [[`${k}${x} + ${m}${x}`, 0], [`(${y} + ${y})²`, 2], [`${k}${x} · ${m}`, 1], [`(${k}${y})²`, 2], [`${x} · (${y} + ${k})`, 1], [`${x}² + ${y}`, 0], [`${k} · ${x}${y}`, 1], [`(${x} + ${k})²`, 2], [`${x}² + ${y}²`, 0]],
    [[`${x} + ${k}${x} · ${m}${x}`, 0], [`(${x} + ${k}${x}) · ${m}${x}`, 1], [`${x} · ${x} + ${k}`, 0], [`(${x} + ${k})²`, 2], [`${k} · ${x}²`, 1], [`(${k}${x} + ${y})²`, 2], [`${x}² · (${y} + ${k})`, 1], [`(${x} + ${y}) · (${x} + ${k})`, 1], [`${k}${x} · ${m}${x} + ${y}`, 0]],
    [[`(${k}${x} · ${m}${y})²`, 2], [`${k}${x} · (${m}${y})²`, 1], [`(${x} + ${y})² · ${k}`, 1], [`${x}² + (${k}${y})²`, 0], [`(${x} · ${y} + ${k})²`, 2], [`${k} · ${y}²`, 1], [`(${k}${x})² + ${y}`, 0], [`(${x} + ${y} · ${k})²`, 2], [`${x} · ${y}² + ${k}`, 0]],
  ];
  const pool = pools[level - 1];
  const n = level === 1 ? 4 : 5;
  const rows = retry(() => { const s = shuffle(rng, pool).slice(0, n); return new Set(s.map((r) => r[1])).size === 3 ? s : null; });
  const [term0, cat0] = rows[0];
  const firstStep = cat0 === 2
    ? "die Rechnung in der Klammer"
    : cat0 === 1
      ? term0.includes("(") ? "die Klammer" : term0.includes("²") ? "die Potenz" : "die beiden Faktoren"
      : term0.includes("²") ? "die Potenzen" : "die Produkte";
  return {
    steps: [{ ...st("Was wird zuletzt gerechnet? Ordne jeden Term ein.", [{
      t: "table", head: [["Term"], ["zuletzt gerechnet"]],
      rows: rows.map(([term, cat]) => [[term], [sel(STRUKTUR, cat, [0, 1, 2].filter((o) => o !== cat).map((o) => ({ option: o, message: STRUKTUR_MSG[`${cat}>${o}`] })))]]),
    }], `Bei ${rows[0][0]}: Welche Rechnung kommt zuletzt?`,
    rows.map(([term, cat]) => `${term}: ${STRUKTUR[cat]}`).join("; "),
    [wl("Reihenfolge", "Klammern → Potenzen → Punkt → Strich. Die letzte Rechnung gibt dem Term den Namen."), wl("Einordnen", rows.map(([term, cat]) => `${term}: ${STRUKTUR[cat]}`).join("; "))]), hintRetry: `Bei ${term0}: Rechne zuerst ${firstStep}. Was wird danach zuletzt gerechnet?` }],
  };
}

// termrech-worte -------------------------------------------------------------------

const FACH_N: Record<number, string> = { 2: "Doppelte", 3: "Dreifache", 4: "Vierfache", 5: "Fünffache" };

function termrechWorte(level: Level, rng: Rng): Draft {
  const [x, y] = pick(rng, PAIRS);
  const k = randInt(rng, 2, 5);
  interface W { words: string; tip: string; show: string; mistakes: TermMistake[] }
  const pools: W[][] = [
    [
      { words: `die Summe von ${x} und ${y}`, tip: `${x}+${y}`, show: `${x} + ${y}`, mistakes: [{ term: `${x}${y}`, message: "Summe heißt addieren." }] },
      { words: `das Produkt von ${x} und ${y}`, tip: `${x}${y}`, show: `${x} · ${y}`, mistakes: [{ term: `${x}+${y}`, message: "Produkt heißt multiplizieren." }] },
      { words: `das ${FACH_N[k]} von ${x}, vermehrt um ${y}`, tip: `${k}${x}+${y}`, show: `${k}${x} + ${y}`, mistakes: [{ term: `${k}(${x}+${y})`, message: `Nur ${x} wird mit ${k} multipliziert.` }] },
      { words: `die Differenz von ${x} und ${y}`, tip: `${x}-${y}`, show: `${x} − ${y}`, mistakes: [{ term: `${y}-${x}`, message: `Die Differenz von ${x} und ${y}: ${x} zuerst.` }] },
      { words: `das Produkt aus ${k} und ${x}, vermindert um ${y}`, tip: `${k}${x}-${y}`, show: `${k}${x} − ${y}`, mistakes: [{ term: `${k}(${x}-${y})`, message: `Zuerst ${k} · ${x}, dann ${y} abziehen.` }] },
      { words: `die Summe aus ${y} und dem ${FACH_N[k]}n von ${x}`.replace("Doppelten", "Doppelten"), tip: `${y}+${k}${x}`, show: `${y} + ${k}${x}`, mistakes: [{ term: `${k}(${x}+${y})`, message: `Nur ${x} wird mit ${k} multipliziert.` }] },
    ],
    [
      { words: `das Quadrat der Summe von ${x} und ${y}`, tip: `(${x}+${y})^2`, show: `(${x} + ${y})²`, mistakes: [{ term: `${x}^2+${y}^2`, message: "Zuerst die Summe bilden, dann die ganze Summe quadrieren." }] },
      { words: `die Summe der Quadrate von ${x} und ${y}`, tip: `${x}^2+${y}^2`, show: `${x}² + ${y}²`, mistakes: [{ term: `(${x}+${y})^2`, message: "Zuerst jede Variable quadrieren, dann addieren." }] },
      { words: `das Doppelte des Produkts von ${x} und ${y}`, tip: `2${x}${y}`, show: `2${x}${y}`, mistakes: [{ term: `2${x}+${y}`, message: "Produkt heißt multiplizieren." }] },
      { words: `das Produkt aus ${x} und der Summe von ${y} und ${k}`, tip: `${x}(${y}+${k})`, show: `${x} · (${y} + ${k})`, mistakes: [{ term: `${x}${y}+${k}`, message: `Die ganze Summe ${y} + ${k} wird mit ${x} multipliziert – Klammer!` }] },
      { words: `das Quadrat der Differenz von ${x} und ${y}`, tip: `(${x}-${y})^2`, show: `(${x} − ${y})²`, mistakes: [{ term: `${x}^2-${y}^2`, message: "Zuerst die Differenz bilden, dann die ganze Differenz quadrieren." }] },
      { words: `die Differenz der Quadrate von ${x} und ${y}`, tip: `${x}^2-${y}^2`, show: `${x}² − ${y}²`, mistakes: [{ term: `(${x}-${y})^2`, message: "Zuerst jede Variable quadrieren, dann subtrahieren." }] },
    ],
    [
      { words: `Addiere ${x} und ${y} und teile die Summe durch ${k}.`, tip: `(${x}+${y})/${k}`, show: `$\\frac{${x} + ${y}}{${k}}$`, mistakes: [{ term: `${x}+${y}/${k}`, message: "Die ganze Summe wird geteilt – Klammer oder Bruchstrich unter beide." }] },
      { words: `Multipliziere ${x} mit ${y} und teile das Produkt durch die Summe von ${x} und ${y}.`, tip: `${x}${y}/(${x}+${y})`, show: `$\\frac{${x}${y}}{${x} + ${y}}$`, mistakes: [{ term: `${x}${y}/${x}+${y}`, message: "Du teilst durch die ganze Summe – setze sie in Klammern." }] },
      { words: `Subtrahiere ${y} von ${x}, quadriere die Differenz und halbiere das Ergebnis.`, tip: `(${x}-${y})^2/2`, show: `$\\frac{(${x} - ${y})^2}{2}$`, mistakes: [{ term: `(${x}^2-${y}^2)/2`, message: "Zuerst die Differenz bilden, dann quadrieren." }] },
      { words: `Subtrahiere ${y} von ${x}, multipliziere mit ${k} und teile durch ${y}.`, tip: `${k}(${x}-${y})/${y}`, show: `$\\frac{${k}(${x} - ${y})}{${y}}$`, mistakes: [{ term: `(${y}-${x})*${k}/${y}`, message: `${y} von ${x} subtrahieren heißt ${x} − ${y}.` }, { term: `${k}${x}-${y}/${y}`, message: "Die ganze Differenz wird mit k multipliziert und geteilt – Klammer!".replace(" k ", ` ${k} `) }] },
      { words: `Teile die Summe von ${x} und ${k} durch das Doppelte von ${y}.`, tip: `(${x}+${k})/(2${y})`, show: `$\\frac{${x} + ${k}}{2${y}}$`, mistakes: [{ term: `(${x}+${k})/2*${y}`, message: `Du teilst durch 2${y} – setze 2${y} in Klammern.` }] },
      { words: `Addiere das Quadrat von ${x} zum Produkt von ${x} und ${y} und teile durch ${k}.`, tip: `(${x}^2+${x}${y})/${k}`, show: `$\\frac{${x}^2 + ${x}${y}}{${k}}$`, mistakes: [{ term: `${x}^2+${x}${y}/${k}`, message: "Die ganze Summe wird geteilt." }] },
    ],
  ];
  const pool = pools[level - 1];
  const match = coin(rng, 0.4);
  if (match) {
    const chosen = retry(() => { const s = shuffle(rng, pool).slice(0, 4); for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (eqTip(s[i].tip, s[j].tip)) return null; return s; });
    const right = shuffle(rng, chosen.map((w) => w.show));
    const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
    const firstRetry = (() => {
      const w = chosen[0];
      const q = level === 3
        ? `„${w.words.split(" ").slice(0, 4).join(" ")} …“`
        : `„${cap(w.words)}“`;
      if (level === 1) {
        if (w.words.includes("vermindert")) return `In ${q}: Zuerst ${k} · ${x} = ${k}${x}, danach ${y} abziehen. Suche den Term mit −.`;
        if (w.words.includes("vermehrt") || w.words.startsWith("die Summe aus")) return `In ${q}: Zuerst ${k} · ${x} = ${k}${x}, danach ${y} dazu. Suche den Term mit +.`;
        if (w.words.includes("Summe")) return `In ${q}: Summe heißt plus. Suche den Term mit +.`;
        if (w.words.includes("Produkt")) return `In ${q}: Produkt heißt mal. Suche den Term mit ·.`;
        return `In ${q}: Differenz heißt minus. Suche den Term mit −, bei dem ${x} zuerst steht.`;
      }
      if (level === 2) {
        if (w.words.includes("Quadrat der Summe")) return `In ${q}: Zuerst ${x} + ${y} rechnen, danach die Summe quadrieren. Suche den Term mit Klammer und ².`;
        if (w.words.includes("Quadrat der Differenz")) return `In ${q}: Zuerst ${x} − ${y} rechnen, danach die Differenz quadrieren. Suche den Term mit Klammer und ².`;
        if (w.words.includes("Summe der Quadrate")) return `In ${q}: Zuerst ${x} und ${y} einzeln quadrieren, danach addieren. Suche den Term mit zwei Quadraten.`;
        if (w.words.includes("Differenz der Quadrate")) return `In ${q}: Zuerst ${x} und ${y} einzeln quadrieren, danach subtrahieren. Suche den Term mit zwei Quadraten und −.`;
        if (w.words.includes("Doppelte des Produkts")) return `In ${q}: Zuerst ${x} · ${y}, danach das Doppelte. Suche den Term mit 2 als Faktor.`;
        return `In ${q}: Zuerst ${y} + ${k} rechnen, danach mit ${x} malnehmen. Suche den Term mit Klammer.`;
      }
      if (w.words.startsWith(`Addiere ${x} und ${y}`)) return `In ${q}: Zuerst ${x} + ${y} rechnen. Diese Summe steht im Zähler.`;
      if (w.words.startsWith(`Multipliziere ${x} mit ${y}`)) return `In ${q}: Zuerst ${x} · ${y} rechnen. Dieses Produkt steht im Zähler.`;
      if (w.words.includes("quadriere die Differenz")) return `In ${q}: Zuerst ${x} − ${y} rechnen, danach quadrieren.`;
      if (w.words.includes("multipliziere mit")) return `In ${q}: Zuerst ${x} − ${y} rechnen. Diese Differenz kommt in die Klammer.`;
      if (w.words.startsWith(`Teile die Summe von ${x} und ${k}`)) return `In ${q}: Zuerst ${x} + ${k} rechnen. Diese Summe steht im Zähler.`;
      return `In ${q}: Zuerst ${x}² und ${x} · ${y} ausrechnen, danach addieren.`;
    })();
    return {
      steps: [{ ...st("Ordne jeder Beschreibung den passenden Term zu.", [{ t: "match", left: chosen.map((w) => cap(w.words)), right, answer: chosen.map((w) => right.indexOf(w.show)) }],
        `Bei den ${chosen.length} Beschreibungen, etwa „${chosen[0].words}“: Welches Rechenwort steht darin?`,
        chosen.map((w) => `${cap(w.words)} → ${w.show}`).join("; "),
        worteWorked(level, chosen.map((w) => ({ words: cap(w.words), show: w.show, note: w.mistakes[0]?.message ?? "" })))), hintRetry: firstRetry }],
    };
  }
  const chosen = retry(() => { const s = shuffle(rng, pool).slice(0, 2); return eqTip(s[0].tip, s[1].tip) ? null : s; });
  const vars = [x, y];
  const multi = level === 1
    ? chosen.find((w) => /vermehrt|vermindert|Doppelten|Dreifachen|Vierfachen|Fünffachen/.test(w.words))
    : level === 2
      ? chosen.find((w) => /Quadrat/.test(w.words))
      : chosen[0];
  let retryTip: string | undefined;
  if (multi) {
    if (level === 3) {
      const m = multi.show.match(/^\$\\frac\{(.+?)\}\{/);
      const numRaw = m ? m[1] : multi.show;
      const numShown = numRaw.replace(/\^2/g, "²").replace(/\^3/g, "³").replace(/ - /g, " − ");
      const numOp = / \+ /.test(numShown)
        ? "Rechne zuerst die Summe aus."
        : / − /.test(numShown)
          ? "Rechne zuerst die Differenz aus."
          : "Bilde zuerst den Zähler.";
      retryTip = `Zähler in „${multi.words.split(" ").slice(0, 4).join(" ")} …“: ${numShown}. ${numOp}`;
    } else {
      const paren = multi.show.match(/\(([^()]+)\)/);
      if (level === 2 && paren) {
        retryTip = `In „${multi.words}“: In der Klammer steht ${paren[1]}. Rechne sie zuerst aus.`;
      } else {
        const sep = multi.show.includes(" + ") ? " + " : multi.show.includes(" − ") ? " − " : null;
        if (sep) {
          const parts = multi.show.split(sep);
          const firstPart = multi.words.includes("Summe aus") ? parts.slice(1).join(sep) : parts[0];
          retryTip = `In „${multi.words}“: Beginne mit ${firstPart}. Baue den Rest aus der Beschreibung dazu.`;
        }
      }
    }
  }
  const draft: Draft = {
    steps: [st(level === 3 ? "Schreibe als Term." : "Schreibe als Term.",
      chosen.flatMap((w) => (level === 3
        ? [tx(w.words), tx("Term: ", tgap(w.tip, vars, { fraction: true, width: 10, mistakes: w.mistakes }))]
        : [tx(`${w.words.charAt(0).toUpperCase() + w.words.slice(1)}: `, tgap(w.tip, vars, { width: 10, mistakes: w.mistakes }))])),
      level === 1 ? `Bei den ${chosen.length} Beschreibungen: In „${chosen[0].words}“ welches Rechenwort steht darin, was heißt es als Zeichen?` : level === 2 ? `Bei den ${chosen.length} Beschreibungen, in „${chosen[0].words}“: Was wird zuerst gerechnet, was zuletzt?` : `Bei den ${chosen.length} Beschreibungen: In „${chosen[0].words.split(" ").slice(0, 3).join(" ")} …“ welche Anweisung kommt zuerst, welche danach?`,
      chosen.map((w) => `${w.words} → ${w.show}`).join("; "),
      worteWorked(level, chosen.map((w) => ({ words: w.words.charAt(0).toUpperCase() + w.words.slice(1), show: w.show, note: w.mistakes[0]?.message ?? "" }))))],
  };
  if (retryTip) draft.steps[0].hintRetry = retryTip;
  return draft;
}

/** Lösungsweg „Terme und Worte“: Schlüsselwörter, dann jede Beschreibung Stück für Stück */
function worteWorked(level: Level, items: { words: string; show: string; note: string }[]): WorkedLine[] {
  const key = level === 1
    ? "Ich suche die Schlüsselwörter: Summe heißt plus, Differenz heißt minus, Produkt heißt mal, das Doppelte heißt mal 2. Mit vermehrt um und vermindert um wird zuletzt addiert oder subtrahiert."
    : level === 2
      ? "Ich suche, was zuletzt gerechnet wird. Beim Quadrat der Summe wird zuerst addiert und dann die ganze Summe quadriert, deshalb Klammer. Bei der Summe der Quadrate wird zuerst quadriert und dann addiert."
      : "Ich arbeite die Anweisungen der Reihe nach ab. Was später als Ganzes geteilt oder multipliziert wird, setze ich in Klammern oder unter einen Bruchstrich.";
  return [
    wk("Schlüsselwörter", key),
    ...items.map((w, i) => wk(`Beschreibung ${i + 1}`, `Ich übersetze Schritt für Schritt in einen Term. ${w.note}`, [w.words, `→ ${w.show}`])),
    wk("Ergebnis", "Jede Beschreibung ist in einen Term übersetzt."),
  ];
}

// termrech-quadrat -----------------------------------------------------------------

function termrechQuadrat(level: Level, rng: Rng): Draft {
  const [a, b] = pick(rng, PAIRS);
  interface It { shown: string; value: Mn; mistakes: TermMistake[] }
  const make = (): It => {
    const k = randInt(rng, 2, 9);
    if (level === 1) {
      const v = pick(rng, [a, b, a, b, a + b]);
      const base = mn(k, v);
      return { shown: `(${mnText(base)})²`, value: mnMul(base, base), mistakes: [
        { term: [mn(k, varText(mnMul(mn(1, v), mn(1, v))))], message: `Auch die ${k} wird quadriert: (${k}${v})² = ${k}${v} · ${k}${v}.` },
        { term: [mn(2 * k, varText(mnMul(mn(1, v), mn(1, v))))], message: "Quadrieren heißt mit sich selbst multiplizieren, nicht verdoppeln." },
        { term: [mn(k * k, v)], message: `Auch ${v} wird quadriert.` },
      ] };
    }
    if (level === 2) {
      const v = pick(rng, [a, b]);
      const t = randInt(rng, 0, 3);
      const base = mn(k, v);
      const sq = mnMul(base, base);
      if (t === 0) return { shown: `(−${mnText(base)})²`, value: sq, mistakes: [{ term: [mnNeg(sq)], message: "Die Klammer mit dem Minus wird ganz quadriert: Minus mal Minus ergibt Plus." }, { term: [mn(-k, v + "2")], message: "Auch die Zahl wird quadriert." }] };
      if (t === 1) return { shown: `−(${mnText(base)})²`, value: mnNeg(sq), mistakes: [{ term: [sq], message: "Das Minus steht vor der Klammer – es wird nicht mitquadriert." }] };
      if (t === 2) return { shown: `(−${v})²`, value: mn(1, v + "2"), mistakes: [{ term: [mn(-1, v + "2")], message: `(−${v})² = (−${v}) · (−${v}) – Minus mal Minus ergibt Plus.` }] };
      return { shown: `−(−${mnText(base)})²`, value: mnNeg(sq), mistakes: [{ term: [sq], message: "Erst quadrieren (Ergebnis positiv), dann das Minus davor." }] };
    }
    const t = randInt(rng, 0, 3);
    if (t === 0) return { shown: `(−${a})² · ${b}`, value: mn(1, a + "2" + b), mistakes: [{ term: [mn(-1, a + "2" + b)], message: `(−${a})² ist positiv.` }] };
    if (t === 1) return { shown: `${a}² · (−${b})`, value: mn(-1, a + "2" + b), mistakes: [{ term: [mn(1, a + "2" + b)], message: `Nur ${a} wird quadriert – das Minus vor ${b} bleibt.` }] };
    if (t === 2) return { shown: `(−${k}${a})² · (−${b})`, value: mn(-k * k, a + "2" + b), mistakes: [{ term: [mn(k * k, a + "2" + b)], message: `(−${k}${a})² ist positiv, mal (−${b}) wird es negativ.` }, { term: [mn(-k, a + "2" + b)], message: "Auch die Zahl wird quadriert." }] };
    return { shown: `−(${k}${a})² · ${b}²`, value: mn(-k * k, a + "2" + b + "2"), mistakes: [{ term: [mn(k * k, a + "2" + b + "2")], message: "Das Minus steht vor der Klammer und bleibt." }] };
  };
  const items = retry(() => { const list = [make(), make(), make()]; return new Set(list.map((it) => it.shown)).size === 3 ? list : null; });
  const vars = plVars(...items.map((it) => [it.value]), [mn(1, a + b)]);
  const steps = [st("Vereinfache.",
    items.map((it) => tx(`$${dispTex(it.shown)}$ = `, tgap([it.value], vars, { form: "combined", maxTerms: 1, width: 7, mistakes: it.mistakes }))),
    level === 1 ? `Bei ${items[0].shown}: Was genau steht vor dem ², was multiplizierst du mit sich selbst?` : `Bei den ${items.length} Termen: In ${items[0].shown} gehört das Minus zur Klammer, die quadriert wird, oder steht es davor?`,
    items.map((it) => `${it.shown} = ${mnText(it.value)}`).join("; "),
    [wl("Was wird quadriert?", "Nur was direkt vor dem ² steht – bei einer Klammer die ganze Klammer."), wl("Rechnen", items.map((it) => `${it.shown} = ${mnText(it.value)}`).join("; "))])];
  const wrap = (s: string) => (s.includes(" ") || s.startsWith("−") ? `(${s})` : s);
  const firstProduct = (s: string): string | null => {
    let m = s.match(/^−\((.+?)\)²(.*)$/);
    if (m) return `−(${wrap(m[1])} · ${wrap(m[1])})${m[2]}`;
    m = s.match(/^\((.+?)\)²(.*)$/);
    if (m) return `${wrap(m[1])} · ${wrap(m[1])}${m[2]}`;
    m = s.match(/^(.+?)²(.*)$/);
    if (m) return `${wrap(m[1])} · ${wrap(m[1])}${m[2]}`;
    return null;
  };
  const first0 = firstProduct(items[0].shown);
  if (first0) steps[0].hintRetry = `Bei ${items[0].shown}: Der erste Schritt ist ${first0}.`;
  if (level === 2) {
    steps.push({ ...st("Ist $(-3x)^2$ dasselbe wie $-(3x)^2$? Prüfe mit $x = 2$.", [single(rng, "Nein: $(-3x)^2 = 36$, aber $-(3x)^2 = -36$.", [
      { text: "Ja, das Minus vor der Klammer gehört dazu.", msg: "Bei $-(3x)^2$ wird zuerst $3x$ quadriert, das Minus bleibt davor." },
      { text: "Ja, das Quadrat macht alles positiv.", msg: "Das Quadrat gilt nur für die Klammer. Das Minus davor bleibt." },
    ])], "Setze $x = 2$ ein: Was ergibt $(-3x)^2$, was $-(3x)^2$?", "Für $x = 2$: $(-3x)^2 = (-6)^2 = 36$, aber $-(3x)^2 = -36$.",
      [
        wk("Zahl einsetzen", "Ich setze x = 2 in beide Terme ein, damit ich die Werte vergleichen kann.", ["x = 2"]),
        wk("Erster Term", "In (−3x)² steht das Minus in der Klammer, also wird die ganze Klammer quadriert. Erst −3x = −6, dann (−6)² = (−6) · (−6). Minus mal Minus ergibt Plus.", ["(−3x)² = (−3 · 2)²", "= (−6)² = 36"]),
        wk("Zweiter Term", "In −(3x)² steht das Minus vor der Klammer. Es wird nicht mitquadriert, sondern bleibt davor stehen.", ["−(3x)² = −(3 · 2)²", "= −(6)² = −36"]),
        wk("Vergleichen", "Die Werte sind verschieden.", ["36 ≠ −36"]),
        wk("Ergebnis", "Nein: (−3x)² ist nicht dasselbe wie −(3x)². Es kommt darauf an, ob das Minus in der Klammer oder davor steht."),
      ]), hintRetry: "Setze x = 2 ein: −3x wird dann −6. Quadriere diesen Wert in der Klammer." });
  }
  return { steps };
}

// termrech-aequivalent -------------------------------------------------------------

function termrechAequivalent(level: Level, rng: Rng): Draft {
  const [x, y] = pick(rng, PAIRS);
  const k = randInt(rng, 2, 6), m = randInt(rng, 2, 7);
  interface C { show: string; tip: string; msg?: string }
  let target: { show: string; tip: string };
  let cards: C[];
  if (level === 1) {
    const t = randInt(rng, 0, 2);
    if (t === 0) {
      target = { show: `${k} · (${x} + ${y})`, tip: `${k}(${x}+${y})` };
      cards = [{ show: `${k}${x} + ${k}${y}`, tip: `${k}${x}+${k}${y}` }, { show: `(${y} + ${x}) · ${k}`, tip: `(${y}+${x})*${k}` }, { show: `${k}${y} + ${k}${x}`, tip: `${k}${y}+${k}${x}` },
        { show: `${k}${x} + ${y}`, tip: `${k}${x}+${y}`, msg: `Auch ${y} wird mit ${k} multipliziert.` }, { show: `${k}${x}${y}`, tip: `${k}${x}${y}`, msg: "Die Summe in der Klammer bleibt eine Summe." }, { show: `${k + 1}${x} + ${y}`, tip: `${k + 1}${x}+${y}`, msg: "Setze eine Zahl ein und vergleiche." }];
    } else if (t === 1) {
      target = { show: `${k}${x} + ${m}${x}`, tip: `${k}${x}+${m}${x}` };
      cards = [{ show: `${k + m}${x}`, tip: `${k + m}${x}` }, { show: `${x} · ${k + m}`, tip: `${x}*${k + m}` }, { show: `${m}${x} + ${k}${x}`, tip: `${m}${x}+${k}${x}` },
        { show: `${k * m}${x}`, tip: `${k * m}${x}`, msg: "Beim Zusammenfassen werden die Zahlen addiert." }, { show: `${k + m}${x}²`, tip: `${k + m}${x}^2`, msg: "Beim Addieren entsteht keine Potenz." }, { show: `${k + m}`, tip: `${k + m}`, msg: "Die Variable bleibt stehen." }];
    } else {
      target = { show: `${x} · ${k} · ${y}`, tip: `${x}*${k}*${y}` };
      cards = [{ show: `${k}${x}${y}`, tip: `${k}${x}${y}` }, { show: `${y} · ${k}${x}`, tip: `${y}*${k}${x}` }, { show: `${k}${y}${x}`, tip: `${k}${y}${x}` },
        { show: `${k}${x} + ${y}`, tip: `${k}${x}+${y}`, msg: "Das ist eine Summe, kein Produkt." }, { show: `${k}${x} · ${k}${y}`, tip: `${k}${x}*${k}${y}`, msg: `Die ${k} kommt nur einmal vor.` }, { show: `${k + 1}${x}${y}`, tip: `${k + 1}${x}${y}`, msg: "Setze eine Zahl ein und vergleiche." }];
    }
    const nOk = randInt(rng, 1, 3);
    const ok = shuffle(rng, cards.filter((c) => !c.msg && c.show !== target.show)).slice(0, nOk);
    const no = shuffle(rng, cards.filter((c) => c.msg)).slice(0, randInt(rng, Math.max(1, 4 - ok.length), 5 - ok.length));
    cards = [...ok, ...no];
  } else if (level === 2) {
    const t = randInt(rng, 0, 2);
    if (t === 0) {
      const [d1, d2] = pick(rng, [[2, 2], [2, 3], [3, 2], [2, 4], [3, 3], [2, 5]]);
      const d = d1 * d2;
      target = { show: `$\\frac{${x}}{${d1}} \\cdot \\frac{${y}}{${d2}}$`, tip: `${x}/${d1}*${y}/${d2}` };
      cards = [{ show: `$\\frac{${x}${y}}{${d}}$`, tip: `${x}${y}/${d}` }, { show: `$\\frac{1}{${d}}${x}${y}$`, tip: `${x}${y}/${d}` },
        ...(d === 4 ? [{ show: "0,25" + x + y, tip: `0.25${x}${y}` }] : d === 10 ? [{ show: "0,1" + x + y, tip: `0.1${x}${y}` }] : []),
        { show: `$\\frac{${x}${y}}{${d1 + d2}}$`, tip: `${x}${y}/${d1 + d2}`, msg: "Die Nenner werden multipliziert, nicht addiert." },
        { show: `$\\frac{${x} + ${y}}{${d}}$`, tip: `(${x}+${y})/${d}`, msg: "Die Zähler werden multipliziert." },
        { show: `$\\frac{${x}${y}}{${d1}}$`, tip: `${x}${y}/${d1}`, msg: "Beide Nenner gehören zum Ergebnis." }];
    } else if (t === 1) {
      const d = pick(rng, [3, 5, 7, 9]);
      target = { show: `$\\frac{${x}}{${d}} + \\frac{${x}}{${d}}$`, tip: `${x}/${d}+${x}/${d}` };
      cards = [{ show: `$\\frac{2${x}}{${d}}$`, tip: `2${x}/${d}` }, { show: `$\\frac{2}{${d}}${x}$`, tip: `2${x}/${d}` }, { show: `$2 \\cdot \\frac{${x}}{${d}}$`, tip: `2*${x}/${d}` },
        { show: `$\\frac{2${x}}{${2 * d}}$`, tip: `2${x}/${2 * d}`, msg: "Beim Addieren gleichnamiger Brüche bleibt der Nenner gleich." },
        { show: `$\\frac{${x}^2}{${d * d}}$`, tip: `${x}^2/${d * d}`, msg: "Das wäre das Produkt, nicht die Summe." },
        { show: `$\\frac{${x}}{${2 * d}}$`, tip: `${x}/${2 * d}`, msg: "Zwei gleiche Brüche ergeben das Doppelte, nicht die Hälfte." }];
    } else {
      const kk = pick(rng, [2, 4, 6, 8, 10]);
      target = { show: `$\\frac{1}{2}${x}${y} \\cdot ${kk}$`, tip: `${x}${y}/2*${kk}` };
      cards = [{ show: `${kk / 2 === 1 ? "" : kk / 2}${x}${y}`, tip: `${kk / 2}${x}${y}` }, { show: `$\\frac{${kk}${x}${y}}{2}$`, tip: `${kk}${x}${y}/2` }, { show: `${kk}${x}${y} : 2`, tip: `${kk}${x}${y}/2` },
        { show: `$\\frac{${x}${y}}{${2 * kk}}$`, tip: `${x}${y}/${2 * kk}`, msg: "Mit einer Zahl multiplizierst du nur den Zähler." },
        { show: `${String(kk + 0.5).replace(".", ",")}${x}${y}`, tip: `${kk + 0.5}${x}${y}`, msg: "½ mal eine Zahl ist die Hälfte der Zahl." },
        { show: `$\\frac{${kk}}{2} + ${x}${y}$`, tip: `${kk}/2+${x}${y}`, msg: "Das ist ein Produkt, keine Summe." }];
    }
    const nOk = randInt(rng, 1, 3);
    const ok = shuffle(rng, cards.filter((c) => !c.msg && c.show !== target.show)).slice(0, nOk);
    const no = shuffle(rng, cards.filter((c) => c.msg)).slice(0, randInt(rng, Math.max(1, 4 - ok.length), 5 - ok.length));
    cards = [...ok, ...no];
  } else {
    const t = randInt(rng, 0, 3);
    if (t === 0) {
      target = { show: `(${k}${x})² − ${x} · ${x}`, tip: `(${k}${x})^2-${x}*${x}` };
      cards = [{ show: `${k * k - 1}${x}²`, tip: `${k * k - 1}${x}^2` }, { show: `${k * k}${x}² − ${x}²`, tip: `${k * k}${x}^2-${x}^2` }, { show: `${x}² · ${k * k - 1}`, tip: `${x}^2*${k * k - 1}` },
        { show: `${kv(k - 1, x)}²`, tip: `${k - 1}${x}^2`, msg: `(${k}${x})² = ${k * k}${x}² – auch die ${k} wird quadriert.` },
        { show: `(${k}${x} − ${x})²`, tip: `(${k}${x}-${x})^2`, msg: "Setze eine Zahl ein und vergleiche." },
        { show: `${k * k}${x}² − 2${x}`, tip: `${k * k}${x}^2-2${x}`, msg: `${x} · ${x} = ${x}², nicht 2${x}.` }];
    } else if (t === 1) {
      target = { show: `${x} · (${x} + ${k}) − ${k}${x}`, tip: `${x}(${x}+${k})-${k}${x}` };
      cards = [{ show: `${x}²`, tip: `${x}^2` }, { show: `${x} · ${x}`, tip: `${x}*${x}` }, { show: `${x}² + ${k}${x} − ${k}${x}`, tip: `${x}^2+${k}${x}-${k}${x}` },
        { show: `${x}² − ${k}${x}`, tip: `${x}^2-${k}${x}`, msg: `${x} · (${x} + ${k}) = ${x}² + ${k}${x}.` },
        { show: `${k}${x}²`, tip: `${k}${x}^2`, msg: "Setze eine Zahl ein und vergleiche." },
        { show: `${x}² + ${2 * k}${x}`, tip: `${x}^2+${2 * k}${x}`, msg: `Vor ${k}${x} steht ein Minus.` },
        { show: `2${x}`, tip: `2${x}`, msg: `${x} · ${x} = ${x}².` }];
    } else if (t === 2) {
      target = { show: `2${x} · (${y} + ${x}) − ${x}²`, tip: `2${x}(${y}+${x})-${x}^2` };
      cards = [{ show: `${x}² + 2${x}${y}`, tip: `${x}^2+2${x}${y}` }, { show: `${x} · (${x} + 2${y})`, tip: `${x}(${x}+2${y})` }, { show: `2${x}${y} + ${x}²`, tip: `2${x}${y}+${x}^2` },
        { show: `2${x}${y}`, tip: `2${x}${y}`, msg: `2${x} · ${x} = 2${x}², davon bleibt nach − ${x}² noch ${x}².` },
        { show: `2${x}${y} − ${x}²`, tip: `2${x}${y}-${x}^2`, msg: `Auch ${x} in der Klammer wird mit 2${x} multipliziert.` },
        { show: `3${x}² + 2${x}${y}`, tip: `3${x}^2+2${x}${y}`, msg: `Vor ${x}² steht ein Minus.` }];
    } else {
      target = { show: `(${k}${x})² · ${y} − ${x}² · ${y}`, tip: `(${k}${x})^2*${y}-${x}^2*${y}` };
      cards = [{ show: `${k * k - 1}${x}²${y}`, tip: `${k * k - 1}${x}^2${y}` }, { show: `${y} · ${k * k - 1}${x}²`, tip: `${y}*${k * k - 1}${x}^2` }, { show: `${x}² · (${k * k}${y} − ${y})`, tip: `${x}^2(${k * k}${y}-${y})` },
        { show: `${kv(k - 1, x)}²${y}`, tip: `${k - 1}${x}^2${y}`, msg: `(${k}${x})² = ${k * k}${x}².` },
        { show: `${k * k - 1}${x}${y}`, tip: `${k * k - 1}${x}${y}`, msg: `Das Quadrat von ${x} bleibt.` },
        { show: `${k * k}${x}²${y}`, tip: `${k * k}${x}^2${y}`, msg: `Vergiss − ${x}²${y} nicht.` }];
    }
    const ok = shuffle(rng, cards.filter((c) => !c.msg && c.show !== target.show)).slice(0, randInt(rng, 1, 3));
    const no = shuffle(rng, cards.filter((c) => c.msg)).slice(0, 5 - ok.length);
    cards = [...ok, ...no];
  }
  // Richtig/falsch immer nachrechnen (Einsetzprobe), nicht nur behaupten
  const checked: Card[] = cards.map((c) => ({ text: c.show, ok: eqTip(c.tip, target.tip), msg: c.msg ?? "Setze eine Zahl ein und vergleiche." }));
  // Einsetzprobe für den Lösungsweg: Zahlenpaar wählen, bei dem alle nicht gleichwertigen Kärtchen vom Zielterm abweichen
  const evalTip = (tip: string, X: number, Y: number) => { const t = parseTerm(tip); return t.ok ? evaluateTerm(t.node, { [x]: X, [y]: Y }) : NaN; };
  const pairsXY: [number, number][] = [[2, 3], [3, 2], [2, 5], [3, 4], [4, 3]];
  const [PX, PY] = pairsXY.find(([X, Y]) => cards.every((c, i) => checked[i].ok || Math.abs(evalTip(c.tip, X, Y) - evalTip(target.tip, X, Y)) > 1e-9)) ?? pairsXY[0];
  const fmtNum = (n: number) => String(Math.round(n * 1e4) / 1e4).replace(".", ",").replace("-", "−");
  const withNums = (show: string) => (show.includes("$") ? null : plug(show, x, y, PX, PY));
  const worked: WorkedLine[] = [
    wk("Zahlen einsetzen", `Ob zwei Terme gleichwertig sind, prüfe ich mit der Einsetzprobe: Ich setze für die Variablen dieselben Zahlen ein (${x} = ${PX}, ${y} = ${PY}). Sind die Werte verschieden, sind die Terme sicher nicht gleichwertig.`),
    wk("Zielterm", `Zuerst rechne ich den Wert des Zielterms aus.`, [withNums(target.show) ? `${withNums(target.show)} = ${fmtNum(evalTip(target.tip, PX, PY))}` : `Wert des Zielterms: ${fmtNum(evalTip(target.tip, PX, PY))}`]),
    ...cards.map((c, i) => wk(checked[i].ok ? "Gleicher Wert" : "Anderer Wert", checked[i].ok ? `Bei diesem Kärtchen kommt derselbe Wert heraus. Das spricht dafür, dass es gleichwertig ist (durch Umformen lässt es sich bestätigen).` : `Der Wert ist anders, also ist das Kärtchen nicht gleichwertig. ${c.msg ?? ""}`,
      [
        ...(withNums(c.show) && withNums(c.show) !== fmtNum(evalTip(c.tip, PX, PY)) ? [`${withNums(c.show)} = ${fmtNum(evalTip(c.tip, PX, PY))}`] : []),
        `${fmtNum(evalTip(c.tip, PX, PY))} ${checked[i].ok ? "=" : "≠"} ${fmtNum(evalTip(target.tip, PX, PY))}${withNums(c.show) ? "" : " (Wert des Kärtchens, Wert des Zielterms)"}`,
      ])),
    wk("Ergebnis", `Gleichwertig sind: ${checked.filter((c) => c.ok).map((c) => c.text).join("; ")}.`),
  ];
  return {
    steps: [{ ...st(`Welche Kärtchen sind gleichwertig zu ${target.show}?`, [multi(rng, checked, "Prüfe jedes Kärtchen: Forme um oder setze eine Zahl ein.")],
      level === 3 ? `Löse in ${target.show} Klammern und Quadrate auf und fasse zusammen. Vergleiche dann.` : `Zu ${target.show}: ${target.tip.includes(y) ? `Setze ${x} = 2 und ${y} = 3 ein.` : `Setze ${x} = 2 ein.`} Welche Kärtchen haben denselben Wert?`,
      `Gleichwertig: ${checked.filter((c) => c.ok).map((c) => c.text).join("; ")}.`, worked), hintRetry: (() => {
        const raw = evalTip(target.tip, PX, PY);
        const val = fmtNum(raw);
        const inexact = Math.abs(raw * 1e4 - Math.round(raw * 1e4)) > 1e-6 || Math.abs(raw - Math.round(raw * 1e4) / 1e4) > 1e-12;
        const calc = withNums(target.show);
        const vars = target.tip.includes(y) ? `${x} = ${PX} und ${y} = ${PY}` : `${x} = ${PX}`;
        return calc
          ? `Zielterm: ${calc} ${inexact ? "≈" : "="} ${val}. Welches Kärtchen ergibt auch ${val}?`
          : `Rechne den Zielterm mit ${vars} aus: Er ergibt ${inexact ? "etwa " : ""}${val}. Welches Kärtchen ergibt auch ${val}?`;
      })() }],
  };
}

// ===========================================================================
// 3.5 Ausmultiplizieren einer Klammer

/** geteiltes Rechteck: Höhe links, Breiten oben; Beschriftungen innen */
function areaFig(rng: Rng, h: string | null, w1: string | null, w2: string | null, inner: [string, string] = ["A₁", "A₂"]): Content {
  const W1 = randInt(rng, 6, 9), W2 = randInt(rng, 3, 5), H = randInt(rng, 4, 6);
  // frühere Zeichnung (nur für den Fingerabdruck): halb so große, aber breit angelegte Figur
  const old = fig(W1 + W2 + 4, H + 3, [
    { k: "polygon", points: [[2, 1.5], [2 + W1, 1.5], [2 + W1, 1.5 + H], [2, 1.5 + H]], fill: true, sideLabels: [w1, null, null, h] },
    { k: "polygon", points: [[2 + W1, 1.5], [2 + W1 + W2, 1.5], [2 + W1 + W2, 1.5 + H], [2 + W1, 1.5 + H]], hatch: true, sideLabels: [w2, null, null, null] },
    { k: "text", at: [2 + W1 / 2, 1.5 + H / 2], text: inner[0] },
    { k: "text", at: [2 + W1 + W2 / 2, 1.5 + H / 2], text: inner[1] },
  ]);
  // Neu: Längen halbiert und ohne leeren Rand – die Figur bleibt so schmal, dass sie auf dem Handy mit lesbarer Schrift ohne Scrollen passt
  const a = W1 / 2, b = W2 / 2, c = H / 2;
  const next = fig(a + b, c, [
    { k: "polygon", points: [[0, 0], [a, 0], [a, c], [0, c]], fill: true, sideLabels: [w1, null, null, h] },
    { k: "polygon", points: [[a, 0], [a + b, 0], [a + b, c], [a, c]], hatch: true, sideLabels: [w2, null, null, null] },
    { k: "text", at: [a / 2, c / 2], text: inner[0] },
    { k: "text", at: [a + b / 2, c / 2], text: inner[1] },
  ]) as Extract<Content, { t: "figure" }>;
  next.keyAs = [old];
  return next;
}

// ausmult-flaechenmodell -----------------------------------------------------------

function ausmultFlaechenmodell(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const h = randInt(rng, 3, 9), w1 = pick(rng, [10, 20, 30, 40]), w2 = randInt(rng, 1, 9);
    const unit = pick(rng, ["m", "cm", "dm"]);
    return {
      intro: [tx(`Maße in ${unit}.`), areaFig(rng, String(h), String(w1), String(w2))],
      steps: [{ ...st("Berechne die beiden Teilflächen und die ganze Fläche.", [
        tx("A₁ = ", ng(h * w1, { width: 4, mistakes: [mk(h + w1, "Flächeninhalt: Länge mal Breite.")] }), ` ${unit}²`),
        tx("A₂ = ", ng(h * w2, { width: 4, mistakes: [mk(h + w2, "Flächeninhalt: Länge mal Breite.")] }), ` ${unit}²`),
        tx(`Ganzes Rechteck: ${h} · (${w1} + ${w2}) = `, ng(h * (w1 + w2), { width: 4, mistakes: [mk(h * w1 + w2, `Die ganze Breite ${w1 + w2} wird mit ${h} multipliziert.`)] }), ` ${unit}²`),
      ], `Links ist das Rechteck ${w1} ${unit} breit, rechts ${w2} ${unit}. Wie breit ist es zusammen?`,
      `${h} · (${w1} + ${w2}) = ${h} · ${w1} + ${h} · ${w2} = ${h * w1} + ${h * w2} = ${h * (w1 + w2)}`,
      [wl("Teilflächen", `A₁ = ${h} · ${w1} = ${h * w1}, A₂ = ${h} · ${w2} = ${h * w2}`), wl("Ganzes Rechteck", `${h} · (${w1} + ${w2}) = ${h * (w1 + w2)} = ${h * w1} + ${h * w2}`)]), hintRetry: `Zuerst die ganze Breite: ${w1} + ${w2}. Danach Höhe mal Breite für jede Fläche.` }],
    };
  }
  if (level === 2) {
    const [h, w1, w2] = retry(() => {
      const [p, q, r] = pick(rng, TRIPLES);
      const H = pick(rng, [mn(1, p), mn(randInt(rng, 2, 5)), mn(randInt(rng, 2, 4), p)]);
      const A = pick(rng, [mn(1, q), mn(randInt(rng, 2, 3), q)]);
      const B = pick(rng, [mn(1, r), mn(randInt(rng, 2, 9)), mn(1, p)]);
      if (vkey(A) === vkey(B)) return null;
      const g = gcdN(A.c.n, B.c.n);
      if (g > 1) return null;
      const common = Object.keys(A.e).filter((v) => B.e[v]);
      if (common.length) return null;
      return [H, A, B] as [Mn, Mn, Mn];
    });
    const vars = plVars([h, w1, w2]);
    const A1 = mnMul(h, w1), A2 = mnMul(h, w2);
    const prod = `${plTipOne(h)}(${plTip([w1, w2])})`;
    return {
      intro: [areaFig(rng, mnText(h), mnText(w1), mnText(w2))],
      steps: [{ ...st("Gib die Teilflächen und die ganze Fläche als Produkt und als Summe an.", [
        tx("A₁ = ", tgap([A1], vars, { form: "combined", width: 6, mistakes: [{ term: [h, w1], message: "Flächeninhalt: Höhe mal Breite." }] })),
        tx("A₂ = ", tgap([A2], vars, { form: "combined", width: 6, mistakes: [{ term: [h, w2], message: "Flächeninhalt: Höhe mal Breite." }] })),
        tx("A als Produkt: A = ", tgap(prod, vars, { form: "factored", width: 9, mistakes: [{ term: [mnMul(h, w1), w2], message: `Die ganze Breite ${plText([w1, w2])} wird mit ${mnText(h)} multipliziert.` }] })),
        tx("A als Summe: A = ", tgap([A1, A2], vars, { form: "combined", width: 9, mistakes: [{ term: [mnMul(h, w1), w2], message: "Beide Teilflächen addieren." }] })),
      ], `Die Figur hat ${vars.length} ${vars.length === 1 ? "Variable" : "Variablen"}: Welche Breite gehört zu welcher Teilfläche, was ist die Gesamtbreite?`,
      `A = ${fac(h, true)} · (${plText([w1, w2])}) = ${mnText(A1)} + ${mnText(A2)}`.replace("+ −", "− "),
      [wl("Teilflächen", `A₁ = ${fac(h, true)} · ${fac(w1)} = ${mnText(A1)}, A₂ = ${fac(h, true)} · ${fac(w2)} = ${mnText(A2)}`), wl("Ganzes Rechteck", `${fac(h, true)} · (${plText([w1, w2])}) = ${plText([A1, A2])}`)]), hintRetry: `Für A₁ multiplizierst du ${fac(h, true)} mit ${fac(w1)}. Die ganze Breite ist ${plText([w1, w2])}.` }],
    };
  }
  // Stufe 3: zu einer Summe das Rechteck finden
  const [h, w1, w2] = retry(() => {
    const [p, q] = pick(rng, PAIRS);
    const H = pick(rng, [mn(randInt(rng, 2, 6)), mn(randInt(rng, 2, 6)), mn(randInt(rng, 2, 3), p)]);
    const A = pick(rng, [mn(1, q), mn(randInt(rng, 2, 3), q)]);
    const B = pick(rng, [mn(randInt(rng, 1, 9)), mn(randInt(rng, 1, 3), p === vkey(H) ? q : p)]);
    if (vkey(A) === vkey(B)) return null;
    if (gcdN(A.c.n, B.c.n) > 1) return null;
    if (Object.keys(A.e).some((v) => B.e[v])) return null;
    return [H, A, B] as [Mn, Mn, Mn];
  });
  const vars = plVars([h, w1, w2]);
  const A1 = mnMul(h, w1), A2 = mnMul(h, w2);
  const sum = plText([A1, A2]);
  return {
    intro: [tx(`Das Rechteck hat die Höhe ${mnText(h)} und den Flächeninhalt ${sum}.`), areaFig(rng, mnText(h), null, null, [mnText(A1), mnText(A2)])],
    steps: [{ ...st("Bestimme die beiden Breiten und schreibe die Summe als Produkt.", [
      tx("Breite links: ", tgap([w1], vars, { form: "combined", width: 5, mistakes: [{ term: [A1], message: "Das ist die Fläche. Gesucht ist die Breite: Fläche durch Höhe." }] })),
      tx("Breite rechts: ", tgap([w2], vars, { form: "combined", width: 5, mistakes: [{ term: [A2], message: "Das ist die Fläche. Gesucht ist die Breite: Fläche durch Höhe." }] })),
      tx(`${sum} = `, tgap(`${plTipOne(h)}(${plTip([w1, w2])})`, vars, { form: "factored", width: 9 })),
    ], `Welcher Term mal ${mnText(h)} ergibt ${mnText(A1)}?`,
    `${mnText(A1)} : ${fac(h)} = ${mnText(w1)}, ${mnText(A2)} : ${fac(h)} = ${mnText(w2)}, also ${sum} = ${mnText(h)} · (${plText([w1, w2])})`,
    [wl("Breiten", `${mnText(h)} · ${mnText(w1)} = ${mnText(A1)} und ${mnText(h)} · ${mnText(w2)} = ${mnText(A2)}`), wl("Produkt", `${sum} = ${mnText(h)} · (${plText([w1, w2])})`)]), hintRetry: `Teile die linke Fläche durch die Höhe: ${mnText(A1)} : ${fac(h)}.` }],
  };
}
const gcdN = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcdN(y, x % y));
/** ein Glied als Faktor zum Tippen (Klammer bei negativem Glied) */
const plTipOne = (m: Mn) => (m.c.n < 0 ? `(${plTip([m])})` : plTip([m]));

// ausmult-einfach, -vorzeichen, -potenzen ------------------------------------------

interface AmItem { K: Mn; inner: Pl; behind: boolean }
const amShow = (it: AmItem) => (it.behind ? `(${plText(it.inner)}) · ${fac(it.K)}` : `${fac(it.K, true)} · (${plText(it.inner)})`);
const amTex = (it: AmItem) => (it.behind ? `\\left(${plTex(it.inner)}\\right) \\cdot ${mnTex(it.K)}` : `${mnTex(it.K)} \\cdot \\left(${plTex(it.inner)}\\right)`);
const amValue = (it: AmItem) => plTimes(it.K, it.inner);

function amDraft(items: AmItem[], hint: string, powers: boolean): Draft {
  const vars = plVars(...items.map((it) => [it.K, ...it.inner]));
  const first = items[0];
  const firstProd = `${fac(first.K, true)} · ${fac(first.inner[0])}`;
  return {
    steps: [{ ...st("Multipliziere aus.",
      items.map((it) => {
        const res = amValue(it);
        const mistakes: TermMistake[] = [
          { term: [res[0], ...it.inner.slice(1)], message: `Multipliziere JEDES Glied der Klammer mit ${mnText(it.K)}.` },
          { term: [mnMul(it.K, it.inner[0]), ...it.inner.slice(1).map((t) => mnNeg(mnMul(it.K, t)))], message: [it.K, ...it.inner].some((t) => t.c.n < 0) ? "Prüfe die Vorzeichen: Minus mal Minus ergibt Plus, Minus mal Plus ergibt Minus." : "Prüfe die Vorzeichen: Hier ist alles positiv." },
          { term: [mnNeg(mnMul(it.K, it.inner[0])), ...it.inner.slice(1).map((t) => mnMul(it.K, t))], message: "Prüfe das Vorzeichen des ersten Glieds." },
          { term: [it.K, ...it.inner], message: "Ausmultiplizieren heißt: der Faktor mal jedes Glied – nicht addieren." },
        ];
        return tx(`$${amTex(it)}$ = `, tgap(res, vars, { form: "combined", powers, width: 11, mistakes }));
      }),
      hint,
      items.map((it) => `${amShow(it)} = ${it.inner.map((t, i) => `${i ? " + " : ""}${fac(it.K, i === 0)} · ${fac(t)}`).join("")} = ${plText(amValue(it))}`).join("; "),
      [wl("Distributivgesetz", "a · (b + c) = a · b + a · c: Der Faktor wird mit jedem Glied der Klammer multipliziert."),
        wl("Rechnen", items.map((it) => `${amShow(it)} = ${plText(amValue(it))}`).join("; "))]), hintRetry: powers
        ? `Beginne mit dem ersten Glied der Klammer: ${firstProd}. Zähle darin gleiche Variablen für die Hochzahl.`
        : `Beginne mit dem ersten Glied der Klammer: ${firstProd}. Verfahre mit den übrigen Gliedern genauso.` }],
  };
}

function amItems(make: () => AmItem | null, n: number): AmItem[] {
  return retry(() => {
    const list: AmItem[] = [];
    for (let i = 0; i < n; i++) { const it = retry(make); list.push(it); }
    return new Set(list.map(amShow)).size === n ? list : null;
  });
}

function ausmultEinfach(level: Level, rng: Rng): Draft {
  const [a, b] = pick(rng, PAIRS);
  const make = (): AmItem | null => {
    if (level === 1) {
      const K = mn(randInt(rng, 2, 9));
      const inner = [mn(randInt(rng, 1, 9), a), mn(nz(rng, -9, 9), pick(rng, [b, ""]))];
      return { K, inner: coin(rng, 0.8) ? inner : [inner[1].c.n > 0 ? inner[1] : mnNeg(inner[1]), inner[0]], behind: false };
    }
    if (level === 2) {
      const K = mn(randInt(rng, 1, 4), pick(rng, [a, b]));
      const inner = shuffle(rng, [mn(randInt(rng, 1, 9), pick(rng, [a, b])), mn(randInt(rng, 1, 9))]);
      if (vkey(inner[0]) === vkey(inner[1])) return null;
      return { K, inner, behind: false };
    }
    const K = mn(randInt(rng, 2, 6), pick(rng, [a, b]));
    const inner = [mn(randInt(rng, 2, 9), a), mn(nz(rng, -9, 9), b)];
    return { K, inner, behind: true };
  };
  const its = amItems(make, 3);
  const d = amDraft(its, level === 3 ? `Bei ${amShow(its[0])}: Welche Hochzahlen bekommen die Variablen beim Multiplizieren?` : `Bei ${amShow(its[0])}: In der Klammer stehen ${its[0].inner.length} Glieder. Womit multiplizierst du jedes?`, false);
  if (level === 3) {
    d.steps.push(st("Schreibe $6a + 15$ als Produkt.", [tx("$6a + 15 = $", tgap("3(2a+5)", ["a"], { form: "factored", width: 9, mistakes: [
      { term: "3(2a+15)", message: "Teile jedes Glied durch 3: $15 : 3 = 5$." },
      { term: "3(a+5)", message: "Teile auch die $6a$ durch 3: $6a : 3 = 2a$." },
    ] }))], "Welche Zahl steckt in 6 und 15? Teile 6a und 15 durch sie.", "$6a + 15 = 3(2a + 5)$: $3 \\cdot 2a = 6a$ und $3 \\cdot 5 = 15$.",
      [
        wk("Gemeinsamen Faktor suchen", "Ausklammern ist das Umgekehrte vom Ausmultiplizieren. Ich suche eine Zahl, die in 6a und in 15 steckt. 6 und 15 sind beide durch 3 teilbar.", ["6 = 3 · 2", "15 = 3 · 5"]),
        wk("Jedes Glied durch 3 teilen", "Was nach dem Teilen übrig bleibt, kommt in die Klammer. Auch das a bleibt stehen.", ["6a : 3 = 2a", "15 : 3 = 5"]),
        wk("Klammer schreiben", "Die 3 kommt vor die Klammer, der Rest in die Klammer.", ["6a + 15 = 3 · (2a + 5)"]),
        wk("Probe", "Ich multipliziere die Klammer wieder aus. Es muss der Anfangsterm herauskommen.", ["3 · (2a + 5) = 3 · 2a + 3 · 5 = 6a + 15"]),
        wk("Ergebnis", "6a + 15 = 3(2a + 5)."),
      ]));
  }
  return d;
}

function ausmultVorzeichen(level: Level, rng: Rng): Draft {
  const [a, b] = pick(rng, PAIRS);
  const make = (): AmItem | null => {
    if (level === 1) {
      const K = mn(-randInt(rng, 2, 9));
      const inner = [mn(randInt(rng, 1, 6), pick(rng, [a, b])), mn(nz(rng, -9, 9))];
      return { K, inner, behind: false };
    }
    if (level === 2) {
      const K = mn(-randInt(rng, 1, 5), a);
      const inner = [mn(randInt(rng, 1, 6), b), mn(-randInt(rng, 1, 9))];
      return { K, inner: coin(rng, 0.7) ? inner : [mn(randInt(rng, 1, 9)), mn(-randInt(rng, 1, 6), b)], behind: false };
    }
    const r = (lo: number, hi: number) => randInt(rng, lo, hi);
    return pick(rng, [
      (): AmItem => ({ K: mn(-r(1, 4), a + b), inner: [mn(-r(1, 5), a), mn(r(1, 9))], behind: true }),
      (): AmItem => ({ K: mn(-r(2, 5), a), inner: [mn(r(1, 6), a), mn(-r(1, 6), b)], behind: true }),
      (): AmItem => ({ K: mn(-r(1, 4), a + b), inner: [mn(-1, a), mn(r(2, 6), b)], behind: false }),
      (): AmItem => ({ K: mn(-r(2, 4), b), inner: [mn(-r(1, 5)), mn(r(1, 4), a)], behind: coin(rng) }),
      (): AmItem => ({ K: mn(-r(2, 3), a), inner: [mn(r(1, 4), a), mn(-r(1, 5), b), mn(r(1, 9))], behind: false }),
    ])();
  };
  const its = amItems(make, 3);
  const d = amDraft(its, `Bei ${amShow(its[0])}: Zähle die Minuszeichen im Faktor und in der Klammer. Wie viele sind es?`, false);
  if (level === 2) {
    d.steps.push({ ...st("Warum wird $-3(x - 4)$ zu $-3x + 12$?", [single(rng, "Minus mal Minus ergibt Plus: $-3 \\cdot (-4) = +12$.", [
      { text: "Weil die 4 positiv ist.", msg: "In der Klammer steht $-4$. Erst das Vorzeichen des Faktors macht daraus $+12$." },
      { text: "Weil die 12 zum ersten Glied gehört.", msg: "Das zweite Teilprodukt ist $-3 \\cdot (-4) = +12$." },
    ])], "Bei $-3(x - 4)$: Welches Vorzeichen hat das zweite Glied in der Klammer?", "$-3(x - 4) = -3x + (-3) \\cdot (-4) = -3x + 12$.",
      [
        wk("Jedes Glied einzeln", "Der Faktor −3 vor der Klammer wird mit jedem Glied der Klammer multipliziert, mit dem Vorzeichen. In der Klammer stehen x und −4.", ["−3 · (x − 4) = −3 · x + (−3) · (−4)"]),
        wk("Erstes Glied", "Minus mal Plus ergibt Minus.", ["−3 · x = −3x"]),
        wk("Zweites Glied", "In der Klammer steht −4, das Glied hat also selbst ein Minus. Minus mal Minus ergibt Plus.", ["(−3) · (−4) = +12"]),
        wk("Zusammensetzen", "Beide Teilergebnisse werden addiert.", ["−3x + 12"]),
        wk("Ergebnis", "Aus −3(x − 4) wird −3x + 12, weil −3 · (−4) = +12 ist."),
      ]), hintRetry: "Rechne beim zweiten Glied (−3) · (−4). In der Klammer steht −4, nicht 4." });
  }
  return d;
}

function ausmultPotenzen(level: Level, rng: Rng): Draft {
  const [a, b] = pick(rng, PAIRS);
  const make = (): AmItem | null => {
    if (level === 1) {
      const v = pick(rng, [a, b]);
      const K = mn(1, v);
      const inner = pick(rng, [[mn(1, v), mn(nz(rng, -9, 9))], [mn(randInt(rng, 2, 5), v), mn(nz(rng, -9, 9))], [mn(1, v), mn(nz(rng, -5, 5), v === a ? b : a)]]);
      return { K, inner, behind: false };
    }
    if (level === 2) {
      const v = pick(rng, [a, b]);
      const K = mn(nz(rng, -5, 5), v);
      const inner = [mn(randInt(rng, 1, 4), v + "2"), mn(nz(rng, -6, 6), pick(rng, [v, ""]))];
      return { K, inner, behind: false };
    }
    const K = mn(nz(rng, -4, 4), pick(rng, [a + "2", a + b, a + "2" + b]));
    const inner = [mn(randInt(rng, 1, 5), pick(rng, [a + b, a + "2", b + "2"])), mn(nz(rng, -5, 5), pick(rng, [b, a]))];
    if (vkey(inner[0]) === vkey(inner[1])) return null;
    const res = amValue({ K, inner, behind: false });
    if (res.some((t) => Object.values(t.e).some((e) => e > 4))) return null;
    return { K, inner, behind: coin(rng, 0.25) };
  };
  const its = amItems(make, level === 3 ? 2 : 3);
  const d = amDraft(its, `Bei ${amShow(its[0])}: Welche Hochzahlen addierst du bei gleicher Variable?`, true);
  if (level === 3) {
    d.steps.push({ ...st("Warum ist $x(x + 5)$ nicht $x^2 + 5$?", [single(rng, "Jedes Glied der Klammer wird mit $x$ multipliziert: $x \\cdot 5 = 5x$.", [
      { text: "Weil $x + 5$ nicht multipliziert werden darf.", msg: "Genau das ist der Punkt: Der Faktor $x$ mal jedes Glied ergibt $x^2 + 5x$." },
      { text: "Weil $x \\cdot 5 = 5$ ist.", msg: "$x \\cdot 5 = 5x$ – die Variable bleibt im Produkt stehen." },
    ])], "Bei $x(x + 5)$: Womit wird die $5$ in der Klammer multipliziert?", "$x(x + 5) = x \\cdot x + x \\cdot 5 = x^2 + 5x$.",
      [
        wk("Jedes Glied einzeln", "Der Faktor x vor der Klammer wird mit jedem Glied der Klammer multipliziert, nicht nur mit dem ersten.", ["x · (x + 5) = x · x + x · 5"]),
        wk("Erstes Glied", "x mal x sind zwei Faktoren x, das schreibt man als Potenz.", ["x · x = x²"]),
        wk("Zweites Glied", "x mal 5: Die Variable bleibt im Produkt stehen, die Zahl schreibt man davor.", ["x · 5 = 5x"]),
        wk("Zusammensetzen", "Beide Teile werden addiert. x² und 5x sind nicht gleichartig, deshalb kann man nicht weiter zusammenfassen.", ["x² + 5x"]),
        wk("Ergebnis", "x(x + 5) = x² + 5x, nicht x² + 5."),
      ]), hintRetry: "Bei x(x + 5): Multipliziere den Faktor x zuerst mit der 5: x · 5." });
  }
  return d;
}

// ausmult-tabelle ------------------------------------------------------------------

function ausmultTabelle(level: Level, rng: Rng): Draft {
  const [a, b] = pick(rng, PAIRS);
  let Ks: Mn[], inner: Pl;
  if (level === 1) {
    Ks = [mn(randInt(rng, 2, 9))];
    inner = [mn(randInt(rng, 1, 9), a), mn(nz(rng, -9, 9), pick(rng, [b, ""]))];
  } else if (level === 2) {
    Ks = [mn(nz(rng, -4, 4), pick(rng, [a, b]))];
    inner = [mn(randInt(rng, 1, 6), a), mn(nz(rng, -6, 6), b), mn(nz(rng, -9, 9))];
  } else {
    const k1 = mn(randInt(rng, 2, 5), a), k2 = mn(-randInt(rng, 1, 4), b);
    Ks = [k1, k2];
    inner = [mn(1, a), mn(nz(rng, -5, 5), b), mn(nz(rng, -9, 9))];
  }
  const vars = plVars(Ks, inner);
  const head: Inline[][] = [["$\\cdot$"], ...inner.map((t) => [`$${mnTex(t)}$`])];
  if (level === 3) head.push(["Ergebnis"]);
  const rows: Inline[][][] = Ks.map((K) => [
    [`$${mnTex(K)}$`],
    ...inner.map((t) => [tgap([mnMul(K, t)], vars, { form: "combined", maxTerms: 1, width: 5, mistakes: [
      { term: [mnNeg(mnMul(K, t))], message: "Prüfe das Vorzeichen." },
      { term: [K, t], message: "In die Zelle kommt das Produkt aus Zeile und Spalte." },
    ] })] as Inline[]),
    ...(level === 3 ? [[tgap(plTimes(K, inner), vars, { form: "combined", width: 10 })] as Inline[]] : []),
  ]);
  const content: Content[] = [{ t: "table", head, rows }];
  if (level < 3) content.push(tx(`$${mnTex(Ks[0])} \\cdot \\left(${plTex(inner)}\\right)$ = `, tgap(plTimes(Ks[0], inner), vars, { form: "combined", width: 11, mistakes: [
    { term: [mnMul(Ks[0], inner[0]), ...inner.slice(1)], message: "Alle Teilprodukte aus der Tabelle gehören dazu." },
  ] })));
  const shown = Ks.map((K) => `${fac(K, true)} · (${plText(inner)}) = ${plText(plTimes(K, inner))}`).join("; ");
  return {
    steps: [st(level === 3 ? "Fülle die Tabelle aus und gib für jede Zeile das Ergebnis an." : "Fülle die Tabelle aus und schreibe das Ergebnis.", content,
      `In der Tabelle stehen ${inner.length} Spalten. Was rechnest du in die Zelle aus ${fac(Ks[0], true)} und ${mnText(inner[0])}?`,
      shown,
      [wl("Teilprodukte", Ks.map((K) => inner.map((t) => `${fac(K, true)} · ${fac(t)} = ${mnText(mnMul(K, t))}`).join(", ")).join("; ")), wl("Ergebnis", shown)])],
  };
}

// ausmult-kopfrechnen --------------------------------------------------------------

function ausmultKopfrechnen(level: Level, rng: Rng): Draft {
  const g = (answer: number, extra: Partial<NumberGap> = {}) => ng(answer, { width: 4, ...extra });
  if (level <= 2) {
    const plus = level === 1;
    const base = pick(rng, plus ? [100, 100, 200, 1000] : [100, 100, 50, 200, 1000]);
    const d = plus ? randInt(rng, 1, base === 1000 ? 9 : 5) : randInt(rng, 1, base === 50 ? 2 : 3);
    const n = plus ? base + d : base - d;
    const b = randInt(rng, 12, base === 1000 ? 19 : 89);
    const swap = coin(rng, 0.5);
    const op = plus ? "+" : "-";
    const res = n * b;
    const math: Content = swap
      ? { t: "math", tex: `${b} \\cdot ${n} = ${b} \\cdot (${base} ${op} \\slot{0}) = \\slot{1} ${op} \\slot{2} = \\slot{3}`, slots: [g(d), g(base * b), g(d * b), g(res, { mistakes: [mk(base * b + (plus ? d : -d), `Auch ${d} wird mit ${b} multipliziert.`), mk(base * b + (plus ? -d * b : d * b), plus ? "Hier wird subtrahiert." : "Hier wird addiert.")] })] }
      : { t: "math", tex: `${n} \\cdot ${b} = (${base} ${op} \\slot{0}) \\cdot ${b} = \\slot{1} ${op} \\slot{2} = \\slot{3}`, slots: [g(d), g(base * b), g(d * b), g(res, { mistakes: [mk(base * b + (plus ? d : -d), `Auch ${d} wird mit ${b} multipliziert.`), mk(base * b + (plus ? -d * b : d * b), plus ? "Hier wird subtrahiert." : "Hier wird addiert.")] })] };
    return {
      steps: [{ ...st(`Rechne ${swap ? `${b} · ${n}` : `${n} · ${b}`} geschickt im Kopf.`, [math],
        `Welche runde Zahl liegt direkt bei ${n}? Liegt ${n} darüber oder darunter, und wie weit davon entfernt?`,
        `(${base} ${plus ? "+" : "−"} ${d}) · ${b} = ${fmtN(base * b)} ${plus ? "+" : "−"} ${d * b} = ${fmtN(res)}`,
        [wl("Zerlegen", `${n} = ${base} ${plus ? "+" : "−"} ${d}`), wl("Ausmultiplizieren", `${base} · ${b} = ${fmtN(base * b)}, ${d} · ${b} = ${d * b}, zusammen ${fmtN(res)}`)]), hintRetry: `${n} liegt nahe bei ${base}. Schreibe ${n} als ${base} ${plus ? "plus" : "minus"} eine kleine Zahl und multipliziere dann jeden Teil mit ${b}.` }],
    };
  }
  if (coin(rng)) {
    // Dezimalzahl nahe 1
    const plus = coin(rng);
    const d = pick(rng, [0.02, 0.01, 0.05, 0.04]);
    const n = plus ? 1 + d : 1 - d;
    const b = pick(rng, [150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 900]);
    const part = Math.round(d * b * 100) / 100;
    const res = Math.round(n * b * 100) / 100;
    const op = plus ? "+" : "-";
    return {
      steps: [st(`Rechne ${String(n).replace(".", ",")} · ${b} geschickt im Kopf.`, [{
        t: "math", tex: `${String(n).replace(".", "{,}")} \\cdot ${b} = (1 ${op} \\slot{0}) \\cdot ${b} = \\slot{1} ${op} \\slot{2} = \\slot{3}`,
        slots: [g(d, { decimal: true }), g(b, { decimal: true }), g(part, { decimal: true }), g(res, { decimal: true, mistakes: [mk(b + (plus ? d : -d), `Auch ${String(d).replace(".", ",")} wird mit ${b} multipliziert.`)] })],
      }], `Wie weit liegt ${String(n).replace(".", ",")} von 1 entfernt, und in welche Richtung?`,
      `(1 ${plus ? "+" : "−"} ${String(d).replace(".", ",")}) · ${b} = ${b} ${plus ? "+" : "−"} ${String(part).replace(".", ",")} = ${String(res).replace(".", ",")}`,
      (() => {
        const D = (v: number) => String(v).replace(".", ",");
        return [
          wk("Zerlegen", `${D(n)} liegt nahe bei 1. Ich schreibe ${D(n)} als 1 ${plus ? "+" : "−"} ${D(d)}. Mit 1 lässt sich leicht rechnen.`, [`${D(n)} = 1 ${plus ? "+" : "−"} ${D(d)}`]),
          wk("Ausmultiplizieren", `Ich multipliziere beide Teile mit ${b}. Die 1 ändert die Zahl nicht.`, [`${D(n)} · ${b} = (1 ${plus ? "+" : "−"} ${D(d)}) · ${b}`, `= 1 · ${b} ${plus ? "+" : "−"} ${D(d)} · ${b}`]),
          wk("Teilprodukte", `${D(d)} · ${b} ist der kleine Teil.`, [`1 · ${b} = ${b}`, `${D(d)} · ${b} = ${D(part)}`]),
          wk("Zusammen", plus ? "Der kleine Teil wird addiert." : "Der kleine Teil wird subtrahiert.", [`${b} ${plus ? "+" : "−"} ${D(part)} = ${D(res)}`]),
          wk("Ergebnis", `${D(n)} · ${b} = ${D(res)}.`),
        ];
      })())],
    };
  }
  // Zerlegung selbst wählen: nächste Hunderter- bzw. Zehnerzahl, Rechenzeichen wählen
  const tens = coin(rng);
  const base = tens ? pick(rng, [20, 30, 40, 50, 60, 70, 80, 90]) : pick(rng, [100, 200, 300]);
  const d = randInt(rng, 1, 2);
  const plus = coin(rng);
  const n = plus ? base + d : base - d;
  // der andere Faktor liegt nicht selbst nahe an einer Zehnerzahl (sonst wäre er die bessere Wahl)
  const b = pick(rng, tens ? [13, 14, 15, 16, 17] : [13, 14, 15, 16, 17, 23, 24, 25, 26, 27]);
  const opSel = () => sel(["+", "−"], plus ? 0 : 1, [{ option: plus ? 1 : 0, message: `Liegt ${n} über oder unter ${base}?` }]);
  return {
    steps: [st(`Rechne ${n} · ${b} geschickt. Zerlege ${n} mit der nächsten ${tens ? "Zehnerzahl" : "Hunderterzahl"}.`, [{
      t: "math", tex: `${n} \\cdot ${b} = (\\slot{0} \\slot{1} \\slot{2}) \\cdot ${b} = \\slot{3} \\slot{4} \\slot{5} = \\slot{6}`,
      slots: [g(base), opSel(), g(d), g(base * b), opSel(), g(d * b), g(n * b)],
    }], `Welche ${tens ? "Zehnerzahl" : "Hunderterzahl"} liegt am nächsten an ${n}? Wie weit ist ${n} davon entfernt?`,
    `${n} = ${base} ${plus ? "+" : "−"} ${d}; (${base} ${plus ? "+" : "−"} ${d}) · ${b} = ${base * b} ${plus ? "+" : "−"} ${d * b} = ${n * b}`,
    [
      wk("Nächste Zahl suchen", `${n} liegt nahe bei ${base}, nur ${d} entfernt. Mit ${base} lässt sich leichter rechnen.`, [`${n} ${plus ? ">" : "<"} ${base}`, `Abstand: ${d}`]),
      wk("Zerlegen", `Weil ${n} ${plus ? "über" : "unter"} ${base} liegt, steht dazwischen ein ${plus ? "Plus" : "Minus"}.`, [`${n} = ${base} ${plus ? "+" : "−"} ${d}`]),
      wk("Ausmultiplizieren", `Ich multipliziere beide Teile mit ${b}.`, [`(${base} ${plus ? "+" : "−"} ${d}) · ${b} = ${base} · ${b} ${plus ? "+" : "−"} ${d} · ${b}`, `${base} · ${b} = ${base * b}`, `${d} · ${b} = ${d * b}`]),
      wk("Zusammen", plus ? "Beide Teile werden addiert." : "Der kleine Teil wird abgezogen.", [`${base * b} ${plus ? "+" : "−"} ${d * b} = ${n * b}`]),
      wk("Ergebnis", `${n} · ${b} = ${n * b}.`),
    ])],
  };
}

// ausmult-zusammenfassen -----------------------------------------------------------

/** Summand eines Terms: Glied allein (inner fehlt) oder Faktor mal Klammer */
interface AzPart { K: Mn; inner?: Pl }

function azShow(parts: AzPart[]): string {
  return parts.map((pt, i) => {
    const sign = pt.K.c.n < 0 ? (i === 0 ? "−" : " − ") : i === 0 ? "" : " + ";
    const absK = { c: Q(Math.abs(pt.K.c.n), pt.K.c.d), e: pt.K.e };
    if (!pt.inner) return sign + mnText(absK);
    const kText = varText(absK) || absK.c.n !== 1 || absK.c.d !== 1 ? mnText(absK) : "";
    return `${sign}${kText}(${plText(pt.inner)})`;
  }).join("");
}
const azOpen = (parts: AzPart[]): Pl => parts.flatMap((pt) => (pt.inner ? plTimes(pt.K, pt.inner) : [pt.K]));

function ausmultZusammenfassen(level: Level, rng: Rng): Draft {
  interface It { shown: string; open: Pl; mistakes: TermMistake[] }
  const make = (): It | null => {
    const [a, b] = pick(rng, PAIRS);
    const r = (lo: number, hi: number) => randInt(rng, lo, hi);
    const pats: (() => AzPart[])[] = level === 1 ? [
      () => [{ K: mn(r(2, 6)), inner: [mn(1, a), mn(nz(rng, -9, 9))] }, { K: mn(nz(rng, -7, 9), a) }],
      () => [{ K: mn(r(1, 9), a) }, { K: mn(r(2, 6)), inner: [mn(1, a), mn(-r(1, 9))] }],
      () => [{ K: mn(r(2, 5)), inner: [mn(1, a), mn(r(1, 5), b)] }, { K: mn(nz(rng, -6, 6), b) }],
      () => [{ K: mn(r(2, 12)) }, { K: mn(r(2, 5)), inner: [mn(r(1, 3), a), mn(-r(1, 9))] }],
    ] : level === 2 ? [
      () => [{ K: mn(r(2, 6)), inner: [mn(1, a), mn(-r(1, 9))] }, { K: mn(-r(2, 5)), inner: [mn(1, a), mn(r(1, 9))] }],
      () => [{ K: mn(r(2, 6)), inner: [mn(1, a), mn(-r(1, 9))] }, { K: mn(r(2, 5)), inner: [mn(r(1, 3), a), mn(r(1, 9))] }],
      () => [{ K: mn(r(3, 12)) }, { K: mn(-r(2, 5)), inner: [mn(r(2, 4), a), mn(-r(1, 9))] }],
      () => [{ K: mn(-r(2, 4)), inner: [mn(1, a), mn(r(1, 6))] }, { K: mn(r(2, 5)), inner: [mn(2, a), mn(-r(1, 6))] }],
      () => [{ K: mn(r(2, 5)), inner: [mn(1, a), mn(r(1, 4), b)] }, { K: mn(-r(2, 4)), inner: [mn(1, a), mn(-r(1, 4), b)] }],
      () => [{ K: mn(r(2, 6)), inner: [mn(1, a), mn(-r(1, 9))] }, { K: mn(-r(1, 5), a) }, { K: mn(nz(rng, -9, 9)) }],
    ] : [
      () => [{ K: mn(1, a), inner: [mn(1, a), mn(r(1, 6))] }, { K: mn(-r(2, 3), a), inner: [mn(1, a), mn(nz(rng, -5, 5))] }],
      () => [{ K: mn(r(2, 3), a), inner: [mn(1, a), mn(-r(1, 5))] }, { K: mn(1, a), inner: [mn(r(1, 6)), mn(-1, a)] }],
      () => [{ K: mn(1, a), inner: [mn(1, a), mn(r(1, 4), b)] }, { K: mn(-1, b), inner: [mn(r(1, 4), a), mn(-1, b)] }],
      () => [{ K: mn(-1, a), inner: [mn(1, a), mn(-r(1, 6))] }, { K: mn(-r(2, 3)), inner: [mn(1, a + "2"), mn(-r(1, 6), a)] }],
      () => [{ K: mn(r(2, 4), a), inner: [mn(1, a), mn(r(1, 5))] }, { K: mn(-r(2, 5)), inner: [mn(1, a + "2"), mn(r(1, 9))] }],
    ];
    const parts = pick(rng, pats)();
    const open = azOpen(parts);
    if (plCollect(open).length === 0) return null;
    const mistakes: TermMistake[] = [];
    parts.forEach((pt, i) => {
      if (!pt.inner) return;
      const other = (fn: (q: AzPart) => Pl) => parts.flatMap((q, j) => (j === i ? fn(q) : q.inner ? plTimes(q.K, q.inner) : [q.K]));
      mistakes.push({ term: plCollect(other((q) => [mnMul(q.K, q.inner![0]), ...q.inner!.slice(1)])), message: `Multipliziere jedes Glied der Klammer mit ${mnText(pt.K)}.` });
      if (pt.K.c.n < 0) mistakes.push({ term: plCollect(other((q) => [mnMul(q.K, q.inner![0]), ...q.inner!.slice(1).map((t) => mnMul(mnNeg(q.K), t))])), message: "Der Faktor vor der Klammer ist negativ – das gilt für jedes Glied der Klammer." });
    });
    // Strich vor Punkt: „7 − 4(2a − 3)“ als (7 − 4) · (2a − 3) gerechnet
    const [p0, p1] = parts;
    if (!p0.inner && !varText(p0.K) && p1?.inner) {
      const k0 = p0.K.c.n / p0.K.c.d, k1 = p1.K.c.n / p1.K.c.d;
      mistakes.push({ term: plCollect([...plTimes(mn(k0 + k1), p1.inner), ...azOpen(parts.slice(2))]), message: `Punkt vor Strich: Rechne zuerst ${mnText(p1.K)} · (${plText(p1.inner)}) aus – erst dann kommt ${mnText(p0.K)} dazu.` });
    }
    return { shown: azShow(parts), open, mistakes };
  };
  const items = retry(() => { const l = [retry(make), retry(make)]; return l[0].shown !== l[1].shown ? l : null; });
  const vars = plVars(...items.map((it) => it.open));
  const steps = [st("Multipliziere aus und fasse zusammen.",
    items.map((it) => tx(`$${dispTex(it.shown)}$ = `, tgap(plSort(plCollect(it.open)), vars, { form: "combined", width: 11, mistakes: it.mistakes }))),
    `Bei den ${items.length} Termen: In ${items[0].shown} welcher Faktor steht vor der Klammer, auf welche Glieder wirkt er?`,
    items.map((it) => `${it.shown} = ${plText(it.open)} = ${plText(plSort(plCollect(it.open)))}`).join("; "),
    [wl("Ausmultiplizieren", items.map((it) => `${it.shown} = ${plText(it.open)}`).join("; ")), wl("Zusammenfassen", items.map((it) => `${plText(it.open)} = ${plText(plSort(plCollect(it.open)))}`).join("; "))])];
  const expanded0 = plText(items[0].open);
  const answer0 = plText(plSort(plCollect(items[0].open)));
  if (expanded0 !== answer0) steps[0].hintRetry = `Bei ${items[0].shown}: Multipliziere zuerst alle Klammern aus. Danach fasst du gleiche Glieder zusammen.`;
  if (level === 3) {
    steps.push({ ...st("Finde den Fehler: $5(2a + 3) = 10a + 3$.", [single(rng, "Die 3 wurde nicht mit 5 multipliziert: $5 \\cdot 3 = 15$.", [
      { text: "Das $a$ darf nicht mit 5 multipliziert werden.", msg: "Beim Ausmultiplizieren wird jedes Glied der Klammer mit dem Faktor multipliziert – auch $2a$." },
      { text: "Statt $10a$ muss $7a$ stehen.", msg: "Die Zahlen vor dem $a$ werden multipliziert: $5 \\cdot 2 = 10$." },
    ])], "Bei $5(2a + 3)$: Wurde jedes Glied der Klammer mit 5 multipliziert?", "$5(2a + 3) = 10a + 15$.",
      [
        wk("Jedes Glied einzeln", "Beim Ausmultiplizieren wird der Faktor 5 mit jedem Glied der Klammer multipliziert. In der Klammer stehen 2a und 3.", ["5 · (2a + 3) = 5 · 2a + 5 · 3"]),
        wk("Erstes Glied", "Die Zahlen werden multipliziert, das a bleibt stehen. Das stimmt in der Aufgabe.", ["5 · 2a = 10a"]),
        wk("Zweites Glied", "Auch die 3 wird mit 5 multipliziert. Genau hier steckt der Fehler: In der Aufgabe blieb sie unverändert.", ["5 · 3 = 15", "nicht 3"]),
        wk("Richtig zusammensetzen", "Beide Teilergebnisse werden addiert.", ["5(2a + 3) = 10a + 15"]),
        wk("Ergebnis", "Fehler: Die 3 wurde nicht mit 5 multipliziert. Richtig ist 10a + 15."),
      ]), hintRetry: "Rechne bei 5(2a + 3) zuerst 5 · 3 getrennt aus. Vergleiche das Ergebnis dann mit der 3 in der Aufgabe." });
  }
  return { steps };
}

// ===========================================================================
// Export

const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: ALL, generate });

export const k8TermeBlocks: BlockDef[] = texFixBlocks([
  block("termaufst-text-zuordnen", termaufstTextZuordnen),
  block("termaufst-sachsituation", termaufstSachsituation),
  block("termaufst-figur", termaufstFigur),
  block("termaufst-wert", termaufstWert),
  block("termaufst-deuten", termaufstDeuten),
  block("termadd-gleichartig", termaddGleichartig),
  block("termadd-zusammenfassen", termaddZusammenfassen),
  block("termadd-potenzen", termaddPotenzen),
  block("termadd-klammern", termaddKlammern),
  block("termadd-laengen", termaddLaengen),
  block("termadd-fehler", termaddFehler),
  block("termmul-zahl", termmulZahl),
  block("termmul-produkte", termmulProdukte),
  block("termmul-potenzen", termmulPotenzen),
  block("termmul-faktor-finden", termmulFaktorFinden),
  block("termmul-figuren", termmulFiguren),
  block("termmul-fehler", termmulFehler),
  block("termrech-vorrang", termrechVorrang),
  block("termrech-struktur", termrechStruktur),
  block("termrech-worte", termrechWorte),
  block("termrech-quadrat", termrechQuadrat),
  block("termrech-aequivalent", termrechAequivalent),
  block("ausmult-flaechenmodell", ausmultFlaechenmodell),
  block("ausmult-einfach", ausmultEinfach),
  block("ausmult-vorzeichen", ausmultVorzeichen),
  block("ausmult-potenzen", ausmultPotenzen),
  block("ausmult-tabelle", ausmultTabelle),
  block("ausmult-kopfrechnen", ausmultKopfrechnen),
  block("ausmult-zusammenfassen", ausmultZusammenfassen),
], { units: false });
