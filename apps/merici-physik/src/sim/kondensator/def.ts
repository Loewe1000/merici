// Beschreibung des Plattenkondensators für den Baukasten: Regler, Messspalten (d, A, U, Q), Auswertungen (C gegen 1/d → ε_r, Q gegen U → C), Status, Kennzahlen.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, MessErgebnis, ReglerDef, SimDef, SpaltenDef } from "../kern/typen";
import { EPS0 } from "../kern/schaltung";
import { TOLERANZ_ALPHA, kraftAusWinkel, toleranzQ } from "./ablese";
import { K, START, ablesenQ, ablesenU, kennzahlen, normalisiere, spannung, winkelProbe, type KondZustand } from "./physik";

export const KOND_REGLER: ReglerDef[] = [
  { id: "Uq", art: "regler", symbol: "U_0", name: "Spannung der Quelle", kurz: "Spannung", einheit: "V", min: K.uMin, max: K.uMax, schritt: 10, stellen: 0, gruppe: "haupt", wenn: { id: "getrennt", in: [0] } },
  { id: "getrennt", art: "schalter", name: "Quelle", an: "getrennt", aus: "angeschlossen", gruppe: "haupt" },
  { id: "d", art: "regler", symbol: "d", name: "Plattenabstand", einheit: "mm", faktor: 1000, min: K.dMin, max: K.dMax, schritt: 5e-4, stellen: 1, gruppe: "haupt" },
  { id: "A", art: "regler", symbol: "A", name: "Plattenfläche", einheit: "cm²", faktor: 1e4, min: K.aMin, max: K.aMax, schritt: 1e-3, stellen: 0, gruppe: "haupt" },
  { id: "eps", art: "wahl", name: "Dielektrikum zwischen den Platten", optionen: K.eps.map((e, i) => ({ wert: e, name: K.epsNamen[i]! })), gruppe: "haupt" },
  { id: "einschub", art: "regler", name: "Dielektrikum eingeschoben", kurz: "Einschub", einheit: "%", faktor: 100, min: 0, max: 1, schritt: 0.05, stellen: 0, gruppe: "haupt", wenn: { id: "eps", in: [2.3, 3.4, 6] } },
  { id: "probe", art: "schalter", name: "Probeladung am Faden", an: "an", aus: "aus", gruppe: "zusatz" },
  // Wie Q in die Tabelle kommt: Das Level legt es fest und sperrt es. Der Regler erscheint nur dort, wo das Kind abliest (Wert 1, 2 oder 3; 3 = Ausschlagwinkel der Probeladung am Gradbogen).
  {
    id: "ablesen", art: "wahl", name: "Messwert", gruppe: "zusatz", versteckt: true, wenn: { id: "ablesen", in: [1, 2, 3] },
    optionen: [{ wert: 0, name: "wird eingetragen" }, { wert: 1, name: "ablesen mit Hilfe" }, { wert: 2, name: "ablesen" }, { wert: 3, name: "Winkel am Gradbogen ablesen" }],
  },
];

export const KOND_SPALTEN: SpaltenDef[] = [
  { id: "d", symbol: "d", name: "Plattenabstand", einheit: "mm", faktor: 1000, stellen: 1 },
  { id: "A", symbol: "A", name: "Plattenfläche", einheit: "cm²", faktor: 1e4, stellen: 0 },
  { id: "U", symbol: "U", name: "Spannung", einheit: "V", faktor: 1, stellen: 0 },
  { id: "Q", symbol: "Q", name: "Ladung", einheit: "nC", faktor: 1e9, stellen: 2 },
];

/** Spalten, wenn das Level das Ablesen verlangt (Zustand `ablesen` > 0): Die Ladung kommt vom Kind, nicht aus „Messwert übernehmen“ */
const mitAblesen = (spalten: readonly SpaltenDef[]): SpaltenDef[] => spalten.map((s) => (s.id === "Q" ? { ...s, modus: "ablesen" as const, ablesart: "instrument" as const } : s));
/** Spalten für das Ablesen am Gradbogen (Zustand `ablesen` = 3): Plattenabstand, Spannung und der abgelesene Ausschlagwinkel α (Q und A gehören nicht dazu) */
const mitWinkel = (spalten: readonly SpaltenDef[]): SpaltenDef[] => [
  ...spalten.filter((s) => s.id === "d" || s.id === "U"),
  { id: "alpha", symbol: "α", name: "Ausschlagwinkel der Probeladung", einheit: "°", faktor: 1, stellen: 1, modus: "ablesen", ablesart: "allgemein", ableseHinweis: "Lies den Winkel α am Gradbogen ab und trag ihn in Grad ein." },
];
const ableseSpaltenWinkel = new WeakMap<readonly SpaltenDef[], SpaltenDef[]>();
const ableseSpaltenCache = new WeakMap<readonly SpaltenDef[], SpaltenDef[]>();
const ableseSpaltenEinstieg = new WeakMap<readonly SpaltenDef[], SpaltenDef[]>();

