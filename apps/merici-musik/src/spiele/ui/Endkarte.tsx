// Endkarte der Spiele: rein lesend (Abzeichen, was freigeschaltet ist, was sich das Kind gemerkt hat). Sie hat keine Knöpfe:
// Der Kern-Block darunter („Stufe x geschafft“, „Nochmal“) bringt die Wege weiter. onFertig ruft das Spiel schon beim Anzeigen.
import type { ReactNode } from "react";
import { Award, BookOpen, Sparkles } from "lucide-react";
import type { Freischaltung } from "../sammlung";

export function Endkarte({ geschafft, stufe, abzeichenNeu, freigeschaltet, gemerkt, gemerktTitel }: {
  geschafft: boolean;
  stufe: number;
  /** Das Abzeichen dieser Stufe ist neu (zum ersten Mal geschafft) */
  abzeichenNeu: boolean;
  freigeschaltet: readonly Freischaltung[];
  /** Fehler der Runde samt Erklärung (leer: nichts zu zeigen) */
  gemerkt: readonly ReactNode[];
  gemerktTitel: string;
}) {
  return (
    <div className={"sp-endkarte" + (geschafft ? " geschafft" : "")}>
      {geschafft && abzeichenNeu && (
        <p className="sp-end-zeile"><Award size={22} aria-hidden="true" /> <strong>Abzeichen für Stufe {stufe}</strong></p>
      )}
      {freigeschaltet.length > 0 && (
        <p className="sp-end-zeile"><Sparkles size={22} aria-hidden="true" /> Neu freigeschaltet: <strong>{freigeschaltet.map((f) => f.name).join(", ")}</strong></p>
      )}
      {gemerkt.length > 0 && (
        <div className="sp-gemerkt">
          <p className="sp-end-zeile"><BookOpen size={22} aria-hidden="true" /> <strong>{gemerktTitel}</strong></p>
          <ul>{gemerkt.map((g, i) => <li key={i}>{g}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
