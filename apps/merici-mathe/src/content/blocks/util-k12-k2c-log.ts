// Jahrgang 12/13 · Kapitel 2.9 (eA): Logistisches Wachstum – 7 Blöcke
// logw-modell-graph, logw-parameter, logw-parameter-k, logw-funktionswert-zeitpunkt, logw-geschwindigkeit-wendepunkt,
// logw-sachkontext, logw-eigenschaften-begruenden. Modell f(t) = S/(1 + a·e^(−kt)); f′ wird vorgegeben, nie abgefragt.
// Siehe scratchpad q/DESIGN-KAP2.md (2.9).

import type { BlockDef, Content, Rng, Step } from "../types";
import { m } from "@schule/luecken/src/content/math";
import { multiChoice } from "./util-common";
import {
  N, Tc, blk, byLevel, choiceOf, cl, coin, expTex, fm, logiD, logiFn, logiRhs, logiVal, logiW, pick, pm, randInt, retry, sample, selGap, shuffle,
  step, text, tm, tx, wl, type Logi, type Opt,
} from "./util-k12-k2c";

export const logBlocks: BlockDef[] = [];
const W = (title: string, t: string, math?: string) => wl(title, t, math);
const r1 = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
/** Schritt mit zweitem Tipp (hintRetry, nach dem ersten Fehler) */
const hr = (s: Step, hintRetry: string): Step => ({ ...s, hintRetry });

// ---------------------------------------------------------------------------
// Kontexte (Funktionsbuchstabe, Einheit, Zeit aus dem Kontext)

interface LCtx { key: string; f: string; unit: string; tx: string; tU: string; t1: string; short: string; noun: string; S: number[]; k: number[] }
const LC: LCtx[] = [
  { key: "geruecht", f: "N", unit: "Personen", tx: "\\text{Personen}", tU: "Tagen", t1: "Tag", short: "d", noun: "die Zahl der Personen, die das Gerücht kennen", S: [200, 300, 500, 800, 1000], k: [0.3, 0.5, 0.7, 1] },
  { key: "hefe", f: "Z", unit: "Mio. Zellen", tx: "\\text{Mio. Zellen}", tU: "Stunden", t1: "Stunde", short: "h", noun: "die Zahl der Hefezellen in der Kultur (in Millionen)", S: [40, 50, 100, 200, 250], k: [0.25, 0.5, 0.8] },
  { key: "pflanze", f: "h", unit: "cm", tx: "\\text{cm}", tU: "Tagen", t1: "Tag", short: "d", noun: "die Höhe der Pflanze (in cm)", S: [60, 80, 100, 120, 200], k: [0.1, 0.15, 0.2, 0.25, 0.4] },
  { key: "app", f: "N", unit: "Tsd. Nutzer", tx: "\\text{Tsd. Nutzer}", tU: "Wochen", t1: "Woche", short: "Wo.", noun: "die Zahl der Nutzer der App (in Tausend)", S: [50, 100, 200, 400], k: [0.3, 0.5, 0.8] },
  { key: "grippe", f: "K", unit: "Personen", tx: "\\text{Personen}", tU: "Tagen", t1: "Tag", short: "d", noun: "die Zahl der Erkrankten", S: [300, 400, 500, 600, 800], k: [0.3, 0.4, 0.5] },
];
const A_POOL = [3, 4, 9, 19, 24, 49, 99];
const dec1 = (v: number) => Math.abs(v * 10 - Math.round(v * 10)) < 1e-9;

/** S, a, k so, dass f(0) = S/(1 + a) höchstens eine Nachkommastelle hat */
function model(rng: Rng, c: LCtx, o: { a?: number[]; k?: number[]; minF0?: number } = {}): Logi {
  return retry(() => {
    const S = pick(rng, c.S), a = pick(rng, o.a ?? A_POOL), k = pick(rng, o.k ?? c.k);
    const f0 = S / (1 + a);
    return dec1(f0) && f0 >= (o.minF0 ?? 0.5) ? { S, a, k } : null;
  });
}
const nc = (c: LCtx) => c.noun + (c.noun.includes(",") ? "," : "");
const nameT = (c: LCtx) => `${c.f}(t)`;
const header = (c: LCtx, mm: Logi) => ({ t: "math", tex: logiTexT(c, mm) }) as Content;
const logiTexT = (c: LCtx, mm: Logi) => `${c.f}(t)=${logiRhs(mm, "t")}`;
const unitNote = (c: LCtx) => `t in ${c.tU}`;
const noteText = (c: LCtx) => text(`${c.f}(t) beschreibt ${c.noun} (${unitNote(c)}).`);

// ===========================================================================
// 1. logw-modell-graph

type GT = "exp" | "lim" | "log";
const NAME: Record<GT, string> = { exp: "exponentielles Wachstum", lim: "begrenztes Wachstum", log: "logistisches Wachstum" };
const SIT: Record<GT, string[]> = {
  log: ["Eine Hefekultur wächst zuerst kaum, dann sehr schnell, und das Wachstum flacht schließlich ab.", "Ein Gerücht in einem Dorf: Erst wissen es wenige, dann spricht es sich rasch herum, am Ende kennen es fast alle.", "Eine Sonnenblume wächst zuerst langsam, dann kräftig und am Ende kaum noch.", "Eine neue App gewinnt zunächst langsam Nutzer, dann sehr schnell, bis fast alle Interessierten dabei sind."],
  lim: ["Ein Akku wird geladen: Zu Beginn steigt der Ladestand schnell, kurz vor Schluss kaum noch.", "Ein Becken wird gefüllt, wobei der Zufluss mit steigendem Wasserstand kleiner wird; der Wasserstand nähert sich einer Höchstmarke.", "Beim Vokabellernen steigt die Zahl der gelernten Wörter anfangs schnell, später nur noch langsam bis zu einer Obergrenze."],
  exp: ["Ein Kapital wächst über viele Jahre mit festem Zinssatz.", "Eine Bakterienkultur mit reichlich Nahrung verdoppelt ihre Zahl in gleichen Zeitabständen.", "Zu Beginn einer Epidemie verdoppelt sich die Zahl der Infizierten in gleichen Zeitabständen."],
};
const WHY: Record<GT, string[]> = {
  log: ["Der Graph ist S-förmig und hat einen Wendepunkt.", "Der Zuwachs ist zuerst klein, wird dann am größten und nimmt wieder ab.", "Der Graph hat einen Wendepunkt und eine waagerechte Asymptote."],
  lim: ["Der Graph steigt immer langsamer und hat keinen Wendepunkt.", "Der Graph ist durchgehend nach unten gekrümmt und nähert sich einer Obergrenze.", "Der Zuwachs ist am Anfang am größten und nimmt dann ständig ab."],
  exp: ["Der Graph steigt immer steiler und hat keine Obergrenze.", "Der Graph ist durchgehend nach oben gekrümmt.", "Der Zuwachs wird immer größer."],
};
function curve(rng: Rng, t: GT): { fn: string; label: string } {
  if (t === "exp") { const k = pick(rng, [0.3, 0.35, 0.4]); const c = cl(10 / Math.exp(k * 10) * pick(rng, [0.9, 1])); return { fn: `${c}*exp(${k}*x)`, label: "" }; }
  if (t === "lim") { const k = pick(rng, [0.25, 0.3, 0.4]); const s = pick(rng, [8, 9, 10]); return { fn: `${s}*(1-exp(-${k}*x))`, label: "" }; }
  const k = pick(rng, [0.6, 0.7, 0.8]), a = pick(rng, [30, 40, 50]); const s = pick(rng, [8, 9, 10]);
  return { fn: `${s}/(1+${a}*exp(-${k}*x))`, label: "" };
}
const cardCoord = (fn: string): Content => ({ t: "coord", xMin: 0, xMax: 10, yMin: 0, yMax: 10, xStep: 5, yStep: 5, graphs: [{ fn }] });
const ROM = ["I", "II", "III"];

function modellGraph(rng: Rng, level: 1 | 2 | 3) {
  if (level === 3) return modellZuordnen(rng);
  const t = pick(rng, ["exp", "lim", "log"] as GT[]);
  const sit = pick(rng, SIT[t]);
  const order = shuffle(rng, ["exp", "lim", "log"] as GT[]);
  const curves = order.map((o) => curve(rng, o));
  const right = order.indexOf(t);
  const cards = curves.map((c) => cardCoord(c.fn));
  const gMist = (own: GT) => (own === "exp" ? "Dieser Graph wächst immer steiler, ohne Obergrenze." : own === "lim" ? "Dieser Graph steigt am Anfang am stärksten und hat keinen Wendepunkt." : "Dieser Graph ist S-förmig.");
  const pick1: Content = { t: "choice", options: ROM, cards, answer: [right], mistakes: order.map((o, i) => (i === right ? null : { option: i, message: gMist(o), why: "Vergleiche den Verlauf des Graphen mit der Beschreibung.", next: "Wo wächst der Bestand am schnellsten: am Anfang, in der Mitte oder am Ende?", row: 0, short: "Der Verlauf passt nicht." })).filter((x): x is NonNullable<typeof x> => !!x) };
  if (level === 1) {
    const s1 = step("Welcher Graph passt zur Beschreibung?", [text(sit), pick1], "Wo wächst der Bestand am schnellsten: am Anfang, in der Mitte oder am Ende?", `Graph ${ROM[right]}`,
      [W("Verlauf beschreiben", sit), W("Zuordnen", `Passend ist der Graph ${ROM[right]} (${NAME[t]}).`)]);
    const good = pick(rng, WHY[t]);
    const bad = (["exp", "lim", "log"] as GT[]).filter((x) => x !== t).flatMap((x) => WHY[x]);
    const wrongOpts: Opt[] = sample(rng, bad, 3).map((w) => ({ text: w, message: "Diese Eigenschaft gehört zu einer anderen Wachstumsart.", why: "Die Eigenschaft passt nicht zum gewählten Graphen.", next: "Prüfe die Krümmung: Gibt es einen Wendepunkt, eine Obergrenze?", short: "Die Eigenschaft passt zu einer anderen Wachstumsart." }));
    const s2Hint = t === "exp" ? "Steigt der Graph immer steiler und hat keine Obergrenze?" : t === "lim" ? "Flacht der Graph am Ende ab und nähert sich einer Grenze?" : "Wird der Zuwachs erst größer und dann wieder kleiner?";
    const s2 = step("Welche Eigenschaft hat der Graph?", [choiceOf(rng, good, wrongOpts, 0)], s2Hint, good, [W("Eigenschaft", good)]);
    return { steps: [s1, s2], context: `l1-${t}` };
  }
  const TY: GT[] = ["exp", "lim", "log"];
  const s1 = step("Welche Wachstumsart beschreibt die Situation?", [text(sit), { t: "choice", options: TY.map((x) => NAME[x]), answer: [TY.indexOf(t)], mistakes: TY.map((x, i) => (x === t ? null : { option: i, message: x === "log" ? "Beim logistischen Wachstum gibt es eine Obergrenze und einen Wendepunkt." : x === "lim" ? "Beim begrenzten Wachstum ist der Zuwachs am Anfang am größten." : "Beim exponentiellen Wachstum wächst der Zuwachs ohne Grenze.", why: "Die Wachstumsart steckt in der Beschreibung, wie sich der Zuwachs verändert.", next: "Wann ist der Zuwachs am größten?", row: 0, short: "Der Verlauf des Zuwachses entscheidet." })).filter((x): x is NonNullable<typeof x> => !!x) }],
    "Wann ist der Zuwachs am größten: am Anfang, in der Mitte oder wächst er ohne Ende?", NAME[t], [W("Zuwachs beschreiben", sit), W("Wachstumsart", NAME[t])]);
  const s2 = step("Welche Skizze passt?", [pick1], "Wo wächst der Bestand am schnellsten?", `Skizze ${ROM[right]}`, [W("Skizze", `Passend ist Skizze ${ROM[right]}.`)]);
  return { steps: [s1, s2], context: `l2-${t}` };
}

