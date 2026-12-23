// Generatoren Jahrgang 12, Atomhülle, Paket A: Franck-Hertz-Versuch (8.1), Anregung und Linienspektren (8.2), Spektraluntersuchungen (8.3),
// Wasserstoff (8.4). Block-ids wie im Katalog. Nur vorhandene Formate: Koordinatensystem (Kennlinien, Spektren, Punkte setzen), Sachskizze
// (Aufbauten, Niveauschemata), Zuordnung, Ordnen, Tabellen mit Auswahl und Zahlen, Größen mit Einheit.
import type { BlockDef, Content, Inline, Rng, SketchItem, Step } from "../types";
import { achsenName } from "../physik/diagramm";
import { intro, ordnen, selectGap, step, tabelle, zahlGap, zahlText, zg, zuordnen } from "../physik/formatkit";
import { between, block, frageSchritt, mehrfach, pick, pickN, rund, shuffled, type Gen } from "./jg12-kit";

// ===========================================================================
// Gemeinsame Zahlen und Bilder

/** h·c in eV·nm */
const HC = 1239.84;
const de = (n: number, stellen = 4) => zahlText(n, stellen);
const ev = (n: number) => zg(n, "eV");
const nmT = (n: number) => zg(n, "nm");
const H_C_HINWEIS = `Es gilt $\\Delta E = \\frac{h \\cdot c}{\\lambda}$. Dabei ist $h \\cdot c \\approx 1240\\,\\mathsf{eV \\cdot nm}$.`;

const groesse = (answer: number, unit: string, label: string, units: string[], relTolerance = 0.02): Content => ({
  t: "groesse",
  draw: { gap: "groesse", answer: rund(answer, 4), unit, unitMode: "any", relTolerance, label, units },
});
/** Denkfrage für jede andere falsche Zahl (gezielte Fehlerwerte haben Vorrang), damit nie nur „stimmt noch nicht“ erscheint */
const sonst = (answer: number, tolerance: number, message: string) => {
  // Anzahlen (ohne Toleranz): Grenze zwischen zwei ganzen Zahlen, das Feld braucht dafür decimal
  const schritt = tolerance === 0 ? 0.47 : Number.isInteger(answer) && Number.isInteger(tolerance) ? 1 : 0.001;
  const oben = Number((answer + tolerance + schritt).toPrecision(9)), unten = Number((answer - tolerance - schritt).toPrecision(9));
  return [{ value: oben, message, above: true }, ...(answer < 0 || unten >= 0 ? [{ value: unten, message, below: true }] : [])];
};
const zahlZeile = (text: string, answer: number, unit: string, tolerance: number, denk: string, fehler: { wert: number; frage: string }[] = []): Content => ({
  t: "text",
  parts: [text, zahlGap(answer, { unit, tolerance, decimal: true, mistakes: sonst(answer, tolerance, denk), fehler: fehler.filter((f) => Math.abs(f.wert - answer) > 1.5 * tolerance) })],
});

/** Kennlinie des Franck-Hertz-Versuchs: Maxima genau bei Kontaktspannung plus n mal Anregungsspannung */
function kennStrom(U: number, Ua: number, Uk: number, Umax: number): number {
  const env = 100 * Math.max(0, U / Umax) ** 1.3;
  const t = U - Uk;
  if (t < Ua) return env;
  const n = Math.floor(t / Ua);
  const f = t / Ua - n;
  const tief = Math.max(0.35, 0.72 - 0.08 * (n - 1));
  const v = f < 0.3 ? 1 - tief * Math.sin((Math.PI / 2) * (f / 0.3)) : 1 - tief + tief * ((f - 0.3) / 0.7) ** 1.6;
  return env * v;
}

interface Roehre { name: string; /** Dativ für „mit …“ */ mit: string; Ua: number; Umax: number; xStep: number; xEvery: number; tol: number }
// Umax ist so gewählt, dass bei jeder Kontaktspannung das letzte Maximum deutlich vor dem rechten Rand abfällt
const HG: Roehre = { name: "Quecksilberdampf", mit: "Quecksilberdampf", Ua: 4.9, Umax: 30, xStep: 1, xEvery: 5, tol: 0.5 };
const NE: Roehre = { name: "Neon", mit: "Neon", Ua: 18.7, Umax: 66, xStep: 2, xEvery: 10, tol: 1 };
const gas = (Ua: number, Umax: number, xStep: number, xEvery: number): Roehre => ({ name: "ein unbekanntes Gas", mit: "einem unbekannten Gas", Ua, Umax, xStep, xEvery, tol: xStep / 2 });
const ROEHREN = [HG, NE, gas(11.6, 68, 2, 10), gas(8.4, 50, 2, 10), gas(6.7, 40, 1, 5)];
/** Anzahl der Maxima bis Umax */
const maxZahl = (r: Roehre, Uk: number) => Math.floor((r.Umax - Uk) / r.Ua);

function kennBild(r: Roehre, Uk: number, extra: { points?: { at: [number, number]; label: string }[]; zweit?: { Uk: number; faktor: number; labels: [string, string] } } = {}): Content {
  const n = Math.round(r.Umax / (r.xStep / 5));
  const punkte = (uk: number, faktor: number) => Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const U = (r.Umax * i) / n;
    return [rund(U, 5), rund(kennStrom(U, r.Ua, uk, r.Umax) * faktor, 4)];
  });
  const lines = extra.zweit
    ? [{ points: punkte(Uk, 1), label: extra.zweit.labels[0] }, { points: punkte(extra.zweit.Uk, extra.zweit.faktor), label: extra.zweit.labels[1], dashed: true }]
    : [{ points: punkte(Uk, 1) }];
  return {
    t: "coord", xMax: r.Umax, yMax: 110, xStep: r.xStep, yStep: 10, xLabelEvery: r.xEvery, yLabelEvery: 50, yNumbers: false,
    xLabel: achsenName("U", "V"), yLabel: "Strom am Auffänger", lines,
    ...(extra.points ? { points: extra.points } : {}),
  };
}
const gipfel = (r: Roehre, Uk: number, k: number): [number, number] => { const U = Uk + k * r.Ua; return [rund(U, 5), rund(kennStrom(U, r.Ua, Uk, r.Umax), 4)]; };
const tal = (r: Roehre, Uk: number, k: number): [number, number] => { const U = Uk + (k + 0.3) * r.Ua; return [rund(U, 5), rund(kennStrom(U, r.Ua, Uk, r.Umax), 4)]; };
const kontakt = (rng: Rng) => pick(rng, [1, 1.5, 2, 2.5, 3, 3.5]);
/** Abweichung des Abstands zweier abgelesener Maxima: beide Ablesungen dürfen je um tol danebenliegen */
const abstandTol = (r: Roehre) => 2 * r.tol;
/** Kontaktspannung größer als diese Abweichung, damit die Lage des ersten Maximums nicht als Abstand durchgeht */
const kontaktDeutlich = (rng: Rng, r: Roehre) => pick(rng, [1.5, 2, 2.5, 3, 3.5, 4, 4.5].filter((u) => u > abstandTol(r)));

/** Spektrum als Intensitätskurve: Linien (Lage in nm, Höhe), Kontinuum mit Lücken möglich */
interface Linie { nm: number; hoehe: number; name?: string }
function spektrumBild(linien: Linie[], o: { von?: number; bis?: number; art?: "linien" | "kontinuum" | "absorption"; namen?: boolean; yZahlen?: boolean; /** Lage des höchsten Punkts im Kontinuum in nm */ mitte?: number; /** Kästchenbreite in nm */ schritt?: number } = {}): Content {
  const von = o.von ?? 380, bis = o.bis ?? 720, art = o.art ?? "linien";
  const breite = o.schritt ? 8 : 3;
  const peak = (l: Linie) => `exp(-((x-${l.nm})/${breite})^2)`;
  const huegel = `85*exp(-((x-${o.mitte ?? 570})/170)^2)`;
  const fn = art === "linien"
    ? linien.map((l) => `${l.hoehe}*${peak(l)}`).join("+")
    : art === "kontinuum" ? huegel : `(${huegel})*(1${linien.map((l) => `-0.8*${peak(l)}`).join("")})`;
  return {
    t: "coord", xMin: von, xMax: bis, yMax: 110, xStep: o.schritt ?? 10, yStep: 10, xLabelEvery: o.schritt ? o.schritt * 2 : 50, yLabelEvery: 20,
    ...(o.yZahlen ? {} : { yNumbers: false }),
    xLabel: achsenName("λ", "nm"), yLabel: o.yZahlen ? "Intensität in %" : "Intensität",
    graphs: [{ fn, domain: [von, bis] }],
    ...(o.namen ? { points: linien.map((l) => ({ at: [l.nm, l.hoehe] as [number, number], label: l.name ?? "", place: "n" as const })) } : {}),
  };
}

/** Termschema: Höhen proportional zu den Energien (mit Mindestabstand für die Beschriftung), Pfeile von oben nach unten */
function schema(energien: number[], niveaus: string[], pfeile: { von: number; nach: number; name?: string }[] = []): Content {
  const hoch = energien.length > 2 ? 5 : 3.2;
  const max = energien[energien.length - 1]!;
  const ys: number[] = [];
  energien.forEach((e, i) => ys.push(Math.max(0.5 + (hoch * e) / max, i ? ys[i - 1]! + 0.65 : 0.5)));
  const y = (i: number) => rund(ys[i]!, 4);
  // bei höchstens einem Pfeil schmaler, damit die Beschriftung größer erscheint
  const rechts = pfeile.length > 1 ? 7.8 : 5.6;
  const items: SketchItem[] = niveaus.flatMap((text, i): SketchItem[] => [
    { k: "line", from: [3, y(i)], to: [rechts, y(i)], thick: true },
    { k: "text", at: [1.4, y(i)], text },
  ]);
  pfeile.forEach((p, i) => {
    const x = (pfeile.length > 1 ? 3.6 : 4.3) + i * 1.5;
    items.push({ k: "line", from: [x, y(p.von)], to: [x, y(p.nach)], color: "g2", arrow: true });
    if (p.name) items.push({ k: "text", at: [x + 0.35, rund((y(p.von) + y(p.nach)) / 2, 4)], text: p.name, bold: true });
  });
  return { t: "sketch", width: rechts + 0.2, height: rund(y(niveaus.length - 1) + 0.5, 4), items, alt: `Termschema mit den Niveaus ${niveaus.join(", ")}.` };
}
/** Termschema mit Energieachse (Diagramm ohne Zahlen): bleibt auch über langen Eingaben groß */
function schemaAchse(energien: number[], niveaus: string[], pfeile: { von: number; nach: number; name: string }[]): Content {
  const max = energien[energien.length - 1]!;
  const y = (i: number) => rund(energien[i]! + max * 0.04, 4);
  return {
    t: "coord", xMax: 10, yMax: rund(max * 1.12, 4), xStep: 1, yStep: rund(max * 0.14, 4), xLabelEvery: 20, yLabelEvery: rund(max * 3, 4), yNumbers: false, xLabel: "", yLabel: "Energie",
    lines: [
      ...energien.map((_, i) => ({ points: [[0.5, y(i)], [9, y(i)]] as [number, number][], label: niveaus[i]! })),
      ...pfeile.map((p, k) => ({ points: [[2 + k * 2.5, y(p.von)], [2 + k * 2.5, y(p.nach)]] as [number, number][], arrow: true, color: "g2" as const, label: p.name })),
    ],
  };
}
const niveauText = (i: number, e: number) => `E${"₁₂₃₄"[i]} = ${de(e)} eV`;

// ===========================================================================
// 8.1 Franck-Hertz-Versuch

const TEILE = ["Glühkathode", "Gitter", "Auffänger", "Beschleunigungsspannung", "Gegenspannung", "Strommessgerät"] as const;
/** Ort der Nummer je Teil (Reihenfolge wie TEILE) */
const TEIL_ORT: [number, number][] = [[1.9, 5.4], [5.6, 5.4], [8.5, 5.4], [3.7, 0.45], [6.1, 0.45], [7.65, 0.45]];
function roehreSkizze(nummern: number[]): Content {
  const items: SketchItem[] = [
    { k: "rect", at: [1.0, 2.4], w: 8.4, h: 2.6 },
    { k: "line", from: [1.9, 3.0], to: [1.9, 4.4], thick: true, color: "g2" },
    { k: "line", from: [5.6, 2.6], to: [5.6, 4.8], dashed: true, thick: true },
    { k: "line", from: [8.5, 2.9], to: [8.5, 4.5], thick: true },
    // Heizung der Kathode
    { k: "line", from: [1.9, 4.4], to: [0.4, 4.4] }, { k: "line", from: [1.9, 3.0], to: [0.4, 3.0] },
    { k: "line", from: [0.4, 4.4], to: [0.4, 3.85] }, { k: "line", from: [0.4, 3.0], to: [0.4, 3.55] },
    { k: "line", from: [0.0, 3.85], to: [0.8, 3.85] }, { k: "line", from: [0.2, 3.55], to: [0.6, 3.55], thick: true },
    { k: "text", at: [0.4, 5.4], text: "Heizung" },
    // Beschleunigungsspannung: lange Platte (Plus) zum Gitter hin
    { k: "line", from: [1.9, 3.0], to: [1.9, 1.4] }, { k: "line", from: [5.6, 2.6], to: [5.6, 1.4] },
    { k: "line", from: [1.9, 1.4], to: [3.4, 1.4] }, { k: "line", from: [4.0, 1.4], to: [5.6, 1.4] },
    { k: "line", from: [3.4, 1.15], to: [3.4, 1.65], thick: true }, { k: "line", from: [4.0, 0.85], to: [4.0, 1.95] },
    // Gegenspannung: Plus zum Gitter, Minus zum Auffänger; Messgerät in Reihe
    { k: "line", from: [5.6, 1.4], to: [5.8, 1.4] }, { k: "line", from: [6.4, 1.4], to: [7.3, 1.4] },
    { k: "line", from: [5.8, 0.85], to: [5.8, 1.95] }, { k: "line", from: [6.4, 1.15], to: [6.4, 1.65], thick: true },
    { k: "line", from: [8.0, 1.4], to: [8.5, 1.4] }, { k: "line", from: [8.5, 2.9], to: [8.5, 1.4] },
    { k: "circle", center: [7.65, 1.4], r: 0.35 },
    { k: "text", at: [7.65, 1.4], text: "A" },
    ...TEIL_ORT.map((at, i): SketchItem => ({ k: "text", at, text: String(nummern[i]), bold: true })),
  ];
  return { t: "sketch", width: 10, height: 5.8, items, alt: "Aufbau des Franck-Hertz-Versuchs mit sechs nummerierten Teilen: eine Röhre mit drei Elektroden und geheizter Kathode, darunter zwei Spannungsquellen und ein Messgerät im geschlossenen Stromkreis." };
}

