// Qualifikationsphase · Kapitel 2 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu e-Funktion und Wachstum.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Nur vorhandene Formate: Zahlenlücken (auch mit Rundung und mit Bedingung),
// Termfeld mit e-Taste, Auswahl mit gezielter Rückmeldung je falscher Option, Tabelle mit Lücken.

import type { BlockDef, Level, Rng } from "../types";
import {
  S, blk, cl, fm, line, mr, mx, pick, pt, pickOne, randInt, retry, shuffle, text, tab, wl, N, T, type Draft,
} from "./util-knobel-k12";
import { ep, epD, epInput, epTex, expInput, epAt, selGap } from "./util-k12-k2c";
import { add as padd, derive as pderive, polyInput } from "./util-k11-poly";

const ln = Math.log;
const SUPS = ["", "", "²", "³", "⁴", "⁵"];
/** Term als Anzeigetext mit Minuszeichen und Abständen: −x + 1 */
const show = (t: string): string => t.replace(/-/g, "−").replace(/(?<=[^\s(^])([+−])(?=\S)/g, " $1 ");
/** e^(kx) als Anzeigetext */
const expShow = (k: number): string => `e^(${k === 1 ? "" : k === -1 ? "−" : fm(k)}x)`;

// ===========================================================================
// knobel-qwachs-verdopplung: Wie lange, bis es sich verdoppelt?

function verdopplung(level: Level, rng: Rng) {
  const grow = coinW(rng);
  const factor = level === 1 ? 2 : level === 2 ? 4 : 3;
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const rule = factor === 2 ? 70 : factor === 3 ? 110 : 140;
  const { p, q, T0, ruleT } = retry(() => {
    const pp = pick(rng, level === 1 ? [4, 5, 6, 7, 8, 9, 10, 12] : [4, 5, 6, 7, 8, 9, 10, 12, 15]);
    const qq = grow ? 1 + pp / 100 : 1 - pp / 100;
    const t0 = ln(factor) / Math.abs(ln(qq));
    const rt = rule / pp;
    return Math.abs(r1(rt) - r1(t0)) >= 0.15 ? { p: pp, q: qq, T0: t0, ruleT: rt } : null;
  });
  const ctx = grow
    ? pick(rng, [
      { what: "Ein Guthaben auf einem Konto", verb: "wächst", dat: "Jahren", unit: "Jahre", per: "pro Jahr", step: "Jahr", low: "das Guthaben" },
      { what: "Eine Algenfläche auf einem See", verb: "wächst", dat: "Wochen", unit: "Wochen", per: "pro Woche", step: "Woche", low: "die Algenfläche" },
      { what: "Die Einwohnerzahl einer Stadt", verb: "wächst", dat: "Jahren", unit: "Jahre", per: "pro Jahr", step: "Jahr", low: "die Einwohnerzahl" },
    ])
    : pick(rng, [
      { what: "Die Menge eines Medikaments im Blut", verb: "nimmt", dat: "Stunden", unit: "Stunden", per: "pro Stunde", step: "Stunde", low: "die Menge" },
      { what: "Die Zahl der Fische in einem Teich", verb: "nimmt", dat: "Jahren", unit: "Jahre", per: "pro Jahr", step: "Jahr", low: "die Zahl der Fische" },
      { what: "Die Strahlung einer radioaktiven Probe", verb: "nimmt", dat: "Tagen", unit: "Tage", per: "pro Tag", step: "Tag", low: "die Strahlung" },
    ]);
  const goal = grow ? ({ 2: "verdoppelt", 3: "verdreifacht", 4: "vervierfacht" } as Record<number, string>)[factor] : ({ 2: "halbiert", 3: "auf ein Drittel verringert", 4: "auf ein Viertel verringert" } as Record<number, string>)[factor];
  const goalInf = grow ? ({ 2: "verdoppeln", 3: "verdreifachen", 4: "vervierfachen" } as Record<number, string>)[factor] : ({ 2: "halbieren", 3: "auf ein Drittel verringern", 4: "auf ein Viertel verringern" } as Record<number, string>)[factor];
  const goalNoun = grow ? ({ 2: "Verdopplungszeit", 3: "Verdreifachungszeit", 4: "Vervierfachungszeit" } as Record<number, string>)[factor] : ({ 2: "Halbwertszeit", 3: "Zeit bis zum Drittel", 4: "Zeit bis zum Viertel" } as Record<number, string>)[factor];
  const qT = fm(cl(q, 2));
  const target = grow ? `${factor} · B` : `B : ${factor}`;
  const targetNum = grow ? String(factor) : `1/${factor}`;
  const lnTxt = fm(cl(ln(factor), 2));
  const intro = [text(`${ctx.what} ${ctx.verb} um ${p} % ${ctx.per}${grow ? "" : " ab"}. Gefragt ist, nach wie vielen ${ctx.dat} sich der Bestand ${goal}.`)];

  const s1 = S(`Berechne die ${goalNoun}. Runde auf eine Dezimalstelle.`,
    [line("Das Ziel ist erreicht nach ", N(T0, [
      mr(r1(grow ? ((factor - 1) * 100) / p : ((1 - 1 / factor) * 100) / p), `So würde ${ctx.low} jedes Mal um gleich viel ${grow ? "wachsen" : "abnehmen"}. Der Bestand ändert sich aber jedes Mal um denselben Faktor.`, 1),
      mr(r1(ln(factor) / (p / 100)), `Dabei fehlt der Logarithmus des Faktors ${qT}. Wie gehört der Faktor in die Gleichung?`, 1),
      ...(grow ? [] : [mr(r1(ln(factor) / ln(1 + p / 100)), "Der Faktor pro Schritt ist kleiner als 1, denn der Bestand nimmt ab. Wie groß ist er?", 0)]),
    ], { round: 1, unit: ctx.unit, width: 5 }), ".")],
    `Pro ${ctx.step} wird der Bestand mit dem Faktor ${qT} multipliziert. Welche Gleichung sagt, dass nach x Schritten das Ziel erreicht ist?`,
    `Nach x Schritten ist der Bestand B · ${qT}^x. Wann ist das ${target}? Wie löst du nach x auf?`,
    [
      wl("Ansatz", `Pro ${ctx.step} wird der Bestand mit dem Faktor ${qT} multipliziert. Nach x Schritten ist er B · ${qT}^x. Er soll ${grow ? `${factor}-mal so groß` : `${factor}-mal kleiner`} sein als am Anfang.`, undefined, [`${qT}^x = ${targetNum}`]),
      wl("Logarithmieren", "Die Unbekannte steht im Exponenten. Der Logarithmus holt sie nach unten.", undefined, [`x · ln(${qT}) = ln(${targetNum})`, `x = ln(${targetNum}) : ln(${qT})`]),
      wl("Ergebnis", "Mit dem Taschenrechner, auf eine Dezimalstelle gerundet:", undefined, [`x ≈ ${fm(r1(T0))}`]),
    ]);

  // Schritt 2: Faustregel umgekehrt anwenden
  const divisors = [2, 4, 5, 7, 10, 14, 20, 28, 35].filter((d) => (rule / d) % 1 === 0 && rule / d <= 25 && rule / d >= 3);
  const Tgoal = pick(rng, divisors);
  const pNeed = rule / Tgoal;
  const s2 = S(`Die Faustregel lautet: ${rule} geteilt durch den Prozentsatz ist die Zeit. Ein anderer Bestand soll sich in ${Tgoal} ${ctx.dat} ${goalInf}. Welcher Prozentsatz ${grow ? "Wachstum" : "Abnahme"} pro ${ctx.step} ist dafür nötig?`,
    [line("Nötig sind etwa ", N(pNeed, [mr(rule * Tgoal, "Hier wurde multipliziert. Der Prozentsatz steht im Nenner der Faustregel.", 0)], { unit: "%", width: 3 }), " pro " + ctx.step + ".")],
    `Die Zeit ist ${rule} geteilt durch den Prozentsatz. Wie kommst du von der Zeit zurück zum Prozentsatz?`,
    "Wenn Zeit = Zahl : Prozentsatz gilt, was gilt dann für Prozentsatz?",
    [wl("Umstellen", `Aus Zeit = ${rule} : Prozentsatz folgt Prozentsatz = ${rule} : Zeit.`, undefined, [`${rule} : ${Tgoal} = ${fm(pNeed)}`])]);

  const bigger = ruleT > T0;
  const s3 = S("Vergleiche für den Bestand aus Schritt 1 die Faustregel mit deiner Rechnung mit ln.",
    [text(`Die Faustregel gibt hier ${fm(r1(ruleT))}, deine Rechnung ${fm(r1(T0))}. Die Faustregel liefert einen `, selGap(["zu kleinen", "zu großen"], bigger ? 1 : 0, {
      [bigger ? 0 : 1]: `Vergleiche die beiden Zahlen. Welche ist größer?`,
    }), " Wert.")],
    "Ist die Faustregel größer als der genaue Wert, ist sie zu groß. Ist sie kleiner, ist sie zu klein.",
    "Vergleiche die beiden Zahlen aus dem Text. Achte auch auf die Stelle nach dem Komma.",
    [wl("Vergleich", `Der genaue Wert ist ${fm(r1(T0))}, die Faustregel gibt ${fm(r1(ruleT))}.`, undefined, [`${fm(r1(ruleT))} ${bigger ? ">" : "<"} ${fm(r1(T0))}`])]);

  const right = `Es gilt 100 · ln(${factor}) ≈ ${fm(cl(100 * ln(factor), 1))}, und für kleine p ist ln(1 ${grow ? "+" : "−"} p/100) etwa ${grow ? "" : "−"}p/100.`;
  const s4 = S(`Woher kommt die ${rule} in der Faustregel?`,
    [pickOne(rng, right, [
      ["Die Zahl entsteht als 100 · log(f) mit dem Zehnerlogarithmus.", "Mit dem Zehnerlogarithmus käme ein anderer Wert heraus. In der Rechnung steckt der natürliche Logarithmus ln."],
      ["Für kleine p gilt ln(1 ± p/100) genau gleich ±p/100, deshalb stimmt die Regel exakt.", "Das ist nur eine Näherung. Dein Vergleich oben zeigt eine Abweichung."],
      ["Die Zahl gibt den Prozentsatz an, bei dem sich der Bestand in einer Zeiteinheit ändert.", "Die Zeit in der Regel hängt vom Prozentsatz p ab. Die Zahl im Zähler ist kein Prozentsatz."],
    ], 1)],
    "Schau auf deine Gleichung mit ln. Welche zwei Logarithmen stehen in dem Bruch?",
    "Für kleine Zahlen x gilt ln(1 + x) ≈ x. Was wird dann aus dem Nenner?",
    [
      wl("Zähler", `100 · ln(${factor}) ist ungefähr ${fm(cl(100 * ln(factor), 1))}. Das rundet man zu ${rule}.`, undefined, [`100 · ln(${factor}) ≈ ${fm(cl(100 * ln(factor), 1))}`]),
      wl("Nenner", "Für kleine p gilt ln(1 + p/100) ≈ p/100 bzw. ln(1 − p/100) ≈ −p/100. Aus dem Bruch wird so ungefähr die Faustregel.", undefined, [grow ? `${lnTxt} : ln(${qT}) ≈ ${rule} : p` : `${lnTxt} : (−ln(${qT})) ≈ ${rule} : p`]),
    ]);

  return { intro, steps: [s1, s2, s3, s4] };
}
const coinW = (rng: Rng) => rng() < 0.5;

// ===========================================================================
// knobel-qwachs-glocke: Der Hochpunkt der Glocke

function glocke(level: Level, rng: Rng): Draft {
  // f(x) = c · x^t · e^(kx), k < 0
  const c = pick(rng, [1, 2, 3, 4]);
  const t = level === 1 ? 1 : level === 2 ? pick(rng, [2, 4]) : pick(rng, [3, 5]);
  const k = level === 1 ? pick(rng, [-0.25, -0.5, -1, -2, -4]) : pick(rng, [-0.5, -1, -2]);
  const p = Array.from({ length: t + 1 }, (_, i) => (i === t ? c : 0));
  const xe = t / -k;
  const f = ep(p, k);
  const f1 = epD(f);
  const ye = epAt(f, xe);
  const fTex = `$f(x) = ${epTex(f)}$`;
  const uTxt = `${c === 1 ? "" : c}${t === 1 ? "x" : "x" + SUPS[t]}`;
  const duTxt = `${c * t === 1 ? "1" : c * t}${t === 1 ? "" : t === 2 ? "x" : "x" + SUPS[t - 1]}`;
  const onlyU = { term: epInput(ep(pderive(p), k)), message: "Du hast nur den ersten Faktor abgeleitet. Bei einem Produkt braucht die Produktregel beide Summanden.", why: "Die Produktregel lautet u′ · v + u · v′.", next: "Leite auch e^(kx) ab und addiere.", row: 0 };
  const noInner = { term: epInput(ep(padd(pderive(p), p), k)), message: "Prüfe die Ableitung von e^(kx). Die Kettenregel liefert noch einen Faktor. Welchen?", why: "Die innere Funktion kx hat die Ableitung k.", next: "Leite e^(kx) mit der Kettenregel ab.", row: 1 };
  const s1 = S("Bestimme die Ableitung f′(x) mit der Produktregel.",
    [text(fTex), text("f′(x) = ", T(epInput(f1), [onlyU, noInner]))],
    "f(x) ist ein Produkt aus zwei Faktoren. Wie lautet die Produktregel, und wie leitest du e^(kx) ab?",
    `Setze u(x) = ${uTxt} und v(x) = ${expShow(k)}. Bestimme u′ und v′ und setze in u′ · v + u · v′ ein.`,
    [
      wl("Produktregel", "Ein Produkt wird mit u′ · v + u · v′ abgeleitet.", undefined, [`u(x) = ${uTxt}`, `v(x) = ${expShow(k)}`]),
      wl("Teile ableiten", `u′ ist die Ableitung der Potenz. Für v gilt die Kettenregel: Die innere Funktion ${k === -1 ? "−x" : fm(k) + "x"} hat die Ableitung ${fm(k)}.`, undefined, [`u′(x) = ${duTxt}`, `v′(x) = ${fm(k)} · ${expShow(k)}`]),
      wl("Zusammensetzen und ausklammern", "Beide Summanden haben den Faktor e^(kx). Er wird ausgeklammert.", undefined, [`f′(x) = ${show(epInput(f1))}`]),
    ]);

  const mist = [
    ...(t > 1 ? [mr(0, t % 2 === 0 ? "Bei x = 0 ist f′ auch 0. Dort ist aber f(0) = 0, und f ist sonst positiv. Dort liegt also der kleinste Wert, kein Hochpunkt." : "Bei x = 0 ist f′ auch 0. Wechselt f′ dort das Vorzeichen? Prüfe mit einer Zahl kleiner und einer größer als 0.", 1)] : []),
    mr(cl(ye, 2), "Das ist der y-Wert des Hochpunkts. Gesucht ist die Stelle auf der x-Achse.", 1),
  ];
  const s2 = S(t === 1 ? "Wo liegt der Hochpunkt? Setze f′(x) = 0." : "Wo liegt der Hochpunkt? Setze f′(x) = 0 und prüfe die Stellen.",
    [line("x = ", N(xe, mist.filter((m) => Math.abs(m.value - xe) > 1e-9), { width: 4 }))],
    t === 1
      ? "Ein Produkt ist 0, wenn ein Faktor 0 ist. Welcher Faktor von f′ kann 0 werden, und welcher nie?"
      : "Ein Produkt ist 0, wenn ein Faktor 0 ist. Welche Faktoren von f′ können 0 werden? Welche Stelle gehört zum Hochpunkt?",
    t === 1
      ? "Der Faktor mit e kann nie 0 werden. Setze die Klammer gleich 0 und löse nach x auf."
      : "Setze jeden Faktor außer dem mit e gleich 0. Skizziere f: Welche der Stellen ist eine Spitze nach oben?",
    [
      wl("Faktoren", `Ein Produkt ist 0, wenn ein Faktor 0 ist. Der Faktor ${expShow(k)} ist für jedes x größer als 0. Also muss der andere Faktor 0 sein.`),
      wl("Gleichung lösen", t === 1 ? "Setze die Klammer gleich 0 und löse nach x auf." : "Setze den Faktor ohne e gleich 0. Aus der Form x^n · (…) = 0 folgen zwei Stellen.", undefined, [`${show(polyInput(f1.p))} = 0`, t === 1 ? `x = ${fm(xe)}` : `x = 0 oder x = ${fm(xe)}`]),
      ...(t > 1 ? [wl("Welche Stelle?", t % 2 === 0
        ? `Bei x = 0 ist f(0) = 0, und f ist sonst positiv. Dort liegt also ein Tiefpunkt. Der Hochpunkt liegt bei x = ${fm(xe)}.`
        : `Bei x = 0 wechselt f′ das Vorzeichen nicht. Dort liegt kein Extrempunkt. Der Hochpunkt liegt bei x = ${fm(xe)}.`)] : []),
    ]);

  const s3 = S("Berechne den y-Wert des Hochpunkts. Runde auf zwei Dezimalstellen.",
    [line("y = ", N(ye, [mr(cl(xe, 2), "Das ist die x-Koordinate. Setze sie in f ein und berechne den Funktionswert.", 0)].filter((m) => Math.abs(m.value - cl(ye, 2)) > 1e-9), { round: 2, width: 5 }))],
    `Setze x = ${fm(xe)} in ${fTex} ein. Welchen Wert hat die Hochzahl?`,
    "Rechne zuerst die Hochzahl im Exponenten aus und multipliziere dann mit dem Faktor vor e.",
    [
      wl("Einsetzen", `Setze die Stelle x = ${fm(xe)} in f ein.`, undefined, [`f(${fm(xe)}) = ${c === 1 ? "" : `${c} · `}${fm(cl(Math.pow(xe, t)))} · e^(${fm(cl(k * xe))})`]),
      wl("Ergebnis", "Mit dem Taschenrechner, auf zwei Dezimalstellen gerundet:", undefined, [`y ≈ ${fm(cl(ye, 2))}`]),
    ]);

  const reason = t === 1
    ? pickOne(rng, "Die Ableitung wechselt an dieser Stelle von positiven zu negativen Werten.", [["Die Ableitung ist an dieser Stelle positiv, und der Graph steigt dort noch weiter nach oben.", "Wenn f′ positiv ist, steigt der Graph. Am Hochpunkt hört das Steigen auf."],
      ["Die Funktion hat an dieser Stelle den Wert 0.", "Der Funktionswert ist hier größer als 0. Der Wert 0 sagt nichts über die Höhe aus."]], 1)
    : t % 2 === 0
      ? pickOne(rng, "Der Faktor mit e ist für jedes x positiv und kann deshalb nie den Wert 0 annehmen.", [["Der Faktor mit e kann 0 werden, deshalb liefert er die zweite Nullstelle von f′.", "Dann müsste e^(kx) irgendwo 0 sein. Das ist nie der Fall."],
      ["Der Faktor mit e ist konstant und fällt beim Lösen von f′ = 0 deshalb einfach weg, ohne zu stören.", "Der Faktor e^(kx) hängt von x ab. Er kann aber nie 0 werden."]], 1)
      : pickOne(rng, "Bei x = 0 hat f′ eine Nullstelle gerader Vielfachheit ohne Vorzeichenwechsel.", [["Bei x = 0 ist f′ gleich 0, und jede Nullstelle von f′ ist eine Extremstelle von f.", "Es braucht zusätzlich einen Vorzeichenwechsel von f′. Schau auf den Faktor in f′, der bei x = 0 null wird."],
      ["Bei x = 0 ist f(0) = 0, und der Wert 0 kann kein Extremwert sein.", "Der Wert 0 kann durchaus ein Extremwert sein. Entscheidend ist das Vorzeichen von f′."]], 1);
  const s4 = S(t === 1 ? "Woran erkennst du, dass bei dieser Stelle ein Hochpunkt liegt?" : t % 2 === 0 ? "Warum kommen als Nullstellen von f′ nur Nullstellen des Faktors ohne e in Frage?" : "Warum ist x = 0 kein Hochpunkt, obwohl f′(0) = 0 gilt?",
    [reason],
    t === 1 ? "Was muss die Ableitung links und rechts von einem Hochpunkt tun?" : t % 2 === 0 ? "Welche Werte kann der Faktor mit e überhaupt annehmen?" : "Hat f′ bei x = 0 einen Vorzeichenwechsel? Schau auf die Faktoren von f′.",
    t === 1 ? "Setze ein x kleiner und ein x größer als deine Stelle in f′ ein. Welche Vorzeichen kommen heraus?" : t % 2 === 0 ? "Setze verschiedene x in e^(kx) ein. Kommt jemals 0 heraus?" : "Setze x = −1 und x = 1 in f′ ein. Vergleiche die Vorzeichen.",
    [wl("Begründung", t === 1
      ? "Links vom Hochpunkt steigt f, dort ist f′ positiv. Rechts fällt f, dort ist f′ negativ. Genau das ist ein Vorzeichenwechsel von + nach −."
      : t % 2 === 0
        ? "Eine e-Funktion ist immer positiv. Ein Produkt ist nur 0, wenn der andere Faktor 0 ist."
        : `Der Faktor x${SUPS[t - 1]} in f′ ist links und rechts von 0 positiv. Das Vorzeichen von f′ bleibt gleich. Ohne Vorzeichenwechsel gibt es kein Extremum.`)]);

  return { intro: [text(`Gegeben ist die Funktion ${fTex}. Sie hat genau einen Hochpunkt.`)], steps: [s1, s2, s3, s4] };
}

// ===========================================================================
// knobel-qwachs-modell: Welches Wachstum ist es?

type Model = "lin" | "exp" | "begr" | "logi";

function series(rng: Rng, level: Level): { model: Model; values: number[]; q?: number; S?: number } {
  const n = level === 3 ? 6 : 5;
  const models: Model[] = level === 1 ? ["lin", "exp"] : level === 2 ? ["exp", "begr"] : ["begr", "logi"];
  const model = pick(rng, models);
  if (model === "lin") {
    const d = pick(rng, [3, 4, 5, 6, 8, 10]) * (coin2(rng) ? 1 : -1);
    const b0 = d > 0 ? randInt(rng, 5, 30) : randInt(rng, 50, 90);
    return { model, values: Array.from({ length: n }, (_, i) => b0 + d * i) };
  }
  if (model === "exp") {
    const q = pick(rng, [2, 3]);
    const b0 = pick(rng, [2, 3, 4, 5]);
    return { model, values: Array.from({ length: n }, (_, i) => b0 * q ** i), q };
  }
  if (model === "begr") {
    const m = pick(rng, [1, 2, 3, 4]);
    const g = 32 * m * (coin2(rng) ? 1 : -1);
    const Sx = g > 0 ? pick(rng, [100, 120, 150, 200]) : pick(rng, [20, 25, 30]) ;
    const b0 = g > 0 ? Sx - g : Sx - g;
    if (b0 <= 0) return series(rng, level);
    return { model, values: Array.from({ length: n }, (_, i) => Sx - (Sx - b0) / 2 ** i), S: Sx };
  }
  // logistisch: Werte aus S / (1 + a e^(−kt)), ganzzahlig gerundet, Differenzen erst größer, dann kleiner
  for (let tries = 0; tries < 400; tries++) {
    const Sx = pick(rng, [40, 60, 80, 100, 120, 150, 200]);
    const a = pick(rng, [8, 10, 12, 15, 20, 25]);
    const kk = pick(rng, [0.8, 1, 1.2, 1.5]);
    const t0 = randInt(rng, 0, 1);
    const values = Array.from({ length: n }, (_, i) => Math.round(Sx / (1 + a * Math.exp(-kk * (i + t0)))));
    const d = values.slice(1).map((v, i) => v - values[i]);
    const imax = d.indexOf(Math.max(...d));
    if (imax >= 1 && imax <= n - 3 && d[imax] > d[0] * 1.5 && d[imax] > d[d.length - 1] * 1.5 && values[n - 1] < Sx * 0.97 && values[0] >= 1 && d.every((x) => x > 0) && d.filter((x) => x === d[imax]).length === 1) return { model, values, S: Sx };
  }
  return series(rng, level);
}
const coin2 = (rng: Rng) => rng() < 0.5;

const MODEL_NAME: Record<Model, string> = {
  lin: "gleichmäßig: immer dasselbe kommt dazu",
  exp: "exponentiell: immer derselbe Faktor",
  begr: "begrenzt: nähert sich einer Grenze",
  logi: "logistisch: erst schneller, dann langsamer",
};

function modell(level: Level, rng: Rng): Draft {
  const { model, values, S: Sx } = series(rng, level);
  const n = values.length;
  const d = values.slice(1).map((v, i) => v - values[i]);
  const dShow = d.map((x) => fm(x)).join(", ");
  const unit = pick(rng, ["Stunde", "Woche", "Tag"]);
  const header = tab([`Zeit t (in ${unit === "Stunde" ? "Stunden" : unit === "Woche" ? "Wochen" : "Tagen"})`, ...values.map((_, i) => String(i))], [["Messwert B", ...values.map((v) => fm(v))]]);

  const intro = [text(`Eine Messreihe: Zu gleichen Zeitabständen wird ein Messwert B notiert. Welches Wachstumsmodell passt?`), header];

  const sd = S("Berechne die Änderungen von einem Messwert zum nächsten.",
    [text("Die Differenzen:"), ...d.map((x, i) => line(`B(${i + 1}) − B(${i}) = `, N(x, [mr(-x, "Achte auf die Reihenfolge der Subtraktion: Neuer Wert minus alter Wert. Wird der Wert größer oder kleiner?", 0)].filter((m) => m.value !== x), { width: 4 })))],
    "Ziehe immer den früheren Messwert vom späteren ab. Nimm die Werte aus der Tabelle.",
    `Beginne mit B(1) − B(0). Lies beide Werte in der Tabelle ab.`,
    [wl("Differenzen", "Die Differenz zeigt, wie viel von einem Messzeitpunkt zum nächsten dazukommt (oder wegfällt).", undefined, d.map((x, i) => `B(${i + 1}) − B(${i}) = ${fm(values[i + 1])} − ${fm(values[i])} = ${fm(x)}`))]);

  const steps = [sd];
  if (level < 3) {
    const ratios = d.slice(1).map((x, i) => x / d[i]);
    steps.push(S("Wie verhalten sich die Differenzen zueinander? Teile jede Differenz durch die davor.",
      [text("Der Quotient zweier aufeinanderfolgender Differenzen:"), ...ratios.map((r, i) => line(`${fm(d[i + 1])} : ${fm(d[i])} = `, N(r, [mr(1 / r, "Du hast die Division umgekehrt. Teile die spätere Differenz durch die frühere.", 1)].filter((m) => Math.abs(m.value - r) > 1e-9), { width: 4 })))],
      "Teile die zweite Differenz durch die erste, dann die dritte durch die zweite und so weiter.",
      "Ist das Ergebnis größer oder kleiner als 1? Was bedeutet das für die Änderungen?",
      [wl("Quotienten der Differenzen", "Bei gleichmäßigem Wachstum bleiben die Differenzen gleich, der Quotient ist 1. Bei exponentiellem Wachstum wachsen sie mit einem festen Faktor größer als 1. Bei begrenztem Wachstum schrumpfen sie mit einem festen Faktor kleiner als 1.", undefined, ratios.map((r, i) => `${fm(d[i + 1])} : ${fm(d[i])} = ${fm(r)}`))]));
  } else {
    const imax = d.map((x) => Math.abs(x)).indexOf(Math.max(...d.map((x) => Math.abs(x))));
    steps.push(S("In welchem Zeitabschnitt ändert sich der Messwert am stärksten (größter Betrag)? Gib den Anfang des Abschnitts an.",
      [line("Der Abschnitt beginnt bei t = ", N(imax, [mr(imax + 1, "Das ist das Ende des Abschnitts. Gefragt ist, bei welchem t der Abschnitt beginnt.", 1)].filter((m) => m.value !== imax), { width: 3 }))],
      "Schau auf deine Differenzen. Welche ist die größte? Wo steht sie in der Reihenfolge?",
      "Die erste Differenz gehört zum Abschnitt von t = 0 bis t = 1, die zweite zu t = 1 bis t = 2 und so weiter.",
      [wl("Größte Differenz", `Die größte Differenz ist ${fm(d[imax])}. Sie gehört zum Abschnitt, der bei t = ${imax} beginnt.`, undefined, [`${dShow}`])]));
  }

  // Modellwahl: Beschreibung der Differenzen (dem Betrag nach) und Erwartung je Modell
  const abs = d.map((x) => Math.abs(x));
  const hasNeg = d.some((x) => x < 0);
  const dem = hasNeg ? "dem Betrag nach " : "";
  const actual = abs.every((x) => x === abs[0]) ? "gleich groß"
    : abs.every((x, i) => i === 0 || x > abs[i - 1]) ? "immer größer"
      : abs.every((x, i) => i === 0 || x < abs[i - 1]) ? "immer kleiner" : "erst größer und dann kleiner";
  const expected: Record<Model, string> = { lin: "gleich groß", exp: "immer größer", begr: "immer kleiner", logi: "erst größer und dann kleiner" };
  const nameOf: Record<Model, string> = { lin: "gleichmäßigen Wachstum", exp: "exponentiellen Wachstum", begr: "begrenzten Wachstum", logi: "logistischen Wachstum" };
  const note = (m: Model) => `Beim ${nameOf[m]} sind die Differenzen ${dem}${expected[m]}. Deine Differenzen (${dShow}) sind ${dem}${actual}.`;
  const notes: Record<Model, string> = { lin: note("lin"), exp: note("exp"), begr: note("begr"), logi: note("logi") };
  const order: Model[] = shuffle(rng, ["lin", "exp", "begr", "logi"] as Model[]);
  const choice = pickOne(rng, MODEL_NAME[model], order.filter((m) => m !== model).map((m) => [MODEL_NAME[m], notes[m]] as [string, string]), steps.length);
  steps.push(S("Welches Modell passt zu der Messreihe?", [choice],
    "Welche Eigenschaft der Differenzen gehört zu welchem Modell? Gleich, größer werdend, kleiner werdend, erst größer dann kleiner?",
    "Vergleiche deine Differenzen aus den ersten Schritten mit diesen vier Mustern.",
    [wl("Ergebnis", model === "lin" ? "Die Differenzen sind gleich groß. Der Messwert ändert sich in jedem Schritt um dasselbe." : model === "exp" ? "Die Differenzen werden mit einem festen Faktor größer als 1 größer. Das ist typisch für exponentielles Wachstum." : model === "begr" ? "Die Differenzen werden mit einem festen Faktor kleiner als 1 kleiner. Der Messwert nähert sich einer Grenze." : "Die Differenzen wachsen zuerst und schrumpfen dann. Das ist typisch für logistisches Wachstum.")]));

  if (model === "lin" || model === "exp") {
    const next = model === "lin" ? values[n - 1] + d[0] : values[n - 1] * (values[1] / values[0]);
    steps.push(S(`Setze die Reihe fort. Wie groß ist B(${n}) nach dem passenden Modell?`,
      [line(`B(${n}) = `, N(next, (model === "exp" ? [mr(values[n - 1] + d[d.length - 1], "Hier hast du dieselbe Änderung wie zuletzt addiert. Beim exponentiellen Wachstum wird mit einem Faktor multipliziert.", 0)] : []), { width: 4 }))],
      model === "lin" ? "Wie viel kommt in jedem Schritt dazu? Rechne ab dem letzten Messwert weiter." : "Mit welchem Faktor wird von einem Messwert zum nächsten multipliziert? Rechne ab dem letzten Messwert weiter.",
      "Nimm den letzten Messwert aus der Tabelle und wende den gleichen Schritt noch einmal an.",
      [wl("Fortsetzen", model === "lin" ? "Zum letzten Wert kommt die gleiche Änderung wie bisher dazu." : "Der letzte Wert wird mit dem gleichen Faktor multipliziert wie bisher.", undefined, [model === "lin" ? `${fm(values[n - 1])} + ${fm(d[0])} = ${fm(next)}` : `${fm(values[n - 1])} · ${fm(values[1] / values[0])} = ${fm(next)}`])]));
  } else if (model === "begr" && level < 3) {
    steps.push(S("Welcher Grenze nähern sich die Messwerte? Die Änderungen schrumpfen in jedem Schritt mit dem Faktor aus Schritt 2.",
      [line("Grenze: ", N(Sx!, [mr(values[n - 1], "Das ist der letzte Messwert. Die Änderungen gehen aber weiter, auch wenn sie klein werden.", 0), mr(values[n - 1] + d[d.length - 1] / 2, "Das wäre der nächste Messwert, nicht die Grenze. Danach geht es weiter.", 0)].filter((m) => Math.abs(m.value - Sx!) > 1e-9), { width: 4 }))],
      "Wie viel kommt insgesamt noch dazu, wenn die nächsten Änderungen immer halb so groß wie die letzte sind?",
      "Die letzte Änderung ist " + fm(d[d.length - 1]) + ". Die nächste ist halb so groß, dann wieder halb so groß. Wie groß ist die Summe aller weiteren Änderungen?",
      [wl("Restliche Änderungen", `Die nächsten Änderungen sind ${fm(d[d.length - 1] / 2)}, ${fm(d[d.length - 1] / 4)}, und so weiter. Alle zusammen sind genauso groß wie die letzte Änderung.`, undefined, [`${fm(d[d.length - 1] / 2)} + ${fm(d[d.length - 1] / 4)} + … = ${fm(d[d.length - 1])}`]), wl("Grenze", "Die Grenze ist der letzte Messwert plus alle weiteren Änderungen.", undefined, [`${fm(values[n - 1])} + ${fm(d[d.length - 1])} = ${fm(Sx!)}`])]));
  }
  return { intro, steps };
}

// ===========================================================================
// knobel-qwachs-dgl: Funktionen, die ihre eigene Ableitung sind

function dgl(level: Level, rng: Rng): Draft {
  const c0 = pick(rng, [2, 3, 4, 5]);
  const k = level === 1 ? 1 : pick(rng, level === 2 ? [2, 3, -1, -2, 4] : [2, 3, -1, -2, 4]);
  const lead = (kk: number) => (kk === 1 ? "" : kk === -1 ? "−" : `${fm(kk)} · `);
  const kfx = (name: string) => `${lead(k)}${name}(x)`;
  const eS = k === 1 ? "e^x" : expShow(k);
  const intro = [text(level === 1
    ? "Für die Funktion f(x) = e^x gilt f′(x) = f(x). Die Ableitung ist also wieder dieselbe Funktion."
    : `Gesucht sind Funktionen f mit f′(x) = ${kfx("f")}. Die Ableitung ist ein festes Vielfaches der Funktion.`)];

  const d1 = `${cl(c0 * k)}${expInput(k)}`;
  const s1 = S(`Leite g(x) = ${c0} · ${eS} ab.`,
    [text("g′(x) = ", T(d1, [
      { term: expInput(k), message: `Der Faktor ${c0} vor der e-Funktion gehört zur Funktion und bleibt beim Ableiten erhalten.`, why: "Ein konstanter Faktor bleibt beim Ableiten stehen.", next: "Leite die e-Funktion ab und multipliziere mit dem Faktor.", row: 0 },
      ...(k !== 1 ? [{ term: `${c0}${expInput(k)}`, message: "Beim Ableiten von e^(kx) kommt noch der Faktor k aus der Kettenregel dazu.", why: "Die innere Funktion kx hat die Ableitung k.", next: "Multipliziere mit der Ableitung der Hochzahl.", row: 1 }] : []),
    ]))],
    k === 1 ? `Der Faktor ${c0} bleibt stehen. Wie lautet die Ableitung von e^x?` : `Der Faktor ${c0} bleibt stehen. Wie leitest du ${eS} ab? Denke an die Kettenregel.`,
    k === 1 ? "Ein Faktor vor der Funktion bleibt beim Ableiten erhalten. Was ist die Ableitung von e^x?" : `Die Ableitung von e^(kx) ist k · e^(kx). Setze k = ${fm(k)} ein und multipliziere mit ${c0}.`,
    [
      wl("Faktor bleibt stehen", `Ein konstanter Faktor bleibt beim Ableiten stehen. Es bleibt ${c0} · (${eS})′.`),
      ...(k === 1
        ? [wl("Ableitung von e^x", "e^x ist seine eigene Ableitung.", undefined, [`g′(x) = ${c0} · e^x`])]
        : [wl("Kettenregel", `Die innere Funktion ${k === -1 ? "−x" : `${fm(k)}x`} hat die Ableitung ${fm(k)}.`, undefined, [`g′(x) = ${c0} · ${pt(k)} · ${eS} = ${show(d1)}`])]),
      wl("Vergleich mit g", `Die Ableitung ist ${k === 1 ? "wieder g(x)" : `${lead(k)}g(x)`}, denn vor der e-Funktion steht derselbe Faktor ${c0}.`, undefined, [`g′(x) = ${kfx("g")}`]),
    ]);
  const steps = [s1];

  if (level < 3) {
    const acc = { accept: "x > 1", distinct: "c", acceptMessage: `Diese Zahl passt nicht zur Vorgabe. Der Faktor c der ersten Funktion soll größer als 1 sein, der der zweiten kleiner als 0.` };
    const c1 = pick(rng, [2, 3, 4, 5]), c2 = pick(rng, [-1, -2, -3]);
    const row = (cc: number) => {
      const m = mx().t("f(x)=").num(cc, [], { ...acc, accept: cc > 0 ? "x > 1" : "x < 0", width: 3 }).t("\\cdot e^{");
      if (level === 1) m.t("x"); else m.num(k, [mr(-k, "Prüfe das Vorzeichen in der Hochzahl. Die Kettenregel bringt genau diese Zahl vor die Funktion.", 0), mr(1, "Welche Zahl steht in f′(x) = ☐ · f(x)? Diese Zahl gehört in die Hochzahl.", 0)], { width: 3 }).t("x");
      return m.t("}").done("left");
    };
    steps.push(S(level === 1 ? "Gib zwei verschiedene Funktionen an, die ebenfalls f′(x) = f(x) erfüllen: eine mit einem Faktor c größer als 1, eine mit negativem Faktor c." : `Gib zwei verschiedene Funktionen der Form c · e^(kx) an, die f′(x) = ${kfx("f")} erfüllen. Wähle für die erste einen Faktor c größer als 1, für die zweite einen negativen.`,
      [row(c1), row(c2)],
      level === 1 ? "Was hat dein Ergebnis aus Schritt 1 gezeigt? Bleibt der Faktor vor e^x beim Ableiten stehen?" : "Was hat dein Ergebnis aus Schritt 1 über den Faktor vor der e-Funktion gezeigt? Welche Hochzahl macht aus der Ableitung das k-Fache?",
      level === 1 ? "Wenn der Faktor beim Ableiten stehen bleibt, passt jede Zahl vor e^x. Welche Zahlen erfüllen die beiden Vorgaben für c?" : "Die Zahl k aus f′(x) = k · f(x) steht in der Hochzahl. Vor e darf jede Zahl stehen. Achte nur auf die Vorgaben für c.",
      [
        wl("Faktor bleibt", "Ein Faktor vor der Funktion bleibt beim Ableiten stehen. Er stört die Eigenschaft nicht.", undefined, [`(c · ${eS})′ = ${lead(k)}c · ${eS}`]),
        wl("Lösungen", `Jede Zahl c liefert eine passende Funktion, zum Beispiel c = ${fm(c1)} und c = ${fm(c2)}.`),
      ]));
    const ok = level === 1
      ? "Der Faktor c bleibt beim Ableiten stehen: (c · e^x)′ = c · e^x."
      : "Der Faktor c bleibt beim Ableiten stehen, k kommt aus der Kettenregel dazu.";
    steps.push(S("Warum gibt es unendlich viele solche Funktionen?",
      [pickOne(rng, ok, [["Beim Ableiten verschwindet der Faktor c vor der e-Funktion, deshalb passt jedes c und jedes k.", "In Schritt 1 ist der Faktor beim Ableiten stehen geblieben. Er verschwindet nicht."],
      ["Die Ableitung der e-Funktion ist gleich 0, deshalb passt jedes c.", "Die Ableitung der e-Funktion ist wieder die e-Funktion, nicht 0."]], 1)],
      "Was hast du in Schritt 1 über den Faktor vor der e-Funktion gefunden?",
      "Probiere zwei verschiedene Faktoren aus. Bleibt die Eigenschaft erhalten?",
      [wl("Begründung", ok)]));
  } else {
    const P = pick(rng, [2, 3, 4, 5, -2, -3]);
    steps.push(S(`Außerdem soll f(0) = ${fm(P)} gelten. Wie groß ist der Faktor c in f(x) = c · ${eS}?`,
      [line("c = ", N(P, [mr(P * k, "Setze x = 0 in f ein. Was ist e^0?", 0), mr(1, "Das wäre die Funktion ohne Faktor. Setze x = 0 ein und vergleiche mit f(0).", 0)].filter((m) => m.value !== P), { width: 3 }))],
      "Setze x = 0 in f(x) = c · e^(kx) ein. Was ist e^0?",
      "Wegen e^0 = 1 bleibt von der e-Funktion nur der Faktor c. Was folgt für c?",
      [wl("x = 0 einsetzen", "Für x = 0 ist die Hochzahl 0, und e^0 = 1.", undefined, ["f(0) = c · e^0 = c"]), wl("Faktor", `Mit f(0) = ${fm(P)} folgt der Faktor.`, undefined, [`c = ${fm(P)}`])]));
    steps.push(S(`Gib die Funktion an, die f′(x) = ${kfx("f")} und f(0) = ${fm(P)} erfüllt.`,
      [text("f(x) = ", T(`${cl(P)}${expInput(k)}`, [
        { term: expInput(k), message: "Prüfe f(0): Hier kommt eine andere Zahl als verlangt heraus.", why: "Der Faktor vor e legt den Wert bei x = 0 fest.", next: "Setze x = 0 in deine Funktion ein.", row: 0 },
        { term: `${cl(P * k)}${expInput(k)}`, message: "Prüfe f(0): Der Faktor vor e ist nicht der Wert bei x = 0.", why: "Beim Ableiten kommt k dazu, hier ist aber f gesucht, nicht f′.", next: "Setze x = 0 in deine Funktion ein und vergleiche.", row: 0 },
      ]))],
      "Schreibe f(x) = c · e^(kx) auf, mit dem Wert für c aus dem vorigen Schritt und dem passenden k.",
      `Der Faktor ist c aus Schritt 2. Die Hochzahl enthält die Zahl k aus f′(x) = k · f(x).`,
      [wl("Funktion", "Setze c und k ein.", undefined, [`f(x) = ${show(`${cl(P)}${expInput(k)}`)}`])]));
    steps.push(S(`Wie groß ist f(1) für diese Funktion? Runde auf zwei Dezimalstellen.`,
      [line("f(1) ist ungefähr ", N(P * Math.exp(k), [mr(P, "Das ist f(0). Setze x = 1 in deine Funktion ein.", 0)], { round: 2, width: 5 }), ".")],
      "Setze x = 1 in deine Funktion ein. Was steht dann in der Hochzahl von e?",
      "Berechne zuerst e hoch der Hochzahl und multipliziere dann mit dem Faktor vor e.",
      [wl("Einsetzen", "Setze x = 1 in f ein.", undefined, [`f(1) = ${fm(P)} · e^(${fm(k)}) ≈ ${fm(cl(P * Math.exp(k), 2))}`])]));
  }
  return { intro, steps };
}

export const knobelK12WachstumBlocks: BlockDef[] = [
  blk("knobel-qwachs-verdopplung", verdopplung),
  blk("knobel-qwachs-glocke", glocke),
  blk("knobel-qwachs-modell", modell),
  blk("knobel-qwachs-dgl", dgl),
];

