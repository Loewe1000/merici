// Beschreibung des Fotoeffekt-Versuchs für den Baukasten: Regler für drei Versuche (Hallwachs, Fotozelle, LED), Messspalten (f, U),
// Auswertungen (U gegen f → h und Austrittsarbeit), Zeitverlauf für Elektroskop und Teilchen-Ansicht, Statuszeile, Kennzahlen.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, ReglerDef, SimDef, SimZustand, SpaltenDef } from "../kern/typen";
import { K, START, einsatzspannung, ausgeloest, frequenz, grenzspannung, fotostrom, stromAblesen, kathode, kennzahlen, ledBegrenzt, ledLeuchtet, ledStrom, ledVon, linie, normalisiere, spannungAblesen, stromNull, type FotoZustand } from "./physik";

const nm = (v: number) => String(v).replace(".", ",");

export const FOTO_REGLER: ReglerDef[] = [
  { id: "versuch", art: "wahl", name: "Versuch", optionen: [{ wert: 0, name: "Hallwachs-Versuch" }, { wert: 1, name: "Fotozelle" }, { wert: 2, name: "LED" }], gruppe: "haupt" },
  { id: "negativ", art: "schalter", name: "Ladung der Zinkplatte", kurz: "Ladung der Platte", an: "negativ", aus: "positiv", wenn: { id: "versuch", in: [0] }, gruppe: "haupt" },
  { id: "lampe", art: "wahl", name: "Lampe", optionen: [{ wert: 0, name: "aus" }, { wert: 1, name: "Glühlampe" }, { wert: 2, name: "Quecksilberlampe" }], wenn: { id: "versuch", in: [0] }, gruppe: "haupt" },
  { id: "glas", art: "schalter", name: "Glasscheibe vor der Lampe", kurz: "Glasscheibe", an: "drin", aus: "weg", wenn: { id: "versuch", in: [0] }, gruppe: "haupt" },
  { id: "filter", art: "wahl", name: "Filter (Linie der Quecksilberlampe)", kurz: "Filter", optionen: K.linien.map((l, i) => ({ wert: i, name: `${nm(l.nm)} nm` })), wenn: { id: "versuch", in: [1] }, gruppe: "haupt" },
  { id: "kathode", art: "wahl", name: "Kathode der Fotozelle", kurz: "Kathode", optionen: K.kathoden.map((k, i) => ({ wert: i, name: k.name })), wenn: { id: "versuch", in: [1] }, gruppe: "haupt" },
  { id: "Uc", art: "regler", symbol: "U_G", name: "Gegenspannung", einheit: "V", min: K.ucMin, max: K.ucMax, schritt: 0.01, stellen: 2, wenn: { id: "versuch", in: [1] }, gruppe: "haupt", zahlVerbergen: (z) => z.ablesen === 1 },
  { id: "I", art: "regler", symbol: "I", name: "Helligkeit der Lampe in Prozent", kurz: "Helligkeit", einheit: "%", min: 10, max: 100, schritt: 10, stellen: 0, wenn: { id: "versuch", in: [0, 1] }, gruppe: "haupt" },
  { id: "Ul", art: "regler", symbol: "U", name: "Spannung an der LED", einheit: "V", min: 0, max: 3.5, schritt: 0.01, stellen: 2, wenn: { id: "versuch", in: [2] }, gruppe: "haupt", zahlVerbergen: (z) => z.ablesen === 1 },
  { id: "led", art: "wahl", name: "Farbe der LED", optionen: K.leds.map((l, i) => ({ wert: i, name: l.name })), wenn: { id: "versuch", in: [2] }, gruppe: "haupt" },
  { id: "ablesefehler", art: "schalter", name: "Ablesefehler von 0,02 V", kurz: "Ablesefehler", an: "an", aus: "aus", gruppe: "fehler" },
  // Wie die Spannung in die Tabelle kommt: Das Level legt es fest und sperrt es. Der Regler erscheint nur dort, wo das Kind abliest.
  { id: "ablesen", art: "wahl", name: "Messwerte", gruppe: "zusatz", versteckt: true, wenn: { id: "ablesen", in: [1] }, optionen: [{ wert: 0, name: "werden eingetragen" }, { wert: 1, name: "am Gerät ablesen" }] },
];

export const FOTO_SPALTEN: SpaltenDef[] = [
  { id: "f", symbol: "f", name: "Frequenz des Lichts", einheit: "THz", faktor: 1e-12, stellen: 1 },
  { id: "U", symbol: "U", name: "Grenzspannung bei der Fotozelle, Einsatzspannung bei der LED", einheit: "V", faktor: 1, stellen: 2, ablesart: "instrument", ableseHinweis: "Lies die Spannung am Spannungsmesser ab und trag sie ein." },
];

