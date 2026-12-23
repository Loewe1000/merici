// Beschreibung der Fahrbahn für den Baukasten: Regler, Messspalten je Messblatt, Auswertungen (s-t, s-t², v-t, a-F), Uhr.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, MessErgebnis, ReglerDef, SimDef, SpaltenDef, Zeile } from "../kern/typen";
import { G, M0, START, beschleunigung, dauer, energien, fadenKraft, gemesseneDunkelzeit, gemesseneZeit, gesamtMasse, lage, normalisiere, startTempo, vorbei, zugKraft, FAHNE, type FahrbahnZustand } from "./physik";

const flagge = (id: string, name: string): ReglerDef => ({ id, art: "wahl", name, versteckt: true, optionen: [{ wert: 0, name: "aus" }, { wert: 1, name: "an" }] });

export const FAHRBAHN_REGLER: ReglerDef[] = [
  { id: "versuch", art: "wahl", name: "Versuch", versteckt: true, optionen: [{ wert: 0, name: "Gleiten" }, { wert: 1, name: "Zugfaden" }] },
  { id: "s1", art: "regler", symbol: "s_1", name: "Ort der Lichtschranke 1", kurz: "Schranke 1", einheit: "cm", faktor: 100, min: 0.1, max: 1.1, schritt: 0.05, stellen: 0, wenn: { id: "zwei", in: [1] } },
  { id: "s2", art: "regler", symbol: "s", name: "Ort der Lichtschranke", kurz: "Schranke", einheit: "cm", faktor: 100, min: 0.1, max: 1.2, schritt: 0.05, stellen: 0 },
  { id: "v0", art: "regler", symbol: "v_0", name: "Stärke des Anstoßes", kurz: "Anstoß", einheit: "m/s", min: 0.2, max: 0.6, schritt: 0.05, stellen: 2, wenn: [{ id: "versuch", in: [0] }, { id: "v0weg", in: [0] }] },
  { id: "neigung", art: "regler", symbol: "α", name: "Neigung der Bahn", kurz: "Neigung", einheit: "°", min: -1, max: 1, schritt: 0.1, stellen: 1, wenn: { id: "kippen", in: [1] } },
  { id: "mz", art: "regler", symbol: "m_Z", name: "Masse am Faden", kurz: "Zugstück", einheit: "g", faktor: 1000, min: 0.005, max: 0.05, schritt: 0.005, stellen: 0, wenn: { id: "versuch", in: [1] } },
  { id: "zu", art: "regler", symbol: "m_+", name: "Zusatzmasse auf dem Gleiter", kurz: "Zusatz", einheit: "g", faktor: 1000, min: 0, max: 0.3, schritt: 0.005, stellen: 0, wenn: { id: "versuch", in: [1] } },
  flagge("zwei", "Zweite Schranke"), flagge("kippen", "Neigung einstellbar"), flagge("klotz", "Klotz"), flagge("halt", "Haltemagnet"),
  flagge("sensor", "Kraftsensor"), flagge("energie", "Energiebalken"), flagge("diagramm", "Diagramme"), flagge("v0weg", "Anstoß verdeckt"),
  { id: "blatt", art: "wahl", name: "Messblatt", versteckt: true, optionen: [0, 1, 2, 3, 4].map((w) => ({ wert: w, name: String(w) })) },
];

