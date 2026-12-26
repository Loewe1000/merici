// Ein Knobelbrett: wählt die Ansicht zur Brettart.
import type { Brett, Stand } from "../../content/knobel";
import { BauenAnsicht } from "./BauenAnsicht";
import { FaerbenAnsicht } from "./FaerbenAnsicht";
import { KartenAnsicht } from "./KartenAnsicht";
import { PunkteAnsicht } from "./PunkteAnsicht";
import { ZahlenAnsicht } from "./ZahlenAnsicht";
import "./knobel.css";

/** imSpiel = Spielfläche: Bedienteile behalten ihren Platz, auch wenn nicht mehr gespielt wird (nichts springt nach dem Lösen) */
export function KnobelBrett({ brett, stand, onStand, imSpiel }: { brett: Brett; stand: Stand; onStand?: (stand: Stand, mit?: boolean) => void; imSpiel?: boolean }) {
  if (brett.art === "karten" && stand.art === "karten") return <KartenAnsicht brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} />;
  if (brett.art === "faerben" && stand.art === "faerben") return <FaerbenAnsicht brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} />;
  if (brett.art === "punkte" && stand.art === "punkte") return <PunkteAnsicht brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} />;
  if (brett.art === "bauen" && stand.art === "bauen") return <BauenAnsicht brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} />;
  if (brett.art === "zahlen" && stand.art === "zahlen") return <ZahlenAnsicht brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} />;
  return null;
}
