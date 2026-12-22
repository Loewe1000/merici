import { useEffect, useMemo } from "react";
import { createState } from "../../../course/engine";
import { feldKey, temperaturAn, type KitzSetup, type KitzState } from "../../../course/universes/kitz";
import type { UniverseViewProps } from "./UniverseView";

/** Kitzrettung, vorläufige Ansicht: Zustand der Wiese als Text. Die gezeichnete Ansicht folgt. */
export default function KitzView({ task, state, onReady }: UniverseViewProps) {
  const setup = task.universeSetup as KitzSetup;
  const initial = useMemo(() => createState(task).universe as KitzState, [task]);
  const welt = (state.universe ?? initial) as KitzState;
  useEffect(() => {
    onReady?.(true);
    return () => onReady?.(false);
  }, [onReady, task]);
  const gemessen = welt.abgesucht.map((key) => {
    const [s, r] = key.split(",").map(Number);
    const fahne = welt.fahnen.includes(feldKey(s, r)) ? ", Fahne" : "";
    return `Spalte ${s}, Reihe ${r}: ${temperaturAn(setup, s, r)} °C${fahne}`;
  });
  return (
    <div role="group" aria-label="Kitzrettung" style={{ overflow: "auto", height: "100%", padding: "0 1rem" }}>
      <p>
        Wiese mit {setup.spalten} Spalten und {setup.reihen} Reihen. Die Drohne ist in Spalte {welt.spalte}, Reihe{" "}
        {welt.reihe}, {welt.gelandet ? "gelandet" : welt.hoch ? "oben" : "unten"}. Akku {welt.akku} von {setup.akku}.
      </p>
      <p>Abgesucht:</p>
      <ul>
        {gemessen.map((zeile) => (
          <li key={zeile}>{zeile}</li>
        ))}
      </ul>
    </div>
  );
}
