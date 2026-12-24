// Beschreibung des Schwingkreises für den Baukasten: Regler, Messspalten (C, L laut Aufdruck, T), Auswertungen (T² gegen C, T gegen √C → L), Statuszeile.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, MessErgebnis, ReglerDef, SimDef, SpaltenDef } from "../kern/typen";
import { K, START, ableseToleranz, ablesen, dauerToleranz, eigenschaften, fenster, induktivitaet, kennzahlen, normalisiere, periode, periodeThomson, rGrenzeThomson, type SchwingZustand } from "./physik";

const zeitbasisName = (s: number) => (s < 1e-3 ? `${String(Number((s * 1e6).toPrecision(2))).replace(".", ",")} µs` : `${String(Number((s * 1e3).toPrecision(2))).replace(".", ",")} ms`);

export const SCHWING_REGLER: ReglerDef[] = [
  { id: "schwingen", art: "schalter", name: "Umschalter", an: "Schwingen", aus: "Laden", wenn: { id: "betrieb", in: [0] }, gruppe: "haupt" },
  { id: "fBand", art: "wahl", name: "Frequenzbereich des Generators", kurz: "Frequenzbereich", optionen: K.fBaender.map((b, k) => ({ wert: k, name: b.name })), wenn: { id: "betrieb", in: [1] }, gruppe: "haupt" },
  ...K.fBaender.map((b, k): ReglerDef => ({ id: "fG", art: "regler", symbol: "f", name: `Frequenz des Generators (Schrittweite ${b.schritt} Hz)`, kurz: "Frequenz", einheit: "Hz", min: b.min, max: b.max, schritt: b.schritt, stellen: 0, wenn: [{ id: "betrieb", in: [1] }, { id: "fBand", in: [k] }], gruppe: "haupt" })),
  { id: "C", art: "regler", symbol: "C", name: "Kapazität des Kondensators", kurz: "Kapazität", einheit: "µF", faktor: 1e6, min: K.cMin, max: K.cMax, schritt: K.cSchritt, stellen: 1, gruppe: "haupt" },
  { id: "n", art: "wahl", symbol: "n", name: "Windungen der Spule", optionen: K.windungen.map((w) => ({ wert: w, name: String(w) })), gruppe: "haupt" },
  { id: "kern", art: "schalter", name: "Eisenkern in der Spule", kurz: "Eisenkern", an: "drin", aus: "draußen", gruppe: "haupt" },
  { id: "R", art: "regler", symbol: "R", name: "Widerstand im Kreis", kurz: "Widerstand", einheit: "Ω", min: 0, max: K.rMax, schritt: 5, stellen: 0, wenn: { id: "betrieb", in: [0] }, gruppe: "haupt" },
  // Mit Generator hat der Kreis mindestens den Widerstand der Spule: eigener Regler, damit die Untergrenze stimmt
  { id: "R", art: "regler", symbol: "R", name: "Widerstand im Kreis (mindestens der Spulenwiderstand)", kurz: "Widerstand", einheit: "Ω", min: K.rMinErzwungen, max: K.rMax, schritt: 5, stellen: 0, wenn: { id: "betrieb", in: [1] }, gruppe: "haupt" },
  { id: "U0", art: "regler", symbol: "U_0", name: "Spannung des Netzgeräts", kurz: "Spannung", einheit: "V", min: K.uMin, max: K.uMax, schritt: 0.5, stellen: 1, wenn: { id: "betrieb", in: [0] }, gruppe: "haupt" },
  { id: "zeitbasis", art: "wahl", name: "Zeitbasis des Oszilloskops pro Kästchen", kurz: "Zeit pro Kästchen", optionen: K.zeitbasen.map((s) => ({ wert: s, name: zeitbasisName(s) })), gruppe: "haupt" },
  { id: "dehnung", art: "wahl", name: "Zeitdehnung (Zeitlupe)", kurz: "Zeitlupe", optionen: K.dehnungen.map((d) => ({ wert: d, name: `1 : ${d}` })), wenn: { id: "schlicht", in: [0] }, gruppe: "haupt" },
  { id: "einzel", art: "schalter", name: "Einzelschuss", an: "an", aus: "aus", wenn: { id: "schlicht", in: [0] }, gruppe: "haupt" },
  { id: "betrieb", art: "wahl", name: "Betrieb", optionen: [{ wert: 0, name: "freie Schwingung" }, { wert: 1, name: "erzwungen (Generator)" }], gruppe: "haupt" },
  { id: "UG", art: "regler", symbol: "U_G", name: "Amplitude des Generators", kurz: "Amplitude", einheit: "V", min: K.uMin, max: K.uMax, schritt: 0.5, stellen: 1, wenn: { id: "betrieb", in: [1] }, gruppe: "haupt" },
  { id: "anzahl", art: "regler", symbol: "N", name: "Zahl der Schwingungen, deren Dauer du abliest", kurz: "Schwingungen", einheit: "", min: 1, max: K.anzahlMax, schritt: 1, stellen: 0, wenn: { id: "ablesen", in: [3] }, gruppe: "haupt" },
  // Schlichte Ansicht des Kurses (ohne Zeitdehnung und Einzelschuss): Das Level legt sie fest, in der Bedienung erscheint sie nie
  { id: "schlicht", art: "wahl", name: "Ansicht", gruppe: "zusatz", versteckt: true, optionen: [{ wert: 0, name: "mit allen Bedienelementen" }, { wert: 1, name: "schlicht" }] },
  // Wie T in die Tabelle kommt: Das Level legt es fest und sperrt es. Der Regler erscheint nur dort, wo das Kind abliest (Wert 1 oder 2).
  {
    id: "ablesen", art: "wahl", name: "Messwert", gruppe: "zusatz", versteckt: true, wenn: { id: "ablesen", in: [1, 2, 3] },
    optionen: [{ wert: 0, name: "wird eingetragen" }, { wert: 1, name: "ablesen mit Maxima-Linien" }, { wert: 2, name: "ablesen" }, { wert: 3, name: "Dauer mehrerer Schwingungen ablesen" }],
  },
];

