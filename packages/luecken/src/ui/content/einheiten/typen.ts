// TEST (nur Entwicklungsmodus): Varianten der Einheiten-Eingabe für Größen-Felder mit Einheitenwahl.
// Gemeinsame Schnittstelle aller Varianten. Gespeichert wird immer { value, unit } wie bisher, geprüft wird nie in der Ansicht.
import type { ComponentType, ReactNode } from "react";

export type VariantenId = "A" | "B" | "C" | "D";
export type EinheitenArt = "heute" | VariantenId;
export interface GroesseWert { value: string; unit: string }

export interface EinheitVarianteProps {
  /** Maßzahl als Eingabetext („2,5“, „−3“, „6,6·10^-34“) */
  value: string;
  /** Einheit als Text, wie si.ts sie liest („m/s²“, „J/(kg·K)“, „kΩ“); leer = noch keine */
  unit: string;
  /** immer beide Teile zusammen setzen */
  onChange: (next: GroesseWert) => void;
  /** Eingabetaste: wie „Prüfen“ */
  onEnter: () => void;
  /** false = nur anzeigen (geprüft, Lösung, Protokoll): dann GroesseAnzeige verwenden, kein Tastenfeld */
  editable: boolean;
  /**
   * Einheiten der Aufgabe, schon gemischt (die richtige ist dabei). NUR Variante D darf sie verwenden:
   * in A bis C würde alles, was von der Aufgabe abhängt, etwas über die Lösung verraten.
   */
  units: readonly string[];
  /** sichtbare Beschriftung („E =“), schon gesetzt; null = keine */
  label: ReactNode;
  /** Name für Bildschirmleser („E“, „Ergebnis“) */
  name: string;
}

export interface EinheitVariante {
  id: VariantenId;
  /** kurzer Name für Vergleichsseite und Schalter */
  name: string;
  /** ein Satz zur Idee */
  idee: string;
  View: ComponentType<EinheitVarianteProps>;
  /**
   * Erinnerung VOR dem Prüfen auf der Vergleichsseite (#/dev/einheiten): Text = nicht werten, kein Versuch weg; null = prüfen.
   * Im Player macht dasselbe `incomplete` in ui/luecken.app.tsx (nur Entwicklungsmodus).
   */
  erinnerung?: (value: string, unit: string) => string | null;
}

export const einheitFehlt = (value: string, unit: string) => (/\d/.test(value) && !unit.trim() ? "Die Einheit fehlt noch." : null);
