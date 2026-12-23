// Ablese-Lupe: ein vergrößerter Ausschnitt einer linearen Skala (mm-Teilung) mit einer Ablesemarke, an der das Kind den Wert abliest.
// Geometrie in kern/ablese.ts (Node-testbar). Die Zahl der Marke steht nirgends im Bild und nicht im Text.
import { lupeStriche, lupeX, imFenster, type LupenFenster } from "../kern/ablese";
import { deZahl } from "../../content/physik/skalaGeo";
import { useSkala } from "./skala";
import "./sim.css";

const B = 480;
const R = 18; // Rand links und rechts

export interface AbleseLupeProps {
  /** Ausschnitt in Anzeigeeinheiten (zum Beispiel cm), siehe `lupenFenster` */
  fenster: LupenFenster;
  /** Wert eines kleinen Teilstrichs (0,1 für mm bei Anzeige in cm) */
  teil: number;
  /** Teilstriche je beschrifteter Strich (10 bei mm in cm) */
  zahlenJe: number;
  /** Beginn der Skala (Nullpunkt), damit die Zahlen auf ganzen Werten stehen */
  skalaVon?: number;
  /** Stelle, an der die Marke (Strahl, Maximum, Backe) liegt, in Anzeigeeinheiten; undefined: keine Marke */
  marke?: number;
  /** Einheit der Skala für Bildunterschrift und Text-Alternative ("cm") */
  einheit: string;
  /** Hilfslinie von der Marke zur Skala (nur im grundlegenden Niveau; im erhöhten Niveau aus) */
  hilfslinie?: boolean;
  /** Text für Bildschirmleser, ohne den Messwert ("Skala von 0 bis 12 cm") */
  beschreibung?: string;
  /** Beschriftung der Marke im Bild ("Strahl"), nie mit Zahl */
  markenName?: string;
}

/** SVG-Lupe: Skala mit mm-Teilung (kurz), halben Zahlen (mittel) und Zahlen (lang, beschriftet), die Marke als dünne Linie mit Punkt */
export function AbleseLupe({ fenster, teil, zahlenJe, skalaVon, marke, einheit, hilfslinie = false, beschreibung, markenName }: AbleseLupeProps) {
  const [bild, { fs }] = useSkala<HTMLElement>(B, 16);
  const H = Math.round(150 + fs);
  const yKante = 70; // obere Kante des Lineals; Marke und Hilfslinie liegen darüber
  const lang = 46, mittel = 32, kurz = 20;
  const st = lupeStriche(fenster, teil, zahlenJe, skalaVon ?? fenster.von);
  const x = (w: number) => R + lupeX(w, fenster, B - 2 * R);
  const drin = marke !== undefined && imFenster(marke, fenster);
  const links = marke !== undefined && marke < fenster.von;
  return (
    <figure ref={bild} className="sim-lupe">
      <svg viewBox={`0 0 ${B} ${H}`} role="img" aria-label={beschreibung ?? `Skala in ${einheit}, vergrößert`}>
        <rect className="sl-grund" x={0} y={0} width={B} height={H} rx={10} />
        <rect className="sl-lineal" x={4} y={yKante} width={B - 8} height={H - yKante - 6} rx={6} />
        {st.map((s) => {
          const lg = s.art === "gross" ? lang : s.art === "mittel" ? mittel : kurz;
          return (
            <g key={s.i}>
              <line className={"sl-strich " + s.art} x1={x(s.wert)} x2={x(s.wert)} y1={yKante} y2={yKante + lg} />
              {s.art === "gross" && <text className="sl-zahl" style={{ fontSize: fs }} x={x(s.wert)} y={yKante + lang + fs + 6} textAnchor="middle">{deZahl(s.wert)}</text>}
            </g>
          );
        })}
        {marke !== undefined && drin && (
          <g>
            {hilfslinie && <line className="sl-hilfe" x1={x(marke)} x2={x(marke)} y1={26} y2={yKante + lang} />}
            <line className="sl-marke" x1={x(marke)} x2={x(marke)} y1={18} y2={yKante + 4} />
            <circle className="sl-punkt" cx={x(marke)} cy={26} r={5} />
            {markenName && <text className={"sl-markenname" + (markenName.length === 1 ? " kurz" : "")} style={{ fontSize: fs }} x={Math.min(Math.max(x(marke), R + 24), B - R - 24)} y={14} textAnchor="middle">{markenName}</text>}
          </g>
        )}
        {marke !== undefined && !drin && (
          <text className="sl-markenname" style={{ fontSize: fs }} x={links ? R : B - R} y={40} textAnchor={links ? "start" : "end"}>{links ? "◀ " : ""}{markenName ?? "Marke"} liegt außerhalb{links ? "" : " ▶"}</text>
        )}
      </svg>
      <figcaption className="sl-unter">Skala in {einheit}, Teilstriche im Abstand {deZahl(teil)} {einheit}</figcaption>
    </figure>
  );
}
