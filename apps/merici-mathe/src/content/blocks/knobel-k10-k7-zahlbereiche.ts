// Klasse 10 · Kapitel 7 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Zahlbereichen und Grenzprozessen.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Erst vermuten (ohne Wertung), Zahlenlücken mit Bedingung, Beweiszeilen ordnen,
// Fehlersuche und Auswahl mit Rückmeldung.

import type { BlockDef, Content, Inline, Level, Rng, SelectGap } from "../types";
import { block, type Draft, fmt, gcd, line, mr, num, pick, pickOne, rgap, S, sample, shuffle, tab, text, wl } from "./util-knobel-k10";
import { guess, kochFig, stretchFig } from "./util-knobel-k10-bilder";

const modPowOrder = (n: number): number => {
  // Länge der Periode von 1/n (n ohne die Primfaktoren 2 und 5): kleinstes k mit 10^k ≡ 1 (mod n)
  let m = n;
  while (m % 2 === 0) m /= 2;
  while (m % 5 === 0) m /= 5;
  if (m === 1) return 0;
  let r = 10 % m, k = 1;
  while (r !== 1) { r = (r * 10) % m; k++; }
  return k;
};
/** Dezimalstellen von z/n (nach dem Komma), count Stück */
function digits(z: number, n: number, count: number): string {
  let r = z % n, out = "";
  for (let i = 0; i < count; i++) { r *= 10; out += Math.floor(r / n); r %= n; }
  return out;
}

const frac = (z: number, n: number) => ({ frac: { num: num(z, { width: 4, signed: false, decimal: false }), den: num(n, { width: 4, signed: false, decimal: false }), reduce: "remark" as const } }) as Inline;

// ===========================================================================
// knobel-zahl-periode: Periodenlänge-Detektiv

