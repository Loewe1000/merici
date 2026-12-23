// Beschreibung des Zentralkraftgeräts für den Baukasten: Regler, Messspalten je Messblatt, Auswertungen (F-m, F-r, F-f²), Uhr.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, MessErgebnis, ReglerDef, SimDef, SpaltenDef, Zeile } from "../kern/typen";
import { SCHEIBE, START, bahngeschwindigkeit, frequenz, gemesseneDauer, kraft, masse, normalisiere, radius, sensorKraft, umlaufdauer, type KreisZustand } from "./physik";

const flagge = (id: string, name: string): ReglerDef => ({ id, art: "wahl", name, versteckt: true, optionen: [{ wert: 0, name: "aus" }, { wert: 1, name: "an" }] });

export const KREIS_REGLER: ReglerDef[] = [
  flagge("versuch", "Versuch"),
  { id: "r", art: "regler", symbol: "r", name: "Abstand des Wagens von der Achse", kurz: "Radius", einheit: "cm", faktor: 100, min: 0.1, max: 0.4, schritt: 0.05, stellen: 0, wenn: { id: "versuch", in: [0] } },
  { id: "m", art: "regler", symbol: "m", name: "Masse des Wagens", kurz: "Masse", einheit: "g", faktor: 1000, min: 0.05, max: 0.25, schritt: 0.05, stellen: 0, wenn: [{ id: "versuch", in: [0] }, { id: "unbek", in: [0] }] },
  { id: "U", art: "regler", symbol: "U", name: "Spannung am Motor", kurz: "Motor", einheit: "V", min: 2, max: 9, schritt: 0.1, stellen: 1, wenn: { id: "versuch", in: [0] } },
  { id: "schnitt", art: "schalter", name: "Faden durchtrennen", an: "durchtrennt", aus: "ganz", wenn: { id: "schere", in: [1] } },
  flagge("schere", "Schere"), flagge("pfeile", "Pfeile"), flagge("verdeckt", "Sensor abgedeckt"), flagge("unbek", "Unbekannte Masse"), flagge("blatt", "Messblatt"),
];

/** Versatz der Sollwerte beim Ablesen, weit unter jeder Anzeigestelle: daran erkennt `doppelt` offene Zeilen */
const OFFEN = 1e-9;

const SP: Record<string, SpaltenDef> = {
  m: { id: "m", symbol: "m", name: "Masse des Wagens", einheit: "g", faktor: 1000, stellen: 0 },
  r: { id: "r", symbol: "r", name: "Radius", einheit: "cm", faktor: 100, stellen: 0 },
  T: { id: "T", symbol: "T", name: "Umlaufdauer", einheit: "s", faktor: 1, stellen: 3 },
  f: { id: "f", symbol: "f", name: "Drehfrequenz", einheit: "Hz", faktor: 1, stellen: 2 },
  F: { id: "F", symbol: "F", name: "Kraft im Faden", einheit: "N", faktor: 1, stellen: 2 },
  Tab: { id: "T", symbol: "T", name: "Umlaufdauer", einheit: "s", faktor: 1, stellen: 3, modus: "ablesen", ablesart: "digital", ableseHinweis: "Lies Lichtschranke und Kraftsensor ab, solange noch alles so eingestellt ist wie beim Übernehmen." },
  Fab: { id: "F", symbol: "F", name: "Kraft im Faden", einheit: "N", faktor: 1, stellen: 2, modus: "ablesen", ablesart: "digital", ableseHinweis: "Lies am Kraftsensor die Kraft ab, in N." },
};
const BLAETTER: SpaltenDef[][] = [[SP.m!, SP.r!, SP.T!, SP.f!, SP.F!], [SP.r!, SP.Tab!, SP.Fab!]];

