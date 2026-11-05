// Beschreibung des Potenzialtopfs für den Baukasten: Regler (Versuch, Breite, Doppelbindungen, Zustand, Übergang), Messspalten (L, n_i, n_f, λ),
// Auswertung (λ gegen L² → h), Statuszeile, Kennzahlen.
import type { AuswertungDef, ReglerDef, SimDef, SimZustand, SpaltenDef } from "../kern/typen";
import { C_LICHT, M_ELEKTRON } from "../kern/welle";
import { K, START, bereich, breite, emission, kennzahlen, kettenLambda, lambdaAblesen, normalisiere, type TopfZustand } from "./physik";

const nOptionen = (max: number) => Array.from({ length: max }, (_, i) => ({ wert: i + 1, name: String(i + 1) }));

export const TOPF_REGLER: ReglerDef[] = [
  { id: "versuch", art: "wahl", name: "Versuch", optionen: [{ wert: 0, name: "Elektron im Topf" }, { wert: 1, name: "Farbstoffkette" }], gruppe: "haupt" },
  { id: "L", art: "regler", symbol: "L", name: "Breite des Topfes", einheit: "nm", faktor: 1e9, min: K.lMin, max: K.lMax, schritt: 1e-11, stellen: 2, wenn: { id: "versuch", in: [0] }, gruppe: "haupt" },
  { id: "Z", art: "regler", symbol: "Z", name: "Länge der Kette: Zahl der Elektronenpaare", min: K.zMin, max: K.zMax, schritt: 1, stellen: 0, wenn: { id: "versuch", in: [1] }, gruppe: "haupt" },
  { id: "n", art: "wahl", symbol: "n", name: "Gezeigter Zustand (Wellenfunktion)", optionen: nOptionen(5), wenn: { id: "versuch", in: [0] }, gruppe: "haupt" },
  { id: "von", art: "wahl", name: "Anfangsniveau (Übergang von)", optionen: nOptionen(5), wenn: { id: "versuch", in: [0] }, gruppe: "haupt" },
  { id: "nach", art: "wahl", name: "Endniveau (Übergang nach)", optionen: nOptionen(5), wenn: { id: "versuch", in: [0] }, gruppe: "haupt" },
];

export const TOPF_SPALTEN: SpaltenDef[] = [
  { id: "L", symbol: "L", name: "Breite des Topfes", einheit: "nm", faktor: 1e9, stellen: 2 },
  { id: "von", symbol: "n", tex: "n_{\\mathrm{i}}", name: "Anfangsniveau", einheit: "", faktor: 1, stellen: 0 },
  { id: "nach", symbol: "n", tex: "n_{\\mathrm{f}}", name: "Endniveau", einheit: "", faktor: 1, stellen: 0 },
  { id: "lam", symbol: "λ", name: "Wellenlänge des Photons", einheit: "nm", faktor: 1e9, stellen: 1 },
];

const auswertungen: AuswertungDef[] = [
  {
    id: "lam-L2",
    titel: "$\\lambda$ gegen $\\frac{L^{2}}{n_{\\mathrm{i}}^{2} - n_{\\mathrm{f}}^{2}}$",
    hinweis: "Aus $E_{n} = \\frac{n^{2} \\cdot h^{2}}{8 \\cdot m \\cdot L^{2}}$ und $\\lambda = \\frac{h \\cdot c}{\\Delta E}$ folgt $\\lambda = \\frac{8 \\cdot m \\cdot c}{h} \\cdot \\frac{L^{2}}{n_{\\mathrm{i}}^{2} - n_{\\mathrm{f}}^{2}}$. Die Punkte liegen auf einer Ursprungsgeraden, die Steigung ist $\\frac{8 \\cdot m \\cdot c}{h}$.",
    x: { symbol: "L²/(n_i²−n_f²)", tex: "\\frac{L^{2}}{n_{\\mathrm{i}}^{2} - n_{\\mathrm{f}}^{2}}", einheit: "nm²", faktor: 1e18 },
    y: { symbol: "λ", einheit: "nm", faktor: 1e9 },
    steigungEinheit: "1/nm",
    modell: "proportional",
    punkte: (zeilen) => zeilen.map((z) => [z.werte.L! ** 2 / Math.abs(z.werte.von! ** 2 - z.werte.nach! ** 2), z.werte.lam!] as [number, number]),
    ergebnis: (fit) => (fit.params[0]! > 0 ? { symbol: "h", name: "plancksches Wirkungsquantum", wert: (8 * M_ELEKTRON * C_LICHT) / fit.params[0]!, einheit: "J·s" } : { fehler: "Die Steigung ist nicht positiv." }),
  },
];

