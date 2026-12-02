// Entwürfe der Verwaltung laden (nur für Admins und Lehrkräfte mit Recht „Aufgaben prüfen“): Liste mit Prüfstand, und
// Veröffentlichen/Zurückziehen (Admins). Nach einer Änderung wird auch der Browser-Zustand der Veröffentlichten aktualisiert,
// damit Kapitel und Übungen sofort erscheinen bzw. verschwinden.
import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@app/src/api";
import { setPublishedList } from "../content/entwurf";
import type { EntwurfKind, EntwurfListe } from "../shared/entwurf";

export function useEntwurfListe(enabled: boolean) {
  const [liste, setListe] = useState<EntwurfListe | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!enabled) { setListe(null); return; }
    let live = true;
    api.contentDrafts().then((result) => { if (live) { setListe(result); setError(null); } }).catch((err) => { if (live) setError(errorMessage(err)); });
    return () => { live = false; };
  }, [enabled, tick]);

  const change = useCallback(async (kind: EntwurfKind, id: string, publish: boolean): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      const result = await (publish ? api.publishContent({ kind, id }) : api.unpublishContent({ kind, id }));
      setPublishedList(result.published);
      setTick((n) => n + 1);
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    } finally { setBusy(false); }
  }, []);

  return { liste, error, busy, change, reload: () => setTick((n) => n + 1) };
}
