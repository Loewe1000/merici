// Beschreibung der Simulation „Schall messen“: Mikrofon am Oszilloskop (Stimmgabel, Tongenerator, Instrumente, Geräusche) und
// zwei Mikrofone mit Kurzzeitmesser (Laufzeit in Luft, Wasser, Aluminium).
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, MessErgebnis, ReglerDef, SimDef, SpaltenDef } from "../kern/typen";
import { ANSCHLAGEN, MEDIEN, QUELLEN, SPANNUNGEN, START, ZEITEN, amplitude, grundfrequenz, kennung, laufzeit, normalisiere, pegel, type AkustikZustand } from "./physik";

const de = (v: number) => String(v).replace(".", ",");
const optionen = (namen: readonly string[]) => namen.map((name, wert) => ({ wert, name }));
const SCHIRM = { id: "versuch", in: [0] };
const LAUF = { id: "versuch", in: [1] };

const REGLER: ReglerDef[] = [
  { id: "versuch", art: "wahl", name: "Versuch", versteckt: true, optionen: optionen(["Schwingungsbild", "Laufzeit"]) },
  { id: "quelle", art: "wahl", name: "Schallquelle", kurz: "Quelle", optionen: optionen(QUELLEN), wenn: SCHIRM },
  { id: "gabel", art: "wahl", name: "Stimmgabel", kurz: "Gabel", optionen: optionen(["a′, 440 Hz", "Gabel X"]), wenn: [SCHIRM, { id: "quelle", in: [0] }] },
  { id: "anschlag", art: "wahl", name: "Anschlag", optionen: optionen(["leicht", "kräftig"]), wenn: [SCHIRM, { id: "quelle", in: [0] }] },
  { id: "f", art: "regler", symbol: "f", name: "Frequenz am Tongenerator", kurz: "Frequenz", einheit: "Hz", min: 50, max: 2000, schritt: 5, stellen: 0, wenn: [SCHIRM, { id: "quelle", in: [1] }] },
  { id: "u", art: "regler", name: "Ausgang am Tongenerator", kurz: "Ausgang", einheit: "%", min: 10, max: 100, schritt: 5, stellen: 0, wenn: [SCHIRM, { id: "quelle", in: [1] }] },
  { id: "tb", art: "wahl", name: "Zeit je Kästchen", kurz: "Zeit je Kästchen", optionen: ZEITEN.map((w) => ({ wert: w, name: `${de(w)} ms` })), wenn: SCHIRM },
  { id: "vd", art: "wahl", name: "Spannung je Kästchen", kurz: "Volt je Kästchen", optionen: SPANNUNGEN.map((w) => ({ wert: w, name: `${de(w)} V` })), wenn: SCHIRM },
  { id: "n", art: "regler", symbol: "n", name: "Anzahl der Schwingungen, über die du abliest", kurz: "Schwingungen", min: 1, max: 8, schritt: 1, stellen: 0, wenn: [SCHIRM, { id: "ablesen", in: [1] }] },
  { id: "medium", art: "wahl", name: "Stoff zwischen den Mikrofonen", kurz: "Stoff", optionen: optionen(MEDIEN), wenn: LAUF },
  { id: "s", art: "regler", symbol: "s", name: "Abstand der Mikrofone", kurz: "Abstand", einheit: "m", min: 0.2, max: 2, schritt: 0.05, stellen: 2, wenn: LAUF },
  { id: "temp", art: "regler", symbol: "ϑ", name: "Temperatur der Luft", kurz: "Temperatur", einheit: "°C", min: 0, max: 40, schritt: 1, stellen: 0, wenn: [LAUF, { id: "medium", in: [0] }] },
  { id: "ablesen", art: "wahl", name: "Messen am Schirm", versteckt: true, optionen: optionen(["aus", "an"]) },
  { id: "ziel", art: "wahl", name: "Vorlage", versteckt: true, optionen: optionen(["aus", "500 Hz", "Grundton"]) },
  { id: "spektrum", art: "wahl", name: "Frequenzanalyse", versteckt: true, optionen: optionen(["aus", "an"]) },
  { id: "pegel", art: "wahl", name: "Schallpegelmesser", versteckt: true, optionen: optionen(["aus", "an"]) },
  { id: "lauf", art: "regler", name: "Durchgang", versteckt: true, min: 1, max: 100000, schritt: 1 },
  { id: "gemessen", art: "regler", name: "Klappe geschlagen", versteckt: true, min: 0, max: 3000000, schritt: 1 },
  // die Messung davor (Einstellung und Durchgang), damit der Kurzzeitmesser zum Vergleichen beide zeigt
  { id: "alt", art: "regler", name: "Messung davor", versteckt: true, min: 0, max: 3000000, schritt: 1 },
  { id: "altlauf", art: "regler", name: "Durchgang davor", versteckt: true, min: 1, max: 100000, schritt: 1 },
];

