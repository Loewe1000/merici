// Datenschutz-Hinweis über jedem KI-Eingabefeld (eine Konstante, ein Baustein für alle KI-Freitexte). Fest im Baustein, nicht im Inhalt,
// damit er nicht fehlen kann; der Selbsttest src/content/freitext-datenschutz.selftest.ts rendert jeden Knoten und sucht diesen Text.
import { ShieldCheck } from "lucide-react";
import { KI_HINWEIS } from "../../content/physik/freitext-datenschutz";

export function KiHinweis() {
  return (
    <p className="ft-datenschutz" data-ki-hinweis="1">
      <ShieldCheck size={16} strokeWidth={2.2} aria-hidden="true" />
      <span>{KI_HINWEIS}</span>
    </p>
  );
}