const mittel = (zeilen: readonly { werte: Record<string, number> }[], id: string) => zeilen.reduce((s, z) => s + z.werte[id]!, 0) / zeilen.length;
type Zeilen = readonly { werte: Record<string, number> }[];
/** Alle Zeilen haben (fast) denselben Wert in der Spalte `id` */
const gleich = (zeilen: Zeilen, id: string) => zeilen.every((z) => Math.abs(z.werte[id]! - zeilen[0]!.werte[id]!) <= 1e-9 * Math.max(1, Math.abs(zeilen[0]!.werte[id]!)));

const auswertungen: AuswertungDef[] = [
  {
    id: "C-1/d",
    titel: "$C$ gegen $\\frac{1}{d}$",
    hinweis: "Die Kapazität ist $C = \\frac{Q}{U}$. Nach $C = \\varepsilon_{0} \\cdot \\varepsilon_{r} \\cdot \\frac{A}{d}$ ist $C$ proportional zu $\\frac{1}{d}$. Die Steigung der Ursprungsgeraden ist $\\varepsilon_{0} \\cdot \\varepsilon_{r} \\cdot A$. Das gilt, wenn das Dielektrikum ganz eingeschoben ist (sonst gilt $C = \\varepsilon_{0} \\cdot \\frac{A}{d} \\cdot \\left(x \\cdot \\varepsilon_{r} + (1 - x)\\right)$ mit dem eingeschobenen Anteil $x$).",
    x: { symbol: "1/d", tex: "\\frac{1}{d}", einheit: "1/mm", faktor: 1e-3 },
    y: { symbol: "C", einheit: "pF", faktor: 1e12 },
    steigungEinheit: "pF·mm",
    modell: "proportional",
    // Wächter: die Gerade gilt nur bei gleicher Plattenfläche und gleicher Spannung in allen Zeilen
    konstant: ["A", "U"],
    punkte: (zeilen) => zeilen.map((z) => [1 / z.werte.d!, z.werte.Q! / z.werte.U!] as [number, number]),
    ergebnis: (fit: Fit, zeilen) => {
      const a = fit.params[0]!;
      if (gleich(zeilen, "d")) return { fehler: "Ändere zwischen den Messungen den Plattenabstand. Mit nur einem Abstand lässt sich keine Gerade bestimmen." };
      if (!gleich(zeilen, "A")) return { fehler: "Halte die Plattenfläche bei allen Messungen gleich, sonst gilt die Steigung nicht für einen Kondensator." };
      if (!(a > 0)) return { fehler: "Die Steigung ist nicht positiv." };
      return { symbol: "ε_r", name: "Dielektrizitätszahl des Materials", wert: a / (EPS0 * mittel(zeilen, "A")), einheit: "" };
    },
  },
  {
    id: "Q-U",
    titel: "$Q$ gegen $U$",
    hinweis: "Die Ladung ist proportional zur Spannung: $Q = C \\cdot U$. Die Steigung der Ursprungsgeraden ist die Kapazität $C$.",
    x: { symbol: "U", einheit: "V", faktor: 1 },
    y: { symbol: "Q", einheit: "nC", faktor: 1e9 },
    steigungEinheit: "nC/V",
    modell: "proportional",
    punkte: (zeilen) => zeilen.map((z) => [z.werte.U!, z.werte.Q!] as [number, number]),
    ergebnis: (fit: Fit, zeilen) => {
      const a = fit.params[0]!;
      if (gleich(zeilen, "U")) return { fehler: "Ändere zwischen den Messungen die Spannung der Quelle. Mit nur einer Spannung gibt es keine Gerade." };
      if (!gleich(zeilen, "d") || !gleich(zeilen, "A")) return { fehler: "Halte Plattenabstand und Plattenfläche bei allen Messungen gleich, nur die Spannung ändert sich. Sonst ist die Steigung nicht die Kapazität." };
      if (!(a > 0)) return { fehler: "Die Steigung ist nicht positiv." };
      return { symbol: "C", name: "Kapazität des Kondensators", wert: a, einheit: "F", anzeige: { einheit: "pF", faktor: 1e12 } };
    },
  },
  {
    // Nur für das Level „Kraft auf die Probeladung“ (Gradbogen): Die Auswertung rechnet die Kraft aus den abgelesenen Winkeln. Das Level bietet sie dem Kind nicht an,
    // sie liefert die Musterlösung (Mittelwert von F = m · g · tan(α) über die Zeilen). Sonst gilt sie nie (auswertungGilt).
    id: "F-alpha",
    titel: "$F$ aus dem Ausschlagwinkel $\\alpha$",
    hinweis: "Die Kraft folgt aus dem Ausschlag: $F = m \\cdot g \\cdot \\tan(\\alpha)$ mit $m = 0{,}20\\,\\mathsf{g}$ und $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$.",
    x: { symbol: "U", einheit: "V", faktor: 1 },
    y: { symbol: "F", einheit: "mN", faktor: 1e3 },
    modell: "proportional",
    punkte: (zeilen) => zeilen.map((z) => [z.werte.U!, kraftAusWinkel(z.werte.alpha!)] as [number, number]),
    ergebnis: (_fit: Fit, zeilen) => ({ symbol: "F", name: "Kraft auf die Probeladung", wert: zeilen.reduce((sum, z) => sum + kraftAusWinkel(z.werte.alpha!), 0) / zeilen.length, einheit: "N", anzeige: { einheit: "mN", faktor: 1e3 } }),
  },
];

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",");