const SP: Record<string, SpaltenDef> = {
  s: { id: "s", symbol: "s", name: "Ort der Schranke", einheit: "cm", faktor: 100, stellen: 0 },
  t: { id: "t", symbol: "t", name: "Zeit seit dem Start", einheit: "s", faktor: 1, stellen: 3 },
  t2: { id: "t2", symbol: "t^2", tex: "t^{2}", name: "Zeit zum Quadrat", einheit: "s²", faktor: 1, stellen: 3 },
  dt: { id: "dt", symbol: "Δt", tex: "\\Delta t", name: "Verdunkelungszeit", einheit: "ms", faktor: 1000, stellen: 1 },
  v: { id: "v", symbol: "v", name: "Geschwindigkeit", einheit: "m/s", faktor: 1, stellen: 3 },
  mz: { id: "mz", symbol: "m_Z", tex: "m_{Z}", name: "Masse am Faden", einheit: "g", faktor: 1000, stellen: 0 },
  mges: { id: "mges", symbol: "m", name: "bewegte Gesamtmasse", einheit: "g", faktor: 1000, stellen: 0 },
  F: { id: "F", symbol: "F", name: "antreibende Kraft", einheit: "N", faktor: 1, stellen: 3 },
  a: { id: "a", symbol: "a", name: "Beschleunigung", einheit: "m/s²", faktor: 1, stellen: 3 },
  tAb: { id: "t", symbol: "t", name: "Zeit seit dem Start", einheit: "s", faktor: 1, stellen: 3, modus: "ablesen", ablesart: "digital", ableseHinweis: "Lies am Zeitmessgerät die Zeit ab und trag sie ein, in s." },
};
const BLAETTER: SpaltenDef[][] = [
  [SP.s!, SP.t!],
  [SP.s!, SP.t!, SP.t2!],
  [SP.s!, SP.t!, SP.dt!, SP.v!],
  [SP.mges!, SP.F!, SP.t!, SP.a!],
  [SP.s!, SP.tAb!],
];

const zuKlein = (x: number) => !(Number.isFinite(x) && x > 0);
const pkt = (x: (z: Zeile) => number, y: (z: Zeile) => number) => (zeilen: readonly Zeile[]) => zeilen.map((z) => [x(z), y(z)] as [number, number]);
const quadrat = (z: Zeile) => z.werte.t! ** 2;
const nachT2 = { x: { symbol: "t^2", tex: "t^{2}", einheit: "s²", faktor: 1 }, y: { symbol: "s", einheit: "m", faktor: 1 }, steigungEinheit: "m/s²", modell: "proportional" as const, punkte: pkt(quadrat, (z) => z.werte.s!) };

