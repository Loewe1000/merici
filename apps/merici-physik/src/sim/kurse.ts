// Register der Simulations-Kurse für Kinder (Route #/kurs/<id>). Jeder Kurs steht mit EINER Zeile in KURSE (und einer Import-Zeile darüber);
// Inhalt schreibt der Autor ausschließlich in <sim>/kurs.ts, das Register fasst er danach nicht mehr an:
//   • Die Datei exportiert `KURS: KursDef` (Kapitel mit Leveln) → der Kurs ist fertig.
//   • Hat sie noch kein `KURS`, aber Level in einer Liste `*_LEVEL`, zeigt das Register diese als ein Kapitel „Erste Level“ (Platzhalter).
//   • Hat sie nichts davon, steht der Kurs mit „Kommt bald“ in der Liste.
// Daten ohne Grafik: Das Register zieht weder three.js noch React nach, es läuft auch im Selbsttest (Node).
import { bookGradeOf } from "@schule/kern/src/shared/grades";
import { istErklaer, type KursDef, type KursKapitel, type KursLevel, type KursSchritt } from "./kern/kurs";
import * as fadenstrahl from "./fadenstrahl/kurs";
import * as ablenkroehre from "./ablenkroehre/kurs";
import * as wienfilter from "./wienfilter/kurs";
import * as interferenz from "./interferenz/kurs";
import * as beugung from "./beugung/kurs";
import * as schwingkreis from "./schwingkreis/kurs";
import * as rc from "./rc/kurs";
import * as kondensator from "./kondensator/kurs";
import * as induktion from "./induktion/kurs";
import * as fotoeffekt from "./fotoeffekt/kurs";
import * as spektrometer from "./spektrometer/kurs";
import * as potenzialtopf from "./potenzialtopf/kurs";
import * as franckhertz from "./franckhertz/kurs";
import * as einzelobjekte from "./einzelobjekte/kurs";
import * as spulenfeld from "./spulenfeld/kurs";
import * as stromwaage from "./stromwaage/kurs";

import * as halleffekt from "./halleffekt/kurs";
import * as stehendewellen from "./stehendewellen/kurs";

import * as michelson from "./michelson/kurs";
import * as roentgen from "./roentgen/kurs";

import * as radioaktivitaet from "./radioaktivitaet/kurs";
import * as pendel from "./pendel/kurs";
import * as polarisation from "./polarisation/kurs";
import * as coulomb from "./coulomb/kurs";

import * as fahrbahn from "./fahrbahn/kurs";
import * as kreis from "./kreis/kurs";

import * as machzehnder from "./machzehnder/kurs";

import * as fall from "./fall/kurs";

import * as akustik from "./akustik/kurs";

export interface KursEintrag {
  /** Adresse: #/kurs/<id> */
  id: string;
  /** Simulation (Schlüssel in registry.ts SIMS), auf der alle Level des Kurses laufen */
  sim: string;
  titel: string;
  beschreibung: string;
  kapitel: KursKapitel[];
  /** Leitfrage des Kurses und ihre Antwort (aus KursDef) */
  leitfrage?: string;
  antwort?: string;
  /** Jahrgang (12 oder 13); 12 und 13 bilden im Aufgaben-Katalog ein Buch („Klasse 12/13“, bookGradeOf) */
  jahrgang: number;
  /** Thema: Kapitel-ID im Aufgaben-Katalog (z. B. „phy12-magfeld“); ohne: noch kein passendes Kapitel */
  thema?: string;
  /** true: noch kein `KURS` in der Datei (Level aus *_LEVEL oder gar keine) */
  platzhalter: boolean;
}

const istLevelListe = (v: unknown): v is KursLevel[] => Array.isArray(v) && v.length > 0 && v.every((l) => l && typeof l === "object" && "musterloesung" in l && "ziel" in l);

/** Eintrag aus dem Modul <sim>/kurs.ts */
function kurs(id: string, sim: string, titel: string, modul: object, ordnung: { jahrgang: number; thema?: string }): KursEintrag {
  const m = modul as Record<string, unknown>;
  const def = m.KURS as KursDef | undefined;
  if (def && Array.isArray(def.kapitel)) return { id, sim, titel, beschreibung: def.beschreibung ?? "", kapitel: def.kapitel, ...(def.leitfrage ? { leitfrage: def.leitfrage } : {}), ...(def.antwort ? { antwort: def.antwort } : {}), ...ordnung, platzhalter: false };
  const level = Object.entries(m).filter(([n, v]) => n.endsWith("_LEVEL") && istLevelListe(v)).flatMap(([, v]) => v as KursLevel[]);
  const kapitel: KursKapitel[] = level.length ? [{ id: `${id}-erste-level`, titel: "Erste Level", lernziel: "Du probierst die Simulation aus und löst die ersten Aufgaben.", level }] : [];
  return { id, sim, titel, beschreibung: level.length ? "Die ersten Level. Der ganze Kurs folgt." : "", kapitel, ...ordnung, platzhalter: true };
}

