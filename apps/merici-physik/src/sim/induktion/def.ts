// Beschreibung der Induktions-Simulation für den Baukasten: ein Versuch wird gewählt, die passenden Regler erscheinen. Messspalten (N, v, |U|) und
// Auswertung (|U| gegen v → B) gelten für die Leiterschleife; die anderen Versuche liest das Kind am Diagramm ab. Zeitverlauf der Uhr je Versuch.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, ReglerDef, SimDef, SpaltenDef } from "../kern/typen";
import { toleranzU } from "./ablese";
import { K, START, VERSUCHE, ablesen, dauer, kennzahlen, normalisiere, plateauSpannung, spannungInd, tauSpule, type InduktionZustand } from "./physik";

const v = (...ids: number[]) => ({ id: "versuch", in: ids });

export const INDUKTION_REGLER: ReglerDef[] = [
  { id: "versuch", art: "wahl", name: "Versuch", optionen: VERSUCHE.map((n, i) => ({ wert: i, name: n })), gruppe: "haupt" },
  { id: "magnet", art: "wahl", name: "Magnet", optionen: [{ wert: 0, name: "einstellbar" }, { wert: 1, name: "Magnet X (unbekannt)" }], wenn: v(0, 2), gruppe: "haupt" },
  { id: "B", art: "regler", symbol: "B", name: "Flussdichte des Magneten", kurz: "Flussdichte", einheit: "mT", faktor: 1000, min: K.bMin, max: K.bMax, schritt: 0.05, stellen: 0, wenn: [v(0, 2), { id: "magnet", in: [0] }], gruppe: "haupt" },
  { id: "v", art: "regler", symbol: "v", name: "Geschwindigkeit der Schleife", kurz: "Geschwindigkeit", einheit: "cm/s", faktor: 100, min: K.vMin, max: K.vMax, schritt: 0.01, stellen: 0, wenn: v(0), gruppe: "haupt" },
  { id: "N", art: "wahl", symbol: "N", name: "Windungen der Schleife", kurz: "Windungen", optionen: K.windungenSchleife.map((n) => ({ wert: n, name: String(n) })), wenn: v(0), gruppe: "haupt" },
  { id: "Idot", art: "regler", name: "Stromanstieg in der Feldspule", kurz: "Stromanstieg", einheit: "A/s", min: K.idMin, max: K.idMax, schritt: 0.2, stellen: 1, wenn: v(1), gruppe: "haupt" },
  { id: "Ni", art: "wahl", symbol: "N", name: "Windungen der Induktionsspule", kurz: "Windungen", optionen: K.windungenInduktion.map((n) => ({ wert: n, name: String(n) })), wenn: v(1), gruppe: "haupt" },
  { id: "f", art: "regler", symbol: "f", name: "Drehfrequenz der Spule", kurz: "Drehfrequenz", einheit: "Hz", min: K.fMin, max: K.fMax, schritt: 0.5, stellen: 1, wenn: v(2), gruppe: "haupt" },
  { id: "Ng", art: "wahl", symbol: "N", name: "Windungen der Spule", kurz: "Windungen", optionen: K.windungenGenerator.map((n) => ({ wert: n, name: String(n) })), wenn: v(2), gruppe: "haupt" },
  { id: "an", art: "schalter", name: "Spule", an: "eingeschaltet", aus: "ausgeschaltet", wenn: v(3, 4), gruppe: "haupt" },
  { id: "ring", art: "wahl", name: "Ring auf dem Eisenkern", optionen: [{ wert: 0, name: "geschlossen" }, { wert: 1, name: "aufgeschnitten" }], wenn: v(3), gruppe: "haupt" },
  { id: "n", art: "wahl", symbol: "n", name: "Windungen der Spule", kurz: "Windungen", optionen: K.windungenSpule.map((n) => ({ wert: n, name: String(n) })), wenn: v(4), gruppe: "haupt" },
  { id: "kern", art: "schalter", name: "Eisenkern in der Spule", an: "drin", aus: "draußen", wenn: v(4), gruppe: "haupt" },
  { id: "Rv", art: "regler", symbol: "R", name: "Widerstand im Kreis", kurz: "Widerstand", einheit: "Ω", min: K.rMin, max: K.rMax, schritt: 5, stellen: 0, wenn: v(4), gruppe: "haupt" },
  { id: "U0", art: "regler", symbol: "U_0", name: "Spannung der Quelle", kurz: "Quellenspannung", einheit: "V", min: K.uMin, max: K.uMax, schritt: 1, stellen: 0, wenn: v(3, 4), gruppe: "haupt" },
  // Wie |U_ind| in die Tabelle kommt: Das Level legt es fest und sperrt es. Der Regler erscheint nur dort, wo das Kind abliest (Wert 1 oder 2).
  {
    id: "ablesen", art: "wahl", name: "Messwert", gruppe: "zusatz", versteckt: true, wenn: { id: "ablesen", in: [1, 2] },
    optionen: [{ wert: 0, name: "wird eingetragen" }, { wert: 1, name: "ablesen mit Hilfslinie" }, { wert: 2, name: "ablesen" }],
  },
];

