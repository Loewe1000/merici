// Klasse 10 · Kapitel 6 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu periodischen Vorgängen.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Winkel in Grad (Taschenrechner auf DEG). Erst vermuten, dann rechnen,
// mit Bild (Riesenrad, Pegelkurve, Graph, Uhr). Offene Antworten werden als Bedingung geprüft.

import type { BlockDef, Content, Inline, Level, Rng } from "../types";
import { block, type Draft, fmt, line, mr, num, pick, pickOne, retry, rgap, S, tab, text, wl } from "./util-knobel-k10";
import { guess, wheelFig } from "./util-knobel-k10-bilder";

const DEG = 180 / Math.PI;
const acosD = (c: number) => Math.acos(c) * DEG;
const asinD = (c: number) => Math.asin(c) * DEG;
const r1 = (v: number) => Math.round(v * 10) / 10;

// ===========================================================================
// knobel-per-riesenrad: Das Riesenrad

function riesenrad(level: Level, rng: Rng): Draft {
  const R = pick(rng, [10, 20, 30, 40, 50, 60]);
  const M = R + pick(rng, [2, 3, 4, 5]);
  const T = pick(rng, [6, 9, 12, 15, 18, 21, 24, 30]);
  const p = level === 1 ? 0.5 : level === 2 ? -0.5 : pick(rng, [0.3, 0.6, 0.7, 0.8]);
  const H = M + p * R;
  const half = acosD(p); // halber Winkel des Bogens oberhalb der Linie
  const above = (T * 2 * half) / 360;
  const intro = text(`Ein Riesenrad hat den Radius ${R} m. Sein Mittelpunkt M liegt ${M} m über dem Boden. Eine Runde dauert ${T} Minuten, die Gondel fährt gleichmäßig.`);
  const fig = wheelFig(p, `${fmt(H)} m`);
  const where = p === 0.5 ? "halb so hoch über der Mitte wie der Radius" : p === -0.5 ? "unter der Mitte, und zwar um den halben Radius" : `${fmt(p * R)} m über der Mitte`;
  const shareText = (v: number) => `etwa ${Math.round(100 * v)} %`;
  const shares = [...new Set([above / T - 0.1, above / T, above / T + 0.12, 0.5].map(shareText))];
  const first = guess(rng, `Die Linie liegt ${where}. Welchen Teil der Fahrt bist du darüber?`, level === 1 ? ["Ein Viertel", "Die Hälfte", "Ein Drittel", "Ein Sechstel"] : level === 2 ? ["Die Hälfte", "Drei Viertel", "Zwei Drittel", "Fünf Sechstel"] : shares, level === 3 ? shares.indexOf(shareText(above / T)) : 2, [intro, fig]);
  const angle = S("Wie groß ist der Winkel bei M zwischen dem höchsten Punkt und dem Punkt, an dem die Gondel die Linie kreuzt? Runde auf Zehntel.", [fig, text("Denk dir ein rechtwinkliges Dreieck aus M, dem Kreuzungspunkt und der Senkrechten durch M."), line("Winkel: ", rgap(half, 1, [mr(90 - half, "Das ist der Winkel zur Waagerechten. Gefragt ist der Winkel zum höchsten Punkt.", 0), mr(2 * half, "Das ist der ganze Bogen oberhalb. Gefragt ist eine Seite.", 0)], { unit: "°", width: 6 }))],
    p < 0 ? "Die Linie liegt unter M. Ist der Winkel dann kleiner oder größer als 90°?" : "Wie lang ist die Strecke von M senkrecht bis zur Linie, wie lang die Strecke zur Gondel?", `Die Gondel ist ${R} m von M entfernt. Die Linie liegt ${fmt(Math.abs(p) * R)} m ${p < 0 ? "unter" : "über"} M. Nutze den Kosinus.`,
    [wl("Dreieck", "Kosinus ist Höhe über M geteilt durch den Radius.", undefined, [`cos(α) = ${fmt(p * R)} : ${R} = ${fmt(p)}`, `α = arccos(${fmt(p)}) ≈ ${fmt(r1(half))}°`])]);
  const time = S(level === 3 ? "Wie viele Sekunden bist du pro Runde über der Linie? Runde auf ganze Sekunden." : "Wie viele Minuten bist du pro Runde über der Linie? Runde auf Zehntel.", [fig,
    line("Zeit: ", level === 3
      ? num(Math.round(above * 60), { width: 5, unit: "s", signed: false, decimal: false, tolerance: 2, mistakes: [mr(Math.round(above * 30), "Der Bogen oberhalb liegt links und rechts vom höchsten Punkt.", 0)] })
      : rgap(above, 1, [mr(above / 2, "Der Bogen oberhalb liegt links und rechts vom höchsten Punkt.", 0), mr(T - above, "Das ist die Zeit unterhalb der Linie.", 0)], { unit: "min", width: 5 }))],
    "Wie groß ist der ganze Bogen oberhalb der Linie?", "Welcher Teil von 360° ist dieser Bogen? Derselbe Teil ist es von der Rundenzeit.",
    [wl("Anteil der Runde", "Der Bogen oberhalb ist doppelt so groß wie dein Winkel.", undefined, [`${fmt(r1(2 * half))}° : 360° · ${T} min ≈ ${fmt(r1(above))} min${level === 3 ? `, das sind ≈ ${Math.round(above * 60)} s` : ""}`])]);
  // Anteil der Höhe des Rads über der Linie gegen Anteil der Rundenzeit darüber
  const hPct = Math.round(50 * (1 - p)), tPct = Math.round((100 * above) / T);
  const why = S(`Über der Linie liegen ${hPct} % der Höhe des Rads. Bist du auch ${hPct} % der Zeit darüber?`, [fig, pickOne(rng, "Nein: Ganz oben und ganz unten ändert sich die Höhe nur langsam.", [
    ["Ja: Die Gondel fährt gleichmäßig, also zählt die Höhe wie die Zeit.", "Der Winkel wächst gleichmäßig, die Höhe aber nicht. Vergleiche mit deiner Zeit."],
    ["Nein: Die Gondel fährt oben langsamer als an den Seiten des Rads.", "Die Gondel fährt überall gleich schnell. Nur die Höhe ändert sich verschieden schnell."],
    ["Ja: Das stimmt aber nur, wenn das Rad groß genug gebaut ist.", "Der Radius kürzt sich in der Rechnung weg."],
  ], 0)], "Welcher Teil der Rundenzeit ist deine Zeit aus dem letzten Schritt?", "Vergleiche die Bewegung ganz oben mit der Bewegung auf Höhe von M.",
    [wl("Höhe und Zeit", `Über der Linie liegen ${hPct} % der Höhe, aber etwa ${tPct} % der Zeit. An der Seite ändert sich die Höhe schnell, ganz oben und unten kaum.`)]);
  return { steps: [first, angle, time, why] };
}

