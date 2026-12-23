/** Was eine Sprach-App an Inhalt mitbringt (apps/merici-<fach>/src/kapitel/index.ts) */
import type { Sprache } from "./aufgaben";
import type { GliederungBuch, GliederungKapitel } from "./gliederung";
import type { Katalogeintrag } from "./katalog";

export interface FachInhalt {
  /** Sprache der Antworten */
  sprache: Sprache;
  gliederung: readonly GliederungBuch[];
  eintraege: readonly Katalogeintrag[];
  /** Fehlercode → Stichwort (1 bis 5 Wörter) für „Häufige Fehler“ */
  tags: Readonly<Record<string, string>>;
  /** Kapitel im Entwurf (ids) */
  entwurfKapitel: readonly string[];
  /** Abschnitte im Entwurf („<Kapitel-id> <Nummer>“) eines schon veröffentlichten Kapitels */
  entwurfAbschnitte?: readonly string[];
}

/** Kapitel mit fortlaufend nummerierten Unterkapiteln (ids „<Kapitel-id>-1“, „-2“, …) */
export function kapitel(id: string, nummer: string, titel: string, unterkapitel: readonly string[]): GliederungKapitel {
  return { id, nummer, titel, unterkapitel: unterkapitel.map((t, i) => ({ id: `${id}-${i + 1}`, nummer: `${nummer}.${i + 1}`, titel: t })) };
}
