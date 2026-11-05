// Beschreibung des Franck-Hertz-Versuchs für den Baukasten: Regler (Gas, U₁, U₂, Ofentemperatur), Messspalten (Nummer des Maximums, U₁),
// Auswertungen (U₁ gegen n → ΔU, Anregungsenergie, Wellenlänge), Statuszeile, Kennzahlen, Zeitverlauf für die Elektronen-Ansicht.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, MessErgebnis, Messtabelle, ReglerDef, SimDef, SimZustand, SpaltenDef } from "../kern/typen";
import { C_LICHT, E_LADUNG, H_PLANCK } from "../kern/welle";
import { GASE, K, START, kennzahlen, maximumNummer, normalisiere, schichtenZahl, u1, u1Ablesen, u2, type FhZustand } from "./physik";

export const FH_REGLER: ReglerDef[] = [
  { id: "gas", art: "wahl", name: "Füllung der Röhre", optionen: [{ wert: 0, name: "Neon" }, { wert: 1, name: "Quecksilber" }], gruppe: "haupt" },
  { id: "U1", art: "regler", symbol: "U_1", name: "Beschleunigungsspannung", einheit: "V", min: 0, max: GASE[0]!.u1Max, schritt: 0.1, stellen: 1, wenn: { id: "gas", in: [0] }, gruppe: "haupt" },
  { id: "U1h", art: "regler", symbol: "U_1", name: "Beschleunigungsspannung", einheit: "V", min: 0, max: GASE[1]!.u1Max, schritt: 0.1, stellen: 1, wenn: { id: "gas", in: [1] }, gruppe: "haupt" },
  { id: "U2", art: "regler", symbol: "U_2", name: "Gegenspannung", einheit: "V", min: 0, max: K.u2Max, schritt: 0.1, stellen: 1, wenn: { id: "gas", in: [0] }, gruppe: "haupt" },
  { id: "U2h", art: "regler", symbol: "U_2", name: "Gegenspannung", einheit: "V", min: 0, max: K.u2Max, schritt: 0.1, stellen: 1, wenn: { id: "gas", in: [1] }, gruppe: "haupt" },
  { id: "T", art: "regler", symbol: "T", name: "Temperatur des Ofens", einheit: "°C", min: K.tMin, max: K.tMax, schritt: 5, stellen: 0, wenn: { id: "gas", in: [1] }, gruppe: "haupt" },
  { id: "ablesefehler", art: "schalter", name: "Ablesefehler von 0,15 V", an: "an", aus: "aus", gruppe: "fehler" },
];

export const FH_SPALTEN: SpaltenDef[] = [
  { id: "n", symbol: "n", name: "Nummer des Maximums", einheit: "", faktor: 1, stellen: 0 },
  { id: "U", symbol: "U_1", name: "Beschleunigungsspannung am Maximum", einheit: "V", faktor: 1, stellen: 1 },
];

/** Gerade U₁ = ΔU · n + U₀: die Steigung ist der Abstand der Maxima */
const abstand = (fit: Fit): number => fit.params[0]!;
const gerade = (id: string, titel: string, hinweis: string, ergebnis: AuswertungDef["ergebnis"]): AuswertungDef => ({
  id, titel, hinweis,
  x: { symbol: "n", einheit: "", faktor: 1 },
  y: { symbol: "U_1", tex: "U_{1}", einheit: "V", faktor: 1 },
  steigungEinheit: "V",
  modell: "linear",
  punkte: (zeilen) => zeilen.map((z) => [z.werte.n!, z.werte.U!] as [number, number]),
  ergebnis,
});

const nichtPositiv = { fehler: "Die Steigung ist nicht positiv. Nimm die Maxima der Reihe nach auf: erstes, zweites, drittes." };

