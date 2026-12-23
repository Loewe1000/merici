import { createContext } from "react";

/** Gerade gemessener Abstand bei den nächsten Nachbarn: Testobjekt i und Trainingszeile j. */
export interface Mess {
  i: number;
  j: number;
}

/** Wechselt viele Male je Sekunde. Als Kontext zeichnen sich nur Messlinie und Zeiger neu, nicht Blatt und Tabelle. */
export const MessContext = createContext<Mess | null>(null);
