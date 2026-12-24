// Generatoren Jahrgang 12, Wellenmodell des Lichtes, Paket A: Doppelspalt (Bild, Gleichung, Herleitung, Einflüsse) und optisches Gitter
// (Gitterspektren, Vergleich, weißes Licht, Spurabstand einer Speicherscheibe). Schirmbilder sind Intensitätskurven im Koordinatensystem,
// die Zeiger kommen aus dem Format „zeiger“. Das Gitterspektrum wird an einem eigenen Schirmbild abgelesen (ohne verratende Anzeigen).
import type { BlockDef, Content, Level, Step } from "../types";
import { step, intro, wahl, zg, zahlGap, zahlText, tabelle, type ZahlFehler } from "../physik/formatkit";
import { gleichungMath } from "../physik/formelLatex";
import { zeigerVektor } from "../physik/zeigercheck";
import { sortMatches } from "@schule/luecken/src/content/check";
import { block, between, herleitungStufen, pick, pickN, rund, shuffled, type Gen } from "./jg12-kit";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",");
const grad = (rad: number) => (rad * 180) / Math.PI;
const texZ = (v: number, stellen = 4) => zahlText(v, stellen).replace(",", "{,}");
/** Winkel ohne Zwischenraum vor dem Gradzeichen */
const winkelTex = (v: number, sym: string, stellen = 3) => `$${sym} = ${texZ(v, stellen)}^{\\circ}$`;

/** Typische Fehlwerte: nur die, die deutlich außerhalb der Toleranz der Lösung liegen und sich voneinander unterscheiden */
function fz(soll: number, tol: number, kandidaten: [number, string][]): ZahlFehler[] {
  const genommen: ZahlFehler[] = [];
  const abstand = Math.max(tol * 2, Math.abs(soll) * 1e-6, 1e-9);
  for (const [wert, frage] of kandidaten) {
    const w = rund(wert, 4);
    if (!Number.isFinite(w) || Math.abs(w - soll) <= abstand || genommen.some((g) => Math.abs(g.wert - w) <= abstand)) continue;
    genommen.push({ wert: w, frage });
  }
  return genommen;
}
/** dasselbe für Größenfelder (relative Toleranz) */
const fg = (soll: number, rel: number, kandidaten: [number, string][]) => fz(soll, rel * Math.abs(soll), kandidaten).map((f) => ({ value: f.wert, message: f.frage }));

/** Zahl für ein Größenfeld */
const groesse = (answer: number, unit: string, label: string, units: string[], relTolerance = 0.02, fehler?: { value: number; message: string }[]): Content =>
  ({ t: "groesse", draw: { gap: "groesse", answer, unit, unitMode: "any", relTolerance, label, units, ...(fehler ? { fehler } : {}) } });
const zeile = (...parts: (string | ReturnType<typeof zahlGap>)[]): Content => ({ t: "text", parts });

// ---------------------------------------------------------------------------
// Schirmbilder

/** Intensitätsbild eines Doppelspalts: Mitte bei m, Abstand benachbarter Maxima s, deutliche Abschwächung nach außen (Nachbarn der Mitte 20 % niedriger) */
const doppelspaltFn = (m: number, s: number) => `cos(pi*(x-(${m}))/${s})^2*exp(-((x-(${m}))/(${rund(2.1 * s, 4)}))^2)`;

interface Marke { at: [number, number]; label: string; place?: "n" | "ne" | "nw" }

function schirmbild(opt: { fn: string; xMin: number; xMax: number; xStep: number; xLabelEvery: number; einheit: string; yMax?: number; points?: Marke[]; lines?: { points: [number, number][]; dashed?: boolean }[]; place?: { label: string; x: number }[] }): Content {
  const yMax = opt.yMax ?? 1.1;
  const hoehen = Array.from({ length: Math.round(yMax * 10) }, (_, i) => Number(((i + 1) / 10).toFixed(1)));
  return {
    t: "coord", xMin: opt.xMin, xMax: opt.xMax, xStep: opt.xStep, xLabelEvery: opt.xLabelEvery, yMin: 0, yMax, yStep: 0.1, yNumbers: false, grid: true,
    xLabel: `$x$ in ${opt.einheit}`, yLabel: "$I$", graphs: [{ fn: opt.fn, domain: [opt.xMin, opt.xMax] }],
    ...(opt.points ? { points: opt.points } : {}),
    ...(opt.lines ? { lines: opt.lines } : {}),
    ...(opt.place ? { place: opt.place.map((p) => ({ gap: "gridpoint" as const, label: p.label, answer: [p.x, 0] as [number, number], accept: hoehen.map((y): [number, number] => [p.x, y]) })) } : {}),
  } as Content;
}

/** Gitterpunkt auf der Linie y = 1: richtig ist die Stelle x, die Höhe zählt nicht */
const punkt = (label: string, x: number) => ({ gap: "gridpoint" as const, label, answer: [x, 1] as [number, number], accept: [[x, 0], [x, 2]] as [number, number][] });

/** Kurve eines N-fach-Spalts (nur Gitterfunktion, Höhe der Hauptmaxima 1); zwei Hauptmaxima bei 0 und 1 */
const gitterFn = (n: number) => `(sin(${n}*pi*(x+0.0003))/(${n}*sin(pi*(x+0.0003))))^2`;
const gitterBild = (n: number): Content =>
  ({ t: "coord", xMin: -0.2, xMax: 1.2, xStep: 0.05, xLabelEvery: 10, yMin: 0, yMax: 1.2, yStep: 0.15, yNumbers: false, grid: false, xLabel: "$x$", yLabel: "$I$", graphs: [{ fn: gitterFn(n), domain: [-0.2, 1.2] }] }) as Content;

/** Mehrere Gitterkurven übereinander in einem Diagramm (von oben nach unten), jede mit eigener Grundlinie und Namen */
function gitterStapel(spalte: number[], namen: string[]): Content {
  const hoehe = 1.3;
  const basis = spalte.map((_, i) => rund((spalte.length - 1 - i) * hoehe, 3));
  return {
    t: "coord", xMin: -0.2, xMax: 1.45, xStep: 0.05, xLabelEvery: 10, yMin: 0, yMax: rund(spalte.length * hoehe, 3), yStep: 0.26, yNumbers: false, grid: false,
    xLabel: "$x$", yLabel: "$I$",
    hlines: basis.map((y, i) => ({ y, label: namen[i]!, color: "muted" as const, solid: true })),
    graphs: spalte.map((n, i) => ({ fn: `${basis[i]!}+${gitterFn(n)}`, domain: [-0.2, 1.2] as [number, number] })),
  } as Content;
}

// ---------------------------------------------------------------------------
// lichtw-doppelspalt-bild

/** [Mitte, Abstand der Maxima]: die Mitte liegt nicht fest in der Bildmitte */
const BILD_LAGEN: [number, number][] = [
  ...[6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map((m): [number, number] => [m, 2]),
  ...[8, 9, 10, 11, 12, 13, 14, 15, 16].map((m): [number, number] => [m, 4]),
];

const bild1: Gen = (rng) => {
  const [m, s] = pick(rng, BILD_LAGEN);
  const fn = doppelspaltFn(m, s);
  const bild = (place: { label: string; x: number }[], points?: Marke[], yMax?: number) => schirmbild({ fn, xMin: 0, xMax: 24, xStep: 1, xLabelEvery: 4, einheit: "cm", place, ...(points ? { points } : {}), ...(yMax ? { yMax } : {}) });
  return {
    context: `Mitte ${m}, Abstand ${s}`,
    intro: intro("Licht aus einem Laser fällt durch einen Doppelspalt auf einen Schirm. Das Bild zeigt die Helligkeit $I$ längs des Schirms."),
    steps: [
      step("Setze den Punkt A an das Maximum 0. Ordnung.", [bild([{ label: "A", x: m }])],
        "Die Helligkeit nimmt nach beiden Seiten gleichmäßig ab. Welches Maximum ist am höchsten?",
        `Das Maximum 0. Ordnung ist das hellste und liegt in der Mitte des Musters, hier bei $x = ${m}\\,\\mathsf{cm}$.`),
      step("Setze B auf das erste Minimum rechts von der Mitte und C auf das Maximum 2. Ordnung links.",
        [bild([{ label: "B", x: m + s / 2 }, { label: "C", x: m - 2 * s }], [{ at: [m, 1.1], label: "0", place: "n" }], 1.3)],
        "Ein Minimum ist eine dunkle Stelle zwischen zwei Maxima. Wie zählst du die Maxima von der Mitte aus?",
        `Das erste Minimum liegt halb so weit von der Mitte wie das 1. Maximum: $x = ${m + s / 2}\\,\\mathsf{cm}$. Das Maximum 2. Ordnung links liegt bei $x = ${m - 2 * s}\\,\\mathsf{cm}$.`),
    ],
  };
};

const bild2: Gen = (rng) => {
  const m = 12;
  const s = 4;
  const kandidaten = [-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2];
  const gewaehlt = pickN(rng, kandidaten, 3).sort((a, b) => a - b);
  const namen = ["P", "Q", "R"];
  const points: Marke[] = gewaehlt.map((k, i) => ({ at: [m + k * s, 1.1], label: namen[i]!, place: "n" }));
  const lines = gewaehlt.map((k) => ({ points: [[m + k * s, 0], [m + k * s, 1.1]] as [number, number][], dashed: true }));
  const fn = doppelspaltFn(m, s);
  const rows = gewaehlt.map((k, i) => {
    const art = Number.isInteger(k) ? "Maximum" : "Minimum";
    const andere = art === "Maximum" ? "Minimum" : "Maximum";
    const options = ["Maximum", "Minimum"];
    const g = Math.abs(k);
    return [
      [namen[i]!],
      [{ gap: "select" as const, options, answer: options.indexOf(art), mistakes: [{ option: options.indexOf(andere), message: "Ist die Kurve an dieser Stelle oben oder unten?" }] }],
      [zahlGap(g, { decimal: true, fehler: fz(g, 0, [
        [g * 2, "Wie weit ist es in Wellenlängen von einem Maximum bis zum nächsten?"],
        [g / 2, "Ein ganzer Abstand von Maximum zu Maximum gehört zu einer ganzen Wellenlänge. Zählst du halb?"],
        [g + 0.5, "Zähle noch einmal von der Mitte aus. Wo ist der Gangunterschied null?"],
        [s * g, "Gefragt ist der Gangunterschied in Wellenlängen, nicht die Strecke auf dem Schirm."],
      ]) })],
    ];
  });
  return {
    context: `Punkte ${gewaehlt.join(" ")}`,
    intro: intro("Am Doppelspalt entsteht auf dem Schirm das gezeigte Muster. Die Punkte P, Q und R liegen an hellen oder dunklen Stellen."),
    steps: [
      step("Lies für jeden Punkt ab, ob er auf einem Maximum oder Minimum liegt, und gib den Gangunterschied als Vielfaches von $\\lambda$ an.",
        [schirmbild({ fn, xMin: 0, xMax: 24, xStep: 1, xLabelEvery: 4, einheit: "cm", yMax: 1.3, lines, points: [...points, { at: [m, 1.25], label: "Mitte", place: "n" }] }),
          tabelle(["Punkt", "Art", "$\\Delta s$ in $\\lambda$"], rows, true)],
        "Zähle von der Mitte aus. Um welchen Teil einer Wellenlänge wächst der Gangunterschied von einem Maximum zum nächsten Minimum?",
        gewaehlt.map((k, i) => `${namen[i]}: ${Number.isInteger(k) ? "Maximum" : "Minimum"}, $\\Delta s = ${String(Math.abs(k)).replace(".", "{,}")} \\cdot \\lambda$`).join("\n")),
    ],
  };
};

/** Gangunterschied in Zwölfteln von λ (ohne ganze und halbe Vielfache) und Länge eines Zeigers in Kästchen */
const ZEIGER_FAELLE: [number, number][] = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 19, 20, 21, 22, 23].flatMap((z): [number, number][] => [[z, 2], [z, 3]]);
const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a);

