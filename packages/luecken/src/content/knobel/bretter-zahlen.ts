// Fertige Bretter zum Zahlen einstellen: Zahlenmaschine, Seerosenteich, Würfel aus Würfeln, Folge aus zwei Startzahlen, Bruch-Automat.
// Jedes bringt Brett, Regeln mit Meldungen, laufende Werte, Regelzeile und (wo nötig) den Zettel mit den letzten Versuchen mit.
import type { Anzeige, KnobelRaetsel, Maschine, RegelAngabe, StandVon, ZahlenBrett, ZahlFeld } from "./typen";

export interface Zahlenrahmen { brett: ZahlenBrett; regeln: RegelAngabe[]; anzeige?: Anzeige[]; regelzeile?: string; verlauf?: KnobelRaetsel["verlauf"] }

/** Stand aus Zahlen bzw. Texten (Texte für Nullen vorn: „0495“) */
export const einstellung = (...werte: (number | string)[]): StandVon<ZahlenBrett> => ({ art: "zahlen", texte: werte.map(String) });

/** Welche Zahl gibt die Maschine unverändert zurück? */
export function maschinenBrett({ stellen, maschine }: { stellen: 2 | 3 | 4; maschine: Maschine }): Zahlenrahmen {
  const null0 = "0".repeat(stellen);
  return {
    brett: { art: "zahlen", felder: [{ name: "z", titel: "Deine Zahl", stellen, genau: true }], bild: { art: "maschine", maschine } },
    regeln: [{ r: "bleibtGleich", maschine }],
    verlauf: { titel: "Zettel", hoechstens: 8, zeile: { m: "maschine", maschine, was: "zeile" } },
    ...(maschine.rechne === "ziffernsumme" || maschine.dazu === 0 ? { regelzeile: `${null0} zählt nicht.` } : {}),
  };
}

/**
 * Seerosen vermehren sich jede Nacht, am letzten Abend sollen es ziel Blätter sein. art "blatt" = ein Blatt oder keins, "vorrat" = beliebig viele aus
 * einem gemeinsamen Vorrat von blaetter Stück, "schneiden" = einsetzen, nichts oder abschneiden.
 */
export function teichBrett({ tage, ziel, faktor = 2, art, blaetter }: { tage: number; ziel: number; faktor?: number; art: "blatt" | "vorrat" | "schneiden"; blaetter?: number }): Zahlenrahmen {
  const feld = (i: number): ZahlFeld => ({
    name: `t${i + 1}`, titel: `${i + 1}. Tag`,
    ...(art === "vorrat" ? { von: 0, bis: blaetter, stell: "stufen" as const } : { von: art === "schneiden" ? -1 : 0, bis: 1, stell: "schalter" as const }),
  });
  return {
    brett: { art: "zahlen", felder: Array.from({ length: tage }, (_, i) => feld(i)), bild: { art: "teich", faktor, ziel }, ...(art === "vorrat" ? { vorrat: { summe: blaetter ?? 0, name: blaetter === 1 ? "Blatt" : "Blätter" } } : {}) },
    regeln: [{ r: "teichVoll", faktor, ziel }],
  };
}

/** Aus kleinen Würfeln genau (oder höchstens) anzahl Würfel bauen, ohne Rest. groesste = größte Kantenlänge. Lösung: einstellung(5, 4, 1) */
export function wuerfelBrett({ kleine, anzahl, groesste, hoechstens }: { kleine: number; anzahl: number; groesste: number; hoechstens?: boolean }): Zahlenrahmen {
  const kanten = Array.from({ length: groesste }, (_, i) => i + 1);
  return {
    brett: { art: "zahlen", felder: kanten.map((k) => ({ name: `k${k}`, titel: `Kante ${k}`, von: 0, bis: kleine, stell: "stufen" })), bild: { art: "wuerfel", kanten, kleine } },
    regeln: [{ r: "allesVerbaut", kanten, kleine, anzahl, ...(hoechstens ? { hoechstens: true } : {}) }],
    anzeige: [{ name: "Verbaut", wert: { m: "verbaut", kanten }, ziel: kleine }, { name: "Gebaut", wert: { m: "zusammen" }, ziel: hoechstens ? `bis ${anzahl}` : anzahl }],
    regelzeile: "Ein einzelner kleiner Würfel zählt auch als Würfel.",
  };
}

