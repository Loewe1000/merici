// Anschlüsse des UI-Kits an die Darstellung eines Fachs: Texte mit Formeln, Aufgabenbilder, gesetzte Terme.
// Ohne Anmeldung zeigen die Bausteine einfachen Text (so kann auch ein Fach ohne Formeln sie nutzen);
// Merici Mathe und Merici Physik melden ihre Renderer in src/ui/luecken.app.tsx an.
import type { ComponentType, ReactNode } from "react";

export interface KitSlots {
  /** Text, ggf. mit Formeln und Brüchen (Mathe: RichText) */
  Text: ComponentType<{ text: string; formulas?: boolean }>;
  /** bereitet die Formeln der Texte vor, bevor sie gezeigt werden (Mathe: FormulaBlock) */
  FormulaBlock: ComponentType<{ texts: readonly (string | null | undefined | { text: string; mode?: "calc" | "text" })[]; children: ReactNode }>;
  /** Bild bzw. Inhalt einer Aufgabe (Mathe: ContentView) */
  Content: ComponentType<{ content: readonly unknown[] }>;
  /** die eigene Eingabe als Term, gesetzt wie im Eingabefeld (Mathe: TermMath mit Rückfall TermText) */
  Term: ComponentType<{ text: string; exp: boolean; stack: boolean }>;
}

const plain: KitSlots = {
  Text: ({ text }) => <>{text}</>,
  FormulaBlock: ({ children }) => <>{children}</>,
  Content: () => null,
  Term: ({ text }) => <>{text}</>,
};

let slots: KitSlots = plain;

export function registerKit(next: Partial<KitSlots>) {
  slots = { ...slots, ...next };
}

export const kitSlots = (): KitSlots => slots;