/** Resonanz-Messung (Generator und `ablesen`): In der Tabelle stehen Kapazität und die am Generator eingestellte Frequenz */
export const SCHWING_SPALTEN_RESONANZ: SpaltenDef[] = [
  { id: "C", symbol: "C", name: "Kapazität", einheit: "µF", faktor: 1e6, stellen: 2 },
  { id: "f", symbol: "f", name: "Frequenz des Generators in der Resonanz", einheit: "Hz", faktor: 1, stellen: 0 },
];
/** Misst das Kind die Resonanz selbst? Dann zeichnet das Panel die Resonanzkurve nicht vor */
export const misstResonanz = (z: SchwingZustand): boolean => z.betrieb === 1 && z.ablesen > 0;

/** Frequenzmessung (`ablesen` 3): Zahl der Schwingungen und ihre am Standbild abgelesene Dauer */
export const SCHWING_SPALTEN_FREQUENZ: SpaltenDef[] = [
  { id: "N", symbol: "N", name: "Zahl der Schwingungen", einheit: "", faktor: 1, stellen: 0 },
  {
    id: "dt", symbol: "t", name: "Dauer dieser Schwingungen", einheit: "ms", faktor: 1e3, stellen: 3, modus: "ablesen", ablesart: "allgemein",
    ableseHinweis: "Zähle die Kästchen vom linken Rand bis zum Maximum nach N Schwingungen und rechne mit der Zeit pro Kästchen. Bei kleinerer Zeit pro Kästchen ist die Kurve breiter.",
  },
];
const misstFrequenz = (z: SchwingZustand): boolean => z.betrieb === 0 && z.ablesen === 3;

