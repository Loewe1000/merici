// Beschreibung der Ablenkröhre für den Baukasten: Regler, Messspalten, Auswertungen, Statuszeile, Kennzahlen für Kurs-Ziele.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, ReglerDef, SimDef, SimZustand, SpaltenDef, Zeile } from "../kern/typen";
import { ABLESE_TOL, K, START, auslenkung, bahn, feldVon, kFaktor, messwert, normalisiere, type AblenkZustand } from "./physik";

export const ABLENK_REGLER: ReglerDef[] = [
  { id: "heizung", art: "schalter", name: "Heizung der Glühkathode", kurz: "Heizung", an: "an", aus: "aus", gruppe: "haupt" },
  { id: "UB", art: "regler", symbol: "U_B", name: "Beschleunigungsspannung", kurz: "Beschleunigung", einheit: "kV", faktor: 0.001, min: 0, max: K.uBMax, schritt: 100, stellen: 1, gruppe: "haupt", zahlVerbergen: (z) => z.unbekannt === 1 },
  { id: "UA", art: "regler", symbol: "U_y", name: "Ablenkspannung an den Platten", kurz: "Ablenkung", einheit: "kV", faktor: 0.001, min: -K.uAMax, max: K.uAMax, schritt: 100, stellen: 1, gruppe: "haupt" },
  { id: "xm", art: "regler", symbol: "x", name: "Messstelle auf dem Raster", kurz: "Messstelle", einheit: "cm", min: 1, max: 10, schritt: 1, stellen: 0, gruppe: "haupt", wenn: { id: "ablesen", in: [1, 2] } },
  // Aufbau und Hilfen: legt das Level fest, erscheinen nie in der Bedienung
  { id: "platten", art: "wahl", name: "Plattenpaar", versteckt: true, optionen: [{ wert: 0, name: "lang" }, { wert: 1, name: "kurz" }] },
  { id: "unbekannt", art: "wahl", name: "Unbekannte Größe", versteckt: true, optionen: [{ wert: 0, name: "keine" }, { wert: 1, name: "Beschleunigungsspannung" }, { wert: 2, name: "Plattenabstand" }] },
  { id: "ablesen", art: "wahl", name: "Messwert", versteckt: true, optionen: [{ wert: 0, name: "wird eingetragen" }, { wert: 1, name: "ablesen mit Hilfslinie" }, { wert: 2, name: "ablesen" }] },
  { id: "refA", art: "regler", name: "Vergleichskurve: Ablenkspannung", versteckt: true, min: -K.uAMax, max: K.uAMax, schritt: 100 },
  { id: "refB", art: "regler", name: "Vergleichskurve: Beschleunigungsspannung", versteckt: true, min: 0, max: K.uBMax, schritt: 100 },
  { id: "zielX", art: "regler", name: "Zielkreuz x", versteckt: true, min: 0, max: 10, schritt: 0.1 },
  { id: "zielY", art: "regler", name: "Zielkreuz y", versteckt: true, min: -3, max: 3, schritt: 0.1 },
];

export const ABLENK_SPALTEN: SpaltenDef[] = [
  { id: "x", symbol: "x", name: "Messstelle auf dem Raster", einheit: "cm", faktor: 100, stellen: 0 },
  { id: "UA", symbol: "U_y", name: "Ablenkspannung", einheit: "kV", faktor: 0.001, stellen: 1 },
  { id: "UB", symbol: "U_B", name: "Beschleunigungsspannung", einheit: "kV", faktor: 0.001, stellen: 1 },
  { id: "y", symbol: "y", name: "Auslenkung der Spur", einheit: "cm", faktor: 100, stellen: 1 },
];

