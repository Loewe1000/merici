// Beschreibung der Simulation „Freier Fall und waagerechter Wurf“: Regler, Messspalten je Aufbau, Auswertungen, Uhr.
import { fitModel, type Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, MessErgebnis, ReglerDef, SimDef, SpaltenDef, Zeile } from "../kern/typen";
import { BILDABSTAND, KOERPER, ORTE, START, bildOrt, dauer, fallhoehe, gemessen, normalisiere, wurfweite, type FallZustand } from "./physik";

const REGLER: ReglerDef[] = [
  { id: "versuch", art: "wahl", name: "Versuch", versteckt: true, optionen: [{ wert: 0, name: "Fallapparat" }, { wert: 1, name: "Abschussgerät" }] },
  { id: "koerper", art: "wahl", name: "Körper", optionen: KOERPER.map((x, i) => ({ wert: i, name: x.name })), wenn: { id: "versuch", in: [0] } },
  { id: "s", art: "regler", symbol: "s", name: "Fallhöhe", einheit: "cm", faktor: 100, min: 0.2, max: 2, schritt: 0.01, stellen: 0, wenn: { id: "versuch", in: [0] }, zahlVerbergen: (z) => z.ablesen === 1 },
  { id: "luft", art: "wahl", name: "Fallröhre", optionen: [{ wert: 1, name: "mit Luft" }, { wert: 0, name: "leer gepumpt" }], wenn: { id: "versuch", in: [0] } },
  { id: "h", art: "regler", symbol: "h", name: "Abwurfhöhe", einheit: "cm", faktor: 100, min: 0.2, max: 1.2, schritt: 0.05, stellen: 0, wenn: { id: "versuch", in: [1] } },
  { id: "stufe", art: "wahl", name: "Federstufe", optionen: [{ wert: 1, name: "Stufe 1" }, { wert: 2, name: "Stufe 2" }, { wert: 3, name: "Stufe 3" }], wenn: { id: "versuch", in: [1] } },
  { id: "partner", art: "wahl", name: "Zweite Kugel", optionen: [{ wert: 0, name: "ohne" }, { wert: 1, name: "fällt mit" }], wenn: { id: "versuch", in: [1] } },
  { id: "becher", art: "regler", symbol: "w", name: "Becher steht bei", kurz: "Becher", einheit: "cm", faktor: 100, min: 0.2, max: 1.5, schritt: 0.01, stellen: 0, wenn: { id: "sperre", in: [1] } },
  { id: "bild", art: "regler", name: "Einzelbild", min: 0, max: 9, schritt: 1, stellen: 0, wenn: { id: "video", in: [1, 2] } },
  { id: "zl", art: "wahl", name: "Zeitlupe", optionen: [{ wert: 1, name: "aus" }, { wert: 0.1, name: "10-mal langsamer" }], wenn: { id: "video", in: [0] } },
  { id: "ort", art: "wahl", name: "Ort", versteckt: true, optionen: [{ wert: 0, name: "Erde" }, { wert: 1, name: "Himmelskörper X" }] },
  { id: "los", art: "regler", name: "losgelassen", versteckt: true, min: 0, max: 2000000, schritt: 1 },
  { id: "lauf", art: "regler", name: "Durchgang", versteckt: true, min: 0, max: 10000, schritt: 1 },
  { id: "ablesen", art: "wahl", name: "Höhe ablesen", versteckt: true, optionen: [{ wert: 0, name: "aus" }, { wert: 1, name: "an" }] },
  { id: "video", art: "wahl", name: "Video", versteckt: true, optionen: [{ wert: 0, name: "aus" }, { wert: 1, name: "nach rechts" }, { wert: 2, name: "nach unten" }] },
  { id: "gesehen", art: "regler", name: "schon gefallen", versteckt: true, min: 0, max: 15, schritt: 1 },
  { id: "sperre", art: "wahl", name: "Abschuss gesperrt", versteckt: true, optionen: [{ wert: 0, name: "nein" }, { wert: 1, name: "ja" }] },
];

