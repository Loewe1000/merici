// Register der Simulations-Kurse für Kinder (Route #/kurs/<id>). Jeder Kurs steht mit EINER Zeile in KURSE (und einer Import-Zeile darüber);
// Inhalt schreibt der Autor ausschließlich in <sim>/kurs.ts, das Register fasst er danach nicht mehr an:
//   • Die Datei exportiert `KURS: KursDef` (Kapitel mit Leveln) → der Kurs ist fertig.
//   • Hat sie noch kein `KURS`, aber Level in einer Liste `*_LEVEL`, zeigt das Register diese als ein Kapitel „Erste Level“ (Platzhalter).
//   • Hat sie nichts davon, steht der Kurs mit „Kommt bald“ in der Liste.
// Daten ohne Grafik: Das Register zieht weder three.js noch React nach, es läuft auch im Selbsttest (Node).
import { bookGradeOf } from "@schule/kern/src/shared/grades";
import { istVersuch, type KursDef, type KursKapitel, type KursLevel, type KursSchritt } from "./kern/kurs";
import * as energiekonten from "./energiekonten/kurs";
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

import * as energiemaschine from "./energiemaschine/kurs";

export interface KursEintrag {
  /** Adresse: #/kurs/<id> */
  id: string;
  /** Simulation (Schlüssel in registry.ts SIMS), auf der alle Level des Kurses laufen; null: Kurs aus Spiel-Leveln (ohne freies Experimentieren) */
  sim: string | null;
  titel: string;
  beschreibung: string;
  kapitel: KursKapitel[];
  /** Leitfrage des Kurses und ihre Antwort (aus KursDef) */
  leitfrage?: string;
  antwort?: string;
  /** Jahrgang (7, 11, 12 oder 13); 12 und 13 bilden im Aufgaben-Katalog ein Buch („Klasse 12/13“, bookGradeOf) */
  jahrgang: number;
  /** Themengebiet: Zwischenüberschrift in den Kurslisten; Kurse eines Gebiets stehen im Register hintereinander */
  gebiet: string;
  /** Thema: Kapitel-ID im Aufgaben-Katalog (z. B. „phy12-magfeld“); ohne: noch kein passendes Kapitel */
  thema?: string;
  /** Id des Kurses, der danach passt (Link am Kursende, nur wenn er für das Kind offen ist) */
  danach?: string;
  /** true: noch kein `KURS` in der Datei (Level aus *_LEVEL oder gar keine) */
  platzhalter: boolean;
}

const istLevelListe = (v: unknown): v is KursLevel[] => Array.isArray(v) && v.length > 0 && v.every((l) => l && typeof l === "object" && "musterloesung" in l && "ziel" in l);

/** Eintrag aus dem Modul <sim>/kurs.ts */
function kurs(id: string, sim: string | null, titel: string, modul: object, ordnung: { jahrgang: number; gebiet: string; thema?: string; danach?: string }): KursEintrag {
  const m = modul as Record<string, unknown>;
  const def = m.KURS as KursDef | undefined;
  if (def && Array.isArray(def.kapitel)) return { id, sim, titel, beschreibung: def.beschreibung ?? "", kapitel: def.kapitel, ...(def.leitfrage ? { leitfrage: def.leitfrage } : {}), ...(def.antwort ? { antwort: def.antwort } : {}), ...ordnung, platzhalter: false };
  const level = Object.entries(m).filter(([n, v]) => n.endsWith("_LEVEL") && istLevelListe(v)).flatMap(([, v]) => v as KursLevel[]);
  const kapitel: KursKapitel[] = level.length ? [{ id: `${id}-erste-level`, titel: "Erste Level", lernziel: "Du probierst die Simulation aus und löst die ersten Aufgaben.", level }] : [];
  return { id, sim, titel, beschreibung: level.length ? "Die ersten Level. Der ganze Kurs folgt." : "", kapitel, ...ordnung, platzhalter: true };
}

// Reihenfolge = Reihenfolge im Unterricht und in den Kurslisten: nach Jahrgang, darin nach Themengebiet. Ids bleiben (Fortschritt, Freigaben).
const ENERGIE = "Energie", BEWEGUNG = "Bewegung und Kraft", SCHALL = "Schall", EFELD = "Elektrisches Feld", MAGNET = "Magnetfeld und Induktion";
const SCHWINGUNG = "Schwingungen", WELLE = "Wellen", QUANTEN = "Quantenobjekte", ATOM = "Atom und Kern";