const bild3: Gen = (rng) => {
  const [zw, l] = pick(rng, ZEIGER_FAELLE);
  const t = ggt(zw, 12);
  const z = zw / t, n = 12 / t;
  const teil = zw / 12;
  const phase = 30 * zw;
  const zielPhase = phase % 360;
  const ds = `\\frac{${z === 1 ? "" : z}\\lambda}{${n}}`;
  const [ax, ay] = zeigerVektor(l, phase);
  const res: [number, number] = [rund(l + ax, 4), rund(ay, 4)];
  const anteil = rund(Math.cos(Math.PI * teil) ** 2, 4);
  const szene = { radius: 2 * l, pfeile: [{ name: "Z_1", von: [0, 0] as [number, number], dx: l, dy: 0, farbe: 1 as const }], snapWinkel: 15 };
  return {
    context: `Δs ${z}/${n}, ${l}`,
    intro: intro(`Am Punkt P auf dem Schirm kommen die Wellen von zwei Spalten mit dem Gangunterschied $\\Delta s = ${ds}$ an. Zeiger $Z_1$ gehört zur Welle aus dem ersten Spalt.`),
    steps: [
      step("Der zweite Zeiger ist gegenüber dem ersten entgegen dem Uhrzeigersinn weitergedreht. Um wie viel Grad? Gib den Winkel zwischen 0° und 360° an.",
        [zeile("$\\Delta\\varphi =$ ", zahlGap(zielPhase, { unit: "°", fehler: fz(zielPhase, 0, [
          [phase, "Ein voller Umlauf ändert die Stellung nicht. Welcher Winkel zwischen 0° und 360° zeigt in dieselbe Richtung?"],
          [zielPhase / 2, "Zu einer ganzen Wellenlänge gehört ein voller Kreis. Wie viel Grad hat er?"],
          [teil * 180, "Zu einer ganzen Wellenlänge gehört ein voller Kreis. Wie viel Grad hat er?"],
          [360 - zielPhase, "In welche Richtung zählt die Phase? Gegen den Uhrzeigersinn."],
        ]) }))],
        "Welcher Winkel gehört zu einem Gangunterschied von einer ganzen Wellenlänge?",
        phase > 360
          ? `$\\Delta\\varphi = \\frac{\\Delta s}{\\lambda} \\cdot 360^{\\circ} = ${phase}^{\\circ}$. Nach einem vollen Umlauf steht der Zeiger wie bei $${zielPhase}^{\\circ}$.`
          : `$\\Delta\\varphi = \\frac{\\Delta s}{\\lambda} \\cdot 360^{\\circ} = ${phase}^{\\circ}$.`),
      step("Zeichne den zweiten Zeiger $Z_2$ an die Spitze von $Z_1$ und dann den resultierenden Zeiger.",
        [{
          t: "zeiger", szene,
          draw: {
            gap: "zeiger",
            ziele: [
              { name: "Z_2", von: [l, 0], dx: ax, dy: ay, fest: true, kreis: true },
              { name: "Z_{res}", von: [0, 0], dx: res[0], dy: res[1], fest: true },
            ],
            fehler: [{ pfeil: 1, dx: 2 * l, dy: 0, message: "Du hast die Längen einfach addiert. Zeigen beide Zeiger in dieselbe Richtung?" }],
          },
        }],
        "Wo endet $Z_1$? Von dort aus zeigt $Z_2$ mit seiner Phase weiter.",
        `$Z_2$ ist um ${zielPhase} Grad gegen $Z_1$ gedreht und beginnt an dessen Spitze. Der resultierende Zeiger reicht vom Anfang bis zum Ende der Kette.`),
      step("Wie hell ist der Punkt P im Vergleich zu einem Maximum? Gib den Anteil $\\frac{I}{I_{max}}$ an.",
        [zeile("$\\frac{I}{I_{max}} =$ ", zahlGap(anteil, { decimal: true, tolerance: 0.02, fehler: fz(anteil, 0.02, [
          [Math.abs(Math.cos(Math.PI * teil)), "Die Helligkeit wächst mit dem Quadrat der Zeigerlänge. Hast du quadriert?"],
          [Math.hypot(...res) / l, "Vergleiche mit der Länge beim Maximum und bedenke: Die Helligkeit wächst mit dem Quadrat der Länge."],
          [1 - anteil, "Ist die Kette an dieser Stelle lang oder kurz? Passt dein Anteil dazu?"],
          [(Math.hypot(...res) / l) ** 2, "Beim Maximum ist der Zeiger zwei Einzelzeiger lang. Womit vergleichst du?"],
        ]) }))],
        "Wie lang wäre der resultierende Zeiger bei einem Maximum? Die Helligkeit ist zum Quadrat der Länge proportional.",
        `Beim Maximum ist der Zeiger ${2 * l} Kästchen lang. Also ist $\\frac{I}{I_{max}} = \\left(\\frac{|Z_{res}|}{${2 * l}}\\right)^{2} = ${texZ(anteil, 3)}$.`),
    ],
  };
};

// ---------------------------------------------------------------------------
// lichtw-doppelspalt-formel

const formel1: Gen = (rng) => {
  const lam = pick(rng, [450, 488, 532, 590, 633, 650]);
  const g = pick(rng, [0.2, 0.25, 0.3, 0.4, 0.5]);
  const e = pick(rng, [2, 2.5, 3, 4]);
  const k = between(rng, 2, 4);
  const a = rund((k * lam * 1e-9 * e * 1e3) / (g * 1e-3), 3);
  const tanA = a / (e * 1000);
  const lamErg = rund((g * 1e-3 * Math.sin(Math.atan(tanA))) / k * 1e9, 3);
  const tanR = rund(tanA, 3);
  return {
    context: "Doppelspalt am Laser",
    intro: intro(`Ein Laser beleuchtet einen Doppelspalt mit ${zg(g, "mm", "g")}. Auf dem Schirm im Abstand ${zg(e, "m", "e")} liegt das Maximum ${k}. Ordnung ${zg(a, "mm", `a_${k}`)} neben der Mitte.`),
    steps: [
      step(`Wie groß ist $\\tan(\\alpha_{${k}})$ im Dreieck aus Schirmabstand und Abstand des Maximums?`,
        [zeile(`$\\tan(\\alpha_{${k}}) =$ `, zahlGap(tanR, { decimal: true, relTolerance: 0.02, fehler: fz(tanR, tanR * 0.02, [
          [a / e, "Beide Längen brauchen dieselbe Einheit. In welcher Einheit steht der Schirmabstand?"],
          [(e * 1000) / a, "Welche Seite liegt dem Winkel gegenüber, welche liegt an?"],
          [a / (e * 100), "Wie viele Millimeter hat ein Meter?"],
          [grad(Math.atan(tanA)), "Gefragt ist der Tangens selbst, nicht der Winkel."],
        ]) }))],
        "Welche Seite liegt dem Winkel gegenüber, welche liegt an? Achte auf gleiche Einheiten.",
        `$\\tan(\\alpha_{${k}}) = \\frac{a_{${k}}}{e} = \\frac{${texZ(a)}\\,\\mathsf{mm}}{${e * 1000}\\,\\mathsf{mm}}$.`),
      step("Die Winkel sind klein. Berechne die Wellenlänge des Lasers aus $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$.",
        [groesse(lamErg, "nm", "$\\lambda =$", ["nm", "µm", "m", "mm"], 0.02, fg(lamErg, 0.02, [
          [lamErg * k, "Der Gangunterschied gehört zu mehreren Wellenlängen. Zu wie vielen?"],
          [lamErg / k, "Steht die Ordnung im Zähler oder im Nenner, wenn du nach der Wellenlänge auflöst?"],
          [lamErg * k * k, "Wie oft passt die Wellenlänge in den Gangunterschied bei dieser Ordnung?"],
        ]))],
        "Bei kleinen Winkeln sind Sinus und Tangens fast gleich. Löse die Gleichung nach der Wellenlänge auf.",
        `$\\lambda = \\frac{g \\cdot \\sin(\\alpha_{${k}})}{${k}}$ ergibt ${zg(lamErg, "nm", "λ", 3)}.`),
    ],
  };
};

/** [λ in nm, e in m, g in mm] mit Abstand der Maxima Δa = λ·e/g zwischen 3 mm und 9 mm, auf halbe Millimeter glatt */
const ABSTAND_FAELLE: [number, number, number][] = [400, 450, 500, 550, 600, 650].flatMap((lam) =>
  [2, 3, 4, 5].flatMap((e) => [0.2, 0.25, 0.3, 0.4, 0.5, 0.6].map((g): [number, number, number] => [lam, e, g])))
  .filter(([lam, e, g]) => { const d = (lam * e) / g / 1000; return d >= 3 && d <= 9 && Math.abs(2 * d - Math.round(2 * d)) < 1e-9; });

const formel2: Gen = (rng) => {
  const [lam, e, g] = pick(rng, ABSTAND_FAELLE);
  const da = rund((lam * e) / g / 1000, 6);
  // zweiter Doppelspalt: Abstand auf dem Bild in ganzen Millimetern
  const da2 = pick(rng, [3, 4, 5, 6, 7, 8, 9].filter((v) => Math.abs(v - da) > 0.9));
  const g2 = rund((lam * e) / da2 / 1000, 3);
  return {
    context: `Δa ${da} ${da2}`,
    intro: intro(`Licht mit ${zg(lam, "nm", "λ")} fällt auf einen Doppelspalt mit ${zg(g, "mm", "g")}. Der Schirm ist ${zg(e, "m", "e")} entfernt.`),
    steps: [
      step("Wie groß ist der Abstand $\\Delta a$ zweier benachbarter Maxima auf dem Schirm?",
        [groesse(da, "mm", "$\\Delta a =$", ["mm", "cm", "m", "µm"], 0.02, fg(da, 0.02, [
          [2 * da, "Das ist der Abstand über zwei Ordnungen. Wie weit ist es von einer Ordnung zur nächsten?"],
          [da / 2, "Von Maximum zu Maximum ändert sich der Gangunterschied um eine ganze Wellenlänge, nicht um eine halbe."],
          [(lam * g) / e / 1000, "Wird das Muster bei größerem Spaltabstand breiter oder enger?"],
        ]))],
        "Die Winkel sind klein. Welcher Abstand gehört zu einem Gangunterschied von genau einer Wellenlänge?",
        `$\\Delta a = \\frac{\\lambda \\cdot e}{g}$ ergibt ${zg(da, "mm", "Δa", 3)}.`),
      step("Nun wird ein anderer Doppelspalt eingesetzt, alles andere bleibt. Lies den neuen Abstand der Maxima ab und berechne den neuen Spaltabstand.",
        [schirmbild({ fn: doppelspaltFn(0, da2), xMin: -18, xMax: 18, xStep: 1, xLabelEvery: 6, einheit: "mm" }),
          groesse(g2, "mm", "$g_{2} =$", ["mm", "µm", "m", "cm"], 0.02, fg(g2, 0.02, [
            [g, "Das ist der alte Spaltabstand. Das Muster hat sich aber geändert."],
            [g2 / 2, "Miss von einem Maximum bis zum direkt nächsten."],
            [g2 * 2, "Miss von einem Maximum bis zum direkt nächsten, nicht vom Maximum zum Minimum."],
            [(g * da2) / da, "Wird der Spaltabstand größer oder kleiner, wenn die Maxima weiter auseinanderrücken?"],
          ]))],
        "Lies den Abstand zweier benachbarter Maxima ab. Stelle dann die Gleichung für den Abstand nach dem Spaltabstand um.",
        `Im Bild ist $\\Delta a_{2} = ${da2}\\,\\mathsf{mm}$. $g_{2} = \\frac{\\lambda \\cdot e}{\\Delta a_{2}}$ ergibt ${zg(g2, "mm", "g_2", 3)}.`),
    ],
  };
};

/** [g in µm, λ in nm, k]: Abweichung der Näherung deutlich unter 1 % (0,4 bis 0,75 %) oder deutlich darüber (ab 1,5 %) */
const NAEHERUNG_FAELLE: [number, number, number][] = [
  [10, 500, 2], [10, 550, 2], [10, 600, 2], [5, 500, 1], [5, 550, 1], [6, 650, 1], [20, 650, 3], [12, 589, 2], [4, 450, 1], [8, 450, 2], [16, 532, 3], [7, 633, 1],
  [5, 600, 2], [3, 600, 1], [2, 532, 1], [4, 650, 2], [2, 650, 1], [1.6, 532, 1], [2.5, 600, 1], [8, 600, 3], [5, 500, 2], [6, 650, 2],
];

