// Beschreibung des Doppelspalts mit einzelnen Quantenobjekten für den Baukasten: Regler (Quelle und ihre Einstellungen, Graufilter, Detektor, Strahlteiler),
// Messspalten, Auswertungen (h aus Elektronen, Masse aus Geschwindigkeit, Unbestimmtheit), Statuszeile, Kennzahlen.
import type { AuswertungDef, ReglerDef, SimDef, SimZustand, SpaltenDef, Zeile } from "../kern/typen";
import { E_LADUNG, H_PLANCK, M_ELEKTRON } from "../kern/welle";
import { FENSTER, K, START, TORZEITEN, abstandAusTreffern, aufbau, einSpalt, kennzahlen, kontrast, messTreffer, normalisiere, streifenStufe, unsicherheit, wegGuete, type EinzelZustand } from "./physik";

/** Zahl für die Anzeige im Text: Gleitkomma-Reste wegrunden (0,7999999999999999 → 0,8), deutsches Komma in Formeln */
const zahlTex = (v: number): string => String(Number(v.toPrecision(6))).replace(".", "{,}");

export const U_MASSE = 1.66053906660e-27;
export const OBJEKT = ["Photon", "Elektron", "Neutron", "Molekül", "Molekül"] as const;

const doppelspalt = { id: "versuch", in: [0] };

