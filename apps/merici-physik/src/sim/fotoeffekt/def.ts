// Beschreibung des Fotoeffekt-Versuchs für den Baukasten: Regler für drei Versuche (Hallwachs, Fotozelle, LED), Messspalten (f, U),
// Auswertungen (U gegen f → h und Austrittsarbeit), Zeitverlauf für Elektroskop und Teilchen-Ansicht, Statuszeile, Kennzahlen.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, ReglerDef, SimDef, SimZustand, SpaltenDef } from "../kern/typen";
import { K, START, einsatzspannung, ausgeloest, entlaedt, frequenz, fotostrom, grenzspannung, kathode, kennzahlen, ledBegrenzt, ledLeuchtet, ledStrom, ledVon, linie, normalisiere, spannungAblesen, stromAblesen, stromNull, type FotoZustand } from "./physik";

const nm = (v: number) => String(v).replace(".", ",");

export const FOTO_REGLER: ReglerDef[] = [
  { id: "versuch", art: "wahl", name: "Versuch", optionen: [{ wert: 0, name: "Hallwachs-Versuch" }, { wert: 1, name: "Fotozelle" }, { wert: 2, name: "LED" }], gruppe: "haupt" },
  { id: "negativ", art: "schalter", name: "Ladung der Zinkplatte", an: "negativ", aus: "positiv", wenn: { id: "versuch", in: [0] }, gruppe: "haupt" },
  { id: "lampe", art: "wahl", name: "Lampe", optionen: [{ wert: 0, name: "aus" }, { wert: 1, name: "Glühlampe" }, { wert: 2, name: "Quecksilberlampe" }], wenn: { id: "versuch", in: [0] }, gruppe: "haupt" },
  { id: "glas", art: "schalter", name: "Glasscheibe vor der Lampe", an: "drin", aus: "weg", wenn: { id: "versuch", in: [0] }, gruppe: "haupt" },
  { id: "filter", art: "wahl", name: "Filter (Linie der Quecksilberlampe)", optionen: K.linien.map((l, i) => ({ wert: i, name: `${nm(l.nm)} nm` })), wenn: { id: "versuch", in: [1] }, gruppe: "haupt" },
  { id: "kathode", art: "wahl", name: "Kathode der Fotozelle", optionen: K.kathoden.map((k, i) => ({ wert: i, name: k.name })), wenn: { id: "versuch", in: [1] }, gruppe: "haupt" },
  { id: "Uc", art: "regler", symbol: "U_G", name: "Gegenspannung", einheit: "V", min: K.ucMin, max: K.ucMax, schritt: 0.01, stellen: 2, wenn: { id: "versuch", in: [1] }, gruppe: "haupt" },
  { id: "I", art: "regler", symbol: "I", name: "Helligkeit der Lampe in Prozent", einheit: "%", min: 10, max: 100, schritt: 10, stellen: 0, wenn: { id: "versuch", in: [0, 1] }, gruppe: "haupt" },
  { id: "led", art: "wahl", name: "Farbe der LED", optionen: K.leds.map((l, i) => ({ wert: i, name: l.name })), wenn: { id: "versuch", in: [2] }, gruppe: "haupt" },
  { id: "Ul", art: "regler", symbol: "U", name: "Spannung an der LED", einheit: "V", min: 0, max: 3.5, schritt: 0.01, stellen: 2, wenn: { id: "versuch", in: [2] }, gruppe: "haupt" },
  { id: "ablesefehler", art: "schalter", name: "Ablesefehler von 0,02 V", an: "an", aus: "aus", gruppe: "fehler" },
];

export const FOTO_SPALTEN: SpaltenDef[] = [
  { id: "f", symbol: "f", name: "Frequenz des Lichts", einheit: "THz", faktor: 1e-12, stellen: 1 },
  { id: "U", symbol: "U", name: "Grenzspannung bei der Fotozelle, Einsatzspannung bei der LED", einheit: "V", faktor: 1, stellen: 2 },
];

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