/** Rückmeldung je fälschlich gewähltem Bauteil (nach der Wahl, nicht nach dem Feld) */
const TEIL_GRUND = [
  "Die Glühkathode ist der Ort, an dem die Elektronen starten. Passiert das an dieser Stelle?",
  "Das Gitter lässt Elektronen hindurch und liegt zwischen den beiden anderen Elektroden. Ist das hier so?",
  "Der Auffänger sammelt die Elektronen am Ende ihres Weges. Liegt diese Stelle am Ende?",
  "Diese Quelle macht die Elektronen auf dem ersten Wegstück schneller. Zwischen welchen Elektroden liegt sie?",
  "Diese Quelle bremst die Elektronen auf dem letzten Wegstück. Zwischen welchen Elektroden liegt sie?",
  "Dieses Gerät liegt in Reihe im Stromkreis und zeigt an, wie viele Elektronen ankommen. Sieht diese Stelle so aus?",
];

const aufbau1: Gen = (rng) => {
  const nummern = shuffled(rng, [1, 2, 3, 4, 5, 6]);
  const teile = [...TEILE];
  const zeilen: Inline[][][] = [1, 2, 3, 4, 5, 6].map((n) => {
    const richtig = nummern.indexOf(n);
    return [[`Teil ${n}`], [{ gap: "select", options: teile, answer: richtig, mistakes: teile.map((_, option) => ({ option, message: TEIL_GRUND[option]! })).filter((m) => m.option !== richtig) }]];
  });
  const fuellung = pick(rng, ["Neon", "Quecksilberdampf"]);
  return {
    intro: [...intro(`Eine Röhre für den Franck-Hertz-Versuch ist mit ${fuellung} gefüllt.`), roehreSkizze(nummern)],
    steps: [step("Benenne die sechs Teile.", [tabelle(["Nummer", "Teil"], zeilen, true)],
      "Verfolge den Weg eines Elektrons: Wo startet es, wodurch wird es schneller, wo kommt es an?",
      "Die Glühkathode setzt Elektronen frei. Die Beschleunigungsspannung liegt zwischen Kathode und Gitter. Hinter dem Gitter bremst die Gegenspannung, am Auffänger misst man den Strom.")],
  };
};

const aufbau2: Gen = (rng) => {
  const roehre = pick(rng, ROEHREN), Uk = kontakt(rng);
  // Messbereich je Aufgabe: 3 bis 6 Maxima, hinter dem letzten fällt die Kurve noch sichtbar ab
  const max = between(rng, 3, 6);
  const ende = Uk + (max + 0.4) * roehre.Ua;
  // gröberes Raster, sobald die Achse sonst mehr als 40 Kästchen hätte
  const xStep = [roehre.xStep, 2, 5].find((s) => s >= roehre.xStep && Math.ceil(ende / s) <= 40)!;
  const r: Roehre = { ...roehre, xStep, xEvery: xStep === 1 ? 5 : xStep === 2 ? 10 : 20, tol: Math.max(roehre.tol, xStep / 2), Umax: rund(Math.ceil(ende / xStep) * xStep, 6) };
  const [U1] = gipfel(r, Uk, 1);
  const [T1] = tal(r, Uk, 1);
  const abschnitt = (): Content => {
    const steigt = rng() < 0.5;
    const k = steigt ? between(rng, 0, max - 1) : between(rng, 1, max);
    const von = Math.ceil((Uk + (k + (steigt ? 0.45 : 0.02)) * r.Ua) * 10) / 10;
    const bis = Math.floor((Uk + (k + (steigt ? 0.9 : 0.2)) * r.Ua) * 10) / 10;
    const grund = `Suche ${de(von)} V auf der waagerechten Achse und folge der Kurve nach rechts bis ${de(bis)} V. Geht sie nach oben oder nach unten?`;
    const richtig = steigt ? "steigt der Strom" : "fällt der Strom";
    return { t: "text", parts: [`Zwischen ${zg(von, "V")} und ${zg(bis, "V")} `, selectGap(rng, richtig, [{ text: steigt ? "fällt der Strom" : "steigt der Strom", grund }, { text: "bleibt der Strom gleich", grund }]), "."] };
  };
  const merkmal: Content = rng() < 0.5
    ? { t: "text", parts: ["Die Maxima folgen ", selectGap(rng, "in etwa gleichen Abständen", [{ text: "in immer größeren Abständen", grund: "Vergleiche die Abstände der Spitzen mit dem Gitter." }, { text: "in immer kleineren Abständen", grund: "Vergleiche die Abstände der Spitzen mit dem Gitter." }]), "."] }
    : { t: "text", parts: ["Von einem Maximum zum nächsten ", selectGap(rng, "wird die Spitze höher", [{ text: "wird die Spitze niedriger", grund: "Vergleiche die Höhe der linken und der rechten Spitze." }, { text: "bleibt die Höhe gleich", grund: "Lege in Gedanken eine waagerechte Linie durch die erste Spitze. Wo liegen die anderen?" }]), "."] };
  return {
    intro: [...intro(`Du erhöhst die Beschleunigungsspannung $U$ langsam und misst den Strom am Auffänger (Füllung: ${r.name}).`), kennBild(r, Uk)],
    steps: [
      step("Beschreibe den Verlauf des Stroms.", [abschnitt(), abschnitt(), abschnitt(), merkmal],
        "Fahre die Kurve in Gedanken von links nach rechts nach.", "Der Strom steigt mit der Spannung, fällt hinter jedem Maximum ab und steigt dann erneut. Die Maxima liegen in gleichen Abständen und werden höher."),
      step(`Lies ab: Wie viele Maxima zeigt die Kennlinie, und bei welcher Spannung liegt das erste?`, [
        zahlZeile("Anzahl der Maxima: ", max, "", 0, "Zähle jede Spitze, hinter der die Kurve wieder fällt, bis zum rechten Rand. Ist der Rand selbst eine Spitze?"),
        zahlZeile("Erstes Maximum bei: ", rund(U1, 3), "V", r.tol, "Gehe von der linken Spitze senkrecht nach unten. Von welcher beschrifteten Zahl aus zählst du die Kästchen?", [{ wert: rund(T1, 3), frage: "Liest du die Spitze oder das Tal ab?" }]),
      ], "Ein Maximum ist eine Stelle, an der die Kurve von Steigen in Fallen wechselt.", `Die Kennlinie hat ${max} Maxima, das erste liegt bei etwa ${zg(U1, "V", undefined, 3)}.`,
        { hintRetry: "Zähle nur Spitzen, hinter denen die Kurve wieder fällt. Wo auf der waagerechten Achse steht die linke davon?" }),
    ],
  };
};

const aufbau3: Gen = (rng) => {
  const r = pick(rng, ROEHREN);
  const G = pick(rng, [0.5, 1, 1.5, 2]);
  // Elektronen nach einigen Stößen: Restenergie am Gitter, immer kleiner als die Anregungsenergie
  const stoesse = pick(rng, [1, 2]);
  const umkehrer = pick(rng, [1, 2]);
  const zehntel = (von: number, bis: number) => Array.from({ length: Math.round((bis - von) * 10) + 1 }, (_, i) => rund(von + i / 10, 3));
  const rest = shuffled(rng, [...pickN(rng, zehntel(0.1, rund(G - 0.2, 3)), umkehrer), ...pickN(rng, zehntel(rund(G + 0.3, 3), rund(r.Ua - 0.3, 3)), 3 - umkehrer)]);
  const zeilen: Inline[][][] = rest.map((e, i) => {
    const UB = rund(stoesse * r.Ua + e, 4);
    const kommt = e > G;
    return [
      [`${i + 1}: $U =$ ${zg(UB, "V")}`],
      [zahlGap(e, { unit: "eV", tolerance: 0.06, decimal: true, mistakes: sonst(e, 0.06, "Wie viel Energie bringt die Spannung dieser Zeile mit, und wie viel geben die Stöße ab?") })],
      [selectGap(rng, kommt ? "erreicht den Auffänger" : "kehrt vor dem Auffänger um", [{ text: kommt ? "kehrt vor dem Auffänger um" : "erreicht den Auffänger", grund: `Vergleiche die Restenergie mit der Energie, die die Gegenspannung von ${de(G)} V dem Elektron abverlangt.` }])],
    ];
  });
  return {
    intro: [...intro(`Zwischen Gitter und Auffänger liegt eine Gegenspannung von ${zg(G, "V", "U_2")}. Jedes Elektron hat im Rohr (${r.name}) ${stoesse === 1 ? "einmal" : "zweimal"} unelastisch gestoßen und dabei je ${ev(r.Ua)} abgegeben. Die Kontaktspannung bleibt unberücksichtigt.`)],
    steps: [
      step("Berechne für jede Beschleunigungsspannung $U$ die Energie am Gitter und entscheide, ob das Elektron ankommt.",
        [tabelle(["Elektron", "Restenergie am Gitter", "Ergebnis"], zeilen)],
        "Die Spannung $U$ gibt dem Elektron die Energie $e \\cdot U$, in Elektronenvolt ist das der Zahlenwert von $U$. Die Stöße ziehen Energie ab.",
        rest.map((e) => `Restenergie ${ev(e)}: ${e > G ? "mehr" : "weniger"} als die ${ev(G)}, die die Gegenspannung verlangt: Das Elektron ${e > G ? "erreicht den Auffänger" : "kehrt um"}.`).join(" "),
        { hintRetry: `Jeder Stoß nimmt dem Elektron ${ev(r.Ua)}. Was bleibt von $e \\cdot U$ nach ${stoesse === 1 ? "einem Stoß" : "zwei Stößen"} übrig?` }),
      frageSchritt(rng, {
        f: "Wozu dient die Gegenspannung?",
        r: "Sie hält sehr langsame Elektronen vom Auffänger fern.",
        w: [
          { text: "Sie beschleunigt die Elektronen auf dem Weg zum Auffänger.", grund: "Eine Gegenspannung wirkt gegen die Bewegung. Was geschieht mit einem Elektron, das in ein solches Feld läuft?" },
          { text: "Sie ionisiert die Gasatome hinter dem Gitter.", grund: "Die Gegenspannung ist viel kleiner als die Anregungsspannung. Reicht sie dafür?" },
          { text: "Sie erhöht die Zahl der Elektronen an der Kathode.", grund: "Wie viele Elektronen austreten, hängt an der Heizung. Wo liegt die Gegenspannung?" },
        ],
        h: "Überlege, welche Elektronen die Strecke gegen das Feld gerade noch schaffen.",
        e: "Nur Elektronen mit genug Energie überwinden die Gegenspannung. Deshalb bricht der Strom ein, wenn viele Elektronen ihre Energie beim Stoß abgegeben haben.",
      }),
    ],
  };
};

// ---- atomh-franck-hertz-deutung
const MAXMIN = [
  { links: "1. Maximum", rechts: "Die Elektronen erreichen am Gitter fast die Anregungsenergie, ihre Stöße sind noch elastisch." },
  { links: "1. Minimum", rechts: "Viele Elektronen haben kurz vor dem Gitter einmal unelastisch gestoßen und kaum Energie übrig." },
  { links: "2. Maximum", rechts: "Nach einem Stoß haben die Elektronen wieder genug Energie, um fast ein zweites Mal anzuregen." },
  { links: "2. Minimum", rechts: "Viele Elektronen haben zweimal unelastisch gestoßen und kaum Energie übrig." },
];
const deut1: Gen = (rng) => {
  const r = pick(rng, ROEHREN), Uk = kontakt(rng);
  const orte: [number, number][] = [gipfel(r, Uk, 1), tal(r, Uk, 1), gipfel(r, Uk, 2), tal(r, Uk, 2)];
  const order = shuffled(rng, [0, 1, 2, 3]);
  const namen = order.map((_, i) => "ABCD"[order.indexOf(i)]!);
  const points = orte.map((at, i) => ({ at, label: namen[i]! }));
  const paare = shuffled(rng, [0, 1, 2, 3]).map((i) => ({
    links: `Punkt ${namen[i]!}`, rechts: MAXMIN[i]!.rechts,
    grund: "Liegt der Punkt auf einer Spitze oder in einem Tal, und wie viele Stöße passen in diese Spannung?",
  }));
  return {
    intro: [...intro(`Die Kennlinie stammt aus einem Franck-Hertz-Versuch mit ${r.mit}.`), kennBild(r, Uk, { points })],
    steps: [step("Ordne jedem markierten Punkt die passende Deutung zu.", [zuordnen(rng, paare)],
      "Spitzen: Die Elektronen kommen noch gut an. Täler: Viele Elektronen haben gerade Energie abgegeben.",
      orte.map((_, i) => `${namen[i]!} (${MAXMIN[i]!.links}): ${MAXMIN[i]!.rechts}`).join(" "))],
  };
};

