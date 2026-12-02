// Anzeige des Fadenstrahlrohrs: Ableselupe. Sie zeigt die Stelle der Skala, an der der Strahl oben am Kreis die Skala berührt, stark vergrößert
// (Teilstriche im Abstand 1 mm, Zahlen in cm). Die Lupe folgt dem Strahl, die Zahl steht nirgends im Text.
import type { PanelProps } from "../ui/panelTyp";
import { AbleseLupe } from "../ui/AbleseLupe";
import { SKALA, lupeFuer } from "./ablese";
import { normalisiere } from "./physik";

export default function FadenPanel({ zustand }: PanelProps) {
  const z = normalisiere(zustand);
  const l = lupeFuer(z);
  return (
    <div className="sim-panel" aria-label="Ableselupe zum Fadenstrahlrohr">
      <section className="sp-karte" aria-labelledby="fs-lupe">
        <h3 id="fs-lupe">Lupe zur Skala</h3>
        {l.marke === null
          ? <p className="sp-hinweis" role="status">Die Lupe zeigt die Skala, sobald der Strahl auf einem geschlossenen Kreis läuft.</p>
          : (
            <AbleseLupe
              fenster={l.fenster} teil={SKALA.teil} zahlenJe={SKALA.zahlenJe} skalaVon={SKALA.von} marke={l.marke} einheit="cm"
              hilfslinie={z.ablesen === 1} markenName="Strahl"
              beschreibung="Skala in Zentimetern mit Millimeterteilung, vergrößert. Der Strahl berührt die Skala am oberen Ende des Kreises."
            />
          )}
        <p className="sp-hinweis">Die Skala beginnt an der Kanone bei 0 und zeigt den Durchmesser des Kreises. Der Radius ist halb so groß wie der Durchmesser.</p>
      </section>
    </div>
  );
}
