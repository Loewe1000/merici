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

export function useKurse(): KurseZustand {
  const version = useSyncExternalStore(abonniereKurse, kursVersion, kursVersion);
  useEffect(() => { void ladeKurse(); }, []);
  const status = kursStatus();
  return { laedt: status === "neu" || status === "laedt", zugang: status === "server" ? kursZugang() : null, version };
}
