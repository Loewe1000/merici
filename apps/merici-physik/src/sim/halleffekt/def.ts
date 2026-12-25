// Beschreibung des Hall-Versuchs für den Baukasten: Regler, Messspalten, Auswertungen, Statuszeile, Kennzahlen für Kurs-Ziele.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, ReglerDef, SimDef, SimZustand, SpaltenDef, Zeile } from "../kern/typen";
import { K, MATERIALIEN, START, anzeigeB, anzeigeU, aufloesungU, feld, material, normalisiere, querSpannung, strom } from "./physik";

export const HALL_REGLER: ReglerDef[] = [
  { id: "material", art: "wahl", name: "Plättchen", optionen: MATERIALIEN.slice(0, 3).map((m, i) => ({ wert: i, name: m.name })), gruppe: "haupt", wenn: { id: "material", in: [0, 1, 2] } },
  { id: "is", art: "regler", symbol: "I", name: "Strom durch das Plättchen", kurz: "Plättchenstrom", einheit: "mA", faktor: 1000, min: 0, max: K.isMax, schritt: 0.001, stellen: 0, gruppe: "haupt", wenn: { id: "material", in: [0, 1, 3] } },
  { id: "ic", art: "regler", symbol: "I", name: "Strom durch die Kupferfolie", kurz: "Folienstrom", einheit: "A", min: 0, max: K.icMax, schritt: 0.5, stellen: 1, gruppe: "haupt", wenn: { id: "material", in: [2] } },
  { id: "im", art: "regler", symbol: "I_M", name: "Spulenstrom des Elektromagneten", kurz: "Spulenstrom", einheit: "A", min: 0, max: K.spuleMax, schritt: 0.05, stellen: 2, gruppe: "haupt", wenn: { id: "quelle", in: [0] } },
  { id: "umgepolt", art: "schalter", name: "Polwender des Magneten", kurz: "Polwender", an: "umgepolt", aus: "normal", gruppe: "haupt", wenn: { id: "quelle", in: [0] } },
  { id: "abgleich", art: "regler", name: "Abgleich-Potentiometer an den Querkontakten (Teilstriche)", kurz: "Abgleich", min: -10, max: 10, schritt: 0.1, stellen: 1, gruppe: "haupt", wenn: { id: "fehl", in: [1] } },
  { id: "quelle", art: "wahl", name: "Magnet am Plättchen", optionen: [{ wert: 0, name: "Elektromagnet" }, { wert: 1, name: "unbekannter Magnet" }], gruppe: "haupt", wenn: { id: "fehl", in: [1] } },
  // Steuergrößen der Level
  { id: "fehl", art: "wahl", name: "Kontakte", versteckt: true, gruppe: "zusatz", wenn: { id: "fehl", in: [9] } },
  { id: "zeig", art: "wahl", name: "Ladungen zeigen", versteckt: true, gruppe: "zusatz", wenn: { id: "zeig", in: [9] } },
  { id: "ablesen", art: "wahl", name: "Messwert", versteckt: true, gruppe: "zusatz", wenn: { id: "ablesen", in: [9] } },
];

const SP_B: SpaltenDef = { id: "B", symbol: "B", name: "Flussdichte (Anzeige des Teslameters)", einheit: "mT", faktor: 1000, stellen: 0 };
const spaltenVon = (metall: boolean, ablesen: boolean, symbol = "U_H"): SpaltenDef[] => [
  metall ? { id: "I", symbol: "I", name: "Strom durch die Folie", einheit: "A", faktor: 1, stellen: 1 } : { id: "I", symbol: "I", name: "Strom durch das Plättchen", einheit: "mA", faktor: 1000, stellen: 0 },
  SP_B,
  {
    id: "U", symbol, name: "Spannung zwischen den Querkontakten", einheit: metall ? "µV" : "mV", faktor: metall ? 1e6 : 1000, stellen: 1,
    ...(ablesen ? { modus: "ablesen" as const, ablesart: "digital" as const, ableseHinweis: "Lies die Spannung am Spannungsmesser ab (mit Vorzeichen) und trag sie sofort ein, bevor du den nächsten Regler verstellst." } : {}),
  },
];
const SPALTEN = [spaltenVon(false, false), spaltenVon(false, true), spaltenVon(true, false), spaltenVon(true, true)] as const;
/** Mit versetzten Kontakten ist die gemessene Spannung U = U_H + U_0, nicht die Hallspannung allein */
const SPALTEN_FEHL = spaltenVon(false, true, "U");

