// Beschreibung der Elektronenbeugungsröhre für den Baukasten: Regler, Messspalten (U_A, D₁, D₂), Auswertungen (D gegen 1/√U_A → h), Statuszeile, Kennzahlen.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, ReglerDef, SimDef, SimZustand, SpaltenDef, Zeile } from "../kern/typen";
import { E_LADUNG, H_PLANCK, M_ELEKTRON } from "../kern/welle";
import { K, START, ableseToleranz, ebenen, kennzahlen, normalisiere, ringTrifftSchirm, schieberAblesen, schieberAbweichung, schieberAmRing, schieberSoll, ringSoll, verschiebung, type BeugungZustand } from "./physik";

export const BEUGUNG_REGLER: ReglerDef[] = [
  { id: "U", art: "regler", symbol: "U_A", name: "Beschleunigungsspannung", kurz: "Beschleunigung", einheit: "kV", faktor: 1e-3, min: K.uMin, max: K.uMax, schritt: 100, stellen: 1, gruppe: "haupt" },
  { id: "D1", art: "regler", symbol: "D_1", name: "Messschieber am inneren Ring", kurz: "Messschieber innen", einheit: "mm", faktor: 1000, min: 0, max: K.schieberMax, schritt: K.ablese, stellen: 1, gruppe: "haupt", wenn: [{ id: "ablesen", in: [0] }, { id: "backen", in: [1, 2] }] },
  { id: "D2", art: "regler", symbol: "D_2", name: "Messschieber am äußeren Ring", kurz: "Messschieber außen", einheit: "mm", faktor: 1000, min: 0, max: K.schieberMax, schritt: K.ablese, stellen: 1, gruppe: "haupt", wenn: [{ id: "ablesen", in: [0] }, { id: "backen", in: [2] }] },
  { id: "Bm", art: "regler", symbol: "B", name: "Magnet an der Röhre", kurz: "Magnet", einheit: "mT", faktor: 1000, min: -K.bMax, max: K.bMax, schritt: 0.0001, stellen: 1, gruppe: "haupt" },
  { id: "folie", art: "wahl", name: "Folie in der Röhre", gruppe: "zusatz", optionen: [{ wert: 0, name: "Graphit" }, { wert: 1, name: "Folie X" }] },
  { id: "rel", art: "schalter", name: "Relativistische Korrektur im Modell", kurz: "Relativistisch", an: "an", aus: "aus", gruppe: "zusatz" },
  { id: "ablesefehler", art: "schalter", name: "Ablesefehler von 0,5 mm", kurz: "Ablesefehler", an: "an", aus: "aus", gruppe: "fehler" },
  // Wie die Öffnung des Messschiebers in die Tabelle kommt: Das Level legt es fest und sperrt es. Beim Ablesen (Wert 1 oder 2) stellt das Kind die Backen in der Lupe des Panels
  // und liest die Öffnung am Nonius ab; die Regler D_1 und D_2 mit ihrer Zahl entfallen dann (sie würden den Messwert verraten).
  {
    id: "ablesen", art: "wahl", name: "Messwert", gruppe: "zusatz", versteckt: true, wenn: { id: "ablesen", in: [1, 2] },
    optionen: [{ wert: 0, name: "wird eingetragen" }, { wert: 1, name: "ablesen am Nonius mit Hilfslinie" }, { wert: 2, name: "ablesen am Nonius" }],
  },
  // Steuergrößen der Level ohne eigene Bedienung
  { id: "backen", art: "wahl", name: "Messschieber am Schirm", gruppe: "zusatz", versteckt: true, wenn: { id: "backen", in: [] }, optionen: [{ wert: 0, name: "keiner" }, { wert: 1, name: "nur innen" }, { wert: 2, name: "beide" }] },
  { id: "magnetDa", art: "schalter", name: "Magnet neben der Röhre", gruppe: "zusatz", versteckt: true, wenn: { id: "magnetDa", in: [] } },
  { id: "ohneH", art: "schalter", name: "Röhrendaten ohne das plancksche Wirkungsquantum", gruppe: "zusatz", versteckt: true, wenn: { id: "ohneH", in: [] } },
];

