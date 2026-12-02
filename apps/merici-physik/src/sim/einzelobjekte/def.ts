// Beschreibung des Doppelspalts mit einzelnen Quantenobjekten für den Baukasten: Regler (Quelle, Farbe oder Spannung, Rate, Detektor), Messspalten (U, d),
// Auswertung (Streifenabstand gegen 1/√U → h), Zeitverlauf der Treffer, Statuszeile, Kennzahlen.
import type { AuswertungDef, ReglerDef, SimDef, SimZustand, SpaltenDef } from "../kern/typen";
import { E_LADUNG, M_ELEKTRON } from "../kern/welle";
import { K, START, abstandAusTreffern, kennzahlen, kontrast, messTreffer, normalisiere, wegGuete, type EinzelZustand } from "./physik";

/** Zahl für die Anzeige im Text: Gleitkomma-Reste wegrunden (0,7999999999999999 → 0,8), deutsches Komma in Formeln */
const zahlTex = (v: number): string => String(Number(v.toPrecision(6))).replace(".", "{,}");

export const EINZEL_REGLER: ReglerDef[] = [
  { id: "quelle", art: "wahl", name: "Quelle", optionen: [{ wert: 0, name: "einzelne Photonen" }, { wert: 1, name: "einzelne Elektronen" }], gruppe: "haupt" },
  { id: "farbe", art: "wahl", name: "Farbe des Lichts", optionen: K.photon.farben.map((f, i) => ({ wert: i, name: f.name })), wenn: { id: "quelle", in: [0] }, gruppe: "haupt" },
  { id: "U", art: "regler", symbol: "U", name: "Beschleunigungsspannung der Elektronen", einheit: "V", min: K.elektron.uMin, max: K.elektron.uMax, schritt: 5, stellen: 0, wenn: { id: "quelle", in: [1] }, gruppe: "haupt" },
  { id: "rate", art: "wahl", name: "Treffer je Sekunde", optionen: K.raten.map((r) => ({ wert: r, name: String(r) })), gruppe: "haupt" },
  { id: "detektor", art: "schalter", name: "Welcher-Weg-Detektor an einem Spalt", an: "an", aus: "aus", gruppe: "haupt" },
  { id: "guete", art: "regler", name: "Güte des Detektors in Prozent", einheit: "%", faktor: 100, min: 0, max: 1, schritt: 0.1, stellen: 0, gruppe: "zusatz" },
  // Der Zustand speichert den Ort als Anteil der halben Schirmbreite (−1 bis 1); die Anzeige rechnet in mm (Photonen) bzw. µm (Elektronen) um
  { id: "s", art: "regler", symbol: "s", name: "Beobachtungspunkt auf dem Schirm", einheit: "mm", faktor: K.photon.halb * 1e3, min: -1, max: 1, schritt: 0.01, stellen: 2, wenn: { id: "quelle", in: [0] }, gruppe: "zusatz" },
  { id: "s", art: "regler", symbol: "s", name: "Beobachtungspunkt auf dem Schirm", einheit: "µm", faktor: K.elektron.halb * 1e6, min: -1, max: 1, schritt: 0.01, stellen: 0, wenn: { id: "quelle", in: [1] }, gruppe: "zusatz" },
  { id: "lauf", art: "regler", name: "Nummer des Durchlaufs (Zufall)", min: 1, max: 20, schritt: 1, stellen: 0, gruppe: "zusatz" },
];

export const EINZEL_SPALTEN: SpaltenDef[] = [
  { id: "U", symbol: "U", name: "Beschleunigungsspannung", einheit: "V", faktor: 1, stellen: 0 },
  { id: "d", symbol: "d", name: "Abstand benachbarter Maxima", einheit: "µm", faktor: 1e6, stellen: 1 },
];

const auswertungen: AuswertungDef[] = [
  {
    id: "d-U",
    titel: "$d$ gegen $\\frac{1}{\\sqrt{U}}$",
    hinweis: `Jeder Abstand ist aus den Treffern am Histogramm abgelesen und streut deshalb ein wenig: Mit mehr Treffern wird er genauer. Für kleine Winkel gilt $d = \\frac{\\lambda \\cdot a}{g}$ mit $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U}}$. Die Ursprungsgerade hat die Steigung $\\frac{h \\cdot a}{g \\cdot \\sqrt{2 \\cdot m \\cdot e}}$. Der Doppelspalt hat $g = ${zahlTex(K.elektron.g * 1e6)}\\,\\mathsf{\\mu m}$, der Schirm ist bei den Elektronen $a = ${zahlTex(K.elektron.a * 100)}\\,\\mathsf{cm}$ entfernt.`,
    x: { symbol: "1/√U", tex: "\\frac{1}{\\sqrt{U}}", einheit: "1/√V", faktor: 1 },
    y: { symbol: "d", einheit: "µm", faktor: 1e6 },
    steigungEinheit: "µm·√V",
    modell: "proportional",
    punkte: (zeilen) => zeilen.map((z) => [1 / Math.sqrt(z.werte.U!), z.werte.d!] as [number, number]),
    ergebnis: (fit) => (fit.params[0]! > 0 ? { symbol: "h", name: "plancksches Wirkungsquantum", wert: (fit.params[0]! * K.elektron.g * Math.sqrt(2 * M_ELEKTRON * E_LADUNG)) / K.elektron.a, einheit: "J·s" } : { fehler: "Die Steigung ist nicht positiv." }),
  },
];