export const EINZEL_REGLER: ReglerDef[] = [
  { id: "versuch", art: "wahl", name: "Aufbau", optionen: [{ wert: 0, name: "Spalt und Kamera" }, { wert: 1, name: "Strahlteiler und Zähler" }], gruppe: "haupt" },
  { id: "quelle", art: "wahl", name: "Quelle", optionen: [{ wert: 0, name: "Photonen" }, { wert: 1, name: "Elektronen" }, { wert: 2, name: "Neutronen" }, { wert: 3, name: "Fullerene C60" }, { wert: 4, name: "Molekül X" }], wenn: doppelspalt, gruppe: "haupt" },
  { id: "farbe", art: "wahl", name: "Farbe des Lichts", optionen: K.photon.farben.map((f, i) => ({ wert: i, name: f.name })), wenn: [doppelspalt, { id: "quelle", in: [0] }], gruppe: "haupt" },
  { id: "U", art: "regler", symbol: "U", name: "Beschleunigungsspannung der Elektronen", kurz: "Spannung", einheit: "V", min: K.elektron.uMin, max: K.elektron.uMax, schritt: 5, stellen: 0, wenn: [doppelspalt, { id: "quelle", in: [1] }], gruppe: "haupt" },
  { id: "v", art: "regler", symbol: "v", name: "Geschwindigkeit der Teilchen", kurz: "Tempo", einheit: "m/s", min: K.vMin, max: K.vMax, schritt: 5, stellen: 0, wenn: [doppelspalt, { id: "quelle", in: [2, 3, 4] }], gruppe: "haupt" },
  { id: "rate", art: "wahl", name: "Graufilter oder Strahlstärke (Treffer je Sekunde)", kurz: "Treffer je Sekunde", optionen: K.raten.map((r) => ({ wert: r, name: r === K.hell ? "ohne Filter" : String(r) })), wenn: doppelspalt, gruppe: "haupt" },
  { id: "detektor", art: "schalter", name: "Welcher-Weg-Detektor an einem Spalt", kurz: "Welcher-Weg-Detektor", an: "an", aus: "aus", wenn: doppelspalt, gruppe: "haupt" },
  { id: "spalt", art: "wahl", name: "Offene Spalte", optionen: [{ wert: 0, name: "beide" }, { wert: 1, name: "nur einer" }], wenn: [doppelspalt, { id: "quelle", in: [0] }], gruppe: "haupt" },
  { id: "bE", art: "regler", symbol: "b", name: "Breite des einzelnen Spalts", kurz: "Breite", einheit: "µm", faktor: 1e6, min: K.einzel.bMin, max: K.einzel.bMax, schritt: 10e-6, stellen: 0, wenn: [doppelspalt, { id: "quelle", in: [0] }, { id: "spalt", in: [1] }], gruppe: "haupt" },
  { id: "kq", art: "wahl", name: "Quelle vor dem Strahlteiler", kurz: "Quelle", optionen: [{ wert: 0, name: "gedämpfter Laser" }, { wert: 1, name: "Photonenpaare" }], wenn: { id: "versuch", in: [1] }, gruppe: "haupt" },
  { id: "tor", art: "wahl", name: "Messzeit in Sekunden", optionen: TORZEITEN.map((t) => ({ wert: t, name: String(t) })), wenn: { id: "versuch", in: [1] }, gruppe: "haupt" },
  { id: "tau", art: "wahl", name: "Zeitfenster der Koinzidenz in Nanosekunden", kurz: "Zeitfenster in ns", optionen: FENSTER.map((t) => ({ wert: t, name: String(t) })), wenn: { id: "versuch", in: [1] }, gruppe: "haupt" },
  { id: "guete", art: "regler", name: "Güte des Detektors in Prozent", kurz: "Güte", einheit: "%", faktor: 100, min: 0, max: 1, schritt: 0.1, stellen: 0, wenn: [doppelspalt, { id: "detektor", in: [1] }], gruppe: "haupt" },
  // Der Zustand speichert den Ort als Anteil der halben Schirmbreite (−1 bis 1); die Anzeige rechnet in mm (Photonen) bzw. µm um
  { id: "s", art: "regler", symbol: "s", name: "Beobachtungspunkt auf dem Schirm", kurz: "Ort", einheit: "mm", faktor: K.photon.halb * 1e3, min: -1, max: 1, schritt: 0.01, stellen: 2, wenn: [doppelspalt, { id: "quelle", in: [0] }], gruppe: "zusatz" },
  { id: "s", art: "regler", symbol: "s", name: "Beobachtungspunkt auf dem Schirm", kurz: "Ort", einheit: "µm", faktor: K.elektron.halb * 1e6, min: -1, max: 1, schritt: 0.01, stellen: 0, wenn: [doppelspalt, { id: "quelle", in: [1] }], gruppe: "zusatz" },
  { id: "lauf", art: "regler", name: "Nummer des Durchlaufs (Zufall)", kurz: "Durchlauf", min: 1, max: 20, schritt: 1, stellen: 0, gruppe: "zusatz" },
  { id: "ablesen", art: "wahl", name: "Abstand selbst ablesen", optionen: [{ wert: 0, name: "nein" }, { wert: 1, name: "ja" }], versteckt: true },
];

export const EINZEL_SPALTEN: SpaltenDef[] = [
  { id: "U", symbol: "U", name: "Beschleunigungsspannung", einheit: "V", faktor: 1, stellen: 0 },
  { id: "d", symbol: "d", name: "Abstand benachbarter Maxima", einheit: "µm", faktor: 1e6, stellen: 1 },
  { id: "dd", symbol: "Δd", tex: "\\Delta d", name: "statistische Unsicherheit von d", einheit: "µm", faktor: 1e6, stellen: 2 },
];

const ablesenHinweis = "Lies am Histogramm ab: Abstand über mehrere Streifen messen und durch ihre Zahl teilen. Mit „Mitte vergrößern“ geht es genauer.";

const ablesenHinweisEinSpalt = "Lies am Histogramm die beiden ersten Minima links und rechts der Mitte ab. B ist der Abstand dazwischen, von −3 mm bis 3 mm wären es also 6 mm.";

