// Bühnen-Platz: Im Laborplatz zeigt die Bühne unten die Zeitsteuerung (wie bei einem Videoplayer) und in einer Ecke einen kleinen Kasten mit den Live-Werten.
// Ein Panel legt seine Steuerung oder seine Werte in <BuehnenPlatz ort="…">: Gibt es eine Bühne mit Platz, landen sie dort (Portal), sonst bleiben sie an ihrer Stelle im Panel.
import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type BuehnenOrt = "steuerung" | "werte";
export type BuehnenPlaetze = Record<BuehnenOrt, HTMLElement | null>;

export const BuehnenPlatzKontext = createContext<BuehnenPlaetze | null>(null);

export function BuehnenPlatz({ ort, children }: { ort: BuehnenOrt; children: ReactNode }) {
  const ziel = useContext(BuehnenPlatzKontext)?.[ort];
  return ziel ? createPortal(children, ziel) : <>{children}</>;
}
