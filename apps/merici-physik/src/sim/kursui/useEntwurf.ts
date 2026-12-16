// Begonnenes Level im Konto sichern (Abmelden nach Inaktivität): bei jedem Sichern der Seite (leerlauf-kern.mjs) und beim Verlassen des Levels. Lässt es sich
// nicht sichern, nennen „Bist du noch da?“ und die Rückfrage vor dem Abmelden das Level.
import { useEffect, useRef } from "react";
import { beiSichern, meldeUngespeichert } from "@schule/kern/src/leerlauf/leerlauf-kern.mjs";
import { entwurfSicherung } from "./serverSpeicher";

const LEVEL_OFFEN = "Ein begonnenes Level in einem Kurs ist noch nicht gespeichert und geht verloren.";

/** `stand` liefert die Eingaben oder null, wenn nichts begonnen ist (dann verschwindet ein alter Entwurf) */
export function useEntwurf(levelId: string, stand: () => object | null): void {
  const aktuell = useRef(stand);
  aktuell.current = stand;
  useEffect(() => {
    const sicherung = entwurfSicherung(levelId);
    const sichere = () => sicherung.sichere(aktuell.current());
    const abbestellen = beiSichern(sichere);
    const vergessen = meldeUngespeichert(() => (sicherung.offen(aktuell.current()) ? LEVEL_OFFEN : null));
    return () => { abbestellen(); vergessen(); void sichere(); };
  }, [levelId]);
}
