// Gemeinsame Bausteine der Übungen von Kapitel fr6-1.
import type { AufgabeC, AufgabeS, AufgabeW, FalschWort, Format, Schritt } from "@app/src/content/sprache/aufgaben";
import type { Kopf } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";

export const STATION = "Artikel, être und Verben auf -er";

export type Stufe = 1 | 2 | 3;

/** Katalogeintrag mit gleichem Ort und gleicher Kompetenz */
export function eintrag(
  e: { id: string; format: Format; ort: string; titel: string; beschreibung: string; stufen: Partial<Record<Stufe, string>> },
  generator: (seed: number, stufe: Stufe) => ReturnType<Katalogeintrag["generator"]>,
): Katalogeintrag {
  return { ...e, station: STATION, kompetenz: e.ort, generator: (seed, stufe) => generator(seed, stufe as Stufe) };
}

/** Kopf der Aufgabe aus Eintragsangaben und den Texten dieser Aufgabe */
export function kopf(
  id: string, ort: string, titel: string, seed: number,
  texte: Pick<Kopf, "auftrag" | "tipps" | "erklaerung">,
): Kopf {
  return { id, seed, station: STATION, kompetenz: ort, titel, ...texte };
}

/** Wandelt eine Aufgabe in einen Schritt einer Kette um (ohne Kennung, Seed und Kapitel) */
export function alsSchritt(a: AufgabeS | AufgabeW): Schritt {
  const { id: _id, seed: _seed, station: _station, kompetenz: _kompetenz, ...rest } = a;
  return rest as Schritt;
}

export type KettenSchritte = AufgabeC["schritte"];

/** Gezielte Eingaben ohne Doppelte und ohne die richtigen Lösungen */
export function fehleingaben(loesungen: readonly string[], liste: readonly (readonly [string, string, string])[]): FalschWort[] {
  const norm = (s: string) => s.normalize("NFC").replace(/’/g, "'").toLocaleLowerCase("fr").trim();
  const gesehen = new Set(loesungen.map(norm));
  const out: FalschWort[] = [];
  for (const [eingabe, fehlercode, hinweis] of liste) {
    if (!eingabe.trim() || gesehen.has(norm(eingabe))) continue;
    gesehen.add(norm(eingabe));
    out.push({ eingabe, fehlercode, hinweis });
  }
  return out;
}

export const beginntMitVokal = (wort: string): boolean => /^[aeiouàâéèêëîïôûœh]/i.test(wort);