export function statusText(z: EinzelZustand): string {
  const objekt = z.quelle === 0 ? "Photon" : "Elektron";
  const wo = z.detektor ? `Ein Detektor verrät, durch welchen Spalt das ${objekt} geflogen ist${z.guete < 1 ? " (nicht immer sicher)" : ""}.` : "Niemand kann wissen, durch welchen Spalt das " + objekt + " geflogen ist.";
  const k = kontrast(z);
  const bild = k > 0.8 ? "Mit vielen Treffern entstehen helle und dunkle Streifen." : k > 0.1 ? "Mit vielen Treffern sind die Streifen nur noch schwach zu erkennen." : "Mit vielen Treffern entsteht ein breiter Fleck ohne Streifen.";
  return `Jedes ${objekt} erzeugt genau einen Treffer an einem zufälligen Ort. ${wo} ${bild}`;
}

export const EINZELOBJEKTE: SimDef = {
  id: "einzelobjekte",
  titel: "Doppelspalt mit einzelnen Quantenobjekten",
  kuerzel: "S15",
  regler: EINZEL_REGLER,
  spalten: EINZEL_SPALTEN,
  ansichten: [{ id: "aufbau", name: "Aufbau" }],
  auswertungen,
  start: START,
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Bei Photonen hat der Doppelspalt $g = 250\\,\\mathsf{\\mu m}$ und $b = 60\\,\\mathsf{\\mu m}$, der Schirm steht im Abstand $a = 1{,}0\\,\\mathsf{m}$ und die halbe Schirmbreite ist $12\\,\\mathsf{mm}$. Bei Elektronen hat der Doppelspalt $g = 0{,}8\\,\\mathsf{\\mu m}$ und $b = 0{,}2\\,\\mathsf{\\mu m}$, der Schirm steht im Abstand $a = 40\\,\\mathsf{cm}$ und die halbe Schirmbreite ist $0{,}5\\,\\mathsf{mm}$. Die Aufgabe mit der Auswertung nutzt die Elektronen.",
      "Die Wahrscheinlichkeit, ein Objekt an einem Ort zu finden, ist das Quadrat des resultierenden Zeigers. Aus zwei Teilzeigern (je einer für jeden Spalt) setzt sich der resultierende Zeiger zusammen. Einzelne Treffer sind zufällig, viele Treffer folgen dieser Wahrscheinlichkeit.",
      "Mit Welcher-Weg-Detektor verraten sich die beiden Wege. Dann addieren sich nicht die Zeiger, sondern die Wahrscheinlichkeiten der beiden Wege, und die Streifen verschwinden. Das ist die Komplementarität von Weginformation und Interferenz.",
      "Der Abstand benachbarter Maxima ist $d = \\frac{\\lambda \\cdot a}{g}$. Bei Elektronen ist $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U}}$ die de-Broglie-Wellenlänge.",
    ],
  },
  buehne: () => false,
  // Ein anderes Muster oder eine andere Zählrate beginnt die Zählung von vorn: Zeit und Treffer bleiben zusammen (Treffer = Zählrate · Zeit)
  zeit: { ds: () => 0.02, tempo: () => 1, dauer: () => Infinity, schleife: () => false, neustartBei: ["quelle", "farbe", "U", "detektor", "guete", "lauf", "rate"] },
  normalisiere: (z) => normalisiere(z) as SimZustand,
  messen(zs, t) {
    const z = normalisiere(zs);
    if (z.quelle !== 1) return { ok: false, grund: "Wähle einzelne Elektronen: Der Abstand der Maxima wird in Abhängigkeit von der Beschleunigungsspannung gemessen." };
    if (kontrast(z) < 0.8) return { ok: false, grund: "Ohne deutliche Streifen lässt sich der Abstand der Maxima nicht messen. Schalte den Detektor aus." };
    const treffer = messTreffer(z, t);
    if (!treffer) return { ok: false, grund: `Sammle mehr Treffer: Für diese Einstellung gibt es noch keine. Lass das Muster bei ${z.U} V entstehen und lies dann den Abstand ab.` };
    const d = abstandAusTreffern(z, treffer);
    return d.ok ? { ok: true, werte: { U: z.U, d: d.d } } : { ok: false, grund: d.grund };
  },
  // Der Nachweis (Quelle, Detektor) gehört zum Aufbau; die Spannung ist die Messgröße
  aufbau: (zs) => { const z = normalisiere(zs); return `${z.quelle === 0 ? "photon" : "elektron"}|${wegGuete(z)}`; },
  doppelt: (zs, tab) => { const z = normalisiere(zs); return tab.zeilen.some((r) => Math.abs((r.werte.U ?? NaN) - z.U) < 1e-9) ? `Für ${z.U} V steht schon eine Messung in der Tabelle. Wähle eine andere Spannung oder lösche die Zeile.` : null; },
  kennzahlen: (zs) => kennzahlen(normalisiere(zs)),
  status: (zs) => statusText(normalisiere(zs)),
};