const auswertungen: AuswertungDef[] = [
  geradeUF(
    "UG-f-h", "$U$ gegen $f$: Wirkungsquantum",
    "Aus $e \\cdot U = h \\cdot f - W_{\\mathrm{A}}$ folgt $U = \\frac{h}{e} \\cdot f - \\frac{W_{\\mathrm{A}}}{e}$. Das ist eine Gerade mit der Steigung $\\frac{h}{e}$. Die Tabelle nennt die Frequenz in $\\mathsf{THz}$, das Diagramm in $\\mathsf{PHz}$. Es gilt $1\\,\\mathsf{PHz} = 1000\\,\\mathsf{THz}$.",
    (fit: Fit) => (fit.params[0]! > 0 ? { symbol: "h", name: "plancksches Wirkungsquantum", wert: fit.params[0]! * K.e, einheit: "J·s" } : nichtPositiv),
  ),
  geradeUF(
    "UG-f-W", "$U$ gegen $f$: Austrittsarbeit",
    "Aus $e \\cdot U = h \\cdot f - W_{\\mathrm{A}}$ folgt: Der Achsenabschnitt der Geraden ist $-\\frac{W_{\\mathrm{A}}}{e}$. Die Gerade schneidet die $f$-Achse bei der Grenzfrequenz $f_{0} = \\frac{W_{\\mathrm{A}}}{h}$. Das gilt für die Fotozelle. Bei der LED liegt der Achsenabschnitt nahe bei null und hat keine Bedeutung als Austrittsarbeit.",
    (fit: Fit) => (fit.params[0]! > 0 && fit.params[1]! > -0.5 ? { fehler: "Der Achsenabschnitt liegt nahe bei null. So ist es bei der LED: Dort ist er keine Austrittsarbeit. Für die Austrittsarbeit miss an der Fotozelle." } : fit.params[0]! > 0 && fit.params[1]! < 0 ? { symbol: "W_{\\mathrm{A}}", name: "Austrittsarbeit", wert: -fit.params[1]! * K.e, einheit: "J", anzeige: { einheit: "eV", faktor: 1 / K.e } } : { fehler: "Der Achsenabschnitt der Geraden ist nicht negativ. Nimm mehr Messwerte bei verschiedenen Frequenzen auf." }),
  ),
];

export function statusText(z: FotoZustand): string {
  if (z.versuch === 0) {
    if (z.lampe === 0) return "Die Lampe ist aus. Das Elektroskop behält seine Ladung.";
    if (z.lampe === 1) return "Die Glühlampe sendet nur sichtbares Licht. Es löst aus der Zinkplatte keine Elektronen aus, auch wenn es sehr hell ist: Das Elektroskop behält seine Ladung.";
    if (z.glas) return "Die Glasscheibe hält das ultraviolette Licht der Quecksilberlampe ab. Das Elektroskop behält seine Ladung.";
    return entlaedt(z)
      ? "Das UV-Licht trifft die negativ geladene Zinkplatte und löst Elektronen aus ihr heraus: Das Elektroskop entlädt sich."
      : "Das UV-Licht löst Elektronen aus der Platte, aber die positiv geladene Platte zieht sie sofort wieder zurück. Das Elektroskop behält seine Ladung.";
  }
  if (z.versuch === 1) {
    if (!ausgeloest(z)) return `Das Licht der Linie bei ${nm(linie(z).nm)} nm löst aus der ${kathode(z).name}-Kathode keine Elektronen aus. Es fließt kein Fotostrom, auch wenn du die Lampe heller stellst.`;
    const I = stromAblesen(fotostrom(z));
    return `Das Licht löst aus der ${kathode(z).name}-Kathode Elektronen aus. ${I === 0 ? "Die Gegenspannung bremst alle Elektronen: Der Fotostrom ist null." : z.Uc > 0 ? "Die Gegenspannung bremst die Elektronen, nur die schnellsten erreichen die Anode." : "Alle ausgelösten Elektronen erreichen die Anode."} Die Helligkeit ändert die Zahl der Elektronen, aber nicht ihre größte Energie.`;
  }
  if (ledBegrenzt(z)) return `Die Strombegrenzung der Quelle greift: Der Strom bleibt bei ${K.iLedMax} mA, die Spannung an der LED steigt nicht weiter. Stelle die Spannung kleiner, bis die ${ledVon(z).name}e LED gerade eben leuchtet.`;
  return ledLeuchtet(z)
    ? `Die ${ledVon(z).name}e LED leuchtet gerade eben: Der Strom setzt ein.`
    : `Die ${ledVon(z).name}e LED bleibt noch dunkel. Erhöhe die Spannung, bis sie gerade eben leuchtet.`;
}