const formel3: Gen = (rng) => {
  const [g, lam, k] = pick(rng, NAEHERUNG_FAELLE);
  const e = pick(rng, [1, 1.5, 2, 3]);
  const sinA = (k * lam * 1e-9) / (g * 1e-6);
  const genau = rund(e * Math.tan(Math.asin(sinA)) * 100, 4);
  const naeh = rund(e * sinA * 100, 4);
  const abw = rund(((genau - naeh) / genau) * 100, 3);
  const ok = abw < 1;
  const gitter = g < 30;
  const tolA = 0.0015;
  return {
    context: `sin ${rund(sinA, 3)} e ${e}`,
    intro: intro(`Licht mit ${zg(lam, "nm", "λ")} trifft auf ${gitter ? `ein Gitter mit der Gitterkonstante ${zg(g, "µm", "g")}` : `einen Doppelspalt mit dem Spaltabstand ${zg(g, "µm", "g")}`}. Der Schirm ist ${zg(e, "m", "e")} entfernt, betrachtet wird die ${k}. Ordnung.`),
    steps: [
      step("Berechne den Abstand $a_{k}$ des Maximums exakt, mit vier gültigen Ziffern. Bestimme dazu zuerst den Winkel.",
        [groesse(genau, "cm", "$a_{k} =$", ["cm", "m", "mm", "µm"], tolA, fg(genau, tolA, [
          [naeh, "Du hast die Näherung benutzt. Hier ist der Tangens des Winkels verlangt."],
          [genau / k, "Welche Ordnung ist gefragt? Steckt sie in deiner Rechnung?"],
          [e * sinA, "In welcher Einheit ist der Schirmabstand, und in welcher gibst du den Abstand an?"],
        ]))],
        "Aus der Gleichung am Gitter folgt der Sinus des Winkels. Welche Funktion verbindet den Winkel mit Schirmabstand und Abstand?",
        `$\\sin(\\alpha) = \\frac{k \\cdot \\lambda}{g} = ${texZ(sinA)}$, $a_{k} = e \\cdot \\tan(\\alpha)$ ergibt ${zg(genau, "cm", "a_k", 4)}.`),
      step("Berechne den Abstand jetzt mit der Näherung $a_{k} \\approx e \\cdot \\sin(\\alpha_{k})$, mit vier gültigen Ziffern.",
        [groesse(naeh, "cm", "$a_{k} \\approx$", ["cm", "m", "mm", "µm"], tolA, fg(naeh, tolA, [
          [genau, "Das ist der exakte Wert. Womit ersetzt die Näherung den Tangens?"],
          [naeh / k, "Welche Ordnung ist gefragt? Steckt sie in deiner Rechnung?"],
        ]))],
        "Bei der Näherung ersetzt man den Tangens durch den Sinus.",
        `$a_{k} \\approx e \\cdot \\frac{k \\cdot \\lambda}{g}$ ergibt ${zg(naeh, "cm", undefined, 4)}.`),
      step("Um wie viel Prozent weicht die Näherung vom exakten Wert ab?",
        [zeile("Abweichung: ", zahlGap(abw, { unit: "%", decimal: true, tolerance: Math.max(0.06, abw * 0.06), fehler: fz(abw, Math.max(0.06, abw * 0.06), [
          [(genau - naeh), "Du hast den Unterschied der Längen. Gefragt ist der Anteil in Prozent."],
          [(genau - naeh) / genau, "Das ist der Anteil als Dezimalzahl. Wie wird daraus eine Prozentzahl?"],
          [(genau / naeh) * 100, "Gefragt ist nur der Unterschied zum exakten Wert, nicht das Verhältnis der beiden Werte."],
        ]) }))],
        "Bilde den Unterschied der beiden Werte und teile ihn durch den exakten Wert.",
        `$\\frac{a_{exakt} - a_{Näherung}}{a_{exakt}} \\cdot 100$ ergibt etwa ${zahlText(abw, 2)} %.`),
      step("Die Näherung gilt als brauchbar, wenn die Abweichung unter 1 % bleibt. Ist sie hier brauchbar, und welche Änderung macht die Abweichung kleiner?",
        [{ t: "text", parts: ["Die Näherung ist hier ", { gap: "select", options: ["brauchbar", "nicht brauchbar"], answer: ok ? 0 : 1, mistakes: [{ option: ok ? 1 : 0, message: "Vergleiche deine Abweichung mit der Grenze von 1 %." }] }, "."] },
          wahl(rng, gitter ? "eine größere Gitterkonstante $g$" : "ein größerer Spaltabstand $g$", [
            { text: "ein größerer Schirmabstand $e$", grund: "Der Schirmabstand kürzt sich beim Vergleich heraus. Was bestimmt, wie verschieden Sinus und Tangens sind?" },
            { text: "eine höhere Ordnung $k$", grund: "Bei höherer Ordnung wird der Winkel größer. Passen Sinus und Tangens dann besser zusammen?" },
            { text: "eine größere Wellenlänge $\\lambda$", grund: "Größere Wellenlängen werden stärker abgelenkt. Was folgt für den Winkel?" },
          ])],
        "Die Näherung hängt nur vom Winkel ab. Welche Änderung macht den Winkel kleiner?",
        `Die Abweichung ist ${ok ? "kleiner als 1 %, die Näherung ist brauchbar" : "größer als 1 %, man muss exakt rechnen"}. Je größer $g$, desto kleiner der Winkel und die Abweichung.`),
    ],
  };
};

// ---------------------------------------------------------------------------
// lichtw-doppelspalt-herleitung

type Ziel = "λ" | "g" | "a_k" | "e";
const ZIELE: Ziel[] = ["λ", "g", "a_k", "e"];
const ZIEL_TEXT: Record<Ziel, string> = { λ: "die Wellenlänge", g: "den Spaltabstand", a_k: "den Abstand von der Mitte", e: "den Schirmabstand" };
const ZIEL_TEX: Record<Ziel, string> = { λ: "\\lambda", g: "g", a_k: "a_{k}", e: "e" };

/** Versuchsaufbauten, für die dieselbe Geometrie gilt */
const AUFBAUTEN = [
  "Laserlicht fällt auf einen Doppelspalt mit dem Spaltabstand $g$, der Schirm steht im Abstand $e$ dahinter.",
  "Mikrowellen treffen auf zwei schmale Schlitze mit dem Abstand $g$, ein Empfänger fährt im Abstand $e$ dahinter entlang.",
  "Wasserwellen laufen durch zwei Öffnungen mit dem Abstand $g$ und werden im Abstand $e$ dahinter betrachtet.",
];

/** Skizze: links das Dreieck an den Spalten (parallele Strahlen), rechts die Lage auf dem Schirm */
const SKIZZE: Content = {
  t: "figure", width: 21, height: 10.5,
  items: [
    { k: "segment", from: [2, 0.2], to: [2, 2.8] }, { k: "segment", from: [2, 3.2], to: [2, 6.8] }, { k: "segment", from: [2, 7.2], to: [2, 10] },
    { k: "segment", from: [1, 3], to: [1, 7], label: "g" },
    { k: "segment", from: [2, 3], to: [7.2, 0], arrow: true }, { k: "segment", from: [2, 7], to: [8.9, 3], arrow: true },
    { k: "segment", from: [2, 3], to: [3.73, 6], dashed: true },
    { k: "segment", from: [2, 7], to: [3.73, 6], label: "Δs", color: "green" },
    { k: "right-angle", at: [3.73, 6], a: [2, 3], b: [8.9, 3] },
    { k: "angle", at: [2, 3], a: [2, 7], b: [3.73, 6], label: "αₖ", r: 1.6 },
    { k: "segment", from: [19, 0.2], to: [19, 10] },
    { k: "segment", from: [11, 5], to: [19, 5], label: "e", dashed: true },
    { k: "segment", from: [11, 5], to: [19, 0.4] },
    { k: "segment", from: [19.6, 5], to: [19.6, 0.4], label: "aₖ" },
    { k: "right-angle", at: [19, 5], a: [11, 5], b: [19, 0.4] },
    { k: "angle", at: [11, 5], a: [19, 5], b: [19, 0.4], label: "αₖ", r: 2.4 },
    { k: "point", at: [11, 5] }, { k: "point", at: [19, 0.4] },
  ],
} as Content;
const SKIZZE_TEXT = "Die Skizze zeigt links die beiden Spalte und rechts den Schirm: $a_{k}$ ist der Abstand des betrachteten Streifens von der Mitte, $\\alpha_{k}$ der Winkel dazu.";

const herleitungZeilen = (min: boolean, ziel: Ziel) => {
  const faktor = min ? "\\left(k - \\frac{1}{2}\\right)" : "k";
  const loes: Record<Ziel, string> = {
    λ: `\\lambda = \\frac{g \\cdot a_{k}}{e \\cdot ${faktor}}`,
    g: `g = \\frac{${faktor} \\cdot \\lambda \\cdot e}{a_{k}}`,
    a_k: `a_{k} = \\frac{${faktor} \\cdot \\lambda \\cdot e}{g}`,
    e: `e = \\frac{g \\cdot a_{k}}{${faktor} \\cdot \\lambda}`,
  };
  return [
    { tex: `$\\Delta s = ${faktor} \\cdot \\lambda$`, grund: min ? "Bedingung für Auslöschung: halbzahlige Vielfache der Wellenlänge" : "Bedingung für Verstärkung: ganze Vielfache der Wellenlänge" },
    { tex: "$\\Delta s = g \\cdot \\sin(\\alpha_{k})$", grund: "Rechtwinkliges Dreieck an den beiden Spalten" },
    { tex: `$g \\cdot \\sin(\\alpha_{k}) = ${faktor} \\cdot \\lambda$`, grund: "Die beiden Ausdrücke für den Gangunterschied gleichsetzen" },
    { tex: `$g \\cdot \\frac{a_{k}}{e} = ${faktor} \\cdot \\lambda$`, grund: "Für kleine Winkel den Sinus durch den Tangens im Dreieck zum Schirm ersetzen" },
    { tex: `$${loes[ziel]}$`, grund: "Nach der gesuchten Größe auflösen" },
  ];
};

function herleitungGen(stufe: Level): Gen {
  return (rng) => {
    const min = rng() < 0.5;
    const ziel = pick(rng, ZIELE);
    const aufbau = pick(rng, AUFBAUTEN);
    const art = min ? "Minimum" : "Maximum";
    const zeilen = herleitungZeilen(min, ziel);
    const ende = `Leite für das ${art} $k$-ter Ordnung eine Gleichung für ${ZIEL_TEXT[ziel]} $${ZIEL_TEX[ziel]}$ her.`;
    const aufgabe = `${aufbau} ${SKIZZE_TEXT} ${ende}`;
    const context = `${art} ${ziel} ${AUFBAUTEN.indexOf(aufbau)}`;
    // Stufe 2: die letzte Begründung nennt die Rechenschritte, die zu dieser gesuchten Größe führen
    const vf = min ? "$\\left(k - \\frac{1}{2}\\right)$" : "$k$";
    const umformen: Record<Ziel, string> = {
      λ: `Beide Seiten durch ${vf} teilen`, g: `Mit $e$ malnehmen, dann durch $a_{k}$ teilen`,
      a_k: `Mit $e$ malnehmen, dann durch $g$ teilen`, e: `Mit $e$ malnehmen, dann durch ${vf} und $\\lambda$ teilen`,
    };
    if (stufe < 3) {
      const bauen = () => herleitungStufen(rng, { aufgabe, zeilen: stufe === 2 ? [...zeilen.slice(0, 4), { tex: zeilen[4]!.tex, grund: umformen[ziel] }] : zeilen, gleichrangig: [[0, 1]], luecken: [], context }, stufe);
      let roh = bauen();
      // gleichrangige Zeilen dürfen tauschen: auch so dürfen die Karten nicht schon richtig liegen
      for (let i = 0; i < 20 && roh.steps.some((s) => s.content.some((c) => c.t === "sort" && sortMatches(c, c.items.map((_, k) => k)))); i++) roh = bauen();
      return { ...roh, intro: [...roh.intro, SKIZZE] };
    }
    const faktor = min ? "(k - 0,5)" : "k";
    const faktorRechnen = min ? "(k-0.5)" : "k";
    const loes: Record<Ziel, string> = {
      λ: `g*a_k/(e*${faktorRechnen})`, g: `${faktorRechnen}*λ*e/a_k`, a_k: `${faktorRechnen}*λ*e/g`, e: `g*a_k/(${faktorRechnen}*λ)`,
    };
    const sym = ["g", "a_k", "e", "k", "λ"];
    const bedingung = min ? "$\\Delta s = \\left(k - \\frac{1}{2}\\right) \\cdot \\lambda$" : "$\\Delta s = k \\cdot \\lambda$";
    const andere = [
      { text: min ? "$\\Delta s = k \\cdot \\lambda$" : "$\\Delta s = \\left(k - \\frac{1}{2}\\right) \\cdot \\lambda$", grund: min ? "Bei ganzen Vielfachen treffen Berg auf Berg. Was passiert bei einem Minimum?" : "Bei halbzahligen Vielfachen löschen sich die Wellen. Was passiert bei einem Maximum?" },
      { text: "$\\Delta s = \\left(k + \\frac{1}{2}\\right) \\cdot \\lambda$", grund: "Zähle nach: Welchen Gangunterschied hätte dann die Ordnung $k = 1$?" },
      { text: "$\\Delta s = k \\cdot \\frac{\\lambda}{2}$", grund: "Prüfe $k = 1$ und $k = 2$: Sind beide Stellen von derselben Art?" },
    ];
    const steps: Step[] = [
      step("Welcher Gangunterschied folgt aus dem Dreieck an den Spalten?",
        [wahl(rng, "$\\Delta s = g \\cdot \\sin(\\alpha_{k})$", [
          { text: "$\\Delta s = g \\cdot \\cos(\\alpha_{k})$", grund: "Bei $\\alpha = 0$ müssten beide Wege gleich lang sein. Was liefert der Kosinus dort?" },
          { text: "$\\Delta s = \\frac{g}{\\sin(\\alpha_{k})}$", grund: "Der Spaltabstand ist die längste Seite des Dreiecks. Kann der Wegunterschied länger sein?" },
          { text: "$\\Delta s = g \\cdot \\tan(\\alpha_{k})$", grund: "Welche Seite des Dreiecks an den Spalten ist die Hypotenuse? Die Ankathete ist es nicht." },
        ])],
        "Die beiden Strahlen verlaufen fast parallel. Welche Seite im rechtwinkligen Dreieck an den Spalten ist der Wegunterschied?",
        "Der Wegunterschied ist die Gegenkathete zum Winkel $\\alpha_{k}$, die Hypotenuse ist $g$."),
      step(`Welche Bedingung gilt für den Gangunterschied beim ${art} $k$-ter Ordnung?`,
        [wahl(rng, bedingung, andere)],
        "Treffen die Wellen dort gleichphasig oder gegenphasig ein? Prüfe deine Formel mit $k = 1$.",
        min ? "Beim Minimum trifft Wellenberg auf Wellental, der Gangunterschied ist ein halbzahliges Vielfaches von $\\lambda$." : "Beim Maximum trifft Wellenberg auf Wellenberg, der Gangunterschied ist ein ganzes Vielfaches von $\\lambda$."),
      step("Die Winkel sind klein. Wodurch darfst du $\\sin(\\alpha_{k})$ näherungsweise ersetzen?",
        [wahl(rng, "$\\frac{a_{k}}{e}$", [
          { text: "$\\frac{e}{a_{k}}$", grund: "Ist der Winkel klein, muss auch der Ersatz klein sein. Ist dein Bruch klein?" },
          { text: "$\\frac{a_{k}}{g}$", grund: "Der Ersatz kommt aus dem Dreieck zum Schirm. Welche Längen liegen dort?" },
          { text: "$\\frac{g}{e}$", grund: "Der Winkel gehört zum Streifen auf dem Schirm. Welche Länge gibt seine Lage an?" },
        ])],
        "Bei kleinen Winkeln ist der Sinus fast gleich dem Tangens. Lies den Tangens im Dreieck zum Schirm ab.",
        "$\\sin(\\alpha_{k}) \\approx \\tan(\\alpha_{k}) = \\frac{a_{k}}{e}$"),
      step(`Setze deine Ergebnisse gleich und stelle nach $${ZIEL_TEX[ziel]}$ um.`,
        [{ t: "umstellen", draw: { gap: "umstellen", formel: `g · a_k : e = ${faktor} · λ`, ziel, answer: loes[ziel], symbols: sym } }],
        "Setze den Ersatz für den Sinus in die Formel für den Gangunterschied ein. Bringe dann die gesuchte Größe allein auf eine Seite.",
        `${gleichungMath(`g · a_k : e = ${faktor} · λ`, sym)}\n${gleichungMath(`${ziel} = ${loes[ziel].replace("0.5", "0,5")}`, sym)}`),
    ];
    return { intro: [...intro(aufgabe), SKIZZE], steps, context };
  };
}