export function statusText(z: TopfZustand): string {
  if (z.versuch === 1) {
    const lam = kettenLambda(z);
    const b = bereich(lam);
    return `Das Modell der Kette (grobe Näherung für Cyanin-Farbstoffe) hat ${2 * z.Z} π-Elektronen, die zwei an zwei die Niveaus 1 bis ${z.Z} besetzen. ${b === "sichtbar" ? "Die Kette nimmt Licht aus dem sichtbaren Bereich auf: Der Stoff wäre farbig." : b === "uv" ? "Die Kette nimmt nur ultraviolettes Licht auf: Der Stoff wäre farblos." : "Die Kette nimmt nur infrarotes Licht auf: Der Stoff wäre für das Auge farblos."}`;
  }
  if (z.von === z.nach) return `Anfangs- und Endniveau sind gleich: Das Elektron bleibt auf Niveau ${z.von}. Für ein Photon braucht es zwei verschiedene Niveaus.`;
  const lam = lambdaAblesen(z)!;
  const b = bereich(lam * 1e-9);
  return `Das Elektron wechselt von Niveau ${z.von} nach Niveau ${z.nach} und ${emission(z) ? "sendet ein Photon aus" : "nimmt ein Photon auf"}. ${b === "sichtbar" ? "Das Licht ist sichtbar." : b === "uv" ? "Das Licht ist ultraviolett und unsichtbar." : "Das Licht ist infrarot und unsichtbar."}`;
}

/** Anfangs- und Endniveau der Tabellenzeile: Kette wie angezeigt (Absorption Z nach Z + 1), Topf als Emission (größeres nach kleinerem) */
const uebergang = (z: TopfZustand): [number, number] => (z.versuch === 1 ? [z.von, z.nach] : [Math.max(z.von, z.nach), Math.min(z.von, z.nach)]);

export const POTENZIALTOPF: SimDef = {
  id: "potenzialtopf",
  titel: "Potenzialtopf",
  kuerzel: "S19",
  regler: TOPF_REGLER,
  spalten: TOPF_SPALTEN,
  ansichten: [{ id: "topf", name: "Topf" }],
  auswertungen,
  start: START,
  daten: {
    titel: "Modelldaten anzeigen",
    absaetze: [
      "Das Elektron kann sich nur im Topf der Breite $L$ aufhalten, die Wände sind unendlich hoch. Die Wellenfunktion muss an den Wänden null sein, deshalb passen nur ganze halbe Wellenlängen in den Topf: $L = n \\cdot \\frac{\\lambda_{\\mathrm{e}}}{2}$. Mit $\\lambda_{\\mathrm{e}} = \\frac{h}{p}$ folgt $E_{n} = \\frac{n^{2} \\cdot h^{2}}{8 \\cdot m \\cdot L^{2}}$.",
      "Die Wellenfunktion ist $\\psi_{n}(x) = \\sqrt{\\frac{2}{L}} \\cdot \\sin(\\frac{n \\cdot \\pi \\cdot x}{L})$. Das Betragsquadrat $|\\psi_{n}|^{2}$ gibt an, wo man das Elektron wahrscheinlich findet. Der Zustand $n$ hat $n - 1$ Knoten.",
      "Springt das Elektron von einem höheren auf ein niedrigeres Niveau, sendet es ein Photon mit $\\lambda = \\frac{h \\cdot c}{\\Delta E}$ aus. Nimmt es ein Photon auf, springt es nach oben.",
      "Farbstoffkette: Die $\\pi$-Elektronen bewegen sich wie in einem Topf entlang der Kette. Die Länge ist $L = (N + 1) \\cdot 0{,}139\\,\\mathsf{nm}$ mit $N = 2 \\cdot Z$ Elektronen. Je zwei Elektronen besetzen ein Niveau, das Licht hebt ein Elektron vom höchsten besetzten Niveau $Z$ auf das nächste Niveau $Z + 1$.",
      "Das Modell ist eine grobe Näherung und passt nur zu Cyanin-Farbstoffen, deren Kette aus Kohlenstoff- und Stickstoffatomen besteht. Gemessene Werte solcher Cyanine sind etwa $310\\,\\mathsf{nm}$, $410\\,\\mathsf{nm}$, $510\\,\\mathsf{nm}$ und $625\\,\\mathsf{nm}$ für $Z = 2$ bis $5$; das Modell liegt um 3 bis 12 Prozent zu hoch. Für Polyene wie das $\\beta$-Carotin taugt es nicht. Vergleiche die berechnete mit der gemessenen Wellenlänge: Das Modell zeigt den Trend, nicht den genauen Wert.",
    ],
  },
  buehne: () => false,
  normalisiere: (z) => normalisiere(z) as SimZustand,
  messen(zs) {
    const z = normalisiere(zs);
    if (z.von === z.nach) return { ok: false, grund: "Wähle zwei verschiedene Niveaus für den Übergang." };
    const [von, nach] = uebergang(z);
    return { ok: true, werte: { L: breite(z), von, nach, lam: lambdaAblesen(z)! * 1e-9 } };
  },
  /** Kette: Absorption vom unteren zum oberen Niveau (von < nach), wie die Zahlenkarte; Topf: Emission (von > nach) */
  zeilenKennung: (zeile) => (zeile.werte.von! < zeile.werte.nach! ? "Kette" : undefined),
  /** Gleiche Breite und gleicher Übergang wie eine Zeile der Tabelle: keine neue Messung */
  doppelt(zs, tab, m) {
    const z = normalisiere(zs);
    const gleich = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1e-12, Math.abs(b));
    const [von, nach] = uebergang(z);
    const L = m?.L ?? breite(z);
    return tab.zeilen.some((x) => gleich(x.werte.L!, L) && x.werte.von === von && x.werte.nach === nach)
      ? "Diese Messung steht schon in der Tabelle. Ändere die Breite oder den Übergang, dann ist es eine neue Messung."
      : null;
  },
  kennzahlen: (zs) => kennzahlen(normalisiere(zs)),
  status: (zs) => statusText(normalisiere(zs)),
};
