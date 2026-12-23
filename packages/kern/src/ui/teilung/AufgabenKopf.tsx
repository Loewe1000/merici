// Aufgaben-Kopf des Laborplatzes: kompakt und immer sichtbar (Titel einzeilig, darunter die Frage zum Nachdenken); der volle Aufgabentext klappt auf.
// Fachneutral: Was Titel, Frage und Text sind, liefert die App.
import { useEffect, useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export interface AufgabenKopfInhalt {
  /** Titel der Aufgabe (eine Zeile, bei Platzmangel gekürzt; der volle Titel steht im title-Attribut) */
  titel: string;
  /** kleines Schild hinter dem Titel (z. B. „schon geschafft“) */
  plakette?: ReactNode;
  /** bleibt immer sichtbar unter dem Titel (die Frage zum Nachdenken, die Vorhersage des Kindes) */
  frage?: ReactNode;
  /** voller Aufgabentext, klappt auf */
  inhalt: ReactNode;
}

export function AufgabenKopf({ kopf, startOffen, schliessenNr, fest = false }: { kopf: AufgabenKopfInhalt; startOffen: boolean; /** neue Nummer = einmal zuklappen (nach dem ersten Bedienen) */ schliessenNr?: number; /** immer ganz offen, ohne Knopf und ohne Höhengrenze (der umgebende Bereich scrollt) */ fest?: boolean }) {
  const id = useId();
  const [offen, setOffen] = useState(startOffen);
  useEffect(() => { if (schliessenNr) setOffen(false); }, [schliessenNr]);
  if (fest) {
    return (
      <section className="labor-kopf offen fest" aria-label="Aufgabe">
        <h2 className="labor-kopf-titel">{kopf.titel}{kopf.plakette}</h2>
        {kopf.frage && <div className="labor-kopf-frage">{kopf.frage}</div>}
        <div className="labor-kopf-inhalt">{kopf.inhalt}</div>
      </section>
    );
  }
  return (
    <section className={"labor-kopf" + (offen ? " offen" : "")} aria-label="Aufgabe">
      <h2 className="labor-kopf-titel">
        <button type="button" aria-expanded={offen} aria-controls={`${id}-i`} onClick={() => setOffen(!offen)} title={kopf.titel} aria-label={`Aufgabe: ${kopf.titel}. ${offen ? "Text zuklappen" : "Text aufklappen"}`}>
          <span className="lk-text">{kopf.titel}</span>
          {kopf.plakette}
          <span className="lk-mehr" aria-hidden="true"><span className="lk-wort">{offen ? "Weniger" : "Aufgabe lesen"}</span><ChevronDown size={22} className="lk-pfeil" /></span>
        </button>
      </h2>
      {kopf.frage && <div className="labor-kopf-frage">{kopf.frage}</div>}
      <div id={`${id}-i`} className="labor-kopf-inhalt" hidden={!offen}>{kopf.inhalt}</div>
    </section>
  );
}
