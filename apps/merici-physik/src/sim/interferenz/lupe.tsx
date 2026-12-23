// Lupe am Schirm der Interferenz: ein vergrößerter Ausschnitt des Schirms (20 mm breit) mit dem Muster und einem Maßband in Millimetern darunter.
// Das Kind liest an den Strichen ab, wo die Mitte des hellen Streifens (beim Einzelspalt: des dunklen Minimums) liegt. Die Zahl steht nirgends im Text.
// Geometrie und Helligkeit in ablese.ts (Node-testbar). Die Hilfslinie vom Streifen zum Maßband gibt es nur im grundlegenden Niveau.
import { useId } from "react";
import { imFenster, lupeStriche, lupeX, type LupenFenster } from "../kern/ablese";
import { lupenVerstaerkung } from "./ablese";
import { deZahl } from "../../content/physik/skalaGeo";
import { useSkala } from "../ui/skala";
import "../ui/sim.css";
import "./lupe.css";

const B = 480;
const R = 18;
const PROBEN = 240;

export interface SchirmLupeProps {
  fenster: LupenFenster;
  teil: number;
  zahlenJe: number;
  skalaVon: number;
  /** Helligkeit I/I₀ je Bildpunkt (`lupenProfil`) */
  profil: readonly number[];
  /** Farbe des Lasers (0 bis 1) */
  farbe: readonly [number, number, number];
  /** Intensitätskurve über dem Muster zeigen */
  kurve: boolean;
  /** Lage des Maximums in mm; nur gesetzt, wenn die Hilfslinie gezeigt werden soll */
  hilfslinie?: number;
  /** Lage des Messpunkts in mm; die Marke zeigt, wo gerade gemessen wird (null: außerhalb des Ausschnitts) */
  messpunkt?: number | null;
  beschreibung: string;
}

export function SchirmLupe({ fenster, teil, zahlenJe, skalaVon, profil, farbe, kurve, hilfslinie, messpunkt, beschreibung }: SchirmLupeProps) {
  const [bild, { fs }] = useSkala<HTMLElement>(B);
  const id = useId().replace(/:/g, "");
  const oben = 12, streifen = 78;
  const yKante = oben + streifen; // Maßband beginnt unter dem Muster
  const lang = 46, mittel = 32, kurz = 20;
  const H = Math.round(yKante + lang + fs + 26);
  const st = lupeStriche(fenster, teil, zahlenJe, skalaVon);
  const x = (w: number) => R + lupeX(w, fenster, B - 2 * R);
  const n = profil.length;
  const gain = lupenVerstaerkung(profil);
  const farbeAn = (I: number) => {
    // „Augenkennlinie“ wie im Schirmbild: Wurzel der Helligkeit; schwache Maxima werden angehoben (Belichtung der Lupe)
    const h = Math.sqrt(Math.min(1, Math.max(0, I * gain)));
    return `rgb(${Math.round(farbe[0] * h * 255)},${Math.round(farbe[1] * h * 255)},${Math.round(farbe[2] * h * 255)})`;
  };
  const px = (i: number) => R + ((i + 0.5) / n) * (B - 2 * R);
  const hilfe = hilfslinie !== undefined && imFenster(hilfslinie, fenster) ? x(hilfslinie) : null;
  return (
    <figure ref={bild} className="sim-lupe">
      <svg viewBox={`0 0 ${B} ${H}`} role="img" aria-label={beschreibung}>
        <defs>
          <linearGradient id={`sl-${id}`} x1="0" x2="1" y1="0" y2="0">
            {n > 0 && Array.from({ length: PROBEN }, (_, j) => {
              const i = Math.min(n - 1, Math.floor((j / (PROBEN - 1)) * (n - 1)));
              return <stop key={j} offset={j / (PROBEN - 1)} stopColor={farbeAn(profil[i]!)} />;
            })}
          </linearGradient>
        </defs>
        <rect className="sl-grund" x={0} y={0} width={B} height={H} rx={10} />
        <rect x={R} y={oben} width={B - 2 * R} height={streifen} fill={`url(#sl-${id})`} stroke="#3b4656" strokeWidth={1} />
        {kurve && n > 1 && (
          <polyline fill="none" stroke="#ffe27a" strokeWidth={2} strokeLinejoin="round" points={profil.map((I, i) => `${px(i).toFixed(1)},${(yKante - 4 - Math.min(1, I * gain) * (streifen - 12)).toFixed(1)}`).join(" ")} />
        )}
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
        {messpunkt != null && imFenster(messpunkt, fenster) && (
          <g className="sl-messpunkt">
            <line className="sl-marke" style={{ strokeWidth: 2 }} x1={x(messpunkt)} x2={x(messpunkt)} y1={oben} y2={yKante + lang} />
            <polygon className="sl-punkt" points={`${x(messpunkt) - 6},${yKante + lang + 8} ${x(messpunkt) + 6},${yKante + lang + 8} ${x(messpunkt)},${yKante + lang - 2}`} />
          </g>
        )}
        {hilfe !== null && <line className="sl-hilfe" style={{ strokeWidth: 2 }} x1={hilfe} x2={hilfe} y1={oben} y2={yKante + lang} />}
      </svg>
      <figcaption className="sl-unter">Maßband am Schirm in mm, Teilstriche im Abstand {deZahl(teil)} mm. Links von der Mitte sind die Zahlen negativ. Die orange Marke zeigt, wo du gerade misst.</figcaption>
    </figure>
  );
}
