// Beschreibung von Wien-Filter (Ablenkröhre) und Massenspektrometer für den Baukasten.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, MessErgebnis, ReglerDef, SimDef, SimZustand, SpaltenDef, Zeile } from "../kern/typen";
import { K, START, U_ATOM, hauptPeak, normalisiere, peaks, spulenB, spuren, type WienZustand } from "./physik";

const ROEHRE = { id: "versuch", in: [0] }, SPEKTRO = { id: "versuch", in: [1] };

const REGLER: ReglerDef[] = [
  { id: "versuch", art: "wahl", name: "Versuch", gruppe: "zusatz", optionen: [{ wert: 0, name: "Ablenkröhre" }, { wert: 1, name: "Massenspektrometer" }] },
  { id: "UK", art: "regler", symbol: "U_K", name: "Spannung am Kondensator", kurz: "Kondensator", einheit: "V", min: 0, max: 5000, schritt: 10, stellen: 0, gruppe: "haupt", wenn: ROEHRE },
  { id: "I", art: "regler", symbol: "I", name: "Spulenstrom", einheit: "A", min: 0, max: 1, schritt: 0.01, stellen: 2, gruppe: "haupt", wenn: ROEHRE },
  { id: "UB", art: "regler", symbol: "U_B", name: "Beschleunigungsspannung der Elektronen", kurz: "Beschleunigung", einheit: "V", min: 1000, max: 4000, schritt: 50, stellen: 0, gruppe: "haupt", wenn: [ROEHRE, { id: "quelle", in: [0] }], zahlVerbergen: (z) => z.geheim === 1 },
  { id: "quelle", art: "wahl", name: "Elektronenquelle", gruppe: "zusatz", wenn: ROEHRE, optionen: [{ wert: 0, name: "Glühkathode" }, { wert: 1, name: "drei Geschwindigkeiten" }] },
  { id: "blende", art: "schalter", name: "Lochblende hinter den Feldern", kurz: "Lochblende", an: "eingesetzt", aus: "entfernt", gruppe: "zusatz", wenn: ROEHRE },
  { id: "geheim", art: "wahl", name: "Beschriftung der Spannungsquelle", gruppe: "zusatz", versteckt: true, optionen: [{ wert: 0, name: "lesbar" }, { wert: 1, name: "verdeckt" }] },
  { id: "U2", art: "regler", symbol: "U_K", name: "Spannung am Filterkondensator", kurz: "Kondensator", einheit: "V", min: 100, max: 1000, schritt: 10, stellen: 0, gruppe: "haupt", wenn: SPEKTRO },
  { id: "Bm", art: "regler", symbol: "B", name: "Magnetfeld (Filter und Kammer)", kurz: "Magnetfeld", einheit: "mT", min: 200, max: 500, schritt: 5, stellen: 0, gruppe: "haupt", wenn: SPEKTRO },
  { id: "probe", art: "wahl", name: "Probe in der Ionenquelle", kurz: "Probe", gruppe: "zusatz", wenn: SPEKTRO, optionen: [{ wert: 0, name: "Neon" }, { wert: 1, name: "unbekannte Probe" }] },
];

const SPALTEN_ROEHRE: SpaltenDef[] = [
  { id: "UK", symbol: "U_K", name: "Spannung am Kondensator", einheit: "V", faktor: 1, stellen: 0 },
  { id: "I", symbol: "I", name: "Spulenstrom", einheit: "A", faktor: 1, stellen: 2 },
  { id: "B", symbol: "B", name: "Magnetfeld (aus I berechnet)", einheit: "mT", faktor: 1000, stellen: 3 },
];
const SPALTEN_SPEKTRO: SpaltenDef[] = [
  { id: "U2", symbol: "U_K", name: "Spannung am Filterkondensator", einheit: "V", faktor: 1, stellen: 0 },
  { id: "Bm", symbol: "B", name: "Magnetfeld", einheit: "mT", faktor: 1, stellen: 0 },
  { id: "x", symbol: "x", name: "Lage des höchsten Peaks, gemessen vom Spalt", einheit: "cm", faktor: 100, stellen: 1, modus: "ablesen", ablesart: "laenge", ableseHinweis: "Lies in der Lupe ab, bei welchem Wert x die Spitze des höchsten Peaks liegt, und trag ihn ein." },
];

const mittel = (zs: readonly number[]) => zs.reduce((s, v) => s + v, 0) / zs.length;
const streut = (zs: readonly number[]) => Math.max(...zs) - Math.min(...zs) > 0.01 * Math.abs(mittel(zs));