// ===========================================================================
// knobel-per-hafen: Das Hafenfenster

function hafen(level: Level, rng: Rng): Draft {
  const T = 12;
  const s0 = pick(rng, [1, 2, 3, 4, 5]);
  const c = pick(rng, level === 3 ? [0.3, 0.6, 0.8] : [0.5, 0.6, 0.8]);
  const A = pick(rng, [2, 3]);
  const M = pick(rng, [5, 6, 7]);
  const H = M + A * c;
  const x1 = asinD(c), x2 = 180 - x1;
  const t1 = (x1 * T) / 360, t2 = (x2 * T) / 360;
  const start = s0 + t1, end = s0 + t2;
  const graph: Content = {
    t: "coord", xMin: 0, xMax: 24, xStep: 1, xLabelEvery: 4, yMin: 0, yMax: M + A + 1, yLabelEvery: 2, xLabel: "Uhrzeit", yLabel: "Wasser in m",
    graphs: [{ fn: `${M} + ${A} * sin(pi / 6 * (x - ${s0}))`, label: "h" }],
    hlines: [{ y: H, label: `${fmt(H)} m`, color: "coral" }],
  };
  const clockGaps = (v: number, row: number): Inline[] => {
    const tot = Math.round(v * 60);
    const hour = Math.floor(tot / 60);
    return [num(hour, { width: 2, signed: false, decimal: false, mistakes: [mr(Math.floor(v - s0), `Die Zeit t beginnt um ${s0} Uhr. Gesucht ist die Uhrzeit.`, row)].filter((m) => m.value !== hour) }), " Uhr ", num(tot % 60, { width: 2, signed: false, decimal: false, tolerance: 1 }), " Minuten"];
  };
  const intro = text(`Das Schiff „Merici“ liegt im Hafen. Zum Auslaufen braucht es mehr als ${fmt(H)} m Wasser. Der Wasserstand ist h(t) = ${M} + ${A} · sin(360° · t : ${T}), t in Stunden nach ${s0} Uhr, h in Metern.`);
  const hours = (v: number) => `etwa ${Math.round(v)} Stunden`;
  const hourOptions = [...new Set([(t2 - t1), 2 * (t2 - t1), 4 * (t2 - t1), 12].map(hours))];
  const first = guess(rng, "Wie viele Stunden am Tag (24 Stunden) darf das Schiff wohl auslaufen? Schau auf die Kurve.", hourOptions, hourOptions.indexOf(hours(2 * (t2 - t1))), [intro, graph]);
  const angles = S(`Die Kurve kreuzt die rote Linie. Löse dafür sin(x) = ${fmt(c)} zwischen 0° und 180°. Runde auf Zehntel.`, [graph, text(`Hier ist x = 360° · t : ${T}.`),
    line("kleinerer Winkel: ", rgap(x1, 1, [mr(x2, "Das ist der größere der beiden Winkel.", 0)], { unit: "°", width: 6 })), line("größerer Winkel: ", rgap(x2, 1, [mr(x1, "Den nennt der Taschenrechner. Der zweite liegt symmetrisch zu 90°.", 0)], { unit: "°", width: 6 }))],
    "Sieh dir die Kurve an. Wie oft kreuzt sie in einer halben Welle die Linie?", "Die Sinuskurve ist zur 90°-Linie symmetrisch.",
    [wl("Gleichung", "Wasserstand gleich Grenze setzen und umstellen.", undefined, [`${M} + ${A} · sin(x) = ${fmt(H)}`, `sin(x) = ${fmt(c)}`]), wl("Zwei Winkel", "sin(x) = sin(180° − x)", undefined, [`x₁ ≈ ${fmt(r1(x1))}°`, `x₂ ≈ 180° − ${fmt(r1(x1))}° = ${fmt(r1(x2))}°`])]);
  const windows = S(`Von wann bis wann darf das Schiff nach ${s0} Uhr zum ersten Mal auslaufen?`, [graph, line("von ", ...clockGaps(start, 1)), line("bis ", ...clockGaps(end, 1))],
    `Ein Winkel ist ein Teil von 360°, die Zeit derselbe Teil von ${T} Stunden.`, `Teile die Winkel durch 30°, das sind die Stunden nach ${s0} Uhr.`,
    [wl("Winkel in Zeit", `Zeit = Winkel : 360° · ${T} h, danach ${s0} Uhr dazu.`, undefined, [`t₁ ≈ ${fmt(Math.round(t1 * 100) / 100)} h`, `t₂ ≈ ${fmt(Math.round(t2 * 100) / 100)} h`])]);
  if (level === 1) {
    // Entscheidung nur durch Ablesen am Graphen; Fälle mit deutlichem Abstand zu den Fensterrändern
    const want = pick(rng, [0, 1, 2]); // 0 = sofort, 1 = kurz warten, 2 = Fenster verpasst
    const fits = [-1, 0, 1, 2, 3, 4, 5, 6].flatMap((k) => [1, 2, 3].map((l) => ({ at: s0 + k, l, ready: s0 + k + l })))
      .filter((q) => (want === 0 ? q.ready > start + 0.6 && q.ready < end - 0.6 : want === 1 ? q.ready < start - 0.7 : q.ready > end + 0.7));
    const q = pick(rng, fits);
    const answers = ["Ich kann gleich nach dem Laden los.", "Ich warte noch, bis das Wasser zum ersten Mal hoch genug ist.", "Ich habe das erste Fenster verpasst und warte auf das nächste."];
    const hintFor = ["Suche die Uhrzeit, zu der du fertig bist. Liegt die Kurve dort über der roten Linie?", "Liegt die Kurve beim Fertigsein noch unter der Linie, vor dem ersten Berg?", "War die Kurve beim Fertigsein schon wieder unter die Linie gefallen?"];
    const decide = S(`Du kommst um ${q.at} Uhr am Schiff an. Das Laden dauert ${q.l} h. Lies am Graphen ab: Was passiert dann?`,
      [graph, pickOne(rng, answers[want], answers.map((o, i) => [o, hintFor[i]] as [string, string]).filter((_, i) => i !== want), 0, 3)],
      "Wann ist das Schiff fertig beladen? Suche diese Uhrzeit auf der x-Achse.", "Auslaufen geht nur, wenn die Kurve über der roten Linie liegt.",
      [wl("Ablesen", `Fertig bist du um ${q.ready} Uhr. Die Kurve liegt zum ersten Mal etwa von ${fmt(r1(start))} Uhr bis ${fmt(r1(end))} Uhr über der Linie.`)]);
    return { steps: [first, decide, angles, windows] };
  }
  // Rätsel: ankommen, laden, wann geht es frühestens los?
  const load = pick(rng, [1, 2, 3]);
  const arrive = retry(() => {
    const v = s0 + pick(rng, [0, 1, 2, 3, 4, 5, 6]);
    const ready = v + load;
    // Fälle, die sich nicht am Rundungsrand entscheiden
    return Math.abs(ready - end) > 0.3 && Math.abs(ready - start) > 0.3 ? v : null;
  });
  const ready = arrive + load;
  const depart = ready <= start ? start : ready < end ? ready : start + T;
  const puzzle = S(`Du kommst um ${arrive} Uhr am Schiff an. Das Laden dauert ${load} h. Wann kannst du frühestens auslaufen?`, [graph, line("frühestens um ", ...clockGaps(depart, 2))],
    "Wann ist das Schiff fertig beladen? Liegt das vor, in oder nach dem Zeitfenster?", "Vergleiche die Fertig-Zeit mit deinem ersten Fenster. Das nächste kommt eine Periode später.",
    [wl("Fertig beladen", `Um ${ready} Uhr ist das Laden fertig.`), wl("Vergleichen", depart === ready ? "Das liegt im ersten Fenster, du kannst sofort los." : ready <= start ? "Das Fenster hat noch nicht begonnen. Du wartest auf den Anfang." : `Das erste Fenster ist vorbei. Das nächste beginnt ${T} Stunden später.`)]);
  if (level === 2) return { steps: [first, angles, windows, puzzle] };
  const W = pick(rng, [2, 3, 4, 8].filter((w) => Math.abs(Math.sin((90 - 15 * w) / DEG) - c) > 0.05));
  const need = M + A * Math.sin((90 - 15 * W) / DEG);
  const reverse = S(`Umgekehrt: Ein anderes Schiff braucht Zeit für die Ausfahrt. Jedes Fenster soll mindestens ${W} Stunden lang sein. Wie viele Meter Wasser darf es höchstens brauchen? Runde auf Hundertstel.`, [line("höchstens: ", rgap(need, 2, [mr(M + A * Math.sin((15 * W) / DEG), "Das Fenster liegt symmetrisch um den höchsten Stand, also um 90°.", 0)], { unit: "m", width: 6 }))],
    `Wie viel Grad sind ${W} Stunden? Wo liegt die Mitte des Fensters?`, "Das Fenster liegt symmetrisch um 90°. Berechne den Sinus am Rand.",
    [wl("Fenster in Grad", `${W} h sind ${30 * W}°, je ${15 * W}° links und rechts von 90°.`, undefined, [`h = ${M} + ${A} · sin(${fmt(90 - 15 * W)}°) ≈ ${fmt(Math.round(need * 100) / 100)} m`])]);
  return { steps: [first, angles, windows, puzzle, reverse] };
}