function spaltenFuer(zs: SimZustand): readonly SpaltenDef[] {
  const z = normalisiere(zs);
  const messen = (s: SpaltenDef): SpaltenDef => (z.ablesen === 1 ? { ...s, modus: "ablesen", ablesart: "laenge", ableseHinweis: einSpalt(z) ? ablesenHinweisEinSpalt : ablesenHinweis } : s);
  if (einSpalt(z)) return [
    { id: "b", symbol: "b", name: "Spaltbreite", einheit: "µm", faktor: 1e6, stellen: 0 },
    messen({ id: "B", symbol: "B", name: "Breite des mittleren Maximums von Minimum zu Minimum", einheit: "mm", faktor: 1e3, stellen: 2 }),
    { id: "dB", symbol: "ΔB", tex: "\\Delta B", name: "statistische Unsicherheit von B", einheit: "mm", faktor: 1e3, stellen: 3 },
  ];
  const [U, d, dd] = EINZEL_SPALTEN as [SpaltenDef, SpaltenDef, SpaltenDef];
  return [z.quelle >= 2 ? { id: "v", symbol: "v", name: "Geschwindigkeit", einheit: "m/s", faktor: 1, stellen: 0 } : U, messen(d), dd];
}

const punkte = (x: (z: Zeile) => number, id: string) => (zeilen: readonly Zeile[]): [number, number][] =>
  zeilen.filter((z) => z.werte[id] !== undefined).map((z) => [x(z), z.werte[id]!] as [number, number]).filter((p) => Number.isFinite(p[0]));

const auswertungen: AuswertungDef[] = [
  {
    id: "d-U",
    titel: "$d$ gegen $\\frac{1}{\\sqrt{U}}$",
    hinweis: `Jeder Abstand kommt aus zufälligen Treffern und streut deshalb ein wenig: Mit mehr Treffern wird er genauer. Für kleine Winkel gilt $d = \\frac{\\lambda \\cdot a}{g}$ mit $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U}}$. Die Ursprungsgerade hat die Steigung $\\frac{h \\cdot a}{g \\cdot \\sqrt{2 \\cdot m \\cdot e}}$. Der Doppelspalt hat $g = ${zahlTex(K.elektron.g * 1e6)}\\,\\mathsf{\\mu m}$, der Schirm ist bei den Elektronen $a = ${zahlTex(K.elektron.a * 100)}\\,\\mathsf{cm}$ entfernt.`,
    x: { symbol: "1/√U", tex: "\\frac{1}{\\sqrt{U}}", einheit: "1/√V", faktor: 1 },
    y: { symbol: "d", einheit: "µm", faktor: 1e6 },
    steigungEinheit: "µm·√V",
    modell: "proportional",
    punkte: punkte((z) => 1 / Math.sqrt(z.werte.U!), "d"),
    ergebnis: (fit) => (fit.params[0]! > 0 ? { symbol: "h", name: "plancksches Wirkungsquantum", wert: (fit.params[0]! * K.elektron.g * Math.sqrt(2 * M_ELEKTRON * E_LADUNG)) / K.elektron.a, einheit: "J·s" } : { fehler: "Die Steigung ist nicht positiv." }),
  },
  {
    id: "d-v",
    titel: "$d$ gegen $\\frac{1}{v}$",
    hinweis: "Für kleine Winkel gilt $d = \\frac{\\lambda \\cdot a}{g}$. Trägst du $d$ gegen $\\frac{1}{v}$ auf, zeigt die Steigung, wie die Wellenlänge von der Geschwindigkeit abhängt. Spaltabstand $g$ und Schirmabstand $a$ stehen in den Gerätedaten.",
    x: { symbol: "1/v", tex: "\\frac{1}{v}", einheit: "s/m", faktor: 1 },
    y: { symbol: "d", einheit: "µm", faktor: 1e6 },
    steigungEinheit: "µm·m/s",
    modell: "proportional",
    punkte: punkte((z) => 1 / z.werte.v!, "d"),
    ergebnis: (fit, zeilen) => {
      const q = zeilen[0]?.einstellung?.quelle;
      const A = q === 2 ? K.neutron : K.molekuel;
      return fit.params[0]! > 0 ? { symbol: "m", name: "Masse eines Teilchens", wert: (H_PLANCK * A.a) / (A.g * fit.params[0]!), einheit: "kg", anzeige: { einheit: "u", faktor: 1 / U_MASSE } } : { fehler: "Die Steigung ist nicht positiv." };
    },
  },
  {
    id: "B-b",
    titel: "$B$ gegen $\\frac{1}{b}$",
    hinweis: "Hinter dem Spalt ist der Ort quer zur Flugrichtung auf $\\Delta x = b$ festgelegt. Der Impuls quer dazu streut dafür um etwa $\\Delta p = p \\cdot \\sin(\\alpha_{1})$ mit $p = \\frac{h}{\\lambda}$ und $\\sin(\\alpha_{1}) \\approx \\frac{B}{2 \\cdot a}$. Die Steigung der Ursprungsgeraden ist $B \\cdot b$. Aus ihr folgt das Produkt $\\Delta x \\cdot \\Delta p = \\frac{h \\cdot B \\cdot b}{2 \\cdot \\lambda \\cdot a}$.",
    x: { symbol: "1/b", tex: "\\frac{1}{b}", einheit: "1/m", faktor: 1 },
    y: { symbol: "B", einheit: "mm", faktor: 1e3 },
    steigungEinheit: "mm·m",
    modell: "proportional",
    punkte: punkte((z) => 1 / z.werte.b!, "B"),
    ergebnis: (fit) => (fit.params[0]! > 0 ? { symbol: "B", name: "erwartete Breite bei b = 40 µm", wert: fit.params[0]! / 40e-6, einheit: "m", anzeige: { einheit: "mm", faktor: 1e3 } } : { fehler: "Die Steigung ist nicht positiv." }),
  },
];