export const KURSE: KursEintrag[] = [
  kurs("akustik", "akustik", "Schall messen", akustik, { jahrgang: 11 }),
  kurs("fall", "fall", "Freier Fall und Wurf", fall, { jahrgang: 11, thema: "phy11-1" }),
  kurs("fahrbahn", "fahrbahn", "Bewegungen und Kräfte auf der Fahrbahn", fahrbahn, { jahrgang: 11, thema: "phy11-1" }),
  kurs("kreis", "kreis", "Kreisbewegung: die Kraft zur Mitte", kreis, { jahrgang: 11, thema: "phy11-1" }),
  kurs("coulomb", "coulomb", "Coulomb-Kraft zwischen Ladungen", coulomb, { jahrgang: 12, thema: "phy12-elfeld" }),
  kurs("spulenfeld", "spulenfeld", "Magnetfelder ausmessen", spulenfeld, { jahrgang: 12, thema: "phy12-magfeld" }),
  kurs("fadenstrahl", "fadenstrahlrohr", "Fadenstrahlrohr: Elektronen im Magnetfeld", fadenstrahl, { jahrgang: 12, thema: "phy12-magfeld" }),
  kurs("ablenkroehre", "ablenkroehre", "Ablenkröhre: Elektronen im elektrischen Feld", ablenkroehre, { jahrgang: 12, thema: "phy12-elfeld" }),
  kurs("stromwaage", "stromwaage", "Kraft auf Ströme: Wie stark ist ein Magnet?", stromwaage, { jahrgang: 12, thema: "phy12-magfeld" }),
  kurs("wienfilter", "wienfilter", "Wien-Filter und Massenspektrometer", wienfilter, { jahrgang: 12, thema: "phy12-magfeld" }),
  kurs("stehendewellen", "stehendewellen", "Wellen und stehende Wellen", stehendewellen, { jahrgang: 12 }),
  kurs("interferenz", "interferenz", "Doppelspalt und Gitter: Licht als Welle", interferenz, { jahrgang: 12 }),
  kurs("michelson", "michelson", "Michelson-Interferometer", michelson, { jahrgang: 12 }),
  kurs("polarisation", "polarisation", "Polarisation: Filter, Licht und Photonen", polarisation, { jahrgang: 12 }),
  kurs("beugung", "elektronenbeugung", "Elektronenbeugung: Teilchen oder Welle?", beugung, { jahrgang: 13 }),
  kurs("pendel", "pendel", "Schwingungen und Resonanz", pendel, { jahrgang: 12 }),
  kurs("schwingkreis", "schwingkreis", "Schwingkreis: Strom und Spannung schwingen", schwingkreis, { jahrgang: 12 }),
  kurs("rc", "rc-kreis", "Laden und Entladen eines Kondensators", rc, { jahrgang: 12, thema: "phy12-elfeld" }),
  kurs("kondensator", "kondensator", "Plattenkondensator", kondensator, { jahrgang: 12, thema: "phy12-elfeld" }),
  kurs("halleffekt", "halleffekt", "Hall-Effekt: Magnetfelder messen", halleffekt, { jahrgang: 12, thema: "phy12-magfeld" }),
  kurs("induktion", "induktion", "Induktion: Spannung durch Magnetfeld", induktion, { jahrgang: 12, thema: "phy12-induktion" }),
  kurs("fotoeffekt", "fotoeffekt", "Fotoeffekt: Licht in Portionen", fotoeffekt, { jahrgang: 13 }),
  kurs("spektrometer", "spektrometer", "Linienspektren: Fingerabdrücke des Lichts", spektrometer, { jahrgang: 13 }),
  kurs("franckhertz", "franck-hertz", "Franck-Hertz-Versuch: Energie in Portionen", franckhertz, { jahrgang: 13 }),
  kurs("einzelobjekte", "einzelobjekte", "Doppelspalt mit einzelnen Quantenobjekten", einzelobjekte, { jahrgang: 13 }),
  kurs("machzehnder", "machzehnder", "Mach-Zehnder: Welchen Weg nimmt ein Photon?", machzehnder, { jahrgang: 13 }),
  kurs("roentgen", "roentgen", "Röntgenstrahlung und Bragg-Reflexion", roentgen, { jahrgang: 13 }),
  kurs("potenzialtopf", "potenzialtopf", "Elektronen im Potenzialtopf", potenzialtopf, { jahrgang: 13 }),
  kurs("radioaktivitaet", "radioaktivitaet", "Radioaktivität messen", radioaktivitaet, { jahrgang: 13 }),
];

/** Kurse eines Jahrgangs des Katalogs (12 und 13 zusammen); ohne Angabe (null) alle */
export const kurseDesJahrgangs = (buchJahrgang: number | null): KursEintrag[] => (buchJahrgang === null ? KURSE : KURSE.filter((k) => bookGradeOf(k.jahrgang) === buchJahrgang));
/** Kurse, die zu einem Kapitel des Aufgaben-Katalogs gehören (Thema) */
export const kurseZumKapitel = (kapitelId: string): KursEintrag[] => KURSE.filter((k) => k.thema === kapitelId);

export const kursEintrag = (id: string): KursEintrag | null => KURSE.find((k) => k.id === id) ?? null;
/** Alle Simulations-Level eines Kurses (ohne Erklär-Level) */
export const alleKursLevel = (k: KursEintrag): KursLevel[] => k.kapitel.flatMap((c) => c.level).filter((l): l is KursLevel => !istErklaer(l));
/** Alle Schritte eines Kurses in Reihenfolge: Simulations-Level und Erklär-Level */
export const alleKursSchritte = (k: KursEintrag): KursSchritt[] => k.kapitel.flatMap((c) => c.level);