const cache = new Map<string, SpaltenDef[]>();
function spalten(z: AblenkZustand): SpaltenDef[] {
  const k = `${z.ablesen > 0}:${z.unbekannt === 1}`;
  let s = cache.get(k);
  if (!s) {
    s = ABLENK_SPALTEN.filter((x) => !(x.id === "UB" && z.unbekannt === 1)).map((x) =>
      x.id === "y" && z.ablesen > 0 ? { ...x, stellen: 2, modus: "ablesen" as const, ablesart: "laenge" as const, ableseHinweis: "Lies y an der Messstelle am Raster ab (die Lupe hilft) und trag den Wert in cm ein. Nach unten ist y negativ." } : x);
    cache.set(k, s);
  }
  return s;
}

const mittel = (zs: readonly number[]) => zs.reduce((s, v) => s + v, 0) / zs.length;
const yGegenUA = (zeilen: readonly Zeile[]): [number, number][] => zeilen.map((z) => [z.werte.UA!, z.werte.y!] as [number, number]);
const steigungPositiv = (a: number) => (a > 0 ? null : { fehler: "Die Steigung ist nicht positiv. Miss mit positiver Ablenkspannung." });

const UA_ACHSE = { symbol: "U_y", einheit: "kV", faktor: 0.001 };
const Y_ACHSE = { symbol: "y", einheit: "cm", faktor: 100 };

/** U_B aus y gegen U_y bei fester Messstelle: y = (x² / (4·d·U_B))·U_y, also U_B = x² / (4·d·a) */
const AUSW_UB_UA: AuswertungDef = {
  id: "ub-UA",
  titel: "$y$ gegen $U_{y}$ (feste Messstelle)",
  hinweis: "Bei fester Messstelle ist $y$ proportional zu $U_y$. Die Steigung der Geraden nennen wir $s$. Deute sie mit der Bahnformel. Rechne in $\\mathsf{m}$ und $\\mathsf{V}$: $1\\,\\mathsf{\\frac{cm}{kV}} = 10^{-5}\\,\\mathsf{\\frac{m}{V}}$.",
  x: UA_ACHSE,
  y: Y_ACHSE,
  modell: "proportional",
  konstant: ["x"],
  punkte: yGegenUA,
  ergebnis: (fit: Fit, zeilen) => {
    const x = mittel(zeilen.map((z) => z.werte.x!)), a = fit.params[0]!;
    return steigungPositiv(a) ?? { symbol: "U_B", name: "Beschleunigungsspannung", wert: (x * x) / (4 * K.d * a), einheit: "V", anzeige: { einheit: "kV", faktor: 0.001 } };
  },
};

/** U_B aus y gegen x² bei fester Ablenkspannung: y = (U_y / (4·d·U_B))·x², also U_B = U_y / (4·d·a) */
const AUSW_UB_X2: AuswertungDef = {
  id: "ub-x2",
  titel: "$y$ gegen $x^{2}$ (feste Ablenkspannung)",
  hinweis: "Bei fester Ablenkspannung ist $y$ proportional zu $x^{2}$. Die Steigung der Geraden nennen wir $s$. Deute sie mit der Bahnformel. Rechne in $\\mathsf{m}$ und $\\mathsf{V}$: $1\\,\\mathsf{\\frac{1}{cm}} = 100\\,\\mathsf{\\frac{1}{m}}$.",
  x: { symbol: "x²", tex: "x^{2}", einheit: "cm²", faktor: 1e4 },
  y: Y_ACHSE,
  modell: "proportional",
  konstant: ["UA"],
  steigungEinheit: "1/cm",
  punkte: (zeilen) => zeilen.map((z) => [z.werte.x! ** 2, z.werte.y!] as [number, number]),
  ergebnis: (fit: Fit, zeilen) => {
    const UA = mittel(zeilen.map((z) => z.werte.UA!)), a = fit.params[0]! * Math.sign(UA || 1);
    return steigungPositiv(a) ?? { symbol: "U_B", name: "Beschleunigungsspannung", wert: Math.abs(UA) / (4 * K.d * a), einheit: "V", anzeige: { einheit: "kV", faktor: 0.001 } };
  },
};