export function statusText(z: KondZustand): string {
  const U = spannung(z);
  if (z.getrennt) {
    return `Die Quelle ist getrennt: Die Ladung auf den Platten bleibt, wie sie ist. Ändert sich die Kapazität, ändert sich die Spannung. Jetzt liegen ${de(U, U < 100 ? 1 : 0)} V zwischen den Platten.`;
  }
  return `Die Quelle ist angeschlossen und hält die Spannung bei ${de(z.Uq, 0)} V. Ändert sich die Kapazität, fließt Ladung zu den Platten oder ab.`;
}

const DATEN: { titel: string; absaetze: string[] } = {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Zwei runde Metallplatten stehen sich gegenüber. Die Fläche $A$ und den Abstand $d$ stellst du ein. Die Zeichnung ist nicht maßstäblich: Der Abstand ist vergrößert, damit du die Probeladung zwischen den Platten siehst.",
      "Im Plattenkondensator gilt $E = \\frac{U}{d}$ und $C = \\varepsilon_{0} \\cdot \\varepsilon_{r} \\cdot \\frac{A}{d}$ mit $\\varepsilon_{0} = 8{,}85 \\cdot 10^{-12}\\,\\mathsf{\\frac{A \\cdot s}{V \\cdot m}}$. Kunststoff hat $\\varepsilon_{r} = 2{,}3$, Glas $\\varepsilon_{r} = 6{,}0$. Das Material X ist unbekannt.",
      "Ist das Dielektrikum nur zum Teil eingeschoben (Anteil $x$ der Plattenfläche), sind Luftanteil und Dielektrikumsanteil zwei parallele Teilkondensatoren, ihre Kapazitäten addieren sich: $C = \\varepsilon_{0} \\cdot \\frac{A}{d} \\cdot \\left(x \\cdot \\varepsilon_{r} + (1 - x)\\right)$.",
      "Die Probeladung ist eine Kugel mit $q = 10\\,\\mathsf{nC}$ und $m = 0{,}20\\,\\mathsf{g}$. Der Faden schlägt aus, bis $\\tan(\\alpha) = \\frac{q \\cdot E}{m \\cdot g}$ gilt. Hinter der Kugel steht ein Gradbogen mit der Teilung $1^{\\circ}$ und Zahlen alle $10^{\\circ}$: Dort liest du den Ausschlagwinkel $\\alpha$ ab. Die Kraft auf die Kugel ist dann $F = m \\cdot g \\cdot \\tan(\\alpha)$. Der Messverstärker zeigt die Ladung $Q$ auf den Platten.",
      "In der Schemaansicht stehen an den hellen Flächen im Spalt die Potenziale $\\varphi$ gegenüber der rechten Platte: Die linke Platte liegt bei $\\varphi = U$, die rechte bei $0\\,\\mathsf{V}$.",
    ],
  };

