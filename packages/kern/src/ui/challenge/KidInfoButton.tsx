// Kleiner Info-Knopf auf den Kinderkarten: klappt eine Erklärung auf, damit die Karte selbst kurz bleibt. Antippfläche 44 px, Zustand für Vorleser.
import { Info } from "lucide-react";

export function KidInfoButton({ open, onToggle, label }: { open: boolean; onToggle: () => void; label: string }) {
  return (
    <button type="button" className="kid-info" aria-expanded={open} aria-label={label} onClick={onToggle}>
      <Info size={18} aria-hidden="true" />
    </button>
  );
}
