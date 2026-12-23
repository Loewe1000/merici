// Beschreibung der Pendel-Simulation für den Baukasten: Regler, Messspalten je Versuch, Auswertungen (T² gegen m, T gegen √m, t gegen N, F gegen y), Uhr.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, MessErgebnis, ReglerDef, SimDef, SpaltenDef, Zeile } from "../kern/typen";
import { normal } from "../kern/zufall";
import { FEDERN, PERIODEN, START, DAEMPFER, auslenkung, einschwingzeit, federkonstante, kennzahlen, letzterGipfel, normalisiere, resonanzAmplitude, stoppzeitPasst, type PendelZustand } from "./physik";

export const PENDEL_REGLER: ReglerDef[] = [
  { id: "versuch", art: "wahl", name: "Versuch", versteckt: true, optionen: [{ wert: 0, name: "Federpendel" }, { wert: 1, name: "Fadenpendel" }, { wert: 2, name: "mit Erreger" }] },
  { id: "feder", art: "wahl", name: "Feder", optionen: Object.entries(FEDERN).map(([w, f]) => ({ wert: Number(w), name: f.unbekannt ? `${f.name}: unbekannt` : `${f.name}: ${f.D} N/m` })), wenn: { id: "versuch", in: [0, 2] } },
  { id: "m", art: "regler", symbol: "m", name: "Masse", einheit: "g", faktor: 1000, min: 0.1, max: 0.5, schritt: 0.05, stellen: 0 },
  { id: "l", art: "regler", symbol: "l", name: "Fadenlänge", einheit: "cm", faktor: 100, min: 0.2, max: 1, schritt: 0.005, stellen: 1, wenn: { id: "versuch", in: [1] } },
  { id: "A", art: "regler", symbol: "ŷ", name: "Anstoß (Amplitude)", kurz: "Anstoß", einheit: "cm", faktor: 100, min: 0.01, max: 0.06, schritt: 0.005, stellen: 1, wenn: { id: "versuch", in: [0, 1] }, zahlVerbergen: (z) => z.verdeckt === 1 },
  { id: "fE", art: "regler", symbol: "f_E", name: "Frequenz des Erregers", kurz: "Erreger", einheit: "Hz", min: 0.5, max: 3, schritt: 0.01, stellen: 2, wenn: { id: "versuch", in: [2] } },
  { id: "daempfer", art: "wahl", name: "Dämpfung", optionen: Object.entries(DAEMPFER).map(([w, d]) => ({ wert: Number(w), name: d.name })), wenn: { id: "versuch", in: [0, 2] } },
  { id: "perioden", art: "wahl", name: "Gestoppte Schwingungen", kurz: "Gestoppt", optionen: PERIODEN.map((n) => ({ wert: n, name: String(n) })), wenn: { id: "sensor", in: [0] } },
  { id: "stopp", art: "regler", name: "Stoppuhr", versteckt: true, min: 0, max: 600, schritt: 0.01, stellen: 2 },
  { id: "sensor", art: "wahl", name: "Sensor", versteckt: true, optionen: [{ wert: 0, name: "Stoppuhr" }, { wert: 1, name: "Bewegungssensor" }] },
  { id: "kraft", art: "wahl", name: "Kraftsensor", versteckt: true, optionen: [{ wert: 0, name: "ohne" }, { wert: 1, name: "mit" }] },
  { id: "verdeckt", art: "wahl", name: "Zahl verdeckt", versteckt: true, optionen: [{ wert: 0, name: "nein" }, { wert: 1, name: "ja" }] },
  { id: "gipfel", art: "wahl", name: "Gipfel ablesen", versteckt: true, optionen: [{ wert: 0, name: "aus" }, { wert: 1, name: "Zeit" }, { wert: 2, name: "Höhe" }] },
  { id: "eingeschwungen", art: "regler", name: "eingeschwungen bei", versteckt: true, min: 0, max: 3, schritt: 0.01, stellen: 2 },
  { id: "energie", art: "wahl", name: "Energie", versteckt: true, optionen: [{ wert: 0, name: "aus" }, { wert: 1, name: "an" }] },
];