const deut2: Gen = (rng) => {
  const d = pick(rng, [4, 5, 6]);
  const U = pick(rng, [25, 30, 40, 45, 50, 60, 65, 70]);
  const n = Math.floor(U / NE.Ua);
  const x1 = rund((d * NE.Ua) / U, 3);
  // Fehlerwerte, die mit einer anderen Antwort zusammenfallen, fallen weg
  const frei = (x: number) => [n, x1, (n + 1) * NE.Ua].every((a) => Math.abs(x - a) > 0.1);
  return {
    intro: intro(`In einer Röhre mit Neon ist das Gitter ${zg(d, "cm", "d")} von der Kathode entfernt. Zwischen beiden liegt ${zg(U, "V", "U")}. Die Feldstärke ist überall gleich, die Kontaktspannung bleibt unberücksichtigt. Ein Elektron regt ein Neonatom mit ${ev(NE.Ua)} an.`),
    steps: [
      step("Wie viele Leuchtschichten siehst du zwischen Kathode und Gitter, und wo liegt die erste?", [
        zahlZeile("Anzahl der Schichten: ", n, "", 0, "Wie oft passt die Anregungsenergie ganz in die Energie, die das Elektron bis zum Gitter gewinnt?", frei(n + 1) ? [{ wert: n + 1, frage: "Reicht die Energie am Gitter wirklich für so viele Anregungen?" }] : []),
        zahlZeile("Abstand der ersten Schicht von der Kathode: ", x1, "cm", 0.06, "Welcher Bruchteil der gesamten Spannung reicht für eine Anregung? Derselbe Bruchteil gilt für den Weg.", frei(d / n) ? [{ wert: rund(d / n, 3), frage: "Die Schicht entsteht dort, wo das Elektron die Anregungsenergie erreicht. Hängt das an der Anzahl der Schichten?" }] : []),
      ], "Ein Elektron gewinnt seine Energie gleichmäßig mit dem Weg. Wo erreicht es zum ersten Mal die Anregungsenergie?",
        `Die Energie wächst mit dem Weg: $E(x) = e \\cdot U \\cdot \\frac{x}{d}$. Die erste Schicht liegt bei ${zg(x1, "cm", "x_1", 3)}. In der Röhre ${n === 1 ? "liegt eine Schicht" : `liegen ${n} Schichten`}.`),
      step("Ab welcher Spannung kommt die nächste Schicht dazu?", [zahlZeile("Spannung: ", rund((n + 1) * NE.Ua, 4), "V", 0.4, "Wie viele Anregungsenergien muss ein Elektron für eine weitere Schicht insgesamt abgeben können?", [{ wert: n * NE.Ua, frage: "Diese Schichten gibt es schon. Was braucht die nächste zusätzlich?" }])],
        "Für jede Schicht braucht ein Elektron einmal die Anregungsenergie.",
        `Für ${n + 1} Schichten braucht es ${zg((n + 1) * NE.Ua, "V")}, also ${n + 1} mal die Anregungsspannung. Genau dort hat auch die Kennlinie ein Maximum.`),
    ],
  };
};

const deut3: Gen = (rng) => {
  const r = NE;
  const Us = pickN(rng, [25, 28, 30, 32, 41, 45, 50, 60, 65, 70, 78], 3).sort((a, b) => a - b);
  const groesser = rng() < 0.5;
  // Ausgangs- und neue Spannung: beide mit mehreren Schichten, mit verschiedener Schichtzahl
  const stufen = [40, 45, 50, 60, 65, 70, 78];
  const klein = pick(rng, stufen.filter((U) => U < 3 * r.Ua + 20 && U < 70));
  const gross = pick(rng, stufen.filter((U) => Math.floor(U / r.Ua) > Math.floor(klein / r.Ua)));
  const [vorher, nachher] = groesser ? [klein, gross] : [gross, klein];
  const gesamt = rng() < 0.5;
  const zeilen: Inline[][][] = Us.map((U) => {
    const k = Math.floor(U / r.Ua);
    return [[zg(U, "V", "U")], [zahlGap(k, { tolerance: 0, decimal: true, mistakes: sonst(k, 0, "Wie oft passt die Anregungsenergie ganz in die Energie dieser Zeile?") })],
      [zahlGap(rund(U - k * r.Ua, 3), { unit: "eV", tolerance: 0.15, decimal: true, mistakes: sonst(rund(U - k * r.Ua, 3), 0.15, "Ziehe von der Energie dieser Zeile alle abgegebenen Portionen ab. Was bleibt?") })]];
  });
  const satz = (anfang: string, richtig: string, falsch: { text: string; grund: string }[]): Content => ({ t: "text", parts: [anfang, selectGap(rng, richtig, falsch), "."] });
  return {
    intro: intro(`Eine Röhre mit ${r.mit} hat die Anregungsenergie ${ev(r.Ua)}. Ein Elektron durchläuft die Spannung $U$ und stößt jedes Mal unelastisch, sobald seine Energie reicht. Die Kontaktspannung bleibt unberücksichtigt.`),
    steps: [
      step("Gib für jede Spannung die Zahl der unelastischen Stöße und die Energie am Gitter an.", [tabelle(["Spannung", "Stöße", "Energie am Gitter"], zeilen)],
        "Wie oft passt die Anregungsenergie in die Energie $e \\cdot U$? Der Rest bleibt dem Elektron.",
        Us.map((U) => `${zg(U, "V")}: ${Math.floor(U / r.Ua)} ${Math.floor(U / r.Ua) === 1 ? "Stoß" : "Stöße"}, Rest ${ev(U - Math.floor(U / r.Ua) * r.Ua)}.`).join(" "),
        { hintRetry: `Vergleiche jede Energie mit dem Ein- und Mehrfachen von ${ev(r.Ua)}. Wie viele Portionen passen ganz hinein?` }),
      step(`In der Röhre liegen zunächst ${zg(vorher, "V")} an. Nun werden es ${zg(nachher, "V")}. Was geschieht?`, [
        satz("Die erste Schicht rückt ", groesser ? "näher zur Kathode" : "näher zum Gitter", [{ text: groesser ? "näher zum Gitter" : "näher zur Kathode", grund: "Auf welchem Weg hat das Elektron bei dieser Feldstärke die Anregungsenergie gewonnen?" }]),
        satz("Der Abstand zweier Schichten wird ", groesser ? "kleiner" : "größer", [{ text: groesser ? "größer" : "kleiner", grund: "Wie ändert sich die Feldstärke? Wie lang ist dann die Strecke für eine Anregungsenergie?" }, { text: "nicht verändert", grund: "Die Strecke für die Anregungsenergie hängt von der Feldstärke ab. Was ändert sich daran?" }]),
        satz("Die Zahl der Schichten ", groesser ? "nimmt zu" : "nimmt ab", [{ text: groesser ? "nimmt ab" : "nimmt zu", grund: "Wie viele Anregungsenergien passen in die gesamte Energie?" }, { text: "bleibt gleich", grund: "Ändert sich die gesamte Energie des Elektrons? Wie viele Anregungen reichen dann?" }]),
        gesamt
          ? satz("Die Energie, die ein Elektron insgesamt aus dem Feld zwischen Kathode und Gitter gewinnt, ", groesser ? "wird größer" : "wird kleiner", [{ text: groesser ? "wird kleiner" : "wird größer", grund: "Womit berechnest du die Energie, die das Feld an einem Elektron verrichtet?" }, { text: "bleibt gleich", grund: "Die Energie ist $e \\cdot U$. Was ändert sich hier?" }])
          : satz("Die Energie, die ein Neonatom bei einer Anregung aufnimmt, ", "bleibt gleich", [{ text: "wird größer", grund: "Woher kennt das Atom die angelegte Spannung? Wovon hängen seine Niveaus ab?" }, { text: "wird kleiner", grund: "Hängt der Niveauabstand eines Atoms von der Spannung an der Röhre ab?" }]),
      ], "Die Spannung bestimmt, wie stark das Feld ist. Was bestimmt dagegen das Atom?",
        groesser ? "Höhere Spannung bedeutet stärkeres Feld: Die Anregung geschieht früher, die Schichten liegen dichter und es passen mehr hinein. Der Niveauabstand des Atoms bleibt." : "Kleinere Spannung bedeutet schwächeres Feld: Die Anregung geschieht später, die Schichten liegen weiter auseinander und es passen weniger hinein. Der Niveauabstand des Atoms bleibt."),
    ],
  };
};

// ---- atomh-anregungsenergie (eA)
/** Energie in Joule als Zahl mit fester Zehnerpotenz (normiert) */
const jouleZeile = (E: number, relTol = 0.05): Content => {
  const exp = E >= 1e-18 ? -18 : -19;
  const m = rund(E / 10 ** exp, 3);
  return { t: "text", parts: ["$E_{\\mathrm{a}} =$ ", zahlGap(m, { decimal: true, tolerance: rund(m * relTol, 2), mistakes: sonst(m, rund(m * relTol, 2), "Wie viel Joule ist ein Elektronenvolt? Multipliziere deinen Wert in eV damit und achte auf die Zehnerpotenz hinter dem Feld.") }), ` $\\cdot 10^{${exp}}\\,\\mathsf{J}$`] };
};
const jouleText = (E: number) => {
  const exp = E >= 1e-18 ? -18 : -19;
  return `${de(E / 10 ** exp, 3).replace(",", "{,}")} \\cdot 10^{${exp}}\\,\\mathsf{J}`;
};
const anr1: Gen = (rng) => {
  const r = pick(rng, ROEHREN), Uk = kontaktDeutlich(rng, r);
  const max = Math.min(3, maxZahl(r, Uk));
  const Us = Array.from({ length: max }, (_, i) => gipfel(r, Uk, i + 1)[0]);
  return {
    intro: [...intro(`Die Kennlinie stammt aus einem Franck-Hertz-Versuch mit ${r.mit}.`), kennBild(r, Uk)],
    steps: [
      step("Lies die Spannung der ersten Maxima ab.", Us.map((U, i) => zahlZeile(`Maximum ${i + 1}: `, rund(U, 3), "V", r.tol, "Von welcher beschrifteten Zahl aus zählst du die Kästchen bis unter diese Spitze?", [{ wert: rund(tal(r, Uk, i + 1)[0], 3), frage: "Liest du die Spitze oder das Tal ab?" }])),
        "Suche die höchsten Stellen der Kurve und lies den Wert an der waagerechten Achse ab.",
        `Die Maxima liegen bei ${Us.map((U) => zg(U, "V", undefined, 3)).join(", ")}.`,
        { hintRetry: `Ein Kästchen auf der waagerechten Achse sind ${zg(r.xStep, "V")}. Zähle von der nächsten Zahl aus bis unter die Spitze.` }),
      step("Bestimme den mittleren Abstand $\\Delta U$ zweier benachbarter Maxima.", [zahlZeile("$\\Delta U =$ ", r.Ua, "V", abstandTol(r), "Welche zwei Spannungen aus dem ersten Schritt gehören zu benachbarten Maxima?", [{ wert: rund(Us[0]!, 3), frage: "Das ist die Lage eines einzelnen Maximums. Gesucht ist der Abstand zweier Maxima." }, { wert: rund(Us[max - 1]! - Us[0]!, 3), frage: "Zwischen dem ersten und dem letzten Maximum liegen mehrere Abstände. Wie viele?" }])],
        "Ziehe zwei benachbarte Werte voneinander ab. Mehrere Abstände kannst du mitteln.",
        `$\\Delta U \\approx ${de(r.Ua)}\\,\\mathsf{V}$`,
        { hintRetry: "Welche beiden Zahlen aus dem ersten Schritt stehen direkt nebeneinander? Was liefert ihre Differenz?" }),
    ],
  };
};
const anr2: Gen = (rng) => {
  const r = pick(rng, ROEHREN), Uk = kontaktDeutlich(rng, r);
  const E = r.Ua * 1.602e-19;
  return {
    intro: [...intro(`Die Kennlinie stammt aus einem Franck-Hertz-Versuch mit ${r.mit}.`), kennBild(r, Uk)],
    steps: [
      step("Berechne die Anregungsenergie in Elektronenvolt.", [groesse(r.Ua, "eV", "$E_{\\mathrm{a}} =$", ["eV", "J", "V"], rund(abstandTol(r) / r.Ua, 3))],
        "Lies den Abstand zweier benachbarter Maxima ab. Was bedeutet er für die Energie eines Elektrons?",
        `Der Abstand der Maxima ist etwa ${zg(r.Ua, "V")}, also $E_{\\mathrm{a}} = e \\cdot \\Delta U \\approx ${de(r.Ua)}\\,\\mathsf{eV}$.`,
        { hintRetry: "Lies zwei benachbarte Spitzen ab. Welche Energie gewinnt ein Elektron zwischen diesen beiden Spannungen?" }),
      // Folgerechnung aus dem Ablesewert: dieselbe Abweichung wie in Schritt 1, dazu 1 % für das Runden
      step("Gib die Anregungsenergie in Joule an.", [jouleZeile(E, rund(abstandTol(r) / r.Ua, 3) + 0.01)],
        "Ein Elektronenvolt ist die Energie, die ein Elektron beim Durchlaufen von einem Volt gewinnt. Wie viel Joule sind das?",
        `$1\\,\\mathsf{eV} = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{J}$, also $E_{\\mathrm{a}} \\approx ${jouleText(E)}$.`,
        { hintRetry: "Multipliziere deinen Wert in eV mit $1{,}602 \\cdot 10^{-19}$. Welche Zehnerpotenz steht schon hinter dem Feld?" }),
    ],
  };
};
const anr3: Gen = (rng) => {
  const Ua = pick(rng, [4.9, 5.6, 6.7, 8.4]);
  const Uk = pick(rng, [1.2, 1.7, 2.1, 2.6, 3.2, 3.8]);
  const ns = [1, 2, 3, 4];
  const U = ns.map((n) => rund(Uk + n * Ua, 4));
  const bild: Content = {
    t: "coord", xMax: 5, yMax: Math.min(40, Math.ceil(U[3]!) + 3), xStep: 1, yStep: 1, xLabelEvery: 1, yLabelEvery: 5, xLabel: "Nummer n", yLabel: achsenName("U", "V"),
    place: ns.map((n, i) => ({ gap: "gridpoint" as const, label: `Maximum ${n}`, answer: [n, U[i]!] as [number, number], tolerance: 0.55 })),
  };
  return {
    intro: intro("In einem Franck-Hertz-Versuch liegen die ersten vier Maxima bei den Spannungen in der Tabelle. Eine Kontaktspannung verschiebt alle Maxima um denselben Betrag."),
    steps: [
      step("Trage die vier Messpunkte in das Diagramm ein.", [tabelle(["$n$", "$U$ in $\\mathsf{V}$"], ns.map((n, i) => [[String(n)], [de(U[i]!)]])), bild],
        "Nach rechts die Nummer, nach oben die Spannung. Runde auf das nächste Kästchen.", "Die Punkte liegen auf einer Geraden."),
      step("Bestimme die Anregungsspannung $\\Delta U$ als Steigung der Geraden.", [zahlZeile("$\\Delta U =$ ", Ua, "V", 0.15, "Um wie viel wächst die Spannung, wenn $n$ um eins größer wird?", [{ wert: rund(U[3]! / 4, 3), frage: "Geht die Gerade durch den Ursprung? Nimm zwei Punkte und bilde die Differenzen." }])],
        "Steigung: Unterschied der Spannungen geteilt durch den Unterschied der Nummern. Nimm die Werte aus der Tabelle.",
        `$\\Delta U = \\frac{${de(U[3]!).replace(",", "{,}")}\\,\\mathsf{V} - ${de(U[0]!).replace(",", "{,}")}\\,\\mathsf{V}}{3} \\approx ${de(Ua).replace(",", "{,}")}\\,\\mathsf{V}$`,
        { hintRetry: `Ziehe ${de(U[0]!)} V von ${de(U[3]!)} V ab. Wie viele Schritte in $n$ liegen dazwischen?` }),
      step("Die Maxima liegen ohne Kontaktspannung bei $n \\cdot \\Delta U$. Berechne die Kontaktspannung $U_{\\mathrm{K}}$ und die Anregungsenergie in Joule.", [
        zahlZeile("$U_{\\mathrm{K}} =$ ", Uk, "V", 0.15, "Vergleiche das erste Maximum mit der Spannung, die allein für eine Anregung nötig ist.", [{ wert: U[0]!, frage: "Das ist die Lage des ersten Maximums. Welcher Teil davon ist die Anregung?" }]),
        jouleZeile(Ua * 1.602e-19),
      ], "Beim ersten Maximum besteht die Spannung aus der Kontaktspannung und einmal $\\Delta U$.",
        `$U_{\\mathrm{K}} = U_1 - \\Delta U \\approx ${de(Uk).replace(",", "{,}")}\\,\\mathsf{V}$ und $E_{\\mathrm{a}} = e \\cdot \\Delta U \\approx ${jouleText(Ua * 1.602e-19)}$.`,
        { hintRetry: `Vergleiche das erste Maximum bei ${de(U[0]!)} V mit deinem $\\Delta U$. Für die Energie brauchst du nur $\\Delta U$.` }),
    ],
  };
};

