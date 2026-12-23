// Klasse 10 · Kapitel 7 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Zahlbereichen und Grenzprozessen.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Zahlenlücken (auch mit Bedingung accept und distinct), Auswahllücken im Beweistext
// und Auswahl mit Rückmeldung. Begründungen sind Auswahlfragen, keine freien Texte.

import type { BlockDef, Inline, Level, Rng, SelectGap } from "../types";
import { block, coin, retry, type Draft, fmt, gcd, line, mr, num, pick, pickOne, rgap, S, sample, shuffle, tab, text, was, wl } from "./util-knobel-k10";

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
/** Vorperiode (Stellen vor der Periode) von 1/n */
const preLen = (n: number): number => { let a = 0, b = 0, m = n; while (m % 2 === 0) { m /= 2; a++; } while (m % 5 === 0) { m /= 5; b++; } return Math.max(a, b); };
/** Dezimalstellen von 1/n (nach dem Komma), count Stück */
function digits(n: number, count: number): string {
  let r = 1, out = "";
  for (let i = 0; i < count; i++) { r *= 10; out += Math.floor(r / n); r %= n; }
  return out;
}

// ===========================================================================
// knobel-zahl-periode: Periodenlänge-Detektiv

function periode(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const finite = [2, 4, 5, 8, 10, 16, 20, 25];
    const member = finite.map((n) => `x = ${n}`).join(" or ");
    const picks = sample(rng, finite, 3);
    const g = (v: number) => num(v, { width: 3, signed: false, decimal: false, accept: member, distinct: "n", acceptMessage: "Diese Zahl passt nicht: Die Dezimalzahl von 1/n ist nicht endlich oder n liegt nicht zwischen 2 und 30. Prüfe beides.", mistakes: [mr(3, "1 : 3 = 0,333… hört nie auf. Gesucht sind Nenner, bei denen die Division aufgeht.", 0)].filter((m) => m.value !== v) });
    const n1 = pick(rng, finite);
    const n2 = pick(rng, [3, 7, 9, 11, 13]);
    return {
      steps: [
        S("Nenne drei verschiedene Zahlen n zwischen 2 und 30, für die 1/n eine endliche Dezimalzahl ist.", [text("Eine Dezimalzahl ist endlich, wenn die Division irgendwann aufgeht, zum Beispiel 1 : 2 = 0,5."), line("n = ", g(picks[0]), "   n = ", g(picks[1]), "   n = ", g(picks[2]))],
          "Probiere ein paar Nenner aus, zum Beispiel 1 : 3, 1 : 6, 1 : 7 und 1 : 9. Welche Nenner gehen nicht auf, und woran könnte das liegen?", "Welche Nenner gehen auf? Welche Primfaktoren haben sie?",
          [wl("Endliche Dezimalzahlen", `Zum Beispiel ${picks.map((n) => `1 : ${n} = ${fmt(1 / n)}`).join(", ")}.`)]),
        S(`Warum ist 1/${n1} endlich, aber 1/${n2} nicht?`, [pickOne(rng, `${n1} hat nur die Primfaktoren 2 und 5, ${n2} hat einen anderen Primfaktor.`, [
          n1 % 2 === 0
            ? [`${n1} ist gerade, ${n2} ist ungerade, und nur das zählt.`, "Auch 6 ist gerade, und 1 : 6 = 0,1666… hört nie auf. Es kommt auf die Primfaktoren an."]
            : ["Gerade Nenner gehen auf, ungerade Nenner gehen nie auf.", `1 : ${n1} geht auf, obwohl ${n1} ungerade ist. Es kommt auf die Primfaktoren an.`],
          [`${n1} ist ${n1 > n2 ? "größer" : "kleiner"} als ${n2}.`, "Die Größe des Nenners entscheidet nicht. Es kommt auf die Primfaktoren an."],
          [`1/${n1} lässt sich kürzen, 1/${n2} lässt sich nicht kürzen, deshalb endet es.`, "Ein Bruch mit Zähler 1 lässt sich nie kürzen. Entscheidend sind die Primfaktoren des Nenners."],
        ], 0)], `Zerlege ${n1} und ${n2} in Primfaktoren. Denke an die Zehnerpotenzen 10, 100, 1 000.`, "Welche Primfaktoren hat 10?",
        [wl("Primfaktoren", `Ein endlicher Dezimalbruch lässt sich mit dem Nenner 10, 100, 1 000 … schreiben. Das geht nur, wenn der Nenner nur die Faktoren 2 und 5 hat. ${n2} hat einen anderen Faktor.`)]),
      ],
    };
  }
  if (level === 2) {
    const pool = [3, 6, 7, 9, 11, 12, 13, 15, 17, 18, 21, 22, 26, 27, 30];
    const ns = retry(() => {
      const t = shuffle(rng, pool).slice(0, 3).sort((a, b) => a - b);
      const lens = t.map(modPowOrder).sort((x, y) => y - x);
      return lens[0] > lens[1] ? t : null;
    });
    const shown = (n: number) => {
      const pre = preLen(n), per = modPowOrder(n);
      const total = Math.min(pre + 2 * per + 1, 40);
      const d = digits(n, total);
      return "0," + d.slice(0, total) + "…";
    };
    return {
      steps: [
        S("Wie lang ist die Periode? Zähle die Ziffern, die sich wiederholen.", [text("Beim Dividieren von 1 durch n wiederholen sich ab einer Stelle die Ziffern. Die Periode ist die Gruppe der Ziffern, die sich wiederholt."),
          tab(["Bruch", "Dezimalzahl", "Periodenlänge"], ns.map((n) => [`1/${n}`, shown(n), [num(modPowOrder(n), { width: 2, signed: false, decimal: false, mistakes: [mr(preLen(n) + modPowOrder(n), "Du hast die Stellen vor der Periode mitgezählt. Zähle nur die Ziffern, die sich wiederholen.", 0), mr(2 * modPowOrder(n), "Das sind zwei Perioden. Zähle nur eine.", 0)].filter((m) => m.value !== modPowOrder(n) && m.value !== 0) })]]))],
          "Suche, ab welcher Stelle sich dieselbe Ziffernfolge wiederholt. Manche Brüche haben vor der Periode noch eine Ziffer, die nicht dazugehört.", "Markiere die erste Ziffernfolge, die sich genau so noch einmal zeigt. Zähle ihre Ziffern.",
          [wl("Periode zählen", "Die Periode ist die kürzeste Ziffernfolge, die sich immer wiederholt.", undefined, ns.map((n) => `1/${n}: Periodenlänge ${modPowOrder(n)}`))]),
        S("Welcher dieser Brüche hat die längste Periode?", [pickOne(rng, `1/${ns.reduce((best, n) => (modPowOrder(n) > modPowOrder(best) ? n : best), ns[0])}`, ns.filter((n) => n !== ns.reduce((best, m2) => (modPowOrder(m2) > modPowOrder(best) ? m2 : best), ns[0])).map((n): [string, string] => [`1/${n}`, `1/${n} hat die Periodenlänge ${modPowOrder(n)}. In deiner Tabelle gibt es eine längere.`]), 0, 3)],
          "Vergleiche die Periodenlängen aus der Tabelle.", "Der größte Wert in der Spalte „Periodenlänge“ gehört zum gesuchten Bruch.", [wl("Vergleichen", "Vergleiche die Zahlen in der letzten Spalte der Tabelle. Die größte Zahl gehört zum gesuchten Bruch.", undefined, ns.map((n) => `1/${n}: Periodenlänge ${modPowOrder(n)}`))]),
      ],
    };
  }
  const n = pick(rng, [7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 53, 73, 79]) * pick(rng, [1, 1, 2, 5]);
  const per = modPowOrder(n);
  return {
    steps: [
      S(`Beim Dividieren von 1 durch ${n} bleibt bei jedem Schritt ein Rest. Wie viele verschiedene Reste außer 0 können überhaupt auftreten?`,
        [text(`Rest 0 würde bedeuten, dass die Division aufgeht. Bei 1/${n} geht sie nicht auf.`), line("Mögliche Reste: ", num(n - 1, { width: 3, signed: false, decimal: false, mistakes: [mr(n, "Der Rest 0 zählt nicht, denn dann wäre die Division zu Ende.", 0)] }))],
        "Welche Reste sind beim Teilen durch diese Zahl überhaupt möglich?", "Ist der Rest 0 möglich, wenn die Division nie aufgeht?", [wl("Reste", `Beim Teilen durch ${n} sind die Reste 1 bis ${n - 1} möglich.`)]),
      S(`Wie lang ist die Periode von 1/${n}? Rechne die Division mit Rest, bis sich ein Rest wiederholt. Die Periodenlänge ist der Abstand zwischen den beiden Malen, an denen derselbe Rest auftritt.`,
        [text(`Wiederholt sich ein Rest, wiederholen sich auch alle folgenden Ziffern.`), line("Periodenlänge: ", num(per, { width: 3, signed: false, decimal: false, mistakes: [mr(n - 1, per === n - 1 ? "" : `${n - 1} ist die größtmögliche Länge, aber hier wiederholt sich ein Rest früher.`, 0), mr(n, "Es sind höchstens n − 1 Ziffern in der Periode.", 0)].filter((m) => m.value !== per && m.message) }))],
        "Wie läuft die schriftliche Division 1 durch den Nenner mit Rest ab?", "Welcher Rest bleibt nach dem ersten Schritt, wie geht es dann weiter, und wann wiederholt sich ein Rest?",
        [wl("Reste verfolgen", `Die Reste wiederholen sich nach ${per} Schritten.`, undefined, [`Periodenlänge von 1/${n}: ${per}`])]),
      S("Warum kann die Periode von 1/n nie länger als n − 1 sein?", [pickOne(rng, "Es gibt nur n − 1 mögliche Reste, danach wiederholt sich alles.", [
        ["Nach n Schritten geht die Division immer auf, danach endet die Dezimalzahl.", `Bei 1/${n} geht die Division nie auf, sonst gäbe es keine Periode.`],
        ["Es gibt nur n verschiedene Ziffern, die man verwenden kann.", "Es gibt nur 10 Ziffern. Die Grenze hängt aber von n ab, nicht von der Zahl der Ziffern."],
        ["Die Zahl n − 1 ist immer die größte Primzahl unter n.", "Das hat mit Primzahlen nichts zu tun. Es geht um die Reste beim Teilen."],
      ], 0)], "Wie viele verschiedene Reste gibt es beim Teilen durch n?", "Jeder neue Rest bestimmt die folgenden Ziffern eindeutig. Taucht ein Rest zweimal auf, was folgt dann?",
      [wl("Schubfachprinzip", "Nach höchstens n − 1 Schritten muss ein Rest zum zweiten Mal vorkommen, denn mehr Reste gibt es nicht. Ab dann wiederholt sich alles.")]),
    ],
  };
}

