import { useEffect, useSyncExternalStore } from "react";
import type { KursStand, KursZugang } from "./kurs";
import { abonniereKurse, kursStand, kursStatus, kursVersion, kursZugang, ladeKurse } from "./speicher";

export interface KurseZustand {
  laedt: boolean;
  /** Freigaben; null = keine (Gast oder Server nicht erreichbar): alles offen */
  zugang: KursZugang | null;
  stand: KursStand;
}

/** `aktiv` aus: nichts laden (Seiten, die den Stand nur manchmal brauchen) */
export function useKurse(aktiv = true): KurseZustand {
  useSyncExternalStore(abonniereKurse, kursVersion, kursVersion);
  const status = kursStatus();
  useEffect(() => { if (aktiv && status === "neu") void ladeKurse(); }, [aktiv, status]);
  return { laedt: status === "neu" || status === "laedt", zugang: kursZugang(), stand: kursStand() };
}
