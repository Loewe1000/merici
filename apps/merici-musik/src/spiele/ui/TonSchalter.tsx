// Lautsprecher-Taste der Spiele: Standard aus (jedes Spiel ist ohne Ton gewinnbar). Beim ersten Einschalten wird der Ton entsperrt.
import { Volume2, VolumeX } from "lucide-react";
import { entsperren } from "@schule/noten/src/klang";

export function TonSchalter({ an, onUmschalten }: { an: boolean; onUmschalten: (an: boolean) => void }) {
  return (
    <button
      type="button"
      className={"sp-ton" + (an ? " an" : "")}
      aria-pressed={an}
      aria-label={an ? "Ton ausschalten" : "Ton einschalten"}
      title={an ? "Ton ausschalten" : "Ton einschalten"}
      onClick={(e) => {
        if (!an) {
          try { entsperren(); } catch { /* ohne Audio bleibt das Spiel stumm */ }
        }
        onUmschalten(!an);
        e.currentTarget.blur();
      }}
    >
      {an ? <Volume2 size={22} aria-hidden="true" /> : <VolumeX size={22} aria-hidden="true" />}
      <span>Ton</span>
    </button>
  );
}
