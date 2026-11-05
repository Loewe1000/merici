// Band „Worum es geht“: reine Textsituation einer Aufgabe, gut sichtbar (Üben: in der Karte von Schritt 1; Vorschau, Rückschau, Beispiel: darüber).
import type { ReactNode } from "react";
import { MapPin } from "lucide-react";
import type { Content } from "@app/src/content";
import { ContentView } from "@app/src/ui/content/ContentView";

export function SituationBand({ intro, children }: { intro: readonly Content[]; children?: ReactNode }) {
  return (
    <div className="step-situation">
      <span className="step-situation-label"><MapPin size={15} aria-hidden="true" />Worum es geht</span>
      {children ?? <ContentView content={intro as Content[]} />}
    </div>
  );
}
