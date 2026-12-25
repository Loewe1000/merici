// Beschreibung von „Kraft auf Ströme“ für den Baukasten: Regler, Messspalten, Auswertungen (F gegen I, F gegen l → B), Status, Kennzahlen.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, MessErgebnis, ReglerDef, SimDef, SpaltenDef, Zeile } from "../kern/typen";
import { K, START, ausschlag, normalisiere, richtung, sensorKraft } from "./physik";

const WAAGE = { id: "versuch", in: [1] };

export const STROM_REGLER: ReglerDef[] = [
  { id: "versuch", art: "wahl", name: "Versuch", gruppe: "haupt", optionen: [{ wert: 0, name: "Leiterschaukel" }, { wert: 1, name: "Stromwaage" }] },
  { id: "I", art: "regler", symbol: "I", name: "Stromstärke (Netzgerät)", kurz: "Strom", einheit: "A", min: 0, max: K.iMax, schritt: 0.1, stellen: 1, gruppe: "haupt" },
  { id: "stromUm", art: "schalter", name: "Stromrichtung (Polwender)", kurz: "Stromrichtung", an: "umgepolt", aus: "normal", gruppe: "haupt" },
  { id: "magnetUm", art: "schalter", name: "Magnet (Nord und Süd tauschen)", kurz: "Magnetpole", an: "gewendet", aus: "normal", gruppe: "haupt" },
  { id: "magnet", art: "wahl", name: "Magnet", gruppe: "haupt", optionen: [{ wert: 1, name: "Magnet A" }, { wert: 2, name: "Magnet X" }] },
  { id: "l", art: "wahl", name: "Breite des Leiterrahmens", kurz: "Rahmenbreite", gruppe: "haupt", wenn: WAAGE, optionen: K.breiten.map((l) => ({ wert: l, name: `${Math.round(l * 100)} cm` })) },
  { id: "winkel", art: "regler", symbol: "θ", name: "Winkel zwischen Leiter und Magnetfeld (Magnet drehen)", kurz: "Winkel", einheit: "°", min: 0, max: 90, schritt: 5, stellen: 0, gruppe: "haupt", wenn: WAAGE },
  { id: "querschnitt", art: "wahl", name: "Querschnitt des Drahts", kurz: "Querschnitt", gruppe: "haupt", wenn: [WAAGE, { id: "lupe", in: [1] }], optionen: [{ wert: 1, name: "1 mm²" }, { wert: 2, name: "2 mm²" }] },
  { id: "lauf", art: "regler", name: "Messlauf", gruppe: "zusatz", versteckt: true, min: 0, max: 9999, schritt: 1 },
  { id: "ablesen", art: "wahl", name: "Messwert", gruppe: "zusatz", versteckt: true, optionen: [{ wert: 0, name: "wird eingetragen" }, { wert: 1, name: "ablesen" }] },
  { id: "lupe", art: "wahl", name: "Elektronen-Lupe", gruppe: "zusatz", versteckt: true, optionen: [{ wert: 0, name: "aus" }, { wert: 1, name: "an" }] },
];

export const STROM_SPALTEN: SpaltenDef[] = [
  { id: "I", symbol: "I", name: "Stromstärke", einheit: "A", faktor: 1, stellen: 1 },
  { id: "l", symbol: "l", name: "Breite des Leiterrahmens", einheit: "cm", faktor: 100, stellen: 0 },
  { id: "winkel", symbol: "θ", name: "Winkel zum Feld", einheit: "°", faktor: 1, stellen: 0 },
  { id: "F", symbol: "F", name: "Kraft laut Sensor", einheit: "mN", faktor: 1000, stellen: 1 },
];
const ABLESE_SPALTEN: SpaltenDef[] = STROM_SPALTEN.map((s) => (s.id === "F" ? { ...s, modus: "ablesen" as const, ablesart: "digital" as const, ableseHinweis: "Lies die Kraft am Kraftsensor ab und trag sie in mN ein, bevor du weiterstellst. Der Sensor zeigt immer die jetzige Einstellung." } : s));

const gleich = (zeilen: readonly Zeile[], id: string) => zeilen.every((z) => Math.abs(z.werte[id]! - zeilen[0]!.werte[id]!) <= 1e-9);
const sinus = (grad: number) => Math.sin((grad * Math.PI) / 180);
const mittel = (zeilen: readonly Zeile[], f: (z: Zeile) => number) => zeilen.reduce((s, z) => s + f(z), 0) / zeilen.length;
const B_ERGEBNIS = (wert: number) => ({ symbol: "B", name: "Flussdichte des Magneten", wert, einheit: "T", anzeige: { einheit: "mT", faktor: 1000 } });

