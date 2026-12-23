// Klasse 6 · Kapitel 3 · Abschnitt „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Kreis und Winkel.
// Siehe docs/plan-knobeln/KLASSE-5-6.md. Offene Antworten werden über Bedingungen geprüft (accept, distinct), Zirkelaufgaben
// über Kreise und Schnittpunkte (onCircles). Begründungen sind eine Auswahl mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, FigureItem, Inline, GridPointGap, Level, Mistake, Pt, Rng, Step } from "../types";
import { choiceM, num } from "./util-f7-k3b";
import { coin, type Draft, fmt, mk as mk0, NAMES7, pick, randInt, retry, shuffle, step as step0, text } from "./util-f7-k3a";
import { angGap, circle, figure, polar, pt, r3, seg } from "./util-f6-k3";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });
const ALL: Level[] = [1, 2, 3];

/** Fehlerhinweis mit eigenem „So kommst du weiter“ (sonst setzt die App einen allgemeinen Satz ein) */
const mk = (value: number, message: string, next = "Rechne noch einmal mit den Zahlen der Aufgabe und vergleiche mit deinem Wert."): Mistake => ({ ...mk0(value, message), next });
/** Auswahlfelder: jede falsche Option bekommt ein „So kommst du weiter“ */
function nextFor(c: unknown, next: string): unknown {
  if (Array.isArray(c)) return c.map((x) => nextFor(x, next));
  if (!c || typeof c !== "object") return c;
  const o = c as Record<string, unknown>;
  if ((o.t === "choice" || o.gap === "select") && Array.isArray(o.mistakes)) {
    return { ...o, mistakes: (o.mistakes as Record<string, unknown>[]).map((m) => ({ ...m, next: m.next ?? next })) };
  }
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(o)) out[key] = nextFor(value, next);
  return out;
}
/** Vermutung ohne Wertung: jede Wahl zählt. `richtig` ist die zutreffende Antwort, sie steht bei „Lösung zeigen“ und im Lösungsweg. */
const guess = (question: string, options: string[], richtig: number, content: Content[] = []): Step => ({
  instruction: `Vermute zuerst: ${question}`,
  content: [...content, { t: "choice", options, answer: [richtig], free: true }],
  hint: "Hier gibt es kein Falsch. Wähle, was du vermutest.",
  explanation: "Eine Vermutung zählt nie als Fehler. Gleich prüfst du sie.",
});
const step = (instruction: string, content: Content[], hint: string, explanation: string, next = "Prüfe die Aussagen eine nach der anderen an den Zahlen der Aufgabe."): Step => {
  const st = step0(instruction, content, hint, explanation);
  return { ...st, content: nextFor(st.content, next) as Content[] };
};

/** Winkelgröße in Grad, Dezimalzahl nur wenn nötig */
const deg = (x: number) => `${fmt(x)}°`;
/** Winkel-Lücke (Grad), Komma-Taste nur bei nicht ganzzahliger Lösung */
function aGap(answer: number, wrong: [number, string][] = []) {
  const seen = new Set<number>([answer]);
  const gap = angGap(answer, wrong.filter(([v]) => (seen.has(v) ? false : (seen.add(v), true))).map(([v, m]) => mk(v, m)));
  if (!Number.isInteger(answer)) gap.decimal = true;
  return gap;
}

// ===========================================================================
// knobel-uhrzeiger: Der Winkel zwischen den Uhrzeigern

const hourAngle = (h: number, m: number) => 30 * (h % 12) + m / 2;
function between(h: number, m: number): number {
  const d = Math.abs(hourAngle(h, m) - 6 * m) % 360;
  return d > 180 ? 360 - d : d;
}
const clockText = (h: number, m: number) => `${h}:${String(m).padStart(2, "0")} Uhr`;

const HOUR_HINT = "Der Stundenzeiger steht nicht still. Wo ist er in den Minuten hingewandert?";

function uhrzeiger(level: Level, rng: Rng): Draft {
  const who = pick(rng, NAMES7);
  const clock = (h: number, m: number): Content => ({ t: "clock", h: h % 12 || 12, m });
  const angleGap = (h: number, m: number) => {
    const ang = between(h, m);
    const naive = Math.min(Math.abs(30 * (h % 12) - 6 * m), 360 - Math.abs(30 * (h % 12) - 6 * m));
    return aGap(ang, [[naive, `So wäre es, wenn der Stundenzeiger genau auf der ${h % 12 || 12} stehen würde. ${HOUR_HINT}`], [360 - ang, "Das ist der größere Winkel. Gesucht ist der kleinere."]]);
  };
  const explain = (h: number, m: number) => `Der Stundenzeiger steht bei ${deg(hourAngle(h, m))}, denn er wandert in ${m} Minuten um ${deg(m / 2)} weiter.; Der Minutenzeiger steht bei ${deg(6 * m)}.; Der Unterschied ist ${deg(between(h, m))}.`;
  if (level === 1) {
    const h = pick(rng, [1, 2, 3, 4, 5, 7, 8, 9, 10, 11]);
    const claim = Math.abs(30 * h - 180);
    return {
      steps: [
        guess(`${who} sagt: „Um ${clockText(h, 30)} stehen die Zeiger im Winkel von ${deg(claim)}.“ Stimmt das?`, ["Ja, das stimmt", "Nein, der Winkel ist anders"], 1, [clock(h, 30)]),
        { ...step("Prüfe nach: Wie groß ist der Winkel wirklich?", [clock(h, 30), text("Der kleinere Winkel zwischen den Zeigern ist ", angleGap(h, 30), ".")],
          "Wo steht der Stundenzeiger nach einer halben Stunde? Schau genau auf die Uhr.", explain(h, 30)),
          hintRetry: "In einer Stunde wandert der Stundenzeiger 30°. Wie viel ist das in 30 Minuten?" },
      ],
    };
  }
  if (level === 2) {
    const m = pick(rng, [10, 15, 20, 40, 45, 50]);
    const h = retry(() => {
      const v = randInt(rng, 1, 11);
      const a = between(v, m), b = between(v + 1, m);
      return a > 0 && a < 180 && b > 0 && b < 180 && a !== 90 ? v : null;
    });
    return {
      intro: [text(`${who} schaut um ${clockText(h, m)} auf die Uhr.`)],
      steps: [
        guess("Ist der Winkel zwischen den Zeigern kleiner oder größer als ein rechter Winkel?", ["Kleiner als 90°", "Größer als 90°"], between(h, m) < 90 ? 0 : 1, [clock(h, m)]),
        { ...step("Wie groß ist der kleinere Winkel zwischen den Zeigern?", [clock(h, m), text("Der Winkel ist ", angleGap(h, m), ".")],
          "Miss beide Zeiger von der 12 aus. Wie weit ist jeder gewandert?", explain(h, m)),
          hintRetry: "Der Minutenzeiger dreht 6° je Minute, der Stundenzeiger 30° je Stunde und dazu 1° in 2 Minuten." },
        { ...step(`Und genau eine Stunde später, um ${clockText(h + 1, m)}?`, [text("Dann ist der Winkel ", angleGap(h + 1, m), ".")],
          "Welcher Zeiger steht wie vorher, welcher ist weitergewandert?",
          `Der Minutenzeiger steht wieder gleich, der Stundenzeiger ist 30° weiter.; Der Winkel ist jetzt ${deg(between(h + 1, m))}.`),
          hintRetry: "Nur der Stundenzeiger ist anders. Um wie viel Grad?" },
      ],
    };
  }
  const h = randInt(rng, 1, 10);
  const lo = Math.floor((60 * h) / 11);
  const exact = 5 * h;
  return {
    intro: [text(`${who} beobachtet die Uhr ab ${clockText(h, 0)}. Irgendwann zwischen ${h} und ${h + 1} Uhr liegen die Zeiger genau übereinander.`)],
    steps: [
      guess(`Passiert das genau um ${clockText(h, exact)}, wenn der Minutenzeiger auf der ${h} steht?`, ["Ja, genau dann", "Etwas früher", "Etwas später"], 2, [clock(h, 0)]),
      { ...step("Zwischen welchen beiden vollen Minuten liegen die Zeiger übereinander?",
        [text("Zwischen ", num(lo, { width: 2, mistakes: [mk(exact, HOUR_HINT)] }), " und ", num(lo + 1, { width: 2, mistakes: [mk(exact + 1, HOUR_HINT)] }), ` Minuten nach ${h} Uhr.`)],
        `Wie viel Grad Vorsprung hat der Stundenzeiger um ${h} Uhr? Wie viel holt der Minutenzeiger in einer Minute auf?`,
        `Um ${h} Uhr hat der Stundenzeiger ${deg(30 * h)} Vorsprung.; Der Minutenzeiger holt je Minute 6° − 0,5° = 5,5° auf.; Nach ${lo} Minuten fehlen noch ${deg(30 * h - 5.5 * lo)}, nach ${lo + 1} Minuten ist er vorbei.`),
        hintRetry: `Schau bei ${lo > exact ? exact + 1 : exact} Minuten nach: Wo stehen beide Zeiger dann? Wie groß ist die Lücke noch?` },
    ],
  };
}

