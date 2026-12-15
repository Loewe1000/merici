// Seitenrahmen der Ansichten „Alle Fächer“: derselbe wie bei den übrigen Lehrkraft-Seiten (`.page` unter `.shell.teacher`: Maximalbreite, Seitenrand mit
// Randbereich, Abstand 20 px), breit, weil Matrix und Schulübersicht Platz brauchen. Gilt auch für Lade-, Fehler- und Leerzustand.
import type { ReactNode } from "react";
import { Loading } from "../common";

export function Seite({ klasse = "", children }: { klasse?: string; children: ReactNode }) {
  return <main className={`page teacher-page page--wide ue-seite ${klasse}`.trim()}>{children}</main>;
}

/** Ladezustand der Ansichten: mittig, mit fester Mindesthöhe (die Seite springt nicht), Text und „Neu laden“ untereinander */
export function Laden({ text = "Die Fächer werden gefragt …" }: { text?: string }) {
  return <div className="ue-laden"><Loading text={text} /></div>;
}