const auswertungen: AuswertungDef[] = [
  {
    id: "F-I",
    titel: "$F$ gegen $I$",
    hinweis: "Trage die Kraft über der Stromstärke auf. Liegen die Punkte auf einer Ursprungsgeraden, ist $F$ proportional zu $I$. Die Steigung ist die Kraft je Ampere.",
    x: { symbol: "I", einheit: "A", faktor: 1 },
    y: { symbol: "F", einheit: "mN", faktor: 1000 },
    steigungEinheit: "mN/A",
    modell: "proportional",
    konstant: ["l", "winkel"],
    punkte: (zeilen) => zeilen.map((z) => [z.werte.I!, Math.abs(z.werte.F!)] as [number, number]),
    ergebnis: (fit: Fit, zeilen) => {
      if (gleich(zeilen, "I")) return { fehler: "Ändere zwischen den Messungen die Stromstärke. Mit nur einem Wert gibt es keine Gerade." };
      const s = sinus(zeilen[0]!.werte.winkel!);
      if (!(fit.params[0]! > 0) || s < 0.1) return { fehler: "Der Leiter liegt fast längs zum Feld. Stelle einen größeren Winkel ein." };
      return B_ERGEBNIS(fit.params[0]! / (mittel(zeilen, (z) => z.werte.l!) * s));
    },
  },
  {
    id: "F-l",
    titel: "$F$ gegen $l$",
    hinweis: "Trage die Kraft über der Breite des Leiterrahmens auf. Liegen die Punkte auf einer Ursprungsgeraden, ist $F$ proportional zu $l$. Die Steigung ist die Kraft je Meter Leiter.",
    x: { symbol: "l", einheit: "cm", faktor: 100 },
    y: { symbol: "F", einheit: "mN", faktor: 1000 },
    steigungEinheit: "mN/cm",
    modell: "proportional",
    konstant: ["I", "winkel"],
    punkte: (zeilen) => zeilen.map((z) => [z.werte.l!, Math.abs(z.werte.F!)] as [number, number]),
    ergebnis: (fit: Fit, zeilen) => {
      if (gleich(zeilen, "l")) return { fehler: "Wechsle zwischen den Messungen den Leiterrahmen. Mit nur einer Breite gibt es keine Gerade." };
      const s = sinus(zeilen[0]!.werte.winkel!);
      const I = mittel(zeilen, (z) => z.werte.I!);
      if (!(fit.params[0]! > 0) || s < 0.1 || !(I > 0)) return { fehler: "Mit diesen Einstellungen lässt sich keine Kraft messen." };
      return B_ERGEBNIS(fit.params[0]! / (I * s));
    },
  },
];

export const STROMWAAGE: SimDef = {
  id: "stromwaage",
  titel: "Kraft auf Ströme",
  kuerzel: "S28",
  regler: STROM_REGLER,
  spalten: STROM_SPALTEN,
  spaltenFuer(this: SimDef, zs) { return normalisiere(zs).ablesen === 1 ? ABLESE_SPALTEN : this.spalten; },
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "vorn", name: "Vorderansicht" }, { id: "oben", name: "Von oben" }],
  messbar: (zs) => normalisiere(zs).versuch === 1,
  auswertungen,
  start: START,
  normalisiere: (z) => ({ ...normalisiere(z) }),
  aufbau: (zs) => `m${normalisiere(zs).magnet}`,
  messen(zs): MessErgebnis {
    const z = normalisiere(zs);
    if (z.versuch !== 1) return { ok: false, grund: "Die Kraft misst du an der Stromwaage." };
    const F = sensorKraft(z);
    const werte = { I: z.I, l: z.l, winkel: z.winkel, F };
    return z.ablesen === 1 ? { ok: true, werte, ablesen: { F: { soll: F, tol: 1.5 * K.sensor } } } : { ok: true, werte };
  },
  doppelt: (_zs, tab, m) => (tab.zeilen.some((r) => r.werte.I === m.I && r.werte.l === m.l && r.werte.winkel === m.winkel && Math.sign(r.werte.F ?? 0) === Math.sign(m.F!)) ? "Diese Einstellung steht schon in der Tabelle. Ändere Strom, Rahmen oder Winkel." : null),
  kennzahlen: (zs) => {
    const z = normalisiere(zs);
    const a = ausschlag(z);
    return { I: z.I, l: z.l, winkel: z.winkel, querschnitt: z.querschnitt, stromUm: z.stromUm, magnetUm: z.magnetUm, F: Math.abs(sensorKraft(z)), richtung: z.I === 0 ? "keine" : richtung(z) > 0 ? "heraus" : "hinein", ausschlag: a };
  },
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Leiterschaukel: Ein Kupferstab von $10\\,\\mathsf{g}$ hängt an zwei dünnen Zuleitungen. Auf $8\\,\\mathsf{cm}$ Länge liegt er zwischen den Polen eines Hufeisenmagneten.",
      "Stromwaage: Ein Leiterrahmen mit $2$, $4$, $6$ oder $8\\,\\mathsf{cm}$ Breite hängt an einem Kraftsensor. Nur seine untere Seite liegt quer im Magnetfeld. Der Sensor ist bei $I = 0$ auf null gestellt und zeigt die Kraft nach unten auf $0{,}1\\,\\mathsf{mN}$ an.",
      "Das Netzgerät liefert bis $5\\,\\mathsf{A}$.",
    ],
  },
  erklaerung: {
    titel: "Die Geräte",
    absaetze: [
      "Die Stromrichtung ist die technische: im äußeren Stromkreis vom Pluspol zum Minuspol. Der Pfeil $I$ im Bild zeigt sie.",
      "Die Feldlinien eines Magneten laufen außen vom Nordpol (rot) zum Südpol (grün). Die Pfeile $B$ zeigen die Feldrichtung zwischen den Polen.",
    ],
  },
  status: (zs) => {
    const z = normalisiere(zs);
    const i = z.I === 0 ? "Es fließt kein Strom." : `Strom ${z.I.toFixed(1).replace(".", ",")} A${z.stromUm ? ", umgepolt" : ""}.`;
    if (z.versuch === 0) return `Leiterschaukel im Hufeisenmagneten${z.magnetUm ? " (gewendet)" : ""}. ${i}`;
    return `Stromwaage mit ${Math.round(z.l * 100)} cm breitem Rahmen, Winkel zum Feld ${z.winkel} Grad. ${i}`;
  },
};
