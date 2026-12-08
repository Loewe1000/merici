import { BookOpen } from "lucide-react";
import type { Info } from "../../../content/musik/aufgaben";
import AnzeigeBild from "./AnzeigeBild";
import "./musik.css";

/** Erarbeitung: kurzer Info-Kasten mit Titel, Absätzen und optional einer Anzeige. Steht über dem Auftrag. */
export default function InfoKasten({ info }: { info: Info }) {
  return (
    <aside className="mu-comp mu-info" aria-label={`Erarbeitung: ${info.titel}`}>
      <p className="mu-info__titel">
        <BookOpen size={18} aria-hidden="true" />
        {info.titel}
      </p>
      {info.absaetze.map((absatz, i) => (
        <p key={i}>{absatz}</p>
      ))}
      {info.anzeige && (
        <div className="mu-info__anzeige">
          <AnzeigeBild anzeige={info.anzeige} />
        </div>
      )}
    </aside>
  );
}