// ---- atomh-anregung-art (eA)
type Art = "Elektron" | "Photon" | "beide";
const ART_AUSSAGEN: { t: string; a: Art }[] = [
  { t: "Es kann Energie abgeben und den Rest behalten.", a: "Elektron" },
  { t: "Es wird ganz aufgenommen und ist dann weg.", a: "Photon" },
  { t: "Seine Energie muss genau passen.", a: "Photon" },
  { t: "Mit mehr Energie als nötig kann es trotzdem anregen.", a: "Elektron" },
  { t: "Es überträgt Energie auf das Atom.", a: "beide" },
  { t: "Danach kann das Atom Licht aussenden.", a: "beide" },
  { t: "Es stößt im Franck-Hertz-Versuch die Atome an.", a: "Elektron" },
  { t: "Es liefert die Energie bei der Resonanzabsorption.", a: "Photon" },
  { t: "Seine Energie ist $E = h \\cdot f$.", a: "Photon" },
  { t: "Eine Beschleunigungsspannung gibt ihm Energie.", a: "Elektron" },
];
const art1: Gen = (rng) => {
  const elektron = pickN(rng, ART_AUSSAGEN.filter((x) => x.a === "Elektron"), 2);
  const photon = pickN(rng, ART_AUSSAGEN.filter((x) => x.a === "Photon"), 2);
  const beide = pickN(rng, ART_AUSSAGEN.filter((x) => x.a === "beide"), 1);
  const wahl3: Art[] = ["Elektron", "Photon", "beide"];
  const zeilen: Inline[][][] = shuffled(rng, [...elektron, ...photon, ...beide]).map((x) => [[x.t], [{ gap: "select", options: wahl3, answer: wahl3.indexOf(x.a) }]]);
  return {
    intro: intro("Ein Atom kann durch ein stoßendes Elektron oder durch ein Photon angeregt werden."),
    steps: [step("Gilt die Aussage für das Elektron, für das Photon oder für beide?", [tabelle(["Aussage", "gilt für"], zeilen)],
      "Überlege bei jeder Aussage: Ist das Teilchen danach noch da? Kann es Energie zurückbehalten?",
      "Ein Photon wird ganz aufgenommen, seine Energie muss genau passen. Ein Elektron gibt nur die passende Portion ab und behält den Rest.")],
  };
};

const ATOME = [
  { name: "Ein Quecksilberatom", e2: 4.9, e3: 6.7 },
  { name: "Ein Natriumatom", e2: 2.1, e3: 3.75 },
  { name: "Ein Wasserstoffatom", e2: 10.2, e3: 12.1 },
  { name: "Ein Modellatom", e2: 3.0, e3: 4.6 },
  { name: "Ein Atom eines unbekannten Elements", e2: 1.8, e3: 3.5 },
  { name: "Ein Atom eines zweiten Modells", e2: 2.4, e3: 3.9 },
];
const MOEGLICH = ["keine Anregung", "nur auf Niveau 2", "nur auf Niveau 3", "auf Niveau 2 oder 3"];
const art2: Gen = (rng) => {
  const a = pick(rng, ATOME);
  const zwischen = rund((a.e2 + a.e3) / 2, 3);
  const faelle = [
    { typ: "Elektron", e: rund(a.e2 - 0.4, 3), r: 0 },
    { typ: "Elektron", e: zwischen, r: 1 },
    { typ: "Elektron", e: rund(a.e3 + 0.3, 3), r: 3 },
    { typ: "Photon", e: a.e2, r: 1 },
    { typ: "Photon", e: a.e3, r: 2 },
    { typ: "Photon", e: zwischen, r: 0 },
  ];
  const gewaehlt = shuffled(rng, [faelle[pick(rng, [0, 1])]!, faelle[2]!, faelle[pick(rng, [3, 4])]!, faelle[5]!]);
  const zeilen: Inline[][][] = gewaehlt.map((f) => [[`${f.typ} mit ${ev(f.e)}`], [{
    gap: "select", options: MOEGLICH, answer: f.r,
    mistakes: MOEGLICH.map((_, option) => ({ option, message: f.typ === "Photon" ? "Ein Photon wird nur als Ganzes aufgenommen. Passt seine Energie genau zu einem Niveau?" : "Ein Elektron darf Energie übrig behalten. Welche Niveaus sind mit seiner Energie erreichbar?" })).filter((m) => m.option !== f.r),
  }]]);
  return {
    intro: [...intro(`${a.name} ist im Grundzustand. Das Niveauschema zeigt die ersten drei Niveaus.`), schema([0, a.e2, a.e3], [niveauText(0, 0), niveauText(1, a.e2), niveauText(2, a.e3)])],
    steps: [step("Auf welches Niveau kann das Atom angeregt werden?", [tabelle(["Teilchen", "Möglich"], zeilen)],
      "Vergleiche die Energie mit den Abständen zum Grundzustand. Für Elektronen und Photonen gelten verschiedene Regeln.",
      `Ein Elektron kann jedes Niveau erreichen, dessen Energie höchstens so groß wie seine eigene ist. Ein Photon muss genau ${ev(a.e2)} oder ${ev(a.e3)} haben.`)],
  };
};

const art3: Gen = (rng) => {
  const a = pick(rng, [
    { name: "Natriumdampf", e2: 2.1, e3: 3.75 },
    { name: "ein Gas aus Modellatomen", e2: 2.5, e3: 3.1 },
    { name: "ein Gas aus Modellatomen", e2: 1.9, e3: 2.75 },
    { name: "ein Gas aus Modellatomen", e2: 2.25, e3: 2.9 },
    { name: "ein Gas aus Modellatomen", e2: 2.0, e3: 2.55 },
  ]);
  const l2 = rund(HC / a.e2, 3), l3 = rund(HC / a.e3, 3);
  const frequenz = (e: number) => rund(e / 4.136e-15 / 1e12, 3);
  const andere = pickN(rng, [1.7, 1.9, 2.3, 2.6, 2.8, 3.1, 3.4, 3.9].filter((e) => Math.abs(e - a.e2) > 0.15 && Math.abs(e - a.e3) > 0.15), 2);
  const photonen = shuffled(rng, [a.e2, a.e3, ...andere]);
  const zeilen: Inline[][][] = photonen.map((e) => {
    const weg = e === a.e2 || e === a.e3;
    return [[zg(frequenz(e), "THz", "f")], [selectGap(rng, weg ? "wird absorbiert" : "geht durch", [{ text: weg ? "geht durch" : "wird absorbiert", grund: "Berechne die Photonenenergie aus der Frequenz und vergleiche sie mit den Niveauabständen." }])]];
  });
  return {
    intro: [...intro(`Licht mit kontinuierlichem Spektrum (sichtbar und UV) fällt durch ${a.name}. Die Atome sind im Grundzustand.`), schema([0, a.e2, a.e3], [niveauText(0, 0), niveauText(1, a.e2), niveauText(2, a.e3)])],
    steps: [
      step("Berechne die beiden Wellenlängen, die vom Grundzustand aus angeregt werden.", [
        groesse(HC / a.e2, "nm", "$\\lambda_{1 \\to 2} =$", ["nm", "µm", "eV"]),
        groesse(HC / a.e3, "nm", "$\\lambda_{1 \\to 3} =$", ["nm", "µm", "eV"]),
      ], H_C_HINWEIS, `$\\lambda_{1 \\to 2} \\approx ${de(l2, 3)}\\,\\mathsf{nm}$ und $\\lambda_{1 \\to 3} \\approx ${de(l3, 3)}\\,\\mathsf{nm}$.`,
        { hintRetry: "Der Abstand zum Grundzustand ist die Photonenenergie. Teile $h \\cdot c$ durch diesen Abstand." }),
      step("Welche dieser Photonen aus dem Licht werden von den Atomen absorbiert?", [tabelle(["Photon", "Schicksal"], zeilen)],
        "Es gilt $E = h \\cdot f$ mit $h \\approx 4{,}14 \\cdot 10^{-15}\\,\\mathsf{eV \\cdot s}$. Wann nimmt ein Atom ein Photon auf?",
        `Absorbiert werden nur ${zg(frequenz(a.e2), "THz")} (${de(a.e2)} eV) und ${zg(frequenz(a.e3), "THz")} (${de(a.e3)} eV). Die anderen passen zu keinem Niveauabstand.`),
    ],
  };
};

// ===========================================================================
// 8.2 Linienspektren

const LAMPEN = [
  { name: "Wasserstoff", linien: [410, 434, 486, 656] },
  { name: "Helium", linien: [447, 502, 588, 668] },
  { name: "Quecksilber", linien: [405, 436, 546, 578] },
  { name: "Neon", linien: [585, 614, 640, 703] },
  { name: "Cadmium", linien: [468, 480, 509, 644] },
];
const zufallsHoehen = (rng: Rng, n: number) => pickN(rng, [30, 40, 50, 60, 70, 80, 90, 100], n);
const lampenLinien = (rng: Rng, l: (typeof LAMPEN)[number], n = 4): Linie[] => {
  const nm = pickN(rng, l.linien, n).sort((a, b) => a - b);
  const h = zufallsHoehen(rng, n);
  return nm.map((x, i) => ({ nm: x, hoehe: h[i]! }));
};