// ===========================================================================
// knobel-per-loesungen: Wie viele Lösungen?

function loesungen(level: Level, rng: Rng): Draft {
  const name = pick(rng, ["sin", "cos"] as const);
  const c = pick(rng, [0.5, -0.5]);
  const eq = `${name}(x) = ${fmt(c)}`;
  // Lösungen in [0°; 360°) und die n-te Lösung ab 0°
  const base = name === "sin" ? (c > 0 ? [30, 150] : [210, 330]) : c > 0 ? [60, 300] : [120, 240];
  const nth = (n: number) => base[(n - 1) % 2] + 360 * Math.floor((n - 1) / 2);
  const graph: Content = {
    t: "coord", xMin: 0, xMax: 360, xStep: 30, xLabelEvery: 90, yMin: -1.5, yMax: 1.5, yStep: 0.5, xLabel: "x in °", yLabel: "y",
    graphs: [{ fn: `${name}(x * pi / 180)`, label: name }],
    hlines: [{ y: c, label: `y = ${fmt(c)}`, color: "coral" }],
  };
  // Kurve mit mehreren Umläufen, ohne Linie
  const wide = (f: "sin" | "cos", xMax: number): Content => ({ t: "coord", xMin: 0, xMax, xStep: 90, xLabelEvery: 180, yMin: -1.5, yMax: 1.5, yStep: 0.5, xLabel: "x in °", yLabel: "y", graphs: [{ fn: `${f}(x * pi / 180)`, label: f }] });
  const times = (v: number) => `${v}-mal`;
  const range = (n: number, mistakes: ReturnType<typeof mr>[] = []) => num(nth(n), { width: 5, signed: false, decimal: false, unit: "°", accept: `x >= ${nth(n)} and x < ${nth(n + 1)}`, acceptMessage: `Zähle die Lösungen zwischen 0° und deiner Grenze. Es sind nicht genau ${n}.`, ...(mistakes.length ? { mistakes } : {}) });
  const first = S(`Löse ${eq} für 0° ≤ x ≤ 360°.`, [graph, line("kleinere Lösung: ", num(base[0], { width: 4, signed: false, decimal: false, unit: "°" })), line("größere Lösung: ", num(base[1], { width: 4, signed: false, decimal: false, unit: "°" }))],
    "Wo kreuzt die Kurve die rote Linie?", "Nutze die Symmetrie der Kurve. Ein Winkel kommt vom Taschenrechner oder aus dem Kopf.",
    [wl("Zwei Lösungen", "Pro Umlauf von 360° kreuzt die Kurve die Linie zweimal.", undefined, [`x = ${base[0]}° oder x = ${base[1]}°`])]);
  const n = level === 1 ? pick(rng, [3, 4, 5]) : level === 2 ? pick(rng, [5, 6, 7]) : pick(rng, [9, 11, 12]);
  const open = S(`Jetzt wählst du: Gib eine obere Grenze b an, sodass ${eq} zwischen 0° und b genau ${n} Lösungen hat.`, [graph, text("Die Kurve läuft rechts immer weiter."), line("b = ", range(n))],
    `Zähle die Lösungen Umlauf für Umlauf. Wo liegt die Lösung Nummer ${n}?`, `In jedem Umlauf kommen 2 Lösungen dazu. Die Grenze liegt hinter Lösung ${n} und vor Lösung ${n + 1}.`,
    [wl("Grenzen", `Lösung ${n} liegt bei ${nth(n)}°, die nächste bei ${nth(n + 1)}°.`, undefined, [`${nth(n)}° ≤ b < ${nth(n + 1)}°`])]);
  if (level === 1) {
    const big = pick(rng, [3600, 1800, 1440]);
    const count = (2 * big) / 360;
    const options = ["2-mal", times(count / 2), times(count), "Unendlich oft"];
    const vermutung = guess(rng, `Wie oft trifft die Kurve von ${name}(x) die Gerade y = ${fmt(c)} zwischen 0° und ${fmt(big)}°?`, options, 2, [graph]);
    // Überraschung: eine ungerade Anzahl gibt es nur für genau ein c (Ränder zählen mit)
    const f = pick(rng, ["sin", "cos"] as const);
    const cOdd = f === "sin" ? 0 : 1;
    const nOdd = f === "sin" ? 5 : 3;
    const flat = "Dort sind es gerade viele. Zähle auch die Punkte bei 0° und 720°.";
    const odd = S(`Bisher lagen in jedem Umlauf zwei Lösungen. Finde ein c, bei dem ${f}(x) = c zwischen 0° und 720° eine ungerade Anzahl von Lösungen hat.`, [wide(f, 720), text("Die Ränder 0° und 720° zählen mit."),
      line("c = ", num(cOdd, { width: 4, signed: true, decimal: true, accept: `x = ${cOdd}`, acceptMessage: "Mit diesem c ist die Anzahl nicht ungerade. Zähle auch die Ränder.", mistakes: [-1, 0, 1].filter((v) => v !== cOdd).map((v) => mr(v, flat, 0)) })),
      line("Anzahl der Lösungen: ", num(nOdd, { width: 2, signed: false, decimal: false, mistakes: [mr(nOdd - 1, "Zähle die Punkte am Rand bei 0° und 720° mit.", 0)] }))],
      "Schiebe die Gerade in Gedanken nach oben und unten. Wo trifft sie die Kurve genau am Rand?", "Schau, welchen Wert die Kurve bei 0° und bei 720° hat.",
      [wl("Am Rand zählen", `Nur die Gerade y = ${cOdd} trifft die Kurve so, dass am Rand ein Punkt übrig bleibt.`, undefined, [`c = ${cOdd}`, `${nOdd} Lösungen`])]);
    return {
      steps: [vermutung, first, open,
        S(`Wie viele Lösungen hat ${eq} zwischen 0° und ${fmt(big)}°?`, [line("Anzahl: ", num(count, { width: 3, signed: false, decimal: false, mistakes: [mr(count / 2, "Pro Umlauf sind es zwei Lösungen.", 0)] }))],
          "Wie viele Umläufe passen in den Bereich?", "Teile die Grenze durch 360°. Jeder Umlauf bringt gleich viele Lösungen.",
          [wl("Umläufe", "Jeder volle Umlauf bringt zwei Lösungen.", undefined, [`${fmt(big)} : 360 = ${big / 360}`, `${big / 360} · 2 = ${count}`])]),
        odd,
      ],
    };
  }
  // zweite offene Aufgabe: zu einer vorgegebenen Anzahl eine rechte Seite finden
  const max = level === 2 ? 720 : 1080;
  const fn = pick(rng, ["sin", "cos"] as const);
  // Anzahl der Lösungen in [0; max] je rechter Seite
  const val = (v: number) => (fn === "sin" ? Math.sin(v / DEG) : Math.cos(v / DEG));
  const countAt = (t: number) => Array.from({ length: max + 1 }, (_, x) => x).filter((x) => Math.abs(val(x) - t) < 1e-9).length;
  const counts = { top: countAt(1), bottom: countAt(-1), zero: countAt(0), other: 2 * (max / 360) };
  const groups: { n: number; cond: string[]; example: number }[] = [];
  const add = (nn: number, cond: string, example: number) => {
    const g = groups.find((q) => q.n === nn);
    if (g) g.cond.push(cond);
    else groups.push({ n: nn, cond: [cond], example });
  };
  add(counts.top, "x = 1", 1);
  add(counts.bottom, "x = -1", -1);
  add(counts.zero, "x = 0", 0);
  add(counts.other, "x > -1 and x < 0 or x > 0 and x < 1", 0.5);
  add(0, "x > 1 or x < -1", 2);
  const want = pick(rng, groups.filter((q) => q.n % 2 === 1));
  const cGap = (g: { n: number; cond: string[]; example: number }) => num(g.example, { width: 4, signed: true, decimal: true, accept: g.cond.join(" or "), acceptMessage: `Mit diesem c hat die Gleichung nicht genau ${g.n} Lösungen.` });
  const other = groups.find((q) => q.n === counts.other)!;
  const none = groups.find((q) => q.n === 0)!;
  const vermutung = guess(rng, `Kann ${fn}(x) = c zwischen 0° und ${max}° auch eine ungerade Anzahl von Lösungen haben?`, ["Nein, in jedem Umlauf sind es zwei", "Ja, wenn c passend gewählt ist", "Nur, wenn c größer als 1 ist"], 1, [wide(fn, max)]);
  const findC = S(`Gib für jede Zeile ein c an, sodass ${fn}(x) = c zwischen 0° und ${max}° genau so viele Lösungen hat.`, [text(`Die Ränder 0° und ${max}° zählen mit.`), tab(["Anzahl", "c"], [[String(want.n), [cGap(want)]], [String(other.n), [cGap(other)]], ["0", [cGap(none)]]])],
    "Zeichne in Gedanken eine waagerechte Gerade und verschiebe sie. Wann ändert sich die Anzahl?", "Probiere c am höchsten und tiefsten Punkt, bei 0, dazwischen und außerhalb.",
    [wl("Verschieben", "Am höchsten und tiefsten Punkt berührt die Gerade nur die Spitzen. Oberhalb und unterhalb trifft sie nichts.", undefined, [`${want.n} Lösungen: zum Beispiel c = ${fmt(want.example)}`, `${other.n} Lösungen: zum Beispiel c = ${fmt(other.example)}`, `0 Lösungen: zum Beispiel c = ${fmt(none.example)}`])]);
  return { steps: [vermutung, first, open, findC] };
}

