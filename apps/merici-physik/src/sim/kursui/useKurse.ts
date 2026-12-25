// React-Anbindung: lädt Stand und Freigaben (einmal je Person) und meldet Änderungen.
import { useEffect, useSyncExternalStore } from "react";
import type { KursZugang } from "./api";
import { ladeKurse } from "./speicher";
import { abonniereKurse, kursStatus, kursVersion, kursZugang } from "./serverSpeicher";

export interface KurseZustand {
  /** Antwort vom Server steht noch aus */
  laedt: boolean;
  /** Freigaben; null = keine (Gast oder Fehler: alles offen, lokaler Speicher) */
  zugang: KursZugang | null;
  /** zählt bei jeder Änderung des Stands hoch (Abhängigkeit für useMemo) */
  version: number;
}

/** `aktiv` aus: nichts laden (Seiten, die den Stand nur manchmal brauchen) */
export function useKurse(aktiv = true): KurseZustand {
  const version = useSyncExternalStore(abonniereKurse, kursVersion, kursVersion);
  useEffect(() => { if (aktiv) void ladeKurse(); }, [aktiv]);
  const status = kursStatus();
  return { laedt: status === "neu" || status === "laedt", zugang: status === "server" ? kursZugang() : null, version };
}