// ---------------------------------------------------------------------------
// lichtw-faktoren

/** [λ1, λ2, Abstand der Maxima bei λ1 in mm, bei λ2 in mm] */
const FARB_FAELLE: [number, number, number, number][] = [
  [600, 450, 8, 6], [450, 600, 6, 8], [400, 600, 4, 6], [600, 400, 6, 4], [650, 520, 5, 4], [520, 650, 4, 5], [480, 640, 6, 8], [640, 480, 8, 6], [700, 420, 5, 3], [420, 630, 4, 6],
  [500, 600, 5, 6], [600, 500, 6, 5], [450, 540, 5, 6], [540, 450, 6, 5], [400, 500, 4, 5], [500, 400, 5, 4], [700, 500, 7, 5], [500, 700, 5, 7], [640, 400, 8, 5], [400, 640, 5, 8],
  [420, 560, 6, 8], [560, 420, 8, 6], [630, 450, 7, 5], [450, 630, 5, 7],
];
const farbName = (lam: number) => (lam < 440 ? "violett" : lam < 500 ? "blau" : lam < 570 ? "grün" : lam < 620 ? "orange" : "rot");

const faktoren1: Gen = (rng) => {
  const [l1, l2, a1, a2] = pick(rng, FARB_FAELLE);
  return {
    context: `${l1} zu ${l2}`,
    intro: intro(`Ein Doppelspalt wird mit Licht von ${zg(l1, "nm", "λ_1")} (${farbName(l1)}) beleuchtet. Das Bild zeigt die Helligkeit auf dem Schirm. Danach wird mit ${zg(l2, "nm", "λ_2")} (${farbName(l2)}) beleuchtet.`),
    steps: [
      step("Lies den Abstand der Maxima im Bild ab. Berechne daraus den Abstand mit dem neuen Licht.",
        [schirmbild({ fn: doppelspaltFn(0, a1), xMin: -18, xMax: 18, xStep: 1, xLabelEvery: 6, einheit: "mm" }),
          zeile("$\\Delta a_{2} =$ ", zahlGap(a2, { unit: "mm", decimal: true, fehler: fz(a2, 0, [
            [(a1 * l1) / l2, "Hast du die Wellenlängen vertauscht? Wird das Muster bei kürzerem Licht enger oder weiter?"],
            [a1, "Das ist der alte Abstand. Wie wirkt sich die neue Wellenlänge aus?"],
            [a2 * 2, "Miss im Bild von einem Maximum zum direkt nächsten."],
            [a2 / 2, "Miss im Bild von Maximum zu Maximum, nicht bis zum Minimum."],
          ]) }))],
        "Der Abstand der Maxima ist proportional zur Wellenlänge. Um welchen Faktor ändert sich die Wellenlänge?",
        `$\\Delta a_{2} = \\Delta a_{1} \\cdot \\frac{\\lambda_{2}}{\\lambda_{1}} = ${a1}\\,\\mathsf{mm} \\cdot \\frac{${l2}}{${l1}}$ ergibt ${zg(a2, "mm")}.`),
      step("Setze für das neue Licht A auf das 1. Maximum rechts, B auf das 2. Maximum rechts und C auf das 1. Maximum links.",
        [{
          t: "coord", xMin: -18, xMax: 18, xStep: 1, xLabelEvery: 6, yMin: 0, yMax: 2, yStep: 1, yNumbers: false, xLabel: "$x$ in mm", yLabel: "",
          points: [{ at: [0, 1], label: "0", place: "n" }], hlines: [{ y: 1, color: "muted" }],
          place: [punkt("A", a2), punkt("B", 2 * a2), punkt("C", -a2)],
        } as Content],
        "Die Mitte bleibt, wo sie ist. Welchen Abstand haben die neuen Maxima voneinander?",
        `A bei $x = ${a2}\\,\\mathsf{mm}$, B bei $x = ${2 * a2}\\,\\mathsf{mm}$, C bei $x = -${a2}\\,\\mathsf{mm}$.`),
    ],
  };
};

interface Aenderung { text: string; f: number; grund: string }
const AENDERUNGEN: Aenderung[] = [
  { text: "Der Spaltabstand wird verdoppelt.", f: 0.5, grund: "$g$ steht im Nenner: Faktor $\\frac{1}{2}$" },
  { text: "Der Spaltabstand wird halbiert.", f: 2, grund: "$g$ steht im Nenner: Faktor $2$" },
  { text: "Der Spaltabstand wird vervierfacht.", f: 0.25, grund: "$g$ steht im Nenner: Faktor $\\frac{1}{4}$" },
  { text: "Der Schirmabstand wird verdoppelt.", f: 2, grund: "$e$ steht im Zähler: Faktor $2$" },
  { text: "Der Schirmabstand wird halbiert.", f: 0.5, grund: "$e$ steht im Zähler: Faktor $\\frac{1}{2}$" },
  { text: "Die Wellenlänge wird verdoppelt und der Spaltabstand halbiert.", f: 4, grund: "$\\lambda$ (Zähler): Faktor $2$, $g$ (Nenner): Faktor $2$, zusammen $4$" },
  { text: "Der Spaltabstand wird halbiert und der Schirmabstand verdoppelt.", f: 4, grund: "$g$ (Nenner): Faktor $2$, $e$ (Zähler): Faktor $2$, zusammen $4$" },
  { text: "Der Spaltabstand wird verdoppelt und der Schirmabstand verdreifacht.", f: 1.5, grund: "$g$ (Nenner): Faktor $\\frac{1}{2}$, $e$ (Zähler): Faktor $3$, zusammen $1{,}5$" },
  { text: "Die Wellenlänge wird verdoppelt und der Spaltabstand vervierfacht.", f: 0.5, grund: "$\\lambda$ (Zähler): Faktor $2$, $g$ (Nenner): Faktor $\\frac{1}{4}$, zusammen $\\frac{1}{2}$" },
  { text: "Die Wellenlänge wird halbiert und der Spaltabstand verdoppelt.", f: 0.25, grund: "$\\lambda$ (Zähler): Faktor $\\frac{1}{2}$, $g$ (Nenner): Faktor $\\frac{1}{2}$, zusammen $\\frac{1}{4}$" },
];

/** Welche einzelne Größe stellt den alten Abstand wieder her? faktor = Vielfaches des jetzigen Werts */
const ZURUECK: { name: string; nom: string; akk: string; faktor: (f: number) => number }[] = [
  { name: "Spaltabstand", nom: "der Spaltabstand", akk: "den Spaltabstand", faktor: (f) => f },
  { name: "Schirmabstand", nom: "der Schirmabstand", akk: "den Schirmabstand", faktor: (f) => 1 / f },
  { name: "Wellenlänge", nom: "die Wellenlänge", akk: "die Wellenlänge", faktor: (f) => 1 / f },
];

const faktoren2: Gen = (rng) => {
  const a = pick(rng, AENDERUNGEN);
  const da = pick(rng, [4, 6, 8, 12]);
  // bei Faktor 1,5 nur der Spaltabstand, sonst wäre die Antwort kein abbrechender Dezimalbruch
  const z = a.f === 1.5 ? ZURUECK[0]! : pick(rng, ZURUECK);
  const neu = rund(da * a.f, 4);
  const zur = rund(z.faktor(a.f), 4);
  return {
    context: `${a.text} ${z.name}`,
    intro: intro(`Am Doppelspalt haben die Maxima auf dem Schirm den Abstand ${zg(da, "mm", "Δa")}. ${a.text} Alles andere bleibt gleich.`),
    steps: [
      step("Wie groß ist der neue Abstand der Maxima?",
        [zeile("$\\Delta a_{neu} =$ ", zahlGap(neu, { unit: "mm", decimal: true, fehler: fz(neu, 0, [
          [da / a.f, "Steht die geänderte Größe im Zähler oder im Nenner der Gleichung?"],
          [da, "Ändert sich wirklich nichts? Welche Größen stehen in der Gleichung für den Abstand?"],
          [da * a.f * a.f, "Jede geänderte Größe wirkt nur einmal. Hast du einen Faktor doppelt genommen?"],
          [da / (a.f * a.f), "Prüfe jede Änderung einzeln: Zähler oder Nenner?"],
          [a.f, "Das ist der Faktor. Gefragt ist der neue Abstand."],
          [neu * 2, "Prüfe jede Änderung einzeln und multipliziere dann."],
          [neu / 2, "Prüfe jede Änderung einzeln und multipliziere dann."],
        ]) }))],
        "Schreibe die Gleichung für den Abstand der Maxima auf. Welche Größen stehen oben, welche unten?",
        `$\\Delta a = \\frac{\\lambda \\cdot e}{g}$\n${a.grund}. Also ist $\\Delta a_{neu} = ${texZ(a.f)} \\cdot ${da}\\,\\mathsf{mm}$, das ergibt ${zg(neu, "mm")}.`),
      step(`Der alte Abstand soll wiederhergestellt werden, indem nur ${z.nom} geändert wird. Auf das Wievielfache des jetzigen Werts muss man ${z.akk} stellen?`,
        [zeile("Vielfaches: ", zahlGap(zur, { decimal: true, fehler: fz(zur, 0, [
          [1 / zur, "Soll der Abstand größer oder kleiner werden? Und steht die Größe im Zähler oder Nenner?"],
          [1, "Dann bleibt alles, wie es ist. Ist der Abstand schon wieder der alte?"],
          [zur * zur, "Die Größe wirkt nur einmal auf den Abstand."],
          [da, "Gefragt ist ein Faktor, keine Länge."],
        ]) }))],
        "Um welchen Faktor muss sich der Abstand jetzt ändern? Was bewirkt das bei dieser Größe?",
        `Der Abstand muss mit ${zahlText(rund(1 / a.f, 4), 3)} multipliziert werden. ${z.name === "Spaltabstand" ? "Der Spaltabstand steht im Nenner" : `${z === ZURUECK[2] ? "Die Wellenlänge steht" : "Der Schirmabstand steht"} im Zähler`}, also das ${zahlText(zur, 3)}-Fache.`),
    ],
  };
};

const MEDIEN: { name: string; dat: string; n: number }[] = [
  { name: "Wasser", dat: "Wasser", n: 1.33 }, { name: "Ethanol", dat: "Ethanol", n: 1.36 }, { name: "Glycerin", dat: "Glycerin", n: 1.47 }, { name: "Speiseöl", dat: "Speiseöl", n: 1.47 }, { name: "Paraffinöl", dat: "Paraffinöl", n: 1.48 },
];

