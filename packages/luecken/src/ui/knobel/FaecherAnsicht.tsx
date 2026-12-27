// Fächer aus Schablonen: vier Knöpfe legen eine Schablone links oder rechts herum an die letzte Linie an. Die Plätze darunter zeigen, was
// schon liegt und wie oft es noch geht. Nach „Prüfen“ leuchtet der gefundene bzw. der engste Winkel auf.
import { RotateCcw, RotateCw } from "lucide-react";
import { engstes, faecherLinien, type FaecherBrett } from "../../content/knobel/art-faecher";
import { teil, useAblauf } from "./lage";
import { type BrettProps } from "./typen";
import "./faecher.css";

const an = (w: number, r = 1): [number, number] => [r * Math.cos((w * Math.PI) / 180), -r * Math.sin((w * Math.PI) / 180)];
/** Kreisausschnitt ab Richtung von, um Grad weiter (negativ = rechts herum) */
export const sektor = (von: number, um: number, r: number): string => { const [x, y] = an(von, r), [u, v] = an(von + um, r); return `M0 0L${x.toFixed(4)} ${y.toFixed(4)}A${r} ${r} 0 ${Math.abs(um) > 180 ? 1 : 0} ${um > 0 ? 0 : 1} ${u.toFixed(4)} ${v.toFixed(4)}Z`; };

/** Schablone mit Drehpfeil am Knopf */
const Keil = ({ um }: { um: number }) => {
  // Der Pfeil läuft außen um die Schablone, so bleibt er auch bei kleinen Winkeln lesbar
  const r = 1.24, [x, y] = an(um, r), richtung = um > 0 ? 1 : -1, w = um + 78 * richtung, a = an(w + 145, 0.27), b = an(w - 145, 0.27), [sx, sy] = an(0, r);
  // Ausschnitt um die Schablone, damit auch kleine Winkel den Knopf füllen
  const ecken = [[0, 0], [r, 0], an(um, r), [x + a[0], y + a[1]], [x + b[0], y + b[1]], ...[90, 180, 270].filter((q) => q < Math.abs(um)).map((q) => an(q * richtung, r))], xs = ecken.map((p) => p[0]), ys = ecken.map((p) => p[1]);
  const [x0, y0] = [Math.min(...xs) - 0.06, Math.min(...ys) - 0.06], g = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0) + 0.06;
  return <svg className="keil" viewBox={`${x0} ${y0 - (g - (Math.max(...ys) + 0.06 - y0)) / 2} ${g} ${g}`} aria-hidden="true"><path className="flaeche" d={sektor(0, um, 1)} /><path className="bogen" d={`M${sx} ${sy}A${r} ${r} 0 ${Math.abs(um) > 180 ? 1 : 0} ${um > 0 ? 0 : 1} ${x} ${y}M${x + a[0]} ${y + a[1]}L${x} ${y}L${x + b[0]} ${y + b[1]}`} /></svg>;
};

export default function FaecherAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<FaecherBrett>) {
  const t = useAblauf(), spielt = !!onStand, { folge } = stand, linien = faecherLinien(folge), letzte = linien.length - 1, rest = brett.hoechstens - folge.length;
  const paar = t === null ? null : engstes(folge, brett.ziel), hell = t === null ? 0 : teil(t, 0.1, 0.7);
  const ab = paar && ((paar.bis - paar.von + 360) % 360 === paar.winkel ? paar.von : paar.bis), mitte = paar && ab! + paar.winkel / 2;
  return (
    <div className="knb knb-faecher" style={{ "--b": 2.4, "--h": 2.4 } as React.CSSProperties}>
      <svg className="knb-svg" viewBox="-1.2 -1.2 2.4 2.4" role="img" aria-label={`Fächer mit ${new Set(linien).size} Linien`}>
        <circle className="scheibe" r={1.1} />
        {folge.length > 0 && t === null && <path key={letzte} className="angelegt" d={sektor(linien[letzte - 1], folge[letzte - 1], 0.42)} />}
        {paar && <path className={"gefunden" + (paar.winkel === brett.ziel ? " gut" : "")} d={sektor(ab!, paar.winkel, 1)} opacity={hell} />}
        {linien.map((w, i) => (
          <g key={i} className={"strahl" + (i === 0 ? " anfang" : "") + (i === letzte && i > 0 ? " letzte" : "") + (paar && (w === paar.von || w === paar.bis) ? " paar" : "")} style={{ transform: `rotate(${-w}deg)`, "--um": `${i > 0 ? folge[i - 1] : 0}deg` } as React.CSSProperties}>
            <line className={i === letzte && spielt ? "dreht" : undefined} x1={0} y1={0} x2={1} y2={0} />
          </g>
        ))}
        <circle className="mitte" r={0.035} />
        {paar && hell > 0 && <text className="grad" x={an(mitte!, 0.72)[0]} y={an(mitte!, 0.72)[1]} opacity={hell}>{`${paar.winkel}°`}</text>}
      </svg>
      {(spielt || imSpiel) && (
        <>
          <ol className="folge" aria-label={`Angelegt: ${folge.length} von höchstens ${brett.hoechstens}`}>
            {Array.from({ length: brett.hoechstens }, (_, i) => (i < folge.length
              ? <li key={i} aria-label={`${Math.abs(folge[i])} Grad ${folge[i] > 0 ? "links" : "rechts"} herum`}>{folge[i] > 0 ? <RotateCcw size={15} strokeWidth={2.6} aria-hidden="true" /> : <RotateCw size={15} strokeWidth={2.6} aria-hidden="true" />}<span>{Math.abs(folge[i])}°</span></li>
              : <li key={i} className="leer" aria-hidden="true" />))}
          </ol>
          <div className={"knoepfe" + (spielt ? "" : " aus")} role="group" aria-label={`Schablone anlegen, noch ${rest}-mal`}>
            {brett.schablonen.flatMap((a) => [a, -a]).map((um) => (
              <button key={um} type="button" disabled={!spielt || rest === 0} onClick={() => onStand?.({ art: "faecher", folge: [...folge, um] })} aria-label={`${Math.abs(um)} Grad ${um > 0 ? "links" : "rechts"} herum anlegen`} data-keep-enter>
                <Keil um={um} /><span className="winkel">{Math.abs(um)}°</span><span className="wort">{um > 0 ? "links" : "rechts"}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
