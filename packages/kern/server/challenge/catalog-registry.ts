// Katalog je Datenbank, damit Stellen ohne Katalog (Anmeldung, Klasse verlassen) Challenges festschreiben können (leave.ts).
// Die Routen von Challenges und Klasse gegen Klasse tragen ihn beim Aufbau der App ein.
import type { BlockCatalog } from "@app/server/blocks.ts";

const catalogs = new WeakMap<object, BlockCatalog>();

export const registerCatalog = (db: object, catalog: BlockCatalog): void => { catalogs.set(db, catalog); };
export const catalogOf = (db: object): BlockCatalog | undefined => catalogs.get(db);
