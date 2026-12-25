// Beschreibung der Simulation „Radioaktivität messen“: Regler, Messspalten, Auswertungen (Mittelwert, ln(N) gegen t und gegen x, Eichgerade), Zeitverlauf.
import type { Fit } from "@schule/luecken/src/content/fit";
import { exponentialKurve } from "../kern/kurven";
import { E_LADUNG } from "../kern/welle";
import type { AuswertungDef, MessErgebnis, Messtabelle, ReglerDef, SimDef, SimZustand, SpaltenDef, Zeile } from "../kern/typen";
import { DREINUKLID, K, NUKLIDE, PRAEPARATE, START, STOFFE, fenster, fensterZahl, kennzahlen, linieBei, normalisiere, zaehlung, type RaZustand } from "./physik";

const MEV = 1e6 * E_LADUNG;
const v = (...i: number[]) => ({ id: "versuch", in: i });

export const RA_REGLER: ReglerDef[] = [
  { id: "versuch", art: "wahl", name: "Aufbau", optionen: [{ wert: 0, name: "Messschiene" }, { wert: 1, name: "Magnet" }, { wert: 2, name: "Zerfall" }, { wert: 3, name: "Spektrum" }], gruppe: "haupt", wenn: { id: "labor", in: [1] } },
  { id: "praep", art: "wahl", name: "Präparat", optionen: PRAEPARATE.map((p) => ({ wert: p.wert, name: p.kurz })), gruppe: "haupt", wenn: v(0, 1) },
  { id: "d", art: "regler", symbol: "d", name: "Abstand zwischen Präparat und Zählrohr", kurz: "Abstand", einheit: "cm", faktor: 100, min: K.dMin, max: K.dMax, schritt: 0.005, stellen: 1, gruppe: "haupt", wenn: v(0) },
  { id: "s", art: "wahl", name: "Absorber", optionen: STOFFE.map((n, i) => ({ wert: i, name: n })), gruppe: "haupt", wenn: v(0) },
  { id: "x", art: "regler", symbol: "x", name: "Dicke der Metallplatten", kurz: "Dicke", einheit: "mm", faktor: 1000, min: K.xMin, max: K.xMax, schritt: 0.0005, stellen: 1, gruppe: "haupt", wenn: [v(0), { id: "s", in: [2, 3] }] },
  { id: "feld", art: "wahl", name: "Magnetfeld", optionen: [{ wert: 0, name: "aus" }, { wert: 1, name: "nach unten" }, { wert: -1, name: "nach oben" }], gruppe: "haupt", wenn: v(1) },
  { id: "theta", art: "regler", symbol: "\\theta", name: "Winkel des Zählrohrs (positiv: in Flugrichtung rechts)", kurz: "Winkel (+ rechts)", einheit: "°", min: -K.thetaMax, max: K.thetaMax, schritt: 2, stellen: 0, gruppe: "haupt", wenn: v(1) },
  { id: "tor", art: "wahl", name: "Torzeit", optionen: [10, 30, 60, 100].map((t) => ({ wert: t, name: `${t} s` })), gruppe: "haupt", wenn: v(0, 1) },
  { id: "nuk", art: "wahl", name: "Präparat", optionen: [{ wert: 0, name: "Protactinium" }, { wert: 1, name: "Y (unbekannt)" }], gruppe: "haupt", wenn: v(2) },
  { id: "tempo", art: "wahl", name: "Ablauf", kurz: "Tempo", optionen: [{ wert: 1, name: "echt" }, { wert: 5, name: "5-mal schneller" }, { wert: 10, name: "10-mal schneller" }], gruppe: "haupt", wenn: v(2) },
  { id: "abzug", art: "regler", symbol: "R_0", name: "Nullrate, die abgezogen wird (je Sekunde)", kurz: "Nullrate", einheit: "1/s", min: 0, max: 1, schritt: 0.01, stellen: 2, gruppe: "haupt", wenn: [v(0, 2), { id: "netto", in: [1] }] },
  { id: "quelle", art: "wahl", name: "Präparat", optionen: [{ wert: 0, name: "Dreinuklid" }, { wert: 1, name: "X (unbekannt)" }], gruppe: "haupt", wenn: [v(3), { id: "quelle", in: [0, 1] }] },
  { id: "kanal", art: "regler", symbol: "K", name: "Markierung im Spektrum (Kanal)", kurz: "Kanal", einheit: "", min: 0, max: K.kanaele, schritt: 1, stellen: 0, gruppe: "haupt", wenn: v(3) },
  // Steuergrößen, nie in der Bedienung
  { id: "netto", art: "regler", name: "Nullrate abziehen", min: 0, max: 1, schritt: 1, versteckt: true },
  { id: "lauf", art: "regler", name: "Nummer der Zählung", min: 1, max: 1e6, schritt: 1, versteckt: true },
  { id: "labor", art: "regler", name: "Freier Aufbau", min: 0, max: 1, schritt: 1, versteckt: true },
  { id: "warten", art: "regler", name: "Noch nicht abgefüllt", min: 0, max: 1, schritt: 1, versteckt: true },
  { id: "kette", art: "regler", name: "Schritte der Zerfallsreihe", min: 0, max: 6, schritt: 1, versteckt: true },
];