const auswertungen: AuswertungDef[] = [
  {
    id: "s-t",
    titel: "$s$ gegen $t$",
    hinweis: "Liegen die Punkte auf einer Geraden durch den Ursprung, ist der Weg proportional zur Zeit. Die Steigung ist die Geschwindigkeit.",
    x: { symbol: "t", einheit: "s", faktor: 1 },
    y: { symbol: "s", einheit: "m", faktor: 1 },
    steigungEinheit: "m/s",
    modell: "proportional",
    konstant: ["v0", "neigung"],
    punkte: pkt((z) => z.werte.t!, (z) => z.werte.s!),
    ergebnis: (fit: Fit) => (zuKlein(fit.params[0]!) ? { fehler: "Die Steigung lässt sich nicht bestimmen. Miss mit verschiedenen Orten." } : { symbol: "v", name: "Geschwindigkeit", wert: fit.params[0]!, einheit: "m/s" }),
  },
  {
    id: "s-t2",
    titel: "$s$ gegen $t^{2}$",
    hinweis: "Liegen die Punkte auf einer Ursprungsgeraden, ist $s$ proportional zu $t^{2}$. Für $s = \\frac{1}{2} a t^{2}$ ist die Steigung die halbe Beschleunigung.",
    ...nachT2,
    konstant: ["mz", "zu"],
    ergebnis: (fit: Fit) => (zuKlein(fit.params[0]!) ? { fehler: "Die Steigung lässt sich nicht bestimmen. Miss mit verschiedenen Orten." } : { symbol: "a", name: "Beschleunigung", wert: 2 * fit.params[0]!, einheit: "m/s²" }),
  },
  {
    id: "v-t",
    titel: "$v$ gegen $t$",
    hinweis: "Liegen die Punkte auf einer Geraden, wächst $v$ in jeder Sekunde um denselben Betrag. Die Steigung ist die Beschleunigung.",
    x: { symbol: "t", einheit: "s", faktor: 1 },
    y: { symbol: "v", einheit: "m/s", faktor: 1 },
    steigungEinheit: "m/s²",
    modell: "linear",
    konstant: ["mz", "zu"],
    // v gehört zur Mitte der Verdunkelung
    punkte: pkt((z) => z.werte.t! + z.werte.dt! / 2, (z) => FAHNE / z.werte.dt!),
    ergebnis: (fit: Fit) => (zuKlein(fit.params[0]!) ? { fehler: "Die Geschwindigkeit muss mit der Zeit wachsen. Miss an verschiedenen Orten." } : { symbol: "a", name: "Beschleunigung", wert: fit.params[0]!, einheit: "m/s²" }),
  },
  {
    id: "v2-h",
    titel: "$v^{2}$ gegen $h$",
    hinweis: "Liegen die Punkte auf einer Ursprungsgeraden, ist $v^{2}$ proportional zu $h$. Die Höhe zählt bis zur Mitte der Fahne, $1\\,\\mathsf{cm}$ hinter der Schranke.",
    x: { symbol: "h", einheit: "m", faktor: 1 },
    y: { symbol: "v^2", tex: "v^{2}", einheit: "m²/s²", faktor: 1 },
    steigungEinheit: "m/s²",
    modell: "proportional",
    konstant: ["mz", "zu"],
    punkte: pkt((z) => z.werte.s! + FAHNE / 2, (z) => (FAHNE / z.werte.dt!) ** 2),
    ergebnis: (fit: Fit) => (zuKlein(fit.params[0]!) ? { fehler: "Die Steigung lässt sich nicht bestimmen. Miss bei verschiedenen Höhen." } : { symbol: "k", name: "Steigung", wert: fit.params[0]!, einheit: "m/s²" }),
  },
  {
    id: "a-F",
    titel: "$a$ gegen $F$",
    hinweis: "Schau dir die Form an: Gerade oder Kurve, und wo trifft sie die senkrechte Achse?",
    x: { symbol: "F", einheit: "N", faktor: 1 },
    y: { symbol: "a", einheit: "m/s²", faktor: 1 },
    steigungEinheit: "1/kg",
    modell: "linear",
    konstant: ["mges"],
    punkte: pkt((z) => z.werte.F!, (z) => z.werte.a!),
    ergebnis: (fit: Fit) => (zuKlein(fit.params[0]!) ? { fehler: "Die Steigung lässt sich nicht bestimmen. Miss mit verschiedenen Kräften." } : { symbol: "m", name: "bewegte Masse", wert: 1 / fit.params[0]!, einheit: "kg" }),
  },
  {
    id: "a-m",
    titel: "$a$ gegen $\\frac{1}{m}$",
    hinweis: "Schau dir die Form an: Gerade oder Kurve, und wo trifft sie die senkrechte Achse?",
    x: { symbol: "1/m", tex: "\\frac{1}{m}", einheit: "1/kg", faktor: 1 },
    y: { symbol: "a", einheit: "m/s²", faktor: 1 },
    steigungEinheit: "N",
    modell: "linear",
    konstant: ["mz"],
    punkte: pkt((z) => 1 / z.werte.mges!, (z) => z.werte.a!),
    ergebnis: (fit: Fit) => (zuKlein(fit.params[0]!) ? { fehler: "Die Steigung lässt sich nicht bestimmen. Miss mit verschiedenen Massen." } : { symbol: "F", name: "antreibende Kraft", wert: fit.params[0]!, einheit: "N" }),
  },
  {
    id: "klotz",
    titel: "$s$ gegen $t^{2}$",
    hinweis: "Liegen die Punkte auf einer Ursprungsgeraden, passt $s = \\frac{1}{2} a t^{2}$.",
    ...nachT2,
    konstant: ["mz"],
    ergebnis: (fit: Fit, zeilen) => {
      const mz = zeilen[0]?.werte.mz ?? 0;
      if (zuKlein(fit.params[0]!) || !(mz > 0)) return { fehler: "Die Steigung lässt sich nicht bestimmen. Miss mit verschiedenen Orten." };
      return { symbol: "m_K", name: "Masse des Klotzes", wert: (mz * G) / (2 * fit.params[0]!) - mz - M0, einheit: "kg" };
    },
  },
  {
    id: "ankunft",
    titel: "$s$ gegen $t^{2}$",
    hinweis: "Die Steigung ist die halbe Beschleunigung.",
    ...nachT2,
    konstant: ["mz", "zu"],
    ergebnis: (fit: Fit) => (zuKlein(fit.params[0]!) ? { fehler: "Die Steigung lässt sich nicht bestimmen." } : { symbol: "t", name: "Zeit bis 120 cm", wert: Math.sqrt(1.2 / fit.params[0]!), einheit: "s" }),
  },
];

const de = (v: number, s: number) => v.toFixed(s).replace(".", ",");

