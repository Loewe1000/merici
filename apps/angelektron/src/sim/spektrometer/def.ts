// Beschreibung von Linienspektren und Gitterspektrometer für den Baukasten: Regler (Lampe, Gitter, Fernrohr grob und fein, Natriumdampf),
// Messspalten (g, k, α, n), Auswertungen (sin(α) gegen k → λ, Balmer-Serie → Rydberg-Konstante), Statuszeile, Kennzahlen.
import type { AuswertungDef, ReglerDef, SimDef, SimZustand, SpaltenDef } from "../kern/typen";
import { K, LAMPEN, START, balmerN, imFadenkreuz, kennzahlen, lampeVon, normalisiere, sichtLinien, teilkreisHinweis, winkelAblesen, type SpektroZustand } from "./physik";

export const SPEKTRO_REGLER: ReglerDef[] = [
  { id: "lampe", art: "wahl", name: "Lampe", optionen: LAMPEN.map((l) => ({ wert: l.id, name: l.symbol ? `${l.name} (${l.symbol})` : l.name })), gruppe: "haupt" },
  { id: "gitter", art: "wahl", name: "Strichgitter", optionen: K.gitter.map((g) => ({ wert: g, name: `${g} Linien je mm` })), gruppe: "haupt" },
  { id: "winkel", art: "regler", symbol: "α", name: "Fernrohr, grobe Einstellung", einheit: "°", min: 0, max: K.winkelMax, schritt: 0.5, stellen: 1, gruppe: "haupt" },
  { id: "fein", art: "regler", symbol: "α", name: "Fernrohr, Feintrieb (wird addiert, Teilkreis 0 bis 60°)", einheit: "°", min: -1, max: 1, schritt: 0.01, stellen: 2, gruppe: "haupt" },
  { id: "dampf", art: "schalter", name: "Natriumdampf im Strahlengang", an: "drin", aus: "weg", gruppe: "haupt" },
  { id: "ablesefehler", art: "schalter", name: "Ablesefehler von 0,02°", an: "an", aus: "aus", gruppe: "fehler" },
];

export const SPEKTRO_SPALTEN: SpaltenDef[] = [
  { id: "g", symbol: "g", name: "Gitterkonstante", einheit: "µm", faktor: 1e6, stellen: 3 },
  { id: "k", symbol: "k", name: "Ordnung", einheit: "", faktor: 1, stellen: 0 },
  { id: "alpha", symbol: "α", name: "Winkel des Fernrohrs", einheit: "°", faktor: 180 / Math.PI, stellen: 2 },
  { id: "n", symbol: "n", name: "Oberes Niveau (nur Wasserstoff, sonst 0)", einheit: "", faktor: 1, stellen: 0 },
];

const mittel = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const streut = (a: number[], rel: number) => Math.max(...a) - Math.min(...a) > rel * Math.abs(mittel(a));