function modellZuordnen(rng: Rng) {
  const mm = retry(() => {
    const S = pick(rng, [10, 20]), a = pick(rng, [4, 9, 19]), k = pick(rng, [0.5, 1, 2]);
    const vars: Logi[] = [{ S, a, k }, { S, a, k: cl(k / 2) }, { S, a: a * 11 + (a === 4 ? 1 : 0), k }, { S: S * 2, a, k }];
    // paarweise gut unterscheidbar
    const X = (Math.log(vars[2].a) + 4) / vars[1].k;
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      let d = 0;
      for (let x = 0; x <= X; x += X / 60) d = Math.max(d, Math.abs(logiVal(vars[i], x) - logiVal(vars[j], x)));
      if (d < 0.22 * vars[i].S) return null;
    }
    return { vars, X };
  });
  const { vars, X } = mm;
  const xMax = Math.ceil(X / 2) * 2;
  const yMax = Math.ceil((vars[3].S * 1.15) / 5) * 5;
  const ord = shuffle(rng, [0, 1, 2, 3]);
  const names = ord.map((_, j) => String.fromCharCode(65 + j));
  const cards: Content[] = ord.map((i) => ({ t: "coord", xMin: 0, xMax, yMin: 0, yMax, xStep: xMax / 2, yStep: yMax / 5 <= 5 ? 5 : yMax / 4, graphs: [{ fn: logiFn(vars[i]) }] }));
  const target = Math.floor(rng() * 4);
  const right = ord.indexOf(target);
  const msg = (j: number) => (j % 2 === 0 ? "Ein größeres k macht den Anstieg steiler, ein größeres a verschiebt ihn nach rechts." : "Prüfe f(0) = S/(1 + a) und den Wendepunkt (ln(a) / k | S/2).");
  const s = step("Welcher Graph gehört zu diesem Term?", [{ t: "math", tex: `f(x)=${logiRhs(vars[target], "x")}` }, { t: "choice", options: names, cards, answer: [right],
    mistakes: names.map((_n, j) => (j === right ? null : { option: j, message: msg(j), why: "Die Parameter S, a und k bestimmen Grenze, Startwert und Steilheit.", next: "Vergleiche zuerst die Grenze S, dann f(0) und den Zeitpunkt des steilsten Anstiegs.", row: 0, short: "Vergleiche Grenze, Startwert und Steilheit." })).filter((x): x is NonNullable<typeof x> => !!x) }],
    "Vergleiche zuerst die Grenze (S), dann den Startwert S/(1 + a), dann die Steilheit.", `Graph ${names[right]}`,
    [W("Merkmale", `S = ${fm(vars[target].S)}, f(0) = ${fm(r1(vars[target].S / (1 + vars[target].a), 2))}, Wendestelle bei x ≈ ${fm(r1(logiW(vars[target]), 1))}.`, `f(0)=\\frac{${tx(vars[target].S)}}{1+${tx(vars[target].a)}}`)]);
  return { steps: [s], context: "match" };
}
logBlocks.push(blk("logw-modell-graph", byLevel((_l, r) => modellGraph(r, 1), (_l, r) => modellGraph(r, 2), (_l, r) => modellGraph(r, 3))));

// ===========================================================================
// 2. logw-parameter

function parameter(rng: Rng, level: 1 | 2 | 3) {
  const c = pick(rng, LC);
  if (level === 1) {
    const mm = model(rng, c);
    const f0 = mm.S / (1 + mm.a);
    const head = [noteText(c), header(c, mm)];
    const nameF = nameT(c);
    const s1 = step("Wie groß ist die Schranke S?", [...head, m`S=${N(mm.S, [pm(mm.a, "S ist der Zähler des Bruchs.", "Du hast a statt S gelesen.", "Die Schranke steht im Zähler.", 0), pm(f0, "Das ist f(0), nicht die Schranke.", "Du hast schon x = 0 eingesetzt.", "S ist der Zähler.", 0)], { unit: c.unit })}`], "Wohin strebt der Bruch für große t? e^(−kt) geht gegen 0.", `${fm(mm.S)} ${c.unit}`, [W("Schranke", "Für große t geht e^(−kt) gegen 0, der Nenner gegen 1.", `${c.f}(t)\\to\\frac{${tx(mm.S)}}{1+0}=${tx(mm.S)}\\,${c.tx}`)]);
    const s2 = step("Wie groß ist a?", [...head, m`a=${N(mm.a, [pm(mm.S, "a steht im Nenner vor e^(−kt).", "Du hast S gelesen.", "a ist der Faktor vor der e-Funktion im Nenner.", 0), pm(mm.a + 1, "a steht vor dem e, ohne die 1.", "Du hast den ganzen Summanden-Wert addiert.", "Lies den Faktor vor der e-Funktion.", 0)])}`], "Der Nenner hat die Form 1 + a·e^(−kt).", fm(mm.a), [W("Aufbau", "Der Nenner ist 1 + a·e^(−kt).", `1+${tx(mm.a)}\\,${expTex(-mm.k).replace("x", "t")}`)]);
    const s3 = step("Wie groß ist k?", [...head, m`k=${N(mm.k, [pm(-mm.k, "k steht im Exponenten mit Minus davor: k selbst ist positiv.", "Das Minus gehört zur Form e^(−kt).", "Lies die Zahl hinter dem Minuszeichen im Exponenten.", 0)], { unit: `pro ${c.t1}` })}`], "Im Exponenten steht −k·t.", fm(mm.k), [W("Exponent", "Der Exponent ist −k·t.", `-kt=-${tx(mm.k)}\\,t`)]);
    const s4 = hr(step(`Wie groß ist ${c.f}(0)?`, [...head, m`${c.f}(0)=${N(f0, [pm(mm.a, `${c.f}(0) ist der ganze Bruch.`, "Du hast nur a gelesen.", "Setze t = 0: e^0 = 1.", 0), pm(mm.S / mm.a, "Der Nenner ist 1 + a, nicht a.", "Du hast die 1 vergessen.", "Der Nenner heißt 1 + a.", 0)], { unit: c.unit })}`], "t = 0 einsetzen: e^0 = 1.", `${fm(f0)} ${c.unit}`,
      [W("Einsetzen", "e^0 = 1.", `${c.f}(0)=\\frac{${tx(mm.S)}\\,${c.tx}}{1+${tx(mm.a)}\\cdot 1}`), W("Rechnen", "", `=\\frac{${tx(mm.S)}\\,${c.tx}}{${tx(1 + mm.a)}}=${tx(f0)}\\,${c.tx}`)]),
      `Bei t = 0 wird e^(−k·0) = 1, der Nenner ist also 1 + ${fm(mm.a)}. Teile ${fm(mm.S)} durch diesen Nenner.`);
    void nameF;
    return { steps: [s1, s2, s3, s4], context: c.key };
  }
  if (level === 2) {
    const mm = model(rng, c);
    const f0 = mm.S / (1 + mm.a);
    const q = cl(mm.S / f0);
    const intro = text(`Für ${nc(c)} gilt ${c.f}(t) = S/(1 + a·e^(−kt)) mit S = ${fm(mm.S)} ${c.unit}. Zu Beginn (t = 0) sind es ${fm(f0)} ${c.unit}.`);
    const s1 = hr(step("Berechne 1 + a.", [intro, m`1+a=${N(q, [pm(f0, "Setze t = 0: S geteilt durch (1 + a) ist gleich f(0).", "Du hast f(0) eingetragen.", "Löse f(0) = S/(1 + a) nach 1 + a auf.", 1), pm(mm.S * f0, "Teile S durch f(0), multipliziere nicht.", "Du hast multipliziert statt geteilt.", "Der Nenner ist S geteilt durch f(0).", 1)])}`], "Setze t = 0 in S/(1 + a·e^0) ein und löse nach dem Nenner auf.", fm(q),
      [W("Ansatz", "t = 0 einsetzen (e^0 = 1).", `${c.f}(0)=\\frac{S}{1+a}`), W("Nenner", "Nach dem Nenner auflösen.", `1+a=\\frac{S}{${c.f}(0)}=\\frac{${tx(mm.S)}\\,${c.tx}}{${tx(f0)}\\,${c.tx}}=${tx(q)}`)]),
      `Bei t = 0 wird e^(−k·0) = 1. Im Nenner bleibt dann 1 + a, und ${fm(f0)} ist ${fm(mm.S)} geteilt durch diesen Nenner.`);
    const s2 = step("Wie groß ist a?", [m`a=${N(mm.a, [pm(q, "Von 1 + a muss noch die 1 abgezogen werden.", "Du hast 1 + a als a eingetragen.", "1 + a = Wert, also a = Wert − 1.", 1), pm(f0, "a ist nicht f(0).", "Du hast den Anfangswert genommen.", "Rechne mit dem Ergebnis aus Schritt 1.", 1)])}`], "Ziehe 1 ab.", fm(mm.a), [W("Auflösen", "1 abziehen.", `a=${tx(q)}-1=${tx(mm.a)}`)]);
    return { steps: [s1, s2], context: c.key };
  }
  // Stufe 3: Dezimal-/Bruchwerte
  const mm = retry(() => {
    const a = pick(rng, [3, 4, 9, 19]); const f0 = pick(rng, [0.4, 0.5, 0.25, 1.5, 0.2, 0.75, 0.6, 1.2, 2.5]);
    const S = cl(f0 * (1 + a));
    return S >= 2 && S <= 200 && dec1(S) ? { S, a, k: pick(rng, [0.5, 1, 0.25, 0.4]), f0 } : null;
  });
  const q = cl(mm.S / mm.f0);
  const intro = text(`Ein Bestand ${c.f}(t) (in ${c.unit}, ${unitNote(c)}) wächst logistisch mit der Schranke S = ${fm(mm.S)} ${c.unit}; zu Beginn beträgt er ${fm(mm.f0)} ${c.unit}.`);
  const s1 = hr(step("Berechne S geteilt durch f(0).", [intro, m`\frac{S}{${c.f}(0)}=${N(q, [pm(cl(mm.f0 / mm.S), "Teile S durch f(0), nicht umgekehrt.", "Du hast f(0) durch S geteilt.", "S geteilt durch f(0) ist größer als 1.", 0)])}`], "Der Quotient ist 1 + a.", fm(q), [W("Quotient", "S durch f(0).", `\\frac{${tx(mm.S)}\\,${c.tx}}{${tx(mm.f0)}\\,${c.tx}}=${tx(q)}`)]),
    `Bei t = 0 ist der Nenner 1 + a. Also gilt ${fm(mm.S)} geteilt durch ${fm(mm.f0)} = 1 + a.`);
  const s2 = hr(step("Bestimme a.", [m`a=${N(mm.a, [pm(q, "Noch 1 abziehen.", "Du hast 1 + a eingetragen.", "a = Quotient − 1.", 0)])}`], "S/f(0) = 1 + a.", fm(mm.a), [W("a", "1 abziehen.", `a=${tx(q)}-1=${tx(mm.a)}`)]),
    `Der Quotient aus Schritt 1 ist 1 + a. Ziehe davon 1 ab.`);
  const pc = cl(100 / (1 + mm.a));
  const s3 = hr(step("Wie viel Prozent der Schranke sind zu Beginn erreicht?", [m`\frac{${c.f}(0)}{S}=${N(pc, [pm(cl(mm.f0), "Gesucht ist der Anteil an S in Prozent.", "Du hast den Wert statt des Anteils eingetragen.", "Teile f(0) durch S und rechne in Prozent um.", 0)], { unit: "%" })}`], "f(0)/S = 1/(1 + a).", `${fm(pc)} %`, [W("Anteil", "f(0) durch S.", `\\frac{${tx(mm.f0)}}{${tx(mm.S)}}=\\frac{1}{${tx(1 + mm.a)}}=${tx(pc)}\\,\\%`)]),
    `Setze t = 0 ein: f(0) geteilt durch S ist 1 geteilt durch (1 + a). Multipliziere das mit 100.`);
  return { steps: [s1, s2, s3], context: c.key + "-l3" };
}
logBlocks.push(blk("logw-parameter", byLevel((_l, r) => parameter(r, 1), (_l, r) => parameter(r, 2), (_l, r) => parameter(r, 3))));