const SP: Record<string, SpaltenDef> = {
  m: { id: "m", symbol: "m", name: "Masse", einheit: "g", faktor: 1000, stellen: 0 },
  l: { id: "l", symbol: "l", name: "Fadenlänge", einheit: "cm", faktor: 100, stellen: 1 },
  D: { id: "D", symbol: "D", name: "Federkonstante", einheit: "N/m", faktor: 1, stellen: 0 },
  N: { id: "N", symbol: "N", name: "Anzahl der Schwingungen", einheit: "", faktor: 1, stellen: 0 },
  tg: { id: "tg", symbol: "t", name: "gestoppte Zeit", einheit: "s", faktor: 1, stellen: 2 },
  T: { id: "T", symbol: "T", name: "Periodendauer", einheit: "s", faktor: 1, stellen: 3 },
  T2: { id: "T2", symbol: "T^2", tex: "T^{2}", name: "Quadrat der Periodendauer", einheit: "s²", faktor: 1, stellen: 3 },
  fE: { id: "fE", symbol: "f_E", name: "Erregerfrequenz", einheit: "Hz", faktor: 1, stellen: 2 },
  A: { id: "A", symbol: "ŷ", name: "Amplitude", einheit: "cm", faktor: 100, stellen: 1, modus: "ablesen", ableseHinweis: "Lies im Diagramm den höchsten Wert ab, in cm." },
  y: { id: "y", symbol: "y", name: "Auslenkung", einheit: "cm", faktor: 100, stellen: 2 },
  F: { id: "F", symbol: "F", name: "Rückstellkraft", einheit: "N", faktor: 1, stellen: 2 },
  k: { id: "k", symbol: "k", name: "Nummer des Gipfels", einheit: "", faktor: 1, stellen: 0 },
  tk: { id: "tk", symbol: "t_k", tex: "t_{k}", name: "Zeit des Gipfels", einheit: "s", faktor: 1, stellen: 2, modus: "ablesen", ableseHinweis: "Lies im angehaltenen Diagramm die Zeit des letzten Gipfels ab, in s." },
  tg2: { id: "tk", symbol: "t_k", tex: "t_{k}", name: "Zeit des Gipfels", einheit: "s", faktor: 1, stellen: 2 },
  h: { id: "h", symbol: "ŷ_k", tex: "\\hat{y}_{k}", name: "Höhe des Gipfels", einheit: "cm", faktor: 100, stellen: 1, modus: "ablesen", ableseHinweis: "Lies im angehaltenen Diagramm die Höhe des letzten Gipfels ab, in cm." },
};

const S_FEDER = [SP.m!, SP.D!, SP.N!, SP.tg!, SP.T!];
const S_UNBEKANNT = [SP.m!, SP.N!, SP.tg!, SP.T!, SP.T2!];
const S_FADEN = [SP.l!, SP.m!, SP.N!, SP.tg!, SP.T!, SP.T2!];
const S_RESONANZ = [SP.fE!, SP.A!];
const S_KRAFT = [SP.y!, SP.F!];
const S_GIPFEL_ZEIT = [SP.k!, SP.tk!];
const S_GIPFEL_HOEHE = [SP.k!, SP.tg2!, SP.h!];

const spaltenVon = (z: PendelZustand): SpaltenDef[] => (z.gipfel === 1 ? S_GIPFEL_ZEIT : z.gipfel === 2 ? S_GIPFEL_HOEHE : z.kraft ? S_KRAFT : z.versuch === 2 ? S_RESONANZ : z.versuch === 1 ? S_FADEN : FEDERN[z.feder]!.unbekannt ? S_UNBEKANNT : S_FEDER);

const pkt = (x: string, y: string) => (zeilen: readonly Zeile[]) => zeilen.map((z) => [z.werte[x]!, z.werte[y]!] as [number, number]);
const zuKlein = (s: number) => !(Number.isFinite(s) && s > 0);

