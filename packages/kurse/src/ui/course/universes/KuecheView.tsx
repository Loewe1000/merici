import { useEffect } from "react";
import { schlangeVon, type KuecheSetup, type KuecheState } from "../../../course/universes/kueche";
import type { UniverseViewProps } from "./UniverseView";

/** Vorläufige, schlichte Ansicht der Küche: Rezeptkarte, Bestellung und Zeitplan als Text. */
export default function KuecheView({ task, state, onReady }: UniverseViewProps) {
  const setup = task.universeSetup as KuecheSetup;
  const welt = state.universe as KuecheState | undefined;
  useEffect(() => onReady?.(true), [onReady]);
  if (!welt) return null;
  const orte = { hand: "Hand", herd: "Herd", ofen: "Ofen" };
  return (
    <div style={{ height: "100%", overflow: "auto", padding: 12 }}>
      <p>
        <strong>Minute {welt.uhr}</strong>
        {setup.ziel !== undefined && ` · Ziel: Minute ${setup.ziel}`}
      </p>
      <h4>Rezeptkarte</h4>
      <ul>
        {Object.entries(setup.schritte).map(([name, s]) => (
          <li key={name}>
            {name}: {orte[s.art]}, {s.dauer} Min.
            {s.braucht?.length ? `, braucht ${s.braucht.join(" und ")}` : ""}
            {s.ergibt !== undefined ? `, × ${setup.mengeUnbekannt ? "?" : s.ergibt}` : ""}
            {s.frisch !== undefined ? `, darf ${s.frisch} Min. stehen` : ""}
            {welt.vorrat[name]?.length ? ` ✓ ${welt.vorrat[name].length}` : ""}
          </li>
        ))}
      </ul>
      <h4>Bestellung</h4>
      <p>
        {setup.mengeUnbekannt ? "alle Pfannkuchen" : schlangeVon(setup).join(", ")} · serviert:{" "}
        {welt.serviert.map((s) => `${s.gericht} (${s.minute})`).join(", ") || "noch nichts"}
      </p>
      <h4>Zeitplan</h4>
      <ul>
        {welt.balken.map((b, i) => (
          <li key={i}>
            {b.zeile}: {b.schritt}, Minute {b.von} bis {b.bis}
          </li>
        ))}
      </ul>
    </div>
  );
}