// ===========================================================================
// 3. logw-parameter-k: f(t₁) gegeben → a e^(−k t₁) = q → k = ln(a/q)/t₁

interface KSet { S: number; a: number; q: number; t1: number; f1: number; f0: number; k: number; c: LCtx }
function kSet(rng: Rng, c: LCtx, level: 1 | 2 | 3): KSet {
  return retry(() => {
    const S = pick(rng, level === 3 ? [200, 400, 500, 1000, 240] : [50, 60, 100, 120, 200, 300]);
    const a = pick(rng, level === 3 ? [19, 24, 49, 99] : level === 2 ? [4, 9, 19] : [4, 9, 19, 24]);
    const t1 = pick(rng, level === 1 ? [1, 2, 3] : [1, 2, 3, 4, 5]);
    const q = pick(rng, [1, 2, 3, 4, 9, 19, 24, 49]);
    if (q >= a || (!dec1(S / (1 + a)) && level === 3)) return null;
    const f1 = S / (1 + q), f0 = S / (1 + a);
    if (!dec1(f1) || !dec1(f0) || f0 < 0.5) return null;
    const k = Math.log(a / q) / t1;
    if (k < 0.12 || k > 1.6) return null;
    return { S, a, q, t1, f1: cl(f1), f0: cl(f0), k, c };
  });
}
const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
/** a/q gekürzt: [Zähler, Nenner] */
const red = (a: number, q: number): [number, number] => { const g = gcd(a, q); return [a / g, q / g]; };
/** ln-Argument a/q als Term-Feld-Text: 8/3 oder 9 */
const lnIn = (a: number, q: number) => { const [p, r] = red(a, q); return r === 1 ? String(p) : `${p}/${r}`; };
const lnTx = (a: number, q: number) => { const [p, r] = red(a, q); return r === 1 ? tx(p) : `\\frac{${p}}{${r}}`; };
const kExact = (s: KSet) => `ln(${lnIn(s.a, s.q)})/${s.t1}`;
function kStepRound(s: KSet): Step {
  const v = r1(s.k, 3);
  return step("Berechne k und runde auf drei Nachkommastellen.", [m`k\approx ${N(s.k, [], { round: 3, unit: `pro ${s.c.t1}` })}`], `Nutze k = ln(${lnIn(s.a, s.q)})/${s.t1} aus dem Schritt davor und runde auf drei Nachkommastellen.`, fm(v),
    [W("Näherung", "Mit dem Taschenrechner.", `k=\\frac{\\ln(${lnTx(s.a, s.q)})}{${s.t1}\\,\\text{${s.c.short}}}\\approx ${tx(v)}\\,\\frac{1}{\\text{${s.c.short}}}`)]);
}
function paramK(rng: Rng, level: 1 | 2 | 3) {
  const c = pick(rng, LC);
  const s = kSet(rng, c, level);
  const rf = (v: number) => tx(v);
  const mistK = [tm(`ln(${lnIn(s.q, s.a)})/${s.t1}`, "e^(−k) ist kleiner als 1: ln davon ist −k, nicht k.", "Du hast den Quotienten umgekehrt.", "e^(−k·t) = q/a, also −k·t = ln(q/a); beide Seiten mit −1 multiplizieren.", 1), tm(`ln(${lnIn(s.a, s.q)})`, `Der Exponent ist k·${s.t1}: Noch durch ${s.t1} teilen.`, "Der Faktor vor k wurde vergessen.", `k·${s.t1} = ln(…).`, 1)];
  const base = [text(`Für ${nc(c)} gilt ${c.f}(t) = ${fm(s.S)}/(1 + ${fm(s.a)}·e^(−kt)) (${unitNote(c)}). Nach ${s.t1} ${s.t1 === 1 ? c.t1 : c.tU.replace("Tagen", "Tagen")} sind es ${fm(s.f1)} ${c.unit}.`)];
  const steps: Step[] = [];
  const known = level === 1;
  if (level === 3) {
    // a unbekannt: aus f(0) und f(t1)
    steps.push(hr(step("Bestimme a aus dem Anfangswert.", [text(`Für ${nc(c)} gilt ${c.f}(t) = ${fm(s.S)}/(1 + a·e^(−kt)) (${unitNote(c)}). Zu Beginn sind es ${fm(s.f0)} ${c.unit}, nach ${s.t1} ${s.t1 === 1 ? c.t1 : c.tU} sind es ${fm(s.f1)} ${c.unit}.`), m`a=${N(s.a, [pm(cl(s.S / s.f0), "Von S/f(0) = 1 + a muss noch 1 abgezogen werden.", "Du hast 1 + a eingetragen.", "a = S/f(0) − 1.", 0)])}`], "t = 0: f(0) = S/(1 + a).", fm(s.a),
      [W("Anfangswert", "t = 0 einsetzen.", `${tx(s.f0)}=\\frac{${tx(s.S)}}{1+a}\\Rightarrow 1+a=${tx(cl(s.S / s.f0))}`), W("a", "1 abziehen.", `a=${tx(s.a)}`)]),
      `Bei t = 0 ist e^(−k·0) = 1, der Nenner also 1 + a. Dann gilt ${fm(s.f0)} = ${fm(s.S)}/(1 + a).`));
  }
  const intro = level === 3 ? [] : base;
  steps.push(hr(step("Berechne den Summanden im Nenner.", [...intro, m`${rf(s.a)}\,e^{-k\cdot ${s.t1}}=${N(s.q, [pm(cl(1 + s.q), "Vom Nenner muss noch die 1 abgezogen werden.", "Du hast den ganzen Nenner genommen.", "1 + a·e^(−kt) = S/f(t).", 1), pm(s.f1, "Gesucht ist der Wert des Summanden im Nenner.", "Du hast den Funktionswert eingetragen.", "Stelle S/f(t₁) = 1 + a·e^(−k·t₁) nach dem Summanden um.", 1)])}`],
    level === 3 ? `Setze ${fm(s.S)}/${fm(s.f1)} für S/f(t₁) ein. Welche Zahl steht dann für 1 + a·e^(−k·t₁)?` : `Setze t = ${s.t1} ein: S/f = 1 + a·e^(−k·t).`, fm(s.q),
    [W("Ansatz", `t = ${s.t1} ${c.short} einsetzen.`, `${tx(s.f1)}\\,${c.tx}=\\frac{${tx(s.S)}\\,${c.tx}}{1+${tx(s.a)}\\,e^{-k\\cdot ${s.t1}\\,\\text{${c.short}}}}`), W("Nenner", "Nach dem Nenner auflösen.", `1+${tx(s.a)}\\,e^{-k\\cdot ${s.t1}}=\\frac{${tx(s.S)}}{${tx(s.f1)}}=${tx(cl(1 + s.q))}`), W("Summand", "1 abziehen.", `${tx(s.a)}\\,e^{-k\\cdot ${s.t1}}=${tx(s.q)}`)]),
    `Bei t = ${s.t1} ist der Nenner ${fm(s.S)}/${fm(s.f1)}. Davon ziehst du noch eins ab.`));
  steps.push(hr(step("Bestimme k exakt.", [m`k=${Tc(kExact(s), mistK)}`], `Teile durch ${fm(s.a)}, logarithmiere und denke an das Minus im Exponenten.`, `k = ln(${lnIn(s.a, s.q).replace("/", "/")})/${s.t1}`,
    [W("Isolieren", `Durch ${fm(s.a)} teilen.`, `e^{-k\\cdot ${s.t1}}=\\frac{${tx(s.q)}}{${tx(s.a)}}`), W("Logarithmieren", "ln anwenden.", `-k\\cdot ${s.t1}=\\ln\\frac{${tx(s.q)}}{${tx(s.a)}}=-\\ln(${lnTx(s.a, s.q)})`), W("Ergebnis", "", `k=\\frac{\\ln(${lnTx(s.a, s.q)})}{${s.t1}}\\,\\frac{1}{\\text{${c.short}}}`)]),
    `Teile zuerst durch ${fm(s.a)}: Dann steht e^(−k·${s.t1}) = ${fm(s.q)}/${fm(s.a)}. Wende danach den Logarithmus auf beide Seiten an.`));
  steps.push(kStepRound(s));
  void known;
  return { steps, context: `${c.key}-${level}` };
}
logBlocks.push(blk("logw-parameter-k", byLevel((_l, r) => paramK(r, 1), (_l, r) => paramK(r, 2), (_l, r) => paramK(r, 3))));