// ===========================================================================
// knobel-winkelfaecher: Gleiche Winkel um einen Punkt


function winkelfaecher(level: Level, rng: Rng): Draft {
  if (level === 1) return zirkelBlume(rng);
  if (level === 3) return ganzeWinkel(rng);
  const n = pick(rng, [4, 5, 6, 8, 9, 10, 12, 15, 18, 20]);
  const alpha = 360 / n;
  const beta = (180 - alpha) / 2;
  const M: Pt = [7, 7];
  const R = 5;
  const V = (i: number): Pt => polar(M, R, 90 + i * alpha);
  const items: FigureItem[] = [
    circle(M, R, { dashed: true, color: "muted" }),
    seg(M, V(0)), seg(M, V(1)), seg(V(0), V(1)),
    { k: "angle", at: [r3(M[0]), r3(M[1])], a: [r3(V(0)[0]), r3(V(0)[1])], b: [r3(V(1)[0]), r3(V(1)[1])], label: "α", r: 1.6 },
    { k: "angle", at: [r3(V(0)[0]), r3(V(0)[1])], a: [r3(M[0]), r3(M[1])], b: [r3(V(1)[0]), r3(V(1)[1])], label: "β", r: 1.2 },
    pt(M, "M"), pt(V(0)), pt(V(1)),
  ];
  for (let i = 2; i < n; i++) items.push(pt(V(i)));
  const figure: Content = { t: "figure", width: 14, height: 14, items } as Content;
  // Grenze für β: ab welcher Eckenzahl wird sie überschritten?
  const bound = pick(rng, [70, 75, 78, 80, 81, 82, 84, 85, 86, 87, 88]);
  const least = Math.floor(180 / (90 - bound)) + 1;
  const why = choiceM(rng,
    "α ist immer größer als 0°. Für beide Winkel β bleibt deshalb weniger als 180°.",
    [
      "Ab 360 Ecken ist α gleich 0°. Dann ist β genau 90°.",
      "β hängt nicht von der Eckenzahl ab und bleibt immer gleich.",
      "Ein Dreieck kann an keiner Ecke mehr als 60° haben.",
    ], (o) => o.startsWith("Ab 360") ? "Berechne α bei 360 Ecken. Kommt wirklich 0° heraus?"
      : o.startsWith("β hängt") ? "Vergleiche β bei deinem Vieleck mit β bei einem Quadrat." : "Denke an ein Dreieck mit einem rechten Winkel.", 4);
  return {
    intro: [text(`${pick(rng, ["Ein regelmäßiges Vieleck", "Ein Schmuckstück", "Ein Fensterrahmen"])} mit ${n} Ecken liegt in einem Kreis. Die Ecken sind mit dem Mittelpunkt M verbunden. Es entstehen ${n} gleiche gleichschenklige Dreiecke.`)],
    steps: [
      guess("Kann der Winkel β an der Ecke eines Dreiecks 90° oder mehr werden, wenn es genug Ecken sind?", ["Ja, bei sehr vielen Ecken", "Nein, er bleibt immer unter 90°"], 1),
      { ...step("Berechne die Winkel eines dieser Dreiecke.", [figure,
        text("Der Winkel α am Mittelpunkt ist ", aGap(alpha, [[180 / n, "Alle Winkel um M ergeben einen Vollwinkel. Der ist größer als 180°."]]), "."),
        text("Der Winkel β an einer Ecke ist ", aGap(beta, [[180 - alpha, "Das sind beide Winkel an der Seite zusammen. Wie viele gleiche Winkel sind es?"], [alpha / 2, "Prüfe die Winkelsumme im Dreieck. Wie viel Grad bleiben für die beiden Winkel β?"]]), ".")],
      `Die ${n} Winkel am Mittelpunkt füllen den Vollwinkel. Das Dreieck ist gleichschenklig, die Winkelsumme ist 180°.`,
      `α = 360° : ${n} = ${deg(alpha)}.; β = (180° − ${deg(alpha)}) : 2 = ${deg(beta)}.`),
        hintRetry: `Die Winkelsumme im Dreieck ist 180°. Davon geht der Winkel α ab. Wie teilen sich die beiden gleichen Winkel den Rest?` },
      { ...step(`Wie viele Ecken braucht ein regelmäßiges Vieleck mindestens, damit β größer als ${deg(bound)} ist?`,
        [text("Mindestens ", num(least, { width: 3, mistakes: Number.isInteger(180 / (90 - bound)) ? [mk(180 / (90 - bound), `Rechne β für diese Eckenzahl aus. Ist es schon größer als ${deg(bound)}?`)] : [] }), " Ecken.")],
        `Wie groß ist α, wenn β genau ${deg(bound)} ist? Muss α für ein größeres β größer oder kleiner sein?`,
        `Bei β = ${deg(bound)} ist α = 180° − 2 · ${deg(bound)} = ${deg(180 - 2 * bound)}.; Für ein größeres β muss α kleiner sein, also braucht man mehr Ecken.; 360° : ${deg(180 - 2 * bound)} = ${fmt(Number((360 / (180 - 2 * bound)).toFixed(2)))}, also mindestens ${least} Ecken.`),
        hintRetry: "Rechne zuerst den Grenzfall aus. Prüfe dann die Eckenzahl daneben." },
      step("Warum wird β nie 90° groß, egal wie viele Ecken es sind?", [why],
        "Was bleibt von der Winkelsumme für die beiden Winkel β übrig?",
        "β + β = 180° − α. Weil α größer als 0° ist, ist das weniger als 180°.; Jeder Winkel β ist also kleiner als 90°."),
    ],
  };
}

