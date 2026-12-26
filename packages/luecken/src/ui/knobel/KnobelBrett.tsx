// Ein Knobelbrett: wählt die Ansicht zur Brettart.
import type { Brett, Stand } from "../../content/knobel";
import { BauenAnsicht } from "./BauenAnsicht";
import { FaerbenAnsicht } from "./FaerbenAnsicht";
import { KartenAnsicht } from "./KartenAnsicht";
import { PunkteAnsicht } from "./PunkteAnsicht";
import { ZahlenAnsicht } from "./ZahlenAnsicht";
import "./knobel.css";
import "./felder.css";
import "./bretter.css";
import type { BrettProps } from "./typen";

/** imSpiel = Spielfläche: Bedienteile behalten ihren Platz, auch wenn nicht mehr gespielt wird (nichts springt nach dem Lösen) */
export function KnobelBrett({ brett, stand, onStand, imSpiel, fertig, stellen, pruefung, geloest, zettel }: Pick<BrettProps<Brett>, "pruefung" | "geloest" | "zettel"> & { brett: Brett; stand: Stand; onStand?: (stand: Stand, mit?: boolean) => void; imSpiel?: boolean; fertig?: boolean; stellen?: readonly number[][] }) {
  if (brett.art === "karten" && stand.art === "karten") return <KartenAnsicht brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} stellen={stellen} pruefung={pruefung} geloest={geloest} />;
  if (brett.art === "faerben" && stand.art === "faerben") return <FaerbenAnsicht brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} fertig={fertig} stellen={stellen} />;
  if (brett.art === "punkte" && stand.art === "punkte") return <PunkteAnsicht brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} stellen={stellen} />;
  if (brett.art === "bauen" && stand.art === "bauen") return <BauenAnsicht brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} stellen={stellen} />;
  if (brett.art === "zahlen" && stand.art === "zahlen") return <ZahlenAnsicht brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} zettel={zettel} />;
  return null;
}
