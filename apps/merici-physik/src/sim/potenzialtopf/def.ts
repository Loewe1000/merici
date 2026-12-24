// Beschreibung des Potenzialtopfs für den Baukasten: Regler (Versuch, Breite, Doppelbindungen, Zustand, Übergang), Messspalten (L, n_i, n_f, λ),
// Auswertung (λ gegen L² → h), Statuszeile, Kennzahlen.
import type { AuswertungDef, MessErgebnis, ReglerDef, SimDef, SimZustand, SpaltenDef } from "../kern/typen";
import { C_LICHT, M_ELEKTRON } from "../kern/welle";
import { K, START, ORBITALE, FARBSTOFFE, bereich, bindungAusSteigung, bindungsZahl, breite, kettenX, emission, extinktion, kennzahlen, kettenLambda, lambdaAblesen, normalisiere, type TopfZustand } from "./physik";


const zahlen = (bis: number) => Array.from({ length: bis }, (_, i) => ({ wert: i + 1, name: String(i + 1) }));
const janein = (name: string) => [{ wert: 0, name: "aus" }, { wert: 1, name }];
/** Regler, die nur ein Level stellt (nie in der Bedienung) */
const still = (id: string, name: string, optionen = janein("an")): ReglerDef => ({ id, art: "wahl", name, optionen, versteckt: true });

export const TOPF_REGLER: ReglerDef[] = [
  { id: "versuch", art: "wahl", name: "Versuch", optionen: [{ wert: 0, name: "Elektron im Topf" }, { wert: 1, name: "Farbstoffkette" }, { wert: 2, name: "Fotometer" }, { wert: 3, name: "Wasserstoffatom" }, { wert: 4, name: "Würfel" }], gruppe: "haupt" },
  { id: "L", art: "regler", symbol: "L", name: "Breite des Topfes", einheit: "nm", faktor: 1e9, min: K.lMin, max: K.lMax, schritt: 1e-11, stellen: 2, wenn: { id: "versuch", in: [0, 4] }, gruppe: "haupt" },
  { id: "Z", art: "regler", symbol: "Z", name: "Länge der Kette: Zahl der Elektronenpaare", kurz: "Elektronenpaare", min: K.zMin, max: K.zMax, schritt: 1, stellen: 0, wenn: { id: "versuch", in: [1] }, gruppe: "haupt" },
  { id: "n", art: "wahl", symbol: "n", name: "Gezeigter Zustand (Wellenfunktion)", kurz: "Zustand", optionen: zahlen(K.nMax), wenn: { id: "versuch", in: [0] }, gruppe: "haupt" },
  { id: "von", art: "wahl", name: "Anfangsniveau (Übergang von)", kurz: "Übergang von", optionen: zahlen(K.nMax), wenn: [{ id: "versuch", in: [0] }, { id: "zeig", in: [2] }], gruppe: "haupt" },
  { id: "nach", art: "wahl", name: "Endniveau (Übergang nach)", kurz: "Übergang nach", optionen: zahlen(K.nMax), wenn: [{ id: "versuch", in: [0] }, { id: "zeig", in: [2] }], gruppe: "haupt" },
  { id: "farbstoff", art: "wahl", name: "Farbstoff (Länge der Kette)", kurz: "Farbstoff", optionen: FARBSTOFFE.map((z) => ({ wert: z, name: `${bindungsZahl(z)} Bindungen` })), wenn: { id: "versuch", in: [2] }, gruppe: "haupt" },
  { id: "lamP", art: "regler", symbol: "λ", name: "Wellenlänge am Fotometer", kurz: "Wellenlänge", einheit: "nm", min: K.lamMin, max: K.lamMax, schritt: 1, stellen: 0, wenn: { id: "versuch", in: [2] }, gruppe: "haupt" },
  { id: "orbital", art: "wahl", name: "Zustand des Wasserstoffatoms", kurz: "Zustand", optionen: ORBITALE.map((o, i) => ({ wert: i, name: o.name })), wenn: { id: "versuch", in: [3] }, gruppe: "haupt" },
  { id: "schnitt", art: "wahl", name: "Gezeigte Nachweise", optionen: [{ wert: 0, name: "alle" }, { wert: 1, name: "Schnitt durch den Kern" }], wenn: { id: "versuch", in: [3] }, gruppe: "haupt" },
  { id: "nx", art: "wahl", name: "Quantenzahl in x-Richtung", kurz: "Quantenzahl x", optionen: zahlen(K.qMax), wenn: { id: "versuch", in: [4] }, gruppe: "haupt" },
  { id: "ny", art: "wahl", name: "Quantenzahl in y-Richtung", kurz: "Quantenzahl y", optionen: zahlen(K.qMax), wenn: { id: "versuch", in: [4] }, gruppe: "haupt" },
  { id: "nz", art: "wahl", name: "Quantenzahl in z-Richtung", kurz: "Quantenzahl z", optionen: zahlen(K.qMax), wenn: { id: "versuch", in: [4] }, gruppe: "haupt" },
  still("zeig", "Gezeigtes im Topf", [{ wert: 0, name: "Welle" }, { wert: 1, name: "Energien" }, { wert: 2, name: "Übergang" }]),
  still("dichte", "Kurve der Aufenthaltswahrscheinlichkeit"),
  still("nachweis", "Nachweise"),
  still("unbest", "Unbestimmtheit"),
  { id: "treffer", art: "regler", name: "Zahl der Nachweise", min: 0, max: K.trefferMax, schritt: 1, stellen: 0, versteckt: true },
];