/** Stufe 1: Wie oft passt der Radius auf den Kreis? Erst vermuten, dann mit dem Zirkel abtragen. */
function zirkelBlume(rng: Rng): Draft {
  const who = pick(rng, NAMES7);
  const thing = pick(rng, ["eine Blume", "einen Stern", "ein Fensterbild", "ein Muster für den Schulhof", "ein Logo"]);
  const R = randInt(rng, 4, 6);
  const dir = pick(rng, [0, 90, 180, 270]);
  const M: Pt = [7, 7];
  const at = (k: number): Pt => { const p = polar(M, R, dir + 60 * k); return [r3(p[0]), r3(p[1])]; };
  const A = at(0);
  const draw: Content = {
    t: "figure", width: 14, height: 14, grid: true,
    items: [seg(M, A), pt(M, "M"), pt(A, "A")],
    compass: [{ gap: "circle", center: M, r: R, label: "Kreis um M" }, { gap: "circle", center: A, r: R, label: "Kreis um A" }],
    place: [{ gap: "gridpoint", label: "B", answer: at(1), accept: [at(-1)], tolerance: 0.3, onCircles: [0, 1] }],
  };
  const flower = figure([circle(M, R), ...[0, 1, 2, 3, 4, 5].map((k) => seg(at(k), at(k + 1), { ticks: 1 })), ...[0, 1, 2, 3, 4, 5].map((k) => pt(at(k)))]);
  return {
    intro: [text(`${who} zeichnet ${thing}: Der Zirkel bleibt auf dem Radius des Kreises eingestellt. Damit wird der Radius immer wieder auf der Kreislinie abgetragen.`)],
    steps: [
      guess("Wie oft passt der Radius als Strecke von Punkt zu Punkt rund um den Kreis?", ["Genau fünfmal", "Genau sechsmal", "Ein bisschen mehr als sechsmal", "Siebenmal"], 1),
      { ...step("Trage selbst ab: Zeichne um M den Kreis durch A und um A den Kreis durch M. Setze B auf einen Schnittpunkt.", [draw],
        "Stich den Zirkel zuerst in M ein und ziehe ihn bis A auf. Dann andersherum.",
        "Beide Kreise haben den Radius MA.; Sie schneiden sich in zwei Punkten. Beide passen für B."),
        hintRetry: "Beide Kreise sind gleich groß. Ihr Radius ist so lang wie die Strecke MA." },
      { ...step("Trage weiter ab. Nach wie vielen Schritten bist du wieder genau bei A? Wie groß ist der Winkel AMB?",
        [text("Nach ", num(6, { width: 1 }), " Schritten."), text("Der Winkel AMB ist ", aGap(60, [[90, "Verbinde M, A und B. Wie lang sind die drei Seiten?"], [72, "So wäre es bei fünf Schritten. Wie lang sind die Seiten im Dreieck MAB?"]]), " groß.")],
        "Wie lang sind die Seiten MA, MB und AB? Was für ein Dreieck ist das?",
        "MA, MB und AB sind alle so lang wie der Radius.; Das Dreieck ist gleichseitig, jeder Winkel ist 60°.; 360° : 60° = 6, der Kreis geht genau auf."),
        hintRetry: "Alle drei Seiten von MAB sind gleich lang. Die Winkelsumme ist 180°.", },
      step("So sieht das fertige Muster aus. Warum geht es genau auf?", [flower, choiceM(rng,
        "Sechs gleichseitige Dreiecke füllen um M genau 360°.",
        ["Der Kreisumfang ist genau sechsmal so lang wie der Radius.", "Jeder Zirkel ist so gebaut, dass er sechs Schritte macht.", "Es geht nicht ganz genau auf, nur fast, weil man ungenau zeichnet."],
        (o) => o.startsWith("Der Kreisumfang") ? "Vergleiche den Bogen zwischen A und B mit der geraden Strecke AB. Was ist länger?" : o.startsWith("Jeder Zirkel") ? "Die Zahl kommt aus der Form des Dreiecks, nicht aus dem Werkzeug." : "Rechne mit dem Winkel 60° nach, wie oft er in 360° passt.", 4)],
        "Welche Winkel liegen rund um den Mittelpunkt?",
        "Jedes Dreieck hat bei M den Winkel 60°.; 6 · 60° = 360°."),
    ],
  };
}

const RANGES: [number, number][] = [[7, 20], [9, 24], [11, 36], [13, 30], [16, 45], [21, 60], [25, 72], [35, 90], [44, 120]];

