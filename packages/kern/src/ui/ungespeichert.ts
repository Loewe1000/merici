// Texte, die es nur auf der offenen Seite gibt: Die Frage „Bist du noch da?“ nennt sie, und vor dem Abmelden von Hand fragt die Seite nach, auch wenn das in
// einem anderen Tab oder Fach geschieht (leerlauf-kern.mjs). Gesichert wird nichts: Auf geteilten Geräten soll kein Text liegen bleiben.
import { useEffect } from "react";
import { meldeUngespeichert } from "../leerlauf/leerlauf-kern.mjs";

/** `satz` ohne Anrede und ohne Inhalt des Textes: Er steht bei Kindern und Lehrkräften und auch in anderen Tabs */
export function useUngespeichert(aktiv: boolean, satz = "Ein Text in einem offenen Formular ist noch nicht gesendet oder gespeichert und geht verloren.") {
  useEffect(() => (aktiv ? meldeUngespeichert(satz) : undefined), [aktiv, satz]);
}