export const TOPF_SPALTEN: SpaltenDef[] = [
  { id: "L", symbol: "L", name: "Breite des Topfes", einheit: "nm", faktor: 1e9, stellen: 2 },
  { id: "von", symbol: "n", tex: "n_{\\mathrm{i}}", name: "Anfangsniveau", einheit: "", faktor: 1, stellen: 0 },
  { id: "nach", symbol: "n", tex: "n_{\\mathrm{f}}", name: "Endniveau", einheit: "", faktor: 1, stellen: 0 },
  { id: "b", symbol: "b", name: "Länge der Kette in Bindungen", einheit: "", faktor: 1, stellen: 0 },
  { id: "lam", symbol: "λ", name: "Wellenlänge", einheit: "nm", faktor: 1e9, stellen: 1 },
];
const SPALTEN_TOPF = TOPF_SPALTEN.filter((s) => s.id !== "b");
const SPALTEN_FOTOMETER = TOPF_SPALTEN.filter((s) => s.id === "b" || s.id === "lam");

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
  {
    id: "lam-b",
    titel: "$\\lambda$ gegen $\\frac{b^{2}}{b + 1}$: Länge einer Bindung",
    hinweis: "Die Kette ist $b$ Bindungen der Länge $d$ lang, also $L = b \\cdot d$, und hat $b$ $\\pi$-Elektronen. Im Topfmodell gilt $\\lambda = \\frac{8 \\cdot m \\cdot c \\cdot d^{2}}{h} \\cdot \\frac{b^{2}}{b + 1}$. Trägst du $\\lambda$ gegen $\\frac{b^{2}}{b + 1}$ auf, liegen die Punkte im Modell auf einer Ursprungsgeraden mit der Steigung $\\frac{8 \\cdot m \\cdot c \\cdot d^{2}}{h}$. Sie steht in $\\mathsf{nm}$, $1\\,\\mathsf{nm} = 10^{-9}\\,\\mathsf{m}$.",
    x: { symbol: "b²/(b+1)", tex: "\\frac{b^{2}}{b + 1}", einheit: "", faktor: 1 },
    y: { symbol: "λ", einheit: "nm", faktor: 1e9 },
    steigungEinheit: "nm",
    modell: "proportional",
    punkte: (zeilen) => zeilen.map((z) => [kettenX(z.werte.b!), z.werte.lam!] as [number, number]),
    ergebnis: (fit) => (fit.params[0]! > 0 ? { symbol: "d", name: "Länge einer Bindung", wert: bindungAusSteigung(fit.params[0]!), einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 } } : { fehler: "Die Steigung ist nicht positiv." }),
  },
];

