// Titel zurückgezogener Übungen („… (zurückgezogen)“), damit Serien-/Plan-Editor und Verteilen statt der ID den Titel zeigen.
// Nur Lehrkräfte laden sie (GET /api/withdrawn-blocks); Fehler bleiben still, dann steht die ID.
import { useSyncExternalStore } from "react";
import { api } from "../api";

let withdrawn = new Map<string, string>();
let version = 0;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const getVersion = () => version;

/** Titel einer zurückgezogenen Übung („… (zurückgezogen)“), falls geladen */
export const withdrawnTitle = (id: string): string | undefined => withdrawn.get(id);
/** Seite abonnieren, damit sie neu rendert, sobald die Titel da sind */
export function useWithdrawnTitles(): number {
  return useSyncExternalStore(subscribe, getVersion, getVersion);
}
/** Zurückgezogene Übungen für die Titel in den Editoren laden */
export async function loadWithdrawnTitles(): Promise<void> {
  try {
    const list = await api.withdrawnBlocks();
    const next = new Map(list.map((item) => [item.id, item.title]));
    if (next.size === withdrawn.size && [...next].every(([id, title]) => withdrawn.get(id) === title)) return;
    withdrawn = next;
    version++;
    for (const listener of [...listeners]) listener();
  } catch { /* dann bleibt die ID stehen */ }
}
