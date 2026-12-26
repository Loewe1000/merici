// Knobelbrett als Inhalt zum Ansehen: Vorschau (leer), „Lösung zeigen“ (Musterlösung), Verlauf (Versuch des Kindes).
import { leererStand, standPasst, type KnobelContent } from "../../content/knobel";
import { useGap } from "../content/gaps";
import { KnobelBrett } from "./KnobelBrett";
import { Messwerte } from "./Messwerte";
import "./knobel.css";

export function KnobelKnoten({ node }: { node: KnobelContent }) {
  const raetsel = node.raetsel;
  const { input } = useGap(raetsel, { kind: "knobel", stand: leererStand(raetsel.brett) });
  const eigener = input.kind === "knobel" && standPasst(raetsel.brett, input.stand) ? input.stand : null;
  const stand = eigener ?? leererStand(raetsel.brett);
  const leer = JSON.stringify(stand) === JSON.stringify(leererStand(raetsel.brett));
  return (
    <div className="knb-lesen">
      <KnobelBrett brett={raetsel.brett} stand={stand} />
      {!leer && <Messwerte raetsel={raetsel} stand={stand} />}
    </div>
  );
}
