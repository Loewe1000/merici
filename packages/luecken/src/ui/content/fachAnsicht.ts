// Darstellung der Fach-Bausteine und kleine Eigenheiten der Anzeige. Die App meldet sie einmal an (ui/content/nodeViews.app.tsx, für
// Texte ui/content/richText.tsx), ContentView und RichText dieses Pakets fragen hier nach. Alles ist freiwillig.
import type { ComponentType, ReactNode } from "react";
import type { Content } from "../../content/types";

/** Bild aus dem Vorrat des Fachs: Rasterbild (src) oder Zeichnung (viewBox, markup) */
export interface FachBild { src?: string; viewBox: string; markup: string }

export interface FachAnsicht {
  /** Ansicht je Fach-Knoten (Schlüssel = `t`) */
  knoten?: ReadonlyMap<string, ComponentType<{ node: never }>>;
  /** Bildkennung statt Adresse (image.src, z. B. „geraet:ventilator“); null = gewöhnliche Adresse */
  bild?(src: string): FachBild | null;
  /** weitere erlaubte Bildadressen der App (zusätzlich zu den Bildern der Werkstatt) */
  bildPfade?: RegExp;
  /** zwei aufeinanderfolgende Inhalte nebeneinander stellen (auf schmalem Bildschirm untereinander) */
  paar?(hier: Content, danach: Content): boolean;
  /** kleine Bilder statt der linken Texte einer Zuordnung (index = Stelle der Zuordnung im Inhalt) */
  zuordnungsBild?(content: readonly Content[], index: number): ((zeile: number) => ReactNode) | null;
  /** Kartentexte vor der Ausgabe (z. B. weiche Trennstellen in langen Wörtern) */
  kartenText?(text: string): string;
  /** Texte vor der Ausgabe (z. B. Einheiten mit Schrägstrich als Bruch) */
  text?(roh: string): string;
  /** false: Texte nie als Formel setzen (Fächer ohne Formeln; „a = 4“ bleibt Text). $…$ und **fett** gelten weiter */
  formeln?: boolean;
  /** Doppelpunkt vor einer Rechnung: Rechnung in eine neue Zeile („x = −2:“ liest sich sonst als geteilt) */
  beschriftungUmbrechen?: boolean;
}

let ansicht: FachAnsicht = {};
/** mehrfach möglich, spätere Angaben ersetzen je Schlüssel */
export function registerFachAnsicht(neu: FachAnsicht): void { ansicht = { ...ansicht, ...neu }; }
export const fachAnsicht = (): FachAnsicht => ansicht;
