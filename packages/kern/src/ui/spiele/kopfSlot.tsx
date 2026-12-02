// Platz rechts in der Kopfzeile eines laufenden Spiels (SoloBereich, Zugspiele): Spiele stellen dort ihre Kennzahlen hinein
// (z. B. „Runde 3/5“ und Herzen aus RundenKopf), statt eine eigene Kopfzeile zu rendern. Ohne Rahmen (Vorschau, Tests) erscheint
// der Inhalt an Ort und Stelle.
import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

export const SpielKopfSlot = createContext<HTMLElement | null>(null);

export function ImSpielKopf({ children }: { children: ReactNode }) {
  const slot = useContext(SpielKopfSlot);
  return slot ? createPortal(children, slot) : <>{children}</>;
}
