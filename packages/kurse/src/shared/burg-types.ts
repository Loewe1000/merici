import type { BurgBereichId } from "../burg/ids.ts";
import type { BurgPlan, BurgThema, BurgWahl } from "../burg/stand.ts";

/** Stand eines Bereichs auf der Levelseite (GET /api/burg) */
export interface BurgBereichStand { geloest: number; von: number; geschafft: boolean; /** Name der Aufgabe, die dran ist */ dran: string | null; minuten: number; zuletzt: string | null }
export interface BurgUebersicht {
  /** Ordner des Spiels unter der Adresse der App, z. B. „burg/1a2b3c4d5e/“ */
  ordner: string;
  /** nur Bereiche, die das Konto öffnen darf */
  staende: Partial<Record<BurgBereichId, BurgBereichStand>>;
  /** dieselben Bereiche: Minuten, Fundstücke und Themen mit der Auswahl, die für das Konto gilt */
  plaene: Partial<Record<BurgBereichId, Pick<BurgPlan, "neu" | "ueben" | "fundstuecke" | "themen">>>;
  /** nur Lehrkraft: Bereiche, die in keiner ihrer Klassen dabei sind */
  abgewaehlt: BurgBereichId[];
}
/** Klasse (GET /api/burg/klasse/:id): ein Kind; Bereiche ohne Spielstand fehlen */
export interface BurgKind { id: string; name: string; bereiche: Partial<Record<BurgBereichId, BurgBereichStand>> }
/** Bereiche und Themen einer Klasse (GET und PUT /api/burg/klasse/:id/themen); PUT schickt nur wahl */
export interface BurgThemenwahl {
  bereiche: { id: BurgBereichId; titel: string; /** Minuten für die Wege */ fest: number; themen: BurgThema[] }[];
  wahl: BurgWahl;
  /** Vorgabe: Themen, mit denen ein abgewählter Bereich wieder dazukommt */
  vorgabe: BurgWahl;
}