export const RA_SPALTEN: SpaltenDef[] = [
  { id: "n", symbol: "n", name: "Nummer der Zählung", einheit: "", faktor: 1, stellen: 0 },
  { id: "d", symbol: "d", name: "Abstand", einheit: "cm", faktor: 100, stellen: 1 },
  { id: "s", symbol: "s", name: "Absorber (Nummer)", einheit: "", faktor: 1, stellen: 0 },
  { id: "x", symbol: "x", name: "Dicke", einheit: "mm", faktor: 1000, stellen: 1 },
  { id: "th", symbol: "\\theta", name: "Winkel", einheit: "°", faktor: 1, stellen: 0 },
  { id: "B", symbol: "B", name: "Magnetfeld (1 unten, −1 oben, 0 aus)", einheit: "", faktor: 1, stellen: 0 },
  { id: "T", symbol: "T", name: "Torzeit", einheit: "s", faktor: 1, stellen: 0 },
  { id: "t", symbol: "t", name: "Zeit (Mitte der Torzeit)", einheit: "s", faktor: 1, stellen: 0 },
  { id: "N", symbol: "N", name: "Impulse", einheit: "", faktor: 1, stellen: 0 },
  { id: "Nn", symbol: "N_n", tex: "N_{n}", name: "Impulse ohne Nulleffekt", einheit: "", faktor: 1, stellen: 0 },
  { id: "K", symbol: "K", name: "Kanal", einheit: "", faktor: 1, stellen: 0 },
  { id: "E", symbol: "E", name: "Energie laut Datenblatt (X: 0)", einheit: "MeV", faktor: 1 / MEV, stellen: 3 },
];
const spalten = (...ids: string[]) => ids.map((i) => RA_SPALTEN.find((s) => s.id === i)!);
const SP_NULL = spalten("n", "T", "N");
// Die Spalte „s“ (Nummer des Absorbers) steht nur in den Werten: Den Stoffnamen zeigt die Kennung der Zeile
const SP_SCHIENE = spalten("d", "x", "T", "N");
const SP_NETTO = spalten("d", "x", "T", "N", "Nn");
const SP_MAGNET = spalten("th", "B", "T", "N");
const SP_ZERFALL = spalten("t", "N");
const SP_ZERFALL_NETTO = spalten("t", "N", "Nn");
// E steht in den Werten, aber nicht in der Tabelle: Für X wäre sie unbekannt
const SP_SPEKTRUM = spalten("K");

export function spaltenFuer(zs: SimZustand): readonly SpaltenDef[] {
  const z = normalisiere(zs);
  if (z.versuch === 1) return SP_MAGNET;
  if (z.versuch === 2) return z.netto ? SP_ZERFALL_NETTO : SP_ZERFALL;
  if (z.versuch === 3) return SP_SPEKTRUM;
  return z.praep === 0 ? SP_NULL : z.netto ? SP_NETTO : SP_SCHIENE;
}

const netto = (N: number, abzug: number, dauer: number) => Math.round((N - abzug * dauer) * 10) / 10;

