// Beschreibung des Franck-Hertz-Versuchs für den Baukasten: Regler (Gas, U₁, U₂, Ofentemperatur), Messspalten (Nummer des Maximums, U₁),
// Auswertungen (U₁ gegen n → ΔU, Anregungsenergie, Wellenlänge), Statuszeile, Kennzahlen, Zeitverlauf für die Elektronen-Ansicht.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, MessErgebnis, Messtabelle, ReglerDef, SimDef, SimZustand, SpaltenDef } from "../kern/typen";
import { C_LICHT, E_LADUNG, H_PLANCK } from "../kern/welle";
import { toleranzU } from "./ablese";
import { GASE, K, START, kennzahlen, maximumNummer, naechstesMaximum, normalisiere, schichtenZahl, u1, u1Ablesen, u2, type FhZustand } from "./physik";

const ablesenAn = (z: SimZustand) => z.ablesen === 1;

export const FH_REGLER: ReglerDef[] = [
  { id: "gas", art: "wahl", name: "Füllung der Röhre", optionen: [{ wert: 0, name: "Neon" }, { wert: 1, name: "Quecksilber" }, { wert: 2, name: "Gas X" }], gruppe: "haupt" },
  { id: "U1", art: "regler", symbol: "U_1", name: "Beschleunigungsspannung", einheit: "V", min: 0, max: GASE[0]!.u1Max, schritt: 0.1, stellen: 1, zahlVerbergen: ablesenAn, wenn: { id: "gas", in: [0] }, gruppe: "haupt" },
  { id: "U1h", art: "regler", symbol: "U_1", name: "Beschleunigungsspannung", einheit: "V", min: 0, max: GASE[1]!.u1Max, schritt: 0.1, stellen: 1, zahlVerbergen: ablesenAn, wenn: { id: "gas", in: [1] }, gruppe: "haupt" },
  { id: "U1x", art: "regler", symbol: "U_1", name: "Beschleunigungsspannung", einheit: "V", min: 0, max: GASE[2]!.u1Max, schritt: 0.1, stellen: 1, zahlVerbergen: ablesenAn, wenn: { id: "gas", in: [2] }, gruppe: "haupt" },
  { id: "U2x", art: "regler", symbol: "U_2", name: "Gegenspannung", einheit: "V", min: 0, max: K.u2Max, schritt: 0.1, stellen: 1, wenn: { id: "gas", in: [2] }, gruppe: "haupt" },
  { id: "U2", art: "regler", symbol: "U_2", name: "Gegenspannung", einheit: "V", min: 0, max: K.u2Max, schritt: 0.1, stellen: 1, wenn: { id: "gas", in: [0] }, gruppe: "haupt" },
  { id: "U2h", art: "regler", symbol: "U_2", name: "Gegenspannung", einheit: "V", min: 0, max: K.u2Max, schritt: 0.1, stellen: 1, wenn: { id: "gas", in: [1] }, gruppe: "haupt" },
  { id: "T", art: "regler", symbol: "T", name: "Temperatur des Ofens", einheit: "°C", min: K.tMin, max: K.tMax, schritt: 5, stellen: 0, wenn: { id: "gas", in: [1] }, gruppe: "haupt" },
  { id: "ablesefehler", art: "schalter", name: "Ablesefehler von 0,15 V", an: "an", aus: "aus", gruppe: "fehler" },
  // Steuergrößen der Level (nie in der Bedienung)
  { id: "ablesen", art: "regler", name: "Ablesen am Voltmeter", min: 0, max: 1, schritt: 1, versteckt: true },
  { id: "innen", art: "regler", name: "Elektronen-Ansicht", min: 0, max: 2, schritt: 1, versteckt: true },
  { id: "kurve", art: "regler", name: "Art des Diagramms", min: 0, max: 2, schritt: 1, versteckt: true },
];

