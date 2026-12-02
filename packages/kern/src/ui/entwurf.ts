// Seiten abonnieren den Entwurfs-Zustand (content/entwurf.ts): neu zeichnen, sobald die Liste der Veröffentlichten kommt
// oder sich die Berechtigung ändert (Anmelden, Abmelden, Rechte).
import { useSyncExternalStore } from "react";
import { entwurfVersion, subscribeEntwurf } from "../content/entwurf";

export function useEntwurfVersion(): number {
  return useSyncExternalStore(subscribeEntwurf, entwurfVersion, entwurfVersion);
}