const auswertungen: AuswertungDef[] = [
  gerade(
    "dU", "$U_{1}$ gegen $n$",
    "Die Maxima der Kennlinie liegen im gleichen Abstand $\\Delta U$. Trägst du $U_{1}$ gegen die Nummer $n$ des Maximums auf, ist die Steigung der Geraden dieser Abstand.",
    (fit) => (abstand(fit) > 0 ? { symbol: "\\Delta U", name: "Abstand der Maxima", wert: abstand(fit), einheit: "V" } : nichtPositiv),
  ),
  gerade(
    "Ea", "Anregungsenergie",
    "Ein Elektron, das mit $e \\cdot \\Delta U$ Energie gewinnt, kann genau ein Atom anregen: $E_{\\mathrm{a}} = e \\cdot \\Delta U$. Die Steigung der Geraden von $U_{1}$ gegen $n$ ist $\\Delta U$.",
    (fit) => (abstand(fit) > 0 ? { symbol: "E_{\\mathrm{a}}", name: "Anregungsenergie", wert: abstand(fit) * E_LADUNG, einheit: "J", anzeige: { einheit: "eV", faktor: 1 / E_LADUNG } } : nichtPositiv),
  ),
  gerade(
    "lambda", "Wellenlänge des Lichts",
    "Beim Rückfall in den Grundzustand gibt das Atom die Energie $E_{\\mathrm{a}} = e \\cdot \\Delta U$ als Photon ab: $\\lambda = \\frac{h \\cdot c}{E_{\\mathrm{a}}}$. Die Steigung der Geraden von $U_{1}$ gegen $n$ ist $\\Delta U$.",
    (fit) => (abstand(fit) > 0 ? { symbol: "\\lambda", name: "Wellenlänge des abgegebenen Lichts", wert: (H_PLANCK * C_LICHT) / (abstand(fit) * E_LADUNG), einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 } } : nichtPositiv),
  ),
];

export function statusText(z: FhZustand): string {
  const U = u1(z);
  if (z.gas === 0) {
    const n = schichtenZahl(z);
    if (U <= 0) return "Die Spannung ist null. Es fließt kein Strom und im Rohr leuchtet nichts.";
    if (n === 0) return "Die Elektronen haben auf ihrem Weg zum Gitter noch nicht genug Energie für einen Stoß mit Anregung: Im Rohr leuchtet nichts.";
    return `Im Rohr leuchten ${n === 1 ? "eine orange Schicht" : n + " orange Schichten"}: Dort haben die Elektronen genug Energie gewonnen und regen die Neonatome zum Leuchten an. Bei größerer Spannung wandern die Schichten zur Kathode und neue entstehen am Gitter.`;
  }
  if (U <= 0) return "Die Spannung ist null. Es fließt kein Strom.";
  return `Im Ofen verdampft das Quecksilber (${z.T} °C). Das Licht der angeregten Atome ist ultraviolett und für das Auge unsichtbar: Du erkennst die Stöße nur an der Kennlinie des Auffängerstroms. ${z.T < 160 ? "Bei dieser niedrigen Temperatur sind nur wenige Atome im Rohr: Die Maxima sind flach." : "Bei dieser Temperatur sind viele Atome im Rohr: Die Maxima sind deutlich."}`;
}

function messen(zs: SimZustand): MessErgebnis {
  const z = normalisiere(zs);
  const n = maximumNummer(z);
  if (n === 0) return { ok: false, grund: "Die Beschleunigungsspannung steht nicht auf einem Maximum der Kennlinie. Suche die höchste Stelle der Kurve." };
  return { ok: true, werte: { n, U: u1Ablesen(z) } };
}

const DATEN_HG = {
  titel: "Röhrendaten anzeigen",
  absaetze: [
      "Zwischen der Glühkathode und dem Gitter liegt die Beschleunigungsspannung $U_{1}$, zwischen dem Gitter und dem Auffänger die kleine Gegenspannung $U_{2}$. Elektronen, die am Gitter weniger Energie als $e \\cdot U_{2}$ haben, erreichen den Auffänger nicht.",
      "Die Röhre ist mit Neon gefüllt oder mit Quecksilber. Quecksilber wird im Ofen verdampft: Je wärmer der Ofen, desto mehr Atome sind im Rohr und desto kürzer ist der Weg zwischen zwei Stößen. Bei zu niedriger Temperatur sind die Maxima der Kennlinie verwaschen und rücken etwas nach rechts, weil die Elektronen im dünnen Dampf weiter fliegen, bis sie ein Atom treffen.",
      "Die Maxima der Kennlinie liegen im Abstand $\\Delta U$. Ein Elektron kann ein Atom nur anregen, wenn es mindestens die Energie $E_{\\mathrm{a}} = e \\cdot \\Delta U$ hat, und gibt dabei genau diese Energie ab. Das angeregte Atom sendet beim Rückfall in den Grundzustand ein Photon mit $\\lambda = \\frac{h \\cdot c}{E_{\\mathrm{a}}}$ aus.",
      "Zwischen Kathode und Gitter wirkt eine kleine Kontaktspannung, und die Elektronen verlassen die Kathode schon mit etwas Energie. Die Kontaktspannung verschiebt die Maxima nach rechts, die Anfangsenergie nach links. Im Modell bleibt davon nur eine kleine Verschiebung: Das erste Maximum liegt bei $180\\,°\\mathsf{C}$ und $U_{2} = 1{,}5\\,\\mathsf{V}$ bei etwa $5{,}0\\,\\mathsf{V}$, also nur knapp über $\\Delta U$, und die Gerade von $U_{1}$ gegen $n$ läuft fast durch den Nullpunkt. Aus dem Abstand der Maxima fällt jede solche Verschiebung heraus.",
  ],
};