/** nur Linearisierung: y gegen x², ohne Formel und ohne Gerätegrößen */
const AUSW_Y_X2: AuswertungDef = {
  id: "y-x2",
  titel: "$y$ gegen $x^{2}$",
  hinweis: "Liegen die Punkte von $y$ gegen $x^{2}$ auf einer Geraden durch den Nullpunkt, dann gilt $y \\sim x^{2}$.",
  x: { symbol: "x²", tex: "x^{2}", einheit: "cm²", faktor: 1e4 },
  y: Y_ACHSE,
  modell: "proportional",
  konstant: ["UA"],
  steigungEinheit: "1/cm",
  punkte: (zeilen) => zeilen.map((z) => [z.werte.x! ** 2, z.werte.y!] as [number, number]),
  ergebnis: (fit: Fit) => ({ symbol: "s", name: "Steigung", wert: fit.params[0]!, einheit: "1/m", anzeige: { einheit: "1/cm", faktor: 0.01 } }),
};

/** d aus y gegen U_y bei fester Messstelle hinter kurzen oder zwischen langen Platten: y = (k(x) / (d·U_B))·U_y */
const AUSW_D: AuswertungDef = {
  id: "d-UA",
  titel: "$y$ gegen $U_{y}$ (Plattenabstand)",
  hinweis: "Bei fester Messstelle und fester $U_B$ ist $y$ proportional zu $U_y$. Die Steigung der Geraden nennen wir $s$. Sie enthält den Plattenabstand: Deute sie mit der Geradenformel hinter den Platten. $1\\,\\mathsf{\\frac{cm}{kV}} = 10^{-5}\\,\\mathsf{\\frac{m}{V}}$.",
  x: UA_ACHSE,
  y: Y_ACHSE,
  modell: "proportional",
  konstant: ["x", "UB"],
  punkte: yGegenUA,
  ergebnis: (fit: Fit, zeilen) => {
    const x = mittel(zeilen.map((z) => z.werte.x!)), UB = mittel(zeilen.map((z) => z.werte.UB!)), a = fit.params[0]!;
    // Plattenlänge steht in jeder Zeile (messen)
    const l = zeilen[0]!.werte.l!;
    return steigungPositiv(a) ?? { symbol: "d", name: "Abstand der Platten", wert: kFaktor(x, l) / (a * UB), einheit: "m", anzeige: { einheit: "cm", faktor: 100 } };
  },
};

const DATEN = (l: string, d: string) => ({
  titel: "Gerätedaten anzeigen",
  absaetze: [
    `Plattenlänge $l = ${l}\\,\\mathsf{cm}$, Plattenabstand $d = ${d}\\,\\mathsf{cm}$. Die Platten beginnen bei $x = 0$, die obere ist bei $U_y > 0$ positiv.`,
    "Der Leuchtschirm mit Zentimeterraster reicht von $x = 0$ bis $x = 10\\,\\mathsf{cm}$. $y$ zählt von der ursprünglichen Strahlrichtung aus, nach oben positiv.",
  ],
});