// ===========================================================================
// 4. logw-funktionswert-zeitpunkt

function funktionswert(rng: Rng, level: 1 | 2 | 3) {
  const c = pick(rng, LC);
  const lamPool: [number, number, string][] = level === 2 ? [[3 / 4, 1 / 3, "3/4"], [2 / 3, 1 / 2, "2/3"], [4 / 5, 1 / 4, "4/5"]] : [[0.75, 1 / 3, "75"], [0.8, 1 / 4, "80"], [0.9, 1 / 9, "90"], [0.95, 1 / 19, "95"]];
  const { mm, lam, mu, pctTxt } = retry(() => {
    const m0 = model(rng, c, { k: [0.2, 0.25, 0.4, 0.5, 0.8, 1], a: [4, 9, 14, 19, 24] });
    const [l, u, p] = pick(rng, lamPool);
    return dec1(cl(l * m0.S)) ? { mm: m0, lam: l, mu: u, pctTxt: p } : null;
  });
  const head = [noteText(c), header(c, mm)];
  if (level === 1) {
    const f0 = mm.S / (1 + mm.a);
    const t1 = pick(rng, [2, 3, 4, 5, 6, 8]);
    const v = logiVal(mm, t1);
    const s1 = hr(step(`Berechne ${c.f}(0).`, [...head, m`${c.f}(0)=${N(f0, [pm(mm.a, `${c.f}(0) ist der ganze Bruch.`, "Du hast a gelesen.", "e^0 = 1 einsetzen.", 0), pm(mm.S / mm.a, "Der Nenner ist 1 + a.", "Du hast die 1 vergessen.", "Nenner = 1 + a·1.", 0)], { unit: c.unit })}`], "t = 0 einsetzen: e^0 = 1.", `${fm(f0)} ${c.unit}`,
      [W("Einsetzen", "e^0 = 1.", `${c.f}(0)=\\frac{${tx(mm.S)}\\,${c.tx}}{1+${tx(mm.a)}\\cdot 1}=${tx(f0)}\\,${c.tx}`)]),
      `Bei t = 0 ist e^(−k·0) = 1, der Nenner also 1 + ${fm(mm.a)}. Teile ${fm(mm.S)} durch diesen Nenner.`);
    const s2 = hr(step(`Berechne ${c.f}(${t1}) auf eine Nachkommastelle.`, [m`${c.f}(${t1})\approx ${N(v, [pm(f0, `${c.f}(${t1}) wird mit t = ${t1} berechnet, nicht mit t = 0.`, "Du hast t = 0 eingesetzt.", `Setze t = ${t1} in den Exponenten ein.`, 0)], { round: 1, unit: c.unit })}`], `Setze t = ${t1} ein, rechne zuerst e^(−k·${t1}).`, `${fm(r1(v))} ${c.unit}`,
      [W("Einsetzen", `t = ${t1} ${c.short}.`, `${c.f}(${t1})=\\frac{${tx(mm.S)}\\,${c.tx}}{1+${tx(mm.a)}\\,e^{-${tx(mm.k)}\\,\\frac{1}{\\text{${c.short}}}\\cdot ${t1}\\,\\text{${c.short}}}}`), W("Rechnen", "Mit dem Taschenrechner.", `\\approx ${tx(r1(v))}\\,${c.tx}`)]),
      `Im Exponenten steht −${fm(mm.k)}·${t1}. Berechne zuerst den e-Teil und setze ihn dann in den Nenner ein.`);
    return { steps: [s1, s2], context: c.key + "-1" };
  }
  // Stufen 2 und 3: Zeitpunkt
  const inv = Math.round(1 / mu); // a·e^(−kt) = mu → t = ln(a·inv)/k
  const B = cl(lam * mm.S);
  const tt = Math.log(mm.a * inv) / mm.k;
  const arg = mm.a * inv;
  const kk = tx(mm.k);
  if (level === 2) {
    const goal = `${fm(B)} ${c.unit}`;
    const nenInput = pctTxt === "3/4" ? "4/3" : pctTxt === "2/3" ? "3/2" : "5/4";
    const s1 = hr(step("Berechne den Nenner.", [...head, text(`Gesucht ist der Zeitpunkt, zu dem ${c.f}(t) = ${goal} gilt.`), m`1+${tx(mm.a)}\,e^{-${kk}\,t}=${Tc(nenInput, [tm(String(B), "Der Nenner ist S geteilt durch den Zielwert, nicht der Zielwert selbst.", "Du hast den Zielwert als Nenner genommen.", "Löse Ziel = S/Nenner nach dem Nenner auf.", 0)], { fraction: true })}`], "Zielwert = S/Nenner. Stelle nach dem Nenner um.", nenInput,
      [W("Ansatz", "Funktionswert gleich Zielwert.", `${tx(B)}\\,${c.tx}=\\frac{${tx(mm.S)}\\,${c.tx}}{1+${tx(mm.a)}\\,e^{-${kk}\\,t}}`), W("Nenner", "Nach dem Nenner auflösen.", `1+${tx(mm.a)}\\,e^{-${kk}\\,t}=\\frac{${tx(mm.S)}}{${tx(B)}}=${lnTx(mm.S, B)}`)]),
      `Setze ${fm(B)} für f(t) ein, dann ist der Nenner ${fm(mm.S)} geteilt durch ${fm(B)}. Kürze ihn anschließend.`);
    const ex = `ln(${arg})/${cl(mm.k)}`;
    const s2 = hr(step("Bestimme t exakt.", [m`t=${Tc(ex, [tm(`ln(1/${arg})/${cl(mm.k)}`, "Der Quotient steht im ln so, dass t positiv wird.", "Du hast den Kehrwert genommen.", "e^(−k·t) = 1/Wert; −k·t = ln(1/Wert) = −ln(Wert).", 1), tm(`ln(${arg})`, `Der Exponent ist −${fm(mm.k)}·t: Noch durch ${fm(mm.k)} teilen.`, "Der Faktor k vor t fehlt.", "Teile durch k.", 1)])}`], "Isoliere e^(−k·t) und logarithmiere.", `t = ln(${fm(arg)})/${fm(mm.k)}`,
      [W("Isolieren", "1 abziehen, durch a teilen.", `e^{-${kk}\\,t}=\\frac{${lnTx(mm.S - B, B)}}{${tx(mm.a)}}=\\frac{1}{${tx(arg)}}`), W("Logarithmieren", "ln anwenden, durch −k teilen.", `t=\\frac{\\ln(${tx(arg)})}{${kk}}\\,\\text{${c.short}}`)]),
      `Ziehe vom Nenner 1 ab, dann bleibt $${tx(mm.a)}\\cdot e^{-${kk}t} = \\frac{1}{${inv}}$. Wende danach den Logarithmus an.`);
    const s3 = step(`Runde t auf eine Nachkommastelle.`, [m`t\approx ${N(tt, [], { round: 1, unit: c.tU === "Wochen" ? "Wochen" : c.tU === "Stunden" ? "Stunden" : "Tage" })}`], `Drücke im Taschenrechner die Logarithmus-Taste für ${fm(arg)} und teile durch ${fm(mm.k)}.`, fm(r1(tt)), [W("Näherung", "Mit dem Taschenrechner.", `t=\\frac{\\ln(${tx(arg)})}{${kk}}\\approx ${tx(r1(tt))}\\,\\text{${c.short}}`)]);
    return { steps: [s1, s2, s3], context: c.key + "-2" };
  }
  const goalTxt = `${pctTxt} % der Schranke`;
  const s1 = hr(step("Berechne den Summanden mit der e-Funktion im Nenner.", [...head, text(`Gesucht ist der Zeitpunkt, zu dem ${goalTxt} erreicht sind, also ${c.f}(t) = ${fm(B)} ${c.unit}.`), m`${tx(mm.a)}\,e^{-${kk}\,t}=${Tc(`1/${inv}`, [tm(`${cl(1 - lam)}`, "Der Summand im Nenner ist 1/λ − 1, nicht der Restanteil.", "Du hast 1 − λ genommen.", `S/${fm(B)} = 1 + a·e^(−kt).`, 0)], { fraction: true })}`], `Setze ${c.f}(t) = ${fm(B)} in die Formel ein. Welche Zahl muss im Nenner stehen, damit der Bruch ${fm(B)} ergibt?`, `1/${inv}`,
    [W("Ansatz", `f(t) = ${pctTxt} % von S.`, `\\frac{S}{1+${tx(mm.a)}\\,e^{-${kk}\\,t}}=${tx(lam)}\\,S`), W("Nenner", "Beide Seiten umformen.", `1+${tx(mm.a)}\\,e^{-${kk}\\,t}=\\frac{1}{${tx(lam)}}`), W("Summand", "1 abziehen.", `${tx(mm.a)}\\,e^{-${kk}\\,t}=\\frac{1}{${inv}}`)]),
    `Setze den Zielwert ${fm(B)} ein: Der Nenner ist ${fm(mm.S)} geteilt durch ${fm(B)}. Davon ziehst du noch eins ab.`);
  const ex = `ln(${arg})/${cl(mm.k)}`;
  const s2 = hr(step("Bestimme t exakt.", [m`t=${Tc(ex, [tm(`ln(1/${arg})/${cl(mm.k)}`, "Der Quotient im ln ist umgekehrt.", "Du hast e^(−kt) = 1/arg falsch aufgelöst.", "e^(−kt) = 1/arg ⇒ −kt = −ln(arg).", 1), tm(`ln(${arg})`, `Noch durch ${fm(mm.k)} teilen.`, "Der Faktor k fehlt.", "Teile durch k.", 1)])}`], `Teile die Gleichung durch ${fm(mm.a)}. Wie bekommst du dann t aus dem Exponenten?`, `t = ln(${fm(arg)})/${fm(mm.k)}`,
    [W("Isolieren", "Durch a teilen.", `e^{-${kk}\\,t}=\\frac{1}{${tx(arg)}}`), W("Logarithmieren", "", `-${kk}\\,t=-\\ln(${tx(arg)})\\Rightarrow t=\\frac{\\ln(${tx(arg)})}{${kk}}\\,\\text{${c.short}}`)]),
    `Im vorigen Schritt war $${tx(mm.a)}\\cdot e^{-${kk}t} = \\frac{1}{${inv}}$. Teile durch ${fm(mm.a)} und wende dann den Logarithmus an.`);
  const s3 = step("Runde t auf eine Nachkommastelle.", [m`t\approx ${N(tt, [], { round: 1, unit: c.tU === "Wochen" ? "Wochen" : c.tU === "Stunden" ? "Stunden" : "Tage" })}`], "Eigener Taschenrechner.", fm(r1(tt)), [W("Näherung", "Mit dem Taschenrechner.", `t\\approx ${tx(r1(tt))}\\,\\text{${c.short}}`)]);
  return { steps: [s1, s2, s3], context: c.key + "-3" };
}
logBlocks.push(blk("logw-funktionswert-zeitpunkt", byLevel((_l, r) => funktionswert(r, 1), (_l, r) => funktionswert(r, 2), (_l, r) => funktionswert(r, 3))));