const DATEN_NEON = {
  titel: "Röhrendaten anzeigen",
  absaetze: [
      "Zwischen der Glühkathode und dem Gitter liegt die Beschleunigungsspannung $U_{1}$, zwischen dem Gitter und dem Auffänger die kleine Gegenspannung $U_{2}$. Elektronen, die am Gitter weniger Energie als $e \\cdot U_{2}$ haben, erreichen den Auffänger nicht.",
      "Die Röhre ist mit Neon gefüllt. Neon ist ein Gas bei Zimmertemperatur, ein Ofen ist nicht nötig.",
      "Die Maxima der Kennlinie liegen im Abstand $\\Delta U$. Ein Elektron kann ein Atom nur anregen, wenn es mindestens die Energie $E_{\\mathrm{a}} = e \\cdot \\Delta U$ hat, und gibt dabei genau diese Energie ab. Beim Rückfall in tiefere Niveaus sendet das Atom Licht aus. Das sichtbare Orange des Neons stammt aus Übergängen zwischen angeregten Niveaus. Ein Photon mit der Energie $E_{\\mathrm{a}}$ läge im fernen Ultraviolett, deshalb folgt aus $E_{\\mathrm{a}}$ keine Wellenlänge des Neonlichts.",
      "Zwischen Kathode und Gitter wirkt eine kleine Kontaktspannung, und die Elektronen verlassen die Kathode schon mit etwas Energie. Im Modell bleibt davon nur eine kleine Verschiebung der Maxima. Aus dem Abstand der Maxima fällt jede solche Verschiebung heraus.",
  ],
};

export const FRANCK_HERTZ: SimDef = {
  id: "franck-hertz",
  titel: "Franck-Hertz-Versuch",
  kuerzel: "S7",
  regler: FH_REGLER,
  spalten: FH_SPALTEN,
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "messblick", name: "Nahansicht" }],
  auswertungen,
  start: START,
  daten: DATEN_HG,
  datenFuer: (zs) => (normalisiere(zs).gas === 0 ? DATEN_NEON : DATEN_HG),
  auswertungGilt: (id, zs) => id !== "lambda" || normalisiere(zs).gas === 1,
  sortiereNach: "n",
  aufbau: (zs) => {
    const z = normalisiere(zs);
    return `${z.gas}|${u2(z)}|${z.gas === 1 ? z.T : 0}`;
  },
  doppelt(zs: SimZustand, tab: Messtabelle) {
    const m = messen(zs);
    if (!m.ok) return null;
    const alt = tab.zeilen.find((r) => r.werte.n === m.werte.n);
    if (!alt) return null;
    return `Das Maximum Nr. ${m.werte.n} steht schon in der Tabelle (bei ${alt.werte.U!.toFixed(1).replace(".", ",")}\u00a0V). Stelle die Beschleunigungsspannung auf ein anderes Maximum der Kennlinie.`;
  },
  buehne: () => true,
  zeit: { ds: () => 0.02, tempo: () => 1, dauer: () => Infinity, schleife: () => false, neustartBei: [] },
  normalisiere: (z) => normalisiere(z) as SimZustand,
  messen,
  kennzahlen: (zs) => kennzahlen(normalisiere(zs)),
  status: (zs) => statusText(normalisiere(zs)),
};