const faktoren3: Gen = (rng) => {
  const m = pick(rng, MEDIEN);
  const lam = pick(rng, [450, 532, 589, 633, 650]);
  const da = pick(rng, [6, 8, 10, 12]);
  const lamM = rund(lam / m.n, 3);
  const daM = rund(da / m.n, 3);
  return {
    context: `${m.name} ${lam} ${da}`,
    intro: intro(`In Luft haben die Maxima eines Doppelspalts mit ${zg(lam, "nm", "λ")} den Abstand ${zg(da, "mm", "Δa")}. Nun steht der ganze Aufbau in ${m.dat} mit der Brechzahl ${zg(m.n, "", "n")}.`),
    steps: [
      step(`Welche Größe des Lichtes ist in ${m.dat} genauso groß wie in Luft?`,
        [wahl(rng, "die Frequenz", [
          { text: "die Wellenlänge", grund: "Licht ist im Medium langsamer. Legt die Quelle den Abstand der Wellenberge fest oder die Schwingungen je Sekunde?" },
          { text: "die Ausbreitungsgeschwindigkeit", grund: "Was sagt eine Brechzahl größer als 1 über das Licht im Medium?" },
          { text: "der Abstand der Maxima", grund: "Der Abstand hängt von der Wellenlänge im Medium ab. Bleibt sie dort gleich?" },
        ])],
        "Die Quelle regt das Licht an. Was gibt sie vor, unabhängig vom Medium?",
        "Die Frequenz legt die Quelle fest, sie ändert sich beim Übergang in ein anderes Medium nicht."),
      step(`Wie groß ist die Wellenlänge in ${m.dat}?`,
        [groesse(lamM, "nm", "$\\lambda_{n} =$", ["nm", "µm", "m", "mm"], 0.01, fg(lamM, 0.01, [
          [lam * m.n, "Licht ist im Medium langsamer. Werden die Wellen dabei länger oder kürzer?"],
          [lam, "Die Geschwindigkeit ist im Medium kleiner. Was folgt aus $c = \\lambda \\cdot f$ für die Wellenlänge?"],
          [lam / (m.n * m.n), "Die Brechzahl wirkt nur einmal."],
        ]))],
        "Es gilt $c = \\lambda \\cdot f$. Die Geschwindigkeit ist im Medium um den Faktor $n$ kleiner. Was folgt für die Wellenlänge?",
        `$\\lambda_{n} = \\frac{\\lambda}{n}$ ergibt ${zg(lamM, "nm", undefined, 3)}.`),
      step("Wie groß ist der Abstand der Maxima jetzt?",
        [groesse(daM, "mm", "$\\Delta a_{n} =$", ["mm", "cm", "m", "µm"], 0.01, fg(daM, 0.01, [
          [da * m.n, "Der Abstand hängt an der Wellenlänge. Ist sie im Medium größer oder kleiner?"],
          [da, "Die Wellenlänge im Medium ist eine andere. Bleibt das Muster dann gleich?"],
          [da / (m.n * m.n), "Die Brechzahl wirkt nur einmal."],
        ]))],
        "Der Abstand der Maxima ist proportional zur Wellenlänge.",
        `$\\Delta a_{n} = \\frac{\\Delta a}{n}$ ergibt ${zg(daM, "mm", undefined, 3)}.`),
    ],
  };
};

// ---------------------------------------------------------------------------
// lichtw-gitter

const LINIEN = [80, 100, 200, 250, 300, 400, 500, 600, 625, 800];

const gitter1: Gen = (rng) => {
  const n = pick(rng, LINIEN);
  const g = rund(1000 / n, 4);
  const lam = pick(rng, [450, 532, 633]);
  const sinus = lam / (g * 1000);
  const alpha = rund(grad(Math.asin(sinus)), 3);
  const laenge = pick(rng, [1, 2, 3, 5]);
  const beschreibung = rng() < 0.5
    ? `Ein optisches Gitter hat ${zahlText(n)} Striche je Millimeter.`
    : `Auf einem optischen Gitter liegen ${zahlText(n * laenge * 10)} Striche gleichmäßig auf einer Breite von ${zg(laenge, "cm", "b")}.`;
  return {
    context: beschreibung,
    intro: intro(`${beschreibung} Es wird mit ${zg(lam, "nm", "λ")} senkrecht beleuchtet.`),
    steps: [
      step("Wie groß ist die Gitterkonstante $g$, also der Abstand zweier benachbarter Striche?",
        [groesse(g, "µm", "$g =$", ["µm", "nm", "mm", "m"], 0.01, fg(g, 0.01, [
          [g * 1000, "Prüfe die Einheit: Ist es ein Mikrometer oder ein Nanometer?"],
          [n, "Das ist die Zahl der Striche je Millimeter. Wie lang ist ein Abschnitt zwischen zwei Strichen?"],
          [g * laenge * 10, "Teile die ganze Breite durch die Zahl aller Striche."],
          [g / 10, "Wie viele Millimeter hat ein Zentimeter?"],
        ]))],
        "Die Striche teilen die Strecke in gleiche Stücke. Wie lang ist ein Stück?",
        `$g$ ist die Breite durch die Zahl der Striche, hier ${zg(g, "µm", "g")}.`),
      step("Unter welchem Winkel erscheint das Maximum 1. Ordnung?",
        [zeile("$\\alpha_{1} =$ ", zahlGap(alpha, { unit: "°", decimal: true, relTolerance: 0.02, fehler: fz(alpha, alpha * 0.02, [
          [sinus, "Das ist der Sinus des Winkels. Welcher Winkel gehört dazu?"],
          [grad(Math.atan(sinus)), "Welche Winkelfunktion steht in der Gleichung am Gitter?"],
          [grad(Math.asin(Math.min(1, 2 * sinus))), "Welche Ordnung ist gefragt?"],
          [Math.asin(sinus), "Dein Taschenrechner steht auf Bogenmaß. Gefragt ist Grad."],
        ]) }))],
        "Die Gleichung am Gitter heißt wie beim Doppelspalt $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$.",
        `$\\sin(\\alpha_{1}) = \\frac{\\lambda}{g}$, also ist ${winkelTex(alpha, "\\alpha_{1}")}.`),
    ],
  };
};

/** [Striche je mm, Ordnung, λ in nm, Schirmabstand in cm]: das gesuchte Maximum liegt 10 bis 17 cm neben der Mitte (Achse dann höchstens 40 Kästchen) */
const SPEKTRUM_FAELLE: [number, number, number, number][] = ([[600, 1], [300, 1], [300, 2], [500, 1]] as [number, number][]).flatMap(([n, k]) =>
  [450, 480, 520, 550, 590, 610, 650].flatMap((lam) => [40, 50, 60, 80, 100].map((a): [number, number, number, number] => [n, k, lam, a])))
  .filter(([n, k, lam, a]) => { const s = k * lam * n * 1e-6; const d = a * Math.tan(Math.asin(s)); return d >= 10 && d <= 17 && Math.abs(d - Math.round(d)) <= 0.2; });

/** Schirmbild des Gitters: scharfe Hauptmaxima in Zentimetern, ohne weitere Angaben */
function gitterSchirm(d: number, k: number, lage: (j: number) => number): Content {
  const ordnungen = Array.from({ length: k }, (_, i) => i + 1).flatMap((j) => {
    const x = j === k ? d : lage(j);
    const h = j === 1 ? 0.8 : 0.55;
    return [[x, h], [-x, h]] as [number, number][];
  });
  const lagen: [number, number][] = [[0, 1], ...ordnungen];
  const fn = lagen.map(([x, h]) => `${h}*exp(-((x-(${rund(x, 5)}))/0.5)^2)`).join("+");
  const xMax = 5 * Math.ceil((d + 3) / 5);
  return schirmbild({ fn, xMin: -xMax, xMax, xStep: 1, xLabelEvery: 10, einheit: "cm" });
}

const gitter2: Gen = (rng) => {
  const [n, k, lamNm, aCm] = pick(rng, SPEKTRUM_FAELLE);
  const d = Math.round(aCm * Math.tan(Math.asin(k * lamNm * n * 1e-6)));
  const alpha = grad(Math.atan(d / aCm));
  const g = 1000 / n; // in µm
  const alphaR = rund(alpha, 3);
  const lamErg = rund((g * 1000 * Math.sin((alpha * Math.PI) / 180)) / k, 3);
  const dk = `d_{${k}}`;
  return {
    context: `Gitter ${n}, λ ${lamNm}, a ${aCm}, k ${k}`,
    intro: intro(`Ein Laser X mit unbekannter Wellenlänge beleuchtet ein Gitter mit ${n} Strichen je Millimeter. Der Schirm ist ${zg(aCm, "cm", "a")} vom Gitter entfernt, das Bild zeigt die Helligkeit auf dem Schirm.`),
    steps: [
      step(`Lies den Abstand $${dk}$ des Maximums ${k}. Ordnung von der Mitte ab.`,
        [gitterSchirm(d, k, (j) => aCm * Math.tan(Math.asin(j * lamNm * n * 1e-6))), zeile(`$${dk} =$ `, zahlGap(d, { unit: "cm", decimal: true, tolerance: 0.1, fehler: fz(d, 0.1, [
          [2 * d, "Gemessen wird von der Mitte aus, nicht von Maximum zu Maximum."],
          [d / k, "Zähle die Ordnungen von der Mitte aus. Bis zu welchem Maximum musst du messen?"],
          [d * 10, "In welcher Einheit ist die Achse beschriftet?"],
        ]) }))],
        "Das hellste Maximum in der Mitte hat die Ordnung 0. Zähle von dort nach außen.",
        `Das Maximum ${k}. Ordnung liegt ${d} cm neben der Mitte.`),
      step(`Berechne den Winkel $\\alpha_{${k}}$.`,
        [zeile(`$\\alpha_{${k}} =$ `, zahlGap(alphaR, { unit: "°", decimal: true, relTolerance: 0.02, fehler: fz(alphaR, alphaR * 0.02, [
          [grad(Math.asin(Math.min(1, d / aCm))), "Abstand und Schirmabstand sind die beiden Katheten. Welche Winkelfunktion gehört dazu?"],
          [d / aCm, "Das ist der Tangens des Winkels. Welcher Winkel gehört dazu?"],
          [90 - alpha, "Welcher Winkel liegt am Gitter, zwischen der Mitte und dem Maximum?"],
        ]) }))],
        "Der Abstand zur Mitte und der Schirmabstand bilden die Katheten eines rechtwinkligen Dreiecks.",
        `$\\tan(\\alpha_{${k}}) = \\frac{${dk}}{a}$ ergibt ${winkelTex(alphaR, `\\alpha_{${k}}`)}.`),
      step("Berechne die Wellenlänge von Laser X.",
        [groesse(lamErg, "nm", "$\\lambda =$", ["nm", "µm", "m", "mm"], 0.03, fg(lamErg, 0.03, [
          [lamErg * k, "Welche Ordnung hast du gemessen? Sie gehört in die Gleichung."],
          [lamErg / k, "Steht die Ordnung im Zähler oder im Nenner, wenn du nach der Wellenlänge auflöst?"],
          [(g * 1000 * d) / aCm / k, "Welche Winkelfunktion steht in der Gleichung am Gitter?"],
          [(g * 1000) / Math.sin((alpha * Math.PI) / 180) / k, "Wird die Gitterkonstante mit dem Sinus multipliziert oder geteilt?"],
        ]))],
        "Bestimme zuerst die Gitterkonstante aus der Strichzahl. Dann hilft die Gleichung am Gitter mit der richtigen Ordnung.",
        `$g = ${texZ(g)}\\,\\mathsf{\\mu m}$, $\\lambda = \\frac{g \\cdot \\sin(\\alpha_{${k}})}{${k}}$ ergibt ${zg(lamErg, "nm", "λ", 3)}.`),
    ],
  };
};

/** [Striche je mm, λ in nm]: g/λ liegt nicht nahe an einer ganzen Zahl */
const MAX_FAELLE: [number, number][] = [
  [300, 650], [300, 532], [500, 633], [600, 532], [600, 450], [400, 589], [250, 650], [200, 532], [800, 450], [500, 450], [400, 450], [625, 532], [300, 450],
  [100, 650], [200, 650], [250, 532], [300, 589], [500, 589], [600, 405], [800, 532], [400, 650], [200, 450], [625, 450], [100, 450],
];

const gitter3: Gen = (rng) => {
  const [n, lam] = pick(rng, MAX_FAELLE);
  const g = rund(1000 / n, 4);
  const verh = (g * 1000) / lam;
  const kMax = Math.floor(verh);
  const anzahl = 2 * kMax + 1;
  return {
    context: `${n} Striche, ${lam} nm`,
    intro: intro(`Ein Gitter mit ${n} Strichen je Millimeter wird senkrecht mit ${zg(lam, "nm", "λ")} beleuchtet. Der Schirm darf beliebig groß sein.`),
    steps: [
      step("Wie groß ist die Gitterkonstante?",
        [groesse(g, "µm", "$g =$", ["µm", "nm", "mm", "m"], 0.01, fg(g, 0.01, [
          [g * 1000, "Prüfe die Einheit: Ist es ein Mikrometer oder ein Nanometer?"],
          [n, "Das ist die Zahl der Striche je Millimeter. Wie lang ist ein Abschnitt zwischen zwei Strichen?"],
        ]))],
        "Wie groß ist der Abstand zweier Striche, wenn auf einen Millimeter diese Zahl passt?",
        `$g = \\frac{1\\,\\mathsf{mm}}{${n}}$ ergibt ${zg(g, "µm")}.`),
      step("Welche ist die höchste Ordnung, die es überhaupt gibt?",
        [zeile("$k_{max} =$ ", zahlGap(kMax, { fehler: fz(kMax, 0, [
          [kMax + 1, "Bei dieser Ordnung müsste der Sinus größer als 1 sein. Ist das möglich?"],
          [kMax - 1, "Ist bei der nächsten Ordnung der Sinus schon größer als 1?"],
          [2 * kMax + 1, "Gefragt ist nur die höchste Ordnung, nicht die Zahl aller Maxima."],
        ]) }))],
        "Wie groß kann der Sinus eines Winkels höchstens werden? Was folgt daraus für $k$?",
        `$\\sin(\\alpha_{k}) = \\frac{k \\cdot \\lambda}{g} \\leq 1$, also $k \\leq \\frac{g}{\\lambda} \\approx ${texZ(verh, 3)}$. Damit ist $k_{max} = ${kMax}$.`),
      step("Wie viele Maxima sind insgesamt zu sehen, wenn du alle Seiten mitzählst?",
        [zeile("Anzahl: ", zahlGap(anzahl, { fehler: fz(anzahl, 0, [
          [kMax, "Es gibt Maxima auf beiden Seiten der Mitte. Welches liegt in der Mitte?"],
          [2 * kMax, "Fehlt nicht noch das Maximum in der Mitte?"],
          [kMax + 1, "Auf welcher Seite der Mitte liegen Maxima?"],
          [2 * kMax + 3, "Gibt es wirklich eine Ordnung mehr? Prüfe den Sinus."],
        ]) }))],
        "Die Ordnungen gibt es links und rechts, dazu kommt die Mitte.",
        `$2 \\cdot ${kMax} + 1 = ${anzahl}$ Maxima.`),
    ],
  };
};