const mittel = (zs: readonly number[]) => zs.reduce((s, v) => s + v, 0) / zs.length;
/** Dicke des Plättchens (m), mit der Zeile gespeichert (`messen`) */
const dicke = (zeilen: readonly Zeile[]) => zeilen[0]!.werte.d!;

/** U_H gegen B bei festem Strom: Die Steigung ist die Empfindlichkeit der Sonde */
const AUSW_UB: AuswertungDef = {
  id: "U-B",
  titel: "$U_{H}$ gegen $B$",
  hinweis: "Bei festem Strom $I$ durch das Plättchen. Die Steigung sagt, wie viel Spannung je Millitesla entsteht.",
  x: { symbol: "B", einheit: "mT", faktor: 1000 },
  y: { symbol: "U_H", tex: "U_{H}", einheit: "mV", faktor: 1000 },
  modell: "linear",
  konstant: ["I"],
  punkte: (zeilen) => zeilen.map((z) => [z.werte.B!, z.werte.U!] as [number, number]),
  ergebnis: (fit: Fit) => ({ symbol: "k", name: "Empfindlichkeit der Sonde", wert: fit.params[0]!, einheit: "V/T" }),
};

/** Kalibrieren: Aus der Eichgeraden U_H = k·B + U_0 und der Spannung im unbekannten Magneten folgt dessen Flussdichte */
const AUSW_EICH: AuswertungDef = {
  id: "eich",
  titel: "Eichgerade: $U$ gegen $B$",
  hinweis: "Die Gerade ist $U = k \\cdot B + U_0$ mit $U_0$ als Rest der Fehlspannung. Lies $U$ im unbekannten Magneten ab und rechne\n$B_x = \\frac{U - U_0}{k}$.",
  x: AUSW_UB.x,
  y: { symbol: "U", einheit: "mV", faktor: 1000 },
  modell: "linear",
  konstant: ["I", "abgleich"],
  punkte: AUSW_UB.punkte,
  ergebnis: (fit: Fit, zeilen) => {
    const [k, u0] = [fit.params[0]!, fit.params[1] ?? 0];
    if (!zeilen.length || !Number.isFinite(k) || Math.abs(k) < 1e-6) return { fehler: "Die Spannung hängt in deiner Reihe nicht vom Feld ab." };
    // ux: Spannung, die dieser Sensor im unbekannten Magneten zeigt (beim Messen mit der Zeile gespeichert)
    const bx = (zeilen[0]!.werte.ux! - u0) / k;
    return { symbol: "B_x", name: "Flussdichte des unbekannten Magneten", wert: bx, einheit: "T", anzeige: { einheit: "mT", faktor: 1000 } };
  },
};

const dichte = (wert: number) => ({ symbol: "n", name: "Ladungsträgerdichte", wert, einheit: "1/m³", anzeige: { einheit: "10²¹/m³", faktor: 1e-21 } });

/** n aus U_H gegen I bei festem B: U_H = B/(n·e·d) · I */
const AUSW_NI: AuswertungDef = {
  id: "n-I",
  titel: "$U_{H}$ gegen $I$",
  hinweis: "Bei festem Feld $B$. Aus $|U_H| = \\frac{B}{n \\cdot e \\cdot d} \\cdot I$ ist der Betrag der Steigung $s = \\frac{B}{n \\cdot e \\cdot d}$.",
  x: { symbol: "I", einheit: "mA", faktor: 1000 },
  y: { symbol: "U_H", tex: "U_{H}", einheit: "mV", faktor: 1000 },
  modell: "linear",
  konstant: ["B"],
  punkte: (zeilen) => zeilen.map((z) => [z.werte.I!, z.werte.U!] as [number, number]),
  ergebnis: (fit: Fit, zeilen) => {
    const B = Math.abs(mittel(zeilen.map((z) => z.werte.B!)));
    const s = Math.abs(fit.params[0]!);
    if (!(B > 0) || !(s > 0)) return { fehler: "Ohne Magnetfeld und ohne ansteigende Spannung lässt sich nichts berechnen." };
    return dichte(B / (s * K.e * dicke(zeilen)));
  },
};