export function statusText(z: TopfZustand): string {
  if (z.versuch === 1) {
    const lam = kettenLambda(z);
    const b = bereich(lam);
    return `Das Modell der Kette (grobe Näherung für Cyanin-Farbstoffe) hat ${2 * z.Z} π-Elektronen, die zwei an zwei die Niveaus 1 bis ${z.Z} besetzen. ${b === "sichtbar" ? "Die Kette nimmt Licht aus dem sichtbaren Bereich auf: Der Stoff wäre farbig." : b === "uv" ? "Die Kette nimmt nur ultraviolettes Licht auf: Der Stoff wäre farblos." : "Die Kette nimmt nur infrarotes Licht auf: Der Stoff wäre für das Auge farblos."}`;
  }
  if (z.versuch === 2) return "Die Lösung steht im Fotometer. Stelle die Wellenlänge ein und lies ab, wie stark die Lösung das Licht schwächt.";
  if (z.versuch === 3) return `Jeder Punkt ist ein Nachweis eines Elektrons im Zustand ${ORBITALE[z.orbital]!.name}. Nach jedem Nachweis wird der Zustand neu hergestellt.`;
  if (z.versuch === 4) return `Das Elektron sitzt im Würfel, Zustand ${z.nx}, ${z.ny}, ${z.nz}. Jeder Punkt ist ein Nachweis.`;
  if (z.nachweis === 1) return "Jeder Punkt ist ein Nachweis eines Elektrons. Nach jedem Nachweis wird derselbe Zustand neu hergestellt.";
  if (z.unbest === 1) return `Gezeigt ist die Welle des Zustands n = ${z.n}. Δx und Δp sagen, wie weit Ort und Impuls bei vielen Messungen streuen.`;
  if (z.zeig === 0) return `Gezeigt ist die Welle des Zustands n = ${z.n}. An den Wänden ist sie null.`;
  if (z.zeig === 1) return `Gezeigt sind die Energieniveaus und die Welle des Zustands n = ${z.n}.`;
  if (z.von === z.nach) return `Anfangs- und Endniveau sind gleich: Das Elektron bleibt auf Niveau ${z.von}. Für ein Photon braucht es zwei verschiedene Niveaus.`;
  const lam = lambdaAblesen(z)!;
  const b = bereich(lam * 1e-9);
  return `Das Elektron wechselt von Niveau ${z.von} nach Niveau ${z.nach} und ${emission(z) ? "sendet ein Photon aus" : "nimmt ein Photon auf"}. ${b === "sichtbar" ? "Das Licht ist sichtbar." : b === "uv" ? "Das Licht ist ultraviolett und unsichtbar." : "Das Licht ist infrarot und unsichtbar."}`;
}

/** Anfangs- und Endniveau der Tabellenzeile: Kette wie angezeigt (Absorption Z nach Z + 1), Topf als Emission (größeres nach kleinerem) */
const uebergang = (z: TopfZustand): [number, number] => (z.versuch === 1 ? [z.von, z.nach] : [Math.max(z.von, z.nach), Math.min(z.von, z.nach)]);

const MODELL = {
  titel: "Modelldaten anzeigen",
  absaetze: [
    "Das Elektron kann sich nur im Topf der Breite $L$ aufhalten, die Wände sind unendlich hoch. Die Wellenfunktion muss an den Wänden null sein, deshalb passen nur ganze halbe Wellenlängen in den Topf: $L = n \\cdot \\frac{\\lambda_{\\mathrm{e}}}{2}$. Mit $\\lambda_{\\mathrm{e}} = \\frac{h}{p}$ folgt $E_{n} = \\frac{n^{2} \\cdot h^{2}}{8 \\cdot m \\cdot L^{2}}$.",
    "Die Wellenfunktion ist $\\psi_{n}(x) = \\sqrt{\\frac{2}{L}} \\cdot \\sin(\\frac{n \\cdot \\pi \\cdot x}{L})$. Das Betragsquadrat $|\\psi_{n}|^{2}$ gibt an, wo man das Elektron wahrscheinlich findet. Der Zustand $n$ hat $n - 1$ Knoten.",
    "Springt das Elektron von einem höheren auf ein niedrigeres Niveau, sendet es ein Photon mit $\\lambda = \\frac{h \\cdot c}{\\Delta E}$ aus. Nimmt es ein Photon auf, springt es nach oben. Elektronenmasse $m = 9{,}109 \\cdot 10^{-31}\\,\\mathsf{kg}$, Lichtgeschwindigkeit $c = 2{,}998 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$.",
    "Farbstoffkette: Die $\\pi$-Elektronen bewegen sich wie in einem Topf entlang der Kette. Je zwei Elektronen besetzen ein Niveau, das Licht hebt ein Elektron vom höchsten besetzten Niveau auf das nächste. Das ist eine grobe Näherung und passt nur zu Cyanin-Farbstoffen, deren Kette aus Kohlenstoff- und Stickstoffatomen besteht. Für Polyene wie das $\\beta$-Carotin taugt sie nicht.",
  ],
};