export function statusText(z: EinzelZustand): string {
  if (z.versuch === 1) return z.kq === 0
    ? "Stark gedämpftes Laserlicht trifft auf einen Strahlteiler. Zwei Detektoren zählen, und ein Zähler meldet, wie oft beide gleichzeitig ansprechen."
    : "Eine Quelle erzeugt Photonenpaare. Ein Photon meldet sich am Auslösedetektor, das andere trifft auf den Strahlteiler mit zwei Detektoren.";
  const objekt = OBJEKT[z.quelle]!;
  if (z.rate === K.hell) return "Ohne Graufilter ist das Bild hell: Man sieht ein durchgehendes Helligkeitsmuster und keine einzelnen Treffer.";
  if (einSpalt(z)) return `Nur ein Spalt ist offen. Jedes ${objekt} erzeugt genau einen Treffer an einem zufälligen Ort. Mit vielen Treffern entsteht ein Beugungsbild mit einem breiten mittleren Maximum.`;
  const wo = z.detektor ? `Ein Detektor verrät, durch welchen Spalt das ${objekt} geflogen ist${z.guete < 1 ? " (nicht immer sicher)" : ""}.` : "Niemand kann wissen, durch welchen Spalt das " + objekt + " geflogen ist.";
  const stufe = streifenStufe(z);
  const bild = stufe === "deutlich" ? "Mit vielen Treffern entstehen helle und dunkle Streifen." : stufe === "schwach" ? "Mit vielen Treffern sind die Streifen nur noch schwach zu erkennen." : "Mit vielen Treffern entsteht ein breiter Fleck ohne Streifen.";
  return `Jedes ${objekt} erzeugt genau einen Treffer an einem zufälligen Ort. ${wo} ${bild}`;
}

