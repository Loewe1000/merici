// Beschreibung des Mach-Zehnder-Interferometers für den Baukasten: Regler, Messspalten, Auswertungen, Status, Kennzahlen.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, MessErgebnis, ReglerDef, SimDef, SpaltenDef, Zeile } from "../kern/typen";
import { K, START, normalisiere, periodenFit, wahrscheinlich, einzelKlicks, zaehler, type Schwingung } from "./physik";

const stufe = (...s: number[]) => ({ id: "geraet", in: s });

export const MZ_REGLER: ReglerDef[] = [
  { id: "q", art: "wahl", name: "Lichtquelle", gruppe: "haupt", wenn: stufe(5), optionen: [{ wert: 0, name: "Laser" }, { wert: 1, name: "Einzelphotonen" }, { wert: 2, name: "Quelle B" }] },
  { id: "modus", art: "wahl", name: "Zählen", gruppe: "haupt", wenn: stufe(5), optionen: [{ wert: 0, name: "mit Messzeit" }, { wert: 1, name: "Photon für Photon" }] },
  { id: "d", art: "regler", symbol: "Δ", name: "Verlängerung von Arm 1", kurz: "Arm 1", einheit: "nm", min: 0, max: K.dMax, schritt: 10, stellen: 0, gruppe: "haupt" },
  { id: "bs2", art: "wahl", name: "Zweiter Strahlteiler", gruppe: "haupt", wenn: stufe(4, 5), optionen: [{ wert: 1, name: "drin" }, { wert: 0, name: "draußen" }, { wert: 2, name: "Zufall, spät" }] },
  { id: "sperre", art: "wahl", name: "Sperrblech", gruppe: "haupt", wenn: stufe(1, 5), optionen: [{ wert: 0, name: "keines" }, { wert: 1, name: "in Arm 1" }, { wert: 2, name: "in Arm 2" }] },
  { id: "pf", art: "schalter", name: "Polarisationsfilter in den Armen", kurz: "Armfilter", an: "drin", aus: "draußen", gruppe: "haupt", wenn: stufe(2, 3, 5, 6) },
  { id: "theta", art: "regler", symbol: "θ", name: "Winkel zwischen den Armfiltern", kurz: "Winkel", einheit: "°", min: 0, max: 90, schritt: 5, stellen: 0, gruppe: "haupt", wenn: stufe(5, 6) },
  { id: "rad", art: "wahl", name: "Filter vor den Detektoren", kurz: "Filter", gruppe: "haupt", wenn: stufe(3, 5), optionen: [{ wert: 0, name: "keines" }, { wert: 1, name: "0°" }, { wert: 2, name: "45°" }, { wert: 3, name: "90°" }, { wert: 4, name: "−45°" }] },
  { id: "tor", art: "wahl", name: "Messzeit", gruppe: "haupt", wenn: { id: "modus", in: [0] }, optionen: [{ wert: 1, name: "1 s" }, { wert: 10, name: "10 s" }] },
  { id: "n", art: "regler", name: "ausgesendete Photonen", min: 0, max: K.nMax, schritt: 1, versteckt: true },
  { id: "lauf", art: "regler", name: "Messlauf", min: 0, max: 9999, schritt: 1, versteckt: true },
  { id: "geraet", art: "regler", name: "Ausbaustufe", min: 0, max: 6, schritt: 1, versteckt: true },
  { id: "zu", art: "regler", name: "Quellenblende", min: 0, max: 1, schritt: 1, versteckt: true },
  { id: "just", art: "regler", name: "Justierung", min: 0, max: 1, schritt: 1, versteckt: true },
  { id: "zg", art: "regler", name: "Zeigerkarte", min: 0, max: 1, schritt: 1, versteckt: true },
];

const SPALTEN: SpaltenDef[] = [
  { id: "d", symbol: "Δ", tex: "\\Delta", name: "Verlängerung von Arm 1", einheit: "nm", faktor: 1e9, stellen: 0 },
  { id: "N1", symbol: "N_1", tex: "N_{1}", name: "Klicks an D1", einheit: "", faktor: 1, stellen: 0 },
  { id: "N2", symbol: "N_2", tex: "N_{2}", name: "Klicks an D2", einheit: "", faktor: 1, stellen: 0 },
];

const punkte = (zeilen: readonly Zeile[]) => zeilen.map((z) => [z.werte.d!, z.werte.N1!] as [number, number]);
const fitAus = (s: Schwingung | null): Fit | null => {
  if (!s || !(s.A > 0)) return null;
  const f = (x: number) => s.c + s.A * Math.cos((2 * Math.PI * (x - s.x0)) / s.P);
  return { model: "linear", params: [s.P, s.c, s.A], f, r2: 1, rmse: Math.sqrt(s.rest) };
};
const spanne = (zeilen: readonly Zeile[]) => Math.max(...zeilen.map((z) => z.werte.d!)) - Math.min(...zeilen.map((z) => z.werte.d!));
const ZU_KURZ = "Deine Messwerte decken noch keine ganze Periode ab. Miss auch bei größeren Verlängerungen.";
const gemeinsam = {
  x: { symbol: "Δ", tex: "\\Delta", einheit: "nm", faktor: 1e9 },
  y: { symbol: "N_1", tex: "N_{1}", einheit: "", faktor: 1 },
  modell: "kurve" as const,
  kurve: (_p: readonly [number, number][], zeilen: readonly Zeile[]) => fitAus(periodenFit(punkte(zeilen))),
  punkte,
};

