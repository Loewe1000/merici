// Ein Kasten über Gesprächsbogen und Klassenblatt, nur am Bildschirm: nichts wird gespeichert, jeder Aufruf wird protokolliert, und was genau im Protokoll steht.
// Den Link zum Protokoll haben nur Plattform-Admins; die Klassenleitung liest hier, wer es sieht.
import { Pencil, ShieldCheck } from "lucide-react";
import { useUebersichtQuelle } from "../quellen";

export const NICHTS_GESPEICHERT = "Nichts wird gespeichert. Jeder Aufruf wird protokolliert.";

export function BlattHinweis({ sichern, protokolliert }: { /** was verloren geht und wie man es behält */ sichern: string; /** was das Protokoll festhält */ protokolliert: string }) {
  const protokoll = useUebersichtQuelle().verwaltung?.protokoll;
  return (
    <div className="gb-kasten" role="note">
      <ShieldCheck size={22} aria-hidden="true" />
      <div>
        <strong>{NICHTS_GESPEICHERT}</strong>
        <p>{sichern}</p>
        <p>{protokolliert} {protokoll ? <a href={protokoll}>Zugriffsprotokoll öffnen</a> : "Das Protokoll sieht nur die Plattform-Administration."}</p>
      </div>
    </div>
  );
}

/** Über der Vorschau: woran man die Felder erkennt */
export const FelderHinweis = () => <p className="gb-felder"><Pencil size={16} aria-hidden="true" /> Gestrichelt umrandete Felder können Sie ändern.</p>;