export function statusText(z: FahrbahnZustand): string {
  if (z.halt) return "Der Gleiter wird am Start vom Haltemagneten festgehalten.";
  if (z.versuch === 0) return "Der Gleiter wird angestoßen und gleitet auf dem Luftpolster.";
  return `Am Faden hängt ein Zugstück von ${de(z.mz * 1000, 0)} g.`;
}

export const FAHRBAHN: SimDef = {
  id: "fahrbahn",
  titel: "Fahrbahn mit Lichtschranken",
  kuerzel: "S21",
  regler: FAHRBAHN_REGLER,
  // beim Vorhersage-Level (Haltemagnet) gibt es nichts zu messen
  messbar: (z) => normalisiere(z).halt !== 1,
  spalten: [SP.s!, SP.t!, SP.t2!, SP.dt!, SP.v!, SP.mz!, SP.mges!, SP.F!, SP.a!],
  spaltenFuer: (z) => BLAETTER[normalisiere(z).blatt]!,
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "nah", name: "Start" }],
  auswertungen,
  start: START,
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Luftkissenbahn mit Maßband. Der leere Gleiter wiegt $200\\,\\mathsf{g}$, seine Fahne ist $2{,}0\\,\\mathsf{cm}$ breit. Auf dem Luftpolster gleitet er fast ohne Reibung.",
      "Das Zeitmessgerät startet, wenn der Haltemagnet loslässt. Für jede Lichtschranke zeigt es die Zeit vom Start bis zur Fahne und die Verdunkelungszeit $\\Delta t$.",
      "Der Ort $s$ einer Schranke ist der Weg, den die Vorderkante der Fahne vom Start bis zur Schranke zurücklegt.",
    ],
  },
  zeit: {
    ds: () => 0.005,
    tempo: () => 1,
    dauer: (z) => dauer(normalisiere(z)) + 0.01,
    schleife: () => false,
    neustartBei: ["versuch", "s1", "s2", "v0", "neigung", "mz", "zu", "klotz", "halt"],
  },
  normalisiere: (z) => ({ ...normalisiere(z) }),
  aufbau: (zs) => { const z = normalisiere(zs); return `${z.versuch}|${z.blatt}|${z.klotz}`; },
  doppelt(_z, tab, m) {
    return tab.zeilen.some((r) => r.werte.s === m.s && r.werte.mz === m.mz && r.werte.mges === m.mges && r.werte.v0 === m.v0)
      ? "Diese Einstellung steht schon in der Tabelle. Ändere etwas und miss neu." : null;
  },
  messen(zs, t): MessErgebnis {
    const z = normalisiere(zs);
    if (t !== undefined && z.halt) return { ok: false, grund: "Der Haltemagnet ist noch zu. Hier gibt es nichts zu messen." };
    const zeit = gemesseneZeit(z, z.s2), dunkel = gemesseneDunkelzeit(z, z.s2);
    if (zeit === null || dunkel === null) return { ok: false, grund: "Der Gleiter kommt gar nicht bis zur Schranke." };
    if (t !== undefined && !vorbei(z, z.s2, t)) return { ok: false, grund: "Lass den Gleiter erst ganz durch die Schranke fahren." };
    const werte: Record<string, number> = {
      s: z.s2, t: zeit, t2: Number((zeit * zeit).toFixed(4)), dt: dunkel, v: Number((FAHNE / dunkel).toFixed(4)),
      mz: z.versuch === 1 ? z.mz : 0, mges: Number(gesamtMasse(z).toFixed(4)), F: Number(zugKraft(z).toFixed(4)),
      a: Number(((2 * z.s2) / (zeit * zeit)).toFixed(4)), v0: startTempo(z),
    };
    return { ok: true, werte, ...(z.blatt === 4 ? { ablesen: { t: { soll: zeit, tol: 0.0015 } } } : {}) };
  },
  kennzahlen: (zs) => {
    const z = normalisiere(zs);
    return { neigung: z.neigung, s1: z.s1, s2: z.s2, mz: z.mz, zu: z.zu, mges: gesamtMasse(z), a: beschleunigung(z), v0: z.v0, fadenkraft: fadenKraft(z), lage: energien(z, z.s2, lage(z, 0).v).lage };
  },
  status: (zs) => statusText(normalisiere(zs)),
};
