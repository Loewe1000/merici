// Nur Anzeige einer Größe (geprüft, Lösung, Protokoll), für Auswahl und Schreiben gleich. Einheit gesetzt (Bruch, aufrecht).
import type { ReactNode } from "react";
import { UnitMath } from "./unitMath";
import "./groesseAnzeige.css";

/** „1,08·10^5“ mit echter Hochzahl */
function Zahl({ value }: { value: string }) {
  const m = /^(.*?10)\s*\^\s*\(?([-−]?\d+)\)?(.*)$/.exec(value);
  return <span>{m ? <>{m[1]}<sup>{m[2]!.replace("-", "−")}</sup>{m[3]}</> : value}</span>;
}

export function GroesseAnzeige({ label, value, unit }: { label: ReactNode; value: string; unit: string }) {
  return (
    <span className="ga">
      {label && <span className="ga-label">{label}</span>}
      {/* Rahmenfarbe nach dem Prüfen: .ct-groesse.is-ok usw. (groesseAnzeige.css) */}
      <span className="ga-kasten">
        <Zahl value={value} />
        {unit && <UnitMath unit={unit} />}
      </span>
    </span>
  );
}
