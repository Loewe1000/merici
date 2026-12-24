// Zu welcher Übung die gerade gezeigte Aufgabe gehört. Gesetzt von jeder Ansicht, die Aufgabeninhalt zeigt (Player, Vorschau,
// Rückschau, Beispiel); Darstellungen eines Fachs lesen daraus z. B. den Jahrgang. null = unbekannt.
// Bewusst ein eigenes Modul ohne Abhängigkeiten (wie gapContext.ts).
import { createContext } from "react";

export const AufgabeBlockContext = createContext<string | null>(null);