/** Stufe 3: Bei welchen regelmäßigen Vielecken ist der Mittelpunktswinkel ganzzahlig? */
function ganzeWinkel(rng: Rng): Draft {
  const who = pick(rng, NAMES7);
  const [lo, hi] = pick(rng, RANGES);
  const bad = pick(rng, [7, 11, 13]);
  const good = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((n) => 360 % n === 0);
  const sampleGood = shuffle(rng, good).slice(0, 3);
  const member = good.map((n) => `x = ${n}`).join(" or ");
  // Schlussfrage: alle Vielecke oberhalb einer Grenze, am leichtesten über den Winkel zu zählen
  const limit = pick(rng, [12, 15, 20, 24, 30, 36, 40]);
  const big = Array.from({ length: 360 - limit }, (_, i) => limit + 1 + i).filter((n) => 360 % n === 0);
  const total = big.length;
  return {
    intro: [text(`${who} zeichnet regelmäßige Vielecke in einen Kreis. Dafür werden um den Mittelpunkt gleiche Winkel abgetragen. Das Geodreieck zeigt nur ganze Grad.`)],
    steps: [
      guess(`Kann ${who} so auch ein regelmäßiges ${bad}-Eck genau zeichnen?`, ["Ja", "Nein"], 1),
      { ...step(`Nenne drei regelmäßige Vielecke mit ${lo} bis ${hi} Ecken, deren Winkel am Mittelpunkt eine ganze Gradzahl ist.`,
        [text("Eckenzahlen ", ...sampleGood.flatMap((n, i): Inline[] => [...(i ? [", "] : []), num(n, { width: 3, accept: member, distinct: "ecken", acceptMessage: `Diese Eckenzahl passt nicht: Sie muss zwischen ${lo} und ${hi} liegen und 360° ohne Rest teilen.` })]))],
        "Wie berechnet man den Winkel am Mittelpunkt aus der Eckenzahl?",
        `Der Winkel ist 360° : Eckenzahl.; Von ${lo} bis ${hi} gehen zum Beispiel ${sampleGood.map((n) => `${n} (${deg(360 / n)})`).join(", ")}.; Beim ${bad}-Eck bleibt beim Teilen ein Rest.`),
        hintRetry: "Suche Zahlen, durch die 360 ohne Rest teilbar ist." },
      { ...step(`Wie viele solche Vielecke haben mehr als ${limit} Ecken? Auch sehr große zählen mit.`,
        [text("Es sind ", num(total, { width: 3, mistakes: [
          mk(total - 1, "Eines fehlt noch. Ist auch der kleinste mögliche Winkel dabei?"),
          ...(360 % limit === 0 ? [mk(total + 1, `Das ${limit}-Eck hat nicht mehr als ${limit} Ecken.`)] : [mk(total + 1, "Prüfe jeden Winkel: Ergibt er wirklich eine passende Eckenzahl?")]),
        ] }), " Vielecke.")],
        `Viele Ecken bedeuten einen kleinen Winkel. Welche ganzen Gradzahlen kommen für mehr als ${limit} Ecken in Frage?`,
        `Der Winkel muss kleiner als 360° : ${limit} = ${deg(360 / limit)} sein und 360° ohne Rest teilen.; Das geht mit ${big.map((n) => 360 / n).reverse().map((v) => deg(v)).join(", ")}.; Also sind es ${total} Vielecke.`),
        hintRetry: "Zähle nicht die Eckenzahlen, sondern die Winkel. Beginne bei 1°." },
    ],
  };
}

// ===========================================================================
// knobel-beruehrende-kreise: Kreise, die sich berühren

/** Zeichnung mit gleichmäßigem Rand um alle Kreise (Kästchen ganzzahlig verschoben) */
function fit(items: FigureItem[], margin = 1): { items: FigureItem[]; width: number; height: number } {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const it of items) {
    if (it.k === "circle") { x0 = Math.min(x0, it.center[0] - it.r); y0 = Math.min(y0, it.center[1] - it.r); x1 = Math.max(x1, it.center[0] + it.r); y1 = Math.max(y1, it.center[1] + it.r); }
  }
  const dx = Math.round(margin - x0), dy = Math.round(margin - y0);
  const move = (p: Pt): Pt => [r3(p[0] + dx), r3(p[1] + dy)];
  const out = items.map((it): FigureItem => {
    if (it.k === "circle") return { ...it, center: move(it.center) };
    if (it.k === "segment") return { ...it, from: move(it.from), to: move(it.to) };
    if (it.k === "point") return { ...it, at: move(it.at) };
    return it;
  });
  return { items: out, width: Math.ceil(x1 + dx + margin), height: Math.ceil(y1 + dy + margin) };
}

/** Kreise mit gezeichneten Radien an den Ecken (nicht maßstäblich), Mittelpunkte A, B, C, D verbunden */
function chainFigure(centers: Pt[], radii: number[]): Content {
  const names = ["A", "B", "C", "D"];
  const items: FigureItem[] = [];
  centers.forEach((c, i) => items.push(circle(c, radii[i])));
  centers.forEach((c, i) => items.push(seg(c, centers[(i + 1) % centers.length], { dashed: true }), pt(c, names[i])));
  const f = fit(items);
  return { t: "figure", width: f.width, height: f.height, items: f.items };
}
function triangleFigure(ra: number, rb: number, rc: number): Content {
  const ab = ra + rb, bc = rb + rc, ca = rc + ra;
  const cx = (ca ** 2 - bc ** 2 + ab ** 2) / (2 * ab);
  return chainFigure([[0, 0], [ab, 0], [cx, -Math.sqrt(Math.max(ca ** 2 - cx ** 2, 0))]], [ra, rb, rc]);
}

const WHEELS = [
  { many: "Zahnräder", of: "des Zahnrads" },
  { many: "runde Beete", of: "des Beets" },
  { many: "Münzen", of: "der Münze" },
  { many: "Teiche", of: "des Teichs" },
];

