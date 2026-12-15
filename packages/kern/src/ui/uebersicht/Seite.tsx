// Seitenrahmen der Ansichten „Alle Fächer“: derselbe wie bei den übrigen Lehrkraft-Seiten (`.page` unter `.shell.teacher`: Maximalbreite, Seitenrand mit
// Randbereich, Abstand 20 px), breit, weil Matrix und Schulübersicht Platz brauchen. Gilt auch für Lade-, Fehler- und Leerzustand.
import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { Loading } from "../common";
import { useUebersichtQuelle } from "../quellen";

export function Seite({ klasse = "", children }: { klasse?: string; children: ReactNode }) {
  return <main className={`page teacher-page page--wide ue-seite ${klasse}`.trim()}>{children}</main>;
}

/**
 * Nur in der Verwaltung an der Wurzel, auf Klasse, Kind und Schule direkt unter der Überschrift: der Zugriff steht im Protokoll (Link nur für Plattform-Admins), im Druck
 * der Vermerk zur Vertraulichkeit.
 */
export function Datenschutzzeile() {
  const { verwaltung } = useUebersichtQuelle();
  if (!verwaltung) return null;
  return (
    <p className="ue-klein ue-datenschutz" role="note">
      <ShieldCheck size={16} aria-hidden="true" />
      <span className="no-print">Dieser Zugriff wird protokolliert.{verwaltung.protokoll && <> <a href={verwaltung.protokoll}>Zugriffsprotokoll öffnen</a></>}</span>
      <strong className="ue-nur-druck-inline">Vertraulich, nur für Lehrkräfte.</strong>
    </p>
  );
}

/** Ladezustand der Ansichten: mittig, mit fester Mindesthöhe (die Seite springt nicht), Text und „Neu laden“ untereinander */
export function Laden({ text = "Die Fächer werden gefragt …" }: { text?: string }) {
  return <div className="ue-laden"><Loading text={text} /></div>;
}
