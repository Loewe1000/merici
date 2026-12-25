// Alle Lernspiele. Ein Spiel hängt im Katalog als Übung mit eigener ID (z. B. „spiel-rat-nim“) im Abschnitt
// „Knobeln und Spielen“; SPIEL_BLOECKE ordnet die Übung dem Spiel zu (BlockPage zeigt dann das Spiel statt der Stufenwahl).
// Zwei Arten:
//   Zugspiele (SpielDef): gegen die App oder zu zweit an zwei Tablets; der Server prüft jeden Zug (SPIELE).
//   Einzelspiele (SoloSpielInfo): allein, drei Stufen, Sterne = höchste geschaffte Stufe; Regeln laufen nur im Browser.
// Apps melden eigene Spiele mit registriereSpiele an (Mathe: apps/merici-mathe/src/spiele/index.ts). Die Anmeldung ist rein
// rechnerisch (ohne React), damit Browser und Server dieselbe Liste kennen; die Bretter meldet die App getrennt in der
// Oberfläche an (src/ui/spiele/registry.ts).
import { nim } from "./nim";
import { schiffe } from "./schiffe";
import type { SoloSpielInfo, SpielDef } from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const SPIELE: Record<string, SpielDef<any, any>> = { [nim.id]: nim, [schiffe.id]: schiffe };

/** Einzelspiele (allein, drei Stufen) */
export const SOLO_SPIELE: Record<string, SoloSpielInfo> = {};

/** Übung im Katalog → Spiel */
export const SPIEL_BLOECKE: Record<string, string> = {
  "spiel-rat-nim": nim.id,
  "spiel-rat-schiffe": schiffe.id,
};

export interface SpielAnmeldung {
  /** Übungs-ID im Katalog */
  block: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  zug?: SpielDef<any, any>;
  solo?: SoloSpielInfo;
}

/**
 * Spiele einer App anmelden (mehrfacher Aufruf mit denselben Spielen ist unschädlich). Ohne `block` steht das Spiel nicht im
 * Katalog, sondern die App öffnet es an anderer Stelle (z. B. in einem Kurs).
 */
export function registriereSpiele(liste: readonly (Omit<SpielAnmeldung, "block"> & { block?: string })[]): void {
  for (const a of liste) {
    const id = a.zug?.id ?? a.solo?.id;
    if (!id) continue;
    if (a.zug) SPIELE[id] = a.zug;
    if (a.solo) SOLO_SPIELE[id] = a.solo;
    if (a.block) SPIEL_BLOECKE[a.block] = id;
  }
}

export const spielZuBlock = (blockId: string) => SPIEL_BLOECKE[blockId] ?? null;
export const istSoloSpiel = (spiel: string) => spiel in SOLO_SPIELE;
/** Varianten-IDs, unter denen Ergebnisse gespeichert werden (Einzelspiel: eine Variante „stufen“) */
export const SOLO_VARIANTE = "stufen";
export const spielBekannt = (spiel: string) => spiel in SPIELE || spiel in SOLO_SPIELE;
export function variantenVon(spiel: string): string[] {
  if (SPIELE[spiel]) return SPIELE[spiel].varianten.map((v: { id: string }) => v.id);
  if (SOLO_SPIELE[spiel]) return [SOLO_VARIANTE];
  return [];
}

export type { SpielDef, Sitz, GegnerStufe, Variante, SoloSpielInfo } from "./types";