const SP: Record<string, SpaltenDef> = {
  s: { id: "s", symbol: "s", name: "Fallhöhe", einheit: "cm", faktor: 100, stellen: 0 },
  sAb: { id: "s", symbol: "s", name: "Fallhöhe", einheit: "cm", faktor: 100, stellen: 1, modus: "ablesen", ableseHinweis: "Lies an der Skala die Höhe der Unterkante der Kugel ab, in cm." },
  tf: { id: "tf", symbol: "t", name: "Fallzeit", einheit: "s", faktor: 1, stellen: 3 },
  k: { id: "k", symbol: "n", name: "Nummer des Bildes", einheit: "", faktor: 1, stellen: 0 },
  tb: { id: "tb", symbol: "t", name: "Zeit seit dem Abschuss", einheit: "s", faktor: 1, stellen: 2 },
  x: { id: "x", symbol: "x", name: "Weg nach rechts", einheit: "cm", faktor: 100, stellen: 1 },
  y: { id: "y", symbol: "y", name: "gefallene Strecke", einheit: "cm", faktor: 100, stellen: 1 },
  xAb: { id: "x", symbol: "x", name: "Weg nach rechts", einheit: "cm", faktor: 100, stellen: 1, modus: "ablesen", ableseHinweis: "Lies an der Lupe ab, wie weit die gelbe Kugel nach rechts ist, in cm." },
  yAb: { id: "y", symbol: "y", name: "gefallene Strecke", einheit: "cm", faktor: 100, stellen: 1, modus: "ablesen", ableseHinweis: "Lies an der Lupe ab, wie weit die gelbe Kugel nach unten gefallen ist, in cm." },
  h: { id: "h", symbol: "h", name: "Abwurfhöhe", einheit: "cm", faktor: 100, stellen: 0 },
  w: { id: "w", symbol: "w", name: "Wurfweite", einheit: "cm", faktor: 100, stellen: 1, modus: "ablesen", ableseHinweis: "Lies am Maßband ab, wo der Abdruck auf dem Kohlepapier liegt, in cm." },
};

const spaltenVon = (z: FallZustand): SpaltenDef[] =>
  z.video ? [SP.k!, SP.tb!, z.video === 1 ? SP.xAb! : SP.yAb!] : z.versuch === 1 ? [SP.h!, SP.w!] : [z.ablesen ? SP.sAb! : SP.s!, SP.tf!];

/** ein Punkt je Einstellung: Mehrfach gemessene Werte werden gemittelt */
function gemittelt(zeilen: readonly Zeile[], gruppe: string, wert: (z: Zeile) => [number, number]): [number, number][] {
  const m = new Map<string, [number, number][]>();
  for (const z of zeilen) {
    const key = z.werte[gruppe]!.toFixed(2);
    m.set(key, [...(m.get(key) ?? []), wert(z)]);
  }
  return [...m.values()].map((p) => [p.reduce((a, b) => a + b[0], 0) / p.length, p.reduce((a, b) => a + b[1], 0) / p.length]);
}
const positiv = (v: number) => Number.isFinite(v) && v > 0;
const zuWenig = { fehler: "Die Steigung lässt sich nicht bestimmen. Miss bei verschiedenen Höhen." };

/** Beste Ursprungsgerade, als „Kurve“ gezeichnet: ohne Zeile mit der Steigung */
function ursprungsLinie(punkte: readonly (readonly [number, number])[]): Fit | null {
  const xx = punkte.reduce((a, [x]) => a + x * x, 0);
  return xx > 0 ? fitModel("proportional", punkte as [number, number][]) : null;
}

