// Rückschau in Kindersprache: In „Stärken und Fehler“ schaut das Kind seine eigenen Aufgaben an. Die Rückschau der Übungsart
// (StepReview) lässt dann die Angaben für die Lehrkraft weg (Uhrzeit der Prüfung, „Zählt als Fehlversuch“, geöffnete Tipps)
// und nennt die Reiter „Versuch 1“, „Versuch 2“, „Lösung“.
import { createContext, useContext } from "react";

export const KidReviewContext = createContext(false);
export const useKidReview = () => useContext(KidReviewContext);