const allgemein = [
  "Die Wahrscheinlichkeit, ein Objekt an einem Ort zu finden, ist das Quadrat des resultierenden Zeigers. Einzelne Treffer sind zufällig, viele Treffer folgen dieser Wahrscheinlichkeit.",
  "Der Abstand benachbarter Maxima ist $d = \\frac{\\lambda \\cdot a}{g}$.",
];
const um = (v: number) => zahlTex(v * 1e6);
function geraete(zs: SimZustand): { titel: string; absaetze: string[] } {
  const z = normalisiere(zs);
  const titel = "Gerätedaten anzeigen";
  if (z.versuch === 1) return { titel, absaetze: ["Strahlteiler: halbdurchlässiger Würfel, je die Hälfte geht geradeaus und zur Seite. Detektoren: Photodioden, die einzelne Photonen als Impuls melden. Der Koinzidenzzähler zählt, wenn beide Impulse innerhalb des Zeitfensters $\\tau$ ankommen.", "Sprechen A und B unabhängig voneinander an, erwartet man in der Messzeit $T$ rein zufällig $N_{\\mathsf{zuf}} = \\frac{N_{A} \\cdot N_{B} \\cdot \\tau}{T}$ Zusammentreffen. Bei Photonenpaaren zählen nur Zeiten, in denen der Auslösedetektor $T$ anspricht, dann ist $N_{\\mathsf{zuf}} = \\frac{N_{A} \\cdot N_{B}}{N_{T}}$."] };
  const A = aufbau(z);
  const a = A.a >= 1 ? `${zahlTex(A.a)}\\,\\mathsf{m}` : `${zahlTex(A.a * 100)}\\,\\mathsf{cm}`;
  const g = z.quelle >= 3 ? `${zahlTex(A.g * 1e9)}\\,\\mathsf{nm}` : `${um(A.g)}\\,\\mathsf{\\mu m}`;
  const b = z.quelle >= 3 ? `${zahlTex(A.b * 1e9)}\\,\\mathsf{nm}` : `${um(A.b)}\\,\\mathsf{\\mu m}`;
  const extra = z.quelle === 0 ? "Quelle: Laser mit 1 mW, davor Graufilter."
    : z.quelle === 1 ? "Quelle: Elektronenkanone im Vakuum, die Elektronen durchlaufen die Spannung $U$."
      : z.quelle === 2 ? "Quelle: kalte Neutronen aus einem Forschungsreaktor, ein Geschwindigkeitsfilter lässt nur $v$ durch. Masse eines Neutrons: $m = 1{,}675 \\cdot 10^{-27}\\,\\mathsf{kg}$."
        : z.quelle === 3 ? "Quelle: Ofen mit Fulleren, ein Geschwindigkeitsfilter lässt nur $v$ durch. Ein C60-Molekül hat die Masse $720\\,\\mathsf{u}$ mit $1\\,\\mathsf{u} = 1{,}661 \\cdot 10^{-27}\\,\\mathsf{kg}$."
          : "Quelle: Ofen mit einer unbekannten Molekülsorte, ein Geschwindigkeitsfilter lässt nur $v$ durch. Umrechnung: $1\\,\\mathsf{u} = 1{,}661 \\cdot 10^{-27}\\,\\mathsf{kg}$.";
  const spalt = einSpalt(z) ? `Nur ein Spalt ist offen, seine Breite $b$ ist einstellbar.` : `Doppelspalt: Spaltabstand $g = ${g}$, Spaltbreite $b = ${b}$.`;
  return { titel, absaetze: [extra, `${spalt} Der Schirm mit der Kamera steht im Abstand $a = ${a}$.`, ...(einSpalt(z) ? [allgemein[0]!] : allgemein)] };
}

