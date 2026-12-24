// Beschreibung des Fadenstrahlrohrs für den Baukasten: Regler, Messspalten, Auswertungen, Statuszeile, Kennzahlen für Kurs-Ziele.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, ReglerDef, SimDef, SimZustand, SpaltenDef, Zeile } from "../kern/typen";
import { K, ableseToleranz, bahn, feldB, normalisiere, radiusAblesen, radiusExakt, radiusTheorie, START, type BahnErgebnis, type FadenZustand } from "./physik";

export const FADEN_REGLER: ReglerDef[] = [
  { id: "heizung", art: "schalter", name: "Heizung der Glühkathode", kurz: "Heizung", an: "an", aus: "aus", gruppe: "haupt" },
  { id: "U", art: "regler", symbol: "U_B", name: "Beschleunigungsspannung (Anodenspannung)", kurz: "Beschleunigung", einheit: "V", min: 0, max: K.uMax, schritt: 1, stellen: 0, gruppe: "haupt" },
  { id: "I", art: "regler", symbol: "I", name: "Spulenstrom", einheit: "A", min: 0, max: K.iMax, schritt: 0.01, stellen: 2, gruppe: "haupt" },
  { id: "umgepolt", art: "schalter", name: "Polwender der Spulen", an: "umgepolt", aus: "normal", gruppe: "haupt" },
  { id: "winkel", art: "regler", symbol: "α", name: "Winkel zwischen Geschwindigkeit und Magnetfeld", kurz: "Winkel", einheit: "°", min: 0, max: 90, schritt: 1, stellen: 0, gruppe: "haupt" },
  { id: "erdfeld", art: "schalter", name: "Erdmagnetfeld wirkt mit", kurz: "Erdmagnetfeld", an: "an", aus: "aus", gruppe: "fehler" },
  { id: "restgas", art: "schalter", name: "Restgas bremst die Elektronen (stark übertrieben dargestellt)", kurz: "Restgas bremst", an: "an", aus: "aus", gruppe: "fehler" },
  { id: "ablesefehler", art: "schalter", name: "Ablesefehler von 1 mm", kurz: "Ablesefehler", an: "an", aus: "aus", gruppe: "fehler" },
  // Wie der Radius in die Tabelle kommt: Das Level legt es fest und sperrt es. Der Regler erscheint nur dort, wo das Kind abliest (Wert 1 oder 2).
  {
    id: "ablesen", art: "wahl", name: "Messwert", gruppe: "zusatz", versteckt: true, wenn: { id: "ablesen", in: [1, 2] },
    optionen: [{ wert: 0, name: "wird eingetragen" }, { wert: 1, name: "ablesen mit Hilfslinie" }, { wert: 2, name: "ablesen" }],
  },
];

export const FADEN_SPALTEN: SpaltenDef[] = [
  { id: "U", symbol: "U_B", name: "Beschleunigungsspannung (Anodenspannung)", einheit: "V", faktor: 1, stellen: 0 },
  { id: "I", symbol: "I", name: "Spulenstrom", einheit: "A", faktor: 1, stellen: 2 },
  { id: "B", symbol: "B", name: "Magnetfeld am Strahl (aus I berechnet)", einheit: "mT", faktor: 1000, stellen: 3 },
  { id: "r", symbol: "r", name: "Radius der Bahn", einheit: "cm", faktor: 100, stellen: 1, ablesart: "radius" },
];

/** Spalten, wenn das Level das Ablesen verlangt (Zustand `ablesen` > 0): Der Radius kommt vom Kind, nicht aus „Messwert übernehmen“. Die Skala hat 1 mm Teilung, ein halber Durchmesser hat 2 Nachkommastellen in cm: Die Tabelle zeigt genau, was das Kind eingetragen hat. */
const mitAblesen = (spalten: readonly SpaltenDef[]): SpaltenDef[] => spalten.map((s) => (s.id === "r" ? { ...s, stellen: 2, modus: "ablesen" as const, ablesart: "radius" as const, ableseHinweis: "Lies den Durchmesser d an der Skala ab, rechne r = d : 2 und trag r ein." } : s));
const ableseSpaltenCache = new WeakMap<readonly SpaltenDef[], SpaltenDef[]>();

