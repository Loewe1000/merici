// Beschreibung des Wellen-Versuchs für den Baukasten: Regler, Messspalten, Auswertung, Statuszeile und Kennzahlen.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, ReglerDef, SimDef, SimZustand, SpaltenDef, Zeile } from "../kern/typen";
import { K, START, baeuche, grundfrequenz, normalisiere, seilLambda, type WellenZustand } from "./physik";

const nur = (...versuch: number[]) => ({ id: "versuch", in: versuch });

export const WELLEN_REGLER: ReglerDef[] = [
  { id: "versuch", art: "wahl", name: "Aufbau", optionen: [{ wert: 0, name: "Seil" }, { wert: 1, name: "Ultraschall" }, { wert: 2, name: "zwei Sender" }, { wert: 3, name: "Mikrowellen" }], gruppe: "haupt" },
  { id: "f", art: "regler", symbol: "f", name: "Frequenz des Erregers", kurz: "Frequenz", einheit: "Hz", min: K.fMin, max: K.fMax, schritt: K.fStep, stellen: 1, gruppe: "haupt", wenn: nur(0) },
  { id: "m", art: "regler", symbol: "m", name: "Gewicht am Seil", kurz: "Gewicht", einheit: "g", faktor: 1000, min: K.mMin, max: K.mMax, schritt: K.mStep, stellen: 0, gruppe: "haupt", wenn: nur(0) },
  { id: "ende", art: "wahl", name: "Rechtes Seilende", kurz: "Ende", optionen: [{ wert: 0, name: "fest" }, { wert: 1, name: "Dämpfer" }], gruppe: "haupt", wenn: nur(0) },
  { id: "zeitlupe", art: "wahl", name: "Blick auf das Seil", kurz: "Blick", optionen: [{ wert: 0, name: "Auge" }, { wert: 1, name: "Zeitlupe 1:50" }], gruppe: "haupt", wenn: nur(0) },
  { id: "s", art: "regler", symbol: "x", name: "Ort des Mikrofons", kurz: "Mikrofon", einheit: "mm", faktor: 1000, min: K.sMin, max: K.sMax, schritt: K.sStep, stellen: 1, gruppe: "haupt", wenn: nur(1), zahlVerbergen: () => true },
  { id: "sm", art: "regler", symbol: "x", name: "Ort des Empfängers", kurz: "Empfänger", einheit: "mm", faktor: 1000, min: K.mMinMW, max: K.mMaxMW, schritt: K.mStepMW, stellen: 1, gruppe: "haupt", wenn: nur(3), zahlVerbergen: () => true },
  { id: "y", art: "regler", symbol: "y", name: "Ort des Mikrofons quer zur Mitte", kurz: "Mikrofon", einheit: "mm", faktor: 1000, min: -K.yMax, max: K.yMax, schritt: K.yStep, stellen: 0, gruppe: "haupt", wenn: nur(2) },
  { id: "wand", art: "schalter", name: "Reflektor hinter dem Mikrofon", kurz: "Reflektor", an: "aufgestellt", aus: "entfernt", gruppe: "haupt", wenn: nur(1, 3) },
  { id: "ref", art: "schalter", name: "Sendersignal als zweite Kurve", kurz: "Sendersignal", an: "sichtbar", aus: "aus", gruppe: "haupt", wenn: nur(1) },
  { id: "s2", art: "schalter", name: "Zweiter Sender", an: "an", aus: "aus", gruppe: "haupt", wenn: nur(2) },
  { id: "nr", art: "regler", symbol: "k", name: "Zählwerk: Nummer des Minimums", kurz: "Zählwerk", min: 0, max: 30, schritt: 1, stellen: 0, gruppe: "haupt", wenn: nur(1, 3) },
  // Steuergröße der Level
  { id: "ablesen", art: "wahl", name: "Messwert", versteckt: true, gruppe: "zusatz", wenn: { id: "ablesen", in: [9] } },
];

const SP_K: SpaltenDef = { id: "k", symbol: "k", name: "Nummer des Minimums (Zählwerk)", einheit: "", faktor: 1, stellen: 0 };
const spX = (ablesen: boolean): SpaltenDef => ({
  id: "x", symbol: "x", name: "Ort auf der Schiene", einheit: "mm", faktor: 1000, stellen: 1,
  ...(ablesen ? { modus: "ablesen" as const, ablesart: "laenge" as const, ableseHinweis: "Lies die Marke am Maßstab ab (in mm, halbe Millimeter schätzen) und trag den Wert ein, bevor du weiterschiebst." } : {}),
});
const SPALTEN = [[SP_K, spX(false)], [SP_K, spX(true)]] as const;