// ===========================================================================
// knobel-per-zeiger: Wann stehen die Zeiger übereinander?

function zeiger(level: Level, rng: Rng): Draft {
  // Der Minutenzeiger liegt um beta Grad vor dem Stundenzeiger (beta = 0: übereinander, 180: gegenüber, 90 und 270: rechter Winkel)
  const mode = level <= 2 ? pick(rng, [{ beta: 180, name: "genau gegenüber", count: 11 }, { beta: 0, name: "genau übereinander", count: 11 }])
      : pick(rng, [{ beta: 90, name: "zum ersten Mal im rechten Winkel", count: 22 }, { beta: 270, name: "zum zweiten Mal im rechten Winkel", count: 22 }]);
  const which = mode.beta === 90 ? 0 : 1; // 0 = erstes, 1 = zweites Mal (nur Stufe 3)
  // Zu Beginn darf der gesuchte Abstand noch nicht bestehen (sonst wäre „zum ersten Mal“ unklar)
  const k = retry(() => {
    const v = pick(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    if (mode.beta === 0 && v === 0) return null;
    if (mode.beta === 180 && v === 6) return null;
    if (level === 3 && (v === 3 || v === 9)) return null;
    return v;
  });
  const clock = k === 0 ? 12 : k;
  const start = 30 * k; // Winkel des Stundenzeigers zu Beginn
  const needOf = (beta: number) => { const v = (beta + start) % 360; return v === 0 ? 360 : v; };
  // Stufe 3: Von den beiden Winkeln 90° und 270° tritt der kleinere zuerst auf
  const both = [needOf(90), needOf(270)].sort((x, y) => x - y);
  const d = level === 3 ? both[which] : needOf(mode.beta);
  const t = d / 5.5;
  const mm = pick(rng, [10, 20, 30, 40, 45, 50]);
  const speedStep = level === 1
    ? S("Wie viel Grad legt jeder Zeiger in einer Minute zurück?", [text("Der Minutenzeiger braucht für 360° genau 60 Minuten. Der Stundenzeiger braucht für 360° genau 12 Stunden."),
      line("Minutenzeiger: ", num(6, { width: 3, signed: false, unit: "° pro Minute", mistakes: [mr(360, "Das ist ein ganzer Umlauf. Gefragt sind die Grad pro Minute.", 0)] })),
      line("Stundenzeiger: ", num(0.5, { width: 3, signed: false, unit: "° pro Minute", mistakes: [mr(30, "Das sind die Grad pro Stunde. Gefragt sind die Grad pro Minute.", 0)] }))],
      "Wie lange braucht jeder Zeiger für einen vollen Umlauf von 360°?", "Wie viele Minuten hat ein halber Tag?",
      [wl("Winkelgeschwindigkeiten", "Minutenzeiger: 360° in 60 Minuten. Stundenzeiger: 360° in 12 · 60 = 720 Minuten.", undefined, ["360° : 60 = 6° pro Minute", "360° : 720 = 0,5° pro Minute"])])
    : level === 2
      ? S(`Wie viel Grad legt jeder Zeiger in ${mm} Minuten zurück?`, [text("Der Minutenzeiger braucht für 360° genau 60 Minuten. Der Stundenzeiger braucht für 360° genau 12 Stunden."),
        line(`Minutenzeiger in ${mm} Minuten: `, num(6 * mm, { width: 4, signed: false, unit: "°", mistakes: [mr(mm / 2, "Das ist der Winkel des Stundenzeigers. Der Minutenzeiger ist viel schneller.", 0)] })),
        line(`Stundenzeiger in ${mm} Minuten: `, num(mm / 2, { width: 4, signed: false, decimal: true, unit: "°", mistakes: [mr(6 * mm, "Das ist der Winkel des Minutenzeigers. Der Stundenzeiger ist viel langsamer.", 0)] }))],
        "Wie lange braucht jeder Zeiger für einen vollen Umlauf von 360°?", "Welchen Teil eines Umlaufs schafft jeder Zeiger in dieser Zeit?",
        [wl("Winkel", "Minutenzeiger: 6° pro Minute. Stundenzeiger: 0,5° pro Minute.", undefined, [`${mm} · 6° = ${6 * mm}°`, `${mm} · 0,5° = ${fmt(mm / 2)}°`])])
      : S("Um wie viel Grad pro Minute gewinnt der Minutenzeiger auf den Stundenzeiger?", [text("Der Minutenzeiger braucht für 360° genau 60 Minuten. Der Stundenzeiger braucht für 360° genau 12 Stunden."),
        line("Der Vorsprung wächst um ", num(5.5, { width: 3, signed: false, decimal: true, unit: "° pro Minute", mistakes: [mr(6, "Der Stundenzeiger bewegt sich auch. Was musst du abziehen?", 0), mr(0.5, "Das ist nur der Stundenzeiger.", 0)] }), ".")],
        "Wie lange braucht jeder Zeiger für einen vollen Umlauf von 360°?", "Welche Geschwindigkeit hat jeder Zeiger, und was bedeutet „gewinnt“ für beide?",
        [wl("Unterschied", "Minutenzeiger 6°, Stundenzeiger 0,5° pro Minute. Der Unterschied ist 5,5° pro Minute.")]);
  const begin = k === 0 ? "Um 12:00 Uhr stehen beide Zeiger auf der 12." : `Um ${clock}:00 Uhr steht der Minutenzeiger bei 0° und der Stundenzeiger bei ${start}° (von der 12 aus gemessen).`;
  const rel = level === 3 ? "Zwischen den beiden Zeigern liegen genau 90°, es ist egal, welcher Zeiger vorn liegt." : mode.beta === 0 ? "Der Minutenzeiger muss den Stundenzeiger einholen." : `Der Minutenzeiger muss ${mode.beta}° vor dem Stundenzeiger stehen (im Uhrzeigersinn gemessen).`;
  const nameFirst = level === 3 ? mode.name : `zum ersten Mal ${mode.name}`;
  const timeStep = S(`Nach wie vielen Minuten ab ${clock}:00 Uhr stehen die Zeiger ${nameFirst}? Runde auf Hundertstel.`,
    [{ t: "clock", h: clock, m: 0 }, text(begin), text(rel),
      line("Nach ", rgap(t, 2, [mr(d / 6, "Das wäre richtig, wenn der Stundenzeiger stillstünde. Er bewegt sich aber auch.", 0), ...(level === 3 ? [] : [mr((d + 360) / 5.5, "So stehen die Zeiger erst beim zweiten Mal. Gesucht ist das erste Mal.", 0)])], { unit: "min", width: 6, roundSlack: 1 }))],
    "Wie viel Grad pro Minute gewinnt der Minutenzeiger auf den Stundenzeiger?", "Welchen Winkel hat jeder Zeiger nach t Minuten? Wie groß muss der Unterschied dann sein?",
    [wl("Gleichung", `Der Minutenzeiger startet bei 0°, der Stundenzeiger bei ${start}°. Der Minutenzeiger gewinnt 5,5° pro Minute. Er muss ${d}° aufholen.`, undefined, [`5,5 · t = ${d}`, `t = ${d} : 5,5 ≈ ${fmt(Math.round(t * 100) / 100)} Minuten`])]);
  const HH = pick(rng, [12, 24]);
  const cnt = (mode.count * HH) / 12;
  const countStep = S(`Wie oft stehen die Zeiger in ${HH} Stunden ${level === 3 ? "im rechten Winkel" : mode.name}?`, [text(`Der Anfang und das Ende der ${HH} Stunden zählen zusammen nur einmal.`),
    line("Anzahl: ", num(cnt, { width: 3, signed: false, decimal: false, mistakes: [mr(HH, "Die Zeiger stehen nicht stündlich so zueinander. Wie lange dauert es von einem Mal bis zum nächsten?", 0), mr(cnt === 11 ? 22 : cnt / 2, "Prüfe, wie oft der Minutenzeiger in 12 Stunden den Stundenzeiger überholt und wie oft dabei der gesuchte Abstand vorkommt.", 0)] }))],
    "Wie viele volle Umläufe schafft der Minutenzeiger in dieser Zeit, wie viele der Stundenzeiger?", "Wie oft überholt der schnellere Zeiger den langsameren? Wie oft kommt der gesuchte Abstand bei einer Überholung vor?",
    [wl("Zählen", mode.count === 22 ? `Bei jedem Überholvorgang steht der Zeigerabstand zweimal bei 90°, einmal davor und einmal danach. Das ergibt ${cnt} Mal in ${HH} Stunden.` : `Der Minutenzeiger überholt den Stundenzeiger ${cnt}-mal in ${HH} Stunden. Genauso oft kommt der gesuchte Abstand vor.`)]);
  const clockPic: Content = { t: "clock", h: clock, m: 0 };
  const word = level === 3 ? "im rechten Winkel" : mode.name;
  const first = guess(rng, `Wie oft stehen Stunden- und Minutenzeiger in ${HH} Stunden ${word}?`, [...new Set([HH, level === 3 ? 4 * HH : 2 * HH, cnt, HH / 2])].sort((a, b) => a - b).map((v) => `${v}-mal`), [...new Set([HH, level === 3 ? 4 * HH : 2 * HH, cnt, HH / 2])].sort((a, b) => a - b).indexOf(cnt), [clockPic]);
  return { steps: [first, speedStep, timeStep, countStep] };
}

// ===========================================================================

export const knobelK10PeriodischBlocks: BlockDef[] = [
  block("knobel-per-riesenrad", riesenrad),
  block("knobel-per-hafen", hafen),
  block("knobel-per-loesungen", loesungen),
  block("knobel-per-zeiger", zeiger),
];
