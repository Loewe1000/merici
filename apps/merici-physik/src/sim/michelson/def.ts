// Beschreibung des Michelson-Interferometers für den Baukasten: Regler, Messspalten, Auswertungen, Status, Kennzahlen.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, MessErgebnis, ReglerDef, SimDef, SpaltenDef, Zeile } from "../kern/typen";
import { K, START, erwaermungK, linealMm, maximaZahl, normalisiere, schraubeMm } from "./physik";

const LICHT = { id: "versuch", in: [0, 2, 3] };

export const MI_REGLER: ReglerDef[] = [
  { id: "versuch", art: "wahl", name: "Versuch", gruppe: "haupt", optionen: [{ wert: 0, name: "Laser" }, { wert: 1, name: "Mikrowellen" }, { wert: 2, name: "Küvette" }, { wert: 3, name: "Metallstab" }] },
  { id: "laser", art: "wahl", name: "Lichtquelle", gruppe: "haupt", wenn: LICHT, optionen: [{ wert: 1, name: "Laser rot" }, { wert: 2, name: "Laser X (grün)" }] },
  { id: "x", art: "regler", name: "Mikrometerschraube (Trommelweg seit dem Start)", kurz: "Schraube", einheit: "µm", min: 0, max: K.xMax, schritt: 0.2, stellen: 1, gruppe: "haupt", wenn: { id: "versuch", in: [0] }, zahlVerbergen: (z) => z.ablesen === 1 },
  { id: "s", art: "regler", name: "Reflektorplatte verschieben", kurz: "Platte", einheit: "mm", min: 0, max: K.sMax, schritt: 0.5, stellen: 1, gruppe: "haupt", wenn: { id: "versuch", in: [1] }, zahlVerbergen: (z) => z.ablesen === 1 },
  { id: "p", art: "regler", name: "Druck in der Küvette", kurz: "Druck", einheit: "hPa", min: K.pMin, max: K.pAussen, schritt: 1, stellen: 0, gruppe: "haupt", wenn: { id: "versuch", in: [2] }, zahlVerbergen: (z) => z.ablesen === 1 },
  { id: "w", art: "regler", name: "Erwärmung des Stabs", min: 0, max: 100, schritt: 0.1, versteckt: true },
  { id: "strich", art: "regler", name: "Handzähler", min: 0, max: 999, schritt: 1, versteckt: true },
  { id: "ablesen", art: "wahl", name: "Messwert", gruppe: "zusatz", versteckt: true, optionen: [{ wert: 0, name: "wird eingetragen" }, { wert: 1, name: "ablesen" }] },
  { id: "lauf", art: "regler", name: "Messlauf", gruppe: "zusatz", versteckt: true, min: 0, max: 9999, schritt: 1 },
];

const N_SPALTE: SpaltenDef = { id: "N", symbol: "N", name: "Maxima laut Handzähler", einheit: "", faktor: 1, stellen: 0 };
const ABLESEN = { modus: "ablesen" as const, ablesart: "allgemein" as const };
const DT_SPALTE: SpaltenDef = { id: "dT", symbol: "Δϑ", tex: "\\Delta \\vartheta", name: "Erwärmung seit dem Start", einheit: "K", faktor: 1, stellen: 2 };
const SPALTEN: Record<number, SpaltenDef[]> = {
  0: [N_SPALTE, { id: "x", symbol: "w", name: "Mikrometerschraube", einheit: "mm", faktor: 1000, stellen: 3 }],
  1: [N_SPALTE, { id: "s", symbol: "s", name: "Platte am Maßband", einheit: "mm", faktor: 1000, stellen: 1 }],
  3: [N_SPALTE, DT_SPALTE],
  2: [N_SPALTE, { id: "dp", symbol: "Δp", tex: "\\Delta p", name: "abgepumpter Druck", einheit: "hPa", faktor: 0.01, stellen: 0 }],
};
const ABLESE_SPALTEN: Record<number, SpaltenDef[]> = {
  0: [N_SPALTE, { ...SPALTEN[0]![1]!, ...ABLESEN, ableseHinweis: "Lies Hülse plus Trommel ab (in mm, drei Stellen nach dem Komma), bevor du weiterdrehst." }],
  1: [N_SPALTE, { ...SPALTEN[1]![1]!, ...ABLESEN, ableseHinweis: "Lies am Maßband ab, wo die Platte steht (in mm), bevor du sie weiterschiebst." }],
  2: SPALTEN[2]!,
  3: [N_SPALTE, { ...DT_SPALTE, ...ABLESEN, ablesart: "digital" as const, ableseHinweis: "Lies das Thermometer ab (in K, zwei Stellen nach dem Komma), bevor du weiterheizt." }],
};

