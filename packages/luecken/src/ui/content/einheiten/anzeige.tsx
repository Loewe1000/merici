// TEST: nur Anzeige einer Größe (geprüft, Lösung, Protokoll), für alle Varianten gleich. Einheit gesetzt (Bruch, aufrecht).
import type { ReactNode } from "react";
import { UnitMath } from "../unitMath";
import "./anzeige.css";

/** „1,08·10^5“ mit echter Hochzahl */
function Zahl({ value }: { value: string }) {
  const m = /^(.*?10)\s*\^\s*\(?([-−]?\d+)\)?(.*)$/.exec(value);
  return <span>{m ? <>{m[1]}<sup>{m[2]!.replace("-", "−")}</sup>{m[3]}</> : value}</span>;
}

export function GroesseAnzeige({ label, value, unit }: { label: ReactNode; value: string; unit: string }) {
  return (
    <span className="eh-anzeige">
      {label && <span className="eh-anzeige-label">{label}</span>}
      {/* Rahmenfarbe nach dem Prüfen: .ct-groesse.is-ok usw. (anzeige.css) */}
      <span className="eh-anzeige-kasten">
        <Zahl value={value} />
        {unit && <UnitMath unit={unit} />}
      </span>
    </span>
  );
}