export const FH_SPALTEN: SpaltenDef[] = [
  { id: "n", symbol: "n", name: "Nummer des Maximums", einheit: "", faktor: 1, stellen: 0 },
  { id: "U", symbol: "U_1", name: "Beschleunigungsspannung am Maximum", einheit: "V", faktor: 1, stellen: 1 },
];
// Messauftrag: Das Kind zählt die Spitzen selbst und liest die Spannung selbst ab
const FH_SPALTEN_ABLESEN: SpaltenDef[] = [{ ...FH_SPALTEN[0]!, modus: "ablesen", ableseHinweis: "Die wievielte Spitze ist das, von links gezählt? Trag die Nummer ein." }, { ...FH_SPALTEN[1]!, modus: "ablesen", ablesart: "instrument", ableseHinweis: "Lies die Spannung am Voltmeter ab und trag sie ein." }];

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
  if (z.gas === 2) {
    return U <= 0 ? "Die Spannung ist null. Es fließt kein Strom." : "Im Rohr ist ein unbekanntes Gas. Sein Leuchten ist für das Auge unsichtbar: Du erkennst die Stöße an der Kennlinie des Auffängerstroms.";
  }
  if (z.gas === 0) {
    const n = schichtenZahl(z);
    if (U <= 0) return "Die Spannung ist null. Es fließt kein Strom und im Rohr leuchtet nichts.";
    if (n === 0) return "Die Elektronen haben auf ihrem Weg zum Gitter noch nicht genug Energie für einen Stoß mit Anregung: Im Rohr leuchtet nichts.";
    return `Im Rohr ${n === 1 ? "leuchtet eine orange Schicht" : "leuchten " + n + " orange Schichten"}: Dort haben die Elektronen genug Energie gewonnen und regen die Neonatome zum Leuchten an.`;
  }
  if (U <= 0) return "Die Spannung ist null. Es fließt kein Strom.";
  return `Im Ofen verdampft das Quecksilber (${z.T} °C). Das Licht der angeregten Atome ist ultraviolett und für das Auge unsichtbar: Du erkennst die Stöße nur an der Kennlinie des Auffängerstroms. ${z.T < 160 ? "Bei dieser niedrigen Temperatur sind nur wenige Atome im Rohr: Die Maxima sind flach." : "Bei dieser Temperatur sind viele Atome im Rohr: Die Maxima sind deutlich."}`;
}

function messen(zs: SimZustand): MessErgebnis {
  const z = normalisiere(zs);
  // Messauftrag: Jede Ablesung zählt. Ob die Spitze getroffen ist, zeigt erst die Gerade der Auswertung; nur die Nummer wird nachgezählt.
  if (z.ablesen === 1) {
    if (u1(z) <= 0) return { ok: false, grund: "Die Beschleunigungsspannung ist null. Fahre sie erst hoch." };
    const n = naechstesMaximum(z);
    const U = u1Ablesen(z);
    return { ok: true, werte: { n, U }, ablesen: { n: { soll: n, tol: 0.4 }, U: { soll: U, tol: toleranzU(z) } } };
  }
  const n = maximumNummer(z);
  if (n === 0) return { ok: false, grund: "Du stehst nicht auf einer Spitze. Spitze heißt: Kurz davor und kurz danach ist der Strom kleiner." };
  return { ok: true, werte: { n, U: u1Ablesen(z) } };
}

const AUFBAU_SATZ = "Zwischen der Glühkathode und dem Gitter liegt die Beschleunigungsspannung $U_{1}$, zwischen dem Gitter und dem Auffänger die kleine Gegenspannung $U_{2}$. Der Strom am Auffänger wird mit einem Messverstärker gemessen.";

const DATEN_HG = {
  titel: "Röhrendaten anzeigen",
  absaetze: [
    AUFBAU_SATZ,
    "Die Röhre enthält Quecksilber. Es wird im Ofen verdampft: Je wärmer der Ofen, desto mehr Atome sind im Rohr. Bei kaltem Ofen sind die Stufen in der Kennlinie verwaschen.",
  ],
};
const DATEN_NEON = {
  titel: "Röhrendaten anzeigen",
  absaetze: [AUFBAU_SATZ, "Die Röhre ist mit Neon gefüllt. Neon ist schon bei Zimmertemperatur ein Gas, ein Ofen ist nicht nötig."],
};
const DATEN_X = {
  titel: "Röhrendaten anzeigen",
  absaetze: [AUFBAU_SATZ, "Die Röhre ist mit einem unbekannten Edelgas gefüllt. Ein Ofen ist nicht nötig."],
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
  datenFuer: (zs) => { const g = normalisiere(zs).gas; return g === 0 ? DATEN_NEON : g === 1 ? DATEN_HG : DATEN_X; },
  spaltenFuer: (zs) => (normalisiere(zs).ablesen === 1 ? FH_SPALTEN_ABLESEN : FH_SPALTEN),
  auswertungGilt: (id, zs) => id !== "lambda" || normalisiere(zs).gas === 1,
  sortiereNach: "U",
  aufbau: (zs) => {
    const z = normalisiere(zs);
    return `${z.gas}|${u2(z)}|${z.gas === 1 ? z.T : 0}`;
  },
  doppelt(zs: SimZustand, tab: Messtabelle) {
    const m = messen(zs);
    if (!m.ok) return null;
    if (normalisiere(zs).ablesen === 1) {
      const nah = tab.zeilen.some((r) => Math.abs(r.werte.U! - m.werte.U!) < 1);
      return nah ? "An dieser Stelle hast du schon gemessen. Stelle die Beschleunigungsspannung auf eine andere Spitze." : null;
    }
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