function beruehrendeKreise(level: Level, rng: Rng): Draft {
  const thing = pick(rng, WHEELS);
  const radius = (name: string, v: number, wrong: [number, string][] = []) => text(`Der Radius um ${name} ist `, num(v, { width: 2, unit: "cm", mistakes: wrong.filter(([x]) => x !== v).map(([x, m]) => mk(x, m)) }), ".");
  if (level === 1) {
    const [ra, rb, rc] = retry(() => {
      const l = [randInt(rng, 1, 7), randInt(rng, 1, 7), randInt(rng, 1, 7)];
      return new Set(l).size === 3 ? l : null;
    });
    const AB = ra + rb, BC = rb + rc, CA = rc + ra;
    return {
      intro: [text(`Drei ${thing.many} berühren sich paarweise von außen. Die Mittelpunkte A, B und C liegen ${AB} cm (A und B), ${BC} cm (B und C) und ${CA} cm (C und A) voneinander entfernt. Die Skizze ist nicht maßstäblich.`)],
      steps: [
        guess("Um welchen Mittelpunkt liegt der größte Kreis?", ["Um A", "Um B", "Um C"], [ra, rb, rc].indexOf(Math.max(ra, rb, rc))),
        { ...step("Wie groß sind die drei Radien?",
          [triangleFigure(2.4, 1.6, 2), radius("A", ra, [[AB / 2, "Die Radien sind verschieden groß. Man darf eine Seite nicht einfach halbieren."]]), radius("B", rb), radius("C", rc)],
          "Woraus besteht die Strecke AB? Vergleiche sie mit CA.",
          `Jede Seite ist die Summe zweier Radien.; Alle drei Seiten zusammen sind ${AB + BC + CA} cm, darin steckt jeder Radius zweimal.; Alle Radien zusammen sind ${ra + rb + rc} cm.; Zieht man eine Seite ab, bleibt der dritte Radius.`),
          hintRetry: "Probiere für den Radius um A eine Zahl. Dann folgen die anderen aus AB und CA. Passt BC?" },
      ],
    };
  }
  if (level === 2) {
    const r = retry(() => {
      const r = [randInt(rng, 1, 6), randInt(rng, 1, 6), randInt(rng, 1, 6), randInt(rng, 1, 6)];
      return new Set(r).size >= 3 && r[0] !== r[2] ? r : null;
    });
    const [ra, rb, rc, rd] = r;
    const AB = ra + rb, BC = rb + rc, CD = rc + rd, DA = rd + ra;
    return {
      intro: [text(`Vier ${thing.many} bilden einen Ring: Jeder Kreis berührt seine beiden Nachbarn von außen. Es ist AB = ${AB} cm, BC = ${BC} cm und CD = ${CD} cm.`)],
      steps: [
        guess("Kann man DA berechnen, ohne die Radien zu kennen?", ["Nein, dafür braucht man die Radien", "Ja, das geht"], 1),
        { ...step("Wie lang ist DA?", [chainFigure([[0, 0], [3.4, 0], [3.4, 3.4], [0, 3.4]], [2, 1.4, 2, 1.4]), text("DA ist ", num(DA, { width: 2, unit: "cm", mistakes: [mk(AB + BC + CD, "Das sind die anderen drei Strecken zusammen. Darin stecken Radien, die zu DA nicht gehören.")] }), " lang.")],
          "Schreibe jede Strecke als Summe zweier Radien. Welche Strecken enthalten zusammen alle vier Radien?",
          `AB + CD enthält jeden Radius genau einmal. BC + DA auch.; Also ist AB + CD = BC + DA.; DA = ${AB} cm + ${CD} cm − ${BC} cm = ${DA} cm.`),
          hintRetry: "Wähle für den Radius um A selbst eine Zahl und rechne die anderen Radien aus. Was kommt für DA heraus?" },
        { ...step(`Angenommen, der Radius um A ist ${ra} cm. Wie groß sind die anderen Radien?`, [radius("B", rb), radius("C", rc), radius("D", rd)],
          "Beginne mit der Strecke AB.",
          `rB = ${AB} cm − ${ra} cm = ${rb} cm.; rC = ${BC} cm − ${rb} cm = ${rc} cm.; rD = ${CD} cm − ${rc} cm = ${rd} cm.`),
          hintRetry: "Ziehe von jeder Strecke den schon bekannten Radius ab." },
      ],
    };
  }
  const [ra, rb, rc] = retry(() => {
    const l = [randInt(rng, 2, 9), randInt(rng, 2, 9), randInt(rng, 2, 9)];
    return new Set(l).size === 3 ? l : null;
  });
  const AB = ra + rb, BC = rb + rc, U = 2 * (ra + rb + rc);
  return {
    intro: [text(`Drei ${thing.many} berühren sich paarweise von außen. Das Dreieck der Mittelpunkte ABC hat den Umfang ${U} cm. Die Seite AB ist ${AB} cm lang.`)],
    steps: [
      guess(`Reicht das, um den Radius ${thing.of} um C zu finden?`, ["Nein, es fehlen Angaben", "Ja, das reicht"], 1),
      { ...step("Wie groß ist der Radius um C?", [triangleFigure(2.4, 1.6, 2), radius("C", rc, [[U - AB, "Das sind die beiden anderen Seiten zusammen. Darin stecken auch Radien um A und B."], [(U - AB) / 2, "Die beiden anderen Seiten sind nicht gleich lang."]])],
        "Wie oft steckt jeder Radius im Umfang? Was steckt in AB?",
        `Im Umfang steckt jeder Radius zweimal, also sind alle drei zusammen ${U / 2} cm.; AB enthält die Radien um A und B.; rC = ${U / 2} cm − ${AB} cm = ${rc} cm.`),
        hintRetry: "Wie lang sind alle drei Radien zusammen? Halbiere dafür den Umfang." },
      { ...step(`Außerdem ist BC = ${BC} cm. Wie groß sind die Radien um A und B?`, [radius("A", ra), radius("B", rb)],
        "Welcher Radius fehlt in BC?",
        `rA = ${U / 2} cm − ${BC} cm = ${ra} cm.; rB = ${AB} cm − ${ra} cm = ${rb} cm.`),
        hintRetry: "BC enthält die Radien um B und C. Alle drei zusammen kennst du." },
    ],
  };
}

// ===========================================================================
// knobel-schatzsuche: Schatzsuche mit dem Zirkel

const PLACES = [["der Eiche", "dem Brunnen"], ["dem Turm", "der Brücke"], ["dem Leuchtturm", "dem Hafen"], ["der Hütte", "dem Findling"], ["dem Spielplatz", "dem Teich"], ["der Mühle", "der Kirche"]];

interface Hunt { A: Pt; B: Pt; r1: number; r2: number }

/** Schnittpunkte zweier Kreise (null, wenn es nicht genau zwei gibt) */
function crossings(h: Hunt): [Pt, Pt] | null {
  const dx = h.B[0] - h.A[0], dy = h.B[1] - h.A[1];
  const d = Math.hypot(dx, dy);
  const a = (h.r1 ** 2 - h.r2 ** 2 + d ** 2) / (2 * d);
  const hh2 = h.r1 ** 2 - a ** 2;
  if (hh2 <= 1e-9) return null;
  const hh = Math.sqrt(hh2);
  const mx = h.A[0] + (a * dx) / d, my = h.A[1] + (a * dy) / d;
  return [[mx + (hh * dy) / d, my - (hh * dx) / d], [mx - (hh * dy) / d, my + (hh * dx) / d]];
}

