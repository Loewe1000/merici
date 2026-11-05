// Alle Lernspiele. Ein Spiel hängt im Katalog als Übung mit eigener ID (z. B. „spiel-rat-nim“) im Abschnitt
// „Knobeln und Spielen“; SPIEL_BLOECKE ordnet die Übung dem Spiel zu (BlockPage zeigt dann das Spiel statt der Stufenwahl).
import { nim } from "./nim";
import { schiffe } from "./schiffe";
import type { SpielDef } from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const SPIELE: Record<string, SpielDef<any, any>> = { [nim.id]: nim, [schiffe.id]: schiffe };

/** Übung im Katalog → Spiel */
export const SPIEL_BLOECKE: Record<string, string> = {
  "spiel-rat-nim": nim.id,
  "spiel-rat-schiffe": schiffe.id,
};

export const spielZuBlock = (blockId: string) => SPIEL_BLOECKE[blockId] ?? null;

export type { SpielDef, Sitz, GegnerStufe, Variante } from "./types";