function periode(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const lo = pick(rng, [30, 40, 50, 60]);
    const hi = lo * 4;
    const finite: number[] = [];
    for (let n = lo + 1; n < hi; n++) if (modPowOrder(n) === 0 && n !== 100 && n !== 10) finite.push(n);
    const member = finite.map((n) => `x = ${n}`).join(" or ");
    const picks = sample(rng, finite, 3);
    const g = (v: number) => num(v, { width: 4, signed: false, decimal: false, accept: member, distinct: "n", acceptMessage: `Diese Zahl passt nicht. Prüfe: Liegt n zwischen ${lo} und ${hi}, ist es nicht 100, und geht 1 : n auf?` });
    const n2 = pick(rng, [3, 7, 9, 11, 13]) * 4;
    const k = pick(rng, [[1, 40], [1, 8], [1, 16], [1, 50], [1, 80], [1, 125], [1, 32]]);
    const places = digits(1, k[1], 10).replace(/0+$/, "").length;
    return {
      steps: [
        S(`Finde drei verschiedene Zahlen n zwischen ${lo} und ${hi} (nicht 100), bei denen 1 : n aufgeht.`, [text("Aufgehen heißt: Die Dezimalzahl hat nur endlich viele Stellen, wie 1 : 4 = 0,25."), line("n = ", g(picks[0]), "   n = ", g(picks[1]), "   n = ", g(picks[2]))],
          "Welche kleinen Nenner gehen auf? Was kannst du mit ihnen machen, um größere zu finden?", "Ein Nenner, der aufgeht, passt in 10, 100, 1 000 … . Aus welchen Faktoren besteht eine solche Zahl?",
          [wl("Nur 2 und 5", "1 : n geht auf, wenn n nur die Primfaktoren 2 und 5 hat.", undefined, [`Zum Beispiel ${picks.join(", ")}`])]),
        S(`Ohne zu rechnen: Geht 1 : ${n2} auf? Wähle die richtige Begründung.`, [pickOne(rng, `Nein, ${n2} hat neben 2 noch einen anderen Primfaktor.`, [
          [`Ja, ${n2} ist gerade, und gerade Nenner gehen auf.`, "Auch 6 ist gerade, und 1 : 6 hört nie auf."],
          [`Nein, ${n2} ist größer als 10.`, "1 : 16 geht auf, obwohl 16 größer als 10 ist."],
          [`Ja, ${n2} ist durch 4 teilbar, und 1 : 4 geht auf.`, "Es müssen alle Primfaktoren passen, nicht nur ein Teil."],
        ], 0)], `Zerlege ${n2} in Primfaktoren.`, "Welche Primfaktoren hat 10?",
          [wl("Primfaktoren", `${n2} = 4 · ${n2 / 4}. Der Faktor ${n2 / 4} steckt in keiner Zehnerpotenz.`)]),
        S(`Wie viele Nachkommastellen hat 1 : ${k[1]}?`, [line("Stellen: ", num(places, { width: 2, signed: false, decimal: false, mistakes: [mr(String(k[1]).length, "Die Stellenzahl hängt nicht von der Länge der Zahl ab. Suche die passende Zehnerpotenz.", 0)] }))],
          `Mit welcher Zahl musst du ${k[1]} malnehmen, damit 10, 100 oder 1 000 … herauskommt?`, "Suche die kleinste Zehnerpotenz, die durch den Nenner teilbar ist.",
          [wl("Zehnerpotenz", `Die kleinste Zehnerpotenz, in die ${k[1]} passt, hat ${places} Nullen.`, undefined, [`1 : ${k[1]} = ${fmt(1 / k[1])}`])]),
      ],
    };
  }
  if (level === 2) {
    const [a, b] = sample(rng, [3, 4, 5, 6], 2);
    const per = (k: number) => Number(digits(k, 7, 6));
    const gapK = (k: number) => num(per(k), { width: 7, signed: false, decimal: false, mistakes: [1, 2, 3, 4, 5, 6].filter((j) => j !== k).map((j) => mr(per(j), `Diese Ziffern stimmen im Kreis, aber der Anfang passt nicht. Wie groß ist ${k}/7 ungefähr?`, 0)) });
    const lead = text(`${pick(rng, ["Lea", "Mia", "Tim", "Ole"])} hat einmal dividiert: 1/7 = 0,142857142857… Die Periode ist 142857.`);
    return {
      steps: [
        guess(rng, "Was passiert mit den Ziffern, wenn du statt 1/7 einen anderen Bruch mit dem Nenner 7 nimmst?", ["Es kommen ganz neue Ziffern", "Es sind dieselben Ziffern, nur an anderer Stelle beginnend", "Die Periode wird länger"], 1, [lead]),
        S("Probiere es aus: Dividiere 2 : 7 schriftlich, bis sich die Ziffern wiederholen. Wie lautet die Periode von 2/7?",
          [lead, line("2/7 = 0,… mit der Periode ", num(per(2), { width: 7, signed: false, decimal: false, mistakes: [mr(per(1), "Das ist die Periode von 1/7. Rechne 2 : 7.", 0)] }))],
          "Schreibe bei jedem Schritt den Rest auf.", "Die Periode ist zu Ende, sobald der erste Rest wieder auftaucht.",
          [wl("Division", "Nach sechs Stellen ist der Rest wieder 2.", undefined, [`2 : 7 = 0,${digits(2, 7, 6)}…`])]),
        S(`Jetzt ohne schriftliche Division: Wie lauten die Perioden von ${a}/7 und von ${b}/7?`,
          [lead, text(`Du hast außerdem 2/7 = 0,${digits(2, 7, 6)}… gefunden.`), tab(["Bruch", "Periode (6 Ziffern)"], [[`${a}/7`, [gapK(a)]], [`${b}/7`, [gapK(b)]]])],
          "Vergleiche die Ziffern von 1/7 und 2/7. Was ist gleich, was ist anders?", "Schreibe 142857 im Kreis auf. Die Größe des Bruchs verrät, mit welcher Ziffer du anfängst.",
          [wl("Ringtausch", "Die Ziffern wandern im Kreis, nur der Startpunkt ändert sich.", undefined, [`${a}/7 = 0,${digits(a, 7, 6)}…`, `${b}/7 = 0,${digits(b, 7, 6)}…`])]),
        S("Und was ergibt 142857 · 7?", [line("142857 · 7 = ", num(999999, { width: 8, signed: false, decimal: false }))],
          "Was ergibt 7/7 als Dezimalzahl mit Periode?", "Rechne 1/7 mal 7.",
          [wl("Lauter Neunen", "7 · 1/7 = 1 = 0,999999…, deshalb ist die Periode mal 7 die Zahl aus Neunen.", undefined, ["142857 · 7 = 999999"])]),
        S("Warum wandern die Ziffern bei 7 im Kreis?", [pickOne(rng, "Beim Teilen durch 7 kommen alle Reste 1 bis 6 reihum vor.", [
          ["7 ist eine ungerade Zahl und hat deshalb eine Periode.", "Auch 1/3 und 1/9 haben eine Periode, bei denen wandert nichts im Kreis."],
          ["Die Ziffern von 142857 ergeben zusammen eine Zahl, die durch 7 teilbar ist.", "Die Quersumme ist 27, sie ist nicht durch 7 teilbar."],
          ["Jeder Bruch mit dem Nenner 7 ist ein Vielfaches von 1/7 und endet gleich.", "Das erklärt nicht, warum nur der Anfang verschoben ist."],
        ], 0)], "Welche Reste treten bei der Division 1 : 7 auf?", "Wenn du mit dem Rest 3 weiterrechnest, rechnest du dasselbe wie bei 3 : 7.",
          [wl("Reste", "Die Division von 1 : 7 durchläuft die Reste 1, 3, 2, 6, 4, 5. Die Rechnung für 3/7 beginnt einfach beim Rest 3.")]),
      ],
    };
  }
  // nur Paare, bei denen der kleinere Nenner die längere Periode hat
  const pairs = [7, 13, 21, 39].flatMap((p) => [11, 27, 33, 37, 41, 99, 101, 111, 271, 303, 333].filter((q) => q > p && modPowOrder(p) > modPowOrder(q)).map((q) => [p, q]));
  const [p, q] = pick(rng, pairs);
  const perP = modPowOrder(p), per = modPowOrder(q);
  const lenGap = (n: number, len: number) => num(len, { width: 3, signed: false, decimal: false, mistakes: [mr(n - 1, `${n - 1} wäre die größte mögliche Länge. Hier wiederholt sich ein Rest früher.`, 0)].filter((m) => m.value !== len) });
  return {
    steps: [
      guess(rng, `Welcher Bruch hat die längere Periode, 1/${p} oder 1/${q}?`, [`1/${p}`, `1/${q}`, "Beide gleich lang"], 0),
      S(`Rechne beide Divisionen mit Rest. Wie lang sind die Perioden?`, [text("Sobald ein Rest zum zweiten Mal auftaucht, wiederholen sich die Ziffern."), tab(["Bruch", "Periodenlänge"], [[`1/${p}`, [lenGap(p, perP)]], [`1/${q}`, [lenGap(q, per)]]])],
        "Schreibe die Reste untereinander.", "Höre auf, sobald wieder der Rest 1 erscheint.",
        [wl("Reste verfolgen", `1/${p} hat die längere Periode, obwohl ${p} der kleinere Nenner ist.`, undefined, [`1 : ${p} = 0,${digits(1, p, perP)}…`, `1 : ${q} = 0,${digits(1, q, per)}…`])]),
      S(`Warum kann die Periode von 1/n nie länger als n − 1 sein?`, [pickOne(rng, "Es gibt nur n − 1 Reste außer 0, dann muss sich einer wiederholen.", [
        ["Nach n Schritten geht jede Division auf und die Zahl endet.", "Bei einer Periode geht die Division nie auf."],
        ["Es gibt nur 10 verschiedene Ziffern, die man benutzen kann.", "Die Periode von 1/17 hat 16 Stellen. Ziffern dürfen sich wiederholen."],
        ["Die Periodenlänge ist immer ein Teiler von n, also höchstens n.", `Bei 1/${p} ist die Periodenlänge kein Teiler des Nenners.`],
      ], 0)], "Wie viele verschiedene Reste gibt es beim Teilen durch n?", "Was folgt, wenn ein Rest zweimal auftaucht?",
        [wl("Schubfachprinzip", "Nach höchstens n − 1 Schritten muss ein Rest zum zweiten Mal vorkommen. Ab dann wiederholt sich alles.")]),
    ],
  };
}