function messen(zs: SimZustand, t?: number): MessErgebnis {
  const z = normalisiere(zs);
  if (z.versuch === 2) {
    if (t === undefined) return { ok: false, grund: "Die Uhr läuft nicht." };
    if (z.warten && t < K.gatter) return { ok: false, grund: "Die Uhr steht noch. Drücke zuerst „Abfüllen und Uhr starten“." };
    const k = fensterZahl(t);
    if (k < 1) return { ok: false, grund: "Die erste Torzeit läuft noch. Warte 10 Sekunden." };
    const f = fenster(z, k);
    return { ok: true, werte: { t: f.t, N: f.N, Nn: netto(f.N, z.abzug, K.gatter), abzug: z.abzug } };
  }
  if (z.versuch === 3) {
    const l = linieBei(z.quelle, z.kanal);
    if (!l) return { ok: false, grund: "Bei diesem Kanal ist keine Linie. Stelle die Markierung auf die Spitze eines Berges." };
    return { ok: true, werte: { K: z.kanal, E: l.bekannt ? l.E * MEV : 0, u: l.bekannt ? 0 : z.quelle === 1 ? 1 : 2 } };
  }
  if (t !== undefined && t < z.tor - 1e-6) return { ok: false, grund: "Die Torzeit läuft noch. Warte, bis das Zählgerät stehen bleibt." };
  const N = zaehlung(z);
  return { ok: true, werte: { n: z.lauf, d: z.d, s: z.s, x: z.s > 1 ? z.x : z.s === 1 ? 0.0001 : 0, th: z.theta, B: z.feld, T: z.tor, N, Nn: netto(N, z.abzug, z.tor), abzug: z.abzug } };
}

const gerade = (p: Omit<AuswertungDef, "modell">): AuswertungDef => ({ ...p, modell: "linear" });
const lnPunkte = (x: string) => (zeilen: readonly Zeile[]): [number, number][] => zeilen.filter((r) => r.werte.Nn! > 0).map((r) => [r.werte[x]!, Math.log(r.werte.Nn!)]);
const steigung = (fit: Fit): number => fit.params[0]!;
const fallend = { fehler: "Die Gerade fällt nicht. Prüfe, ob du bei gleichen Bedingungen gemessen hast." };

const halbwertszeit = (fit: Fit) => (fit.params[1]! < 0 ? { symbol: "T", name: "Halbwertszeit", wert: Math.LN2 / -fit.params[1]!, einheit: "s" } : { fehler: "Die Kurve fällt nicht. Prüfe, ob du bei gleichen Bedingungen gemessen hast." });

const auswertungen: AuswertungDef[] = [
  // ohne Nullratenabzug, für die Vorhersage: noch kein Begriff und kein Auftrag
  {
    id: "n-t-roh", titel: "$N$ gegen $t$", modell: "kurve", kurve: exponentialKurve,
    hinweis: "Die Punkte liegen auf einer fallenden Kurve.",
    x: { symbol: "t", einheit: "s", faktor: 1 }, y: { symbol: "N", einheit: "", faktor: 1 },
    punkte: (zeilen) => zeilen.filter((r) => r.werte.N! > 0).map((r) => [r.werte.t!, r.werte.N!] as [number, number]),
    ergebnis: halbwertszeit,
  },
  {
    id: "n-t", titel: "$N_{n}$ gegen $t$", modell: "kurve", kurve: exponentialKurve,
    hinweis: "Die Punkte liegen auf einer Abklingkurve. Die Halbwertszeit $T$ ist die Zeit, in der die Kurve auf die Hälfte fällt. Lies sie an zwei Stellen ab und mittle. Zwischen zwei Gitterlinien schätzt du: Auf halbem Weg von $100$ nach $200$ liegt $150$.",
    x: { symbol: "t", einheit: "s", faktor: 1 }, y: { symbol: "N_n", tex: "N_{n}", einheit: "", faktor: 1 },
    konstant: ["abzug"],
    punkte: (zeilen) => zeilen.filter((r) => r.werte.Nn! > 0).map((r) => [r.werte.t!, r.werte.Nn!] as [number, number]),
    ergebnis: halbwertszeit,
  },
  gerade({
    id: "lnN-t", titel: "$\\ln(N_{n})$ gegen $t$ (eA)",
    hinweis: "Zerfällt ein Präparat, gilt $N_{n}(t) = N_{0} \\cdot \\left(\\frac{1}{2}\\right)^{\\frac{t}{T}}$. Dann ist $\\ln(N_{n})$ gegen $t$ eine Gerade mit der Steigung $-\\frac{\\ln(2)}{T}$. Die Nullrate muss vorher abgezogen sein.",
    x: { symbol: "t", einheit: "s", faktor: 1 }, y: { symbol: "ln(N_n)", tex: "\\ln(N_{n})", einheit: "", faktor: 1 },
    steigungEinheit: "1/s", konstant: ["abzug"], punkte: lnPunkte("t"),
    ergebnis: (fit) => (steigung(fit) < 0 ? { symbol: "T", name: "Halbwertszeit", wert: Math.LN2 / -steigung(fit), einheit: "s" } : fallend),
  }),
  gerade({
    id: "lnN-x", titel: "$\\ln(N_{n})$ gegen $x$",
    hinweis: "Für γ-Strahlung gilt $N_{n}(x) = N_{0} \\cdot \\left(\\frac{1}{2}\\right)^{\\frac{x}{d_{1/2}}}$ mit der Halbwertsdicke $d_{1/2}$. Dann ist $\\ln(N_{n})$ gegen $x$ eine Gerade mit der Steigung $-\\frac{\\ln(2)}{d_{1/2}}$.",
    x: { symbol: "x", einheit: "mm", faktor: 1000 }, y: { symbol: "ln(N_n)", tex: "\\ln(N_{n})", einheit: "", faktor: 1 },
    steigungEinheit: "1/mm", konstant: ["abzug", "d", "T"], punkte: lnPunkte("x"),
    ergebnis: (fit) => (steigung(fit) < 0 ? { symbol: "d_{1/2}", name: "Halbwertsdicke", wert: Math.LN2 / -steigung(fit), einheit: "m", anzeige: { einheit: "mm", faktor: 1000 } } : fallend),
  }),
  {
    id: "eich", titel: "Eichgerade $E$ gegen $K$", modell: "proportional",
    hinweis: "Die bekannten Linien des Dreinuklid-Präparats liegen auf einer Ursprungsgeraden $E = m \\cdot K$. Mit der Steigung $m$ rechnest du den Kanal der unbekannten Linie in eine Energie um.",
    x: { symbol: "K", einheit: "", faktor: 1 }, y: { symbol: "E", einheit: "MeV", faktor: 1 / MEV },
    steigungEinheit: "MeV",
    punkte: (zeilen) => zeilen.filter((r) => r.werte.u === 0).map((r) => [r.werte.K!, r.werte.E!] as [number, number]),
    ergebnis: (fit, zeilen) => {
      const x = zeilen.find((r) => r.werte.u === 1);
      if (!x) return { fehler: "Miss auch die Linie des unbekannten Präparats X." };
      return { symbol: "E_{X}", name: "Energie der Linie von X", wert: steigung(fit) * x.werte.K!, einheit: "J", anzeige: { einheit: "MeV", faktor: 1 / MEV } };
    },
  },
];