const auswertungen: AuswertungDef[] = [
  {
    id: "t2-m",
    titel: "$T^{2}$ gegen $m$",
    hinweis: "Liegen die Punkte auf einer Ursprungsgeraden, ist $T^{2}$ proportional zu $m$. Aus $T = 2\\pi \\cdot \\sqrt{\\frac{m}{D}}$ folgt die Steigung $\\frac{4\\pi^{2}}{D}$.",
    x: { symbol: "m", einheit: "kg", faktor: 1 },
    y: { symbol: "T^2", tex: "T^{2}", einheit: "s²", faktor: 1 },
    steigungEinheit: "s²/kg",
    modell: "proportional",
    konstant: ["feder"],
    punkte: (zeilen) => zeilen.map((z) => [z.werte.m!, z.werte.T! ** 2] as [number, number]),
    ergebnis: (fit: Fit) => (zuKlein(fit.params[0]!) ? { fehler: "Die Steigung lässt sich nicht bestimmen. Miss mit verschiedenen Massen." } : { symbol: "D", name: "Federkonstante", wert: (4 * Math.PI ** 2) / fit.params[0]!, einheit: "N/m" }),
  },
  {
    id: "t-wm",
    titel: "$T$ gegen $\\sqrt{m}$",
    hinweis: "Ist $T$ proportional zu $\\sqrt{m}$, ist das eine Ursprungsgerade. Ihre Steigung ist $\\frac{2\\pi}{\\sqrt{D}}$.",
    x: { symbol: "√m", tex: "\\sqrt{m}", einheit: "√kg", faktor: 1 },
    y: { symbol: "T", einheit: "s", faktor: 1 },
    steigungEinheit: "s/√kg",
    modell: "proportional",
    konstant: ["feder"],
    punkte: (zeilen) => zeilen.map((z) => [Math.sqrt(z.werte.m!), z.werte.T!] as [number, number]),
    ergebnis: (fit: Fit) => (zuKlein(fit.params[0]!) ? { fehler: "Die Steigung lässt sich nicht bestimmen. Miss mit verschiedenen Massen." } : { symbol: "D", name: "Federkonstante", wert: ((2 * Math.PI) / fit.params[0]!) ** 2, einheit: "N/m" }),
  },
  {
    id: "t-n",
    titel: "$t$ gegen $N$",
    hinweis: "Die gestoppte Zeit $t$ wächst mit der Anzahl $N$ der Schwingungen. Die Steigung der Ursprungsgeraden ist die Zeit für eine Schwingung.",
    x: { symbol: "N", einheit: "", faktor: 1 },
    y: { symbol: "t", einheit: "s", faktor: 1 },
    steigungEinheit: "s",
    modell: "proportional",
    konstant: ["feder", "m"],
    punkte: pkt("N", "tg"),
    ergebnis: (fit: Fit) => (zuKlein(fit.params[0]!) ? { fehler: "Die Steigung lässt sich nicht bestimmen." } : { symbol: "T", name: "Periodendauer", wert: fit.params[0]!, einheit: "s" }),
  },
  {
    id: "F-y",
    titel: "$F$ gegen $y$",
    hinweis: "Die Rückstellkraft $F$ über der Auslenkung $y$. Liegen die Punkte auf einer Geraden durch den Ursprung, gilt $F = -D \\cdot y$, und die Steigung ist $-D$.",
    x: { symbol: "y", einheit: "m", faktor: 1 },
    y: { symbol: "F", einheit: "N", faktor: 1 },
    steigungEinheit: "N/m",
    modell: "linear",
    punkte: pkt("y", "F"),
    ergebnis: (fit: Fit) => (zuKlein(-fit.params[0]!) ? { fehler: "Die Kraft muss mit wachsender Auslenkung kleiner werden. Miss bei verschiedenen Auslenkungen." } : { symbol: "D", name: "Federkonstante", wert: -fit.params[0]!, einheit: "N/m" }),
  },
  {
    id: "t2-l",
    titel: "$T^{2}$ gegen $l$",
    hinweis: "Liegen die Punkte auf einer Ursprungsgeraden, ist $T^{2}$ proportional zu $l$. Aus $T = 2\\pi \\cdot \\sqrt{\\frac{l}{g}}$ folgt die Steigung $\\frac{4\\pi^{2}}{g}$.",
    x: { symbol: "l", einheit: "m", faktor: 1 },
    y: { symbol: "T^2", tex: "T^{2}", einheit: "s²", faktor: 1 },
    steigungEinheit: "s²/m",
    modell: "proportional",
    punkte: (zeilen) => zeilen.map((z) => [z.werte.l!, z.werte.T! ** 2] as [number, number]),
    ergebnis: (fit: Fit) => (zuKlein(fit.params[0]!) ? { fehler: "Die Steigung lässt sich nicht bestimmen. Miss mit verschiedenen Längen." } : { symbol: "g", name: "Ortsfaktor", wert: (4 * Math.PI ** 2) / fit.params[0]!, einheit: "m/s²" }),
  },
  {
    id: "t-k",
    titel: "$t_{k}$ gegen $k$",
    hinweis: "Von Gipfel zu Gipfel vergeht immer eine Periodendauer. Die Steigung der Geraden ist deshalb $T$ in Sekunden.",
    x: { symbol: "k", einheit: "", faktor: 1 },
    y: { symbol: "t_k", tex: "t_{k}", einheit: "s", faktor: 1 },
    steigungEinheit: "s",
    modell: "linear",
    punkte: pkt("k", "tk"),
    ergebnis: (fit: Fit) => (zuKlein(fit.params[0]!) ? { fehler: "Die Zeiten müssen mit der Nummer des Gipfels wachsen. Prüfe deine Ablesungen." } : { symbol: "f", name: "Frequenz", wert: 1 / fit.params[0]!, einheit: "Hz" }),
  },
  {
    id: "y-t",
    titel: "$\\ln(\\hat{y}_{k})$ gegen $t_{k}$",
    hinweis: "Aus $\\hat{y} = \\hat{y}_{0} \\cdot e^{-\\delta t}$ folgt $\\ln(\\hat{y}) = \\ln(\\hat{y}_{0}) - \\delta \\cdot t$. Liegen die Punkte auf einer Geraden, klingt die Amplitude exponentiell ab, und die Steigung ist $-\\delta$. Die Höhe zählt in cm.",
    x: { symbol: "t_k", tex: "t_{k}", einheit: "s", faktor: 1 },
    y: { symbol: "ln ŷ_k", tex: "\\ln(\\hat{y}_{k})", einheit: "", faktor: 1 },
    steigungEinheit: "1/s",
    modell: "linear",
    punkte: (zeilen) => zeilen.map((z) => [z.werte.tk!, Math.log(z.werte.h! * 100)] as [number, number]),
    ergebnis: (fit: Fit) => (zuKlein(-fit.params[0]!) ? { fehler: "Die Gipfel müssen niedriger werden. Prüfe deine Ablesungen." } : { symbol: "δ", name: "Abklingkonstante", wert: -fit.params[0]!, einheit: "1/s" }),
  },
  {
    id: "y-f",
    titel: "$\\hat{y}$ gegen $f_{E}$",
    hinweis: "Jede Messung ist ein Punkt. Zusammen zeigen die Punkte deine Resonanzkurve. Lies daran ab: Bei welcher Frequenz liegt die Spitze, und wie breit ist sie?",
    x: { symbol: "f_E", einheit: "Hz", faktor: 1, min: 0.5 },
    y: { symbol: "ŷ", tex: "\\hat{y}", einheit: "cm", faktor: 100 },
    // bewusst keine Ausgleichsgerade: Spitze und Breite liest das Kind an den Punkten ab
    modell: "punkte",
    punkte: pkt("fE", "A"),
  },
];

