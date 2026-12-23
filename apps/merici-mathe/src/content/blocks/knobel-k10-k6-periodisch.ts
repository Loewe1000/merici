// Klasse 10 · Kapitel 6 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu periodischen Vorgängen.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Winkel in Grad (Taschenrechner auf DEG). Zahlenlücken, Auswahl mit Rückmeldung.
// Die Sinuskurve nach Maß (Zeichnen ohne feste Verschiebung) braucht eine neue Prüfung und fehlt hier: Dafür gibt es
// „Parameter-Detektiv“ mit Zahlenlücken und Auswahl.

import type { BlockDef, Inline, Level, Rng } from "../types";
import { block, type Draft, fmt, line, mr, num, pick, pickOne, retry, rgap, S, text, wl } from "./util-knobel-k10";

const DEG = 180 / Math.PI;
const acosD = (c: number) => Math.acos(c) * DEG;
const asinD = (c: number) => Math.asin(c) * DEG;
const r1 = (v: number) => Math.round(v * 10) / 10;

// ===========================================================================
// knobel-per-riesenrad: Das Riesenrad

function riesenrad(level: Level, rng: Rng): Draft {
  const R = pick(rng, [10, 20, 30]);
  const M = R + 2;
  const T = pick(rng, [6, 8, 9, 10, 12, 15, 18]);
  const p = level === 1 ? pick(rng, [0.2, 0.4, 0.5, 0.6, 0.8]) : level === 2 ? pick(rng, [0.3, 0.6, 0.7]) : pick(rng, [0.3, 0.5, 0.6, 0.7]);
  const H = M + p * R;
  const phi = acosD(-p);
  const above = T * (360 - 2 * phi) / 360;
  const unitSec = level === 3;
  const intro = text(`Ein Riesenrad hat den Radius ${R} m. Sein Mittelpunkt liegt ${M} m über dem Boden. Eine Runde dauert ${T} Minuten, die Fahrt beginnt unten. Die Höhe nach t Minuten ist h(t) = ${M} − ${R} · cos(360° · t : ${T}) in Metern.`);
  const s1 = S(`Wie groß muss cos(360° · t : ${T}) sein, damit man genau ${fmt(H)} m hoch ist?`, [intro,
    line(`cos(360° · t : ${T}) = `, num(-p, { width: 5, mistakes: [mr(p, "Setze deinen Wert in die Formel ein. Kommt die gesuchte Höhe heraus?", 0), mr((H - M) / M, "Du hast durch die Mittelhöhe geteilt. Die Schwankung der Höhe ist der Radius.", 0)] }))],
    `Setze h(t) = ${fmt(H)} in die Formel ein und stelle nach dem Kosinus um.`, "Wie weit liegt die gesuchte Höhe über oder unter der Mitte, und wie hängt das mit dem Radius zusammen?",
    [wl("Gleichung", `${fmt(H)} = ${M} − ${R} · cos(…) ergibt ${R} · cos(…) = ${M} − ${fmt(H)}.`, undefined, [`cos(…) = (${M} − ${fmt(H)}) : ${R} = ${fmt(-p)}`])]);
  const s2 = S(`Bestimme mit dem Taschenrechner den Winkel (in Grad zwischen 0° und 180°), dessen Kosinus ${fmt(-p)} ist. Runde auf Zehntel.`,
    [text("Stelle den Taschenrechner auf DEG (Grad)."), line("Winkel: ", rgap(phi, 1, [mr(acosD(p), "Du hast das Vorzeichen übersehen: Der Kosinus ist negativ, der Winkel liegt über 90°.", 0)], { unit: "°", width: 6 }))],
    "Du brauchst die Umkehrfunktion des Kosinus (cos⁻¹ oder arccos).", "Welche Taste liefert aus dem Kosinuswert den Winkel? Auf welche Einheit muss der Rechner stehen?",
    [wl("Winkel", `Der Kosinus ist negativ, also liegt der Winkel zwischen 90° und 180°.`, undefined, [`arccos(${fmt(-p)}) ≈ ${fmt(r1(phi))}°`])]);
  const s3 = S(unitSec ? "Wie lange ist man pro Fahrt über dieser Höhe? Rechne in ganzen Sekunden." : level === 2 ? "Wie viele Minuten pro Fahrt ist man unter dieser Höhe? Runde auf Zehntel." : "Wie viele Minuten pro Fahrt ist man über dieser Höhe? Runde auf Zehntel.",
    [text(level === 2 ? `Man ist unter ${fmt(H)} m, solange der Kosinus größer als ${fmt(-p)} ist.` : `Man ist über ${fmt(H)} m, solange der Kosinus kleiner als ${fmt(-p)} ist.`),
      line(level === 2 ? "Zeit unter dieser Höhe: " : "Zeit über dieser Höhe: ", unitSec
        ? num(Math.round(above * 60), { width: 5, unit: "s", signed: false, decimal: false, tolerance: 2, mistakes: [mr(Math.round(T * 60 * (phi * 2) / 360), "Das ist die Zeit unterhalb dieser Höhe. Gefragt ist die Zeit darüber.", 0)] })
        : level === 2 ? rgap(T - above, 1, [mr(above, "Das ist die Zeit oberhalb dieser Höhe. Gefragt ist die Zeit darunter.", 0)], { unit: "min", width: 5, roundSlack: 1 }) : rgap(above, 1, [mr(T * (phi * 2) / 360, "Das ist die Zeit unterhalb dieser Höhe. Gefragt ist die Zeit darüber.", 0)], { unit: "min", width: 5, roundSlack: 1 }))],
    `Ein voller Umlauf mit 360° dauert ${T} Minuten. Für welche Winkel ist der Kosinus ${level === 2 ? "größer" : "kleiner"} als ${fmt(-p)}?`, "Welchen Teil von 360° machen diese Winkel aus? Welcher Teil der Umlaufzeit ist das?",
    [wl("Winkelbereich", level === 2 ? `Unter der Höhe ist man bei Winkeln unter ${fmt(r1(phi))}° und über ${fmt(r1(360 - phi))}°. Zusammen sind das ${fmt(r1(2 * phi))}°.` : `Zwischen ${fmt(r1(phi))}° und ${fmt(r1(360 - phi))}° sind es ${fmt(r1(360 - 2 * phi))}°.`, undefined, [level === 2 ? `${fmt(r1(2 * phi))} : 360 · ${T} min ≈ ${fmt(r1(T - above))} min` : `${fmt(r1(360 - 2 * phi))} : 360 · ${T} min ≈ ${fmt(r1(above))} min${unitSec ? `. In Sekunden mit dem genauen Winkel: ${fmt(Math.round(above * 60))} s` : ""}`])]);
  return { steps: [s1, s2, s3] };
}