export const ABLENKROEHRE: SimDef = {
  id: "ablenkroehre",
  titel: "Elektronen-Ablenkröhre",
  kuerzel: "S24",
  regler: ABLENK_REGLER,
  spalten: ABLENK_SPALTEN,
  spaltenFuer(zs) { return spalten(normalisiere(zs)); },
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "messblick", name: "Schirmblick" }],
  auswertungen: [AUSW_UB_UA, AUSW_UB_X2, AUSW_D, AUSW_Y_X2],
  auswertungGilt(id, zs) { const z = normalisiere(zs), u = z.unbekannt; return id === "d-UA" ? u === 2 : id === "y-x2" ? u === 0 && z.ablesen > 0 : u !== 2; },
  start: START,
  daten: DATEN("10", "5{,}4"),
  datenFuer(zs) {
    const z = normalisiere(zs);
    const l = z.platten === 1 ? "5" : "10";
    if (z.unbekannt === 2) return { titel: "Gerätedaten anzeigen", absaetze: [`Zweite Röhre: Plattenlänge $l = ${l}\\,\\mathsf{cm}$, der Plattenabstand $d$ ist unbekannt. Die Platten beginnen bei $x = 0$.`, DATEN(l, "").absaetze[1]!] };
    return DATEN(l, "5{,}4");
  },
  normalisiere: (z) => normalisiere(z) as SimZustand,
  messen(zs) {
    const z = normalisiere(zs);
    const m = messwert(z);
    if (!m.ok) return m;
    const x = z.xm / 100;
    return {
      ok: true,
      werte: { x, l: feldVon(z).l, UA: z.UA, ...(z.unbekannt === 1 ? {} : { UB: z.UB }), y: m.y },
      ablesen: { y: { soll: m.y, tol: ABLESE_TOL } },
    };
  },
  doppelt(zs, tab) {
    const z = normalisiere(zs);
    const x = z.xm / 100;
    return tab.zeilen.some((r) => r.einstellung?.UA === z.UA && r.einstellung?.UB === z.UB && Math.abs(r.werte.x! - x) < 1e-9)
      ? "Diese Einstellung steht schon in der Tabelle. Ändere eine Spannung oder die Messstelle, dann ist es eine neue Messung."
      : null;
  },
  kennzahlen(zs) {
    const z = normalisiere(zs);
    const b = bahn(z);
    const f = feldVon(z);
    // y an der Stelle x in cm, nur wenn die Spur dorthin reicht (sonst weit weg von jedem Ziel)
    const bei = (cm: number) => (b.sichtbar && cm / 100 <= b.xEnde + 1e-9 ? auslenkung(f, cm / 100) * 100 : 999);
    // mit Vorzeichen auch dann, wenn die Spur die Stelle nicht erreicht: So sagt die Rückmeldung die richtige Richtung
    const gerichtet = (cm: number) => { const y = bei(cm); return y === 999 ? Math.sign(b.yEnde || z.UA) * 99 : y; };
    const tief = -gerichtet(10);
    const ueber = z.zielX > 0 ? gerichtet(z.zielX) - z.zielY : -99;
    return {
      nachUnten: tief > 0, tief10: tief, tiefRest: 2 - tief,
      zielHoch: ueber, zielTief: -ueber,
      UA: z.UA / 1000, UB: z.UB / 1000,
      sichtbar: b.sichtbar, ende: b.ende,
      xm: z.xm,
      y5: bei(5), y8: bei(8), y10: bei(10),
      yZiel: z.zielX > 0 ? bei(z.zielX) - z.zielY : 999,
    };
  },
  erklaerung: {
    titel: "Die Teile der Ablenkröhre",
    absaetze: [
      "Im luftleeren Glaskolben sitzt links die Elektronenkanone: Die Glühkathode setzt Elektronen frei, die Anode mit ihrem Loch liegt gegenüber der Kathode auf positivem Potential. Zwischen beiden liegt die Beschleunigungsspannung $U_B$.",
      "Oben und unten liegen zwei Metallplatten. Zwischen ihnen liegt die Ablenkspannung $U_y$.",
      "Der Leuchtschirm mit dem Zentimeterraster steht längs des Strahls. Wo die Elektronen ihn streifen, leuchtet er.",
    ],
  },
  status(zs) {
    const z = normalisiere(zs);
    const b = bahn(z);
    if (!z.heizung) return "Die Heizung ist aus: Es treten keine Elektronen aus.";
    if (z.UB < K.uBSicht) return "Auf dem Schirm ist noch keine Spur zu sehen: Die Elektronen sind zu langsam oder werden gar nicht beschleunigt.";
    if (b.ende === "platte") return "Der Strahl trifft auf eine Platte.";
    if (b.ende === "kante") return "Der Strahl verlässt den Schirm.";
    if (z.UA === 0) return "Die Spur läuft gerade über den Schirm.";
    return z.UA > 0 ? "Die Spur krümmt sich nach oben." : "Die Spur krümmt sich nach unten.";
  },
};
