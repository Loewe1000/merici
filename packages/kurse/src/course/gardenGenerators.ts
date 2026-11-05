import type { Generator } from "./gardenRounds.ts";
import { dataGenerators } from "./gardenData.ts";
import { sensorGenerators } from "./gardenSensors.ts";
import { sequenceGenerators } from "./gardenSequences.ts";
import { nutriaGenerators } from "./gardenNutria/generatoren.ts";
import { ALT_GARTEN_VARIABLE_IDS, NEUE_GARTEN_IDS, NEUE_GARTEN_VARIABLE_IDS } from "./gardenNutria/gartenKursIds.ts";

/** Welt-Generatoren der Gartenlevel mit variabler Welt, nach Level-ID. */
export const gardenGenerators: Record<string, Generator> = Object.fromEntries(
  Object.entries({
    ...sequenceGenerators,
    ...sensorGenerators,
    ...dataGenerators,
    ...nutriaGenerators,
  }).filter(([id]) => !NEUE_GARTEN_IDS.has(id)),
);

/**
 * Gartenlevel mit variabler Welt (`Task.variableWorld`). In der Informatik sind konkrete
 * Aufgaben eindeutig: Alle übrigen Level haben genau eine feste Welt, für alle gleich,
 * damit Lösungen vergleichbar sind. Variabel ist ein Level nur, wenn das Lernziel gerade
 * der Umgang mit einer unbekannten Welt ist: derselbe Plan in anderen Welten, Entscheidungen
 * nach Sensoren, Schleifen bis zu einem Sensor oder über eine unbekannte Anzahl, Werte und
 * Eingaben, die die Welt liefert, und Listen unbekannter Länge.
 */
export const variableGardenLevels: ReadonlySet<string> = new Set([
  ...NEUE_GARTEN_VARIABLE_IDS,
  ...ALT_GARTEN_VARIABLE_IDS,
]);
