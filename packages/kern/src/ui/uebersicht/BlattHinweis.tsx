// Ein Kasten über Gesprächsbogen und Klassenblatt, nur am Bildschirm: nichts wird gespeichert, Öffnen und Drucken stehen im Protokoll, der Text nicht.
// Den Link zum Protokoll haben nur Plattform-Admins; die Klassenleitung liest hier, wer es sieht.
import { Pencil, ShieldCheck } from "lucide-react";
import { useUebersichtQuelle } from "../quellen";

export const NICHTS_GESPEICHERT = "Nichts wird gespeichert. Öffnen und Drucken werden protokolliert.";

export function BlattHinweis() {
  const protokoll = useUebersichtQuelle().verwaltung?.protokoll;
  return (
    <div className="gb-kasten" role="note">
      <ShieldCheck size={22} aria-hidden="true" />
      <div>
        <strong>{NICHTS_GESPEICHERT}</strong>
        <p>Vor dem Verlassen der Seite drucken oder im Druckfenster als PDF sichern.</p>
        <p>Ihr Text steht nicht im Protokoll. {protokoll ? <a href={protokoll}>Zugriffsprotokoll öffnen</a> : "Das Protokoll sieht nur die Plattform-Administration."}</p>
      </div>
    </div>
  );
}

/** Über der Vorschau: woran man die Felder erkennt */
export const FelderHinweis = () => <p className="gb-felder"><Pencil size={16} aria-hidden="true" /> Felder mit Stift können Sie ändern.</p>;