const gleich = (zeilen: readonly Zeile[], id: string) => zeilen.every((z) => Math.abs(z.werte[id]! - zeilen[0]!.werte[id]!) <= 1e-12);
const lambdaErgebnis = (wert: number, anzeige: { einheit: string; faktor: number }) => ({ symbol: "λ", name: "Wellenlänge", wert, einheit: "m", anzeige });
const ZAEHLEN = "Zähle zwischen den Messungen weitere Maxima. Mit nur einem Zählerstand gibt es keine Gerade.";

const auswertungen: AuswertungDef[] = [
  {
    id: "x-N",
    titel: "Schraube gegen Maxima",
    hinweis: "Aufgetragen ist über der Zahl der Maxima, wie weit die Schraube seit 5,000 mm vorgerückt ist (w). Die Steigung ist der Weg der Schraube von einem Maximum zum nächsten.",
    x: { symbol: "N", einheit: "", faktor: 1 },
    y: { symbol: "w", einheit: "mm", faktor: 1000 },
    steigungEinheit: "mm",
    modell: "linear",
    punkte: (zeilen) => zeilen.map((z) => [z.werte.N!, z.werte.x! - K.x0 / 1000] as [number, number]),
    ergebnis: (fit: Fit, zeilen) => (gleich(zeilen, "N") || !(fit.params[0]! > 0) ? { fehler: ZAEHLEN } : lambdaErgebnis((2 * fit.params[0]!) / K.hebel, { einheit: "nm", faktor: 1e9 })),
  },
  {
    id: "w-N",
    titel: "Maxima gegen Erwärmung",
    hinweis: "Aufgetragen ist die Zahl der Maxima über der Erwärmung des Stabs. Die Steigung sagt, wie viele Maxima zu jedem Kelvin gehören.",
    x: { symbol: "Δϑ", tex: "\\Delta \\vartheta", einheit: "K", faktor: 1 },
    y: { symbol: "N", einheit: "", faktor: 1 },
    steigungEinheit: "1/K",
    modell: "linear",
    punkte: (zeilen) => zeilen.map((z) => [z.werte.dT!, z.werte.N!] as [number, number]),
    // Längenänderung bis zur Endtemperatur: Maxima je Kelvin mal Erwärmung mal halbe Wellenlänge
    ergebnis: (fit: Fit, zeilen) => (gleich(zeilen, "dT") || !(fit.params[0]! > 0)
      ? { fehler: "Heize zwischen den Messungen weiter und zähle mit. Mit nur einer Temperatur gibt es keine Gerade." }
      : { symbol: "x", name: "Längenänderung bis zur Endtemperatur", wert: (fit.params[0]! * K.stabDT * K.lambda[1]!) / 2, einheit: "m", anzeige: { einheit: "µm", faktor: 1e6 } }),
  },
  {
    id: "s-N",
    titel: "Platte gegen Maxima",
    hinweis: "Trage die Stelle der Platte über der Nummer des Maximums auf. Die Steigung ist der Weg der Platte von einem Maximum zum nächsten.",
    x: { symbol: "N", einheit: "", faktor: 1 },
    y: { symbol: "s", einheit: "mm", faktor: 1000 },
    steigungEinheit: "mm",
    modell: "linear",
    punkte: (zeilen) => zeilen.map((z) => [z.werte.N!, z.werte.s!] as [number, number]),
    ergebnis: (fit: Fit, zeilen) => (gleich(zeilen, "N") || !(fit.params[0]! > 0) ? { fehler: ZAEHLEN } : lambdaErgebnis(2 * fit.params[0]!, { einheit: "cm", faktor: 100 })),
  },
  {
    id: "N-p",
    titel: "Maxima gegen Druck",
    hinweis: "Trage die Zahl der Maxima über dem abgepumpten Druck auf. Die Steigung sagt, wie viele Maxima zu jedem Hektopascal gehören.",
    x: { symbol: "Δp", tex: "\\Delta p", einheit: "hPa", faktor: 0.01 },
    y: { symbol: "N", einheit: "", faktor: 1 },
    steigungEinheit: "1/hPa",
    modell: "linear",
    punkte: (zeilen) => zeilen.map((z) => [z.werte.dp!, z.werte.N!] as [number, number]),
    ergebnis: (fit: Fit, zeilen) => (gleich(zeilen, "dp") || !(fit.params[0]! > 0)
      ? { fehler: "Pumpe zwischen den Messungen weiter ab und zähle mit. Mit nur einem Druck gibt es keine Gerade." }
      : { symbol: "n − 1", name: "Brechzahl der Luft minus 1", wert: (fit.params[0]! * K.pAussen * 100 * K.lambda[1]!) / (2 * K.kuevette), einheit: "" }),
  },
];

