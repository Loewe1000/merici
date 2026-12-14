export const ABLAUF_DATEI: string;
export type AblaufErgebnis =
  | { art: "keine" }
  | { art: "gueltig"; bis: string }
  | { art: "abgelaufen"; bis: string }
  | { art: "unlesbar" | "manipulierbar"; grund: string };
export function leseZeitpunkt(text: string): Date | null;
export function pruefeAblauf(ordner: string, opts?: { jetzt?: Date; uid?: number }): AblaufErgebnis;
export function darfLaufen(ergebnis: AblaufErgebnis): boolean;