export const KURSE: KursEintrag[] = [
  kurs("energieketten", null, "Energiemaschine: Ketten bauen", { KURS: energiemaschine.KURS_KETTEN }, { jahrgang: 7, gebiet: ENERGIE, thema: "phy7-energie", danach: "energieumgebung" }),
  kurs("energieumgebung", null, "Energiemaschine: mit Umgebung", { KURS: energiemaschine.KURS_UMGEBUNG }, { jahrgang: 7, gebiet: ENERGIE, thema: "phy7-energie", danach: "energiekonten" }),
  kurs("energiekonten", "energiekonten", "Energiekonten", energiekonten, { jahrgang: 7, gebiet: ENERGIE, thema: "phy7-energie" }),
  kurs("fahrbahn", "fahrbahn", "Fahrbahn: Bewegungen", fahrbahn, { jahrgang: 11, gebiet: BEWEGUNG, thema: "phy11-1" }),
  kurs("fahrbahnkraft", "fahrbahn", "Fahrbahn: Kraft und Energie", { KURS: fahrbahn.KURS_KRAFT }, { jahrgang: 11, gebiet: BEWEGUNG, thema: "phy11-2" }),
  kurs("fall", "fall", "Fall und Wurf", fall, { jahrgang: 11, gebiet: BEWEGUNG, thema: "phy11-1" }),
  kurs("kreis", "kreis", "Kreisbewegung", kreis, { jahrgang: 11, gebiet: BEWEGUNG, thema: "phy11-1" }),
  kurs("akustik", "akustik", "Schall messen", akustik, { jahrgang: 11, gebiet: SCHALL }),
  kurs("coulomb", "coulomb", "Coulomb-Kraft", coulomb, { jahrgang: 12, gebiet: EFELD, thema: "phy12-elfeld" }),
  kurs("kondensator", "kondensator", "Plattenkondensator", kondensator, { jahrgang: 12, gebiet: EFELD, thema: "phy12-elfeld" }),
  kurs("rc", "rc-kreis", "Kondensator laden und entladen", rc, { jahrgang: 12, gebiet: EFELD, thema: "phy12-elfeld" }),
  kurs("ablenkroehre", "ablenkroehre", "Elektronen im elektrischen Feld", ablenkroehre, { jahrgang: 12, gebiet: EFELD, thema: "phy12-elfeld" }),
  kurs("stromwaage", "stromwaage", "Kraft auf Leiter im Magnetfeld", stromwaage, { jahrgang: 12, gebiet: MAGNET, thema: "phy12-magfeld" }),
  kurs("spulenfeld", "spulenfeld", "Magnetfelder von Spulen", spulenfeld, { jahrgang: 12, gebiet: MAGNET, thema: "phy12-magfeld" }),
  kurs("fadenstrahl", "fadenstrahlrohr", "Elektronen im Magnetfeld", fadenstrahl, { jahrgang: 12, gebiet: MAGNET, thema: "phy12-magfeld" }),
  kurs("wienfilter", "wienfilter", "Wien-Filter und Massenspektrometer", wienfilter, { jahrgang: 12, gebiet: MAGNET, thema: "phy12-magfeld" }),
  kurs("halleffekt", "halleffekt", "Hall-Effekt", halleffekt, { jahrgang: 12, gebiet: MAGNET, thema: "phy12-magfeld" }),
  kurs("induktion", "induktion", "Induktion", induktion, { jahrgang: 12, gebiet: MAGNET, thema: "phy12-induktion" }),
  kurs("pendel", "pendel", "Schwingungen und Resonanz", pendel, { jahrgang: 12, gebiet: SCHWINGUNG }),
  kurs("schwingkreis", "schwingkreis", "Schwingkreis", schwingkreis, { jahrgang: 12, gebiet: SCHWINGUNG }),
  kurs("stehendewellen", "stehendewellen", "Stehende Wellen", stehendewellen, { jahrgang: 12, gebiet: WELLE }),
  kurs("interferenz", "interferenz", "Doppelspalt und Gitter", interferenz, { jahrgang: 12, gebiet: WELLE }),
  kurs("michelson", "michelson", "Michelson-Interferometer", michelson, { jahrgang: 12, gebiet: WELLE }),
  kurs("polarisation", "polarisation", "Polarisation", polarisation, { jahrgang: 12, gebiet: WELLE }),
  kurs("fotoeffekt", "fotoeffekt", "Fotoeffekt", fotoeffekt, { jahrgang: 13, gebiet: QUANTEN }),
  kurs("einzelobjekte", "einzelobjekte", "Einzelne Photonen und Elektronen", einzelobjekte, { jahrgang: 13, gebiet: QUANTEN }),
  kurs("beugung", "elektronenbeugung", "Elektronenbeugung", beugung, { jahrgang: 13, gebiet: QUANTEN }),
  kurs("machzehnder", "machzehnder", "Mach-Zehnder-Interferometer", machzehnder, { jahrgang: 13, gebiet: QUANTEN }),
  kurs("spektrometer", "spektrometer", "Linienspektren", spektrometer, { jahrgang: 13, gebiet: ATOM }),
  kurs("franckhertz", "franck-hertz", "Franck-Hertz-Versuch", franckhertz, { jahrgang: 13, gebiet: ATOM }),
  kurs("potenzialtopf", "potenzialtopf", "Potenzialtopf", potenzialtopf, { jahrgang: 13, gebiet: ATOM }),
  kurs("roentgen", "roentgen", "Röntgenstrahlung", roentgen, { jahrgang: 13, gebiet: ATOM }),
  kurs("radioaktivitaet", "radioaktivitaet", "Radioaktivität", radioaktivitaet, { jahrgang: 13, gebiet: ATOM }),
];

/** Kurse eines Jahrgangs des Katalogs (12 und 13 zusammen); ohne Angabe (null) alle */
export const kurseDesJahrgangs = (buchJahrgang: number | null): KursEintrag[] => (buchJahrgang === null ? KURSE : KURSE.filter((k) => bookGradeOf(k.jahrgang) === buchJahrgang));
/** Kurse, die zu einem Kapitel des Aufgaben-Katalogs gehören (Thema) */
export const kurseZumKapitel = (kapitelId: string): KursEintrag[] => KURSE.filter((k) => k.thema === kapitelId);

export const kursEintrag = (id: string): KursEintrag | null => KURSE.find((k) => k.id === id) ?? null;
/** Alle Simulations-Level eines Kurses (ohne Erklär- und Spiel-Level) */
export const alleKursLevel = (k: KursEintrag): KursLevel[] => k.kapitel.flatMap((c) => c.level).filter(istVersuch);
/** Alle Schritte eines Kurses in Reihenfolge: Simulations-, Erklär- und Spiel-Level */
export const alleKursSchritte = (k: KursEintrag): KursSchritt[] => k.kapitel.flatMap((c) => c.level);