/** U_K gegen B bei geradem Strahl: U_K = v · d · B */
const AUSW_V: AuswertungDef = {
  id: "u-b",
  titel: "$U_{K}$ gegen $B$",
  hinweis: "Läuft der Strahl bei jeder Messung geradeaus, gilt $U_K = v \\cdot d \\cdot B$. Aus der Steigung $s$ folgt $v = \\frac{s}{d}$. Rechne die Steigung vorher in $\\mathsf{\\frac{V}{T}}$ um:\n$1\\,\\mathsf{\\frac{V}{mT}} = 1000\\,\\mathsf{\\frac{V}{T}}$\nDer Plattenabstand ist $d = 0{,}05\\,\\mathsf{m}$.",
  x: { symbol: "B", einheit: "mT", faktor: 1000 },
  y: { symbol: "U_K", tex: "U_{K}", einheit: "V", faktor: 1 },
  modell: "proportional",
  punkte: (zeilen) => zeilen.map((z) => [z.werte.B!, z.werte.UK!] as [number, number]),
  ergebnis: (fit: Fit) => {
    const s = fit.params[0]!;
    if (!(s > 0)) return { fehler: "Die Steigung ist nicht positiv." };
    return { symbol: "v", name: "Geschwindigkeit der Elektronen", wert: s / K.d, einheit: "m/s" };
  },
};

/** x gegen U_K bei festem B: x = 2 · m · U_K / (e · d · B²) */
const AUSW_M: AuswertungDef = {
  id: "x-u",
  titel: "$x$ gegen $U_{K}$",
  hinweis: "Bei festem Magnetfeld gilt $x = \\frac{2 \\cdot m}{e \\cdot d \\cdot B^{2}} \\cdot U_K$. Aus der Steigung $a$ folgt $m = \\frac{a \\cdot e \\cdot d \\cdot B^{2}}{2}$. Rechne vorher $a$ in $\\mathsf{\\frac{m}{V}}$ und $B$ in $\\mathsf{T}$ um, zum Beispiel:\n$0{,}02\\,\\mathsf{\\frac{cm}{V}} = 0{,}0002\\,\\mathsf{\\frac{m}{V}}$",
  x: { symbol: "U_K", tex: "U_{K}", einheit: "V", faktor: 1 },
  y: { symbol: "x", einheit: "cm", faktor: 100 },
  modell: "proportional",
  konstant: ["Bm"],
  punkte: (zeilen) => zeilen.map((z) => [z.werte.U2!, z.werte.x!] as [number, number]),
  ergebnis: (fit: Fit, zeilen: readonly Zeile[]) => {
    const Bs = zeilen.map((z) => z.werte.Bm!);
    if (streut(Bs)) return { fehler: "Für diese Auswertung muss das Magnetfeld bei allen Messungen gleich sein." };
    const B = mittel(Bs) / 1000, a = fit.params[0]!;
    if (!(a > 0)) return { fehler: "Die Steigung ist nicht positiv." };
    return { symbol: "m", name: "Masse eines Ions", wert: (a * K.e * K.d2 * B * B) / 2, einheit: "kg", anzeige: { einheit: "u", faktor: 1 / U_ATOM } };
  },
};

const SORTEN = ["blaue", "grüne", "rote"];

function status(z: WienZustand): string {
  if (z.versuch === 1) return hauptPeak(z) ? "Ionen treffen den Detektor." : "Der höchste Peak liegt außerhalb des Detektors.";
  const s = spuren(z);
  if (z.quelle === 1) {
    const durch = s.flatMap((x, i) => (x.ende === "schirm" ? [`die ${SORTEN[i]!}`] : []));
    if (!durch.length) return "Keine Elektronensorte erreicht das Schirmende.";
    return durch.length === 1 ? `Am Schirmende kommt nur ${durch[0]!} Sorte an.` : `Am Schirmende kommen ${durch.length} Sorten an.`;
  }
  const e = s[0]!;
  const oben = e.punkte[e.punkte.length - 2]! > 0;
  if (e.ende === "platte") return `Der Strahl trifft die ${oben ? "obere" : "untere"} Platte.`;
  if (e.ende === "blende") return "Der Strahl bleibt an der Blende hängen.";
  if (e.ende === "vorbei") return `Der Strahl geht ${oben ? "oben" : "unten"} am Schirm vorbei.`;
  if (e.y !== null && Math.abs(e.y) > 0.002) return `Der Fleck liegt ${e.y > 0 ? "über" : "unter"} der Null.`;
  return "Der Strahl erreicht das Schirmende.";
}

