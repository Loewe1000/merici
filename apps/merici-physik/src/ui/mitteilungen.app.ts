// Weiche des Kerns (packages/kern/src/ui/PraiseTeaser.tsx): Mitteilungen an Kinder auf der Startseite.
// Hier: „Deine Antwort … wurde nachgeprüft“ (KI-Freitext, server/ki/daten.ts, kid_notices). Fehler bleiben still, es ist nur ein Extra.
import { useCallback, useEffect, useState } from "react";
import { api } from "../api";

export interface Mitteilung { id: string; text: string }

export function useMitteilungen(): { items: Mitteilung[]; gesehen: (id: string) => void } {
  const [items, setItems] = useState<Mitteilung[]>([]);
  useEffect(() => {
    let alive = true;
    api.notices().then((list) => { if (alive) setItems(list.map(({ id, text }) => ({ id, text }))); }).catch(() => { /* nächstes Mal */ });
    return () => { alive = false; };
  }, []);
  const gesehen = useCallback((id: string) => {
    setItems((list) => list.filter((item) => item.id !== id));
    api.noticeSeen(id).catch(() => { /* bleibt dann beim nächsten Laden stehen */ });
  }, []);
  return { items, gesehen };
}