const auswertungen: AuswertungDef[] = [
  {
    ...gemeinsam,
    id: "lambda",
    titel: "Klicks gegen Verlängerung",
    hinweis: "Die Kurve ist eine angepasste Schwingung. Suche zwei benachbarte Hochpunkte und lies ihren Abstand auf der $\\Delta$-Achse ab. Die Achse ist grob: Miss rund um die Hochpunkte enger, in Schritten von 20 nm bis 40 nm. Nimm als Hochpunkt die Mitte des Bereichs mit den meisten Klicks in deiner Tabelle.",
    ergebnis: (fit: Fit, zeilen) => (spanne(zeilen) < 0.8 * fit.params[0]! ? { fehler: ZU_KURZ } : { symbol: "λ", name: "Wellenlänge", wert: fit.params[0]!, einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 } }),
  },
  {
    ...gemeinsam,
    id: "sicht",
    titel: "Hochpunkt und Tiefpunkt",
    hinweis: "Die Kurve ist eine angepasste Schwingung. Lies ab, wie viele Klicks an ihren Hochpunkten und an ihren Tiefpunkten liegen.",
    ergebnis: (fit: Fit, zeilen) => (spanne(zeilen) < 0.8 * fit.params[0]! ? { fehler: ZU_KURZ } : { symbol: "V", name: "Sichtbarkeit", wert: fit.params[2]! / fit.params[1]!, einheit: "" }),
  },
];

export const MACHZEHNDER: SimDef = {
  id: "machzehnder",
  titel: "Mach-Zehnder-Interferometer",
  kuerzel: "S16",
  regler: MZ_REGLER,
  spalten: SPALTEN,
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "oben", name: "Von oben" }],
  auswertungen,
  start: START,
  normalisiere: (z) => ({ ...normalisiere(z) }),
  aufbau: (zs) => { const z = normalisiere(zs); return `q${z.q}b${z.bs2}s${z.sperre}p${z.pf ? z.theta : "-"}r${z.rad}t${z.tor}j${z.just}`; },
  messen(zs): MessErgebnis {
    const z = normalisiere(zs);
    if (z.q === 0 || z.modus !== 0) return { ok: false, grund: "Zum Aufschreiben brauchst du die Zähler mit Messzeit." };
    if (z.zu) return { ok: false, grund: "Die Quelle ist zu: Du siehst nur den Untergrund. Öffne sie, um Messwerte aufzuschreiben." };
    const [N1, N2] = zaehler(z);
    return { ok: true, werte: { d: z.d * 1e-9, N1, N2 } };
  },
  messbar: (zs) => { const z = normalisiere(zs); return z.q !== 0 && z.modus === 0 && !z.zu; },
  doppelt: (zs, tab, m) => (tab.zeilen.some((r) => Math.abs(r.werte.d! - m.d!) < 1e-12 && r.einstellung?.lauf === normalisiere(zs).lauf) ? "Genau diese Messung steht schon in der Tabelle. Stelle Arm 1 anders ein oder zähle neu." : null),
  sortiereNach: "d",
  kennzahlen: (zs) => {
    const z = normalisiere(zs);
    const [p1, p2] = wahrscheinlich(z);
    const k = einzelKlicks(z);
    return { d: z.d, n: z.n, p1, p2, sperre: z.sperre, zu: z.sperre !== 0, pf: z.pf, theta: z.theta, rad: z.rad, bs2: z.bs2, klicks: k.mit.d1 + k.mit.d2 + k.ohne.d1 + k.ohne.d2 };
  },
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Die Einzelphotonenquelle sendet rund $1000$ Photonen je Sekunde bei $\\lambda = 633\\,\\mathsf{nm}$. Ihr Licht ist unter $45^{\\circ}$ polarisiert. Die Quelle B hat eine andere Wellenlänge.",
      "Die Zähler mit Messzeit zeigen echte Detektoren: Sie klicken auch ohne Licht etwa $4$-mal je Sekunde, und die Justierung ist nicht ganz vollkommen.",
    ],
  },
  erklaerung: {
    titel: "Die Geräte",
    absaetze: [
      "Ein **Strahlteiler** ist eine halbdurchlässige Platte: Er lässt die Hälfte des Lichts durch und spiegelt die andere Hälfte.",
      "Am Spiegel in **Arm 1** kannst du den Weg um winzige Strecken $\\Delta$ verlängern. Im echten Aufbau bewegt ihn ein Piezo-Element, das sich unter Spannung um Nanometer ausdehnt.",
      "Die **Detektoren** D1 und D2 klicken, wenn Licht bei ihnen nachgewiesen wird.",
    ],
  },
  status: (zs) => {
    const z = normalisiere(zs);
    const licht = z.q === 0 ? "Laserstrahl" : z.q === 2 ? "einzelne Photonen aus Quelle B" : "einzelne Photonen";
    const teile = [`Mach-Zehnder-Interferometer, ${licht}, Arm 1 um ${z.d} nm verlängert.`];
    if (z.bs2 === 0) teile.push("Der zweite Strahlteiler ist herausgenommen.");
    if (z.bs2 === 2) teile.push("Über den zweiten Strahlteiler entscheidet ein Zufallsgenerator.");
    if (z.sperre) teile.push(`Ein Sperrblech steht in Arm ${z.sperre}.`);
    if (z.pf) teile.push(`Polarisationsfilter in beiden Armen, Winkel ${z.theta}° dazwischen.`);
    if (z.rad) teile.push(`Vor beiden Detektoren steht ein Filter bei ${["", "0", "45", "90", "−45"][z.rad]}°.`);
    return teile.join(" ");
  },
};