// ===========================================================================
// 5. logw-geschwindigkeit-wendepunkt

function geschwindigkeit(rng: Rng, level: 1 | 2 | 3) {
  const c = pick(rng, LC);
  if (level === 1) {
    const mm = retry(() => {
      const S = pick(rng, [50, 100, 200, 400, 80, 60]), a = pick(rng, [3, 4, 9, 19]), k = pick(rng, [0.5, 1, 2, 0.25]);
      const d0 = (S * a * k) / (1 + a) ** 2;
      return Math.abs(d0 * 100 - Math.round(d0 * 100)) < 1e-9 && d0 >= 1 ? { S, a, k, d0 } : null;
    });
    const wM = cl((mm.S * mm.k) / 4);
    const wx = logiW(mm);
    const given = [noteText(c), header(c, mm), { t: "math", tex: `${c.f}'(t)=\\frac{${tx(cl(mm.S * mm.a * mm.k))}\\,e^{-${mm.k === 1 ? "" : tx(mm.k)}t}}{\\left(1+${tx(mm.a)}\\,e^{-${mm.k === 1 ? "" : tx(mm.k)}t}\\right)^{2}}` } as Content];
    const rateU = `${c.unit} pro ${c.t1}`;
    const s1 = hr(step(`Berechne die Wachstumsgeschwindigkeit ${c.f}′(0).`, [...given, m`${c.f}'(0)=${N(mm.d0, [pm(mm.S * mm.a * mm.k, "Im Nenner steht noch das Quadrat von (1 + a).", "Du hast nur den Zähler berechnet.", "Setze t = 0: e^0 = 1, Nenner (1 + a)².", 0), pm(cl(mm.S / (1 + mm.a)), "Das ist f(0), die Geschwindigkeit ist f′(0).", "Du hast f statt f′ berechnet.", "Setze in die Formel für f′ ein.", 0)], { unit: rateU })}`], "t = 0 einsetzen: e^0 = 1.", `${fm(mm.d0)} ${rateU}`,
      [W("Einsetzen", "e^0 = 1.", `${c.f}'(0)=\\frac{${tx(cl(mm.S * mm.a * mm.k))}}{\\left(1+${tx(mm.a)}\\right)^{2}}=\\frac{${tx(cl(mm.S * mm.a * mm.k))}}{${tx((1 + mm.a) ** 2)}}=${tx(mm.d0)}`)]),
      `Bei t = 0 wird e^(−k·0) = 1. Im Nenner steht dann (1 + ${fm(mm.a)})².`);
    const lnA = `\\ln(${tx(mm.a)})`;
    const s2 = hr(step(`Berechne ${c.f}′(t_W) an der Stelle t_W = ln(${fm(mm.a)})${mm.k === 1 ? "" : "/" + fm(mm.k)}.`, [...given.slice(0, 2), m`${c.f}'(t_W)=${N(wM, [pm(cl(mm.S / 2), "Das ist der Funktionswert an der Wendestelle.", "Du hast f(t_W) statt f′(t_W) berechnet.", "Setze e^(−k·t_W) = 1/a in f′ ein.", 0), pm(mm.d0, "An der Wendestelle ist e^(−k·t_W) = 1/a, nicht 1.", "Du hast t = 0 eingesetzt.", "Berechne e^(−k·t_W).", 0)], { unit: rateU })}`], "An der Stelle gilt a·e^(−k·t_W) = 1.", `${fm(wM)} ${rateU}`,
      [W("Exponent", "e^(−k·t_W) = e^(−ln(a)) = 1/a.", `e^{-k t_W}=\\frac{1}{${tx(mm.a)}}`), W("Einsetzen", "Im Nenner steht dann (1 + 1)² = 4.", `${c.f}'(t_W)=\\frac{${tx(mm.S * mm.k)}}{\\left(1+1\\right)^{2}}=${tx(wM)}`)]),
      `An der Wendestelle ist a·e^(−k·t_W) = 1, also e^(−k·t_W) = 1/${fm(mm.a)}. Im Nenner steht dann (1 + 1)².`);
    void lnA; void wx;
    return { steps: [s1, s2], context: c.key + "-1" };
  }
  if (level === 2) {
    const mm = model(rng, c, { a: [3, 4, 9, 19, 99], k: [0.5, 1, 2] });
    const exw = mm.k === 1 ? `ln(${mm.a})` : `ln(${mm.a})/${cl(mm.k)}`;
    const wx = logiW(mm);
    const s1 = hr(step("Bestimme die Wendestelle t_W exakt.", [noteText(c), header(c, mm), m`t_W=${Tc(exw, [tm(`ln(${cl(1 / mm.a)})/${cl(mm.k)}`, "Der Quotient im ln ist umgekehrt.", "Du hast a durch 1/a ersetzt.", "Löse 1 + a·e^(−kt) = 2 nach t auf: a·e^(−kt) = 1.", 0), tm(`ln(${mm.a})`, `Noch durch ${fm(mm.k)} teilen.`, "Der Faktor k fehlt.", "Teile durch k.", 0)])}`], "Der Nenner wird 2, wenn a·e^(−kt) = 1.", (mm.k === 1 ? `ln(${fm(mm.a)})` : `ln(${fm(mm.a)})/${fm(mm.k)}`),
      [W("Bedingung", "Die Wendestelle liegt dort, wo a·e^(−kt) = 1 gilt.", `${tx(mm.a)}\\,e^{-${mm.k === 1 ? "" : tx(mm.k)}t}=1`), W("Auflösen", "ln anwenden.", `t_W=\\frac{\\ln(${tx(mm.a)})}{${tx(mm.k)}}\\,\\text{${c.short}}`)]),
      `Der Nenner wird 2, wenn ${tx(mm.a)}·e^(−${mm.k === 1 ? "" : fm(mm.k)}t) = 1 gilt. Teile dann durch ${fm(mm.a)}.`);
    const s2 = hr(step(`Wie groß ist ${c.f}(t_W)?`, [m`${c.f}(t_W)=${N(mm.S / 2, [pm(mm.S, "An der Wendestelle ist der Nenner 2, nicht 1.", "Du hast die Schranke genommen.", "Setze a·e^(−k·t_W) = 1 in den Nenner ein.", 1), pm(cl(mm.S / (1 + mm.a)), "Das ist f(0).", "Du hast t = 0 eingesetzt.", "An der Wendestelle gilt a·e^(−k·t_W) = 1.", 1)], { unit: c.unit })}`], "Setze a·e^(−k·t_W) = 1 in den Nenner ein.", `${fm(mm.S / 2)} ${c.unit}`,
      [W("Einsetzen", "Der Nenner ist 1 + 1.", `${c.f}(t_W)=\\frac{${tx(mm.S)}\\,${c.tx}}{1+1}=${tx(mm.S / 2)}\\,${c.tx}`)]),
      `An der Wendestelle gilt a·e^(−k·t_W) = 1. Im Nenner steht also 1 + 1 = 2.`);
    const TRUES = ["Hier ist die Wachstumsgeschwindigkeit am größten.", "Hier ist genau die Hälfte der Schranke erreicht.", "Hier ändert sich die Krümmung des Graphen von f.", "Hier hat der Graph von f′ seinen höchsten Punkt."];
    const FALSES: Opt[] = [
      { text: "Hier ist die Schranke S bereits fast erreicht.", message: "Der Bestand ist dort erst die Hälfte der Schranke.", why: "f(t_W) = S/2.", next: "Vergleiche den Wert aus Schritt 2 mit S.", short: "Erst die Hälfte der Schranke." },
      { text: "Hier kommt das Wachstum vollständig zum Erliegen.", message: "Bei t_W ist die Wachstumsgeschwindigkeit am größten, nicht 0.", why: "f′ hat dort sein Maximum und nicht den Wert 0.", next: "Was bedeutet f′ > 0?", short: "f′ ist dort am größten." },
      { text: "Hier erreicht der Bestand seinen größten Wert.", message: "Der Bestand wächst weiter und nähert sich der Schranke.", why: "Der Wendepunkt ist die Stelle des stärksten Zuwachses, nicht des größten Bestands.", next: "Vergleiche f(t_W) mit der Schranke S.", short: "Der Bestand wächst danach weiter." },
      { text: "Hier wächst der Bestand am langsamsten von allen.", message: "Am langsamsten wächst der Bestand am Anfang und am Ende, nicht in der Mitte.", why: "Bei t_W ist f′ am größten.", next: "Wo hat der Graph von f seine steilste Stelle?", short: "Hier ist f′ am größten." },
      { text: "Hier hat der Bestand wieder den Anfangswert.", message: "Der Anfangswert gehört zu t = 0.", why: "t_W liegt später.", next: "Wo liegt t_W im Vergleich zu t = 0?", short: "Das ist t = 0." },
    ];
    const right = pick(rng, TRUES);
    const s3 = step("Was bedeutet die Stelle t_W für den Bestand?", [choiceOf(rng, right, sample(rng, FALSES, 3), 0)], "Der Wendepunkt ist die Stelle, an der f′ am größten ist.", right, [W("Deutung", right)]);
    void wx;
    return { steps: [s1, s2, s3], context: c.key + "-2" };
  }
  // Stufe 3: S, f(0), f(t1) gegeben → a, k, t_W
  const s = retry(() => {
    const S = pick(rng, [100, 200, 500, 1000]);
    const a = pick(rng, [19, 24, 49, 99]);
    const q = pick(rng, [3, 4, 9, 19].filter((v) => v < a));
    const t1 = pick(rng, [3, 4, 5, 6, 8]);
    const f0 = S / (1 + a), f1 = S / (1 + q);
    if (!dec1(f0) || !dec1(f1) || f0 < 1) return null;
    return { S, a, q, t1, f0: cl(f0), f1: cl(f1), ratio: a / q };
  });
  const lnR = lnIn(s.a, s.q), lnRt = lnTx(s.a, s.q);
  const info = text(`Für ${nc(c)} gilt ${c.f}(t) = ${fm(s.S)}/(1 + a·e^(−kt)) (${unitNote(c)}). Zu Beginn sind es ${fm(s.f0)} ${c.unit}, nach ${s.t1} ${c.tU} sind es ${fm(s.f1)} ${c.unit}.`);
  const s1 = hr(step("Bestimme a.", [info, m`a=${N(s.a, [pm(cl(s.S / s.f0), "Von S/f(0) = 1 + a muss noch 1 abgezogen werden.", "Du hast 1 + a eingetragen.", "a = S/f(0) − 1.", 0)])}`], "t = 0: f(0) = S/(1 + a).", fm(s.a), [W("Anfangswert", "t = 0.", `1+a=\\frac{${tx(s.S)}}{${tx(s.f0)}}=${tx(cl(s.S / s.f0))}\\Rightarrow a=${tx(s.a)}`)]),
    `Bei t = 0 ist e^(−k·0) = 1, der Nenner also 1 + a. Dann gilt ${fm(s.f0)} = ${fm(s.S)}/(1 + a).`);
  const exK = `ln(${lnR})/${s.t1}`;
  const s2 = hr(step("Bestimme k exakt.", [m`k=${Tc(exK, [tm(`ln(${lnIn(s.q, s.a)})/${s.t1}`, "e^(−k·t₁) = q/a: ln davon ist −k·t₁, nicht k·t₁.", "Der Quotient ist umgekehrt.", "Multipliziere beide Seiten mit −1.", 0), tm(`ln(${lnR})`, `Noch durch ${s.t1} teilen.`, "Der Faktor t₁ fehlt.", "k·t₁ = ln(…).", 0)])}`], `Setze t = ${s.t1} ein: a·e^(−k·${s.t1}) = S/f − 1.`, `k = ln(${lnR})/${s.t1}`,
    [W("Ansatz", `t = ${s.t1}.`, `1+${tx(s.a)}\\,e^{-k\\cdot ${s.t1}}=\\frac{${tx(s.S)}}{${tx(s.f1)}}=${tx(cl(1 + s.q))}`), W("Isolieren", "", `e^{-k\\cdot ${s.t1}}=\\frac{${tx(s.q)}}{${tx(s.a)}}\\Rightarrow k=\\frac{\\ln(${lnRt})}{${s.t1}}`)]),
    `Bei t = ${s.t1} ist der Nenner ${fm(s.S)}/${fm(s.f1)}. Ziehe 1 ab und teile dann durch ${fm(s.a)}.`);
  const exW = `${s.t1}ln(${s.a})/ln(${lnR})`;
  const s3 = hr(step("Bestimme die Wendestelle t_W exakt.", [m`t_W=${Tc(exW, [tm(`ln(${s.a})/${s.t1}`, "Setze k = ln(…)/t₁ ein: Es entsteht ein Doppelbruch.", "Du hast k nicht eingesetzt oder mit t₁ vertauscht.", "t_W = ln(a)/k und k = ln(a/q)/t₁.", 0), tm(`${s.t1}ln(${lnR})/ln(${s.a})`, "Der Bruch ist umgekehrt.", "Du hast ln(a) und ln(a/q) vertauscht.", "t_W = ln(a) geteilt durch k.", 0)])}`], "t_W = ln(a)/k. Setze k aus Schritt 2 ein.", `t_W = ${s.t1}·ln(${fm(s.a)})/ln(${lnR})`,
    [W("Ansatz", "Wendestelle bei a·e^(−k·t) = 1.", `t_W=\\frac{\\ln(${tx(s.a)})}{k}`), W("Einsetzen", "k aus Schritt 2.", `t_W=\\frac{\\ln(${tx(s.a)})}{\\ln(${lnRt})/${s.t1}}=\\frac{${s.t1}\\,\\ln(${tx(s.a)})}{\\ln(${lnRt})}`)]),
    `Setze k ein: t_W = ln(${fm(s.a)})/(ln(${lnR})/${s.t1}) wird ein Doppelbruch. Multipliziere mit dem Kehrwert.`);
  const tw = (s.t1 * Math.log(s.a)) / Math.log(s.ratio);
  const s4 = step("Runde t_W auf zwei Nachkommastellen.", [m`t_W\approx ${N(tw, [], { round: 2, unit: c.tU })}`], "Eigener Taschenrechner.", fm(Math.round(tw * 100) / 100), [W("Näherung", "Mit dem Taschenrechner.", `t_W\\approx ${tx(Math.round(tw * 100) / 100)}\\,\\text{${c.short}}`)]);
  return { steps: [s1, s2, s3, s4], context: c.key + "-3" };
}
logBlocks.push(blk("logw-geschwindigkeit-wendepunkt", byLevel((_l, r) => geschwindigkeit(r, 1), (_l, r) => geschwindigkeit(r, 2), (_l, r) => geschwindigkeit(r, 3))));

