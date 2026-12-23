// Beschreibung des Coulomb-Versuchs für den Baukasten: Regler, Messspalten, Auswertungen (F gegen r, F gegen 1/r², F gegen Q₂), Status, Kennzahlen.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, MessErgebnis, ReglerDef, SimDef, SpaltenDef, Zeile } from "../kern/typen";
import { K, START, kraft, normalisiere, nullstelle, sensorKraft, verstaerker } from "./physik";

export const CO_REGLER: ReglerDef[] = [
  { id: "r", art: "regler", symbol: "r", name: "Abstand der Kugelmitten (Schlitten)", kurz: "Abstand", einheit: "cm", faktor: 100, min: K.rMin, max: K.rMax, schritt: 0.005, stellen: 1, gruppe: "haupt" },
  { id: "U1", art: "regler", symbol: "U_1", name: "Ladespannung für Kugel 1", kurz: "Kugel 1", einheit: "kV", faktor: 0.001, min: 0, max: K.uMax, schritt: 1000, stellen: 0, gruppe: "haupt" },
  { id: "U2", art: "regler", symbol: "U_2", name: "Ladespannung für Kugel 2", kurz: "Kugel 2", einheit: "kV", faktor: 0.001, min: 0, max: K.uMax, schritt: 1000, stellen: 0, gruppe: "haupt" },
  { id: "minus", art: "schalter", name: "Kugel 2 laden mit", an: "Minuspol", aus: "Pluspol", gruppe: "haupt" },
  { id: "t", art: "regler", symbol: "t", name: "Wartezeit seit dem Aufladen", kurz: "Warten", einheit: "min", min: 0, max: 15, schritt: 1, stellen: 0, gruppe: "haupt", wenn: { id: "warten", in: [1] } },
  { id: "warten", art: "wahl", name: "Wartezeit", gruppe: "zusatz", versteckt: true, optionen: [{ wert: 0, name: "aus" }, { wert: 1, name: "an" }] },
  { id: "ablesen", art: "wahl", name: "Messwert", gruppe: "zusatz", versteckt: true, optionen: [{ wert: 0, name: "wird eingetragen" }, { wert: 1, name: "ablesen" }] },
  { id: "blind", art: "wahl", name: "Kraftsensor", gruppe: "zusatz", versteckt: true, optionen: [{ wert: 0, name: "sichtbar" }, { wert: 1, name: "abgedeckt" }] },
  { id: "lauf", art: "regler", name: "Messlauf", gruppe: "zusatz", versteckt: true, min: 0, max: 9999, schritt: 1 },
];

export const CO_SPALTEN: SpaltenDef[] = [
  { id: "r", symbol: "r", name: "Abstand der Mitten", einheit: "cm", faktor: 100, stellen: 1 },
  { id: "Q1", symbol: "Q₁", tex: "Q_{1}", name: "Ladung der Kugel 1", einheit: "nC", faktor: 1e9, stellen: 1 },
  { id: "Q2", symbol: "Q₂", tex: "Q_{2}", name: "Ladung der Kugel 2", einheit: "nC", faktor: 1e9, stellen: 1 },
  { id: "F", symbol: "F", name: "Kraft laut Sensor", einheit: "mN", faktor: 1000, stellen: 2 },
];
const ABLESE_SPALTEN: SpaltenDef[] = CO_SPALTEN.map((s) => (s.id === "F" ? { ...s, modus: "ablesen" as const, ablesart: "digital" as const, ableseHinweis: "Lies die Kraft am Kraftsensor ab und trag sie in mN ein, bevor du weiterstellst. Der Sensor zeigt immer die jetzige Einstellung, nicht die einer alten Zeile." } : s));

const gleich = (zeilen: readonly Zeile[], id: string) => zeilen.every((z) => Math.abs(z.werte[id]! - zeilen[0]!.werte[id]!) <= 1e-12);
const mittel = (zeilen: readonly Zeile[], f: (z: Zeile) => number) => zeilen.reduce((s, z) => s + f(z), 0) / zeilen.length;
const epsErgebnis = (wert: number) => ({ symbol: "ε₀", name: "Elektrische Feldkonstante", wert, einheit: "As/(V·m)", anzeige: { einheit: "·10⁻¹² As/(V·m)", faktor: 1e12 } });