// ---------------------------------------------------------------------------
// lichtw-doppelspalt-gitter

const spaltName = (n: number) => (n === 2 ? "Doppelspalt (2 Spalte)" : `Gitter mit ${n} Spalten`);

/** Spaltzahlen je Aufgabe: benachbarte Zahlen unterscheiden sich deutlich */
const SPALT_TRIPEL: [number, number, number][] = [[2, 3, 5], [2, 3, 6], [2, 3, 8], [2, 4, 6], [2, 4, 8], [2, 4, 10], [2, 5, 8], [2, 5, 10], [3, 5, 8], [3, 6, 10], [2, 3, 10], [2, 6, 10]];

const verg1: Gen = (rng) => {
  const ns = shuffled(rng, pick(rng, SPALT_TRIPEL));
  const bildOrder = shuffled(rng, [0, 1, 2]);
  const rechts = ["Bild A", "Bild B", "Bild C"];
  const bilder = gitterStapel(bildOrder.map((i) => ns[i]!), rechts);
  const answer = ns.map((_, i) => bildOrder.indexOf(i));
  const match: Content = {
    t: "match", left: ns.map(spaltName), right: rechts, answer,
    mistakes: ns.flatMap((n, left) => rechts.map((_, right) => right).filter((r) => r !== answer[left]).map((right) => ({
      left, right,
      message: ns[bildOrder[right]!]! > n ? "Dieses Bild hat schärfere Maxima. Wie viele Spalte braucht man für so scharfe Spitzen?" : "Dieses Bild hat breitere Maxima. Werden die Maxima bei mehr Spalten breiter oder schmaler?",
    }))),
  } as Content;
  return {
    context: ns.join(" "),
    intro: intro("Alle Blenden haben denselben Spaltabstand und werden mit demselben Laser beleuchtet. Die Bilder zeigen die Helligkeit auf dem Schirm."),
    steps: [step("Ordne jeder Blende ihr Helligkeitsbild zu.", [bilder, match],
      "Vergleiche, wie schmal die hellen Spitzen sind und was zwischen ihnen passiert.",
      "Je mehr Spalte, desto schmaler und schärfer sind die Hauptmaxima. Zwischen ihnen liegen mehr kleine Nebenmaxima.")],
  };
};

/** Änderung des Spaltabstands: Vielfaches und Faktor für den Abstand der Hauptmaxima */
const ABSTAND_AENDERUNG: { text: string; faktor: number }[] = [
  { text: "mit demselben Spaltabstand", faktor: 1 },
  { text: "mit doppelt so großem Spaltabstand", faktor: 0.5 },
  { text: "mit halb so großem Spaltabstand", faktor: 2 },
];

const verg2: Gen = (rng) => {
  const n = pick(rng, [3, 4, 5, 6]);
  const f = pick(rng, [2, 3]);
  const d = pick(rng, ABSTAND_AENDERUNG);
  const neu = n * f;
  return {
    context: `N ${n} mal ${f}, ${d.faktor}`,
    intro: intro("Das Bild zeigt die Helligkeit hinter einem Gitter mit wenigen Spalten. Zwei benachbarte Hauptmaxima sind die hohen Spitzen."),
    steps: [
      step("Wie viele völlig dunkle Stellen liegen zwischen zwei benachbarten Hauptmaxima? Wie viele Spalte hat das Gitter demnach?",
        [gitterBild(n), zeile("Dunkle Stellen: ", zahlGap(n - 1, { fehler: fz(n - 1, 0, [
          [n - 2, "Zähle die Stellen, an denen die Kurve die Achse berührt, nicht die kleinen Buckel dazwischen."],
          [n, "Zähle nur die Berührungen der Achse zwischen den beiden hohen Spitzen."],
        ]) }), ", Spalte: $N =$ ", zahlGap(n, { fehler: fz(n, 0, [
          [n - 1, "Überlege, wie viele dunkle Stellen ein Doppelspalt hat. Wie viele Spalte gehören dann zu deiner Zahl?"],
          [n - 2, "Das ist die Zahl der kleinen Nebenmaxima. Wie viele Spalte erzeugen so viele?"],
          [n + 1, "Überlege, wie viele dunkle Stellen ein Doppelspalt hat."],
        ]) }))],
        "Zähle die Stellen zwischen den hohen Spitzen, an denen die Kurve die Achse berührt. Wie viele wären es bei nur zwei Spalten?",
        `Zwischen zwei Hauptmaxima liegen ${n - 1} dunkle Stellen, das Gitter hat $N = ${n}$ Spalte.`),
      step(`Nun werden ${neu} Spalte ${d.text} beleuchtet. Wie ändern sich der Abstand der Hauptmaxima und die Zahl der dunklen Stellen?`,
        [zeile("Abstand der Hauptmaxima mal Faktor: ", zahlGap(d.faktor, { decimal: true, fehler: fz(d.faktor, 0, [
          [1 / d.faktor, "Wird das Muster bei größerem Spaltabstand weiter oder enger?"],
          [1, "Der Spaltabstand hat sich geändert. Was bewirkt das für die Lage der Hauptmaxima?"],
          [1 / f, "Die Zahl der Spalte bestimmt nicht die Lage der Hauptmaxima. Was bestimmt sie?"],
          [f, "Die Zahl der Spalte bestimmt nicht die Lage der Hauptmaxima. Was bestimmt sie?"],
        ]) })),
          zeile("Dunkle Stellen dazwischen: ", zahlGap(neu - 1, { fehler: fz(neu - 1, 0, [
            [(n - 1) * f, "Rechne mit der neuen Spaltzahl: Wie viele dunkle Stellen gehören zu $N$ Spalten?"],
            [neu, "Gehören zu $N$ Spalten wirklich $N$ dunkle Stellen? Prüfe es am Bild."],
            [n - 1, "Jetzt werden mehr Spalte beleuchtet."],
          ]) }))],
        "Was bestimmt den Ort der Hauptmaxima? Und wie viele dunkle Stellen gehören zu $N$ Spalten?",
        `Der Ort der Hauptmaxima hängt nur von $g$ und $\\lambda$ ab, der Faktor ist ${zahlText(d.faktor)}. Es liegen nun ${neu - 1} dunkle Stellen dazwischen.`),
      step("Um welchen Faktor wird die Höhe der Hauptmaxima größer, wenn so viele Spalte beleuchtet werden?",
        [zeile("Faktor: ", zahlGap(f * f, { fehler: fz(f * f, 0, [
          [f, "Die Zeigerlänge wächst mit der Zahl der Spalte. Wie hängt die Helligkeit von der Zeigerlänge ab?"],
          [neu, "Vergleiche die neue Spaltzahl mit der alten."],
          [neu * neu, "Gefragt ist der Faktor gegenüber vorher, nicht der Wert für die neue Zahl."],
        ]) }))],
        "Im Hauptmaximum zeigen alle Zeiger in dieselbe Richtung. Die Helligkeit ist zum Quadrat der Länge proportional.",
        `Die Zeigerlänge wird ${f}-mal so groß, die Helligkeit $${f}^{2} = ${f * f}$-mal so groß.`),
    ],
  };
};

/** [Phasenunterschied benachbarter Zeiger in Grad, Richtung des ersten Zeigers in Grad] */
const KETTEN_FAELLE: [number, number][] = [30, 45, 60, 90, 135, 150, 210, 225, 270, 300, 315, 330].flatMap((d): [number, number][] => [[d, 0], [d, 90]]);

const verg3: Gen = (rng) => {
  const [delta, start] = pick(rng, KETTEN_FAELLE);
  const n = 4;
  const l = 2;
  const vek = Array.from({ length: n }, (_, i) => zeigerVektor(l, start + delta * i));
  const von: [number, number][] = [];
  let p: [number, number] = [0, 0];
  for (const [dx, dy] of vek) { von.push(p); p = [rund(p[0] + dx, 6), rund(p[1] + dy, 6)]; }
  const radius = Math.max(4, Math.ceil(Math.max(...[...von, p].flatMap(([x, y]) => [Math.abs(x), Math.abs(y)]))));
  const laengeInZeigern = Number((Math.hypot(p[0], p[1]) / l).toFixed(3));
  const anteil = Number(((laengeInZeigern / n) ** 2).toFixed(4));
  const dunkel = laengeInZeigern < 0.01;
  const gezeigt = (bis: number) => vek.slice(0, bis).map(([dx, dy], i) => ({ name: `Z_${i + 1}`, von: von[i]!, dx, dy, farbe: 1 as const }));
  const zeichnen = (i: number): Step => step(
    i === 1 ? "Zeichne den Zeiger $Z_{2}$ an die Spitze von $Z_{1}$." : `Hänge den Zeiger $Z_{${i + 1}}$ an die Spitze von $Z_{${i}}$.`,
    [{ t: "zeiger", szene: { radius, pfeile: gezeigt(i), snapWinkel: 15 }, draw: { gap: "zeiger", ziele: [{ name: `Z_${i + 1}`, von: von[i]!, dx: vek[i]![0], dy: vek[i]![1], fest: true, kreis: true }] } }],
    "Jeder Zeiger ist gegen seinen Vorgänger gleich weit weiter gedreht, gegen den Uhrzeigersinn.",
    `$Z_{${i + 1}}$ hat gegen die Waagerechte den Winkel ${(start + delta * i) % 360} Grad.`);
  const lang = dunkel ? 0 : rund(laengeInZeigern, 3);
  return {
    context: `${delta} Grad, ${start}`,
    intro: intro(`Hinter einem Gitter mit ${n} Spalten gibt es eine Stelle, an der jeder Zeiger gegenüber seinem Vorgänger um $\\Delta\\varphi = ${delta}^{\\circ}$ entgegen dem Uhrzeigersinn weitergedreht ist.`),
    steps: [
      zeichnen(1), zeichnen(2), zeichnen(3),
      step("Wie lang ist der resultierende Zeiger in Einzelzeigern, und wie hell ist die Stelle im Vergleich zum Hauptmaximum?",
        [{ t: "zeiger", szene: { radius, pfeile: gezeigt(n) } },
          zeile("Länge: ", zahlGap(lang, { decimal: true, tolerance: 0.1, fehler: fz(lang, 0.1, [
            [n, "So lang wäre er nur, wenn alle Zeiger in dieselbe Richtung zeigten. Wo endet die Kette?"],
            [lang * l, "Gefragt ist die Länge in Einzelzeigern, nicht in Kästchen."],
          ]) })),
          zeile("$\\frac{I}{I_{max}} =$ ", zahlGap(anteil, { decimal: true, tolerance: 0.05, fehler: fz(anteil, 0.05, [
            [laengeInZeigern / n, "Die Helligkeit ist zum Quadrat der Zeigerlänge proportional. Hast du quadriert?"],
            [laengeInZeigern ** 2, "Womit vergleichst du? Wie lang ist der Zeiger beim Hauptmaximum?"],
            [1 - anteil, "Ist die Kette hier lang oder kurz? Passt dein Anteil dazu?"],
          ]) }))],
        "Der resultierende Zeiger reicht vom Anfang der Kette bis zur Spitze des letzten Zeigers. Die Helligkeit wächst mit dem Quadrat seiner Länge.",
        dunkel ? `Die Kette ist geschlossen: Länge 0 und $\\frac{I}{I_{max}} = 0$.` : `Die Länge ist ${zahlText(laengeInZeigern, 3)}. $\\frac{I}{I_{max}} = \\left(\\frac{${texZ(laengeInZeigern, 3)}}{${n}}\\right)^{2} = ${texZ(anteil, 3)}$.`),
      step("An manchen Stellen hinter demselben Gitter schließt sich die Zeigerkette. Was folgt daraus für die Helligkeit dort?",
        [wahl(rng, "Dunkel, weil sich die Wellen aller vier Spalte zusammen auslöschen", [
          { text: "Dunkel, weil aus keinem der vier Spalte Licht an diese Stelle gelangt", grund: "Jeder Zeiger in der Kette hat eine Länge. Was bedeutet das für die Welle aus seinem Spalt?" },
          { text: "Hell wie im Hauptmaximum, weil alle vier Zeiger zur Kette beitragen", grund: "Die Helligkeit hängt am resultierenden Zeiger. Wie lang ist er bei einer geschlossenen Kette?" },
          { text: "Halb so hell wie im Hauptmaximum, weil die Kette im Kreis herumläuft", grund: "Die Helligkeit hängt am resultierenden Zeiger. Wo endet die Kette, wo beginnt sie?" },
        ])],
        "Der resultierende Zeiger reicht vom Anfang bis zum Ende der Kette. Was bleibt, wenn beide Punkte zusammenfallen?",
        "Bei geschlossener Kette ist der resultierende Zeiger null. Aus jedem Spalt kommt Licht, aber die Wellen löschen sich zusammen aus."),
    ],
  };
};