export const SCHWING_SPALTEN: SpaltenDef[] = [
  { id: "C", symbol: "C", name: "Kapazität", einheit: "µF", faktor: 1e6, stellen: 2 },
  { id: "L", symbol: "L", name: "Induktivität laut Aufdruck (ohne Kern)", einheit: "mH", faktor: 1e3, stellen: 1 },
  { id: "T", symbol: "T", name: "Periodendauer", einheit: "ms", faktor: 1e3, stellen: 3 },
];

/** Spalten, wenn das Level das Ablesen verlangt (Zustand `ablesen` > 0): T kommt vom Kind (Kästchen am Standbild mal Zeitbasis), nicht aus „Messwert übernehmen“.
 *  Der Aufdruck L entfällt dort: Er sähe sonst wie die gesuchte Induktivität aus. */
const mitAblesen = (spalten: readonly SpaltenDef[]): SpaltenDef[] => spalten.map((s) => (s.id === "T" ? { ...s, modus: "ablesen" as const, ablesart: "perioden" as const } : s)).filter((s) => s.id !== "L");
const ableseSpaltenCache = new WeakMap<readonly SpaltenDef[], SpaltenDef[]>();

const L_BEREICH = (fit: Fit, bez: "T2" | "T"): number => {
  const a = fit.params[0]!;
  return bez === "T2" ? a / (4 * Math.PI * Math.PI) : (a / (2 * Math.PI)) ** 2;
};

const auswertungen: AuswertungDef[] = [
  {
    id: "T2-C",
    titel: "$T^{2}$ gegen $C$",
    hinweis: "Nach Thomson gilt $T^{2} = 4\\pi^{2} \\cdot L \\cdot C$. Die Ursprungsgerade hat die Steigung $4\\pi^{2} \\cdot L$. Das gilt ohne Widerstand: Messe bei $R = 0\\,\\mathsf{\\Omega}$, denn die Dämpfung verlängert $T$.",
    x: { symbol: "C", einheit: "µF", faktor: 1e6 },
    y: { symbol: "T²", tex: "T^{2}", einheit: "ms²", faktor: 1e6 },
    steigungEinheit: "ms²/µF",
    modell: "proportional",
    // Die Gerade gehört zu einer Spule: Windungszahl und Kern müssen in allen Zeilen gleich sein (der Widerstand wird beim Messen geprüft)
    konstant: ["n", "kern"],
    punkte: (zeilen) => zeilen.map((z) => [z.werte.C!, z.werte.T! ** 2] as [number, number]),
    ergebnis: (fit) => {
      if (!(fit.params[0]! > 0)) return { fehler: "Die Steigung ist nicht positiv." };
      return { symbol: "L", name: "Induktivität der Spule", wert: L_BEREICH(fit, "T2"), einheit: "H", anzeige: { einheit: "mH", faktor: 1e3 } };
    },
  },
  {
    id: "T-sqrtC",
    titel: "$T$ gegen $\\sqrt{C}$",
    hinweis: "Nach Thomson gilt $T = 2\\pi \\cdot \\sqrt{L} \\cdot \\sqrt{C}$. Die Ursprungsgerade hat die Steigung $2\\pi \\cdot \\sqrt{L}$. Das gilt ohne Widerstand: Messe bei $R = 0\\,\\mathsf{\\Omega}$, denn die Dämpfung verlängert $T$.",
    x: { symbol: "√C", tex: "\\sqrt{C}", einheit: "√µF", faktor: 1e3 },
    y: { symbol: "T", einheit: "ms", faktor: 1e3 },
    steigungEinheit: "ms/√µF",
    modell: "proportional",
    konstant: ["n", "kern"],
    punkte: (zeilen) => zeilen.map((z) => [Math.sqrt(z.werte.C!), z.werte.T!] as [number, number]),
    ergebnis: (fit) => {
      if (!(fit.params[0]! > 0)) return { fehler: "Die Steigung ist nicht positiv." };
      return { symbol: "L", name: "Induktivität der Spule", wert: L_BEREICH(fit, "T"), einheit: "H", anzeige: { einheit: "mH", faktor: 1e3 } };
    },
  },
  {
    id: "f-C",
    titel: "$\\frac{1}{f^{2}}$ gegen $C$",
    hinweis: "Aus Thomson folgt $\\frac{1}{f_{0}^{2}} = 4\\pi^{2} \\cdot L \\cdot C$. Die Ursprungsgerade hat die Steigung $4\\pi^{2} \\cdot L$.",
    x: { symbol: "C", einheit: "µF", faktor: 1e6 },
    y: { symbol: "1/f²", tex: "\\frac{1}{f^{2}}", einheit: "ms²", faktor: 1e6 },
    steigungEinheit: "ms²/µF",
    modell: "proportional",
    konstant: ["n", "kern"],
    punkte: (zeilen) => zeilen.map((z) => [z.werte.C!, 1 / z.werte.f! ** 2] as [number, number]),
    ergebnis: (fit) => {
      if (!(fit.params[0]! > 0)) return { fehler: "Die Steigung ist nicht positiv." };
      return { symbol: "L", name: "Induktivität der Spule", wert: L_BEREICH(fit, "T2"), einheit: "H", anzeige: { einheit: "mH", faktor: 1e3 } };
    },
  },
  {
    id: "t-N",
    titel: "$t$ gegen $N$",
    hinweis: "Jede Schwingung dauert gleich lang. Die Steigung der Ursprungsgeraden ist die Dauer $T$ einer Schwingung, und es gilt $f = \\frac{1}{T}$. Rechne $T$ dafür in Sekunden um.",
    x: { symbol: "N", einheit: "", faktor: 1 },
    y: { symbol: "t", einheit: "ms", faktor: 1e3 },
    steigungEinheit: "ms",
    modell: "proportional",
    punkte: (zeilen) => zeilen.map((z) => [z.werte.N!, z.werte.dt!] as [number, number]),
    ergebnis: (fit) => {
      if (!(fit.params[0]! > 0)) return { fehler: "Die Steigung ist nicht positiv." };
      return { symbol: "f", name: "Frequenz des Schwingkreises", wert: 1 / fit.params[0]!, einheit: "Hz" };
    },
  },
];

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",");