const auswertungen: AuswertungDef[] = [
  {
    id: "F-r",
    titel: "$F$ gegen $r$",
    hinweis: "Die Kraft über dem Abstand. So siehst du, wie schnell sie abfällt.",
    x: { symbol: "r", einheit: "cm", faktor: 100 },
    y: { symbol: "F", einheit: "mN", faktor: 1000 },
    modell: "punkte",
    konstant: ["Q1", "Q2"],
    punkte: (zeilen) => zeilen.map((z) => [z.werte.r!, Math.abs(z.werte.F!)] as [number, number]),
  },
  {
    id: "F-r2",
    titel: "$F$ gegen $\\frac{1}{r^{2}}$",
    hinweis: "Die Kraft über dem Kehrwert des Abstandsquadrats. Liegen die Punkte auf einer Ursprungsgeraden, ist $F$ proportional zu $\\frac{1}{r^{2}}$.",
    x: { symbol: "1/r²", tex: "\\frac{1}{r^{2}}", einheit: "1/m²", faktor: 1 },
    y: { symbol: "F", einheit: "mN", faktor: 1000 },
    steigungEinheit: "mN·m²",
    modell: "proportional",
    konstant: ["Q1", "Q2"],
    punkte: (zeilen) => zeilen.map((z) => [1 / (z.werte.r! * z.werte.r!), Math.abs(z.werte.F!)] as [number, number]),
    ergebnis: (fit: Fit, zeilen) => {
      if (gleich(zeilen, "r")) return { fehler: "Ändere zwischen den Messungen den Abstand. Mit nur einem Abstand gibt es keine Gerade." };
      const QQ = Math.abs(mittel(zeilen, (z) => z.werte.Q1! * z.werte.Q2!));
      if (!(fit.params[0]! > 0) || !(QQ > 0)) return { fehler: "Ohne Ladung auf beiden Kugeln gibt es keine Kraft." };
      return epsErgebnis(QQ / (4 * Math.PI * fit.params[0]!));
    },
  },
  {
    id: "F-Q1",
    titel: "$F$ gegen $Q_{1}$",
    hinweis: "Die Kraft über der Ladung der Kugel 1. Die Steigung sagt, wie viel Kraft auf jede Ladungseinheit kommt.",
    x: { symbol: "Q₁", tex: "Q_{1}", einheit: "nC", faktor: 1e9 },
    y: { symbol: "F", einheit: "mN", faktor: 1000 },
    steigungEinheit: "mN/nC",
    modell: "proportional",
    konstant: ["Q2", "r"],
    punkte: (zeilen) => zeilen.map((z) => [Math.abs(z.werte.Q1!), Math.abs(z.werte.F!)] as [number, number]),
    ergebnis: (fit: Fit, zeilen) => {
      if (gleich(zeilen, "Q1")) return { fehler: "Ändere zwischen den Messungen die Ladung der Kugel 1." };
      if (!(fit.params[0]! > 0)) return { fehler: "Ohne Ladung auf Kugel 2 gibt es keine Kraft." };
      return { symbol: "F/Q₁", name: "Kraft je Ladung", wert: fit.params[0]!, einheit: "N/C", anzeige: { einheit: "kN/C", faktor: 0.001 } };
    },
  },
  {
    id: "F-Q",
    titel: "$F$ gegen $Q_{2}$",
    hinweis: "Die Kraft über der Ladung der zweiten Kugel. Liegen die Punkte auf einer Ursprungsgeraden, ist $F$ proportional zu $Q_{2}$.",
    x: { symbol: "Q₂", tex: "Q_{2}", einheit: "nC", faktor: 1e9 },
    y: { symbol: "F", einheit: "mN", faktor: 1000 },
    steigungEinheit: "mN/nC",
    modell: "proportional",
    konstant: ["Q1", "r"],
    punkte: (zeilen) => zeilen.map((z) => [Math.abs(z.werte.Q2!), Math.abs(z.werte.F!)] as [number, number]),
    ergebnis: (fit: Fit, zeilen) => {
      if (gleich(zeilen, "Q2")) return { fehler: "Ändere zwischen den Messungen die Ladung der Kugel 2." };
      const r = mittel(zeilen, (z) => z.werte.r!);
      const Q1 = Math.abs(mittel(zeilen, (z) => z.werte.Q1!));
      if (!(fit.params[0]! > 0) || !(Q1 > 0)) return { fehler: "Ohne Ladung auf Kugel 1 gibt es keine Kraft." };
      return epsErgebnis(Q1 / (4 * Math.PI * fit.params[0]! * r * r));
    },
  },
];