// ===========================================================================
// knobel-per-hafen: Das Hafenfenster

function hafen(level: Level, rng: Rng): Draft {
  const T = 12;
  const s0 = pick(rng, [1, 2, 3, 4, 5, 6]);
  const c = pick(rng, level === 3 ? [0.3, 0.6, 0.8, 0.9] : [0.5, 0.5, 0.6, 0.8]);
  // Amplitude 2 oder 3 m (ohne zusätzlichen Zufallszug)
  const A = c === 0.5 ? pick(rng, [2, 4]) : s0 % 2 ? 2 : 3;
  const M = pick(rng, [5, 6, 7]) + (c === 0.5 ? 0 : 6);
  const H = M + A * c;
  const x1 = asinD(c), x2 = 180 - x1;
  const t1 = (x1 * T) / 360, t2 = (x2 * T) / 360;
  const intro = text(`Der Wasserstand im Hafen ist h(t) = ${M} + ${A} · sin(360° · t : ${T}). Dabei ist t die Zeit in Stunden nach ${s0} Uhr morgens, h in Metern. Ein Schiff braucht mehr als ${fmt(H)} m Wasser zum Auslaufen.`);
  const s1 = S(`Wie groß muss sin(360° · t : ${T}) sein, damit der Wasserstand genau ${fmt(H)} m ist?`, [intro, line(`sin(360° · t : ${T}) = `, num(c, { width: 4, signed: false, mistakes: [mr(H / A, "Zuerst muss die Mittellinie abgezogen werden: Der Sinus-Anteil ist der Wasserstand minus " + M + ".", 0)] }))],
    "Wie hoch liegt die gesuchte Höhe über dem Mittelwasserstand?", "Wie viel davon kommt von der Sinuswelle, und wie groß ist ihre Amplitude?",
    [wl("Gleichung", `${fmt(H)} = ${M} + ${A} · sin(…) ergibt sin(…) = (${fmt(H)} − ${M}) : ${A}.`, undefined, [`sin(…) = ${fmt(c)}`])]);
  const s2 = S(`Bestimme die beiden Winkel zwischen 0° und 180° mit sin(x) = ${fmt(c)}. Runde auf Zehntel.`, [text("Der Sinus hat zwischen 0° und 180° zwei Winkel mit demselben Wert. Der Taschenrechner nennt nur den kleineren."),
    line("kleinerer Winkel: ", rgap(x1, 1, [mr(x2, "Das ist der größere der beiden Winkel.", 0)], { unit: "°", width: 6 })), line("größerer Winkel: ", rgap(x2, 1, [mr(x1, "Das ist der Winkel, den der Taschenrechner nennt. Der zweite liegt symmetrisch dazu.", 0)], { unit: "°", width: 6 }))],
    "Der Taschenrechner liefert nur einen der beiden Winkel. Der andere liegt spiegelbildlich zur 90°-Linie.", "Wo liegt der zweite Winkel, wenn der Sinus symmetrisch zur 90°-Linie verläuft?",
    [wl("Zwei Winkel", "Der Sinus ist symmetrisch zu 90°: sin(x) = sin(180° − x).", undefined, [`x₁ = arcsin(${fmt(c)}) ≈ ${fmt(r1(x1))}°`, `x₂ = 180° − ${fmt(r1(x1))}° = ${fmt(r1(x2))}°`])]);
  const roundOne = c !== 0.5;
  const gp = (v: number, row: number): Inline[] => {
    if (!roundOne) return [g(v, row)];
    const tot = Math.round((s0 + v) * 60);
    return [num(Math.floor(tot / 60), { width: 2, signed: false, decimal: false, mistakes: [mr(Math.floor(v), `Die Zeit t beginnt um ${s0} Uhr. Gesucht ist die Uhrzeit.`, row)].filter((m) => m.value !== Math.floor(tot / 60)) }), " Uhr ", num(tot % 60, { width: 2, signed: false, decimal: false, tolerance: 1 }), " Minuten"];
  };
  const g = (v: number, row: number) => (roundOne
    ? rgap(s0 + v, 1, [mr(v, `Die Zeit t beginnt um ${s0} Uhr. Gesucht ist die Uhrzeit.`, row)], { unit: "Uhr", width: 5 })
    : num(s0 + v, { width: 3, signed: false, decimal: false, unit: "Uhr", mistakes: [mr(v, `Die Zeit t beginnt um ${s0} Uhr. Gesucht ist die Uhrzeit.`, row)] }));
  const s3 = S(`In welchem Zeitfenster zwischen ${s0} Uhr und ${s0 + T} Uhr darf das Schiff auslaufen?`, [text(`Winkel ${fmt(r1(x1))}° und ${fmt(r1(x2))}°. Die ganze Kurve (360°) dauert ${T} Stunden. Die Zeit t zählt ab ${s0} Uhr.`), line("von ", ...gp(t1, 0), " bis ", ...gp(t2, 0))],
    `Rechne den Winkel in Stunden um: Ein Winkel ist ein Teil von 360°, die Zeit derselbe Teil von ${T} Stunden. Danach kommt der Beginn ${s0} Uhr dazu.`, `Welchen Teil von 360° machen ${fmt(r1(x1))}° aus? Welcher Teil von ${T} Stunden ist das, und wann beginnt die Zählung?`,
    [wl("Winkel in Zeit", `Zeit = Winkel : 360° · ${T} h.`, undefined, [`${fmt(r1(x1))}° : 360° · ${T} = ${fmt(r1(t1))} h, also ${fmt(r1(t1 + s0))} Uhr`, `${fmt(r1(x2))}° : 360° · ${T} = ${fmt(r1(t2))} h, also ${fmt(r1(t2 + s0))} Uhr`])]);
  const s4 = S(`Zu welcher Zeit nach ${s0 + T} Uhr darf das Schiff noch einmal auslaufen?`, [text(`Der Wasserstand wiederholt sich nach ${T} Stunden.`), line("von ", ...gp(t1 + T, 0), " bis ", ...gp(t2 + T, 0))],
    `Die Periode ist ${T} Stunden. Was bedeutet das für das Zeitfenster am Nachmittag?`, "Wann wiederholt sich der Wasserstand?",
    [wl("Periode", `Nach ${T} Stunden wiederholt sich alles.`, undefined, [`${fmt(r1(t1 + s0))} + ${T} = ${fmt(r1(t1 + s0 + T))} Uhr`, `${fmt(r1(t2 + s0))} + ${T} = ${fmt(r1(t2 + s0 + T))} Uhr`])]);
  const total = 2 * (t2 - t1);
  const s5 = S("Wie viele Stunden pro Tag (24 Stunden) darf das Schiff insgesamt auslaufen? Runde auf Zehntel.", [line("Stunden pro Tag: ", rgap(total, 1, [mr(t2 - t1, "Das ist nur ein Zeitfenster. Es gibt zwei pro Tag.", 0)], { unit: "h", width: 5, roundSlack: 3 }))],
    "Wie lang ist ein Zeitfenster? Wie viele Zeitfenster hat ein Tag?", "Ein Zeitfenster ist die Differenz der beiden Zeiten. Es gibt zwei pro Tag.",
    [wl("Gesamtdauer", "Länge eines Fensters mal Anzahl der Fenster.", undefined, [`2 · (${fmt(Math.round(t2 * 100) / 100)} − ${fmt(Math.round(t1 * 100) / 100)}) ≈ ${fmt(r1(total))} h`])]);
  return { steps: level === 1 ? [s1, s2, s3] : level === 2 ? [s1, s2, s3, s4] : [s1, s2, s3, s4, s5] };
}