// ===========================================================================
// knobel-zahl-neuner: Ist 0,999… gleich 1?

const red = (p: number, q: number): [number, number] => { const g = gcd(p, q); return [p / g, q / g]; };

function neuner(level: Level, rng: Rng): Draft {
  const kid = pick(rng, ["Lea", "Mia", "Ida", "Nele"]), other = pick(rng, ["Tim", "Ole", "Finn", "Noah"]);
  const dispute = guess(rng, `Wer hat recht?`, [`${kid}: 0,999… ist ein kleines bisschen kleiner als 1`, `${other}: 0,999… ist genau 1`, "Man kann es nicht wissen"], 1, [text(`${kid} und ${other} streiten über die Zahl 0,999… mit unendlich vielen Neunen.`)]);
  const between = S(`${kid} sucht eine Zahl, die zwischen 0,999… und 1 liegt. Was findest du?`, [pickOne(rng, "Es gibt keine, denn an jeder Stelle steht schon die größte Ziffer.", [
    ["Die Zahl 0,999…5 liegt dazwischen, mit einer 5 ganz am Ende.", "Nach unendlich vielen Neunen gibt es kein Ende, hinter das eine 5 passt."],
    ["Die Zahl 0,99999 mit fünf Neunen liegt dazwischen.", "Diese Zahl ist kleiner als 0,999…, denn dort kommen nach der fünften Neun noch mehr."],
    ["Es gibt unendlich viele, weil zwischen Zahlen immer weitere liegen.", "Das gilt nur für verschiedene Zahlen. Nenne eine davon, das gelingt nicht."],
  ], 0)], "Zwischen zwei verschiedenen Zahlen liegt immer noch eine. Findest du hier eine?", "Versuche, an irgendeiner Stelle eine größere Ziffer zu setzen.",
    [wl("Keine Zahl dazwischen", "Eine Zahl zwischen 0,999… und 1 müsste an einer Stelle eine größere Ziffer als 9 haben. Die gibt es nicht. Also sind die Zahlen gleich.")]);
  if (level === 1) {
    const a = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8]);
    const sa = String(a).repeat(4);
    const [fa, fb] = red(a, 9);
    return {
      steps: [
        dispute, between,
        S(`Teste den Trick an einer anderen Zahl: x = 0,${sa}… Was ergibt 10x − x, und welcher Bruch ist x?`, [line("10x − x = ", num(a, { width: 3, signed: false, decimal: false, mistakes: [mr(10 * a, "Beim Abziehen fallen die Stellen hinter dem Komma weg.", 0)].filter((m) => m.value !== a) })), line("x = ", frac(fa, fb))],
          `Schreibe 10x untereinander mit x. Was steht hinter dem Komma?`, "Aus 9x folgt x durch Teilen.",
          [wl("Abziehen", "Die Nachkommastellen heben sich weg.", undefined, [`10x − x = ${a}`, `x = ${a}/9 = ${fa}/${fb}`])]),
        S("Jetzt x = 0,999… Was ergibt 10x − x, und welche Zahl ist x?", [line("10x − x = ", num(9, { width: 2, signed: false, decimal: false })), line("x = ", num(1, { width: 2, signed: false, decimal: false, mistakes: [mr(0.9, "Hier wiederholt sich die Neun immer weiter.", 0)] }))],
          "Wie beim Schritt davor.", "Vergleiche mit deinem Trick: Was ist jetzt die Ziffer?", [wl("0,999…", "Dieselbe Rechnung zeigt x = 1.", undefined, ["9x = 9", "x = 1"])]),
      ],
    };
  }
  if (level === 2) {
    const ab = pick(rng, Array.from({ length: 89 }, (_, i) => i + 10).filter((v) => v % 11 !== 0));
    const sab = String(ab).padStart(2, "0");
    const [fa, fb] = red(ab, 99);
    return {
      steps: [
        dispute,
        S(`Probiere den Trick mit x = 0,${sab}${sab}${sab}… aus. Womit musst du x malnehmen, damit beim Abziehen alle Nachkommastellen wegfallen?`, [line("", num(100, { width: 4, signed: false, decimal: false, accept: "x = 100 or x = 10000 or x = 1000000", acceptMessage: "Verschiebe um ganze Perioden. Sonst stehen die Ziffern nicht untereinander." }), " · x − x")],
          "Wie viele Stellen ist eine Periode lang?", "Die verschobene Zahl muss hinter dem Komma genauso aussehen wie x.", [wl("Faktor", "Die Periode hat zwei Stellen. Mal 100 verschiebt genau um eine Periode.", undefined, ["100x − x"])]),
        S(`Was ergibt 100x − x, und welcher Bruch ist x? Kürze vollständig.`, [line("100x − x = ", num(ab, { width: 3, signed: false, decimal: false, mistakes: [mr(100 * ab, "Die Stellen hinter dem Komma fallen weg.", 0)] })), line("x = ", frac(fa, fb))],
          "Zieh die Zahlen untereinander ab.", "Teile durch 99 und kürze.", [wl("Bruch", "Abziehen und durch 99 teilen.", undefined, [`100x − x = ${ab}`, `x = ${ab}/99 = ${fa}/${fb}`])]),
        S("Jetzt x = 0,999… Welche Zahl ist x?", [line("x = ", num(1, { width: 2, signed: false, decimal: false, mistakes: [mr(0.99, "Die Periode wiederholt sich immer weiter.", 0)] }))],
          "Rechne wie eben mit 100x − x.", "Aus 99x folgt x.", [wl("0,999…", "99x = 99, also x = 1.")]),
        between,
      ],
    };
  }
  const two = pick(rng, [true, false]);
  const m = two ? pick(rng, [10, 12, 13, 15, 17, 21, 24, 25, 31, 36, 40, 42, 45, 52, 58, 63, 67, 71, 76, 80, 84, 88, 93, 95]) : pick(rng, [1, 2, 3, 4, 5, 6, 7, 8]);
  const sm = String(m);
  const w = two ? 100 : 10;
  const diff = 9 * m + 9;
  const target = (m + 1) / w;
  const nine = `0,${sm}999…`;
  return {
    steps: [
      dispute,
      S(`Untersuche x = ${nine} (nach den Ziffern ${sm} wiederholt sich die 9). Was ergibt ${w * 10}x − ${w}x?`, [line(`${w * 10}x − ${w}x = `, num(diff, { width: 5, signed: false, decimal: false, mistakes: [mr(10 * m + 9, `Ziehe auch ${w}x = ${sm},999… ab.`, 0)] }))],
        "Schreibe beide Zahlen untereinander.", "Welche Ziffern stehen in beiden Zahlen hinter dem Komma?", [wl("Abziehen", "Die Neunen heben sich weg.", undefined, [`${w * 10}x − ${w}x = ${sm}9 − ${sm} = ${diff}`])]),
      S(`Wie groß ist x?`, [line("x = ", num(target, { width: 5, signed: false, decimal: true, mistakes: [mr(m / w, "Die Neunen zählen auch: Die Zahl wird dadurch größer.", 0), mr(diff / w, `Teile durch ${w * 9}.`, 0)] }))],
        `Auf der linken Seite steht ein Vielfaches von x. Welches?`, "Teile beide Seiten durch dieses Vielfache.", [wl("Dezimalzahl", "Eine endliche Zahl kommt heraus.", undefined, [`${w * 9}x = ${diff}`, `x = ${fmt(target)}`])]),
      S(`${kid} widerspricht: „1 − 0,999… = 0,000…1, also sind die Zahlen verschieden.“ Wo steckt der Fehler?`, [pickOne(rng, "Nach unendlich vielen Nullen kommt nie eine Stelle für die 1.", [
        ["Die 1 müsste vor den Nullen stehen, weil sie größer ist als 0.", "Die Stelle der 1 sagt, wie klein der Unterschied ist, nicht wie groß die Ziffer ist."],
        ["Periodische Dezimalzahlen darf man nicht von 1 abziehen.", "Doch, sie sind ganz normale Zahlen."],
        ["Der Unterschied ist richtig, aber so klein, dass man ihn weglässt.", "Zahlen lässt man nicht einfach weg. Entweder ist der Unterschied 0 oder nicht."],
      ], 0)], "Wo genau sollte die 1 stehen?", "An welcher Nachkommastelle steht die 1, wenn die Nullen nie enden?",
        [wl("Kein Ende", "Eine 1 nach unendlich vielen Nullen gibt es nicht. Der Unterschied ist genau 0.")]),
    ],
  };
}

