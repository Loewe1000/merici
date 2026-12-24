// Beschreibung von Linienspektren und Gitterspektrometer für den Baukasten: Regler (Lampe, Gitter, Fernrohr grob und fein, Natriumdampf),
// Messspalten (g, k, α, n), Auswertungen (sin(α) gegen k → λ, Balmer-Serie → Rydberg-Konstante), Statuszeile, Kennzahlen.
import type { AuswertungDef, ReglerDef, SimDef, SimZustand, SpaltenDef } from "../kern/typen";
import { K, LAMPEN, R_H, START, balmerN, imFadenkreuz, kennzahlen, lampeVon, normalisiere, noniusWinkel, sichtLinien, teilkreisHinweis, winkelAblesen, type SpektroZustand } from "./physik";

export const SPEKTRO_REGLER: ReglerDef[] = [
  { id: "lampe", art: "wahl", name: "Lampe", optionen: LAMPEN.map((l) => ({ wert: l.id, name: l.symbol ? `${l.name} (${l.symbol})` : l.name })), gruppe: "haupt" },
  { id: "gitter", art: "wahl", name: "Strichgitter", optionen: K.gitter.map((g) => ({ wert: g, name: `${g} Linien je mm` })), gruppe: "haupt" },
  { id: "dampf", art: "schalter", name: "Natriumdampf im Strahlengang", kurz: "Natriumdampf", an: "drin", aus: "weg", gruppe: "haupt" },
  { id: "winkel", art: "regler", symbol: "α", name: "Fernrohr, grobe Einstellung", kurz: "Fernrohr grob", einheit: "°", min: 0, max: K.winkelMax, schritt: 0.5, stellen: 1, gruppe: "haupt", zahlVerbergen: (z) => z.ablesen === 1 },
  { id: "fein", art: "regler", symbol: "α", name: "Fernrohr, Feintrieb (wird addiert, Teilkreis 0 bis 60°)", kurz: "Fernrohr fein", einheit: "°", min: -1, max: 1, schritt: 0.01, stellen: 2, gruppe: "haupt", zahlVerbergen: (z) => z.ablesen === 1 },
  { id: "ablesefehler", art: "schalter", name: "Ablesefehler von 0,02°", kurz: "Ablesefehler", an: "an", aus: "aus", gruppe: "fehler" },
  // Steuergrößen der Level: Ablesen am Nonius, Wellenlängen verbergen
  { id: "ablesen", art: "wahl", name: "Winkel", optionen: [{ wert: 0, name: "Zahl" }, { wert: 1, name: "am Nonius ablesen" }], versteckt: true, gruppe: "zusatz" },
  { id: "lambdaZeigen", art: "schalter", name: "Wellenlängen anzeigen", an: "an", aus: "aus", versteckt: true, gruppe: "zusatz" },
];

export const SPEKTRO_SPALTEN: SpaltenDef[] = [
  { id: "g", symbol: "g", name: "Gitterkonstante", einheit: "µm", faktor: 1e6, stellen: 3 },
  { id: "k", symbol: "k", name: "Ordnung", einheit: "", faktor: 1, stellen: 0 },
  { id: "alpha", symbol: "α", name: "Winkel des Fernrohrs", einheit: "°", faktor: 180 / Math.PI, stellen: 2 },
  { id: "n", symbol: "n", name: "Oberes Niveau (Wasserstoff und He⁺)", einheit: "", faktor: 1, stellen: 0 },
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
      if (streut(lambdas, 0.025)) return { fehler: "Miss dieselbe Linie in verschiedenen Ordnungen." };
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
  {
    id: "z2",
    titel: "He⁺: $\\frac{1}{\\lambda}$ gegen $\\frac{1}{n^{2}}$",
    hinweis: "Die sichtbaren Sprünge enden bei $n = 4$: $\\frac{1}{\\lambda} = R \\cdot Z^{2} \\cdot \\left(\\frac{1}{4^{2}} - \\frac{1}{n^{2}}\\right)$. Die Gerade hat die Steigung $-R \\cdot Z^{2}$. Mit dem bekannten $R$ folgt $Z^{2}$.",
    x: { symbol: "1/n²", tex: "\\frac{1}{n^{2}}", einheit: "", faktor: 1 },
    y: { symbol: "1/λ", tex: "\\frac{1}{\\lambda}", einheit: "1/µm", faktor: 1e-6 },
    steigungEinheit: "1/µm",
    modell: "linear",
    // nur Sprünge auf n = 4 (der Sprung 4 nach 3 gehört zu einer anderen Serie)
    punkte: (zeilen) => zeilen.filter((z) => z.werte.n! > 4).map((z) => [1 / z.werte.n! ** 2, (z.werte.k! / (z.werte.g! * Math.sin(z.werte.alpha!)))] as [number, number]),
    ergebnis: (fit) => (fit.params[0]! < 0 ? { symbol: "Z^{2}", name: "Quadrat der Kernladungszahl", wert: -fit.params[0]! / R_H, einheit: "" } : { fehler: "Die Steigung ist nicht negativ. Miss die Linien mit n = 6, 7, 8 und 9." }),
  },
];