// ===========================================================================
// knobel-per-loesungen: Wie viele Lösungen?

type F = { name: "sin" | "cos"; c: number };
const val = (f: F, x: number) => (f.name === "sin" ? Math.sin((x * Math.PI) / 180) : Math.cos((x * Math.PI) / 180));
function solutions(f: F, max: number, from = 0): number[] {
  const out: number[] = [];
  for (let x = from; x <= max; x++) if (Math.abs(val(f, x) - f.c) < 1e-9) out.push(x);
  return out;
}
const calcValue = (f: F) => (f.name === "sin" ? asinD(f.c) : acosD(f.c));

function loesungen(level: Level, rng: Rng): Draft {
  const wrongHint = "Der Taschenrechner nennt nur eine Lösung. Die anderen findest du über die Symmetrie von Sinus oder Kosinus und über die Periode 360°.";
  const gaps = (xs: number[], rowOf: (i: number) => number) => xs.map((x, i) => line(`${i + 1}. Lösung: `, num(x, { width: 4, signed: false, decimal: false, unit: "°", mistakes: [mr(xs[(i + 1) % xs.length], "Ordne die Lösungen von klein nach groß. Das ist eine andere Lösung.", rowOf(i))].filter((m) => m.value !== x) })));
  if (level === 1 || level === 2) {
    const f: F = pick(rng, [{ name: "sin", c: 0.5 }, { name: "sin", c: -0.5 }, { name: "cos", c: 0.5 }, { name: "cos", c: -0.5 }]);
    const from = pick(rng, [45, 135, 225, 315]);
    const max = from + (level === 1 ? 360 : 720);
    const xs = solutions(f, max, from);
    const eq = `${f.name}(x) = ${fmt(f.c)}`;
    const calc = Math.round(calcValue(f));
    const first = S(`Löse ${eq} für ${fmt(from)}° ≤ x ≤ ${fmt(max)}°. Gib die Lösungen von klein nach groß an.`, [text(`Der Taschenrechner nennt als Lösung x = ${fmt(calc)}°. Das ist nicht die einzige.`), ...gaps(xs, () => 0)],
      "Wie viele Winkel pro Umlauf von 360° gehören zum selben Wert? Wo liegt der zweite?",
      "Wo liegt der zweite Winkel in einem Umlauf? Was ändert sich in jedem weiteren Umlauf?",
      [wl("Zwei Lösungen pro Umlauf", f.name === "sin" ? "Sinus: x und 180° minus x, also zwei Winkel pro Umlauf von 360°." : "Kosinus: x und 360° minus x, also zwei Winkel pro Umlauf von 360°.", undefined, [`Lösungen: ${xs.map(fmt).join("°, ")}°`])]);
    const f2: F = pick(rng, [{ name: pick(rng, ["sin", "cos"] as const), c: 1 }, { name: pick(rng, ["sin", "cos"] as const), c: -1 }, { name: pick(rng, ["sin", "cos"] as const), c: 0 }, { name: pick(rng, ["sin", "cos"] as const), c: 2 }]);
    const xs2 = solutions(f2, max, from);
    const eq2 = `${f2.name}(x) = ${fmt(f2.c)}`;
    const count = S(`Wie viele Lösungen hat ${eq2} zwischen ${fmt(from)}° und ${fmt(max)}°?`, [line("Es gibt ", num(xs2.length, { width: 2, signed: false, decimal: false, mistakes: [mr(xs.length, "Das ist die Zahl für die Gleichung aus dem ersten Schritt. Hier steht ein anderer Wert rechts.", 0)].filter((m) => m.value !== xs2.length) }), " Lösungen.")],
      "Wie oft erreicht die Kurve in einem Umlauf diesen Wert? Gibt es Sonderfälle?", "Wo liegen der höchste Wert, der tiefste Wert und die Nullstellen der Kurve?",
      [wl("Zählen", xs2.length === 0 ? "Der Wert liegt außerhalb des Wertebereichs von −1 bis 1. Es gibt keine Lösung." : `${xs2.length} Lösungen: ${xs2.map(fmt).join("°, ")}°.`)]);
    return { steps: [first, count] };
  }
  const f: F = pick(rng, [{ name: "sin", c: 0.5 }, { name: "sin", c: 0 }, { name: "sin", c: 1 }, { name: "sin", c: -1 }, { name: "sin", c: -0.5 }, { name: "cos", c: 0.5 }, { name: "cos", c: 0 }, { name: "cos", c: -1 }, { name: "cos", c: 1 }, { name: "cos", c: -0.5 }]);
  const from3 = pick(rng, [45, 135, 225, 315]);
  const max = from3 + 1080;
  const xs = solutions(f, max, from3);
  const eq = `${f.name}(x) = ${fmt(f.c)}`;
  return {
    steps: [
      S(`Wie viele Lösungen hat ${eq} zwischen ${fmt(from3)}° und ${fmt(max)}°?`, [text("Der Taschenrechner nennt nur eine Lösung. Der Bereich umfasst drei Umläufe."), line("Anzahl: ", num(xs.length, { width: 2, signed: false, decimal: false, mistakes: [mr(1, wrongHint, 0), mr((max - from3) / 180, "Prüfe, wie viele Lösungen es pro Umlauf wirklich gibt. Bei höchstem oder tiefstem Wert fallen die zwei Winkel zusammen.", 0)].filter((m) => m.value !== xs.length) }))],
        "Wie oft erreicht die Kurve den Wert in einem Umlauf?", "Wie oft trifft die Kurve die Gerade y = " + fmt(f.c) + " in drei Umläufen? Gibt es Sonderfälle?",
        [wl("Zählen", `Lösungen: ${xs.map(fmt).join("°, ")}°.`)]),
      S("Wie groß ist die größte Lösung in diesem Bereich?", [line("Größte Lösung: ", num(xs[xs.length - 1], { width: 5, signed: false, decimal: false, unit: "°", mistakes: [mr(xs[xs.length - 2], "Das ist die zweitgrößte Lösung.", 0), mr(xs[xs.length - 1] + 360, "Diese Lösung liegt außerhalb des Bereichs.", 0)].filter((m) => m.value !== xs[xs.length - 1]) }))],
        "Wo liegt die letzte Lösung vor dem Ende des Bereichs?", "Welche Lösungen aus dem ersten Umlauf wiederholen sich in den weiteren Umläufen?",
        [wl("Größte Lösung", `Die Lösungen sind ${xs.map(fmt).join("°, ")}°. Die größte ist ${fmt(xs[xs.length - 1])}°.`)]),
      S("Warum nennt der Taschenrechner nur eine Lösung?", [pickOne(rng, "Er liefert nur den Winkel aus dem Hauptbereich, die anderen muss man finden.", [
        ["Er liefert den Winkel im Bogenmaß, deshalb fehlen die anderen Lösungen.", "Das Bogenmaß ändert nur die Einheit. Auch dort nennt der Rechner zu einem Wert nur einen Winkel."],
        ["Der Sinus lässt sich nicht umkehren, deshalb nennt der Rechner nur eine Näherung.", "Auf einem Teilbereich lässt sich der Sinus umkehren. Deshalb liefert der Rechner genau einen Winkel."],
        ["Die anderen Lösungen liegen außerhalb des Bereichs, den der Rechner anzeigen kann.", "Der Rechner kann auch große Winkel anzeigen. Zu einem Wert gibt er aber immer nur einen einzigen aus."],
      ], 0)], "Wie viele Winkel gehören zum selben Sinus oder Kosinus?", "Wie oft wiederholt sich die Kurve in dem Bereich?", [wl("Umkehrfunktion", "Der Taschenrechner liefert einen Winkel aus dem Hauptbereich. Alle anderen Lösungen entstehen durch Spiegeln und durch Addieren von 360°.")]),
    ],
  };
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
  const timeStep = S(`Nach wie vielen Minuten ab ${clock}:00 Uhr stehen die Zeiger ${mode.name}? Runde auf Hundertstel.`,
    [text(begin), text(rel),
      line("Nach ", rgap(t, 2, [mr(d / 6, "Das wäre richtig, wenn der Stundenzeiger stillstünde. Er bewegt sich aber auch.", 0)], { unit: "min", width: 6, roundSlack: 1 }))],
    "Wie viel Grad pro Minute gewinnt der Minutenzeiger auf den Stundenzeiger?", "Welchen Winkel hat jeder Zeiger nach t Minuten? Wie groß muss der Unterschied dann sein?",
    [wl("Gleichung", `Der Minutenzeiger startet bei 0°, der Stundenzeiger bei ${start}°. Der Minutenzeiger gewinnt 5,5° pro Minute. Er muss ${d}° aufholen.`, undefined, [`5,5 · t = ${d}`, `t = ${d} : 5,5 ≈ ${fmt(Math.round(t * 100) / 100)} Minuten`])]);
  const HH = pick(rng, [12, 24]);
  const cnt = (mode.count * HH) / 12;
  const countStep = S(`Wie oft stehen die Zeiger in ${HH} Stunden ${level === 3 ? "im rechten Winkel" : mode.name}?`, [text(`Der Anfang und das Ende der ${HH} Stunden zählen zusammen nur einmal.`),
    line("Anzahl: ", num(cnt, { width: 3, signed: false, decimal: false, mistakes: [mr(HH, "Die Zeiger stehen nicht stündlich so zueinander. Wie lange dauert es von einem Mal bis zum nächsten?", 0), mr(cnt === 11 ? 22 : cnt / 2, "Prüfe, wie oft der Minutenzeiger in 12 Stunden den Stundenzeiger überholt und wie oft dabei der gesuchte Abstand vorkommt.", 0)] }))],
    "Wie viele volle Umläufe schafft der Minutenzeiger in dieser Zeit, wie viele der Stundenzeiger?", "Wie oft überholt der schnellere Zeiger den langsameren? Wie oft kommt der gesuchte Abstand bei einer Überholung vor?",
    [wl("Zählen", mode.count === 22 ? `Bei jedem Überholvorgang steht der Zeigerabstand zweimal bei 90°, einmal davor und einmal danach. Das ergibt ${cnt} Mal in ${HH} Stunden.` : `Der Minutenzeiger überholt den Stundenzeiger ${cnt}-mal in ${HH} Stunden. Genauso oft kommt der gesuchte Abstand vor.`)]);
  return { steps: [speedStep, timeStep, countStep] };
}

// ===========================================================================

export const knobelK10PeriodischBlocks: BlockDef[] = [
  block("knobel-per-riesenrad", riesenrad),
  block("knobel-per-hafen", hafen),
  block("knobel-per-loesungen", loesungen),
  block("knobel-per-zeiger", zeiger),
];