export const EINZELOBJEKTE: SimDef = {
  id: "einzelobjekte",
  titel: "Doppelspalt mit einzelnen Quantenobjekten",
  kuerzel: "S15",
  regler: EINZEL_REGLER,
  spalten: EINZEL_SPALTEN,
  spaltenFuer,
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "nah", name: "Spalt" }, { id: "oben", name: "Von oben" }],
  ansichtName: (zs, id) => (normalisiere(zs).versuch === 1 && id === "nah" ? "Strahlteiler" : undefined),
  auswertungen,
  auswertungGilt: (id, zs) => { const z = normalisiere(zs); return id === "d-U" ? z.quelle === 1 : id === "d-v" ? z.quelle >= 2 : einSpalt(z); },
  messbar: (zs) => normalisiere(zs).versuch === 0,
  start: START,
  daten: geraete(START),
  datenFuer: geraete,
  // Ein anderes Muster oder eine andere Zählrate beginnt die Zählung von vorn: Zeit und Treffer bleiben zusammen (Treffer = Zählrate · Zeit)
  zeit: { ds: () => 0.02, tempo: () => 1, dauer: () => Infinity, schleife: () => false, neustartBei: ["versuch", "quelle", "farbe", "U", "v", "spalt", "bE", "detektor", "guete", "lauf", "rate"] },
  normalisiere: (z) => normalisiere(z) as SimZustand,
  messen(zs, t) {
    const z = normalisiere(zs);
    if (z.versuch === 1) return { ok: false, grund: "Am Strahlteiler liest du die Zähler ab, dort gibt es keine Messtabelle." };
    if (z.quelle === 0 && !einSpalt(z)) return { ok: false, grund: "Für den Abstand der Maxima nimm hier Teilchen mit Masse (Elektronen, Neutronen, Moleküle). Bei Photonen misst du mit nur einem offenen Spalt." };
    if (!einSpalt(z) && kontrast(z) < 0.8) return { ok: false, grund: "Ohne deutliche Streifen lässt sich der Abstand der Maxima nicht messen. Schalte den Detektor aus." };
    if (z.rate === K.hell) return { ok: false, grund: "Dämpfe das Licht mit dem Graufilter, damit die Kamera einzelne Treffer zählt." };
    const treffer = messTreffer(z, t);
    if (!treffer) return { ok: false, grund: "Sammle mehr Treffer: Für diese Einstellung gibt es noch keine. Lass das Muster entstehen und lies dann den Abstand ab." };
    const d = abstandAusTreffern(z, treffer);
    if (!d.ok) return { ok: false, grund: d.grund };
    const s = unsicherheit(z, treffer);
    const id = einSpalt(z) ? "B" : "d";
    const x: Record<string, number> = einSpalt(z) ? { b: z.bE } : z.quelle === 1 ? { U: z.U } : { v: z.v };
    return {
      ok: true,
      werte: { ...x, [id]: d.d, [einSpalt(z) ? "dB" : "dd"]: s },
      // Ablesen am Histogramm: großzügiger als der Rechenfehler, denn das Auge trifft die Maxima nur auf wenige Prozent
      ...(z.ablesen === 1 ? { ablesen: { [id]: { soll: d.d, tol: Math.max(3 * s, (einSpalt(z) ? 0.1 : 0.06) * d.d) } } } : {}),
    };
  },
  // Der Nachweis (Quelle, Detektor) gehört zum Aufbau; Spannung, Geschwindigkeit und Spaltbreite sind die Messgrößen
  aufbau: (zs) => { const z = normalisiere(zs); return `${["photon", "elektron", "neutron", "fulleren", "molekuel"][z.quelle]}|${wegGuete(z)}|${einSpalt(z) ? `1|${z.farbe}` : 0}`; },
  doppelt: (zs, tab) => {
    const z = normalisiere(zs);
    const [id, wert, text] = einSpalt(z) ? ["b", z.bE, `${Math.round(z.bE * 1e6)} µm`] as const : z.quelle === 1 ? ["U", z.U, `${z.U} V`] as const : ["v", z.v, `${z.v} m/s`] as const;
    return tab.zeilen.some((r) => Math.abs((r.werte[id] ?? NaN) - wert) < 1e-9) ? `Für ${text} steht schon eine Messung in der Tabelle. Wähle eine andere Einstellung oder lösche die Zeile.` : null;
  },
  kennzahlen: (zs) => kennzahlen(normalisiere(zs)),
  status: (zs) => statusText(normalisiere(zs)),
};