export const BEUGUNG_SPALTEN: SpaltenDef[] = [
  { id: "U", symbol: "U_A", name: "Beschleunigungsspannung", einheit: "kV", faktor: 1e-3, stellen: 1 },
  { id: "D1", symbol: "D_1", name: "Durchmesser des inneren Rings", einheit: "mm", faktor: 1000, stellen: 1 },
  { id: "D2", symbol: "D_2", name: "Durchmesser des äußeren Rings", einheit: "mm", faktor: 1000, stellen: 1 },
];

/** Spalten, wenn das Level das Ablesen verlangt (Zustand `ablesen` > 0): D₁ liest das Kind am Nonius ab und trägt es ein. D₂ fehlt in der Tabelle: Es stünde im festen
 *  Verhältnis zu D₁ und gäbe den Wert vor. Die App trägt D₂ trotzdem mit (versteckt), die Folien-Erkennung der Auswertung braucht es. */
const mitAblesen = (spalten: readonly SpaltenDef[]): SpaltenDef[] => spalten.filter((s) => s.id !== "D2").map((s) => (s.id === "D1" ? { ...s, modus: "ablesen" as const, ablesart: "nonius" as const } : s));
const ableseSpaltenCache = new WeakMap<readonly SpaltenDef[], SpaltenDef[]>();

/** Mittleres Verhältnis D₂/D₁ der Messreihe: bei Graphit etwa 1,73 (213 pm zu 123 pm), bei der Folie X etwa 1,15 (232 pm zu 201 pm) */
const verhaeltnis = (zeilen: readonly Zeile[]) => zeilen.reduce((s, z) => s + z.werte.D2! / z.werte.D1!, 0) / Math.max(1, zeilen.length);
/** Die Messreihe stammt von der Folie X (Netzebenenabstand unbekannt), wenn das Ringverhältnis klar unter dem von Graphit liegt */
const istFolieX = (zeilen: readonly Zeile[]) => verhaeltnis(zeilen) < 1.4;

/**
 * D gegen 1/√U_A: D ≈ (2·L·h / (d·√(2·m·e))) · 1/√U_A, die Steigung ist a = 2·L·h/(d·√(2·m·e)).
 * Eine Auswertung für alle Aufgaben, damit sie nichts verrät: Bei Graphit ist d gegeben und h gesucht (h = a·d·√(2·m·e)/(2·L)),
 * bei der Folie X ist h bekannt und d gesucht (d = 2·L·h/(a·√(2·m·e))). Welcher Fall vorliegt, folgt aus dem Ringverhältnis der Messreihe.
 */