export const INDUKTION_SPALTEN: SpaltenDef[] = [
  { id: "N", symbol: "N", name: "Windungen der Schleife", einheit: "", faktor: 1, stellen: 0 },
  { id: "v", symbol: "v", name: "Geschwindigkeit", einheit: "cm/s", faktor: 100, stellen: 0 },
  { id: "U", symbol: "U_ind", tex: "\\left|U_{\\mathrm{ind}}\\right|", name: "Betrag der Induktionsspannung", einheit: "mV", faktor: 1000, stellen: 2 },
];

/** Spalten, wenn das Level das Ablesen verlangt (Zustand `ablesen` > 0): Der Betrag der Spannung kommt vom Kind, nicht aus „Messwert übernehmen“ */
const mitAblesen = (spalten: readonly SpaltenDef[]): SpaltenDef[] => spalten.map((s) => (s.id === "U" ? { ...s, modus: "ablesen" as const, ablesart: "instrument" as const } : s));
const ableseSpaltenCache = new WeakMap<readonly SpaltenDef[], SpaltenDef[]>();

const mittel = (zeilen: readonly { werte: Record<string, number> }[], id: string) => zeilen.reduce((s, z) => s + z.werte[id]!, 0) / zeilen.length;

const auswertungen: AuswertungDef[] = [
  {
    id: "U-v",
    titel: "$\\left|U_{\\mathrm{ind}}\\right|$ gegen $v$",
    hinweis: "Beim Eintauchen wächst die Fläche im Feld mit $\\frac{\\Delta A}{\\Delta t} = b \\cdot v$. Das Induktionsgesetz $U_{\\mathrm{ind}} = -N \\cdot B \\cdot \\frac{\\Delta A}{\\Delta t}$ gibt $\\left|U_{\\mathrm{ind}}\\right| = N \\cdot B \\cdot b \\cdot v$. Die Steigung der Ursprungsgeraden ist $N \\cdot B \\cdot b$. Die Schleife ist $b = 4{,}0\\,\\mathsf{cm}$ breit.",
    x: { symbol: "v", einheit: "cm/s", faktor: 100 },
    y: { symbol: "U", tex: "\\left|U_{\\mathrm{ind}}\\right|", einheit: "mV", faktor: 1000 },
    steigungEinheit: "mV·s/cm",
    modell: "proportional",
    // Wächter: die Gerade gilt nur bei gleicher Windungszahl und gleichem Feld in allen Zeilen
    konstant: ["N", "B", "magnet"],
    punkte: (zeilen) => zeilen.map((z) => [z.werte.v!, z.werte.U!] as [number, number]),
    ergebnis: (fit: Fit, zeilen) => {
      const a = fit.params[0]!;
      if (!(a > 0)) return { fehler: "Die Steigung ist nicht positiv." };
      return { symbol: "B", name: "Flussdichte des Magneten", wert: a / (mittel(zeilen, "N") * K.b), einheit: "T", anzeige: { einheit: "mT", faktor: 1000 } };
    },
  },
];

const de = (x: number, stellen: number) => x.toFixed(stellen).replace(".", ",");

