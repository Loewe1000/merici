import type { Buehne } from "./buehne";

/** wird mit jedem neuen daten-Wert aufgerufen (vorher: undefined beim ersten Aufruf nach dem Aufbau) */
export type SzeneUpdate<D> = (daten: D, vorher: D | undefined) => void;
/** Standard-Export einer Szenen-Datei: baut die Bühne auf und liefert die Aktualisierung */
export type SzeneAufbau<D> = (b: Buehne) => SzeneUpdate<D> | void;