// ===========================================================================
// knobel-zahl-neuner: Ist 0,999… gleich 1?

const red = (p: number, q: number): [number, number] => { const g = gcd(p, q); return [p / g, q / g]; };

function neuner(level: Level, rng: Rng): Draft {
  const decide = (rng2: Rng) => pickOne(rng2, "0,999… ist dieselbe Zahl wie 1.", [
    ["0,999… ist knapp kleiner als 1, aber sehr nah.", "Rechne nach: Aus x = 0,999… folgt 9x = 9. Was ist dann x?"],
    ["0,999… ist etwas größer als 1.", "Eine Zahl mit lauter Neunen nach dem Komma kann nicht größer als 1 sein. Rechne 9x aus."],
    ["0,999… hat keinen genauen Wert.", "Jede Zahl mit Periode hat einen genauen Wert. Du hast ihn gerade berechnet."],
  ], 0);
  const frac = (p: number, q: number, rowN = 0) => {
    const [a, b] = red(p, q);
    const wrong = [mr(p, `Zähler und Nenner sind schon richtig, aber der Bruch lässt sich noch kürzen.`, rowN)].filter(() => false);
    return { frac: { num: num(a, { width: 3, signed: false, decimal: false, mistakes: wrong }), den: num(b, { width: 3, signed: false, decimal: false }), reduce: "remark" as const } } as Inline;
  };
  if (level === 1) {
    const a = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8]);
    const w = pick(rng, [0, 0, 1, 2, 3, 4, 5]);
    const sa = String(a);
    const num9 = 9 * w + a;
    const [fa, fb] = red(num9, 9);
    return {
      steps: [
        S(`Sei x = ${w},${sa.repeat(4)}… (die ${a} wiederholt sich). Was ergibt 10x − x?`, [line("10x − x = ", num(num9, { width: 3, signed: false, decimal: false, mistakes: [mr(10 * w + a, "Das ist 10x ohne die Stellen hinter dem Komma. Ziehe auch x = " + w + "," + sa.repeat(3) + "… ab.", 0)] }))],
          `Schreibe ${10 * w + a},${sa.repeat(4)}… und ${w},${sa.repeat(4)}… untereinander und ziehe ab.`, "Hinter dem Komma stehen in beiden Zahlen dieselben Ziffern. Was bleibt davon übrig?",
          [wl("Abziehen", `10x − x = ${10 * w + a},${sa.repeat(4)}… − ${w},${sa.repeat(4)}… = ${num9}. Alle Stellen hinter dem Komma heben sich weg.`)]),
        S(`Daraus folgt 9x = ${num9}. Welcher Bruch ist x? Kürze vollständig.`, [text("x = ", { frac: { num: num(fa, { width: 3, signed: false, decimal: false }), den: num(fb, { width: 3, signed: false, decimal: false }), reduce: "remark" as const } } as Inline)], "Teile beide Seiten der Gleichung durch 9.", `x ist ${num9} geteilt durch 9. Kürze, wenn es geht.`, [wl("Bruch", `9x = ${num9} ergibt x = ${num9}/9. Gekürzt: ${fa}/${fb}.`)]),
        S("Rechne genauso mit x = 0,999… (die 9 wiederholt sich). Was ergibt 9x, und welche Zahl ist x?", [line("9x = ", num(9, { width: 2, signed: false, decimal: false })), line("x = ", num(1, { width: 2, signed: false, decimal: false, mistakes: [mr(0.9, "Das wäre eine endliche Zahl mit nur einer Neun. Hier wiederholt sich die Neun immer weiter.", 0)] }))],
          "Wie vorher: Mit 10x − x kommt eine ganze Zahl heraus.", "Was ergibt 10x − x, wenn x = 0,999… ist? Was folgt daraus für x?", [wl("0,999…", "10x = 9,999… und x = 0,999…, also 9x = 9 und x = 1.")]),
        S("Ist 0,999… kleiner als 1?", [decide(rng)], "Was hast du für x berechnet?", "Welchen Wert hat x, wenn 9x = 9 ist?", [wl("Ergebnis", "0,999… und 1 sind dieselbe Zahl, nur verschieden geschrieben.")]),
      ],
    };
  }
  if (level === 2) {
    const ab = pick(rng, Array.from({ length: 89 }, (_, i) => i + 10));
    const sab = String(ab).padStart(2, "0");
    return {
      steps: [
        S(`Sei x = 0,${sab}${sab}${sab}… (die Ziffern ${sab} wiederholen sich). Was ergibt 100x − x?`, [line("100x − x = ", num(ab, { width: 3, signed: false, decimal: false, mistakes: [mr(100 * ab, "Beim Abziehen fallen die Stellen nach dem Komma weg.", 0)] }))],
          `Schreibe ${ab},${sab}${sab}… und 0,${sab}${sab}… untereinander und ziehe ab.`, "Hinter dem Komma stehen in beiden Zahlen dieselben Ziffern.", [wl("Abziehen", `100x − x = ${ab}, denn alle Ziffern hinter dem Komma heben sich weg.`)]),
        S(`Daraus folgt 99x = ${ab}. Welcher Bruch ist x? Kürze vollständig.`, [text("x = ", frac(ab, 99))], "Teile beide Seiten durch 99 und kürze.", `x = ${ab}/99. Suche einen gemeinsamen Teiler von ${ab} und 99.`,
          [wl("Bruch", `x = ${ab}/99, gekürzt ${red(ab, 99)[0]}/${red(ab, 99)[1]}.`)]),
        S("Rechne genauso mit x = 0,9999… (zwei Neunen als Periode). Welche Zahl ist x?", [line("x = ", num(1, { width: 2, signed: false, decimal: false, mistakes: [mr(0.99, "Das wäre eine endliche Zahl mit zwei Neunen. Hier wiederholt sich die Periode immer weiter.", 0)] }))],
          "100x − x ergibt eine ganze Zahl.", "Was ergibt 100x − x bei der Periode 99?", [wl("0,9999…", "Wieder kommt x = 99/99 = 1 heraus.")]),
        S("Ist 0,999… kleiner als 1?", [decide(rng)], "Was hast du für x berechnet?", "Welchen Wert hat x, wenn 99x = 99 ist?", [wl("Ergebnis", "0,999… und 1 sind dieselbe Zahl, nur verschieden geschrieben.")]),
      ],
    };
  }
  const two = coin(rng);
  const m = two ? pick(rng, [10, 12, 13, 15, 17, 21, 24, 25, 31, 36, 40, 42, 45, 52, 58, 63, 67, 71, 76, 80, 84, 88, 93, 95]) : pick(rng, [1, 2, 3, 4, 5, 6, 7, 8]);
  const sm = String(m);
  const w = two ? 100 : 10; // Stellenverschiebung
  const diff = 9 * m + 9;
  const target = (m + 1) / w;
  const nine = `${sm}999…`;
  return {
    steps: [
      S(`Sei x = 0,${nine} (nach ${two ? "den Ziffern " + sm : "der " + sm} wiederholt sich die 9). Was ergibt ${w * 10}x − ${w}x?`,
        [line(`${w * 10}x − ${w}x = `, num(diff, { width: 4, signed: false, decimal: false, mistakes: [mr(10 * m + 9, "Das ist die Zahl vor dem Komma bei " + (w * 10) + "x. Ziehe auch " + w + "x = " + sm + ",999… ab.", 0)] }))],
        "Was bleibt hinter dem Komma übrig, wenn du die beiden Zahlen abziehst?", "Welche Ziffern stehen hinter dem Komma in beiden Zahlen?", [wl("Abziehen", `${w * 10}x − ${w}x = ${sm}9 − ${sm} = ${diff}.`)]),
      S(`Daraus folgt ${w * 9}x = ${diff}. Wie groß ist x?`, [line("x = ", num(target, { width: 5, signed: false, decimal: true, mistakes: [mr(m / w, "Dann hätte die Zahl keine Neunen. Hier steigt die Zahl wegen der Neunen auf die nächste Stelle.", 0), mr(diff / w, "Teile durch " + (w * 9) + ", nicht durch " + w + ".", 0)] }))],
        "Wie kommst du von der Gleichung mit dem Vielfachen von x auf x selbst?", "Durch welche Zahl teilst du, um x allein zu haben?", [wl("Dezimalzahl", `x = ${diff} : ${w * 9} = ${fmt(target)}.`)]),
      S(`Was zeigt das? Die Zahl ${fmt(target)} und die Zahl 0,${nine} sind …`, [pickOne(rng, "dieselbe Zahl. Eine endliche Dezimalzahl kann zwei Schreibweisen haben.", [
        ["verschiedene Zahlen, die sehr dicht beieinander liegen, aber nicht gleich sind.", "Du hast x ausgerechnet und ein endliches Ergebnis erhalten."],
        ["verschieden, weil in der einen Zahl die Neun nie aufhört, in der anderen schon.", "Das Ergebnis aus dem letzten Schritt zeigt, dass die beiden gleich sind."],
        ["nicht vergleichbar, weil eine nie aufhört.", "Man kann beide Zahlen vergleichen. Dein Ergebnis zeigt, dass sie gleich sind."],
      ], 0)], "Vergleiche x mit dem Ergebnis des letzten Schritts.", `x = ${fmt(target)} ist herausgekommen. Was heißt das für 0,${nine}?`, [wl("Zwei Schreibweisen", "Jede endliche Dezimalzahl lässt sich auch mit lauter Neunen am Ende schreiben.")]),
    ],
  };
}

