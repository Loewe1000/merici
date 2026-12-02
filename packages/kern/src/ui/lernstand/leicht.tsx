// „Davon auf leicht geschafft“ in der Oberfläche des Lernstands (für alle Apps gleich): das Zeichen (halber Kreis „auf dem Weg“
// mit dunklem unterem Drittel), der Zusatz „, davon … auf leicht geschafft“ in Legenden und die Wörter an der Marke eines
// Stands. Die Stand-Symbole selbst (StatusIcon, StatusMark, StatusKey) stehen in `Status.tsx` daneben und rufen
// diese Bausteine auf. Zählung und Texte: shared/leicht.ts. „auf leicht geschafft“ ist kein eigener Stand.
import type { ReactNode } from "react";
import { LEICHT_LABEL, LEICHT_TEXT } from "../../shared/leicht";
import "./leicht.css";

/** Dunkles unteres Drittel im 20×20-Symbol von „auf dem Weg“ (innerhalb des <svg> von StatusIcon) */
export function LeichtGlyph() {
  return <path className="ls-leicht" d="M2.4 13.2 A 8.25 8.25 0 0 0 17.6 13.2 Z" />;
}

/** „auf dem Weg, davon auf leicht geschafft“ für Marke und Vorlesetext; kid = „davon schon auf leicht geschafft“ */
export function leichtMarkTexts(base: string, kid: boolean): { davonText: string; text: string } {
  const davonText = kid ? `davon schon ${LEICHT_LABEL}` : `davon ${LEICHT_LABEL}`;
  return { davonText, text: `${base}, ${davonText}` };
}

/** Zusatz hinter „auf dem Weg“ in einer Legende: „, davon <Zeichen> auf leicht geschafft“ (Zeichen kommt von der App: StatusIcon) */
export function LeichtDavon({ icon, title = LEICHT_TEXT }: { icon: ReactNode; title?: string }) {
  return <span className="ls-key-davon" title={title}>, davon {icon} {LEICHT_LABEL}</span>;
}
