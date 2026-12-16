// Schulübersicht: Reihen des Verlaufs und feste Sätze, die Bildschirm (SchuleGesamt.tsx) und PDF (server/kennzahlen/druck-daten.ts) gleich zeigen. Ohne React.
import type { SchuleGesamt, SchuleV1, SchuleWoche } from "../../shared/kennzahlen";
import { fachName } from "../../shared/konto-types";
import type { Kachel } from "./kind-logik";
import { kinderText, prozent, unterschiedProzent, unterschiedZahl, wochentageKurz } from "./text";

/**
 * Verlauf: Wochen vor der ersten Aktivität werden nicht gezeichnet (es bleiben mindestens 4 Wochen). „Alle Fächer“ hat eine eigene Skala, die Fächer teilen
 * eine, damit sie untereinander vergleichbar sind; jede Reihe nennt den Wert der letzten vollen Woche als Zahl.
 */
export function schuleVerlauf(g: SchuleGesamt) {
  const erste = g.verlauf.gesamt.findIndex((n) => n > 0);
  const ab = Math.max(0, Math.min(erste < 0 ? 0 : erste, g.verlauf.wochen.length - 4));
  const wochen = g.verlauf.wochen.slice(ab);
  const laufend = !!g.woche && wochen.length > 0 && wochen[wochen.length - 1]!.ab === g.woche.diese.von;
  const reihe = (name: string, alle: readonly number[], max: number) => {
    const punkte = wochen.map((w, i) => ({ ab: w.ab, wert: alle[ab + i] ?? 0, ferien: w.ferien }));
    const voll = (laufend ? punkte.slice(0, -1) : punkte).filter((p) => !p.ferien || p.wert > 0);
    return { name, punkte, max, zuletzt: voll[voll.length - 1]?.wert ?? null };
  };
  const maxVon = (werte: readonly number[]) => Math.max(1, ...werte.slice(ab));
  const maxFaecher = Math.max(1, ...g.verlauf.faecher.map((f) => maxVon(f.aktiveKinder)));
  const gesamt = reihe("Alle Fächer", g.verlauf.gesamt, maxVon(g.verlauf.gesamt));
  return {
    laufend,
    /** die erste Reihe ist „Alle Fächer“ */
    reihen: [gesamt, ...g.verlauf.faecher.map((f) => reihe(fachName(f.fach), f.aktiveKinder, maxFaecher))],
    ferien: gesamt.punkte.some((p) => p.ferien && p.wert === 0),
    leer: gesamt.punkte.some((p) => !p.ferien && p.wert === 0),
  };
}

/** „+10 (+12 %)“; leer ohne Vergleichswert */
export function veraenderungText(jetzt: number, vorher: number | null): string {
  const p = unterschiedProzent(jetzt, vorher);
  return `${unterschiedZahl(jetzt, vorher)}${p ? ` (${p})` : ""}`;
}

export const vergleichSatz = (w: SchuleWoche, laufend: boolean): string => `Aktive Kinder. Verglichen werden die gleichen Wochentage (${wochentageKurz(w.diese)}).${laufend ? " Die Woche läuft noch." : ""}`;
export const einmalSatz = (w: SchuleWoche): string => `* Jedes Kind ist einmal gezählt. Die Fächer ergeben zusammen ${w.faecher.reduce((n, f) => n + f.aktiveKinder.diese, 0)}, weil Kinder in mehreren Fächern üben.`;
export const reichweiteKopf = (kinder: number): string => `${kinderText(kinder)} in Klassen mit Fächern im Einsatz, gezählt in den letzten 28 Tagen. Ein Wert unter 5 steht als „weniger als 5“.`;
export const REICHWEITE_ZEILEN = ["in keinem Fach", "in einem Fach", "in zwei Fächern", "in drei oder mehr Fächern"] as const;