const SPEK_ART = ["Emissionslinienspektrum", "kontinuierliches Spektrum", "Absorptionslinienspektrum"];
const SPEK_QUELLE = ["leuchtendes Gas bei niedrigem Druck", "glühender fester Körper", "weißes Licht hinter kaltem Gas"];
const SPEK_QUELLE_SATZ = ["ein leuchtendes Gas bei niedrigem Druck", "ein glühender fester Körper", "weißes Licht hinter einem kalten Gas"];
const linien1: Gen = (rng) => {
  // Arten mit Wiederholung (nicht durch Ausschluss lösbar), aber nie dreimal dieselbe
  const reihenfolge = [pick(rng, [0, 1, 2]), pick(rng, [0, 1, 2]), pick(rng, [0, 1, 2])];
  if (new Set(reihenfolge).size === 1) reihenfolge[pick(rng, [0, 1, 2])] = (reihenfolge[0]! + between(rng, 1, 2)) % 3;
  const steps: Step[] = reihenfolge.map((art, i) => {
    const lampe = pick(rng, LAMPEN);
    const linien = lampenLinien(rng, lampe, pick(rng, [3, 4]));
    const bild = spektrumBild(linien, { art: art === 0 ? "linien" : art === 1 ? "kontinuum" : "absorption" });
    return step(`Spektrum ${i + 1}: Benenne die Art des Spektrums und die passende Quelle.`, [
      bild,
      { t: "text", parts: ["Art: ", selectGap(rng, SPEK_ART[art]!, SPEK_ART.filter((_, k) => k !== art).map((text) => ({ text, grund: "Schau, ob es einzelne helle Spitzen, eine durchgehende Kurve oder dunkle Einschnitte in einer Kurve sind." })))] },
      { t: "text", parts: ["Quelle: ", selectGap(rng, SPEK_QUELLE[art]!, SPEK_QUELLE.filter((_, k) => k !== art).map((text) => ({ text, grund: "Einzelne Atome senden nur bestimmte Wellenlängen aus. Dicht gepackte Teilchen in einem heißen Körper senden alle aus." })))] },
    ], "Achte darauf, wo zwischen den Spitzen noch Intensität zu sehen ist.", `Spektrum ${i + 1} ist ein ${SPEK_ART[art]!}. Es stammt von: ${SPEK_QUELLE[art]!}.`);
  });
  return { intro: intro("Du siehst drei Spektren als Kurve der Intensität über der Wellenlänge."), steps };
};

const linien2: Gen = (rng) => {
  // Abstände deutlich verschieden, damit die Pfeillängen im Schema unterscheidbar sind
  const [e2, e3] = pick(rng, [[2.2, 3.1], [2.6, 3.45], [1.0, 3.0], [0.9, 2.8], [2.4, 3.3], [1.1, 3.2], [2.0, 3.4], [1.2, 3.4]] as const);
  // Niveaus 1, 2, 3; Pfeile: 3→1, 2→1, 3→2
  const trans = [{ von: 2, nach: 0, dE: e3 }, { von: 1, nach: 0, dE: e2 }, { von: 2, nach: 1, dE: rund(e3 - e2, 3) }];
  const namen = shuffled(rng, ["a", "b", "c"]);
  const pfeile = trans.map((t, i) => ({ von: t.von, nach: t.nach, name: namen[i]! })).sort((x, y) => x.name!.localeCompare(y.name!));
  const linien = trans.map((t) => ({ nm: Math.round(HC / t.dE), hoehe: 70 })).sort((x, y) => x.nm - y.nm);
  const marken = linien.map((l, i): Linie => ({ ...l, name: String(i + 1) }));
  const paare = trans.map((t, i) => {
    const nr = linien.findIndex((l) => l.nm === Math.round(HC / t.dE)) + 1;
    return { links: `Pfeil ${namen[i]!}`, rechts: `Linie ${nr}`, grund: "Vergleiche die Pfeillängen. Was bedeutet ein großer Energieunterschied für die Wellenlänge?" };
  }).sort((x, y) => x.links.localeCompare(y.links));
  return {
    intro: [
      ...intro("Ein Atom mit drei Niveaus sendet drei Linien aus, auch außerhalb des sichtbaren Bereichs. Die Niveaus sind passend zu ihren Energien gezeichnet."),
      schemaAchse([0, e2, e3], ["E₁", "E₂", "E₃"], pfeile),
      spektrumBild(marken, { von: 200, bis: 1500, schritt: 100, namen: true }),
    ],
    steps: [step("Ordne jedem Übergang die Linie im Spektrum zu.", [zuordnen(rng, paare)],
      "Jeder Pfeil steht für ein Photon. Welcher Pfeil ist am längsten, und welche Wellenlänge gehört zu viel Energie?",
      "Große Energie bedeutet große Frequenz und kleine Wellenlänge: Die Linie ganz links gehört zum längsten Pfeil, die ganz rechts zum kürzesten.")],
  };
};

const linien3: Gen = (rng) => {
  const [e2, e3, e4] = pick(rng, [[2.0, 2.9, 3.4], [1.9, 2.8, 3.3], [2.1, 3.0, 3.5], [1.8, 2.7, 3.2], [2.2, 3.1, 3.6]] as const);
  const e = [0, e2, e3, e4];
  const alle = [[1, 0], [2, 0], [3, 0], [2, 1], [3, 1], [3, 2]] as const;
  const unten = between(rng, 1, 3);
  const gewaehlt = shuffled(rng, [...pickN(rng, alle.slice(0, 3), unten), ...pickN(rng, alle.slice(3), Math.min(3, 4 - unten))]);
  const zeilen: Inline[][][] = gewaehlt.map(([o, u]) => {
    const dunkel = u === 0;
    return [[`${o + 1} → ${u + 1}, ${ev(rund(e[o]! - e[u]!, 3))}`], [selectGap(rng, dunkel ? "als dunkle Linie zu sehen" : "nicht als dunkle Linie zu sehen", [{ text: dunkel ? "nicht als dunkle Linie zu sehen" : "als dunkle Linie zu sehen", grund: "Welche Niveaus sind in einem kalten Gas besetzt? Von dort aus muss die Absorption starten." }])]];
  });
  return {
    intro: [
      ...intro("Dasselbe Gas leuchtet heiß in einer Lampe (Emission) und steht kalt vor einer weißen Lichtquelle (Absorption). Im kalten Gas sind fast alle Atome im Grundzustand."),
      schema(e, e.map((x, i) => niveauText(i, x))),
    ],
    steps: [step("Welche Übergänge des Emissionsspektrums erscheinen im Absorptionsspektrum als dunkle Linie?", [tabelle(["Emissionslinie (Übergang)", "im Absorptionsspektrum"], zeilen)],
      "Absorbiert ein Atom ein Photon, muss es zuerst im Anfangsniveau sein.",
      "Nur Übergänge, die am Grundzustand enden, können umgekehrt ablaufen: Das Atom im Grundzustand nimmt das Photon auf. Die anderen starten von angeregten Niveaus, die kaum besetzt sind.")],
  };
};

// ---- atomh-niveauschema
const modellNiveaus = (rng: Rng): number[] => {
  const e2 = pick(rng, [1.8, 2.0, 2.2, 2.4]);
  const e3 = rund(e2 + pick(rng, [0.7, 0.9, 1.1]), 3);
  const e4 = rund(e3 + pick(rng, [0.4, 0.5, 0.6]), 3);
  return [0, e2, e3, e4];
};
const niveau1: Gen = (rng) => {
  const e = modellNiveaus(rng);
  const paare = shuffled(rng, [[2, 1], [3, 1], [3, 2]] as const);
  return {
    intro: [...intro("Ein Atom hat die Niveaus im Schema. Bei jedem Übergang nach unten sendet es ein Photon aus."), schema(e, e.map((x, i) => niveauText(i, x)))],
    steps: [step("Berechne die Energie der ausgesendeten Photonen.", paare.map(([o, u]): Content => zahlZeile(`Übergang ${o + 1} → ${u + 1}: $\\Delta E =$ `, rund(e[o]! - e[u]!, 3), "eV", 0.02, "Welche zwei Niveaus verbindet dieser Übergang, und wie weit liegen sie auseinander?", [
      { wert: rund(e[o]! + e[u]!, 3), frage: "Die Energie des Photons ist der Unterschied zwischen beiden Niveaus." },
      { wert: e[o]!, frage: "Das ist die Energie des oberen Niveaus. Auf welchem Niveau landet das Atom?" },
    ])), "Die Photonenenergie ist der Abstand zwischen Anfangs- und Endniveau.",
      paare.map(([o, u]) => `${o + 1} → ${u + 1}: ${ev(e[o]!)} minus ${ev(e[u]!)} ergibt ${ev(rund(e[o]! - e[u]!, 3))}.`).join(" "),
      { hintRetry: "Lies für jeden Übergang die beiden Werte im Schema ab. Welcher ist der obere, welcher der untere?" })],
  };
};
const niveau2: Gen = (rng) => {
  const e = modellNiveaus(rng);
  const [o, u] = pick(rng, [[1, 0], [2, 0], [2, 1], [3, 1], [3, 0]] as const);
  const dE = rund(e[o]! - e[u]!, 3);
  const nm = rund(HC / dE, 3);
  return {
    intro: [...intro(`Ein Atom geht vom Niveau ${o + 1} auf das Niveau ${u + 1} über und sendet dabei ein Photon aus.`), schema(e, e.map((x, i) => niveauText(i, x)))],
    steps: [
      step("Berechne die Energie des Photons.", [groesse(dE, "eV", "$\\Delta E =$", ["eV", "J", "nm"])],
        "Die Photonenenergie ist der Abstand der beiden Niveaus.", `$\\Delta E = ${de(e[o]!)}\\,\\mathsf{eV} - ${de(e[u]!)}\\,\\mathsf{eV} = ${de(dE)}\\,\\mathsf{eV}$`,
        { hintRetry: `Lies im Schema die Energien der Niveaus ${o + 1} und ${u + 1} ab. Was ist ihr Unterschied?` }),
      step("Berechne die Wellenlänge der Strahlung.", [groesse(HC / dE, "nm", "$\\lambda =$", ["nm", "µm", "eV"])], H_C_HINWEIS,
        `$\\lambda = \\frac{h \\cdot c}{\\Delta E} \\approx ${de(nm, 3)}\\,\\mathsf{nm}$`),
    ],
  };
};
const niveau3: Gen = (rng) => {
  const e = modellNiveaus(rng);
  const alle = [[1, 0], [2, 0], [3, 0], [2, 1], [3, 1], [3, 2]] as const;
  const sichtbar = alle.filter(([o, u]) => e[o]! - e[u]! > 0.3);
  const gew = pickN(rng, sichtbar, 4).filter((t, i, arr) => arr.findIndex((s) => Math.abs(HC / (e[s[0]]! - e[s[1]]!) - HC / (e[t[0]]! - e[t[1]]!)) < 6) === i);
  const paare = gew.map(([o, u]) => ({ links: nmT(rund(HC / (e[o]! - e[u]!), 3)), rechts: `Niveau ${o + 1} → ${u + 1}`, grund: "Rechne die Wellenlänge in eine Energie um und suche den passenden Abstand im Schema." }));
  const rest = alle.filter((t) => !gew.includes(t)).map(([o, u]) => `Niveau ${o + 1} → ${u + 1}`);
  return {
    intro: [...intro("Im Spektrum eines Atoms werden diese Wellenlängen gemessen."), schema(e, e.map((x, i) => niveauText(i, x)))],
    steps: [step("Ordne jeder Wellenlänge den Übergang zu.", [zuordnen(rng, paare, pickN(rng, rest, Math.min(2, rest.length)))],
      H_C_HINWEIS,
      gew.map(([o, u]) => `${o + 1} → ${u + 1}: $\\Delta E = ${de(rund(e[o]! - e[u]!, 3))}\\,\\mathsf{eV}$, also $\\lambda \\approx ${de(HC / (e[o]! - e[u]!), 3)}\\,\\mathsf{nm}$.`).join(" "))],
  };
};

