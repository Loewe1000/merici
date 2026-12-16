// Gelber Hinweis auf den Anmeldeseiten, nachdem die Anmeldung durch Inaktivität endete (Paket 19): Uhr, fetter erster Satz, darunter die Auskunft zu
// Gesichertem. Die Startseite hat dieselbe Gestalt als HTML (apps/merici-alle/start/index.html), Stil in leerlauf.css.
import type { ReactNode } from "react";
import { Clock } from "lucide-react";
import "../leerlauf/leerlauf.css";

export function LeerlaufHinweis({ erster, children }: { erster: string; children: ReactNode }) {
  return <p className="leerlauf-hinweis" role="status"><Clock size={20} aria-hidden="true" /><span><strong>{erster}</strong> {children}</span></p>;
}