/** n aus U_H gegen B bei festem I: U_H = I/(n·e·d) · B */
const AUSW_NB: AuswertungDef = {
  id: "n-B",
  titel: "$U_{H}$ gegen $B$ (Dichte)",
  hinweis: "Bei festem Strom $I$. Aus $|U_H| = \\frac{I}{n \\cdot e \\cdot d} \\cdot B$ ist der Betrag der Steigung $s = \\frac{I}{n \\cdot e \\cdot d}$.",
  x: AUSW_UB.x,
  y: AUSW_UB.y,
  modell: "linear",
  konstant: ["I"],
  punkte: AUSW_UB.punkte,
  ergebnis: (fit: Fit, zeilen) => {
    const I = mittel(zeilen.map((z) => z.werte.I!));
    const s = Math.abs(fit.params[0]!);
    if (!(I > 0) || !(s > 0)) return { fehler: "Ohne Strom und ohne ansteigende Spannung lässt sich nichts berechnen." };
    return dichte(I / (s * K.e * dicke(zeilen)));
  },
};

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",");

export const HALLEFFEKT: SimDef = {
  id: "halleffekt",
  titel: "Hall-Effekt",
  kuerzel: "S9",
  regler: HALL_REGLER,
  spalten: SPALTEN[0],
  spaltenFuer(zs) { const z = normalisiere(zs); if (z.fehl === 1) return SPALTEN_FEHL; return SPALTEN[(material(z).metall ? 2 : 0) + z.ablesen]!; },
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "nah", name: "Plättchen" }],
  auswertungen: [AUSW_UB, AUSW_EICH, AUSW_NI, AUSW_NB],
  start: START as unknown as SimZustand,
  daten: {
    titel: "Maße der Plättchen anzeigen",
    absaetze: [
      "Die Dicke $d$ liegt in Feldrichtung, die Breite $b$ zwischen den beiden Querkontakten.",
      "Germanium: $d = 1{,}00\\,\\mathsf{mm}$, $b = 10{,}0\\,\\mathsf{mm}$. Kupferfolie: $d = 25\\,\\mathsf{µm}$, $b = 18\\,\\mathsf{mm}$. Probe X: $d = 0{,}50\\,\\mathsf{mm}$, $b = 10\\,\\mathsf{mm}$.",
      "Elementarladung: $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$.",
    ],
  },
  normalisiere: (z) => normalisiere(z) as unknown as SimZustand,
  messen(zs) {
    const z = normalisiere(zs);
    const B = anzeigeB(z);
    if (B === null) return { ok: false, grund: "Die Flussdichte dieses Magneten kennst du nicht. Lies nur die Spannung ab und rechne mit deiner Eichgeraden." };
    if (strom(z) === 0) return { ok: false, grund: "Durch das Plättchen fließt kein Strom." };
    const res = aufloesungU(z);
    const u = anzeigeU(z);
    const ux = querSpannung({ ...z, quelle: 1, umgepolt: false });
    return { ok: true, werte: { I: strom(z), B, U: u, d: material(z).d, ux }, ablesen: { U: { soll: u, tol: 1.5 * res } } };
  },
  doppelt(zs, tab) {
    const z = normalisiere(zs);
    const B = anzeigeB(z);
    return tab.zeilen.some((x) => Math.abs(x.werte.I! - strom(z)) < 1e-9 && B !== null && Math.abs(x.werte.B! - B) < 1e-9)
      ? "Diese Einstellung steht schon in der Tabelle. Ändere einen Strom, dann ist es eine neue Messung."
      : null;
  },
  kennzahlen(zs) {
    const z = normalisiere(zs);
    const u = querSpannung(z);
    return { u, uAbs: Math.abs(u), B: feld(z), bAbs: Math.abs(feld(z)), I: strom(z), material: z.material, umgepolt: z.umgepolt, im: z.im };
  },
  erklaerung: {
    titel: "Die Teile des Versuchs",
    absaetze: [
      "Ein dünnes Plättchen steckt zwischen den Polschuhen eines Elektromagneten. Der Strom $I$ fließt von links nach rechts hindurch.",
      "Oben und unten sitzt je ein Querkontakt. Der Spannungsmesser misst die Spannung $U_H$ zwischen ihnen.",
      "Bei einem Aufbau mit Abgleich sitzen oben zwei Kontakte mit einem Potentiometer dazwischen.",
      "Das Teslameter zeigt die Flussdichte $B$, die Stärke des Magnetfelds in Tesla. Der Polwender kehrt die Richtung des Feldes um.",
    ],
  },
  status(zs) {
    const z = normalisiere(zs);
    const i = material(z).metall ? `${de(z.ic, 1)} A` : `${de(z.is * 1000, 0)} mA`;
    const magnet = z.quelle === 1 ? "Das Plättchen steckt im unbekannten Magneten." : z.im === 0 ? "Der Elektromagnet ist aus." : `Durch die Spulen fließen ${de(z.im, 2)} A${z.umgepolt ? ", umgepolt" : ""}.`;
    return `${material(z).name}: Strom ${i}. ${magnet}`;
  },
};