/** Zeichnung: Rahmen um beide Kreise, alles ganzzahlig verschoben */
function huntFigure(h: Hunt, ask: "one" | "two", labels: [string, string]): { content: Content; answers: [Pt, Pt] } {
  const items0: FigureItem[] = [circle(h.A, h.r1), circle(h.B, h.r2)];
  const f = fit(items0, 1);
  const dx = Math.round(1 - Math.min(h.A[0] - h.r1, h.B[0] - h.r2)), dy = Math.round(1 - Math.min(h.A[1] - h.r1, h.B[1] - h.r2));
  void f;
  const mv = (p: Pt): Pt => [r3(p[0] + dx), r3(p[1] + dy)];
  const A = mv(h.A), B = mv(h.B);
  const cr = crossings(h)!;
  const answers: [Pt, Pt] = [mv(cr[0]), mv(cr[1])];
  const width = Math.ceil(Math.max(h.A[0] + h.r1, h.B[0] + h.r2) + dx + 1);
  const height = Math.ceil(Math.max(h.A[1] + h.r1, h.B[1] + h.r2) + dy + 1);
  const place: GridPointGap[] = [{ gap: "gridpoint", label: "S", answer: answers[0], accept: [answers[1]], tolerance: 0.3, onCircles: [0, 1] }];
  if (ask === "two") {
    place[0] = { gap: "gridpoint", label: "S₁", answer: answers[0], accept: [answers[1]], tolerance: 0.3, onCircles: [0, 1], distinctFrom: [1] };
    place.push({ gap: "gridpoint", label: "S₂", answer: answers[1], accept: [answers[0]], tolerance: 0.3, onCircles: [0, 1], distinctFrom: [0] });
  }
  const content = {
    t: "figure", width, height, grid: true,
    items: [seg(A, B, { dashed: true }), pt(A, labels[0]), pt(B, labels[1])],
    compass: [
      { gap: "circle", center: A, r: h.r1, label: `Kreis um ${labels[0]}` },
      { gap: "circle", center: B, r: h.r2, label: `Kreis um ${labels[1]}` },
    ],
    place,
  } as Content;
  return { content, answers };
}

const vonOf = (p: string) => (p.startsWith("dem ") ? `vom ${p.slice(4)}` : `von ${p}`);
const cmText = (k: number) => `${fmt(k / 2)} cm`;

