// Anzeigen zum Hall-Versuch: die Messgeräte groß zum Ablesen und (erst nach der Erklärung) das Plättchen von vorn mit den Ladungen.
import { useSyncExternalStore } from "react";
import { anzeigeText } from "../kern/geraete";
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import type { PanelProps } from "../ui/panelTyp";
import { PlattenBild } from "./bild";
import { anzeigeB, anzeigeU, aufloesungU, feld, material, normalisiere, strom } from "./physik";

/** Tablet hochkant: Die Anzeige ist breit und niedrig. Dort stehen die Karten nebeneinander, sonst bleibt für das Plättchen kaum Höhe. */
const HOCHKANT = "(orientation: portrait) and (min-width: 600px)";
const beobachte = (neu: () => void) => {
  const m = window.matchMedia(HOCHKANT);
  m.addEventListener("change", neu);
  return () => m.removeEventListener("change", neu);
};
const nebeneinander = { gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))", gridTemplateRows: "minmax(0, 1fr)" };
const untereinander = { gridTemplateRows: "auto minmax(0, 1fr)" };

export default function HallPanel({ zustand }: PanelProps) {
  const z = normalisiere(zustand);
  const m = material(z);
  const faktor = m.metall ? 1e6 : 1000;
  const B = anzeigeB(z);
  const b = feld(z);
  const hochkant = useSyncExternalStore(beobachte, () => window.matchMedia(HOCHKANT).matches, () => false);
  // Mit beiden Karten behalten die Messgeräte ihre volle Höhe, das Plättchenbild nimmt den Rest
  return (
    <div className="sim-panel" aria-label="Messgeräte zum Hall-Versuch" style={z.zeig !== 1 ? undefined : hochkant ? nebeneinander : untereinander}>
      <section className="sp-karte" aria-labelledby="ha-anzeige">
        <h3 id="ha-anzeige">Messgeräte</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8 }}>
        <DigitalAnzeige name="Spannungsmesser" wert={anzeigeText(anzeigeU(z), aufloesungU(z), faktor)} einheit={m.metall ? "µV" : "mV"} />
        <DigitalAnzeige name="Teslameter" wert={B === null ? null : anzeigeText(B, 0.001, 1000)} einheit="mT" zusatz={B === null ? "Passt nicht in den Spalt dieses Magneten." : undefined} />
        <DigitalAnzeige name="Strom" wert={anzeigeText(strom(z), m.metall ? 0.1 : 0.001, m.metall ? 1 : 1000)} einheit={m.metall ? "A" : "mA"} />
        </div>
      </section>
      {z.zeig === 1 && (
        <section className="sp-karte" aria-labelledby="ha-platte">
          <h3 id="ha-platte">Plättchen von vorn</h3>
          <PlattenBild hoch vz={m.vz} feld={b > 0 ? 1 : b < 0 ? -1 : 0} strom={strom(z) > 0} ladung={Math.min(1, Math.abs(b) / 0.2)} kraefte
            beschreibung={`${m.name} von vorn. ${strom(z) > 0 ? `Der Strom fließt nach rechts, die ${m.vz > 0 ? "Löcher bewegen sich nach rechts" : "Elektronen bewegen sich nach links"}.` : "Es fließt kein Strom."} ${b === 0 ? "Kein Magnetfeld." : b > 0 ? "Das Feld zeigt in die Zeichenebene, die Träger sammeln sich oben." : "Das Feld zeigt aus der Zeichenebene, die Träger sammeln sich unten."}`} />
        </section>
      )}
    </div>
  );
}
