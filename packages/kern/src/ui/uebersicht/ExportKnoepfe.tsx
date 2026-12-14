// Export der fachübergreifenden Ansichten als Excel-Tabelle oder CSV (Paket 12): Der Server baut die Datei (Drosselung 30 je Stunde, protokolliert);
// „Nummern statt Namen“ ersetzt die Namen der Kinder durch Nummern. Fehler des Servers (noch nicht fertig, zu viele Exporte) erscheinen als Text.
import { useState } from "react";
import { Download, FileSpreadsheet, Sheet } from "lucide-react";
import { downloadFile } from "../lernstand/parts";

export function ExportKnoepfe({ adresse, mitPseudo }: { adresse: (format: "csv" | "xlsx", pseudo: boolean) => string; mitPseudo: boolean }) {
  const [pseudo, setPseudo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  async function lade(format: "csv" | "xlsx") {
    setBusy(true);
    setMeldung(null);
    try {
      const { name } = await downloadFile(adresse(format, mitPseudo && pseudo));
      setMeldung({ ok: true, text: `Gespeichert: ${name}` });
    } catch (fehler) {
      setMeldung({ ok: false, text: fehler instanceof Error ? fehler.message : String(fehler) });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="ue-export no-print">
      <span className="ue-export-kopf"><Download size={16} aria-hidden="true" /> Export</span>
      <button type="button" className="button secondary small" disabled={busy} onClick={() => void lade("xlsx")}><Sheet size={16} aria-hidden="true" /> Excel-Tabelle</button>
      <button type="button" className="button secondary small" disabled={busy} onClick={() => void lade("csv")}><FileSpreadsheet size={16} aria-hidden="true" /> CSV</button>
      {mitPseudo && <label className="ue-export-pseudo"><input type="checkbox" checked={pseudo} onChange={(e) => setPseudo(e.target.checked)} /> Nummern statt Namen</label>}
      {meldung && <span className={meldung.ok ? "muted ue-klein" : "ue-fehler-text ue-klein"} role="status">{meldung.text}</span>}
      <span className="muted ue-klein">Die Datei ist vertraulich. Der Export wird protokolliert.</span>
    </div>
  );
}