export const COULOMB_SIM: SimDef = {
  id: "coulomb",
  titel: "Coulomb-Kraft",
  kuerzel: "S26",
  regler: CO_REGLER,
  spalten: CO_SPALTEN,
  spaltenFuer(this: SimDef, zs) { return normalisiere(zs).ablesen === 1 ? ABLESE_SPALTEN : this.spalten; },
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "vorn", name: "Vorderansicht" }, { id: "oben", name: "Von oben" }],
  auswertungen,
  start: START,
  normalisiere: (z) => ({ ...normalisiere(z) }),
  messen(zs): MessErgebnis {
    const z = normalisiere(zs);
    const F = sensorKraft(z);
    const werte = { r: z.r, Q1: verstaerker(z, 1), Q2: verstaerker(z, 2), F };
    return z.ablesen === 1 ? { ok: true, werte, ablesen: { F: { soll: F * (1 + 1e-9), tol: 1.5 * K.sensor } } } : { ok: true, werte };
  },
  sortiereNach: "r",
  doppelt: (_zs, tab, m) => {
    // eine noch nicht abgelesene Zeile trägt hier genau ihren Sollwert: erst sie ausfüllen, dann weiter messen
    const offen = tab.zeilen.find((z) => z.ablesen?.F && z.werte.F === z.ablesen.F.soll);
    const zahl = (v: number) => v.toFixed(1).replace(".", ",");
    if (offen) return `Trag erst den Wert für r = ${zahl(offen.werte.r! * 100)} cm und Q₁ = ${zahl(offen.werte.Q1! * 1e9)} nC ein oder lösche die Zeile.`;
    return tab.zeilen.some((z) => z.werte.r === m.r && z.werte.Q1 === m.Q1 && z.werte.Q2 === m.Q2) ? "Diese Einstellung steht schon in der Tabelle. Ändere den Abstand oder eine Ladung." : null;
  },
  kennzahlen: (zs) => {
    const z = normalisiere(zs);
    const x = nullstelle(z);
    return { r: z.r * 100, U1: z.U1 / 1000, U2: z.U2 / 1000, minus: z.minus, t: z.t, F: Math.abs(kraft(z)) * 1000, ...(x === null ? {} : { nullstelle: x * 100 }) };
  },
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Zwei Metallkugeln mit $4\\,\\mathsf{cm}$ Durchmesser auf Isolierstäben. Der Abstand $r$ ist von Mitte zu Mitte gemessen.",
      "Kugel 1 hängt am Kraftsensor. Er ist ohne Ladung auf null gestellt und zeigt auf $0{,}01\\,\\mathsf{mN}$ an.",
      "Hochspannungsnetzgerät bis $25\\,\\mathsf{kV}$. Der Messverstärker zeigt die Ladung jeder Kugel auf $0{,}1\\,\\mathsf{nC}$ an.",
    ],
  },
  erklaerung: {
    titel: "Die Geräte",
    absaetze: [
      "Aufladen: Du berührst eine Kugel mit dem Ladestab am Hochspannungsnetzgerät. Je höher die Spannung, desto mehr Ladung bleibt auf der Kugel.",
      "Der Messverstärker misst, wie viel Ladung auf einer Kugel sitzt, in Nanocoulomb ($1\\,\\mathsf{nC} = 10^{-9}\\,\\mathsf{C}$). Im echten Versuch hältst du die Kugel dazu nach der Kraftmessung an seinen Eingang, dabei wird sie entladen. Hier zeigt er beide Ladungen vereinfacht dauernd an.",
    ],
  },
  status: (zs) => {
    const z = normalisiere(zs);
    const zahl = (v: number, n: number) => v.toFixed(n).replace(".", ",");
    return `Zwei Kugeln im Abstand ${zahl(z.r * 100, 1)} cm. Kugel 1 mit ${zahl(z.U1 / 1000, 0)} kV positiv, Kugel 2 mit ${zahl(z.U2 / 1000, 0)} kV ${z.minus ? "negativ" : "positiv"} geladen.`;
  },
};
