// Beschreibung des RC-Kreises für den Baukasten: Regler, Messspalten (t, I, U_C), Auswertung (ln(I) gegen t → τ), Zeitverlauf der Uhr, Status.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, ReglerDef, SimDef, SpaltenDef } from "../kern/typen";
import { ableseToleranzA } from "./ablese";
import { K, MESS_ABSTAND_TAU, START, ablesen, kennzahlen, laufDauer, normalisiere, strom, tau, uC, zeitStellen, type RcZustand } from "./physik";

export const RC_REGLER: ReglerDef[] = [
  { id: "entladen", art: "schalter", name: "Schalter", an: "Entladen", aus: "Laden", gruppe: "haupt" },
  { id: "R", art: "regler", symbol: "R", name: "Widerstand", einheit: "kΩ", faktor: 1e-3, min: K.rMin, max: K.rMax, schritt: 500, stellen: 1, gruppe: "haupt", zahlVerbergen: (z) => z.ablesen !== 0 },
  { id: "C", art: "regler", symbol: "C", name: "Kapazität des Kondensators", kurz: "Kapazität", einheit: "µF", faktor: 1e6, min: K.cMin, max: K.cMax, schritt: 1e-5, stellen: 0, gruppe: "haupt", zahlVerbergen: (z) => z.ablesen !== 0 },
  { id: "U0", art: "regler", symbol: "U_0", name: "Spannung der Quelle", kurz: "Spannung", einheit: "V", min: K.uMin, max: K.uMax, schritt: 1, stellen: 0, gruppe: "haupt" },
  { id: "tempo", art: "wahl", name: "Ablauf", optionen: K.tempi.map((t) => ({ wert: t, name: t === 1 ? "normal" : `${t}-mal schneller` })), gruppe: "haupt" },
  // Wie I in die Tabelle kommt: Das Level legt es fest und sperrt es. Der Regler erscheint nur dort, wo das Kind abliest (Wert 1 oder 2).
  {
    id: "ablesen", art: "wahl", name: "Messwert", gruppe: "zusatz", versteckt: true, wenn: { id: "ablesen", in: [1, 2] },
    optionen: [{ wert: 0, name: "wird eingetragen" }, { wert: 1, name: "ablesen (großzügig)" }, { wert: 2, name: "ablesen" }],
  },
];

export const RC_SPALTEN: SpaltenDef[] = [
  { id: "t", symbol: "t", name: "Zeit", einheit: "s", faktor: 1, stellen: 2 },
  { id: "I", symbol: "I", name: "Stromstärke", einheit: "mA", faktor: 1e3, stellen: 3 },
  { id: "U", symbol: "U_C", name: "Spannung am Kondensator", einheit: "V", faktor: 1, stellen: 2 },
];

/** Spalten, wenn das Level das Ablesen verlangt (Zustand `ablesen` > 0): Das Kind liest I am Strommesser ab (in µA wie das Gerät und die Achse der Auswertung). Die Spannung am Kondensator steht nicht in der Tabelle:
 *  Aus ihr und R ließe sich I sofort rechnen, und die Auswertung braucht sie nicht. */
const mitAblesen = (spalten: readonly SpaltenDef[]): SpaltenDef[] => spalten.filter((s) => s.id !== "U").map((s) => (s.id === "I" ? { ...s, einheit: "µA", faktor: 1e6, stellen: 1, modus: "ablesen" as const, ablesart: "instrument" as const } : s));
const ableseSpaltenCache = new WeakMap<readonly SpaltenDef[], SpaltenDef[]>();

const auswertungen: AuswertungDef[] = [
  {
    id: "lnI-t",
    titel: "$\\ln(I)$ gegen $t$",
    hinweis: "Der Strom sinkt wie $I = I_{0} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}$. Dann ist $\\ln(I) = \\ln(I_{0}) - \\frac{t}{\\tau}$: eine Gerade mit der Steigung $-\\frac{1}{\\tau}$. Die Auswertung lässt Ströme unter $1\\,\\mathsf{\\mu A}$ weg.",
    x: { symbol: "t", einheit: "s", faktor: 1 },
    y: { symbol: "ln(I)", tex: "\\ln\\left(\\frac{I}{\\mathsf{\\mu A}}\\right)", einheit: "", faktor: 1 },
    steigungEinheit: "1/s",
    modell: "linear",
    punkte: (zeilen) => zeilen.filter((z) => z.werte.I! >= 1e-6).map((z) => [z.werte.t!, Math.log(z.werte.I! * 1e6)] as [number, number]),
    ergebnis: (fit: Fit) => {
      const a = fit.params[0]!;
      if (!Number.isFinite(a)) return { fehler: "Die Steigung lässt sich nicht bestimmen, weil die Messzeiten zu ähnlich sind. Übernimm Werte zu verschiedenen Zeiten." };
      if (!(a < 0)) return { fehler: "Der Strom sinkt nicht. Miss beim Entladen oder beim Laden zu verschiedenen Zeiten." };
      return { symbol: "τ", name: "Zeitkonstante des Kreises", wert: -1 / a, einheit: "s", anzeige: { einheit: "s", faktor: 1 } };
    },
  },
];

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",");

