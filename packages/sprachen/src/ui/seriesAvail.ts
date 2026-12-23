// Aufgabenserien, deren Übungen alle zurückgezogen sind: die Kinder sehen sie nicht als offene Hausaufgabe bzw. zum Üben.
// Die Startseite kennt von einer Serie nur den Titel; ihre Übungen holen wir einmal (je Serie) nach und merken sie uns.
import { useEffect, useState } from "react";
import { getBlockDef } from "../content";
import { api } from "../api";

const itemsOf = new Map<string, string[] | null>();
/** alle eingehängten Nutzer: eine Antwort weckt jede Instanz (nicht nur die, die gefragt hat – die kann schon abgebaut sein) */
const listeners = new Set<() => void>();
const notify = () => { for (const listener of listeners) listener(); };

/** Welche der Serien (IDs) gerade nicht spielbar sind, weil keine ihrer Übungen mehr da ist. Solange etwas aussteht: leer. */
export function useUnavailableSeries(ids: readonly string[]): Set<string> {
  const [, setLoaded] = useState(0);
  useEffect(() => {
    const listener = () => setLoaded((n) => n + 1);
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, []);
  const key = [...new Set(ids)].sort().join(",");
  useEffect(() => {
    for (const id of key ? key.split(",") : []) {
      if (itemsOf.has(id)) continue;
      itemsOf.set(id, null);
      api.worksheet(id)
        .then((sheet) => {
          // Kinder bekommen zurückgezogene Aufgaben nicht mehr (nur ihre Anzahl): leer + withdrawn > 0 = nichts mehr zu üben
          itemsOf.set(id, sheet.items.length === 0 && (sheet.withdrawn ?? 0) > 0 ? ["\u0000zurückgezogen"] : sheet.items.map((item) => item.blockId));
          notify();
        })
        .catch(() => { itemsOf.delete(id); notify(); });
    }
  }, [key]);
  const gone = new Set<string>();
  for (const id of ids) {
    const blocks = itemsOf.get(id);
    if (blocks && blocks.length > 0 && !blocks.some((blockId) => !!getBlockDef(blockId))) gone.add(id);
  }
  return gone;
}