export const SCHULE_SAETZE = {
  lehrkraefte: "** Lehrkräfte, die für eine Klasse Aufgaben oder Hausaufgaben gestellt haben.",
  verlauf: "Aktive Kinder je Woche seit Schuljahresbeginn. Vergangene Wochen sind ganz gezählt, deshalb kann die letzte hier höher sein als im Vergleich oben. Die laufende Woche zählt bis heute. Die Fächer haben dieselbe Skala, „Alle Fächer“ eine eigene.",
  vorlaeufig: "Reichweite und Fachprofil fehlen, solange weniger als 80 Prozent der Kinder über die Fächer verknüpft sind.",
  jahrgaenge: "„Aktiv, 28 Tage“: Anteil der Kinder, die in den letzten 28 Tagen geübt haben. „Wochen je Kind“: aktive Wochen, mittlerer Wert (Median). Alle Fächer zusammen, jedes Kind einmal gezählt. Gruppen unter 5 Kindern sind zusammengefasst oder fehlen.",
  faecher: "„Veränderung (Pp.)“: Prozentpunkte gegenüber den 4 Wochen davor. „Wochen je Kind“: aktive Wochen, mittlerer Wert (Median). Die Fächer stehen nebeneinander, ohne Reihenfolge nach Menge. Aufgaben verschiedener Fächer werden nie addiert.",
  v1: "Übungstage ohne Spiele. Gezählt ist der Tag mit dem meisten Üben in einem Fach, ein Tag in zwei Fächern zählt einmal.",
  hauptfach: "Hauptfach ist das Fach, in dem ein aktives Kind die meisten Wochen geübt hat. Bei Gleichstand zählt das Kind nicht mit.",
  v3Klassen: "Anteil der Kinder je Klasse, die in den letzten 28 Tagen im Fach geübt haben",
  v4: "Wie viele Wochen hat ein Kind geübt? Der helle Balken zeigt die mittlere Hälfte der Kinder des Jahrgangs, der Strich den mittleren Wert, die Punkte die Klassen. Die Klassen stehen nach Namen geordnet, nicht nach Leistung.",
  v7: "Aktive Kinder je Monat seit dem ersten Monat mit Aktivität.",
  heat: "Anteil der Kinder mit Aktivität in den letzten 28 Tagen, je Jahrgang und Fach. Jede Zelle nennt den Anteil in Prozent, je dunkler, desto höher; „zu wenige Kinder“ heißt weniger als 5.",
  klassen: "Je Fach: Kinder, die in den letzten 28 Tagen geübt haben, und die aktiven Wochen je Kind. Klassen stehen nach Jahrgang und Name geordnet, Klassen unter 5 Kindern fehlen.",
} as const;

export const v1Kacheln = (v: SchuleV1): Kachel[] => [
  {
    zahl: v.regelmaessig === null ? "offen" : prozent(v.regelmaessig), label: "der Kinder üben regelmäßig",
    klein: `${v.regelmaessig === null ? "Es gibt noch zu wenige Schulwochen mit Daten. " : ""}Gemeint sind ${v.kinder} Kinder in Klassen mit Fächern im Einsatz. Regelmäßig heißt: an mindestens 2 Tagen pro Woche, in mindestens 4 der letzten 6 Schulwochen.`,
  },
  ...(v.vorFrist !== null ? [{ zahl: prozent(v.vorFrist), label: "der Aufgaben kurz vor der Frist", klein: "Anteil der Aufgaben dieser Klassen, die in den 2 Tagen vor einer Hausaufgaben-Frist gelöst wurden." }] : []),
];
export const einFachKachel = (anteil: number): Kachel => ({ zahl: prozent(anteil), label: "der aktiven Kinder nutzen nur ein Fach", klein: "Aktiv heißt: in den letzten 28 Tagen geübt. Gemeint ist ein einziges Fach in dieser Zeit." });

/** „Mathe: 1200 Aufgaben in 90 Runden, 4 Lob-Karten, 10 von 12 Hausaufgaben pünktlich“ */
export const rekordText = (f: NonNullable<SchuleGesamt["rekorde"]>["faecher"][number]): string =>
  `${fachName(f.fach)}: ${f.aufgaben} Aufgaben in ${f.runden} Runden${f.lob > 0 ? `, ${f.lob} Lob-Karten` : ""}${f.hausaufgabenFaellig ? `, ${f.hausaufgabenPuenktlich ?? 0} von ${f.hausaufgabenFaellig} Hausaufgaben pünktlich` : ""}`;

/** Fächer, die in einer Liste von Klassen vorkommen, alphabetisch nach Schlüssel */
export const faecherDerKlassen = (klassen: readonly { faecher: readonly { fach: string }[] }[]): string[] => [...new Set(klassen.flatMap((k) => k.faecher.map((f) => f.fach)))].sort();
/** Jahrgänge und Fächer der Heatmap und die Tönung 0 bis 4 eines Anteils */
export const heatAufbau = (zellen: readonly NonNullable<SchuleGesamt["heatmap"]>[number][]) => ({
  faecher: [...new Set(zellen.map((z) => z.fach))], jahrgaenge: [...new Set(zellen.map((z) => z.jahrgang))].sort((a, b) => (a ?? 99) - (b ?? 99)),
});
export const heatStufe = (a: number | null): number => (a === null ? 0 : Math.min(4, Math.max(1, Math.ceil(a * 4))));
/** Obergrenze der Skala der Spannen eines Jahrgangs (V4) */
export const spannenMax = (j: { q3: number; median: number; klassen: readonly { median: number }[] }): number => Math.max(1, j.q3, j.median, ...j.klassen.map((k) => k.median)) * 1.15;
