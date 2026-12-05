// Verwaltung › Version: Antwort von GET /api/admin/version (packages/kern/server/version-routes.ts)

/** Ein stabiler Stand (GitHub-Release „stabil-<Datum>“) */
export interface StabilVersion {
  tag: string;
  /** Commit, 7 Zeichen */
  rev: string;
  commitAt: string | null;
  /** Zeitpunkt der Freigabe */
  datum: string | null;
  url: string | null;
  aenderungen: string[];
}

/** letzter Lauf des Aktualisierers (apps/merici-alle/aktualisierer), aus data/aktualisierer/status.json */
export interface AktualisiererStand {
  zeit: string | null;
  ergebnis: "aktuell" | "aktualisiert" | "zurueckgesetzt" | "uebersprungen" | "fehler" | "aus" | "bereit";
  meldung: string;
  vorher: string;
  nachher: string;
  /** z. B. „Sonntag 03:00“, leer wenn aus */
  naechster: string;
}

export interface VersionsStand {
  eigen: { rev: string; commitAt: string | null; deployedAt: string | null; quelle: "image" | "andere" };
  /** aktuell: nichts Neueres; neuer: es gibt neuere stabile Stände; unbekannt: kein Vergleich möglich; aus: UPDATE_HINWEIS=false */
  stand: "aktuell" | "neuer" | "unbekannt" | "aus";
  neueste: StabilVersion | null;
  /** so viele stabile Stände sind neuer als der eigene */
  neuer: number;
  /** Änderungen dieser neueren Stände (zusammengefasst, gekürzt) */
  aenderungen: string[];
  aktualisierer: AktualisiererStand | null;
  /** wann zuletzt bei GitHub nachgefragt wurde, und ob das schiefging */
  geprueft: string | null;
  fehler: string | null;
}
