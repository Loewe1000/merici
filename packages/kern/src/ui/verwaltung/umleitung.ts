// Umleitung der alten Adresse „Alle Fächer“ eines Fachs (#/lehrkraft/alle-faecher[/…]) in die Verwaltung an der Wurzel (Paket 17). Die Schalter allein
// genügen nicht: Nur wer in diesem Browser auch eine Konto-Sitzung hat, erreicht die Verwaltung. Der Notfallzugang und andere Anmeldungen nur im Fach
// bleiben auf der Seite im Fach, wie ohne die Verwaltung. Die Adresse des Reiters „Konten“ behandelt useKontenInVerwaltung (Reiterleiste.tsx).
import { useEffect, useState } from "react";
import { KONFIG_GELADEN } from "../../api-basis";
import { statusLaden } from "../../konto-admin-api";
import type { KontoAdminStatus } from "../../shared/konto-admin-types";
import { uebersichtUmleitung, verwaltungZentral } from "./adressen";

/**
 * Für die Seite „Alle Fächer“ im Fach: true, solange sie nichts zeigen soll (der Status der Person lädt, oder die Umleitung läuft). Der Status kommt
 * immer frisch vom Server, denn die Konto-Sitzung kann seit dem letzten Lesen geendet haben. Nicht lesbar heißt: im Fach bleiben.
 */
export function useUebersichtInVerwaltung(): boolean {
  const [zentral, setZentral] = useState(verwaltungZentral);
  const [status, setStatus] = useState<KontoAdminStatus | null | undefined>(undefined);
  useEffect(() => {
    const lesen = () => setZentral(verwaltungZentral());
    lesen();
    window.addEventListener(KONFIG_GELADEN, lesen);
    return () => window.removeEventListener(KONFIG_GELADEN, lesen);
  }, []);
  useEffect(() => {
    if (!zentral) return;
    let weg = false;
    statusLaden({ neu: true }).then((s) => { if (!weg) setStatus(s); }, () => { if (!weg) setStatus(null); });
    return () => { weg = true; };
  }, [zentral]);
  const lage = uebersichtUmleitung(typeof location === "undefined" ? "" : location.hash, { zentral, status });
  const ziel = lage.art === "umleiten" ? lage.ziel : null;
  useEffect(() => { if (ziel) location.replace(ziel); }, [ziel]);
  return lage.art !== "bleiben";
}
