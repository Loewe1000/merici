// Klasse 6 · Kapitel 3 · Abschnitt „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Kreis und Winkel.
// Siehe docs/plan-knobeln/KLASSE-5-6.md. Offene Antworten werden über Bedingungen geprüft (accept, distinct), Zirkelaufgaben
// über Kreise und Schnittpunkte (onCircles). Begründungen sind eine Auswahl mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, FigureItem, GridPointGap, Level, Mistake, Pt, Rng, Step } from "../types";
import { choiceM, num, selectM } from "./util-f7-k3b";
import { coin, type Draft, fmt, mk as mk0, NAMES7, pick, randInt, retry, sample, shuffle, step as step0, text } from "./util-f7-k3a";
import { angGap, circle, polar, pt, r3, seg } from "./util-f6-k3";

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
const minuteAngle = (m: number) => 6 * m;
function between(h: number, m: number): number {
  const d = Math.abs(hourAngle(h, m) - minuteAngle(m)) % 360;
  return d > 180 ? 360 - d : d;
}
const clockText = (h: number, m: number) => `${h}:${String(m).padStart(2, "0")} Uhr`;

function uhrzeiger(level: Level, rng: Rng): Draft {
  const mins = level === 1 ? [0, 30] : level === 2 ? [10, 15, 20, 40, 45, 50] : [10, 20, 25, 35, 40, 50];
  const { h, m } = retry(() => {
    const hh = randInt(rng, 1, 12);
    const mm = pick(rng, mins);
    // Winkel 0 und 180 sind zu glatt, der Winkel soll nicht mit dem Stundenzeigerwinkel zusammenfallen
    const a = between(hh, mm);
    return a === 0 || a === 180 || a === hourAngle(hh, mm) || a === minuteAngle(mm) ? null : { h: hh, m: mm };
  });
  const hAng = hourAngle(h, m);
  const mAng = minuteAngle(m);
  const ang = between(h, m);
  const t = clockText(h, m);
  const who = pick(rng, NAMES7);
  const hourMistakes: [number, string][] = [
    ...(m === 0 ? [] : [[30 * (h % 12), `Um ${t} steht der Stundenzeiger nicht genau auf der ${h}. In ${m} Minuten ist er schon ein Stück weitergewandert.`] as [number, string]]),
    ...(m === 0 ? [] : [[30 * m / 5, "Du hast den Stundenzeiger mit dem Minutenzeiger verwechselt."] as [number, string]]),
  ];
  const minuteMistakes: [number, string][] = [
    [30 * (m / 5), "Der Minutenzeiger dreht sich in einer Minute um 6°, nicht um 30°. 30° sind eine ganze Stunde auf dem Zifferblatt."],
    [m, "Eine Minute sind nicht 1°. In 60 Minuten dreht sich der Minutenzeiger einmal ganz herum."],
  ];
  const betweenMistakes: [number, string][] = [
    [360 - ang, "Das ist der größere Winkel. Gesucht ist der kleinere."],
    [Math.abs(hAng - mAng), "Prüfe, ob der Winkel kleiner als 180° ist. Gesucht ist der kleinere Winkel zwischen den Zeigern."],
  ];
  const lines: Content[] = [
    text("Der Stundenzeiger steht bei ", aGap(hAng, hourMistakes), ", vom 12-Uhr-Punkt aus gemessen."),
    text("Der Minutenzeiger steht bei ", aGap(mAng, minuteMistakes), "."),
    text("Der kleinere Winkel zwischen den Zeigern ist ", aGap(ang, betweenMistakes), "."),
  ];
  const explain = [
    `Der Stundenzeiger steht bei ${deg(hAng)}, denn ${m === 0 ? `30° · ${h % 12}` : `30° · ${h % 12} + ${deg(m / 2)}`} = ${deg(hAng)}.`,
    `Der Minutenzeiger steht bei ${deg(mAng)}, denn 6° · ${m} = ${deg(mAng)}.`,
    `Der Winkel zwischen den Zeigern ist ${deg(ang)}.`,
  ].join(";\n");
  const steps: Step[] = [{
    ...step(`${who} schaut um ${t} auf die Uhr. Berechne die Stellung der Zeiger und den Winkel zwischen ihnen.`, [{ t: "clock", h: h % 12 || 12, m } as Content, ...lines],
      m === 0
        ? "Um eine volle Stunde zeigt der Minutenzeiger auf die 12. Auf welcher Zahl steht der Stundenzeiger, und wie viel Grad sind es von der 12 bis dahin?"
        : "In einer Stunde dreht sich der Stundenzeiger um 30°. Wie weit ist er in den Minuten schon gewandert?",
      explain),
    hintRetry: "Der Minutenzeiger braucht 60 Minuten für 360°. Wie viel Grad ist das für eine Minute?",
  }];
  if (level >= 2) {
    const k = pick(rng, level === 2 ? [2, 3, 4] : [1, 2, 3, 4, 5]);
    const alpha = 30 * k;
    const other = 12 - k;
    const member = `x = ${k} or x = ${other}`;
    const hourGap = () => num(k, {
      width: 2, accept: member, distinct: "h",
      acceptMessage: "Zu dieser vollen Stunde ist der Winkel ein anderer. Bei einer vollen Stunde zeigt der Minutenzeiger auf die 12.",
      mistakes: [],
    });
    const hourGap2 = () => num(other, {
      width: 2, accept: member, distinct: "h",
      acceptMessage: "Zu dieser vollen Stunde ist der Winkel ein anderer. Bei einer vollen Stunde zeigt der Minutenzeiger auf die 12.",
    });
    const order = coin(rng);
    steps.push({
      ...step(`Zu welchen vollen Stunden zeigen die Zeiger einen Winkel von ${deg(alpha)}? Nenne zwei verschiedene.`,
        [text("Um ", order ? hourGap() : hourGap2(), " Uhr und um ", order ? hourGap2() : hourGap(), ` Uhr beträgt der Winkel ${deg(alpha)}.`)],
        `Bei einer vollen Stunde zeigt der Minutenzeiger auf die 12. Wie viele Stunden auf dem Zifferblatt liegen zwischen den Zeigern? Eine Stunde sind 30°.`,
        `Der Winkel ${deg(alpha)} entspricht ${k} ${k === 1 ? "Stunde" : "Stunden"} auf dem Zifferblatt.; Der Stundenzeiger kann ${k} ${k === 1 ? "Stunde" : "Stunden"} rechts oder links von der 12 stehen, also um ${k} Uhr oder um ${other} Uhr.`),
      hintRetry: "Der Stundenzeiger kann rechts oder links von der 12 stehen. Es gibt zwei Plätze.",
    });
  }
  return { steps };
}

