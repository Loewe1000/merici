// Beschreibung des RC-Kreises für den Baukasten: Regler, Messspalten (t, I, U_C), Auswertung (ln(I) gegen t → τ), Zeitverlauf der Uhr, Status.
import type { Fit } from "@schule/luecken/src/content/fit";
import { exponentialKurve } from "../kern/kurven";
import type { AuswertungDef, MessErgebnis, ReglerDef, SimDef, SpaltenDef } from "../kern/typen";
import { ableseToleranzA } from "./ablese";
import { HALB_TOL, K, MESS_ABSTAND_TAU, START, VOLT_TOL, ablesen, kennzahlen, laufDauer, normalisiere, strom, tau, uC, uhrSchritt, zeitRate, zeitStellen, type RcZustand } from "./physik";

export const RC_REGLER: ReglerDef[] = [
  { id: "entladen", art: "schalter", name: "Schalter", an: "Entladen", aus: "Laden", gruppe: "haupt" },
  { id: "R", art: "regler", symbol: "R", name: "Widerstand", einheit: "kΩ", faktor: 1e-3, min: K.rMin, max: K.rMax, schritt: 500, stellen: 1, gruppe: "haupt", zahlVerbergen: (z) => z.ablesen !== 0 && !z.unbekannt && z.volt !== 2 },
  { id: "C", art: "regler", symbol: "C", name: "Kapazität des Kondensators", kurz: "Kapazität", einheit: "µF", faktor: 1e6, min: K.cMin, max: K.cMax, schritt: 1e-5, stellen: 0, gruppe: "haupt", zahlVerbergen: (z) => z.ablesen !== 0 && z.volt !== 2, wenn: { id: "unbekannt", in: [0] } },
  { id: "U0", art: "regler", symbol: "U_0", name: "Spannung der Quelle", kurz: "Spannung", einheit: "V", min: K.uMin, max: K.uMax, schritt: 1, stellen: 0, gruppe: "haupt" },
  { id: "tempo", art: "wahl", name: "Ablauf", kurz: "Tempo", optionen: K.tempi.map((t) => ({ wert: t, name: t === 1 ? "normal" : `${t}-mal schneller` })), gruppe: "haupt" },
  // Wie I in die Tabelle kommt: Das Level legt es fest und sperrt es. Der Regler erscheint nur dort, wo das Kind abliest (Wert 1 oder 2).
  {
    id: "ablesen", art: "wahl", name: "Messwert", gruppe: "zusatz", versteckt: true, wenn: { id: "ablesen", in: [1, 2] },
    optionen: [{ wert: 0, name: "wird eingetragen" }, { wert: 1, name: "ablesen (großzügig)" }, { wert: 2, name: "ablesen" }],
  },
  // Unbekannter Kondensator (Messauftrag): Das Level legt es fest und sperrt es
  { id: "unbekannt", art: "wahl", name: "Kondensator", gruppe: "zusatz", versteckt: true, wenn: { id: "unbekannt", in: [1] }, optionen: [{ wert: 0, name: "bekannt" }, { wert: 1, name: "unbekannt" }] },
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

/** Beim unbekannten Kondensator schreibt man den gewählten Widerstand mit ins Protokoll */
const SPALTE_R: SpaltenDef = { id: "R", symbol: "R", name: "Widerstand", einheit: "kΩ", faktor: 1e-3, stellen: 1 };
const unbekanntCache = new WeakMap<readonly SpaltenDef[], SpaltenDef[]>();

/** Spannungsmesser: U_C wird abgelesen */
const SPALTEN_U: SpaltenDef[] = [RC_SPALTEN[0]!, { ...RC_SPALTEN[2]!, modus: "ablesen", ablesart: "instrument" }];
/** Halbwertsmessung: je Aufbau eine Zeile mit R, C, R·C und der gestoppten Zeit */
const SPALTEN_HALB: SpaltenDef[] = [
  SPALTE_R,
  { id: "C", symbol: "C", name: "Kapazität", einheit: "µF", faktor: 1e6, stellen: 0 },
  { id: "RC", symbol: "R C", tex: "R \\cdot C", name: "Produkt aus Widerstand und Kapazität", einheit: "s", faktor: 1, stellen: 2 },
  { id: "T", symbol: "T_{1/2}", name: "Halbwertszeit", einheit: "s", faktor: 1, stellen: 2 },
];

/** Beim Entladen die Spannung am Kondensator, beim Laden die Spannung, die noch fehlt */
const restSpannung = (z: Parameters<AuswertungDef["punkte"]>[0][number]) => (z.werte.E ? z.werte.U! : z.werte.U0! - z.werte.U!);
const uPunkte = (zeilen: Parameters<AuswertungDef["punkte"]>[0]) => zeilen.filter((z) => restSpannung(z) >= 0.3).map((z) => [z.werte.t!, Math.log(restSpannung(z))] as [number, number]);

const lnPunkte = (zeilen: Parameters<AuswertungDef["punkte"]>[0]) => zeilen.filter((z) => z.werte.I! >= 1e-6).map((z) => [z.werte.t!, Math.log(z.werte.I! * 1e6)] as [number, number]);

const auswertungen: AuswertungDef[] = [
  {
    id: "lnI-t",
    titel: "$\\ln(I)$ gegen $t$",
    hinweis: "Der Strom sinkt wie $I = I_{0} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}$. Dann ist $\\ln(I) = \\ln(I_{0}) - \\frac{t}{\\tau}$: eine Gerade mit der Steigung $-\\frac{1}{\\tau}$. Die Auswertung lässt Ströme unter $1\\,\\mathsf{\\mu A}$ weg.",
    x: { symbol: "t", einheit: "s", faktor: 1 },
    y: { symbol: "ln(I)", tex: "\\ln\\left(\\frac{I}{\\mathsf{\\mu A}}\\right)", einheit: "", faktor: 1 },
    steigungEinheit: "1/s",
    modell: "linear",
    punkte: lnPunkte,
    ergebnis: (fit: Fit) => {
      const a = fit.params[0]!;
      if (!Number.isFinite(a)) return { fehler: "Die Steigung lässt sich nicht bestimmen, weil die Messzeiten zu ähnlich sind. Übernimm Werte zu verschiedenen Zeiten." };
      if (!(a < 0)) return { fehler: "Der Strom sinkt nicht. Miss beim Entladen oder beim Laden zu verschiedenen Zeiten." };
      return { symbol: "τ", name: "Zeitkonstante des Kreises", wert: -1 / a, einheit: "s", anzeige: { einheit: "s", faktor: 1 } };
    },
  },
  {
    id: "c-lnI",
    titel: "Exponentielle Regression",
    hinweis: "Die Auswertung trägt $\\ln(I)$ gegen $t$ auf. Folgt $I$ einer Exponentialfunktion, liegen die Punkte auf einer Geraden. Ihre Steigung ist $m = -\\frac{1}{\\tau} = -\\frac{1}{R \\cdot C}$.",
    x: { symbol: "t", einheit: "s", faktor: 1 },
    y: { symbol: "ln(I)", tex: "\\ln\\left(\\frac{I}{\\mathsf{\\mu A}}\\right)", einheit: "", faktor: 1 },
    steigungEinheit: "1/s",
    modell: "linear",
    konstant: ["R"],
    punkte: lnPunkte,
    ergebnis: (fit: Fit, zeilen) => {
      if (lnPunkte(zeilen).length < 5) return { fehler: "Nimm mindestens fünf Werte von mindestens $1\\,\\mathsf{\\mu A}$ zu verschiedenen Zeiten auf." };
      const a = fit.params[0]!;
      if (!Number.isFinite(a) || !(a < 0)) return { fehler: "Der Strom sinkt in deiner Reihe nicht. Miss während eines einzigen Vorgangs zu verschiedenen Zeiten." };
      const R = zeilen[0]!.werte.R!;
      return { symbol: "C", name: "Kapazität des Kondensators", wert: -1 / (a * R), einheit: "F", anzeige: { einheit: "µF", faktor: 1e6 } };
    },
  },
  {
    id: "i-t",
    titel: "$I$ gegen $t$",
    hinweis: "Passt eine Gerade zu deinen Punkten? Vergleiche, wie weit sie am Anfang, in der Mitte und am Ende daneben liegt.",
    x: { symbol: "t", einheit: "s", faktor: 1 },
    y: { symbol: "I", einheit: "µA", faktor: 1e6 },
    steigungEinheit: "µA/s",
    modell: "linear",
    punkte: (zeilen) => zeilen.map((z) => [z.werte.t!, z.werte.I!] as [number, number]),
    ergebnis: (fit: Fit) => ({ symbol: "m", name: "Steigung", wert: fit.params[0]!, einheit: "A/s" }),
  },
  {
    id: "I-t-exp",
    titel: "Exponentielle Regression",
    hinweis: "Die Auswertung legt eine Exponentialkurve $I(t) = I_{0} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}$ durch deine Punkte.",
    x: { symbol: "t", einheit: "s", faktor: 1 },
    y: { symbol: "I", einheit: "µA", faktor: 1e6 },
    modell: "kurve",
    kurve: exponentialKurve,
    punkte: (zeilen) => zeilen.filter((z) => z.werte.I! > 0).map((z) => [z.werte.t!, z.werte.I!] as [number, number]),
    ergebnis: (fit: Fit) => {
      const b = fit.params[1]!;
      if (!(b < 0)) return { fehler: "Der Strom sinkt in deiner Reihe nicht. Miss während eines einzigen Vorgangs zu verschiedenen Zeiten." };
      return { symbol: "τ", name: "Zeitkonstante", wert: -1 / b, einheit: "s", anzeige: { einheit: "s", faktor: 1 } };
    },
  },
  {
    id: "lnU-t",
    titel: "Logarithmus der Spannung gegen $t$",
    hinweis: "Beim Entladen steht $U$ für $U_{C}$, beim Laden für die fehlende Spannung $U_{0} - U_{C}$. In beiden Fällen sinkt $U$ exponentiell, $\\ln(U)$ gegen $t$ ist eine Gerade mit der Steigung $m = -\\frac{1}{\\tau}$. Werte unter $0{,}3\\,\\mathsf{V}$ bleiben weg.",
    x: { symbol: "t", einheit: "s", faktor: 1 },
    y: { symbol: "ln(U)", tex: "\\ln\\left(\\frac{U}{\\mathsf{V}}\\right)", einheit: "", faktor: 1 },
    steigungEinheit: "1/s",
    modell: "linear",
    konstant: ["E"],
    punkte: uPunkte,
    ergebnis: (fit: Fit, zeilen) => {
      if (uPunkte(zeilen).length < 4) return { fehler: "Nimm mindestens vier Werte zu verschiedenen Zeiten auf, bei denen $U$ noch mindestens $0{,}3\\,\\mathsf{V}$ ist." };
      const a = fit.params[0]!;
      if (!Number.isFinite(a) || !(a < 0)) return { fehler: "Die Spannung $U$ sinkt in deiner Reihe nicht. Miss während eines einzigen Vorgangs zu verschiedenen Zeiten." };
      return { symbol: "τ", name: "Zeitkonstante des Kreises", wert: -1 / a, einheit: "s", anzeige: { einheit: "s", faktor: 1 } };
    },
  },
  {
    id: "t-halb",
    titel: "$T_{\\frac{1}{2}}$ gegen $R \\cdot C$",
    hinweis: "Liegen die Punkte auf einer Geraden durch den Ursprung, ist $T_{\\frac{1}{2}}$ proportional zu $R \\cdot C$. Die Steigung ist die Zahl, mit der du $R \\cdot C$ malnehmen musst.",
    x: { symbol: "RC", tex: "R \\cdot C", einheit: "s", faktor: 1 },
    y: { symbol: "T_{1/2}", tex: "T_{\\frac{1}{2}}", einheit: "s", faktor: 1 },
    modell: "proportional",
    steigungEinheit: "s/s",
    punkte: (zeilen) => zeilen.map((z) => [z.werte.RC!, z.werte.T!] as [number, number]),
    ergebnis: (fit: Fit) => ({ symbol: "k", name: "Steigung", wert: fit.params[0]!, einheit: "" }),
  },
];

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",");