const auswertung = (id: "D1" | "D2", dGraphit: number, nr: 1 | 2): AuswertungDef => ({
  id: `${id}-U`,
  titel: `$D_{${nr}}$ gegen $\\frac{1}{\\sqrt{U_{A}}}$`,
  hinweis: `Für kleine Winkel gilt $D_{${nr}} \\approx \\frac{2 \\cdot L \\cdot \\lambda}{d_{${nr}}}$ mit $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A}}}$. Die Steigung der Ursprungsgeraden ist $\\frac{2 \\cdot L \\cdot h}{d_{${nr}} \\cdot \\sqrt{2 \\cdot m \\cdot e}}$. Die Röhre hat $L = 13{,}5\\,\\mathsf{cm}$. Die Aufgabe sagt, welche der beiden Größen $h$ und $d_{${nr}}$ bekannt ist und welche du bestimmst.`,
  x: { symbol: "1/√U_A", tex: "\\frac{1}{\\sqrt{U_{A}}}", einheit: "1/√V", faktor: 1 },
  y: { symbol: `D_${nr}`, tex: `D_{${nr}}`, einheit: "mm", faktor: 1000 },
  steigungEinheit: "mm·√V",
  modell: "proportional",
  punkte: (zeilen) => zeilen.map((z) => [1 / Math.sqrt(z.werte.U!), z.werte[id]!] as [number, number]),
  ergebnis: (fit: Fit, zeilen) => {
    // Wächter: Die Gerade gilt nur für eine Folie. Die Folie ist ein Regler ohne Tabellenspalte, sie steht in der Einstellung der Zeile (alte Zeilen ohne Einstellung zählen nicht).
    const folien = new Set(zeilen.map((z) => z.einstellung?.folie).filter((f) => f !== undefined));
    if (folien.size > 1) return { fehler: "In der Tabelle stehen Messungen von zwei verschiedenen Folien. Die Gerade gilt nur für eine Folie. Lösche die Zeilen der anderen Folie." };
    const a = fit.params[0]!;
    if (!(a > 0)) return { fehler: "Die Steigung ist nicht positiv." };
    if (istFolieX(zeilen)) return { symbol: `d_{${nr}}`, name: `Netzebenenabstand des ${nr === 1 ? "inneren" : "äußeren"} Rings`, wert: (2 * K.L * H_PLANCK) / (a * Math.sqrt(2 * M_ELEKTRON * E_LADUNG)), einheit: "m", anzeige: { einheit: "pm", faktor: 1e12 } };
    return { symbol: "h", name: "plancksches Wirkungsquantum", wert: (a * dGraphit * Math.sqrt(2 * M_ELEKTRON * E_LADUNG)) / (2 * K.L), einheit: "J·s" };
  },
});

/** Wellenlänge aus dem Ring gegen 1/v aus der Spannung: Ist λ antiproportional zu v, liegt eine Ursprungsgerade mit der Steigung λ·v vor (Kleinwinkelnäherung, nur Graphit) */
const geschwindigkeit = (U: number) => Math.sqrt((2 * E_LADUNG * U) / M_ELEKTRON);
const lambdaGegenV: AuswertungDef = {
  id: "lambda-v",
  titel: "$\\lambda$ gegen $\\frac{1}{v}$",
  hinweis: "Jeder Punkt ist eine Messung: $\\lambda \\approx \\frac{D_{1} \\cdot d_{1}}{2 \\cdot L}$ aus deinem Ring, $v = \\sqrt{\\frac{2 \\cdot e \\cdot U_{A}}{m}}$ aus der Spannung. Die Steigung der Ursprungsgeraden ist $\\lambda \\cdot v$.",
  x: { symbol: "1/v", tex: "\\frac{1}{v}", einheit: "ns/m", faktor: 1e9 },
  y: { symbol: "λ", tex: "\\lambda", einheit: "pm", faktor: 1e12 },
  steigungEinheit: "pm·m/ns",
  modell: "proportional",
  punkte: (zeilen) => zeilen.map((z) => [1 / geschwindigkeit(z.werte.U!), (z.werte.D1! * K.d1) / (2 * K.L)] as [number, number]),
  ergebnis: (fit: Fit, zeilen) => {
    if (zeilen.some((z) => z.einstellung?.folie === 1)) return { fehler: "Diese Auswertung rechnet mit dem Netzebenenabstand von Graphit. Lösche die Zeilen der Folie X." };
    const a = fit.params[0]!;
    if (!(a > 0)) return { fehler: "Die Steigung ist nicht positiv." };
    return { symbol: "\\lambda \\cdot v", name: "Produkt aus Wellenlänge und Geschwindigkeit", wert: a, einheit: "m²/s" };
  },
};

/** Folie und Ablese-Modus des zuletzt gezeigten Zustands (für die Röhrendaten, siehe `daten`) */
let folieAktuell = 0;
let ableseAktuell = false;
let ohneHAktuell = false;