const AUSW: AuswertungDef = {
  id: "x-k",
  titel: "$x$ gegen $k$",
  hinweis: "Ort $x$ des Minimums über seiner Nummer $k$. Die Steigung $s$ ist der Abstand zweier benachbarter Minima.",
  x: { symbol: "k", einheit: "", faktor: 1 },
  y: { symbol: "x", einheit: "mm", faktor: 1000 },
  modell: "linear",
  steigungEinheit: "mm",
  punkte: (zeilen) => zeilen.map((z) => [z.werte.k!, z.werte.x!] as [number, number]),
  ergebnis: (fit: Fit, zeilen: readonly Zeile[]) => {
    const s = Math.abs(fit.params[0]!);
    if (!zeilen.length || !(s > 1e-5)) return { fehler: "Die Orte ändern sich nicht mit der Nummer. Miss an verschiedenen Minima und zähle mit." };
    return { symbol: "c", name: "Ausbreitungsgeschwindigkeit", wert: 2 * s * zeilen[0]!.werte.f!, einheit: "m/s" };
  },
};

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",");

export const WELLEN: SimDef = {
  id: "stehendewellen",
  titel: "Wellen und stehende Wellen",
  kuerzel: "S12",
  regler: WELLEN_REGLER,
  spalten: [...SPALTEN[0]],
  spaltenFuer(zs) { return SPALTEN[normalisiere(zs).ablesen]!; },
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "oben", name: "von oben" }],
  auswertungen: [AUSW],
  start: START as unknown as SimZustand,
  sortiereNach: "k",
  zeit: {
    ds: () => 1e-4,
    tempo: (zs) => { const z = normalisiere(zs); return z.versuch === 0 && z.zeitlupe === 1 ? 0.02 : 1; },
    dauer: () => Infinity,
    schleife: () => false,
    neustartBei: ["versuch"],
  },
  messbar(zs) { const v = normalisiere(zs).versuch; return v === 1 || v === 3; },
  daten: {
    titel: "Daten der Geräte anzeigen",
    absaetze: [
      "Seil: $1{,}20\\,\\mathsf{m}$ lang zwischen Erreger und rechtem Ende.",
      "Ultraschallsender: $f = 40{,}0\\,\\mathsf{kHz}$. Oszilloskop: $0{,}5\\,\\mathsf{V}$ je Kästchen, $5\\,\\mathsf{µs}$ je Kästchen.",
      "Mikrowellensender: $f = 9{,}40\\,\\mathsf{GHz}$.",
    ],
  },
  normalisiere: (z) => normalisiere(z) as unknown as SimZustand,
  messen(zs) {
    const z = normalisiere(zs);
    if (z.versuch !== 1 && z.versuch !== 3) return { ok: false, grund: "Bei diesem Aufbau gibt es nichts in die Tabelle zu schreiben." };
    const x = z.versuch === 3 ? z.sm : z.s;
    return { ok: true, werte: { k: z.nr, x, f: z.versuch === 3 ? K.fMW : K.fUS }, ablesen: { x: { soll: x, tol: z.versuch === 3 ? 0.001 : 0.0006 } } };
  },
  aufbau: (zs) => `v${normalisiere(zs).versuch}`,
  doppelt(zs, tab) {
    const z = normalisiere(zs);
    return tab.zeilen.some((r) => r.werte.k === z.nr)
      ? "Unter dieser Nummer steht schon ein Wert in der Tabelle. Zähle mit dem Zählwerk weiter."
      : null;
  },
  kennzahlen(zs) {
    const z: WellenZustand = normalisiere(zs);
    const halbwellen = z.f / grundfrequenz(z.m);
    return { f: z.f, lambda: seilLambda(z), minusLambda: -seilLambda(z), halbwellen, minusHalbwellen: -halbwellen, baeuche: baeuche(z), s: z.s, y: z.y, wand: z.wand, ende: z.ende, s2: z.s2 };
  },
  erklaerung: {
    titel: "Die Teile des Versuchs",
    absaetze: [
      "Seil: Links rüttelt ein Motor (der Erreger) das Seil auf und ab. Ein Gewicht über der Rolle spannt es. Rechts ist es fest oder läuft in einen Dämpfer, der die Welle schluckt.",
      "Schiene: Ein Sender schickt eine Welle zum Mikrofon oder Empfänger. Dahinter kann ein Reflektor stehen. Den Ort liest du am Maßstab ab.",
      "Oszilloskop: Es zeichnet die Spannung des Mikrofons über der Zeit. Die Höhe der Kurve ist die Amplitude.",
    ],
  },
  status(zs) {
    const z = normalisiere(zs);
    if (z.versuch === 0) return `Seil: ${de(z.f, 1)} Hz, Gewicht ${de(z.m * 1000, 0)} g, rechts ${z.ende === 1 ? "Dämpfer" : "festes Ende"}.`;
    if (z.versuch === 1) return `Ultraschall: Reflektor ${z.wand ? "aufgestellt" : "entfernt"}. Oszilloskop je Kästchen: waagerecht 5 µs, senkrecht 0,5 V.`;
    if (z.versuch === 2) return `Zwei Sender: ${z.s2 ? "beide an" : "einer an"}, Mikrofon bei y = ${de(z.y * 1000, 0)} mm.`;
    return `Mikrowellen: Reflektor ${z.wand ? "aufgestellt" : "entfernt"}.`;
  },
};