const SP: Record<string, SpaltenDef> = {
  n: { id: "n", symbol: "n", name: "Anzahl der Schwingungen", einheit: "", faktor: 1, stellen: 0 },
  tb: { id: "tb", symbol: "Z", name: "Zeit je Kästchen", einheit: "ms", faktor: 1000, stellen: 1 },
  x: { id: "x", symbol: "k", name: "Breite in Kästchen", einheit: "", faktor: 1, stellen: 1, modus: "ablesen", ablesart: "allgemein", ableseHinweis: "Fang ganz links an und zähle so viele ganze Schwingungen ab, wie in der ersten Spalte der Zeile steht. Wie viele Kästchen ist es bis dahin? Ein kleiner Strich auf der Mittellinie ist 0,2 Kästchen." },
  s: { id: "s", symbol: "s", name: "Abstand der Mikrofone", einheit: "m", faktor: 1, stellen: 2 },
  dt: { id: "dt", symbol: "Δt", tex: "\\Delta t", name: "Laufzeit", einheit: "ms", faktor: 1000, stellen: 3 },
};
const S_SCHIRM = [SP.n!, SP.tb!, SP.x!];
const S_LAUF = [SP.s!, SP.dt!];

const auswertungen: AuswertungDef[] = [
  {
    id: "t-n",
    titel: "Zeit gegen Anzahl der Schwingungen",
    hinweis: "Die Zeit für $n$ Schwingungen ist $t = k \\cdot Z$: Kästchen mal Zeit je Kästchen. Die Steigung der Ursprungsgeraden ist die Zeit für eine Schwingung, also $T$.",
    x: { symbol: "n", einheit: "", faktor: 1 },
    y: { symbol: "t", einheit: "ms", faktor: 1000 },
    steigungEinheit: "ms",
    modell: "proportional",
    punkte: (zeilen) => zeilen.map((z) => [z.werte.n!, z.werte.x! * z.werte.tb!] as [number, number]),
    ergebnis: (fit: Fit) => (fit.params[0]! > 0 ? { symbol: "f", name: "Frequenz", wert: 1 / fit.params[0]!, einheit: "Hz" } : { fehler: "Die Steigung lässt sich nicht bestimmen. Prüfe deine Ablesungen." }),
  },
  {
    id: "s-t",
    titel: "Abstand gegen Laufzeit",
    hinweis: "Trage den Abstand $s$ über der Laufzeit $\\Delta t$ auf. Die Steigung der Geraden ist der Weg je Zeit, also die Schallgeschwindigkeit $c$.",
    x: { symbol: "Δt", tex: "\\Delta t", einheit: "ms", faktor: 1000 },
    // Weg in mm über Zeit in ms: Die angezeigte Steigung ist dann direkt der Wert in m/s
    y: { symbol: "s", einheit: "mm", faktor: 1000 },
    steigungEinheit: "m/s",
    modell: "linear",
    konstant: ["medium", "temp"],
    punkte: (zeilen) => zeilen.map((z) => [z.werte.dt!, z.werte.s!] as [number, number]),
    ergebnis: (fit: Fit) => (fit.params[0]! > 0 ? { symbol: "c", name: "Schallgeschwindigkeit", wert: fit.params[0]!, einheit: "m/s" } : { fehler: "Die Laufzeit muss mit dem Abstand wachsen. Miss bei verschiedenen Abständen." }),
  },
];

