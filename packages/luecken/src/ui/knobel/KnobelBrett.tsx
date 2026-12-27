// Ein Knobelbrett: wählt die Ansicht zur Brettart. Die fünf Grundbretter sind immer da, alle anderen (weitere-ansichten.ts) werden bei Bedarf geladen.
import { useMemo } from "react";
import { gleicherStand, type Brett, type Stand } from "../../content/knobel";
import { eigeneAnsicht } from "./ansichten";
import { BauenAnsicht } from "./BauenAnsicht";
import { FaerbenAnsicht } from "./FaerbenAnsicht";
import { KartenAnsicht } from "./KartenAnsicht";
import { LageKontext, type Ablauf, type Lage } from "./lage";
import { PunkteAnsicht } from "./PunkteAnsicht";
import { ZahlenAnsicht } from "./ZahlenAnsicht";
import "./weitere-ansichten";
import "./knobel.css";
import "./felder.css";
import "./bretter.css";
import "./gemeinsam.css";
import type { BrettProps } from "./typen";

type Props = Pick<BrettProps<Brett>, "pruefung" | "geloest" | "zettel" | "formeln"> & {
  brett: Brett; stand: Stand; onStand?: (stand: Stand, mit?: boolean) => void; imSpiel?: boolean; fertig?: boolean; stellen?: readonly number[][];
  /** Ablauf nach „Prüfen“ und zuletzt geprüfter Stand; fehlen beide (Vorschau, Verlauf), gilt der gezeigte Stand als geprüft, sobald geloest gesetzt ist */
  ablauf?: Ablauf | null; geprueft?: Stand | null;
  /** Zahl der geholten Tipps, solange gespielt wird */
  tipps?: number;
};

/** imSpiel = Spielfläche: Bedienteile behalten ihren Platz, auch wenn nicht mehr gespielt wird (nichts springt nach dem Lösen) */
export function KnobelBrett(props: Props) {
  const { stand, pruefung = null, geloest = false, ablauf, geprueft, tipps = 0 } = props;
  const lage = useMemo((): Lage => {
    const da = geprueft === undefined ? (geloest ? stand : null) : geprueft, alt = !!da && !gleicherStand(da, stand);
    return { pruefung, geloest, geprueft: da, alt, tipps, ablauf: ablauf === undefined ? (geloest ? { n: 0, status: "ok", dauer: 1, laeuft: false } : null) : ablauf };
  }, [stand, pruefung, geloest, ablauf, geprueft, tipps]);
  return <LageKontext.Provider value={lage}><Ansicht {...props} /></LageKontext.Provider>;
}

function Ansicht({ brett, stand, onStand, imSpiel, fertig, stellen, pruefung, geloest, zettel, formeln }: Props) {
  if (brett.art !== stand.art) return null;
  const Eigen = eigeneAnsicht(brett);
  if (Eigen) return <Eigen brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} fertig={fertig} stellen={stellen} pruefung={pruefung} geloest={geloest} zettel={zettel} formeln={formeln} />;
  if (brett.art === "karten" && stand.art === "karten") return <KartenAnsicht brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} stellen={stellen} pruefung={pruefung} geloest={geloest} />;
  if (brett.art === "faerben" && stand.art === "faerben") return <FaerbenAnsicht brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} fertig={fertig} stellen={stellen} />;
  if (brett.art === "punkte" && stand.art === "punkte") return <PunkteAnsicht brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} stellen={stellen} />;
  if (brett.art === "bauen" && stand.art === "bauen") return <BauenAnsicht brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} stellen={stellen} />;
  if (brett.art === "zahlen" && stand.art === "zahlen") return <ZahlenAnsicht brett={brett} stand={stand} onStand={onStand} imSpiel={imSpiel} zettel={zettel} formeln={formeln} />;
  return null;
}