const mittel = (zs: readonly number[]) => zs.reduce((s, v) => s + v, 0) / zs.length;
const streut = (zs: readonly number[], anteil: number) => Math.max(...zs) - Math.min(...zs) > anteil * Math.abs(mittel(zs));
const zahlenAus = (zeilen: readonly Zeile[], id: string) => zeilen.map((z) => z.werte[id]!);

/** e/m aus r² gegen U_B bei festem B: r² = 2·U_B / ((e/m)·B²), Steigung a = 2 / ((e/m)·B²) */
const AUSW_R2_U: AuswertungDef = {
  id: "r2-U",
  titel: "$r^{2}$ gegen $U_{B}$",
  hinweis: "Bei festem Strom liegen die Punkte auf einer Ursprungsgeraden, wenn $r^{2} \\sim U_B$ gilt. Willst du mit der Steigung weiterrechnen, rechne in Grundeinheiten um: $1\\,\\mathsf{cm^{2}} = 0{,}0001\\,\\mathsf{m^{2}}$.",
  x: { symbol: "U_B", einheit: "V", faktor: 1 },
  y: { symbol: "r²", tex: "r^{2}", einheit: "cm²", faktor: 1e4 },
  modell: "proportional",
  konstant: ["I"],
  punkte: (zeilen) => zeilen.map((z) => [z.werte.U!, z.werte.r! ** 2] as [number, number]),
  ergebnis: (fit: Fit, zeilen) => {
    const Bs = zahlenAus(zeilen, "B");
    if (streut(Bs, 0.03)) return { fehler: "Für diese Auswertung muss der Spulenstrom bei allen Messungen gleich sein." };
    const B = mittel(Bs);
    const a = fit.params[0]!;
    if (!(a > 0)) return { fehler: "Die Steigung ist nicht positiv." };
    return { symbol: "e/m", name: "spezifische Ladung des Elektrons", wert: 2 / (a * B * B), einheit: "C/kg" };
  },
};

/** e/m aus 1/r gegen B bei festem U_B: 1/r = B · √(e/m) / √(2·U_B), Steigung s, e/m = 2·U_B·s² */
const AUSW_1R_B: AuswertungDef = {
  id: "1r-B",
  titel: "$\\frac{1}{r}$ gegen $B$",
  hinweis: "Bei fester Spannung gilt $\\frac{1}{r} = \\sqrt{\\frac{e}{2 \\cdot m \\cdot U_B}} \\cdot B$. Aus der Steigung $s$ folgt $\\frac{e}{m} = 2 \\cdot U_B \\cdot s^{2}$. Rechne $s$ vorher um, denn $B$ steht in $\\mathsf{mT}$ und $1\\,\\mathsf{mT} = 0{,}001\\,\\mathsf{T}$. Zum Beispiel gilt $5\\,\\frac{1}{\\mathsf{m \\cdot mT}} = 5000\\,\\frac{1}{\\mathsf{m \\cdot T}}$.",
  x: { symbol: "B", einheit: "mT", faktor: 1000 },
  y: { symbol: "1/r", tex: "\\frac{1}{r}", einheit: "1/m", faktor: 1 },
  modell: "proportional",
  konstant: ["U"],
  punkte: (zeilen) => zeilen.map((z) => [z.werte.B!, 1 / z.werte.r!] as [number, number]),
  ergebnis: (fit: Fit, zeilen) => {
    const Us = zahlenAus(zeilen, "U");
    if (streut(Us, 0.03)) return { fehler: "Für diese Auswertung muss die Spannung bei allen Messungen gleich sein." };
    const s = fit.params[0]!;
    if (!(s > 0)) return { fehler: "Die Steigung ist nicht positiv." };
    return { symbol: "e/m", name: "spezifische Ladung des Elektrons", wert: 2 * mittel(Us) * s * s, einheit: "C/kg" };
  },
};