export function statusText(z: RcZustand): string {
  const t = tau(z);
  // Wo das Kind die Zeitkonstante selbst bestimmt (Ablesen), steht sie nicht im Text
  const tauSatz = z.ablesen > 0 || z.unbekannt ? "" : ` Die Zeitkonstante dieses Kreises ist ${de(t, zeitStellen(t))} s.`;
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
    const z = normalisiere(zs);
    if (z.volt) return z.volt === 2 ? SPALTEN_HALB : SPALTEN_U;
    if (z.ablesen === 0) return this.spalten;
    if (z.unbekannt) {
      let u = unbekanntCache.get(this.spalten);
      if (!u) { const s = mitAblesen(this.spalten); u = [s[0]!, SPALTE_R, ...s.slice(1)]; unbekanntCache.set(this.spalten, u); }
      return u;
    }
    let a = ableseSpaltenCache.get(this.spalten);
    if (!a) { a = mitAblesen(this.spalten); ableseSpaltenCache.set(this.spalten, a); }
    return a;
  },
  ansichten: [{ id: "schaltung", name: "Schaltung" }],
  auswertungen,
  auswertungGilt: (id, zs) => {
    const z = normalisiere(zs);
    if (z.volt) return id === (z.volt === 2 ? "t-halb" : "lnU-t");
    return id !== "lnU-t" && id !== "t-halb" && (id === "c-lnI") === (z.unbekannt === 1);
  },
  start: START,
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Netzgerät: $2\\,\\mathsf{V}$ bis $12\\,\\mathsf{V}$. Widerstände: $1\\,\\mathsf{k\\Omega}$ bis $100\\,\\mathsf{k\\Omega}$. Kondensatoren: $10\\,\\mathsf{\\mu F}$ bis $470\\,\\mathsf{\\mu F}$. Widerstand und Kondensator liegen in Reihe.",
      "Der Strommesser liegt in Reihe, der Spannungsmesser parallel zum Kondensator. Das Zeigerinstrument wählt seinen Messbereich selbst, er steht unter dem Gerät.",
      "Beim Messen läuft der Ablauf in der Einstellung „normal“ in Echtzeit, sonst nicht immer. Die Zeitachse und die Stoppuhr zeigen aber die Zeit, die in der Schaltung vergeht. Der Pfeil im Schaltbild zeigt die technische Stromrichtung, vom Pluspol durch den Kreis zum Minuspol. Die Diagramme zeigen den Betrag des Stroms.",
    ],
  },
  buehne: () => false,
  zeit: {
    ds: (z) => uhrSchritt(normalisiere(z)),
    tempo: (z) => zeitRate(normalisiere(z)),
    dauer: (z) => laufDauer(normalisiere(z)),
    schleife: () => false,
    neustartBei: ["R", "C", "U0", "entladen", "unbekannt"],
  },
  normalisiere: (z) => normalisiere(z),
  // Messungen gehören zu einer Einstellung (R, C, U0, Laden/Entladen): Zeilen anderer Einstellungen blendet die Tabelle aus
  aufbau: (zs) => { const z = normalisiere(zs); return z.volt === 2 ? "halb" : `${z.R}|${z.C}|${z.U0}|${z.entladen ? 1 : 0}`; },
  // Der Abstand zu bisherigen Zeiten: die neue Messzeit steht in m.t
  doppelt(zs, tab, m) {
    if (normalisiere(zs).volt === 2) {
      return tab.zeilen.some((r) => r.werte.R === m.R && r.werte.C === m.C)
        ? "Für diesen Widerstand und diesen Kondensator steht die Halbwertszeit schon in der Tabelle. Ändere den Widerstand oder den Kondensator und miss neu."
        : null;
    }
    const jetzt = m.t;
    if (jetzt === undefined) return null;
    const z = normalisiere(zs);
    // beim unbekannten Kondensator fester Abstand (ein Vielfaches von τ verriete τ)
    const min = z.unbekannt ? 1 : MESS_ABSTAND_TAU * tau(z);
    const nah = tab.zeilen.find((r) => Math.abs(r.werte.t! - jetzt) < min - 1e-9);
    if (!nah) return null;
    const dt = Math.abs(nah.werte.t! - jetzt);
    // Beim Ablesen bestimmt das Kind τ selbst: Die Meldung nennt den Abstand nur in s (mit „0,4 τ“ wäre τ verraten)
    if (z.unbekannt && dt >= 1e-6) return `Die Zeit liegt zu dicht an einer Messung bei ${de(nah.werte.t!, 2)} s. Lass mindestens 1 s Abstand. Läuft dir alles zu schnell ab, wähle einen größeren Widerstand.`;
    return dt < 1e-6
      ? `Zur Zeit ${de(nah.werte.t!, 2)} s steht schon eine Messung in der Tabelle. Übernimm einen Wert zu einer anderen Zeit.`
      : `Die Zeit liegt zu dicht an einer Messung bei ${de(nah.werte.t!, 2)} s. Lass mindestens ${de(min, 2)} s Abstand${z.ablesen > 0 ? "" : ` (${de(MESS_ABSTAND_TAU, 1)} τ)`}, damit die Messreihe die Kurve abdeckt.`;
  },
  messen(zs, t): MessErgebnis {
    const z = normalisiere(zs);
    if (t === undefined) return { ok: false, grund: "Starte den Ablauf und übernimm die Werte, während er läuft oder angehalten ist." };
    const tt = Math.max(0, Math.min(t, laufDauer(z)));
    // Sollwert für die Ablesung: der wahre Strom zur Zeit der Messung (nicht auf drei Stellen gerundet); gilt nur, wenn das Level das Ablesen verlangt
    const i = strom(z, tt);
    if (z.volt === 2) {
      const u = uC(z, tt), halb = z.U0 / 2;
      if (!z.entladen) return { ok: false, grund: "Die Halbwertszeit misst du hier beim Entladen. Stelle den Schalter auf Entladen." };
      if (Math.abs(u - halb) > HALB_TOL) return { ok: false, grund: `Halte an, wenn der Zeiger bei ${de(halb, 1)} V steht. Du hast zu ${u > halb ? "früh" : "spät"} angehalten${u > halb ? "" : ", beginne mit „Neustart“ von vorn"}.` };
      const werte: Record<string, number> = { R: z.R, C: z.C, RC: ablesen(tau(z), 4), T: ablesen(tt) };
      return { ok: true, werte };
    }
    if (z.volt === 1) {
      const u = uC(z, tt);
      const werte: Record<string, number> = { t: ablesen(tt), U: ablesen(u), E: z.entladen ? 1 : 0, U0: z.U0 };
      return { ok: true, werte, ablesen: { U: { soll: u, tol: VOLT_TOL } } };
    }
    return { ok: true, werte: { t: ablesen(tt), I: ablesen(i), U: ablesen(uC(z, tt)), ...(z.unbekannt ? { R: z.R } : {}) }, ablesen: { I: { soll: i, tol: ableseToleranzA(i, z.ablesen) } } };
  },
  kennzahlen: (zs) => kennzahlen(normalisiere(zs)),
  status: (zs) => statusText(normalisiere(zs)),
};