const de = (v: number, s: number) => v.toFixed(s).replace(".", ",");

export function statusText(z: PendelZustand): string {
  if (z.versuch === 1) return "Eine Kugel hängt an einem Faden vom Stativ und pendelt hin und her.";
  if (z.versuch === 2) return "Ein Motor bewegt den Aufhängepunkt der Feder auf und ab. Darunter schwingt das Massestück.";
  return `Ein Massestück von ${de(z.m * 1000, 0)} g hängt an Feder ${FEDERN[z.feder]!.name} und schwingt auf und ab.`;
}

export const PENDEL: SimDef = {
  id: "pendel",
  titel: "Federpendel und Fadenpendel",
  kuerzel: "S11",
  regler: PENDEL_REGLER,
  spalten: [...S_FEDER, SP.T2!, SP.l!, SP.fE!, SP.A!, SP.y!, SP.F!, SP.k!, SP.tk!, SP.h!],
  spaltenFuer: (zs) => spaltenVon(normalisiere(zs)),
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "nah", name: "Nah" }],
  auswertungen,
  auswertungGilt: (id, zs) => {
    const z = normalisiere(zs);
    if (z.gipfel) return id === (z.gipfel === 1 ? "t-k" : "y-t");
    if (z.kraft) return id === "F-y";
    if (z.versuch === 2) return id === "y-f";
    if (z.versuch === 1) return id === "t2-l";
    return id === "t2-m" || id === "t-wm" || id === "t-n";
  },
  start: START,
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Stativ mit Schraubenfeder und Massestücken von $100\\,\\mathsf{g}$ bis $500\\,\\mathsf{g}$. Federn A, B und C tragen ihre Federkonstante, X und Y nicht.",
      "Ein Bewegungssensor misst den Abstand zum Massestück und zeichnet die Auslenkung aus der Ruhelage auf, nach oben positiv. Beim Federpendel steht er darunter, beim Fadenpendel seitlich. Im Wasserbad misst stattdessen ein Kraftsensor am Aufhänger: Aus der Änderung der Federkraft berechnet der Rechner die Auslenkung.",
      "Die Handstoppuhr zeigt Hundertstelsekunden. Wann du drückst, entscheidet deine Reaktion.",
    ],
  },
  zeit: {
    ds: () => 0.01,
    tempo: () => 1,
    dauer: () => Infinity,
    schleife: () => false,
    neustartBei: ["versuch", "feder", "m", "A", "l", "daempfer", "fE", "sensor", "gipfel"],
  },
  normalisiere: (z) => normalisiere(z),
  aufbau: (zs) => { const z = normalisiere(zs); return z.gipfel ? `${z.versuch}|${z.kraft}|g${z.gipfel}|${z.daempfer}` : `${z.versuch}|${z.kraft}`; },
  doppelt(zs, tab, m) {
    const z = normalisiere(zs);
    if (z.gipfel) return tab.zeilen.some((r) => r.werte.k === m.k) ? "Diesen Gipfel hast du schon. Lass die Zeit bis zum nächsten weiterlaufen." : null;
    if (z.kraft) return tab.zeilen.some((r) => Math.abs(r.werte.y! - m.y!) < 0.004) ? "Bei dieser Auslenkung hast du schon gemessen. Halte zu einem anderen Zeitpunkt an." : null;
    if (z.versuch === 2) return tab.zeilen.some((r) => Math.abs(r.werte.fE! - m.fE!) < 0.005) ? "Zu dieser Frequenz steht schon ein Wert in der Tabelle." : null;
    return tab.zeilen.some((r) => r.werte.tg === m.tg && r.werte.N === m.N && r.werte.m === m.m) ? "Diese Zeit steht schon in der Tabelle. Stoppe neu." : null;
  },
  messen(zs, t): MessErgebnis {
    const z = normalisiere(zs);
    if (z.gipfel) {
      const g = t === undefined ? null : letzterGipfel(z, t);
      if (!g) return { ok: false, grund: "Lass die Zeit bis zum ersten Gipfel laufen, halte an und übernimm dann." };
      const h = auslenkung(z, g.t);
      return {
        ok: true,
        werte: { k: g.k, tk: Number(g.t.toFixed(3)), t: Number(g.t.toFixed(3)), ...(z.gipfel === 2 ? { h: Number(h.toFixed(4)) } : {}) },
        ablesen: z.gipfel === 1 ? { tk: { soll: g.t, tol: 0.06 } } : { h: { soll: h, tol: Math.max(0.0015, 0.05 * h) } },
      };
    }
    if (z.kraft) {
      if (t === undefined) return { ok: false, grund: "Halte den Ablauf an und übernimm dann den Wert." };
      const y = auslenkung(z, t);
      // Kraftsensor: Rauschen um etwa 0,005 N, fest je Zeitpunkt
      return { ok: true, werte: { t: Number(t.toFixed(2)), y: Number(y.toFixed(4)), F: Number((-federkonstante(z) * y + 0.005 * normal(91, Math.round(t * 100))).toFixed(3)) } };
    }
    if (z.versuch === 2) {
      if (t !== undefined && t < einschwingzeit(z)) return { ok: false, grund: "Die Schwingung baut sich noch auf. Warte, bis die Ausschläge gleich groß bleiben." };
      const a = resonanzAmplitude(z);
      return { ok: true, werte: { fE: z.fE, A: a }, ablesen: { A: { soll: a, tol: Math.max(0.003, 0.08 * a) } } };
    }
    if (!(z.stopp > 0)) return { ok: false, grund: `Stoppe zuerst ${z.perioden} ${z.perioden === 1 ? "Schwingung" : "Schwingungen"} mit der Stoppuhr.` };
    if (!stoppzeitPasst(z)) return { ok: false, grund: `Diese Zeit passt nicht zu ${z.perioden} ${z.perioden === 1 ? "Schwingung" : "Schwingungen"}. Zähle noch einmal und stoppe neu.` };
    const T = z.stopp / z.perioden;
    const werte: Record<string, number> = { m: z.m, N: z.perioden, tg: z.stopp, T: Number(T.toFixed(4)), T2: Number((T * T).toFixed(4)) };
    // Federn ohne Aufdruck (X, Y) bekommen keinen D-Wert: Die Tabelle verriete ihn sonst, und sie zählten im Vergleich der Federn mit
    if (z.versuch === 1) werte.l = z.l; else if (!FEDERN[z.feder]!.unbekannt) werte.D = federkonstante(z);
    return { ok: true, werte };
  },
  kennzahlen: (zs) => kennzahlen(normalisiere(zs)),
  status: (zs) => statusText(normalisiere(zs)),
};