const auswertungen: AuswertungDef[] = [
  {
    id: "sin-k",
    titel: "$\\sin(\\alpha)$ gegen $k$",
    hinweis: "Miss dieselbe Linie in mehreren Ordnungen. Aus $g \\cdot \\sin(\\alpha) = k \\cdot \\lambda$ folgt $\\sin(\\alpha) = \\frac{\\lambda}{g} \\cdot k$: eine Ursprungsgerade mit der Steigung $\\frac{\\lambda}{g}$.",
    x: { symbol: "k", einheit: "", faktor: 1 },
    y: { symbol: "sin(α)", tex: "\\sin(\\alpha)", einheit: "", faktor: 1 },
    steigungEinheit: "",
    modell: "proportional",
    punkte: (zeilen) => zeilen.map((z) => [z.werte.k!, Math.sin(z.werte.alpha!)] as [number, number]),
    ergebnis: (fit, zeilen) => {
      if (new Set(zeilen.map((z) => z.werte.k)).size < 2) return { fehler: "Miss dieselbe Linie in mindestens zwei verschiedenen Ordnungen. Bei nur einer Ordnung liegen alle Punkte senkrecht übereinander." };
      const gs = zeilen.map((z) => z.werte.g!);
      if (streut(gs, 0.01)) return { fehler: "Für diese Auswertung muss das Gitter bei allen Messungen dasselbe sein." };
      // Eine Linie in mehreren Ordnungen: Bei gleicher Wellenlänge λ = g·sin(α)/k stimmen alle Zeilen überein
      const lambdas = zeilen.map((z) => (z.werte.g! * Math.sin(z.werte.alpha!)) / z.werte.k!);
      if (streut(lambdas, 0.01)) return { fehler: "Miss dieselbe Linie in verschiedenen Ordnungen." };
      if (!(fit.params[0]! > 0)) return { fehler: "Die Steigung ist nicht positiv." };
      return { symbol: "\\lambda", name: "Wellenlänge der Linie", wert: fit.params[0]! * mittel(gs), einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 } };
    },
  },
  {
    id: "balmer",
    titel: "Balmer-Serie: $\\frac{1}{\\lambda}$ gegen $\\frac{1}{n^{2}}$",
    hinweis: "Die Linien der Balmer-Serie gehören zu Übergängen von $n$ nach 2: $\\frac{1}{\\lambda} = R \\cdot \\left(\\frac{1}{2^{2}} - \\frac{1}{n^{2}}\\right)$. Mit $\\lambda = \\frac{g \\cdot \\sin(\\alpha)}{k}$ aus jeder Messung ist $\\frac{1}{\\lambda}$ gegen $\\frac{1}{n^{2}}$ eine Gerade mit der Steigung $-R$. Nur Zeilen mit einem Wert bei $n$ zählen.",
    x: { symbol: "1/n²", tex: "\\frac{1}{n^{2}}", einheit: "", faktor: 1 },
    y: { symbol: "1/λ", tex: "\\frac{1}{\\lambda}", einheit: "1/µm", faktor: 1e-6 },
    steigungEinheit: "1/µm",
    modell: "linear",
    punkte: (zeilen) => zeilen.filter((z) => z.werte.n! > 0).map((z) => [1 / z.werte.n! ** 2, (z.werte.k! / (z.werte.g! * Math.sin(z.werte.alpha!)))] as [number, number]),
    ergebnis: (fit) => (fit.params[0]! < 0 ? { symbol: "R", name: "Rydberg-Konstante", wert: -fit.params[0]!, einheit: "1/m" } : { fehler: "Die Steigung ist nicht negativ. Miss mehrere Linien der Balmer-Serie mit der Wasserstofflampe: Die Nummer n des oberen Niveaus trägt der Versuch selbst in die Tabelle ein." }),
  },
];

export function statusText(z: SpektroZustand): string {
  const lampe = lampeVon(z);
  const dampf = z.dampf ? " Der Natriumdampf schluckt aus dem Licht die Wellenlänge, die auch eine Natriumlampe aussendet." : "";
  if (lampe.kontinuum) return `Die Glühlampe liefert ein kontinuierliches Spektrum: Alle Farben gehen ineinander über.${z.dampf ? " Der Natriumdampf schluckt Licht der Resonanzlinie: Im Spektrum bleibt eine dunkle Linie." : ""}`;
  const n = sichtLinien(z, 1).length;
  const l = imFadenkreuz(z);
  return `Die ${lampe.name}-Lampe sendet ein Linienspektrum: In der 1. Ordnung sind ${n} Linien zu sehen. ${l ? `Das Fadenkreuz liegt auf einer Linie (${l.ordnung}. Ordnung).` : "Das Fadenkreuz liegt zwischen den Linien."}${dampf}${teilkreisHinweis(z) ? ` ${teilkreisHinweis(z)}` : ""}`;
}