function schatzsuche(level: Level, rng: Rng): Draft {
  const [p1, p2] = pick(rng, PLACES);
  const labels: [string, string] = ["A", "B"];
  if (level === 1) {
    const { r1, r2, z } = retry(() => {
      const r1 = randInt(rng, 2, 6), r2 = randInt(rng, 2, 6), z = randInt(rng, 4, 8);
      return r1 !== r2 && r1 + r2 >= z + 1.5 && Math.abs(r1 - r2) <= z - 1.5 ? { r1, r2, z } : null;
    });
    const vertical = coin(rng);
    const h: Hunt = { A: [0, 0], B: vertical ? [0, z] : [z, 0], r1, r2 };
    const { content } = huntFigure(h, "two", labels);
    const sum = r1 + r2, diff = Math.abs(r1 - r2);
    return {
      intro: [text(`Ein Schatz liegt ${r1} Kästchen ${vonOf(p1)} (A) entfernt und ${r2} Kästchen ${vonOf(p2)} (B). A und B sind ${z} Kästchen voneinander entfernt.`)],
      steps: [
        guess("An wie vielen Stellen kann der Schatz liegen?", ["An keiner", "An genau einer", "An genau zwei", "An unzählig vielen"], 2),
        { ...step("Zeichne die beiden Kreise und setze alle möglichen Schatzorte (S₁ und S₂).", [content],
          `Alle Punkte im Abstand von ${r1} Kästchen von A liegen auf einem Kreis. Welchen Radius hat der Kreis um B?`,
          `Der Schatz liegt auf dem Kreis um A mit Radius ${r1} und auf dem Kreis um B mit Radius ${r2}.; Beide Kreise schneiden sich in zwei Punkten. Jeder davon ist richtig.`),
          hintRetry: "Stich den Zirkel in A ein und stelle den Radius ein. Zeichne dann den Kreis um B. Wo schneiden sie sich?" },
        { ...step("Verschiebe B in Gedanken. Wie weit muss B von A entfernt sein, damit es nur noch einen Schatzort gibt?",
          [text("Der Abstand ist dann ", num(sum, { width: 2, accept: `x = ${sum} or x = ${diff}`, acceptMessage: "Bei diesem Abstand berühren sich die Kreise nicht in genau einem Punkt." }), " Kästchen.")],
          "Schiebe B weiter weg. Wann berühren sich die beiden Kreise nur noch?",
          `Berühren sich die Kreise von außen, ist der Abstand ${r1} + ${r2} = ${sum} Kästchen.; Berührt einer den anderen von innen, sind es ${Math.max(r1, r2)} − ${Math.min(r1, r2)} = ${diff} Kästchen.`),
          hintRetry: "Vergleiche den Abstand mit den beiden Radien. Wie liegen zwei Kreise, die sich nur in einem Punkt treffen?" },
      ],
    };
  }
  if (level === 2) {
    const { h, S, T, C, k } = retry(() => {
      const [ddx, ddy] = pick(rng, [[6, 0], [0, 6], [7, 0], [0, 7], [8, 0], [3, 4], [4, 3], [5, 0]]);
      const r1 = randInt(rng, 3, 6), r2 = randInt(rng, 3, 6);
      const d = Math.hypot(ddx, ddy);
      if (r1 + r2 < d + 1.5 || Math.abs(r1 - r2) > d - 1.5) return null;
      const h: Hunt = { A: [0, 0], B: [ddx, ddy], r1, r2 };
      const cr = crossings(h)!;
      const side = coin(rng) ? 0 : 1;
      const S = cr[side], T = cr[1 - side];
      const C: Pt = [Math.round(S[0]) + randInt(rng, -3, 3), Math.round(S[1]) + randInt(rng, -3, 3)];
      const near = Math.hypot(C[0] - S[0], C[1] - S[1]), far = Math.hypot(C[0] - T[0], C[1] - T[1]);
      const k = randInt(rng, 2, 4);
      if (near > k - 0.6 || far < k + 0.8) return null;
      if (Math.hypot(C[0], C[1]) < 1.5 || Math.hypot(C[0] - ddx, C[1] - ddy) < 1.5) return null;
      return { h, S, T, C, k };
    });
    // Ausschnitt um alle drei Kreise
    const all: [Pt, number][] = [[h.A, h.r1], [h.B, h.r2], [C, k]];
    const dx = Math.round(1 - Math.min(...all.map(([p, r]) => p[0] - r))), dy = Math.round(1 - Math.min(...all.map(([p, r]) => p[1] - r)));
    const mv = (p: Pt): Pt => [r3(p[0] + dx), r3(p[1] + dy)];
    const content = {
      t: "figure", grid: true,
      width: Math.ceil(Math.max(...all.map(([p, r]) => p[0] + r)) + dx + 1),
      height: Math.ceil(Math.max(...all.map(([p, r]) => p[1] + r)) + dy + 1),
      items: [seg(mv(h.A), mv(h.B), { dashed: true }), pt(mv(h.A), "A"), pt(mv(h.B), "B"), pt(mv(C), "C")],
      compass: [
        { gap: "circle", center: mv(h.A), r: h.r1, label: "Kreis um A" },
        { gap: "circle", center: mv(h.B), r: h.r2, label: "Kreis um B" },
        { gap: "circle", center: mv(C), r: k, label: "Kreis um C" },
      ],
      place: [{ gap: "gridpoint", label: "S", answer: mv(S), tolerance: 0.3, onCircles: [0, 1], mistakes: [{ at: mv(T), message: "Dieser Punkt passt zu A und B, aber nicht zum Hinweis mit C. Wie weit ist er von C entfernt?" }] }],
    } as Content;
    const conv = (v: number) => num(v, { width: 2, mistakes: [mk(v / 2, "Ein Kästchen ist 5 mm, nicht 1 cm. In 1 cm passen zwei Kästchen."), mk(v * 5, "Das sind Millimeter. Gesucht sind Kästchen. Ein Kästchen ist 5 mm.")] });
    const line = choiceM(rng,
      "Nein. Von jedem Punkt auf der Geraden AB sind beide Stellen gleich weit entfernt.",
      [
        "Ja. Jeder dritte Ort entscheidet zwischen den beiden Stellen.",
        "Ja, wenn der dritte Ort nur weit genug weg ist.",
        "Nein. Ein dritter Ort kann nie zwischen zwei Stellen entscheiden.",
      ], (o) => o.startsWith("Ja. Jeder") ? "Setze den dritten Ort in Gedanken auf die Linie AB. Miss zu beiden Stellen."
        : o.startsWith("Ja, wenn") ? "Rücke den Ort auf der Linie AB weit weg. Welche Stelle ist dann näher?"
          : "Eben hat C zwischen zwei Stellen entschieden.", 4);
    return {
      intro: [text(`Ein Schatz liegt ${cmText(h.r1)} ${vonOf(p1)} (A) entfernt und ${cmText(h.r2)} ${vonOf(p2)} (B). Ein alter Zettel sagt außerdem: Er liegt weniger als ${cmText(k)} vom Wegweiser (C) entfernt. Ein Kästchen ist 5 mm.`)],
      steps: [
        guess("Reichen die Abstände zu A und B, um die Schatzstelle sicher zu finden?", ["Ja, es gibt nur eine Stelle", "Nein, es kommt mehr als eine Stelle in Frage"], 1),
        { ...step("Rechne die Abstände zu A und B in Kästchen um.", [
          text(`${cmText(h.r1)} sind `, conv(h.r1), " Kästchen."),
          text(`${cmText(h.r2)} sind `, conv(h.r2), " Kästchen.")],
          "Wie viele Millimeter sind 1 cm? Wie viele Kästchen von 5 mm passen hinein?",
          `Ein Kästchen ist 5 mm, ein Zentimeter hat 10 mm, also zwei Kästchen.; ${cmText(h.r1)} sind ${h.r1} Kästchen, ${cmText(h.r2)} sind ${h.r2} Kästchen.`),
          hintRetry: "Wie viele Kästchen passen in 1 cm? Das Ergebnis mal die Zentimeter." },
        { ...step("Zeichne die drei Kreise. Setze den Punkt S dorthin, wo der Schatz liegt.", [content],
          "Welche Punkte passen zu A und B zugleich? Welcher davon liegt im Kreis um C?",
          `Die Kreise um A und B schneiden sich in zwei Punkten.; Der Kreis um C hat den Radius ${k} Kästchen. Nur ein Schnittpunkt liegt darin.`),
          hintRetry: "Zeichne zuerst A und B. Der Kreis um C zeigt, welche der beiden Stellen nah genug ist." },
        step("Angenommen, der Wegweiser steht irgendwo auf der Geraden durch A und B. Kann er dann zwischen den beiden Stellen entscheiden?", [line],
          "Schau dir die beiden Schnittpunkte an. Wie liegen sie zur Geraden AB?",
          "Die beiden Schnittpunkte liegen spiegelbildlich zur Geraden AB.; Jeder Punkt auf AB ist von beiden gleich weit entfernt."),
      ],
    };
  }
  // Stufe 3: Wie viele Orte gibt es?
  const kind = pick(rng, [2, 2, 2, 1, 1, 0, 0, 0] as const) as 0 | 1 | 2;
  type Pair = { d: number; r1: number; r2: number; why: string };
  const make = (): Pair => {
    if (kind === 2) {
      return retry((): Pair | null => {
        const d = pick(rng, [3, 4]);
        const r1 = pick(rng, [1.5, 2, 2.5, 3]);
        const r2 = pick(rng, [1.5, 2, 2.5, 3]);
        return r1 + r2 > d + 0.7 && Math.abs(r1 - r2) < d - 0.7 ? { d, r1, r2, why: "" } : null;
      });
    }
    if (kind === 1) {
      const outer = coin(rng);
      const d = pick(rng, [4, 5, 6]);
      if (outer) {
        const r1 = pick(rng, [1.5, 2, 2.5, 3]);
        return { d, r1, r2: d - r1, why: "außen" };
      }
      const r2 = pick(rng, [1.5, 2, 2.5, 3]);
      return { d, r1: d + r2, r2, why: "innen" };
    }
    const far = coin(rng);
    return retry((): Pair | null => {
      const d = pick(rng, [4, 5, 6]);
      if (far) {
        const r1 = pick(rng, [1, 1.5, 2]);
        const r2 = pick(rng, [1, 1.5, 2]);
        return r1 + r2 < d - 0.5 ? { d, r1, r2, why: "weit" } : null;
      }
      const r1 = pick(rng, [4, 5, 6, 7]);
      const r2 = pick(rng, [1, 1.5, 2]);
      return r1 - r2 > d + 0.5 ? { d, r1, r2, why: "innen" } : null;
    });
  };
  const pair = make();
  const { d, r1, r2 } = pair;
  const countAns = kind;
  const countHints: Record<number, string> = {
    0: "Zeichne die Kreise im Kopf. Berühren oder schneiden sie sich, oder liegen sie weit auseinander bzw. ineinander?",
    1: "Zeichne die Kreise im Kopf. Ein einziger gemeinsamer Punkt entsteht nur bei einer Berührung. Prüfe die Radien noch einmal.",
    2: "Zeichne die Kreise im Kopf. Wie viele Punkte liegen auf beiden Kreislinien zugleich? Prüfe, ob sich die Kreise wirklich schneiden.",
  };
  const countGap = num(countAns, { width: 1, mistakes: [0, 1, 2].filter((v) => v !== countAns).map((v) => mk(v, countHints[v])) });
  const nameA = fmt(r1), nameB = fmt(r2);
  const intro = [text(`Ein Schatz liegt ${nameA} cm ${vonOf(p1)} (A) und ${nameB} cm ${vonOf(p2)} (B) entfernt. A und B sind ${fmt(d)} cm voneinander entfernt.`)];
  const steps: Step[] = [
    { ...step("Wie viele Orte gibt es für den Schatz?", [text("Anzahl der möglichen Orte: ", countGap)],
      "Denke dir die beiden Kreise um A und B. Wann berühren sich die Kreise nur, wann schneiden sie sich, wann gar nicht?",
      kind === 2 ? `Die Radien ${nameA} cm und ${nameB} cm sind zusammen länger als ${fmt(d)} cm. Ihr Unterschied ist kürzer.; Die Kreise schneiden sich in zwei Punkten.`
        : kind === 1 ? `Die Kreise berühren sich in genau einem Punkt.; Es gibt einen Schatzort.`
          : `Die Kreise haben keinen gemeinsamen Punkt.; Es gibt keinen Ort.`),
      hintRetry: `Wie groß ist die Summe der beiden Radien, wie groß ihr Unterschied? Vergleiche beides mit dem Abstand ${fmt(d)} cm.` },
  ];
  if (kind === 2) {
    const h: Hunt = { A: [0, 0], B: [d * 2, 0], r1: r1 * 2, r2: r2 * 2 };
    const { content } = huntFigure(h, "two", labels);
    steps.push({ ...step("Zeichne die Kreise und setze beide Schatzorte S₁ und S₂.", [content],
      "Der Radius in Kästchen ist doppelt so groß wie in Zentimetern. Stich den Zirkel in A und in B ein.",
      "Die Kreise schneiden sich in zwei Punkten.; Beide Punkte sind richtige Schatzorte."),
      hintRetry: "Die beiden Schnittpunkte liegen auf verschiedenen Seiten der Verbindungslinie AB." });
  } else {
    const sum = r1 + r2, diff = Math.abs(r1 - r2);
    const bigger = fmt(Math.max(r1, r2)), smaller = fmt(Math.min(r1, r2));
    const relation = sum < d - 1e-9 ? `${nameA} cm + ${nameB} cm ist kürzer als ${fmt(d)} cm.`
      : Math.abs(sum - d) < 1e-9 ? `${nameA} cm + ${nameB} cm ist genau ${fmt(d)} cm.`
        : Math.abs(diff - d) < 1e-9 ? `${bigger} cm − ${smaller} cm ist genau ${fmt(d)} cm.`
          : diff > d ? `${bigger} cm − ${smaller} cm ist mehr als ${fmt(d)} cm.`
            : `${nameA} cm + ${nameB} cm ist länger als ${fmt(d)} cm.`;
    const cons: Record<string, string> = {
      far: "Die Kreise liegen nebeneinander, jeder außerhalb des anderen, ohne gemeinsamen Punkt.",
      nested: "Der kleinere Kreis liegt ganz im größeren, die Linien treffen sich nirgends.",
      out: "Die Kreise berühren sich von außen in genau einem Punkt.",
      inn: "Der kleinere Kreis berührt den größeren von innen in genau einem Punkt.",
      two: "Die Kreise schneiden sich in genau zwei Punkten.",
    };
    const key = kind === 1 ? (pair.why === "außen" ? "out" : "inn") : pair.why === "weit" ? "far" : "nested";
    const wrongKeys = ["far", "nested", "out", "inn", "two"].filter((x) => x !== key);
    const wrongPick = shuffle(rng, wrongKeys).slice(0, 3);
    const choose = choiceM(rng, cons[key], wrongPick.map((k) => cons[k]), () => `${relation} Zeichne die Kreise im Kopf. Wie liegen sie dann zueinander?`, 4);
    steps.push(step(`${relation} Was folgt daraus?`, [choose],
      `Vergleiche die Summe der Radien (${nameA} cm + ${nameB} cm) und ihren Unterschied mit dem Abstand ${fmt(d)} cm.`,
      kind === 1 ? "Bei einer Berührung liegt genau ein Punkt auf beiden Kreisen." : "Die Kreise haben keinen gemeinsamen Punkt."));
  }
  {
    // dritter Schritt in jedem Fall (die Schrittzahl verrät so nichts): B verschieben
    const sum = r1 + r2, diff = Math.abs(r1 - r2);
    const two = kind === 1;
    const good = [...new Set([sum, diff])].filter((v) => v > 0);
    const cond = two ? `x > ${diff} and x < ${sum}` : good.map((v) => `x = ${v}`).join(" or ");
    const example = two ? (sum + diff) / 2 : sum;
    steps.push({ ...step(`Verschiebe B. Wie weit könnten A und B voneinander entfernt sein, damit es genau ${two ? "zwei Orte" : "einen Ort"} gibt?`,
      [text("Der Abstand ist zum Beispiel ", num(example, { decimal: true, width: 4, unit: "cm", accept: cond, acceptMessage: two ? "Bei diesem Abstand schneiden sich die Kreise nicht in zwei Punkten." : "Bei diesem Abstand berühren sich die Kreise nicht in genau einem Punkt." }), ".")],
      two ? "Wie nah und wie weit dürfen die Mittelpunkte sein, damit sich die Kreislinien noch kreuzen?" : "Wann berühren sich zwei Kreise nur? Es gibt mehr als eine Art.",
      two ? `Die Kreise schneiden sich, wenn der Abstand zwischen ${fmt(diff)} cm und ${fmt(sum)} cm liegt.` : `Berühren von außen heißt Abstand = Summe der Radien, also ${fmt(sum)} cm.${diff > 0 ? `; Berühren von innen heißt Abstand = Unterschied, also ${fmt(diff)} cm.` : ""}`),
      hintRetry: "Vergleiche den Abstand mit der Summe und mit dem Unterschied der beiden Radien." });
  }
  return { intro, steps };
}

// ===========================================================================

export const k6Knobel3Blocks: BlockDef[] = [
  block("knobel-uhrzeiger", ALL, uhrzeiger),
  block("knobel-schatzsuche", ALL, schatzsuche),
  block("knobel-winkelfaecher", ALL, winkelfaecher),
  block("knobel-beruehrende-kreise", ALL, beruehrendeKreise),
];

