// Lautsprecher-Taste der Spiele: Standard aus (jedes Spiel ist ohne Ton komplett spielbar). Beim ersten Einschalten wird der
// Ton entsperrt (Tablets verlangen dafür eine Berührung).
import { Volume2, VolumeX } from "lucide-react";
import { entsperren } from "@schule/noten/src/klang";

export function TonSchalter({ an, onAendern }: { an: boolean; onAendern: (an: boolean) => void }) {
  return (
    <button
      type="button"
      className={"treppe-ton" + (an ? " an" : "")}
      aria-pressed={an}
      aria-label={an ? "Ton ausschalten" : "Ton einschalten"}
      title={an ? "Ton ausschalten" : "Ton einschalten"}
      onClick={(e) => {
        if (!an) {
          try { entsperren(); } catch { /* ohne Ton weiterspielen */ }
        }
        onAendern(!an);
        if (e.detail > 0) e.currentTarget.blur();
      }}
    >
      {an ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}
      <span>{an ? "Ton an" : "Ton aus"}</span>
    </button>
  );
}