// ===========================================================================
// knobel-zahl-achilles: Achilles und die Schildkröte

function achilles(level: Level, rng: Rng): Draft {
  const [vA, vS, s0] = retry(() => { const c = pick(rng, [[10, 1, 100], [10, 1, 50], [5, 1, 100], [5, 1, 50], [8, 2, 64], [4, 1, 64], [10, 2, 100], [5, 1, 25], [10, 1, 20], [10, 1, 30], [10, 1, 40], [10, 1, 60], [10, 1, 80], [10, 2, 50], [10, 2, 60], [5, 1, 40], [5, 1, 60], [5, 1, 80], [5, 2, 50], [5, 2, 100], [4, 2, 40], [4, 2, 80], [4, 1, 128], [8, 2, 128], [10, 1, 150], [10, 1, 200], [5, 2, 30], [5, 2, 70], [5, 2, 20], [5, 2, 90], [4, 2, 30], [4, 2, 60], [4, 2, 90], [5, 1, 150], [5, 1, 200]]) as [number, number, number]; const qq = c[1] / c[0]; return level === 3 && (c[2] * qq ** 4) / (1 - qq) < 0.02 ? null : c; });
  const q = vS / vA;
  const total = s0 / (1 - q);
  const t = s0 / (vA - vS);
  const parts = [s0, s0 * q, s0 * q * q, s0 * q ** 3];
  const intro = text(`Achilles läuft mit ${vA} m/s, die Schildkröte mit ${vS} m/s. Sie hat ${s0} m Vorsprung. Zeno sagt: Achilles muss erst die ${s0} m laufen, dann den Weg, den die Schildkröte inzwischen geschafft hat, dann den nächsten und so weiter.`);
  const first = S("Wie lang sind die ersten vier Teilstrecken von Achilles?", [intro, tab(["Teilstrecke", "Länge"], parts.map((v, i) => [String(i + 1), i === 0 ? `${fmt(s0)} m` : [num(v, { width: 5, unit: "m", signed: false, mistakes: [mr(parts[i - 1], "So lang ist die Teilstrecke davor. Die Schildkröte läuft weniger als Achilles.", 0)].filter((m) => m.value !== v) })]]))],
    `Achilles braucht für ${fmt(s0)} m eine bestimmte Zeit. Wie weit kommt die Schildkröte in dieser Zeit?`,
    "Wie weit kommt die Schildkröte, während Achilles die erste Teilstrecke läuft?", [wl("Teilstrecken", `Die Schildkröte schafft in der Zeit von Achilles nur ${fmt(q)} dieses Wegs.`, undefined, parts.map((v, i) => `Teilstrecke ${i + 1}: ${fmt(v)} m`))]);
  const catchUp = S("Nach wie vielen Sekunden holt Achilles die Schildkröte ein? Runde auf Hundertstel.", [text("Achilles holt auf, solange er schneller ist. Er gewinnt pro Sekunde den Unterschied der Geschwindigkeiten."),
    line("Nach ", rgap(t, 2, [mr(s0 / vA, "So lange braucht Achilles nur für die erste Teilstrecke. Danach muss er noch weiter.", 0), mr(s0 / vS, "So lange bräuchte die Schildkröte allein, um den Vorsprung abzulaufen. Achilles holt mit dem Unterschied der Geschwindigkeiten auf.", 0)], { unit: "s", width: 6 }))],
    "Um wie viele Meter pro Sekunde verkürzt Achilles den Abstand?", "Wie viele Sekunden braucht er, um den Abstand mit diesem Tempo abzubauen?", [wl("Einholen", `Der Abstand schrumpft um ${vA - vS} m pro Sekunde.`, undefined, [`${fmt(s0)} : ${vA - vS} ≈ ${fmt(Math.round(t * 100) / 100)} s`])]);
  const way = S("Wie viele Meter läuft Achilles bis dahin insgesamt? Runde auf Zehntel.", [text(`Er läuft ${fmt(Math.round(t * 100) / 100)} Sekunden lang.`), line("Strecke: ", rgap(vA * t, 1, [mr(s0, "Das ist nur die erste Teilstrecke. Achilles läuft bis zum Einholen weiter.", 0)], { unit: "m", width: 6, roundSlack: 1 }))],
    "Wie hängen Strecke, Geschwindigkeit und Zeit zusammen?", "Mit welcher Geschwindigkeit läuft Achilles, und wie lange?", [wl("Gesamtstrecke", "Weg = Geschwindigkeit · Zeit.", undefined, [`${vA} · ${fmt(Math.round(t * 100) / 100)} ≈ ${fmt(Math.round(vA * t * 10) / 10)} m`])]);
  const zeno = S("Zeno sagt: Es sind unendlich viele Teilstrecken, also braucht Achilles unendlich lange. Was stimmt?", [pickOne(rng, `Alle Teilstrecken zusammen sind endlich lang, nämlich ${fmt(Math.round(total * 10) / 10)} m.`, [
    [`Alle Teilstrecken zusammen sind etwa ${fmt(Math.round(total * 15) / 10)} m lang.`, "Die Teilstrecken werden immer kürzer. Du hast die Gesamtstrecke bis zum Einholen berechnet: Sie ist endlich."],
    ["Achilles holt die Schildkröte nie ein, sie ist stets voraus.", "Du hast die Zeit des Einholens berechnet. Sie ist endlich."],
    ["Die Gesamtstrecke hängt davon ab, wie viele Teile man zählt.", "Die Summe aller Teilstrecken hat einen festen Wert, egal wie viele man sich ansieht."],
  ], 0)], "Wie viele Meter läuft Achilles nach deiner Rechnung insgesamt bis zum Einholen?", "Werden die Teilstrecken größer oder kleiner? Was heißt das für ihre Summe?",
  [wl("Endlich", "Die Teilstrecken bilden eine Reihe, deren Summe endlich bleibt.")]);
  if (level === 1) return { steps: [first, catchUp, way] };
  if (level === 2) return { steps: [first, catchUp, way, zeno] };
  const restAfter4 = total - parts.reduce((a, b) => a + b, 0);
  const totalText = (f: number) => text(`Insgesamt läuft Achilles bis zum Einholen ${f > 10 && Math.abs(total * f - Math.round(total * f)) > 1e-6 ? "etwa " : ""}${fmt(Math.round(total * f) / f)} m.`);
  const restGap = (slack: number) => rgap(restAfter4, 2, [mr(parts[3] * q, "Das ist nur die fünfte Teilstrecke. Es fehlen alle weiteren zusammen.", 0)], { unit: "m", width: 6, roundSlack: slack });
  const rest = S("Wie viele Meter fehlen Achilles nach den ersten vier Teilstrecken noch bis zum Einholen? Runde auf Hundertstel.",
    [was(totalText(1000), totalText(10)), was(line("Es fehlen noch ", restGap(1)), line("Es fehlen noch ", restGap(6)))],
    "Die ersten vier Teilstrecken hast du in der Tabelle. Zähle sie zusammen und ziehe sie von der Gesamtstrecke ab.", `Summe der ersten vier: ${fmt(Math.round(parts.reduce((a, b) => a + b, 0) * 100) / 100)} m.`,
    [wl("Rest", "Gesamtstrecke minus die vier Teilstrecken.", undefined, [`${fmt(Math.round(total * 100) / 100)} − ${fmt(Math.round(parts.reduce((a, b) => a + b, 0) * 100) / 100)} = ${fmt(Math.round(restAfter4 * 100) / 100)} m`])]);
  return { steps: [first, catchUp, way, rest, zeno] };
}

