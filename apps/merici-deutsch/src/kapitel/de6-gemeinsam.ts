/** Gemeinsames der Unterkapitel von de6-1: Stationstitel und Kopf einer Aufgabe. */
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import type { Schritt } from "@app/src/content/sprache/aufgaben";
import type { Kopf } from "@app/src/content/sprache/bau";
import type { Level } from "@app/src/content/types";

export const STATION = "Wortarten, Zeitformen und Satzglieder";

export type Texte = Pick<Kopf, "titel" | "auftrag" | "tipps" | "erklaerung" | "info">;

export function kopfVon(id: string, ort: string, seed: number, t: Texte): Kopf {
  return { id, seed, station: STATION, kompetenz: ort, ...t };
}

export function eintrag(
  id: string,
  format: Katalogeintrag["format"],
  ort: string,
  titel: string,
  beschreibung: string,
  stufen: Partial<Record<Level, string>>,
  generator: Katalogeintrag["generator"],
): Katalogeintrag {
  return { id, format, ort, station: STATION, kompetenz: ort, titel, beschreibung, stufen, generator };
}

/** Aufgabe als Schritt einer Kette (ohne die Angaben, die zur Kette gehören) */
export function schritt(a: Schritt & Partial<Pick<Kopf, "id" | "seed" | "station" | "kompetenz">>): Schritt {
  const { id: _id, seed: _seed, station: _station, kompetenz: _kompetenz, ...rest } = a;
  return rest as Schritt;
}

export const gross = (t: string): string => t.charAt(0).toLocaleUpperCase("de") + t.slice(1);
