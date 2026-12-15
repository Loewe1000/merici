// Export der fachübergreifenden Ansichten als Excel-Tabelle oder CSV (Paket 12): Der Server baut die Datei (Drosselung 30 je Stunde, protokolliert);
// „Nummern statt Namen“ ersetzt die Namen der Kinder durch Nummern. Ein Knopf „Exportieren“ öffnet ein kleines Menü (neben „Drucken“ im Seitenkopf).
// Fehler des Servers (noch nicht fertig, zu viele Exporte) erscheinen als Text im Menü.
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Download, FileSpreadsheet, Sheet } from "lucide-react";
import { downloadFile } from "../lernstand/parts";

export function ExportKnoepfe({ adresse, mitPseudo, pseudoStandard = false }: { adresse: (format: "csv" | "xlsx", pseudo: boolean) => string; mitPseudo: boolean; pseudoStandard?: boolean }) {
  const [offen, setOffen] = useState(false);
  const [pseudo, setPseudo] = useState(pseudoStandard);
  const [busy, setBusy] = useState(false);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const huelle = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!offen) return;
    const aussen = (e: MouseEvent) => { if (huelle.current && !huelle.current.contains(e.target as Node)) setOffen(false); };
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape") setOffen(false); };
    document.addEventListener("mousedown", aussen);
    document.addEventListener("keydown", taste);
    return () => { document.removeEventListener("mousedown", aussen); document.removeEventListener("keydown", taste); };
  }, [offen]);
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
    <div className="ue-export no-print" ref={huelle}>
      <button type="button" className="button secondary" aria-expanded={offen} aria-haspopup="true" onClick={() => setOffen(!offen)}><Download size={18} aria-hidden="true" /> Exportieren <ChevronDown size={16} aria-hidden="true" /></button>
      {offen && (
        <div className="ue-export-menue" role="group" aria-label="Exportieren">
          <div className="ue-export-knoepfe">
            <button type="button" className="button secondary small" disabled={busy} onClick={() => void lade("xlsx")}><Sheet size={16} aria-hidden="true" /> Excel-Tabelle</button>
            <button type="button" className="button secondary small" disabled={busy} onClick={() => void lade("csv")}><FileSpreadsheet size={16} aria-hidden="true" /> CSV</button>
          </div>
          {mitPseudo && <label className="ue-export-pseudo"><input type="checkbox" checked={pseudo} onChange={(e) => setPseudo(e.target.checked)} /> Kinder nur als Nummern</label>}
          {meldung && <p className={(meldung.ok ? "" : "ue-fehler-text ") + "ue-klein"} role="status" style={{ margin: 0 }}>{meldung.text}</p>}
          <p className="ue-klein" style={{ margin: 0 }}>{mitPseudo ? "Enthält die Zahlen dieser Ansicht, auf Wunsch mit Nummern statt Namen. " : ""}Die Datei enthält personenbezogene Daten und ist vertraulich. Der Export wird im Zugriffsprotokoll vermerkt.</p>
        </div>
      )}
    </div>
  );
}
