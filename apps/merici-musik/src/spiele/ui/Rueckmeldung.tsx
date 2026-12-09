// Rückmeldung der Spiele: die letzten zwei Meldungen untereinander (die neueste oben), feste Mindesthöhe, damit nichts springt.
// Die Meldung kann eine kleine Karte des Objekts zeigen, auf das sie sich bezieht (das Boot ist dann schon weg).
import type { ReactNode } from "react";
import { X } from "lucide-react";

export interface MeldungAnzeige {
  id: number;
  text: string;
  tipp?: string | null;
  karte?: ReactNode;
}

export function Rueckmeldung({ meldungen, leer }: { meldungen: readonly MeldungAnzeige[]; /** Text, solange keine Meldung da ist */ leer?: string }) {
  const liste = [...meldungen].reverse();
  return (
    <div className="sp-meldungen" role="status" aria-live="polite">
      {liste.length === 0 && <p className="sp-meldung leer">{leer ?? " "}</p>}
      {liste.map((m, i) => (
        <div key={m.id} className={"sp-meldung fehler" + (i > 0 ? " alt" : "")}>
          <X size={20} strokeWidth={3} aria-hidden="true" className="sp-meldung-ic" />
          {m.karte && <span className="sp-meldung-karte">{m.karte}</span>}
          <span className="sp-meldung-text">{m.text}{m.tipp && <><br /><em>{m.tipp}</em></>}</span>
        </div>
      ))}
    </div>
  );
}