// ===========================================================================
// knobel-zahl-achilles: Achilles und die Schildkröte

function achilles(level: Level, rng: Rng): Draft {
  const [vA, vS] = pick(rng, [[10, 1], [5, 1], [10, 2], [4, 1], [5, 2], [8, 2], [4, 2]] as [number, number][]);
  // nur Vorsprünge, bei denen die dritte Etappe höchstens drei Nachkommastellen hat
  const s0 = pick(rng, [20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 140, 150, 160, 180, 200].filter((v) => { const e = (v * vS * vS * 1000) / (vA * vA); return Math.abs(e - Math.round(e)) < 1e-6; }));
  const q = vS / vA;
  const t = s0 / (vA - vS);
  const total = (s0 * vA) / (vA - vS);
  const [tn, td] = red(s0 * vA, vA - vS);
  const parts = [s0, s0 * q, s0 * q * q];
  const sum3 = parts.reduce((x, y) => x + y, 0);
  const intro = text(`Achilles läuft mit ${vA} m/s, die Schildkröte mit ${vS} m/s. Sie hat ${s0} m Vorsprung.`);
  const zeno = text(`Der Philosoph Zeno behauptet: „Achilles holt sie nie ein! Ist er dort, wo sie war, ist sie schon ein Stück weiter. Dann wieder, und wieder, unendlich oft.“`);
  const pic = stretchFig(s0, q, total);
  const first = guess(rng, "Holt Achilles die Schildkröte ein?", ["Nein, es sind unendlich viele Etappen", "Ja, aber erst nach unendlich langer Zeit", "Ja, nach einer bestimmten Zeit"], 2, [intro, zeno, pic]);
  const num4 = (v: number, prev: number) => num(v, { width: 6, unit: "m", signed: false, mistakes: [mr(prev, "So lang war die Etappe davor. Die Schildkröte ist langsamer.", 0)].filter((m) => Math.abs(m.value - v) > 0.05) });
  const stretches = S("Folge Zeno: Wie lang sind die Etappen 2 und 3 von Achilles?", [intro, pic, tab(["Etappe", "Länge"], [["1", `${fmt(s0)} m`], ["2", [num4(parts[1], parts[0])]], ["3", [num4(parts[2], parts[1])]]])],
    "Wie weit kommt die Schildkröte, während Achilles eine Etappe läuft?", `Während Achilles ${s0} m läuft, schafft sie nur den Teil ${vS}/${vA} davon.`,
    [wl("Etappen", `Jede Etappe ist ${vS}/${vA} so lang wie die davor.`, undefined, parts.map((v, i) => `Etappe ${i + 1}: ${fmt(Math.round(v * 100) / 100)} m`))]);
  const catchUp = S("Nun ohne Zeno: Nach wie vielen Sekunden ist der Vorsprung weg? Runde auf Hundertstel.", [line("Nach ", rgap(t, 2, [mr(s0 / vA, "Das ist nur die erste Etappe.", 0), mr(s0 / vS, "Achilles holt mit dem Unterschied der Geschwindigkeiten auf.", 0)], { unit: "s", width: 6 }))],
    "Um wie viele Meter verkürzt sich der Abstand in jeder Sekunde?", "Vorsprung geteilt durch diesen Unterschied.",
    [wl("Einholen", `Der Abstand schrumpft um ${vA - vS} m je Sekunde.`, undefined, [`${s0} : ${vA - vS} ≈ ${fmt(Math.round(t * 100) / 100)} s`])]);
  const totalStep = S("Wie viele Meter sind das also für alle unendlich vielen Etappen zusammen? Gib den genauen Wert als Bruch oder ganze Zahl an.", [text("Die ersten drei Etappen ergeben zusammen " + fmt(Math.round(sum3 * 100) / 100) + " m. Jede weitere macht die Summe nur wenig größer."), td === 1 ? line("Gesamtweg: ", num(tn, { width: 5, unit: "m", signed: false, mistakes: [mr(Math.round(sum3 * 100) / 100, "Es fehlen noch alle weiteren Etappen.", 0)] })) : line("Gesamtweg (in m): ", frac(tn, td))],
    "Wie weit läuft Achilles in der Zeit, bis er sie eingeholt hat?", "Strecke ist Geschwindigkeit mal Zeit. Rechne mit dem Bruch für die Zeit.",
    [wl("Endlich", "Unendlich viele Etappen haben zusammen eine endliche Länge.", undefined, [`${vA} · ${s0}/${vA - vS} = ${td === 1 ? fmt(tn) : `${tn}/${td}`} m`])]);
  const error = S("Wo liegt Zenos Denkfehler?", [pickOne(rng, "Unendlich viele Etappen können zusammen endlich lang sein.", [
    ["Nach einigen Etappen ist der Vorsprung genau null Meter.", "Nach jeder Etappe bleibt noch ein kleiner Vorsprung."],
    ["Achilles muss die Etappen nicht laufen, er kann sie auslassen.", "Er läuft jeden Meter dieses Weges."],
    ["Die Schildkröte wird mit jeder Etappe langsamer und bleibt stehen.", "Ihre Geschwindigkeit bleibt gleich, nur die Zeit je Etappe wird kurz."],
  ], 0)], "Was passiert mit der Länge und der Dauer der Etappen?", "Addiere die Etappen: Kommst du je über eine Grenze hinaus?",
    [wl("Zenos Fehler", "Aus unendlich vielen Etappen folgt nicht unendlich viel Zeit, denn die Etappen werden schnell winzig.")]);
  if (level === 1) return { steps: [first, stretches, catchUp, error] };
  if (level === 2) return { steps: [first, stretches, catchUp, totalStep, error] };
  let k = 1;
  while (s0 * q ** k >= 0.001 - 1e-12) k++;
  const few = S("Wie viele Etappen muss Achilles laufen, bis der Abstand zur Schildkröte unter 1 mm ist?", [text(`Vor Etappe 1 ist der Abstand ${s0} m, nach jeder Etappe bleibt der Anteil ${vS}/${vA} davon.`), line("Etappen: ", num(k, { width: 3, signed: false, decimal: false, mistakes: [mr(k - 1, "Nach so vielen Etappen ist der Abstand noch mindestens 1 mm.", 0)] }))],
    "Wie groß ist der Abstand nach 1, nach 2, nach 3 Etappen? Achte auf die Einheit.", `1 mm sind 0,001 m. Teile den Abstand immer wieder durch ${fmt(Math.round((vA / vS) * 100) / 100)}.`,
    [wl("Schrumpft schnell", `Nach ${k} Etappen ist der Abstand etwa ${fmt(Math.round(s0 * q ** k * 1e5) / 100)} mm.`, undefined, [`${s0} · (${vS}/${vA})^${k} < 0,001`])]);
  return { steps: [first, stretches, few, totalStep, error] };
}

