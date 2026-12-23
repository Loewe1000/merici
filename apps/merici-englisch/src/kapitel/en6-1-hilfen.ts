// Gemeinsame Hilfen der Unterkapitel von en6-1: Katalogeintrag, Kopf und Textbausteine.
import type { Aufgabe, Format } from "@app/src/content/sprache/aufgaben";
import type { Kopf } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { zufall, type Zufall } from "@app/src/content/sprache/zufall";
import type { Level } from "@app/src/content/types";

export const STATION = "Simple past";

export interface Texte {
  auftrag: string;
  tipps: readonly [string, string, string];
  erklaerung: string;
}

export interface Plan {
  id: string;
  format: Format;
  ort: string;
  titel: string;
  beschreibung: string;
  stufen: Partial<Record<Level, string>>;
  baue: (rng: Zufall, stufe: Level, kopf: (t: Texte) => Kopf) => Aufgabe;
}

export function eintrag(p: Plan): Katalogeintrag {
  return {
    id: p.id, format: p.format, ort: p.ort, kompetenz: p.ort, station: STATION,
    titel: p.titel, beschreibung: p.beschreibung, stufen: p.stufen,
    generator: (seed, stufe) =>
      p.baue(zufall(seed), stufe, (t) => ({ id: p.id, seed, station: STATION, kompetenz: p.ort, titel: p.titel, ...t })),
  };
}

/** Hebt im Satz die erste der Formen fett hervor (ganzes Wort); fehlt jede, ist der Datensatz falsch. */
export function fett(satz: string, ...formen: string[]): string {
  const muster = new RegExp(`\\b(${formen.join("|")})\\b`);
  if (!muster.test(satz)) throw new Error(`fett: kein Verb in „${satz}“`);
  return satz.replace(muster, "**$1**");
}

export const gross = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export interface Fehler {
  fehlercode: string;
  hinweis: string;
}

export const fehler = (fehlercode: string, hinweis: string): Fehler => ({ fehlercode, hinweis });

/** Liste falscher Eingaben ohne Doppelte und ohne richtige Schreibweisen */
export function falscheWoerter(richtig: readonly string[], liste: readonly (readonly [string, Fehler])[]) {
  const gesehen = new Set(richtig.map((r) => r.toLowerCase()));
  return liste.flatMap(([eingabe, f]) => {
    const k = eingabe.toLowerCase();
    if (gesehen.has(k)) return [];
    gesehen.add(k);
    return [{ eingabe, ...f }];
  });
}