/** Masse des Elektrons aus r² gegen U_B bei festem B: e/m = 2 / (a·B²), m = e / (e/m) mit der Elementarladung e (eA) */
const AUSW_MASSE: AuswertungDef = {
  id: "masse",
  titel: "Masse $m$ aus $r^{2}$ gegen $U_{B}$",
  hinweis: "Die Steigung der Ursprungsgeraden von $r^{2}$ gegen $U_B$ liefert $\\frac{e}{m}$. Mit der Elementarladung $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$ folgt daraus die Masse $m$.",
  x: AUSW_R2_U.x,
  y: AUSW_R2_U.y,
  modell: "proportional",
  konstant: ["I"],
  punkte: AUSW_R2_U.punkte,
  ergebnis: (fit: Fit, zeilen) => {
    const em = AUSW_R2_U.ergebnis!(fit, zeilen);
    if ("fehler" in em) return em;
    return { symbol: "m", name: "Masse des Elektrons", wert: K.e / em.wert, einheit: "kg" };
  },
};

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",");

/** Satz zur Lage des Strahls für die Statuszeile (zeigt nie den Radius: Messen bleibt Aufgabe des Kindes) */
export function statusText(z: FadenZustand, b: BahnErgebnis): string {
  if (!z.heizung) return "Die Heizung ist aus: Es treten keine Elektronen aus.";
  if (z.U <= 0) return "Ohne Beschleunigungsspannung werden die Elektronen nicht beschleunigt.";
  if (!b.sichtbar) return `Bei ${de(z.U, 0)} V sind die Elektronen zu langsam, um das Restgas zum Leuchten zu bringen.`;
  if (b.typ === "gerade") {
    if (Math.abs(b.B) < 1e-9) return "Ohne Magnetfeld läuft der Strahl geradeaus bis zum Glas.";
    return "Der Strahl läuft geradeaus: Es wirkt keine Kraft auf ihn. Im Seitenblick siehst du die Gerade.";
  }
  const unten = b.B < 0;
  const vorn = unten ? "Das Magnetfeld zeigt in die andere Richtung: Die Kraft zeigt nach unten. " : "";
  if (b.typ === "spirale") return vorn + (b.ende === "glas" ? "Der Strahl verliert Energie und läuft nach innen. Hier trifft er vorher das Glas." : "Der Strahl verliert durch Stöße mit dem Restgas Energie: Die Bahn ist eine Spirale nach innen (in Wirklichkeit viel schwächer, hier stark übertrieben).");
  if (b.typ === "schraube") return vorn + (b.ende === "glas" ? "Der Strahl läuft auf einer Schraubenbahn und trifft das Glas." : "Der Strahl läuft auf einer Schraubenbahn.");
  if (b.ende === "glas") return vorn + (unten ? "Der Strahl biegt nach unten ab und trifft das Glas." : "Der Radius ist zu groß: Der Strahl trifft das Glas.");
  if (b.ende === "kanone" && !b.geschlossen) return vorn + "Der Kreis ist zu klein, um ihn zu messen: Der Strahl läuft in die Kanone zurück.";
  if (unten) return vorn + "Der Strahl läuft auf einem Kreis unterhalb der Kanone. Zum Messen musst du ihn nach oben lenken.";
  return "Der Strahl läuft auf einem Kreis. Das Feld lenkt die Elektronen nach oben ab.";
}

