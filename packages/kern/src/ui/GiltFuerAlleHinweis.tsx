// Hinweis in den Einstellungen eines Fachs (Paket 17.5): steht nur, wenn die Einstellung laut Server für alle Fächer gilt (globalePrefs.ts).
// Der Link führt zu „Mein Konto“ (#/konto, in allen Fächern); onClose schließt vorher den Dialog der Einstellungen.
import { useFeldGlobal, type GlobalFeld } from "./globalePrefs";

export function GiltFuerAlleHinweis({ feld, onClose }: { feld: GlobalFeld; onClose?: () => void }) {
  if (!useFeldGlobal(feld)) return null;
  return (
    <p className="padset-note small-print muted">
      Gilt für alle Fächer. Abweichungen für einzelne Fächer in <a href="#/konto" onClick={onClose}>Mein Konto</a>.
    </p>
  );
}