export function statusText(z: BeugungZustand): string {
  const v = verschiebung(z);
  const m = Math.abs(z.Bm) > 0 ? ` Der Magnet lenkt die Elektronen ab: Das ganze Muster ist ${v > 0 ? "nach rechts" : "nach links"} verschoben.` : "";
  const [d1, d2] = ebenen(z);
  let aus = "";
  if (!ringTrifftSchirm(z, d1) && !ringTrifftSchirm(z, d2) && Math.abs(v) > K.schirmR) aus = " Das Muster liegt außerhalb des Schirms. Verkleinere das Magnetfeld.";
  else if (Math.abs(v) > K.schirmR) aus = " Die Mitte des Musters liegt schon außerhalb des Schirms, nur noch Teile der Ringe sind zu sehen.";
  else if (Math.abs(v) + 0.0001 > K.schirmR * 0.6) aus = " Ein Teil des Musters liegt schon am Rand des Schirms.";
  return `Um den hellen Fleck in der Mitte liegen zwei unscharfe Ringe.${m}${aus}`;
}

/** Rückmeldung, wie weit der Messschieber vom Ring entfernt ist (grob in ganzen Millimetern, damit der Durchmesser nicht auf 0,1 mm verraten wird) */
function abstandText(z: BeugungZustand, i: 1 | 2): string {
  const a = schieberAbweichung(z, i);
  // Beim Ablesen sagt die Meldung die Richtung, aber keine Größe: Das Anlegen der Backen ist Handwerk, das Ablesen am Nonius bleibt die Aufgabe
  if (z.ablesen > 0) return a > 0 ? "Die Backen sind zu weit offen. Schiebe sie enger, bis sie auf der Mitte des hellen Rings stehen und grün werden." : "Die Backen sind zu eng. Schiebe sie weiter auseinander, bis sie auf der Mitte des hellen Rings stehen und grün werden.";
  const mm = Math.abs(a) * 1000;
  const richtung = a > 0 ? "zu weit offen" : "zu eng";
  if (mm < 1) return `Er ist nur knapp daneben und ein wenig ${richtung}. Erlaubt sind 0,5 mm Abweichung.`;
  return `Er ist etwa ${Math.round(mm)} mm ${richtung}. Erlaubt sind 0,5 mm.`;
}