// ---------------------------------------------------------------------------
// lichtw-weisses-licht

/** [Striche je mm, λ violett, λ rot] */
const FARB_LAGEN: [number, number, number][] = [300, 500, 600].flatMap((n) => [400, 420, 450].flatMap((v) => [650, 700, 750].map((r): [number, number, number] => [n, v, r])));

const weiss1: Gen = (rng) => {
  const [linien, lv, lr] = pick(rng, FARB_LAGEN);
  const g = rund(1000 / linien, 4);
  const winkel = (lam: number) => rund(grad(Math.asin(lam / (g * 1000))), 3);
  const av = winkel(lv), ar = winkel(lr);
  const xMax = 5 * Math.ceil((ar + 3) / 5);
  const setzen = (label: string, x: number, falsch: number, frage: string) => ({
    gap: "gridpoint" as const, label, answer: [x, 2] as [number, number], accept: [0, 1, 3, 4].map((y): [number, number] => [x, y]), tolerance: 0.6,
    mistakes: [{ at: [Math.round(falsch), 2] as [number, number], message: frage }],
  });
  return {
    context: `${linien}/mm ${lv} ${lr}`,
    intro: intro(`Weißes Licht fällt senkrecht auf ein Gitter mit ${linien} Strichen je Millimeter. Es enthält violettes Licht mit ${zg(lv, "nm", "λ_V")} und rotes mit ${zg(lr, "nm", "λ_R")}.`),
    steps: [
      step("Setze V auf den Winkel, unter dem das violette Licht in 1. Ordnung erscheint, und R auf den des roten Lichtes.",
        [{
          t: "coord", xMin: 0, xMax, xStep: 1, xLabelEvery: 5, yMin: 0, yMax: 4, yStep: 1, yNumbers: false, xLabel: "$α$ in °", yLabel: "",
          hlines: [{ y: 2, color: "muted" }],
          place: [setzen("V", av, ar, "Welche Farbe hat die kürzere Wellenlänge, und wie stark wird sie abgelenkt?"), setzen("R", ar, av, "Welche Farbe hat die größere Wellenlänge, und wie stark wird sie abgelenkt?")],
        } as Content],
        "Berechne zuerst die Gitterkonstante. Die Gitterformel ordnet jeder Wellenlänge in der 1. Ordnung einen Winkel zu.",
        `$g = ${texZ(g)}\\,\\mathsf{\\mu m}$ und $\\sin(\\alpha) = \\frac{\\lambda}{g}$: V bei etwa $${texZ(av, 3)}^{\\circ}$, R bei etwa $${texZ(ar, 3)}^{\\circ}$.`),
      step("In der Mitte des Schirms entsteht ein weißer Streifen. Warum?",
        [wahl(rng, "Dort ist der Gangunterschied für jede Farbe null", [
          { text: "Dort trifft nur das ungebeugte rote Licht auf den Schirm", grund: "Gilt der Gangunterschied null in der Mitte nur für eine Farbe?" },
          { text: "Dort löschen sich alle Farben außer Weiß vollständig aus", grund: "Weiß ist keine eigene Wellenlänge. Was entsteht, wenn alle Farben zusammenkommen?" },
          { text: "Dort ist der Gangunterschied für jede Farbe eine halbe Welle", grund: "Die Wege zur Mitte sind gleich lang. Wie groß ist dann der Unterschied?" },
        ])],
        "Wie groß ist der Unterschied der Wege von zwei benachbarten Spalten zur Mitte?",
        "In der Mitte ist der Gangunterschied null. Alle Wellenlängen verstärken sich dort, ihre Mischung ist wieder weiß."),
    ],
  };
};

/** Ort auf dem Schirm in cm, auf die Teilung der Achse (2 cm) gerundet */
const spektrumOrt = (linien: number, e: number, lam: number) => 2 * Math.round((e * 100 * Math.tan(Math.asin((lam * linien) / 1e6))) / 2);

/** [Striche je mm, Schirmabstand in m, λ violett, λ rot]: nur Fälle, in denen „Tangens statt Sinus“ um mehr als 2 % danebenliegt */
const SPEKTRUM_WEISS: [number, number, number, number][] = [500, 600]
  .flatMap((n) => [1, 1.5].flatMap((e) => [400, 420, 450].flatMap((v) => [680, 700, 720, 750].map((r): [number, number, number, number] => [n, e, v, r]))))
  .filter(([n, e, v, r]) => Math.hypot(1, spektrumOrt(n, e, v) / (e * 100)) - 1 > 0.021 && spektrumOrt(n, e, r) <= 72);

const weiss2: Gen = (rng) => {
  const [linien, e, lv, lr] = pick(rng, SPEKTRUM_WEISS);
  const g = 1000 / linien; // µm
  const av = spektrumOrt(linien, e, lv), ar = spektrumOrt(linien, e, lr);
  const lam = (a: number) => rund(g * 1000 * Math.sin(Math.atan(a / (e * 100))), 3);
  const lamV = lam(av), lamR = lam(ar);
  const xMax = 2 * Math.ceil((ar + 8) / 2);
  return {
    context: `${linien}/mm, e ${e}, ${av} ${ar}`,
    intro: intro(`Weißes Licht fällt auf ein Gitter mit ${linien} Strichen je Millimeter, der Schirm ist ${zg(e, "m", "e")} entfernt. Der markierte Streifen ist das Spektrum 1. Ordnung von violett nach rot, die Mitte liegt bei 0.`),
    steps: [
      step("Lies am Bild ab, in welchem Abstand von der Mitte das Spektrum beginnt und endet.",
        [{
          t: "coord", xMin: 0, xMax, xStep: 2, xLabelEvery: 10, yMin: 0, yMax: 2, yStep: 1, yNumbers: false, xLabel: "$x$ in cm", yLabel: "",
          polygons: [{ points: [[av, 0.3], [ar, 0.3], [ar, 1.3], [av, 1.3]], fill: true }],
          points: [{ at: [av, 1.3], label: "violett", place: "n" }, { at: [ar, 1.3], label: "rot", place: "n" }],
        } as Content,
          zeile("innen: $a_{1} =$ ", zahlGap(av, { unit: "cm", decimal: true, tolerance: 0.1, fehler: fz(av, 0.1, [[ar, "Du hast das äußere Ende abgelesen. Gefragt ist zuerst das innere."], [2 * av, "Gemessen wird von der Mitte bei 0 aus."]]) }), ", außen: $a_{2} =$ ", zahlGap(ar, { unit: "cm", decimal: true, tolerance: 0.1, fehler: fz(ar, 0.1, [[av, "Du hast das innere Ende abgelesen. Gefragt ist hier das äußere."], [ar - av, "Das ist die Breite des Streifens. Gemessen wird von der Mitte aus."]]) }))],
        "Suche den linken und den rechten Rand des Bandes und lies darunter auf der Achse ab.",
        `Das Band beginnt bei ${av} cm und endet bei ${ar} cm.`),
      step("Berechne daraus die kürzeste und die längste Wellenlänge des weißen Lichtes.",
        [groesse(lamV, "nm", "$\\lambda_{min} =$", ["nm", "µm", "m", "mm"], 0.01, fg(lamV, 0.01, [[lamR, "Die kürzeste Wellenlänge gehört zu dem Ende, das am wenigsten abgelenkt wird."], [(g * 1000 * av) / (e * 100), "Der Tangens ist nicht der Sinus. Welche Funktion steht in der Gleichung am Gitter?"]])), groesse(lamR, "nm", "$\\lambda_{max} =$", ["nm", "µm", "m", "mm"], 0.01, fg(lamR, 0.01, [[lamV, "Die längste Wellenlänge wird am stärksten abgelenkt. Welches Ende ist das?"], [(g * 1000 * ar) / (e * 100), "Der Tangens ist nicht der Sinus. Welche Funktion steht in der Gleichung am Gitter?"]]))],
        "Aus Abstand und Schirmabstand folgt der Winkel, dann hilft $g \\cdot \\sin(\\alpha) = \\lambda$.",
        `$\\tan(\\alpha) = \\frac{a}{e}$ und $\\lambda = g \\cdot \\sin(\\alpha)$ ergeben ${zg(lamV, "nm", "λ_{min}", 3)} und ${zg(lamR, "nm", "λ_{max}", 3)}.`),
    ],
  };
};

/** [kurze Grenze, lange Grenze] in 100 nm und die erste der beiden verglichenen Ordnungen; kein Fall mit Breite 0, Achse höchstens 40 Kästchen */
const UEBERLAPP: [number, number, number][] = [4, 5].flatMap((b) => [6, 7, 8].flatMap((r) => [1, 2, 3, 4].map((m): [number, number, number] => [b, r, m])))
  .filter(([b, r, m]) => m * r !== (m + 1) * b && (m + 1) * r + 2 <= 40);

const weiss3: Gen = (rng) => {
  const [b, r, m] = pick(rng, UEBERLAPP);
  const n = m + 1;
  const endeM = m * r, startN = n * b;
  const ueberlappt = endeM > startN;
  const breite = Math.abs(endeM - startN) * 100;
  const lamTreffer = rund(ueberlappt ? (m * r * 100) / n : (n * b * 100) / m, 3);
  const xMax = n * r + 2;
  const optionen = ["Ja, sie überlappen.", "Nein, sie überlappen nicht."];
  const richtig = ueberlappt ? 0 : 1;
  const punktIn = (label: string, x: number, y: number) => ({ gap: "gridpoint" as const, label, answer: [x, y] as [number, number], accept: [-2, -1, 1, 2].map((d): [number, number] => [x, y + d]) });
  const steps: Step[] = [
    step(`Setze A und B an Anfang und Ende der ${m}. Ordnung (untere Reihe), C und D an Anfang und Ende der ${n}. Ordnung (obere Reihe).`,
      [{
        t: "coord", xMin: 0, xMax, xStep: 1, xLabelEvery: 2, yMin: 0, yMax: 8, yStep: 1, yNumbers: false, xLabel: "$k$ · $λ$ in 100 nm", yLabel: "",
        hlines: [{ y: 2, color: "muted" }, { y: 6, color: "muted" }],
        place: [punktIn("A", m * b, 2), punktIn("B", endeM, 2), punktIn("C", startN, 6), punktIn("D", n * r, 6)],
      } as Content],
      `Für die Ordnung $k$ gilt $g \\cdot \\sin(\\alpha) = k \\cdot \\lambda$. Welcher Wert $k \\cdot \\lambda$ gehört zu Violett und zu Rot?`,
      `${m}. Ordnung: ${m * b * 100} nm bis ${endeM * 100} nm. ${n}. Ordnung: ${startN * 100} nm bis ${n * r * 100} nm.`),
    step("Überlappen die beiden Ordnungen auf dem Schirm? Wie breit ist der gemeinsame Bereich oder die Lücke, gemessen auf der Achse in nm?",
      [{ t: "text", parts: [{ gap: "select", options: optionen, answer: richtig, mistakes: [{ option: 1 - richtig, message: "Vergleiche das Ende der unteren Ordnung mit dem Anfang der oberen. Welches liegt weiter rechts?" }] }] },
        zeile("Breite: ", zahlGap(breite, { unit: "nm", fehler: fz(breite, 0, [
          [breite / 100, "Die Achse zählt in Hunderten von Nanometern."],
          [(n * r - m * b) * 100, "Gefragt ist nur der Bereich, den beide gemeinsam haben, oder die Lücke dazwischen."],
          [(r - b) * 100 * m, "Gefragt ist nicht die Breite der unteren Ordnung."],
        ]) }))],
      "Liegt der Anfang der oberen Ordnung links oder rechts vom Ende der unteren?",
      `${ueberlappt ? "Sie überlappen" : "Zwischen ihnen liegt eine Lücke"}: ${breite} nm.`),
    step(ueberlappt
      ? `Welche Wellenlänge der ${n}. Ordnung fällt auf dieselbe Stelle wie das rote Ende (${r * 100} nm) der ${m}. Ordnung?`
      : `Welche Wellenlänge müsste die ${m}. Ordnung haben, um auf dieselbe Stelle wie das violette Ende (${b * 100} nm) der ${n}. Ordnung zu fallen?`,
      [groesse(lamTreffer, "nm", "$\\lambda =$", ["nm", "µm", "m", "mm"], 0.01, fg(lamTreffer, 0.01, ueberlappt
        ? [[(n * r * 100) / m, "Welche Ordnung gehört zu der gesuchten Wellenlänge? Sie steht links in der Gleichung."], [r * 100, "Bei verschiedenen Ordnungen braucht derselbe Winkel verschiedene Wellenlängen."]]
        : [[(m * b * 100) / n, "Welche Ordnung gehört zu der gesuchten Wellenlänge?"], [b * 100, "Bei verschiedenen Ordnungen braucht derselbe Winkel verschiedene Wellenlängen."]]))],
      "Dieselbe Stelle heißt: gleicher Winkel, also gleiches $k \\cdot \\lambda$.",
      ueberlappt
        ? `$${n} \\cdot \\lambda = ${m} \\cdot ${r * 100}\\,\\mathsf{nm}$, also ${zg(lamTreffer, "nm", "λ", 3)}.`
        : `$${m} \\cdot \\lambda = ${n} \\cdot ${b * 100}\\,\\mathsf{nm}$, also ${zg(lamTreffer, "nm", "λ", 3)}. Diese Wellenlänge ist länger als Rot, deshalb gibt es die Stelle nicht doppelt.`),
  ];
  return { context: `${b}${r} m${m}`, intro: intro(`Ein Gitter wird mit weißem Licht von ${b * 100} nm bis ${r * 100} nm beleuchtet. Verglichen werden die ${m}. und die ${n}. Ordnung.`), steps };
};