export const KONDENSATOR: SimDef = {
  id: "kondensator",
  titel: "Plattenkondensator",
  kuerzel: "S5",
  regler: KOND_REGLER,
  spalten: KOND_SPALTEN,
  /** Wo das Level das Ablesen verlangt, ist Q eine Ablese-Spalte. Ohne Ablesen (Standard, Aufgaben der Aufgabenwelt) bleibt alles wie bisher. */
  spaltenFuer(this: SimDef, zs) {
    const stufe = normalisiere(zs).ablesen;
    if (stufe === 0) return this.spalten;
    if (stufe === 3) {
      let w = ableseSpaltenWinkel.get(this.spalten);
      if (!w) { w = mitWinkel(this.spalten); ableseSpaltenWinkel.set(this.spalten, w); }
      return w;
    }
    // Im Einstieg (Stufe 1) sind d und A fest und stehen nicht in der Tabelle: Mit d, A und U ließe sich Q ausrechnen, statt es abzulesen
    const cache = stufe === 1 ? ableseSpaltenEinstieg : ableseSpaltenCache;
    let a = cache.get(this.spalten);
    if (!a) { a = mitAblesen(stufe === 1 ? this.spalten.filter((s) => s.id !== "d" && s.id !== "A") : this.spalten); cache.set(this.spalten, a); }
    return a;
  },
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "messblick", name: "Seitenansicht" }, { id: "schema", name: "Schemaansicht" }],
  /** Beim Ablesen am Gradbogen (ablesen = 3) heißt die nahe Seitenansicht „Gradbogen“ */
  ansichtName: (zs, id) => (id === "messblick" && normalisiere(zs).ablesen === 3 ? "Gradbogen" : undefined),
  auswertungen,
  /** „F aus α“ gilt nur beim Ablesen am Gradbogen (ablesen = 3), dort gelten die anderen nicht (es gibt keine Ladung Q in der Tabelle) */
  auswertungGilt: (id, zs) => (id === "F-alpha") === (normalisiere(zs).ablesen === 3),
  start: START,
  // Beim Ablesen am Gradbogen ohne die Ladung q: sonst ließe sich F als q · E ausrechnen, ohne abzulesen
  datenFuer: (zs) => (normalisiere(zs).ablesen === 3 ? { ...DATEN, absaetze: DATEN.absaetze.map((a) => (a.startsWith("Die Probeladung") ? "Die Probeladung ist eine geladene Kugel mit $m = 0{,}20\\,\\mathsf{g}$. Hinter der Kugel steht ein Gradbogen mit der Teilung $1^{\\circ}$ und Zahlen alle $10^{\\circ}$: Dort liest du den Ausschlagwinkel $\\alpha$ ab. Die Kraft auf die Kugel ist dann $F = m \\cdot g \\cdot \\tan(\\alpha)$." : a)) } : DATEN),
  daten: DATEN,
  normalisiere: (z) => normalisiere(z),
  messen(zs): MessErgebnis {
    const z = normalisiere(zs);
    if (z.eps !== 1 && z.einschub < 1) return { ok: false, grund: "Schiebe das Dielektrikum ganz zwischen die Platten, dann gilt die Formel für den Kondensator ohne Teilung." };
    // Ablesen am Gradbogen: Sollwert ist der wahre Ausschlag α, Toleranz ein halber Teilstrich (1°-Teilung)
    if (z.ablesen === 3) {
      if (!z.probe) return { ok: false, grund: "Hänge die Probeladung an den Faden (Schalter „Probeladung am Faden“), dann kannst du den Winkel ablesen." };
      const a = winkelProbe(z);
      const werte: Record<string, number> = { d: z.d, A: z.A, U: ablesenU(spannung(z)), alpha: a };
      return { ok: true, werte, ablesen: { alpha: { soll: a, tol: TOLERANZ_ALPHA } } };
    }
    // Ablesen: Sollwert ist die wahre Ladung, die Toleranz kommt vom Skalenteil des Messverstärkers (kondensator/ablese.ts)
    if (z.ablesen > 0) return { ok: true, werte: { d: z.d, A: z.A, U: ablesenU(spannung(z)), Q: z.Q }, ablesen: { Q: { soll: z.Q, tol: toleranzQ(z) } } };
    return { ok: true, werte: { d: z.d, A: z.A, U: ablesenU(spannung(z)), Q: ablesenQ(z.Q) } };
  },
  kennzahlen: (zs) => kennzahlen(normalisiere(zs)),
  status: (zs) => statusText(normalisiere(zs)),
};