export function statusText(z: AkustikZustand): string {
  if (z.versuch === 1) return `Zwei Mikrofone stehen ${de(z.s)} m voneinander entfernt. Dazwischen ist ${MEDIEN[z.medium]}. Ein Kurzzeitmesser ist angeschlossen.`;
  return `Ein Mikrofon nimmt den Schall auf (${QUELLEN[z.quelle]}). Das Oszilloskop zeichnet die Spannung über der Zeit.`;
}

export const AKUSTIK: SimDef = {
  id: "akustik",
  titel: "Schall mit Mikrofon und Oszilloskop",
  kuerzel: "S25",
  regler: REGLER,
  spalten: [...S_SCHIRM, ...S_LAUF],
  spaltenFuer: (zs) => (normalisiere(zs).versuch === 1 ? S_LAUF : S_SCHIRM),
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "nah", name: "Nah" }],
  messbar: (zs) => { const z = normalisiere(zs); return z.versuch === 1 || z.ablesen === 1; },
  auswertungen,
  auswertungGilt: (id, zs) => (normalisiere(zs).versuch === 1 ? id === "s-t" : id === "t-n"),
  start: START,
  normalisiere: (z) => normalisiere(z),
  aufbau: (zs) => { const z = normalisiere(zs); return z.versuch === 1 ? "lauf" : `schirm|${z.quelle}|${z.quelle === 0 ? z.gabel : z.quelle === 1 ? z.f : 0}`; },
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Das Mikrofon macht aus den Druckschwankungen der Luft eine elektrische Spannung. Das Speicheroszilloskop zeichnet sie auf einen Schirm mit $10$ Kästchen in der Breite und $8$ in der Höhe.",
      "Der Kurzzeitmesser startet, sobald das erste Mikrofon den Knall der Klappe hört, und stoppt beim zweiten. Er zeigt Tausendstel Millisekunden.",
    ],
  },
  messen(zs): MessErgebnis {
    const z = normalisiere(zs);
    if (z.versuch === 1) {
      if (z.gemessen !== kennung(z)) return { ok: false, grund: `${ANSCHLAGEN[z.medium]}. Dann zeigt der Kurzzeitmesser die Laufzeit.` };
      return { ok: true, werte: { s: z.s, dt: laufzeit(z) } };
    }
    const f = grundfrequenz(z);
    if (!f) return { ok: false, grund: "Dieses Signal wiederholt sich nicht. Es hat keine Periodendauer." };
    if (amplitude(z) / z.vd < 0.5) return { ok: false, grund: "Die Kurve ist zu flach zum Ablesen. Stell weniger Volt je Kästchen ein." };
    const tb = z.tb / 1000;
    const k = z.n / (f * tb);
    if (k > 10) return { ok: false, grund: "So viele Schwingungen passen nicht auf den Schirm. Wähle weniger Schwingungen oder mehr Zeit je Kästchen." };
    if (k < 1.5) return { ok: false, grund: "Die Strecke ist zu kurz zum genauen Ablesen. Wähle weniger Zeit je Kästchen oder mehr Schwingungen." };
    return { ok: true, werte: { n: z.n, tb, x: k }, ablesen: { x: { soll: k, tol: 0.2 } } };
  },
  doppelt(zs, tab, m) {
    const z = normalisiere(zs);
    if (z.versuch === 1) return tab.zeilen.some((r) => r.werte.s === m.s && r.werte.dt === m.dt) ? "Diese Messung steht schon in der Tabelle. Ändere den Abstand oder schlag die Klappe noch einmal." : null;
    return tab.zeilen.some((r) => r.werte.n === m.n && r.werte.tb === m.tb) ? "So hast du schon gemessen. Ändere die Zahl der Schwingungen oder die Zeit je Kästchen." : null;
  },
  kennzahlen: (zs) => {
    const z = normalisiere(zs);
    const f = grundfrequenz(z) ?? 0;
    return {
      quelle: z.quelle, anschlag: z.anschlag, f: z.f, u: z.u, tb: z.tb, vd: z.vd, medium: z.medium, s: z.s, temp: z.temp,
      /** Schwingungen, die auf dem Schirm zu sehen sind */
      perioden: (f * z.tb) / 100,
      /** Ausschlag nach oben in Kästchen */
      hoehe: amplitude(z) / z.vd,
      pegel: pegel(z),
      geschlagen: z.gemessen === kennung(z),
    };
  },
  status: (zs) => statusText(normalisiere(zs)),
};