/** LED: Der Strom beim Ablesen steht mit in der Tabelle, damit man sieht, ob immer beim selben Kriterium abgelesen wurde */
const SPALTE_I: SpaltenDef = { id: "I", symbol: "I", name: "Stromstärke beim Ablesen", einheit: "mA", faktor: 1000, stellen: 2 };
/** Ströme in mA, bei denen eine Ablesung der Einsatzspannung angenommen wird (etwa 0,1 mA ist üblich, bis gut 1 mA kann man zum Vergleich ablesen) */
const I_MIN = 0.05, I_MAX = 1.2;

const SPALTEN_ABLESEN: SpaltenDef[] = FOTO_SPALTEN.map((s) => (s.id === "U" ? { ...s, modus: "ablesen" as const } : s));
/** Toleranz der Ablesung in V: Fotozelle (Zeiger, Teilstriche 0,02 V) und LED (Ziffernanzeige) */
export const TOL_U_ZELLE = 0.011;
export const TOL_U_LED = 0.006;

const geradeUF = (id: string, titel: string, hinweis: string, ergebnis: AuswertungDef["ergebnis"]): AuswertungDef => ({
  id, titel, hinweis,
  x: { symbol: "f", einheit: "PHz", faktor: 1e-15 },
  y: { symbol: "U", einheit: "V", faktor: 1 },
  steigungEinheit: "V/PHz",
  modell: "linear",
  punkte: (zeilen) => zeilen.map((z) => [z.werte.f!, z.werte.U!] as [number, number]),
  ergebnis,
});

const nichtPositiv = { fehler: "Die Steigung ist nicht positiv. Miss die Spannung bei mehreren verschiedenen Frequenzen." };

const hFuerFit = (fit: Fit) => (fit.params[0]! > 0 ? { symbol: "h", name: "plancksches Wirkungsquantum", wert: fit.params[0]! * K.e, einheit: "J·s" } : nichtPositiv);

const auswertungen: AuswertungDef[] = [
  geradeUF(
    "UG-f-h", "$U$ gegen $f$: Wirkungsquantum",
    "Aus $e \\cdot U = h \\cdot f - W_{\\mathrm{A}}$ folgt $U = \\frac{h}{e} \\cdot f - \\frac{W_{\\mathrm{A}}}{e}$. Das ist eine Gerade mit der Steigung $\\frac{h}{e}$. Die Tabelle nennt die Frequenz in $\\mathsf{THz}$, das Diagramm in $\\mathsf{PHz}$. Es gilt $1\\,\\mathsf{PHz} = 1000\\,\\mathsf{THz}$. Rechne in zwei Schritten: Die Steigung mal $10^{-15}$ ergibt $\\frac{h}{e}$ in $\\mathsf{\\frac{V}{Hz}}$, das mal $e$ ergibt $h$. Streuen die Punkte stark, hast du nicht immer beim selben Kriterium abgelesen.",
    hFuerFit,
  ),
  geradeUF(
    "UG-f-W", "$U$ gegen $f$: Austrittsarbeit",
    "Aus $e \\cdot U = h \\cdot f - W_{\\mathrm{A}}$ folgt: Der Achsenabschnitt der Geraden ist $-\\frac{W_{\\mathrm{A}}}{e}$. Die Gerade schneidet die $f$-Achse bei der Grenzfrequenz $f_{0} = \\frac{W_{\\mathrm{A}}}{h}$. Das gilt für die Fotozelle. Bei der LED liegt der Achsenabschnitt nahe bei null und hat keine Bedeutung als Austrittsarbeit.",
    (fit: Fit) => (fit.params[0]! > 0 && fit.params[1]! > -0.5 ? { fehler: "Der Achsenabschnitt liegt nahe bei null. So ist es bei der LED: Dort ist er keine Austrittsarbeit. Für die Austrittsarbeit miss an der Fotozelle." } : fit.params[0]! > 0 && fit.params[1]! < 0 ? { symbol: "W_{\\mathrm{A}}", name: "Austrittsarbeit", wert: -fit.params[1]! * K.e, einheit: "J", anzeige: { einheit: "eV", faktor: 1 / K.e } } : { fehler: "Der Achsenabschnitt der Geraden ist nicht negativ. Nimm mehr Messwerte bei verschiedenen Frequenzen auf." }),
  ),
  geradeUF(
    "UE-f-h", "$U_{\\mathrm{E}}$ gegen $f$: LEDs",
    "Jede LED gibt eine Messung. Trage die Einsatzspannung gegen die Frequenz auf. Wenn $e \\cdot U_{\\mathrm{E}}$ ungefähr die Energie eines Photons ist und diese proportional zu $f$ ist, liegen die Punkte auf einer Geraden mit der Steigung $\\frac{h}{e}$. Es gilt $1\\,\\mathsf{PHz} = 1000\\,\\mathsf{THz}$. Rechne in zwei Schritten: Die Steigung mal $10^{-15}$ ergibt $\\frac{h}{e}$ in $\\mathsf{\\frac{V}{Hz}}$, das mal $e$ ergibt $h$. Streuen die Punkte stark, vergleiche die Spalte mit den Strömen.",
    hFuerFit,
  ),
];