/**
 * Folge aus zwei Startzahlen. { stelle, zahl } = an dieser Stelle steht die Zahl, { beide } = beide Zahlen kommen vor, { spaet, stelle } = die Zahl
 * kommt so spät wie möglich, nämlich an dieser Stelle (früher heißt „Sie kann noch später kommen“).
 */
export function folgenBrett(ziel: { stelle: number; zahl: number } | { beide: [number, number] } | { spaet: number; stelle: number }, bis = 99): Zahlenrahmen {
  const linien = "beide" in ziel ? ziel.beide : ["spaet" in ziel ? ziel.spaet : ziel.zahl];
  return {
    brett: {
      art: "zahlen", felder: ["erste", "zweite"].map((name) => ({ name: name[0], titel: `${name} Zahl`, von: 1, bis, stellen: String(bis).length, stell: "beides" })),
      bild: { art: "folge", linien, ...("zahl" in ziel ? { stellen: ziel.stelle } : {}) },
    },
    regeln: "beide" in ziel ? [{ r: "folgeEnthaelt", ziele: ziel.beide }] : "zahl" in ziel ? [{ r: "folgeStelle", stelle: ziel.stelle, ziel: ziel.zahl }]
      : [{ r: "folgeTrifft", ziel: ziel.spaet }, { r: "folgeSpaet", ziel: ziel.spaet, stelle: ziel.stelle, weiter: true }],
    ...("spaet" in ziel ? { anzeige: [{ name: `Stelle der ${ziel.spaet}`, wert: { m: "folgePlatz", ziel: ziel.spaet }, bisher: "gross" as const }] } : {}),
    regelzeile: "Jede neue Zahl ist die Summe der zwei Zahlen davor.",
  };
}

/**
 * Bruch-Automat. { stellen } = die Kommazahl hört nach genau so vielen Stellen auf, { gruppe } = irgendwann kommt immer wieder diese Gruppe („7“, „47“).
 * von und bis = Bereich, in dem die Zahl liegen soll (auch als Zahlenstrahl). zaehler und nenner = größte erlaubte Werte.
 */
export function automatBrett(ziel: { stellen: number; von: string; bis: string } | { gruppe: string; von?: string; bis?: string }, { zaehler = 99, nenner = 40, strahl = ziel.bis !== undefined }: { zaehler?: number; nenner?: number; /** Zahlenstrahl mit dem gesuchten Bereich */ strahl?: boolean } = {}): Zahlenrahmen {
  const grenzen = { ...(ziel.von === undefined ? {} : { von: ziel.von }), ...(ziel.bis === undefined ? {} : { bis: ziel.bis }) };
  return {
    brett: {
      art: "zahlen", form: "bruch", start: ["1", "2"], bild: { art: "automat", ...(strahl ? grenzen : {}) },
      felder: [{ name: "z", titel: "Zähler", von: 1, bis: zaehler, stellen: String(zaehler).length, stell: "beides" }, { name: "n", titel: "Nenner", von: 2, bis: nenner, stellen: String(nenner).length, stell: "beides" }],
    },
    regeln: ["stellen" in ziel ? { r: "hoertAuf", ...grenzen, stellen: ziel.stellen } : { r: "wiederholt", gruppe: ziel.gruppe, ...grenzen }],
    verlauf: { titel: "Letzte Brüche", hoechstens: 5, zeile: { m: "automat", was: "zeile" } },
  };
}
