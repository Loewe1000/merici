// Simulation der Oberstufe in einer Aufgabe (t: "sim"): Startzustand und gesperrte Regler kommen aus dem Knoten.
// Die Anordnung in der Aufgabe (gesperrte Regler nur als Textzeile, Bild und Anzeige dicht zusammen) steht in simAufgabe.css.
// Die Simulation (mit three.js) wird erst geladen, wenn die Aufgabe sie zeigt; die Antworten stehen in den Feldern der Aufgabe.
import { lazy, Suspense } from "react";
import type { SimContent } from "../../content";
import "../../sim/ui/sim.css";
import "./simAufgabe.css";

const SimPlayer = lazy(() => import("../../sim/ui/SimPlayer").then((module) => ({ default: module.SimPlayer })));

export function SimView({ node }: { node: SimContent }) {
  return (
    <figure className="ct-sim">
      <Suspense fallback={<p className="sim-lade-inline" role="status">Die Simulation wird geladen …</p>}>
        <SimPlayer
          simId={node.sim}
          start={node.start}
          gesperrt={node.gesperrt}
          ansicht={node.ansicht}
          modus={node.schema ? "schema" : "real"}
          tabelle={node.tabelle}
          auswertung={node.auswertung ?? false}
          fehlerquellen={node.fehlerquellen ?? false}
          spulendaten={node.spulendaten}
        />
      </Suspense>
      {node.caption && <figcaption className="kn-caption">{node.caption}</figcaption>}
    </figure>
  );
}