// ===========================================================================
// 6. logw-sachkontext

function sachkontext(rng: Rng, level: 1 | 2 | 3) {
  if (level === 1) {
    const S = pick(rng, [200, 300, 400, 500, 800, 1000]), a = pick(rng, [9, 19, 24, 49, 99, 4]);
    const f0 = S / (1 + a);
    if (!dec1(f0)) return sachkontext(rng, level);
    const k = pick(rng, [0.3, 0.5, 0.7, 0.8]);
    const t1 = pick(rng, [2, 3, 4, 5]);
    const mm: Logi = { S, a, k };
    const v = logiVal(mm, t1);
    const intro = text(`In einem Dorf mit ${fm(S)} Einwohnern ${f0 === 1 ? "erfährt zu Beginn eine Person" : `erfahren zu Beginn ${fm(f0)} Personen`} ein Gerücht. Jede Person, die es kennt, erzählt es weiter; der Anteil, der es kennt, wächst logistisch mit k = ${fm(k)} pro Tag. N(t) ist die Zahl der Mitwisser (t in Tagen).`);
    const s1 = step("Wie groß ist die Schranke S?", [intro, m`S=${N(S, [pm(f0, "Die Schranke ist der Höchstwert, dem sich N nähert.", "Du hast den Anfangswert genommen.", "Wie viele Personen können das Gerücht höchstens kennen?", 0)], { unit: "Personen" })}`], "Wie viele Personen können das Gerücht höchstens kennen?", `${fm(S)} Personen`, [W("Schranke", "Alle Einwohner können es höchstens kennen.", `S=${tx(S)}\\,\\text{Personen}`)]);
    const s2 = hr(step("Bestimme a.", [m`a=\frac{S}{N(0)}-1=${N(a, [pm(S / f0, "Von S/N(0) muss noch 1 abgezogen werden.", "Du hast 1 + a eingetragen.", "a = S/N(0) − 1.", 0)])}`], "N(0) = S/(1 + a).", fm(a), [W("Anfangswert", "t = 0 einsetzen.", `a=\\frac{S}{N(0)}-1=\\frac{${tx(S)}\\,\\text{Personen}}{${tx(f0)}\\,\\text{Personen}}-1=${tx(a)}`)]),
      `Bei t = 0 ist e^(−k·0) = 1, der Nenner also 1 + a. Dann gilt ${fm(S)}/(1 + a) = ${fm(f0)}.`);
    const s3 = hr(step(`Wie viele Personen kennen das Gerücht nach ${t1} Tagen? Runde auf eine Nachkommastelle.`, [m`N(${t1})\approx ${N(v, [pm(f0, `Setze t = ${t1} ein, nicht t = 0.`, "Du hast den Anfangswert genommen.", "Rechne e^(−k·t) zuerst aus.", 0)], { round: 1, unit: "Personen" })}`], `Setze t = ${t1} ein.`, `${fm(r1(v))} Personen`,
      [W("Modell", "", `N(t)=\\frac{${tx(S)}\\,\\text{Personen}}{1+${tx(a)}\\,e^{-${tx(k)}\\,\\frac{1}{\\text{d}}\\cdot t}}`), W("Einsetzen", `t = ${t1} d.`, `N(${t1})=\\frac{${tx(S)}\\,\\text{Personen}}{1+${tx(a)}\\,e^{-${tx(k)}\\cdot ${t1}}}\\approx ${tx(r1(v))}\\,\\text{Personen}`)]),
      `Im Exponenten steht −${fm(k)}·${t1}. Berechne zuerst den e-Teil und setze ihn dann in den Nenner ein.`);
    return { steps: [s1, s2, s3], context: "geruecht" };
  }
  if (level === 2) {
    const mm = retry(() => {
      const Nn = pick(rng, [1000, 2000, 1500, 5000]), share = pick(rng, [0.2, 0.3, 0.4]);
      const S = Nn * (1 - share), a = pick(rng, [9, 19, 24, 49, 99, 69]);
      const f0 = S / (1 + a);
      if (!dec1(f0) || f0 < 1) return null;
      const t1 = pick(rng, [5, 7, 10]);
      const q = pick(rng, [1, 2, 3, 4, 9, 19].filter((v) => v < a));
      const f1 = S / (1 + q);
      if (!dec1(f1)) return null;
      const k = Math.log(a / q) / t1;
      return k > 0.1 && k < 1 ? { Nn, share, S, a, f0: cl(f0), t1, q, f1: cl(f1), k } : null;
    });
    const intro = text(`In einem Ort mit ${fm(mm.Nn)} Einwohnern sind ${fm(cl(mm.share * 100))} % gegen eine Grippe immun. Zu Beginn sind ${fm(mm.f0)} Personen erkrankt, nach ${mm.t1} Tagen sind es ${fm(mm.f1)}. Die Zahl K(t) der Erkrankten (t in Tagen) wächst logistisch.`);
    const s1 = hr(step("Wie groß ist die Schranke S?", [intro, m`S=${N(mm.S, [pm(mm.Nn, "Immune können sich nicht anstecken.", "Du hast alle Einwohner als Schranke genommen.", "Wer kann sich anstecken?", 0), pm(cl(mm.share * mm.Nn), "Das ist die Zahl der Immunen.", "Du hast den falschen Teil genommen.", "Wer kann sich anstecken?", 0)], { unit: "Personen" })}`], "Wer kann sich überhaupt anstecken?", `${fm(mm.S)} Personen`, [W("Anfällige", "Immune erkranken nicht.", `S=${tx(mm.Nn)}\\,\\text{Personen}\\cdot\\left(1-${tx(mm.share)}\\right)=${tx(mm.S)}\\,\\text{Personen}`)]),
      `Ziehe ${fm(mm.share)} von 1 ab und multipliziere das mit ${fm(mm.Nn)}. Nur die Übrigen können sich anstecken.`);
    const s2 = hr(step("Bestimme a.", [m`a=${N(mm.a, [pm(cl(mm.S / mm.f0), "Von S/K(0) muss noch 1 abgezogen werden.", "Du hast 1 + a eingetragen.", "a = S/K(0) − 1.", 0), pm(cl(mm.Nn / mm.f0 - 1), "Die Schranke ist nicht die Einwohnerzahl.", "Du hast mit der Einwohnerzahl gerechnet.", "Verwende S aus Schritt 1.", 0)])}`], "K(0) = S/(1 + a).", fm(mm.a), [W("Anfangswert", "t = 0.", `a=\\frac{${tx(mm.S)}\\,\\text{Personen}}{${tx(mm.f0)}\\,\\text{Personen}}-1=${tx(mm.a)}`)]),
      `Bei t = 0 ist K(0) = S/(1 + a). Setze die Schranke aus Schritt 1 und ${fm(mm.f0)} ein.`);
    const kr = Math.round(mm.k * 1000) / 1000;
    const s3 = hr(step("Bestimme k auf drei Nachkommastellen.", [m`k\approx ${N(mm.k, [], { round: 3, unit: "pro Tag" })}`], `Setze t = ${mm.t1} ein: ${fm(mm.a)}·e^(−k·${mm.t1}) = S/K(${mm.t1}) − 1.`, fm(kr),
      [W("Ansatz", `t = ${mm.t1} d.`, `${tx(mm.f1)}\\,\\text{Personen}=\\frac{${tx(mm.S)}\\,\\text{Personen}}{1+${tx(mm.a)}\\,e^{-k\\cdot ${mm.t1}\\,\\text{d}}}`), W("Isolieren", "", `e^{-${mm.t1}k}=\\frac{${tx(mm.q)}}{${tx(mm.a)}}`), W("Ergebnis", "Mit dem Taschenrechner.", `k=\\frac{\\ln(${lnTx(mm.a, mm.q)})}{${mm.t1}\\,\\text{d}}\\approx ${tx(kr)}\\,\\frac{1}{\\text{d}}`)]),
      `Bei t = ${mm.t1} ist der Nenner ${fm(mm.S)}/${fm(mm.f1)}. Ziehe 1 ab und teile dann durch ${fm(mm.a)}.`);
    return { steps: [s1, s2, s3], context: "grippe" };
  }
  // Stufe 3: Messreihe
  const c = pick(rng, [LC[2], LC[1], LC[3]]);
  const mm = retry(() => {
    const S = pick(rng, c.key === "pflanze" ? [100, 120, 80] : c.key === "hefe" ? [100, 200, 50] : [100, 200, 400]);
    const a = pick(rng, [9, 19, 24]);
    const f0 = S / (1 + a);
    const kk = pick(rng, c.key === "pflanze" ? [0.1, 0.15, 0.2] : [0.15, 0.2, 0.25]);
    return dec1(f0) && Math.log(99 * a) / kk <= 80 ? { S, a, k: kk, f0: cl(f0) } : null;
  });
  const t99 = Math.log(99 * mm.a) / mm.k;
  const dt = [1, 2, 5, 10, 20].find((d) => 4 * d >= t99) ?? 20;
  const ts = [0, 1, 2, 3, 4].map((i) => i * dt);
  const noise = (mm.S / 100) * 2;
  const vals = ts.map((t, i) => (i === 0 ? mm.f0 : Math.round((logiVal(mm, t) + (rng() * 2 - 1) * noise) * 10) / 10));
  const unitNm = c.unit;
  const tlab = c.key === "pflanze" ? "Zeit in Tagen" : c.key === "hefe" ? "Zeit in Stunden" : "Zeit in Wochen";
  const intro = text(`Gemessen wurde ${c.noun}. Die Werte sollen durch ${c.f}(t) = S/(1 + a·e^(−kt)) beschrieben werden (${unitNote(c)}).`);
  const table: Content = { t: "table", head: [[tlab], [`${c.f}(t) in ${unitNm}`]], rows: ts.map((t, i) => [[`${t}`], [fm(vals[i])]]) };
  const s1 = step("Schätze die Schranke S.", [intro, table, m`S\approx ${N(mm.S, [], { relTolerance: 0.06, unit: unitNm })}`], "Wohin streben die Werte? Die letzten Werte liegen schon nahe an der Schranke.", `etwa ${fm(mm.S)} ${unitNm}`, [W("Schranke", "Die Messwerte nähern sich einem Höchstwert.", `S\\approx ${tx(mm.S)}\\,${c.tx}`)]);
  const s2 = hr(step("Bestimme a mit dem Anfangswert.", [m`a=\frac{S}{${c.f}(0)}-1\approx ${N(mm.a, [], { relTolerance: 0.2 })}`], "Setze t = 0 ein und verwende die Schätzung für S.", `etwa ${fm(mm.a)}`, [W("Anfangswert", "t = 0.", `a=\\frac{${tx(mm.S)}\\,${c.tx}}{${tx(mm.f0)}\\,${c.tx}}-1=${tx(mm.a)}`)]),
    `Bei t = 0 ist ${c.f}(0) = ${fm(mm.f0)}. Teile ${fm(mm.S)} durch ${fm(mm.f0)} und ziehe 1 ab.`);
  const j = [1, 2, 3].reduce((best, i) => (Math.abs(vals[i] - mm.S / 2) < Math.abs(vals[best] - mm.S / 2) ? i : best), 2);
  const q = mm.S / vals[j] - 1;
  const kEst = Math.log(mm.a / q) / ts[j];
  const s3 = hr(step(`Bestimme k mit dem Wert bei t = ${ts[j]}.`, [m`k\approx ${N(mm.k, [], { relTolerance: 0.15, unit: `pro ${c.t1}` })}`], `Setze t = ${ts[j]} ein und löse nach k auf.`, `etwa ${fm(mm.k)}`, [W("Isolieren", `t = ${ts[j]}.`, `${tx(mm.a)}\\,e^{-k\\cdot ${ts[j]}}=\\frac{${tx(mm.S)}}{${tx(vals[j])}}-1\\approx ${tx(r1(q, 2))}`), W("Ergebnis", "ln anwenden, durch t teilen.", `k\\approx\\frac{\\ln\\frac{${tx(mm.a)}}{${tx(r1(q, 2))}}}{${ts[j]}}\\approx ${tx(r1(kEst, 2))}`)]),
    `Der Messwert bei t = ${ts[j]} ist ${fm(vals[j])}. Damit ist der Nenner ${fm(mm.S)}/${fm(vals[j])}.`);
  void kEst;
  // Skizzen
  const opts: Logi[] = [mm, { S: cl(mm.S * 1.4), a: mm.a, k: mm.k }, { S: mm.S, a: mm.a, k: cl(mm.k / 2) }];
  const order = shuffle(rng, [0, 1, 2]);
  const xMax = ts[4] + dt;
  const yMax = Math.ceil((mm.S * 1.5) / 20) * 20;
  const cards: Content[] = order.map((i) => ({ t: "coord", xMin: 0, xMax, yMin: 0, yMax, xStep: xMax / 2, yStep: yMax / 4, graphs: [{ fn: logiFn(opts[i]) }], dots: ts.map((t, jj) => [t, vals[jj]] as [number, number]) }));
  const right = order.indexOf(0);
  const s4 = step("Welche Skizze passt zu den Messwerten?", [{ t: "choice", options: order.map((_, i) => String.fromCharCode(65 + i)), cards, answer: [right], mistakes: order.map((o, i) => (i === right ? null : { option: i, message: o === 1 ? "Die Kurve liegt über den Punkten: Die Schranke ist zu groß." : "Die Kurve steigt zu langsam und bleibt unter den Punkten.", why: "Das Modell muss durch die Messpunkte laufen.", next: "Prüfe, ob die Kurve die letzten Punkte trifft.", row: 0, short: "Die Kurve trifft die Punkte nicht." })).filter((x): x is NonNullable<typeof x> => !!x) }],
    "Prüfe, ob die Kurve die Punkte am Anfang und am Ende trifft.", `Skizze ${String.fromCharCode(65 + right)}`, [W("Vergleich", "Die Kurve mit den passenden Parametern verläuft durch alle Messpunkte.")]);
  return { steps: [s1, s2, s3, s4], context: "messreihe" };
}
logBlocks.push(blk("logw-sachkontext", byLevel((_l, r) => sachkontext(r, 1), (_l, r) => sachkontext(r, 2), (_l, r) => sachkontext(r, 3))));

