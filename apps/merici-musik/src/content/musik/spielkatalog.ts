// Zuordnung der Spiele zu den Kapiteln: der Abschnitt „Knobeln und Spielen“ am Ende eines Kapitels.
// Die Spiele selbst (Regeln, Angaben) stehen in src/spiele/ und melden sich mit registriereSpiele an; hier steht nur, in welchem
// Kapitel welche Spiel-Übung (Block-ID) hängt. Der Abschnitt gehört zu keinem Unterkapitel der Gliederung (gliederung.ts) und
// hat keine Nummer: Id `<kapitelid>-knobeln`, `knobeln: true`. Er erscheint erst, wenn das Kapitel selbst da ist
// (Kapitel mit Übungen), und erbt den Entwurf-Stand des Kapitels.
import { SOLO_SPIELE, spielZuBlock } from "@schule/kern/src/spiele";
import "../../spiele";
import type { BlockInfo, Level, Section } from "../types";

export interface SpielAbschnitt {
  /** Kapitel-Id aus gliederung.ts, z. B. "jg5-2" */
  kapitel: string;
  /** Block-IDs der Spiele (Anmeldung in src/spiele/index.ts), in der Reihenfolge der Anzeige */
  bloecke: readonly string[];
}

/** Welche Spiele in welchem Kapitel hängen (noch keine) */
export const SPIEL_ABSCHNITTE: readonly SpielAbschnitt[] = [
  { kapitel: "jg6-3", bloecke: ["spiel-intervall-sprungturm"] },
  { kapitel: "jg5-3", bloecke: ["spiel-konzert-regie"] },
  { kapitel: "jg6-2", bloecke: ["spiel-tonleiter-treppe"] },
  { kapitel: "jg5-2", bloecke: ["spiel-notenfang"] },
  { kapitel: "jg7-3", bloecke: ["spiel-akkord-schleuse"] },
  { kapitel: "jg5-1", bloecke: ["spiel-taktbahnhof"] },
  { kapitel: "jg6-5", bloecke: ["spiel-taktbahnhof-6"] },
];

export const SPIEL_ABSCHNITT_TITEL = "Knobeln und Spielen";
export const spielAbschnittId = (kapitelId: string): string => `${kapitelId}-knobeln`;

/** Katalogeintrag einer Spiel-Übung aus den Angaben des angemeldeten Einzelspiels (null: nicht angemeldet) */
export function spielBlockInfo(blockId: string): BlockInfo | null {
  const spielId = spielZuBlock(blockId);
  const info = spielId ? SOLO_SPIELE[spielId] : undefined;
  if (!info) return null;
  const levels: Partial<Record<Level, string>> = { 1: info.stufen[1], 2: info.stufen[2], 3: info.stufen[3] };
  return { id: blockId, title: `Spiel: ${info.titel}`, description: info.kurz, levels };
}

/** Der Abschnitt „Knobeln und Spielen“ eines Kapitels (null: keine angemeldeten Spiele dort) */
export function spielAbschnittFuer(kapitelId: string, liste: readonly SpielAbschnitt[] = SPIEL_ABSCHNITTE): Section | null {
  const blocks = liste
    .filter((eintrag) => eintrag.kapitel === kapitelId)
    .flatMap((eintrag) => eintrag.bloecke)
    .map(spielBlockInfo)
    .filter((info): info is BlockInfo => info !== null);
  if (blocks.length === 0) return null;
  return { id: spielAbschnittId(kapitelId), number: "", title: SPIEL_ABSCHNITT_TITEL, optional: true, knobeln: true, blocks };
}