export function statusText(z: InduktionZustand): string {
  switch (z.versuch) {
    case 0: return "Die Leiterschleife wird mit gleichbleibender Geschwindigkeit in ein Magnetfeld gezogen und wieder hinaus. Eine Spannung gibt es nur, solange sich die Fläche im Feld ändert.";
    case 1: return "Der Strom in der großen Feldspule steigt gleichmäßig. Das Magnetfeld in ihr wächst, und in der kleinen Spule darin wird eine Spannung induziert. Danach bleibt der Strom gleich, und die Spannung ist null.";
    case 2: return "Die Spule dreht sich im Magnetfeld. Der Fluss durch die Spule schwankt wie ein Kosinus, die Induktionsspannung wie ein Sinus: Das ist ein Generator.";
    case 3: return !z.an ? "Der Ring liegt auf dem Eisenkern der Spule. Schalte die Spule ein." : z.ring === 1 ? "Die Spule ist eingeschaltet, aber der Ring bleibt liegen. Vergleiche mit dem geschlossenen Ring." : "Beim Einschalten wächst der Fluss durch den Ring. Der induzierte Strom im geschlossenen Ring wirkt dieser Änderung entgegen, und der Ring springt weg. Das ist die Lenzsche Regel. Die Szene läuft in Zeitlupe.";
    default: return z.an ? `Du schaltest die Spule ein. Der Strom steigt nicht sofort, weil die Spule sich ihrer Änderung widersetzt: Es wird eine Gegenspannung induziert. Die Zeitkonstante ist ${de(tauSpule(z) * 1000, 2)} ms.` : `Du schaltest die Spule aus. Der Strom sinkt nicht sofort auf null, sondern klingt langsam ab. Die Zeitkonstante ist ${de(tauSpule(z) * 1000, 2)} ms.`;
  }
}