export function statusText(z: SchwingZustand): string {
  const e = eigenschaften(z);
  if (z.betrieb === 1 && z.ablesen > 0) return "Ein Generator regt den Kreis an. Nach kurzer Zeit schwingt der Kreis mit der Frequenz des Generators, nicht mit seiner eigenen.";
  if (z.betrieb === 1) {
    return "Ein Generator regt den Kreis an. Nach kurzer Zeit schwingt der Kreis mit der Frequenz des Generators, nicht mit seiner eigenen. Am stärksten schwingt er, wenn beide Frequenzen übereinstimmen: Das ist die Resonanz.";
  }
  if (!z.schwingen) return `Der Umschalter steht auf Laden: Das Netzgerät lädt den Kondensator auf ${de(z.U0, 1)} V. Lege den Umschalter um, dann schwingt der Kreis.${z.einzel ? " Der Einzelschuss beginnt erst, wenn der Umschalter auf Schwingen steht." : ""}`;
  if (e.wd === 0) return "Der Kreis schwingt nicht mehr: Die Spannung am Kondensator sinkt ohne Hin und Her auf null. Das ist der aperiodische Fall.";
  if (z.R <= 0) return "Der Kondensator entlädt sich über die Spule. Spannung und Strom schwingen hin und her, ohne schwächer zu werden: Energie pendelt zwischen Kondensator und Spule.";
  return "Der Kondensator entlädt sich über die Spule. Spannung und Strom schwingen hin und her und werden schwächer, weil der Widerstand Energie in Wärme umwandelt. Eine Schwingung dauert dadurch etwas länger als nach der Thomsonschen Gleichung.";
}