export const POTENZIALTOPF: SimDef = {
  id: "potenzialtopf",
  titel: "Potenzialtopf",
  kuerzel: "S19",
  regler: TOPF_REGLER,
  spalten: TOPF_SPALTEN,
  ansichten: [{ id: "topf", name: "Topf" }],
  auswertungen,
  start: START,
  daten: MODELL,
  datenFuer: (zs) => {
    const z = normalisiere(zs);
    if (z.versuch !== 2) return MODELL;
    return {
      titel: "Gerätedaten anzeigen",
      absaetze: [
        "Das Fotometer schickt Licht einer einstellbaren Wellenlänge durch eine Küvette mit Lösung. Die Extinktion gibt an, wie stark die Lösung das Licht schwächt. Gemessen wird gegen eine Küvette mit reinem Lösungsmittel.",
        "Die vier Farbstoffe sind Cyanine. Ihre Ketten sind 6, 8, 10 oder 12 Bindungen lang. Lichtgeschwindigkeit $c = 2{,}998 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$, Elektronenmasse $m = 9{,}109 \\cdot 10^{-31}\\,\\mathsf{kg}$, $h = 6{,}626 \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$.",
      ],
    };
  },
  buehne: () => false,
  normalisiere: (z) => normalisiere(z) as SimZustand,
  spaltenFuer: (zs) => (normalisiere(zs).versuch === 2 ? SPALTEN_FOTOMETER : SPALTEN_TOPF),
  auswertungGilt: (id, zs) => (normalisiere(zs).versuch === 2) === (id === "lam-b"),
  messbar: (z) => normalisiere(z).versuch <= 2,
  aufbau: (zs) => (normalisiere(zs).versuch === 2 ? "fotometer" : "topf"),
  messen(zs): MessErgebnis {
    const z = normalisiere(zs);
    if (z.versuch >= 3) return { ok: false, grund: "Hier gibt es keine Messreihe. Wechsle zum Topf oder zum Fotometer." };
    if (z.versuch === 2) {
      // Das Kind entscheidet selbst, wo das Maximum liegt. Abgelehnt wird nur eine Stelle, an der die Lösung kaum etwas schluckt
      if (extinktion(z.farbstoff, z.lamP) < K.eNennenswert) return { ok: false, grund: "Hier schluckt die Lösung kaum Licht. Suche die Stelle, an der die Extinktion am größten ist." };
      return { ok: true, werte: { b: bindungsZahl(z.farbstoff), lam: z.lamP * 1e-9 } };
    }
    if (z.von === z.nach) return { ok: false, grund: "Wähle zwei verschiedene Niveaus für den Übergang." };
    const [von, nach] = uebergang(z);
    return { ok: true, werte: { L: breite(z), von, nach, lam: lambdaAblesen(z)! * 1e-9 } };
  },
  /** Kette: Absorption vom unteren zum oberen Niveau (von < nach), wie die Zahlenkarte; Topf: Emission (von > nach) */
  zeilenKennung: (zeile) => (zeile.werte.von !== undefined && zeile.werte.von < zeile.werte.nach! ? "Kette" : undefined),
  /** Gleiche Breite und gleicher Übergang wie eine Zeile der Tabelle: keine neue Messung */
  doppelt(zs, tab, m) {
    const z = normalisiere(zs);
    if (z.versuch === 2) return tab.zeilen.some((x) => x.werte.b === m?.b) ? "Für diesen Farbstoff steht schon eine Wellenlänge in der Tabelle. Wähle einen anderen oder lösche die Zeile." : null;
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