export const ELEKTRONENBEUGUNG: SimDef = {
  id: "elektronenbeugung",
  titel: "Elektronenbeugungsröhre",
  kuerzel: "S2",
  regler: BEUGUNG_REGLER,
  spalten: BEUGUNG_SPALTEN,
  /** Wo das Level das Ablesen verlangt, sind D₁ und D₂ Ablese-Spalten. Ohne Ablesen (Standard, Aufgaben der Aufgabenwelt) bleibt alles wie bisher. */
  spaltenFuer(this: SimDef, zs) {
    if (normalisiere(zs).ablesen === 0) return this.spalten;
    let a = ableseSpaltenCache.get(this.spalten);
    if (!a) { a = mitAblesen(this.spalten); ableseSpaltenCache.set(this.spalten, a); }
    return a;
  },
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "messblick", name: "Schirm" }, { id: "schema", name: "Schemablick" }],
  auswertungen: [auswertung("D1", K.d1, 1), auswertung("D2", K.d2, 2), lambdaGegenV],
  start: START,
  /** Röhrendaten je eingesetzter Folie: bei Folie X stehen keine Graphitwerte im Kasten (SimPlayer liest `daten` nach `status` im selben Durchlauf, `folieAktuell` kommt von dort) */
  get daten() {
    const x = folieAktuell === 1;
    return {
      titel: "Röhrendaten anzeigen",
      absaetze: [
        x
          ? "Der Abstand zwischen Folie X und Schirm ist $L = 13{,}5\\,\\mathsf{cm}$. Die Netzebenenabstände der Folie X sind unbekannt."
          : "Der Abstand zwischen Graphitfolie und Schirm ist $L = 13{,}5\\,\\mathsf{cm}$. Graphit hat zwei Netzebenenabstände: $d_{1} = 213\\,\\mathsf{pm}$ (innerer Ring) und $d_{2} = 123\\,\\mathsf{pm}$ (äußerer Ring).",
        "Die Elektronen sind nach der Spannung $U_{A}$ mit der Wellenlänge $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A}}}$ unterwegs.",
        ...(x ? [] : ["Unter den weiteren Einstellungen kannst du statt Graphit die Folie X einsetzen. Ihre Netzebenenabstände sind unbekannt."]),
        `Konstanten: ${ohneHAktuell ? "" : "$h = 6{,}626 \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$, "}$e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$, $m_{e} = 9{,}109 \\cdot 10^{-31}\\,\\mathsf{kg}$.`,
        ableseAktuell
          ? "Der Messschieber hat einen Nonius. Stelle die Backen so ein, dass sie die Mitte des unscharfen inneren Rings berühren, und lies die Öffnung am Nonius ab."
          : "Der Messschieber hat zwei Paare von Backen. Stelle die Backen so ein, dass sie die Mitte der unscharfen Ringe berühren, und lies den Durchmesser ab.",
      ],
    };
  },
  normalisiere: (z) => normalisiere(z) as SimZustand,
  messen(zs) {
    const z = normalisiere(zs);
    if (!schieberAmRing(z, 1)) return { ok: false, grund: z.ablesen > 0 ? abstandText(z, 1) : `Der Messschieber steht nicht am inneren Ring. ${abstandText(z, 1)}` };
    // Beim Ablesen verlangt nur der innere Ring die Backen (D₂ bestimmt die App selbst)
    if (z.ablesen === 0 && !schieberAmRing(z, 2)) return { ok: false, grund: `Der Messschieber steht nicht am äußeren Ring. ${abstandText(z, 2)}` };
    if (z.ablesen === 0) return { ok: true, werte: { U: z.U, D1: schieberAblesen(z, 1), D2: schieberAblesen(z, 2) } };
    const werte = { U: z.U, D1: schieberAblesen(z, 1), D2: ringSoll(z, 2) };
    // Ablesen am Nonius: Sollwert ist die Öffnung, die das Kind eingestellt hat (auf 0,1 mm); die Toleranz hängt an der Ablesestufe (mit Hilfslinie ±0,25 mm, sonst ±0,15 mm)
    const tol = ableseToleranz(z);
    return { ok: true, werte: { ...werte, D1: schieberSoll(z, 1) }, ablesen: { D1: { soll: schieberSoll(z, 1), tol } } };
  },
  kennzahlen: (zs) => kennzahlen(normalisiere(zs)),
  status: (zs) => { const z = normalisiere(zs); folieAktuell = z.folie; ableseAktuell = z.ablesen > 0; ohneHAktuell = z.ohneH; return statusText(z); },
  // Die Korrektur gehört zum Aufbau (andere Wellenlängenformel). Die Folie nicht: Der Folienvergleich braucht beide Folien in einer Tabelle, die Zeile merkt sich die Folie (`einstellung`), die Auswertung prüft sie
  aufbau: (zs) => { const z = normalisiere(zs); return z.rel ? "rel" : "klass"; },
  /** Kennung neben dem ersten Wert: welche Folie bei der Messung eingesetzt war (Zeilen ohne gespeicherte Einstellung: keine Kennung) */
  zeilenKennung: (zeile) => (zeile.einstellung?.folie === undefined ? undefined : zeile.einstellung.folie === 1 ? "Folie X" : "Graphit"),
  doppelt(zs, tab) {
    const z = normalisiere(zs);
    // gleiche Spannung und gleiche Folie: dieselbe Messung (eine andere Folie bei gleicher Spannung ist die Vergleichsmessung)
    const folie = (x: Zeile) => (x.einstellung?.folie === 1 ? 1 : 0);
    return tab.zeilen.some((x) => Math.abs(x.werte.U! - z.U) < 1 && folie(x) === z.folie)
      ? "Diese Einstellung steht schon in der Tabelle. Ändere die Spannung oder die Folie, dann ist es eine neue Messung."
      : null;
  },
};