// ===========================================================================
// knobel-zahl-koch: Die Koch-Schneeflocke

function koch(level: Level, rng: Rng): Draft {
  const a = 9 * pick(rng, Array.from({ length: 20 }, (_, i) => i + 1));
  const edges = (n: number) => 3 * 4 ** n, len = (n: number) => a / 3 ** n, per = (n: number) => edges(n) * len(n);
  const fig = kochFig();
  const intro = text(`Start ist ein gleichseitiges Dreieck mit der Seite ${a} cm. In jedem Schritt wird jede Kante gedrittelt, und über dem mittleren Drittel entsteht eine Zacke. So wächst die Schneeflocke immer weiter.`);
  const vermutung = guess(rng, "Kann eine Figur, die auf eine Postkarte passt, einen Rand haben, der länger als jede Zahl ist?", ["Nein, was auf eine Karte passt, hat endlichen Rand", "Ja, das geht", "Nur, wenn die Karte unendlich groß ist"], 1, [intro, fig]);
  const kilometer = () => S("Kann der Rand so länger als 1 Kilometer werden?", [pickOne(rng, "Ja, denn er wird jedes Mal mit 4/3 vervielfacht.", [
    ["Nein, denn die Figur passt immer in denselben Kreis.", "Die Fläche bleibt begrenzt, der Rand nicht."],
    ["Nein, er nähert sich immer mehr einem festen Wert.", "Ein Faktor über 1 wächst über jede Grenze."],
    ["Ja, aber nur, wenn das Startdreieck riesig ist.", "Auch bei kleinem Dreieck reichen genug Schritte."],
  ], 0)], "Was passiert, wenn man immer wieder mit 4/3 multipliziert?", "Denk an deine Schritte oben und mach weiter.", [wl("Unbegrenzt", "(4/3)ⁿ wird größer als jede Zahl.")]);
  if (level === 1) {
    return {
      steps: [
        vermutung,
        S("Fülle die Tabelle aus.", [fig, tab(["Schritt", "Kanten", "Länge einer Kante"], [["0", "3", `${fmt(a)} cm`], ...[1, 2].map((n) => [String(n), [num(edges(n), { width: 4, signed: false, decimal: false, mistakes: [mr(edges(n - 1) * 3, "Jede Kante wird durch vier Kanten ersetzt.", 0)] })], [num(len(n), { width: 5, unit: "cm", signed: false, mistakes: [mr(len(n - 1) / 4, "Jede neue Kante ist ein Drittel so lang wie die alte.", 0)] })]] as never)])],
          "Schau, was aus einer einzigen Kante wird.", "Eine Kante wird zu vier Stücken. Wie lang ist jedes?",
          [wl("Regel", "Anzahl mal 4, Länge durch 3.", undefined, [1, 2].map((n) => `Schritt ${n}: ${edges(n)} Kanten zu je ${fmt(len(n))} cm`))]),
        S("Wie lang ist der Rand nach Schritt 0, 1 und 2?", [tab(["Schritt", "Umfang"], [0, 1, 2].map((n) => [String(n), [num(per(n), { width: 5, unit: "cm", signed: false })]]))],
          "Rand ist Anzahl mal Länge.", "Nimm die Zahlen aus deiner Tabelle.", [wl("Rand", "Anzahl der Kanten mal Länge.", undefined, [0, 1, 2].map((n) => `${edges(n)} · ${fmt(len(n))} = ${fmt(per(n))} cm`))]),
        S("Mit welchem Faktor wächst der Rand in jedem Schritt? Gib den Bruch gekürzt an.", [line("Faktor: ", frac(4, 3))],
          "Vergleiche den Rand von Schritt 1 mit dem von Schritt 0.", "Aus einer Kante werden vier Kanten, jede ein Drittel so lang.", [wl("Faktor", "4 · ⅓ der alten Länge.", undefined, ["4/3"])]),
        kilometer(),
      ],
    };
  }
  if (level === 2) {
    const limit = pick(rng, [[10, "das 10-Fache des ersten Rands"], [100, "das 100-Fache des ersten Rands"], [30, "das 30-Fache des ersten Rands"], [50, "das 50-Fache des ersten Rands"]]) as [number, string];
    let n = 0;
    while ((4 / 3) ** n <= limit[0]) n++;
    return {
      steps: [
        vermutung,
        S("Wie lang ist der Rand nach Schritt 1, 2 und 3? Runde auf Zehntel.", [fig, tab(["Schritt", "Umfang"], [["0", `${fmt(per(0))} cm`], ...[1, 2, 3].map((k) => [String(k), [rgap(per(k), 1, [mr(per(0) + k * a, "Der Rand wächst um einen Faktor, nicht um eine feste Länge.", 0)], { unit: "cm", width: 6 })]])])],
          "Was wird aus einer Kante der Länge L?", "Jeder Schritt vervielfacht den Rand mit demselben Bruch.", [wl("Faktor 4/3", "Jede Kante wird durch vier Stücke der Länge L : 3 ersetzt.", undefined, [1, 2, 3].map((k) => `Schritt ${k}: ${fmt(Math.round(per(k) * 10) / 10)} cm`))]),
        S(`Nach wie vielen Schritten ist der Rand zum ersten Mal länger als ${limit[1]}?`, [line("Schritte: ", num(n, { width: 3, signed: false, decimal: false, mistakes: [mr(n - 1, "Dort ist die Grenze noch nicht überschritten.", 0)] }))],
          "Mit welcher Zahl wird der Rand in jedem Schritt malgenommen? Probiere mit dem Taschenrechner.", `Multipliziere 1 immer wieder mit 4/3, bis du über ${limit[0]} bist.`,
          [wl("Probieren", `Der Faktor nach n Schritten ist (4/3) hoch n.`, undefined, [`(4/3)^${n - 1} ≈ ${fmt(Math.round((4 / 3) ** (n - 1) * 10) / 10)}`, `(4/3)^${n} ≈ ${fmt(Math.round((4 / 3) ** n * 10) / 10)}`])]),
        kilometer(),
      ],
    };
  }
  const A0 = (Math.sqrt(3) / 4) * a * a;
  const R = a / Math.sqrt(3);
  const Rr = Math.round(R * 100) / 100;
  const circle = Math.round(Math.PI * Rr * Rr); // aus dem angegebenen Radius
  const add = (n: number) => (A0 * 3 * 4 ** (n - 1)) / 9 ** n;
  return {
    steps: [
      vermutung,
      S("Zuerst der Rand: Mit welchem Faktor wächst er in jedem Schritt? Gib den Bruch gekürzt an.", [fig, line("Faktor: ", frac(4, 3))],
        "Was wird in einem Schritt aus einer einzigen Kante?", "Aus einer Kante werden vier Kanten, jede ein Drittel so lang.",
        [wl("Faktor", "4 · ⅓ der alten Länge. Der Faktor ist größer als 1.", undefined, ["4/3"])]),
      S(`Das Startdreieck hat die Fläche ${fmt(Math.round(A0 * 100) / 100)} cm². Wie viel Fläche kommt in Schritt 1 und 2 dazu? Runde auf Hundertstel.`, [fig, text("In Schritt 1 kommen 3 kleine Dreiecke dazu, jedes mit 1/9 der Startfläche. In Schritt 2 sind es 12 noch kleinere mit 1/81."), tab(["Schritt", "kommt dazu"], [1, 2].map((n) => [String(n), [rgap(add(n), 2, [mr(add(n) / (3 * 4 ** (n - 1)), "Das ist nur eines der neuen Dreiecke.", 0)], { unit: "cm²", width: 7, roundSlack: 2 })]]))],
        "Anzahl mal Fläche eines kleinen Dreiecks.", "Schritt 1: drei Dreiecke mit je einem Neuntel.",
        [wl("Dazu", "Die neuen Dreiecke werden viele, aber viel kleiner.", undefined, [`3 · A : 9 ≈ ${fmt(Math.round(add(1) * 100) / 100)} cm²`, `12 · A : 81 ≈ ${fmt(Math.round(add(2) * 100) / 100)} cm²`])]),
      S(`Die ganze Schneeflocke, so weit man auch geht, bleibt in dem Kreis durch die Ecken des Startdreiecks. Sein Radius ist ${fmt(Rr)} cm. Wie groß kann die Fläche der Flocke also höchstens sein? Runde auf ganze cm².`, [line("höchstens: ", num(circle, { width: 7, unit: "cm²", signed: false, tolerance: Math.max(5, Math.ceil(circle * 0.0006)), mistakes: [mr(Math.round(2 * Math.PI * Rr), "Das ist der Umfang des Kreises.", 0)] }))],
        "Welche Formel gehört zur Kreisfläche?", "π mal Radius mal Radius.", [wl("Deckel", "Die Fläche der Flocke ist immer kleiner als diese Kreisfläche.", undefined, [`π · ${fmt(Rr)}² ≈ ${fmt(circle)} cm²`])]),
      S("Die neu dazukommende Fläche wird von Schritt zu Schritt mit 4/9 malgenommen. Gegen welche Zahl läuft die Gesamtfläche geteilt durch die Startfläche?", [text("Rechne ein paar Schritte mit dem Taschenrechner: 1 + 1/3 + 4/27 + 16/243 + …"), line("etwa: ", rgap(1.6, 1, [mr(0.6, "Das sind nur die Zacken. Das Startdreieck kommt dazu.", 0), mr(2, "Probiere noch einige Schritte mehr. Die Summe steigt immer langsamer.", 0)], { width: 4, roundSlack: 0 }))],
        "Jeder Summand ist 4/9 des vorigen. Addiere so lange, bis sich nichts mehr ändert.", "Die erste Zahl ist 1, die nächste 1/3, dann immer mal 4/9.",
        [wl("Grenzwert", "Die Summe wird nie größer als 1,6.", undefined, ["1 + 1/3 · 9/5 = 1,6"])]),
      S("Was bedeutet das alles zusammen?", [pickOne(rng, "Der Rand wächst über jede Grenze, die Fläche bleibt begrenzt.", [
        ["Rand und Fläche wachsen beide über jede Grenze hinaus.", "Die Fläche bleibt im Kreis."],
        ["Rand und Fläche bleiben beide unter einer festen Grenze.", "Der Rand wird mit 4/3 vervielfacht."],
        ["Die Fläche wächst schneller als der Rand der Flocke.", "Die neuen Flächen werden mit 4/9 immer kleiner."],
      ], 0)], "Vergleiche die Faktoren 4/3 und 4/9.", "Welcher Faktor ist größer als 1?", [wl("Überraschung", "Unendlich langer Rand, endliche Fläche: Deshalb passt die Flocke auf eine Postkarte.")]),
    ],
  };
}