const auswertungen: AuswertungDef[] = [
  {
    id: "s-t",
    titel: "$s$ gegen $t$",
    hinweis: "Die Fallhöhe über der Fallzeit. Die Linie ist die Gerade durch den Nullpunkt, die am besten zu den Punkten passt. Liegen die Punkte auf ihr oder biegen sie ab?",
    x: { symbol: "t", einheit: "s", faktor: 1 },
    y: { symbol: "s", einheit: "m", faktor: 1 },
    // als Gerade: Sie reicht sichtbar bis zum Nullpunkt (die Steigungszeile blendet das Level aus)
    modell: "proportional",
    punkte: (zeilen) => gemittelt(zeilen, "s", (z) => [z.werte.tf!, z.werte.s!]),
    ergebnis: (fit: Fit) => ({ symbol: "m", name: "Steigung", wert: fit.params[0]!, einheit: "m/s" }),
  },
  {
    id: "s-t2",
    titel: "$s$ gegen $t^{2}$",
    hinweis: "Die Fallhöhe über dem Quadrat der Fallzeit. Liegen die Punkte auf einer Ursprungsgeraden, ist $s$ proportional zu $t^{2}$.",
    x: { symbol: "t^2", tex: "t^{2}", einheit: "s²", faktor: 1 },
    y: { symbol: "s", einheit: "m", faktor: 1 },
    steigungEinheit: "m/s²",
    modell: "proportional",
    punkte: (zeilen) => gemittelt(zeilen, "s", (z) => [z.werte.tf! ** 2, z.werte.s!]),
    ergebnis: (fit: Fit) => (positiv(fit.params[0]!) ? { symbol: "g", name: "Fallbeschleunigung", wert: 2 * fit.params[0]!, einheit: "m/s²" } : zuWenig),
  },
  {
    id: "x-t",
    titel: "$x$ gegen $t$",
    hinweis: "Der Weg nach rechts über der Zeit. Liegen die Punkte auf einer Ursprungsgeraden, bewegt sich die Kugel nach rechts gleichförmig. Lies Weg und Zeit ab und rechne selbst.",
    x: { symbol: "t", einheit: "s", faktor: 1 },
    y: { symbol: "x", einheit: "m", faktor: 1 },
    // als Kurve statt Gerade: So steht die Steigung (die gesuchte Geschwindigkeit) nirgends als Zahl
    modell: "kurve",
    kurve: ursprungsLinie,
    punkte: (zeilen) => zeilen.map((z) => [z.werte.tb!, z.werte.x!] as [number, number]),
    ergebnis: (fit: Fit) => (positiv(fit.params[0]!) ? { symbol: "v_0", name: "Abwurfgeschwindigkeit", wert: fit.params[0]!, einheit: "m/s" } : { fehler: "Nimm mehrere Einzelbilder auf." }),
  },
  {
    id: "y-t2",
    titel: "$y$ gegen $t^{2}$",
    hinweis: "Die gefallene Strecke über dem Quadrat der Zeit. Vergleiche die Steigung mit der beim Fallapparat.",
    x: { symbol: "t^2", tex: "t^{2}", einheit: "s²", faktor: 1 },
    y: { symbol: "y", einheit: "m", faktor: 1 },
    steigungEinheit: "m/s²",
    modell: "proportional",
    punkte: (zeilen) => zeilen.map((z) => [z.werte.tb! ** 2, z.werte.y!] as [number, number]),
    ergebnis: (fit: Fit) => (positiv(fit.params[0]!) ? { symbol: "g", name: "Fallbeschleunigung", wert: 2 * fit.params[0]!, einheit: "m/s²" } : { fehler: "Nimm mehrere Einzelbilder auf." }),
  },
  {
    id: "w2-h",
    titel: "$w^{2}$ gegen $h$",
    hinweis: "Das Quadrat der Wurfweite über der Abwurfhöhe. Aus $w = v_{0} \\cdot t_{F}$ und $h = \\frac{1}{2} \\cdot g \\cdot t_{F}^{2}$ folgt, was die Steigung mit $v_{0}$ zu tun hat.",
    x: { symbol: "h", einheit: "m", faktor: 1 },
    y: { symbol: "w^2", tex: "w^{2}", einheit: "m²", faktor: 1 },
    steigungEinheit: "m",
    modell: "proportional",
    punkte: (zeilen) => gemittelt(zeilen, "h", (z) => [z.werte.h!, z.werte.w! ** 2]),
    ergebnis: (fit: Fit) => (positiv(fit.params[0]!) ? { symbol: "v_0", name: "Abwurfgeschwindigkeit", wert: Math.sqrt((ORTE[0]!.g * fit.params[0]!) / 2), einheit: "m/s" } : zuWenig),
  },
];

const de = (v: number, s: number) => v.toFixed(s).replace(".", ",");

export function statusText(z: FallZustand): string {
  if (z.versuch === 1) return `Ein Abschussgerät in ${de(z.h * 100, 0)} cm Höhe schießt eine Stahlkugel waagerecht nach rechts.${z.partner ? " Eine zweite Kugel fällt aus gleicher Höhe mit." : ""}`;
  return `${KOERPER[z.koerper]!.name} hängt im Auslöser über der Lichtschranke.${z.luft ? "" : " Die Fallröhre ist leer gepumpt."}`;
}