// ---------------------------------------------------------------------------
// lichtw-cd

/** Spurabstände üblicher Scheiben in µm (mit Fertigungsstreuung) */
const CD_G = [1.5, 1.54, 1.58, 1.6, 1.62, 1.66, 1.7];
const DVD_G = [0.72, 0.73, 0.74, 0.75, 0.76];

const cd1: Gen = (rng) => {
  const g = pick(rng, [...CD_G, ...DVD_G]);
  const lam = pick(rng, [405, 532, 589, 633, 650]);
  const alpha = rund(grad(Math.asin(lam / (g * 1000))), 3);
  const gErg = rund(lam / Math.sin((alpha * Math.PI) / 180) / 1000, 3);
  const linien = rund(1000 / gErg, 3);
  return {
    context: `${g} µm ${lam}`,
    intro: intro(`Ein Laser mit ${zg(lam, "nm", "λ")} trifft senkrecht auf eine Speicherscheibe. Die Rillen wirken als Reflexionsgitter, das Maximum 1. Ordnung wird unter ${winkelTex(alpha, "\\alpha_{1}")} zurückgeworfen.`),
    steps: [
      step("Wie groß ist der Spurabstand $g$ der Scheibe?",
        [groesse(gErg, "µm", "$g =$", ["µm", "nm", "mm", "m"], 0.02, fg(gErg, 0.02, [
          [lam / Math.tan((alpha * Math.PI) / 180) / 1000, "Zwischen Spurabstand und Winkel steht beim Gitter der Sinus."],
          [(lam * Math.sin((alpha * Math.PI) / 180)) / 1000, "Wird die Wellenlänge mit dem Sinus multipliziert oder durch ihn geteilt?"],
          [gErg * 2, "Welche Ordnung wird hier gemessen?"],
        ]))],
        "Die Rillen sind die Gitterstriche. Welche Gleichung verbindet Winkel, Wellenlänge und Gitterkonstante?",
        `$g = \\frac{1 \\cdot \\lambda}{\\sin(\\alpha_{1})}$ ergibt ${zg(gErg, "µm", "g", 3)}.`),
      step("Wie viele Spuren liegen auf einem Millimeter?",
        [zeile("Spuren je Millimeter: ", zahlGap(linien, { relTolerance: 0.02, fehler: fz(linien, linien * 0.02, [
          [Math.round(gErg * 1000), "Das ist der Spurabstand in Nanometern. Wie oft passt er in einen Millimeter?"],
          [Math.round(linien / 10), "Wie viele Mikrometer hat ein Millimeter?"],
          [Math.round(linien * 10), "Wie viele Mikrometer hat ein Millimeter?"],
        ]) }))],
        "Wie oft passt der Spurabstand in eine Strecke von 1 mm?",
        `$\\frac{1\\,\\mathsf{mm}}{g}$ ergibt etwa ${zahlText(linien, 3)}.`),
    ],
  };
};

/** [g in µm, λ in nm, Schirmabstand in cm]: mit dem abgelesenen (halbe cm) Abstand bleibt der Spurabstand bei 1,5 bis 1,7 µm */
const CD_SCHIRM: [number, number, number][] = [1.5, 1.54, 1.6, 1.66, 1.7]
  .flatMap((g) => [532, 589, 633, 650].flatMap((lam) => [8, 9, 10, 12, 14].map((e): [number, number, number] => [g, lam, e])))
  .filter(([g, lam, e]) => {
    const a = Math.round(e * Math.tan(Math.asin(lam / (g * 1000))) * 2) / 2;
    const gAbgelesen = rund(lam / Math.sin(Math.atan(a / e)) / 1000, 3);
    return gAbgelesen >= 1.5 && gAbgelesen <= 1.7;
  });

const cd2: Gen = (rng) => {
  const [g, lam, e] = pick(rng, CD_SCHIRM);
  const a1 = Math.round(e * Math.tan(Math.asin(lam / (g * 1000))) * 2) / 2;
  const alpha = grad(Math.atan(a1 / e));
  const alphaR = rund(alpha, 3);
  const gErg = rund(lam / Math.sin((alpha * Math.PI) / 180) / 1000, 3);
  const xMax = Math.ceil(a1 + 2);
  return {
    context: `${g} µm ${lam} ${e}`,
    intro: intro(`Ein Laser mit ${zg(lam, "nm", "λ")} läuft durch ein Loch in einem kleinen Schirm senkrecht auf eine Scheibe, der Schirm ist ${zg(e, "cm", "e")} entfernt. Links und rechts vom Loch erscheint je ein Punkt, das sind die Maxima 1. Ordnung.`),
    steps: [
      step("Lies den Abstand $a_{1}$ eines Punktes vom Loch ab.",
        [{
          t: "coord", xMin: -xMax, xMax, xStep: 0.5, xLabelEvery: 2, yMin: 0, yMax: 2, yStep: 1, yNumbers: false, xLabel: "$x$ in cm", yLabel: "",
          hlines: [{ y: 1, color: "muted" }], holes: [[0, 1]], points: [{ at: [a1, 1], label: "1", place: "n" }, { at: [-a1, 1], label: "1", place: "n" }],
          vlines: [{ x: 0, label: "Loch", color: "muted", top: 1.6 }],
        } as Content,
          zeile("$a_{1} =$ ", zahlGap(a1, { unit: "cm", decimal: true, tolerance: 0.1, fehler: fz(a1, 0.1, [
            [2 * a1, "Gemessen wird vom Loch aus, nicht von Punkt zu Punkt."],
            [a1 / 2, "Ein Kästchen ist nicht 1 cm breit. Prüfe die Beschriftung."],
          ]) }))],
        "Miss vom Loch bis zu einem der beiden Punkte.",
        `Der Abstand zum Loch ist ${de(a1, 1)} cm.`),
      step("Berechne den Winkel $\\alpha_{1}$. Die Winkel sind hier groß.",
        [zeile("$\\alpha_{1} =$ ", zahlGap(alphaR, { unit: "°", decimal: true, relTolerance: 0.02, fehler: fz(alphaR, alphaR * 0.02, [
          [grad(Math.asin(Math.min(1, a1 / e))), "Abstand und Schirmabstand sind die beiden Katheten. Welche Winkelfunktion gehört dazu?"],
          [a1 / e, "Das ist der Tangens des Winkels. Welcher Winkel gehört dazu?"],
          [90 - alpha, "Welcher Winkel liegt an der Scheibe, zwischen Strahl zum Loch und Strahl zum Punkt?"],
        ]) }))],
        "Der Schirmabstand und der Abstand des Punktes sind die beiden Katheten.",
        `$\\tan(\\alpha_{1}) = \\frac{a_{1}}{e}$ ergibt ${winkelTex(alphaR, "\\alpha_{1}")}.`),
      step("Berechne den Spurabstand der Scheibe.",
        [groesse(gErg, "µm", "$g =$", ["µm", "nm", "mm", "m"], 0.03, fg(gErg, 0.03, [
          [lam / (a1 / e) / 1000, "Der Tangens ist nicht der Sinus. Welche Funktion steht in der Gleichung am Gitter?"],
          [(lam * Math.sin((alpha * Math.PI) / 180)) / 1000, "Wird die Wellenlänge mit dem Sinus multipliziert oder durch ihn geteilt?"],
          [gErg * 2, "Welche Ordnung wird hier gemessen?"],
        ]))],
        "Beim Reflexionsgitter gilt dieselbe Gleichung wie beim Gitter im Durchlicht.",
        `$g = \\frac{\\lambda}{\\sin(\\alpha_{1})}$ ergibt ${zg(gErg, "µm", "g", 3)}.`),
    ],
  };
};

const cd3: Gen = (rng) => {
  const lam = pick(rng, [405, 532, 589, 633, 650]);
  const cdZuerst = rng() < 0.5;
  const gC = pick(rng, CD_G), gD = pick(rng, [0.72, 0.74, 0.76]);
  const gs = cdZuerst ? [gC, gD] : [gD, gC];
  const winkel = gs.map((g) => rund(grad(Math.asin(lam / (g * 1000))), 3));
  const gErg = winkel.map((w) => rund(lam / Math.sin((w * Math.PI) / 180) / 1000, 3));
  const optionen = ["Scheibe 1", "Scheibe 2"];
  const dvd = cdZuerst ? 1 : 0;
  const gDvd = Math.min(...gErg);
  const gCd = Math.max(...gErg);
  const breite = pick(rng, [2, 5, 10, 20]);
  const mehr = Math.round(breite * (1000 / gDvd - 1000 / gCd));
  const gFeld = (i: number) => groesse(gErg[i]!, "µm", `$g_{${i + 1}} =$`, ["µm", "nm", "mm", "m"], 0.02, fg(gErg[i]!, 0.02, [
    [lam / Math.tan((winkel[i]! * Math.PI) / 180) / 1000, "Zwischen Spurabstand und Winkel steht beim Gitter der Sinus."],
    [gErg[1 - i]!, "Welcher Winkel gehört zu welcher Scheibe?"],
    [(lam * Math.sin((winkel[i]! * Math.PI) / 180)) / 1000, "Wird die Wellenlänge mit dem Sinus multipliziert oder durch ihn geteilt?"],
  ]));
  return {
    context: `${lam} ${gC} ${gD} ${cdZuerst ? "CD zuerst" : "DVD zuerst"}, ${breite}`,
    intro: intro(`Derselbe Laser mit ${zg(lam, "nm", "λ")} trifft senkrecht auf zwei Speicherscheiben, eine CD und eine DVD. Das Maximum 1. Ordnung erscheint bei Scheibe 1 unter $${texZ(winkel[0]!, 3)}^{\\circ}$ und bei Scheibe 2 unter $${texZ(winkel[1]!, 3)}^{\\circ}$.`),
    steps: [
      step("Bestimme den Spurabstand beider Scheiben.",
        [gFeld(0), gFeld(1)],
        "Jede Scheibe ist ein Gitter. Nutze für beide dieselbe Gleichung.",
        `$g = \\frac{\\lambda}{\\sin(\\alpha_{1})}$: ${zg(gErg[0]!, "µm", "g_1", 3)}, ${zg(gErg[1]!, "µm", "g_2", 3)}.`),
      step("Welche Scheibe ist die DVD?",
        [{ t: "text", parts: ["DVD: ", { gap: "select", options: optionen, answer: dvd, mistakes: [{ option: 1 - dvd, message: "Die DVD speichert mehr. Liegen ihre Spuren dafür enger oder weiter auseinander?" }] }] }],
        "Die DVD speichert auf gleich großer Fläche mehr Daten.",
        "Die DVD hat die Spuren enger, also den kleineren Spurabstand und den größeren Winkel."),
      step(`Auf beiden Scheiben wird ein $${breite}\\,\\mathsf{mm}$ breiter Ring betrachtet. Wie viele Spuren mehr liegen darin bei der DVD als bei der CD?`,
        [zeile("Spuren mehr: ", zahlGap(mehr, { relTolerance: 0.02, fehler: fz(mehr, mehr * 0.02, [
          [Math.round((breite * 1000) / gDvd), "Das sind alle Spuren der DVD im Ring. Gefragt ist der Unterschied zur CD."],
          [Math.round((breite * 1000) / gCd), "Das sind die Spuren der CD. Gefragt ist, wie viele die DVD mehr hat."],
          [Math.round((breite * 1000) / (gCd - gDvd)), "Zähle die Spuren für jede Scheibe einzeln und vergleiche dann die Anzahlen."],
          [Math.round(mehr / breite), "Der Ring ist mehrere Millimeter breit. Hast du das berücksichtigt?"],
        ]) }))],
        "Wie oft passt der Spurabstand jeder Scheibe in die Ringbreite?",
        `$\\frac{b}{g_{DVD}} - \\frac{b}{g_{CD}}$ ergibt etwa ${mehr}.`),
    ],
  };
};

// ---------------------------------------------------------------------------

export const lichtABlocks: BlockDef[] = [
  block("lichtw-doppelspalt-bild", bild1, bild2, bild3),
  block("lichtw-doppelspalt-formel", formel1, formel2, formel3),
  block("lichtw-doppelspalt-herleitung", herleitungGen(1), herleitungGen(2), herleitungGen(3)),
  block("lichtw-faktoren", faktoren1, faktoren2, faktoren3),
  block("lichtw-gitter", gitter1, gitter2, gitter3),
  block("lichtw-doppelspalt-gitter", verg1, verg2, verg3),
  block("lichtw-weisses-licht", weiss1, weiss2, weiss3),
  block("lichtw-cd", cd1, cd2, cd3),
];