export const FADENSTRAHL: SimDef = {
  id: "fadenstrahlrohr",
  titel: "Fadenstrahlrohr",
  kuerzel: "S1",
  regler: FADEN_REGLER,
  spalten: FADEN_SPALTEN,
  /** Wo das Level das Ablesen verlangt, ist r eine Ablese-Spalte. Ohne Ablesen (Standard, Aufgaben der Aufgabenwelt) bleibt alles wie bisher. */
  spaltenFuer(this: SimDef, zs) {
    if (normalisiere(zs).ablesen === 0) return this.spalten;
    let a = ableseSpaltenCache.get(this.spalten);
    if (!a) { a = mitAblesen(this.spalten); ableseSpaltenCache.set(this.spalten, a); }
    return a;
  },
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "messblick", name: "Messblick" }, { id: "seite", name: "Seitenblick" }],
  auswertungen: [AUSW_R2_U, AUSW_1R_B, AUSW_MASSE],
  start: START,
  daten: {
    titel: "Spulendaten anzeigen",
    absaetze: [
      "Zwei gleiche Spulen mit je $N = 130$ Windungen und dem Radius $R = 15{,}0\\,\\mathsf{cm}$. Ihr Abstand ist gleich ihrem Radius (Helmholtz-Anordnung), dazwischen ist das Magnetfeld fast überall gleich stark.",
      "In der Mitte gilt: $B = \\left(\\frac{4}{5}\\right)^{\\frac{3}{2}} \\cdot \\frac{\\mu_{0} \\cdot N \\cdot I}{R}$ mit $\\mu_{0} = 4\\pi \\cdot 10^{-7}\\,\\mathsf{\\frac{V \\cdot s}{A \\cdot m}}$.",
    ],
  },
  normalisiere: (z) => normalisiere(z) as SimZustand,
  messen(zs) {
    const z = normalisiere(zs);
    const b = bahn(z);
    if (!z.heizung) return { ok: false, grund: "Die Heizung ist aus." };
    if (!b.sichtbar) return { ok: false, grund: "Der Strahl ist nicht zu sehen." };
    const r = radiusAblesen(z, b);
    if (r === null) return { ok: false, grund: b.typ === "schraube" ? "Es gibt keinen Kreis zum Ablesen. Stelle α auf 90°." : b.typ === "spirale" ? "Es gibt keinen Kreis zum Ablesen. Schalte das Restgas aus." : b.typ !== "kreis" ? "Es gibt keinen Kreis zum Ablesen." : b.B <= 0 ? "Der Strahl biegt nach unten ab." : b.ende === "glas" ? "Der Strahl trifft das Glas." : "Der Kreis schließt sich nicht." };
    // Sollwert für die Ablesung: der wahre Radius (nicht auf mm gerundet); gilt nur, wenn das Level das Ablesen verlangt
    const exakt = radiusExakt(z, b);
    return { ok: true, werte: { U: z.U, I: z.I, B: Math.abs(feldB(z)), r }, ...(exakt === null ? {} : { ablesen: { r: { soll: exakt, tol: ableseToleranz(z) } } }) };
  },
  doppelt(zs, tab) {
    const z = normalisiere(zs);
    const gleich = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
    return tab.zeilen.some((x) => gleich(x.werte.U!, z.U) && gleich(x.werte.I!, z.I))
      ? "Diese Einstellung steht schon in der Tabelle. Ändere die Spannung oder den Strom, dann ist es eine neue Messung."
      : null;
  },
  kennzahlen(zs) {
    const z = normalisiere(zs);
    const b = bahn(z);
    const r = radiusAblesen({ ...z, ablesefehler: false }, b);
    return {
      // Einstellungen (für Kurs-Ziele „hast du verdoppelt?“)
      U: z.U, I: z.I, winkel: z.winkel,
      sichtbar: b.sichtbar, typ: b.typ, ende: b.ende, geschlossen: b.geschlossen,
      // Durchmesser des Kreises in m (nur bei geschlossenem Kreis), sonst 0
      d: r === null ? 0 : 2 * r,
      marke: b.marke === null ? -1 : K.marken[b.marke]! * 100,
      rTheorie: b.r === null ? 0 : radiusTheorie(z.U, b.B, z.winkel),
    };
  },
  // Nur die Teile des Geräts: Der Kasten steht in jedem Versuch offen und darf nichts vorwegnehmen, was dort erst beobachtet wird.
  erklaerung: {
    titel: "Die Teile des Fadenstrahlrohrs",
    absaetze: [
      "Im Glaskolben ist wenig Wasserstoffgas. Unten sitzt die Elektronenkanone mit der Kathode, ihrer Heizung und der Anode. Zwischen Kathode und Anode liegt die Beschleunigungsspannung $U_{B}$.",
      "Vor und hinter dem Kolben steht je eine Spule. Der Spulenstrom $I$ erzeugt ihr Magnetfeld, der Polwender kehrt die Stromrichtung um.",
      "Die Skala hinter dem Strahl beginnt an der Kanone bei null.",
    ],
  },
  status: (zs) => { const z = normalisiere(zs); return statusText(z, bahn(z)); },
};
