// Änderungen an Meldungen: Ereignis für Kopfzeile/Menü und Zähler neuer Rückmeldungen (nur Admins).
import { useCallback, useEffect, useState } from "react";
import { api } from "@app/src/api";
import { profil } from "../../shared/profil";

/** Andere Teile (Kopfzeile mit Zähler) über Änderungen informieren */
export const REPORTS_CHANGED = `${profil.storage.dash}-reports-changed`;
export const notifyChanged = () => window.dispatchEvent(new Event(REPORTS_CHANGED));

/** Anzahl neuer Rückmeldungen für den Navigationspunkt (nur Admins; lädt bei Routenwechsel und Änderungen neu) */
export function useNewReportCount(enabled: boolean, routeKey: string): number | null {
  const [count, setCount] = useState<number | null>(null);
  const load = useCallback(() => {
    if (!enabled) return;
    api.reportCount().then((result) => setCount(result.newCount + result.newSuggestions + result.newFeedback)).catch(() => { /* Zähler ist nur ein Extra */ });
  }, [enabled]);
  useEffect(() => { load(); }, [load, routeKey]);
  useEffect(() => {
    window.addEventListener(REPORTS_CHANGED, load);
    return () => window.removeEventListener(REPORTS_CHANGED, load);
  }, [load]);
  return enabled ? count : null;
}
