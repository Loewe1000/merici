// Liste der Hinweise (Klasse und Kind): je Zeile Symbol, Fach (feste Spalte, damit der Text überall an derselben Stelle beginnt) und Text. Gilt ein
// Hinweis für kein einzelnes Fach, steht dort „Alle Fächer“; nennt kein Hinweis ein Fach, entfällt die Spalte und der Text beginnt gleich hinter dem Zeichen.
// Positive Hinweise tragen ein Häkchen, die übrigen das Info-Zeichen; die Bedeutung steht nie nur im Symbol.
import { Check, Info } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { UebersichtHinweis } from "../../shared/kennzahlen";
import { useUebersichtAdressen } from "./adressenKontext";

export function HinweisListe({ hinweise, mitName = true, beschriftung }: { hinweise: readonly UebersichtHinweis[]; mitName?: boolean; beschriftung?: string }) {
  const zeilenHref = useUebersichtAdressen().href.zeile;
  const mitFach = hinweise.some((h) => h.fach);
  return (
    <ul className={"ue-hinweise" + (mitFach ? "" : " ue-ohne-fachspalte")} aria-label={beschriftung}>
      {hinweise.map((h, i) => (
        <li key={i} className={h.positiv ? "positiv" : ""}>
          <span className="ue-hin-symbol">{h.positiv ? <Check size={18} aria-label="Läuft gut" /> : <Info size={18} aria-label="Gespräch anbieten" />}</span>
          {mitFach && <span className="ue-hin-fach"><span className="ue-plakette">{h.fach ? fachName(h.fach) : "Alle Fächer"}</span></span>}
          <span className="ue-hin-text">
            {mitName && h.zeile && h.name ? <><a href={zeilenHref(h.zeile)}>{h.name}</a>: </> : null}{h.text}
          </span>
        </li>
      ))}
    </ul>
  );
}
