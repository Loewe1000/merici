/**
 * Hilfen für die Kapiteldateien: Station und Kompetenz einer Übung aus ihrem Unterkapitel (`ort`) und der Katalogeintrag.
 *
 * Eine Übung anlegen:
 *   const ORT = "jg5-2-2";
 *   export function meinGenerator(seed: number, stufe: Level): AufgabeS {
 *     const z = zufall(seed);
 *     return { id: "mu5-beispiel", seed, format: "S", ...kopf(ORT), titel, auftrag, tipps: [t1, t2, t3], erklaerung, … };
 *   }
 *   eintrag(ORT, { id: "mu5-beispiel", format: "S", titel: "…", beschreibung: "…", stufen: { 1: "…" }, generator: meinGenerator })
 * Übungs-ids beginnen mit „mu5-“ (Jahrgang), haben mindestens einen Bindestrich und stehen als Literal in der Kapiteldatei
 * (der Selbsttest ordnet Dateien so den Übungen zu).
 */
import type { Level } from "../../types";
import type { Aufgabe, Format, Option } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { ortVon } from "../gliederung";
import type { Zufall } from "../zufall";

/** `station` und `kompetenz` für Aufgabe und Katalogeintrag: Kapiteltitel und die id des Unterkapitels */
export function kopf(ort: string): { station: string; kompetenz: string } {
  const o = ortVon(ort);
  if (!o) throw new Error(`Unbekanntes Unterkapitel: ${ort} (siehe gliederung.ts)`);
  return { station: o.kapitel.titel, kompetenz: ort };
}

export function eintrag(
  ort: string,
  e: { id: string; format: Format; titel: string; beschreibung: string; stufen: Partial<Record<Level, string>>; generator: (seed: number, stufe: Level) => Aufgabe },
): Katalogeintrag {
  return { ...e, ...kopf(ort), ort };
}

/**
 * Optionen mischen und durchnummerieren: die richtige Option plus falsche (mit Hinweis). Liefert Optionen mit ids
 * „o0“, „o1“ … und die id der richtigen.
 */
export function mischeOptionen(z: Zufall, richtig: Omit<Option, "id">, falsche: readonly Omit<Option, "id">[]): { optionen: Option[]; richtig: string } {
  const alle = z.mischen([{ ...richtig, istRichtig: true }, ...falsche.map((f) => ({ ...f, istRichtig: false }))]);
  const optionen = alle.map(({ istRichtig: _r, ...o }, i) => ({ id: `o${i}`, ...o }));
  return { optionen, richtig: `o${alle.findIndex((o) => o.istRichtig)}` };
}

/**
 * Orientierung auf der Klaviatur: die erste Taste links bekommt ihren Namen. Ist sie die gesuchte, steht der Name auf dem
 * nächsten c darüber (sonst wäre die Lösung abzulesen).
 */
export function orientierung(von: number, bis: number, gesucht: readonly number[]): number[] {
  const kandidaten = [von, ...Array.from({ length: Math.max(0, bis - von) }, (_, i) => von + 1 + i).filter((m) => m % 12 === 0)];
  const taste = kandidaten.find((m) => !gesucht.includes(m));
  return taste === undefined ? [] : [taste];
}