export const SCHWINGKREIS: SimDef = {
  id: "schwingkreis",
  titel: "Elektromagnetischer Schwingkreis",
  kuerzel: "S4",
  regler: SCHWING_REGLER,
  spalten: SCHWING_SPALTEN,
  /** Wo das Level das Ablesen verlangt, ist T eine Ablese-Spalte. Ohne Ablesen (Standard, Aufgaben der Aufgabenwelt) bleibt alles wie bisher. */
  spaltenFuer(this: SimDef, zs) {
    if (misstResonanz(normalisiere(zs))) return SCHWING_SPALTEN_RESONANZ;
    if (misstFrequenz(normalisiere(zs))) return SCHWING_SPALTEN_FREQUENZ;
    if (normalisiere(zs).ablesen === 0) return this.spalten;
    let a = ableseSpaltenCache.get(this.spalten);
    if (!a) { a = mitAblesen(this.spalten); ableseSpaltenCache.set(this.spalten, a); }
    return a;
  },
  ansichten: [{ id: "schaltung", name: "Schaltung" }],
  auswertungen,
  // Die Resonanz-Auswertung gehört zur Messung mit Generator, die beiden anderen zur freien Schwingung
  auswertungGilt: (id, zs) => (misstFrequenz(normalisiere(zs)) ? id === "t-N" : id !== "t-N" && (id === "f-C") === misstResonanz(normalisiere(zs))),
  start: START,
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Die Spule hat den Querschnitt $A = 6{,}0\\,\\mathsf{cm}^{2}$ und die Länge $l = 10\\,\\mathsf{cm}$. Ohne Kern gilt $L = \\mu_{0} \\cdot \\frac{n^{2} \\cdot A}{l}$. Der Eisenkern aus diesem Satz vergrößert $L$ in diesem Modell um den Faktor $8$. Das ist eine Modellannahme: Ein Weicheisenkern in einem geschlossenen Eisenring hätte eine Permeabilitätszahl $\\mu_{r}$ von mehreren Hundert bis Tausend. Hier steckt der Kern nur lose in einer offenen Spule, darum ist der Faktor viel kleiner.",
      "Ohne Kern ergibt das: $250$ Windungen $0{,}47\\,\\mathsf{mH}$, $500$ Windungen $1{,}9\\,\\mathsf{mH}$, $1000$ Windungen $7{,}5\\,\\mathsf{mH}$, $2000$ Windungen $30\\,\\mathsf{mH}$. Mit diesem Eisenkern ist es jeweils das Achtfache.",
      "Thomsonsche Gleichung: $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$. Mit Widerstand schwingt der Kreis mit $\\omega_{d} = \\sqrt{\\frac{1}{L \\cdot C} - \\left(\\frac{R}{2 \\cdot L}\\right)^{2}}$, die Amplitude sinkt wie $\\mathrm{e}^{-\\delta \\cdot t}$ mit $\\delta = \\frac{R}{2 \\cdot L}$. Ab $R = 2 \\cdot \\sqrt{\\frac{L}{C}}$ schwingt der Kreis nicht mehr. Die Thomsonsche Gleichung gilt für $R = 0\\,\\mathsf{\\Omega}$: Mit Widerstand dauert eine Schwingung länger. Für die Thomson-Auswertung misst du deshalb ohne Widerstand.",
      "Das Oszilloskop zeigt $U_{C}$ und den Strom $I$ (als Spannung über einem kleinen Messwiderstand). Die Zeitdehnung verlangsamt den Vorgang, damit du ihn verfolgen kannst. Die Zeitachse zeigt die Zeit der Schaltung, nicht deine Wartezeit.",
    ],
  },
  buehne: () => false,
  zeit: {
    ds: () => K.ds,
    // Im Zustand „Laden“ schwingt nichts: Die Zeit steht
    tempo: (z) => { const n = normalisiere(z); return n.betrieb === 0 && !n.schwingen ? 0 : 1 / n.dehnung; },
    // Der Einzelschuss läuft erst, wenn der Kreis wirklich schwingt (Generator oder Umschalter auf Schwingen)
    dauer: (z) => { const n = normalisiere(z); return n.einzel && (n.betrieb === 1 || n.schwingen) ? n.zeitbasis * K.kaesten : Infinity; },
    schleife: () => false,
    neustartBei: ["C", "n", "kern", "R", "U0", "schwingen", "betrieb", "fBand", "fG", "UG", "zeitbasis", "einzel"],
  },
  normalisiere: (z) => normalisiere(z),
  doppelt(zs, tab) {
    const z = normalisiere(zs);
    if (misstResonanz(z)) return tab.zeilen.some((r) => r.werte.C !== undefined && Math.abs(r.werte.C - z.C) < 1e-9 && r.werte.f === z.fG) ? "Diese Einstellung steht schon in der Tabelle." : null;
    if (misstFrequenz(z)) return tab.zeilen.some((r) => r.werte.N === z.anzahl) ? "Diese Zahl der Schwingungen steht schon in der Tabelle." : null;
    // Mit Ablesen steht in der Zeile, was das Kind abgelesen hat: dann gilt „gleiche Einstellung“, wenn dieser Wert innerhalb der Ablesetoleranz zur Periode passt
    const gleichT = (t: number | undefined) => (z.ablesen > 0 ? t !== undefined && Math.abs(t - periode(z)) <= ableseToleranz(z) : t === ablesen(periode(z)));
    const gleich = tab.zeilen.some((r) => r.werte.C !== undefined && Math.abs(r.werte.C - z.C) < 1e-9 && r.werte.L === induktivitaet(z.n, false) && gleichT(r.werte.T));
    return gleich ? "Diese Einstellung steht schon in der Tabelle." : null;
  },
  messen(zs): MessErgebnis {
    const z = normalisiere(zs);
    // Resonanz-Messung: Was am Generator eingestellt ist, wird notiert; ob es der Gipfel ist, beurteilt das Kind
    if (misstResonanz(z)) return { ok: true, werte: { C: z.C, f: z.fG } };
    if (z.betrieb === 1) return { ok: false, grund: "Die Periodendauer der freien Schwingung gibt es nur ohne Generator." };
    const T = periode(z);
    if (!Number.isFinite(T)) return { ok: false, grund: "Bei diesem Widerstand schwingt der Kreis nicht mehr." };
    if (misstFrequenz(z)) {
      const dauer = z.anzahl * T;
      if (dauer > fenster(z)) return { ok: false, grund: "So viele Schwingungen passen nicht auf den Schirm. Wähle mehr Zeit pro Kästchen oder weniger Schwingungen." };
      return { ok: true, werte: { N: z.anzahl, dt: ablesen(dauer) }, ablesen: { dt: { soll: dauer, tol: dauerToleranz(z) } } };
    }
    // Die Auswertung rechnet nach Thomson (gilt ohne Dämpfung): Ist die gedämpfte Periode mehr als 1 % länger, verfälscht sie L
    if (T > periodeThomson(z) * 1.01) {
      // Liest das Kind selbst ab, soll es die Ursache selbst finden: kein Sollwert
      if (z.ablesen > 0) return { ok: false, grund: "Die Schwingung ist hier so stark gedämpft, dass sie länger dauert als nach Thomson. Was im Kreis verursacht das?" };
      const r = Math.floor(rGrenzeThomson(z) / 5) * 5;
      return { ok: false, grund: `Mit diesem Widerstand ist die Schwingung gedämpft und dauert länger als nach Thomson. Für die Thomson-Messung stelle den Widerstand auf 0 Ω${r >= 5 ? ` (höchstens ${r} Ω)` : ""}.` };
    }
    // Sollwert für die Ablesung: die wahre Periodendauer (nicht auf drei Stellen gerundet); gilt nur, wenn das Level das Ablesen verlangt
    return { ok: true, werte: { C: z.C, L: induktivitaet(z.n, false), T: ablesen(T) }, ablesen: { T: { soll: T, tol: ableseToleranz(z) } } };
  },
  kennzahlen: (zs) => kennzahlen(normalisiere(zs)),
  status: (zs) => statusText(normalisiere(zs)),
};
