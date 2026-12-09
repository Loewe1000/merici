// Benutzer-ID für die Spiele: kommt aus src/api.ts (currentRequestUser) und wechselt mit der Person am Gerät. Abzeichen und
// Sammlung hängen an dieser ID; wechselt das Kind (oder wird es abgemeldet), liest die Oberfläche neu.
import { useSyncExternalStore } from "react";
import { currentRequestUser, onRequestUserChange } from "../../api";

/** angemeldete Person (null: niemand angemeldet); aktualisiert sich beim Nutzerwechsel */
export function useBenutzerId(): string | null {
  return useSyncExternalStore(onRequestUserChange, currentRequestUser, () => null);
}