// ===========================================================================
// knobel-zahl-koch: Die Koch-Schneeflocke

function koch(level: Level, rng: Rng): Draft {
  const a = pick(rng, [27, 54, 81, 108, 135, 162, 189, 216, 243, 270]);
  const edges = (n: number) => 3 * 4 ** n, len = (n: number) => a / 3 ** n, per = (n: number) => edges(n) * len(n);
  const kU = pick(rng, [2, 3]);
  const rowsN = pick(rng, [[1, 2, 3, 4], [1, 2, 3]]);
  const intro = text(`Ein gleichseitiges Dreieck hat die Seitenlänge ${a} cm. Bei jedem Schritt wird jede Kante gedrittelt und über dem mittleren Drittel eine Zacke aus zwei gleich langen Kanten gesetzt. So entsteht aus 3 Kanten die Kochsche Schneeflocke.`);
  if (level === 1) {
    return {
      steps: [
        S("Wie viele Kanten hat die Figur nach Schritt 1, 2 und 3, und wie lang ist eine Kante?", [intro, tab(["Schritt", "Anzahl der Kanten", "Länge einer Kante"], [["0", "3", `${fmt(a)} cm`], ...[1, 2, 3].map((n) => [String(n), [num(edges(n), { width: 4, signed: false, decimal: false, mistakes: [mr(edges(n - 1) * 3, "Jede Kante wird durch vier Kanten ersetzt, nicht durch drei.", 0)].filter((m) => m.value !== edges(n)) })], [num(len(n), { width: 4, unit: "cm", signed: false, mistakes: [mr(len(n - 1) / 4, "Jede neue Kante ist ein Drittel so lang wie die alte, nicht ein Viertel.", 0)].filter((m) => m.value !== len(n)) })]] as never)])],
          "Aus einer Kante werden vier Kanten. Jede der neuen Kanten ist ein Drittel so lang wie die alte.", `Nach Schritt 1 hat die Figur 3 · 4 Kanten, jede ${fmt(a)} : 3 cm lang.`,
          [wl("Regel", "Anzahl mal 4, Länge geteilt durch 3.", undefined, [1, 2, 3].map((n) => `Schritt ${n}: ${fmt(edges(n))} Kanten zu je ${fmt(len(n))} cm`))]),
        S(`Wie groß ist der Umfang nach Schritt ${kU}?`, [line("Umfang: ", num(per(kU), { width: 4, unit: "cm", signed: false, mistakes: [mr(per(0), "Das ist der Umfang des Anfangsdreiecks. Er hat sich vergrößert.", 0)] }))],
          "Wie berechnet man den Umfang aus den Kanten?", "Wie viele Kanten hat die Figur nach diesem Schritt, und wie lang ist jede?", [wl("Umfang", "Anzahl der Kanten mal Länge.", undefined, [`${fmt(edges(kU))} · ${fmt(len(kU))} = ${fmt(per(kU))} cm`])]),
        S("Wird der Umfang bei jedem Schritt größer oder kleiner?", [pickOne(rng, "Größer: Er wird bei jedem Schritt mit 4/3 multipliziert.", [
          ["Kleiner: Die Kanten werden ja immer kürzer.", "Die Kanten werden kürzer, aber es gibt viel mehr davon. Vergleiche die Umfänge."],
          ["Er bleibt gleich: Aus einer Kante werden vier Kanten mit zusammen derselben Länge.", "Vier Kanten sind zusammen 4/3 der alten Kante. Das ist mehr als vorher."],
          ["Er wird nach einigen Schritten kleiner.", "Der Umfang wächst bei jedem Schritt um denselben Faktor."],
        ], 0)], "Vergleiche den Umfang nach Schritt 0 und nach Schritt 3.", "Aus einer Kante der Länge 3 cm werden 4 Kanten der Länge 1 cm.", [wl("Faktor", "Aus einer Kante der Länge L werden vier Kanten der Länge L/3. Zusammen sind das 4/3 · L.")]),
      ],
    };
  }
  if (level === 2) {
    return {
      steps: [
        S(`Berechne den Umfang nach den Schritten 1 bis ${rowsN.length}.`, [intro, tab(["Schritt", "Umfang"], [["0", `${fmt(per(0))} cm`], ...rowsN.map((n) => [String(n), [num(per(n), { width: 5, unit: "cm", signed: false, decimal: false, mistakes: [mr(per(n - 1) + a, "Der Umfang wächst nicht um dieselbe Länge, sondern um denselben Faktor.", 0)] })]] as never)])],
          "Der Umfang wächst bei jedem Schritt um denselben Faktor. Bestimme ihn mit Schritt 0 und Schritt 1.", `Schritt 1: ${fmt(edges(1))} Kanten zu je ${fmt(len(1))} cm.`,
          [wl("Umfang", "Umfang = Anzahl der Kanten mal Kantenlänge.", undefined, rowsN.map((n) => `Schritt ${n}: ${fmt(Math.round(per(n) * 100) / 100)} cm`))]),
        S("Um welchen Faktor wächst der Umfang bei jedem Schritt? Runde auf Hundertstel.", [line("Faktor: ", rgap(4 / 3, 2, [mr(4, "Das ist der Faktor für die Zahl der Kanten. Der Umfang wächst langsamer, weil die Kanten kürzer werden.", 0), mr(1 / 3, "Das ist der Faktor für die Länge einer Kante. Der Umfang ist Anzahl mal Länge.", 0)], { width: 5 }))],
          "Wie hängen der Umfang eines Schritts und der des Schritts davor zusammen?", "Wie ändern sich Anzahl und Länge der Kanten von Schritt zu Schritt, und was folgt daraus für den Umfang?", [wl("Faktor", "Anzahl · Länge wächst mit 4 · ⅓ = 4/3 ≈ 1,33.")]),
        S("Wird der Umfang irgendwann größer als 1 Kilometer, wenn man nur oft genug weitermacht?", [pickOne(rng, "Ja. Er wird bei jedem Schritt mit 4/3 multipliziert.", [
          ["Nein, denn die Figur liegt in einem Kreis fest und kann nicht beliebig lang werden.", "Die Fläche bleibt begrenzt, aber der Rand kann beliebig lang werden. Der Umfang wächst bei jedem Schritt um den Faktor 4/3."],
          ["Nein, er nähert sich einem festen Wert.", "Ein Faktor größer als 1, immer wieder mit sich selbst multipliziert, wächst über jede Grenze."],
          ["Das lässt sich nicht sagen.", "Doch: Eine Zahl, die immer wieder mit 4/3 multipliziert wird, übersteigt irgendwann jeden Wert."],
        ], 0)], "Was passiert, wenn man immer wieder mit 4/3 multipliziert?", "Probiere ein paar Schritte mehr aus: 4/3, 16/9, 64/27, …", [wl("Unbegrenzt", "(4/3)ⁿ wird beliebig groß, wenn n wächst.")]),
      ],
    };
  }
  const A0 = pick(rng, Array.from({ length: 12 }, (_, i) => 27 * (i + 1)));
  const area = (n: number) => A0 * (1 + (1 / 3) * ((1 - (4 / 9) ** n) / (1 - 4 / 9)));
  const addArea = (n: number) => (A0 * 3 * 4 ** (n - 1)) / 9 ** n;
  const st = pick(rng, [[1, 2, 3], [2, 3, 4]]);
  const last = st[2];
  const c2 = (v: number) => fmt(Math.round(v * 100) / 100);
  const sumTo = (n: number) => Array.from({ length: n }, (_, i) => addArea(i + 1)).reduce((x, y) => x + y, 0);
  return {
    steps: [
      S(`Das Anfangsdreieck hat die Fläche ${fmt(A0)} cm². Berechne, wie viel Fläche bei den Schritten ${st.join(", ")} dazukommt. Runde auf Hundertstel.`,
        [text("Bei Schritt n kommen 3 · 4 hoch (n − 1) kleine Dreiecke dazu. Jedes hat die Fläche des Anfangsdreiecks geteilt durch 9 hoch n."),
          tab(["Schritt", "kommt dazu"], st.map((n) => [String(n), [rgap(addArea(n), 2, [mr(addArea(n) * 3, "Es sind 3 · 4 hoch (n − 1) Dreiecke mit je einem 9 hoch n-tel der Anfangsfläche. Prüfe den Faktor.", 0)], { unit: "cm²", width: 7 })]] as never))],
        "Wie viele neue Dreiecke kommen in diesem Schritt dazu, und wie groß ist jedes?", `Schritt ${st[0]}: 3 · 4 hoch ${st[0] - 1} Dreiecke, jedes ein 9 hoch ${st[0]}-tel von ${fmt(A0)} cm².`,
        [wl("Zusatzfläche", "Anzahl der neuen Dreiecke mal Fläche eines Dreiecks.", undefined, st.map((n) => `Schritt ${n}: ${3 * 4 ** (n - 1)} · ${fmt(A0)} : ${9 ** n} ≈ ${c2(addArea(n))} cm²`))]),
      S(`Wie groß ist die Gesamtfläche nach Schritt ${last}? Runde auf Hundertstel.`, [line("Fläche: ", rgap(area(last), 2, [mr(addArea(last), "Das ist nur die Fläche, die im letzten Schritt dazukommt. Dazu gehört das Anfangsdreieck und alles aus den Schritten davor.", 0)], { unit: "cm²", width: 7 }))],
        `Gesamtfläche = Anfangsdreieck plus alles, was in den Schritten 1 bis ${last} dazukam. ${st[0] === 2 ? "Schritt 1 gehört auch dazu." : ""}`.trim(), `Schritt 1 bringt ${c2(addArea(1))} cm² dazu.`,
        [wl("Gesamtfläche", `Anfangsfläche plus die Zusatzflächen der Schritte 1 bis ${last}.`, undefined, [`${fmt(A0)} + ${Array.from({ length: last }, (_, i) => c2(addArea(i + 1))).join(" + ")} ≈ ${c2(A0 + sumTo(last))} cm²`])]),
      S("Wie groß wird die Fläche höchstens, wenn man die Schritte unbegrenzt weiterführt?", [text("Die Zusatzflächen bilden eine Reihe: Das erste Glied ist ein Drittel der Anfangsfläche, jedes weitere ist das 4/9-Fache des vorigen."),
        line("Grenzfläche: ", num(1.6 * A0, { width: 6, unit: "cm²", signed: false, mistakes: [mr(0.6 * A0, "Das ist nur die Summe aller Zusatzflächen. Dazu kommt das Anfangsdreieck.", 0)] }))],
        "Wie berechnet man die Summe einer Reihe mit erstem Glied g und Faktor q (q kleiner als 1)?", "Wie kommt die Anfangsfläche dazu?",
        [wl("Grenzwert", "Die Reihe hat die Summe (1/3) : (5/9) = 3/5 = 0,6 mal die Anfangsfläche. Mit dem Anfangsdreieck: 1,6 mal die Anfangsfläche.", undefined, [`1,6 · ${fmt(A0)} = ${fmt(1.6 * A0)} cm²`])]),
      S("Der Umfang wächst über jede Grenze. Folgt daraus, dass auch die Fläche über jede Grenze wächst?", [pickOne(rng, "Nein. Die Fläche bleibt unter dem 1,6-Fachen der Anfangsfläche.", [
        ["Ja, ein längerer Rand umschließt immer mehr Fläche, ohne Grenze.", "Du hast gerade berechnet, dass die Fläche nie über das 1,6-Fache der Anfangsfläche hinauskommt."],
        ["Ja, aber nur sehr langsam.", "Die Fläche kommt nicht über das 1,6-Fache hinaus, auch nicht langsam."],
        ["Das ist unmöglich, die Rechnung muss falsch sein.", "Die Rechnung stimmt. Es gibt Figuren mit unbegrenztem Rand und begrenzter Fläche."],
      ], 0)], "Vergleiche das Verhalten von Umfang und Fläche.", "Der Umfang wird mit 4/3 multipliziert, die Zusatzfläche pro Schritt mit 4/9. Welcher Faktor ist größer als 1?",
      [wl("Fläche begrenzt", "Die Zusatzfläche wird pro Schritt mit 4/9 multipliziert, das ist kleiner als 1. Deshalb bleibt die Fläche begrenzt, während der Umfang unbegrenzt wächst.")]),
    ],
  };
}