// ---- atomh-wellenlaengen-intensitaet
const gridLinien = (rng: Rng, n: number): Linie[] => {
  const nm = pickN(rng, [400, 420, 440, 470, 490, 520, 540, 580, 600, 630, 660, 690], n).sort((a, b) => a - b);
  const h = zufallsHoehen(rng, n);
  return nm.map((x, i) => ({ nm: x, hoehe: h[i]! }));
};
const spektrum1: Gen = (rng) => {
  const linien = gridLinien(rng, 3);
  return {
    intro: [...intro("Das Diagramm zeigt das Spektrum einer Gasentladungslampe."), spektrumBild(linien)],
    steps: [step("Lies die Wellenlänge der drei Linien ab, von links nach rechts.", linien.map((l, i) => zahlZeile(`Linie ${i + 1}: `, l.nm, "nm", 6, "Gehe von der Spitze senkrecht nach unten. Von welcher beschrifteten Zahl aus zählst du die Kästchen, und wie viel zählt eines?")),
      "Gehe von der Spitze senkrecht nach unten zur Achse.", linien.map((l, i) => `Linie ${i + 1}: ${nmT(l.nm)}.`).join(" "),
      { hintRetry: "Ein Kästchen auf der Achse sind 10 nm. Von welcher beschrifteten Zahl aus zählst du?" })],
  };
};
const spektrum2: Gen = (rng) => {
  const nm = gridLinien(rng, 3).map((l) => l.nm);
  const h = shuffled(rng, pick(rng, [[100, 50, 20], [80, 40, 20], [90, 60, 30], [100, 40, 20], [60, 30, 90], [80, 100, 40]]));
  const linien = nm.map((x, i) => ({ nm: x, hoehe: h[i]!, name: "ABC"[i]! }));
  const max = linien.reduce((a, b) => (b.hoehe > a.hoehe ? b : a));
  const min = linien.reduce((a, b) => (b.hoehe < a.hoehe ? b : a));
  const q = rund(max.hoehe / min.hoehe, 3);
  return {
    intro: [...intro("Das Diagramm zeigt das Spektrum einer Gasentladungslampe mit den Linien A, B und C."), spektrumBild(linien, { namen: true, yZahlen: true })],
    steps: [
      step("Welche Linie ist am intensivsten?", [{ t: "text", parts: ["Am intensivsten ist Linie ", selectGap(rng, max.name, linien.filter((l) => l !== max).map((l) => ({ text: l.name, grund: "Intensität liest du an der Höhe der Spitze ab, nicht an der Lage." }))), "."] }],
        "Die Höhe der Spitze gibt die Intensität an.", `Linie ${max.name} hat die höchste Spitze (${max.hoehe} %).`),
      step(`Wie viel mal so intensiv ist Linie ${max.name} wie Linie ${min.name}?`, [zahlZeile("Faktor: ", q, "", 0.15, "Lies beide Höhen an der senkrechten Achse ab. Wie oft passt die kleinere in die größere?", [{ wert: max.hoehe - min.hoehe, frage: "Gefragt ist das Vielfache, nicht der Unterschied." }])],
        "Lies beide Höhen ab und teile.", `$${max.hoehe}\\,\\% : ${min.hoehe}\\,\\% = ${de(q, 3).replace(",", "{,}")}$`),
      frageSchritt(rng, {
        f: "Was bedeutet eine höhere Spitze bei gleicher Lampe?",
        r: "Es kommen mehr Photonen an.",
        w: [
          { text: "Die Photonen dieser Linie haben jeweils mehr Energie.", grund: "Die Energie eines Photons hängt nur von der Wellenlänge ab. Was ändert die Höhe?" },
          { text: "Das Licht dieser Linie ist im Vakuum schneller.", grund: "Im Vakuum hat alles Licht dieselbe Geschwindigkeit." },
          { text: "Die Wellenlänge der Linie ist größer.", grund: "Die Wellenlänge liest du an der waagerechten Achse ab." },
        ],
        h: "Trenne zwei Dinge: die Lage der Linie und ihre Höhe.",
        e: "Die Lage gibt die Wellenlänge und damit die Photonenenergie an. Die Höhe zeigt, wie viel Licht dieser Wellenlänge ankommt.",
      }),
    ],
  };
};
const spektrum3: Gen = (rng) => {
  // Gase mit zu dicht liegenden Linien (< 10 nm) kommen nicht gemeinsam in die Lampe (Linien verschmelzen)
  const zuDicht = (x: (typeof LAMPEN)[number], y: (typeof LAMPEN)[number]) => x.linien.some((p) => y.linien.some((q) => Math.abs(p - q) < 10));
  const referenz = shuffled(rng, LAMPEN).slice(0, 4);
  const paare = referenz.flatMap((x, i) => referenz.slice(i + 1).filter((y) => !zuDicht(x, y)).map((y) => [x, y]));
  const drin = paare.length && rng() < 0.5 ? pick(rng, paare) : [pick(rng, referenz)];
  const hoehen = [[90, 70, 80, 60], [50, 40, 55, 45]];
  const linien = drin.flatMap((g, i) => g.linien.map((nm, k) => ({ nm, hoehe: hoehen[i]![k]! })));
  const liste: Inline[][][] = shuffled(rng, referenz).map((r) => {
    const da = drin.includes(r);
    return [[r.name], [r.linien.map((x) => String(x)).join(", ")], [selectGap(rng, da ? "ja" : "nein", [{ text: da ? "nein" : "ja", grund: "Ein Gas ist nur dabei, wenn alle seine Linien im Spektrum auftauchen." }])]];
  });
  return {
    intro: [...intro("Eine unbekannte Lampe enthält ein oder zwei Gase. Vergleiche ihr Spektrum mit den bekannten Linien."), spektrumBild(linien.sort((x, y) => x.nm - y.nm))],
    steps: [step("Welche Gase sind in der Lampe?", [tabelle(["Gas", "Linien in nm", "enthalten"], liste)],
      "Suche zu jeder Liste alle Wellenlängen im Diagramm. Fehlt eine, ist das Gas nicht dabei.",
      `In der Lampe: ${drin.map((g) => g.name).join(" und ")}.`)],
  };
};

// ===========================================================================
// 8.3 Spektraluntersuchungen

// Nur Dämpfe, deren Resonanzlinie sichtbar ist: nur bei ihnen ist der Schatten auf dem Schirm zu sehen
const DAEMPFE = [
  { name: "Natrium", salz: "Kochsalz" },
  { name: "Lithium", salz: "ein Lithiumsalz" },
];
const FREMDLAMPEN = ["Quecksilber", "Wasserstoff", "Cadmium"];
const SCHATTEN = ["deutlicher Schatten", "fast kein Schatten"];
function schattenSkizze(): Content {
  const items: SketchItem[] = [
    { k: "circle", center: [1.0, 2.2], r: 0.5, fill: "mark" },
    { k: "line", from: [1.6, 2.6], to: [8.2, 3.6], color: "g2", dashed: true },
    { k: "line", from: [1.6, 1.8], to: [8.2, 0.8], color: "g2", dashed: true },
    { k: "poly", points: [[4.2, 0.9], [5.2, 0.9], [4.9, 2.9], [4.7, 2.4], [4.5, 2.9]], fill: "muted" },
    { k: "line", from: [8.3, 0.4], to: [8.3, 4.0], thick: true },
    { k: "text", at: [1.0, 3.3], text: "Lampe" },
    { k: "text", at: [4.7, 3.7], text: "Flamme" },
    { k: "text", at: [8.3, 4.5], text: "Schirm" },
  ];
  return { t: "sketch", width: 9.6, height: 4.8, items, alt: "Links eine Lampe, in der Mitte eine Flamme, rechts ein Schirm." };
}
const reson1: Gen = (rng) => {
  const dampf = pickN(rng, DAEMPFE, 2);
  const anzahlPassend = between(rng, 1, 2);
  const faelle = shuffled(rng, [0, 1, 2]).map((i) => {
    const v = dampf[i % 2]!;
    const passt = i < anzahlPassend;
    // nicht passend: fremde Lampe oder die Lampe des anderen Metalls
    const lampe = passt ? v.name : pick(rng, [...FREMDLAMPEN, DAEMPFE.find((d) => d !== v)!.name]);
    return { v, passt, lampe };
  });
  const zeilen: Inline[][][] = faelle.map((f) => [[`${f.lampe}lampe`], [f.v.salz], [selectGap(rng, f.passt ? SCHATTEN[0]! : SCHATTEN[1]!, [{ text: f.passt ? SCHATTEN[1]! : SCHATTEN[0]!, grund: "Kann das Gas in der Flamme die Photonen genau dieser Lampe aufnehmen?" }])]]);
  const bsp = faelle.find((f) => f.passt)!;
  return {
    intro: [...intro("Du hältst ein Metallsalz in eine Flamme und beleuchtest sie mit einer Spektrallampe. Dahinter steht ein Schirm."), schattenSkizze()],
    steps: [
      step("Was siehst du jeweils auf dem Schirm?", [tabelle(["Lampe", "Salz in der Flamme", "Schirm"], zeilen)],
        "Vergleiche in jeder Zeile das Metall in der Lampe mit dem Metall im Salz. Welche Photonen kann ein Atom aufnehmen?",
        faelle.map((f) => `${f.lampe}lampe und ${f.v.salz}: ${f.passt ? SCHATTEN[0] : SCHATTEN[1]}.`).join(" ")),
      frageSchritt(rng, {
        f: `Warum wirft die Flamme mit ${bsp.v.salz.replace(/^ein /, "einem ")} im Licht der ${bsp.v.name}lampe einen Schatten?`,
        r: "Die Atome nehmen Photonen auf und geben sie in alle Richtungen ab.",
        w: [
          { text: "Die Atome vernichten die Photonen, die Energie ist danach weg.", grund: "Ein angeregtes Atom fällt wieder zurück. Was geschieht dabei mit der Energie?" },
          { text: "Die Flamme ist undurchsichtig wie ein fester Körper.", grund: "Mit einer anderen Lampe gibt es fast keinen Schatten. Passt das dazu?" },
          { text: "Die Flamme lenkt das Licht wie eine Linse zur Seite.", grund: "Eine Linse würde das Licht jeder Lampe ablenken. Passt das zu deiner Tabelle?" },
        ],
        h: "Warum hängt der Schatten von der Lampe ab?",
        e: `Die ${bsp.v.name}atome nehmen Licht der ${bsp.v.name}lampe auf und strahlen es in alle Richtungen ab. In Strahlrichtung fehlt es.`,
      }),
    ],
  };
};
const reson2: Gen = (rng) => {
  const v = pick(rng, [
    { name: "Natrium", e: 2.1, farbe: "gelbe" },
    { name: "Kalium", e: 1.61, farbe: "tiefrote" },
    { name: "Lithium", e: 1.85, farbe: "rote" },
    { name: "Quecksilber", e: 4.89, farbe: "ultraviolette" },
    { name: "Cäsium", e: 1.45, farbe: "infrarote" },
    { name: "Rubidium", e: 1.59, farbe: "infrarote" },
    { name: "Calcium", e: 2.93, farbe: "violette" },
    { name: "Magnesium", e: 4.35, farbe: "ultraviolette" },
    { name: "Strontium", e: 2.69, farbe: "blaue" },
    { name: "Barium", e: 2.24, farbe: "grüne" },
    { name: "Zink", e: 5.8, farbe: "ultraviolette" },
    { name: "Cadmium", e: 5.42, farbe: "ultraviolette" },
  ]);
  // Variante: gesucht ist die Wellenlänge zur Energie oder die Energie zur Wellenlänge
  const ausLambda = rng() < 0.5;
  const nm = rund(HC / v.e, 3);
  const photon = ausLambda ? `${v.farbe} Photonen mit ${nmT(nm)}` : `${v.farbe} Photonen mit ${ev(v.e)}`;
  const kette = [
    `Die Lampe sendet ${photon} aus.`,
    `Ein ${v.name}atom im Grundzustand nimmt ein solches Photon auf.`,
    "Dadurch geht das Atom auf das höhere Niveau.",
    "Kurz darauf fällt das Atom in den Grundzustand zurück.",
    "Das neue Photon fliegt in eine zufällige Richtung.",
    "Deshalb fehlt Licht in der ursprünglichen Richtung.",
  ];
  return {
    intro: [...intro(`${v.name}dampf steht vor einer ${v.name}lampe.`), schema([0, v.e], ["E₁ = 0 eV", ausLambda ? "E₂ = ?" : `E₂ = ${de(v.e)} eV`], [{ von: 0, nach: 1 }])],
    steps: [
      ausLambda
        ? step(`Die Lampe sendet ${nmT(nm)} aus. Wie groß ist die Energie $E_{2}$ des oberen Niveaus?`, [groesse(v.e, "eV", "$E_{2} =$", ["eV", "J", "nm"])], H_C_HINWEIS, `$E_{2} = \\frac{h \\cdot c}{\\lambda} \\approx ${de(v.e, 3).replace(",", "{,}")}\\,\\mathsf{eV}$`,
          { hintRetry: "Teile $h \\cdot c$ durch die Wellenlänge in Nanometern. Wovon aus zählt das obere Niveau?" })
        : step("Welche Wellenlänge hat das Photon, das der Dampf aufnimmt?", [groesse(HC / v.e, "nm", "$\\lambda =$", ["nm", "µm", "eV"])], H_C_HINWEIS, `$\\lambda \\approx ${de(HC / v.e, 3).replace(",", "{,}")}\\,\\mathsf{nm}$`,
          { hintRetry: "Lies den Niveauabstand im Schema ab und teile $h \\cdot c$ durch ihn." }),
      step("Bringe die Erklärung des Schattens in die richtige Reihenfolge.", [ordnen(rng, kette, "von der Lampe bis zum Schatten")],
        "Beginne bei der Quelle des Lichts und folge einem Photon.", kette.join(" ")),
    ],
  };
};
const WIRKUNG = ["wird dunkler", "wird heller", "bleibt gleich"];
function richtungSkizze(): Content {
  const items: SketchItem[] = [
    { k: "circle", center: [0.9, 2.4], r: 0.5, fill: "mark" },
    { k: "line", from: [1.5, 2.4], to: [3.6, 2.4], color: "g2", arrow: true },
    { k: "rect", at: [3.6, 1.6], w: 2.2, h: 1.6, fill: "muted" },
    { k: "text", at: [4.7, 2.4], text: "Dampf" },
    { k: "rect", at: [8.3, 1.8], w: 0.8, h: 1.2 },
    { k: "rect", at: [4.1, 4.4], w: 1.2, h: 0.7 },
    { k: "text", at: [8.7, 3.6], text: "Sensor A", bold: true },
    { k: "text", at: [6.3, 4.75], text: "Sensor B", bold: true },
    { k: "text", at: [0.9, 1.4], text: "Lampe" },
  ];
  return { t: "sketch", width: 9.6, height: 5.4, items, alt: "Licht einer Lampe läuft durch einen Dampf. Sensor A steht in Strahlrichtung, Sensor B seitlich." };
}
const reson3: Gen = (rng) => {
  const dampf = pick(rng, ["Natrium", "Kalium", "Lithium", "Quecksilber", "Cäsium", "Rubidium"]);
  const passt = rng() < 0.7;
  const lampe = passt ? dampf : pick(rng, ["Wasserstoff", "Cadmium", "Neon"]);
  const a = passt ? 0 : 2;
  const b = passt ? 1 : 2;
  const zeile = (name: string, r: number, grund: string): Inline[][] => [[name], [selectGap(rng, WIRKUNG[r]!, WIRKUNG.filter((_, i) => i !== r).map((text) => ({ text, grund })))]];
  return {
    intro: [...intro(`Eine ${lampe}lampe schickt Licht durch ${dampf}dampf. Sensor A misst hinter dem Dampf, Sensor B seitlich davon. Verglichen wird mit dem Versuch ohne Dampf.`), richtungSkizze()],
    steps: [
      step("Wie ändert sich die Anzeige, wenn der Dampf eingefüllt wird?", [tabelle(["Sensor", "Anzeige"], [
        zeile("A", a, "Überlege: Was geschieht mit den Photonen, die auf ein passendes Atom treffen, und was mit den anderen?"),
        zeile("B", b, "Wohin fliegen die Photonen, die ein Atom nach der Anregung aussendet?"),
      ])], "Prüfe zuerst, ob die Atome das Licht der Lampe überhaupt aufnehmen können.",
        passt ? "Die Atome nehmen das Licht auf und strahlen es in alle Richtungen wieder ab. Bei A fehlt Licht, bei B kommt neues an." : "Die Photonenenergie passt nicht zu den Niveaus des Dampfes. Er nimmt nichts auf, beide Anzeigen bleiben gleich."),
      frageSchritt(rng, {
        f: passt ? "Warum misst Sensor B Licht?" : "Warum bleibt Sensor B gleich?",
        r: passt ? "Angeregte Atome strahlen in alle Richtungen ab." : "Die Atome im Dampf werden gar nicht angeregt.",
        w: passt
          ? [
            { text: "Der Dampf reflektiert das Licht wie ein Spiegel.", grund: "Ein Spiegel wirft in eine bestimmte Richtung. Was tun angeregte Atome nach dem Rückfall?" },
            { text: "Die Lampe strahlt stärker zur Seite.", grund: "Der Dampf verändert die Lampe nicht. Woher kommt also das Licht bei B?" },
            { text: "Die Photonen werden an den Atomkernen abgelenkt.", grund: "Überlege, was beim Aufnehmen und Wiederaussenden eines Photons passiert." },
          ]
          : [
            { text: "Die Atome strahlen nur in Strahlrichtung ab.", grund: "Ein angeregtes Atom hat keine Vorzugsrichtung. Gab es hier überhaupt eine Anregung?" },
            { text: "Sensor B steht zu weit entfernt.", grund: "Überlege zuerst, ob die Atome Photonen aufnehmen können." },
            { text: "Der Dampf absorbiert das seitliche Licht.", grund: "Von wo sollte seitliches Licht kommen, wenn nichts angeregt wird?" },
          ],
        h: "Überlege, ob und wie die Atome das Licht der Lampe weitergeben.",
        e: passt ? "Die angeregten Atome senden beim Rückfall Photonen in zufällige Richtungen aus, auch zur Seite." : "Ohne passende Photonenenergie entstehen keine angeregten Atome und damit auch kein Streulicht.",
      }),
    ],
  };
};