// ===========================================================================
// knobel-zahl-wurzel: √p ist nicht rational (Beweis ordnen, lückenhaft, Fehlersuche)

function wurzel(level: Level, rng: Rng): Draft {
  const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
  const p = pick(rng, primes);
  const k = (options: string[], right: string, hints: Record<string, string>): SelectGap => {
    const opts = shuffle(rng, options);
    return { gap: "select", options: opts, answer: opts.indexOf(right), mistakes: opts.flatMap((o, i) => (o === right ? [] : [{ option: i, message: hints[o] ?? "Das passt an dieser Stelle nicht.", row: 0 }])) };
  };
  const lines = (r: string, q: string) => [
    `Angenommen, ${r} = a/b mit gekürztem Bruch`,
    `Quadrieren: a² = ${q} · b²`,
    `Dann teilt ${q} die Zahl a², also auch a: a = ${q}k`,
    `Einsetzen: ${q}²k² = ${q}b², also b² = ${q}k²`,
    `Dann teilt ${q} auch b`,
    `a und b haben den Teiler ${q}: Widerspruch`,
  ];
  if (level === 1) {
    const L = lines(`√${p}`, String(p));
    const order = shuffle(rng, [0, 1, 2, 3, 4, 5]);
    if (order.every((v, i) => v === i)) order.reverse();
    const items = order.map((i) => L[i]);
    const answer = [0, 1, 2, 3, 4, 5].map((i) => order.indexOf(i));
    return {
      steps: [
        guess(rng, `Ist √${p} ein Bruch a/b mit natürlichen Zahlen?`, ["Ja, man muss nur große Zahlen suchen", "Nein, niemals", "Man kann es nicht wissen"], 1),
        S(`Du willst beweisen, dass √${p} kein Bruch ist. Bringe die Beweiszeilen in die richtige Reihenfolge.`, [{ t: "sort", items, answer, direction: "vom Anfang zum Widerspruch" } as Content],
          "Womit beginnt ein Beweis durch Widerspruch?", "Erst annehmen, dann quadrieren, dann schauen, was durch die Zahl teilbar ist.",
          [wl("Widerspruchsbeweis", "Nimm das Gegenteil an und folgere Schritt für Schritt, bis etwas nicht sein kann.", undefined, L)]),
        S("Was war angenommen und am Ende zerstört?", [pickOne(rng, "Dass a und b keinen gemeinsamen Teiler haben.", [
          ["Dass a und b beide natürliche Zahlen sind.", "Dass es natürliche Zahlen sind, bleibt richtig."],
          [`Dass ${p} eine natürliche Zahl ist.`, "Daran zweifelt niemand."],
          ["Dass b kleiner als a ist.", "Darüber wurde nichts angenommen."],
        ], 0)], "Sieh dir die erste und die letzte Zeile an.", "Was bedeutet gekürzt?", [wl("Widerspruch", "Ein gekürzter Bruch hat keinen gemeinsamen Teiler. Es kam aber einer heraus.")]),
      ],
    };
  }
  if (level === 2) {
    const prim = "eine Primzahl";
    const gap: SelectGap[] = [
      k([`${p} · b²`, "b²", `${p} · b`, `${p * p} · b²`], `${p} · b²`, { "b²": `Aus √${p} = a/b folgt ${p} = a²/b². Multipliziere mit b².`, [`${p} · b`]: "Auch der Nenner wird quadriert.", [`${p * p} · b²`]: "Links steht beim Quadrieren die Zahl unter der Wurzel." }),
      k([prim, "eine gerade Zahl", "eine Quadratzahl"], prim, { "eine gerade Zahl": "Das gilt nicht für jede der Zahlen und hilft auch nicht.", "eine Quadratzahl": "Bei einer Quadratzahl wäre die Wurzel ganzzahlig." }),
      k([`${p} · k²`, "k²", `${p * p} · k²`, `${p} · k`], `${p} · k²`, { "k²": `Teile ${p * p}k² durch ${p}: Es bleibt ein Faktor ${p}.`, [`${p * p} · k²`]: `Nach dem Teilen durch ${p} bleibt nur ein Faktor übrig.`, [`${p} · k`]: "Das Quadrat bleibt stehen." }),
    ];
    return {
      steps: [
        guess(rng, `Könnte √${p} ein Bruch sein, den niemand bisher gefunden hat?`, ["Ja, vielleicht mit riesigen Zahlen", "Nein, das kann man beweisen", "Das kann man nur ausprobieren"], 1),
        S(`Ergänze den Beweis, dass √${p} nicht rational ist.`, [text(`Angenommen, √${p} = a/b, gekürzt.`), text("Quadrieren ergibt a² = ", gap[0], "."), text(`Also teilt ${p} die Zahl a². Weil ${p} `, gap[1], ` ist, teilt es auch a. Man schreibt a = ${p}k.`), text(`Einsetzen ergibt ${p * p}k² = ${p}b², also b² = `, gap[2], "."), text(`Dann teilt ${p} auch b. Der Bruch war also doch nicht gekürzt.`)],
          "Welche Gleichung folgt aus der Annahme?", "Quadriere beide Seiten und multipliziere mit dem Nenner.",
          [wl("Idee", "Teilt eine Primzahl ein Quadrat, dann teilt sie auch die Zahl selbst.")]),
        S(`Funktioniert derselbe Beweis für √4?`, [pickOne(rng, "Nein: Teilt 4 die Zahl a², muss 4 nicht a teilen.", [
          ["Ja, denn 4 ist auch durch 2 teilbar.", "Dann wäre √4 nicht rational, aber √4 = 2."],
          ["Nein, weil man 4 nicht quadrieren darf.", "Quadrieren darf man jede Zahl."],
          ["Ja, aber der Bruch ist dann nicht gekürzt.", "√4 = 2/1 ist ein gekürzter Bruch."],
        ], 0)], "√4 = 2 ist rational. Welcher Schritt muss also falsch sein?", "Prüfe mit a = 2: Teilt 4 die Zahl a², und auch a?", [wl("Der Haken", "2² = 4 ist durch 4 teilbar, 2 aber nicht. Der Schritt braucht eine Primzahl.")]),
      ],
    };
  }
  const q = pick(rng, [4, 9, 25, 49]);
  const root = Math.sqrt(q);
  const fake = lines(`√${q}`, String(q));
  const nn = pick(rng, [8, 12, 18, 20, 27, 28, 44, 45, 50, 63, 75]);
  const good: number[] = [];
  for (let a = 1; a <= 200; a++) if ((a * a) % nn === 0 && a % nn !== 0) good.push(a);
  return {
    steps: [
      guess(rng, `Ein Beweis „zeigt“, dass √${q} kein Bruch ist. Aber √${q} = ${root}. Wo bricht er?`, ["Beim Annehmen", "Beim Quadrieren", "Beim Schluss von a² auf a", "Beim Widerspruch"], 2),
      S(`Der Beweis für √${q} ist fehlerhaft. Welche Zeile ist als erste falsch?`, [text("Lies Zeile für Zeile."), { t: "choice", options: fake, answer: [2], mistakes: fake.map((_, i) => ({ option: i, message: i === 4 ? "Stimmt, auch hier steckt der Fehler. Er passiert aber schon früher." : "Diese Zeile folgt richtig aus der davor. Prüfe mit den Zahlen.", row: 0 })).filter((m) => m.option !== 2) } as Content],
        `Probiere mit a = ${root}: Welche Aussage stimmt nicht?`, `Teilt ${q} die Zahl a², teilt es dann auch a?`,
        [wl("Die falsche Zeile", `Mit a = ${root} teilt ${q} zwar a² = ${q}, aber nicht a. Der Schritt gilt nur für Primzahlen.`)]),
      S(`Genauso geht es mit ${nn}: Finde eine natürliche Zahl a bis 200, bei der ${nn} zwar a² teilt, aber nicht a.`, [line("a = ", num(good[0], { width: 4, signed: false, decimal: false, accept: good.map((v) => `x = ${v}`).join(" or "), acceptMessage: `Prüfe beides: a² : ${nn} muss aufgehen, a : ${nn} darf nicht aufgehen.` }))],
        `Zerlege ${nn} in Primfaktoren.`, "Jeder Primfaktor muss in a mindestens so oft vorkommen, dass er in a² genügend oft steckt.",
        [wl("Beispiel", `Zum Beispiel a = ${good[0]}.`, undefined, [`${good[0]}² = ${good[0] * good[0]} = ${(good[0] * good[0]) / nn} · ${nn}`])]),
    ],
  };
}

// ===========================================================================

export const knobelK10ZahlbereicheBlocks: BlockDef[] = [
  block("knobel-zahl-periode", periode),
  block("knobel-zahl-neuner", neuner),
  block("knobel-zahl-achilles", achilles),
  block("knobel-zahl-koch", koch),
  block("knobel-zahl-wurzel", wurzel),
];
