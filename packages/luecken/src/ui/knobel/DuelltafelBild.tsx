// Kartenbild „duelltafel“: alle neun Paare zweier Würfel, jedes Feld mit Farbe und Zeichen des Gewinners. Breiter als hoch: das Ergebnis steht
// daneben, sonst darunter. Mit erst: "geprueft" füllt sie sich nach „Prüfen“ Feld für Feld.
import type { ReactNode } from "react";
import { seiten, siege, WUERFELNAME } from "../../content/knobel/bild-duell";
import type { KartenBildProps } from "./ansichten";
import { DUELLZEICHEN } from "./duell";
import { useAblauf } from "./lage";
import "./duell.css";

/** gezeichnet wird in Hundertsteln einer Kartenbreite: Safari kann mit Schriftgrößen unter 1 nichts anfangen */
const Schrift = ({ klasse, x, y, g, children }: { klasse?: string; x: number; y: number; g: number; children: ReactNode }) => <text className={klasse} x={x} y={y} fontSize={g} textAnchor="middle" dominantBaseline="central">{children}</text>;

export default function DuelltafelBild({ bild, b: breite, h: hoehe, ort, v }: KartenBildProps<"duelltafel">) {
  const b = breite * 100, h = hoehe * 100;
  const t = useAblauf(), { a, b: gegen, erst } = bild, x = seiten(v, a.plaetze), y = seiten(v, gegen.plaetze);
  const daneben = b > h * 1.4, s = Math.min(daneben ? h - 10 : h - 62, daneben ? h : b) / 3.95, links = daneben ? 5 : (b - 3.95 * s) / 2, oben = 5, voll = !!x && !!y;
  const zahl = !voll || (erst && t === null) ? 0 : t === null ? 9 : Math.min(9, Math.floor(t * 10.5)), n = voll ? siege(x, y) : 0, fertig = zahl === 9;
  const kopf = 0.95 * s, mx = daneben ? links + 3.95 * s + (b - links - 3.95 * s) / 2 : b / 2, gross = 36, ziffer = s * ([...(x ?? []), ...(y ?? [])].some((z) => z > 9) ? 0.62 : 0.72);
  const Marke = ({ farbe, x: px, y: py, g }: { farbe: typeof a.farbe; x: number; y: number; g: number }) => <path className={`marke ${farbe}`} transform={`translate(${px} ${py}) scale(${g / 14})`} d={DUELLZEICHEN[farbe]} />;
  return (
    <svg className="knb-kbild knb-duell tafel" style={ort} viewBox={`0 0 ${b} ${h}`} role="img" aria-label={fertig ? `${WUERFELNAME[a.farbe]} gewinnt ${n} von 9 gegen ${WUERFELNAME[gegen.farbe]}` : `Tafel ${WUERFELNAME[a.farbe]} gegen ${WUERFELNAME[gegen.farbe]}, noch leer`}>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          {x ? <Schrift klasse={a.farbe} x={links + kopf * 0.5} y={oben + kopf + (i + 0.5) * s} g={ziffer}>{x[i]}</Schrift> : <Marke farbe={a.farbe} x={links + kopf * 0.5} y={oben + kopf + (i + 0.5) * s} g={s * 0.4} />}
          {y ? <Schrift klasse={gegen.farbe} x={links + kopf + (i + 0.5) * s} y={oben + kopf * 0.52} g={ziffer}>{y[i]}</Schrift> : <Marke farbe={gegen.farbe} x={links + kopf + (i + 0.5) * s} y={oben + kopf * 0.52} g={s * 0.4} />}
        </g>
      ))}
      {Array.from({ length: 9 }, (_, k) => {
        const i = Math.floor(k / 3), j = k % 3, sieger = k < zahl ? (x![i] > y![j] ? a.farbe : gegen.farbe) : "", fx = links + kopf + j * s, fy = oben + kopf + i * s;
        return <g key={k}><rect className={`zelle ${sieger}`} x={fx + 2} y={fy + 2} width={s - 4} height={s - 4} rx={s * 0.12} />{sieger && <Marke farbe={sieger} x={fx + s / 2} y={fy + s / 2} g={s * 0.62} />}</g>;
      })}
      {daneben ? (
        <g className={fertig ? "" : "offen"}>
          <Marke farbe={a.farbe} x={mx - 42} y={h * 0.3} g={30} /><Marke farbe={gegen.farbe} x={mx + 42} y={h * 0.3} g={30} />
          <Schrift x={mx - 42} y={h * 0.62} g={50}>{fertig ? n : "?"}</Schrift><Schrift x={mx} y={h * 0.61} g={42}>:</Schrift><Schrift x={mx + 42} y={h * 0.62} g={50}>{fertig ? 9 - n : "?"}</Schrift>
        </g>
      ) : <Schrift klasse={fertig ? "" : "offen"} x={mx} y={h - 24} g={gross}>{fertig ? `${WUERFELNAME[a.farbe]} gewinnt ${n} von 9` : `${WUERFELNAME[a.farbe]} gegen ${WUERFELNAME[gegen.farbe]}`}</Schrift>}
    </svg>
  );
}