export function statusText(z: FotoZustand): string {
  // Nur das, was zu sehen ist: Die Deutung ist Sache des Kindes (und die Vorhersagen dürfen nicht vorweggenommen werden)
  if (z.versuch === 0) {
    if (z.lampe === 0) return "Die Lampe ist aus. Am Elektroskop steht die Zinkplatte mit ihrer Ladung.";
    const lampe = z.lampe === 1 ? "Die Glühlampe" : "Die Quecksilberlampe";
    return `${lampe} leuchtet auf die Zinkplatte${z.glas ? ", davor steht die Glasscheibe" : ""}. Beobachte den Zeiger des Elektroskops.`;
  }
  if (z.versuch === 1) return `Das Licht der Quecksilberlampe fällt durch den Filter auf die ${kathode(z).name}-Kathode. Beobachte den Strommesser.`;
  if (ledBegrenzt(z)) return `Die Strombegrenzung der Quelle greift: Der Strom bleibt bei ${K.iLedMax} mA, die Spannung an der LED steigt nicht weiter.`;
  return ledLeuchtet(z) ? `Die ${ledVon(z).name}e LED leuchtet.` : `Die ${ledVon(z).name}e LED bleibt dunkel.`;
}

export const FOTOEFFEKT: SimDef = {
  id: "fotoeffekt",
  titel: "Fotoeffekt und plancksches Wirkungsquantum",
  kuerzel: "S6",
  regler: FOTO_REGLER,
  spalten: FOTO_SPALTEN,
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "messblick", name: "Messgeräte" }],
  ansichtName: (z, id) => (id === "messblick" && normalisiere(z).versuch === 0 ? "Elektroskop" : undefined),
  auswertungen,
  start: START,
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Die Quecksilberlampe hat Linien bei 365 nm, 404,7 nm, 435,8 nm, 546,1 nm und 578 nm. Jeder Filter des Filterrads lässt eine Linie durch. Für die Frequenz gilt $f = \\frac{c}{\\lambda}$ mit $c = 3{,}00 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$. Die Elementarladung ist $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$.",
      "Leuchtdioden strahlen am stärksten bei: rot 630 nm, gelb 590 nm, grün 525 nm, blau 470 nm, violett 405 nm. Die Quelle begrenzt den Strom auf 20 mA.",
    ],
  },
  datenFuer: (zs) => {
    const z = normalisiere(zs);
    const titel = "Gerätedaten anzeigen";
    if (z.versuch === 2) return { titel, absaetze: ["Leuchtdioden strahlen am stärksten bei diesen Wellenlängen: rot 630 nm, gelb 590 nm, grün 525 nm, blau 470 nm, violett 405 nm.", "Für die Frequenz gilt $f = \\frac{c}{\\lambda}$ mit $c = 3{,}00 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$. Die Elementarladung ist $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$.", "Die Quelle begrenzt den Strom auf 20 mA, damit die LED nicht zerstört wird."] };
    if (z.versuch === 1) return { titel, absaetze: ["Die Quecksilberlampe hat Linien bei 365 nm, 404,7 nm, 435,8 nm, 546,1 nm und 578 nm. Jeder Filter des Filterrads lässt eine Linie durch.", "Für die Frequenz gilt $f = \\frac{c}{\\lambda}$ mit $c = 3{,}00 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$. Die Elementarladung ist $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$.", "Der Messverstärker zeigt den Strom der Fotozelle in $\\mathsf{nA}$. Die Gegenspannung liefert ein eigenes Netzgerät."] };
    return { titel, absaetze: ["Auf dem Elektroskop sitzt eine frisch geschmirgelte Zinkplatte.", "Zur Wahl stehen eine Glühlampe (sichtbares Licht und Wärmestrahlung) und eine Quecksilberlampe (sichtbares Licht und ultraviolettes Licht). Die Glasscheibe ist gewöhnliches Fensterglas."] };
  },
  auswertungGilt: (id, zs) => (normalisiere(zs).versuch === 2 ? id === "UE-f-h" : id !== "UE-f-h"),
  buehne: () => true,
  zeit: { ds: () => 0.02, tempo: () => 1, dauer: () => Infinity, schleife: () => false, neustartBei: ["negativ", "versuch"] },
  normalisiere: (z) => normalisiere(z) as SimZustand,
  spaltenFuer(zs) {
    const z = normalisiere(zs);
    // Im jeweiligen Versuch heißt die Spannung nur so, wie sie dort heißt (Grenzspannung kommt im LED-Versuch nicht vor)
    const name = z.versuch === 2 ? "Einsatzspannung" : "Grenzspannung";
    const spalten = (z.ablesen === 1 ? SPALTEN_ABLESEN : FOTO_SPALTEN).map((s) => (s.id === "U" ? { ...s, name } : s));
    return z.versuch === 2 ? [...spalten, SPALTE_I] : spalten;
  },
  // Beim Hallwachs-Versuch gibt es keine Messreihe: kein Messen-Knopf, keine Tabelle
  messbar: (z) => normalisiere(z).versuch !== 0,
  messen(zs) {
    const z = normalisiere(zs);
    if (z.versuch === 0) return { ok: false, grund: "Beim Hallwachs-Versuch gibt es keine Messreihe. Wechsle zur Fotozelle oder zur LED." };
    if (z.versuch === 1) {
      if (!ausgeloest(z)) return { ok: false, grund: "Bei dieser Linie und dieser Kathode fließt kein Fotostrom." };
      if (!stromNull(z)) return { ok: false, grund: `Der Strommesser zeigt noch ${stromAblesen(fotostrom(z)).toFixed(3).replace(".", ",")} nA. Die Grenzspannung ist erst erreicht, wenn er 0 zeigt.` };
      // Messwert ist die Gegenspannung, bei der der Strom gerade null wird; weit darüber ist der Strom auch null, aber der Wert falsch
      if (z.Uc > grenzspannung(z) + K.ueberdreht + 1e-9) return { ok: false, grund: "Der Strom ist schon länger null. Dreh zurück, bis er gerade wieder fließt, und dann nur bis zur ersten Null." };
      const U = spannungAblesen(z);
      const werte: Record<string, number> = { f: frequenz(linie(z).nm), U };
      return { ok: true, werte, ablesen: { U: { soll: U, tol: TOL_U_ZELLE } } };
    }
    const I = ledStrom(z);
    if (I < I_MIN - 1e-12) return { ok: false, grund: "Noch zu wenig Strom: Die LED leuchtet noch nicht sichtbar. Dreh etwas höher." };
    if (I > I_MAX + 1e-12) return { ok: false, grund: "Schon viel zu viel Strom: Die LED leuchtet hell. Dreh zurück, bis sie gerade eben leuchtet, also bei etwa 0,1 mA." };
    const U = spannungAblesen(z);
    return { ok: true, werte: { f: frequenz(ledVon(z).nm), U, I: I / 1000 }, ablesen: { U: { soll: U, tol: TOL_U_LED } } };
  },
  /** Fotozelle: Zeilen gelten je Kathode (die Linie ist die Messgröße); LED: die Farbe ist die Messgröße; Hallwachs hat keine Messreihe */
  aufbau(zs) {
    const z = normalisiere(zs);
    return z.versuch === 1 ? `zelle|${z.kathode}` : z.versuch === 2 ? "led" : "hallwachs";
  },
  doppelt(zs, tab, m) {
    const z = normalisiere(zs);
    if (z.versuch === 0 || !tab.zeilen.some((r) => Math.abs((r.werte.f ?? NaN) - m.f!) < 1e3 && Math.abs((r.werte.U ?? NaN) - m.U!) < 1e-9)) return null;
    return z.versuch === 1
      ? `Für die Linie bei ${nm(linie(z).nm)} nm steht schon dieselbe Messung in der Tabelle. Wähle einen anderen Filter oder lösche die Zeile.`
      : `Für die ${ledVon(z).name}e LED steht schon dieselbe Messung in der Tabelle. Wähle eine andere LED-Farbe oder lösche die Zeile.`;
  },
  kennzahlen: (zs) => {
    const z = normalisiere(zs);
    const k = kennzahlen(z);
    const ug = grenzspannung(z);
    k.ucZuUg = z.versuch === 1 && ug > 0 ? z.Uc / ug : 0;
    k.einsatzSoll = z.versuch === 2 ? einsatzspannung(z) : 0;
    return k;
  },
  status: (zs) => statusText(normalisiere(zs)),
};
