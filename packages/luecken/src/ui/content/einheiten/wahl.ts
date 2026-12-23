// TEST: welche Eingabe gerade ausprobiert wird. Gemerkt im Browser; die Vergleichsseite gibt sie per Kontext vor.
// Ohne CSS und ohne Varianten-Code, darf deshalb fest importiert werden. Außerhalb des Entwicklungsmodus bleibt es „heute“.
import { createContext, useContext, useSyncExternalStore } from "react";
import type { EinheitenArt } from "./typen";

// im Produktivbau fällt so alles bis auf „heute“ weg
const DEV = typeof import.meta.env !== "undefined" && import.meta.env.DEV;
const KEY = "luecken-einheiten-test";
export const ARTEN: readonly EinheitenArt[] = ["heute", "A", "B", "C", "D"];
const horcher = new Set<() => void>();

/** die gemerkte Wahl außerhalb von React (nur im Entwicklungsmodus fragen) */
export function lesen(): EinheitenArt {
  if (!DEV) return "heute";
  try {
    const v = globalThis.localStorage?.getItem(KEY) as EinheitenArt | null;
    return v && ARTEN.includes(v) ? v : "heute";
  } catch { return "heute"; }
}

export function setzeEinheitenWahl(art: EinheitenArt) {
  try { globalThis.localStorage?.setItem(KEY, art); } catch { /* ohne Speicher: bleibt „heute“ */ }
  horcher.forEach((f) => f());
}

/** feste Vorgabe (Vergleichsseite), sonst null */
export const EinheitenWahlContext = createContext<EinheitenArt | null>(null);

export function useEinheitenWahl(dev: boolean): EinheitenArt {
  const fest = useContext(EinheitenWahlContext);
  const gemerkt = useSyncExternalStore(
    (f) => { horcher.add(f); return () => { horcher.delete(f); }; },
    () => (dev ? lesen() : "heute"),
    () => "heute" as const,
  );
  return dev ? fest ?? gemerkt : "heute";
}