export const SPEKTROMETER: SimDef = {
  id: "spektrometer",
  titel: "Linienspektren und Gitterspektrometer",
  kuerzel: "S17",
  regler: SPEKTRO_REGLER,
  spalten: SPEKTRO_SPALTEN,
  ansichten: [{ id: "aufbau", name: "Aufbau" }],
  auswertungen,
  start: START,
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Das Licht der Spaltlampe fällt durch einen Kollimator auf das Strichgitter. Das Fernrohr dreht sich auf dem Teilkreis um das Gitter. Für die Hauptmaxima gilt $g \\cdot \\sin(\\alpha) = k \\cdot \\lambda$ mit der Gitterkonstanten $g = \\frac{1}{\\text{Linien je mm}}$. Bei 600 Linien je mm ist $g \\approx 1{,}667\\,\\mathsf{\\mu m}$.",
      "Stelle das Fernrohr mit der groben Einstellung ungefähr ein und führe die Linie mit dem Feintrieb ans Fadenkreuz. Der Winkel $\\alpha$ ist die Summe aus beiden Skalen. Zwei Linien, die weniger als $0{,}05^{\\circ}$ auseinanderliegen, trennt das Fernrohr nicht: Die beiden Natrium-D-Linien siehst du deshalb nur mit dem Gitter mit 1200 Linien je mm getrennt. Der Teilkreis reicht von $0^{\\circ}$ bis $60^{\\circ}$, der Feintrieb stellt nur innerhalb davon.",
      "Im Termschema sind die Energieniveaus der Atome gezeichnet. Ein Übergang vom Niveau $E_{\\mathrm{o}}$ zum Niveau $E_{\\mathrm{u}}$ sendet ein Photon mit $E_{\\mathrm{o}} - E_{\\mathrm{u}} = \\frac{h \\cdot c}{\\lambda}$ aus. Beim Wasserstoff gilt $E_{n} = -\\frac{13{,}6\\,\\mathsf{eV}}{n^{2}}$.",
      "Natriumdampf nimmt Photonen auf, deren Energie genau zum Übergang vom Grundzustand 3s nach 3p passt (Resonanzabsorption). Im Spektrum einer Glühlampe fehlt dann diese Wellenlänge.",
    ],
  },
  buehne: () => false,
  normalisiere: (z) => normalisiere(z) as SimZustand,
  messen(zs) {
    const z = normalisiere(zs);
    const l = imFadenkreuz(z);
    if (!l) return { ok: false, grund: "Das Fadenkreuz liegt auf keiner Linie. Führe eine Linie mit dem Feintrieb ans Fadenkreuz." };
    return { ok: true, werte: { g: 1e-3 / z.gitter, k: l.ordnung, alpha: (winkelAblesen(z) * Math.PI) / 180, n: balmerN(z, l) } };
  },
  /** Kennung des Aufbaus: Lampe, Gitter, bei der Glühlampe auch der Natriumdampf. Zeilen mit anderer Kennung bleiben in der Tabelle ausgeblendet. */
  aufbau(zs) {
    const z = normalisiere(zs);
    return `${z.lampe}|${z.gitter}${lampeVon(z).kontinuum ? "|" + (z.dampf ? "dampf" : "frei") : ""}`;
  },
  /** Gleicher Winkel (auf 0,01°) und gleiche Ordnung wie die vorige Zeile dieses Aufbaus: dieselbe Linie nicht zweimal übernehmen */
  doppelt(_zs, tab, m) {
    const r = tab.zeilen[tab.zeilen.length - 1]?.werte;
    const gleich = r !== undefined && m !== undefined && r.k === m.k && r.g === m.g && Math.abs(r.alpha! - m.alpha!) < 1e-4 && r.n === m.n;
    return gleich ? `Diese Linie (${m!.k}. Ordnung bei ${(m!.alpha! * 180 / Math.PI).toFixed(2).replace(".", ",")}°) hast du gerade schon gemessen. Führe eine andere Linie oder eine andere Ordnung ans Fadenkreuz.` : null;
  },
  kennzahlen: (zs) => kennzahlen(normalisiere(zs)),
  status: (zs) => statusText(normalisiere(zs)),
};