// ---- atomh-quantenhafte-emission
const emis1: Gen = (rng) => {
  // 0 = Linien, 1 = Kontinuum, 2 = Absorption: Die richtigen Antworten folgen dem Bild
  const art = between(rng, 0, 2);
  const lampe = pick(rng, LAMPEN);
  const linien = lampenLinien(rng, lampe, 3);
  const bild = spektrumBild(linien, { art: art === 0 ? "linien" : art === 1 ? "kontinuum" : "absorption", mitte: pick(rng, [500, 530, 570, 610]) });
  const satz = (anfang: string, richtig: string, falsch: { text: string; grund: string }[]): Content => ({ t: "text", parts: [anfang, selectGap(rng, richtig, falsch), "."] });
  const BILD = ["einzelne helle Linien", "ein Band ohne Lücken", "ein Band mit dunklen Stellen"];
  const bildSatz = satz("Zu sehen ist ", BILD[art]!, BILD.filter((_, i) => i !== art).map((text) => ({ text, grund: "Schau, ob zwischen den auffälligen Stellen noch Intensität gemessen wird und ob die Kurve Einschnitte hat." })));
  const energien = ["nur wenigen bestimmten Energien", "allen Energien eines ganzen Bereichs"];
  const photonen = satz(["Die Quelle sendet Photonen mit ", "Die Quelle sendet Photonen mit ", "Gegenüber weißem Licht fehlen Photonen mit "][art]!, energien[art === 1 ? 1 : 0]!,
    [{ text: energien[art === 1 ? 0 : 1]!, grund: "Jede Wellenlänge gehört zu einer Photonenenergie. Sind im Bild nur einzelne Wellenlängen besonders oder alle gleich behandelt?" }]);
  const STUFEN = ["einzeln mit festen Abständen", "extrem dicht beieinander"];
  const stufen = satz("Die Energiestufen, zwischen denen hier die Übergänge stattfinden, liegen ", STUFEN[art === 1 ? 1 : 0]!,
    [{ text: STUFEN[art === 1 ? 0 : 1]!, grund: "Wenige feste Stufen erlauben nur wenige Sprünge. Passt das zu den Wellenlängen im Bild?" }]);
  const [x, y] = pickN(rng, art === 1 ? [420, 470, 520, 580, 640, 690] : linien.map((l) => l.nm), 2);
  const mehr = x! < y!;
  const vergleich = satz(`Ein Photon mit ${nmT(x!)} hat `, mehr ? "mehr Energie" : "weniger Energie",
    [{ text: mehr ? "weniger Energie" : "mehr Energie", grund: "Wie hängen Wellenlänge und Frequenz zusammen, und wie die Frequenz mit der Energie?" }, { text: "gleich viel Energie", grund: "In $E = h \\cdot f$ steht die Frequenz. Haben beide Wellenlängen dieselbe?" }]);
  const vergleichSatz: Content = vergleich.t === "text" ? { t: "text", parts: [...vergleich.parts.slice(0, -1), ` als ein Photon mit ${nmT(y!)}.`] } : vergleich;
  const quelle = satz("Als Quelle passt ", SPEK_QUELLE_SATZ[art]!, SPEK_QUELLE_SATZ.filter((_, i) => i !== art).map((text) => ({ text, grund: "Freie Atome senden oder schlucken nur bestimmte Wellenlängen, ein glühender fester Körper sendet alle aus. Was zeigt das Bild?" })));
  const richtung = ["ein Atom auf ein tieferes Niveau fällt", "ein Atom auf ein höheres Niveau steigt"];
  const uebergang = satz(art === 2 ? "Eine dunkle Stelle entsteht, wenn " : "Eine Linie entsteht, wenn ", richtung[art === 2 ? 1 : 0]!,
    [{ text: richtung[art === 2 ? 0 : 1]!, grund: "Wird dabei Energie an das Licht abgegeben oder aus dem Licht aufgenommen?" }]);
  const vierter = pick(rng, art === 1 ? [quelle, vergleichSatz] : [quelle, vergleichSatz, uebergang]);
  return {
    intro: [...intro("Licht wird mit einem Spektralapparat untersucht. Das Diagramm zeigt die Intensität über der Wellenlänge."), bild],
    steps: [step("Ergänze die Sätze passend zum Bild.", [bildSatz, photonen, stufen, vierter],
      "Schau zuerst, ob das Spektrum Lücken oder Einschnitte hat. Überlege dann, was das für die Photonenenergien bedeutet.",
      [
        "Einzelne Linien bedeuten einzelne Photonenenergien. Jede entsteht, wenn ein Atom zwischen zwei festen Niveaus nach unten springt.",
        "Ein lückenloses Band enthält alle Photonenenergien des Bereichs. In dicht gepackter Materie liegen die Energiestufen extrem eng.",
        "Dunkle Stellen zeigen, dass Atome nur bestimmte Photonenenergien aus dem Licht aufnehmen und dabei auf ein höheres Niveau steigen.",
      ][art]! + " Kleine Wellenlänge bedeutet große Photonenenergie.")],
  };
};
const emis2: Gen = (rng) => {
  const lampe = pick(rng, LAMPEN);
  const nm = pick(rng, lampe.linien);
  const f = 2.998e8 / (nm * 1e-9);
  const E = HC / nm;
  const kette = [
    `Die ${lampe.name}lampe sendet Licht mit fester Wellenlänge aus.`,
    "Zu jeder Wellenlänge gehört eine feste Frequenz.",
    "Die Frequenz legt die Photonenenergie $E = h \\cdot f$ fest.",
    "Beim Aussenden gibt das Atom genau diese Energie ab.",
    "Also gibt es im Atom nur Niveaus mit festen Abständen.",
  ];
  return {
    intro: intro(`Eine ${lampe.name}lampe sendet eine Linie bei ${zg(nm, "nm", "λ")} aus.`),
    steps: [
      step("Berechne Frequenz und Energie eines Photons dieser Linie.", [
        groesse(f / 1e12, "THz", "$f =$", ["THz", "Hz", "nm"]),
        groesse(E, "eV", "$E =$", ["eV", "J", "Hz"]),
      ], `Es gilt $c = \\lambda \\cdot f$ und $E = h \\cdot f$, mit $h \\approx 4{,}14 \\cdot 10^{-15}\\,\\mathsf{eV \\cdot s}$.`,
        `$f \\approx ${de(f / 1e12, 3).replace(",", "{,}")}\\,\\mathsf{THz}$ und $E \\approx ${de(E, 3).replace(",", "{,}")}\\,\\mathsf{eV}$.`),
      step("Ordne die Begründung für die quantenhafte Emission.", [ordnen(rng, kette, "von der Beobachtung bis zur Folgerung")],
        "Beginne mit dem, was man im Spektrum sieht.", kette.join(" ")),
    ],
  };
};
const KONT_WAHR = [
  "Ein glühender Wolframdraht sendet ein kontinuierliches Spektrum aus.",
  "In einem heißen Festkörper liegen die Energiestufen sehr dicht.",
  "Ein kontinuierliches Spektrum enthält Photonen mit beliebigen Energien in einem Bereich.",
  "Auch beim kontinuierlichen Spektrum hat jedes einzelne Photon die Energie $E = h \\cdot f$.",
  "Bei niedrigem Druck sendet ein leuchtendes Gas Linien aus.",
];
const KONT_FALSCH = [
  { text: "Ein glühender Draht sendet in Wahrheit nur wenige Linien aus, die sehr breit erscheinen.", grund: "Wie dicht liegen die Energiestufen in einem festen Körper?" },
  { text: "Ein einzelnes freies Atom sendet ein kontinuierliches Spektrum aus.", grund: "Einzelne Atome haben feste Niveaus. Wie sieht ihr Licht aus?" },
  { text: "Ein Linienspektrum zeigt, dass jede Wellenlänge gleich häufig ist.", grund: "Im Linienspektrum fehlen die meisten Wellenlängen ganz." },
  { text: "Kontinuierliches Licht entsteht, wenn die Atome keine Energie abgeben.", grund: "Ohne abgegebene Energie gäbe es kein Licht." },
  { text: "Die Linien verschieben sich beliebig, je nachdem wie heiß das Gas ist.", grund: "Die Linienlage hängt am Atom. Was ändert die Temperatur eher: Lage oder Helligkeit?" },
];
const emis3: Gen = (rng) => ({
  intro: intro("Ein glühender Körper und eine Gasentladungslampe leuchten nebeneinander. Der eine zeigt ein kontinuierliches Spektrum, die andere Linien."),
  steps: [mehrfach(rng, "Welche Aussagen sind richtig?", pickN(rng, KONT_WAHR, 2), pickN(rng, KONT_FALSCH, 3),
    "Prüfe jede Aussage: Spricht sie von einzelnen Atomen oder von dicht gepackter Materie?",
    "In dicht gepackter Materie liegen die Energiestufen so eng, dass praktisch alle Photonenenergien vorkommen. Einzelne Atome senden nur Linien aus.")],
});

// ===========================================================================
// 8.4 Wasserstoff