const PASSEND = ["x-N", "s-N", "N-p", "w-N"];

export const MICHELSON: SimDef = {
  id: "michelson",
  titel: "Michelson-Interferometer",
  kuerzel: "S13",
  regler: MI_REGLER,
  spalten: SPALTEN[0]!,
  spaltenFuer: (zs) => { const z = normalisiere(zs); return (z.ablesen === 1 ? ABLESE_SPALTEN : SPALTEN)[z.versuch]!; },
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "oben", name: "Von oben" }, { id: "schirm", name: "Zum Schirm" }],
  ansichtName: (zs, id) => (id === "schirm" && normalisiere(zs).versuch === 1 ? "Zum Empfänger" : undefined),
  auswertungen,
  auswertungGilt: (id, zs) => id === PASSEND[normalisiere(zs).versuch],
  start: START,
  normalisiere: (z) => ({ ...normalisiere(z) }),
  aufbau: (zs) => { const z = normalisiere(zs); return `v${z.versuch}l${z.laser}`; },
  messen(zs): MessErgebnis {
    const z = normalisiere(zs);
    const N = z.strich;
    if (z.versuch === 3) {
      const dT = erwaermungK(z), werte = { N, dT };
      return z.ablesen === 1 ? { ok: true, werte, ablesen: { dT: { soll: dT, tol: 0.006 } } } : { ok: true, werte };
    }
    if (z.versuch === 2) return { ok: true, werte: { N, dp: (K.pAussen - z.p) * 100 } };
    const id = z.versuch === 1 ? "s" : "x";
    const wert = (z.versuch === 1 ? linealMm(z) : schraubeMm(z)) / 1000;
    const werte = { N, [id]: wert };
    return z.ablesen === 1 ? { ok: true, werte, ablesen: { [id]: { soll: wert, tol: z.versuch === 1 ? 8e-4 : 2e-6 } } } : { ok: true, werte };
  },
  doppelt: (_zs, tab, m) => (tab.zeilen.some((r) => r.werte.N === m.N) ? "Mit diesem Zählerstand steht schon eine Zeile in der Tabelle. Zähle weiter." : null),
  kennzahlen: (zs) => {
    const z = normalisiere(zs);
    return { x: z.x, s: z.s, p: z.p, maxima: maximaZahl(z), maximaNegativ: -maximaZahl(z), strich: z.strich };
  },
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Mikrometerschraube: Eine Umdrehung der Trommel sind $0{,}5\\,\\mathsf{mm}$, ein Teilstrich ist $0{,}01\\,\\mathsf{mm}$. Ein Hebel überträgt die Bewegung im Verhältnis $1 : 10$ auf den Spiegel.",
      "Roter Laser (Helium-Neon): $\\lambda = 633\\,\\mathsf{nm}$. Die Küvette ist innen $5{,}0\\,\\mathsf{cm}$ lang.",
    ],
  },
  erklaerung: {
    titel: "Die Geräte",
    absaetze: [
      "Der **Strahlteiler** ist eine halbdurchlässige Platte: Er lässt die Hälfte des Lichts durch und spiegelt die andere Hälfte.",
      "Die **Linse** weitet das Licht auf, damit du auf dem Schirm mehr als einen kleinen Punkt siehst.",
      "Der **Handzähler** zählt, was du zählst: Drücke einmal bei jedem neuen Maximum.",
    ],
  },
  status: (zs) => {
    const z = normalisiere(zs);
    if (z.versuch === 1) return "Michelson-Aufbau mit Mikrowellen: Sender, Teilerplatte, zwei Metallplatten und Empfänger.";
    if (z.versuch === 3) return `Michelson-Interferometer mit rotem Laser. Spiegel 2 sitzt an einem Metallstab, ${z.w <= 0 ? "noch kalt" : z.w >= 100 ? "die Endtemperatur ist erreicht" : "er wird warm"}.`;
    const quelle = z.laser === 2 ? "grünem Laser X" : "rotem Laser";
    return z.versuch === 2 ? `Michelson-Interferometer mit ${quelle}, Küvette in Arm 1, Druck ${z.p} hPa.` : `Michelson-Interferometer mit ${quelle}. Spiegel 2 sitzt an der Mikrometerschraube.`;
  },
};