export const FOTOEFFEKT: SimDef = {
  id: "fotoeffekt",
  titel: "Fotoeffekt und plancksches Wirkungsquantum",
  kuerzel: "S6",
  regler: FOTO_REGLER,
  spalten: FOTO_SPALTEN,
  ansichten: [{ id: "aufbau", name: "Aufbau" }],
  auswertungen,
  start: START,
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Ein Photon der Frequenz $f$ hat die Energie $E = h \\cdot f$. Löst es ein Elektron aus einem Metall, braucht es dafür mindestens die Austrittsarbeit $W_{\\mathrm{A}}$. Die größte kinetische Energie des Elektrons ist $E_{\\mathrm{max}} = h \\cdot f - W_{\\mathrm{A}}$ (Einstein).",
      "Bei der Gegenfeldmethode bremst die Gegenspannung die Elektronen. Der Strom wird null, wenn $e \\cdot U_{\\mathrm{G}} = E_{\\mathrm{max}}$ ist, also $e \\cdot U_{\\mathrm{G}} = h \\cdot f - W_{\\mathrm{A}}$. Eine hellere Lampe liefert mehr Photonen und damit mehr Elektronen, aber $U_{\\mathrm{G}}$ bleibt gleich. Der Verlauf des Stroms zwischen null und $U_{\\mathrm{G}}$ ist in der Simulation ein vereinfachtes Modell (gesichert sind $U_{\\mathrm{G}}$ und der Sättigungsstrom).",
      "Die Quecksilberlampe hat Linien bei 365 nm, 404,7 nm, 435,8 nm, 546,1 nm und 578 nm. Für die Frequenz gilt $f = \\frac{c}{\\lambda}$ mit $c = 3{,}00 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$. Die Kathoden bestehen aus Cäsium, Rubidium und Kalium; bei „Material X“ kennst du die Austrittsarbeit nicht.",
      "Bei der LED setzt der Strom bei der Einsatzspannung $U_{\\mathrm{E}}$ ein. Sie liegt knapp unter $\\frac{h \\cdot f}{e}$, wobei $f$ die Frequenz des abgestrahlten Lichts ist. Trägst du $U_{\\mathrm{E}}$ gegen $f$ auf, bekommst du wieder eine Gerade mit der Steigung $\\frac{h}{e}$.",
    ],
  },
  buehne: () => false,
  zeit: { ds: () => 0.02, tempo: () => 1, dauer: () => Infinity, schleife: () => false, neustartBei: ["negativ", "versuch"] },
  normalisiere: (z) => normalisiere(z) as SimZustand,
  // Beim Hallwachs-Versuch gibt es keine Messreihe: kein Messen-Knopf, keine Tabelle
  messbar: (z) => normalisiere(z).versuch !== 0,
  messen(zs) {
    const z = normalisiere(zs);
    if (z.versuch === 0) return { ok: false, grund: "Beim Hallwachs-Versuch gibt es keine Messreihe. Wechsle zur Fotozelle oder zur LED." };
    if (z.versuch === 1) {
      if (!ausgeloest(z)) return { ok: false, grund: "Bei dieser Linie und dieser Kathode fließt kein Fotostrom." };
      if (!stromNull(z)) return { ok: false, grund: "Der Fotostrom ist noch nicht null. Erhöhe die Gegenspannung, bis die Anzeige 0 zeigt." };
      // Messwert ist die Gegenspannung, bei der der Strom gerade null wird; weit darüber ist der Strom auch null, aber der Wert falsch
      if (z.Uc > grenzspannung(z) + K.ablese + 1e-9) return { ok: false, grund: "Verringere die Gegenspannung, bis der Strom gerade null wird." };
      return { ok: true, werte: { f: frequenz(linie(z).nm), U: spannungAblesen(z) } };
    }
    const I = ledStrom(z);
    if (I < K.iLed * 0.7 || I > K.iLed * 1.4) return { ok: false, grund: "Die LED leuchtet noch nicht gerade eben. Stelle die Spannung so ein, dass der Strom bei etwa 0,1 mA liegt." };
    return { ok: true, werte: { f: frequenz(ledVon(z).nm), U: spannungAblesen(z) } };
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