/** Sternlicht: Die Wellenlänge zu jedem Winkel rechnet das Kind selbst und trägt sie ein (nur dort, wo am Nonius abgelesen wird) */
const SPALTE_LAMBDA: SpaltenDef = { id: "lambda", symbol: "λ", name: "Berechnete Wellenlänge", einheit: "nm", faktor: 1e9, stellen: 0, modus: "ablesen", ableseHinweis: "Berechne die Wellenlänge aus deinem Winkel und trag sie in nm ein. In der 1. Ordnung ist λ = g · sin(α)." };

/** Winkel wird am Nonius abgelesen: Die Spalte wartet auf die Eingabe des Kindes */
const SPALTEN_ABLESEN: SpaltenDef[] = SPEKTRO_SPALTEN.map((s) => (s.id === "alpha" ? { ...s, modus: "ablesen" as const, ableseHinweis: "Hauptstrich vor der Nonius-Null plus Nummer des passenden Strichs mal 0,05°. Beispiel: Null hinter 17,0° und Strich 6 ergeben 17,30°." } : s));

const DATEN = {
  titel: "Gerätedaten und Vergleichslinien",
  absaetze: [
    "Die Spaltlampe steht vor einem Kollimator, dahinter sitzt das Strichgitter auf dem Drehtisch. Das Fernrohr dreht sich auf dem Teilkreis um das Gitter. Die Gitterkonstante ist $g = \\frac{1}{\\text{Linien je mm}}$, bei 600 Linien je mm also $g \\approx 1{,}667\\,\\mathsf{\\mu m}$.",
    "Stelle das Fernrohr mit der groben Einstellung ungefähr ein und führe die Linie mit dem Feintrieb ans Fadenkreuz. Der Nonius teilt die halben Grade der Hauptskala in Schritte von $0{,}05^{\\circ}$. Zwei Linien, die weniger als $0{,}05^{\\circ}$ auseinanderliegen, trennt das Fernrohr nicht.",
    "Ablesen: Nimm den Hauptstrich vor der Nonius-Null. Suche den Nonius-Strich, der mit einem Hauptstrich fluchtet, und addiere seine Nummer mal $0{,}05^{\\circ}$. Beispiel: Die Null steht hinter $17{,}0^{\\circ}$ und Strich 6 passt. Dann liest du $17{,}30^{\\circ}$ ab.",
  ],
};

/** Vergleichslinien: In Messleveln fehlt die Lampe, deren Linien gerade gemessen werden (sonst stünde das Ergebnis schon da) */
function geraeteDaten(z: SpektroZustand): { titel: string; absaetze: string[] } {
  const linien: [number, string][] = [
    [1, "Helium 447, 471, 492, 502, 588, 668, 706."],
    [2, "Natrium 589."],
    [3, "Quecksilber 436, 546, 578."],
    [4, "Neon viele Linien zwischen 585 und 703."],
    [0, "Wasserstoff 410, 434, 486, 656."],
  ];
  const da = linien.filter(([id]) => !(z.ablesen === 1 && id === z.lampe && (id === 0 || id === 3))).map(([, t]) => t);
  return { titel: DATEN.titel, absaetze: [...DATEN.absaetze, `Vergleichslinien aus der Tabelle (starke sichtbare Linien in nm): ${da.join(" ")}`] };
}

/** Steht das Fadenkreuz in der geraden Richtung (0. Ordnung)? */
const nullteOrdnung = (z: SpektroZustand): boolean => z.winkel + z.fein <= K.fadenTol;

export function statusText(z: SpektroZustand): string {
  const lampe = lampeVon(z);
  if (nullteOrdnung(z)) return "Geradeaus siehst du die 0. Ordnung: das Bild des Spalts in der Mischfarbe des Lichts. Hier werden die Farben nicht getrennt.";
  const dampf = z.dampf ? " Der Natriumdampf schluckt aus dem Licht die Wellenlänge, die auch eine Natriumlampe aussendet." : "";
  if (lampe.dunkel) return "Das Sternlicht liefert ein durchgehendes Spektrum mit einigen dunklen Linien.";
  if (lampe.baender) return `Die ${lampe.id === 7 ? "weiße LED" : lampe.name} sendet breite Farbbereiche aus${lampe.linien.length ? " und dazu einzelne schmale Linien" : ""}.`;
  if (lampe.kontinuum) return `Die Glühlampe liefert ein kontinuierliches Spektrum: Alle Farben gehen ineinander über.${z.dampf ? " Der Natriumdampf schluckt Licht der Resonanzlinie: Im Spektrum bleibt eine dunkle Linie." : ""}`;
  const n = sichtLinien(z, 1).length;
  const l = imFadenkreuz(z);
  return `${lampe.id === 8 ? "Die Röhre X" : lampe.id === 10 ? "Die Entladung mit Helium-Ionen" : `Die ${lampe.name}-Lampe`} sendet ein Linienspektrum: In der 1. Ordnung sind ${n} Linien zu sehen. ${l ? `Das Fadenkreuz liegt auf einer Linie (${l.ordnung}. Ordnung).` : "Das Fadenkreuz liegt zwischen den Linien."}${dampf}${teilkreisHinweis(z) ? ` ${teilkreisHinweis(z)}` : ""}`;
}