export function statusText(z: RcZustand): string {
  const t = tau(z);
  // Wo das Kind die Zeitkonstante selbst bestimmt (Ablesen), steht sie nicht im Text
  const tauSatz = z.ablesen > 0 ? "" : ` Die Zeitkonstante dieses Kreises ist ${de(t, zeitStellen(t))} s.`;
  return z.entladen
    ? `Der geladene Kondensator entlädt sich über den Widerstand. Der Strom ist am Anfang am größten und wird immer kleiner.${tauSatz}`
    : `Der leere Kondensator wird über den Widerstand aufgeladen. Der Strom ist am Anfang am größten und wird immer kleiner, bis der Kondensator voll ist.${tauSatz}`;
}

export const RC_KREIS: SimDef = {
  id: "rc-kreis",
  titel: "RC-Kreis: Laden und Entladen",
  kuerzel: "S5",
  regler: RC_REGLER,
  spalten: RC_SPALTEN,
  /** Wo das Level das Ablesen verlangt, ist I eine Ablese-Spalte (U entfällt). Ohne Ablesen (Standard, Aufgaben der Aufgabenwelt) bleibt alles wie bisher. */
  spaltenFuer(this: SimDef, zs) {
    if (normalisiere(zs).ablesen === 0) return this.spalten;
    let a = ableseSpaltenCache.get(this.spalten);
    if (!a) { a = mitAblesen(this.spalten); ableseSpaltenCache.set(this.spalten, a); }
    return a;
  },
  ansichten: [{ id: "schaltung", name: "Schaltung" }],
  auswertungen,
  start: START,
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Der Widerstand $R$ und der Kondensator $C$ liegen in Reihe. Beim Laden gilt $U_{C}(t) = U_{0} \\cdot \\left(1 - \\mathrm{e}^{-\\frac{t}{\\tau}}\\right)$ und $I(t) = \\frac{U_{0}}{R} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}$ mit der Zeitkonstanten $\\tau = R \\cdot C$. Beim Entladen sinken beide Größen wie $\\mathrm{e}^{-\\frac{t}{\\tau}}$.",
      "Die Fläche unter der Kurve $I(t)$ ist die Ladung $Q = C \\cdot U_{0}$, die zum Kondensator fließt oder von ihm abfließt. Nach der Halbwertszeit $T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2)$ ist der Strom auf die Hälfte gesunken.",
      "Der Ablauf wird für das Auge gedehnt oder gerafft. Er läuft nicht in Echtzeit, die Zeitachse zeigt aber die Zeit, die in der Schaltung vergeht. Der Pfeil im Schaltbild zeigt die technische Stromrichtung, vom Pluspol durch den Kreis zum Minuspol.",
    ],
  },
  buehne: () => false,
  zeit: {
    ds: (z) => tau(normalisiere(z)) / K.schritteProTau,
    tempo: (z) => { const n = normalisiere(z); return (n.tempo * tau(n)) / 2; },
    dauer: (z) => laufDauer(normalisiere(z)),
    schleife: () => false,
    neustartBei: ["R", "C", "U0", "entladen"],
  },
  normalisiere: (z) => normalisiere(z),
  // Messungen gehören zu einer Einstellung (R, C, U0, Laden/Entladen): Zeilen anderer Einstellungen blendet die Tabelle aus
  aufbau: (zs) => { const z = normalisiere(zs); return `${z.R}|${z.C}|${z.U0}|${z.entladen ? 1 : 0}`; },
  // Der Abstand zu bisherigen Zeiten: die neue Messzeit steht in m.t
  doppelt(zs, tab, m) {
    const jetzt = m.t;
    if (jetzt === undefined) return null;
    const z = normalisiere(zs);
    const min = MESS_ABSTAND_TAU * tau(z);
    const nah = tab.zeilen.find((r) => Math.abs(r.werte.t! - jetzt) < min - 1e-9);
    if (!nah) return null;
    const dt = Math.abs(nah.werte.t! - jetzt);
    // Beim Ablesen bestimmt das Kind τ selbst: Die Meldung nennt den Abstand nur in s (mit „0,4 τ“ wäre τ verraten)
    return dt < 1e-6
      ? `Zur Zeit ${de(nah.werte.t!, 2)} s steht schon eine Messung in der Tabelle. Übernimm einen Wert zu einer anderen Zeit.`
      : `Die Zeit liegt zu dicht an einer Messung bei ${de(nah.werte.t!, 2)} s. Lass mindestens ${de(min, 2)} s Abstand${z.ablesen > 0 ? "" : ` (${de(MESS_ABSTAND_TAU, 1)} τ)`}, damit die Messreihe die Kurve abdeckt.`;
  },
  messen(zs, t) {
    const z = normalisiere(zs);
    if (t === undefined) return { ok: false, grund: "Starte den Ablauf und übernimm die Werte, während er läuft oder angehalten ist." };
    const tt = Math.max(0, Math.min(t, laufDauer(z)));
    // Sollwert für die Ablesung: der wahre Strom zur Zeit der Messung (nicht auf drei Stellen gerundet); gilt nur, wenn das Level das Ablesen verlangt
    const i = strom(z, tt);
    return { ok: true, werte: { t: ablesen(tt), I: ablesen(i), U: ablesen(uC(z, tt)) }, ablesen: { I: { soll: i, tol: ableseToleranzA(i, z.ablesen) } } };
  },
  kennzahlen: (zs) => kennzahlen(normalisiere(zs)),
  status: (zs) => statusText(normalisiere(zs)),
};