export const FALL: SimDef = {
  id: "fall",
  titel: "Freier Fall und waagerechter Wurf",
  kuerzel: "S22",
  regler: REGLER,
  spalten: [SP.s!, SP.tf!, SP.k!, SP.tb!, SP.x!, SP.y!, SP.h!, SP.w!],
  spaltenFuer: (zs) => spaltenVon(normalisiere(zs)),
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "nah", name: "Aufprall" }],
  auswertungen,
  auswertungGilt: (id, zs) => {
    const z = normalisiere(zs);
    return (z.video === 1 ? ["x-t"] : z.video ? ["y-t2"] : z.versuch === 1 ? ["w2-h"] : ["s-t", "s-t2"]).includes(id);
  },
  start: START,
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Fallapparat: Der Auslöser oben hält den Körper und gibt ihn frei. Dabei startet der Kurzzeitmesser, die Lichtschranke unten stoppt ihn. Er zeigt Tausendstelsekunden.",
      "Die Skala beginnt an der Lichtschranke. Die Fallhöhe $s$ liest du an der Unterkante der Kugel ab.",
      "Der Aufbau ist vereinfacht: Er lässt jeden Körper gleich gut los und stoppt auch ein Blatt Papier.",
      "Abschussgerät: Eine gespannte Feder stößt die Kugel waagerecht ab. Wo sie landet, drückt sie durch Kohlepapier einen Punkt auf das Papier darunter.",
    ],
  },
  zeit: {
    ds: () => 0.002,
    tempo: (z) => normalisiere(z).zl,
    dauer: () => Infinity,
    schleife: () => false,
    neustartBei: ["versuch", "s", "koerper", "luft", "ort", "h", "stufe", "partner", "lauf"],
  },
  normalisiere: (z) => normalisiere(z),
  aufbau: (zs) => {
    const z = normalisiere(zs);
    return z.video ? `v|${z.h}|${z.stufe}` : z.versuch === 1 ? `w|${z.stufe}|${z.ort}` : `f|${z.koerper}|${z.luft}|${z.ort}`;
  },
  doppelt(zs, tab, m) {
    const z = normalisiere(zs);
    if (z.video) return tab.zeilen.some((r) => r.werte.k === m.k) ? "Dieses Einzelbild hast du schon. Stelle ein anderes ein." : null;
    return tab.zeilen.some((r) => r.werte.lauf === m.lauf) ? (z.versuch ? "Diesen Abdruck hast du schon. Schieße noch einmal." : "Diese Messung steht schon in der Tabelle. Lass die Kugel noch einmal fallen.") : null;
  },
  messen(zs, t): MessErgebnis {
    const z = normalisiere(zs);
    if (z.video) {
      if (z.bild < 1) return { ok: false, grund: "Im Bild 0 ist die Kugel noch am Start. Stelle ein späteres Einzelbild ein." };
      const o = bildOrt(z, z.bild);
      return { ok: true, werte: { k: z.bild, tb: o.t, x: o.x, y: o.y }, ablesen: { x: { soll: o.x, tol: 0.006 }, y: { soll: o.y, tol: 0.006 } } };
    }
    if (!z.los) return { ok: false, grund: z.versuch ? "Schieße zuerst eine Kugel ab." : "Lass den Körper zuerst fallen." };
    if (t !== undefined && t < dauer(z)) return { ok: false, grund: "Der Körper ist noch unterwegs. Warte, bis er unten ist." };
    if (z.versuch === 1) {
      const w = wurfweite(z);
      return { ok: true, werte: { lauf: z.lauf, h: z.h, w }, ablesen: { w: { soll: w, tol: 0.006 } } };
    }
    const s = fallhoehe(z);
    return { ok: true, werte: { lauf: z.lauf, s, tf: gemessen(z) }, ...(z.ablesen ? { ablesen: { s: { soll: s, tol: 0.0025 } } } : {}) };
  },
  kennzahlen: (zs) => {
    const z = normalisiere(zs);
    return { koerper: z.koerper, luft: z.luft, s: z.s, fallzeit: z.los ? dauer(z) : 0, gefallen: z.los ? "ja" : "nein", partner: z.partner, becher: z.becher, bildzeit: z.bild * BILDABSTAND, stahlFiel: z.gesehen & 1 ? "ja" : "nein", holzFiel: z.gesehen & 2 ? "ja" : "nein", tiefFiel: z.gesehen & 4 ? "ja" : "nein", hochFiel: z.gesehen & 8 ? "ja" : "nein" };
  },
  status: (zs) => statusText(normalisiere(zs)),
};