const DATEN_SCHIENE = {
  titel: "Geräte und Präparate",
  absaetze: [
    "Geiger-Müller-Zählrohr mit dünnem Fenster an der Stirnseite, angeschlossen an ein Zählgerät mit einstellbarer Torzeit.",
    "Die Präparate sind schwach radioaktive Schulquellen in Stiften. Man fasst sie nur mit der Zange an und legt sie sofort wieder in den Bleibehälter.",
    "Absorber: Papier (etwa $0{,}1\\,\\mathsf{mm}$), Aluminium und Blei in Platten von $0{,}5$ bis $30\\,\\mathsf{mm}$.",
  ],
};
const DATEN_MAGNET = { titel: "Aufbau am Magneten", absaetze: ["Das Präparat steckt in einer Bleihülse mit schmaler Öffnung, sodass ein gerichtetes Strahlenbündel entsteht.", "Das Magnetfeld zwischen den Polschuhen steht senkrecht zum Tisch. Das Zählrohr sitzt auf einem Schwenkarm."] };
const DATEN_ZERFALL = { titel: "Generator und Zählgerät", absaetze: ["Im Generator entsteht ein kurzlebiges Nuklid aus seinem langlebigen Mutternuklid. Beim Start der Uhr wird es abgetrennt: Den Protactinium-Generator schüttelt man und lässt die Flüssigkeiten sich trennen, Y füllt man ab.", "Das Zählgerät zählt in Fenstern von $10\\,\\mathsf{s}$ und zeigt das letzte abgeschlossene Fenster."] };
const DATEN_SPEKTRUM = {
  titel: "Datenblatt der α-Strahler",
  absaetze: ["Das Präparat liegt in einer luftleer gepumpten Kammer vor dem Halbleiterdetektor. Der Vielkanalanalysator sortiert jeden Impuls nach seiner Höhe in einen von 1000 Kanälen.", ...DREINUKLID.map((n) => `${n.name}: $${String(n.E).replace(".", "{,}")}\\,\\mathsf{MeV}$`)],
};