const frequenzVon = (z: Zeile) => (z.werte.T ? 1 / z.werte.T : z.werte.f!);
const pkt = (x: (z: Zeile) => number) => (zeilen: readonly Zeile[]) => zeilen.map((z) => [x(z), z.werte.F!] as [number, number]);
const mittel = (v: number[]) => v.reduce((s, x) => s + x, 0) / Math.max(1, v.length);
const gut = (s: number) => Number.isFinite(s) && s > 0;
const nachF = { y: { symbol: "F", einheit: "N", faktor: 1 }, modell: "proportional" as const };
const FEHLT = { fehler: "Die Steigung lässt sich nicht bestimmen. Miss mit verschiedenen Einstellungen." };

const auswertungen: AuswertungDef[] = [
  {
    id: "F-m",
    titel: "$F$ gegen $m$",
    hinweis: "Liegen die Punkte auf einer Ursprungsgeraden, ist $F$ proportional zu $m$.",
    x: { symbol: "m", einheit: "kg", faktor: 1 },
    ...nachF,
    steigungEinheit: "m/s²",
    konstant: ["r", "U"],
    punkte: pkt((z) => z.werte.m!),
    ergebnis: (fit: Fit) => (gut(fit.params[0]!) ? { symbol: "a", name: "Beschleunigung", wert: fit.params[0]!, einheit: "m/s²" } : FEHLT),
  },
  {
    id: "F-f",
    titel: "$F$ gegen $f$",
    hinweis: "Liegen die Punkte auf einer Geraden durch null?",
    x: { symbol: "f", einheit: "Hz", faktor: 1 },
    y: { symbol: "F", einheit: "N", faktor: 1 },
    modell: "punkte",
    konstant: ["r", "m"],
    punkte: pkt((z) => frequenzVon(z)),
  },
  {
    id: "F-f2",
    titel: "$F$ gegen $f^{2}$",
    hinweis: "Liegen die Punkte auf einer Ursprungsgeraden, ist $F$ proportional zum Quadrat der Drehfrequenz $f = \\frac{1}{T}$.",
    x: { symbol: "f^2", tex: "f^{2}", einheit: "1/s²", faktor: 1 },
    ...nachF,
    steigungEinheit: "N·s²",
    konstant: ["r", "m"],
    punkte: pkt((z) => frequenzVon(z) ** 2),
    ergebnis: (fit: Fit, zeilen) => {
      const r = zeilen[0]?.werte.r ?? 0;
      return gut(fit.params[0]!) && r > 0 ? { symbol: "m", name: "Masse", wert: fit.params[0]! / (4 * Math.PI ** 2 * r), einheit: "kg" } : FEHLT;
    },
  },
  {
    id: "F-r",
    titel: "$F$ gegen $r$",
    hinweis: "Liegen die Punkte auf einer Ursprungsgeraden, ist $F$ bei gleicher Drehfrequenz proportional zum Radius.",
    x: { symbol: "r", einheit: "m", faktor: 1 },
    ...nachF,
    steigungEinheit: "N/m",
    konstant: ["U", "m"],
    punkte: pkt((z) => z.werte.r!),
    ergebnis: (fit: Fit, zeilen) => {
      const f = mittel(zeilen.map(frequenzVon));
      return gut(fit.params[0]!) && gut(f) ? { symbol: "m", name: "Masse", wert: fit.params[0]! / (4 * Math.PI ** 2 * f * f), einheit: "kg" } : FEHLT;
    },
  },
];

const de = (v: number, s: number) => v.toFixed(s).replace(".", ",");
export function statusText(z: KreisZustand): string {
  if (z.versuch === 1) return z.schnitt ? "Der Faden wird durchtrennt, sobald die Scheibe ganz oben ist. Zeitlupe, vierfach verlangsamt." : "Die Scheibe kreist am Faden auf dem Luftkissentisch. Zeitlupe, vierfach verlangsamt.";
  return `Der Motor dreht die Schiene. Der Wagen ist ${de(z.r * 100, 0)} cm von der Achse entfernt, ein Faden hält ihn am Kraftsensor.`;
}