const E_H = 13.6;
const En = (n: number, Z = 1) => -(E_H * Z * Z) / (n * n);
const FORMEL_EN = `Es gilt $E_{n} = -\\frac{13{,}6\\,\\mathsf{eV}}{n^{2}}$.`;
const balmer1: Gen = (rng) => {
  const ns = pickN(rng, [1, 2, 3, 4, 5, 6], 3).sort((a, b) => a - b);
  const zeilen: Inline[][][] = ns.map((n) => {
    const w = rund(En(n), 3);
    // Fehlerwerte, die gleich der Lösung einer anderen Zeile sind, fallen weg
    const andere = (x: number) => ns.every((k) => Math.abs(x - rund(En(k), 3)) > 0.05);
    return [[`$n = ${n}$`], [zahlGap(w, { unit: "eV", tolerance: Math.max(0.01, Math.abs(w) * 0.01), decimal: true, mistakes: sonst(w, Math.max(0.01, Math.abs(w) * 0.01), "Setze das $n$ dieser Zeile in die Formel ein. Was steht im Nenner?"), fehler: [
      ...(n > 1 && andere(-E_H / n) ? [{ wert: rund(-E_H / n, 3), frage: "Schau dir die Formel noch einmal an: Wie steht $n$ im Nenner?" }] : []),
      ...(n > 1 ? [{ wert: -w, frage: "Gebundene Zustände liegen unterhalb der Null. Welches Vorzeichen hat die Energie?" }] : []),
    ] })]];
  });
  return {
    intro: intro(`Im Wasserstoffatom hat das Elektron nur bestimmte Energien. ${FORMEL_EN}`),
    steps: [
      step("Berechne die Energie der Niveaus.", [tabelle(["Hauptquantenzahl", "Energie"], zeilen)],
        "Setze jedes $n$ ein und rechne aus. Denke an das Quadrat.", ns.map((n) => `$E_{${n}} \\approx ${de(En(n), 3).replace(",", "{,}")}\\,\\mathsf{eV}$`).join(", ")),
    ],
  };
};
const BALMER_NAMEN: Record<number, string> = { 3: "H_α", 4: "H_β", 5: "H_γ", 6: "H_δ" };
const dBalmer = (n: number) => E_H * (1 / 4 - 1 / (n * n));
const balmer2: Gen = (rng) => {
  const [n, m] = pickN(rng, [3, 4, 5, 6, 7], 2);
  const dE = rund(dBalmer(n!), 3);
  const lam = HC / dBalmer(n!);
  const lam2 = HC / dBalmer(m!);
  return {
    intro: intro(`Linien der Balmerserie entstehen, wenn das Elektron von einem höheren Niveau auf $n = 2$ fällt. ${FORMEL_EN}`),
    steps: [
      step(`Berechne die Photonenenergie beim Übergang von $n = ${n}$ auf $n = 2$.`, [groesse(dBalmer(n!), "eV", "$\\Delta E =$", ["eV", "J", "nm"], 0.01)],
        "Berechne beide Niveaus und ziehe das untere vom oberen ab.", `$\\Delta E = E_{${n}} - E_{2} \\approx ${de(dE, 3).replace(",", "{,}")}\\,\\mathsf{eV}$`),
      step("Berechne die Wellenlänge dieser Linie.", [groesse(lam, "nm", "$\\lambda =$", ["nm", "µm", "eV"], 0.01)], H_C_HINWEIS, `$\\lambda \\approx ${de(lam, 3).replace(",", "{,}")}\\,\\mathsf{nm}$`),
      step(`Eine andere Balmerlinie hat ${nmT(rund(lam2, 3))}. Von welchem Niveau kommt das Elektron?`, [zahlZeile("$n =$ ", m!, "", 0, "Welche Energie gehört zu dieser Wellenlänge, und welches Niveau liegt um so viel über $n = 2$?", [{ wert: n!, frage: "Diese Linie hast du schon berechnet. Ihre Wellenlänge ist eine andere." }])],
        "Rechne die Wellenlänge in eine Energie um. Wie weit über $E_{2}$ liegt das Startniveau?",
        `$\\Delta E \\approx ${de(dBalmer(m!), 3).replace(",", "{,}")}\\,\\mathsf{eV}$, also $E_{n} \\approx ${de(En(2) + dBalmer(m!), 3).replace(",", "{,}")}\\,\\mathsf{eV}$ und damit $n = ${m}$.`),
    ],
  };
};
// Teilchen mit nur einem Elektron (Z = Kernladungszahl)
const EIN_ELEKTRON = [
  { Z: 1, satz: "Ein Wasserstoffatom (Kernladungszahl $Z = 1$)" },
  { Z: 2, satz: "Ein He⁺-Ion (Kernladungszahl $Z = 2$, nur ein Elektron)" },
  { Z: 3, satz: "Ein Li²⁺-Ion (Kernladungszahl $Z = 3$, nur ein Elektron)" },
];
const balmer3: Gen = (rng) => {
  const ion = pick(rng, EIN_ELEKTRON);
  const n = pick(rng, [1, 2, 3, 4]);
  const W = -En(n, ion.Z);
  const grenze = HC / W;
  const lam = rund(grenze * pick(rng, [0.45, 0.55, 0.65, 0.75, 0.82, 0.9]), 3);
  const Ekin = HC / lam - W;
  const t = (x: number, stellen = 3) => de(x, stellen).replace(",", "{,}");
  const ohneZ = ion.Z > 1 ? [
    { value: rund(E_H / (n * n), 4), message: "Wie geht die Kernladungszahl $Z$ in die Formel ein?" },
    { value: rund((E_H * ion.Z) / (n * n), 4), message: "Schau dir die Formel noch einmal an: In welcher Potenz steht $Z$?" },
  ] : [];
  const ionFeld = groesse(W, "eV", "$E_{\\mathrm{ion}} =$", ["eV", "J", "nm"], 0.01);
  return {
    intro: intro(`${ion.satz} ist im Zustand $n = ${n}$. Für Teilchen mit nur einem Elektron gilt $E_{n} = -13{,}6\\,\\mathsf{eV} \\cdot \\frac{Z^{2}}{n^{2}}$.`),
    steps: [
      step("Welche Energie braucht man, um das Elektron ganz zu entfernen?", [ionFeld.t === "groesse" && ohneZ.length ? { ...ionFeld, draw: { ...ionFeld.draw, fehler: ohneZ } } : ionFeld],
        "Ionisiert ist das Teilchen, wenn das Elektron die Energie null erreicht.", `$E_{\\mathrm{ion}} = 0 - E_{${n}} \\approx ${t(W)}\\,\\mathsf{eV}$`,
        { hintRetry: `Berechne zuerst $E_{${n}}$ mit der Formel. Wie weit ist es von dort bis zur Null?` }),
      step("Welche größte Wellenlänge darf ein Photon haben, um dieses Teilchen zu ionisieren?", [groesse(grenze, "nm", "$\\lambda_{\\mathrm{max}} =$", ["nm", "µm", "eV"], 0.01)],
        "Große Wellenlänge heißt kleine Photonenenergie. Wie viel Energie muss das Photon mindestens mitbringen?",
        `$\\lambda_{\\mathrm{max}} = \\frac{h \\cdot c}{E_{\\mathrm{ion}}} \\approx ${t(grenze)}\\,\\mathsf{nm}$`,
        { hintRetry: `Die Mindestenergie steht im ersten Schritt. ${H_C_HINWEIS}` }),
      step(`Nun trifft ein Photon mit ${nmT(lam)} das Teilchen. Welche Bewegungsenergie hat das freie Elektron danach?`, [groesse(Ekin, "eV", "$E_{\\mathrm{kin}} =$", ["eV", "J", "nm"], 0.02)],
        "Ein Teil der Photonenenergie löst das Elektron. Was bleibt übrig?",
        `$E_{\\mathrm{kin}} = \\frac{h \\cdot c}{\\lambda} - E_{\\mathrm{ion}} \\approx ${t(HC / lam)}\\,\\mathsf{eV} - ${t(W)}\\,\\mathsf{eV} \\approx ${t(Ekin)}\\,\\mathsf{eV}$`,
        { hintRetry: `Rechne die Wellenlänge ${nmT(lam)} in eine Photonenenergie um. Welchen Wert ziehst du davon ab?` }),
    ],
  };
};

// ---- atomh-balmer-zuordnen
const SERIEN = ["Lyman-Serie (ultraviolett)", "Balmer-Serie (sichtbar)", "Paschen-Serie (infrarot)"];
const zuord1: Gen = (rng) => {
  const zeilen: Inline[][][] = shuffled(rng, [1, 2, 3]).map((nach) => {
    const von = nach + between(rng, 1, 3);
    return [[`$n = ${von} \\to n = ${nach}$`], [selectGap(rng, SERIEN[nach - 1]!, SERIEN.filter((_, i) => i !== nach - 1).map((text) => ({ text, grund: "Die Serie wird nach dem unteren Niveau benannt. Auf welchem Niveau landet das Elektron?" })))]];
  });
  return {
    intro: intro("Die Linien des Wasserstoffs fasst man zu Serien zusammen. Alle Linien einer Serie enden auf demselben Niveau."),
    steps: [step("Ordne jeden Übergang seiner Serie zu.", [tabelle(["Übergang", "Serie"], zeilen)],
      "Schau auf das Niveau, auf dem das Elektron landet.", "Ende auf $n = 1$: Lyman. Ende auf $n = 2$: Balmer. Ende auf $n = 3$: Paschen.")],
  };
};
const zuord2: Gen = (rng) => {
  const ns = pickN(rng, [3, 4, 5, 6], pick(rng, [3, 4])).sort((a, b) => a - b);
  const linien = ns.map((n) => ({ n, nm: Math.round(HC / dBalmer(n)), hoehe: 100 - (n - 3) * 22 }));
  const order = shuffled(rng, linien.map((_, i) => i + 1));
  const marken: Linie[] = linien.map((l, i) => ({ nm: l.nm, hoehe: l.hoehe, name: String(order[i]) }));
  const paare = linien.map((l, i) => ({ links: `Linie ${order[i]!}`, rechts: `$n = ${l.n} \\to 2$`, grund: "Je höher das Startniveau, desto größer die Energie. Was bedeutet das für die Wellenlänge?" })).sort((a, b) => a.links.localeCompare(b.links));
  return {
    intro: [...intro("Das Spektrum zeigt sichtbare Linien einer Wasserstofflampe."), spektrumBild(marken, { namen: true })],
    steps: [step("Ordne jeder Linie den Übergang zu.", [zuordnen(rng, paare)],
      "Überlege, welche Linie die kleinste Photonenenergie hat. Du kannst die Wellenlängen auch berechnen.",
      linien.map((l, i) => `Linie ${order[i]!}: ${nmT(l.nm)}, das ist $n = ${l.n} \\to 2$ (${BALMER_NAMEN[l.n]!.replace("_", "")}).`).join(" "))],
  };
};
const SERIE_KURZ = ["Lyman-Serie", "Balmer-Serie", "Paschen-Serie"];
const wasserstoffNm = (m: number, n: number) => HC / (E_H * (1 / (m * m) - 1 / (n * n)));
const zuord3: Gen = (rng) => {
  const m = pick(rng, [1, 2, 3]);
  const n = m + between(rng, 2, 6);
  const limit = HC / (E_H / (m * m));
  const lam = wasserstoffNm(m, n);
  // Linien dieser Serie (außer den eben berechneten, also auch nicht die längste) und Linien anderer Serien
  // gerundet verschieden (hohe Startniveaus liegen dicht beieinander), auch von der eben berechneten Linie
  const gerundet = [...new Set([2, 3, 4, 5, 6, 7].map((d) => Math.round(wasserstoffNm(m, m + d))))].filter((x) => x !== Math.round(lam));
  const eigene = pickN(rng, gerundet, between(rng, 1, 2));
  const fremde = pickN(rng, [1, 2, 3].filter((x) => x !== m).flatMap((x) => [1, 2, 3].map((d) => ({ x, nm: Math.round(wasserstoffNm(x, x + d)) }))), 4 - eigene.length);
  return {
    intro: intro(`Die Linien der Serie, die auf $n = ${m}$ endet, rücken mit wachsendem Startniveau immer enger zusammen. ${FORMEL_EN}`),
    steps: [
      step("Berechne die kürzeste Wellenlänge dieser Serie (Seriengrenze).", [groesse(limit, "nm", "$\\lambda_{\\mathrm{G}} =$", ["nm", "µm", "eV"], 0.01)],
        "Die Grenze gehört zu einem sehr großen Startniveau. Welche Energie hat es dann?",
        `Für $n \\to \\infty$ ist $\\Delta E = \\frac{13{,}6\\,\\mathsf{eV}}{${m}^{2}}$, also $\\lambda_{\\mathrm{G}} \\approx ${de(limit, 3).replace(",", "{,}")}\\,\\mathsf{nm}$.`,
        { hintRetry: `Für ein sehr großes Startniveau ist dessen Energie fast null. Wie tief liegt $n = ${m}$?` }),
      step(`Berechne die längste Wellenlänge dieser Serie und die Linie beim Übergang von $n = ${n}$ auf $n = ${m}$.`, [
        groesse(wasserstoffNm(m, m + 1), "nm", "$\\lambda_{\\mathrm{max}} =$", ["nm", "µm", "eV"], 0.01),
        groesse(lam, "nm", "$\\lambda =$", ["nm", "µm", "eV"], 0.01),
      ], "Die längste Wellenlänge gehört zum kleinsten Sprung. Von welchem Niveau startet er?",
        `$\\lambda_{\\mathrm{max}} \\approx ${de(wasserstoffNm(m, m + 1), 3).replace(",", "{,}")}\\,\\mathsf{nm}$ (von $n = ${m + 1}$) und $\\lambda \\approx ${de(lam, 3).replace(",", "{,}")}\\,\\mathsf{nm}$.`,
        { hintRetry: `Der kleinste Sprung endet auf $n = ${m}$ und beginnt direkt darüber. ${H_C_HINWEIS}` }),
      mehrfach(rng, `Welche dieser gemessenen Wasserstofflinien gehören zur ${SERIE_KURZ[m - 1]!}?`,
        eigene.map((x) => nmT(x)),
        fremde.map((f) => ({ text: nmT(f.nm), grund: "Vergleiche mit den beiden Grenzen deiner Serie. Liegt diese Linie dazwischen?" })),
        "Zwischen welchen beiden Wellenlängen liegen alle Linien der Serie?",
        `Alle Linien der ${SERIE_KURZ[m - 1]!} liegen zwischen ${nmT(Math.round(limit))} und ${nmT(Math.round(wasserstoffNm(m, m + 1)))}.`),
    ],
  };
};

export const atomABlocks: BlockDef[] = [
  block("atomh-franck-hertz-aufbau", aufbau1, aufbau2, aufbau3),
  block("atomh-franck-hertz-deutung", deut1, deut2, deut3, { 2: "wtr" }),
  block("atomh-anregungsenergie", anr1, anr2, anr3, { 2: "wtr", 3: "wtr" }),
  block("atomh-anregung-art", art1, art2, art3, { 3: "wtr" }),
  block("atomh-linienspektren", linien1, linien2, linien3),
  block("atomh-niveauschema", niveau1, niveau2, niveau3, { 2: "wtr", 3: "wtr" }),
  block("atomh-wellenlaengen-intensitaet", spektrum1, spektrum2, spektrum3),
  block("atomh-resonanzabsorption", reson1, reson2, reson3, { 2: "wtr" }),
  block("atomh-quantenhafte-emission", emis1, emis2, emis3, { 2: "wtr" }),
  block("atomh-balmer", balmer1, balmer2, balmer3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("atomh-balmer-zuordnen", zuord1, zuord2, zuord3, { 3: "wtr" }),
];
