import { BookOpen } from "lucide-react";
import type { Info } from "../../../content/kodier/aufgaben";
import AnzeigeBild from "./Anzeige";
import "./kodier.css";
import "./bausteine.css";

/** Erarbeitung: kurzer Info-Kasten mit Titel, Absätzen und optional einer Anzeige. Steht über dem Auftrag. */
export default function InfoKasten({ info }: { info: Info }) {
  return (
    <aside className="kd-comp kd-info" aria-label={`Erarbeitung: ${info.titel}`}>
      <p className="kd-info__titel">
        <BookOpen size={18} aria-hidden="true" />
        {info.titel}
      </p>
      {info.absaetze.map((absatz, i) => (
        <p key={i}>{absatz}</p>
      ))}
      {info.anzeige && (
        <div className="kd-info__anzeige">
          <AnzeigeBild anzeige={info.anzeige} />
        </div>
      )}
    </aside>
  );
}
