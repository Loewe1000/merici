/** Treibgut in der Übersicht der Lehrkraft (GET /api/treibgut/klasse/:id): ein Kind */
export interface TreibgutKind {
  id: string;
  name: string;
  /** IDs der Ausbauten in der Reihenfolge des Kaufs (Texte: src/treibgut/baum.ts) */
  ausbauten: string[];
  /** Geschaffte Aufträge */
  auftraege: number;
  schiffe: number;
  programme: number;
  /** Tag des letzten Speicherns oder null = noch nicht gespielt */
  zuletzt: string | null;
}
