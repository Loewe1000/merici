// Ein Kasten über Gesprächsbogen und Klassenblatt, nur am Bildschirm: nichts wird gespeichert, Öffnen und Drucken stehen im Protokoll, der Text nicht.
// Den Link zum Protokoll haben nur Plattform-Admins; die Klassenleitung liest hier, wer es sieht.
import { Info, Pencil, ShieldCheck } from "lucide-react";
import { useUebersichtQuelle } from "../quellen";
import { NICHT_DRUCKBAR_SATZ, druckbar } from "./bogen-logik";

export const NICHTS_GESPEICHERT = "Nichts wird gespeichert. Öffnen und Drucken werden protokolliert.";

export function BlattHinweis() {
  const protokoll = useUebersichtQuelle().verwaltung?.protokoll;
  return (
    <div className="gb-kasten" role="note">
      <ShieldCheck size={22} aria-hidden="true" />
      <div>
        <strong>{NICHTS_GESPEICHERT}</strong>
        <p>Vor dem Verlassen der Seite drucken: Es entsteht ein PDF, das Sie auch sichern können.</p>
        <p>Ihr Text steht nicht im Protokoll. {protokoll ? <a href={protokoll}>Zugriffsprotokoll öffnen</a> : "Das Protokoll sieht nur die Plattform-Administration."}</p>
      </div>
    </div>
  );
}

/** Über der Vorschau, solange ein eigener Text Zeichen enthält, die im PDF fehlen */
export const DruckbarHinweis = ({ texte }: { texte: readonly string[] }) =>
  texte.some((t) => druckbar(t) !== t) && <p className="gb-felder" role="status"><Info size={16} aria-hidden="true" /> {NICHT_DRUCKBAR_SATZ}</p>;

/** Über der Vorschau: woran man die Felder erkennt */
export const FelderHinweis = () => <p className="gb-felder"><Pencil size={16} aria-hidden="true" /> Felder mit Stift können Sie ändern.</p>;