export const KREIS: SimDef = {
  id: "kreis",
  titel: "Zentralkraftgerät",
  kuerzel: "S23",
  regler: KREIS_REGLER,
  spalten: [SP.m!, SP.r!, SP.T!, SP.f!, SP.F!],
  spaltenFuer: (z) => BLAETTER[normalisiere(z).blatt]!,
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "oben", name: "Von oben" }],
  auswertungen,
  start: { ...START },
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Eine Schiene dreht sich auf der Motorachse. Auf ihr rollt ein leichter Wagen, ein Faden führt von ihm zum Kraftsensor in der Achse.",
      "Der Wagen wiegt leer $50\\,\\mathsf{g}$, mit Scheiben bis $250\\,\\mathsf{g}$. Den Radius $r$ liest du am Maßband bis zur Mitte des Wagens ab.",
      "Eine Fahne am Ende der Schiene läuft bei jedem Umlauf einmal durch die Lichtschranke. Daraus zeigt sie die Umlaufdauer $T$. Der Kraftsensor misst bis $10\\,\\mathsf{N}$.",
      "Ein Netzgerät versorgt den Motor. Das Gegengewicht auf der anderen Seite der Schiene sorgt dafür, dass sie ruhig läuft.",
    ],
  },
  zeit: {
    ds: () => 0.005,
    tempo: (z) => (normalisiere(z).versuch === 1 ? 0.25 : 1),
    dauer: (zs) => { const z = normalisiere(zs); return z.versuch === 1 && z.schnitt ? SCHEIBE.schnitt + SCHEIBE.flug : Infinity; },
    schleife: () => false,
    neustartBei: ["versuch", "schnitt"],
  },
  normalisiere: (z) => ({ ...normalisiere(z) }),
  aufbau: (zs) => { const z = normalisiere(zs); return `${z.blatt}|${z.unbek}`; },
  doppelt(_z, tab, m) {
    // Eine offene Ablesung trägt noch den Sollwert (um OFFEN versetzt, so tippt ihn niemand ein). Die Anzeigen gelten nur für die jetzige Einstellung.
    if (tab.zeilen.some((r) => r.ablesen && Object.entries(r.ablesen).some(([id, a]) => r.werte[id] === a.soll))) return "Trag zuerst Umlaufdauer und Kraft in die offene Zeile ein, bevor du den nächsten Messwert übernimmst.";
    const jetzt = normalisiere(_z);
    return tab.zeilen.some((r) => (r.einstellung ? r.einstellung.U === jetzt.U && r.einstellung.r === jetzt.r && r.einstellung.m === jetzt.m : r.werte.r === m.r && r.werte.T === m.T && r.werte.m === m.m))
      ? "Diese Einstellung steht schon in der Tabelle. Ändere etwas und miss neu." : null;
  },
  messen(zs): MessErgebnis {
    const z = normalisiere(zs);
    if (z.versuch === 1) return { ok: false, grund: "Am Luftkissentisch gibt es keinen Kraftsensor." };
    if (z.verdeckt) return { ok: false, grund: "Der Kraftsensor ist abgedeckt." };
    const F = sensorKraft(z);
    if (F === null) return { ok: false, grund: "Der Kraftsensor ist überlastet: mehr als 10 N. Dreh langsamer oder verkleinere den Radius." };
    const T = gemesseneDauer(z);
    const werte: Record<string, number> = { r: z.r, T, F };
    if (!z.blatt) Object.assign(werte, { m: masse(z), f: Number((1 / T).toFixed(3)) });
    return { ok: true, werte, ...(z.blatt ? { ablesen: { T: { soll: T + OFFEN, tol: 0.0015 }, F: { soll: F + OFFEN, tol: 0.006 } } } : {}) };
  },
  kennzahlen: (zs) => {
    const z = normalisiere(zs);
    return { r: radius(z), m: masse(z), f: frequenz(z), T: umlaufdauer(z), v: bahngeschwindigkeit(z), F: kraft(z), schnitt: z.schnitt };
  },
  status: (zs) => statusText(normalisiere(zs)),
};
