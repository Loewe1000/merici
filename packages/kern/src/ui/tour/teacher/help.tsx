// Kleines „?“ an den Seiten der Lehrkräfte: startet direkt die passende Tour (Ereignis, vom TeacherTourHost empfangen).
import { HelpCircle } from "lucide-react";
import { profil } from "../../../shared/profil";

export const OPEN_EVENT = `${profil.storage.dash}-tour-open`;

/** Tour starten (von überall in der Lehrkräfte-Oberfläche); id „schueler“ = Tour der Schüler:innen zur Ansicht */
export function openTour(id: string) { window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id })); }

export function TourHelp({ id, label }: { id: string; label: string }) {
  return <button type="button" className="tour-help" aria-label={label} title={label} onClick={() => openTour(id)}><HelpCircle size={20} aria-hidden="true" /></button>;
}
