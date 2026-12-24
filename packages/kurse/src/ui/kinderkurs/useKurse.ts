import { useEffect, useSyncExternalStore } from "react";
import type { KursStand, KursZugang } from "./kurs";
import { abonniereKurse, kursStand, kursStatus, kursVersion, kursZugang, ladeKurse } from "./speicher";

export interface KurseZustand {
  laedt: boolean;
  /** Freigaben; null = keine (Gast oder Server nicht erreichbar): alles offen */
  zugang: KursZugang | null;
  stand: KursStand;
}

export function useKurse(): KurseZustand {
  useSyncExternalStore(abonniereKurse, kursVersion, kursVersion);
  const status = kursStatus();
  useEffect(() => { if (status === "neu") void ladeKurse(); }, [status]);
  return { laedt: status === "neu" || status === "laedt", zugang: kursZugang(), stand: kursStand() };
}