export const SPEKTROMETER: SimDef = {
  id: "spektrometer",
  titel: "Linienspektren und Gitterspektrometer",
  kuerzel: "S17",
  regler: SPEKTRO_REGLER,
  spalten: SPEKTRO_SPALTEN,
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "skala", name: "Teilkreis" }],
  auswertungen,
  start: START,
  daten: geraeteDaten(START),
  datenFuer: (z) => geraeteDaten(normalisiere(z)),
  normalisiere: (z) => normalisiere(z) as SimZustand,
  spaltenFuer(zs) {
    const z = normalisiere(zs);
    const spalten = z.ablesen === 1 ? SPALTEN_ABLESEN : SPEKTRO_SPALTEN;
    // das obere Niveau n gibt es nur bei Wasserstoff und He⁺ (die Werte stehen trotzdem in der Zeile)
    if (z.lampe === 0 || z.lampe === 10) return spalten;
    const ohneN = spalten.filter((s) => s.id !== "n");
    return z.lampe === 9 && z.ablesen === 1 ? [...ohneN, SPALTE_LAMBDA] : ohneN;
  },
  messen(zs) {
    const z = normalisiere(zs);
    const l = imFadenkreuz(z);
    if (nullteOrdnung(z)) return { ok: false, grund: "Das ist die 0. Ordnung: Hier kommen alle Farben gemeinsam an. Für eine Wellenlänge brauchst du eine Linie ab der 1. Ordnung." };
    if (!l) return { ok: false, grund: "Das Fadenkreuz liegt auf keiner Linie. Führe eine Linie mit dem Feintrieb ans Fadenkreuz." };
    const rad = Math.PI / 180;
    const winkel = (z.ablesen === 1 ? noniusWinkel(z) : winkelAblesen(z)) * rad;
    const g = 1e-3 / z.gitter;
    const stern = z.lampe === 9 && z.ablesen === 1;
    // was das Kind aus seinem abgelesenen Winkel rechnet
    const lambda = (g * Math.sin(winkel)) / l.ordnung;
    return { ok: true, werte: { g, k: l.ordnung, alpha: winkel, n: balmerN(z, l), ...(stern ? { lambda } : {}) }, ...(z.ablesen === 1 ? { ablesen: { alpha: { soll: winkel, tol: 0.051 * rad }, ...(stern ? { lambda: { soll: lambda, tol: 2.5e-9 } } : {}) } } : {}) };
  },
  /** Kennung des Aufbaus: Lampe, Gitter, bei der Glühlampe auch der Natriumdampf. Zeilen mit anderer Kennung bleiben in der Tabelle ausgeblendet. */
  aufbau(zs) {
    const z = normalisiere(zs);
    return `${z.lampe}|${z.gitter}${lampeVon(z).kontinuum ? "|" + (z.dampf ? "dampf" : "frei") : ""}`;
  },
  /** Gleicher Winkel (auf 0,01°) und gleiche Ordnung wie die vorige Zeile dieses Aufbaus: dieselbe Linie nicht zweimal übernehmen */
  doppelt(zs, tab, m) {
    // Sternlicht: Jede dunkle Linie zählt nur einmal, auch wenn sie ein zweites Mal etwas anders getroffen wird (Nachbarlinien liegen über 0,5° auseinander)
    if (normalisiere(zs).lampe === 9 && m && tab.zeilen.some((x) => x.werte.k === m.k && x.werte.g === m.g && Math.abs(x.werte.alpha! - m.alpha!) < 0.2 * (Math.PI / 180))) return "Diese dunkle Linie steht schon in deiner Tabelle. Führe eine andere ans Fadenkreuz.";
    const r = tab.zeilen[tab.zeilen.length - 1]?.werte;
    const gleich = r !== undefined && m !== undefined && r.k === m.k && r.g === m.g && Math.abs(r.alpha! - m.alpha!) < 1e-4 && r.n === m.n;
    return gleich ? `Diese Linie (${m!.k}. Ordnung bei ${(m!.alpha! * 180 / Math.PI).toFixed(2).replace(".", ",")}°) hast du gerade schon gemessen. Führe eine andere Linie oder eine andere Ordnung ans Fadenkreuz.` : null;
  },
  kennzahlen: (zs) => kennzahlen(normalisiere(zs)),
  status: (zs) => statusText(normalisiere(zs)),
};
