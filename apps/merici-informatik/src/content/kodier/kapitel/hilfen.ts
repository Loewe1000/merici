/**
 * Hilfen für die Kapiteldateien: Station und Kompetenz einer Übung aus ihrem Unterkapitel (`ort`) und der Katalogeintrag
 * mit allen Angaben zum Einsortieren. So bleibt eine Kapiteldatei kurz: Generator schreiben, Eintrag eintragen.
 *
 * Eine Übung anlegen (Beispiele je Format und Anzeige stehen in den Dateien dieses Ordners):
 *   const ORT = "jg9-1-1";
 *   export function meinGenerator(seed: number): AufgabeS {
 *     const z = zufall(seed);
 *     return { id: "jg9-hardware-beispiel", seed, format: "S", ...kopf(ORT), titel, auftrag, tipps: [t1, t2, t3], erklaerung, … };
 *   }
 *   export const JG9_1_EINTRAEGE: readonly Katalogeintrag[] = [
 *     eintrag(ORT, { id: "jg9-hardware-beispiel", format: "S", titel: "…", generator: meinGenerator }),
 *   ];
 * Die Reihenfolge der Einträge in der Liste ist die Reihenfolge im Unterkapitel: Erarbeitung zuerst, geführt vor frei.
 */
import type { Aufgabe, Format } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { ortVon } from "../gliederung";

/** `station` und `kompetenz` für Aufgabe und Katalogeintrag: Kapiteltitel und die id des Unterkapitels */
export function kopf(ort: string): { station: string; kompetenz: string } {
  const o = ortVon(ort);
  if (!o) throw new Error(`Unbekanntes Unterkapitel: ${ort} (siehe gliederung.ts)`);
  return { station: o.kapitel.titel, kompetenz: ort };
}

/** Ein Katalogeintrag für ein Unterkapitel der Gliederung */
export function eintrag(ort: string, e: { id: string; format: Format; titel: string; generator: (seed: number) => Aufgabe; reihenfolge?: number }): Katalogeintrag {
  return { ...e, ...kopf(ort), ort };
}