// ===========================================================================
// 7. logw-eigenschaften-begruenden

function eigenschaften(rng: Rng, level: 1 | 2 | 3) {
  const c = pick(rng, LC);
  if (level === 1) {
    const mm = model(rng, c, { k: [0.5, 1, 0.25, 0.4] });
    const kneg = coin(rng);
    const kk = kneg ? -mm.k : mm.k;
    const given = [{ t: "math", tex: `${c.f}'(t)=\\frac{S\\cdot a\\cdot k\\cdot e^{-kt}}{\\left(1+a\\,e^{-kt}\\right)^{2}}` } as Content, { t: "math", tex: `S=${tx(mm.S)},\\ a=${tx(mm.a)},\\ k=${tx(kk)}` } as Content];
    const truths: { text: string; ok: boolean }[] = [
      { text: "Der Nenner ist für alle t positiv.", ok: true },
      { text: "e^(−kt) ist für alle t positiv.", ok: true },
      { text: "Der Zähler ist für alle t positiv.", ok: !kneg },
      { text: "k ist positiv.", ok: !kneg },
      { text: "f′ hat Nullstellen.", ok: false },
      { text: "f′ wechselt das Vorzeichen.", ok: false },
    ];
    const right = truths.filter((x) => x.ok).map((x) => x.text), wrong = truths.filter((x) => !x.ok).map((x) => x.text);
    const mc = retry(() => multiChoice(rng, right, wrong, 4, { min: 1, max: 2 }));
    const mcc = mc as Extract<Content, { t: "choice" }>;
    const s1 = step("Welche Aussagen stimmen?", [...given, mcc], `Zähler und Nenner einzeln: Welches Vorzeichen haben $S$, $a$, $k$ und $e^{-kt}$ bei $k=${tx(kk)}$?`, mcc.answer.map((i) => mcc.options[i]).join("; "),
      [W("Nenner", "Ein Quadrat ist nie negativ, hier auch nie null.", `\\left(1+${tx(mm.a)}\\,e^{-kt}\\right)^{2}>0`), W("Zähler", kneg ? "k ist negativ, S, a und e^(−kt) sind positiv: Der Zähler ist negativ." : "S, a, k und e^(−kt) sind positiv: Der Zähler ist positiv.")]);
    const OPT = ["streng monoton wachsend", "streng monoton fallend", "nicht monoton"];
    const ans = kneg ? 1 : 0;
    const s2 = step("Wie verhält sich f?", [{ t: "choice", options: OPT, answer: [ans], mistakes: [0, 1, 2].filter((i) => i !== ans).map((i) => ({ option: i, message: i === 2 ? "f′ hat auf ganz ℝ dasselbe Vorzeichen." : "Prüfe das Vorzeichen von k: Es bestimmt das Vorzeichen von f′.", why: "Das Vorzeichen von f′ gibt die Monotonie an.", next: "Wie ist das Vorzeichen von Zähler und Nenner?", row: 1, short: "Das Vorzeichen von f′ entscheidet." })) }],
      "Das Vorzeichen von f′ bestimmt die Monotonie.", OPT[ans], [W("Monotonie", kneg ? "f′ ist überall negativ: f fällt streng." : "f′ ist überall positiv: f wächst streng.")]);
    return { steps: [s1, s2], context: `${c.key}-1-${kneg ? "neg" : "pos"}` };
  }
  if (level === 2) {
    const mm = model(rng, c, { k: [0.5, 1, 0.25, 0.4] });
    const kneg = coin(rng);
    const kk = kneg ? -mm.k : mm.k;
    const given = [{ t: "math", tex: `${c.f}(t)=\\frac{S}{1+a\\,e^{-kt}}` } as Content, { t: "math", tex: `S=${tx(mm.S)},\\ a=${tx(mm.a)},\\ k=${tx(kk)}` } as Content];
    const OPT = ["0", `${fm(mm.S)}`, `${fm(mm.S / 2)}`, "∞"];
    const ansP = kneg ? 0 : 1, ansM = kneg ? 1 : 0;
    const mk = (right: number, why: string): Content => ({ t: "choice", options: OPT, answer: [right], mistakes: [0, 1, 2, 3].filter((i) => i !== right).map((i) => ({ option: i, message: i === 3 ? "Der Nenner wächst oder bleibt endlich: f wird nie unendlich." : i === 2 ? "Die Hälfte der Schranke ist der Wert an der Wendestelle, nicht der Grenzwert." : "Prüfe, was e^(−k·t) für diese Richtung macht.", why, next: "Gegen welchen Wert geht e^(−k·t)?", row: 0, short: "Prüfe e^(−kt)." })) });
    const s1 = step(`Wohin strebt ${c.f}(t) für t → +∞?`, [...given, mk(ansP, "e^(−k·t) geht gegen 0 oder gegen unendlich, je nach Vorzeichen von k.")], "Gegen welchen Wert geht e^(−k·t) für große positive t?", OPT[ansP],
      [W("Exponent", kneg ? "k ist negativ: e^(−k·t) wird für große t sehr groß." : "k ist positiv: e^(−k·t) geht gegen 0.", `e^{-kt}\\to ${kneg ? "\\infty" : "0"}`), W("Grenzwert", kneg ? "Der Nenner wird sehr groß, f geht gegen 0." : "Der Nenner geht gegen 1, f gegen S.")]);
    const s2 = step(`Wohin strebt ${c.f}(t) für t → −∞?`, [mk(ansM, "e^(−k·t) geht gegen 0 oder gegen unendlich, je nach Vorzeichen von k.")], "Gegen welchen Wert geht e^(−k·t) für sehr negative t?", OPT[ansM],
      [W("Exponent", kneg ? "k ist negativ: e^(−k·t) geht für t → −∞ gegen 0." : "k ist positiv: e^(−k·t) wird für t → −∞ sehr groß.", `e^{-kt}\\to ${kneg ? "0" : "\\infty"}`), W("Grenzwert", kneg ? "Der Nenner geht gegen 1, f gegen S." : "Der Nenner wird sehr groß, f geht gegen 0.")]);
    return { steps: [s1, s2], context: `${c.key}-2-${kneg ? "neg" : "pos"}` };
  }
  const mm = retry(() => {
    const mm0 = model(rng, c, { a: [4, 9, 19, 24], k: [0.5, 1, 2] });
    return mm0.S <= 1000 ? mm0 : null;
  });
  const xw = logiW(mm);
  const h = pick(rng, [0.5, 1, 2]);
  const vplus = r1(logiVal(mm, xw + h), 1);
  const truth = coin(rng);
  const wx = `\\ln(${tx(mm.a)})\\big/${tx(mm.k)}`;
  const given = [text(`Für ${nc(c)} gilt ${c.f}(t) = ${fm(mm.S)}/(1 + ${fm(mm.a)}·e^(−${mm.k === 1 ? "" : fm(mm.k)}t)) (${unitNote(c)}). Der Wendepunkt ist W(ln(${fm(mm.a)})${mm.k === 1 ? "" : "/" + fm(mm.k)} | ${fm(mm.S / 2)}). Es gilt ${c.f}(t_W + ${fm(h)}) ≈ ${fm(vplus)} ${c.unit}.`)];
  const ans1 = cl(mm.S - vplus);
  const s1 = step(`Berechne ${c.f}(t_W − ${fm(h)}) mit Hilfe der Symmetrie.`, [...given, m`${c.f}(t_W-${tx(h)})=${N(ans1, [pm(vplus, "Der Graph ist punktsymmetrisch zu W: Die Werte ergänzen sich zu S, sie sind nicht gleich.", "Du hast den Wert gespiegelt, aber nicht am Wendepunkt.", "Spiegle den Punkt an W: Die Summe der y-Werte ist 2·S/2.", 0), pm(cl(mm.S / 2 - vplus), "Die Summe der beiden Werte ist S, nicht S/2.", "Du hast an S/2 statt am Punkt gespiegelt.", "Beide y-Werte liegen gleich weit von S/2 entfernt.", 0)], { unit: c.unit, round: 1 })}`], "Punktsymmetrie zu W: Die beiden Funktionswerte liegen gleich weit über und unter S/2.", `${fm(ans1)} ${c.unit}`,
    [W("Symmetrie", "Der Graph ist punktsymmetrisch zu W.", `f(t_W+h)+f(t_W-h)=2\\cdot\\frac{S}{2}=S`), W("Einsetzen", "", `${c.f}(t_W-${tx(h)})=${tx(mm.S)}\\,${c.tx}-${tx(vplus)}\\,${c.tx}=${tx(ans1)}\\,${c.tx}`)]);
  const claim = truth ? `Der Graph von ${c.f} ist punktsymmetrisch zu W.` : (coin(rng) ? `Der Graph von ${c.f} ist achsensymmetrisch zur Geraden t = t_W.` : `Der Graph von ${c.f} ist punktsymmetrisch zum Punkt P(t_W | ${fm(mm.S)}).`);
  const s2 = step("Stimmt die Aussage?", [text(claim), { t: "choice", options: ["stimmt", "stimmt nicht"], answer: [truth ? 0 : 1], mistakes: [{ option: truth ? 1 : 0, message: truth ? "Die Werte links und rechts von W ergänzen sich zu S: Das ist Punktsymmetrie zu W." : "Prüfe mit den Werten bei t_W − h und t_W + h.", why: "Punktsymmetrie zu W bedeutet f(t_W + h) + f(t_W − h) = 2·f(t_W).", next: "Setze die Werte aus Schritt 1 ein.", row: 0, short: "Prüfe die Summe der Werte." }] }],
    "Vergleiche f(t_W + h) und f(t_W − h) mit f(t_W).", truth ? "stimmt" : "stimmt nicht", [W("Prüfen", "Summe der Werte bei t_W ± h.", `f(t_W+h)+f(t_W-h)=${tx(mm.S)}=2\\,f(t_W)`)]);
  void wx;
  return { steps: [s1, s2], context: `${c.key}-3-${truth}` };
}
logBlocks.push(blk("logw-eigenschaften-begruenden", byLevel((_l, r) => eigenschaften(r, 1), (_l, r) => eigenschaften(r, 2), (_l, r) => eigenschaften(r, 3))));

void randInt; void selGap; void logiD;