export const INDUKTION: SimDef = {
  id: "induktion",
  titel: "Induktion",
  kuerzel: "S10",
  regler: INDUKTION_REGLER,
  spalten: INDUKTION_SPALTEN,
  /** Wo das Level das Ablesen verlangt, ist |U_ind| eine Ablese-Spalte. Ohne Ablesen (Standard, Aufgaben der Aufgabenwelt) bleibt alles wie bisher. */
  spaltenFuer(this: SimDef, zs) {
    if (normalisiere(zs).ablesen === 0) return this.spalten;
    let a = ableseSpaltenCache.get(this.spalten);
    if (!a) { a = mitAblesen(this.spalten); ableseSpaltenCache.set(this.spalten, a); }
    return a;
  },
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "draufsicht", name: "Draufsicht" }, { id: "schema", name: "Schemaansicht" }],
  // Thomson-Ring: Die zweite Ansicht ist ein Blick von der Seite; Messtabelle gibt es nur für die Leiterschleife
  ansichtName: (z, id) => (id === "draufsicht" && normalisiere(z).versuch === 3 ? "Seitenblick" : undefined),
  messbar: (z) => normalisiere(z).versuch === 0,
  auswertungen,
  start: START,
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Das Induktionsgesetz lautet $U_{\\mathrm{ind}} = -N \\cdot \\frac{\\Delta \\Phi}{\\Delta t}$ mit dem magnetischen Fluss $\\Phi = B \\cdot A$ durch eine Windung. Das Minuszeichen ist die Lenzsche Regel: Die Induktionsspannung wirkt ihrer Ursache entgegen.",
      "Leiterschleife: Das Magnetfeld ist $12\\,\\mathsf{cm}$ lang, die Schleife $6{,}0\\,\\mathsf{cm}$ lang und $b = 4{,}0\\,\\mathsf{cm}$ breit. Feldspule: $3000$ Windungen auf $30\\,\\mathsf{cm}$, die Induktionsspule darin hat den Querschnitt $19{,}6\\,\\mathsf{cm}^{2}$. Generator: Die Spule hat die Fläche $A = 24\\,\\mathsf{cm}^{2}$. Der Fluss folgt $\\Phi = B \\cdot A \\cdot \\cos(\\omega t)$, die Spannung $U_{\\mathrm{ind}} = N \\cdot B \\cdot A \\cdot \\omega \\cdot \\sin(\\omega t)$ erreicht ihr Maximum eine Viertelperiode nach dem Fluss.",
      "Selbstinduktion: Die Spule ist dieselbe wie im Schwingkreis. Der Eisenkern vergrößert $L$ in diesem Modell um den Faktor $8$ (Modellannahme, ein echter Weicheisenkern wirkt stärker). Der Strom folgt $I(t) = \\frac{U_{0}}{R} \\cdot \\left(1 - \\mathrm{e}^{-\\frac{t}{\\tau}}\\right)$ mit $\\tau = \\frac{L}{R}$. Die Zeitkonstante $\\tau$ erscheint im Diagramm als Markierung. Die Induktionsspannung der Spule ist $U_{\\mathrm{ind}} = -L \\cdot \\frac{\\Delta I}{\\Delta t}$, in Richtung des Stroms gezählt: Beim Einschalten ist sie negativ (Gegenspannung), beim Ausschalten positiv.",
      "Thomson-Ring: Im Modell springt der Ring umso höher, je größer die Spannung der Quelle ist, denn mit der Spannung wachsen Strom, Flussänderung und Kraft. Die Anfangsgeschwindigkeit ist vereinfacht angenommen, die Szene läuft in Zeitlupe.",
    ],
  },
  buehne: (z) => normalisiere(z).versuch !== 4,
  zeit: {
    ds: (zs) => { const z = normalisiere(zs); return z.versuch === 3 ? 1e-3 : z.versuch === 4 ? tauSpule(z) / 400 : 1 / 240; },
    tempo: (zs) => { const z = normalisiere(zs); return z.versuch === 3 ? K.zeitlupe : z.versuch === 4 ? 0.6 * tauSpule(z) : 1; },
    dauer: (zs) => { const z = normalisiere(zs); return z.versuch === 0 ? dauer(z) + 0.8 : dauer(z); },
    schleife: (zs) => normalisiere(zs).versuch <= 2,
    neustartBei: ["versuch", "v", "B", "magnet", "N", "Idot", "Ni", "f", "Ng", "an", "ring", "n", "kern", "Rv", "U0"],
  },
  normalisiere: (z) => normalisiere(z),
  // Zeilen gehören zusammen, wenn Magnet und Windungszahl gleich sind (sonst passt die Gerade für B nicht)
  aufbau: (zs) => { const z = normalisiere(zs); return `${z.magnet === 1 ? "X" : "B" + z.B}|N${z.N}`; },
  doppelt: (zs, tab) => { const z = normalisiere(zs); return tab.zeilen.some((r) => Math.abs((r.werte.v ?? NaN) - z.v) < 1e-9) ? `Für ${de(z.v * 100, 0)} cm/s steht schon eine Messung in der Tabelle. Wähle eine andere Geschwindigkeit oder lösche die Zeile.` : null; },
  messen(zs, t) {
    const z = normalisiere(zs);
    if (z.versuch !== 0) return { ok: false, grund: "Die Messtabelle gibt es nur im Versuch „Leiterschleife im Feld“. Wähle ihn oben aus, dann kannst du Messwerte übernehmen." };
    // Ablesen: Das Kind liest die Höhe des flachen Stücks im Oszilloskopbild, der Zeitpunkt spielt keine Rolle. Sollwert ist die wahre Spannung beim Eintauchen.
    if (z.ablesen > 0) { const soll = plateauSpannung(z); return { ok: true, werte: { N: z.N, v: z.v, U: soll }, ablesen: { U: { soll, tol: toleranzU(z) } } }; }
    // ohne Zeitpunkt (Musterlösung): Spannung beim Eintauchen; mit Zeitpunkt: was das Gerät in diesem Moment zeigt
    const U = t === undefined ? z.N * (z.magnet === 1 ? K.bX : z.B) * K.b * z.v : Math.abs(spannungInd(z, t));
    if (!(U > 0)) return { ok: false, grund: "Gerade ändert sich der Fluss nicht, die Spannung ist null. Übernimm den Wert, während die Schleife in das Feld hineinfährt." };
    return { ok: true, werte: { N: z.N, v: z.v, U: ablesen(U) } };
  },
  kennzahlen: (zs) => kennzahlen(normalisiere(zs)),
  status: (zs) => statusText(normalisiere(zs)),
};