const DATEN_REIHE = {
  titel: "Datenblatt: Radium-Präparat",
  absaetze: [
    "Ein Radium-226-Präparat, das viele Jahre verschlossen gelegen hat. Es liegt in der luftleer gepumpten Kammer vor dem Halbleiterdetektor.",
    "Der Detektor ist schon kalibriert. Zu Kanal $K$ gehört die Energie",
    "$E = K \\cdot 0{,}00950\\,\\mathsf{MeV}$",
    "Energien einiger α-Strahler in $\\mathsf{MeV}$: U-238: $4{,}20$; Ra-226: $4{,}78$; Po-210: $5{,}30$; Rn-222: $5{,}49$; Po-218: $6{,}00$; Rn-220: $6{,}29$; Po-214: $7{,}69$; Po-212: $8{,}79$.",
  ],
};

function statusText(z: RaZustand): string {
  if (z.versuch === 2) return `Zerfall: ${NUKLIDE[z.nuk]!.name}. Das Zählgerät zählt in Fenstern von 10 Sekunden.`;
  if (z.versuch === 3) return "Halbleiterdetektor mit Vielkanalanalysator. Stelle die Markierung auf die Spitze einer Linie.";
  const was = z.praep === 0 ? "Ohne Präparat" : `Präparat ${PRAEPARATE[z.praep]!.kurz}`;
  return `${was}: Das Zählgerät zählt ${z.tor} Sekunden lang.`;
}

export const RADIOAKTIVITAET: SimDef = {
  id: "radioaktivitaet",
  titel: "Radioaktivität messen",
  kuerzel: "S20",
  regler: RA_REGLER,
  spalten: RA_SPALTEN,
  spaltenFuer,
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "messblick", name: "Nahansicht" }],
  auswertungen,
  auswertungGilt: (id, zs) => {
    const z = normalisiere(zs);
    return id === "lnN-t" || id === "n-t" ? z.versuch === 2 && z.netto === 1 : id === "n-t-roh" ? z.versuch === 2 && z.netto === 0 : id === "lnN-x" ? z.versuch === 0 && z.praep === 3 : z.versuch === 3;
  },
  start: START,
  daten: DATEN_SCHIENE,
  datenFuer: (zs) => {
    const z = normalisiere(zs);
    return z.versuch === 3 && z.quelle === 2 ? DATEN_REIHE : [DATEN_SCHIENE, DATEN_MAGNET, DATEN_ZERFALL, DATEN_SPEKTRUM][z.versuch]!;
  },
  aufbau: (zs) => {
    const z = normalisiere(zs);
    return z.versuch === 2 ? `2|${z.nuk}|${z.lauf}` : z.versuch === 0 ? `0|${z.praep}` : String(z.versuch);
  },
  doppelt(zs: SimZustand, tab: Messtabelle, m: Record<string, number>) {
    const z = normalisiere(zs);
    if (z.versuch === 2) return tab.zeilen.some((r) => r.werte.t === m.t) ? "Dieses Zählfenster steht schon in der Tabelle. Warte auf das nächste." : null;
    if (z.versuch === 3) return tab.zeilen.some((r) => Math.abs(r.werte.K! - m.K!) < 12) ? "Diese Linie steht schon in der Tabelle." : null;
    const gleich = tab.zeilen.some((r) => (["n", "d", "s", "x", "th", "B", "T"] as const).every((i) => r.werte[i] === m[i]));
    return gleich ? "Diese Zählung steht schon in der Tabelle. Drücke „Neu zählen“ für eine neue." : null;
  },
  zeilenKennung: (r) => (r.werte.u === 1 ? "X" : r.einstellung?.versuch === 0 && r.einstellung.praep !== 0 ? STOFFE[r.werte.s!] : undefined),
  buehne: () => true,
  zeit: {
    ds: (zs) => (normalisiere(zs).versuch === 2 ? 0.5 : 0.1),
    tempo: (zs) => { const z = normalisiere(zs); return z.versuch === 2 ? z.tempo : z.tor / 2; },
    dauer: (zs) => { const z = normalisiere(zs); return z.versuch === 2 ? K.dauer : z.versuch === 3 ? Infinity : z.tor; },
    schleife: () => false,
    neustartBei: ["versuch", "praep", "d", "s", "x", "tor", "theta", "feld", "lauf", "nuk", "warten"],
  },
  normalisiere: (z) => normalisiere(z),
  messen,
  kennzahlen: (zs) => kennzahlen(normalisiere(zs)),
  status: (zs) => statusText(normalisiere(zs)),
};