export const WIENFILTER: SimDef = {
  id: "wienfilter",
  titel: "Wien-Filter und Massenspektrometer",
  kuerzel: "S8",
  regler: REGLER,
  spalten: SPALTEN_ROEHRE,
  spaltenFuer: (z) => (normalisiere(z).versuch === 1 ? SPALTEN_SPEKTRO : SPALTEN_ROEHRE),
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "vorn", name: "Messblick" }],
  auswertungen: [AUSW_V, AUSW_M],
  auswertungGilt: (id, z) => (id === "x-u") === (normalisiere(z).versuch === 1),
  aufbau: (z) => { const w = normalisiere(z); return w.versuch === 1 ? `spektro-${w.probe}` : "roehre"; },
  start: START,
  normalisiere: (z) => normalisiere(z) as SimZustand,
  messen(zs): MessErgebnis {
    const z = normalisiere(zs);
    if (z.versuch === 1) {
      const p = hauptPeak(z);
      if (!p) return { ok: false, grund: "Der höchste Peak liegt nicht auf dem Detektor." };
      return { ok: true, werte: { U2: z.U2, Bm: z.Bm, x: p.x }, ablesen: { x: { soll: p.x, tol: 0.0025 } } };
    }
    if (z.quelle === 1) return { ok: false, grund: "Miss mit der Glühkathode: Alle Elektronen sollen gleich schnell sein." };
    const s = spuren(z)[0]!;
    if (s.ende !== "schirm") return { ok: false, grund: "Am Schirmende kommt kein Strahl an." };
    if (Math.abs(s.y!) > 0.001) return { ok: false, grund: `Der Fleck liegt noch ${s.y! > 0 ? "über" : "unter"} der Null. Gleiche erst mit der Spannung am Kondensator ab.` };
    return { ok: true, werte: { UK: z.UK, I: z.I, B: spulenB(z.I) } };
  },
  doppelt(zs, tab) {
    const z = normalisiere(zs);
    const gleich = z.versuch === 1
      ? tab.zeilen.some((x) => x.werte.U2 === z.U2 && x.werte.Bm === z.Bm)
      : tab.zeilen.some((x) => x.werte.UK === z.UK && x.werte.I === z.I);
    return gleich ? "Diese Einstellung steht schon in der Tabelle." : null;
  },
  kennzahlen(zs) {
    const z = normalisiere(zs);
    const s = spuren(z);
    const durch = s.filter((x) => x.ende === "schirm");
    const ps = z.versuch === 1 ? peaks(z) : [];
    const leicht = ps[0], schwer = ps[2];
    return {
      versuch: z.versuch, UK: z.UK, I: z.I, UB: z.UB, U2: z.U2, Bm: z.Bm,
      // Ablenkung am Schirmende in mm (999: kein Strahl am Ende), nur bei einer Geschwindigkeit
      yMm: s.length === 1 && s[0]!.y !== null ? s[0]!.y * 1000 : 999,
      // Geschwindigkeit (in 10^7 m/s) der einzigen Sorte, die durchkommt, sonst 0
      durch: durch.length === 1 ? durch[0]!.v / 1e7 : 0,
      // Abstand zwischen dem leichtesten und dem schwersten Peak in cm (0: nicht beide auf dem Detektor)
      abstand: leicht?.sichtbar && schwer?.sichtbar ? (schwer.x - leicht.x) * 100 : 0,
    };
  },
  daten: { titel: "Gerätedaten", absaetze: [] },
  datenFuer: (zs) => normalisiere(zs).versuch === 1
    ? {
      titel: "Gerätedaten",
      absaetze: [
        "Filterkondensator: Plattenabstand $d = 1{,}00\\,\\mathsf{cm}$. Dasselbe Magnetfeld $B$ wirkt im Filter und in der Kammer. Die Ionen sind einfach positiv geladen: $q = e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$.",
        "Atomare Masseneinheit:\n$1\\,\\mathsf{u} = 1{,}661 \\cdot 10^{-27}\\,\\mathsf{kg}$",
        "Häufigste Isotope einiger Elemente (Masse in $\\mathsf{u}$, Anteil): Bor 11 (80 %), 10 (20 %). Neon 20 (90 %), 22 (9 %). Magnesium 24 (79 %), 25 (10 %), 26 (11 %). Silicium 28 (92 %), 29 (5 %), 30 (3 %). Chlor 35 (76 %), 37 (24 %).",
      ],
    }
    : {
      titel: "Gerätedaten",
      absaetze: [
        "Kondensator: Plattenabstand $d = 5{,}0\\,\\mathsf{cm}$, Länge $10\\,\\mathsf{cm}$. Ladung des Elektrons: $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$, Masse: $m = 9{,}11 \\cdot 10^{-31}\\,\\mathsf{kg}$.",
        "Zwei Spulen mit je $320$ Windungen und $6{,}8\\,\\mathsf{cm}$ Radius. Zwischen ihnen gilt:\n$B = 4{,}23\\,\\mathsf{\\frac{mT}{A}} \\cdot I$",
        "Vereinfachung im Modell: Beide Felder wirken nur zwischen den Platten und dort überall gleich stark.",
      ],
    },
  erklaerung: {
    titel: "Die Teile der Geräte",
    absaetze: [
      "Ablenkröhre: Links sitzt die Elektronenkanone. Die Elektronen streifen einen Leuchtschirm mit Zentimeterraster und zeigen so ihren Weg. Oben und unten liegen Kondensatorplatten (unten positiv), vorn und hinten je eine Spule.",
      "Massenspektrometer: In der Vakuumkammer liefert die Ionenquelle Ionen. Sie durchlaufen den Filter, dann die Kammer und treffen den Detektor.",
    ],
  },
  status: (zs) => status(normalisiere(zs)),
};