// ===========================================================================
// knobel-zahl-wurzel: √p ist nicht rational (Beweis mit Auswahllücken)

function wurzel(level: Level, rng: Rng): Draft {
  const p = pick(rng, level === 1 ? [2, 3, 5, 7] : level === 2 ? [2, 3, 5, 7] : [3, 5, 7, 11]);
  const k = (options: string[], right: string, hints: Record<string, string>): SelectGap => {
    const opts = shuffle(rng, options);
    return { gap: "select", options: opts, answer: opts.indexOf(right), mistakes: opts.flatMap((o, i) => (o === right ? [] : [{ option: i, message: hints[o] ?? "Das passt an dieser Stelle nicht. Lies den Satz noch einmal.", row: 0 }])) };
  };
  // aktive Lücken je Stufe: Stufe 1 Lücke 1 und 5, Stufe 2 Lücke 1, 2, 4, 5, Stufe 3 alle; die übrigen stehen fertig im Text
  const active = level === 1 ? [0, 4] : level === 2 ? [0, 1, 3, 4] : [0, 1, 2, 3, 4];
  const primR = coin(rng) ? "eine Primzahl" : "eine Primzahl, also nur durch 1 und sich selbst teilbar";
  const widR = coin(rng) ? "widerspricht der Annahme" : "steht im Widerspruch zur Annahme";
  const gaps: { right: string; make: () => SelectGap }[] = [
    { right: `${p} · b²`, make: () => k([`${p} · b²`, "b²", `${p} · b`, `${p * p} · b²`], `${p} · b²`, { "b²": "Aus √" + p + " = a/b folgt nach dem Quadrieren " + p + " = a²/b². Multipliziere mit b², dann steht links a².", [`${p} · b`]: "Quadriert wird auch der Nenner: b wird zu b².", [`${p * p} · b²`]: "Beim Quadrieren steht links " + p + ", nicht " + p * p + "." }) },
    { right: primR, make: () => k([primR, "ein Quadrat", "eine Kubikzahl"], primR, { "ein Quadrat": `${p} ist keine Quadratzahl.`, "eine Kubikzahl": `${p} ist keine Kubikzahl.` }) },
    { right: `${p} · k²`, make: () => k([`${p} · k²`, "k²", `${p * p} · k²`, "k"], `${p} · k²`, { "k²": `Setze a = ${p}k in a² = ${p} · b² ein: ${p * p}k² = ${p}b². Dividiere durch ${p}.`, [`${p * p} · k²`]: `Beim Teilen durch ${p} bleibt ${p} · k² übrig.`, "k": `Aus ${p * p}k² = ${p}b² wird nach dem Teilen durch ${p} ein Term mit k². Das Quadrat bleibt stehen.` }) },
    { right: String(p), make: () => k([String(p), "1", String(p + 1), "a"], String(p), { "1": "1 teilt jede Zahl. Gefragt ist der Teiler, der den Widerspruch liefert.", [String(p + 1)]: `Der gemeinsame Teiler ist die Primzahl ${p}.`, "a": "a ist keine feste Zahl, die beide teilt." }) },
    { right: widR, make: () => k([widR, "bestätigt die Annahme", "ergänzt die gemachte Annahme"], widR, { "bestätigt die Annahme": "Angenommen war: a und b haben keinen gemeinsamen Teiler. Es kam ein gemeinsamer Teiler heraus.", "ergänzt die gemachte Annahme": "Die Folgerung steht im Gegensatz zur Annahme." }) },
  ];
  const g = (i: number): Inline => (active.includes(i) ? gaps[i].make() : gaps[i].right);
  const intro = `Angenommen, √${p} = a/b mit natürlichen Zahlen a und b, und der Bruch ist gekürzt: a und b haben keinen gemeinsamen Teiler.`;
  const lines: Inline[][] = [
    [`Quadrieren ergibt ${p} = a²/b². Also ist a² = `, g(0), "."],
    [`Damit ist a² durch ${p} teilbar. Weil ${p} `, g(1), ` ist, ist auch a durch ${p} teilbar. Man schreibt a = ${p}k.`],
    [`Einsetzen: ${p * p}k² = ${p}b². Teilen durch ${p} ergibt b² = `, g(2), "."],
    [`Dann ist auch b² durch ${p} teilbar, also auch b. Damit haben a und b den gemeinsamen Teiler `, g(3), "."],
    ["Das ", g(4), `, dass der Bruch gekürzt ist. Also ist √${p} keine rationale Zahl.`],
  ];
  return {
    steps: [
      S(`Beweise, dass √${p} nicht rational ist. Wähle in jeder Lücke das passende Wort oder den passenden Term.`, [text(intro), ...lines.map((l) => text(...l))],
        "Lies den Beweis Zeile für Zeile. Jede Zeile folgt aus der vorherigen.", "Bei jeder Lücke: Was ergibt sich aus der Zeile darüber?",
        [wl("Idee", `Man nimmt das Gegenteil an: √${p} ist ein gekürzter Bruch a/b. Daraus folgt a² = ${p} · b².`), wl(`Warum a durch ${p} teilbar ist`, `Teilt eine Primzahl ein Produkt, dann teilt sie einen der Faktoren. Aus ${p} | a · a folgt deshalb ${p} | a, also a = ${p}k.`, undefined, [`${p * p}k² = ${p} · b², also b² = ${p} · k²`]), wl("Widerspruch", `Aus demselben Grund teilt ${p} auch b. Dann haben a und b den gemeinsamen Teiler ${p}, obwohl der Bruch gekürzt war.`)]),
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
