// Kartenbild „duellwuerfel“: Feld hinter den drei Plätzen eines Würfels, mit kleinem Würfel, Namen und Zeichen seiner Farbe
import { WUERFELNAME } from "../../content/knobel/bild-duell";
import type { KartenBildProps } from "./ansichten";
import { DUELLZEICHEN } from "./duell";
import "./duell.css";

export default function DuellwuerfelBild({ bild, b, h, ort }: KartenBildProps<"duellwuerfel">) {
  return (
    <svg className={`knb-kbild knb-duell ${bild.farbe}`} style={ort} viewBox={`0 0 ${b * 100} ${h * 100}`} role="img" aria-label={`Würfel ${WUERFELNAME[bild.farbe]}`}>
      <rect className="feld" x={3} y={3} width={b * 100 - 6} height={h * 100 - 6} rx={18} />
      <g transform="translate(16 12) scale(100)"><path className="oben" d="M0 .1L.1 0H.42L.32 .1Z" /><path className="seite" d="M.32 .1L.42 0V.3L.32 .4Z" /><rect className="wuerfel" y={0.1} width={0.32} height={0.3} /><path className="hell" transform="translate(.16 .25) scale(.016)" d={DUELLZEICHEN[bild.farbe]} /></g>
      <text className="links" x={70} y={34.5} fontSize={34}>{WUERFELNAME[bild.farbe]}</text>
    </svg>
  );
}