// ===========================================================================
// knobel-winkelfaecher: Gleiche Winkel um einen Punkt

const THINGS = [["Eine Torte", "wird in", "gleich große Stücke geschnitten"], ["Eine Pizza", "wird in", "gleich große Stücke geschnitten"], ["Ein Glücksrad", "hat", "gleich große Felder"]];

function winkelfaecher(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = pick(rng, [4, 5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36, 40, 45]);
    const a = 360 / n;
    const [thing, verb, tail] = pick(rng, THINGS);
    const figure: Content = {
      t: "figure", width: 14, height: 9, tool: "geodreieck",
      items: [{ k: "point", at: [3, 8], label: "S" }],
      angle: { gap: "angle", at: [3, 8], from: [12, 8], answer: a, label: "α" },
    } as Content;
    return {
      intro: [text(`${thing} ${verb} ${n} ${tail}. Alle Spitzen treffen sich im Mittelpunkt.`)],
      steps: [
        { ...step("Wie groß ist der Winkel eines Stücks am Mittelpunkt?",
          [text("Jeder Winkel am Mittelpunkt ist ", aGap(a, [[180 / n, "Alle Winkel um einen Punkt ergeben einen Vollwinkel. Der ist größer als 180°."], [n, "Das ist die Anzahl der Stücke, nicht ihr Winkel."]]), " groß.")],
          "Alle Winkel um einen Punkt ergeben zusammen einen Vollwinkel. Wie viel Grad hat er?",
          `Der Vollwinkel hat 360°.; ${n} gleiche Winkel: 360° : ${n} = ${deg(a)}.`),
          hintRetry: `Der Vollwinkel wird in ${n} gleiche Teile geteilt. Welche Rechenart brauchst du dafür?` },
        { ...step(`Zeichne einen Winkel dieser Größe mit dem Geodreieck.`, [figure],
          "Lege das Geodreieck an den festen Schenkel. Der Nullpunkt liegt auf dem Scheitel S.",
          `Der Winkel hat ${deg(a)}.; Der zweite Schenkel liegt ${deg(a)} über dem festen Schenkel.`),
          hintRetry: "Lies an der Skala vom Nullpunkt aus ab. Beginne bei 0° auf dem festen Schenkel." },
      ],
    };
  }
  const n2 = level === 2 ? pick(rng, [4, 5, 6, 8, 9, 10, 12, 15, 18, 20]) : 0;
  if (level === 2) {
    const n = n2;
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
    const other = pick(rng, [4, 5, 6, 8, 9, 10, 12, 15, 18, 20].filter((k) => k !== n));
    const beta2 = (180 - 360 / other) / 2;
    const manyGap = num(other, { width: 2, mistakes: [mk(Math.round(beta2), "Das ist ein Winkel, keine Anzahl. Wie viele Winkel am Mittelpunkt füllen den Vollwinkel?"), mk(Math.round(360 / beta2), "Du hast den Vollwinkel durch den Winkel an der Ecke geteilt. Gesucht ist erst der Winkel am Mittelpunkt.")] });
    return {
      intro: [text(`${pick(rng, ["Ein regelmäßiges Vieleck", "Ein Schmuckstück", "Ein Fensterrahmen"])} mit ${n} Ecken liegt in einem Kreis. Die Ecken sind mit dem Mittelpunkt M verbunden. Es entstehen ${n} gleiche gleichschenklige Dreiecke.`)],
      steps: [
        { ...step("Berechne die Winkel eines dieser Dreiecke.", [figure,
          text("Der Winkel α am Mittelpunkt ist ", aGap(alpha, [[180 / n, "Alle Winkel um M ergeben einen Vollwinkel. Der ist größer als 180°."]]), "."),
          text("Der Winkel β an einer Ecke ist ", aGap(beta, [[180 - alpha, "Das sind beide Winkel an der Seite zusammen. Wie viele gleiche Winkel sind es?"], [alpha / 2, "Prüfe die Winkelsumme im Dreieck. Wie viel Grad bleiben für die beiden Winkel β?"]]), ".")],
        `Die ${n} Winkel am Mittelpunkt füllen den Vollwinkel. Das Dreieck ist gleichschenklig, die Winkelsumme ist 180°.`,
        `α = 360° : ${n} = ${deg(alpha)}.; β = (180° − ${deg(alpha)}) : 2 = ${deg(beta)}.`),
          hintRetry: `Die Winkelsumme im Dreieck ist 180°. Davon geht der Winkel α ab. Wie teilen sich die beiden gleichen Winkel den Rest?` },
        step(`Bei einem anderen Vieleck ist der Winkel β an der Ecke ${deg(beta2)}. Wie viele Ecken hat es?`, [text("Das Vieleck hat ", manyGap, " Ecken.")],
          "Zwei Winkel β und der Winkel α am Mittelpunkt ergeben zusammen 180°. Wie groß ist dann α, und wie oft passt α in den Vollwinkel?",
          `α = 180° − 2 · ${deg(beta2)} = ${deg(360 / other)}.; ${other} Winkel von ${deg(360 / other)} füllen den Vollwinkel 360°.`),
      ],
    };
  }
  // Stufe 3: rückwärts rechnen und die Blume
  const nList = [4, 5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36, 40];
  const n = pick(rng, nList);
  const alpha = 360 / n;
  const beta = (180 - alpha) / 2;
  const fromBeta = coin(rng);
  const given = fromBeta
    ? `Ein regelmäßiges Vieleck liegt in einem Kreis. Verbindet man die Ecken mit dem Mittelpunkt, entstehen gleichschenklige Dreiecke. Der Winkel an der Seite ist ${deg(beta)}.`
    : `Ein regelmäßiges Vieleck liegt in einem Kreis. Verbindet man die Ecken mit dem Mittelpunkt, entstehen gleichschenklige Dreiecke. Der Winkel am Mittelpunkt ist ${deg(alpha)}.`;
  const first = fromBeta
    ? [text("Der Winkel am Mittelpunkt ist ", aGap(alpha, [[beta * 2, "Das sind die beiden Winkel an der Seite zusammen. Wie viel bleibt für den dritten Winkel im Dreieck?"], [180 - beta, "Die Winkelsumme im Dreieck ist 180°. Wie viel ist das, wenn zwei Winkel gleich β sind?"]]), "."), text("Das Vieleck hat ", num(n, { width: 2, mistakes: [mk(Math.round(180 - 2 * beta), "Das ist ein Winkel, keine Anzahl. Wie oft passt dieser Winkel in den Vollwinkel?")] }), " Ecken.")]
    : [text("Das Vieleck hat ", num(n, { width: 2, mistakes: [mk(alpha, "Das ist ein Winkel, keine Anzahl. Wie oft passt er in den Vollwinkel?")] }), " Ecken."), text("Der Winkel an einer Seite des Dreiecks ist ", aGap(beta, [[180 - alpha, "Das sind beide Winkel an der Seite zusammen. Wie viele gleiche Winkel sind es?"], [alpha / 2, "Prüfe die Winkelsumme im Dreieck."]]), ".")];
  const rad = randInt(rng, 2, 9);
  const byLen = coin(rng);
  const M: Pt = [7, 7];
  const R = 5;
  const P = (i: number): Pt => polar(M, R, 90 + 60 * i);
  const flower: Content = {
    t: "figure", width: 14, height: 14,
    items: [circle(M, R), seg(M, P(0), { ticks: 1 }), seg(M, P(1), { ticks: 1 }), seg(P(0), P(1), { ticks: 1 }), pt(M, "M"), pt(P(0), "A"), pt(P(1), "B")],
  } as Content;
  // Die vier übrigen Ecken stehen nicht mehr im Bild (sie verrieten die 6). Fingerabdruck wie vorher.
  flower.keyAs = [{ ...flower, items: [...(flower as Extract<Content, { t: "figure" }>).items, ...[2, 3, 4, 5].map((i) => pt(P(i)))] } as Content];
  return {
    intro: [text(given)],
    steps: [
      { ...step("Berechne die fehlenden Größen des Vielecks.", first,
        "Alle Winkel um den Mittelpunkt ergeben einen Vollwinkel. Die Winkelsumme im Dreieck ist 180°.",
        `Der Winkel am Mittelpunkt ist ${deg(alpha)}, der Winkel an der Seite ${deg(beta)}.; Es passen 360° : ${deg(alpha)} = ${n} Dreiecke um den Mittelpunkt.`),
        hintRetry: "Der Winkel am Mittelpunkt und der Vollwinkel zeigen, wie viele Dreiecke es gibt." },
      step(byLen ? `Du stellst den Zirkel auf den Radius des Kreises ein und trägst ihn auf dem Kreis ab, von A nach B und immer weiter. Am Ende ist der Weg über alle Sehnen ${6 * rad} cm lang. Wie groß ist jeder Winkel im Dreieck MAB, nach wie vielen Schritten bist du wieder bei A und wie groß ist der Radius?` : `Der Kreis hat den Radius ${rad} cm. Stelle den Zirkel auf diesen Radius ein und trage ihn auf dem Kreis ab, von A nach B und immer weiter. Wie groß ist jeder Winkel im Dreieck MAB, nach wie vielen Schritten bist du wieder bei A und wie lang ist dann der Weg über alle Sehnen?`, [flower,
        text("Jeder Winkel im Dreieck MAB ist ", aGap(60, [[90, "Prüfe: Die drei Seiten MA, MB und AB sind gleich lang. Alle drei Winkel sind dann gleich groß und ergeben zusammen 180°."], [30, "Die Winkelsumme im Dreieck ist 180°. Wie viel Grad hat dann jeder der drei gleichen Winkel?"]]), " groß."),
        text("Nach ", num(6, { width: 1, mistakes: [mk(360, "Das ist der Vollwinkel, keine Anzahl. Wie oft passt der Winkel am Mittelpunkt hinein?"), mk(3, "Prüfe: Der Winkel am Mittelpunkt ist nicht 120°. Wie oft passt er in den Vollwinkel?")] }), " Schritten bist du wieder bei A."),
        byLen
          ? text("Der Radius ist ", num(rad, { width: 2, unit: "cm", mistakes: [mk(6 * rad, "Das ist der Weg über alle Sehnen. Wie viele gleich lange Sehnen sind das?"), mk(Math.round(3 * rad), "Das wäre die Hälfte des Wegs. Wie viele Sehnen hast du abgetragen?")] }), ".")
          : text("Alle Sehnen zusammen sind ", num(6 * rad, { width: 2, unit: "cm", mistakes: [mk(rad, "Das ist nur eine Sehne. Wie viele Sehnen hast du abgetragen?"), mk(2 * rad, "Das ist der Durchmesser. Alle Sehnen zusammen sind länger.")] }), " lang.")],
        "Die Strecken MA, MB und AB sind alle so lang wie der Radius. Was für ein Dreieck ist MAB?",
        `Das Dreieck MAB ist gleichseitig, also ist jeder Winkel 60°.; Sechs Winkel von 60° füllen den Vollwinkel 360°. Deshalb geht die Blume nach sechs Schritten auf, und jede Sehne ist ${rad} cm lang, zusammen 6 · ${rad} cm = ${6 * rad} cm.`),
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

function beruehrendeKreise(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const thingDef = pick(rng, [
      { n: "Kreise", dat: "Kreisen", lo: 2, hi: 12 }, { n: "Münzen", dat: "Münzen", lo: 1, hi: 3 },
      { n: "Teller", dat: "Tellern", lo: 10, hi: 14 }, { n: "Bierdeckel", dat: "Bierdeckeln", lo: 4, hi: 6 }]);
    const thing = thingDef.n;
    const r = randInt(rng, thingDef.lo, thingDef.hi);
    const u = pick(rng, [0.5, 0.6, 0.7, 0.8]); // Kästchen je cm in der Skizze (nicht maßstäblich, nichts ablesbar)
    const side = 2 * r;
    const r2 = retry(() => { const v = randInt(rng, thingDef.lo, thingDef.hi); return v === r ? null : v; });
    const sd = side * u;
    const A: Pt = [0, 0], B: Pt = [sd, 0], C: Pt = [sd / 2, -sd * Math.sqrt(3) / 2];
    const fig = fit([circle(A, r * u), circle(B, r * u), circle(C, r * u), seg(A, B, { dashed: true }), seg(B, C, { dashed: true }), seg(C, A, { dashed: true }), pt(A, "A"), pt(B, "B"), pt(C, "C")]);
    const figure: Content = { t: "figure", width: fig.width, height: fig.height, items: fig.items } as Content;
    return {
      intro: [text(`Drei gleich große ${thing} mit dem Radius ${r} cm berühren sich. Die Skizze ist nicht maßstäblich. A, B und C sind die Mittelpunkte.`)],
      steps: [
        { ...step("Die Mittelpunkte bilden ein Dreieck. Wie lang sind seine Seiten, und wie groß ist sein Umfang?", [figure,
          text("Jede Seite ist ", num(side, { width: 3, unit: "cm", mistakes: [mk(r, "Das ist nur der Weg von A bis zum Berührpunkt. Gesucht ist die ganze Seite AB."), mk(3 * side, "Das ist schon der Umfang. Gesucht ist zuerst eine Seite.")] }), " lang."),
          text("Der Umfang des Dreiecks ist ", num(3 * side, { width: 3, unit: "cm", mistakes: [mk(side, "Das ist nur eine Seite. Das Dreieck hat drei gleich lange Seiten."), mk(3 * r, "Prüfe, wie lang eine Seite ist. Zwischen zwei berührenden Kreisen liegen zwei Radien.")] }), ".")],
          "Wo berühren sich die Kreise A und B? Wie weit ist dieser Punkt von A und wie weit von B entfernt?",
          `Zwischen A und B liegen zwei Radien, also ${r} cm + ${r} cm = ${side} cm.; Das Dreieck hat drei gleich lange Seiten, der Umfang ist 3 · ${side} cm = ${3 * side} cm.`),
          hintRetry: "Der Berührpunkt liegt auf der Strecke AB. Wie weit ist er von A und wie weit von B entfernt?" },
        step(`Bei drei anderen gleich großen ${thingDef.dat} ist der Umfang des Dreiecks der Mittelpunkte ${6 * r2} cm. Wie groß ist ihr Radius?`, [text("Der Radius ist ", num(r2, { width: 2, unit: "cm", mistakes: [mk(2 * r2, "Das ist die Seite des Dreiecks. Sie besteht aus zwei Radien."), mk(3 * r2, "Das ist der halbe Umfang. Das Dreieck hat drei Seiten, teile den Umfang durch 3.")] }), ".")],
          "Das Dreieck hat drei gleich lange Seiten. Wie lang ist eine Seite, und woraus besteht sie?",
          `Eine Seite ist ${6 * r2} cm : 3 = ${2 * r2} cm lang.; Sie besteht aus zwei Radien, also ist der Radius ${2 * r2} cm : 2 = ${r2} cm.`),
      ],
    };
  }
  if (level === 2) {
    // große und kleine Kreise in einer Reihe: Länge berechnen oder den kleinen Radius suchen
    const askSmall = coin(rng);
    const [R, sm, k, m] = retry(() => {
      const R = randInt(rng, 3, 8);
      const sm = randInt(rng, 1, 4);
      const k = randInt(rng, 2, 4);
      const m = randInt(rng, 2, 4);
      return sm < R ? [R, sm, k, m] : null;
    });
    const big = 2 * R * k;
    const small = 2 * sm * m;
    const L = big + small;
    const order = shuffle(rng, [...Array(k).fill(R), ...Array(m).fill(sm)] as number[]);
    const dr = (rad: number) => 0.45 * rad + 0.6; // gezeichnet, nicht proportional
    let x = 0;
    const items: FigureItem[] = order.map((rad) => { const d = dr(rad); const c = circle([x + d, 0], d); x += 2 * d; return c; });
    const fig = fit(items);
    const figure: Content = { t: "figure", width: fig.width, height: fig.height, items: fig.items } as Content;
    const intro = askSmall
      ? `In einer Reihe liegen ${k} große Kreise mit dem Radius ${R} cm und ${m} kleine Kreise. Alle berühren sich. Die Reihe ist ${L} cm lang. Die Skizze ist nicht maßstäblich.`
      : `In einer Reihe liegen ${k} große Kreise mit dem Radius ${R} cm und ${m} kleine Kreise mit dem Radius ${sm} cm. Alle berühren sich. Die Skizze ist nicht maßstäblich.`;
    return {
      intro: [text(intro)],
      steps: [
        { ...step("Wie breit sind alle großen Kreise zusammen?", [figure, text("Die großen Kreise sind zusammen ", num(big, { width: 3, unit: "cm", mistakes: [mk(R * k, "Das sind nur die Radien. Jeder Kreis ist so breit wie sein Durchmesser."), mk(big + small, "Das wäre die ganze Reihe. Gefragt sind nur die großen Kreise.")] }), " breit.")],
          `Wie breit ist ein großer Kreis, und wie viele liegen in der Reihe?`,
          `Ein großer Kreis ist 2 · ${R} cm = ${2 * R} cm breit.; ${k} große Kreise sind ${k} · ${2 * R} cm = ${big} cm breit.`),
          hintRetry: "Ein Kreis ist von Rand zu Rand so breit wie sein Durchmesser. Wie viele solche Kreise sind es?" },
        askSmall
          ? { ...step("Wie groß ist der Radius eines kleinen Kreises?", [text("Der Radius ist ", num(sm, { width: 2, unit: "cm", mistakes: [mk(2 * sm, "Das ist der Durchmesser. Der Radius ist halb so groß."), mk(small, "Das ist die Länge aller kleinen Kreise zusammen. Teile sie durch die Anzahl der kleinen Kreise.")] }), ".")],
            `Wie lang ist der Teil der Reihe, den die kleinen Kreise einnehmen? Wie breit ist dann einer?`,
            `Die kleinen Kreise nehmen ${L} cm − ${big} cm = ${small} cm ein.; ${small} cm : ${m} = ${2 * sm} cm ist der Durchmesser, der Radius ist ${sm} cm.`),
            hintRetry: "Ziehe die Breite der großen Kreise von der ganzen Länge ab. Teile den Rest durch die Anzahl der kleinen Kreise." }
          : { ...step("Wie lang ist die ganze Reihe?", [text("Die Reihe ist ", num(L, { width: 3, unit: "cm", mistakes: [mk(big + sm * m, "Auch bei den kleinen Kreisen zählt der Durchmesser, nicht der Radius."), mk(big, "Das sind nur die großen Kreise. Die kleinen gehören auch dazu.")] }), " lang.")],
            "Wie breit sind die kleinen Kreise zusammen? Was kommt zu den großen Kreisen dazu?",
            `Ein kleiner Kreis ist 2 · ${sm} cm = ${2 * sm} cm breit, ${m} davon sind ${small} cm.; ${big} cm + ${small} cm = ${L} cm.`),
            hintRetry: "Berechne die Breite aller kleinen Kreise wie vorher die der großen. Addiere dann beide Längen." },
      ],
    };
  }
  // Stufe 3: drei verschieden große Kreise
  const [ra, rb, rc] = retry(() => {
    const list = [randInt(rng, 1, 5), randInt(rng, 1, 5), randInt(rng, 1, 5)];
    return new Set(list).size === 3 ? list : null;
  });
  const rr = [ra, rb, rc];
  const sides = { AB: ra + rb, BC: rb + rc, CA: rc + ra };
  const dr = (rad: number) => 0.9 + 0.35 * rad; // gezeichneter Radius, nicht proportional zum Maß
  const dAB = dr(ra) + dr(rb), dBC = dr(rb) + dr(rc), dCA = dr(rc) + dr(ra);
  const A: Pt = [0, 0], B: Pt = [dAB, 0];
  const cx = (dCA ** 2 - dBC ** 2 + dAB ** 2) / (2 * dAB);
  const cy = Math.sqrt(Math.max(dCA ** 2 - cx ** 2, 0));
  const C: Pt = [cx, -cy];
  const fig = fit([circle(A, dr(ra)), circle(B, dr(rb)), circle(C, dr(rc)), seg(A, B, { dashed: true }), seg(B, C, { dashed: true }), seg(C, A, { dashed: true }), pt(A, "A"), pt(B, "B"), pt(C, "C")]);
  const figure: Content = { t: "figure", width: fig.width, height: fig.height, items: fig.items } as Content;
  // zweiter Teil: umgekehrt
  const [qa, qb, qc] = retry(() => {
    const list = [randInt(rng, 1, 6), randInt(rng, 1, 6), randInt(rng, 1, 6)];
    return new Set(list).size === 3 && list.join() !== rr.join() ? list : null;
  });
  const q = { AB: qa + qb, BC: qb + qc, CA: qc + qa };
  const sideGap = (v: number, extra: [number, string][]) => num(v, { width: 2, unit: "cm", mistakes: extra.map(([x, m]) => mk(x, m)) });
  return {
    intro: [text(`Drei Kreise mit den Radien ${ra} cm, ${rb} cm und ${rc} cm berühren sich paarweise von außen. A, B und C sind die Mittelpunkte. Die Skizze ist nicht maßstäblich.`)],
    steps: [
      { ...step("Berechne die Seiten des Dreiecks ABC und seinen Umfang.", [figure,
        text("Die Seite AB ist ", sideGap(sides.AB, [[Math.abs(ra - rb), "Die Kreise berühren sich von außen. Die Radien werden addiert, nicht abgezogen."]]), " lang."),
        text("Die Seite BC ist ", sideGap(sides.BC, [[Math.abs(rb - rc), "Die Kreise berühren sich von außen. Die Radien werden addiert, nicht abgezogen."]]), " lang."),
        text("Die Seite CA ist ", sideGap(sides.CA, [[Math.abs(rc - ra), "Die Kreise berühren sich von außen. Die Radien werden addiert, nicht abgezogen."]]), " lang."),
        text("Der Umfang des Dreiecks ist ", sideGap(2 * (ra + rb + rc), [[ra + rb + rc, "Jeder Radius kommt in zwei Seiten vor. Zähle den Umfang noch einmal nach."]]), ".")],
        "Beim Berühren von außen liegt der Berührpunkt auf der Strecke zwischen den Mittelpunkten. Aus welchen Radien besteht die Seite AB?",
        `AB = ${ra} cm + ${rb} cm = ${sides.AB} cm, BC = ${rb} cm + ${rc} cm = ${sides.BC} cm, CA = ${rc} cm + ${ra} cm = ${sides.CA} cm.; Der Umfang ist ${sides.AB} cm + ${sides.BC} cm + ${sides.CA} cm = ${2 * (ra + rb + rc)} cm.`),
        hintRetry: "Zähle zuerst die drei Seiten zusammen. Wie oft kommt dabei jeder Radius vor?" },
      { ...step(`Ein anderes Dreieck ABC hat die Seiten AB = ${q.AB} cm, BC = ${q.BC} cm und CA = ${q.CA} cm. Seine Eckpunkte sind die Mittelpunkte dreier Kreise, die sich von außen berühren. Wie groß sind die Radien?`,
        [text(`Der Kreis um A hat den Radius `, num(qa, { width: 2, unit: "cm", mistakes: [mk(q.AB / 2, "Die Seite AB besteht aus zwei verschieden großen Radien. Man darf sie nicht einfach halbieren.", "Schreibe AB, BC und CA als Summen von je zwei Radien und vergleiche sie.")] }), "."),
          text("Der Kreis um B hat den Radius ", num(qb, { width: 2, unit: "cm" }), "."),
          text("Der Kreis um C hat den Radius ", num(qc, { width: 2, unit: "cm" }), ".")],
        "Die Seite AB besteht aus zwei Radien. Aus welchen Radien bestehen die Seiten CA und BC?",
        `rA = (AB + CA − BC) : 2 = (${q.AB} + ${q.CA} − ${q.BC}) : 2 = ${qa} cm.; Genauso ist rB = ${qb} cm und rC = ${qc} cm.`),
        hintRetry: "Addiere AB und CA. Welcher Radius kommt in dieser Summe zweimal vor? Was kannst du dagegen abziehen?" },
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
    const [x, y, z] = pick(rng, [[3, 4, 5], [6, 8, 10]]);
    const [r1, r2] = coin(rng) ? [x, y] : [y, x];
    const vertical = coin(rng);
    const A: Pt = [0, 0];
    const B: Pt = vertical ? [0, z] : [z, 0];
    const h: Hunt = { A, B, r1, r2 };
    const { content } = huntFigure(h, "one", labels);
    return {
      intro: [text(`Ein Schatz liegt ${r1} Kästchen ${vonOf(p1)} (A) entfernt und ${r2} Kästchen ${vonOf(p2)} (B). A und B sind ${z} Kästchen voneinander entfernt.`)],
      steps: [
        { ...step("Zeichne die beiden Kreise und setze den Schatz S in einen Schnittpunkt.", [content],
          `Alle Punkte im Abstand von ${r1} Kästchen von A liegen auf einem Kreis. Welchen Radius hat der Kreis um B?`,
          `Der Schatz liegt auf dem Kreis um A mit Radius ${r1} und auf dem Kreis um B mit Radius ${r2}.; Beide Kreise schneiden sich in zwei Punkten. Jeder davon ist richtig.`),
          hintRetry: "Stich den Zirkel in A ein und stelle den Radius ein. Zeichne dann den Kreis um B. Wo schneiden sie sich?" },
        step("Wie viele mögliche Orte gibt es für den Schatz?", [text("Anzahl der möglichen Orte: ", num(2, { width: 1, mistakes: [
          mk(1, `Zähle alle Punkte, die auf dem Kreis um A mit Radius ${r1} und zugleich auf dem Kreis um B mit Radius ${r2} liegen. Ist es wirklich nur einer?`, "Schau, ob die beiden Kreise sich an einer Stelle berühren oder an zwei Stellen schneiden."),
          mk(4, "Zähle nur die Punkte, die auf beiden Kreislinien zugleich liegen, nicht alle Punkte auf einem Kreis.", "Zeige mit dem Finger auf jeden Punkt, an dem sich die beiden Kreislinien kreuzen."),
        ] }))],
          "Betrachte, wie viele Punkte auf beiden Kreislinien zugleich liegen.",
          "Die Kreise schneiden sich in zwei Punkten.; Beide Punkte haben den richtigen Abstand zu A und zu B."),
      ],
    };
  }
  if (level === 2) {
    const { h } = retry(() => {
      const [ddx, ddy] = pick(rng, [[6, 0], [0, 6], [7, 0], [0, 7], [8, 0], [3, 4], [4, 3], [5, 0]]);
      const r1 = randInt(rng, 3, 6), r2 = randInt(rng, 3, 6);
      const d = Math.hypot(ddx, ddy);
      if (r1 + r2 < d + 1.5 || Math.abs(r1 - r2) > d - 1.5) return null;
      if (r1 === r2 && coin(rng)) return null;
      return { h: { A: [0, 0] as Pt, B: [ddx, ddy] as Pt, r1, r2 } };
    });
    const { content } = huntFigure(h, "two", labels);
    const conv = (k: number) => num(k, { width: 2, mistakes: [mk(k / 2, "Ein Kästchen ist 5 mm, nicht 1 cm. In 1 cm passen zwei Kästchen."), mk(k * 5, "Das sind Millimeter. Gesucht sind Kästchen. Ein Kästchen ist 5 mm.")] });
    return {
      intro: [text(`Ein Schatz liegt ${cmText(h.r1)} ${vonOf(p1)} (A) entfernt und ${cmText(h.r2)} ${vonOf(p2)} (B). Ein Kästchen ist 5 mm.`)],
      steps: [
        { ...step("Rechne die Abstände in Kästchen um.", [
          text(`${cmText(h.r1)} sind `, conv(h.r1), " Kästchen."),
          text(`${cmText(h.r2)} sind `, conv(h.r2), " Kästchen.")],
          "Wie viele Millimeter sind 1 cm? Wie viele Kästchen von 5 mm passen hinein?",
          `Ein Kästchen ist 5 mm, ein Zentimeter hat 10 mm, also zwei Kästchen.; ${cmText(h.r1)} sind ${h.r1} Kästchen, ${cmText(h.r2)} sind ${h.r2} Kästchen.`),
          hintRetry: "Wie viele Kästchen passen in 1 cm? Das Ergebnis mal die Zentimeter." },
        { ...step("Zeichne beide Kreise und setze alle möglichen Schatzorte (S₁ und S₂).", [content],
          "Stich den Zirkel in A ein und stelle den Radius in Kästchen ein. Mache es genauso bei B.",
          "Die beiden Kreise schneiden sich in zwei Punkten.; Beide Punkte sind richtig, einer links bzw. oberhalb und einer rechts bzw. unterhalb der Strecke AB."),
          hintRetry: "Die beiden Schnittpunkte liegen auf verschiedenen Seiten der Verbindungslinie AB." },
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
      kind === 2 ? `Die Radien ${nameA} cm und ${nameB} cm sind zusammen länger als ${fmt(d)} cm, aber einzeln kürzer.; Die Kreise schneiden sich in zwei Punkten.`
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
    const optText = (k: string) => `${relation} ${cons[k]}`;
    const choose = choiceM(rng, optText(key), wrongPick.map(optText), (option) => option.endsWith(cons.two)
      ? `${relation} Wie viele Punkte liegen dann auf beiden Kreislinien? Zeichne die Kreise im Kopf.`
      : `Die Aussage über die Längen stimmt, aber stimmt die Folgerung? Denke daran, wie die Kreise dann zueinander liegen.`, 4);
    steps.push(step("Welche Begründung passt?", [choose],
      `Vergleiche die Summe der Radien (${nameA} cm + ${nameB} cm) und ihren Unterschied mit dem Abstand ${fmt(d)} cm.`,
      kind === 1 ? "Bei einer Berührung liegt genau ein Punkt auf beiden Kreisen." : "Die Kreise haben keinen gemeinsamen Punkt."));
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
void shuffle; void sample; void selectM;
