// Kurzer Zwischenspeicher für den Status der Verwaltung des Kontos (Plan einheitliche Anmeldung, Paket 8b). Die Verwaltung der Apps mountet je
// Reiterwechsel neu und fragt den Status jedes Mal; ein Wert, der höchstens 30 Sekunden alt ist, genügt für die Reiterleiste (der Server
// entscheidet bei jeder Anfrage selbst). Nach Aktionen und beim Zurückkehren in den Tab liest die Oberfläche mit `neu: true`. Gleichzeitige
// Anfragen teilen sich eine Antwort. Ohne Abhängigkeit von React oder Browser (läuft auch in Node-Tests).
import type { KontoAdminStatus } from "./konto-admin-types";

export const STATUS_GUELTIG_MS = 30_000;

export interface StatusSpeicher {
  /** zuletzt gelesener Status (auch ein älterer, nur zum sofortigen Anzeigen), oder null */
  gemerkt: () => KontoAdminStatus | null;
  /** aus dem Gedächtnis, wenn jünger als STATUS_GUELTIG_MS, sonst über `holen`; `neu` liest immer neu (eine ältere, noch laufende Antwort überschreibt das Gedächtnis nicht) */
  laden: (opt?: { neu?: boolean }) => Promise<KontoAdminStatus>;
}

export function erzeugeStatusSpeicher(holen: () => Promise<KontoAdminStatus>, jetzt: () => number = Date.now): StatusSpeicher {
  let merk: { status: KontoAdminStatus; zeit: number } | null = null;
  let lauf: Promise<KontoAdminStatus> | null = null;
  let nummer = 0;
  return {
    gemerkt: () => merk?.status ?? null,
    laden: (opt = {}) => {
      if (!opt.neu && merk && jetzt() - merk.zeit < STATUS_GUELTIG_MS) return Promise.resolve(merk.status);
      if (lauf && !opt.neu) return lauf;
      const meine = ++nummer;
      const dieser = holen().then((status) => {
        if (meine === nummer) merk = { status, zeit: jetzt() };
        return status;
      });
      lauf = dieser;
      const frei = () => { if (lauf === dieser) lauf = null; };
      dieser.then(frei, frei);
      return dieser;
    },
  };
}
